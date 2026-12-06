/**
 * A sync of a Harmony One, 600, 650, 665 or 700 reads the remote's battery before it writes and reports it judged
 * against the remote's own two tests, `SyncOutcome.battery`, and writes whatever the reading: a low battery is data
 * for the application, never a refusal.
 *
 * **What is claimed.** On a pretend remote of each of the five models, given a reading, a committed sync of the
 * model's empty setup ends written and its outcome carries the judgement `judgeBattery` gives against the new
 * configuration's curve and the cut off of the build the pretend remote states: `low` at a reading under the model's
 * own Low Battery threshold, 3674 mV on the One, 2200 on the 600, 650 and 665, 2475 on the 700, and `below cut off`
 * under the build's cut off, 3400 on the One's 3.4, 1900 on the 0.2, 0.4 and 0.5 builds, 2200 on the 700's 2.8. A
 * dry run reports the same and leaves the remote holding nothing, which is where an application that warns before
 * writing reads it. **The same reading judges differently by model**, 2300 mV low on a 700 and fine on a 600, so the
 * judgement is the model's curve and not one threshold of ours.
 *
 * **And through the write's own read**: an attached stand in that answers the hardware feature read's battery detail,
 * as a remote on the cable does, synced its model's empty setup in a dry run, reports the reading judged, on each of
 * the five models, the read sent once after the unit is identified and before the first flash read. A dry run is all
 * that runs here, with no write flag; a commit through the same stand in is the write path's, and the battery read
 * sits before any erase, so a commit reads it the same way.
 *
 * **The control**: a pretend remote given no reading reports none and is written; a Harmony 300 or 350, a file put on
 * the remote, and a Harmony Touch, an answered sync, report none even given one, since `openHarmony` opens neither and
 * no read of their battery is built; an attached Harmony 700 on 2.5, a build whose answer to the read nobody read, is
 * not asked and reports none; and an attached stand in that does not answer the read reports none, says so in the
 * journal, and still reaches its dry run's end.
 *
 * **What is not claimed.** Anything about a remote: the pretend remote answers what it is given and the stand in what
 * the test hands it. The thresholds themselves are `packages/remote/test/read/battery.test.ts`'s, read in the firmware;
 * that the read answers millivolts on a unit is the battery sections of the test notes. No sync has reported a battery
 * from a unit, which is why R65 is open on every model.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { recipe, type BuildSources, type Recipe } from '@freeharmony-sdk/config/node';

import { batteryCutOffOf, type BatteryState } from '../../src/index.ts';
import { pretendRemote, syncDocument, type PretendRemote, type SyncOutcome } from '../../src/write.ts';
import { runSync } from './sync-attached-run.ts';

const SOURCES = { builtAt: '2026-12-06T10:00:00' };

/**
 * Each model a sync reads the battery of: the build its pretend remote states, its Low Battery threshold by the curve
 * every build of ours carries, its build's cut off, and a reading under each.
 */
const MODELS = [
  {
    name: 'Harmony One',
    architecture: 12,
    firmware: '3.4',
    lowAt: 3674,
    cutOff: 3400,
    low: 3600,
    below: 3399,
  },
  {
    name: 'Harmony 600',
    architecture: 14,
    firmware: '0.2',
    lowAt: 2200,
    cutOff: 1900,
    low: 2150,
    below: 1899,
  },
  {
    name: 'Harmony 650',
    architecture: 14,
    firmware: '0.4',
    lowAt: 2200,
    cutOff: 1900,
    low: 2150,
    below: 1899,
  },
  {
    name: 'Harmony 665',
    architecture: 14,
    firmware: '0.5',
    lowAt: 2200,
    cutOff: 1900,
    low: 2150,
    below: 1899,
  },
  {
    name: 'Harmony 700',
    architecture: 14,
    firmware: '2.8',
    lowAt: 2475,
    cutOff: 2200,
    low: 2300,
    below: 2199,
  },
] as const;

/** A sync of `document` to `remote`, committed or a dry run, with the journal's lines. */
async function synced(
  document: Recipe,
  remote: PretendRemote,
  commit: boolean,
  sources: BuildSources = SOURCES,
): Promise<{ outcome: SyncOutcome; lines: string[] }> {

  const lines: string[] = [];
  const outcome = await syncDocument({
    document,
    remote,
    sources,
    commit,
    onEvent: () => {},
    journal: (line) => lines.push(line),
  });

  return { outcome, lines };

}

test('a sync to a pretend Harmony One, 600, 650, 665 and 700 reports the battery judged by the model\'s own curve and cut off, and writes a low battery and one below the cut off all the same', async () => {

  assert.equal(MODELS.length, 5);

  for (const model of MODELS) {
    const document = recipe.create({ name: model.name });

    for (const [millivolts, state] of [[model.low, 'low'], [model.below, 'below cut off']] as const) {
      const remote = pretendRemote({ model: { name: model.name }, battery: millivolts });
      const { outcome } = await synced(document, remote, true);
      const said = `${model.name} at ${millivolts} mV`;

      assert.equal(outcome.result, 'written', `${said}: ${outcome.message}`);
      assert.equal(outcome.remote, 'new-configuration', said);
      assert.equal(remote.holds(), document, said);
      assert.equal(outcome.battery?.millivolts, millivolts, said);
      assert.equal(outcome.battery?.state, state, said);
      assert.equal(outcome.battery?.lowAt, model.lowAt, said);
      assert.deepEqual(outcome.battery?.cutOff, batteryCutOffOf(model.architecture, model.firmware), said);
      assert.equal(outcome.battery?.cutOff?.millivolts, model.cutOff, said);
    }
  }

});

