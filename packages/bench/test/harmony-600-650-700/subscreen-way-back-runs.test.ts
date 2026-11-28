/**
 * A subscreen's way back on the key under the screen, built from a document, as it ran on a Harmony 650: the test setup
 * with the subscreens of the earlier subscreens run, built again with each subscreen's way back on the key under the
 * screen, synced to the bench unit through its adoption record and run on the infrared monitor.
 *
 * **What was run.** The lab's `work/subscreen-way-back-650/h650-way-back.json`, the same document as the subscreens run:
 * the Denon's own screen Mute, Inputs and Sound, Inputs holding four inputs and Tuner, a subscreen inside it, and TV
 * kijken's screen given Extra. Built as the family builds a subscreen now: its own name as its title, every corner one of
 * its entries, and the key under the screen, which a device's page draws "Back" over and an activity's "Devices", going
 * back to the screen above under `<` and that screen's name. The bench test `irtests/done/650-subscreen-way-back.json`:
 * All Off; the Denon from Devices; Inputs; its second page and the key under the screen; Inputs, its second page and
 * Tuner; the key under the screen twice; Watch TV, Extra and the key under the screen; All Off.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The instructions name what the build draws.** The bench test's keys were written from the built file, and each
 *    word the run's instructions give the key under the screen is the word the build's bottom line draws on that
 *    subscreen, every page of it, read back by `fourSlotBottomWords`: "< Denon" on Inputs, "< Inputs" on Tuner and
 *    "< TV kijken" on Extra; and that key's press on each enters the screen above, read back by `fourSlotWayBack`, the
 *    Denon's own screen, Inputs and TV kijken's working screen.
 * 2. **Every press is a code the build stores**, matched from its pulses against the build alone, `runs650.ts`; All Off
 *    and the start of TV kijken are what the takeover walk of the build sends.
 * 3. **Entering a subscreen, paging and every way back send nothing**: every step but Watch TV and the last All Off is
 *    silent. Which screen showed at each step was seen at the bench: the way back worked as the description predicts.
 *
 * **The control**: the Denon's own screen and TV kijken's working screen have no way back of that kind, their bottom line
 * drawing "Back" and "Devices", so the reading tells a subscreen from the screen it hangs under.
 *
 * **What would have falsified it**: a code on any step but the start and All Off; a word in the instructions the build does
 * not draw there, or a way back entering another screen than the one above.
 *
 * **What this does not show**: how the page looked beyond what the person reported, the white patch's width among it;
 * any model but the 650.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-650.md`; the codec's test of the build,
 * `packages/config/test/families/harmony-600-650-700/subscreens.test.ts`; `subscreens-runs.test.ts`, the earlier run of
 * the same setup, whose shape this follows; `reference/architectures/harmony-600-650-700/compiler.md`, "A page that
 * opens another: the favourites page". Logitech's client was not consulted: the question is what a configuration of ours
 * does on a remote. **Which architectures**: the Harmony 650 on application 0.4, one unit, one run; the 600, 665 and 700
 * build the same and have not run it.
 *
 * The document carries the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parse, type Container } from '@freeharmony-sdk/config/node';
import { fourSlotBottomWords, fourSlotOpenedScreens, fourSlotWayBack } from '@freeharmony-sdk/config/build';
import { modeRecords } from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

import type { Step } from '../takeover/takeoverbench.ts';
import {
  PREAMBLE,
  asWalked,
  builtOf,
  heardCodes,
  runOf,
  walkedCodes,
} from './runs650.ts';

const DOCUMENT = 'h650_way_back_document';
const RUN = 'h650_way_back_run';

/** The steps after the preamble, as the walk reads them; an entry of a screen is not a key and is held below. */
const STEPS: readonly Step[] = [
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: ['Devices', 'Denon'], presses: [] },
  { keys: ['Inputs'], presses: [] },
  { keys: ['Page right', '< Denon'], presses: [] },
  { keys: ['Inputs', 'Page right', 'Tuner'], presses: [] },
  { keys: ['< Inputs', '< Denon'], presses: [] },
  { keys: ['Watch TV'], presses: [{ start: 'TV kijken' }] },
  { keys: ['Extra'], presses: [] },
  { keys: ['< TV kijken'], presses: [] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
];

/** The steps the walk holds. */
const WALKED = [0, 6, 9];

