/**
 * **A code learned off a device's original remote, as the code a device's command holds**: what a remote's receiver
 * heard, the carrier and the flashes and pauses in turn, turned into `RecipeLearnedCode`, the form a document keeps a
 * code held as pulses in and every family that builds one reads, R55.
 *
 * **What a capture is.** An infrared command is a lamp blinking in a precise rhythm. A remote that learns listens to
 * the original remote's lamp through its own receiver and reports how fast the lamp flickered, the carrier, and how
 * long it was lit and dark in turn, from the first flash to the last. `@freeharmony-sdk/usb`'s `captureOfReports` makes
 * one out of a learn session's reports, `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code";
 * nothing here needs that package, and a capture from any other learner in the same shape is taken the same way.
 *
 * **Kept as captured, never interpreted.** The code is the capture word for word: every flash and pause as the
 * receiver measured it, in the order heard, nothing joined and nothing rounded to a protocol's nominal timing. So a
 * press on the Harmony sends what the original remote sent while the learn listened, and a capture of a key held down
 * sends its repeats too. Recognising a capture as a known kind of code and keeping it compactly is R56 and another
 * step; `codeReadings` in `infrared/stated.ts` already reads a kept code's first run, as a takeover does, and the test
 * reads a capture through it.
 *
 * **What a held key repeats is taken from the capture, by a rule of this project's own**: where the
 * capture's last two whole frames are alike, the held run is the last frame and the pause in front of it, and the first
 * run ends on that pause, so a key held on the Harmony repeats the original remote's last frame at the original's
 * rhythm. Logitech's client offers nothing to copy here: its analysis service answers a learned code with a catalogue
 * code whose family's definition supplies the parts, and keeps a code it does not recognise as one run. Where the
 * capture does not end in two alike frames, the code has no held run and a held key sends the first run once.
 *
 * **Three things are added that the capture cannot state**, each a choice of this project and not a measurement:
 *
 * * **A closing pause**, `LEARNED_CLOSING_PAUSE_US`, after the last flash of a code with no held run. The receiver
 *   reports a pause only once the next flash starts, so the silence after the last one is never measured; a record
 *   ending on a flash would let the next code a sequence sends start the moment this one ends, which no original
 *   remote does. A code with a held run closes on the pause measured in front of its last frame instead.
 * * **A flash of a single edge is one carrier cycle.** The receiver measures a flash from its first edge to its last,
 *   so a flash it heard as one edge comes out as no length at all, where the lamp was lit for one cycle; and a 0 in a
 *   run is not a flash of no length but the mark of two durations of one kind side by side, `RecipeLearnedCode`.
 * * **The held run**, above: which frame repeats, and that it repeats at all, is read off the capture's last two
 *   frames, never a release, which a capture of one press cannot show.
 *
 * @privateRemarks
 * R55; R11 for the source a code carries, decision 58.
 */
import { durationsAgree } from '@freeharmony-sdk/base/agreement';

import { codeKey } from '../catalogue/catalogue.ts';
import { segmentGapUs } from '../infrared/irframe.ts';
import { codeReadings } from '../infrared/stated.ts';
import { RecipeError, pulsesOfRun, type RecipeLearnedCode } from './recipe.ts';

/**
 * **The source of a code learned off a device's original remote**, `RecipeLearnedCode.source`: what
 * `codeOfCapture` writes on every code it makes, so the code says where it came from for as long as a document holds
 * it, beside `CODE_FROM_A_CONFIGURATION`. Information, kept per code, which limits nothing. A device made of learned
 * commands, `recipe.learnedDevice`, carries it as its definition's source too.
 */
export const CODE_LEARNED = 'learned';

/**
 * **The silence `codeOfCapture` puts after a captured code's last flash where the code has no held run**, in
 * microseconds: 50 milliseconds. Chosen, not measured: meant to be long enough that a receiver takes the next code as a
 * new one and short enough that a press does not hold the remote up. Whether it is either for a given device is not
 * checked. A code with a held run closes on the pause the capture measured in front of its last frame instead.
 */
export const LEARNED_CLOSING_PAUSE_US = 50_000;

/**
 * **What `codeOfCapture` takes**: the carrier in hertz, every flash and pause the receiver measured, in microseconds,
 * from the first flash to the last, and whether the learn stopped in a flash. `@freeharmony-sdk/usb`'s `LearnCapture`
 * is one.
 */
