/**
 * **A command of a device's definition taken away is gone from the remote**, `RecipeCommand.removed`, built on the
 * Harmony One and on the Harmony 600, 650, 665 and 700 by the shared composer of a catalogue device,
 * `CatalogueDeviceRequest.removed`.
 *
 * **What is claimed, and why each is believed.**
 *
 * 1. **The toolkit's check and the build agree**: a document taking away two of the box's commands, Info, which its
 *    Info key sends, and Teletext, which its page shows, lists nothing as not built and no error the document without
 *    it does not list, and the build takes it.
 * 2. **Both are gone from the built file**: read back with the takeover's reader of a configuration, the box holds two
 *    codes fewer, and neither code is among the numbers its codes spell.
 * 3. **Every key and every page entry of the box's own map sends what the toolkit says it does**: the toolkit's answer
 *    names a command per key word and per entry, and the build sends, at that key and that entry, the code the build
 *    without the change sends for that command, compared by the number the code spells. The control is the same
 *    comparison on the build without the change.
 * 4. **A key whose command is taken away sends nothing**, rather than the next command its key table prefers, which on
 *    both families would be the box's DirectionDown: the toolkit answers nothing for the box's Info key in device mode
 *    and in Plasma kijken, whose keys follow the box, and neither built map binds the Info key to a code. **A key the
 *    document maps keeps what it maps**: the box's Info key mapped to its DirectionDown sends that code, said by the
 *    toolkit first.
 * 5. **A taken away command the definition's power still sends is refused by both**: the check lists it as an error at
 *    the command, and the build refuses the document.
 *
 * **Scope.** The test setups of the Harmony One and of the Harmony 600, 650, 665 and 700, each cut to Plasma kijken, the
 * activity using the plasma and the box: the claim is about one device's own map, which that holds as the whole setup
 * does. Read in configurations built here; no remote is involved.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { slow } from '@freeharmony-sdk/lab';
import '../../src/support/resources.node.ts';
import { beginTakeover, buildFromRecipe, parse, recipe, type Recipe } from '../../src/node.ts';
import type { Takeover, TakeoverDevice, TakeoverStep } from '../../src/recipe/takeover.ts';
import type { Owner } from '../../src/recipe/toolkit.ts';
import { referenceCutTo } from '../references/shared.ts';

const FOLDER = fileURLToPath(new URL('../references/', import.meta.url));
const INDEX = JSON.parse(readFileSync(join(FOLDER, 'references.json'), 'utf8')) as { name: string; builtAt?: string }[];

/** The references of the compiled families whose build leaves a command taken away out. */
const COMPILED = ['one-test', 'h650-test', 'h600-five', 'h665-test', 'h700-test-bright'] as const;

/** The two commands of the box taken away: one its Info key sends, one its page shows. */
const TAKEN = ['Info', 'Teletext'] as const;

/** A reference cut to Plasma kijken, opened, so every device has its id. */
function cut(name: string): Recipe {

  const json = JSON.parse(readFileSync(join(FOLDER, `${name}.json`), 'utf8')) as Recipe;

  return recipe.open(referenceCutTo(json, ['Plasma kijken']));

}

/** When a reference was built, the moment its builds here are made at. */
const builtAtOf = (name: string): string => INDEX.find((one) => one.name === name)!.builtAt!;

/** The box's id in a document. */
const boxOf = (document: Recipe): string => document.devices.find((one) => one.name === 'KPN')!.id!;

/** `document` with the box's `commands` taken away, through the toolkit, as an application takes one away. */
function takenAway(document: Recipe, commands: readonly string[]): Recipe {

  let out = document;
  for (const command of commands) out = recipe.setDeviceCommand(out, boxOf(document), command, 'removed').document;

  return out;

}

/** The takeover of the build of `document`, our record left out. */
function takenOver(document: Recipe, builtAt: string): Takeover {

  const built = buildFromRecipe(document, { builtAt, record: false });
  assert.equal(built.kind, 'configuration');

  return beginTakeover(parse((built as { bytes: Uint8Array }).bytes));

}

