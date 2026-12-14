/**
 * One sync of a document to a remote with no record of it, `UnrecordedKeeper`, against the pretend remote of the
 * compiled families, for `sync-unrecorded.test.ts`.
 *
 * **What it sets up, with no lab and no remote.** The flash of a Harmony One, 600, 650, 665 or 700 holding the model's
 * empty setup built at an earlier moment, a block of remains above it and a pattern everywhere else; no adoption, no
 * region read and no unit record; then the model's empty setup synced at a later moment, so the two differ in their
 * stamps. The identities are made up, `identityFor`. The rails are real: the stand in asserts each rail its
 * `HarmonyRemote` counterpart asserts, `fake-classic-remote.ts`.
 *
 * **Why a file of its own**, as `sync-adopted-run.ts` is: a committed write is refused unless the two write flags are
 * in the environment, which the rails read as they load, so a run that commits is a process of its own with them set.
 * Imported, it is the same run in the test's own process, where neither flag is set.
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { buildFromRecipe, type Recipe } from '@freeharmony-sdk/config/node';
import { builtOnce } from '@freeharmony-sdk/testkit/build-cache';
import { IDENTITY_BYTES } from '@freeharmony-sdk/usb/internal';
import type { FoundRemote, HarmonyRemote } from '@freeharmony-sdk/usb';
import { CONFIG_REGION_BASE, ERASE_BLOCK_SIZE, WRITABLE_CEILING } from '@freeharmony-sdk/usb/rails';
import { NOMINAL_FLASH_SIZE } from '@freeharmony-sdk/usb/write';

import { bytesOfContent, readAdoptionRecord, type AdoptionRecord } from '../../src/adoption.ts';
import { syncDocument, type SyncEvent, type SyncOutcome } from '../../src/write.ts';
import { FakeClassicRemote, identityFor } from './fake-classic-remote.ts';
import { failIfTheCableWasAsked, refuseTheCable, standInEnvironment } from './no-hardware.ts';
import { BUILT_AT, HELD_AT, SYNC_MODELS, emptySetup } from './sync-attached-run.ts';
import { LATER_AT } from './sync-adopted-run.ts';

export interface UnrecordedScenario {
  /** The model of the document, and of the remote on the cable unless `remoteSkin` says otherwise: a Harmony 600 unless given. */
  readonly model?: keyof typeof SYNC_MODELS;
  readonly commit?: boolean;
  /**
   * The skin the remote's version block states, another model's on the same architecture, while it enumerates as the
   * document's model: so the sync's check by the enumeration passes, and the write's own check on the cable is asked.
   */
  readonly remoteSkin?: number;
  /** The remote enumerates with this skin as well, so the sync refuses it before anything is opened. */
  readonly enumeratedSkin?: number;
  /** The firmware build the remote reports, as the version block packs it; its model's own unless given. */
  readonly remoteFirmware?: number;
  /** The remote answers as its safe mode does, software type 4. */
  readonly safeMode?: boolean;
  /** The remote's identity block carries no per unit value, its fields filler. */
  readonly fillerIdentity?: boolean;
  /** The keeper asks for a record of what the remote holds once written, `UnrecordedKeeper.record`. */
  readonly record?: boolean;
  /** After the first sync, a second one at a later moment through the record it returned, as `AdoptedKeeper`. */
  readonly thenThroughTheRecord?: boolean;
  /** After the first sync, the same document at the same moment with no record again. */
  readonly thenAgain?: boolean;
}

export interface UnrecordedRun {
  /** The events as short words, in order. */
  readonly words: string[];
  readonly outcome: SyncOutcome;
  readonly second?: { readonly words: string[]; readonly outcome: SyncOutcome };
  /** The stand in's calls, consecutive reads folded. */
  readonly calls: string[];
  readonly lines: readonly string[];
  readonly opened: number;
  readonly kept: number;
  /** Whether the remote ends holding the build, and whether its flash is as it was when synced. */
  readonly holdsTheBuild: boolean;
  readonly unchanged: boolean;
  /** Whether every byte outside the blocks the first sync erased is as it was when synced. */
  readonly outsideTheErasesUnchanged: boolean;
  /** The blocks the first sync erased, by address, in order. */
  readonly erases: readonly number[];
  /** The blocks the configuration the remote held and the build each take, and the blocks the two differ in. */
  readonly heldBlocks: number;
  readonly builtBlocks: number;
  readonly differingBlocks: readonly number[];
  /** The flash reads of the first sync before its first erase, each by its address and count, in order. */
  readonly readsBeforeTheErase: readonly { readonly address: number; readonly count: number }[];
  /** The region a write may reach, in bytes, and where it starts. */
  readonly room: number;
  readonly base: number;
  readonly blockSize: number;
  /** Whether the record the first sync returned reads back as a stored one does, and states what the remote holds. */
  readonly recordReadsBack: boolean;
  readonly recordMatchesTheRemote: boolean;
  readonly record?: AdoptionRecord;
}

