/**
 * **A learned code with a held part repeats its last frame while the key is held**, on a Harmony 650, a Harmony 300
 * and a Harmony 665: the KPN box's Channel Up, learned off the box's own remote, given a held run so a held key repeats
 * the capture's last frame, synced to each bench unit through its adoption record and held down for
 * about two seconds on the infrared monitor, then pressed once briefly. One file for the three, since the change is one
 * change to each unit's learned Channel Up document, `UNITS`. The 650 and the 300 ran in one bench test, the 665 in a
 * second with the Harmony Touch, whose half is `learned-held-touch-runs.test.ts` beside this file: a Touch holds
 * documents and no configuration, and plays a learned code otherwise.
 *
 * **What was run.** The lab's `work/learned-650/h650-learned-held.json`, `work/learned-300/h300-learned-held.json` and
 * `work/learned-665/h665-learned-held.json`, each the unit's learned Channel Up document, `h650-learned-channel-up.json`,
 * `h300-learned-channel-up.json` and `h665-learned-channel-up.json`, with the KPN's ChannelUp made again by
 * `recipe.codeOfCapture` from the same kept capture, so that it now carries a held run. On the 650 that is not the
 * document the unit held last, which was `h650-learned-key.json`, the same learned code on TV kijken's keys; the run
 * presses the KPN's Channel Up in device mode, which both documents give the learned code. Each build the sync wrote is
 * kept beside its document as `.built.bin`, with the sync's journals; the 665's went on the fast route, every block read
 * back as written. The bench tests `irtests/done/learned-channel-up-held.json`, "Harmony 650 and 300, a learned Channel
 * Up held down", and `irtests/done/learned-channel-up-held-665-touch.json`, "Harmony 665 and Touch, a learned Channel Up
 * held down": on each unit, the KPN's device mode, Channel Up held about two seconds, then Channel Up once, briefly.
 * Their steps name no expectation, so the runs judged nothing; they still hold the presses the monitor split the frames
 * into, held below as filed.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document holds the capture's code with its held part**: the KPN's ChannelUp is `recipe.codeOfCapture` of
 *    the unit's kept learn, a first run of the capture's 137 flashes and pauses closing on the pause before its last
 *    frame, 85342 microseconds on the 650's, 85341 on the 300's and 85379 on the 665's, and a held run of that last
 *    frame, 33 flashes and pauses, and the same pause. Nothing else of the document differs from the one before, whose
 *    code closed on 50 ms and held nothing.
 * 2. **The document built again is the file the sync wrote**, byte for byte, at the moment its committed journal
 *    states, 958833 bytes on the 650, 149787 on the 300 and 999616 on the 665. The 650's and the 665's builds take
 *    about twenty seconds or more, so those halves are in the slow tier.
 * 3. **The build holds one record the build before did not**, the KPN's ChannelUp, now with a held block. Every
 *    infrared record of both builds is compared by what it holds, and exactly one differs. It is class 1 at the
 *    capture's carrier with one pointer group; its first block's words read back as the first run and its held
 *    block's as the held run, through the codec's own reader of a block; the build before held no held block there.
 * 4. **Device mode's Channel Up sends that record**, walked by each family's model of the remote: on the 650 and the
 *    665 the KPN's code 14 by `takeovermodel.ts`, on the 300 its code 13 by `filemodel.ts`.
 * 5. **The hold heard 25 frames on each unit, the brief press 6 on the 650 and the 300 and 5 on the 665**, from the
 *    monitor's log, a second file written by another path than the run: every frame inside its step, no silence over
 *    89 ms inside either, and each frame starting within 1.1 ms of the held part's length after the one before, 100024,
 *    100022 and 100066 microseconds, as the held block played over and over predicts; the receiver states a silence to
 *    the millisecond. From the first flash to the last the hold lasted 2412 ms on the 650, 2411 ms on the 300 and 2410 on
 *    the 665, the brief press 513, 516 and 413 ms. Every frame is named from its pulses against the unit's build alone,
 *    as the learned record or as nothing, a frame heard broken: on the 650 the hold 13 whole and 12 broken, the brief
 *    press 4 and 2, its first frame broken; on the 300 the hold 18 whole and 7 broken, the brief press 5 and 1; on the
 *    665 every frame whole, 25 and 5. The steps around them, each unit's first, hold no frame, so the 650 and 300 log's
 *    62 frames of the run are those four steps', and the 665 and Touch log's 57 frames are its four steps'.
 * 6. **On the 665 every frame after a press's first is heard with 33 flashes and pauses and the first with 35**, and
 *    that is the frames as sent and not the receiver breaking them: the record's first block cuts into frames of 35,
 *    33, 33 and 33, the box's own remote's first frame and three repeats, and its held block into one of 33, the
 *    capture's last; the hold heard 35 and then 24 of 33, the brief press 35 and four of 33, every one named whole.
 *
 * **The prediction**, the bench tests' descriptions and `reference/infrared/sending.md`, "What a learned key sends
 * while it is held": held about two seconds, the four frames of the press and then the repeat about every 100 ms,
 * about twenty frames in all, with no gap of 200 ms or more; pressed briefly, the four frames and at most one repeat on
 * the 650 and the 300, and on the 665, by those two, the four and two repeats. Measured: the hold as predicted on all
 * three, 25 frames; the brief press 6 frames on the 650 and the 300, the four and two repeats, and 5 on the 665, the
 * four and one. No file records how long the key was down, so this file says nothing of why.
 *
 * **The control**: the same key with the code before, which has no held block, in each unit's earlier run of it,
 * "Harmony 650, the KPN's Channel Up learned off its own remote", the 300's twin and the 665's steps of "The 600,
 * 665, 700 and spare One, the KPN's Channel Up each learned off its own remote": every press four frames, three
 * presses on the 650, four on the 300 and three on the 665, the code sent once a press whatever the hold.
 *
 * **What would have falsified it**: a hold that sent the four frames and went silent, which is the old record or a
 * player that does not take the held block; a silence of 200 ms or more inside the hold; a frame named as any other
 * code of the build; a second record differing between the builds; on the 665 a frame of 35 after a press's first.
 *
 * **What this does not show**: whether the KPN box obeys the repeat, since the box was not watched; why a brief press
 * sent two repeats on two models and one on the third; the other models, whose players are not measured holding a
 * learned code. **Which architectures**: the Harmony 650 on application 0.2, the European Harmony 300 on 1.4.0 and the
 * Harmony 665 on 0.5, one unit and one run each.
 *
 * **Sources checked first**: the learned Channel Up runs tests of each,
 * `harmony-600-650-700/learned-channel-up-runs.test.ts`, `harmony-300-350/learned-channel-up-runs.test.ts` and
 * `harmony-600-650-700/learned-channel-up-600-665-700-runs.test.ts`, whose helpers for a run, a build and the monitor's
 * log this uses; `packages/config/test/recipe/learning.test.ts` for the held run;
 * `reference/infrared/sending.md` for what a held key sends. Logitech's client was not consulted: the question is what
 * a configuration of ours does on a remote.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import { buildFromRecipe, devices, parse, recipe, type Container } from '@freeharmony-sdk/config/node';
import {
  irBlockWords,
  irCarrier,
  irClass,
  irGroupCount,
  irGroups,
  irHeaderPointers,
  mergedIntervals,
  pulsesOfWords,
} from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';
import type { LearnCapture } from '@freeharmony-sdk/usb/write';

import {
  builtOf,
  codesOfFrame,
  documentOf,
  framesOfStep,
  lengthOf,
  loggedFrames,
  pressesOf,
  runOf,
  startsOf,
  text,
  walkedCodes,
  type LoggedFrame,
  withRecordOf,
} from '../harmony-600-650-700/runs650.ts';
import { framesOfTrain } from '../../src/irmonitor.ts';
import { Remote, type Key, type Send } from '../harmony-300-350/filemodel.ts';
import { bytesApart, keyMapDifferences, volumeRerouted } from '../harmony-300-350/volumerouting.ts';

/** The bench run of the 650 and the 300 and the monitor's log it was filed from. */
const RUN = 'learned_held_run';
const LOG = 'learned_held_monitor_log';

