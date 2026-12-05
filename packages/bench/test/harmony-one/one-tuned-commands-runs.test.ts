/**
 * Three commands tuned in a document and a device's input sent on every start, as they ran on the spare Harmony One:
 * the KPN box's Info sent three times a press, the Denon's Volume Up waiting 600 ms before a held key repeats and then
 * repeating every 200 ms, the Denon's Mute held for a second on one press, and the Plasma's input sent again on a start
 * that puts it on the input it is already on. The Harmony 600, 665 and 700 ran the same session's tunings,
 * `../harmony-600-650-700/tuned-commands-600-665-700-runs.test.ts`, whose reading this follows; the One's third tuning
 * is the Denon's Mute where theirs is Kodi's Play.
 *
 * **What was run.** The lab's `work/tuned-bench/one-tuned.json`, the spare's test setup with its learned Channel Up,
 * the document it held before, with four things stated and nothing else changed: `sending` on the KPN's Info as
 * `copies` 3, on the Denon's VolumeUp as `heldDelayMs` 600 and `heldPaceMs` 200 and on the Denon's Mute as `holdMs`
 * 1000, and `alwaysSendInput` on the Plasma. It was written to the spare through the adoption record, its build kept
 * beside it as `.built.bin` and the write's journals beside that. The bench test,
 * `irtests/done/one-tuned-and-always-send.json`, ran: Off, TV kijken, Info, Volume Up tapped and held, Mute, Film
 * kijken, Film kijken again, Off. TV kijken sends Info to the KPN and Volume Up and Mute to the Denon.
 *
 * **What a run holds and what the log adds**: a run keeps a press as its first frame and counts the frames after it as
 * `repeats`, and starts a press again after a silence longer than its repeat window; the monitor's log of the session
 * keeps every frame with the silence before it. One log holds every run of the session,
 * `reads/20261204T1218Z-ir-monitor.jsonl`.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document differs from the one before in the four tunings alone**, read as JSON, and **built again it is the
 *    file the spare was given**, byte for byte, at the moment the committed write's journal states, 15:40:45.
 * 2. **The build differs from the build before in three infrared records and one state record.** Of every record of
 *    every infrared group exactly three differ: the Denon's Mute, 2.75, the Denon's VolumeUp, 2.117, and the KPN's
 *    Info, 3.24. Of the state variable table one record differs in its moves, the Plasma's input, record 43: each move
 *    from any value in the tuned build and from a changed value in the build before, the same values and lists, which
 *    is `alwaysSendInput`, `reference/config-format/state.md`. The others that differ are the clock's, in their starting
 *    value alone, each build's stamp.
 * 3. **Every press is a code the build stores and every step sends what the takeover walk of the build sends**, in the
 *    order the walk is sure of, `runs650.ts`, a held key heard as two presses of one code.
 * 4. **Info at a count of 3 sent the frame and three repeat frames**, the build's first block whole, the frames
 *    starting 107.9, 216.7 and 324.6 ms after the first, where the build before stores the frame and one.
 * 5. **The Denon's Volume Up held repeated 598 ms after the press and then about every 199.1 ms** by the receiver,
 *    where the build's first block lasts 600.0 ms from its first frame and its held block 200.0, and the build before's
 *    398.4 and 132.8; every repeat the held block's frame. The tap sent the first block's three frames and nothing more.
 * 6. **Mute held a second on one press sent eight frames**, the build's first block and no held block, the eighth
 *    starting 933.5 ms after the first, where seven of the code's frames last 941.3 ms and eight 1075.8: the fewest that
 *    last the second. The build before stores three frames and a held block.
 * 7. **Film kijken chosen again while it runs sent the Plasma's HDMI 2 and the Denon's Media Player**, named so by the
 *    document's own definitions, as the walk of the build predicts; the walk of the build before, whose Plasma input
 *    moves only on a change, predicts the Media Player alone. That is requirement 95 heard on a Harmony One.
 *
 * **The controls.** The build before, from the same setup with nothing tuned, read at the same places and walked over
 * the same steps; and the tap of Volume Up, which sends three frames on either build and so cannot tell them apart,
 * where the held key can.
 *
 * **What would have falsified it**: Info heard as fewer than four frames, or frames other than the block's; a held
 * Volume Up's first repeat inside the untuned 398.4 ms or its pace the untuned 132.8; Mute ending short of a second or
 * repeating a held block; the Plasma's HDMI 2 missing from the second Film kijken; a frame no code of the build stores.
 *
 * **What this does not show**: a tuned command sent by a start, a sequence or a screen entry; the setting off heard on
 * a One; how long a person held each key, which nothing records. The host's clock puts the held Volume Up's repeats
 * 204 ms apart where the receiver's sum is 199.1: the host stamps a frame when it reads it.
 *
 * **Sources checked first**: the spare's test notes; the 650's runs of the same commands and of the setting,
 * `../harmony-600-650-700/tuned-commands-runs.test.ts` and `always-send-input-runs.test.ts`;
 * `reference/infrared/sending.md`; `reference/config-format/infrared-records.md`, "Once, held and tail";
 * `reference/config-format/state.md`. Logitech's client was not consulted: the question is what a configuration of ours
 * does on a remote. **Which architectures**: the Harmony One on application 3.4, the spare, one run.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and lengths.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

import { buildFromRecipe, parse, recipe } from '@freeharmony-sdk/config/node';
import { stateRecords } from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

import { framesOfTrain, sameFrame } from '../../src/irmonitor.ts';
import type { RunPress } from '../../src/irsession.ts';
import type { Step } from '../takeover/takeoverbench.ts';
import {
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
} from '../harmony-600-650-700/runs650.ts';

const DOCUMENT = 'one_spare_tuned_document';
const BEFORE = 'one_spare_learned_channel_up_document';
const RUN = 'one_spare_tuned_run';
const LOG = 'tuned_and_help_monitor_log';
const FILES = [DOCUMENT, BEFORE, RUN, LOG];

/** The place of the Plasma's input in the state variable table. */
const PLASMA_INPUT = 43;

