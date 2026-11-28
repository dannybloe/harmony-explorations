/**
 * The Harmony 650's pictures, those drawn by rule built from their description, section 363. The four slot
 * family's own; what a picture is drawn from and the bank's own reading and writing are shared, in `pictures.ts`.
 *
 * A Harmony 650 configuration Logitech compiled holds 18 or 19 pictures in its picture bank, every one
 * byte identical wherever it occurs on the 13 Harmony 650 compiles here; which ones a compile holds
 * follows from which programs draw them, since a configuration carries a picture only where one of its
 * programs draws it. They are named in `HARMONY_650_PICTURES` by what draws them, and split three ways:
 *
 * * **drawn by rule**, six: the plain dark background behind the firmware's own screens that draw no
 *   battery or USB picture, the status screens, the tour, and the screens of Help and the Remote Assistant,
 *   the bar along the top and the rounded bar along the bottom of every page that has them, and
 *   the three patches the programs switching on state variable 17 draw at 114, 112, in the colour of the
 *   background under them, where the variable is 0.
 *   Each is a `PictureDrawing`, a fill or a band of rows each one colour, and `buildPictures` draws and
 *   encodes it;
 * * **artwork**, eleven: the grey and red curved backgrounds behind the device pages, the device list,
 *   the activity menu and an activity's working screen, with their cross or line; the start up screen's
 *   picture; the small mark those programs draw there from 1 to 3; and the four pictures of the firmware screens with a
 *   battery or a USB plug. They are designed images, so their pixels are not written into this
 *   repository and a configuration takes them from a Logitech compile, a donor, unless ours are chosen:
 *   the five backgrounds give way to one flat colour per screen state, `backgrounds.ts`, and the
 *   other six to icons drawn from a font, `buildOurPictures`, section 373, put in by
 *   `withPictures` and read back by `checkOurPictures`. The cross and the line cannot be laid over a plain curved
 *   background by rule either: the crossed background differs from the plain one in 98 pixels off its cross, all
 *   within seven pixels of it and each one colour step off, so Logitech flattened each whole;
 * * **left out**, two: the black background with a dotted cross and the one with a dotted line, which only
 *   the delay screens Help opens when held draw, and Help is what a configuration of ours leaves out, R44.
 *
 * The pattern is section 347's: `describePictures` names each picture of a layout by its content,
 * `buildPictures` draws the rule pictures from `HARMONY_650_PICTURES` alone, `withPictures` puts them where
 * the layout's own sat, and `checkPictures` lays the result out and compares it. Where the bank puts each
 * picture is `placer.ts`'s, section 328, and not this module's: a built picture takes the
 * place of the one it replaces.
 *
 * Arch 14 only, the Harmony 650's colour look of 2026, which the 2026 Harmony 700 compiles share. Read
 * only towards hardware: the result is pieces.
 */
import { type ContainerLayout, type ContainerPiece, layOutContainer, takeApart } from '../../assembly/frame.ts';
import { type Container } from '../../container/gspm.ts';
import { encodeBitmap } from '../../screens/screen.ts';
import { sameBytes } from '../../support/bytes.ts';
import { contentKey } from '../../screens/screencategories.ts';
import {
  PictureError, type BandRow, type IconDrawing, type PictureDrawing, type PictureEntry, pictureRows, withReplacedPictures,
} from '../../drawing/pictures.ts';

/** Full width rows of one colour each, the top bar's shape. */
const solidRows = (colours: readonly number[]): BandRow[] => colours.map((colour) => ({ inset: 0, end: colour, fill: colour }));

/**
 * The bar along the top of every device page, menu page and working screen: sixteen full width rows, each
 * one colour, light at both edges and darkest across rows 7 and 8. Drawn by an opcode 3 copying 128 by 16
 * from its corner. Byte identical on all 22 compiles of the Harmony 600, 650 and 700, section 363.
 */
const TOP_BAR_ROWS: readonly number[] = [
  0xffff, 0xf7be, 0xf79e, 0xef5d, 0xe73c, 0xdf1c, 0xdedb, 0xd6ba,
  0xd6ba, 0xdedb, 0xdefc, 0xe73c, 0xef5d, 0xef7e, 0xf7be, 0xffdf,
];

