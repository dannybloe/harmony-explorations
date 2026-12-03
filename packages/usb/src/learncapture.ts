/**
 * What a learn's capture holds: its first frame, whether it holds a code at all, and whether two captures of one key
 * agree. A learn keeps a code only once two captures agree, decision 61, so these three questions are what stands
 * between a press at the receiver and a code kept in a document.
 *
 * **Why on the first frame.** An infrared command is a lamp blinking in a precise rhythm, and most remotes send it as
 * frames: the code once, then, for as long as the key is held, the code or a short repeat frame again after a gap of
 * tens of milliseconds. A capture holds the first frame and whatever followed it until the session stopped, so two
 * presses of one key differ in how many frames followed and agree in the first. Measured on the bench Harmony 650 on
 * 0.2, `docs/test-notes/harmony-650.md`: whole captures of the LG TV's Mute came to 71 or 75 flashes and pauses and of
 * the KPN box's Mute to 103 or 137, while their first frames held 67 and 35 every time.
 *
 * **Nothing here reads a protocol.** A capture is compared with another capture of the same key, number for number, so
 * a code no reader of this repository names is judged as well as one that is named: the KPN box's 56 kHz code agreed
 * as tightly as the LG code did. What a code means is the codec's question, `captureNumbers`, and not this module's.
 *
 * Every constant below states the measurement it was chosen from. The captures behind them are filed in the lab's
 * `reads/` and read by `test/write/learncapture.test.ts`, which holds each constant on both sides.
 */
import type { LearnCapture } from './learn.ts';

/**
 * **A pause longer than this ends the first frame**, in microseconds: 20 milliseconds.
 *
 * @privateRemarks
 * Measured on the bench Harmony 650 on 0.2, in eighteen whole captures of four codes: the longest pause inside a frame
 * was 4505 microseconds, the LG code's opening pause, and the shortest pause between two frames 40226, the LG code's
 * gap before its repeat frame; the Denon's and the Plasma's gaps were 74821 and over, the KPN box's 85650 and over.
 * Twenty milliseconds sits four times above the one and twice below the other.
 */
export const FRAME_GAP_US = 20_000;

/**
 * **The fewest flashes a first frame holds for the capture to hold a code**: three.
 *
 * @privateRemarks
 * Chosen from what the bench Harmony 650 on 0.2 brought back broken: a single flash of 525 microseconds and then
 * silence, where the LG TV's Mute was pressed; and twice a first frame of two flashes, about 8950 and 563 microseconds
 * with a pause of about 2245 between, the shape of the LG code's repeat frame, with nothing of the frame it repeats.
 * The shortest whole first frame measured held 18 flashes, the KPN box's 35 flashes and pauses. Three is the lowest count above both broken shapes, so
 * nothing is turned away that was not measured broken; a capture of a few more flashes that is still not a whole code,
 * a frame fading out or one caught part way, is what the comparison of two captures catches, `capturesAgree`.
 */
export const FEWEST_FLASHES_OF_A_CODE = 3;

/**
 * **How far two captures' durations may differ and still agree**, as a share of the shorter of the two: 15%.
 *
 * @privateRemarks
 * Measured on the bench Harmony 650 on 0.2: nine whole captures of the LG TV's Mute differed pairwise by at most 32
 * microseconds in any one flash or pause, 6.0% of the shorter; six of the KPN box's Mute by at most 6, 1.9%; two of the
 * Denon's Mute by at most 5. Two different codes with first frames of the same length differed far more: the LG TV's
 * VolumeUp and ChannelPrev from its Mute by 1128 microseconds in a pause, 564 against 1692, and the KPN box's
 * ChannelUp from its Mute in three places, by up to 320 microseconds, 330 against 650 in a pause, 97% of the shorter.
 * Fifteen percent is more than twice the widest spread of one code and well under the narrowest difference between
 * two.
 */
export const AGREE_SHARE = 0.15;

/**
 * **The least two durations may differ and still agree**, in microseconds, where the share gives less: 100.
 *
 * @privateRemarks
 * The receiver measures a flash from its first edge to its last, so where it catches the first edge a cycle late a
 * flash reads one carrier cycle short, 26 microseconds at 38 kHz; on the shortest durations measured, about 310 at the
 * KPN box's 56 kHz, 15% is 47, under two cycles. A hundred microseconds leaves room for that, and is under the
 * narrowest difference measured between two different codes, 320.
 */
export const AGREE_US = 100;