const INSTRUCTIONS = [
  'Off',
  'Activities, TV kijken, wait until the remote is done',
  'Info',
  'Volume Up, a short tap',
  'Hold Volume Up for three seconds',
  'Mute',
  'Activities, Film kijken, wait until the remote is done',
  'Activities, Film kijken',
  'Off',
];

const OFF: Step = { keys: ['Off'], presses: [{ allOff: true }] };
const FILM: Step = { keys: ['Activities', 'Film kijken'], presses: [{ start: 'Film kijken' }] };
const VOLUME_UP: Step = { keys: ['Volume Up'], presses: [{ key: 'VolumeUp' }] };

/** The run's steps after the preamble, as the walk reads them. */
const STEPS: readonly Step[] = [
  OFF,
  { keys: ['Activities', 'TV kijken'], presses: [{ start: 'TV kijken' }] },
  { keys: ['Info'], presses: [{ key: 'Info' }] },
  VOLUME_UP,
  VOLUME_UP,
  { keys: ['Mute'], presses: [{ key: 'VolumeMute' }] },
  FILM,
  FILM,
  OFF,
];

/** The place in `STEPS` of the held Volume Up, heard as two presses of one code. */
const HELD = 4;

/** The press at a step of the run, the first unless another is asked. */
const pressAt = (step: number, which = 0): RunPress => runOf(RUN).steps[step]!.presses[which]!;

/** A stamp's clock as the build seeds it: second, minute, hour, day of the month from 0, day of the week from Sunday. */
function clockOf(stamp: string): number[] {

  const [date, time] = stamp.split('T');
  const [year, month, day] = date!.split('-').map(Number);
  const [hour, minute, second] = time!.split(':').map(Number);
  const weekday = new Date(Date.UTC(year!, month! - 1, day!)).getUTCDay();

  return [second!, minute!, hour!, day! - 1, weekday];

}

