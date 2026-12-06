/**
 * The bench Harmony Touch synced in Dutch through its adoption record, as it ran: a document stating the language `nl`,
 * built by `syncDocument` with the account the record holds, delivered in an answered sync and committed; and the
 * remote's own screens, looked at afterwards by a person, in Dutch.
 *
 * **The question.** A document states a language, and the Touch's build writes it into the Context's `Language` as
 * Logitech's client writes it, `nl-NL` for Dutch, `touchContextLanguage` in
 * `packages/config/src/families/harmony-touch/language.ts`, `touch-language.test.ts`. The firmware words its own screens
 * from the file named by the part before the hyphen and reads it again at the end of every sync,
 * `reference/remotes/harmony-touch/display.md`. Does a sync of ours that changes the Context's language alone turn the
 * screens' words to that language, R94?
 *
 * **The instrument.** `packages/remote/bin/touch-sync.ts --document <the lab's document> --adopted touch`, first
 * without `--commit` and then with it, both flags of the request rail set for the commit. Through the record the build
 * takes the account from the Context and device list the record holds, and the addresses the set is answered at are
 * the record's. The run's folder keeps every request and answer; the set the build made is kept beside the document
 * before anything is opened, each run's journal beside it, and the record the sync went through beside the record it
 * returned, as `.before`.
 *
 * **Expected from the record**, written down after the run, so no prediction: the remote holds the six as the previous sync through the record left them, under
 * the tags that sync gave them, so the five documents the language does not touch are asked for with the set's own
 * tags and answered 304, and the Context alone goes 200; the user's and the device's favourites documents, asked for
 * with no tag, go 200 with the set's; the provider's line up 304 with a tag of ours; every picture asked for is held,
 * so 304; the remote commits.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document and the build.** The document is a document of version 2 for the Harmony Touch whose language is
 *    `nl`. **Built again here** by `buildFromRecipe`, the build `syncDocument` calls, with the account read out of the
 *    record the sync went through by the codec's `touchAccountOf` and the lab's fixed sample of the infrared archive
 *    (decision 42: no test reads the checkout), and made into a set by `touchSetOf` at the record's addresses, it gives
 *    the kept set answer for answer and tag for tag. The tags are digests of each answer's content, `ourTag`, so equal
 *    tags are equal documents.
 * 2. **The Context.** The kept set's Context states `nl-NL`, where the Context the record says the remote held states
 *    `en-US`; the two differ in `Language` and in nothing else. **The control**: the same document stating English
 *    builds a Context equal to the record's, under the record's tag, so the language is the one change the document
 *    makes to it; and every other answer of that set is the kept set's.
 * 3. **The phases.** The commit's journal reports `identify`, `check`, `build`, `hand-over` and `write`, in that order,
 *    reads the power source as `usb`, and ends `written, the remote new-configuration`; the dry run's reports the first
 *    three and ends as a dry run. **No request but the sync's own went out**: the journal names every line the session
 *    wrote, the provisioning read, the hand over, the reads of request lists, the writes of answers with their
 *    announcements and the sync request, and none of them is `setup.setlanguage`, which Logitech's client sends before
 *    a sync and the request rail does not carry. So the screens had the Context's `Language` alone to go by.
 * 4. **The run.** `finished`, the remote acted on, eight request lists, 17 answers, nothing handed up. The first list
 *    asked for the six with the tags the record states, which are the set's but for the Context's; the Context went 200
 *    with the set's content and tag, the other five 304; the user's and the device's favourites 200 with the set's; the
 *    line up 304 with a tag of ours; seven pictures, the set's four with the set's tags and three logos with their own,
 *    all 304; the finish 200: 4 answers 200 and 13 answered 304.
 *
 * **Held against the code.** Every answer the run wrote is the one the answerer's own rule, `answerOf`, gives its
 * request with the kept set through the gate; every kept write is the line `answersLine` builds of those answers,
 * byte for byte; and the request names the session wrote are the answerer's own, the constants it sends them by. The
 * journal's phases stay a record of what the script printed in that run: no function of ours makes a journal out of
 * the kept files.
 *
 * **What was seen.** After the commit the person looked at the unplugged Touch's own screens and said every word that
 * is not a name the person gave was in Dutch: the menu, the activity and device lists and the settings. That is a
 * person's look and no file holds it; nothing compared the screens with a picture of the Dutch words.
 *
 * **What it does not settle.** Whether the remote was restarted between the commit and the look is not recorded. No
 * other language was synced, and English was not put back by this run. The infrared half was not run: nothing was
 * heard on the monitor, and the set's other documents are the previous sync's, played by the runs that delivered them.
 *
 * **What would have falsified it**: a kept set other than the build of the document; a Context answered with any
 * language but `nl-NL`, or differing from the record's in anything but the language; a Context answered 304, or any of
 * the other five answered 200; a run that did not reach the finish or was not acted on; a `setup.setlanguage` among
 * the lines written; the screens in English afterwards.
 *
 * **Sources checked first**: `docs/test-notes/harmony-touch.md`, `reference/remotes/harmony-touch/display.md`,
 * `reference/architectures/harmony-touch/favourites-and-settings.md` "What `Language` holds" and `api/setup.md` for
 * `setup.setlanguage`; `syncAttachedTouch` and `accountOfRecord` in `packages/remote/src/sync.ts` for how a sync
 * through a record builds; `touch-document-sync-runs.test.ts`, whose shape this follows. Logitech's client was read
 * for the language's form, `touch-language.test.ts`; the answers are ours. **Which architectures**: the Harmony Touch
 * on firmware 4.15.330, one unit, one committed run; its firmware reports 17 and Logitech's templates file it under 18.
 *
 * The reads, the sets and the record hold tags, the account's numbers and the household's address: this file asserts
 * equalities, counts and shapes and prints none of them.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

// The Node entry, for the fonts, the icons, the deflate and the SHA-256 the core asks its loader for, and the archive's
// reader.
import { archiveAt, buildFromRecipe, recipe } from '@freeharmony-sdk/config/node';
import { harmonyTouch } from '@freeharmony-sdk/config/build';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';
import {
  checkAnswers,
  keptWrite,
  preparedSet,
  ruleOfRun,
  FINISHED,
  OURS,
  WRITE,
  hasTag,
  kind,
  list,
  reply,
  resource,
  written,
  type AnswerRule,
} from '@freeharmony-sdk/testkit/touch-recording';

import {
  documentsOf,
  favouritesOf,
  heldBy,
  readAdoptionRecord,
  type AdoptedDocument,
} from '../../src/adoption.ts';
import type { SyncPhase } from '../../src/sync.ts';
import {
  HAND_OVER,
  PROVISIONING,
  READ_LIST,
  SYNC,
  WRITE_ANSWERS,
  answerOf,
  answersLine,
  prepareSet,
  touchSetOf,
  type TouchSet,
  type WrittenAnswer,
} from '../../src/touchsync.ts';

const DOCUMENT = 'touch_language_document';
const KEPT = 'touch_language_set';
const DRY_JOURNAL = 'touch_language_dry_run_journal';
const JOURNAL = 'touch_language_journal';
const RECORD = 'touch_language_record_before';
const RUN = 'touch_language_sync_';

const text = (fixture: string): string => new TextDecoder().decode(lab.require_(fixture));

/** One answer of a set as the lab keeps it. */
interface SetAnswer {
  uri: string;
  'body-type': string;
  resource: unknown;
  etag: string;
}