const words = (events: readonly SyncEvent[]): string[] => events.map((event) => (event.kind === 'phase' ? event.phase
  : event.kind === 'progress' ? `${event.phase} ${event.done}/${event.total}`
    : event.kind === 'attention' ? `! ${event.attention}`
      : `= ${event.outcome.result}`));

/** The workspace this file is in, whose code the builds kept here run: four folders above this one. */
const WORKSPACE = fileURLToPath(new URL('../../../../', import.meta.url));

/** The word a remote of `skin` enumerates with: `1000 + skin` in binary coded decimal, as `skinId` reads it back. */
function bcdOfSkin(skin: number): number {
  return Number.parseInt(String(1000 + skin), 16);
}

export async function runUnrecorded(scenario: UnrecordedScenario): Promise<UnrecordedRun> {

  const on = SYNC_MODELS[scenario.model ?? 'Harmony 600'];
  const base = CONFIG_REGION_BASE[on.architecture]!;
  const blockSize = ERASE_BLOCK_SIZE[on.architecture]!;
  const room = WRITABLE_CEILING[on.architecture]! - base;
  const document = emptySetup(on.model);

  // Built as a sync builds it, stating the number the remote reports, once per document and moment, `builtOnce`.
  const buildOf = (setup: Recipe, builtAt: string): Uint8Array => builtOnce({
    kind: 'configuration-bytes',
    inputs: { document: setup, options: { builtAt, skin: on.model.skin } },
    workspace: WORKSPACE,
    packages: ['base', 'config'],
    build: () => (buildFromRecipe(setup, {
      builtAt,
      skin: on.model.skin,
    }) as { bytes: Uint8Array }).bytes,
  });
  const held = buildOf(document, HELD_AT);
  const built = buildOf(document, BUILT_AT);

  // The configuration, a block of remains above it, and a pattern everywhere else.
  const region = new Uint8Array((Math.ceil(held.length / blockSize) + 1) * blockSize).fill(0x5a);
  region.set(held, 0);
  const flash = new Uint8Array(NOMINAL_FLASH_SIZE[on.architecture]!).fill(0x3c);
  flash.set(region, base);
  const before = Uint8Array.from(flash);

  const differingBlocks: number[] = [];
  for (let at = 0; at < Math.max(held.length, built.length); at += blockSize) {
    const a = flash.subarray(base + at, base + at + blockSize);
    const b = Uint8Array.from(a);
    b.set(built.subarray(at, Math.min(built.length, at + blockSize)), 0);
    if (a.some((byte, k) => byte !== b[k])) differingBlocks.push(base + at);
  }

  const identity = scenario.fillerIdentity === true ? new Uint8Array(IDENTITY_BYTES).fill(0xee) : identityFor(7);
  const remote = new FakeClassicRemote({
    architecture: on.architecture,
    firmware: scenario.remoteFirmware ?? on.firmware,
    flash,
    flashId: on.flash,
    identity,
    skin: scenario.remoteSkin ?? on.model.skin,
    softwareType: scenario.safeMode === true ? 4 : 0,
  });
  const found: FoundRemote = {
    vendorId: 0x046d,
    productId: on.product,
    path: undefined,
    product: 'Harmony Remote',
    manufacturer: 'Logitech',
    release: scenario.enumeratedSkin === undefined ? on.release : bcdOfSkin(scenario.enumeratedSkin),
  };

  const erases: number[] = [];
  let readsAtTheErase: number | undefined;
  const erase = remote.eraseFlash.bind(remote);
  remote.eraseFlash = async (p, address): Promise<void> => {
    readsAtTheErase ??= remote.reads.length;
    erases.push(address);
    await erase(p, address);
  };

  const lines: string[] = [];
  let opened = 0;
  let kept = 0;
  const open = async (): Promise<{ remote: HarmonyRemote; productId: number }> => {
    opened += 1;
    return { remote: remote as unknown as HarmonyRemote, productId: on.product };
  };

  const first = await (async () => {
    const events: SyncEvent[] = [];
    const outcome = await syncDocument({
      document,
      remote: {
        kind: 'attached',
        found,
        keeper: {
          kind: 'unrecorded',
          keep: () => {
            kept += 1;
          },
          ...(scenario.record === true ? { record: true } : {}),
          open,
        },
      },
      sources: { builtAt: BUILT_AT },
      commit: scenario.commit ?? false,
      onEvent: (event) => events.push(event),
      journal: (line) => lines.push(line),
    });
    return { words: words(events), outcome };
  })();

  const readsBeforeTheErase = remote.reads.slice(0, readsAtTheErase ?? remote.reads.length);
  const afterFirst = Uint8Array.from(flash);
  const firstErases = [...erases];

  // The second sync, where asked: through the record the first returned, or with no record again.
  let second: { words: string[]; outcome: SyncOutcome } | undefined;
  if (scenario.thenThroughTheRecord === true || scenario.thenAgain === true) {
    const events: SyncEvent[] = [];
    const record = first.outcome.record;
    if (scenario.thenThroughTheRecord === true && record === undefined) throw new Error('the first sync returned no record');
    const outcome = await syncDocument({
      document,
      remote: {
        kind: 'attached',
        found,
        keeper: scenario.thenThroughTheRecord === true
          ? {
            kind: 'adopted',
            record: record!,
            keep: () => {
              kept += 1;
            },
            open,
          }
          : {
            kind: 'unrecorded',
            keep: () => {
              kept += 1;
            },
            open,
          },
      },
      sources: { builtAt: scenario.thenThroughTheRecord === true ? LATER_AT : BUILT_AT },
      commit: scenario.commit ?? false,
      onEvent: (event) => events.push(event),
      journal: (line) => lines.push(line),
    });
    second = { words: words(events), outcome };
  }

  const erasedBlock = (address: number): boolean => firstErases.some((block) => address >= block && address < block + blockSize);
  const record = first.outcome.record;
  let recordReadsBack = false;
  try {
    if (record !== undefined) readAdoptionRecord(JSON.parse(JSON.stringify(record)));
    recordReadsBack = record !== undefined;
  } catch {
    recordReadsBack = false;
  }
  const atFirst = afterFirst.subarray(base, base + room);

  return {
    ...first,
    ...(second === undefined ? {} : { second }),
    calls: remote.calls,
    lines,
    opened,
    kept,
    holdsTheBuild: flash.subarray(base, base + built.length).every((b, i) => b === built[i]),
    unchanged: flash.every((b, i) => b === before[i]),
    outsideTheErasesUnchanged: afterFirst.every((b, i) => erasedBlock(i) || b === before[i]),
    erases: firstErases,
    heldBlocks: Math.ceil(held.length / blockSize),
    builtBlocks: Math.ceil(built.length / blockSize),
    differingBlocks,
    readsBeforeTheErase,
    room,
    base,
    blockSize,
    recordReadsBack,
    recordMatchesTheRemote: record !== undefined && bytesOfContent(record.backup).every((b, i) => b === atFirst[i]),
    ...(record === undefined ? {} : { record }),
  };

}

