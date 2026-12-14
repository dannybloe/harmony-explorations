/**
 * One run of `resetRemote` against pretend remotes, for `reset.test.ts`: the firmware step on the pretend Harmony 700 of
 * `firmware-install-run.ts`, running 2.5 with the 2.8 file to install; the configuration step on a pretend Harmony 700
 * adopted through its record, the record stating 2.5; and the saved delays step on a pretend settings store of the
 * shape `clear-delays-run.ts` builds. Three pretends, since each step opens its own remote, and the reset is what puts
 * them in order. **The rails are real**: the staging, the reinstall and the settings write each assert their rail on
 * what the pretend holds.
 *
 * **Started as a process of its own** with the firmware and settings flags, since the rails read them once, when
 * `rails.ts` loads; a dry run needs none and runs in the test's own process. A scenario goes in as JSON on standard
 * input and the run comes back as JSON. **Nothing here can reach a device**: `node-hid` is refused before anything
 * runs, and every remote handed in is a pretend one.
 *
 * Not a test file itself, so the runner does not pick it up.
 */
import { delaySlots, delayTablesOf, latestSettings } from '@freeharmony-sdk/usb';
import { encodeVersionBlock, predictStoreAfter, type SettingWrite } from '@freeharmony-sdk/usb/internal';
import { RailError, assertSettingsWriteAllowed } from '@freeharmony-sdk/usb/rails';
import { SOFTWARE_TYPE_SAFE_MODE } from '@freeharmony-sdk/usb/protocol';
import { recipe, type Recipe } from '@freeharmony-sdk/config/node';

import { adoptRemote, type AdoptionRecord } from '../../src/adopt.ts';
import {
  FirmwareInstallRefusal,
  SavedDelaysClearRefusal,
  pretendReader,
  pretendRemote,
  repairRemote,
  resetRemote,
  type DelaysClearer,
  type FirmwareInstaller,
  type RemoteRepairResult,
  type RemoteRepairStep,
  type RemoteResetResult,
  type RemoteResetStep,
  type SyncEvent,
} from '../../src/write.ts';
import { identityFor } from './fake-classic-remote.ts';
import { FILE_700_28, PretendDevice, labFile } from './firmware-install-run.ts';
import { storeOf, type SavedDelay } from './clear-delays-run.ts';
import { BUILT_AT } from './sync-attached-run.ts';
import { failIfTheCableWasAsked, refuseTheCable } from './no-hardware.ts';

/** The Harmony 700 as a document names it. */
const H700 = { name: 'Harmony 700', skin: 66 } as const;

/** The Harmony One as a document names it, for the reset of a model whose firmware and saved delays are not reached. */
const ONE = { name: 'Harmony One', skin: 54 } as const;

/** The moment the configuration the pretend holds was built at, before the reset's. */
const HELD_AT = '2026-11-01T12:00:00';

/** What a test asks for. Every field absent is a reset to the empty document with no firmware and no delays, committed. */
export interface ResetScenario {
  /** Take the firmware step: the 2.8 file onto the pretend 700 running 2.5. */
  readonly firmware?: boolean;
  /** The remote never answers after the restart the install asks for. */
  readonly notBack?: boolean;
  /** Take the saved delays step, with these delays in the store. */
  readonly delays?: readonly SavedDelay[];
  /** Give the reset a document of another model than the remote, which the sync refuses. */
  readonly otherModel?: boolean;
  /** The configuration step's remote a Harmony One running 3.4 in place of the 700; no firmware or delays step. */
  readonly one?: boolean;
  /** How many times the settings pretend answers no version, as after the install's restart, before it is back. */
  readonly delaysAway?: number;
  /** The configuration step's pretend already holds the reset's document as the reset builds it, so nothing is written. */
  readonly alreadyHeld?: boolean;
  /** The firmware step's pretend in safe mode, where the configuration write cannot be asked. */
  readonly safeMode?: boolean;
  /** The configuration step's pretend holds something other than its record says. */
  readonly differs?: boolean;
  /**
   * Repair in place of reset, `repairRemote`: the firmware step's pretend in safe mode with the 2.8 staged and no file
   * given, so the copy put back is 2.8.
   */
  readonly repair?: boolean;
  /** A repair's pretend runs its application, 2.5, in place of safe mode. */
  readonly running?: boolean;
  /** A repair's pretend holds nothing staged, every byte erased, as a Harmony 650 and 665 come. */
  readonly nothingStaged?: boolean;
  /** The build the configuration's record states; 2.5 when absent, 3.4 on a Harmony One. */
  readonly recordFirmware?: string;
  readonly commit?: boolean;
  /**
   * When the reset or repair is asked to stop: `before` it is called; `after-erase` inside the firmware step's stage,
   * once its first block is erased; `in-delays` as the saved delays step begins, which takes no stop of its own;
   * `in-configuration` at the configuration step's first event on the commit, before it writes. Absent, it is never
   * asked.
   */
  readonly stop?: 'before' | 'after-erase' | 'in-delays' | 'in-configuration';
  /** The `onStep` given throws on every step, which must change nothing the remotes are sent. */
  readonly stepThrows?: boolean;
  /**
   * The firmware and saved delays steps through the configuration's adoption record, as a person's own remote's reset
   * goes, in place of the bench label; `mixed` gives the firmware step the record and the saved delays step the label.
   */
  readonly byRecord?: true | 'mixed';
}

