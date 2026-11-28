/**
 * A held key's wait and pace tuned in a document, as they ran on a Harmony 350: the Denon's Volume Up waiting 600 ms
 * before a held key repeats and then repeating every 200 ms, in the test setup synced to the bench unit through its
 * adoption record.
 *
 * **What was run.** The lab's `work/held-key-350/h350-held-key.json`, the 350's test setup with the Denon's VolumeUp
 * stating `sending` as `heldDelayMs` 600 and `heldPaceMs` 200, and nothing on its VolumeDown; its build kept beside it.
 * The bench test `irtests/done/350-held-key.json`: the Denon's device key, a short press of the third, then Volume Up
 * tapped, Volume Up held three seconds and Volume Down held three seconds. Two earlier starts of the same test were
 * stopped in their first steps and are not the run.
 *
 * **What a run holds and what the log adds**, as for the 650's tuned run,
 * `../harmony-600-650-700/tuned-commands-runs.test.ts`:
 * a run keeps a press as its first frame and counts the frames after it as `repeats`, and starts a press again after a
 * silence longer than its repeat window; the silences between frames are in the monitor's log of the session, as the
 * receiver reported them, in whole milliseconds. So the times below are read off the log, added up from the first
 * frame's start, and the host's clock is given beside them where it measures the same interval.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **Every press is a code the build stores, and every step is the family's walk of the build**, `filemodel.ts`: the
 *    device key sends nothing, Volume Up and Volume Down send the Denon's two codes. The document names them VolumeUp
 *    and VolumeDown through its own definitions.
 * 2. **The build**: Volume Up's first block is its three frames and lasts 600.0 ms from its first frame, its held block
 *    one frame and 200.0 ms, where the same document built with nothing tuned gives 398.4 and 132.8; Volume Down's
 *    record is the untuned one.
 * 3. **A tap of Volume Up sent the first block's three frames**, as untuned, the press shorter than the block.
 * 4. **Held, Volume Up repeated 596.9 ms after the press's first frame by the receiver, 593 ms by the host's clock**,
 *    where the first block lasts 600.0 ms, the monitor taking the repeats as a second group; then eleven more frames,
 *    199.0 ms apart on average by the receiver and 200.3 by the host's clock, where the held block lasts 200.0.
 * 5. **The control, Volume Down held, not tuned**: one group of twenty one frames, 131.5 ms apart on average by the
 *    receiver over the whole hold, the first repeat 130.6 ms after the block's last frame, where its record's frames
 *    are 132.8 ms apart and its held block 132.8: no wait beyond the code's own and the code's own pace.
 *
 * The receiver reads every interval about 1 ms a frame short of the stored one, the untuned frames 131.6 ms apart where
 * 132.8 is stored, as on the 650; the tuned values are held within that.
 *
 * **What would have falsified it**: the first repeat of a held Volume Up within the untuned 398.4 ms, or its pace the
 * untuned 132.8; Volume Down waiting or pacing as Volume Up; a frame no code of the build stores.
 *
 * **What this does not show**: a count per press, which the document did not state; a tuned command sent by Watch TV,
 * a favourite or an input, which the run did not press; the Harmony 300, which runs the same configuration and the
 * same player and was not heard; how long the person held each key, which nothing records.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-350.md`; the 650's tuned run,
 * `tuned-commands-runs.test.ts`, whose reading of the log this follows; `reference/infrared/sending.md`, how a held key
 * repeats; `reference/architectures/harmony-300-350/firmware.md`, the player; the codec's test of the build,
 * `packages/config/test/families/commandsending.test.ts`. Logitech's client was not consulted: the question is what a
 * configuration of ours does on a remote. **Which architectures**: the Harmony 350 on firmware 1.4.0, one unit, one run.
 *
 * The document carries the setup and no account; this file asserts equalities, counts and lengths.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildFromRecipe, irGroups, parse, type Container, type Pulse } from '@freeharmony-sdk/config/node';
import { irBlockWords, irHeaderPointers, pulsesOfWords } from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';

import { CodeBook, framesOfTrain } from '../../src/irmonitor.ts';
import type { Run, RunPress } from '../../src/irsession.ts';
import {
  PREAMBLE,
  builtOf,
  documentOf,
  framesOfPress,
  heardCodes,
  heardNames,
  lengthOf,
  loggedFrames,
  runOf,
  startsOf,
} from '../harmony-600-650-700/runs650.ts';
import { Remote, type Action, type Key } from './filemodel.ts';

const DOCUMENT = 'h350_held_key_document';
const RUN = 'h350_held_key_run';
const LOG = 'h350_held_key_monitor_log';

/** The moment the committed sync stamped its build with, its journal's; the records do not depend on it. */
const BUILT_AT = '2026-11-28T19:09:53';

