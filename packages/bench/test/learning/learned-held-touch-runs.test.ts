/**
 * **A Harmony Touch plays a learned code's first part again and again while the key is held, and never its held
 * part**: the KPN box's Channel Up, learned by the bench Touch off the box's own remote, given the held run of decision
 * 61 ("A held key repeats the capture's last frame"), synced through the unit's adoption record and held down for about
 * two seconds on the infrared monitor, then pressed once briefly. The Harmony 665's half of the same bench test is
 * `learned-held-runs.test.ts` beside this file, with the Harmony 650's and 300's, since a 665 builds the code into a
 * configuration as they do; a Touch holds documents and no configuration, so its half reads differently and is here.
 *
 * **What a learned code is to a Touch.** A Touch is given a learned code as a raw text, the carrier and every flash and
 * pause written out, and plays it as one repeat sequence, `packages/config/src/families/harmony-touch/learned.ts`: the
 * build writes the code's first part alone, and its held part goes nowhere, `reference/infrared/sending.md`, "What a
 * learned key sends while it is held". So the question is what the Touch sends for a held key from a raw text whose
 * own pause closes it.
 *
 * **What was run.** The lab's `work/learned-touch/touch-learned-held.json` is the document the unit held,
 * `touch-dutch.json`, with the KPN's ChannelUp made again by `recipe.codeOfCapture` from the kept capture of the
 * Touch's first learn of that key, `reads/20261203T165741Z-touch-learn-run.json`. That capture stopped in a flash,
 * four frames of which the fourth is unfinished, so the code's held run is its third frame, the last whole one, and
 * the pause in front of it, and its first run the first three frames closing on that pause: 103 flashes and pauses and
 * the pause, 104, three frames of 35, 33 and 33. The code before, in `touch-dutch.json`, was the whole capture with
 * 50 ms after it, the unfinished fourth frame included, 138. Synced with `packages/remote/bin/touch-sync.ts --document
 * ... --adopted touch`, a dry run and then the commit; the set its build made is kept beside the document, the
 * commit's journal beside that, and the run's folder in the lab's `reads/`. The bench test
 * `irtests/done/learned-channel-up-held-665-touch.json`, "Harmony 665 and Touch, a learned Channel Up held down": on
 * each unit, the KPN's device mode, Channel Up held about two seconds, then Channel Up once, briefly. Its steps name
 * no expectation, so the run judged nothing.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document holds the code `codeOfCapture` makes of the kept capture**, word for word, the first run of three
 *    frames and the held run of the third, and differs from the one the unit held before in that code alone.
 * 2. **The set sent holds the first part alone.** The kept set and the set the Dutch sync kept, whose build of
 *    `touch-dutch.json` `packages/remote/test/touch/touch-language-runs.test.ts` holds answer for answer, have the
 *    same twelve addresses and differ in one answer, the DeviceList, under a new tag, and in it in one leaf: the KPN's
 *    ChannelUp's raw text.
 *    Read by the Touch engine's grammar, `readTouchRaw`, it is the code's first run interval for interval at the code's
 *    carrier period, nothing of the held run; the one before reads as the code before, 138.
 * 3. **The remote took it.** The commit's journal reads the power source as `usb` and ends written; the run finished
 *    and was acted on, eight request lists and 17 answers, nothing handed up. The first list asked for the six with the
 *    Dutch set's tags, so the remote held that set; the DeviceList went 200 with the kept set's content and tag and the
 *    other five 304.
 * 4. **The hold heard 24 frames, the brief press 3**, from the monitor's log, a second file written by another path
 *    than the run. The hold came as two bursts by the receiver's own silences, 18 frames, a silence of 417 ms, and 6;
 *    every other silence in both steps 85 or 86 ms. The frames' flashes and pauses counted 35, 33 and 33 six times over,
 *    then twice, and in the brief press once: the first part whole each time, a frame of 35 opening each repeat, which
 *    the held part, a frame of 33 alone, does not hold. Every frame starts the first part's own period after the one
 *    before it to the receiver's millisecond, within 1.1 ms of its frame and the pause after it, the repeat's first
 *    frame included, so the pause between repeats is the first part's closing pause, 85356 microseconds, and the
 *    Touch adds no silence of its own the receiver hears. Each frame is named against the set's raw text alone, by
 *    the monitor's own comparison: on the hold 22 the set's frame at its place and 2 heard broken, matching none of
 *    the three, on the brief press all 3 at their places. From the first flash to the last the bursts of the hold
 *    lasted 1709 and 515 ms and the brief press 215 ms, and each repeat started 298.7 to 300.7 ms after the one before,
 *    against the first part's 300125 microseconds.
 *
 * **The prediction**, the bench test's description: on the Touch, held, the first part once and nothing more, or the
 * first part again and again; which one is what this measures. Measured: again and again, whole each time, while the
 * key was down. **The control** is the same run's Harmony 665 with the same key and the same kind of code, which after
 * its four frames sent its held part, 33 flashes and pauses, over and over and no frame of 35 again,
 * `learned-held-runs.test.ts`.
 *
 * **Which burst is the brief press** is settled by the run's own steps: both bursts of the hold fall inside the step
 * that held the key, and the three frames inside the step that pressed it briefly. Why the hold broke off for 417 ms
 * and went on for two more repeats no file records: how long the key was down, and whether it was let go, is not
 * written anywhere.
 *
 * **What would have falsified it**: a hold that sent the three frames once and went silent; a frame of 33 heard as
 * the fourth of a burst, which is the held part played; a silence between repeats other than the closing pause; a kept
 * set holding anything of the held run, or differing from the Dutch set elsewhere.
 *
 * **What this does not show**: whether the KPN box obeys a repeat sent so, since the box was not watched; how many
 * repeats a brief press sends on a Touch beyond this one press of one. **Which architectures**: the Harmony Touch on
 * firmware 4.15.330, one unit and one run; its firmware reports 17 and Logitech's templates file it under 18.
 *
 * **Sources checked first**: `docs/test-notes/harmony-touch.md`, the Touch's learn and its learned Channel Up sent;
 * `reference/infrared/sending.md` and `learned.ts`'s reading of the raw text in the firmware; decision 61 and
 * `packages/config/test/recipe/learning.test.ts` for the held run, whose Touch capture stopped in a flash is this one's
 * sibling; `learned-held-runs.test.ts` and `touch-language-runs.test.ts`, whose shapes this follows. Logitech's client
 * was not consulted: the question is what a document of ours does on a remote.
 *
 * The set and the run's files hold tags, the account's numbers and the household's address: this file asserts
 * equalities, counts and shapes and prints none of them.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

import { recipe } from '@freeharmony-sdk/config/node';
import { harmonyTouch } from '@freeharmony-sdk/config/build';
import * as lab from '@freeharmony-sdk/lab';
import { list, written } from '@freeharmony-sdk/testkit/touch-recording';
import { proves } from '@freeharmony-sdk/testkit/proof';
import type { LearnCapture } from '@freeharmony-sdk/usb/write';

import { framesOfTrain, sameFrame } from '../../src/irmonitor.ts';
import {
  framesOfStep,
  lengthOf,
  loggedFrames,
  pressesOf,
  runOf,
  startsOf,
  text,
  type LoggedFrame,
} from '../harmony-600-650-700/runs650.ts';

const DOCUMENT = 'touch_learned_held_document';
const BEFORE = 'touch_language_document';
const LEARN = 'touch_learn_kpn_channel_up_run';
const SET = 'touch_learned_held_set';
const SET_BEFORE = 'touch_language_set';
const JOURNAL = 'touch_learned_held_journal';
const OUTCOME = 'touch_learned_held_sync_outcome';
const LIST = 'touch_learned_held_sync_list_1';
const ANSWERS = 'touch_learned_held_sync_answers_1';
const RUN = 'learned_held_665_touch_run';
const LOG = 'learned_held_665_touch_monitor_log';

/** The run's steps that held Channel Up on the Touch and pressed it briefly. */
const HELD_STEP = 4;
const BRIEF_STEP = 5;

