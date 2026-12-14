/**
 * Three commands tuned in a document and a device's input sent on every start, as they ran on a Harmony 600, a
 * Harmony 665 and a Harmony 700: the KPN box's Info sent three times a press, the Denon's Volume Up waiting 600 ms before
 * a held key repeats and then repeating every 200 ms, Kodi's Play held for a second on one press, and the Plasma's input
 * sent again on a start that puts it on the input it is already on. The Harmony 650's run of the same three commands is
 * `tuned-commands-runs.test.ts` beside this file, and the spare Harmony One's, run in the same session,
 * `../harmony-one/one-tuned-commands-runs.test.ts`. Every claim below is asked of each unit against its own files,
 * `UNITS`.
 *
 * **What was run.** The lab's `work/tuned-bench/h600-tuned.json`, `h665-tuned.json` and `h700-tuned.json`, each the
 * unit's test setup with its learned Channel Up, the document the unit held before, with four things stated and nothing
 * else changed: `sending` on the KPN's Info as `copies` 3, on the Denon's VolumeUp as `heldDelayMs` 600 and `heldPaceMs`
 * 200 and on Kodi's Play as `holdMs` 1000, and `alwaysSendInput` on the Plasma. Each was written to its unit through
 * the adoption record, `write-config.ts --document --adopted --fast`, its build kept beside it as `.built.bin` and the
 * write's journals beside that. The bench tests `irtests/done/600-tuned-and-always-send.json`,
 * `600-tuned-in-device-mode.json`, `665-tuned-and-always-send.json` and `700-tuned-and-always-send.json`. On the 600
 * the first ran in activities: All Off, Watch TV, Info, Volume Up tapped and held, Watch a Movie, Play, Watch a Movie
 * again, All Off. Its Watch TV is the setup's Kodi kijken, which sends Info to Kodi and Volume Up to the LG TV, neither
 * tuned, so the second ran the KPN's Info and the Denon's held Volume Up in device mode. On the 665 and the 700 one test
 * ran both parts, the device mode part after the activities. On the 665 Watch a Movie was pressed twice in its
 * repeated step; on the 700 the last two steps, back to the activity and All Off, were done as one.
 *
 * **What a run holds and what the log adds**, as for the 650's run: a run keeps a press as its first frame and counts
 * the frames after it as `repeats`, and starts a press again after a silence longer than its repeat window; the
 * monitor's log of the session keeps every frame with the silence before it, in whole milliseconds. One log holds
 * every run of the session, `reads/20261204T1218Z-ir-monitor.jsonl`.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The documents differ from the ones before in the four tunings alone**, read as JSON, and **each document built
 *    again is the file its unit was given**, byte for byte, at the moment the committed write's journal states, on the
 *    665 and the 700; not on the 600, whose file drew every state in one grey, `NOT_BUILT_AGAIN`.
 * 2. **The builds differ from the builds before in three infrared records and one state record.** Of every record of
 *    every infrared group, compared by what it holds, exactly three differ on each unit: the KPN's Info, the Denon's
 *    VolumeUp and Kodi's Play. Of the state variable table, one record differs in its moves, the Plasma's input: nine
 *    moves, each from any value in the tuned build and from a changed value in the build before, the same values and
 *    the same lists, which is `alwaysSendInput`, `reference/config-format/state.md`. Four or five more differ in their
 *    starting value alone: the clock, which each build seeds with the moment it was stamped, its second, minute, hour,
 *    day of the month counted from 0 and day of the week, each read here against the stamp its journal states.
 * 3. **Every press is a code the build stores and every step sends what the takeover walk of the build sends**,
 *    `runs650.ts`, a held key heard as two presses of one code, in the order the walk is sure of at every step but one,
 *    item 8.
 * 4. **Info at a count of 3 sent the frame and three repeat frames on all three**, the build's first block whole, four
 *    frames each the block's at its place, where the build before stores the frame and one.
 * 5. **The Denon's Volume Up held repeated about 597 ms after the press and then about every 199 ms on all three**, by
 *    the receiver, where the build's first block lasts 600.0 ms from its first frame and its held block 200.0, and the
 *    build before's 398.4 and 132.8; every repeat the held block's frame.
 * 6. **Play held a second sent ten frames on all three**, the build's first block and no held block, the tenth starting
 *    971 to 973 ms after the first, where nine of the code's frames last 970.8 ms and ten 1078.7.
 * 7. **Watch a Movie pressed again while Film kijken runs sent the Plasma's HDMI 2 and the Denon's Media Player**, named
 *    so by the document's own definitions, as the walk of the build predicts; the walk of the build before, whose
 *    Plasma input moves only on a change, predicts the Media Player alone.
 * 8. **At Watch a Movie from off the 665 and the 700 sent the Plasma's HDMI 2 before the Denon's Media Player**, where
 *    the walk of the build is sure of the reverse, the order the 600 sent from Kodi kijken and the 650 sent from off in
 *    `always-send-input-runs.test.ts`. By the runs' times the Plasma's input came 6200 and 6163 ms after its PowerOn
 *    and the Denon's 5056 and 5041 ms after its own, so the Plasma's went out about a second first; on the 600, where
 *    the Kodi's PowerToggle did not go out between the two PowerOns, 6696 and 3110 ms. This is a measurement of the
 *    order, and no cause is asserted, nor why the walk is sure of its own.
 *
 * **The controls.** The builds before, from the same setup with nothing tuned, read at the same places. On the 600 the
 * activity run is a heard control as well: Kodi's Info, untuned, sent three frames, its first block of two and its held
 * block once, the third starting 214.7 ms after the first where its first block lasts 215.7, as the 650's untuned Info
 * did; the LG TV's Volume Up, untuned, held, sent one group of twenty six frames, the held block's starting at 215.6 ms
 * and coming 108.1 ms apart on average where that block lasts 107.9: no wait beyond the code's own and its own pace.
 *
 * **What would have falsified it**: Info heard as fewer than four frames, or frames other than the block's; a held
 * Volume Up's first repeat inside the untuned 398.4 ms or its pace the untuned 132.8; Play shorter than a second; the
 * Plasma's HDMI 2 missing from the second Watch a Movie; a frame no code of the build stores; a step in another order
 * than the walk is sure of, the one of item 8 excepted.
 *
 * **What this does not show**: a tuned command sent by a start, a sequence or a screen entry; a lead in; the setting
 * off heard on these three units, which the 650's run of it did, `always-send-input-runs.test.ts`; how long a person
 * held each key, which nothing records. The host's clock puts the second group of the held Volume Up 597, 595 and 573
 * ms after the first on the 600, the 665 and the 700, where the receiver's sum is 596.9, 595.9 and 596.9: the host
 * stamps a frame when it reads it, and the 700's figure is not explained here beyond that.
 *
 * **Sources checked first**: the 650's runs of the same commands and of the setting,
 * `tuned-commands-runs.test.ts` and `always-send-input-runs.test.ts`, whose readings this follows;
 * `reference/infrared/sending.md`; `reference/config-format/infrared-records.md`, "Once, held and tail";
 * `reference/config-format/state.md`. Logitech's client was not consulted: the question is what a configuration of ours
 * does on a remote. **Which architectures**: the Harmony 600 on application 0.2, the 665 on 0.5 and the 700 on 2.8, one
 * unit each, two runs on the 600 and one on each of the others.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and lengths.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

import { buildFromRecipe, parse, recipe } from '@freeharmony-sdk/config/node';
import { stateRecords } from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';

import { framesOfTrain, sameFrame } from '../../src/irmonitor.ts';
import type { RunPress } from '../../src/irsession.ts';
import type { Step } from '../takeover/takeoverbench.ts';
import {
  NOT_BUILT_AGAIN,
  PREAMBLE,
  asWalked,
  builtOf,
  documentOf,
  framesOfPress,
  fromFirstMark,
  heardCodes,
  heardNames,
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
  walkedCodes,
  withRecordOf,
} from './runs650.ts';

const LOG = 'tuned_and_help_monitor_log';

/** A press of a run: the run by its lab name and the step's place in it, the preamble at 0. */
interface At {
  readonly run: string;
  readonly step: number;
}

