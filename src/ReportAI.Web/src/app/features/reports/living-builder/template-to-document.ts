import { TemplateDetailDto, TemplateSection } from '../../../core/services/template.service';
import { BuilderContextDto } from '../../../core/services/report-builder.service';

export interface TipTapNode {
  type: string;
  attrs?: Record<string, any>;
  content?: TipTapNode[];
  text?: string;
}

/**
 * Builds the initial TipTap document JSON from a template and context.
 * Each template section becomes a `templateSection` node with an empty paragraph inside.
 * Special handling for 'datos_paciente' section: auto-fills with PatientDataCard.
 */
export function buildInitialDocument(
  template: TemplateDetailDto,
  context: BuilderContextDto | null
): TipTapNode {
  const sections = template.sections?.sections || [];

  const content: TipTapNode[] = sections.map((section) =>
    buildSectionNode(section, context)
  );

  // Fallback: if template has no sections, create a single empty paragraph
  if (content.length === 0) {
    content.push({ type: 'paragraph' });
  }

  return {
    type: 'doc',
    content,
  };
}

function buildSectionNode(
  section: TemplateSection,
  context: BuilderContextDto | null
): TipTapNode {
  const innerContent = buildSectionContent(section, context);

  return {
    type: 'templateSection',
    attrs: {
      key: section.key,
      title: section.title,
      required: section.required,
      aiGenerated: section.ai_generated,
      status: innerContent.length > 0 && hasRealContent(innerContent) ? 'editing' : 'empty',
    },
    content: innerContent.length > 0 ? innerContent : [{ type: 'paragraph' }],
  };
}

function buildSectionContent(
  section: TemplateSection,
  context: BuilderContextDto | null
): TipTapNode[] {
  // Auto-fill patient data section
  if (section.key === 'datos_paciente' && context?.patient) {
    return [
      {
        type: 'patientDataCard',
        attrs: {
          data: context.patient,
        },
      },
    ];
  }

  // Auto-fill instruments section
  if (section.key === 'instrumentos' || section.key === 'resultados_instrumentos') {
    const allInstruments = context?.sessions?.flatMap((s) => s.instruments) || [];
    if (allInstruments.length > 0) {
      return [
        {
          type: 'instrumentTable',
          attrs: {
            data: allInstruments,
          },
        },
      ];
    }
  }

  // Auto-fill objectives section
  if (section.key === 'objetivos' || section.key === 'objetivos_terapeuticos') {
    if (context?.activeObjectives && context.activeObjectives.length > 0) {
      return [
        {
          type: 'objectiveSummary',
          attrs: {
            data: context.activeObjectives,
          },
        },
      ];
    }
  }

  return [];
}

function hasRealContent(nodes: TipTapNode[]): boolean {
  return nodes.some(
    (n) => n.type !== 'paragraph' || (n.content && n.content.length > 0)
  );
}
