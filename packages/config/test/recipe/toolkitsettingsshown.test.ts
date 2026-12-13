/**
 * **How an application shows a remote's own settings**: every answer of the toolkit's `settings` carries a label
 * in plain English, the unit its value counts in or the names of its values, and, where the reference leaves part of
 * the setting open, a sentence saying what is not known, each as the model's family states it beside the setting.
 *
 * **What is claimed.**
 *
 * * **Each release model answers exactly these settings, by key, label, unit and what is not known**, through the main
 *   entry alone and a document made by the model's name, as an application makes one: the Harmony One six, the Harmony
 *   600, 650, 665 and 700 the same three, their family's, and the Harmony Touch nine. The keys are the ones documents
 *   already carry and are not renamed; the label is what a person reads.
 * * **The Harmony 300 and 350**, whose family states no settings, answer not built, labels or not, since an empty list
 *   would say what is not known.
 * * **Every answer is the caller's own**: changing the names of one answer's unit changes no later answer.
 *
 * Each label and unit rests on a sentence of the reference, quoted in the family's own module where it is stated:
 * `src/families/harmony-one/settings.ts`, `src/families/harmony-600-650-700/settings.ts` and
 * `src/families/harmony-touch/settings.ts`. No remote.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { NotBuiltError, recipe } from '../../src/index.ts';

/** What an interface shows of an answer, the projection every model is held to exactly. */
function shown(model: string): unknown[] {

  const document = recipe.create({ name: model });

  return recipe.settings(document).map((one) => ({
    name: one.name,
    label: one.label,
    unit: one.unit,
    ...(one.notKnown === undefined ? {} : { notKnown: one.notKnown }),
  }));

}

const ON_OR_OFF = { kind: 'on or off' };
const SECONDS = { kind: 'seconds' };

/** A clock of 12 or 24 hours, named, on the Harmony One and the Harmony Touch alike. */
const CLOCK = {
  kind: 'named values',
  names: [
    { value: true, name: '12 hour' },
    { value: false, name: '24 hour' },
  ],
};

/** The Harmony 600, 650, 665 and 700's three, their family's, the same on every one of the four models. */
const NOT_ON_THE_665 = 'The setting is not checked on the Harmony 665.';
const FOUR_SLOT = [
  {
    name: 'GlowTime',
    label: 'Screen light',
    unit: SECONDS,
    notKnown: `What the remote does with a light of 0 seconds is not known. ${NOT_ON_THE_665}`,
  },
  {
    name: 'TiltSensor',
    label: 'Wake when picked up',
    unit: ON_OR_OFF,
    notKnown: 'Seen on the Harmony 650 only: on the 600 and 700 Logitech\'s manuals say the remote senses being picked '
      + 'up, and the Harmony 665 is not checked.',
  },
  {
    name: 'RemoteAssistant',
    label: 'Remote Assistant',
    unit: ON_OR_OFF,
    notKnown: NOT_ON_THE_665,
  },
  {
    name: 'BackgroundColour',
    label: 'Background colour',
    unit: { kind: 'colour' },
    notKnown: 'The Harmony 600\'s screen is monochrome and shows the colour as a grey of its own; which grey is not '
      + 'known. The Harmony 665 is not checked.',
  },
];

test('the Harmony One answers its seven settings, each with a label and a unit, and nothing left unknown', () => {
  assert.deepEqual(shown('Harmony One'), [
    { name: 'GlowTime', label: 'Screen light', unit: SECONDS },
    { name: 'startupAssistant', label: 'Remote Assistant at start', unit: ON_OR_OFF },
    { name: 'activityAssistant', label: 'Remote Assistant after an activity starts', unit: ON_OR_OFF },
    { name: 'screenSounds', label: 'Screen sounds', unit: ON_OR_OFF },
    {
      name: 'screenSensitivity',
      label: 'Screen sensitivity',
      unit: {
        kind: 'named values',
        names: [
          { value: 0, name: 'As the remote holds it' },
          { value: 1, name: 'Very Low' },
          { value: 2, name: 'Low' },
          { value: 3, name: 'Medium' },
          { value: 4, name: 'High' },
          { value: 5, name: 'Very High' },
        ],
      },
    },
    { name: 'TwelveHourClock', label: 'Clock', unit: CLOCK },
    { name: 'BackgroundColour', label: 'Background colour', unit: { kind: 'colour' } },
  ]);
});

test('the Harmony 600, 650, 665 and 700 each answer their family\'s three and the background colour, with what the reference leaves open said', () => {
  for (const model of ['Harmony 600', 'Harmony 650', 'Harmony 665', 'Harmony 700']) {
    assert.deepEqual(shown(model), FOUR_SLOT, model);
  }
});

test('the Harmony Touch answers its nine, the brightness a percent, the colour and its least contrast included', () => {
  assert.deepEqual(shown('Harmony Touch'), [
    { name: 'TwelveHourClock', label: 'Clock', unit: CLOCK },
    { name: 'ScreenBrightness', label: 'Screen brightness', unit: { kind: 'percent' } },
    { name: 'ScreenTimeout', label: 'Screen timeout', unit: SECONDS },
    { name: 'ScreenLockFlag', label: 'Lock screen', unit: ON_OR_OFF },
    { name: 'EditLock', label: 'Edit lock', unit: ON_OR_OFF },
    { name: 'KeyBrightness', label: 'Key brightness', unit: { kind: 'percent' } },
    {
      name: 'AccelFlag',
      label: 'Motion sensor',
      unit: ON_OR_OFF,
      notKnown: 'Whether a Harmony Touch has a motion sensor, and what the remote does when it reports, is not known.',
    },
    { name: 'BackgroundColour', label: 'Background colour', unit: { kind: 'colour' } },
    { name: 'BackgroundContrast', label: 'Least contrast with white text', unit: { kind: 'contrast ratio' } },
  ]);
});

test('the Harmony 300 and 350, whose family states no settings, answer not built as before', () => {
  for (const model of ['Harmony 300', 'Harmony 350']) {
    const document = recipe.create({ name: model });
    assert.throws(
      () => recipe.settings(document),
      (error: unknown) => error instanceof NotBuiltError

        && error.contract === `recipe.settings for the ${model}`,
      model,
    );
  }
});

test('every answer\'s unit is the caller\'s own: changing its named values changes no later answer', () => {

  const document = recipe.create({ name: 'Harmony One' });
  const namesOf = () => {

    const { unit } = recipe.settings(document).find((one) => one.name === 'screenSensitivity')!;
    assert.equal(unit.kind, 'named values');

    // Read only by its type; an application holding the answer may still write to it, which is the case held.
    return (unit as unknown as { names: { value: number; name: string }[] }).names;

  };

  const first = namesOf();
  first[0]!.name = 'changed';
  first.pop();

  assert.deepEqual(
    namesOf().map((one) => one.name),
    ['As the remote holds it', 'Very Low', 'Low', 'Medium', 'High', 'Very High'],
  );

});