/** One run of a unit: its instructions after the preamble, the walk's steps, its presses per step and its held step. */
interface UnitRun {
  readonly name: string;
  readonly instructions: readonly string[];
  readonly steps: readonly Step[];
  readonly presses: readonly number[];
  /** The place in `steps` of the held Volume Up, two presses of one code; undefined where the run has none. */
  readonly held: number | undefined;
  /** The place in `steps` of a step heard in another order than the walk is sure of, held as a set there. */
  readonly outOfOrder?: number;
}

/** One unit: its files, its runs, where each tuned command was pressed, and what each claim measured on it. */
interface TunedUnit {
  readonly model: string;
  readonly document: string;
  readonly before: string;
  readonly runs: readonly UnitRun[];
  readonly info: At;
  readonly hold: At;
  readonly play: At;
  readonly again: At;
  /** The build's length, and the place of the Plasma's input record in the state variable table. */
  readonly bytes: number;
  readonly plasmaInput: number;
  /** The held Volume Up: each group's repeats, the first repeat and the pace by the receiver, the pace by the host. */
  readonly repeats: readonly [number, number];
  readonly firstRepeat: number;
  readonly pace: number;
  readonly hostPace: number;
  /** Each frame of Info's press after the first, by the receiver; the tenth frame of Play. */
  readonly infoStarts: readonly number[];
  readonly playTenth: number;
}

