/**
 * A code a Harmony 300 learned, built into a device and sent by the unit, R55: the KPN box's Channel Up, learned off the
 * box's own remote, given to the KPN's ChannelUp, synced to the bench unit through its adoption record and run on the
 * infrared monitor with the 300 pointed at the receiver. No KPN box was at the bench.
 *
 * **What was run.** The learn, the 300's first, a learn step of the bench test "Harmony 300 learning the KPN's Channel
 * Up": two presses that agree, the second kept, a 56291 hertz code of four frames, a first frame of 35 flashes and
 * pauses and three repeats of 33, 137 durations in all. The lab's `work/learned-300/h300-learned-channel-up.json` is
 * the document the unit held before, `work/held-input-300/h300-held-input.json`, with one change made through the
 * toolkit, `recipe.setDeviceCommand`: the KPN's ChannelUp given `recipe.codeOfCapture` of that learn's kept capture.
 * Device mode's map was not touched, since the KPN's Channel Up key falls to its ChannelUp by default. Each build the
 * sync wrote is kept beside its document as `.built.bin`, and the sync's journals beside that. The bench test
 * `irtests/done/300-learned-channel-up.json`, "Harmony 300, the KPN's Channel Up learned off its own remote": VCR/Aux,
 * the device key that selects the KPN, then Channel Up three times, then Channel Down.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document holds the learn's code**: its KPN ChannelUp is `codeOfCapture` of the learn run's kept capture,
 *    the KPN stated no command of its own before, and nothing else of the document differs from the one before.
 * 2. **The document built again here is the file the sync wrote**, byte for byte, 149711 bytes, at the moment its
 *    committed journal states, so the family's builder is what made the bytes read below.
 * 3. **The build holds one record the build before did not**, and it plays the capture word for word. Every infrared
 *    record of both builds is compared by what it holds, its class, carrier, count of pointer groups and the words of
 *    every block, and exactly one of 335 differs: the KPN's group, 3, at place 13, where the definition's ChannelUp
 *    sits in both builds and was a 38 kHz code with a held block. The family fills a device's commands into one of its
 *    eight fixed infrared groups, `fillIrGroup` in `packages/config/src/shared/infrared.ts`, and a code held as pulses
 *    takes the same record shape as on the Harmony 650: class 1, the one class whose player reads duration words, its
 *    carrier `floor(1e9 / 56291)` nanoseconds, one pointer group of a first block alone, and that block's words read
 *    back here as flashes and pauses, through the codec's own reader of a block, are the capture's durations and the
 *    closing pause `codeOfCapture` adds.
 * 4. **Device mode's Channel Up sends that record.** Walked by the family's model of the remote, `filemodel.ts`, which
 *    reads the configuration's own key maps, with the scan codes `reference/remotes/harmony-300/keys.md` gives the
 *    European printing: VCR/Aux sends nothing, each Channel Up the KPN's code 13 and Channel Down its code 11. The walk
 *    is the same in the build before, so it is the record behind the key that changed and not the key map.
 * 5. **The run heard four presses of four frames.** The monitor's log, a second file written by another path than the
 *    run, holds 16 frames inside the Channel Up step, in four runs of four about 86 ms apart, between 0.63 and 0.76 of a
 *    second between two. Fifteen are the learned code's frames at their places: matched from their pulses against the
 *    build alone, the four first frames as the record's opening frame and eleven repeats as its frames; and each the
 *    same frame, by the monitor's own tolerance, as the frame at the same place of a press of the KPN box's own remote,
 *    heard by the same receiver in the Harmony 650's learn test of that key. The sixteenth, the fourth frame of the
 *    second press, came 86 ms after the third as a repeat would, and reached the receiver with 35 durations: its first
 *    30 are the original remote's repeat, and the repeat's last three came out as five. The run's record counts it as a
 *    press of its own, which is why the run lists five presses where the log holds four.
 * 6. **Channel Down** sent the KPN definition's ChannelDown, named so by the document's own definitions.
 *
 * **The control**: the build the unit held before names none of the step's 16 frames as any code, opening or repeat,
 * while its walk sends the same place: before the write that key sent a 38 kHz code of another shape, so the 56 kHz
 * frames are the learned code's.
 *
 * **What would have falsified it**: a second record differing between the builds, or the learned one not playing the
 * capture; Channel Up sending another place; a frame of the step that neither the build names nor the original remote
 * sent at its place, past the one heard broken.
 *
 * **What this does not show**: whether the KPN box takes the code from the 300, since no box was at the bench; why four
 * presses were heard where the bench test asked for three, which nothing in the file explains, VCR/Aux sending nothing;
 * a learned code as an input's step, which no test builds for a 300; the Harmony 350, which runs the same
 * configuration. **Which architectures**: the European Harmony 300 on firmware 1.4.0, one unit, one run.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-300.md`, "A learned code sent by the 300";
 * the Harmony 650's run of the same key, `harmony-600-650-700/learned-channel-up-runs.test.ts`, whose helpers for a
 * run, a build and the monitor's log this uses; `heldinput300.test.ts` for rebuilding a document at its journal's
 * moment; `reference/config-format/infrared-records.md` for a class 1 record. Logitech's client was not consulted: the
 * question is what a configuration of ours does on a remote.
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

const DOCUMENT = 'h300_learned_channel_up_document';
const BEFORE = 'h300_held_input_document';
const LEARN = 'h300_learn_kpn_channel_up_run';
const RUN = 'h300_learned_channel_up_run';
const LOG = 'h300_learned_channel_up_monitor_log';

/** The KPN box's own remote, heard by the same receiver in the Harmony 650's learn test of the same key. */
const ORIGINAL_RUN = 'kpn_channel_up_original_run';
const ORIGINAL_LOG = 'kpn_channel_up_original_monitor_log';

