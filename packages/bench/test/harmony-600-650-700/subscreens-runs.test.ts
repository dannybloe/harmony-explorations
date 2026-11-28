/**
 * Subscreens, built from a document, as they ran on a Harmony 650: the test setup with subscreens on the Denon's own
 * screen and on TV kijken's, synced to the bench unit through its adoption record and run on the infrared monitor.
 *
 * **What was run.** The lab's `work/subscreens-650/h650-subscreens-tuned.json`, the test setup with the Denon's screen
 * stated as Mute and two entries opening subscreens, Inputs and Sound; Inputs holding four inputs and an entry opening
 * Tuner, a subscreen inside it holding the tuner input; Sound holding three sound modes; and TV kijken's screen given an
 * entry opening Extra, which holds the Denon's movie mode. The same document tunes three commands, which the tuned
 * commands' runs test holds. The bench test `irtests/done/650-subscreens.json`: into the Denon's device mode from
 * Devices, Inputs, an input, the page keys there and back, Tuner, the tuner input, back to Inputs and to the Denon,
 * Sound and a sound mode, Exit; then Watch TV, Extra, the movie mode, back to TV kijken, and All Off.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **Every press is a code the build stores**, matched from its pulses against the build alone, `runs650.ts`; All Off,
 *    the start of TV kijken and Exit in the Denon's mode are what the takeover walk of the build sends, the walk
 *    reading the Denon's own key map for Exit. Exit on the Sound subscreen sent the Denon's Back, the code the Denon's
 *    map binds Exit to, so a key on a subscreen does what it does on the screen the subscreen hangs under.
 * 2. **A command inside a subscreen sends its code once**, each named by the document's own definitions and held to the
 *    command the document's subscreen states at that place: the Denon's CBL/SAT on Inputs, the tuner input on Tuner, a
 *    subscreen inside a subscreen, the stereo mode on Sound, and the movie mode on TV kijken's Extra.
 * 3. **Opening a subscreen, paging through it and going back send nothing**: every such step is silent. Which screen
 *    showed at each step, the page counter on Inputs, and the sending mark flashing on a subscreen's command, were
 *    checked by eye at the bench, test notes.
 *
 * **The control**: the commands the document states on the other subscreens, held to the same presses, fail at every
 * step a subscreen's command was pressed.
 *
 * **What would have falsified it**: a code on opening or leaving a subscreen; a command inside one sending another
 * code, or none; Exit on a subscreen sending anything but the Denon's map's code for it.
 *
 * **What this does not show**: how a subscreen looks, which is the codec's drawing and the person's eye; a subscreen
 * more than one level inside another; any model but the 650.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-650.md`; the codec's test of the build,
 * `packages/config/test/families/harmony-600-650-700/subscreens.test.ts`; `reference/architectures/harmony-600-650-700/compiler.md`,
 * "A page that opens another: the favourites page", the construct a subscreen is built as. Logitech's client was not
 * consulted: the question is what a configuration of ours does on a remote. **Which architectures**: the Harmony 650 on
 * application 0.4, one unit, one run; the 600, 665 and 700 build the same subscreens and have not run them.
 *
 * The document carries the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parse } from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

import type { Step } from '../takeover/takeoverbench.ts';
import {
  PREAMBLE,
  asWalked,
  builtOf,
  documentOf,
  heardCodes,
  heardNames,
  runOf,
  walkedCodes,
} from './runs650.ts';

const DOCUMENT = 'h650_subscreens_document';
const RUN = 'h650_subscreens_run';

/** The steps after the preamble, as the walk reads them; an entry of a screen is not a key and is held below. */
const STEPS: readonly Step[] = [
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: ['Devices', 'Denon'], presses: [] },
  { keys: ['Inputs'], presses: [] },
  { keys: ['Input Cbl/Sat'], presses: [] },
  { keys: ['Page right', 'Page left'], presses: [] },
  { keys: ['Page right', 'Tuner'], presses: [] },
  { keys: ['Input Tuner'], presses: [] },
  { keys: ['Inputs', 'Denon'], presses: [] },
  { keys: ['Sound', 'Mode Stereo'], presses: [] },
  { keys: ['Exit'], presses: [{ device: 'Denon', key: 'Exit' }] },
  { keys: ['Watch TV'], presses: [{ start: 'TV kijken' }] },
  { keys: ['Page right', 'Extra'], presses: [] },
  { keys: ['Mode Movie'], presses: [] },
  { keys: ['TV kijken'], presses: [] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
];

/** The steps the walk holds. */
const WALKED = [0, 9, 10, 14];

