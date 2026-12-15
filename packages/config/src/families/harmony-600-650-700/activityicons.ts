/**
 * **An activity's own icon in the list of activities on the Harmony 600, 650, 665 and 700**, `RecipeActivity.icon`: on
 * the activity menu's row, in front of the activity's name, in the colour of the name's letters, the icon and the name
 * centred together on the row as the name alone is. No compile of Logitech's for these remotes draws an activity's
 * icon anywhere, so the look is ours, chosen from a drawing put to the person: the icon's grid square
 * `ACTIVITY_ICON_SIZE` pixels high and `ACTIVITY_ICON_GAP` pixels between it and the name, on a screen 128 pixels wide.
 * The four models draw the same screen in the same letters, so the same numbers serve all four.
 *
 * **What it is on the remote.** A picture of the icon over the pixels of the page's background it covers, so it changes
 * nothing but the icon, drawn by a `SCREEN_DRAW_IMAGE` put in front of the row's label, whose x moves right by the
 * icon and the gap. The firmware draws a picture at any place it is given, as it draws the corner mark at 114, 112.
 *
 * **When.** Last of the steps that draw, after every text has been placed again and the states' colours chosen, since
 * those steps place a menu's label afresh and recolour its background; before the letters are blended, which is
 * blending's own step and reads nothing of an icon. Only the activity menu: no working screen, start up screen or device
 * page shows an activity's icon.
 */
import { Writer } from '../../container/emit.ts';
import { type Container, parse } from '../../container/gspm.ts';
import { modeRecords } from '../../container/sections.ts';
import { relocate } from '../../edit/relocate.ts';
import { activityBindings } from '../../inventory/inventory.ts';
import { iconOverRows, picturesByContent, withBankPictures } from '../../drawing/pictures.ts';
import { contentKey } from '../../screens/screencategories.ts';
import { type FontSet, fontSets, glyphOf } from '../../screens/font.ts';
import { bitmapPixels } from '../../screens/render.ts';
import {
  bitmapAt, bitmapReference, encodeBitmap, SCREEN_DRAW_IMAGE, SCREEN_SELECT_FONT, SCREEN_TEXT_AT, SCREEN_TEXT_INLINE,
  type ScreenInstruction, screenProgram,
} from '../../screens/screen.ts';
import { ComposeError, restamped } from '../../shared/core.ts';
import { textWidth } from '../../shared/spelling.ts';
import { u24 } from '../../support/bytes.ts';
import { fourSlotActivityMenu } from './chrome.ts';
import type { FourSlotChoices } from './choices.ts';
import { FOUR_SLOT_SCREEN_WIDTH } from './geometry.ts';

/** The icon's grid square, in pixels: chosen on the Harmony 650 from a drawing of the list, 14 high. */
export const ACTIVITY_ICON_SIZE = 14;

/**
 * The pixels between the icon's square and the name, chosen with it and then made 2 narrower when the person saw it on
 * the four remotes and found it 1 or 2 too wide. Drawn on the Harmony 650's list, the television and the film icon
 * leave their square's last column blank and the name's first letter its first, so 6 blank columns show between them.
 */
export const ACTIVITY_ICON_GAP = 4;

/**
 * The scans a row of the activity menu is bound by, by the y its label is drawn at: the upper row across the two upper
 * keys beside the screen, scans 8 and 2, label at y 35, and the lower across the two lower ones, scans 9 and 34, label
 * at y 79, `reference/architectures/harmony-600-650-700/compiler.md`, "The activity menu".
 */
const ROW_LABEL_Y: ReadonlyMap<number, number> = new Map([[8, 35], [2, 35], [9, 79], [34, 79]]);

/** Where a row's label is and what it draws, read off its page. */
interface RowLabel {
  /** The label's instruction, a text drawn inline or by reference. */
  readonly label: ScreenInstruction;
  /** The font selected for it, and its glyph codes. */
  readonly font: FontSet;
  readonly codes: readonly number[];
  /** The page's background picture, drawn first at 0, 0. */
  readonly background: number;
}

/** The glyph codes a text instruction draws: inline, or at the address it names, up to the terminating 0. */
function codesOf(c: Container, label: ScreenInstruction): number[] {

  if (label.opcode === SCREEN_TEXT_INLINE) return [...(label.glyphs ?? [])];

  const at = c.blobOffsetOf(u24(label.operands, 2));
  if (at === undefined) throw new ComposeError('a label drawn by reference names nothing in the configuration');
  const codes: number[] = [];
  for (let k = at; k < c.blob.length && c.blob[k] !== 0; k += 1) codes.push(c.blob[k] as number);

  return codes;

}

