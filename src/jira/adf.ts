import type { ChecklistView } from '../domain/types';

interface AdfNode {
  type?: string;
  text?: string;
  content?: AdfNode[];
  attrs?: Record<string, unknown>;
}

const BLOCKS = new Set(['paragraph', 'heading', 'listItem', 'blockquote', 'codeBlock', 'tableRow', 'rule']);

/** Flattens a Jira rich-text (ADF) document into plain text the agent can read. */
export function adfToText(node: unknown): string {
  const walk = (current: AdfNode | undefined): string => {
    if (!current || typeof current !== 'object') return '';
    if (current.type === 'text') return current.text ?? '';
    if (current.type === 'hardBreak') return '\n';
    if (current.type === 'mention') return String(current.attrs?.text ?? '');
    const inner = (current.content ?? []).map(walk).join('');
    return BLOCKS.has(current.type ?? '') ? `${inner}\n` : inner;
  };
  return walk(node as AdfNode).replace(/\n{3,}/g, '\n\n').trim();
}

const text = (value: string, bold = false) => ({
  type: 'text',
  text: value,
  ...(bold ? { marks: [{ type: 'strong' }] } : {}),
});

const paragraph = (...content: object[]) => ({ type: 'paragraph', content });

/** The sign-off comment posted to the ticket, as an ADF document. */
export function signOffComment(view: ChecklistView, accountId: string | undefined): object {
  const who = accountId ? [{ type: 'mention', attrs: { id: accountId } }, text(' signed this off.')] : [];
  const types = view.noUi ? 'No UI in this ticket' : view.uiTypes.map((type) => type.label).join(', ');
  const notApplicable = view.items.filter((item) => item.state === 'na');
  const content: object[] = [
    paragraph(text('A11y Gate sign-off: WCAG 2.2 AA checks agreed', true)),
    paragraph(text(`UI types: ${types}. ${view.counts.done} checks done, ${view.counts.na} not applicable. `), ...who),
  ];
  if (notApplicable.length > 0) {
    content.push(paragraph(text('Not applicable:')));
    content.push({
      type: 'bulletList',
      content: notApplicable.map((item) => ({
        type: 'listItem',
        content: [paragraph(text(`${item.criterion} ${item.criterionName}: ${item.wording}`))],
      })),
    });
  }
  return { type: 'doc', version: 1, content };
}
