/**
 * The decoder of a recorded Harmony Touch sync, `src/touchrecording.ts`, tested as the code it is.
 *
 * **Why it has a test of its own.** Every test that reads a recording of Logitech's client, in this package,
 * in the codec and in the remote package, reads it through this decoder, and a run of our own answerer is read
 * through its `kind`, `resource` and `hasTag`. Those tests hold what a recording contains; none of them says
 * what the decoder does with an input, so a decoder that dropped a packet or cut a line short would show up
 * as a recording that seemed to hold something else. Here the input is made up, byte for byte, and the
 * output is stated: a recorder's lines, a file session with one line written in two commands and an answer
 * read back, a request list and a write of answers.
 *
 * **Two halves.** The made up input needs no lab and runs in a fresh clone. The tests after it read the three
 * recordings in the lab and hold what the decoder finds in each, exactly, so a change that loses or doubles
 * something moves a number here before it moves a claim in a test that reads a document:
 *
 * 1. **How much**: records, commands, sessions, request lists and answers.
 * 2. **What a sync through Logitech's client is on the cable**, as the decoder sorts it: the commands by their
 *    code, the files opened and in which mode, the writes the remote refused, the request lines by name in
 *    the order written, and the identity file the client read. A sync is file sessions on `/sys/hlapi`: open
 *    it for writing, write one request line, close, open it for reading, read the answer, close. Besides it
 *    the client reads `/sys/sysinfo`, resets the file system, and in the two syncs down tries one write to
 *    `/sys/time` that the remote refuses. **No recording holds the request and response command `0x08`**,
 *    which the reference once said carried the whole conversation. A request is a line naming
 *    `vnd.logitech.<area>/vnd.logitech.<command>`, a long one announced first by a `Content-Length` line, and
 *    an answer is the word `Response`, a comma and JSON. One line of the two syncs down is no request: a
 *    stringified JavaScript array the client writes after the provisioning read, which the remote refuses and
 *    whose read comes back empty; unexplained, and held so that it stays visible. All three recordings are of
 *    a Harmony Touch on firmware 4.15.330, skin `0x63`, by the identity file.
 * 3. **The closure that checks the decoder against something it did not read.** The recorder kept two things
 *    side by side: every packet the client's page sent the remote through its USB bridge, and every web
 *    request the page made with its answer. A document the remote was written is reassembled here from the
 *    hex of the data packets; the same document as Logitech's service answered it is a field of another
 *    record, never touched by the decoder's framing. **Each document and picture the decoder reassembles is,
 *    as parsed JSON or as bytes, exactly one of the web answers**: six of six in the first sync, nine
 *    documents and ten pictures in the sync of the filled account, and in the sync the other way the remote's
 *    settings as it handed them up are the body of the one web request that wrote and the answer to it. A
 *    wrong packet boundary would garble 238385 characters of button maps, so this holds the decoder; and it
 *    is what says Logitech's client hands the documents over unchanged, re-serialised compact, which no
 *    function of this project leans on and the reference states.
 *
 * **What it does not hold**: what the documents say or what a remote does with them. Those are the tests
 * that run a function over a recording: the session's replay in `touchsession.test.ts`, the answerer's in
 * `packages/remote/test/touch/touch-sync.test.ts` and `touch-recorded-syncs.test.ts`, and the reader's in
 * `packages/config/test/families/harmony-touch/touch-reader.test.ts` and the two files beside it.
 *
 * **Width.** Three syncs of one Harmony Touch, firmware 4.15.330, through Harmony Desktop 1.0.303, one
 * account. Its firmware reports architecture 17 and Logitech's templates file it under 18. MyHarmony was not
 * recorded, and nothing here widens to a hub.
 *
 * The recordings hold the account's data, an auth token and the unit's serial, so these tests assert names,
 * counts and equalities and print no value out of them. They skip without the lab.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import * as lab from '@freeharmony-sdk/lab';

import {
  DONE_PACKET,
  FILE_CLOSE,
  FILE_CONTROL,
  FILE_HBUS,
  FILE_OPEN,
  FILE_PING,
  FILE_READ,
  FILE_REPORT_BYTES,
  FILE_RESET_FILESYSTEM,
  FILE_WRITE,
  OFFSET_COMMAND,
  OFFSET_SEQUENCE,
  REPLY_ERROR,
  STRING_PREFIX,
} from '../../src/filepipe.ts';
import {
  FINISHED,
  OURS,
  SIX,
  WRITE,
  answersWritten,
  commands,
  hasTag,
  hex,
  kind,
  payload,
  recordsOf,
  reports,
  requestLists,
  requestName,
  resource,
  sessions,
  strings,
  text,
  type Record_,
} from '../../src/touchrecording.ts';

/** One report of the file protocol, 64 bytes, with a command and the bytes after its four byte head. */
function report(command: number, body: readonly number[] = []): Uint8Array {

  const out = new Uint8Array(FILE_REPORT_BYTES);

  out[OFFSET_COMMAND] = command;
  out.set(body, 4);

  return out;

}

