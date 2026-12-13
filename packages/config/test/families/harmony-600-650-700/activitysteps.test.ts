/**
 * **An activity's extra steps built on the Harmony 600, 650 and 700**: a pause or a command of a device
 * of the document at its start, and the same at its end, `RecipeActivity.start` and `end`, built where Logitech's
 * compile of a Harmony 650 puts them, `reference/architectures/harmony-600-650-700/compiler.md`, "An activity's extra
 * steps", and made of the pieces a sequence is made of, `composeSequenceSends`.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **Where they go.** The Harmony 650 test setup of the references, `h650-test`, is built from nothing as it is and with
 *    TV kijken given a pause of three seconds and the KPN box's 7 at its start and the box's 3 at its end, the steps
 *    Logitech's compile holds. The start's are a list of their own, the pause one wait of 30 tenths for each of the
 *    activity's three devices in the order its start switches them on, then a call of a send list; the start calls it
 *    straight after its input writes and before the writes switching the four unused devices off, and picking the
 *    activity again calls it straight after the same input writes. The end's are the leave list's, the start variable
 *    written 1, a call of a send list, the start variable written 0. Read off the configuration, instruction by
 *    instruction, and held to the build without the steps, whose enter and resume lists are the same less the call, and
 *    whose leave handler is the null instruction.
 * 2. **A step sends what a sequence's step sends.** Each send list is the family's shape, a call of a delay step, the
 *    send and the box's quantity of 1, and the record it sends is the one block copy of the record the box's own key
 *    sends, `oneBlockCopy`, the copy a sequence sends, `FOUR_SLOT_SENDS.sequenceRecords`.
 * 3. **They read back.** The takeover's reader of a start and a leave list gives the pause and the two commands, by the
 *    numbers they spell, and the build without steps gives none: the reader and the composer meet on one run.
 * 4. **The rails.** A pause longer than 255 tenths, and steps too many for the action queue, are refused before anything
 *    is built in the words the toolkit's check lists them with, `activityStepRefusals`. The queue's model before the
 *    build gives the start's steps the number the queue's model reads off the built start: ten pauses of the three
 *    devices, 30 instructions, under the 8 the start still has to run, 38 of the 40; eleven, 41, are refused. Thirteen
 *    pauses at the end, inside the leave list's two writes, are 41 and refused.
 * 5. **Beyond what Logitech's software offers**, which no compile shows and no unit has run: a pause after the end's
 *    command, a wait per device in the leave list after the call; and a step running one of the activity's sequences, a
 *    call of a copy of the sequence's list, read back as a run of the commands and pauses the sequence runs, apart from the
 *    steps around it. The queue's model
 *    follows that call: a sequence of ten pauses and a command run from the start is 39 in both the model and the built
 *    start, and one of eleven is 42 in the model and refused.
 * 6. **A step to a device the activity does not use** is built as one to its own devices: a sequence on the screen and
 *    a step at the start of the setup cut to TV kijken send the Kodi's Stop, the start's step a send list of the
 *    family's shape sending the one block copy of the record the Kodi's own key sends, and both read back as the
 *    Kodi's code where the step stands. A screen entry already sends a command of any device of the document, and a
 *    sequence is a list of codes to the remote, so the check lists nothing for it.
 * 7. **A pause holds that device too**, after the activity's devices, `sequencePauseGroups`: a pause names a device to
 *    hold its next code back, and on a Harmony 600 a Kodi outside the activity got its Stop 335 ms after its Menu across
 *    a pause of half a second that named the activity's devices alone. Read off a sequence's list and a start's steps,
 *    the start's reaching the Kodi through a sequence it runs; the queue's model counts the Kodi's wait as the build
 *    writes it, 37 for eight pauses on both sides, and refuses nine, 41.
 *
 * **Scope.** Built for the Harmony 650, skin 72, whose reference this is; the Harmony 600 and 700 share the family, its
 * start and its sends, and no compile of theirs holding a step has been read, so the same placement is assumed there.
 * Read in configurations; no remote has been given a configuration with extra steps, so what the remote does with one is
 * not checked here.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import {
  activities, beginTakeover, buildFromRecipe, type Container, devices, parse, recipe, type Recipe,
} from '../../../src/node.ts';
import { deviceVariables, handlerSets, taggedList, type Instruction } from '../../../src/internal.ts';
import { oneBlockCopy } from '../../../src/compose/sequence.ts';
import { deviceKeypadLists } from '../../../src/compose/activityroles.ts';
import { irGroups } from '../../../src/infrared/ir.ts';
import { queueRun } from '../../../src/container/queue.ts';
import { ComposeError } from '../../../src/support/refusal.ts';
import { HANDLER_TAG_ENTER, HANDLER_TAG_LEAVE } from '../../../src/container/sections.ts';
import { HANDLER_TAG_RESUME } from '../../../src/shared/core.ts';
import { builtConfiguration } from '../../references/built.ts';
import { FOUR_SLOT_RECIPE_KEYS } from '../../../src/families/harmony-600-650-700/recipekeys.ts';
import {
  referenceBuilt, referenceCutTo, referenceDocument, sharedBuilt, sharedDocument,
} from '../../references/shared.ts';

const REFERENCES = new URL('../../references/', import.meta.url);
type Json = Record<string, any>;
const REFERENCE = (JSON.parse(readFileSync(new URL('references.json', REFERENCES), 'utf8')) as Json[])
  .find((one) => one.name === 'h650-test') as Json;
const BUILT_AT = REFERENCE.builtAt as string;

/** The steps Logitech's compile of the test setup's account holds for TV kijken, as the document states them. */
const START = [{ pause: 30 }, { device: 'KPN', command: '7' }];
const END = [{ device: 'KPN', command: '3' }];

