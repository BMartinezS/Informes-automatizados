import { Component, OnInit, signal, computed } from '@angular/core';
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

const TYPE_ICONS: Record<string, string> = {
  session: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
  evaluation: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  progress: 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6',
  discharge: 'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1',
  custom: 'M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4',
};

const TYPE_COLORS: Record<string, string> = {
  session: 'bg-blue-50 text-blue-700 border-blue-200',
  evaluation: 'bg-green-50 text-green-700 border-green-200',
  progress: 'bg-amber-50 text-amber-700 border-amber-200',
  discharge: 'bg-red-50 text-red-700 border-red-200',
  custom: 'bg-gray-50 text-gray-700 border-gray-200',
};

type FilterTab = 'all' | 'session' | 'evaluation' | 'progress' | 'discharge';

@Component({
  selector: 'app-template-gallery',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="p-8">
      <div class="flex items-center gap-4 mb-6">
        <a routerLink="/templates" class="text-gray-400 hover:text-gray-600">
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
          </svg>
        </a>
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Tipos de informe</h1>
          <p class="text-sm text-gray-500 mt-1">Descubre los diferentes tipos de informes disponibles en el sistema.</p>
        </div>
      </div>

      <!-- Filter tabs -->
      <div class="flex gap-2 mb-6 border-b border-gray-200 pb-px">
        @for (tab of tabs; track tab.value) {
          <button (click)="activeTab.set(tab.value)"
                  class="px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors"
                  [class.border-primary-600]="activeTab() === tab.value"
                  [class.text-primary-600]="activeTab() === tab.value"
                  [class.border-transparent]="activeTab() !== tab.value"
                  [class.text-gray-500]="activeTab() !== tab.value"
                  [class.hover:text-gray-700]="activeTab() !== tab.value">
            {{ tab.label }}
          </button>
        }
      </div>

      @if (loading()) {
        <div class="p-12 text-center">
          <p class="text-gray-500 text-sm">Cargando tipos de informe...</p>
        </div>
      } @else if (filteredTemplates().length === 0) {
        <div class="p-12 text-center">
          <p class="text-gray-500 text-sm">No hay plantillas disponibles para este tipo.</p>
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (template of filteredTemplates(); track template.id) {
            <div class="bg-white rounded-lg shadow border hover:shadow-md transition-shadow p-5"
                 [class]="getTypeColorClass(template.reportType)">
              <div class="flex items-start gap-3">
                <div class="shrink-0 w-10 h-10 rounded-lg flex items-center justify-center"
                     [class]="getIconBgClass(template.reportType)">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" [attr.d]="getTypeIcon(template.reportType)"/>
                  </svg>
                </div>
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2">
                    <h3 class="text-sm font-semibold text-gray-900 truncate">{{ template.name }}</h3>
                    @if (template.isSystemTemplate) {
                      <span class="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                        Sistema
                      </span>
                    }
                  </div>
                  <span class="text-xs text-gray-500">{{ getTypeLabel(template.reportType) }}</span>
                </div>
              </div>

              @if (template.description) {
                <p class="text-sm text-gray-600 mt-3 line-clamp-2">{{ template.description }}</p>
              }

              <div class="flex items-center gap-3 mt-3">
                <span class="text-xs text-gray-500">{{ template.sectionCount }} secciones</span>
                @for (tag of template.specialtyTags; track tag) {
                  <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                    {{ tag }}
                  </span>
                }
              </div>

              @if (template.examplePreview) {
                <div class="mt-3 pt-3 border-t border-gray-100">
                  @if (expandedPreview() === template.id) {
                    <button (click)="expandedPreview.set(null)"
                            class="text-xs font-medium text-primary-600 hover:text-primary-800 mb-2">
                      Ocultar ejemplo
                    </button>
                    <p class="text-xs text-gray-600 whitespace-pre-line max-h-48 overflow-y-auto">{{ template.examplePreview }}</p>
                  } @else {
                    <button (click)="expandedPreview.set(template.id)"
                            class="text-xs font-medium text-primary-600 hover:text-primary-800">
                      Ver ejemplo
                    </button>
                  }
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .line-clamp-2 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  `],
})
export class TemplateGalleryComponent implements OnInit {
  loading = signal(true);
  allTemplates = signal<TemplateListDto[]>([]);
  activeTab = signal<FilterTab>('all');
  expandedPreview = signal<string | null>(null);

  tabs: { value: FilterTab; label: string }[] = [
    { value: 'all', label: 'Todos' },
    { value: 'session', label: 'Sesion' },
    { value: 'evaluation', label: 'Evaluacion' },
    { value: 'progress', label: 'Progreso' },
    { value: 'discharge', label: 'Alta' },
  ];

  filteredTemplates = computed(() => {
    const tab = this.activeTab();
    const all = this.allTemplates();
    if (tab === 'all') return all;
    return all.filter((t) => t.reportType === tab);
  });

  constructor(private templateService: TemplateService) {}

  ngOnInit(): void {
    this.templateService.getSystemTemplates().subscribe({
      next: (res) => {
        this.allTemplates.set(res.data || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  getTypeLabel(reportType: string): string {
    return REPORT_TYPE_LABELS[reportType] || reportType;
  }

  getTypeIcon(reportType: string): string {
    return TYPE_ICONS[reportType] || TYPE_ICONS['custom'];
  }

  getTypeColorClass(reportType: string): string {
    return TYPE_COLORS[reportType] || TYPE_COLORS['custom'];
  }

  getIconBgClass(reportType: string): string {
    const map: Record<string, string> = {
      session: 'bg-blue-100 text-blue-600',
      evaluation: 'bg-green-100 text-green-600',
      progress: 'bg-amber-100 text-amber-600',
      discharge: 'bg-red-100 text-red-600',
      custom: 'bg-gray-100 text-gray-600',
    };
    return map[reportType] || map['custom'];
  }
}
