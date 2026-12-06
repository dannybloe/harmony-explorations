/**
 * The six stored documents read back off the bench Harmony Touch, as they ran: each asked back by the one route the
 * firmware has, a resource put that names the document's address with the tag the remote holds and carries no
 * document, after which the next request list hands the document over as stored, and an answer of 200 for the
 * address clears what the put queued, `reference/architectures/harmony-touch/api/proxy.md` "Can a stored document be
 * read back".
 *
 * **What was run.** `packages/remote/bin/touch-read-back.ts --document <name> --commit` once for each of the six, the
 * tag from the unit's adoption record and the record's tags of all six passed along, on a remote holding the set the
 * last sync through that record had delivered; and for the activity list, whose first run stopped after its put, two
 * more runs with `--resume`. Every exchange is kept in the lab's `reads/`, one folder per run, numbered as the run
 * made it, and a finished run kept the document as handed over and as decoded beside them. A `getconfighash` read
 * through the request rail sits between the stopped run and its resumption. `docs/test-notes/harmony-touch.md` "The
 * six stored documents read back" is the bench's account.
 *
 * **What this holds, each against something independent of it.**
 *
 * 1. **The replay.** Each run's kept answers are handed, in order, to `readBackOnSession` through a stand in session
 *    that also holds every line the function sends to the line the run kept, a session's fresh identifier aside. So
 *    the function of this repository, given what the remote answered, sends what was sent and returns what was
 *    returned: for each finished run the document the run kept, decoded the same, and the text handed over byte for
 *    byte. A finished run's exchanges are `confighash`, `provisioning`, `request-list-before`, `put`,
 *    `request-list`, `clearing-answer` and `confighash-after`, and the replay asks for exactly those.
 * 2. **Each document is the delivered one, in content**: the set the last sync delivered, kept beside its recipe in
 *    the lab, compared as JSON whatever the key order, since the remote's encoder writes keys in its own. For Settings
 *    the order is the set's too; for the other five it is not, which is what the reference says of the encoder. The
 *    address and the tag each put carried are the set's.
 * 3. **The tags stayed**: `getconfighash` answered 200 before and after every run, the read between runs too, each
 *    time the activity, device and protocol lists' and the context's tags of the delivered set joined in that order.
 *    The put gives the index entry the tag it carries, so a put carrying the held tag leaves it.
 * 4. **The stop and the two resumptions.** The activity list's first run kept its put, answered 204, and nothing after
 *    it: the request list that was to hand the document over stopped in our reader. Replayed, a session that fails
 *    there makes the function stop with `TouchReadBackStopped`, naming the clearing answer. The first resumption kept
 *    the hash and the provisioning read and stopped at the same list the same way, nothing put. The second resumption
 *    puts nothing either, and the list it read handed over one entry, a put of the address under the tag the first
 *    run sent: the put the first run queued stayed queued through both stops, as the engine is read to keep it, and
 *    the clearing answer took it off.
 * 5. **What stopped the reader** is a fact about the remote, `reference/usb-protocol/file-protocol.md`: a read's data
 *    packets each carry a number in their first byte, numbered upwards across the session, and the unit numbered that
 *    answer's from `0x87`, so its 120th packet carried `0xFE`, the byte that ends a read. The reader reported the
 *    numbers it saw on the terminal and they are not in a file; what a file holds is the answer's length, which this
 *    holds to be more than 119 packets of 62 bytes, so a numbering from `0x87` reaches `0xFE` inside it, while every
 *    answer of the runs before it was shorter than that. The reader's handling is held in
 *    `packages/usb/test/touch/touchsession.test.ts`.
 *
 * **The controls.** A replay with a tag for Settings other than the one the record holds is refused before anything
 * that acts, no put asked; and each document compared with the delivered set's other five fails on every one of them,
 * so the comparison of item 2 can fail.
 *
 * **What would have falsified it**: a line sent by the function that the run did not send, a document that differs in
 * content from the delivered one, a hash after a run unlike the one before it, or a resumption whose list did not hand
 * over the first run's put.
 *
 * **Sources checked first**: the lab's `work/touch-read-back/NOTES.md`, which derives the route from the decompiled
 * engine of the production build, `touch-read-back.test.ts`, the same function against a pretend engine, and
 * `touch-settings-runs.test.ts`, whose shape this follows. Logitech's client never sends the request over the cable.
 * **Which architectures**: the Harmony Touch on firmware 4.15.330, one unit, one run per document; its firmware reports
 * 17 and Logitech's templates file it under 18.
 *
 * The kept exchanges hold the account's numbers and the tags: this file compares them and prints none of them, so its
 * assertions on them say only whether two things are equal.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

import * as lab from '@freeharmony-sdk/lab';
import { DATA_PACKET_PAYLOAD, READ_TERMINATOR } from '@freeharmony-sdk/usb/internal';
import type { TouchAnswer, TouchRequestSession } from '@freeharmony-sdk/usb/touchsession';

import { HASHED,
  TouchReadBackRefusal,
  TouchReadBackStopped,
  decodeHandedOver,
  readBackOnSession,
  type TouchReadBack,
} from '../../src/touchreadback.ts';

/** The set the last sync delivered, which the remote held while the six were read back. */
const SET = 'touch_read_back_set';