/**
 * The bar along the bottom, under the bottom word: a whole screen picture drawing only its last sixteen
 * rows, each inset the same from both sides so that the top two corners are rounded; on rows 113 to 119
 * the two end pixels have a colour of their own, on the others the row's. Drawn by an opcode 3 copying the
 * whole screen.
 */
const BOTTOM_BAR_TOP = 112;
const BOTTOM_BAR_ROWS: readonly BandRow[] = [
  { inset: 22, end: 0xffff, fill: 0xffff },
  { inset: 20, end: 0xffff, fill: 0xffdf },
  { inset: 19, end: 0xffdf, fill: 0xf79e },
  { inset: 18, end: 0xf7be, fill: 0xef7d },
  { inset: 17, end: 0xf7be, fill: 0xe73d },
  { inset: 17, end: 0xe73c, fill: 0xe71c },
  { inset: 16, end: 0xf79e, fill: 0xdedb },
  { inset: 16, end: 0xdf1c, fill: 0xd6ba },
  ...[0xd6ba, 0xdedb, 0xdf1c, 0xe73c, 0xef7d, 0xf79e, 0xffdf, 0xffff].map((colour) => ({ inset: 16, end: colour, fill: colour })),
];

/**
 * **Where the sending mark starts on the bottom line**: the programs switching on state variable 17 draw their 12 by
 * 10 patch and mark at 114, 112, right of the bottom bar, whose foot ends at x 111.
 */
export const CORNER_MARK_X = 114;

/**
 * **How many pixels the bottom bar may widen on each side**, for a word on the bottom line wider than the bar holds: as
 * far as its foot can reach without meeting the sending mark, `CORNER_MARK_X`, the bar kept centred under the centred
 * word. Its foot is inset 16 from each side, so 2: the foot then runs from x 14 to 113.
 */
export const BOTTOM_BAR_MOST_WIDENING = (BOTTOM_BAR_ROWS.at(-1) as BandRow).inset - (128 - CORNER_MARK_X);

/**
 * **The bottom bar widened by `widening` pixels on each side**, every row inset that much less, its rounded shape and
 * its colours kept, and `colour` over every pixel where one is given: the bar a word wider than the bar's own patch is
 * drawn over, up to `BOTTOM_BAR_MOST_WIDENING`. Widened by 0 it is the bar itself.
 *
 * @privateRemarks
 * R36.
 */
export function bottomBarDrawing(widening = 0, colour?: number): PictureDrawing {

  if (!Number.isInteger(widening) || widening < 0 || widening > BOTTOM_BAR_MOST_WIDENING) {
    throw new PictureError(`the bottom bar widens by 0 to ${BOTTOM_BAR_MOST_WIDENING} pixels a side, not ${widening}`);
  }

  const rows = BOTTOM_BAR_ROWS.map((row) => ({
    inset: row.inset - widening,
    end: colour ?? row.end,
    fill: colour ?? row.fill,
  }));

  return {
    kind: 'band',
    width: 128,
    height: 128,
    top: BOTTOM_BAR_TOP,
    rows,
  };

}

/**
 * **How far in from each side the bottom bar is drawn on row `y`**, widened by `widening`: undefined above the bar.
 *
 * @privateRemarks
 * R36.
 */
export function bottomBarInsetAt(y: number, widening = 0): number | undefined {

  const row = BOTTOM_BAR_ROWS[y - BOTTOM_BAR_TOP];

  return row === undefined ? undefined : row.inset - widening;

}

/** The plain background's colour, and the patch's that the corner program of a plain screen draws. */
const PLAIN = 0x2945;
/** The colour the curved red background has under the corner mark at 114, 112, and the grey one. */
const RED_CORNER = 0xb944;
const GREY_CORNER = 0x4a49;

/**
 * Every picture a Harmony 650 configuration Logitech compiled holds, by what draws it: the 19 of the 13
 * compiles, section 363. The rule pictures carry their drawing; the others carry only Logitech's content
 * key, which names a picture without holding any of it.
 */
