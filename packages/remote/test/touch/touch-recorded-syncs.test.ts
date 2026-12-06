/**
 * The three syncs of Logitech's client the lab holds as recordings, read through the names the answerer and an
 * adoption read a sync with: `answerOf`, `setRefusals`, `favouritesAskedIn`, `picturesAskedIn`, `statusOf`,
 * `resultOf`, `decodeHandedOver` and `numbersOf`.
 *
 * **Why these recordings and these names.** The answerer was written from what a Harmony Touch was read and
 * seen to do, and the recordings are the only place where the other side of a sync is Logitech's own client
 * and not this project. Each rule below is one the answerer or an adoption decides by, held against what
 * their client met and wrote:
 *
 * * **What a remote asks for.** A remote synced before asks for the six documents each under the tag it
 *   holds, so answering with nothing new costs six 304s and no refusal: the trial. A remote that holds no
 *   Settings tag asks for Settings without one, which the rule refuses with nothing new, since a 304 would
 *   leave the remote with none: the full sync, Settings alone of the six. The favourites are asked for one a
 *   list and without a tag, three addresses, which the rule keeps with 304 and a kept copy tag; and a remote
 *   holding no picture asks for all ten without a tag, which the rule answers 404.
 * * **Every answer names an address the remote had asked for**, 8, 20 and 3 of as many, and every answer with
 *   a body carries a tag.
 * * **What their client wrote is a set the envelope passes.** `setRefusals` is the envelope a set of ours has
 *   to pass before anything is written. Every answer their client wrote, in all three recordings, passes it,
 *   6, 19 and 1, so it refuses nothing a remote was seen to take; and one change of each kind to one of those
 *   answers is refused with one sentence, so it is not passing them by looking at nothing.
 * * **What a hand over hands up and gets back.** The sync the other way hands Settings up as a `put` without
 *   a tag. Their client wrote it back 200, typed as JSON, with the document `decodeHandedOver` reads out of
 *   the request and a tag: the answer the answerer builds for a handed up document, the tag apart, which is
 *   the service's where ours is `ourTag`'s. The address carries the account `numbersOf` reads, the same number
 *   the provisioning answer states.
 * * **The provisioning.** Both syncs down read it and it answers 200 with mode 0, a mode the answerer goes on
 *   in; the sync the other way never reads it.
 * * **Every answer was a 200.** So what a remote does with a 304 or an abort is in no recording: it was read
 *   in the firmware and then met on this project's own syncs, `touch-answer-rule-runs.test.ts`.
 *
 * `touch-sync.test.ts` replays the two syncs down through the whole answerer and holds every answer it writes
 * against their client's. This file holds what a replay does not reach: the rule with nothing new on what the
 * remote asked, the sync the other way, the envelope on its own with its controls, and the provisioning their
 * client was answered.
 *
 * **Which architectures.** One Harmony Touch on firmware 4.15.330, one account, one client, Harmony Desktop.
 * A hub running the same engine is not checked.
 *
 * The recordings hold an account's data, an auth token and a unit's serial, so every assertion here is a
 * count, a kind or an equality, and a failure prints no value. It skips without the lab.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

import * as lab from '@freeharmony-sdk/lab';
import {
  FINISHED,
  OURS,
  answersWritten,
  commands,
  records,
  requestLists,
  requestName,
  resource,
  sessions,
  text,
  type Answer,
  type Session,
} from '@freeharmony-sdk/testkit/touch-recording';

import { decodeHandedOver, numbersOf } from '../../src/touchreadback.ts';
import {
  answerOf,
  favouritesAskedIn,
  keptCopyTag,
  picturesAskedIn,
  resultOf,
  setRefusals,
  statusOf,
  type RemoteRequest,
  type SetAnswer,
} from '../../src/touchsync.ts';

const TRIAL = 'touch_sync_recording';
const FULL = 'touch_full_sync_recording';
const REVERSE = 'touch_reverse_sync_recording';

/** The sessions of the request file in a recording, in order. */
const hlapi = (fixture: string): Session[] => sessions(commands(records(fixture))).filter((one) => one.path === '/sys/hlapi');

/** The request lists a recording's remote handed out, as the answerer takes them. */
const asked = (fixture: string): RemoteRequest[][] => requestLists(hlapi(fixture)) as RemoteRequest[][];

/** What the rule gives a request with nothing new, as one word: its status, or `refused`. */
function unchanged(request: RemoteRequest): string {

  const answer = answerOf(request, { kind: 'unchanged' });

  return 'refuse' in answer ? 'refused' : answer.statusCode;

}

/** The answers a recording's client wrote but for the finish: what a set of ours would hold. */
const bodies = (fixture: string): Answer[] => answersWritten(hlapi(fixture)).filter((one) => one.uri !== FINISHED);

