/**
 * **An activity's extra steps built on the Harmony One**, requirement R30: a pause, a command of one of the activity's
 * devices or one of the activity's own sequences, at its start and at its end, `RecipeActivity.start` and `end`, built
 * where Logitech's compile of a Harmony One puts the first two, `reference/architectures/harmony-one/compiler.md`, "An
 * activity's extra steps", and made of the pieces a sequence is made of.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **Where they go.** The Harmony One test setup of the references, `one-test`, is built from nothing as it is and with
 *    TV kijken given a pause of three seconds and the KPN box's 7 at its start and the box's 3 at its end, the steps
 *    Logitech's compile of a Harmony One holds. The start's are a list of their own, the pause one wait of 30 tenths for
 *    each of the activity's three devices in the order its start switches them on, then a call of a send list; the start
 *    calls it straight after its input writes and before the writes switching the four unused devices off, and picking
 *    the activity again runs the start whole, as it does without steps. The end's are the leave list's, the cancel of
 *    every timer and then a call of a send list. Read off the configuration, instruction by instruction, and held to the
 *    build without the steps, whose start is the same less the call and whose leave handler is the null instruction.
 * 2. **A step sends what a sequence's step sends on the Harmony One**: the list the box's key runs in device mode, the
 *    send of the key's own record and its quantity, `ONE_SENDS.sequenceRecords`, where Logitech's compile sends a one
 *    block copy opening with a silence. So the records differ from the compile's, which the reference says.
 * 3. **They read back.** The takeover's reader of a start and a leave list gives the pause and the two commands, by the
 *    numbers they spell, and the build without steps gives none.
 * 4. **The rails.** A pause longer than 255 tenths, and steps too many for the action queue, are refused before anything
 *    is built in the words the toolkit's check lists them with, `activityStepRefusals`. The queue's model before the
 *    build gives the start's steps the number the queue's model reads off the built start: eleven pauses of the three
 *    devices, 33 instructions, under the 7 the start still has to run, 40 of the 40; twelve, 43, are refused. Thirteen
 *    pauses at the end, after the leave list's cancel, are 40 and pass; fourteen, 43, are refused.
 * 5. **Beyond what Logitech's software offers**, which no compile shows and no unit has run: a pause after the end's
 *    command, a wait per device in the leave list after the call; and a step running one of the activity's sequences, a
 *    call of a copy of the sequence's list, read back as a run of the commands and pauses the sequence runs, apart from the
 *    steps around it. The queue's model
 *    follows that call: a sequence of ten pauses and a command run from the start is 38 in both the model and the built
 *    start, and one of eleven is 41 in the model and refused.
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
  activities, beginTakeover, buildFromRecipe, type Container, devices, parse, recipe, type Recipe,
} from '../../../src/node.ts';
import { deviceVariables, handlerSets, taggedList, type Instruction } from '../../../src/internal.ts';
import { deviceKeypadLists } from '../../../src/compose/activityroles.ts';
import { queueRun } from '../../../src/container/queue.ts';
import { ComposeError } from '../../../src/support/refusal.ts';
import { HANDLER_TAG_ENTER, HANDLER_TAG_LEAVE } from '../../../src/container/sections.ts';
import { HANDLER_TAG_RESUME } from '../../../src/shared/core.ts';

const REFERENCES = new URL('../../references/', import.meta.url);
type Json = Record<string, any>;
const REFERENCE = (JSON.parse(readFileSync(new URL('references.json', REFERENCES), 'utf8')) as Json[])
  .find((one) => one.name === 'one-test') as Json;
const BUILT_AT = REFERENCE.builtAt as string;

/** The steps Logitech's compile of a Harmony One holds for TV kijken, as the document states them. */
const START = [{ pause: 30 }, { device: 'KPN', command: '7' }];
const END = [{ device: 'KPN', command: '3' }];

/** The scans of the box's keys 7 and 3 on the Harmony One, `Number7` and `Number3`. */
const SCAN = { '7': 39, '3': 24 } as const;