/** A silence longer than this before a frame starts another burst, a fifth of a second, as beside this file. */
const BETWEEN_PRESSES_US = 200_000;

/** How far a frame's start may fall from where the first part puts it: the receiver's millisecond. */
const PERIOD_SLACK_US = 1100;

/** The closing pause `codeOfCapture` gives a code with no held run, in microseconds. */
const CLOSING_PAUSE_US = 50_000;

/** The pause in front of the capture's third frame, which closes the first run and the held run. */
const PAUSE_US = 85356;

/** A learned code as the document holds it. */
interface LearnedCode {
  readonly learned: readonly number[];
  readonly held?: readonly number[];
  readonly periodNs: number;
  readonly source: string;
}

/** The part of a document read here: each device's name and the commands it states. */
interface Document {
  readonly devices: {
    readonly name: string;
    commands?: Record<string, { code?: unknown }>;
  }[];
}

/** One answer of a set as the lab keeps it. */
interface SetAnswer {
  readonly uri: string;
  readonly 'body-type': string;
  readonly resource: unknown;
  readonly etag: string;
}

/** A Touch's device list as far as this file reads it. */
interface DeviceList {
  readonly DevicesWithFeatures: readonly {
    readonly Device: { readonly Name: string };
    readonly Commands: readonly { readonly Name: string; readonly Raw?: string | null }[];
  }[];
}