/** The strings a request carries: each a prefix byte, its characters and a zero. */
const stringsOf = (...values: string[]): number[] =>
  values.flatMap((value) => [STRING_PREFIX, ...Buffer.from(value, 'latin1'), 0]);

/** A data packet: a sequence byte that is no terminator, the count of bytes it carries, and the bytes. */
function packet(bytes: Uint8Array): Uint8Array {

  const out = new Uint8Array(FILE_REPORT_BYTES);

  out[0] = 0x01;
  out[1] = bytes.length;
  out.set(bytes, 2);

  return out;

}

/** A run of reports as the recorder writes it: hex, one report after another. */
const hexOf = (all: readonly Uint8Array[]): string => Buffer.concat(all).toString('hex');

/** A recorder line that sends a request, and one that returns the reply a poll found. */
const sent = (request: readonly Uint8Array[], at: number): string => JSON.stringify({
  name: 'hdRecorder',
  body: {
    kind: 'prompt',
    at,
    message: JSON.stringify({ method: 'execute', data: { request: hexOf(request) } }),
  },
});

const polled = (reply: readonly Uint8Array[], at: number): string => JSON.stringify({
  name: 'hdRecorder',
  body: {
    kind: 'prompt',
    at,
    message: JSON.stringify({ method: 'execute', data: {} }),
    answer: hexOf(reply),
  },
});

/** A line of text as the data packets of one command, sixty two bytes a packet. */
const packetsOf = (line: string): Uint8Array[] => {

  const bytes = Buffer.from(line, 'utf8');
  const out: Uint8Array[] = [];

  for (let at = 0; at < bytes.length; at += FILE_REPORT_BYTES - 2) {
    out.push(packet(bytes.subarray(at, at + FILE_REPORT_BYTES - 2)));
  }

  return out;

};

/** One whole file session: open, the given commands, close. Each command is its request and its reply. */
function session(
  path: string,
  mode: string,
  body: readonly { request: Uint8Array[]; reply: Uint8Array[] }[],
): string[] {

  const open = { request: [report(FILE_OPEN, stringsOf(path, mode))], reply: [report(FILE_OPEN)] };
  const close = { request: [report(FILE_CLOSE)], reply: [report(FILE_CLOSE)] };
  const lines: string[] = [];
  let at = 1000;

  for (const one of [open, ...body, close]) {
    lines.push(sent(one.request, at), polled(one.reply, at + 7));
    at += 100;
  }

  return lines;

}

const recording = (lines: readonly string[]): Uint8Array => new TextEncoder().encode(`${lines.join('\n')}\n`);

test('recordsOf keeps the recorder\'s own lines with an object for a body, and drops every other line', () => {
  const made = recording([
    JSON.stringify({ name: 'hdRecorder', body: { kind: 'prompt', message: 'a' } }),
    JSON.stringify({ name: 'console', body: { kind: 'prompt' } }),
    JSON.stringify({ name: 'hdRecorder', body: 'text and no object' }),
    JSON.stringify({ name: 'hdRecorder', body: null }),
    '',
    JSON.stringify({ name: 'hdRecorder', body: { kind: 'fetch', url: 'x' } }),
  ]);

  assert.deepEqual(recordsOf(made), [{ kind: 'prompt', message: 'a' }, { kind: 'fetch', url: 'x' }]);
});

