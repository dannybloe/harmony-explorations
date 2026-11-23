/**
 * **How one command is sent, built where the model's family builds it**, requirement R89 and decision 49: a document's
 * `RecipeSending` on a command, the count of a press, a hold, a lead in, and how long a held key waits before it repeats
 * and how fast it then repeats, handed by the build to the composer of the device's records,
 * `CatalogueDeviceRequest.sending`, which puts each on every record built from the command that it applies to.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **Each value lands in the record, read back by this project's own readers.** The Harmony 650's test setup of the
 *    references, `h650-test`, is built from nothing twice, as it is and with four of the Panasonic plasma's commands
 *    tuned: VolumeUp sent twice a press where its device states three, Info led in by half a second, Mute held for a
 *    second, and PowerOn led in by 200 ms. The records are found by what the device's own keys send, `deviceModeMaps`,
 *    by the family's scan for each key word, so the command is named by a route other than the composer's: the
 *    VolumeUp key's record sends 2 per press, `irSendsPerPress`, the ratio of its first block's copies to its held
 *    block's; the Info key's first block opens with 500000 microseconds of silence, summed off its words; the mute key's
 *    record has no held block and no lead in, and its one block, cut at every silence over 10 ms, holds seven frames
 *    where the press holds three, every one starting inside the second, which is what a key held for that time sends,
 *    `reference/infrared/sending.md`. The composer counts the frames at the length the definition states, which runs
 *    longer than the code as played: the frames start 131135 us apart and the block ends at 917946 us, so an eighth
 *    at the played pace would still have started inside the second. The values are measured and asserted exactly.
 * 2. **A value reaches every record built from the command.** PowerOn is two records, the command's own and the power
 *    step the activities switch the plasma on with, which the catalogue holds for a second: both open with 200 ms of
 *    silence where the build without the tuning gives the first 50 ms and the step none.
 * 3. **Nothing else moves.** The two builds hold the same number of records, and exactly the five above differ, every
 *    other record word for word the same; every action list is the same, and so is what every key of every map sends,
 *    `keyCodes`, so a tuning changes a code and never what sends it. The count is asserted, not a bound.
 * 4. **The other families that build it.** The Harmony One's test setup, `one-test`, with the same plasma's VolumeUp
 *    sent twice reads back 2 off the record its key sends, and nothing else differs; the Harmony 350's, `h350-test`,
 *    the same, the count being the one value that family builds. `deviceModeMaps` does not read the Harmony 350's
 *    device mode, so there the record is the one that differs, held to the plasma's own group by the device list.
 * 5. **What the stored form cannot hold is listed by the check and refused by the build, in the same words**: a lead
 *    in of a part of a microsecond, a hold shorter than one press of the code, a count on a command the device does not
 *    have, and on the Harmony 600, 650 and 700 a lead in on a command a sequence sends, which there sends the command's
 *    one block copy with no silence in front. The control for the last: the same lead in on the Harmony One, whose
 *    sequences send the command's own record, is neither listed nor refused.
 * 6. **A document stating no tuning builds what it built before**: every reference's fingerprint is held by
 *    `test/recipe/references.test.ts`, unchanged by this, and the untuned builds here are those references' builds.
 * 7. **A held key's wait and pace land as the lengths of the record's first block and of its held block**, on the
 *    Harmony 650 and the Harmony One, the two families that build them. The firmware plays a record's first block whole,
 *    then plays its held block over and over while a key is down, looking at the keypad only at a block's end, so the
 *    first repeat starts where the first block ends and each repeat lasts the held block,
 *    `reference/config-format/infrared-records.md`, "Once, held and tail". The plasma's VolumeUp waits 600 ms and
 *    repeats every 200 ms: read back off the record its key sends, the first block lasts exactly 600000 microseconds
 *    from its first frame to its end, summed off its words less the silence it opens with, and the held block exactly
 *    200000, where the untuned build gives 382966 and 127656, its three copies and one at the protocol's frame length.
 *    PowerOn tuned the same changes its own record and not the power step the activities send, a record the remote
 *    never repeats. Nothing else moves, as in 3.
 * 8. **What the stored form cannot hold is listed by the check and refused by the build, in the same words**, as in 5: a
 *    wait no longer than the press's frames, counted from the first, a pace no longer than one repeat's frames, a time
 *    of a part of a microsecond, and either on a command held for a time, whose record has no held block. And a block
 *    longer than this library's reader walks to find a block's end, which the format does not bound and a long enough
 *    silence reaches. The control is the boundary: a microsecond longer than the frames is neither listed nor refused.
 *
 * **Not checked**: what a remote does with any of it. Nothing tuned has been written to a unit or heard on the infrared
 * monitor, so R89 stays open on every model until a held code is heard on each, and no proof of it is recorded here.
 * The count read back for a family whose code is sent once and followed by a short repeat frame, NEC's `Repeat`, is the
 * number of those frames, which `irSendsPerPress` does not count, so the count is read back here on Panasonic codes.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';
import '../../src/support/resources.node.ts';
import { buildFromRecipe, type Container, deviceModeMaps, devices, keyCodes, parse } from '../../src/node.ts';
import { irBlockWords, irGroups, irHeaderPointers, irSendsPerPress } from '../../src/internal.ts';
import { familyOfModel, type ModelNamed } from '../../src/families/registry.ts';
import { recipe } from '../../src/index.ts';
import { ComposeError } from '../../src/support/refusal.ts';

type Json = Record<string, any>;

const REFERENCES = new URL('../references/', import.meta.url);
const recipeJson = (name: string): Json => JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8')) as Json;
const BUILT = (JSON.parse(readFileSync(new URL('references.json', REFERENCES), 'utf8')) as Json[]);
const builtAt = (name: string): string => BUILT.find((one) => one.name === name)!.builtAt as string;

/** A reference with the named device's commands tuned, `RecipeSending` by command name. */
function tuned(name: string, device: string, sending: Record<string, Json>): Json {

  const json = structuredClone(recipeJson(name));
  json.version = 2;
  const own = (json.devices as Json[]).find((one) => one.name === device)!;
  own.commands = Object.fromEntries(Object.entries(sending).map(([command, values]) => [command, { sending: values }]));

  return json;

}

