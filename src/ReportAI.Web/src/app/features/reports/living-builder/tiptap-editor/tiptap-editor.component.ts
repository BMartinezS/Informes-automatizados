import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  OnDestroy,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgxTiptapModule } from 'ngx-tiptap';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import HorizontalRule from '@tiptap/extension-horizontal-rule';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import { Subject } from 'rxjs';
import { debounceTime, takeUntil } from 'rxjs/operators';
import { PatientDataCard } from './extensions/patient-data-card.extension';
import { InstrumentTable } from './extensions/instrument-table.extension';
import { ObjectiveSummary } from './extensions/objective-summary.extension';
import { AiParagraph } from './extensions/ai-paragraph.extension';
import { PageBreak } from './extensions/page-break.extension';

@Component({
  selector: 'app-tiptap-editor',
  standalone: true,
  imports: [CommonModule, NgxTiptapModule],
  template: `
    @if (editor) {
      <!-- Formatting toolbar -->
      <div class="border-b border-gray-200 bg-gray-50 px-3 py-1.5 flex items-center gap-0.5 flex-wrap">
        <!-- Bold -->
        <button
          type="button"
          (click)="editor.chain().focus().toggleBold().run()"
          [class.bg-gray-200]="editor.isActive('bold')"
          [class.text-gray-900]="editor.isActive('bold')"
          class="p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors"
          title="Negrita"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/>
            <path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/>
          </svg>
        </button>

        <!-- Italic -->
        <button
          type="button"
          (click)="editor.chain().focus().toggleItalic().run()"
          [class.bg-gray-200]="editor.isActive('italic')"
          [class.text-gray-900]="editor.isActive('italic')"
          class="p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors"
          title="Cursiva"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="19" y1="4" x2="10" y2="4"/>
            <line x1="14" y1="20" x2="5" y2="20"/>
            <line x1="15" y1="4" x2="9" y2="20"/>
          </svg>
        </button>

        <!-- Underline -->
        <button
          type="button"
          (click)="editor.chain().focus().toggleUnderline().run()"
          [class.bg-gray-200]="editor.isActive('underline')"
          [class.text-gray-900]="editor.isActive('underline')"
          class="p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors"
          title="Subrayado"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 3v7a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3"/>
            <line x1="4" y1="21" x2="20" y2="21"/>
          </svg>
        </button>

        <!-- Highlight -->
        <button
          type="button"
          (click)="editor.chain().focus().toggleHighlight().run()"
          [class.bg-yellow-200]="editor.isActive('highlight')"
          [class.text-gray-900]="editor.isActive('highlight')"
          class="p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors"
          title="Resaltar"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 20h9"/>
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
            <path d="M3 20h4"/>
          </svg>
        </button>

        <!-- Separator -->
        <div class="w-px h-5 bg-gray-300 mx-1"></div>

        <!-- H1 -->
        <button
          type="button"
          (click)="editor.chain().focus().toggleHeading({ level: 1 }).run()"
          [class.bg-gray-200]="editor.isActive('heading', { level: 1 })"
          [class.text-gray-900]="editor.isActive('heading', { level: 1 })"
          class="px-1.5 py-1 rounded hover:bg-gray-200 text-gray-600 text-xs font-bold transition-colors"
          title="Titulo 1"
        >
          H1
        </button>

        <!-- H2 -->
        <button
          type="button"
          (click)="editor.chain().focus().toggleHeading({ level: 2 }).run()"
          [class.bg-gray-200]="editor.isActive('heading', { level: 2 })"
          [class.text-gray-900]="editor.isActive('heading', { level: 2 })"
          class="px-1.5 py-1 rounded hover:bg-gray-200 text-gray-600 text-xs font-bold transition-colors"
          title="Titulo 2"
        >
          H2
        </button>

        <!-- H3 -->
        <button
          type="button"
          (click)="editor.chain().focus().toggleHeading({ level: 3 }).run()"
          [class.bg-gray-200]="editor.isActive('heading', { level: 3 })"
          [class.text-gray-900]="editor.isActive('heading', { level: 3 })"
          class="px-1.5 py-1 rounded hover:bg-gray-200 text-gray-600 text-xs font-bold transition-colors"
          title="Titulo 3"
        >
          H3
        </button>

        <!-- Separator -->
        <div class="w-px h-5 bg-gray-300 mx-1"></div>

        <!-- Bullet list -->
        <button
          type="button"
          (click)="editor.chain().focus().toggleBulletList().run()"
          [class.bg-gray-200]="editor.isActive('bulletList')"
          [class.text-gray-900]="editor.isActive('bulletList')"
          class="p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors"
          title="Lista con vinetas"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="8" y1="6" x2="21" y2="6"/>
            <line x1="8" y1="12" x2="21" y2="12"/>
            <line x1="8" y1="18" x2="21" y2="18"/>
            <circle cx="4" cy="6" r="1" fill="currentColor"/>
            <circle cx="4" cy="12" r="1" fill="currentColor"/>
            <circle cx="4" cy="18" r="1" fill="currentColor"/>
          </svg>
        </button>

        <!-- Ordered list -->
        <button
          type="button"
          (click)="editor.chain().focus().toggleOrderedList().run()"
          [class.bg-gray-200]="editor.isActive('orderedList')"
          [class.text-gray-900]="editor.isActive('orderedList')"
          class="p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors"
          title="Lista numerada"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="10" y1="6" x2="21" y2="6"/>
            <line x1="10" y1="12" x2="21" y2="12"/>
            <line x1="10" y1="18" x2="21" y2="18"/>
            <text x="2" y="8" font-size="8" fill="currentColor" stroke="none" font-family="sans-serif">1</text>
            <text x="2" y="14" font-size="8" fill="currentColor" stroke="none" font-family="sans-serif">2</text>
            <text x="2" y="20" font-size="8" fill="currentColor" stroke="none" font-family="sans-serif">3</text>
          </svg>
        </button>

        <!-- Separator -->
        <div class="w-px h-5 bg-gray-300 mx-1"></div>

        <!-- Table insert -->
        <button
          type="button"
          (click)="editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()"
          class="p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors"
          title="Insertar tabla 3x3"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            <line x1="3" y1="9" x2="21" y2="9"/>
            <line x1="3" y1="15" x2="21" y2="15"/>
            <line x1="9" y1="3" x2="9" y2="21"/>
            <line x1="15" y1="3" x2="15" y2="21"/>
          </svg>
        </button>

        <!-- Separator -->
        <div class="w-px h-5 bg-gray-300 mx-1"></div>

        <!-- Text align left -->
        <button
          type="button"
          (click)="editor.chain().focus().setTextAlign('left').run()"
          [class.bg-gray-200]="editor.isActive({ textAlign: 'left' })"
          [class.text-gray-900]="editor.isActive({ textAlign: 'left' })"
          class="p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors"
          title="Alinear a la izquierda"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="3" y1="6" x2="21" y2="6"/>
            <line x1="3" y1="12" x2="15" y2="12"/>
            <line x1="3" y1="18" x2="18" y2="18"/>
          </svg>
        </button>

        <!-- Text align center -->
        <button
          type="button"
          (click)="editor.chain().focus().setTextAlign('center').run()"
          [class.bg-gray-200]="editor.isActive({ textAlign: 'center' })"
          [class.text-gray-900]="editor.isActive({ textAlign: 'center' })"
          class="p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors"
          title="Centrar"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="3" y1="6" x2="21" y2="6"/>
            <line x1="6" y1="12" x2="18" y2="12"/>
            <line x1="4" y1="18" x2="20" y2="18"/>
          </svg>
        </button>

        <!-- Text align right -->
        <button
          type="button"
          (click)="editor.chain().focus().setTextAlign('right').run()"
          [class.bg-gray-200]="editor.isActive({ textAlign: 'right' })"
          [class.text-gray-900]="editor.isActive({ textAlign: 'right' })"
          class="p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors"
          title="Alinear a la derecha"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="3" y1="6" x2="21" y2="6"/>
            <line x1="9" y1="12" x2="21" y2="12"/>
            <line x1="6" y1="18" x2="21" y2="18"/>
          </svg>
        </button>
      </div>

      <!-- Editor content area -->
      <div
        tiptapEditor
        [editor]="editor"
        (dragover)="onDragOver($event)"
        (drop)="onDrop($event)"
        class="prose prose-sm max-w-none bg-white p-6 min-h-[400px] focus:outline-none overflow-y-auto"
      ></div>
    }
  `,
  styles: [`
    :host {
      display: block;
      border: 1px solid #e5e7eb;
      border-radius: 0.5rem;
      overflow: hidden;
      background: white;
    }

    /* Editor placeholder styling */
    :host ::ng-deep .tiptap p.is-editor-empty:first-child::before {
      content: attr(data-placeholder);
      float: left;
      color: #9ca3af;
      pointer-events: none;
      height: 0;
    }

    /* Table styles */
    :host ::ng-deep .tiptap table {
      border-collapse: collapse;
      width: 100%;
      margin: 1rem 0;
    }

    :host ::ng-deep .tiptap table td,
    :host ::ng-deep .tiptap table th {
      border: 1px solid #d1d5db;
      padding: 0.5rem 0.75rem;
      min-width: 80px;
      vertical-align: top;
    }

    :host ::ng-deep .tiptap table th {
      background-color: #f3f4f6;
      font-weight: 600;
    }

    :host ::ng-deep .tiptap table .selectedCell {
      background-color: #dbeafe;
    }

    /* Highlight styling */
    :host ::ng-deep .tiptap mark {
      background-color: #fef08a;
      padding: 0.125rem 0;
    }

    /* Focus ring on the editor area */
    :host ::ng-deep .tiptap:focus {
      outline: none;
    }

    /* Heading styles */
    :host ::ng-deep .tiptap h1 {
      font-size: 1.5rem;
      font-weight: 700;
      line-height: 1.3;
      margin-top: 1.5rem;
      margin-bottom: 0.5rem;
    }

    :host ::ng-deep .tiptap h2 {
      font-size: 1.25rem;
      font-weight: 600;
      line-height: 1.35;
      margin-top: 1.25rem;
      margin-bottom: 0.5rem;
    }

    :host ::ng-deep .tiptap h3 {
      font-size: 1.1rem;
      font-weight: 600;
      line-height: 1.4;
      margin-top: 1rem;
      margin-bottom: 0.375rem;
    }

    /* List styles */
    :host ::ng-deep .tiptap ul {
      list-style-type: disc;
      padding-left: 1.5rem;
    }

    :host ::ng-deep .tiptap ol {
      list-style-type: decimal;
      padding-left: 1.5rem;
    }

    :host ::ng-deep .tiptap li {
      margin-bottom: 0.25rem;
    }

    /* Paragraph spacing */
    :host ::ng-deep .tiptap p {
      margin-bottom: 0.75rem;
    }

    /* Horizontal rule */
    :host ::ng-deep .tiptap hr {
      border: none;
      border-top: 2px solid #e5e7eb;
      margin: 1.5rem 0;
    }
  `],
})
export class TiptapEditorComponent implements OnInit, OnDestroy, OnChanges {
  @Input() initialContent: any = null;