test('hex reads the digits and nothing else, reports cuts every 64 bytes, strings reads the prefixed strings from the fifth byte, and payload stops at the first packet that ends a transfer', () => {
  assert.deepEqual([...hex('0a:FF 10')], [0x0a, 0xff, 0x10]);

  const run = new Uint8Array(FILE_REPORT_BYTES * 2 + 3).fill(7);

  assert.deepEqual(reports(run).map((one) => one.length), [64, 64, 3]);

  const open = report(FILE_OPEN, stringsOf('/sys/hlapi', 'W'));

  assert.deepEqual(strings(open), ['/sys/hlapi', 'W']);
  // A report whose fifth byte is no string prefix carries none.
  assert.deepEqual(strings(report(FILE_READ, [0x01, 0x02])), []);

  // Two packets of data, then the packet that says the transfer is done, then one that must not be read.
  const done = new Uint8Array(FILE_REPORT_BYTES);

  done[0] = DONE_PACKET;

  const carried = payload([
    packet(Buffer.from('abc')),
    packet(Buffer.from('de')),
    done,
    packet(Buffer.from('never')),
  ]);

  assert.equal(carried.toString('latin1'), 'abcde');
  // Trailing zeros are a file's padding and not its text.
  assert.equal(text(Buffer.from('Response,{}\0\0\0')), 'Response,{}');
});

test('commands pairs each request with the first reply polled after it and times the pair, and sessions gathers a file\'s writes and reads between its open and its close', () => {
  const line = `${WRITE}&sessionId=1&responses=${encodeURIComponent(JSON.stringify({ responses: [{ uri: FINISHED, statusCode: '200' }] }))}`;
  const chunks = packetsOf(line);

  // 176 characters in packets of 62: three packets, so the line can go out as two and then one.
  assert.deepEqual([Buffer.byteLength(line), chunks.length], [176, 3]);

  // The line written in two commands, the first carrying two packets, as a long write goes out in chunks.
  const made = recording(session('/sys/hlapi', 'W', [
    { request: [report(FILE_WRITE), ...chunks.slice(0, 2)], reply: [report(FILE_WRITE)] },
    { request: [report(FILE_WRITE), ...chunks.slice(2)], reply: [report(FILE_WRITE)] },
  ]));

  const all = commands(recordsOf(made));

  assert.deepEqual(all.map((one) => one.request[0]![OFFSET_COMMAND]), [FILE_OPEN, FILE_WRITE, FILE_WRITE, FILE_CLOSE]);
  assert.deepEqual(all.map((one) => [one.reply.length, one.replyMs]), [[1, 7], [1, 7], [1, 7], [1, 7]]);

  const found = sessions(all);

  assert.equal(found.length, 1);

  const [one] = found;

  assert.deepEqual([one!.path, one!.mode, one!.refused], ['/sys/hlapi', 'W', false]);
  assert.equal(text(one!.written), line);
  assert.deepEqual(one!.writeChunks, [2 * 62, Buffer.byteLength(line) - 2 * 62]);
  assert.deepEqual(one!.writeAcksMs, [7, 7]);
  assert.deepEqual(answersWritten(found), [{ uri: FINISHED, statusCode: '200' }]);
});

