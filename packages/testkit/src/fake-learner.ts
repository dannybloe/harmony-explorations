/**
 * A Harmony 650 on 0.2 as far as a learn goes, and the word streams and reports it sends, for the learn tests of
 * `packages/usb` and the learn page's tests in `packages/bench`; and a Harmony 300 or 350 on 1.4 as far as a learn
 * over the file protocol goes, `fileLearner`, which sends the same reports behind `/ir/ir_cap`.
 *
 * **Why a module of its own**: the learn rail reads its switches once, when `rails.ts` loads, so a test of a
 * committed session with the switches set has to run in a process of its own, and that process needs the same fake
 * as the tests in this one. Two copies of a fake drift the way two copies of anything here do. **Nothing here can
 * reach a device**: every transport it builds is a fake, and a test hands it to the guard itself where the guard is
 * the point.
 *
 * In the test kit because two packages' tests drive it: the session's own tests and the bench's, whose routes are
 * held to reaching a remote only through the learn.
 */
import type { Transport } from '@freeharmony-sdk/usb';
import {
  IDENTITY_OFFSET,
  encodeVersionBlock,
  nextFlashSequence,
  nibbleForPayloadLength,
  payloadLengthForNibble,
} from '@freeharmony-sdk/usb/internal';
import { LEARN_REPORT } from '@freeharmony-sdk/usb/write';

// ---------------------------------------------------------------------------------------------------
// A word stream as the 0.2 firmware sends it, and the reports that carry it
// ---------------------------------------------------------------------------------------------------

export const PIECE = 0x8000;

/** A time as the firmware spells it in the place that opens a flash: a quad of pieces per 65536, then the rest. */
export function spelt(us: number): number[] {

  const out: number[] = [];

  for (let left = Math.floor(us / 65536); left > 0; left -= 1) out.push(PIECE, 0, PIECE, 0);

  out.push(us % 65536);

  return out;

}

/**
 * The words of one session that heard `durations`, flash and pause in turn from a flash, with a carrier cycle of
 * `firstCycle` over `edges` edges, and `quietUs` of quiet after the last flash before the stop.
 */
export function streamOf(
  firstCycle: number,
  edges: number,
  durations: readonly number[],
  quietUs: number,
): number[] {

  const words = [firstCycle, durations[0] as number, edges];

  for (let at = 1; at + 1 < durations.length; at += 2) {
    const before = durations[at - 1] as number;
    words.push(...spelt(before + (durations[at] as number)), durations[at + 1] as number);
  }

  // The quiet: only whole turns of the timer are ever sent, as pieces.
  const last = durations[durations.length - 1] as number;

  for (let turns = Math.floor((last + quietUs) / 65536); turns > 0; turns -= 1) words.push(PIECE, 0, PIECE, 0);

  return words;

}

/** One learn report: `0x90`, the sequence and missed nibbles, the words, and the length in the last byte. */
export function learnReport(
  sequence: number,
  words: readonly number[],
  missed = 0,
): Uint8Array {

  const report = new Uint8Array(64);
  report[0] = LEARN_REPORT;
  report[1] = ((sequence & 0x0f) << 4) | missed;
  words.forEach((word, at) => {
    report[2 + 2 * at] = word >> 8;
    report[3 + 2 * at] = word & 0xff;
  });
  report[63] = 2 + 2 * words.length;

  return report;

}

/** `words` in reports of the sizes given in turn, the last size repeated, at most thirty words each. */
export function reportsOf(words: readonly number[], sizes: readonly number[] = [30]): Uint8Array[] {

  const out: Uint8Array[] = [];
  let at = 0;

  while (at < words.length) {
    const size = Math.min(30, sizes[Math.min(out.length, sizes.length - 1)] as number);
    out.push(learnReport(out.length, words.slice(at, at + size)));
    at += size;
  }

  return out;

}


/**
 * An NEC frame of `address` and `command` at 38 kHz as flashes and pauses: a flash of 9000 and a pause of 4500, then
 * the 32 bits, each a flash of 560 and a pause of 560 or 1690, and a closing flash.
 */
