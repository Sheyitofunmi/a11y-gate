import { describe, expect, it } from 'vitest';
import { buildStored, setCheckState, toView } from '../src/domain/checklist';
import { adfToText, signOffComment } from '../src/jira/adf';

describe('adfToText', () => {
  it('flattens paragraphs, lists and breaks into readable text', () => {
    const doc = {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'Build a promo code modal.' }] },
        { type: 'bulletList', content: [
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Email field' }] }] },
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Apply' }, { type: 'hardBreak' }, { type: 'text', text: 'button' }] }] },
        ] },
      ],
    };
    expect(adfToText(doc)).toBe('Build a promo code modal.\nEmail field\n\nApply\nbutton');
  });

  it('copes with an empty description', () => {
    expect(adfToText(null)).toBe('');
  });
});

describe('signOffComment', () => {
  it('lists counts, mentions the user and names what was not applicable', () => {
    const now = new Date('2026-12-19T10:00:00Z');
    let stored = buildStored(['image'], 'manual', now);
    stored = setCheckState(stored, 'image-alt', 'done', now);
    stored = setCheckState(stored, 'image-decorative', 'done', now);
    stored = setCheckState(stored, 'image-text', 'na', now);
    const json = JSON.stringify(signOffComment(toView(stored), 'abc-123'));
    expect(json).toContain('2 checks done, 1 not applicable');
    expect(json).toContain('"id":"abc-123"');
    expect(json).toContain('1.4.5 Images of Text');
  });
});
