/**
 * An input of several codes that holds a key, built by us for a Harmony 300 and heard: a Philips television put on
 * its Satellite input by Watch TV, Source, a pause, Up held for two seconds, Down and OK.
 *
 * **What was run.** The document is the lab's `work/held-input-300/h300-held-input.json`: the unit's test setup with
 * the Knoll taken out and the catalogue's Philips 55POS9002 on the long press of the first device key, Watch TV putting
 * it on Satellite in the display and channel changing roles, and the Denon on CBL/SAT. It was synced through the unit's
 * adoption record, its build kept beside it as `.built.bin` and each run's journal beside that, and the bench test
 * `irtests/done/300-held-input.json` was run on it: the preamble, Off, Watch TV, Off. On this remote Off is the key
 * printed Power.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document built again here is the file the sync wrote**, byte for byte, at the moment its committed journal
 *    states.
 * 2. **Every frame heard is a code that file stores, and each step is the family's walk of the file**, `filemodel.ts`,
 *    started as the firmware starts a configuration, with the start up event table's one raised entry: the first Off,
 *    the LG TV's power on; Watch TV, the Denon's power on, the Philips's power toggle, the Denon's CBL/SAT, then the
 *    Philips's input, Source, Up's long press version, Down and OK, each the copy the input's list sends; the last Off,
 *    the Philips's power toggle. A frame is matched against both of each record's pointer groups, the code as stated
 *    and with its toggle bit flipped, and frames of one record's block are one send: nineteen frames of Up are the
 *    long press version, whose block holds nineteen, and not Up's own copy, whose block holds one.
 * 3. **The Philips's frames by shape**, after the Denon's input: one; a pause; nineteen alike, the same shape each,
 *    102 to 114 ms apart start to start on the host's clock and 107.6 ms on average, against 107.622 ms between the
 *    frames' starts in the stored block; one; one. Four shapes, no two alike.
 * 4. **Named by the document's own definitions**, through the codec's reading of a catalogue command,
 *    `documentcodes.ts`, which reads no byte of the file: Source, DirectionUp nineteen times, DirectionDown and OK, the
 *    codes the Philips's Satellite input lists in that order, and its PowerToggle before and after. The toggle bit
 *    alternates from one Philips send to the next: as stated, flipped, as stated across all nineteen frames of the held
 *    one, flipped, as stated, flipped.
 *
 * **The two things the test notes record as not looked into, and what the file says of each.**
 *
 * * **The first Off sent the LG TV's power on.** It is what the file sends from its start: the start up selects the
 *   map of the device on the lowest infrared group, the LG TV's, so Power is looked up there first, and the LG TV's
 *   Power flips its power variable, seeded off, to on, which sends its power on. Without the start up's selection
 *   Power is bound in no map the walk is in, and sends nothing. That the restart after the sync seeded the variables
 *   and ran the start up, the run is consistent with and does not show otherwise.
 * * **The last Off sent one frame of the Philips and nothing of the Denon.** It is all the file sends: Watch TV ends by
 *   selecting the map of its channel changing device, the Philips's, and Power there sends the Philips's one power
 *   code itself, as a device with one power code does in its own mode, `reference/architectures/harmony-300-350/memory.md`,
 *   and switches nothing else. The run ending after it took nothing away.
 *
 * **The control** walks the file with no start up: the first Off then sends nothing, so the LG TV's power on is the
 * start up's doing; and a frame of Up matched alone would read as Up's own copy as well as the long press version, so
 * the count of frames is what tells them apart.
 *
 * **What would have falsified it**: a frame no code of the file stores; a step other than the walk's; the nineteen
 * frames not alike, or not as many as the stored block; a Philips frame the document names otherwise than the input
 * lists; a Denon code on the last Off.
 *
 * **What this does not show**: the other four inputs that step and hold the same key; an input that steps from one to
 * the next, mixes codes and states or holds one code on its own, which the family refuses; the Harmony 350, which
 * runs the same configuration; how long the remote waits between codes, which the host's clock measures only roughly.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-300.md`;
 * `reference/architectures/harmony-300-350/memory.md` for the activity, a held input and the start up event table;
 * `filemodel.ts` and `takeover300.test.ts`, whose walk this uses. Logitech's client was not consulted: the question is
 * what a configuration of ours does on a remote, and Logitech's compile of the same input is the codec's test's
 * comparison, `noscreenactivity.test.ts`. **Which architectures**: the European Harmony 300 on firmware 1.4.0, one
 * unit, one run.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { buildFromRecipe, devices, irGroups, parse, type Container, type Pulse } from '@freeharmony-sdk/config/node';
import { irBlockWords, irHeaderPointers, pulsesOfWords } from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';

import { framesOfTrain, sameFrame } from '../../src/irmonitor.ts';
import type { Run } from '../../src/irsession.ts';
import { codesOf, documentCodes, namesOf, type DefinedDocument } from '../irmonitor/documentcodes.ts';
import { Remote, type Key, type Send } from './filemodel.ts';

const DOCUMENT = 'h300_held_input_document';
const RUN = 'h300_held_input_run';

/** The keys the run presses, by the scan codes `reference/remotes/harmony-300/keys.md` gives them. */
const SCANS: Readonly<Record<string, number>> = { Power: 3, WatchTV: 6 };
const scanOf = (key: Key): number => (typeof key === 'number' ? key : SCANS[key]!);

