import { Component, OnInit, OnDestroy, ViewChild, signal, computed } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LivingBuilderService, DocumentContentDto } from '../../../core/services/living-builder.service';
import { ApiResponse } from '../../../core/services/patient.service';
import { BuilderContextDto, FinalizeBuilderResult } from '../../../core/services/report-builder.service';
import { ContextSearchResult } from '../../../core/services/context-search.service';
import { TiptapEditorComponent } from './tiptap-editor/tiptap-editor.component';
import { BlocksSidebarComponent, BlockInsertEvent } from './blocks-sidebar/blocks-sidebar.component';
import { SmartContextPanelComponent } from './smart-context-panel/smart-context-panel.component';

@Component({
  selector: 'app-living-builder',
  standalone: true,
  imports: [
    RouterLink,
    TiptapEditorComponent,
    BlocksSidebarComponent,
    SmartContextPanelComponent,
  ],
  template: `
    <div class="h-screen flex flex-col bg-gray-50">
      <!-- Header -->
      <header class="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between flex-shrink-0">
        <div class="flex items-center gap-4">
          <!-- Back button -->
          <a routerLink="/reports" class="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors">
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
            </svg>
            <span>Informes</span>
          </a>

          <div class="h-6 w-px bg-gray-300"></div>

          <!-- Report title -->
          <div class="flex items-center gap-3">
            <h1 class="text-lg font-semibold text-gray-900">{{ reportTitle() }}</h1>

            <!-- Patient initials badge -->
            @if (patientInitials()) {
              <span class="inline-flex items-center justify-center h-7 w-7 rounded-full bg-primary-100 text-primary-700 text-xs font-bold">
                {{ patientInitials() }}
              </span>
            }
          </div>
        </div>

        <div class="flex items-center gap-4">
          <!-- Autosave indicator -->
          <div class="flex items-center gap-2 text-sm">
            @if (livingBuilder.isSaving()) {
              <span class="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"></span>
              <span class="text-yellow-600">Guardando...</span>
            } @else if (livingBuilder.isDirty()) {
              <span class="h-2 w-2 rounded-full bg-yellow-400"></span>
              <span class="text-yellow-600">Sin guardar</span>
            } @else if (livingBuilder.hasContent()) {
              <span class="h-2 w-2 rounded-full bg-green-500"></span>
              <span class="text-green-600">Guardado</span>
            }
          </div>

          <!-- Finalizar button -->
          <button
            (click)="finalize()"
            [disabled]="finalizing() || livingBuilder.isSaving()"
            class="px-5 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {{ finalizing() ? 'Finalizando...' : 'Finalizar' }}
          </button>
        </div>
      </header>

      <!-- Main content: 3 panels -->
      @if (livingBuilder.isLoading()) {
        <div class="flex-1 flex items-center justify-center">
          <div class="text-center">
            <svg class="animate-spin h-8 w-8 text-primary-600 mx-auto mb-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p class="text-sm text-gray-500">Cargando editor...</p>
          </div>
        </div>
      } @else {
        <div class="flex-1 flex min-h-0">
          <!-- Left panel: Blocks sidebar (1/5) -->
          <aside class="w-1/5 flex-shrink-0 border-r border-gray-200 bg-white overflow-y-auto">
            <app-blocks-sidebar
              [context]="livingBuilder.builderContext()"
              (insertBlock)="handleBlockInsert($event)"
            />
          </aside>

          <!-- Center panel: TipTap editor (3/5) -->
          <main class="w-3/5 flex flex-col min-h-0 relative">
            <app-tiptap-editor
              [initialContent]="livingBuilder.editorContent()"
              [reportId]="livingBuilder.reportId() || ''"
              (contentChange)="handleContentChange($event)"
              (blockDrop)="handleBlockInsert($event)"
            />

            <!-- Onboarding overlay (shown when editor is empty) -->
            @if (showOnboarding()) {
              <div class="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
                <div class="text-center max-w-sm">
                  <div class="mx-auto w-14 h-14 rounded-full bg-primary-50 flex items-center justify-center mb-4">
                    <svg class="h-7 w-7 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                    </svg>
                  </div>
                  <h2 class="text-lg font-semibold text-gray-900 mb-1">Comience su informe</h2>
                  <p class="text-sm text-gray-500 mb-6">Seleccione una accion rapida o escriba directamente en el editor.</p>
                  <div class="space-y-2">
                    <button (click)="insertOnboardingBlock('patientDataCard')"
                            class="w-full flex items-center gap-3 px-4 py-3 border border-gray-200 rounded-lg hover:bg-primary-50 hover:border-primary-300 transition-colors text-left">
                      <svg class="h-5 w-5 text-primary-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
                      </svg>
                      <div>
                        <p class="text-sm font-medium text-gray-900">Insertar ficha de paciente</p>
                        <p class="text-xs text-gray-500">Datos identificatorios del paciente</p>
                      </div>
                    </button>
                    <button (click)="insertOnboardingBlock('instrumentTable')"
                            class="w-full flex items-center gap-3 px-4 py-3 border border-gray-200 rounded-lg hover:bg-primary-50 hover:border-primary-300 transition-colors text-left">
                      <svg class="h-5 w-5 text-primary-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M3 14h18M3 18h18M3 6h18"/>
                      </svg>
                      <div>
                        <p class="text-sm font-medium text-gray-900">Insertar tabla de instrumentos</p>
                        <p class="text-xs text-gray-500">Resultados de instrumentos aplicados</p>
                      </div>
                    </button>
                    <button (click)="focusEditor()"
                            class="w-full flex items-center gap-3 px-4 py-3 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-gray-300 transition-colors text-left">
                      <svg class="h-5 w-5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/>
                      </svg>
                      <div>
                        <p class="text-sm font-medium text-gray-900">Comenzar a escribir</p>
                        <p class="text-xs text-gray-500">Escriba libremente en el editor</p>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            }
          </main>

          <!-- Right panel: Smart context (1/5) -->
          <aside class="w-1/5 flex-shrink-0 border-l border-gray-200 bg-white overflow-y-auto">
            <app-smart-context-panel
              [context]="livingBuilder.builderContext()"
              [editorText]="editorText()"
              [patientId]="patientId()"
              (insertContext)="handleInsertContext($event)"
            />
          </aside>
        </div>
      }

      <!-- Error toast -->
      @if (errorMsg()) {
        <div class="fixed bottom-4 right-4 bg-red-600 text-white px-4 py-3 rounded-lg shadow-lg text-sm max-w-sm z-50 flex items-center gap-2">
          <span>{{ errorMsg() }}</span>
          <button (click)="errorMsg.set(null)" class="text-red-200 hover:text-white flex-shrink-0">&times;</button>
        </div>
      }
    </div>
  `,
})
export class LivingBuilderComponent implements OnInit, OnDestroy {
  @ViewChild(TiptapEditorComponent) tiptapEditor!: TiptapEditorComponent;