// Through the answerer's gate, `prepareSet`, and never as the bare file: what a run's answers are held against
// below is the set as the answerer hands it on, read and checked by the codec, under the tags it would send.
const setOf = (fixture: string): SetAnswer[] => preparedSet(fixture, prepareSet);
// The answerer's own rule, `answerOf`, with a set through the gate: what each answer a run wrote is held against.
const ruleOf = (fixture: string): AnswerRule<WrittenAnswer> => ruleOfRun(fixture, prepareSet, answerOf);
const isDocument = (answer: { uri: string }): boolean => answer.uri.startsWith('harmony://');

/** The document of the six named `name` in a set. */
function byName(set: readonly SetAnswer[], name: string): SetAnswer {
  return set.find((answer) => isDocument(answer) && resource(answer.uri) === name)!;
}

const SIX = [
  'ActivityList',
  'DeviceList',
  'MapList',
  'Context',
  'Settings',
  'ProtocolList',
];

/** The eight request lists every committed run through the record has handed out, and which of them were answered. */
const EIGHT = [
  Array(6).fill('document'),
  [],
  ['user favourites'],
  ['device favourites'],
  ['line up'],
  [],
  Array(7).fill('picture'),
  ['finished'],
];

const EIGHT_ANSWERED = [1, 3, 4, 5, 7, 8] as const;

