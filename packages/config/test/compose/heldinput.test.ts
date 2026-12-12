/**
 * **A device that picks its input from a menu on its own screen ends on the right one**: an input reached by a press
 * that opens the menu, a pause, a key held for a time, steps and a press that chooses, built on the Harmony One and on
 * the Harmony 600, 650, 665 and 700 as Logitech's compiles hold it, `CatalogueDevicePlan.held`.
 *
 * **What the compiles show.** The catalogue's Philips 55POS9002 picks five of its inputs from its own menu. Logitech's
 * compile of a setup putting it on Satellite, read off a Harmony 700 after a MyHarmony sync, and the service's compile
 * of the same setup for a Harmony One, both send Satellite as Source and a wait of a tenth, a bare wait of three
 * tenths, DirectionUp held for two seconds as a record of its own, nineteen frames with no held block, toggling, and a
 * wait of a tenth, DirectionDown and a tenth, and OK and a tenth; each further menu input sends one DirectionDown more.
 * The Harmony One's compile opens each of those records with the television's delay between devices, 500 ms, where
 * the Harmony 700's opens none; a build of ours sends an input step on the One from the command's own record with no
 * such silence, as it always has, and builds the held one the same way.
 *
 * **What is claimed.**
 *
 * 1. **The toolkit's check and the build agree**: the Philips added through the toolkit and put on Satellite by TV
 *    kijken lists nothing as not built and no error, and the build takes it.
 * 2. **The start sends Satellite as the compiles do**: from the Philips's first input send on, its sends and waits are
 *    the compiles', step for step, by the codes each sends.
 * 3. **The held send is a record of its own, as the compiles hold it**: one block of nineteen frames, about two
 *    seconds, no held block, toggling, beside the record DirectionUp's key sends.
 * 4. **Each menu input adds a step**: the five inputs reached through the menu send DirectionDown once to five times.
 *
 * **Scope.** The test setups of the Harmony One and of the Harmony 600, 650, 665 and 700, cut to TV kijken, the
 * catalogue's Philips in its LG television's place. Read in configurations built here; no remote is involved.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { IR_ARCHIVE_SAMPLE, needing, skipWithoutIrArchiveSample, slow } from '@freeharmony-sdk/lab';
import '../../src/support/resources.node.ts';
import {
  archiveSourceAt, beginTakeover, buildFromRecipe, fetchDevice, parse, recipe, type Recipe,
} from '../../src/node.ts';
import type { Container } from '../../src/container/gspm.ts';
import { devices } from '../../src/inventory/inventory.ts';
import { activities, activityStartSteps } from '../../src/inventory/activities.ts';
import { referenceCutTo } from '../references/shared.ts';

const FOLDER = fileURLToPath(new URL('../references/', import.meta.url));
const INDEX = JSON.parse(readFileSync(join(FOLDER, 'references.json'), 'utf8')) as { name: string; builtAt?: string }[];

/** The references of the compiled families whose build sends an input held for a time. */
const COMPILED = ['one-test', 'h650-test', 'h600-five', 'h665-test', 'h700-test-bright'] as const;

/** The television whose inputs are picked from its own menu, and the name the document gives it. */
const PHILIPS = { entry: 'Philips/55POS9002', manufacturer: 'Philips', model: '55POS9002' };
const TV = 'Philips TV';

/** The Philips's codes the menu inputs send, by the number its codeset states each by. */
const SOURCE = '7_0_ffc7';
const UP = '7_0_ffa7';
const DOWN = '7_0_ffa6';
const OK = '7_0_ffa3';

/**
 * **Satellite as both compiles send it**, read off them as below: each send by its code and the wait after it, a `+`
 * marking a wait that follows a send, and the bare wait of three tenths after Source.
 */
const SATELLITE = [
  `send ${SOURCE}`, 'wait 1+', 'wait 3', `send ${UP}`, 'wait 1+', `send ${DOWN}`, 'wait 1+', `send ${OK}`, 'wait 1+',
];

/** The frames of DirectionUp held for two seconds, in both compiles. */
const HELD_FRAMES = 19;

/** When a reference was built, the moment its builds here are made at. */
const builtAtOf = (name: string): string => INDEX.find((one) => one.name === name)!.builtAt!;

/**
 * A reference cut to TV kijken with the Philips added and put on Satellite in its LG television's place, through the
 * toolkit; the LG television stays in the document, used by no activity.
 */
