/**
 * A code a Harmony 300 or a Harmony 350 learned, built into a device and sent by the unit, R55: the KPN box's Channel
 * Up, learned off the box's own remote, given to the KPN's ChannelUp, synced to the bench unit through its adoption
 * record and run on the infrared monitor with the remote pointed at the receiver. One file for both, because the two
 * are one family for configurations and each run is the same change made to the unit's own setup: every claim below is
 * asked of each unit, against that unit's own files and expectations, `UNITS`.
 *
 * **What was run, per unit.** The learn, the unit's first, a learn step of the bench test "Harmony 300 learning the
 * KPN's Channel Up" or its 350 twin: two presses that agree, a code of four frames, a first frame of 35 flashes and
 * pauses and three repeats of 33, 137 durations in all; at 56291 hertz on the 300 and 56478 on the 350. The lab's
 * `work/learned-300/h300-learned-channel-up.json` is the 300's held input setup, `work/held-input-300/h300-held-input.json`,
 * and `work/learned-350/h350-learned-channel-up.json` the 350's held key setup, `work/held-key-350/h350-held-key.json`,
 * each with one change made through the toolkit, `recipe.setDeviceCommand`: the KPN's ChannelUp given
 * `recipe.codeOfCapture` of that unit's kept capture. Device mode's map was not touched, since the KPN's Channel Up key
 * falls to its ChannelUp by default. Each build the sync wrote is kept beside its document as `.built.bin`, and the
 * sync's journals beside that. The bench tests `irtests/done/300-learned-channel-up.json` and
 * `irtests/done/350-learned-channel-up.json`: the device key that selects the KPN, VCR/Aux on the 300 and DVD/Music on
 * the 350, then Channel Up three times, then Channel Down; the 350's has a last step at the box.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document holds the learn's code**: its KPN ChannelUp is `codeOfCapture` of the learn run's kept capture,
 *    the KPN stated no command of its own before, and nothing else of the document differs from the one before.
 * 2. **The document built again here is the file the sync wrote**, byte for byte, 149711 bytes on the 300 and 125454
 *    on the 350, at the moment its committed journal states, so the family's builder is what made the bytes read below.
 * 3. **The build holds one record the build before did not**, and it plays the capture word for word. Every infrared
 *    record of both builds is compared by what it holds, its class, carrier, count of pointer groups and the words of
 *    every block, and exactly one differs, of 335 on the 300 and 280 on the 350: the KPN's group, 3, at place 13, where
 *    the definition's ChannelUp sits in both builds and was a 38 kHz code with a held block. The family fills a
 *    device's commands into one of its eight fixed infrared groups, `fillIrGroup` in
 *    `packages/config/src/shared/infrared.ts`, and a code held as pulses takes the same record shape as on the Harmony
 *    650: class 1, the one class whose player reads duration words, its carrier `floor(1e9 / hertz)` nanoseconds, one
 *    pointer group of a first block alone, and that block's words read back here as flashes and pauses, through the
 *    codec's own reader of a block, are the capture's durations and the closing pause `codeOfCapture` adds.
 * 4. **Device mode's Channel Up sends that record.** Walked by the family's model of the remote, `filemodel.ts`, which
 *    reads the configuration's own key maps, with the scan codes `reference/remotes/harmony-300/keys.md` and
 *    `reference/remotes/harmony-350/keys.md` give: the device key sends nothing, each Channel Up the KPN's code 13 and
 *    Channel Down its code 11. The walk is the same in the build before, so it is the record behind the key that
 *    changed and not the key map.
 * 5. **The run heard whole presses of four frames.** The monitor's log, a second file written by another path than
 *    the run, holds four presses on the 300 and three on the 350 inside the Channel Up step, four frames each about 86
 *    ms apart, with half a second or more between two. All but one frame of each run are the learned code's frames at
 *    their places: matched from their pulses against the unit's build alone, every first frame as the record's opening
 *    frame and the repeats as its frames; and each the same frame, by the monitor's own tolerance, as the frame at the
 *    same place of a press of the KPN box's own remote, heard by the same receiver in the Harmony 650's learn test of
 *    that key. The one left over is a repeat at its place that reached the receiver broken: on the 300 the last of the
 *    second press, 35 durations whose first 30 are the original's repeat; on the 350 the second repeat of the third
 *    press, 31 durations whose first 24 are. Each run's own record split that press in two, so it lists five presses
 *    where the log holds four or three.
 * 6. **Channel Down** sent the KPN definition's ChannelDown, named so by the document's own definitions. On the 350 the
 *    step also holds nine short frames of 5 to 9 durations, named by no code of the document.
 *
 * **The control**: the build the unit held before names none of the step's frames as any code, opening or repeat,
 * while its walk sends the same place: before the write that key sent a 38 kHz code of another shape, so the 56 kHz
 * frames are the learned code's.
 *
 * **That the KPN box obeyed** is the report of the person at the bench, recorded in the test notes,
 * `docs/test-notes/harmony-300.md` and `docs/test-notes/harmony-350.md`, "A learned code sent by the 300" and "by the
 * 350": the box went up a channel at Channel Up in the KPN's mode. No file here holds what the box did, so this file
 * does not claim it; the 350's run names a step at the box, in which the log holds no frame.
 *
 * **What would have falsified it**: a second record differing between the builds, or the learned one not playing the
 * capture; Channel Up sending another place; a frame of the step that neither the build names nor the original remote
 * sent at its place, past the one heard broken.
 *
 * **What this does not show**: why the 300's run holds four presses where its bench test asked for three, which
 * nothing in the file explains, the device key sending nothing; where the 350's nine short frames after Channel Down
 * came from; a learned code as an input's step, which no test builds for either. **Which architectures**: the European
 * Harmony 300 and the Harmony 350 on firmware 1.4.0, one unit and one run each.
 *
 * **Sources checked first**: the units' test notes; the Harmony 650's run of the same key,
 * `harmony-600-650-700/learned-channel-up-runs.test.ts`, whose helpers for a run, a build and the monitor's log this
 * uses; `heldinput300.test.ts` for rebuilding a document at its journal's moment; `reference/config-format/infrared-records.md`
 * for a class 1 record. Logitech's client was not consulted: the question is what a configuration of ours does on a
 * remote.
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

import { sameFrame, withinTolerance } from '../../src/irmonitor.ts';
import { documentCodes, namesOf } from '../irmonitor/documentcodes.ts';
import {
  builtOf,
  codesOfFrame,
  documentOf,
  framesOfStep,
  loggedFrames,
  pressesOf,
  runOf,
  text,
  type LoggedFrame,
} from '../harmony-600-650-700/runs650.ts';
import { Remote, type Action, type Key, type Send } from './filemodel.ts';

/** The KPN box's own remote, heard by the same receiver in the Harmony 650's learn test of the same key. */
const ORIGINAL_RUN = 'kpn_channel_up_original_run';
const ORIGINAL_LOG = 'kpn_channel_up_original_monitor_log';