export function necFrame(address: number, command: number): number[] {

  const frame = [9000, 4500];

  for (const byte of [address, address ^ 0xff, command, command ^ 0xff]) {
    for (let bit = 0; bit < 8; bit += 1) frame.push(560, (byte >> bit) & 1 ? 1690 : 560);
  }

  frame.push(560);

  return frame;

}

// An NEC frame of address 0x04 and command 0x08 at 38 kHz, a flash of 9000 and a pause of 4500, then 32 bits.
export const NEC: number[] = necFrame(0x04, 0x08);

// One carrier cycle of 26 microseconds read first, and the span of the first flash over 342 edges: 38 kHz.
export const FIRST_CYCLE = 26;
export const EDGES = 342;

// ---------------------------------------------------------------------------------------------------
// The unit and the fake learner
// ---------------------------------------------------------------------------------------------------

export const UNIT = new Uint8Array(64).fill(0xee, 0, 16);

for (let i = 16; i < 48; i += 1) UNIT[i] = (i * 7 + 1) & 0xff;

export const OTHER_UNIT = Uint8Array.from(UNIT);
OTHER_UNIT[20] = UNIT[20]! ^ 0xff;

/**
/** What node-hid threw on the bench when a learn's stop met a remote no longer on the bus, word for word. */
export const GONE_ON_WRITE = 'Cannot write to hid device: Device is disconnected';

/** What the fake throws on a read once it has left the bus; node-hid's own words for a failed read are not recorded. */
export const GONE_ON_READ = 'could not read from the device: it is no longer on the bus';

/**
 * A Harmony 650 on 0.2 as far as a learn goes: it answers the version and a read of its identity, the restart
 * command's start learn and stop learn, `A3 0A 07 00` and `A3 0A 08 00`, with `0xF0 0xA0`, and in a session it
 * behaves as the reading says, the reports at once on `0x70`, `0xF0 0x70` on `0x80`, and any other command ending the
 * session with no answer and not carried out. `log` records what it was sent, in words.
 *
 * `heard` is what every session hears; `heardEach` instead what each session hears in turn, the first session the
 * first entry, and a session past the end of the list nothing.
 *
 * `firmware` is the version block's firmware byte, the build in its two nibbles, `0x02` for 0.2 unless given, and
 * `skin` its skin, 72 for the Harmony 650 unless given, and `architecture` its architecture, 14 unless given. With them
 * the fake stands for any build the session was read in, the 600's 0.2, skin 71, the 700's 2.5 and 2.8, skin 66, the
 * 665's 0.5, skin 75, the 650's 0.4 and the Harmony One's 3.4, architecture 12 and skin 54, among them: those builds
 * run the same session, `reference/architectures/harmony-one/usb.md` for the One,
 * `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code", so what it answers is the same and only the
 * version block says which remote it is.
 *
 * `answersStartLearn` and `answersStopLearn` false leave those two unanswered; `startLearnAnswer` answers start learn
 * with other bytes instead. `gone` makes it leave the bus, as the bench Harmony 650 once did inside a session: at
 * `start learn`, the write of start learn throws; at `start`, the write of `0x70`; at `reading`, every read in a
 * session throws once the reports it was given have been read, so with none it leaves while the session waits and with
 * some it leaves after them; at `stop`, the write of `0x80` throws, as on the bench; at `stop learn`, the write of stop
 * learn. Once gone, every write, read and the close throw, so a test sees anything sent after.
 */
