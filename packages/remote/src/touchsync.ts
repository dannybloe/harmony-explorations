/**
 * The answerer: a program of ours that drives a Harmony Touch's sync down end to end in place of Logitech's
 * client and service.
 *
 * **What a sync is, in one paragraph.** A Touch does not take a compiled file. It asks for its own documents
 * one at a time through one file on the cable, `/sys/hlapi`, and whoever is on the other end answers: a
 * request line is written into the file and its answer read back, `touchsession.ts`. The remote's own changes
 * are handed up first, then a sync is started, and from then on the host reads the remote's list of what it
 * wants, answers every entry, and reads again, until the remote queues `proxy://Finished` or `proxy://Abort`.
 * What the remote checks of an answer, and what it does not, is
 * `reference/architectures/harmony-touch/answering-a-sync.md`, and every rule below cites the section of it
 * that it implements.
 *
 * **Why this lives in `packages/remote` and not in `packages/usb`.** The answerer has to refuse a set the
 * codec's reader and check reject before anything of it is written, and the reader and the check are the
 * codec's, `packages/config/src/families/harmony-touch/`. The codec depended on `packages/usb` when this was written, so
 * `packages/usb` could not import the codec (the codec's own source no longer does, its
 * tests and scripts still do, and nothing has been moved because of it), and an answerer there could only take the check as an argument: a gate a caller hands in
 * is a gate a caller can hand in empty, the lesson `CLAUDE.md` records for the configuration version check,
 * "a rail that asks a caller a question is a rail the caller answers". Here the answerer calls
 * `refusalsBeforeASync` itself. `packages/remote` already depends on both and already holds the other write
 * of a configuration to a remote, `bin/write-config.ts`, so it is where the line between library and
 * protocol falls for this too. The protocol stays in `packages/usb`: the session, the rail and the transport's
 * guard, which this file reaches only through `TouchRequestSession.request`.
 *
 * **What it does, in order**, each step a line of the form `SYNC_LINES` lists:
 *
 * 1. **The gate**, before anything is opened or sent: a set is read by the codec's reader and passes its
 *    check with no finding that is `refused`, every answer has the envelope `setRefusals` asks for, and all
 *    six configuration documents are present, `refusalsBeforeASync`. A set that fails is refused here, with
 *    nothing sent, so no recovery is needed.
 * 2. **The power source**, read before the session was opened and handed in, refused unless it is `usb`, with
 *    nothing that acts sent, so no recovery is needed either; the header's paragraph on USB power says why.
 * 3. **The provisioning read**, `PROVISIONING`, refused unless the remote is provisioned in mode 0 or 1, the
 *    two modes a Touch syncs through a computer in, `api/setup.md` "`setup.account?provision`". A read: nothing
 *    is changed by it.
 * 4. **The remote's own changes handed up**, `HAND_OVER`, and every list that asks answered: a `put` is kept in
 *    the lab folder **before** its answer is written, then answered 200 with the same document and a tag of
 *    ours, as Logitech's client wrote the service's echo back; the hand over ends at `proxy://Finished`. From
 *    this request on the remote has been acted on, so every refusal after it names the recovery and what an
 *    abort would cost. **With a set, a document handed up that the set also holds stops the run** once the
 *    hand over has ended, before the sync request: the set's copy would overwrite the change made on the
 *    remote. The change is by then kept in the lab and committed on the remote, and no
 *    sync is marked running. A favourites document is handed up to another address than the one a sync asks
 *    for it at, so it clashes by its kind, `favouritesClash`.
 * 5. **The sync started**, `SYNC`, and every list answered from the set until `proxy://Finished` or
 *    `proxy://Abort`, answered as Logitech's client answers both, a status of 200 and nothing else. **Its progress
 *    is counted in what the remote asks for**, `TouchSyncOptions.onProgress`: each list says what the remote wants,
 *    so the total is every document and picture asked for so far and grows as a later list asks for more; nothing
 *    states the whole sync's count before the remote asks.
 *
 * **How an entry is answered**, `answerOf`:
 *
 * * **a document** with 200, its tag and the object itself, never a string of JSON; **304 when the remote
 *   sent a tag equal to the set's**, echoing it, and never to a request that carried no tag, "The entity tag
 *   an answerer sends"
 * * **a picture the set lacks** with 304 against the tag the remote sent, since a tagged picture is one it
 *   holds, and with 404 when it sent none, which the remote logs and never aborts on; this answered every
 *   picture a set lacks 404 until the first set of the remote's own documents, which holds no pictures and whose
 *   run should change nothing a unit has not already committed but the six documents. **A favourites document the set lacks**
 *   with 304, below; any other document the set lacks is a refusal of ours
 * * **in `unchanged` mode**, every document and picture with 304 against the tag the remote sent. **A document
 *   it sent no tag for is refused**: a request without a tag means either that the remote holds no file for
 *   it, when a 304 copies nothing and the document is missing from the new set, or that a change made on the
 *   remote's own screens erased the tag of a file it keeps, and this answerer cannot tell the two apart, "The
 *   entity tag an answerer sends". **A picture it sent
 *   no tag for is answered 404**, which the remote logs and never aborts on, and the screens copy every stored
 *   picture into the gathered set before asking, so a picture it holds stays
 * * **a favourites document, in either mode, with 304 whether or not the remote sent a tag**, unless a set
 *   holds one, when it is answered 200 with it. On a Touch synced through a computer every favourites request
 *   comes untagged, because the remote's screens look the document up in the set being gathered, where it is
 *   not yet: `tests/harmony_touch/test_harmony_touch_favourites_untagged.py`, found when the first sync this project answered on the bench unit stopped there. A 304
 *   makes the remote copy its own committed document and its own stored tag into the new set, so it keeps
 *   exactly what it holds, and **writes no document**; one it does not hold stays missing, which costs no more
 *   than a 404 would. The answer still has to carry a tag, since an answer to a favourites request without
 *   one aborts the sync, so it echoes the remote's or carries `keptCopyTag`, which the remote does not store.
 *
 * **A write of answers is announced with the whole line's length**, which is the session's default,
 * `TouchAnnouncement` in `touchsession.ts`: the remote's listener counts the line from the request's name on,
 * so that is the number it reaches exactly on the last chunk. Logitech's client announces the `responses`
 * argument alone and can be acted on one chunk early; `syncTouch` takes a session its caller opened, and
 * `answerTouchSync` opens it with the default.
 *
 * **`unchanged` is not write free**, and its first line says so: every document the remote hands up is
 * written back to it with a tag of ours, and the hand over then commits it, so the change made on the remote
 * is taken off the queue that would carry it to Logitech's account and never reaches it. A later return to
 * Logitech's service then meets a tag it never issued, which is not checked,
 * `reference/architectures/harmony-touch/answering-a-sync.md` "The entity tag an answerer sends".
 *
 * **A write of answers counts as taken only when its reply names the request**, `mime` equal to
 * `WRITE_ANSWERS`, as every reply to a write of answers in the three recorded syncs does. The remote's listener
 * answers a chunk of a write it is still gathering with a reply of status 200 and no `mime`, the same reply
 * it gives an announcement, so a status of 200 alone would take a write the remote never acted on: the next
 * read would clear the gathered text and hand the same list out again under a new session id, for ever, and
 * the bound on empty lists would never apply. **And one address handed out more often than `maxHandOuts`
 * times in a run is refused** as the second line of that defence, since a run that works hands an address out
 * at most twice, once in the hand over and once in the sync, `proxy://Finished` and Settings among them, and
 * the limit of three leaves one more as a margin.
 *
 * **A refusal mid sync stops and says so**, rather than sending anything else: the request rail carries no
 * abort for a session driving a sync, on purpose, `TOUCH_RECOVERY_DOOR` in `rails.ts`, so a person runs the
 * recovery after reading why. **Every refusal after the remote was acted on reports two recovery lines**:
 * `RECOVERY`, the order of steps, which starts with the read `getconfighash`, since 200 there means no sync is
 * marked running and nothing needs doing; and what an abort would cost at the point the run stopped, which
 * inside the hand over is the handed up document's tag: an abort then empties the remote's outgoing queue, so
 * the change stays on the remote with no tag and is never handed up again, and a later `unchanged` run refuses
 * at it. A sync stopped before its commit leaves the committed set untouched,
 * `reference/architectures/harmony-touch/firmware.md` "A sync that stops halfway". The order is the preflight's,
 * the lab's `work/touch-firmware/notes/6.7-preflight.md`, section 5.
 *
 * **The remote's screens take part only while it is powered over USB**, from the source its software calls `usb`:
 * on any other the screens ignore the hand over's and the sync's broadcasts, never send the commit, and an answerer
 * reads empty lists until its bound, `answering-a-sync.md` "How a sync aborts, and how an answerer learns of it". No
 * request on the session's channel names the source, but the remote's factory test name `/tde/powerstate` does, and
 * opening it for reading is a plain read, `readTouchPowerSource` in `@freeharmony-sdk/usb`. So `answerTouchSync` reads it
 * through the read only route before the session is opened, and `syncTouch` refuses before anything acts unless it
 * is exactly `usb`, `touchPowerRefusal`, saying what the remote reported and what a person does about it.
 *
 * **Everything goes to the lab folder the caller names**: every request line and every answer, one file
 * each, a log of the lines above, and what the remote handed up, under `handed-up/`, written before the
 * answer that takes it. The folder has to be new or empty, so a run never writes over another's.
 *
 * **`answerTouchSync` is the whole run an application calls**, on `@freeharmony-sdk/remote/write`:
 * the two flags and the recovery flag checked before anything is opened, `assertTouchSyncAllowed`, the Touch
 * opened by the caller's `open`, its power source read, the session with its unit check, `syncTouch`, and the
 * transport closed. It was
 * once the script's `--commit`; `bin/touch-sync.ts` keeps its command line, the lab and the printing.
 *
 * **`unchanged` drove three of the first four syncs on the bench unit**, and a set the other, the
 * remote's own six documents delivered with 200 under tags of ours and committed,
 * `packages/remote/test/touch/touch-answer-rule-runs.test.ts`.
 */