/** The bench run of the 665 and the Touch and its log; the Touch's half is `learned-held-touch-runs.test.ts`. */
const RUN_665 = 'learned_held_665_touch_run';
const LOG_665 = 'learned_held_665_touch_monitor_log';

/** A silence longer than this before a frame starts another press, a fifth of a second. */
const BETWEEN_PRESSES_US = 200_000;

/** How far a frame's start may fall from the held part's length after the one before: the receiver's millisecond. */
const PERIOD_SLACK_US = 1100;

/** The closing pause `codeOfCapture` gives a code with no held run, in microseconds. */
const CLOSING_PAUSE_US = 50_000;

/** What one step of the run heard, from the log, by the unit's build. */
interface Heard {
  readonly frames: number;
  /** From the first flash of the first frame to the last flash of the last, in milliseconds, by the receiver. */
  readonly spanMs: number;
  /** Every silence before a frame after the first, as the receiver stated it, sorted. */
  readonly gaps: readonly number[];
  readonly whole: number;
  readonly broken: number;
  /** Whether the first frame is the record's opening frame, by the build alone. */
  readonly opens: boolean;
  /** The presses the run's own record split the step into, as filed. */
  readonly recorded: number;
}

/** One unit's half of the run: its lab files, where its steps are, and what each claim measured on it. */
interface Unit {
  readonly model: string;
  readonly document: string;
  readonly before: string;
  readonly learn: string;
  /** The place of the KPN's ChannelUp in both builds, `group.code`. */
  readonly learned: string;
  /** The last pause of the kept capture as the code holds it. */
  readonly pauseUs: number;
  /** How long the held part lasts, its frame and that pause, in microseconds: about 100 ms, the box's repeat. */
  readonly heldUs: number;
  /** How many committed writes of the document wrote; the last is the one its build file holds. */
  readonly writes: number;
  readonly stamp: string;
  readonly bytes: number;
  readonly slowBuild: boolean;
  /**
   * How many devices' volume keys a build now binds to the TV key's device where the file the unit was given binds the
   * receiver's: a Harmony 300 file built before the codec routed each model's volume its own way, `volumerouting.ts`.
   * None when not given, the build then equal to the file byte for byte.
   */
  readonly volumeRerouted?: number;
  readonly groups: readonly number[];
  /** The bench run that held the key down on this unit, and the monitor's log of it. */
  readonly run: string;
  readonly log: string;
  /** The family's walk of device mode's Channel Up on a build. */
  readonly walk: (c: Container) => readonly (readonly string[])[];
  readonly walked: readonly (readonly string[])[];
  /** The run's step that held Channel Up and the one that pressed it briefly, with their instructions. */
  readonly heldStep: number;
  readonly briefStep: number;
  readonly instructions: readonly [string, string];
  readonly held: Heard;
  readonly brief: Heard;
  /** The unit's earlier run of the same key with the code before: its run, its log and the step pressing it. */
  readonly earlier: {
    readonly run: string;
    readonly log: string;
    readonly step: number;
    readonly presses: readonly number[];
  };
}

