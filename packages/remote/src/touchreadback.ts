/**
 * **Reading one stored document back off a Harmony Touch**, the one route a Touch has for it: a resource put that
 * names the document's address and carries no document, after which the next request list hands that document over
 * as the remote stores it, and an answer for its address clears what the put queued. Decision 51 opens the request
 * for the backup a takeover starts from; the rail is `touchReadBackOfLine` in `@freeharmony-sdk/usb/rails`, and the
 * transport holds the line back until it has judged it whole.
 *
 * **What the put does on a Touch**, read in the production build 4.15.330 and run on a unit for the six configuration
 * documents and the three favourites documents, `reference/architectures/harmony-touch/api/proxy.md` "Can a stored
 * document be read back": it queues a `put` of the
 * address, kept in a file so it survives a restart; writes no document; gives the document's index entry the tag
 * the put carries; reloads that document from the unchanged store when it is one of the configuration's lists; and
 * resets the store's sync state. So the order here is the one that keeps each of those harmless:
 *
 * 1. **Before anything is sent**: the line built and judged by the rail, which refuses an address that is not one of
 *    the remote's own documents in the form it asks for them and a tag that is absent or not a tag; and the power
 *    source, read by the caller through the read only route, refused on anything but `usb` as a sync refuses it.
 * 2. **`getconfighash` must answer 200**, which it does only while no sync and no hand over of changes is running,
 *    since the put would reset either. For the four documents whose tags it reports, the activity, device and
 *    protocol lists and the context, the tag to be sent has to be among them, since the put would otherwise change
 *    the tag the remote holds; and with the record's tags, `held`, the answer has to be exactly the four joined,
 *    which pins each to its document. The map list's, the settings' and a favourites document's are reported by
 *    nothing, so for those the caller's tag is taken as given, which for the two lists is what the last sync asked
 *    with and what the record holds.
 * 3. **The provisioning read** must state mode 0 or 1, the modes whose put is the one read: in mode 3 the put is a
 *    hub's write and in mode 4 it is forwarded to a hub. The account and remote numbers of a configuration
 *    document's address must be the ones the remote states.
 * 4. **The queue must be empty**, read by one request list before the put. A change made on the remote's screens
 *    waits there as a put of its own, which ours would replace, and the engine's queue removes a replaced entry
 *    from its persisted list by the wrong index when anything else is queued before it. Nothing is put otherwise.
 * 5. **The put**, which answers 204.
 * 6. **The next request list**, which must hand over a put for the address with the tag sent.
 * 7. **The document taken from it**: URL decoded, a `+` read as a space as the remote's encoder writes one, and
 *    parsed. A document that does not decode, or decodes to nothing, is reported after the clearing answer, never
 *    instead of it.
 * 8. **The clearing answer**: 200 for the address through the answer write, which runs no handling for a put queued
 *    this way and touches no stored document.
 * 9. **`getconfighash` again**, which must answer 200 with the same tags as before.
 *
 * **After the put, every failure says the put is still queued and how to clear it**, `TouchReadBackStopped`:
 * the clearing answer alone, which `bin/touch-read-back.ts --clear` sends, since an answer finds a queued put by its
 * address whether it was handed over or not. A restart does not clear it: the queued puts are kept in a file.
 *
 * @privateRemarks
 * Decision 51, requirement R6.
 */
import { randomUUID } from 'node:crypto';

import type { TouchPowerSource, Transport } from '@freeharmony-sdk/usb';
import { readTouchPowerSource } from '@freeharmony-sdk/usb';
import { RailError, TOUCH_READ_REQUESTS, touchReadBackLine, touchReadBackOfLine } from '@freeharmony-sdk/usb/rails';
import { openTouchRequestSession, type TouchRequestSession } from '@freeharmony-sdk/usb/touchsession';

import {
  PROVISIONING,
  READ_LIST,
  WRITE_ANSWERS,
  answersLine,
  assertTouchSyncAllowed,
  assertTouchSyncUnit,
  resultOf,
  statusOf,
  touchPowerRefusal,
  type RemoteRequest,
} from './touchsync.ts';

/** `harmony.engine?getconfighash`, the read that says no sync is running and which tags four documents hold. */
export const CONFIG_HASH = TOUCH_READ_REQUESTS[1] as string;

