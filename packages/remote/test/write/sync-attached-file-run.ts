/**
 * One sync of a document to an attached Harmony 300 or 350, against the pretend remote of the file write's tests, for
 * `sync-attached-file.test.ts` and `pretend-against-attached.test.ts`.
 *
 * **What it sets up, with no lab and no remote.** `FakeFileRemote` holding the model's empty setup built at one moment
 * as its configuration file, behind the guard `openFileBasedRemote` returns, handed in through the keeper's `open`; the
 * identity file it serves states the model's architecture, skin, firmware build and packet length, and `/sys/guid` is
 * a made up identity, `identityFor`. A bench keeper names a unit of the library's list with a record of that identity
 * and the backup the fake holds; an adopted keeper holds the record `adoptFileBasedRemote` makes of the same fake, read
 * through the same guard, put through JSON and read back, as an application stores it. Then, as a scenario says, the
 * record or the remote is changed, and the document synced. The write is the library's, rails and all.
 *
 * **Why a file of its own**, as `sync-attached-run.ts` is: a committed write is refused unless the file write's two
 * flags are in the environment, which the rails read as they load, so a run that commits is a process of its own with
 * them set and the cable refused, `no-hardware.ts`. Imported, it is the same run in the test's own process, where
 * neither flag is set.
 *
 * Not a test file itself, so the runner does not pick it up.
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { buildFromRecipe, type Recipe } from '@freeharmony-sdk/config/node';
import type { FoundRemote } from '@freeharmony-sdk/usb';
import { guardFileProtocol } from '@freeharmony-sdk/usb/internal';
import { FakeFileRemote, type FakeFileRemoteOptions } from '@freeharmony-sdk/testkit/fake-file-remote';

import { adoptFileBasedRemote, readAdoptionRecord, type AdoptionRecord } from '../../src/adopt.ts';
import { bytesOfContent, heldBy } from '../../src/adoption.ts';
import { syncDocument, type RemoteKeeper, type SyncEvent, type SyncOutcome } from '../../src/write.ts';
import { identityFor } from './fake-classic-remote.ts';
import { FILE_FLAGS, failIfTheCableWasAsked, refuseTheCable, standInEnvironment } from './no-hardware.ts';
import { BUILT_AT, HELD_AT, emptySetup } from './sync-attached-run.ts';

/** A moment after `BUILT_AT`, for a second sync that writes again. */
export const LATER_AT = '2026-11-15T09:00:00';

/** The family's one product id. */
const FILE_PRODUCT = 0xc124;

/**
 * Each model as the stand in plays it: the skin its identity file states and the release word it enumerates with,
 * which on a Harmony 300 names the family's base skin, 78, rather than its own, `reference/remotes/harmony-300/usb.md`;
 * and the label of the library's unit of it.
 */
export const FILE_MODELS = {
  'Harmony 300': { skin: 0x4f, release: 0x1078, label: 'h300' },
  'Harmony 350': { skin: 0x68, release: 0x1104, label: 'h350' },
} as const;

export type FileModel = keyof typeof FILE_MODELS;

