import { beforeEach, describe, expect, it, vi } from 'vitest';

const jira = vi.hoisted(() => ({
  getTicketText: vi.fn(),
  loadChecklist: vi.fn(),
  saveChecklist: vi.fn(),
}));

vi.mock('../src/jira/client', () => {
  class JiraError extends Error {
    constructor(public readonly status: number) {
      super(`Jira ${status}`);
    }
  }
  return { ...jira, JiraError };
});

import { readTicket } from '../src/actions/read-ticket';
import { saveChecklistAction } from '../src/actions/save-checklist';
import { resolveIssueKey } from '../src/actions/shared';
import { JiraError } from '../src/jira/client';

beforeEach(() => {
  vi.clearAllMocks();
  jira.loadChecklist.mockResolvedValue(null);
  jira.saveChecklist.mockResolvedValue(undefined);
});

describe('resolveIssueKey', () => {
  it('prefers a ticket the user named, then the ticket being viewed', () => {
    expect(resolveIssueKey({ issueKey: 'pay-15', context: { jira: { issueKey: 'PAY-12' } } })).toBe('PAY-15');
    expect(resolveIssueKey({ context: { jira: { issueKey: 'PAY-12' } } })).toBe('PAY-12');
  });

  it('ignores input that is not shaped like a ticket key', () => {
    expect(resolveIssueKey({ issueKey: 'PAY-12/../../secret' })).toBeNull();
    expect(resolveIssueKey({ issueKey: 'this ticket', context: { jira: { issueKey: 'PAY-12' } } })).toBe('PAY-12');
  });
});

describe('read-ticket', () => {
  it('returns the ticket text and the six allowed UI types', async () => {
    jira.getTicketText.mockResolvedValue({ issueKey: 'PAY-12', issueType: 'Story', summary: 'Promo modal', description: 'A form in a modal' });
    const result = await readTicket({ context: { jira: { issueKey: 'PAY-12' } } });
    expect(result).toMatchObject({ issueKey: 'PAY-12', summary: 'Promo modal', existingChecklist: null });
    expect((result as { allowedUiTypes: unknown[] }).allowedUiTypes).toHaveLength(6);
  });

  it('explains a missing ticket instead of throwing', async () => {
    jira.getTicketText.mockRejectedValue(new JiraError(404, 'read'));
    expect(await readTicket({ issueKey: 'PAY-99' })).toEqual({ error: expect.stringContaining('not found') });
  });

  it('asks for a ticket when none is known', async () => {
    expect(await readTicket({})).toEqual({ error: expect.stringContaining('No ticket') });
  });
});

describe('save-checklist', () => {
  it('saves checks from the rule map and returns their exact wording', async () => {
    const result = (await saveChecklistAction({ uiTypes: 'form, modal', context: { jira: { issueKey: 'PAY-12' } } })) as any;
    expect(jira.saveChecklist).toHaveBeenCalledWith('PAY-12', expect.objectContaining({ uiTypes: ['form', 'modal'], source: 'agent' }));
    expect(result.checks).toHaveLength(10);
    expect(result.checks[0]).toEqual({
      criterion: '3.3.2 Labels or Instructions (Level A)',
      check: 'Every field has a visible label that is tied to it in code.',
      state: 'open',
    });
  });

  it('saves nothing when the model sends only made-up types', async () => {
    const result = await saveChecklistAction({ uiTypes: 'dark mode, vibes', issueKey: 'PAY-12' });
    expect(jira.saveChecklist).not.toHaveBeenCalled();
    expect(result).toMatchObject({ rejectedUiTypes: ['dark mode', 'vibes'] });
  });

  it('marks a no-UI ticket as ready', async () => {
    const result = await saveChecklistAction({ uiTypes: 'none', issueKey: 'PAY-15' });
    expect(result).toMatchObject({ status: 'ready', checks: [] });
  });

  it('reports a permission problem in plain words', async () => {
    jira.saveChecklist.mockRejectedValue(new JiraError(403, 'save'));
    expect(await saveChecklistAction({ uiTypes: 'form', issueKey: 'PAY-12' })).toEqual({ error: expect.stringContaining('permission') });
  });
});
