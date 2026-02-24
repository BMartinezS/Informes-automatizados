import { Node, mergeAttributes } from '@tiptap/core';

export interface AiParagraphOptions {
  onGenerate: (prompt: string) => Promise<string>;
}

interface AiParagraphAttrs {
  prompt: string;
  status: 'idle' | 'loading' | 'done' | 'error';
  result: string;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    aiParagraph: {
      insertAiParagraph: () => ReturnType;
    };
  }
}

export const AiParagraph = Node.create<AiParagraphOptions>({
  name: 'aiParagraph',
  group: 'block',
  atom: true,
  draggable: false,

  addOptions() {
    return {
      onGenerate: async () => '',
    };
  },

  addAttributes() {
    return {
      prompt: { default: '' },
      status: { default: 'idle' }, // idle | loading | done | error
      result: { default: '' },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="ai-paragraph"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'ai-paragraph',
        class: 'ai-paragraph-block',
      }),
    ];
  },

  addNodeView() {
    const extension = this;

    return ({ node, getPos, editor }) => {
      const dom = document.createElement('div');
      dom.className =
        'ai-paragraph-block border-l-2 border-purple-400 bg-purple-50/60 rounded-r-lg my-2 overflow-hidden';
      dom.setAttribute('data-type', 'ai-paragraph');
      dom.contentEditable = 'false';

      let currentNode = node;
      let currentAttrs: AiParagraphAttrs = {
        prompt: node.attrs['prompt'] || '',
        status: node.attrs['status'] || 'idle',
        result: node.attrs['result'] || '',
      };
      let inputEl: HTMLInputElement | null = null;

      const updateNodeAttrs = (newAttrs: Partial<AiParagraphAttrs>) => {
        const pos = getPos();
        if (typeof pos !== 'number') return;
        currentAttrs = { ...currentAttrs, ...newAttrs };
        editor.view.dispatch(
          editor.state.tr.setNodeMarkup(pos, undefined, { ...currentAttrs })
        );
      };

      const deleteNode = () => {
        const pos = getPos();
        if (typeof pos !== 'number') return;
        editor
          .chain()
          .focus()
          .deleteRange({ from: pos, to: pos + currentNode.nodeSize })
          .run();
      };

      const replaceWithParagraphs = (text: string) => {
        const pos = getPos();
        if (typeof pos !== 'number') return;
        const paragraphs = text
          .split('\n\n')
          .filter((p) => p.trim())
          .map((p) =>
            editor.schema.nodeFromJSON({
              type: 'paragraph',
              content: [{ type: 'text', text: p.trim() }],
            })
          );
        if (paragraphs.length === 0) {
          deleteNode();
          return;
        }
        const tr = editor.state.tr;
        tr.replaceWith(pos, pos + currentNode.nodeSize, paragraphs);
        editor.view.dispatch(tr);
        editor.commands.focus();
      };

      const triggerGenerate = async (prompt: string) => {
        if (!prompt.trim()) return;
        updateNodeAttrs({ prompt, status: 'loading' });
        try {
          const result = await extension.options.onGenerate(prompt);
          // Check the node still exists at the same position
          const pos = getPos();
          if (typeof pos !== 'number') return;
          updateNodeAttrs({ status: 'done', result });
        } catch {
          const pos = getPos();
          if (typeof pos !== 'number') return;
          updateNodeAttrs({ status: 'error' });
        }
      };

      const renderIdle = () => {
        const wrapper = document.createElement('div');
        wrapper.className = 'flex items-center gap-2 px-3 py-2.5';

        // AI sparkle icon
        const icon = document.createElement('div');
        icon.className = 'flex-shrink-0 text-purple-500';
        icon.innerHTML =
          '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">' +
          '<path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z"/>' +
          '</svg>';

        inputEl = document.createElement('input');
        inputEl.type = 'text';
        inputEl.placeholder =
          'Ej: "Describe la evolución del paciente en las últimas sesiones"';
        inputEl.className =
          'flex-1 bg-transparent text-sm text-gray-700 placeholder-gray-400 outline-none border-none';
        inputEl.value = currentAttrs.prompt || '';
        inputEl.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            e.stopPropagation();
            triggerGenerate(inputEl!.value);
          }
          if (e.key === 'Escape') {
            e.preventDefault();
            deleteNode();
          }
        });

        const btn = document.createElement('button');
        btn.className =
          'flex-shrink-0 inline-flex items-center gap-1 px-3 py-1 bg-purple-600 text-white text-xs font-medium rounded-md hover:bg-purple-700 transition-colors';
        btn.innerHTML =
          '<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5">' +
          '<path stroke-linecap="round" stroke-linejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z"/>' +
          '</svg>' +
          '<span>Generar</span>';
        btn.addEventListener('click', () => {
          if (inputEl) triggerGenerate(inputEl.value);
        });

        const hint = document.createElement('span');
        hint.className = 'flex-shrink-0 text-[10px] text-gray-400 hidden sm:inline';
        hint.textContent = 'Enter ↵';

        wrapper.appendChild(icon);
        wrapper.appendChild(inputEl);
        wrapper.appendChild(hint);
        wrapper.appendChild(btn);
        dom.appendChild(wrapper);

        // Auto-focus after a tick
        setTimeout(() => inputEl?.focus(), 10);
      };

      const renderLoading = () => {
        const wrapper = document.createElement('div');
        wrapper.className = 'px-3 py-3 flex items-center gap-3';

        const spinner = document.createElement('div');
        spinner.className = 'flex-shrink-0';
        spinner.innerHTML =
          '<svg class="animate-spin h-4 w-4 text-purple-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">' +
          '<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>' +
          '<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>' +
          '</svg>';

        const label = document.createElement('span');
        label.className = 'text-sm text-purple-600 italic';
        const promptPreview =
          currentAttrs.prompt.length > 60
            ? currentAttrs.prompt.substring(0, 60) + '...'
            : currentAttrs.prompt;
        label.textContent = `Generando: "${promptPreview}"`;

        wrapper.appendChild(spinner);
        wrapper.appendChild(label);
        dom.appendChild(wrapper);
      };

      const renderDone = () => {
        const container = document.createElement('div');
        container.className = 'px-3 pt-2.5 pb-2';

        // Prompt label
        const promptLabel = document.createElement('div');
        promptLabel.className =
          'text-[10px] text-purple-400 uppercase tracking-wider font-medium mb-1.5';
        promptLabel.textContent = currentAttrs.prompt;
        container.appendChild(promptLabel);

        // Result text
        const resultEl = document.createElement('div');
        resultEl.className =
          'text-sm text-gray-800 leading-relaxed whitespace-pre-wrap';
        resultEl.textContent = currentAttrs.result;
        container.appendChild(resultEl);

        // Action buttons
        const actions = document.createElement('div');
        actions.className =
          'flex items-center gap-2 mt-2.5 pt-2 border-t border-purple-200/50';

        const acceptBtn = document.createElement('button');
        acceptBtn.className =
          'inline-flex items-center gap-1 px-3 py-1 bg-green-600 text-white text-xs font-medium rounded-md hover:bg-green-700 transition-colors';
        acceptBtn.innerHTML =
          '<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5">' +
          '<path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"/>' +
          '</svg>' +
          '<span>Aceptar</span>';
        acceptBtn.addEventListener('click', () => {
          replaceWithParagraphs(currentAttrs.result);
        });

        const regenBtn = document.createElement('button');
        regenBtn.className =
          'inline-flex items-center gap-1 px-3 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded-md hover:bg-purple-200 transition-colors';
        regenBtn.innerHTML =
          '<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">' +
          '<path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182"/>' +
          '</svg>' +
          '<span>Regenerar</span>';
        regenBtn.addEventListener('click', () => {
          triggerGenerate(currentAttrs.prompt);
        });

        const discardBtn = document.createElement('button');
        discardBtn.className =
          'px-3 py-1 text-gray-400 text-xs hover:text-gray-600 transition-colors';
        discardBtn.textContent = 'Descartar';
        discardBtn.addEventListener('click', () => deleteNode());

        actions.appendChild(acceptBtn);
        actions.appendChild(regenBtn);
        actions.appendChild(discardBtn);
        container.appendChild(actions);
        dom.appendChild(container);
      };

      const renderError = () => {
        const wrapper = document.createElement('div');
        wrapper.className = 'px-3 py-2.5 flex items-center gap-2';

        const icon = document.createElement('span');
        icon.className = 'text-red-500 flex-shrink-0';
        icon.innerHTML =
          '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">' +
          '<path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/>' +
          '</svg>';

        const text = document.createElement('span');
        text.className = 'text-sm text-red-600';
        text.textContent = 'Error al generar.';

        const retryBtn = document.createElement('button');
        retryBtn.className =
          'text-sm text-purple-600 hover:text-purple-800 font-medium underline ml-1';
        retryBtn.textContent = 'Reintentar';
        retryBtn.addEventListener('click', () => {
          triggerGenerate(currentAttrs.prompt);
        });

        const discardBtn = document.createElement('button');
        discardBtn.className =
          'text-sm text-gray-400 hover:text-gray-600 ml-2';
        discardBtn.textContent = 'Descartar';
        discardBtn.addEventListener('click', () => deleteNode());

        wrapper.appendChild(icon);
        wrapper.appendChild(text);
        wrapper.appendChild(retryBtn);
        wrapper.appendChild(discardBtn);
        dom.appendChild(wrapper);
      };

      const render = () => {
        dom.innerHTML = '';
        switch (currentAttrs.status) {
          case 'loading':
            renderLoading();
            break;
          case 'done':
            renderDone();
            break;
          case 'error':
            renderError();
            break;
          default:
            renderIdle();
            break;
        }
      };

      render();

      return {
        dom,
        update(updatedNode) {
          if (updatedNode.type.name !== 'aiParagraph') return false;
          currentNode = updatedNode;
          currentAttrs = {
            prompt: updatedNode.attrs['prompt'] || '',
            status: updatedNode.attrs['status'] || 'idle',
            result: updatedNode.attrs['result'] || '',
          };
          render();
          return true;
        },
        stopEvent() {
          // Handle all events inside the node ourselves
          return true;
        },
        ignoreMutation() {
          return true;
        },
        destroy() {
          inputEl = null;
        },
      };
    };
  },

  addCommands() {
    return {
      insertAiParagraph:
        () =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { prompt: '', status: 'idle', result: '' },
          });
        },
    };
  },
});
