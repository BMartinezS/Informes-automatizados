import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { GenerationService } from '../../../core/services/generation.service';
import { ReportService, ReportDetailDto } from '../../../core/services/report.service';

@Component({
  selector: 'app-generation-progress',
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="p-8 max-w-2xl mx-auto">
      <!-- Pre-generation confirmation -->
      @if (!confirmed()) {
        <div class="bg-white rounded-lg shadow-lg p-8">
          @if (loadingReport()) {
            <div class="text-center text-gray-500">Cargando datos del informe...</div>
          } @else if (reportData()) {
            <div class="text-center mb-6">
              <svg class="mx-auto h-12 w-12 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
              </svg>
              <h2 class="mt-3 text-xl font-bold text-gray-900">Confirmar generación</h2>
              <p class="text-sm text-gray-500 mt-1">Revise los datos antes de generar el informe</p>
            </div>

            <div class="bg-gray-50 rounded-lg p-4 space-y-2 text-sm mb-6">
              <div class="flex justify-between">
                <span class="text-gray-500">Tipo de informe:</span>
                <span class="font-medium text-gray-900">{{ reportTypeLabel(reportData()!.reportType) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">Versión:</span>
                <span class="font-medium text-gray-900">v{{ reportData()!.version }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">Creado:</span>
                <span class="font-medium text-gray-900">{{ reportData()!.createdAt | date:'dd/MM/yyyy HH:mm' }}</span>
              </div>
            </div>

            <p class="text-xs text-gray-400 text-center mb-6">
              La generación utiliza IA para procesar las notas clínicas en un informe profesional.
              El proceso toma entre 15 y 45 segundos.
            </p>

            <div class="flex justify-center gap-3">
              <button (click)="goBack()"
                      class="px-6 py-2.5 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50">
                Cancelar
              </button>
              <button (click)="confirmAndStart()"
                      class="px-6 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700">
                Generar borrador
              </button>
            </div>
          }
        </div>
      } @else {
        <!-- Generation progress -->
        <div class="bg-white rounded-lg shadow-lg p-8">
          <div class="text-center mb-8">
            @switch (generation.state().status) {
              @case ('running') {
                <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary-100 mb-4">
                  <svg class="animate-spin h-8 w-8 text-primary-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                </div>
                <h2 class="text-xl font-bold text-gray-900">Generando informe...</h2>
                <p class="text-sm text-gray-500 mt-1">Esto puede tomar entre 15 y 45 segundos</p>
              }
              @case ('completed') {
                <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
                  <svg class="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                </div>
                <h2 class="text-xl font-bold text-gray-900">Informe generado</h2>
                <p class="text-sm text-gray-500 mt-1">El informe está listo para revisión</p>
              }
              @case ('failed') {
                <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-4">
                  <svg class="h-8 w-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                  </svg>
                </div>
                <h2 class="text-xl font-bold text-gray-900">Error en la generación</h2>
                <p class="text-sm text-red-600 mt-1">{{ generation.state().errorMessage }}</p>
              }
            }
          </div>

          <!-- Steps Progress -->
          <div class="space-y-3">
            @for (step of generation.state().steps; track step.stepNumber) {
              <div class="flex items-center gap-3 p-3 rounded-lg"
                   [class.bg-gray-50]="step.status === 'pending'"
                   [class.bg-blue-50]="step.status === 'running'"
                   [class.bg-green-50]="step.status === 'completed'"
                   [class.bg-yellow-50]="step.status === 'fallback'"
                   [class.bg-red-50]="step.status === 'failed'">

                <div class="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium"
                     [class.bg-gray-200]="step.status === 'pending'"
                     [class.text-gray-500]="step.status === 'pending'"
                     [class.bg-primary-500]="step.status === 'running'"
                     [class.text-white]="step.status === 'running'"
                     [class.bg-green-500]="step.status === 'completed'"
                     [class.bg-yellow-500]="step.status === 'fallback'"
                     [class.bg-red-500]="step.status === 'failed'">
                  @if (step.status === 'running') {
                    <svg class="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  } @else if (step.status === 'completed') {
                    <svg class="h-4 w-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                  } @else if (step.status === 'fallback') {
                    <svg class="h-4 w-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01"></path>
                    </svg>
                  } @else if (step.status === 'failed') {
                    <svg class="h-4 w-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                  } @else {
                    {{ step.stepNumber }}
                  }
                </div>

                <div class="flex-1">
                  <p class="text-sm font-medium"
                     [class.text-gray-500]="step.status === 'pending'"
                     [class.text-primary-700]="step.status === 'running'"
                     [class.text-green-700]="step.status === 'completed'"
                     [class.text-yellow-700]="step.status === 'fallback'"
                     [class.text-red-700]="step.status === 'failed'">
                    {{ step.stepName }}
                  </p>
                  @if (step.status === 'fallback' && step.fallbackReason) {
                    <p class="text-xs text-yellow-600 mt-0.5">Modo alternativo: {{ step.fallbackReason }}</p>
                  }
                </div>

                @if (step.durationMs) {
                  <span class="text-xs text-gray-400">{{ (step.durationMs / 1000).toFixed(1) }}s</span>
                }
              </div>
            }
          </div>

          <!-- Action buttons -->
          <div class="mt-8 flex justify-center gap-3">
            @if (generation.state().status === 'completed') {
              <button (click)="goToReport()"
                      class="px-6 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700">
                Revisar informe
              </button>
            }
            @if (generation.state().status === 'failed') {
              <button (click)="retry()"
                      class="px-6 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700">
                Reintentar
              </button>
              <button (click)="goToReport()"
                      class="px-6 py-2.5 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50">
                Volver al informe
              </button>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class GenerationProgressComponent implements OnInit, OnDestroy {
  private reportId = '';
  private sub: Subscription | null = null;

  confirmed = signal(false);
  loadingReport = signal(true);
  reportData = signal<ReportDetailDto | null>(null);

  private readonly reportTypeLabels: Record<string, string> = {
    neuropsychological_evaluation: 'Evaluación neuropsicológica',
    session_progress: 'Progreso de sesión',
    discharge_summary: 'Resumen de alta',
    intervention_plan: 'Plan de intervención',
  };

  constructor(
    public generation: GenerationService,
    private reportService: ReportService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.reportId = this.route.snapshot.paramMap.get('reportId') || '';
    if (this.reportId) {
      this.reportService.getReport(this.reportId).subscribe({
        next: (res) => {
          this.reportData.set(res.data);
          this.loadingReport.set(false);
        },
        error: () => {
          this.loadingReport.set(false);
        },
      });
    }
  }

  reportTypeLabel(type: string): string {
    return this.reportTypeLabels[type] || type;
  }

  confirmAndStart(): void {
    this.confirmed.set(true);

    this.sub = this.generation.completed$.subscribe(() => {
      setTimeout(() => this.goToReport(), 1500);
    });

    this.generation.startGeneration(this.reportId).subscribe({
      error: () => {
        // HTTP error starting generation - state will show as failed
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/reports', this.reportId]);
  }

  ngOnDestroy(): void {
    this.generation.disconnect();
    this.sub?.unsubscribe();
  }

  goToReport(): void {
    this.router.navigate(['/reports', this.reportId]);
  }

  retry(): void {
    if (this.reportId) {
      this.generation.startGeneration(this.reportId).subscribe();
    }
  }
}
