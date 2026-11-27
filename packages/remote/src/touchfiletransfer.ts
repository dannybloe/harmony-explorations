/**
 * **One step of a staged try of a Harmony Touch's file transfer**, the one request in its firmware that returns a
 * file's contents, which answers only while the remote's test switch is on. The try is for the stored pictures,
 * which no other route hands back: a picture is handed back by the document routes as its file's path and never its
 * bytes. The rails are in `@freeharmony-sdk/usb/rails`, the switch `TOUCH_SWITCH_PATH` and the request
 * `TOUCH_FILE_TRANSFER_REQUESTS`, behind `HARMONY_TOUCH_FILE_TRANSFER` on top of the two request flags.
 *
 * **One step per call, each read before the next**, which is how `bin/touch-file-transfer.ts` runs it:
 *
 * 1. **`state`**: reads the switch through the read only route. Sends nothing that acts.
 * 2. **`on`**: writes `1` to the switch and reads it back, and fails unless it says on.
 * 3. **`index`**: the resources folder's index, a text file, which shows the route, how an answer is encoded and
 *    which files there are.
 * 4. **`file`**: one file of the resources folder, a picture, taken from the index.
 * 5. **`off`**: writes `0` and reads it back, and fails unless it says off.
 *
 * **The switch lasts across a restart**, so a run that stops with it on is ended by `off`. `off` needs the same
 * flags `on` does and is built before it, `assertTouchSwitchWriteAllowed`: the write of `0` is possible whenever
 * the write of `1` is. `index` and `file` read the switch first and refuse unless it says on, so a step never
 * sends a request that would only be answered 594.
 *
 * **How the bytes of a file come back is not read**, the answer being encoded by the remote's own native encoder,
 * so this keeps the answer exactly as it arrived and makes no claim about what survives. What a step returns is
 * what a person can measure: the raw bytes of the whole reply, the text of the answer's `result` decoded as JSON
 * decodes it, that text read as one byte per character where every character allows it, and what a picture's
 * signature and size say of those bytes. The try measures whether a picture survives.
 *
 * @privateRemarks
 * Decision 57.
 */
import type { Transport } from '@freeharmony-sdk/usb';
import { TOUCH_FILE_TRANSFER_DOOR, RailError, touchFileTransferLine } from '@freeharmony-sdk/usb/rails';
import { readTouchSwitch } from '@freeharmony-sdk/usb/internal';
import { openTouchRequestSession, type TouchRequestSession } from '@freeharmony-sdk/usb/touchsession';

import { assertTouchSyncAllowed, assertTouchSyncUnit } from './touchsync.ts';

/** The five steps, in the order a try runs them. */
export type TouchFileTransferStep = 'state' | 'on' | 'off' | 'index' | 'file';

/** The resources folder's index, the file `index` asks for. */
export const TOUCH_INDEX_FILE = 'index.json';

/** A refusal before anything that acts was sent: the remote is as it was. */
export class TouchFileTransferRefusal extends Error {}

/**
 * A step that left the switch in a state the next step has to deal with, which the message says: a write that was
 * read back as the wrong value. `off` is the step that ends a try.
 */
export class TouchFileTransferFailure extends Error {}

/** What `keep` is handed for each request sent: the exchange as it was, before anything is made of it. */
export interface TouchFileTransferExchange {
  readonly n: number;
  readonly what: string;
  /** The request line sent. */
  readonly line: string;
  /** The answer's bytes exactly as they arrived. */
  readonly bytes: Uint8Array;
  /** Those bytes read as UTF-8. */
  readonly text: string;
}

/** What a picture's first bytes say it is. */
export interface TouchPictureLook {
  readonly kind: 'png' | 'jpeg' | 'neither';
  /** The stated width and height, where the form states them and the bytes reach them. */
  readonly width?: number;
  readonly height?: number;
}

/**
 * What the bytes of a file are, by their first bytes alone: the PNG signature with its first chunk's width and
 * height, or a JPEG's start of image with the first start of frame's. Nothing here decodes a picture or says
 * whether it is whole.
 */
