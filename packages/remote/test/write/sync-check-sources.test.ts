/**
 * The sync's check judges a document by the build it stands for: a build told to leave our record out,
 * `BuildSources.record` false, is checked with the record left out, `CheckSources.record`, decision 48.
 *
 * **What is claimed.** A document whose record is too large to carry is refused at the check when the build would
 * write the record, and synced when the build leaves it out; the pretend remote holds the build in the second case
 * and is as it was in the first. The control is the first case: without the source the check refuses.
 *
 * **What is not claimed.** Anything about a remote: the pretend remote holds what it is given in memory.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { recipe } from '@freeharmony-sdk/config/node';

import { pretendRemote, syncDocument } from '../../src/write.ts';

const ONE = { name: 'Harmony One' };

/** The empty Harmony One document with an `about` of letters that deflate poorly, so its record passes 64 KiB. */
function tooLargeToCarry() {
  let seed = 11;
  const about = Array.from({ length: 120000 }, () => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return String.fromCharCode(0x21 + ((seed >>> 16) % 90));
  }).join('');
  return recipe.open({ ...recipe.create(ONE), about });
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
  assert.match(refused.message ?? '', /too large to carry/);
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
