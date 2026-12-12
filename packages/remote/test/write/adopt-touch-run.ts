/**
 * Chains of adoptions of a user's own Harmony Touch and syncs through its record, against a pretend Touch that keeps
 * what it holds from one step to the next, for `adopt-touch.test.ts`.
 *
 * **Why a process of its own.** The rails read their flags once, when `rails.ts` loads, and an adoption of a Touch is
 * a sync, a write behind the request rail. So a chain runs in a child whose environment is the parent's with every
 * `HARMONY_*` key dropped and the two request flags set, `standInEnvironment(TOUCH_FLAGS)`, and the child refuses to
 * load `node-hid`, `refuseTheCable`: nothing in it can reach a remote on the cable, and it fails loudly if anything
 * asked. Imported, the same chain runs in the test's process, with no switch set, for what opens nothing or must be
 * refused for want of the switches.
 *
 * **The pretend Touch keeps state, as a Touch does.** It holds a tag for each of the six configuration documents and
 * each picture, and a body where one was delivered; a sync down asks for each with the tag it holds, and what a write
 * of answers states becomes what it holds only once the run reaches `proxy://Finished`, as a Touch commits only then.
 * A step can change it first as a person or another computer would: a document changed on its screens, handed up in
 * the next hand over, or a document given another tag, as a sync from Logitech's software leaves it. Each step makes a
 * new `FakeTouchRemote` over that state, so a step can also give it another serial or identity file.
 *
 * **What an adoption reads back after its sync is the pretend engine's**, `PretendTouchEngine` of the test kit, the
 * engine's store and queue as the production build is read to keep them: one per chain, holding the six under the tags
 * the pretend Touch holds and the reference recipe's documents as their bodies, given what each sync commits, so a put
 * still queued at the end of one step is there in the next. Every line a step sends once its sync has finished, and
 * every line of a take up, goes to it; and `getconfighash` and the put whenever they come. A step can make the request
 * list after the put of one document fail, as a read that stopped there would.
 *
 * **A chain whose first step says `favourites` holds favourites documents too**: the user's, the tuning device's and a
 * line up, invented and each in the smallest shape the codec's check reads, stored in the engine under the names it
 * keeps them by, and the six built with an account whose addresses for them are in the forms the read back's rail
 * names, `FAVOURITES_ACCOUNT`, since the invented account's are web addresses no Touch was seen to ask by. Every sync
 * down then asks for each with no tag, one list each after the pictures, as the bench unit's syncs ask for them; a
 * favourites document answered 200 is committed into the engine at the finish as a document is.
 *
 * **The two pictures it holds are our background and its twin**, asked for in a list after the six with no tag, or, in a
 * chain whose first step says `pictureTags`, under invented tags, so an adoption's list of pictures is held both ways.
 *
 * **Nothing here touches a device**: the remote is `FakeTouchRemote` behind the guard `openFileBasedRemote` returns,
 * handed in through `open`, with a made up serial; the tags it starts with are invented in the shape of Logitech's,
 * and the account is John Doe's, invented, as the other Touch runners use.
 *
 * Not a test file itself, so the runner does not pick it up.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildFromRecipe, recipe, type Recipe } from '@freeharmony-sdk/config/node';
import { harmonyTouch } from '@freeharmony-sdk/config/build';
import { RailError, type FoundRemote } from '@freeharmony-sdk/usb';
import { guardFileProtocol } from '@freeharmony-sdk/usb/internal';
import { touchReadBackDocumentOf } from '@freeharmony-sdk/usb/rails';
import { FakeTouchRemote, PretendTouchEngine } from '@freeharmony-sdk/testkit/fake-touch-remote';

import {
  AdoptionError,
  holdsWhatItsRecordSays,
  type AdoptedPicture,
  type AdoptionRecord,
  type RecordHeld,
} from '../../src/adopt.ts';
import { HAND_OVER, PROVISIONING, READ_LIST, SYNC, WRITE_ANSWERS, type RemoteRequest } from '../../src/touchsync.ts';
import { adoptTouch, syncDocument, type RemoteKeeper, type SyncEvent, type SyncOutcome, type TouchSyncOutcome } from '../../src/write.ts';
import { SERIAL } from '../touch/touch-sync-run.ts';
import { ACCOUNT, ADDRESSES, switchedOffTouchDocument } from './sync-attached-touch-run.ts';
import { TOUCH_FLAGS, failIfTheCableWasAsked, refuseTheCable, standInEnvironment } from './no-hardware.ts';

/**
 * The tags the pretend Touch starts holding its six documents under: invented, and deliberately not in the shape of
 * an account id, which the repository's commit check refuses whatever the value; nothing here reads a tag's shape.
 */
