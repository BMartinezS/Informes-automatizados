import { Component, signal, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';

interface OnboardingStep {
  title: string;
  description: string;
}

@Component({
  selector: 'app-onboarding-wizard',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div class="max-w-lg w-full">
        <!-- Progress bar -->
        <div class="mb-8">
          <div class="flex justify-between mb-2">
            @for (step of steps; track step.title; let i = $index) {
              <div class="flex items-center">
                <div class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium"
                     [class.bg-primary-600]="i <= currentStep()"
                     [class.text-white]="i <= currentStep()"
                     [class.bg-gray-200]="i > currentStep()"
                     [class.text-gray-500]="i > currentStep()">
                  @if (i < currentStep()) {
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                    </svg>
                  } @else {
                    {{ i + 1 }}
                  }
                </div>
              </div>
            }
          </div>
          <div class="w-full bg-gray-200 rounded-full h-1.5">
            <div class="bg-primary-600 h-1.5 rounded-full transition-all duration-300"
                 [style.width.%]="((currentStep() + 1) / steps.length) * 100"></div>
          </div>
        </div>

        <!-- Step content -->
        <div class="bg-white rounded-xl shadow-lg p-8">
          @switch (currentStep()) {
            @case (0) {
              <div class="text-center">
                <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary-100 mb-4">
                  <svg class="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"/>
                  </svg>
                </div>
                <h2 class="text-xl font-bold text-gray-900 mb-2">Bienvenido a ReportAI</h2>
                <p class="text-gray-600 mb-6">
                  Tu asistente para la generación de informes clínicos profesionales.
                  Te guiaremos paso a paso para configurar tu cuenta.
                </p>
              </div>
            }
            @case (1) {
              <h2 class="text-xl font-bold text-gray-900 mb-4">Tu perfil profesional</h2>
              <p class="text-sm text-gray-600 mb-6">Verifica que tus datos sean correctos. Podrás modificarlos después.</p>
              <div class="space-y-4">
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Nombre completo</label>
                  <input type="text" [(ngModel)]="profileName"
                         class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-primary-500 focus:border-primary-500" />
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Especialidad</label>
                  <select [(ngModel)]="profileSpecialty"
                          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-primary-500 focus:border-primary-500">
                    <option value="neuropsicologia">Neuropsicología</option>
                    <option value="terapia_ocupacional">Terapia Ocupacional</option>
                    <option value="fonoaudiologia">Fonoaudiología</option>
                    <option value="psicologia">Psicología</option>
                    <option value="kinesiologia">Kinesiología</option>
                  </select>
                </div>
              </div>
            }
            @case (2) {
              <h2 class="text-xl font-bold text-gray-900 mb-4">Conoce las funcionalidades</h2>
              <div class="space-y-4">
                <div class="flex gap-3 p-3 rounded-lg bg-blue-50">
                  <div class="flex-shrink-0 w-8 h-8 rounded-full bg-blue-200 flex items-center justify-center text-blue-700 font-medium text-sm">1</div>
                  <div>
                    <p class="text-sm font-medium text-gray-900">Ingresa notas de sesión</p>
                    <p class="text-xs text-gray-600">Texto libre, audio dictado o formularios estructurados</p>
                  </div>
                </div>
                <div class="flex gap-3 p-3 rounded-lg bg-green-50">
                  <div class="flex-shrink-0 w-8 h-8 rounded-full bg-green-200 flex items-center justify-center text-green-700 font-medium text-sm">2</div>
                  <div>
                    <p class="text-sm font-medium text-gray-900">Genera informes con IA</p>
                    <p class="text-xs text-gray-600">Pipeline de 7 pasos que genera borradores profesionales</p>
                  </div>
                </div>
                <div class="flex gap-3 p-3 rounded-lg bg-purple-50">
                  <div class="flex-shrink-0 w-8 h-8 rounded-full bg-purple-200 flex items-center justify-center text-purple-700 font-medium text-sm">3</div>
                  <div>
                    <p class="text-sm font-medium text-gray-900">Revisa y exporta</p>
                    <p class="text-xs text-gray-600">Edita secciones, confirma y exporta Word/PDF</p>
                  </div>
                </div>
              </div>
            }
            @case (3) {
              <div class="text-center">
                <h2 class="text-xl font-bold text-gray-900 mb-4">Prueba con datos de ejemplo</h2>
                <p class="text-gray-600 mb-6">
                  Hemos creado un paciente de ejemplo para que puedas probar
                  el flujo completo de generación de informes.
                </p>
                <button (click)="createDemoData()" [disabled]="creatingDemo()"
                        class="px-6 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50">
                  {{ creatingDemo() ? 'Creando datos...' : 'Crear datos de ejemplo' }}
                </button>
                @if (demoCreated()) {
                  <p class="text-sm text-green-600 mt-3">Datos de ejemplo creados exitosamente</p>
                }
              </div>
            }
            @case (4) {
              <div class="text-center">
                <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
                  <svg class="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                  </svg>
                </div>
                <h2 class="text-xl font-bold text-gray-900 mb-2">Todo listo</h2>
                <p class="text-gray-600 mb-6">
                  Tu cuenta está configurada. Puedes comenzar a usar ReportAI.
                </p>
              </div>
            }
          }

          <!-- Navigation -->
          <div class="flex justify-between mt-8">
            @if (currentStep() > 0) {
              <button (click)="prev()"
                      class="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50">
                Anterior
              </button>
            } @else {
              <div></div>
            }

            @if (currentStep() < steps.length - 1) {
              <button (click)="next()"
                      class="px-6 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700">
                Siguiente
              </button>
            } @else {
              <button (click)="finish()"
                      class="px-6 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700">
                Ir al dashboard
              </button>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class OnboardingWizardComponent implements OnInit {
  currentStep = signal(0);
  creatingDemo = signal(false);
  demoCreated = signal(false);
  profileName = '';
  profileSpecialty = 'neuropsicologia';

  steps: OnboardingStep[] = [
    { title: 'Bienvenida', description: 'Introducción a ReportAI' },
    { title: 'Perfil', description: 'Configura tu perfil profesional' },
    { title: 'Tour', description: 'Conoce las funcionalidades' },
    { title: 'Prueba', description: 'Genera un informe de ejemplo' },
    { title: 'Listo', description: 'Comienza a usar ReportAI' },
  ];

  constructor(private router: Router, private authService: AuthService) {}

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (user?.name) {
      this.profileName = user.name;
    }
  }

  next(): void {
    if (this.currentStep() < this.steps.length - 1) {
      this.currentStep.update((s) => s + 1);
    }
  }

  prev(): void {
    if (this.currentStep() > 0) {
      this.currentStep.update((s) => s - 1);
    }
  }

  createDemoData(): void {
    this.creatingDemo.set(true);
    // Simulate demo data creation
    setTimeout(() => {
      this.creatingDemo.set(false);
      this.demoCreated.set(true);
    }, 1500);
  }

  finish(): void {
    localStorage.setItem('onboarding_completed', 'true');
    this.router.navigate(['/dashboard']);
  }
}
