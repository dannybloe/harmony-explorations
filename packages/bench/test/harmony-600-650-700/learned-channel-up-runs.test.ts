/**
 * A code a Harmony 650 learned, built into a device and sent by the unit, R55: the KPN box's Channel Up, learned off the
 * box's own remote, given to the KPN's ChannelUp and to device mode's Channel Up key, synced to the bench unit through
 * its adoption record and run on the infrared monitor with the 650 pointed at the KPN box.
 *
 * **What was run.** The learn, as a learn step of the bench test "Harmony 650, learning the KPN's Channel Up": two
 * presses that agree, the first kept, a 56291 hertz code of four frames, `learn-runs.test.ts`. The lab's
 * `work/learned-650/h650-learned-channel-up.json` is the document the unit held before, `h650-learned.json`, with two
 * changes made through the toolkit: the KPN's ChannelUp given `codeOfCapture` of that learn's kept capture, and device
 * mode's Channel Up, which the document before gave nothing, put back to its default, the KPN's ChannelUp. Each build is
 * kept beside its document as `.built.bin`, the one the sync wrote; `h650-learned-channel-up.preview.bin` is the same
 * document built before the sync, on the bench's list, so the monitor named the build's codes during the run. The bench
 * test `irtests/done/650-learned-channel-up.json`, "Harmony 650, the KPN's Channel Up learned off its own remote": Devices,
 * KPN, Channel Up three times, then Channel Down.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document holds the learn's code**: its KPN ChannelUp is `codeOfCapture` of the learn run's kept capture, and
 *    nothing else of the document differs from the one before but device mode's Channel Up key.
 * 2. **The build holds one record the build before did not**, and it plays the capture word for word. Every infrared
 *    record of both builds the sync wrote is compared by what it holds, its class, carrier, count of pointer groups and
 *    the words of every block, and exactly one of 359 differs, the KPN group's code 14, where the definition's ChannelUp
 *    was a 38 kHz code. It is class 1, its carrier `floor(1e9 / 56291)` nanoseconds, one pointer group of a first block
 *    alone, and that block's words read back here as flashes and pauses are the capture's durations and the closing pause
 *    `codeOfCapture` adds. The preview the monitor named from holds the same records as the build the unit holds.
 * 3. **Device mode's Channel Up sends it.** Walked by the takeover's model of the remote, `takeovermodel.ts`, which reads
 *    the configuration's own key maps: Devices, KPN, Channel Up sends the KPN group's code 14 in this build, and nothing
 *    in the build before.
 * 4. **The run heard three presses of four frames.** The monitor's log, a second file written by another path than the
 *    run, holds 12 frames inside the Channel Up step, in three runs of four, about 86 ms apart within a run and over a
 *    quarter of a second between two. Of the three first frames one is the KPN group's code 14 of the build, matched from
 *    its pulses against the build alone, with the capture's 35 flashes and pauses; the other two reached the Flirc with a
 *    different count and are named by nothing. That one first frame in three is named whole is what the test notes
 *    record and leave open: whether the 650 plays its 56 kHz light so or the Flirc hears it so is not known.
 * 5. **Channel Down** sent the KPN definition's ChannelDown, a 38 kHz code, named so by the document's own definitions.
 *
 * **The control**: the build the unit held before names none of the step's 12 frames as its KPN code 14, which there is
 * the definition's ChannelUp, and its device mode Channel Up sends nothing.
 *
 * **That the KPN box obeyed** is the report of the person at the bench, recorded in the test notes,
 * `docs/test-notes/harmony-650.md`, "A learned code the box obeys: the KPN's Channel Up as the 650 learned it": the box
 * went up a channel, and did nothing at Channel Down. No file here holds what the box did, so this file does not claim
 * it; it holds what the box was sent. Before the write the key sent nothing, so the channel change is the learned code's.
 *
 * **What would have falsified it**: a second record differing between the builds, or the learned one not playing the
 * capture; device mode's Channel Up sending another code or nothing; no first frame of the step named as the learned
 * code, or frames heard outside the three presses.
 *
 * **What this does not show**: how many of the three presses the box took; why the Flirc hears the 650's frames broken;
 * a learned code on a screen button or as an input's step, which the codec's tests build and no run has sent; any model
 * but the 650. **Which architectures**: the Harmony 650 on application 0.4, one unit, one run.
 *
 * **Sources checked first**: the unit's test notes; `learned-mute-predicted.test.ts`, the earlier learned code's
 * prediction; the codec's test of a learned code's build,
 * `packages/config/test/families/harmony-600-650-700/learnedcode.test.ts`, whose reading of a block this repeats on the
 * builds the sync wrote; `reference/infrared/sending.md` for how the 650 plays a class 1 record. Logitech's client was
 * not consulted: the question is what a configuration of ours does on a remote.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

import { devices, parse, recipe, type Container } from '@freeharmony-sdk/config/node';
import {
  irBlockWords,
  irCarrier,
  irClass,
  irGroupCount,
  irGroups,
  irHeaderPointers,
} from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';
import type { LearnCapture } from '@freeharmony-sdk/usb/write';

import { CodeBook } from '../../src/irmonitor.ts';
import type { Step } from '../takeover/takeoverbench.ts';
import {
  builtOf,
  documentOf,
  loggedFrames,
  runOf,
  text,
  walkedCodes,
  type LoggedFrame,
} from './runs650.ts';
import { documentCodes, namesOf } from '../irmonitor/documentcodes.ts';

const DOCUMENT = 'h650_learned_channel_up_document';
const BEFORE = 'h650_learned_document';
const LEARN = 'h650_learn_kpn_channel_up_run';
const RUN = 'h650_learned_channel_up_run';
const LOG = 'h650_learned_channel_up_monitor_log';

/** The build before the sync, which the bench's list holds and the run's expectation names. */
const PREVIEW = 'work/learned-650/h650-learned-channel-up.preview.bin';

