/**
 * The **file protocol**, which is how the file based family is addressed. Read paths only.
 *
 * `docs/findings.md` section 198 is the derivation and `reference/usb-protocol/file-protocol.md` the
 * specification. In one paragraph: these remotes address their storage by **name** rather than by
 * address over USB. They expose a small filesystem, and a host opens a path, gets a handle, and reads
 * through it. So none of `protocol.ts` applies, which is why this file exists rather than a branch in
 * there.
 *
 * **The config does have an address and this file said it does not**, section 199. The remote's own
 * file table gives each name a medium, an offset and a size, and `/cfg/usercfg` is external flash
 * `0x020000` for 256 KiB on a Harmony 350. It is the **host** that has no address, because this
 * protocol offers no way to ask for one, which is a different claim and the one to keep.
 *
 * **Two sources and they agree.** Logitech's own client states the packets, per skin, in the
 * templates section 197 found; and the Harmony 300 and 350 firmware, which is the only firmware
 * this project holds for a remote in this family, carries the **file name table** and the identity
 * file's own field names as strings. The second is the authority under decision 2, and it confirms
 * the first on every name the two have in common.
 *
 * **Nothing in this file writes, and that is enforced rather than intended.** Section 188's lesson
 * is that a rail on a method is no rail at all while the barrel exports the encoder, so the refusal
 * sits on the transport `openFileBasedRemote` returns: an allow list of the four commands that only
 * read, plus a check that an open asks for reading.
 *
 * **The write path exists, and it is not in this file.** It is
 * `filewrite.ts`, which the barrel does not re-export, behind `assertFileWriteAllowed` in `rails.ts`.
 * This said "there is no authorisation path here, because there is nothing to
 * authorise"<!--superseded--> until then. What the guard below gained is the second half of the
 * command protocol's arrangement, section 224: a report on the **write route's own allow list**,
 * `onTheFileWriteRoute`, passes only when `filewrite.ts` has authorised exactly those bytes through
 * `authorise.ts` and both write flags are set. Everything else is refused as before, so a caller
 * holding this transport still has no way to send a write, and the route reaches `/cfg/usercfg` and no
 * other path even for a caller who reaches the hatch by a deep import.
 *
 * **A second route: a Harmony Touch's request channel**, `/sys/hlapi`, which
 * `touchsession.ts` drives behind `assertTouchRequestAllowed`. Its reports pass on the same three
 * conditions with that route's own flag, and on a fourth the file write route does not need: the name
 * a request line opens with is decoded off its first data packet and checked against the allow list,
 * `onTheTouchRequestRoute`, a name of the recovery tier only while `HARMONY_TOUCH_RECOVERY` is set as well,
 * `touchRequestOfLineStart` in `rails.ts`. **A line of the read back tier is held back whole**: its name is the
 * resource put's, which carrying a document is a write, so none of its packets goes out until the whole line, one
 * chunk, has passed `touchReadBackOfLine`, **and so is a line of the file transfer tier**, judged whole by
 * `touchFileTransferOfLine`, since its name with the verb `put` writes a file. **The test switch**, `/tde/enable`, has a
 * route of its own beside the request channel, `onTheTouchSwitchRoute`, open only with `HARMONY_TOUCH_FILE_TRANSFER`
 * as well and for a write of exactly `1` or `0`. And a short list of paths is refused at any open whatever the flags,
 * `NEVER_OPENED_PATHS`, since their handlers are read and they act; a path not spelled as the remote's
 * names are is refused before any list is consulted, `isCanonicalPath`, so an exact comparison cannot be
 * walked round by a variant spelling.
 */
import { sameBytes } from '@freeharmony-sdk/base/bytes';
import { takeAuthorisation } from './authorise.ts';
import {
  FILE_LEARN_PATH,
  FILE_WRITE_DOOR,
  FILE_WRITE_PATHS,
  LEARN_DOOR,
  fileLearnReports,
  TOUCH_FILE_TRANSFER_DOOR,
  TOUCH_REQUEST_DOOR,
  TOUCH_REQUEST_PATH,
  TOUCH_ANNOUNCEMENT_TEXT,
  TOUCH_PRODUCT_ID,
  TOUCH_SWITCH_PATH,
  TOUCH_SWITCH_VALUES,
  WRITES_ENABLED,
  touchArgumentsAfter,
  touchRequestOfLine,
  touchRequestOfLineStart,
} from './rails.ts';
import { TransportError, type Transport, isFileBasedRemote, listFileBasedRemotes } from './transport.ts';

/**
 * The one service id, in 1629 of 1629 packets across all nineteen skins that speak this protocol.
 *
 * A "service" is Logitech's word, from the templates' own `<byte type="service.id">`. Only this one
 * value has ever been seen, so whether the field selects anything is unknown.
 */
export const FILE_SERVICE = 0xff;

/** Ping. With no parameter it is a plain ping; with one byte it restarts USB, so we never send it. */
export const FILE_PING = 0x00;
/** Open: a path string, a mode string, and for writing a size. Reply carries handle and size. */
export const FILE_OPEN = 0x01;
/** Write. Refused by the guard unless `filewrite.ts` authorised it, see `onTheFileWriteRoute`. */
export const FILE_WRITE = 0x03;
/** Read: a handle and how many packets to send. */
export const FILE_READ = 0x04;
/** Commit. Refused by the guard unless `filewrite.ts` authorised it. */
export const FILE_FLUSH = 0x05;
/**
 * Device control on an open file, which includes asking for a checksum. Refused by the guard unless
 * `filewrite.ts` authorised it, and then only the check, subcommand 1.
 */
export const FILE_DEVCTRL = 0x06;
/** Close: a handle. */
export const FILE_CLOSE = 0x07;
/** A request with no file at all, which the client's comments call an HBus command. */
export const FILE_HBUS = 0x08;
/**
 * Device control with no file: reset the filesystem, or reboot. Refused by the guard unless
 * `filewrite.ts` authorised it, and then only the two parameters the write route sends.
 */
export const FILE_CONTROL = 0xff;

/**
 * The commands this library will send to a remote of this family.
 *
 * **`FILE_PING` is on the list and its parameterless form only**, which is a correction rather than
 * a design. It was left off on the reasoning that the client's own template sends a ping with one
 * parameter whose comment says it simulates a USB reset, and that telling the two apart is one byte.
 * Then a Harmony Touch refused every open with the error marker set, identically for two paths and
 * both sequence numbers, and the client's own operation opens with a ping. So the ping is not a
 * courtesy, and the one byte that separates the two forms is checked in `guardFileProtocol` rather
 * than reasoned about: a ping carrying any parameter is refused.
 */
export const FILE_READ_ONLY_COMMANDS: ReadonlySet<number> = new Set([
  FILE_PING,
  FILE_OPEN,
  FILE_READ,
  FILE_CLOSE,
]);

/** The report size, and the firmware says so: `link_packet_length 64` in the identity file. */
export const FILE_REPORT_BYTES = 64;

/** Offsets in a request, and in a reply, which share their first three fields. */
export const OFFSET_SERVICE = 0;
export const OFFSET_COMMAND = 1;
export const OFFSET_SEQUENCE = 2;
export const OFFSET_PARAMETER_COUNT = 3;
/** In an open's reply: the handle, then a big endian `u32` size two bytes later. */
export const OFFSET_HANDLE = 5;
export const OFFSET_SIZE = 7;

/**
 * A reply whose sequence byte is this is an error, and every command in every template checks it.
 *
 * So the field is a sequence number on the way out and a status on the way back, which is why it
 * has two names in the templates and one offset.
 */
export const REPLY_ERROR = 0xff;

/** The last packet of a read carries this in its first byte and no payload. */
export const READ_TERMINATOR = 0xfe;

/** A parameter, tagged the way the templates tag theirs. */
export type FileParam =
  | { readonly kind: 'string'; readonly value: string }
  | { readonly kind: 'byte'; readonly value: number }
  | { readonly kind: 'word'; readonly value: number }
  | { readonly kind: 'dword'; readonly value: number };

/**
 * Build one request report.
 *
 * **Every parameter carries a prefix and the prefix depends on the type**, which is read out of
 * Logitech's own encoder rather than inferred: `molsonparamwriter.getBytes` in the mirrored client.
 *
 * | type | on the wire |
 * |---|---|
 * | string | `0x80`, the characters, then a NUL |
 * | byte, word, triple, dword | the length in bytes, then the bytes |
 * | byte array, sized string | the length with bit 7 set, then the bytes |
 *
 * So `0x80` is a length field with its high bit set and no length, which is what marks the
 * terminated form. Two guesses were tried on hardware before this was read and both are refuted: a
 * bare NUL terminated string draws a refusal, and a plain length prefix draws no reply at all.
 *
 * **The closure is the templates' own constants.** They read an open's reply at position 5 for the
 * handle and position 7 for a four byte size and never say why. Under this rule the reply is a count
 * at 3, then a byte parameter `01 <handle>` at 4 and 5, then a dword parameter `04 <size>` at 6 and
 * 7 to 10. Both constants and the width fall out, and a refusal reads `ff 01 ff 01 01 0b`, which is
 * one byte parameter carrying `0x0b`.
 *
 * Numbers are big endian, which is **not** inferred: an open's reply states its size big endian and
 * the templates say so with `int:BE`, and this protocol is the same way round in both directions in
 * every field whose order is stated.
 */
/** The prefix byte a string parameter carries: a length field with bit 7 set and no length. */
export const STRING_PREFIX = 0x80;

