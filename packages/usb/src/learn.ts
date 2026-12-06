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
 * 1. `0x70` opens it. The remote answers nothing; it hands over to a loop of the session's own, which arms the receiver
 *    after a wait, and from then on it sends reports of its own accord, `0x90`, each as soon as a report buffer holds
 *    anything, so the host keeps reading and asks for nothing.
 * 2. `0x80` closes it. The remote answers `0xF0 0x70` once and goes back to idle.
 *
 * **Around it, the restart command's start learn and stop learn**, as Logitech's client sends them, decision 61:
 * `A3 0A 07 00` before `0x70`, which brings up the "Ready to learn" screen and is answered `0xF0 0xA0`, and
 * `A3 0A 08 00` after the stop's answer has been read, which shows "Command Received" and returns the remote to "USB
 * Connected" three seconds later, answered the same way. They change the screen and touch nothing of the session, as
 * far as read. **Stop learn waits for the stop's answer**: the session's own loop never runs the configuration, so a
 * stop learn that reached the remote inside it would never be answered and would hold the remote there.
 *
 * **Any other command inside the session ends it with no answer and is not carried out**, a read included. So the
 * session owns its channel from the first report to the last: nothing here interleaves a read, and a caller must
 * not either. The one way this code leaves a session it opened is the stop, `0x80`, sent whatever happened,
 * since the stop is the only end the reading found that is answered and changes nothing else, **but for a channel
 * that fails**: then nothing more is sent, and the session ends recording where and when, `LearnDisconnect`.
 *
 * **Decoding happens here and nowhere else.** A report is read by `decodeLearnReport`, the words become a capture
 * in `captureOfReports`, and no other module of this repository reads a learn report. Logitech's client reads the
 * same words with two small differences, which the reference states; this follows the firmware.
 *
 * **Nothing here is permission to send.** The four requests are built in `writes.ts`, which no entry re-exports, and
 * the session sends them through whatever channel it is handed. The transport `openHarmony` returns refuses each,
 * since none is a read, unless `HarmonyRemote.learnCode` authorised it after `assertLearnAllowed` passed, which
 * takes both switches, the recorded unit, a build the session was read in and the report byte for byte. Against a fake transport the module
 * runs with no rail, which is how the reader and the session are tested.
 */
import { ACK, START_IRCAP, WRITE_MISC } from './protocol.ts';
import {
  startCaptureRequest,
  startLearnEntryRequest,
  stopCaptureRequest,
  stopLearnEntryRequest,
} from './writes.ts';

/** The code of a learn report, high nibble `0x9`, with a length nibble of zero. */
export const LEARN_REPORT = 0x90;

/** A learn report that cannot be read, or a stream of them that does not make a capture, with the reason. */
export class LearnError extends Error {}

/**
 * One learn report, decoded: its place in the session, how often the remote had found no free buffer by the time it
 * opened this one, and its words, each a number of microseconds.
 */