/** The KPN's group in these builds and the place of its ChannelUp, as the build stores them. */
const KPN_GROUP = 3;
const CHANNEL_UP = 14;

/** The closing pause `codeOfCapture` puts after the last flash, in microseconds. */
const CLOSING_PAUSE_US = 50_000;

/** A pause longer than this, in microseconds, is taken as the start of another press: a quarter of a second. */
const BETWEEN_PRESSES_US = 250_000;

/** The steps of the bench test after the preamble, as the walk reads them. */
const STEPS: readonly Step[] = [
  {
    keys: ['Devices', 'KPN'],
    presses: [],
  },
  {
    keys: ['Channel Up'],
    presses: [{
      device: 'KPN',
      key: 'ChannelUp',
    }],
  },
];

/** The part of a document read here: each device's id, name, commands and keys, and the rest as data. */
interface Document {
  readonly devices: {
    readonly id: string;
    readonly name: string;
    commands?: Record<string, { readonly code?: unknown }>;
    keys?: unknown;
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

    return {
      class: irClass(c, address),
      periodNs: carrier?.periodNs,
      onNs: carrier?.onNs,
      groups: irGroupCount(c, address),
      blocks: irHeaderPointers(c, address).map((pointer) => (pointer === 0 ? null : irBlockWords(c, pointer) ?? null)),
    };

  }));
}

/**
 * A block's words read back as flashes and pauses: bit 15 says a word is a flash, the low fifteen bits are
 * microseconds, and words of one kind side by side are one interval, as a time longer than a word is spelt over
 * several. The closing zero word ends it.
 */
function intervalsOf(words: readonly number[]): number[] {

  const durations: number[] = [];
  let flash: boolean | undefined;

  for (const word of words) {
    if (word === 0) break;

    const isFlash = (word & 0x8000) !== 0;

    if (isFlash === flash) durations[durations.length - 1]! += word & 0x7fff;
    else durations.push(word & 0x7fff);

    flash = isFlash;
  }

  return durations;

}

/** A file of the lab by its path, failing rather than skipping once the lab is there. */
function labFile(path: string): Uint8Array {

  const full = `${lab.LAB ?? ''}/${path}`;
  assert.ok(existsSync(full), `${path} is in the lab`);

  return new Uint8Array(readFileSync(full));

}

