/**
 * Three commands tuned in a document, as they ran on a Harmony 650: the KPN box's Info sent three times a press, the
 * Denon's Volume Up waiting 600 ms before a held key repeats and then repeating every 200 ms, and Kodi's Play held for a
 * second on one press, in the test setup with subscreens, synced to the bench unit through its adoption record.
 *
 * **What was run.** The lab's `work/subscreens-650/h650-subscreens-tuned.json`, whose devices state `sending` on the
 * three commands, `copies`, `heldDelayMs` and `heldPaceMs`, and `holdMs`; its build kept beside it. The bench test
 * `irtests/done/650-tuned-commands.json`: All Off, Watch TV, Info, Volume Up tapped, Volume Up held three seconds, Watch
 * a Movie, Play, All Off. The run was stopped while All Off was still sending: its last two codes are in the monitor's
 * log of the session and not in the run, and are read there.
 *
 * **What a run holds and what the log adds.** A run keeps a press as its first frame, with the silence before it and
 * the moment the host heard it, and a count of the frames the monitor took as its repeats, `RunPress.repeats`, which
 * counts the frames **after** the first: a press of four frames has `repeats` 3. The silences between those frames are
 * in the monitor's log, which keeps every frame with the silence before it as the receiver reported it, in whole
 * milliseconds; a frame's own durations are in microseconds. So the times below are read off the log, added up from
 * the first frame's start, and the host's clock is given beside them where it measures the same interval.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **Every press is a code the build stores and every step is what the takeover walk of the build sends**, the held
 *    key heard as two presses of one code, since the monitor starts a press again after a silence longer than its
 *    repeat window.
 * 2. **Info at a count of 3 sent the frame and three repeat frames, four frames**: the press's `repeats` is 3, the build's
 *    first block for it is the frame and three repeat frames, the count read back off the record is 3, and the four
 *    frames heard are the block's four in order, 106.8, 215.7 and 323.5 ms apart from the first. The same command
 *    untuned, in the build of the same setup with Help, is the frame and one repeat frame.
 * 3. **Info untuned, four presses on Logitech's compile of the test setup taken over, sent three frames each**, one more
 *    than their first block, the frame and one repeat frame: the third is the held block, which the remote plays when
 *    the key is still down as the first block ends, `reference/config-format/infrared-records.md`, "Once, held and
 *    tail". It starts 214.7 to 215.7 ms after the first frame, where the first block lasts 215.7 ms from its first
 *    frame, the receiver's silences being whole milliseconds.
 *    So `repeats` 2 there and 3 here are three and four frames, and nothing was sent short: the description's "the
 *    frame plus three repeat frames" was heard, and its "the frame and one" untuned is the first block, which those
 *    four presses each outlasted.
 * 4. **Volume Up**: a tap sent the first block's three frames, as untuned. Held, the first repeat came 597.8 ms after
 *    the press's first frame by the receiver and 601 ms by the host's clock, where the build's first block lasts 600.0 ms
 *    from its first frame and the untuned one 398.4; then twelve repeats, 198.8 ms apart on average by the receiver and
 *    200.3 by the host's clock over all twelve, where the held block lasts 200.0 and the untuned one 132.8.
 * 5. **Play held a second sent ten frames**, the frame and nine repeat frames, the tenth starting 973.5 ms after the
 *    first: the build's first block is those ten frames and no held block, 1078.7 ms from its first frame, the fewest
 *    of the code's frames that last the second, nine lasting 970.8.
 *
 * **What would have falsified it**: Info heard as fewer than four frames on a press shorter than its first block, or
 * with frames other than the block's; a held key's first repeat or its pace off the stated values by more than the
 * receiver's reading of the untuned code is off its stored lengths; Play shorter than a second.
 *
 * **What this does not show**: a tuned command sent by a start, a sequence or a screen entry, which the run did not
 * press; a lead in; the hold of the plasma's Mute, which the bench test's plan named and the run did not hold; any
 * model but the 650; how long a person held each key, which nothing records.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-650.md`; `reference/infrared/sending.md`,
 * "How many times a press sends a code" and the stated hold; `reference/config-format/infrared-records.md`, "Once, held
 * and tail"; the codec's reader of a record's count, `irSendsPerPress`. Logitech's client was not consulted: the
 * question is what a configuration of ours does on a remote. **Which architectures**: the Harmony 650 on application
 * 0.4, one unit, one run; the 600, 665 and 700 build the same records and have not sent them.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and lengths.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { irGroups, parse, type Container, type Pulse } from '@freeharmony-sdk/config/node';
import {
  irBlockWords,
  irHeaderPointers,
  irSendsPerPress,
  pulsesOfWords,
} from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';

import { CodeBook, framesOfTrain, sameFrame } from '../../src/irmonitor.ts';
import type { Run, RunPress } from '../../src/irsession.ts';
import type { Step } from '../takeover/takeoverbench.ts';
import {
  PREAMBLE,
  asWalked,
  builtOf,
  documentOf,
  framesOfPress,
  heardCodes,
  lengthOf,
  loggedFrames,
  runOf,
  startsOf,
  walkedCodes,
  type LoggedFrame,
} from './runs650.ts';

const DOCUMENT = 'h650_subscreens_document';
const RUN = 'h650_tuned_run';
const LOG = 'h650_tuned_monitor_log';
/** The same test setup untuned, built with Help: its records of the three commands are the untuned ones. */
const UNTUNED = 'h650_help_document';
/** Logitech's compile of the test setup taken over, its run, with four presses of Info, and that session's log. */
const TAKEOVER = 'h650_takeover_document';
const TAKEOVER_RUN = 'h650_takeover_run';
const TAKEOVER_LOG = 'h650_takeover_monitor_log';