  finalizing = signal(false);
  errorMsg = signal<string | null>(null);
  editorText = signal('');
  showOnboarding = signal(true);

  patientId = computed(() => {
    const ctx = this.livingBuilder.builderContext();
    return ctx?.patient?.id || '';
  });

  private readonly reportTypeLabels: Record<string, string> = {
    neuropsychological_evaluation: 'Evaluacion neuropsicologica',
    session_progress: 'Progreso de sesion',
    session: 'Informe de sesion',
    progress: 'Informe de progreso',
    evaluation: 'Informe de evaluacion',
    discharge_summary: 'Resumen de alta',
    intervention_plan: 'Plan de intervencion',
  };

  // Store the report type for the title
  private reportType = signal<string>('');

  reportTitle = computed(() => {
    const type = this.reportType();
    return this.reportTypeLabels[type] || 'Informe';
  });

  patientInitials = computed(() => {
    const ctx = this.livingBuilder.builderContext();
    return ctx?.patient?.initials || ctx?.patient?.code || null;
  });

  constructor(
    public livingBuilder: LivingBuilderService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    const reportId = this.route.snapshot.paramMap.get('reportId') || '';

    if (!reportId) {
      this.router.navigate(['/reports']);
      return;
    }

    this.livingBuilder.reset();
    this.livingBuilder.reportId.set(reportId);
    this.livingBuilder.isLoading.set(true);

    // Load context and content in parallel
    this.loadContext(reportId);
    this.loadContent(reportId);
  }

  ngOnDestroy(): void {
    // Force save any pending changes before leaving
    if (this.livingBuilder.isDirty()) {
      this.livingBuilder.forceSave();
    }
  }

  // --- Event handlers ---

  handleContentChange(event: { json: any; text: string }): void {
    this.livingBuilder.triggerAutosave(event.json, event.text);
    this.editorText.set(event.text);
  }

