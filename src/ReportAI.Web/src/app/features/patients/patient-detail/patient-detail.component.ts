import { Component, OnInit, signal } from '@angular/core';
import { SlicePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PatientService, PatientDetailDto } from '../../../core/services/patient.service';
import { TemplateService, TemplateInferenceResult, TemplateListDto } from '../../../core/services/template.service';
import { LivingBuilderService } from '../../../core/services/living-builder.service';
import { InitializeBuilderDto } from '../../../core/services/report-builder.service';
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
          <!-- Documentar sesion action -->
          <div class="mb-4 flex justify-end">
            <button
              (click)="startCopilotReport(p.id)"
              [disabled]="isStartingCopilot()"
              class="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors"
            >
              @if (isStartingCopilot()) {
                <svg class="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Preparando...</span>
              } @else {
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                </svg>
                <span>Documentar sesión</span>
              }
            </button>
          </div>

          <!-- Template selector modal -->
          @if (showTemplateSelector()) {
            <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50" (click)="showTemplateSelector.set(false)">
              <div class="bg-white rounded-xl shadow-xl p-6 max-w-md w-full mx-4" (click)="$event.stopPropagation()">
                <h3 class="text-lg font-semibold text-gray-900 mb-1">Seleccionar plantilla</h3>
                <p class="text-sm text-gray-500 mb-4">No se pudo detectar la plantilla automáticamente. Seleccione una:</p>
                <div class="space-y-2 max-h-64 overflow-y-auto">
                  @for (t of availableTemplates(); track t.id) {
                    <button
                      (click)="selectTemplateAndStart(t.id, t.reportType)"
                      class="w-full text-left px-4 py-3 border border-gray-200 rounded-lg hover:bg-primary-50 hover:border-primary-300 transition-colors"
                    >
                      <p class="text-sm font-medium text-gray-900">{{ t.name }}</p>
                      <p class="text-xs text-gray-500">{{ t.reportType }}</p>
                    </button>
                  }
                </div>
                <button (click)="showTemplateSelector.set(false)" class="mt-4 w-full py-2 text-sm text-gray-500 hover:text-gray-700">
                  Cancelar
                </button>
              </div>
            </div>
          }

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
  isStartingCopilot = signal(false);
  showTemplateSelector = signal(false);
  availableTemplates = signal<TemplateListDto[]>([]);
  private pendingPatientId = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private patientService: PatientService,
    private templateService: TemplateService,
    private livingBuilder: LivingBuilderService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.patientService.getPatient(id).subscribe({
        next: (res) => this.patient.set(res.data),
      });
    }
  }

  startCopilotReport(patientId: string): void {
    this.isStartingCopilot.set(true);
    this.pendingPatientId = patientId;

    // Try to auto-detect the best template
    this.templateService.inferTemplate(patientId).subscribe({
      next: (res) => {
        const matches = res.data || [];
        const bestMatch = matches.find((m) => m.confidence > 0.7);

        if (bestMatch) {
          this.initializeCopilotReport(patientId, bestMatch.templateId, bestMatch.reportType);
        } else {
          // Show template selector
          this.isStartingCopilot.set(false);
          this.loadTemplatesForSelector();
        }
      },
      error: () => {
        // Fallback: show template selector
        this.isStartingCopilot.set(false);
        this.loadTemplatesForSelector();
      },
    });
  }

  selectTemplateAndStart(templateId: string, reportType: string): void {
    this.showTemplateSelector.set(false);
    this.isStartingCopilot.set(true);
    this.initializeCopilotReport(this.pendingPatientId, templateId, reportType);
  }

  private loadTemplatesForSelector(): void {
    this.templateService.getSystemTemplates().subscribe({
      next: (res) => {
        this.availableTemplates.set(res.data || []);
        this.showTemplateSelector.set(true);
      },
    });
  }

  private initializeCopilotReport(patientId: string, templateId: string, reportType: string): void {
    const dto: InitializeBuilderDto = {
      patientId,
      templateId,
      reportType,
      sessionIds: [],
    };

    this.livingBuilder.initialize(dto).subscribe({
      next: (res) => {
        this.isStartingCopilot.set(false);
        this.router.navigate(['/reports', 'living', res.data.reportId], {
          queryParams: { templateId },
        });
      },
      error: () => {
        this.isStartingCopilot.set(false);
      },
    });
  }
}
