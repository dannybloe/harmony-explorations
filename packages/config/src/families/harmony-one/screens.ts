/**
 * The Harmony One's screens: a device's page, a row on the activity menu and an activity's working
 * screen, each the One's half of a composer `compose.ts` dispatches through the family registry. Plan
 * 007's One family, cut out of `compose.ts` unchanged.
 */
import type { WithChoices } from '../family.ts';
import { ONE_CHOICES, type OneChoices } from './choices.ts';
import { STATE_WRITE_BASE } from '../../container/actions.ts';
import { u24 } from '../../support/bytes.ts';
import { Writer } from '../../container/emit.ts';
import {
  DEVICE_PAGE_SLOTS, DEVICE_ROW_FONT, MENU_EDGE_SCANS, MENU_ICON_OFFSET, MENU_LABEL_WIDTH, MENU_LABEL_X, MENU_ROW1_BG,
  MENU_ROW1_LABEL_Y, MENU_ROW_PITCH, MODE_TITLE_WIDTH, MODE_TITLE_X, paginate, pictureDrawnAt, withHitPage,
} from './menus.ts';
import { type FontSet, fontSets } from '../../screens/font.ts';
import { ACTION_LIST_TABLE_SLOT, archSlot, Container, type Instruction, parse, SCAN_MASK } from '../../container/gspm.ts';
import {
  activityBindings, activityNames, activityScreens, type ActivityScreens, BEEP_OPCODE, ENTER_MODE, SCREEN_ITEM_BEEP,
  SELECT_BINDING_SET, SELECT_BINDING_SET_MASK,
} from '../../inventory/inventory.ts';
import { relocate } from '../../edit/relocate.ts';
import {
  bitmapAt, SCREEN_CALL, SCREEN_DRAW_IMAGE, SCREEN_END, SCREEN_QUEUE_INSTRUCTION, SCREEN_RETURN, SCREEN_SELECT_FONT,
  SCREEN_TEXT_AT, SCREEN_TEXT_INLINE, screenProgram,
} from '../../screens/screen.ts';
import {
  ACTION_LIST_INDEX_OPCODE, HANDLER_TAG_ENTER, handlerSets, type ModePage, modePages, type ModeRecord, modeRecords,
  modeTable, pageListCopies, type TaggedEntry, taggedList, taggedListPools,
} from '../../container/sections.ts';
import { SILENT_WRITE } from '../../shared/activities.ts';
import { ComposeError, restamped } from '../../shared/core.ts';
import { appendTableEntries } from '../../shared/infrared.ts';
import {
  ACTIVITY_MENU_MARKER_VALUE, appendValueMapCase, type ComposeActivityRowOptions, type ComposeActivityScreenOptions,
  type ComposedActivityRow, type ComposedActivityScreen, type ComposedScreen, type ComposeRow, type ComposeScreenOptions,
  type ComposeScreenRow, deviceListMenus, isSubscreenRow, type ScreenOfRows, screensOfRows,
} from '../../shared/menus.ts';
import { codesFor, fontThatSpells, headerOf, textWidth } from '../../shared/spelling.ts';
import { longestCut, noteCutName } from '../../shared/cutnames.ts';
import { padFontOf, ONE_PAD_WIDTH, type OneLabelLine, oneLabelLength, oneLabelLines } from './labels.ts';
import { type TouchArea, type TouchPage, touchPages } from '../../container/tables.ts';
import { characterMap } from '../../screens/text.ts';
import { EDGE_CODES, LIST_ROW_PITCH, PANEL_LEFT, touchOwner, touchPageOf } from '../../inventory/touch.ts';
import { activityRowFont, buildOneActivityScreens } from './activityscreen.ts';
import { type ComposedPad, firstDevicePageFonts, oneDeviceModes, withOneDevicePage } from './devicepages.ts';
import { oneDeviceLists, withOneDeviceListRow } from './devicelists.ts';
import { activityPadBox } from './activitypictures.ts';
import { activityPadBehind } from './activityscreen.ts';
import { oneOpeningInstruction } from './start.ts';
import { picturesByContent } from '../../drawing/pictures.ts';
import { contentKey } from '../../screens/screencategories.ts';

/**
 * The Harmony One's half of `composeDeviceScreen`, whose docstring describes it.
 *
 * **The device's pages are built, not copied**: the mode, its own key map,
 * its pages, their lists and copies and its hit pages come out of the One family's device page template,
 * `withOneDevicePage` in `devicepages.ts`, numbered from the configuration's own device modes, in Logitech's shape
 * with our look's one difference, a font select before every pad. Before that this composer drew the chrome off
 * the configuration's bar, copied the keys below the screen and their words off an existing device page, shared
 * that page's handler lists and named one hit page of six pads for every page.
 *
 * **The device lists are built too**: every list is described and built again
 * with the device's row at its end, `withOneDeviceListRow` in `devicelists.ts`, in place of a row appended to each
 * list's last page, a list every row shared and a new page where the last was full.
 *
 * **A row may open a subscreen**: each subscreen is a mode of its own after the device's, in the order
 * `screensOfRows` gives them, built by the same template with the device's key map, titled with its own name, the pad
 * opening it clicking and entering its mode and its left key below the screen clicking and entering the screen above,
 * drawn with `<` and that screen's name, as Logitech's favourites page on the One opens from a touch and goes back from
 * that key, `reference/architectures/harmony-one/compiler.md`, "A touch button that opens another screen". Entered
 * plainly both ways, it keeps nothing on the remote, and every entry opens on the first page,
 * `reference/config-format/modes-and-keys.md`, "Entering a mode". The device's row goes on the device lists before
 * its subscreens are built, so each is built with the device's pages it hangs under.
 */
