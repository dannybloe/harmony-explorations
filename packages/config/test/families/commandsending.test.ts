/**
 * **How one command is sent, built where the model's family builds it**: a document's
 * `RecipeSending` on a command, the count of a press, a hold, a lead in, and how long a held key waits before it repeats
 * and how fast it then repeats, handed by the build to the composer of the device's records,
 * `CatalogueDeviceRequest.sending`, which puts each on every record built from the command that it applies to.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **Each value lands in the record, read back by this project's own readers.** The Harmony 650's test setup of the
 *    references, `h650-test`, is read as its reference builds it and as the shared document `shared/h650-tuned.json`
 *    builds it, which is that setup with commands of four devices tuned and nothing else changed; of the Panasonic
 *    plasma's: VolumeDown sent twice a press where its device states three, Info led in by half a second, Mute held
 *    for a second, and PowerOn led in by 200 ms. The records are found by what the device's own keys send,
 *    `deviceModeMaps`, by the family's scan for each key word, so the command is named by a route other than the
 *    composer's: the VolumeDown key's record sends 2 per press, `irSendsPerPress`, the copies of its held block that end its first
 *    block; the Info key's first block opens with 500000 microseconds of silence, summed off its words; the mute key's
 *    record has no held block and no lead in, and its one block, cut at every silence over 10 ms, holds eight frames
 *    where the press holds three, 131135 us apart, ending at 1049081 us: the fewest frames, at the length they are
 *    played, that last the second, `reference/infrared/sending.md`. The values are measured and asserted exactly.
 * 2. **A value reaches every record built from the command.** PowerOn is two records, the command's own and the power
 *    step the activities switch the plasma on with, which the catalogue holds for a second: both open with 200 ms of
 *    silence where the build without the tuning gives the first 50 ms and the step none.
 * 3. **Nothing else moves.** The two builds hold the same number of records, and exactly the records of the commands
 *    the shared document tunes differ, eleven over four devices, each found by the key that sends it, every other
 *    record word for word the same; every action list is the same, and so is what every key of every map sends,
 *    `keyCodes`, so a tuning changes a code and never what sends it. The count is asserted, not a bound.
 * 4. **The other families that build it.** The Harmony One's test setup, `one-test`, is read as its reference builds
 *    it and as its shared document `shared/one-tuned.json` builds it: the plasma's VolumeDown, sent twice a press
 *    there, reads back 2 off the record its key sends where the setup reads 3, and the records that differ are those of
 *    the five commands of the plasma the document tunes and the box's taught Mute, six, with every action list and
 *    every key the same. The Harmony 350's, `h350-test`, with the plasma's VolumeUp sent twice, reads back 2 and
 *    nothing else differs, the count being the one value that family builds. `deviceModeMaps` does not read the Harmony 350's
 *    device mode, so there the record is the one that differs, held to the plasma's own group by the device list.
 * 5. **What the stored form cannot hold is listed by the check and refused by the build, in the same words**: a lead
 *    in of a part of a microsecond, a hold shorter than one press of the code, a count on a command the device does not
 *    have, and on the Harmony 600, 650 and 700 a lead in on a command a sequence or an activity's steps at its start
 *    send, which there send the command's one block copy with no silence in front. The controls for the last: the same
 *    lead in on the Harmony One, whose sequences and steps send the command's own record, is neither listed nor
 *    refused, and neither is one on another command of the same device that no sequence or step sends.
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
 *    PowerOff tuned the same changes its own record and not the power step the activities send, a record the remote
 *    never repeats. Nothing else moves, as in 3. On the Harmony One the same wait and pace, on the same VolumeUp of
 *    its shared document, read back the same.
 * 8. **What the stored form cannot hold is listed by the check and refused by the build, in the same words**, as in 5: a
 *    wait no longer than the press's frames, counted from the first, a pace no longer than one repeat's frames, a time
 *    of a part of a microsecond, and either on a command held for a time, whose record has no held block. And a block
 *    longer than this library's reader walks to find a block's end, which the format does not bound and a long enough
 *    silence reaches. The control is the boundary: a microsecond longer than the frames is neither listed nor refused.
 * 9. **A hold is the least the remote sends and less than one frame more**, on a code of each kind the test setups
 *    hold: the plasma's mute, a pulse distance code whose frame lasts as long as its bits make it, 131135 us where its
 *    definition states 143315; the home theatre's volume, `Sony 20 Bit`, a frame padded to 45000 us; and the
 *    television's volume, `Toshiba 32 Bit`, a frame and then a short repeat frame. Held for one and for two seconds,
 *    each record's one block lasts the hold or more, and less than the hold and its last frame. The frames are counted
 *    at the length they are played, read here off the built block, where the catalogue's held power steps are counted
 *    as Logitech's compiler counts them, at the lengths the definition states, which the references' fingerprints hold.
 * 10. **On a code with a short repeat frame the count is the number of repeat frames, and it reads back.** A
 *    `Toshiba 32 Bit` code is its frame once and then a repeat frame as many times as a press repeats, as Logitech's
 *    compile writes it for a catalogue device stating a count of 3 on such a code: the frame and three repeat frames,
 *    `test/compose/pressrepeats.test.ts`. The television's VolumeDown at 2 and at 5 a press, in the shared document and in the one
 *    that states the second value of each, `shared/h650-tuned-otherwise.json`, holds the frame and two and five repeat
 *    frames, and `irSendsPerPress` reads 2 and 5 off the record, where the untuned code reads the family's 1.
 * 11. **The Harmony 350 builds a held key's wait and pace**, as the lengths of the record's first and held blocks, read
 *    back as on the Harmony 650: its record player steps between the two at a block's end while a key is down, as theirs
 *    does, `reference/config-format/infrared-records.md`, "Once, held and tail". Read in the Harmony 350's 1.4 image,
 *    loaded at `0x9000`: the record setup at `0x173C8` seeks raw slot 4, the infrared table, and clears the player's
 *    state; the record streamer at `0x1767A` switches at each block's end, from `0x17772`, on that state and on bit 3 of
 *    `0x08A`, the key down flag: from the first block it skips two pointers on a key up, past the held block, and one on
 *    a key down, into it; from the held block it skips none while the key is down, so the held block plays again, and
 *    one once it is up, on to the tail, or stops where the tail is NULL. Its keypad caller at `0x12A0E` tests four
 *    sense lines of `PORTB` active low and sets that flag at `0x12A30` before its call at `0x12A32`, the shape of the
 *    Harmony 700's 2.8 streamer and caller. The Harmony 300's application is the same code ten bytes lower,
 *    `reference/architectures/harmony-300-350/firmware.md`, "The two models' images compared".
 *
 * **Not checked**: what a remote does with any of it. Nothing tuned has been written to a unit or heard on the infrared
 * monitor, so a tuned command is not shown working on any model until a held code is heard on each, and no proof
 * of it is recorded here.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';
import '../../src/support/resources.node.ts';
import { type Container, deviceModeMaps, devices, keyCodes, parse } from '../../src/node.ts';
import { irBlockWords, irGroups, irHeaderPointers, irSendsPerPress } from '../../src/internal.ts';
import { familyOfModel, type ModelNamed } from '../../src/families/registry.ts';
import { recipe } from '../../src/index.ts';
import { ComposeError } from '../../src/support/refusal.ts';
import { builtConfiguration } from '../references/built.ts';
import { referenceBuilt, sharedBuilt } from '../references/shared.ts';

type Json = Record<string, any>;

const REFERENCES = new URL('../references/', import.meta.url);
const recipeJson = (name: string): Json => JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8')) as Json;
const BUILT = (JSON.parse(readFileSync(new URL('references.json', REFERENCES), 'utf8')) as Json[]);
const builtAt = (name: string): string => BUILT.find((one) => one.name === name)!.builtAt as string;

/** A reference with the named device's commands tuned, `RecipeSending` by command name. */
function tuned(name: string, device: string, sending: Record<string, Json>): Json {
  return tunedDevices(name, { [device]: sending });
}

