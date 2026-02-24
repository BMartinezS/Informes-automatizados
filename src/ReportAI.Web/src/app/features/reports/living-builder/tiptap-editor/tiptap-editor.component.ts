import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  OnDestroy,
  OnChanges,
  SimpleChanges,
  ViewChild,
  ElementRef,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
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
import Image from '@tiptap/extension-image';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, filter, switchMap, takeUntil, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { ApiResponse } from '../../../../core/services/patient.service';
import { PatientDataCard } from './extensions/patient-data-card.extension';
import { InstrumentTable } from './extensions/instrument-table.extension';
import { ObjectiveSummary } from './extensions/objective-summary.extension';
import { AiParagraph, AiParagraphOptions } from './extensions/ai-paragraph.extension';
import { PageBreak } from './extensions/page-break.extension';
import { GhostText, setGhostText } from './extensions/ghost-text.extension';
import { SessionReference } from './extensions/session-reference.extension';
import { RubricBlock } from './extensions/rubric-block.extension';
import { AiToolbarComponent, AiActionEvent } from './ai-toolbar/ai-toolbar.component';
import { SlashCommands, SlashCommand, filterSlashCommands } from './extensions/slash-commands.extension';
import { SlashCommandMenuComponent } from './slash-command-menu/slash-command-menu.component';
import { TemplateSection } from './extensions/template-section.extension';
import { TableToolbarComponent } from './table-toolbar/table-toolbar.component';

