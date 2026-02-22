import { Component, signal, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ReportService, ReportListDto } from '../../core/services/report.service';
import { PatientService } from '../../core/services/patient.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, StatusBadgeComponent],
  template: `
    <div class="p-8">
      <div class="mb-8">
        <h1 class="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p class="text-gray-600 mt-1">Bienvenido, {{ authService.currentUser()?.name }}</p>
      </div>

      @if (!loadingReports() && patientCount() === 0 && reportCount() === 0) {
        <!-- Empty state: onboarding -->
        <div class="bg-white rounded-lg shadow p-8 mb-8">
          <div class="text-center max-w-lg mx-auto">
            <svg class="mx-auto h-16 w-16 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            <h2 class="mt-4 text-xl font-bold text-gray-900">Bienvenido a ReportAI</h2>
            <p class="mt-2 text-sm text-gray-600">Comience a generar informes profesionales en 4 simples pasos:</p>
            <div class="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
              <div class="flex gap-3 p-3 bg-gray-50 rounded-lg">
                <span class="flex-shrink-0 w-6 h-6 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-xs font-bold">1</span>
                <div><p class="text-sm font-medium text-gray-800">Agregue un paciente</p><p class="text-xs text-gray-500">Datos de identificación básicos</p></div>
              </div>
              <div class="flex gap-3 p-3 bg-gray-50 rounded-lg">
                <span class="flex-shrink-0 w-6 h-6 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-xs font-bold">2</span>
                <div><p class="text-sm font-medium text-gray-800">Registre una sesión</p><p class="text-xs text-gray-500">Texto, audio o formulario</p></div>
              </div>
              <div class="flex gap-3 p-3 bg-gray-50 rounded-lg">
                <span class="flex-shrink-0 w-6 h-6 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-xs font-bold">3</span>
                <div><p class="text-sm font-medium text-gray-800">Genere el informe</p><p class="text-xs text-gray-500">La IA procesa sus notas</p></div>
              </div>
              <div class="flex gap-3 p-3 bg-gray-50 rounded-lg">
                <span class="flex-shrink-0 w-6 h-6 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-xs font-bold">4</span>
                <div><p class="text-sm font-medium text-gray-800">Revise y exporte</p><p class="text-xs text-gray-500">DOCX profesional listo</p></div>
              </div>
            </div>
            <a routerLink="/patients/new"
               class="mt-6 inline-flex items-center px-6 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors">
              Agregar mi primer paciente
            </a>
          </div>
        </div>
      } @else {
        <!-- Stats Cards -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div class="bg-white rounded-lg shadow p-6">
            <h3 class="text-sm font-medium text-gray-500">Pacientes activos</h3>
            <p class="text-3xl font-bold text-gray-900 mt-2">{{ patientCount() }}</p>
          </div>
          <div class="bg-white rounded-lg shadow p-6">
            <h3 class="text-sm font-medium text-gray-500">Informes este mes</h3>
            <p class="text-3xl font-bold text-gray-900 mt-2">{{ reportCount() }}</p>
          </div>
          <div class="bg-white rounded-lg shadow p-6">
            <h3 class="text-sm font-medium text-gray-500">Borradores pendientes</h3>
            <p class="text-3xl font-bold text-gray-900 mt-2">{{ draftCount() }}</p>
          </div>
        </div>
      }

      <!-- Recent Reports -->
      <div class="bg-white rounded-lg shadow">
        <div class="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 class="text-lg font-semibold text-gray-900">Informes recientes</h2>
          <div class="flex items-center gap-3">
            <a routerLink="/reports" class="text-sm text-primary-600 hover:text-primary-800 font-medium">
              Ver todos
            </a>
          </div>
        </div>
        @if (loadingReports()) {
          <div class="p-6 text-center text-gray-500 text-sm">Cargando...</div>
        } @else if (recentReports().length === 0) {
          <div class="p-6 text-center">
            <p class="text-gray-500 text-sm">No hay informes recientes.</p>
            <p class="text-xs text-gray-400 mt-1">Los informes aparecerán aquí al ser generados desde las sesiones.</p>
          </div>
        } @else {
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paciente</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actualizado</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              @for (report of recentReports(); track report.id) {
                <tr class="hover:bg-gray-50">
                  <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-sm font-medium text-gray-900">{{ report.patientCode || '-' }}</div>
                    <div class="text-xs text-gray-500">{{ report.patientInitials || '' }}</div>
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {{ reportTypeLabel(report.reportType) }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap">
                    <app-status-badge [status]="report.status" />
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {{ report.updatedAt | date:'dd/MM/yyyy HH:mm' }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-right">
                    <a [routerLink]="['/reports', report.id]"
                       class="text-primary-600 hover:text-primary-800 font-medium">
                      Ver
                    </a>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  recentReports = signal<ReportListDto[]>([]);
  loadingReports = signal(true);
  patientCount = signal(0);
  reportCount = signal(0);
  draftCount = signal(0);

  private readonly reportTypeLabels: Record<string, string> = {
    neuropsychological_evaluation: 'Evaluación neuropsicológica',
    session_progress: 'Progreso de sesión',
    discharge_summary: 'Resumen de alta',
    intervention_plan: 'Plan de intervención',
  };

  constructor(
    public authService: AuthService,
    private reportService: ReportService,
    private patientService: PatientService
  ) {}

  ngOnInit(): void {
    this.loadStats();
    this.loadRecentReports();
  }

  reportTypeLabel(type: string): string {
    return this.reportTypeLabels[type] || type;
  }

  private loadStats(): void {
    this.patientService.getPatients(1, 1).subscribe({
      next: (res) => this.patientCount.set(res.total),
    });

    this.reportService.getReports(1, 1).subscribe({
      next: (res) => this.reportCount.set(res.total),
    });

    this.reportService.getReports(1, 1, 'draft').subscribe({
      next: (res) => this.draftCount.set(res.total),
    });
  }

  private loadRecentReports(): void {
    this.reportService.getReports(1, 5).subscribe({
      next: (res) => {
        this.recentReports.set(res.data);
        this.loadingReports.set(false);
      },
      error: () => {
        this.loadingReports.set(false);
      },
    });
  }
}