/** The device mode part every unit ran: the KPN chosen, Info, the Denon chosen, Volume Up held, back to the activity. */
const DEVICE_MODE_INSTRUCTIONS = [
  'Centre key under Devices, choose KPN',
  'Info',
  'Centre key, then Centre key under Devices, choose Denon',
  'Hold Volume Up for three seconds',
  'Centre key under Activity',
];

const DEVICE_MODE_STEPS: readonly Step[] = [
  {
    keys: ['Devices', 'KPN'],
    presses: [],
  },
  {
    keys: ['Info'],
    presses: [{
      device: 'KPN',
      key: 'Info',
    }],
  },
  {
    keys: ['Devices', 'Denon'],
    presses: [],
  },
  {
    keys: ['Volume Up'],
    presses: [{
      device: 'Denon',
      key: 'VolumeUp',
    }],
  },
  {
    keys: ['Activity'],
    presses: [],
  },
];

const ALL_OFF: Step = { keys: ['All Off'], presses: [{ allOff: true }] };
const FILM: Step = { keys: ['Watch a Movie'], presses: [{ start: 'Film kijken' }] };
const PLAY: Step = { keys: ['Play'], presses: [{ key: 'Play' }] };

/** The activities part of the 665's and the 700's test: All Off, Watch a Movie, Play, Watch a Movie again. */
const ACTIVITY_INSTRUCTIONS = [
  'All Off',
  'Watch a Movie, wait until the remote is done',
  'Play',
  'Watch a Movie',
];