export interface LearnReport {
  /**
   * The high nibble of the second byte: one more for each report after the first, modulo 16. The first carries 0 on
   * the command protocol and a number the read's reply gives on the file protocol, `firstFileLearnSequence`.
   */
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

/** Whether a report is the restart command's answer, `0xF0 0xA0`, which start learn and stop learn both get. */
function isLearnEntryAnswer(report: Uint8Array): boolean {
  return report[0] === ACK && report[1] === WRITE_MISC;
}

/**
 * What a learn session heard, as times: the carrier and the flashes and pauses in turn.
 *
 * **Every number is microseconds as the remote counted them**, whole numbers from a timer that runs at a quarter of
 * the instruction clock, which at the 4 MIPS read on the Harmony 700 is one microsecond. A flash is measured from
 * its first edge to its last, so it reads short of the lamp's on time by part of one carrier cycle; nothing here
 * adds that back, since the firmware's own measure is what a comparison against another remote can check.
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
 * How far past one cycle of the carrier the first opening word may run, as a share of the cycle the whole flash gives,
 * before the three opening words are not believed to be the carrier's.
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

/** What `captureOfReports` is told beside the reports. */
export interface CaptureOptions {
  /**
   * The sequence the first report is held to. **When not given, the first report's own**, as Logitech's client takes
   * it, and every later one must follow on from it; a learn takes it so. Given, the first report must carry it too: 0
   * on the command protocol, where the session's start clears the counter, and on the file protocol the number
   * `firstFileLearnSequence` takes from the read's reply, since there the counter runs on from the protocol's own. A
   * session states that number, `LearnSession.firstSequence`, for a caller that holds the remote to it.
   */
  readonly firstSequence?: number | undefined;
}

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
 * nibble is not 0, which means words were; a first report that does not hold the carrier's three words, or a stream
 * that does not open on them, which means the receiver caught the code after its start or heard something else
 * first; a first flash of fewer than three edges after its first; and a pause that comes out negative.
 *
 * **Where Logitech's client draws the same lines**, read in its teach parser, MyHarmony decompiled, search terms
 * `ProcessCalibration` and `DS6002`: it takes the first report's sequence as given and refuses a later one that does
 * not follow, or any report whose missed nibble is not 0; it reads the first report's first three words as the carrier
 * and refuses a first report that leaves it without them; and it refuses a third word under 3 and a span no longer
 * than the first word. So a lost first report, which the client cannot see by its sequence, is refused here by the
 * carrier's words, as it is there. What this reader refuses beyond the client's, a first word longer than a cycle, a
 * cycle slower than `LONGEST_PERIOD_US` and a pause that comes out negative, the client leaves to Logitech's service
 * or passes over.
 */
export function captureOfReports(
  reports: readonly LearnReport[],
  options: CaptureOptions = {},
): LearnCapture {

  if (reports.length === 0) throw new LearnError('the session brought no learn report: nothing was heard');

  // The first report's own sequence unless the caller holds it to one, as the client takes it.
  const first = options.firstSequence ?? (reports[0] as LearnReport).sequence;

  reports.forEach((report, at) => {
    const due = (first + at) % 16;

    if (report.sequence !== due) {
      throw new LearnError(
        `report ${at} carries sequence ${report.sequence} where ${due} was due, so a report is missing`,
      );
    }

    if (report.missed !== 0) {
      throw new LearnError(
        `report ${at} says the remote found no free buffer ${report.missed} times, so words are missing`,
      );
    }
  });

  // The carrier's three words are the first report's, as the client reads them; a first report without them is not
  // the start of a capture.
  const opening = (reports[0] as LearnReport).words.length;

  if (opening < 3) {
    throw new LearnError(`the first learn report brought ${opening} words, fewer than the carrier's three`);
  }

  const words = reports.flatMap((report) => [...report.words]);
  const [firstCycle, span, edges] = words as [number, number, number];

  // Three edges after the first at least, as the client asks of the third word: a cycle measured over a single gap
  // after the first cycle is not believed, and the firmware's spelling of a single edge, its threshold twice and 1, is
  // refused with it.
  if (edges < 3) {
    throw new LearnError(`the first flash counted ${edges} edges after its first, fewer than the three a carrier `
      + 'is measured over');
  }

  // The first word is believed when it is no longer than about one cycle of the carrier the flash's span over its
  // edges gives. Measured on the bench Harmony 650, build 0.2, in five learns of an LG code at 38 kHz: it read 9, 13
  // or 14 where that cycle is 26.2, so it is not one cycle and not a steady share of one, and which edges the firmware
  // times for it is not read further. The cycle is taken from the span, which a first word that short moves by under
  // one percent. What the check still refuses is a stream that opens on a flash's two words instead, whose first word
  // is a time between flashes and far longer than any cycle.
  const periodUs = (span - firstCycle) / (edges - 1);
  const believable = firstCycle > 0
    && span > firstCycle
    && periodUs > 0
    && periodUs <= LONGEST_PERIOD_US
    && firstCycle <= (1 + CALIBRATION_TOLERANCE) * periodUs;

  if (!believable) {
    throw new LearnError(
      `the session does not open on the carrier's three words (${firstCycle}, ${span}, ${edges}): the receiver `
        + 'caught the code after its start, or heard something else first. Learn again, holding the sending remote '
        + 'close and pressing once, with nothing else in front of the receiver',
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
 * or the narrower thing a caller wraps one in. Only these, since a session owns its channel for its whole length.
 *
 * **A refusal and a failure are told apart by where they are thrown.** `check` judges a report before it is written,
 * and what it throws is a refusal: the report never reached the channel, so at the start the remote never entered a
 * session and the error is passed on as it came. What `write` or `read` throws is the channel failing under a session,
 * which the session records as its ending, `LearnDisconnect`, and does not pass on.
 */
export interface LearnChannel {
  /** Judges a report before it is written; throws to refuse it. A fake transport has none. */
  check?(report: Uint8Array): void;
  write(report: Uint8Array): Promise<void>;
  read(timeoutMs: number): Promise<Uint8Array | undefined>;
}

/**
 * A request sent around a session, before its start or after its stop, and how its answer is told from anything else
 * read meanwhile.
 */
export interface LearnBracketStep {
  request(): Uint8Array;
  /** True for the report that answers the request as it should be answered. */
  answers(report: Uint8Array): boolean;
  /**
   * How long the answer is waited for, in milliseconds: `LearnOptions.learnEntryWaitMs` unless given. A dialect that
   * follows a client's waits step by step states them here, the Harmony Touch's 40 seconds for the open and 30 for the
   * close.
   */
  readonly waitMs?: number;
}

/**
 * What a session is sent and how what comes back is told apart, which is all that differs between the protocols a
 * Harmony learns over. **The session in between is one**: the remote sends `0x90` learn reports of its own accord
 * until it is stopped, and answers the stop `0xF0 0x70`, on the command protocol and on the file protocol alike,
 * `reference/usb-protocol/file-protocol.md`, "Learning a code". So `runLearnSession` holds every rule about waiting,
 * stopping and a channel that fails once, and a dialect says only which bytes carry each step.
 *
 * * `enter`, sent first, and the session goes no further unless the first report read answers it. On the command
 *   protocol it is start learn, which brings up the "Ready to learn" screen; on the file protocol the open of the
 *   capture file, whose answer names the handle every later request carries. The session's steps call it start learn
 *   on either.
 * * `start` opens the session and `stop` asks for its end.
 * * `leave`, sent once the stop has been answered or has gone unanswered: stop learn, or the close of the handle.
 * * `aside` takes a report that is neither a learn report nor the stop's answer and says whether it is one of the
 *   dialect's own, so that it is not kept with the reports nobody expected, `LearnSession.other`.
 * * `firstSequence` is the sequence the session's first learn report is due to carry, once the dialect knows it.
 * * `refusesStart` says whether a report read after the start refuses it: asked of every report while a press is
 *   waited for, before anything else is made of it. **A refused start ends the session with nothing more sent**,
 *   `LearnSession.abandoned`, neither the stop nor stop learn: Logitech's client checks the first packet of the file
 *   protocol's read as the read's reply, and a failed check ends its learn there, where a command that only times out
 *   is followed by the rest of its template as a person's cancel is.
 * * `readsReports` is how many learn reports must have come before the listening that leads to the stop begins: 1
 *   unless given. Logitech's client reads two packets after `0x70` and eleven after the file protocol's read, its
 *   reply and ten reports, before it pauses and sends its stop, so the command protocol's dialect says 2 and the file
 *   protocol's 10, and the stop never comes while the reports the client waits for are still on their way.
 * * `cancelEndsStopWait` says that a stop the caller asks for while the stop's answer is awaited ends that wait at
 *   once, stop learn following, as Logitech's client moves to the close when a person cancels during its device
 *   control. The file protocol's dialects say so; the command protocol's does not, since there stop learn reaching the
 *   remote inside a session would end the session unanswered and leave the learn screen up, by the firmware reading.
 */
export interface LearnDialect {
  readonly enter?: LearnBracketStep;
  start(): Uint8Array;
  stop(): Uint8Array;
  readonly leave?: LearnBracketStep;
  aside?(report: Uint8Array): boolean;
  firstSequence?(): number | undefined;
  refusesStart?(report: Uint8Array): boolean;
  readonly readsReports?: number;
  readonly cancelEndsStopWait?: boolean;
}

/**
 * The command protocol's session, the Harmony One's and the Harmony 600, 650, 665 and 700's: `0x70` and `0x80`, and
 * around them, unless `learnEntries` is false, the restart command's start learn and stop learn, each answered
 * `0xF0 0xA0`. Its first report carries sequence 0, since the session's start clears the counter.
 *
 * **Two reports before the stop**, as Logitech's client reads two packets after `0x70`, takes the carrier from them and
 * pauses a second before its `0x80`, `reference/usb-protocol/commands.md`, "A learn session as MyHarmony drives it".
 * Every session the bench filed brought sixteen or more.
 */
export function commandLearnDialect(learnEntries = true): LearnDialect {

  const entry = (request: () => Uint8Array): LearnBracketStep => ({ request, answers: isLearnEntryAnswer });

  return {
    ...(learnEntries ? { enter: entry(startLearnEntryRequest), leave: entry(stopLearnEntryRequest) } : {}),
    start: startCaptureRequest,
    stop: stopCaptureRequest,
    firstSequence: () => 0,
    readsReports: COMMAND_READ_REPORTS,
  };

}

/** The packets Logitech's client reads after `0x70` before its pause and its stop. */
const COMMAND_READ_REPORTS = 2;

/**
 * How long a learn session waits, and what it tells its caller as it goes. Every time is in milliseconds.
 *
 * **The waits are Logitech's client's** for the command protocol, its learn template for the Harmony One and for the
 * Harmony 600, 650, 665 and 700: `0x70` is waited for 10,000,000 milliseconds, and every other request, which states
 * no wait of its own there, for its runner's 20 seconds. The file protocol's are `FILE_LEARN_WAITS` and its steps' own.
 */
export interface LearnOptions {
  /**
   * How long to wait for the reports the dialect waits for, `LearnDialect.readsReports`, which come when somebody
   * presses a key: 10,000,000, about two hours and three quarters, so in practice until the person presses or the
   * caller stops the session.
   */
  readonly waitMs?: number;
  /**
   * How long to go on listening after those reports before stopping: one second, the pause Logitech's client takes
   * there, which holds a press and the repeats a held key sends in that time.
   */
  readonly listenMs?: number;
  /** How long to wait for the stop's answer, `0xF0 0x70`: 20 seconds. */
  readonly stopWaitMs?: number;
  /**
   * Whether the session is sent between the restart command's start learn and stop learn, as Logitech's client sends
   * it: true unless false is given. Without them the remote's screen stays where it was and the session is the same.
   */
  readonly learnEntries?: boolean;
  /**
   * What the session is sent and how its answers are told, `commandLearnDialect(learnEntries)` unless given; the file
   * protocol's is `fileLearnDialect`. Given, it decides the bracket and `learnEntries` is not read.
   */
  readonly dialect?: LearnDialect;
  /** How long to wait for the answer to start learn and to stop learn, `0xF0 0xA0`: 20 seconds. */
  readonly learnEntryWaitMs?: number;
  /** How long one read of the channel waits: 100. */
  readonly pollMs?: number;
  /**
   * Told every report as it is read, before anything judges it, with the milliseconds since the session started, so
   * a caller can file what came off the wire and when.
   */
  readonly onReport?: (report: Uint8Array, atMs: number) => void;
  /** Told each step of the session as it happens. */
  readonly onStep?: (step: LearnStep) => void;
  /**
   * Ends the waiting early: once aborted, the session stops listening and sends its own stop, as it does when the
   * wait runs out. Nothing else is sent; a stop asked for is the same stop. Aborted while the stop's answer is
   * awaited, it ends that wait too where the dialect says so, `LearnDialect.cancelEndsStopWait`.
   */
  readonly signal?: AbortSignal;
  /** The clock, for a test. */
  readonly now?: () => number;
}

/**
 * A step of a learn session, as `LearnOptions.onStep` hears it, in the order they come: start learn sent and its
 * answer, the session's own steps, then stop learn sent and how it ended. A session without the learn entries leaves
 * their steps out.
 */
export type LearnStep =
  | 'start learn'
  | 'start learn answered'
  | 'start learn unanswered'
  | 'started'
  | 'heard'
  | 'stopping'
  | 'stopped'
  | 'stop unanswered'
  | 'stop learn'
  | 'stop learn answered'
  | 'stop learn unanswered'
  | 'stop learn refused'
  | 'disconnected';

/**
 * Where a session stood when its channel failed: start learn being sent or its answer read, the start being sent, the
 * wait for a first report, the listening after one, the stop being sent or its answer read, or stop learn being sent
 * or its answer read.
 */
export type LearnPhase =
  | 'start learn'
  | 'start'
  | 'waiting'
  | 'listening'
  | 'stopping'
  | 'stop learn';

/**
 * A session that ended because its channel failed: a write or a read that threw, which where it was seen was the remote
 * gone from the bus. **The session cannot tell why**, so the error's own words are kept, with when it came and what
 * had passed just before, so a later run can put a press, a report and the failure in order.
 */
export interface LearnDisconnect {
  readonly during: LearnPhase;
  /** Whether it was a write or a read that threw. */
  readonly operation: 'write' | 'read';
  /** Milliseconds from the start of the session, the moment before the start was written, to the failure. */
  readonly atMs: number;
  /** Milliseconds from the last report read to the failure; absent when no report was read. */
  readonly sinceLastReportMs?: number;
  /** The last report written whole; absent when the start itself failed. */
  readonly lastSent?: Uint8Array;
  /** The last report read; absent when none was. */
  readonly lastRead?: Uint8Array;
  /** What the channel threw, in its own words. */
  readonly message: string;
}

/**
 * What a learn session ended with: every report read, as read and when, the learn reports among them decoded, and
 * how it ended.
 *
 * * `heard`: at least one learn report came and the stop was answered. Whether the reports make a capture is
 *   `captureOfReports`'s question.
 * * `nothing heard`: no report came within `waitMs`, or before the caller stopped the session; it was stopped and the
 *   stop answered.
 * * `stop unanswered`: the stop got no answer within `stopWaitMs`. By the reading the session had already ended
 *   some other way, and the remote dropped the stop as it drops any command it does not know in its idle state,
 *   so nothing more is sent.
 * * `disconnected`: the channel failed, `disconnect` says where and when. **Nothing is sent after it**, not even the
 *   stop, and nothing is retried: a channel that threw once is not trusted to carry a command it would act on.
 * * `start unanswered`: start learn got no answer, or another answer than `0xF0 0xA0`, within `learnEntryWaitMs`. The
 *   session was not opened and nothing more was sent, since a remote that did not answer the restart command may still
 *   hold it, and a command sent then would only clear it unanswered.
 *
 * Whatever the ending, a session that sent start learn and whose channel did not fail sends stop learn last, so the
 * remote leaves the "Ready to learn" screen; `stopLearn` says how that went.
 */
export interface LearnSession {
  readonly ending:
    | 'heard'
    | 'nothing heard'
    | 'stop unanswered'
    | 'start unanswered'
    | 'disconnected';
  readonly raw: readonly Uint8Array[];
  /** When each of `raw` was read, in milliseconds since the session started, in the same order. */
  readonly rawAtMs: readonly number[];
  readonly reports: readonly LearnReport[];
  /** A report that was neither a learn report nor the stop's answer, in the order they came: none on a clean session. */
  readonly other: readonly Uint8Array[];
  /** True when the caller's signal ended the waiting before the session would have. */
  readonly stoppedEarly: boolean;
  /** Present exactly when the ending is `disconnected`. */
  readonly disconnect?: LearnDisconnect;
  /**
   * How stop learn went, when it was sent or judged: answered `0xF0 0xA0`; unanswered within `learnEntryWaitMs`;
   * or refused by the channel's check, `stopLearnRefusal` saying why, and never written. Anything but `answered`
   * means the remote may still show "Ready to learn", which a replug ends; the session's reports are as good either
   * way. Absent when stop learn was not sent: no learn entries, start learn unanswered, or a channel that failed.
   */
  readonly stopLearn?: 'answered' | 'unanswered' | 'refused';
  /** What the check said when it refused stop learn, in its own words. */
  readonly stopLearnRefusal?: string;
  /**
   * The sequence the first learn report was due to carry, as the dialect knew it: 0 on the command protocol, and on the
   * file protocol the number the read's reply gives; absent when the dialect never learned it. `captureOfReports` is
   * told it.
   */
  readonly firstSequence?: number;
  /**
   * `start` when a report refused the start, `LearnDialect.refusesStart`, and the session ended there with nothing
   * more sent, neither the stop nor stop learn, as Logitech's client ends its learn on a failed check. Absent when the
   * session ended as any other does. The remote is then left where that client leaves it, and nothing here says more.
   */
  readonly abandoned?: 'start';
}

/**
 * One learn session over `channel`: start learn and its answer, the start, the reports until a press has been heard
 * and a moment after, the stop, the reports until its answer, and stop learn and its answer. Resolves with what came
 * back, or rejects with the error that stopped it after the stop and stop learn have been sent, so a session this
 * opened is always closed by the one way out the reading found and the remote is sent back from "Ready to learn".
 *
 * **The first request is the only one that can be refused with nothing to close**: if `check` refuses it, the remote
 * was sent nothing and the refusal is passed on as it came. That is start learn, or `0x70` when `learnEntries` is
 * false. A refusal of stop learn comes after a session that ran, so it is recorded, `stopLearn`, and not thrown.
 *
 * **Start learn unanswered ends it there**, `start unanswered`: the remote answers the restart command only once its
 * configuration has run the entry, so no answer means it may still hold the command, and a `0x70` sent then would only
 * clear it unanswered. Nothing more is sent.
 *
 * **On the file protocol the same rules hold for other bytes**, `fileLearnDialect`: start learn is the open of the
 * capture file, the start is a read of its handle, the stop is the device control that asks for the end of the file
 * and stop learn is the close. An open refused or unanswered ends the session as start learn unanswered does, with
 * nothing open to close.
 *
 * **A start the dialect refuses ends the session with nothing more sent**, `LearnSession.abandoned`, as Logitech's
 * client ends its learn on a failed check. **A wait that runs out does not**: a wait for a press, or for the stop's
 * answer, is followed by the stop and stop learn, as that client's runner goes on with the rest of its template after
 * a command that timed out, the way it does after a person's cancel.
 *
 * **A channel that fails is an ending and not an error.** Wherever the session writes or reads, what the channel
 * throws is caught once and the session resolves with the ending `disconnected` and `LearnDisconnect`; nothing more is
 * sent, the stop and stop learn included, and nothing is retried. Measured on the bench Harmony 650: a session's stop
 * met a remote that was no longer on the bus, and the error thrown out of the session left nothing filed.
 *
 * **Between two reads the session gives its host a turn.** A transport over node-hid reads by blocking the thread
 * for up to `pollMs`, so a session that only awaited its reads would hold a server's whole event loop for its length,
 * and a page asking to stop would not be heard until it was over. A timer of no length between polls lets the host
 * answer in between; it sends nothing and changes no order. **The turn loses no report**, as far as read: on macOS
 * node-hid's library, hidapi, takes every report off the device on a thread of its own and keeps them in a list until
 * they are read, dropping the oldest only past thirty or so, so the host's thread would have to be away for about
 * thirty reports, some thirty milliseconds of a fast code, before one went. How Windows and Linux buffer them is not
 * read. One learn on the bench Harmony 650 lost six reports in a row inside a gap of nineteen milliseconds between two
 * reads, and the reads after the gap came at the code's own pace rather than as a backlog, so those six never reached
 * hidapi's list, as far as the times show; where they went is not settled.
 */
export async function runLearnSession(
  channel: LearnChannel,
  options: LearnOptions = {},
): Promise<LearnSession> {

  const {
    waitMs = 10_000_000,
    listenMs = 1_000,
    stopWaitMs = 20_000,
    learnEntries = true,
    learnEntryWaitMs = 20_000,
    pollMs = 100,
    now = Date.now,
    signal,
  } = options;

  // The bracket and the requests, the command protocol's unless the caller gave another protocol's.
  const dialect = options.dialect ?? commandLearnDialect(learnEntries);

  const raw: Uint8Array[] = [];
  const rawAtMs: number[] = [];
  const reports: LearnReport[] = [];
  const other: Uint8Array[] = [];
  let stopAnswered = false;
  let stoppedEarly = false;

  // What the disconnect record needs: where the session stood, what last went out and came in, and when.
  let phase: LearnPhase = dialect.enter === undefined ? 'start' : 'start learn';
  let lastSent: Uint8Array | undefined;
  let lastRead: Uint8Array | undefined;
  let lastReadAt: number | undefined;
  let disconnect: LearnDisconnect | undefined;
  let stopLearn: LearnSession['stopLearn'];
  let stopLearnRefusal: string | undefined;
  // Whether a report refused the start, and so the session ended there.
  let abandoned: LearnSession['abandoned'];
  let startRefused = false;

  const started = now();
  const since = (): number => now() - started;

  // The channel failed: kept once, with the moment and what passed just before, and the session ends there.
  const lose = (operation: LearnDisconnect['operation'], error: unknown): void => {
    const atMs = since();

    disconnect = {
      during: phase,
      operation,
      atMs,
      ...(lastReadAt === undefined ? {} : { sinceLastReportMs: atMs - lastReadAt }),
      ...(lastSent === undefined ? {} : { lastSent }),
      ...(lastRead === undefined ? {} : { lastRead }),
      message: error instanceof Error ? error.message : String(error),
    };

    options.onStep?.('disconnected');
  };

  // Judges and writes one report. False when the channel failed; a refusal by `check` is thrown as it came.
  const send = async (report: Uint8Array): Promise<boolean> => {
    channel.check?.(report);

    try {
      await channel.write(report);
    } catch (error: unknown) {
      lose('write', error);
      return false;
    }

    lastSent = Uint8Array.from(report);

    return true;
  };

  // Reads one report and files it with its moment. Undefined when nothing came or the channel failed, which is
  // recorded.
  const readOne = async (): Promise<Uint8Array | undefined> => {
    let report: Uint8Array | undefined;

    try {
      report = await channel.read(pollMs);
    } catch (error: unknown) {
      lose('read', error);
      return undefined;
    }

    // The host's turn, see above.
    await new Promise<void>((resolve) => setTimeout(resolve, 0));

    if (report === undefined) return undefined;

    const copy = Uint8Array.from(report);
    const atMs = since();
    raw.push(copy);
    rawAtMs.push(atMs);
    lastRead = copy;
    lastReadAt = atMs;
    options.onReport?.(copy, atMs);

    return copy;
  };

  // Reads one report of the session and sorts it. True when it was a learn report. A report that will not decode
  // throws, and the caller keeps that error for after the stop.
  const take = async (): Promise<boolean> => {
    const copy = await readOne();

    if (copy === undefined) return false;

    // A report that refuses the start, by the dialect, while a press is waited for: kept as unexpected, and the session
    // goes no further. Once the stop is sent nothing refuses the start, as a client that sent its stop reads on.
    if (phase === 'waiting' && dialect.refusesStart?.(copy) === true) {
      startRefused = true;
      other.push(copy);
      return false;
    }

    if (copy[0] === LEARN_REPORT) {
      reports.push(decodeLearnReport(copy));
      return true;
    }

    if (isLearnStopAnswer(copy)) {
      stopAnswered = true;
    } else if (dialect.aside?.(copy) !== true) {
      other.push(copy);
    }

    return false;
  };

  // Waits for the answer to a request around the session: `0xF0 0xA0` to the restart command, the open's or the close's
  // reply on the file protocol. With `first`, the first report to come decides, as Logitech's client checks start
  // learn and the open; without it, every report until that answer is read, as it reads after stop learn. Anything
  // else read on the way is kept in `other`, since it is no part of the session's capture.
  const answered = async (step: LearnBracketStep, first: boolean): Promise<boolean> => {
    const sent = now();
    const waitFor = step.waitMs ?? learnEntryWaitMs;

    while (disconnect === undefined && now() - sent < waitFor) {
      const copy = await readOne();

      if (copy === undefined) continue;

      if (step.answers(copy)) return true;

      other.push(copy);

      if (first) return false;
    }

    return false;
  };

  // Whether the caller asked to stop; noted once, so the record says the wait was cut short.
  const stopAsked = (): boolean => {
    if (signal?.aborted !== true) return false;

    stoppedEarly = true;

    return true;
  };

  // The first report's sequence, once the dialect knows it; asked when the session ends, since on the file protocol it
  // comes with the read's reply, after the start.
  const firstSequenceOf = (): { firstSequence?: number } => {
    const first = dialect.firstSequence?.();

    return first === undefined ? {} : { firstSequence: first };
  };

  const ended = (ending: LearnSession['ending']): LearnSession => ({
    ending,
    raw,
    rawAtMs,
    reports,
    other,
    stoppedEarly,
    ...(disconnect === undefined ? {} : { disconnect }),
    ...(stopLearn === undefined ? {} : { stopLearn }),
    ...(stopLearnRefusal === undefined ? {} : { stopLearnRefusal }),
    ...firstSequenceOf(),
    ...(abandoned === undefined ? {} : { abandoned }),
  });

  // Start learn, the "Ready to learn" screen, before anything of the session. Its refusal is thrown as it came, the
  // remote having been sent nothing.
  if (dialect.enter !== undefined) {
    if (!(await send(dialect.enter.request()))) return ended('disconnected');

    options.onStep?.('start learn');

    const ready = await answered(dialect.enter, true);

    if (disconnect !== undefined) return ended('disconnected');

    if (!ready) {
      options.onStep?.('start learn unanswered');
      return ended('start unanswered');
    }

    options.onStep?.('start learn answered');
    phase = 'start';
  }

  // Stop learn, after the stop's answer has been read or the stop went unanswered, never while a session may still be
  // open: the session's loop never runs the configuration, so it would never answer, and would not leave. A refusal
  // here is recorded rather than thrown, since the session it follows has run and its reports stand.
  const endLearn = async (): Promise<void> => {
    const leave = dialect.leave;

    if (leave === undefined) return;

    phase = 'stop learn';

    const request = leave.request();

    try {
      channel.check?.(request);
    } catch (error: unknown) {
      stopLearn = 'refused';
      stopLearnRefusal = error instanceof Error ? error.message : String(error);
      options.onStep?.('stop learn refused');
      return;
    }

    if (!(await send(request))) return;

    options.onStep?.('stop learn');

    const back = await answered(leave, false);

    if (disconnect !== undefined) return;

    stopLearn = back ? 'answered' : 'unanswered';
    options.onStep?.(back ? 'stop learn answered' : 'stop learn unanswered');
  };

  // Past start learn, a refusal of `0x70` by the check cannot happen on the same facts, but if it did the remote would
  // be left on "Ready to learn": stop learn goes first, and the refusal is passed on after it.
  try {
    if (!(await send(dialect.start()))) return ended('disconnected');
  } catch (error: unknown) {
    await endLearn();

    throw error;
  }

  options.onStep?.('started');
  phase = 'waiting';

  let failure: unknown;

  try {
    const opened = now();

    // The press waited for: the first report, or as many as the dialect's client reads before it moves on.
    const awaited = dialect.readsReports ?? 1;

    while (
      disconnect === undefined
      && !startRefused
      && reports.length < awaited
      && !stopAsked()
      && now() - opened < waitMs
    ) {
      await take();
    }

    if (disconnect === undefined && !startRefused && reports.length >= awaited) {
      options.onStep?.('heard');
      phase = 'listening';

      const heard = now();

      while (disconnect === undefined && !stopAsked() && now() - heard < listenMs) await take();
    }
  } catch (error: unknown) {
    // Kept and thrown after the stop, so that a report that would not decode still leaves the remote out of the
    // session.
    failure = error;
  }

  if (disconnect !== undefined) return ended('disconnected');

  // A refused start sends nothing more, as Logitech's client's runner stops at a failed check: the stop is not sent and
  // stop learn is not either. A wait for a press that ran out is not a refusal, since that runner goes on with the rest
  // of its template after a command that timed out, so it takes the ordinary way below, the stop and stop learn.
  if (startRefused) {
    abandoned = 'start';
    return ended('start unanswered');
  }

  phase = 'stopping';
  options.onStep?.('stopping');

  // A cancel that came before the stop is sent is what sent it, and the stop's answer is still waited for, as the
  // client runs its stop as usual after a cancel of the read. Only a cancel that comes once the stop has gone out cuts
  // the wait for its answer short, where the dialect's client cancels its active command and moves on to its close;
  // stop learn and the close still follow.
  const cancelledBeforeStop = signal?.aborted === true;

  if (!(await send(dialect.stop()))) return ended('disconnected');

  const stopped = now();

  while (disconnect === undefined && !stopAnswered && now() - stopped < stopWaitMs) {
    if (dialect.cancelEndsStopWait === true && !cancelledBeforeStop && stopAsked()) break;

    try {
      await take();
    } catch (error: unknown) {
      failure ??= error;
    }
  }

  // A channel that failed while the stop's answer was awaited ends the session as any other failure does; a report
  // that would not decode is still in `raw`, as read, for whoever reads the record.
  if (disconnect !== undefined) return ended('disconnected');

  options.onStep?.(stopAnswered ? 'stopped' : 'stop unanswered');

  // An unanswered stop means, by the reading, that the session had already ended some other way and the remote is
  // idle, so stop learn is safe to send then too; inside a session it would only end it unanswered.
  await endLearn();

  if (disconnect !== undefined) return ended('disconnected');

  if (failure !== undefined) throw failure;

  let ending: LearnSession['ending'] = 'heard';

  if (!stopAnswered) {
    ending = 'stop unanswered';
  } else if (reports.length === 0) {
    ending = 'nothing heard';
  }

  return ended(ending);

}