/**
 * One request parameter, prefix and all, exactly as `molsonparamwriter.getBytes` builds it.
 *
 * A string is the odd one and it is the one the templates use most: prefix, characters, terminator.
 * Everything else states its own width.
 */
function encodeParameter(param: FileParam): Uint8Array {
  switch (param.kind) {
    case 'string':
      return new Uint8Array([STRING_PREFIX, ...Buffer.from(param.value, 'ascii'), 0]);
    case 'byte':
      return new Uint8Array([1, param.value & 0xff]);
    case 'word':
      return new Uint8Array([2, (param.value >>> 8) & 0xff, param.value & 0xff]);
    case 'dword':
      return new Uint8Array([
        4,
        (param.value >>> 24) & 0xff,
        (param.value >>> 16) & 0xff,
        (param.value >>> 8) & 0xff,
        param.value & 0xff,
      ]);
  }
}

export function encodeFileRequest(
  command: number,
  params: readonly FileParam[],
  sequence = 0,
): Uint8Array {
  const report = new Uint8Array(FILE_REPORT_BYTES);
  report[OFFSET_SERVICE] = FILE_SERVICE;
  report[OFFSET_COMMAND] = command;
  report[OFFSET_SEQUENCE] = sequence;
  report[OFFSET_PARAMETER_COUNT] = params.length;
  let at = 4;
  const put = (byte: number): void => {
    if (at >= FILE_REPORT_BYTES) {
      throw new TransportError('the parameters do not fit in one report');
    }
    report[at] = byte;
    at += 1;
  };
  for (const param of params) {
    for (const byte of encodeParameter(param)) put(byte);
  }
  return report;
}

export interface FileReply {
  readonly service: number;
  readonly command: number;
  /** The sequence number echoed, or `REPLY_ERROR`. */
  readonly sequence: number;
  readonly bytes: Uint8Array;
}

/** Split a reply into its three stated fields and keep the whole report, which the callers index. */
export function decodeFileReply(report: Uint8Array): FileReply {
  if (report.length < 4) throw new TransportError(`a reply of ${report.length} bytes is too short`);
  return {
    service: report[OFFSET_SERVICE] as number,
    command: report[OFFSET_COMMAND] as number,
    sequence: report[OFFSET_SEQUENCE] as number,
    bytes: report,
  };
}

/**
 * Check a reply is the answer to the command we sent and is not the error marker.
 *
 * Both halves matter and the second is the one the templates spell out: this protocol signals a
 * failure by setting the sequence byte to `0xFF` rather than by a status code, so a caller that only
 * matched the command id would read an error reply's payload as data.
 */
export function expectFileReply(reply: FileReply, command: number): FileReply {
  if (reply.service !== FILE_SERVICE) {
    throw new TransportError(
      `reply names service 0x${reply.service.toString(16)}, not 0x${FILE_SERVICE.toString(16)}`,
    );
  }
  if (reply.command !== command) {
    throw new TransportError(
      `reply answers command 0x${reply.command.toString(16)}, not 0x${command.toString(16)}`,
    );
  }
  if (reply.sequence === REPLY_ERROR) {
    throw new TransportError(`the remote refused command 0x${command.toString(16)}`);
  }
  return reply;
}

function beU32(bytes: Uint8Array, at: number): number {
  return (
    ((bytes[at] as number) << 24) |
    ((bytes[at + 1] as number) << 16) |
    ((bytes[at + 2] as number) << 8) |
    (bytes[at + 3] as number)
  );
}

export interface OpenFile {
  readonly handle: number;
  readonly size: number;
}

/** Every path the Harmony 300 and 350 firmware names, in the order its own pool holds them.
 *
 * Read out of the image rather than out of the client, which is why it includes five names no
 * template mentions. Four of them are directories, listed separately, and `/cfg/usercfg` is the
 * one worth knowing: it is where a remote of this family keeps the configuration this project
 * exists to read.
 *
 * **Per architecture, and this list is arch 16's.** A Harmony Touch's templates name
 * `/rf/deviceinfo` and `/sys/hlapi`, which are absent here and describe hardware a Harmony 350
 * does not have, so a path is not assumed to exist on a model until that model answers for it.
 */
export const ARCH16_FILES: readonly string[] = [
  '/fw/safemode',
  '/fw/normalmode',
  '/fw/bootloader',
  '/fw/embeddedcfg',
  '/cfg/usercfg',
  '/sys/sysinfo',
  '/sys/guid',
  '/sys/pid',
  '/sys/sku',
  '/fw/config_bits',
  '/ir/ir_cap',
  '/cfg/state',
  '/cfg/log',
  '/sys/state',
  '/sys/battery',
  '/sys/flags0',
  '/sys/flags1',
  '/sys/flags2',
  '/sys/flags3',
];

export const ARCH16_DIRECTORIES: readonly string[] = ['/fw', '/ir', '/cfg', '/sys'];

/** The identity file's field names, as strings in the Harmony 300 and 350 firmware, in order. */
export const SYSINFO_FIELDS: readonly string[] = [
  'arch',
  'skin',
  'usb_vendor_id',
  'usb_product_id',
  'fw_ver',
  'fw_type',
  'hw_ver',
  'link_hw',
  'link_type',
  'link_packet_length',
  'guid',
];

const REPLY_TIMEOUT_MS = 5000;

/**
 * A request met with silence: nothing came back within the reply window. Its own class so that the ping's one resend
 * can tell silence from a reply that came back wrong, which is never resent; the message is the one this file has
 * always given, which callers and tests match.
 */
class NoFileReply extends TransportError {}

/**
 * The transports a reply has come back on, which is what bounds the ping's resend to a remote that has never answered.
 * Keyed by the transport's identity and kept here rather than on the transport, for the reason `authorise.ts` keeps its
 * record off it: nothing a caller holds can set or clear it.
 */
const answered = new WeakSet<Transport>();

/**
 * The transports whose first opening ping met silence and whose second was answered, so that a caller's journal can
 * say which happened. Without it a run that works on the first click cannot tell a dropped first report rescued by the
 * resend from a first report that was answered, and those are the two outcomes the resend's reading predicts for a
 * remote whose USB layer has and has not just started. Kept off the transport for the reason `answered` is.
 */
const resent = new WeakSet<Transport>();

/** Whether this transport's opening ping met silence once and the resend was answered. */
export function openingPingWasResent(transport: Transport): boolean {
  return resent.has(transport);
}

async function exchange(
  transport: Transport,
  command: number,
  params: readonly FileParam[],
): Promise<FileReply> {
  await transport.write(encodeFileRequest(command, params));
  const report = await transport.read(REPLY_TIMEOUT_MS);
  if (report === undefined) {
    throw new NoFileReply(
      `no reply to command 0x${command.toString(16)} within ${REPLY_TIMEOUT_MS} ms`,
    );
  }

  // Any report at all counts, a refusal included: the remote has spoken on this transport, so a later silence is
  // a different event and is reported as it is.
  answered.add(transport);

  return expectFileReply(decodeFileReply(report), command);
}

/**
 * Open a path for reading. The mode is fixed to `R` here and the guard checks it too.
 *
 * Two rails in front of one byte looks redundant and is not: this function is the convenient path
 * and the guard is the one a caller cannot go around, per section 188.
 */
export async function openFileForReading(transport: Transport, path: string): Promise<OpenFile> {
  const reply = await exchange(transport, FILE_OPEN, [
    { kind: 'string', value: path },
    { kind: 'string', value: 'R' },
  ]);
  return {
    handle: reply.bytes[OFFSET_HANDLE] as number,
    size: beU32(reply.bytes, OFFSET_SIZE),
  };
}

export async function closeFile(transport: Transport, handle: number): Promise<void> {
  await exchange(transport, FILE_CLOSE, [{ kind: 'byte', value: handle }]);
}

/** The data packets a read asks for in one request, unless told otherwise: a piece of a file, as a read counts it. */
export const FILE_READ_PACKETS = 32;

/**
 * What a data packet of a read carries: a report of 64 bytes less its sequence number and its size, the last packet
 * padded to it, `reference/usb-protocol/file-protocol.md`. So a piece of a file is at most this many bytes a packet.
 */
export const FILE_READ_PACKET_BYTES = 62;

/**
 * How a file is read: how many data packets one request asks for, `FILE_READ_PACKETS` unless given, and whom it tells
 * how far the read is. **The total is the size the open stated**, the one count the protocol gives, so a read reports
 * the bytes in hand after each request that brought any, up to that size; nothing is told of a file of no bytes.
 *
 * @privateRemarks
 * R66.
 */
export interface FileReadOptions {
  readonly packetsPerRequest?: number;
  readonly onProgress?: (progress: { readonly done: number; readonly total: number }) => void;
}

/**
 * Read a whole open file.
 *
 * The request asks for a number of packets and the remote answers with data packets until it sends
 * one whose first byte is the terminator. A data packet states its own sequence number and size,
 * so the payload is bounded by the packet rather than by the report.
 *
 * **A data packet's own length is padded and the file's stated size is the only authority for where
 * it ends**, section 201, and this used to return the padding as content: measured on a Harmony
 * Touch, an 83 byte file came back as 124 bytes and a 234 byte one as 248, the surplus being NUL to
 * the packet boundary. So a caller saw a file that was not text, and section 198's reading that
 * `a final partial packet can be read without knowing the file size first`<!--superseded--> was
 * wrong, because the last packet does not declare itself short. The result is cut to `size` here.
 */
