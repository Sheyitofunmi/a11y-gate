import { toView } from '../domain/checklist';
import { UI_TYPE_INFO } from '../domain/rule-map';
import { UI_TYPES } from '../domain/types';
import { getTicketText, loadChecklist } from '../jira/client';
import { NO_TICKET, describeError, resolveIssueKey } from './shared';
import type { ActionPayload } from './shared';

/** Rovo action: gives the agent the ticket text and the only UI types it may choose from. */
export async function readTicket(payload: ActionPayload) {
  const issueKey = resolveIssueKey(payload);
  if (!issueKey) return NO_TICKET;
  try {
    const [ticket, stored] = await Promise.all([getTicketText(issueKey), loadChecklist(issueKey)]);
    const existing = toView(stored);
    return {
      ...ticket,
      allowedUiTypes: UI_TYPES.map((id) => ({ id, label: UI_TYPE_INFO[id].label, lookFor: UI_TYPE_INFO[id].hint })),
      existingChecklist:
        existing.status === 'not-checked'
          ? null
          : { status: existing.status, uiTypes: existing.uiTypes.map((type) => type.id), counts: existing.counts },
    };
  } catch (error) {
    console.error('read-ticket failed', error);
    return describeError(error);
  }
}
