import { Node, mergeAttributes } from '@tiptap/core';

export interface ObjectiveSummaryOptions {
  HTMLAttributes: Record<string, any>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    objectiveSummary: {
      insertObjectiveSummary: (objectives: any[]) => ReturnType;
    };
  }
}

export const ObjectiveSummary = Node.create<ObjectiveSummaryOptions>({
  name: 'objectiveSummary',
  group: 'block',
  atom: true,
  draggable: true,

  addOptions() {
    return {
      HTMLAttributes: {},
    };
  },

  addAttributes() {
    return {
      data: {
        default: [],
        parseHTML: (element) => {
          const raw = element.getAttribute('data-objectives');
          return raw ? JSON.parse(raw) : [];
        },
        renderHTML: (attributes) => ({
          'data-objectives': JSON.stringify(attributes['data']),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="objective-summary"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const objectives: any[] = node.attrs['data'] || [];
    const items: any[] = objectives.map((obj) => [
      'li',
      { class: 'text-xs text-green-800 py-0.5' },
      `${obj.description} (${obj.type}) — ${obj.status}`,
    ]);

    return [
      'div',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        'data-type': 'objective-summary',
        class:
          'border border-green-200 bg-green-50 rounded-lg p-3 my-2 not-editable',
      }),
      ['div', { class: 'font-semibold text-green-800 text-sm mb-1' }, 'Objetivos Activos'],
      items.length > 0
        ? ['ul', { class: 'list-disc list-inside' }, ...items]
        : ['p', { class: 'text-xs text-green-600' }, 'Sin objetivos activos'],
    ];
  },

  addCommands() {
    return {
      insertObjectiveSummary:
        (objectives) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { data: objectives },
          });
        },
    };
  },
});
