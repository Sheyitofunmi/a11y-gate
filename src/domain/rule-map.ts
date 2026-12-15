import type { Check, UiType } from './types';

/** Labels and detection hints for the six UI types. The hints are given to the agent. */
export const UI_TYPE_INFO: Record<UiType, { label: string; hint: string }> = {
  form: { label: 'Form', hint: 'inputs, selects, checkboxes, validation, sign-up, checkout, search or filter fields' },
  modal: { label: 'Modal / dialog', hint: 'modals, dialogs, drawers, popovers, lightboxes, confirmation prompts' },
  image: { label: 'Image / media', hint: 'photos, illustrations, icons, logos, charts, carousels of images' },
  colour: { label: 'Colour / contrast', hint: 'new colours, themes, dark mode, states shown by colour, branding or restyling' },
  navigation: { label: 'Navigation / links', hint: 'menus, headers, footers, breadcrumbs, tabs, links, buttons that move between pages' },
  video: { label: 'Video / animation', hint: 'video, audio, autoplay, motion, transitions, carousels that move, loaders' },
};

type Row = [id: string, criterion: string, criterionName: string, level: 'A' | 'AA', title: string, wording: string];

const NEW_IN_22 = new Set(['3.3.7', '2.4.11', '2.5.8']);

const rows: Record<UiType, Row[]> = {
  form: [
    ['form-labels', '3.3.2', 'Labels or Instructions', 'A', 'Field labels', 'Every field has a visible label that is tied to it in code.'],
    ['form-autocomplete', '1.3.5', 'Identify Input Purpose', 'AA', 'Autocomplete', 'Fields that collect personal details set the right autocomplete value.'],
    ['form-error-text', '3.3.1', 'Error Identification', 'A', 'Error text', 'Each error is described in text next to its field, not by colour alone.'],
    ['form-error-fix', '3.3.3', 'Error Suggestion', 'AA', 'Error fixes', 'Error messages say how to fix the problem.'],
    ['form-status', '4.1.3', 'Status Messages', 'AA', 'Status announcements', 'Success and error summaries are announced to screen readers without moving focus.'],
    ['form-redundant', '3.3.7', 'Redundant Entry', 'A', 'Repeat entry', 'The flow never asks for the same information twice.'],
  ],
  modal: [
    ['modal-role', '4.1.2', 'Name, Role, Value', 'A', 'Dialog role and name', 'The dialog has a dialog role and is named by its title.'],
    ['modal-focus', '2.4.3', 'Focus Order', 'A', 'Dialog focus', 'Focus moves into the dialog when it opens and returns to the trigger when it closes.'],
    ['modal-escape', '2.1.2', 'No Keyboard Trap', 'A', 'Dialog exit', 'Esc closes the dialog and keyboard users can always get out.'],
    ['modal-obscured', '2.4.11', 'Focus Not Obscured (Minimum)', 'AA', 'Hidden focus', 'The focused control is never hidden behind the dialog or a sticky bar.'],
  ],
  image: [
    ['image-alt', '1.1.1', 'Non-text Content', 'A', 'Alt text', 'Every meaningful image has alt text that says what it is for.'],
    ['image-decorative', '1.1.1', 'Non-text Content', 'A', 'Decorative images and icons', 'Decorative images are hidden from screen readers, and icon-only buttons have a name.'],
    ['image-text', '1.4.5', 'Images of Text', 'AA', 'Text in images', 'No text is baked into an image (logos aside).'],
  ],
  colour: [
    ['colour-text', '1.4.3', 'Contrast (Minimum)', 'AA', 'Text contrast', 'Text has at least 4.5:1 contrast (3:1 for large text).'],
    ['colour-ui', '1.4.11', 'Non-text Contrast', 'AA', 'Control contrast', 'Borders of controls, icons and state indicators have at least 3:1 contrast.'],
    ['colour-only', '1.4.1', 'Use of Color', 'A', 'Colour alone', 'Colour is never the only way a state or meaning is shown.'],
    ['colour-focus', '2.4.7', 'Focus Visible', 'AA', 'Focus indicator', 'Every interactive element shows a clear focus indicator.'],
  ],
  navigation: [
    ['nav-link-text', '2.4.4', 'Link Purpose (In Context)', 'A', 'Link text', 'Link text makes sense on its own (no bare "click here").'],
    ['nav-skip', '2.4.1', 'Bypass Blocks', 'A', 'Skip link', 'A skip link lets keyboard users jump past repeated navigation.'],
    ['nav-keyboard', '2.1.1', 'Keyboard', 'A', 'Keyboard use', 'Every menu, link and control works with the keyboard alone.'],
    ['nav-target', '2.5.8', 'Target Size (Minimum)', 'AA', 'Target size', 'Tap targets are at least 24 by 24 CSS pixels, or spaced to match.'],
    ['nav-state', '4.1.2', 'Name, Role, Value', 'A', 'Menu state', 'Menus expose their open/closed state and the current page.'],
  ],
  video: [
    ['video-captions', '1.2.2', 'Captions (Prerecorded)', 'A', 'Captions', 'Video with speech has captions.'],
    ['video-description', '1.2.5', 'Audio Description (Prerecorded)', 'AA', 'Audio description', 'Video whose visuals carry meaning has audio description.'],
    ['video-pause', '2.2.2', 'Pause, Stop, Hide', 'A', 'Pause control', 'Anything that moves for more than 5 seconds can be paused or stopped.'],
    ['video-flash', '2.3.1', 'Three Flashes or Below Threshold', 'A', 'Flashing', 'Nothing flashes more than three times a second.'],
  ],
};

/** The fixed rule map: every check A11y Gate can ever list, in display order. */
export const CHECKS: readonly Check[] = (Object.keys(rows) as UiType[]).flatMap((uiType) =>
  rows[uiType].map(([id, criterion, criterionName, level, title, wording]) => ({
    id,
    uiType,
    criterion,
    criterionName,
    level,
    newIn22: NEW_IN_22.has(criterion),
    title,
    wording,
  })),
);
