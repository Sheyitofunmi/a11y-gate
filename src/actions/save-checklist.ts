import { buildStored, parseUiTypes, toView } from '../domain/checklist';
import { loadChecklist, saveChecklist } from '../jira/client';
import { NO_TICKET, describeError, resolveIssueKey } from './shared';
import type { ActionPayload } from './shared';

/**
 * Rovo action: the agent sends UI types only. The checks come from the fixed rule map,
 * so the model cannot add, drop or reword one.
 */
export async function saveChecklistAction(payload: ActionPayload) {
  const issueKey = resolveIssueKey(payload);
  if (!issueKey) return NO_TICKET;
  const parsed = parseUiTypes(payload.uiTypes ?? '');
  if (parsed.accepted.length === 0 && !parsed.noUi) {
    return {
      error: 'No known UI type was given. Use form, modal, image, colour, navigation or video, or "none" if the ticket has no UI.',
      rejectedUiTypes: parsed.rejected,
    };
  }
  try {
    const previous = await loadChecklist(issueKey);
    const stored = buildStored(parsed.accepted, 'agent', new Date(), previous);
    await saveChecklist(issueKey, stored);
    const view = toView(stored);
    return {
      issueKey,
      status: view.status,
      uiTypes: view.uiTypes.map((type) => type.label),
      rejectedUiTypes: parsed.rejected,
      checks: view.items.map((item) => ({
        criterion: `${item.criterion} ${item.criterionName} (Level ${item.level})`,
        check: item.wording,
        state: item.state,
      })),
    };
  } catch (error) {
    console.error('save-checklist failed', error);
    return describeError(error);
  }
}
