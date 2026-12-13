/**
 * **An activity's extra steps built on the Harmony One**: a pause, a command of a device of the document
 * or one of the activity's own sequences, at its start and at its end, `RecipeActivity.start` and `end`, built
 * where Logitech's compile of a Harmony One puts the first two, `reference/architectures/harmony-one/compiler.md`, "An
 * activity's extra steps", and made of the pieces a sequence is made of.
 *
 * **What is read.** The Harmony One's shared document of keys, screens and activities arranged by hand,
 * `test/references/shared/one-arranged.json`, built once for every test that reads it, and the test setup it is made
 * from as its reference builds it, `one-test`, which states no step. Three activities of the document carry the cases,
 * each its own: TV kijken a pause of three seconds and the KPN box's 7 at its start and the box's 3 at its end, the
 * steps Logitech's compile of a Harmony One holds; Film kijken the Kodi's Stop and a pause of two seconds at its end;
 * Plasma kijken a step running its sequence Radio and a pause at its start, and a step running its sequence Zap at its
 * end. The limits of the action queue are counts no person would state, so those builds are this file's own, of the
 * test setup cut to TV kijken and its three devices, `referenceCutTo`.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **Where they go.** TV kijken's start's steps are a list of their own, the pause one wait of 30 tenths for each of
 *    the activity's three devices in the order its start switches them on, then a call of a send list; the start calls
 *    it straight after its input writes and before the writes switching the four unused devices off, and picking the
 *    activity again runs the start whole, as it does without steps. The end's are the leave list's, the cancel of every
 *    timer and then a call of a send list. Read off the configuration, instruction by instruction, and held to the
 *    reference's build, whose start is the same less the call and whose leave handler is the null instruction.
 * 2. **A step sends what a sequence's step sends on the Harmony One**: the list the box's key runs in device mode, the
 *    send of the key's own record and its quantity, `ONE_SENDS.sequenceRecords`, where Logitech's compile sends a one
 *    block copy opening with a silence. So the records differ from the compile's, which the reference says.
 * 3. **They read back.** The takeover's reader of a start and a leave list gives the pause and the two commands, by the
 *    numbers they spell, and the build without steps gives none.
 * 4. **The rails.** A pause longer than 255 tenths, and steps too many for the action queue, are refused before anything
 *    is built in the words the toolkit's check lists them with, `activityStepRefusals`. The queue's model before the
 *    build gives the start's steps the number the queue's model reads off the built start. On the setup cut to TV
 *    kijken, whose start has no other device to switch off: twelve pauses of the three devices, 36 instructions, under
 *    the 3 the start still has to run, 39 of the 40; thirteen, 42, are refused. Thirteen pauses at the end, after the
 *    leave list's cancel, are 40 and pass; fourteen, 43, are refused.
 * 5. **Beyond what Logitech's software offers**, which no compile shows and no unit has run: a pause after the end's
 *    command, a wait per device in the leave list after the call; and a step running one of the activity's sequences, a
 *    call of a copy of the sequence's list, read back as a run of the commands and pauses the sequence runs, apart from the
 *    steps around it. The copy is the step's own: the sequence Radio, which Plasma kijken's Info key runs too, is
 *    another list at its start than on that key, holding the same. The queue's model follows that call: on the cut
 *    setup a sequence of twelve pauses and a command run from the start is 40 in both the model and the built start,
 *    and one of thirteen is 43 in the model and refused.
 * 6. **A step to a device the activity does not use** is built as one to its own devices: a sequence on the screen
 *    and a step at the start of the setup cut to TV kijken send the Kodi's Stop, the start's step a call of the list
 *    the Kodi's own key runs, and both read back as the Kodi's code where the step stands. A screen entry already sends
 *    a command of any device of the document, and a sequence is a list of codes to the remote, so the check lists
 *    nothing for it.
 *
 * **Scope.** Built for the Harmony One, skin 54, whose reference this is. Read in configurations; no remote has been given
 * a configuration with extra steps, so what the remote does with one is not checked here.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import {
  activities, beginTakeover, type Container, devices, parse, recipe, type Recipe,
} from '../../../src/node.ts';
import { deviceVariables, handlerSets, taggedList, type Instruction } from '../../../src/internal.ts';
import { deviceKeypadLists } from '../../../src/compose/activityroles.ts';
import { queueRun } from '../../../src/container/queue.ts';
import { ComposeError } from '../../../src/support/refusal.ts';
import { HANDLER_TAG_ENTER, HANDLER_TAG_LEAVE } from '../../../src/container/sections.ts';
import { HANDLER_TAG_RESUME } from '../../../src/shared/core.ts';
import { ONE_RECIPE_KEYS } from '../../../src/families/harmony-one/recipekeys.ts';
import { builtConfiguration } from '../../references/built.ts';
import {
  choicesIn, referenceBuilt, referenceCutTo, referenceDocument, sharedBuilt, sharedDocument,
} from '../../references/shared.ts';

const REFERENCES = new URL('../../references/', import.meta.url);
type Json = Record<string, any>;
const REFERENCE = (JSON.parse(readFileSync(new URL('references.json', REFERENCES), 'utf8')) as Json[])
  .find((one) => one.name === 'one-test') as Json;
const BUILT_AT = REFERENCE.builtAt as string;

/** The steps Logitech's compile of a Harmony One holds for TV kijken, as the shared document states them. */
const START = [{ pause: 30 }, { device: 'KPN', command: '7' }];
const END = [{ device: 'KPN', command: '3' }];

