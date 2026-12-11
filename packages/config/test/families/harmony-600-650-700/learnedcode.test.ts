/**
 * **A code a learn kept, given to a device's command and built for a Harmony 650**, so a taught command works on a
 * button, a device can be made of taught commands and a usual name lands on its usual button: the path an
 * application takes from a learn of two agreeing presses to the record the remote plays, and what the build makes of
 * it.
 *
 * **The path, all of it functions that exist**: the learn's result carries the code it kept as a capture,
 * `AgreedLearnOutcome.capture` in `@freeharmony-sdk/usb/write`, the same object a learn run's file keeps as `capture`;
 * the codec's `recipe.codeOfCapture` makes it a command's code, and `recipe.setDeviceCommand` gives it to the command,
 * over the definition's code. Nothing between them converts or copies a field: a capture carries more than
 * `LearnedCapture` asks for, its measured period, its edges and the silence after it, and the toolkit takes the
 * object as the learn handed it over.
 *
 * **The capture** is the first frame of the code the bench Harmony 650 on 0.2 kept off the KPN box's own remote's
 * Mute, copied here as numbers: a 56291 hertz code of 35 flashes and pauses, of a family no reader of the codec names,
 * filed as the lab's `reads/20261201T101603Z-h650-learn-run.json`, whose capture holds this frame and three more.
 * Two learns of it agreed.
 *
 * **What is claimed**, on the Harmony 650 test setup of the references, `h650-test`, with the KPN's Mute given the
 * capture, built without our record, which carries the document and so differs between any two documents:
 *
 * 1. **The KPN's group holds the capture as one class 1 record**: class 1, the one class whose player reads duration
 *    words; the carrier as `floor(1e9 / 56291)` nanoseconds, 17764, and the on time half of it; one pointer group with
 *    the first block alone, since a capture of one frame shows nothing that repeats and no release. It is the one record
 *    of the build at that carrier, so nothing else took the code.
 * 2. **The block plays the capture word for word.** Its words read back into flashes and pauses, each run of words of
 *    one kind one interval, are the capture's durations and the closing pause `codeOfCapture` adds, nothing joined
 *    and nothing rounded. Read off the block's words by this test, not by the builder's own writer, so the two ends are
 *    the capture and the bytes.
 * 3. **One record changes and no other**, in the slow tier since it builds the reference a second time, as it is:
 *    every infrared record of every device group is compared by what it holds, its class, its carrier, its count of
 *    pointer groups and the words of every block it names, and exactly one differs, at the same group and place in
 *    both, the record of 1, where the definition's Mute was a 38 kHz code with a held block.
 *
 * **A screen entry and an input's step**, the other two places a taught command works, on the same reference with the
 * KPN's Teletext and the Denon's InputCbl/Sat each given the same capture: Teletext is an entry of TV kijken's screen,
 * of Plasma kijken's and of the KPN's own, and InputCbl/Sat is the code that puts the Denon on CBL/SAT, its input 0,
 * which TV kijken's start puts it on. Read back by the takeover, `beginTakeover`, which reads the build's bytes on its
 * own and not the builder's plan:
 *
 * 4. **Each command builds as a class 1 record playing the capture word for word**, the build's only two records at the
 *    capture's carrier, one in the KPN's group and one in the Denon's; and the takeover reads each back as the code
 *    `codeOfCapture` made, its learned run and carrier, a record no reader gives a number.
 * 5. **The screen entries and the input reach those records**: every Teletext entry of the three screens runs one step,
 *    the KPN's record at that place; the Denon's input 0 is put on by that one record of the Denon's; and TV kijken's
 *    start puts the Denon on input 0.
 * 6. **The control**, in the slow tier since it builds the reference again: the reference's build reaches the same
 *    places from the same entries and the same input, and holds there the definitions' 38 kHz codes, Teletext's
 *    `20FFE21D` and CBL/SAT's `2A4C028CB43A`; so the entries and the input are not reaching those places by accident.
 *
 * **Nothing the remote does differs between the three ways a record is reached**, read in the Harmony 650's 0.2 build,
 * `reference/architectures/harmony-600-650-700/firmware.md`, "the infrared records' one reader": a screen entry is an
 * instruction of a page's list and an input's step a state transition's instruction, each pushed into the action queue
 * as a key's is, and the infrared records are read by one routine, after the infrared queue's picker, whatever
 * instruction queued the code. So a learned code a key sends plays on the remote as the same code a screen entry or an
 * input's step sends, which is what lets a run of the one stand for the others.
 *
 * **What is not claimed**: that the remote plays the record as stated or that a receiver hears the code. That is the
 * bench test "Harmony 650, the KPN's Mute learned off its own remote". How the Harmony 650 on 0.2 sets its carrier
 * from a class 1 record is `reference/infrared/sending.md`, "The carrier". No run has sent a learned code from a screen
 * entry or an input's step.
 *
 * **Which architectures**: the build of the Harmony 600, 650 and 700's family, run on the 650's reference alone.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

import { slow } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import { beginTakeover, devices, parse, recipe, type Container, type Recipe } from '../../../src/node.ts';
import { irBlockWords, irCarrier, irClass, irGroupCount, irGroups, irHeaderPointers } from '../../../src/internal.ts';
import { LEARNED_CLOSING_PAUSE_US } from '../../../src/recipe/learning.ts';
import { pulsesOfRun } from '../../../src/recipe/recipe.ts';
import { builtConfiguration } from '../../references/built.ts';
import { referenceBuilt, sharedBuilt, sharedDocument } from '../../references/shared.ts';

const REFERENCES = new URL('../../references/', import.meta.url);
const BUILT_AT = '2026-12-01T12:00:00';

/**
 * The capture as a learn of two agreeing presses hands it over, `AgreedLearnOutcome.capture`: every field the bench
 * 650's learn filed, its durations cut to the first frame, which ends at the first pause over 20 milliseconds.
 */