/** The configuration a document builds, our record left out, since it carries the document and so the tuning. */
function configuration(json: Json, at: string): Container {
  const built = buildFromRecipe(json, { builtAt: at, record: false });
  assert.equal(built.kind, 'configuration');
  return parse((built as { bytes: Uint8Array }).bytes);
}

/** Every record of every group, in table order, as its blocks' words, `-` for a pointer to nothing. */
function records(c: Container): string[] {
  return (irGroups(c) ?? []).flatMap((group) => group.addresses.map((address) => irHeaderPointers(c, address)
    .map((pointer) => (pointer === 0 ? '-' : (irBlockWords(c, pointer) ?? []).join(',')))
    .join('|')));
}

/** The indices, in `records`' order, of the records two builds differ in. */
function differing(a: Container, b: Container): number[] {
  const [x, y] = [records(a), records(b)];
  assert.equal(x.length, y.length, 'the two builds hold as many records');
  return x.flatMap((one, at) => (one === y[at] ? [] : [at]));
}

/** A record's address by its index in `records`' order. */
function recordAt(c: Container, index: number): number {
  return (irGroups(c) ?? []).flatMap((group) => group.addresses)[index]!;
}

/** The infrared group the device list gives a device of the document's, by its name. */
function groupOf(c: Container, device: string): number {

  const listed = devices(c).find((one) => (one.name ?? '').replaceAll('_', ' ') === device);
  assert.ok(listed?.group !== undefined, `${device} is on the device list`);

  return listed.group;

}