export function composeOneDeviceScreen(
  c: Container, label: string, rows: readonly ComposeScreenRow[], options: WithChoices<ComposeScreenOptions, OneChoices> = {},
): ComposedScreen {
  if (rows.length === 0) throw new ComposeError('a device page has at least one row');
  const screens = screensOfRows(rows);
  // A pad clicks and calls its command, as every pad of Logitech's One device pages does, 3545 of 3545 over
  // nineteen compiles: the template builds that list, so the command is what a row names. A
  // row handed a list that clicks already, the click and a call, names the list it calls; any other list opening
  // with the click would click twice and is refused.
  const lists = c.actionLists() ?? [];
  const commandOf = (row: ComposeRow): number => {
    const body = lists[row.list];
    if (body?.[0]?.opcode !== BEEP_OPCODE) return row.list;
    const call = body[1];
    if (body.length !== 2 || call?.opcode !== ACTION_LIST_INDEX_OPCODE) throw new ComposeError(`${row.label}'s list clicks and does more than call its command`);
    return call.operand;
  };
  const map = characterMap(c);
  if (map === undefined) throw new ComposeError('the config draws no text this can spell from');
  const sets = fontSets(c) ?? [];
  // The pads are drawn in the font the configuration's own device pages draw theirs in. Where no
  // device page is found there is nothing to read it off, and a guess is refused: on Logitech's compile of a
  // Samsung test device, whose keys send nothing `deviceModeMaps` counts, font 9 is another subset of
  // letters than the font 7 its pads are drawn in, and cannot spell `Mode`.
  // On a configuration holding no device page at all, the empty One, the first device's pads are drawn in the font
  // the fixed screens draw their items in, which is the device pages' pad font on every compile holding both,
  // `firstDevicePageFonts`.
  const padFont = padFontOf(c) ?? (oneDeviceModes(c).length === 0 ? firstDevicePageFonts(c).row : undefined);
  if (padFont === undefined) throw new ComposeError('no device page shows which font a pad is drawn in');
  const rowSet = sets[padFont];
  if (rowSet === undefined) throw new ComposeError('the config does not carry the fonts the layout uses');
  // The menus and the new mode's index first, which a subscreen's mode is numbered from.
  const table = modeTable(c);
  if (table === undefined) throw new ComposeError('base slot 6 states no table');
  const mode = table.addresses.length;
  // Every label laid out now, against the container its font set was read from: the lines are the content's, so no
  // insertion below changes them, and the template places them by the same rule. A row opening a subscreen is drawn
  // with the subscreen's name and enters its mode, the screen's place in `screens` after the device's.
  const padsOf = (screen: ScreenOfRows): ComposedPad[] => screen.rows.map((row, k) => {
    const [x, y] = DEVICE_PAGE_SLOTS[k % DEVICE_PAGE_SLOTS.length] as readonly [number, number];
    const lines = oneLabelLines(c, map, rowSet, padFont, row.label, { x, y }).map((line) => line.text);
    return 'opens' in row ? { lines, opens: mode + row.opens } : { lines, command: commandOf(row) };
  });
  const pads = screens.map(padsOf);

  // The menus and the new mode's index, refused before anything moves. The device lists are found by their rows,
  // `deviceListMenus`; a configuration with no device has no row to find them by, and its lists are found by their
  // title, `oneDeviceLists`, as the empty One's are. The rows' marker is read only where there are rows, since the
  // lists are built again with the device's row.
  const found = deviceListMenus(c);
  const menus = found.menus.length > 0 ? found.menus : oneDeviceLists(c).map((one) => one.mode);
  if (menus.length === 0 || (found.menus.length > 0 && found.marker === undefined)) {
    throw new ComposeError('no device list menu found to grow');
  }

  // 1. The mode, its pages, their lists, copies and hit pages, built by the device page template. The key map is
  // `compiled.keys`, a list per scan, every other key bound to nothing, the device's own map.
  const keys = options.compiled?.keys ?? new Map<number, number>();
  const choices = options.choices ?? ONE_CHOICES;
  let current = withOneDevicePage(c, mode, label, pads[0] as ComposedPad[], keys, choices);

  // 2. A row on every device list, by building the lists again, `withOneDeviceListRow`:
  // each row runs a list of its own, click, enter the mode, mark device mode, as on Logitech's lists, section
  // 424, and a list whose last page was full gains a page. Appending a row to each list's last page with one list
  // every row shared, as this step once did, left the lists in a shape no compile of Logitech's has.
  const pagesBefore = menus.map((menu) => modeRecords(current)?.[menu]?.pages.length ?? 0);
  const rowList = (current.actionLists() ?? []).length;
  current = withOneDeviceListRow(current, mode, label, options.iconLike, choices);
  const pagesAdded = menus.filter((menu, k) => (modeRecords(current)?.[menu]?.pages.length ?? 0) > (pagesBefore[k] as number));

  // 3. Each subscreen, a mode after the device's in the order of `screensOfRows`, with the device's key map, its way
  // back drawn with `<` and the name of the screen it returns to: the device's for one its own screen opens, and the
  // subscreen's above for one opened from another.
  const names = screens.map((screen, s) => (s === 0 ? label : screen.name as string));
  screens.forEach((screen, s) => {
    if (s === 0) return;
    const from = screen.from as number;
    const back = { name: names[from] as string, mode: mode + from };
    const colour = screen.colour === undefined ? {} : { colour: screen.colour };
    current = withOneDevicePage(current, mode + s, names[s] as string, pads[s] as ComposedPad[], keys, choices, { owner: label, back, ...colour });
  });
  const subscreens = screens.slice(1).map((_, s) => mode + 1 + s);

  return {
    bytes: restamped(current.blob),
    mode,
    menus,
    rowList,
    pagesAdded,
    ...(subscreens.length === 0 ? {} : { subscreens }),
  };
}

/**
 * The activity menu's own page layout, measured on four Harmony One configurations, and **it is not the device
 * list's**.
 *
 * That was the composer's first assumption and it was wrong. A device list page offers three row
 * rectangles, **one** bottom key and the two rectangles beside the display; an activity menu page
 * offers up to three rows, **two** bottom keys and the same two beside it. So the two menus share a
 * pixel grid and nothing else, and the device list's page builder correctly refused an activity page as a
 * layout it did not know.
 *
 * **The difference is which of the two physical bottom buttons the page enables**, and that is the
 * whole of it: a device list page carries a rectangle for the left one only, 29 of 29, where an
 * activity menu page carries both, 6 of 6. Neither carries a page flip, because a Harmony One turns
 * pages with the buttons beside the display and no page binds those, 0 of 778.
 *
 * Three rows, at these panel coordinates, identical on all four configurations: the same rectangle
 * stepped down by `ACTIVITY_ROW_PITCH`, with the top row first. The bottom keys sit at `y` 271 and
 * the edges at 1400, neither of which this composer ever writes.
 */
const ACTIVITY_ROWS = 3;

/**
 * The rows' panel pitch and their left edge, both **already derived** and imported rather than
 * measured again here: a hit rectangle's `LIST_ROW_PITCH` and a screen program's `SCREEN_ROW_PITCH` are one
 * distance measured in two units. That the activity menu's rows sit on that same grid is checked over eleven rows.
 */
const ACTIVITY_ROW_PITCH = LIST_ROW_PITCH;

const ACTIVITY_ROW_LEFT = PANEL_LEFT;

/**
 * A hit page numbers its areas **by position**: the first is scan 48, the second 49, and so on, with
 * the two edges carrying 46 and 47 wherever they sit. That is why which scan is which row differs
 * per page, and it is what makes a row safe to append: a new area added after the last
 * content one takes the next unused scan and moves nobody else's.
 */
const MENU_FIRST_SCAN = 48;

/** One activity menu page as this composer needs to see it: its rows, its keys and its edges. */
interface ActivityPageLayout {
  /** The row rectangles, top of the screen first, which is descending panel `y`. */
  rows: TouchArea[];
  /** Everything else the page offers except the two edges, in stored order. */
  keys: TouchArea[];
  edges: TouchArea[];
  /** The areas in stored order, which is what assigns the scan codes. */
  content: TouchArea[];
}

/**
 * Read a page's hit rectangles as an activity menu layout, or undefined where it is not one.
 *
 * A row is recognised by **geometry against the page's own widest rectangle**, rather than by scan
 * code, because the scan is positional and varies per page: on one configuration the three rows are
 * scans 50, 51 and 52 on the first page and 48, 49 and 50 on the second. The rows are the areas
 * sharing the widest one's `x`, `width` and `height`, which separates them from the two bottom keys,
 * that being half width and taller, and from the edges, that being narrow and tall.
 */
function activityPageLayout(page: TouchPage): ActivityPageLayout | undefined {
  const edges = page.areas.filter((area) => area.code === MENU_EDGE_SCANS[0]
    || area.code === MENU_EDGE_SCANS[1]);
  if (edges.length !== 2) return undefined;
  const content = page.areas.filter((area) => !edges.includes(area));
  if (content.length === 0) return undefined;
  // The widest content rectangle is a row: a row spans the list, a bottom key spans half of it.
  const widest = content.reduce((a, b) => (b.width > a.width ? b : a));
  const isRow = (area: TouchArea): boolean => area.x === widest.x && area.width === widest.width
    && area.height === widest.height;
  const rows = content.filter(isRow).sort((a, b) => b.y - a.y);
  const keys = content.filter((area) => !isRow(area));
  if (rows.length === 0 || rows.length > ACTIVITY_ROWS) return undefined;
  // The rows must sit on the grid, so a page whose wide rectangles are something else is refused
  // rather than grown into a fourth row nothing draws.
  const top = rows[0] as TouchArea;
  if (!rows.every((area, k) => area.y === top.y - ACTIVITY_ROW_PITCH * k)) return undefined;
  // And a row starts at the panel's own left edge, which is what separates it from any other wide
  // rectangle a page might carry. Eleven of eleven rows across four configurations.
  if (top.x !== ACTIVITY_ROW_LEFT) return undefined;
  return { rows, keys, edges, content };
}

/** Where the activity menu's two bottom keys sit, in the panel's coordinates: `y` 271 on every page. */
const ACTIVITY_BOTTOM_KEY_Y = 271;

/**
 * The first row of an activity menu, its area on the touch panel: every first row of the fifteen Harmony One
 * compiles with an activity is this rectangle. Read off a page's rows wherever it has
 * one; this is for the page that has none.
 */
