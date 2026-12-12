/**
 * Two commands tuned in a document, as they ran on the bench Harmony 300: the Philips television's Info sent three
 * times a press, and the Denon's Volume Up waiting 600 ms before a held key repeats and then repeating every 200 ms.
 * The Harmony 350 heard the same wait and pace in `heldkey350.test.ts`; the Harmony 600, 650, 665 and 700 and the spare
 * Harmony One heard their session's tunings in `../harmony-600-650-700/tuned-commands-600-665-700-runs.test.ts`, its
 * 650 sibling and `../harmony-one/one-tuned-commands-runs.test.ts`.
 *
 * **What was run.** The lab's `work/tuned-bench/h300-tuned.json`, the unit's test setup with its learned Channel Up,
 * the document it held before, with two things stated and nothing else changed: `sending` on the Philips TV's Info as
 * `copies` 3 and on the Denon's VolumeUp as `heldDelayMs` 600 and `heldPaceMs` 200. It was synced through the adoption
 * record, its build kept beside it as `.built.bin` and the sync's journals beside that. Two bench tests ran on it with
 * nothing written between: `irtests/done/300-tuned.json`, Off, Watch TV, Info, Volume Up tapped and held, Off; and
 * `300-tuned-denon-key.json`, DVD, Volume Up held, Off. The first was written expecting Volume Up to reach the Denon;
 * this setup's Watch TV ends in the Philips's map, which sends Volume Up to the television, so the second reached the
 * Denon through its own device key.
 *
 * **What a run holds and what the log adds**: a run keeps a press as its first frame and counts the frames after it as
 * `repeats`; the monitor's log of the session keeps every frame with the silence before it. One log holds every run of
 * the session, `reads/20261204T1218Z-ir-monitor.jsonl`. The Philips's codes are RC6, whose toggle bit alternates from
 * one press to the next; the remote keeps each record both ways and the monitor's code book reads only the first, so
 * every frame is matched here against both, `sends300.ts`, and against the build alone.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document differs from the one before in the two tunings alone**, read as JSON, and **built again it is the
 *    file the unit was given**, 150103 bytes, at the moment the committed sync's journal states, 15:27:30.
 * 2. **The build differs from the build before in two infrared records**, the Denon's VolumeUp, 2.25, and the
 *    Philips's Info, 4.24, and in the state variable table only in the clock's five starting values, each build's
 *    stamp. Info's record holds a first block of three frames each way, where the build before holds one and a held
 *    block; the Volume Up's first block lasts 600.0 ms from its first frame and its held block 200.0, where the build
 *    before's last 398.4 and 132.8.
 * 3. **Every frame of both runs is a code the build stores, and every step is the family's walk of the build**,
 *    `filemodel.ts`, walked over the two runs in a row from the start up: a held key's frames one send, a press of
 *    another toggle another send. The second run's Off is the Denon's PowerOff because the first run's Watch TV
 *    switched it on and its Off did not switch it off.
 * 4. **The Denon's Volume Up held, on its own device key, repeated 596.0 ms after the press and then every 199.1 ms**
 *    by the receiver, sixteen frames, the first block's three and then the held block's, as the 650, 600, 665, 700, the
 *    spare One and the 350 heard it.
 * 5. **Info sent three frames, the tuned record's first block flipped, 107.2 and 214.3 ms after the first.**
 *
 * **What did not hold, or could not.** Info's three frames do not tell the tuning from a press: the Philips's
 * Volume Up, untuned, whose record holds one frame and a held block, sent three frames too on its short tap, 107.7 and
 * 215.3 ms apart. The person's press is not recorded, so a count of three on this remote is built and read back, and
 * heard as consistent with it, and not shown. The first run's Volume Up reached the Philips, as the walk of the build
 * predicts, so its tap and hold are a control and not the tuning: the hold sent twenty seven frames 107.2 ms apart on
 * average, the Philips's own held block lasting 107.6.
 *
 * **The controls.** The build before, read at the same places; the walk of the second run alone from the start up,
 * which predicts the Denon's PowerOn where the remote sent its PowerOff; the Philips's untuned Volume Up.
 *
 * **What would have falsified it**: the Denon's first repeat inside the untuned 398.4 ms or its pace the untuned 132.8;
 * a frame no record of the build holds either way; a step another than the walk's.
 *
 * **What this does not show**: a count of three heard apart from a press, above; a tuned command sent by an activity, a
 * favourite or an input; how long a person held each key. The last Off of the first run sent the Philips's PowerToggle
 * twice, 5393 ms apart and the second with its toggle bit flipped, which RC6 does on a new press, so it is walked as
 * two presses of Off; the run does not record how many times the person pressed it.
 *
 * **Sources checked first**: `heldinput300.test.ts` and `heldkey350.test.ts`, whose readings
 * this follows; `reference/infrared/sending.md`; `reference/config-format/infrared-records.md`;
 * `reference/remotes/harmony-300/keys.md` for the scan codes. Logitech's client was not consulted: the question is what
 * a configuration of ours does on a remote. **Which architectures**: the Harmony 300 on build 1.4.0, one unit, two runs.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and lengths.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

import { buildFromRecipe, devices, parse, recipe, type Container } from '@freeharmony-sdk/config/node';
import { stateRecords } from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';

import { framesOfTrain, sameFrame } from '../../src/irmonitor.ts';
import type { Run } from '../../src/irsession.ts';
import {
  PREAMBLE,
  builtOf,
  documentOf,
  framesOfPress,
  framesOfStep,
  fromFirstMark,
  heldRecords,
  hostMs,
  lengthOf,
  loggedFrames,
  ms,
  pace,
  recordOf,
  runOf,
  shapes,
  stampOf,
  startsOf,
  text,
  tuningsOf,
  untunedOf,
  withRecordOf,
} from '../harmony-600-650-700/runs650.ts';
import { Remote, type Action, type Key } from './filemodel.ts';
import { FLIPPED, blockFrames, sendsOf, type HeardSend } from './sends300.ts';
import { bytesApart, keyMapDifferences, volumeRerouted } from './volumerouting.ts';

const DOCUMENT = 'h300_tuned_document';
const BEFORE = 'h300_learned_channel_up_document';
const RUN = 'h300_tuned_run';
const DENON_RUN = 'h300_tuned_denon_key_run';
const LOG = 'tuned_and_help_monitor_log';
const FILES = [DOCUMENT, BEFORE, RUN, DENON_RUN, LOG];

/** The keys the runs press, by the scan codes `reference/remotes/harmony-300/keys.md` gives them. */
const SCANS: Readonly<Record<string, number>> = {
  Power: 3,
  WatchTV: 6,
  Dvd: 7,
  Info: 36,
  VolumeUp: 49,
};
const scanOf = (key: Key): number => (typeof key === 'number' ? key : SCANS[key]!);