/** The indices in `records`' order of every record of one infrared group. */
function recordsOfGroup(c: Container, group: number): number[] {

  const groups = irGroups(c) ?? [];
  const before = groups
    .slice(0, group)
    .reduce((n, one) => n + one.addresses.length, 0);

  return groups[group]!.addresses.map((_, at) => before + at);

}

/**
 * The index in `records`' order of the record a device's own key sends in device mode: the key by the family's scan
 * for Logitech's word, the map by the device's group, `deviceModeMaps`, and the record by what the key's list sends.
 */
function keyRecord(
  c: Container,
  model: ModelNamed,
  device: string,
  word: string,
): number {

  const family = familyOfModel(model);
  assert.equal(family.kind, 'compiled');
  const scan = family.kind === 'compiled' ? family.recipeKeys?.scanOf(word) : undefined;
  const group = groupOf(c, device);
  const map = deviceModeMaps(c).find((one) => one.group === group);
  assert.ok(map !== undefined, `${device} has a device mode map`);
  const key = map.keypad.find((one) => one.scan === scan && one.event === 2);
  assert.ok(key !== undefined && key.codes.length === 1, `${device}'s ${word} key sends one code`);
  const sent = key.codes[0]!;

  return recordsOfGroup(c, sent.group)[sent.code]!;

}

/** A record's blocks' words, by its pointers: once, held, tail. */
function blocks(c: Container, index: number): (number[] | undefined)[] {
  return irHeaderPointers(c, recordAt(c, index)).slice(0, 3).map((pointer) => (pointer === 0 ? undefined : irBlockWords(c, pointer)));
}

/** A word's duration and whether it is a mark: bit 15 a mark, bits 14 to 0 microseconds. */
const MARK = 0x8000;

/** The silence a block opens with, in microseconds: every space word before its first mark. */
function openingSilence(words: readonly number[]): number {
  let sum = 0;
  for (const word of words) {
    if (word & MARK) break;
    sum += word;
  }

  return sum;

}

/** Where each frame of a block starts, in microseconds, a frame ending at any silence over 10 ms, and the block's length. */
function frameStarts(words: readonly number[]): { starts: number[]; length: number } {

  const starts: number[] = [];
  let at = 0;
  let space = 0;
  let inFrame = false;
  for (const word of words) {
    const us = word & 0x7fff;
    if (word & MARK) {
      if (!inFrame) starts.push(at);
      inFrame = true;
      space = 0;
    } else {
      space += us;
      if (space > 10000) inFrame = false;
    }
    at += us;
  }

  return { starts, length: at };

}

const H650 = { name: 'Harmony 650', skin: 72 };
const PLASMA = 'Plasma';
const PLASMA_TUNED = {
  VolumeUp: { copies: 2 },
  Info: { leadInMs: 500 },
  Mute: { holdMs: 1000 },
  PowerOn: { leadInMs: 200 },
};

