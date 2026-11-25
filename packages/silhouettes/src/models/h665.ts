/**
 * The Harmony 665, the Harmony 700's face with its own model number printed at the bottom.
 *
 * **Every shape is the Harmony 700's and is taken by reference, not copied.** A statement made by a person
 * comparing the two: the Harmony 665's face is the Harmony 700's apart from the logo. The logo's artwork is in
 * no drawing here, so the one thing left to differ is the printed model number, and this file takes `H700`
 * whole and changes the identity and the nameplate. `H700` is itself the Harmony 600's face, so a correction to
 * a 600 shape or scan code reaches the 665 with it, which is the point. The scan codes are the 600's
 * measurements and stay marked as such: the 665 runs architecture 14 like the 600, and its own keys have not
 * been pressed.
 */
import { H700 } from './h700.ts';
import type { Model } from '../types.ts';

export const H665: Model = {
  ...H700,
  id: 'h665',
  label: 'Harmony 665',
  // MODELS_BY_SKIN in packages/base/src/models.ts: skin 75, with no regional twin there.
  skins: [75],
  nameplate: { ...H700.nameplate!, text: 'Harmony 665' },
};