/**
 * Several runs in one process of their own with the two write flags set, which is how a test commits: the rails read
 * the flags once, as they load, so the test's own process, which has neither, cannot.
 */
export function runUnrecordedCommitted(scenarios: readonly UnrecordedScenario[]): UnrecordedRun[] {
  const out = execFileSync(process.execPath, [fileURLToPath(import.meta.url)], {
    input: JSON.stringify(scenarios),
    // Every other `HARMONY_*` switch dropped, and only the two write flags set, `no-hardware.ts`.
    env: standInEnvironment(),
    encoding: 'utf8',
    maxBuffer: 1 << 28,
  });
  return JSON.parse(out) as UnrecordedRun[];
}

async function main(): Promise<void> {
  // Nothing in this process may reach the cable: `node-hid` refused before anything runs, and the process failed
  // at its end if anything asked for it, `no-hardware.ts`.
  const cable = refuseTheCable();
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  const asked = JSON.parse(Buffer.concat(chunks).toString('utf8')) as UnrecordedScenario[];
  const runs: UnrecordedRun[] = [];
  for (const scenario of asked) runs.push(await runUnrecorded(scenario));
  failIfTheCableWasAsked(cable);
  process.stdout.write(JSON.stringify(runs));
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
    process.exit(1);
  });
}
