/**
 * Learning an infrared code through a Harmony's own receiver: the session, the reports it brings and the capture
 * they make, on the command protocol of the Harmony 600, 650 and 700's platform.
 *
 * **What learning is.** An infrared command is a lamp blinking in a precise rhythm. A remote that learns a code
 * listens to the original remote with its own receiver while somebody presses a key, and hands the host what it
 * heard as times: how fast the lamp flickered, the carrier, and how long it was lit and dark, in turn. This module
 * holds the host's half of that conversation and turns what came back into those times. What the times then become
 * in a device of a document is the codec's, `learnedCodeOfCapture`; nothing here knows about configurations.
 *
 * **The session is a bracket of two reports**, read in the Harmony 650's 0.2 build,
 * `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code", and held by
 * `test/write/learn.test.ts`, whose header carries the addresses:
 *
 * 1. `0x70` opens it. The remote answers nothing; from then on it sends reports of its own accord, `0x90`, each as
 *    soon as a report buffer holds anything, so the host keeps reading and asks for nothing.
 * 2. `0x80` closes it. The remote answers `0xF0 0x70` once and goes back to idle.
 *
 * **Any other command inside the session ends it with no answer and is not carried out**, a read included. So the
 * session owns its channel from the first report to the last: nothing here interleaves a read, and a caller must
 * not either. The one way this code leaves a session it opened is the stop, `0x80`, sent whatever happened,
 * since the stop is the only end the reading found that is answered and changes nothing else.
 *
 * **Decoding happens here and nowhere else.** A report is read by `decodeLearnReport`, the words become a capture
 * in `captureOfReports`, and no other module of this repository reads a learn report. Logitech's client reads the
 * same words with two small differences, which the reference states; this follows the firmware.
 *
 * **Nothing here is permission to send.** The two requests are built in `writes.ts`, which no entry re-exports, and
 * the session sends them through whatever channel it is handed. The transport `openHarmony` returns refuses both,
 * since neither is a read, unless `HarmonyRemote.learnCode` authorised them after `assertLearnAllowed` passed, which
 * takes both switches, the recorded unit and a build the session was read in. Against a fake transport the module
 * runs with no rail, which is how the reader and the session are tested.
 */
import { ACK, START_IRCAP } from './protocol.ts';
import { startCaptureRequest, stopCaptureRequest } from './writes.ts';

/** The code of a learn report, high nibble `0x9`, with a length nibble of zero. */
export const LEARN_REPORT = 0x90;

/** A learn report that cannot be read, or a stream of them that does not make a capture, with the reason. */
export class LearnError extends Error {}

/**
 * One learn report, decoded: its place in the session, how often the remote had found no free buffer by the time it
 * opened this one, and its words, each a number of microseconds.
 */
export interface LearnReport {
  /** The high nibble of the second byte: 0 for a session's first report and one more for each after, modulo 16. */
  readonly sequence: number;
  /**
   * The low nibble of the second byte: how many times the remote found neither buffer free, up to 15. Each time it
   * lost the word in hand and the next one, so anything but 0 means words are missing from the stream.
   */
  readonly missed: number;
  readonly words: readonly number[];
}

/**
 * A learn report as the remote sends it: `0x90`, the sequence and missed nibbles, big endian words, and the payload
 * length in the report's last byte, two more than twice the words. Throws `LearnError` on anything else, with the
 * first bytes shown.
 *
 * **The length is read off the last byte and not the first**, since the first byte's length nibble is zero on every
 * learn report: the remote fills a buffer and points its endpoint at it, so the header was never built by the code
 * that builds every other reply.
 */