export const HARMONY_650_PICTURES: readonly PictureEntry[] = [
  { name: 'plain background', key: 'e0340d0f8e2849ee', source: 'rule', drawing: { kind: 'fill', width: 128, height: 128, colour: PLAIN } },
  { name: 'top bar', key: 'e247f3ff422472de', source: 'rule', drawing: { kind: 'band', width: 128, height: 16, top: 0, rows: solidRows(TOP_BAR_ROWS) } },
  { name: 'bottom bar', key: '9e81b982b33e2ff5', source: 'rule', drawing: { kind: 'band', width: 128, height: 128, top: BOTTOM_BAR_TOP, rows: BOTTOM_BAR_ROWS } },
  { name: 'corner patch, plain', key: '424d7bff72f96dee', source: 'rule', drawing: { kind: 'fill', width: 12, height: 12, colour: PLAIN } },
  { name: 'corner patch, red', key: '4c42bdc959b5ad48', source: 'rule', drawing: { kind: 'fill', width: 12, height: 10, colour: RED_CORNER } },
  { name: 'corner patch, grey', key: 'c7d320f981025b68', source: 'rule', drawing: { kind: 'fill', width: 12, height: 10, colour: GREY_CORNER } },
  { name: 'device page of one item', key: '0061c06666b425f1', source: 'artwork' },
  { name: 'device page crossed', key: '45888f139bd13f9c', source: 'artwork' },
  { name: 'activity menu of two', key: '711cbbb1a44ca656', source: 'artwork' },
  { name: 'activity menu of one', key: '21bc4747e696eba8', source: 'artwork' },
  { name: 'working screen crossed', key: 'a0d49b45e9df025c', source: 'artwork' },
  { name: 'start up picture', key: 'a2368d93e91ee138', source: 'artwork' },
  { name: 'corner mark', key: 'cb76b8c6387a1e4d', source: 'artwork' },
  { name: 'USB Connected', key: '7e808abe1ed752bb', source: 'artwork' },
  { name: 'Low Battery', key: '7fd39b38ae113d0f', source: 'artwork' },
  { name: 'battery blank screen', key: 'c1ec5d0d18399e44', source: 'artwork' },
  { name: 'upgrade and learn blank screens', key: 'fbc28ca10ff306c4', source: 'artwork' },
  { name: 'delay picker, dotted cross', key: '8a8bd4cfa704a94e', source: 'left out' },
  { name: 'delay screen, dotted line', key: '2bc3fa1bafa5449a', source: 'left out' },
];

/**
 * Where our own picture of each of Logitech's six artwork pictures that is no state's background draws its
 * icon, measured on Logitech's, section 363: the four firmware screen
 * pictures fill the square from 32 to 95 each way, and the corner mark is the whole of its 12 by 10. A fact
 * of the screen's layout; the icon in each place is a choice, `OurPictureChoices`.
 *
 * **The start up picture is ours to place, and it clears a title of two lines.** Logitech's runs from row
 * 32 to 79, under a title of one line; ours did too, and on the bench a title wrapped onto its second line,
 * `Starting Plasma` over `kijken`, touched it, the descender of the `j` in row 31 and the icon from 32. The
 * band no title and no fixed line draws in is rows 33 to 83: a title is at most two lines, the second's
 * 14 high cell at y 19 inked down to row 32 by a descender, and the three fixed lines' ink starts at row
 * 84, two rows into the first one's cell at y 82 (`activityscreen.ts`). So the icon is drawn 42 high and
 * centred in that band: its whole grid square, rows 38 to 79, lies inside it, so any icon chosen clears a
 * title of two lines and the fixed lines whatever the title, rather than being sized per screen. Ours
 * covers rows 38 to 78, five rows clear of both; `test/drawing/icons.test.ts` holds the clearance.
 */
