/**
 * The configuration hash a Harmony Touch answers, held against the two names of this package that lean on it:
 * `hashOf`, which takes the tags out of the answer, and `HASHED`, the four documents whose tags they are, in
 * the order the remote joins them.
 *
 * **What leans on it.** Whether a remote still holds what its record says is decided for a Touch by this
 * hash: `recordheld.ts` joins the record's tags for the documents `HASHED` names, in that order, and compares
 * the result with what `hashOf` reads out of the remote's answer, and a read back refuses when the two
 * differ. Both would say "differs" of a remote that holds its record exactly if the order or the membership
 * of `HASHED` were wrong, and "holds" of nothing at all.
 *
 * **The measurement.** The answer the bench Harmony Touch gave to `getconfighash` after Logitech's client had
 * synced it, the lab's `touch_confighash_read`, and the tags that client wrote with each document in the
 * recording of that sync, `touch_full_sync_recording`. Two sources with nothing in common: one is a reply
 * read off the remote by this project's request session, the other a recording of somebody else's client.
 *
 * **And the hash after syncs of ours**, which is the case the check meets in use: a record holds the tags of
 * the set this project delivered, and the remote's hash has to be those. Three groups of reads the lab keeps,
 * each taken through the request rail around a sync the answerer ran:
 *
 * * around the sync that answered nothing new, where the hash before and after is the first read's, so a sync
 *   in which every answer is 304 leaves the four tags as they were;
 * * after the sync that delivered a whole set of ours, where it is that set's four tags joined in `HASHED`'s
 *   order and no longer the hash before;
 * * around the four syncs that each changed one value. Two changed the button maps, which is outside the four,
 *   and the hash stayed the own set's through both; two changed the activity list, and the hash moved to each
 *   set's tags after its sync. Eight reads: the own set's five times, the changed set's twice, the put back
 *   set's once.
 *
 * **What a remote answers while a sync is marked running.** The first sync this project answered stopped
 * half way, and the hash asked for then came back 202 with no tags: `statusOf` reads 202 and `hashOf` nothing,
 * which is the pair the record check tells "a sync is running" from "the remote answered no tags" by. The
 * abort answered 200, the hash after it was the hash before the run and the first read's, so an abort clears
 * the mark and touches no stored document, and the restart answered 200.
 *
 * **Which architectures.** The Harmony Touch on firmware 4.15.330, one unit, one account. A hub running the
 * same engine is not checked.
 *
 * **What would falsify it**: a hash that is not those four tags in `HASHED`'s order; another order of the
 * four that gives the same text; the tag of a document outside `HASHED` found in the hash; a hash that moved
 * on a sync delivering nothing or a button map alone, or stayed on one delivering an activity list; tags
 * read out of a 202.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import * as lab from '@freeharmony-sdk/lab';
import { answersWritten, commands, records, resource, sessions } from '@freeharmony-sdk/testkit/touch-recording';

import { HASHED, hashOf } from '../../src/touchreadback.ts';
import { prepareSet, statusOf, type TouchSet } from '../../src/touchsync.ts';

const FULL = 'touch_full_sync_recording';
const HASH = 'touch_confighash_read';

/** The tag Logitech's client handed the remote with each configuration document of the recorded sync. */
function tagsDelivered(): Map<string, string> {

  const hlapi = sessions(commands(records(FULL))).filter((one) => one.path === '/sys/hlapi');
  const out = new Map<string, string>();

  for (const answer of answersWritten(hlapi)) {
    if (answer.etag && answer.uri.startsWith('harmony://')) out.set(resource(answer.uri), answer.etag);
  }

  return out;

}

/** The hash the unit answered, read by the function a read back reads it with. */
function hashAnswered(): string {

  const hash = hashOf(new TextDecoder().decode(lab.require_(HASH)));

  assert.notEqual(hash, undefined, 'the answer carries its tags after result=');

  return hash!;

}

/** Every order of a list. */
function orders<T>(all: readonly T[]): T[][] {

  if (all.length <= 1) return [[...all]];

  return all.flatMap((one, at) => orders([...all.slice(0, at), ...all.slice(at + 1)]).map((rest) => [one, ...rest]));

}

test('the hash the unit answered is the tags of the four documents the read back names, joined in the order it names them, and in no other of the 24 orders',
  lab.skipUnless(FULL, HASH), () => {
    const tags = tagsDelivered();
    const hash = hashAnswered();
    const joined = (names: readonly string[]): string => names.map((name) => tags.get(name)).join('');

    assert.deepEqual(HASHED.map((name) => tags.has(name)), [true, true, true, true], 'the sync delivered a tag with each');
    assert.equal(hash, joined(HASHED));

    // The order is the claim and not the tags' shape: of the 24 orders of the four, the list's own alone gives it.
    const giving = orders(HASHED).filter((order) => joined(order) === hash);

    assert.equal(orders(HASHED).length, 24);
    assert.deepEqual(giving, [HASHED]);
  });

test('the tags of the two documents outside the four, the button maps and the settings, are not in the hash',
  lab.skipUnless(FULL, HASH), () => {
    const tags = tagsDelivered();
    const hash = hashAnswered();
    const outside = [...tags.keys()].filter((name) => !HASHED.includes(name)).sort();

    // Six documents were delivered with a tag, so two are outside the four, and a change to either leaves
    // the hash as it was: a record is held to them by another route.
    assert.deepEqual(outside, ['MapList', 'Settings']);
    assert.deepEqual(outside.map((name) => hash.includes(tags.get(name)!)), [false, false]);
  });

