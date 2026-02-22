import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export interface GhostTextOptions {
  suggestion: string;
  onAccept: () => void;
  onDismiss: () => void;
}

const ghostTextPluginKey = new PluginKey('ghostText');

export const GhostText = Extension.create<GhostTextOptions>({
  name: 'ghostText',

  addOptions() {
    return {
      suggestion: '',
      onAccept: () => {},
      onDismiss: () => {},
    };
  },

  addProseMirrorPlugins() {
    const extension = this;

    return [
      new Plugin({
        key: ghostTextPluginKey,
        state: {
          init() {
            return DecorationSet.empty;
          },
          apply(tr, decorationSet) {
            const suggestion = tr.getMeta(ghostTextPluginKey);

            if (suggestion === null) {
              return DecorationSet.empty;
            }

            if (typeof suggestion === 'string' && suggestion.length > 0) {
              const { from } = tr.selection;
              const widget = Decoration.widget(from, () => {
                const span = document.createElement('span');
                span.textContent = suggestion;
                span.className = 'ghost-text-suggestion';
                span.style.cssText =
                  'color: #9ca3af; font-style: italic; pointer-events: none; user-select: none;';
                return span;
              });
              return DecorationSet.create(tr.doc, [widget]);
            }

            return decorationSet.map(tr.mapping, tr.doc);
          },
        },
        props: {
          decorations(state) {
            return this.getState(state);
          },
          handleKeyDown(view, event) {
            const state = this.getState(view.state);
            if (!state || state === DecorationSet.empty) return false;

            if (event.key === 'Tab') {
              event.preventDefault();
              extension.options.onAccept();
              // Clear the ghost text
              const tr = view.state.tr.setMeta(ghostTextPluginKey, null);
              view.dispatch(tr);
              return true;
            }

            if (event.key === 'Escape') {
              extension.options.onDismiss();
              const tr = view.state.tr.setMeta(ghostTextPluginKey, null);
              view.dispatch(tr);
              return true;
            }

            // Any other key dismisses
            if (event.key.length === 1) {
              const tr = view.state.tr.setMeta(ghostTextPluginKey, null);
              view.dispatch(tr);
            }

            return false;
          },
        },
      }),
    ];
  },
});

/**
 * Helper to set/clear ghost text suggestion on the editor.
 */
export function setGhostText(editor: any, suggestion: string | null): void {
  const tr = editor.state.tr.setMeta(ghostTextPluginKey, suggestion);
  editor.view.dispatch(tr);
}