test('on the Harmony 650 each tuned value lands in its command\'s records, read back off the keys that send them, and nothing else moves', slow(), () => {

  const at = builtAt('h650-test');
  const base = configuration(recipeJson('h650-test'), at);
  const tunedBuild = configuration(tuned('h650-test', PLASMA, PLASMA_TUNED), at);

  // 1. The count: two sends a press, where the device states three.
  const volume = keyRecord(tunedBuild, H650, PLASMA, 'VolumeUp');
  assert.equal(irSendsPerPress(tunedBuild, recordAt(tunedBuild, volume)), 2);
  assert.equal(irSendsPerPress(base, recordAt(base, volume)), 3);

  // The lead in: half a second of silence in front, where the build without it gives 50 ms.
  const info = keyRecord(tunedBuild, H650, PLASMA, 'Info');
  assert.equal(openingSilence(blocks(tunedBuild, info)[0]!), 500000);
  assert.equal(openingSilence(blocks(base, info)[0]!), 50000);

  // The hold: one block and no held one, seven frames where a press sends three, every one starting inside the second.
  // The composer counts frames at the length the definition states, which runs longer than the code as played: the
  // frames start 131135 us apart, so the block ends at 917946 us, and an eighth frame at that pace would still have
  // started inside the second. Measured, and asserted as it is.
  const mute = keyRecord(tunedBuild, H650, PLASMA, 'VolumeMute');
  const [once, held] = blocks(tunedBuild, mute);
  assert.equal(held, undefined);
  const { starts, length } = frameStarts(once!);
  const press = frameStarts(blocks(base, mute)[0]!).starts.length;
  assert.equal(press, 3);
  assert.deepEqual(starts, [0, 131135, 262270, 393405, 524540, 655675, 786810]);
  assert.equal(length, 917946);
  assert.equal(openingSilence(once!), 0, 'a held record has no lead in');
  assert.notEqual(blocks(base, mute)[1], undefined, 'the untuned command repeats while held');

  // 2 and 3. Exactly five records differ: the three above, and PowerOn's own and its power step, both led in by 200 ms
  // where the build without the tuning gives the command 50 ms and the step none.
  const changed = differing(base, tunedBuild);
  assert.equal(changed.length, 5, JSON.stringify(changed));
  assert.ok([volume, info, mute].every((one) => changed.includes(one)));
  const power = changed.filter((one) => ![volume, info, mute].includes(one));
  assert.deepEqual(power.map((one) => openingSilence(blocks(tunedBuild, one)[0]!)), [200000, 200000]);
  assert.deepEqual(power.map((one) => openingSilence(blocks(base, one)[0]!)).sort((a, b) => a - b), [0, 50000]);

  // What sends what is the same: every action list, and every key of every map.
  assert.deepEqual(tunedBuild.actionLists(), base.actionLists());
  assert.deepEqual(keyCodes(tunedBuild), keyCodes(base));

});

/** A block's length in microseconds, summed off its words, bit 15 being a mark. */
function lengthOf(words: readonly number[]): number {
  return words.reduce((sum, word) => sum + (word & 0x7fff), 0);
}

/** How long a held key waits before its first repeat, read off a record: its first block from the first frame to its end. */
function heldWait(c: Container, index: number): number {
  const once = blocks(c, index)[0]!;
  return lengthOf(once) - openingSilence(once);
}

/** How long each repeat of a held key takes, read off a record: its held block's whole length. */
function heldPace(c: Container, index: number): number | undefined {
  const held = blocks(c, index)[1];
  return held === undefined ? undefined : lengthOf(held);
}

const HELD_TUNED = {
  VolumeUp: { heldDelayMs: 600, heldPaceMs: 200 },
  PowerOn: { heldDelayMs: 600, heldPaceMs: 200 },
};

test('on the Harmony 650 a held key\'s wait and pace land as the lengths of the record\'s first and held blocks, on the command\'s own record alone', slow(), () => {

  const at = builtAt('h650-test');
  const base = configuration(recipeJson('h650-test'), at);
  const tunedBuild = configuration(tuned('h650-test', PLASMA, HELD_TUNED), at);

  // The record VolumeUp's key sends: the wait and the pace exactly as stated, where the untuned build gives the
  // protocol's, three copies and one at its frame length.
  const volume = keyRecord(tunedBuild, H650, PLASMA, 'VolumeUp');
  assert.equal(heldWait(tunedBuild, volume), 600000);
  assert.equal(heldPace(tunedBuild, volume), 200000);
  assert.equal(heldWait(base, volume), 382966);
  assert.equal(heldPace(base, volume), 127656);
  // The lead in in front stays the 50 ms an ordinary command gets: the wait is counted after it.
  assert.equal(openingSilence(blocks(tunedBuild, volume)[0]!), 50000);

  // Exactly two records differ, VolumeUp's and PowerOn's own, both with a held block and both at the stated lengths;
  // the power step sending PowerOn, a record the remote never repeats, is not among them.
  const changed = differing(base, tunedBuild);
  assert.equal(changed.length, 2, JSON.stringify(changed));
  assert.ok(changed.includes(volume));
  assert.deepEqual(changed.map((one) => [heldWait(tunedBuild, one), heldPace(tunedBuild, one)]), [[600000, 200000], [600000, 200000]]);
  assert.deepEqual(changed.map((one) => heldPace(base, one) !== undefined), [true, true]);

  // What sends what is the same: every action list, and every key of every map.
  assert.deepEqual(tunedBuild.actionLists(), base.actionLists());
  assert.deepEqual(keyCodes(tunedBuild), keyCodes(base));

});

