/**
 * One sync of a document to a user's own remote through its adoption record, against the pretend remote
 * of the compiled families, for `sync-adopted.test.ts`.
 *
 * **What it sets up, with no lab and no remote.** The flash of a Harmony One, 600, 650 or 700 holding the model's
 * empty setup built at one moment, with a block of remains above it and a pattern everywhere else; the remote adopted
 * off that flash by `adoptRemote`, as an application adopts one, so the record holds the whole region a write may
 * reach; the record put through JSON and read back, as an application stores it; then, as a scenario says, the record
 * or the remote changed, and the document synced through the record.
 * The identities are made up, `identityFor`. The rails are real: the stand in asserts each rail its `HarmonyRemote`
 * counterpart asserts, `fake-classic-remote.ts`.
 *
 * **Why a file of its own**, as `sync-attached-run.ts` is: a committed write is refused unless the two write flags are
 * in the environment, which the rails read as they load, so a run that commits is a process of its own with them set.
 * Imported, it is the same run in the test's own process, where neither flag is set.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { buildFromRecipe, parse, recipe, type Recipe } from '@freeharmony-sdk/config/node';
import { CLOCK_RECORD_SLOT, TRAILER_CHECKSUM_OFFSET, trailerChecksum } from '@freeharmony-sdk/config/internal';
import type { FoundRemote, HarmonyRemote } from '@freeharmony-sdk/usb';
import { CONFIG_REGION_BASE, ERASE_BLOCK_SIZE } from '@freeharmony-sdk/usb/rails';
import { builtOnce } from '@freeharmony-sdk/testkit/build-cache';
import { NOMINAL_FLASH_SIZE } from '@freeharmony-sdk/usb/write';

import { adoptRemote, readAdoptionRecord, type AdoptionRecord } from '../../src/adopt.ts';
import { bytesOfContent, heldBy } from '../../src/adoption.ts';
import { profileFor } from '../../src/index.ts';
import { ONE_ARCHITECTURE, oneDataMemoryAtStart } from '../../src/livesettings.ts';
import { syncDocument, type SyncEvent, type SyncOutcome } from '../../src/write.ts';
import { FakeClassicRemote, identityFor } from './fake-classic-remote.ts';
import { failIfTheCableWasAsked, refuseTheCable, standInEnvironment } from './no-hardware.ts';
import { BUILT_AT, HELD_AT, SYNC_MODELS } from './sync-attached-run.ts';

/** A moment after `BUILT_AT`, for a second sync that writes again. */
export const LATER_AT = '2026-11-15T09:00:00';

