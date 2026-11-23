/**
 * The sync's check judges a document by the build it stands for: a build told to leave our record out,
 * `BuildSources.record` false, is checked with the record left out, `CheckSources.record`, decisions 48 and 52.
 *
 * **What is claimed.** A document whose record is too large to carry is refused at the check when the build would
 * write the record, and synced when the build leaves it out; the pretend remote holds the build in the second case
 * and is as it was in the first. The control is the first case: without the source the check refuses.
 *
 * **What is not claimed.** Anything about a remote: the pretend remote holds what it is given in memory.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { recipe, type Recipe } from '@freeharmony-sdk/config/node';

import { pretendRemote, syncDocument } from '../../src/write.ts';

const ONE = { name: 'Harmony One' };

/**
 * The Harmony One test setup with its first device's catalogue manufacturer 9000 letters long, so its record passes
 * 8 KiB: the record names each device's manufacturer, and the build reads it nowhere else.
 */
function tooLargeToCarry() {

  const file = new URL('../../../config/test/references/one-test.json', import.meta.url);
  const one = JSON.parse(readFileSync(file, 'utf8')) as Recipe;
  const [first, ...rest] = one.devices;
  const definition = first!.definition!;

  const longer = {
    ...first!,
    definition: {
      ...definition,
      record: {
        ...definition.record,
        manufacturer: 'L'.repeat(9000),
      },
    },
  };

  return recipe.open({ ...one, devices: [longer, ...rest] });

}

test('a sync whose build leaves our record out checks the document without it, and one that writes it is refused at the check', async () => {
  const document = tooLargeToCarry();
  const journal = (): void => {};

  // The control: the build would write the record, so the check refuses the document and nothing reaches the remote.
  const carried = pretendRemote({ model: ONE });
  const refused = await syncDocument({
    document,
    remote: carried,
    sources: { builtAt: '2026-11-14T10:00:00' },
    commit: true,
    onEvent: () => {},
    journal,
  });
  assert.equal(refused.result, 'refused', refused.message);
  assert.equal(refused.remote, 'as-before');
  assert.match(refused.message ?? '', /too long to carry/);
  assert.equal(carried.holds(), undefined);

  // Left out, the record is not judged, and the same document is synced.
  const left = pretendRemote({ model: ONE });
  const written = await syncDocument({
    document,
    remote: left,
    sources: { builtAt: '2026-11-14T10:00:00', record: false },
    commit: true,
    onEvent: () => {},
    journal,
  });
  assert.equal(written.result, 'written', written.message);
  assert.equal(left.holds(), document);
});
