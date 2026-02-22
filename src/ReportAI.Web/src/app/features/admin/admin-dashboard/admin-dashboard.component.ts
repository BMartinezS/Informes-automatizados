import { Component, signal, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AdminService, AdminStats, ProfessionalInfo } from '../../../core/services/admin.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="p-8">
      <h1 class="text-2xl font-bold text-gray-900 mb-6">Administración</h1>

      <!-- Stats -->
      @if (stats()) {
        <div class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <div class="bg-white rounded-lg shadow p-4">
            <h3 class="text-xs font-medium text-gray-500 uppercase">Pacientes</h3>
            <p class="text-2xl font-bold text-gray-900 mt-1">{{ stats()!.totalPatients }}</p>
            <p class="text-xs text-green-600">{{ stats()!.activePatients }} activos</p>
          </div>
          <div class="bg-white rounded-lg shadow p-4">
            <h3 class="text-xs font-medium text-gray-500 uppercase">Informes</h3>
            <p class="text-2xl font-bold text-gray-900 mt-1">{{ stats()!.totalReports }}</p>
            <p class="text-xs text-blue-600">{{ stats()!.reportsThisMonth }} este mes</p>
          </div>
          <div class="bg-white rounded-lg shadow p-4">
            <h3 class="text-xs font-medium text-gray-500 uppercase">Profesionales</h3>
            <p class="text-2xl font-bold text-gray-900 mt-1">{{ stats()!.totalProfessionals }}</p>
          </div>
          <div class="bg-white rounded-lg shadow p-4">
            <h3 class="text-xs font-medium text-gray-500 uppercase">Sesiones</h3>
            <p class="text-2xl font-bold text-gray-900 mt-1">{{ stats()!.totalSessions }}</p>
          </div>
        </div>
      }

      <!-- Professionals Table -->
      <div class="bg-white rounded-lg shadow">
        <div class="px-6 py-4 border-b">
          <h2 class="text-lg font-semibold text-gray-900">Profesionales</h2>
        </div>
        @if (loadingProfessionals()) {
          <div class="p-6 text-center text-gray-500 text-sm">
            <svg class="animate-spin h-5 w-5 mx-auto mb-2 text-primary-600" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
            </svg>
            Cargando profesionales...
          </div>
        } @else if (errorProfessionals()) {
          <div class="p-6 text-center">
            <p class="text-sm text-gray-500 mb-2">No se pudieron cargar los profesionales.</p>
            <button (click)="loadProfessionals()" class="text-sm text-primary-600 hover:text-primary-700 font-medium">Reintentar</button>
          </div>
        } @else if (professionals().length === 0) {
          <div class="p-6 text-center text-gray-500 text-sm">No hay profesionales registrados.</div>
        } @else {
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Especialidad</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rol</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Pacientes</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Informes</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Registro</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              @for (prof of professionals(); track prof.id) {
                <tr class="hover:bg-gray-50">
                  <td class="px-6 py-4 text-sm font-medium text-gray-900">{{ prof.name }}</td>
                  <td class="px-6 py-4 text-sm text-gray-500">{{ prof.email }}</td>
                  <td class="px-6 py-4 text-sm text-gray-500">{{ prof.specialty }}</td>
                  <td class="px-6 py-4 text-sm">
                    <span class="inline-flex px-2 py-0.5 rounded-full text-xs font-medium"
                          [class.bg-purple-100]="prof.role === 'admin'"
                          [class.text-purple-800]="prof.role === 'admin'"
                          [class.bg-gray-100]="prof.role !== 'admin'"
                          [class.text-gray-800]="prof.role !== 'admin'">
                      {{ prof.role }}
                    </span>
                  </td>
                  <td class="px-6 py-4 text-sm text-gray-500">{{ prof.patientsCount }}</td>
                  <td class="px-6 py-4 text-sm text-gray-500">{{ prof.reportsCount }}</td>
                  <td class="px-6 py-4 text-sm text-gray-500">{{ prof.createdAt | date:'dd/MM/yyyy' }}</td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
})
export class AdminDashboardComponent implements OnInit {
  stats = signal<AdminStats | null>(null);
  professionals = signal<ProfessionalInfo[]>([]);
  loadingProfessionals = signal(true);
  errorProfessionals = signal(false);

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.adminService.getStats().subscribe({
      next: (res) => this.stats.set(res.data),
      error: () => {},
    });
    this.loadProfessionals();
  }

  loadProfessionals(): void {
    this.loadingProfessionals.set(true);
    this.errorProfessionals.set(false);
    this.adminService.getProfessionals().subscribe({
      next: (res) => {
        this.professionals.set(res.data);
        this.loadingProfessionals.set(false);
      },
      error: () => {
        this.loadingProfessionals.set(false);
        this.errorProfessionals.set(true);
      },
    });
  }
}