/** The scans of the box's keys 7 and 3 on the Harmony One, `Number7` and `Number3`. */
const SCAN = { '7': 39, '3': 24 } as const;

/** A build parsed once for the tests of this file, which only read it. */
const PARSED = new Map<string, Container>();

function parsedOnce(name: string, bytes: () => Uint8Array): Container {

  let container = PARSED.get(name);
  if (container === undefined) PARSED.set(name, container = parse(bytes()));

  return container;

}

/** The shared document of keys, screens and activities arranged by hand, built: the steps of three activities. */
const arranged = (): Container => parsedOnce('one-arranged', () => sharedBuilt('one-arranged').bytes);

/** The test setup as its reference builds it, which states no step. */
const unarranged = (): Container => parsedOnce('one-test', () => referenceBuilt('one-test').bytes);

/** What the shared document states of an activity, by its name. */
function stated(name: string): Json {

  const document = sharedDocument('one-arranged') as Json;
  const found = (document.activities as Json[]).find((one) => one.name === name);

  assert.ok(found !== undefined, `the shared document holds the activity ${name}`);

  return found;

}

/**
 * The test setup cut to TV kijken and its three devices, with that activity given `start`, `end` and `more`, either
 * step list left out where undefined: the document for the action queue's limits, which count instructions and so need
 * no device the activity does not use.
 */
function withSteps(start: readonly Json[] | undefined, end: readonly Json[] | undefined, more: Json = {}): Json {

  const json = structuredClone(referenceCutTo(referenceDocument('one-test') as Recipe, ['TV kijken'])) as Json;
  const tv = (json.activities as Json[])[0]!;

  if (start !== undefined) tv.start = start;
  if (end !== undefined) tv.end = end;
  Object.assign(tv, more);

  return json;

}

/**
 * The configuration a document builds, our record left out, since it carries the document whole. Made once and kept,
 * `../../references/built.ts`: a build that is refused is thrown as the build throws it and nothing is kept of it.
 */
function configuration(json: Json): Container {
  return parse(builtConfiguration(json, { builtAt: BUILT_AT, record: false }).bytes);
}

/** An activity's handler lists, by the tag that runs each: its start, its leave list and picking it again. */
function handlers(c: Container, name = 'TV kijken'): { start: number; leave: Instruction; resume: number } {

  const activity = activities(c).find((one) => one.name === name)!;
  const entries = taggedList(c, handlerSets(c)!.addresses[activity.set]!)!.entries;
  const of = (tag: number) => entries.find((one) => one.tag === tag)!;

  return {
    start: of(HANDLER_TAG_ENTER).operand,
    leave: { opcode: of(HANDLER_TAG_LEAVE).opcode, operand: of(HANDLER_TAG_LEAVE).operand },
    resume: of(HANDLER_TAG_RESUME).operand,
  };

}

/**
 * A list as words a person can check: a write by its variable's device and property, or `v` and its number; a wait
 * and a send by the device's name; a call as `call *`, so two builds whose lists are numbered apart compare; anything
 * else as its opcode and operand.
 */