test('hashOf gives nothing for an answer that is no request answer, that is not JSON, or whose result does not open with result=', () => {
  // The refusals, on made up text, so the two tests above cannot pass on an answer `hashOf` did not read.
  assert.equal(hashOf('Response,{"errorCode":"200","result":"result=ab"}'), 'ab');
  assert.equal(hashOf('{"errorCode":"200","result":"result=ab"}'), undefined);
  assert.equal(hashOf('Response,not json'), undefined);
  assert.equal(hashOf('Response,{"errorCode":"200","result":"ab"}'), undefined);
  assert.equal(hashOf('Response,{"errorCode":"200"}'), undefined);
});

/** A kept answer of the remote, as text. */
const answer = (name: string): string => new TextDecoder().decode(lab.require_(name));

/**
 * The hash a remote holding a set of ours reports, as the record check builds it: the set's tags for the four
 * documents, through the gate a set passes before a sync, joined in `HASHED`'s order with their quotes out.
 */
function hashOfSet(name: string): string {

  const prepared = prepareSet(JSON.parse(answer(name)) as TouchSet);

  if ('refusals' in prepared) assert.fail(`${name}: the gate refuses a set a remote took: ${prepared.refusals.join('; ')}`);

  const tags = HASHED.map((key) => prepared.set.entries.get(key)?.etag);

  assert.deepEqual(tags.map((tag) => typeof tag), ['string', 'string', 'string', 'string'], `${name} states a tag for each of the four`);

  return tags.map((tag) => tag!.replace(/"/g, '')).join('');

}

const SECOND = ['touch_second_sync_confighash_before', 'touch_second_sync_confighash_after'] as const;

test('a sync answered with nothing new leaves the hash as it was: read before and after it, both 200, both the first read\'s',
  lab.skipUnless(HASH, ...SECOND), () => {
    const first = hashAnswered();

    assert.deepEqual(SECOND.map((name) => statusOf(answer(name))), ['200', '200']);
    assert.deepEqual(SECOND.map((name) => hashOf(answer(name))), [first, first]);
  });

const OWN_SET = 'touch_own_set';
const OWN_AFTER = 'touch_own_set_confighash_after';

test('after the sync that delivered a whole set of ours the hash is that set\'s four tags in the read back\'s order, and no longer the hash before',
  lab.skipUnless(OWN_SET, OWN_AFTER, SECOND[1]), () => {
    const after = hashOf(answer(OWN_AFTER));

    assert.equal(statusOf(answer(OWN_AFTER)), '200');
    assert.equal(after, hashOfSet(OWN_SET));

    // The hash the remote held when that sync began is the one read after the sync before it.
    assert.notEqual(after, hashOf(answer(SECOND[1])));
  });

/** The four syncs that each changed one value, with the set each delivered. */
const CHANGED = ['touch_changed_set_delay', 'touch_changed_set_delay_back', 'touch_changed_set_label', 'touch_changed_set_label_back'] as const;

/** The hash reads around them, in the order taken: before and after the first, the second, the third, the fourth. */
const AROUND = [1, 2, 3, 4].flatMap((n) => [`touch_changed_confighash_${n}_before`, `touch_changed_confighash_${n}_after`]);

test('through four syncs that each changed one value the hash stays the own set\'s while a button map changes and moves with the activity list: eight reads, the own set\'s five times, the changed set\'s twice, the put back set\'s once',
  lab.skipUnless(OWN_SET, ...CHANGED, ...AROUND), () => {
    const own = hashOfSet(OWN_SET);
    const [delay, delayBack, label, labelBack] = CHANGED.map(hashOfSet);

    // The two sets that changed a button map state the own set's four tags, since the button maps are outside
    // the four; the two that changed the activity list each state a hash of their own.
    assert.deepEqual([delay, delayBack], [own, own]);
    assert.equal(new Set([own, label, labelBack]).size, 3, 'three different hashes');

    assert.deepEqual(AROUND.map((name) => statusOf(answer(name))), Array(8).fill('200'));
    assert.deepEqual(AROUND.map((name) => hashOf(answer(name))), [own, own, own, own, own, label, label, labelBack]);
  });

const RECOVERY = {
  before: 'touch_first_sync_confighash_before',
  running: 'touch_recovery_confighash_running',
  abort: 'touch_recovery_abort',
  after: 'touch_recovery_confighash_after',
  restart: 'touch_recovery_reboot',
} as const;

test('while a sync is marked running the hash request answers 202 and no tags; the abort answers 200, the hash after it is the hash before the run and the first read\'s, and the restart answers 200',
  lab.skipUnless(HASH, ...Object.values(RECOVERY)), () => {
    // What the record check tells a running sync by: a status of 202, and `hashOf` giving nothing.
    assert.deepEqual([statusOf(answer(RECOVERY.running)), hashOf(answer(RECOVERY.running))], ['202', undefined]);

    // The abort and the restart, each answered 200.
    assert.deepEqual([statusOf(answer(RECOVERY.abort)), statusOf(answer(RECOVERY.restart))], ['200', '200']);

    // The abort cleared the mark and touched no stored document: the same four tags as before the run.
    const first = hashAnswered();

    assert.deepEqual(
      [statusOf(answer(RECOVERY.before)), statusOf(answer(RECOVERY.after))],
      ['200', '200'],
    );
    assert.deepEqual([hashOf(answer(RECOVERY.before)), hashOf(answer(RECOVERY.after))], [first, first]);
  });