/** What a run did, as JSON carries it. */
export interface ResetRun {
  /** `done`, or `refused: ` or `rail: ` and the message. */
  readonly outcome: string;
  /** The result, its configuration outcome's record left out since JSON does not carry its bytes. */
  readonly result?: Omit<RemoteResetResult, 'configuration'> & {
    readonly configuration?: {
      readonly result: string;
      readonly recordFirmware?: string;
    };
  };
  /** A repair's result, its reset's configuration carried as the reset's is. */
  readonly repair?: Omit<RemoteRepairResult, 'reset'> & {
    readonly reset?: NonNullable<ResetRun['result']>;
  };
  /** Every call the firmware pretend saw, in order. */
  readonly firmwareCalls: readonly string[];
  /** Every call the settings pretend saw, in order. */
  readonly delaysCalls: readonly string[];
  /** What the configuration's keeper was asked to keep, by count. */
  readonly kept: number;
  /** The document the pretend 700 holds whole at the end, by its model's name, or undefined for none of ours. */
  readonly holds?: string;
  readonly lines: readonly string[];
  /** The delays the store holds at the end. */
  readonly left: readonly SavedDelay[];
  /**
   * What the settings pretend and the configuration step were sent, in the order it happened: each settings write by
   * its count, and every event of the configuration step by name, `configuration phase write` its first write.
   */
  readonly sent: readonly string[];
  /**
   * Every step `onStep` was told, in order, by name: `checking`, `firmware ` and the install's step, `configuration `
   * and the event's kind with its phase or result, and so on. Names alone, since an outcome event carries the record.
   */
  readonly steps: readonly string[];
  /** Every event the configuration step's own `onEvent` was called with, named as `steps` names them. */
  readonly events: readonly string[];
}

/** A sync event by name, as `ResetRun.steps` carries it. */
function eventName(event: SyncEvent): string {

  if (event.kind === 'phase') return `phase ${event.phase}`;
  if (event.kind === 'progress') return `progress ${event.phase}`;
  if (event.kind === 'attention') return `attention ${event.attention}`;

  return `outcome ${event.outcome.result}`;

}

/** A reset's or a repair's step by name, a reset inside a repair named as the reset's own. */
function stepName(at: RemoteResetStep | RemoteRepairStep): string {

  if (at.step === 'reset') return stepName(at.reset);
  if (at.step === 'firmware') return `firmware ${at.install.step}`;
  if (at.step === 'configuration') return `configuration ${eventName(at.event)}`;

  return at.step;

}