async function withPhilips(name: string): Promise<Recipe> {

  const json = JSON.parse(readFileSync(join(FOLDER, `${name}.json`), 'utf8')) as Recipe;
  const tv = await fetchDevice([archiveSourceAt(IR_ARCHIVE_SAMPLE as string)], {
    source: 'archive',
    ...PHILIPS,
    match: 1,
  });

  const added = recipe.addDevice(recipe.open(referenceCutTo(json, ['TV kijken'])), { name: TV, device: tv }).document;
  const idOf = (device: string): string => added.devices.find((one) => one.name === device)!.id!;
  const watch = added.activities[0]!;
  const members = watch.devices.map((one) => (one.device === 'LG TV'
    ? { device: idOf(TV), input: 'Satellite', roles: one.roles }
    : { ...one, device: idOf(one.device) }));

  return recipe.setActivity(added, watch.id!, { devices: members }).document;

}

/** A build of `document`, our record left out. */
function built(document: Recipe, builtAt: string): Container {

  const made = buildFromRecipe(document, { builtAt, record: false });
  assert.equal(made.kind, 'configuration');

  return parse((made as { bytes: Uint8Array }).bytes);

}

for (const name of COMPILED) {

  test(`the ${name} reference cut to TV kijken with the catalogue's Philips on Satellite, an input picked from its own menu: the check lists nothing, and the start sends Source, a pause, DirectionUp held as a record of its own, DirectionDown and OK as Logitech's compiles do`, needing(skipWithoutIrArchiveSample(), slow()), async () => {

    const document = await withPhilips(name);

    // 1. Nothing not built and no error.
    assert.deepEqual(recipe.check(document).filter((one) => one.code === 'not-built' || one.severity === 'error'), [], name);

    const c = built(document, builtAtOf(name));
    const takeover = beginTakeover(c);
    const tv = takeover.devices.find((one) => one.name === TV)!;
    const group = devices(c).find((one) => one.name === 'Philips_TV')!.group!;
    const numberOf = (record: number): string => tv.stored[record]?.number ?? `record ${record}`;

    // 2. TV kijken's start, from the Philips's first input send on: its sends and waits are the compiles'.
    const [watch] = activities(c);
    const steps = activityStartSteps(c, watch!.set)
      .filter((one) => one.group === group)
      .map((one) => `${one.kind === 'send' ? `send ${numberOf(one.value)}` : `wait ${one.value}`}${one.followsSend ? '+' : ''}`);
    const from = steps.indexOf(`send ${SOURCE}`);
    assert.ok(from >= 0, name);
    assert.deepEqual(steps.slice(from), SATELLITE, name);

    // 3. The held send's record: one block of nineteen frames, about two seconds, no held block and toggling, where
    //    DirectionUp's own record, the one its key sends, has a held block. The frames are counted by RC6's leader.
    const input = tv.variables.find((one) => one.name === 'Input')!;
    const satellite = input.moves.find((one) => one.to === 0)!;
    const sent = satellite.steps.flatMap((one) => ('code' in one ? [one.code] : []));
    const heldRecord = sent[1]!;
    const kept = tv.stored[heldRecord]!.kept!;
    const leader = kept.learned![0]!;
    assert.equal(numberOf(heldRecord), UP, name);
    assert.equal(kept.learned!.filter((word) => word === leader).length, HELD_FRAMES, name);
    assert.ok(Math.abs(kept.learned!.reduce((sum, word) => sum + word, 0) / 1000 - 2044.8) < 0.1, name);
    assert.equal(kept.held, undefined, name);
    assert.ok(kept.toggled !== undefined, name);
    const keyRecords = tv.stored
      .map((one, record) => ({ one, record }))
      .filter((each) => each.one?.number === UP && each.record !== heldRecord);
    assert.equal(keyRecords.length, 1, name);
    assert.ok(keyRecords[0]!.one!.kept!.held !== undefined, name);

    // 4. The five inputs reached through the menu: Source, the pause, DirectionUp held, DirectionDown once more for
    //    each, and OK, as the compiles hold them.
    const menu = input.moves
      .filter((one) => one.steps.some((step) => 'code' in step && numberOf(step.code) === SOURCE))
      .sort((a, b) => a.to - b.to)
      .map((one) => one.steps.map((step) => ('code' in step ? numberOf(step.code) : 'pause' in step ? `pause ${step.pause}` : '?')).join(' '));
    assert.deepEqual(menu, [1, 2, 3, 4, 5].map((downs) => [SOURCE, 'pause 3', UP, ...Array<string>(downs).fill(DOWN), OK].join(' ')), name);

  });

}
