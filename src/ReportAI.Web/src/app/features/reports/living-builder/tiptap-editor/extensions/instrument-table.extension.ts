import { Node, mergeAttributes } from '@tiptap/core';

export interface InstrumentTableOptions {
  HTMLAttributes: Record<string, any>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    instrumentTable: {
      insertInstrumentTable: (instruments: any[]) => ReturnType;
    };
  }
}

export const InstrumentTable = Node.create<InstrumentTableOptions>({
  name: 'instrumentTable',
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
          const raw = element.getAttribute('data-instruments');
          return raw ? JSON.parse(raw) : [];
        },
        renderHTML: (attributes) => ({
          'data-instruments': JSON.stringify(attributes['data']),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="instrument-table"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const instruments: any[] = node.attrs['data'] || [];
    const tableContent: any[] = [
      [
        'tr',
        {},
        ['th', { class: 'border border-gray-300 px-2 py-1 bg-gray-100 text-left text-xs font-semibold' }, 'Instrumento'],
        ['th', { class: 'border border-gray-300 px-2 py-1 bg-gray-100 text-left text-xs font-semibold' }, 'Resultados'],
        ['th', { class: 'border border-gray-300 px-2 py-1 bg-gray-100 text-left text-xs font-semibold' }, 'Observaciones'],
      ],
    ];

    for (const inst of instruments) {
      const scoresText = inst.scores
        ? Object.entries(inst.scores)
            .map(([k, v]) => `${k}: ${v}`)
            .join(', ')
        : '-';
      tableContent.push([
        'tr',
        {},
        ['td', { class: 'border border-gray-300 px-2 py-1 text-xs font-medium' }, inst.name || '-'],
        ['td', { class: 'border border-gray-300 px-2 py-1 text-xs' }, scoresText],
        ['td', { class: 'border border-gray-300 px-2 py-1 text-xs' }, inst.observations || '-'],
      ]);
    }

    return [
      'div',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        'data-type': 'instrument-table',
        class: 'my-2 not-editable',
      }),
      ['div', { class: 'font-semibold text-gray-800 text-sm mb-1' }, 'Resultados de Instrumentos'],
      [
        'table',
        { class: 'w-full border-collapse border border-gray-300' },
        ...tableContent,
      ],
    ];
  },

  addCommands() {
    return {
      insertInstrumentTable:
        (instruments) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { data: instruments },
          });
        },
    };
  },
});