const KEPT = {
  carrierHz: 56291,
  periodUs: 17.764705882352942,
  edges: 18,
  durations: [
    312, 646, 632, 646, 313, 327, 631, 647, 631, 647, 312, 327, 312, 327, 312, 327, 312, 327,
    312, 327, 312, 327, 312, 327, 312, 327, 632, 327, 312, 646, 313, 327, 312, 327, 631,
  ],
  quietAfterUs: 654728,
  cutInAFlash: false,
};

/** One infrared record as what it holds: its class, carrier, count of pointer groups and every block's words. */
interface HeldRecord {
  readonly class: number | undefined;
  readonly periodNs: number | undefined;
  readonly onNs: number | undefined;
  readonly groups: number;
  readonly blocks: readonly (readonly number[] | undefined | null)[];
}

/** Every record of every infrared group, by group and place, as what it holds. */
function heldRecords(c: Container): HeldRecord[][] {

  const groups = irGroups(c) ?? [];

  return groups.map((group) => group.addresses.map((address) => {

    const carrier = irCarrier(c, address);

    return {
      class: irClass(c, address),
      periodNs: carrier?.periodNs,
      onNs: carrier?.onNs,
      groups: irGroupCount(c, address),
      blocks: irHeaderPointers(c, address).map((pointer) => (pointer === 0 ? null : irBlockWords(c, pointer))),
    };

  }));

}

/**
 * A block's words read back as flashes and pauses: bit 15 says a word is a flash, the low fifteen bits are
 * microseconds, and words of one kind side by side are one interval, as a gap longer than a word is spelt over
 * several. The closing zero word ends it.
 */
function intervalsOf(words: readonly number[]): { firstIsFlash: boolean; durations: number[] } {

  const durations: number[] = [];
  let flash: boolean | undefined;

  for (const word of words) {
    if (word === 0) break;

    const isFlash = (word & 0x8000) !== 0;
    const us = word & 0x7fff;

    if (isFlash === flash) durations[durations.length - 1]! += us;
    else durations.push(us);

    flash = isFlash;
  }

  return {
    firstIsFlash: ((words[0] ?? 0) & 0x8000) !== 0,
    durations,
  };

}

/**
 * A document built for its remote, our record left out, read as a container. The build is made once and kept,
 * `../../references/built.ts`.
 */
function built(document: unknown): Container {

  const made = builtConfiguration(document, {
    builtAt: BUILT_AT,
    record: false,
  });

  return parse(made.bytes);

}

/** The reference, opened as the toolkit opens it, which gives every device its id. */
function referenceOpened(): Recipe {
  return recipe.open(JSON.parse(readFileSync(new URL('h650-test.json', REFERENCES), 'utf8')));
}

/** The test setup as its reference builds it, where the definition's own Mute is. */
const referenceBuild = (): Container => parse(referenceBuilt('h650-test').bytes);

/**
 * The build with the KPN's Mute taught: the shared document `shared/h650-tuned-otherwise.json`, which gives the
 * KPN's Mute the capture as the learn handed it over, beside commands of other devices it tunes, none of them
 * taught. So the KPN's Mute is the build's one record at the capture's carrier.
 */
function learnedBuild(): Container {

  const shared = sharedDocument('h650-tuned-otherwise') as Recipe;
  const reference = referenceOpened();
  const kpn = reference.devices.find((one) => one.name === 'KPN')!;

  // What the document states of the KPN is what the toolkit's change states, given the object as the learn handed it
  // over, extra fields and all: this capture's code on Mute, and nothing else.
  const code = recipe.codeOfCapture(KEPT);
  const change = recipe.setDeviceCommand(reference, kpn.id!, 'Mute', { code });

  assert.deepEqual(change.effects, []);
  assert.deepEqual(
    shared.devices.find((one) => one.name === 'KPN')!.commands,
    change.document.devices.find((one) => one.name === 'KPN')!.commands,
  );

  return parse(sharedBuilt('h650-tuned-otherwise').bytes);

}

