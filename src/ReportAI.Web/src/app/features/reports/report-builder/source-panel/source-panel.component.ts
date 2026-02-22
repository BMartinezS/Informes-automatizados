import { Component, Input, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { BuilderContextDto } from '../../../../core/services/report-builder.service';

@Component({
  selector: 'app-source-panel',
  standalone: true,
  imports: [CommonModule, DatePipe],
  template: `
    <div class="h-full overflow-y-auto bg-gray-50 border-r border-gray-200">
      <div class="p-4 border-b border-gray-200 bg-white">
        <h3 class="text-sm font-semibold text-gray-900 uppercase tracking-wider">
          Datos fuente
        </h3>
      </div>

      @if (context) {
        <div class="p-4 space-y-4">
          <!-- Patient info -->
          <div class="bg-white rounded-lg border border-gray-200">
            <button
              (click)="patientOpen.set(!patientOpen())"
              class="w-full flex items-center justify-between px-4 py-3 text-left"
            >
              <span class="text-sm font-medium text-gray-900">Paciente</span>
              <svg
                class="h-4 w-4 text-gray-400 transition-transform"
                [class.rotate-180]="patientOpen()"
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
            @if (patientOpen()) {
              <div class="px-4 pb-3 space-y-2 text-sm border-t border-gray-100 pt-3">
                <div class="flex justify-between">
                  <span class="text-gray-500">Codigo</span>
                  <span class="text-gray-900 font-medium">{{
                    context.patient.code || '-'
                  }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">Iniciales</span>
                  <span class="text-gray-900 font-medium">{{
                    context.patient.initials || '-'
                  }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">Diagnostico</span>
                  <span class="text-gray-900 font-medium text-right max-w-[60%]">{{
                    context.patient.diagnosisPrimary || '-'
                  }}</span>
                </div>
                @if (context.patient.intakeDate) {
                  <div class="flex justify-between">
                    <span class="text-gray-500">Ingreso</span>
                    <span class="text-gray-900 font-medium">{{
                      context.patient.intakeDate
                    }}</span>
                  </div>
                }
              </div>
            }
          </div>

          <!-- Sessions -->
          @for (session of context.sessions; track session.id) {
            <div class="bg-white rounded-lg border border-gray-200">
              <button
                (click)="toggleSession(session.id)"
                class="w-full flex items-center justify-between px-4 py-3 text-left"
              >
                <div>
                  <span class="text-sm font-medium text-gray-900"
                    >Sesion {{ session.sessionNumber }}</span
                  >
                  <span class="text-xs text-gray-500 ml-2">{{
                    session.date
                  }}</span>
                </div>
                <svg
                  class="h-4 w-4 text-gray-400 transition-transform"
                  [class.rotate-180]="isSessionOpen(session.id)"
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
              @if (isSessionOpen(session.id)) {
                <div
                  class="px-4 pb-3 space-y-3 border-t border-gray-100 pt-3"
                >
                  <!-- Notes -->
                  @if (session.notes) {
                    <div>
                      <p
                        class="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1"
                      >
                        Notas
                      </p>
                      <p
                        class="text-sm text-gray-700 whitespace-pre-line bg-gray-50 rounded p-2 max-h-48 overflow-y-auto"
                      >
                        {{ session.notes }}
                      </p>
                    </div>
                  }

                  <!-- Instruments -->
                  @if (session.instruments.length > 0) {
                    <div>
                      <p
                        class="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1"
                      >
                        Instrumentos
                      </p>
                      @for (
                        inst of session.instruments;
                        track inst.name
                      ) {
                        <div
                          class="bg-blue-50 rounded p-2 mb-1 text-xs"
                        >
                          <span class="font-medium text-blue-800">{{
                            inst.name
                          }}</span>
                          @if (inst.observations) {
                            <p class="text-blue-600 mt-0.5">
                              {{ inst.observations }}
                            </p>
                          }
                        </div>
                      }
                    </div>
                  }

                  <!-- Objectives -->
                  @if (session.objectives.length > 0) {
                    <div>
                      <p
                        class="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1"
                      >
                        Objetivos
                      </p>
                      @for (
                        obj of session.objectives;
                        track obj.description
                      ) {
                        <div
                          class="flex items-start gap-2 text-xs mb-1"
                        >
                          <span
                            class="px-1.5 py-0.5 rounded text-xs font-medium"
                            [class.bg-green-100]="
                              obj.achievementLevel === 'logrado'
                            "
                            [class.text-green-700]="
                              obj.achievementLevel === 'logrado'
                            "
                            [class.bg-yellow-100]="
                              obj.achievementLevel === 'en_progreso'
                            "
                            [class.text-yellow-700]="
                              obj.achievementLevel === 'en_progreso'
                            "
                            [class.bg-gray-100]="
                              obj.achievementLevel !== 'logrado' &&
                              obj.achievementLevel !== 'en_progreso'
                            "
                            [class.text-gray-600]="
                              obj.achievementLevel !== 'logrado' &&
                              obj.achievementLevel !== 'en_progreso'
                            "
                          >
                            {{ obj.achievementLevel }}
                          </span>
                          <span class="text-gray-700">{{
                            obj.description
                          }}</span>
                        </div>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          }

          <!-- Active objectives -->
          @if (context.activeObjectives.length > 0) {
            <div class="bg-white rounded-lg border border-gray-200">
              <button
                (click)="objectivesOpen.set(!objectivesOpen())"
                class="w-full flex items-center justify-between px-4 py-3 text-left"
              >
                <span class="text-sm font-medium text-gray-900"
                  >Objetivos activos ({{
                    context.activeObjectives.length
                  }})</span
                >
                <svg
                  class="h-4 w-4 text-gray-400 transition-transform"
                  [class.rotate-180]="objectivesOpen()"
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
              @if (objectivesOpen()) {
                <div
                  class="px-4 pb-3 space-y-1.5 border-t border-gray-100 pt-3"
                >
                  @for (obj of context.activeObjectives; track obj.id) {
                    <div class="text-xs text-gray-700 flex gap-2">
                      <span
                        class="text-gray-400 flex-shrink-0"
                        >&bull;</span
                      >
                      <span>{{ obj.description }}</span>
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>
      } @else {
        <div class="p-4 text-center text-sm text-gray-400">
          Cargando datos fuente...
        </div>
      }
    </div>
  `,
})
export class SourcePanelComponent {
  @Input() context: BuilderContextDto | null = null;

  patientOpen = signal(true);
  objectivesOpen = signal(false);
  private openSessions = signal<Set<string>>(new Set());

  toggleSession(id: string): void {
    this.openSessions.update((s) => {
      const next = new Set(s);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  isSessionOpen(id: string): boolean {
    return this.openSessions().has(id);
  }
}