/** The test setup with TV kijken given `start`, `end` and `more`, either step list left out where undefined. */
function withSteps(start: readonly Json[] | undefined, end: readonly Json[] | undefined, more: Json = {}): Json {

  const json = structuredClone(JSON.parse(readFileSync(new URL('one-test.json', REFERENCES), 'utf8')) as Json);
  const tv = (json.activities as Json[]).find((one) => one.name === 'TV kijken')!;

  if (start !== undefined) tv.start = start;
  if (end !== undefined) tv.end = end;
  Object.assign(tv, more);

  return json;

}

/** The configuration a document builds, our record left out, since it carries the document whole. */
function configuration(json: Json): Container {

  const built = buildFromRecipe(json, { builtAt: BUILT_AT, record: false });
  assert.equal(built.kind, 'configuration');

  return parse((built as { bytes: Uint8Array }).bytes);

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

/** TV kijken's start and end as the takeover reads them. */
const readBack = (c: Container) => {
  const tv = beginTakeover(c).activities.find((one) => one.name === 'TV kijken')!;
  return [tv.start, tv.end];
};

/** What the check lists over the action queue's limits, by its words. */
const overLimit = (json: Json): string[] => recipe
  .check(recipe.open(json as Recipe))
  .filter((one) => one.code === 'over-limit')
  .map((one) => one.message);

test('the start\'s steps are a list of their own the start calls after its inputs and before its switch offs; the end\'s are the leave list\'s, after the cancel of every timer', slow(), () => {

  const c = configuration(withSteps(START, END));
  const plain = configuration(withSteps(undefined, undefined));
  const ours = handlers(c);
  const theirs = handlers(plain);

  // The start: the plain build's, with one call after the two input writes and before the four switch offs.
  const start = rendered(c, ours.start);
  assert.deepEqual(start.slice(2, 12), [
    'LG TV.Power=1', 'KPN.Power=1', 'Denon.Power=1', 'LG TV.Input=3', 'Denon.Input=0', 'call *',
    'Plasma.Power=0', 'Kodi.Power=0', 'Switch.Power=0', 'Sony HT.Power=0',
  ]);
  assert.deepEqual(start.filter((_, at) => at !== 7), rendered(plain, theirs.start));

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

});

test('the action queue\'s model before the build gives the start\'s steps what the built start demands, and refuses one more pause, as it refuses a pause too long', slow(), () => {

  const pauses = (count: number): Json[] => Array.from({ length: count }, () => ({ pause: 1 }));

  // Eleven pauses of the activity's three devices under the seven instructions the start still has to run: 40. The
  // check lists nothing and the build's own rail passes; read off the built start, the queue's model gives the same.
  const eleven = withSteps(pauses(11), undefined);
  assert.deepEqual(overLimit(eleven), []);
  const c = configuration(eleven);
  assert.equal(queueRun(c, handlers(c).start)?.peak, 40);

  // Twelve are 43, refused by the check and the build in one sentence, before anything is composed.
  const refusals: readonly (readonly [Json, string])[] = [
    [withSteps(pauses(12), undefined), 'activity TV kijken\'s steps at its start hold 43 instructions in a Harmony One\'s action queue at once, which holds 40, so the remote would drop the rest: each pause takes one for every device of the activity'],
    // Fourteen at the end, after the leave list's cancel, are 43 too.
    [withSteps(undefined, pauses(14)), 'activity TV kijken\'s steps at its end hold 43 instructions in a Harmony One\'s action queue at once, which holds 40, so the remote would drop the rest: each pause takes one for every device of the activity'],
    [withSteps([{ pause: 256 }], undefined), 'activity TV kijken pauses for 256 tenths of a second at step 1 at its start, and one pause on a Harmony One waits at most 255 tenths, so a longer wait is two pauses'],
  ];
  for (const [json, message] of refusals) {
    assert.deepEqual(overLimit(json), [message]);
    assert.throws(() => buildFromRecipe(json, { builtAt: BUILT_AT, record: false }), (error: unknown) => error instanceof ComposeError && error.message === message);
  }

  // The control: thirteen at the end are 40, and listed by nothing.
  assert.deepEqual(overLimit(withSteps(undefined, pauses(13))), []);

});

test('beyond what Logitech\'s software offers: a pause after the end\'s command, and a step running one of the activity\'s sequences, a call of a copy of its list, read back as a run of what it runs', slow(), () => {

  // A pause after the end's command: a wait per device in the leave list after the call, read back as a pause.
  const paused = configuration(withSteps(undefined, [...END, { pause: 20 }]));
  const leave = handlers(paused).leave.operand;
  assert.deepEqual(rendered(paused, leave), ['7:fffb', 'call *', 'wait LG TV 20', 'wait KPN 20', 'wait Denon 20']);
  assert.equal(sentCode(paused, called(paused, leave, 1)), 3);
  assert.deepEqual(readBack(paused), [[], [{ code: 3, device: 3, number: '20ffc837' }, { pause: 20 }]]);

  // A sequence run at the start and at the end: each a call of a copy of the sequence's list of its own, which sends and
  // pauses as the sequence's key copy does, and is read back as a run of the commands and the pause it runs, apart
  // from the start's own pause.
  const zap = { name: 'Zap', steps: [{ device: 'KPN', command: '7' }, { pause: 5 }, { device: 'KPN', command: '3' }] };
  const json = withSteps([{ sequence: 'Zap' }, { pause: 10 }], [{ sequence: 'Zap' }], { sequences: [zap] });
  assert.deepEqual(overLimit(json), []);
  const c = configuration(json);
  const ours = handlers(c);
  const steps = called(c, ours.start, 7);
  assert.deepEqual(rendered(c, steps), ['call *', 'wait LG TV 10', 'wait KPN 10', 'wait Denon 10']);
  const atStart = called(c, steps, 0);
  const atEnd = called(c, ours.leave.operand, 1);
  assert.deepEqual(rendered(c, ours.leave.operand), ['7:fffb', 'call *']);
  for (const copy of [atStart, atEnd]) {
    assert.deepEqual(rendered(c, copy), ['call *', 'wait LG TV 5', 'wait KPN 5', 'wait Denon 5', 'call *']);
  }
  assert.equal(new Set([steps, atStart, atEnd]).size, 3);
  // Both copies send the box's own records of the two keys, as its device mode does.
  const sent = [atStart, atEnd].map((copy) => [sentCode(c, called(c, copy, 0)), sentCode(c, called(c, copy, 4))]);
  assert.deepEqual(sent, [[7, 3], [7, 3]]);
  const zapped = [{ code: 7, device: 3, number: '20ffe817' }, { pause: 5 }, { code: 3, device: 3, number: '20ffc837' }];
  assert.deepEqual(readBack(c), [[{ runs: zapped }, { pause: 10 }], [{ runs: zapped }]]);

  // The queue's model follows the call into the copy: eleven pauses and then a command, run from the start, are 41 in
  // the model, the start's seven under the copy's 34, and refused; ten are 38, and the built start demands the same.
  const long = (count: number): Json => withSteps([{ sequence: 'Long' }], undefined, {
    sequences: [{ name: 'Long', steps: [...Array.from({ length: count }, () => ({ pause: 1 })), { device: 'KPN', command: '7' }] }],
  });
  assert.deepEqual(overLimit(long(11)), [
    'activity TV kijken\'s steps at its start hold 41 instructions in a Harmony One\'s action queue at once, which holds 40, so the remote would drop the rest: each pause takes one for every device of the activity',
  ]);
  assert.deepEqual(overLimit(long(10)), []);
  const ten = configuration(long(10));
  assert.equal(queueRun(ten, handlers(ten).start)?.peak, 38);

});
