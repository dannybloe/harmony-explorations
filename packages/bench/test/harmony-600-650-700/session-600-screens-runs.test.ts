/**
 * A device's screen stated in a document, and subscreens with their way back, as they ran on a Harmony 600: the third
 * bench test of a session of nine on the bench unit, on a document synced through its adoption record and run on the
 * infrared monitor.
 *
 * **What was run.** The lab's `work/bench-600-session/h600-session-a.json`, its build kept beside it, the session's first
 * document, which `session-600-keys-runs.test.ts` describes. What this run hears of it: the Denon's screen stated as its
 * Mute and two entries opening subscreens, Inputs and Sound; Inputs holding four inputs and an entry opening Tuner, a
 * subscreen inside it holding the tuner input; Sound holding three sound modes; and TV kijken's screen given an entry
 * opening Extra, which holds the Denon's movie mode. The bench test `irtests/done/600-subscreens.json`, "Harmony 600, a
 * device's screen stated, subscreens and their way back": All Off, into the Denon's device mode from Devices, its screen's
 * Mute, Inputs and back to the Denon on the key under the screen, Inputs again and Tuner, the tuner input, back to
 * Inputs and to the Denon, Sound and a sound mode, Exit; then Listen to Music, Extra, the movie mode, back to TV kijken,
 * and All Off.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The device's screen is the document's**, R35: the takeover's reading of the build gives the Denon's screen one
 *    command entry, Mute, sending the Denon's own Mute, where the build of the document before gives the catalogue's
 *    page, opening with Power Toggle; the two subscreens' entries are not commands and the takeover does not list them.
 * 2. **Every press is a code the build stores**, matched from its pulses against the build alone, `runs650.ts`; All Off
 *    with everything off, Exit in the Denon's mode, the start of TV kijken and the All Off after it are what the takeover
 *    walk of the build sends, the All Off held to the end's code first and the rest as a set as
 *    `session-600-keys-runs.test.ts` holds it. Exit on the Sound subscreen sent the Denon's Back, the code the Denon's
 *    map binds Exit to, so a key on a subscreen does what it does on the screen the subscreen hangs under.
 * 3. **A command on the stated screen and inside a subscreen sends its code once**, R35 and R36, each named by the
 *    document's own definitions and held to the command the document states at that place: the Denon's Mute on its own
 *    screen, the tuner input on Tuner, a subscreen inside a subscreen, the stereo mode on Sound, and the movie mode on TV
 *    kijken's Extra.
 * 4. **Opening a subscreen, paging and going back on the key under the screen send nothing**, R36: every such step is
 *    silent in the run and in the monitor's log, a second file written by another path, which holds exactly the run's
 *    frames, step for step. What each screen showed was seen at the bench and is in no file.
 *
 * **The control**: the command each pressed entry states, held to the next pressed entry's press, the last to the first's,
 * disagrees every time; and the build of the document before, which states no screen for the Denon, gives its screen
 * another first entry.
 *
 * **What would have falsified it**: a code on opening, paging or leaving a subscreen; an entry sending another code, or
 * none; Exit on a subscreen sending anything but the Denon's map's code; the build's Denon screen not the document's.
 *
 * **What this does not show**: how a screen or a subscreen looks, which is the codec's drawing and the person's eye; a
 * subscreen more than one level inside another; an entry's icon or colour; any model but the 600.
 *
 * **Sources checked first**: the session's test notes, `docs/test-notes/harmony-600.md`, "A bench session of nine
 * tests"; the session's `README.md` and `h600-session-a.inspect.txt` in the lab, the predictions; the Harmony 650's
 * `subscreens-runs.test.ts`, whose shape this follows, and `subscreen-way-back-runs.test.ts`; the codec's test of the
 * build, `packages/config/test/families/harmony-600-650-700/subscreens.test.ts`. Logitech's client was not consulted:
 * the question is what a configuration of ours does on a remote. **Which architectures**: the Harmony 600 on application
 * 0.2, one unit, one run; the 650 ran the same subscreens, its own tests.
 *
 * The document carries the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { beginTakeover, parse, type TakeoverStep } from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

import type { Step } from '../takeover/takeoverbench.ts';
import {
  PREAMBLE,
  asWalked,
  builtOf,
  documentOf,
  framesInSteps,
  heardCodes,
  heardNames,
  loggedFrames,
  runOf,
  statedOf,
  walkedCodes,
} from './runs650.ts';

const DOCUMENT = 'h600_session_a_document';
const RUN = 'h600_session_screens_run';
/** The monitor's log the run was filed from, shared with other sessions: only the run's window of it is read. */
const LOG = 'tuned_and_help_monitor_log';
/** The document the unit held before, which states no screen for the Denon. */
const BEFORE = 'h600_tilt_on_document';