/**
 * **How far two captures' carriers may differ and still agree**, as a share of the lower: 2%.
 *
 * @privateRemarks
 * Measured on the bench Harmony 650 on 0.2: the nine LG captures' carriers within 5 Hz of each other at 38.09 kHz, the
 * Denon's two within 11 Hz, the KPN box's six to the hertz at 56.29 kHz, so 0.03% at most.
 *
 * The Harmony 300 and 350 on 1.4.0 spread far wider on one key: the KPN box's Channel Up came back as 56291, 56478,
 * 56667 and 56856 Hz over their learns, steps of about 189 Hz, so two whole presses of one code lay 565 Hz or 1.0%
 * apart. That is 2 Hz over 1%, and it cost a learn two extra presses; 2% takes that spread with room for one more
 * step either side.
 *
 * It does not tell the LG code from the Denon's, 38.09 and 38.01 kHz, 0.23% apart, which their first frames do; it
 * tells both from the Plasma's 36.37 kHz, 4.5% below, and the KPN box's 56.29 kHz.
 */
export const AGREE_CARRIER_SHARE = 0.02;

/** The flashes and pauses of a capture's first frame: from its first flash to the first pause over `FRAME_GAP_US`. */
export function firstFrame(capture: Pick<LearnCapture, 'durations'>): readonly number[] {

  const { durations } = capture;

  // Pauses sit at the odd places; the frame ends on the flash before the first long one.
  const gap = durations.findIndex((us, at) => at % 2 === 1 && us > FRAME_GAP_US);

  return gap === -1 ? durations : durations.slice(0, gap);

}

/**
 * **Why a capture holds no code**, in words for a person, or undefined when it holds one: a first frame of fewer than
 * `FEWEST_FLASHES_OF_A_CODE` flashes. Such a capture is not compared with another; a learn asks for the key again.
 */
export function notACode(capture: Pick<LearnCapture, 'durations'>): string | undefined {

  const flashes = (firstFrame(capture).length + 1) / 2;

  if (flashes >= FEWEST_FLASHES_OF_A_CODE) return undefined;

  return flashes === 1
    ? 'a single flash was heard, and a code holds many'
    : `only ${flashes} flashes were heard, and a code holds many`;

}

/** Whether two captures agree, and where not, why, in words for a person. */
export interface Agreement {
  readonly agree: boolean;
  readonly why?: string;
}

/**
 * **Whether two captures are of one code**, judged on their first frames: the same count of flashes and pauses, each
 * pair within `AGREE_SHARE` of the shorter or `AGREE_US`, whichever is larger, and the carriers within
 * `AGREE_CARRIER_SHARE` of the lower. What followed the first frame is not compared, since it is how long the key was
 * held, not what it sends.
 */
export function capturesAgree(
  one: Pick<LearnCapture, 'carrierHz' | 'durations'>,
  other: Pick<LearnCapture, 'carrierHz' | 'durations'>,
): Agreement {

  const a = firstFrame(one);
  const b = firstFrame(other);

  if (a.length !== b.length) {
    return {
      agree: false,
      why: `one first frame holds ${a.length} flashes and pauses and the other ${b.length}`,
    };
  }

  const lower = Math.min(one.carrierHz, other.carrierHz);

  if (Math.abs(one.carrierHz - other.carrierHz) > AGREE_CARRIER_SHARE * lower) {
    return {
      agree: false,
      why: `the carriers differ, ${one.carrierHz} and ${other.carrierHz} Hz`,
    };
  }

  for (let at = 0; at < a.length; at += 1) {
    const x = a[at] as number;
    const y = b[at] as number;
    const room = Math.max(AGREE_SHARE * Math.min(x, y), AGREE_US);

    if (Math.abs(x - y) > room) {
      const what = at % 2 === 0 ? 'flash' : 'pause';

      return {
        agree: false,
        why: `${what} ${Math.floor(at / 2) + 1} differs, ${x} and ${y} microseconds`,
      };
    }
  }

  return { agree: true };

}

/**
 * **Which of two agreeing captures is kept**: the shorter whole capture, and the earlier where both are as long.
 *
 * Only their first frames were compared. What followed is the repeats the original remote sent for as long as its key
 * was held, so the shorter capture keeps less that was never compared, and a press on the Harmony then sends no more
 * than the shorter of two presses the original was heard to make. Measured on the bench Harmony 650 on 0.2: the LG
 * TV's Mute came to 71 or 75 flashes and pauses, the KPN box's to 103 or 137, the Denon's to 299 or 499.
 */
export function keptOf<T extends Pick<LearnCapture, 'durations'>>(earlier: T, later: T): T {

  return later.durations.length < earlier.durations.length ? later : earlier;

}