const UNITS: readonly TunedUnit[] = [
  {
    model: 'Harmony 600',
    document: 'h600_tuned_document',
    before: 'h600_learned_channel_up_document',
    runs: [
      {
        name: 'h600_tuned_run',
        instructions: [
          'All Off',
          'Watch TV, wait until the remote is done',
          'Info',
          'Volume Up, a short tap',
          'Hold Volume Up for three seconds',
          'Watch a Movie, wait until the remote is done',
          'Play',
          'Watch a Movie',
          'All Off',
        ],
        // This setup's Watch TV is Kodi kijken, the activity on its first activity key.
        steps: [
          ALL_OFF,
          { keys: ['Watch TV'], presses: [{ start: 'Kodi kijken' }] },
          { keys: ['Info'], presses: [{ key: 'Info' }] },
          { keys: ['Volume Up'], presses: [{ key: 'VolumeUp' }] },
          { keys: ['Volume Up'], presses: [{ key: 'VolumeUp' }] },
          FILM,
          PLAY,
          FILM,
          ALL_OFF,
        ],
        presses: [0, 3, 1, 1, 1, 5, 1, 2, 3],
        held: undefined,
      },
      {
        name: 'h600_tuned_device_mode_run',
        instructions: DEVICE_MODE_INSTRUCTIONS,
        steps: DEVICE_MODE_STEPS,
        presses: [0, 1, 0, 2, 0],
        held: 3,
      },
    ],
    info: { run: 'h600_tuned_device_mode_run', step: 2 },
    hold: { run: 'h600_tuned_device_mode_run', step: 4 },
    play: { run: 'h600_tuned_run', step: 7 },
    again: { run: 'h600_tuned_run', step: 8 },
    bytes: 786437,
    plasmaInput: 31,
    repeats: [2, 11],
    firstRepeat: 596.9,
    pace: 198.9,
    hostPace: 200.1,
    infoStarts: [106.8, 214.7, 322.5],
    playTenth: 973.4,
  },
  {
    model: 'Harmony 665',
    document: 'h665_tuned_document',
    before: 'h665_learned_channel_up_document',
    runs: [{
      name: 'h665_tuned_run',
      instructions: [...ACTIVITY_INSTRUCTIONS, ...DEVICE_MODE_INSTRUCTIONS, 'All Off'],
      // Watch a Movie was pressed twice in its repeated step.
      steps: [
        ALL_OFF,
        FILM,
        PLAY,
        { keys: ['Watch a Movie', 'Watch a Movie'], presses: [{ start: 'Film kijken' }, { start: 'Film kijken' }] },
        ...DEVICE_MODE_STEPS,
        ALL_OFF,
      ],
      presses: [0, 5, 1, 4, 0, 1, 0, 2, 0, 3],
      held: 7,
      outOfOrder: 1,
    }],
    info: { run: 'h665_tuned_run', step: 6 },
    hold: { run: 'h665_tuned_run', step: 8 },
    play: { run: 'h665_tuned_run', step: 3 },
    again: { run: 'h665_tuned_run', step: 4 },
    bytes: 999672,
    plasmaInput: 31,
    repeats: [2, 12],
    firstRepeat: 595.9,
    pace: 198.9,
    hostPace: 199.8,
    infoStarts: [107.8, 216.7, 324.5],
    playTenth: 971.4,
  },
  {
    model: 'Harmony 700',
    document: 'h700_tuned_document',
    before: 'h700_learned_channel_up_document',
    runs: [{
      name: 'h700_tuned_run',
      instructions: [...ACTIVITY_INSTRUCTIONS, ...DEVICE_MODE_INSTRUCTIONS, 'All Off'],
      // The last two steps were done as one: All Off's codes are in the step back to the activity.
      steps: [
        ALL_OFF,
        FILM,
        PLAY,
        FILM,
        ...DEVICE_MODE_STEPS.slice(0, -1),
        { keys: ['Activity', 'All Off'], presses: [{ allOff: true }] },
        { keys: [], presses: [] },
      ],
      presses: [0, 5, 1, 2, 0, 1, 0, 2, 3, 0],
      held: 7,
      outOfOrder: 1,
    }],
    info: { run: 'h700_tuned_run', step: 6 },
    hold: { run: 'h700_tuned_run', step: 8 },
    play: { run: 'h700_tuned_run', step: 3 },
    again: { run: 'h700_tuned_run', step: 4 },
    bytes: 1167600,
    plasmaInput: 32,
    repeats: [2, 12],
    firstRepeat: 596.9,
    pace: 198.9,
    hostPace: 199.9,
    infoStarts: [106.8, 214.7, 323.5],
    playTenth: 971.5,
  },
];

/** The press at a place, the first of its step unless another is asked. */
const pressAt = (at: At, which = 0): RunPress => runOf(at.run).steps[at.step]!.presses[which]!;

/** Every lab file a unit's claims read. */
const filesOf = (unit: TunedUnit): string[] => [unit.document, unit.before, ...unit.runs.map((one) => one.name)];

/** The presses of a unit's second Watch a Movie, by the document's names. */
const secondStart = (unit: TunedUnit): string[] => heardNames(documentOf(unit.document), runOf(unit.again.run))[unit.again.step - 1]!;

/** A stamp's clock as the build seeds it: second, minute, hour, day of the month from 0, day of the week from Sunday. */
function clockOf(stamp: string): number[] {

  const [date, time] = stamp.split('T');
  const [year, month, day] = date!.split('-').map(Number);
  const [hour, minute, second] = time!.split(':').map(Number);
  const weekday = new Date(Date.UTC(year!, month! - 1, day!)).getUTCDay();

  return [second!, minute!, hour!, day! - 1, weekday];

}