export function lookAtPicture(bytes: Uint8Array): TouchPictureLook {

  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

  if (bytes.length >= 8 && png.every((b, i) => bytes[i] === b)) {
    if (bytes.length < 24) return { kind: 'png' };
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { kind: 'png', width: view.getUint32(16), height: view.getUint32(20) };
  }

  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    let at = 2;
    while (at + 9 < bytes.length) {
      if (bytes[at] !== 0xff) return { kind: 'jpeg' };
      const marker = bytes[at + 1] as number;
      // The start of frame markers carry the height and the width after the length and the precision.
      const frame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (frame) {
        return {
          kind: 'jpeg',
          height: ((bytes[at + 5] as number) << 8) | (bytes[at + 6] as number),
          width: ((bytes[at + 7] as number) << 8) | (bytes[at + 8] as number),
        };
      }
      at += 2 + (((bytes[at + 2] as number) << 8) | (bytes[at + 3] as number));
    }
    return { kind: 'jpeg' };
  }

  return { kind: 'neither' };

}

/** Where `needle` first occurs in `haystack`, or -1. */
function offsetOf(haystack: Uint8Array, needle: readonly number[]): number {
  return Buffer.from(haystack).indexOf(Buffer.from(needle));
}

/** What a file step read, as measurements only. */
export interface TouchFileTransferFile {
  readonly file: string;
  /** The status the answer states, or undefined when it is not a `Response,` and JSON. */
  readonly status: string | undefined;
  /** The answer's bytes exactly as they arrived. */
  readonly raw: Uint8Array;
  /** Whether the answer after `Response,` decodes as JSON. */
  readonly parsed: boolean;
  /** The answer's `result` as the text JSON decodes it to, or undefined when there is none or it is not text. */
  readonly decoded: string | undefined;
  /**
   * `decoded` as one byte per character, when every character is below 256, and undefined otherwise. The remote's
   * encoder is not read, so this is one reading of the text and not a claim that it is the file.
   */
  readonly decodedBytes: Uint8Array | undefined;
  /** What the first bytes of `decodedBytes` say, when it exists. */
  readonly look: TouchPictureLook | undefined;
  /** Where the PNG signature and a JPEG start first occur in the raw answer, -1 for none. */
  readonly signatureInRaw: { readonly png: number; readonly jpeg: number };
}

/** What one step gives. */
export interface TouchFileTransferResult {
  readonly step: TouchFileTransferStep;
  /** The switch as read, `1` or `0` or whatever text the remote gave; after the write for `on` and `off`. */
  readonly switch: string;
  /** For `index` and `file`: what the answer was. */
  readonly file?: TouchFileTransferFile;
}

/** What a step needs. */
export interface TouchFileTransferRun {
  readonly step: TouchFileTransferStep;
  /** The file for `file`, a name in the resources folder; `index` takes `TOUCH_INDEX_FILE`. */
  readonly file?: string;
  /** The label of the unit's record; refused unless it is one of `TOUCH_SYNC_UNITS`. */
  readonly label: string;
  /** That record: the identity the session compares the Touch on the cable with. */
  readonly permittedUnit: Uint8Array;
  /** Open the Touch, `openFileBasedRemote` for the script; called once the switches have passed. */
  open(): Promise<Transport>;
  /** The session's own lines and the step's. */
  readonly log?: (line: string) => void;
  /** Every exchange as it happens, before anything is made of it. */
  readonly keep?: (exchange: TouchFileTransferExchange) => void;
}