const keptCapture = (): LearnCapture => (JSON.parse(text(LEARN)) as { capture: LearnCapture }).capture;

/** The KPN's ChannelUp of a document. */
function channelUpOf(name: string): LearnedCode {

  const document = JSON.parse(text(name)) as Document;
  const kpn = document.devices.find((one) => one.name === 'KPN');

  return kpn?.commands?.['ChannelUp']?.code as LearnedCode;

}

const setOf = (name: string): SetAnswer[] => (JSON.parse(text(name)) as { answers: SetAnswer[] }).answers;

/** The document of a set whose address ends in `name`. */
const answerOf = (set: readonly SetAnswer[], name: string): SetAnswer => set
  .find((one) => one.uri.endsWith(`/${name}`))!;

/** The KPN's ChannelUp's raw text in a set. */
function rawOf(set: readonly SetAnswer[]): string {

  const devices = (answerOf(set, 'DeviceList').resource as DeviceList).DevicesWithFeatures;
  const kpn = devices.find((one) => one.Device.Name === 'KPN')!;

  return kpn.Commands.find((one) => one.Name === 'ChannelUp')!.Raw!;

}

/** A raw text read as the Touch's engine reads it; failing on one it would refuse. */
function readRaw(raw: string): harmonyTouch.TouchRaw {

  const read = harmonyTouch.readTouchRaw(raw);
  assert.ok(!('refusal' in read), 'the raw text reads');

  return read;

}

/** Every leaf of a JSON value by its path, for comparing two documents leaf by leaf. */
function leaves(value: unknown, path = ''): Map<string, unknown> {

  const out = new Map<string, unknown>();

  if (value !== null && typeof value === 'object') {
    for (const [key, one] of Object.entries(value)) {
      for (const [inner, leaf] of leaves(one, `${path}/${key}`)) out.set(inner, leaf);
    }
  } else {
    out.set(path, value);
  }

  return out;

}

// ---- the document ----

test('the document gives the KPN\'s ChannelUp the code codeOfCapture makes of the kept capture, three frames and the '
  + 'third held, the unfinished fourth left out, and differs from the one before in nothing else',
lab.skipUnless(DOCUMENT, BEFORE, LEARN), () => {

  const kept = keptCapture();
  const code = channelUpOf(DOCUMENT);
  const was = channelUpOf(BEFORE);

  assert.deepEqual(code, recipe.codeOfCapture(kept));

  // The capture stopped in a flash: four frames by its three long pauses, the fourth unfinished.
  const pauses = kept.durations.flatMap((us, at) => (at % 2 === 1 && us > 8000 ? [at] : []));

  assert.deepEqual([kept.cutInAFlash, kept.durations.length, pauses], [true, 137, [35, 69, 103]]);
  assert.equal(kept.durations[69], PAUSE_US);

  // The first run is the three whole frames closing on the pause in front of the third; the held run that frame.
  assert.deepEqual(code.learned, [...kept.durations.slice(0, 103), PAUSE_US]);
  assert.deepEqual(code.held, [...kept.durations.slice(70, 103), PAUSE_US]);

  // The code before was the whole capture, the unfinished frame included, closing on 50 ms, with no held run.
  assert.deepEqual(was.learned, [...kept.durations, CLOSING_PAUSE_US]);
  assert.equal(was.held, undefined);

  const without = (name: string): Document => {

    const copy = JSON.parse(text(name)) as Document;
    delete copy.devices.find((one) => one.name === 'KPN')!.commands!['ChannelUp'];

    return copy;

  };

  assert.ok(isDeepStrictEqual(without(DOCUMENT), without(BEFORE)), 'the same document otherwise');

});

// ---- the set ----

