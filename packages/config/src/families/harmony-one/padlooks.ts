/**
 * **What a Harmony One pad's picture shows behind and instead of a word**, decision 53: a colour area, named as the
 * colour key whose hue it has, and one of the four symbols of a games console's pad, named by the icon that stands for
 * it, `SCREEN_SYMBOL_KEYS`. The One family's screen reader asks it for every pad, `screenitems.ts`, so a takeover states
 * what a compile draws on a colour key or a symbol key in the document's own members.
 *
 * **What it was measured on.** Logitech's compiles for a Harmony One in the lab draw two such pictures, and only on an
 * activity's working screen: a glossy disc in the key's colour with the word drawn over it as a text, on the four colour
 * keys of an activity using a device that has them; and a light grey glossy disc with the symbol drawn on it in a colour
 * and no text, on a games console's four symbol keys. A device's own pages draw the word on an ordinary pad. Our builds
 * draw a flat disc with a light rim, `entrylooks.ts`, and a symbol as a white icon on the pad's box. The reader reads
 * both, and its thresholds are those two looks' and no other's:
 *
 * * **A disc** is a pad whose picture differs from the pad's own colour all round a ring 14 pixels from the pad's centre
 *   and on most of a ring at 8, the lower part of each ring left out, where Logitech's disc carries a shadow. A ring
 *   is read and not an area because an icon on a pad's box is strokes, which a ring crosses only here and there, and a
 *   circle outline, which lies on the outer ring, leaves the inner one the box's colour.
 * * **Its colour** is the ring's: a colour circle where it is saturated, named by its hue as one of the four colour keys,
 *   and otherwise, a disc of no colour, a plate a symbol is drawn on, which is not a circle. A hue none of the four has
 *   is read as the colour itself, `#rrggbb`, as the screen holds it.
 * * **A symbol** is the strokes inside, the pixels far from the disc's colour or, with no disc, from the pad's: an
 *   outline whose top is less than half as wide as its bottom is the triangle, one whose bounding box's corners are drawn
 *   the square, one with none of them the circle, and strokes through the box's centre with its corners drawn the cross.
 *   On a colour circle the strokes are taken as a symbol only in white or black, the two inks our look draws an icon in,
 *   since the gloss on Logitech's coloured discs reads as strokes too.
 *
 * **An icon of another shape can read as one of the four**: the rules are an outline's, and a pad of ours that states
 * some other outline icon, a television's frame, is not told apart from the square by them. Not checked against any
 * icon but the four and the ones the lab's compiles and our sample build draw.
 */
import { rgb565 } from '../../screens/png.ts';
import type { Raster } from '../../screens/render.ts';
import { SCREEN_SYMBOL_KEYS } from '../../recipe/recipe.ts';
import { ONE_PAD_HEIGHT, ONE_PAD_WIDTH } from './labels.ts';

/** What a pad's picture shows, as far as `padLook` recognises it. */
export interface PadLook {
  /** The colour behind the pad's word or icon: a colour key's name, `#rrggbb` for another, `false` for none. */
  readonly circle: string | false;
  /** The symbol the pad shows, by the icon that stands for it, absent where it shows none it recognises. */
  readonly icon?: string;
}

/** The pad's centre, where Logitech's discs and ours are centred. */
const [CENTRE_X, CENTRE_Y] = [40.5, 25.5];
/** The columns either side of a disc a pad's own colour is read in, per row, since Logitech's pads are shaded top to bottom. */
const SIDE_COLUMNS = [6, 7, 8, 9, 10, 11, 12, 69, 70, 71, 72, 73, 74, 75];
/** How far a pixel's colour is from the pad's, as a distance in RGB, before it is part of a picture on the pad. */
const DRAWN = 40;
/** How far a stroke's colour is from what it is drawn on. */
const STROKE = 80;
/** The least saturation a disc's colour has to be a colour circle rather than a plate. */
const SATURATED = 0.25;
/** The least number of stroke pixels that make a symbol. */
const LEAST_STROKES = 40;

type Rgb = readonly [number, number, number];

function distance(one: Rgb, other: Rgb): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}

function median(colours: readonly Rgb[]): Rgb {
  const channel = (k: 0 | 1 | 2): number => colours.map((one) => one[k]).sort((a, b) => a - b)[Math.floor(colours.length / 2)] ?? 0;
  return [channel(0), channel(1), channel(2)];
}

/** A colour's hue in degrees and its saturation from 0 to 1. */
function hueOf(colour: Rgb): { hue: number; saturation: number } {

  const [r, g, b] = colour;
  const high = Math.max(r, g, b);
  const spread = high - Math.min(r, g, b);
  let hue = 0;

  if (spread > 0 && high === r) hue = 60 * (((g - b) / spread) % 6);
  else if (spread > 0 && high === g) hue = 60 * ((b - r) / spread + 2);
  else if (spread > 0) hue = 60 * ((r - g) / spread + 4);

  return { hue: hue < 0 ? hue + 360 : hue, saturation: high === 0 ? 0 : spread / high };

}

/** The colour key a saturated colour's hue is, or the colour itself as `#rrggbb`. */
function colourKeyOf(colour: Rgb): string {

  const { hue } = hueOf(colour);

  if (hue < 25 || hue >= 335) return 'red';
  if (hue >= 35 && hue < 75) return 'yellow';
  if (hue >= 75 && hue < 170) return 'green';
  if (hue >= 180 && hue < 260) return 'blue';

  return `#${colour.map((one) => one.toString(16).padStart(2, '0')).join('')}`;

}