function rendered(c: Container, list: number): string[] {

  const name = new Map(devices(c).map((one) => [one.group, (one.name ?? '?').replaceAll('_', ' ')]));
  const variable = new Map(deviceVariables(c).map((one) => [one.index, `${(one.device ?? '?').replaceAll('_', ' ')}.${one.property}`]));

  return (c.actionLists()![list] ?? []).map((one) => {
    if (one.opcode >= 0x80) return `${variable.get(one.opcode - 0x80) ?? `v${one.opcode - 0x80}`}=${one.operand}`;
    if (one.opcode === 0x7f) return 'call *';
    if (one.opcode === 0x7c) return `wait ${name.get(one.operand >> 8)} ${one.operand & 0xff}`;
    if (one.opcode === 0x7d) return `send ${name.get(one.operand >> 8)}`;
    return `${one.opcode.toString(16)}:${one.operand.toString(16)}`;
  });

}

/** The list a list calls at `at`. */
const called = (c: Container, list: number, at: number): number => {
  const one = c.actionLists()![list]![at]!;
  assert.equal(one.opcode, 0x7f, `list ${list} calls a list at ${at}`);
  return one.operand;
};

/** The place in its group of the record a send list sends, which a step read back names as its code. */
const sentCode = (c: Container, list: number): number => c.actionLists()![list]!.find((one) => one.opcode === 0x7d)!.operand & 0xff;

/** An activity's start and end as the takeover reads them. */
const readBack = (c: Container, name = 'TV kijken') => {
  const activity = beginTakeover(c).activities.find((one) => one.name === name)!;
  return [activity.start, activity.end];
};

/** The list a device's own key runs in device mode, by the device's name and Logitech's word for the key. */
function keyList(c: Container, device: string, word: string): number {

  const group = devices(c).find((one) => one.name === device)!.group!;
  const list = deviceKeypadLists(c, group).get(ONE_RECIPE_KEYS.scanOf(word)!);
  assert.ok(list !== undefined, `${device}'s ${word} key runs a list`);

  return list;

}

/** What the check lists over the action queue's limits, by its words. */
const overLimit = (json: Json): string[] => recipe
  .check(recipe.open(json as Recipe))
  .filter((one) => one.code === 'over-limit')
  .map((one) => one.message);

test('the start\'s steps are a list of their own the start calls after its inputs and before its switch offs; the end\'s are the leave list\'s, after the cancel of every timer', slow(), () => {

  // The case is the shared document's: TV kijken's start and end as Logitech's compile holds them.
  assert.deepEqual([stated('TV kijken').start, stated('TV kijken').end], [START, END]);

  const c = arranged();
  const plain = unarranged();
  const ours = handlers(c);
  const theirs = handlers(plain);

  // The start: the plain build's, with one call after the two input writes and before the four switch offs.
  const start = rendered(c, ours.start);
  assert.deepEqual(start.slice(2, 12), [
    'LG TV.Power=1', 'KPN.Power=1', 'Denon.Power=1', 'LG TV.Input=3', 'Denon.Input=0', 'call *',
    'Plasma.Power=0', 'Kodi.Power=0', 'Switch.Power=0', 'Sony HT.Power=0',
  ]);
  // Its first instruction enters the activity's screen, whose number the document's pages of a person's own move, so
  // the two starts are compared after it.
  assert.deepEqual(start.filter((_, at) => at !== 7).slice(1), rendered(plain, theirs.start).slice(1));
  assert.equal(start[0]!.slice(0, 3), rendered(plain, theirs.start)[0]!.slice(0, 3));

  // Picking it again runs the start whole, as without steps: the family keeps no list of its own for it.
  assert.equal(ours.resume, ours.start);
  assert.equal(theirs.resume, theirs.start);

  // The start's steps: the pause once per device of the activity, in the order its start switches them on, then the
  // box's 7.
  const steps = called(c, ours.start, 7);
  assert.deepEqual(rendered(c, steps), ['wait LG TV 30', 'wait KPN 30', 'wait Denon 30', 'call *']);

  // The end: the cancel of every timer and a call, where the build without steps runs the null instruction.
  assert.deepEqual(theirs.leave, { opcode: 0, operand: 0 });
  assert.equal(ours.leave.opcode, 0x7f);
  assert.deepEqual(rendered(c, ours.leave.operand), ['7:fffb', 'call *']);

  // Each command the list the box's own key runs in device mode, the send of the key's record and its quantity, as a
  // sequence's step sends on this family.
  const box = devices(c).find((one) => one.name === 'KPN')!.group!;
  const keypad = deviceKeypadLists(c, box);
  for (const [command, send] of [['7', called(c, steps, 3)], ['3', called(c, ours.leave.operand, 1)]] as const) {
    assert.equal(send, keypad.get(SCAN[command]), command);
    assert.deepEqual(rendered(c, send), ['send KPN', 'wait KPN 1'], command);
  }

  // Read back by the takeover's reader: the pause and the two commands, by the numbers they spell and by the place in
  // the box's group of the record each key's own list sends; none on the plain build.
  assert.deepEqual([sentCode(c, keypad.get(SCAN['7'])!), sentCode(c, keypad.get(SCAN['3'])!)], [7, 3]);
  assert.deepEqual(readBack(c), [
    [{ pause: 30 }, { code: 7, device: 3, number: '20ffe817' }],
    [{ code: 3, device: 3, number: '20ffc837' }],
  ]);
  assert.deepEqual(readBack(plain), [[], []]);

  // The control on the document: Muziek, an activity it arranges nothing of, starts and ends as the reference's.
  assert.deepEqual(readBack(c, 'Muziek'), [[], []]);
  assert.deepEqual(handlers(c, 'Muziek').leave, { opcode: 0, operand: 0 });

});