test('the set sent differs from the Dutch set in one leaf, the KPN\'s ChannelUp\'s raw text, which reads as the '
  + 'code\'s first run alone at its carrier, where the one before read as the whole capture',
lab.skipUnless(DOCUMENT, BEFORE, SET, SET_BEFORE), () => {

  const now = setOf(SET);
  const was = setOf(SET_BEFORE);

  assert.equal(now.length, 12);
  assert.deepEqual(now.map((one) => one.uri), was.map((one) => one.uri));

  // Compared as booleans and paths, so a failure prints no tag or value out of a document.
  const moved = now.flatMap((one, at) => (isDeepStrictEqual(one, was[at]) ? [] : [at]));

  assert.deepEqual(moved, [1]);
  assert.ok(now[1]!.uri.endsWith('/DeviceList'));
  assert.notEqual(now[1]!.etag, was[1]!.etag);

  const leavesNow = leaves(now[1]!.resource);
  const leavesWas = leaves(was[1]!.resource);
  const differing = [...new Set([...leavesNow.keys(), ...leavesWas.keys()])]
    .filter((path) => !isDeepStrictEqual(leavesNow.get(path), leavesWas.get(path)));

  assert.equal(differing.length, 1);
  assert.match(differing[0]!, /^\/DevicesWithFeatures\/\d+\/Commands\/\d+\/Raw$/);

  // That leaf is the KPN's ChannelUp, and it is the code's first run as written, interval for interval.
  const code = channelUpOf(DOCUMENT);
  const read = readRaw(rawOf(now));
  const before = readRaw(rawOf(was));

  assert.equal(leavesNow.get(differing[0]!), rawOf(now));
  assert.deepEqual(read.train.map((one) => one.us), code.learned);
  assert.deepEqual(read.train.map((one, at) => one.mark === (at % 2 === 0)), code.learned.map(() => true));
  assert.equal(read.periodNs, code.periodNs);
  assert.deepEqual(before.train.map((one) => one.us), channelUpOf(BEFORE).learned);

});

// ---- the sync ----

test('the sync was committed: the power source usb, finished and acted on, the remote asking for the Dutch set\'s six '
  + 'by their tags, the DeviceList answered 200 with the set\'s and the other five 304',
lab.skipUnless(SET, SET_BEFORE, JOURNAL, OUTCOME, LIST, ANSWERS), () => {

  const lines = text(JOURNAL).split('\n');

  assert.ok(lines[0]!.endsWith(' --adopted touch --commit'));
  assert.equal(lines.filter((line) => line === 'sync: power source, usb').length, 1);
  assert.equal(lines.filter((line) => line === 'sync: finished').length, 1);
  assert.equal(lines.filter((line) => line.startsWith('sync: ')).at(-1), 'sync: written, the remote new-configuration');

  const outcome = JSON.parse(text(OUTCOME)) as {
    ending: string;
    acted: boolean;
    lists: number;
    answered: number;
    handedUp: unknown[];
  };

  assert.deepEqual(
    [outcome.ending, outcome.acted, outcome.lists, outcome.answered, outcome.handedUp.length],
    ['finished', true, 8, 17, 0],
  );

  const now = setOf(SET).slice(0, 6);
  const was = setOf(SET_BEFORE).slice(0, 6);
  const asked = list(LIST);
  const answers = written(ANSWERS);

  // The six asked for at the set's addresses, each with the tag the Dutch set gave it.
  assert.deepEqual(asked.map((one) => one.uri === was.find((w) => w.uri === one.uri)?.uri), Array(6).fill(true));
  assert.deepEqual(asked.map((one) => one.etag === was.find((w) => w.uri === one.uri)!.etag), Array(6).fill(true));

  // The DeviceList 200 with the kept set's content and tag; the other five 304 echoing the tag asked with.
  assert.deepEqual(answers.map((one) => one.uri), asked.map((one) => one.uri));

  const verdicts = answers.map((one, at) => {

    const set = now.find((s) => s.uri === one.uri)!;

    if (one.statusCode === '200') {
      return one.etag === set.etag && isDeepStrictEqual(one.resource, set.resource) ? 'sent' : 'other';
    }

    return one.statusCode === '304' && one.etag === asked[at]!.etag && !('resource' in one) ? 'kept' : 'other';

  });

  assert.deepEqual(verdicts, answers.map((one) => (one.uri.endsWith('/DeviceList') ? 'sent' : 'kept')));

});

// ---- the run ----

/** The set's first run cut into frames as the monitor cuts a stored code, and how long each lasts with its pause. */
function storedFrames(): { frames: ReturnType<typeof framesOfTrain>; periods: number[]; carrierHz: number } {

  const read = readRaw(rawOf(setOf(SET)));
  const frames = framesOfTrain(read.train);

  // Each frame's period is its intervals and the pause after it, in the order written: the third's is the closing one.
  const ends = read.train.flatMap((one, at) => (!one.mark && one.us > 8000 ? [at] : []));
  const periods = ends.map((end, k) => lengthOf(read.train.slice(k === 0 ? 0 : ends[k - 1]! + 1, end + 1)));

  return { frames, periods, carrierHz: read.carrierHz };

}