/** The keys the run presses, by the scan codes `reference/remotes/harmony-350/keys.md` gives them. */
const SCANS: Readonly<Record<string, number>> = { AvrGame: 7, VolumeUp: 49, VolumeDown: 52 };
const scanOf = (key: Key): number => (typeof key === 'number' ? key : SCANS[key]!);

/** The steps after the preamble: the third device key, the Denon's, short; Volume Up tapped and held; Volume Down. */
const STEPS: readonly Action[] = [
  { short: 'AvrGame' },
  { press: 'VolumeUp' },
  { press: 'VolumeUp' },
  { press: 'VolumeDown' },
];

/** The places in `STEPS` of the tap, the held Volume Up and the held Volume Down. */
const TAP = 1;
const HOLD = 2;
const DOWN = 3;

/** A record's first block and held block. */
interface StoredRecord {
  readonly once: readonly Pulse[];
  readonly held: readonly Pulse[];
}

/** The record of a build whose opening frame `pulses` is: one code of the build, read whole. */
function recordOf(built: Uint8Array, pulses: readonly Pulse[]): StoredRecord {

  const book = new CodeBook((name) => (name === 'built' ? built : undefined), ['built']);
  const codes = new Set(book
    .match(pulses)
    .filter((one) => one.opening)
    .map((one) => `${one.group}.${one.code}`));
  assert.equal(codes.size, 1, 'one code of the build');

  const [group, code] = [...codes][0]!.split('.').map(Number);
  const c: Container = parse(built);
  const address = irGroups(c)![group!]!.addresses[code!]!;
  const [once, held] = irHeaderPointers(c, address);
  const block = (pointer: number | undefined): Pulse[] => (pointer ? pulsesOfWords(irBlockWords(c, pointer)!) : []);

  return {
    once: block(once),
    held: block(held),
  };

}

/** A block's length from its first mark, its lead in left out, in microseconds. */
function fromFirstMark(block: readonly Pulse[]): number {

  const lead = block.findIndex((one) => one.mark);

  return lengthOf(block.slice(lead));

}

/** A block's frames as their numbers of durations. */
const shapes = (block: readonly Pulse[]): number[] => framesOfTrain(block).map((one) => one.length);

/** Microseconds as milliseconds to a tenth. */
const ms = (us: number): number => Math.round(us / 100) / 10;

/** The moment the host heard a frame, in milliseconds. */
const hostMs = (frame: { readonly at: string }): number => Date.parse(frame.at);

/** The press of a run's step, by its place among the steps after the preamble. */
const pressOf = (run: Run, step: number, at = 0): RunPress => run.steps[step + 1]!.presses[at]!;

/** The average of the intervals between consecutive starts from `from` on. */
function pace(starts: readonly number[], from: number): number {

  const intervals = starts.slice(from + 1).map((one, at) => one - starts[from + at]!);

  return intervals.reduce((sum, one) => sum + one, 0) / intervals.length;

}

/** The lab's document built with nothing tuned: the Denon's commands taken out, as the test setup states them. */
function untunedBuild(): Uint8Array {

  const document = structuredClone(documentOf(DOCUMENT)) as unknown as { devices: Record<string, unknown>[] };
  delete document.devices.find((one) => one['name'] === 'Denon')!['commands'];

  const built = buildFromRecipe(document, {
    builtAt: BUILT_AT,
    record: false,
  });
  assert.equal(built.kind, 'configuration');

  return (built as { bytes: Uint8Array }).bytes;

}

