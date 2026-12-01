/**
 * What a learn's capture holds: its first frame, and whether it holds a code at all. A capture that holds none, a lone
 * flash or a repeat frame alone, is not called captured, and a learn asks for the key again.
 *
 * **Why on the first frame.** An infrared command is a lamp blinking in a precise rhythm, and most remotes send it as
 * frames: the code once, then, for as long as the key is held, the code or a short repeat frame again after a gap of
 * tens of milliseconds. A capture holds the first frame and whatever followed it until the session stopped, so two
 * presses of one key differ in how many frames followed and agree in the first. Measured on the bench Harmony 650 on
 * 0.2, `docs/test-notes/harmony-650.md`: whole captures of the LG TV's Mute came to 71 or 75 flashes and pauses and of
 * the KPN box's Mute to 103 or 137, while their first frames held 67 and 35 every time.
 *
 * **Nothing here reads a protocol.** A capture is judged by how many flashes its first frame holds, so a code no
 * reader of this repository names is judged as well as one that is named. What a code means is the codec's question,
 * `captureNumbers`, and not this module's.
 *
 * Every constant below states the measurement it was chosen from. The captures behind them are filed in the lab's
 * `reads/` and read by `test/write/learncapture.test.ts`.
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
 * with a pause of about 2245 between, the shape of the LG code's repeat frame, with nothing of the frame it repeats. The shortest whole first frame
 * measured held 18 flashes, the KPN box's 35 flashes and pauses. Three is the lowest count above both broken shapes, so
 * nothing is turned away that was not measured broken; a capture of a few more flashes that is still not a whole code,
 * a frame fading out or one caught part way, still reads as a code here, and is for comparing two captures to catch.
 */
export const FEWEST_FLASHES_OF_A_CODE = 3;

/** The flashes and pauses of a capture's first frame: from its first flash up to the first pause over `FRAME_GAP_US`. */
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
