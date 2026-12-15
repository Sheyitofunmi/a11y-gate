import React, { useEffect, useState } from 'react';
import { rovo } from '@forge/bridge';
import {
  Button, ButtonGroup, EmptyState, Inline, SectionMessage, SectionMessageAction, Spinner, Stack, Text,
  useProductContext,
} from '@forge/react';
import { AGENT_KEY, AGENT_NAME, checkPrompt } from '../agent';
import { Checklist } from './components/Checklist';
import { StatusSummary } from './components/StatusSummary';
import { UiTypePicker } from './components/UiTypePicker';
import { useChecklist } from './useChecklist';

export const App = () => {
  const context = useProductContext();
  const issueKey = (context?.extension as { issue?: { key?: string } } | undefined)?.issue?.key;
  const { phase, view, saveError, busy, load, setState, build, signOff, watchForAgent } = useChecklist();
  const [rovoEnabled, setRovoEnabled] = useState<boolean | null>(null);
  const [picking, setPicking] = useState(false);
  const [agentError, setAgentError] = useState(false);

  useEffect(() => {
    rovo.isEnabled().then(setRovoEnabled, () => setRovoEnabled(false));
  }, []);

  const askAgent = async () => {
    if (!issueKey) return;
    setAgentError(false);
    try {
      await rovo.open({ type: 'forge', agentName: AGENT_NAME, agentKey: AGENT_KEY, prompt: checkPrompt(issueKey) });
      watchForAgent();
    } catch (error) {
      console.error(error);
      setAgentError(true);
    }
  };

  if (phase === 'loading' || rovoEnabled === null) {
    return (
      <Inline space="space.150" alignBlock="center" alignInline="center">
        <Spinner size="medium" label="Loading this ticket's checklist" />
        <Text>Loading this ticket's checklist</Text>
      </Inline>
    );
  }

  if (phase === 'failed' || !view) {
    return (
      <SectionMessage
        appearance="error"
        title="Couldn't load the checklist"
        actions={[<SectionMessageAction key="retry" onClick={() => void load()}>Try again</SectionMessageAction>]}
      >
        <Text>Jira didn't return this ticket's checklist. Anything already ticked is saved on the ticket and hasn't been lost.</Text>
      </SectionMessage>
    );
  }

  const notices = (
    <>
      {saveError && (
        <SectionMessage appearance="error" title="Couldn't save that change">
          <Text>{saveError}</Text>
        </SectionMessage>
      )}
      {agentError && (
        <SectionMessage appearance="warning" title="Couldn't open the A11y Gate agent">
          <Text>Open Rovo chat, choose the A11y Gate agent and ask it to check this ticket. Or pick the UI types yourself.</Text>
        </SectionMessage>
      )}
    </>
  );

  const buildAndClose = async (uiTypes: Parameters<typeof build>[0]) => {
    if (await build(uiTypes)) setPicking(false);
  };

  if (view.status === 'not-checked') {
    if (picking || !rovoEnabled) {
      return (
        <Stack space="space.200">
          {notices}
          <UiTypePicker
            initial={[]}
            rovoEnabled={rovoEnabled}
            busy={busy}
            onBuild={(uiTypes) => void buildAndClose(uiTypes)}
            onCancel={rovoEnabled ? () => setPicking(false) : undefined}
          />
        </Stack>
      );
    }
    return (
      <Stack space="space.200">
        {notices}
        <EmptyState
          header="No accessibility check yet"
          description="A11y Gate reads this ticket, works out which kinds of UI it touches, and lists the WCAG 2.2 AA checks to agree before any code is written."
          headingLevel={3}
          width="narrow"
          primaryAction={<Button appearance="primary" onClick={() => void askAgent()}>Ask A11y Gate</Button>}
          secondaryAction={<Button onClick={() => setPicking(true)}>Pick UI types myself</Button>}
        />
      </Stack>
    );
  }

  if (picking) {
    return (
      <Stack space="space.200">
        {notices}
        <UiTypePicker
          initial={view.uiTypes.map((type) => type.id)}
          rovoEnabled={rovoEnabled}
          busy={busy}
          onBuild={(uiTypes) => void buildAndClose(uiTypes)}
          onCancel={() => setPicking(false)}
        />
      </Stack>
    );
  }

  const ready = view.status === 'ready';
  return (
    <Stack space="space.300">
      {notices}
      <StatusSummary view={view} />
      {ready && !view.signedOffAt && (
        <SectionMessage appearance="success" title={view.noUi ? 'Nothing visual changes in this ticket' : 'Every check is resolved'}>
          <Text>Post a sign-off comment so reviewers can see what was agreed before code is written.</Text>
        </SectionMessage>
      )}
      {view.signedOffAt && (
        <SectionMessage appearance="success" title="Sign-off posted">
          <Text>The sign-off comment is on this ticket. Changing a check clears it.</Text>
        </SectionMessage>
      )}
      <Checklist view={view} onChange={(checkId, state, title) => void setState(checkId, state, title)} />
      <ButtonGroup label="A11y Gate actions">
        {ready && !view.signedOffAt && (
          <Button appearance="primary" isDisabled={busy} onClick={() => void signOff()}>Post sign-off comment</Button>
        )}
        {rovoEnabled && (
          <Button appearance={ready ? 'default' : 'primary'} onClick={() => void askAgent()}>Ask A11y Gate</Button>
        )}
        <Button onClick={() => setPicking(true)}>Change UI types</Button>
        <Button appearance="subtle" onClick={() => void load()}>Refresh</Button>
      </ButtonGroup>
      {!ready && <Text size="small">The sign-off comment unlocks when every check is done or marked not applicable.</Text>}
    </Stack>
  );
};
