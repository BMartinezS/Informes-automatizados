import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TemplateService, TemplateDetailDto } from '../../../core/services/template.service';

const REPORT_TYPE_LABELS: Record<string, string> = {
  session: 'Sesion',
  evaluation: 'Evaluacion',
  progress: 'Progreso',
  discharge: 'Alta',
  custom: 'Personalizado',
};

@Component({
  selector: 'app-template-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="p-8">
      @if (template(); as t) {
        <div class="flex justify-between items-start mb-6">
          <div>
            <div class="flex items-center gap-3">
              <a routerLink="/templates" class="text-gray-400 hover:text-gray-600">
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
                </svg>
              </a>
              <h1 class="text-2xl font-bold text-gray-900">{{ t.name }}</h1>
              @if (t.isSystemTemplate) {
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                  Sistema
                </span>
              }
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                    [class.bg-green-100]="t.active"
                    [class.text-green-800]="t.active"
                    [class.bg-gray-100]="!t.active"
                    [class.text-gray-800]="!t.active">
                {{ t.active ? 'Activa' : 'Inactiva' }}
              </span>
            </div>
            @if (t.description) {
              <p class="text-sm text-gray-600 mt-2 max-w-2xl">{{ t.description }}</p>
            }
            <div class="flex items-center gap-3 mt-2">
              <span class="text-sm text-gray-500">{{ getTypeLabel(t.reportType) }}</span>
              <span class="text-sm text-gray-400">v{{ t.version }}</span>
              @for (tag of t.specialtyTags; track tag) {
                <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                  {{ tag }}
                </span>
              }
            </div>
          </div>
          <div class="flex gap-2">
            @if (t.isSystemTemplate) {
              <button (click)="onCustomize()"
                      class="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700">
                Personalizar
              </button>
            } @else {
              <a [routerLink]="['/templates', t.id, 'edit']"
                 class="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                Editar
              </a>
              @if (t.parentTemplateId) {
                <button (click)="onReset()"
                        class="px-4 py-2 border border-amber-300 rounded-lg text-sm font-medium text-amber-700 hover:bg-amber-50">
                  Restaurar base
                </button>
              }
            }
            <button (click)="onDuplicate()"
                    class="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
              Duplicar
            </button>
          </div>
        </div>

        <!-- Example preview -->
        @if (t.examplePreview) {
          <div class="bg-white rounded-lg shadow mb-6">
            <button (click)="previewOpen.set(!previewOpen())"
                    class="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-gray-50 transition-colors">
              <h2 class="text-sm font-semibold text-gray-700">Vista previa de ejemplo</h2>
              <svg class="h-5 w-5 text-gray-400 transition-transform" [class.rotate-180]="previewOpen()" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
              </svg>
            </button>
            @if (previewOpen()) {
              <div class="px-6 pb-4 border-t border-gray-100">
                <p class="text-sm text-gray-600 whitespace-pre-line mt-3">{{ t.examplePreview }}</p>
              </div>
            }
          </div>
        }

        <!-- Secciones -->
        <div class="bg-white rounded-lg shadow overflow-hidden">
          <div class="px-6 py-4 border-b border-gray-200">
            <h2 class="text-lg font-semibold text-gray-900">Secciones ({{ getSectionCount(t) }})</h2>
          </div>
          @if (t.sections && t.sections.sections && t.sections.sections.length) {
            <table class="min-w-full divide-y divide-gray-200">
              <thead class="bg-gray-50">
                <tr>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">#</th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Titulo</th>
                  <th class="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Requerida</th>
                  <th class="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">IA</th>
                  <th class="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Confirmacion</th>
                </tr>
              </thead>
              <tbody class="bg-white divide-y divide-gray-200">
                @for (section of t.sections.sections; track section.key; let i = $index) {
                  <tr class="hover:bg-gray-50">
                    <td class="px-6 py-4 text-sm text-gray-400">{{ i + 1 }}</td>
                    <td class="px-6 py-4 text-sm text-gray-900">{{ section.title }}</td>
                    <td class="px-6 py-4 text-center text-sm">
                      <span [class.text-green-600]="section.required" [class.text-gray-400]="!section.required">
                        {{ section.required ? 'Si' : 'No' }}
                      </span>
                    </td>
                    <td class="px-6 py-4 text-center text-sm">
                      <span [class.text-blue-600]="section.ai_generated" [class.text-gray-400]="!section.ai_generated">
                        {{ section.ai_generated ? 'Si' : 'No' }}
                      </span>
                    </td>
                    <td class="px-6 py-4 text-center text-sm">
                      <span [class.text-amber-600]="section.requires_confirmation" [class.text-gray-400]="!section.requires_confirmation">
                        {{ section.requires_confirmation ? 'Si' : 'No' }}
                      </span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <div class="p-6 text-center">
              <p class="text-gray-500 text-sm">Esta plantilla no tiene secciones definidas.</p>
            </div>
          }
        </div>
      } @else {
        <p class="text-gray-500">Cargando...</p>
      }
    </div>
  `,
})
export class TemplateDetailComponent implements OnInit {
  template = signal<TemplateDetailDto | null>(null);
  previewOpen = signal(false);

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private templateService: TemplateService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.templateService.getTemplate(id).subscribe({
        next: (res) => this.template.set(res.data),
      });
    }
  }

  getTypeLabel(reportType: string): string {
    return REPORT_TYPE_LABELS[reportType] || reportType;
  }

  getSectionCount(t: TemplateDetailDto): number {
    return t.sections?.sections?.length ?? 0;
  }

  onDuplicate(): void {
    const t = this.template();
    if (!t) return;
    this.templateService.duplicateTemplate(t.id).subscribe({
      next: (res) => this.router.navigate(['/templates', res.data.id]),
    });
  }

  onCustomize(): void {
    const t = this.template();
    if (!t) return;
    this.templateService.customizeTemplate(t.id).subscribe({
      next: (res) => this.router.navigate(['/templates', res.data.id]),
    });
  }

  onReset(): void {
    const t = this.template();
    if (!t) return;
    if (!confirm('¿Restaurar esta plantilla a la version base del sistema? Se perderan las personalizaciones.')) return;
    this.templateService.resetTemplate(t.id).subscribe({
      next: (res) => this.router.navigate(['/templates', res.data.id]),
    });
  }
}