/** What every finished run asked, in order, as the run kept its exchanges. */
const WHOLE = [
  'confighash',
  'provisioning',
  'request-list-before',
  'put',
  'request-list',
  'clearing-answer',
  'confighash-after',
];

/** What a resumption that finished asked: no list before and no put. */
const RESUMED = [
  'confighash',
  'provisioning',
  'request-list',
  'clearing-answer',
  'confighash-after',
];

/** One kept run: its fixtures' prefix, the document, the exchanges kept, and whether it was a resumption. */
interface Run {
  readonly prefix: string;
  readonly document: string;
  readonly kept: readonly string[];
  readonly resume: boolean;
}

const run = (
  name: string,
  document: string,
  kept: readonly string[],
  resume = false,
): Run => ({ prefix: `touch_read_back_${name}_`, document, kept, resume });

const FINISHED: readonly Run[] = [
  run('settings', 'Settings', WHOLE),
  run('context', 'Context', WHOLE),
  run('activities_resumed_2', 'ActivityList', RESUMED, true),
  run('devices', 'DeviceList', WHOLE),
  run('maps', 'MapList', WHOLE),
  run('protocols', 'ProtocolList', WHOLE),
];
const STOPPED = run('activities_stopped', 'ActivityList', WHOLE.slice(0, 4));
const RESUMED_FIRST = run('activities_resumed_1', 'ActivityList', ['confighash', 'provisioning'], true);

/** The fixtures of one run's exchanges. */
const exchangeFixtures = (r: Run): string[] => r.kept.flatMap((what, i) => [
  `${r.prefix}${i + 1}_request`,
  `${r.prefix}${i + 1}_answer`,
  ...(what === 'clearing-answer' ? [`${r.prefix}${i + 1}_announcement`] : []),
]);

const text = (fixture: string): string => new TextDecoder().decode(lab.require_(fixture));

/** One answer of the delivered set, as the lab keeps it. */
interface SetAnswer {
  readonly uri: string;
  readonly etag: string;
  readonly resource: unknown;
}

const setAnswers = (): SetAnswer[] => (JSON.parse(text(SET)) as { answers: SetAnswer[] }).answers;

/** A document's name from its address: the last path segment, before any query. */
const nameOf = (uri: string): string => uri.slice(uri.lastIndexOf('/') + 1).split('?')[0] ?? uri;

const setDocument = (set: readonly SetAnswer[], name: string): SetAnswer => {

  const found = set.find((a) => nameOf(a.uri) === name);

  assert.ok(found !== undefined, `the delivered set holds ${name}`);

  return found;

};

/** The address and the tag a kept put line carries, decoded the way the rail encodes them. */
function putOf(line: string): { uri: string; etag: string } {

  const argument = line.slice(line.indexOf('&requests=') + '&requests='.length);
  const entry = (JSON.parse(decodeURIComponent(argument)) as { requests: { uri: string; etag: string }[] }).requests[0];

  assert.ok(entry !== undefined, 'a kept put names one entry');

  return entry;

}

/** A line with its session identifier taken out, so two runs of one request compare equal. */
const withoutSession = (line: string): string => line.replace(/sessionId=[0-9a-f-]{36}/, 'sessionId=<session>');


/** The text a `getconfighash` answer carries its tags in. */
const hashText = (answer: string): unknown => (JSON.parse(answer.slice('Response,'.length)) as { result?: unknown }).result;

/**
 * A stand in for the session on the cable: each request answered with the next kept answer, after the line sent was
 * held to the line the run kept. A request past the last kept exchange fails as the run's own did there.
 */