/** The answer's `result` and status, and the measurements over its bytes. */
function measure(file: string, raw: Uint8Array): TouchFileTransferFile {

  const text = Buffer.from(raw).toString('utf8');
  let status: string | undefined;
  let parsed = false;
  let decoded: string | undefined;

  if (text.startsWith('Response,')) {
    try {
      const body = JSON.parse(text.slice('Response,'.length)) as unknown;
      parsed = true;
      if (typeof body === 'object' && body !== null) {
        const fields = body as Record<string, unknown>;
        const code = fields['errorCode'] ?? fields['code'];
        status = code === undefined || code === null ? undefined : String(code);
        if (typeof fields['result'] === 'string') decoded = fields['result'];
      }
    } catch {
      // Not JSON: the raw bytes are kept as they are and say so.
    }
  }

  const flat = decoded !== undefined && [...decoded].every((c) => (c.codePointAt(0) as number) < 256);
  const decodedBytes = decoded !== undefined && flat ? Buffer.from(decoded, 'latin1') : undefined;

  return {
    file,
    status,
    raw,
    parsed,
    decoded,
    decodedBytes,
    look: decodedBytes === undefined ? undefined : lookAtPicture(decodedBytes),
    signatureInRaw: {
      png: offsetOf(raw, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      jpeg: offsetOf(raw, [0xff, 0xd8, 0xff]),
    },
  };

}

/**
 * **Run one step**, from the switches and the label to the closed transport. `state` needs the label alone, since it
 * only reads; every other step needs `assertTouchSyncAllowed`'s flags and `HARMONY_TOUCH_FILE_TRANSFER`, asked
 * before anything is opened, and then the rail asks them again on the line and on the bytes. The Touch is opened,
 * a session opened over the unit, which reads its identity file and refuses any other unit, and the step run.
 *
 * `file` and `index` read the switch first and refuse unless it says on. `on` and `off` read it back after their
 * write, and **fail with `TouchFileTransferFailure` unless it says what was written**: after `off` that is the
 * loud failure a try's ending needs.
 */
export async function runTouchFileTransferStep(run: TouchFileTransferRun): Promise<TouchFileTransferResult> {

  assertTouchSyncUnit(run.label);

  const log = run.log ?? ((): void => undefined);

  if (run.step !== 'state') {
    assertTouchSyncAllowed();
    if (!TOUCH_FILE_TRANSFER_DOOR) {
      throw new RailError('this step needs HARMONY_TOUCH_FILE_TRANSFER=1 as well as the two request flags');
    }
  }

  const file = run.step === 'index' ? TOUCH_INDEX_FILE : run.file;

  if (run.step === 'file' && file === undefined) {
    throw new TouchFileTransferRefusal('the step file needs a file name of the resources folder');
  }
  // The rail judges the line here as well, so a refused name is refused before anything is opened.
  const line = file === undefined ? undefined : touchFileTransferLine(file);

  const transport = await run.open();

  try {
    const session = await openTouchRequestSession(transport, {
      permittedUnit: run.permittedUnit,
      log,
    });

    const before = await readTouchSwitch(transport);
    log(`the switch reads ${before}`);

    if (run.step === 'state') return { step: 'state', switch: before };

    if (run.step === 'on' || run.step === 'off') return await write(run.step, session, transport, log);

    if (before !== '1') {
      throw new TouchFileTransferRefusal(
        `the switch reads ${JSON.stringify(before)}, and the file transfer answers only while it reads 1: run the step on first`,
      );
    }

    const answer = await session.request(line as string);

    run.keep?.({
      n: 1,
      what: run.step,
      line: line as string,
      bytes: answer.bytes,
      text: answer.text,
    });

    return {
      step: run.step,
      switch: before,
      file: measure(file as string, answer.bytes),
    };

  } finally {
    await transport.close();
  }

}

/** The write of `on` or `off`, and the read back that has to say what was written. */
async function write(
  step: 'on' | 'off',
  session: TouchRequestSession,
  transport: Transport,
  log: (line: string) => void,
): Promise<TouchFileTransferResult> {

  const value = step === 'on' ? '1' : '0';

  await session.writeSwitch(value);

  const after = await readTouchSwitch(transport);
  log(`the switch reads ${after} after the write of ${value}`);

  if (after !== value) {
    throw new TouchFileTransferFailure(
      `the switch reads ${JSON.stringify(after)} after the write of ${value}, not ${value}: `
        + (step === 'off'
          ? 'the remote may still be in test mode, which lasts across a restart; run the step off again'
          : 'the remote is as it was'),
    );
  }

  return { step, switch: after };

}