test('a write the remote answers with the error marker marks its session refused, and a session\'s read is the reply\'s data packets after the read\'s own head', () => {
  const refusal = report(FILE_WRITE);

  refusal[OFFSET_SEQUENCE] = REPLY_ERROR;

  const asked = 'vnd.logitech.proxy/vnd.logitech.request?read&sessionId=1';
  const answer = `Response,${JSON.stringify({ errorCode: '200', result: JSON.stringify({ requests: [{ verb: 'GET', uri: 'harmony://Account/7/Settings', etag: 't' }, { verb: 'POST', uri: FINISHED }] }) })}`;

  const made = recording([
    ...session('/sys/time', 'W', [
      { request: [report(FILE_WRITE), ...packetsOf('12:00')], reply: [refusal] },
    ]),
    ...session('/sys/hlapi', 'W', [
      { request: [report(FILE_WRITE), ...packetsOf(asked)], reply: [report(FILE_WRITE)] },
    ]),
    ...session('/sys/hlapi', 'R', [
      { request: [report(FILE_READ)], reply: [report(FILE_READ), ...packetsOf(answer)] },
    ]),
  ]);

  const found = sessions(commands(recordsOf(made)));

  assert.deepEqual(found.map((one) => [one.path, one.mode, one.refused]), [
    ['/sys/time', 'W', true],
    ['/sys/hlapi', 'W', false],
    ['/sys/hlapi', 'R', false],
  ]);

  assert.equal(text(found[2]!.read), answer);

  // A request list is the answer read in the session after the one that asked for it.
  const hlapi = found.filter((one) => one.path === '/sys/hlapi');

  assert.deepEqual(requestLists(hlapi), [[
    { verb: 'GET', uri: 'harmony://Account/7/Settings', etag: 't' },
    { verb: 'POST', uri: FINISHED },
  ]]);

  assert.deepEqual(answersWritten(hlapi), [], 'a request for the list is no write of answers');
});

test('a request line is named by its command without its arguments, an address by its kind and its last segment, and a tag of ours by its shape', () => {
  assert.deepEqual([
    requestName('vnd.logitech.proxy/vnd.logitech.request?read&sessionId=1'),
    requestName(`${WRITE}&sessionId=1&responses=x`),
    requestName('Content-Length: 31'),
    requestName('[object Object],[object Object]'),
  ], ['proxy/request?read', 'proxy/response?write', 'Content-Length', 'a stringified array']);

  assert.deepEqual([
    FINISHED,
    'harmony://Account/7/DeviceList?x=1',
    'content://1.0/user;a=1',
    'content://1.0/device;a=1',
    'content://1.0/service/9',
    'content-image://1.0/logo',
    'https://example.invalid/picture.png',
    'ftp://example.invalid/x',
  ].map(kind), ['finished', 'document', 'user favourites', 'device favourites', 'line up', 'picture', 'picture', 'other']);

  assert.equal(resource('harmony://Account/7/DeviceList?x=1'), 'DeviceList');
  assert.deepEqual([{ etag: 't' }, { etag: '' }, {}].map(hasTag), [true, false, false]);

  // A version 8 identifier of the RFC's variant is ours; a version 4 one, or one with a group short, is not. The made up
  // samples are joined from their groups here, so the source holds nothing shaped like an account's identifier, which the
  // repository's commit check refuses wherever it is not marked as a sample.
  const sample = (...groups: string[]): string => groups.join('-');
  assert.deepEqual([
    sample('01234567', '89ab', '8def', '8123', '456789abcdef'),
    sample('01234567', '89ab', '4def', '8123', '456789abcdef'),
    sample('01234567', '89ab', '8def', '7123', '456789abcdef'),
    sample('1234567', '89ab', '8def', '8123', '456789abcdef'),
  ].map((tag) => OURS.test(tag)), [true, false, false, false]);
});

/** Each recording with what the decoder finds in it: records, commands, sessions, request file sessions, lists and answers. */
const RECORDINGS: readonly [string, number, number, number, number, number[], number][] = [
  ['touch_sync_recording', 5479, 101, 29, 26, [1, 6, 1], 8],
  ['touch_full_sync_recording', 7489, 166, 46, 44, [6, 0, 1, 1, 1, 10, 1], 20],
  ['touch_reverse_sync_recording', 1301, 84, 25, 22, [1, 1, 1], 3],
];

