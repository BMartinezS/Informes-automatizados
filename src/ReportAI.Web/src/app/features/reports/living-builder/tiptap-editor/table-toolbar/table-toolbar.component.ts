import { Component, Input, signal, computed, OnDestroy, OnInit } from '@angular/core';
import { Editor } from '@tiptap/core';
import { Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'app-table-toolbar',
  standalone: true,
  template: `
    @if (visible()) {
      <div
        class="absolute z-30 bg-white border border-gray-200 rounded-lg shadow-lg py-1 flex items-center gap-0.5 px-1"
        [style.top.px]="position().top"
        [style.left.px]="position().left"
      >
        <!-- Add column before -->
        <button
          type="button"
          (click)="addColumnBefore()"
          class="p-1.5 rounded hover:bg-gray-100 text-gray-600 transition-colors"
          title="Insertar columna antes"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="6" y="3" width="15" height="18" rx="2"/>
            <line x1="6" y1="9" x2="21" y2="9"/>
            <line x1="6" y1="15" x2="21" y2="15"/>
            <line x1="13" y1="3" x2="13" y2="21"/>
            <line x1="1" y1="12" x2="5" y2="12"/>
            <line x1="3" y1="10" x2="3" y2="14"/>
          </svg>
        </button>

        <!-- Add column after -->
        <button
          type="button"
          (click)="addColumnAfter()"
          class="p-1.5 rounded hover:bg-gray-100 text-gray-600 transition-colors"
          title="Insertar columna después"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="15" height="18" rx="2"/>
            <line x1="3" y1="9" x2="18" y2="9"/>
            <line x1="3" y1="15" x2="18" y2="15"/>
            <line x1="11" y1="3" x2="11" y2="21"/>
            <line x1="19" y1="12" x2="23" y2="12"/>
            <line x1="21" y1="10" x2="21" y2="14"/>
          </svg>
        </button>

        <!-- Delete column -->
        <button
          type="button"
          (click)="deleteColumn()"
          class="p-1.5 rounded hover:bg-red-50 text-gray-600 hover:text-red-600 transition-colors"
          title="Eliminar columna"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <line x1="3" y1="9" x2="21" y2="9"/>
            <line x1="3" y1="15" x2="21" y2="15"/>
            <line x1="12" y1="3" x2="12" y2="21"/>
            <line x1="9" y1="12" x2="15" y2="12" stroke="red" stroke-width="2.5"/>
          </svg>
        </button>

        <div class="w-px h-5 bg-gray-200 mx-0.5"></div>

        <!-- Add row before -->
        <button
          type="button"
          (click)="addRowBefore()"
          class="p-1.5 rounded hover:bg-gray-100 text-gray-600 transition-colors"
          title="Insertar fila antes"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="6" width="18" height="15" rx="2"/>
            <line x1="9" y1="6" x2="9" y2="21"/>
            <line x1="15" y1="6" x2="15" y2="21"/>
            <line x1="3" y1="13" x2="21" y2="13"/>
            <line x1="12" y1="1" x2="12" y2="5"/>
            <line x1="10" y1="3" x2="14" y2="3"/>
          </svg>
        </button>

        <!-- Add row after -->
        <button
          type="button"
          (click)="addRowAfter()"
          class="p-1.5 rounded hover:bg-gray-100 text-gray-600 transition-colors"
          title="Insertar fila después"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="15" rx="2"/>
            <line x1="9" y1="3" x2="9" y2="18"/>
            <line x1="15" y1="3" x2="15" y2="18"/>
            <line x1="3" y1="11" x2="21" y2="11"/>
            <line x1="12" y1="19" x2="12" y2="23"/>
            <line x1="10" y1="21" x2="14" y2="21"/>
          </svg>
        </button>

        <!-- Delete row -->
        <button
          type="button"
          (click)="deleteRow()"
          class="p-1.5 rounded hover:bg-red-50 text-gray-600 hover:text-red-600 transition-colors"
          title="Eliminar fila"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <line x1="9" y1="3" x2="9" y2="21"/>
            <line x1="15" y1="3" x2="15" y2="21"/>
            <line x1="3" y1="12" x2="21" y2="12"/>
            <line x1="6" y1="12" x2="18" y2="12" stroke="red" stroke-width="2.5"/>
          </svg>
        </button>

        <div class="w-px h-5 bg-gray-200 mx-0.5"></div>

        <!-- Merge/split cells -->
        <button
          type="button"
          (click)="mergeCells()"
          class="p-1.5 rounded hover:bg-gray-100 text-gray-600 transition-colors"
          title="Combinar celdas"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <path d="M9 3v18"/>
            <path d="M15 3v7"/>
            <path d="M15 14v7"/>
            <path d="M9 12h6"/>
            <polyline points="13 10 15 12 13 14"/>
          </svg>
        </button>

        <!-- Toggle header row -->
        <button
          type="button"
          (click)="toggleHeaderRow()"
          class="p-1.5 rounded hover:bg-gray-100 text-gray-600 transition-colors"
          title="Fila de encabezado"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <line x1="3" y1="9" x2="21" y2="9"/>
            <rect x="4" y="4" width="16" height="4" fill="currentColor" opacity="0.2"/>
          </svg>
        </button>

        <div class="w-px h-5 bg-gray-200 mx-0.5"></div>

        <!-- Delete table -->
        <button
          type="button"
          (click)="deleteTable()"
          class="p-1.5 rounded hover:bg-red-50 text-gray-600 hover:text-red-600 transition-colors"
          title="Eliminar tabla"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            <line x1="10" y1="11" x2="10" y2="17"/>
            <line x1="14" y1="11" x2="14" y2="17"/>
          </svg>
        </button>
      </div>
    }
  `,
})
export class TableToolbarComponent implements OnInit, OnDestroy {
  @Input() editor!: Editor;