export function learner(options: {
  readonly heard?: readonly Uint8Array[];
  readonly heardEach?: readonly (readonly Uint8Array[])[];
  readonly skin?: number;
  readonly firmware?: number;
  readonly architecture?: number;
  readonly unit?: Uint8Array;
  readonly answersStop?: boolean;
  readonly answersStartLearn?: boolean;
  readonly answersStopLearn?: boolean;
  readonly startLearnAnswer?: readonly number[];
  readonly gone?: 'start learn' | 'start' | 'reading' | 'stop' | 'stop learn';
} = {}) {

  const queue: Uint8Array[] = [];
  const log: string[] = [];
  const pageFF = new Uint8Array(0x10000).fill(0xff);
  pageFF.set(options.unit ?? UNIT, IDENTITY_OFFSET);
  let learning = false;
  let gone = false;
  let sessions = 0;

  const reply = (...bytes: number[]) => {
    const r = new Uint8Array(64);
    r.set(bytes);
    queue.push(r);
  };

  const stream = (from: number, count: number) => {
    let sequence: number | undefined;
    let at = 0;

    while (at < count) {
      const n = Math.min(62, count - at);
      sequence = sequence === undefined ? 1 : nextFlashSequence(sequence);
      reply(0x60 | nibbleForPayloadLength(n + 1), sequence, ...pageFF.subarray(from + at, from + at + n));
      at += n;
    }

    reply(0xf0, 0x50);
  };

  const transport: Transport = {
    async write(report) {
      const code = report[0]! & 0xf0;
      const payload = report.subarray(1, 1 + payloadLengthForNibble(report[0]! & 0x0f));

      // The restart command's learn entries, by the entry point after the selector `0x0A`.
      const entry = code === 0xa0 && payload[0] === 0x0a && payload[2] === 0x00 ? payload[1] : undefined;

      // Leaving the bus as the write that meets it is made, so the log says what was tried and nothing after.
      if (!gone && options.gone === 'start learn' && entry === 0x07) gone = true;
      if (!gone && options.gone === 'start' && code === 0x70) gone = true;
      if (!gone && options.gone === 'stop' && learning && code === 0x80) gone = true;
      if (!gone && options.gone === 'stop learn' && !learning && entry === 0x08) gone = true;

      if (gone) {
        log.push(`0x${report[0]!.toString(16)}, off the bus`);
        throw new TypeError(GONE_ON_WRITE);
      }

      if (learning) {
        learning = false;

        if (code === 0x80) {
          log.push('stop');
          if (options.answersStop ?? true) reply(0xf0, 0x70);
        } else {
          log.push(`0x${report[0]!.toString(16)} in a session, which ended it and was lost`);
        }

        return;
      }

      if (code === 0x10) {
        log.push('version');
        reply(0x28, ...encodeVersionBlock({
          firmware: options.firmware ?? 0x02,
          architecture: options.architecture ?? 14,
          skin: options.skin ?? 72,
        }));
      } else if (code === 0x50) {
        log.push('read');
        stream(((payload[1]! << 8) | payload[2]!) & 0xffff, (payload[3]! << 8) | payload[4]!);
      } else if (code === 0x70) {
        log.push('start');
        learning = true;
        sessions += 1;

        const heard = options.heardEach === undefined ? options.heard : options.heardEach[sessions - 1];
        queue.push(...(heard ?? []));
      } else if (entry === 0x07) {
        log.push('start learn');
        if (options.answersStartLearn ?? true) reply(...(options.startLearnAnswer ?? [0xf0, 0xa0]));
      } else if (entry === 0x08) {
        log.push('stop learn');
        if (options.answersStopLearn ?? true) reply(0xf0, 0xa0);
      } else {
        log.push(`0x${report[0]!.toString(16)}, dropped`);
      }
    },
    async read() {
      if (!gone && options.gone === 'reading' && learning && queue.length === 0) gone = true;
      if (gone) throw new Error(GONE_ON_READ);

      return queue.shift();
    },
    async close() {
      if (gone) throw new Error('the device is not open');
    },
  };

  return { transport, log };

}

/**
 * Waits short enough for a test and long enough for a machine busy with the whole suite. The press is queued the moment
 * the session starts, so 40 ms covers it. The stop's answer comes after the reports still to be read, ten on the file
 * protocol, and 40 ms of real time to read them all was missed under a whole suite's load, the stop then reading as
 * unanswered; so the waits for an answer are a second. A test of an answer that never comes waits that second out.
 */
export const QUICK = {
  waitMs: 40,
  listenMs: 5,
  stopWaitMs: 1_000,
  learnEntryWaitMs: 1_000,
  pollMs: 1,
};

// ---------------------------------------------------------------------------------------------------
// The fake file learner: a Harmony 300 or 350 on 1.4 as far as a learn over the file protocol goes
// ---------------------------------------------------------------------------------------------------

/** The file protocol's service byte, which opens every request and every reply but a data packet. */
const FILE_SERVICE = 0xff;

/** The commands the fake file learner answers, by their number on the file protocol. */
const PING = 0x00;
const OPEN = 0x01;
const READ = 0x04;
const DEVCTRL = 0x06;
const CLOSE = 0x07;

