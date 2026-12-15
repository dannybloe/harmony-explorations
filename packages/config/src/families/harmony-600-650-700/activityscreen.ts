/**
 * An activity's screens on the Harmony 600, 650 and 700: its row on the activity menu, its start up
 * screen, its working screen and the records keyed by the activity, with their checks: the four slot
 * family's own.
 */
import type { WithChoices } from '../family.ts';
import { FOUR_SLOT_CHOICES, type FourSlotChoices } from './choices.ts';
import { Writer } from '../../container/emit.ts';
import {
  bottomWord, builtChrome, checkPageFrames, DEVICE_MODE_PROGRAM_TAG, DEVICE_PAGE_LOOKS, deviceModeChrome,
  type DevicePageLook, DEVICES_KEY_TAG, devicesKeyOperand, fourSlotCounterX, fourSlotLabelLines, fourSlotTitleXY,
  isFourSlotTitleAt,
  inlineHomes, inOurLook, type KeyMapEntry, OUR_LOOK, type PageFrame, picturesByContent, smallerLabelFonts,
  wayBackFrame, wayBackLine, withWayBackBars,
} from './chrome.ts';
import { activityRowListBody } from './devicelist.ts';
import { fourSlotPageProgram } from './devicescreen.ts';
import { appendMode } from '../../shared/modes.ts';
import {
  assertTextsAtHome, FOUR_SLOT_MAX_PAGES, fourSlotMenuChrome, fourSlotMenus, fourSlotPageList, fourSlotScreenCells,
  fourSlotScreenTitles, type FourSlotTemplate,
  fourSlotTemplate, fourSlotWayBacks, growFourSlotMenu, idleDeviceList, menuLayout, menuPageBytes, openFourSlotMenuPage,
  pageRecordDifference, partsDifference, wayBackKeyMap,
} from './menus.ts';
import { type FontSet, fontSets } from '../../screens/font.ts';
import { ACTION_LIST_TABLE_SLOT, archSlot, Container, type Instruction, parse } from '../../container/gspm.ts';
import {
  activities, ACTIVITY_STATE_NAME, activityBindings, activityNames, caseQueued, compilerCaseOrder, compilerTagOrder,
  ENTER_MODE,
  KEY_EVENT_PRESS, KEY_EVENT_SHIFT, MAP_VALUE_OPCODE, RUN_SCREEN_PROGRAM, SELECT_BINDING_SET,
  SELECT_BINDING_SET_MASK, stateVariables,
} from '../../inventory/inventory.ts';
import { KEYPAD_FIRST_SCAN, KEYPAD_LAST_SCAN } from './modezero.ts';
import { relocate } from '../../edit/relocate.ts';
import {
  bitmapReference, SCREEN_DRAW_IMAGE, SCREEN_DRAW_IMAGE_AT, SCREEN_END, SCREEN_QUEUE_INSTRUCTION, SCREEN_SELECT_FONT,
  screenProgram,
} from '../../screens/screen.ts';
import { handlerSets, modeRecords, modeTable, type TaggedEntry, taggedList } from '../../container/sections.ts';
import { activityKeyedMaps, type ActivityMaps, nextActivityValue } from '../../shared/activities.ts';
import { arch14Starts, type Arch14Starts } from './start.ts';
import { FOUR_SLOT_OPENING_SCREENS } from './recipemaps.ts';
import { modelForSkin } from '@freeharmony-sdk/base/models';
import { ComposeError, restamped } from '../../shared/core.ts';
import { appendTableEntries } from '../../shared/infrared.ts';
import {
  activityMenus, appendValueMapCase, caseProgram, type ComposeActivityRowOptions, type ComposeActivityScreenOptions,
  type ComposedActivityRow, type ComposedActivityScreen, type ComposeScreenRow, screensOfRows,
} from '../../shared/menus.ts';
import { codesFor, fontThatSpells, textWidth } from '../../shared/spelling.ts';
import { activityRowName, longestCut, noteCutName } from '../../shared/cutnames.ts';
import { stateVariableName } from '../../assembly/statetables.ts';
import { characterMap, screenStrings } from '../../screens/text.ts';
import { type ValueMap, valueMaps } from '../../container/valuemap.ts';
import { inSubscreenLook, ourStateColours, stateLookOf, withStateLook, withSubscreenCorner, withSubscreenLooks } from './statelook.ts';

import { takeApart } from '../../assembly/frame.ts';
import { u24 } from '../../support/bytes.ts';
import { FOUR_SLOT_ITEMS, FOUR_SLOT_LEFT_X, FOUR_SLOT_RIGHT_END, FOUR_SLOT_SCREEN_WIDTH, FOUR_SLOT_ROWS } from './geometry.ts';
import type { MenuPart } from '../../compose/screenparts.ts';
import { screenRecordModes } from './screenrecords.ts';
import { FOUR_SLOT_WORDS } from './words.ts';

/**
 * The picture a page of the arch 14 activity menu holding **one** activity draws: the
 * background the activities' working screens draw on a page holding one command or none, by majority
 * over those pages. All 4 such menu pages on the thirteen Logitech compiles for the Harmony 600, 650
 * and 700 draw it, one each on `h650_config_region`, `h600_config`, `h700_config` and `h700_config_2`,
 * the last two compiled for one account; none of the 4 draws its menu's first page picture, the device
 * mode pages' one item picture or any device list page's picture.
 *
 * The working screens are the modes the cases of one base slot 14 record enter: keyed by activities on
 * the menu and the idle value, every activity's case entering a mode and the idle value's not, which
 * is `activityMaps`'s `working` record. **Found here rather than through `activityMaps`**, which
 * demands the keys be exactly the menu's activities and the idle value and every activity's start the
 * compiler's shape, `arch14Starts`. Neither holds while activities are being composed: a row is
 * composed for an activity not on the menu yet, whose working screen `compose-activity.ts` composes
 * first and so adds its case to the record, and an activity composed without screens is on the menu
 * with no case and an enter list of another shape. So this asks only that the record have a case for
 * the idle value and for at least one activity on the menu, and that every case but the idle value's
 * enter a mode. The picture it finds is the one Logitech's page of one activity draws on every compile
 * that has such a page, which the calibration in `compose.test.ts` asserts by finding the working
 * screens another way, by their titles.
 *
 * Undefined where no record or several fit, or where no working screen page holds one command or
 * none, which is `calibration_h600`, so that the caller refuses rather than drawing another picture.
 */
