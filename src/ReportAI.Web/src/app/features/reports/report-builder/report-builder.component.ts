import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  ReportBuilderService,
  BuilderContextDto,
  SectionState,
} from '../../../core/services/report-builder.service';
import {
  ReportService,
} from '../../../core/services/report.service';
import { SourcePanelComponent } from './source-panel/source-panel.component';
import { SectionEditorComponent } from './section-editor/section-editor.component';

@Component({
  selector: 'app-report-builder',
  standalone: true,
  imports: [CommonModule, RouterLink, SourcePanelComponent, SectionEditorComponent],
  template: `
    <div class="h-screen flex flex-col">
      <!-- Header -->
      <div class="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between flex-shrink-0">
        <div class="flex items-center gap-4">
          <a routerLink="/reports" class="text-gray-400 hover:text-gray-600">
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
            </svg>
          </a>
          <div>
            <h1 class="text-lg font-bold text-gray-900">Builder de informe</h1>
            <p class="text-xs text-gray-500">
              @if (builder.sourceContext(); as ctx) {
                {{ ctx.patient.initials || ctx.patient.code }}
                &middot;
                {{ ctx.sessions.length }} sesion{{ ctx.sessions.length !== 1 ? 'es' : '' }}
              }
            </p>
          </div>
        </div>

        <!-- Progress bar -->
        <div class="flex items-center gap-4">
          <div class="flex items-center gap-2">
            <span class="text-sm font-medium text-gray-700">
              {{ builder.confirmedCount() }} / {{ builder.totalSections() }}
            </span>
            <div class="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                class="h-full bg-green-500 rounded-full transition-all"
                [style.width.%]="builder.totalSections() > 0 ? (builder.confirmedCount() / builder.totalSections()) * 100 : 0"
              ></div>
            </div>
          </div>

          <button
            (click)="finalizeReport()"
            [disabled]="!builder.allConfirmed() || finalizing()"
            class="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
          >
            {{ finalizing() ? 'Finalizando...' : 'Finalizar informe' }}
          </button>
        </div>
      </div>

      <!-- Main content: split pane -->
      <div class="flex-1 flex min-h-0">
        <!-- Left panel: Source data (40%) -->
        <div class="w-2/5 flex-shrink-0 overflow-hidden">
          <app-source-panel [context]="builder.sourceContext()" />
        </div>

        <!-- Right panel: Section editor (60%) -->
        <div class="w-3/5 flex flex-col min-h-0">
          <!-- Section tabs / nav -->
          <div class="bg-white border-b border-gray-200 px-4 py-2 flex items-center gap-1 overflow-x-auto flex-shrink-0">
            @for (section of builder.sections(); track section.key; let i = $index) {
              <button
                (click)="builder.goToSection(i)"
                class="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors"
                [class.bg-primary-100]="builder.currentSectionIndex() === i && section.status !== 'confirmed'"
                [class.text-primary-700]="builder.currentSectionIndex() === i && section.status !== 'confirmed'"
                [class.bg-green-100]="section.status === 'confirmed'"
                [class.text-green-700]="section.status === 'confirmed'"
                [class.bg-gray-100]="builder.currentSectionIndex() !== i && section.status !== 'confirmed'"
                [class.text-gray-600]="builder.currentSectionIndex() !== i && section.status !== 'confirmed'"
                [class.ring-2]="builder.currentSectionIndex() === i"
                [class.ring-primary-400]="builder.currentSectionIndex() === i"
              >
                @if (section.status === 'confirmed') {
                  <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                  </svg>
                } @else if (section.status === 'generating') {
                  <svg class="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                } @else {
                  <span class="w-3 h-3 rounded-full border"
                        [class.border-gray-300]="section.status === 'pending'"
                        [class.border-primary-400]="section.status === 'generated' || section.status === 'editing'"
                        [class.bg-primary-400]="section.status === 'generated' || section.status === 'editing'"
                  ></span>
                }
                {{ section.title }}
              </button>
            }
          </div>

          <!-- Section editor -->
          <div class="flex-1 min-h-0">
            <app-section-editor
              [section]="builder.currentSection()"
              (onGenerate)="handleGenerate()"
              (onConfirm)="handleConfirm()"
              (onUnconfirm)="handleUnconfirm()"
              (onRegenerate)="handleRegenerate()"
              (onAdjust)="handleAdjust($event)"
              (onSaveEdit)="handleSaveEdit($event)"
            />
          </div>

          <!-- Navigation -->
          <div class="px-6 py-3 border-t border-gray-200 bg-gray-50 flex items-center justify-between flex-shrink-0">
            <button
              (click)="builder.goPrev()"
              [disabled]="!builder.canGoPrev()"
              class="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-100 disabled:opacity-40"
            >
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
              </svg>
              Anterior
            </button>

            <span class="text-sm text-gray-500">
              Seccion {{ builder.currentSectionIndex() + 1 }} de {{ builder.totalSections() }}
            </span>

            <button
              (click)="builder.goNext()"
              [disabled]="!builder.canGoNext()"
              class="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-100 disabled:opacity-40"
            >
              Siguiente
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
              </svg>
            </button>
          </div>
        </div>
      </div>

      <!-- Error toast -->
      @if (errorMsg()) {
        <div class="fixed bottom-4 right-4 bg-red-600 text-white px-4 py-3 rounded-lg shadow-lg text-sm max-w-sm">
          {{ errorMsg() }}
          <button (click)="errorMsg.set(null)" class="ml-2 text-red-200 hover:text-white">&times;</button>
        </div>
      }
    </div>
  `,
})
export class ReportBuilderComponent implements OnInit, OnDestroy {
  finalizing = signal(false);
  errorMsg = signal<string | null>(null);