const FIRST_ROW_AREA = { x: 1257, width: 2600, y: 3016, height: 807 } as const;

/**
 * An activity menu page with no row yet, as `activityPageLayout` would read it: the two bottom keys and the
 * two edges, which is what the Harmony One's compiles with no activity offer, 4 of 4. Undefined for any
 * other page.
 */
function emptyActivityPageLayout(page: TouchPage): ActivityPageLayout | undefined {
  const edges = page.areas.filter((area) => area.code === MENU_EDGE_SCANS[0] || area.code === MENU_EDGE_SCANS[1]);
  const content = page.areas.filter((area) => !edges.includes(area));
  if (edges.length !== 2 || content.length === 0 || content.some((area) => area.y !== ACTIVITY_BOTTOM_KEY_Y)) return undefined;
  return { rows: [], keys: content, edges, content };
}

/**
 * The icon an activity menu row draws, for the row labelled `iconLike`, so a new television activity
 * wears the television icon the configuration already carries.
 *
 * **The rank comes from where the label is drawn and never from the scan code**, which is the whole
 * difference from `menuIconLike` beside it: that one computes `scan - 48`, correct for a device list
 * page whose rows are the lowest scans, and wrong here because an activity page's scan codes are
 * positions in its hit page. `activityNames` states the label's own pixel position, and
 * a row's label and its background sit one row pitch apart per rank, so the rank divides out.
 */
function activityRowIcon(c: Container, iconLike: string): number {
  const { program, rank } = activityRowPlace(c, iconLike);
  return activityRowIconAt(c, program, rank, iconLike);
}

/** Where the row labelled `iconLike` is: the program of its page, and its rank on that page. */
function activityRowPlace(c: Container, iconLike: string): { program: number; rank: number } {
  const named = activityNames(c).filter((one) => one.name === iconLike && one.at !== undefined);
  if (named.length !== 1) {
    throw new ComposeError(
      `${named.length} activity menu rows are labelled ${iconLike}, so there is no one icon to copy`);
  }
  const at = (named[0] as { at: { x: number; y: number } }).at;
  const rank = (at.y - MENU_ROW1_LABEL_Y) / MENU_ROW_PITCH;
  if (!Number.isInteger(rank) || rank < 0 || rank >= ACTIVITY_ROWS) {
    throw new ComposeError(`the row labelled ${iconLike} is drawn at y ${at.y}, off the row grid`);
  }
  const page = modePages(c)[(named[0] as { page: number }).page];
  if (page === undefined) throw new ComposeError(`the row labelled ${iconLike} has no page`);
  return { program: page.program, rank };
}

/** The icon a row at `rank` of the page whose program is `program` draws. */
function activityRowIconAt(c: Container, program: number, rank: number, iconLike: string): number {
  const icon = pictureDrawnAt(c, program,
    MENU_ROW1_BG[0] + MENU_ICON_OFFSET[0], MENU_ROW1_BG[1] + MENU_ICON_OFFSET[1] + MENU_ROW_PITCH * rank);
  if (icon === undefined) {
    throw new ComposeError(`the row labelled ${iconLike} draws no icon at rank ${rank}`);
  }
  return icon;
}

/**
 * The Harmony One's half of `composeActivityMenuRow`, after the shared prelude has found the menu and
 * its marker: one row on the menu's last page, a page added when it is full.
 */
export function composeOneActivityRow(
  c: Container, label: string, set: number, menu: number, marker: Instruction,
  options: WithChoices<ComposeActivityRowOptions, OneChoices>,
): ComposedActivityRow {

  let current = c;
  const recordOf = (): ModeRecord => {
    const record = modeRecords(current)?.[menu];
    if (record === undefined) throw new ComposeError(`the activity menu stopped reading`);
    return record;
  };
  const pageIndexOf = (): number => recordOf().pages.length - 1;
  const pageOf = (): ModePage => {
    const page = recordOf().pages.at(-1);
    if (page === undefined) throw new ComposeError('the activity menu has no page');
    return page;
  };

  // The layout, and the one refusal that decides whether this can run at all.
  const startPage = touchPageOf(current, pageOf()) ?? { address: 0, areas: [], start: 0, length: 0 };
  // The empty page first: its wider bottom key would otherwise read as a row.
  const startLayout = emptyActivityPageLayout(startPage) ?? activityPageLayout(startPage);
  if (startLayout === undefined) {
    throw new ComposeError("the activity menu's last page is not a row layout this knows");
  }
  // A full last page gets a new page after it, `composeActivityMenuPage`, and the label's font is then
  // read off the last row of the full page, which is what `rank` names below.
  const full = startLayout.rows.length >= ACTIVITY_ROWS;
  const rank = full ? ACTIVITY_ROWS : startLayout.rows.length;
  const scan = MENU_FIRST_SCAN + startLayout.content.length;

  // The label is spelled before anything moves, so an unspellable name refuses with the container
  // untouched rather than half grown.
  const startProgram = screenProgram(current, pageOf().program) ?? [];
  const rowFontOf = (program: readonly { opcode: number; operands: Uint8Array }[]): number => {
    // The font in effect where the **last row's** label is drawn, which is the font this row wants.
    // Read rather than tabulated: the corpus draws its rows in font 6, 7 and 10 across four configs.
    let font: number | undefined;
    for (const one of program) {
      if (one.opcode === SCREEN_SELECT_FONT) font = one.operands[0];
      if ((one.opcode === SCREEN_TEXT_AT || one.opcode === SCREEN_TEXT_INLINE)
          && one.operands[0] === MENU_LABEL_X
          && one.operands[1] === MENU_ROW1_LABEL_Y + MENU_ROW_PITCH * (rank - 1)) {
        if (font === undefined) break;
        return font;
      }
    }
    throw new ComposeError("the activity menu's page draws no row label this can copy a font from");
  };
  const map = characterMap(current);
  if (map === undefined) throw new ComposeError('the config carries no character map');
  // This composer copies the first row's pictures, so a menu with no row is refused. A row in our pictures, which
  // the activity's type gives, is not added here: the family builds the whole menu again for it,
  // `withOneActivityMenuRow` in `activitymenu.ts`, rather than this composer drawing
  // our row box and icon and appending the row as it appends one copied.
  if (startLayout.rows.length === 0) {
    throw new ComposeError('the activity menu has no row to copy a picture from, and no type to draw one for');
  }
  const rowFont = fontThatSpells(current, map, label, rowFontOf(startProgram));
  const fontSet = (fontSets(current) ?? [])[rowFont];
  if (fontSet === undefined) {
    throw new ComposeError('the config does not carry the font the activity menu draws its rows in');
  }
  const labelCodes = codesFor(map, current, fontSet, label, rowFont);

  // 1. The row's action list: beep, select the activity's keypad map, clear the device mode marker.
  // The marker's **variable** is read off the config and only its value is ours, since which
  // variable it is differs per configuration.
  const actionSlot = archSlot(12, ACTION_LIST_TABLE_SLOT);
  const actionTable = current.pointerArrayAt(actionSlot);
  if (actionTable === undefined) throw new ComposeError('base slot 10 does not read as a table');
  const rowList = actionTable.values.length;
  const rowBytes = new Writer(1 + 3 * 3).u8(3)
    .u16(SCREEN_ITEM_BEEP.operand).u8(SCREEN_ITEM_BEEP.opcode)
    .u16(SELECT_BINDING_SET_MASK | set).u8(SELECT_BINDING_SET)
    .u16(ACTIVITY_MENU_MARKER_VALUE).u8(marker.opcode);
  const rowAt = actionTable.start;
  const rowHole = relocate(current, rowAt, rowBytes.bytes.length);
  rowHole.bytes.set(rowBytes.bytes, rowAt);
  current = parse(appendTableEntries(
    parse(rowHole.bytes), actionSlot, [current.flashBase + rowAt]));

  if (full) {
    const paged = composeActivityMenuPage(current, menu, rowList, rowFont, labelCodes, options.iconLike);
    current = paged.container;
    return {
      bytes: restamped(current.blob), menu, page: pageIndexOf(), rowList, scan: paged.scan,
      scans: [paged.scan], rowLists: 1,
    };
  }

  // 2. The hit page, one rectangle wider. An existing page with exactly this geometry is reused
  // where the config has one, which is what the corpus's own three row pages are; otherwise one is
  // composed through `withHitPage`, pointer first so the census sees the slot.
  current = withActivityHitPage(current, menu, rank);

  // 3. The binding, in the page's list and in its pool copy. The copy grows first, because it sits
  // below the original and growing it moves the original.
  const growList = (listStart: number, entries: number): void => {
    const at = listStart + 1 + 4 * entries;
    const hole = relocate(current, at, 4);
    hole.bytes.set(
      new Writer(4).u8(0x80 | scan).u16(rowList).u8(ACTION_LIST_INDEX_OPCODE).bytes, at);
    hole.bytes[listStart] = entries + 1;
    current = parse(hole.bytes);
  };
  const listNow = taggedList(current, pageOf().list);
  if (listNow === undefined || listNow.wide) {
    throw new ComposeError("the activity menu's page list is not the narrow form the corpus uses");
  }
  const entries = listNow.entries.length;
  const pageIndex = modePages(current).findIndex((one) => one.address === pageOf().address);
  const copyOff = pageListCopies(current)[pageIndex];
  if (copyOff === undefined) throw new ComposeError("the activity menu's page has no pool copy");
  growList(copyOff, entries);
  const listOff = current.blobOffsetOf(pageOf().list);
  if (listOff === undefined) throw new ComposeError("the activity menu's page list moved out of reach");
  growList(listOff, entries);

  // 4. The drawing: the row's background, its icon, the font and the label, inserted where the
  // program's closing instruction begins, so the close slides up and every address the census
  // states is restamped with it. The background and icon are read here, after the three grows
  // above moved them: an address read before an insertion below it is stale by that insertion.
  const firstProgram = recordOf().pages[0]?.program;
  if (firstProgram === undefined) throw new ComposeError('the activity menu has no first page');
  const bg = pictureDrawnAt(current, firstProgram, ...MENU_ROW1_BG);
  const icon = options.iconLike === undefined
    ? pictureDrawnAt(current, firstProgram,
      MENU_ROW1_BG[0] + MENU_ICON_OFFSET[0], MENU_ROW1_BG[1] + MENU_ICON_OFFSET[1])
    : activityRowIcon(current, options.iconLike);
  if (bg === undefined || icon === undefined) {
    throw new ComposeError("the activity menu's first page draws no row this can copy");
  }
  const program = screenProgram(current, pageOf().program);
  const closing = program?.at(-1);
  if (program === undefined || closing === undefined || closing.opcode !== SCREEN_END) {
    throw new ComposeError("the activity menu's page program does not end the way the corpus ends one");
  }
  const bgY = MENU_ROW1_BG[1] + MENU_ROW_PITCH * rank;
  const drawn = new Writer(6 + 6 + 2 + 3 + labelCodes.length + 1);
  // These bytes are written after the hole's position is known, so anything sitting at or above it
  // is shifted here rather than by the census, exactly as the device list's row growth does.
  const shift = (address: number): number =>
    address + (address >= current.flashBase + closing.start ? drawn.bytes.length : 0);
  drawn.u8(SCREEN_DRAW_IMAGE).u8(MENU_ROW1_BG[0]).u8(bgY).u24(shift(bg));
  drawn.u8(SCREEN_DRAW_IMAGE).u8(MENU_ROW1_BG[0] + MENU_ICON_OFFSET[0]).u8(bgY + MENU_ICON_OFFSET[1])
    .u24(shift(icon));
  drawn.u8(SCREEN_SELECT_FONT).u8(rowFont);
  drawn.u8(SCREEN_TEXT_INLINE).u8(MENU_LABEL_X).u8(MENU_ROW1_LABEL_Y + MENU_ROW_PITCH * rank);
  labelCodes.forEach((code) => drawn.u8(code));
  drawn.u8(0);
  const programHole = relocate(current, closing.start, drawn.bytes.length);
  programHole.bytes.set(drawn.bytes, closing.start);
  current = parse(programHole.bytes);

  return { bytes: restamped(current.blob), menu, page: pageIndexOf(), rowList, scan, scans: [scan], rowLists: 1 };
}

