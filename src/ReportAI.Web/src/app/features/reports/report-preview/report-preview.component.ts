import { Component, signal, computed, OnInit, AfterViewInit, OnDestroy, ElementRef } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReportService, ReportDetailDto } from '../../../core/services/report.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-report-preview',
  standalone: true,
  imports: [RouterLink, DatePipe, DecimalPipe, FormsModule, StatusBadgeComponent],
  template: `
    @if (loading()) {
      <div class="flex items-center justify-center min-h-[60vh]">
        <div class="text-center">
          <svg class="animate-spin h-8 w-8 text-primary-600 mx-auto mb-3" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p class="text-sm text-gray-500">Cargando informe...</p>
        </div>
      </div>
    } @else if (report()) {

      <!-- ========== STICKY HEADER ========== -->
      <div class="sticky top-0 z-30 bg-white border-b border-gray-200">
        <div class="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex items-center justify-between h-16">
            <!-- Left: back + title -->
            <div class="flex items-center gap-4 min-w-0">
              <a routerLink="/reports"
                 class="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 flex-shrink-0">
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
                </svg>
                Informes
              </a>
              <div class="hidden sm:block h-6 w-px bg-gray-200"></div>
              <div class="min-w-0 hidden sm:block">
                <p class="text-sm font-medium text-gray-900 truncate">
                  {{ reportTypeLabel(report()!.reportType) }}
                  <span class="text-gray-400 font-normal">&middot; v{{ report()!.version }} &middot; {{ report()!.createdAt | date:'dd/MM/yyyy' }}</span>
                </p>
              </div>
            </div>

            <!-- Right: badge + action -->
            <div class="flex items-center gap-3 flex-shrink-0">
              <app-status-badge [status]="report()!.status" />
              @switch (report()!.status) {
                @case ('draft') {
                  <button (click)="continueEditing()"
                          class="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors">
                    Continuar editando
                  </button>
                }
                @case ('review') {
                  <button (click)="exportReport()" [disabled]="exporting() || !allSectionsConfirmed()"
                          class="px-4 py-2 text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
                          [class]="allSectionsConfirmed() ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-gray-100 text-gray-400 cursor-not-allowed'">
                    {{ exporting() ? 'Exportando...' : 'Exportar DOCX' }}
                  </button>
                }
                @case ('confirmed') {
                  <button (click)="exportReport()" [disabled]="exporting()"
                          class="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50">
                    {{ exporting() ? 'Exportando...' : 'Exportar DOCX' }}
                  </button>
                }
                @case ('exported') {
                  <button (click)="exportReport()" [disabled]="exporting()"
                          class="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50">
                    {{ exporting() ? 'Descargando...' : 'Descargar DOCX' }}
                  </button>
                }
              }
            </div>
          </div>
        </div>
      </div>

      <!-- ========== DRAFT EMPTY STATE ========== -->
      @if (report()!.status === 'draft' && !hasSections()) {
        <div class="flex items-center justify-center min-h-[60vh]">
          <div class="text-center max-w-md">
            <div class="mx-auto w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <svg class="h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
              </svg>
            </div>
            <h2 class="text-lg font-semibold text-gray-900 mb-1">Informe en borrador</h2>
            <p class="text-sm text-gray-500 mb-6">
              Este informe fue creado el {{ report()!.createdAt | date:'dd/MM/yyyy' }} y aún no tiene contenido generado. Continúa editando para completar el informe.
            </p>
            <button (click)="continueEditing()"
                    class="px-6 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors">
              Continuar editando
            </button>
          </div>
        </div>
      } @else {

        <!-- ========== MAIN LAYOUT: SIDEBAR + CONTENT ========== -->
        <div class="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div class="flex gap-8">

            <!-- ===== SIDEBAR (lg+ only, when sections exist) ===== -->
            @if (hasSections()) {
              <aside class="hidden lg:block w-72 flex-shrink-0">
                <div class="sticky top-24 space-y-5">

                  <!-- Quality Score -->
                  @if (report()!.generationMetadata?.['qualityScore'] !== undefined) {
                    <div class="bg-white rounded-xl border border-gray-200 p-4">
                      <div class="flex items-center gap-3">
                        <div class="flex-shrink-0 w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold"
                             [class]="qualityCircleClass()">
                          {{ report()!.generationMetadata!['qualityScore'] }}
                        </div>
                        <div class="min-w-0">
                          <p class="text-sm font-semibold" [class]="qualityTextClass()">
                            Calidad {{ report()!.generationMetadata!['qualityLevel'] }}
                          </p>
                          @if (report()!.generationMetadata!['qualitySummary']) {
                            <p class="text-xs text-gray-500 mt-0.5 line-clamp-2">{{ report()!.generationMetadata!['qualitySummary'] }}</p>
                          }
                        </div>
                      </div>
                    </div>
                  }

                  <!-- Progress -->
                  <div class="bg-white rounded-xl border border-gray-200 p-4">
                    <div class="flex items-center justify-between mb-2">
                      <span class="text-xs font-medium text-gray-500 uppercase tracking-wide">Progreso</span>
                      <span class="text-sm font-semibold text-gray-900">{{ confirmedCount() }}/{{ totalSections() }}</span>
                    </div>
                    <div class="w-full bg-gray-100 rounded-full h-2 mb-2">
                      <div class="h-2 rounded-full transition-all duration-500"
                           [class]="progressPercent() === 100 ? 'bg-green-500' : 'bg-primary-500'"
                           [style.width.%]="progressPercent()"></div>
                    </div>
                    <p class="text-xs text-gray-500">
                      @if (remainingSections() > 0) {
                        {{ remainingSections() }} {{ remainingSections() === 1 ? 'sección pendiente' : 'secciones pendientes' }}
                      } @else {
                        Todas las secciones confirmadas
                      }
                    </p>
                  </div>

                  <!-- Section Nav -->
                  <div class="bg-white rounded-xl border border-gray-200 p-4">
                    <h3 class="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3">Secciones</h3>
                    <nav class="space-y-1">
                      @for (key of sectionKeys(); track key) {
                        <button (click)="scrollToSection(key)"
                                class="w-full flex items-center gap-2.5 px-2 py-1.5 text-sm rounded-md transition-colors text-left"
                                [class]="activeSection() === key ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'">
                          @if (isSectionConfirmed(key)) {
                            <svg class="h-4 w-4 text-green-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
                            </svg>
                          } @else {
                            <div class="h-4 w-4 rounded-full border-2 flex-shrink-0"
                                 [class]="activeSection() === key ? 'border-primary-400' : 'border-gray-300'"></div>
                          }
                          <span class="truncate">{{ sectionLabel(key) }}</span>
                        </button>
                      }
                    </nav>
                  </div>

                  <!-- Validation Summary -->
                  @if (hasValidationIssues() && !validationBannerDismissed()) {
                    <div class="bg-amber-50 rounded-xl border border-amber-200 p-4">
                      <div class="flex items-start gap-2">
                        <svg class="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
                        </svg>
                        <div>
                          <p class="text-sm font-medium text-amber-800">{{ getValidationIssues().length }} observación{{ getValidationIssues().length !== 1 ? 'es' : '' }}</p>
                          <button (click)="scrollToValidation()" class="text-xs text-amber-600 hover:text-amber-800 underline mt-1">
                            Ver detalles
                          </button>
                        </div>
                      </div>
                    </div>
                  }

                  <!-- Export button (duplicate for quick access) -->
                  @if (report()!.status === 'review' || report()!.status === 'confirmed') {
                    <button (click)="exportReport()"
                            [disabled]="exporting() || (report()!.status === 'review' && !allSectionsConfirmed())"
                            class="w-full px-4 py-2.5 text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
                            [class]="allSectionsConfirmed() ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-gray-100 text-gray-400 cursor-not-allowed'">
                      <span class="flex items-center justify-center gap-2">
                        <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                        </svg>
                        {{ exporting() ? 'Exportando...' : 'Exportar DOCX' }}
                      </span>
                    </button>
                  }
                </div>
              </aside>
            }

            <!-- ===== MAIN CONTENT ===== -->
            <main class="flex-1 min-w-0 max-w-3xl" [class.mx-auto]="!hasSections()">

              <!-- Exported banner -->
              @if (report()!.exportedFileUrl) {
                <div class="mb-6 bg-indigo-50 border border-indigo-200 rounded-xl p-4 flex items-center justify-between">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                      <svg class="h-5 w-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                      </svg>
                    </div>
                    <div>
                      <p class="text-sm font-medium text-indigo-900">Documento exportado</p>
                      <p class="text-xs text-indigo-600">Exportado el {{ report()!.exportedAt | date:'dd/MM/yyyy HH:mm' }}</p>
                    </div>
                  </div>
                  <button (click)="exportReport()" [disabled]="exporting()"
                          class="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors">
                    {{ exporting() ? 'Descargando...' : 'Descargar' }}
                  </button>
                </div>
              }

              <!-- Validation Banner (dismissible, above content) -->
              @if (hasValidationIssues() && !validationBannerDismissed() && report()!.status !== 'exported') {
                <div class="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <div class="flex items-start justify-between gap-3">
                    <div class="flex items-start gap-3">
                      <svg class="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
                      </svg>
                      <div>
                        <p class="text-sm font-medium text-amber-800">
                          Se encontraron {{ getValidationIssues().length }} observación{{ getValidationIssues().length !== 1 ? 'es' : '' }}
                          @if (getValidationQuestions().length > 0) {
                            y {{ getValidationQuestions().length }} pregunta{{ getValidationQuestions().length !== 1 ? 's' : '' }} sugerida{{ getValidationQuestions().length !== 1 ? 's' : '' }}
                          }
                        </p>
                        <button (click)="scrollToValidation()" class="text-xs text-amber-600 hover:text-amber-800 underline mt-1">
                          Ver detalles abajo
                        </button>
                      </div>
                    </div>
                    <button (click)="dismissValidationBanner()"
                            class="text-amber-400 hover:text-amber-600 flex-shrink-0 p-0.5">
                      <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                      </svg>
                    </button>
                  </div>
                </div>
              }

              <!-- Section Cards -->
              <div class="space-y-4">
                @for (key of sectionKeys(); track key) {
                  <div [id]="'section-' + key" class="section-card bg-white rounded-xl border overflow-hidden transition-all duration-200"
                       [class]="getSectionCardClass(key)">

                    <!-- Section Header -->
                    <div class="flex items-center justify-between px-5 py-3.5"
                         [class.cursor-pointer]="isSectionConfirmed(key)"
                         (click)="isSectionConfirmed(key) ? toggleCollapsed(key) : null">
                      <div class="flex items-center gap-3 min-w-0">
                        <!-- Status indicator -->
                        @if (isSectionConfirmed(key)) {
                          <svg class="h-5 w-5 text-green-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
                          </svg>
                        } @else if (editingSection() === key) {
                          <div class="h-5 w-5 rounded-full bg-primary-100 border-2 border-primary-500 flex-shrink-0"></div>
                        } @else if (adjustingSection() === key) {
                          <div class="h-5 w-5 rounded-full bg-amber-100 border-2 border-amber-500 flex-shrink-0"></div>
                        } @else {
                          <div class="h-5 w-5 rounded-full border-2 border-gray-300 flex-shrink-0"></div>
                        }
                        <h2 class="text-sm font-semibold text-gray-900 truncate">{{ sectionLabel(key) }}</h2>
                      </div>

                      <!-- Actions -->
                      <div class="flex items-center gap-1.5 flex-shrink-0">
                        @if (isSectionConfirmed(key)) {
                          <!-- Confirmed: expand/collapse chevron -->
                          <svg class="h-5 w-5 text-gray-400 transition-transform duration-200"
                               [class.rotate-180]="!isSectionCollapsed(key)"
                               fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
                          </svg>
                        } @else if (editingSection() !== key && adjustingSection() !== key && report()!.status !== 'exported') {
                          <!-- Pending: action buttons -->
                          <button (click)="startEditing(key)" title="Editar sección"
                                  class="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-md transition-colors">
                            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                            </svg>
                          </button>
                          <button (click)="startAdjust(key)" title="Ajustar con IA"
                                  class="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-md transition-colors">
                            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
                            </svg>
                          </button>
                          <div class="w-px h-5 bg-gray-200 mx-0.5"></div>
                          <button (click)="confirmSection(key)" [disabled]="confirmingSection() === key"
                                  class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors disabled:opacity-50"
                                  [class]="confirmingSection() === key ? 'border-gray-200 text-gray-400' : 'border-green-300 text-green-700 hover:bg-green-50'">
                            @if (confirmingSection() === key) {
                              <svg class="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24">
                                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                            } @else {
                              <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                              </svg>
                            }
                            {{ confirmingSection() === key ? 'Confirmando...' : 'Confirmar' }}
                          </button>
                        }
                      </div>
                    </div>

                    <!-- Section Body -->
                    @if (!isSectionConfirmed(key) || !isSectionCollapsed(key)) {
                      <div class="px-5 pb-4 border-t border-gray-100">

                        <!-- Editing mode -->
                        @if (editingSection() === key) {
                          <div class="pt-4">
                            <textarea [(ngModel)]="editContent" rows="10"
                                      class="w-full border border-gray-300 rounded-lg p-3 text-sm font-mono leading-relaxed focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-shadow resize-y">
                            </textarea>
                            <div class="flex justify-end gap-2 mt-3">
                              <button (click)="cancelEditing()"
                                      class="px-3 py-1.5 text-sm border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors">
                                Cancelar
                              </button>
                              <button (click)="saveSection(key)" [disabled]="savingSection()"
                                      class="px-4 py-1.5 text-sm bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50 transition-colors">
                                {{ savingSection() ? 'Guardando...' : 'Guardar cambios' }}
                              </button>
                            </div>
                          </div>
                        } @else {
                          <!-- Content display -->
                          <div class="pt-4 prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap leading-relaxed">{{ getSectionContent(key) }}</div>
                        }

                        <!-- AI Adjust panel -->
                        @if (adjustingSection() === key) {
                          <div class="mt-4 border-t border-amber-200 pt-4 bg-amber-50/50 -mx-5 px-5 -mb-4 pb-4 rounded-b-xl">
                            <label class="block text-sm font-medium text-amber-800 mb-2">Instrucción de ajuste</label>
                            <input type="text" [(ngModel)]="adjustInstruction"
                                   class="w-full border border-amber-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500 bg-white transition-shadow"
                                   placeholder="Describe cómo quieres ajustar esta sección...">
                            <!-- Suggestion chips -->
                            <div class="flex flex-wrap gap-1.5 mt-2">
                              @for (chip of adjustChips; track chip) {
                                <button (click)="adjustInstruction = chip"
                                        class="px-2.5 py-1 text-xs font-medium rounded-full border transition-colors"
                                        [class]="adjustInstruction === chip ? 'bg-amber-200 border-amber-400 text-amber-800' : 'bg-white border-amber-200 text-amber-700 hover:bg-amber-100'">
                                  {{ chip }}
                                </button>
                              }
                            </div>
                            <div class="flex justify-end gap-2 mt-3">
                              <button (click)="cancelAdjust()"
                                      class="px-3 py-1.5 text-sm border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors">
                                Cancelar
                              </button>
                              <button (click)="submitAdjust(key)" [disabled]="adjustingInProgress() || !adjustInstruction.trim()"
                                      class="px-4 py-1.5 text-sm bg-amber-600 text-white rounded-md hover:bg-amber-700 disabled:opacity-50 transition-colors inline-flex items-center gap-1.5">
                                @if (adjustingInProgress()) {
                                  <svg class="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
                                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                  </svg>
                                  Ajustando con IA...
                                } @else {
                                  <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
                                  </svg>
                                  Ajustar
                                }
                              </button>
                            </div>
                          </div>
                        }
                      </div>
                    }
                  </div>
                }
              </div>

              <!-- Validation Details (anchor target) -->
              @if (report()!.validationAnswers && !report()!.validationAnswers!['skipped']) {
                <div id="validation-details" class="mt-8">
                  <div class="bg-white rounded-xl border overflow-hidden"
                       [class.border-green-200]="report()!.validationAnswers!['valid']"
                       [class.border-amber-200]="!report()!.validationAnswers!['valid']">
                    <div class="px-5 py-3.5 flex items-center gap-2"
                         [class.bg-green-50]="report()!.validationAnswers!['valid']"
                         [class.bg-amber-50]="!report()!.validationAnswers!['valid']">
                      @if (report()!.validationAnswers!['valid']) {
                        <svg class="h-5 w-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                        </svg>
                        <h3 class="text-sm font-semibold text-green-800">Validación automática aprobada</h3>
                      } @else {
                        <svg class="h-5 w-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"/>
                        </svg>
                        <h3 class="text-sm font-semibold text-amber-800">Validación: se encontraron observaciones</h3>
                      }
                    </div>

                    <div class="px-5 py-4 space-y-4">
                      @if (getValidationIssues().length > 0) {
                        <div>
                          <h4 class="text-sm font-medium text-gray-700 mb-2">Observaciones</h4>
                          <div class="space-y-2">
                            @for (issue of getValidationIssues(); track issue.finding) {
                              <div class="bg-gray-50 rounded-lg p-3">
                                <p class="text-sm font-medium text-gray-800">{{ issue.finding }}</p>
                                @if (issue.details && issue.details.length > 0) {
                                  <ul class="mt-1 space-y-0.5">
                                    @for (detail of issue.details; track detail) {
                                      <li class="text-xs text-gray-600 pl-3 border-l-2 border-gray-300">{{ detail }}</li>
                                    }
                                  </ul>
                                }
                              </div>
                            }
                          </div>
                        </div>
                      }

                      @if (getValidationQuestions().length > 0) {
                        <div>
                          <h4 class="text-sm font-medium text-gray-700 mb-2">Preguntas sugeridas</h4>
                          <p class="text-xs text-gray-500 mb-2">Considere estas preguntas para mejorar la calidad del informe.</p>
                          <ol class="space-y-1.5">
                            @for (q of getValidationQuestions(); track q; let i = $index) {
                              <li class="flex gap-2 text-sm text-gray-700">
                                <span class="flex-shrink-0 w-5 h-5 rounded-full bg-amber-100 text-amber-700 text-xs flex items-center justify-center font-medium">{{ i + 1 }}</span>
                                <span>{{ q }}</span>
                              </li>
                            }
                          </ol>
                        </div>
                      }
                    </div>
                  </div>
                </div>
              }

              <!-- Technical Metadata (collapsible) -->
              @if (report()!.generationMetadata) {
                <details class="mt-8 bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <summary class="px-5 py-3.5 text-sm font-medium text-gray-500 cursor-pointer hover:bg-gray-50 transition-colors select-none">
                    Información técnica de generación
                  </summary>
                  <div class="px-5 pb-4 border-t border-gray-100 pt-3">
                    <div class="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                      @if (report()!.generationMetadata!['model']) {
                        <div>
                          <span class="text-gray-500 text-xs">Modelo</span>
                          <p class="text-gray-900 font-medium">{{ report()!.generationMetadata!['model'] }}</p>
                        </div>
                      }
                      @if (report()!.generationMetadata!['totalTokens']) {
                        <div>
                          <span class="text-gray-500 text-xs">Tokens</span>
                          <p class="text-gray-900 font-medium">{{ report()!.generationMetadata!['totalTokens'] | number }}</p>
                        </div>
                      }
                      @if (report()!.generationMetadata!['durationMs']) {
                        <div>
                          <span class="text-gray-500 text-xs">Duración</span>
                          <p class="text-gray-900 font-medium">{{ (report()!.generationMetadata!['durationMs'] / 1000).toFixed(1) }}s</p>
                        </div>
                      }
                    </div>
                  </div>
                </details>
              }
            </main>
          </div>
        </div>

        <!-- ========== MOBILE BOTTOM BAR (< lg) ========== -->
        @if (hasSections() && report()!.status !== 'exported' && report()!.status !== 'draft') {
          <div class="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-3 z-30">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3 min-w-0">
                <div class="relative w-10 h-10 flex-shrink-0">
                  <svg class="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15.5" fill="none" stroke="#e5e7eb" stroke-width="3"/>
                    <circle cx="18" cy="18" r="15.5" fill="none"
                            [attr.stroke]="progressPercent() === 100 ? '#22c55e' : '#6366f1'"
                            stroke-width="3"
                            stroke-linecap="round"
                            [attr.stroke-dasharray]="97.4"
                            [attr.stroke-dashoffset]="97.4 - (progressPercent() / 100 * 97.4)"/>
                  </svg>
                  <span class="absolute inset-0 flex items-center justify-center text-xs font-bold text-gray-700">
                    {{ confirmedCount() }}/{{ totalSections() }}
                  </span>
                </div>
                <div class="min-w-0">
                  <p class="text-sm font-medium text-gray-900">{{ confirmedCount() }} confirmada{{ confirmedCount() !== 1 ? 's' : '' }}</p>
                  <p class="text-xs text-gray-500">{{ remainingSections() }} pendiente{{ remainingSections() !== 1 ? 's' : '' }}</p>
                </div>
              </div>
              @if (report()!.status === 'review' || report()!.status === 'confirmed') {
                <button (click)="exportReport()"
                        [disabled]="exporting() || !allSectionsConfirmed()"
                        class="px-4 py-2 text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
                        [class]="allSectionsConfirmed() ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-gray-100 text-gray-400'">
                  {{ exporting() ? 'Exportando...' : 'Exportar' }}
                </button>
              }
            </div>
          </div>
        }
      }
    } @else {
      <div class="flex items-center justify-center min-h-[60vh]">
        <div class="text-center">
          <div class="mx-auto w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-3">
            <svg class="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <p class="text-sm text-gray-500">Informe no encontrado.</p>
          <a routerLink="/reports" class="text-sm text-primary-600 hover:text-primary-800 mt-2 inline-block">
            Volver a informes
          </a>
        </div>
      </div>
    }
  `,
})
export class ReportPreviewComponent implements OnInit, AfterViewInit, OnDestroy {
  report = signal<ReportDetailDto | null>(null);
  loading = signal(true);
  sectionKeys = signal<string[]>([]);
  editingSection = signal<string | null>(null);
  editContent = '';
  savingSection = signal(false);
  confirmingSection = signal<string | null>(null);
  exporting = signal(false);
  adjustingSection = signal<string | null>(null);
  adjustInstruction = '';
  adjustingInProgress = signal(false);