/** Where in a build's infrared table its records at a carrier sit, as `[group, place]`. */
function atCarrier(records: readonly HeldRecord[][], periodNs: number): [number, number][] {
  return records.flatMap((group, g) => group
    .map((record, r) => [g, r, record.periodNs] as const)
    .filter(([, , period]) => period === periodNs)
    .map(([at, r]) => [at, r] as [number, number]));
}

test('a capture a learn kept, given to the KPN\'s Mute through the toolkit, builds for a Harmony 650 as a class 1 record of the KPN\'s that plays the capture word for word', () => {

  const c = learnedBuild();
  const records = heldRecords(c);

  // The one record at the capture's carrier, in the group the build's own device list gives the KPN.
  const found = atCarrier(records, 17764);

  assert.equal(found.length, 1);

  const [g, r] = found[0]!;

  assert.equal(devices(c).find((one) => one.group === g)?.name, 'KPN');

  const record = records[g]![r]!;

  assert.equal(record.class, 1);
  assert.equal(record.periodNs, Math.floor(1e9 / 56291));
  assert.equal(record.onNs, 8882);
  assert.equal(record.groups, 1);
  assert.equal(record.blocks.length, 3);
  assert.equal(record.blocks[1], null);
  assert.equal(record.blocks[2], null);

  const played = intervalsOf(record.blocks[0]!);

  assert.equal(played.firstIsFlash, true);
  assert.deepEqual(played.durations, [...KEPT.durations, LEARNED_CLOSING_PAUSE_US]);

});

test('the build with the learned Mute differs from the reference\'s own build in that one record of all the KPN\'s infrared records, where the definition\'s Mute was', slow(), () => {

  const c = learnedBuild();
  const was = heldRecords(referenceBuild());
  const now = heldRecords(c);

  // Every group keeps its count of records, and exactly one record of the KPN's differs, at the same place. Of the
  // KPN's, since the shared document tunes commands of other devices too, which `test/families/commandsending.test.ts`
  // reads and counts.
  assert.deepEqual(now.map((group) => group.length), was.map((group) => group.length));

  const kpn = devices(c).find((one) => one.name === 'KPN')!.group!;
  const differing = was.flatMap((group, g) => group
    .map((record, r) => [g, r, record] as const)
    .filter(([at, r, record]) => at === kpn && !isDeepStrictEqual(record, now[g]![r]))
    .map(([at, r]) => [at, r] as [number, number]));

  assert.deepEqual(differing, atCarrier(now, 17764));
  assert.equal(differing.length, 1);

  // The control: the reference holds nothing at that carrier, and there the definition's Mute, a 38 kHz code with a
  // held block.
  const [g, r] = differing[0]!;

  assert.deepEqual(atCarrier(was, 17764), []);
  assert.equal(was[g]![r]!.periodNs, 26315);
  assert.ok(Array.isArray(was[g]![r]!.blocks[1]));

});

/**
 * The reference with the KPN's Teletext, an entry of two activities' screens and of the KPN's own, and the Denon's
 * InputCbl/Sat, the code of its input 0, each given the capture through the toolkit.
 */
function placesDocument() {

  const reference = referenceOpened();
  const id = (name: string) => reference.devices.find((one) => one.name === name)!.id!;
  const code = recipe.codeOfCapture(KEPT);
  const screen = recipe.setDeviceCommand(
    reference,
    id('KPN'),
    'Teletext',
    { code },
  );
  const input = recipe.setDeviceCommand(
    screen.document,
    id('Denon'),
    'InputCbl/Sat',
    { code },
  );

  assert.deepEqual([...screen.effects, ...input.effects], []);

  return input.document;

}

/**
 * A run of a code held as pulses as the lamp plays it: its flashes and pauses, two of one kind side by side joined. The
 * takeover reads a record word for word, so a pause longer than a word comes back as two pauses with a 0 between,
 * `pulsesOfRun`, where `codeOfCapture` states it as one.
 */
function played(run: readonly number[]): number[] {

  const durations: number[] = [];
  let mark: boolean | undefined;

  for (const pulse of pulsesOfRun(run)) {
    if (pulse.mark === mark) durations[durations.length - 1]! += pulse.us;
    else durations.push(pulse.us);

    mark = pulse.mark;
  }

  return durations;

}

/** Built once for the tests that read it. */
let placesBuild: Container | undefined;
const placesBuilt = (): Container => (placesBuild ??= built(placesDocument()));

