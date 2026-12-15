import React from 'react';
import { Heading, Stack } from '@forge/react';
import type { CheckState, ChecklistView } from '../../domain/types';
import { CheckRow } from './CheckRow';

interface Props {
  view: ChecklistView;
  onChange: (checkId: string, state: CheckState, title: string) => void;
}

/** The checks, grouped under one heading per UI type. */
export const Checklist = ({ view, onChange }: Props) => (
  <Stack space="space.300">
    {view.uiTypes.map((type) => (
      <Stack key={type.id} space="space.150">
        <Heading as="h3" size="xsmall">{type.label}</Heading>
        {view.items
          .filter((item) => item.uiType === type.id)
          .map((item) => (
            <CheckRow key={item.id} item={item} onChange={onChange} />
          ))}
      </Stack>
    ))}
  </Stack>
);