test('the action queue\'s model before the build gives the start\'s steps what the built start demands, and refuses one more pause, as it refuses a pause too long', slow(), () => {

  const pauses = (count: number): Json[] => Array.from({ length: count }, () => ({ pause: 1 }));

  // On the setup cut to TV kijken: twelve pauses of the activity's three devices under the three instructions the
  // start still has to run, 39. The check lists nothing and the build's own rail passes; read off the built start, the
  // queue's model gives the same.
  const twelve = withSteps(pauses(12), undefined);
  assert.deepEqual(overLimit(twelve), []);
  const c = configuration(twelve);
  assert.equal(queueRun(c, handlers(c).start)?.peak, 39);

  // Thirteen are 42, refused by the check and the build in one sentence, before anything is composed.
  const refusals: readonly (readonly [Json, string])[] = [
    [withSteps(pauses(13), undefined), 'activity TV kijken\'s steps at its start hold 42 instructions in a Harmony One\'s action queue at once, which holds 40, so the remote would drop the rest: each pause takes one for every device of the activity'],
    // Fourteen at the end, after the leave list's cancel, are 43.
    [withSteps(undefined, pauses(14)), 'activity TV kijken\'s steps at its end hold 43 instructions in a Harmony One\'s action queue at once, which holds 40, so the remote would drop the rest: each pause takes one for every device of the activity'],
    [withSteps([{ pause: 256 }], undefined), 'activity TV kijken pauses for 256 tenths of a second at step 1 at its start, and one pause on a Harmony One waits at most 255 tenths, so a longer wait is two pauses'],
  ];
  for (const [json, message] of refusals) {
    assert.deepEqual(overLimit(json), [message]);
    assert.throws(() => configuration(json), (error: unknown) => error instanceof ComposeError && error.message === message);
  }

  // The control: thirteen at the end are 40, and listed by nothing.
  assert.deepEqual(overLimit(withSteps(undefined, pauses(13))), []);

});