/** The learn's kept capture, as its run filed it. */
const keptCapture = (): LearnCapture => (JSON.parse(text(LEARN)) as { capture: LearnCapture }).capture;

/** The frames of the monitor's log inside a step of the run, by the host's clock, in the order heard. */
function framesOfStep(at: number): LoggedFrame[] {

  const run = runOf(RUN);
  const started = Date.parse(run.startedAt);
  const step = run.steps[at]!;

  return loggedFrames(LOG).filter((one) => {

    const moment = Date.parse(one.at);

    return moment >= started + step.startedMs && moment < started + step.endedMs!;

  });

}

/** Frames split into presses where the silence before a frame is longer than `BETWEEN_PRESSES_US`. */
function pressesOf(frames: readonly LoggedFrame[]): LoggedFrame[][] {

  const presses: LoggedFrame[][] = [];

  for (const frame of frames) {
    if (presses.length === 0 || (frame.gapUs ?? Infinity) > BETWEEN_PRESSES_US) presses.push([frame]);
    else presses[presses.length - 1]!.push(frame);
  }

  return presses;

}

/** The codes of a build a frame matches, `group.code`: those it is the opening frame of, or with `any` its repeats too. */
function codesOf(
  built: Uint8Array,
  frame: LoggedFrame,
  any = false,
): string[] {

  const book = new CodeBook((name) => (name === 'built' ? built : undefined), ['built']);
  const codes = book
    .match(frame.pulses)
    .filter((one) => any || one.opening)
    .map((one) => `${one.group}.${one.code}`);

  return [...new Set(codes)];

}

test('the document gives the KPN\'s ChannelUp the learn\'s kept capture and device mode\'s Channel Up its default, and differs from the one before in nothing else',
  lab.skipUnless(DOCUMENT, BEFORE, LEARN), () => {

    const before = documentOf(BEFORE) as unknown as Document;
    const after = documentOf(DOCUMENT) as unknown as Document;
    const kpnAt = after.devices.findIndex((one) => one.name === 'KPN');
    const kpn = after.devices[kpnAt]!;

    // The command holds the code `codeOfCapture` makes of the learn's kept capture, and held none before.
    assert.deepEqual(kpn.commands?.['ChannelUp']?.code, recipe.codeOfCapture(keptCapture()));
    assert.equal(before.devices[kpnAt]!.commands?.['ChannelUp'], undefined);

    // Device mode's Channel Up was given nothing in the document before, and states nothing now, so takes its default.
    assert.deepEqual(before.devices[kpnAt]!.keys, [{
      key: 'ChannelUp',
      action: { nothing: true },
    }]);
    assert.equal(kpn.keys, undefined);

    const place = {
      owner: { device: kpn.id },
      key: 'ChannelUp',
    };
    const press = (document: Document) => recipe.key(recipe.open(document), place)?.presses[0];

    assert.deepEqual(press(before)?.action, { nothing: true });
    assert.equal(press(after)?.isDefault, true);

    // With those two taken out of both, the documents are the same.
    const without = (document: Document): Document => {

      const copy = structuredClone(document);
      const device = copy.devices[kpnAt]!;

      delete device.keys;
      delete device.commands?.['ChannelUp'];

      return copy;

    };

    assert.deepEqual(without(after), without(before));

  });

