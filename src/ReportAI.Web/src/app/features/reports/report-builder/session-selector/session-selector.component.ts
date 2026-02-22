import { Component, Input, Output, EventEmitter, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReportBuilderService, SuggestedSessionDto } from '../../../../core/services/report-builder.service';
import { SessionService, SessionListDto } from '../../../../core/services/session.service';

@Component({
  selector: 'app-session-selector',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-4">
      <label class="block text-sm font-medium text-gray-700">Sesiones seleccionadas</label>

      <!-- Selected sessions chips -->
      <div class="flex flex-wrap gap-2">
        @for (s of selectedSessions(); track s.id) {
          <span class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary-100 text-primary-700 text-sm font-medium">
            Sesion {{ s.sessionNumber }} - {{ s.date | date:'dd/MM/yy' }}
            @if (s.hasInstruments) {
              <svg class="h-3.5 w-3.5 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
              </svg>
            }
            <button type="button" (click)="removeSession(s.id)"
                    class="ml-1 text-primary-400 hover:text-primary-600">
              <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </span>
        }
        @if (selectedSessions().length === 0) {
          <span class="text-sm text-gray-400">Ninguna sesion seleccionada</span>
        }
      </div>

      <!-- Available sessions list -->
      @if (loading()) {
        <p class="text-sm text-gray-500">Cargando sesiones...</p>
      } @else {
        <div class="border border-gray-200 rounded-lg max-h-60 overflow-y-auto">
          @for (s of availableSessions(); track s.id) {
            <label class="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0">
              <input type="checkbox"
                     [checked]="isSelected(s.id)"
                     (change)="toggleSession(s)"
                     class="h-4 w-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500">
              <div class="flex-1 min-w-0">
                <div class="text-sm font-medium text-gray-900">
                  Sesion {{ s.sessionNumber }}
                </div>
                <div class="text-xs text-gray-500">
                  {{ s.date | date:'dd/MM/yyyy' }}
                  @if (s.durationMinutes) {
                    &middot; {{ s.durationMinutes }} min
                  }
                  &middot; {{ s.inputMode }}
                </div>
              </div>
              @if (s.hasInstruments) {
                <span class="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Instrumentos</span>
              }
            </label>
          }
          @if (availableSessions().length === 0) {
            <div class="px-4 py-6 text-center text-sm text-gray-400">
              No hay sesiones disponibles para este paciente.
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class SessionSelectorComponent implements OnInit {
  @Input() patientId = '';
  @Input() reportType = '';
  @Output() selectionChanged = new EventEmitter<SuggestedSessionDto[]>();

  availableSessions = signal<SuggestedSessionDto[]>([]);
  selectedSessions = signal<SuggestedSessionDto[]>([]);
  loading = signal(true);

  constructor(
    private builderService: ReportBuilderService,
    private sessionService: SessionService
  ) {}

  ngOnInit(): void {
    if (!this.patientId) return;

    // Load all sessions for this patient
    this.sessionService.getSessionsByPatient(this.patientId, 1, 100).subscribe({
      next: (res) => {
        const all: SuggestedSessionDto[] = res.data.map((s: SessionListDto) => ({
          id: s.id,
          sessionNumber: s.sessionNumber,
          date: s.sessionDate,
          durationMinutes: s.durationMinutes,
          inputMode: s.inputMode,
          hasInstruments: false,
        }));
        this.availableSessions.set(all);
        this.loading.set(false);

        // Auto-suggest sessions
        this.builderService.suggestSessions(this.patientId, this.reportType).subscribe({
          next: (suggestRes) => {
            if (suggestRes.data?.length) {
              const suggested = suggestRes.data;
              // Merge hasInstruments info from suggested into available
              this.availableSessions.update(avail =>
                avail.map(a => {
                  const match = suggested.find(s => s.id === a.id);
                  return match ? { ...a, hasInstruments: match.hasInstruments } : a;
                })
              );
              // Pre-select suggested
              const selectedIds = new Set(suggested.map(s => s.id));
              const selected = this.availableSessions().filter(a => selectedIds.has(a.id));
              this.selectedSessions.set(selected);
              this.selectionChanged.emit(selected);
            }
          },
        });
      },
      error: () => this.loading.set(false),
    });
  }

  isSelected(id: string): boolean {
    return this.selectedSessions().some((s) => s.id === id);
  }

  toggleSession(session: SuggestedSessionDto): void {
    if (this.isSelected(session.id)) {
      this.removeSession(session.id);
    } else {
      this.selectedSessions.update((s) => [...s, session]);
      this.selectionChanged.emit(this.selectedSessions());
    }
  }

  removeSession(id: string): void {
    this.selectedSessions.update((s) => s.filter((x) => x.id !== id));
    this.selectionChanged.emit(this.selectedSessions());
  }
}
