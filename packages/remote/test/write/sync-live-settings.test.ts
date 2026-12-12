/**
 * A sync of a Harmony One reads what a person changed on the remote's own Options before it writes, and reports each
 * setting the remote holds otherwise than its configuration started it at and the document states,
 * `SyncOutcome.liveSettings`; `takeLiveSettings` keeps one in the document, and a write that keeps none puts the
 * document's value back.
 *
 * **What is claimed.**
 *
 * * **A change is found where the remote differs from both its start and the document**: the screen sounds turned
 *   off on a pretend One, in a dry run and in a commit, with what it holds, what it started at, what the document
 *   states, that the write sets the document's value, and that the document can take the remote's; a sentence for a
 *   person beside it.
 * * **Kept, it is found no more**: the document with the remote's value taken, synced again, carries no report.
 * * **Dropped, the write puts the document's value back**: after a committed sync the pretend remote reads the sounds
 *   on, its start's.
 * * **The touch panel's level is judged only against a start that sends one**: a level changed on a remote whose
 *   configuration sends Low is found where the document states Low; on a configuration that sends none it is not.
 * * **Through the write's own read**: an attached stand in whose data memory holds a change reports it the same way in
 *   a dry run, the bytes read after the unit is identified and before the first flash read.
 * * **The Remote Assistant's switch** is reported where the configuration the remote holds has one and the document
 *   states otherwise, and where the configuration written has one too, what the write leaves is not known.
 *
 * **The control**: a pretend One nobody changed carries no report, nothing differing; a Harmony 600 none either, since
 * its changes are the saved delays.
 *
 * **What is not claimed.** Anything about a remote: the pretend remote and the stand in answer what they are given.
 * That the restart after a write puts the sounds back is the start list's, `reference/remotes/harmony-one/features.md`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { load, skipUnless } from '@freeharmony-sdk/lab';
import { parse, payloadOf, recipe, type Recipe } from '@freeharmony-sdk/config/node';

import {
  liveSettingsAgainst,
  readConfig,
  readOneLiveSettings,
  takeLiveSettings,
  type OneLiveSettings,
} from '../../src/index.ts';
import { pretendReader, pretendRemote, syncDocument, type PretendRemote, type SyncOutcome } from '../../src/write.ts';
import { runSync } from './sync-attached-run.ts';

const ONE = { name: 'Harmony One', skin: 54 };
const SOURCES = { builtAt: '2026-12-06T10:00:00' };

/** A reference's document, opened by the toolkit. */
function opened(name: string): Recipe {

  const file = new URL(`../../../config/test/references/${name}.json`, import.meta.url);

  return recipe.open(JSON.parse(readFileSync(file, 'utf8')) as Recipe);

}

/** A sync of `document` to `remote`, committed or a dry run. */
async function synced(document: Recipe, remote: PretendRemote, commit: boolean): Promise<SyncOutcome> {

  return syncDocument({
    document,
    remote,
    sources: SOURCES,
    commit,
    onEvent: () => {},
    journal: () => {},
  });

}

/** What a pretend Harmony One's Options hold now, read as an application reads them. */
async function liveOn(remote: PretendRemote): Promise<OneLiveSettings> {

  const { reader, profile } = pretendReader(remote);
  const held = parse((await readConfig(reader, profile)).bytes);

  return readOneLiveSettings(reader, held);

}

test('the screen sounds turned off on a pretend Harmony One are found in a dry run and a commit, with what the write does', async () => {

  const document = opened('one-empty');

  for (const commit of [false, true]) {
    const remote = pretendRemote({
      model: ONE,
      holds: document,
      changedOnRemote: { screenSounds: false },
    });
    const outcome = await synced(document, remote, commit);
    const report = outcome.liveSettings;

    assert.ok(report !== undefined && 'found' in report, `${commit}: ${JSON.stringify(report)}`);
    assert.deepEqual(report.found, [{
      setting: 'screenSounds',
      onRemote: false,
      started: true,
      inDocument: true,
      afterWrite: 'document',
      keepable: true,
    }]);
    assert.match(report.message ?? '', /the screen sounds off on the remote, .* where the document has on; writing the document sets it on/);
  }

});