/** The steps after the preamble: Off, Watch TV, Off. */
const PRESSES = ['Power', 'WatchTV', 'Power'] as const;

/** Where the remote keeps a record's code as stated and with its toggle bit flipped: its pointer groups 0 and 3. */
const AS_STATED = 0;
const FLIPPED = 3;

const text = (name: string): string => new TextDecoder().decode(lab.require_(name));
const documentOf = (): DefinedDocument & Record<string, unknown> => JSON.parse(text(DOCUMENT));
const runOf = (): Run => JSON.parse(text(RUN)) as Run;

/** The committed sync's journal beside the document: the one whose command line ends in the flag. */
function journal(): string {

  const document = lab.imagePath(DOCUMENT)!;
  const found = readdirSync(dirname(document))
    .filter((one) => one.startsWith(`${basename(document)}.sync-`))
    .map((one) => readFileSync(join(dirname(document), one), 'utf8'))
    .filter((one) => one.split('\n')[0]!.endsWith(' --commit'));

  assert.equal(found.length, 1, 'one committed sync');

  return found[0]!;

}

/** The file the sync wrote, kept beside the document. */
function written(): Uint8Array {

  const path = `${lab.imagePath(DOCUMENT)!}.built.bin`;
  assert.ok(existsSync(path), 'the build is beside the document in the lab');

  return new Uint8Array(readFileSync(path));

}

/** A record's first block, as stated or flipped, cut into its frames. */
function blockFrames(c: Container, group: number, code: number, slot: number): Pulse[][] {

  const pointer = irHeaderPointers(c, irGroups(c)![group]!.addresses[code]!)[slot];
  const words = pointer ? irBlockWords(c, pointer) : undefined;

  return words === undefined ? [] : framesOfTrain(pulsesOfWords(words));

}

/** One send heard: the frames of one record's block, the codes it can be, and which way the toggle bit went. */
interface HeardSend {
  readonly codes: string[];
  readonly frames: number;
  readonly flipped: boolean;
  readonly pulses: (readonly Pulse[])[];
}

/**
 * A step's frames as the sends of the file they are. A frame is every record whose block holds a frame of its shape,
 * either way; a frame joins the send before it where a record of both holds more frames than that send has, and once
 * all are read a send of several frames is a record whose block holds exactly as many.
 */
function sendsOf(c: Container, frames: readonly (readonly Pulse[])[]): HeardSend[] {

  const groups = irGroups(c)!;
  const stored = groups.flatMap((group, at) => group.addresses.flatMap((_, code) => [AS_STATED, FLIPPED]
    .map((slot) => ({
      key: `${at}.${code}`,
      flipped: slot === FLIPPED,
      frames: blockFrames(c, at, code, slot),
    }))));
  const count = new Map(stored.map((one) => [one.key, one.frames.length]));
  const out: { codes: Set<string>; frames: number; flipped: boolean; pulses: (readonly Pulse[])[] }[] = [];

  for (const pulses of frames) {

    const matching = stored.filter((one) => one.frames.some((frame) => sameFrame(frame, pulses)));
    const last = out.at(-1);
    const shared = last === undefined ? [] : [...last.codes]
      .filter((key) => matching.some((one) => one.key === key) && count.get(key)! > last.frames);

    if (last !== undefined && shared.length > 0) {
      last.codes = new Set(shared);
      last.frames += 1;
      last.pulses.push(pulses);
      continue;
    }

    out.push({
      codes: new Set(matching.map((one) => one.key)),
      frames: 1,
      flipped: matching.length > 0 && matching.every((one) => one.flipped),
      pulses: [pulses],
    });

  }

  return out.map((one) => ({
    ...one,
    codes: [...one.codes].filter((key) => one.frames === 1 || count.get(key) === one.frames),
  }));

}