/** The 300's key names, at the scan codes `reference/remotes/harmony-300/keys.md` gives them. */
const SCANS_300: Readonly<Record<string, number>> = {
  VcrAux: 4,
  ChannelUp: 55,
};

/** The 300's device key for the KPN and its Channel Up, walked from the start up by the family's model. */
function walk300(c: Container): string[][] {

  const remote = new Remote(c, (key: Key) => (typeof key === 'number' ? key : SCANS_300[key]!));
  const code = (one: Send): string => `${one.group}.${one.code}`;

  assert.deepEqual(remote.start(), [], 'the start up sends nothing');

  return [
    remote.act({ short: 'VcrAux' }).map(code),
    remote.act({ press: 'ChannelUp' }).map(code),
  ];

}

/** The 650's Devices, KPN and Channel Up, walked by the takeover's model. */
function walk650(c: Container): string[][] {
  return walkedCodes(c, [{
    keys: ['Devices', 'KPN', 'Channel Up'],
    presses: [{
      device: 'KPN',
      key: 'ChannelUp',
    }],
  }]).map((step) => [...step.sent]);
}

const UNITS: readonly Unit[] = [
  {
    model: 'Harmony 650',
    document: 'h650_learned_held_document',
    before: 'h650_learned_channel_up_document',
    learn: 'h650_learn_kpn_channel_up_run',
    learned: '3.14',
    pauseUs: 85342,
    heldUs: 100024,
    // Written again through a second adoption record of the unit, and the build file is that write.
    writes: 2,
    stamp: '2026-12-04T12:58:55',
    bytes: 958833,
    slowBuild: true,
    groups: [66, 65, 120, 39, 12, 57],
    run: RUN,
    log: LOG,
    walk: walk650,
    walked: [['3.14']],
    heldStep: 1,
    briefStep: 2,
    instructions: [
      'Devices → KPN → hold Channel Up about two seconds',
      'Channel Up once, briefly',
    ],
    held: {
      frames: 25,
      spanMs: 2412,
      gaps: [85000, 86000],
      whole: 13,
      broken: 12,
      opens: true,
      recorded: 21,
    },
    brief: {
      frames: 6,
      spanMs: 513,
      gaps: [85000, 86000],
      whole: 4,
      broken: 2,
      opens: false,
      recorded: 3,
    },
    earlier: {
      run: 'h650_learned_channel_up_run',
      log: 'h650_learned_channel_up_monitor_log',
      step: 1,
      presses: [4, 4, 4],
    },
  },
  {
    model: 'Harmony 300',
    document: 'h300_learned_held_document',
    before: 'h300_learned_channel_up_document',
    learn: 'h300_learn_kpn_channel_up_run',
    learned: '3.13',
    pauseUs: 85341,
    heldUs: 100022,
    writes: 1,
    stamp: '2026-12-04T10:22:09',
    bytes: 149787,
    slowBuild: false,
    // The KPN's, the Kodi's, the Switch's and the Sony's, the held input document's devices.
    volumeRerouted: 4,
    groups: [51, 51, 47, 45, 63, 47, 5, 26],
    run: RUN,
    log: LOG,
    walk: walk300,
    walked: [[], ['3.13']],
    heldStep: 4,
    briefStep: 5,
    instructions: [
      'VCR/Aux (bottom right device key) → hold Channel Up about two seconds',
      'Channel Up once, briefly',
    ],
    held: {
      frames: 25,
      spanMs: 2411,
      gaps: [85000, 86000, 87000, 89000],
      whole: 18,
      broken: 7,
      opens: true,
      recorded: 14,
    },
    brief: {
      frames: 6,
      spanMs: 516,
      gaps: [86000, 88000],
      whole: 5,
      broken: 1,
      opens: true,
      recorded: 3,
    },
    earlier: {
      run: 'h300_learned_channel_up_run',
      log: 'h300_learned_channel_up_monitor_log',
      step: 1,
      presses: [4, 4, 4, 4],
    },
  },
  {
    model: 'Harmony 665',
    document: 'h665_learned_held_document',
    before: 'h665_learned_channel_up_document',
    learn: 'h665_learn_kpn_channel_up_run',
    learned: '3.14',
    pauseUs: 85379,
    heldUs: 100066,
    writes: 1,
    stamp: '2026-12-04T10:44:13',
    bytes: 999616,
    slowBuild: true,
    groups: [65, 65, 120, 41, 60, 12, 57],
    run: RUN_665,
    log: LOG_665,
    walk: walk650,
    walked: [['3.14']],
    heldStep: 1,
    briefStep: 2,
    instructions: [
      'Devices → KPN → hold Channel Up about two seconds',
      'Channel Up once, briefly',
    ],
    held: {
      frames: 25,
      spanMs: 2410,
      gaps: [85000, 86000],
      whole: 25,
      broken: 0,
      opens: true,
      recorded: 1,
    },
    brief: {
      frames: 5,
      spanMs: 413,
      gaps: [85000, 86000],
      whole: 5,
      broken: 0,
      opens: true,
      recorded: 1,
    },
    earlier: {
      run: 'learned_channel_up_four_units_run',
      log: 'learned_channel_up_four_units_monitor_log',
      step: 2,
      presses: [4, 4, 4],
    },
  },
];