/** The one mode whose corners open every screen named, by the names its corners draw. */
function modeOpening(c: Container, ...labels: string[]): number {

  const found = (modeRecords(c) ?? []).flatMap((_, mode) => {
    const opened = fourSlotOpenedScreens(c, mode).map((one) => one.label);
    return labels.every((label) => opened.includes(label)) ? [mode] : [];
  });
  assert.equal(found.length, 1, `modes opening ${labels.join(' and ')}`);

  return found[0]!;

}

/** The mode a corner of `mode` opens under `label`. */
function opened(c: Container, mode: number, label: string): number {

  const found = fourSlotOpenedScreens(c, mode).filter((one) => one.label === label);
  assert.equal(found.length, 1, `mode ${mode} opens ${label} once`);

  return found[0]!.mode;

}

/** The modes of the run: the Denon's own screen, its two subscreens on the way, TV kijken's and its Extra. */
function modesOf(c: Container): { denon: number; inputs: number; tuner: number; working: number; extra: number } {

  const denon = modeOpening(c, 'Inputs', 'Sound');
  const inputs = opened(c, denon, 'Inputs');
  const working = modeOpening(c, 'Extra');

  return {
    denon,
    inputs,
    tuner: opened(c, inputs, 'Tuner'),
    working,
    extra: opened(c, working, 'Extra'),
  };

}

test('the run is the bench test\'s steps, every press a code the build stores, All Off and the start as the walk predicts, and every other step silent',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const built = builtOf(DOCUMENT);
    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'All Off',
      'Devices → Denon',
      'Inputs',
      'Page right → < Denon',
      'Inputs → Page right → Tuner',
      '< Inputs → < Denon',
      'Watch TV, wait until the remote is done',
      'Extra',
      '< TV kijken',
      'All Off',
    ]);
    assert.deepEqual(run.steps[0]!.presses, []);
    assert.ok(run.steps.every((step) => step.reached), 'every step reached');

    const heard = heardCodes(built, run);
    const walked = walkedCodes(parse(built), STEPS);

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.deepEqual(heard.map((step) => step.length), [0, 0, 0, 0, 0, 0, 5, 0, 0, 3]);

    for (const at of WALKED) {
      assert.ok(asWalked(heard[at]!, walked[at]!), `${STEPS[at]!.keys.join(', ')}`);
    }

  });

test('the key under the screen on each subscreen draws the word the run pressed, on every page, and enters the screen above',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const c = parse(builtOf(DOCUMENT));
    const modes = modesOf(c);
    const pages = (mode: number): number => modeRecords(c)?.[mode]?.pages.length ?? 0;

    assert.deepEqual([modes.inputs, modes.tuner, modes.extra].map((mode) => [fourSlotWayBack(c, mode), fourSlotBottomWords(c, mode)]), [
      [{ label: '< Denon', mode: modes.denon }, Array(pages(modes.inputs)).fill('< Denon')],
      [{ label: '< Inputs', mode: modes.inputs }, Array(pages(modes.tuner)).fill('< Inputs')],
      [{ label: '< TV kijken', mode: modes.working }, Array(pages(modes.extra)).fill('< TV kijken')],
    ]);
    // Inputs has the two pages the run paged through.
    assert.equal(pages(modes.inputs), 2);

    // Each word the run's instructions give the key under the screen is one of those three.
    const pressed = runOf(RUN).steps
      .flatMap((step) => step.instruction.split(' → '))
      .filter((key) => key.startsWith('< '));

    assert.deepEqual(pressed, ['< Denon', '< Inputs', '< Denon', '< TV kijken']);

    proves(36, ['harmony-650'], ['docs/test-notes/harmony-650.md#a-subscreens-way-back-on-the-key-under-the-screen-28-november-2026']);

  });

test('the control: the Denon\'s own screen and TV kijken\'s working screen have no such way back, and draw Back and Devices',
  lab.skipUnless(DOCUMENT), () => {

    const c = parse(builtOf(DOCUMENT));
    const modes = modesOf(c);

    assert.equal(fourSlotWayBack(c, modes.denon), undefined);
    assert.equal(fourSlotWayBack(c, modes.working), undefined);
    assert.deepEqual(new Set(fourSlotBottomWords(c, modes.denon)), new Set(['Back']));
    assert.deepEqual(new Set(fourSlotBottomWords(c, modes.working)), new Set(['Devices']));

  });
