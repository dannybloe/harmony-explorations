/**
 * **A channel an activity tunes at its start, sent the way the device's channel tuning says**, built on the Harmony One
 * and on the Harmony 600, 650, 665 and 700 by the shared composer, `shared/channels.ts`: matrix lines S40, a channel
 * tuned at an activity's start, and S32, channel numbers tuned as configured.
 *
 * **What is claimed, and why each is believed.**
 *
 * 1. **The toolkit's check and the build agree**: TV kijken given a pause and the KPN box's channel 12 at its start,
 *    stated through the toolkit, lists nothing as not built and no error the document without them does not list, and
 *    the build takes it; and so with the KPN's channel tuning stated in the document over the catalogue's.
 * 2. **The start tunes the channel as Logitech's compiles tune a favourite**, read back off the built file: the list
 *    the start's steps call loads 12 and hands it to base slot 16's record 0, `7A 000C` and `1F F300`, as the favourite
 *    lists of Logitech's Harmony One and Harmony 650 compiles do. The list calling it is the one holding the start's
 *    pause, one wait per device, which the takeover reads as TV kijken's start.
 * 3. **The record is the device's, in the shape those compiles give theirs**: one record, base, first instruction and
 *    prefix zero, three identical digit tables at three addresses, each digit's entry a call of a list sending the code
 *    the KPN's own key for that digit sends, read off its device map. With no channel tuning stated, the catalogue
 *    states none for this box: a minimum of no digits, no last instruction, and the family's flags, 4 on the Harmony
 *    One and 0 on the Harmony 600 family, as on the KPN's record in each family's compiles.
 * 4. **A stated channel tuning is what the record holds**: three fixed digits and a finish of Select give a minimum of
 *    3, the record the firmware pads a channel to with zeros, and a last instruction calling a list that sends the code
 *    the KPN's own Select key sends, as the Sony television's Select and the LG television's OK are called on
 *    Logitech's compiles; the flags 4, as the LG's record's on a Harmony 650 compile.
 * 5. **A channel with a leading zero is spelled out**, as Logitech's Harmony One compile spells its 07: no record and
 *    no number handed over, a list calling the lists the KPN's own 0 and 7 keys send.
 * 6. **What is not built is refused alike by the check and the build**: a channel with a leading zero through a device
 *    whose tuning finishes, a tuning sending something before the digits, and a channel of 0; and on the Harmony 350,
 *    whose build tunes no channel at an activity's start, the step is listed as not built.
 *
 * **Scope.** The test setups of the Harmony One and of the Harmony 600, 650, 665 and 700, each cut to TV kijken, read in
 * configurations built here; no remote is involved. What the remote sends from the record is the firmware's,
 * `reference/config-format/state.md`, and a bench run is what hears it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { slow } from '@freeharmony-sdk/lab';
import '../../src/support/resources.node.ts';
import { beginTakeover, buildFromRecipe, parse, recipe, type Recipe } from '../../src/node.ts';
import type { Container } from '../../src/index.ts';
import { numberSenders } from '../../src/container/tables.ts';
import { devices, infraredCodesPerList } from '../../src/inventory/inventory.ts';
import type { TakeoverKey } from '../../src/recipe/takeover.ts';
import { referenceCutTo } from '../references/shared.ts';

const FOLDER = fileURLToPath(new URL('../references/', import.meta.url));
const INDEX = JSON.parse(readFileSync(join(FOLDER, 'references.json'), 'utf8')) as { name: string; builtAt?: string }[];

/** The references of the compiled families that tune a channel, with the flags each family's record of no tuning has. */
const COMPILED = [
  ['one-test', 4],
  ['h650-test', 0],
  ['h600-five', 0],
  ['h665-test', 0],
  ['h700-test-bright', 0],
] as const;

/** When a reference was built, the moment its builds here are made at. */
const builtAtOf = (name: string): string => INDEX.find((one) => one.name === name)!.builtAt!;

/** A reference cut to TV kijken, opened, so every device and activity has its id. */
function cut(name: string): Recipe {

  const json = JSON.parse(readFileSync(join(FOLDER, `${name}.json`), 'utf8')) as Recipe;

  return recipe.open(referenceCutTo(json, ['TV kijken']));

}

/** The id of a device of `document` by its name. */
const idOf = (document: Recipe, name: string): string => document.devices.find((one) => one.name === name)!.id!;

/** `document` with TV kijken pausing a second and tuning the KPN box to `channel` at its start, through the toolkit. */
function tuning(document: Recipe, channel: string): Recipe {

  const activity = document.activities.find((one) => one.name === 'TV kijken')!;

  return recipe.setActivity(document, activity.id!, {
    start: [
      { pause: 10 },
      { device: idOf(document, 'KPN'), channel },
    ],
  }).document;

}