/** Where a build's KPN Teletext entries and Denon input 0 lead, as the takeover reads them, and what is stored there. */
function placesOf(c: Container) {

  const taken = beginTakeover(c);
  const kpn = taken.devices.find((one) => one.name === 'KPN')!;
  const denon = taken.devices.find((one) => one.name === 'Denon')!;

  // Every Teletext entry of every screen that shows one, an activity's or the KPN's own, by the screen's name.
  const screens = [
    ...taken.activities.map((one) => [one.name, one.screen] as const),
    ['KPN', kpn.screen] as const,
  ];
  const entries = screens.flatMap(([name, screen]) => (Array.isArray(screen) ? screen : [])
    .filter((entry: { label: string }) => entry.label === 'Teletext')
    .map((entry: { steps: readonly { device?: number; code?: number }[] }) => ({
      screen: name,
      steps: entry.steps.map((step) => ({
        device: step.device,
        code: step.code,
      })),
    })));

  const tv = taken.activities.find((one) => one.name === 'TV kijken')!;

  return {
    kpn,
    denon,
    entries,
    inputZero: denon.inputs[0],
    tvPutsDenonOn: tv.inputs.find((one) => one.device === denon.index)?.value,
  };

}

test('a learned code given to a command a screen entry names and to a command an input sends builds as a class 1 record of each device that plays the capture word for word', () => {

  const c = placesBuilt();
  const records = heldRecords(c);
  const found = atCarrier(records, 17764);
  const groupOf = (name: string) => devices(c).find((one) => one.name === name)?.group;

  // The two records at the capture's carrier, the Denon's and the KPN's, and no other.
  assert.deepEqual(found.map(([g]) => g), [groupOf('Denon'), groupOf('KPN')]);

  for (const [g, r] of found) {

    const record = records[g]![r]!;

    assert.equal(record.class, 1);
    assert.equal(record.periodNs, Math.floor(1e9 / 56291));
    assert.equal(record.groups, 1);
    assert.deepEqual(record.blocks.slice(1), [null, null]);
    assert.deepEqual(intervalsOf(record.blocks[0]!).durations, [...KEPT.durations, LEARNED_CLOSING_PAUSE_US]);

  }

  // The takeover reads each back as the code `codeOfCapture` made, with no number.
  const { kpn, denon } = placesOf(c);
  const code = recipe.codeOfCapture(KEPT);
  const [[, denonAt], [, kpnAt]] = found as [[number, number], [number, number]];

  for (const stored of [kpn.stored[kpnAt]!, denon.stored[denonAt]!]) {
    assert.deepEqual(played(stored.kept!.learned), played(code.learned));
    assert.equal(stored.kept?.periodNs, code.periodNs);
    assert.equal(stored.number, undefined);
  }

});

test('every Teletext entry of the three screens that show it, and the Denon\'s input 0 that TV kijken puts it on, reach the learned record', () => {

  const c = placesBuilt();
  const found = atCarrier(heldRecords(c), 17764);
  const [[, denonAt], [, kpnAt]] = found as [[number, number], [number, number]];
  const places = placesOf(c);

  // Each entry runs one step, the KPN's code at the learned record's place.
  const entry = (screen: string) => ({
    screen,
    steps: [{
      device: places.kpn.index,
      code: kpnAt,
    }],
  });

  assert.deepEqual(places.entries, ['TV kijken', 'Plasma kijken', 'KPN'].map(entry));
  assert.deepEqual(places.inputZero, [denonAt]);
  assert.equal(places.tvPutsDenonOn, 0);

});

test('the control: the reference\'s build reaches the same places from the same entries and input, where the definitions\' 38 kHz codes are', slow(), () => {

  const learned = placesOf(placesBuilt());
  const c = referenceBuild();
  const was = placesOf(c);
  const records = heldRecords(c);
  const groupOf = (name: string) => devices(c).find((one) => one.name === name)!.group!;

  // The same entries and the same input, at the same places.
  assert.deepEqual(was.entries, learned.entries);
  assert.deepEqual(was.inputZero, learned.inputZero);
  assert.equal(was.tvPutsDenonOn, 0);

  // There, the definitions' codes: numbers a reader names, at 38 kHz.
  const kpnAt = was.entries[0]!.steps[0]!.code!;
  const denonAt = was.inputZero![0]!;

  assert.deepEqual([was.kpn.stored[kpnAt]!.number, was.denon.stored[denonAt]!.number], ['20ffe21d', '2a4c028cb43a']);
  assert.deepEqual(atCarrier(records, 17764), []);
  assert.equal(records[groupOf('KPN')]![kpnAt]!.periodNs, 26315);
  assert.equal(records[groupOf('Denon')]![denonAt]!.periodNs, 26315);

});