/** The steps after the preamble, as the walk reads them; an entry of a screen is not a key and is held below. */
const STEPS: readonly Step[] = [
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: ['Devices', 'Denon'], presses: [] },
  { keys: ['Mute'], presses: [] },
  { keys: ['Inputs'], presses: [] },
  { keys: ['Right arrow', '< Denon'], presses: [] },
  { keys: ['Inputs', 'Right arrow', 'Tuner'], presses: [] },
  { keys: ['Input Tuner'], presses: [] },
  { keys: ['< Inputs', '< Denon'], presses: [] },
  { keys: ['Sound', 'Mode Stereo'], presses: [] },
  { keys: ['Exit'], presses: [{ device: 'Denon', key: 'Exit' }] },
  { keys: ['Back', 'Activities'], presses: [] },
  { keys: ['Listen to Music'], presses: [{ start: 'TV kijken' }] },
  { keys: ['Extra', 'Mode Movie'], presses: [] },
  { keys: ['< TV kijken'], presses: [] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
];

/** The steps the walk holds whole, and the All Off after TV kijken, held to the end's code first. */
const WALKED = [0, 9, 11];
const ALL_OFF = 14;

/** A command on a screen: its owner, the screen, `undefined` for the owner's own, and the entry's place on it. */
interface Entry {
  readonly owner: { readonly device: string } | { readonly activity: string };
  readonly subscreen: string | undefined;
  readonly item: number;
}

/** The steps that press a screen's command, by their place in `STEPS`, with the entry each presses. */
const ENTRIES: ReadonlyMap<number, Entry> = new Map([
  [2, { owner: { device: 'Denon' }, subscreen: undefined, item: 0 }],
  [6, { owner: { device: 'Denon' }, subscreen: 'Tuner', item: 0 }],
  [8, { owner: { device: 'Denon' }, subscreen: 'Sound', item: 2 }],
  [12, { owner: { activity: 'TV kijken' }, subscreen: 'Extra', item: 0 }],
]);

/** The steps that open, page or leave a subscreen, or move between screens. */
const SILENT = [1, 3, 4, 5, 7, 10, 13];

/** Exit in the Denon's mode. */
const EXIT = 9;

/** An entry of a screen as the document states it: a command, or a subscreen it opens. */
type Said = { readonly device: string; readonly command: string } | { readonly subscreen: string };

/** The part of the document this reads: each owner's screen and subscreens. */
interface Screened {
  readonly name: string;
  readonly screen?: readonly Said[];
  readonly subscreens?: readonly { readonly name: string; readonly screen: readonly Said[] }[];
}

/** The document's owner of an entry. */
function ownerOf(entry: Entry): Screened {

  const document = documentOf(DOCUMENT) as unknown as { devices: Screened[]; activities: Screened[] };
  const owner = 'device' in entry.owner
    ? document.devices.find((one) => one.name === (entry.owner as { device: string }).device)
    : document.activities.find((one) => one.name === (entry.owner as { activity: string }).activity);
  assert.ok(owner !== undefined, 'the document holds the owner');

  return owner;

}

/** The document's name for the command an entry states, `device command`. */
function stated(entry: Entry): string {

  const owner = ownerOf(entry);
  const screen = entry.subscreen === undefined
    ? owner.screen
    : owner.subscreens?.find((one) => one.name === entry.subscreen)?.screen;
  const item = screen?.[entry.item];
  assert.ok(item !== undefined && 'command' in item, `${entry.subscreen ?? 'the screen'} ${entry.item} states a command`);

  return `${item.device} ${item.command}`;

}

/** The Denon's screen as the takeover reads it off a build: each command entry's label and the codes it sends. */
function denonScreenOf(built: Uint8Array): [string, string[]][] {

  const denon = beginTakeover(parse(built)).devices.find((one) => one.name === 'Denon');
  assert.ok(denon !== undefined, 'the build holds the Denon');

  const screen = denon.screen;
  assert.ok(typeof screen !== 'string', 'the Denon\'s screen is read');

  // A pause on a device's screen would be a step without a code; the Denon's entries send codes alone.
  const codeOf = (step: TakeoverStep): string => ('pause' in step ? `pause ${step.pause}` : step.number ?? `code ${step.code}`);

  return screen.map((one) => [one.label, one.steps.map(codeOf)]);

}