/** The KPN's group in these builds and the place of its ChannelUp and ChannelDown, as the builds of both store them. */
const KPN_GROUP = 3;
const CHANNEL_UP = 13;
const CHANNEL_DOWN = 11;

const LEARNED = `${KPN_GROUP}.${CHANNEL_UP}`;

/** The closing pause `codeOfCapture` puts after the last flash, in microseconds. */
const CLOSING_PAUSE_US = 50_000;

/** Channel Up and Channel Down, at the scan codes both models' key pages give them. */
const CHANNEL_SCANS: Readonly<Record<string, number>> = {
  ChannelUp: 55,
  ChannelDown: 41,
};

/** How the monitor names a frame of the KPN definition's ChannelDown, which shares its code with DirectionDown. */
const CHANNEL_DOWN_NAME = 'KPN ChannelDown or KPN DirectionDown';

/** Where a frame of a press reached the receiver broken: its press, its place, its durations and how many agree. */
interface Broken {
  readonly press: number;
  readonly at: number;
  readonly durations: number;
  readonly agreeing: number;
}

/** One bench unit's run: its lab files, its device key, and what each claim measured on it. */
interface Unit {
  readonly model: string;
  readonly document: string;
  readonly before: string;
  readonly learn: string;
  readonly run: string;
  readonly log: string;
  /** The device key whose short press selects the KPN, by the key page's name and scan code. */
  readonly deviceKey: { readonly name: string; readonly scan: number };
  readonly carrierHz: number;
  /** The stamp of the committed sync's build, and the build's length. */
  readonly stamp: string;
  readonly bytes: number;
  /** Each infrared group's count of records. */
  readonly groups: readonly number[];
  readonly instructions: readonly string[];
  /** The step's frames as counts of durations, press by press, and the silence before each press after the first. */
  readonly heard: readonly (readonly number[])[];
  readonly between: readonly number[];
  readonly broken: Broken;
  /** Each heard frame against the original's two presses at its place, and each original frame against the heard. */
  readonly same: readonly (readonly number[])[];
  readonly met: readonly (readonly number[])[];
  /** The run's own record of the Channel Up step: each press's first frame's durations and the repeats it counted. */
  readonly recordedPresses: readonly number[];
  readonly recordedRepeats: readonly number[];
  /** The Channel Down step's presses as the document names them, an empty name for a frame it names by nothing. */
  readonly channelDown: readonly string[];
}

