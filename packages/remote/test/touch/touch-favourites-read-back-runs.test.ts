/**
 * The three favourites documents read back off the bench Harmony Touch, as they ran: the user's, the tuning device's
 * and the line up, each asked back by the route the six configuration documents came back by, a resource put naming the
 * address with a tag and no document, after which the next request list hands the document over as stored, and an
 * answer of 200 for the address clears what the put queued, `reference/architectures/harmony-touch/api/proxy.md` "Can a
 * stored document be read back".
 *
 * **What was run.** `packages/remote/bin/touch-read-back.ts --asked <kept list> --commit`, once for each, the address
 * taken from a kept request list answer of a sync in which the remote asked for that document, and the tag one made
 * for the run, since the remote asks for a favourites document with no tag in every sync and no host knows the tag its
 * index holds. Every exchange is kept in the lab's `reads/`, one folder per run, numbered as the run made it, with the
 * document as handed over and as decoded beside them. `docs/test-notes/harmony-touch.md` "The three favourites
 * documents read back" is the bench's account. The adoption reads them back the same way, `adoptTouch`.
 *
 * **What this holds, each against something independent of it.**
 *
 * 1. **The replay.** Each run's kept answers are handed, in order, to `readBackOnSession` through a stand in session
 *    that holds every line the function sends to the line the run kept, a session's fresh identifier aside. So the
 *    function, given what the remote answered, sends what was sent and returns what was returned: the document the run
 *    kept, decoded the same, and the text handed over byte for byte. The exchanges are `confighash`, `provisioning`,
 *    `request-list-before`, `put`, `request-list`, `clearing-answer` and `confighash-after`. No record's tags are
 *    passed: `getconfighash` reports none of a favourites document, so the tags would decide nothing sent.
 * 2. **Each document is the one the last put back delivered, in content**: the lab's
 *    `work/no-favourites-touch/back/set.json`, the set that gave the remote its three favourites documents back after a
 *    set with no favourites activity, compared as JSON whatever the key order, since the remote's encoder writes keys in
 *    its own, and none of the three comes back in the delivered order. The address each put named is the one the set
 *    answered; the tag it carried is not the set's, being the run's.
 * 3. **The six's tags stayed**: `getconfighash` answered 200 before and after every run with one and the same text, so
 *    a favourites document's put changes no configuration document's tag, as the engine is read to reload nothing for
 *    an address that is not a configuration's.
 * 4. **The addresses are the ones an adoption reads back**: the three request lists of the bench adoption's own sync
 *    that named a favourites document each asked for one, untagged, and `favouritesAskedIn` over them gives exactly the
 *    three addresses the runs put, in the order user, device, line up.
 * 5. **The list after each put handed over one entry**, a put of the address under the tag sent, and the list before
 *    each put was empty.
 *
 * **The controls.** A replay of the user's favourites with another tag sends a put the run did not send, and the list
 * that then hands over the run's tag is refused after the clearing answer, so the tag comparison bites; and each
 * document compared with the set's other two favourites documents differs from both, so item 2 can fail.
 *
 * **What would have falsified it**: a line the function sends that the run did not, a document unlike the delivered
 * one, a hash after a run unlike the one before it, or an adoption list naming an address no run put.
 *
 * **Sources checked first**: the lab's `work/touch-read-back/NOTES.md` section 5 and `work/touch-backup-all/
 * NOTES-pictures.md` section 6, which read the favourites put in the decompiled engine of the production build, and
 * `touch-read-back-runs.test.ts`, the six's runs, whose shape this follows. Logitech's client never sends the request
 * over the cable. **Which architectures**: the Harmony Touch on firmware 4.15.330, one unit, one run per document; its
 * firmware reports 17 and Logitech's templates file it under 18.
 *
 * The kept exchanges hold the account's numbers, its addresses and the tags: this file compares them and prints none of
 * them, so its assertions on them say only whether two things are equal.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

import * as lab from '@freeharmony-sdk/lab';
import type { TouchAnswer, TouchRequestSession } from '@freeharmony-sdk/usb/touchsession';

import {
  TouchReadBackRefusal,
  decodeHandedOver,
  hashOf,
  readBackOnSession,
  type TouchReadBack,
} from '../../src/touchreadback.ts';
import { favouritesAskedIn, statusOf, type RemoteRequest } from '../../src/touchsync.ts';

/** The put back set that last delivered the three, which the remote held while they were read back. */
const SET = 'touch_read_back_favourites_set';

/** The three request lists of the adoption's own sync that each asked for a favourites document. */
const ASKED = [1, 2, 3].map((n) => `touch_read_back_favourites_asked_${n}`);

/** What every run asked, in order, as it kept its exchanges. */
const WHOLE = [
  'confighash',
  'provisioning',
  'request-list-before',
  'put',
  'request-list',
  'clearing-answer',
  'confighash-after',
];