export interface AdoptedScenario {
  /** Which model is on the cable and synced: a Harmony One unless given. */
  readonly model?: keyof typeof SYNC_MODELS;
  readonly commit?: boolean;
  /** Which unit is on the cable when it is synced: 1, the unit adopted, unless given. */
  readonly onCable?: number;
  /** The firmware build the remote reports when it is synced, as the version block packs it; the adopted one's unless given. */
  readonly remoteFirmware?: number;
  /** The flash part's id the remote reports when it is synced, manufacturer first; its bench unit's unless given. */
  readonly remoteFlash?: readonly [number, number];
  /** The firmware build the record states, changed after the adoption. */
  readonly recordFirmware?: string;
  /**
   * A byte of the remote changed after the adoption: `untouched`, in a block of the configuration the remote holds that
   * the write leaves alone; `written`, in the configuration's first block, which the write erases; `remains`, in the
   * block of remains past the configuration, which the write leaves alone and a sync does not compare; and three that
   * leave a configuration the remote's own start check passes, each of what the fast path reads: `stamp`, base slot
   * 3's clock record restamped a minute on; `checksum`, the trailer checksum's stored word alone; `covered`, a byte in
   * a block the write leaves alone, with the trailer checksum recomputed over it, as a program that changed the
   * configuration and saved it properly would leave it, but keeping its stamp; and `pastTheBuild`, with the test setup
   * held and the empty setup synced, a byte of the held configuration just past where the build ends, in the build's
   * last block, with the checksum recomputed as for `covered`, so a write lands in the block that holds it and leaves
   * it past its own configuration.
   */
  readonly changedAt?:
    | 'untouched'
    | 'written'
    | 'remains'
    | 'stamp'
    | 'checksum'
    | 'covered'
    | 'pastTheBuild';
  /**
   * The checks a sync through the record makes, `SyncRequest.checks`: the full sequence unless given, which every
   * scenario written before the fast path was, so each states what the full sequence does.
   */
  readonly checks?: 'full' | 'fast';
  /**
   * What a sync through the record does with a remote that differs from it on the fast path,
   * `SyncRequest.whenTheRemoteDiffers`: stop, the default, unless given.
   */
  readonly whenTheRemoteDiffers?: 'stop' | 'write';
  /**
   * A remote that differs from its record read again as the record's backup and then synced, `SyncRequest.force`; and
   * nothing compared and no backup read, `SyncRequest.noBackup`. Neither unless given.
   */
  readonly force?: boolean;
  readonly noBackup?: boolean;
  /** One character of the stored record's backup changed, as storage that damaged it would. */
  readonly damaged?: boolean;
  /** The document synced is a Harmony Touch's, for a keeper that holds an adoption record. */
  readonly touchDocument?: boolean;
  /**
   * After the first sync, a second one: `same`, the same document at the same moment through the record the first
   * returned; `later`, at a later moment through that record; `stale`, at a later moment through the record the first
   * was given, which no longer says what the remote holds; `kept`, at a later moment through the record the first
   * handed its keeper before it opened anything.
   */
  readonly then?: 'same' | 'later' | 'stale' | 'kept';
  /**
   * After the second sync, a third: the same document at the second's moment through the record the second returned,
   * so whether that record says what the remote holds is asked of the remote.
   */
  readonly third?: boolean;
  /**
   * The document of the first sync and of the second: the model's empty setup unless given, or, on a Harmony One or a
   * Harmony 650, the SDK's test setup of it, `one-test.json` or `h650-test.json`, whose configuration is longer than
   * the empty one by several blocks, so a write of it grows past the configuration the remote held, and a write of the
   * empty one after it is shorter.
   */
  readonly firstDocument?: 'empty' | 'test-setup';
  readonly secondDocument?: 'empty' | 'test-setup';
  /**
   * The document whose configuration the remote holds when it is adopted, built at an earlier moment: the model's empty
   * setup unless given, or its test setup, so a sync of the test setup is the same document written again later.
   */
  readonly heldDocument?: 'empty' | 'test-setup';
  /** Fail the nth flash write of the first sync, counted from 1, as a pulled cable would. */
  readonly failWrite?: number;
  /**
   * The nth flash write of the first sync, counted from 1, lands with the first byte it should program left erased, as a
   * write the flash did not take: the command is answered, and only a read back of the range finds it.
   */
  readonly badWrite?: number;
  /** The record's copy has its first block's header damaged, so its configuration's length cannot be read off it. */
  readonly headerUnreadable?: boolean;
  /**
   * The document synced is the empty setup of the model's other printing, its regional twin, `TWIN_SKINS`: a "Harmony
   * One EMEA" of skin 59 through the record of a Harmony One that reports 54.
   */
  readonly twinDocument?: boolean;
}

/** The other printing of each model's remote, as the model table names them: Logitech's name and the skin. */
const TWIN_SKINS: Readonly<Partial<Record<keyof typeof SYNC_MODELS, { readonly name: string; readonly skin: number }>>> = {
  'Harmony One': { name: 'Harmony One EMEA', skin: 59 },
  'Harmony 600': { name: 'Harmony 600 EMEA', skin: 73 },
  'Harmony 650': { name: 'Harmony 650 EMEA', skin: 74 },
  'Harmony 700': { name: 'Harmony 700 EMEA', skin: 69 },
};

