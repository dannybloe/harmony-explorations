/**
 * **A device a document states always on is never switched off**, `RecipeDevice.power.alwaysOn`, built on the Harmony
 * One and on the Harmony 600, 650, 665 and 700 as Logitech's compiles hold it, `withAlwaysOnDevices`.
 *
 * **What the compiles show.** A Harmony 700 read after a MyHarmony sync of a setup with a Philips television, a KPN box
 * and a Denon receiver, and the same setup with the Denon set always on; and the spare Harmony One after a MyHarmony
 * sync of that setup with the Denon always on, against the service's compile of the setup without it. On both, set
 * always on, the Denon's power variable keeps its name and its maximum, starts at 1 and holds no transition; All Off
 * and the starts of the activities that do not use it no longer write it 0, while a start using it still writes 1,
 * which runs nothing; an activity's Help still asks whether it is on and sends its power on; Off's Help no longer asks
 * about it; the list its on transition ran is gone, with the power on delay's on the Harmony 700, whose delay variables
 * and saves stay. Every other device and activity reads the same.
 *
 * **What is claimed, each against the build of the same document without it.**
 *
 * 1. **The toolkit's check and the build agree**: the Denon stated always on through the toolkit lists nothing as not
 *    built and no error the document without it does not list, and the build takes it.
 * 2. **The power variable as the compiles hold it**: the Denon's starts at 1 with its maximum 1 and no transition, and
 *    every other device's is as before.
 * 3. **Nothing switches it off**: All Off writes every other device 0 and not the Denon, and the start of the activity
 *    that does not use it switches it off no longer, while the start using it still switches it on.
 * 4. **Help as the compiles show it**: an activity's Help asks the same questions, sending the same codes, the Denon's
 *    power on among them; Off's Help asks about every device it asked about before but the Denon.
 * 5. **On the Harmony 600 family, the delays stay and the power on delay's list goes**: every delay's save record is
 *    there in both, the Denon's among them, and of the two lists mapping its power on delay, the switch on's and the
 *    delay menu's, the menu's alone is left, as on the Harmony 700's compile.
 *
 * **Scope.** The test setups of the Harmony One and of the Harmony 600, 650, 665 and 700, each cut to TV kijken, which
 * uses the Denon, and Kodi kijken, which does not. Read in configurations built here; no remote is involved.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { slow } from '@freeharmony-sdk/lab';
import '../../src/support/resources.node.ts';
import { beginTakeover, buildFromRecipe, parse, recipe, type Recipe } from '../../src/node.ts';
import type { Container } from '../../src/container/gspm.ts';
import { stateRecords, modeRecords, taggedList } from '../../src/container/sections.ts';
import { allOffList } from '../../src/inventory/power.ts';
import { deviceVariables } from '../../src/inventory/statevariables.ts';
import { stateVariables } from '../../src/inventory/statevariables.ts';
import { deviceNumbers } from '../../src/recipe/recipe.ts';
import { fourSlotActivityHelp, fourSlotOffHelp } from '../../src/families/harmony-600-650-700/help.ts';
import { fourSlotDelaySaves } from '../../src/families/harmony-600-650-700/delayfixing.ts';
import { fourSlotIdentifier } from '../../src/families/harmony-600-650-700/sends.ts';
import { NO, oneActivityHelpChains, oneHelpScreenModes } from '../../src/families/harmony-one/helpscreens.ts';
import { referenceCutTo } from '../references/shared.ts';

const FOLDER = fileURLToPath(new URL('../references/', import.meta.url));
const INDEX = JSON.parse(readFileSync(join(FOLDER, 'references.json'), 'utf8')) as { name: string; builtAt?: string }[];

/** The references of the compiled families whose build keeps a device always on. */
const COMPILED = ['one-test', 'h650-test', 'h600-five', 'h665-test', 'h700-test-bright'] as const;

/** The activities each reference is cut to: one that uses the Denon and one that does not. */
const ACTIVITIES = ['TV kijken', 'Kodi kijken'];

/** The device kept always on, as Logitech's compiles of a Harmony 700 and a Harmony One keep their Denon. */
const DEVICE = 'Denon';

/** A reference cut to the two activities, opened, so every device and activity has its id. */
function cut(name: string): Recipe {

  const json = JSON.parse(readFileSync(join(FOLDER, `${name}.json`), 'utf8')) as Recipe;

  return recipe.open(referenceCutTo(json, ACTIVITIES));

}