const runFiles = (prefix: string): string[] => [
  `${prefix}outcome`,
  `${prefix}handover_list`,
  `${prefix}handover_answers`,
  ...EIGHT.map((_, i) => `${prefix}list_${i + 1}`),
  ...EIGHT_ANSWERED.map((n) => `${prefix}answers_${n}`),
];

/** The record the sync went through: the six it says the remote held, with their bodies, and its favourites. */
function recordBefore(): { six: readonly AdoptedDocument[]; favourites: readonly AdoptedDocument[] } {

  const record = readAdoptionRecord(JSON.parse(text(RECORD)));

  return { six: documentsOf(heldBy(record)), favourites: favouritesOf(record) ?? [] };

}

/**
 * The set a sync through the record builds of `json`, as `syncAttachedTouch` builds it: the account the record's
 * documents state, read by the codec's `touchAccountOf` over the six and the favourites documents by the address the
 * remote asks them at, the build `syncDocument` calls, and `touchSetOf` at the record's addresses. The lab's sample of
 * the infrared archive stands in for the checkout the script read, decision 42.
 */
function builtSet(json: unknown): TouchSet {

  const { six, favourites } = recordBefore();
  const bodies = Object.fromEntries(six.map((d) => [d.key, d.resource]));
  const asked = Object.fromEntries(favourites.map((d) => [d.uri, d.resource]));
  const account = harmonyTouch.touchAccountOf({ ...bodies, ...asked } as harmonyTouch.SyncDocuments);

  // The record's own route takes the provider's line up from the backup only where the remote holds no tuning device's
  // favourites; this remote held them, so the account the documents state now is the whole of it.
  assert.notEqual(account.tuning, undefined, 'the remote held a tuning device\'s favourites');

  const built = buildFromRecipe(recipe.open(json), {
    builtAt: '2026-12-04T10:26:57',
    account,
    archive: archiveAt(lab.IR_ARCHIVE_SAMPLE!),
  });

  assert.equal(built.kind, 'documents');

  const addresses = Object.fromEntries(six.map((d) => [d.key, d.uri]));
  const made = touchSetOf(built as Extract<typeof built, { kind: 'documents' }>, addresses);

  assert.ok(!('refusals' in made), 'the gate passes the set');

  return (made as { set: TouchSet }).set;

}

/** A set's answers as plain JSON, as the lab keeps a set. */
const plain = (set: TouchSet): SetAnswer[] => JSON.parse(JSON.stringify(set.answers)) as SetAnswer[];

const BUILDS = lab.needing(lab.skipWithoutIrArchiveSample(), lab.skipUnless(DOCUMENT, KEPT, RECORD));

/** The fields of a Context, by name. */
const contextOf = (set: readonly SetAnswer[]): Record<string, unknown> => byName(set, 'Context').resource as Record<string, unknown>;

/** The record's Context as a set answer, its body and tag. */
function recordContext(): AdoptedDocument {
  return recordBefore().six.find((d) => d.key === 'Context')!;
}

// ---- the document and the build ----

