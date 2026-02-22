import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { SessionService } from '../../../core/services/session.service';
import { ReportService, TemplateListDto } from '../../../core/services/report.service';
import { AudioRecorderComponent } from '../audio-recorder/audio-recorder.component';
import { InstrumentInputComponent } from '../instrument-input/instrument-input.component';

@Component({
  selector: 'app-session-input',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, AudioRecorderComponent, InstrumentInputComponent],
  template: `
    <div class="p-8">
      <div class="flex items-center gap-4 mb-6">
        <a [routerLink]="['/patients', patientId]" class="text-gray-400 hover:text-gray-600">
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
          </svg>
        </a>
        <h1 class="text-2xl font-bold text-gray-900">
          {{ isEditing() ? 'Editar sesión' : 'Nueva sesión' }}
        </h1>
      </div>

      @if (loadingSession()) {
        <div class="bg-white rounded-lg shadow p-6">
          <p class="text-gray-500 text-sm">Cargando datos de la sesión...</p>
        </div>
      } @else {
        <form [formGroup]="form" (ngSubmit)="onSubmit(false)" class="bg-white rounded-lg shadow p-6 space-y-6 max-w-3xl">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label class="block text-sm font-medium text-gray-700">
                Fecha de la sesión <span class="text-red-500">*</span>
              </label>
              <input type="date" formControlName="sessionDate"
                     class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                     [class.border-red-300]="form.get('sessionDate')?.invalid && form.get('sessionDate')?.touched">
              @if (form.get('sessionDate')?.invalid && form.get('sessionDate')?.touched) {
                <p class="mt-1 text-sm text-red-600">La fecha de la sesión es requerida.</p>
              }
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Duración (minutos)</label>
              <input type="number" formControlName="durationMinutes" min="1" max="480"
                     placeholder="Ej: 45"
                     class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm">
            </div>
          </div>

          <!-- Input mode selector -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Modo de ingreso</label>
            <div class="flex gap-2">
              <button type="button" (click)="inputMode.set('text')"
                      class="px-4 py-2 rounded-lg text-sm font-medium border transition-colors"
                      [class.bg-primary-600]="inputMode() === 'text'"
                      [class.text-white]="inputMode() === 'text'"
                      [class.border-primary-600]="inputMode() === 'text'"
                      [class.text-gray-700]="inputMode() !== 'text'"
                      [class.border-gray-300]="inputMode() !== 'text'"
                      [class.hover:bg-gray-50]="inputMode() !== 'text'">
                Texto
              </button>
              <button type="button" (click)="inputMode.set('audio')"
                      class="px-4 py-2 rounded-lg text-sm font-medium border transition-colors"
                      [class.bg-primary-600]="inputMode() === 'audio'"
                      [class.text-white]="inputMode() === 'audio'"
                      [class.border-primary-600]="inputMode() === 'audio'"
                      [class.text-gray-700]="inputMode() !== 'audio'"
                      [class.border-gray-300]="inputMode() !== 'audio'"
                      [class.hover:bg-gray-50]="inputMode() !== 'audio'">
                Audio
              </button>
            </div>
          </div>

          @if (inputMode() === 'audio') {
            @if (isEditing() && sessionId) {
              <app-audio-recorder
                [patientId]="patientId"
                [sessionId]="sessionId!"
                (transcribed)="onTranscribed($event)" />
            } @else {
              <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p class="text-sm text-yellow-800">
                  Para usar audio, primero guarde la sesión con la fecha. Luego podrá grabar o subir audio desde la edición.
                </p>
              </div>
            }
          }

          <div>
            <label class="block text-sm font-medium text-gray-700">Notas clínicas</label>
            <p class="mt-1 text-xs text-gray-500">
              {{ inputMode() === 'audio'
                ? 'La transcripción del audio aparecerá aquí. Puede editarla antes de guardar.'
                : 'Ingrese sus notas de la sesión. Pueden ser desestructuradas, abreviaturas, o en cualquier formato. El sistema las procesará automáticamente.' }}
            </p>
            <textarea formControlName="rawNotes" rows="12"
                      class="mt-2 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm font-mono"
                      placeholder="Ej: Pte llega puntual, buena disposición. Se trabaja AVD básicas - vestido de tren superior. Logra abotonado con asistencia mínima. Prensión palmar mejorada respecto sesión anterior. Se aplica ACIS: interacción social adecuada en contexto grupal..."></textarea>
          </div>

          <!-- Note quality indicator -->
          @if (form.value.rawNotes && form.value.templateId) {
            <div class="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div class="flex items-center gap-2 mb-2">
                <svg class="h-4 w-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                <span class="text-sm font-medium text-blue-800">Completitud de las notas</span>
                <span class="ml-auto text-xs font-medium px-2 py-0.5 rounded-full"
                      [class.bg-red-100]="noteQualityScore() < 30"
                      [class.text-red-700]="noteQualityScore() < 30"
                      [class.bg-amber-100]="noteQualityScore() >= 30 && noteQualityScore() < 60"
                      [class.text-amber-700]="noteQualityScore() >= 30 && noteQualityScore() < 60"
                      [class.bg-green-100]="noteQualityScore() >= 60"
                      [class.text-green-700]="noteQualityScore() >= 60">
                  {{ noteQualityScore() }}%
                </span>
              </div>
              <p class="text-xs text-blue-600 mb-3">Mientras más completas sean las notas, mejor será la calidad del informe generado.</p>
              <div class="space-y-1.5">
                @for (check of noteQualityChecks(); track check.label) {
                  <div class="flex items-center gap-2 text-xs">
                    @if (check.passed) {
                      <svg class="h-4 w-4 text-green-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                      </svg>
                    } @else {
                      <svg class="h-4 w-4 text-gray-300 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="10" stroke-width="2"/>
                      </svg>
                    }
                    <span [class.text-gray-700]="check.passed" [class.text-gray-400]="!check.passed">{{ check.label }}</span>
                  </div>
                }
              </div>
            </div>
          }

          <!-- Instrumentos de evaluación -->
          @if (isEditing() && sessionId) {
            <app-instrument-input [patientId]="patientId" [sessionId]="sessionId!" />
          }

          <!-- Plantilla para generación -->
          <div>
            <label class="block text-sm font-medium text-gray-700">Plantilla de informe</label>
            <p class="mt-1 text-xs text-gray-500">
              Seleccione la plantilla que se usará al generar el informe.
            </p>
            <select formControlName="templateId"
                    class="mt-2 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm">
              <option value="">Seleccionar plantilla</option>
              @for (t of templates(); track t.id) {
                <option [value]="t.id">{{ t.name }} ({{ t.reportType }})</option>
              }
            </select>
            @if (templates().length === 0 && !loadingSession()) {
              <p class="mt-1 text-xs text-amber-600">No hay plantillas disponibles. Cree una en la sección Plantillas.</p>
            }
          </div>

          @if (error()) {
            <div class="text-sm text-red-600 bg-red-50 p-3 rounded-md">{{ error() }}</div>
          }

          <div class="flex justify-end gap-3">
            <a [routerLink]="['/patients', patientId]"
               class="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
              Cancelar
            </a>
            <button type="submit" [disabled]="saving() || form.invalid"
                    class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors">
              {{ saving() ? 'Guardando...' : 'Guardar' }}
            </button>
            <button type="button" (click)="onSubmit(true)" [disabled]="saving() || form.invalid || !form.value.templateId"
                    class="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
                    [title]="!form.value.templateId ? 'Seleccione una plantilla primero' : ''">
              {{ saving() ? 'Guardando...' : 'Guardar y construir informe' }}
            </button>
          </div>
        </form>
      }
    </div>
  `,
})
export class SessionInputComponent implements OnInit {
  form!: FormGroup;
  isEditing = signal(false);
  saving = signal(false);
  loadingSession = signal(false);
  error = signal<string | null>(null);
  inputMode = signal<'text' | 'audio'>('text');
  templates = signal<TemplateListDto[]>([]);
  rawNotesValue = signal('');

