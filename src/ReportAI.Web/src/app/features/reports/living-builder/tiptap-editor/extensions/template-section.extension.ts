import { Node, mergeAttributes } from '@tiptap/core';

export type TemplateSectionStatus = 'empty' | 'editing' | 'confirmed';

export interface TemplateSectionAttrs {
  key: string;
  title: string;
  required: boolean;
  aiGenerated: boolean;
  status: TemplateSectionStatus;
}

export interface TemplateSectionOptions {
  HTMLAttributes: Record<string, any>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    templateSection: {
      insertTemplateSection: (attrs: Partial<TemplateSectionAttrs>) => ReturnType;
      setTemplateSectionStatus: (key: string, status: TemplateSectionStatus) => ReturnType;
    };
  }
}

const statusColors: Record<TemplateSectionStatus, { border: string; bg: string; badge: string; badgeText: string }> = {
  empty: { border: 'border-l-gray-300', bg: 'bg-gray-50/50', badge: 'bg-gray-100 text-gray-500', badgeText: 'Vacía' },
  editing: { border: 'border-l-yellow-400', bg: 'bg-yellow-50/30', badge: 'bg-yellow-100 text-yellow-700', badgeText: 'Editando' },
  confirmed: { border: 'border-l-green-500', bg: 'bg-green-50/30', badge: 'bg-green-100 text-green-700', badgeText: 'Confirmada' },
};

export const TemplateSection = Node.create<TemplateSectionOptions>({
  name: 'templateSection',
  group: 'block',
  content: 'block+',
  defining: true,
  draggable: false,

  addOptions() {
    return {
      HTMLAttributes: {},
    };
  },

  addAttributes() {
    return {
      key: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-section-key') || '',
        renderHTML: (attrs) => ({ 'data-section-key': attrs['key'] }),
      },
      title: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-section-title') || '',
        renderHTML: (attrs) => ({ 'data-section-title': attrs['title'] }),
      },
      required: {
        default: false,
        parseHTML: (el) => el.getAttribute('data-section-required') === 'true',
        renderHTML: (attrs) => ({ 'data-section-required': String(attrs['required']) }),
      },
      aiGenerated: {
        default: false,
        parseHTML: (el) => el.getAttribute('data-section-ai') === 'true',
        renderHTML: (attrs) => ({ 'data-section-ai': String(attrs['aiGenerated']) }),
      },
      status: {
        default: 'empty' as TemplateSectionStatus,
        parseHTML: (el) => (el.getAttribute('data-section-status') as TemplateSectionStatus) || 'empty',
        renderHTML: (attrs) => ({ 'data-section-status': attrs['status'] }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="template-section"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const status = (node.attrs['status'] as TemplateSectionStatus) || 'empty';
    const colors = statusColors[status];
    const title = node.attrs['title'] || 'Sección';
    const required = node.attrs['required'];
    const aiGenerated = node.attrs['aiGenerated'];

    return [
      'div',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        'data-type': 'template-section',
        class: `template-section border-l-4 ${colors.border} ${colors.bg} rounded-r-lg my-4 px-4 py-3`,
      }),
      // Header (non-editable)
      [
        'div',
        {
          class: 'template-section-header flex items-center gap-2 mb-2 select-none',
          contenteditable: 'false',
        },
        ['h3', { class: 'text-sm font-semibold text-gray-700 flex-1' }, title],
        ...(required ? [['span', { class: 'text-xs text-red-400' }, '*']] : []),
        ...(aiGenerated ? [['span', { class: 'text-xs px-1.5 py-0.5 rounded bg-purple-100 text-purple-600' }, 'AI']] : []),
        ['span', { class: `text-xs px-1.5 py-0.5 rounded ${colors.badge}` }, colors.badgeText],
      ],
      // Editable content area
      ['div', { class: 'template-section-content' }, 0],
    ];
  },

  addCommands() {
    return {
      insertTemplateSection:
        (attrs) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs,
            content: [{ type: 'paragraph' }],
          });
        },

      setTemplateSectionStatus:
        (key, status) =>
        ({ tr, state, dispatch }) => {
          let found = false;
          state.doc.descendants((node, pos): boolean => {
            if (node.type.name === this.name && node.attrs['key'] === key) {
              if (dispatch) {
                tr.setNodeMarkup(pos, undefined, { ...node.attrs, status });
              }
              found = true;
              return false;
            }
            return true;
          });
          return found;
        },
    };
  },

  addKeyboardRules() {
    return [];
  },
});