/** The test setup with TV kijken given `start`, `end` and `more`, either step list left out where undefined. */
function withSteps(start: readonly Json[] | undefined, end: readonly Json[] | undefined, more: Json = {}): Json {

  const json = structuredClone(JSON.parse(readFileSync(new URL('h650-test.json', REFERENCES), 'utf8')) as Json);
  const tv = (json.activities as Json[]).find((one) => one.name === 'TV kijken')!;

  if (start !== undefined) tv.start = start;
  if (end !== undefined) tv.end = end;
  Object.assign(tv, more);

  return json;

}

/**
 * The configuration a document builds, our record left out, since it carries the document whole. Every build here
 * is one a test reads back, so each is made once and kept, `../../references/built.ts`.
 */
function configuration(json: Json): Container {
  return parse(builtConfiguration(json, { builtAt: BUILT_AT, record: false }).bytes);
}

/** TV kijken's handler lists, by the tag that runs each: its start, its leave list and picking it again. */
function handlers(c: Container): { start: number; leave: Instruction; resume: number } {

  const tv = activities(c).find((one) => one.name === 'TV kijken')!;
  const entries = taggedList(c, handlerSets(c)!.addresses[tv.set]!)!.entries;
  const of = (tag: number) => entries.find((one) => one.tag === tag)!;

  return {
    start: of(HANDLER_TAG_ENTER).operand,
    leave: { opcode: of(HANDLER_TAG_LEAVE).opcode, operand: of(HANDLER_TAG_LEAVE).operand },
    resume: of(HANDLER_TAG_RESUME).operand,
  };

}

/**
 * A list as words a person can check: a write by its variable's device and property, or `S` for the start variable and
 * `F` and `counter` by place; a wait and a send by the device's name; a call as `call` and the list it calls, or
 * `call *` where `numbered` is false, so two builds whose lists are numbered apart compare.
 */
function rendered(c: Container, list: number, numbered = true): string[] {

  const name = new Map(devices(c).map((one) => [one.group, (one.name ?? '?').replaceAll('_', ' ')]));
  const variable = new Map(deviceVariables(c).map((one) => [one.index, `${(one.device ?? '?').replaceAll('_', ' ')}.${one.property}`]));

  return (c.actionLists()![list] ?? []).map((one) => {
    if (one.opcode >= 0x80) return `${variable.get(one.opcode - 0x80) ?? `v${one.opcode - 0x80}`}=${one.operand}`;
    if (one.opcode === 0x7f) return numbered ? `call ${one.operand}` : 'call *';
    // A screen entered, by its mode's number, which like a list's differs between two builds that hold other screens.
    if (one.opcode === 0x7e && !numbered) return 'enter *';
    if (one.opcode === 0x7c) return `wait ${name.get(one.operand >> 8)} ${one.operand & 0xff}`;
    if (one.opcode === 0x7d) return `send ${name.get(one.operand >> 8)} ${one.operand & 0xff}`;
    return `${one.opcode.toString(16)}:${one.operand.toString(16)}`;
  });

}