/** The steps after the preamble, as the walk reads them. */
const STEPS: readonly Step[] = [
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: ['Watch TV'], presses: [{ start: 'TV kijken' }] },
  { keys: ['Info'], presses: [{ key: 'Info' }] },
  { keys: ['Volume Up'], presses: [{ key: 'VolumeUp' }] },
  { keys: ['Volume Up'], presses: [{ key: 'VolumeUp' }] },
  { keys: ['Watch a Movie'], presses: [{ start: 'Film kijken' }] },
  { keys: ['Play'], presses: [{ key: 'Play' }] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
];

/** The places in `STEPS` of Info, the tap and the hold of Volume Up, Play and the last All Off. */
const INFO = 2;
const TAP = 3;
const HOLD = 4;
const PLAY = 6;
const LAST = 7;

/** A record of a build: its first block and its held block, and the count of a press read off the two. */
interface StoredRecord {
  readonly once: readonly Pulse[];
  readonly held: readonly Pulse[];
  readonly count: number | undefined;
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
    count: irSendsPerPress(c, address),
  };

}

/** A block's length from its first mark, its lead in left out, in microseconds. */
function fromFirstMark(block: readonly Pulse[]): number {

  const lead = block.findIndex((one) => one.mark);

  return lengthOf(block.slice(lead));

}

/** A block's frames as their numbers of durations: a frame long, a repeat frame three. */
const shapes = (block: readonly Pulse[]): number[] => framesOfTrain(block).map((one) => one.length);

/** Microseconds as milliseconds to a tenth. */
const ms = (us: number): number => Math.round(us / 100) / 10;

/** The moment the host heard a frame, in milliseconds. */
const hostMs = (frame: { readonly at: string }): number => Date.parse(frame.at);

/** The press of a run's step, by its place among the steps after the preamble. */
const pressOf = (run: Run, step: number, at = 0): RunPress => run.steps[step + 1]!.presses[at]!;

/** What the document states for a command's sending. */
function sendingOf(device: string, command: string): { readonly [value: string]: number } {

  const document = documentOf(DOCUMENT) as unknown as {
    devices: { name: string; commands?: { [name: string]: { sending?: { [value: string]: number } } } }[];
  };

  return document.devices.find((one) => one.name === device)!.commands![command]!.sending!;

}

/**
 * The commands heard after the run stopped, before the receiver fell silent for ten seconds: the end of the last
 * step, which the run did not keep.
 */
function heardAfter(log: readonly LoggedFrame[], run: Run): LoggedFrame[] {

  const end = Date.parse(run.endedAt!);
  const after = log.filter((one) => hostMs(one) > end);
  const quiet = after.findIndex((one, at) => at > 0 && hostMs(one) - hostMs(after[at - 1]!) > 10_000);

  return after
    .slice(0, quiet < 0 ? after.length : quiet)
    .filter((one) => one.repeatOf === undefined);

}

