import Resolver from '@forge/resolver';
import { buildStored, markSignedOff, setCheckState, toView } from '../domain/checklist';
import { UI_TYPES } from '../domain/types';
import type { CheckState, ChecklistView, UiType } from '../domain/types';
import { signOffComment } from '../jira/adf';
import { addComment, loadChecklist, saveChecklist } from '../jira/client';

const resolver = new Resolver();

interface Request {
  payload: Record<string, unknown>;
  context: { accountId?: string; extension?: { issue?: { key?: string } } };
}

/** The panel can only ever act on the ticket it is shown on. */
function issueKeyOf(request: Request): string {
  const key = request.context.extension?.issue?.key;
  if (!key) throw new Error('A11y Gate can only be used on a Jira ticket.');
  return key;
}

resolver.define('getChecklist', async (request): Promise<ChecklistView> => {
  return toView(await loadChecklist(issueKeyOf(request as Request)));
});

resolver.define('buildChecklist', async (request): Promise<ChecklistView> => {
  const issueKey = issueKeyOf(request as Request);
  const asked = Array.isArray(request.payload.uiTypes) ? (request.payload.uiTypes as unknown[]) : [];
  const uiTypes = UI_TYPES.filter((type) => asked.includes(type)) as UiType[];
  const stored = buildStored(uiTypes, 'manual', new Date(), await loadChecklist(issueKey));
  await saveChecklist(issueKey, stored);
  return toView(stored);
});

resolver.define('setCheckState', async (request): Promise<ChecklistView> => {
  const issueKey = issueKeyOf(request as Request);
  const { checkId, state } = request.payload as { checkId?: unknown; state?: unknown };
  if (typeof checkId !== 'string' || !['open', 'done', 'na'].includes(state as string)) {
    throw new Error('That change was not understood.');
  }
  const current = await loadChecklist(issueKey);
  if (!current) throw new Error('This ticket has no checklist yet.');
  const next = setCheckState(current, checkId, state as CheckState, new Date());
  await saveChecklist(issueKey, next);
  return toView(next);
});

resolver.define('postSignOff', async (request): Promise<ChecklistView> => {
  const issueKey = issueKeyOf(request as Request);
  const current = await loadChecklist(issueKey);
  const view = toView(current);
  if (!current || view.status !== 'ready') throw new Error('Resolve every check before posting a sign-off.');
  await addComment(issueKey, signOffComment(view, (request as Request).context.accountId));
  const signed = markSignedOff(current, new Date());
  await saveChecklist(issueKey, signed);
  return toView(signed);
});

export const handler = resolver.getDefinitions();