/** The list a list calls at `at`. */
const called = (c: Container, list: number, at: number): number => {
  const one = c.actionLists()![list]![at]!;
  assert.equal(one.opcode, 0x7f, `list ${list} calls a list at ${at}`);
  return one.operand;
};

test('the start\'s steps are a list of their own the start calls after its inputs and before its switch offs, and picking the activity again after its inputs; the end\'s are the leave list\'s', slow(), () => {

  // Read off the Harmony 650's shared document of arranged screens, `shared/h650-arranged.json`, whose TV kijken
  // states these steps among what the document arranges, against the test setup as its reference builds it.
  const stated = (sharedDocument('h650-arranged') as Json).activities.find((one: Json) => one.name === 'TV kijken');
  assert.deepEqual([stated.start, stated.end], [START, END]);
  const c = parse(sharedBuilt('h650-arranged').bytes);
  const plain = parse(referenceBuilt('h650-test').bytes);
  const ours = handlers(c);
  const theirs = handlers(plain);

  // The start: the plain build's, with one call after the two input writes and before the four switch offs.
  const start = rendered(c, ours.start, false);
  assert.deepEqual(start.slice(2, 12), [
    'LG TV.Power=1', 'KPN.Power=1', 'Denon.Power=1', 'LG TV.Input=3', 'Denon.Input=0', 'call *',
    'Plasma.Power=0', 'Kodi.Power=0', 'Switch.Power=0', 'Sony HT.Power=0',
  ]);
  assert.deepEqual(start.filter((_, at) => at !== 7), rendered(plain, theirs.start, false));

  // Picking it again: the inputs and the same call, and otherwise the plain build's.
  const steps = called(c, ours.start, 7);
  const resume = rendered(c, ours.resume, false);
  assert.equal(called(c, ours.resume, 3), steps);
  assert.deepEqual(resume.slice(1, 4), ['LG TV.Input=3', 'Denon.Input=0', 'call *']);
  assert.deepEqual(resume.filter((_, at) => at !== 3), rendered(plain, theirs.resume, false));

  // The start's steps: the pause once per device of the activity, in the order its start switches them on, then the
  // box's 7.
  assert.deepEqual(rendered(c, steps, false), ['wait LG TV 30', 'wait KPN 30', 'wait Denon 30', 'call *']);

  // The end: the leave list's bracket around the box's 3, where the build without steps runs the null instruction.
  assert.deepEqual(theirs.leave, { opcode: 0, operand: 0 });
  assert.equal(ours.leave.opcode, 0x7f);
  assert.deepEqual(rendered(c, ours.leave.operand, false).map((one) => one.replace(/^v\d+/, 'S')), ['S=1', 'call *', 'S=0']);
  // The start variable it writes is the one the start brackets itself with.
  assert.equal(c.actionLists()![ours.leave.operand]![0]!.opcode, c.actionLists()![ours.start]![1]!.opcode);

  // Each command a send list of the family's shape, sending the one block copy of the box's own key's record at the
  // box's quantity, as a sequence's step does.
  const box = devices(c).find((one) => one.name === 'KPN')!.group!;
  const records = irGroups(c)![box]!.addresses;
  const keypad = deviceKeypadLists(c, box);
  const SCAN = { '7': 18, '3': 39 } as const;
  const copies: Record<string, number> = {};
  for (const [command, send] of [['7', called(c, steps, 3)], ['3', called(c, ours.leave.operand, 1)]] as const) {
    const body = c.actionLists()![send]!;
    assert.deepEqual(body.map((one) => one.opcode), [0x7f, 0x7d, 0x7c], command);
    assert.equal(body[2]!.operand, (box << 8) | 1, command);
    const own = c.actionLists()![keypad.get(SCAN[command])!]!.find((one) => one.opcode === 0x7d)!.operand & 0xff;
    assert.deepEqual(oneBlockCopy(c, records, own), { code: body[1]!.operand & 0xff }, command);
    assert.notEqual(own, body[1]!.operand & 0xff, `${command} sends a copy and not the key's own record`);
    copies[command] = body[1]!.operand & 0xff;
  }

  // Read back by the takeover's reader: the pause and the two commands, by the numbers they spell and by the place in
  // the box's group of the copy each send names, which the loop above read off the send itself; none on the plain build.
  const read = (from: Container) => beginTakeover(from).activities.find((one) => one.name === 'TV kijken')!;
  assert.deepEqual([copies['7'], copies['3']], [39, 40]);
  assert.deepEqual([read(c).start, read(c).end], [
    [{ pause: 30 }, { code: 39, device: 3, number: '20ffe817' }],
    [{ code: 40, device: 3, number: '20ffc837' }],
  ]);
  assert.deepEqual([read(plain).start, read(plain).end], [[], []]);

});