export const FIRST_TAGS: Readonly<Record<string, string>> = {
  ActivityList: 'first-activitylist',
  DeviceList: 'first-devicelist',
  MapList: 'first-maplist',
  Context: 'first-context',
  Settings: 'first-settings',
  ProtocolList: 'first-protocollist',
};

/**
 * The addresses of the two pictures the pretend Touch holds, in the order its sync down asks for them: our background
 * and its twin, as a set of ours delivers them.
 */
export function pictureAddresses(): readonly string[] {

  const background = harmonyTouch.ourBackground();

  return [background.addresses.picture, background.addresses.twin];

}

/** The tags the two pictures are held under in a chain whose first step says `pictureTags`: invented, one each. */
export const PICTURE_TAGS: readonly string[] = ['first-picture', 'first-twin'];

/** A tag that no step ever answers with, for a document changed by another computer. */
export const ANOTHER_TAG = 'changed-elsewhere';

/**
 * The invented account with its two favourites addresses in the forms the read back's rail names: the household
 * address the user's favourites are asked at, and the tuning device's profile address, which names a device id
 * before a `-` as the remote's own device addresses do. Invented, on the same domain as the account's.
 */
export const FAVOURITES_ACCOUNT = {
  ...ACCOUNT,
  context: { ...ACCOUNT.context, HouseholdUserProfileUri: 'example.invalid/john-doe/household' },
  tuning: { DeviceProfileUri: 'example.invalid/1000001-john-doe/favourites', ContentProfileKey: 1 },
};

/** The line up's service, which the user's favourites name under the tuning device's profile key. */
const SERVICE = 'lineup-1';

/** The three favourites documents the pretend Touch holds in a chain that says so, by kind. */
export const FAVOURITES: Readonly<Record<string, unknown>> = {
  'user favourites': { preferences: { 1: { [SERVICE]: { stations: [] } } } },
  'device favourites': { services: { [SERVICE]: { dialPositions: [] } } },
  'line up': { channels: [] },
};

/**
 * The favourites documents a chain's remote holds, by the address it asks for each at, in the order it asks: the ones
 * the codec says the six built with `FAVOURITES_ACCOUNT` make it ask for, the line up once the user's document names
 * its service.
 */
export function favouritesAddresses(): Readonly<Record<string, string>> {

  const built = buildFromRecipe(documentOf('touch'), { builtAt: '2026-11-14T10:00:00', account: FAVOURITES_ACCOUNT as never });
  const documents = built.kind === 'documents' ? built.documents : {};
  const user = `${harmonyTouch.CONTENT_USER}${FAVOURITES_ACCOUNT.context.HouseholdUserProfileUri}`;
  const asked = harmonyTouch.favouritesAskedFor({ ...documents, [user]: FAVOURITES['user favourites'] } as harmonyTouch.SyncDocuments);
  // Each by the kind the read back's rail names it, which is also how the adoption's record keys it.
  return Object.fromEntries(asked.map((uri) => [touchReadBackDocumentOf(uri) ?? uri, uri]));

}

/** A sync's event as a short word, as the other runners of a sync give them. */
const wordOf = (event: SyncEvent): string => (event.kind === 'phase' ? event.phase
  : event.kind === 'progress' ? `${event.phase} ${event.done}/${event.total}`
    : event.kind === 'attention' ? `! ${event.attention}`
      : `= ${event.outcome.result}`);

