import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TemplateService, TemplateSection } from '../../../core/services/template.service';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s_]/g, '')
    .trim()
    .replace(/\s+/g, '_');
}

@Component({
  selector: 'app-template-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="p-8">
      <div class="flex items-center gap-4 mb-6">
        <a routerLink="/templates" class="text-gray-400 hover:text-gray-600">
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
          </svg>
        </a>
        <h1 class="text-2xl font-bold text-gray-900">{{ isEditing() ? 'Editar plantilla' : 'Nueva plantilla' }}</h1>
      </div>

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-6 max-w-3xl">
        <!-- Datos generales -->
        <div class="bg-white rounded-lg shadow p-6 space-y-4">
          <h2 class="text-lg font-semibold text-gray-900">Datos generales</h2>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700">Nombre</label>
              <input type="text" formControlName="name"
                     class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                     placeholder="Ej: Informe de sesion TO">
              @if (generatedKey()) {
                <p class="mt-1 text-xs text-gray-400">Key: {{ generatedKey() }}</p>
              }
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Tipo de informe</label>
              <select formControlName="reportType"
                      class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm">
                <option value="">Seleccionar tipo</option>
                <option value="session">Sesion</option>
                <option value="evaluation">Evaluacion</option>
                <option value="progress">Progreso</option>
                <option value="discharge">Alta</option>
                <option value="custom">Personalizado</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700">Descripcion</label>
            <textarea formControlName="description" rows="2"
                      class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                      placeholder="Breve descripcion del proposito de esta plantilla..."></textarea>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700">Especialidades (separadas por coma)</label>
            <input type="text" formControlName="specialtyTagsInput"
                   class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                   placeholder="terapia_ocupacional, neurologia">
          </div>
        </div>

        <!-- Editor de secciones -->
        <div class="bg-white rounded-lg shadow p-6 space-y-4">
          <div class="flex justify-between items-center">
            <h2 class="text-lg font-semibold text-gray-900">Secciones</h2>
            <button type="button" (click)="addSection()"
                    class="px-3 py-1.5 bg-primary-600 text-white rounded-md text-sm font-medium hover:bg-primary-700">
              Agregar seccion
            </button>
          </div>

          @if (sections.length === 0) {
            <p class="text-gray-500 text-sm">No hay secciones. Agrega al menos una seccion para la plantilla.</p>
          }

          @for (section of sections.controls; track $index; let i = $index) {
            <div class="border border-gray-200 rounded-lg p-4 space-y-3" [formGroupName]="'section_' + i">
              <div class="flex justify-between items-start">
                <span class="text-sm font-medium text-gray-500">Seccion {{ i + 1 }}</span>
                <div class="flex gap-1">
                  @if (i > 0) {
                    <button type="button" (click)="moveSection(i, -1)" title="Mover arriba"
                            class="p-1 text-gray-400 hover:text-gray-600">
                      <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7"/>
                      </svg>
                    </button>
                  }
                  @if (i < sections.length - 1) {
                    <button type="button" (click)="moveSection(i, 1)" title="Mover abajo"
                            class="p-1 text-gray-400 hover:text-gray-600">
                      <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
                      </svg>
                    </button>
                  }
                  <button type="button" (click)="removeSection(i)" title="Eliminar seccion"
                          class="p-1 text-red-400 hover:text-red-600">
                    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                    </svg>
                  </button>
                </div>
              </div>

              <div>
                <label class="block text-xs font-medium text-gray-600">Titulo</label>
                <input type="text" [formControlName]="'title'"
                       class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-1.5 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-sm"
                       placeholder="Datos del paciente">
              </div>

              <div>
                <label class="block text-xs font-medium text-gray-600">Descripcion</label>
                <input type="text" [formControlName]="'description'"
                       class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-1.5 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-sm"
                       placeholder="Breve descripcion de lo que se espera en esta seccion">
              </div>

              <div class="flex flex-wrap gap-4">
                <label class="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" [formControlName]="'required'"
                         class="rounded border-gray-300 text-primary-600 focus:ring-primary-500">
                  Requerida
                </label>
                <label class="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" [formControlName]="'ai_generated'"
                         class="rounded border-gray-300 text-primary-600 focus:ring-primary-500">
                  Generada por IA
                </label>
              </div>
            </div>
          }
        </div>

        @if (error()) {
          <div class="text-sm text-red-600 bg-red-50 p-3 rounded-md">{{ error() }}</div>
        }

        <div class="flex justify-end gap-3">
          <a routerLink="/templates"
             class="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
            Cancelar
          </a>
          <button type="submit" [disabled]="saving()"
                  class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50">
            {{ saving() ? 'Guardando...' : (isEditing() ? 'Actualizar' : 'Crear plantilla') }}
          </button>
        </div>
      </form>
    </div>
  `,
})
export class TemplateFormComponent implements OnInit {
  form!: FormGroup;
  isEditing = signal(false);
  saving = signal(false);
  error = signal<string | null>(null);
  generatedKey = signal<string>('');
  sections: { controls: FormGroup[]; length: number } = { controls: [], length: 0 };

  private templateId: string | null = null;
  private sectionGroups: FormGroup[] = [];

  constructor(
    private fb: FormBuilder,
    private templateService: TemplateService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      name: ['', Validators.required],
      reportType: ['', Validators.required],
      description: [''],
      specialtyTagsInput: [''],
    });

    // Auto-generate key from name
    this.form.get('name')?.valueChanges.subscribe((name: string) => {
      this.generatedKey.set(slugify(name || ''));
    });

    this.templateId = this.route.snapshot.paramMap.get('id');
    if (this.templateId) {
      this.isEditing.set(true);
      this.templateService.getTemplate(this.templateId).subscribe({
        next: (res) => {
          const t = res.data;
          this.form.patchValue({
            name: t.name,
            reportType: t.reportType,
            description: t.description || '',
            specialtyTagsInput: t.specialtyTags.join(', '),
          });

          if (t.sections?.sections) {
            this.sectionGroups = [];
            for (const s of t.sections.sections) {
              this.sectionGroups.push(this.createSectionGroup(s));
            }
            this.syncSections();
          }
        },
      });
    }
  }

  addSection(): void {
    this.sectionGroups.push(
      this.createSectionGroup({
        key: '',
        title: '',
        description: null,
        required: true,
        ai_generated: false,
        requires_confirmation: false,
        prompt_hint: null,
      })
    );
    this.syncSections();
  }

  removeSection(index: number): void {
    this.sectionGroups.splice(index, 1);
    this.syncSections();
  }

  moveSection(index: number, direction: number): void {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= this.sectionGroups.length) return;
    const temp = this.sectionGroups[index];
    this.sectionGroups[index] = this.sectionGroups[newIndex];
    this.sectionGroups[newIndex] = temp;
    this.syncSections();
  }

  onSubmit(): void {
    this.saving.set(true);
    this.error.set(null);

    const raw = this.form.value;
    const specialtyTags = (raw.specialtyTagsInput as string)
      .split(',')
      .map((t: string) => t.trim())
      .filter((t: string) => t.length > 0);

    const sections = this.sectionGroups.map((g) => {
      const isAi = g.value.ai_generated;
      return {
        key: g.value.key || slugify(g.value.title),
        title: g.value.title,
        description: g.value.description || null,
        required: g.value.required,
        ai_generated: isAi,
        requires_confirmation: isAi, // auto-set when AI is on
        prompt_hint: g.value.prompt_hint || null,
      };
    });

    if (this.isEditing()) {
      this.templateService
        .updateTemplate(this.templateId!, {
          name: raw.name,
          reportType: raw.reportType,
          description: raw.description || undefined,
          specialtyTags,
          sections: { sections },
        })
        .subscribe({
          next: (res) => this.router.navigate(['/templates', res.data.id]),
          error: (err) => {
            this.saving.set(false);
            this.error.set(err.error?.error || 'Error al guardar');
          },
        });
    } else {
      this.templateService
        .createTemplate({
          name: raw.name,
          reportType: raw.reportType,
          description: raw.description || undefined,
          specialtyTags,
          sections: { sections },
        })
        .subscribe({
          next: (res) => this.router.navigate(['/templates', res.data.id]),
          error: (err) => {
            this.saving.set(false);
            this.error.set(err.error?.error || 'Error al guardar');
          },
        });
    }
  }

  private createSectionGroup(section: TemplateSection): FormGroup {
    return this.fb.group({
      key: [section.key],
      title: [section.title, Validators.required],
      description: [section.description || ''],
      required: [section.required],
      ai_generated: [section.ai_generated],
      requires_confirmation: [section.requires_confirmation],
      prompt_hint: [section.prompt_hint || ''],
    });
  }

  private syncSections(): void {
    // Remove old section controls
    for (const key of Object.keys(this.form.controls)) {
      if (key.startsWith('section_')) {
        this.form.removeControl(key);
      }
    }

    // Add new section controls
    for (let i = 0; i < this.sectionGroups.length; i++) {
      this.form.addControl(`section_${i}`, this.sectionGroups[i]);
    }

    this.sections = {
      controls: this.sectionGroups,
      length: this.sectionGroups.length,
    };
  }
}
