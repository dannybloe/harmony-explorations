/**
 * The claims every bench run of a learned Channel Up is held to, whichever remote sent it: the KPN box's Channel Up,
 * learned by the unit off the box's own remote, given to the KPN's ChannelUp through the toolkit, written to the unit
 * and pressed in the KPN's device mode at the receiver. The runs tests of the Harmony 300 and 350, of the 600, 665 and
 * 700 and of the spare Harmony One each describe their units in a table and hand every unit to
 * `learnedChannelUpTests`, so one derivation serves seven units and a correction reaches all of them.
 *
 * **What each unit is held to, each against something independent of it.**
 *
 * 1. **The document holds the learn's code**: its KPN ChannelUp is the learn run's kept capture word for word and the
 *    50 ms closing pause, `LEARNED_CLOSING_PAUSE_US`, with no held run, the KPN stated no command of its own in the
 *    document before, and nothing else of the two differs. That is the code with no held run; `recipe.codeOfCapture`
 *    of each unit's kept capture takes a held run from its last two frames, which the documents these units
 *    were given do not hold, so a held key on them sends the capture once and a document made again would differ.
 * 2. **The document built again is the file the unit was given**, byte for byte, at the moment the committed write's
 *    journal states, so the family's builder is what made the bytes read below. A compiled family's build takes tens
 *    of seconds, so there this claim is in the slow tier. Not on the Harmony 600, whose file drew every state in one
 *    grey, which no build makes again, `NOT_BUILT_AGAIN`.
 * 3. **The build holds one record the build before did not**, and it plays the capture word for word. Every infrared
 *    record of both builds is compared by what it holds, its class, carrier, count of pointer groups and the words of
 *    every block, and exactly one differs: the KPN's ChannelUp, where the definition's 38 kHz code with a held block
 *    was. It is class 1, the one class whose player reads duration words, its carrier `floor(1e9 / hertz)`
 *    nanoseconds, one pointer group of a first block alone, and that block's words read back here as flashes and
 *    pauses, through the codec's own reader of a block, are the capture's durations and the closing pause
 *    of a code with no held run.
 * 4. **Device mode's Channel Up sends that record**, by the unit's family's model of the remote, which reads the
 *    configuration's own key maps; the walk is the same in the build before, so it is the record behind the key that
 *    changed and not the key map.
 * 5. **The run heard whole presses of four frames.** The monitor's log, a second file written by another path than
 *    the run, holds the Channel Up step's frames. Split into presses where the silence before a frame passes a fifth
 *    of a second, each press is four frames, and each pause inside a press is the capture's pause at that place
 *    within a millisecond, the receiver's resolution. Every frame is the learned code's at its place, matched from its
 *    pulses against the unit's build alone, the first frames as the record's opening frame and the rest as its
 *    frames, and each the same frame, by the monitor's own tolerance, as the frame at the same place of a press of the
 *    KPN box's own remote, heard by the same receiver in the Harmony 650's learn test of that key, counted both ways;
 *    but at most one, a frame that reached the receiver broken, whose agreeing durations with the original's are
 *    counted. The run's own record of the step, its first frames and the repeats it counted, is held as filed.
 * 6. **Channel Down** sent the KPN definition's ChannelDown, named so by the document's own definitions, and the
 *    bench's verdict held.
 *
 * **The control**: the build the unit held before names none of the step's frames as any code, opening or repeat,
 * while its walk sends the same place: before the write that key sent a 38 kHz code of another shape, so the 56 kHz
 * frames are the learned code's. With the document before put in place of the document the unit was given, claims 1,
 * 3 and 5 fail for each of the seven units, and claim 2 for the Harmony 300 and 350, the two it was run on; claims 4
 * and 6 and the control hold, as they should, since the key map and the definition's ChannelDown did not change.
 *
 * **Why a fifth of a second splits presses, where the Harmony 650's runs use a quarter.** The Harmony 600's capture
 * holds a pause of 185 ms between its first and second repeat, which the 600 plays, and its presses in the run came
 * 249 and 256 ms apart: a quarter of a second joins two of them and a fifth splits each at its first frame. Every
 * other unit's pauses inside a press are 86 ms and its presses a third of a second or more apart, so a fifth splits
 * them where a quarter did.
 *
 * **That the KPN box obeyed** is the report of the person at the bench. No file here
 * holds what the box did, so nothing here claims it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

import { buildFromRecipe, devices, parse, recipe, type Container } from '@freeharmony-sdk/config/node';
import { mergedIntervals, pulsesOfWords } from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';
import type { LearnCapture } from '@freeharmony-sdk/usb/write';

import { sameFrame, withinTolerance } from '../../src/irmonitor.ts';
import { documentCodes, namesOf } from '../irmonitor/documentcodes.ts';
import { bytesApart, keyMapDifferences, volumeRerouted } from '../harmony-300-350/volumerouting.ts';
import {
  NOT_BUILT_AGAIN,
  builtOf,
  choicesAlone,
  codesOfFrame,
  documentOf,
  framesOfStep,
  heldRecords,
  loggedFrames,
  pressesOf,
  runOf,
  stampOf,
  text,
  type LoggedFrame,
  withRecordOf,
} from '../harmony-600-650-700/runs650.ts';

/** The KPN box's own remote, heard by the same receiver in the Harmony 650's learn test of the same key. */
export const ORIGINAL_RUN = 'kpn_channel_up_original_run';
export const ORIGINAL_LOG = 'kpn_channel_up_original_monitor_log';

