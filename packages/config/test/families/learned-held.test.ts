/**
 * **A learned code's held run, built for a Harmony 650, a Harmony One and a Harmony 350**: what `codeOfCapture` takes
 * from a capture for a key held down reaches the record the remote plays, on each family that builds a code held as
 * pulses.
 *
 * **The capture** is the whole capture the bench Harmony 650 on 0.2 kept off the KPN box's own remote's Mute, copied
 * here as numbers so the test needs no lab: a 56291 hertz code, the opening frame of 35 flashes and pauses and three
 * copies of the repeat frame of 33, about 85.7 milliseconds apart, filed as the lab's
 * `reads/20261201T101603Z-h650-learn-run.json`. Its first frame is the capture `learnedcode.test.ts` builds. Its last two
 * frames are alike, so `codeOfCapture` gives it a held run: the last frame and the 85671 microseconds in front of it, a
 * period of 100038 against the 100000 the KPN box's code's definition states.
 *
 * **What is claimed**, on each model's test setup of the references, built without our record, with the KPN's ChannelUp
 * given the capture through the toolkit, the command every one of the three builds carries, where the Harmony 350's
 * build leaves out a command no key of its sends, the KPN's Mute among them. **The Harmony 650's and the Harmony
 * One's are read off a shared document**, `shared/h650-tuned.json` and `shared/one-tuned.json`, which give the
 * capture to the command it was learned for, the KPN's Mute, and are built as a remote is given them; their control,
 * a build of its own, is of the KPN alone:
 *
 * 1. **The record at the capture's carrier names a held block**: one class 1 record of the KPN's group at
 *    `floor(1e9 / 56291)` nanoseconds, its first pointer the first run and its second the held run, no release. Every
 *    family writes a code held as pulses through the one shared writer, `learnedGroups` in `shared/infrared.ts`, which
 *    puts a held block in the record's second pointer, "Once, held and tail" in
 *    `reference/config-format/infrared-records.md`.
 * 2. **Both blocks play what the capture held**, read back off the block's words by this test, words of one kind side by
 *    side one interval: the first block the capture and the pause in front of its last frame, the held block that frame
 *    and that pause.
 * 3. **The takeover reads both back**, `beginTakeover`, which reads the build's bytes on its own and not the builder's
 *    plan, as the code `codeOfCapture` made.
 * 4. **The control**, in the slow tier since it builds the reference a second time: the same capture with its last
 *    frame's first pause moved from one cell to two, so its last two frames are unlike, builds the same record with no
 *    held block, its first block closing on the 50 milliseconds a code with no held run closes on.
 *
 * **What is not claimed**: what a remote sends from the held block while the key is down. The firmware reading is that
 * a record's held block repeats for as long as the key is down, `reference/infrared/sending.md`, and a run on a Harmony
 * 650 and a Harmony 300 heard it so with a learned code, `packages/bench/test/learning/learned-held-runs.test.ts`; on
 * the Harmony 665's 0.5 that player is not read, and the Harmony Touch builds a learned code from its first run alone
 * and ignores a held run.
 *
 * **Which architectures**: the builds of the Harmony 600, 650 and 700's family, the Harmony One's and the Harmony 300
 * and 350's, each run on one model's reference.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';

import '../../src/support/resources.node.ts';
import { beginTakeover, devices, parse, recipe, type Container, type Recipe } from '../../src/node.ts';
import { irBlockWords, irCarrier, irClass, irGroups, irHeaderPointers } from '../../src/internal.ts';
import { LEARNED_CLOSING_PAUSE_US } from '../../src/recipe/learning.ts';
import { pulsesOfRun } from '../../src/recipe/recipe.ts';
import { builtConfiguration } from '../references/built.ts';
import { sharedBuilt, sharedDocument } from '../references/shared.ts';

const REFERENCES = new URL('../references/', import.meta.url);
const BUILT_AT = '2026-12-03T12:00:00';

const OPENING = [
  312, 646, 632, 646, 313, 327, 631, 647, 631, 647, 312, 327, 312, 327, 312, 327, 312, 327,
  312, 327, 312, 327, 312, 327, 312, 327, 632, 327, 312, 646, 313, 327, 312, 327, 631,
];

const REPEATS = [
  [
    312, 646, 632, 646, 312, 327, 632, 646, 632, 646, 312, 327, 312, 327, 313, 327, 312,
    327, 312, 327, 631, 647, 312, 327, 632, 327, 312, 647, 312, 327, 312, 327, 631,
  ],
  [
    312, 646, 632, 646, 312, 327, 631, 647, 631, 646, 312, 327, 312, 327, 312, 327, 312,
    327, 312, 327, 631, 646, 312, 327, 631, 327, 312, 647, 312, 327, 312, 327, 631,
  ],
  [
    312, 646, 631, 647, 312, 326, 632, 646, 632, 646, 312, 327, 312, 327, 312, 327, 311,
    327, 312, 327, 632, 646, 312, 327, 631, 327, 312, 647, 312, 326, 312, 327, 632,
  ],
] as const;

const GAPS = [85691, 85678, 85671] as const;

/** The whole capture as the learn filed it: the opening frame, then each gap and repeat frame in turn. */
const DURATIONS = [
  ...OPENING,
  GAPS[0],
  ...REPEATS[0],
  GAPS[1],
  ...REPEATS[1],
  GAPS[2],
  ...REPEATS[2],
];

