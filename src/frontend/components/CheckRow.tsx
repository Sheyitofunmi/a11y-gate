import React from 'react';
import { Button, Checkbox, Inline, Lozenge, Stack, Text } from '@forge/react';
import type { CheckState, ChecklistItem } from '../../domain/types';

interface Props {
  item: ChecklistItem;
  onChange: (checkId: string, state: CheckState, title: string) => void;
}

export const CheckRow = ({ item, onChange }: Props) => {
  const notApplicable = item.state === 'na';
  // The button text names the check, so every button in the list has its own accessible name.
  const buttonText = notApplicable ? `Undo not applicable: ${item.title}` : `Not applicable: ${item.title}`;
  return (
    <Inline space="space.200" alignBlock="start" spread="space-between">
      <Stack space="space.050">
        <Checkbox
          id={item.id}
          label={item.wording}
          isChecked={item.state === 'done'}
          onChange={(event) => onChange(item.id, event.target.checked === true ? 'done' : 'open', item.title)}
        />
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <Text size="small">{`WCAG ${item.criterion} ${item.criterionName} (Level ${item.level})`}</Text>
          {item.newIn22 && <Lozenge appearance="new">New in 2.2</Lozenge>}
          {notApplicable && <Lozenge>Not applicable</Lozenge>}
        </Inline>
      </Stack>
      <Button
        appearance="subtle"
        spacing="compact"
        onClick={() => onChange(item.id, notApplicable ? 'open' : 'na', item.title)}
      >
        {buttonText}
      </Button>
    </Inline>
  );
};
