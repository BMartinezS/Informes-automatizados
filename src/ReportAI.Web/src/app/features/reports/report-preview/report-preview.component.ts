import { Component, signal, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReportService, ReportDetailDto } from '../../../core/services/report.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-report-preview',
  standalone: true,
  imports: [RouterLink, DatePipe, FormsModule, StatusBadgeComponent],
  template: `
    <div class="p-8">
      @if (loading()) {
        <div class="text-center py-12 text-gray-500">Cargando informe...</div>
      } @else if (report()) {
        <!-- Header -->
        <div class="flex items-center justify-between mb-6">
          <div>
            <a routerLink="/reports" class="text-sm text-primary-600 hover:text-primary-800 mb-2 inline-block">
              &larr; Volver a informes
            </a>
            <h1 class="text-2xl font-bold text-gray-900">
              {{ reportTypeLabel(report()!.reportType) }}
            </h1>
            <p class="text-sm text-gray-500 mt-1">
              Versión {{ report()!.version }} &middot; Creado {{ report()!.createdAt | date:'dd/MM/yyyy HH:mm' }}
            </p>
          </div>
          <div class="flex items-center gap-3">
            <app-status-badge [status]="report()!.status" />
            @if (report()!.status === 'draft') {
              <button (click)="generateReport()"
                      class="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700">
                Generar informe
              </button>
            }
            @if (report()!.status === 'confirmed' || report()!.status === 'exported') {
              <button (click)="exportReport()" [disabled]="exporting()"
                      class="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50">
                {{ exporting() ? 'Exportando...' : 'Exportar DOCX' }}
              </button>
            }
          </div>
        </div>

        <!-- Sections -->
        <div class="space-y-6">
          @for (key of sectionKeys(); track key) {
            <div class="bg-white rounded-lg shadow overflow-hidden">
              <div class="flex items-center justify-between px-6 py-4 bg-gray-50 border-b">
                <h2 class="text-lg font-semibold text-gray-900">{{ sectionLabel(key) }}</h2>
                <div class="flex items-center gap-2">
                  @if (isSectionConfirmed(key)) {
                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      Confirmada
                    </span>
                  } @else {
                    @if (editingSection() !== key) {
                      <button (click)="startEditing(key)"
                              class="text-sm text-primary-600 hover:text-primary-800 font-medium">
                        Editar
                      </button>
                      <button (click)="startAdjust(key)"
                              class="text-sm text-amber-600 hover:text-amber-800 font-medium">
                        Pedir ajuste
                      </button>
                    }
                    <button (click)="confirmSection(key)" [disabled]="confirmingSection() === key"
                            class="text-sm text-green-600 hover:text-green-800 font-medium disabled:opacity-50">
                      {{ confirmingSection() === key ? 'Confirmando...' : 'Confirmar' }}
                    </button>
                  }
                </div>
              </div>

              <div class="px-6 py-4">
                @if (editingSection() === key) {
                  <div>
                    <textarea [(ngModel)]="editContent" rows="8"
                              class="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-primary-500 focus:border-primary-500">
                    </textarea>
                    <div class="flex justify-end gap-2 mt-3">
                      <button (click)="cancelEditing()"
                              class="px-3 py-1.5 text-sm border border-gray-300 rounded-md hover:bg-gray-50">
                        Cancelar
                      </button>
                      <button (click)="saveSection(key)" [disabled]="savingSection()"
                              class="px-3 py-1.5 text-sm bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50">
                        {{ savingSection() ? 'Guardando...' : 'Guardar' }}
                      </button>
                    </div>
                  </div>
                } @else {
                  <div class="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap">{{ getSectionContent(key) }}</div>
                }

                <!-- Adjust section panel -->
                @if (adjustingSection() === key) {
                  <div class="mt-4 border-t pt-4">
                    <label class="block text-sm font-medium text-gray-700 mb-1">Instrucción de ajuste</label>
                    <input type="text" [(ngModel)]="adjustInstruction"
                           class="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-amber-500 focus:border-amber-500"
                           placeholder="Ej: Más formal, Agrega referencia al MOHO, Acorta esta sección">
                    <div class="flex justify-end gap-2 mt-2">
                      <button (click)="cancelAdjust()"
                              class="px-3 py-1.5 text-sm border border-gray-300 rounded-md hover:bg-gray-50">
                        Cancelar
                      </button>
                      <button (click)="submitAdjust(key)" [disabled]="adjustingInProgress() || !adjustInstruction.trim()"
                              class="px-3 py-1.5 text-sm bg-amber-600 text-white rounded-md hover:bg-amber-700 disabled:opacity-50">
                        {{ adjustingInProgress() ? 'Ajustando con IA...' : 'Ajustar' }}
                      </button>
                    </div>
                  </div>
                }
              </div>
            </div>
          }
        </div>

        <!-- Validation Results -->
        @if (report()!.validationAnswers && !report()!.validationAnswers!['skipped']) {
          <div class="mt-8 bg-white rounded-lg shadow overflow-hidden">
            <div class="px-6 py-4 border-b" [class.bg-green-50]="report()!.validationAnswers!['valid']" [class.bg-amber-50]="!report()!.validationAnswers!['valid']">
              <div class="flex items-center gap-2">
                @if (report()!.validationAnswers!['valid']) {
                  <svg class="h-5 w-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                  <h3 class="text-sm font-semibold text-green-800">Validación automática aprobada</h3>
                } @else {
                  <svg class="h-5 w-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"/>
                  </svg>
                  <h3 class="text-sm font-semibold text-amber-800">Validación automática: se encontraron observaciones</h3>
                }
              </div>
            </div>

            <div class="px-6 py-4 space-y-4">
              <!-- Issues -->
              @if (getValidationIssues().length > 0) {
                <div>
                  <h4 class="text-sm font-medium text-gray-700 mb-2">Observaciones encontradas</h4>
                  <div class="space-y-2">
                    @for (issue of getValidationIssues(); track issue.finding) {
                      <div class="bg-gray-50 rounded-lg p-3">
                        <p class="text-sm font-medium text-gray-800">{{ issue.finding }}</p>
                        @if (issue.details && issue.details.length > 0) {
                          <ul class="mt-1 space-y-0.5">
                            @for (detail of issue.details; track detail) {
                              <li class="text-xs text-gray-600 pl-3 border-l-2 border-gray-300">{{ detail }}</li>
                            }
                          </ul>
                        }
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- Validation Questions -->
              @if (getValidationQuestions().length > 0) {
                <div>
                  <h4 class="text-sm font-medium text-gray-700 mb-2">Preguntas para completar el informe</h4>
                  <p class="text-xs text-gray-500 mb-2">Responda estas preguntas editando las secciones correspondientes para mejorar la calidad del informe.</p>
                  <ol class="space-y-1.5">
                    @for (q of getValidationQuestions(); track q; let i = $index) {
                      <li class="flex gap-2 text-sm text-gray-700">
                        <span class="flex-shrink-0 w-5 h-5 rounded-full bg-amber-100 text-amber-700 text-xs flex items-center justify-center font-medium">{{ i + 1 }}</span>
                        <span>{{ q }}</span>
                      </li>
                    }
                  </ol>
                </div>
              }
            </div>
          </div>
        }

        <!-- Metadata -->
        @if (report()!.generationMetadata) {
          <div class="mt-8 bg-white rounded-lg shadow p-6">
            <h3 class="text-sm font-medium text-gray-500 mb-3">Metadata de generación</h3>

            @if (report()!.generationMetadata!['qualityScore'] !== undefined) {
              <div class="mb-4 p-3 rounded-lg flex items-center gap-3"
                   [class.bg-green-50]="report()!.generationMetadata!['qualityLevel'] === 'alto'"
                   [class.bg-amber-50]="report()!.generationMetadata!['qualityLevel'] === 'medio'"
                   [class.bg-red-50]="report()!.generationMetadata!['qualityLevel'] === 'bajo'">
                <div class="flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold"
                     [class.bg-green-200]="report()!.generationMetadata!['qualityLevel'] === 'alto'"
                     [class.text-green-800]="report()!.generationMetadata!['qualityLevel'] === 'alto'"
                     [class.bg-amber-200]="report()!.generationMetadata!['qualityLevel'] === 'medio'"
                     [class.text-amber-800]="report()!.generationMetadata!['qualityLevel'] === 'medio'"
                     [class.bg-red-200]="report()!.generationMetadata!['qualityLevel'] === 'bajo'"
                     [class.text-red-800]="report()!.generationMetadata!['qualityLevel'] === 'bajo'">
                  {{ report()!.generationMetadata!['qualityScore'] }}
                </div>
                <div>
                  <p class="text-sm font-medium"
                     [class.text-green-800]="report()!.generationMetadata!['qualityLevel'] === 'alto'"
                     [class.text-amber-800]="report()!.generationMetadata!['qualityLevel'] === 'medio'"
                     [class.text-red-800]="report()!.generationMetadata!['qualityLevel'] === 'bajo'">
                    Calidad del informe: {{ report()!.generationMetadata!['qualityLevel'] }}
                  </p>
                  @if (report()!.generationMetadata!['qualitySummary']) {
                    <p class="text-xs text-gray-600 mt-0.5">{{ report()!.generationMetadata!['qualitySummary'] }}</p>
                  }
                </div>
              </div>
            }

            <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              @if (report()!.generationMetadata!['model']) {
                <div>
                  <span class="text-gray-500">Modelo:</span>
                  <span class="ml-1 text-gray-900">{{ report()!.generationMetadata!['model'] }}</span>
                </div>
              }
              @if (report()!.generationMetadata!['totalTokens']) {
                <div>
                  <span class="text-gray-500">Tokens:</span>
                  <span class="ml-1 text-gray-900">{{ report()!.generationMetadata!['totalTokens'] }}</span>
                </div>
              }
              @if (report()!.generationMetadata!['durationMs']) {
                <div>
                  <span class="text-gray-500">Duración:</span>
                  <span class="ml-1 text-gray-900">{{ (report()!.generationMetadata!['durationMs'] / 1000).toFixed(1) }}s</span>
                </div>
              }
            </div>
          </div>
        }

        @if (report()!.exportedFileUrl) {
          <div class="mt-4 bg-indigo-50 rounded-lg p-4 flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-indigo-800">Documento exportado</p>
              <p class="text-xs text-indigo-600 mt-1">Exportado el {{ report()!.exportedAt | date:'dd/MM/yyyy HH:mm' }}</p>
            </div>
            <button (click)="exportReport()" [disabled]="exporting()"
                    class="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50">
              Descargar
            </button>
          </div>
        }
      } @else {
        <div class="text-center py-12 text-gray-500">Informe no encontrado.</div>
      }
    </div>
  `,
})
export class ReportPreviewComponent implements OnInit {
  report = signal<ReportDetailDto | null>(null);
  loading = signal(true);
  sectionKeys = signal<string[]>([]);
  editingSection = signal<string | null>(null);
  editContent = '';
  savingSection = signal(false);
  confirmingSection = signal<string | null>(null);
  exporting = signal(false);
  adjustingSection = signal<string | null>(null);
  adjustInstruction = '';
  adjustingInProgress = signal(false);