/** The documents whose tags `getconfighash` reports, in its order. */
export const HASHED = ['ActivityList', 'DeviceList', 'ProtocolList', 'Context'];

/** The two modes whose resource put is the one read, `api/proxy.md` "`proxy.resource?put`". */
const READ_BACK_MODES: readonly number[] = [0, 1];

/** A refusal before anything that acts was sent: the remote is as it was. */
export class TouchReadBackRefusal extends Error {}

/**
 * A stop after the put was sent: the put may still be queued on the remote, which the message says, with the step
 * that clears it, `recovery`.
 */
export class TouchReadBackStopped extends Error {

  /** What clears the queued put. */
  readonly recovery: string;

  constructor(message: string, recovery: string) {
    super(`${message}. The put of the address may still be queued on the remote, kept across a restart; ${recovery}`);
    this.recovery = recovery;
  }

}

/** What `readBackOnSession` takes. */
export interface TouchReadBackOptions {
  /** A session on the Touch, `openTouchRequestSession`, which has read the identity file and checked the unit. */
  readonly session: TouchRequestSession;
  /** The power source, read before the session opened, `readTouchPowerSource`. */
  readonly powerSource: TouchPowerSource;
  /** The stored document's address, in the form the remote asks for it. */
  readonly address: string;
  /** The tag the remote holds it under, which the put gives it again. */
  readonly tag: string;
  /**
   * The tags the remote is held to hold, by document, as an adoption record states them. **When it names the four
   * `getconfighash` reports, the answer has to be exactly theirs joined in its order**, which pins the tag of each:
   * without it the check is only that the tag is among the four, so another of the four documents' tags would pass
   * for this one. When it names this document, its tag has to be `tag`.
   */
  readonly held?: Readonly<Record<string, string | undefined>>;
  /**
   * Take up a read back that stopped after its put: nothing is put, the request list has to hand over the put
   * still queued for the address, and the rest is the same. The queue is not held to be empty first, since the
   * put is in it.
   */
  readonly resume?: boolean;
  /** One line per step, as it happens. */
  readonly report?: (line: string) => void;
  /**
   * Every exchange as it happens, before anything is made of it: its number, what it was, the line sent and the
   * answer. The script keeps each in the run's folder.
   */
  readonly keep?: (exchange: TouchReadBackExchange) => void;
}

/** One request of a read back and its answer, as `keep` is handed them. */
export interface TouchReadBackExchange {
  readonly n: number;
  readonly what: string;
  readonly line: string;
  readonly answer: string;
  readonly announcement?: string;
}

/** What a read back gives: the document as the remote stores it, and the tag it holds it under. */
export interface TouchReadBack {
  readonly address: string;
  /** Which document the address names, as the rail names it. */
  readonly document: string;
  readonly tag: string;
  /** The document as the request list handed it over, JSON and then URL encoded, as the remote's encoder wrote it. */
  readonly handedOver: string;
  /** The same, decoded and parsed. */
  readonly resource: unknown;
  /** `getconfighash`'s tags before and after, which are the same. */
  readonly configHash: string;
}

/** The text a `getconfighash` answer carries its tags in, after `result=`; undefined when the answer has none. */
export function hashOf(text: string): string | undefined {
  const body = text.startsWith('Response,') ? text.slice('Response,'.length) : undefined;
  if (body === undefined) return undefined;
  try {
    const result = (JSON.parse(body) as { result?: unknown }).result;
    return typeof result === 'string' && result.startsWith('result=') ? result.slice('result='.length) : undefined;
  } catch {
    return undefined;
  }
}

/** The numbers a configuration document's address carries, by the word before each. */
export function numbersOf(address: string): { account?: string; remote?: string } {
  const account = /\/Account\/([0-9]+)\//.exec(address)?.[1];
  const remote = /\/Remote\/([0-9]+)\//.exec(address)?.[1];
  return {
    ...(account === undefined ? {} : { account }),
    ...(remote === undefined ? {} : { remote }),
  };
}

/** A handed over document decoded: `+` as a space, as the remote's encoder writes one, then the escapes, then JSON. */
export function decodeHandedOver(text: string): unknown {
  return JSON.parse(decodeURIComponent(text.replace(/\+/g, ' ')));
}

/**
 * The answer that clears a queued put: 200 for its address, nothing else, as the line every write of answers is
 * built as. The address comes first in the answer, since its keys are written in the order they are given here.
 */