/** A pretend settings store of a Harmony 700 on 2.8, the settings rail asserted on every write, each noted in `sent`. */
function pretendStore(
  saved: readonly SavedDelay[],
  sent: string[],
  away = 0,
): { remote: DelaysClearer; calls: string[]; store: () => Uint8Array } {

  const identity = identityFor(1);
  const calls: string[] = [];
  let store = storeOf(saved, '2.8', 1);
  let still = away;

  const remote: DelaysClearer = {
    async getVersion() {

      if (still > 0) {
        still -= 1;
        calls.push('getVersion unanswered');
        throw new Error('could not read data from device');
      }

      calls.push('getVersion');

      return encodeVersionBlock({
        firmware: 0x28,
        flash: [0x15, 0x1c],
        architecture: 14,
        softwareType: 0,
        skin: 66,
      });
    },
    async readUnitIdentity() {
      calls.push('readUnitIdentity');
      return identity;
    },
    async readSettingsStore() {
      calls.push('readSettingsStore');
      return store.slice();
    },
    async writeSettings(p, writes: readonly SettingWrite[]) {

      assertSettingsWriteAllowed(
        {
          architecture: 14,
          identityBlock: identity,
          permittedUnit: p.permittedUnit,
        },
        {
          firmware: '2.8',
          store,
        },
        writes,
      );

      calls.push(`writeSettings ${writes.length}`);
      sent.push(`writeSettings ${writes.length}`);

      const was = store.slice();
      store = predictStoreAfter(store, writes).after;

      return {
        before: was,
        after: store.slice(),
        replies: writes.map(() => new Uint8Array(7)),
      };

    },
    async close() {
      calls.push('close');
    },
  };

  return {
    remote,
    calls,
    store: () => store,
  };

}