/** `document` with the KPN box's channel tuning stated: three fixed digits, then Select. */
function tuned(document: Recipe): Recipe {
  return recipe.setDevice(document, idOf(document, 'KPN'), {
    channelTuning: {
      fixedDigits: 3,
      finish: [{ kind: 'send', command: 'Select' }],
    },
  }).document;
}

/** The messages `check` lists as errors, and those it lists as not built. */
function checked(document: Recipe): { errors: string[]; unbuilt: string[] } {

  const listed = recipe.check(document);

  return {
    errors: listed.filter((one) => one.severity === 'error').map((one) => one.message),
    unbuilt: listed.filter((one) => one.code === 'not-built').map((one) => one.message),
  };

}

/** A build of `document`, our record left out. */
function built(document: Recipe, builtAt: string): Container {

  const made = buildFromRecipe(document, { builtAt, record: false });
  assert.equal(made.kind, 'configuration');

  return parse((made as { bytes: Uint8Array }).bytes);

}

/**
 * What the KPN box's own key `word` sends in its device mode, as a code of its group, read by the takeover: the key by
 * Logitech's word for it, `Number0` to `Number9` and `Select`, since the Harmony One's device map calls the command
 * on the Select key OK.
 */
function keyCode(c: Container, word: string): { group: number; code: number } {

  const takeover = beginTakeover(c);
  const kpn = takeover.devices.find((one) => one.name === 'KPN')!;
  const group = devices(c).find((one) => one.name === 'KPN')!.group;
  const key = (kpn.keys as readonly TakeoverKey[]).find((one) => one.key === word);
  const step = key?.steps[0];
  const code = step !== undefined && 'code' in step ? step.code : undefined;

  if (group === undefined || code === undefined) throw new Error(`the KPN's own ${word} key sends no code of its group`);

  return { group, code };

}

/** Everything the claims read off one build: the record, the channel's list and its caller, and the start's pause. */
function readBack(c: Container) {

  const senders = numberSenders(c)!.records;
  const lists = c.actionLists()!;
  const sent = infraredCodesPerList(c);
  const channelLists = lists.flatMap((body, index) => (body.length === 2
    && body[0]!.opcode === 0x7a
    && body[1]!.opcode === 0x1f
    && body[1]!.operand >> 8 === 0xf3 ? [index] : []));
  const callers = lists.flatMap((body, index) => (body.some((one) => one.opcode === 0x7f
    && channelLists.includes(one.operand)) ? [index] : []));
  const start = beginTakeover(c).activities.find((one) => one.name === 'TV kijken')!.start;

  return { senders, lists, sent, channelLists, callers, start };

}

for (const [name, untunedFlags] of COMPILED) {

  test(`the ${name} reference cut to TV kijken tuning the KPN box to channel 12 at its start: the check lists nothing, the start hands 12 to the KPN's number sender, and its digits are its own keys'`, slow(), () => {

    const before = cut(name);
    const after = tuning(before, '12');

    // 1. Nothing not built, and no error the document without the steps does not have.
    assert.deepEqual(checked(after).unbuilt, [], name);
    assert.deepEqual(checked(after).errors, checked(before).errors, name);

    const c = built(after, builtAtOf(name));
    const read = readBack(c);

    // 2. One list loads 12 and hands it to record 0; one list calls it, the start's, which waits per device first.
    assert.equal(read.channelLists.length, 1, name);
    assert.deepEqual(read.lists[read.channelLists[0]!], [
      { opcode: 0x7a, operand: 12 },
      { opcode: 0x1f, operand: 0xf300 },
    ], name);
    assert.equal(read.callers.length, 1, name);
    const caller = read.lists[read.callers[0]!]!;
    assert.deepEqual(caller.at(-1), { opcode: 0x7f, operand: read.channelLists[0] }, name);
    assert.ok(caller.slice(0, -1).every((one) => one.opcode === 0x7c && (one.operand & 0xff) === 10), name);
    assert.deepEqual(read.start, [{ pause: 10 }], name);

    // 3. The KPN's record: no tuning, so no minimum and no last instruction, the family's flags, and every digit the
    //    code its own key sends.
    assert.equal(read.senders.length, 1, name);
    const record = read.senders[0]!;
    assert.equal(record.flags, untunedFlags, name);
    assert.equal(record.base, 0, name);
    assert.equal(record.digits, 0, name);
    for (const zero of [record.prologue, record.epilogue, record.prefix]) assert.deepEqual(zero, { opcode: 0, operand: 0 }, name);
    assert.equal(new Set(record.tables.map((one) => one.address)).size, 3, name);
    for (const table of record.tables) assert.deepEqual(table.instructions, record.tables[0]!.instructions, name);
    record.tables[0]!.instructions.forEach((one, digit) => {
      assert.equal(one.opcode, 0x7f, `${name} digit ${digit}`);
      assert.deepEqual(read.sent.get(one.operand), [keyCode(c, `Number${digit}`)], `${name} digit ${digit}`);
    });

  });

  test(`the same with the KPN's channel tuning stated, three fixed digits and then Select: the check lists nothing, and the record holds a minimum of 3 and calls what the KPN's Select key sends last`, slow(), () => {

    const before = tuning(cut(name), '12');
    const after = tuned(before);

    assert.deepEqual(checked(after).unbuilt, [], name);
    assert.deepEqual(checked(after).errors, checked(before).errors, name);

    const c = built(after, builtAtOf(name));
    const read = readBack(c);

    // 4. Still one record and one channel list; the record's minimum and last instruction are the stated tuning's, and
    //    its flags those of a device whose tuning states something.
    assert.equal(read.senders.length, 1, name);
    assert.equal(read.channelLists.length, 1, name);
    const record = read.senders[0]!;
    assert.equal(record.flags, 4, name);
    assert.equal(record.digits, 3, name);
    assert.equal(record.epilogue.opcode, 0x7f, name);
    assert.deepEqual(read.sent.get(record.epilogue.operand), [keyCode(c, 'Select')], name);
    for (const zero of [record.prologue, record.prefix]) assert.deepEqual(zero, { opcode: 0, operand: 0 }, name);

  });

}

