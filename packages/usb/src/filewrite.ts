/**
 * Writing a configuration to a remote of the **file based** family, the Harmony 300 and the Harmony
 * 350, the bench units of which are permitted write targets.
 *
 * **Deliberately not in the barrel.** `index.ts` does not re-export this file, the same protection
 * `writes.ts` and `blockwrite.ts` have: a consumer of `@freeharmony-sdk/usb` gets the read path, and a caller
 * that means to write reaches this through `@freeharmony-sdk/usb/write` or by path, which is a decision visible
 * in a diff. Nothing here is permission either. `writeFileConfig` asks `assertFileWriteAllowed` in
 * `rails.ts` before its first command, and the guard on the transport refuses every report that was not
 * authorised byte for byte, is not on the write route, or arrives with either flag unset.
 *
 * ## Where the sequence comes from
 *
 * Two sources, and they agree on every byte the client checks.
 *
 * * **Logitech's client**, `tests/logitech/test_file_family_write_route.py`: seven commands, the same for both
 *   models. Reset the file system, open for writing, write in chunks of at most 50 data packets, the
 *   check, the flush only when the check answered `m`, close, and the reboot only when a package asks.
 *   One sequence counter for the whole operation, 0 to 63 and wrapping, shared by commands and data
 *   packets. Stated by Logitech, in their client.
 * * **The 1.4 firmware**, `tests/harmony_300_350/test_harmony_350_file_write.py`, which is the authority, since the
 *   firmware is the spec.
 *   What it adds is what each step does, and three things this file is shaped by: opening
 *   `/cfg/usercfg` for writing erases it before the open is answered; nothing in the firmware bounds the
 *   write to the file's size, so the bound is `assertFileFamilyContainer`'s; and the check compares
 *   the checksum word **stored** at the end of the file with the expected value the host sends,
 *   recomputing nothing.
 *
 * ## Three places this departs from the client, and why
 *
 * * **The end marker is written.** A read of `/cfg/usercfg` comes back four bytes short, because the
 *   open for reading states `end_addr - 0x020000` as the size, and the boot validator demands `PTYY` at
 *   `end_addr`. So the container goes out whole. The first plan for this path said to take the
 *   marker off, and the firmware says the opposite.
 * * **The checksum fields are ours.** The client copies them out of a package's manifest and never
 *   computes one; there is no package here. The firmware uses only the expected value, so the type,
 *   seed, offset and length are filled with the truth about this container (`XOR`, `0x4321`, from 0
 *   over everything below the stored word) and the expected value is the stored word itself.
 * * **The written file is read back and compared**, which the client does not do. It is the rule every
 *   write in this project follows, `CLAUDE.md`, and the check cannot stand in for it: it confirms the
 *   header and the stored word arrived, not the body.
 *
 * **What is not read, and a hardware run will show.** The byte order in which the firmware compares the
 * expected value: the client sends every number big endian and the manifest states its expected value
 * as a number, so the stored little endian word is sent as that number, big endian. If that is the
 * wrong way round the check answers `u`, no flush follows (for a configuration it does nothing anyway),
 * the read back still runs, and the run fails with the answer in its log rather than proceeding.
 *
 * Nothing in this file has been sent to a remote.
 */
import { sameBytes } from '@freeharmony-sdk/base/bytes';
import { authoriseReport } from './authorise.ts';
import { identifiesAUnit } from './identity.ts';
import {
  DATA_PACKET_PAYLOAD,
  DONE_PACKET,
  FILE_CHECK,
  FILE_CLOSE,
  FILE_CONTROL,
  FILE_DEVCTRL,
  FILE_FLUSH,
  FILE_OPEN,
  FILE_REBOOT,
  FILE_REPORT_BYTES,
  FILE_RESET_FILESYSTEM,
  FILE_WRITE,
  OFFSET_HANDLE,
  OFFSET_PARAMETER_COUNT,
  OFFSET_SEQUENCE,
  SEQUENCE_MODULUS,
  decodeFileReply,
  encodeFileRequest,
  expectFileReply,
  parseSysInfo,
  readFile,
  type FileReadOptions,
} from './filepipe.ts';
import {
  FILE_WRITE_DOOR,
  FILE_WRITE_PATHS,
  RailError,
  WRITES_ENABLED,
  assertFileFamilyContainer,
  assertFileWriteAllowed,
  assertFileWriteTarget,
  type FileFamilyContainer,
} from './rails.ts';
import { TRAILER_CHECKSUM_OFFSET, TRAILER_CHECKSUM_SEED } from './trailer.ts';
import type { Transport } from './transport.ts';

export class FileWriteError extends Error {}

/**
 * **A stop asked for and honoured**: every read and every judgement done, and nothing sent that changes the remote,
 * `FileFamilyWrite.stop`.
 */
export class FileWriteStopped extends Error {}

/**
 * Where a file write is, for a caller that shows it, in the order it happens: what the remote holds read, the unit on
 * the cable matched, what the remote holds judged, the write's commands from the open that erases to the last chunk
 * answered, the read back and the check, and the reboot. **Never the account**, which is `say`'s or `log`'s, and never
 * able to stop a write: whatever the observer throws is dropped.
 *
 * * `reading`: the configuration file as the remote holds it, read with the identity file and `/sys/guid` before
 *   anything is judged, `done` bytes in hand of the `total` the open stated, after each piece; nothing for a file of no
 *   bytes. A commit reads it a second time, immediately before the open for writing, and says so again.
 * * `identified`: the remote's identity file and `/sys/guid` read and the unit matched, by its label or `adopted`.
 * * `compared`: what the remote holds judged, `judgeCurrentContent`.
 * * `writing`: `done` 0 immediately before the open for writing, which erases the configuration before the remote
 *   answers it, then each write command answered, out of `total`.
 * * `verifying`: every chunk answered and the file closed, about to be read back.
 * * `reading-back`: the file read back, `done` bytes in hand of the `total` the open stated, after each piece.
 * * `verified`: read back identical and the check answered `m`: the remote holds the new configuration whole.
 * * `restarting`: the reboot is about to be sent.
 */
export type FileWriteStep =
  | { readonly step: 'reading'; readonly done: number; readonly total: number }
  | { readonly step: 'identified'; readonly unit: string }
  | { readonly step: 'compared'; readonly holds: CurrentContent }
  | { readonly step: 'writing'; readonly done: number; readonly total: number }
  | { readonly step: 'verifying' }
  | { readonly step: 'reading-back'; readonly done: number; readonly total: number }
  | { readonly step: 'verified' }
  | { readonly step: 'restarting' };

/** Tell an observer where a write is; what it throws is dropped, `FileWriteStep`. */
function tell(onStep: ((at: FileWriteStep) => void) | undefined, at: FileWriteStep): void {
  try {
    onStep?.(at);
  } catch {
    // A caller's screen is never what stops a write, nor what leaves a remote with no configuration.
  }
}

/** At most this many data packets per write command, the client's `packets.number`. */
export const WRITE_PACKETS_PER_CHUNK = 50;

/** A chunk's reply carries the last data packet's sequence number with this bit set. */
export const CHUNK_REPLY_FLAG = 0x80;