export async function readOpenFile(
  transport: Transport,
  handle: number,
  size: number,
  options: FileReadOptions = {},
): Promise<Uint8Array> {

  const { packetsPerRequest = FILE_READ_PACKETS, onProgress } = options;

  const chunks: Uint8Array[] = [];
  let total = 0;
  while (total < size) {
    const before = total;
    await transport.write(
      encodeFileRequest(FILE_READ, [
        { kind: 'byte', value: handle },
        { kind: 'byte', value: packetsPerRequest },
      ]),
    );
    let sawTerminator = false;
    for (let packet = 0; packet < packetsPerRequest; packet += 1) {
      const report = await transport.read(REPLY_TIMEOUT_MS);
      if (report === undefined) {
        throw new TransportError(`the read stopped after ${total} of ${size} bytes`);
      }
      if (report[0] === READ_TERMINATOR) {
        sawTerminator = true;
        break;
      }
      // A data packet: sequence at 0, size at 1, payload from 2. The first report of a read also
      // repeats the request's own header, which `expectFileReply` is used on rather than skipped.
      if (report[OFFSET_SERVICE] === FILE_SERVICE && report[OFFSET_COMMAND] === FILE_READ) {
        expectFileReply(decodeFileReply(report), FILE_READ);
        continue;
      }
      const length = Math.min(report[1] as number, report.length - 2);
      chunks.push(report.slice(2, 2 + length));
      total += length;
    }
    // A piece in hand, counted against the size the open stated, which is the one total the protocol gives; a request
    // answered by the terminator alone brought nothing and is not a piece.
    if (total > before) onProgress?.({ done: Math.min(total, size), total: size });
    if (sawTerminator) break;
  }
  const assembled = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) {
    assembled.set(chunk, at);
    at += chunk.length;
  }
  // Cut to the size the open reply stated. A short read is left as it is rather than padded, so a
  // caller that gets fewer bytes than it asked for can still see that it did.
  return total > size ? assembled.slice(0, size) : assembled;
}

/**
 * A bare ping: does this remote answer at all.
 *
 * Four bytes, no parameters. Their own client sends one before every file operation, so this is kept
 * as part of a session rather than a diagnostic.
 *
 * **It is not what makes an open succeed, and this said a Harmony Touch refuses an open without it.**
 * Measured and refuted before the framing was fixed, section 200: a bare ping draws no reply and the
 * open after it draws none either. What was actually missing was the string parameter's encoding,
 * `0x80` then the characters then a NUL, read out of Logitech's own encoder. The ping stays because
 * their client sends it and matching their session shape costs nothing; claiming the remote demands
 * it is a hardware fact this project measured the other way.
 *
 * **Sent a second time when the first draws no reply at all, once, and only on a transport no reply has come back on.**
 * The remote's USB layer takes the first report after it starts and drops it unanswered, and answers from the second on,
 * read in the Harmony 350's 1.4.0 build and in the command protocol's builds alike, `reference/usb-protocol/transport.md`,
 * "The first report after the USB layer starts". On this family that first report is this ping, since every read of a
 * file opens with one, so without the resend a remote put on the cable fails its first request every time it has
 * restarted its USB layer. The bound is `getVersion`'s in `remote.ts`, for the same reasons: a bare ping is a pure read
 * and changes nothing on a remote, so sending it twice cannot act; nothing else is resent, since a general retry would
 * resend whatever it was given; and a remote that has already answered on this transport and then goes quiet is a
 * different event, which is reported as it is.
 */
export async function pingFileRemote(transport: Transport): Promise<FileReply> {

  try {
    return await exchange(transport, FILE_PING, []);
  } catch (error: unknown) {
    if (answered.has(transport) || !(error instanceof NoFileReply)) throw error;

    const reply = await exchange(transport, FILE_PING, []);
    resent.add(transport);

    return reply;
  }

}

/**
 * Ping, open, read, close. Four commands, none of which changes a byte on the remote. `options.onProgress` is told the
 * bytes in hand after every piece, against the size the open stated, `FileReadOptions`.
 */
export async function readFile(
  transport: Transport,
  path: string,
  options: FileReadOptions = {},
): Promise<Uint8Array> {

  await pingFileRemote(transport);
  const open = await openFileForReading(transport, path);
  try {
    return await readOpenFile(transport, open.handle, open.size, options);
  } finally {
    // Close even on a failed read: a handle left open is state on the remote, and the close is
    // itself a read as far as storage is concerned.
    await closeFile(transport, open.handle).catch(() => undefined);
  }
}

/**
 * The identity file, parsed into its fields.
 *
 * Text rather than a packed block, which is the surprise of this family: one field per line, name
 * then a space then a value, the architecture among them under the name `arch`. The firmware holds every one of those names as a string, so
 * the parse is checked against the image and not only against a reply.
 */
export function parseSysInfo(text: string): Map<string, string> {
  const fields = new Map<string, string>();
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (trimmed === '') continue;
    const space = trimmed.indexOf(' ');
    if (space < 0) {
      fields.set(trimmed, '');
      continue;
    }
    fields.set(trimmed.slice(0, space), trimmed.slice(space + 1));
  }
  return fields;
}

/**
 * Read a Harmony 300, 350 or Touch's system information, the remote's own file of names and values, and give each
 * value by its name.
 */
export async function readSysInfo(transport: Transport): Promise<Map<string, string>> {
  const bytes = await readFile(transport, '/sys/sysinfo');
  return parseSysInfo(Buffer.from(bytes).toString('ascii'));
}

/**
 * The paths this library will open, and **the reason this list exists is a near miss.**
 *
 * A Harmony Touch's `/sys/factoryreset` and `/sys/reboot` were opened here, on 28 August 2026, while
 * probing which paths exist, and nothing happened. That looked like luck, and this rail was built on
 * the fear that it was. Reading the native program later showed those two act on a **write**, not on
 * an open, so opening them was in fact safe; but it also showed that on this model some names **do**
 * act on an open for reading, the vibration test names `/tde/haptic/diagnostic` and
 * `/tde/haptic/calibrate`. So on this protocol **a path can be an action**, and opening one for
 * reading is a plausible way to trigger it: the read and write distinction this project relies on
 * everywhere else does not survive contact with a filesystem whose files are controls.
 *
 * So the mode check is not sufficient and this list is the rail. It holds only paths that are
 * **evidently inert**: they carry a size, they return their contents, and nothing about their name or
 * their entry in the Harmony 300 and 350 file table suggests an effect. Everything else, including
 * every `/fw` path, the streams and the controls, needs `HARMONY_FILE_PATH_EXPERIMENT=1`, or a reading of its open
 * on one product, `INERT_PATHS_OF_PRODUCT`, where the Harmony 300 and 350's application is; the door is a
 * named door in the manner of `HARMONY_ODD_READ_EXPERIMENT` rather than a source edit.
 */
export const INERT_PATHS: readonly string[] = [
  '/sys/sysinfo',
  '/rf/deviceinfo',
  '/sys/guid',
  '/sys/pid',
  '/sys/sku',
  '/sys/battery',
  '/sys/flags0',
  '/sys/flags1',
  '/sys/flags2',
  '/sys/flags3',
  '/cfg/usercfg',
  '/cfg/log',
];

/** The product id a Harmony 300 and a Harmony 350 both enumerate as, in their application and in safe mode alike. */
export const HARMONY_300_350_PRODUCT_ID = 0xc124;

/**
 * **The application a Harmony 300 or 350 runs, as a file**, which its row in the file table serves for reading out of
 * the processor's own flash from program address `0x9000`, `reference/architectures/harmony-300-350/memory.md`. It is
 * on `INERT_PATHS_OF_PRODUCT` for the Harmony 300 and 350's product id, and only for reading, because an open of it for
 * reading was read in their 1.4 application, the Harmony 350's image, which the Harmony 300's differs from in one
 * instruction elsewhere, `tests/harmony_300_350/test_harmony_300_350_images.py`:
 *
 * * The open's parser at `0xCB88` looks the name up in the file table, `0x12CF0`, which walks the rows comparing names
 *   and the mode's flag bit and copies the matching row into the open file's struct at `0xF00`; the rows it treats
 *   apart are file ids 6 and 15, and this row's id is 2. Only mode `W` reaches the erase setup (`0xCE92`).
 * * For mode `R` (`0xCF8C`) it asks one routine for the size, `0xD5E2`, which for this row reads the image header's
 *   length field with two table reads of program memory, `0x14BD2` and `0x1AA8E`, and writes nothing but data memory;
 *   then it sets the state byte that makes the next pass of the main loop answer, so the loop's branch that erases
 *   after an open for writing is never reached.
 * * The read and the close are the ones every row of the processor's own flash takes, `/sys/guid` among them, which
 *   `INERT_PATHS` has always held.
 *
 * Both bench units' applications were read through it, each twice and identical, `docs/test-notes/harmony-300.md` and
 * `docs/test-notes/harmony-350.md`. **Not read: safe mode's open of it**, a program of its own on the same product
 * id, so the one function that opens it, `readFileFamilyFirmware`, refuses a remote in safe mode before it opens
 * anything. The staged copy in external flash is a second row of the same name for writing only, which no read
 * reaches and the read route never opens for writing.
 */
export const FILE_FAMILY_FIRMWARE_PATH = '/fw/normalmode';

/** The name a Harmony Touch reports its power source through, `INERT_PATHS_OF_PRODUCT`. */
export const TOUCH_POWER_PATH = '/tde/powerstate';