/** Each step's frames after the preamble, as heard. */
const stepFrames = (run: Run): (readonly Pulse[])[][] => run.steps.slice(1).map((step) => step.presses.map((press) => press.frame.pulses));

/** The walk of the file: started, or not, then each press, as `group.code`. */
function walked(c: Container, started: boolean): string[][] {

  const remote = new Remote(c, scanOf);
  const start = started ? remote.start() : [];
  const code = (one: Send): string => `${one.group}.${one.code}`;

  assert.deepEqual(start, [], 'the start up sends nothing');

  return PRESSES.map((key) => remote.act({ press: key }).map(code));

}

/** Whether each step's sends are the walk's, one for one and in order. */
const agrees = (sends: HeardSend[][], expected: string[][]): boolean[] => expected
  .map((codes, at) => sends[at]!.length === codes.length && codes.every((one, k) => sends[at]![k]!.codes.includes(one)));

/** A device's infrared group, by the label the file gives its name. */
function groupOf(c: Container, label: string): number {

  const group = devices(c).find((one) => one.name === label)?.group;
  assert.ok(group !== undefined, `${label} is a device of the file`);

  return group;

}

test('the document built again is the file the sync wrote, byte for byte, at the moment its journal states', lab.skipUnless(DOCUMENT), () => {

  const stamp = /stamped (\S+)/.exec(journal())?.[1];
  assert.equal(stamp, '2026-11-28T10:04:38');

  const built = buildFromRecipe(JSON.parse(text(DOCUMENT)), { builtAt: stamp });
  assert.equal(built.kind, 'configuration');

  const bytes = (built as { bytes: Uint8Array }).bytes;
  assert.deepEqual([bytes.length, Buffer.from(bytes).equals(Buffer.from(written()))], [149419, true]);

});

test('every frame heard is a code the file stores, and each step is the file\'s walk from its start up', lab.skipUnless(DOCUMENT, RUN), () => {

  const c = parse(written());
  const run = runOf();

  assert.deepEqual(run.steps.map((step) => step.instruction), [
    'Off the cable, point at the Flirc',
    'Off',
    'Watch TV, wait until the remote is done',
    'Off',
  ]);
  assert.deepEqual(run.steps[0]!.presses, []);

  const sends = stepFrames(run).map((frames) => sendsOf(c, frames));
  const expected = walked(c, true);

  assert.ok(sends.flat().every((one) => one.codes.length > 0), 'every frame a code of the file');
  assert.deepEqual(agrees(sends, expected), [true, true, true]);

  // By device: the LG TV, then the Denon and the Philips, then the Philips alone.
  const [lg, denon, philips] = ['LG_TV', 'Denon', 'Philips_TV'].map((label) => groupOf(c, label));
  const deviceOf = (key: string): number => Number(key.split('.')[0]);

  assert.deepEqual(expected.map((codes) => codes.map(deviceOf)), [
    [lg],
    [denon, philips, denon, philips, philips, philips, philips],
    [philips],
  ]);

  // The held code is one send of nineteen frames, the long press version's block, and not Up's own copy.
  const held = sends[1]![4]!;
  assert.deepEqual([held.frames, held.codes], [19, [expected[1]![4]]]);

});

test('the Philips\'s frames after the Denon\'s input: one, a pause, nineteen alike about 108 ms apart as stored, one, one', lab.skipUnless(DOCUMENT, RUN), () => {

  const c = parse(written());
  const step = runOf().steps[2]!;
  const philips = groupOf(c, 'Philips_TV');
  const sends = sendsOf(c, step.presses.map((press) => press.frame.pulses));

  // The Denon's input is the third send, and the Philips's input the four after it.
  const input = sends.slice(3);
  assert.deepEqual(input.map((one) => one.frames), [1, 19, 1, 1]);
  assert.ok(input.every((one) => one.codes.every((key) => Number(key.split('.')[0]) === philips)));

  // The shapes: nineteen alike, and no two of the four sends alike.
  const firsts = input.map((one) => one.pulses[0]!);
  assert.ok(input[1]!.pulses.every((one) => sameFrame(firsts[1]!, one)), 'nineteen frames of one shape');
  for (const [a, b] of [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] as const) {
    assert.equal(sameFrame(firsts[a]!, firsts[b]!), false, `send ${a} and send ${b} differ`);
  }

  // When each frame arrived, by the host's clock: the pause after Source, the nineteen's spacing, the two after.
  const at = step.presses.slice(-22).map((press) => press.atMs);
  const gaps = at.slice(1).map((one, k) => one - at[k]!);
  const nineteen = gaps.slice(1, 19);

  assert.equal(gaps[0], 424);
  assert.deepEqual([Math.min(...nineteen), Math.max(...nineteen)], [102, 114]);
  assert.deepEqual(gaps.slice(19), [224, 215]);

  // The stored block of the long press version: nineteen frames whose starts are 107.622 ms apart, and the heard
  // average within a millisecond of it.
  const code = Number(sends[4]!.codes[0]!.split('.')[1]);
  const pointer = irHeaderPointers(c, irGroups(c)![philips]!.addresses[code]!)[AS_STATED]!;
  const pulses = pulsesOfWords(irBlockWords(c, pointer)!);
  const starts: number[] = [];
  let clock = 0;
  let inFrame = false;

  for (const one of pulses) {
    if (one.mark && !inFrame) starts.push(clock);
    inFrame = one.mark || (inFrame && one.us < 10000);
    clock += one.us;
  }

  const periods = new Set(starts.slice(1).map((one, k) => one - starts[k]!));
  const average = nineteen.reduce((sum, one) => sum + one, 0) / nineteen.length;

  assert.deepEqual([starts.length, [...periods]], [19, [107622]]);
  assert.ok(Math.abs(average * 1000 - 107622) < 1000, `${average} ms on average`);

});