/** What one step heard, by the receiver: its bursts, each frame's count and name, and its periods against the set's. */
function heardIn(at: number): {
  bursts: number[];
  /** Each burst from its first flash to its last, in milliseconds, by the receiver. */
  spansMs: number[];
  /** How far apart two repeats start, a repeat being three frames, in tenths of a millisecond. */
  repeats: number[];
  silences: number[];
  counts: number[];
  named: number;
  broken: number;
  periodsOff: number[];
} {

  const run = runOf(RUN);
  const frames = framesOfStep(loggedFrames(LOG), run, at);
  const bursts = pressesOf(frames, BETWEEN_PRESSES_US);
  const stored = storedFrames();

  // A frame is named where it is the set's frame at its place in the first part, by the monitor's own comparison.
  const places = bursts.flatMap((burst) => burst.map((_, k) => k % stored.frames.length));
  const named = frames.filter((frame, k) => sameFrame(stored.frames[places[k]!]!, frame.pulses, stored.carrierHz));
  const broken = frames.filter((frame) => !stored.frames.some((one) => sameFrame(one, frame.pulses, stored.carrierHz)));

  // Within a burst each frame starts the period of the frame before it, at that frame's place, after it.
  const periodsOff = bursts.flatMap((burst) => {

    const starts = startsOf(burst);

    return starts.slice(1).map((start, k) => Math.abs(start - starts[k]! - stored.periods[k % stored.periods.length]!));

  });

  const spansMs = bursts.map((burst) => {

    const last = startsOf(burst).at(-1)! + lengthOf(burst.at(-1)!.pulses);

    return Math.round(last / 1000);

  });
  const repeats = bursts.flatMap((burst) => {

    const starts = startsOf(burst).filter((_, k) => k % stored.frames.length === 0);

    return starts.slice(1).map((start, k) => Math.round((start - starts[k]!) / 100));

  });

  return {
    bursts: bursts.map((burst) => burst.length),
    spansMs,
    repeats,
    silences: [...new Set(frames.slice(1).map((frame: LoggedFrame) => frame.gapUs!))].sort((a, b) => a - b),
    counts: frames.map((frame) => frame.pulses.length),
    named: named.length,
    broken: broken.length,
    periodsOff,
  };

}

test('held, 24 frames in two bursts of 18 and 6, the first part whole each time, 35, 33 and 33, every frame starting '
  + 'the first part\'s period after the one before; pressed briefly, the first part once',
lab.skipUnless(SET, RUN, LOG), () => {

  const run = runOf(RUN);

  assert.deepEqual([HELD_STEP, BRIEF_STEP].map((at) => run.steps[at]!.instruction), [
    'Devices → KPN → hold Channel Up about two seconds',
    'Channel Up once, briefly',
  ]);

  // The steps name no expectation, so the run judged nothing.
  assert.deepEqual(run.steps.map((step) => step.expect), run.steps.map(() => []));
  assert.deepEqual(run.steps.flatMap((step) => step.verdicts), []);

  // The set's first part: three frames, a repeat of the code every 300 ms.
  const stored = storedFrames();

  assert.deepEqual(stored.frames.map((frame) => frame.length), [35, 33, 33]);
  assert.equal(stored.periods.reduce((sum, us) => sum + us, 0), 300125);

  const held = heardIn(HELD_STEP);
  const brief = heardIn(BRIEF_STEP);
  const firstPart = [35, 33, 33];

  const { periodsOff: heldOff, ...heldMeasured } = held;
  const { periodsOff: briefOff, ...briefMeasured } = brief;

  assert.deepEqual(heldMeasured, {
    bursts: [18, 6],
    spansMs: [1709, 515],
    repeats: [2987, 2997, 2987, 2997, 2987, 3007],
    silences: [85000, 86000, 417000],
    counts: Array(8).fill(firstPart).flat(),
    named: 22,
    broken: 2,
  });
  assert.deepEqual(briefMeasured, {
    bursts: [3],
    spansMs: [215],
    repeats: [],
    silences: [86000],
    counts: firstPart,
    named: 3,
    broken: 0,
  });

  const off = [...heldOff, ...briefOff];

  assert.equal(off.length, 17 + 5 + 2);
  assert.ok(off.every((us) => us <= PERIOD_SLACK_US), `periods off by ${off.join(', ')} microseconds`);

  // A learned code given to a device's command, sent from device mode's key and heard whole on the receiver. The Touch
  // finds every command by its name in the device list, whatever names it, a key, a screen button or an activity's
  // input step (reference/architectures/harmony-touch/devices-and-infrared.md, "From a key press to the lamp"), so the
  // one raw code in the device list is what each of them sends.
  proves(55, ['harmony-touch'], [
    'docs/test-notes/harmony-touch.md#a-learned-channel-up-held-down-4-december-2026',
  ]);

});
