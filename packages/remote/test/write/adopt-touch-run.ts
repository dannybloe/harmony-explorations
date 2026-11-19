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
import { type FoundRemote } from '@freeharmony-sdk/usb';
import { guardFileProtocol } from '@freeharmony-sdk/usb/internal';
import { FakeTouchRemote } from '@freeharmony-sdk/testkit/fake-touch-remote';

import { AdoptionError, type AdoptionRecord } from '../../src/adopt.ts';
import { HAND_OVER, PROVISIONING, READ_LIST, SYNC, WRITE_ANSWERS, type RemoteRequest } from '../../src/touchsync.ts';
import { adoptTouch, syncDocument, type RemoteKeeper, type SyncOutcome, type TouchSyncOutcome } from '../../src/write.ts';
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

/** A tag that no step ever answers with, for a document changed by another computer. */
const ANOTHER_TAG = 'changed-elsewhere';

/** One step of a chain: an adoption, or a sync through the record the chain holds. */
export interface Step {
  readonly action: 'adopt' | 'sync';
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
  /** The document a sync delivers: the Touch's reference recipe, or the same with its third activity switched off. */
  readonly document?: 'touch' | 'switched-off';
  /** Which record a sync goes through: the chain's last, the default; its first; or the last, changed as named. */
  readonly record?: 'last' | 'first' | 'firmware-not-read' | 'damaged' | 'without-settings';
  /** The keeper the record is handed in: the Touch's own, the default, or the keeper of a write into flash. */
  readonly keeper?: 'adopted-document' | 'adopted';
}

/** What a step did. */
export interface StepRun {
  /** The adoption's outcome, or the sync's. */
  readonly touch?: TouchSyncOutcome;
  readonly sync?: SyncOutcome;
  /** The record an adoption made, or the one the sync's outcome carries. */
  readonly record?: AdoptionRecord;
  /** Why an adoption that finished made no record. */
  readonly reason?: string;
  /** What the step threw: the error's name, its reason where it has one, and its words. */
  readonly error?: { readonly name: string; readonly reason?: string; readonly message: string };
  /** Every line written into `/sys/hlapi` but the announcements, by its request's name. */
  readonly written: string[];
  /** Every answer written, in order, by address, status and tag. */
  readonly answers: { readonly uri: string; readonly statusCode: string; readonly etag?: string }[];
  /** How often the remote was opened. */
  readonly opened: number;
  /** The tags the pretend Touch holds once the step is over, by document. */
  readonly tags: Record<string, string | undefined>;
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
  return recipe.open(JSON.parse(readFileSync(new URL('touch-test.json', references), 'utf8')));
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
  if (error instanceof Error) return { name: error.name === 'Error' ? error.constructor.name : error.name, message: error.message };

  return { name: 'unknown', message: String(error) };

}

/** Run a chain of steps against one pretend Touch, each step after the last, records carried from step to step. */
export async function runChain(steps: readonly Step[]): Promise<StepRun[]> {

  // What the pretend Touch holds: each document's tag by address, and what a handed up document says.
  const background = harmonyTouch.ourBackground();
  const pictures = [background.addresses.picture, background.addresses.twin];
  const held = new Map<string, string | undefined>([
    ...harmonyTouch.CONFIGURATION_DOCUMENTS.map((d) => [ADDRESSES[d]!, FIRST_TAGS[d]] as const),
    ...pictures.map((p) => [p, undefined] as const),
  ]);

  const records: AdoptionRecord[] = [];
  const runs: StepRun[] = [];
  let serial = SERIAL;
  let skin = '0x63';
  let firmware = '4.15.330';

  for (const step of steps) {

    serial = step.serial ?? serial;
    skin = step.skin ?? skin;
    firmware = step.firmware ?? firmware;
    if (step.retagged !== undefined) held.set(ADDRESSES[step.retagged]!, ANOTHER_TAG);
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
    let pending: { uri: string; etag?: string }[] = [];

    const remote = new FakeTouchRemote({
      sysinfo: sysinfoOf(serial, skin, firmware),
      answer: (line: string): string => {
        if (line.startsWith('Content-Length: ')) return GATHERING;
        if (line === PROVISIONING) return OK(PROVISIONING, { accountId: '1', activeRemoteId: 2, mode: 0, se: true });
        if (line === HAND_OVER) return OK(HAND_OVER);
        if (line === SYNC) {
          started = true;
          return OK(SYNC);
        }
        if (line.startsWith(READ_LIST)) {
          if (!started) return handOverLists.shift() ?? listAnswer([]);
          syncLists ??= [
            listAnswer(harmonyTouch.CONFIGURATION_DOCUMENTS.map((d) => ask(ADDRESSES[d]!))),
            listAnswer(pictures.map(ask)),
            listAnswer([{ verb: 'POST', uri: 'proxy://Finished' }]),
          ];
          return syncLists.shift() ?? listAnswer([]);
        }
        if (line.startsWith(WRITE_ANSWERS)) {
          const responses = (JSON.parse(decodeURIComponent(line.split('&responses=')[1]!)) as { responses: { uri: string; statusCode?: string; etag?: string }[] }).responses;
          for (const a of responses) {
            if (a.uri === 'proxy://Finished') {
              for (const p of pending) held.set(p.uri, p.etag);
              pending = [];
            } else if (a.statusCode === '200' && held.has(a.uri)) {
              pending.push({ uri: a.uri, ...(a.etag === undefined ? {} : { etag: a.etag }) });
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

    try {

      if (step.action === 'adopt') {
        const adopted = await adoptTouch({ open, folder: join(base, 'run'), pollMs: 0, maxEmptyLists: 5 });
        Object.assign(run, {
          touch: adopted.outcome,
          ...(adopted.record === undefined ? {} : { record: adopted.record }),
          ...(adopted.reason === undefined ? {} : { reason: adopted.reason }),
        });
        if (adopted.record !== undefined) records.push(adopted.record);
      } else {
        const record = recordFor(step, records);
        const keeper: RemoteKeeper = step.keeper === 'adopted'
          ? { kind: 'adopted', record, keep: () => undefined }
          : { kind: 'adopted-document', record, folder: () => join(base, 'run'), keep: () => undefined, open };
        const found: FoundRemote = {
          vendorId: 0x046d, productId: TOUCH_PRODUCT, path: undefined, product: 'Harmony Remote', manufacturer: 'Logitech', release: TOUCH_RELEASE,
        };
        const outcome = await syncDocument({
          document: documentOf(step.document),
          remote: { kind: 'attached', found, keeper },
          sources: { builtAt: '2026-11-14T10:00:00', account: ACCOUNT as never },
          commit: step.commit ?? true,
          onEvent: () => undefined,
          journal: () => undefined,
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
    const answers = remote.lines.filter((line) => line.startsWith(WRITE_ANSWERS))
      .flatMap((line) => (JSON.parse(decodeURIComponent(line.split('&responses=')[1]!)) as { responses: StepRun['answers'] }).responses)
      .map((a) => ({ uri: a.uri, statusCode: a.statusCode, ...(a.etag === undefined ? {} : { etag: a.etag }) }));
    const tags = Object.fromEntries(harmonyTouch.CONFIGURATION_DOCUMENTS.map((d) => [d, held.get(ADDRESSES[d]!)]));
    runs.push({ ...run, written, answers, opened, tags });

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