  private readonly reportTypeLabels: Record<string, string> = {
    neuropsychological_evaluation: 'Evaluación neuropsicológica',
    session_progress: 'Progreso de sesión',
    session: 'Informe de sesión',
    progress: 'Informe de progreso',
    evaluation: 'Informe de evaluación',
    discharge_summary: 'Resumen de alta',
    intervention_plan: 'Plan de intervención',
  };

  private readonly sectionLabels: Record<string, string> = {
    identification: 'Identificación',
    reason_for_consultation: 'Motivo de consulta',
    background: 'Antecedentes',
    evaluation_instruments: 'Instrumentos de evaluación',
    results: 'Resultados',
    clinical_interpretation: 'Interpretación clínica',
    conclusions: 'Conclusiones',
    recommendations: 'Recomendaciones',
    session_summary: 'Resumen de sesión',
    objectives_worked: 'Objetivos trabajados',
    observations: 'Observaciones',
    next_steps: 'Próximos pasos',
    datos_paciente: 'Datos del paciente',
    contextualizacion: 'Contextualización',
    resultados_evaluacion: 'Resultados de evaluación',
    interpretacion_clinica: 'Interpretación clínica',
    observaciones_clinicas: 'Observaciones clínicas',
    indicaciones: 'Indicaciones',
    observaciones_adicionales: 'Observaciones adicionales',
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private reportService: ReportService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadReport(id);
    }
  }

  reportTypeLabel(type: string): string {
    return this.reportTypeLabels[type] || type;
  }

  sectionLabel(key: string): string {
    return this.sectionLabels[key] || key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }

  getSectionContent(key: string): string {
    const content = this.report()?.finalContent ?? this.report()?.generatedContent;
    return content?.[key] ?? '';
  }

  isSectionConfirmed(key: string): boolean {
    return this.report()?.sectionsConfirmed?.includes(key) ?? false;
  }

  startEditing(key: string): void {
    this.cancelAdjust();
    this.editContent = this.getSectionContent(key);
    this.editingSection.set(key);
  }

  cancelEditing(): void {
    this.editingSection.set(null);
    this.editContent = '';
  }

  saveSection(key: string): void {
    const reportId = this.report()?.id;
    if (!reportId) return;

    this.savingSection.set(true);
    this.reportService.updateSection(reportId, key, this.editContent).subscribe({
      next: (res) => {
        this.report.set(res.data);
        this.editingSection.set(null);
        this.editContent = '';
        this.savingSection.set(false);
      },
      error: () => {
        this.savingSection.set(false);
      },
    });
  }

  confirmSection(key: string): void {
    const reportId = this.report()?.id;
    if (!reportId) return;

    this.confirmingSection.set(key);
    this.reportService.confirmSection(reportId, key).subscribe({
      next: (res) => {
        this.report.set(res.data);
        this.confirmingSection.set(null);
      },
      error: () => {
        this.confirmingSection.set(null);
      },
    });
  }

  generateReport(): void {
    const id = this.report()?.id;
    if (id) {
      this.router.navigate(['/reports', id, 'generate']);
    }
  }

  exportReport(): void {
    const reportId = this.report()?.id;
    if (!reportId) return;

    this.exporting.set(true);
    this.reportService.exportReport(reportId).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `informe-${reportId}.docx`;
        a.click();
        URL.revokeObjectURL(url);
        this.exporting.set(false);
      },
      error: () => {
        this.exporting.set(false);
      },
    });
  }

  startAdjust(key: string): void {
    this.cancelEditing();
    this.adjustInstruction = '';
    this.adjustingSection.set(key);
  }

  cancelAdjust(): void {
    this.adjustingSection.set(null);
    this.adjustInstruction = '';
  }

  submitAdjust(key: string): void {
    const reportId = this.report()?.id;
    if (!reportId || !this.adjustInstruction.trim()) return;

    this.adjustingInProgress.set(true);
    const currentContent = this.getSectionContent(key);

    this.reportService.adjustSection(reportId, key, this.adjustInstruction, currentContent).subscribe({
      next: (res) => {
        this.report.set(res.data);
        this.adjustingSection.set(null);
        this.adjustInstruction = '';
        this.adjustingInProgress.set(false);
      },
      error: () => {
        this.adjustingInProgress.set(false);
      },
    });
  }

  getValidationIssues(): Array<{ check: string; details: string[]; finding: string }> {
    const va = this.report()?.validationAnswers;
    if (!va || !va['issues']) return [];
    return va['issues'] as Array<{ check: string; details: string[]; finding: string }>;
  }

  getValidationQuestions(): string[] {
    const va = this.report()?.validationAnswers;
    if (!va || !va['validation_questions']) return [];
    return va['validation_questions'] as string[];
  }

  private loadReport(id: string): void {
    this.reportService.getReport(id).subscribe({
      next: (res) => {
        this.report.set(res.data);
        const content = res.data.finalContent ?? res.data.generatedContent;
        this.sectionKeys.set(content ? Object.keys(content) : []);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }
}
