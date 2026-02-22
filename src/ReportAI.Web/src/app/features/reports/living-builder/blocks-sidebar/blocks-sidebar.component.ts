import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BuilderContextDto } from '../../../../core/services/report-builder.service';

export interface BlockInsertEvent {
  type: string;
  data?: any;
}

interface BlockCategory {
  name: string;
  blocks: BlockItem[];
}

interface BlockItem {
  type: string;
  label: string;
  description: string;
  icon: string;
}

@Component({
  selector: 'app-blocks-sidebar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="h-full overflow-y-auto bg-gray-50 border-r border-gray-200">
      <div class="p-3">
        <h3 class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
          Bloques
        </h3>

        @for (category of categories; track category.name) {
          <div class="mb-4">
            <p class="text-xs font-medium text-gray-400 mb-1.5 px-1">
              {{ category.name }}
            </p>
            <div class="space-y-1">
              @for (block of category.blocks; track block.type) {
                <button
                  (click)="insertBlock.emit({ type: block.type })"
                  draggable="true"
                  (dragstart)="onDragStart($event, block.type)"
                  class="w-full flex items-center gap-2 px-2 py-1.5 text-left text-sm rounded-md hover:bg-white hover:shadow-sm transition-all group cursor-grab active:cursor-grabbing"
                >
                  <span class="text-base flex-shrink-0 w-6 text-center opacity-60 group-hover:opacity-100">
                    {{ block.icon }}
                  </span>
                  <div class="min-w-0">
                    <p class="text-xs font-medium text-gray-700 truncate">
                      {{ block.label }}
                    </p>
                    <p class="text-[10px] text-gray-400 truncate">
                      {{ block.description }}
                    </p>
                  </div>
                </button>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class BlocksSidebarComponent {
  @Input() context: BuilderContextDto | null = null;
  @Output() insertBlock = new EventEmitter<BlockInsertEvent>();

  onDragStart(event: DragEvent, blockType: string): void {
    event.dataTransfer?.setData('application/x-block-type', blockType);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'copy';
    }
  }

  categories: BlockCategory[] = [
    {
      name: 'Datos',
      blocks: [
        {
          type: 'patientDataCard',
          label: 'Ficha paciente',
          description: 'Datos del paciente',
          icon: '\u{1F464}',
        },
        {
          type: 'instrumentTable',
          label: 'Tabla instrumentos',
          description: 'Resultados de evaluaciones',
          icon: '\u{1F4CA}',
        },
        {
          type: 'objectiveSummary',
          label: 'Resumen objetivos',
          description: 'Objetivos del plan',
          icon: '\u{1F3AF}',
        },
      ],
    },
    {
      name: 'Contenido',
      blocks: [
        {
          type: 'aiParagraph',
          label: 'Parrafo IA',
          description: 'Generar con instruccion',
          icon: '\u2728',
        },
        {
          type: 'paragraph',
          label: 'Texto libre',
          description: 'Parrafo en blanco',
          icon: '\u{1F4DD}',
        },
      ],
    },
    {
      name: 'Multimedia',
      blocks: [
        {
          type: 'image',
          label: 'Imagen',
          description: 'Insertar desde archivo',
          icon: '\u{1F5BC}',
        },
      ],
    },
    {
      name: 'Formato',
      blocks: [
        {
          type: 'horizontalRule',
          label: 'Separador',
          description: 'Linea horizontal',
          icon: '\u2500',
        },
        {
          type: 'pageBreak',
          label: 'Salto de pagina',
          description: 'Nueva pagina en DOCX',
          icon: '\u{1F4C4}',
        },
      ],
    },
  ];
}