test('the trial asked for the six each under a tag, so the rule with nothing new answers every one 304 and both finishes 200',
  lab.skipUnless(TRIAL), () => {
    const lists = asked(TRIAL);

    assert.deepEqual(lists.map((list) => list.map(unchanged)), [
      ['200'],
      ['304', '304', '304', '304', '304', '304'],
      ['200'],
    ]);

    // And each 304 echoes the tag the remote sent, which is what tells it to keep its own copy.
    // Counted as booleans, so a failure prints no address and no tag.
    const echoing = lists[1]!.filter((request) => isDeepStrictEqual(answerOf(request, { kind: 'unchanged' }), {
      statusCode: '304',
      uri: request.uri,
      etag: request.etag,
    }));

    assert.equal(echoing.length, 6);

    assert.deepEqual([favouritesAskedIn(lists.flat()).length, picturesAskedIn(lists.flat()).length], [0, 0]);
  });

test('the full sync asked for Settings alone of the six without a tag, three favourites documents one a list and ten pictures, none of the thirteen tagged: with nothing new the rule refuses Settings, keeps the favourites and answers the pictures 404',
  lab.skipUnless(FULL), () => {
    const lists = asked(FULL);

    assert.deepEqual(lists.map((list) => list.map(unchanged)), [
      ['304', '304', '304', '304', 'refused', '304'],
      [],
      ['304'],
      ['304'],
      ['304'],
      Array(10).fill('404'),
      ['200'],
    ]);

    // The one refused is Settings, by its address's last word and nothing else of it.
    const refused = lists[0]!.filter((request) => unchanged(request) === 'refused');

    assert.deepEqual(refused.map((request) => resource(request.uri)), ['Settings']);

    // The favourites: three addresses, one a list, none tagged, each kept under the kept copy tag of its address.
    const favourites = favouritesAskedIn(lists.flat());

    assert.equal(favourites.length, 3);
    assert.ok(isDeepStrictEqual(lists.slice(2, 5).map((list) => favouritesAskedIn(list)), favourites.map((uri) => [uri])), 'one a list, in the order asked');

    const kept = lists.slice(2, 5).flat().filter((request) => isDeepStrictEqual(answerOf(request, { kind: 'unchanged' }), {
      statusCode: '304',
      uri: request.uri,
      etag: keptCopyTag(request.uri),
    }));

    assert.equal(kept.length, 3);

    // The pictures: ten addresses in one list, none with a tag, as a remote holding none asks.
    const pictures = picturesAskedIn(lists.flat());

    assert.deepEqual([pictures.length, pictures.filter((one) => one.etag !== undefined).length], [10, 0]);
    assert.ok(isDeepStrictEqual(picturesAskedIn(lists[5]!), pictures), 'all ten in the one list');
  });

test('every answer Logitech\'s client wrote in the three recordings is a 200, and as a set the envelope passes every one: 6, 19 and 1 answers and no refusal',
  lab.skipUnless(TRIAL, FULL, REVERSE), () => {
    const found = [TRIAL, FULL, REVERSE].map((fixture) => {
      const all = answersWritten(hlapi(fixture));

      const addresses = new Set(asked(fixture).flat().map((one) => one.uri));

      return [
        all.length,
        all.filter((one) => one.statusCode === '200').length,
        all.filter((one) => addresses.has(one.uri)).length,
        bodies(fixture).length,
        bodies(fixture).filter((one) => typeof one.etag === 'string' && one.etag.length > 0).length,
        setRefusals({ answers: bodies(fixture) as SetAnswer[] }).length,
      ];
    });

    // Per recording: the answers written, how many are 200, how many name an address the remote had asked
    // for, how many carry a body, how many of those a tag, and the envelope's refusals.
    assert.deepEqual(found, [
      [8, 8, 8, 6, 6, 0],
      [20, 20, 20, 19, 19, 0],
      [3, 3, 3, 1, 1, 0],
    ]);

    // Nine documents and ten pictures in the full sync, so the envelope read both of its branches.
    const types = bodies(FULL).map((one) => one['body-type']);

    assert.deepEqual(['application/json', 'image/png'].map((type) => types.filter((one) => one === type).length), [9, 10]);

    // An answer is five fields and no other: no answer carries a `cache-Control`, the field a picture's expiry
    // is read from, so no logo was given one.
    assert.deepEqual([...new Set(bodies(FULL).flatMap((one) => Object.keys(one)))].sort(), ['body-type', 'etag', 'resource', 'statusCode', 'uri']);

    // No tag their client wrote has the shape of ours, so a tag of that shape in a later list is one we gave.
    assert.equal(bodies(FULL).filter((one) => OURS.test(one.etag ?? '')).length, 0);
  });