/**
 * One step of a chain: an adoption, a take up of the chain's last record, a sync through it, or the check of whether the
 * remote holds what it says, `holdsWhatItsRecordSays`.
 */
export interface Step {
  readonly action:
    | 'adopt'
    | 'take-up'
    | 'sync'
    | 'check';
  /** The document whose read back stops after its put: the request list that would hand it over fails. */
  readonly readBackStops?: string;
  /** A sync's build takes the account from the record rather than being handed one. */
  readonly accountFromRecord?: boolean;
  /** A sync's commit; true when absent. */
  readonly commit?: boolean;
  /** Before this step, the person changes the Settings on the remote's screens, so the hand over hands them up. */
  readonly handsUp?: 'Settings';
  /** Before this step, another computer leaves this document under another tag. */
  readonly retagged?: string;
  /** The serial the remote reports from this step on; the made up one of the other Touch runners when absent. */
  readonly serial?: string;
  /** The identity file's `skin` and `fw_ver` from this step on, the Touch's own when absent. */
  readonly skin?: string;
  readonly firmware?: string;
  /**
   * The document a sync delivers: the Touch's reference recipe; the same with its third activity switched off; with the
   * LG TV's favourite channels stated, 7 and 123, or stated as an empty list; or with no activity showing favourites.
   */
  readonly document?: 'touch' | 'switched-off' | 'favourites' | 'no-favourites' | 'no-favourites-activity';
  /** On a chain's first step: the remote holds favourites documents and its sync down asks for them, the header. */
  readonly favourites?: boolean;
  /** On a chain's first step: the remote holds its two pictures under `PICTURE_TAGS`, and is asked for them so. */
  readonly pictureTags?: boolean;
  /** A sync through the record puts the favourites documents it holds back, `AdoptedDocumentKeeper.restoreFavourites`. */
  readonly restoreFavourites?: boolean;
  /** Which record a sync goes through: the chain's last, the default; its first; or the last, changed as named. */
  readonly record?: 'last' | 'first' | 'firmware-not-read' | 'damaged' | 'without-settings' | 'without-bodies';
  /** The keeper the record is handed in: the Touch's own, the default, or the keeper of a write into flash. */
  readonly keeper?: 'adopted-document' | 'adopted';
  /** A sync asked to write a remote that differs from its record all the same, `SyncRequest.whenTheRemoteDiffers`. */
  readonly writeWhenItDiffers?: boolean;
  /** A sync asked to force a remote that differs, `SyncRequest.force`, or for no backup, `SyncRequest.noBackup`. */
  readonly force?: boolean;
  readonly noBackup?: boolean;
  /** From this step on, the provisioning read states another account than the record's addresses name. */
  readonly otherAccount?: boolean;
}

/** What a step did. */
export interface StepRun {
  /** The adoption's outcome, or the sync's. */
  readonly touch?: TouchSyncOutcome;
  readonly sync?: SyncOutcome;
  /** The record an adoption made, or the one the sync's outcome carries. */
  readonly record?: AdoptionRecord;
  /** Why an adoption that finished made no record, or why its record holds no body of `unread`. */
  readonly reason?: string;
  /** The documents an adoption's record holds no body of. */
  readonly unread?: readonly string[];
  /** The pictures an adoption's result lists, `TouchAdoptionResult.pictures`. */
  readonly pictures?: readonly AdoptedPicture[];
  /**
   * What the step threw: the error's name, its reason where it has one, its words, and whether it is a `RailError`,
   * judged with `instanceof` here, since a class does not survive the trip back as JSON.
   */
  readonly error?: {
    readonly name: string;
    readonly reason?: string;
    readonly message: string;
    readonly rail?: boolean;
  };
  /** Every line written into `/sys/hlapi` but the announcements, by its request's name. */
  readonly written: string[];
  /** Every answer a sync wrote, in order, by address, status and tag. */
  readonly answers: { readonly uri: string; readonly statusCode: string; readonly etag?: string }[];
  /** Every answer a sync wrote to a favourites document, in order, by address and status, with the body it carried. */
  readonly favouritesAnswered: { readonly uri: string; readonly statusCode: string; readonly resource?: unknown }[];
  /** What the engine was asked after the sync, by kind, and the addresses each put named, in order. */
  readonly readBack: { readonly asked: string[]; readonly puts: string[] };
  /** The addresses a put is still queued for once the step is over. */
  readonly queued: string[];
  /** How often the remote was opened. */
  readonly opened: number;
  /** The tags the pretend Touch holds once the step is over, by document. */
  readonly tags: Record<string, string | undefined>;
  /** The lines a sync's journal was given, in order; empty for an adoption. */
  readonly lines: string[];
  /** A sync's events as short words, as the other runners give them; empty for an adoption. */
  readonly words: string[];
  /** A check's answer, `holdsWhatItsRecordSays`. */
  readonly held?: RecordHeld;
}