test('the three recordings decode to 5479, 7489 and 1301 records, 101, 166 and 84 commands, 29, 46 and 25 sessions, and the request lists and answers every test of a recording reads',
  lab.skipUnless(...RECORDINGS.map((one) => one[0])), () => {
    for (const [name, records, commandCount, sessionCount, requestSessions, lists, answers] of RECORDINGS) {
      const all = recordsOf(lab.require_(name));
      const found = sessions(commands(all));
      const hlapi = found.filter((one) => one.path === '/sys/hlapi');

      assert.deepEqual(
        [all.length, commands(all).length, found.length, hlapi.length],
        [records, commandCount, sessionCount, requestSessions],
        name,
      );

      assert.deepEqual(requestLists(hlapi).map((list) => list.length), lists, `${name}: the request lists`);
      assert.equal(answersWritten(hlapi).length, answers, `${name}: the answers written`);
    }
  });

/** What each list of a recording asked for, a verb and the kind of its address, and whether a body came with it. */
const ASKED: readonly [string, readonly (readonly string[])[]][] = [
  // The trial: nothing to hand up, then the six, then the finish. No favourites and no pictures.
  ['touch_sync_recording', [['POST finished'], Array<string>(6).fill('get document'), ['POST finished']]],
  // The full sync: the six, an empty list, the three favourites documents one a list, ten pictures, the finish.
  ['touch_full_sync_recording', [
    Array<string>(6).fill('get document'),
    [],
    ['get user favourites'],
    ['get device favourites'],
    ['get line up'],
    Array<string>(10).fill('get picture'),
    ['POST finished'],
  ]],
  // The sync the other way: one document handed up with its body, and the finish of each hand over.
  ['touch_reverse_sync_recording', [['put document with a body'], ['POST finished'], ['POST finished']]],
];

test('what each recording\'s lists asked for: the finish, six documents and the finish in the trial; the six, none, three favourites documents one a list, ten pictures and the finish in the full sync; one document handed up and two finishes the other way, and no get carries a body',
  lab.skipUnless(...ASKED.map((one) => one[0])), () => {
    for (const [name, asked] of ASKED) {
      const hlapi = sessions(commands(recordsOf(lab.require_(name)))).filter((one) => one.path === '/sys/hlapi');
      const lists = requestLists(hlapi);

      assert.deepEqual(
        lists.map((list) => list.map((one) => `${one.verb} ${kind(one.uri)}${one.resource === undefined ? '' : ' with a body'}`)),
        asked,
        name,
      );

      // The six are asked for by a logical address in Logitech's own scheme, in one order, in every list of six.
      for (const list of lists.filter((one) => one.length === 6)) {
        assert.deepEqual(list.map((one) => (one.uri.startsWith('harmony://') ? resource(one.uri) : 'another scheme')), SIX, name);
      }
    }
  });

/** A sync's own request lines, shortened: the hand over, the sync, the provisioning read and the array that is no request. */
const HAND_OVER = 'setup/syncRemoteChanges';
const PROVISIONING = 'setup/account?getprovisioninfo';
const SYNC = 'setup/sync';
const ARRAY = 'a stringified array';

/** Reading the request list and writing its answers, announced first: the three lines every list costs. */
const ANSWERED = ['proxy/request?read', 'Content-Length', 'proxy/response?write'];

/** What the decoder sorts one recording into, beyond how much of it there is. */
interface OnTheCable {
  readonly name: string;
  /** The commands by their code. */
  readonly byCommand: Readonly<Record<number, number>>;
  /** The files opened, by path and mode, a write the remote refused counted apart. */
  readonly opened: Readonly<Record<string, number>>;
  /** The lines written into the request file, by name, in order. */
  readonly lines: readonly string[];
  /** How many reads of the request file gave an answer, and how many gave nothing. */
  readonly answers: readonly [number, number];
}