test('Harmony One: the document is the one before with the four tunings alone, and the build differs from the build before in three infrared records and the Plasma\'s input',
  lab.skipUnless(DOCUMENT, BEFORE), () => {

    const document = documentOf(DOCUMENT);

    assert.deepEqual(tuningsOf(document), {
      sending: [
        ['Denon VolumeUp', { heldDelayMs: 600, heldPaceMs: 200 }],
        ['Denon Mute', { holdMs: 1000 }],
        ['KPN Info', { copies: 3 }],
      ],
      alwaysSendInput: ['Plasma'],
    });
    assert.deepEqual(untunedOf(document), untunedOf(documentOf(BEFORE)));

    // The infrared records: the Denon's Mute and VolumeUp and the KPN's Info, and no other.
    const tuned = parse(builtOf(DOCUMENT));
    const before = parse(builtOf(BEFORE));
    const now = heldRecords(tuned);
    const was = heldRecords(before);

    const differing = now.flatMap((group, g) => group
      .map((record, r) => (isDeepStrictEqual(record, was[g]![r]) ? '' : `${g}.${r}`))
      .filter((one) => one !== ''));

    assert.deepEqual(now.map((group) => group.length), was.map((group) => group.length));
    assert.deepEqual(differing, ['2.75', '2.117', '3.24']);

    // The state records: the Plasma's input, its moves from any value where they were from a changed one.
    const states = stateRecords(tuned)!;
    const statesBefore = stateRecords(before)!;
    const moves = states.flatMap((record, at) => (isDeepStrictEqual(record.values, statesBefore[at]!.values) ? [] : [at]));

    assert.equal(states.length, statesBefore.length);
    assert.deepEqual(moves, [PLASMA_INPUT]);

    const input = states[PLASMA_INPUT]!.values;
    const inputBefore = statesBefore[PLASMA_INPUT]!.values;
    const withoutFrom = (values: typeof input): unknown[] => values.map((one) => ({ ...one, from: undefined }));

    assert.equal(input.length, 9);
    assert.ok(input.every((one) => one.from === -2), 'every move from any value');
    assert.ok(inputBefore.every((one) => one.from === -3), 'every move from a changed value before');
    assert.deepEqual(withoutFrom(input), withoutFrom(inputBefore));

    // Every other record that differs is one of the clock's five, in its starting value alone, each build's stamp.
    const others = states.flatMap((record, at) => (isDeepStrictEqual(record, statesBefore[at]) || at === PLASMA_INPUT ? [] : [at]));

    assert.ok(others.every((at) => at < 5), `${others.join(', ')} are the clock's`);
    assert.ok(others.every((at) => isDeepStrictEqual({ ...states[at]!, first: 0 }, { ...statesBefore[at]!, first: 0 })));
    assert.deepEqual(states.slice(0, 5).map((one) => one.first), clockOf(stampOf(DOCUMENT)));
    assert.deepEqual(statesBefore.slice(0, 5).map((one) => one.first), clockOf(stampOf(BEFORE)));

  });

test('Harmony One: the document built again is the file the spare was given, byte for byte, at the moment its journal states',
  lab.needing(lab.skipUnless(DOCUMENT), lab.slow()), () => {

    // Opened as the write opened it, which gives every device and activity the id our record states, and with no
    // activity's help, which the One's build left out unless asked when this file was written.
    const built = buildFromRecipe(recipe.open(JSON.parse(text(DOCUMENT))), {
      builtAt: stampOf(DOCUMENT),
      activityHelp: false,
    });
    assert.equal(built.kind, 'configuration');

    const bytes = (built as { bytes: Uint8Array }).bytes;

    assert.equal(stampOf(DOCUMENT), '2026-12-05T15:40:45');
    assert.deepEqual([bytes.length, Buffer.from(bytes).equals(Buffer.from(builtOf(DOCUMENT)))], [943561, true]);

  });