/** And the chunk that ends in the done packet is answered with the done packet's own byte, flagged. */
export const DONE_REPLY = CHUNK_REPLY_FLAG | DONE_PACKET;

/** The check's answer is one character, at byte 7 of its reply: `m` for a match and `u` otherwise. */
export const CHECK_ANSWER_OFFSET = 7;
export const CHECK_MATCH = 0x6d;

/** What the check is told the checksum is, which the firmware parses and does not use. */
export const CHECK_TYPE = 'XOR';

/** The family's end marker, which a read leaves off and a write must put back. */
export const FILE_FAMILY_END_MARKER = new Uint8Array([0x50, 0x54, 0x59, 0x59]);

/**
 * How long each step may take, the client's own timeouts. The open is the long one because the remote
 * erases six 64 KiB blocks before it answers it.
 */
export const TIMEOUT_MS = {
  reset: 30000,
  open: 40000,
  chunk: 30000,
  check: 30000,
  flush: 30000,
  close: 30000,
  /** The reboot is not waited for: the client expects no reply, and the remote restarts. */
  reboot: 2000,
} as const;

/**
 * One operation's sequence numbers: 0 first, 63 last, then 0 again.
 *
 * One counter per operation, shared by every command and every data packet, which is the client's
 * `OperationContext.PacketSequenceNumber`. The done packet takes none.
 */
export class SequenceCounter {
  private next: number;

  /**
   * `start` is where the counter begins, 0 for the file write route. The Harmony Touch's request channel
   * starts later, because Logitech's client numbers the commands it builds ahead of the operation first and
   * the ones it builds while running after them, `touchsession.ts`.
   */
  constructor(start = 0) {
    this.next = start % SEQUENCE_MODULUS;
  }

  take(): number {
    const taken = this.next;
    this.next = (this.next + 1) % SEQUENCE_MODULUS;
    return taken;
  }
}

/** `FF FF seq 01 01 66`: close whatever file is open, so an open cannot be refused for a stale handle. */
export function resetFilesystemReport(sequence: number): Uint8Array {
  return encodeFileRequest(FILE_CONTROL, [{ kind: 'byte', value: FILE_RESET_FILESYSTEM }], sequence);
}

/** `FF FF seq 01 01 00`: restart the remote. */
export function rebootReport(sequence: number): Uint8Array {
  return encodeFileRequest(FILE_CONTROL, [{ kind: 'byte', value: FILE_REBOOT }], sequence);
}

/** `FF 01 seq 03`, the path, `W`, and the size. The firmware replaces the size for `/cfg/usercfg`. */
export function openForWritingReport(path: string, size: number, sequence: number): Uint8Array {
  return encodeFileRequest(FILE_OPEN, [
    { kind: 'string', value: path },
    { kind: 'string', value: 'W' },
    { kind: 'dword', value: size },
  ], sequence);
}

/**
 * `FF 03 seq 02 01 handle 01 count`, the command that opens a chunk.
 *
 * **The count is of packets including this one**, the client's `SetPacketsNumber(m_PacketWriters.Count)`,
 * and the firmware agrees: its counter starts at 1 for the command and adds one per data packet, the
 * done packet included, and it answers when the counter reaches the count. So a full chunk is 51 and a
 * last chunk is its data packets plus two.
 */
export function writeChunkReport(handle: number, count: number, sequence: number): Uint8Array {
  return encodeFileRequest(FILE_WRITE, [
    { kind: 'byte', value: handle },
    { kind: 'byte', value: count },
  ], sequence);
}

/** A data packet: its sequence number, its length, its bytes, and zeroes to the report's end. */
export function dataPacket(sequence: number, payload: Uint8Array): Uint8Array {
  if (payload.length < 1 || payload.length > DATA_PACKET_PAYLOAD) {
    throw new FileWriteError(`a data packet carries 1 to ${DATA_PACKET_PAYLOAD} bytes, not ${payload.length}`);
  }
  if (sequence < 0 || sequence >= SEQUENCE_MODULUS) {
    throw new FileWriteError(`a sequence number runs 0 to ${SEQUENCE_MODULUS - 1}, not ${sequence}`);
  }
  const report = new Uint8Array(FILE_REPORT_BYTES);
  report[0] = sequence;
  report[1] = payload.length;
  report.set(payload, 2);
  return report;
}

/** The done packet, `7E` and padding. */
export function donePacket(): Uint8Array {
  const report = new Uint8Array(FILE_REPORT_BYTES);
  report[0] = DONE_PACKET;
  return report;
}

/**
 * `FF 06 seq 07 01 handle 01 01`, then the type, the seed, the offset, the length and the expected
 * value, which is the client's layout. Only the handle and the expected value are read by the firmware.
 */
export function checkReport(
  handle: number,
  expected: number,
  coveredLength: number,
  sequence: number,
): Uint8Array {
  return encodeFileRequest(FILE_DEVCTRL, [
    { kind: 'byte', value: handle },
    { kind: 'byte', value: FILE_CHECK },
    { kind: 'string', value: CHECK_TYPE },
    { kind: 'word', value: TRAILER_CHECKSUM_SEED },
    { kind: 'dword', value: 0 },
    { kind: 'dword', value: coveredLength },
    { kind: 'word', value: expected },
  ], sequence);
}

/** `FF 05 seq 02 01 handle 01 00`, the flush. The 0 is the flag the firmware does not read. */
export function flushReport(handle: number, sequence: number): Uint8Array {
  return encodeFileRequest(FILE_FLUSH, [
    { kind: 'byte', value: handle },
    { kind: 'byte', value: 0 },
  ], sequence);
}

/** `FF 07 seq 01 01 handle`. */
export function closeReport(handle: number, sequence: number): Uint8Array {
  return encodeFileRequest(FILE_CLOSE, [{ kind: 'byte', value: handle }], sequence);
}

/** One write command's worth of data: its payloads, and whether the done packet follows them. */
export interface WriteChunk {
  readonly payloads: readonly Uint8Array[];
  readonly last: boolean;
}

/**
 * The bytes cut into data packets of 62 and the packets into chunks of 50, the last chunk cut to what
 * is left, which is the client's `PrepareRomData`. The done packet rides on the last chunk.
 */
export function chunksFor(bytes: Uint8Array): WriteChunk[] {
  const payloads: Uint8Array[] = [];
  for (let at = 0; at < bytes.length; at += DATA_PACKET_PAYLOAD) {
    payloads.push(bytes.subarray(at, Math.min(bytes.length, at + DATA_PACKET_PAYLOAD)));
  }
  const chunks: WriteChunk[] = [];
  for (let at = 0; at < payloads.length; at += WRITE_PACKETS_PER_CHUNK) {
    chunks.push({
      payloads: payloads.slice(at, at + WRITE_PACKETS_PER_CHUNK),
      last: at + WRITE_PACKETS_PER_CHUNK >= payloads.length,
    });
  }
  return chunks;
}

/** The container with the family's end marker after it, for bytes read off a remote. */
export function withEndMarker(asRead: Uint8Array): Uint8Array {
  const whole = new Uint8Array(asRead.length + FILE_FAMILY_END_MARKER.length);
  whole.set(asRead, 0);
  whole.set(FILE_FAMILY_END_MARKER, asRead.length);
  return whole;
}