/** The first run's steps after the preamble, each the presses of it, the last Off pressed twice. */
const FIRST: readonly (readonly Action[])[] = [
  [{ press: 'Power' }],
  [{ press: 'WatchTV' }],
  [{ press: 'Info' }],
  [{ press: 'VolumeUp' }],
  [{ press: 'VolumeUp' }],
  [{ press: 'Power' }, { press: 'Power' }],
];

/** The second run's: the Denon's device key short, Volume Up held, Off. */
const SECOND: readonly (readonly Action[])[] = [
  [{ short: 'Dvd' }],
  [{ press: 'VolumeUp' }],
  [{ press: 'Power' }],
];

/** Each step's presses as `group.code`, walked from the start up over the steps given, in a row. */
function walked(c: Container, steps: readonly (readonly Action[])[]): string[][] {

  const remote = new Remote(c, scanOf);
  assert.deepEqual(remote.start(), [], 'the start up sends nothing');

  return steps.map((step) => step.flatMap((action) => remote.act(action).map((one) => `${one.group}.${one.code}`)));

}

/**
 * A step's sends as presses: consecutive sends of one code with the toggle bit the same way are one press held, since
 * RC6 flips the bit on a new press and keeps it while a key is held, and a code without the bit is the same both ways.
 */
function pressesOf(sends: readonly HeardSend[]): HeardSend[] {

  const out: HeardSend[] = [];

  for (const one of sends) {

    const last = out.at(-1);
    const same = last !== undefined && last.flipped === one.flipped && isDeepStrictEqual(last.codes, one.codes);

    if (same) out[out.length - 1] = { ...last, frames: last.frames + one.frames, pulses: [...last.pulses, ...one.pulses] };
    else out.push(one);

  }

  return out;

}