/** The handle the fake file learner's open of `/ir/ir_cap` answers with. */
export const FILE_LEARN_HANDLE = 3;

/** The device control parameter that ends a session on the capture file's handle. */
const STOP = 0x06;

/**
 * The words of a press as a Harmony Touch sends them, by the reference: the three carrier words in a report of
 * sequence 0, the rest thirty a report counting up from 1, then reports with no words until the sequence reaches 10;
 * nothing at all when nothing was heard.
 */
export function touchReportsOf(words: readonly number[]): Uint8Array[] {

  if (words.length === 0) return [];

  const out = [learnReport(0, words.slice(0, 3))];

  for (let at = 3; at < words.length; at += 30) out.push(learnReport(out.length, words.slice(at, at + 30)));

  while (out.length <= 10) out.push(learnReport(out.length, []));

  return out;

}

/**
 * The firmware's sequence counter `0x33B` across the start of a learn over the file protocol, step by step as the
 * reading has it: the read's reply carries `reply`; the start keeps the high nibble and sets the low nibble to `0xF`;
 * the read path adds one and puts `0x80` in its place past `0xBF`. Written out apart from `firstFileLearnSequence`,
 * which computes the same in one expression, so that the two can be held against each other.
 */
export function counterAfterStart(reply: number): number {

  const kept = (reply & 0xf0) | 0x0f;
  const added = (kept + 1) & 0xff;

  return added > 0xbf ? 0x80 : added;

}

/**
 * The identity file of a Harmony 300 or 350 as the fake file learner serves it: architecture 16, the skin given in
 * hexadecimal as the remote writes it, `0x4f` for the Harmony 300's European printing unless given, and the build,
 * 1.4.0 unless given.
 */
export function fileLearnSysinfo(options: { readonly skin?: number; readonly build?: string } = {}): string {
  return `arch 10\nskin ${(options.skin ?? 0x4f).toString(16)}\nfw_ver ${options.build ?? '1.4.0'}\nlink_packet_length 64\n`;
}

/** A made up serial of a Harmony Touch, for its identity file and the unit record made from it. */
export const TOUCH_SERIAL = 'FAKE0042';

/**
 * The identity file of a Harmony Touch as the fake file learner serves it with `touch`: architecture 17, skin 99,
 * product `0xc12b`, build 4.15.330, packets of 64 bytes and `TOUCH_SERIAL`, each field changed or, given undefined,
 * left out by `changes`.
 */