/** The KPN's group in these builds and the place of its ChannelUp and ChannelDown, as the builds store them. */
const KPN_GROUP = 3;
const CHANNEL_UP = 13;
const CHANNEL_DOWN = 11;

/** The closing pause `codeOfCapture` puts after the last flash, in microseconds. */
const CLOSING_PAUSE_US = 50_000;

/** The keys the run presses, by the scan codes `reference/remotes/harmony-300/keys.md` gives the European printing. */
const SCANS: Readonly<Record<string, number>> = {
  VcrAux: 4,
  ChannelUp: 55,
  ChannelDown: 41,
};
const scanOf = (key: Key): number => (typeof key === 'number' ? key : SCANS[key]!);

/** The two steps after the preamble: VCR/Aux's short press, which selects the KPN, Channel Up three times, Channel Down. */
const ACTIONS: readonly Action[] = [
  { short: 'VcrAux' },
  { press: 'ChannelUp' },
  { press: 'ChannelUp' },
  { press: 'ChannelUp' },
  { press: 'ChannelDown' },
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

/** The learn's kept capture, as its run filed it. */
const keptCapture = (): LearnCapture => (JSON.parse(text(LEARN)) as { capture: LearnCapture }).capture;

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

/** The walk of a build from its start up, each action's sends as `group.code`. */
function walked(c: Container): string[][] {

  const remote = new Remote(c, scanOf);
  const code = (one: Send): string => `${one.group}.${one.code}`;

  assert.deepEqual(remote.start(), [], 'the start up sends nothing');

  return ACTIONS.map((action) => remote.act(action).map(code));

}

/** The frames of the monitor's log inside the Channel Up step, split into presses by the silence between them. */
const heardPresses = (): LoggedFrame[][] => pressesOf(framesOfStep(loggedFrames(LOG), runOf(RUN), 1));

/** The KPN box's own remote's presses of Channel Up, out of the log of the learn test's one step. */
const originalPresses = (): LoggedFrame[][] => pressesOf(framesOfStep(loggedFrames(ORIGINAL_LOG), runOf(ORIGINAL_RUN), 0));

/** Each frame's count of durations, press by press. */
const counts = (presses: readonly LoggedFrame[][]): number[][] => presses
  .map((press) => press.map((frame) => frame.pulses.length));

const LEARNED = `${KPN_GROUP}.${CHANNEL_UP}`;

test('the document gives the KPN\'s ChannelUp the learn\'s kept capture, and differs from the one before in nothing else',
  lab.skipUnless(DOCUMENT, BEFORE, LEARN), () => {

    const before = documentOf(BEFORE) as unknown as Document;
    const after = documentOf(DOCUMENT) as unknown as Document;
    const kpnAt = after.devices.findIndex((one) => one.name === 'KPN');

    // The command holds the code `codeOfCapture` makes of the learn's kept capture; the KPN stated no command before.
    assert.deepEqual(after.devices[kpnAt]!.commands, { ChannelUp: { code: recipe.codeOfCapture(keptCapture()) } });
    assert.equal(before.devices[kpnAt]!.name, 'KPN');
    assert.equal(before.devices[kpnAt]!.commands, undefined);

    // With the command taken out, the two documents are the same.
    const without = structuredClone(after);
    delete without.devices[kpnAt]!.commands;

    assert.deepEqual(without, before);

  });

test('the document built again is the file the sync wrote, byte for byte, at the moment its journal states',
  lab.skipUnless(DOCUMENT), () => {

    const stamp = /stamped (\S+)/.exec(journal())?.[1];
    assert.equal(stamp, '2026-12-03T14:08:01');

    const built = buildFromRecipe(JSON.parse(text(DOCUMENT)), { builtAt: stamp });
    assert.equal(built.kind, 'configuration');

    const bytes = (built as { bytes: Uint8Array }).bytes;
    const written = builtOf(DOCUMENT);

    assert.deepEqual([bytes.length, Buffer.from(bytes).equals(Buffer.from(written))], [149711, true]);

  });

test('the build the unit holds has one infrared record the build before did not, the KPN\'s place 13, playing the capture word for word',
  lab.skipUnless(DOCUMENT, BEFORE, LEARN), () => {

    const c = parse(builtOf(DOCUMENT));
    const now = heldRecords(c);
    const was = heldRecords(parse(builtOf(BEFORE)));

    // The family's eight groups keep their counts of records, and one record of them all differs.
    assert.deepEqual(now.map((group) => group.length), [51, 51, 47, 45, 63, 47, 5, 26]);
    assert.deepEqual(was.map((group) => group.length), now.map((group) => group.length));
    assert.equal(now.flat().length, 335);

    const differing = now.flatMap((group, g) => group
      .map((record, r) => [g, r, record] as const)
      .filter(([, r, record]) => !isDeepStrictEqual(record, was[g]![r]))
      .map(([at, r]) => `${at}.${r}`));

    assert.deepEqual(differing, [LEARNED]);
    assert.equal(devices(c).find((one) => one.group === KPN_GROUP)?.name, 'KPN');

    // Class 1, the capture's carrier, one pointer group with the first block alone.
    const capture = keptCapture();
    const record = now[KPN_GROUP]![CHANNEL_UP]!;

    assert.equal(capture.carrierHz, 56291);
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

test('in device mode VCR/Aux sends nothing, Channel Up the KPN\'s place 13 and Channel Down its place 11, in the build the unit holds as in the build before',
  lab.skipUnless(DOCUMENT, BEFORE), () => {

    const expected = [
      [],
      [LEARNED],
      [LEARNED],
      [LEARNED],
      [`${KPN_GROUP}.${CHANNEL_DOWN}`],
    ];

    assert.deepEqual(walked(parse(builtOf(DOCUMENT))), expected);
    assert.deepEqual(walked(parse(builtOf(BEFORE))), expected);

  });

test('the Channel Up step heard four presses of four frames, fifteen the learned code\'s frames at their places and one repeat heard broken',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      'Off the cable, point at the KPN box',
      'VCR/Aux (bottom right device key) → Channel Up → Channel Up → Channel Up',
      'Channel Down',
    ]);
    assert.deepEqual(framesOfStep(loggedFrames(LOG), run, 0), []);

    // Four presses of four frames; the fourth frame of the second press reached the receiver with 35 durations.
    const presses = heardPresses();

    assert.deepEqual(counts(presses), [
      [35, 33, 33, 33],
      [35, 33, 33, 35],
      [35, 33, 33, 33],
      [35, 33, 33, 33],
    ]);

    // Inside a press the frames are about 86 ms apart, as the capture's pauses are; between presses well over that.
    const within = presses.flatMap((press) => press.slice(1).map((frame) => frame.gapUs));
    const between = presses.slice(1).map((press) => press[0]!.gapUs);

    assert.deepEqual([...new Set(within)].sort(), [85000, 86000]);
    assert.deepEqual(between, [720000, 755000, 630000]);

    // Against the build alone: each first frame the learned record's opening frame, each repeat one of its frames.
    const built = builtOf(DOCUMENT);

    assert.deepEqual(presses.map((press) => codesOfFrame(built, press[0]!)), [[LEARNED], [LEARNED], [LEARNED], [LEARNED]]);
    assert.deepEqual(presses.map((press) => press.slice(1).map((frame) => codesOfFrame(built, frame, true))), [
      [[LEARNED], [LEARNED], [LEARNED]],
      [[LEARNED], [LEARNED], []],
      [[LEARNED], [LEARNED], [LEARNED]],
      [[LEARNED], [LEARNED], [LEARNED]],
    ]);

    // The run's own record took the broken repeat for a press of its own: five presses where the log holds four.
    assert.deepEqual(run.steps[1]!.presses.map((press) => press.frame.pulses.length), [35, 35, 35, 35, 35]);
    assert.deepEqual(run.steps[1]!.presses.map((press) => press.repeats), [3, 2, 0, 3, 3]);

  });