/** Run one scenario in this process, whatever its flags. */
export async function runReset(scenario: ResetScenario): Promise<ResetRun> {

  const lines: string[] = [];

  const steps: string[] = [];
  const events: string[] = [];
  const sent: string[] = [];
  const stopper = new AbortController();

  if (scenario.stop === 'before') stopper.abort();

  // The firmware step's pretend, running 2.5 with nothing that verifies staged, so the install is the 2.8 file's.
  // A repair's pretend is in safe mode with the 2.8 staged, the copy it puts back.
  const device = new PretendDevice({
    firmware: 0x25,
    ...(scenario.safeMode || (scenario.repair && !scenario.running) ? { softwareType: SOFTWARE_TYPE_SAFE_MODE } : {}),
    ...(scenario.repair ? { staged: scenario.nothingStaged ? 'nothing' : 'image' } : {}),
  });

  if (scenario.stop === 'after-erase') device.onErased = () => stopper.abort();

  let restarted = false;
  const open = async (): Promise<FirmwareInstaller> => {

    if (device.calls.includes('requestFirmwareReinstall')) restarted = true;

    if (restarted && scenario.notBack) {
      device.calls.push('open failed');
      throw new Error('not back on the bus');
    }

    device.calls.push('open');

    return device.remote();

  };

  // The reset's document, the model's empty one; or one of another model, which the sync refuses.
  const model = scenario.one ? ONE : H700;
  const document: Recipe = recipe.create(scenario.otherModel ? { name: 'Harmony 650' } : model);

  // The configuration step's pretend, adopted holding an empty document built at another moment, so the reset's
  // build differs by its stamp and is written; or holding the reset's own as the reset builds it. Its record states 2.5.
  const pretend = pretendRemote({
    model,
    holds: scenario.alreadyHeld ? document : recipe.create(model),
    heldSources: { builtAt: scenario.alreadyHeld ? BUILT_AT : HELD_AT },
    identity: identityFor(1),
    ...(scenario.differs ? { differs: true } : {}),
  });
  const { reader, profile } = pretendReader(pretend);
  const adopted = await adoptRemote(reader, profile);
  const record: AdoptionRecord = {
    ...adopted,
    firmware: scenario.recordFirmware ?? (scenario.one ? '3.4' : '2.5'),
  };
  let kept = 0;

  const store = pretendStore(
    scenario.delays ?? [],
    sent,
    scenario.delaysAway,
  );

  let outcome = 'done';
  let result: RemoteResetResult | undefined;
  let repaired: RemoteRepairResult | undefined;

  const sync = {
    remote: {
      kind: 'adopted-pretend' as const,
      pretend,
      keeper: {
        kind: 'adopted' as const,
        record,
        keep: () => {
          kept += 1;
        },
      },
    },
    sources: { builtAt: BUILT_AT },
    onEvent: (event: SyncEvent) => {
      events.push(eventName(event));
      sent.push(`configuration ${eventName(event)}`);
    },
  };
  // The door of the firmware and saved delays steps: the bench label, or the adoption record the configuration step goes
  // through, its identity the unit the pretends are.
  const label = { unit: 'h700', permittedUnit: identityFor(1) };
  const byRecord = {
    adopted: {
      model: record.model,
      identity: identityFor(1),
      firmware: record.firmware,
    },
  };
  const firmware = {
    ...(scenario.byRecord === undefined ? label : byRecord),
    open,
    keepBackup: async () => undefined,
    returnWithin: 20_000,
    wait: async () => undefined,
  };
  const savedDelays = scenario.delays === undefined ? undefined : {
    ...(scenario.byRecord === true ? byRecord : label),
    open: async () => store.remote,
    keepBackup: async () => undefined,
  };
  // Every step kept by name, the stop asked where the scenario says, and a throw on every step where it asks for one.
  const onStep = (at: RemoteResetStep | RemoteRepairStep): void => {

    const name = stepName(at);

    steps.push(name);

    if (scenario.stop === 'in-delays' && name === 'saved-delays') stopper.abort();
    if (scenario.stop === 'in-configuration' && name.startsWith('configuration ')) stopper.abort();
    if (scenario.stepThrows) throw new Error('the screen failed');

  };
  const common = {
    document,
    sync,
    ...(savedDelays === undefined ? {} : { savedDelays }),
    line: (text: string) => lines.push(text),
    commit: scenario.commit ?? true,
    wait: async () => undefined,
    ...(scenario.stop === undefined ? {} : { stop: stopper.signal }),
    onStep,
  };

  try {
    if (scenario.repair) {
      repaired = await repairRemote({
        ...common,
        firmware,
      });
    } else {
      result = await resetRemote({
        ...common,
        ...(scenario.firmware ? {
          firmware: {
            ...firmware,
            firmwareFile: labFile(FILE_700_28),
          },
        } : {}),
      });
    }
  } catch (error) {
    if (error instanceof FirmwareInstallRefusal || error instanceof SavedDelaysClearRefusal) {
      outcome = `refused: ${error.message}`;
    } else if (error instanceof RailError) {
      outcome = `rail: ${error.message}`;
    } else if (error instanceof RangeError) {
      outcome = `range: ${error.message}`;
    } else {
      throw error;
    }
  }

  const left = delaySlots(latestSettings(store.store()), delayTablesOf(14, '2.8')).map((slot) => ({
    table: slot.table,
    slot: slot.slot,
    key: slot.key,
    value: slot.value,
  }));

  const held = pretend.holds();

  return {
    outcome,
    ...(result === undefined ? {} : { result: carried(result) }),
    ...(repaired === undefined ? {} : { repair: carriedRepair(repaired) }),
    firmwareCalls: device.calls,
    delaysCalls: store.calls,
    kept,
    ...(held === undefined ? {} : { holds: held.model.name }),
    lines,
    left,
    sent,
    steps,
    events,
  };

}

/** The result as JSON carries it: the configuration outcome by its result and its record's firmware build alone. */
function carried(result: RemoteResetResult): NonNullable<ResetRun['result']> {

  const { configuration, ...rest } = result;
  if (configuration === undefined) return rest;

  const recordFirmware = configuration.record?.firmware;

  return {
    ...rest,
    configuration: {
      result: configuration.result,
      ...(recordFirmware === undefined ? {} : { recordFirmware }),
    },
  };

}

/** A repair's result as JSON carries it, its reset's as `carried` does. */
function carriedRepair(result: RemoteRepairResult): NonNullable<ResetRun['repair']> {

  const { reset, ...rest } = result;

  return {
    ...rest,
    ...(reset === undefined ? {} : { reset: carried(reset) }),
  };

}

async function main(): Promise<void> {

  const asked = refuseTheCable();
  const chunks: Buffer[] = [];

  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);

  const scenario = JSON.parse(Buffer.concat(chunks).toString('utf8')) as ResetScenario;
  const run = await runReset(scenario);

  failIfTheCableWasAsked(asked);
  process.stdout.write(JSON.stringify(run));

}

if (import.meta.main) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
    process.exit(1);
  });
}