test('a channel with a leading zero through the KPN box, whose tuning states nothing, is spelled out: no record, and a list calling what its own keys 0 and 7 send', slow(), () => {

  for (const name of ['one-test', 'h650-test']) {

    const document = tuning(cut(name), '07');
    assert.deepEqual(checked(document).unbuilt, [], name);

    const c = built(document, builtAtOf(name));
    const read = readBack(c);

    // No record and no number handed over: the channel is the KPN's 0 and then its 7, as `calibration_favzero`'s 07 is.
    assert.equal(read.senders.length, 0, name);
    assert.equal(read.channelLists.length, 0, name);
    const spelled = read.lists.flatMap((body, index) => (body.length === 2 && body.every((one) => one.opcode === 0x7f)
      && body.every((one) => (read.sent.get(one.operand) ?? []).length === 1) ? [index] : []));
    const sending = spelled.map((index) => read.lists[index]!.map((one) => read.sent.get(one.operand)![0]));
    assert.deepEqual(sending.filter((one) => JSON.stringify(one) === JSON.stringify([keyCode(c, 'Number0'), keyCode(c, 'Number7')])).length, 1, name);

  }

});

/** The first message of `document`'s check that the build refuses with too, and the build's own refusal. */
function refusedAlike(document: Recipe, builtAt: string): void {

  const { errors } = checked(document);
  assert.ok(errors.length > 0, 'the check lists an error');
  assert.throws(() => buildFromRecipe(document, { builtAt, record: false }), (error: Error) => {
    assert.equal(error.message, errors[0]);
    return true;
  });

}

test('what is not built is refused by the check and the build in the same words: a leading zero through a tuned device, a tuning with a start, and a channel of 0', () => {

  for (const name of ['one-test', 'h650-test']) {

    const builtAt = builtAtOf(name);
    const document = cut(name);

    // 6. A leading zero is spelled out, and no compile spells one for a device whose tuning finishes.
    const spelled = tuned(tuning(document, '07'));
    assert.match(checked(spelled).errors[0] ?? '', /leading zero/, name);
    refusedAlike(spelled, builtAt);

    // A tuning sending something before the digits, which no compile holds.
    const started = recipe.setDevice(tuning(document, '12'), idOf(document, 'KPN'), {
      channelTuning: { start: [{ kind: 'send', command: 'Exit' }] },
    }).document;
    assert.match(checked(started).errors[0] ?? '', /before the digits/, name);
    refusedAlike(started, builtAt);

    // A channel of 0, in no compile.
    const zero = tuning(document, '0');
    assert.match(checked(zero).errors[0] ?? '', /channel of 0/, name);
    refusedAlike(zero, builtAt);

  }

});

test('the Harmony 350 tunes no channel at an activity\'s start: the check lists the step as not built', () => {

  const json = JSON.parse(readFileSync(join(FOLDER, 'h350-test.json'), 'utf8')) as Recipe;
  const document = recipe.open(json);
  const activity = document.activities[0]!;
  const kpn = document.devices.find((one) => one.name === 'KPN');
  assert.ok(kpn !== undefined);

  const stepped = recipe.setActivity(document, activity.id!, { start: [{ device: kpn.id!, channel: '12' }] }).document;

  assert.ok(checked(stepped).unbuilt.some((one) => /tuning the channel 12/.test(one)), checked(stepped).unbuilt.join('; '));

});