/**
 * The paths one product may open for reading beside `INERT_PATHS`, keyed by its USB product id. **The second list
 * exists because `INERT_PATHS` is one list for the whole file based family**, and a name read on one model is not
 * known on another: `/tde/powerstate` is a Harmony Touch's name, and whether a Harmony 300 or 350 has it, or what an
 * open of it does there, is not read. So the allowance holds for the Touch's product id alone, which the remotes
 * sold as the Harmony Ultimate and the Harmony Elite share, running the Touch's image. A transport whose product the
 * guard was not told gets no allowance from this list at all.
 *
 * **Why opening `/tde/powerstate` for reading is a plain read**, read in the Touch's native program, build 4.15.330,
 * `reference/architectures/harmony-touch/api/names.md`:
 *
 * * Its entry fills the open, close and length slots with the same three functions as every plain file backed read
 *   name, `/proc`, `/tde/vbat` and `/tde/vdc` among them, nineteen names in all; its other two slots are a write and
 *   an answer to the engine's own request, neither of which an open reaches.
 * * The open routine takes its write branch, `fopen` with `w+`, only when the handle's mode equals 2. Every other
 *   open stats the backing file, the power controller's `powersource` file, opens it with `r`, reads it whole into a
 *   buffer and closes it again, writing nothing. The socket handler's opener, whose request has the shape of an
 *   open on the cable, builds the mode from the open's mode letters, `R` giving 1, `W` 2 and `C` 4, so an open with
 *   `R` alone is never mode 2; which program hands the cable's requests to that socket is not read. The mode here is fixed to `R` by the
 *   read route, `openFileForReading`, and checked off the bytes by the guard, `opensForReading`.
 * * The close frees that buffer, and the length slot returns how many bytes the open read.
 *
 * **What is not read**: the kernel driver's routine behind the `powersource` file, so whether reading it does
 * anything inside the driver is not known from the image. The remote's own screens watch the power controller's
 * file of that name to decide whether they take part in a sync,
 * `reference/architectures/harmony-touch/answering-a-sync.md`.
 *
 * **The write stays refused on every route.** Its write slot stores what is written into the power controller's
 * file, so a write is never wanted: the read route refuses any mode but `R`, the file write route opens
 * `FILE_WRITE_PATHS` alone and the request route `/sys/hlapi` alone, whatever their flags. *
 * **The Harmony 300 and 350's product id holds one name**, their application for reading, `FILE_FAMILY_FIRMWARE_PATH`,
 * whose docstring says where its open was read; the Touch's names are not given to that product, nor it to the Touch.
 */
export const INERT_PATHS_OF_PRODUCT: ReadonlyMap<number, readonly string[]> = new Map([
  [TOUCH_PRODUCT_ID, [TOUCH_POWER_PATH, TOUCH_SWITCH_PATH]],
  [HARMONY_300_350_PRODUCT_ID, [FILE_FAMILY_FIRMWARE_PATH]],
]);

/** Whether `path` is on the inert list of the product a guarded transport was opened on, `INERT_PATHS_OF_PRODUCT`. */
function inertForProduct(productId: number | undefined, path: string): boolean {
  return productId !== undefined && (INERT_PATHS_OF_PRODUCT.get(productId) ?? []).includes(path);
}

/**
 * The product each guarded transport was opened on, kept beside the transport rather than on it, as `authorise.ts`
 * keeps an authorisation, so a caller holding the transport cannot change what the guard believes it is.
 */
const productOfGuard = new WeakMap<Transport, number>();

/** The product id `guardFileProtocol` was told for this transport, or undefined for one it was not told, or not guarded. */
export function guardedProduct(transport: Transport): number | undefined {
  return productOfGuard.get(transport);
}

/**
 * The five power sources a Harmony Touch's power controller driver names, in the order it names them: the battery,
 * the cradle, a wall adapter, a computer's USB port, and a USB charger, as the firmware names them. The remote's screens take part in a sync on `usb` alone,
 * `reference/architectures/harmony-touch/answering-a-sync.md`.
 *
 * @privateRemarks
 * Read in the firmware, `tests/harmony_touch/test_harmony_touch_keys.py`.
 */
export const TOUCH_POWER_SOURCES = ['battery', 'cradle', 'wall_adapter', 'usb', 'usb_charge'] as const;

/**
 * What `/tde/powerstate` reported: one of the five names the driver knows, or whatever other text the remote sent,
 * carried as it came. Typed so that a comparison with a known name is checked and an unexpected text still fits.
 */
export type TouchPowerSource = (typeof TOUCH_POWER_SOURCES)[number] | (string & {});

/**
 * The firmware builds in which opening `/tde/powerstate` for reading is read to be a plain read: the production
 * build 4.15.330, the one `reference/architectures/harmony-touch/api/names.md` reads. A remote on another build is
 * refused by `readTouchPowerSource` before the name is opened.
 */
export const TOUCH_POWER_READ_ON: readonly string[] = ['4.15.330'];

/**
 * Read which power source a Harmony Touch is on, through the read only route: ping, open `/tde/powerstate` for
 * reading, read, close, as `readFile` does, and the text trimmed of white space, since the file holds the
 * source's name and a line feed.
 *
 * **Refuses before anything is sent** unless `transport` is a guarded transport opened on the Touch's product id,
 * `openFileBasedRemote` with that id, since the name is a Touch's and nothing is read about it on another model;
 * the guard refuses the open on any other product besides, `INERT_PATHS_OF_PRODUCT`, so this is the convenient half
 * of two rails, as `openFileForReading` is beside the mode check.
 *
 * **And refuses on a firmware build the name's handlers are not read in**, `TOUCH_POWER_READ_ON`: the identity file,
 * which is on the family's inert list, is read first and its build compared, and the name is opened only on a build
 * that is listed.
 *
 * @privateRemarks
 * The test is `test/touch/touch-power-read.test.ts`. What a name does is a fact about a build, which is why the request channel holds the same check,
 * `TOUCH_REQUEST_READ_ON`. The product id cannot carry this: every remote that runs the Touch's image shares it,
 * on whatever build it is.
 */
export async function readTouchPowerSource(transport: Transport): Promise<TouchPowerSource> {
  const product = guardedProduct(transport);
  if (product !== TOUCH_PRODUCT_ID) {
    throw new TransportError(
      `refusing to read ${TOUCH_POWER_PATH}: it is a Harmony Touch's name, and this transport was `
        + (product === undefined ? 'not opened on a known product' : `opened on product 0x${product.toString(16)}`),
    );
  }
  const build = (await readSysInfo(transport)).get('fw_ver');
  if (build === undefined || !TOUCH_POWER_READ_ON.includes(build)) {
    throw new TransportError(
      `refusing to read ${TOUCH_POWER_PATH}: the remote runs firmware ${build ?? 'unknown'}, and what opening that `
        + `name does is read on ${TOUCH_POWER_READ_ON.join(', ')} only`,
    );
  }
  const bytes = await readFile(transport, TOUCH_POWER_PATH);
  return Buffer.from(bytes).toString('latin1').trim();
}

/**
 * Read whether a Harmony Touch's test switch is on, through the read only route: ping, open `/tde/enable` for
 * reading, read, close, and the text trimmed. The remote answers the text of the number 1 when its test mode file
 * exists and 0 when it does not.
 *
 * **Why opening the name for reading is a plain read**, read in the Touch's native program, build 4.15.330, and not
 * run: the open handler of the name tries to open the test mode file for reading and writing **with no create flag**,
 * closes it again and returns the number as text, so it creates and writes nothing; the name's write handler, the
 * one that creates and removes the file, is reached by a write and by nothing here. **Refuses before anything is
 * sent** unless `transport` is a guarded transport opened on the Touch's product id, and on a firmware build other
 * than the one the handlers are read in, as `readTouchPowerSource` does.
 *
 * @privateRemarks
 * Decision 57. The name is on `INERT_PATHS_OF_PRODUCT` for the same reading.
 */
export async function readTouchSwitch(transport: Transport): Promise<string> {
  const product = guardedProduct(transport);
  if (product !== TOUCH_PRODUCT_ID) {
    throw new TransportError(
      `refusing to read ${TOUCH_SWITCH_PATH}: it is a Harmony Touch's name, and this transport was `
        + (product === undefined ? 'not opened on a known product' : `opened on product 0x${product.toString(16)}`),
    );
  }
  const build = (await readSysInfo(transport)).get('fw_ver');
  if (build === undefined || !TOUCH_POWER_READ_ON.includes(build)) {
    throw new TransportError(
      `refusing to read ${TOUCH_SWITCH_PATH}: the remote runs firmware ${build ?? 'unknown'}, and what opening that `
        + `name does is read on ${TOUCH_POWER_READ_ON.join(', ')} only`,
    );
  }
  const bytes = await readFile(transport, TOUCH_SWITCH_PATH);
  return Buffer.from(bytes).toString('latin1').trim();
}

/** Whether the named door for opening a path outside `INERT_PATHS` is open. */
export const PATH_EXPERIMENT_ALLOWED = process.env['HARMONY_FILE_PATH_EXPERIMENT'] === '1';

/**
 * The paths this library never opens, for reading or for writing, **whatever the flags**, the named door
 * `HARMONY_FILE_PATH_EXPERIMENT` included: on a Harmony Touch their handlers are read and they act,
 * `reference/architectures/harmony-touch/api/names.md` "The names that act: on a write, and on an open",
 * so there is nothing left to probe and nothing a session of this project wants from them.
 *
 * * `/sys/factoryreset` and `/sys/reboot` arm a factory reset and restart the remote on a write, and
 *   `/tde/shipmode` and `/tde/fb` put it into shipping mode and run a framebuffer test on one
 * * `/tde/haptic/diagnostic` and `/tde/haptic/calibrate` run the vibration motor's self test and its
 *   calibration **when opened for reading**, which is why this list refuses an open of any mode
 * * `/fw/otaupdate` and `/fw/hub-otaupdate` take a firmware package to install
 *
 * The door stays in front of every other path not known to be inert, the Touch names whose open handlers
 * are not read among them. **The Harmony 300 and 350's `/fw/` names are not here**: their images were read
 * through the door for reading, and the file write route refuses them for writing, `FILE_WRITE_PATHS`.
 */