/** Whether these bytes, as read off a remote, are a whole configuration once the marker is back. */
function holdsAConfiguration(asRead: Uint8Array): boolean {
  if (asRead.length === 0) return false;
  try {
    assertFileFamilyContainer(withEndMarker(asRead));
    return true;
  } catch {
    return false;
  }
}

/**
 * What the remote holds before the write, judged against the two things the caller can restore. Through an adoption
 * record the copy compared is the one the record says the remote was left holding, its backup or what the last sync
 * wrote, so a match there is `what its record says` and never `the backup`. **`another configuration`** is a whole
 * configuration that is neither, met through an adoption record whose write was asked to go on all the same,
 * `AdoptedFileFamilyWrite.whenTheRemoteDiffers`; no other write passes it. **`not read`** is a write through an
 * adoption record asked for no backup, `AdoptedFileFamilyWrite.noBackup`, which neither reads nor judges the file.
 */
export type CurrentContent =
  | 'the backup'
  | 'what its record says'
  | 'this configuration'
  | 'no configuration'
  | 'another configuration'
  | 'not read';

/**
 * Throws unless erasing what the remote holds now loses nothing the lab cannot put back.
 *
 * **The file family's form of "no write without a verified dump of this exact unit"**, `CLAUDE.md`.
 * The open for writing destroys the configuration before it answers, so what matters is that the bytes
 * it destroys exist somewhere else. Three states pass, and the third is what keeps a failed write
 * recoverable rather than locked:
 *
 * * the remote holds **the backup**, which is the first write to a unit
 * * it holds **this configuration** already, a rerun of the same write
 * * it holds **no configuration**: nothing reads back, or what does is not a whole container, which is
 *   what a write that stopped part way leaves. There is nothing left to lose, and refusing would leave
 *   the remote with no route back to its backup.
 *
 * A remote holding a whole configuration that is neither is refused: that is a configuration the lab
 * does not hold, and erasing it is the one loss here that nothing can undo.
 *
 * `backup` is accepted as read, four bytes short, or whole; it has to be a whole configuration either
 * way, because a backup that is not one restores nothing.
 */
export function judgeCurrentContent(
  current: Uint8Array,
  backup: Uint8Array,
  container: Uint8Array,
): CurrentContent {
  let backupAsRead: Uint8Array;
  if (holdsAConfiguration(backup)) {
    backupAsRead = backup;
  } else {
    try {
      assertFileFamilyContainer(backup);
    } catch (error: unknown) {
      throw new RailError(
        `the backup is not a whole configuration for this family, so it could not restore the remote: ${
          error instanceof Error ? error.message : String(error)}`,
      );
    }
    backupAsRead = backup.subarray(0, backup.length - FILE_FAMILY_END_MARKER.length);
  }
  if (sameBytes(current, backupAsRead)) return 'the backup';
  if (sameBytes(current, container.subarray(0, container.length - FILE_FAMILY_END_MARKER.length))) {
    return 'this configuration';
  }
  if (!holdsAConfiguration(current)) return 'no configuration';
  throw new RailError(
    `the remote holds a ${current.length} byte configuration that is neither the backup nor the one being `
      + 'written. Opening /cfg/usercfg for writing would erase it, and the lab has no copy: read it into '
      + 'the lab first and name that as the backup',
  );
}

/**
 * **A user's own Harmony 300 or 350 that does not hold what its adoption record says**: a whole configuration that is
 * neither the record's nor the one being written, met where the write was asked to stop there,
 * `AdoptedFileFamilyWrite.whenTheRemoteDiffers`. Nothing was sent that changes the remote. A `RailError`, so a caller
 * that handles every refusal handles this one; a class of its own, so a caller that offers a backup and the choice to
 * write anyway can tell it apart.
 */
export class RecordNotHeld extends RailError {}

/**
 * How the adoption door judges what a remote holds: whether it is a user's own remote, and what its write does with a
 * whole configuration that is neither the record's nor the one being written. A bench unit's write is never given one.
 */
interface AdoptedJudgement {
  readonly whenTheRemoteDiffers: 'stop' | 'write';
  /** `AdoptedFileFamilyWrite.noBackup`: the file is not read, so nothing is judged. */
  readonly noBackup: boolean;
}

/**
 * `judgeCurrentContent`, with the refusal worded for a user's own remote where `adopted` is given: the copy a sync
 * holds is the one its adoption record says the remote was left holding, and the lab is the bench's word, so the same
 * refusal says that instead, as a `RecordNotHeld`; or, where the write was asked to go on all the same, `another
 * configuration`. The judgement itself is the same function on the same bytes.
 */
function judgedAgainst(
  adopted: AdoptedJudgement | undefined,
  current: Uint8Array | undefined,
  backup: Uint8Array,
  container: Uint8Array,
): CurrentContent {

  // With no backup the file was not read, so there is nothing to judge; only that door leaves it unread.
  if (adopted?.noBackup === true) return 'not read';
  if (current === undefined) throw new RailError('the configuration file was not read, so what it holds cannot be judged');

  try {
    const judged = judgeCurrentContent(current, backup, container);
    return adopted !== undefined && judged === 'the backup' ? 'what its record says' : judged;
  } catch (error: unknown) {
    const differs = error instanceof RailError && error.message.startsWith('the remote holds');
    if (adopted === undefined || !differs) throw error;
    if (adopted.whenTheRemoteDiffers === 'write') return 'another configuration';
    throw new RecordNotHeld(`the remote holds a ${current.length} byte configuration that is neither the one its `
      + 'adoption record says it was left holding nor the one being written, so it was changed since the record; '
      + 'opening its configuration file for writing would erase it');
  }

}

/** What the file write path reads off a remote before it decides anything, every one of them a read. */
export interface FileWriteFacts {
  readonly sysinfo: ReadonlyMap<string, string>;
  /** `/sys/guid`, the unit's identity block. Never printed whole: it identifies a piece of hardware. */
  readonly guid: Uint8Array;
  /**
   * `/cfg/usercfg` as the remote serves it, four bytes short of a container; absent where it was not read, a write
   * through an adoption record asked for no backup, `AdoptedFileFamilyWrite.noBackup`.
   */
  readonly current?: Uint8Array;
}

/**
 * Read the three files the write is judged on: the identity file, `/sys/guid` and the configuration.
 * All three are on `INERT_PATHS` and go through `readFile`, ping, open for reading, read and close.
 * `options` are the configuration's read's, its progress among them, `FileReadOptions`; the two small
 * files report none. `content` false leaves the configuration unread, for a write with no backup.
 */
export async function readFileWriteFacts(
  transport: Transport,
  options: FileReadOptions = {},
  content = true,
): Promise<FileWriteFacts> {

  const sysinfo = parseSysInfo(Buffer.from(await readFile(transport, '/sys/sysinfo')).toString('ascii'));
  const guid = await readFile(transport, '/sys/guid');

  if (!content) return { sysinfo, guid };

  const current = await readFile(transport, '/cfg/usercfg', options);

  return { sysinfo, guid, current };

}

