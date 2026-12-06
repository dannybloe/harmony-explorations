/**
 * A recorded sync of a Harmony Touch, read out of the lab by name, for the tests that read one.
 *
 * The decoder itself is a library, `@freeharmony-sdk/usb/touchrecording`, and this module carries it whole so a test
 * imports one module. What it adds reads the lab, which a library of this workspace does not: `records`, a
 * recording by its name, and the readers of a run of this project's own answerer,
 * `packages/remote/bin/touch-sync.ts`, whose folder in the lab keeps each request list, each write of answers
 * and each reply as a file of its own. One copy of them for every test that reads such a run, where the first
 * and second sync's tests each held their own until a third sync's tests arrived. They assert, since a
 * fixture that is not what its name says is a test's failure.
 *
 * Moved here from `packages/usb/test/touch-recording.ts`, with the decoder moved into
 * `packages/usb/src/touchrecording.ts`. Not a test file itself, so the runner does not pick it up.
 */
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

import * as lab from '@freeharmony-sdk/lab';
import {
  OURS,
  WRITE,
  hasTag,
  kind,
  recordsOf,
  resource,
  type Answer,
  type Record_,
  type Request_,
} from '@freeharmony-sdk/usb/touchrecording';
import { TOUCH_REQUEST_SHAPES, chunksOf } from '@freeharmony-sdk/usb/touchsession';

export * from '@freeharmony-sdk/usb/touchrecording';

/** A recording's records, out of the lab by the recording's name. */
export function records(fixture: string): Record_[] {
  return recordsOf(lab.require_(fixture));
}

/** A reply the remote's request file gave, `Response,` and its JSON. */
export interface Reply {
  errorCode: string;
  errorMessage: string;
  mime: string;
  result: unknown;
}

/** A reply a run of the answerer kept, out of its file in the lab. */
export function reply(fixture: string): Reply {
  const text = new TextDecoder().decode(lab.require_(fixture));
  assert.ok(text.startsWith('Response,'), `${fixture} is not a request answer`);
  return JSON.parse(text.slice('Response,'.length)) as Reply;
}

/** A request list the remote handed out, as a run of the answerer kept it. */
export function list(fixture: string): Request_[] {
  const r = reply(fixture);
  assert.equal(r.errorCode, '200');
  return (JSON.parse(r.result as string) as { requests: Request_[] }).requests;
}

/** The answers one write carried, out of the request line as a run of the answerer wrote it. */
export function written(fixture: string): Answer[] {
  const line = new TextDecoder().decode(lab.require_(fixture));
  assert.ok(line.startsWith(`${WRITE}&`), `${fixture} is not a write of answers`);
  return (JSON.parse(decodeURIComponent(line.split('&responses=')[1]!)) as { responses: Answer[] }).responses;
}

/** One answer of a set a run delivered, as a set file keeps it: the address, the body's type, the tag and the body. */
export interface SentAnswer {
  uri: string;
  'body-type': string;
  etag?: string;
  resource: unknown;
}

/** One answer of a set as the answerer's gate hands it on: the set's own, and always under a tag. */
export interface PreparedAnswer {
  uri: string;
  'body-type': 'application/json' | 'image/png';
  etag: string;
  resource: unknown;
}

/** What the answerer's gate answers with: the set under its keys, or the reasons it refuses it. */
type Gate = (set: { answers: Omit<PreparedAnswer, 'etag'>[] }) =>
  | { readonly set: { readonly entries: ReadonlyMap<string, PreparedAnswer> } }
  | { readonly refusals: readonly string[] };

/**
 * A set a run delivered, out of the lab by name **and through the answerer's gate**, `prepareSet` of
 * `packages/remote/src/touchsync.ts`, which a caller hands in since this package stands below the one that
 * holds it. So a run test that holds a run's answers against "the set" holds them against the set as the
 * answerer itself would send it today: read by the codec's reader, passed by its check, each answer under the
 * key the answerer matches a request by and under the tag it would send.
 *
 * It fails, and does not skip, on a set the gate refuses, since every set in the lab was sent to a remote and
 * committed there; and on a set the gate hands on as anything but the file's own answers, in the file's order,
 * each with the file's content and the tag the file states. A file that states no tag gets the gate's.
 */