/** The part of a document read here: each device's name and the commands it states, and the rest as data. */
interface Document {
  readonly devices: {
    readonly name: string;
    commands?: Record<string, { code?: Record<string, unknown> }>;
  }[];
}

/** A learned code as the document holds it. */
interface LearnedCode {
  readonly learned: readonly number[];
  readonly held?: readonly number[];
  readonly periodNs: number;
  readonly source: string;
}

/** One infrared record as what it holds: its class, carrier, count of pointer groups and every block's words. */
interface HeldRecord {
  readonly class: number | undefined;
  readonly periodNs: number | undefined;
  readonly groups: number;
  readonly blocks: readonly (readonly number[] | null)[];
}

/** Every record of every infrared group of a build, by group and place, as what it holds. */
function heldRecords(c: Container): HeldRecord[][] {
  return (irGroups(c) ?? []).map((group) => group.addresses.map((address) => ({
    class: irClass(c, address),
    periodNs: irCarrier(c, address)?.periodNs,
    groups: irGroupCount(c, address),
    blocks: irHeaderPointers(c, address).map((pointer) => (pointer === 0 ? null : irBlockWords(c, pointer) ?? null)),
  })));
}

/** A block's words read back as flashes and pauses: words of one kind side by side one interval, the end dropped. */
function durationsOf(words: readonly number[]): number[] {
  return mergedIntervals(pulsesOfWords(words)).map((one) => one.us);
}

