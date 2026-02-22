import { Component, EventEmitter, Input, Output, HostBinding, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ContextSearchResult } from '../../../../../core/services/context-search.service';

@Component({
  selector: 'app-context-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="px-2 py-2 bg-white rounded-md border text-xs transition-colors cursor-grab active:cursor-grabbing"
      [class.border-blue-200]="result.sourceType === 'session_notes'"
      [class.border-green-200]="result.sourceType === 'objective'"
      [class.border-purple-200]="result.sourceType === 'instrument_result'"
      [class.border-gray-200]="result.sourceType === 'report_section'"
    >
      <!-- Header -->
      <div class="flex items-center justify-between mb-1">
        <span class="font-medium" [class.text-blue-700]="result.sourceType === 'session_notes'"
              [class.text-green-700]="result.sourceType === 'objective'"
              [class.text-purple-700]="result.sourceType === 'instrument_result'"
              [class.text-gray-700]="result.sourceType === 'report_section'">
          {{ sourceLabel }}
        </span>
        @if (result.similarity) {
          <span class="text-[10px] text-gray-400">
            {{ (result.similarity * 100).toFixed(0) }}%
          </span>
        }
      </div>

      <!-- Subtitle -->
      @if (result.sessionDate) {
        <p class="text-[10px] text-gray-400 mb-0.5">{{ result.sessionDate }}</p>
      }
      @if (result.instrumentName) {
        <p class="text-[10px] text-purple-500 font-medium mb-0.5">{{ result.instrumentName }}</p>
      }

      <!-- Content -->
      <p class="text-gray-600 line-clamp-3">{{ result.contentText }}</p>

      <!-- Insert button -->
      <button
        (click)="insert.emit(result); $event.stopPropagation()"
        class="mt-1.5 text-[10px] text-primary-600 hover:text-primary-700 font-medium"
      >
        + Insertar
      </button>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
    :host[draggable="true"] {
      cursor: grab;
    }
    :host[draggable="true"]:active {
      cursor: grabbing;
    }
  `],
})
export class ContextCardComponent {
  @Input({ required: true }) result!: ContextSearchResult;
  @Output() insert = new EventEmitter<ContextSearchResult>();

  @HostBinding('attr.draggable') get isDraggable(): string {
    return 'true';
  }

  @HostListener('dragstart', ['$event'])
  onDragStart(event: DragEvent): void {
    event.dataTransfer?.setData('application/x-context-result', JSON.stringify(this.result));
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'copy';
    }
  }

  get sourceLabel(): string {
    const labels: Record<string, string> = {
      session_notes: 'Notas de sesion',
      instrument_result: 'Instrumento',
      objective: 'Objetivo',
      report_section: 'Informe previo',
    };
    return labels[this.result.sourceType] || this.result.sourceType;
  }
}
