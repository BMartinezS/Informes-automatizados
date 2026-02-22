import { Component, input, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/services/patient.service';
import { SessionService, AddSessionInstrumentDto } from '../../../core/services/session.service';

interface InstrumentOption {
  id: string;
  name: string;
  category: string;
  description: string | null;
}

interface InstrumentSchema {
  domains: {
    name: string;
    subcategories: {
      name: string;
      min: number;
      max: number;
    }[];
  }[];
}

interface InstrumentDetail {
  id: string;
  name: string;
  schema: InstrumentSchema;
}

interface AddedInstrument {
  id: string;
  instrumentName: string;
  scores: Record<string, unknown>;
  observations: string | null;
}

@Component({
  selector: 'app-instrument-input',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="border border-gray-200 rounded-lg p-4 mt-4">
      <h3 class="text-sm font-semibold text-gray-800 mb-3">Instrumentos de evaluación</h3>

      <!-- Added instruments -->
      @if (addedInstruments().length > 0) {
        <div class="mb-4 space-y-2">
          @for (inst of addedInstruments(); track inst.id) {
            <div class="flex items-center justify-between bg-green-50 border border-green-200 rounded-md px-3 py-2">
              <div>
                <span class="text-sm font-medium text-green-800">{{ inst.instrumentName }}</span>
                @if (inst.observations) {
                  <span class="text-xs text-green-600 ml-2">- {{ inst.observations }}</span>
                }
              </div>
              <svg class="h-4 w-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
              </svg>
            </div>
          }
        </div>
      }

      <!-- Instrument selector -->
      <div class="space-y-3">
        <select [(ngModel)]="selectedInstrumentId" (ngModelChange)="onInstrumentSelected($event)"
                class="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:ring-primary-500 focus:border-primary-500">
          <option value="">Seleccionar instrumento...</option>
          @for (inst of instruments(); track inst.id) {
            <option [value]="inst.id">{{ inst.name }} ({{ inst.category }})</option>
          }
        </select>

        @if (loadingSchema()) {
          <p class="text-xs text-gray-500">Cargando esquema del instrumento...</p>
        }

        <!-- Dynamic form based on schema -->
        @if (currentSchema()) {
          <div class="bg-gray-50 rounded-md p-3 space-y-3">
            <p class="text-xs font-medium text-gray-600 uppercase tracking-wider">Puntajes</p>
            @for (domain of currentSchema()!.domains; track domain.name) {
              <div>
                <p class="text-xs font-semibold text-gray-700 mb-1">{{ domain.name }}</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  @for (sub of domain.subcategories; track sub.name) {
                    <div class="flex items-center gap-2">
                      <label class="text-xs text-gray-600 flex-1 min-w-0 truncate" [title]="sub.name">{{ sub.name }}</label>
                      <input type="number" [min]="sub.min" [max]="sub.max"
                             [placeholder]="sub.min + '-' + sub.max"
                             (input)="onScoreChange(domain.name, sub.name, $event)"
                             class="w-20 rounded border border-gray-300 px-2 py-1 text-xs focus:ring-primary-500 focus:border-primary-500">
                    </div>
                  }
                </div>
              </div>
            }

            <div>
              <label class="text-xs text-gray-600">Observaciones</label>
              <textarea [(ngModel)]="observations" rows="2"
                        class="mt-1 block w-full rounded border border-gray-300 px-2 py-1 text-xs focus:ring-primary-500 focus:border-primary-500"
                        placeholder="Observaciones adicionales sobre la aplicación del instrumento..."></textarea>
            </div>

            @if (saveError()) {
              <p class="text-xs text-red-600">{{ saveError() }}</p>
            }

            <button (click)="addInstrument()" [disabled]="saving()"
                    class="px-3 py-1.5 bg-primary-600 text-white text-xs font-medium rounded hover:bg-primary-700 disabled:opacity-50">
              {{ saving() ? 'Agregando...' : 'Agregar instrumento' }}
            </button>
          </div>
        }
      </div>
    </div>
  `,
})
export class InstrumentInputComponent implements OnInit {
  patientId = input.required<string>();
  sessionId = input.required<string>();

  instruments = signal<InstrumentOption[]>([]);
  addedInstruments = signal<AddedInstrument[]>([]);
  currentSchema = signal<InstrumentSchema | null>(null);
  loadingSchema = signal(false);
  saving = signal(false);
  saveError = signal<string | null>(null);

  selectedInstrumentId = '';
  observations = '';
  scores: Record<string, Record<string, number>> = {};

  constructor(
    private http: HttpClient,
    private sessionService: SessionService
  ) {}

  ngOnInit(): void {
    this.http
      .get<ApiResponse<InstrumentOption[]>>(`${environment.apiUrl}/instruments`)
      .subscribe({
        next: (res) => this.instruments.set(res.data),
      });
  }

  onInstrumentSelected(instrumentId: string): void {
    if (!instrumentId) {
      this.currentSchema.set(null);
      return;
    }

    this.loadingSchema.set(true);
    this.scores = {};
    this.observations = '';

    this.http
      .get<ApiResponse<InstrumentDetail>>(`${environment.apiUrl}/instruments/${instrumentId}`)
      .subscribe({
        next: (res) => {
          this.currentSchema.set(res.data.schema);
          this.loadingSchema.set(false);
        },
        error: () => {
          this.loadingSchema.set(false);
        },
      });
  }

  onScoreChange(domain: string, subcategory: string, event: Event): void {
    const value = (event.target as HTMLInputElement).valueAsNumber;
    if (!this.scores[domain]) this.scores[domain] = {};
    if (!isNaN(value)) {
      this.scores[domain][subcategory] = value;
    }
  }

  addInstrument(): void {
    if (!this.selectedInstrumentId) return;

    this.saving.set(true);
    this.saveError.set(null);

    const dto: AddSessionInstrumentDto = {
      instrumentId: this.selectedInstrumentId,
      scores: this.scores,
      observations: this.observations || undefined,
    };

    this.sessionService
      .addInstrument(this.patientId(), this.sessionId(), dto)
      .subscribe({
        next: () => {
          const inst = this.instruments().find((i) => i.id === this.selectedInstrumentId);
          this.addedInstruments.update((list) => [
            ...list,
            {
              id: this.selectedInstrumentId,
              instrumentName: inst?.name || 'Instrumento',
              scores: this.scores,
              observations: this.observations || null,
            },
          ]);

          // Reset form
          this.selectedInstrumentId = '';
          this.currentSchema.set(null);
          this.scores = {};
          this.observations = '';
          this.saving.set(false);
        },
        error: (err) => {
          this.saveError.set(err.error?.error || 'Error al agregar el instrumento.');
          this.saving.set(false);
        },
      });
  }
}