/** One kept run: its fixtures' prefix, and the document as the rail names it. */
interface Run {
  readonly prefix: string;
  readonly document: string;
}

const RUNS: readonly Run[] = [
  { prefix: 'touch_read_back_user_favourites_', document: 'user favourites' },
  { prefix: 'touch_read_back_device_favourites_', document: 'device favourites' },
  { prefix: 'touch_read_back_line_up_', document: 'line up' },
];

const text = (fixture: string): string => new TextDecoder().decode(lab.require_(fixture));

/** The body of an answer in the long form, `Response,` and its JSON. */
const bodyOf = (answer: string): { errorCode?: unknown; result?: unknown } =>
  JSON.parse(answer.slice('Response,'.length)) as { errorCode?: unknown; result?: unknown };

/** A request list answer's entries; the remote sends its result as an object or as text holding one. */
function requestsOf(answer: string): RemoteRequest[] {

  const result = bodyOf(answer).result;
  const parsed = (typeof result === 'string' ? JSON.parse(result) : result) as { requests: RemoteRequest[] };

  return parsed.requests;

}

/** One answer of the delivered set, as the lab keeps it. */
interface SetAnswer {
  readonly uri: string;
  readonly etag?: string;
  readonly resource: unknown;
}

const setAnswers = (): SetAnswer[] => (JSON.parse(text(SET)) as { answers: SetAnswer[] }).answers;

/** The address and the tag a kept put line carries, decoded the way the rail encodes them. */
function putOf(line: string): { uri: string; etag: string } {

  const argument = line.slice(line.indexOf('&requests=') + '&requests='.length);
  const entry = (JSON.parse(decodeURIComponent(argument)) as { requests: { uri: string; etag: string }[] }).requests[0];

  assert.ok(entry !== undefined, 'a kept put names one entry');

  return entry;

}

/** A line with its session identifier taken out, so two runs of one request compare equal. */
const withoutSession = (line: string): string => line.replace(/sessionId=[0-9a-f-]{36}/, 'sessionId=<session>');

/** A stand in for the session on the cable: each request answered with the next kept answer, the line held to the kept one. */
function replaying(r: Run): { session: TouchRequestSession; mismatches: number[]; asked: () => number } {

  const mismatches: number[] = [];
  let n = 0;

  const session: TouchRequestSession = {
    async request(line: string): Promise<TouchAnswer> {

      n += 1;

      if (n > WHOLE.length) throw new Error('the kept run has no answer here');

      if (withoutSession(line) !== withoutSession(text(`${r.prefix}${n}_request`))) mismatches.push(n);

      const announcement = WHOLE[n - 1] === 'clearing-answer' ? text(`${r.prefix}${n}_announcement`) : undefined;

      return {
        name: WHOLE[n - 1] ?? '',
        tier: 'read',
        text: text(`${r.prefix}${n}_answer`),
        bytes: Buffer.from(text(`${r.prefix}${n}_answer`), 'utf8'),
        ...(announcement === undefined ? {} : { announcement }),
      };

    },
    async writeSwitch(): Promise<void> {
      throw new Error('a replay of a kept read back writes no switch');
    },
  };

  return { session, mismatches, asked: () => n };

}

/** Replay one run through `readBackOnSession`, with the address and tag given. */
async function replay(
  r: Run,
  put: { uri: string; etag: string },
): Promise<{ result?: TouchReadBack; error?: unknown; whats: string[]; mismatches: number[]; asked: number }> {

  const { session, mismatches, asked } = replaying(r);
  const whats: string[] = [];

  try {
    const result = await readBackOnSession({
      session,
      powerSource: 'usb',
      address: put.uri,
      tag: put.etag,
      keep: (exchange) => whats.push(exchange.what),
    });
    return { result, whats, mismatches, asked: asked() };
  } catch (error: unknown) {
    return { error, whats, mismatches, asked: asked() };
  }

}

const putLineOf = (r: Run): string => text(`${r.prefix}4_request`);

for (const r of RUNS) {
  test(`${r.document}: replayed, the function sends the kept lines in the kept order and returns the kept document`,
    lab.skipWithoutLab(), async () => {

      const replayed = await replay(r, putOf(putLineOf(r)));

      assert.equal(replayed.error, undefined, `${r.document}: no refusal or stop`);
      assert.deepEqual(replayed.whats, WHOLE, 'the exchanges, as the run kept them');
      assert.deepEqual([replayed.asked, replayed.mismatches], [WHOLE.length, []], 'every line as the run sent it');

      const result = replayed.result!;
      const kept = JSON.parse(text(`${r.prefix}document`)) as unknown;

      assert.equal(result.document, r.document);
      assert.ok(result.handedOver === text(`${r.prefix}handed_over`), 'the text handed over, byte for byte');
      assert.ok(isDeepStrictEqual(result.resource, kept), 'the document the run kept');
      assert.ok(isDeepStrictEqual(decodeHandedOver(text(`${r.prefix}handed_over`)), kept), 'decoded alike');

    });
}