export interface FileScenario {
  /** Which model is on the cable and synced: a Harmony 350 unless given. */
  readonly model?: FileModel;
  /** The document's model, where it is another than the remote's. */
  readonly documentModel?: FileModel;
  readonly commit?: boolean;
  /** Which keeper: the bench's unit of the library's list, the default; a user's own by its record; or a flash one. */
  readonly keeper?: 'file' | 'adopted-file' | 'compiled';
  /** The label the bench keeper names; the library's unit of the model unless given. */
  readonly label?: string;
  /** Which unit is on the cable when it is synced, by the seed of its identity: 1, the recorded one, unless given. */
  readonly onCable?: number;
  /**
   * What the remote holds when it is synced: the backup, the default; a configuration nobody holds a copy of; or
   * nothing whole, as a write that stopped part way leaves it.
   */
  readonly remoteHolds?: 'backup' | 'other' | 'partial';
  /** The firmware build the identity file states when it is synced; 1.4.0, the build read, unless given. */
  readonly remoteFirmware?: string;
  /** The firmware build the record states, changed after the adoption. */
  readonly recordFirmware?: string;
  /**
   * The remote is in safe mode when it is synced: its identity file states what a Harmony 300's safe mode 1.2 states,
   * `fw_type 0x04`, `fw_ver 1.2.0` and skin 78, the family's base skin, whatever the unit's own skin.
   */
  readonly safeMode?: boolean;
  /** One character of the stored record's backup changed, as storage that damaged it would. */
  readonly damaged?: boolean;
  /** The remote answers nothing, from the first request. */
  readonly silent?: boolean;
  /** The remote stops answering once this many write commands have been answered. */
  readonly answersChunks?: number;
  /** A byte of the file flipped as it is written, so it reads back otherwise. */
  readonly corruptAt?: number;
  /** The remote refuses the reboot. */
  readonly rebootFails?: boolean;
  /**
   * What a sync through a record does with a remote that differs from it, `SyncRequest.whenTheRemoteDiffers`: stop,
   * the default, unless given.
   */
  readonly whenTheRemoteDiffers?: 'stop' | 'write';
  /** `SyncRequest.force` and `SyncRequest.noBackup`, for an adopted keeper; neither unless given. */
  readonly force?: boolean;
  readonly noBackup?: boolean;
  /** Ask for a stop: before the sync starts, or at the event that enters a phase. */
  readonly stopAt?: 'start' | 'build' | 'backup' | 'write';
  /** The observer throws on every event. */
  readonly observerThrows?: boolean;
  /**
   * After the first sync, a second one through an adopted keeper: `same`, the same document at the same moment
   * through the record the first returned; `later`, at a later moment through it; `stale`, at a later moment through
   * the record the first was given. For a bench keeper, any of them is the same sync again.
   */
  readonly then?: 'same' | 'later' | 'stale';
}

export interface FileRun {
  /** The events as short words, in order. */
  readonly words: string[];
  readonly outcome: SyncOutcome;
  readonly second?: { readonly words: string[]; readonly outcome: SyncOutcome };
  /** The words of every attention event. */
  readonly told: string[];
  /** The record the sync was given, after its JSON round trip, for an adopted keeper. */
  readonly given?: AdoptionRecord;
  readonly lines: readonly string[];
  /** How many times the keeper's open was called, and its keep. */
  readonly opened: number;
  readonly kept: number;
  /** The last record the first sync handed its keeper beside the configuration, where it handed one. */
  readonly keptRecord?: AdoptionRecord;
  /** Whether the remote's file was erased by an open for writing, and whether it was rebooted. */
  readonly erased: boolean;
  readonly rebooted: boolean;
  /** The first two bytes of every report the remote was sent, service and command. */
  readonly sent: string[];
  /** Whether the remote ends holding the first sync's build, and whether its flash is as it was when synced. */
  readonly holdsTheBuild: boolean;
  readonly unchanged: boolean;
  /** Whether the record the last sync returned states what the remote holds at the end. */
  readonly recordMatchesTheRemote: boolean;
}

const wordsOf = (events: readonly SyncEvent[]): string[] => events.map((event) => (event.kind === 'phase' ? event.phase
  : event.kind === 'progress' ? `${event.phase} ${event.done}/${event.total}`
    : event.kind === 'attention' ? `! ${event.attention}`
      : `= ${event.outcome.result}`));

/** A model's identity file as the stand in serves it, with the software type where one is given. */
function sysinfoOf(skin: number, firmware: string, type?: number): string {
  const typed = type === undefined ? '' : `fw_type 0x${type.toString(16).padStart(2, '0')}\n`;
  return `arch 0x10\nskin 0x${skin.toString(16)}\nfw_ver ${firmware}\n${typed}link_packet_length 64\n`;
}

/** What a Harmony 300's safe mode 1.2 states in its identity file: software type 4, its own version, skin 78. */
const SAFE_MODE_300 = { skin: 0x4e, firmware: '1.2.0', type: 4 } as const;