test('on the Harmony One a held key\'s wait and pace land in the record its key sends, and nothing else moves', slow(), () => {

  const at = builtAt('one-test');
  const base = configuration(recipeJson('one-test'), at);
  const tunedBuild = configuration(tuned('one-test', PLASMA, { VolumeUp: HELD_TUNED.VolumeUp }), at);
  const volume = keyRecord(tunedBuild, { name: 'Harmony One', skin: 54 }, PLASMA, 'VolumeUp');
  assert.equal(heldWait(tunedBuild, volume), 600000);
  assert.equal(heldPace(tunedBuild, volume), 200000);
  assert.equal(heldWait(base, volume), 382966);
  assert.equal(heldPace(base, volume), 127656);
  assert.deepEqual(differing(base, tunedBuild), [volume]);
  assert.deepEqual(tunedBuild.actionLists(), base.actionLists());

});

test('the control: the comparison finds nothing between a build and itself, and the count read back tells two from three', slow(), () => {
  const at = builtAt('h650-test');
  const base = configuration(recipeJson('h650-test'), at);
  assert.deepEqual(differing(base, base), []);
  // The record of VolumeUp at the device's own count reads 3, so a reading of 2 above is the tuning and not the reader.
  const volume = keyRecord(base, H650, PLASMA, 'VolumeUp');
  assert.notEqual(irSendsPerPress(base, recordAt(base, volume)), 2);
});

test('on the Harmony One a tuned count lands in the record its key sends, and nothing else moves', slow(), () => {

  const at = builtAt('one-test');
  const base = configuration(recipeJson('one-test'), at);
  const tunedBuild = configuration(tuned('one-test', PLASMA, { VolumeUp: { copies: 2 } }), at);
  const volume = keyRecord(tunedBuild, { name: 'Harmony One', skin: 54 }, PLASMA, 'VolumeUp');
  assert.equal(irSendsPerPress(tunedBuild, recordAt(tunedBuild, volume)), 2);
  assert.equal(irSendsPerPress(base, recordAt(base, volume)), 3);
  assert.deepEqual(differing(base, tunedBuild), [volume]);
  assert.deepEqual(tunedBuild.actionLists(), base.actionLists());

});

// The Harmony 350's device mode is not read by `deviceModeMaps`, so its record is found as the one of the plasma's
// group that differs, its group read off the device list.
test('on the Harmony 350 a tuned count lands in one record of the device\'s own, and nothing else moves', slow(), () => {

  const at = builtAt('h350-test');
  const base = configuration(recipeJson('h350-test'), at);
  const tunedBuild = configuration(tuned('h350-test', PLASMA, { VolumeUp: { copies: 2 } }), at);
  const changed = differing(base, tunedBuild);
  assert.equal(changed.length, 1, JSON.stringify(changed));
  const [volume] = changed as [number];
  assert.ok(recordsOfGroup(tunedBuild, groupOf(tunedBuild, PLASMA)).includes(volume));
  assert.equal(irSendsPerPress(tunedBuild, recordAt(tunedBuild, volume)), 2);
  assert.equal(irSendsPerPress(base, recordAt(base, volume)), 3);
  assert.deepEqual(tunedBuild.actionLists(), base.actionLists());

});

