/**
 * **A code a learn kept, given to a device's command and built for a Harmony 650**, R55 with R11 and R22: the path an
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
 * Two learns of it agreed, `docs/test-notes/harmony-650.md`, "Learning a code from two presses that agree".
 *
 * **What is claimed**, on the Harmony 650 test setup of the references, `h650-test`, with the KPN's Mute given the
 * capture, built without our record, which carries the document and so differs between any two documents:
 *
 * 1. **The KPN's group holds the capture as one class 1 record**: class 1, the one class whose player reads duration
 *    words; the carrier as `floor(1e9 / 56291)` nanoseconds, 17764, and the on time half of it; one pointer group with
 *    the first block alone, since a capture of one press states no held run and no release. It is the one record of
 *    the build at that carrier, so nothing else took the code.
 * 2. **The block plays the capture word for word.** Its words read back into flashes and pauses, each run of words of
 *    one kind one interval, are the capture's durations and the closing pause `codeOfCapture` adds, nothing joined
 *    and nothing rounded. Read off the block's words by this test, not by the builder's own writer, so the two ends are
 *    the capture and the bytes.
 * 3. **One record changes and no other**, in the slow tier since it builds the reference a second time, as it is:
 *    every infrared record of every device group is compared by what it holds, its class, its carrier, its count of
 *    pointer groups and the words of every block it names, and exactly one differs, at the same group and place in
 *    both, the record of 1, where the definition's Mute was a 38 kHz code with a held block.
 *
 * **What is not claimed**: that the remote plays the record as stated or that a receiver hears the code. That is the
 * bench test "Harmony 650, the KPN's Mute learned off its own remote". How the Harmony 650 on 0.2 sets its carrier
 * from a class 1 record is `reference/infrared/sending.md`, "The carrier".
 *
 * **Which architectures**: the build of the Harmony 600, 650 and 700's family, run on the 650's reference alone.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

import { slow } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import { buildFromRecipe, devices, parse, recipe, type Container } from '../../../src/node.ts';
import { irBlockWords, irCarrier, irClass, irGroupCount, irGroups, irHeaderPointers } from '../../../src/internal.ts';
import { LEARNED_CLOSING_PAUSE_US } from '../../../src/recipe/learning.ts';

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

/** A document built for its remote, our record left out, read as a container. */
function built(document: unknown): Container {

  const made = buildFromRecipe(document, {
    builtAt: BUILT_AT,
    record: false,
  });

  assert.equal(made.kind, 'configuration');

  return parse((made as { bytes: Uint8Array }).bytes);

}

/** The reference, and the same with the KPN's Mute given the capture as the learn handed it over. */
function documents() {

  const reference = recipe.open(JSON.parse(readFileSync(new URL('h650-test.json', REFERENCES), 'utf8')));
  const kpn = reference.devices.find((one) => one.name === 'KPN')?.id;

  // Opening a document gives every device its id.
  assert.ok(kpn !== undefined);

  // The object as the learn handed it over, extra fields and all.
  const code = recipe.codeOfCapture(KEPT);
  const change = recipe.setDeviceCommand(reference, kpn, 'Mute', { code });

  assert.deepEqual(change.effects, []);

  return {
    reference,
    learned: change.document,
  };

}

/** Where in a build's infrared table its records at a carrier sit, as `[group, place]`. */
function atCarrier(records: readonly HeldRecord[][], periodNs: number): [number, number][] {
  return records.flatMap((group, g) => group
    .map((record, r) => [g, r, record.periodNs] as const)
    .filter(([, , period]) => period === periodNs)
    .map(([at, r]) => [at, r] as [number, number]));
}

test('a capture a learn kept, given to the KPN\'s Mute through the toolkit, builds for a Harmony 650 as a class 1 record of the KPN\'s that plays the capture word for word', () => {

  const c = built(documents().learned);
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

test('the build with the learned Mute differs from the reference\'s own build in that one record of all its infrared records, where the definition\'s Mute was', slow(), () => {

  const { reference, learned } = documents();
  const was = heldRecords(built(reference));
  const now = heldRecords(built(learned));

  // Every group keeps its count of records, and exactly one record of them all differs, at the same place.
  assert.deepEqual(now.map((group) => group.length), was.map((group) => group.length));

  const differing = was.flatMap((group, g) => group
    .map((record, r) => [g, r, record] as const)
    .filter(([, r, record]) => !isDeepStrictEqual(record, now[g]![r]))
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