export function clearingLine(address: string, sessionId: string): string {
  return answersLine(sessionId, [{ uri: address, statusCode: '200' }]);
}

/**
 * Whether an answer write was taken: 200, naming the write. The listener's reply to a chunk it is still gathering is
 * also 200 and names nothing, and then the answer was never acted on, `touchsync.ts` `writeAnswers`.
 */
function answersTheWrite(text: string): boolean {
  if (statusOf(text) !== '200' || !text.startsWith('Response,')) return false;
  try {
    return (JSON.parse(text.slice('Response,'.length)) as { mime?: unknown }).mime === WRITE_ANSWERS;
  } catch {
    return false;
  }
}

/**
 * The recovery a stop after the put names: the clearing answer, by the document's name where it is one of the six,
 * which the script finds the address of in the adoption record, so the words carry no account's numbers.
 */
function recoveryFor(document: string): string {
  const which = document.includes(' ') ? 'its address' : document;
  return 'clear it with the answer for its address, node packages/remote/bin/touch-read-back.ts --clear '
    + `--document ${which} --commit, then read getconfighash`;
}

/** Ask one request, keep it, and check an announcement where there was one. */
async function asker(options: TouchReadBackOptions): Promise<(line: string, what: string) => Promise<string>> {
  let n = 0;
  return async (line: string, what: string): Promise<string> => {
    n += 1;
    const answer = await options.session.request(line);
    options.keep?.({
      n,
      what,
      line,
      answer: answer.text,
      ...(answer.announcement === undefined ? {} : { announcement: answer.announcement }),
    });
    if (answer.announcement !== undefined && statusOf(answer.announcement) !== '200') {
      throw new Error(`the remote answered the announcement of the ${what} with status ${statusOf(answer.announcement) ?? 'none'}`);
    }
    return answer.text;
  };
}

/** A request list's entries, or a reason it is not one. */
function requestsOf(text: string): readonly RemoteRequest[] | string {
  const status = statusOf(text);
  if (status !== '200') return `the request list answered status ${status ?? 'none'}`;
  const requests = resultOf(text)?.['requests'];
  const isEntry = (r: unknown): boolean => typeof r === 'object' && r !== null
    && typeof (r as RemoteRequest).verb === 'string' && typeof (r as RemoteRequest).uri === 'string';
  if (!Array.isArray(requests) || !requests.every(isEntry)) return 'the request list is in a shape this does not read';
  return requests as RemoteRequest[];
}

/**
 * **Read one stored document back, on an open session**, in the order this file's header gives. Resolves with the
 * document; throws `TouchReadBackRefusal` before anything that acts was sent, `RailError` when the address or tag is
 * refused, and `TouchReadBackStopped`, naming the recovery, for any failure after the put.
 */
