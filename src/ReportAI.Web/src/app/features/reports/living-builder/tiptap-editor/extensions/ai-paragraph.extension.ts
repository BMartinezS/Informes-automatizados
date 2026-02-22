import { Node, mergeAttributes } from '@tiptap/core';

export interface AiParagraphOptions {
  HTMLAttributes: Record<string, any>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    aiParagraph: {
      insertAiParagraph: (content: string) => ReturnType;
    };
  }
}

export const AiParagraph = Node.create<AiParagraphOptions>({
  name: 'aiParagraph',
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
      generated: {
        default: true,
        parseHTML: (element) => element.getAttribute('data-generated') === 'true',
        renderHTML: (attributes) => ({
          'data-generated': attributes['generated'] ? 'true' : 'false',
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="ai-paragraph"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        'data-type': 'ai-paragraph',
        class:
          'border-l-2 border-purple-300 bg-purple-50/50 pl-3 py-1 my-1 rounded-r',
      }),
      0,
    ];
  },

  addCommands() {
    return {
      insertAiParagraph:
        (content) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { generated: true },
            content: [{ type: 'text', text: content }],
          });
        },
    };
  },
});