/**
 * Add a one row page to the activity menu, whose last page is full, and put the row on it: the
 * Harmony One's counterpart of the device list's page builder.
 *
 * **A separate builder from the device list's**, because the page is not the same page:
 * an activity menu page offers two bottom keys where a device list page offers one, and draws their
 * labels itself. What the two share are steps: `withHitPage` for the rectangles and `paginate` for
 * the counter, the header's total and the page turn keys. Four insertions, each leaving the container
 * parseable, in this order and for these reasons:
 *
 * 1. a hit page offering the full page's two bottom keys and its top row, in their stored order, so
 *    the keys keep their scans and the row takes the next one, which is Logitech's own one row page;
 * 2. the page list, row first and then the keys bound as the last page binds them, and its pool copy
 *    right after the last page's, since the copies pair with the pages positionally;
 * 3. three bytes in the mode entry for the page's pointer, a placeholder until the record exists;
 * 4. the block after the last page record: the program, which calls the menu's header, draws the two
 *    key labels the first page draws and then the row, and the page record.
 */
function composeActivityMenuPage(
  start: Container, menu: number, rowList: number, rowFont: number, labelCodes: readonly number[],
  iconLike: string | undefined,
): { container: Container; scan: number } {
  let current = start;
  const recordOf = (): ModeRecord => {
    const record = modeRecords(current)?.[menu];
    if (record === undefined) throw new ComposeError('the activity menu stopped reading');
    return record;
  };
  const last = recordOf().pages.at(-1);
  const lastTouch = last === undefined ? undefined : touchPageOf(current, last);
  const layout = lastTouch === undefined ? undefined : activityPageLayout(lastTouch);
  // Which of this menu's pages and which rank the row `iconLike` names, read now: once the new page's
  // record is counted and its pointer is still a placeholder, `activityNames` no longer reads the
  // menu, which is how a tenth activity on the spare Harmony One was refused. The page is found again
  // by its index in the record, since every insertion below moves its program.
  const iconRow = iconLike === undefined ? undefined : (() => {
    const place = activityRowPlace(current, iconLike);
    const index = recordOf().pages.findIndex((page) => page.program === place.program);
    if (index < 0) throw new ComposeError(`the row labelled ${iconLike} is not on the activity menu`);
    return { index, rank: place.rank };
  })();
  if (last === undefined || layout === undefined) {
    throw new ComposeError("the activity menu's last page is not a row layout this knows");
  }

  // 1. The rectangles: the last page's content in stored order with every row but the top one left
  // out, then the two edges. The codes are positional, so the keys keep theirs where they come first.
  const top = layout.rows[0] as TouchArea;
  const kept = layout.content.filter((area) => !layout.rows.includes(area) || area === top);
  const wanted = [...kept, ...layout.edges].map((area, k) =>
    [k < kept.length ? MENU_FIRST_SCAN + k : MENU_EDGE_SCANS[k - kept.length] as number, area] as const);
  const scan = MENU_FIRST_SCAN + kept.indexOf(top);
  const hitPage = withHitPage(current, wanted);
  current = hitPage.container;

  // 2. The list: the row, then each key bound to what the last page binds it to, under its new scan.
  // The page is read again, since step 1 may have moved every list above the hit map.
  const lastMoved = recordOf().pages.at(-1);
  const lastList = lastMoved === undefined ? undefined : taggedList(current, lastMoved.list);
  if (lastList === undefined || lastList.wide) {
    throw new ComposeError("the activity menu's page list is not the narrow form the corpus uses");
  }
  const keyEntries = layout.keys.map((key) => {
    const bound = lastList.entries.filter((entry) => (entry.tag & SCAN_MASK) === key.code);
    if (bound.length !== 1) {
      throw new ComposeError(`the activity menu's last page binds its key ${key.code} ${bound.length} times`);
    }
    return { scan: MENU_FIRST_SCAN + kept.indexOf(key), entry: bound[0] as TaggedEntry };
  });
  const listBytes = new Writer(1 + 4 * (1 + keyEntries.length)).u8(1 + keyEntries.length)
    .u8(0x80 | scan).u16(rowList).u8(ACTION_LIST_INDEX_OPCODE);
  for (const one of keyEntries) listBytes.u8(0x80 | one.scan).u16(one.entry.operand).u8(one.entry.opcode);
  const lastIndex = modePages(current).findIndex((one) => one.address === recordOf().pages.at(-1)?.address);
  const copyOff = pageListCopies(current)[lastIndex];
  const copyLength = copyOff === undefined ? undefined : taggedList(current, copyOff + current.flashBase)?.length;
  if (copyOff === undefined || copyLength === undefined) {
    throw new ComposeError("the activity menu's last page has no pool copy");
  }
  const copyHole = relocate(current, copyOff + copyLength, listBytes.bytes.length);
  copyHole.bytes.set(listBytes.bytes, copyOff + copyLength);
  current = parse(copyHole.bytes);
  const listAt = Math.max(...modePages(current).map((page) => {
    const off = current.blobOffsetOf(page.list);
    const list = taggedList(current, page.list);
    return off === undefined || list === undefined ? 0 : off + list.length;
  }));
  const listHole = relocate(current, listAt, listBytes.bytes.length);
  listHole.bytes.set(listBytes.bytes, listAt);
  current = parse(listHole.bytes);

  // 3. The entry's new pointer, at the last page until the record exists, and the count with it.
  const entry = recordOf();
  const entryOff = current.blobOffsetOf(entry.address);
  const lastNow = entry.pages.at(-1);
  if (entryOff === undefined || lastNow === undefined) throw new ComposeError('the activity menu moved out of reach');
  const slotAt = entryOff + 6 + 3 * entry.pageCount;
  const pageListAddress = current.flashBase + listAt + (listAt >= slotAt ? 3 : 0);
  const entryHole = relocate(current, slotAt, 3);
  entryHole.bytes.set(new Writer(3).u24(lastNow.address).bytes, slotAt);
  entryHole.bytes.set(new Writer(2).u16(entry.pageCount + 1).bytes, entryOff + 4);
  current = parse(entryHole.bytes);

  // 4. The block, everything it embeds read here, after the relocations above.
  const pages = recordOf().pages;
  const realLast = pages[entry.pageCount - 1];
  const first = pages[0];
  const realLastOff = realLast === undefined ? undefined : current.blobOffsetOf(realLast.address);
  if (realLast === undefined || first === undefined || realLastOff === undefined) {
    throw new ComposeError('an activity menu page moved out of reach');
  }
  const firstProgram = screenProgram(current, first.program) ?? [];
  const header = headerOf(current, first);
  if (header === undefined) throw new ComposeError("the activity menu's first page calls no header");
  // The key labels: what the first page draws between its header call and its first row, which is
  // fonts and the two labels on the activity menu of every Harmony One configuration in the lab that
  // has one.
  const firstRow = firstProgram.findIndex((one) => one.opcode === SCREEN_DRAW_IMAGE);
  const keyLabels = firstProgram.slice(1, firstRow);
  if (firstRow < 0 || keyLabels.some((one) => one.opcode !== SCREEN_SELECT_FONT
      && one.opcode !== SCREEN_TEXT_INLINE && one.opcode !== SCREEN_TEXT_AT)) {
    throw new ComposeError("the activity menu's first page does not draw its keys before its rows");
  }
  const bg = pictureDrawnAt(current, first.program, ...MENU_ROW1_BG);
  const icon = iconLike === undefined
    ? pictureDrawnAt(current, first.program,
      MENU_ROW1_BG[0] + MENU_ICON_OFFSET[0], MENU_ROW1_BG[1] + MENU_ICON_OFFSET[1])
    : activityRowIconAt(current, (recordOf().pages[iconRow!.index] as ModePage).program, iconRow!.rank, iconLike);
  if (bg === undefined || icon === undefined) {
    throw new ComposeError("the activity menu's first page draws no row this can copy");
  }
  const blockAt = realLastOff + 7;
  const base = current.flashBase + blockAt;
  const labelsLength = keyLabels.reduce((sum, one) => sum + one.length, 0);
  const programLength = 4 + labelsLength + 6 + 6 + 2 + 3 + labelCodes.length + 1 + 1;
  const blockLength = programLength + 7;
  const shifted = (address: number): number => (address >= base ? address + blockLength : address);
  const block = new Writer(blockLength);
  block.u8(SCREEN_CALL).u24(shifted(header));
  for (const one of keyLabels) {
    const bytes = Uint8Array.from(current.blob.slice(one.start, one.start + one.length));
    if (one.opcode === SCREEN_TEXT_AT) bytes.set(new Writer(3).u24(shifted(u24(bytes, 3))).bytes, 3);
    bytes.forEach((byte) => block.u8(byte));
  }
  block.u8(SCREEN_DRAW_IMAGE).u8(MENU_ROW1_BG[0]).u8(MENU_ROW1_BG[1]).u24(shifted(bg));
  block.u8(SCREEN_DRAW_IMAGE).u8(MENU_ROW1_BG[0] + MENU_ICON_OFFSET[0]).u8(MENU_ROW1_BG[1] + MENU_ICON_OFFSET[1])
    .u24(shifted(icon));
  block.u8(SCREEN_SELECT_FONT).u8(rowFont);
  block.u8(SCREEN_TEXT_INLINE).u8(MENU_LABEL_X).u8(MENU_ROW1_LABEL_Y);
  labelCodes.forEach((code) => block.u8(code));
  block.u8(0);
  block.u8(SCREEN_END);
  block.u8(hitPage.lead).u24(shifted(pageListAddress)).u24(base);
  if (block.bytes.length !== blockLength) {
    throw new ComposeError(`the activity page block is ${block.bytes.length} bytes, not the ${blockLength} counted`);
  }
  const blockHole = relocate(current, blockAt, blockLength);
  blockHole.bytes.set(block.bytes, blockAt);
  const placed = parse(blockHole.bytes);
  const swap = modeRecords(placed)?.[menu];
  const swapOff = swap === undefined ? undefined : placed.blobOffsetOf(swap.address);
  if (swap === undefined || swapOff === undefined) throw new ComposeError('the activity menu moved out of reach');
  placed.blob.set(new Writer(3).u24(base + programLength).bytes, swapOff + 6 + 3 * (swap.pageCount - 1));
  return { container: paginate(parse(restamped(placed.blob)), menu), scan };
}