export interface AdoptedRun {
  /** The events as short words, in order. */
  readonly words: string[];
  readonly outcome: SyncOutcome;
  readonly second?: { readonly words: string[]; readonly outcome: SyncOutcome };
  readonly third?: { readonly words: string[]; readonly outcome: SyncOutcome };
  /**
   * Whether every record the syncs returned, and the one the first handed its keeper, holds the backup of the record
   * the first was given, as it was stored: a sync takes no backup of its own, so none of them carries another.
   */
  readonly keptTheBackup: boolean;
  /** The record the sync was given, after its JSON round trip. */
  readonly given: AdoptionRecord;
  /** The stand in's calls, consecutive reads folded, of the syncs and not of the adoption. */
  readonly calls: string[];
  readonly lines: readonly string[];
  readonly opened: number;
  readonly kept: number;
  /** The record the first sync handed its keeper before it opened anything, where it handed one. */
  readonly keptRecord?: AdoptionRecord;
  /**
   * Whether the last record the first sync handed its keeper, and the record it returned, each hold as their backup
   * the region the remote held when it was synced, as a sync asked to force a remote that differs takes it.
   */
  readonly keptTheRemotesRegion: boolean;
  readonly returnedTheRemotesRegion: boolean;
  /** How many bytes the first sync read off the flash before its write phase, from the open to the first erase. */
  readonly beforeWriteBytes: number;
  /** Whether the remote ends holding the first sync's build, and whether its flash is as it was when synced. */
  readonly holdsTheBuild: boolean;
  readonly unchanged: boolean;
  /** Whether the record the last sync returned states what the remote's region holds at the end. */
  readonly recordMatchesTheRemote: boolean;
  /** How many erase blocks the configuration the remote held when synced takes, and how many of them the write erases. */
  readonly heldBlocks: number;
  readonly erasedBlocks: number;
  /** How many erase blocks the empty setup's build at `BUILT_AT` takes, the first sync's unless another document is given. */
  readonly builtBlocks: number;
  /** Whether the remote ends holding the last sync's build, from its base. */
  readonly holdsTheLastBuild: boolean;
  /** Whether the second sync, where there is one, left the remote as the first left it. */
  readonly secondLeftAsItWas: boolean;
  /** The skin the configuration on the remote states at the end, read off its architecture record. */
  readonly statedSkin: number | undefined;
  /** How many bytes the syncs read off the remote's flash, and in how many reads. */
  readonly bytesRead: number;
  readonly readCount: number;
  /**
   * How many bytes the first sync read off the flash in its write phase, from its first erase to the read back of the
   * whole configuration: the reads around each erase and each block's own read back.
   */
  readonly writePhaseBytes: number;
  /** How many bytes the first sync read off the flash in its verify phase, after the last block was written. */
  readonly verifyPhaseBytes: number;
  /** The reports the syncs' flash commands put on the cable, sent and answered, `FakeClassicRemote.reports`. */
  readonly flashReports: { readonly sent: number; readonly answered: number };
  /** The blocks the syncs erased, by address, in order. */
  readonly erases: readonly number[];
  /**
   * Of `changedAt: 'pastTheBuild'`, the byte changed: as the remote held it when synced, as the record's copy holds it,
   * and as the remote holds it at the end.
   */
  readonly pastTheBuild?: { readonly synced: number; readonly record: number; readonly after: number };
}

const words = (events: readonly SyncEvent[]): string[] => events.map((event) => (event.kind === 'phase' ? event.phase
  : event.kind === 'progress' ? `${event.phase} ${event.done}/${event.total}`
    : event.kind === 'attention' ? `! ${event.attention}`
      : `= ${event.outcome.result}`));

/** The SDK's reference test setups, by the model each is for: the Harmony One's is the one the guide's examples start from. */
const TEST_SETUPS: Readonly<Partial<Record<keyof typeof SYNC_MODELS, string>>> = {
  'Harmony One': 'one-test.json',
  'Harmony 650': 'h650-test.json',
};

/** The SDK's test setup of a model, from the references. */
function testSetup(model: keyof typeof SYNC_MODELS): Recipe {
  const name = TEST_SETUPS[model];
  if (name === undefined) throw new Error(`no test setup of the ${model} is used here`);
  const file = new URL(`../../../config/test/references/${name}`, import.meta.url);
  return recipe.open(JSON.parse(readFileSync(file, 'utf8')));
}

/** The workspace this file is in, whose code the builds kept here run: four folders above this one. */
const WORKSPACE = fileURLToPath(new URL('../../../../', import.meta.url));

/** The SHA-256 of some bytes as hex, as a record states it. */
const sha256 = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

