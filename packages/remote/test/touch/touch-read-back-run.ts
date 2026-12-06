/**
 * One read back of a stored document against the pretend Touch, for `touch-read-back.test.ts`.
 *
 * **Why a process of its own**, as `touch-answer-run.ts` gives: the rails read their flags once, when `rails.ts`
 * loads, so the test starts this file with the flags it wants and reads the result back as JSON. **Nothing here
 * touches a device**: the only transport is `FakeTouchRemote` behind the guard `openFileBasedRemote` returns, its
 * `/sys/hlapi` answered by `PretendTouchEngine`, the engine's store and queue as the production build is read to keep
 * them. The scenario states what the engine holds and which answer to replace, and the run gives back what the engine
 * held afterwards, so a test reads the remote's state rather than the function's word for it.
 *
 * Not a test file itself, so the runner does not pick it up.
 */
import { RailError, unitIdentityFromSerial } from '@freeharmony-sdk/usb';
import { guardFileProtocol } from '@freeharmony-sdk/usb/internal';
import { TOUCH_PRODUCT_ID } from '@freeharmony-sdk/usb/rails';
import {
  FakeTouchRemote,
  PretendTouchEngine,
  type PretendQueued,
  type PretendStored,
} from '@freeharmony-sdk/testkit/fake-touch-remote';

import { clearTouchReadBack, readBackTouchDocument, type TouchReadBack } from '../../src/write.ts';
import { SERIAL, sysinfoText } from './touch-sync-run.ts';

/** A replaced answer: for the request of this kind, the nth of that kind, this text. */
export interface ReplacedAnswer {
  readonly kind: string;
  readonly nth: number;
  readonly text: string;
}

export interface ReadBackScenario {
  readonly address: string;
  readonly tag: string;
  /** The label the caller names; `touch` when absent. */
  readonly label?: string;
  readonly powerstate?: string;
  readonly mode?: number;
  readonly accountId?: string;
  readonly activeRemoteId?: number;
  readonly stored?: Record<string, PretendStored>;
  readonly queued?: Omit<PretendQueued, 'pending'>[];
  readonly syncRunning?: boolean;
  readonly profileKeys?: Record<string, string>;
  readonly replace?: readonly ReplacedAnswer[];
  /** The tags the record holds, by document. */
  readonly held?: Record<string, string>;
  /** Run the clearing answer alone instead of a read back. */
  readonly clear?: boolean;
  /** Take up a read back whose put is already queued: nothing is put. */
  readonly resume?: boolean;
}

export interface ReadBackRunResult {
  readonly result?: TouchReadBack;
  readonly error?: {
    readonly name: string;
    readonly message: string;
    readonly recovery?: string;
    /** A `RailError` by its class, judged with `instanceof` here, since a class does not survive the trip back as JSON. */
    readonly rail?: boolean;
  };
  readonly opened: boolean;
  readonly closed: boolean;
  /** Every request kind the engine was asked, in order. */
  readonly asked: string[];
  /** Every open the pretend Touch was sent, path and mode. */
  readonly openedPaths: string[];
  /** What the engine holds afterwards. */
  readonly stored: Record<string, PretendStored>;
  readonly queue: PretendQueued[];
  readonly reloads: string[];
  readonly reports: string[];
  /** The exchanges the function handed `keep`, by what each was. */
  readonly kept: string[];
}

export async function runReadBack(scenario: ReadBackScenario): Promise<ReadBackRunResult> {

  const engine = new PretendTouchEngine({
    ...(scenario.mode === undefined ? {} : { mode: scenario.mode }),
    ...(scenario.accountId === undefined ? {} : { accountId: scenario.accountId }),
    ...(scenario.activeRemoteId === undefined ? {} : { activeRemoteId: scenario.activeRemoteId }),
    ...(scenario.stored === undefined ? {} : { stored: scenario.stored }),
    ...(scenario.queued === undefined ? {} : { queued: scenario.queued }),
    ...(scenario.syncRunning === undefined ? {} : { syncRunning: scenario.syncRunning }),
    ...(scenario.profileKeys === undefined ? {} : { profileKeys: scenario.profileKeys }),
    override: (kind, nth) => scenario.replace?.find((r) => r.kind === kind && r.nth === nth)?.text,
  });
  const remote = new FakeTouchRemote({
    sysinfo: sysinfoText(),
    answer: engine.answer,
    ...(scenario.powerstate === undefined ? {} : { powerstate: scenario.powerstate }),
  });
  let opened = false;
  let closed = false;

  remote.close = async (): Promise<void> => {
    closed = true;
  };

  const reports: string[] = [];
  const kept: string[] = [];
  const common = {
    label: scenario.label ?? 'touch',
    permittedUnit: unitIdentityFromSerial(SERIAL),
    address: scenario.address,
    open: async () => {
      opened = true;
      return guardFileProtocol(remote, TOUCH_PRODUCT_ID);
    },
    keep: (exchange: { what: string }) => kept.push(exchange.what),
  };
  let result: TouchReadBack | undefined;
  let error: ReadBackRunResult['error'];

  try {
    if (scenario.clear === true) {
      await clearTouchReadBack(common);
    } else {
      result = await readBackTouchDocument({
        ...common,
        tag: scenario.tag,
        ...(scenario.held === undefined ? {} : { held: scenario.held }),
        ...(scenario.resume === undefined ? {} : { resume: scenario.resume }),
        report: (line) => reports.push(line),
      });
    }
  } catch (thrown: unknown) {
    const recovery = (thrown as { recovery?: unknown }).recovery;
    error = thrown instanceof Error
      ? {
        name: thrown.constructor.name,
        message: thrown.message,
        ...(typeof recovery === 'string' ? { recovery } : {}),
        rail: thrown instanceof RailError,
      }
      : { name: typeof thrown, message: String(thrown) };
  }

  return {
    ...(result === undefined ? {} : { result }),
    ...(error === undefined ? {} : { error }),
    opened,
    closed,
    asked: engine.asked,
    openedPaths: remote.opened,
    stored: Object.fromEntries(engine.stored),
    queue: engine.queue,
    reloads: engine.reloads,
    reports,
    kept,
  };

}

async function main(): Promise<void> {

  const chunks: Buffer[] = [];

  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);

  const scenario = JSON.parse(Buffer.concat(chunks).toString('utf8')) as ReadBackScenario;

  process.stdout.write(JSON.stringify(await runReadBack(scenario)));

}

if (import.meta.main) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
    process.exit(1);
  });
}
