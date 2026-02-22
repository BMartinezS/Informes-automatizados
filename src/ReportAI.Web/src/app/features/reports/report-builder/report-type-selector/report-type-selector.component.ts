import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import {
  ReportBuilderService,
  SuggestedSessionDto,
} from '../../../../core/services/report-builder.service';
import {
  ReportService,
  TemplateListDto,
} from '../../../../core/services/report.service';
import { LivingBuilderService } from '../../../../core/services/living-builder.service';
import { SessionSelectorComponent } from '../session-selector/session-selector.component';

interface ReportTypeOption {
  value: string;
  label: string;
  description: string;
  icon: string;
}

@Component({
  selector: 'app-report-type-selector',
  standalone: true,
  imports: [CommonModule, SessionSelectorComponent],
  template: `
    <div class="p-8 max-w-2xl mx-auto">
      <h1 class="text-2xl font-bold text-gray-900 mb-2">Nuevo informe</h1>
      <p class="text-sm text-gray-500 mb-8">
        Seleccione el tipo, las sesiones y la plantilla para el informe.
      </p>

      <!-- Step indicator -->
      <div class="flex items-center gap-2 mb-8">
        @for (s of [1, 2, 3, 4]; track s) {
          <div
            class="flex items-center gap-2"
            [class.opacity-40]="step() < s"
          >
            <div
              class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium"
              [class.bg-primary-600]="step() >= s"
              [class.text-white]="step() >= s"
              [class.bg-gray-200]="step() < s"
              [class.text-gray-500]="step() < s"
            >
              @if (step() > s) {
                <svg
                  class="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              } @else {
                {{ s }}
              }
            </div>
            <span class="text-sm font-medium" [class.text-gray-900]="step() >= s" [class.text-gray-400]="step() < s">
              {{ stepLabels[s - 1] }}
            </span>
          </div>
          @if (s < 4) {
            <div class="flex-1 h-px bg-gray-200"></div>
          }
        }
      </div>

      <div class="bg-white rounded-lg shadow p-6">
        <!-- Step 1: Report type -->
        @if (step() === 1) {
          <h2 class="text-lg font-semibold text-gray-900 mb-4">
            Tipo de informe
          </h2>
          <div class="space-y-3">
            @for (type of reportTypes; track type.value) {
              <label
                class="flex items-start gap-4 p-4 border rounded-lg cursor-pointer transition-colors"
                [class.border-primary-500]="selectedType() === type.value"
                [class.bg-primary-50]="selectedType() === type.value"
                [class.border-gray-200]="selectedType() !== type.value"
                [class.hover:border-gray-300]="selectedType() !== type.value"
              >
                <input
                  type="radio"
                  name="reportType"
                  [value]="type.value"
                  [checked]="selectedType() === type.value"
                  (change)="selectedType.set(type.value)"
                  class="mt-1 h-4 w-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                />
                <div>
                  <p class="text-sm font-medium text-gray-900">
                    {{ type.label }}
                  </p>
                  <p class="text-xs text-gray-500 mt-0.5">
                    {{ type.description }}
                  </p>
                </div>
              </label>
            }
          </div>
          <div class="mt-6 flex justify-end">
            <button
              (click)="step.set(2)"
              [disabled]="!selectedType()"
              class="px-6 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              Siguiente
            </button>
          </div>
        }

        <!-- Step 2: Session selection -->
        @if (step() === 2) {
          <h2 class="text-lg font-semibold text-gray-900 mb-4">
            Sesiones a incluir
          </h2>
          <app-session-selector
            [patientId]="patientId"
            [reportType]="selectedType()"
            (selectionChanged)="onSessionsChanged($event)"
          />
          <div class="mt-6 flex justify-between">
            <button
              (click)="step.set(1)"
              class="px-6 py-2.5 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50"
            >
              Anterior
            </button>
            <button
              (click)="step.set(3)"
              [disabled]="selectedSessionIds().length === 0"
              class="px-6 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              Siguiente
            </button>
          </div>
        }

        <!-- Step 3: Template selection -->
        @if (step() === 3) {
          <h2 class="text-lg font-semibold text-gray-900 mb-4">Plantilla</h2>
          @if (loadingTemplates()) {
            <p class="text-sm text-gray-500">Cargando plantillas...</p>
          } @else if (filteredTemplates().length === 0) {
            <div class="text-center py-6">
              <p class="text-sm text-gray-500">
                No hay plantillas disponibles para este tipo de informe.
              </p>
              <p class="text-xs text-gray-400 mt-1">
                Cree una plantilla en la seccion Plantillas.
              </p>
            </div>
          } @else {
            <div class="space-y-3">
              @for (t of filteredTemplates(); track t.id) {
                <label
                  class="flex items-center gap-4 p-4 border rounded-lg cursor-pointer transition-colors"
                  [class.border-primary-500]="selectedTemplateId() === t.id"
                  [class.bg-primary-50]="selectedTemplateId() === t.id"
                  [class.border-gray-200]="selectedTemplateId() !== t.id"
                  [class.hover:border-gray-300]="selectedTemplateId() !== t.id"
                >
                  <input
                    type="radio"
                    name="template"
                    [value]="t.id"
                    [checked]="selectedTemplateId() === t.id"
                    (change)="selectedTemplateId.set(t.id)"
                    class="h-4 w-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                  />
                  <div class="flex-1">
                    <p class="text-sm font-medium text-gray-900">
                      {{ t.name }}
                    </p>
                    <p class="text-xs text-gray-500">
                      v{{ t.version }}
                      @for (tag of t.specialtyTags; track tag) {
                        &middot;
                        <span class="text-primary-600">{{ tag }}</span>
                      }
                    </p>
                  </div>
                </label>
              }
            </div>
          }
          <div class="mt-6 flex justify-between">
            <button
              (click)="step.set(2)"
              class="px-6 py-2.5 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50"
            >
              Anterior
            </button>
            <button
              (click)="step.set(4)"
              [disabled]="!selectedTemplateId()"
              class="px-6 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              Siguiente
            </button>
          </div>
        }

        <!-- Step 4: Builder mode selection -->
        @if (step() === 4) {
          <h2 class="text-lg font-semibold text-gray-900 mb-4">
            Modo de edicion
          </h2>
          <div class="space-y-3">
            <label
              class="flex items-start gap-4 p-4 border rounded-lg cursor-pointer transition-colors"
              [class.border-primary-500]="selectedBuilderMode() === 'interactive'"
              [class.bg-primary-50]="selectedBuilderMode() === 'interactive'"
              [class.border-gray-200]="selectedBuilderMode() !== 'interactive'"
              [class.hover:border-gray-300]="selectedBuilderMode() !== 'interactive'"
            >
              <input
                type="radio"
                name="builderMode"
                value="interactive"
                [checked]="selectedBuilderMode() === 'interactive'"
                (change)="selectedBuilderMode.set('interactive')"
                class="mt-1 h-4 w-4 text-primary-600 border-gray-300 focus:ring-primary-500"
              />
              <div>
                <p class="text-sm font-medium text-gray-900">
                  Secciones guiadas
                </p>
                <p class="text-xs text-gray-500 mt-0.5">
                  La IA genera cada seccion por separado. Ideal si prefiere revisar seccion por seccion.
                </p>
              </div>
            </label>
            <label
              class="flex items-start gap-4 p-4 border rounded-lg cursor-pointer transition-colors"
              [class.border-primary-500]="selectedBuilderMode() === 'document'"
              [class.bg-primary-50]="selectedBuilderMode() === 'document'"
              [class.border-gray-200]="selectedBuilderMode() !== 'document'"
              [class.hover:border-gray-300]="selectedBuilderMode() !== 'document'"
            >
              <input
                type="radio"
                name="builderMode"
                value="document"
                [checked]="selectedBuilderMode() === 'document'"
                (change)="selectedBuilderMode.set('document')"
                class="mt-1 h-4 w-4 text-primary-600 border-gray-300 focus:ring-primary-500"
              />
              <div>
                <p class="text-sm font-medium text-gray-900">
                  Editor libre
                </p>
                <p class="text-xs text-gray-500 mt-0.5">
                  Escriba libremente con asistencia de IA inline. Inserte bloques, datos y tablas con comandos.
                </p>
              </div>
            </label>
          </div>
          <div class="mt-6 flex justify-between">
            <button
              (click)="step.set(3)"
              class="px-6 py-2.5 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50"
            >
              Anterior
            </button>
            <button
              (click)="startBuilder()"
              [disabled]="!selectedBuilderMode() || initializing()"
              class="px-6 py-2.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {{ initializing() ? 'Inicializando...' : 'Iniciar builder' }}
            </button>
          </div>
        }

        @if (error()) {
          <div class="mt-4 text-sm text-red-600 bg-red-50 p-3 rounded-md">
            {{ error() }}
          </div>
        }
      </div>
    </div>
  `,
})
export class ReportTypeSelectorComponent implements OnInit {
  patientId = '';
  step = signal(1);
  selectedType = signal('');
  selectedSessionIds = signal<string[]>([]);
  selectedTemplateId = signal('');
  templates = signal<TemplateListDto[]>([]);
  loadingTemplates = signal(true);
  initializing = signal(false);
  error = signal<string | null>(null);

