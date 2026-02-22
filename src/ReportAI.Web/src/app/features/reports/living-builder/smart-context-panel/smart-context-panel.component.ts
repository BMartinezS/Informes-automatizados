import { Component, Input, Output, EventEmitter, signal, computed, OnInit, OnDestroy, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject } from 'rxjs';
import { debounceTime, filter, switchMap, takeUntil, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import {
  BuilderContextDto,
  SessionSummary,
  ObjectiveSummary,
  AttachmentSummary,
} from '../../../../core/services/report-builder.service';
import { ContextSearchService, ContextSearchResult } from '../../../../core/services/context-search.service';
import { ContextCardComponent } from './context-card/context-card.component';

@Component({
  selector: 'app-smart-context-panel',
  standalone: true,
  imports: [CommonModule, ContextCardComponent],
  template: `
    <div class="h-full overflow-y-auto bg-gray-50 border-l border-gray-200">
      <div class="p-3">
        <h3
          class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3"
        >
          Contexto
        </h3>

        @if (!context) {
          <div class="text-xs text-gray-400 text-center py-4">
            Cargando contexto...
          </div>
        } @else {
          <!-- Related content (RAG search results) -->
          @if (searchResults().length > 0) {
            <div class="mb-4">
              <button
                (click)="searchExpanded.set(!searchExpanded())"
                class="flex items-center justify-between w-full text-left px-2 py-1.5 rounded-md hover:bg-white"
              >
                <span class="text-xs font-medium text-purple-700">
                  Contenido relacionado ({{ searchResults().length }})
                </span>
                <svg
                  class="w-3 h-3 text-gray-400 transition-transform"
                  [class.rotate-180]="searchExpanded()"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
              @if (searchExpanded()) {
                <div class="mt-1 space-y-1.5">
                  @for (result of searchResults(); track $index) {
                    <app-context-card
                      [result]="result"
                      [draggable]="true"
                      (insert)="onInsertContext($event)"
                      (dragstart)="onContextDragStart($event, result)"
                    />
                  }
                </div>
              }
            </div>
          }

          @if (isSearching()) {
            <div class="mb-4 px-2">
              <div class="flex items-center gap-2 text-xs text-gray-400">
                <svg class="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Buscando contenido relacionado...</span>
              </div>
            </div>
          }

          <!-- Patient info -->
          <div class="mb-4">
            <button
              (click)="patientExpanded.set(!patientExpanded())"
              class="flex items-center justify-between w-full text-left px-2 py-1.5 rounded-md hover:bg-white"
            >
              <span class="text-xs font-medium text-gray-700"
                >Paciente</span
              >
              <svg
                class="w-3 h-3 text-gray-400 transition-transform"
                [class.rotate-180]="patientExpanded()"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>
            @if (patientExpanded()) {
              <div
                class="mt-1 px-2 py-2 bg-white rounded-md border border-gray-100 text-xs space-y-1"
              >
                @if (context.patient.initials) {
                  <p>
                    <span class="text-gray-400">Iniciales:</span>
                    <span class="font-medium ml-1">{{
                      context.patient.initials
                    }}</span>
                  </p>
                }
                @if (context.patient.code) {
                  <p>
                    <span class="text-gray-400">Codigo:</span>
                    <span class="ml-1">{{ context.patient.code }}</span>
                  </p>
                }
                @if (context.patient.diagnosisPrimary) {
                  <p>
                    <span class="text-gray-400">Dx:</span>
                    <span class="ml-1">{{
                      context.patient.diagnosisPrimary
                    }}</span>
                  </p>
                }
                @if (context.patient.status) {
                  <p>
                    <span class="text-gray-400">Estado:</span>
                    <span class="ml-1">{{ context.patient.status }}</span>
                  </p>
                }
                @if (context.patient.intakeDate) {
                  <p>
                    <span class="text-gray-400">Ingreso:</span>
                    <span class="ml-1">{{
                      context.patient.intakeDate
                    }}</span>
                  </p>
                }
              </div>
            }
          </div>

          <!-- Sessions -->
          <div class="mb-4">
            <button
              (click)="sessionsExpanded.set(!sessionsExpanded())"
              class="flex items-center justify-between w-full text-left px-2 py-1.5 rounded-md hover:bg-white"
            >
              <span class="text-xs font-medium text-gray-700"
                >Sesiones ({{ context.sessions.length }})</span
              >
              <svg
                class="w-3 h-3 text-gray-400 transition-transform"
                [class.rotate-180]="sessionsExpanded()"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>
            @if (sessionsExpanded()) {
              <div class="mt-1 space-y-1.5">
                @for (session of context.sessions; track session.id) {
                  <div
                    class="px-2 py-2 bg-white rounded-md border border-gray-100 text-xs cursor-grab active:cursor-grabbing"
                    draggable="true"
                    (dragstart)="onSessionDragStart($event, session)"
                  >
                    <div class="flex justify-between items-center mb-1">
                      <span class="font-medium text-gray-700"
                        >Sesion #{{ session.sessionNumber }}</span
                      >
                      <span class="text-gray-400">{{
                        session.date
                      }}</span>
                    </div>
                    @if (session.notes) {
                      <p class="text-gray-500 line-clamp-2">
                        {{ session.notes }}
                      </p>
                    }
                    @if (session.instruments.length > 0) {
                      <div class="mt-1 flex flex-wrap gap-1">
                        @for (
                          inst of session.instruments;
                          track inst.name
                        ) {
                          <span
                            class="inline-block px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded text-[10px]"
                            >{{ inst.name }}</span
                          >
                        }
                      </div>
                    }
                  </div>
                }
              </div>
            }
          </div>

          <!-- Active objectives -->
          @if (context.activeObjectives.length > 0) {
            <div class="mb-4">
              <button
                (click)="
                  objectivesExpanded.set(!objectivesExpanded())
                "
                class="flex items-center justify-between w-full text-left px-2 py-1.5 rounded-md hover:bg-white"
              >
                <span class="text-xs font-medium text-gray-700"
                  >Objetivos ({{
                    context.activeObjectives.length
                  }})</span
                >
                <svg
                  class="w-3 h-3 text-gray-400 transition-transform"
                  [class.rotate-180]="objectivesExpanded()"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
              @if (objectivesExpanded()) {
                <div class="mt-1 space-y-1">
                  @for (
                    obj of context.activeObjectives;
                    track obj.id
                  ) {
                    <div
                      class="px-2 py-1.5 bg-white rounded-md border border-gray-100 text-xs"
                    >
                      <p class="text-gray-700">
                        {{ obj.description }}
                      </p>
                      <div class="flex gap-2 mt-0.5">
                        <span class="text-gray-400">{{
                          obj.type
                        }}</span>
                        <span
                          class="text-green-600 font-medium"
                          >{{ obj.status }}</span
                        >
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          }

          <!-- Attachments -->
          @if (allAttachments().length > 0) {
            <div class="mb-4">
              <button
                (click)="attachmentsExpanded.set(!attachmentsExpanded())"
                class="flex items-center justify-between w-full text-left px-2 py-1.5 rounded-md hover:bg-white"
              >
                <span class="text-xs font-medium text-gray-700">
                  Archivos adjuntos ({{ allAttachments().length }})
                </span>
                <svg
                  class="w-3 h-3 text-gray-400 transition-transform"
                  [class.rotate-180]="attachmentsExpanded()"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
                </svg>
              </button>
              @if (attachmentsExpanded()) {
                <div class="mt-1 space-y-1.5">
                  @for (att of allAttachments(); track att.id) {
                    <div
                      class="px-2 py-2 bg-white rounded-md border border-gray-100 text-xs"
                      [class.cursor-grab]="att.fileType === 'image'"
                      [draggable]="att.fileType === 'image'"
                      (dragstart)="onAttachmentDragStart($event, att)"
                    >
                      <div class="flex items-center gap-2">
                        @if (att.fileType === 'image' && att.url) {
                          <img
                            [src]="att.url"
                            [alt]="att.fileName"
                            class="w-10 h-10 object-cover rounded border border-gray-200"
                          />
                        } @else {
                          <div class="w-10 h-10 flex items-center justify-center bg-gray-100 rounded border border-gray-200">
                            <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                              <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"/>
                            </svg>
                          </div>
                        }
                        <div class="min-w-0 flex-1">
                          <p class="text-gray-700 truncate font-medium">{{ att.fileName }}</p>
                          <p class="text-[10px] text-gray-400">
                            {{ formatFileSize(att.fileSizeBytes) }}
                          </p>
                        </div>
                      </div>
                      @if (att.url) {
                        <a
                          [href]="att.url"
                          target="_blank"
                          rel="noopener"
                          class="mt-1 text-[10px] text-primary-600 hover:text-primary-700 font-medium block"
                        >
                          Abrir
                        </a>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class SmartContextPanelComponent implements OnDestroy, OnChanges {
  @Input() context: BuilderContextDto | null = null;
  @Input() editorText: string = '';
  @Input() patientId: string = '';
  @Output() insertContext = new EventEmitter<ContextSearchResult>();

  patientExpanded = signal(true);
  sessionsExpanded = signal(true);
  objectivesExpanded = signal(false);
  searchExpanded = signal(true);
  attachmentsExpanded = signal(true);
  searchResults = signal<ContextSearchResult[]>([]);
  isSearching = signal(false);

  allAttachments = computed(() => {
    const ctx = this.context;
    if (!ctx?.sessions) return [];
    return ctx.sessions.flatMap(s => s.attachments || []);
  });

  private searchQuery$ = new Subject<string>();
  private destroy$ = new Subject<void>();
  private lastSearchText = '';

  constructor(private contextSearch: ContextSearchService) {
    this.searchQuery$
      .pipe(
        debounceTime(3000),
        filter(text => text.trim().length > 20 && text !== this.lastSearchText),
        filter(() => !!this.patientId),
        switchMap(text => {
          this.lastSearchText = text;
          this.isSearching.set(true);
          // Extract last ~200 chars as query
          const query = text.slice(-200).trim();
          return this.contextSearch.search(this.patientId, query, 5).pipe(
            catchError(() => of(null))
          );
        }),
        takeUntil(this.destroy$),
      )
      .subscribe(res => {
        this.isSearching.set(false);
        if (res?.data?.results) {
          this.searchResults.set(res.data.results);
        }
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['editorText']) {
      const text = changes['editorText'].currentValue;
      if (text) {
        this.searchQuery$.next(text);
      }
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onInsertContext(result: ContextSearchResult): void {
    this.insertContext.emit(result);
  }

  onContextDragStart(event: DragEvent, result: ContextSearchResult): void {
    event.dataTransfer?.setData('application/x-context-result', JSON.stringify(result));
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'copy';
    }
  }

  onAttachmentDragStart(event: DragEvent, att: AttachmentSummary): void {
    if (att.fileType === 'image' && att.url) {
      event.dataTransfer?.setData('application/x-image-url', att.url);
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'copy';
      }
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  onSessionDragStart(event: DragEvent, session: SessionSummary): void {
    const contextData = {
      sourceType: 'session_notes',
      contentText: session.notes || '',
      similarity: null,
      metadata: null,
      sessionDate: session.date,
      sessionNumber: session.sessionNumber,
      instrumentName: null,
    };
    event.dataTransfer?.setData('application/x-context-result', JSON.stringify(contextData));
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'copy';
    }
  }
}
