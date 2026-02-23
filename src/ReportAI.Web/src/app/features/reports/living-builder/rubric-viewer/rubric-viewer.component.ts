import { Component, Input, Output, EventEmitter, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  InstrumentCatalogService,
  InstrumentDetail,
  InstrumentSubscale,
} from '../../../../core/services/instrument-catalog.service';

export interface RubricInsertEvent {
  instrumentId: string;
  instrumentName: string;
  mode: 'filled' | 'template';
  scores: Record<string, any> | null;
  subscales: string[];
}

@Component({
  selector: 'app-rubric-viewer',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (visible) {
      <!-- Backdrop -->
      <div
        class="fixed inset-0 bg-black/40 z-40"
        (click)="close()"
      ></div>

      <!-- Panel -->
      <div class="fixed right-0 top-0 bottom-0 w-[420px] bg-white shadow-2xl z-50 flex flex-col">
        <!-- Header -->
        <div class="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 class="text-base font-semibold text-gray-900">{{ detail()?.name || 'Cargando...' }}</h2>
            @if (detail()?.category) {
              <p class="text-xs text-gray-500 mt-0.5">{{ detail()!.category }}</p>
            }
          </div>
          <button
            (click)="close()"
            class="p-1 rounded-md hover:bg-gray-100 text-gray-400 hover:text-gray-600"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <!-- Content -->
        <div class="flex-1 overflow-y-auto p-5">
          @if (loading()) {
            <div class="flex items-center justify-center py-10">
              <svg class="animate-spin h-6 w-6 text-primary-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
          } @else if (detail()) {
            <!-- Description -->
            @if (detail()!.description) {
              <p class="text-sm text-gray-600 mb-4">{{ detail()!.description }}</p>
            }

            <!-- Specialty tags -->
            @if (detail()!.specialtyTags.length > 0) {
              <div class="flex flex-wrap gap-1.5 mb-4">
                @for (tag of detail()!.specialtyTags; track tag) {
                  <span class="px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full text-[10px] font-medium">
                    {{ tag }}
                  </span>
                }
              </div>
            }

            <!-- Schema info -->
            @if (detail()!.schema) {
              <div class="mb-4">
                <h3 class="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">Subescalas</h3>
                <div class="space-y-2">
                  @for (sub of detail()!.schema!.subscales; track sub.key) {
                    <div class="px-3 py-2 bg-gray-50 rounded-lg border border-gray-100">
                      <p class="text-sm font-medium text-gray-800">{{ sub.name }}</p>
                      @if (sub.description) {
                        <p class="text-xs text-gray-500 mt-0.5">{{ sub.description }}</p>
                      }
                      @if (sub.scoreRange) {
                        <p class="text-[10px] text-gray-400 mt-1">
                          Rango: {{ sub.scoreRange.min }} - {{ sub.scoreRange.max }}
                        </p>
                      }
                      @if (sub.percentileRanges && sub.percentileRanges.length > 0) {
                        <div class="mt-1.5">
                          <p class="text-[10px] text-gray-400 mb-0.5">Rangos normativos:</p>
                          @for (range of sub.percentileRanges; track range.label) {
                            <div class="flex items-center gap-2 text-[10px]">
                              <span class="font-medium text-gray-600">{{ range.label }}</span>
                              <span class="text-gray-400">P{{ range.min }}-P{{ range.max }}</span>
                              <span class="text-gray-500">{{ range.interpretation }}</span>
                            </div>
                          }
                        </div>
                      }
                    </div>
                  }
                </div>
              </div>

              @if (detail()!.schema!.scoringMethod) {
                <p class="text-xs text-gray-500 mb-2">
                  <span class="font-medium">Metodo de puntuacion:</span> {{ detail()!.schema!.scoringMethod }}
                </p>
              }
              @if (detail()!.schema!.ageRange) {
                <p class="text-xs text-gray-500 mb-2">
                  <span class="font-medium">Rango etario:</span> {{ detail()!.schema!.ageRange }}
                </p>
              }
            }
          }
        </div>

        <!-- Footer: action buttons -->
        @if (detail() && !loading()) {
          <div class="border-t border-gray-200 px-5 py-3 flex items-center gap-2">
            <button
              (click)="insertAsTemplate()"
              class="flex-1 px-3 py-2 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
            >
              Insertar vacia
            </button>
            @if (hasScores) {
              <button
                (click)="insertWithData()"
                class="flex-1 px-3 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
              >
                Insertar con datos
              </button>
            }
          </div>
        }
      </div>
    }
  `,
})
export class RubricViewerComponent implements OnInit {
  @Input() visible = false;
  @Input() instrumentId: string = '';
  @Input() hasScores = false;
  @Input() scores: Record<string, any> | null = null;
  @Output() closed = new EventEmitter<void>();
  @Output() insertRubric = new EventEmitter<RubricInsertEvent>();

  detail = signal<InstrumentDetail | null>(null);
  loading = signal(false);

  constructor(private catalogService: InstrumentCatalogService) {}

  ngOnInit(): void {
    if (this.instrumentId) {
      this.loadDetail();
    }
  }

  close(): void {
    this.closed.emit();
  }

  loadDetail(): void {
    if (!this.instrumentId) return;
    this.loading.set(true);
    this.catalogService.getInstrumentDetail(this.instrumentId).subscribe({
      next: (res) => {
        this.detail.set(res.data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  insertAsTemplate(): void {
    const d = this.detail();
    if (!d) return;
    const subscaleNames = d.schema?.subscales?.map(s => s.name) || [];
    this.insertRubric.emit({
      instrumentId: d.id,
      instrumentName: d.name,
      mode: 'template',
      scores: null,
      subscales: subscaleNames,
    });
    this.close();
  }

  insertWithData(): void {
    const d = this.detail();
    if (!d) return;
    const subscaleNames = d.schema?.subscales?.map(s => s.name) || [];
    this.insertRubric.emit({
      instrumentId: d.id,
      instrumentName: d.name,
      mode: 'filled',
      scores: this.scores,
      subscales: subscaleNames,
    });
    this.close();
  }
}