test('the action queue\'s model before the build gives the start\'s steps what the built start demands, and refuses one more pause, as it refuses a pause too long', slow(), () => {

  const pauses = (count: number): Json[] => Array.from({ length: count }, () => ({ pause: 1 }));

  // Ten pauses of the activity's three devices under the eight instructions the start still has to run: 38. The
  // check lists nothing and the build's own rail passes; read off the built start, the queue's model gives the same.
  const ten = withSteps(pauses(10), undefined);
  assert.deepEqual(recipe.check(recipe.open(ten as Recipe)).filter((one) => one.code === 'over-limit'), []);
  const c = configuration(ten);
  assert.equal(queueRun(c, handlers(c).start)?.peak, 38);

  // Eleven are 41, refused by the check and the build in one sentence, before anything is composed.
  const refusals: readonly (readonly [Json, string])[] = [
    [withSteps(pauses(11), undefined), 'activity TV kijken\'s steps at its start hold 41 instructions in a Harmony 650\'s action queue at once, which holds 40, so the remote would drop the rest: each pause takes one for every device of the activity'],
    // Thirteen at the end, inside the leave list's two writes, are 41 too.
    [withSteps(undefined, pauses(13)), 'activity TV kijken\'s steps at its end hold 41 instructions in a Harmony 650\'s action queue at once, which holds 40, so the remote would drop the rest: each pause takes one for every device of the activity'],
    [withSteps([{ pause: 256 }], undefined), 'activity TV kijken pauses for 256 tenths of a second at step 1 at its start, and one pause on a Harmony 650 waits at most 255 tenths, so a longer wait is two pauses'],
  ];
  for (const [json, message] of refusals) {
    const listed = recipe.check(recipe.open(json as Recipe)).filter((one) => one.code === 'over-limit');
    assert.deepEqual(listed.map((one) => one.message), [message]);
    assert.throws(() => buildFromRecipe(json, { builtAt: BUILT_AT, record: false }), (error: unknown) => error instanceof ComposeError && error.message === message);
  }

  // The control: twelve at the end are 38, and listed by nothing.
  assert.deepEqual(recipe.check(recipe.open(withSteps(undefined, pauses(12)) as Recipe)).filter((one) => one.code === 'over-limit'), []);

});