for (const unit of UNITS) {

  test(`${unit.model}: the document is the one before with the four tunings alone, and the build differs from the build before in three infrared records and the Plasma's input`,
    lab.skipUnless(unit.document, unit.before), () => {

      const document = documentOf(unit.document);

      assert.deepEqual(tuningsOf(document), {
        sending: [
          ['Denon VolumeUp', { heldDelayMs: 600, heldPaceMs: 200 }],
          ['KPN Info', { copies: 3 }],
          ['Kodi Play', { holdMs: 1000 }],
        ],
        alwaysSendInput: ['Plasma'],
      });
      assert.deepEqual(untunedOf(document), untunedOf(documentOf(unit.before)));

      // The infrared records: the Denon's VolumeUp, the KPN's Info and Kodi's Play, and no other.
      const tuned = parse(builtOf(unit.document));
      const before = parse(builtOf(unit.before));
      const now = heldRecords(tuned);
      const was = heldRecords(before);

      const differing = now.flatMap((group, g) => group
        .map((record, r) => (isDeepStrictEqual(record, was[g]![r]) ? '' : `${g}.${r}`))
        .filter((one) => one !== ''));

      assert.deepEqual(now.map((group) => group.length), was.map((group) => group.length));
      assert.deepEqual(differing, ['2.117', '3.24', '4.45']);

      // The state records: the Plasma's input, its moves from any value where they were from a changed one.
      const states = stateRecords(tuned)!;
      const statesBefore = stateRecords(before)!;
      const moves = states.flatMap((record, at) => (isDeepStrictEqual(record.values, statesBefore[at]!.values) ? [] : [at]));

      assert.equal(states.length, statesBefore.length);
      assert.deepEqual(moves, [unit.plasmaInput]);

      const input = states[unit.plasmaInput]!.values;
      const inputBefore = statesBefore[unit.plasmaInput]!.values;
      const withoutFrom = (values: typeof input): unknown[] => values.map((one) => ({ ...one, from: undefined }));

      assert.equal(input.length, 9);
      assert.ok(input.every((one) => one.from === -2), 'every move from any value');
      assert.ok(inputBefore.every((one) => one.from === -3), 'every move from a changed value before');
      assert.deepEqual(withoutFrom(input), withoutFrom(inputBefore));

      // Every other record that differs is one of the clock's five, in its starting value alone, each build's stamp.
      const others = states.flatMap((record, at) => (isDeepStrictEqual(record, statesBefore[at]) || at === unit.plasmaInput ? [] : [at]));

      assert.ok(others.every((at) => at < 5), `${others.join(', ')} are the clock's`);
      assert.ok(others.every((at) => isDeepStrictEqual({ ...states[at]!, first: 0 }, { ...statesBefore[at]!, first: 0 })));
      assert.deepEqual(states.slice(0, 5).map((one) => one.first), clockOf(stampOf(unit.document)));
      assert.deepEqual(statesBefore.slice(0, 5).map((one) => one.first), clockOf(stampOf(unit.before)));

    });

  // Not on a unit whose files no build makes again, the Harmony 600's.
  if (!NOT_BUILT_AGAIN.has(unit.model)) test(`${unit.model}: the document built again is the file the unit was given, byte for byte, at the moment its journal states`,
    lab.needing(lab.skipUnless(unit.document), lab.slow()), () => {

      // Opened as the write opened it, which gives every device and activity the id our record states.
      const built = buildFromRecipe(recipe.open(JSON.parse(text(unit.document))), { builtAt: stampOf(unit.document) });
      assert.equal(built.kind, 'configuration');

      const bytes = (built as { bytes: Uint8Array }).bytes;

      assert.deepEqual([bytes.length, Buffer.from(withRecordOf(bytes, builtOf(unit.document))).equals(Buffer.from(builtOf(unit.document)))], [unit.bytes, true]);

    });

  test(`${unit.model}: every press is a code the build stores, and every step sends what the walk of the build sends, in the order it is sure of but at the first Watch a Movie from off`,
    lab.skipUnless(...filesOf(unit)), () => {

      const built = builtOf(unit.document);
      const c = parse(built);

      for (const one of unit.runs) {

        const run = runOf(one.name);

        assert.deepEqual(run.steps.map((step) => step.instruction), [PREAMBLE, ...one.instructions]);
        assert.deepEqual(run.steps[0]!.presses, []);
        assert.ok(run.steps.every((step) => step.reached), 'every step reached');

        const heard = heardCodes(built, run);
        const walked = walkedCodes(c, one.steps);

        assert.ok(heard.flat().every((codes) => codes.length > 0), `${one.name}: every press a code of the build`);
        assert.deepEqual(heard.map((step) => step.length), one.presses, one.name);

        for (const [at, step] of heard.entries()) {

          // The held key: the press and the repeats the monitor started again after the wait, one code.
          if (at === one.held) {
            assert.ok(asWalked(step.slice(0, 1), walked[at]!), `${one.name}: the held key`);
            assert.ok(step[1]!.includes(walked[at]!.sent[0]!), `${one.name}: the held key's repeats`);
            continue;
          }

          // The first start from off is held as a set; its order is the test below.
          const sure = at === one.outOfOrder ? { ...walked[at]!, heard: [] } : walked[at]!;

          assert.ok(asWalked(step, sure), `${one.name}: ${one.instructions[at]}`);

        }

      }

    });

  test(`${unit.model}: Info at a count of 3 sent the frame and three repeat frames, the build's first block whole, where the build before stores the frame and one`,
    lab.skipUnless(unit.document, unit.before, unit.info.run, LOG), () => {

      const press = pressAt(unit.info);
      const tuned = recordOf(builtOf(unit.document), press.frame.pulses);
      const untuned = recordOf(builtOf(unit.before), press.frame.pulses);

      assert.deepEqual([shapes(tuned.once), tuned.count], [[67, 3, 3, 3], 3]);
      assert.deepEqual([shapes(untuned.once), untuned.count], [[67, 3], 1]);
      assert.deepEqual([shapes(tuned.held), shapes(untuned.held)], [[3], [3]]);
      assert.equal(ms(fromFirstMark(tuned.once)), 431.5);

      // Heard: the press and three frames after it, each the block's frame at its place.
      const frames = framesOfPress(loggedFrames(LOG), press);
      const stored = framesOfTrain(tuned.once);

      assert.equal(press.repeats, 3);
      assert.deepEqual(frames.map((one, at) => sameFrame(stored[at]!, one.pulses)), [true, true, true, true]);
      assert.deepEqual(startsOf(frames).map(ms), [0, ...unit.infoStarts]);

    });

  test(`${unit.model}: the Denon's Volume Up held repeated about 597 ms after the press and then about every 199 ms, as the document states, where the build before waits 398.4 and paces 132.8`,
    lab.skipUnless(unit.document, unit.before, unit.hold.run, LOG), () => {

      const first = pressAt(unit.hold, 0);
      const again = pressAt(unit.hold, 1);
      const tuned = recordOf(builtOf(unit.document), first.frame.pulses);
      const untuned = recordOf(builtOf(unit.before), first.frame.pulses);

      assert.deepEqual([ms(fromFirstMark(tuned.once)), ms(lengthOf(tuned.held))], [600, 200]);
      assert.deepEqual([ms(fromFirstMark(untuned.once)), ms(lengthOf(untuned.held))], [398.4, 132.8]);
      assert.deepEqual([shapes(tuned.once), shapes(tuned.held)], [[99, 99, 99], [99]]);

      // The press of three frames, the first block's, then the repeats, each the held block's frame.
      const all = [...framesOfPress(loggedFrames(LOG), first), ...framesOfPress(loggedFrames(LOG), again)];
      const once = framesOfTrain(tuned.once);
      const held = framesOfTrain(tuned.held)[0]!;

      assert.deepEqual([first.repeats, again.repeats], unit.repeats);
      assert.ok(all.slice(0, 3).every((one, at) => sameFrame(once[at]!, one.pulses)), 'the first block\'s three frames');
      assert.ok(all.slice(3).every((one) => sameFrame(held, one.pulses)), 'every repeat the held block\'s frame');

      const starts = startsOf(all);

      assert.equal(ms(starts[3]!), unit.firstRepeat);
      assert.equal(ms(pace(starts, 3)), unit.pace);
      assert.equal(Math.round((hostMs(all.at(-1)!) - hostMs(all[3]!)) / (all.length - 4) * 10) / 10, unit.hostPace);

    });

  test(`${unit.model}: Play held a second on one press sent ten frames, the build's first block, the fewest of the code's frames that last the second`,
    lab.skipUnless(unit.document, unit.before, unit.play.run, LOG), () => {

      const press = pressAt(unit.play);
      const tuned = recordOf(builtOf(unit.document), press.frame.pulses);
      const untuned = recordOf(builtOf(unit.before), press.frame.pulses);

      assert.deepEqual([shapes(tuned.once), shapes(tuned.held)], [[67, 3, 3, 3, 3, 3, 3, 3, 3, 3], []]);
      assert.deepEqual([shapes(untuned.once), shapes(untuned.held)], [[67, 3], [3]]);

      // Ten frames last the second and nine do not; the tenth starts at the block's last mark longer than a millisecond.
      const block = tuned.once.slice(tuned.once.findIndex((one) => one.mark));
      const tenth = block.findLastIndex((one) => one.mark && one.us > 1000);

      assert.deepEqual([ms(lengthOf(block)), ms(lengthOf(block.slice(0, tenth)))], [1078.7, 970.8]);

      // Heard: the press and nine frames after it, the block's ten.
      const frames = framesOfPress(loggedFrames(LOG), press);
      const stored = framesOfTrain(tuned.once);

      assert.equal(press.repeats, 9);
      assert.deepEqual(frames.map((one, at) => sameFrame(stored[at]!, one.pulses)), stored.map(() => true));
      assert.equal(ms(startsOf(frames).at(-1)!), unit.playTenth);

    });

  test(`${unit.model}: Watch a Movie pressed again while Film kijken runs sent the Plasma's HDMI 2 and the Denon's Media Player, where the build before predicts the Media Player alone`,
    lab.skipUnless(...filesOf(unit)), () => {

      const run = unit.runs.find((one) => one.name === unit.again.run)!;
      const at = unit.again.step - 1;
      const pairs = run.steps[at]!.presses.length;

      // Each press of Watch a Movie in the step: the Plasma's HDMI 2, then the Denon's Media Player.
      assert.deepEqual(secondStart(unit), Array.from({ length: pairs }, () => ['Plasma InputHdmi2', 'Denon InputMediaPlayer']).flat());

      // The walk of the build sends both, and of the build before the Media Player alone, at every press.
      const tuned = walkedCodes(parse(builtOf(unit.document)), run.steps)[at]!.sent;
      const before = walkedCodes(parse(builtOf(unit.before)), run.steps)[at]!.sent;

      assert.deepEqual(tuned, Array.from({ length: pairs }, () => ['1.32', '2.48']).flat());
      assert.deepEqual(before, Array.from({ length: pairs }, () => ['2.48']).flat());

    });

}