export const OUR_PICTURE_PLACES = {
  'start up picture': { width: 128, height: 128, centre: [64, 59], size: 42, opaque: true },
  'corner mark': { width: 12, height: 10, centre: [6, 5], size: 12, opaque: false },
  'USB Connected': { width: 128, height: 128, centre: [64, 64], size: 64, opaque: true },
  'Low Battery': { width: 128, height: 128, centre: [64, 64], size: 64, opaque: true },
  'battery blank screen': { width: 128, height: 128, centre: [64, 64], size: 64, opaque: true },
  'upgrade and learn blank screens': { width: 128, height: 128, centre: [64, 64], size: 64, opaque: true },
  // The Harmony 700's own: its four charging frames, mode 0 to 3, and the full
  // battery of its battery blank screen, each where Logitech's 700 compiles draw theirs, in the same square.
  'charging 1': { width: 128, height: 128, centre: [64, 64], size: 64, opaque: true },
  'charging 2': { width: 128, height: 128, centre: [64, 64], size: 64, opaque: true },
  'charging 3': { width: 128, height: 128, centre: [64, 64], size: 64, opaque: true },
  'charging 4': { width: 128, height: 128, centre: [64, 64], size: 64, opaque: true },
  'charged': { width: 128, height: 128, centre: [64, 64], size: 64, opaque: true },
} as const satisfies Record<string, { width: number; height: number; centre: readonly [number, number]; size: number; opaque: boolean }>;

export type OurPictureName = keyof typeof OUR_PICTURE_PLACES;

/**
 * The six of ours that replace a picture of Logitech's by its name, which the assembly puts over a Logitech
 * compile's; the Harmony 700's five draw on screens only a configuration of ours holds pictures of ours on.
 */
export const LOGITECH_REPLACED: readonly OurPictureName[] = [
  'start up picture', 'corner mark', 'USB Connected', 'Low Battery', 'battery blank screen', 'upgrade and learn blank screens',
];

/** Which icon each of our pictures draws, and in which colours: a family's choice, `FourSlotChoices.pictures`. */
export interface OurPictureChoices {
  readonly icons: Readonly<Record<OurPictureName, string>>;
  /** The icons' colour. */
  readonly colour: number;
  /** The colour the opaque pictures are filled with, under every text and icon those screens draw. */
  readonly background: number;
}

/** Our pictures drawn and encoded, by the name of Logitech's picture each replaces or, for the Harmony 700's own, by ours. */
export function buildOurPictures(
  choices: OurPictureChoices, names: readonly OurPictureName[] = Object.keys(OUR_PICTURE_PLACES) as OurPictureName[],
): Map<string, Uint8Array> {
  const out = new Map<string, Uint8Array>();
  for (const name of names) {
    const place = OUR_PICTURE_PLACES[name];
    const drawing: IconDrawing = {
      kind: 'icon', width: place.width, height: place.height, icon: choices.icons[name], centre: place.centre, size: place.size,
      colour: choices.colour, ...(place.opaque ? { background: choices.background } : {}),
    };
    out.set(name, encodeBitmap(pictureRows(drawing)));
  }
  return out;
}


/**
 * Our pictures read back: `after` holds the bank of `before` picture for picture, with every one of the six
 * Logitech's artwork drew there now holding exactly the bytes `buildOurPictures` made and every other picture
 * unchanged. Each of the six has to be found, so a donor that lacks one is refused rather than half lettered.
 */
export function checkOurPictures(before: Container, after: Container, ours: ReadonlyMap<string, Uint8Array>): string[] {
  const was = describePictures(takeApart(before));
  const now = takeApart(after).pictures;
  if (now.length !== was.length) throw new PictureError(`the picture bank holds ${now.length} pictures where it held ${was.length}`);
  const placed: string[] = [];
  was.forEach(({ piece, entry }, k) => {
    const mine = entry === undefined ? undefined : ours.get(entry.name);
    const want = mine ?? piece.bytes;
    if (!sameBytes(now[k]!.bytes, want)) {
      throw new PictureError(`picture ${k}${entry === undefined ? '' : `, ${entry.name},`} ${mine === undefined ? 'changed' : 'is not ours'}`);
    }
    if (mine !== undefined) placed.push((entry as PictureEntry).name);
  });
  const missing = [...ours.keys()].filter((name) => !placed.includes(name));
  if (missing.length > 0) throw new PictureError(`the configuration holds no ${missing.join(', ')} to draw ours over`);
  return placed;
}

/** Every rule picture of `entries` drawn and encoded, by name. */
export function buildPictures(entries: readonly PictureEntry[] = HARMONY_650_PICTURES): Map<string, Uint8Array> {
  const out = new Map<string, Uint8Array>();
  for (const entry of entries) {
    if (entry.source !== 'rule') continue;
    if (entry.drawing === undefined) throw new PictureError(`${entry.name} is drawn by rule and states no drawing`);
    out.set(entry.name, encodeBitmap(pictureRows(entry.drawing)));
  }
  return out;
}