  constructor(
    public builder: ReportBuilderService,
    private reportService: ReportService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    const reportId = this.route.snapshot.paramMap.get('reportId') || '';

    if (!reportId) {
      this.router.navigate(['/reports']);
      return;
    }

    // If builder was already initialized (coming from type-selector), sections are set
    if (this.builder.reportId() === reportId && this.builder.sections().length > 0) {
      this.loadContext(reportId);
      return;
    }

    // Otherwise, load report and reconstruct state
    this.builder.builderState.set('loading');
    this.builder.reportId.set(reportId);

    this.reportService.getReport(reportId).subscribe({
      next: (res) => {
        const report = res.data;

        // If report has template, we can get sections from template
        this.reportService.getTemplate(report.templateId).subscribe({
          next: (templateRes) => {
            const template = templateRes.data;
            const sections = template.sections as any;
            if (sections?.sections) {
              const sectionKeys = sections.sections.map((s: any) => s.key);
              const sectionTitles = sections.sections.map((s: any) => s.title || s.key);
              const sectionAiGenerated = sections.sections.map((s: any) => s.ai_generated !== false);

              this.builder.initSections({
                reportId,
                sectionKeys,
                sectionTitles,
                sectionAiGenerated,
              });

              // Restore confirmed sections from report data
              if (report.sectionsConfirmed?.length) {
                for (const key of report.sectionsConfirmed) {
                  this.builder.confirmSection(key);
                }
              }

              // Restore generated content
              const content = report.finalContent || report.generatedContent;
              if (content) {
                for (const [key, value] of Object.entries(content)) {
                  if (typeof value === 'string' && value) {
                    const isConfirmed = report.sectionsConfirmed?.includes(key);
                    if (!isConfirmed) {
                      this.builder.updateSectionContent(key, value);
                    }
                  }
                }
              }
            }

            this.loadContext(reportId);
          },
          error: () => {
            this.errorMsg.set('Error al cargar la plantilla.');
            this.builder.builderState.set('error');
          },
        });
      },
      error: () => {
        this.errorMsg.set('Error al cargar el informe.');
        this.builder.builderState.set('error');
      },
    });
  }

  ngOnDestroy(): void {
    // Don't reset - allow resuming
  }

  private loadContext(reportId: string): void {
    this.builder.getSourceContext(reportId).subscribe({
      next: (res) => {
        this.builder.sourceContext.set(res.data);
        this.builder.builderState.set('ready');
      },
      error: () => {
        this.errorMsg.set('Error al cargar el contexto.');
      },
    });
  }