test('the step\'s frames are the KPN box\'s own remote\'s at their places, fifteen of sixteen, and every frame of the original met by the 300 but one place of one press',
  lab.skipUnless(DOCUMENT, RUN, LOG, ORIGINAL_RUN, ORIGINAL_LOG), () => {

    // The original remote: two presses of four frames, an opening frame and three repeats, each named by the learned
    // build as its record, so the build plays what the box's own remote sends.
    const original = originalPresses();
    const built = builtOf(DOCUMENT);

    assert.deepEqual(counts(original), [[35, 33, 33, 33], [35, 33, 33, 33]]);
    assert.deepEqual(original.map((press) => codesOfFrame(built, press[0]!)), [[LEARNED], [LEARNED]]);
    assert.ok(original.flat().every((frame) => codesOfFrame(built, frame, true).includes(LEARNED)));

    // Each heard frame held against the frame at the same place of each of the original's presses, by the receiver's
    // tolerance: the same frame of both presses, or of neither.
    const heard = heardPresses();
    const same = heard.map((press) => press.map((frame, at) => original
      .filter((one) => sameFrame(one[at]!.pulses, frame.pulses))
      .length));

    assert.deepEqual(same, [
      [2, 2, 2, 2],
      [2, 2, 2, 0],
      [2, 2, 2, 2],
      [2, 2, 2, 2],
    ]);

    // The other way: each frame of the original, by place, met in how many of the four heard presses.
    const met = original.map((press) => press.map((frame, at) => heard
      .filter((one) => sameFrame(frame.pulses, one[at]!.pulses))
      .length));

    assert.deepEqual(met, [[4, 4, 4, 3], [4, 4, 4, 3]]);

    // The broken one is a repeat: its first 30 durations are the original's repeat at that place, its tail is not.
    const broken = heard[1]![3]!.pulses;
    const repeat = original[0]![3]!.pulses;
    const agreeing = broken.findIndex((one, at) => {

      const stored = repeat[at];

      return stored === undefined || stored.mark !== one.mark || !withinTolerance(stored.us, one.us);

    });

    assert.deepEqual([broken.length, repeat.length, agreeing], [35, 33, 30]);

  });

test('Channel Down sent the KPN definition\'s ChannelDown, named so by the document',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const run = runOf(RUN);
    const codes = documentCodes(documentOf(DOCUMENT));
    const named = run.steps[2]!.presses.map((press) => namesOf(codes, press.frame.pulses).join(' or '));

    assert.deepEqual(named, ['KPN ChannelDown or KPN DirectionDown']);
    assert.deepEqual(run.steps[2]!.verdicts.map((one) => one.ok), [true]);

  });

test('the control: the build before names none of the step\'s frames as any code, opening or repeat',
  lab.skipUnless(BEFORE, RUN, LOG), () => {

    const before = builtOf(BEFORE);
    const frames = heardPresses().flat();

    assert.equal(frames.length, 16);
    assert.deepEqual(frames.filter((frame) => codesOfFrame(before, frame, true).length > 0), []);

  });
