/**
 * The Harmony 555, skin 48, architecture 9.
 *
 * **The Harmony 525's face with two keys more**, which is a reading of the unit on the bench by the person
 * holding it: the 525's Mute and Prev keys print `Sound` and `Picture` on the 555, and Mute and Prev each have
 * a small round key of their own above the number pad. So this file takes the 525's model and changes what
 * differs rather than copying a single path, as `h515.ts` does, since two copies of a traced shape are two
 * copies until one of them moves.
 *
 * **The two round keys are Logitech's own drawing, out of the 555's manual.** The page "The buttons on your
 * Harmony 555" in the lab's `Docs/555 manual.pdf` is vector, page 8 of that file, and its face is the same
 * drawing as the one the 525's trace follows: through `pdftocairo -svg` and `bin/extract.ts` every shape the
 * two share lands on the 525's at the same height to within 0.004 units, and across at one scale factor, the
 * 525's case width over the page's, `TO_THE_525` below. The Mute pill at 37.811 to 110.52 lands on the 525's
 * 40.88 to 119.484, and the seam between Glow and channel down at 172.696 to 191.36 on its 186.687 to 206.87.
 * The page is squeezed across by that factor, which shows in its transport keys, 32.7 by 36 where the 525's
 * trace and the photograph have them round, so its round keys come out 20.5 by 22.5 there and 22.1 by 22.5
 * here. The two paths below are the extraction's, verbatim, moved by that one matrix. The page's SVG and the
 * extraction are kept in the lab's `work/silhouettes/h555/`.
 *
 * **What the photograph shows that the person's account does not mention**, both read off the lab's
 * `reference/forum-images/555-full.jpg` and agreeing with the manual's drawing: `* clear` and `# enter` are
 * printed on the face of their keys where the 525 prints the word below the key, and the four colour keys
 * carry a bar with round ends where the 525 carries a dot. **The photograph and the manual's drawing
 * disagree about the round keys**: scaled so that its number pad lands on the drawing's, the photograph puts
 * each of them five to six units further in from the case edge than the drawing does, and about a fifth
 * larger across, 27 units against 22. The number pad agrees to within three units at the same height, so a
 * lens does not explain it. The drawing's shapes are kept, as for every traced source, and the overlay
 * preview is where a person settles it.
 *
 * **Where the manual's drawing disagrees with both other sources, it is not followed.** It prints the mute
 * and back symbols on the two pills where the photograph and the person read `Sound` and `Picture`, and it
 * swaps Menu and Guide, printing `Menu | Info` over `Exit | Guide` where the photograph shows the 525's
 * `Guide | Info` over `Exit | Menu`. So only its shapes are taken, which is the rule for every traced source.
 *
 * **No scan code and no candidate.** Nothing names a key of this architecture against its code, as the
 * 525's file says, and the 525's four soft key candidates are read in the 525's firmware: the 555 runs an
 * application of its own and has two keys the 525 does not, so its keypad matrix is not the 525's by
 * assumption, and no candidate is carried over.
 */
import { H525 } from './h525.ts';
import { transformPath } from '../path.ts';
import type { Matrix } from '../path.ts';
import { traced } from '../shapes.ts';
import type { Key, Label, Model } from '../types.ts';

/** The case width `bin/extract.ts` gives the manual's page at the nominal height. */
const MANUAL_WIDTH = 240.306;

/** The manual's page into the 525's trace: across by the ratio of the two case widths, down unchanged. */
const TO_THE_525: Matrix = [H525.width / MANUAL_WIDTH, 0, 0, 1, 0, 0];

// The two round keys as the manual's page draws them, left of Glow and right of it.
const MUTE_ON_THE_PAGE = 'M 37.725 700.331 C 37.725 706.549 33.146 711.587 27.496 711.587 '
  + 'C 21.848 711.587 17.268 706.549 17.268 700.331 C 17.268 694.111 21.848 689.075 27.496 689.075 '
  + 'C 33.146 689.075 37.725 694.111 37.725 700.331 Z';
const PREV_ON_THE_PAGE = 'M 224.402 700.331 C 224.402 706.549 219.823 711.587 214.172 711.587 '
  + 'C 208.524 711.587 203.943 706.549 203.943 700.331 C 203.943 694.111 208.524 689.075 214.172 689.075 '
  + 'C 219.823 689.075 224.402 694.111 224.402 700.331 Z';

/**
 * Mute and Prev, each a round key on the silver below the band's ends.
 *
 * The word runs along the key's upper outer edge on the product, `Mute` climbing to the right and `Prev`
 * falling, so each is placed off the photograph at the angle it runs.
 */
const ROUND_KEYS: readonly Key[] = [
  {
    name: 'VolumeMute',
    src: 'printed',
    kind: 'keypad',
    shape: traced(transformPath(MUTE_ON_THE_PAGE, TO_THE_525)),
    angle: 0,
    labels: [{ text: 'Mute', place: 'above', size: 'small', x: 17.2, y: 689.5, rotate: -30 }],
  },
  {
    name: 'PrevChannel',
    src: 'printed',
    kind: 'keypad',
    shape: traced(transformPath(PREV_ON_THE_PAGE, TO_THE_525)),
    angle: 0,
    labels: [{ text: 'Prev', place: 'above', size: 'small', x: 242.6, y: 688.5, rotate: 30 }],
  },
];

/** The two pills the 525 prints Mute and Prev on, named for what the 555 prints there. */
const RENAMED: Readonly<Record<string, string>> = {
  VolumeMute: 'Sound',
  PrevChannel: 'Picture',
};

/** The two keys whose second word the 555 prints on the key's face rather than below it. */
const ON_THE_FACE: Readonly<Record<string, readonly Label[]>> = {
  Star: [
    { text: '*', place: 'on', dx: -13 },
    { text: 'clear', place: 'on', size: 'small', dx: 6 },
  ],
  Hash: [
    { text: '#', place: 'on', dx: -14 },
    { text: 'enter', place: 'on', size: 'small', dx: 6 },
  ],
};

/** One of the 525's keys as the 555 has it. */
function asOnThe555(key: Key): Key {

  const renamed = RENAMED[key.name];

  if (renamed !== undefined) {
    return {
      ...key,
      name: renamed,
      labels: [{ text: renamed, place: 'on' }],
    };
  }

  const printed = ON_THE_FACE[key.name];

  if (printed !== undefined) {
    return {
      ...key,
      labels: printed,
    };
  }

  // The colour keys: a bar with round ends about two thirds of the key across, where the 525 has a dot.
  if (key.accent !== undefined) {
    return {
      ...key,
      icon: 'stripe',
      markSize: 27,
    };
  }

  // The soft keys keep their shape and their zone, and leave the 525's candidates behind.
  if (key.scanCandidates !== undefined) {
    const { scanCandidates: _readOnThe525, ...rest } = key;

    return rest;
  }

  return key;

}

const RESHAPED = H525.keys.map(asOnThe555);
// The round keys follow Select, which is where they sit reading the face from the top.
const AFTER_SELECT = RESHAPED.findIndex((key) => key.name === 'Select') + 1;

const KEYS: readonly Key[] = [
  ...RESHAPED.slice(0, AFTER_SELECT),
  ...ROUND_KEYS,
  ...RESHAPED.slice(AFTER_SELECT),
];

const PLATE = H525.nameplate;

if (PLATE === undefined) throw new Error('the 525 states the nameplate this face takes its place from');

export const H555: Model = {
  ...H525,
  id: 'h555',
  label: 'Harmony 555',
  skins: [48],
  keys: KEYS,
  nameplate: {
    ...PLATE,
    text: 'Harmony 555',
  },
};