const UNITS: readonly Unit[] = [
  {
    model: 'Harmony 300',
    document: 'h300_learned_channel_up_document',
    before: 'h300_held_input_document',
    learn: 'h300_learn_kpn_channel_up_run',
    run: 'h300_learned_channel_up_run',
    log: 'h300_learned_channel_up_monitor_log',
    deviceKey: {
      name: 'VcrAux',
      scan: 4,
    },
    carrierHz: 56291,
    stamp: '2026-12-03T14:08:01',
    bytes: 149711,
    groups: [51, 51, 47, 45, 63, 47, 5, 26],
    instructions: [
      'Off the cable, point at the KPN box',
      'VCR/Aux (bottom right device key) → Channel Up → Channel Up → Channel Up',
      'Channel Down',
    ],
    heard: [
      [35, 33, 33, 33],
      [35, 33, 33, 35],
      [35, 33, 33, 33],
      [35, 33, 33, 33],
    ],
    between: [720000, 755000, 630000],
    broken: {
      press: 1,
      at: 3,
      durations: 35,
      agreeing: 30,
    },
    same: [
      [2, 2, 2, 2],
      [2, 2, 2, 0],
      [2, 2, 2, 2],
      [2, 2, 2, 2],
    ],
    met: [[4, 4, 4, 3], [4, 4, 4, 3]],
    recordedPresses: [35, 35, 35, 35, 35],
    recordedRepeats: [3, 2, 0, 3, 3],
    channelDown: [CHANNEL_DOWN_NAME],
  },
  {
    model: 'Harmony 350',
    document: 'h350_learned_channel_up_document',
    before: 'h350_held_key_document',
    learn: 'h350_learn_kpn_channel_up_run',
    run: 'h350_learned_channel_up_run',
    log: 'h350_learned_channel_up_monitor_log',
    deviceKey: {
      name: 'DvdMusic',
      scan: 4,
    },
    carrierHz: 56478,
    stamp: '2026-12-03T14:36:55',
    bytes: 125454,
    groups: [51, 51, 47, 45, 8, 47, 5, 26],
    instructions: [
      'Off the cable, point at the receiver',
      'DVD/Music (bottom right device key) → Channel Up → Channel Up → Channel Up',
      'Channel Down',
      'Point at the KPN box → Channel Up',
    ],
    heard: [
      [35, 33, 33, 33],
      [35, 33, 33, 33],
      [35, 33, 31, 33],
    ],
    between: [772000, 538000],
    broken: {
      press: 2,
      at: 2,
      durations: 31,
      agreeing: 24,
    },
    same: [
      [2, 2, 2, 2],
      [2, 2, 2, 2],
      [2, 2, 0, 2],
    ],
    met: [[3, 3, 2, 3], [3, 3, 2, 3]],
    recordedPresses: [35, 35, 35, 31, 33],
    recordedRepeats: [3, 3, 1, 0, 0],
    channelDown: [CHANNEL_DOWN_NAME, '', '', '', '', '', '', '', '', ''],
  },
];

