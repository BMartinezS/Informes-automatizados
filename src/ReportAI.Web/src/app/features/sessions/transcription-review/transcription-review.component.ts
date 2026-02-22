import { Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

export interface TranscriptionSegment {
  start: number;
  end: number;
  text: string;
  confidence: number;
}

@Component({
  selector: 'app-transcription-review',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="bg-white rounded-lg border border-gray-200 p-4">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-medium text-gray-700">Transcripción</h3>
        @if (!confirmed()) {
          <button (click)="confirm()"
                  class="text-sm text-green-600 hover:text-green-800 font-medium">
            Confirmar transcripción
          </button>
        } @else {
          <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            Confirmada
          </span>
        }
      </div>

      @if (segments().length > 0) {
        <div class="space-y-1 mb-3">
          <p class="text-xs text-gray-500">Los segmentos con baja confianza están resaltados en amarillo. Revíselos con atención.</p>
        </div>

        <div class="prose prose-sm max-w-none">
          @for (segment of segments(); track segment.start) {
            <span [class.bg-yellow-100]="segment.confidence < 0.7"
                  [class.bg-yellow-200]="segment.confidence < 0.5"
                  [title]="'Confianza: ' + (segment.confidence * 100).toFixed(0) + '%'"
                  class="cursor-help">{{ segment.text }}</span>
          }
        </div>
      } @else {
        <textarea [(ngModel)]="editableText" rows="6"
                  class="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-primary-500 focus:border-primary-500"
                  [readOnly]="confirmed()">
        </textarea>
      }

      @if (!confirmed()) {
        <div class="mt-3">
          <button (click)="useAsNotes()"
                  class="text-sm text-primary-600 hover:text-primary-800 font-medium">
            Usar como notas de sesión
          </button>
        </div>
      }
    </div>
  `,
})
export class TranscriptionReviewComponent {
  transcription = input.required<string>();
  segments = input<TranscriptionSegment[]>([]);
  confirmed = signal(false);
  editableText = '';

  useNotes = output<string>();

  ngOnInit(): void {
    this.editableText = this.transcription();
  }

  confirm(): void {
    this.confirmed.set(true);
  }

  useAsNotes(): void {
    this.useNotes.emit(this.editableText || this.transcription());
  }
}