test('beyond what Logitech\'s software offers: a pause after the end\'s command, and a step running one of the activity\'s sequences, a call of a copy of its list, read back as a run of what it runs', slow(), () => {

  const c = arranged();
  const plain = unarranged();

  // A pause after the end's command, Film kijken's in the shared document: a wait per device in the leave list after
  // the call, read back as a pause. The command is the Kodi's Stop, sent by the list its own Stop key runs.
  assert.deepEqual(stated('Film kijken').end, [{ device: 'Kodi', command: 'Stop' }, { pause: 20 }]);
  assert.equal(stated('Film kijken').start, undefined);
  const leave = handlers(c, 'Film kijken').leave.operand;
  assert.deepEqual(rendered(c, leave), ['7:fffb', 'call *', 'wait Plasma 20', 'wait Kodi 20', 'wait Denon 20']);
  const stop = keyList(c, 'Kodi', 'Stop');
  assert.equal(called(c, leave, 1), stop);
  assert.deepEqual(readBack(c, 'Film kijken'), [[], [{ code: sentCode(c, stop), device: 4, number: '77e1a0e9' }, { pause: 20 }]]);
  // Its start is the reference's, but for the screen it enters: an end's steps add nothing to a start.
  assert.deepEqual(rendered(c, handlers(c, 'Film kijken').start).slice(1), rendered(plain, handlers(plain, 'Film kijken').start).slice(1));

  // A sequence run at the start and another at the end, Plasma kijken's: each a call of a copy of the sequence's list
  // of its own, which sends and pauses as the sequence's key copy does, and is read back as a run of the commands and
  // the pause it runs, apart from the start's own pause.
  const plasma = stated('Plasma kijken');
  assert.deepEqual([plasma.start, plasma.end], [[{ sequence: 'Radio' }, { pause: 10 }], [{ sequence: 'Zap' }]]);
  assert.deepEqual(plasma.sequences, [
    { name: 'Radio', steps: [{ device: 'KPN', command: '1' }, { pause: 20 }, { device: 'KPN', command: '2' }] },
    { name: 'Zap', steps: [{ device: 'KPN', command: '7' }, { pause: 5 }, { device: 'KPN', command: '3' }] },
  ]);
  const ours = handlers(c, 'Plasma kijken');
  // The start calls its steps after its one input write and before its five switch offs.
  assert.deepEqual(rendered(c, ours.start).slice(2, 7), ['Plasma.Power=1', 'KPN.Power=1', 'Plasma.Input=3', 'call *', 'LG TV.Power=0']);
  const steps = called(c, ours.start, 5);
  assert.deepEqual(rendered(c, steps), ['call *', 'wait Plasma 10', 'wait KPN 10']);
  const atStart = called(c, steps, 0);
  const atEnd = called(c, ours.leave.operand, 1);
  assert.deepEqual(rendered(c, ours.leave.operand), ['7:fffb', 'call *']);
  assert.deepEqual(rendered(c, atStart), ['call *', 'wait Plasma 20', 'wait KPN 20', 'call *']);
  assert.deepEqual(rendered(c, atEnd), ['call *', 'wait Plasma 5', 'wait KPN 5', 'call *']);
  assert.equal(new Set([steps, atStart, atEnd]).size, 3);
  // Both copies send the box's own records of their two keys, as its device mode does.
  const sent = [atStart, atEnd].map((copy) => [sentCode(c, called(c, copy, 0)), sentCode(c, called(c, copy, 3))]);
  assert.deepEqual(sent, [[1, 2], [7, 3]]);
  assert.deepEqual([called(c, atEnd, 0), called(c, atEnd, 3)], [keyList(c, 'KPN', 'Number7'), keyList(c, 'KPN', 'Number3')]);

  // The start's copy of Radio is the step's own: the activity's Info key runs Radio too, by a list of the key's, which
  // holds what the start's holds and is another list.
  const shared = sharedDocument('one-arranged') as Recipe;
  assert.deepEqual(
    choicesIn(shared, 'activities', shared.activities.findIndex((one) => one.name === 'Plasma kijken')),
    [{ key: 'Info', action: { sequence: 'Radio' } }],
  );
  const set = taggedList(c, handlerSets(c)!.addresses[activities(c).find((one) => one.name === 'Plasma kijken')!.set]!)!;
  const info = set.entries.find((one) => one.tag === (0x80 | ONE_RECIPE_KEYS.scanOf('Info')!))!;
  assert.equal(info.opcode, 0x7f);
  assert.notEqual(info.operand, atStart);
  assert.deepEqual(c.actionLists()![info.operand], c.actionLists()![atStart]);

  const radio = [{ code: 1, device: 3, number: '20ff8877' }, { pause: 20 }, { code: 2, device: 3, number: '20ff48b7' }];
  const zapped = [{ code: 7, device: 3, number: '20ffe817' }, { pause: 5 }, { code: 3, device: 3, number: '20ffc837' }];
  assert.deepEqual(readBack(c, 'Plasma kijken'), [[{ runs: radio }, { pause: 10 }], [{ runs: zapped }]]);
  // The control: the reference's Plasma kijken, which holds Radio on its screen alone, reads back no step.
  assert.deepEqual(readBack(plain, 'Plasma kijken'), [[], []]);

  // The queue's model follows the call into the copy, on the setup cut to TV kijken: thirteen pauses and then a
  // command, run from the start, are 43 in the model, the start's three under the copy's 40, and refused; twelve are
  // 40, and the built start demands the same.
  const long = (count: number): Json => withSteps([{ sequence: 'Long' }], undefined, {
    sequences: [{ name: 'Long', steps: [...Array.from({ length: count }, () => ({ pause: 1 })), { device: 'KPN', command: '7' }] }],
  });
  assert.deepEqual(overLimit(long(13)), [
    'activity TV kijken\'s steps at its start hold 43 instructions in a Harmony One\'s action queue at once, which holds 40, so the remote would drop the rest: each pause takes one for every device of the activity',
  ]);
  assert.deepEqual(overLimit(long(12)), []);
  const twelve = configuration(long(12));
  assert.equal(queueRun(twelve, handlers(twelve).start)?.peak, 40);

});