const OK = (mime: string, result: unknown = null): string =>
  `Response,${JSON.stringify({ errorMessage: 'OK', mime, result, errorCode: '200' })}`;
/** The listener's reply to an announcement: no `mime`. */
const GATHERING = 'Response,{"result":null,"errorCode":200}';
const listAnswer = (requests: readonly RemoteRequest[]): string => OK(READ_LIST, JSON.stringify({ requests }));

/** The Touch's product id and its release word, BCD 1000 and skin 99. */
const TOUCH_PRODUCT = 0xc12b;
const TOUCH_RELEASE = 0x1099;

/** The identity file of a Touch with this serial, skin and build, the other runners' fields otherwise. */
function sysinfoOf(serial: string, skin: string, firmware: string): string {
  return [
    'arch 0x11', `skin ${skin}`, 'usb_vendor_id 0x046d', 'usb_product_id 0xc12b', `fw_ver ${firmware}`, 'fw_type 0x00',
    'hw_ver 01.00', 'link_hw usb', 'link_type hid', 'link_packet_length 64', `serial_number ${serial}`, 'status normal',
  ].join('\n');
}

/** The Touch's reference recipe, or the same with its third activity switched off. */
function documentOf(which: Step['document']): Recipe {
  if (which === 'switched-off') return switchedOffTouchDocument();
  const references = new URL('../../../config/test/references/', import.meta.url);
  const reference = recipe.open(JSON.parse(readFileSync(new URL('touch-test.json', references), 'utf8')));
  const lg = reference.devices.find((one) => one.name === 'LG TV')!.id!;
  if (which === 'favourites') return recipe.setFavourites(reference, lg, [{ channel: '7' }, { channel: '123' }]).document;
  if (which === 'no-favourites') return recipe.setFavourites(reference, lg, []).document;
  if (which === 'no-favourites-activity') {
    // Watch TV no longer marked to show favourites, so the set has no favourites activity.
    const watch = reference.activities.find((one) => one.favourites === true)!.id!;
    return recipe.setActivity(reference, watch, { favourites: false, opensOn: 'default' }).document;
  }
  return reference;
}

/** A Settings document as the remote hands one up, the reference recipe's own: its JSON, URL encoded. */
function handedUpSettings(): string {
  const built = buildFromRecipe(documentOf('touch'), { builtAt: '2026-11-14T10:00:00', account: ACCOUNT as never });
  const resource = built.kind === 'documents' ? built.documents['Settings'] : undefined;
  return encodeURIComponent(JSON.stringify(resource));
}