test('the document names the Philips\'s frames Source, DirectionUp nineteen times, DirectionDown and OK, its Satellite input in order, the toggle bit alternating', lab.skipUnless(DOCUMENT, RUN), () => {

  const document = documentOf();
  const codes = documentCodes(document);
  const run = runOf();

  // The input as the document's Philips definition lists it.
  const philips = (document['devices'] as unknown as Record<string, any>[]).find((one) => one['name'] === 'Philips TV')!;
  const satellite = (philips['definition']['record']['inputs']['list'] as Record<string, any>[]).find((one) => one['name'] === 'Satellite')!;

  assert.deepEqual(satellite['commands'], ['Source', { delayMs: 300 }, { command: 'DirectionUp', durationMs: 2000 }, 'DirectionDown', 'OK']);

  // Each Philips frame of the run by the document's name and which way its toggle bit went.
  const heard = run.steps.slice(1).flatMap((step) => step.presses.map((press) => codesOf(codes, press.frame.pulses)))
    .filter((found) => found.some((one) => one.device === 'Philips TV'))
    .map((found) => {
      const names = [...new Set(found.map((one) => `${one.command} ${one.flipped ? 'flipped' : 'as stated'}`))];
      assert.equal(names.length, 1, 'one name for each frame');
      return names[0]!;
    });

  assert.deepEqual(heard, [
    'PowerToggle as stated',
    'Source flipped',
    ...Array(19).fill('DirectionUp as stated'),
    'DirectionDown flipped',
    'OK as stated',
    'PowerToggle flipped',
  ]);

  // Every other frame by name: the LG TV's power on, the Denon's power on and its CBL/SAT.
  const others = run.steps.slice(1).flatMap((step) => step.presses.map((press) => namesOf(codes, press.frame.pulses)))
    .filter((names) => !names.some((one) => one.startsWith('Philips TV ')));

  assert.deepEqual(others, [['LG TV PowerOn'], ['Denon PowerOn', 'Denon PowerOn-MainZone'], ['Denon InputCbl/Sat']]);

});

test('the first Off is the LG TV\'s power on because the start up selects its map, and the last Off is the Philips\'s power code alone', lab.skipUnless(DOCUMENT, RUN), () => {

  const c = parse(written());
  const [lg, denon, philips] = ['LG_TV', 'Denon', 'Philips_TV'].map((label) => groupOf(c, label));
  const started = walked(c, true);

  // The LG TV is on the lowest group, whose map the start up selects.
  assert.equal(lg, 0);
  assert.deepEqual(started[0]!.map((key) => Number(key.split('.')[0])), [lg]);

  // The last Off: the Philips's one power code, the one Watch TV switched it with, and nothing of the Denon.
  assert.deepEqual(started[2], [started[1]![1]]);
  assert.equal(started[2]!.some((key) => Number(key.split('.')[0]) === denon), false);
  assert.equal(Number(started[2]![0]!.split('.')[0]), philips);

  // The control: with no start up the walk is in no device's map, and the first Off sends nothing.
  assert.deepEqual(walked(c, false)[0], []);

  // And a frame of Up alone is two codes of the file, Up's own copy and the long press version.
  const up = runOf().steps[2]!.presses[5]!.frame.pulses;
  assert.equal(sendsOf(c, [up])[0]!.codes.length, 2);

});