/** A reference with the commands of several of its devices tuned, by the device's name and then the command's. */
function tunedDevices(name: string, devices: Record<string, Record<string, Json>>): Json {

  const json = structuredClone(recipeJson(name));
  json.version = 2;

  for (const [device, sending] of Object.entries(devices)) {
    const own = (json.devices as Json[]).find((one) => one.name === device)!;
    own.commands = Object.fromEntries(Object.entries(sending).map(([command, values]) => [command, { sending: values }]));
  }

  return json;

}

/**
 * The configuration a document builds, our record left out, since it carries the document and so the tuning. Every
 * build here is one a test reads back, so each is made once and kept, `../references/built.ts`.
 */
function configuration(json: Json, at: string): Container {
  return parse(builtConfiguration(json, { builtAt: at, record: false }).bytes);
}

/**
 * A reference's own build, parsed once for the tests of this file, which compare a tuned build with it and only read
 * it.
 */
const UNCHANGED = new Map<string, Container>();

function unchanged(name: string): Container {

  let base = UNCHANGED.get(name);
  if (base === undefined) UNCHANGED.set(name, base = configuration(recipeJson(name), builtAt(name)));

  return base;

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

/**
 * The indices, in `records`' order, of the records of one device that two builds differ in, for two builds that hold
 * the same devices with the same commands.
 */
function differingOf(
  a: Container,
  b: Container,
  device: string,
): number[] {

  const own = new Set(recordsOfGroup(b, groupOf(b, device)));

  return differing(a, b).filter((index) => own.has(index));

}

/** A shared document's build and its reference setup's own, each parsed once for the tests of this file. */
const PARSED = new Map<string, Container>();

function parsed(name: string, bytes: () => Uint8Array): Container {

  let container = PARSED.get(name);
  if (container === undefined) PARSED.set(name, container = parse(bytes()));

  return container;

}

/** The Harmony 650's test setup as its reference builds it, with nothing tuned. */
const untuned650 = (): Container => parsed('h650-test', () => referenceBuilt('h650-test').bytes);

/** The shared document that tunes a command of each kind once, `shared/h650-tuned.json`, built. */
const tuned650 = (): Container => parsed('h650-tuned', () => sharedBuilt('h650-tuned').bytes);

/** The shared document that states the second value of each, `shared/h650-tuned-otherwise.json`, built. */
const tunedOtherwise650 = (): Container => parsed('h650-tuned-otherwise', () => sharedBuilt('h650-tuned-otherwise').bytes);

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
/**
 * The records of the plasma the shared document changes, by what was tuned: the four its keys send, found by the
 * keys, and the three no key of its own map sends, PowerOn's own, the power step that sends PowerOn and PowerOff's
 * own, found as the rest of the plasma's records that differ from the setup's with nothing tuned.
 */
function plasmaTuned(base: Container, tuned: Container) {

  const volumeUp = keyRecord(tuned, H650, PLASMA, 'VolumeUp');
  const volumeDown = keyRecord(tuned, H650, PLASMA, 'VolumeDown');
  const info = keyRecord(tuned, H650, PLASMA, 'Info');
  const mute = keyRecord(tuned, H650, PLASMA, 'VolumeMute');
  const onKeys = [volumeUp, volumeDown, info, mute];
  const changed = differingOf(base, tuned, PLASMA);

  return {
    volumeUp,
    volumeDown,
    info,
    mute,
    changed,
    power: changed.filter((one) => !onKeys.includes(one)),
  };

}

test('on the Harmony 650 each tuned value lands in its command\'s records, read back off the keys that send them', slow(), () => {

  const base = untuned650();
  const tunedBuild = tuned650();
  const plasma = plasmaTuned(base, tunedBuild);

  // 1. The count: two sends a press, where the device states three.
  assert.equal(irSendsPerPress(tunedBuild, recordAt(tunedBuild, plasma.volumeDown)), 2);
  assert.equal(irSendsPerPress(base, recordAt(base, plasma.volumeDown)), 3);

  // The lead in: half a second of silence in front, where the build without it gives 50 ms.
  assert.equal(openingSilence(blocks(tunedBuild, plasma.info)[0]!), 500000);
  assert.equal(openingSilence(blocks(base, plasma.info)[0]!), 50000);

  // The hold: one block and no held one, eight frames where a press sends three, 131135 us apart as the code plays them,
  // so the block lasts 1049081 us: the second at least, and seven frames, 917946 us, would have fallen short of it.
  const [once, held] = blocks(tunedBuild, plasma.mute);
  assert.equal(held, undefined);
  const { starts, length } = frameStarts(once!);
  const press = frameStarts(blocks(base, plasma.mute)[0]!).starts.length;
  assert.equal(press, 3);
  assert.deepEqual(starts, [0, 131135, 262270, 393405, 524540, 655675, 786810, 917945]);
  assert.equal(length, 1049081);
  assert.equal(openingSilence(once!), 0, 'a held record has no lead in');
  assert.notEqual(blocks(base, plasma.mute)[1], undefined, 'the untuned command repeats while held');

  // 2. A lead in reaches every record built from the command. Of the three records no key of the plasma's sends,
  // two are PowerOn's, its own and the power step, both led in by 200 ms where the build without the tuning gives
  // the command 50 ms and the step none; the third is PowerOff's own, which the next test reads.
  assert.equal(plasma.power.length, 3, JSON.stringify(plasma.power));
  const ledIn = plasma.power.filter((one) => openingSilence(blocks(tunedBuild, one)[0]!) === 200000);
  assert.equal(ledIn.length, 2, JSON.stringify(ledIn));
  assert.deepEqual(ledIn.map((one) => openingSilence(blocks(base, one)[0]!)).sort((a, b) => a - b), [0, 50000]);

});

test('on the Harmony 650 the records of the commands the shared document tunes are the only ones that differ from the setup\'s with nothing tuned, and what sends what is the same', slow(), () => {

  const base = untuned650();
  const tunedBuild = tuned650();
  const plasma = plasmaTuned(base, tunedBuild);

  // 3. Per device, the records that differ are those of the commands the document tunes, each found by the key that
  // sends it: the plasma's seven, the television's volume up and down, the home theatre's volume up and the box's
  // taught mute. The count is asserted, not a bound, and it is the sum of the cases `shared/README.md` lists.
  assert.equal(plasma.changed.length, 7, JSON.stringify(plasma.changed));
  for (const one of [plasma.volumeUp, plasma.volumeDown, plasma.info, plasma.mute]) assert.ok(plasma.changed.includes(one));

  const expected = [
    ...plasma.changed,
    keyRecord(tunedBuild, H650, 'LG TV', 'VolumeUp'),
    keyRecord(tunedBuild, H650, 'LG TV', 'VolumeDown'),
    keyRecord(tunedBuild, H650, 'Sony HT', 'VolumeUp'),
    keyRecord(tunedBuild, H650, 'KPN', 'VolumeMute'),
  ];

  assert.equal(new Set(expected).size, 11);
  assert.deepEqual(differing(base, tunedBuild), expected.sort((a, b) => a - b));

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

  const base = untuned650();
  const tunedBuild = tuned650();
  const plasma = plasmaTuned(base, tunedBuild);

  // The record VolumeUp's key sends: the wait and the pace exactly as stated, where the untuned build gives the
  // protocol's, three copies and one at its frame length.
  const volume = plasma.volumeUp;
  assert.equal(heldWait(tunedBuild, volume), 600000);
  assert.equal(heldPace(tunedBuild, volume), 200000);
  assert.equal(heldWait(base, volume), 382966);
  assert.equal(heldPace(base, volume), 127656);
  // The lead in in front stays the 50 ms an ordinary command gets: the wait is counted after it.
  assert.equal(openingSilence(blocks(tunedBuild, volume)[0]!), 50000);

  // PowerOff, tuned the same, is a command of its own and a power step the activities send: its own record alone
  // is at the stated lengths, and the power step, a record the remote never repeats, is not among the plasma's
  // records that differ. Of the three no key sends, two are PowerOn's by their lead in, the test above, so the
  // third is PowerOff's own and there is no fourth.
  const atTheLengths = plasma.changed.filter((one) => heldWait(tunedBuild, one) === 600000 && heldPace(tunedBuild, one) === 200000);
  assert.equal(atTheLengths.length, 2, JSON.stringify(atTheLengths));
  assert.ok(atTheLengths.includes(volume));
  const powerOff = atTheLengths.find((one) => one !== volume)!;
  assert.ok(plasma.power.includes(powerOff));
  assert.equal(plasma.power.length, 3);
  // Untuned it waits and repeats at its own code's lengths, three copies and one, longer than VolumeUp's since a
  // frame of this protocol lasts as long as its bits make it.
  assert.deepEqual([heldWait(base, powerOff), heldPace(base, powerOff)], [409066, 136356]);
  assert.equal(openingSilence(blocks(tunedBuild, powerOff)[0]!), 50000);

});

/** The Harmony One's test setup as its reference builds it, with nothing tuned. */
const untunedOne = (): Container => parsed('one-test', () => referenceBuilt('one-test').bytes);

/** The Harmony One's shared document that tunes single commands, `shared/one-tuned.json`, built. */
const tunedOne = (): Container => parsed('one-tuned', () => sharedBuilt('one-tuned').bytes);

const ONE = { name: 'Harmony One', skin: 54 };

test('on the Harmony One a held key\'s wait and pace land in the record its key sends', slow(), () => {

  // The plasma's VolumeUp, which the shared document holds 600 ms before it repeats and then repeats every 200 ms.
  const base = untunedOne();
  const tunedBuild = tunedOne();
  const volume = keyRecord(tunedBuild, ONE, PLASMA, 'VolumeUp');
  assert.equal(heldWait(tunedBuild, volume), 600000);
  assert.equal(heldPace(tunedBuild, volume), 200000);
  assert.equal(heldWait(base, volume), 382966);
  assert.equal(heldPace(base, volume), 127656);

});

test('on the Harmony One a tuned count lands in the record its key sends', slow(), () => {

  // The plasma's VolumeDown, which the shared document sends twice a press where the device sends three.
  const base = untunedOne();
  const tunedBuild = tunedOne();
  const volume = keyRecord(tunedBuild, ONE, PLASMA, 'VolumeDown');
  assert.equal(irSendsPerPress(tunedBuild, recordAt(tunedBuild, volume)), 2);
  assert.equal(irSendsPerPress(base, recordAt(base, volume)), 3);

});

test('on the Harmony One the records of the commands the shared document tunes are the only ones that differ from the setup\'s with nothing tuned, and what sends what is the same', slow(), () => {

  const base = untunedOne();
  const tunedBuild = tunedOne();

  // The plasma's five tuned commands, each one record: the four its own keys send, VolumeUp, VolumeDown, Info and
  // Mute, and Aspect, which no key of its own map sends and two activities' screens do. And the box's taught Mute. The
  // count is asserted, not a bound, and it is the sum of the cases `shared/README.md` lists for the document.
  const plasma = differingOf(base, tunedBuild, PLASMA);
  assert.equal(plasma.length, 5, JSON.stringify(plasma));
  for (const word of ['VolumeUp', 'VolumeDown', 'Info', 'VolumeMute']) {
    assert.ok(plasma.includes(keyRecord(tunedBuild, ONE, PLASMA, word)), word);
  }
  const expected = [...plasma, keyRecord(tunedBuild, ONE, 'KPN', 'VolumeMute')];
  assert.equal(new Set(expected).size, 6);
  assert.deepEqual(differing(base, tunedBuild), expected.sort((a, b) => a - b));

  // What sends what is the same: every action list, and every key of every map.
  assert.deepEqual(tunedBuild.actionLists(), base.actionLists());
  assert.deepEqual(keyCodes(tunedBuild), keyCodes(base));

});

test('the control: the comparison finds nothing between a build and itself, and the count read back tells two from three', slow(), () => {
  const base = untuned650();
  assert.deepEqual(differing(base, base), []);
  // The record of VolumeUp at the device's own count reads 3, so a reading of 2 above is the tuning and not the reader.
  const volume = keyRecord(base, H650, PLASMA, 'VolumeUp');
  assert.notEqual(irSendsPerPress(base, recordAt(base, volume)), 2);
});

// The Harmony 350's device mode is not read by `deviceModeMaps`, so its record is found as the one of the plasma's
// group that differs, its group read off the device list.
test('on the Harmony 350 a tuned count lands in one record of the device\'s own, and nothing else moves', slow(), () => {

  const at = builtAt('h350-test');
  const base = unchanged('h350-test');
  const tunedBuild = configuration(tuned('h350-test', PLASMA, { VolumeUp: { copies: 2 } }), at);
  const changed = differing(base, tunedBuild);
  assert.equal(changed.length, 1, JSON.stringify(changed));
  const [volume] = changed as [number];
  assert.ok(recordsOfGroup(tunedBuild, groupOf(tunedBuild, PLASMA)).includes(volume));
  assert.equal(irSendsPerPress(tunedBuild, recordAt(tunedBuild, volume)), 2);
  assert.equal(irSendsPerPress(base, recordAt(base, volume)), 3);
  assert.deepEqual(tunedBuild.actionLists(), base.actionLists());

});

/** A document with the box's 3 sent as a step at the start of Plasma kijken, the activity whose devices hold the box. */
function withStartStep(json: Json): Json {

  const own = structuredClone(json);
  const activity = (own.activities as Json[]).find((one) => one.name === 'Plasma kijken')!;
  activity.start = [{ device: 'KPN', command: '3' }];

  return own;

}

/** What the check lists of a document, each problem's message, and what the build refuses it with. */
function listedAndRefused(json: Json, at: string): { listed: string[]; refused: string | undefined } {

  const listed = recipe
    .check(recipe.open(json))
    .filter((one) => one.message.includes('cannot be sent as stated'))
    .map((one) => one.message);
  let refused: string | undefined;
  try {
    // A refusal is thrown as the build throws it and nothing is kept of it; the controls, which build, are kept.
    builtConfiguration(json, { builtAt: at, record: false });
  } catch (error) {
    if (!(error instanceof ComposeError)) throw error;
    refused = error.message;
  }

  return { listed, refused };

}

test('what a record cannot hold is listed by the check and refused by the build, in the same words, before anything is composed', slow(), () => {

  const at = builtAt('h650-test');
  const cases: readonly (readonly [string, Json, RegExp])[] = [
    ['a lead in of a part of a microsecond', tuned('h650-test', PLASMA, { Info: { leadInMs: 0.0004 } }), /a lead in of 0\.0004 ms is finer than a remote stores a time/],
    ['a hold shorter than one press', tuned('h650-test', PLASMA, { Mute: { holdMs: 10 } }), /its code cannot be held for 10 ms: the hold is shorter than one press of it/],
    ['a command the device does not have', tuned('h650-test', PLASMA, { Teleport: { copies: 2 } }), /has no command called Teleport/],
    // The box's 1 is sent by the Radio sequence Plasma kijken's screen runs, written by the box's keys.
    ['a lead in on a command a sequence sends', tuned('h650-test', 'KPN', { 1: { leadInMs: 100 } }), /sequence Radio sends it on a Harmony 650, which sends a command in a sequence or an activity's steps as a copy/],
    // An activity's own step is composed as a sequence's step, so its command is sent as the same copy.
    ['a lead in on a command an activity\'s start sends', withStartStep(tuned('h650-test', 'KPN', { 3: { leadInMs: 100 } })), /activity Plasma kijken's steps at its start send it on a Harmony 650/],
    // VolumeUp's three frames take 308.165 ms from the first to the end of the last, and one repeat's frame 52.855 ms.
    ['a wait no longer than the press\'s frames', tuned('h650-test', PLASMA, { VolumeUp: { heldDelayMs: 308.165 } }), /cannot wait 308\.165 ms before a held key repeats: what one press of it sends takes 308\.165 ms from its first frame/],
    ['a pace no longer than one repeat\'s frames', tuned('h650-test', PLASMA, { VolumeUp: { heldPaceMs: 50 } }), /cannot repeat every 50 ms while its key is held: one repeat of it takes 52\.855 ms to send/],
    ['a pace of a part of a microsecond', tuned('h650-test', PLASMA, { VolumeUp: { heldPaceMs: 110.0004 } }), /a pace for a held key of 110\.0004 ms is finer than a remote stores a time/],
    // A pace of 200 seconds is past what the record of one code stores at all, whatever the code, so it is refused by
    // the range, which the sentence states.
    ['a pace past the range', tuned('h650-test', PLASMA, { VolumeUp: { heldPaceMs: 200000 } }), /a Harmony 650[A-Za-z ]* takes a pace for a held key from 0 to 134180 ms, and 200000 ms is given/],
    // Inside the range the code decides: a silence of 134 seconds is 4090 durations behind the frame's 99, more with
    // the closing one than this library's reader walks to find the end, said without a word about blocks.
    ['a pace too long to store with this code', tuned('h650-test', PLASMA, { VolumeUp: { heldPaceMs: 134000 } }), /what its code repeats while its key is held would take [0-9]+ bytes to store, and 8192 is the most this library stores for it and reads back/],
  ];
  // No sentence the check and the build say here holds the catalogue's notation of a code or the file format's words.
  const notForAPerson = /\(0x[0-9A-Fa-f]+\)|\bheld block\b|\bfirst block\b|\bR[0-9]+\b/;
  for (const [what, json, words] of cases) {
    const { listed, refused } = listedAndRefused(json, at);
    assert.equal(listed.length, 1, `${what}: ${JSON.stringify(listed)}`);
    assert.match(listed[0]!, words, what);
    assert.doesNotMatch(listed[0]!, notForAPerson, what);
    assert.equal(refused, listed[0], what);
  }

  // A pace on a command held for a time never reaches the check or the build: a hold excludes a held key's wait and
  // pace, and the reader refuses a document stating both.
  assert.throws(
    () => recipe.open(tuned('h650-test', PLASMA, { Mute: { holdMs: 1000, heldPaceMs: 200 } })),
    /command Mute's sending states a hold beside a pace for a held key: a command held for a time is sent once/,
  );

  // The controls, which are whole builds, so each model's are stated together in one document, every one on a command
  // of its own: were any of them listed or refused, the words would name its command.
  //
  // On the Harmony One, whose sequences and steps send the command's own record: a lead in on the box's 1, which the
  // Radio sequence sends, and one on its 3, which the start of Plasma kijken sends.
  const onTheOne = withStartStep(tuned('one-test', 'KPN', { 1: { leadInMs: 100 }, 3: { leadInMs: 100 } }));
  assert.deepEqual(listedAndRefused(onTheOne, builtAt('one-test')), { listed: [], refused: undefined });

  // On the Harmony 650: a lead in of whole microseconds; a lead in on the box's 4, a command of the device whose 3 the
  // start sends, which no sequence or step sends itself; and the boundary of the frames, a wait and a pace a
  // microsecond longer than them, a silence the block can hold.
  const onThe650 = withStartStep(tunedDevices('h650-test', {
    [PLASMA]: { Info: { leadInMs: 12.345 }, VolumeUp: { heldDelayMs: 308.166, heldPaceMs: 52.856 } },
    KPN: { 4: { leadInMs: 100 } },
  }));
  assert.deepEqual(listedAndRefused(onThe650, at), { listed: [], refused: undefined });

});

/**
 * A record's one block as its frames played: where each starts from the first, the block's length, and the last
 * frame's length, a frame ending at any silence over 10 ms.
 */
function heldBlock(c: Container, index: number): { frames: number; length: number; last: number } {

  const [once, held] = blocks(c, index);
  assert.equal(held, undefined, 'a command held for a time has no held block');
  const { starts, length } = frameStarts(once!);

  return {
    frames: starts.length,
    length,
    last: length - starts.at(-1)!,
  };

}

test('a hold is the least the remote sends and less than one frame more, on a code of each kind the test setups hold', slow(), () => {

  // The device, its key's word, the command, and what each hold reads back as, frames and microseconds. A second
  // is stated in the shared document that tunes each command once, two seconds in the one that states the second
  // value of each.
  const codes: readonly (readonly [string, string, string, Record<number, readonly [number, number]>])[] = [
    [PLASMA, 'VolumeMute', 'Mute', { 1000: [8, 1049081], 2000: [16, 2098161] }],
    ['Sony HT', 'VolumeUp', 'VolumeUp', { 1000: [23, 1035001], 2000: [45, 2025001] }],
    ['LG TV', 'VolumeUp', 'VolumeUp', { 1000: [10, 1078656], 2000: [19, 2049441] }],
  ];
  const builds: Record<string, Container> = { 1000: tuned650(), 2000: tunedOtherwise650() };
  for (const [device, word, command, holds] of codes) {
    for (const [hold, [frames, length]] of Object.entries(holds)) {
      const holdUs = Number(hold) * 1000;
      const c = builds[hold]!;
      const played = heldBlock(c, keyRecord(c, H650, device, word));
      assert.deepEqual([played.frames, played.length], [frames, length], `${device} ${command} held ${hold} ms`);
      assert.ok(played.length >= holdUs, `${device} ${command} lasts the hold`);
      assert.ok(played.length - played.last < holdUs, `${device} ${command} lasts less than one frame over the hold`);
    }
  }

  // The control: with nothing stated each of the three has a held block, so the one block above is the hold's.
  const base = untuned650();
  for (const [device, word] of codes) {
    assert.notEqual(blocks(base, keyRecord(base, H650, device, word))[1], undefined, `${device} untuned`);
  }

});

test('a count on a code with a short repeat frame is its frame and as many repeat frames, and reads back', slow(), () => {

  // The television's volume down, a `Toshiba 32 Bit` code: twice a press in the shared document that tunes each
  // command once, five times in the one that states the second value of each.
  const base = untuned650();
  const untuned = keyRecord(base, H650, 'LG TV', 'VolumeDown');
  assert.equal(irSendsPerPress(base, recordAt(base, untuned)), 1);
  assert.equal(frameStarts(blocks(base, untuned)[0]!).starts.length, 2);
  for (const [copies, c] of [[2, tuned650()], [5, tunedOtherwise650()]] as const) {
    const volume = keyRecord(c, H650, 'LG TV', 'VolumeDown');
    assert.equal(volume, untuned);
    assert.equal(irSendsPerPress(c, recordAt(c, volume)), copies);
    assert.equal(frameStarts(blocks(c, volume)[0]!).starts.length, 1 + copies, 'the frame once and a repeat frame per copy');
    // Of the television's records only this one and its volume up, which both documents hold for a time, differ.
    assert.deepEqual(differingOf(base, c, 'LG TV'), [untuned, keyRecord(c, H650, 'LG TV', 'VolumeUp')].sort((a, b) => a - b));
  }

});

test('on the Harmony 350 a held key\'s wait and pace land in one record of the device\'s own, and nothing else moves', slow(), () => {

  const at = builtAt('h350-test');
  const base = unchanged('h350-test');
  const tunedBuild = configuration(tuned('h350-test', PLASMA, { VolumeUp: HELD_TUNED.VolumeUp }), at);
  const changed = differing(base, tunedBuild);
  assert.equal(changed.length, 1, JSON.stringify(changed));
  const [volume] = changed as [number];
  assert.ok(recordsOfGroup(tunedBuild, groupOf(tunedBuild, PLASMA)).includes(volume));
  assert.equal(heldWait(tunedBuild, volume), 600000);
  assert.equal(heldPace(tunedBuild, volume), 200000);
  assert.equal(heldWait(base, volume), 382966);
  assert.equal(heldPace(base, volume), 127656);
  assert.deepEqual(tunedBuild.actionLists(), base.actionLists());

});
