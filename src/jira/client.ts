import api, { route } from '@forge/api';
import { parseStored } from '../domain/checklist';
import type { StoredChecklist } from '../domain/types';
import { adfToText } from './adf';

export const PROPERTY_KEY = 'a11y-gate';

export class JiraError extends Error {
  constructor(public readonly status: number, action: string) {
    super(`Jira returned ${status} while trying to ${action}.`);
    this.name = 'JiraError';
  }
}

export interface TicketText {
  issueKey: string;
  issueType: string;
  summary: string;
  description: string;
}

const MAX_DESCRIPTION = 8000;

// Every call runs as the signed-in user, so Jira's own permissions decide what they can read or change.
const jira = () => api.asUser();

export async function getTicketText(issueKey: string): Promise<TicketText> {
  const response = await jira().requestJira(route`/rest/api/3/issue/${issueKey}?fields=summary,description,issuetype`);
  if (!response.ok) throw new JiraError(response.status, `read ${issueKey}`);
  const body = (await response.json()) as { key: string; fields: Record<string, any> };
  return {
    issueKey: body.key,
    issueType: body.fields.issuetype?.name ?? 'Unknown',
    summary: body.fields.summary ?? '',
    description: adfToText(body.fields.description).slice(0, MAX_DESCRIPTION),
  };
}

export async function loadChecklist(issueKey: string): Promise<StoredChecklist | null> {
  const response = await jira().requestJira(route`/rest/api/3/issue/${issueKey}/properties/${PROPERTY_KEY}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new JiraError(response.status, `load the checklist for ${issueKey}`);
  const body = (await response.json()) as { value?: unknown };
  return parseStored(body.value);
}

export async function saveChecklist(issueKey: string, checklist: StoredChecklist): Promise<void> {
  const response = await jira().requestJira(route`/rest/api/3/issue/${issueKey}/properties/${PROPERTY_KEY}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(checklist),
  });
  if (!response.ok) throw new JiraError(response.status, `save the checklist for ${issueKey}`);
}

export async function addComment(issueKey: string, body: object): Promise<void> {
  const response = await jira().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body }),
  });
  if (!response.ok) throw new JiraError(response.status, `comment on ${issueKey}`);
}