/** A run's steps after the preamble as the presses of the build they are. */
const stepPresses = (c: Container, run: Run): HeardSend[][] => run.steps
  .slice(1)
  .map((step) => pressesOf(sendsOf(c, step.presses.map((press) => press.frame.pulses))));

/** Whether each step's presses are the walk's, one for one and in order. */
const agrees = (heard: HeardSend[][], expected: string[][]): boolean[] => expected
  .map((codes, at) => heard[at]!.length === codes.length && codes.every((one, k) => heard[at]![k]!.codes.includes(one)));

/** A stamp's clock as the build seeds it: second, minute, hour, day of the month from 0, day of the week from Sunday. */
function clockOf(stamp: string): number[] {

  const [date, time] = stamp.split('T');
  const [year, month, day] = date!.split('-').map(Number);
  const [hour, minute, second] = time!.split(':').map(Number);
  const weekday = new Date(Date.UTC(year!, month! - 1, day!)).getUTCDay();

  return [second!, minute!, hour!, day! - 1, weekday];

}

test('Harmony 300: the document is the one before with the two tunings alone, and the build differs from the build before in two infrared records and the clock',
  lab.skipUnless(DOCUMENT, BEFORE), () => {

    const document = documentOf(DOCUMENT);

    assert.deepEqual(tuningsOf(document), {
      sending: [
        ['Denon VolumeUp', { heldDelayMs: 600, heldPaceMs: 200 }],
        ['Philips TV Info', { copies: 3 }],
      ],
      alwaysSendInput: [],
    });
    assert.deepEqual(untunedOf(document), untunedOf(documentOf(BEFORE)));

    const tuned = parse(builtOf(DOCUMENT));
    const before = parse(builtOf(BEFORE));
    const now = heldRecords(tuned);
    const was = heldRecords(before);

    const differing = now.flatMap((group, g) => group
      .map((record, r) => (isDeepStrictEqual(record, was[g]![r]) ? '' : `${g}.${r}`))
      .filter((one) => one !== ''));

    assert.deepEqual(now.map((group) => group.length), was.map((group) => group.length));
    assert.deepEqual(differing, ['2.25', '4.24']);

    // Info: three frames each way where the build before holds one, both ways.
    const frames = (c: Container, slot: number): number => blockFrames(c, 4, 24, slot).length;

    assert.deepEqual([frames(tuned, 0), frames(tuned, FLIPPED)], [3, 3]);
    assert.deepEqual([frames(before, 0), frames(before, FLIPPED)], [1, 1]);

    // The state variable table: the clock's five starting values alone, each build's stamp.
    const states = stateRecords(tuned)!;
    const statesBefore = stateRecords(before)!;
    const differ = states.flatMap((record, at) => (isDeepStrictEqual(record, statesBefore[at]) ? [] : [at]));

    assert.deepEqual([states.length, differ], [statesBefore.length, [0, 1, 2, 3, 4]]);
    assert.ok(differ.every((at) => isDeepStrictEqual({ ...states[at]!, first: 0 }, { ...statesBefore[at]!, first: 0 })));
    assert.deepEqual(states.slice(0, 5).map((one) => one.first), clockOf(stampOf(DOCUMENT)));
    assert.deepEqual(statesBefore.slice(0, 5).map((one) => one.first), clockOf(stampOf(BEFORE)));

  });