import { createHash, randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { harmonyTouch } from '@freeharmony-sdk/config/build';
import { readTouchPowerSource, TOUCH_POWER_SOURCES, type TouchPowerSource, type Transport } from '@freeharmony-sdk/usb';
import {
  RailError,
  TOUCH_READ_REQUESTS,
  TOUCH_RECOVERY_DOOR,
  TOUCH_REQUEST_DOOR,
  TOUCH_SYNC_REQUESTS,
  WRITES_ENABLED,
} from '@freeharmony-sdk/usb/rails';
import { openTouchRequestSession, type TouchRequestSession } from '@freeharmony-sdk/usb/touchsession';

import type { AdoptedDocument, AdoptedPicture } from './adoption.ts';

// ---------------------------------------------------------------------------------------------------
// The requests, by the rail's own lists
// ---------------------------------------------------------------------------------------------------

/** The provisioning read, the rail's first read. */
export const PROVISIONING = TOUCH_READ_REQUESTS[0] as string;
/** Hand the remote's own changes up. */
export const HAND_OVER = TOUCH_SYNC_REQUESTS[0] as string;
/** Start the sync from the account. */
export const SYNC = TOUCH_SYNC_REQUESTS[1] as string;
/** Read the next request list. */
export const READ_LIST = TOUCH_SYNC_REQUESTS[2] as string;
/** Write the answers. */
export const WRITE_ANSWERS = TOUCH_SYNC_REQUESTS[3] as string;

/**
 * Said at the end of a refusal for a remote changed since its adoption record. Such a run committed what the remote
 * held under a tag of ours, so the record no longer matches it and every later sync through the same record would
 * stop the same way: the choice is the application's, a new backup,
 * which for a Touch is a new adoption, or the same sync asked to write it all the same.
 */
const ADOPT_AGAIN = 'the record no longer describes this remote: a backup first, by adopting it again, or the same sync '
  + 'asked to write it all the same';

/** The two endings the remote queues, each answered as Logitech's client answers them. */
export const FINISHED = 'proxy://Finished';
export const ABORT = 'proxy://Abort';

/**
 * The order a person follows after any stop once a Harmony Touch has been acted on: a read of the remote first, since
 * its answer says whether anything is left to clear, and then one recovery step at a time, each answer read before the
 * next. The abort's cost at the point a
 * run stopped is a line of its own, `TouchSyncOutcome.abortCost`.
 *
 * @privateRemarks
 * The preflight's section 5; a run of `touch-recover.ts` per step, as `recovering-a-remote` sets out.
 */
export const RECOVERY = 'first read getconfighash, node packages/usb/bin/touch-request.ts --request confighash --commit: '
  + '200 needs nothing; 202 needs node packages/usb/bin/touch-recover.ts --step abort, that read again, then --step reboot; '
  + 'no answer at all, stop and ask';

/** How often one address may be handed out in one run before the run refuses, the header's second defence. */
export const MAX_HAND_OUTS = 3;

/** The two modes a Touch syncs through a computer in, `api/setup.md` "`setup.account?provision`". */
const SYNCING_MODES: readonly number[] = [0, 1];

// ---------------------------------------------------------------------------------------------------
// The power source, and the remote not found
// ---------------------------------------------------------------------------------------------------

/** The one power source a Touch's screens take part in a sync on, one of `TOUCH_POWER_SOURCES`. */
export const SYNC_POWER_SOURCE = 'usb';

/**
 * The source as a line says it: one of the five the driver names as it is, and any other text quoted and cut short,
 * since it came off the remote and could be anything.
 */
export function describePowerSource(source: TouchPowerSource): string {
  if ((TOUCH_POWER_SOURCES as readonly string[]).includes(source)) return source;
  if (source === '') return 'nothing, an empty answer';
  return `an unexpected text, ${JSON.stringify(source.length > 40 ? `${source.slice(0, 40)}...` : source)}`;
}

/**
 * Why a sync is refused on this power source, or undefined on `usb`: what the remote reported and what a person does,
 * in words they can act on. `syncTouch` refuses with it before anything acts, and `syncDocument` asks it in a dry
 * run, so a dry run says up front whether a commit would go through.
 */
export function touchPowerRefusal(source: TouchPowerSource): string | undefined {
  if (source === SYNC_POWER_SOURCE) return undefined;
  return `the remote reports its power source as ${describePowerSource(source)}, and a Harmony Touch takes part in a sync `
    + 'only on USB power from a computer\'s port, the source its software calls usb, when it shows its USB screen: '
    + 'connect it to a USB port of the computer on which it shows that screen, and sync again';
}

/**
 * What a person reads when no Harmony Touch is found on the bus: the plain fact, and the one check a person can make,
 * since a cable that carries power alone charges the remote while the computer never sees it. `bin/touch-sync.ts`
 * refuses with it; `syncDocument` is handed a remote already found and has no such refusal of its own.
 */
export const TOUCH_NOT_FOUND = 'no Harmony Touch is attached. A cable that carries power and no data charges the remote '
  + 'without the computer seeing it, so check that the cable carries data.';

// ---------------------------------------------------------------------------------------------------
// The set
// ---------------------------------------------------------------------------------------------------

/** The two kinds of body an answer carries, `answering-a-sync.md` "A document has to arrive as the object itself". */
export type BodyType = 'application/json' | 'image/png';

/**
 * One answer of a set: the address it answers, its body's type, its tag if the set states one, and the body,
 * a parsed JSON object for a document and base64 text for a picture. **The shape of the answers Logitech's
 * client wrote**, so a set can be taken from a recording as it stands.
 *
 * `uri` is matched by the key `keyOf` gives it: one of the six configuration documents by its name, so a set
 * answers the remote whatever account number its addresses carry, and anything else by the whole address.
 */
export interface SetAnswer {
  readonly uri: string;
  readonly 'body-type': BodyType;
  readonly etag?: string;
  readonly resource: unknown;
}

/** The documents a Harmony Touch is answered with in one sync, each at the address it asks for. */
export interface TouchSet {
  readonly answers: readonly SetAnswer[];
}

/** A set as the answerer uses it: each answer under its key, every one with a tag. */
export interface PreparedSet {
  readonly entries: ReadonlyMap<string, SetAnswer & { readonly etag: string }>;
  /** How many tags the set stated and how many are ours. */
  readonly tags: { readonly stated: number; readonly ours: number };
}

/** What a Touch's sync answers with: nothing new, so the remote keeps what it holds, or a set of documents. */
export type TouchSyncMode =
  | { readonly kind: 'unchanged' }
  | { readonly kind: 'set'; readonly set: TouchSet };

/** The key an answer or a request is matched by: a document's key in the codec's rule, else the address. */
export function keyOf(uri: string): string {
  return harmonyTouch.documentKeyOf(uri) ?? uri;
}

/**
 * **A tag of ours**: a digest of the body as it would be sent, so "not changed" is a comparison of two tags
 * rather than a record kept somewhere, `answering-a-sync.md` "The entity tag an answerer sends". Shaped as a
 * version 8 identifier, RFC 9562's form for an identifier made by a rule of one's own, so it has the shape
 * of Logitech's tags and still says whose it is. Theirs are five groups of hex digits of 33 to 36 characters,
 * the groups' leading zeros dropped, and none of the 25 in the two recorded syncs down is a version 4
 * identifier, `touch-own-set.test.ts`. A Touch has stored and sent back tags of all
 * three lengths, so it holds a tag as text of any of them.
 */
export function ourTag(answer: Pick<SetAnswer, 'body-type' | 'resource'>): string {
  return version8(`${answer['body-type']}\n${bodyText(answer)}`);
}

/**
 * **A tag of ours for a set's answer**: `ourTag`'s digest with the set's name in front.
 * `ourTag` alone gives a document the tag the hand over already wrote for it when the remote handed that same
 * document up, so a set built from it would be answered 304 and deliver nothing; with the name, a set built
 * from documents the remote holds still states tags the remote does not hold, and each is a 200. The same name
 * and body give the same tag every time, so a set's tags can be recomputed from the set, and a different name
 * gives different tags for the same documents. `bin/touch-own-set.ts` uses it, with the set folder's name.
 */
export function setTag(answer: Pick<SetAnswer, 'body-type' | 'resource'>, name: string): string {
  return version8(`set ${name}\n${answer['body-type']}\n${bodyText(answer)}`);
}

/** A body as it is written into the answer: a document as its JSON, a picture as its base64 text. */
function bodyText(answer: Pick<SetAnswer, 'body-type' | 'resource'>): string {
  return answer['body-type'] === 'application/json' ? JSON.stringify(answer.resource) : String(answer.resource);
}

/**
 * **The tag a 304 to a favourites request carries when the remote sent none.** The remote insists on a tag on
 * every answer to a favourites request and aborts the sync without one, and on a 304 it copies its committed
 * document with the tag stored beside it, so this one is never stored: it only has to be there. A digest of
 * the address, in `ourTag`'s shape, so a run is the same every time and the tag still says whose it is.
 */
export function keptCopyTag(uri: string): string {
  return version8(`kept copy\n${uri}`);
}

/** A digest shaped as a version 8 identifier, RFC 9562's form for one made by a rule of one's own. */
function version8(text: string): string {
  const hex = createHash('sha256').update(text).digest('hex').slice(0, 32).split('');
  hex[12] = '8';
  hex[16] = ((Number.parseInt(hex[16] as string, 16) & 0x3) | 0x8).toString(16);
  const h = hex.join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

const PNG = [0x89, 0x50, 0x4e, 0x47];
const isObject = (x: unknown): boolean => typeof x === 'object' && x !== null && !Array.isArray(x);

/**
 * What is wrong with a set's answers as answers, before any document is read, each a sentence naming the
 * answer by its place in the set and never quoting it, or none. The envelope the remote checks,
 * `answering-a-sync.md` "What the remote checks of an answer", made stricter where `touch-recorded-syncs.test.ts`'s
 * envelope is: a document is a JSON object, a picture is a PNG in base64, a stated tag is not empty, and no
 * two answers share a key. **And a picture is one the codec lets through**, `pictureRefusals` in
 * `packages/config/src/families/harmony-touch/favourites.ts`, since a set can carry a picture of ours: a channel logo, decoding, in the form every logo the remote was seen to draw has, and inside the box its
 * address asks for.
 */
export function setRefusals(set: TouchSet): string[] {
  const out: string[] = [];
  if (!Array.isArray(set.answers)) return ['the set holds no list of answers'];
  const seen = new Set<string>();
  set.answers.forEach((a, at) => {
    const where = `answer ${at}`;
    if (!isObject(a) || typeof a.uri !== 'string' || a.uri.length === 0) {
      out.push(`${where} names no address`);
      return;
    }
    const key = keyOf(a.uri);
    if (seen.has(key)) out.push(`${where} answers an address an earlier answer already answers`);
    seen.add(key);
    if (a.etag !== undefined && (typeof a.etag !== 'string' || a.etag.length === 0)) out.push(`${where} states a tag that is empty or not text`);
    if (a['body-type'] === 'application/json') {
      if (!isObject(a.resource)) out.push(`${where} is a document that is not a JSON object, which the remote stores as something it cannot read`);
    } else if (a['body-type'] === 'image/png') {
      const bytes = typeof a.resource === 'string' ? Buffer.from(a.resource, 'base64') : Buffer.alloc(0);
      if (!PNG.every((b, i) => bytes[i] === b)) out.push(`${where} is a picture that is not a PNG in base64`);
      // What the codec asks of a picture before the remote is handed it: a channel logo's
      // address, a file that decodes, the form the remote was seen to draw, and the box the address asks for.
      else for (const r of harmonyTouch.pictureRefusals(a.uri, bytes)) out.push(`${where}: ${r}`);
    } else {
      out.push(`${where} has a body type other than application/json or image/png`);
    }
  });
  return out;
}

/**
 * The gate: the set's envelope, `setRefusals`, then its documents through the codec's
 * reader and check, `refusalsBeforeASync`, which wants all six configuration documents, every list the
 * engine's reader walks, and no finding the check calls `refused`. Either a prepared set or the refusals,
 * each a sentence a person can act on.
 */
export function prepareSet(set: TouchSet): { readonly set: PreparedSet } | { readonly refusals: readonly string[] } {
  const envelope = setRefusals(set);
  if (envelope.length > 0) return { refusals: envelope };
  const documents = harmonyTouch.documentsOfAnswers(set.answers.filter((a) => a['body-type'] === 'application/json'));
  const findings = harmonyTouch.refusalsBeforeASync(documents);
  if (findings.length > 0) {
    // A favourites document's finding names it by its whole address, which carries the account's identifiers, so a
    // refusal names its kind instead: the refusal is printed and kept in the lab's gate file.
    return { refusals: findings.map((f) => `${f.document.includes('://') ? describe(f.document) : f.document}${f.path === '' ? '' : `.${f.path}`}: ${f.message} (${f.rule})`) };
  }
  const entries = new Map<string, SetAnswer & { etag: string }>();
  let stated = 0;
  for (const a of set.answers) {
    if (a.etag !== undefined) stated += 1;
    entries.set(keyOf(a.uri), { ...a, etag: a.etag ?? ourTag(a) });
  }
  return { set: { entries, tags: { stated, ours: set.answers.length - stated } } };
}

/** What a build of a Harmony Touch's document gives, `buildFromRecipe`'s `documents` result: the documents and our pictures. */
export interface BuiltTouchDocuments {
  readonly documents: harmonyTouch.SyncDocuments;
  readonly pictures: readonly harmonyTouch.OwnPicture[];
}

/**
 * **The set a build is delivered as**: the six configuration documents, each at the address `addresses` names for it,
 * in the order the remote asks for them; a favourites document the build holds at its own address, which is its key,
 * `documentKeyOf`; and each picture of ours at the address the build gives it; every answer under `ourTag`, a digest
 * of its body, so the same build gives the same tags whoever makes the set, and a remote that already holds a document
 * is answered 304 for it. Then the gate, `prepareSet`, so a set this gives is one the answerer takes.
 *
 * **Why the addresses are an argument and not part of the build.** They name the account and the remote by number,
 * `harmony://` and the numbers the remote asks by; the documents carry none of them, so the codec's build neither needs
 * nor holds them, and a set is matched by the document's name in them, `keyOf`. They are the account's, read off a set
 * the remote held and kept with the remote's other records, never in a document or in this repository.
 *
 * **One derivation.** The set built from nothing on the bench, `withNothing` in `experiments/touchnothingset.ts`, is
 * this function given what that experiment builds, so the bench's set and the one an application syncs are made by the
 * same code. Refuses, each a sentence naming a document or the gate's finding and never quoting a value: an address
 * missing for one of the six or naming another document, a document of the build that is neither one of the six nor a
 * favourites document, a favourites document at an address the build's own documents never make the remote ask for,
 * `favouritesAddressFindings`, and whatever the gate refuses.
 */
export function touchSetOf(
  built: BuiltTouchDocuments,
  addresses: Readonly<Record<string, string>>,
): { readonly set: TouchSet } | { readonly refusals: readonly string[] } {
  const six: readonly string[] = harmonyTouch.CONFIGURATION_DOCUMENTS;
  const answers: SetAnswer[] = [];
  for (const d of six) {
    // Own keys only: a record of addresses read from a file is plain JSON, and a name like `constructor` must not
    // find an inherited member.
    const uri = Object.hasOwn(addresses, d) ? addresses[d] : undefined;
    if (typeof uri !== 'string' || keyOf(uri) !== d) return { refusals: [`the account names no address of ${d}`] };
    const body = { 'body-type': 'application/json' as const, resource: built.documents[d] };
    answers.push({ uri, ...body, etag: ourTag(body) });
  }
  for (const key of Object.keys(built.documents)) {
    if (six.includes(key)) continue;
    // A favourites document is kept under its whole address, so the key is the address the remote asks it at; any
    // other key is a document no sync asks for at an address known here, and is refused rather than dropped.
    if (!key.startsWith('content://')) return { refusals: ['the build holds a document that is neither one of the six nor a favourites document, which no sync asks for at an address known here'] };
    const body = { 'body-type': 'application/json' as const, resource: built.documents[key] };
    answers.push({ uri: key, ...body, etag: ourTag(body) });
  }
  // A favourites document the build holds at an address its own documents never make the remote ask for is never
  // delivered, and the sync would go through without the favourites it carries; the finding names its kind alone.
  const unasked = harmonyTouch.favouritesAddressFindings(built.documents);
  if (unasked.length > 0) return { refusals: unasked.map((f) => `${f.document}: ${f.message}`) };
  for (const picture of built.pictures) {
    const body = { 'body-type': 'image/png' as const, resource: Buffer.from(picture.png).toString('base64') };
    answers.push({ uri: picture.uri, ...body, etag: ourTag(body) });
  }
  const set: TouchSet = { answers };
  const gate = prepareSet(set);
  if ('refusals' in gate) return { refusals: gate.refusals };
  return { set };
}

/**
 * **A set with the favourites documents an adoption read back put into it**, so a sync delivers them with 200 in place
 * of the 304 that keeps the remote's own: the restore a caller asks for, `AdoptedDocumentKeeper.restoreFavourites`,
 * never a default. Each favourites document is answered at the address the remote asked for it at when it was adopted,
 * under `ourTag`, a digest of its body; the remote asks for a favourites document with no tag in every sync, so each is
 * a 200 whatever it holds.
 *
 * **Why a restore is wanted at all.** A sync whose set has no favourites activity makes the remote ask for none, and
 * by the reading its commit then keeps none, `favourites-and-settings.md` "Which favourites documents are asked for";
 * a later set with the activity back makes it ask again, and a 304 then copies nothing. The record's copies are what
 * gives them back.
 *
 * Refused, each a sentence naming a kind of document and never its address, which carries the account's numbers:
 * no favourites to put back, a favourites document the record holds no body of, one the set already answers, one at
 * an address the set's own documents never make the remote ask for, `favouritesAddressFindings`, which would never be
 * delivered, and whatever the gate refuses, `prepareSet`.
 */
export function touchSetWithFavourites(
  set: TouchSet,
  favourites: readonly AdoptedDocument[] | undefined,
): { readonly set: TouchSet } | { readonly refusals: readonly string[] } {

  if (favourites === undefined) {
    return { refusals: ['the adoption record holds no favourites documents, so there are none to put back: adopt the remote again, which reads them back'] };
  }

  if (favourites.length === 0) {
    return { refusals: ['the remote asked for no favourites document when it was adopted, so the record holds none to put back'] };
  }

  const answered = new Set(set.answers.map((a) => keyOf(a.uri)));
  const refusals: string[] = [];
  const added: SetAnswer[] = [];

  for (const one of favourites) {

    if (one.resource === undefined) {
      refusals.push(`the adoption record holds no body of ${describe(one.uri)}, whose read back did not finish, so it cannot be put back`);
      continue;
    }

    if (answered.has(keyOf(one.uri))) {
      refusals.push(`the set already answers ${describe(one.uri)}, so the record's copy of it is not put in beside it`);
      continue;
    }

    const body = { 'body-type': 'application/json' as const, resource: one.resource };

    added.push({ uri: one.uri, ...body, etag: ourTag(body) });

  }

  if (refusals.length > 0) return { refusals };

  const answers = [...set.answers, ...added];

  // A favourites document the set's own documents never make the remote ask for is never delivered, and the sync
  // goes through without it, so the restore would do nothing and say nothing: the codec leaves this to a set's builder.
  const documents = harmonyTouch.documentsOfAnswers(answers.filter((a) => a['body-type'] === 'application/json'));
  const unasked = harmonyTouch.favouritesAddressFindings(documents);

  if (unasked.length > 0) {
    return {
      refusals: unasked.map((f) => `the record's ${f.document} sits at an address the set's own documents never make `
        + 'the remote ask for, so it would never be delivered'),
    };
  }

  const restored: TouchSet = { answers };
  const gate = prepareSet(restored);

  if ('refusals' in gate) return { refusals: gate.refusals };

  return { set: restored };

}

/**
 * **The favourites documents a request list asks for**, by address, in the order it asks and each once: the entries
 * of verb `get` at a favourites address. A sync that changes nothing answers each 304, so the remote keeps its own
 * copy, and these addresses are what an adoption reads back afterwards, since the remote asks for a favourites
 * document untagged and no host knows another name for it.
 */
export function favouritesAskedIn(requests: readonly RemoteRequest[]): string[] {

  const out: string[] = [];

  for (const r of requests) {
    if (r.verb.toLowerCase() === 'get' && isFavourites(r.uri) && !out.includes(r.uri)) out.push(r.uri);
  }

  return out;

}

/**
 * **The pictures a request list asks for**, by address and the tag each was asked with, in the order it asks and each
 * address once, the first asking kept: the entries of verb `get` at a picture's address, the user image store's or
 * the channel logos'. A sync asks for them in a list after the six documents. No route hands a picture's bytes back,
 * so an adoption keeps this list in its record in their place, `AdoptionRecord.pictures`.
 */
export function picturesAskedIn(requests: readonly RemoteRequest[]): AdoptedPicture[] {

  const out: AdoptedPicture[] = [];

  for (const r of requests) {

    if (r.verb.toLowerCase() !== 'get' || !isPicture(r.uri) || out.some((p) => p.uri === r.uri)) continue;

    // A tag is one the remote sent, so an empty one is none, as `answerOf` reads it.
    const tag = typeof r.etag === 'string' && r.etag.length > 0 ? r.etag : undefined;

    out.push({ uri: r.uri, ...(tag === undefined ? {} : { etag: tag }) });
  }

  return out;

}

// ---------------------------------------------------------------------------------------------------
// Answering one request
// ---------------------------------------------------------------------------------------------------

/** One entry of a request list, as `proxy.request` hands it over, `api/proxy.md`. */
export interface RemoteRequest {
  readonly verb: string;
  readonly uri: string;
  readonly etag?: string;
  /** For a `put`, the stored document, JSON and then URL encoded. */
  readonly resource?: string;
}

/** One answer as it is written, in the key order Logitech's client writes it. */
export interface WrittenAnswer {
  readonly statusCode: string;
  readonly uri: string;
  readonly 'body-type'?: BodyType;
  readonly etag?: string;
  readonly resource?: unknown;
}

/** A picture's address: Logitech's user image store, or the logical scheme for channel logos. */
const isPicture = (uri: string): boolean => uri.startsWith('content-image://') || uri.startsWith('https://');

/** A favourites document: the user's own, a device's, or a provider's line up, `favourites-and-settings.md`. */
const isFavourites = (uri: string): boolean =>
  [harmonyTouch.CONTENT_USER, harmonyTouch.CONTENT_DEVICE, harmonyTouch.CONTENT_SERVICE].some((p) => uri.startsWith(p));

/**
 * Whether a favourites document the remote handed up is one a set would overwrite. The
 * remote hands its user's favourites up to `content://1.0/user/` and the user's id, and a device's to
 * `content://1.0/device/` and the device document's id, the screens' `getRequest`, where a sync asks for the same
 * documents at `content://1.0/user;` and `content://1.0/device;` and a profile address: so the two keys never
 * match, and a set holding the user's favourites would revert a change of favourites made on the remote without
 * the rule above seeing it. A set holding any favourites document of the kind handed up clashes with it.
 */
function favouritesClash(key: string, set: PreparedSet): boolean {
  const kinds: readonly (readonly [string, string])[] = [['content://1.0/user/', harmonyTouch.CONTENT_USER], ['content://1.0/device/', harmonyTouch.CONTENT_DEVICE]];
  return kinds.some(([up, down]) => key.startsWith(up) && [...set.entries.keys()].some((k) => k.startsWith(down)));
}

/**
 * The answer that keeps a favourites document as the remote holds it: 304, with the tag the remote sent or,
 * when it sent none, `keptCopyTag`. The header says why every favourites request of such a sync is untagged
 * and what the remote does with this answer.
 */
const keepTheRemotesCopy = (uri: string, tag: string | undefined): WrittenAnswer =>
  ({ statusCode: '304', uri, etag: tag ?? keptCopyTag(uri) });

/**
 * The answer to one request of a sync down, or the reason to refuse it. An ending, `proxy://Finished` or
 * `proxy://Abort`, is answered 200 with nothing else, which is what Logitech's client writes for both.
 */
export function answerOf(
  request: RemoteRequest,
  mode: { readonly kind: 'unchanged' } | { readonly kind: 'set'; readonly set: PreparedSet },
): WrittenAnswer | { readonly refuse: string } {
  if (request.verb.toUpperCase() === 'POST' && (request.uri === FINISHED || request.uri === ABORT)) {
    return { uri: request.uri, statusCode: '200' } as WrittenAnswer;
  }
  if (request.verb.toLowerCase() !== 'get') {
    return { refuse: `the remote asked for a ${request.verb} of ${describe(request.uri)} during the sync, which no rule here answers` };
  }
  const tag = typeof request.etag === 'string' && request.etag.length > 0 ? request.etag : undefined;
  if (mode.kind === 'unchanged') {
    // A favourites document is asked for untagged in every sync through a computer, and a 304 makes the remote
    // keep its own copy, so it is answered 304 either way, the header.
    if (isFavourites(request.uri)) return keepTheRemotesCopy(request.uri, tag);
    // The 304 rule: only against a tag the remote sent. A request with none is a file the remote does not hold,
    // or one whose tag a change on its own screens erased, and nothing here tells the two apart, the header.
    // A picture's failure aborts nothing and the held ones were copied into the gathered set before the
    // asking, so an untagged picture is answered 404.
    if (tag === undefined && isPicture(request.uri)) return { statusCode: '404', uri: request.uri };
    if (tag === undefined) return { refuse: `the remote sent no tag for ${describe(request.uri)}, so it cannot be answered 304` };
    return { statusCode: '304', uri: request.uri, etag: tag };
  }
  const entry = mode.set.entries.get(keyOf(request.uri));
  if (entry === undefined) {
    // A picture's failure is logged and never aborts, and a favourites document the set lacks is the remote's
    // own to keep; any other document a sync asks for and the set lacks would abort the whole sync, so it is
    // ours to refuse. A picture the remote asks for with a tag is one it holds, and is answered 304 against
    // that tag as `unchanged` answers it, which is the answer a unit has committed, in the second sync this project answered on the bench Touch; one
    // without a tag is answered 404.
    if (isPicture(request.uri) && tag !== undefined) return { statusCode: '304', uri: request.uri, etag: tag };
    if (isPicture(request.uri)) return { statusCode: '404', uri: request.uri };
    if (isFavourites(request.uri)) return keepTheRemotesCopy(request.uri, tag);
    return { refuse: `the set holds no answer for ${describe(request.uri)}` };
  }
  if (tag !== undefined && tag === entry.etag) return { statusCode: '304', uri: request.uri, etag: tag };
  return { statusCode: '200', uri: request.uri, 'body-type': entry['body-type'], etag: entry.etag, resource: entry.resource };
}

/**
 * The line one write of answers goes out as: the request's name, the session id the list being answered was read
 * with, and the answers as `{ responses: [...] }` in JSON, URL encoded, each answer in the key order it was made in.
 * Logitech's client writes a list's answers in one request of this form, `api/proxy.md`, and so does `syncTouch`.
 *
 * A function of its own, out of `syncTouch`'s write of answers, so that a test holds a kept run's write against
 * the line this code builds of the answers the rule gives, byte for byte, rather than against its length: a change
 * to the encoding, to the order of the arguments or to the answers' key order then fails on every run a unit took.
 */
export function answersLine(sessionId: string, answers: readonly WrittenAnswer[]): string {

  const responses = encodeURIComponent(JSON.stringify({ responses: answers }));

  return `${WRITE_ANSWERS}&sessionId=${sessionId}&responses=${responses}`;

}

/** What kind of address this is, for a sentence: a configuration document by name, else the scheme. */
function describe(uri: string): string {
  const key = harmonyTouch.documentKeyOf(uri);
  if (key !== undefined && uri.startsWith('harmony://')) return key;
  if (uri.startsWith(harmonyTouch.CONTENT_USER)) return 'the user\'s favourites';
  if (uri.startsWith(harmonyTouch.CONTENT_DEVICE)) return 'a device\'s favourites';
  if (uri.startsWith(harmonyTouch.CONTENT_SERVICE)) return 'a provider\'s line up';
  if (isPicture(uri)) return 'a picture';
  if (uri === FINISHED || uri === ABORT) return uri;
  return `an address of scheme ${uri.split(':')[0] ?? '?'}`;
}

// ---------------------------------------------------------------------------------------------------
// The run
// ---------------------------------------------------------------------------------------------------

/**
 * How often a sync request answered 202 is sent again before the run refuses: MyHarmony's remote communicator waits
 * 15 seconds and resends, four times at most, `reference/logitech/myharmony-failures.md`.
 */
export const SYNC_BUSY_RETRIES = 4;

/**
 * The lines a run reports, one per step, for a status band to read. Every line `syncTouch` reports matches
 * one.
 *
 * @privateRemarks
 * Which `touch-sync.test.ts` holds; the script's header lists the same forms.
 */
export const SYNC_LINES: readonly RegExp[] = [
  /^sync: gate passed, \d+ answers, \d+ tags stated and \d+ ours$/,
  /^sync: unchanged, every document the remote hands up is written back to it with a tag of ours and committed, so that change never reaches Logitech's account; every document asked for is then answered 304 against its own tag, and every favourites document 304 so the remote keeps its own copy$/,
  /^sync: power source, .+$/,
  /^sync: provisioned, mode \d+$/,
  /^sync: handing over the remote's changes$/,
  /^sync: hand over, request list \d+, \d+ answered$/,
  /^sync: hand over, request list \d+, empty$/,
  /^sync: kept .+ in the lab$/,
  /^sync: the sync request answered 202, asking again in \d+ s, retry \d+ of \d+$/,
  /^sync: started$/,
  /^sync: request list \d+, \d+ answered$/,
  /^sync: request list \d+, empty$/,
  /^sync: finished$/,
  /^sync: aborted$/,
  /^sync: refused, .+$/,
  /^sync: recovery, .+$/,
];

export interface TouchSyncOptions {
  /** A session opened on the Touch, `openTouchRequestSession`; its rail and its unit check are its own. */
  readonly session: TouchRequestSession;
  readonly mode: TouchSyncMode;
  /**
   * The text `/tde/powerstate` gave, read through the read only route before the session was opened,
   * `readTouchPowerSource`; `answerTouchSync` reads it itself. The run refuses before anything acts unless it is `usb`.
   */
  readonly powerSource: TouchPowerSource;
  /** The folder every request, answer and handed up document is kept in; new or empty. */
  readonly folder: string;
  /** Each line of `SYNC_LINES` as it happens. */
  readonly report?: (line: string) => void;
  /**
   * How far the sync down is, after the remote has said what it wants: `total` every document and picture its lists
   * asked for so far, the two endings not counted, and `done` those whose answers were written, told as a list's
   * answers begin to be written and again once the remote took them. The hand over reports none, since what the
   * remote hands up is its own and nothing states how much.
   */
  readonly onProgress?: (progress: { readonly done: number; readonly total: number }) => void;
  /** How long to wait after an empty request list before reading again, in milliseconds; 1000 when absent. */
  readonly pollMs?: number;
  /**
   * How long to wait before sending the sync request again after it answered 202, in milliseconds; 15000 when
   * absent, MyHarmony's wait, four times at most.
   */
  readonly busyWaitMs?: number;
  /** How many empty request lists in a row end the run as a refusal; 300 when absent. */
  readonly maxEmptyLists?: number;
  /** How often one address may be handed out in the run before it refuses; `MAX_HAND_OUTS` when absent. */
  readonly maxHandOuts?: number;
  /**
   * **What the remote is expected to hold**, for a sync through a user's adoption record: each
   * configuration document by its key, with the tag the record says the remote holds it under, or undefined where the
   * record saw it asked for with none. Absent, nothing is compared.
   *
   * Given, the run compares twice, and where either finds the remote changed it delivers nothing and ends `notHeld`:
   *
   * * **what the remote hands up**: a document handed up in the hand over is a change made on its own screens since
   *   the record, so the run stops after the hand over, the change committed under a tag of ours as in any sync and no
   *   sync started, as a clash with the set stops;
   * * **the tags it reports**: each list of the sync down is compared before any of it is answered, every document of
   *   the record against the tag its request carries. A difference before anything was delivered answers the rest of
   *   the sync as `unchanged` answers it, every document 304 against its own tag, so the sync is committed with what
   *   the remote held and nothing of the set; one after an answer of 200 was written is a refusal mid sync, which
   *   cannot be undone, and the reference's order makes it the unexpected case: the six documents come first.
   */
  readonly holding?: ReadonlyMap<string, string | undefined>;
  /**
   * **A change handed up that the set also holds is answered by the set**, where the caller was asked to write a
   * remote that differs from its record all the same: the change made on the remote's own screens is committed as it
   * is in the hand over, then replaced by the set's copy in the sync, which is what the application chose. Absent, such a clash stops the run after the hand over, so a set built from the
   * remote's documents before that change never reverts it unasked.
   */
  readonly overwriteHandedUp?: boolean;
}

/** How a Touch's sync ended, why where it was refused, and what was sent. */
export interface TouchSyncOutcome {
  readonly ending: 'finished' | 'aborted' | 'refused';
  /** Why, for a refusal. */
  readonly reason?: string;
  /** Whether anything that acts on the remote had been sent when the run ended. */
  readonly acted: boolean;
  /**
   * Where the run stood when it ended: before the hand over, in it, or past it, the sync request and the sync itself.
   * **Data a caller acts on**, where `recovery` and `abortCost` are the sentences a person at the remote reads: what an
   * abort would cost follows from it, and `syncDocument` names the state a refusal after the remote was acted on left
   * it in by it. Absent on an outcome made before it was reported.
   */
  readonly stage?: 'before' | 'hand over' | 'sync';
  /** The order of recovery steps, `RECOVERY`, for a refusal after the remote was acted on. */
  readonly recovery?: string;
  /** What an abort would cost at the point the run stopped, for the same refusals. */
  readonly abortCost?: string;
  /** How many request lists were read in the sync down, and how many answers written in it. */
  readonly lists: number;
  readonly answered: number;
  /** The keys of what the remote handed up, each kept in the run's folder before its answer. */
  readonly handedUp: readonly string[];
  /**
   * Every configuration document the sync down asked for, as the remote holds it once the run finished, by key:
   * `AdoptedDocument`. On an ending of `finished` only.
   */
  readonly held?: readonly AdoptedDocument[];
  /**
   * Every favourites document the sync down asked for, by address, in the order asked and each once,
   * `favouritesAskedIn`; on an ending of `finished` only, and empty where the remote asked for none, which a set with
   * no favourites activity makes it do.
   */
  readonly favouritesAsked?: readonly string[];
  /**
   * Every picture the sync down asked for, by address and the tag it asked with, in the order asked and each once,
   * `picturesAskedIn`; on an ending of `finished` only, and empty where the remote asked for none.
   */
  readonly picturesAsked?: readonly AdoptedPicture[];
  /**
   * **Every configuration document as the remote held it when the sync down began**, by key, on an ending of
   * `finished` only: its address and the tag its first request carried, with the body where the remote handed it up in
   * this run's hand over, the one body the run reads. What a sync asked to force a remote that differs from its record
   * takes as the record's backup, `SyncRequest.force`.
   */
  readonly found?: readonly AdoptedDocument[];
  /**
   * Set where `TouchSyncOptions.holding` found the remote changed: the run delivered nothing and the remote holds what
   * it held, its own changes committed under a tag of ours. The ending is `refused`, `reason` saying what differed,
   * and no recovery is owed, since no sync is left running.
   */
  readonly notHeld?: boolean;
}

/** A refusal of ours, carried to the one place that turns it into an outcome. */
class Refusal extends Error {}

/**
 * The words in front of a refusal's reason when an error of the cable or the remote, rather than a refusal of ours,
 * ended the run. Exported so that a caller which says in its own words that the run stopped can leave these out
 * rather than say it twice, `syncDocument`.
 */
export const RUN_STOPPED = 'the run stopped on an error: ';

/** An answer's status, `errorCode` in the long form's object and `code` otherwise, as text. */
export function statusOf(text: string): string | undefined {
  const body = bodyOf(text);
  const code = body?.['errorCode'] ?? body?.['code'];
  return code === undefined || code === null ? undefined : String(code);
}

/** The JSON of an answer after its `Response,`, or undefined when it is not one. */
function bodyOf(text: string): Record<string, unknown> | undefined {
  if (!text.startsWith('Response,')) return undefined;
  try {
    const parsed = JSON.parse(text.slice('Response,'.length)) as unknown;
    return isObject(parsed) ? parsed as Record<string, unknown> : undefined;
  } catch {
    return undefined;
  }
}

/** An answer's `result`, which the remote sends as an object or as text holding one. */
export function resultOf(text: string): Record<string, unknown> | undefined {
  const result = bodyOf(text)?.['result'];
  if (typeof result === 'string') {
    try {
      const parsed = JSON.parse(result) as unknown;
      return isObject(parsed) ? parsed as Record<string, unknown> : undefined;
    } catch {
      return undefined;
    }
  }
  return isObject(result) ? result as Record<string, unknown> : undefined;
}

/**
 * Why a run cannot be kept in `folder`, or undefined: it has to be new or empty, so a run never writes over another's.
 * `syncTouch` throws with these words before anything is sent, and `syncDocument` asks first, so a person is told by a
 * refusal rather than a throw. **The folder is not named in them**: it is the caller's, which knows where it put it,
 * and an application's user is told what is wrong rather than shown a path.
 */
export function touchFolderRefusal(folder: string): string | undefined {
  return existsSync(folder) && readdirSync(folder).length > 0
    ? 'the folder the run is to be kept in already holds files, and a run never writes over another\'s' : undefined;
}

/** A name for a file of the folder: a number in order and what it is, with nothing of an address in it. */
const fileName = (n: number, what: string): string => `${String(n).padStart(3, '0')}-${what}`;

/**
 * What an abort would cost where a run stands, the second recovery line of a refusal after the remote was acted on:
 * `stage` is where the run stood, before the hand over, in it, or in the sync after it, and `handedUp` the keys of what
 * the remote handed up so far. Inside the hand over it is the handed up document's tag, whether or not its answer was
 * written: before it, the abort empties the outgoing queue the change waits in; after it, the change is already off
 * that queue, and the screens never sent the commit that would have kept our tag. Once the hand over ended, it was
 * committed before `proxy://Finished` was queued, so an abort in the sync costs no tag.
 *
 * **A function of its own rather than a closure of `syncTouch`** so that the pretend remote of `sync.ts`, which tells
 * a refusal after the remote was acted on as this answerer tells it, words it with the same sentences rather than a
 * copy of them.
 */
export function abortCost(stage: 'before' | 'hand over' | 'sync', handedUp: readonly string[]): string {
  const names = handedUp.map((k) => (k.includes(':') ? 'a favourites document' : k)).join(' and ');
  if (stage === 'hand over') {
    if (handedUp.length === 0) {
      return 'abort cost, if a change was waiting on the remote an abort now empties the queue it waits in, and '
        + 'that document keeps no tag; ask before aborting';
    }
    return `abort cost, ${names}: the change made to it on the remote stays there with no tag and is never handed up `
      + 'again, so a later --unchanged run refuses at it; ask before aborting';
  }
  if (handedUp.length > 0) {
    return `abort cost, none to a tag: the hand over committed ${names} under a tag of ours, and an abort now leaves `
      + 'the committed set as it is';
  }
  return 'abort cost, none to a tag: an abort now leaves the committed set as it is';
}

/**
 * Drive one sync down, from the gate to `proxy://Finished` or `proxy://Abort`, as the header lists. Never
 * throws for a refusal or for the remote failing to answer: every ending is an outcome, a refusal after the
 * remote was acted on naming `RECOVERY`. It throws only when the folder cannot be used, before anything is
 * sent.
 */
export async function syncTouch(options: TouchSyncOptions): Promise<TouchSyncOutcome> {
  const { session, folder } = options;
  const pollMs = options.pollMs ?? 1000;
  const busyWaitMs = options.busyWaitMs ?? 15_000;
  const maxEmpty = options.maxEmptyLists ?? 300;
  const maxHandOuts = options.maxHandOuts ?? MAX_HAND_OUTS;

  const taken = touchFolderRefusal(folder);
  if (taken !== undefined) throw new Error(taken);
  mkdirSync(join(folder, 'handed-up'), { recursive: true });
  const report = (line: string): void => {
    appendFileSync(join(folder, 'log.txt'), `${line}\n`);
    options.report?.(line);
  };

  let exchange = 0;
  let acted = false;
  let lists = 0;
  let answered = 0;
  /** What the sync down's lists asked for so far and how much of it was written, `TouchSyncOptions.onProgress`. */
  let asked = 0;
  let written = 0;
  const progress = (at: { readonly done: number; readonly total: number }): void => {
    try {
      options.onProgress?.(at);
    } catch {
      // A caller's screen is never what stops a sync, nor what leaves a remote with a sync marked running.
    }
  };
  const handedUp: string[] = [];
  /** The configuration documents as the remote will hold them, by key, `AdoptedDocument`. */
  const held = new Map<string, AdoptedDocument>();
  /** The favourites documents the sync down asked for, by address, each once, `favouritesAskedIn`. */
  const favouritesAsked: string[] = [];
  /** The pictures the sync down asked for, by address and tag, each once, `picturesAskedIn`. */
  const picturesAsked: AdoptedPicture[] = [];
  /** Each configuration document as the sync down first asked for it, `TouchSyncOutcome.found`. */
  const found = new Map<string, AdoptedDocument>();
  /** Why the remote is not what `holding` expects, once a comparison found it; and whether a 200 was written. */
  let notHeld: string | undefined;
  let delivered = false;
  /** Where the run is, for what an abort would cost when it stops: before the hand over, in it, or after it. */
  let stage: 'before' | 'hand over' | 'sync' = 'before';
  /** How often each address was handed out in this run, the second defence against a list repeated for ever. */
  const handOuts = new Map<string, number>();

  /** One request through the session, its line and its answer kept in the folder before anything else. */
  const ask = async (line: string, what: string): Promise<string> => {
    exchange += 1;
    writeFileSync(join(folder, fileName(exchange, `${what}-request.txt`)), line);
    const answer = await session.request(line);
    writeFileSync(join(folder, fileName(exchange, `${what}-answer.txt`)), answer.text);
    if (answer.announcement !== undefined) {
      writeFileSync(join(folder, fileName(exchange, `${what}-announcement-answer.txt`)), answer.announcement);
      if (statusOf(answer.announcement) !== '200') {
        throw new Refusal(`the remote answered the announcement of a write with status ${statusOf(answer.announcement) ?? 'none'}`);
      }
    }
    return answer.text;
  };

  /** Read one request list, with a session id of its own as Logitech's client uses, `api/proxy.md`. */
  const readList = async (): Promise<{ sessionId: string; requests: RemoteRequest[] }> => {
    const sessionId = randomUUID();
    const text = await ask(`${READ_LIST}&sessionId=${sessionId}`, 'request-list');
    const status = statusOf(text);
    if (status !== '200') throw new Refusal(`the remote answered a request list with status ${status ?? 'none'}`);
    const requests = resultOf(text)?.['requests'];
    if (!Array.isArray(requests) || !requests.every((r) => isObject(r) && typeof r.verb === 'string' && typeof r.uri === 'string')) {
      throw new Refusal('the remote answered a request list in a shape this answerer does not read');
    }
    return { sessionId, requests: requests as RemoteRequest[] };
  };

  /** Write one list's answers in one request, as Logitech's client does. */
  const writeAnswers = async (sessionId: string, answers: readonly WrittenAnswer[]): Promise<void> => {
    const text = await ask(answersLine(sessionId, answers), 'answers');
    const status = statusOf(text);
    // 200 whatever each answer's handling did; 598 for text that is not JSON and 500 when a handling raised,
    // `api/proxy.md` "`proxy.response`", either of which leaves this list's entries outstanding.
    if (status !== '200') throw new Refusal(`the remote answered a write of answers with status ${status ?? 'none'}`);
    // And a 200 is an answer only when it names the request, the header's first defence: the listener's reply
    // to a chunk it is still gathering is a 200 with no `mime`, and the write was then never acted on.
    if (bodyOf(text)?.['mime'] !== WRITE_ANSWERS) {
      throw new Refusal('the remote answered a write of answers with a reply that does not name the write, the reply '
        + 'it gives a write it is still gathering, so the answers were not taken');
    }
  };

  /**
   * Read lists until an ending, answering each with `answer`, in one phase. Returns the ending met. An empty
   * list is read again after `pollMs`, since one comes between the core documents and the favourites and
   * says nothing, `answering-a-sync.md` "How a sync aborts".
   */
  const phase = async (
    name: 'hand over' | 'sync',
    answer: (r: RemoteRequest) => Promise<WrittenAnswer | { refuse: string }>,
    beforeList?: (requests: readonly RemoteRequest[]) => void,
  ): Promise<'finished' | 'aborted'> => {
    let empty = 0;
    let n = 0;
    for (;;) {
      const { sessionId, requests } = await readList();
      n += 1;
      if (name === 'sync') lists += 1;
      const prefix = name === 'sync' ? 'sync: request list' : 'sync: hand over, request list';
      if (requests.length === 0) {
        report(`${prefix} ${n}, empty`);
        empty += 1;
        if (empty >= maxEmpty) throw new Refusal(`${empty} empty request lists in a row, and neither ending arrived`);
        if (pollMs > 0) await new Promise((resolve) => setTimeout(resolve, pollMs));
        continue;
      }
      empty = 0;
      // Count each address once per list it is handed out in, before anything of the list is answered.
      for (const uri of new Set(requests.map((r) => r.uri))) {
        const times = (handOuts.get(uri) ?? 0) + 1;
        handOuts.set(uri, times);
        if (times > maxHandOuts) {
          throw new Refusal(`the remote handed out ${describe(uri)} ${times} times in this run, more than the limit of `
            + `${maxHandOuts}, so its answers are not being taken`);
        }
      }
      // Asked of the whole list before any of it is answered, which is where a sync through a record compares.
      beforeList?.(requests);
      // What the remote said it wants, the endings left out, since answering one is the sync's end and not a document
      // or a picture delivered.
      const wanted = name === 'sync' ? requests.filter((r) => r.uri !== FINISHED && r.uri !== ABORT).length : 0;
      const answers: WrittenAnswer[] = [];
      for (const r of requests) {
        const a = await answer(r);
        // A refusal writes none of this list's answers: the remote then holds the list outstanding, which is
        // what the recovery step clears.
        if ('refuse' in a) throw new Refusal(a.refuse);
        answers.push(a);
      }
      // Counted into the total once every answer of the list is in hand, as its write begins, and as done once the
      // remote has taken the write; a list refused while it is answered is no part of either.
      if (wanted > 0) {
        asked += wanted;
        progress({ done: written, total: asked });
      }
      await writeAnswers(sessionId, answers);
      if (name === 'sync') answered += answers.length;
      if (wanted > 0) {
        written = asked;
        progress({ done: written, total: asked });
      }
      report(`${prefix} ${n}, ${answers.length} answered`);
      if (requests.some((r) => r.uri === ABORT)) return 'aborted';
      if (requests.some((r) => r.uri === FINISHED)) return 'finished';
    }
  };

  /** What an abort would cost where the run stands, `abortCost`, which says why. */
  const costOfAnAbort = (): string => abortCost(stage, handedUp);

  const end = (outcome: Omit<TouchSyncOutcome, 'acted' | 'stage' | 'lists' | 'answered' | 'handedUp'>): TouchSyncOutcome => {
    const finished = outcome.ending === 'finished'
      ? {
        held: [...held.values()],
        favouritesAsked: [...favouritesAsked],
        picturesAsked: [...picturesAsked],
        found: [...found.values()],
      }
      : {};
    const whole = { ...outcome, acted, stage, lists, answered, handedUp, ...finished };
    if (outcome.ending === 'refused') {
      report(`sync: refused, ${outcome.reason ?? 'no reason given'}`);
      if (whole.recovery !== undefined) report(`sync: recovery, ${whole.recovery}`);
      if (whole.abortCost !== undefined) report(`sync: recovery, ${whole.abortCost}`);
    } else {
      report(`sync: ${outcome.ending}`);
    }
    writeFileSync(join(folder, 'outcome.json'), `${JSON.stringify(whole, null, 2)}\n`);
    return whole;
  };

  /**
   * A `put` of the remote's own: the document kept in the lab, raw and parsed, **before** its answer exists,
   * then answered 200 with the same document and a tag of ours, as Logitech's client wrote back the service's
   * echo of it. A document whose list the engine's reader walks is checked for that list first, and for every
   * type name the reader searches in it, `missing type`, so a reply of ours never hands
   * the remote a document it would raise on, even its own.
   */
  function keepAndEcho(r: RemoteRequest): WrittenAnswer | { refuse: string } {
    const key = keyOf(r.uri);
    const raw = r.resource as string;
    const n = handedUp.length + 1;
    const label = r.uri.startsWith('harmony://') ? key : describe(r.uri).replace(/[^A-Za-z0-9]+/g, '-');
    writeFileSync(join(folder, 'handed-up', fileName(n, `${label}.txt`)), raw);
    let document: unknown;
    try {
      document = JSON.parse(decodeURIComponent(raw.replace(/\+/g, ' ')));
    } catch {
      return { refuse: `the remote handed up ${describe(r.uri)} in a form this answerer cannot decode; it is kept in the run's folder as it came` };
    }
    writeFileSync(join(folder, 'handed-up', fileName(n, `${label}.json`)), `${JSON.stringify(document, null, 2)}\n`);
    handedUp.push(key);
    report(`sync: kept ${describe(r.uri)} in the lab`);
    if (!isObject(document)) return { refuse: `the remote handed up ${describe(r.uri)} as something other than a JSON object` };
    if (r.uri.startsWith('harmony://')) {
      // Every place the engine's load raises on, read off this one document, `readerRaises`: a list, a type
      // name, or any other field the load computes with, keys by or lowers.
      let lists: number;
      try {
        lists = harmonyTouch.readerRaises({ [key]: document } as harmonyTouch.SyncDocuments).length;
      } catch {
        lists = 1;
      }
      if (lists > 0) return { refuse: `the remote handed up ${describe(r.uri)} without a list or a type name its own reader needs, or with a field it raises on, so it is not echoed` };
    }
    const answer = { 'body-type': 'application/json' as const, resource: document };
    const etag = ourTag(answer);
    if (r.uri.startsWith('harmony://')) held.set(key, { key, uri: r.uri, etag, resource: document });
    return { statusCode: '200', uri: r.uri, ...answer, etag };
  }

  /**
   * One list of the sync down compared with `holding` before any of it is answered: the first difference sets
   * `notHeld`, or is a refusal once a 200 was written, the option says why.
   */
  function compareWithTheRecord(requests: readonly RemoteRequest[]): void {
    const holding = options.holding;
    if (holding === undefined || notHeld !== undefined) return;
    for (const r of requests) {
      const key = keyOf(r.uri);
      if (!r.uri.startsWith('harmony://') || !holding.has(key)) continue;
      const tag = typeof r.etag === 'string' && r.etag.length > 0 ? r.etag : undefined;
      if (tag === holding.get(key)) continue;
      const why = `the remote holds ${describe(r.uri)} under ${tag === undefined ? 'no tag' : 'another tag'} than the `
        + 'adoption record says, so it was changed since';
      if (delivered) throw new Refusal(`${why}, and an answer of 200 had already been written in this sync`);
      notHeld = why;
      return;
    }
  }

  /**
   * Each configuration document a list of the sync down asks for the first time, as the remote holds it then: the tag
   * its request carries, and the body where the hand over handed it up under that same tag, which `held` holds by now.
   */
  function foundIn(requests: readonly RemoteRequest[]): void {
    for (const r of requests) {
      const key = keyOf(r.uri);
      if (!r.uri.startsWith('harmony://') || r.verb.toLowerCase() !== 'get' || found.has(key)) continue;
      const etag = typeof r.etag === 'string' && r.etag.length > 0 ? r.etag : undefined;
      const handed = held.get(key);
      const body = handed !== undefined && handed.etag === etag ? handed.resource : undefined;
      found.set(key, {
        key,
        uri: r.uri,
        ...(etag === undefined ? {} : { etag }),
        ...(body === undefined ? {} : { resource: body }),
      });
    }
  }

  /** A configuration document's answer in the sync down, kept as the remote will hold it, `held`. */
  function heldAfter(r: RemoteRequest, a: WrittenAnswer): void {
    if (!r.uri.startsWith('harmony://') || r.verb.toLowerCase() !== 'get') return;
    const key = keyOf(r.uri);
    if (a.statusCode === '200') {
      delivered = true;
      held.set(key, { key, uri: r.uri, ...(a.etag === undefined ? {} : { etag: a.etag }), resource: a.resource });
    } else if (a.statusCode === '304') {
      const before = held.get(key);
      held.set(key, {
        key,
        uri: r.uri,
        ...(a.etag === undefined ? {} : { etag: a.etag }),
        ...(before?.resource === undefined ? {} : { resource: before.resource }),
      });
    }
  }

  // 1. The gate, before anything is sent.
  let prepared: PreparedSet | undefined;
  if (options.mode.kind === 'set') {
    const gate = prepareSet(options.mode.set);
    if ('refusals' in gate) {
      writeFileSync(join(folder, 'gate.txt'), `${gate.refusals.join('\n')}\n`);
      return end({ ending: 'refused', reason: `the gate found ${gate.refusals.length} reasons the set cannot be written, each kept in the run's folder` });
    }
    prepared = gate.set;
    report(`sync: gate passed, ${prepared.entries.size} answers, ${prepared.tags.stated} tags stated and ${prepared.tags.ours} ours`);
  } else {
    report('sync: unchanged, every document the remote hands up is written back to it with a tag of ours and committed, '
      + 'so that change never reaches Logitech\'s account; every document asked for is then answered 304 against its own tag, '
      + 'and every favourites document 304 so the remote keeps its own copy');
  }
  const mode = prepared === undefined ? { kind: 'unchanged' as const } : { kind: 'set' as const, set: prepared };

  // 2. The power source, read before the session opened: on any but `usb` the screens never commit, so the run is
  // refused here, before the provisioning read and so before anything that acts, the header.
  report(`sync: power source, ${describePowerSource(options.powerSource)}`);
  const unpowered = touchPowerRefusal(options.powerSource);
  if (unpowered !== undefined) return end({ ending: 'refused', reason: unpowered });

  try {
    // 3. The provisioning read.
    const provisioning = await ask(PROVISIONING, 'provisioning');
    if (statusOf(provisioning) !== '200') throw new Refusal(`the provisioning read answered status ${statusOf(provisioning) ?? 'none'}`);
    const info = resultOf(provisioning);
    const modeNumber = Number(info?.['mode']);
    if (info === undefined || info['accountId'] === undefined || info['activeRemoteId'] === undefined || info['mode'] === undefined) {
      throw new Refusal('the remote is not provisioned: its provisioning states no account, remote number and mode, and a sync needs all three');
    }
    if (!SYNCING_MODES.includes(modeNumber)) {
      throw new Refusal(`the remote is provisioned in mode ${String(info['mode'])}, and a Touch syncs through a computer in mode 0 or 1 only`);
    }
    report(`sync: provisioned, mode ${modeNumber}`);

    // 4. The remote's own changes, handed up and kept before anything else.
    acted = true;
    stage = 'hand over';
    report('sync: handing over the remote\'s changes');
    const handOver = await ask(HAND_OVER, 'hand-over');
    if (statusOf(handOver) !== '200') throw new Refusal(`the hand over answered status ${statusOf(handOver) ?? 'none'}`);
    const handed = await phase('hand over', async (r) => {
      if (r.verb.toUpperCase() === 'POST' && (r.uri === FINISHED || r.uri === ABORT)) return answerOf(r, mode);
      if (r.verb.toLowerCase() !== 'put' || typeof r.resource !== 'string') {
        return { refuse: `the remote asked for a ${r.verb} of ${describe(r.uri)} while handing its changes up, which no rule here answers` };
      }
      return keepAndEcho(r);
    });
    if (handed === 'aborted') return end({ ending: 'aborted' });

    // The hand over ended at `proxy://Finished`, so it has committed: an abort from here on costs no tag.
    stage = 'sync';
    // Through an adoption record: anything handed up is a change made on the remote since the record, so stop here,
    // before the sync request, with nothing delivered and no sync left running, `TouchSyncOptions.holding`.
    if (options.holding !== undefined && handedUp.length > 0) {
      return end({
        ending: 'refused',
        reason: `the remote handed up ${handedUp.map((k) => (k.includes(':') ? 'a favourites document' : k)).join(' and ')}`
          + ', a change made on it since the adoption record, so it no longer holds what the record says; the change is '
          + `committed on the remote as it is and nothing was delivered; ${ADOPT_AGAIN}`,
        notHeld: true,
      });
    }
    // A change the remote handed up to a document the set also holds would be overwritten by the set's copy
    // at the commit, the change made on the remote reverted, the trap for a set built from the remote's own
    // documents before that change. So stop here, before the sync request: the change is kept in the lab and committed on the
    // remote under a tag of ours, no sync is marked running, and the set is rebuilt from what was handed up.
    if (prepared !== undefined && options.overwriteHandedUp !== true) {
      const clashing = handedUp.filter((k) => prepared.entries.has(k) || favouritesClash(k, prepared));
      if (clashing.length > 0) {
        throw new Refusal(`the remote handed up ${clashing.map((k) => (k.includes(':') ? 'a favourites document' : k)).join(' and ')}, `
          + 'which the set also holds, so answering the set would revert the change made on the remote; the change is kept '
          + 'in the run\'s folder and committed on the remote, so rebuild the set from it');
      }
    }

    // 5. The sync.
    // A 202 is waited out as MyHarmony waits it out: the same request again after 15 seconds, four times at most,
    // and the last answer taken as it came. By the firmware reading a 202 lasts until an abort or a restart, so the
    // wait clears it only where something else ends the sync meanwhile; it is the client's exchange, copied.
    let started = await ask(SYNC, 'sync');

    for (let retry = 1; statusOf(started) === '202' && retry <= SYNC_BUSY_RETRIES; retry += 1) {
      report(`sync: the sync request answered 202, asking again in ${Math.round(busyWaitMs / 1000)} s, retry ${retry} of ${SYNC_BUSY_RETRIES}`);
      if (busyWaitMs > 0) await new Promise((resolve) => setTimeout(resolve, busyWaitMs));
      started = await ask(SYNC, 'sync');
    }

    const status = statusOf(started);
    if (status === '202') {
      throw new Refusal(`the remote answered the sync request 202, a sync is already marked running, on all ${SYNC_BUSY_RETRIES + 1} tries`);
    }
    if (status !== '200') throw new Refusal(`the sync request answered status ${status ?? 'none'}`);
    report('sync: started');
    // Through a record, each list compared before it is answered; once the remote is found changed, the rest of the
    // sync is answered as `unchanged` answers it, so it commits what the remote held and nothing of the set.
    // Each list is also read for the favourites documents it asks for, which an adoption reads back afterwards, and
    // for the pictures, which an adoption lists in their place, since no route hands one back.
    const ending = await phase('sync', async (r) => {
      const a = answerOf(r, notHeld === undefined ? mode : { kind: 'unchanged' });
      if (!('refuse' in a)) heldAfter(r, a);
      return a;
    }, (requests) => {
      for (const uri of favouritesAskedIn(requests)) if (!favouritesAsked.includes(uri)) favouritesAsked.push(uri);
      for (const p of picturesAskedIn(requests)) if (!picturesAsked.some((q) => q.uri === p.uri)) picturesAsked.push(p);
      foundIn(requests);
      compareWithTheRecord(requests);
    });
    if (notHeld !== undefined) {
      return end({ ending: 'refused', reason: `${notHeld}; nothing was delivered; ${ADOPT_AGAIN}`, notHeld: true });
    }
    return end({ ending });
  } catch (error: unknown) {
    const reason = error instanceof Refusal ? error.message
      : `${RUN_STOPPED}${error instanceof Error ? error.message : String(error)}`;
    return end(acted ? { ending: 'refused', reason, recovery: RECOVERY, abortCost: costOfAnAbort() } : { ending: 'refused', reason });
  }
}

// ---------------------------------------------------------------------------------------------------
// The whole run, from the flags to the closed transport
// ---------------------------------------------------------------------------------------------------

/**
 * Throws unless a sync may be driven: `HARMONY_ENABLE_WRITES=1` and `HARMONY_TOUCH_REQUESTS=1` set, and
 * `HARMONY_TOUCH_RECOVERY` not.
 *
 * @privateRemarks
 * **Why the recovery flag refuses**: a session driving a sync has no reason to hold the recovery door,
 * `TOUCH_RECOVERY_DOOR` in `rails.ts`, and the recovery steps are a person's, one per run of
 * `packages/usb/bin/touch-recover.ts`; a sync run with that door open could reach the abort, the delete or the
 * restart through a bug of ours. These two checks were once the script's and live here, where an
 * application meets them too; the request rail under the session still checks the two flags on every line.
 * The words are the script's, which its tests read.
 */
export function assertTouchSyncAllowed(): void {
  if (!WRITES_ENABLED || !TOUCH_REQUEST_DOOR) {
    throw new RailError('--commit needs HARMONY_ENABLE_WRITES=1 and HARMONY_TOUCH_REQUESTS=1');
  }
  if (TOUCH_RECOVERY_DOOR) {
    throw new RailError('--commit refuses with HARMONY_TOUCH_RECOVERY set: a sync has no use for the recovery door, '
      + 'and the recovery steps are run by hand, one per run of touch-recover.ts');
  }
}

/**
 * **The Harmony Touches that may be synced, and no others**, each by the label of its record. `answerTouchSync` refuses
 * any other label before it opens anything, so the list is the library's and not a caller's. A user's own Touch is
 * not on it: it is synced through its adoption record instead, `adoptTouch` and `answerAdoptedTouchSync`.
 *
 * @privateRemarks
 * The one bench unit. The script's label is this one.
 */
export const TOUCH_SYNC_UNITS = ['touch'] as const;

/**
 * Throws unless `label` is one of `TOUCH_SYNC_UNITS`. `answerTouchSync` asks it before it opens anything, and
 * `syncDocument` asks it before it builds, so a dry run is refused for a unit a commit would be refused for; one
 * statement of the check and its words, which `touch-answer.test.ts` reads.
 */
export function assertTouchSyncUnit(label: string): void {
  if (!(TOUCH_SYNC_UNITS as readonly string[]).includes(label)) {
    // Worded for whoever is shown it: the list and why it is short are this file's, not the reader's.
    throw new RailError(`${label} is not a Harmony Touch this library may sync, so nothing was opened and nothing `
      + 'was sent');
  }
}

/** What `answerTouchSync` needs: what `syncTouch` takes but the session and the power source, which it opens and reads itself. */
export interface TouchSyncRun extends Omit<TouchSyncOptions, 'session' | 'powerSource'> {
  /** The label of the unit's record; refused unless it is one of `TOUCH_SYNC_UNITS`. */
  readonly label: string;
  /** That record: the identity the session compares the Touch on the cable with. */
  readonly permittedUnit: Uint8Array;
  /** Open the Touch, `openFileBasedRemote` for the script; called once the flags have passed. */
  open(): Promise<Transport>;
  /** The session's own lines, one per request and the identity read, which do not start with `sync:`. */
  readonly log?: (line: string) => void;
}

/**
 * Answer one sync of a Harmony Touch, from the flags to the closed transport: the library half of
 * `bin/touch-sync.ts`'s `--commit`.
 *
 * In order: `assertTouchSyncAllowed` and the label against `TOUCH_SYNC_UNITS`, before anything is opened; `open`; the
 * power source read through the read only route, `readTouchPowerSource`, which reads the identity file for the
 * build, refuses a build the name is not read in, and opens `/tde/powerstate` for reading
 * and closes it again; a session, which reads the identity file and refuses any unit but `permittedUnit`,
 * `openTouchRequestSession`; `syncTouch`, which runs the gate, refuses a power source but `usb` and answers the sync
 * as this file's header lists; and the transport closed, whatever happened. Resolves with the outcome, as `syncTouch`
 * does, a power source but `usb` among the refusals before anything acts; throws only when the flags or the label
 * refuse, the open, the power read or the session fails, or the folder cannot be used, each before anything that acts
 * on the remote is sent.
 */
export async function answerTouchSync(run: TouchSyncRun): Promise<TouchSyncOutcome> {
  assertTouchSyncAllowed();
  const { label, ...rest } = run;
  assertTouchSyncUnit(label);
  return answerOnTheCable(rest);
}

/**
 * **A sync to a user's own Touch, through its adoption record**: `answerTouchSync` with the record in
 * place of a label of `TOUCH_SYNC_UNITS`. The flags are asked first, as there; the unit the session compares with is
 * the record's, by the serial, `permittedUnit`; and `holding` says what the record says the remote holds, which the
 * run compares, `TouchSyncOptions.holding`, absent where the caller was asked to write a remote that differs all the
 * same. Not on any entry: `syncDocument` calls it with a judged record.
 */
export async function answerAdoptedTouchSync(run: Omit<TouchSyncRun, 'label'>): Promise<TouchSyncOutcome> {
  assertTouchSyncAllowed();
  return answerOnTheCable(run);
}

/** The run from the open to the closed transport, once the flags and the unit's door have passed. */
async function answerOnTheCable(run: Omit<TouchSyncRun, 'label'>): Promise<TouchSyncOutcome> {
  const { open, permittedUnit, log, ...options } = run;
  const transport = await open();
  try {
    // A read, ping, open for reading, read and close, before the session opens `/sys/hlapi` for anything.
    const powerSource = await readTouchPowerSource(transport);
    const session = await openTouchRequestSession(transport, { permittedUnit, ...(log === undefined ? {} : { log }) });
    return await syncTouch({ ...options, session, powerSource });
  } finally {
    await transport.close();
  }
}
