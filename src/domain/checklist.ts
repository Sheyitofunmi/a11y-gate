import { CHECKS, UI_TYPE_INFO } from './rule-map';
import { UI_TYPES } from './types';
import type { Check, CheckState, ChecklistView, Source, Status, StoredChecklist, UiType } from './types';

const ALIASES: Record<string, UiType> = {
  forms: 'form', input: 'form', inputs: 'form',
  modals: 'modal', dialog: 'modal', dialogs: 'modal', 'modal/dialog': 'modal', drawer: 'modal', popover: 'modal',
  images: 'image', media: 'image', 'image/media': 'image', icon: 'image', icons: 'image',
  color: 'colour', contrast: 'colour', 'colour/contrast': 'colour', 'color/contrast': 'colour',
  nav: 'navigation', link: 'navigation', links: 'navigation', 'navigation/links': 'navigation', menu: 'navigation',
  videos: 'video', animation: 'video', animations: 'video', 'video/animation': 'video', motion: 'video',
};

const NO_UI_WORDS = new Set(['none', 'no-ui', 'noui', 'no ui', 'n/a']);

export interface ParsedUiTypes {
  accepted: UiType[];
  rejected: string[];
  noUi: boolean;
}

/**
 * Turns free text from the agent (or the picker) into known UI types.
 * Anything that is not one of the six types is rejected, never guessed.
 */
export function parseUiTypes(input: string): ParsedUiTypes {
  const tokens = input
    .split(/[,;\n]+/)
    .map((token) => token.trim().toLowerCase().replace(/\s*\/\s*/g, '/'))
    .filter(Boolean);
  const accepted = new Set<UiType>();
  const rejected: string[] = [];
  let sawNoUi = false;
  for (const token of tokens) {
    if (NO_UI_WORDS.has(token)) {
      sawNoUi = true;
    } else if ((UI_TYPES as readonly string[]).includes(token)) {
      accepted.add(token as UiType);
    } else if (ALIASES[token]) {
      accepted.add(ALIASES[token]);
    } else {
      rejected.push(token);
    }
  }
  const ordered = UI_TYPES.filter((type) => accepted.has(type));
  return { accepted: ordered, rejected, noUi: sawNoUi && ordered.length === 0 };
}

export function checksFor(uiTypes: readonly UiType[]): Check[] {
  return CHECKS.filter((check) => uiTypes.includes(check.uiType));
}

/** Builds what gets saved. States of checks that are still listed are kept. */
export function buildStored(
  uiTypes: readonly UiType[],
  source: Source,
  now: Date,
  previous?: StoredChecklist | null,
): StoredChecklist {
  const ordered = UI_TYPES.filter((type) => uiTypes.includes(type));
  const states: Record<string, CheckState> = {};
  for (const check of checksFor(ordered)) {
    states[check.id] = previous?.states[check.id] ?? 'open';
  }
  return { version: 1, uiTypes: ordered, noUi: ordered.length === 0, source, states, updatedAt: now.toISOString() };
}

export function setCheckState(stored: StoredChecklist, checkId: string, state: CheckState, now: Date): StoredChecklist {
  if (!(checkId in stored.states)) {
    throw new Error(`Check "${checkId}" is not on this ticket's checklist.`);
  }
  const { signedOffAt: _cleared, ...rest } = stored;
  return { ...rest, states: { ...stored.states, [checkId]: state }, updatedAt: now.toISOString() };
}

export function markSignedOff(stored: StoredChecklist, now: Date): StoredChecklist {
  return { ...stored, signedOffAt: now.toISOString() };
}

const STATES: readonly CheckState[] = ['open', 'done', 'na'];

/** Reads an issue property defensively: anything unexpected is treated as "not checked yet". */
export function parseStored(value: unknown): StoredChecklist | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  if (raw.version !== 1 || !Array.isArray(raw.uiTypes) || !raw.states || typeof raw.states !== 'object') return null;
  const uiTypes = UI_TYPES.filter((type) => (raw.uiTypes as unknown[]).includes(type));
  const states: Record<string, CheckState> = {};
  for (const check of checksFor(uiTypes)) {
    const saved = (raw.states as Record<string, unknown>)[check.id];
    states[check.id] = STATES.includes(saved as CheckState) ? (saved as CheckState) : 'open';
  }
  return {
    version: 1,
    uiTypes,
    noUi: uiTypes.length === 0,
    source: raw.source === 'manual' ? 'manual' : 'agent',
    states,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date(0).toISOString(),
    ...(typeof raw.signedOffAt === 'string' ? { signedOffAt: raw.signedOffAt } : {}),
  };
}

export function toView(stored: StoredChecklist | null): ChecklistView {
  if (!stored) {
    return {
      status: 'not-checked', uiTypes: [], noUi: false, source: null, updatedAt: null, signedOffAt: null,
      items: [], counts: { total: 0, done: 0, na: 0, open: 0 },
    };
  }
  const items = checksFor(stored.uiTypes).map((check) => ({ ...check, state: stored.states[check.id] ?? 'open' }));
  const done = items.filter((item) => item.state === 'done').length;
  const na = items.filter((item) => item.state === 'na').length;
  const open = items.length - done - na;
  const status: Status = open === 0 ? 'ready' : 'gaps';
  return {
    status,
    uiTypes: stored.uiTypes.map((id) => ({ id, label: UI_TYPE_INFO[id].label })),
    noUi: stored.noUi,
    source: stored.source,
    updatedAt: stored.updatedAt,
    signedOffAt: stored.signedOffAt ?? null,
    items,
    counts: { total: items.length, done, na, open },
  };
}
