/**
 * Every sync this project's answerer ran against the bench Harmony Touch, held against the answer rule as it
 * stands today: `answerOf` handed each request a run kept has to give the answer that run wrote.
 *
 * **Why this file exists.** A run of the answerer leaves its request lists and its writes of answers in the
 * lab, and the tests of each run hold those files against each other: this address answered 200, that one 304.
 * Such a test reads two files and runs nothing of ours, so it cannot fail whatever the answerer becomes; it
 * says what a run did and nothing about what the code does now. The claim an application leans on is the
 * other one: **the answers a remote took and committed are the answers this code still gives.** A change to
 * `answerOf`, to the key a set's answer is found by, to the tag a kept favourites document is answered with or
 * to the gate a set passes through, `prepareSet`, makes this file fail on the run it would have answered
 * differently, which is a run a unit has accepted.
 *
 * **What is compared.** For each run, each write of answers with the request list it answers, entry for entry:
 * `answerOf(request, mode)` against the answer written, as whole objects, so the status, the body's type, the
 * tag and the content all count, and so does a key one side has and the other lacks. The mode is the run's:
 * `unchanged` for a run that delivered nothing, and for a run that delivered a set, that set out of the lab
 * through `prepareSet`, which refuses a set the codec's reader and check reject. No content is printed, since
 * a set holds an account's names and addresses; a mismatch names the list and the place in it. Each write kept,
 * the hand over's included, is then held whole against the line `answersLine` builds of the rule's answers under
 * the write's own session, byte for byte, so the line's form is the code's too and not only the answers in it.
 *
 * **The second end is the table below**, written out by hand per run: how many writes, how many answers, and
 * how many of them 200. Those figures are the run tests' own, `touch-own-set-sync.test.ts` and
 * `touch-changed-set-sync.test.ts` in the USB package, the `*-runs.test.ts` files here and in the bench
 * package, which hold each run's outcome, its lists' shape and what the remote did afterwards. The USB
 * package's tests cannot reach the answerer, so for the runs they describe this is where the rule is run.
 *
 * **What a run's lists asked for**, through the two functions an adoption reads them with: `favouritesAskedIn`
 * for the favourites documents and `picturesAskedIn` for the pictures and the tag each came with. A whole sync
 * of the filled remote hands out eight lists, the six documents, none, the user's, the tuning device's and the
 * line up's favourites one a list, none, ten pictures and the finish; a run that added a device handed out nine.
 * **How many answers carry `keptCopyTag` of their address** says how many favourites requests came without a
 * tag, since that is the only case the rule gives one: all three in every sync that delivered no favourites
 * document, which is the remote's own behaviour the rule's 304 was written for,
 * `tests/harmony_touch/test_harmony_touch_favourites_untagged.py`. And the pictures came tagged, each one, once a
 * sync had delivered them, where Logitech's recorded sync of a remote holding none asked for all ten untagged,
 * `touch-recorded-syncs.test.ts`.
 *
 * **The hand over that opens a sync** is held too, where a run kept it: in every run but the first its list is
 * `proxy://Finished` alone and the answer is the rule's. The first run's hand over is the one that handed a
 * document up, Settings, changed on the remote's screens before it: the answerer keeps it and echoes it 200
 * with `ourTag` of the document, which the last test holds through `decodeHandedOver` and `ourTag`, and the
 * sync after it asked for Settings under exactly that tag, so the remote stores the tag a hand over is
 * answered with.
 *
 * **The replies.** Every write of answers a run kept the remote's reply to reads 200 through `statusOf`, the
 * reader the answerer judges a reply by, and names the write, `WRITE_ANSWERS`, which is how the answerer tells
 * the reply to a write that was taken from the listener's reply to one it is still gathering.
 *
 * **What the remote held before any sync of ours**, through the rule once more: the first three syncs this
 * project answered, held against the answers Logitech's client had written in the recorded full sync, as a
 * set. The rule answers 304 exactly where the remote's tag is the set's, so where it does, the remote asked
 * under the tag their client delivered: five of the six documents and all ten pictures, in each of the three.
 * Settings is the sixth, asked under the tag of our own hand over answer. And the three favourites requests
 * came at addresses that set holds a document for, so their client had delivered each with a tag, and the
 * remote asked without one all the same. The pictures were asked for under their client's tags in 28 of the
 * 38 runs, which the last test counts with the ten that differ.
 *
 * **Which set the remote held when a run began**, through the rule again. A run that changes nothing, held
 * against the set delivered before it, still gives every answer as written, since the rule answers 304 exactly
 * where the remote's tag is the set's: so the remote asked for all six under that set's tags, the button maps
 * and the settings included, which is what says the run before it was committed. And each of the four runs
 * that changed one value, held against the set before its own, differs in the one document it changed.
 *
 * **What is left out.** The two reads of stored documents, which are not syncs.
 *
 * **Which architectures.** The Harmony Touch on firmware 4.15.330, one unit; its firmware reports 17 and
 * Logitech's templates file it under 18. Nothing here says anything about a hub or another remote.
 *
 * **What would falsify it**: a run whose written answer differs from the rule's in any member; a set in the
 * lab the gate refuses; a run in the lab's table of files that this table does not name; a count that moved.
 * The last test is the control: the same comparison with the wrong mode, and with another run's set, has to
 * disagree, and by how much is stated.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

import * as lab from '@freeharmony-sdk/lab';
import {
  FINISHED,
  answersWritten,
  commands,
  keptWrite,
  list,
  records,
  sessions,
  written,
  type AnswerRule,
} from '@freeharmony-sdk/testkit/touch-recording';
import { TOUCH_REQUEST_SHAPES, chunksOf } from '@freeharmony-sdk/usb/touchsession';

import { decodeHandedOver } from '../../src/touchreadback.ts';
import {
  answerOf,
  answersLine,
  favouritesAskedIn,
  keptCopyTag,
  ourTag,
  picturesAskedIn,
  prepareSet,
  statusOf,
  WRITE_ANSWERS,
  type PreparedSet,
  type RemoteRequest,
  type TouchSet,
  type WrittenAnswer,
} from '../../src/touchsync.ts';

/** One run of the answerer as the lab keeps it. */
interface Run {
  /** What every file of the run starts with in the lab's table. */
  readonly prefix: string;
  /** The set the run delivered, by its name in the lab; none for a run that delivered nothing. */
  readonly set?: string;
  /** How many writes of answers the run kept. */
  readonly writes: number;
  /** How many answers those writes hold together. */
  readonly answers: number;
  /** How many of them are 200: the finish, and each document or picture the run delivered. */
  readonly delivered: number;
  /** How many request lists the sync handed out, the empty ones counted. */
  readonly lists: number;
  /** How many favourites documents its lists asked for, `favouritesAskedIn`. */
  readonly favourites: number;
  /** How many answers carry the kept copy tag of their address: the favourites requests that came untagged and were kept. */
  readonly kept: number;
  /** How many pictures its lists asked for, and how many of them with a tag, `picturesAskedIn`. */
  readonly pictures: readonly [number, number];
}

