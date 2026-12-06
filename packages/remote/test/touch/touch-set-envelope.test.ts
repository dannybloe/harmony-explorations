/**
 * The gate a set of documents passes before a Harmony Touch is answered with it, `prepareSet`, on answers that
 * are malformed as answers.
 *
 * An application syncs a Touch by answering what the remote asks for, each answer an address, a body type, a
 * body and perhaps a tag. Whatever made the set, a build of ours or a file a person kept, `prepareSet` is what
 * stands between it and the remote: the remote checks almost nothing of an answer and stores what it is given,
 * `reference/architectures/harmony-touch/answering-a-sync.md` "What the remote checks of an answer", so a
 * document sent as text, or two answers to one address, is not refused by the remote, it is kept. The gate
 * refuses them with a sentence each, naming the answer by its place in the set.
 *
 * **What this file holds and why it exists.** Of those sentences only the missing list of a document was run
 * through `prepareSet`; the six of the envelope were not, on the function an application calls. Each is run
 * here: an answer with no address, an address answered twice, a tag that is empty or not text, a document that
 * is no JSON object, a picture that is no PNG, and a body type the remote takes no body of. Each in every shape
 * found for it, since the set arrives as parsed JSON and nothing has checked its types before the gate. And
 * the things an application leans on around them: a refusal names the answer and never quotes it, since it is
 * printed and filed and an address carries the account's identifiers; every fault is reported and not the
 * first alone; a set refused as answers is not read as documents; and a refused set gives no prepared set.
 *
 * **Every set here is made up and needs no lab**: the smallest set of documents the reference describes, every
 * list empty, and one channel logo drawn by this repository's own drawer. The recorded sets of Logitech's
 * client are held against the same envelope in `touch-recorded-syncs.test.ts`, which needs the lab.
 *
 * The sentences are matched by the words that say what is wrong and by the place they name, not as whole
 * lines, so that a sentence can gain a clause without this file moving.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

// The Node entry supplies the font the logo is drawn in; the drawer is a composer, so it is on the build entry.
import '@freeharmony-sdk/config/node';
import { harmonyTouch } from '@freeharmony-sdk/config/build';
import { prepareSet, type SetAnswer, type TouchSet } from '@freeharmony-sdk/remote/write';

const ACCOUNT = 'harmony://Account/1';

/** The six configuration documents at the addresses a remote asks them by, each with every list empty. */
const DOCUMENTS: readonly (readonly [string, Record<string, unknown>])[] = [
  [`${ACCOUNT}/ActivityList`, { Activities: [] }],
  [`${ACCOUNT}/DeviceList`, { DevicesWithFeatures: [] }],
  [`${ACCOUNT}/MapList?excludeFunctionMaps=true`, { ButtonMaps: [] }],
  ['harmony://Remote/2/Context', { 'AccountId-': 1 }],
  [`${ACCOUNT}/Remote/2/Settings`, { Settings: [] }],
  [`${ACCOUNT}/ProtocolList`, { Protocols: [] }],
];

/** A channel logo's address, asking for the 54 by 54 box the remote asks every logo in. */
const LOGO_ADDRESS = 'content-image://1.0/station/s1/image;maxX=54;maxY=54;type=png';

/** Where the logo is in the set, after the six documents, and where a seventh answer added to it lands. */
const PICTURE = 6;
const ADDED = 7;

/** A string no sentence of the gate may carry: it stands for what an answer holds. */
const MARK = 'QUOTED-FROM-THE-ANSWER';

/** The set that passes: six documents and one picture of ours, none with a tag. */
function passing(): unknown[] {

  const documents = DOCUMENTS.map(([uri, resource]) => ({
    uri,
    'body-type': 'application/json',
    resource: structuredClone(resource),
  }));

  const logo = {
    uri: LOGO_ADDRESS,
    'body-type': 'image/png',
    resource: Buffer.from(harmonyTouch.drawTouchLogo('8.3')).toString('base64'),
  };

  return [...documents, logo];

}

/** The gate on answers of any shape: a set arrives as parsed JSON, so the type is the caller's hope. */
function gate(answers: unknown): { set?: unknown; refusals?: readonly string[] } {
  return prepareSet({ answers } as unknown as TouchSet);
}

/** The passing set with the answer at one place changed, or replaced where `change` is no object. */
function changed(at: number, change: unknown): unknown[] {

  const plain = typeof change === 'object' && change !== null && !Array.isArray(change);

  return passing().map((one, k) => {
    if (k !== at) return one;

    return plain ? { ...(one as object), ...(change as object) } : change;
  });

}

/** The refusals of a set the gate must refuse, which gives no prepared set beside them. */
function refusalsOf(answers: unknown): readonly string[] {

  const result = gate(answers);

  assert.equal(result.set, undefined, 'a refused set gives no prepared set');
  assert.ok(Array.isArray(result.refusals), 'and it gives its refusals');

  return result.refusals as readonly string[];

}