export function decodeLearnReport(report: Uint8Array): LearnReport {

  const shown = [...report.subarray(0, 4)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(' ');

  if (report.length < 4 || report[0] !== LEARN_REPORT) {
    throw new LearnError(`not a learn report: ${shown}`);
  }

  const length = report[report.length - 1] as number;
  const words = (length - 2) / 2;

  if (length < 2 || !Number.isInteger(words) || 2 + 2 * words > report.length - 1) {
    throw new LearnError(`a learn report whose last byte says ${length} bytes, which no report holds: ${shown}`);
  }

  const out: number[] = [];

  for (let i = 0; i < words; i += 1) {
    out.push(((report[2 + 2 * i] as number) << 8) | (report[3 + 2 * i] as number));
  }

  return {
    sequence: (report[1] as number) >> 4,
    missed: (report[1] as number) & 0x0f,
    words: out,
  };

}

/** Whether a report is the stop's answer, `0xF0 0x70`: an acknowledgement naming the start command. */
export function isLearnStopAnswer(report: Uint8Array): boolean {
  return report[0] === ACK && report[1] === START_IRCAP;
}

/**
 * What a learn session heard, as times: the carrier and the flashes and pauses in turn.
 *
 * **Every number is microseconds as the remote counted them**, whole numbers from a timer that runs at a quarter of
 * the instruction clock, which at the 4 MIPS read on the Harmony 700 is one microsecond. A flash is measured from
 * its first edge to its last, so it reads short of the lamp's on time by part of one carrier cycle; nothing here
 * adds that back, since the firmware's own measure is what a comparison on the bench can check.
 */
export interface LearnCapture {
  /** The carrier in hertz, rounded to a whole number. */
  readonly carrierHz: number;
  /** One carrier cycle in microseconds, as measured over the first flash, before rounding. */
  readonly periodUs: number;
  /** How many edges the first flash carried after its first, the count the period was measured over. */
  readonly edges: number;
  /** Flash, pause, flash and so on, starting and ending with a flash. */
  readonly durations: readonly number[];
  /**
   * How long the lamp stayed dark after the last flash before the session was stopped: at least this, since the
   * remote never sends the part of a pause it is still counting.
   */
  readonly quietAfterUs: number;
  /** True when the session was stopped while a flash was under way, whose length was then never sent. */
  readonly cutInAFlash: boolean;
}

/**
 * How far one cycle of the carrier, the time from the first flash's first edge to its second, may stray from the
 * cycle the whole flash gives, as a share of it, before the three opening words are not believed to be the carrier's.
 *
 * @privateRemarks
 * Chosen by this project. The two are one measurement of one carrier at a resolution of a microsecond, so at 38 kHz,
 * a cycle of 26.3, the first reads 26 or 27, under 3% away; a quarter leaves room for a receiver's first edge
 * arriving late and still refuses what a stream opening on a flash's two words gives, a pause long before a flash.
 */
export const CALIBRATION_TOLERANCE = 0.25;

/**
 * The longest carrier cycle a capture is believed for, in microseconds: the firmware ends a flash once no edge has
 * come for 60 microseconds where its threshold byte is unset, so a slower carrier than this breaks into flashes of
 * one cycle each and has no flash to measure a cycle in.
 */
export const LONGEST_PERIOD_US = 60;

/** Half of the piece the remote spells a time past sixteen bits in, `0x8000`, always followed by a zero word. */
const PIECE = 0x8000;

/**
 * The capture a session's learn reports make, in the order they were read. Throws `LearnError`, naming the cause,
 * when they do not make one.
 *
 * **What the words are**, read in the Harmony 650's 0.2 build, `test/write/learn.test.ts`:
 *
 * * **The first three are the carrier's**: from the first flash's first edge to its second, from its first edge to
 *   its last, and how many edges followed the first. The cycle is the span less the first cycle over the edges
 *   less one, the way Logitech's client takes it, and the first flash is the span, the way the firmware measures
 *   every later flash.
 * * **Every later flash gives two words**: as it starts, the time since the start of the flash before it, and as it
 *   ends, its length. So a pause is the first word less the flash before it.
 * * **A time past sixteen bits comes in pieces**: `0x8000` and `0x0000`, twice for every 65536 microseconds, and
 *   then the rest as one word. So the time since the flash before is the sum of the run of words in that place, the
 *   zero words left out, and the flash before is taken off once, which is where Logitech's client goes wrong on a
 *   long pause. While nothing is heard the remote sends these pieces as its timer turns, so a session's tail is
 *   pieces, and they say how long the quiet lasted.
 *
 * **Refused**, each with its reason: a report out of sequence, which means one was lost; a report whose missed
 * nibble is not 0, which means words were; a stream that does not open on the carrier's three words, which on the
 * Harmony 650's 0.2 build means the receiver heard infrared earlier in the same stay on the cable and spent them
 * then; a first flash of a single edge, which measures no carrier; and a pause that comes out negative.
 */
export function captureOfReports(reports: readonly LearnReport[]): LearnCapture {

  if (reports.length === 0) throw new LearnError('the session brought no learn report: nothing was heard');

  reports.forEach((report, at) => {
    if (report.sequence !== at % 16) {
      throw new LearnError(
        `report ${at} carries sequence ${report.sequence} where ${at % 16} was due, so a report is missing`,
      );
    }

    if (report.missed !== 0) {
      throw new LearnError(
        `report ${at} says the remote found no free buffer ${report.missed} times, so words are missing`,
      );
    }
  });

  const words = reports.flatMap((report) => [...report.words]);

  if (words.length < 3) {
    throw new LearnError(`the session brought ${words.length} words, fewer than the carrier's three`);
  }

  const [firstCycle, span, edges] = words as [number, number, number];

  if (edges < 2) {
    throw new LearnError('the first flash carried a single edge, so it measures no carrier');
  }

  const periodUs = (span - firstCycle) / (edges - 1);
  const believable = firstCycle > 0
    && span > firstCycle
    && periodUs > 0
    && periodUs <= LONGEST_PERIOD_US
    && Math.abs(firstCycle - periodUs) <= CALIBRATION_TOLERANCE * periodUs;

  if (!believable) {
    throw new LearnError(
      `the session does not open on the carrier's three words (${firstCycle}, ${span}, ${edges}): the receiver `
        + 'heard infrared earlier in this stay on the cable and spent them then. Take the remote off the cable, '
        + 'put it back, and learn with nothing else in front of its receiver',
    );
  }

  const durations: number[] = [span];
  let lastFlash = span;
  let since = 0;
  let cutInAFlash = false;
  let at = 3;

  while (at < words.length) {
    const word = words[at] as number;
    const next = words[at + 1];

    // A piece of a long time, its zero word after it, is added and skipped. A last word of the stream that is a
    // piece with no zero after it is still a piece: the zero went unsent when the session stopped.
    if (word === PIECE && (next === 0 || next === undefined)) {
      since += PIECE;
      at += 2;
      continue;
    }

    since += word;

    if (next === undefined) {
      // The start of a flash with no length after it: the stop came while the flash was under way.
      cutInAFlash = true;
      at += 1;
      break;
    }

    const pause = since - lastFlash;

    if (pause < 0) {
      throw new LearnError(
        `a flash starts ${since} microseconds after the one before, which lasted ${lastFlash}, so the words are `
          + 'not in the order the remote sends them',
      );
    }

    durations.push(pause, next);
    lastFlash = next;
    since = 0;
    at += 2;
  }

  return {
    carrierHz: Math.round(1e6 / periodUs),
    periodUs,
    edges,
    durations,
    quietAfterUs: cutInAFlash ? 0 : Math.max(0, since - lastFlash),
    cutInAFlash,
  };

}

/**
 * Where a learn session sends its two requests and reads what comes back: a transport, whose two methods these are,
 * or the narrower thing a caller wraps one in. Only these two, since a session owns its channel for its whole length.
 */
export interface LearnChannel {
  write(report: Uint8Array): Promise<void>;
  read(timeoutMs: number): Promise<Uint8Array | undefined>;
}

/** How long a learn session waits, and what it tells its caller as it goes. Every time is in milliseconds. */
export interface LearnOptions {
  /** How long to wait for the first report, which comes when somebody presses a key: 30 seconds. */
  readonly waitMs?: number;
  /**
   * How long to go on listening after the first report before stopping: one second, the pause Logitech's client
   * takes there, which holds a press and the repeats a held key sends in that time.
   */
  readonly listenMs?: number;
  /** How long to wait for the stop's answer, `0xF0 0x70`: three seconds. */
  readonly stopWaitMs?: number;
  /** How long one read of the channel waits: 100. */
  readonly pollMs?: number;
  /** Told every report as it is read, before anything judges it, so a caller can file what came off the wire. */
  readonly onReport?: (report: Uint8Array) => void;
  /** Told each step of the session as it happens. */
  readonly onStep?: (step: LearnStep) => void;
  /** The clock, for a test. */
  readonly now?: () => number;
}

/** A step of a learn session, as `LearnOptions.onStep` hears it. */
export type LearnStep =
  | 'started'
  | 'heard'
  | 'stopping'
  | 'stopped'
  | 'stop unanswered';

/**
 * What a learn session ended with: every report read, as read, the learn reports among them decoded, and how it
 * ended.
 *
 * * `heard`: at least one learn report came and the stop was answered. Whether the reports make a capture is
 *   `captureOfReports`'s question.
 * * `nothing heard`: no report came within `waitMs`; the session was stopped and the stop answered.
 * * `stop unanswered`: the stop got no answer within `stopWaitMs`. By the reading the session had already ended
 *   some other way, and the remote dropped the stop as it drops any command it does not know in its idle state,
 *   so nothing more is sent.
 */
export interface LearnSession {
  readonly ending: 'heard' | 'nothing heard' | 'stop unanswered';
  readonly raw: readonly Uint8Array[];
  readonly reports: readonly LearnReport[];
  /** A report that was neither a learn report nor the stop's answer, in the order they came: none on a clean session. */
  readonly other: readonly Uint8Array[];
}

/**
 * One learn session over `channel`: the start, the reports until a press has been heard and a moment after, the
 * stop, and the reports until its answer. Resolves with what came back, or rejects with the error that stopped it
 * after the stop has been sent, so a session this opened is always closed by the one way out the reading found.
 *
 * **The start is the only request that can fail with nothing to close**: if sending it throws, the remote never
 * entered the session and the error is passed on as it came, a refusal of the transport among them.
 */
export async function runLearnSession(
  channel: LearnChannel,
  options: LearnOptions = {},
): Promise<LearnSession> {

  const {
    waitMs = 30_000,
    listenMs = 1_000,
    stopWaitMs = 3_000,
    pollMs = 100,
    now = Date.now,
  } = options;

  const raw: Uint8Array[] = [];
  const reports: LearnReport[] = [];
  const other: Uint8Array[] = [];
  let stopAnswered = false;

  // Reads one report, files it, and sorts it. True when it was a learn report.
  const take = async (): Promise<boolean> => {
    const report = await channel.read(pollMs);

    if (report === undefined) return false;

    const copy = Uint8Array.from(report);
    raw.push(copy);
    options.onReport?.(copy);

    if (copy[0] === LEARN_REPORT) {
      reports.push(decodeLearnReport(copy));
      return true;
    }

    if (isLearnStopAnswer(copy)) {
      stopAnswered = true;
    } else {
      other.push(copy);
    }

    return false;
  };

  await channel.write(startCaptureRequest());
  options.onStep?.('started');

  let failure: unknown;

  try {
    const opened = now();

    while (reports.length === 0 && now() - opened < waitMs) await take();

    if (reports.length > 0) {
      options.onStep?.('heard');

      const heard = now();

      while (now() - heard < listenMs) await take();
    }
  } catch (error: unknown) {
    // Kept and thrown after the stop, so that a report that would not decode, or a read that failed, still leaves
    // the remote out of the session.
    failure = error;
  }

  options.onStep?.('stopping');
  await channel.write(stopCaptureRequest());

  const stopped = now();

  while (!stopAnswered && now() - stopped < stopWaitMs) {
    try {
      await take();
    } catch (error: unknown) {
      failure ??= error;
    }
  }

  options.onStep?.(stopAnswered ? 'stopped' : 'stop unanswered');

  if (failure !== undefined) throw failure;

  let ending: LearnSession['ending'] = 'heard';

  if (!stopAnswered) {
    ending = 'stop unanswered';
  } else if (reports.length === 0) {
    ending = 'nothing heard';
  }

  return {
    ending,
    raw,
    reports,
    other,
  };

}