  @Output() contentChange = new EventEmitter<{ json: any; text: string }>();
  @Output() selectionChange = new EventEmitter<{
    from: number;
    to: number;
    empty: boolean;
  }>();
  @Output() blockDrop = new EventEmitter<{ type: string }>();

  editor!: Editor;

  private destroy$ = new Subject<void>();
  private contentUpdate$ = new Subject<void>();

  ngOnInit(): void {
    this.editor = new Editor({
      extensions: [
        StarterKit.configure({
          horizontalRule: false,
        }),
        Placeholder.configure({
          placeholder: 'Comience a escribir o inserte contenido...',
        }),
        Underline,
        Table.configure({
          resizable: true,
          HTMLAttributes: {
            class: 'tiptap-table',
          },
        }),
        TableRow,
        TableCell,
        TableHeader,
        HorizontalRule,
        Highlight.configure({
          multicolor: false,
        }),
        TextAlign.configure({
          types: ['heading', 'paragraph'],
          alignments: ['left', 'center', 'right'],
          defaultAlignment: 'left',
        }),
        PatientDataCard,
        InstrumentTable,
        ObjectiveSummary,
        AiParagraph,
        PageBreak,
      ],
      content: this.initialContent || '',
      editorProps: {
        attributes: {
          class: 'tiptap focus:outline-none min-h-[360px]',
        },
      },
      onUpdate: () => {
        this.contentUpdate$.next();
      },
      onSelectionUpdate: ({ editor }) => {
        const { from, to, empty } = editor.state.selection;
        this.selectionChange.emit({ from, to, empty });
      },
    });

    // Debounced content change emissions
    this.contentUpdate$
      .pipe(debounceTime(300), takeUntil(this.destroy$))
      .subscribe(() => {
        if (this.editor) {
          this.contentChange.emit({
            json: this.editor.getJSON(),
            text: this.editor.getText(),
          });
        }
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialContent'] && !changes['initialContent'].firstChange) {
      const newContent = changes['initialContent'].currentValue;
      if (this.editor && newContent !== undefined && newContent !== null) {
        // Preserve cursor position if possible
        const currentJson = JSON.stringify(this.editor.getJSON());
        const incomingJson = typeof newContent === 'string'
          ? newContent
          : JSON.stringify(newContent);

        if (currentJson !== incomingJson) {
          this.editor.commands.setContent(newContent, false);
        }
      }
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.editor) {
      this.editor.destroy();
    }
  }

  onDragOver(event: DragEvent): void {
    if (event.dataTransfer?.types.includes('application/x-block-type')) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    }
  }

  onDrop(event: DragEvent): void {
    const blockType = event.dataTransfer?.getData('application/x-block-type');
    if (blockType) {
      event.preventDefault();
      this.blockDrop.emit({ type: blockType });
    }
  }

  /**
   * Public method for parent components to insert content at the current cursor position.
   * Accepts TipTap-compatible content (JSON nodes, HTML string, or plain text).
   */
  insertContent(content: any): void {
    if (this.editor) {
      this.editor.chain().focus().insertContent(content).run();
    }
  }
}