export async function runAdopted(scenario: AdoptedScenario): Promise<AdoptedRun> {

  const on = SYNC_MODELS[scenario.model ?? 'Harmony One'];
  const base = CONFIG_REGION_BASE[on.architecture]!;
  const blockSize = ERASE_BLOCK_SIZE[on.architecture]!;
  const plain = recipe.create(on.model);
  const documentOf = (which: 'empty' | 'test-setup' | undefined): Recipe => (which === 'test-setup' ? testSetup(scenario.model ?? 'Harmony One') : plain);
  // Built as a sync builds it, stating the number the remote reports. What a scenario holds before its sync and what
  // it is held to afterwards are builds this runner makes beside the sync's own, of a few documents at a few moments,
  // so each is made once and kept, `builtOnce`: a test setup's build takes ten seconds and more, and the runs of one
  // test ask for the same one many times over.
  // Kept under a kind of its own, since what is kept here is the configuration's bytes alone.
  const buildOf = (document: Recipe, builtAt: string): Uint8Array => builtOnce({
    kind: 'configuration-bytes',
    inputs: { document, options: { builtAt, skin: on.model.skin } },
    workspace: WORKSPACE,
    packages: ['base', 'config'],
    build: () => (buildFromRecipe(document, {
      builtAt,
      skin: on.model.skin,
    }) as { bytes: Uint8Array }).bytes,
  });
  const held = buildOf(documentOf(scenario.heldDocument), HELD_AT);
  const built = buildOf(plain, BUILT_AT);

  // The configuration, a block of remains above it, and a pattern everywhere else.
  const region = new Uint8Array((Math.ceil(held.length / blockSize) + 1) * blockSize).fill(0x5a);
  region.set(held, 0);
  const flash = new Uint8Array(NOMINAL_FLASH_SIZE[on.architecture]!).fill(0x3c);
  flash.set(region, base);

  // Adopted as an application adopts it, reaching the block of remains, and stored and read back as JSON.
  const adopting = new FakeClassicRemote({
    architecture: on.architecture, firmware: on.firmware, flash, flashId: on.flash, identity: identityFor(1), skin: on.model.skin,
  });
  const adopted = await adoptRemote(adopting, profileFor(on.product));
  let given = readAdoptionRecord(JSON.parse(JSON.stringify(adopted)));
  // The header's magic damaged in the record's copy and on the remote alike, so the two still agree and only the
  // length of the configuration cannot be read: the compare then has to cover the whole region.
  if (scenario.headerUnreadable === true) {
    const copy = bytesOfContent(given.backup);
    copy[0] = copy[0]! ^ 0xff;
    flash[base] = flash[base]! ^ 0xff;
    given = { ...given, backup: { ...given.backup, base64: Buffer.from(copy).toString('base64'), sha256: sha256(copy) } };
  }
  if (scenario.recordFirmware !== undefined) given = { ...given, firmware: scenario.recordFirmware };
  if (scenario.damaged === true) {
    const text = given.backup.base64;
    const at = Math.floor(text.length / 2);
    given = { ...given, backup: { ...given.backup, base64: `${text.slice(0, at)}${text[at] === 'A' ? 'B' : 'A'}${text.slice(at + 1)}` } };
  }
  // The blocks of the configuration held, and which of them the build differs in, which are the ones a write erases:
  // the same document at two moments differs in its stamps alone.
  const heldBlocks = Math.ceil(held.length / blockSize);
  const erased = new Set<number>();
  for (let at = 0; at < Math.max(held.length, built.length); at += 1) {
    if (held[at] !== built[at]) erased.add(Math.floor(at / blockSize));
  }
  const leftAlone = [...Array(heldBlocks).keys()].find((block) => !erased.has(block));
  if (scenario.changedAt === 'untouched') {
    if (leftAlone === undefined) throw new Error('the build differs in every block of the configuration held, so no block is left alone');
    flash[base + leftAlone * blockSize + 7] = flash[base + leftAlone * blockSize + 7]! ^ 0xa5;
  }
  if (scenario.changedAt === 'written') flash[base + 100] = flash[base + 100]! ^ 0xa5;
  if (scenario.changedAt === 'remains') flash[base + region.length - 7] = flash[base + region.length - 7]! ^ 0xa5;
  // The three changes a valid configuration can carry, made on the remote's copy of it as a program would leave them.
  const onRemote = flash.subarray(base, base + held.length);
  if (scenario.changedAt === 'stamp') {
    const container = parse(onRemote);
    const at = container.blobOffsetOf(container.sections[CLOCK_RECORD_SLOT]!.address)!;
    // The minute field of the clock record, one on; the checksum recomputed, so the start check still passes.
    onRemote[at + 3] = (onRemote[at + 3]! + 1) % 60;
    restampChecksum(onRemote);
  }
  if (scenario.changedAt === 'checksum') onRemote[held.length - TRAILER_CHECKSUM_OFFSET] = onRemote[held.length - TRAILER_CHECKSUM_OFFSET]! ^ 0x01;
  if (scenario.changedAt === 'covered') {
    if (leftAlone === undefined) throw new Error('the build differs in every block of the configuration held, so no block is left alone');
    onRemote[leftAlone * blockSize + 7] = onRemote[leftAlone * blockSize + 7]! ^ 0xa5;
    restampChecksum(onRemote);
  }
  // Just past the end of the build, in its last block, inside the configuration held and so under its checksum.
  const pastAt = built.length + 3;
  if (scenario.changedAt === 'pastTheBuild') {
    const sameBlock = Math.floor(pastAt / blockSize) === Math.floor((built.length - 1) / blockSize);
    if (!sameBlock || pastAt >= held.length - TRAILER_CHECKSUM_OFFSET) {
      throw new Error('the byte past the build is not in its last block inside the configuration held');
    }
    onRemote[pastAt] = onRemote[pastAt]! ^ 0xa5;
    restampChecksum(onRemote);
  }
  // What the remote holds when it is synced, which a sync that sends nothing leaves as it is.
  const before = Uint8Array.from(flash);

  // A Harmony One's data memory as it holds it right after it started on what it holds, as the pretend remote's is.
  const firmware = scenario.remoteFirmware ?? on.firmware;
  const memory = on.architecture === ONE_ARCHITECTURE
    ? oneDataMemoryAtStart(parse(held), `${firmware >> 4}.${firmware & 0x0f}`)
    : undefined;
  const remote = new FakeClassicRemote({
    architecture: on.architecture,
    firmware,
    flash,
    flashId: scenario.remoteFlash ?? on.flash,
    identity: identityFor(scenario.onCable ?? 1),
    skin: on.model.skin,
    ...(memory === undefined ? {} : { ram: memory }),
  });
  // A Harmony Touch's document goes to the Touch's path, which asks the remote's enumeration first: a Touch's product
  // id and skin 99, so the keeper is what that path refuses.
  const found: FoundRemote = scenario.touchDocument === true
    ? { vendorId: 0x046d, productId: 0xc12b, path: undefined, product: 'Harmony Remote', manufacturer: 'Logitech', release: 0x1099 }
    : { vendorId: 0x046d, productId: on.product, path: undefined, product: 'Harmony Remote', manufacturer: 'Logitech', release: on.release };
  const touch = recipe.create({ name: 'Harmony Touch' });
  // The Harmony 665 has no other printing, so no scenario asks for its twin.
  const twinOf = (): Recipe => {
    const skin = TWIN_SKINS[scenario.model ?? 'Harmony One'];
    if (skin === undefined) throw new Error(`${scenario.model} has no other printing`);
    return recipe.create(skin);
  };
  const firstDocument = scenario.touchDocument === true ? touch
    : scenario.twinDocument === true ? twinOf() : documentOf(scenario.firstDocument);
  const secondDocument = scenario.secondDocument === undefined ? firstDocument : documentOf(scenario.secondDocument);
  // The nth flash write of the first sync fails, as a pulled cable would; the second sync's writes go through.
  let writes = 0;
  let failing = scenario.failWrite !== undefined || scenario.badWrite !== undefined;
  const write = remote.writeFlash.bind(remote);
  remote.writeFlash = async (p, address, data): Promise<void> => {
    writes += 1;
    if (failing && writes === scenario.failWrite) throw new Error('the cable was pulled');
    if (failing && writes === scenario.badWrite) {
      // The first byte that programs anything is left erased: flash only clears bits, so 0xff writes nothing there.
      const landed = Uint8Array.from(data);
      landed[landed.findIndex((b) => b !== 0xff)] = 0xff;
      await write(p, address, landed);
      return;
    }
    await write(p, address, data);
  };
  const erases: number[] = [];
  const erase = remote.eraseFlash.bind(remote);
  remote.eraseFlash = async (p, address): Promise<void> => {
    erases.push(address);
    await erase(p, address);
  };
  const lines: string[] = [];
  // Where the first sync's write phase begins and ends in the remote's reads, by the phases it reports.
  const writePhase: { start?: number; end?: number } = {};
  const verifyPhase: { start?: number; end?: number } = {};
  let opened = 0;
  let kept = 0;
  let keptRecord: AdoptionRecord | undefined;
  let lastKept: AdoptionRecord | undefined;

  const once = async (
    document: Recipe,
    record: AdoptionRecord,
    builtAt: string,
  ): Promise<{ words: string[]; outcome: SyncOutcome }> => {
    const events: SyncEvent[] = [];
    const outcome = await syncDocument({
      document,
      remote: {
        kind: 'attached',
        found,
        keeper: {
          kind: 'adopted',
          record,
          keep: (_configuration, about) => {
            kept += 1;
            keptRecord ??= about;
            lastKept = about;
          },
          open: async () => {
            opened += 1;
            return { remote: remote as unknown as HarmonyRemote, productId: on.product };
          },
        },
      },
      sources: { builtAt },
      commit: scenario.commit ?? false,
      checks: scenario.checks ?? 'full',
      ...(scenario.whenTheRemoteDiffers === undefined ? {} : { whenTheRemoteDiffers: scenario.whenTheRemoteDiffers }),
      ...(scenario.force === undefined ? {} : { force: scenario.force }),
      ...(scenario.noBackup === undefined ? {} : { noBackup: scenario.noBackup }),
      onEvent: (event) => {
        events.push(event);
        if (event.kind === 'phase' && event.phase === 'write') writePhase.start ??= remote.reads.length;
        if (event.kind === 'phase' && event.phase === 'verify') writePhase.end ??= remote.reads.length;
        if (event.kind === 'phase' && event.phase === 'verify') verifyPhase.start ??= remote.reads.length;
        if (event.kind === 'phase' && event.phase === 'restart') verifyPhase.end ??= remote.reads.length;
      },
      journal: (line) => lines.push(line),
    });
    return { words: words(events), outcome };
  };

  const first = await once(firstDocument, given, BUILT_AT);
  const firstKept = lastKept;
  failing = false;
  const afterFirst = Uint8Array.from(flash);
  const secondAt = scenario.then === 'same' ? BUILT_AT : LATER_AT;
  // The record the second sync goes through: the one the first returned, the one it was given, `stale`, or the one
  // it handed its keeper before it opened anything, `kept`, as an application that did not live to see the outcome has.
  const through = scenario.then === 'stale' ? given : scenario.then === 'kept' ? keptRecord! : first.outcome.record!;
  const handed = keptRecord;
  const nextAt = scenario.then === 'stale' ? LATER_AT : secondAt;
  const next = scenario.then === undefined ? undefined
    : await once(secondDocument, through, nextAt);
  const third = next === undefined || scenario.third !== true ? undefined
    : await once(secondDocument, next.outcome.record!, nextAt);
  // A record that states the moment of a write not yet whole is built at that moment, whatever moment was given.
  const lastBuild = scenario.touchDocument === true ? built
    : next === undefined ? buildOf(firstDocument, BUILT_AT) : buildOf(secondDocument, through.builtAt ?? secondAt);

  // The record the application would keep at the end: the last sync's.
  const returned = (third ?? next ?? first).outcome.record;
  // Every record a sync returned or handed its keeper, each against the backup of the record the first was given.
  const records = [first, next, third]
    .map((run) => run?.outcome.record)
    .concat(keptRecord)
    .filter((record) => record !== undefined);
  const backupGiven = JSON.stringify(given.backup);
  const now = flash.subarray(base, base + bytesOfContent(adopted.backup).length);
  // The region the remote held when it was synced, which a forced sync takes as the record's backup.
  const synced = before.subarray(base, base + bytesOfContent(adopted.backup).length);
  const holdsSynced = (record: AdoptionRecord | undefined): boolean => record !== undefined
    && bytesOfContent(record.backup).length === synced.length
    && bytesOfContent(record.backup).every((b, i) => b === synced[i]);
  return {
    ...first,
    ...(next === undefined ? {} : { second: next }),
    ...(third === undefined ? {} : { third }),
    keptTheBackup: records.every((record) => JSON.stringify(record.backup) === backupGiven),
    given,
    calls: remote.calls,
    lines,
    opened,
    kept,
    ...(handed === undefined ? {} : { keptRecord: handed }),
    keptTheRemotesRegion: holdsSynced(firstKept),
    returnedTheRemotesRegion: holdsSynced(first.outcome.record),
    beforeWriteBytes: remote.reads
      .slice(0, writePhase.start ?? remote.reads.length)
      .reduce((n, read) => n + read.count, 0),
    holdsTheBuild: flash.subarray(base, base + built.length).every((b, i) => b === built[i]),
    unchanged: flash.every((b, i) => b === before[i]),
    recordMatchesTheRemote: returned !== undefined && bytesOfContent(heldBy(returned)).every((b, i) => b === now[i]),
    heldBlocks,
    erasedBlocks: erased.size,
    builtBlocks: Math.ceil(built.length / blockSize),
    holdsTheLastBuild: flash.subarray(base, base + lastBuild.length).every((b, i) => b === lastBuild[i]),
    secondLeftAsItWas: flash.every((b, i) => b === afterFirst[i]),
    statedSkin: statedSkinOf(flash.subarray(base)),
    bytesRead: remote.reads.reduce((n, read) => n + read.count, 0),
    readCount: remote.reads.length,
    writePhaseBytes: writePhase.start === undefined ? 0 : remote.reads
      .slice(writePhase.start, writePhase.end ?? remote.reads.length)
      .reduce((n, read) => n + read.count, 0),
    verifyPhaseBytes: verifyPhase.start === undefined ? 0 : remote.reads
      .slice(verifyPhase.start, verifyPhase.end ?? remote.reads.length)
      .reduce((n, read) => n + read.count, 0),
    erases,
    flashReports: { ...remote.reports },
    ...(scenario.changedAt !== 'pastTheBuild' ? {} : {
      pastTheBuild: {
        synced: before[base + pastAt]!,
        record: bytesOfContent(given.backup)[pastAt]!,
        after: flash[base + pastAt]!,
      },
    }),
  };

}