test('the Plasma\'s input was sent again on a start that put it on the input it was on, on the 600, the 665 and the 700 alike',
  lab.skipUnless(...UNITS.flatMap(filesOf)), () => {

    // Once on the 600 and the 700, twice on the 665, whose step pressed Watch a Movie twice.
    assert.deepEqual(UNITS.map((unit) => secondStart(unit).filter((one) => one === 'Plasma InputHdmi2').length), [1, 2, 1]);

  });

test('at Watch a Movie from off the 665 and the 700 sent the Plasma\'s HDMI 2 before the Denon\'s Media Player, where the walk of the build is sure of the reverse, and the 600 from Kodi kijken sent the reverse',
  lab.skipUnless(...UNITS.flatMap(filesOf)), () => {

    const [h600, h665, h700] = UNITS;

    // Each device's input after its own PowerOn, by the run's times, in ms.
    const inputAfterPower = (unit: TunedUnit, at: At): number[] => {

      const presses = runOf(at.run).steps[at.step]!.presses;
      const names = heardNames(documentOf(unit.document), runOf(at.run))[at.step - 1]!;
      const when = (name: string): number => presses[names.indexOf(name)]!.atMs;

      return [
        when('Plasma InputHdmi2') - when('Plasma PowerOn'),
        when('Denon InputMediaPlayer') - when('Denon PowerOn or Denon PowerOn-MainZone'),
      ];

    };

    for (const unit of [h665!, h700!]) {

      const run = unit.runs[0]!;
      const walked = walkedCodes(parse(builtOf(unit.document)), run.steps)[1]!;

      assert.deepEqual(heardNames(documentOf(unit.document), runOf(run.name))[1], [
        'Plasma PowerOn',
        'Kodi PowerToggle',
        'Denon PowerOn or Denon PowerOn-MainZone',
        'Plasma InputHdmi2',
        'Denon InputMediaPlayer',
      ], unit.model);

      // The walk: the Denon's Media Player, 2.48, before the Plasma's HDMI 2, 1.32, an order it is sure of.
      assert.deepEqual(walked.heard, ['1.63', '4.59', '2.118', '2.48', '1.32'], unit.model);
      assert.deepEqual(heardCodes(builtOf(unit.document), runOf(run.name))[1]!.slice(3), [['1.32'], ['2.48']], unit.model);

    }

    assert.deepEqual(heardNames(documentOf(h600!.document), runOf('h600_tuned_run'))[5], [
      'Plasma PowerOn',
      'Denon PowerOn or Denon PowerOn-MainZone',
      'LG TV PowerOff',
      'Denon InputMediaPlayer',
      'Plasma InputHdmi2',
    ]);

    // The Plasma's input about six seconds after its PowerOn on all three; the Denon's five on the 665 and the 700,
    // where the Kodi's PowerToggle went out between the two PowerOns, and three on the 600, where it did not.
    assert.deepEqual(inputAfterPower(h665!, { run: 'h665_tuned_run', step: 2 }), [6200, 5056]);
    assert.deepEqual(inputAfterPower(h700!, { run: 'h700_tuned_run', step: 2 }), [6163, 5041]);
    assert.deepEqual(inputAfterPower(h600!, { run: 'h600_tuned_run', step: 6 }), [6696, 3110]);

  });