export interface LearnedCapture {
  /** The carrier, in hertz. */
  readonly carrierHz: number;
  /** Flash, pause, flash and so on, starting and ending with a flash, each a whole number of microseconds. */
  readonly durations: readonly number[];
  /**
   * True where the learn stopped while a flash was under way, so the capture's last frame is unfinished: `codeOfCapture`
   * leaves it out of what a held key repeats. Absent is false.
   */
  readonly cutInAFlash?: boolean;
}

/**
 * **A capture as the code a device's command holds**: the durations as captured, a flash of no length made one carrier
 * cycle, the carrier as its period in nanoseconds, `floor(1e9 / hertz)` as every record stores it, and the source
 * `CODE_LEARNED`.
 *
 * * **Where the capture's last two whole frames are alike**: `held` is the last frame and the pause in
 *   front of it, and `learned` is the capture up to the end of that frame and then that same pause, so a key held down
 *   repeats the original remote's last frame at the rhythm the original sent it. A capture that stopped in a flash,
 *   `cutInAFlash`, has its unfinished last frame left out of both.
 * * **Otherwise** `learned` is the whole capture and the closing pause `LEARNED_CLOSING_PAUSE_US`, and there is no
 *   held run, so a held key sends it once.
 *
 * Never a release: what a key sends as it comes up is not in a capture of one press.
 *
 * Throws `RecipeError` for a carrier that is not a positive number of hertz up to a gigahertz, for a capture that holds
 * no flash or does not end on one, and for a duration that is not a whole number of microseconds from 0, each naming
 * what is wrong; a capture from a learn session is none of these.
 *
 * @privateRemarks
 * R55.
 */
export function codeOfCapture(capture: LearnedCapture): RecipeLearnedCode {

  const { carrierHz, durations } = capture;

  if (!Number.isFinite(carrierHz) || carrierHz <= 0 || carrierHz > 1e9) {
    throw new RecipeError(`a learned code's carrier of ${carrierHz} hertz is not a carrier`);
  }

  if (durations.length === 0 || durations.length % 2 === 0) {
    throw new RecipeError(
      `a capture of ${durations.length} durations does not run from a flash to a flash, which a learn always does`,
    );
  }

  durations.forEach((us, at) => {
    if (!Number.isInteger(us) || us < 0) {
      throw new RecipeError(`a capture's duration ${at + 1}, ${us}, is not a whole number of microseconds`);
    }
  });

  // One carrier cycle, rounded up so it is never 0, for a flash the receiver heard as a single edge.
  const cycleUs = Math.ceil(1e6 / carrierHz);

  const heard = durations.map((us, at) => (at % 2 === 0 && us === 0 ? cycleUs : us));
  const periodNs = Math.floor(1e9 / carrierHz);
  const repeating = heldOfCapture(heard, capture.cutInAFlash === true);

  if (repeating === undefined) {
    return {
      learned: [...heard, LEARNED_CLOSING_PAUSE_US],
      periodNs,
      source: CODE_LEARNED,
    };
  }

  return {
    learned: repeating.learned,
    periodNs,
    held: repeating.held,
    source: CODE_LEARNED,
  };

}