/** A command on a subscreen: its owner, the subscreen and the entry's place on it. */
interface Entry {
  readonly owner: { readonly device: string } | { readonly activity: string };
  readonly subscreen: string;
  readonly item: number;
}

/** The steps that press a subscreen's command, by their place in `STEPS`, with the entry each presses. */
const ENTRIES: ReadonlyMap<number, Entry> = new Map([
  [3, { owner: { device: 'Denon' }, subscreen: 'Inputs', item: 0 }],
  [6, { owner: { device: 'Denon' }, subscreen: 'Tuner', item: 0 }],
  [8, { owner: { device: 'Denon' }, subscreen: 'Sound', item: 2 }],
  [12, { owner: { activity: 'TV kijken' }, subscreen: 'Extra', item: 0 }],
]);

/** The steps that open, page or leave a subscreen. */
const SILENT = [1, 2, 4, 5, 7, 11, 13];

/** The part of the document this reads: each owner's subscreens and their entries. */
interface Subscreened {
  readonly name: string;
  readonly subscreens?: readonly {
    readonly name: string;
    readonly screen: readonly ({ readonly device: string; readonly command: string } | { readonly subscreen: string })[];
  }[];
}

/** The document's name for the command an entry states, `device command`. */
function stated(entry: Entry): string {

  const document = documentOf(DOCUMENT) as unknown as {
    devices: Subscreened[];
    activities: Subscreened[];
  };
  const owner = 'device' in entry.owner
    ? document.devices.find((one) => one.name === (entry.owner as { device: string }).device)
    : document.activities.find((one) => one.name === (entry.owner as { activity: string }).activity);
  const item = owner?.subscreens
    ?.find((one) => one.name === entry.subscreen)
    ?.screen[entry.item];
  assert.ok(item !== undefined && 'command' in item, `${entry.subscreen} ${entry.item} states a command`);

  return `${item.device} ${item.command}`;

}

test('the run is the bench test\'s steps, and every press is a code the build stores, All Off, the start and Exit as the walk predicts',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const built = builtOf(DOCUMENT);
    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'All Off',
      'Devices → Denon',
      'Inputs',
      'Input Cbl/Sat',
      'Page right → Page left',
      'Page right → Tuner',
      'Input Tuner',
      'Inputs → Denon',
      'Sound → Mode Stereo',
      'Exit',
      'Watch TV, wait until the remote is done',
      'Page right until Extra shows → Extra',
      'Mode Movie',
      'TV kijken',
      'All Off',
    ]);
    assert.deepEqual(run.steps[0]!.presses, []);
    assert.ok(run.steps.every((step) => step.reached), 'every step reached');

    const heard = heardCodes(built, run);
    const walked = walkedCodes(parse(built), STEPS);

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.deepEqual(heard.map((step) => step.length), [0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 5, 0, 1, 0, 3]);

    for (const at of WALKED) {
      assert.ok(asWalked(heard[at]!, walked[at]!), `${STEPS[at]!.keys.join(', ')}`);
    }

  });

test('a command inside a subscreen sends the code the document states there, once, and opening, paging and leaving send nothing',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const names = heardNames(documentOf(DOCUMENT), runOf(RUN));

    for (const [at, entry] of ENTRIES) {
      assert.deepEqual(names[at], [stated(entry)], `${STEPS[at]!.keys.join(', ')}`);
    }

    assert.deepEqual([...ENTRIES.keys()].map((at) => names[at]![0]), [
      'Denon InputCbl/Sat',
      'Denon InputTuner',
      'Denon ModeStereo',
      'Denon ModeMovie',
    ]);
    assert.deepEqual(SILENT.map((at) => names[at]), SILENT.map(() => []));

    // Exit on the Sound subscreen: the Denon's Back, which the document's definition also names Return.
    assert.deepEqual(names[9], ['Denon Back or Denon Return']);

    proves(36, ['harmony-650'], ['docs/test-notes/harmony-650.md#subscreens-on-the-denons-screen-and-on-tv-kijken-28-november-2026']);

  });

test('the control: the commands stated on the other subscreens disagree with every press of a subscreen\'s command',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const names = heardNames(documentOf(DOCUMENT), runOf(RUN));
    const entries = [...ENTRIES.entries()];

    // Each press held to the entry of the next step in the list, the last to the first's.
    const shifted = entries.map(([at], k) => names[at]![0] === stated(entries[(k + 1) % entries.length]![1]));

    assert.deepEqual(shifted, entries.map(() => false));

  });