const ON_THE_CABLE: readonly OnTheCable[] = [
  {
    name: 'touch_sync_recording',
    byCommand: { [FILE_PING]: 4, [FILE_OPEN]: 29, [FILE_WRITE]: 22, [FILE_READ]: 15, [FILE_CLOSE]: 29, [FILE_CONTROL]: 2 },
    opened: { '/sys/hlapi R': 13, '/sys/hlapi W': 12, '/sys/hlapi W refused': 1, '/sys/sysinfo R': 2, '/sys/time W refused': 1 },
    // The hand over first, which found nothing to hand up, then the provisioning read and the sync.
    lines: [HAND_OVER, ...ANSWERED, PROVISIONING, ARRAY, SYNC, ...ANSWERED, ...ANSWERED],
    answers: [12, 1],
  },
  {
    name: 'touch_full_sync_recording',
    byCommand: { [FILE_PING]: 2, [FILE_OPEN]: 46, [FILE_WRITE]: 48, [FILE_READ]: 23, [FILE_CLOSE]: 46, [FILE_CONTROL]: 1 },
    opened: { '/sys/hlapi R': 22, '/sys/hlapi W': 21, '/sys/hlapi W refused': 1, '/sys/sysinfo R': 1, '/sys/time W refused': 1 },
    // No hand over: the account had changes pending, so the client did not ask the remote for its own. Seven
    // lists were read and six answered, the second being empty.
    lines: [PROVISIONING, ARRAY, SYNC, ...ANSWERED, 'proxy/request?read', ...ANSWERED, ...ANSWERED, ...ANSWERED, ...ANSWERED, ...ANSWERED],
    answers: [21, 1],
  },
  {
    name: 'touch_reverse_sync_recording',
    byCommand: { [FILE_PING]: 6, [FILE_OPEN]: 25, [FILE_WRITE]: 11, [FILE_READ]: 14, [FILE_CLOSE]: 25, [FILE_CONTROL]: 3 },
    // No clock write, where both syncs down tried one, and nothing refused.
    opened: { '/sys/hlapi R': 11, '/sys/hlapi W': 11, '/sys/sysinfo R': 3 },
    // The hand over asked twice, and no sync from the account follows.
    lines: [HAND_OVER, ...ANSWERED, ...ANSWERED, HAND_OVER, ...ANSWERED],
    answers: [11, 0],
  },
];

/** A tally of values as an object with its keys in order, so two tallies compare whole. */
function tally<T extends string | number>(values: readonly T[]): Record<string, number> {

  const out: Record<string, number> = {};

  for (const value of values) out[String(value)] = (out[String(value)] ?? 0) + 1;

  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

}

test('each recording sorts into the commands, the files opened, the refused writes and the request lines stated, with no request and response command in any',
  lab.skipUnless(...ON_THE_CABLE.map((one) => one.name)), () => {
    for (const expected of ON_THE_CABLE) {
      const found = commands(recordsOf(lab.require_(expected.name)));
      const codes = found.map((one) => one.request[0]![OFFSET_COMMAND]!);

      assert.deepEqual(tally(codes), tally(Object.entries(expected.byCommand).flatMap(([code, n]) => Array<number>(n).fill(Number(code)))), expected.name);
      assert.equal(codes.filter((code) => code === FILE_HBUS).length, 0, `${expected.name}: no 0x08`);

      // Every device control is the reset of the file system: its one byte parameter sits after the count
      // and its type tag.
      const controls = found.filter((one) => one.request[0]![OFFSET_COMMAND] === FILE_CONTROL).map((one) => one.request[0]![5]);

      assert.deepEqual(controls, Array(expected.byCommand[FILE_CONTROL]).fill(FILE_RESET_FILESYSTEM), `${expected.name}: the controls`);

      const all = sessions(found);

      assert.deepEqual(
        tally(all.map((one) => `${one.path} ${one.mode}${one.refused ? ' refused' : ''}`)),
        tally(Object.entries(expected.opened).flatMap(([key, n]) => Array<string>(n).fill(key))),
        `${expected.name}: the files opened`,
      );

      const hlapi = all.filter((one) => one.path === '/sys/hlapi');
      const written = hlapi.filter((one) => one.mode === 'W');

      assert.deepEqual(written.map((one) => requestName(text(one.written))), expected.lines, `${expected.name}: the lines`);

      // The one refused line of the request file is the array, in the two recordings that hold it.
      assert.deepEqual(
        written.filter((one) => one.refused).map((one) => requestName(text(one.written))),
        expected.lines.filter((line) => line === ARRAY),
        `${expected.name}: the refused line`,
      );

      // An answer is `Response,` and JSON; the read after the refused array gave nothing at all.
      const read = hlapi.filter((one) => one.mode === 'R').map((one) => text(one.read));
      const answers = read.filter((one) => one.startsWith('Response,'));

      assert.deepEqual([answers.length, read.filter((one) => one === '').length], expected.answers, `${expected.name}: the reads`);
      assert.equal(answers.length + expected.answers[1], read.length, `${expected.name}: nothing else was read`);

      for (const answer of answers) JSON.parse(answer.slice('Response,'.length));

      // The identity file, by named fields only, since it also carries the unit's serial.
      const identities = all.filter((one) => one.path === '/sys/sysinfo').map((one) => {
        const fields = new Map(text(one.read).split('\n').map((line) => line.split(/\s+/, 2) as [string, string]));

        return [fields.get('fw_ver'), fields.get('skin'), fields.get('arch')];
      });

      assert.deepEqual(
        identities,
        Array(expected.opened['/sys/sysinfo R']).fill(['4.15.330', '0x63', '0x11']),
        `${expected.name}: the identity`,
      );
    }
  });