/** A unit's kept capture, as its learn run filed it. */
const keptCapture = (unit: Unit): LearnCapture => (JSON.parse(text(unit.learn)) as { capture: LearnCapture }).capture;

/** The KPN's ChannelUp of a document. */
function channelUpOf(name: string): LearnedCode {

  const document = documentOf(name) as unknown as Document;
  const kpn = document.devices.find((one) => one.name === 'KPN');

  return kpn?.commands?.['ChannelUp']?.code as unknown as LearnedCode;

}

/**
 * The journal of the last committed write beside a unit's document that wrote, which is the write the
 * build file beside it holds: each commit rebuilds that file. The Harmony 650's document was written a
 * second time through a second adoption record of the unit, which found the remote holding another
 * configuration than the record said and was asked to write all the same, so its file is that write's.
 */
function journal(unit: Unit): string {

  const document = lab.imagePath(unit.document)!;
  const found = readdirSync(dirname(document))
    .filter((one) => one.startsWith(`${basename(document)}.sync-`))
    .sort()
    .map((one) => readFileSync(join(dirname(document), one), 'utf8'))
    .filter((one) => one.split('\n')[0]!.endsWith(' --commit'))
    .filter((one) => one.includes('sync: written'));

  assert.equal(found.length, unit.writes, 'the committed writes that wrote');

  return found.at(-1)!;

}

/** What one step heard, measured from the log against the unit's build. */
function heardIn(unit: Unit, at: number): Heard & { readonly periods: readonly number[] } {

  const run = runOf(unit.run);
  const frames = framesOfStep(loggedFrames(unit.log), run, at);
  const built = builtOf(unit.document);
  const named = frames.map((frame) => codesOfFrame(built, frame, true));
  const starts = startsOf(frames);
  const last = frames.at(-1)!;

  return {
    frames: frames.length,
    spanMs: Math.round((starts.at(-1)! + lengthOf(last.pulses)) / 1000),
    gaps: [...new Set(frames.slice(1).map((frame) => frame.gapUs!))].sort((a, b) => a - b),
    whole: named.filter((codes) => isDeepStrictEqual(codes, [unit.learned])).length,
    broken: named.filter((codes) => codes.length === 0).length,
    opens: isDeepStrictEqual(codesOfFrame(built, frames[0]!), [unit.learned]),
    recorded: run.steps[at]!.presses.length,
    periods: starts.slice(1).map((start, k) => start - starts[k]!),
  };

}