  // New signals
  activeSection = signal<string | null>(null);
  collapsedSections = signal<Set<string>>(new Set());
  validationBannerDismissed = signal(false);

  // Computed
  confirmedCount = computed(() => this.report()?.sectionsConfirmed?.length ?? 0);
  totalSections = computed(() => this.sectionKeys().length);
  progressPercent = computed(() => {
    const total = this.totalSections();
    return total > 0 ? Math.round((this.confirmedCount() / total) * 100) : 0;
  });
  allSectionsConfirmed = computed(() => this.totalSections() > 0 && this.confirmedCount() === this.totalSections());
  remainingSections = computed(() => this.totalSections() - this.confirmedCount());
  hasValidationIssues = computed(() => this.getValidationIssues().length > 0);
  hasSections = computed(() => this.sectionKeys().length > 0);

  readonly adjustChips = ['Más formal', 'Más conciso', 'Agregar detalle', 'Lenguaje técnico', 'Simplificar'];

  private sectionObserver: IntersectionObserver | null = null;

  private readonly reportTypeLabels: Record<string, string> = {
    neuropsychological_evaluation: 'Evaluación neuropsicológica',
    session_progress: 'Progreso de sesión',
    session: 'Informe de sesión',
    progress: 'Informe de progreso',
    evaluation: 'Informe de evaluación',
    discharge_summary: 'Resumen de alta',
    intervention_plan: 'Plan de intervención',
  };