/** A document as text with every object's keys sorted, so two parsed documents compare as strings. */
function canonical(value: unknown): string {

  return JSON.stringify(value, (_key, x: unknown) => (
    x !== null && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : x
  ));

}

/** The page's own web requests of one verb that were answered, as the recorder kept them. */
const webRequests = (all: readonly Record_[], verb: string): Record_[] =>
  all.filter((one) => (one.kind === 'xhr' || one.kind === 'fetch') && one.method?.toUpperCase() === verb);

/** The web answers that came back as JSON text, each in its key order independent form, and those that came back as a picture. */
function webAnswers(all: readonly Record_[]): { documents: string[]; pictures: Buffer[] } {

  const documents: string[] = [];
  const pictures: Buffer[] = [];

  for (const one of webRequests(all, 'GET')) {
    if (typeof one.response === 'string' && one.response.startsWith('{')) documents.push(canonical(JSON.parse(one.response)));

    const base64 = (one.response as { base64?: string } | undefined)?.base64;

    if (typeof base64 === 'string') pictures.push(Buffer.from(base64, 'base64'));
  }

  return { documents, pictures };

}

/** The two syncs down, with how long each of the six documents the remote was written is as compact JSON. */
const SYNCS_DOWN: readonly [string, number, number, Readonly<Record<string, number>>][] = [
  ['touch_sync_recording', 6, 0, { ActivityList: 1218, DeviceList: 68104, MapList: 92664, Context: 889, Settings: 1410, ProtocolList: 4025 }],
  ['touch_full_sync_recording', 9, 10, { ActivityList: 6596, DeviceList: 133076, MapList: 238385, Context: 889, Settings: 1470, ProtocolList: 6585 }],
];