test('the control: one change of each kind to an answer of the full sync is refused by the envelope with one sentence, an empty tag, a document as a string, a picture that is no PNG, another body type, an address answered twice and no address',
  lab.skipUnless(FULL), () => {
    const set = bodies(FULL) as SetAnswer[];
    const document = set.findIndex((one) => one['body-type'] === 'application/json');
    const picture = set.findIndex((one) => one['body-type'] === 'image/png');

    /** The set with one answer replaced, through the envelope. */
    const changed = (at: number, change: Partial<Record<keyof SetAnswer, unknown>>): string[] =>
      setRefusals({ answers: set.map((one, k) => (k === at ? { ...one, ...change } as SetAnswer : one)) });

    assert.deepEqual(changed(document, {}), [], 'the calibration: unchanged, it passes');

    assert.deepEqual([
      changed(document, { etag: '' }),
      changed(document, { resource: JSON.stringify(set[document]!.resource) }),
      changed(picture, { resource: Buffer.from('not a png').toString('base64') }),
      changed(picture, { 'body-type': 'image/gif' }),
      changed(document, { uri: '' }),
    ], [
      [`answer ${document} states a tag that is empty or not text`],
      [`answer ${document} is a document that is not a JSON object, which the remote stores as something it cannot read`],
      [`answer ${picture} is a picture that is not a PNG in base64`],
      [`answer ${picture} has a body type other than application/json or image/png`],
      [`answer ${document} names no address`],
    ]);

    // The same address twice: the second is the one refused.
    const twice = setRefusals({ answers: [...set, set[document]!] });

    assert.deepEqual(twice, [`answer ${set.length} answers an address an earlier answer already answers`]);
  });

test('the sync the other way hands Settings up as a put without a tag, and Logitech\'s client wrote back what the answerer builds for a handed up document, the tag apart: 200, the address, JSON, the document decoded',
  lab.skipUnless(REVERSE), () => {
    const lists = asked(REVERSE);

    // Three lists: the put, and the finish of each of the two hand overs.
    assert.deepEqual(lists.map((list) => list.map((one) => one.verb)), [['put'], ['POST'], ['POST']]);
    assert.deepEqual(lists.slice(1).flat().map((one) => one.uri === FINISHED), [true, true]);

    const put = lists[0]![0]!;

    assert.deepEqual([resource(put.uri), put.etag, typeof put.resource], ['Settings', undefined, 'string']);

    const back = bodies(REVERSE);

    assert.equal(back.length, 1);

    const { etag, ...rest } = back[0]!;

    // As a boolean, so a failure names the claim and prints no setting of the account.
    assert.ok(isDeepStrictEqual(rest, {
      statusCode: '200',
      uri: put.uri,
      'body-type': 'application/json',
      resource: decodeHandedOver(put.resource!),
    }), 'the answer written back is 200, the address, JSON and the document handed up');

    // The tag is the service's, never empty and not of our shape.
    assert.deepEqual([typeof etag, (etag ?? '').length > 0, OURS.test(etag ?? '')], ['string', true, false]);

    // A put asks for nothing, so neither reader of a list finds a favourites document or a picture in it.
    assert.deepEqual([favouritesAskedIn(lists.flat()).length, picturesAskedIn(lists.flat()).length], [0, 0]);
  });

/** The answers a recording's remote gave to the provisioning read, in order. */
function provisioningOf(fixture: string): string[] {

  const on = hlapi(fixture);
  const out: string[] = [];

  for (const [at, session] of on.entries()) {
    if (session.mode === 'W' && requestName(text(session.written)) === 'setup/account?getprovisioninfo') out.push(text(on[at + 1]!.read));
  }

  return out;

}

test('both syncs down read the provisioning once and it answers 200 with an account, a remote number and mode 0, the account the document addresses name; the sync the other way reads none',
  lab.skipUnless(TRIAL, FULL, REVERSE), () => {
    assert.deepEqual([TRIAL, FULL, REVERSE].map((fixture) => provisioningOf(fixture).length), [1, 1, 0]);

    for (const fixture of [TRIAL, FULL]) {
      const answer = provisioningOf(fixture)[0]!;
      const info = resultOf(answer);

      assert.equal(statusOf(answer), '200', fixture);

      // The three fields the answerer asks for before it goes on, and the mode it goes on in.
      assert.deepEqual(
        [info?.['accountId'] !== undefined, info?.['activeRemoteId'] !== undefined, Number(info?.['mode'])],
        [true, true, 0],
        fixture,
      );

      // The account the remote is provisioned on is the one the document addresses of the sync name. Not every
      // address names one, so how many do is counted: five of the six.
      const named = asked(fixture).flat()
        .filter((one) => one.uri.startsWith('harmony://'))
        .map((one) => numbersOf(one.uri).account)
        .filter((account) => account !== undefined);

      assert.deepEqual([named.length, new Set(named).size], [5, 1], fixture);
      assert.ok(named.includes(String(info?.['accountId'])), `${fixture}: the addresses name the provisioned account`);
    }
  });
