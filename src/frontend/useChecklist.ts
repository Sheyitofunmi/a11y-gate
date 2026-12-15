import { useCallback, useEffect, useRef, useState } from 'react';
import { invoke } from '@forge/bridge';
import type { CheckState, ChecklistView, UiType } from '../domain/types';

export type Phase = 'loading' | 'failed' | 'loaded';

/** Calls a resolver. Without metadata options the bridge resolves to the resolver's return value. */
const call = async (key: string, payload?: Record<string, unknown>) => (await invoke(key, payload)) as ChecklistView;

const POLL_MS = 4000;
const POLL_TRIES = 45;

/** Loads and changes the ticket's checklist. Ticks are shown at once and put back if saving fails. */
export function useChecklist() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [view, setView] = useState<ChecklistView | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const poll = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopWatching = useCallback(() => {
    if (poll.current) clearInterval(poll.current);
    poll.current = null;
  }, []);

  const load = useCallback(async () => {
    setPhase('loading');
    try {
      setView(await call('getChecklist'));
      setPhase('loaded');
    } catch (error) {
      console.error(error);
      setPhase('failed');
    }
  }, []);

  useEffect(() => {
    void load();
    return stopWatching;
  }, [load, stopWatching]);

  /** After the agent is opened, look for the checklist it saves, without making the user refresh. */
  const watchForAgent = useCallback(() => {
    stopWatching();
    const before = view?.updatedAt ?? null;
    let tries = 0;
    poll.current = setInterval(async () => {
      tries += 1;
      try {
        const latest = await call('getChecklist');
        if (latest.updatedAt !== before) {
          setView(latest);
          stopWatching();
        }
      } catch (error) {
        console.error(error);
      }
      if (tries >= POLL_TRIES) stopWatching();
    }, POLL_MS);
  }, [stopWatching, view?.updatedAt]);

  // Saves run one after another. Two quick ticks would otherwise both read the old
  // checklist on the server, and the second save would wipe out the first.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const pending = useRef(0);

  const run = useCallback((action: () => Promise<ChecklistView>, failure: string, rollback?: ChecklistView | null) => {
    setSaveError(null);
    setBusy(true);
    pending.current += 1;
    const result = queue.current.then(async () => {
      try {
        const saved = await action();
        // Only the last save in the queue replaces what is on screen, so earlier
        // replies cannot undo a tick the user has made since.
        if (pending.current === 1) setView(saved);
        return true;
      } catch (error) {
        console.error(error);
        if (rollback !== undefined) setView(rollback);
        setSaveError(failure);
        return false;
      } finally {
        pending.current -= 1;
        if (pending.current === 0) setBusy(false);
      }
    });
    queue.current = result;
    return result;
  }, []);

  const setState = useCallback(
    (checkId: string, state: CheckState, title: string) => {
      const before = view;
      if (before) {
        setView({ ...before, items: before.items.map((item) => (item.id === checkId ? { ...item, state } : item)) });
      }
      return run(
        () => call('setCheckState', { checkId, state }),
        `"${title}" has been put back to how it was. Try again.`,
        before,
      );
    },
    [run, view],
  );

  const build = useCallback(
    (uiTypes: UiType[]) =>
      run(() => call('buildChecklist', { uiTypes }), 'The checklist was not saved. Try again.'),
    [run],
  );

  const signOff = useCallback(
    () => run(() => call('postSignOff'), 'The sign-off comment was not posted. Try again.'),
    [run],
  );

  return { phase, view, saveError, busy, load, setState, build, signOff, watchForAgent };
}