export function preparedSet(fixture: string, prepare: Gate): PreparedAnswer[] {

  const stated = (JSON.parse(new TextDecoder().decode(lab.require_(fixture))) as { answers: SentAnswer[] }).answers;
  const result = prepare({ answers: stated as PreparedAnswer[] });

  if ('refusals' in result) {
    assert.fail(`${fixture}: the answerer's gate refuses this set: ${result.refusals.join('; ')}`);
  }

  const prepared = [...result.set.entries.values()];

  assert.deepEqual(
    prepared.map((answer) => [answer.uri, answer['body-type']]),
    stated.map((answer) => [answer.uri, answer['body-type']]),
    `${fixture}: the gate hands on the file's answers, in its order`,
  );

  for (const [at, answer] of prepared.entries()) {
    const file = stated[at]!;

    assert.ok(isDeepStrictEqual(answer.resource, file.resource), `${fixture}: answer ${at} with the file's content`);
    if (file.etag !== undefined) assert.equal(answer.etag, file.etag, `${fixture}: answer ${at} under the file's tag`);
  }

  return prepared;

}

/**
 * What the answerer gives one request of a sync: an answer, or the reason it refuses the request. A caller hands in
 * `answerOf` of `@freeharmony-sdk/remote/internal` with the run's mode, through `ruleOfRun`, since this package
 * stands below the one that holds it.
 */
export type AnswerRule<A extends Answer = Answer> = (request: Request_) => A | { readonly refuse: string };

/** The mode a run of the answerer answered in: nothing new, or a set through the answerer's gate. */
export type RunMode<S> = { readonly kind: 'unchanged' } | { readonly kind: 'set'; readonly set: S };

/**
 * The answer rule of one kept run: `answer`, the answerer's own `answerOf`, bound to the mode the run answered in.
 * A run that delivered nothing answered `unchanged`; one that delivered a set answered with that set as the
 * answerer's gate hands it on, `prepare`, which is `prepareSet` of the same package, out of the lab by the set's
 * name. The whole set the run sent, not the part of it a test calls delivered: the documents a remote already held
 * under the set's tags are answered 304 by the same rule, and that is part of what is held.
 *
 * It fails, and does not skip, on a set the gate refuses, since every set in the lab was sent to a remote and
 * committed there.
 */
export function ruleOfRun<T, S, A extends Answer>(
  fixture: string | undefined,
  prepare: (set: T) => { readonly set: S } | { readonly refusals: readonly string[] },
  answer: (request: Request_, mode: RunMode<S>) => A | { readonly refuse: string },
): AnswerRule<A> {

  if (fixture === undefined) return (request) => answer(request, { kind: 'unchanged' });

  // Parsed JSON is whatever the file holds; the gate is what reads it, and refuses what it cannot.
  const stated: T = JSON.parse(new TextDecoder().decode(lab.require_(fixture)));
  const result = prepare(stated);

  if ('refusals' in result) {
    assert.fail(`${fixture}: the answerer's gate refuses this set: ${result.refusals.join('; ')}`);
  }

  const mode = {
    kind: 'set',
    set: result.set,
  } as const;

  return (request) => answer(request, mode);

}

/** The answers `rule` gives a list, in its order; a refusal of any request fails, since every kept run was answered. */
export function answersOfRule<A extends Answer>(
  asked: readonly Request_[],
  rule: AnswerRule<A>,
  label: string,
): A[] {

  return asked.map((request, at) => {
    const answer = rule(request);

    if ('refuse' in answer) assert.fail(`${label}: the rule refuses request ${at}: ${answer.refuse}`);

    return answer;
  });

}

/** The session id a kept write of answers was sent under, out of its line. */
function sessionOf(line: string, label: string): string {

  const found = /&sessionId=([^&]*)&/.exec(line);

  assert.ok(found !== null, `${label}: the write names its session`);

  return found[1]!;

}

/**
 * What `keptWrite` measured of a kept write: its length in characters, how many write commands the session cuts it
 * into, and how many bytes the last of them carries. The line is URL encoded, so a character is a byte.
 */
export interface KeptWrite {
  readonly length: number;
  readonly chunks: number;
  readonly last: number;
}

/**
 * One kept write of answers held against the code that made it: the line `line`, the answerer's own
 * `answersLine`, builds of the answers `rule` gives the list it answers, under the session id the write was sent with,
 * has to be the kept line byte for byte. So what the run wrote is what the answerer writes today, the answers' choice,
 * their key order and the encoding alike, and a change to any of them fails here on a write a remote took.
 *
 * Returns the line's length and how many write commands the session cuts it into, `chunksOf` with the write's own
 * shape, for a caller to hold against the figures the run was recorded with: those are the second end. The lines are
 * compared without printing either, since a write holds an account's names and addresses.
 */