/** A silence longer than this before a frame starts another press, a fifth of a second; the header says why. */
const BETWEEN_PRESSES_US = 200_000;

/** The closing pause `codeOfCapture` puts after the last flash of a code with no held run, in microseconds. */
const CLOSING_PAUSE_US = 50_000;

/** A pause longer than this inside a capture is the silence between two of its frames. */
const BETWEEN_FRAMES_US = 20_000;

/** How the monitor names a frame of the KPN definition's ChannelDown, which shares its code with DirectionDown. */
export const CHANNEL_DOWN_NAME = 'KPN ChannelDown or KPN DirectionDown';

/** Where a frame of a press reached the receiver broken: its press, its place, its durations and how many agree. */
export interface Broken {
  readonly press: number;
  readonly at: number;
  readonly durations: number;
  readonly agreeing: number;
}

/** One bench unit's run: its lab files, where its steps are, and what each claim measured on it. */
export interface LearnedChannelUpUnit {
  readonly model: string;
  readonly document: string;
  readonly before: string;
  readonly learn: string;
  readonly run: string;
  readonly log: string;
  /** The run's steps of Channel Up pressed three times and of Channel Down, by index, with their instructions. */
  readonly channelUpStep: number;
  readonly channelDownStep: number;
  readonly instructions: readonly [string, string];
  /** The KPN's infrared group and the places of its ChannelUp and ChannelDown in both builds. */
  readonly kpn: { readonly group: number; readonly channelUp: number; readonly channelDown: number };
  readonly carrierHz: number;
  /** The stamp of the committed write's build, its length, and whether building it again belongs in the slow tier. */
  readonly stamp: string;
  readonly bytes: number;
  readonly slowBuild: boolean;
  /**
   * True where the file the unit was given was built with every activity's own help left out, so building it again
   * leaves it out too, `activityHelp` false: the spare Harmony One's was written before its build gave every activity
   * its help by default, `reference/architectures/harmony-one/compiler.md`, "An activity's help, built".
   */
  readonly withoutActivityHelp?: boolean;
  /**
   * How many devices' volume keys a build now binds to the TV key's device where the file the unit was given binds the
   * receiver's: a Harmony 300 file built before the codec routed each model's volume its own way, `volumerouting.ts`.
   * None when not given, the build then equal to the file byte for byte.
   */
  readonly volumeRerouted?: number;
  /** Each infrared group's count of records. */
  readonly groups: readonly number[];
  /** The family's walk of a build, every code each of its actions sends as `group.code`, and what it walks to. */
  readonly walk: (c: Container) => readonly (readonly string[])[];
  readonly walked: readonly (readonly string[])[];
  /** The step's frames as counts of durations, press by press, and the silence before each press after the first. */
  readonly heard: readonly (readonly number[])[];
  readonly between: readonly number[];
  readonly broken: Broken | undefined;
  /** Each heard frame against the original's two presses at its place, and each original frame against the heard. */
  readonly same: readonly (readonly number[])[];
  readonly met: readonly (readonly number[])[];
  /** The run's own record of the Channel Up step: each press's first frame's durations and the repeats it counted. */
  readonly recorded: readonly (readonly [number, number])[];
  /** The Channel Down step's presses as the document names them, an empty name for a frame it names by nothing. */
  readonly channelDown: readonly string[];
}

/** The part of a document read here: each device's name and the commands it states, and the rest as data. */
interface Document {
  readonly devices: {
    readonly name: string;
    commands?: Record<string, { readonly code?: unknown }>;
  }[];
}

