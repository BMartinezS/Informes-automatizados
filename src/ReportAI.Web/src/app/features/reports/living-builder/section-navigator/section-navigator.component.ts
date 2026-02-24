import { Component, Input, Output, EventEmitter, computed, signal } from '@angular/core';
import { TemplateSectionStatus } from '../tiptap-editor/extensions/template-section.extension';

export interface SectionNavItem {
  key: string;
  title: string;
  status: TemplateSectionStatus;
  required: boolean;
  aiGenerated: boolean;
}

@Component({
  selector: 'app-section-navigator',
  standalone: true,
  template: `
    <div class="h-full flex flex-col">
      <!-- Header -->
      <div class="px-4 py-3 border-b border-gray-200">
        <h2 class="text-sm font-semibold text-gray-700">Secciones</h2>
        <!-- Progress bar -->
        @if (sections.length > 0) {
          <div class="mt-2">
            <div class="flex items-center justify-between text-xs text-gray-500 mb-1">
              <span>{{ confirmedCount() }}/{{ sections.length }} confirmadas</span>
              <span>{{ progressPercent() }}%</span>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-1.5">
              <div
                class="bg-green-500 h-1.5 rounded-full transition-all duration-300"
                [style.width.%]="progressPercent()"
              ></div>
            </div>
          </div>
        }
      </div>

      <!-- Section list -->
      <nav class="flex-1 overflow-y-auto py-2">
        @for (section of sections; track section.key) {
          <button
            (click)="onNavigate(section.key)"
            [class]="getSectionClass(section)"
            class="w-full text-left px-4 py-2.5 flex items-center gap-3 transition-colors"
          >
            <!-- Status icon -->
            <span [class]="getStatusIconClass(section.status)" class="w-2.5 h-2.5 rounded-full flex-shrink-0"></span>

            <!-- Title and badges -->
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="text-sm truncate" [class.font-medium]="section.key === activeKey()">
                  {{ section.title }}
                </span>
                @if (section.required) {
                  <span class="text-red-400 text-xs flex-shrink-0">*</span>
                }
              </div>
              @if (section.aiGenerated) {
                <span class="text-xs text-purple-500">Generada por AI</span>
              }
            </div>

            <!-- Check icon for confirmed -->
            @if (section.status === 'confirmed') {
              <svg class="w-4 h-4 text-green-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
              </svg>
            }
          </button>
        }
      </nav>
    </div>
  `,
})
export class SectionNavigatorComponent {
  @Input() sections: SectionNavItem[] = [];
  @Input() set activeSectionKey(value: string) {
    this.activeKey.set(value);
  }
  @Output() navigateTo = new EventEmitter<string>();

  activeKey = signal('');

  confirmedCount = computed(() =>
    this.sections.filter((s) => s.status === 'confirmed').length
  );

  progressPercent = computed(() => {
    if (this.sections.length === 0) return 0;
    return Math.round((this.confirmedCount() / this.sections.length) * 100);
  });

  onNavigate(key: string): void {
    this.navigateTo.emit(key);
  }

  getSectionClass(section: SectionNavItem): string {
    const isActive = section.key === this.activeKey();
    if (isActive) {
      return 'bg-primary-50 border-r-2 border-r-primary-500';
    }
    return 'hover:bg-gray-50';
  }

  getStatusIconClass(status: TemplateSectionStatus): string {
    switch (status) {
      case 'confirmed':
        return 'bg-green-500';
      case 'editing':
        return 'bg-yellow-400';
      case 'empty':
      default:
        return 'bg-gray-300';
    }
  }
}