test('the document is a version 2 document for the Harmony Touch stating the language nl, and its build through the '
  + 'record\'s account and addresses gives the kept set, answer for answer and tag for tag',
BUILDS, () => {

  const json = JSON.parse(text(DOCUMENT)) as { version: number; language: string; model: { name: string } };

  assert.deepEqual([json.version, json.model.name, json.language], [2, 'Harmony Touch', 'nl']);

  const ours = plain(builtSet(json));
  const kept = setOf(KEPT);

  assert.equal(ours.length, 12);
  assert.deepEqual(kept.map((a) => (isDocument(a) ? resource(a.uri) : kind(a.uri))), [
    ...SIX,
    'user favourites',
    'device favourites',
    ...Array(4).fill('picture'),
  ]);
  assert.deepEqual(ours.map((a, i) => a.uri === kept[i]!.uri), Array(12).fill(true), 'the same addresses');
  assert.deepEqual(ours.map((a, i) => a.etag === kept[i]!.etag), Array(12).fill(true), 'the same tags');
  assert.ok(isDeepStrictEqual(ours, kept), 'the same answers, content and all');
  assert.equal(kept.filter((a) => OURS.test(a.etag)).length, 12, 'every tag ours');

});

test('the Context answered states nl-NL where the record\'s states en-US, and the two differ in the language alone',
  lab.skipUnless(KEPT, RECORD), () => {

    proves(94, ['harmony-touch'], [
      'packages/remote/test/touch/touch-language-runs.test.ts',
      'docs/test-notes/harmony-touch.md#the-screens-in-dutch-4-december-2026',
    ]);

    const sent = contextOf(setOf(KEPT));
    const held = recordContext().resource as Record<string, unknown>;

    assert.deepEqual([sent['Language'], held['Language']], ['nl-NL', 'en-US']);

    const differing = [...new Set([...Object.keys(sent), ...Object.keys(held)])]
      .filter((field) => !isDeepStrictEqual(sent[field], held[field]));

    assert.deepEqual(differing, ['Language']);

  });

test('the control: the document stating English builds the record\'s Context under the record\'s tag, and every other '
  + 'answer of the kept set',
BUILDS, () => {

  const json = JSON.parse(text(DOCUMENT)) as { language: string };

  json.language = 'en';

  const english = plain(builtSet(json));
  const kept = setOf(KEPT);
  const held = recordContext();
  const context = byName(english, 'Context');

  assert.ok(isDeepStrictEqual(context.resource, held.resource), 'the record\'s Context');
  assert.equal(context.etag, held.etag, 'under the record\'s tag');

  const moved = english
    .filter((a, i) => !isDeepStrictEqual(a, kept[i]))
    .map((a) => (isDocument(a) ? resource(a.uri) : kind(a.uri)));

  assert.deepEqual(moved, ['Context']);

});

// ---- the phases ----

/** Every phase a sync can report, held to the library's type. */
const PHASES: readonly SyncPhase[] = [
  'identify',
  'check',
  'build',
  'backup',
  'hand-over',
  'write',
  'verify',
  'restart',
];

const journalLines = (fixture: string): string[] => text(fixture)
  .split('\n')
  .filter((line) => line !== '' && !line.startsWith('#'));

const phasesOf = (fixture: string): string[] => journalLines(fixture)
  .filter((line) => PHASES.some((phase) => line === `sync: ${phase}`))
  .map((line) => line.slice('sync: '.length));