/**
 * A block's words read back as flashes and pauses, through the codec's readers: each word a pulse, words of one kind
 * side by side one interval, as a time longer than a word is spelt over several, and the closing zero word dropped.
 */
function durationsOf(words: readonly number[]): number[] {
  return mergedIntervals(pulsesOfWords(words)).map((one) => one.us);
}

/** A unit's learn's kept capture, as its run filed it. */
const keptCapture = (unit: LearnedChannelUpUnit): LearnCapture => (JSON.parse(text(unit.learn)) as { capture: LearnCapture }).capture;

/** Frames split into presses at a fifth of a second of silence. */
const pressesAt = (frames: readonly LoggedFrame[]): LoggedFrame[][] => pressesOf(frames, BETWEEN_PRESSES_US);

/** The frames of a unit's log inside its Channel Up step, split into presses. */
const heardPresses = (unit: LearnedChannelUpUnit): LoggedFrame[][] => pressesAt(framesOfStep(loggedFrames(unit.log), runOf(unit.run), unit.channelUpStep));

/** The KPN box's own remote's presses of Channel Up, out of the log of the learn test's one step. */
const originalPresses = (): LoggedFrame[][] => pressesAt(framesOfStep(loggedFrames(ORIGINAL_LOG), runOf(ORIGINAL_RUN), 0));

/** Each frame's count of durations, press by press. */
const counts = (presses: readonly LoggedFrame[][]): number[][] => presses
  .map((press) => press.map((frame) => frame.pulses.length));

/** The pauses a capture holds between its frames, in order. */
const capturePauses = (capture: LearnCapture): number[] => capture.durations
  .filter((us, at) => at % 2 === 1 && us > BETWEEN_FRAMES_US);