/** The record named by a step, from the ones the chain holds. */
function recordFor(step: Step, records: readonly AdoptionRecord[]): AdoptionRecord {

  const last = records[records.length - 1]!;

  if (step.record === 'first') return records[0]!;
  if (step.record === 'firmware-not-read') return { ...last, firmware: '4.15.329' };
  if (step.record === 'damaged') return { ...last, backup: { ...last.backup, sha256: '0'.repeat(64) } };

  if (step.record === 'without-bodies') {
    // The record as an adoption before the read back made it: each document by address and tag, and no body.
    const content = last.backup;
    if (content.kind !== 'documents') return last;
    const documents = (JSON.parse(Buffer.from(content.base64, 'base64').toString('utf8')) as { key: string; uri: string; etag?: string }[])
      .map((d) => ({ key: d.key, uri: d.uri, ...(d.etag === undefined ? {} : { etag: d.etag }) }));
    const bytes = Buffer.from(JSON.stringify(documents), 'utf8');
    return {
      ...last,
      backup: { kind: 'documents', base64: bytes.toString('base64'), sha256: createHash('sha256').update(bytes).digest('hex') },
    };
  }

  if (step.record === 'without-settings') {
    // The record with its Settings left out of the documents, stated again with a digest that matches, so only the
    // missing address can refuse it.
    const content = last.backup;
    if (content.kind !== 'documents') return last;
    const documents = (JSON.parse(Buffer.from(content.base64, 'base64').toString('utf8')) as { key: string }[])
      .filter((d) => d.key !== 'Settings');
    const bytes = Buffer.from(JSON.stringify(documents), 'utf8');
    return {
      ...last,
      backup: { kind: 'documents', base64: bytes.toString('base64'), sha256: createHash('sha256').update(bytes).digest('hex') },
    };
  }

  return last;

}

/** What a thrown error says, for the test. */
function caught(error: unknown): NonNullable<StepRun['error']> {

  if (error instanceof AdoptionError) return { name: 'AdoptionError', reason: error.reason, message: error.message };
  if (error instanceof RailError) return { name: 'RailError', message: error.message, rail: true };
  if (error instanceof Error) return { name: error.name === 'Error' ? error.constructor.name : error.name, message: error.message };

  return { name: 'unknown', message: String(error) };

}