test('the commit\'s journal reports identify, check, build, hand-over and write in that order, reads the power source '
  + 'as usb and ends written; the dry run\'s the first three and ends as a dry run',
lab.skipUnless(JOURNAL, DRY_JOURNAL), () => {

  // A record of what the script printed in that run: no function of ours makes a journal out of the kept files.
  assert.deepEqual(phasesOf(JOURNAL), ['identify', 'check', 'build', 'hand-over', 'write']);
  assert.equal(journalLines(JOURNAL).filter((line) => line === 'sync: power source, usb').length, 1);
  assert.equal(journalLines(JOURNAL).filter((line) => line === 'sync: finished').length, 1);
  assert.equal(
    journalLines(JOURNAL).filter((line) => line.startsWith('sync: ')).at(-1),
    'sync: written, the remote new-configuration',
  );
  assert.equal(journalLines(JOURNAL).filter((line) => line.startsWith('kept the set built, 12 answers')).length, 1);

  // The control: the dry run reached no phase that acts on the remote, and kept nothing.
  assert.deepEqual(phasesOf(DRY_JOURNAL), ['identify', 'check', 'build']);
  assert.match(
    journalLines(DRY_JOURNAL).at(-1)!,
    /^sync: dry-run, the remote as-before: .* 8 documents and 4 pictures$/,
  );
  assert.equal(journalLines(DRY_JOURNAL).filter((line) => line.startsWith('kept the set built')).length, 0);

  for (const journal of [JOURNAL, DRY_JOURNAL]) {
    const built = 'sync: built 8 documents and 4 pictures, a set of 12 answers the gate passes';

    assert.equal(journalLines(journal).filter((line) => line === built).length, 1, journal);
  }

});

test('the lines the session wrote are the sync\'s own, and none of them is setup.setlanguage',
  lab.skipUnless(JOURNAL), () => {

    // Every line written is journalled as its request name, or as the announcement of a write of answers, in quotes.
    const names = journalLines(JOURNAL)
      .filter((line) => line.startsWith('"'))
      .map((line) => line.slice(1, line.indexOf('"', 1)))
      .map((name) => (name.startsWith('Content-Length: ') ? 'Content-Length' : name));

    // The answerer's own requests, by the constants `syncTouch` sends them by, and the announcement of a write.
    const sent = [...new Set(['Content-Length', PROVISIONING, HAND_OVER, SYNC, READ_LIST, WRITE_ANSWERS])].sort();

    assert.deepEqual([...new Set(names)].sort(), sent);
    assert.deepEqual(sent, [
      'Content-Length',
      'vnd.logitech.proxy/vnd.logitech.request?read',
      'vnd.logitech.proxy/vnd.logitech.response?write',
      'vnd.logitech.setup/vnd.logitech.account?getprovisioninfo',
      'vnd.logitech.setup/vnd.logitech.sync',
      'vnd.logitech.setup/vnd.logitech.syncRemoteChanges',
    ]);
    // The provisioning read, the hand over's line and its one list answered, the sync request, and eight lists, six of
    // them answered with an announcement and a write each: 1 + 1 + 3 + 1 + 6 * 3 + 2.
    assert.equal(names.length, 26);
    assert.equal(names.filter((name) => /language/i.test(name)).length, 0);

  });

// ---- the run ----

test('the run: finished and acted on, nothing handed up, the Context 200 with the set\'s, the other five 304, the two '
  + 'favourites 200, the line up and every picture 304, the finish, over eight request lists',
lab.skipUnless(KEPT, ...runFiles(RUN)), () => {

  const outcome = JSON.parse(text(`${RUN}outcome`)) as {
    ending: string;
    acted: boolean;
    lists: number;
    answered: number;
    handedUp: unknown[];
  };

  assert.deepEqual(
    [outcome.ending, outcome.acted, outcome.lists, outcome.answered, outcome.handedUp.length],
    ['finished', true, 8, 17, 0],
  );
  assert.deepEqual(
    list(`${RUN}handover_list`).map((r) => [r.verb, r.uri, 'etag' in r]),
    [['POST', FINISHED, false]],
    'the hand over, nothing handed up',
  );
  assert.deepEqual(
    written(`${RUN}handover_answers`).map((a) => [a.statusCode, a.uri, 'etag' in a]),
    [['200', FINISHED, false]],
    'the hand over answered',
  );
  assert.deepEqual(EIGHT.map((_, i) => list(`${RUN}list_${i + 1}`).map((r) => kind(r.uri))), EIGHT, 'the lists');

  const kept = setOf(KEPT);

  for (const n of EIGHT_ANSWERED) {
    checkAnswers(list(`${RUN}list_${n}`), written(`${RUN}answers_${n}`), `list ${n}`, kept, ruleOf(KEPT));
  }

  const all = EIGHT_ANSWERED.flatMap((n) => written(`${RUN}answers_${n}`));
  const named = (status: string): string[] => all
    .filter((a) => a.statusCode === status)
    .map((a) => (isDocument(a) ? resource(a.uri) : kind(a.uri)));

  assert.deepEqual(named('200'), ['Context', 'user favourites', 'device favourites', 'finished']);
  assert.equal(named('304').length, 13);

  // The Context written carries the language the build gave it.
  const context = written(`${RUN}answers_1`).find((a) => isDocument(a) && resource(a.uri) === 'Context')!;

  assert.equal((context.resource as Record<string, unknown>)['Language'], 'nl-NL');

  // The pictures: the set's four asked for with the set's own tags, three logos with tags of their own.
  const pictures = list(`${RUN}list_7`).map((r) => {
    const s = kept.find((a) => a.uri === r.uri);

    return [s !== undefined, hasTag(r), s !== undefined && r.etag === s.etag];
  });

  assert.deepEqual(pictures, [
    ...Array(4).fill([true, true, true]),
    ...Array(3).fill([false, true, false]),
  ]);

});