test('the build the unit holds has one infrared record the build before did not, the KPN\'s code 14, playing the capture word for word',
  lab.skipUnless(DOCUMENT, BEFORE, LEARN), () => {

    const c = parse(builtOf(DOCUMENT));
    const now = heldRecords(c);
    const was = heldRecords(parse(builtOf(BEFORE)));

    // Every group keeps its count of records, and one record of them all differs.
    assert.deepEqual(now.map((group) => group.length), was.map((group) => group.length));
    assert.equal(now.flat().length, 359);

    const differing = now.flatMap((group, g) => group
      .map((record, r) => [g, r, record] as const)
      .filter(([, r, record]) => !isDeepStrictEqual(record, was[g]![r]))
      .map(([at, r]) => `${at}.${r}`));

    assert.deepEqual(differing, [`${KPN_GROUP}.${CHANNEL_UP}`]);
    assert.equal(devices(c).find((one) => one.group === KPN_GROUP)?.name, 'KPN');

    // Class 1, the capture's carrier, one pointer group with the first block alone.
    const capture = keptCapture();
    const record = now[KPN_GROUP]![CHANNEL_UP]!;

    assert.equal(record.class, 1);
    assert.equal(record.periodNs, Math.floor(1e9 / capture.carrierHz));
    assert.equal(record.groups, 1);
    assert.deepEqual(record.blocks.slice(1), [null, null]);
    assert.deepEqual(intervalsOf(record.blocks[0]!), [...capture.durations, CLOSING_PAUSE_US]);

    // Where the definition's ChannelUp was: a 38 kHz code with a held block.
    assert.equal(was[KPN_GROUP]![CHANNEL_UP]!.periodNs, 26315);
    assert.ok(Array.isArray(was[KPN_GROUP]![CHANNEL_UP]!.blocks[1]));

    // The preview the monitor named from holds the same records as the build the unit holds.
    assert.deepEqual(heldRecords(parse(labFile(PREVIEW))), now);

  });

test('device mode\'s Channel Up sends the KPN\'s code 14 in the build the unit holds, and nothing in the build before',
  lab.skipUnless(DOCUMENT, BEFORE), () => {

    const now = walkedCodes(parse(builtOf(DOCUMENT)), STEPS);
    const was = walkedCodes(parse(builtOf(BEFORE)), STEPS);

    assert.deepEqual(now.map((step) => step.sent), [[], [`${KPN_GROUP}.${CHANNEL_UP}`]]);
    assert.deepEqual(was.map((step) => step.sent), [[], []]);

  });

test('the Channel Up step heard three presses of four frames, the first frame of one of them the learned code of the build',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      'Off the cable, point at the KPN box',
      'Devices → KPN → Channel Up → Channel Up → Channel Up',
      'Channel Down',
    ]);
    assert.deepEqual(framesOfStep(0), []);

    const frames = framesOfStep(1);
    const presses = pressesOf(frames);

    assert.equal(frames.length, 12);
    assert.deepEqual(presses.map((press) => press.length), [4, 4, 4]);

    // Inside a press the frames are about 86 ms apart, as the original remote sent them.
    const within = presses.flatMap((press) => press.slice(1).map((frame) => frame.gapUs));

    assert.deepEqual([...new Set(within)].sort(), [85000, 86000]);

    // The first frame of each press against the build alone: one is the learned code, the other two are nothing.
    const built = builtOf(DOCUMENT);
    const firsts = presses.map((press) => press[0]!);

    assert.deepEqual(firsts.map((frame) => codesOf(built, frame)), [[`${KPN_GROUP}.${CHANNEL_UP}`], [], []]);
    assert.deepEqual(firsts.map((frame) => frame.pulses.length), [35, 33, 35]);

    // The run's own expectation is the same code of the preview, which holds the same records.
    assert.deepEqual(run.steps[1]!.expect, [{
      device: 'KPN',
      code: CHANNEL_UP,
      config: PREVIEW,
      times: 3,
    }]);

  });

test('Channel Down sent the KPN definition\'s ChannelDown, named so by the document',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const run = runOf(RUN);
    const codes = documentCodes(documentOf(DOCUMENT));
    const named = run.steps[2]!.presses.map((press) => namesOf(codes, press.frame.pulses).join(' or '));

    assert.deepEqual(named, ['KPN ChannelDown or KPN DirectionDown']);

  });

test('the control: the build before names none of the step\'s frames as its KPN code 14, opening or repeat',
  lab.skipUnless(BEFORE, RUN, LOG), () => {

    const before = builtOf(BEFORE);
    const frames = framesOfStep(1);

    assert.equal(frames.length, 12);
    assert.deepEqual(frames.filter((frame) => codesOf(before, frame, true).includes(`${KPN_GROUP}.${CHANNEL_UP}`)), []);

  });