  handleInsertContext(result: ContextSearchResult): void {
    if (!this.tiptapEditor) return;
    this.tiptapEditor.insertContent({
      type: 'sessionReference',
      attrs: {
        sourceType: result.sourceType || 'session_notes',
        sessionDate: result.sessionDate || null,
        sessionNumber: (result as any).sessionNumber || null,
        instrumentName: result.instrumentName || null,
      },
      content: [{ type: 'text', text: result.contentText }],
    });
  }

  handleBlockInsert(block: BlockInsertEvent): void {
    if (!this.tiptapEditor) return;

    // Special case: image block triggers file picker in the editor
    if (block.type === 'image') {
      this.tiptapEditor.triggerImageUpload();
      return;
    }

    const ctx = this.livingBuilder.builderContext();
    const content = this.mapBlockToContent(block.type, ctx);
    if (content) {
      this.tiptapEditor.insertContent(content);
    }
  }

  private mapBlockToContent(blockType: string, ctx: BuilderContextDto | null): any {
    switch (blockType) {
      case 'patientDataCard':
        return {
          type: 'patientDataCard',
          attrs: {
            data: ctx?.patient || {},
          },
        };

      case 'instrumentTable': {
        // Flatten instruments from all sessions
        const allInstruments = ctx?.sessions?.flatMap(s => s.instruments) || [];
        return {
          type: 'instrumentTable',
          attrs: {
            data: allInstruments,
          },
        };
      }

      case 'objectiveSummary':
        return {
          type: 'objectiveSummary',
          attrs: {
            data: ctx?.activeObjectives || [],
          },
        };

      case 'aiParagraph':
        return {
          type: 'aiParagraph',
          attrs: { generated: true },
          content: [{ type: 'text', text: 'Escriba una instruccion o edite este parrafo...' }],
        };

      case 'paragraph':
        return {
          type: 'paragraph',
        };

      case 'horizontalRule':
        return {
          type: 'horizontalRule',
        };

      case 'pageBreak':
        return {
          type: 'pageBreak',
        };

      default:
        return null;
    }
  }

  insertOnboardingBlock(blockType: string): void {
    this.showOnboarding.set(false);
    this.handleBlockInsert({ type: blockType });
  }

  focusEditor(): void {
    this.showOnboarding.set(false);
    this.tiptapEditor?.focus();
  }

  finalize(): void {
    const reportId = this.livingBuilder.reportId();
    if (!reportId) return;

    // Force save before finalizing
    if (this.livingBuilder.isDirty()) {
      this.livingBuilder.forceSave();
    }

    this.finalizing.set(true);

    this.livingBuilder.finalize(reportId).subscribe({
      next: (res: ApiResponse<FinalizeBuilderResult>) => {
        this.finalizing.set(false);
        if (res.data.valid) {
          this.router.navigate(['/reports', reportId]);
        } else {
          this.errorMsg.set(
            'Hay problemas pendientes: ' + res.data.issues.join(', ')
          );
        }
      },
      error: (err: { error?: { error?: string } }) => {
        this.finalizing.set(false);
        this.errorMsg.set(
          err.error?.error || 'Error al finalizar el informe.'
        );
      },
    });
  }

  // --- Private methods ---

  private loadContext(reportId: string): void {
    this.livingBuilder.loadContext(reportId).subscribe({
      next: (res: ApiResponse<BuilderContextDto>) => {
        this.livingBuilder.builderContext.set(res.data);

        // Extract report type from context if available
        // The report type may come from the context metadata or
        // we can derive it from the report itself
      },
      error: () => {
        this.errorMsg.set('Error al cargar el contexto del informe.');
        this.livingBuilder.isLoading.set(false);
      },
    });
  }

  private loadContent(reportId: string): void {
    this.livingBuilder.loadContent(reportId).subscribe({
      next: (res: ApiResponse<DocumentContentDto>) => {
        this.livingBuilder.editorContent.set(res.data.content);
        this.livingBuilder.isLoading.set(false);

        // Hide onboarding if there's existing content with nodes beyond an empty paragraph
        const doc = res.data.content;
        if (doc?.content?.length > 1 || (doc?.content?.length === 1 && doc.content[0].content?.length > 0)) {
          this.showOnboarding.set(false);
        }
      },
      error: () => {
        // Content might not exist yet for a new report, which is OK
        this.livingBuilder.isLoading.set(false);
      },
    });
  }
}