  private readonly sectionLabels: Record<string, string> = {
    identification: 'Identificación',
    reason_for_consultation: 'Motivo de consulta',
    background: 'Antecedentes',
    evaluation_instruments: 'Instrumentos de evaluación',
    results: 'Resultados',
    clinical_interpretation: 'Interpretación clínica',
    conclusions: 'Conclusiones',
    recommendations: 'Recomendaciones',
    session_summary: 'Resumen de sesión',
    objectives_worked: 'Objetivos trabajados',
    observations: 'Observaciones',
    next_steps: 'Próximos pasos',
    datos_paciente: 'Datos del paciente',
    contextualizacion: 'Contextualización',
    resultados_evaluacion: 'Resultados de evaluación',
    interpretacion_clinica: 'Interpretación clínica',
    observaciones_clinicas: 'Observaciones clínicas',
    indicaciones: 'Indicaciones',
    observaciones_adicionales: 'Observaciones adicionales',
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private reportService: ReportService,
    private elementRef: ElementRef
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadReport(id);
    }
  }

  ngAfterViewInit(): void {
    this.setupSectionObserver();
  }

  ngOnDestroy(): void {
    this.sectionObserver?.disconnect();
  }

  reportTypeLabel(type: string): string {
    return this.reportTypeLabels[type] || type;
  }

  sectionLabel(key: string): string {
    return this.sectionLabels[key] || key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }

  getSectionContent(key: string): string {
    const content = this.report()?.finalContent ?? this.report()?.generatedContent;
    return content?.[key] ?? '';
  }

  isSectionConfirmed(key: string): boolean {
    return this.report()?.sectionsConfirmed?.includes(key) ?? false;
  }

  isSectionCollapsed(key: string): boolean {
    return this.collapsedSections().has(key);
  }

  toggleCollapsed(key: string): void {
    const current = new Set(this.collapsedSections());
    if (current.has(key)) {
      current.delete(key);
    } else {
      current.add(key);
    }
    this.collapsedSections.set(current);
  }

  dismissValidationBanner(): void {
    this.validationBannerDismissed.set(true);
  }

  scrollToSection(key: string): void {
    const el = this.elementRef.nativeElement.querySelector(`#section-${key}`);
    if (el) {
      // Un-collapse if confirmed
      if (this.isSectionCollapsed(key)) {
        const current = new Set(this.collapsedSections());
        current.delete(key);
        this.collapsedSections.set(current);
      }
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  scrollToValidation(): void {
    const el = this.elementRef.nativeElement.querySelector('#validation-details');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  getSectionCardClass(key: string): string {
    if (this.isSectionConfirmed(key)) {
      return 'border-green-200';
    }
    if (this.editingSection() === key) {
      return 'border-gray-200 border-l-4 border-l-primary-500';
    }
    if (this.adjustingSection() === key) {
      return 'border-gray-200 border-l-4 border-l-amber-500';
    }
    return 'border-gray-200';
  }

  qualityCircleClass(): string {
    const level = this.report()?.generationMetadata?.['qualityLevel'];
    switch (level) {
      case 'alto': return 'bg-green-100 text-green-700 ring-2 ring-green-200';
      case 'medio': return 'bg-amber-100 text-amber-700 ring-2 ring-amber-200';
      case 'bajo': return 'bg-red-100 text-red-700 ring-2 ring-red-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  }

  qualityTextClass(): string {
    const level = this.report()?.generationMetadata?.['qualityLevel'];
    switch (level) {
      case 'alto': return 'text-green-700';
      case 'medio': return 'text-amber-700';
      case 'bajo': return 'text-red-700';
      default: return 'text-gray-700';
    }
  }

  startEditing(key: string): void {
    this.cancelAdjust();
    this.editContent = this.getSectionContent(key);
    this.editingSection.set(key);
  }

  cancelEditing(): void {
    this.editingSection.set(null);
    this.editContent = '';
  }

  saveSection(key: string): void {
    const reportId = this.report()?.id;
    if (!reportId) return;

    this.savingSection.set(true);
    this.reportService.updateSection(reportId, key, this.editContent).subscribe({
      next: (res) => {
        this.report.set(res.data);
        this.editingSection.set(null);
        this.editContent = '';
        this.savingSection.set(false);
      },
      error: () => {
        this.savingSection.set(false);
      },
    });
  }

  confirmSection(key: string): void {
    const reportId = this.report()?.id;
    if (!reportId) return;

    this.confirmingSection.set(key);
    this.reportService.confirmSection(reportId, key).subscribe({
      next: (res) => {
        this.report.set(res.data);
        this.confirmingSection.set(null);
        // Auto-collapse the confirmed section
        const current = new Set(this.collapsedSections());
        current.add(key);
        this.collapsedSections.set(current);
      },
      error: () => {
        this.confirmingSection.set(null);
      },
    });
  }

  continueEditing(): void {
    const r = this.report();
    if (!r) return;
    this.router.navigate(['/reports', 'living', r.id]);
  }

  exportReport(): void {
    const reportId = this.report()?.id;
    if (!reportId) return;

    this.exporting.set(true);
    this.reportService.exportReport(reportId).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `informe-${reportId}.docx`;
        a.click();
        URL.revokeObjectURL(url);
        this.exporting.set(false);
      },
      error: () => {
        this.exporting.set(false);
      },
    });
  }

  startAdjust(key: string): void {
    this.cancelEditing();
    this.adjustInstruction = '';
    this.adjustingSection.set(key);
  }

  cancelAdjust(): void {
    this.adjustingSection.set(null);
    this.adjustInstruction = '';
  }

  submitAdjust(key: string): void {
    const reportId = this.report()?.id;
    if (!reportId || !this.adjustInstruction.trim()) return;

    this.adjustingInProgress.set(true);
    const currentContent = this.getSectionContent(key);

    this.reportService.adjustSection(reportId, key, this.adjustInstruction, currentContent).subscribe({
      next: (res) => {
        this.report.set(res.data);
        this.adjustingSection.set(null);
        this.adjustInstruction = '';
        this.adjustingInProgress.set(false);
      },
      error: () => {
        this.adjustingInProgress.set(false);
      },
    });
  }

  getValidationIssues(): Array<{ check: string; details: string[]; finding: string }> {
    const va = this.report()?.validationAnswers;
    if (!va || !va['issues']) return [];
    return va['issues'] as Array<{ check: string; details: string[]; finding: string }>;
  }

  getValidationQuestions(): string[] {
    const va = this.report()?.validationAnswers;
    if (!va || !va['validation_questions']) return [];
    return va['validation_questions'] as string[];
  }

  private loadReport(id: string): void {
    this.reportService.getReport(id).subscribe({
      next: (res) => {
        this.report.set(res.data);
        const content = res.data.finalContent ?? res.data.generatedContent;
        this.sectionKeys.set(content ? Object.keys(content) : []);
        this.loading.set(false);

        // Auto-collapse confirmed sections
        const confirmed = res.data.sectionsConfirmed ?? [];
        this.collapsedSections.set(new Set(confirmed));

        // Re-setup observer after content loads
        setTimeout(() => this.setupSectionObserver(), 100);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  private setupSectionObserver(): void {
    this.sectionObserver?.disconnect();

    const sections = this.elementRef.nativeElement.querySelectorAll('.section-card');
    if (sections.length === 0) return;

    this.sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = (entry.target as HTMLElement).id;
            if (id?.startsWith('section-')) {
              this.activeSection.set(id.replace('section-', ''));
            }
          }
        }
      },
      { rootMargin: '-20% 0px -60% 0px', threshold: 0 }
    );

    sections.forEach((section: Element) => this.sectionObserver!.observe(section));
  }
}