/** How much of `/cfg/usercfg` the facts hold, for the account. */
const servedAs = (facts: FileWriteFacts): string => (facts.current === undefined ? 'not read, as asked'
  : `${facts.current.length} bytes`);

/** The progress of a read of the configuration file, told to a write's observer as `step`. */
function readingAs(
  onStep: ((at: FileWriteStep) => void) | undefined,
  step: 'reading' | 'reading-back',
): FileReadOptions {

  return {
    onProgress: (progress) => tell(onStep, {
      step,
      done: progress.done,
      total: progress.total,
    }),
  };

}

/** What a caller asks for. Every fact about the remote is read off it rather than taken from here. */
export interface FileConfigWrite {
  /** Must be `/cfg/usercfg`; anything else is refused by the rail. */
  readonly path: string;
  /** The whole container, its end marker included. */
  readonly container: Uint8Array;
  /** The unit this is meant for, from the lab's unit record. */
  readonly permittedUnit: Uint8Array;
  /** The lab's copy of what the unit held, as read or whole. */
  readonly backup: Uint8Array;
  /** Send the reboot after a verified write. Never sent after a failed one. */
  readonly reboot: boolean;
  /** Every line of the account, as it happens, so a caller can journal it before the next step. */
  readonly log?: (line: string) => void;
  /** Where the write is, from the open that erases on, `FileWriteStep`; what it throws is dropped. */
  readonly onStep?: (step: FileWriteStep) => void;
}

export interface FileWriteResult {
  readonly before: CurrentContent;
  readonly container: FileFamilyContainer;
  readonly chunks: number;
  readonly dataPackets: number;
  /** The check's answer character, `m` or `u`. */
  readonly checkAnswer: string;
  readonly readBackLength: number;
  readonly rebooted: boolean;
}

/** Send one report the write path has decided on: authorised for exactly these bytes, then written. */
async function send(transport: Transport, report: Uint8Array): Promise<void> {
  authoriseReport(transport, report);
  await transport.write(report);
}

