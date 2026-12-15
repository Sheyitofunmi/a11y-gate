import React from 'react';
import { Inline, Lozenge, ProgressBar, Stack, Text } from '@forge/react';
import type { ChecklistView } from '../../domain/types';

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '';

export const StatusSummary = ({ view }: { view: ChecklistView }) => {
  const { total, done, na, open } = view.counts;
  const resolved = total - open;
  const progress = `${resolved} of ${total} resolved (${done} done, ${na} not applicable)`;
  const origin = view.source === 'agent' ? 'Detected by A11y Gate' : 'Picked by hand';
  return (
    <Stack space="space.150">
      <Inline space="space.100" alignBlock="center" shouldWrap>
        {view.status === 'ready' ? (
          <Lozenge appearance="success" isBold>Ready</Lozenge>
        ) : (
          <Lozenge appearance="moved" isBold>Gaps found</Lozenge>
        )}
        <Text>{view.noUi ? 'No UI in this ticket.' : 'This ticket touches:'}</Text>
        {view.uiTypes.map((type) => (
          <Lozenge key={type.id}>{type.label}</Lozenge>
        ))}
        <Text size="small">{`${origin}, ${formatDate(view.updatedAt)}`}</Text>
      </Inline>
      {total > 0 && (
        <Stack space="space.075">
          <ProgressBar
            ariaLabel={progress}
            value={resolved / total}
            appearance={view.status === 'ready' ? 'success' : 'default'}
          />
          <Text size="small">{progress}</Text>
        </Stack>
      )}
    </Stack>
  );
};