export const NEVER_OPENED_PATHS: readonly string[] = [
  '/sys/factoryreset',
  '/sys/reboot',
  '/tde/shipmode',
  '/tde/fb',
  '/tde/haptic/diagnostic',
  '/tde/haptic/calibrate',
  '/fw/otaupdate',
  '/fw/hub-otaupdate',
];

/**
 * The path an open request names, decoded off the bytes rather than taken from a caller.
 *
 * **Decoded one character per byte, high bytes kept.** It decoded as Node's `ascii` until the review of
 * the request rail, and that decoding clears the high bit of every byte, so the bytes of
 * `/sys/sysinf` and `0xEF` came out as `/sys/sysinfo` and would have passed the inert list as a path the
 * remote was never sent. `latin1` keeps every byte as itself, so a path with a byte above `0x7E` compares
 * equal to no name on any list, and `isCanonicalPath` refuses it.
 */
export function requestedPath(report: Uint8Array): string | undefined {
  if (report[4] !== STRING_PREFIX) return undefined;
  let at = 5;
  const bytes: number[] = [];
  while (at < report.length && report[at] !== 0) {
    bytes.push(report[at] as number);
    at += 1;
  }
  return at < report.length ? Buffer.from(bytes).toString('latin1') : undefined;
}

/**
 * Whether a path is in the one spelling every name on this protocol has: printable characters with no
 * space, lower case, a leading `/`, no empty segment (so no `//`), no `.` or `..` segment and no trailing
 * `/`.
 *
 * **Why the guard asks this before it compares a path with any list.** Every list here compares a path
 * whole and exact, and nothing has read whether the remote's native name table matches a path the same
 * way. So `/sys//reboot`, `/sys/./reboot`, `/SYS/REBOOT`, `/sys/reboot/` and `//sys/reboot` each compare
 * unequal to `/sys/reboot` while the remote might resolve any of them to it; the review of the request
 * rail sent all five through the guard with the experiment door open and each went out. A path that is not
 * canonical is refused at any open, whatever the flags, so the exact comparison and the remote's matching
 * cannot disagree about a name this library refuses. Every name in the native program's tables, the
 * Touch's and the Harmony 300 and 350's, is canonical by this rule, so nothing a session needs is lost.
 */
export function isCanonicalPath(path: string): boolean {
  if (!/^[\x21-\x7e]+$/.test(path) || /[A-Z]/.test(path)) return false;
  if (!path.startsWith('/') || path.endsWith('/')) return false;
  return path.slice(1).split('/').every((segment) => segment.length > 0 && segment !== '.' && segment !== '..');
}

/**
 * The parameter of `FILE_CONTROL` that resets the file system, which on the Harmony 300 and 350's 1.4
 * firmware closes whatever file is open and does nothing else, `tests/harmony_300_350/test_harmony_350_file_write.py`.
 * Logitech's client sends it first so that a handle an interrupted attempt left open cannot make the
 * open refuse.
 */
export const FILE_RESET_FILESYSTEM = 0x66;

/**
 * The parameter of `FILE_CONTROL` that reboots the remote: a processor reset after a short delay, with
 * nothing on the way that writes flash, read in the same firmware. `0x62` and `0x6E` do the same and are
 * never sent; `0x73` stores a request first and `0x75` is unread, and neither is on the write route.
 */
export const FILE_REBOOT = 0x00;

/** The device control subcommand that asks the remote to check a written file, the only one sent. */
export const FILE_CHECK = 0x01;

/**
 * A data packet's sequence numbers run 0 to 63 and wrap, one counter for a whole operation, commands
 * and data packets alike: Logitech's client, `tests/logitech/test_file_family_write_route.py`. So a data packet's
 * first byte is never `FILE_SERVICE`, which is what lets the guard tell one from a command.
 */
export const SEQUENCE_MODULUS = 64;

/**
 * The packet that ends a write: one byte, `0x7E`, padded. The firmware parses it as a data packet of
 * length zero and answers the chunk it ends with `0x80 | 0x7E`, `0xFE`; it takes no sequence number.
 */
export const DONE_PACKET = 0x7e;

/**
 * A data packet's payload: the report less its sequence byte and its length byte. The firmware reads
 * the length from the low six bits, so a packet can state at most 63, and 62 fits.
 */
export const DATA_PACKET_PAYLOAD = FILE_REPORT_BYTES - 2;

/** Whether every byte from `from` on is zero, which is how every packet here is padded. */
function zeroFrom(report: Uint8Array, from: number): boolean {
  for (let i = from; i < report.length; i += 1) if (report[i] !== 0) return false;
  return true;
}

/**
 * Whether a report is one the file write route sends, judged on its bytes alone.
 *
 * **This is the allow list the write path adds to the transport, and an authorisation is not enough
 * without it.** `guardFileProtocol` sends a report outside the read allow list only when it was
 * authorised byte for byte **and** it is one of these shapes **and** both write flags are set. So even a
 * caller who imports `authorise.ts` by path, which is the deliberate act section 224 left possible, can
 * open `/cfg/usercfg` for writing and nothing else, and cannot send a reboot parameter the route does
 * not use. Each shape is the one `filewrite.ts` builds, and nothing looser:
 *
 * | report | shape |
 * |---|---|
 * | reset the file system | `FF FF seq 01 01 66` |
 * | reboot | `FF FF seq 01 01 00` |
 * | open for writing | `FF 01 seq 03`, a path on `FILE_WRITE_PATHS`, the mode `W`, a four byte size |
 * | write a chunk | `FF 03 seq 02 01 handle 01 count` |
 * | a data packet | a sequence below 64, a length of 1 to 62, and padding after the payload |
 * | the done packet | `7E` and nothing else |
 * | check | `FF 06 seq 07 01 handle 01 01` and the five checksum fields |
 * | flush | `FF 05 seq 02 01 handle 01 00` |
 * | close | `FF 07 seq 01 01 handle` |
 *
 * The close is on the read allow list as well; it is here so that the route is stated whole.
 */
export function onTheFileWriteRoute(report: Uint8Array): boolean {
  if (report.length !== FILE_REPORT_BYTES) return false;
  const first = report[0] as number;
  if (first === DONE_PACKET) return zeroFrom(report, 1);
  if (first < SEQUENCE_MODULUS) {
    const length = report[1] as number;
    return length >= 1 && length <= DATA_PACKET_PAYLOAD && zeroFrom(report, 2 + length);
  }
  if (first !== FILE_SERVICE) return false;
  const command = report[OFFSET_COMMAND] as number;
  const count = report[OFFSET_PARAMETER_COUNT] as number;
  // A byte parameter is `01 value`, so `at` and `at + 1` are its two bytes.
  const byteParam = (at: number, value?: number): boolean =>
    report[at] === 1 && (value === undefined || report[at + 1] === value);
  switch (command) {
    case FILE_CONTROL:
      return count === 1 && report[4] === 1
        && (report[5] === FILE_RESET_FILESYSTEM || report[5] === FILE_REBOOT) && zeroFrom(report, 6);
    case FILE_OPEN: {
      if (count !== 3) return false;
      const path = requestedPath(report);
      if (path === undefined || !FILE_WRITE_PATHS.includes(path)) return false;
      // The believed framing, section 198: `80 path 00 80 W 00 04 size`. Read off the bytes at fixed
      // places after the path, so a second string or a different mode cannot hide behind the first.
      const mode = 5 + path.length + 1;
      return report[mode] === STRING_PREFIX && report[mode + 1] === 0x57 && report[mode + 2] === 0
        && report[mode + 3] === 4 && zeroFrom(report, mode + 8);
    }
    case FILE_WRITE:
      return count === 2 && byteParam(4) && byteParam(6) && zeroFrom(report, 8);
    case FILE_DEVCTRL:
      return count === 7 && byteParam(4) && byteParam(6, FILE_CHECK);
    case FILE_FLUSH:
      return count === 2 && byteParam(4) && byteParam(6, 0) && zeroFrom(report, 8);
    case FILE_CLOSE:
      return count === 1 && byteParam(4) && zeroFrom(report, 6);
    default:
      return false;
  }
}

/**
 * Where a Harmony Touch's request channel stands on one transport, which is what the guard needs to
 * judge a data packet: a packet carries no path, so whether it is the start of a request line, the rest
 * of one, or nothing that may be sent is a matter of what went before it.
 *
 * * `idle`: no `/sys/hlapi` open for writing. A data packet is not on the route.
 * * `open`: opened for writing and nothing written yet; the next data packet is the line's first, and
 *   its name is decoded and checked.
 * * `line`: the first packet named an allowed request and the line goes on, so more packets may follow.
 * * `ended`: the line had to end with the packet that named it, so no data packet may follow.
 *
 * A close returns it to `idle`.
 */
export type TouchRoutePhase = 'idle' | 'open' | 'line' | 'ended';

/** Printable text and the space, which every byte of every recorded request line is. */
function printableText(bytes: Uint8Array): boolean {
  return bytes.every((b) => b >= 0x20 && b <= 0x7e);
}

