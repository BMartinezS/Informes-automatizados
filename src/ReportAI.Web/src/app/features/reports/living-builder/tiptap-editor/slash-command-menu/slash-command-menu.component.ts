import {
  Component,
  Input,
  Output,
  EventEmitter,
  signal,
  computed,
  OnChanges,
  SimpleChanges,
  ElementRef,
  HostListener,
} from '@angular/core';
import { SlashCommand } from '../extensions/slash-commands.extension';

@Component({
  selector: 'app-slash-command-menu',
  standalone: true,
  template: `
    @if (visible && filteredCommands().length > 0) {
      <div
        class="absolute z-50 bg-white rounded-lg shadow-lg border border-gray-200 py-1 w-64 max-h-64 overflow-y-auto"
        [style.top.px]="position.top"
        [style.left.px]="position.left"
        role="listbox"
        aria-label="Comandos disponibles"
      >
        <!-- Header -->
        <div class="px-3 py-1.5 border-b border-gray-100">
          <p class="text-[10px] font-medium text-gray-400 uppercase tracking-wider">
            Comandos
          </p>
        </div>

        <!-- Command list -->
        @for (command of filteredCommands(); track command.type; let idx = $index) {
          <button
            type="button"
            (click)="selectCommand(command)"
            (mouseenter)="selectedIndex.set(idx)"
            [class.bg-gray-100]="idx === selectedIndex()"
            class="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-gray-50 transition-colors"
            role="option"
            [attr.aria-selected]="idx === selectedIndex()"
          >
            <span class="flex-shrink-0 w-8 h-8 rounded-md bg-gray-100 flex items-center justify-center text-base"
                  [class.bg-primary-50]="idx === selectedIndex()">
              {{ command.icon }}
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-sm font-medium text-gray-800 truncate">
                /{{ command.label }}
              </p>
              <p class="text-xs text-gray-400 truncate">
                {{ command.description }}
              </p>
            </div>
          </button>
        }

        <!-- No results -->
        @if (filteredCommands().length === 0) {
          <div class="px-3 py-4 text-center">
            <p class="text-xs text-gray-400">Sin resultados</p>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    :host {
      display: contents;
    }
  `],
})
export class SlashCommandMenuComponent implements OnChanges {
  @Input({ required: true }) commands: SlashCommand[] = [];
  @Input() visible = false;
  @Input() position: { top: number; left: number } = { top: 0, left: 0 };

  @Output() commandSelected = new EventEmitter<SlashCommand>();
  @Output() closed = new EventEmitter<void>();

  selectedIndex = signal(0);
  filteredCommands = computed(() => this.commands);

  constructor(private elementRef: ElementRef) {}

  ngOnChanges(changes: SimpleChanges): void {
    // Reset selection index when the command list changes
    if (changes['commands']) {
      this.selectedIndex.set(0);
    }

    // Reset selection index when menu becomes visible
    if (changes['visible'] && this.visible) {
      this.selectedIndex.set(0);
    }
  }

  @HostListener('document:keydown', ['$event'])
  handleKeydown(event: KeyboardEvent): void {
    if (!this.visible) return;

    const cmds = this.commands;
    if (!cmds.length) return;

    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault();
        event.stopPropagation();
        const nextIdx = (this.selectedIndex() + 1) % cmds.length;
        this.selectedIndex.set(nextIdx);
        this.scrollToSelected();
        break;
      }

      case 'ArrowUp': {
        event.preventDefault();
        event.stopPropagation();
        const prevIdx = (this.selectedIndex() - 1 + cmds.length) % cmds.length;
        this.selectedIndex.set(prevIdx);
        this.scrollToSelected();
        break;
      }

      case 'Enter': {
        event.preventDefault();
        event.stopPropagation();
        const selected = cmds[this.selectedIndex()];
        if (selected) {
          this.selectCommand(selected);
        }
        break;
      }

      case 'Escape': {
        event.preventDefault();
        event.stopPropagation();
        this.closed.emit();
        break;
      }
    }
  }

  selectCommand(command: SlashCommand): void {
    this.commandSelected.emit(command);
  }

  /**
   * Scrolls the selected item into view within the dropdown.
   */
  private scrollToSelected(): void {
    // Use setTimeout to allow DOM to update before scrolling
    setTimeout(() => {
      const container = this.elementRef.nativeElement.querySelector('[role="listbox"]');
      if (!container) return;

      const buttons = container.querySelectorAll('[role="option"]');
      const selectedButton = buttons[this.selectedIndex()];
      if (selectedButton) {
        selectedButton.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });
  }
}