test('Harmony 300: the document built again is the file the unit was given, at the moment its journal states, but for four devices\' volume keys, now the LG\'s on the TV key where that file sends the Denon\'s',
  lab.needing(lab.skipUnless(DOCUMENT), lab.slow()), () => {

    const built = buildFromRecipe(recipe.open(JSON.parse(text(DOCUMENT))), { builtAt: stampOf(DOCUMENT) });
    assert.equal(built.kind, 'configuration');

    const written = builtOf(DOCUMENT);
    // Outside our record, which carries the checksum of the document, filled with its whole key maps since.
    const bytes = withRecordOf((built as { bytes: Uint8Array }).bytes, written);

    assert.equal(stampOf(DOCUMENT), '2026-12-05T15:27:30');
    assert.deepEqual([bytes.length, written.length], [150103, 150103]);

    // The file was built before the codec routed a Harmony 300's volume to the TV key's device, `volumerouting.ts`:
    // the KPN's, the Kodi's, the Switch's and the Sony's volume up, volume down and mute bound to the Denon's lists
    // there and to the LG's now, and no other entry or byte apart. Neither run pressed a volume key in those modes.
    const now = parse(bytes);
    const then = parse(written);
    const differing = keyMapDifferences(now, then);
    assert.deepEqual(differing, volumeRerouted(devices(then).find((one) => one.name === 'Denon')!.group!, 4));
    const apart = bytesApart(now, then);
    assert.ok(apart > 0 && apart <= 2 * differing.length, `${apart} bytes apart`);

  });

test('Harmony 300: every frame of both runs is a code the build stores, and every step is the family\'s walk of the build over the two runs in a row',
  lab.skipUnless(DOCUMENT, RUN, DENON_RUN), () => {

    const c = parse(builtOf(DOCUMENT));
    const first = runOf(RUN);
    const second = runOf(DENON_RUN);

    assert.deepEqual(first.steps.map((step) => step.instruction), [
      PREAMBLE,
      'Off',
      'Watch TV, wait until the remote is done',
      'Info',
      'Volume Up, a short tap',
      'Hold Volume Up for three seconds',
      'Off',
    ]);
    assert.deepEqual(second.steps.map((step) => step.instruction), [PREAMBLE, 'DVD', 'Hold Volume Up for three seconds', 'Off']);
    assert.ok([...first.steps, ...second.steps].every((step) => step.reached), 'every step reached');

    const heard = [...stepPresses(c, first), ...stepPresses(c, second)];
    const expected = walked(c, [...FIRST, ...SECOND]);

    assert.ok(heard.flat().every((one) => one.codes.length > 0), 'every frame a code of the build');
    assert.deepEqual(agrees(heard, expected), expected.map(() => true));

    // Watch TV ends in the Philips's map, so Volume Up went to the television, 4.39, and Off to its PowerToggle.
    assert.deepEqual(expected, [
      ['0.38'],
      ['2.26', '4.41', '2.28', '4.53', '4.54', '4.55', '4.52'],
      ['4.24'],
      ['4.39'],
      ['4.39'],
      ['4.41', '4.41'],
      [],
      ['2.25'],
      ['2.27'],
    ]);

    // The Philips's toggle bit, press by press after Watch TV: Info, the tap, the hold, the two Offs.
    assert.deepEqual(heard.slice(2, 6).flat().map((one) => one.flipped), [true, false, true, false, true]);
    assert.deepEqual(heard.slice(2, 5).map((step) => step.map((one) => one.frames)), [[3], [3], [27]]);

    // The control: the second run walked alone from the start up predicts the Denon's PowerOn at its Off.
    assert.deepEqual(walked(c, SECOND).at(-1), ['2.26']);

  });

