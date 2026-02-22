import { Component, OnInit, signal } from '@angular/core';
import { SlicePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PatientService, PatientDetailDto } from '../../../core/services/patient.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { SessionListComponent } from '../../sessions/session-list/session-list.component';

@Component({
  selector: 'app-patient-detail',
  standalone: true,
  imports: [SlicePipe, RouterLink, StatusBadgeComponent, SessionListComponent],
  template: `
    <div class="p-8">
      @if (patient(); as p) {
        <div class="flex justify-between items-start mb-6">
          <div>
            <div class="flex items-center gap-3">
              <h1 class="text-2xl font-bold text-gray-900">{{ p.name || p.initials || p.code }}</h1>
              <app-status-badge [status]="p.status" />
            </div>
            <p class="text-sm text-gray-500 mt-1">{{ p.code }}</p>
          </div>
          <div class="flex gap-2">
            <a [routerLink]="['/patients', p.id, 'edit']"
               class="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
              Editar
            </a>
            <a [routerLink]="['/patients', p.id, 'sessions', 'new']"
               class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700">
              Nueva sesión
            </a>
          </div>
        </div>

        <!-- Tabs -->
        <div class="border-b border-gray-200 mb-6">
          <nav class="flex gap-8">
            <button (click)="activeTab.set('info')"
                    [class]="activeTab() === 'info' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'"
                    class="pb-3 text-sm font-medium border-b-2 transition-colors">
              Información
            </button>
            <button (click)="activeTab.set('sessions')"
                    [class]="activeTab() === 'sessions' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'"
                    class="pb-3 text-sm font-medium border-b-2 transition-colors">
              Sesiones
            </button>
            <button (click)="activeTab.set('reports')"
                    [class]="activeTab() === 'reports' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'"
                    class="pb-3 text-sm font-medium border-b-2 transition-colors">
              Informes
            </button>
          </nav>
        </div>

        @if (activeTab() === 'info') {
          <div class="bg-white rounded-lg shadow p-6">
            <dl class="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
              <div>
                <dt class="text-sm font-medium text-gray-500">RUT</dt>
                <dd class="mt-1 text-sm text-gray-900">{{ p.rut || '-' }}</dd>
              </div>
              <div>
                <dt class="text-sm font-medium text-gray-500">Fecha de nacimiento</dt>
                <dd class="mt-1 text-sm text-gray-900">{{ p.birthDate ? (p.birthDate | slice:0:10) : '-' }}</dd>
              </div>
              <div>
                <dt class="text-sm font-medium text-gray-500">Diagnóstico principal</dt>
                <dd class="mt-1 text-sm text-gray-900">{{ p.diagnosisPrimary || '-' }}</dd>
              </div>
              <div>
                <dt class="text-sm font-medium text-gray-500">Diagnóstico secundario</dt>
                <dd class="mt-1 text-sm text-gray-900">{{ p.diagnosisSecondary || '-' }}</dd>
              </div>
              <div>
                <dt class="text-sm font-medium text-gray-500">Fuente de derivación</dt>
                <dd class="mt-1 text-sm text-gray-900">{{ p.referralSource || '-' }}</dd>
              </div>
              <div>
                <dt class="text-sm font-medium text-gray-500">Fecha de ingreso</dt>
                <dd class="mt-1 text-sm text-gray-900">{{ p.intakeDate ? (p.intakeDate | slice:0:10) : '-' }}</dd>
              </div>
              @if (p.contextNotes) {
                <div class="md:col-span-2">
                  <dt class="text-sm font-medium text-gray-500">Notas de contexto</dt>
                  <dd class="mt-1 text-sm text-gray-900 whitespace-pre-line">{{ p.contextNotes }}</dd>
                </div>
              }
            </dl>
          </div>
        }

        @if (activeTab() === 'sessions') {
          <app-session-list [patientId]="p.id" />
        }

        @if (activeTab() === 'reports') {
          <div class="bg-white rounded-lg shadow p-6">
            <div class="flex justify-between items-center mb-4">
              <h3 class="text-sm font-medium text-gray-700">Informes del paciente</h3>
              <a [routerLink]="['/reports', 'new']" [queryParams]="{ patientId: p.id }"
                 class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700">
                Nuevo informe
              </a>
            </div>
            <p class="text-gray-500 text-sm">Los informes generados apareceran aqui.</p>
          </div>
        }
      } @else {
        <p class="text-gray-500">Cargando...</p>
      }
    </div>
  `,
})
export class PatientDetailComponent implements OnInit {
  patient = signal<PatientDetailDto | null>(null);
  activeTab = signal<'info' | 'sessions' | 'reports'>('info');

  constructor(
    private route: ActivatedRoute,
    private patientService: PatientService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.patientService.getPatient(id).subscribe({
        next: (res) => this.patient.set(res.data),
      });
    }
  }
}