test('Harmony 600, the control: Kodi\'s Info and the LG TV\'s Volume Up, untuned, sent their first block and then the held block at the code\'s own pace',
  lab.skipUnless('h600_tuned_document', 'h600_tuned_run', LOG), () => {

    const built = builtOf('h600_tuned_document');
    const run = runOf('h600_tuned_run');
    const log = loggedFrames(LOG);

    assert.deepEqual(heardNames(documentOf('h600_tuned_document'), run).slice(2, 5), [
      ['Kodi Info'],
      ['LG TV VolumeUp'],
      ['LG TV VolumeUp'],
    ]);

    // Info: the frame and one repeat frame, then the held block's once, starting as the first block ends.
    const info = run.steps[3]!.presses[0]!;
    const kodi = recordOf(built, info.frame.pulses);

    assert.deepEqual([shapes(kodi.once), shapes(kodi.held), kodi.count], [[67, 3], [3], 1]);
    assert.equal(ms(fromFirstMark(kodi.once)), 215.7);
    assert.deepEqual(startsOf(framesOfPress(log, info)).map(ms), [0, 106.8, 214.7]);

    // Volume Up tapped: its first block's two frames. Held: one group, the held block's frames at its own pace.
    const tap = run.steps[4]!.presses[0]!;
    const hold = run.steps[5]!.presses[0]!;
    const lg = recordOf(built, hold.frame.pulses);
    const frames = framesOfPress(log, hold);
    const starts = startsOf(frames);

    assert.deepEqual([ms(fromFirstMark(lg.once)), ms(lengthOf(lg.held))], [215.7, 107.9]);
    assert.deepEqual([tap.repeats, startsOf(framesOfPress(log, tap)).map(ms)], [1, [0, 106.7]]);
    assert.deepEqual([run.steps[5]!.presses.length, hold.repeats, frames.length], [1, 25, 26]);
    assert.ok(frames.slice(2).every((one) => sameFrame(framesOfTrain(lg.held)[0]!, one.pulses)), 'every repeat the held block\'s frame');
    assert.deepEqual([ms(starts[2]!), ms(pace(starts, 2))], [215.6, 108.1]);

  });
