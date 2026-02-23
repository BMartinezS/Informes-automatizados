import { Node, mergeAttributes } from '@tiptap/core';

export interface RubricBlockAttrs {
  instrumentId: string;
  instrumentName: string;
  scores: Record<string, any> | null;
  mode: 'filled' | 'template';
  subscales: string; // JSON string of subscale names
}

export const RubricBlock = Node.create({
  name: 'rubricBlock',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      instrumentId: { default: '' },
      instrumentName: { default: '' },
      scores: { default: null },
      mode: { default: 'template' },
      subscales: { default: '[]' },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-rubric-block]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const attrs = mergeAttributes(HTMLAttributes, {
      'data-rubric-block': '',
      class: 'rubric-block',
    });

    const rawAttrs = HTMLAttributes as Record<string, any>;
    const name = rawAttrs['instrumentName'] || 'Rubrica';
    const mode = rawAttrs['mode'] || 'template';
    const scores = rawAttrs['scores'];
    let subscaleNames: string[] = [];
    try {
      subscaleNames = JSON.parse(rawAttrs['subscales'] || '[]');
    } catch {
      subscaleNames = [];
    }

    // Build the table content
    const rows: string[][] = [];

    if (mode === 'filled' && scores) {
      const scoreData = typeof scores === 'string' ? JSON.parse(scores) : scores;
      for (const key of Object.keys(scoreData)) {
        const val = scoreData[key];
        const puntaje = typeof val === 'object' ? (val.raw ?? val.score ?? '-') : val;
        const percentil = typeof val === 'object' ? (val.percentile ?? '-') : '-';
        const interp = typeof val === 'object' ? (val.interpretation ?? '-') : '-';
        rows.push([key, String(puntaje), String(percentil), interp]);
      }
    } else {
      // Template mode: empty rows for each subscale
      for (const sub of subscaleNames) {
        rows.push([sub, '', '', '']);
      }
      if (rows.length === 0) {
        rows.push(['Subescala 1', '', '', '']);
        rows.push(['Subescala 2', '', '', '']);
        rows.push(['Subescala 3', '', '', '']);
      }
    }

    const headerRow = '<tr><th>Subescala</th><th>Puntaje</th><th>Percentil</th><th>Interpretacion</th></tr>';
    const bodyRows = rows.map(
      r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`
    ).join('');

    const modeLabel = mode === 'filled'
      ? '<span style="color: #16a34a; font-size: 10px;">Con datos</span>'
      : '<span style="color: #d97706; font-size: 10px;">Plantilla editable</span>';

    const inner = `
      <div style="border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; margin: 0.75rem 0;">
        <div style="background: #f0fdf4; padding: 8px 12px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #e5e7eb;">
          <span style="font-weight: 600; font-size: 13px; color: #166534;">\u{1F4D0} ${name}</span>
          ${modeLabel}
        </div>
        <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
          <thead style="background: #f9fafb;">${headerRow}</thead>
          <tbody>${bodyRows}</tbody>
        </table>
      </div>
    `;

    return ['div', attrs, ['div', { style: 'pointer-events: none;' }, inner]];
  },
});