/**
 * Point the activity menu's last page at a hit page carrying one more row, composing one if the
 * configuration has none.
 *
 * The composed page keeps **every** rectangle the old one had, in the same stored order, and adds
 * the new row after the last content one and before the two edges. That order is the whole point:
 * the scan codes are positional, so keeping the prefix identical keeps every binding the page
 * already has, and the new row lands on the next unused scan.
 */
function withActivityHitPage(start: Container, menu: number, rank: number): Container {
  let current = start;
  const pageOf = (): ModePage => {
    const page = modeRecords(current)?.[menu]?.pages.at(-1);
    if (page === undefined) throw new ComposeError('the activity menu has no page');
    return page;
  };
  const hits = touchPages(current);
  const old = touchPageOf(current, pageOf());
  const layout = old === undefined ? undefined : emptyActivityPageLayout(old) ?? activityPageLayout(old);
  if (hits === undefined || old === undefined || layout === undefined) {
    throw new ComposeError('the hit map stopped reading');
  }
  const top: TouchArea = layout.rows[0] ?? { ...FIRST_ROW_AREA, code: 0, self: 0, address: 0 };
  const added: TouchArea = {
    ...top, y: top.y - ACTIVITY_ROW_PITCH * rank, code: MENU_FIRST_SCAN + layout.content.length,
  };
  const wanted: readonly TouchArea[] = [...layout.content, added, ...layout.edges];
  const codes = wanted.map((_, k) =>
    (k < wanted.length - 2 ? MENU_FIRST_SCAN + k : MENU_EDGE_SCANS[k - (wanted.length - 2)] as number));
  const hitPage = withHitPage(current, wanted.map((want, k) => [codes[k] as number, want] as const));
  current = hitPage.container;
  const lead = hitPage.lead;
  // The lead byte, in place and last, so nothing above moves it again.
  const at = current.blobOffsetOf(pageOf().address);
  if (at === undefined) throw new ComposeError('the activity menu page moved out of reach');
  current.blob[at] = lead;
  return parse(current.blob);
}