/**
 * **What a held key repeats, taken from a capture**, or undefined where the capture does not show it: the first run and
 * the held run of `codeOfCapture`, from the capture's durations as they will be kept.
 *
 * **The rule is this project's own**, decision 61: Logitech's client keeps an unrecognised learned code as one run and
 * leaves what repeats to the family's definition of a code its service recognises, so there is nothing of theirs to copy
 * for a code kept as captured. It follows the shape of a definition whose repetition is one frame, which every remote
 * heard on the bench sends, `reference/infrared/sending.md`: an opening frame or none, then one frame again and again
 * at a fixed period while the key is down. A code whose repetition is two frames, a frame and its complement as
 * `Sharp 15 Bit` sends, ends in two unlike frames and gets no held run. So:
 *
 * 1. The capture is cut into frames at its long pauses, a pause longer than the frame reader's own bound for the train,
 *    `segmentGapUs`, the bound a frame ends on when the codec reads one; no threshold of its own.
 * 2. A capture that stopped in a flash leaves its last frame out of the comparison and of both runs, since that frame
 *    is unfinished.
 * 3. Where the last two whole frames are alike, as many flashes and pauses and each pair agreeing as two presses of a
 *    learn are held to agree, `durationsAgree`, the held run is the last whole frame followed by the pause in front of
 *    it: one period of the original remote's repeat.
 * 4. The first run is the capture up to the end of that frame and that same pause, so the first repeat follows the
 *    press at the original's rhythm rather than after `LEARNED_CLOSING_PAUSE_US`.
 * 5. Otherwise undefined: a single frame, two unlike last frames (a frame and one repeat frame cannot show which of
 *    them repeats), a broken last frame. Never a release run.
 *
 * Tried on the 64 captures the bench's learns filed, on eight learning remotes: the held run is taken on 50 and declined
 * on 14. Taken on 35 of the KPN box's 38, two of them stopped in a flash; on 6 of the Denon's 8; on 8 of the 17 of the
 * LG code, which a Harmony One sent; and on the Plasma's one. Declined on the LG code's frame and one repeat frame, on a
 * broken or a fading frame, and on a lone frame, flash or fragment. Where it is taken its period, frame and pause,
 * equals the repeat the code's catalogue definition states to within 0.1% on the KPN box's code, 100015 to 100095
 * microseconds against 100000, and the LG code's, 107862 to 107888 against 107865, and Logitech's own compiled record of
 * the Denon's to within 0.6%. Whether a device obeys a held run built so, and what each remote sends from it while a
 * key is held, is not measured.
 *
 * @privateRemarks
 * R55; decision 61, "A held key repeats the capture's last frame".
 */
function heldOfCapture(
  heard: readonly number[],
  cutInAFlash: boolean,
): { learned: number[]; held: number[] } | undefined {

  const frames = framesOfCapture(heard);
  const whole = cutInAFlash ? frames.slice(0, -1) : frames;

  if (whole.length < 2) return undefined;

  const last = whole[whole.length - 1] as CaptureFrame;
  const before = whole[whole.length - 2] as CaptureFrame;
  const lastRun = heard.slice(last.from, last.to);
  const beforeRun = heard.slice(before.from, before.to);

  const alike = lastRun.length === beforeRun.length
    && lastRun.every((us, at) => durationsAgree(us, beforeRun[at] as number));

  if (!alike) return undefined;

  // The pause between the two frames: what the original remote waited before its last frame, one repeat's rhythm.
  const pause = heard[last.from - 1] as number;

  return {
    learned: [...heard.slice(0, last.to), pause],
    held: [...lastRun, pause],
  };

}

/** One frame of a capture: the place of its first flash in the durations, and the place after its last flash. */
interface CaptureFrame {
  readonly from: number;
  readonly to: number;
}

/**
 * **A capture cut into its frames**, each from a flash to a flash, at every pause longer than the codec's frame reader
 * ends a frame on for this train, `segmentGapUs`: 8 milliseconds, or four times the train's median pause where that is
 * longer. The pauses cut at are between the frames and belong to neither.
 */
function framesOfCapture(heard: readonly number[]): CaptureFrame[] {

  const gapUs = segmentGapUs(pulsesOfRun(heard));
  const frames: CaptureFrame[] = [];
  let from = 0;

  heard.forEach((us, at) => {
    if (at % 2 === 1 && us > gapUs) {
      frames.push({ from, to: at });
      from = at + 1;
    }
  });

  frames.push({ from, to: heard.length });

  return frames;

}

/**
 * **The numbers a capture reads as**, each as `codeKey` writes one: the code `codeOfCapture` makes of it read by the
 * codec's own frame reader, `codeReadings`, the reader a takeover reads a kept code's first run with. None where the
 * reader reads no number out of it, which says nothing about whether the code works: a code is kept as captured.
 *
 * So a capture can be held against what another receiver heard of the same press, number for number, and an
 * application can say what a learned code is where the reader knows it. Throws as `codeOfCapture` does.
 *
 * @privateRemarks
 * R55. Recognising a capture as a kind of code and keeping it compactly is R56, and this is not that: it names
 * numbers and keeps nothing.
 */
export function captureNumbers(capture: LearnedCapture): string[] {

  const code = codeOfCapture(capture);
  const readings = codeReadings(pulsesOfRun(code.learned), code.periodNs);
  const keys = readings.flatMap((reading) => reading.values.map((value) => codeKey(value.toString(16))));

  return [...new Set(keys)];

}