test('beyond what Logitech\'s software offers: a pause after the end\'s command, and a step running one of the activity\'s sequences, a call of a copy of its list, read back as a run of what it runs', slow(), () => {

  const overLimit = (json: Json): string[] => recipe
    .check(recipe.open(json as Recipe))
    .filter((one) => one.code === 'over-limit')
    .map((one) => one.message);
  const readBack = (c: Container) => {
    const tv = beginTakeover(c).activities.find((one) => one.name === 'TV kijken')!;
    return [tv.start, tv.end];
  };
  const bracketed = (c: Container, list: number): string[] => rendered(c, list, false).map((one) => one.replace(/^v\d+/, 'S'));
  // The place in its group of the record a send list sends, which a step read back names as its code.
  const sentCode = (c: Container, list: number): number => c.actionLists()![list]!.find((one) => one.opcode === 0x7d)!.operand & 0xff;

  // A pause after the end's command: a wait per device in the leave list's bracket after the call, read back as a pause.
  const paused = configuration(withSteps(undefined, [...END, { pause: 20 }]));
  assert.deepEqual(bracketed(paused, handlers(paused).leave.operand), [
    'S=1', 'call *', 'wait LG TV 20', 'wait KPN 20', 'wait Denon 20', 'S=0',
  ]);
  assert.equal(sentCode(paused, called(paused, handlers(paused).leave.operand, 1)), 39);
  assert.deepEqual(readBack(paused), [[], [{ code: 39, device: 3, number: '20ffc837' }, { pause: 20 }]]);

  // A sequence run at the start and at the end: each a call of a copy of the sequence's list of its own, which sends and
  // pauses as the sequence's key copy does, and is read back as a run of the commands and the pause it runs, apart
  // from the start's own pause.
  const zap = { name: 'Zap', steps: [{ device: 'KPN', command: '7' }, { pause: 5 }, { device: 'KPN', command: '3' }] };
  const json = withSteps([{ sequence: 'Zap' }, { pause: 10 }], [{ sequence: 'Zap' }], { sequences: [zap] });
  assert.deepEqual(overLimit(json), []);
  const c = configuration(json);
  const ours = handlers(c);
  const steps = called(c, ours.start, 7);
  assert.deepEqual(rendered(c, steps, false), ['call *', 'wait LG TV 10', 'wait KPN 10', 'wait Denon 10']);
  assert.equal(called(c, ours.resume, 3), steps);
  const atStart = called(c, steps, 0);
  const atEnd = called(c, ours.leave.operand, 1);
  assert.deepEqual(bracketed(c, ours.leave.operand), ['S=1', 'call *', 'S=0']);
  for (const copy of [atStart, atEnd]) {
    assert.deepEqual(rendered(c, copy, false), ['call *', 'wait LG TV 5', 'wait KPN 5', 'wait Denon 5', 'call *']);
  }
  assert.equal(new Set([steps, atStart, atEnd]).size, 3);
  // Both copies send the same two records, those the sequence's own copy sends.
  const [ZAP_7, ZAP_3] = [39, 40];
  const sent = [atStart, atEnd].map((copy) => [sentCode(c, called(c, copy, 0)), sentCode(c, called(c, copy, 4))]);
  assert.deepEqual(sent, [[ZAP_7, ZAP_3], [ZAP_7, ZAP_3]]);
  const zapped = [{ code: ZAP_7, device: 3, number: '20ffe817' }, { pause: 5 }, { code: ZAP_3, device: 3, number: '20ffc837' }];
  assert.deepEqual(readBack(c), [[{ runs: zapped }, { pause: 10 }], [{ runs: zapped }]]);

  // The queue's model follows the call into the copy: ten pauses and then a command, run from the start, are 39, the
  // start's eight under the copy's 31, and the built start demands the same; eleven are 42 and refused.
  const long = (count: number): Json => withSteps([{ sequence: 'Long' }], undefined, {
    sequences: [{ name: 'Long', steps: [...Array.from({ length: count }, () => ({ pause: 1 })), { device: 'KPN', command: '7' }] }],
  });
  assert.deepEqual(overLimit(long(11)), [
    'activity TV kijken\'s steps at its start hold 42 instructions in a Harmony 650\'s action queue at once, which holds 40, so the remote would drop the rest: each pause takes one for every device of the activity',
  ]);
  assert.deepEqual(overLimit(long(10)), []);
  const ten = configuration(long(10));
  assert.equal(queueRun(ten, handlers(ten).start)?.peak, 39);

});

