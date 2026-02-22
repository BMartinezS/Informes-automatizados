import {
  Component,
  Input,
  Output,
  EventEmitter,
  signal,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SectionState } from '../../../../core/services/report-builder.service';

@Component({
  selector: 'app-section-editor',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (section) {
      <div class="h-full flex flex-col">
        <!-- Section header -->
        <div class="px-6 py-4 border-b border-gray-200 bg-white flex items-center justify-between">
          <div>
            <h2 class="text-lg font-semibold text-gray-900">{{ section.title }}</h2>
            <p class="text-xs text-gray-500 mt-0.5">
              @switch (section.status) {
                @case ('pending') { Pendiente }
                @case ('generating') { Generando... }
                @case ('generated') { Generado por IA - Revise y apruebe }
                @case ('editing') { Editando }
                @case ('confirmed') { Confirmado }
              }
              @if (section.durationMs) {
                &middot; {{ (section.durationMs / 1000).toFixed(1) }}s
              }
            </p>
          </div>
          @if (section.status === 'confirmed') {
            <span class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-medium">
              <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
              </svg>
              Confirmado
            </span>
          }
        </div>

        <!-- Section content -->
        <div class="flex-1 overflow-y-auto p-6">
          @switch (section.status) {
            @case ('pending') {
              <div class="flex flex-col items-center justify-center h-full text-center">
                @if (section.aiGenerated) {
                  <div class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary-100 mb-4">
                    <svg class="h-6 w-6 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
                    </svg>
                  </div>
                  <p class="text-sm text-gray-600 mb-4">La IA generara el contenido de esta seccion.</p>
                  <button (click)="onGenerate.emit()" class="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700">
                    Generar con IA
                  </button>
                } @else {
                  <div class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gray-100 mb-4">
                    <svg class="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                    </svg>
                  </div>
                  <p class="text-sm text-gray-600 mb-4">Esta seccion requiere llenado manual.</p>
                  <button (click)="startEditing()" class="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700">
                    Escribir contenido
                  </button>
                }
              </div>
            }

            @case ('generating') {
              <div class="flex flex-col items-center justify-center h-full">
                <div class="space-y-3 w-full max-w-lg">
                  <div class="h-4 bg-gray-200 rounded animate-pulse"></div>
                  <div class="h-4 bg-gray-200 rounded animate-pulse w-5/6"></div>
                  <div class="h-4 bg-gray-200 rounded animate-pulse w-4/6"></div>
                  <div class="h-4 bg-gray-200 rounded animate-pulse"></div>
                  <div class="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
                </div>
                <div class="mt-6 flex items-center gap-2 text-sm text-gray-500">
                  <svg class="animate-spin h-4 w-4 text-primary-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Generando "{{ section.title }}"...
                </div>
              </div>
            }

            @case ('generated') {
              <div class="prose prose-sm max-w-none">
                <div [innerHTML]="highlightInferred(section.content)"></div>
              </div>
            }

            @case ('editing') {
              <textarea
                [(ngModel)]="editContent"
                rows="20"
                class="w-full h-full min-h-[300px] p-4 border border-gray-300 rounded-lg text-sm font-mono focus:ring-primary-500 focus:border-primary-500 resize-none"
                placeholder="Escriba el contenido de la seccion..."
              ></textarea>
            }

            @case ('confirmed') {
              <div class="prose prose-sm max-w-none">
                <div [innerHTML]="highlightInferred(section.content)"></div>
              </div>
            }
          }
        </div>

        <!-- Action buttons -->
        <div class="px-6 py-4 border-t border-gray-200 bg-white">
          @switch (section.status) {
            @case ('generated') {
              <div class="flex items-center gap-3">
                <button (click)="onConfirm.emit()" class="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700">
                  Aprobar
                </button>
                <button (click)="startEditing()" class="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50">
                  Editar
                </button>
                <button (click)="onRegenerate.emit()" class="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50">
                  Regenerar
                </button>
                <div class="flex-1"></div>
                <!-- Adjust with instruction -->
                @if (showAdjustInput()) {
                  <div class="flex items-center gap-2">
                    <input
                      [(ngModel)]="adjustInstruction"
                      placeholder="Instruccion de ajuste..."
                      class="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-primary-500 focus:border-primary-500 w-64"
                      (keydown.enter)="submitAdjust()"
                    />
                    <button (click)="submitAdjust()" [disabled]="!adjustInstruction"
                            class="px-3 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50">
                      Ajustar
                    </button>
                    <button (click)="showAdjustInput.set(false)"
                            class="px-2 py-2 text-gray-400 hover:text-gray-600">
                      <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                      </svg>
                    </button>
                  </div>
                } @else {
                  <button (click)="showAdjustInput.set(true)" class="px-4 py-2 border border-primary-300 text-primary-700 text-sm font-medium rounded-lg hover:bg-primary-50">
                    Pedir ajuste
                  </button>
                }
              </div>
            }

            @case ('editing') {
              <div class="flex items-center gap-3">
                <button (click)="saveEdit()" class="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700">
                  Guardar
                </button>
                <button (click)="cancelEdit()" class="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50">
                  Cancelar
                </button>
              </div>
            }

            @case ('confirmed') {
              <div class="flex items-center gap-3">
                <button (click)="onUnconfirm.emit()" class="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50">
                  Desconfirmar
                </button>
              </div>
            }

            @default {
              <div class="h-10"></div>
            }
          }
        </div>
      </div>
    }
  `,
})
export class SectionEditorComponent implements OnChanges {
  @Input() section: SectionState | null = null;

  @Output() onGenerate = new EventEmitter<void>();
  @Output() onConfirm = new EventEmitter<void>();
  @Output() onUnconfirm = new EventEmitter<void>();
  @Output() onRegenerate = new EventEmitter<void>();
  @Output() onAdjust = new EventEmitter<string>();
  @Output() onSaveEdit = new EventEmitter<string>();

  editContent = '';
  adjustInstruction = '';
  showAdjustInput = signal(false);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['section']) {
      this.showAdjustInput.set(false);
      this.adjustInstruction = '';
    }
  }

  highlightInferred(content: string): string {
    if (!content) return '';
    // Escape HTML first
    const escaped = content
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    // Highlight [INFERIDO] markers
    return escaped
      .replace(
        /\[INFERIDO\]/g,
        '<span class="bg-yellow-100 text-yellow-800 px-1 rounded text-xs font-medium">[INFERIDO]</span>'
      )
      .replace(/\n/g, '<br>');
  }

  startEditing(): void {
    this.editContent = this.section?.content || '';
    this.onSaveEdit.emit('__START_EDITING__');
  }

  saveEdit(): void {
    this.onSaveEdit.emit(this.editContent);
  }

  cancelEdit(): void {
    this.onSaveEdit.emit('__CANCEL_EDITING__');
  }

  submitAdjust(): void {
    if (this.adjustInstruction.trim()) {
      this.onAdjust.emit(this.adjustInstruction.trim());
      this.adjustInstruction = '';
      this.showAdjustInput.set(false);
    }
  }
}