@Component({
  selector: 'app-tiptap-editor',
  standalone: true,
  imports: [CommonModule, NgxTiptapModule, AiToolbarComponent, SlashCommandMenuComponent, TableToolbarComponent],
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

        <!-- Image upload -->
        <button
          type="button"
          (click)="imageFileInput.click()"
          class="p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors"
          title="Insertar imagen"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            <circle cx="8.5" cy="8.5" r="1.5"/>
            <polyline points="21 15 16 10 5 21"/>
          </svg>
        </button>
        <input
          #imageFileInput
          type="file"
          accept="image/jpeg,image/png,image/webp"
          (change)="onImageSelected($event)"
          class="hidden"
        />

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
      <div class="relative flex-1 min-h-0 overflow-y-auto">
        <!-- Table toolbar (appears when cursor is inside a table) -->
        <app-table-toolbar [editor]="editor" />

        <div
          tiptapEditor
          [editor]="editor"
          (dragover)="onDragOver($event)"
          (drop)="onDrop($event)"
          class="prose prose-sm max-w-none bg-white p-6 min-h-full focus:outline-none"
        ></div>
      </div>

      <!-- Slash command menu -->
      <app-slash-command-menu
        [commands]="slashFilteredCommands()"
        [visible]="showSlashMenu()"
        [position]="slashMenuPosition()"
        (commandSelected)="onSlashCommandSelect($event)"
        (closed)="showSlashMenu.set(false)"
      />

      <!-- AI Toolbar (bubble menu on text selection) -->
      @if (reportId) {
        <app-ai-toolbar
          [editor]="editor"
          [reportId]="reportId"
          (aiAction)="handleAiAction($event)"
        />
      }
    }
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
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

    /* Ghost text suggestion */
    :host ::ng-deep .ghost-text-suggestion {
      color: #9ca3af;
      font-style: italic;
      pointer-events: none;
      user-select: none;
    }

    /* Editor images */
    :host ::ng-deep .tiptap .editor-image {
      max-width: 100%;
      height: auto;
      border-radius: 0.25rem;
      margin: 0.75rem 0;
    }

    /* Template section styling */
    :host ::ng-deep .tiptap .template-section {
      position: relative;
      margin: 1rem 0;
    }

    :host ::ng-deep .tiptap .template-section-header {
      user-select: none;
      pointer-events: auto;
    }

    :host ::ng-deep .tiptap .template-section-content {
      min-height: 2rem;
    }

    :host ::ng-deep .tiptap .template-section-content p.is-editor-empty:first-child::before {
      content: 'Escriba el contenido de esta sección...';
      float: left;
      color: #9ca3af;
      pointer-events: none;
      height: 0;
    }
  `],
})
export class TiptapEditorComponent implements OnInit, OnDestroy, OnChanges {
  @Input() initialContent: any = null;
  @Input() reportId: string = '';

  @Output() contentChange = new EventEmitter<{ json: any; text: string }>();
  @Output() selectionChange = new EventEmitter<{
    from: number;
    to: number;
    empty: boolean;
  }>();
  @Output() blockDrop = new EventEmitter<{ type: string }>();
  @Output() slashCommandSelect = new EventEmitter<SlashCommand>();

  @ViewChild('imageFileInput') imageFileInput!: ElementRef<HTMLInputElement>;

  editor!: Editor;

  // Slash command menu state
  showSlashMenu = signal(false);
  slashMenuPosition = signal<{ top: number; left: number }>({ top: 0, left: 0 });
  slashQuery = signal('');
  slashFilteredCommands = signal<SlashCommand[]>(filterSlashCommands(''));
  private slashFrom = 0;

  private destroy$ = new Subject<void>();
  private contentUpdate$ = new Subject<void>();
  private autocomplete$ = new Subject<string>();
  private pendingSuggestion: string | null = null;
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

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
        AiParagraph.configure({
          onGenerate: (prompt: string) => this.generateAiParagraph(prompt),
        }),
        PageBreak,
        SessionReference,
        RubricBlock,
        TemplateSection,
        SlashCommands.configure({
          callbacks: {
            onActivate: ({ query, position, from }) => {
              this.slashFrom = from;
              this.slashMenuPosition.set(position);
              this.slashQuery.set(query);
              this.slashFilteredCommands.set(filterSlashCommands(query));
              this.showSlashMenu.set(true);
            },
            onQueryChange: ({ query, from }) => {
              this.slashFrom = from;
              this.slashQuery.set(query);
              this.slashFilteredCommands.set(filterSlashCommands(query));
            },
            onDeactivate: () => {
              this.showSlashMenu.set(false);
              this.slashQuery.set('');
            },
          },
        }),
        Image.configure({
          inline: false,
          allowBase64: false,
          HTMLAttributes: {
            class: 'editor-image',
          },
        }),
        GhostText.configure({
          onAccept: () => this.acceptGhostText(),
          onDismiss: () => { this.pendingSuggestion = null; },
        }),
      ],
      content: this.initialContent || '',
      editorProps: {
        attributes: {
          class: 'tiptap focus:outline-none min-h-[360px]',
        },
      },
      onUpdate: () => {
        this.contentUpdate$.next();
        this.emitAutocompleteText();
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

    // Ghost text autocomplete pipeline
    this.autocomplete$
      .pipe(
        debounceTime(2500),
        filter(text => text.trim().length > 20),
        filter(() => !!this.reportId),
        switchMap(textBefore =>
          this.http.post<ApiResponse<{ suggestion: string }>>(
            `${this.apiUrl}/reports/${this.reportId}/ai/complete`,
            { textBefore }
          ).pipe(catchError(() => of(null)))
        ),
        takeUntil(this.destroy$),
      )
      .subscribe(res => {
        if (res?.data?.suggestion && this.editor) {
          this.pendingSuggestion = res.data.suggestion;
          setGhostText(this.editor, this.pendingSuggestion);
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
    if (
      event.dataTransfer?.types.includes('application/x-block-type') ||
      event.dataTransfer?.types.includes('application/x-context-result') ||
      event.dataTransfer?.types.includes('application/x-image-url')
    ) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    }
  }

  onDrop(event: DragEvent): void {
    const blockType = event.dataTransfer?.getData('application/x-block-type');
    if (blockType) {
      event.preventDefault();
      this.blockDrop.emit({ type: blockType });
      return;
    }

    const imageUrl = event.dataTransfer?.getData('application/x-image-url');
    if (imageUrl) {
      event.preventDefault();
      this.editor?.chain().focus().setImage({ src: imageUrl }).run();
      return;
    }

    const contextJson = event.dataTransfer?.getData('application/x-context-result');
    if (contextJson) {
      event.preventDefault();
      try {
        const result = JSON.parse(contextJson);
        this.insertContextAsReference(result);
      } catch {
        // Ignore malformed data
      }
    }
  }

  private insertContextAsReference(result: any): void {
    if (!this.editor) return;
    this.editor.chain().focus().insertContent({
      type: 'sessionReference',
      attrs: {
        sourceType: result.sourceType || 'session_notes',
        sessionDate: result.sessionDate || null,
        sessionNumber: result.sessionNumber || null,
        instrumentName: result.instrumentName || null,
      },
      content: [{ type: 'text', text: result.contentText || '' }],
    }).run();
  }

  private emitAutocompleteText(): void {
    if (!this.editor || !this.reportId) return;
    const { from, empty } = this.editor.state.selection;
    if (!empty) return;
    // Extract ~200 chars before cursor
    const start = Math.max(0, from - 200);
    const textBeforeCursor = this.editor.state.doc.textBetween(start, from, ' ');
    this.autocomplete$.next(textBeforeCursor);
  }

  private acceptGhostText(): void {
    if (this.pendingSuggestion && this.editor) {
      this.editor.chain().focus().insertContent(this.pendingSuggestion).run();
      this.pendingSuggestion = null;
    }
  }

  onSlashCommandSelect(command: SlashCommand): void {
    this.showSlashMenu.set(false);
    if (!this.editor) return;

    // Delete the '/' character and any query text typed after it
    const from = this.slashFrom;
    const to = this.editor.state.selection.from;
    this.editor.chain().focus().deleteRange({ from, to }).run();

    // Handle built-in editor commands directly
    switch (command.type) {
      case 'heading2':
        this.editor.chain().focus().toggleHeading({ level: 2 }).run();
        return;
      case 'bulletList':
        this.editor.chain().focus().toggleBulletList().run();
        return;
      case 'table3x3':
        this.editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
        return;
      case 'horizontalRule':
        this.editor.chain().focus().setHorizontalRule().run();
        return;
      case 'aiParagraph':
        this.editor.chain().focus().insertAiParagraph().run();
        return;
    }

    // For block types handled by the parent (living-builder), emit the event
    this.slashCommandSelect.emit(command);
    this.blockDrop.emit({ type: command.type });
  }

  handleAiAction(event: AiActionEvent): void {
    if (!this.editor) return;
    const { from, to } = this.editor.state.selection;
    this.editor.chain().focus().deleteRange({ from, to }).insertContentAt(from, event.result).run();
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input?.files?.[0];
    if (!file || !this.editor || !this.reportId) return;

    const formData = new FormData();
    formData.append('file', file);

    this.http.post<ApiResponse<{ url: string }>>(
      `${this.apiUrl}/reports/${this.reportId}/living/upload-image`,
      formData
    ).subscribe({
      next: (res) => {
        if (res?.data?.url) {
          this.editor.chain().focus().setImage({ src: res.data.url, alt: file.name }).run();
        }
      },
    });

    // Reset input so same file can be re-selected
    input.value = '';
  }

  /**
   * Triggers the hidden file input for image upload.
   */
  triggerImageUpload(): void {
    this.imageFileInput?.nativeElement?.click();
  }

  /**
   * Public method for parent components to insert content at the current cursor position.
   * Accepts TipTap-compatible content (JSON nodes, HTML string, or plain text).
   * If the cursor is deeply nested (e.g. inside a list or table), moves it to a
   * top-level position first so that block-level nodes can be inserted.
   */
  insertContent(content: any): void {
    if (!this.editor) return;

    const { state } = this.editor;
    const { $from } = state.selection;

    // If cursor is nested beyond depth 1 (inside lists, tables, etc.),
    // move to the end of the nearest top-level node before inserting.
    if ($from.depth > 1) {
      const topNodePos = $from.start(1);
      const topNode = $from.node(1);
      const afterTopNode = topNodePos + topNode.nodeSize - 1;
      this.editor
        .chain()
        .focus()
        .insertContentAt(afterTopNode, content)
        .run();
    } else {
      this.editor.chain().focus().insertContent(content).run();
    }
  }

  focus(): void {
    this.editor?.commands.focus();
  }

  private generateAiParagraph(prompt: string): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      if (!this.reportId) {
        reject(new Error('No report ID'));
        return;
      }
      this.http
        .post<ApiResponse<{ result: string; durationMs: number }>>(
          `${this.apiUrl}/reports/${this.reportId}/ai/generate-paragraph`,
          { instruction: prompt, contextHint: null }
        )
        .subscribe({
          next: (res) => resolve(res.data.result),
          error: (err) => reject(err),
        });
    });
  }
}
