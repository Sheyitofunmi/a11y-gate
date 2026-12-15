import React, { useState } from 'react';
import { Button, ButtonGroup, Checkbox, Heading, SectionMessage, Stack, Text } from '@forge/react';
import { checksFor } from '../../domain/checklist';
import { UI_TYPE_INFO } from '../../domain/rule-map';
import { UI_TYPES } from '../../domain/types';
import type { UiType } from '../../domain/types';

interface Props {
  initial: UiType[];
  rovoEnabled: boolean;
  busy: boolean;
  onBuild: (uiTypes: UiType[]) => void;
  onCancel?: () => void;
}

/** Manual route: a person picks the UI types and gets the same fixed checks the agent would list. */
export const UiTypePicker = ({ initial, rovoEnabled, busy, onBuild, onCancel }: Props) => {
  const [selected, setSelected] = useState<UiType[]>(initial);
  const [nothingPicked, setNothingPicked] = useState(false);
  const toggle = (type: UiType, checked: boolean) => {
    setNothingPicked(false);
    setSelected((current) => (checked ? [...current, type] : current.filter((entry) => entry !== type)));
  };
  const count = checksFor(selected).length;
  return (
    <Stack space="space.200">
      {!rovoEnabled && (
        <SectionMessage title="Rovo isn't turned on for this site">
          <Text>Pick the UI types yourself. You get the same checks the A11y Gate agent would list.</Text>
        </SectionMessage>
      )}
      <Heading as="h3" size="xsmall">What does this ticket touch?</Heading>
      <Stack space="space.100">
        {UI_TYPES.map((type) => (
          <Checkbox
            key={type}
            id={`ui-type-${type}`}
            label={`${UI_TYPE_INFO[type].label}: ${UI_TYPE_INFO[type].hint}`}
            isChecked={selected.includes(type)}
            onChange={(event) => toggle(type, event.target.checked === true)}
          />
        ))}
      </Stack>
      <Text size="small">{`${selected.length} selected: ${count} checks will be added to this ticket.`}</Text>
      {nothingPicked && (
        <SectionMessage appearance="warning" title="Nothing is selected">
          <Text>Tick at least one UI type, or choose "No UI in this ticket".</Text>
        </SectionMessage>
      )}
      <ButtonGroup label="Checklist actions">
        <Button
          appearance="primary"
          isDisabled={busy}
          onClick={() => (selected.length === 0 ? setNothingPicked(true) : onBuild(selected))}
        >
          Build checklist
        </Button>
        <Button isDisabled={busy} onClick={() => onBuild([])}>No UI in this ticket</Button>
        {onCancel && <Button appearance="subtle" onClick={onCancel}>Cancel</Button>}
      </ButtonGroup>
    </Stack>
  );
};