export async function readBackOnSession(options: TouchReadBackOptions): Promise<TouchReadBack> {

  const report = options.report ?? ((): void => undefined);
  const { address, tag } = options;

  // 1. The line, judged by the rail, and the power source, before anything is sent.
  const line = touchReadBackLine(address, tag);
  const { document } = touchReadBackOfLine(line);
  const unpowered = touchPowerRefusal(options.powerSource);

  if (unpowered !== undefined) throw new TouchReadBackRefusal(unpowered);

  const ask = await asker(options);

  // 2. No sync running, and the tag the remote holds where it says.
  const before = await ask(CONFIG_HASH, 'confighash');
  const status = statusOf(before);

  if (status === '202') throw new TouchReadBackRefusal('getconfighash answered 202: a sync or a hand over is running, and the put would reset it');
  if (status !== '200') throw new TouchReadBackRefusal(`getconfighash answered status ${status ?? 'none'}`);

  const hash = hashOf(before);

  if (hash === undefined) throw new TouchReadBackRefusal('getconfighash answered 200 with no tags');

  const held = options.held;

  if (held !== undefined && held[document] !== undefined && held[document] !== tag) {
    throw new TouchReadBackRefusal(`the tag given for ${document} is not the one the record holds`);
  }

  const pinned = held !== undefined && HASHED.every((d) => typeof held[d] === 'string');

  if (pinned && HASHED.map((d) => held[d]).join('') !== hash) {
    throw new TouchReadBackRefusal('getconfighash does not answer the tags the record holds: the remote changed since the record');
  }
  if (HASHED.includes(document) && !hash.includes(tag)) {
    throw new TouchReadBackRefusal(`the remote holds ${document} under another tag than the one given, and the put would replace it`);
  }

  const checked = HASHED.includes(document)
    ? (pinned ? 'the tag is the one held, pinned by the record' : 'the tag is among the four the remote reports')
    : `${document}'s tag is not reported by the remote and is taken as given`;

  report(`read back: no sync running, ${checked}`);

  // 3. The mode, and the remote's own numbers.
  const provisioning = await ask(PROVISIONING, 'provisioning');

  if (statusOf(provisioning) !== '200') {
    throw new TouchReadBackRefusal(`the provisioning read answered status ${statusOf(provisioning) ?? 'none'}`);
  }

  const info = resultOf(provisioning);
  const mode = Number(info?.['mode']);

  if (!READ_BACK_MODES.includes(mode)) {
    throw new TouchReadBackRefusal(`the remote is provisioned in mode ${String(info?.['mode'])}, and the read back is read in modes 0 and 1 only`);
  }

  const numbers = numbersOf(address);

  if (numbers.account !== undefined && numbers.account !== String(info?.['accountId'])) {
    throw new TouchReadBackRefusal('the address names another account than the one the remote states');
  }
  if (numbers.remote !== undefined && numbers.remote !== String(info?.['activeRemoteId'])) {
    throw new TouchReadBackRefusal('the address names another remote than the one the remote states');
  }

  const recovery = recoveryFor(document);
  const stopped = (why: string): TouchReadBackStopped => new TouchReadBackStopped(why, recovery);

  if (options.resume === true) {
    report(`read back: mode ${mode}; taking up the put of ${document} queued before, nothing put`);
  } else {
    // 4. The queue empty before the put.
    const queued = requestsOf(await ask(`${READ_LIST}&sessionId=${randomUUID()}`, 'request-list-before'));

    if (typeof queued === 'string') throw new TouchReadBackRefusal(queued);
    if (queued.length > 0) {
      const verbs = queued.map((r) => r.verb).join(', ');
      throw new TouchReadBackRefusal(
        `the remote has ${queued.length} requests queued (${verbs}), a change made on it among them where one is a put, `
          + 'so nothing was put: a sync hands them over first',
      );
    }

    report(`read back: mode ${mode}, the queue empty; putting ${document}`);

    // 5. The put. From here on every failure says the put may be queued.
    let put: string;

    try {
      put = await ask(line, 'put');
    } catch (error: unknown) {
      throw stopped(`the put stopped on an error: ${error instanceof Error ? error.message : String(error)}`);
    }

    if (statusOf(put) !== '204') throw stopped(`the put answered status ${statusOf(put) ?? 'none'}, not 204`);
  }

  // 6. The request list that hands the document over, and 7. the document taken from it.
  const sessionId = randomUUID();
  let handed: readonly RemoteRequest[] | string;

  try {
    handed = requestsOf(await ask(`${READ_LIST}&sessionId=${sessionId}`, 'request-list'));
  } catch (error: unknown) {
    throw stopped(`the request list stopped on an error: ${error instanceof Error ? error.message : String(error)}`);
  }

  if (typeof handed === 'string') throw stopped(handed);

  const ours = handed.filter((r) => r.uri === address);
  const entry = ours[0];
  let problem: string | undefined;
  let resource: unknown;

  if (ours.length !== 1 || entry === undefined || entry.verb !== 'put') {
    problem = `the request list handed over ${ours.length} entries for the address, and a read back expects one put`;
  } else if (entry.etag !== tag) {
    problem = 'the request list handed the put over with another tag than the one sent';
  } else if (typeof entry.resource !== 'string') {
    problem = 'the request list handed the put over with no document';
  } else {
    try {
      resource = decodeHandedOver(entry.resource);
    } catch {
      problem = 'the document handed over does not decode';
    }
    if (problem === undefined && (resource === null || typeof resource !== 'object')) {
      problem = 'the remote handed over no document for the address: it stores none there, and its index now names one';
    }
  }
  if (handed.length > ours.length) {
    report(`read back: the list also handed over ${handed.length - ours.length} other requests, left queued`);
  }

  // 8. The clearing answer, whatever the document was.
  let cleared: string;

  try {
    cleared = await ask(clearingLine(address, sessionId), 'clearing-answer');
  } catch (error: unknown) {
    throw stopped(`the clearing answer stopped on an error: ${error instanceof Error ? error.message : String(error)}`);
  }

  if (!answersTheWrite(cleared)) {
    throw stopped(`the clearing answer answered status ${statusOf(cleared) ?? 'none'}, or a reply that names no write`);
  }

  report('read back: the queued put cleared');

  if (problem !== undefined) throw new TouchReadBackRefusal(`${problem}; the queued put was cleared`);

  // 9. The tags again.
  const after = await ask(CONFIG_HASH, 'confighash-after');

  if (statusOf(after) !== '200' || hashOf(after) !== hash) {
    throw new TouchReadBackRefusal(
      `getconfighash answered ${statusOf(after) ?? 'nothing'} afterwards${statusOf(after) === '200' ? ' with other tags' : ''}; the queued put was cleared`,
    );
  }

  report(`read back: ${document} read, the tags as before`);

  return {
    address,
    document,
    tag,
    handedOver: entry?.resource as string,
    resource,
    configHash: hash,
  };

}