test('a sequence on the screen and a step at the start send to a device of the document the activity does not use, as a screen entry does, each sending that device\'s code where the step stands', slow(), () => {

  // The test setup cut to TV kijken, which switches on the LG TV, the box and the Denon, given a sequence on its screen
  // sending the Kodi's Stop, a pause and the box's 7, and the Kodi's Stop at its start. The cut keeps the Kodi since the
  // steps name it, and the activity does not use it: on the Harmony One a sequence is a list of codes, and the remote
  // does not ask whose a code is.
  const whole = referenceDocument('one-test') as Recipe;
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

  // The start calls its steps after its inputs and before it switches the Kodi off, and the step is a call of the list
  // the Kodi's own Stop key runs in device mode, as a step to one of the activity's devices is.
  const start = handlers(c).start;
  assert.deepEqual(rendered(c, start).slice(2, 9), [
    'LG TV.Power=1', 'KPN.Power=1', 'Denon.Power=1', 'LG TV.Input=3', 'Denon.Input=0', 'call *', 'Kodi.Power=0',
  ]);
  const stop = keyList(c, 'Kodi', 'Stop');
  assert.equal(called(c, called(c, start, 7), 0), stop);

  // Read back by the takeover's reader: the start's step and the screen's sequence each send the Kodi's Stop, and the
  // sequence then pauses and sends the box's 7, each by the device's group and the number its code spells.
  const kodi = devices(c).find((one) => one.name === 'Kodi')!.group!;
  const box = devices(c).find((one) => one.name === 'KPN')!.group!;
  const kodiStop = { device: kodi, number: '77e1a0e9', code: sentCode(c, stop) };
  const read = beginTakeover(c).activities.find((one) => one.name === 'TV kijken')!;
  assert.deepEqual(read.start, [kodiStop]);
  assert.ok(typeof read.screen !== 'string', 'the activity\'s screen is read');
  const elders = read.screen.find((one) => one.label === 'Elders');
  assert.deepEqual(elders?.steps, [kodiStop, { pause: 5 }, { device: box, number: '20ffe817', code: 7 }]);

  // The sequence's pause holds the Kodi too, after the activity's three devices, since a pause holds back only the next
  // code of each device it names, `sequencePauseGroups`: the same shared composer as the Harmony 600's, where a Kodi
  // outside the activity got its Stop 335 ms after its Menu across a pause of half a second that did not name it.
  // Its list found as a call and then the LG TV's wait of five tenths; a device's name spells a space as `_` there.
  const lg = devices(c).find((one) => one.name === 'LG_TV')!.group!;
  const sequence = c.actionLists()!.findIndex((list) => list[0]?.opcode === 0x7f
    && list[1]?.opcode === 0x7c
    && list[1].operand === ((lg << 8) | 5));
  assert.deepEqual(rendered(c, sequence), ['call *', 'wait LG TV 5', 'wait KPN 5', 'wait Denon 5', 'wait Kodi 5', 'call *']);

});
