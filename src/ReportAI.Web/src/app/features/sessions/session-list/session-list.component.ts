import { Component, OnInit, input, signal } from '@angular/core';
import { SlicePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SessionService, SessionListDto } from '../../../core/services/session.service';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';

@Component({
  selector: 'app-session-list',
  standalone: true,
  imports: [SlicePipe, RouterLink, PaginationComponent],
  template: `
    <div>
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-lg font-semibold text-gray-900">Sesiones</h2>
        <a [routerLink]="['/patients', patientId(), 'sessions', 'new']"
           class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors">
          Nueva sesión
        </a>
      </div>

      @if (loading()) {
        <div class="bg-white rounded-lg shadow p-6">
          <p class="text-gray-500 text-sm">Cargando sesiones...</p>
        </div>
      } @else if (sessions().length === 0) {
        <div class="bg-white rounded-lg shadow p-12 text-center">
          <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
          </svg>
          <p class="mt-2 text-gray-500 text-sm">No hay sesiones registradas.</p>
          <a [routerLink]="['/patients', patientId(), 'sessions', 'new']"
             class="text-primary-600 text-sm font-medium hover:text-primary-500 mt-2 inline-block">
            Registrar primera sesión
          </a>
        </div>
      } @else {
        <div class="bg-white rounded-lg shadow overflow-hidden">
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">#</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Duración</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Modo</th>
                <th class="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              @for (session of sessions(); track session.id) {
                <tr class="hover:bg-gray-50">
                  <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {{ session.sessionNumber }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {{ session.sessionDate | slice:0:10 }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {{ session.durationMinutes ? session.durationMinutes + ' min' : '-' }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {{ formatInputMode(session.inputMode) }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                    <a [routerLink]="['/patients', patientId(), 'sessions', session.id]"
                       class="text-primary-600 hover:text-primary-900">
                      Editar
                    </a>
                    <button (click)="onDelete(session.id)"
                            class="text-red-600 hover:text-red-900">
                      Eliminar
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>

          @if (total() > pageSize()) {
            <app-pagination
              [page]="page()"
              [pageSize]="pageSize()"
              [total]="total()"
              (pageChange)="onPageChange($event)" />
          }
        </div>
      }
    </div>
  `,
})
export class SessionListComponent implements OnInit {
  patientId = input.required<string>();

  sessions = signal<SessionListDto[]>([]);
  page = signal(1);
  pageSize = signal(20);
  total = signal(0);
  loading = signal(false);

  constructor(private sessionService: SessionService) {}

  ngOnInit(): void {
    this.loadSessions();
  }

  onPageChange(newPage: number): void {
    this.page.set(newPage);
    this.loadSessions();
  }

  onDelete(sessionId: string): void {
    if (!confirm('¿Está seguro de que desea eliminar esta sesión? Esta acción no se puede deshacer.')) {
      return;
    }

    this.sessionService.deleteSession(this.patientId(), sessionId).subscribe({
      next: () => this.loadSessions(),
      error: () => alert('Error al eliminar la sesión.'),
    });
  }

  formatInputMode(mode: string): string {
    const labels: Record<string, string> = {
      text: 'Texto',
      audio: 'Audio',
      form: 'Formulario',
      mixed: 'Mixto',
    };
    return labels[mode] || mode;
  }

  private loadSessions(): void {
    this.loading.set(true);
    this.sessionService
      .getSessionsByPatient(this.patientId(), this.page(), this.pageSize())
      .subscribe({
        next: (res) => {
          this.sessions.set(res.data);
          this.total.set(res.total);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }
}