test('the run is the bench test\'s steps, every press a code the build stores, All Off, Exit and the start as the walk predicts, and the log holds exactly its frames',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    const built = builtOf(DOCUMENT);
    const c = parse(built);
    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'All Off',
      'Centre key under Devices, choose Denon',
      'Mute on the screen',
      'Inputs',
      'Right arrow → < Denon',
      'Inputs → right arrow → Tuner',
      'Input Tuner',
      '< Inputs → < Denon',
      'Sound → Mode Stereo',
      'Exit',
      'Back, Activities',
      'Listen to Music, wait until the remote is done',
      'Extra → Mode Movie',
      '< TV kijken',
      'All Off, wait until the remote is done',
    ]);
    assert.deepEqual(run.steps[0]!.presses, []);
    assert.ok(run.steps.every((step) => step.reached), 'every step reached');

    const heard = heardCodes(built, run);
    const walked = walkedCodes(c, STEPS);
    const [end] = statedOf(c, 'TV kijken', 'end');

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.deepEqual(heard.map((step) => step.length), [0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 7, 1, 0, 4]);

    for (const at of WALKED) {
      assert.ok(asWalked(heard[at]!, walked[at]!), `${STEPS[at]!.keys.join(', ')}`);
    }

    assert.ok(heard[ALL_OFF]![0]!.includes(end as string), 'the end\'s code first');
    assert.ok(asWalked(heard[ALL_OFF]!, { sent: walked[ALL_OFF]!.sent, heard: [end as string] }), 'All Off\'s set');

    // The log, over the run's window alone: per step the frames the run holds, its presses and their repeats.
    const counted = run.steps.map((step) => step.presses.reduce((sum, one) => sum + 1 + one.repeats, 0));

    assert.deepEqual(framesInSteps(loggedFrames(LOG), run), counted);

  });

test('the Denon\'s screen is the one the document states: one command entry, its Mute, where the build before gives the catalogue\'s page',
  lab.skipUnless(DOCUMENT, BEFORE), () => {

    const document = documentOf(DOCUMENT) as unknown as { devices: Screened[] };
    const denon = document.devices.find((one) => one.name === 'Denon')!;

    assert.deepEqual(denon.screen, [{ device: 'Denon', command: 'Mute' }, { subscreen: 'Inputs' }, { subscreen: 'Sound' }]);
    assert.deepEqual(denon.subscreens!.map((one) => [one.name, one.screen.length]), [['Inputs', 5], ['Tuner', 1], ['Sound', 3]]);

    // The build's screen, the Mute's code by the number it spells, which the screen's press below was heard as.
    assert.deepEqual(denonScreenOf(builtOf(DOCUMENT)), [['Mute', ['2a4c0284e86e']]]);
    assert.equal(denonScreenOf(builtOf(BEFORE))[0]![0], 'Power Toggle');

  });

test('a command on the stated screen and inside a subscreen sends the code the document states there, once, and opening, paging and leaving send nothing',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    proves(35, ['harmony-600'], [
      'packages/bench/test/harmony-600-650-700/session-600-screens-runs.test.ts',
      'docs/test-notes/harmony-600.md#a-bench-session-of-nine-tests-7-december-2026',
    ]);
    proves(36, ['harmony-600'], [
      'packages/bench/test/harmony-600-650-700/session-600-screens-runs.test.ts',
      'docs/test-notes/harmony-600.md#a-bench-session-of-nine-tests-7-december-2026',
    ]);

    const run = runOf(RUN);
    const names = heardNames(documentOf(DOCUMENT), run);

    for (const [at, entry] of ENTRIES) {
      assert.deepEqual(names[at], [stated(entry)], `${STEPS[at]!.keys.join(', ')}`);
    }

    assert.deepEqual([...ENTRIES.keys()].map((at) => names[at]![0]), [
      'Denon Mute',
      'Denon InputTuner',
      'Denon ModeStereo',
      'Denon ModeMovie',
    ]);

    // Silent by the run and by the log, over each whole step.
    const inSteps = framesInSteps(loggedFrames(LOG), run);

    assert.deepEqual(SILENT.map((at) => names[at]), SILENT.map(() => []));
    assert.deepEqual(SILENT.map((at) => inSteps[at + 1]), SILENT.map(() => 0));

    // Exit on the Sound subscreen: the Denon's Back, which the document's definition also names Return.
    assert.deepEqual(names[EXIT], ['Denon Back or Denon Return']);

  });

test('the control: the command each pressed entry states disagrees with the next pressed entry\'s press',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const names = heardNames(documentOf(DOCUMENT), runOf(RUN));
    const entries = [...ENTRIES.entries()];

    // Each press held to the entry of the next step in the list, the last to the first's.
    const shifted = entries.map(([at], k) => names[at]![0] === stated(entries[(k + 1) % entries.length]![1]));

    assert.deepEqual(shifted, entries.map(() => false));

  });