/** The three facts a working screen template supplies, read once so every step uses the same. */
interface WorkingTemplate {
  mode: number;
  activity: number;
  record: ModeRecord;
  page: ModePage;
  chrome: number;
  devicesScan: number;
}

/**
 * The one page working screen to copy the frame from, or a refusal.
 *
 * A candidate is a working screen, per `activityScreens`, with one page whose list binds exactly one
 * key to "beep, enter a mode", which is its Devices key, and whose record starts with the two null
 * bindings a one page screen carries on the keys beside the display. The lowest mode index wins,
 * which is arbitrary and deterministic: on the spare Harmony One the four candidates share every
 * handler list's contents and differ only in which lists they name, and each calls a chrome of its
 * own, since the chrome draws the title.
 *
 * **The rule is fitted to the spare** and says so: it refuses on five of the thirteen Harmony One
 * configurations with activities, the factory one and the four with two activities, none of which
 * has a one page working screen with a Devices key.
 */
function workingTemplate(c: Container, screens: ActivityScreens): WorkingTemplate {
  const lists = c.actionLists() ?? [];
  const records = modeRecords(c) ?? [];
  const found: WorkingTemplate[] = [];
  for (const [activity, mode] of screens.screens) {
    const record = records[mode];
    const page = record?.pages[0];
    if (record === undefined || page === undefined || record.pages.length !== 1) continue;
    const nulls = record.entries.filter((one) => one.opcode === 0 && one.operand === 0);
    if (nulls.length !== EDGE_CODES.length) continue;
    const keys = (taggedList(c, page.list)?.entries ?? []).filter((entry) => {
      const list = lists[entry.operand];
      return entry.opcode === ACTION_LIST_INDEX_OPCODE && list?.length === 2
        && list[0]?.opcode === BEEP_OPCODE && list[1]?.opcode === ENTER_MODE;
    });
    const first = screenProgram(c, page.program)?.[0];
    if (keys.length !== 1 || first?.opcode !== SCREEN_CALL) continue;
    found.push({
      mode, activity, record, page, chrome: u24(first.operands, 0),
      devicesScan: (keys[0] as { tag: number }).tag & SCAN_MASK,
    });
  }
  found.sort((a, b) => a.mode - b.mode);
  const chosen = found[0];
  if (chosen === undefined) throw new ComposeError('no one page working screen to take the frame from');
  return chosen;
}

/** Whether every working screen the configuration's activities show draws our pad box, and only ours. */
function allWorkingScreensOurs(c: Container, choices: OneChoices): boolean {
  let behind: number;
  try {
    behind = activityPadBehind(c);
  } catch {
    return false;
  }
  const ours = contentKey(activityPadBox(choices.activityBox, behind));
  const screens = activityScreens(c);
  if (screens === undefined || screens.screens.size === 0) return false;
  const held = picturesByContent(c).get(ours) ?? [];
  const records = modeRecords(c) ?? [];
  return [...screens.screens.values()].every((mode) => (records[mode]?.pages ?? []).every((page) => {
    const drawn = pictureDrawnAt(c, page.program, ...(DEVICE_PAGE_SLOTS[0] as readonly [number, number]));
    return drawn === undefined || held.includes(drawn);
  }));
}

/**
 * The Harmony One's half of `composeActivityScreen`, whose docstring describes it.
 */
export function composeOneActivityScreen(
  c: Container, activity: number, label: string, screenRows: readonly ComposeScreenRow[],
  options: WithChoices<ComposeActivityScreenOptions, OneChoices> = {},
): ComposedActivityScreen {

  // The screen the activity opens on, judged before anything is composed and read off the configuration as it comes:
  // the record and the counter it names are the same after the screens are composed, which add a case and no record.
  const opening = oneOpeningInstruction(c, options.opensOn);
  const composed = composeOneActivityScreenFor(
    c,
    activity,
    label,
    screenRows,
    options,
  );

  return opening === undefined ? composed : { ...composed, opening };

}

