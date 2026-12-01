/**
 * A Harmony 650 on 0.2 as far as a learn goes, and the word streams and reports it sends, for the learn tests of
 * `packages/usb` and the learn page's tests in `packages/bench`.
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

export const QUICK = {
  waitMs: 40,
  listenMs: 5,
  stopWaitMs: 40,
  learnEntryWaitMs: 40,
  pollMs: 1,
};