for (const unit of UNITS) {

  test(`${unit.model}: the document gives the KPN's ChannelUp the kept capture's code with its held part, the last frame and the pause before it, and differs from the one before in nothing else`,
    lab.skipUnless(unit.document, unit.before, unit.learn), () => {

      const kept = keptCapture(unit);
      const code = channelUpOf(unit.document);
      const was = channelUpOf(unit.before);

      // The toolkit's own code of the capture, word for word.
      assert.deepEqual(code, recipe.codeOfCapture(kept));
      assert.equal(kept.durations.length, 137);

      // The first run is the capture closing on the pause before its last frame; the held run is that frame and pause.
      const lastFrame = kept.durations.slice(-33);

      assert.deepEqual(code.learned, [...kept.durations, unit.pauseUs]);
      assert.deepEqual(code.held, [...lastFrame, unit.pauseUs]);
      assert.equal(kept.durations.at(-34), unit.pauseUs);

      // The code before was the same capture closing on 50 ms, with no held run.
      assert.deepEqual(was.learned, [...kept.durations, CLOSING_PAUSE_US]);
      assert.equal(was.held, undefined);

      // With the KPN's ChannelUp taken out of both, the two documents are the same.
      const without = (name: string): Document => {

        const copy = structuredClone(documentOf(name)) as unknown as Document;
        delete copy.devices.find((one) => one.name === 'KPN')!.commands!['ChannelUp'];

        return copy;

      };

      assert.deepEqual(without(unit.document), without(unit.before));

    });

  const buildSkip = lab.skipUnless(unit.document);

  test(`${unit.model}: the document built again is the file the unit was given, byte for byte but where each model now routes the volume its own way, at the moment its journal states`,
    unit.slowBuild ? lab.needing(buildSkip, lab.slow()) : buildSkip, () => {

      const stamp = /stamped (\S+)/.exec(journal(unit))?.[1];
      assert.equal(stamp, unit.stamp);

      const built = buildFromRecipe(JSON.parse(text(unit.document)), { builtAt: stamp });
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

  test(`${unit.model}: the build has one record the build before did not, the KPN's ChannelUp, its first block the first run and its held block the held run`,
    lab.skipUnless(unit.document, unit.before), () => {

      const now = heldRecords(parse(builtOf(unit.document)));
      const was = heldRecords(parse(builtOf(unit.before)));

      assert.deepEqual(now.map((group) => group.length), unit.groups);
      assert.deepEqual(was.map((group) => group.length), unit.groups);

      const differing = now.flatMap((group, g) => group
        .map((record, r) => [g, r, record] as const)
        .filter(([, r, record]) => !isDeepStrictEqual(record, was[g]![r]))
        .map(([at, r]) => `${at}.${r}`));

      assert.deepEqual(differing, [unit.learned]);

      // Class 1 at the code's carrier, one pointer group, a first block and a held block, read back as the two runs.
      const code = channelUpOf(unit.document);
      const [group, place] = unit.learned.split('.').map(Number) as [number, number];
      const record = now[group]![place]!;

      assert.equal(record.class, 1);
      assert.equal(record.periodNs, code.periodNs);
      assert.equal(record.groups, 1);
      assert.deepEqual(durationsOf(record.blocks[0]!), code.learned);
      assert.deepEqual(durationsOf(record.blocks[1]!), code.held);
      assert.equal(record.blocks[2], null);

      // The build before held the first block alone.
      assert.deepEqual(was[group]![place]!.blocks.slice(1), [null, null]);

    });

  test(`${unit.model}: device mode's Channel Up sends the KPN's ChannelUp, the learned record`,
    lab.skipUnless(unit.document), () => {

      assert.deepEqual(unit.walk(parse(builtOf(unit.document))), unit.walked);

    });

  test(`${unit.model}: held, ${unit.held.frames} frames, each starting the held part's 100 ms after the one before; pressed briefly, ${unit.brief.frames}; each frame the learned record or heard broken`,
    lab.skipUnless(unit.document, unit.run, unit.log), () => {

      const run = runOf(unit.run);

      assert.deepEqual([unit.heldStep, unit.briefStep].map((at) => run.steps[at]!.instruction), unit.instructions);

      // The steps name no expectation, so the run judged nothing.
      assert.deepEqual(run.steps.map((step) => step.expect), run.steps.map(() => []));
      assert.deepEqual(run.steps.flatMap((step) => step.verdicts), []);

      const held = heardIn(unit, unit.heldStep);
      const brief = heardIn(unit, unit.briefStep);

      // One press each by the silence between frames, which never passes 89 ms inside either.
      for (const at of [unit.heldStep, unit.briefStep]) {
        assert.equal(pressesOf(framesOfStep(loggedFrames(unit.log), run, at), BETWEEN_PRESSES_US).length, 1);
      }

      const { periods: heldPeriods, ...heldMeasured } = held;
      const { periods: briefPeriods, ...briefMeasured } = brief;

      assert.deepEqual(heldMeasured, unit.held);
      assert.deepEqual(briefMeasured, unit.brief);

      // Every frame starts the held part's length after the one before, to the receiver's millisecond.
      const period = lengthOf(channelUpOf(unit.document).held!.map((us, k) => ({
        mark: k % 2 === 0,
        us,
      })));
      const off = [...heldPeriods, ...briefPeriods].map((us) => Math.abs(us - period));

      assert.equal(period, unit.heldUs);
      assert.ok(off.every((us) => us <= PERIOD_SLACK_US), `periods off by ${off.join(', ')} microseconds`);

    });

}

test('the run\'s steps around the four hold no frame, and the log holds 62 frames inside the run, all of the four',
  lab.skipUnless(RUN, LOG), () => {

    const run = runOf(RUN);
    const log = loggedFrames(LOG);
    const inside = run.steps.map((_, at) => framesOfStep(log, run, at).length);

    assert.deepEqual(inside, [0, 25, 6, 0, 25, 6]);

    const started = Date.parse(run.startedAt);
    const ended = Date.parse(run.endedAt!);

    assert.equal(log.filter((frame) => Date.parse(frame.at) >= started && Date.parse(frame.at) < ended).length, 62);

  });

test('Harmony 665: each press\'s first frame is heard with 35 flashes and pauses and every frame after it with 33, '
  + 'as the record\'s first block and its held block are built: the frames as sent',
  lab.skipUnless('h665_learned_held_document', RUN_665, LOG_665), () => {

    const unit = UNITS.find((one) => one.model === 'Harmony 665')!;
    const [group, place] = unit.learned.split('.').map(Number) as [number, number];
    const record = heldRecords(parse(builtOf(unit.document)))[group]![place]!;

    // The frames of a block cut where the monitor's own matcher cuts a stored record, at a pause of 10 ms or more.
    const counts = (words: readonly number[]): number[] => framesOfTrain(mergedIntervals(pulsesOfWords(words)))
      .map((frame) => frame.length);

    assert.deepEqual(counts(record.blocks[0]!), [35, 33, 33, 33]);
    assert.deepEqual(counts(record.blocks[1]!), [33]);

    // Heard: the first block's four frames and the held block over and over, and the brief press the four and one.
    const run = runOf(RUN_665);
    const heard = [unit.heldStep, unit.briefStep].map((at) => framesOfStep(loggedFrames(LOG_665), run, at)
      .map((frame) => frame.pulses.length));

    assert.deepEqual(heard, [
      [35, ...Array<number>(24).fill(33)],
      [35, ...Array<number>(4).fill(33)],
    ]);

  });

test('the 665 and Touch run\'s steps around the four hold no frame, and its log\'s 57 frames all fall inside the four',
  lab.skipUnless(RUN_665, LOG_665), () => {

    const run = runOf(RUN_665);
    const log = loggedFrames(LOG_665);
    const inside = run.steps.map((_, at) => framesOfStep(log, run, at).length);

    // The 665's hold and brief press, then the Touch's, whose two steps `learned-held-touch-runs.test.ts` reads.
    assert.deepEqual(inside, [0, 25, 5, 0, 24, 3]);
    assert.equal(log.length, 57);

  });

for (const unit of UNITS) {

  test(`${unit.model}: the control, the same key with the code before, which has no held block, sent four frames a press in the unit's earlier run`,
    lab.skipUnless(unit.before, unit.earlier.run, unit.earlier.log), () => {

      const frames: LoggedFrame[] = framesOfStep(loggedFrames(unit.earlier.log), runOf(unit.earlier.run), unit.earlier.step);
      const presses = pressesOf(frames, BETWEEN_PRESSES_US);

      assert.deepEqual(presses.map((press) => press.length), unit.earlier.presses);
      assert.equal(channelUpOf(unit.before).held, undefined);

    });

}