test('Harmony One: every press is a code the build stores, and every step sends what the walk of the build sends, in the order it is sure of',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    const built = builtOf(DOCUMENT);
    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [PREAMBLE, ...INSTRUCTIONS]);
    assert.deepEqual(run.steps[0]!.presses, []);
    assert.ok(run.steps.every((step) => step.reached), 'every step reached');

    const heard = heardCodes(built, run);
    const walked = walkedCodes(parse(built), STEPS);

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.deepEqual(heard.map((step) => step.length), [0, 5, 1, 1, 2, 1, 4, 2, 3]);

    for (const [at, step] of heard.entries()) {

      // The held key: the press and the repeats the monitor started again after the wait, one code.
      if (at === HELD) {
        assert.ok(asWalked(step.slice(0, 1), walked[at]!), 'the held key');
        assert.ok(step[1]!.includes(walked[at]!.sent[0]!), 'the held key\'s repeats');
        continue;
      }

      assert.ok(asWalked(step, walked[at]!), INSTRUCTIONS[at]);

    }

    // By the document's own names.
    assert.deepEqual(heardNames(documentOf(DOCUMENT), run), [
      [],
      ['LG TV PowerOn', 'KPN PowerToggle', 'Denon PowerOn or Denon PowerOn-MainZone', 'Denon InputCbl/Sat', 'LG TV InputHdmi1'],
      ['KPN Info'],
      ['Denon VolumeUp'],
      ['Denon VolumeUp', 'Denon VolumeUp'],
      ['Denon Mute'],
      ['Plasma PowerOn', 'Denon InputMediaPlayer', 'LG TV PowerOff', 'Plasma InputHdmi2'],
      ['Plasma InputHdmi2', 'Denon InputMediaPlayer'],
      ['Plasma PowerOff', 'Denon PowerOff or Denon PowerOff-MainZone', 'KPN PowerToggle'],
    ]);

  });

test('Harmony One: Info at a count of 3 sent the frame and three repeat frames, the build\'s first block whole, where the build before stores the frame and one',
  lab.skipUnless(...FILES), () => {

    const press = pressAt(3);
    const tuned = recordOf(builtOf(DOCUMENT), press.frame.pulses);
    const untuned = recordOf(builtOf(BEFORE), press.frame.pulses);

    assert.deepEqual([shapes(tuned.once), tuned.count], [[67, 3, 3, 3], 3]);
    assert.deepEqual([shapes(untuned.once), untuned.count], [[67, 3], 1]);
    assert.deepEqual([shapes(tuned.held), shapes(untuned.held)], [[3], [3]]);
    assert.equal(ms(fromFirstMark(tuned.once)), 431.5);

    // Heard: the press and three frames after it, each the block's frame at its place.
    const frames = framesOfPress(loggedFrames(LOG), press);
    const stored = framesOfTrain(tuned.once);

    assert.equal(press.repeats, 3);
    assert.deepEqual(frames.map((one, at) => sameFrame(stored[at]!, one.pulses)), [true, true, true, true]);
    assert.deepEqual(startsOf(frames).map(ms), [0, 107.9, 216.7, 324.6]);

  });