function replaying(r: Run): { session: TouchRequestSession; mismatches: number[]; asked: () => number } {

  const mismatches: number[] = [];
  let n = 0;

  const session: TouchRequestSession = {
    async request(line: string): Promise<TouchAnswer> {

      n += 1;

      if (n > r.kept.length) throw new Error('the kept run has no answer here: the run stopped at this request');

      const kept = text(`${r.prefix}${n}_request`);

      if (withoutSession(line) !== withoutSession(kept)) mismatches.push(n);

      const announcement = r.kept[n - 1] === 'clearing-answer' ? text(`${r.prefix}${n}_announcement`) : undefined;

      return {
        name: r.kept[n - 1] ?? '',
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

/** The tags the adoption record held, which the script passed: the delivered set's, by document. */
const heldOf = (set: readonly SetAnswer[]): Record<string, string> =>
  Object.fromEntries(set.map((a) => [nameOf(a.uri), a.etag]));

/** Replay one run through `readBackOnSession`, the address and tag those of `put`, its first put line. */
async function replay(
  r: Run,
  put: { uri: string; etag: string },
  held: Record<string, string>,
): Promise<{ result?: TouchReadBack; error?: unknown; whats: string[]; mismatches: number[]; asked: number }> {

  const { session, mismatches, asked } = replaying(r);
  const whats: string[] = [];

  try {
    const result = await readBackOnSession({
      session,
      powerSource: 'usb',
      address: put.uri,
      tag: put.etag,
      held,
      resume: r.resume,
      keep: (exchange) => whats.push(exchange.what),
    });
    return { result, whats, mismatches, asked: asked() };
  } catch (error: unknown) {
    return { error, whats, mismatches, asked: asked() };
  }

}

/** The put line of a run's document: its own where it put one, the stopped run's for a resumption. */
const putLineOf = (r: Run): string => text(`${(r.resume ? STOPPED : r).prefix}4_request`);

for (const r of FINISHED) {
  test(`${r.document}: replayed, the function sends the kept lines in the kept order and returns the kept document`,
    lab.skipWithoutLab(), async () => {

      const set = setAnswers();
      const replayed = await replay(r, putOf(putLineOf(r)), heldOf(set));

      assert.equal(replayed.error, undefined, `${r.document}: no refusal or stop`);
      assert.deepEqual(replayed.whats, [...r.kept], 'the exchanges, as the run kept them');
      assert.deepEqual([replayed.asked, replayed.mismatches], [r.kept.length, []], 'every line as the run sent it');

      const result = replayed.result!;
      const keptDocument = JSON.parse(text(`${r.prefix}document`)) as unknown;

      assert.equal(result.document, r.document);
      assert.ok(result.handedOver === text(`${r.prefix}handed_over`), 'the text handed over, byte for byte');
      assert.ok(isDeepStrictEqual(result.resource, keptDocument), 'the document the run kept');
      assert.ok(isDeepStrictEqual(decodeHandedOver(text(`${r.prefix}handed_over`)), keptDocument), 'decoded alike');

    });
}

test('each document read back is the delivered one in content, its address and tag the set\'s; Settings in its key order too',
  lab.skipWithoutLab(), () => {

    const set = setAnswers();
    const sameOrder: string[] = [];

    for (const r of FINISHED) {

      const delivered = setDocument(set, r.document);
      const put = putOf(putLineOf(r));

      // What the remote handed over, read by the read back's own decoder, and the document the run kept beside it.
      const read = decodeHandedOver(text(`${r.prefix}handed_over`));
      const kept = JSON.parse(text(`${r.prefix}document`)) as unknown;

      assert.ok(put.uri === delivered.uri && put.etag === delivered.etag, `${r.document}: the put named the set's address and tag`);
      assert.ok(isDeepStrictEqual(read, delivered.resource), `${r.document}: equal in content`);
      assert.ok(isDeepStrictEqual(read, kept), `${r.document}: the document the run kept`);

      if (JSON.stringify(kept) === JSON.stringify(delivered.resource)) sameOrder.push(r.document);

    }

    assert.deepEqual(sameOrder, ['Settings']);

  });

test('getconfighash answered 200 with the delivered set\'s four tags before and after every run, and between runs',
  lab.skipWithoutLab(), () => {

    const set = setAnswers();
    const expected = `result=${HASHED.map((d) => setDocument(set, d).etag).join('')}`;
    const reads = [
      ...[...FINISHED, STOPPED, RESUMED_FIRST].map((r) => `${r.prefix}1_answer`),
      ...FINISHED.map((r) => `${r.prefix}${r.kept.length}_answer`),
      'touch_read_back_confighash_between',
    ];

    for (const fixture of reads) {
      const answer = text(fixture);
      const status = (JSON.parse(answer.slice('Response,'.length)) as { errorCode?: unknown }).errorCode;
      assert.equal(status, '200', fixture);
      assert.ok(hashText(answer) === expected, `${fixture}: the delivered set's four tags`);
    }

    assert.equal(reads.length, 15);

  });

test('the activity list: the first run kept its put, answered 204, and nothing after it; replayed, it stops naming the clearing answer',
  lab.skipWithoutLab(), async () => {

    const set = setAnswers();
    const replayed = await replay(STOPPED, putOf(putLineOf(STOPPED)), heldOf(set));
    const put = JSON.parse(text(`${STOPPED.prefix}4_answer`).slice('Response,'.length)) as { errorCode?: unknown };

    assert.equal(put.errorCode, '204');
    assert.ok(replayed.error instanceof TouchReadBackStopped, 'a stop after the put');
    assert.match((replayed.error as TouchReadBackStopped).recovery, /--clear --document ActivityList --commit/);
    assert.deepEqual(replayed.whats, [...STOPPED.kept]);
    assert.deepEqual([replayed.asked, replayed.mismatches], [5, []], 'four lines as sent, and the list that stopped');

  });

test('the first resumption put nothing and stopped at the same list; the second was handed the first run\'s put and cleared it',
  lab.skipWithoutLab(), async () => {

    const set = setAnswers();
    const first = await replay(RESUMED_FIRST, putOf(putLineOf(RESUMED_FIRST)), heldOf(set));

    assert.ok(first.error instanceof TouchReadBackStopped, 'the first resumption stops after the put it takes up');
    assert.deepEqual([first.whats, first.asked, first.mismatches], [['confighash', 'provisioning'], 3, []]);

    // The list the second resumption read: one entry, the first run's put, under the tag that run sent.
    const second = FINISHED.find((r) => r.resume)!;
    const listed = JSON.parse(text(`${second.prefix}3_answer`).slice('Response,'.length)) as { result: unknown };
    const result = (typeof listed.result === 'string' ? JSON.parse(listed.result) : listed.result) as { requests: { verb: string; uri: string; etag: string }[] };
    const put = putOf(putLineOf(STOPPED));

    assert.deepEqual(result.requests.map((q) => q.verb), ['put']);
    assert.ok(result.requests[0]!.uri === put.uri && result.requests[0]!.etag === put.etag, 'the first run\'s address and tag');

    // Neither resumption sent a put of its own: every line either kept is a read, a list or the clearing answer.
    const lines = [...exchangeFixtures(RESUMED_FIRST), ...exchangeFixtures(second)]
      .filter((f) => f.endsWith('_request'))
      .map(text);

    assert.deepEqual(lines.filter((l) => l.includes('resource?put')), []);

  });

test('the activity list\'s answer is longer than 119 data packets of 62 bytes, so a numbering from 0x87 reaches 0xFE inside it, and no earlier run\'s was',
  lab.skipWithoutLab(), () => {

    // The session's own packet payload and the byte that ends a read; the unit's starting number, 0x87, was seen on
    // the terminal and is in no file, so it stays a number written here.
    const packet = DATA_PACKET_PAYLOAD;
    const before = READ_TERMINATOR - 0x87;
    const bytes = (fixture: string): number => lab.require_(fixture).length;
    const activities = bytes(`${FINISHED.find((r) => r.resume)!.prefix}3_answer`);
    const earlier = ['settings', 'context'].map((name) => bytes(`touch_read_back_${name}_5_answer`));

    assert.deepEqual([packet, READ_TERMINATOR, before], [62, 0xFE, 119]);
    assert.equal(activities, 7502);
    assert.ok(activities > before * packet, 'the 120th packet holds data');
    assert.ok(earlier.every((n) => n <= before * packet), 'Settings and Context ended before it');

  });

test('the control: a tag other than the record\'s is refused before anything acts, and each document differs from the set\'s other five',
  lab.skipWithoutLab(), async () => {

    const set = setAnswers();
    const settings = FINISHED[0]!;
    const put = putOf(putLineOf(settings));
    const held = { ...heldOf(set), Settings: `${put.etag}0` };
    const refused = await replay(settings, put, held);

    assert.ok(refused.error instanceof TouchReadBackRefusal, 'refused');
    assert.deepEqual(refused.whats, ['confighash'], 'nothing past the hash');

    for (const r of FINISHED) {
      const read = JSON.parse(text(`${r.prefix}document`)) as unknown;
      const equalTo = set.filter((a) => isDeepStrictEqual(read, a.resource)).map((a) => nameOf(a.uri));
      assert.deepEqual(equalTo, [r.document], `${r.document} equals its own and no other`);
    }

  });
