/**
 * A sync says which names its build cut short: on its outcome, `SyncOutcome.cutNames`, and in its journal, as it says
 * the activities its build left out.
 *
 * **What is claimed.** A Harmony 650 document whose one device is called Television, 71 pixels in the label font
 * where a corner of a device list holds 59, is synced to a pretend Harmony 650 and written; its outcome names the cut,
 * the device, its id, the place and what the row draws, and its journal has a line of it. The control is the same
 * document with a name that fits: no line and no `cutNames` on the outcome.
 *
 * **What is not claimed.** Anything about a remote: the pretend remote holds what it is given in memory. That the
 * build draws the cut is `packages/config/test/families/fromrecipe.test.ts`'s.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { recipe, type Recipe } from '@freeharmony-sdk/config/node';

import { pretendRemote, syncDocument } from '../../src/write.ts';

const H650 = { name: 'Harmony 650' };

/**
 * The first device of the Harmony 650 test setup, the television, alone in a document and called `name`. A sync
 * builds its document itself, and what is claimed is that it hands on what that build says, so the document holds
 * the one device whose name the build cuts and nothing that only makes the build longer.
 */
function named(name: string): Recipe {

  const file = new URL('../../../config/test/references/h650-test.json', import.meta.url);
  const whole = JSON.parse(readFileSync(file, 'utf8')) as Recipe;
  const document = recipe.open({
    ...whole,
    devices: whole.devices.slice(0, 1),
    activities: [],
  });

  return recipe.setDevice(document, document.devices[0]!.id!, { name }).document;

}

/** A committed sync of `document` to a pretend Harmony 650: its outcome and its journal's lines. */
async function synced(document: Recipe) {

  const lines: string[] = [];
  const outcome = await syncDocument({
    document,
    remote: pretendRemote({ model: H650 }),
    sources: { builtAt: '2026-11-25T10:00:00' },
    commit: true,
    onEvent: () => {},
    journal: (line) => lines.push(line),
  });

  return { outcome, lines };

}

test('a sync whose build cut a name short says so on its outcome and in its journal, and one that cut none says nothing', async () => {
  const cut = await synced(named('Television'));
  assert.equal(cut.outcome.result, 'written', cut.outcome.message);
  assert.deepEqual(cut.outcome.cutNames, [
    { owner: 'device', id: 'd1', name: 'Television', place: 'device-list-row', drawn: ['Televis..'] },
    // The delay fixing menu's sentences, which fit their three lines with the name cut one letter shorter.
    { owner: 'device', id: 'd1', name: 'Television', place: 'help-question', drawn: ['Televi..'] },
  ]);
  assert.equal(cut.lines.filter((line) => line.endsWith('cut short, device Television (d1) at its device-list-row: Televis..')).length, 1);

  // The control: a name that fits is drawn whole, and neither the outcome nor the journal names a cut.
  const whole = await synced(named('TV'));
  assert.equal(whole.outcome.result, 'written', whole.outcome.message);
  assert.equal(whole.outcome.cutNames, undefined);
  assert.equal(whole.lines.some((line) => line.includes('cut short')), false);
});