test('the run is the bench test\'s steps, every press a code the build stores, and every step as the walk predicts, All Off ending in the log',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    const built = builtOf(DOCUMENT);
    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'All Off',
      'Watch TV, wait until the remote is done',
      'Info',
      'Volume Up, a short tap',
      'Hold Volume Up for three seconds',
      'Watch a Movie, wait until the remote is done',
      'Play',
      'All Off',
    ]);
    assert.deepEqual(run.steps[0]!.presses, []);

    const heard = heardCodes(built, run);
    const walked = walkedCodes(parse(built), STEPS);

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.deepEqual(heard.map((step) => step.length), [0, 5, 1, 1, 2, 5, 1, 2]);

    for (const at of [0, 1, INFO, TAP, 5, PLAY]) {
      assert.ok(asWalked(heard[at]!, walked[at]!), `${STEPS[at]!.keys.join(', ')}`);
    }

    // The held key: the press and the repeats the monitor started again after the wait, one code.
    assert.ok(asWalked(heard[HOLD]!.slice(0, 1), walked[HOLD]!));
    assert.ok(heard[HOLD]![1]!.includes(walked[HOLD]!.sent[0]!));

    // All Off: two codes in the run, and the two it had not sent when the run stopped in the log after it.
    const book = new CodeBook((name) => (name === 'built' ? built : undefined), ['built']);
    const rest = heardAfter(loggedFrames(LOG), run).map((one) => [...new Set(book
      .match(one.pulses)
      .filter((match) => match.opening)
      .map((match) => `${match.group}.${match.code}`))]);

    assert.equal(rest.length, 2);
    assert.ok(asWalked([...heard[LAST]!, ...rest], walked[LAST]!));

  });

test('Info at a count of 3 sent the frame and three repeat frames, the build\'s first block whole, where untuned it is the frame and one',
  lab.skipUnless(DOCUMENT, RUN, LOG, UNTUNED), () => {

    assert.deepEqual(sendingOf('KPN', 'Info'), { copies: 3 });

    const run = runOf(RUN);
    const press = pressOf(run, INFO);
    const tuned = recordOf(builtOf(DOCUMENT), press.frame.pulses);
    const untuned = recordOf(builtOf(UNTUNED), press.frame.pulses);

    // The build: the frame and three repeat frames, read back as a count of 3; untuned the frame and one.
    assert.deepEqual([shapes(tuned.once), tuned.count], [[67, 3, 3, 3], 3]);
    assert.deepEqual([shapes(untuned.once), untuned.count], [[67, 3], 1]);
    assert.deepEqual([shapes(tuned.held), shapes(untuned.held)], [[3], [3]]);

    // Heard: the press and three frames after it, which is what `repeats` counts.
    assert.equal(press.repeats, 3);

    const frames = framesOfPress(loggedFrames(LOG), press);
    const stored = framesOfTrain(tuned.once);

    assert.equal(frames.length, 4);
    assert.deepEqual(frames.map((one, at) => sameFrame(stored[at]!, one.pulses)), [true, true, true, true]);
    assert.deepEqual(startsOf(frames).map(ms), [0, 106.8, 215.7, 323.5]);
    assert.equal(ms(fromFirstMark(tuned.once)), 431.5);

  });

test('Info untuned sent three frames on each of four presses, its first block and the held block once, the third starting as the first block ends',
  lab.skipUnless(TAKEOVER, TAKEOVER_RUN, TAKEOVER_LOG), () => {

    const run = runOf(TAKEOVER_RUN);
    const log = loggedFrames(TAKEOVER_LOG);
    const built = builtOf(TAKEOVER);

    const presses = run.steps
      .flatMap((step) => step.presses)
      .filter((one) => one.frame.number === '20ffb847');
    const record = recordOf(built, presses[0]!.frame.pulses);

    assert.deepEqual([shapes(record.once), shapes(record.held), record.count], [[67, 3], [3], 1]);
    assert.equal(ms(fromFirstMark(record.once)), 215.7);

    assert.deepEqual(presses.map((one) => one.repeats), [2, 2, 2, 2]);
    assert.deepEqual(presses.map((one) => framesOfPress(log, one).length), [3, 3, 3, 3]);

    // The first two frames are the first block's and the third the held block's, by shape and by when it starts.
    const stored = [...framesOfTrain(record.once), ...framesOfTrain(record.held)];

    for (const one of presses) {

      const frames = framesOfPress(log, one);

      assert.deepEqual(frames.map((frame, at) => sameFrame(stored[at]!, frame.pulses)), [true, true, true]);

    }

    assert.deepEqual(presses.map((one) => ms(startsOf(framesOfPress(log, one))[2]!)), [214.7, 215.7, 215.7, 214.7]);

  });