/** The configuration a document builds at a moment, whole, its end marker included. */
function buildOf(document: Recipe, builtAt: string): Uint8Array {
  const built = buildFromRecipe(document, { builtAt });
  if (built.kind !== 'configuration') throw new Error(`the ${document.model.name} built no configuration`);
  return built.bytes;
}

export async function runFileSync(scenario: FileScenario): Promise<FileRun> {

  const modelName = scenario.model ?? 'Harmony 350';
  const model = FILE_MODELS[modelName];
  const plain = emptySetup({ name: modelName });
  const document = emptySetup({ name: scenario.documentModel ?? modelName });
  const held = buildOf(plain, HELD_AT);
  const built = (scenario.documentModel ?? modelName) === modelName ? buildOf(document, BUILT_AT) : held;
  const other = buildOf(plain, LATER_AT);

  // Adopted, where the keeper is a record, off a stand in holding what the remote holds before anything changed.
  let given: AdoptionRecord | undefined;
  if (scenario.keeper === 'adopted-file') {
    const adopting = new FakeFileRemote({ sysinfo: sysinfoOf(model.skin, '1.4.0'), guid: identityFor(1), usercfg: held });
    given = readAdoptionRecord(JSON.parse(JSON.stringify(await adoptFileBasedRemote(guardFileProtocol(adopting)))));
    if (scenario.recordFirmware !== undefined) given = { ...given, firmware: scenario.recordFirmware };
    if (scenario.damaged === true) {
      const text = given.backup.base64;
      const at = Math.floor(text.length / 2);
      given = { ...given, backup: { ...given.backup, base64: `${text.slice(0, at)}${text[at] === 'A' ? 'B' : 'A'}${text.slice(at + 1)}` } };
    }
  }

  // What the remote holds when it is synced: the backup, another configuration whole, or the start of one, its header
  // stating a length the rest does not fill, as a write that stopped part way leaves it.
  const holds = scenario.remoteHolds === 'other' ? other
    : scenario.remoteHolds === 'partial' ? held.subarray(0, 200)
      : held;
  const options: FakeFileRemoteOptions = {
    sysinfo: scenario.safeMode === true
      ? sysinfoOf(SAFE_MODE_300.skin, SAFE_MODE_300.firmware, SAFE_MODE_300.type)
      : sysinfoOf(model.skin, scenario.remoteFirmware ?? '1.4.0'),
    guid: identityFor(scenario.onCable ?? 1),
    usercfg: holds,
    ...(scenario.corruptAt === undefined ? {} : { corruptAt: scenario.corruptAt }),
    ...(scenario.silent === undefined ? {} : { silent: scenario.silent }),
    ...(scenario.answersChunks === undefined ? {} : { answersChunks: scenario.answersChunks }),
    ...(scenario.rebootFails === undefined ? {} : { rebootFails: scenario.rebootFails }),
  };
  const remote = new FakeFileRemote(options);
  const before = Uint8Array.from(remote.flash);

  const found: FoundRemote = {
    vendorId: 0x046d, productId: FILE_PRODUCT, path: undefined, product: 'Harmony Remote', manufacturer: 'Logitech',
    release: model.release,
  };
  const lines: string[] = [];
  let opened = 0;
  let kept = 0;
  let keptRecord: AdoptionRecord | undefined;
  const open = async (): Promise<ReturnType<typeof guardFileProtocol>> => {
    opened += 1;
    return guardFileProtocol(remote);
  };
  const keep = (_configuration: Uint8Array, record?: AdoptionRecord): void => {
    kept += 1;
    if (record !== undefined) keptRecord = record;
  };

  const keeperFor = (record: AdoptionRecord | undefined): RemoteKeeper => {
    if (scenario.keeper === 'compiled') {
      return {
        kind: 'compiled',
        units: [],
        records: { text: () => undefined, where: () => 'nowhere' },
        region: { name: 'a region', bytes: new Uint8Array(0) },
        keep,
      };
    }
    if (scenario.keeper === 'adopted-file') return { kind: 'adopted-file', record: record!, keep, open };
    const label = scenario.label ?? model.label;
    return {
      kind: 'file',
      unit: { label, record: `units/${label}.txt` },
      permittedUnit: identityFor(1),
      backup: held,
      keep,
      open,
    };
  };

  const once = async (
    record: AdoptionRecord | undefined,
    builtAt: string,
  ): Promise<{ words: string[]; outcome: SyncOutcome; told: string[] }> => {
    const events: SyncEvent[] = [];
    const stop = new AbortController();
    if (scenario.stopAt === 'start') stop.abort();
    const outcome = await syncDocument({
      document,
      remote: { kind: 'attached', found, keeper: keeperFor(record) },
      sources: { builtAt },
      commit: scenario.commit ?? false,
      ...(scenario.whenTheRemoteDiffers === undefined ? {} : { whenTheRemoteDiffers: scenario.whenTheRemoteDiffers }),
      ...(scenario.force === undefined ? {} : { force: scenario.force }),
      ...(scenario.noBackup === undefined ? {} : { noBackup: scenario.noBackup }),
      onEvent: (event) => {
        events.push(event);
        if (event.kind === 'phase' && event.phase === scenario.stopAt) stop.abort();
        if (scenario.observerThrows === true) throw new Error('the screen failed');
      },
      journal: (line) => lines.push(line),
      stop: stop.signal,
    });
    return {
      words: wordsOf(events),
      outcome,
      told: events.flatMap((event) => (event.kind === 'attention' ? [event.message] : [])),
    };
  };

  const first = await once(given, BUILT_AT);
  const firstKept = keptRecord;
  const next = scenario.then === undefined ? undefined
    : scenario.then === 'stale' ? await once(given, LATER_AT)
      : await once(first.outcome.record ?? given, scenario.then === 'same' ? BUILT_AT : LATER_AT);

  // The record the application would keep at the end: the last sync's.
  const returned = (next ?? first).outcome.record;
  const now = remote.servedConfiguration();
  const recordMatchesTheRemote = returned !== undefined && (() => {
    const stated = bytesOfContent(heldBy(returned));
    return stated.length === now.length + 4 && now.every((b, i) => b === stated[i]);
  })();

  return {
    ...first,
    ...(next === undefined ? {} : { second: next }),
    ...(given === undefined ? {} : { given }),
    lines,
    opened,
    kept,
    ...(firstKept === undefined ? {} : { keptRecord: firstKept }),
    erased: remote.erased,
    rebooted: remote.rebooted,
    sent: remote.sent.map((r) => [...r.subarray(0, 2)].map((b) => b.toString(16).padStart(2, '0')).join(' ')),
    holdsTheBuild: remote.flash.subarray(0, built.length).every((b, i) => b === built[i]),
    unchanged: remote.flash.every((b, i) => b === before[i]),
    recordMatchesTheRemote,
  };

}

/**
 * Several runs in one process of their own with the file write's two flags set and the cable refused, which is how a
 * test commits: the rails read the flags once, as they load, so the test's own process, which has neither, cannot.
 */
export function runFileSyncCommittedAll(scenarios: readonly FileScenario[]): FileRun[] {
  const out = execFileSync(process.execPath, [fileURLToPath(import.meta.url)], {
    input: JSON.stringify(scenarios),
    // Every other `HARMONY_*` switch dropped, and only the file write's two flags set, `no-hardware.ts`.
    env: standInEnvironment(FILE_FLAGS),
    encoding: 'utf8',
    maxBuffer: 1 << 28,
  });
  return JSON.parse(out) as FileRun[];
}

async function main(): Promise<void> {
  // Nothing in this process may reach the cable: `node-hid` refused before anything runs, and the process failed at
  // its end if anything asked for it, `no-hardware.ts`.
  const cable = refuseTheCable();
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  const asked = JSON.parse(Buffer.concat(chunks).toString('utf8')) as FileScenario[];
  const runs: FileRun[] = [];
  for (const scenario of asked) runs.push(await runFileSync(scenario));
  failIfTheCableWasAsked(cable);
  process.stdout.write(JSON.stringify(runs));
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
    process.exit(1);
  });
}
