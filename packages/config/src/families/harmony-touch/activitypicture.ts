/**
 * **An activity's own picture on a Harmony Touch**, drawn from the icon a document names for it, `RecipeActivity.icon`.
 *
 * **What the remote asks for**, `reference/architectures/harmony-touch/activities-and-buttons.md`, "An activity's own
 * picture": an activity whose `ImageKey` is set, with `BaseImageUri` beside it, is asked for in every sync at the two
 * addresses the screens join from them, the picture at `BaseImageUri` and `ImageKey` and its twin at the same with
 * `_small` before `.png`. The start up screen draws the picture at its own size, and the activity list draws the twin
 * at 45 by 45. The activity pictures built into the remote are 70 by 70 with twins of 45 by 45, 113 of 116 and 107
 * of 112, most a glyph on a clear ground: the picture's in the screens' green, the twin's in white. So ours is drawn in
 * that form, its icon on the 24 unit grid of Material Design Icons at the picture's full width, which leaves the glyph about
 * the size the built in ones have.
 *
 * **The key is `Activity/` and a name of 32 hexadecimal digits with `.png`**, the first 32 of the SHA-256 of the
 * picture's bytes, as our background is named, `ourBackground`: the screens take the resource name out of the key with
 * `(%a+)/([%w_-]+)`, so the key has a folder of letters and a name of letters, digits, `_` and `-`; they make the twin's
 * name with a `gsub` of `.png` in which the dot matches any character, and hexadecimal digits hold no `p`, `n` or `g`;
 * and a key naming a picture built into the remote is never fetched, which none of ours does, theirs being written in
 * capitals with hyphens. A changed drawing is a new name, so the remote asks for it, its cache of drawn pictures being
 * kept by the file's path.
 *
 * **Its address**, `OUR_ACTIVITY_PICTURE_STORE`, is ours under the reserved `.invalid` domain, as the background's is,
 * and starts with `https` for the reason `OUR_PICTURE_STORE` gives.
 *
 * @privateRemarks
 * R27; decision 49.
 */
import { drawIcon } from '../../drawing/icons.ts';
import { encodePng } from '../../screens/png.ts';
import { resource } from '../../support/resources.ts';

/** Where an activity picture of ours is said to be kept, `BaseImageUri`; nothing fetches from it. */
export const OUR_ACTIVITY_PICTURE_STORE = 'https://pictures.invalid/activities/';

/** The size of an activity's picture, the size of every one built into the remote. */
export const ACTIVITY_PICTURE_BOX = { width: 70, height: 70 } as const;

/** The size of its twin, which the activity list draws at 45 by 45. */
export const ACTIVITY_PICTURE_TWIN_BOX = { width: 45, height: 45 } as const;

/** The green the remote's own activity pictures draw their glyph in, and the white of their twins. */
const PICTURE_INK = [0x20, 0xbb, 0xa1] as const;
const TWIN_INK = [0xff, 0xff, 0xff] as const;

/** An activity picture of ours: the key and address it is named by, and its two drawings. */
export interface OurActivityPicture {
  /** `ImageKey`, `Activity/` and the name. */
  readonly imageKey: string;
  /** `BaseImageUri`, `OUR_ACTIVITY_PICTURE_STORE`. */
  readonly baseImageUri: string;
  /** The picture, 70 by 70. */
  readonly picture: Uint8Array;
  /** Its twin, 45 by 45. */
  readonly twin: Uint8Array;
  /** The two addresses the screens ask for them at, the picture first. */
  readonly addresses: { readonly picture: string; readonly twin: string };
}

/**
 * **An activity's picture of `icon`**, a name in Material Design Icons, at the two sizes and in the form the remote's
 * own have, as PNGs of eight bits a channel with alpha, the form `pictureRefusals` holds a picture of ours to. Throws
 * `IconError` for a name the icon set does not have.
 */
export function ourActivityPicture(icon: string): OurActivityPicture {

  const picture = drawnIcon(icon, ACTIVITY_PICTURE_BOX.width, PICTURE_INK);
  const twin = drawnIcon(icon, ACTIVITY_PICTURE_TWIN_BOX.width, TWIN_INK);
  const name = resource('sha256')(picture).slice(0, 32);
  const imageKey = `Activity/${name}.png`;

  return {
    imageKey,
    baseImageUri: OUR_ACTIVITY_PICTURE_STORE,
    picture,
    twin,
    addresses: {
      picture: `${OUR_ACTIVITY_PICTURE_STORE}${imageKey}`,
      twin: `${OUR_ACTIVITY_PICTURE_STORE}Activity/${name}_small.png`,
    },
  };

}

/**
 * `icon` drawn on a clear square `size` pixels wide, its grid square the whole of it: each pixel `ink`, as opaque as the
 * icon covers it.
 */
function drawnIcon(
  icon: string,
  size: number,
  ink: readonly [number, number, number],
): Uint8Array {

  const drawing = drawIcon(
    icon,
    size,
    size,
    size / 2,
    size / 2,
    size,
  );
  const rgba = new Uint8Array(size * size * 4);

  for (let at = 0; at < size * size; at += 1) {
    const cover = drawing.coverage[at]!;
    if (cover === 0) continue;

    rgba[at * 4] = ink[0];
    rgba[at * 4 + 1] = ink[1];
    rgba[at * 4 + 2] = ink[2];
    rgba[at * 4 + 3] = Math.round(cover * 255);
  }

  return encodePng(size, size, rgba, 4);

}
