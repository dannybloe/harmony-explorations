/**
 * One run of `HarmonyRemote.requestFirmwareReinstall` or `HarmonyRemote.writeSettings` against the pretend remote of
 * `../transport/simulated-remote.ts`, for `remote-writes.test.ts`.
 *
 * **Started as a process of its own, with the flags of the case in its environment**, since the rails read their
 * flags once, when `rails.ts` loads: a scenario goes in as JSON on standard input and the run comes back as JSON,
 * the shape `../file-protocol/file-family-run.ts` has. **Nothing here can reach a device**: the only transport
 * the remote object is handed is the pretend remote, an object with three methods, and the process refuses to
 * load `node-hid` at all, which the transport would need to list or open anything.
 *
 * Not a test file itself, so the runner does not pick it up.
 */
import { registerHooks } from 'node:module';

import { HarmonyRemote } from '../../src/index.ts';
import { ACTIVE_BLOCK_HEADER, firmwareImageChecksum, type SettingWrite } from '../../src/internal.ts';
import { RailError } from '../../src/rails.ts';

import { simulatedRemote, unitBlock } from '../transport/simulated-remote.ts';

/** What to run, on which pretend remote, and how the remote misbehaves. Every field absent is the plain case. */
export interface WriteScenario {
  readonly method: 'reinstall' | 'settings';
  /** The architecture the version block states; 14, the Harmony 600, 650, 665 and 700's, when absent. */
  readonly architecture?: number;
  /** The firmware byte of the version block, `0x28` for 2.8; 0.2 when absent. */
  readonly firmware?: number;
  /** 0 running its application, the default, or 4 in safe mode. */
  readonly softwareType?: number;
  /** Which unit is on the cable, by seed; 1, the unit the caller names, when absent. */
  readonly onCable?: number;
  /** Flip one byte of the staged image, so that it does not verify. */
  readonly stagedBroken?: boolean;
  /** The remote keeps its status byte whatever is written to it. */
  readonly statusKept?: boolean;
  /** The remote acknowledges the status write as this command. */
  readonly statusAcknowledgedAs?: number;
  /** The records the settings store holds, setting then value, from its first record on. */
  readonly records?: readonly (readonly [number, number])[];
  /** The writes handed to `writeSettings`. */
  readonly writes?: readonly SettingWrite[];
  /** The remote answers the write of this setting with this return code. */
  readonly settingFails?: {
    readonly setting: number;
    readonly code: number;
  };
}

/** What a run did, as JSON carries it: byte arrays as hex. */
export interface WriteRun {
  /** `done`, or `threw: ` and the error's message. */
  readonly outcome: string;
  /**
   * Whether what the run threw is a `RailError`, judged with `instanceof` in the process that threw, since a class
   * does not survive the trip back as JSON: a rail's refusal is told by its class, its words by `outcome`.
   */
  readonly rail: boolean;
  /** Every request the pretend remote was sent, in words, in order. */
  readonly log: readonly string[];
  /** The first six bytes of every report sent, as hex. */
  readonly reports: readonly string[];
  /** The remote's update status byte after the run. */
  readonly status: number;
  /** The store's two blocks as the remote holds them after the run. */
  readonly storeNow: string;
  /** What `writeSettings` returned, when it returned. */
  readonly returned?: {
    readonly before: string;
    readonly after: string;
    readonly replies: readonly string[];
    readonly error?: string;
  };
}

const hexOf = (bytes: Uint8Array): string => Buffer.from(bytes).toString('hex');

/** The settings store's place in the processor's internal memory, and the identity block's, as numbers. */
const STORE_AT = 0xffec00;
const IDENTITY_AT = 0xfff400;

/**
 * A firmware image that verifies, 4000 bytes: a header stating its length and its checksum, the rest a pattern.
 * The pretend remote holds it at the start of its external flash, where a staged image waits.
 */
function stagedImage(): Uint8Array {

  const length = 4000;
  const image = new Uint8Array(length);

  for (let i = 10; i < length; i += 1) image[i] = (i * 13) & 0xff;
  image[2] = 0xff;
  image[3] = 0xff;
  image[4] = (length - 8) & 0xff;
  image[5] = ((length - 8) >> 8) & 0xff;
  image[6] = ((length - 8) >> 16) & 0xff;
  image[7] = 0x25;
  image[8] = 0x48;
  image[9] = 0x47;

  const sum = firmwareImageChecksum(image);

  image[0] = sum & 0xff;
  image[1] = sum >> 8;

  return image;

}

/** A store as a remote keeps it: block 0 with the active header and the records appended, block 1 erased. */
function storeOf(records: readonly (readonly [number, number])[]): Uint8Array {

  const store = new Uint8Array(0x800).fill(0xff);

  store.set(ACTIVE_BLOCK_HEADER, 0);
  records.forEach(([setting, value], at) => store.set([setting, value], 4 + 2 * at));

  return store;

}

export async function runWrite(scenario: WriteScenario): Promise<WriteRun> {

  const staged = stagedImage();

  if (scenario.stagedBroken) staged[100] = (staged[100] as number) ^ 1;

  const pretend = simulatedRemote({
    architecture: scenario.architecture ?? 14,
    firmware: scenario.firmware ?? 0x02,
    softwareType: scenario.softwareType ?? 0,
    memory: [
      { at: IDENTITY_AT, bytes: unitBlock(scenario.onCable ?? 1) },
      { at: STORE_AT, bytes: storeOf(scenario.records ?? []) },
      { at: 0x000000, bytes: staged },
    ],
    statusKept: scenario.statusKept,
    statusAcknowledgedAs: scenario.statusAcknowledgedAs,
    settingFails: scenario.settingFails,
  });

  // No architecture is pinned: the method reads it off the version block, as it does on a real remote.
  const remote = new HarmonyRemote(pretend.transport, { timeoutMs: 1, idlePolls: 3 });
  const permission = { permittedUnit: unitBlock(1) };
  let outcome = 'done';
  let rail = false;
  let returned: WriteRun['returned'];

  try {
    if (scenario.method === 'reinstall') {
      await remote.requestFirmwareReinstall(permission);
    } else {
      const result = await remote.writeSettings(permission, scenario.writes ?? []);

      returned = {
        before: hexOf(result.before),
        after: hexOf(result.after),
        replies: result.replies.map(hexOf),
        ...(result.error === undefined ? {} : { error: result.error }),
      };
    }
  } catch (error: unknown) {
    outcome = `threw: ${error instanceof Error ? error.message : String(error)}`;
    rail = error instanceof RailError;
  }

  return {
    outcome,
    rail,
    log: pretend.log,
    reports: pretend.written.map((report) => hexOf(report.subarray(0, 6))),
    status: pretend.status(),
    storeNow: hexOf(pretend.held(STORE_AT, 0x800)),
    ...(returned === undefined ? {} : { returned }),
  };

}

async function main(): Promise<void> {

  // The cable is out of reach of this process whatever the flags: the native module is refused by name.
  registerHooks({
    resolve: (specifier, context, nextResolve) => {
      if (specifier === 'node-hid' || specifier.startsWith('node-hid/')) {
        throw new Error('a stand in run asked for node-hid, which only reaching a remote on the cable loads');
      }
      return nextResolve(specifier, context);
    },
  });

  const chunks: Buffer[] = [];

  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);

  const scenario = JSON.parse(Buffer.concat(chunks).toString('utf8')) as WriteScenario;

  process.stdout.write(JSON.stringify(await runWrite(scenario)));

}

if (import.meta.main) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
    process.exit(1);
  });
}