/** The label of the activity menu's row for `activity`, refused where the menu holds no one row for it. */
function rowLabelOf(c: Container, menu: number, activity: number): RowLabel {

  // The menu's pages by their index among every mode's pages, `modePages`, which a binding names.
  const records = modeRecords(c) ?? [];
  const all = records.flatMap((record) => record.pages);
  const first = records.slice(0, menu).reduce((sum, record) => sum + record.pages.length, 0);
  const count = records[menu]?.pages.length ?? 0;
  const rows = new Set(activityBindings(c)
    .filter((one) => one.activity === activity && one.page >= first && one.page < first + count)
    .map((one) => `${one.page} ${ROW_LABEL_Y.get(one.scan)}`));
  if (rows.size !== 1) throw new ComposeError(`activity ${activity} has ${rows.size} rows on the activity menu, and an icon goes on one`);
  const [page, y] = ([...rows][0] as string).split(' ').map(Number) as [number, number];

  const program = screenProgram(c, (all[page] as { program: number }).program) ?? [];
  const background = program.find((one) => one.opcode === SCREEN_DRAW_IMAGE && one.operands[0] === 0 && one.operands[1] === 0);
  const backgroundAddress = background === undefined ? undefined : bitmapReference(background);
  if (backgroundAddress === undefined) throw new ComposeError(`the activity menu's page ${page} draws no background at 0, 0`);

  let font: number | undefined;
  const labels: { label: ScreenInstruction; font: number | undefined }[] = [];
  for (const one of program) {
    if (one.opcode === SCREEN_SELECT_FONT) font = one.operands[0];
    if ((one.opcode === SCREEN_TEXT_INLINE || one.opcode === SCREEN_TEXT_AT) && one.operands[1] === y) labels.push({ label: one, font });
  }
  if (labels.length !== 1 || labels[0]?.font === undefined) {
    throw new ComposeError(`the activity menu's page ${page} draws ${labels.length} labels at y ${y}, and a row has one`);
  }
  const set = fontSets(c)?.[labels[0].font];
  if (set === undefined) throw new ComposeError(`the activity menu's label font ${labels[0].font} is not in the configuration`);

  return { label: labels[0].label, font: set, codes: codesOf(c, labels[0].label), background: backgroundAddress };

}

/**
 * The colour of a label's letters: its glyphs' one colour, or where they hold two, the one that is not the letters'
 * shadow, `FourSlotChoices.letterInks`. Read before the letters are blended, when every glyph holds those colours alone.
 */
function inkOf(c: Container, row: RowLabel, inks: FourSlotChoices['letterInks']): number {

  const colours = new Set(row.codes.flatMap((code) => (glyphOf(c, row.font, code)?.rows ?? [])
    .flatMap((line) => line.flatMap((pixel) => (pixel === undefined ? [] : [pixel])))));
  const ink = [...colours].filter((one) => one !== inks.shadow || colours.size === 1);
  if (ink.length !== 1) throw new ComposeError(`an activity menu label is drawn in ${colours.size} colours, and its ink is not one of them alone`);

  return ink[0] as number;

}

/**
 * **The activity menu with each activity's own icon in front of its name**, `icons` by the activity's value on the
 * counter. Each icon is a picture of the background under it with the icon blended in the label's ink, put in the
 * picture bank once per look, and drawn by an instruction inserted in front of the row's label, whose x moves to keep
 * the two centred together. Refused where the menu does not read as the activity menu with one row per activity.
 */
export function withActivityMenuIcons(
  c: Container,
  icons: ReadonlyMap<number, string>,
  inks: FourSlotChoices['letterInks'],
): Container {

  let current = c;

  for (const [activity, icon] of icons) {

    const menu = fourSlotActivityMenu(current);
    if (menu === undefined) throw new ComposeError('the configuration holds no activity menu to draw an icon on');
    const row = rowLabelOf(current, menu, activity);

    // The icon and the name centred together, as the name alone is centred, `floor((width - w) / 2)`.
    const width = ACTIVITY_ICON_SIZE + ACTIVITY_ICON_GAP + textWidth(current, row.font, row.codes);
    const iconX = Math.floor((FOUR_SLOT_SCREEN_WIDTH - width) / 2);
    const labelX = iconX + ACTIVITY_ICON_SIZE + ACTIVITY_ICON_GAP;
    const labelY = row.label.operands[1] as number;
    const iconY = labelY + Math.floor((row.font.height - ACTIVITY_ICON_SIZE) / 2);
    if (iconX < 0) throw new ComposeError(`activity ${activity}'s name and icon are ${width} pixels wide, and a row holds ${FOUR_SLOT_SCREEN_WIDTH}`);

    // The background's pixels under the icon, with the icon blended into them.
    const background = bitmapAt(current, row.background);
    const pixels = background === undefined ? undefined : bitmapPixels(current, background);
    const under = Array.from({ length: ACTIVITY_ICON_SIZE }, (_, y) => Array.from(
      { length: ACTIVITY_ICON_SIZE },
      (__, x) => pixels?.[iconY + y]?.[iconX + x],
    ));
    if (under.some((line) => line.some((pixel) => pixel === undefined))) {
      throw new ComposeError(`the activity menu's background does not cover activity ${activity}'s icon`);
    }
    const picture = encodeBitmap(iconOverRows(
      under,
      0,
      0,
      ACTIVITY_ICON_SIZE,
      ACTIVITY_ICON_SIZE,
      icon,
      ACTIVITY_ICON_SIZE,
      inkOf(current, row, inks),
    ));

    // The picture in the bank, then the draw put in front of the label, whose x moves; the label's own place moves up by
    // the draw's six bytes, which the relocation rewrites every pointer for, and the picture is found again after it.
    current = withBankPictures(current, [picture]).container;
    const again = rowLabelOf(current, menu, activity);
    const draw = 1 + 2 + 3;
    current = parse(relocate(current, again.label.start, draw).bytes);
    const address = picturesByContent(current).get(contentKey(picture))?.[0];
    if (address === undefined) throw new ComposeError(`activity ${activity}'s icon does not read back from the picture bank`);
    const bytes = current.blob.slice();
    bytes.set([SCREEN_DRAW_IMAGE, iconX, iconY, ...new Writer(3).u24(address).bytes], again.label.start);
    bytes[again.label.start + draw + 1] = labelX;
    current = parse(restamped(bytes));

  }

  return current;

}