test('a sequence on the screen and a step at the start send to a device of the document the activity does not use, as a screen entry does, each sending that device\'s code where the step stands', slow(), () => {

  // The Harmony 650's test setup cut to TV kijken, which switches on the LG TV, the box and the Denon, given a sequence
  // on its screen sending the Kodi's Stop, a pause and the box's 7, and the Kodi's Stop at its start. The cut keeps the
  // Kodi since the steps name it, and the activity does not use it: on these remotes a sequence is a list of codes, and
  // the remote does not ask whose a code is.
  const whole = referenceDocument('h650-test') as Recipe;
  const json = structuredClone(referenceCutTo({
    ...whole,
    activities: whole.activities.map((one) => (one.name !== 'TV kijken' ? one : {
      ...one,
      sequences: [{ name: 'Elders', steps: [{ device: 'Kodi', command: 'Stop' }, { pause: 5 }, { device: 'KPN', command: '7' }] }],
      screen: [...(one.screen ?? []), { sequence: 'Elders' }],
      start: [{ device: 'Kodi', command: 'Stop' }],
    })),
  }, ['TV kijken'])) as Json;
  const tv = (json.activities as Json[])[0]!;
  assert.deepEqual((tv.devices as Json[]).map((one) => one.device), ['LG TV', 'KPN', 'Denon']);
  assert.ok((json.devices as Json[]).some((one) => one.name === 'Kodi'));

  // The check lists nothing, and the build takes it.
  const errors = recipe
    .check(recipe.open(json as Recipe))
    .filter((one) => one.severity === 'error')
    .map((one) => one.message);
  assert.deepEqual(errors, []);
  const c = configuration(json);

  // The start calls its steps after its inputs and before it switches the Kodi off; the step is a send list of the
  // family's shape, sending at the Kodi's quantity the one block copy of the record the Kodi's own Stop key sends, as a
  // step to one of the activity's devices sends its device's.
  const start = handlers(c).start;
  assert.deepEqual(rendered(c, start, false).slice(2, 9), [
    'LG TV.Power=1', 'KPN.Power=1', 'Denon.Power=1', 'LG TV.Input=3', 'Denon.Input=0', 'call *', 'Kodi.Power=0',
  ]);
  const kodi = devices(c).find((one) => one.name === 'Kodi')!.group!;
  const send = c.actionLists()![called(c, called(c, start, 7), 0)]!;
  assert.deepEqual(send.map((one) => one.opcode), [0x7f, 0x7d, 0x7c]);
  assert.equal(send[1]!.operand >> 8, kodi);
  assert.equal(send[2]!.operand, (kodi << 8) | 1);
  const stopKey = deviceKeypadLists(c, kodi).get(FOUR_SLOT_RECIPE_KEYS.scanOf('Stop')!)!;
  const own = c.actionLists()![stopKey]!.find((one) => one.opcode === 0x7d)!.operand & 0xff;
  const copy = send[1]!.operand & 0xff;
  assert.deepEqual(oneBlockCopy(c, irGroups(c)![kodi]!.addresses, own), { code: copy });

  // Read back by the takeover's reader: the start's step and the screen's sequence each send the Kodi's Stop, and the
  // sequence then pauses and sends the box's 7, each by the device's group and the number its code spells.
  const box = devices(c).find((one) => one.name === 'KPN')!.group!;
  const kodiStop = { device: kodi, number: '77e1a0e9', code: copy };
  const read = beginTakeover(c).activities.find((one) => one.name === 'TV kijken')!;
  assert.deepEqual(read.start, [kodiStop]);
  assert.ok(typeof read.screen !== 'string', 'the activity\'s screen is read');
  const elders = read.screen.find((one) => one.label === 'Elders');
  assert.deepEqual(elders?.steps.map((one) => ('pause' in one ? one : { device: one.device, number: one.number })), [
    { device: kodi, number: '77e1a0e9' },
    { pause: 5 },
    { device: box, number: '20ffe817' },
  ]);

});