test('each favourites document read back is the one the last put back delivered, in content, at its address, under a tag of the run',
  lab.skipWithoutLab(), () => {

    const set = setAnswers();
    const sameOrder: string[] = [];

    for (const r of RUNS) {

      const put = putOf(putLineOf(r));
      const delivered = set.filter((a) => a.uri === put.uri);

      // What the remote handed over, read by the read back's own decoder, and the document the run kept beside it.
      const read = decodeHandedOver(text(`${r.prefix}handed_over`));
      const kept = JSON.parse(text(`${r.prefix}document`)) as unknown;

      assert.equal(delivered.length, 1, `${r.document}: the set answered the address the put named, once`);
      assert.ok(isDeepStrictEqual(read, delivered[0]!.resource), `${r.document}: equal in content`);
      assert.ok(isDeepStrictEqual(read, kept), `${r.document}: the document the run kept`);
      assert.ok(put.etag !== delivered[0]!.etag, `${r.document}: the put's tag is the run's, not the set's`);

      if (JSON.stringify(kept) === JSON.stringify(delivered[0]!.resource)) sameOrder.push(r.document);

    }

    // The remote's encoder writes the keys in its own order.
    assert.deepEqual(sameOrder, []);

    // Three runs, three tags, each its own.
    assert.equal(new Set(RUNS.map((r) => putOf(putLineOf(r)).etag)).size, 3);

  });

test('getconfighash answered 200 with one and the same text before and after every run',
  lab.skipWithoutLab(), () => {

    // Each read through the answerer's reader of a status and the read back's reader of the hash, the two the read
    // back compares before and after a run with.
    const reads = RUNS.flatMap((r) => [`${r.prefix}1_answer`, `${r.prefix}7_answer`]);
    const results = reads.map((fixture) => {
      assert.equal(statusOf(text(fixture)), '200', fixture);
      return hashOf(text(fixture));
    });

    assert.equal(reads.length, 6);
    assert.equal(typeof results[0], 'string');
    assert.ok(results.every((r) => r === results[0]), 'the six\'s tags as before, through all three runs');

  });

test('the list before each put was empty, and the list after it handed over one put of the address under the tag sent, answered 204 before it',
  lab.skipWithoutLab(), () => {

    for (const r of RUNS) {

      const put = putOf(putLineOf(r));
      const handed = requestsOf(text(`${r.prefix}5_answer`));

      assert.deepEqual(requestsOf(text(`${r.prefix}3_answer`)), [], `${r.document}: nothing queued before`);
      assert.equal(statusOf(text(`${r.prefix}4_answer`)), '204', `${r.document}: the put`);
      assert.deepEqual(handed.map((q) => q.verb), ['put'], r.document);
      assert.ok(handed[0]!.uri === put.uri && handed[0]!.etag === put.etag, `${r.document}: the address and the tag sent`);

    }

  });

test('the adoption\'s own sync asked for each of the three untagged, and the favourites it asked for are exactly the addresses the runs put',
  lab.skipWithoutLab(), () => {

    const lists = ASKED.map((fixture) => requestsOf(text(fixture)));

    for (const list of lists) {
      assert.deepEqual(list.map((q) => [q.verb, q.etag]), [['get', undefined]], 'one favourites request, untagged');
    }

    const asked = favouritesAskedIn(lists.flat());

    assert.ok(isDeepStrictEqual(asked, RUNS.map((r) => putOf(putLineOf(r)).uri)), 'user, device and line up, in that order');

  });

test('the control: another tag is a put the run did not send and is refused after the clearing answer; each document differs from the set\'s other two',
  lab.skipWithoutLab(), async () => {

    const user = RUNS[0]!;
    const put = putOf(putLineOf(user));
    const refused = await replay(user, { uri: put.uri, etag: `${put.etag.slice(0, -1)}${put.etag.endsWith('0') ? '1' : '0'}` });

    assert.ok(refused.error instanceof TouchReadBackRefusal, 'refused');
    assert.match((refused.error as Error).message, /another tag than the one sent/);
    assert.deepEqual(refused.mismatches, [4], 'only the put line differs');

    const set = setAnswers();
    const favourites = set.filter((a) => a.uri.startsWith('content://'));

    assert.equal(favourites.length, 3);

    for (const r of RUNS) {
      const read = JSON.parse(text(`${r.prefix}document`)) as unknown;
      const equalTo = favourites.filter((a) => isDeepStrictEqual(read, a.resource)).map((a) => a.uri);
      assert.ok(isDeepStrictEqual(equalTo, [putOf(putLineOf(r)).uri]), `${r.document} equals its own and no other`);
    }

  });