/** Run a chain of steps against one pretend Touch, each step after the last, records carried from step to step. */
export async function runChain(steps: readonly Step[]): Promise<StepRun[]> {

  // What the pretend Touch holds: each document's tag by address, and what a handed up document says.
  const pictures = pictureAddresses();
  const pictureTags = steps[0]?.pictureTags === true ? PICTURE_TAGS : [];
  const held = new Map<string, string | undefined>([
    ...harmonyTouch.CONFIGURATION_DOCUMENTS.map((d) => [ADDRESSES[d]!, FIRST_TAGS[d]] as const),
    ...pictures.map((p, i) => [p, pictureTags[i]] as const),
  ]);

  // The engine a read back reaches, holding the six under the tags held and the reference recipe's documents, and in a
  // chain that says so the three favourites documents under the names the engine keeps them by, with no tag.
  const withFavourites = steps[0]?.favourites === true;
  const account = withFavourites ? FAVOURITES_ACCOUNT : ACCOUNT;
  const built = buildFromRecipe(documentOf('touch'), { builtAt: '2026-11-14T10:00:00', account: account as never });
  const bodies: Readonly<Record<string, unknown>> = built.kind === 'documents' ? built.documents : {};
  const favourites = withFavourites ? favouritesAddresses() : {};
  const engine = new PretendTouchEngine({
    stored: Object.fromEntries(harmonyTouch.CONFIGURATION_DOCUMENTS.map((d) => [d, { etag: FIRST_TAGS[d]!, document: bodies[d] }])),
  });
  const engineName = (uri: string): string => engine.nameOf(uri);

  for (const [kind, uri] of Object.entries(favourites)) engine.stored.set(engineName(uri), { document: FAVOURITES[kind] });

  const records: AdoptionRecord[] = [];
  const runs: StepRun[] = [];
  let serial = SERIAL;
  let skin = '0x63';
  let firmware = '4.15.330';
  let accountId = '1';

  for (const step of steps) {

    serial = step.serial ?? serial;
    skin = step.skin ?? skin;
    firmware = step.firmware ?? firmware;
    if (step.otherAccount === true) accountId = '3';
    if (step.retagged !== undefined) held.set(ADDRESSES[step.retagged]!, ANOTHER_TAG);
    // A check reads the tags off the engine, `getconfighash`, so another computer's tag is left there too.
    if (step.retagged !== undefined && step.action === 'check') {
      engine.stored.set(step.retagged, { ...engine.stored.get(step.retagged), etag: ANOTHER_TAG });
    }
    const handUp: RemoteRequest[] = step.handsUp === undefined ? []
      : [{ verb: 'PUT', uri: ADDRESSES[step.handsUp]!, resource: handedUpSettings() }];

    // The sync down asks for the six with the tags held, then the pictures, then finishes; asked for lazily, so a list
    // states what the remote holds once the hand over has committed.
    let started = false;
    let syncLists: string[] | undefined;
    const handOverLists = [...(handUp.length > 0 ? [listAnswer(handUp)] : []), listAnswer([{ verb: 'POST', uri: 'proxy://Finished' }])];
    const ask = (uri: string): RemoteRequest => {
      const tag = held.get(uri);
      return tag === undefined ? { verb: 'GET', uri } : { verb: 'GET', uri, etag: tag };
    };
    // What a write of answers states, committed when the run reaches the finish.
    let pending: { uri: string; etag?: string; resource?: unknown }[] = [];
    // Once the sync has finished, and through a whole take up, what is sent is the read back's.
    let readingBack = step.action === 'take-up';
    const askedBefore = engine.asked.length;
    const puts: string[] = [];
    let lastPut: string | undefined;
    let stopped = false;
    const toEngine = (line: string): string => {
      if (line.startsWith('vnd.logitech.proxy/vnd.logitech.resource?put&')) {
        const requests = PretendTouchEngine.params(line).get('requests') ?? '';
        lastPut = (JSON.parse(requests) as { requests: { uri: string }[] }).requests[0]?.uri;
        puts.push(lastPut ?? '');
      }
      if (line.startsWith(READ_LIST) && !stopped && lastPut !== undefined && engineName(lastPut) === step.readBackStops) {
        stopped = true;
        return 'Response,{"errorMessage":"Server error","mime":"vnd.logitech.proxy/vnd.logitech.request?read","result":null,"errorCode":"500"}';
      }
      const answer = engine.answer(line);
      // A put gives the document's index entry the tag it carries, which is the one held.
      for (const d of harmonyTouch.CONFIGURATION_DOCUMENTS) held.set(ADDRESSES[d]!, engine.stored.get(d)?.etag);
      return answer;
    };

    const remote = new FakeTouchRemote({
      sysinfo: sysinfoOf(serial, skin, firmware),
      answer: (line: string): string => {
        if (readingBack || line.startsWith('vnd.logitech.harmony/vnd.logitech.harmony.engine?getconfighash')
          || line.startsWith('vnd.logitech.proxy/vnd.logitech.resource?put&')) {
          return toEngine(line);
        }
        if (line.startsWith('Content-Length: ')) return GATHERING;
        if (line === PROVISIONING) return OK(PROVISIONING, { accountId, activeRemoteId: 2, mode: 0, se: true });
        if (line === HAND_OVER) return OK(HAND_OVER);
        if (line === SYNC) {
          started = true;
          return OK(SYNC);
        }
        if (line.startsWith(READ_LIST)) {
          if (!started) return handOverLists.shift() ?? listAnswer([]);
          // A favourites document is asked for with no tag, whatever the remote holds, one list each.
          syncLists ??= [
            listAnswer(harmonyTouch.CONFIGURATION_DOCUMENTS.map((d) => ask(ADDRESSES[d]!))),
            listAnswer(pictures.map(ask)),
            ...Object.values(favourites).map((uri) => listAnswer([{ verb: 'GET', uri }])),
            listAnswer([{ verb: 'POST', uri: 'proxy://Finished' }]),
          ];
          return syncLists.shift() ?? listAnswer([]);
        }
        if (line.startsWith(WRITE_ANSWERS)) {
          const responses = (JSON.parse(decodeURIComponent(line.split('&responses=')[1]!)) as { responses: { uri: string; statusCode?: string; etag?: string; resource?: unknown }[] }).responses;
          for (const a of responses) {
            if (a.uri === 'proxy://Finished') {
              for (const p of pending) {
                held.set(p.uri, p.etag);
                // The engine holds what was committed, under the tag answered, for a read back after the sync.
                const name = engineName(p.uri);
                if ((harmonyTouch.CONFIGURATION_DOCUMENTS as readonly string[]).includes(name) || p.uri.startsWith('content://')) {
                  const was = engine.stored.get(name);
                  engine.stored.set(name, { ...(p.etag === undefined ? {} : { etag: p.etag }), document: p.resource ?? was?.document });
                }
              }
              pending = [];
              // The sync's own finish, not the hand over's, ends what the sync sends.
              if (started) readingBack = true;
            } else if (a.statusCode === '200' && (held.has(a.uri) || Object.values(favourites).includes(a.uri))) {
              pending.push({ uri: a.uri, ...(a.etag === undefined ? {} : { etag: a.etag }), ...(a.resource === undefined ? {} : { resource: a.resource }) });
            }
          }
          return OK(WRITE_ANSWERS);
        }
        return 'Response,{"errorCode":"404"}';
      },
    });

    let opened = 0;
    const open = async (): Promise<ReturnType<typeof guardFileProtocol>> => {
      opened += 1;
      return guardFileProtocol(remote, TOUCH_PRODUCT);
    };
    const base = mkdtempSync(join(tmpdir(), 'adopt-touch-'));
    const run: { -readonly [K in keyof StepRun]?: StepRun[K] } = {};
    const lines: string[] = [];
    const words: string[] = [];

    try {

      if (step.action === 'check') {
        const found: FoundRemote = {
          vendorId: 0x046d, productId: TOUCH_PRODUCT, path: undefined, product: 'Harmony Remote', manufacturer: 'Logitech', release: TOUCH_RELEASE,
        };
        run.held = await holdsWhatItsRecordSays(
          { kind: 'attached', found, openFile: open },
          recordFor(step, records),
          { journal: (line) => lines.push(line) },
        );
      } else if (step.action === 'adopt' || step.action === 'take-up') {
        const adopted = await adoptTouch({
          open,
          folder: join(base, 'run'),
          pollMs: 0,
          maxEmptyLists: 5,
          ...(step.action === 'take-up' ? { takeUp: records[records.length - 1]! } : {}),
        });
        Object.assign(run, {
          ...(adopted.outcome === undefined ? {} : { touch: adopted.outcome }),
          ...(adopted.record === undefined ? {} : { record: adopted.record }),
          ...(adopted.reason === undefined ? {} : { reason: adopted.reason }),
          ...(adopted.unread === undefined ? {} : { unread: adopted.unread }),
          ...(adopted.pictures === undefined ? {} : { pictures: adopted.pictures }),
        });
        if (adopted.record !== undefined) records.push(adopted.record);
      } else {
        const record = recordFor(step, records);
        const keeper: RemoteKeeper = step.keeper === 'adopted'
          ? { kind: 'adopted', record, keep: () => undefined }
          : {
            kind: 'adopted-document',
            record,
            folder: () => join(base, 'run'),
            keep: () => undefined,
            open,
            ...(step.restoreFavourites === true ? { restoreFavourites: true } : {}),
          };
        const found: FoundRemote = {
          vendorId: 0x046d, productId: TOUCH_PRODUCT, path: undefined, product: 'Harmony Remote', manufacturer: 'Logitech', release: TOUCH_RELEASE,
        };
        const outcome = await syncDocument({
          document: documentOf(step.document),
          remote: { kind: 'attached', found, keeper },
          sources: step.accountFromRecord === true
            ? { builtAt: '2026-11-14T10:00:00' }
            : { builtAt: '2026-11-14T10:00:00', account: account as never },
          commit: step.commit ?? true,
          ...(step.writeWhenItDiffers === true ? { whenTheRemoteDiffers: 'write' as const } : {}),
          ...(step.force === true ? { force: true } : {}),
          ...(step.noBackup === true ? { noBackup: true } : {}),
          onEvent: (event) => words.push(wordOf(event)),
          journal: (line) => lines.push(line),
        });
        Object.assign(run, { sync: outcome, ...(outcome.record === undefined ? {} : { record: outcome.record }) });
        if (outcome.record !== undefined && outcome.result === 'written') records.push(outcome.record);
      }

    } catch (error) {
      run.error = caught(error);
    } finally {
      rmSync(base, { recursive: true, force: true });
    }

    const written = remote.lines.filter((line) => !line.startsWith('Content-Length: ')).map((line) => line.split('&')[0]!);
    // The sync's answers: every write of answers but the read back's clearing answers, each naming an address it put.
    const clearing = (line: string): boolean => puts.some((uri) => line.includes(encodeURIComponent(JSON.stringify({ responses: [{ uri, statusCode: '200' }] }))));
    const answers = remote.lines.filter((line) => line.startsWith(WRITE_ANSWERS) && !clearing(line))
      .flatMap((line) => (JSON.parse(decodeURIComponent(line.split('&responses=')[1]!)) as { responses: StepRun['answers'] }).responses)
      .map((a) => ({ uri: a.uri, statusCode: a.statusCode, ...(a.etag === undefined ? {} : { etag: a.etag }) }));
    const favouritesAnswered = remote.lines.filter((line) => line.startsWith(WRITE_ANSWERS) && !clearing(line))
      .flatMap((line) => (JSON.parse(decodeURIComponent(line.split('&responses=')[1]!)) as { responses: StepRun['favouritesAnswered'] }).responses)
      .filter((a) => a.uri.startsWith('content://'))
      .map((a) => ({ uri: a.uri, statusCode: a.statusCode, ...(a.resource === undefined ? {} : { resource: a.resource }) }));
    const tags = Object.fromEntries(harmonyTouch.CONFIGURATION_DOCUMENTS.map((d) => [d, held.get(ADDRESSES[d]!)]));
    const readBack = { asked: engine.asked.slice(askedBefore), puts };
    const queued = engine.queue.map((q) => q.uri);
    runs.push({ ...run, written, answers, favouritesAnswered, readBack, queued, opened, tags, lines, words });

  }

  return runs;

}

