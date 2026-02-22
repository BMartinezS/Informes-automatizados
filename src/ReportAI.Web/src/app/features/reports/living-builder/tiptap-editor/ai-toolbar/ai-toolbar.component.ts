import {
  Component,
  Input,
  Output,
  EventEmitter,
  signal,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { NgxTiptapModule } from 'ngx-tiptap';
import { Editor } from '@tiptap/core';
import { environment } from '../../../../../../environments/environment';
import { ApiResponse } from '../../../../../core/services/patient.service';
import { finalize } from 'rxjs';

export interface AiActionEvent {
  action: string;
  result: string;
}

interface InlineAiRequest {
  action: string;
  selectedText: string;
}

interface InlineAiResponse {
  result: string;
  durationMs: number;
}

type AiActionType = 'expand' | 'summarize' | 'rephrase' | 'clinify';

@Component({
  selector: 'app-ai-toolbar',
  standalone: true,
  imports: [NgxTiptapModule],
  template: `
    @if (editor) {
      <div
        tiptapBubbleMenu
        [editor]="editor"
        [tippyOptions]="tippyOptions"
        class="bg-gray-900 text-white rounded-lg shadow-xl px-1 py-1 flex items-center gap-0.5"
      >
        <!-- Expandir -->
        <button
          type="button"
          (click)="executeAction('expand')"
          [disabled]="loading()"
          class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md
                 hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          title="Expandir texto seleccionado"
        >
          @if (activeAction() === 'expand') {
            <svg class="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          } @else {
            <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 4h-4m4 0l-5-5"/>
            </svg>
          }
          <span>Expandir</span>
        </button>

        <!-- Resumir -->
        <button
          type="button"
          (click)="executeAction('summarize')"
          [disabled]="loading()"
          class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md
                 hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          title="Resumir texto seleccionado"
        >
          @if (activeAction() === 'summarize') {
            <svg class="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          } @else {
            <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M20 4H4m16 8H4m12 8H4"/>
            </svg>
          }
          <span>Resumir</span>
        </button>

        <!-- Reformular -->
        <button
          type="button"
          (click)="executeAction('rephrase')"
          [disabled]="loading()"
          class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md
                 hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          title="Reformular texto seleccionado"
        >
          @if (activeAction() === 'rephrase') {
            <svg class="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          } @else {
            <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182"/>
            </svg>
          }
          <span>Reformular</span>
        </button>

        <!-- Clinificar -->
        <button
          type="button"
          (click)="executeAction('clinify')"
          [disabled]="loading()"
          class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md
                 hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          title="Ajustar a lenguaje clinico profesional"
        >
          @if (activeAction() === 'clinify') {
            <svg class="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          } @else {
            <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5"/>
            </svg>
          }
          <span>Clinificar</span>
        </button>
      </div>
    }
  `,
  styles: [`
    :host {
      display: contents;
    }
  `],
})
export class AiToolbarComponent {
  @Input({ required: true }) editor!: Editor;
  @Input({ required: true }) reportId!: string;
  @Output() aiAction = new EventEmitter<AiActionEvent>();

  loading = signal(false);
  activeAction = signal<AiActionType | null>(null);

  private readonly apiUrl = environment.apiUrl;

  // TipTap BubbleMenu tippy options: show only when there is a text selection
  tippyOptions = {
    placement: 'top' as const,
    animation: 'shift-toward-subtle',
    duration: [150, 100] as [number, number],
  };

  constructor(private http: HttpClient) {}

  executeAction(action: AiActionType): void {
    if (this.loading() || !this.editor) return;

    const { from, to, empty } = this.editor.state.selection;
    if (empty) return;

    const selectedText = this.editor.state.doc.textBetween(from, to, ' ');
    if (!selectedText.trim()) return;

    this.loading.set(true);
    this.activeAction.set(action);

    const body: InlineAiRequest = {
      action,
      selectedText,
    };

    this.http
      .post<ApiResponse<InlineAiResponse>>(
        `${this.apiUrl}/reports/${this.reportId}/ai/inline`,
        body
      )
      .pipe(
        finalize(() => {
          this.loading.set(false);
          this.activeAction.set(null);
        })
      )
      .subscribe({
        next: (res) => {
          this.aiAction.emit({
            action,
            result: res.data.result,
          });
        },
        error: () => {
          // Error is handled silently; parent component can add error handling
          // via a service or toast if needed
        },
      });
  }
}
