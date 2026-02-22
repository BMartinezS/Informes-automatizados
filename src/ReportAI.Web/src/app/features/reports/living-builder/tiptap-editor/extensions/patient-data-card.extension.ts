import { Node, mergeAttributes } from '@tiptap/core';

export interface PatientDataCardOptions {
  HTMLAttributes: Record<string, any>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    patientDataCard: {
      insertPatientDataCard: (data: Record<string, any>) => ReturnType;
    };
  }
}

export const PatientDataCard = Node.create<PatientDataCardOptions>({
  name: 'patientDataCard',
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
        default: {},
        parseHTML: (element) => {
          const raw = element.getAttribute('data-patient');
          return raw ? JSON.parse(raw) : {};
        },
        renderHTML: (attributes) => ({
          'data-patient': JSON.stringify(attributes['data']),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="patient-data-card"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        'data-type': 'patient-data-card',
        class:
          'border border-blue-200 bg-blue-50 rounded-lg p-3 my-2 text-sm not-editable',
      }),
      ['div', { class: 'font-semibold text-blue-800 mb-1' }, 'Datos del Paciente'],
      [
        'div',
        { class: 'text-blue-700 text-xs whitespace-pre-wrap' },
        formatPatientData(node.attrs['data']),
      ],
    ];
  },

  addCommands() {
    return {
      insertPatientDataCard:
        (data) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { data },
          });
        },
    };
  },
});

function formatPatientData(data: Record<string, any>): string {
  if (!data || Object.keys(data).length === 0) return 'Sin datos';
  const lines: string[] = [];
  if (data['initials']) lines.push(`Iniciales: ${data['initials']}`);
  if (data['code']) lines.push(`Codigo: ${data['code']}`);
  if (data['diagnosisPrimary']) lines.push(`Diagnostico: ${data['diagnosisPrimary']}`);
  if (data['status']) lines.push(`Estado: ${data['status']}`);
  if (data['intakeDate']) lines.push(`Ingreso: ${data['intakeDate']}`);
  return lines.join('\n') || 'Sin datos';
}