/** `composeOneActivityScreen` with the screen it opens on left to the caller: building, or copying a Logitech compile's. */
function composeOneActivityScreenFor(
  c: Container, activity: number, label: string, screenRows: readonly ComposeScreenRow[],
  options: WithChoices<ComposeActivityScreenOptions, OneChoices>,
): ComposedActivityScreen {
  // A configuration with no activity has no screen to copy the frame from, and its screens are built.
  // So are the screens of a configuration whose working screens are all ours, each drawing our pad box.
  // Any other configuration with activities still takes this copying path, though the builder rebuilt 52 of
  // Logitech's 64 activities part for part when checked against them.
  if (activityBindings(c).length === 0 || allWorkingScreensOurs(c, options.choices ?? ONE_CHOICES)) {
    return buildOneActivityScreens(c, activity, label, screenRows, options);
  }
  // The copying path takes its frame off a working screen of Logitech's, which opens no subscreen.
  const opener = screenRows.find(isSubscreenRow);
  if (opener !== undefined) {
    throw new ComposeError(`a subscreen of an activity, '${opener.label}', is built only where the activity screens are built in our look, and this configuration's are Logitech's`);
  }
  const rows = screenRows as readonly ComposeRow[];
  const screens = activityScreens(c);
  if (screens === undefined) throw new ComposeError('no record says which screen an activity shows');
  if (screens.screens.has(activity)) {
    throw new ComposeError(`activity ${activity} already has a working screen`);
  }
  const template = workingTemplate(c, screens);
  const lists = c.actionLists() ?? [];
  const records = modeRecords(c) ?? [];

  // The pads the template's hit page offers, matched to the slots by where a touch lands: the
  // centre of slot k's picture is asked which area it hits, which is the firmware's own question.
  const hit = touchPageOf(c, template.page);
  if (hit === undefined || template.page.lead === undefined) {
    throw new ComposeError("the template page's hit page does not read");
  }
  const pictures: number[] = [];
  for (const [x, y] of DEVICE_PAGE_SLOTS) {
    let found: number | undefined;
    for (const mode of screens.screens.values()) {
      for (const page of records[mode]?.pages ?? []) {
        found ??= pictureDrawnAt(c, page.program, x, y);
      }
    }
    if (found === undefined) break;
    pictures.push(found);
  }
  const scans: number[] = [];
  for (const [k, [x, y]] of DEVICE_PAGE_SLOTS.entries()) {
    const picture = pictures[k] === undefined ? undefined : bitmapAt(c, pictures[k] as number);
    if (picture === undefined) break;
    const owner = touchOwner(hit.areas, x + picture.stride / 2, y + picture.rows / 2);
    if (owner === undefined || owner.code === template.devicesScan
        || EDGE_CODES.includes(owner.code)) break;
    scans.push(owner.code);
  }
  if (rows.length > scans.length) {
    throw new ComposeError(`a working screen here holds ${scans.length} pads, not ${rows.length}`);
  }

  // The chrome to copy: font, title, background, the queued header work, the title again, return.
  const chrome = screenProgram(c, template.chrome) ?? [];
  const shape = chrome.map((one) => one.opcode);
  const titleAt = shape.indexOf(SCREEN_TEXT_AT);
  if (shape[0] !== SCREEN_SELECT_FONT || titleAt !== 1 || shape.lastIndexOf(SCREEN_TEXT_AT) === titleAt
      || shape.at(-2) !== SCREEN_RETURN || shape.at(-1) !== SCREEN_END) {
    throw new ComposeError('the template chrome is not the font, title, frame, title, return shape');
  }
  const titleFont = chrome[0]?.operands[0] as number;
  const map = characterMap(c);
  if (map === undefined) throw new ComposeError('the config draws no text this can spell from');
  const titleX = chrome[titleAt]?.operands[0] as number;
  const titleY = chrome[titleAt]?.operands[1] as number;
  // The activity's name as this working screen's title and its menu row draw it, cut short where either cannot hold
  // it whole, laid out before anything moves, so a refusal leaves the container untouched.
  const drawnName = copiedActivityName(c, map, label, titleFont, titleX);

  // The page program to copy: the call, the footer's font and text, then pads in the pad font.
  const program = screenProgram(c, template.page.program) ?? [];
  const firstImage = program.findIndex((one) => one.opcode === SCREEN_DRAW_IMAGE);
  const footer = program.slice(1, firstImage < 0 ? program.length - 1 : firstImage);
  if (footer.length !== 2 || footer[0]?.opcode !== SCREEN_SELECT_FONT || footer[1]?.opcode !== SCREEN_TEXT_AT) {
    throw new ComposeError('the template page does not open with its footer the way the corpus does');
  }
  const padFont = program.find((one, k) => k > firstImage && one.opcode === SCREEN_SELECT_FONT)?.operands[0]
    ?? DEVICE_ROW_FONT;

  // The start up screen and the "an activity is running" list, both read off existing activities.
  const bindings = activityBindings(c);
  const sets = handlerSets(c);
  const enterOf = (value: number): readonly Instruction[] | undefined => {
    const binding = bindings.find((one) => one.activity === value);
    const set = binding === undefined ? undefined : sets?.addresses[binding.set];
    const entry = set === undefined ? undefined
      : taggedList(c, set)?.entries.find((one) => one.tag === HANDLER_TAG_ENTER);
    return entry === undefined ? undefined : lists[entry.operand];
  };
  const startupOf = options.startupLike === undefined
    ? template.activity
    : activityNames(c).find((one) => one.name === options.startupLike)?.activity;
  if (startupOf === undefined) throw new ComposeError(`no activity is labelled ${options.startupLike}`);
  const opening = enterOf(startupOf)?.[0];
  if (opening?.opcode !== ENTER_MODE) {
    throw new ComposeError(`activity ${startupOf}'s enter list does not open with a start up screen`);
  }
  const startupMode = opening.operand;
  const called = [...screens.screens.keys()].map((value) => new Set((enterOf(value) ?? [])
    .filter((one) => one.opcode === ACTION_LIST_INDEX_OPCODE).map((one) => one.operand)));
  const active = [...(called[0] ?? [])].filter((index) => called.every((set) => set.has(index)))
    .filter((index) => {
      const list = lists[index];
      return list?.length === 2 && list[0]?.opcode === SILENT_WRITE.opcode
        && list[0]?.operand === SILENT_WRITE.operand
        && (list[1] as Instruction).opcode >= STATE_WRITE_BASE && list[1]?.operand === 1;
    });
  if (active.length !== 1) {
    throw new ComposeError(`${active.length} lists look like the "an activity is running" flag`);
  }
  const activeList = active[0] as number;

  // ---- 1. the Devices key's list, reused where the config has one ----
  const menus = deviceListMenus(c).menus;
  const devicesMenu = menus[0];
  if (devicesMenu === undefined) throw new ComposeError('no device list menu for the Devices key');
  let current = c;
  let devicesList = lists.findIndex((list) => list?.length === 2
    && list[0]?.opcode === BEEP_OPCODE && list[1]?.opcode === ENTER_MODE
    && list[1]?.operand === devicesMenu);
  const actionSlot = archSlot(12, ACTION_LIST_TABLE_SLOT);
  if (devicesList < 0) {
    const table = current.pointerArrayAt(actionSlot);
    if (table === undefined) throw new ComposeError('base slot 10 does not read as a table');
    devicesList = table.values.length;
    const bytes = new Writer(1 + 3 * 2).u8(2)
      .u16(SCREEN_ITEM_BEEP.operand).u8(SCREEN_ITEM_BEEP.opcode).u16(devicesMenu).u8(ENTER_MODE).bytes;
    const hole = relocate(current, table.start, bytes.length);
    hole.bytes.set(bytes, table.start);
    current = parse(appendTableEntries(parse(hole.bytes), actionSlot,
                                       [current.flashBase + table.start]));
  }

  // ---- 2. the mode table's placeholder entry, swapped at the end, as composeDeviceScreen does ----
  const stale = modeTable(current);
  const placeholder = stale?.addresses[0];
  if (stale === undefined || placeholder === undefined) throw new ComposeError('base slot 6 does not read');
  const mode = stale.addresses.length;
  const tableAt = stale.start + stale.length;
  const tableHole = relocate(current, tableAt, 3);
  tableHole.bytes.set(new Writer(3).u24(placeholder).bytes, tableAt);
  tableHole.bytes.set(new Writer(3).u24(mode + 1).bytes, stale.start);
  current = parse(tableHole.bytes);

  // ---- 3. the page list, its pool copy first, then the list itself in base slot 8 ----
  const listBytes = new Writer(1 + 4 * (rows.length + 1)).u8(rows.length + 1)
    .u8(0x80 | template.devicesScan).u16(devicesList).u8(ACTION_LIST_INDEX_OPCODE);
  rows.forEach((row, k) => {
    listBytes.u8(0x80 | (scans[k] as number)).u16(row.list).u8(ACTION_LIST_INDEX_OPCODE);
  });
  const lastPool = taggedListPools(current).at(-1);
  if (lastPool === undefined) throw new ComposeError('no copy pool to extend');
  const copyHole = relocate(current, lastPool.end, listBytes.bytes.length);
  copyHole.bytes.set(listBytes.bytes, lastPool.end);
  current = parse(copyHole.bytes);
  const listAt = Math.max(...modePages(current).map((page) => {
    const off = current.blobOffsetOf(page.list);
    const list = taggedList(current, page.list);
    return off === undefined || list === undefined ? 0 : off + list.length;
  }));
  const listHole = relocate(current, listAt, listBytes.bytes.length);
  listHole.bytes.set(listBytes.bytes, listAt);
  current = parse(listHole.bytes);
  const pageListAddress = current.flashBase + listAt;

  // ---- 4. the mode block: record list, chrome, page program, page record, entry ----
  // Every address the block embeds is re-read here, after the three insertions above.
  const moved = modeRecords(current)?.[template.mode];
  const movedPage = moved?.pages[0];
  if (moved === undefined || movedPage === undefined) throw new ComposeError('the template moved away');
  const movedChrome = screenProgram(current, u24(
    (screenProgram(current, movedPage.program)?.[0] as { operands: Uint8Array }).operands, 0)) ?? [];
  const movedProgram = screenProgram(current, movedPage.program) ?? [];
  const recordStart = current.blobOffsetOf(moved.start);
  if (recordStart === undefined) throw new ComposeError('the template record is out of reach');
  const recordList = current.blob.slice(recordStart, recordStart + moved.length);
  const sets14 = fontSets(current) ?? [];
  const titleFontUsed = fontThatSpells(current, map, drawnName, titleFont);
  const titleCodes = codesFor(map, current, sets14[titleFontUsed] as FontSet, drawnName, titleFontUsed);
  const padSet = sets14[padFont];
  if (padSet === undefined) throw new ComposeError('the pad font does not read');
  // Every label laid out now, against the container the font set was read from.
  const rowLines = rows.map((row, k) => {
    const [x, y] = DEVICE_PAGE_SLOTS[k] as readonly [number, number];
    return oneLabelLines(current, map, padSet, padFont, row.label, { x, y });
  });
  const movedPictures = DEVICE_PAGE_SLOTS.slice(0, rows.length).map(([x, y]) => {
    for (const m of activityScreens(current)?.screens.values() ?? []) {
      for (const page of modeRecords(current)?.[m]?.pages ?? []) {
        const one = pictureDrawnAt(current, page.program, x, y);
        if (one !== undefined) return one;
      }
    }
    throw new ComposeError('a pad picture stopped reading');
  });

  const queued = movedChrome.filter((one) => one.opcode === SCREEN_QUEUE_INSTRUCTION);
  const background = movedChrome.find((one) => one.opcode === SCREEN_DRAW_IMAGE);
  if (background === undefined) throw new ComposeError('the template chrome draws no background');
  const chromeLength = 2 + (3 + titleCodes.length + 1) + 6 + 4 * queued.length + 6 + 1 + 1;
  const programLength = 4 + 2 + 6
    + rows.reduce((sum, _, k) => sum + 6 + oneLabelLength(rowLines[k] as OneLabelLine[]), 0)
    + (rows.length > 0 ? 2 : 0) + 1;
  const blockLength = recordList.length + chromeLength + programLength + 7 + (6 + 3);
  const blockAt = Math.max(...(modeRecords(current) ?? []).map((record) => {
    const off = current.blobOffsetOf(record.address);
    return off === undefined ? 0 : off + record.entryLength;
  }));
  const base = current.flashBase + blockAt;
  const shifted = (address: number): number => (address >= base ? address + blockLength : address);
  const chromeAddress = base + recordList.length;
  const programAddress = chromeAddress + chromeLength;
  const pageAddress = programAddress + programLength;
  const entryAddress = pageAddress + 7;

  const block = new Writer(blockLength);
  block.raw(recordList);
  // The chrome. The title is drawn inline the first time and by reference the second, which is the
  // corpus's own economy: a referenced run is the payload of an inline one, three bytes in.
  block.u8(SCREEN_SELECT_FONT).u8(titleFontUsed);
  block.u8(SCREEN_TEXT_INLINE).u8(titleX).u8(titleY);
  titleCodes.forEach((code) => block.u8(code));
  block.u8(0);
  block.u8(SCREEN_DRAW_IMAGE).u8(background.operands[0] as number).u8(background.operands[1] as number)
    .u24(shifted(u24(background.operands, 2)));
  for (const one of queued) block.u8(SCREEN_QUEUE_INSTRUCTION).raw(one.operands);
  block.u8(SCREEN_TEXT_AT).u8(titleX).u8(titleY).u24(chromeAddress + 2 + 3);
  block.u8(SCREEN_RETURN).u8(SCREEN_END);
  // The page: the call, the footer copied, then each pad's picture and its centred label.
  const footerFont = movedProgram[1];
  const footerText = movedProgram[2];
  if (footerFont?.opcode !== SCREEN_SELECT_FONT || footerText?.opcode !== SCREEN_TEXT_AT) {
    throw new ComposeError('the template footer moved out of shape');
  }
  block.u8(SCREEN_CALL).u24(chromeAddress);
  block.u8(SCREEN_SELECT_FONT).raw(footerFont.operands);
  block.u8(SCREEN_TEXT_AT).u8(footerText.operands[0] as number).u8(footerText.operands[1] as number)
    .u24(shifted(u24(footerText.operands, 2)));
  rows.forEach((row, k) => {
    const [x, y] = DEVICE_PAGE_SLOTS[k] as readonly [number, number];
    const picture = movedPictures[k] as number;
    block.u8(SCREEN_DRAW_IMAGE).u8(x).u8(y).u24(shifted(picture));
    if (k === 0) block.u8(SCREEN_SELECT_FONT).u8(padFont);
    const width = bitmapAt(current, picture)?.stride ?? 0;
    if (width !== ONE_PAD_WIDTH) throw new ComposeError(`'${row.label}''s pad box is ${width} pixels wide, not ${ONE_PAD_WIDTH}`);
    for (const line of rowLines[k] as OneLabelLine[]) {
      block.u8(SCREEN_TEXT_INLINE).u8(line.x).u8(line.y);
      line.codes.forEach((code) => block.u8(code));
      block.u8(0);
    }
  });
  block.u8(SCREEN_END);
  block.u8(template.page.lead).u24(shifted(pageListAddress)).u24(programAddress);
  block.u8(0).u24(base).u16(1).u24(pageAddress);
  if (block.remaining !== 0) throw new ComposeError(`the mode block is ${block.remaining} bytes short`);
  const blockHole = relocate(current, blockAt, blockLength);
  blockHole.bytes.set(block.bytes, blockAt);
  const swapped = parse(blockHole.bytes);
  const grownTable = modeTable(swapped);
  if (grownTable === undefined) throw new ComposeError('base slot 6 stopped reading');
  swapped.blob.set(new Writer(3).u24(entryAddress).bytes, grownTable.start + 3 + 3 * mode);
  current = parse(swapped.blob);

  // ---- 5. the activity's case in the base slot 14 record ----
  current = appendValueMapCase(current, screens.map, activity,
    new Writer(5).u8(SCREEN_QUEUE_INSTRUCTION).u16(mode).u8(ENTER_MODE).u8(SCREEN_END).bytes);

  const check = activityScreens(current);
  if (check?.screens.get(activity) !== undefined && check.screens.get(activity) !== mode) {
    throw new ComposeError('the record names another screen for the activity than the one composed');
  }

  // Every refusal is behind us, so the name cut is the one built. The start up screen is another activity's and draws
  // no name of this one, so the title is the one place reported here; its menu row's composer reports the row.
  if (drawnName !== label) {
    noteCutName({
      owner: 'activity',
      name: label,
      place: 'working-screen-title',
      drawn: [drawnName],
    });
  }

  return {
    bytes: restamped(current.blob), activity, mode, startupMode, activeList, map: screens.map,
    devicesList, scans: scans.slice(0, rows.length), drawnName,
  };
}