/** The places on a ring `radius` pixels round the pad's centre, its lower part left out. */
function ring(radius: number): [number, number][] {

  const out: [number, number][] = [];

  for (let k = 0; k < 48; k += 1) {
    const angle = (k / 48) * 2 * Math.PI;
    // Below the centre a Logitech disc is shaded darker, so the lower part says nothing about its colour.
    if (Math.sin(angle) > 0.64) continue;
    out.push([Math.floor(CENTRE_X + radius * Math.cos(angle)), Math.floor(CENTRE_Y + radius * Math.sin(angle))]);
  }

  return out;

}

const OUTER = ring(14);
const INNER = ring(8);

/**
 * **What the pad at `x, y` of `backdrop` shows**, the page's pictures alone, `renderBackdrop`, per the header: its
 * colour circle or none, and its symbol where it shows one of the four.
 */
export function padLook(backdrop: Raster, x: number, y: number): PadLook {

  const at = (column: number, row: number): Rgb | undefined => {
    const pixel = backdrop.pixels[(y + row) * backdrop.width + x + column];
    return pixel === undefined || pixel < 0 ? undefined : rgb565(pixel) as unknown as Rgb;
  };

  // The pad's own colour, row by row.
  const padColour: (Rgb | undefined)[] = [];
  for (let row = 0; row < ONE_PAD_HEIGHT; row += 1) {
    const side = SIDE_COLUMNS.map((column) => at(column, row)).filter((one): one is Rgb => one !== undefined);
    padColour.push(side.length === 0 ? undefined : median(side));
  }

  const differs = (column: number, row: number, by: number): boolean => {
    const pixel = at(column, row);
    const pad = padColour[row];
    return pixel !== undefined && pad !== undefined && distance(pixel, pad) > by;
  };

  const share = (places: readonly [number, number][]): number => places.filter(([column, row]) => differs(column, row, DRAWN)).length / places.length;

  const disc = share(OUTER) >= 0.75 && share(INNER) >= 0.6;
  const plate = disc ? median(OUTER.map(([column, row]) => at(column, row)).filter((one): one is Rgb => one !== undefined)) : undefined;
  const coloured = plate !== undefined && hueOf(plate).saturation >= SATURATED;
  const circle = coloured ? colourKeyOf(plate) : false;

  // The strokes: inside the disc, far from its colour; with none, far from the pad's.
  const reach = disc ? 12.5 : 16.5;
  const strokes: boolean[][] = [];
  const inks: Rgb[] = [];
  let [left, right, top, bottom] = [ONE_PAD_WIDTH, -1, ONE_PAD_HEIGHT, -1];

  for (let row = 0; row < ONE_PAD_HEIGHT; row += 1) {
    const line: boolean[] = [];
    for (let column = 0; column < ONE_PAD_WIDTH; column += 1) {
      const pixel = at(column, row);
      const inside = Math.hypot(column + 0.5 - CENTRE_X, row + 0.5 - CENTRE_Y) < reach;
      const on = inside && pixel !== undefined && (plate === undefined ? differs(column, row, STROKE) : distance(pixel, plate) > STROKE);
      line.push(on);
      if (!on) continue;
      inks.push(pixel!);
      [left, right, top, bottom] = [Math.min(left, column), Math.max(right, column), Math.min(top, row), Math.max(bottom, row)];
    }
    strokes.push(line);
  }

  if (inks.length < LEAST_STROKES) return { circle };

  // On a colour circle only an icon in our inks, white or black, is a symbol.
  const ink = median(inks);
  if (coloured && !(Math.min(...ink) > 200 || Math.max(...ink) < 60)) return { circle };

  const icon = symbolOf(strokes, left, right, top, bottom);

  return icon === undefined ? { circle } : { circle, icon };

}

/** Which of the four symbols a stroke mask with its bounding box is, by the rules in the header, or undefined. */
function symbolOf(
  strokes: readonly (readonly boolean[])[],
  left: number,
  right: number,
  top: number,
  bottom: number,
): string | undefined {

  const drawn = (column: number, row: number): boolean => strokes[row]?.[column] === true;
  const near = (column: number, row: number): boolean => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => drawn(column + dx, row + dy)));
  // A corner of the bounding box is drawn where any of the two by two pixels in it is.
  const corner = (column: number, row: number, dx: number, dy: number): boolean => drawn(column, row)
    || drawn(column + dx, row)
    || drawn(column, row + dy)
    || drawn(column + dx, row + dy);
  const widthAt = (row: number): number => {
    const columns = strokes[row]?.flatMap((on, column) => (on ? [column] : [])) ?? [];
    return columns.length === 0 ? 0 : columns[columns.length - 1]! - columns[0]! + 1;
  };

  const corners = [
    corner(left, top, 1, 1),
    corner(right, top, -1, 1),
    corner(left, bottom, 1, -1),
    corner(right, bottom, -1, -1),
  ].filter(Boolean).length;
  const centre = near(Math.round((left + right) / 2), Math.round((top + bottom) / 2));
  const [width, height] = [right - left + 1, bottom - top + 1];
  const narrowTop = Math.max(widthAt(top), widthAt(top + 1)) * 2 < Math.max(widthAt(bottom), widthAt(bottom - 1));
  const square = Math.abs(width - height) <= Math.max(4, width / 4);

  if (!square && !narrowTop) return undefined;
  if (centre && corners === 4) return SCREEN_SYMBOL_KEYS.cross;
  if (centre) return undefined;
  if (narrowTop) return SCREEN_SYMBOL_KEYS.triangle;
  if (corners === 4) return SCREEN_SYMBOL_KEYS.square;
  if (corners === 0) return SCREEN_SYMBOL_KEYS.circle;

  return undefined;

}