test('the first list asked for the six with the tags the record states, the set\'s own but for the Context\'s',
  lab.skipUnless(KEPT, RECORD, `${RUN}list_1`), () => {

    const { six } = recordBefore();
    const kept = setOf(KEPT);
    const asked = list(`${RUN}list_1`);

    assert.deepEqual(asked.map((q) => resource(q.uri)), SIX);
    assert.deepEqual(
      asked.map((q) => [
        q.etag === six.find((d) => d.key === resource(q.uri))!.etag,
        q.etag === byName(kept, resource(q.uri)).etag,
      ]),
      SIX.map((name) => [true, name !== 'Context']),
    );

  });

test('the six went in one write, each write the line the answerer builds of the rule\'s answers, replied 200 as a '
  + 'write, and no other write holds any of the six',
lab.skipUnless(KEPT, ...EIGHT_ANSWERED.flatMap((n) => [`${RUN}list_${n}`, `${RUN}answers_${n}`]), `${RUN}reply_1`), () => {

    // Each kept write against `answersLine` of `answerOf`'s answers, and the session's own cut into chunks.
    const rule = ruleOf(KEPT);
    const writes = EIGHT_ANSWERED.map((n) => keptWrite(
      `${RUN}answers_${n}`,
      list(`${RUN}list_${n}`),
      rule,
      answersLine,
      `write ${n}`,
    ));

    // Every write of this run fitted one chunk, the six's included: a Context is small and the rest went as 304.
    assert.deepEqual(writes.map((write) => write.chunks), [1, 1, 1, 1, 1, 1]);

    const q = reply(`${RUN}reply_1`);

    assert.deepEqual([q.errorCode, q.mime], ['200', WRITE]);
    assert.deepEqual(
      EIGHT_ANSWERED.map((n) => written(`${RUN}answers_${n}`).filter(isDocument).length),
      [6, 0, 0, 0, 0, 0],
    );

  });

test('the control: the run\'s first write checked against the record\'s six fails, where it holds against the set',
  lab.skipUnless(KEPT, RECORD, `${RUN}list_1`, `${RUN}answers_1`), () => {

    const held: SetAnswer[] = recordBefore().six.map((d) => ({
      uri: d.uri,
      'body-type': 'application/json',
      resource: d.resource,
      etag: d.etag ?? '',
    }));

    // The rule with the record's six as its set, through the same gate.
    const gated = prepareSet({ answers: held } as TouchSet);

    if ('refusals' in gated) assert.fail(`the gate refuses the record's six: ${gated.refusals.join('; ')}`);

    const heldRule: AnswerRule = (request) => answerOf(request, { kind: 'set', set: gated.set });

    assert.throws(
      () => checkAnswers(list(`${RUN}list_1`), written(`${RUN}answers_1`), 'the control', held, heldRule),
      assert.AssertionError,
    );
    checkAnswers(list(`${RUN}list_1`), written(`${RUN}answers_1`), 'the run', setOf(KEPT), ruleOf(KEPT));

  });