/**
 * **An activity's name as a working screen copied off a Logitech compile draws it**, `composeOneActivityScreen`'s
 * copying path: the name where it fits both places that path draws it, the title from `titleX`, which ends where a
 * title built by the family's template ends, `MODE_TITLE_X` and `MODE_TITLE_WIDTH`, and a line of its menu row,
 * `MENU_LABEL_WIDTH` in the menu's row font, `activityRowFont`; and otherwise the longest start of it with `..` after
 * it that fits both, `longestCut`. The start up screen this path shows is another activity's and draws no name of
 * this one, so it is not asked.
 *
 * **Each text is measured in the font that will draw it**: the font the place prefers where that spells it, and
 * otherwise the nearest in height that does, `fontThatSpells`, which is how the title and the copied row pick theirs.
 * A Logitech compile carries only the glyphs its own texts drew, so the font a title prefers may lack the full stop
 * while another of the title's height holds it, as a device page's title cut finds its font, `devicePageTitle`.
 *
 * A letter no font of the configuration spells is refused by the speller on the whole name, never cut off: a cut
 * settles a width and nothing else. Refused too where not even a first letter and the dots fit.
 */
function copiedActivityName(
  c: Container,
  map: NonNullable<ReturnType<typeof characterMap>>,
  label: string,
  titleFont: number,
  titleX: number,
): string {

  const sets = fontSets(c) ?? [];
  const rowFont = activityRowFont(c);
  const titleRoom = MODE_TITLE_X + MODE_TITLE_WIDTH - titleX;

  // The whole name spelled where it is drawn, so a letter no font holds is refused here as the drawing refuses it.
  fontThatSpells(c, map, label, titleFont);
  fontThatSpells(c, map, label, rowFont);

  // A text fits a place where some font of the place's height spells it and draws it no wider than the place holds.
  const fitsIn = (preferred: number, room: number) => (text: string): boolean => {

    let font: number;
    try {
      font = fontThatSpells(c, map, text, preferred);
    } catch (error) {
      if (error instanceof ComposeError) return false;
      throw error;
    }

    const set = sets[font] as FontSet;

    return textWidth(c, set, codesFor(map, c, set, text, font)) <= room;

  };
  const titleFits = fitsIn(titleFont, titleRoom);
  const rowFits = fitsIn(rowFont, MENU_LABEL_WIDTH);
  const fits = (text: string): boolean => titleFits(text) && rowFits(text);
  if (fits(label)) return label;

  const cut = longestCut(label, fits);
  if (cut === undefined) {
    throw new ComposeError(`no start of '${label}' fits the working screen's title of ${titleRoom} pixels and a menu row of ${MENU_LABEL_WIDTH}`);
  }

  return cut;

}