export function keptWrite<A extends Answer>(
  fixture: string,
  asked: readonly Request_[],
  rule: AnswerRule<A>,
  line: (sessionId: string, answers: readonly A[]) => string,
  label: string,
): KeptWrite {

  const kept = new TextDecoder().decode(lab.require_(fixture));
  const built = line(sessionOf(kept, label), answersOfRule(asked, rule, label));

  assert.ok(built === kept, `${label}: the kept write is the line the answerer builds of the rule's answers`);

  const shape = TOUCH_REQUEST_SHAPES[WRITE];

  assert.ok(shape !== undefined, 'the session has a shape for a write of answers');

  const chunks = chunksOf(new TextEncoder().encode(kept), shape);
  const last = (chunks.at(-1) ?? []).reduce((sum, payload) => sum + payload.length, 0);

  return {
    length: kept.length,
    chunks: chunks.length,
    last,
  };

}

/**
 * One write of answers of a run of this project's answerer, held against the list of requests it answers, the
 * answer rule of the run and the set the run delivered. Returns the answers that carried content of the set, so a
 * caller can hold which documents a run delivered against the list it expects.
 *
 * **Held against the code first.** Each answer written has to be the one `rule` gives its request, as a whole
 * object: the answerer's own `answerOf` bound to the run's mode, `ruleOfRun`. That is the end a change to the
 * answerer moves; the kept answers are the other end, what a unit took.
 *
 * **Then the rule, written out a second time on purpose.** The same rule in a test's words, which has to agree with
 * the code's on every run it reads: the code's rule is what a change to the answerer moves, and this statement is
 * what says the answers it gives are the ones the run was meant to give, the set's documents and nothing else:
 *
 * * the addresses are the requests', in their order;
 * * the finish is answered 200 with no tag;
 * * a request the set holds an answer for, by its address or for a configuration document by its name, since
 *   a set answers the remote whatever account number its addresses carry, is answered 200 with the set's
 *   type, tag and content, unless the remote sent that very tag;
 * * any other request that carries a tag is answered 304 echoing it;
 * * and one that carries none is a favourites document or a line up, kept as the remote holds it: 304 with
 *   a tag of ours.
 *
 * A run that delivered nothing is held with an empty set and its rule in `unchanged` mode.
 *
 * **One copy.** Twelve test files each carried this function, in three wordings that had drifted apart in
 * what they took: a set with the names delivered, the answers delivered alone, and the whole set compared by
 * tag. The last one is the answerer's rule and gives the other two on every run they were written for, so it
 * is the one kept.
 */
export function checkAnswers(
  asked: readonly Request_[],
  ours: readonly Answer[],
  label: string,
  sent: readonly SentAnswer[],
  rule: AnswerRule,
): Answer[] {

  const isDocument = (one: { uri: string }): boolean => kind(one.uri) === 'document';
  const byUri = new Map(sent.map((answer) => [answer.uri, answer]));
  const delivered: Answer[] = [];

  assert.deepEqual(
    ours.map((answer) => answer.uri),
    asked.map((request) => request.uri),
    `${label}: the same addresses in the same order`,
  );

  // The code's end: every answer written is the one the answerer gives its request today. Compared without
  // printing either side, which can hold an account's own names and addresses; a mismatch names the place.
  const ruled = answersOfRule(asked, rule, label);

  for (const [at, answer] of ours.entries()) {
    assert.ok(isDeepStrictEqual(answer, ruled[at]), `${label}: answer ${at} is the one the answer rule gives`);
  }

  for (const [at, answer] of ours.entries()) {
    const request = asked[at]!;
    const what = kind(request.uri);
    const held = byUri.get(request.uri) ?? (isDocument(request)
      ? sent.find((one) => isDocument(one) && resource(one.uri) === resource(request.uri))
      : undefined);

    if (what === 'finished') {
      assert.deepEqual([answer.statusCode, 'etag' in answer], ['200', false], label);
    } else if (held !== undefined && !(hasTag(request) && request.etag === held.etag)) {
      assert.deepEqual(
        [answer.statusCode, answer['body-type'], answer.etag],
        ['200', held['body-type'], held.etag],
        `${label}: ${what} answered 200 with the set's type and tag`,
      );

      // Compared without printing either side: a document holds an account's own names and addresses.
      assert.ok(isDeepStrictEqual(answer.resource, held.resource), `${label}: ${what} is the set's content`);
      delivered.push(answer);
    } else if (hasTag(request)) {
      assert.deepEqual(
        [answer.statusCode, answer.etag, 'resource' in answer],
        ['304', request.etag, false],
        `${label}: ${what} answered 304 echoing its tag`,
      );
    } else {
      assert.deepEqual(
        [what.endsWith('favourites') || what === 'line up', answer.statusCode, 'resource' in answer],
        [true, '304', false],
        `${label}: an untagged favourites request kept`,
      );

      assert.match(answer.etag ?? '', OURS, `${label}: a tag of ours`);
    }
  }

  return delivered;

}