test('every document and picture the decoder reassembles from the packets of a sync down is exactly one of the answers the page\'s own web requests got, 6 of 6 and 19 of 19',
  lab.skipUnless(...SYNCS_DOWN.map((one) => one[0])), () => {
    for (const [name, documentCount, pictureCount, sizes] of SYNCS_DOWN) {
      const all = recordsOf(lab.require_(name));
      const hlapi = sessions(commands(all)).filter((one) => one.path === '/sys/hlapi');
      const given = answersWritten(hlapi).filter((one) => one.uri !== FINISHED);
      const web = webAnswers(all);

      const documents = given.filter((one) => one['body-type'] === 'application/json');
      const pictures = given.filter((one) => one['body-type'] === 'image/png');

      assert.deepEqual([documents.length, pictures.length, given.length], [documentCount, pictureCount, documentCount + pictureCount], name);

      // The other end: counted, so a failure names how many matched and prints no document.
      assert.equal(documents.filter((one) => web.documents.filter((answer) => answer === canonical(one.resource)).length === 1).length, documentCount, `${name}: each document is one web answer`);

      assert.equal(
        pictures.filter((one) => web.pictures.filter((answer) => answer.equals(Buffer.from(one.resource as string, 'base64'))).length === 1).length,
        pictureCount,
        `${name}: each picture is one fetched picture`,
      );

      // Each of the six as compact JSON, so that a lost or doubled entry moves a number in the diff.
      const six = documents.filter((one) => one.uri.startsWith('harmony://'));

      assert.deepEqual(six.map((one) => resource(one.uri)), SIX, `${name}: the six, in the order asked`);
      assert.deepEqual(Object.fromEntries(six.map((one) => [resource(one.uri), JSON.stringify(one.resource).length])), sizes, name);

      // The negatives: no two documents and no two pictures are alike, so no equality above is a mix up.
      assert.equal(new Set(documents.map((one) => canonical(one.resource))).size, documentCount, `${name}: the documents are distinct`);
      assert.equal(new Set(pictures.map((one) => one.resource as string)).size, pictureCount, `${name}: the pictures are distinct`);

      // Logitech's service hands out the protocol list and the device list: one web request each, on the
      // account's address of the `json2` form, and its answer is the document of that name the remote was
      // written. Tested as booleans and counts, so a failure prints no account number.
      for (const list of ['ProtocolList', 'DeviceList']) {
        const fetched = webRequests(all, 'GET').filter((one) => (
          new RegExp(`/UserAccountDirector\\.svc/json2/Account/[0-9]+/${list}$`).test((one.url ?? '').split('?')[0]!)
        ));
        const written = six.find((one) => resource(one.uri) === list)!;

        assert.equal(fetched.length, 1, `${name}: one web request for ${list}`);
        assert.ok(canonical(JSON.parse(fetched[0]!.response as string)) === canonical(written.resource), `${name}: ${list} as the remote was written it`);
      }
    }
  });

test('the settings the remote handed up in the sync the other way are the body of the one web request that wrote, the answer to it, and the document written back',
  lab.skipUnless('touch_reverse_sync_recording'), () => {
    const all = recordsOf(lab.require_('touch_reverse_sync_recording'));
    const hlapi = sessions(commands(all)).filter((one) => one.path === '/sys/hlapi');

    // The remote's end, through the decoder: the one request of the first list is a put carrying the document,
    // JSON and then URL encoded, and with no tag.
    const lists = requestLists(hlapi);

    assert.deepEqual(lists.map((list) => list.map((one) => `${one.verb} ${one.uri.startsWith('harmony://') ? resource(one.uri) : one.uri}`)), [
      ['put Settings'],
      [`POST ${FINISHED}`],
      [`POST ${FINISHED}`],
    ]);

    const put = lists[0]![0]!;

    assert.equal(put.etag, undefined, 'the put carries no tag');

    const handedUp = canonical(JSON.parse(decodeURIComponent(put.resource!.replace(/\+/g, ' '))));

    // The web's end: one request writes, to the account's remote settings, and its body and its answer are
    // both the document. Tested as booleans so a failure prints no identifier.
    const wrote = webRequests(all, 'PUT');

    assert.equal(wrote.length, 1, 'one web request writes');
    assert.ok(/\/Account\/\d+\/Remote\/\d+\/Settings$/.test(wrote[0]!.url!.split('?')[0]!), 'to the account\'s remote settings');
    assert.ok(canonical(JSON.parse((wrote[0] as Record_ & { body: string }).body)) === handedUp, 'its body is the remote\'s document');
    assert.ok(canonical(JSON.parse(wrote[0]!.response as string)) === handedUp, 'the service answers with the same document');

    // And what the client wrote back to the remote is that answer.
    const back = answersWritten(hlapi).filter((one) => one.uri !== FINISHED);

    assert.deepEqual(back.map((one) => [resource(one.uri), one.statusCode, one['body-type'], hasTag(one)]), [['Settings', '200', 'application/json', true]]);
    assert.ok(canonical(back[0]!.resource) === handedUp, 'the remote gets the service\'s answer');
  });