test('Volume Up tapped sent its three frames, and held it repeated 601 ms after the press and then every 200 ms, as the document states',
  lab.skipUnless(DOCUMENT, RUN, LOG, UNTUNED), () => {

    assert.deepEqual(sendingOf('Denon', 'VolumeUp'), { heldDelayMs: 600, heldPaceMs: 200 });

    const run = runOf(RUN);
    const log = loggedFrames(LOG);
    const tap = pressOf(run, TAP);
    const tuned = recordOf(builtOf(DOCUMENT), tap.frame.pulses);
    const untuned = recordOf(builtOf(UNTUNED), tap.frame.pulses);

    // The build: a first block of 600.0 ms from its first frame and a held block of 200.0; untuned 398.4 and 132.8.
    assert.deepEqual([ms(fromFirstMark(tuned.once)), ms(lengthOf(tuned.held))], [600, 200]);
    assert.deepEqual([ms(fromFirstMark(untuned.once)), ms(lengthOf(untuned.held))], [398.4, 132.8]);
    assert.deepEqual([shapes(tuned.once), shapes(untuned.once)], [[99, 99, 99], [99, 99, 99]]);

    // A tap: the first block's three frames.
    assert.equal(tap.repeats, 2);

    // Held: the press of three frames, then the repeats, which the monitor took as a press of their own.
    const first = pressOf(run, HOLD, 0);
    const again = pressOf(run, HOLD, 1);
    const all = [...framesOfPress(log, first), ...framesOfPress(log, again)];

    assert.deepEqual([first.repeats, again.repeats], [2, 12]);
    assert.equal(again.atMs - first.atMs, 601);

    const starts = startsOf(all);
    const paces = starts.slice(4).map((one, at) => one - starts[at + 3]!);

    assert.equal(ms(starts[3]!), 597.8);
    assert.equal(ms(paces.reduce((sum, one) => sum + one, 0) / paces.length), 198.8);
    assert.equal(Math.round((hostMs(all.at(-1)!) - hostMs(all[3]!)) / 12 * 10) / 10, 200.3);

    // The receiver's reading of the untuned frames' own spacing inside one block: 131.6 ms where 132.8 is stored.
    assert.equal(ms(startsOf(framesOfPress(log, tap))[1]!), 131.6);

  });

test('Play held a second on one press sent ten frames, the build\'s first block, the fewest of the code\'s frames that last the second',
  lab.skipUnless(DOCUMENT, RUN, LOG, UNTUNED), () => {

    assert.deepEqual(sendingOf('Kodi', 'Play'), { holdMs: 1000 });

    const run = runOf(RUN);
    const press = pressOf(run, PLAY);
    const tuned = recordOf(builtOf(DOCUMENT), press.frame.pulses);
    const untuned = recordOf(builtOf(UNTUNED), press.frame.pulses);

    // The build: the frame and nine repeat frames and no held block, where untuned it is the frame and one, then held.
    assert.deepEqual([shapes(tuned.once), shapes(tuned.held)], [[67, 3, 3, 3, 3, 3, 3, 3, 3, 3], []]);
    assert.deepEqual([shapes(untuned.once), shapes(untuned.held)], [[67, 3], [3]]);

    // Ten frames last the second and nine do not: each frame and its silence, added up from the block's first mark.
    // The tenth frame starts at its leading mark, the block's last mark longer than a millisecond.
    const block = tuned.once.slice(tuned.once.findIndex((one) => one.mark));
    const tenth = block.findLastIndex((one) => one.mark && one.us > 1000);
    const total = lengthOf(block);
    const nine = lengthOf(block.slice(0, tenth));

    assert.deepEqual([ms(total), ms(nine)], [1078.7, 970.8]);

    // Heard: the press and nine frames after it, the block's ten.
    assert.equal(press.repeats, 9);

    const frames = framesOfPress(loggedFrames(LOG), press);
    const stored = framesOfTrain(tuned.once);

    assert.deepEqual(frames.map((one, at) => sameFrame(stored[at]!, one.pulses)), stored.map(() => true));
    assert.equal(ms(startsOf(frames).at(-1)!), 973.5);

  });