test('a pause holds a device outside the activity that the steps send to, after the activity\'s devices, in a sequence and at the start, and the queue\'s model counts it as the build writes it', slow(), () => {

  // Why: a `0x7C` holds back only the next code to the device it names, so a pause naming the activity's devices alone
  // holds nothing for a device outside it. On a Harmony 600 a sequence of a Kodi's Menu, half a second and its Stop, on
  // an activity the Kodi is not in, sent the Stop 335 ms after the Menu. The Harmony 650's test setup cut to TV kijken,
  // the LG TV, the box and the Denon, is built by the same family: its screen given a sequence of the Kodi's Stop,
  // eight pauses of a tenth and the Kodi's Stop again, and its start one of the Kodi's Stop alone run before a pause of
  // three tenths, so the start's pause reaches the Kodi only through the sequence it calls.
  const withKodi = (pauses: number): Json => {

    const whole = referenceDocument('h650-test') as Recipe;
    const stop = { device: 'Kodi', command: 'Stop' };

    return structuredClone(referenceCutTo({
      ...whole,
      activities: whole.activities.map((one) => (one.name !== 'TV kijken' ? one : {
        ...one,
        sequences: [
          { name: 'Elders', steps: [stop, ...Array.from({ length: pauses }, () => ({ pause: 1 })), stop] },
          { name: 'Stop', steps: [stop] },
        ],
        screen: [...(one.screen ?? []), { sequence: 'Elders' }],
        start: [{ sequence: 'Stop' }, { pause: 3 }],
      })),
    }, ['TV kijken'])) as Json;

  };
  const c = configuration(withKodi(8));

  // Every pause names the activity's three devices in the order its start switches them on, as Logitech's compiles
  // do, and then the Kodi: the sequence's eight, and the start's after the call of the sequence that sends to it. A
  // device's name in the configuration spells a space as `_`.
  const lg = devices(c).find((one) => one.name === 'LG_TV')!.group!;
  // The sequence's list, a call and then a wait of a tenth on the LG TV: a device's delay list waits on its own.
  const elders = c.actionLists()!.findIndex((list) => list[0]?.opcode === 0x7f
    && list[1]?.opcode === 0x7c
    && list[1].operand === ((lg << 8) | 1));
  const tenth = ['wait LG TV 1', 'wait KPN 1', 'wait Denon 1', 'wait Kodi 1'];
  assert.deepEqual(rendered(c, elders, false), ['call *', ...Array.from({ length: 8 }, () => tenth).flat(), 'call *']);
  const steps = called(c, handlers(c).start, 7);
  assert.deepEqual(rendered(c, steps, false), ['call *', 'wait LG TV 3', 'wait KPN 3', 'wait Denon 3', 'wait Kodi 3']);

  // Read back by the takeover's reader, a run of one wait over four devices being one pause: the start's sequence and
  // its pause, and the screen's sequence of the Stop, eight pauses and the Stop.
  const kodi = devices(c).find((one) => one.name === 'Kodi')!.group!;
  const read = beginTakeover(c).activities.find((one) => one.name === 'TV kijken')!;
  const plain = (all: readonly Json[]): Json[] => all.map((one) => {
    if ('pause' in one) return one;
    return 'runs' in one ? { runs: plain(one.runs) } : { device: one.device, number: one.number };
  });
  const kodiStop = { device: kodi, number: '77e1a0e9' };
  assert.deepEqual(plain(read.start as Json[]), [{ runs: [kodiStop] }, { pause: 3 }]);
  assert.ok(typeof read.screen !== 'string', 'the activity\'s screen is read');
  assert.deepEqual(plain(read.screen.find((one) => one.label === 'Elders')!.steps as Json[]), [
    kodiStop,
    ...Array.from({ length: 8 }, () => ({ pause: 1 })),
    kodiStop,
  ]);

  // The queue's model before the build counts the Kodi's wait in each pause, as the build writes it: eight pauses are 37
  // of the 40, read off the built list too, and nine are 41, refused by the check and the build in one sentence before
  // anything is composed. Counted over the activity's three devices alone, nine would be 32 and let through.
  assert.equal(queueRun(c, elders)?.peak, 37);
  const nine = withKodi(9);
  const message = 'activity TV kijken\'s sequence Elders holds 41 instructions in a Harmony 650\'s action queue at once, '
    + 'which holds 40, so the remote would drop the rest: each pause takes one for every device of the activity and for '
    + 'every other device the sequence sends to';
  const listed = recipe.check(recipe.open(nine as Recipe)).filter((one) => one.code === 'over-limit');
  assert.deepEqual(listed.map((one) => one.message), [message]);
  assert.throws(
    () => buildFromRecipe(nine, { builtAt: BUILT_AT, record: false }),
    (error: unknown) => error instanceof ComposeError && error.message === message,
  );

});
