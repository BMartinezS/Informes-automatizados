import { Node, mergeAttributes } from '@tiptap/core';

export interface SessionReferenceOptions {
  HTMLAttributes: Record<string, any>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    sessionReference: {
      setSessionReference: (attrs: {
        sourceType: string;
        sessionDate?: string;
        sessionNumber?: number;
        instrumentName?: string;
      }) => ReturnType;
    };
  }
}

export const SessionReference = Node.create<SessionReferenceOptions>({
  name: 'sessionReference',
  group: 'block',
  content: 'inline*',
  draggable: true,

  addOptions() {
    return {
      HTMLAttributes: {},
    };
  },

  addAttributes() {
    return {
      sourceType: {
        default: 'session_notes',
        parseHTML: (el) => el.getAttribute('data-source-type'),
        renderHTML: (attrs) => ({ 'data-source-type': attrs['sourceType'] }),
      },
      sessionDate: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-session-date'),
        renderHTML: (attrs) => attrs['sessionDate'] ? { 'data-session-date': attrs['sessionDate'] } : {},
      },
      sessionNumber: {
        default: null,
        parseHTML: (el) => {
          const val = el.getAttribute('data-session-number');
          return val ? parseInt(val, 10) : null;
        },
        renderHTML: (attrs) => attrs['sessionNumber'] != null ? { 'data-session-number': String(attrs['sessionNumber']) } : {},
      },
      instrumentName: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-instrument-name'),
        renderHTML: (attrs) => attrs['instrumentName'] ? { 'data-instrument-name': attrs['instrumentName'] } : {},
      },
    };
  },

  parseHTML() {
    return [
      { tag: 'div[data-type="session-reference"]' },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const attrs = mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
      'data-type': 'session-reference',
    });

    // Build attribution header
    const parts: string[] = [];
    if (attrs['data-session-number']) {
      parts.push(`Sesion #${attrs['data-session-number']}`);
    }
    if (attrs['data-session-date']) {
      parts.push(attrs['data-session-date']);
    }
    if (attrs['data-instrument-name']) {
      parts.push(attrs['data-instrument-name']);
    }

    const sourceColors: Record<string, string> = {
      session_notes: '#3b82f6',
      instrument_result: '#8b5cf6',
      objective: '#22c55e',
      report_section: '#6b7280',
    };
    const borderColor = sourceColors[attrs['data-source-type']] || '#6b7280';

    const headerText = parts.join(' — ') || 'Referencia';

    return [
      'div',
      {
        ...attrs,
        style: `border-left: 3px solid ${borderColor}; padding: 0.5rem 0.75rem; margin: 0.75rem 0; background: #f9fafb; border-radius: 0 0.25rem 0.25rem 0;`,
      },
      [
        'div',
        {
          style: 'font-size: 0.7rem; color: #9ca3af; font-style: italic; margin-bottom: 0.25rem;',
          contenteditable: 'false',
        },
        headerText,
      ],
      ['div', { style: 'font-size: 0.875rem;' }, 0],
    ];
  },

  addCommands() {
    return {
      setSessionReference:
        (attrs) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs,
          });
        },
    };
  },
});