/** When a reference was built, the moment its builds here are made at. */
const builtAtOf = (name: string): string => INDEX.find((one) => one.name === name)!.builtAt!;

/** `document` with the Denon stated always on, through the toolkit. */
function alwaysOn(document: Recipe): Recipe {

  const id = document.devices.find((one) => one.name === DEVICE)!.id!;

  return recipe.setDevice(document, id, { power: { alwaysOn: true } }).document;

}

/** A build of `document`, our record left out. */
function built(document: Recipe, builtAt: string): Container {

  const made = buildFromRecipe(document, { builtAt, record: false });
  assert.equal(made.kind, 'configuration');

  return parse((made as { bytes: Uint8Array }).bytes);

}

/** Each device's power variable as its record states it: where it starts, its maximum and how many transitions. */
function powers(c: Container): Record<string, string> {

  const records = stateRecords(c) ?? [];

  return Object.fromEntries(deviceVariables(c)
    .filter((one) => one.property === 'Power')
    .map((one) => {
      const record = records[one.index]!;
      return [one.device, `starts ${record.first}, at most ${record.second}, ${record.values.length} transitions`];
    }));

}

/** The devices All Off writes 0, and per activity the devices its start switches on and off, by name. */
function switching(c: Container): { allOff: string[]; starts: Record<string, string> } {

  const takeover = beginTakeover(c);
  const nameOf = (index: number): string => takeover.devices[index]!.name!;
  const labelOf = (variable: number): string => deviceVariables(c).find((one) => one.index === variable)!.device;

  return {
    allOff: (allOffList(c)?.variables ?? []).map(labelOf),
    starts: Object.fromEntries(takeover.activities.map((one) => [
      one.name,
      `on ${one.switchesOn.map(nameOf).join(', ')}; off ${one.switchesOff.map(nameOf).join(', ')}`,
    ])),
  };

}

/** The infrared records the lists send, joined: what a question sends, compared by code across two builds. */
function codesOf(c: Container, lists: readonly number[]): string {

  const bodies = c.actionLists() ?? [];

  return lists
    .map((index) => (bodies[index] ?? []).filter((one) => one.opcode === 0x7d).map((one) => one.operand.toString(16)).join('.'))
    .join('+');

}

/**
 * Help as a person meets it on the Harmony 600 family: per activity, and for Off, the attempt's codes and each question
 * with the codes its No sends.
 */
function fourSlotHelp(c: Container): string[] {

  const asked = (questions: readonly { text: string; sends: readonly number[] }[]): string[] => questions
    .map((one) => `${one.text} ${codesOf(c, one.sends)}`);
  const activities = fourSlotActivityHelp(c).map((one) => [
    `attempt ${codesOf(c, one.attempt?.sends ?? [])}`,
    ...asked(one.questions),
  ].join(' | '));
  const off = fourSlotOffHelp(c);

  return [...activities, `Off: ${off === undefined ? 'none' : asked(off.questions).join(' | ')}`];

}

/**
 * Help as a person meets it on the Harmony One: per activity's chain, and for Off's, each question's title and the
 * codes its No sends, and whether entering it sends them unasked.
 */
function oneHelp(c: Container): string[] {

  const records = modeRecords(c) ?? [];
  const bodies = c.actionLists() ?? [];
  const asked = (firsts: readonly { mode: number; resend: boolean }[]): string => firsts.map((first) => {
    const page = records[first.mode]?.pages[0];
    const no = page === undefined ? undefined : taggedList(c, page.list)?.entries.find((one) => one.tag === NO);
    const calls = (bodies[no?.operand ?? -1] ?? []).filter((one) => one.opcode === 0x7f).map((one) => one.operand);
    return `${codesOf(c, calls)}${first.resend ? ' unasked' : ''}`;
  }).join(' | ');

  return [
    ...oneActivityHelpChains(c).map((one) => asked(one.firsts)),
    `Off: ${asked(oneHelpScreenModes(c).firsts)}`,
  ];

}

/** The lists that map a variable through a base slot 14 record, `0x72` on its index: a delay applied. */
function mapping(c: Container, variable: number): number[] {

  return (c.actionLists() ?? []).flatMap((body, index) => (
    (body ?? []).some((one) => one.opcode === 0x72 && (one.operand & 0xff) === variable) ? [index] : []));

}