  selectedBuilderMode = signal<string>('interactive');

  stepLabels = ['Tipo', 'Sesiones', 'Plantilla', 'Modo'];

  reportTypes: ReportTypeOption[] = [
    {
      value: 'session',
      label: 'Informe de sesion',
      description: 'Informe de una sesion individual con notas, objetivos e instrumentos.',
      icon: 'document',
    },
    {
      value: 'compilation',
      label: 'Informe compilatorio',
      description: 'Informe que compila multiples sesiones en un periodo.',
      icon: 'collection',
    },
    {
      value: 'evaluation',
      label: 'Informe de evaluacion',
      description: 'Evaluacion neuropsicologica o funcional con instrumentos estandarizados.',
      icon: 'clipboard-check',
    },
  ];

  filteredTemplates = signal<TemplateListDto[]>([]);

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private builderService: ReportBuilderService,
    private livingBuilderService: LivingBuilderService,
    private reportService: ReportService
  ) {}

  ngOnInit(): void {
    this.patientId = this.route.snapshot.queryParamMap.get('patientId') || '';

    this.reportService.getTemplates().subscribe({
      next: (res) => {
        this.templates.set(res.data || []);
        this.loadingTemplates.set(false);
        this.updateFilteredTemplates();
      },
      error: () => this.loadingTemplates.set(false),
    });
  }

  onSessionsChanged(sessions: SuggestedSessionDto[]): void {
    this.selectedSessionIds.set(sessions.map((s) => s.id));
  }

  private updateFilteredTemplates(): void {
    const type = this.selectedType();
    const all = this.templates();
    this.filteredTemplates.set(
      type ? all.filter((t) => t.reportType === type || t.reportType === 'custom') : all
    );
    // Auto-select if only one
    const filtered = this.filteredTemplates();
    if (filtered.length === 1) {
      this.selectedTemplateId.set(filtered[0].id);
    }
  }

  startBuilder(): void {
    if (!this.patientId || !this.selectedTemplateId() || this.selectedSessionIds().length === 0) {
      this.error.set('Complete todos los campos requeridos.');
      return;
    }

    this.initializing.set(true);
    this.error.set(null);

    const dto = {
      patientId: this.patientId,
      templateId: this.selectedTemplateId(),
      reportType: this.selectedType(),
      sessionIds: this.selectedSessionIds(),
    };

    if (this.selectedBuilderMode() === 'document') {
      // Living builder (editor libre)
      this.livingBuilderService.initialize(dto).subscribe({
        next: (res) => {
          this.livingBuilderService.reportId.set(res.data.reportId);
          this.router.navigate(['/reports', 'living', res.data.reportId]);
        },
        error: (err) => {
          this.initializing.set(false);
          this.error.set(
            err.error?.error || 'Error al inicializar el editor.'
          );
        },
      });
    } else {
      // Interactive builder (secciones guiadas)
      this.builderService.initialize(dto).subscribe({
        next: (res) => {
          this.builderService.initSections(res.data);
          this.router.navigate(['/reports', 'builder', res.data.reportId]);
        },
        error: (err) => {
          this.initializing.set(false);
          this.error.set(
            err.error?.error || 'Error al inicializar el builder.'
          );
        },
      });
    }
  }
}