/** Register every claim of the header for one unit, each test's title opening with the unit's model. */
export function learnedChannelUpTests(unit: LearnedChannelUpUnit): void {

  const learned = `${unit.kpn.group}.${unit.kpn.channelUp}`;
  const isBroken = (press: number, at: number): boolean => unit.broken?.press === press && unit.broken.at === at;

  // A title is a claim, so it names a frame heard broken only for a unit that had one.
  const butBroken = unit.broken === undefined ? '' : ', but one repeat heard broken';

  test(`${unit.model}: the document gives the KPN's ChannelUp the learn's kept capture, and differs from the one before in nothing else`,
    lab.skipUnless(unit.document, unit.before, unit.learn), () => {

      const before = documentOf(unit.before) as unknown as Document;
      const after = documentOf(unit.document) as unknown as Document;
      const kpnAt = after.devices.findIndex((one) => one.name === 'KPN');

      // The command holds the learn's kept capture with no held run; the KPN stated no command before.
      const kept = keptCapture(unit);
      const firstRunAlone = {
        learned: [...kept.durations, CLOSING_PAUSE_US],
        periodNs: Math.floor(1e9 / kept.carrierHz),
        source: 'learned',
      };

      assert.deepEqual(after.devices[kpnAt]!.commands, { ChannelUp: { code: firstRunAlone } });
      assert.equal(before.devices[kpnAt]!.name, 'KPN');

      // The codec now takes a held run from this capture, which the document given to the unit does not hold.
      assert.notEqual(recipe.codeOfCapture(kept).held, undefined);
      assert.equal(before.devices[kpnAt]!.commands, undefined);

      // With the command taken out, the two documents are the same, in what each chose of its keys: the document
      // given to the unit is filled with its whole maps, which bind the ChannelUp the learn added, and a document
      // the toolkit changes binds no key to a command added later.
      const without = choicesAlone(after);
      delete without.devices[kpnAt]!.commands;

      assert.deepEqual(without, choicesAlone(before));

    });

  const buildSkip = lab.skipUnless(unit.document);

  // Not on a unit whose files no build makes again, the Harmony 600's.
  if (!NOT_BUILT_AGAIN.has(unit.model)) test(`${unit.model}: the document built again is the file the unit was given, byte for byte but where each model now routes the volume its own way, at the moment its journal states`,
    unit.slowBuild ? lab.needing(buildSkip, lab.slow()) : buildSkip, () => {

      const stamp = stampOf(unit.document);
      assert.equal(stamp, unit.stamp);

      // Built as the unit's file was, with the help left out where that file had none, `withoutActivityHelp`.
      const built = buildFromRecipe(JSON.parse(text(unit.document)), {
        builtAt: stamp,
        ...(unit.withoutActivityHelp === true ? { activityHelp: false } : {}),
      });
      assert.equal(built.kind, 'configuration');

      const written = builtOf(unit.document);
      // Outside our record, which carries the checksum of the document, filled with its whole key maps since.
      const bytes = withRecordOf((built as { bytes: Uint8Array }).bytes, written);

      // The file the unit was given, byte for byte, but where a build now routes a Harmony 300's volume to the TV key's
      // device and that file to the receiver, `volumerouting.ts`: those entries alone, and no other byte apart.
      if (unit.volumeRerouted === undefined) {
        assert.deepEqual([bytes.length, Buffer.from(bytes).equals(Buffer.from(written))], [unit.bytes, true]);
      } else {

        const now = parse(bytes);
        const then = parse(written);
        const receiver = devices(then).find((one) => one.name === 'Denon')?.group;
        assert.equal(bytes.length, unit.bytes);
        assert.equal(written.length, unit.bytes);

        const differing = keyMapDifferences(now, then);
        assert.deepEqual(differing, volumeRerouted(receiver!, unit.volumeRerouted));
        const apart = bytesApart(now, then);
        assert.ok(apart > 0 && apart <= 2 * differing.length, `${apart} bytes apart`);

      }

    });

  test(`${unit.model}: the build the unit holds has one infrared record the build before did not, the KPN's ChannelUp, playing the capture word for word`,
    lab.skipUnless(unit.document, unit.before, unit.learn), () => {

      const c = parse(builtOf(unit.document));
      const now = heldRecords(c);
      const was = heldRecords(parse(builtOf(unit.before)));

      // Every group keeps its count of records, and one record of them all differs.
      assert.deepEqual(now.map((group) => group.length), unit.groups);
      assert.deepEqual(was.map((group) => group.length), unit.groups);

      const differing = now.flatMap((group, g) => group
        .map((record, r) => [g, r, record] as const)
        .filter(([, r, record]) => !isDeepStrictEqual(record, was[g]![r]))
        .map(([at, r]) => `${at}.${r}`));

      assert.deepEqual(differing, [learned]);
      assert.equal(devices(c).find((one) => one.group === unit.kpn.group)?.name, 'KPN');

      // Class 1, the capture's carrier, one pointer group with the first block alone.
      const capture = keptCapture(unit);
      const record = now[unit.kpn.group]![unit.kpn.channelUp]!;

      assert.equal(capture.carrierHz, unit.carrierHz);
      assert.equal(capture.durations.length, 137);
      assert.equal(record.class, 1);
      assert.equal(record.periodNs, Math.floor(1e9 / capture.carrierHz));
      assert.equal(record.groups, 1);
      assert.deepEqual(record.blocks.slice(1), [null, null]);
      assert.deepEqual(durationsOf(record.blocks[0]!), [...capture.durations, CLOSING_PAUSE_US]);

      // Where the definition's ChannelUp was: a 38 kHz code with a held block.
      assert.equal(was[unit.kpn.group]![unit.kpn.channelUp]!.periodNs, 26315);
      assert.ok(Array.isArray(was[unit.kpn.group]![unit.kpn.channelUp]!.blocks[1]));

    });

  test(`${unit.model}: in device mode Channel Up sends the KPN's ChannelUp and Channel Down its ChannelDown, in the build the unit holds as in the build before`,
    lab.skipUnless(unit.document, unit.before), () => {

      // The table's walk sends the learned place and the KPN's ChannelDown, and nothing but the KPN's codes.
      const sent = unit.walked.flat();

      assert.ok(sent.includes(learned) && sent.includes(`${unit.kpn.group}.${unit.kpn.channelDown}`));
      assert.ok(sent.every((one) => one.startsWith(`${unit.kpn.group}.`)));
      assert.deepEqual(unit.walk(parse(builtOf(unit.document))), unit.walked);
      assert.deepEqual(unit.walk(parse(builtOf(unit.before))), unit.walked);

    });

  test(`${unit.model}: the Channel Up step heard whole presses of four frames at the capture's pauses, each the learned record's frames at their places${butBroken}`,
    lab.skipUnless(unit.document, unit.learn, unit.run, unit.log), () => {

      const run = runOf(unit.run);
      const steps = [unit.channelUpStep, unit.channelDownStep].map((at) => run.steps[at]!.instruction);

      assert.deepEqual(steps, unit.instructions);

      // Whole presses of four frames; at most one frame reached the receiver with another count of durations.
      const presses = heardPresses(unit);

      assert.deepEqual(counts(presses), unit.heard);
      assert.deepEqual(presses.slice(1).map((press) => press[0]!.gapUs), unit.between);

      // Inside a press each pause is the capture's pause at that place, to the receiver's millisecond.
      const pauses = capturePauses(keptCapture(unit));
      const off = presses.flatMap((press) => press
        .slice(1)
        .map((frame, at) => Math.abs(frame.gapUs! - pauses[at]!)));

      assert.equal(pauses.length, 3);
      assert.ok(off.every((us) => us < 1000), `pauses off by ${off.join(', ')} microseconds`);

      // Against the build alone: each first frame the learned record's opening frame, each repeat one of its frames,
      // but a broken one, which is named by nothing.
      const built = builtOf(unit.document);
      const expected = presses.map((press, p) => press.slice(1).map((_, at) => (isBroken(p, at + 1) ? [] : [learned])));

      assert.deepEqual(presses.map((press) => codesOfFrame(built, press[0]!)), presses.map(() => [learned]));
      assert.deepEqual(presses.map((press) => press.slice(1).map((frame) => codesOfFrame(built, frame, true))), expected);

      // The run's own record of the step, as filed.
      const recorded = run.steps[unit.channelUpStep]!.presses.map((press) => [press.frame.pulses.length, press.repeats]);

      assert.deepEqual(recorded, unit.recorded);

    });

  test(`${unit.model}: the step's frames are the KPN box's own remote's at their places${butBroken}, counted both ways`,
    lab.skipUnless(unit.document, unit.run, unit.log, ORIGINAL_RUN, ORIGINAL_LOG), () => {

      // The original remote: two presses of four frames, an opening frame and three repeats, each named by the unit's
      // learned build as its record, so the build plays what the box's own remote sends.
      const original = originalPresses();
      const built = builtOf(unit.document);

      assert.deepEqual(counts(original), [[35, 33, 33, 33], [35, 33, 33, 33]]);
      assert.deepEqual(original.map((press) => codesOfFrame(built, press[0]!)), [[learned], [learned]]);
      assert.ok(original.flat().every((frame) => codesOfFrame(built, frame, true).includes(learned)));

      // Each heard frame held against the frame at the same place of each of the original's presses, by the receiver's
      // tolerance: the same frame of both presses, or of neither.
      const heard = heardPresses(unit);
      const same = heard.map((press) => press.map((frame, at) => original
        .filter((one) => sameFrame(one[at]!.pulses, frame.pulses))
        .length));

      assert.deepEqual(same, unit.same);

      // The other way: each frame of the original, by place, met in how many of the heard presses.
      const met = original.map((press) => press.map((frame, at) => heard
        .filter((one) => sameFrame(frame.pulses, one[at]!.pulses))
        .length));

      assert.deepEqual(met, unit.met);

      if (unit.broken === undefined) return;

      // The broken one is a repeat at its place: how many of its first durations are the original's repeat there.
      const broken = heard[unit.broken.press]![unit.broken.at]!.pulses;
      const repeat = original[0]![unit.broken.at]!.pulses;
      const agreeing = broken.findIndex((one, at) => {

        const stored = repeat[at];

        return stored === undefined || stored.mark !== one.mark || !withinTolerance(stored.us, one.us);

      });

      assert.deepEqual([broken.length, repeat.length, agreeing], [unit.broken.durations, 33, unit.broken.agreeing]);

    });

  test(`${unit.model}: Channel Down sent the KPN definition's ChannelDown, named so by the document`,
    lab.skipUnless(unit.document, unit.run), () => {

      const step = runOf(unit.run).steps[unit.channelDownStep]!;
      const codes = documentCodes(documentOf(unit.document));
      const named = step.presses.map((press) => namesOf(codes, press.frame.pulses).join(' or '));

      assert.deepEqual(named, unit.channelDown);
      assert.deepEqual(step.verdicts.map((one) => one.ok), [true]);

    });

  test(`${unit.model}: the control: the build before names none of the step's frames as any code, opening or repeat`,
    lab.skipUnless(unit.before, unit.run, unit.log), () => {

      const before = builtOf(unit.before);
      const frames = heardPresses(unit).flat();

      assert.equal(frames.length, unit.heard.flat().length);
      assert.deepEqual(frames.filter((frame) => codesOfFrame(before, frame, true).length > 0), []);

    });

}
