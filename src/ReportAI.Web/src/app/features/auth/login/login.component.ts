import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4">
      <div class="max-w-md w-full space-y-8">
        <div class="text-center">
          <div class="mx-auto w-12 h-12 bg-primary-600 rounded-xl flex items-center justify-center mb-4">
            <svg class="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
          </div>
          <h1 class="text-3xl font-bold text-gray-900">ReportAI</h1>
          <p class="mt-2 text-sm text-gray-600">Ingresa a tu cuenta</p>
        </div>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="bg-white shadow-lg rounded-lg p-8 space-y-6">
          <div>
            <label for="tenantId" class="block text-sm font-medium text-gray-700">Organización</label>
            <select id="tenantId" formControlName="tenantId"
                    class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm">
              <option value="a0000000-0000-0000-0000-000000000001">NeuroIni Demo</option>
            </select>
          </div>

          <div>
            <label for="email" class="block text-sm font-medium text-gray-700">Correo electrónico</label>
            <input id="email" type="email" formControlName="email"
                   class="mt-1 block w-full rounded-md border px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                   [class.border-red-300]="submitted() && form.get('email')?.invalid"
                   [class.border-gray-300]="!submitted() || !form.get('email')?.invalid"
                   placeholder="correo@ejemplo.cl">
            @if (submitted() && form.get('email')?.hasError('required')) {
              <p class="mt-1 text-sm text-red-600">El correo es obligatorio.</p>
            } @else if (submitted() && form.get('email')?.hasError('email')) {
              <p class="mt-1 text-sm text-red-600">Ingresa un correo electrónico válido.</p>
            }
          </div>

          <div>
            <label for="password" class="block text-sm font-medium text-gray-700">Contraseña</label>
            <div class="relative mt-1">
              <input id="password" [type]="showPassword() ? 'text' : 'password'" formControlName="password"
                     class="block w-full rounded-md border px-3 py-2 pr-10 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                     [class.border-red-300]="submitted() && form.get('password')?.invalid"
                     [class.border-gray-300]="!submitted() || !form.get('password')?.invalid"
                     placeholder="••••••••">
              <button type="button" (click)="showPassword.set(!showPassword())"
                      class="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600">
                @if (showPassword()) {
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21"/>
                  </svg>
                } @else {
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                  </svg>
                }
              </button>
            </div>
            @if (submitted() && form.get('password')?.hasError('required')) {
              <p class="mt-1 text-sm text-red-600">La contraseña es obligatoria.</p>
            } @else if (submitted() && form.get('password')?.hasError('minlength')) {
              <p class="mt-1 text-sm text-red-600">La contraseña debe tener al menos 6 caracteres.</p>
            }
          </div>

          @if (error()) {
            <div class="text-sm text-red-600 bg-red-50 p-3 rounded-md">{{ error() }}</div>
          }

          <button type="submit" [disabled]="loading()"
                  class="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 transition-colors">
            {{ loading() ? 'Ingresando...' : 'Ingresar' }}
          </button>

          <p class="text-center text-sm text-gray-600">
            ¿No tienes cuenta? <a routerLink="/auth/register" class="text-primary-600 hover:text-primary-500 font-medium">Regístrate</a>
          </p>
        </form>
      </div>
    </div>
  `,
})
export class LoginComponent {
  form: FormGroup;
  loading = signal(false);
  error = signal<string | null>(null);
  submitted = signal(false);
  showPassword = signal(false);

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.form = this.fb.group({
      tenantId: ['a0000000-0000-0000-0000-000000000001', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  onSubmit(): void {
    this.submitted.set(true);
    if (this.form.invalid) return;

    this.loading.set(true);
    this.error.set(null);

    this.authService
      .login(this.form.value as any)
      .subscribe({
        next: () => {
          this.router.navigate(['/dashboard']);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(err.error?.error || 'Error al iniciar sesión. Verifica tus credenciales.');
        },
      });
  }
}
