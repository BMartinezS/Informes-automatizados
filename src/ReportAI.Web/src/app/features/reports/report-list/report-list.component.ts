import { Component, signal, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { ReportService, ReportListDto } from '../../../core/services/report.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';

@Component({
  selector: 'app-report-list',
  standalone: true,
  imports: [RouterLink, FormsModule, DatePipe, StatusBadgeComponent, PaginationComponent],
  template: `
    <div class="p-8">
      <div class="flex items-center justify-between mb-6">
        <h1 class="text-2xl font-bold text-gray-900">Informes</h1>
      </div>

      <!-- Filters -->
      <div class="bg-white rounded-lg shadow mb-6 p-4">
        <div class="flex flex-wrap gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Estado</label>
            <select [(ngModel)]="statusFilter" (ngModelChange)="loadReports(1)"
                    class="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-primary-500 focus:border-primary-500">
              <option value="">Todos</option>
              <option value="draft">Borrador</option>
              <option value="review">En revisión</option>
              <option value="confirmed">Confirmado</option>
              <option value="exported">Exportado</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Table -->
      <div class="bg-white rounded-lg shadow overflow-hidden">
        @if (loading()) {
          <div class="p-8 text-center text-gray-500">Cargando informes...</div>
        } @else if (reports().length === 0) {
          <div class="p-12 text-center">
            <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            <p class="mt-2 text-gray-500 font-medium">No hay informes</p>
            <p class="text-sm text-gray-400 mt-1">Los informes se generan desde las sesiones de sus pacientes.</p>
            <a routerLink="/patients"
               class="text-primary-600 text-sm font-medium hover:text-primary-500 mt-3 inline-block">
              Ir a pacientes
            </a>
          </div>
        } @else {
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paciente</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Versión</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actualizado</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              @for (report of reports(); track report.id) {
                <tr class="hover:bg-gray-50">
                  <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-sm font-medium text-gray-900">{{ report.patientCode || '-' }}</div>
                    <div class="text-sm text-gray-500">{{ report.patientInitials || '' }}</div>
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {{ reportTypeLabel(report.reportType) }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap">
                    <app-status-badge [status]="report.status" />
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    v{{ report.version }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {{ report.updatedAt | date:'dd/MM/yyyy HH:mm' }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm">
                    <a [routerLink]="['/reports', report.id]"
                       class="text-primary-600 hover:text-primary-800 font-medium">
                      Ver
                    </a>
                  </td>
                </tr>
              }
            </tbody>
          </table>

          <app-pagination
            [page]="page()"
            [pageSize]="pageSize()"
            [total]="total()"
            (pageChange)="loadReports($event)" />
        }
      </div>
    </div>
  `,
})
export class ReportListComponent implements OnInit {
  reports = signal<ReportListDto[]>([]);
  loading = signal(true);
  page = signal(1);
  pageSize = signal(20);
  total = signal(0);
  statusFilter = '';

  private readonly reportTypeLabels: Record<string, string> = {
    neuropsychological_evaluation: 'Evaluación neuropsicológica',
    session_progress: 'Progreso de sesión',
    discharge_summary: 'Resumen de alta',
    intervention_plan: 'Plan de intervención',
  };

  constructor(private reportService: ReportService) {}

  ngOnInit(): void {
    this.loadReports(1);
  }

  reportTypeLabel(type: string): string {
    return this.reportTypeLabels[type] || type;
  }

  loadReports(page: number): void {
    this.loading.set(true);
    this.reportService
      .getReports(page, this.pageSize(), this.statusFilter || undefined)
      .subscribe({
        next: (res) => {
          this.reports.set(res.data);
          this.total.set(res.total);
          this.page.set(res.page);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
        },
      });
  }
}