/** A configuration's stored trailer checksum written over with what its bytes give, as a program that saves one does. */
function restampChecksum(configuration: Uint8Array): void {
  const sum = trailerChecksum(configuration);
  configuration[configuration.length - TRAILER_CHECKSUM_OFFSET] = sum & 0xff;
  configuration[configuration.length - TRAILER_CHECKSUM_OFFSET + 1] = sum >> 8;
}

/** The skin the configuration at the start of `region` states, the low byte of its version word, or undefined. */
function statedSkinOf(region: Uint8Array): number | undefined {
  try {
    const word = parse(region).versionWord;
    return word === undefined ? undefined : word & 0xff;
  } catch {
    return undefined;
  }
}

/**
 * Several runs in one process of their own with the two write flags set, which is how a test commits: the rails read
 * the flags once, as they load, so the test's own process, which has neither, cannot.
 */
export function runAdoptedCommitted(scenarios: readonly AdoptedScenario[]): AdoptedRun[] {
  const out = execFileSync(process.execPath, [fileURLToPath(import.meta.url)], {
    input: JSON.stringify(scenarios),
    // Every other `HARMONY_*` switch dropped, and only the two write flags set, `no-hardware.ts`.
    env: standInEnvironment(),
    encoding: 'utf8',
    maxBuffer: 1 << 28,
  });
  return JSON.parse(out) as AdoptedRun[];
}

async function main(): Promise<void> {
  // Nothing in this process may reach the cable: `node-hid` refused before anything runs, and the process failed
  // at its end if anything asked for it, `no-hardware.ts`.
  const cable = refuseTheCable();
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  const asked = JSON.parse(Buffer.concat(chunks).toString('utf8')) as AdoptedScenario[];
  const runs: AdoptedRun[] = [];
  for (const scenario of asked) runs.push(await runAdopted(scenario));
  failIfTheCableWasAsked(cable);
  process.stdout.write(JSON.stringify(runs));
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
    process.exit(1);
  });
}