export function activityMenuSingle(c: Container): number | undefined {
  const idle = stateVariables(c).find((one) => one.label.startsWith(ACTIVITY_STATE_NAME))?.record?.first;
  const onMenu = new Set(activityBindings(c).map((one) => one.activity));
  if (idle === undefined || onMenu.size === 0) return undefined;
  const records = modeRecords(c) ?? [];
  const candidates: number[][] = [];
  for (const map of valueMaps(c) ?? []) {
    if (map.ranges.length !== 0) continue;
    const keys = map.entries.map(([key]) => key);
    if (!keys.includes(idle) || !keys.some((key) => onMenu.has(key))) continue;
    const modes: number[] = [];
    let fits = true;
    for (const [key, target] of map.entries) {
      const queued = caseQueued(c, target);
      const enters = queued?.opcode === ENTER_MODE;
      // The idle value's case enters no mode on the working record and does on the key under
      // Devices', which is what tells the two apart.
      if (key === idle ? enters : !enters) { fits = false; break; }
      if (key !== idle) modes.push((queued as Instruction).operand);
    }
    if (fits) candidates.push(modes);
  }
  if (candidates.length !== 1) return undefined;
  const counts = new Map<number, number>();
  for (const mode of new Set(candidates[0])) {
    for (const page of records[mode]?.pages ?? []) {
      if ((taggedList(c, page.list)?.entries.length ?? 0) > 1) continue;
      const first = screenProgram(c, page.program)?.[0];
      const picture = first?.opcode === SCREEN_DRAW_IMAGE ? bitmapReference(first) : undefined;
      if (picture !== undefined) counts.set(picture, (counts.get(picture) ?? 0) + 1);
    }
  }
  // The most drawn, the lowest address on a tie. The working screens' own background is located by content,
  // `activityScreenChrome`, and it is this picture on the twelve compiles that hold it.
  return [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
}

/**
 * The activity menu row on arch 14 (Harmony 600, 650 and 700): one row on the menu's
 * last page, bound to both buttons of that row, its label centred.
 *
 * **The menu is the device list's two row layout**, measured on all four arch 14 user configurations:
 * two activities to a page, the top one on scans 8 and 2 and the bottom one on 9 and 34, each button
 * running a list of its own and the page's pool copy another, the label centred at y 35 or 79 before
 * the page's closing bar. So the growth is `growFourSlotMenu`, the step the device list uses, and
 * what is this builder's is the row's two instructions and one rule about the picture:
 *
 * * a row selects the activity's base slot 9 entry and writes 0 into the marker variable, with **no
 *   beep**, where an arch 12 row opens with one;
 * * **a full page draws a picture of the menu's own**, and a page holding one activity one the
 *   activities' own screens draw too, where a two row device list's one device page draws its full
 *   pages' picture. So a page that grows from one activity to two takes its menu's full page picture,
 *   which means a menu of one page and one activity is refused: there is no full page to take it from.
 *
 * No icon, since the arch 14 menu draws none, so `iconLike` is refused rather than ignored.
 *
 * **A full last page gets a new page**, through the step the device lists open
 * theirs with, `openFourSlotMenuPage`: the activity on the top row's two buttons, its label centred at
 * y 35, the menu's own chrome, and a counter on every page.
 *
 * **Nothing of the page is copied**: `fourSlotMenuChrome` builds it for the kind
 * 'activity menu', the counter where a corner list's sits though the layout is two row, and the
 * background by the look's content, the full page picture for two activities and the one activity
 * picture for one. The one activity picture is checked against a second route to it,
 * `activityMenuSingle`, the activities' working screens' one command background, wherever that route
 * answers: 12 of 12 compiles agree, and on the thirteenth, `calibration_h600`, neither route finds it.
 *
 * So the page count alternates what a row does: an odd number of activities leaves a last page with
 * one, which the next row fills, and an even number a full one, which the next row opens a page past.
 * What stays refused is a page whose picture the configuration does not hold, since a configuration
 * holds a picture only where one of its programs draws it: a full page on `calibration_h600`, and a menu
 * of one activity on one page wherever no page draws the full page picture.
 */
export function composeFourSlotActivityRow(
  c: Container, label: string, set: number, menu: number, marker: Instruction,
  options: ComposeActivityRowOptions,
): ComposedActivityRow {
  if (options.iconLike !== undefined) {
    throw new ComposeError('an arch 14 activity menu draws no icon, so there is none to copy');
  }
  const record = modeRecords(c)?.[menu];
  const page = record?.pages.at(-1);
  if (record === undefined || page === undefined) throw new ComposeError('the activity menu has no page');
  // A page that binds nothing reads as either layout, and the activity menu's is the two row one: an empty
  // menu of ours.
  const read = menuLayout(c, taggedList(c, page.list)?.entries ?? []);
  const layout = read?.used === 0 ? { rows: true, used: 0, capacity: FOUR_SLOT_ROWS.length } : read;
  if (layout === undefined || !layout.rows) {
    throw new ComposeError("the activity menu's last page is not the two row layout");
  }
  // A full last page gets a page after it, and both refusals that can stop it are made here, before
  // anything moves: a tenth page, whose counter would be two digits, and a configuration whose working
  // screens draw no one command background, which is the picture the new page needs. `calibration_h600`
  // is that configuration, every page of its two activities' working screens holding three commands or
  // four.
  const full = layout.used >= layout.capacity;
  if (full && record.pages.length + 1 > FOUR_SLOT_MAX_PAGES) {
    throw new ComposeError(`the activity menu would need page ${record.pages.length + 1}, and a counter of `
      + 'two digits is not composed');
  }
  // The picture a page of one activity draws is built by content per look, and checked
  // against a second route to it, the working screens' own one command background
  // through base slot 14, wherever that route answers: two routes with nothing in common but the bytes.
  // Not in our look, whose activity menu is the idle state's and draws the idle background on every page,
  // where an activity's working screens draw the activity state's: two colours by design.
  const menuChrome = fourSlotMenuChrome(c, 'activity menu');
  const working = menuChrome.look === OUR_LOOK ? undefined : activityMenuSingle(c);
  if (working !== undefined && menuChrome.one !== undefined && working !== menuChrome.one) {
    throw new ComposeError(`the activity menu's page of one activity would draw ${menuChrome.look}'s picture and `
      + 'the working screens of one command draw another');
  }
  if (full && menuChrome.one === undefined) {
    throw new ComposeError("the activity menu's last page is full, and the configuration holds no picture a page "
      + `of one activity draws in ${menuChrome.look}`);
  }

  // The label's font, `activityRowFont`, spelled before anything moves.
  const preferred = activityRowFont(c, menu);
  // The activity's name as its screens draw it where the composer of those says, and otherwise the name; whole where a
  // row holds it, and otherwise cut short with `..`, which the build reports.
  const { font, codes, text } = activityRowLabel(c, activityRowName(label, options.drawnName), preferred);
  if (text !== label) {
    noteCutName({
      owner: 'activity',
      name: label,
      place: 'activity-menu-row',
      drawn: [text],
    });
  }

  // 1. The row lists: select the entry, write 0 into the marker. One per button on the page and one
  // per button on its copy, identical, below base slot 10's table with their pointers appended. A new
  // page puts the row on the top row, so two buttons either way.
  const scans = [...(FOUR_SLOT_ROWS[full ? 0 : layout.used] as readonly number[])];
  const rowLists = 2 * scans.length;
  const actionSlot = archSlot(14, ACTION_LIST_TABLE_SLOT);
  const actionTable = c.pointerArrayAt(actionSlot);
  if (actionTable === undefined) throw new ComposeError('base slot 10 does not read as a table');
  const rowList = actionTable.values.length;
  const oneRow = activityRowListBody(set, marker.opcode);
  const rowAt = actionTable.start;
  const rowHole = relocate(c, rowAt, oneRow.length * rowLists);
  for (let k = 0; k < rowLists; k += 1) rowHole.bytes.set(oneRow, rowAt + k * oneRow.length);
  let current = parse(appendTableEntries(parse(rowHole.bytes), actionSlot,
    Array.from({ length: rowLists }, (_, k) => c.flashBase + rowAt + k * oneRow.length)));

  // 2. The page grows by the row, its copy first, and a page that held one activity takes the
  // picture its menu's full pages draw. Or a full page gets a page after it holding the row, and every
  // page counts to the new total: in the menu's own counter font where a page draws one, and otherwise
  // in the device mode pages' counter font, which is the menu's on all 7 multi page menus.
  const grown = full
    ? openFourSlotMenuPage(current, menu, 'activity menu', rowList, codes, font,
      fourSlotTemplate(current, undefined).counterFont)
    : growFourSlotMenu(current, menu, 'activity menu', rowList, codes, font);
  if (grown.bound !== rowLists) {
    throw new ComposeError(`${grown.bound} row lists bound against the ${rowLists} written`);
  }
  current = grown.container;
  const pageIndex = (modeRecords(current)?.[menu]?.pages.length ?? 0) - 1;
  return {
    bytes: restamped(current.blob), menu, page: pageIndex, rowList, scan: scans[0] as number, scans, rowLists,
  };
}

/*
 * ---- An activity's own screens, Harmony 600, 650 and 700 (arch 14) ----
 *
 * The same two screens as on the Harmony One and a different arrangement of both. The **start up**
 * screen is the activity's own here rather than shared: "Starting" and the activity's name above the
 * three fixed lines, one per activity, 13 of 13 on the four arch 14 user configurations. The
 * **working** screen is a device mode page with a different word at the bottom, "Devices" where a
 * device's says "Back", two backgrounds of its own, and on the 650 and 700 its own operand for the
 * queued `0x73` at the top. Four records of base slot 14 are keyed by the
 * activity rather than one, each of which gains a case:
 *
 * - the working screen's: activity to "enter its working screen", naming the screen the start
 *   sequence ends on, 13 of 13, and the idle value to a further record. What reaches it is the one case,
 *   for 0, of a record keyed by `CurrentLocation`, and that record is what the centre key under a device list
 *   evaluates, 21 device lists of 21, which write "Activity" or "Activities" above that key;
 * - the key under Devices', which the working screen's own record names, and a second one with the same
 *   cases: activity to a device list of its own, saying "Activity" at the bottom, and the idle value
 *   to the one saying "Activities", each holding every device;
 * - the binding set's: activity to "select its keypad map", with no idle case.
 *
 * **What is not composed, and it is deliberate**: the help screen and the Remote Assistant's question. Every real
 * activity on the 650, `calibration_h600` and the 700 reaches its working screen through the Remote Assistant's branch,
 * and `h600_config`'s reach it directly, `[3F D000, 7E working]`. That second form is the one a composed activity
 * takes. **Nor is the activity's own device list, here**: the key under Devices of a composed activity opens the idle
 * value's, the one saying "Activities", its case built as `caseProgram` on `idleDeviceList`, and
 * `composeActivityDeviceList` then gives it a list of its own. Its centre key leads back to the composed activity's
 * working screen either way, through `CurrentLocation` and the working screen record.
 *
 * **Both screens and the four cases are built, `activityScreenChrome`**, rather than copied off the
 * configuration's own activities. The start up font is read, since it is
 * the configuration's own numbering of its font sets, `startupFont` below.
 *
 * **A name is spelled in the fonts the configuration has**, and each holds only the letters its own
 * texts use. The start up title's font is the one every start up title is drawn in, and the status and
 * battery messages too, so a name with a letter none of those has is refused, "Watch TV" on
 * `h600_config` for its W.
 */

/** "Starting", then the name, at y 5 and centred, 13 of 13; the words are the language's, `FourSlotWords.startupTitle`. */
export const STARTUP_TITLE_Y = 5;

/**
 * The widest title a start up screen draws on one line, **126 pixels**, `Starting Plasma kijken` on Logitech's two
 * compiles of the Harmony 650's test setup, `h650_test_config` and its clean twin, and a longer one wraps onto a second
 * line at y 19, `STARTUP_TITLE_SECOND_Y`, which is composed: the words break greedily at this width and each line is
 * centred on its own, which reproduces both titles the Logitech compiles wrap, `Starting Watch a` over `Movie` and
 * `Starting Play Audio` over `Cassette`, at the x they are drawn at. **126 is the Harmony 650's and is applied to the
 * 600 and 700 by assumption**: per model, the widest title on one line against the narrowest broken is 116 against 130
 * on the Harmony 600, 123 against 163 on the 700, and 126 against 130 on the 650, whose 130, "Démarrage de Console",
 * and a kept first line of 126 come from the French compile `h650_issue8_config`. So on the 650 the break starts
 * somewhere from 127 to 130, which is not known, and this keeps the widest one line title measured. **123, the widest
 * of thirteen other compiles**, `Starting Watch Bluray`, would break `Starting Plasma kijken` over two lines where
 * Logitech draws one, a difference the setup comparison does not look at.
 */
export const STARTUP_TITLE_MAX = 126;

export const STARTUP_TITLE_SECOND_Y = 19;

/**
 * How much lower a configuration of ours draws a start up title and Off's, both lines: 2 rows, a choice of
 * ours made at the bench on the Harmony 700, and the start up titles judged good there. It was made
 * against the tops of the "f"s of "Turning system off" looking cut off on the bench Harmony 700, which it did
 * not cure: the "f"'s top stroke falls between two pixel rows in our letters and is drawn a faint grey, the
 * letter itself is whole. Left as it is until the letters' face changes.
 */
export const OUR_STARTUP_TITLE_LOWER = 2;

/** The y of a start up title's two lines on this configuration: Logitech's, or ours lower. */
export function startupTitleYs(c: Container): readonly [number, number] {
  const lower = inOurLook(c) ? OUR_STARTUP_TITLE_LOWER : 0;
  return [STARTUP_TITLE_Y + lower, STARTUP_TITLE_SECOND_Y + lower];
}

/**
 * Below the title every start up screen draws the same three lines, each centred in the start up font,
 * at y 82, 96 and 110, which is that font's height apart: 40 start up screens of 40 on the thirteen
 * compiles. Built rather than copied off another activity's screen. **Fitted**:
 * every compile here draws them in English, so what a remote set to another language draws is not known,
 * and the places are measured for a start up font 14 high only, which `startupParts` refuses otherwise.
 */
const startupFixedLines = (): readonly string[] => FOUR_SLOT_WORDS.startupLines;

export const STARTUP_FIXED_LINE_Y: readonly number[] = [82, 96, 110];

/** The word under the working screen's centre key, which goes to the device list. */
const workingScreenWord = (): string => FOUR_SLOT_WORDS.workingScreenBottom;

/**
 * The base slot 14 records keyed by the activity, found by their keys and what their cases queue: every
 * activity and the idle value, activities entering a mode and the idle value not, is the working
 * screen's; the same keys all entering a mode are the key under Devices'; every activity and not the idle
 * value, each selecting that activity's own keypad map, is the binding set's. One, one or more, and
 * one, on 13 of 13, and anything else is refused rather than guessed at.
 *
 * **The key sets are generated from the counter**, rather than taken from the activities the start lists hold: the
 * counter's values are 0 to its maximum, one of them, its starting value, is the idle value and every other is an
 * activity. The activities the start lists hold are checked against that, and so is the counter's name, which is
 * generated from its maximum, and the stored order of every record found, which is `compilerCaseOrder`'s. On the
 * thirteen compiles all three hold, and the counter's record is `activityStateVariables`' exactly, the idle value at
 * the maximum.
 *
 * **What is still read is which record is which**, by what its cases do, since the records' indices
 * are the description's order and nothing generates that yet. So a configuration with no
 * activity is refused here: its records would hold the idle case alone, nothing tells the working
 * screen's from the key under Devices' by keys, and no user configuration of a Harmony 600, 650 or
 * 700 without an activity exists here to show what such a configuration holds.
 *
 * **The order check pins nothing beyond ascending** on the thirteen, whose keys here are 0 to at most 5,
 * where `compilerCaseOrder` is ascending; past key 15 the order is unpinned and refused.
 */
export function activityMaps(c: Container, starts: Arch14Starts): ActivityMaps {
  const maps = valueMaps(c);
  if (maps === undefined) throw new ComposeError('base slot 14 does not read');
  const counter = stateVariables(c).find((one) => one.index === starts.counter);
  const highest = counter?.record?.second;
  if (counter === undefined || highest === undefined || starts.idle > highest) {
    throw new ComposeError(`the ${ACTIVITY_STATE_NAME} variable does not read as a counter with its idle value in range`);
  }
  // The counter's name, generated: its stem and its number of values.
  const named = stateVariableName(COUNTER_STEM, highest);
  if (counter.name !== named) {
    throw new ComposeError(`the activity counter is named ${counter.name}, and one of maximum ${highest} is ${named}`);
  }
  // The key sets, generated from the counter alone, then the start lists checked against them.
  const everything = Array.from({ length: highest + 1 }, (_, k) => k);
  const activities = everything.filter((value) => value !== starts.idle);
  const held = [...starts.startup.keys()].sort((a, b) => a - b);
  if (held.join() !== activities.join()) {
    throw new ComposeError(`the counter states activities ${activities.join(', ') || 'none'} and the start lists `
      + `hold ${held.join(', ') || 'none'}`);
  }
  const found = activityKeyedMaps(c, starts.counter, starts.idle, activities, starts.sets);
  // The keypad map record is in every file here that holds an activity, 55 of 55 distinct Harmony 600, 650
  // and 700 files, Logitech's and ours built on them alike, and in none built on our empty configuration,
  // whose first activity was composed with no record to add a case to.
  const working = [found.working];
  const devices = found.devices;
  const select = found.select === undefined ? [] : [found.select];
  // Each record's stored order, generated and compared: a record in another order is not one whose
  // order an appended case keeps the compiler's.
  for (const index of [...working, ...devices, ...select]) {
    const keys = (maps[index]?.entries ?? []).map(([key]) => key);
    if (caseOrderOf(keys)?.join() !== keys.join()) {
      throw new ComposeError(`base slot 14 record ${index} holds its cases in an order compilerCaseOrder does not give, or past the keys it pins`);
    }
  }
  return { working: working[0] as number, devices, select: select[0] };
}

/**
 * The four base slot 14 records keyed by the activity on a Harmony 600, 650 or 700, of three kinds, with every
 * check `activityMaps` makes: the start sequence against the Off key map, the key sets against the
 * counter, and the stored order against the compiler's. Exported for the calibration.
 */
export function activityKeyedRecords(c: Container): ActivityMaps {
  if (c.architecture !== 14) throw new ComposeError('the activity keyed records are the Harmony 600, 650 and 700\'s alone');
  return activityMaps(c, arch14Starts(c));
}

/**
 * **The mode of each activity's working screen, by the activity's value**: the working screen record keyed by the
 * activity, `activityKeyedRecords`, each case queuing `0x7E <mode>`. A case that enters no mode is left
 * out. Refused as `activityKeyedRecords` refuses, a configuration with no activity among them.
 */
export function fourSlotWorkingScreens(c: Container): Map<number, number> {

  const out = new Map<number, number>();
  const record = valueMaps(c)?.[activityKeyedRecords(c).working];

  for (const [value, target] of record?.entries ?? []) {
    const queued = caseQueued(c, target);
    if (queued?.opcode === ENTER_MODE) out.set(value, queued.operand);
  }

  return out;

}

/** The activity counter's stem, `CurrentActivityState_0`, as `activityStateVariables` names it. */
const COUNTER_STEM = `${ACTIVITY_STATE_NAME}_0`;

/** `compilerCaseOrder`, or undefined for a key set whose order it does not pin. */
function caseOrderOf(keys: readonly number[]): number[] | undefined {
  try {
    return compilerCaseOrder(keys);
  } catch (error) {
    if (error instanceof RangeError) return undefined;
    throw error;
  }
}

/** What an activity's own two screens are drawn with in one Harmony 600, 650 or 700 configuration. */
export interface ActivityScreenChrome {
  look: string;
  /** The start up screen's picture, one per look, located by content. */
  startupPicture: number;
  /**
   * The font a start up screen draws in, font 2 on all thirteen compiles. **Read, not built**: it is the
   * configuration's numbering of its font sets, and it is read off the
   * configuration's own start up screens, all of which have to agree.
   */
  startupFont: number;
  /** A start up screen's key map: the press of every keypad scan, 1 to 54, bound to nothing. */
  startupKeyMap: KeyMapEntry[];
  /** A working screen page's chrome: a device page's with its own two backgrounds, program and word. */
  working: PageFrame;
  /** A working screen's own key map: the key under Devices, and the program tag running `working.corner`. */
  workingKeyMap: KeyMapEntry[];
  /**
   * The device list the key under Devices opens while no activity runs, which is the list a composed
   * activity's case opens until it has a list of its own, `composeActivityDeviceList`.
   */
  idleList: number;
}

/**
 * The font every start up screen of the configuration selects, its program's second instruction.
 * Refused where they disagree or where there is none to read.
 */
function startupFontOf(c: Container, starts: Arch14Starts): number {
  const records = modeRecords(c) ?? [];
  const fonts = new Set<number>();
  for (const mode of starts.startup.values()) {
    const page = records[mode]?.pages[0];
    const select = page === undefined ? undefined : screenProgram(c, page.program)?.[1];
    if (select?.opcode !== SCREEN_SELECT_FONT) throw new ComposeError(`start up screen ${mode} selects no font where every one does`);
    fonts.add(select.operands[0] as number);
  }
  if (fonts.size !== 1) {
    throw new ComposeError(`the start up screens select ${fonts.size} fonts, so none is the start up font`);
  }
  return [...fonts][0] as number;
}

/**
 * The start up screen's picture, one per look, located by content: what every start up screen draws under its title,
 * and All Off's working screen too. Refused where the configuration holds it more than once or not at all.
 */
export function startupPicture(c: Container): number {
  const look = DEVICE_PAGE_LOOKS.find((one) => one.name === deviceModeChrome(c).look) as DevicePageLook;
  return startupPictureIn(look, picturesByContent(c));
}

function startupPictureIn(look: DevicePageLook, pictures: Map<string, number[]>): number {
  const found = pictures.get(look.startup) ?? [];
  if (found.length > 1) throw new ComposeError(`${look.name}'s start up picture is stored ${found.length} times`);
  if (found[0] === undefined) throw new ComposeError(`the configuration holds no start up picture of ${look.name}`);
  return found[0];
}

/**
 * An activity's start up screen and working screen chrome on a Harmony 600, 650 or 700, built:
 *
 * * **the start up screen** draws its look's `startup` picture at 0, 0, selects the start up font, draws
 *   "Starting" and the name, broken at `STARTUP_TITLE_MAX` and each line centred, and below it the three
 *   `startupFixedLines`, each centred; its record binds the press of every keypad scan to nothing, in
 *   `compilerTagOrder`'s order, and its one page binds nothing;
 * * **the working screen** is a device mode page's chrome, `deviceModeChrome`, with three differences:
 *   the backgrounds, the activity menu's page of one activity for a page of one command or none and the
 *   look's `workingSeveral` for more; the queued program, the activity menu's corner program,
 *   `fourSlotMenuChrome`; and the word, "Devices", in the bottom word font and centred, `bottomWord`. Its
 *   record maps the key under Devices as a device mode does, `devicesKeyOperand`, and runs the queued
 *   program under the program tag;
 * * **the key under Devices** of a composed activity opens the idle device list, `idleDeviceList`, as a
 *   `caseProgram`.
 *
 * Then every start up screen, every working screen page and every case of the activity keyed records the configuration
 * holds is checked against what is built, `checkActivityScreens`, so a configuration whose own screens disagree is
 * refused rather than extended. What is still read: the start up font, the configuration's own numbering of its font
 * sets; the queued program, the Devices key operand and the idle list, each off the activity menu by its own route
 * rather than off another activity's screen; and the pictures' and texts' addresses, since the bytes are already in the
 * configuration, Logitech's or drawn by ours.
 */
export function activityScreenChrome(c: Container): ActivityScreenChrome {
  if (c.architecture !== 14) {
    throw new ComposeError('an activity\'s screens are built here for the Harmony 600, 650 and 700 only');
  }
  if (inOurLook(c)) return ourActivityScreenChrome(c);
  const device = deviceModeChrome(c);
  const menu = fourSlotMenuChrome(c, 'activity menu');
  const look = DEVICE_PAGE_LOOKS.find((one) => one.name === device.look) as DevicePageLook;
  const pictures = picturesByContent(c);
  const held = (key: string, role: string): number | undefined => {
    const found = pictures.get(key) ?? [];
    if (found.length > 1) throw new ComposeError(`${look.name}'s ${role} picture is stored ${found.length} times`);
    return found[0];
  };
  const startupPicture = startupPictureIn(look, pictures);
  if (menu.corner === undefined) throw new ComposeError('the activity menu queues no corner program');
  const corner = menu.corner;
  const word = bottomWord(c, workingScreenWord());
  const starts = arch14Starts(c);
  const press = (scan: number): number => (KEY_EVENT_PRESS << KEY_EVENT_SHIFT) | scan;
  const keypad = Array.from({ length: KEYPAD_LAST_SCAN - KEYPAD_FIRST_SCAN + 1 }, (_, k) => press(KEYPAD_FIRST_SCAN + k));
  const devicesKey = devicesKeyOperand(c);
  const chrome: ActivityScreenChrome = {
    look: look.name,
    startupPicture,
    startupFont: startupFontOf(c, starts),
    startupKeyMap: compilerTagOrder(keypad).map((tag) => ({ tag, operand: 0, opcode: 0 })),
    working: {
      look: look.name,
      single: held(look.activitiesSingle, 'working screen one command'),
      crossed: held(look.workingSeveral, 'working screen'),
      topBar: device.topBar, bottomBar: device.bottomBar, corner,
      word: workingScreenWord(), backFont: word.font, backCodes: word.codes, backX: word.x,
      backHome: inlineHomes(c).get(word.codes.join(',')),
    },
    workingKeyMap: compilerTagOrder([DEVICES_KEY_TAG, DEVICE_MODE_PROGRAM_TAG]).map((tag) => (tag === DEVICES_KEY_TAG
      ? { tag, operand: devicesKey, opcode: MAP_VALUE_OPCODE }
      : { tag, operand: corner, opcode: RUN_SCREEN_PROGRAM })),
    idleList: idleDeviceList(c),
  };
  checkActivityScreensWith(c, chrome, starts);
  return chrome;
}

/**
 * An activity's screens' chrome in our look. The start up screen draws the picture Off draws and
 * in Off's font, read off Off's own page, its first `0x02` and its second instruction: All Off's screen is a
 * start up screen with another title, and on a configuration with no activity Off is the one
 * there is. Where start up screens exist their font is read off them, as on Logitech's. The working screen
 * is the activity state's: its flat background on a page of any number of commands and its corner program,
 * `stateLookOf` in the activity colour, which the composer adds where the file holds none, `withStateLook`.
 * The rest as on Logitech's pages.
 */
function ourActivityScreenChrome(c: Container): ActivityScreenChrome {
  const device = deviceModeChrome(c);
  const look = stateLookOf(c, ourStateColours(c).activity ?? FOUR_SLOT_CHOICES.stateColours.activity);
  if (look === undefined) throw new ComposeError('the configuration holds no activity look to draw a working screen in');
  const startup = ourStartupLook(c);
  const word = bottomWord(c, workingScreenWord());
  const starts = arch14Starts(c);
  const press = (scan: number): number => (KEY_EVENT_PRESS << KEY_EVENT_SHIFT) | scan;
  const keypad = Array.from({ length: KEYPAD_LAST_SCAN - KEYPAD_FIRST_SCAN + 1 }, (_, k) => press(KEYPAD_FIRST_SCAN + k));
  const devicesKey = devicesKeyOperand(c);
  const chrome: ActivityScreenChrome = {
    look: OUR_LOOK,
    startupPicture: startup.picture,
    startupFont: startup.font,
    startupKeyMap: compilerTagOrder(keypad).map((tag) => ({ tag, operand: 0, opcode: 0 })),
    working: {
      look: OUR_LOOK,
      single: look.background, crossed: look.background,
      topBar: device.topBar, bottomBar: device.bottomBar, corner: look.corner,
      word: workingScreenWord(), backFont: word.font, backCodes: word.codes, backX: word.x,
      backHome: inlineHomes(c).get(word.codes.join(',')),
    },
    workingKeyMap: compilerTagOrder([DEVICES_KEY_TAG, DEVICE_MODE_PROGRAM_TAG]).map((tag) => (tag === DEVICES_KEY_TAG
      ? { tag, operand: devicesKey, opcode: MAP_VALUE_OPCODE }
      : { tag, operand: look.corner, opcode: RUN_SCREEN_PROGRAM })),
    idleList: idleDeviceList(c),
  };
  checkActivityScreensWith(c, chrome, starts);
  return chrome;
}

/**
 * **The font an activity menu row's label is drawn in first**, before `activityRowLabel` passes to another where that
 * one cannot spell the name: the one in effect at the closing bar of the menu's last page, which is its existing
 * label's. **One font per page** is the compiler's rule, 5 of 5 full pages on the four arch 14 configurations drawing
 * both labels in one, and the Harmony 700's last page is why it is read off that page and not the first: its lone
 * label is in a smaller font than the menu's others. A page with no label has only its title's font in
 * effect there, so the first label takes the device pages' label font, the first set of the largest label size: the
 * font of 87 of the 99 labelled activity menu pages on the Harmony 600, 650 and 700 files in the lab; 3 of the rest are
 * long labels a size smaller and 9 one file of ours. Asked by the row's composer and by the activity
 * screen's, which cuts the name for the row too, `fourSlotActivityName`.
 */
export function activityRowFont(c: Container, menu: number): number {

  const page = modeRecords(c)?.[menu]?.pages.at(-1);
  if (page === undefined) throw new ComposeError('the activity menu has no page');
  const read = menuLayout(c, taggedList(c, page.list)?.entries ?? []);
  const lastProgram = screenProgram(c, page.program) ?? [];
  const bar = lastProgram.findLastIndex((one) => one.opcode === SCREEN_DRAW_IMAGE_AT);
  const preferred = read === undefined || read.used === 0 ? fourSlotTemplate(c, undefined).labelFont
    : lastProgram.slice(0, bar < 0 ? 0 : bar).findLast((one) => one.opcode === SCREEN_SELECT_FONT)?.operands[0];
  if (preferred === undefined) throw new ComposeError("the activity menu's last page selects no label font");

  return preferred;

}

/**
 * **An activity's name as its activity menu row's label**: the font it is drawn in, the first that spells it from
 * `preferred`, the text drawn and its codes. Whole where it fits a row, and otherwise the longest start of it that
 * does with `..` after it, `longestCut`. A row's width is the composer's own conservative limit, the width a corner
 * layout's labels span, 3 to 125. The compiler draws a name too wide for the label font whole in a smaller font, and a
 * centred label reaches 128 on one two row device list; this cuts instead. A letter no font spells is
 * refused by `fontThatSpells`, the one refusal left here. The activity menu's builder draws by it, and the family's
 * `nameRefusal` answers `check` with it.
 */
export function activityRowLabel(c: Container, label: string, preferred: number): {
  readonly font: number; readonly codes: number[]; readonly text: string;
} {

  const map = characterMap(c);
  if (map === undefined) throw new ComposeError('the config draws no text this can spell from');
  const font = fontThatSpells(c, map, label, preferred);
  const fontSet = (fontSets(c) ?? [])[font];
  if (fontSet === undefined) throw new ComposeError(`the config does not carry font ${font}`);

  const room = FOUR_SLOT_RIGHT_END - FOUR_SLOT_LEFT_X;
  const spell = (text: string): number[] => codesFor(map, c, fontSet, text, font);
  const fits = (text: string): boolean => textWidth(c, fontSet, spell(text)) <= room;
  const text = fits(label) ? label : longestCut(label, fits);
  if (text === undefined) throw new ComposeError(`no start of '${label}' fits a row of ${room} pixels`);

  return { font, codes: spell(text), text };

}

/**
 * What a screen drawn while no activity runs takes besides its own background and corner program: the two bars and
 * the start up screen's picture and font. Off's Help is drawn with it, over the idle state's look.
 */
export interface IdleScreenChrome {
  readonly topBar: number;
  readonly bottomBar: number;
  readonly startupPicture: number;
  readonly startupFont: number;
}

/**
 * **The idle chrome, read with no activity needed on a configuration of ours**: the bars every screen of ours draws,
 * `deviceModeChrome`'s, and Off's start up picture and font, `ourStartupLook`, which are the values an activity's
 * chrome takes in our look, so a configuration with activities draws the same with either. Logitech's look holds
 * these pictures as an activity's working screen draws them, so there it is the activity's chrome, which needs an
 * activity.
 */
export function idleScreenChrome(c: Container): IdleScreenChrome {

  if (!inOurLook(c)) {
    const chrome = activityScreenChrome(c);
    return {
      topBar: chrome.working.topBar,
      bottomBar: chrome.working.bottomBar,
      startupPicture: chrome.startupPicture,
      startupFont: chrome.startupFont,
    };
  }

  const device = deviceModeChrome(c);
  const startup = ourStartupLook(c);

  return {
    topBar: device.topBar,
    bottomBar: device.bottomBar,
    startupPicture: startup.picture,
    startupFont: startup.font,
  };

}

/**
 * A start up screen's picture and font on a configuration of ours: Off's picture, and the font the start up screens
 * already held draw in, or Off's, which it selects second, where none is held yet. Apart from the rest of the chrome,
 * since these two are all a start up screen's title is judged by, and an empty configuration, with no device page to
 * take the rest from, has them.
 */
function ourStartupLook(c: Container): { readonly picture: number; readonly font: number } {
  const off = screenRecordModes(c, takeApart(c)).off;
  const offPage = modeRecords(c)?.[off]?.pages[0];
  const offProgram = offPage === undefined ? [] : screenProgram(c, offPage.program) ?? [];
  const offImage = offProgram.find((one) => one.opcode === SCREEN_DRAW_IMAGE);
  const offFont = offProgram[1];
  if (offImage === undefined || offFont?.opcode !== SCREEN_SELECT_FONT) {
    throw new ComposeError(`Off, mode ${off}, draws no picture or selects no font second`);
  }
  const starts = arch14Starts(c);
  return {
    picture: u24(offImage.operands, offImage.operands.length - 3),
    font: starts.startup.size > 0 ? startupFontOf(c, starts) : offFont.operands[0] as number,
  };
}

/**
 * A start up screen built, as parts: the picture, the font, the title "Starting" and `label` broken
 * greedily at `STARTUP_TITLE_MAX` onto at most two lines at y 5 and 19, each centred, then the three
 * fixed lines, each centred, and the end. A name too long for the two lines is cut short, `startupTitleName`.
 */
function startupParts(c: Container, chrome: ActivityScreenChrome, label: string): MenuPart[] {
  const { name } = startupTitleName(c, chrome.startupFont, label);
  return fixedLineScreenParts(c, chrome.startupPicture, chrome.startupFont, FOUR_SLOT_WORDS.startupTitle(name));
}

/**
 * **An activity's name as its start up screen's title draws it**, in `font`, and the title's lines: whole where
 * "Starting" and the name break onto the screen's two lines, `startupTitleLines`, and otherwise the longest start of
 * the name that does with `..` after it, `longestCut`. Where not even that fits, the whole name and no lines, which
 * `fixedLineScreenParts` then refuses. A letter the font cannot spell is refused by the speller, which is what the
 * family's `nameRefusal` answers `check` with.
 */
export function startupTitleName(
  c: Container,
  font: number,
  label: string,
): { readonly name: string; readonly lines: readonly string[] | undefined } {

  const map = characterMap(c);
  const set = (fontSets(c) ?? [])[font];
  if (map === undefined) throw new ComposeError('the config draws no text this can spell from');
  if (set === undefined) throw new ComposeError(`the config does not carry font ${font}`);

  const widthOf = (text: string): number => textWidth(c, set, codesFor(map, c, set, text, font));
  const linesOf = (name: string): string[] | undefined => startupTitleLines(FOUR_SLOT_WORDS.startupTitle(name), widthOf);
  const fits = (name: string): boolean => linesOf(name) !== undefined;
  const name = fits(label) ? label : longestCut(label, fits) ?? label;

  return { name, lines: linesOf(name) };

}

/** What `fourSlotActivityName` judges a name by: the screens' chrome, the device pages' template and the page count. */
interface ActivityNamePlaces {
  /** The activity's name, as the document holds it. */
  readonly label: string;
  /** The activity screens' chrome, whose start up font the start up title is drawn in. */
  readonly chrome: ActivityScreenChrome;
  /** The device pages' template, whose title font the working screen's title is drawn in. */
  readonly template: FourSlotTemplate;
  /** How many pages the working screen has: with more than one, the title stops short of the page counter. */
  readonly pageCount: number;
}

/**
 * **An activity's name as the Harmony 600, 650 and 700 draw it**, one text on its start up screen, its working screen's
 * title and its activity menu row: the name where it fits all three as the builders lay each out, and otherwise the
 * longest start of it with `..` after it that does, `longestCut`. Where not even a first letter does, the name, which
 * the builder then refuses.
 *
 * **One text and not each place its own longest start**: the three are how a reader names an activity, the menu row's
 * label being the name its own screens say, `activityNames`, and the check of every start up screen builds it from the
 * working screen's title, `checkActivityScreens`, so a name drawn otherwise in each would read back as no name. So a
 * name too wide for the row is drawn cut on its start up screen too, though that screen's two lines would hold it.
 * The row is judged in the font `activityRowFont` gives, which is the one its composer draws in.
 */
function fourSlotActivityName(c: Container, places: ActivityNamePlaces): string {

  const {
    label,
    chrome,
    template,
    pageCount,
  } = places;

  const map = characterMap(c);
  const titleSet = (fontSets(c) ?? [])[template.titleFont];
  const startSet = (fontSets(c) ?? [])[chrome.startupFont];
  if (map === undefined) throw new ComposeError('the config draws no text this can spell from');
  if (titleSet === undefined) throw new ComposeError(`the config does not carry font ${template.titleFont}`);
  if (startSet === undefined) throw new ComposeError(`the config does not carry font ${chrome.startupFont}`);

  // The working screen's title stops short of the page counter on a screen of several pages, and of the edge otherwise,
  // from where this configuration draws a title, `fourSlotTitleXY`.
  const titleRoom = (pageCount > 1 ? fourSlotCounterX(c)[0] : FOUR_SLOT_SCREEN_WIDTH) - fourSlotTitleXY(c)[0];
  const titleFits = (name: string): boolean =>
    textWidth(c, titleSet, codesFor(map, c, titleSet, name, template.titleFont)) <= titleRoom;
  // The start up screen's "Starting" and the name, on its two lines.
  const startWidth = (text: string): number => textWidth(c, startSet, codesFor(map, c, startSet, text, chrome.startupFont));
  const startFits = (name: string): boolean => startupTitleLines(FOUR_SLOT_WORDS.startupTitle(name), startWidth) !== undefined;
  // The menu row, where the configuration has an activity menu, judged as its composer draws it.
  const menu = activityMenus(c).menu;
  const rowFont = menu === undefined ? undefined : activityRowFont(c, menu);
  const rowFits = (name: string): boolean => rowFont === undefined || activityRowLabel(c, name, rowFont).text === name;

  const fits = (name: string): boolean => rowFits(name) && titleFits(name) && startFits(name);

  return fits(label) ? label : longestCut(label, fits) ?? label;

}

/**
 * **A start up screen's title broken onto its lines**: greedily at the spaces, as many words to a line as stay within
 * `STARTUP_TITLE_MAX` by `widthOf`, or undefined where that takes more than two lines or leaves a line wider. The one
 * break of the builder, `fixedLineScreenParts`, and of the cut of a name too long for it, `startupTitleName`.
 */
function startupTitleLines(title: string, widthOf: (text: string) => number): string[] | undefined {

  const lines: string[] = [];
  for (const word of title.split(' ')) {
    const last = lines.at(-1);
    if (last !== undefined && widthOf(`${last} ${word}`) <= STARTUP_TITLE_MAX) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }

  return lines.length > 2 || lines.some((line) => widthOf(line) > STARTUP_TITLE_MAX) ? undefined : lines;

}

/**
 * **Why an activity's name cannot be drawn on its start up screen**, or undefined where it can: the screen laid out as
 * the builder lays it out, `startupParts`, its refusal the answer, which is a letter its font cannot spell, since a
 * name too long for the title's two lines is cut short, `startupTitleName`. A second
 * line drawing the same letters as a row of the activity menu, its own name or another activity's, is built, the row
 * pointing at the start up screen's copy, so it is no refusal. The family's `nameRefusal` answers `check` with it.
 */
export function fourSlotStartupRefusal(c: Container, label: string): string | undefined {

  try {
    // On a configuration of ours the picture and the font alone, which an empty one holds with no device page yet; on
    // one of Logitech's the chrome the builder reads.
    const startup = inOurLook(c) ? ourStartupLook(c) : activityScreenChrome(c);
    const font = 'font' in startup ? startup.font : startup.startupFont;
    fixedLineScreenParts(
      c,
      'picture' in startup ? startup.picture : startup.startupPicture,
      font,
      FOUR_SLOT_WORDS.startupTitle(startupTitleName(c, font, label).name),
    );

    return undefined;
  } catch (error) {
    if (error instanceof ComposeError) return error.message;
    throw error;
  }

}

/**
 * **How an activity's screen draws a row's label** on `c`, a configuration in the activity state's look: broken the
 * way the compiler breaks a corner label, `fourSlotLabelLines`, and where it is too wide, in a smaller font or refused,
 * `FourSlotChoices.labelTooWide`. The one reading of it, for the builder, `composeFourSlotActivityScreen`, and for the
 * judgement `check` lists a label by, `fourSlotActivityLabelRefusal`.
 */
function activityLabelDrawer(
  c: Container,
  device: FourSlotTemplate,
  charMap: NonNullable<ReturnType<typeof characterMap>>,
  choices: FourSlotChoices,
): (label: string) => { font: number; lines: number[][] } {

  const set = (fontSets(c) ?? [])[device.labelFont];
  if (set === undefined) throw new ComposeError(`the config does not carry font ${device.labelFont}`);
  const smaller = choices.labelTooWide === 'refuse' ? [] : smallerLabelFonts(c, charMap, device.labelFont,
    new Set([device.titleFont, device.counterFont, device.device.backFont]));

  return (label) => fourSlotLabelLines(charMap, c, set, device.labelFont, label, smaller);

}

/**
 * **Why an activity's screen cannot draw a label as a row's label**, or undefined where it can, asked of the judge this
 * returns for `c`, a configuration
 * holding a device page to take the label font from, by the builder's own drawing, `activityLabelDrawer`. An
 * activity's screen breaks a label where a device page breaks it, at its spaces or at the first word boundary of a name
 * with no space, `labelLines`, but it never cuts one with `..`, which a device page does in its smallest size, so a
 * name too long for two lines in any label font the screen may take is one a device's own screen shows, cut, and an
 * activity's screen refuses. The family's `buildRefusals` answers `check` with it.
 */
export function fourSlotActivityLabelRefusal(
  c: Container,
  choices: FourSlotChoices,
): (label: string) => string | undefined {

  const charMap = characterMap(c);
  if (charMap === undefined) throw new ComposeError('the config draws no text this can spell from');
  const draw = activityLabelDrawer(c, fourSlotTemplate(c, undefined), charMap, choices);

  return (label) => {
    try {
      draw(label);
      return undefined;
    } catch (error) {
      if (error instanceof ComposeError) return error.message;
      throw error;
    }
  };

}

/**
 * The screen a start up screen is, with any title: the picture, the font, the title broken greedily at
 * `STARTUP_TITLE_MAX` onto at most two lines at y 5 and 19, each centred, the three fixed lines, each
 * centred, and the end. `startupParts` gives it "Starting" and an activity's name; All Off's working
 * screen, "Turning system off", is the same screen with its own title.
 */
export function fixedLineScreenParts(c: Container, picture: number, font: number, title: string): MenuPart[] {
  const map = characterMap(c);
  const set = (fontSets(c) ?? [])[font];
  if (map === undefined) throw new ComposeError('the config draws no text this can spell from');
  if (set === undefined) throw new ComposeError(`the config does not carry font ${font}`);
  // The fixed lines' places are measured, not derived: 14 apart, which is font 2's height on all thirteen
  // compiles. A start up font of another height has no measured places, so it is refused.
  if (set.height !== (STARTUP_FIXED_LINE_Y[1] as number) - (STARTUP_FIXED_LINE_Y[0] as number)) {
    throw new ComposeError(`the start up font is ${set.height} high, and the fixed lines are measured only for one 14 high`);
  }
  const codesOf = (text: string): number[] => codesFor(map, c, set, text, font);
  const widthOf = (text: string): number => textWidth(c, set, codesOf(text));
  const lines = startupTitleLines(title, widthOf);
  if (lines === undefined) {
    throw new ComposeError(`'${title}' does not fit a start up screen's two lines of `
      + `${STARTUP_TITLE_MAX} pixels: give the activity a shorter label`);
  }
  const centred = (text: string, y: number, role: 'title' | 'fixed'): MenuPart => ({
    op: 'text', x: Math.floor((FOUR_SLOT_SCREEN_WIDTH - widthOf(text)) / 2), y, codes: codesOf(text), role,
  });
  return [
    { op: 'image', address: picture },
    { op: 'font', font },
    ...lines.map((line, k) => centred(line, startupTitleYs(c)[k === 0 ? 0 : 1], 'title')),
    ...startupFixedLines().map((line, k) => centred(line, STARTUP_FIXED_LINE_Y[k] as number, 'fixed')),
    { op: 'end' },
  ];
}

/** A key map against the built one, entry for entry in the narrow form; the first difference, or undefined. */
function keyMapDifference(entries: readonly TaggedEntry[], built: readonly KeyMapEntry[]): string | undefined {
  if (entries.length !== built.length) return `${entries.length} entries where ${built.length} are built`;
  const k = entries.findIndex((entry, at) => {
    const want = built[at] as KeyMapEntry;
    return entry.tag !== want.tag || entry.opcode !== want.opcode || entry.operand !== want.operand || entry.flags !== undefined;
  });
  return k < 0 ? undefined : `entry ${k}, tag 0x${(entries[k] as TaggedEntry).tag.toString(16)}, is not the built one`;
}

/** What `checkActivityScreens` checked: start up screens, working screens and their pages, and cases. */
export interface ActivityScreensChecked {
  startups: number;
  working: number;
  workingPages: number;
  cases: number;
}

/**
 * Every activity's two screens and every case of its keyed records against what `activityScreenChrome`
 * builds, refused with the first difference:
 *
 * * each start up screen whole: its record's key map, one page binding nothing in the two byte empty
 *   list, its page record, and its program part for part against `startupParts` built from the
 *   activity's name, every text drawn by reference pointing at the compiler's one inline copy of it and
 *   every text drawn inline being that copy;
 * * each working screen's key map, and every page's chrome, `checkPageFrames`: the middle, the title,
 *   counter and labels, is laid out from the devices' own screen items and is not checked here;
 * * every case of the working screen record, the two records under the key under Devices and the keypad
 *   map record, byte for byte a `caseProgram`. Of the operands, an activity's working screen case is
 *   checked to enter the mode its start sequence ends on, `Arch14Starts.endsOn`, and both Devices
 *   records' idle case to enter `idleDeviceList`'s list; an activity's two Devices cases are held to one
 *   list, the same in both, an activity device list no other activity's case enters or the idle list for
 *   a composed activity without its own yet, which list being read; and the keypad map
 *   case's entry is `activityKeyedRecords`' requirement. The working screen record's idle case queues a
 *   further record and is not built.
 */
export function checkActivityScreens(c: Container, chrome: ActivityScreenChrome): ActivityScreensChecked {
  return checkActivityScreensWith(c, chrome, arch14Starts(c));
}

function checkActivityScreensWith(c: Container, chrome: ActivityScreenChrome, starts: Arch14Starts): ActivityScreensChecked {
  const maps = activityMaps(c, starts);
  const records = modeRecords(c) ?? [];
  const values = valueMaps(c) ?? [];
  const homes = inlineHomes(c);
  // The name a start up screen is titled with is the one its working screen is titled with on every
  // page, 40 activities of 40 on the thirteen compiles, and the menu's name for it where the menu
  // resolves one, which it does not for every composed activity.
  const named = new Map(activityNames(c).flatMap((one) => (one.name === undefined ? [] : [[one.activity, one.name] as const])));
  const strings = screenStrings(c, characterMap(c));
  const titleOf = (mode: number): string | undefined => {
    const titles = new Set((records[mode]?.pages ?? []).map((page) => strings.find((one) => one.program === page.program
      && isFourSlotTitleAt(one.x, one.y))?.text));
    return titles.size === 1 ? [...titles][0] : undefined;
  };
  const caseBytes = (map: number, key: number): string => {
    const target = values[map]?.entries.find(([one]) => one === key)?.[1];
    const at = target === undefined ? undefined : c.blobOffsetOf(target);
    return at === undefined ? 'none' : [...c.blob.subarray(at, at + 5)].join(',');
  };
  const expect = (map: number, key: number, opcode: number, operand: number, what: string): void => {
    if (caseBytes(map, key) !== [...caseProgram(opcode, operand)].join(',')) {
      throw new ComposeError(`record ${map}'s case for ${key} is not the built ${what}`);
    }
  };
  const checked: ActivityScreensChecked = { startups: 0, working: 0, workingPages: 0, cases: 0 };
  const activityLists = new Set(fourSlotMenus(c).filter((one) => one.kind === 'activity device list').map((one) => one.menu));
  const listsTaken = new Set<number>();
  for (const [activity, mode] of [...starts.startup].sort((a, b) => a[0] - b[0])) {
    // The working screen this activity's start ends on, whose title names it.
    const target = values[maps.working]?.entries.find(([key]) => key === activity)?.[1];
    const working = target === undefined ? undefined : caseQueued(c, target);
    if (working?.opcode !== ENTER_MODE || working.operand !== starts.endsOn.get(activity)) {
      throw new ComposeError(`activity ${activity}'s working screen case does not enter the screen its start sequence ends on`);
    }
    // A start that shows another screen first shows the activity's own device list, through a record under the key under
    // Devices, as that key does, `fourSlotOpeningInstruction`, and nothing else.
    const opening = starts.opensOn.get(activity);
    if (opening !== undefined && (opening.opcode !== MAP_VALUE_OPCODE || !maps.devices.includes(opening.operand >> 8))) {
      throw new ComposeError(`activity ${activity}'s start shows a screen through record ${opening.operand >> 8}, which is not under the key under Devices`);
    }
    const name = titleOf(working.operand);
    if (name === undefined || (named.has(activity) && named.get(activity) !== name)) {
      throw new ComposeError(`activity ${activity}'s working screen pages are not titled with one name, the menu's`);
    }

    const where = `activity ${activity}'s start up screen ${mode}`;
    const record = records[mode];
    const page = record?.pages[0];
    if (record === undefined || page === undefined || record.pages.length !== 1) {
      throw new ComposeError(`${where} is not one page`);
    }
    const listAt = c.blobOffsetOf(page.list);
    const keys = keyMapDifference(record.entries, chrome.startupKeyMap);
    if (keys !== undefined) throw new ComposeError(`${where}'s key map: ${keys}`);
    if (listAt === undefined || c.blob[listAt] !== 0 || c.blob[listAt + 1] !== 0) {
      throw new ComposeError(`${where}'s page binds something, or not in the two byte empty list`);
    }
    const program = screenProgram(c, page.program) ?? [];
    const difference = partsDifference(c, startupParts(c, chrome, name), program) ?? pageRecordDifference(c, page);
    if (difference !== undefined) throw new ComposeError(`${where}: ${difference}`);
    assertTextsAtHome(c, homes, program, where);
    checked.startups += 1;

    // The working screen, and the four records' cases for the activity.
    expect(maps.working, activity, ENTER_MODE, working.operand, 'working screen case');
    const workingKeys = keyMapDifference(records[working.operand]?.entries ?? [], chrome.workingKeyMap);
    if (workingKeys !== undefined) throw new ComposeError(`activity ${activity}'s working screen's key map: ${workingKeys}`);
    checked.workingPages += checkPageFrames(c, chrome.working, [working.operand], 'working screen');
    checked.working += 1;
    // Which list it is, is read: an activity's own corner list, held by no other activity,
    // or the idle list where `composeActivityDeviceList` has not yet given a composed activity its own.
    const own = values[maps.devices[0] as number]?.entries.find(([key]) => key === activity)?.[1];
    const ownList = own === undefined ? undefined : caseQueued(c, own);
    if (ownList?.opcode !== ENTER_MODE
        || (ownList.operand !== chrome.idleList && (!activityLists.has(ownList.operand) || listsTaken.has(ownList.operand)))) {
      throw new ComposeError(`activity ${activity}'s case under the key under Devices enters neither a device list of its own nor the idle one`);
    }
    if (ownList.operand !== chrome.idleList) listsTaken.add(ownList.operand);
    for (const map of maps.devices) expect(map, activity, ENTER_MODE, ownList.operand, 'device list case');
    if (maps.select !== undefined) {
      expect(maps.select, activity, SELECT_BINDING_SET, SELECT_BINDING_SET_MASK | (starts.sets.get(activity) as number),
             'keypad map case');
    }
    checked.cases += (maps.select === undefined ? 1 : 2) + maps.devices.length;
  }
  for (const map of maps.devices) {
    expect(map, starts.idle, ENTER_MODE, chrome.idleList, 'idle device list case');
    checked.cases += 1;
  }
  return checked;
}

export function composeFourSlotActivityScreen(
  c: Container, activity: number, label: string, rows: readonly ComposeScreenRow[],
  options: WithChoices<ComposeActivityScreenOptions, FourSlotChoices>,
): ComposedActivityScreen {
  const choices = options.choices ?? FOUR_SLOT_CHOICES;
  // A configuration of ours draws its working screens in the activity state's look, which it does not hold
  // until its first activity.
  if (inOurLook(c)) c = withStateLook(c, ourStateColours(c).activity ?? FOUR_SLOT_CHOICES.stateColours.activity);
  // Each subscreen in a colour of its own, its document's or a shade of the screen above, its look added before
  // any address is read below.
  const looked = withSubscreenLooks(c, screensOfRows(rows), 'activity');
  c = looked.container;
  const colourOf = (s: number): number | undefined => (s === 0 ? undefined : looked.colours?.[s]);
  const starts = arch14Starts(c);
  if (starts.startup.has(activity) || activity === starts.idle) {
    throw new ComposeError(`activity ${activity} already has a working screen`);
  }
  const maps = activityMaps(c, starts);
  // The new activity's value is generated, one past the counter's highest, and the four
  // records gain its case at their end, which keeps them in the compiler's order only while that order
  // is ascending, as it is for every key below 16: so both are checked before anything moves.
  if (activity !== nextActivityValue(c)) {
    throw new ComposeError(`activity ${activity} is not the next one, ${nextActivityValue(c)}: one past the counter's highest`);
  }
  const keyed = [maps.working, ...maps.devices, ...(maps.select === undefined ? [] : [maps.select])];
  for (const map of keyed) {
    const keys = [...(valueMaps(c)?.[map]?.entries ?? []).map(([key]) => key), activity];
    if (caseOrderOf(keys)?.join() !== keys.join()) {
      throw new ComposeError(`a case for ${activity} appended to record ${map} is out of compilerCaseOrder's order, or past the keys it pins`);
    }
  }
  if (options.startupLike !== undefined) {
    throw new ComposeError('every start up screen on a Harmony 600, 650 or 700 draws one picture, so there is '
      + 'no other activity\'s to show: startupLike is the Harmony One\'s');
  }
  // The screen the start shows in place of the working screen, where the document states another. Asked before
  // anything moves, so a word the family has no screen for is refused here as well as by the toolkit.
  const opening = fourSlotOpeningInstruction(c, options.opensOn);
  // Both screens and the cases are built, and the configuration's own are checked against
  // what is built before anything moves.
  const chrome = activityScreenChrome(c);
  const device = fourSlotTemplate(c, undefined);
  const charMap = characterMap(c);
  if (charMap === undefined) throw new ComposeError('the config draws no text this can spell from');
  const setOf = (font: number, now: Container = c): FontSet => {
    const set = (fontSets(now) ?? [])[font];
    if (set === undefined) throw new ComposeError(`the config does not carry font ${font}`);
    return set;
  };
  const perPage = FOUR_SLOT_ITEMS.length;
  // The working screen and each subscreen its rows open, each a mode of its own after the working screen's, laid out as
  // its pages are, its corners `fourSlotScreenCells`, each titled `fourSlotScreenTitles`. The labels are known before
  // the modes are.
  const screens = screensOfRows(rows);
  const screenCells = fourSlotScreenCells(screens, 0);
  const pageCounts = screenCells.map((cells) => Math.max(1, Math.ceil(cells.length / perPage)));
  const pageCount = pageCounts[0] as number;
  const mostPages = Math.max(...pageCounts);
  const commands = screens.flatMap((one) => one.rows.flatMap((row) => ('list' in row ? [row] : [])));
  if (mostPages > 9) throw new ComposeError('a page counter of two digits is not composed');
  // The activity's name as its screens and its menu row draw it, one text for all three, cut short where the name does
  // not fit one of them, `fourSlotActivityName`.
  const drawnName = fourSlotActivityName(c, {
    label,
    chrome,
    template: device,
    pageCount,
  });
  // The start up screen, built here once so that a title too wide is refused before anything moves. A second line
  // with the letters of a menu row is built: the row points at the start up screen's copy, `labelHomeAbove`.
  startupParts(c, chrome, drawnName);
  const startupTitle = startupTitleName(c, chrome.startupFont, drawnName);

  // The working screen's title, the name as drawn, which stops short of the page counter, or of the screen's edge on a
  // screen of one page. A subscreen's is its own name, cut short with `..` where it does not fit beside its own counter,
  // as the activity's name is.
  const titleRoomOf = (count: number): number =>
    (count > 1 ? fourSlotCounterX(c)[0] : FOUR_SLOT_SCREEN_WIDTH) - fourSlotTitleXY(c)[0];
  const titleWidthOf = (text: string): number =>
    textWidth(c, setOf(device.titleFont), codesFor(charMap, c, setOf(device.titleFont), text, device.titleFont));
  const titles = fourSlotScreenTitles(screens, label).map((title, s) => {

    if (s === 0) return drawnName;

    const fits = (text: string): boolean => titleWidthOf(text) <= titleRoomOf(pageCounts[s] as number);

    return fits(title) ? title : longestCut(title, fits) ?? title;

  });
  titles.forEach((title, s) => {

    const titleWidth = titleWidthOf(title);
    const titleRoom = titleRoomOf(pageCounts[s] as number);

    if (titleWidth > titleRoom) {
      throw new ComposeError(`'${title}' is ${titleWidth} pixels wide and the working screen's title holds ${titleRoom}`);
    }

  });
  const titleCodes = titles.map((title) => codesFor(charMap, c, setOf(device.titleFont), title, device.titleFont));
  // Each label broken the way the compiler breaks a corner label: one line or two.
  // A label too wide for its corner goes down a size or is refused, `FourSlotChoices.labelTooWide`.
  const drawLabel = activityLabelDrawer(c, device, charMap, choices);
  const screenLabels = screenCells.map((cells) => cells.map((cell) => cell.label));
  const rowLabels = screenLabels.map((cells) => cells.map((text) => drawLabel(text)));
  const existingLists = c.actionLists()?.length ?? 0;
  for (const row of commands) {
    if (!Number.isInteger(row.list) || row.list < 0 || row.list >= existingLists) {
      throw new ComposeError(`'${row.label}' names list ${row.list} of ${existingLists} that exist`);
    }
  }
  const digitCodes = (n: number): number[] =>
    codesFor(charMap, c, setOf(device.counterFont), String(n), device.counterFont);
  const slashCodes = codesFor(charMap, c, setOf(device.counterFont), '/', device.counterFont);
  const needs = new Set(screenLabels.flatMap((cells, s) => Array.from({ length: pageCounts[s] as number }, (_, p) =>
    cells.slice(p * perPage, (p + 1) * perPage).length > 1)));
  if ((needs.has(false) && chrome.working.single === undefined) || (needs.has(true) && chrome.working.crossed === undefined)) {
    throw new ComposeError(`the configuration holds no working screen background of ${chrome.look} for a page of `
      + `${needs.has(false) && chrome.working.single === undefined ? 'one command or none' : 'several commands'}`);
  }
  // Every refusal of the texts is behind us, so the name cut is the one built, reported at both screens;
  // its menu row's composer reports the row.
  if (drawnName !== label) {
    noteCutName({
      owner: 'activity',
      name: label,
      place: 'start-up-screen',
      drawn: startupTitle.lines ?? [],
    });
    noteCutName({
      owner: 'activity',
      name: label,
      place: 'working-screen-title',
      drawn: [drawnName],
    });
  }
  // Each subscreen's way back, the key under the screen with `< ` and the name of the screen above on the bottom line,
  // `wayBackLine`, reported where that name is cut.
  const backs = fourSlotWayBacks(screens, label);
  const backLines = backs.map((back) => (back === undefined ? undefined : wayBackLine(c, chrome.working, back.name)));
  backLines.forEach((line, s) => {

    if (line === undefined || !line.cut) return;
    noteCutName({
      owner: 'activity',
      name: label,
      place: 'subscreen-way-back',
      drawn: [line.word],
      subscreen: fourSlotScreenTitles(screens, label)[s] as string,
    });

  });
  // Each subscreen's title, its own name, reported where it is cut as the activity's is.
  titles.forEach((title, s) => {

    const name = fourSlotScreenTitles(screens, label)[s] as string;

    if (s === 0 || title === name) return;
    noteCutName({
      owner: 'activity',
      name: label,
      place: 'subscreen-title',
      drawn: [title],
      subscreen: name,
    });

  });

  const table = modeTable(c);
  if (table === undefined) throw new ComposeError('base slot 6 states no table');
  const startupMode = table.addresses.length;
  const mode = startupMode + 1;
  const sets = handlerSets(c);
  if (sets === undefined) throw new ComposeError('base slot 9 does not read');
  const set = sets.addresses.length;

  // 1. The start up screen: the built key map, one page with an empty list, and the built program, every
  // text pointing at the compiler's one inline copy of it where the configuration holds one. First a bottom bar widened
  // under a way back, where one needs it, in the picture bank.
  const startupPointed: ReadonlySet<string> = new Set(['title', 'fixed']);
  let current = withWayBackBars(c, chrome.working, backLines.flatMap((line) => (line === undefined ? [] : [line])));
  current = appendMode(current, startupMode, chrome.startupKeyMap, [fourSlotPageList([])], (now) => {
    const parts = startupParts(now, activityScreenChrome(now), drawnName);
    const homes = inlineHomes(now);
    return [{
      length: menuPageBytes(parts, homes, startupPointed, (address) => address).length,
      build: (shifted) => menuPageBytes(parts, homes, startupPointed, shifted),
    }];
  });

  // 2. The working screen: a device mode page's program with the working screen's built chrome and backgrounds, and the
  // working screen's built key map. Then each subscreen, a mode of its own in the order of `screensOfRows`, with the
  // working screen's key map and chrome, as Logitech's favourites page is compiled, so every key does there what it
  // does on the working screen, but the key under the screen, which goes back to the screen above, `wayBackKeyMap`,
  // under its way back drawn on the bottom line.
  const cells = fourSlotScreenCells(screens, mode);
  cells.forEach((screen, s) => {

    const count = pageCounts[s] as number;
    const drawn = rowLabels[s] as { font: number; lines: number[][] }[];
    const pageCells = Array.from({ length: count }, (_, p) => screen.slice(p * perPage, (p + 1) * perPage));
    const pageListBytes = pageCells.map((onPage) => fourSlotPageList(onPage.map((cell) => cell.bound)));
    const back = backs[s];
    const line = backLines[s];
    // A subscreen's key map runs its own look's corner program, `withSubscreenCorner`.
    const keyMap = back === undefined
      ? chrome.workingKeyMap
      : withSubscreenCorner(c, wayBackKeyMap(chrome.workingKeyMap, mode + back.to), colourOf(s));

    current = appendMode(current, mode + s, keyMap, pageListBytes, (now) => {
      const freshDevice = fourSlotTemplate(now, undefined);
      const read = activityScreenChrome(now).working;
      const working = line === undefined ? read : inSubscreenLook(now, wayBackFrame(now, read, line), colourOf(s));
      const template: FourSlotTemplate = {
        ...freshDevice, chrome: builtChrome(working), single: working.single, crossed: working.crossed,
      };
      const measuring = setOf(device.labelFont, now);
      return pageCells.map((onPage, p) => fourSlotPageProgram(now, template, measuring, {
        titleCodes: titleCodes[s] as number[],
        counter: count > 1 ? [digitCodes(p + 1), slashCodes, digitCodes(count)] : undefined,
        labels: onPage.map((_, k) => (drawn[p * perPage + k] as { lines: number[][] }).lines[0] as number[]),
        second: onPage.map((_, k) => (drawn[p * perPage + k] as { lines: number[][] }).lines[1]),
        fonts: onPage.map((_, k) => (drawn[p * perPage + k] as { font: number }).font),
      }));
    });

  });

  // 3. The four cases, each a built `caseProgram`. The key under Devices opens the idle device list, the
  // one shown when no activity is running, until `composeActivityDeviceList` gives the activity its own.
  const idleList = idleDeviceList(current);
  current = appendValueMapCase(current, maps.working, activity, caseProgram(ENTER_MODE, mode));
  for (const map of maps.devices) current = appendValueMapCase(current, map, activity, caseProgram(ENTER_MODE, idleList));
  // The keypad map record's case, where the configuration holds the record: an empty one of ours does not,
  // and the activity's start list selects its handler set itself.
  if (maps.select !== undefined) {
    current = appendValueMapCase(current, maps.select, activity,
                                 caseProgram(SELECT_BINDING_SET, SELECT_BINDING_SET_MASK | set));
  }

  return {
    bytes: restamped(current.blob), activity, mode, startupMode, map: maps.working, scans: [],
    startVariable: starts.startVariable, flagVariable: starts.flagVariable, set,
    maps: keyed, pages: pageCount, drawnName,
    ...(screens.length > 1 ? { subscreens: screens.slice(1).map((_, k) => mode + 1 + k) } : {}),
    ...(opening === undefined ? {} : { opening }),
  };
}

/** The default of `FOUR_SLOT_OPENING_SCREENS`, the working screen, which the start enters by its mode. */
const FOUR_SLOT_WORKING_WORD: (typeof FOUR_SLOT_OPENING_SCREENS)[number] = 'Commands';

/** The activity's own device list's word in `FOUR_SLOT_OPENING_SCREENS`. */
const FOUR_SLOT_DEVICES_WORD: (typeof FOUR_SLOT_OPENING_SCREENS)[number] = 'Devices';

/**
 * **The instruction that shows the screen an activity opens on, where it is not its working screen**, for
 * `FOUR_SLOT_START` to run where the start would enter the working screen, or undefined for the working screen,
 * "Commands", which the start enters by its mode:
 *
 * * "Devices", the activity's own device list: `0x72` on the record under the key under Devices keyed by the activity
 *   counter, the very instruction the working screen binds that key to, `devicesKeyOperand`. The start has written the
 *   counter by the time it runs, so the case it reaches is the running activity's, the device list
 *   `composeActivityDeviceList` gives it, and that list's own key under the screen leads back to the working screen.
 *
 * No compile of Logitech's for these remotes opens an activity anywhere but its working screen; this enters the device
 * list with the instruction those compiles enter it with from the working screen, deferred as the working screen is.
 * `0x3F` band `0xD0` takes a `0x72` as its argument once in Logitech's compiles read, `reference/config-format/
 * actions.md`. Refuses a word that is none of `FOUR_SLOT_OPENING_SCREENS`.
 */
export function fourSlotOpeningInstruction(c: Container, opensOn: string | undefined): Instruction | undefined {

  if (opensOn === undefined || opensOn === FOUR_SLOT_WORKING_WORD) return undefined;

  if (opensOn !== FOUR_SLOT_DEVICES_WORD) {
    // In the words the toolkit's check lists it in, the model named by the skin the configuration states, as Logitech
    // names it, which is the model table's name after "Harmony".
    const name = modelForSkin(takeApart(c).skin)?.name;
    const model = name === undefined ? 'Harmony 600, 650, 665 or 700' : `Harmony ${name}`;

    throw new ComposeError(`an activity of a ${model} opens on ${FOUR_SLOT_OPENING_SCREENS.join(', ')}, and not on ${opensOn}`);
  }

  return { operand: devicesKeyOperand(c), opcode: MAP_VALUE_OPCODE };

}