test('the calibration: the smallest set with a picture of ours passes the gate, seven answers each under its key with a tag of ours', () => {

  const result = prepareSet({ answers: passing() as SetAnswer[] });

  assert.ok('set' in result, 'the set every case below changes one thing of is not refused');
  assert.equal(result.set.entries.size, 7);
  assert.deepEqual(result.set.tags, { stated: 0, ours: 7 });

  // A document is kept under its name whatever account its address names, a picture under its address.
  assert.deepEqual([...result.set.entries.keys()], [
    'ActivityList', 'DeviceList', 'MapList', 'Context', 'Settings', 'ProtocolList', LOGO_ADDRESS,
  ]);

  // Every tag given is one of ours: a digest shaped as a version 8 identifier.
  const tags = [...result.set.entries.values()].map((one) => one.etag);

  assert.equal(tags.filter((tag) => /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(tag)).length, 7);
  assert.equal(new Set(tags).size, 7);

});

test('a stated tag is kept as stated, and the counts say how many were stated and how many are ours', () => {

  const answers = passing().map((one, k) => (k === 1 || k === PICTURE ? { ...(one as object), etag: `stated-${k}` } : one));
  const result = prepareSet({ answers: answers as SetAnswer[] });

  assert.ok('set' in result);
  assert.deepEqual(result.set.tags, { stated: 2, ours: 5 });
  assert.equal(result.set.entries.get('DeviceList')?.etag, 'stated-1');
  assert.equal(result.set.entries.get(LOGO_ADDRESS)?.etag, 'stated-6');

});

/**
 * Each malformed answer: what was done to the passing set, the place the sentence must name, and the words
 * that say what is wrong. One refusal each, so a change that made one fault report as two shows here.
 */
const MALFORMED: readonly (readonly [string, unknown[], number, RegExp])[] = [
  // No address: the field empty, absent or no text, and an answer that is no object at all.
  ['an empty address', changed(0, { uri: '' }), 0, /names no address/],
  ['an address that is a number', changed(0, { uri: 7 }), 0, /names no address/],
  ['an address that is absent', changed(3, { uri: undefined }), 3, /names no address/],
  ['an answer that is null', changed(2, null), 2, /names no address/],
  ['an answer that is text', changed(2, MARK), 2, /names no address/],
  ['an answer that is a list', changed(PICTURE, [MARK]), PICTURE, /names no address/],

  // One address twice, and two addresses of one document: an answer is matched by the document's name.
  ['the same address again', [...passing(), passing()[4]], ADDED, /answers an address an earlier answer already answers/],
  ['a second address of one document', [...passing(), { ...(passing()[4] as object), uri: 'harmony://Account/9/Remote/7/Settings' }], ADDED,
    /answers an address an earlier answer already answers/],
  ['the same picture again', [...passing(), passing()[PICTURE]], ADDED, /answers an address an earlier answer already answers/],

  // A tag that is stated has to be text with something in it.
  ['an empty tag', changed(1, { etag: '' }), 1, /states a tag that is empty or not text/],
  ['a tag that is a number', changed(PICTURE, { etag: 5 }), PICTURE, /states a tag that is empty or not text/],
  ['a tag that is null', changed(1, { etag: null }), 1, /states a tag that is empty or not text/],

  // A document is a JSON object: not its own text, not a list, not nothing.
  ['a document as its text', changed(2, { resource: JSON.stringify({ ButtonMaps: [], mark: MARK }) }), 2, /is a document that is not a JSON object/],
  ['a document that is a list', changed(0, { resource: [MARK] }), 0, /is a document that is not a JSON object/],
  ['a document that is null', changed(5, { resource: null }), 5, /is a document that is not a JSON object/],
  ['a document that is absent', changed(5, { resource: undefined }), 5, /is a document that is not a JSON object/],

  // A picture is a PNG in base64: not other bytes, not nothing, not something that is no text.
  ['a picture that is other bytes', changed(PICTURE, { resource: Buffer.from(`${MARK}, not a png`).toString('base64') }), PICTURE,
    /is a picture that is not a PNG in base64/],
  ['a picture that is empty', changed(PICTURE, { resource: '' }), PICTURE, /is a picture that is not a PNG in base64/],
  ['a picture that is an object', changed(PICTURE, { resource: { mark: MARK } }), PICTURE, /is a picture that is not a PNG in base64/],
  ['a picture that is the bytes and not their base64', changed(PICTURE, { resource: [0x89, 0x50, 0x4e, 0x47] }), PICTURE,
    /is a picture that is not a PNG in base64/],

  // The remote takes a document or a PNG and nothing else.
  ['another picture type', changed(PICTURE, { 'body-type': 'image/gif' }), PICTURE, /has a body type other than/],
  ['a body type of our own', changed(0, { 'body-type': MARK }), 0, /has a body type other than/],
  ['no body type', changed(4, { 'body-type': undefined }), 4, /has a body type other than/],
];

