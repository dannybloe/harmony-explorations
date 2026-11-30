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
 * receiver measured it, in the order heard, nothing joined, nothing rounded to a protocol's nominal timing and nothing
 * split into frames. So a press on the Harmony sends what the original remote sent while the learn listened, and a
 * capture of a key held down sends its repeats too. Recognising a capture as a known kind of code and keeping it
 * compactly is R56 and another step; `codeReadings` in `infrared/stated.ts` already reads a kept code's first run, as
 * a takeover does, and the test reads a capture through it.
 *
 * **Two things are added that the capture cannot state**, each a choice of this project and not a measurement:
 *
 * * **A closing pause**, `LEARNED_CLOSING_PAUSE_US`, after the last flash. The receiver reports a pause only once
 *   the next flash starts, so the silence after the last one is never measured; a record ending on a flash would let
 *   the next code a sequence sends start the moment this one ends, which no original remote does.
 * * **A flash of a single edge is one carrier cycle.** The receiver measures a flash from its first edge to its last,
 *   so a flash it heard as one edge comes out as no length at all, where the lamp was lit for one cycle; and a 0 in a
 *   run is not a flash of no length but the mark of two durations of one kind side by side, `RecipeLearnedCode`.
 *
 * @privateRemarks
 * R55; R11 for the source a code carries, decision 58.
 */
import { codeKey } from '../catalogue/catalogue.ts';
import { codeReadings } from '../infrared/stated.ts';
import { RecipeError, pulsesOfRun, type RecipeLearnedCode } from './recipe.ts';

/**
 * **The source of a code learned off a device's original remote**, `RecipeLearnedCode.source`: what
 * `codeOfCapture` writes on every code it makes, so the code says where it came from for as long as a document holds
 * it, beside `CODE_FROM_A_CONFIGURATION`. Information, kept per code, which limits nothing.
 */
export const CODE_LEARNED = 'learned';

/**
 * **The silence `codeOfCapture` puts after a captured code's last flash**, in microseconds: 50 milliseconds. Chosen,
 * not measured: meant to be long enough that a receiver takes the next code as a new one and short enough that a press
 * does not hold the remote up. Whether it is either for a given device is not checked.
 */
export const LEARNED_CLOSING_PAUSE_US = 50_000;

/**
 * **What `codeOfCapture` takes**: the carrier in hertz, and every flash and pause the receiver measured, in
 * microseconds, from the first flash to the last. `@freeharmony-sdk/usb`'s `LearnCapture` is one.
 */
export interface LearnedCapture {
  /** The carrier, in hertz. */
  readonly carrierHz: number;
  /** Flash, pause, flash and so on, starting and ending with a flash, each a whole number of microseconds. */
  readonly durations: readonly number[];
}

/**
 * **A capture as the code a device's command holds**: the durations as captured, a flash of no length made one carrier
 * cycle, the closing pause after the last flash, the carrier as its period in nanoseconds, `floor(1e9 / hertz)` as
 * every record stores it, and the source `CODE_LEARNED`. Neither a held run nor a release: what the key sends while
 * held and as it comes up is not in a capture of one press.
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

  const learned = durations.map((us, at) => (at % 2 === 0 && us === 0 ? cycleUs : us));
  learned.push(LEARNED_CLOSING_PAUSE_US);

  return {
    learned,
    periodNs: Math.floor(1e9 / carrierHz),
    source: CODE_LEARNED,
  };

}

/**
 * **The numbers a capture reads as**, each as `codeKey` writes one: the code `codeOfCapture` makes of it read by the
 * codec's own frame reader, `codeReadings`, the reader a takeover reads a kept code's first run with. None where the
 * reader reads no number out of it, which says nothing about whether the code works: a code is kept as captured, R55.
 *
 * So a bench can hold a capture against what a receiver heard of the same press, number for number, and an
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
