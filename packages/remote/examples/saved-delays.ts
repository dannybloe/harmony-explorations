// A Harmony 650 whose owner changed a delay on the remote itself, with Help
// held: the sync reads it before it writes, reports it, and the toolkit takes
// it into the document.
import assert from 'node:assert/strict';

import { recipe, type Recipe } from '@freeharmony-sdk/config/node';
import { pretendRemote, syncDocument } from '@freeharmony-sdk/remote/write';

import { livingRoom } from './library.ts';

const model = { name: 'Harmony 650' };
const document = livingRoom(model);

// What the remote saved for itself: 9.9 seconds after switching on, for the
// document's first device, whose key is its number, 1; and a pause under a
// key no device of this document has, left by an earlier setup.
const remote = pretendRemote({
  model,
  savedDelays: [
    {
      key: 1,
      delay: 'power on',
      tenths: 99,
    },
    {
      key: 7,
      delay: 'inter device',
      tenths: 5,
    },
  ],
});

/** A committed sync of `setup` to the remote. */
async function sync(setup: Recipe) {

  return syncDocument({
    document: setup,
    remote,
    sources: { builtAt: '2026-11-29T10:00:00' },
    commit: true,
    onEvent: () => {},
    journal: () => {},
  });

}

const first = await sync(document);
assert.equal(first.result, 'written');

// The report: the television's delay, which the remote keeps using over the
// document's, and the pause no device reads, which the remote erases at its
// next start. A sentence for a person says the same.
const report = first.savedDelays;
assert.ok(report !== undefined && 'found' in report);

const [kept, swept] = report.found;
assert.equal(kept?.device?.name, 'Television');
assert.equal(kept?.fate, 'kept');
assert.equal(kept?.savedMs, 9900);
assert.equal(swept?.device, undefined);
assert.equal(swept?.fate, 'swept');
assert.match(report.message ?? '', /the remote erases at its next start/);

// Taken into the document, the television's own delay is the one the remote
// saved, and the next sync has nothing to report.
const taken = recipe.takeSavedDelays(document, report.found).document;
assert.equal(taken.devices[0]?.timing?.powerOnDelay, 9900);

const second = await sync(taken);
assert.deepEqual(second.savedDelays, { found: [] });