/** The box as a takeover reads it back off the build of `document`. */
function builtBox(document: Recipe, builtAt: string): TakeoverDevice {
  return takenOver(document, builtAt).devices.find((one) => one.name === 'KPN')!;
}

/** What the toolkit says a press of the Info key of `owner` does. */
function infoAnswer(document: Recipe, owner: Owner): unknown {
  return recipe.keys(document, owner).find((one) => one.key === 'Info')?.presses.find((one) => one.press === 'short')?.action;
}

/** The number the one code a run sends spells; a run of anything else is a failure of the test's premise. */
function numberOf(steps: readonly TakeoverStep[] | undefined, where: string): string {

  assert.equal(steps?.length, 1, `${where} runs one code`);
  const [step] = steps!;
  assert.ok(step !== undefined && 'number' in step && step.number !== undefined, `${where} sends a code that spells a number`);

  return step.number;

}

/**
 * What the toolkit says each key word and each page entry of the box's own map sends, by command name: the keys by
 * their word, a short press each, and the entries in order.
 */
function answered(document: Recipe): { keys: Map<string, string>; screen: string[] } {

  const box = boxOf(document);
  const keys = new Map<string, string>();
  for (const key of recipe.keys(document, { device: box })) {
    const press = key.presses.find((one) => one.press === 'short');
    if (press !== undefined && 'device' in press.action && press.action.device === box) keys.set(key.key, press.action.command);
  }
  const screen = recipe
    .screen(document, { device: box })
    .items
    .map((one) => ('command' in one ? one.command : '?'));

  return { keys, screen };

}

/**
 * The number each command's code spells, read off a build by where the toolkit says the build sends it: every key
 * word and every entry of `answer` held to the code the built key or entry sends. Two places naming one command must
 * agree, which is a check of the reading itself.
 */
function numbersByCommand(answer: ReturnType<typeof answered>, built: TakeoverDevice): Map<string, string> {

  const out = new Map<string, string>();
  const note = (command: string, number: string): void => {
    const known = out.get(command);
    assert.ok(known === undefined || known === number, `${command} is sent as one code`);
    out.set(command, number);
  };

  assert.ok(built.keys !== 'not-read' && built.screen !== 'none' && built.screen !== 'not-read');
  for (const [word, command] of answer.keys) {
    const key = (built.keys as Exclude<TakeoverDevice['keys'], 'not-read'>).find((one) => one.key === word);
    note(command, numberOf(key?.steps, `the box's ${word} key`));
  }
  answer.screen.forEach((command, at) => {
    const entry = (built.screen as Exclude<TakeoverDevice['screen'], 'none' | 'not-read'>)[at];
    note(command, numberOf(entry?.steps, `the box's entry ${at + 1}, ${command}`));
  });

  return out;

}

