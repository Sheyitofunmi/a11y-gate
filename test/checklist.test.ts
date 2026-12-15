import { describe, expect, it } from 'vitest';
import { buildStored, checksFor, parseStored, parseUiTypes, setCheckState, toView } from '../src/domain/checklist';
import { CHECKS } from '../src/domain/rule-map';
import { UI_TYPES } from '../src/domain/types';

const NOW = new Date('2026-12-19T10:00:00Z');

describe('rule map', () => {
  it('has 26 checks with unique ids and unique titles', () => {
    expect(CHECKS).toHaveLength(26);
    expect(new Set(CHECKS.map((check) => check.id)).size).toBe(26);
    expect(new Set(CHECKS.map((check) => check.title)).size).toBe(26);
  });

  it('covers every UI type and only Level A or AA', () => {
    for (const type of UI_TYPES) expect(checksFor([type]).length).toBeGreaterThanOrEqual(3);
    expect(CHECKS.every((check) => check.level === 'A' || check.level === 'AA')).toBe(true);
  });

  it('flags the criteria added in WCAG 2.2', () => {
    expect(CHECKS.filter((check) => check.newIn22).map((check) => check.criterion).sort()).toEqual(['2.4.11', '2.5.8', '3.3.7']);
  });
});

describe('parseUiTypes', () => {
  it('accepts known types, aliases and messy spacing, in a fixed order', () => {
    expect(parseUiTypes(' Modal / Dialog, FORM,color ').accepted).toEqual(['form', 'modal', 'colour']);
  });

  it('rejects anything outside the six types instead of guessing', () => {
    const parsed = parseUiTypes('form, dark mode, table');
    expect(parsed.accepted).toEqual(['form']);
    expect(parsed.rejected).toEqual(['dark mode', 'table']);
  });

  it('treats "none" as no UI only when no real type is given', () => {
    expect(parseUiTypes('none')).toMatchObject({ accepted: [], noUi: true });
    expect(parseUiTypes('none, form')).toMatchObject({ accepted: ['form'], noUi: false });
    expect(parseUiTypes('')).toMatchObject({ accepted: [], noUi: false });
  });
});

describe('checklist', () => {
  it('builds 10 open checks for form + modal and reports gaps', () => {
    const view = toView(buildStored(['modal', 'form'], 'agent', NOW));
    expect(view.status).toBe('gaps');
    expect(view.counts).toEqual({ total: 10, done: 0, na: 0, open: 10 });
    expect(view.uiTypes.map((type) => type.label)).toEqual(['Form', 'Modal / dialog']);
  });

  it('is ready once every check is done or not applicable', () => {
    let stored = buildStored(['image'], 'manual', NOW);
    stored = setCheckState(stored, 'image-alt', 'done', NOW);
    stored = setCheckState(stored, 'image-decorative', 'done', NOW);
    expect(toView(stored).status).toBe('gaps');
    stored = setCheckState(stored, 'image-text', 'na', NOW);
    expect(toView(stored)).toMatchObject({ status: 'ready', counts: { total: 3, done: 2, na: 1, open: 0 } });
  });

  it('treats a ticket with no UI as ready with no checks', () => {
    expect(toView(buildStored([], 'agent', NOW))).toMatchObject({ status: 'ready', noUi: true, items: [] });
  });

  it('keeps existing ticks when UI types change', () => {
    const first = setCheckState(buildStored(['form'], 'agent', NOW), 'form-labels', 'done', NOW);
    const second = buildStored(['form', 'video'], 'agent', NOW, first);
    expect(second.states['form-labels']).toBe('done');
    expect(second.states['video-captions']).toBe('open');
  });

  it('refuses a check that is not on the ticket', () => {
    expect(() => setCheckState(buildStored(['form'], 'agent', NOW), 'video-captions', 'done', NOW)).toThrow();
  });

  it('clears the sign-off when a check changes', () => {
    const signed = { ...buildStored(['image'], 'manual', NOW), signedOffAt: NOW.toISOString() };
    expect(setCheckState(signed, 'image-alt', 'open', NOW).signedOffAt).toBeUndefined();
  });

  it('shows "not checked" when nothing is saved', () => {
    expect(toView(null).status).toBe('not-checked');
  });
});

describe('parseStored', () => {
  it('returns null for missing or foreign data', () => {
    expect(parseStored(undefined)).toBeNull();
    expect(parseStored({ version: 2 })).toBeNull();
    expect(parseStored('nope')).toBeNull();
  });

  it('drops unknown types, unknown checks and bad states', () => {
    const parsed = parseStored({
      version: 1,
      uiTypes: ['form', 'hologram'],
      states: { 'form-labels': 'done', 'form-status': 'maybe', 'made-up': 'done' },
      source: 'agent',
      updatedAt: NOW.toISOString(),
    });
    expect(parsed?.uiTypes).toEqual(['form']);
    expect(parsed?.states['form-labels']).toBe('done');
    expect(parsed?.states['form-status']).toBe('open');
    expect(parsed?.states).not.toHaveProperty('made-up');
  });
});
