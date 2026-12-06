/**
 * A staged try of the file transfer against the pretend Touch, for `touch-file-transfer.test.ts`.
 *
 * **Why a process of its own**, as `touch-read-back-run.ts` gives: the rails read their flags once, when `rails.ts`
 * loads, so the test starts this file with the flags it wants and reads the result back as JSON. **Nothing here
 * touches a device**: the only transport is `FakeTouchRemote` behind the guard `openFileBasedRemote` returns, with
 * the test switch and the resources folder the scenario states. Steps run in order against the one remote, so a
 * test can read what the switch was left at after a failed step.
 *
 * Not a test file itself, so the runner does not pick it up.
 */
import { RailError, unitIdentityFromSerial } from '@freeharmony-sdk/usb';
import { guardFileProtocol } from '@freeharmony-sdk/usb/internal';
import { TOUCH_PRODUCT_ID } from '@freeharmony-sdk/usb/rails';
import { FakeTouchRemote } from '@freeharmony-sdk/testkit/fake-touch-remote';

import { runTouchFileTransferStep, type TouchFileTransferStep } from '../../src/touchfiletransfer.ts';
import { SERIAL, sysinfoText } from './touch-sync-run.ts';

export interface FileTransferScenario {
  readonly steps: readonly { readonly step: TouchFileTransferStep; readonly file?: string }[];
  /** The label the caller names; `touch` when absent. */
  readonly label?: string;
  readonly switchOn?: boolean;
  readonly switchIgnoresWrites?: boolean;
  /** The files of the resources folder, each a character per byte. */
  readonly resources?: Record<string, string>;
}

/** One step's outcome: what it returned in a form JSON carries, or how it failed. */
export interface FileTransferOutcome {
  readonly result?: {
    readonly step: string;
    readonly switch: string;
    readonly file?: {
      readonly file: string;
      readonly status: string | undefined;
      readonly rawLength: number;
      readonly rawText: string;
      readonly parsed: boolean;
      readonly decodedLength: number | undefined;
      readonly decodedBytesHex: string | undefined;
      readonly look: { kind: string; width?: number; height?: number } | undefined;
      readonly signatureInRaw: { png: number; jpeg: number };
    };
  };
  readonly error?: {
    readonly name: string;
    readonly message: string;
    /** A `RailError` by its class, judged with `instanceof` here, since a class does not survive the trip back as JSON. */
    readonly rail?: boolean;
  };
  /** How many times the transport was opened and closed up to and including this step. */
  readonly opened: number;
  readonly closed: number;
  /** The exchanges `keep` was handed in this step, by what each was and the length of its bytes. */
  readonly kept: string[];
}

export interface FileTransferRunResult {
  readonly outcomes: FileTransferOutcome[];
  /** The switch as the pretend remote holds it after every step. */
  readonly switchOn: boolean;
  readonly switchWrites: string[];
  /** Every open the pretend Touch was sent, path and mode, in order. */
  readonly openedPaths: string[];
  /** Every line written into `/sys/hlapi`. */
  readonly lines: string[];
}

export async function runFileTransfer(scenario: FileTransferScenario): Promise<FileTransferRunResult> {

  const remote = new FakeTouchRemote({
    sysinfo: sysinfoText(),
    ...(scenario.switchOn === undefined ? {} : { switchOn: scenario.switchOn }),
    ...(scenario.switchIgnoresWrites === undefined ? {} : { switchIgnoresWrites: scenario.switchIgnoresWrites }),
    ...(scenario.resources === undefined ? {} : { resources: scenario.resources }),
  });

  let opened = 0;
  let closed = 0;

  remote.close = async (): Promise<void> => {
    closed += 1;
  };

  const outcomes: FileTransferOutcome[] = [];

  for (const wanted of scenario.steps) {

    const kept: string[] = [];

    try {
      const result = await runTouchFileTransferStep({
        step: wanted.step,
        ...(wanted.file === undefined ? {} : { file: wanted.file }),
        label: scenario.label ?? 'touch',
        permittedUnit: unitIdentityFromSerial(SERIAL),
        open: async () => {
          opened += 1;
          return guardFileProtocol(remote, TOUCH_PRODUCT_ID);
        },
        keep: (exchange) => kept.push(`${exchange.what}:${exchange.bytes.length}`),
      });
      const file = result.file;
      outcomes.push({
        result: {
          step: result.step,
          switch: result.switch,
          ...(file === undefined ? {} : {
            file: {
              file: file.file,
              status: file.status,
              rawLength: file.raw.length,
              rawText: Buffer.from(file.raw).toString('utf8'),
              parsed: file.parsed,
              decodedLength: file.decoded?.length,
              decodedBytesHex: file.decodedBytes === undefined ? undefined : Buffer.from(file.decodedBytes).toString('hex'),
              look: file.look,
              signatureInRaw: file.signatureInRaw,
            },
          }),
        },
        opened,
        closed,
        kept,
      });
    } catch (thrown: unknown) {
      outcomes.push({
        error: thrown instanceof Error
          ? {
            name: thrown.constructor.name,
            message: thrown.message,
            rail: thrown instanceof RailError,
          }
          : { name: typeof thrown, message: String(thrown) },
        opened,
        closed,
        kept,
      });
    }

  }

  return {
    outcomes,
    switchOn: remote.switchOn,
    switchWrites: remote.switchWrites,
    openedPaths: remote.opened,
    lines: remote.lines,
  };

}

async function main(): Promise<void> {

  const chunks: Buffer[] = [];

  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);

  const scenario = JSON.parse(Buffer.concat(chunks).toString('utf8')) as FileTransferScenario;

  process.stdout.write(JSON.stringify(await runFileTransfer(scenario)));

}

if (import.meta.main) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
    process.exit(1);
  });
}