/** The part of a document read here: each device's name and the commands it states, and the rest as data. */
interface Document {
  readonly devices: {
    readonly name: string;
    commands?: Record<string, { readonly code?: unknown }>;
  }[];
}

/** One infrared record as what it holds: its class, carrier, count of pointer groups and every block's words. */
interface HeldRecord {
  readonly class: number | undefined;
  readonly periodNs: number | undefined;
  readonly onNs: number | undefined;
  readonly groups: number;
  readonly blocks: readonly (readonly number[] | null)[];
}

/** Every record of every infrared group of a build, by group and place, as what it holds. */
function heldRecords(c: Container): HeldRecord[][] {
  return (irGroups(c) ?? []).map((group) => group.addresses.map((address) => {

    const carrier = irCarrier(c, address);
    const blocks = irHeaderPointers(c, address)
      .map((pointer) => (pointer === 0 ? null : irBlockWords(c, pointer) ?? null));

    return {
      class: irClass(c, address),
      periodNs: carrier?.periodNs,
      onNs: carrier?.onNs,
      groups: irGroupCount(c, address),
      blocks,
    };

  }));
}

/**
 * A block's words read back as flashes and pauses, through the codec's readers: each word a pulse, words of one kind
 * side by side one interval, as a time longer than a word is spelt over several, and the closing zero word dropped.
 */
function durationsOf(words: readonly number[]): number[] {
  return mergedIntervals(pulsesOfWords(words)).map((one) => one.us);
}

/** A unit's learn's kept capture, as its run filed it. */
const keptCapture = (unit: Unit): LearnCapture => (JSON.parse(text(unit.learn)) as { capture: LearnCapture }).capture;

/** The committed sync's journal beside a unit's document: the one whose command line ends in the flag. */
function journal(unit: Unit): string {

  const document = lab.imagePath(unit.document)!;
  const found = readdirSync(dirname(document))
    .filter((one) => one.startsWith(`${basename(document)}.sync-`))
    .map((one) => readFileSync(join(dirname(document), one), 'utf8'))
    .filter((one) => one.split('\n')[0]!.endsWith(' --commit'));

  assert.equal(found.length, 1, 'one committed sync');

  return found[0]!;

}

/** The walk of a build from its start up: the unit's device key's short press, Channel Up three times, Channel Down. */
function walked(c: Container, unit: Unit): string[][] {

  const scans: Readonly<Record<string, number>> = {
    ...CHANNEL_SCANS,
    [unit.deviceKey.name]: unit.deviceKey.scan,
  };
  const remote = new Remote(c, (key: Key) => (typeof key === 'number' ? key : scans[key]!));
  const code = (one: Send): string => `${one.group}.${one.code}`;
  const actions: readonly Action[] = [
    { short: unit.deviceKey.name },
    { press: 'ChannelUp' },
    { press: 'ChannelUp' },
    { press: 'ChannelUp' },
    { press: 'ChannelDown' },
  ];

  assert.deepEqual(remote.start(), [], 'the start up sends nothing');

  return actions.map((action) => remote.act(action).map(code));

}

/** The frames of a unit's log inside the Channel Up step, split into presses by the silence between them. */
const heardPresses = (unit: Unit): LoggedFrame[][] => pressesOf(framesOfStep(loggedFrames(unit.log), runOf(unit.run), 1));

/** The KPN box's own remote's presses of Channel Up, out of the log of the learn test's one step. */
const originalPresses = (): LoggedFrame[][] => pressesOf(framesOfStep(loggedFrames(ORIGINAL_LOG), runOf(ORIGINAL_RUN), 0));

/** Each frame's count of durations, press by press. */
const counts = (presses: readonly LoggedFrame[][]): number[][] => presses
  .map((press) => press.map((frame) => frame.pulses.length));