export function touchLearnSysinfo(changes: Record<string, string | undefined> = {}): string {

  const fields: Record<string, string | undefined> = {
    arch: '0x11',
    skin: '0x63',
    usb_vendor_id: '0x046d',
    usb_product_id: '0xc12b',
    fw_ver: '4.15.330',
    link_packet_length: '64',
    serial_number: TOUCH_SERIAL,
    ...changes,
  };

  return Object.entries(fields)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${name} ${value}`)
    .join('\n');

}

/**
 * A Harmony 300 or 350 on 1.4 as far as a learn over the file protocol goes, answering as the reading in
 * `packages/usb/test/write/filelearn.test.ts` says: a bare ping; an open for reading of `/sys/sysinfo` or `/sys/guid`,
 * served in data packets of 62 bytes and a terminator, and its close; an open of `/ir/ir_cap` for reading answered
 * with `FILE_LEARN_HANDLE`; the first read of that handle in a session answered with its reply and then, when the
 * session hears something, the learn reports of the press, thirty words each, their sequence run on from the reply's
 * by `counterAfterStart`; device control 6 on the handle answered `0xF0 0x70`; and its close. Anything else is
 * answered with the error marker, an open of any other path among it.
 *
 * `heard` is the words every session hears; `heardEach` instead what each session hears in turn, the first session
 * the first entry, and a session past the end of the list nothing. `sysinfo` and `guid` are the two files, a
 * Harmony 300 on 1.4.0 and `UNIT` unless given. `refuseOpen` refuses the open of `/ir/ir_cap` with the error marker,
 * and `answersClose` false leaves the close of its handle unanswered.
 *
 * `writes` keeps every report it was sent, as sent, and `log` what each was, in words: `ping`, `open <path>`,
 * `read <path>`, `close <path>`, `open /ir/ir_cap`, `start`, `stop` and `close /ir/ir_cap`.
 *
 * **With `touch` it is a Harmony Touch on 4.15.330 instead**, as far as the reference and Logitech's client state
 * one, `reference/architectures/harmony-touch/api/names.md`, "`/ir/ir_cap`, which learns a code", and
 * `reference/remotes/harmony-touch/usb.md`, "Learning a code": the identity file `touchLearnSysinfo()` and no
 * `/sys/guid`, which a Touch refuses; the read's reply first, which the client checks the read's first packet for;
 * then the code at once, the three carrier words in a report of sequence 0, thirty words a report after it, and
 * reports with no words until the sequence reaches 10; the stop answered `0xF0 0x70`, which the client reads to. What a
 * Touch sends when the stop comes before anything was heard is not stated by either, so the fake answers the stop and
 * sends nothing before it.
 *
 * The rest change one answer each, to test what the client does on it, a Harmony 300 or a Touch alike: `openSize`,
 * the size the open of `/ir/ir_cap` states, 0 unless given; `refuseRead`, the read's reply with the error marker and
 * no reports; `reportBeforeReply`, the first learn report sent before the read's reply; `answersStop` false, the stop
 * left unanswered.
 */
export function fileLearner(options: {
  readonly heard?: readonly number[];
  readonly heardEach?: readonly (readonly number[])[];
  readonly sysinfo?: string;
  readonly guid?: Uint8Array;
  readonly replySequence?: number;
  readonly refuseOpen?: boolean;
  readonly answersClose?: boolean;
  readonly touch?: boolean;
  readonly openSize?: number;
  readonly refuseRead?: boolean;
  readonly reportBeforeReply?: boolean;
  readonly answersStop?: boolean;
} = {}) {

  const {
    replySequence = 0x80,
    refuseOpen = false,
    answersClose = true,
    touch = false,
    openSize = 0,
    refuseRead = false,
    reportBeforeReply = false,
    answersStop = true,
  } = options;

  const writes: Uint8Array[] = [];
  const log: string[] = [];
  const queue: Uint8Array[] = [];
  const sysinfo = options.sysinfo ?? (touch ? touchLearnSysinfo() : fileLearnSysinfo());
  const files = new Map<string, { handle: number; bytes: Uint8Array }>([
    ['/sys/sysinfo', { handle: 20, bytes: new TextEncoder().encode(sysinfo) }],
  ]);

  // A Touch refuses `/sys/guid`, so the fake standing for one serves no such file.
  if (!touch) files.set('/sys/guid', { handle: 7, bytes: options.guid ?? UNIT });

  // The file being read, by its handle, and how far; and whether the capture file is open, and read in this session.
  let reading: { path: string; handle: number; bytes: Uint8Array; at: number } | undefined;
  let learnOpen = false;
  let started = false;
  let sessions = 0;

  const reply = (bytes: readonly number[]): void => {
    const report = new Uint8Array(64);
    report.set(bytes);
    queue.push(report);
  };

  // The open's path and mode, read off the request as the protocol frames them: `0x80`, the path, NUL, `0x80`, the
  // mode, NUL.
  const opened = (report: Uint8Array): { path: string; mode: string } => {
    let at = 5;
    let path = '';
    while (at < report.length && report[at] !== 0) path += String.fromCharCode(report[at++] as number);
    let mode = '';
    for (let m = at + 2; m < report.length && report[m] !== 0; m += 1) mode += String.fromCharCode(report[m] as number);
    return { path, mode };
  };

  const words = (): readonly number[] => {
    if (options.heardEach !== undefined) return options.heardEach[sessions - 1] ?? [];
    return options.heard ?? [];
  };

  const transport: Transport = {
    async write(report: Uint8Array): Promise<void> {

      writes.push(Uint8Array.from(report));

      const command = report[1] as number;
      const sequence = report[2] as number;
      const handle = report[5] as number;

      if (report[0] !== FILE_SERVICE) {
        log.push('not the file protocol');
        reply([FILE_SERVICE, command, 0xff]);
        return;
      }

      if (command === PING && report[3] === 0) {
        log.push('ping');
        reply([FILE_SERVICE, PING, sequence, 0]);
        return;
      }

      if (command === OPEN) {
        const { path, mode } = opened(report);
        log.push(`open ${path}`);

        if (path === '/ir/ir_cap' && mode === 'R' && !refuseOpen) {
          learnOpen = true;
          started = false;
          sessions += 1;
          // Two parameters: the handle, a byte, then the size, a u32.
          reply([FILE_SERVICE, OPEN, replySequence, 2, 1, FILE_LEARN_HANDLE, 4,
            (openSize >>> 24) & 0xff, (openSize >>> 16) & 0xff, (openSize >>> 8) & 0xff, openSize & 0xff]);
          return;
        }

        const file = files.get(path);

        if (file === undefined || mode !== 'R') {
          reply([FILE_SERVICE, OPEN, 0xff, 1, 1, 0x0b]);
          return;
        }

        reading = { path, handle: file.handle, bytes: file.bytes, at: 0 };
        const size = file.bytes.length;
        reply([FILE_SERVICE, OPEN, 0x80 | sequence, 2, 1, file.handle, 4,
          (size >>> 24) & 0xff, (size >>> 16) & 0xff, (size >>> 8) & 0xff, size & 0xff]);
        return;
      }

      if (command === READ && learnOpen && handle === FILE_LEARN_HANDLE && !started && touch) {
        log.push('start');
        started = true;

        if (refuseRead) {
          reply([FILE_SERVICE, READ, 0xff, 1, 1, 0x0b]);
          return;
        }

        const reports = touchReportsOf(words());

        if (reportBeforeReply && reports.length > 0) queue.push(reports.shift() as Uint8Array);

        reply([FILE_SERVICE, READ, replySequence, 0]);
        queue.push(...reports);

        return;
      }

      if (command === READ && learnOpen && handle === FILE_LEARN_HANDLE && !started) {
        log.push('start');
        started = true;

        if (refuseRead) {
          reply([FILE_SERVICE, READ, 0xff, 1, 1, 0x0b]);
          return;
        }

        // The press: each report opened with the counter, which then moves on by 0x10.
        const press = words();
        const reports: Uint8Array[] = [];
        let counter = counterAfterStart(replySequence);

        for (let at = 0; at < press.length; at += 30) {
          reports.push(learnReport(counter >> 4, press.slice(at, at + 30), counter & 0x0f));
          counter = (counter + 0x10) & 0xff;
        }

        if (reportBeforeReply && reports.length > 0) queue.push(reports.shift() as Uint8Array);

        reply([FILE_SERVICE, READ, replySequence, 0]);
        queue.push(...reports);

        return;
      }

      if (command === READ && reading !== undefined && handle === reading.handle) {
        log.push(`read ${reading.path}`);

        const packets = report[7] as number;
        let sent = 0;

        while (sent < packets && reading.at < reading.bytes.length) {
          const piece = reading.bytes.subarray(reading.at, reading.at + 62);
          reply([sent & 0x3f, piece.length, ...piece]);
          reading.at += piece.length;
          sent += 1;
        }

        if (sent < packets) reply([0xfe]);

        return;
      }

      if (command === DEVCTRL && learnOpen && handle === FILE_LEARN_HANDLE && report[7] === STOP) {
        log.push('stop');
        if (answersStop) reply([0xf0, 0x70]);
        return;
      }

      if (command === CLOSE && learnOpen && handle === FILE_LEARN_HANDLE) {
        log.push('close /ir/ir_cap');
        learnOpen = false;
        if (answersClose) reply([FILE_SERVICE, CLOSE, replySequence, 0]);
        return;
      }

      if (command === CLOSE && reading !== undefined && handle === reading.handle) {
        log.push(`close ${reading.path}`);
        reading = undefined;
        reply([FILE_SERVICE, CLOSE, sequence, 1, 1, handle]);
        return;
      }

      log.push(`0x${command.toString(16)}, refused`);
      reply([FILE_SERVICE, command, 0xff]);

    },
    async read(): Promise<Uint8Array | undefined> {
      return queue.shift();
    },
    async close(): Promise<void> {},
  };

  return {
    transport,
    channel: transport,
    writes,
    log,
  };

}
