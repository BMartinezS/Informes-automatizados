import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PatientService } from '../../../core/services/patient.service';

@Component({
  selector: 'app-patient-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="p-8">
      <div class="flex items-center gap-4 mb-6">
        <a routerLink="/patients" class="text-gray-400 hover:text-gray-600">
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
          </svg>
        </a>
        <h1 class="text-2xl font-bold text-gray-900">{{ isEditing() ? 'Editar paciente' : 'Nuevo paciente' }}</h1>
      </div>

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="bg-white rounded-lg shadow p-6 space-y-6 max-w-2xl">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label class="block text-sm font-medium text-gray-700">Nombre completo</label>
            <input type="text" formControlName="name"
                   class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700">RUT</label>
            <input type="text" formControlName="rut" placeholder="12.345.678-9"
                   class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700">Iniciales</label>
            <input type="text" formControlName="initials" placeholder="D.F.A.R."
                   class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700">Fecha de nacimiento</label>
            <input type="date" formControlName="birthDate"
                   class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700">Diagnóstico principal</label>
            <input type="text" formControlName="diagnosisPrimary"
                   class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700">Diagnóstico secundario</label>
            <input type="text" formControlName="diagnosisSecondary"
                   class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700">Fuente de derivación</label>
            <input type="text" formControlName="referralSource"
                   class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700">Fecha de ingreso</label>
            <input type="date" formControlName="intakeDate"
                   class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm">
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700">Notas de contexto</label>
          <textarea formControlName="contextNotes" rows="4"
                    class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                    placeholder="Antecedentes relevantes, contexto familiar, etc."></textarea>
        </div>

        @if (error()) {
          <div class="text-sm text-red-600 bg-red-50 p-3 rounded-md">{{ error() }}</div>
        }

        <div class="flex justify-end gap-3">
          <a routerLink="/patients"
             class="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
            Cancelar
          </a>
          <button type="submit" [disabled]="saving()"
                  class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50">
            {{ saving() ? 'Guardando...' : (isEditing() ? 'Actualizar' : 'Crear paciente') }}
          </button>
        </div>
      </form>
    </div>
  `,
})
export class PatientFormComponent implements OnInit {
  form!: FormGroup;
  isEditing = signal(false);
  saving = signal(false);
  error = signal<string | null>(null);
  private patientId: string | null = null;

  constructor(
    private fb: FormBuilder,
    private patientService: PatientService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      name: [''],
      rut: [''],
      initials: [''],
      birthDate: [''],
      diagnosisPrimary: [''],
      diagnosisSecondary: [''],
      referralSource: [''],
      intakeDate: [''],
      contextNotes: [''],
    });

    this.patientId = this.route.snapshot.paramMap.get('id');
    if (this.patientId) {
      this.isEditing.set(true);
      this.patientService.getPatient(this.patientId).subscribe({
        next: (res) => {
          const p = res.data;
          this.form.patchValue({
            name: p.name || '',
            rut: p.rut || '',
            initials: p.initials || '',
            birthDate: p.birthDate ? p.birthDate.substring(0, 10) : '',
            diagnosisPrimary: p.diagnosisPrimary || '',
            diagnosisSecondary: p.diagnosisSecondary || '',
            referralSource: p.referralSource || '',
            intakeDate: p.intakeDate ? p.intakeDate.substring(0, 10) : '',
            contextNotes: p.contextNotes || '',
          });
        },
      });
    }
  }

  onSubmit(): void {
    this.saving.set(true);
    this.error.set(null);

    const raw = this.form.value;
    const data = {
      ...raw,
      birthDate: raw.birthDate || null,
      intakeDate: raw.intakeDate || null,
      name: raw.name || null,
      rut: raw.rut || null,
    };

    const request = this.isEditing()
      ? this.patientService.updatePatient(this.patientId!, data)
      : this.patientService.createPatient(data);

    request.subscribe({
      next: (res) => {
        this.router.navigate(['/patients', res.data.id]);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err.error?.error || 'Error al guardar');
      },
    });
  }
}
