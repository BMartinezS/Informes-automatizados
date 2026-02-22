import { Component, Input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  BuilderContextDto,
  SessionSummary,
  ObjectiveSummary,
} from '../../../../core/services/report-builder.service';

@Component({
  selector: 'app-smart-context-panel',
  standalone: true,
  imports: [CommonModule],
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
                    class="px-2 py-2 bg-white rounded-md border border-gray-100 text-xs"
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
        }
      </div>
    </div>
  `,
})
export class SmartContextPanelComponent {
  @Input() context: BuilderContextDto | null = null;

  patientExpanded = signal(true);
  sessionsExpanded = signal(true);
  objectivesExpanded = signal(false);
}