  patientId = '';
  sessionId: string | null = null;

  constructor(
    private fb: FormBuilder,
    private sessionService: SessionService,
    private reportService: ReportService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      sessionDate: ['', Validators.required],
      durationMinutes: [null],
      rawNotes: [''],
      templateId: [''],
    });

    this.form.get('rawNotes')!.valueChanges.subscribe(v => this.rawNotesValue.set(v || ''));

    this.patientId = this.route.snapshot.paramMap.get('patientId') || '';
    this.sessionId = this.route.snapshot.paramMap.get('sessionId') || null;

    // Cargar plantillas disponibles
    this.reportService.getTemplates().subscribe({
      next: (res) => {
        const allTemplates = res.data || [];
        this.templates.set(allTemplates);
        if (allTemplates.length === 1) {
          this.form.patchValue({ templateId: allTemplates[0].id });
        }
      },
    });

    if (this.sessionId) {
      this.isEditing.set(true);
      this.loadingSession.set(true);
      this.sessionService.getSession(this.patientId, this.sessionId).subscribe({
        next: (res) => {
          const s = res.data;
          this.form.patchValue({
            sessionDate: s.sessionDate ? s.sessionDate.substring(0, 10) : '',
            durationMinutes: s.durationMinutes,
            rawNotes: s.rawNotes || '',
          });
          if (s.inputMode === 'audio') {
            this.inputMode.set('audio');
          }
          this.loadingSession.set(false);
        },
        error: () => {
          this.error.set('Error al cargar la sesión.');
          this.loadingSession.set(false);
        },
      });
    }
  }

  noteQualityChecks = computed(() => {
    const notes = this.rawNotesValue().toLowerCase();
    const checks = [
      {
        label: 'Objetivos terapéuticos trabajados',
        passed: /objetivo|meta|trabaj[aóo]\s+(en|sobre|con)|se\s+abord/i.test(notes),
      },
      {
        label: 'Materiales o actividades utilizadas',
        passed: /material|actividad|ejercicio|tarea|juego|uso\s+de|con\s+(pelota|masa|pinza|cono|aro|bloque)/i.test(notes),
      },
      {
        label: 'Resultados observables o mediciones',
        passed: /result|logr[aóo]|consig|puntaje|score|tiempo|repeticion|%|porcentaje|mejoró|mejor[ií]a|avance/i.test(notes),
      },
      {
        label: 'Conducta y cooperación del paciente',
        passed: /coopera|dispos|atenci[oó]n|motivaci[oó]n|resist|rechaz|colabor|participaci[oó]n|conducta|comportamiento|irritab|ansied|tranquil/i.test(notes),
      },
      {
        label: 'Observaciones clínicas relevantes',
        passed: /observ|tono|fuerza|rango|amplitud|coordinaci[oó]n|equilibrio|sensibi|dolor|fatiga|prension|prensi[oó]n|marcha|postura/i.test(notes),
      },
      {
        label: 'Indicaciones o plan para próxima sesión',
        passed: /indica|recomend|pr[oó]xima|siguiente|plan|continuar|derivar|citar|controlar|seguimiento/i.test(notes),
      },
    ];
    return checks;
  });

  noteQualityScore = computed(() => {
    const checks = this.noteQualityChecks();
    const passed = checks.filter((c) => c.passed).length;
    return Math.round((passed / checks.length) * 100);
  });

  onTranscribed(text: string): void {
    const current = this.form.value.rawNotes || '';
    this.form.patchValue({
      rawNotes: current ? `${current}\n\n--- Transcripción ---\n${text}` : text,
    });
  }

  onSubmit(generateReport: boolean): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (generateReport && !this.form.value.templateId) {
      this.error.set('Seleccione una plantilla para generar el informe.');
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    const data = {
      sessionDate: this.form.value.sessionDate,
      durationMinutes: this.form.value.durationMinutes || null,
      inputMode: this.inputMode(),
      rawNotes: this.form.value.rawNotes || '',
    };

    const request = this.isEditing()
      ? this.sessionService.updateSession(this.patientId, this.sessionId!, data)
      : this.sessionService.createSession(this.patientId, data);

    request.subscribe({
      next: (res) => {
        if (generateReport) {
          // Crear el reporte y luego navegar a generación
          const selectedTemplate = this.templates().find(t => t.id === this.form.value.templateId);
          this.reportService.createReport({
            patientId: this.patientId,
            sessionId: res.data.id,
            templateId: this.form.value.templateId,
            reportType: selectedTemplate?.reportType || 'session',
          }).subscribe({
            next: (reportRes) => {
              this.router.navigate(['/reports', 'builder', reportRes.data.id]);
            },
            error: (err) => {
              this.saving.set(false);
              this.error.set(err.error?.error || 'Sesión guardada, pero error al crear el informe.');
            },
          });
        } else {
          this.router.navigate(['/patients', this.patientId]);
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err.error?.error || 'Error al guardar la sesión.');
      },
    });
  }
}