/** One picture of a layout, named where `HARMONY_650_PICTURES` knows it. */
export interface DescribedPicture {
  piece: ContainerPiece;
  entry: PictureEntry | undefined;
}

/**
 * Name every picture of a layout's bank by its content key. Reading the bytes decides only which entry a
 * picture is; what `withPictures` writes comes from the entry. A picture no entry knows, as on the Harmony
 * 600 compiles and every Harmony 700 compile, those of 2026 included, is described as `undefined` and kept
 * as it is.
 */
export function describePictures(layout: ContainerLayout, entries: readonly PictureEntry[] = HARMONY_650_PICTURES): DescribedPicture[] {
  if (layout.architecture !== 14) throw new PictureError('the pictures are built for the Harmony 600, 650 and 700 alone');
  const byKey = new Map(entries.map((entry) => [entry.key, entry]));
  return layout.pictures.map((piece) => ({ piece, entry: byKey.get(contentKey(piece.bytes)) }));
}

/**
 * The layout with each rule picture of `described` replaced by its built bytes, every reference to it
 * re-pointed. A picture is a leaf, so a reference names its first byte; one naming another byte of a
 * replaced picture is refused. The input layout is left as it was.
 */
export function withPictures(layout: ContainerLayout, described: readonly DescribedPicture[],
  built: ReadonlyMap<string, Uint8Array> = buildPictures()): ContainerLayout {
  const replace = new Map<ContainerPiece, Uint8Array>();
  for (const { piece, entry } of described) {
    if (entry === undefined) continue;
    const bytes = built.get(entry.name);
    // A rule picture is always built; an artwork one only where `built` brings our own, `buildOurPictures`.
    if (bytes === undefined && entry.source === 'rule') throw new PictureError(`${entry.name} was not built`);
    if (bytes === undefined) continue;
    replace.set(piece, bytes);
  }
  // Every piece fresh, so the input layout keeps its own, and a reference into a replaced picture lands on its
  // replacement: the shared step, `withReplacedPictures`, which the Harmony One's pictures take too.
  return withReplacedPictures(layout, replace);
}

/** What `checkPictures` compared. */
export interface PicturesChecked {
  /** The rule pictures the configuration holds, built and compared, by name. */
  built: string[];
  /** Their bytes. */
  bytes: number;
  /** Pictures kept as the configuration holds them: artwork, left out, or unknown to the entries. */
  kept: number;
}

/**
 * The configuration with its rule pictures built from their drawing: taken apart, described, built, put
 * back, laid out and compared byte for byte, refused at the first difference with the picture it falls in.
 */
export function checkPictures(c: Container, entries: readonly PictureEntry[] = HARMONY_650_PICTURES): PicturesChecked {
  const layout = takeApart(c);
  const described = describePictures(layout, entries);
  const rebuilt = withPictures(layout, described, buildPictures(entries));
  const laid = layOutContainer(rebuilt);
  const out = laid.bytes;
  const length = Math.min(out.length, c.blob.length);
  let at = -1;
  for (let k = 0; k < length; k += 1) if (out[k] !== c.blob[k]) { at = k; break; }
  if (at < 0 && out.length !== c.blob.length) at = length;
  if (at >= 0) {
    // The picture the first difference falls in, by where the rebuilt bank put each one.
    const k = rebuilt.pictures.findIndex((piece) => {
      const from = laid.offsetOf(piece);
      return from !== undefined && at >= from && at < from + piece.bytes.length;
    });
    const name = k < 0 ? 'outside the pictures, where something they name moved' : `in ${described[k]?.entry?.name ?? `picture ${k}`}`;
    throw new PictureError(`the built pictures differ from the configuration's at byte ${at}, ${name}`);
  }
  const built = described.filter((one) => one.entry?.source === 'rule');
  return {
    built: built.map((one) => (one.entry as PictureEntry).name),
    bytes: built.reduce((sum, one) => sum + one.piece.bytes.length, 0),
    kept: described.length - built.length,
  };
}