test('kept, the change is taken into the document and the same sync finds nothing more', async () => {

  const document = opened('one-empty');
  const remote = pretendRemote({
    model: ONE,
    holds: document,
    changedOnRemote: { screenSounds: false },
  });
  const first = await synced(document, remote, false);
  const found = first.liveSettings !== undefined && 'found' in first.liveSettings ? first.liveSettings.found : [];
  const kept = takeLiveSettings(document, found);

  assert.equal(kept.settings?.['screenSounds'], false);

  const again = await synced(kept, remote, false);

  assert.equal(again.liveSettings, undefined);

});

test('dropped, a committed sync puts the document\'s value back: the remote reads the sounds on afterwards', async () => {

  const document = opened('one-empty');
  const remote = pretendRemote({
    model: ONE,
    holds: document,
    changedOnRemote: { screenSounds: false },
  });

  assert.equal((await liveOn(remote)).screenSounds, false);

  const outcome = await synced(document, remote, true);

  assert.equal(outcome.result, 'written', outcome.message);
  assert.equal((await liveOn(remote)).screenSounds, true);

});

test('a level changed on the remote is found against a start that sends one, and not against a start that sends none', async () => {

  const low = recipe.setSetting(opened('one-empty'), 'screenSensitivity', 2).document;
  const sends = await synced(low, pretendRemote({
    model: ONE,
    holds: low,
    changedOnRemote: { screenSensitivity: 5 },
  }), false);

  assert.deepEqual(sends.liveSettings, {
    found: [{
      setting: 'screenSensitivity',
      onRemote: 5,
      started: 2,
      inDocument: 2,
      afterWrite: 'document',
      keepable: true,
    }],
    message: 'the screen sensitivity level 5 on the remote, set there since it started, where the document has level 2; '
      + 'writing the document sets it level 2',
  });

  // The start sends none, so a level says nothing of what a person did, and the document stating Low is written over it.
  const none = opened('one-empty');
  const sendsNone = await synced(low, pretendRemote({
    model: ONE,
    holds: none,
    changedOnRemote: { screenSensitivity: 5 },
  }), false);

  assert.equal(sendsNone.liveSettings, undefined);

});

test('an attached stand in whose data memory holds a change reports it through the write\'s own read, after the unit is identified and before the first flash read', async () => {

  const run = await runSync({ changedOnRemote: { screenSounds: false } });

  assert.equal(run.outcome.result, 'dry-run', run.outcome.message);

  const report = run.outcome.liveSettings;

  assert.ok(report !== undefined && 'found' in report, JSON.stringify(report));
  assert.deepEqual(report.found.map((one) => [one.setting, one.onRemote, one.afterWrite]), [['screenSounds', false, 'document']]);

  const gate = run.calls.indexOf('readRam 0xe12');

  assert.ok(gate > run.calls.indexOf('readUnitIdentity'), run.calls.join(', '));
  assert.ok(gate < run.calls.indexOf('readFlash'), run.calls.join(', '));

});

test('the Remote Assistant switched off on Logitech\'s compile is reported where the document has it on, and what a write leaves is not known where the configuration written has an Assistant too', skipUnless('harvest_one_two_devices'), async () => {

  const theirs = parse(payloadOf(load('harvest_one_two_devices')!));
  const document = recipe.open({ ...opened('one-empty'), settings: { startupAssistant: true } });
  const live: OneLiveSettings = {
    firmware: '3.4',
    screenSounds: true,
    screenSensitivity: 3,
    panelWord: 0x0081,
    levelSent: 0,
    startupAssistant: false,
    clock: [0, 0, 0, 0, 4, 0, 26],
  };

  assert.deepEqual(liveSettingsAgainst(live, theirs, document, theirs), [{
    setting: 'startupAssistant',
    onRemote: false,
    started: true,
    inDocument: true,
    afterWrite: 'not known',
    keepable: true,
  }]);

});

test('the control: a pretend Harmony One nobody changed carries no report, and a Harmony 600 none either', async () => {

  const one = await synced(opened('one-empty'), pretendRemote({ model: ONE, holds: opened('one-empty') }), false);

  assert.equal(one.liveSettings, undefined);

  const h600 = recipe.create({ name: 'Harmony 600' });
  const other = await synced(h600, pretendRemote({ model: { name: 'Harmony 600' }, holds: h600 }), false);

  assert.equal(other.liveSettings, undefined);

});