  visible = signal(false);
  position = signal<{ top: number; left: number }>({ top: 0, left: 0 });

  private destroy$ = new Subject<void>();

  ngOnInit(): void {
    if (!this.editor) return;

    // Listen for selection changes to show/hide toolbar
    this.editor.on('selectionUpdate', () => this.updateVisibility());
    this.editor.on('transaction', () => this.updateVisibility());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  addColumnBefore(): void {
    this.editor.chain().focus().addColumnBefore().run();
  }

  addColumnAfter(): void {
    this.editor.chain().focus().addColumnAfter().run();
  }

  deleteColumn(): void {
    this.editor.chain().focus().deleteColumn().run();
  }

  addRowBefore(): void {
    this.editor.chain().focus().addRowBefore().run();
  }

  addRowAfter(): void {
    this.editor.chain().focus().addRowAfter().run();
  }

  deleteRow(): void {
    this.editor.chain().focus().deleteRow().run();
  }

  mergeCells(): void {
    this.editor.chain().focus().mergeCells().run();
  }

  toggleHeaderRow(): void {
    this.editor.chain().focus().toggleHeaderRow().run();
  }

  deleteTable(): void {
    this.editor.chain().focus().deleteTable().run();
  }

  private updateVisibility(): void {
    const isInTable = this.editor.isActive('table');
    this.visible.set(isInTable);

    if (isInTable) {
      this.updatePosition();
    }
  }

  private updatePosition(): void {
    // Position toolbar above the table
    const { view } = this.editor;
    const { from } = view.state.selection;
    const dom = view.domAtPos(from);

    // Walk up the DOM to find the table element
    let tableEl: HTMLElement | null = null;
    let node = dom.node as HTMLElement;
    while (node && node !== view.dom) {
      if (node.tagName === 'TABLE') {
        tableEl = node;
        break;
      }
      node = node.parentElement as HTMLElement;
    }

    if (tableEl) {
      const editorRect = view.dom.getBoundingClientRect();
      const tableRect = tableEl.getBoundingClientRect();

      // Position above the table, relative to the editor scroll container
      const scrollContainer = view.dom.closest('.overflow-y-auto') || view.dom.parentElement;
      const containerRect = scrollContainer?.getBoundingClientRect() || editorRect;

      this.position.set({
        top: tableRect.top - containerRect.top - 40,
        left: tableRect.left - containerRect.left,
      });
    }
  }
}