async function awaitReply(transport: Transport, command: number, timeoutMs: number, step: string): Promise<Uint8Array> {
  const report = await transport.read(timeoutMs);
  if (report === undefined) {
    throw new FileWriteError(`no reply to the ${step} within ${timeoutMs} ms`);
  }
  try {
    return expectFileReply(decodeFileReply(report), command).bytes;
  } catch (error: unknown) {
    throw new FileWriteError(`the ${step}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// ---------------------------------------------------------------------------------------------------
// Our record, and the firmware builds it is read for
// ---------------------------------------------------------------------------------------------------

/**
 * The firmware builds of this family a configuration carrying our record may be written to, by skin, each build
 * as the remote's identity file states it in `fw_ver`: the Harmony 350's skin and the Harmony 300's two.
 *
 * @privateRemarks
 * A build of ours puts a record naming the document it was built from into base slot 0, and the codec's
 * family lists the builds whose firmware was read and found never to look there, `NO_SCREEN_RECORD_READ_ON`. Only
 * the write knows which build the remote on the cable runs, so the write is where an unread build is refused.
 *
 * **A copy of the codec's list, held to it by a test**, `packages/remote/test/write/record-builds.test.ts`, because
 * this package cannot import the codec: the dependency runs the other way. The codec states a build as its image
 * does, `1.4`, and the identity file as `1.4.0`, so the test compares the two forms; this list keeps the remote's
 * form so the comparison here is exact and a `1.4.1` would be refused rather than taken for `1.4`.
 */
export const FILE_RECORD_READ_ON: Readonly<Record<number, readonly string[]>> = {
  0x68: ['1.4.0'],
  0x4e: ['1.4.0'],
  0x4f: ['1.4.0'],
};

/**
 * The two marks a record of ours opens with: a record as built, and one an edit retired, whose bytes stay where
 * they were. Both are bytes in base slot 0 that a firmware build might read, so both need a build that does not.
 */
const RECORD_MARKS = ['FHSDKREC', 'FHSDKOLD'].map((mark) => new TextEncoder().encode(mark));

/**
 * Whether `container` holds either mark anywhere.
 *
 * A search rather than a reading of base slot 0, since this package has no reader of the container's structure.
 * The search can only err towards a refusal: eight bytes that spell a mark somewhere else, in a label a person
 * typed for instance, make a record seem present, and the write then asks for a build that is listed, which the
 * bench units run anyway.
 */
export function carriesOurRecord(container: Uint8Array): boolean {
  return RECORD_MARKS.some((mark) => {
    for (let at = container.indexOf(mark[0]!); at >= 0 && at + mark.length <= container.length;
      at = container.indexOf(mark[0]!, at + 1)) {
      if (mark.every((byte, k) => container[at + k] === byte)) return true;
    }
    return false;
  });
}

/**
 * Throws a `RailError` when `container` carries our record and the remote whose identity file is `sysinfo` runs a
 * firmware build `FILE_RECORD_READ_ON` does not list for its skin. A container with no record passes on any build:
 * what it holds is Logitech's own layout, which every build reads.
 */
export function assertRecordReadOn(sysinfo: ReadonlyMap<string, string>, container: Uint8Array): void {
  if (!carriesOurRecord(container)) return;
  const stated = sysinfo.get('skin');
  const skin = stated === undefined ? Number.NaN : Number.parseInt(stated, 16);
  const build = sysinfo.get('fw_ver');
  const read = Object.hasOwn(FILE_RECORD_READ_ON, skin) ? FILE_RECORD_READ_ON[skin]! : [];
  if (build === undefined || !read.includes(build)) {
    throw new RailError(`the configuration carries our record, and the remote states firmware ${build ?? 'nothing'} `
      + `on skin ${stated ?? 'nothing'}, a build nobody has read for whether it reaches the record; read for it: `
      + `${read.join(', ') || 'none on this skin'}`);
  }
}

/**
 * Write `request.container` to `/cfg/usercfg` and read it back.
 *
 * In order, and every line goes to `request.log` before the next command is sent:
 *
 * 1. **Read the facts**: the identity file, `/sys/guid` and the configuration as it stands. Reads only.
 * 2. **Judge them**: `assertFileWriteAllowed`, the two flags, the path, the architecture, the packet
 *    length, the unit and the container; `assertRecordReadOn`, so a container carrying our record reaches only a
 *    firmware build read for it; then `judgeCurrentContent`, so nothing the lab cannot restore
 *    is erased. Nothing has been sent that changes the remote until both have passed.
 * 3. **Reset the file system**, which only closes an open file.
 * 4. **Open `/cfg/usercfg` for writing**, which erases it. From here a failure leaves the remote with no
 *    configuration, and the backup is how it gets one back: this path again with the backup.
 * 5. **Write it in chunks**, every chunk's reply checked against the sequence number it must carry.
 *    Exactly the container's bytes go out and no more, since the firmware bounds nothing.
 * 6. **The check**, with the stored checksum word as the expected value; **the flush** only on `m`.
 * 7. **Close.**
 * 8. **Read it back** and compare byte for byte with what was sent less the end marker, which a read
 *    does not serve. A mismatch, or a check that did not answer `m`, is a failure, thrown after the
 *    account of both is logged, and no reboot follows it.
 * 9. **The reboot**, when asked for, so the remote validates and loads what it now holds.
 */
export async function writeFileConfig(
  transport: Transport,
  request: FileConfigWrite,
): Promise<FileWriteResult> {
  return writeFileConfigAs(transport, request, undefined);
}

/**
 * `writeFileConfig`, and for a user's own remote judged as the adoption door judges it, `judgedAgainst`: the one place a
 * whole configuration that is neither the record's nor the one being written may be written over, where the write was
 * asked to go on all the same. Not exported, so no bench caller can pass the door's judgement.
 */
async function writeFileConfigAs(
  transport: Transport,
  request: FileConfigWrite,
  adopted: AdoptedJudgement | undefined,
): Promise<FileWriteResult> {
  const log = request.log ?? ((): void => undefined);

  // 0. **A run that stopped after its open leaves `/cfg/usercfg` open for writing**, and the firmware
  // refuses to open any other file while one is open, so the identity read fails and the unit cannot be
  // checked: measured on a Harmony 350 whose first write stopped after the erase. So when the first read
  // fails and both flags are set, a file system reset goes out and the read is tried once more. The reset
  // only closes an open file, read in the firmware, and the family is already fixed by the product id the
  // transport opened; without the flags the failure stands, so the shipped state still sends nothing.
  let facts: Awaited<ReturnType<typeof readFileWriteFacts>>;
  // With no backup the configuration file is not read, here as before the dry run's judgement.
  const content = adopted?.noBackup !== true;
  try {
    facts = await readFileWriteFacts(transport, readingAs(request.onStep, 'reading'), content);
  } catch (error: unknown) {
    if (!(WRITES_ENABLED && FILE_WRITE_DOOR)) throw error;
    log(`the reads failed (${error instanceof Error ? error.message : String(error)}); a file left open `
      + 'by an interrupted run does that, so a file system reset closes it and the reads go again');
    await send(transport, resetFilesystemReport(0));
    await awaitReply(transport, FILE_CONTROL, TIMEOUT_MS.reset, 'file system reset before the reads');
    facts = await readFileWriteFacts(transport, readingAs(request.onStep, 'reading'), content);
  }
  log(`read: architecture ${facts.sysinfo.get('arch') ?? '?'}, skin ${facts.sysinfo.get('skin') ?? '?'}, `
    + `firmware ${facts.sysinfo.get('fw_ver') ?? '?'}, /cfg/usercfg ${servedAs(facts)}`);
  const container = assertFileWriteAllowed({
    path: request.path,
    sysinfo: facts.sysinfo,
    guid: facts.guid,
    permittedUnit: request.permittedUnit,
    container: request.container,
  });
  // Our record only on a firmware build read for it, judged on the build the remote just stated.
  assertRecordReadOn(facts.sysinfo, request.container);
  log(`the unit matches its record, and the container is ${request.container.length} bytes with `
    + `checksum 0x${container.storedChecksum.toString(16).padStart(4, '0')}`);
  const before = judgedAgainst(adopted, facts.current, request.backup, request.container);
  log(before === 'another configuration'
    ? 'the remote holds another configuration than its record says, and the write was asked to go on all the same, '
      + 'so it is erased with no copy kept'
    : before === 'not read'
      ? 'no backup was asked for, so what the remote holds was neither read nor judged, and is erased with no copy kept'
      : `the remote holds ${before}, so nothing the lab cannot restore is erased`);

  const sequence = new SequenceCounter();

  // 3. The reset. Its reply carries no parameter, which is what the client checks, at byte 3.
  await send(transport, resetFilesystemReport(sequence.take()));
  const reset = await awaitReply(transport, FILE_CONTROL, TIMEOUT_MS.reset, 'file system reset');
  if (reset[OFFSET_PARAMETER_COUNT] !== 0) {
    throw new FileWriteError(`the file system reset answered with ${reset[OFFSET_PARAMETER_COUNT]} parameters, not 0`);
  }
  log('file system reset: answered');

  // 4. The open, which erases. Its reply echoes the sequence number and carries the handle.
  const chunks = chunksFor(request.container);
  tell(request.onStep, { step: 'writing', done: 0, total: chunks.length });
  const openSequence = sequence.take();
  log(`opening ${request.path} for writing: the remote erases its configuration before it answers`);
  await send(transport, openForWritingReport(request.path, request.container.length, openSequence));
  const opened = await awaitReply(transport, FILE_OPEN, TIMEOUT_MS.open, 'open for writing');
  // **The reply sets the high bit of the sequence it echoes**: a Harmony 350 answered an open sent with
  // sequence 1 with 129, `0x80 | 1`, on its first write, and this check stopped the run there, after the
  // erase. The chunk replies already carry the bit, so the rule is one rule across the commands. Plain
  // echo is still accepted, since nothing has shown which form every command uses; `0xFF` is the error
  // marker and matches neither.
  const echoed = opened[OFFSET_SEQUENCE];
  if (echoed !== openSequence && echoed !== (CHUNK_REPLY_FLAG | openSequence)) {
    throw new FileWriteError(`the open's reply carries sequence ${echoed}, not ${openSequence} or ${CHUNK_REPLY_FLAG | openSequence}`);
  }
  const handle = opened[OFFSET_HANDLE] as number;
  log(`opened: handle ${handle}`);

  // **No close after a failure, deliberately.** A failure part way through a chunk leaves the firmware
  // counting data packets, and it parses whatever arrives next as one: a close would be read as a data
  // packet of seven bytes and programmed into the flash after the last good one. The next run's file
  // system reset is what closes a handle left open, which is the reason the client sends it first.
  let closed = false;
  let checkAnswer = '';
  let dataPackets = 0;
  try {
    // 5. The chunks. The count includes the command and, on the last chunk, the done packet: Logitech's
    // driver emits the template's done packet on the last pass of its repeat only. For one run this sent
    // it on every chunk, on a wrong guess at why a Harmony 350 stopped after chunk 1; the cause was the
    // transport dropping a leading zero byte, `transportOverFileDevice`, and the firmware accepts both.
    let sent = 0;
    for (const [index, chunk] of chunks.entries()) {
      const count = 1 + chunk.payloads.length + (chunk.last ? 1 : 0);
      await send(transport, writeChunkReport(handle, count, sequence.take()));
      let lastSequence = -1;
      for (const payload of chunk.payloads) {
        lastSequence = sequence.take();
        await send(transport, dataPacket(lastSequence, payload));
        sent += payload.length;
        dataPackets += 1;
      }
      if (chunk.last) await send(transport, donePacket());
      const reply = await awaitReply(transport, FILE_WRITE, TIMEOUT_MS.chunk, `write chunk ${index + 1}`);
      const expected = chunk.last ? DONE_REPLY : CHUNK_REPLY_FLAG | lastSequence;
      if (reply[OFFSET_SEQUENCE] !== expected) {
        throw new FileWriteError(
          `chunk ${index + 1} of ${chunks.length} was answered with 0x${(reply[OFFSET_SEQUENCE] ?? 0).toString(16)}, `
            + `not 0x${expected.toString(16)}`,
        );
      }
      log(`chunk ${index + 1} of ${chunks.length}: ${chunk.payloads.length} packets, ${sent} of `
        + `${request.container.length} bytes, answered 0x${expected.toString(16)}`);
      tell(request.onStep, { step: 'writing', done: index + 1, total: chunks.length });
    }
    // The firmware bounds nothing, so this is the writer bounding itself, checked rather than assumed.
    if (sent !== request.container.length) {
      throw new FileWriteError(`sent ${sent} bytes of a ${request.container.length} byte container, which is a bug`);
    }

    // 6. The check, then the flush only on `m`.
    await send(transport, checkReport(
      handle,
      container.storedChecksum,
      request.container.length - TRAILER_CHECKSUM_OFFSET,
      sequence.take(),
    ));
    const checked = await awaitReply(transport, FILE_DEVCTRL, TIMEOUT_MS.check, 'check');
    checkAnswer = String.fromCharCode(checked[CHECK_ANSWER_OFFSET] ?? 0);
    log(`check: answered ${JSON.stringify(checkAnswer)}${checked[CHECK_ANSWER_OFFSET] === CHECK_MATCH
      ? ', the stored checksum arrived' : ', not a match, so no flush'}`);
    if (checked[CHECK_ANSWER_OFFSET] === CHECK_MATCH) {
      await send(transport, flushReport(handle, sequence.take()));
      await awaitReply(transport, FILE_FLUSH, TIMEOUT_MS.flush, 'flush');
      log('flush: answered');
    }

    // 7. Close.
    await send(transport, closeReport(handle, sequence.take()));
    closed = true;
    await awaitReply(transport, FILE_CLOSE, TIMEOUT_MS.close, 'close');
    log('closed');
  } finally {
    if (!closed) {
      log('stopped with the file open: nothing more is sent, and the next run\'s file system reset closes it');
    }
  }

  // 8. The read back, through the read path, and the comparison.
  tell(request.onStep, { step: 'verifying' });
  const back = await readFile(transport, request.path, readingAs(request.onStep, 'reading-back'));
  const wanted = request.container.subarray(0, container.readLength);
  let difference: number | undefined;
  for (let i = 0; i < Math.max(back.length, wanted.length); i += 1) {
    if (back[i] !== wanted[i]) {
      difference = i;
      break;
    }
  }
  if (difference === undefined) {
    log(`read back ${back.length} bytes: identical to what was sent, less the end marker the remote does not serve`);
  } else {
    log(`read back ${back.length} bytes against ${wanted.length} sent: they differ from byte ${difference}`);
  }
  if (difference !== undefined || checkAnswer !== 'm') {
    throw new FileWriteError(
      `the write did not verify: ${difference === undefined ? '' : `the read back differs from byte ${difference}`}`
        + `${difference !== undefined && checkAnswer !== 'm' ? ', and ' : ''}`
        + `${checkAnswer === 'm' ? '' : `the check answered ${JSON.stringify(checkAnswer)}`}. No reboot was sent; `
        + 'write the backup through this path to put the unit back',
    );
  }

  tell(request.onStep, { step: 'verified' });

  // 9. The reboot, which nothing acknowledges reliably: the remote restarts.
  let rebooted = false;
  if (request.reboot) {
    tell(request.onStep, { step: 'restarting' });
    await send(transport, rebootReport(sequence.take()));
    await transport.read(TIMEOUT_MS.reboot).catch(() => undefined);
    rebooted = true;
    log('reboot sent');
  }

  return {
    before,
    container,
    chunks: chunks.length,
    dataPackets,
    checkAnswer,
    readBackLength: back.length,
    rebooted,
  };
}

// ---------------------------------------------------------------------------------------------------
// The whole run, from the container to the closed transport
// ---------------------------------------------------------------------------------------------------

/**
 * **The units of this family that may be written, and no others**: each by the label of its record,
 * with its model and the skin its identity file states, `0x68` for a Harmony 350 and `0x4f` for a Harmony 300, a
 * second reading that costs nothing beside `/sys/guid`, which is the only thing on the cable that tells two units
 * apart, since both models enumerate as `0xC124`. This was `write-file-config.ts`'s table until the run moved into
 * the library, and an independent review of that move found it had become a caller's parameter; so it is the library's, the
 * script's table is this one, and `writeFileFamilyConfiguration` refuses any other label before it opens anything.
 */
export const FILE_FAMILY_UNITS: Readonly<Record<string, { readonly model: string; readonly skin: number }>> = {
  h350: { model: 'Harmony 350', skin: 0x68 },
  h300: { model: 'Harmony 300', skin: 0x4f },
};

/** The unit a file write is meant for, as the caller records it. */
export interface FileFamilyUnit {
  /** The name of its record; refused unless it is a key of `FILE_FAMILY_UNITS`, which gives its model and skin. */
  readonly label: string;
  /** Where the record is kept, for the account's line that the unit matched it. */
  readonly record: string;
}

/** What a caller has: the unit's record, the container and the backup, and what the script's flags say. */
export interface FileFamilyWrite {
  readonly unit: FileFamilyUnit;
  /** The unit's identity, `/sys/guid` as recorded. */
  readonly permittedUnit: Uint8Array;
  /**
   * The container to write, by the name the account calls it and its bytes: whole, or as a remote serves it,
   * four bytes short, when the end marker is all that is missing; anything else is refused.
   */
  readonly container: { readonly name: string; readonly bytes: Uint8Array };
  /** The caller's copy of what the unit holds now, as read or whole, `judgeCurrentContent`. */
  readonly backup: Uint8Array;
  /** Write. Without it the run reads only and says what a commit would do, the script's dry run. */
  readonly commit: boolean;
  /** Send the reboot after a verified write; the script's `--no-reboot` is false. */
  readonly reboot: boolean;
  /** Open the remote, `openFileBasedRemote` for the script; called once the container has passed. */
  open(): Promise<Transport>;
  /**
   * Each line of the account, without its newline, as it happens, so a caller can journal it first. **Required**:
   * the open for writing erases the configuration before it answers, so a killed run's account of itself is the
   * only record of what it sent, and a write that keeps none is not one this offers.
   */
  readonly say: (line: string) => void;
  /** Called once a commit has been judged and immediately before its first command, where a caller arms its interrupt. */
  readonly onCommit?: () => void;
  /** Where the run is, `FileWriteStep`, for a caller that shows it; never the account, and what it throws is dropped. */
  readonly onStep?: (step: FileWriteStep) => void;
  /**
   * Ask the run to stop. Honoured at one point only: on a commit, after every read and every judgement, before
   * `onCommit` and the first command that changes the remote, where the run ends with `FileWriteStopped` and nothing
   * sent. Asked later it is not honoured, because the open for writing erases the configuration before it answers.
   */
  readonly stop?: AbortSignal;
}

/**
 * **The models whose configuration file this writes onto a user's own remote, through an adoption record**, the
 * second door beside `FILE_FAMILY_UNITS`: `AdoptedFileFamilyWrite`.
 *
 * @privateRemarks
 * The Harmony 300 and 350 are among the models whose write path a demonstration was performed on.
 * A model added here is a line beside the demonstration that earns it, as a unit is a line in `FILE_FAMILY_UNITS`.
 */
export const ADOPTED_FILE_WRITE_MODELS = ['Harmony 300', 'Harmony 350'] as const;

/**
 * **A user's own Harmony 300 or 350, as its adoption record states it**: the model, the skin its identity file states,
 * the unit's identity and the firmware build it ran when the record was taken. What the remote holds is not here: it
 * is the write's `backup`, the record's backup or what the last write through the record left.
 *
 * @privateRemarks
 * Plain values rather than the record itself, because the record's reader is in a package above this
 * one; the same shape the configuration write takes for a user's own remote, with the skin beside it, since the skin
 * is the second reading this write takes of which unit it is.
 */
export interface AdoptedFileUnit {
  /** The model, one of `ADOPTED_FILE_WRITE_MODELS`; any other is refused before anything is opened. */
  readonly model: string;
  /** The skin the remote's identity file stated when it was adopted, which it has to state again. */
  readonly skin: number;
  /** The unit's identity as the record holds it, which `/sys/guid` has to match, by `assertFileWriteTarget`. */
  readonly identity: Uint8Array;
  /** The firmware build the record says the remote runs, as its identity file states one: `1.4.0`. */
  readonly firmware: string;
}

/**
 * **What `writeFileFamilyConfiguration` is given for a user's own remote**, the second door beside
 * `FILE_FAMILY_UNITS`: what a write to a unit of the list is given but the unit and its identity, and the adopted unit
 * in their place. `backup` is what the record says the remote holds.
 *
 * **What it adds to every rail of the write, none of which moves**: the model has to be one of
 * `ADOPTED_FILE_WRITE_MODELS`, the skin one whose builds were read, the build the record states one of those, and the
 * identity one that tells a unit apart, each refused before anything is opened; on the cable the remote has to state
 * the record's skin and a build that was read, in a dry run as in a commit, and its `/sys/guid` has to match the
 * record's identity. What the remote holds is judged as for any unit, `judgeCurrentContent`, against the record's copy.
 */
export interface AdoptedFileFamilyWrite extends Omit<FileFamilyWrite, 'unit' | 'permittedUnit'> {
  readonly adopted: AdoptedFileUnit;
  /**
   * **What the write does with a remote holding a whole configuration that is neither the record's nor the one being
   * written**, a remote changed since the record. Absent, `stop`: refused with `RecordNotHeld`, nothing sent that
   * changes it. `write`: written over all the same, with no copy kept, since the backup is the adoption's and whether to
   * write a remote that differs is the application's choice. Every other judgement stands: the unit, the skin, the
   * build and our record.
   */
  readonly whenTheRemoteDiffers?: 'stop' | 'write';
  /**
   * **No backup**: the configuration file is not read before the open for writing erases it, neither for the dry
   * run's judgement nor for the commit's, so what the remote holds is not compared with the record and nothing of it is
   * kept; `whenTheRemoteDiffers` is not read. The identity file and `/sys/guid` are read and judged as ever, and the
   * file written is read back and compared as ever.
   */
  readonly noBackup?: boolean;
}

/** The label an adopted unit goes by in the account, which no unit of `FILE_FAMILY_UNITS` has. */
const ADOPTED_LABEL = 'adopted';

/** The builds a skin of this family is written on through an adoption record: those read for our record. */
function adoptedBuilds(skin: number): readonly string[] {
  return Object.hasOwn(FILE_RECORD_READ_ON, skin) ? FILE_RECORD_READ_ON[skin]! : [];
}

/**
 * The adopted unit as the write's unit, after every check that needs no remote: the refusals of
 * `AdoptedFileFamilyWrite` that come before anything is opened, in its order.
 */
function adoptedFileUnit(adopted: AdoptedFileUnit): { readonly model: string; readonly skin: number } {

  if (!(ADOPTED_FILE_WRITE_MODELS as readonly string[]).includes(adopted.model)) {
    throw new RailError(`a ${adopted.model} is not a model whose configuration file this writes onto a user's own `
      + `remote: those are ${ADOPTED_FILE_WRITE_MODELS.join(', ')}. Refusing before anything is opened.`);
  }

  // The build the record states, before anything is opened, so a user on a build nobody has read is told so without
  // the remote being touched; the build the remote states is held to the same list again once it is opened.
  const builds = adoptedBuilds(adopted.skin);

  if (!builds.includes(adopted.firmware)) {
    throw new RailError(`the record says the ${adopted.model} of skin ${adopted.skin} runs firmware `
      + `${adopted.firmware}, and a configuration of ours is written on build ${builds.join(' and ') || 'none of that skin'} `
      + 'only, the builds read for whether they reach our record. Refusing before anything is opened.');
  }

  // An identity that tells no unit apart would match every remote of the model, the trap `sameUnit` refuses on the
  // cable; refused here as well, so a record that carries one never reaches the open.
  if (!identifiesAUnit(adopted.identity)) {
    throw new RailError('the record\'s unit identity carries no per unit value, so nothing can say whether the '
      + 'remote on the cable is that unit. Refusing before anything is opened.');
  }

  return { model: adopted.model, skin: adopted.skin };

}

export interface FileFamilyWriteResult {
  /** The container as written, or as a commit would write it: whole, its end marker included. */
  readonly container: Uint8Array;
  /** Whether the end marker had to be put back on bytes as a remote serves them. */
  readonly markerPutBack: boolean;
  readonly chunks: number;
  readonly dataPackets: number;
  /** What the remote held, judged before anything was sent that changes it. */
  readonly before: CurrentContent;
  /** The write's own result, when this was a commit. */
  readonly written?: FileWriteResult;
}

/**
 * Put a configuration onto a Harmony 300 or Harmony 350 and read it back: the library half of
 * `bin/write-file-config.ts`, so an application writes one through the same function.
 *
 * In order, and every line goes to `say` before the next step:
 *
 * 0. **The unit**, before anything else: its label has to be one of `FILE_FAMILY_UNITS`, which gives its model and
 *    skin; or, for a user's own remote, its adoption record's model, skin, build and identity are judged,
 *    `AdoptedFileFamilyWrite`.
 * 1. **The container**, before anything is opened: `assertFileFamilyContainer`, and when that refuses, the same
 *    rail on the bytes with the end marker put back, which is what a file read off a remote needs.
 * 2. **`open`**, the caller's.
 * 3. **The facts**, `readFileWriteFacts`, reads only; the skin the remote states against the unit's model, and for a
 *    user's own remote the build it states against the builds read.
 * 4. **The same judgement a commit makes, without the flags**, so a dry run refuses where a commit would:
 *    `assertFileWriteTarget`, `assertRecordReadOn`, then `judgeCurrentContent`.
 * 5. Without `commit`, the account of what a commit would send, and nothing more.
 * 6. With it, a stop honoured if one was asked, then `onCommit`, then `writeFileConfig`, whose own
 *    `assertFileWriteAllowed` is the rail with the two flags, and whose docstring is the sequence. Its result is
 *    reported.
 * 7. The transport closed, whatever happened.
 *
 * **The rails did not move**: each is asserted on the inputs and at the point the script asserted it, and
 * every command still goes through `writeFileConfig` and the guard on the transport. A refusal is a
 * `RailError` whose message is the line the script printed; a fault of the remote is the `FileWriteError` or
 * transport error it was.
 */
export async function writeFileFamilyConfiguration(
  request: FileFamilyWrite | AdoptedFileFamilyWrite,
): Promise<FileFamilyWriteResult> {
  const say = request.say;
  const { backup, reboot } = request;
  const configPath = request.container.name;
  // The door this write came through: the library's list, or an adoption record. Asked once, here.
  const adopted = 'adopted' in request ? request.adopted : undefined;
  // How the door judges what the remote holds, for a user's own remote only.
  const judgement: AdoptedJudgement | undefined = 'adopted' in request
    ? { whenTheRemoteDiffers: request.whenTheRemoteDiffers ?? 'stop', noBackup: request.noBackup === true }
    : undefined;

  // The unit, from the library's list and from nothing the caller says but its label, before anything else; or the
  // adopted unit, judged on everything its record says before anything else.
  let unit: { readonly label: string; readonly record: string; readonly model: string; readonly skin: number };
  let permittedUnit: Uint8Array;
  if ('adopted' in request) {
    unit = { label: ADOPTED_LABEL, record: 'the adoption record', ...adoptedFileUnit(request.adopted) };
    permittedUnit = request.adopted.identity;
  } else {
    const label = request.unit.label;
    const known = Object.hasOwn(FILE_FAMILY_UNITS, label) ? FILE_FAMILY_UNITS[label] : undefined;
    if (known === undefined) {
      throw new RailError(`${label} is not a unit of this family this may write: the units are the library's, `
        + `${Object.keys(FILE_FAMILY_UNITS).join(', ')}. Refusing before anything is opened.`);
    }
    unit = { label, record: request.unit.record, ...known };
    permittedUnit = request.permittedUnit;
  }

  // The container: whole, or as read and short of its end marker by exactly four bytes.
  let container: Uint8Array = request.container.bytes;
  let markerPutBack = false;
  try {
    assertFileFamilyContainer(container);
  } catch (whole: unknown) {
    const marked = withEndMarker(container);
    try {
      assertFileFamilyContainer(marked);
    } catch {
      throw new RailError(`${configPath} is not a whole configuration for this family: ${
        whole instanceof Error ? whole.message : String(whole)}`);
    }
    say(`${configPath} is ${container.length} bytes, as a remote serves it: the four byte end marker is put `
      + 'back, since the remote\'s start up check demands it');
    container = marked;
    markerPutBack = true;
  }

  const chunks = chunksFor(container);
  const packets = chunks.reduce((n, c) => n + c.payloads.length, 0);
  const stored = assertFileFamilyContainer(container).storedChecksum;
  const path = FILE_WRITE_PATHS[0] as string;
  say(`${unit.model}, unit record ${unit.label}: writing ${container.length} bytes to ${path}, `
    + `checksum 0x${stored.toString(16).padStart(4, '0')}, in ${chunks.length} chunks of ${packets} data packets`);

  const transport = await request.open();
  try {
    const facts = await readFileWriteFacts(
      transport,
      readingAs(request.onStep, 'reading'),
      judgement?.noBackup !== true,
    );
    const skin = Number.parseInt(facts.sysinfo.get('skin') ?? '', 16);
    say(`the remote states architecture ${facts.sysinfo.get('arch') ?? '?'}, skin ${facts.sysinfo.get('skin') ?? '?'}, `
      + `firmware ${facts.sysinfo.get('fw_ver') ?? '?'}, and ${facts.current === undefined
        ? 'its /cfg/usercfg is not read, as asked' : `serves /cfg/usercfg as ${facts.current.length} bytes`}`);
    if (skin !== unit.skin) {
      throw new RailError(`the remote states skin 0x${Number.isNaN(skin) ? '?' : skin.toString(16)}, and a ${unit.model} `
        + `states 0x${unit.skin.toString(16)}: this is not the unit ${unit.label} names`);
    }

    // A user's own remote on a build nobody has read is refused in a dry run as well, since a dry run there is how an
    // application asks whether a write would go through; the record's build was judged before the open.
    const build = facts.sysinfo.get('fw_ver');
    if (adopted !== undefined && (build === undefined || !adoptedBuilds(skin).includes(build))) {
      throw new RailError(`refused: the remote states firmware ${build ?? 'nothing'}, and a ${unit.model} is written `
        + `through its record on build ${adoptedBuilds(skin).join(' and ')} only, the builds read for whether they reach `
        + 'our record');
    }

    // The same judgement a commit makes, without the flags: a dry run refuses where a commit would.
    let before: CurrentContent;
    try {
      assertFileWriteTarget({ path, sysinfo: facts.sysinfo, guid: facts.guid, permittedUnit, container });
      say(`/sys/guid matches ${unit.record}`);
      tell(request.onStep, { step: 'identified', unit: adopted === undefined ? unit.label : `the adopted ${unit.model}` });
      assertRecordReadOn(facts.sysinfo, container);
      before = judgedAgainst(judgement, facts.current, backup, container);
      say(before === 'not read' ? 'no backup was asked for, so what the remote holds is not judged'
        : `the remote holds ${before}`);
      tell(request.onStep, { step: 'compared', holds: before });
    } catch (error: unknown) {
      if (error instanceof RecordNotHeld) throw new RecordNotHeld(`refused: ${error.message}`);
      if (error instanceof RailError) throw new RailError(`refused: ${error.message}`);
      throw error;
    }

    const planned = { container, markerPutBack, chunks: chunks.length, dataPackets: packets, before };
    if (!request.commit) {
      say('read only: nothing was sent that changes the remote. With --commit, '
        + `HARMONY_ENABLE_WRITES=1 (${WRITES_ENABLED ? 'set' : 'not set'}) and HARMONY_FILE_WRITE=1 `
        + `(${FILE_WRITE_DOOR ? 'set' : 'not set'}), the open for writing erases the configuration before `
        + `it answers, then ${chunks.length} write commands, the check, the flush, the close, a read back`
        + `${reboot ? ' and the reboot' : ''}`);
      return planned;
    }

    // The one point a stop is honoured: every read and every judgement done, and nothing sent that changes the remote.
    if (request.stop?.aborted === true) {
      say('stopped before anything was written');
      throw new FileWriteStopped('stopped before anything was written');
    }

    request.onCommit?.();
    const written = await writeFileConfigAs(transport, {
      path,
      container,
      permittedUnit,
      backup,
      reboot,
      log: say,
      ...(request.onStep === undefined ? {} : { onStep: request.onStep }),
    }, judgement);
    say(`verified: ${written.readBackLength} bytes read back identical, check answered ${written.checkAnswer}`
      + `${written.rebooted ? ', reboot sent' : ', no reboot sent'}`);
    return { ...planned, written };
  } finally {
    await transport.close().catch(() => undefined);
  }
}