/**
 * Every run, in the order they were made. A whole sync is twenty answers in six writes; the shorter ones are
 * the run that stopped inside its first write, the empty set's, for which the remote asked for no favourites,
 * the language run and the three that kept their first write alone.
 */
const RUNS: readonly Run[] = [
  { prefix: 'touch_second_sync_', writes: 6, answers: 20, delivered: 1, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_own_set_sync_', set: 'touch_own_set', writes: 6, answers: 20, delivered: 7, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_own_set_unchanged_', writes: 6, answers: 20, delivered: 1, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_changed_sync_1_', set: 'touch_changed_set_delay', writes: 6, answers: 20, delivered: 2, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_changed_sync_2_', set: 'touch_changed_set_delay_back', writes: 6, answers: 20, delivered: 2, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_changed_sync_3_', set: 'touch_changed_set_label', writes: 6, answers: 20, delivered: 2, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_changed_sync_4_', set: 'touch_changed_set_label_back', writes: 6, answers: 20, delivered: 2, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_changed_unchanged_', writes: 6, answers: 20, delivered: 1, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_device_sync_1_', set: 'touch_device_set', writes: 6, answers: 20, delivered: 4, lists: 9, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_device_sync_2_', set: 'touch_device_set_back', writes: 6, answers: 20, delivered: 4, lists: 9, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_device_unchanged_', writes: 6, answers: 20, delivered: 1, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_activity_sync_1_', set: 'touch_activity_set', writes: 6, answers: 20, delivered: 3, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_activity_sync_2_', set: 'touch_activity_set_back', writes: 6, answers: 20, delivered: 3, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_activity_unchanged_', writes: 6, answers: 20, delivered: 1, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_favourites_sync_1_', set: 'touch_favourites_set', writes: 6, answers: 20, delivered: 3, lists: 8, favourites: 3, kept: 2, pictures: [10, 10] },
  { prefix: 'touch_favourites_sync_2_', set: 'touch_favourites_set_back', writes: 6, answers: 20, delivered: 3, lists: 8, favourites: 3, kept: 2, pictures: [10, 10] },
  { prefix: 'touch_favourites_unchanged_', writes: 6, answers: 20, delivered: 1, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_settings_sync_1_', set: 'touch_settings_set', writes: 6, answers: 20, delivered: 3, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_settings_sync_2_', set: 'touch_settings_set_back', writes: 6, answers: 20, delivered: 3, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_settings_unchanged_', writes: 6, answers: 20, delivered: 1, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  // Stopped on a USB read timeout inside its first write: the six documents answered and nothing after them.
  { prefix: 'touch_removal_stopped_', set: 'touch_removal_set', writes: 1, answers: 6, delivered: 4, lists: 1, favourites: 0, kept: 0, pictures: [0, 0] },
  { prefix: 'touch_removal_sync_1_', set: 'touch_removal_set', writes: 6, answers: 20, delivered: 5, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_removal_sync_2_', set: 'touch_removal_set_back', writes: 6, answers: 20, delivered: 5, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_removal_unchanged_', writes: 6, answers: 20, delivered: 1, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_setup_sync_1_', set: 'touch_setup_set', writes: 6, answers: 20, delivered: 5, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_setup_sync_2_', set: 'touch_setup_set_back', writes: 6, answers: 20, delivered: 5, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_setup_unchanged_', writes: 6, answers: 20, delivered: 1, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  // The empty set: the remote asked for no favourites document, so three writes.
  { prefix: 'touch_empty_sync_1_', set: 'touch_empty_set', writes: 3, answers: 9, delivered: 5, lists: 4, favourites: 0, kept: 0, pictures: [2, 2] },
  { prefix: 'touch_empty_sync_2_', set: 'touch_empty_set_back', writes: 6, answers: 20, delivered: 8, lists: 8, favourites: 3, kept: 0, pictures: [10, 10] },
  { prefix: 'touch_empty_unchanged_', writes: 6, answers: 20, delivered: 1, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_nothing_sync_1_', set: 'touch_nothing_set', writes: 6, answers: 20, delivered: 9, lists: 8, favourites: 3, kept: 3, pictures: [10, 8] },
  { prefix: 'touch_nothing_sync_2_', set: 'touch_nothing_set_back', writes: 6, answers: 20, delivered: 7, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_nothing_unchanged_', writes: 6, answers: 20, delivered: 1, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_document_sync_', set: 'touch_document_sync_set', writes: 6, answers: 20, delivered: 7, lists: 8, favourites: 3, kept: 3, pictures: [10, 10] },
  { prefix: 'touch_language_sync_', set: 'touch_language_set', writes: 6, answers: 17, delivered: 4, lists: 8, favourites: 3, kept: 1, pictures: [7, 7] },
  // These three keep the write that answers the six documents and no later one.
  { prefix: 'touch_learned_held_sync_', set: 'touch_learned_held_set', writes: 1, answers: 6, delivered: 1, lists: 1, favourites: 0, kept: 0, pictures: [0, 0] },
  { prefix: 'touch_hold_sync_', set: 'touch_hold_set', writes: 1, answers: 6, delivered: 2, lists: 1, favourites: 0, kept: 0, pictures: [0, 0] },
  { prefix: 'touch_favourites_back_sync_', set: 'touch_favourites_back_set', writes: 1, answers: 6, delivered: 2, lists: 1, favourites: 0, kept: 0, pictures: [0, 0] },
];

/** The writes of answers the lab's table holds for a run, by their number: write 3 answers request list 3. */
function writesOf(prefix: string): number[] {
  return Object.keys(lab.IMAGES)
    .filter((key) => key.startsWith(`${prefix}answers_`))
    .map((key) => Number(key.slice(`${prefix}answers_`.length)))
    .filter((n) => Number.isInteger(n))
    .sort((a, b) => a - b);
}

/** The request lists the lab's table holds for a run, by their number, the empty ones among them. */
function listsOf(prefix: string): number[] {
  return Object.keys(lab.IMAGES)
    .filter((key) => key.startsWith(`${prefix}list_`))
    .map((key) => Number(key.slice(`${prefix}list_`.length)))
    .filter((n) => Number.isInteger(n))
    .sort((a, b) => a - b);
}

/** A file of the lab as text. */
const textOf = (name: string): string => new TextDecoder().decode(lab.require_(name));

/** The mode a run answered in: its set through the gate, or nothing new. The gate refusing a set fails the test. */
function modeOf(run: Run): Parameters<typeof answerOf>[1] {

  if (run.set === undefined) return { kind: 'unchanged' };

  return {
    kind: 'set',
    set: gated(run.set),
  };

}

/** A set out of the lab through `prepareSet`. Every set here was sent to a remote, so a refusal is a failure. */
function gated(name: string): PreparedSet {

  const stated = JSON.parse(new TextDecoder().decode(lab.require_(name))) as TouchSet;
  const prepared = prepareSet(stated);

  if ('refusals' in prepared) {
    assert.fail(`${name}: the gate refuses a set a remote took: ${prepared.refusals.join('; ')}`);
  }

  return prepared.set;

}

/** What a comparison of one run found: how many answers the rule gives as written, and where it does not. */
interface Held {
  same: number;
  delivered: number;
  differing: string[];
}

/**
 * The writes of answers longer than one chunk of a session, 31000 characters, which
 * `packages/usb/test/touch/touch-own-set-sync.test.ts` derives from the session's shapes. Each is the write
 * that answered a sync's first list with documents, but one, a write of favourites.
 */
const LONG_WRITES: readonly string[] = [
  'touch_own_set_sync_answers_1',
  'touch_changed_sync_1_answers_1',
  'touch_changed_sync_2_answers_1',
  'touch_device_sync_1_answers_1',
  'touch_device_sync_2_answers_1',
  'touch_activity_sync_1_answers_1',
  'touch_activity_sync_2_answers_1',
  'touch_removal_stopped_answers_1',
  'touch_removal_sync_1_answers_1',
  'touch_removal_sync_2_answers_1',
  'touch_setup_sync_1_answers_1',
  'touch_setup_sync_2_answers_1',
  'touch_empty_sync_2_answers_1',
  'touch_empty_sync_2_answers_5',
  'touch_nothing_sync_1_answers_1',
  'touch_nothing_sync_2_answers_1',
  'touch_document_sync_answers_1',
  'touch_learned_held_sync_answers_1',
  'touch_hold_sync_answers_1',
  'touch_favourites_back_sync_answers_1',
];

/** The writes of answers kept: the 38 runs' and the first sync's two. */
const WRITES_KEPT = 207;

/** How many of the 38 runs kept their hand over, and how many replies they kept between them. */
const HAND_OVERS_KEPT = 35;
const REPLIES_KEPT = 41;

/** One run's written answers against the rule in a mode, entry for entry. Names places, prints no content. */
function compare(run: Run, mode: Parameters<typeof answerOf>[1]): Held {

  const found: Held = {
    same: 0,
    delivered: 0,
    differing: [],
  };

  for (const n of writesOf(run.prefix)) {
    const asked = list(`${run.prefix}list_${n}`);
    const ours = written(`${run.prefix}answers_${n}`);

    assert.equal(ours.length, asked.length, `${run.prefix}: write ${n} answers every request of its list`);

    for (const [at, answer] of ours.entries()) {
      const rule = answerOf(asked[at] as RemoteRequest, mode);

      if (answer.statusCode === '200') found.delivered += 1;

      if ('refuse' in rule) found.differing.push(`list ${n}, entry ${at}: refused`);
      else if (isDeepStrictEqual(rule, answer)) found.same += 1;
      else found.differing.push(`list ${n}, entry ${at}: written ${answer.statusCode}, the rule ${rule.statusCode}`);
    }
  }

  return found;

}

/** The request a reply says it answers, its `mime`, or nothing where the text is no reply. */
function namedIn(reply: string): unknown {

  if (!reply.startsWith('Response,')) return undefined;

  return (JSON.parse(reply.slice('Response,'.length)) as { mime?: unknown }).mime;

}

/** The hand over a run kept, as the names of its list and its answers, or none. */
function handOverOf(prefix: string): [string, string] | undefined {

  const names: [string, string] = [`${prefix}handover_list`, `${prefix}handover_answers`];

  return names.every((name) => name in lab.IMAGES) ? names : undefined;

}

/** The replies to its writes of answers a run kept, the hand over's among them, by name. */
const repliesOf = (prefix: string): string[] =>
  Object.keys(lab.IMAGES).filter((key) => key.startsWith(`${prefix}reply_`) || key === `${prefix}handover_reply`);

/** Every file a run's comparison reads, so the test skips cleanly on a lab that lacks one. */
const filesOf = (run: Run): string[] => [
  ...(run.set === undefined ? [] : [run.set]),
  ...listsOf(run.prefix).map((n) => `${run.prefix}list_${n}`),
  ...writesOf(run.prefix).map((n) => `${run.prefix}answers_${n}`),
  ...(handOverOf(run.prefix) ?? []),
  ...repliesOf(run.prefix),
];

test('the table names every run of the answerer the lab\'s table of files holds, 38, 27 with a set and 11 without', () => {
  // A record of the lab's table of files: it counts what was kept, which no function of ours produces.
  // Read off the lab's table of names, which is in this repository, so this needs no lab: a run that is added
  // there and not here is one this file would silently not hold.
  const kept = new Set<string>();

  for (const key of Object.keys(lab.IMAGES)) {
    const run = /^(touch_.+_)answers_\d+$/.exec(key);

    if (run !== null) kept.add(run[1]!);
  }

  assert.deepEqual([...kept].sort(), RUNS.map((run) => run.prefix).sort());
  assert.deepEqual(RUNS.map((run) => writesOf(run.prefix).length), RUNS.map((run) => run.writes), 'the writes each run kept');

  assert.deepEqual(
    [RUNS.length, RUNS.filter((run) => run.set !== undefined).length, RUNS.filter((run) => run.set === undefined).length],
    [38, 27, 11],
  );

  // 690 answers in all, which is what the tests below hold between them.
  assert.equal(RUNS.reduce((sum, run) => sum + run.answers, 0), 690);

  // And beside the answers: the hand overs and the replies the runs kept, so one that is lost moves a number.
  assert.deepEqual(
    [RUNS.filter((run) => handOverOf(run.prefix) !== undefined).length, RUNS.reduce((sum, run) => sum + repliesOf(run.prefix).length, 0)],
    [HAND_OVERS_KEPT, REPLIES_KEPT],
  );
});

for (const run of RUNS) {
  const how = run.set === undefined ? 'with nothing new' : `with ${run.set}`;

  test(`${run.prefix}: each of its ${run.answers} answers is the one the answer rule gives its request ${how}, ${run.delivered} of them 200, and each write the line the answerer builds of them`,
    lab.skipUnless(...filesOf(run)), () => {
      const mode = modeOf(run);
      const found = compare(run, mode);

      assert.deepEqual(found.differing, [], `${run.prefix}: where the rule and the run differ`);
      assert.deepEqual([found.same, found.delivered], [run.answers, run.delivered]);

      // Each write as the line the answerer sends it, `answersLine` of the rule's answers, byte for byte, so a
      // change to how the line is built fails on the runs a unit took. The cast is the recorded list's own: the
      // test kit types a request loosely and the rule takes the answerer's type of it.
      const rule: AnswerRule<WrittenAnswer> = (request) => answerOf(request as RemoteRequest, mode);

      for (const n of writesOf(run.prefix)) {
        keptWrite(
          `${run.prefix}answers_${n}`,
          list(`${run.prefix}list_${n}`),
          rule,
          answersLine,
          `${run.prefix}: write ${n}`,
        );
      }

      // What the lists asked for, through the functions an adoption reads them with.
      const asked = listsOf(run.prefix).flatMap((n) => list(`${run.prefix}list_${n}`) as RemoteRequest[]);
      const pictures = picturesAskedIn(asked);

      assert.deepEqual(
        [listsOf(run.prefix).length, favouritesAskedIn(asked).length, pictures.length, pictures.filter((one) => one.etag !== undefined).length],
        [run.lists, run.favourites, ...run.pictures],
        `${run.prefix}: the lists, the favourites and the pictures asked for`,
      );

      // A kept copy tag is the rule's answer to a favourites request that came without a tag, and to nothing else.
      const answers = writesOf(run.prefix).flatMap((n) => written(`${run.prefix}answers_${n}`));

      assert.equal(answers.filter((one) => one.etag === keptCopyTag(one.uri)).length, run.kept, `${run.prefix}: the kept copies`);

      // The hand over, where the run kept it: the finish alone, answered as the rule answers it.
      const handOver = handOverOf(run.prefix);

      if (handOver !== undefined) {
        const handed = list(handOver[0]) as RemoteRequest[];

        assert.deepEqual(handed.map((one) => [one.verb, one.uri]), [['POST', 'proxy://Finished']], `${run.prefix}: the hand over`);
        assert.deepEqual(written(handOver[1]), handed.map((one) => answerOf(one, mode)), `${run.prefix}: the hand over's answer`);
        keptWrite(handOver[1], handed, rule, answersLine, `${run.prefix}: the hand over's write`);
      }

      // Every reply the run kept, read as the answerer reads it: 200, and naming the write.
      assert.deepEqual(
        repliesOf(run.prefix).map((name) => [statusOf(textOf(name)), namedIn(textOf(name))]),
        repliesOf(run.prefix).map(() => ['200', WRITE_ANSWERS]),
        `${run.prefix}: the replies`,
      );
    });
}

const OWN = RUNS.find((run) => run.prefix === 'touch_own_set_sync_')!;
const LABEL = RUNS.find((run) => run.prefix === 'touch_changed_sync_3_')!;

test('the control: held against the wrong mode a run differs from the rule where it delivered, six answers of the own set\'s run with nothing new and one of the label run with the set before it',
  lab.skipUnless(...filesOf(OWN), ...filesOf(LABEL), 'touch_changed_set_delay_back'), () => {
    // The own set's run delivered its six documents. With nothing new the rule answers each 304 against the tag
    // the remote sent, so exactly those six differ and the other fourteen, the kept favourites, the pictures and
    // the finish, are the same either way.
    const unchanged = compare(OWN, { kind: 'unchanged' });

    assert.deepEqual([unchanged.same, unchanged.differing.length], [14, 6]);
    assert.ok(unchanged.differing.every((where) => /^list 1, entry \d: written 200, the rule 304$/.test(where)));

    // The label run changed one document of the set before it. Held against that set the remote's tags are all
    // the set's, so the rule delivers nothing and the one document the run did deliver is the one that differs.
    const before = compare(LABEL, {
      kind: 'set',
      set: gated('touch_changed_set_delay_back'),
    });

    assert.deepEqual([before.same, before.differing], [19, ['list 1, entry 0: written 200, the rule 304']]);
  });

/**
 * Each run that changed nothing, with the set the sync before it had delivered and the favourites lists that
 * set would answer otherwise.
 *
 * Two of the ten sets carry favourites documents, one and three. The remote asks for its favourites without a
 * tag whatever it was delivered, so held against a set that carries one the rule would deliver it again where
 * the run, answering with nothing new, kept the remote's copy. Those are the only places a run differs from
 * the set before it, and they are favourites lists, 3 to 5, never the first list with the six documents.
 */
const AFTER: readonly [string, string, readonly number[]][] = [
  ['touch_own_set_unchanged_', 'touch_own_set', []],
  ['touch_changed_unchanged_', 'touch_changed_set_label_back', []],
  ['touch_device_unchanged_', 'touch_device_set_back', []],
  ['touch_activity_unchanged_', 'touch_activity_set_back', []],
  ['touch_favourites_unchanged_', 'touch_favourites_set_back', [3]],
  ['touch_settings_unchanged_', 'touch_settings_set_back', []],
  ['touch_removal_unchanged_', 'touch_removal_set_back', []],
  ['touch_setup_unchanged_', 'touch_setup_set_back', []],
  ['touch_empty_unchanged_', 'touch_empty_set_back', [3, 4, 5]],
  ['touch_nothing_unchanged_', 'touch_nothing_set_back', []],
];

test('each run that changed nothing, held against the set delivered before it, is still the rule\'s for the six documents, the pictures and the finish: the remote asked under that set\'s tags, and only an untagged favourites request the set holds a document for differs',
  lab.skipUnless(...AFTER.flatMap(([prefix, set]) => [set, ...filesOf(RUNS.find((run) => run.prefix === prefix)!)])), () => {
    // Collected and compared once, so a lab that moves shows every run that differs and not the first.
    const found = AFTER.map(([prefix, set]) => {
      const run = RUNS.find((one) => one.prefix === prefix)!;
      const held = compare(run, {
        kind: 'set',
        set: gated(set),
      });

      return [prefix, held.same, held.differing];
    });

    assert.deepEqual(found, AFTER.map(([prefix, , favourites]) => [
      prefix,
      20 - favourites.length,
      favourites.map((n) => `list ${n}, entry 0: written 304, the rule 200`),
    ]));

    // The control: against the set of two syncs before, the one the put back replaced, the settings run's
    // closing sync differs, so the comparison tells one set's tags from another's.
    const settings = RUNS.find((one) => one.prefix === 'touch_settings_unchanged_')!;
    const earlier = compare(settings, {
      kind: 'set',
      set: gated('touch_settings_set'),
    });

    assert.deepEqual([earlier.same, earlier.differing], CONTROL_AFTER, 'another set\'s tags differ');
  });

/**
 * The settings run's closing sync against the set its put back replaced: how many answers stay the rule's, and
 * which differ. Two, the two documents that set changed, the fourth and fifth of the six, Context and Settings.
 */
const CONTROL_AFTER: readonly [number, readonly string[]] = [18, [
  'list 1, entry 3: written 304, the rule 200',
  'list 1, entry 4: written 304, the rule 200',
]];

/** The four runs that changed one value, each with the set before its own and the one entry of its first list that set answers otherwise. */
const CHANGED: readonly [string, string, string][] = [
  ['touch_changed_sync_1_', 'touch_own_set', 'list 1, entry 2: written 200, the rule 304'],
  ['touch_changed_sync_2_', 'touch_changed_set_delay', 'list 1, entry 2: written 200, the rule 304'],
  ['touch_changed_sync_3_', 'touch_changed_set_delay_back', 'list 1, entry 0: written 200, the rule 304'],
  ['touch_changed_sync_4_', 'touch_changed_set_label', 'list 1, entry 0: written 200, the rule 304'],
];

test('each of the four runs that changed one value, held against the set before its own, differs in the one document it changed: the button maps twice, then the activity list twice',
  lab.skipUnless(...CHANGED.flatMap(([prefix, before]) => [before, ...filesOf(RUNS.find((run) => run.prefix === prefix)!)])), () => {
    for (const [prefix, before, where] of CHANGED) {
      const run = RUNS.find((one) => one.prefix === prefix)!;
      const held = compare(run, {
        kind: 'set',
        set: gated(before),
      });

      // Nineteen answers are the same under either set, so the remote asked with the earlier set's tags and
      // the run before it had been committed; the twentieth is the document the run delivered.
      assert.deepEqual([held.same, held.differing], [19, [where]], `${prefix} against ${before}`);
    }
  });

const FIRST = {
  handOverList: 'touch_first_sync_handover_list',
  handOverAnswers: 'touch_first_sync_handover_answers',
  list: 'touch_first_sync_list',
  answers: 'touch_first_sync_answers',
  reply: 'touch_first_sync_answers_reply',
  favourites: 'touch_first_sync_favourites_list',
} as const;

test('the first sync this project answered: Settings handed up and echoed 200 under ourTag, the six answered 304 as the rule gives them, Settings asked for under that tag, and the favourites request the run stopped at one the rule now keeps',
  lab.skipUnless(...Object.values(FIRST), 'touch_second_sync_list_1'), () => {
    // Its files carry no number, so they are named here and not found by the table's rule.
    const handed = list(FIRST.handOverList) as RemoteRequest[];

    assert.deepEqual(handed.map((one) => [one.verb, one.uri.split('/').at(-1), one.etag]), [['put', 'Settings', undefined]]);

    // The echo: the document decoded as the read back decodes one, answered 200 under the tag `ourTag` gives it.
    const document = decodeHandedOver(handed[0]!.resource!);
    const echo = {
      'body-type': 'application/json' as const,
      resource: document,
    };

    // As a boolean, so a failure names the claim and prints no setting of the account.
    assert.ok(isDeepStrictEqual(written(FIRST.handOverAnswers), [{
      statusCode: '200',
      uri: handed[0]!.uri,
      ...echo,
      etag: ourTag(echo),
    }]), 'the hand over was answered 200 with the document handed up, under ourTag of it');

    // The sync's one list kept: the six, each with a tag, answered 304 as the rule answers with nothing new.
    const asked = list(FIRST.list) as RemoteRequest[];
    const ours = written(FIRST.answers);

    assert.equal(asked.length, 6);
    assert.ok(isDeepStrictEqual(ours, asked.map((one) => answerOf(one, { kind: 'unchanged' }))), 'the six answers are the rule\'s with nothing new');
    assert.deepEqual(ours.map((one) => one.statusCode), Array(6).fill('304'));
    assert.equal(statusOf(textOf(FIRST.reply)), '200');

    // The remote stored the tag the hand over was answered with: Settings came asked for under it, in this
    // sync and in the one after it, which changed nothing in between.
    const settings = [...asked, ...list('touch_second_sync_list_1') as RemoteRequest[]].filter((one) => one.uri === handed[0]!.uri);

    assert.deepEqual(settings.map((one) => one.etag === ourTag(echo)), [true, true]);

    // Where the run stopped: the user's favourites, asked for without a tag. The answerer of that run refused
    // it; the rule as it stands keeps the remote's copy, 304 under the kept copy tag of the address.
    const favourites = list(FIRST.favourites) as RemoteRequest[];

    assert.deepEqual(favouritesAskedIn(favourites).length, 1);
    assert.equal(favourites[0]!.etag, undefined, 'no tag');

    assert.ok(isDeepStrictEqual(answerOf(favourites[0]!, { kind: 'unchanged' }), {
      statusCode: '304',
      uri: favourites[0]!.uri,
      etag: keptCopyTag(favourites[0]!.uri),
    }), 'the rule keeps the remote\'s copy, 304 under the kept copy tag');
  });

const FULL = 'touch_full_sync_recording';

/** The answers Logitech's client wrote in the recorded full sync but for the finish, through the gate, as a set. */
function theirSet(): PreparedSet {

  const hlapi = sessions(commands(records(FULL))).filter((one) => one.path === '/sys/hlapi');
  const prepared = prepareSet({ answers: answersWritten(hlapi).filter((one) => one.uri !== FINISHED) } as TouchSet);

  if ('refusals' in prepared) assert.fail(`the gate refuses the set Logitech's client wrote: ${prepared.refusals.join('; ')}`);

  return prepared.set;

}

const SECOND = RUNS.find((run) => run.prefix === 'touch_second_sync_')!;

test('held against the set Logitech\'s client had delivered, the first syncs of ours differ in Settings and the three favourites alone: the remote asked for five documents and ten pictures under their client\'s tags, and for favourites it had been delivered without one',
  lab.skipUnless(FULL, FIRST.list, FIRST.favourites, ...filesOf(SECOND), ...filesOf(OWN)), () => {
    const mode = {
      kind: 'set' as const,
      set: theirSet(),
    };

    // The first sync's one list: five answered 304, so asked under their tags, and Settings delivered, so not.
    const first = (list(FIRST.list) as RemoteRequest[]).map((one) => answerOf(one, mode));

    assert.deepEqual(first.map((one) => ('refuse' in one ? 'refused' : one.statusCode)), ['304', '304', '304', '304', '200', '304']);

    // And the favourites request it stopped at is at an address their set holds a document for.
    const favourites = (list(FIRST.favourites) as RemoteRequest[]).map((one) => answerOf(one, mode));

    assert.deepEqual(favourites.map((one) => ('refuse' in one ? 'refused' : one.statusCode)), ['200']);

    // The second sync answered nothing new, so its written answers are the rule's under their set wherever
    // the remote's tag was theirs: sixteen of twenty, the five documents, the ten pictures and the finish.
    assert.deepEqual(compare(SECOND, mode), {
      same: 16,
      delivered: 1,
      differing: [
        'list 1, entry 4: written 304, the rule 200',
        'list 3, entry 0: written 304, the rule 200',
        'list 4, entry 0: written 304, the rule 200',
        'list 5, entry 0: written 304, the rule 200',
      ],
    });

    // The sync that delivered the own set met the same tags: under their set the rule would answer five of
    // the six 304 where the run delivered each, and the ten pictures and the finish are the same either way.
    assert.deepEqual(compare(OWN, mode), {
      same: 11,
      delivered: 7,
      differing: [
        'list 1, entry 0: written 200, the rule 304',
        'list 1, entry 1: written 200, the rule 304',
        'list 1, entry 2: written 200, the rule 304',
        'list 1, entry 3: written 200, the rule 304',
        'list 1, entry 4: written 200, the rule 200',
        'list 1, entry 5: written 200, the rule 304',
        'list 3, entry 0: written 304, the rule 200',
        'list 4, entry 0: written 304, the rule 200',
        'list 5, entry 0: written 304, the rule 200',
      ],
    });
  });

/**
 * The runs whose lists did not ask for the ten pictures at the addresses and under the tags Logitech's client
 * delivered them with. By what the table above states of each: four asked for no picture at all, having one
 * list; one asked for two and one for seven; one asked for ten with eight tagged; and three asked for ten, all
 * tagged, at other addresses or under other tags, the two favourites runs, which carried a logo of ours, and
 * the sync of a whole document. Which of the two, address or tag, is not told apart here.
 */
const PICTURES_NOT_THEIRS: readonly string[] = [
  'touch_favourites_sync_1_',
  'touch_favourites_sync_2_',
  'touch_removal_stopped_',
  'touch_empty_sync_1_',
  'touch_nothing_sync_1_',
  'touch_document_sync_',
  'touch_language_sync_',
  'touch_learned_held_sync_',
  'touch_hold_sync_',
  'touch_favourites_back_sync_',
];

test('in 28 of the 38 runs the lists asked for the ten pictures at the addresses and under the tags Logitech\'s client delivered them with, so a picture\'s tag is kept across syncs that answer it 304, and comes back when a put back delivers it again',
  lab.skipUnless(FULL, ...RUNS.flatMap(filesOf)), () => {
    const theirs = [...theirSet().entries.values()]
      .filter((one) => one['body-type'] === 'image/png')
      .map((one) => [one.uri, one.etag]);

    assert.equal(theirs.length, 10);

    const still = RUNS.filter((run) => {
      const asked = listsOf(run.prefix).flatMap((n) => list(`${run.prefix}list_${n}`) as RemoteRequest[]);

      return isDeepStrictEqual(picturesAskedIn(asked).map((one) => [one.uri, one.etag]), theirs);
    });

    assert.equal(still.length, 28);
    assert.deepEqual(RUNS.filter((run) => !still.includes(run)).map((run) => run.prefix), PICTURES_NOT_THEIRS);

    // The run after the favourites were put back is among the 28, where the two before it are not: the put
    // back delivered their picture under their tag, and the remote asked under it again.
    assert.ok(still.some((run) => run.prefix === 'touch_favourites_unchanged_'));
  });

test('twenty of the writes of answers the runs kept were longer than one chunk of a session and every other went as one chunk, the first sync\'s two among them',
  lab.skipUnless(...RUNS.flatMap(filesOf), FIRST.handOverAnswers, FIRST.answers), () => {
    // Every write of this project announced the whole line's length. A write of one chunk meets no chunk
    // boundary, so it says nothing about a line of several; the twenty named are the lines that do.
    const writes = [
      FIRST.handOverAnswers,
      FIRST.answers,
      ...RUNS.flatMap((run) => writesOf(run.prefix).map((n) => `${run.prefix}answers_${n}`)),
    ];
    // Cut as the session cuts a write of answers, by its own shape, rather than against a length written here.
    const shape = TOUCH_REQUEST_SHAPES[WRITE_ANSWERS];

    assert.ok(shape !== undefined, 'the session has a shape for a write of answers');

    const long = writes.filter((name) => chunksOf(lab.require_(name), shape).length > 1);

    assert.deepEqual([writes.length, long.length], [WRITES_KEPT, 20]);
    assert.deepEqual(long, LONG_WRITES);
  });