test('each malformed answer is refused with one sentence that names the answer by its place: 23 cases of the six kinds', () => {

  assert.equal(MALFORMED.length, 23);

  // Each of the six kinds is among them, counted, so a kind cannot leave the table unnoticed.
  const kinds = new Map<string, number>();

  for (const [name, answers, at, words] of MALFORMED) {
    const refusals = refusalsOf(answers);

    assert.equal(refusals.length, 1, `${name}: ${refusals.length} sentences`);
    assert.ok(refusals[0]!.startsWith(`answer ${at} `), `${name}: the sentence names answer ${at}`);
    assert.match(refusals[0]!, words, name);
    kinds.set(words.source, (kinds.get(words.source) ?? 0) + 1);
  }

  assert.deepEqual([...kinds.values()], [6, 3, 3, 4, 4, 3]);

});

test('no refusal quotes the answer it refuses: a marker put in the address, the tag, the body and the body type is in no sentence', () => {

  // An address carries the account's identifiers and a refusal is printed and filed, so a sentence says
  // where the answer is and what is wrong with it, and nothing of what it holds.
  const marked = [
    ...MALFORMED.map((one) => one[1]),
    changed(0, { uri: `${ACCOUNT}/${MARK}`, etag: '' }),
    [...passing(), { uri: `harmony://Account/${MARK}/Remote/7/Settings`, 'body-type': 'application/json', resource: {} }],
    changed(PICTURE, { uri: `content-image://1.0/station/${MARK}/image;maxX=54;maxY=54;type=png`, resource: 'AAAA' }),
  ];

  let sentences = 0;

  for (const answers of marked) {
    for (const sentence of refusalsOf(answers)) {
      assert.equal(sentence.includes(MARK), false, 'a refusal carries nothing of the answer');
      sentences += 1;
    }
  }

  // One sentence a set: the 23 of the table and the three added here.
  assert.equal(sentences, 26);

});

test('every fault of a set is reported, in the order of its answers, and an answer with two faults gets two sentences', () => {

  const answers = passing();

  answers[0] = { ...(answers[0] as object), etag: '', resource: 'text' };
  answers[3] = { ...(answers[3] as object), uri: '' };
  answers[PICTURE] = { ...(answers[PICTURE] as object), 'body-type': 'image/jpeg' };
  answers.push(answers[1]);

  const refusals = refusalsOf(answers);

  assert.equal(refusals.length, 5);
  assert.deepEqual(refusals.map((sentence) => /^answer (\d+) /.exec(sentence)?.[1]), ['0', '0', '3', '6', '7']);
  assert.match(refusals[0]!, /states a tag that is empty or not text/);
  assert.match(refusals[1]!, /is a document that is not a JSON object/);
  assert.match(refusals[2]!, /names no address/);
  assert.match(refusals[3]!, /has a body type other than/);
  assert.match(refusals[4]!, /answers an address an earlier answer already answers/);

});

test('a set with no list of answers is refused as such, with one sentence', () => {

  for (const answers of [undefined, null, {}, 'answers', 7]) {
    const refusals = refusalsOf(answers);

    assert.equal(refusals.length, 1, JSON.stringify(answers));
    assert.match(refusals[0]!, /holds no list of answers/);
  }

});

test('a picture that is a PNG and that the codec does not let through is refused under its answer: too large for the box its address asks, or at no address of a picture', () => {

  // The logo is 54 by 54. At an address asking for 10 by 10 it is larger than its box; at an address that is
  // neither a logo's nor a background's it is no picture the remote asks for.
  const pictures = [
    'content-image://1.0/station/s1/image;maxX=10;maxY=10;type=png',
    'content-image://1.0/elsewhere',
  ];

  for (const uri of pictures) {
    const refusals = refusalsOf(changed(PICTURE, { uri }));

    assert.equal(refusals.length, 1, uri);
    assert.ok(refusals[0]!.startsWith(`answer ${PICTURE}: `), 'the codec\'s reason, under the answer\'s place');
    assert.doesNotMatch(refusals[0]!, /is a picture that is not a PNG in base64/);
  }

});

test('a set refused as answers is not read as documents: a document missing a list is reported only once the answers are well formed', () => {

  // The Map list without its `ButtonMaps`, which the remote's engine walks without a check.
  const lacking = changed(2, { resource: {} });
  const ofTheDocument = refusalsOf(lacking);

  assert.equal(ofTheDocument.length, 1);
  assert.equal(ofTheDocument[0]!.startsWith('answer '), false, 'a finding of the documents names a document');
  assert.match(ofTheDocument[0]!, /^MapList\.ButtonMaps: /);

  // The same set with a malformed answer beside it: the envelope's sentence alone, the document not yet read.
  const both = lacking.map((one, k) => (k === 5 ? { ...(one as object), etag: '' } : one));
  const ofTheEnvelope = refusalsOf(both);

  assert.equal(ofTheEnvelope.length, 1);
  assert.match(ofTheEnvelope[0]!, /^answer 5 states a tag that is empty or not text/);

});
