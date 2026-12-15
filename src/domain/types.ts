export const UI_TYPES = ['form', 'modal', 'image', 'colour', 'navigation', 'video'] as const;

export type UiType = (typeof UI_TYPES)[number];

export type CheckState = 'open' | 'done' | 'na';

export type Source = 'agent' | 'manual';

/** One entry in the fixed rule map. The AI never writes or edits these. */
export interface Check {
  id: string;
  uiType: UiType;
  /** WCAG 2.2 success criterion number, e.g. "3.3.1". */
  criterion: string;
  /** Official criterion name, e.g. "Error Identification". */
  criterionName: string;
  level: 'A' | 'AA';
  newIn22: boolean;
  /** Short unique name, used to label the row's controls. */
  title: string;
  /** The checklist sentence shown to the team. */
  wording: string;
}

/** What is saved on the Jira issue (issue property). States only: wording comes from the rule map. */
export interface StoredChecklist {
  version: 1;
  uiTypes: UiType[];
  noUi: boolean;
  source: Source;
  states: Record<string, CheckState>;
  updatedAt: string;
  signedOffAt?: string;
}

export interface ChecklistItem extends Check {
  state: CheckState;
}

export type Status = 'not-checked' | 'gaps' | 'ready';

export interface ChecklistView {
  status: Status;
  uiTypes: { id: UiType; label: string }[];
  noUi: boolean;
  source: Source | null;
  updatedAt: string | null;
  signedOffAt: string | null;
  items: ChecklistItem[];
  counts: { total: number; done: number; na: number; open: number };
}