for (const name of COMPILED) {

  test(`the ${name} reference cut to TV kijken and Kodi kijken with the Denon always on: the check lists nothing, its power starts on with no transition, nothing switches it off, and Help asks as Logitech's compiles do`, slow(), () => {

    const builtAt = builtAtOf(name);
    const before = cut(name);
    const after = alwaysOn(before);
    const one = name.startsWith('one');

    // 1. Nothing not built, and no error the document before does not have.
    const errors = (document: Recipe): string[] => recipe
      .check(document)
      .filter((each) => each.severity === 'error')
      .map((each) => each.message);
    assert.deepEqual(recipe.check(after).filter((each) => each.code === 'not-built'), [], name);
    assert.deepEqual(errors(after), errors(before), name);

    const plain = built(before, builtAt);
    const kept = built(after, builtAt);

    // 2. The Denon's power starts on and holds no transition; every other device's is as before.
    const powersBefore = powers(plain);
    const powersAfter = powers(kept);
    assert.equal(powersBefore[DEVICE], 'starts 0, at most 1, 2 transitions', name);
    assert.equal(powersAfter[DEVICE], 'starts 1, at most 1, 0 transitions', name);
    assert.deepEqual({ ...powersAfter, [DEVICE]: '' }, { ...powersBefore, [DEVICE]: '' }, name);

    // 3. All Off and Kodi kijken's start no longer switch it off; TV kijken's start still switches it on.
    const switchedBefore = switching(plain);
    const switchedAfter = switching(kept);
    assert.ok(switchedBefore.allOff.includes(DEVICE), name);
    assert.deepEqual(switchedAfter.allOff, switchedBefore.allOff.filter((each) => each !== DEVICE), name);
    assert.match(switchedBefore.starts['Kodi kijken']!, /off .*Denon/, name);
    const startsWithout: Record<string, string> = {
      ...switchedBefore.starts,
      'Kodi kijken': switchedBefore.starts['Kodi kijken']!.replace(/, Denon|Denon, |Denon/, ''),
    };
    assert.deepEqual(switchedAfter.starts, startsWithout, name);
    assert.match(switchedAfter.starts['TV kijken']!, /^on .*Denon.*; off/, name);

    // 4. An activity's Help is the same, asking whether the Denon is on and sending its power on; Off's no longer asks
    //    about it, and asks about every other device as before.
    const helpBefore = one ? oneHelp(plain) : fourSlotHelp(plain);
    const helpAfter = one ? oneHelp(kept) : fourSlotHelp(kept);
    assert.deepEqual(helpAfter.slice(0, -1), helpBefore.slice(0, -1), name);
    const offBefore = helpBefore.at(-1)!.slice('Off: '.length).split(' | ');
    const offAfter = helpAfter.at(-1)!.slice('Off: '.length).split(' | ');
    assert.equal(offAfter.length, offBefore.length - 1, name);
    assert.ok(offAfter.every((each) => offBefore.includes(each)), name);
    if (!one) {
      assert.ok(helpAfter.some((each) => each.includes('Is the Denon on?')), name);
      assert.ok(offBefore.some((each) => each.startsWith('Is the Denon off?')), name);
      assert.ok(!offAfter.some((each) => each.includes('Denon')), name);
    }

    // 5. The Harmony 600 family's delays: every delay saved in both builds, the Denon's among them. Of the two lists
    //    mapping its power on delay without it, the switch on's and the delay menu's, as on Logitech's compile of the
    //    Harmony 700, the menu's alone is left with it, as there. Its delay variables are named by its identifier, which
    //    its number in the document gives, `fourSlotIdentifier`.
    if (!one) {
      const saves = (c: Container): string[] => fourSlotDelaySaves(c).map((save) => `${save.identifier} ${save.kind}`);
      const identifier = fourSlotIdentifier(deviceNumbers(after)[after.devices.findIndex((each) => each.name === DEVICE)]!);
      assert.deepEqual(saves(kept), saves(plain), name);
      assert.ok(saves(kept).includes(`${identifier} power on`), name);
      const delayOf = (c: Container): number => stateVariables(c)
        .find((each) => each.label === `PowerOnDelay_${identifier}`)!.index;
      assert.equal(mapping(plain, delayOf(plain)).length, 2, name);
      assert.equal(mapping(kept, delayOf(kept)).length, 1, name);
    }

  });

}