for (const name of COMPILED) {

  test(`the ${name} reference cut to Plasma kijken with two of the box's commands taken away: the check lists nothing, the build leaves both out, every key and entry sends what the toolkit says, the Info key nothing unless mapped`, slow(), () => {

    const builtAt = builtAtOf(name);
    const before = cut(name);
    const after = takenAway(before, TAKEN);

    // 1. Nothing not built, and no error the document before does not have.
    const errors = (document: Recipe): string[] => recipe
      .check(document)
      .filter((one) => one.severity === 'error')
      .map((one) => one.message);
    assert.deepEqual(recipe.check(after).filter((one) => one.code === 'not-built'), [], name);
    assert.deepEqual(errors(after), errors(before), name);

    // The control: the build without the change sends, at each place, what the toolkit says, and the box carries both
    // commands, one on a key and one on its page.
    const answerBefore = answered(before);
    const boxBefore = builtBox(before, builtAt);
    const numbers = numbersByCommand(answerBefore, boxBefore);
    assert.equal(answerBefore.keys.get('Info'), 'Info', name);
    assert.ok(answerBefore.screen.includes('Teletext'), name);

    // 2. Both codes gone from the box, and nothing else of its codes.
    const boxAfter = builtBox(after, builtAt);
    assert.equal(boxAfter.codes, boxBefore.codes - TAKEN.length, name);
    for (const command of TAKEN) assert.ok(!boxAfter.numbers.includes(numbers.get(command)!), `${name}: ${command}`);

    // 3. Every key and entry the toolkit names sends the code that command's code spells in the build before; the
    //    toolkit offers neither command taken away anywhere.
    const answerAfter = answered(after);
    for (const command of TAKEN) {
      assert.ok(![...answerAfter.keys.values()].includes(command), `${name}: ${command} on a key`);
      assert.ok(!answerAfter.screen.includes(command), `${name}: ${command} on the page`);
    }
    const sentAfter = numbersByCommand(answerAfter, boxAfter);
    for (const [command, number] of sentAfter) assert.equal(number, numbers.get(command), `${name}: ${command}`);
    // As many keys and entries as the toolkit names, so the build lays nothing the toolkit does not show.
    const built = boxAfter.keys as Exclude<TakeoverDevice['keys'], 'not-read'>;
    assert.equal(built.filter((one) => one.key !== undefined && answerAfter.keys.has(one.key)).length, answerAfter.keys.size, name);
    assert.equal((boxAfter.screen as readonly unknown[]).length, answerAfter.screen.length, name);

    // 4. The Info key sends nothing, in device mode and in the activity whose keys follow the box, said before the build
    //    and read off it; the control is the build before, where both send the box's Info.
    const box = boxOf(after);
    const activity = after.activities.find((one) => one.name === 'Plasma kijken')!.id!;
    assert.deepEqual(infoAnswer(after, { device: box }), { nothing: true }, name);
    assert.deepEqual(infoAnswer(after, { activity }), { nothing: true }, name);
    assert.equal(built.find((one) => one.key === 'Info'), undefined, name);
    const activityInfo = (takeover: Takeover) => takeover.activities
      .find((one) => one.name === 'Plasma kijken')!.keys
      .find((one) => one.key === 'Info');
    const before4 = takenOver(before, builtAt);
    assert.equal(numberOf(activityInfo(before4)?.steps, 'Plasma kijken\'s Info key before'), numbers.get('Info'), name);
    assert.equal(activityInfo(takenOver(after, builtAt)), undefined, name);

    // A key the document maps keeps what it maps: the box's Info key given its DirectionDown sends that code.
    const mapped = recipe.setKey(
      after,
      { owner: { device: box }, key: 'Info' },
      { device: box, command: 'DirectionDown' },
    ).document;
    assert.deepEqual(infoAnswer(mapped, { device: box }), { device: box, command: 'DirectionDown' }, name);
    const mappedKeys = builtBox(mapped, builtAt).keys as Exclude<TakeoverDevice['keys'], 'not-read'>;
    assert.equal(numberOf(mappedKeys.find((one) => one.key === 'Info')?.steps, 'the mapped Info key'), numbers.get('DirectionDown'), name);

  });

}

test('a command taken away that the definition\'s power still sends is listed by the check and refused by the build', slow(), () => {

  const before = cut('one-test');
  const box = boxOf(before);
  const power = recipe
    .commands(before, box)
    .map((one) => one.name)
    .find((one) => /^Power/.test(one))!;
  const after = takenAway(before, [power]);

  const listed = recipe
    .check(after)
    .filter((one) => one.severity === 'error' && one.code === 'unknown-command')
    .map((one) => one.place);
  assert.deepEqual(listed, [{ kind: 'command', device: box, command: power }]);
  assert.throws(() => buildFromRecipe(after, { builtAt: builtAtOf('one-test'), record: false }), new RegExp(`${power}.*taken away`));

});