/**
 * Chains in a child of their own, with the two request flags and no other switch, and `node-hid` refused: how a test
 * runs anything that acts. Each chain has its own pretend Touch.
 */
export function runChainsCommitted(chains: readonly (readonly Step[])[]): StepRun[][] {

  const out = execFileSync(process.execPath, [fileURLToPath(import.meta.url)], {
    input: JSON.stringify(chains),
    env: standInEnvironment(TOUCH_FLAGS),
    encoding: 'utf8',
    maxBuffer: 1 << 26,
  });

  return JSON.parse(out) as StepRun[][];

}

/** What the child reports of its own environment and the cable, for the test of the runner itself. */
export function childEnvironment(): { readonly switches: Record<string, string>; readonly loaded: boolean; readonly asked: number } {

  const out = execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--environment'], {
    env: standInEnvironment(TOUCH_FLAGS),
    encoding: 'utf8',
  });

  return JSON.parse(out) as ReturnType<typeof childEnvironment>;

}

async function main(): Promise<void> {

  const asked = refuseTheCable();

  if (process.argv.includes('--environment')) {
    // The control: the refusal has to bite, and the native module must not load.
    const native: string = 'node-hid';
    let loaded = false;
    try {
      await import(native);
      loaded = true;
    } catch {
      // Refused, as it should be.
    }
    const switches = Object.fromEntries(Object.entries(process.env).filter((entry) => entry[0].startsWith('HARMONY_'))) as Record<string, string>;
    process.stdout.write(JSON.stringify({ switches, loaded, asked: asked() }));
    return;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  const chains = JSON.parse(Buffer.concat(chunks).toString('utf8')) as Step[][];

  const runs: StepRun[][] = [];
  for (const chain of chains) runs.push(await runChain(chain));

  failIfTheCableWasAsked(asked);
  process.stdout.write(JSON.stringify(runs));

}

if (import.meta.main) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
    process.exit(1);
  });
}