const CAPTURE = {
  carrierHz: 56291,
  durations: DURATIONS,
  cutInAFlash: false,
};

/** The record's carrier, `floor(1e9 / 56291)` nanoseconds, which no other record of the references holds. */
const PERIOD_NS = 17764;

/** A block's words as flashes and pauses: bit 15 a flash, the low fifteen bits microseconds, one kind side by side one. */
function playedOf(words: readonly number[]): number[] {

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

/** A run of a code held as pulses as the lamp plays it, two of one kind side by side joined. */
function playedRun(run: readonly number[]): number[] {

  const durations: number[] = [];
  let mark: boolean | undefined;

  for (const pulse of pulsesOfRun(run)) {
    if (pulse.mark === mark) durations[durations.length - 1]! += pulse.us;
    else durations.push(pulse.us);

    mark = pulse.mark;
  }

  return durations;

}

/** A reference with a command of the KPN's given a capture's code through the toolkit. */
function withCapture(
  reference: string,
  command: string,
  durations: readonly number[],
): Recipe {

  const document = recipe.open(JSON.parse(readFileSync(new URL(`${reference}.json`, REFERENCES), 'utf8')));
  const kpn = document.devices.find((one) => one.name === 'KPN')?.id;

  assert.ok(kpn !== undefined);

  const code = recipe.codeOfCapture({
    ...CAPTURE,
    durations,
  });
  const change = recipe.setDeviceCommand(
    document,
    kpn,
    command,
    { code },
  );

  assert.deepEqual(change.effects, []);

  return change.document;

}

/**
 * A reference with the KPN's ChannelUp given a capture's code, built for its remote without our record. The build is
 * made once and kept, `../references/built.ts`.
 */
function builtWith(reference: string, durations: readonly number[]): Container {

  const made = builtConfiguration(withCapture(reference, 'ChannelUp', durations), {
    builtAt: BUILT_AT,
    record: false,
  });

  return parse(made.bytes);

}

/** The test setups whose shared document of tuned commands gives the capture to the KPN's Mute, by the document. */
const SHARED_TUNED = {
  'h650-test': 'h650-tuned',
  'one-test': 'one-tuned',
} as const;

/**
 * A build with the whole capture off a shared document, `shared/h650-tuned.json` or `shared/one-tuned.json`, which
 * gives the capture to the command it was learned for, the KPN's Mute, a command both builds carry, beside the
 * commands of other devices it tunes, none of them taught. So the KPN's Mute is the build's one record at the
 * capture's carrier.
 */
function sharedWithTheCapture(reference: keyof typeof SHARED_TUNED): Container {

  const name = SHARED_TUNED[reference];
  const shared = sharedDocument(name) as Recipe;
  const stated = (document: Recipe) => document.devices.find((one) => one.name === 'KPN')!.commands;

  // What the document states of the KPN is what the toolkit's change states: this capture's code on Mute, alone.
  assert.deepEqual(stated(shared), stated(withCapture(reference, 'Mute', DURATIONS)));

  return parse(sharedBuilt(name).bytes);

}

/**
 * The control of a remote read off a shared document, a build of its own, so of the KPN alone: the claim is about the
 * one record a capture builds to, which a setup of one device and no activity holds as the whole test setup does.
 */
function controlBuiltAlone(reference: keyof typeof SHARED_TUNED, durations: readonly number[]): Container {

  const whole = withCapture(reference, 'ChannelUp', durations);
  const alone = {
    ...whole,
    devices: whole.devices.filter((one) => one.name === 'KPN'),
    activities: [],
  };

  const made = builtConfiguration(alone, {
    builtAt: BUILT_AT,
    record: false,
  });

  return parse(made.bytes);

}

/** The one record at the capture's carrier, with the group it sits in and its three blocks' words. */
function learnedRecord(c: Container) {

  const found = (irGroups(c) ?? []).flatMap((group, g) => group.addresses
    .map((address, r) => ({ g, r, address }))
    .filter((one) => irCarrier(c, one.address)?.periodNs === PERIOD_NS));

  assert.equal(found.length, 1);

  const { g, r, address } = found[0]!;

  return {
    g,
    r,
    class: irClass(c, address),
    blocks: irHeaderPointers(c, address).map((pointer) => (pointer === 0 ? null : irBlockWords(c, pointer) ?? null)),
  };

}

// The Harmony 350 first, which builds its own setup: a process whose first work is a takeover of a build read from
// the cache builds more slowly for as long as it runs, `../references/built.ts`.
for (const reference of ['h350-test', 'h650-test', 'one-test'] as const) {

  test(`${reference}: a learned code whose capture ends in two alike frames builds with a held block that plays the last frame and the pause in front of it`, () => {

    const code = recipe.codeOfCapture(CAPTURE);
    const lastFrame = REPEATS[2];
    const pause = GAPS[2];

    // What the codec makes of the capture, before any build: the held run and a first run closing on its pause.
    assert.deepEqual(code.held, [...lastFrame, pause]);
    assert.deepEqual(code.learned, [...DURATIONS, pause]);
    assert.equal(code.held.reduce((sum, us) => sum + us, 0), 100038);

    const c = reference === 'h350-test' ? builtWith(reference, DURATIONS) : sharedWithTheCapture(reference);
    const record = learnedRecord(c);

    assert.equal(devices(c).find((one) => one.group === record.g)?.name, 'KPN');
    assert.equal(record.class, 1);
    assert.equal(record.blocks.length, 3);
    assert.equal(record.blocks[2], null);
    assert.deepEqual(playedOf(record.blocks[0]!), [...DURATIONS, pause]);
    assert.deepEqual(playedOf(record.blocks[1]!), [...lastFrame, pause]);

    // The takeover reads the record back on its own, both runs.
    const kpn = beginTakeover(c).devices.find((one) => one.name === 'KPN')!;
    const kept = kpn.stored[record.r]!.kept!;

    assert.deepEqual(playedRun(kept.learned), [...DURATIONS, pause]);
    assert.deepEqual(playedRun(kept.held ?? []), [...lastFrame, pause]);

  });

  test(`${reference}: the control, the same capture with its last frame unlike the one before, builds with no held block`, slow(), () => {

    // The last frame's first pause, one cell, made two: no longer the frame before it.
    const changed = [...DURATIONS];
    const at = changed.length - 32;

    changed[at] = (changed[at] as number) * 2;

    const record = learnedRecord(reference === 'h350-test' ? builtWith(reference, changed) : controlBuiltAlone(reference, changed));

    assert.equal(record.class, 1);
    assert.deepEqual(record.blocks.slice(1), [null, null]);
    assert.deepEqual(playedOf(record.blocks[0]!), [...changed, LEARNED_CLOSING_PAUSE_US]);

  });

}