/** What `readBackTouchDocument` needs: what `readBackOnSession` takes but the session and the power source. */
export interface TouchReadBackRun extends Omit<TouchReadBackOptions, 'session' | 'powerSource'> {
  /** The label of the unit's record; refused unless it is one of `TOUCH_SYNC_UNITS`. */
  readonly label: string;
  /** That record: the identity the session compares the Touch on the cable with. */
  readonly permittedUnit: Uint8Array;
  /** Open the Touch, `openFileBasedRemote` for the script; called once the switches have passed. */
  open(): Promise<Transport>;
  /** The session's own lines. */
  readonly log?: (line: string) => void;
}

/**
 * **Read one stored document back off a Harmony Touch, from the switches to the closed transport.** The switches and
 * the label first, `assertTouchSyncAllowed` and `TOUCH_SYNC_UNITS`, so a read back needs exactly what a sync needs
 * and no flag of its own; the line judged before anything is opened; then the Touch opened, its power source read
 * through the read only route, a session over the unit, `readBackOnSession`, and the transport closed whatever
 * happened.
 */
export async function readBackTouchDocument(run: TouchReadBackRun): Promise<TouchReadBack> {

  assertTouchSyncAllowed();

  const {
    label,
    permittedUnit,
    open,
    log,
    ...options
  } = run;

  assertTouchSyncUnit(label);
  touchReadBackLine(options.address, options.tag);

  const transport = await open();

  try {
    const powerSource = await readTouchPowerSource(transport);
    const session = await openTouchRequestSession(transport, { permittedUnit, ...(log === undefined ? {} : { log }) });
    return await readBackOnSession({ ...options, session, powerSource });
  } finally {
    await transport.close();
  }

}

/**
 * **The clearing answer alone**, for a read back that stopped after its put: 200 for the address through the answer
 * write, behind the same switches and unit. An answer finds a queued put by its address, handed over or not, and runs
 * nothing for one queued this way; for an address with nothing queued it finds nothing and does nothing. The address
 * is held to the read back's forms, so this clears nothing but a read back's put.
 */
export async function clearTouchReadBack(
  run: Omit<TouchReadBackRun, 'tag' | 'keep' | 'report'> & Pick<TouchReadBackOptions, 'keep'>,
): Promise<string> {

  assertTouchSyncAllowed();
  assertTouchSyncUnit(run.label);

  // Any tag will do for the form: the address is what is held to the read back's forms.
  touchReadBackLine(run.address, '0');

  const transport = await run.open();

  try {
    const session = await openTouchRequestSession(transport, {
      permittedUnit: run.permittedUnit,
      ...(run.log === undefined ? {} : { log: run.log }),
    });
    const ask = await asker({
      session,
      powerSource: 'usb',
      address: run.address,
      tag: '0',
      ...(run.keep === undefined ? {} : { keep: run.keep }),
    });
    const answer = await ask(clearingLine(run.address, randomUUID()), 'clearing-answer');
    if (!answersTheWrite(answer)) {
      throw new RailError(`the clearing answer answered status ${statusOf(answer) ?? 'none'}, or a reply that names no write`);
    }
    return answer;
  } finally {
    await transport.close();
  }

}