/** What the check lists of a document, each problem's message, and what the build refuses it with. */
function listedAndRefused(json: Json, at: string): { listed: string[]; refused: string | undefined } {

  const listed = recipe
    .check(recipe.open(json))
    .filter((one) => one.message.includes('cannot be sent as stated'))
    .map((one) => one.message);
  let refused: string | undefined;
  try {
    buildFromRecipe(json, { builtAt: at, record: false });
  } catch (error) {
    if (!(error instanceof ComposeError)) throw error;
    refused = error.message;
  }

  return { listed, refused };

}

test('what a record cannot hold is listed by the check and refused by the build, in the same words, before anything is composed', slow(), () => {

  const at = builtAt('h650-test');
  const cases: readonly (readonly [string, Json, RegExp])[] = [
    ['a lead in of a part of a microsecond', tuned('h650-test', PLASMA, { Info: { leadInMs: 0.0004 } }), /a lead in of 0\.0004 ms is not a whole number of microseconds/],
    ['a hold shorter than one press', tuned('h650-test', PLASMA, { Mute: { holdMs: 10 } }), /cannot be composed held for 10 ms/],
    ['a command the device does not have', tuned('h650-test', PLASMA, { Teleport: { copies: 2 } }), /has no command called Teleport/],
    // The box's 1 is sent by the Radio sequence Plasma kijken's screen runs, written by the box's keys.
    ['a lead in on a command a sequence sends', tuned('h650-test', 'KPN', { 1: { leadInMs: 100 } }), /sequence Radio sends it on a Harmony 650, which sends a command in a sequence as its copy/],
    // VolumeUp's three frames take 308.165 ms from the first to the end of the last, and one repeat's frame 52.855 ms.
    ['a wait no longer than the press\'s frames', tuned('h650-test', PLASMA, { VolumeUp: { heldDelayMs: 308.165 } }), /cannot wait 308\.165 ms before a held key repeats: the frames of its first block take 308\.165 ms from the first/],
    ['a pace no longer than one repeat\'s frames', tuned('h650-test', PLASMA, { VolumeUp: { heldPaceMs: 50 } }), /cannot repeat every 50 ms while its key is held: the frames of its held block take 52\.855 ms/],
    ['a pace of a part of a microsecond', tuned('h650-test', PLASMA, { VolumeUp: { heldPaceMs: 110.0004 } }), /a pace for a held key of 110\.0004 ms is not a whole number of microseconds/],
    ['a pace on a command held for a time', tuned('h650-test', PLASMA, { Mute: { holdMs: 1000, heldPaceMs: 200 } }), /has no held block here, so a held key does not repeat it .*: a command held for a time is sent once/],
    // A silence of 200 seconds is 6104 words behind the frame's 99, 12408 bytes with the end word: past what this
    // library's reader walks to find a block's end.
    ['a pace too long to read back', tuned('h650-test', PLASMA, { VolumeUp: { heldPaceMs: 200000 } }), /the held block of .* would be 12408 bytes, past the 8192 this library reads a block back to/],
  ];
  for (const [what, json, words] of cases) {
    const { listed, refused } = listedAndRefused(json, at);
    assert.equal(listed.length, 1, `${what}: ${JSON.stringify(listed)}`);
    assert.match(listed[0]!, words, what);
    assert.equal(refused, listed[0], what);
  }

  // The control: a lead in of whole microseconds, and a lead in on the sequence's command on the Harmony One, whose
  // sequences send the command's own record, are neither listed nor refused.
  assert.deepEqual(listedAndRefused(tuned('h650-test', PLASMA, { Info: { leadInMs: 12.345 } }), at).listed, []);
  assert.deepEqual(listedAndRefused(tuned('one-test', 'KPN', { 1: { leadInMs: 100 } }), builtAt('one-test')), { listed: [], refused: undefined });
  // And the boundary of the frames: a microsecond longer than them is a silence the block can hold.
  const longer = tuned('h650-test', PLASMA, { VolumeUp: { heldDelayMs: 308.166, heldPaceMs: 52.856 } });
  assert.deepEqual(listedAndRefused(longer, at), { listed: [], refused: undefined });

});