test('Harmony One: the Denon\'s Volume Up held repeated 598 ms after the press and then about every 199 ms, as the document states, where the build before waits 398.4 and paces 132.8',
  lab.skipUnless(...FILES), () => {

    const first = pressAt(5, 0);
    const again = pressAt(5, 1);
    const tuned = recordOf(builtOf(DOCUMENT), first.frame.pulses);
    const untuned = recordOf(builtOf(BEFORE), first.frame.pulses);

    assert.deepEqual([ms(fromFirstMark(tuned.once)), ms(lengthOf(tuned.held))], [600, 200]);
    assert.deepEqual([ms(fromFirstMark(untuned.once)), ms(lengthOf(untuned.held))], [398.4, 132.8]);
    assert.deepEqual([shapes(tuned.once), shapes(tuned.held)], [[99, 99, 99], [99]]);

    // The press of three frames, the first block's, then the repeats, each the held block's frame.
    const all = [...framesOfPress(loggedFrames(LOG), first), ...framesOfPress(loggedFrames(LOG), again)];
    const once = framesOfTrain(tuned.once);
    const held = framesOfTrain(tuned.held)[0]!;

    assert.deepEqual([first.repeats, again.repeats], [2, 10]);
    assert.ok(all.slice(0, 3).every((one, at) => sameFrame(once[at]!, one.pulses)), 'the first block\'s three frames');
    assert.ok(all.slice(3).every((one) => sameFrame(held, one.pulses)), 'every repeat the held block\'s frame');

    const starts = startsOf(all);

    assert.equal(ms(starts[3]!), 598);
    assert.equal(ms(pace(starts, 3)), 199.1);
    assert.equal(Math.round((hostMs(all.at(-1)!) - hostMs(all[3]!)) / (all.length - 4) * 10) / 10, 204);

    // The control: the tap sent the first block's three frames and nothing more, as the build before would.
    const tap = pressAt(4);
    const tapped = framesOfPress(loggedFrames(LOG), tap);

    assert.equal(tap.repeats, 2);
    assert.ok(tapped.every((one, at) => sameFrame(once[at]!, one.pulses)), 'the tap the first block\'s frames');
    assert.deepEqual(startsOf(tapped).map(ms), [0, 130.7, 262.3]);
    assert.deepEqual(shapes(untuned.once), [99, 99, 99]);

  });

test('Harmony One: Mute held a second on one press sent eight frames, the build\'s first block, the fewest of the code\'s frames that last the second',
  lab.skipUnless(...FILES), () => {

    const press = pressAt(6);
    const tuned = recordOf(builtOf(DOCUMENT), press.frame.pulses);
    const untuned = recordOf(builtOf(BEFORE), press.frame.pulses);

    assert.deepEqual([shapes(tuned.once), shapes(tuned.held)], [[99, 99, 99, 99, 99, 99, 99, 99], []]);
    assert.deepEqual([shapes(untuned.once), shapes(untuned.held), untuned.count], [[99, 99, 99], [99], 3]);

    // Eight frames last the second and seven do not; the eighth starts at the block's last mark longer than a millisecond.
    const block = tuned.once.slice(tuned.once.findIndex((one) => one.mark));
    const eighth = block.findLastIndex((one) => one.mark && one.us > 1000);

    assert.deepEqual([ms(lengthOf(block)), ms(lengthOf(block.slice(0, eighth)))], [1075.8, 941.3]);

    // Heard: the press and seven frames after it, the block's eight.
    const frames = framesOfPress(loggedFrames(LOG), press);
    const stored = framesOfTrain(tuned.once);

    assert.equal(press.repeats, 7);
    assert.deepEqual(frames.map((one, at) => sameFrame(stored[at]!, one.pulses)), stored.map(() => true));
    assert.equal(ms(startsOf(frames).at(-1)!), 933.5);

  });

test('Harmony One: Film kijken chosen again while it runs sent the Plasma\'s HDMI 2 and the Denon\'s Media Player, where the build before predicts the Media Player alone',
  lab.skipUnless(...FILES), () => {

    proves(95, ['harmony-one'], ['packages/bench/test/harmony-one/one-tuned-commands-runs.test.ts']);

    assert.deepEqual(heardNames(documentOf(DOCUMENT), runOf(RUN))[7], ['Plasma InputHdmi2', 'Denon InputMediaPlayer']);

    // The walk of the build sends both, and of the build before the Media Player alone.
    const tuned = walkedCodes(parse(builtOf(DOCUMENT)), STEPS)[7]!.sent;
    const before = walkedCodes(parse(builtOf(BEFORE)), STEPS)[7]!.sent;

    assert.deepEqual(tuned, ['1.32', '2.48']);
    assert.deepEqual(before, ['2.48']);

  });
