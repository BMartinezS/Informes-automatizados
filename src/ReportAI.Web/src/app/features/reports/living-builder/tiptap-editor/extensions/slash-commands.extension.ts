import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';

// --- Slash command types and data ---

export interface SlashCommand {
  type: string;
  label: string;
  description: string;
  icon: string;
}

export const SLASH_COMMANDS: SlashCommand[] = [
  { type: 'patientDataCard', label: 'datos-paciente', description: 'Inserta ficha del paciente', icon: '\u{1F464}' },
  { type: 'instrumentTable', label: 'tabla-instrumentos', description: 'Inserta tabla de instrumentos', icon: '\u{1F4CA}' },
  { type: 'objectiveSummary', label: 'objetivos', description: 'Inserta resumen de objetivos', icon: '\u{1F3AF}' },
  { type: 'aiParagraph', label: 'ia-generar', description: 'Genera parrafo con IA', icon: '\u2728' },
  { type: 'horizontalRule', label: 'separador', description: 'Inserta linea horizontal', icon: '\u2500' },
  { type: 'pageBreak', label: 'salto-pagina', description: 'Inserta salto de pagina', icon: '\u{1F4C4}' },
  { type: 'heading2', label: 'encabezado', description: 'Inserta encabezado nivel 2', icon: '\u{1F524}' },
  { type: 'bulletList', label: 'lista', description: 'Inserta lista con vinetas', icon: '\u{1F4CB}' },
  { type: 'table3x3', label: 'tabla', description: 'Inserta tabla 3x3', icon: '\u{1F5C2}' },
  { type: 'sessionReference', label: 'referencia-sesion', description: 'Referencia a sesion del contexto', icon: '\u{1F4C5}' },
  { type: 'rubricBlock', label: 'rubrica', description: 'Inserta rubrica de instrumento', icon: '\u{1F4D0}' },
];

/**
 * Filters the available slash commands by a query string.
 * Matches against label and description (case-insensitive).
 */
export function filterSlashCommands(query: string): SlashCommand[] {
  if (!query) return SLASH_COMMANDS;

  const normalized = query.toLowerCase().trim();
  return SLASH_COMMANDS.filter(
    (cmd) =>
      cmd.label.toLowerCase().includes(normalized) ||
      cmd.description.toLowerCase().includes(normalized) ||
      cmd.type.toLowerCase().includes(normalized)
  );
}

// --- Slash command callback types ---

export interface SlashCommandCallbacks {
  /** Called when the slash menu should be shown */
  onActivate: (params: { query: string; position: { top: number; left: number }; from: number }) => void;
  /** Called when the query text changes (characters typed after '/') */
  onQueryChange: (params: { query: string; from: number }) => void;
  /** Called when the slash menu should be hidden */
  onDeactivate: () => void;
}

// --- TipTap Extension ---

export interface SlashCommandsOptions {
  callbacks: SlashCommandCallbacks;
}

const SLASH_PLUGIN_KEY = new PluginKey('slashCommands');

export const SlashCommands = Extension.create<SlashCommandsOptions>({
  name: 'slashCommands',

  addOptions() {
    return {
      callbacks: {
        onActivate: () => {},
        onQueryChange: () => {},
        onDeactivate: () => {},
      },
    };
  },

  addProseMirrorPlugins() {
    const callbacks = this.options.callbacks;

    return [
      new Plugin({
        key: SLASH_PLUGIN_KEY,

        state: {
          init() {
            return {
              active: false,
              query: '',
              from: 0,
            };
          },
          apply(tr, prev) {
            const meta = tr.getMeta(SLASH_PLUGIN_KEY);
            if (meta) {
              return meta;
            }
            // If the document changed while slash menu is active, keep tracking
            if (prev.active && tr.docChanged) {
              return { ...prev };
            }
            return prev;
          },
        },

        props: {
          handleKeyDown(view, event) {
            const pluginState = SLASH_PLUGIN_KEY.getState(view.state);

            // When the slash menu is active, handle navigation keys
            if (pluginState?.active) {
              if (event.key === 'Escape') {
                view.dispatch(
                  view.state.tr.setMeta(SLASH_PLUGIN_KEY, {
                    active: false,
                    query: '',
                    from: 0,
                  })
                );
                callbacks.onDeactivate();
                return true;
              }

              // Let ArrowUp, ArrowDown, and Enter propagate to the menu component
              if (event.key === 'ArrowUp' || event.key === 'ArrowDown' || event.key === 'Enter') {
                // These keys are handled by the slash-command-menu component via HostListener
                return false;
              }

              if (event.key === 'Backspace') {
                const newQuery = pluginState.query.slice(0, -1);
                // If we've deleted back past the '/', close the menu
                if (newQuery.length === 0) {
                  // Let prosemirror handle the backspace to delete the '/'
                  // but check after if we should close
                  setTimeout(() => {
                    // Re-check: the '/' itself will be deleted by the next keystroke handling
                    const state = SLASH_PLUGIN_KEY.getState(view.state);
                    if (state?.active && state.query === '') {
                      view.dispatch(
                        view.state.tr.setMeta(SLASH_PLUGIN_KEY, {
                          active: false,
                          query: '',
                          from: 0,
                        })
                      );
                      callbacks.onDeactivate();
                    }
                  });
                } else {
                  view.dispatch(
                    view.state.tr.setMeta(SLASH_PLUGIN_KEY, {
                      ...pluginState,
                      query: newQuery,
                    })
                  );
                  callbacks.onQueryChange({ query: newQuery, from: pluginState.from });
                }
                return false;
              }

              // If a printable character is typed, append to query
              if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
                const newQuery = pluginState.query + event.key;
                view.dispatch(
                  view.state.tr.setMeta(SLASH_PLUGIN_KEY, {
                    ...pluginState,
                    query: newQuery,
                  })
                );
                callbacks.onQueryChange({ query: newQuery, from: pluginState.from });
                return false;
              }

              // Space closes the menu
              if (event.key === ' ') {
                view.dispatch(
                  view.state.tr.setMeta(SLASH_PLUGIN_KEY, {
                    active: false,
                    query: '',
                    from: 0,
                  })
                );
                callbacks.onDeactivate();
                return false;
              }
            }

            // Detect '/' typed at the start of a line or after whitespace
            if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
              const { $from } = view.state.selection;
              const textBefore = $from.parent.textBetween(0, $from.parentOffset, undefined, '\ufffc');
              const isStartOfLine = $from.parentOffset === 0;
              const isAfterWhitespace = textBefore.length > 0 && /\s$/.test(textBefore);

              if (isStartOfLine || isAfterWhitespace) {
                // Calculate the position to show the menu
                const coords = view.coordsAtPos($from.pos);
                const editorRect = view.dom.getBoundingClientRect();

                const position = {
                  top: coords.bottom - editorRect.top,
                  left: coords.left - editorRect.left,
                };

                const from = $from.pos;

                // Activate the slash menu after the '/' is inserted
                setTimeout(() => {
                  view.dispatch(
                    view.state.tr.setMeta(SLASH_PLUGIN_KEY, {
                      active: true,
                      query: '',
                      from,
                    })
                  );
                  callbacks.onActivate({ query: '', position, from });
                });
              }
            }

            return false;
          },
        },
      }),
    ];
  },
});

/**
 * Returns the ProseMirror PluginKey for external access to plugin state.
 */
export function getSlashPluginKey(): PluginKey {
  return SLASH_PLUGIN_KEY;
}