test('the run is the bench test\'s steps, and every press is a code the build stores, each step as the family\'s walk of the build',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const built = builtOf(DOCUMENT);
    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'Denon (the third device key, short press)',
      'Volume Up, a short tap',
      'Hold Volume Up for three seconds',
      'Hold Volume Down for three seconds',
    ]);
    assert.deepEqual(run.steps[0]!.presses, []);
    assert.ok(run.steps.every((step) => step.reached), 'every step reached');

    // The held Volume Up is two groups of one code, the monitor starting a press again after the wait.
    const heard = heardCodes(built, run);
    const c = parse(built);
    const remote = new Remote(c, scanOf);

    assert.deepEqual(remote.start(), [], 'the start up sends nothing');

    const walked = STEPS.map((action) => remote.act(action).map((one) => `${one.group}.${one.code}`));

    assert.deepEqual(heard, [[], [walked[TAP]!], [walked[HOLD]!, walked[HOLD]!], [walked[DOWN]!]]);
    assert.deepEqual(walked[0], []);
    assert.notDeepEqual(walked[TAP], walked[DOWN]);

    assert.deepEqual(heardNames(documentOf(DOCUMENT), run), [
      [],
      ['Denon VolumeUp'],
      ['Denon VolumeUp', 'Denon VolumeUp'],
      ['Denon VolumeDown'],
    ]);

  });

test('the build gives Volume Up a first block of 600 ms and a held block of 200, where untuned they are 398.4 and 132.8, and Volume Down the untuned record',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const document = documentOf(DOCUMENT) as unknown as {
      devices: { name: string; commands?: { [name: string]: { sending?: { [value: string]: number } } } }[];
    };

    // One command of the document is tuned: the Denon's VolumeUp.
    const stated = document.devices
      .filter((one) => one.commands !== undefined)
      .map((one) => [one.name, one.commands]);

    assert.deepEqual(stated, [['Denon', { VolumeUp: { sending: { heldDelayMs: 600, heldPaceMs: 200 } } }]]);

    const run = runOf(RUN);
    const built = builtOf(DOCUMENT);
    const untuned = untunedBuild();
    const up = pressOf(run, TAP).frame.pulses;
    const down = pressOf(run, DOWN).frame.pulses;
    const lengths = (record: StoredRecord): number[] => [ms(fromFirstMark(record.once)), ms(lengthOf(record.held))];

    const tuned = recordOf(built, up);

    assert.deepEqual([shapes(tuned.once), shapes(tuned.held)], [[99, 99, 99], [99]]);
    assert.deepEqual(lengths(tuned), [600, 200]);
    assert.deepEqual(lengths(recordOf(untuned, up)), [398.4, 132.8]);
    assert.deepEqual(lengths(recordOf(built, down)), [398.4, 132.8]);
    assert.deepEqual(recordOf(built, down), recordOf(untuned, down));

  });

test('Volume Up tapped sent its three frames, and held it repeated 597 ms after the press and then every 199 ms, as the document states',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    const run = runOf(RUN);
    const log = loggedFrames(LOG);
    const tap = pressOf(run, TAP);

    // A tap: the first block's three frames, 131.6 ms apart by the receiver where 132.8 is stored.
    assert.equal(tap.repeats, 2);
    assert.deepEqual(startsOf(framesOfPress(log, tap)).map(ms), [0, 131.6, 263.3]);

    // Held: the press of three frames, then the repeats, which the monitor took as a press of their own.
    const first = pressOf(run, HOLD, 0);
    const again = pressOf(run, HOLD, 1);
    const all = [...framesOfPress(log, first), ...framesOfPress(log, again)];

    assert.deepEqual([first.repeats, again.repeats], [2, 11]);
    assert.equal(all.length, 15);
    assert.equal(again.atMs - first.atMs, 593);

    const starts = startsOf(all);

    assert.equal(ms(starts[3]!), 596.9);
    assert.equal(ms(pace(starts, 3)), 199);
    assert.equal(Math.round((hostMs(all.at(-1)!) - hostMs(all[3]!)) / 11 * 10) / 10, 200.3);

  });

test('the control: Volume Down, not tuned, held, sent one group of twenty one frames at the code\'s own pace, with no wait',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    const run = runOf(RUN);
    const press = pressOf(run, DOWN);
    const frames = framesOfPress(loggedFrames(LOG), press);
    const starts = startsOf(frames);

    assert.deepEqual([run.steps[DOWN + 1]!.presses.length, press.repeats, frames.length], [1, 20, 21]);
    assert.equal(ms(pace(starts, 0)), 131.5);
    assert.equal(ms(starts[3]! - starts[2]!), 130.6);

  });
