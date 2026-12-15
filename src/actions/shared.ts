import { JiraError } from '../jira/client';

/** What Rovo passes to an action: the declared inputs, plus page context when there is one. */
export interface ActionPayload {
  issueKey?: string;
  uiTypes?: string;
  context?: { jira?: { issueKey?: string } };
}

const ISSUE_KEY = /^[A-Za-z][A-Za-z0-9_]*-\d+$/;

/**
 * The model may name a ticket ("check PAY-15") or leave it out ("check this ticket").
 * A named key is only accepted if it looks like one; Jira then checks the user may see it.
 */
export function resolveIssueKey(payload: ActionPayload): string | null {
  const named = payload.issueKey?.trim();
  if (named && ISSUE_KEY.test(named)) return named.toUpperCase();
  const current = payload.context?.jira?.issueKey;
  return current && ISSUE_KEY.test(current) ? current : null;
}

/** Actions return plain messages on failure so the agent can tell the user what happened. */
export function describeError(error: unknown): { error: string } {
  if (error instanceof JiraError) {
    if (error.status === 404) return { error: 'That ticket was not found, or you do not have access to it.' };
    if (error.status === 401 || error.status === 403) return { error: 'You do not have permission to do that on this ticket.' };
    return { error: `Jira could not complete the request (status ${error.status}). Try again.` };
  }
  return { error: 'Something went wrong inside A11y Gate. Try again.' };
}

export const NO_TICKET = { error: 'No ticket was given. Ask the user for a ticket key such as PAY-12, or to open the ticket first.' };