  handleGenerate(): void {
    const section = this.builder.currentSection();
    const reportId = this.builder.reportId();
    if (!section || !reportId) return;

    this.builder.updateSectionStatus(section.key, 'generating');

    this.builder.generateSection(reportId, section.key).subscribe({
      next: (res) => {
        this.builder.updateSectionContent(
          section.key,
          res.data.content,
          res.data.hasTable,
          res.data.tableData,
          res.data.durationMs
        );
      },
      error: (err) => {
        this.builder.updateSectionStatus(section.key, 'pending');
        this.errorMsg.set(err.error?.error || 'Error al generar la seccion.');
      },
    });
  }

  handleConfirm(): void {
    const section = this.builder.currentSection();
    const reportId = this.builder.reportId();
    if (!section || !reportId) return;

    // Confirm section on server
    this.reportService.confirmSection(reportId, section.key).subscribe({
      next: () => {
        this.builder.confirmSection(section.key);
        // Auto-advance to next unconfirmed section
        if (this.builder.canGoNext()) {
          this.builder.goNext();
          // Auto-trigger generation for next section if AI
          const next = this.builder.currentSection();
          if (next && next.status === 'pending' && next.aiGenerated) {
            this.handleGenerate();
          }
        }
      },
      error: () => {
        this.errorMsg.set('Error al confirmar la seccion.');
      },
    });
  }

  handleUnconfirm(): void {
    const section = this.builder.currentSection();
    if (!section) return;
    this.builder.unconfirmSection(section.key);
  }

  handleRegenerate(): void {
    const section = this.builder.currentSection();
    const reportId = this.builder.reportId();
    if (!section || !reportId) return;

    this.builder.updateSectionStatus(section.key, 'generating');

    this.builder.regenerateSection(reportId, section.key).subscribe({
      next: (res) => {
        this.builder.updateSectionContent(
          section.key,
          res.data.content,
          res.data.hasTable,
          res.data.tableData,
          res.data.durationMs
        );
      },
      error: (err) => {
        this.builder.updateSectionStatus(section.key, 'generated');
        this.errorMsg.set(err.error?.error || 'Error al regenerar la seccion.');
      },
    });
  }

  handleAdjust(instruction: string): void {
    const section = this.builder.currentSection();
    const reportId = this.builder.reportId();
    if (!section || !reportId) return;

    this.builder.updateSectionStatus(section.key, 'generating');

    this.builder.regenerateSection(reportId, section.key, instruction).subscribe({
      next: (res) => {
        this.builder.updateSectionContent(
          section.key,
          res.data.content,
          res.data.hasTable,
          res.data.tableData,
          res.data.durationMs
        );
      },
      error: (err) => {
        this.builder.updateSectionStatus(section.key, 'generated');
        this.errorMsg.set(err.error?.error || 'Error al ajustar la seccion.');
      },
    });
  }

  handleSaveEdit(content: string): void {
    const section = this.builder.currentSection();
    const reportId = this.builder.reportId();
    if (!section || !reportId) return;

    if (content === '__START_EDITING__') {
      this.builder.setSectionEditing(section.key, section.content);
      return;
    }

    if (content === '__CANCEL_EDITING__') {
      // Restore to generated state
      this.builder.updateSectionStatus(section.key, 'generated');
      return;
    }

    // Save the edit to server
    this.reportService.updateSection(reportId, section.key, content).subscribe({
      next: () => {
        this.builder.updateSectionContent(section.key, content);
      },
      error: () => {
        this.errorMsg.set('Error al guardar la edicion.');
      },
    });
  }

  finalizeReport(): void {
    const reportId = this.builder.reportId();
    if (!reportId) return;

    this.finalizing.set(true);

    this.builder.finalize(reportId).subscribe({
      next: (res) => {
        this.finalizing.set(false);
        if (res.data.valid) {
          this.router.navigate(['/reports', reportId]);
        } else {
          this.errorMsg.set(
            'Hay problemas pendientes: ' + res.data.issues.join(', ')
          );
        }
      },
      error: (err) => {
        this.finalizing.set(false);
        this.errorMsg.set(err.error?.error || 'Error al finalizar el informe.');
      },
    });
  }
}