test('a dry run reports the same judgement and writes nothing, so an application can warn before it writes', async () => {

  for (const model of MODELS) {
    const remote = pretendRemote({ model: { name: model.name }, battery: model.low });
    const { outcome } = await synced(recipe.create({ name: model.name }), remote, false);

    assert.equal(outcome.result, 'dry-run', `${model.name}: ${outcome.message}`);
    assert.equal(outcome.remote, 'as-before', model.name);
    assert.equal(remote.holds(), undefined, model.name);
    assert.equal(outcome.battery?.state, 'low', model.name);
    assert.equal(outcome.battery?.lowAt, model.lowAt, model.name);
  }

});

test('the same reading judges by the model: 2300 mV is low on a Harmony 700 and fine on a Harmony 600', async () => {

  const states = new Map<string, BatteryState | undefined>();
  for (const name of ['Harmony 600', 'Harmony 700']) {
    const { outcome } = await synced(recipe.create({ name }), pretendRemote({ model: { name }, battery: 2300 }), false);
    states.set(name, outcome.battery?.state);
  }

  assert.deepEqual([...states], [['Harmony 600', 'fine'], ['Harmony 700', 'low']]);

});

test('a sync of an attached stand in reads the battery once, after the unit is identified and before the first flash read, and reports it judged, on each of the five models', async () => {

  for (const model of MODELS) {
    const run = await runSync({ model: model.name, battery: model.low });

    assert.equal(run.outcome.result, 'dry-run', `${model.name}: ${run.outcome.message}`);
    assert.equal(run.outcome.battery?.millivolts, model.low, model.name);
    assert.equal(run.outcome.battery?.state, 'low', model.name);
    assert.equal(run.outcome.battery?.lowAt, model.lowAt, model.name);
    assert.equal(run.outcome.battery?.cutOff?.millivolts, model.cutOff, model.name);

    const asked = run.calls.indexOf('readHardwareFeature 1');

    assert.equal(run.calls.filter((call) => call.startsWith('readHardwareFeature')).length, 1, model.name);
    assert.ok(asked > run.calls.indexOf('readUnitIdentity'), `${model.name}: ${run.calls.join(', ')}`);
    assert.ok(asked < run.calls.indexOf('readFlash'), `${model.name}: ${run.calls.join(', ')}`);
  }

});

test('the control: a pretend remote given no reading reports none and is written all the same', async () => {

  for (const model of MODELS) {
    const { outcome } = await synced(recipe.create({ name: model.name }), pretendRemote({ model: { name: model.name } }), true);

    assert.equal(outcome.result, 'written', model.name);
    assert.equal(outcome.battery, undefined, model.name);
  }

});

test('the control: a Harmony 300, 350 and Touch report no battery even given one', async () => {

  for (const name of ['Harmony 300', 'Harmony 350']) {
    const { outcome } = await synced(recipe.create({ name }), pretendRemote({ model: { name }, battery: 1000 }), true);

    assert.equal(outcome.result, 'written', name);
    assert.equal(outcome.battery, undefined, name);
  }

  // The Harmony Touch's reference recipe and the invented account the references are built with, as the contract's
  // own Touch tests build them, with a household address on a domain that resolves nowhere.
  const references = new URL('../../../config/test/references/', import.meta.url);
  const document = recipe.open(JSON.parse(readFileSync(new URL('touch-test.json', references), 'utf8')));
  const account = JSON.parse(readFileSync(new URL('john-doe-account.json', references), 'utf8')) as {
    context: Record<string, unknown>;
  };
  const sources: BuildSources = {
    ...SOURCES,
    account: {
      ...account,
      context: {
        ...account.context,
        HouseholdUserProfileUri: 'https://example.invalid/john-doe/household',
      },
    } as never,
  };
  const touch = { name: 'Harmony Touch', skin: 99 };
  const { outcome } = await synced(document, pretendRemote({ model: touch, battery: 1000 }), true, sources);

  assert.equal(outcome.result, 'written', outcome.message);
  assert.equal(outcome.battery, undefined);

});

test('the control: an attached Harmony 700 on 2.5 is not asked for its battery, and a stand in that does not answer the read reports none and reaches its end', async () => {

  const unread = await runSync({ model: 'Harmony 700', firmware: 0x25, battery: 2300 });

  assert.equal(unread.outcome.result, 'dry-run', unread.outcome.message);
  assert.equal(unread.outcome.battery, undefined);
  assert.equal(unread.calls.some((call) => call.startsWith('readHardwareFeature')), false);

  // No reading given: the stand in fails the read, as a remote that does not answer it would.
  const silent = await runSync({ model: 'Harmony 650' });

  assert.equal(silent.outcome.result, 'dry-run', silent.outcome.message);
  assert.equal(silent.outcome.battery, undefined);
  assert.equal(silent.calls.includes('readHardwareFeature 1'), true);
  assert.equal(silent.lines.filter((line) => line.includes('battery not read: ')).length, 1, silent.lines.join('\n'));

});