test('Harmony 300: the Denon\'s Volume Up held on its own device key repeated 596 ms after the press and then every 199 ms, as the document states, where the build before waits 398.4 and paces 132.8',
  lab.skipUnless(...FILES), () => {

    const step = runOf(DENON_RUN).steps[2]!;
    const [first, again] = step.presses;
    const tuned = recordOf(builtOf(DOCUMENT), first!.frame.pulses);
    const untuned = recordOf(builtOf(BEFORE), first!.frame.pulses);

    assert.deepEqual([ms(fromFirstMark(tuned.once)), ms(lengthOf(tuned.held))], [600, 200]);
    assert.deepEqual([ms(fromFirstMark(untuned.once)), ms(lengthOf(untuned.held))], [398.4, 132.8]);
    assert.deepEqual([shapes(tuned.once), shapes(tuned.held)], [[99, 99, 99], [99]]);

    // The press of three frames, the first block's, then the repeats, each the held block's frame.
    const all = [...framesOfPress(loggedFrames(LOG), first!), ...framesOfPress(loggedFrames(LOG), again!)];
    const once = framesOfTrain(tuned.once);
    const held = framesOfTrain(tuned.held)[0]!;

    assert.deepEqual([step.presses.length, first!.repeats, again!.repeats, all.length], [2, 2, 12, 16]);
    assert.ok(all.slice(0, 3).every((one, at) => sameFrame(once[at]!, one.pulses)), 'the first block\'s three frames');
    assert.ok(all.slice(3).every((one) => sameFrame(held, one.pulses)), 'every repeat the held block\'s frame');

    const starts = startsOf(all);

    assert.equal(ms(starts[3]!), 596);
    assert.equal(ms(pace(starts, 3)), 199.1);
    assert.equal(Math.round((hostMs(all.at(-1)!) - hostMs(all[3]!)) / (all.length - 4) * 10) / 10, 200.7);

  });

test('Harmony 300: Info sent three frames of the tuned record, and the Philips\'s untuned Volume Up sent three on a tap too, so the count is not told from a press',
  lab.skipUnless(...FILES), () => {

    const c = parse(builtOf(DOCUMENT));
    const before = parse(builtOf(BEFORE));
    const log = loggedFrames(LOG);
    const run = runOf(RUN);

    // Info: three frames, each the tuned record's first block flipped at its place.
    const info = framesOfStep(log, run, 3);
    const stored = blockFrames(c, 4, 24, FLIPPED);

    assert.deepEqual(info.map((one, at) => sameFrame(stored[at]!, one.pulses)), [true, true, true]);
    assert.deepEqual(startsOf(info).map(ms), [0, 107.2, 214.3]);

    // Read against the build before, the same three frames are three sends of a one frame block.
    assert.deepEqual(sendsOf(before, info.map((one) => one.pulses)).map((one) => [one.codes, one.frames]), [
      [['4.24'], 1],
      [['4.24'], 1],
      [['4.24'], 1],
    ]);

    // The Philips's Volume Up, untuned in both builds: one frame and a held block, and the tap sent three.
    const tap = framesOfStep(log, run, 4);
    const volume = (one: Container): number[] => [0, 1, FLIPPED].map((slot) => blockFrames(one, 4, 39, slot).length);

    assert.deepEqual([volume(c), volume(before)], [[1, 1, 1], [1, 1, 1]]);
    assert.deepEqual(startsOf(tap).map(ms), [0, 107.7, 215.3]);

    // Held, the television's own pace: twenty seven frames, 107.2 ms apart on average, its held block 107.6.
    const hold = framesOfStep(log, run, 5);
    const record = recordOf(builtOf(DOCUMENT), tap[0]!.pulses);

    assert.deepEqual([hold.length, ms(pace(startsOf(hold), 0))], [27, 107.2]);
    assert.deepEqual([ms(fromFirstMark(record.once)), ms(lengthOf(record.held)), record.count], [107.6, 107.6, 1]);

  });

test('Harmony 300: the last Off sent the Philips\'s PowerToggle twice, the second 5393 ms later with its toggle bit flipped',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const c = parse(builtOf(DOCUMENT));
    const presses = runOf(RUN).steps[6]!.presses;
    const sends = sendsOf(c, presses.map((press) => press.frame.pulses));

    assert.deepEqual(sends.map((one) => [one.codes, one.flipped]), [[['4.41'], false], [['4.41'], true]]);
    assert.equal(presses[1]!.atMs - presses[0]!.atMs, 5393);

  });