for (const unit of UNITS) {

  test(`${unit.model}: the document gives the KPN's ChannelUp the learn's kept capture, and differs from the one before in nothing else`,
    lab.skipUnless(unit.document, unit.before, unit.learn), () => {

      const before = documentOf(unit.before) as unknown as Document;
      const after = documentOf(unit.document) as unknown as Document;
      const kpnAt = after.devices.findIndex((one) => one.name === 'KPN');

      // The command holds the code `codeOfCapture` makes of the learn's kept capture; the KPN stated no command before.
      assert.deepEqual(after.devices[kpnAt]!.commands, { ChannelUp: { code: recipe.codeOfCapture(keptCapture(unit)) } });
      assert.equal(before.devices[kpnAt]!.name, 'KPN');
      assert.equal(before.devices[kpnAt]!.commands, undefined);

      // With the command taken out, the two documents are the same.
      const without = structuredClone(after);
      delete without.devices[kpnAt]!.commands;

      assert.deepEqual(without, before);

    });

  test(`${unit.model}: the document built again is the file the sync wrote, byte for byte, at the moment its journal states`,
    lab.skipUnless(unit.document), () => {

      const stamp = /stamped (\S+)/.exec(journal(unit))?.[1];
      assert.equal(stamp, unit.stamp);

      const built = buildFromRecipe(JSON.parse(text(unit.document)), { builtAt: stamp });
      assert.equal(built.kind, 'configuration');

      const bytes = (built as { bytes: Uint8Array }).bytes;
      const written = builtOf(unit.document);

      assert.deepEqual([bytes.length, Buffer.from(bytes).equals(Buffer.from(written))], [unit.bytes, true]);

    });

  test(`${unit.model}: the build the unit holds has one infrared record the build before did not, the KPN's place 13, playing the capture word for word`,
    lab.skipUnless(unit.document, unit.before, unit.learn), () => {

      const c = parse(builtOf(unit.document));
      const now = heldRecords(c);
      const was = heldRecords(parse(builtOf(unit.before)));

      // The family's eight groups keep their counts of records, and one record of them all differs.
      assert.deepEqual(now.map((group) => group.length), unit.groups);
      assert.deepEqual(was.map((group) => group.length), unit.groups);

      const differing = now.flatMap((group, g) => group
        .map((record, r) => [g, r, record] as const)
        .filter(([, r, record]) => !isDeepStrictEqual(record, was[g]![r]))
        .map(([at, r]) => `${at}.${r}`));

      assert.deepEqual(differing, [LEARNED]);
      assert.equal(devices(c).find((one) => one.group === KPN_GROUP)?.name, 'KPN');

      // Class 1, the capture's carrier, one pointer group with the first block alone.
      const capture = keptCapture(unit);
      const record = now[KPN_GROUP]![CHANNEL_UP]!;

      assert.equal(capture.carrierHz, unit.carrierHz);
      assert.equal(capture.durations.length, 137);
      assert.equal(record.class, 1);
      assert.equal(record.periodNs, Math.floor(1e9 / capture.carrierHz));
      assert.equal(record.groups, 1);
      assert.deepEqual(record.blocks.slice(1), [null, null]);
      assert.deepEqual(durationsOf(record.blocks[0]!), [...capture.durations, CLOSING_PAUSE_US]);

      // Where the definition's ChannelUp was: a 38 kHz code with a held block.
      assert.equal(was[KPN_GROUP]![CHANNEL_UP]!.periodNs, 26315);
      assert.ok(Array.isArray(was[KPN_GROUP]![CHANNEL_UP]!.blocks[1]));

    });

  test(`${unit.model}: in device mode the device key sends nothing, Channel Up the KPN's place 13 and Channel Down its place 11, in the build the unit holds as in the build before`,
    lab.skipUnless(unit.document, unit.before), () => {

      const expected = [
        [],
        [LEARNED],
        [LEARNED],
        [LEARNED],
        [`${KPN_GROUP}.${CHANNEL_DOWN}`],
      ];

      assert.deepEqual(walked(parse(builtOf(unit.document)), unit), expected);
      assert.deepEqual(walked(parse(builtOf(unit.before)), unit), expected);

    });

  test(`${unit.model}: the Channel Up step heard whole presses of four frames, each the learned record's frames at their places but one repeat heard broken`,
    lab.skipUnless(unit.document, unit.run, unit.log), () => {

      const run = runOf(unit.run);

      assert.deepEqual(run.steps.map((step) => step.instruction), unit.instructions);
      assert.deepEqual(framesOfStep(loggedFrames(unit.log), run, 0), []);

      // Whole presses of four frames; one frame reached the receiver with another count of durations.
      const presses = heardPresses(unit);

      assert.deepEqual(counts(presses), unit.heard);

      // Inside a press the frames are about 86 ms apart, as the capture's pauses are; between presses well over that.
      const within = presses.flatMap((press) => press.slice(1).map((frame) => frame.gapUs));
      const between = presses.slice(1).map((press) => press[0]!.gapUs);

      assert.deepEqual([...new Set(within)].sort(), [85000, 86000]);
      assert.deepEqual(between, unit.between);

      // Against the build alone: each first frame the learned record's opening frame, each repeat one of its frames,
      // but the broken one, which is named by nothing.
      const built = builtOf(unit.document);
      const repeats = presses.map((press, p) => press.slice(1).map((_, at) => {
        const broken = p === unit.broken.press && at + 1 === unit.broken.at;
        return broken ? [] : [LEARNED];
      }));

      assert.deepEqual(presses.map((press) => codesOfFrame(built, press[0]!)), presses.map(() => [LEARNED]));
      assert.deepEqual(presses.map((press) => press.slice(1).map((frame) => codesOfFrame(built, frame, true))), repeats);

      // The run's own record split the press with the broken frame in two, so it lists five presses.
      assert.deepEqual(run.steps[1]!.presses.map((press) => press.frame.pulses.length), unit.recordedPresses);
      assert.deepEqual(run.steps[1]!.presses.map((press) => press.repeats), unit.recordedRepeats);

    });

  test(`${unit.model}: the step's frames are the KPN box's own remote's at their places, all but the one heard broken, counted both ways`,
    lab.skipUnless(unit.document, unit.run, unit.log, ORIGINAL_RUN, ORIGINAL_LOG), () => {

      // The original remote: two presses of four frames, an opening frame and three repeats, each named by the unit's
      // learned build as its record, so the build plays what the box's own remote sends.
      const original = originalPresses();
      const built = builtOf(unit.document);

      assert.deepEqual(counts(original), [[35, 33, 33, 33], [35, 33, 33, 33]]);
      assert.deepEqual(original.map((press) => codesOfFrame(built, press[0]!)), [[LEARNED], [LEARNED]]);
      assert.ok(original.flat().every((frame) => codesOfFrame(built, frame, true).includes(LEARNED)));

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

      // The broken one is a repeat: its first durations are the original's repeat at that place, its tail is not.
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

      const run = runOf(unit.run);
      const codes = documentCodes(documentOf(unit.document));
      const named = run.steps[2]!.presses.map((press) => namesOf(codes, press.frame.pulses).join(' or '));

      assert.deepEqual(named, unit.channelDown);
      assert.deepEqual(run.steps[2]!.verdicts.map((one) => one.ok), [true]);

    });

  test(`${unit.model}: the control: the build before names none of the step's frames as any code, opening or repeat`,
    lab.skipUnless(unit.before, unit.run, unit.log), () => {

      const before = builtOf(unit.before);
      const frames = heardPresses(unit).flat();

      assert.equal(frames.length, unit.heard.flat().length);
      assert.deepEqual(frames.filter((frame) => codesOfFrame(before, frame, true).length > 0), []);

    });

}

test('Harmony 350: the step at the KPN box holds no frame in the log and no press in the run',
  lab.skipUnless('h350_learned_channel_up_run', 'h350_learned_channel_up_monitor_log'), () => {

    const unit = UNITS[1]!;
    const run = runOf(unit.run);

    assert.deepEqual(framesOfStep(loggedFrames(unit.log), run, 3), []);
    assert.deepEqual(run.steps[3]!.presses, []);

  });