/**
 * Whether a report is one the Touch's request channel sends, given where the channel stands, and if so
 * where it stands after it; undefined when the report is not on the route.
 *
 * **The second allow list the transport carries, and the one with the rail that matters most**: the
 * request name. Each shape is the one `touchsession.ts` builds from Logitech's client's templates, which
 * `packages/usb/test/touch/touchsession.test.ts` holds byte for byte against the recorded syncs:
 *
 * | report | shape |
 * |---|---|
 * | open for writing | `FF 01 seq 02 80 /sys/hlapi 00 80 57 00`, then a four byte size or nothing. The parameter count says 2 with the size present, which is the client's template and is kept |
 * | open for reading | `FF 01 seq 02 80 /sys/hlapi 00 80 52 00`, and only while no line is open for writing |
 * | write a chunk | `FF 03 seq 02 01 handle`, then `01 count` or `02 count count` |
 * | the first data packet | a sequence below 64, a length of 1 to 62, a payload `touchRequestOfLineStart` accepts, padding |
 * | a later data packet | printable text, padding; refused once the line had to end |
 * | the done packet | `7E` and nothing else, after the first data packet |
 *
 * The path is compared whole, so `/sys/hlapi` is the one path this route opens. Reads and closes are on
 * the read allow list and need no route.
 */
export function onTheTouchRequestRoute(report: Uint8Array, phase: TouchRoutePhase): TouchRoutePhase | undefined {
  if (report.length !== FILE_REPORT_BYTES) return undefined;
  const first = report[0] as number;
  if (first === DONE_PACKET) {
    return (phase === 'line' || phase === 'ended') && zeroFrom(report, 1) ? phase : undefined;
  }
  if (first < SEQUENCE_MODULUS) {
    const length = report[1] as number;
    if (length < 1 || length > DATA_PACKET_PAYLOAD || !zeroFrom(report, 2 + length)) return undefined;
    const payload = report.subarray(2, 2 + length);
    if (phase === 'open') {
      const start = touchRequestOfLineStart(payload);
      if (start === undefined) return undefined;
      return start.endsHere ? 'ended' : 'line';
    }
    return phase === 'line' && printableText(payload) ? 'line' : undefined;
  }
  if (first !== FILE_SERVICE) return undefined;
  switch (report[OFFSET_COMMAND]) {
    case FILE_OPEN: {
      if (phase !== 'idle' || report[OFFSET_PARAMETER_COUNT] !== 2) return undefined;
      if (requestedPath(report) !== TOUCH_REQUEST_PATH) return undefined;
      // The mode string sits at a fixed place after the path, read off the bytes as the write route does.
      const mode = 5 + TOUCH_REQUEST_PATH.length + 1;
      if (report[mode] !== STRING_PREFIX || report[mode + 2] !== 0) return undefined;
      if (report[mode + 1] === 0x52) return zeroFrom(report, mode + 3) ? 'idle' : undefined;
      if (report[mode + 1] !== 0x57) return undefined;
      if (zeroFrom(report, mode + 3)) return 'open';
      return report[mode + 3] === 4 && zeroFrom(report, mode + 8) ? 'open' : undefined;
    }
    case FILE_WRITE: {
      if (phase === 'idle' || report[OFFSET_PARAMETER_COUNT] !== 2 || report[4] !== 1) return undefined;
      if (report[6] === 1) return zeroFrom(report, 8) ? phase : undefined;
      if (report[6] === 2) return zeroFrom(report, 9) ? phase : undefined;
      return undefined;
    }
    default:
      return undefined;
  }
}

/**
 * Whether a report is one the test switch's route sends, given where the route stands, and if so where it stands
 * after it; undefined when the report is not on the route. **The switch is written the way a request line is, one
 * short line into a native name**, and this route is the narrowest form of that:
 *
 * | report | shape |
 * |---|---|
 * | open for writing | `FF 01 seq 02 80 /tde/enable 00 80 57 00` and the four byte size, which is 1 |
 * | write a chunk | `FF 03 seq 02 01 handle 01 02`: the command and one data packet, only while open |
 * | the data packet | a length of 1 and the byte `1` or `0`, padding; only after the open, and then the route has ended |
 *
 * Nothing else: no read, no second data packet, no done packet and no other value. Reads and the close are on the
 * read allow list. **The guard consults this only with `HARMONY_TOUCH_FILE_TRANSFER` set**, on top of the two request
 * flags, and keeps the request route and this one apart, `switchOpen`, so a data packet after the switch's open is
 * judged here and never as a request line.
 */
export function onTheTouchSwitchRoute(report: Uint8Array, phase: TouchRoutePhase): TouchRoutePhase | undefined {
  if (report.length !== FILE_REPORT_BYTES) return undefined;
  const first = report[0] as number;
  if (first === DONE_PACKET) return undefined;
  if (first < SEQUENCE_MODULUS) {
    if (phase !== 'open' || report[1] !== 1 || !zeroFrom(report, 3)) return undefined;
    return TOUCH_SWITCH_VALUES.includes(String.fromCharCode(report[2] as number)) ? 'ended' : undefined;
  }
  if (first !== FILE_SERVICE) return undefined;
  switch (report[OFFSET_COMMAND]) {
    case FILE_OPEN: {
      if (phase !== 'idle' || report[OFFSET_PARAMETER_COUNT] !== 2) return undefined;
      if (requestedPath(report) !== TOUCH_SWITCH_PATH) return undefined;
      const mode = 5 + TOUCH_SWITCH_PATH.length + 1;
      // The mode is `W`, and the size that follows it is one byte long and says 1.
      if (report[mode] !== STRING_PREFIX || report[mode + 1] !== 0x57 || report[mode + 2] !== 0) return undefined;
      const size = report.subarray(mode + 3, mode + 8);
      return sameBytes(size, Uint8Array.of(4, 0, 0, 0, 1)) && zeroFrom(report, mode + 8) ? 'open' : undefined;
    }
    case FILE_WRITE:
      return phase === 'open' && report[OFFSET_PARAMETER_COUNT] === 2 && report[4] === 1 && report[6] === 1
        && report[7] === 2 && zeroFrom(report, 8) ? 'open' : undefined;
    default:
      return undefined;
  }
}

/**
 * What the guard carries from one data packet of a request line to the next, because two refusals need
 * more of the line than one packet holds.
 *
 * * `argumentsPending`: nothing but `&` has followed the request's name yet, so the first other character
 *   is still to be judged. **An argument string that starts with `=` is refused**, because the engine's
 *   cable listener then cuts the command at its `?` and moves the verb into the arguments, so the request
 *   it runs differs from the name the rail checked, `touchArgumentsAfter` in `rails.ts`.
 * * `tail`: the line's last characters, enough that `Content-Length:` split across two packets is still
 *   seen. **The remote takes that text as an announcement wherever it sits in a line**, the listener's own
 *   pattern match on the whole line, so a request carrying it would make the remote gather the writes that
 *   follow into one answer.
 *
 * The rail asks both of the whole line before anything is sent, `touchRequestOfLine`; this is the same
 * rule on the bytes as they go out, which is what makes it the rail and not a convenience.
 */
export interface TouchLineCarry {
  readonly argumentsPending: boolean;
  readonly tail: string;
}

/** Where a line stands before its first packet. */
export const TOUCH_LINE_START: TouchLineCarry = { argumentsPending: true, tail: '' };

/**
 * The carry after a data packet `onTheTouchRequestRoute` accepted in `phase`, or undefined when the packet
 * has to be refused for what it adds to the line. The first packet's own text is judged by
 * `touchRequestOfLineStart` as well; this carries what it leaves open into the packets after it.
 */
export function carryTouchLine(report: Uint8Array, phase: TouchRoutePhase, carry: TouchLineCarry): TouchLineCarry | undefined {
  const length = report[1] as number;
  const text = String.fromCharCode(...report.subarray(2, 2 + length));
  let pending = carry.argumentsPending;
  let rest = text;
  if (phase === 'open') {
    const start = touchRequestOfLineStart(report.subarray(2, 2 + length));
    if (start === undefined) return undefined;
    if (start.tier === 'announcement') return { argumentsPending: false, tail: '' };
    rest = text.slice(start.name.length);
  }
  if (pending) {
    const state = touchArgumentsAfter(rest);
    if (state === 'refused') return undefined;
    pending = state === 'pending';
  }
  const window = carry.tail + text;
  if (window.includes(TOUCH_ANNOUNCEMENT_TEXT)) return undefined;
  return { argumentsPending: pending, tail: window.slice(-(TOUCH_ANNOUNCEMENT_TEXT.length - 1)) };
}

/**
 * The data packets of a read back line the guard holds back, `guardFileProtocol`, and how many the write command
 * before them said its chunk holds.
 */
interface HeldReadBack {
  readonly tier: HeldTier;
  readonly expected: number;
  readonly packets: Uint8Array[];
}

/** The two tiers whose line is held back whole: each has a name that with other arguments writes. */
type HeldTier = 'read back' | 'file transfer';

/**
 * **The read back's whole line, judged off the held packets**, `touchRequestOfLine` and so `touchReadBackOfLine` in
 * `rails.ts`, or a refusal. The read back's name is the resource put's, and the same name carrying a document is a
 * write into the live store, so what a packet holds is not enough: the line's shape is a property of all of it.
 */
