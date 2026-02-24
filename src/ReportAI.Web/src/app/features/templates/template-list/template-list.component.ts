import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TemplateService, TemplateListDto } from '../../../core/services/template.service';

const REPORT_TYPE_LABELS: Record<string, string> = {
  session: 'Sesion',
  evaluation: 'Evaluacion',
  progress: 'Progreso',
  discharge: 'Alta',
  custom: 'Personalizado',
};

@Component({
  selector: 'app-template-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="p-8">
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-2xl font-bold text-gray-900">Plantillas de informe</h1>
        <div class="flex gap-3">
          <a routerLink="gallery"
             class="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            Galeria de tipos
          </a>
          <a routerLink="new"
             class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors">
            Nueva plantilla
          </a>
        </div>
      </div>

      <!-- Filters -->
      <div class="flex gap-4 mb-6">
        <select (change)="onTypeFilter($event)"
                class="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-primary-500 focus:border-primary-500">
          <option value="">Todos los tipos</option>
          <option value="session">Sesion</option>
          <option value="evaluation">Evaluacion</option>
          <option value="progress">Progreso</option>
          <option value="discharge">Alta</option>
          <option value="custom">Personalizado</option>
        </select>
      </div>

      <!-- Table -->
      <div class="bg-white rounded-lg shadow overflow-hidden">
        @if (loading()) {
          <div class="p-12 text-center">
            <p class="text-gray-500 text-sm">Cargando plantillas...</p>
          </div>
        } @else if (templates().length === 0) {
          <div class="p-12 text-center">
            <svg class="mx-auto h-12 w-12 text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"/>
            </svg>
            <p class="text-gray-500 text-sm font-medium">No hay plantillas configuradas</p>
            <p class="text-sm text-gray-400 mt-1 mb-3">Las plantillas definen la estructura de los informes generados.</p>
            <a routerLink="new" class="inline-flex items-center px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors">
              Crear primera plantilla
            </a>
          </div>
        } @else {
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Especialidades</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Version</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                <th class="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              @for (template of templates(); track template.id) {
                <tr class="hover:bg-gray-50">
                  <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center gap-2">
                      <span class="text-sm font-medium text-gray-900">{{ template.name }}</span>
                      @if (template.isSystemTemplate) {
                        <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                          Sistema
                        </span>
                      }
                    </div>
                    @if (template.description) {
                      <p class="text-xs text-gray-500 mt-0.5">{{ template.description }}</p>
                    }
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{{ getTypeLabel(template.reportType) }}</td>
                  <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex flex-wrap gap-1">
                      @for (tag of template.specialtyTags; track tag) {
                        <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                          {{ tag }}
                        </span>
                      }
                    </div>
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">v{{ template.version }}</td>
                  <td class="px-6 py-4 whitespace-nowrap">
                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                          [class.bg-green-100]="template.active"
                          [class.text-green-800]="template.active"
                          [class.bg-gray-100]="!template.active"
                          [class.text-gray-800]="!template.active">
                      {{ template.active ? 'Activa' : 'Inactiva' }}
                    </span>
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div class="flex justify-end gap-3">
                      <a [routerLink]="[template.id]" class="text-primary-600 hover:text-primary-900">Ver</a>
                      @if (template.isSystemTemplate) {
                        <button (click)="onCustomize(template)" class="text-purple-600 hover:text-purple-900">Personalizar</button>
                      } @else {
                        <a [routerLink]="[template.id, 'edit']" class="text-primary-600 hover:text-primary-900">Editar</a>
                        @if (template.parentTemplateId) {
                          <button (click)="onReset(template)" class="text-amber-600 hover:text-amber-900">Restaurar</button>
                        }
                      }
                      <button (click)="onDuplicate(template)" class="text-primary-600 hover:text-primary-900">Duplicar</button>
                      @if (!template.isSystemTemplate) {
                        <button (click)="onToggleActive(template)"
                                [class.text-red-600]="template.active"
                                [class.hover:text-red-900]="template.active"
                                [class.text-green-600]="!template.active"
                                [class.hover:text-green-900]="!template.active">
                          {{ template.active ? 'Desactivar' : 'Activar' }}
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
})
export class TemplateListComponent implements OnInit {
  templates = signal<TemplateListDto[]>([]);
  loading = signal(true);

  private typeFilter = '';

  constructor(private templateService: TemplateService) {}

  ngOnInit(): void {
    this.loadTemplates();
  }

  getTypeLabel(reportType: string): string {
    return REPORT_TYPE_LABELS[reportType] || reportType;
  }

  onTypeFilter(event: Event): void {
    this.typeFilter = (event.target as HTMLSelectElement).value;
    this.loadTemplates();
  }

  onDuplicate(template: TemplateListDto): void {
    this.templateService.duplicateTemplate(template.id).subscribe({
      next: () => this.loadTemplates(),
    });
  }

  onCustomize(template: TemplateListDto): void {
    this.templateService.customizeTemplate(template.id).subscribe({
      next: () => this.loadTemplates(),
    });
  }

  onReset(template: TemplateListDto): void {
    if (!confirm('¿Restaurar esta plantilla a la version base del sistema? Se perderan las personalizaciones.')) return;
    this.templateService.resetTemplate(template.id).subscribe({
      next: () => this.loadTemplates(),
    });
  }

  onToggleActive(template: TemplateListDto): void {
    if (template.active) {
      this.templateService.deleteTemplate(template.id).subscribe({
        next: () => this.loadTemplates(),
      });
    } else {
      this.templateService.updateTemplate(template.id, { active: true }).subscribe({
        next: () => this.loadTemplates(),
      });
    }
  }

  private loadTemplates(): void {
    this.loading.set(true);
    this.templateService
      .getTemplates(this.typeFilter || undefined)
      .subscribe({
        next: (res) => {
          this.templates.set(res.data || []);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }
}