function judgeReadBackLine(packets: readonly Uint8Array[], tier: HeldTier): void {
  const text = packets
    .map((p) => String.fromCharCode(...p.subarray(2, 2 + (p[1] as number))))
    .join('');
  try {
    const start = touchRequestOfLine(text);
    if (start.tier !== tier) throw new TransportError(`a held line names ${start.name}, not the ${tier}`);
  } catch (error: unknown) {
    throw new TransportError(
      `refusing a ${tier} line, none of which was sent: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

/**
 * The number of data packets a write command on the Touch's route says its chunk holds: its count, a byte or a
 * word as `onTheTouchRequestRoute` accepts either, less the command itself.
 */
function packetsOfChunk(report: Uint8Array): number {
  const count = report[6] === 1
    ? report[7] as number
    : ((report[7] as number) << 8) | (report[8] as number);
  return count - 1;
}

/**
 * A transport for a remote of this family, refusing everything that is not one of the four reads,
 * unless the write path authorised it.
 *
 * Separate from `guardMutations` on purpose. That one keys on the high nibble of byte 0, which is
 * this protocol's fixed service id, so it would classify every packet here as one command. Two
 * protocols cannot share one allow list, and a guard that silently misreads a protocol is worse
 * than no guard.
 *
 * **The write route's half**, decision 26, is the arrangement `guardMutations` has had
 * since section 224, with one more condition. An authorisation is looked up by this object's identity
 * in `authorise.ts`, which the barrel does not offer, and consumed by the next write whether or not it
 * matches, so a permission cannot be left lying about. A report is sent on it only when its bytes are
 * exactly the authorised ones, it is on `onTheFileWriteRoute`, and `HARMONY_ENABLE_WRITES` and
 * `HARMONY_FILE_WRITE` are both set. A report that fails any of the three falls through to the read
 * checks below, which refuse every write as they always have. The returned object still offers
 * `write`, `read` and `close` and nothing else, which a test enumerates.
 *
 * **`productId` is the product the transport was opened on**, which `openFileBasedRemote` passes from what it
 * enumerated. It widens one thing only, the paths one product may open for reading, `INERT_PATHS_OF_PRODUCT`, and
 * narrows nothing: a transport guarded without it opens `INERT_PATHS` and no more.
 */
export function guardFileProtocol(inner: Transport, productId?: number): Transport {
  // Where the Touch's request channel stands on this transport, `onTheTouchRequestRoute`. Kept in this
  // closure and not on the returned object, for the reason the authorisation is kept in `authorise.ts`.
  let phase: TouchRoutePhase = 'idle';
  // And what the line written so far leaves to judge in the next packet, `carryTouchLine`.
  let line: TouchLineCarry = TOUCH_LINE_START;
  // **A read back line is held back whole.** The data packets the last write command on the route said its chunk
  // holds, `chunkPackets`, and while a read back line is being written, the packets of it not yet sent. Its packets
  // go out together once the last of them has arrived and the whole line has passed `judgeReadBackLine`, or none
  // does: the remote takes a write command's text as it completes, so judging packet by packet would let a line that
  // fails on its last packet reach the remote cut short.
  let chunkPackets: number | undefined;
  let held: HeldReadBack | undefined;
  // Which tier's line was last held, so a refusal says which; and whether the test switch's route is the one
  // open, `onTheTouchSwitchRoute`, so that a data packet after its open is judged there and never as a request line.
  let heldTier: HeldTier = 'read back';
  let switchOpen = false;
  // **And a refused read back line ends the line**: once one is refused, nothing but the close passes, so no packet
  // after it can reach the remote as the rest of a line whose start it never got.
  let readBackRefused = false;
  const refuseReadBack = (why: string): never => {
    held = undefined;
    readBackRefused = true;
    throw new TransportError(why);
  };
  const guarded: Transport = {
    async write(report: Uint8Array): Promise<void> {
      const pending = takeAuthorisation(guarded);
      const authorised = pending !== undefined && sameBytes(pending, report);
      const service = report[OFFSET_SERVICE] ?? 0;
      const command = report[OFFSET_COMMAND] ?? 0;

      // A path whose handler acts is never opened, in any mode, by any route, whatever the flags; and a
      // path not in the one spelling the remote's names have is refused first, since the lists compare
      // exactly and the remote's matching of a variant is not read, `isCanonicalPath`.
      if (service === FILE_SERVICE && command === FILE_OPEN) {
        const path = requestedPath(report);
        if (path !== undefined && !isCanonicalPath(path)) {
          throw new TransportError(
            `refusing to open ${JSON.stringify(path)}: a path is opened only in the spelling the remote's names `
              + 'have, lower case with no empty, . or .. segment and no trailing /, whatever the flags',
          );
        }
        if (path !== undefined && NEVER_OPENED_PATHS.includes(path)) {
          throw new TransportError(
            `refusing to open ${path}: its handler acts on the remote, a restart, a reset, firmware or a `
              + 'motor test, so this library never opens it, whatever the flags',
          );
        }
      }

      if (readBackRefused && !(service === FILE_SERVICE && command === FILE_CLOSE)) {
        throw new TransportError(`refusing a report after a refused ${heldTier} line: only the close may follow`);
      }

      // While a read back line is held, its data packets and nothing else: anything else drops what is held,
      // none of which was sent, and is refused.
      if (held !== undefined && !((report[0] as number) < SEQUENCE_MODULUS && authorised)) {
        refuseReadBack(`refusing a report in the middle of a ${heldTier} line, none of which was sent`);
      }

      // The Touch's request channel: authorised for exactly these bytes, on the route given where the
      // channel stands, and both of its flags set.
      if (authorised && WRITES_ENABLED && TOUCH_REQUEST_DOOR) {
        // The test switch's route is consulted only with its own flag set, and once it is open it is the only
        // route: the request route would judge its one data packet as a request line, and refuse it.
        let next: TouchRoutePhase | undefined;
        let onSwitch = switchOpen;
        if (switchOpen) {
          next = onTheTouchSwitchRoute(report, phase);
        } else {
          next = onTheTouchRequestRoute(report, phase);
          // Only an open can start the switch's route: a write command or a data packet is its own only after
          // that open, so a packet of the request channel's line can never be taken for the switch's byte.
          const opens = (report[0] as number) === FILE_SERVICE && report[OFFSET_COMMAND] === FILE_OPEN;
          if (next === undefined && TOUCH_FILE_TRANSFER_DOOR && opens) {
            next = onTheTouchSwitchRoute(report, phase);
            onSwitch = next !== undefined;
          }
        }
        if (next !== undefined && onSwitch) {
          await inner.write(report);
          if (report[OFFSET_COMMAND] === FILE_OPEN && (report[0] as number) === FILE_SERVICE) switchOpen = true;
          phase = next;
          return;
        }
        if (next !== undefined) {
          const data = (report[0] as number) < SEQUENCE_MODULUS;
          const startTier = data && phase === 'open'
            ? touchRequestOfLineStart(report.subarray(2, 2 + (report[1] as number)))?.tier
            : undefined;
          const startsHeld = startTier === 'read back' || startTier === 'file transfer';
          if (startsHeld || (data && held !== undefined)) {
            if (held === undefined) {
              heldTier = startTier === 'file transfer' ? 'file transfer' : 'read back';
              if (chunkPackets === undefined || chunkPackets < 1) {
                refuseReadBack(`refusing a ${heldTier} line whose write command states no packets`);
              }
              held = { tier: heldTier, expected: chunkPackets as number, packets: [] };
            }
            held.packets.push(Uint8Array.from(report));
            phase = 'line';
            if (held.packets.length < held.expected) return;
            const whole = held.packets;
            held = undefined;
            try {
              judgeReadBackLine(whole, heldTier);
            } catch (error: unknown) {
              refuseReadBack(error instanceof Error ? error.message : String(error));
            }
            for (const packet of whole) await inner.write(packet);
            // The line was one chunk and is whole: no data packet may follow it.
            phase = 'ended';
            line = TOUCH_LINE_START;
            return;
          }
          // A write command says how many packets its chunk holds, which a read back line is held to. A read back
          // in two chunks is refused by the judge on the first, which holds part of the line, and a chunk after a
          // whole one carries no data packet, since the line has ended.
          if (!data && report[OFFSET_COMMAND] === FILE_WRITE) chunkPackets = packetsOfChunk(report);
          let carried = line;
          if (data) {
            const after = carryTouchLine(report, phase, line);
            if (after === undefined) {
              throw new TransportError(
                'refusing a packet of a request line that carries "Content-Length:", which the remote takes as an '
                  + 'announcement anywhere in a line, or whose arguments start with "=", which moves the verb '
                  + 'out of the name the rail checked',
              );
            }
            carried = after;
          }
          await inner.write(report);
          phase = next;
          line = next === 'idle' ? TOUCH_LINE_START : carried;
          if (next === 'idle') chunkPackets = undefined;
          return;
        }
      }

      // A held read back line whose next packet is off the route goes nowhere.
      if (held !== undefined) {
        refuseReadBack(`refusing a packet of a ${heldTier} line that is not printable text, and the line with it`);
      }

      // **While a request line is open for writing, the close is the only other thing that goes out.** In
      // particular a data packet cannot reach the remote by the file write route below, whose data packets
      // are judged on their shape alone, and so skip the name check: with both write flags set, that would
      // be a way to write any line into `/sys/hlapi`.
      if (phase !== 'idle' && !(service === FILE_SERVICE && command === FILE_CLOSE)) {
        throw new TransportError(
          'refusing a report while /sys/hlapi is open for writing: only the request line it was opened for, '
            + 'checked by name, and the close may follow',
        );
      }

      // A learn: one of its four reports, authorised for exactly these bytes after `assertFileLearnAllowed` passed,
      // with both of the learn's switches set. Judged again here by shape, on whatever handle the report names, so
      // that an authorisation of anything else does not pass by this route.
      if (authorised && WRITES_ENABLED && LEARN_DOOR && onTheFileLearnRoute(report)) {
        await inner.write(report);
        return;
      }

      if (
        authorised
        && onTheFileWriteRoute(report)
        && WRITES_ENABLED
        && FILE_WRITE_DOOR
      ) {
        await inner.write(report);
        if (service === FILE_SERVICE && command === FILE_CLOSE) {
          phase = 'idle';
          line = TOUCH_LINE_START;
          chunkPackets = undefined;
          readBackRefused = false;
          switchOpen = false;
        }
        return;
      }
      if (service !== FILE_SERVICE) {
        throw new TransportError(
          `refusing a report whose service is 0x${service.toString(16)}: this transport speaks the ` +
            'file protocol and nothing else',
        );
      }
      if (!FILE_READ_ONLY_COMMANDS.has(command)) {
        throw new TransportError(
          `refusing file protocol command 0x${command.toString(16)}: only ping, open, read and ` +
            'close pass on their own, and the rest of this family\'s commands write. A write goes ' +
            'through writeFileConfig, which asks rails.ts first and authorises each report itself.',
        );
      }
      if (command === FILE_OPEN && !opensForReading(report)) {
        throw new TransportError(
          'refusing an open whose mode is not R: opening for writing creates or truncates a file',
        );
      }
      if (command === FILE_OPEN) {
        const path = requestedPath(report);
        if (path === undefined) {
          throw new TransportError('refusing an open whose path cannot be read off the request');
        }
        if (!INERT_PATHS.includes(path) && !inertForProduct(productId, path) && !PATH_EXPERIMENT_ALLOWED) {
          throw new TransportError(
            `refusing to open ${path}: on this protocol a path can be an action, and this one is ` +
              "not on the inert list. A Touch's /tde/haptic/diagnostic and /tde/haptic/calibrate act " +
              'on an open for reading. Set HARMONY_FILE_PATH_EXPERIMENT=1 to probe a path deliberately.',
          );
        }
      }
      if (command === FILE_PING && (report[OFFSET_PARAMETER_COUNT] ?? 0) !== 0) {
        // Their own template's comment on the one parameter form: it simulates a USB reset. A bare
        // ping asks the remote whether it is there and does nothing else.
        throw new TransportError(
          'refusing a ping that carries a parameter: that form restarts the USB link',
        );
      }
      await inner.write(report);
      if (command === FILE_CLOSE) {
        phase = 'idle';
        line = TOUCH_LINE_START;
        chunkPackets = undefined;
        readBackRefused = false;
        switchOpen = false;
      }
    },
    read(timeoutMs: number): Promise<Uint8Array | undefined> {
      return inner.read(timeoutMs);
    },
    close(): Promise<void> {
      return inner.close();
    },
  };
  if (productId !== undefined) productOfGuard.set(guarded, productId);
  return guarded;
}

/**
 * Whether an open request asks for reading, read off the bytes rather than trusted from a caller.
 *
 * The mode is the second string parameter, so this walks the first string to its terminator and
 * checks what follows is exactly `R` and a NUL. A mode of `W` with a size after it is the write
 * form, and anything this cannot parse is treated as not a read, which is the safe direction.
 *
 * **The whole mode string is returned as one entry under the believed framing**, a byte that is not a letter
 * included, so `opensForReading` passes the one mode `R` and nothing longer, `RR` included. This read the first letter
 * alone<!--superseded--> while the sentence above said exactly `R`, so `RW` or `RC` passed as a read. On a Harmony
 * Touch the socket handler's opener ORs one bit per letter, `R` 1, `W` 2 and `C` 4, so `RW` is not the write mode its
 * plain read names test for, 2 alone, and the open stayed a read there,
 * `reference/architectures/harmony-touch/api/names.md`; on the Harmony 300 and 350 how a mode is parsed is not read,
 * which is why the guard holds the exact mode rather than leaning on that.
 */
export function modeLetters(report: Uint8Array): string[] {
  const letters: string[] = [];
  const letterAt = (at: number): void => {
    const byte = report[at];
    if (byte !== undefined && byte >= 0x41 && byte <= 0x7a) letters.push(String.fromCharCode(byte));
  };

  // The framing: a string is `0x80`, characters, NUL. So walk the path's terminator and the mode's
  // own prefix, and the mode is every byte after it up to its own NUL, returned whole as one entry.
  let at = 5;
  while (at < report.length && report[at] !== 0) at += 1;
  if (report[at + 1] === STRING_PREFIX) {
    let mode = '';
    for (let m = at + 2; m < report.length && report[m] !== 0; m += 1) mode += String.fromCharCode(report[m] as number);
    if (mode !== '') letters.push(mode);
  } else {
    letterAt(at + 2);
  }

  // And the two refuted framings are still read, because a guard must refuse a write under any
  // reading a remote might take, not only under the one believed today.
  at = 4;
  while (at < report.length && report[at] !== 0) at += 1;
  letterAt(at + 1);
  const stated = report[4];
  if (stated !== undefined && stated > 0 && 5 + stated + 1 < report.length) {
    letterAt(5 + stated + 1);
  }
  return letters;
}

/**
 * Whether an open request asks for reading, under **every** framing it could be read as.
 *
 * The framing of a request is not fully settled, section 198, and a guard must not depend on the
 * unsettled part. So this reads the mode under each candidate framing and demands that at least one
 * says `R` and that **none** says anything else. A report that could be a write under any reading is
 * refused, which is the safe direction and is why this is not simply "find an R somewhere".
 */
export function opensForReading(report: Uint8Array): boolean {
  const letters = modeLetters(report);
  return letters.length > 0 && letters.every((letter) => letter === 'R');
}

/**
 * Whether a report is one of a learn's four on the file protocol, on the handle it names: `fileLearnReports`, whose
 * open names `/ir/ir_cap` with `R` and nothing else.
 */
export function onTheFileLearnRoute(report: Uint8Array): boolean {
  const handle = report[OFFSET_SERVICE] === FILE_SERVICE && report[OFFSET_COMMAND] !== FILE_OPEN ? report[5] : undefined;
  return requestedPath(report) === FILE_LEARN_PATH || handle !== undefined
    ? fileLearnReports(handle).some((allowed) => allowed.every((byte, at) => report[at] === byte))
    : false;
}

/**
 * Open a remote of the **file based** family, for reading.
 *
 * **Deliberately a second function rather than widening `openHarmony`.** That one gates the command
 * protocol and refuses this family by product id, and it keeps doing so: a caller that reaches for
 * it has flash addresses in mind and should still be refused. This is a different protocol with a
 * different allow list, so it gets its own door, which is the same shape as `isFileBasedRemote`
 * being a second predicate rather than a hole in `isHarmony`.
 */
export async function openFileBasedRemote(
  select: { readonly productId?: number; readonly path?: string } = {},
): Promise<Transport> {
  const all = await listFileBasedRemotes();
  const candidates = all.filter(
    (d) =>
      (select.productId === undefined || d.productId === select.productId) &&
      (select.path === undefined || d.path === select.path),
  );
  if (candidates.length === 0) {
    throw new TransportError(
      all.length === 0
        ? 'no remote of the file based family is attached'
        : `no attached remote of that family matches the selector; attached: ${all
            .map((d) => `0x${d.productId.toString(16)}`)
            .join(', ')}`,
    );
  }
  if (candidates.length > 1) {
    // The same reason `openHarmony` refuses: two identical units must not be resolved by order.
    throw new TransportError(
      `${candidates.length} remotes match; pass a path to say which. Attached: ${all
        .map((d) => `0x${d.productId.toString(16)} at ${d.path ?? 'no path'}`)
        .join(', ')}`,
    );
  }
  const found = candidates[0];
  if (found === undefined || found.path === undefined) {
    throw new TransportError('the remote reported no device path');
  }
  if (!isFileBasedRemote(found.vendorId, found.productId)) {
    throw new TransportError('that device is not in the file based family');
  }
  const hid = await import('node-hid');
  return guardFileProtocol(transportOverFileDevice(new hid.HID(found.path)), found.productId);
}

/** Local copy of the node-hid wrapper's shape, so this file does not depend on its internals. */
function transportOverFileDevice(device: {
  write(data: number[] | Uint8Array): number;
  readTimeout(timeoutMs: number): number[];
  close(): void;
}): Transport {
  return {
    async write(report: Uint8Array): Promise<void> {
      // **A report ID of zero goes in front of every report, always.** hidapi reads the first byte of a
      // write as the report ID and, when it is zero, drops it and sends the rest, one byte short. This
      // family's reports carry no ID, and its data packets start with their sequence number, which wraps
      // to zero every 64 packets: a Harmony 350's configuration write sent the 11th data packet of its
      // second chunk 63 bytes long, after which the remote's OUT endpoint stayed armed for 63 bytes and
      // refused every report until it was restarted, twice. A command starts with `0xFF` and went out
      // whole, which is why reads never met it. With the explicit zero, the zero is what gets dropped.
      const written = device.write([0x00, ...report]);
      if (written !== report.length && written !== report.length + 1) {
        throw new TransportError(`wrote ${written} of ${report.length} bytes`);
      }
    },
    async read(timeoutMs: number): Promise<Uint8Array | undefined> {
      const data = device.readTimeout(timeoutMs);
      return data === undefined || data.length === 0 ? undefined : new Uint8Array(data);
    },
    async close(): Promise<void> {
      device.close();
    },
  };
}
