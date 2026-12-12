/**
 * The commands a mode's pages show on the Harmony 600, 650 and 700, the four slot family's
 * `screenItems` and `drawsName`: an item per corner, `FOUR_SLOT_ITEMS`, its label read back with a space
 * between its two lines, and a name drawn there as a device mode page lays it out.
 */
import type { Container } from '../../container/gspm.ts';
import { ACTION_LIST_INDEX_OPCODE, modeRecords, taggedList } from '../../container/sections.ts';
import { ENTER_MODE } from '../../inventory/inventory.ts';

import { characterMap, screenStrings } from '../../screens/text.ts';
import { ComposeError } from '../../shared/core.ts';
import type { DeviceScreenItem } from '../../compose/activityroles.ts';
import { FOUR_SLOT_ITEMS, fourSlotCellAt } from './geometry.ts';
import { labelLayout, type LabelSize, ladderOf } from './devicemode.ts';
import { DEVICE_PAGE_BACK_Y, DEVICES_KEY_TAG, FOUR_SLOT_TITLE_XY } from './chrome.ts';
import { fourSlotWorkingScreens } from './activityscreen.ts';
import { pageBackgroundColour } from './backgrounds.ts';
import { rgb565 } from '../../screens/png.ts';

export function fourSlotScreenItems(c: Container, mode: number): DeviceScreenItem[] {
  return fourSlotCorners(c, mode, ACTION_LIST_INDEX_OPCODE).map((one) => ({ label: one.label, list: one.operand }));
}

/**
 * **The corners of a mode's pages that enter another mode straight**, each with its label and the mode it enters, page by
 * page: an entry opening a subscreen, as Logitech's favourites page is entered on the Harmony 650, and its "Commands"
 * going back, `reference/architectures/harmony-600-650-700/compiler.md`, "A page that opens another". A subscreen of
 * ours goes back from the key under the screen instead, `fourSlotWayBack`. Read as `fourSlotScreenItems` reads the
 * corners running a list.
 */
export function fourSlotOpenedScreens(c: Container, mode: number): { label: string; mode: number }[] {
  return fourSlotCorners(c, mode, ENTER_MODE).map((one) => ({ label: one.label, mode: one.operand }));
}

/**
 * **The title each page of a mode draws**, page by page, read back where a device page and an activity's working screen
 * draw it, `FOUR_SLOT_TITLE_XY`; undefined for a page that draws none there. A device's own pages carry its name, a
 * subscreen's its own name.
 */
export function fourSlotPageTitles(c: Container, mode: number): (string | undefined)[] {

  const record = (modeRecords(c) ?? [])[mode];
  if (record === undefined) throw new ComposeError(`mode ${mode} does not exist`);
  const drawn = screenStrings(c, characterMap(c));

  return record.pages.map((page) => drawn.find((one) => one.program === page.program
    && one.x === FOUR_SLOT_TITLE_XY[0] && one.y === FOUR_SLOT_TITLE_XY[1])?.text);

}

/**
 * **The word each page of a mode draws on its bottom line**, under the key below the screen, page by page, read back
 * where a device page draws "Back", `DEVICE_PAGE_BACK_Y`; undefined for a page that draws none there. A subscreen's
 * draws its way back, `<` and the name of the screen above.
 */
export function fourSlotBottomWords(c: Container, mode: number): (string | undefined)[] {

  const record = (modeRecords(c) ?? [])[mode];
  if (record === undefined) throw new ComposeError(`mode ${mode} does not exist`);
  const drawn = screenStrings(c, characterMap(c));

  return record.pages.map((page) => drawn.find((one) => one.program === page.program
    && one.y === DEVICE_PAGE_BACK_Y)?.text);

}

/**
 * **Where the key under the screen goes straight from a mode**, read off the mode's own key map: the mode its press,
 * tag `0x99`, enters with `0x7E`, and the word the mode's first page draws over it, `fourSlotBottomWords`. Undefined
 * where the key does anything else, as on a device's own page, where it goes to a device list through a record, and on
 * an activity's working screen. **A subscreen's way back**, "< Denon" back to the Denon's own screen, and Logitech's
 * Help screens' "Exit Help" back to the activity's working screen, which bind the key the same way,
 * `reference/architectures/harmony-600-650-700/compiler.md`, "An activity's Help".
 */
export function fourSlotWayBack(c: Container, mode: number): { label: string | undefined; mode: number } | undefined {

  const record = (modeRecords(c) ?? [])[mode];
  if (record === undefined) throw new ComposeError(`mode ${mode} does not exist`);
  const key = record.entries.find((one) => one.tag === DEVICES_KEY_TAG);

  if (key?.opcode !== ENTER_MODE) return undefined;

  return { label: fourSlotBottomWords(c, mode)[0], mode: key.operand };

}

/**
 * **The colour each page of a mode is drawn in**, written `#rrggbb`: the flat background of our look the page draws
 * first, a state's or a subscreen's own; undefined on a page that draws none, as Logitech's designed backgrounds are not
 * flat. Beside the build that draws a subscreen in a colour of its own, so a caller can hold a built configuration's
 * colours, or what a person saw on the remote, to what the file states.
 */
export function fourSlotScreenColours(c: Container, mode: number): (string | undefined)[] {

  const record = (modeRecords(c) ?? [])[mode];
  if (record === undefined) throw new ComposeError(`mode ${mode} does not exist`);

  return record.pages.map((page) => {

    const colour = pageBackgroundColour(c, page.program);

    return colour === undefined ? undefined : `#${rgb565(colour).map((one) => one.toString(16).padStart(2, '0')).join('')}`;

  });

}

/** The corners of a mode's pages bound to `opcode`, page by page, each with its label read back and its operand. */
function fourSlotCorners(c: Container, mode: number, opcode: number): { label: string; operand: number }[] {
  const record = (modeRecords(c) ?? [])[mode];
  if (record === undefined) throw new ComposeError(`mode ${mode} does not exist`);
  const drawn = screenStrings(c, characterMap(c));
  const out: { label: string; operand: number }[] = [];
  for (const page of record.pages) {
    const lines = drawn.filter((one) => one.program === page.program && one.y >= 20 && one.y <= 100);
    const entries = taggedList(c, page.list)?.entries ?? [];
    FOUR_SLOT_ITEMS.forEach((item, k) => {
      const entry = entries.find((one) => (one.tag & 0x3f) === item.scan && one.opcode === opcode);
      if (entry === undefined) return;
      const label = lines.filter((one) => fourSlotCellAt(one.x, one.y) === k)
        .sort((a, b) => a.y - b.y).map((one) => one.text.trim()).join(' ');
      out.push({ label, operand: entry.operand });
    });
  }
  return out;
}

/**
 * **The items of each activity's working screen, by the activity's value**, the four slot family's
 * `activityScreenItems`: the screen each activity shows while it runs, `fourSlotWorkingScreens`, read corner by corner
 * as a device's own pages are, `fourSlotScreenItems`, since an activity's working screen lays its items out in the
 * same four corners. Read alike on Logitech's compile of the test setup for the Harmony 650 and on our builds of it.
 * Refused as `fourSlotWorkingScreens` refuses.
 */
export function fourSlotActivityScreenItems(c: Container): Map<number, DeviceScreenItem[]> {

  const out = new Map<number, DeviceScreenItem[]>();

  for (const [activity, mode] of fourSlotWorkingScreens(c)) out.set(activity, fourSlotScreenItems(c, mode));

  return out;

}

/**
 * **The favourite channels each activity shows, by the activity's value**, the four slot family's
 * `activityFavourites`: the page a corner of the working screen enters straight, with that corner's label, and the
 * page's corners running a list, read as a device's own pages are, `fourSlotScreenItems`. Taken only where a corner of
 * the page enters the working screen again, "Commands" on Logitech's compiles,
 * `reference/architectures/harmony-600-650-700/compiler.md`, "A page that opens another": a subscreen of ours goes back
 * from the key under the screen instead, `fourSlotWayBack`, so it is not read as favourites. Read on Logitech's compile
 * of a Harmony 650 holding favourites, `h650_favourites_config`; the Harmony 600 and 700 compiles hold none.
 */
export function fourSlotActivityFavourites(c: Container): Map<number, { label: string; items: DeviceScreenItem[] }> {

  const out = new Map<number, { label: string; items: DeviceScreenItem[] }>();

  for (const [activity, mode] of fourSlotWorkingScreens(c)) {

    const opener = fourSlotOpenedScreens(c, mode).find((one) => one.mode !== mode
      && fourSlotOpenedScreens(c, one.mode).some((back) => back.mode === mode));
    if (opener === undefined) continue;

    out.set(activity, { label: opener.label, items: fourSlotScreenItems(c, opener.mode) });

  }

  return out;

}

/**
 * Whether a corner draws `name`: its label read back is the name as written, or the name as a device mode page lays it
 * out, `fourSlotLabelText`. Read as written alone, a command a page breaks or cuts would be one its device's screen
 * shows and an activity's screen could never show.
 */
export function fourSlotDrawsName(c: Container, item: DeviceScreenItem, name: string): boolean {
  return item.label === name || fourSlotLabelText(c, name) === item.label;
}

/**
 * **The label a device mode page draws for `name`**, read back as `fourSlotScreenItems` reads it: `labelLayout` in the
 * configuration's own letters, `ladderOf`, its two lines with a space between them. A page breaks a name with no space
 * at its first word boundary and cuts one too long with `..`, so `PowerToggle` reads back as `Power Toggle`, and two
 * long names can read back the same. Undefined where the configuration holds no letters to lay it out in, or the
 * layout takes no such name.
 */
export function fourSlotLabelText(c: Container, name: string): string | undefined {
  const map = characterMap(c);
  if (map === undefined) return undefined;

  let ladder = LADDERS.get(c);
  if (ladder === undefined) {
    ladder = ladderOf(c, map);
    LADDERS.set(c, ladder);
  }

  return labelLayout(name, ladder)?.lines.join(' ');

}

/** Each configuration's ladder, read once: a screen is searched item by item for one name. */
const LADDERS = new WeakMap<Container, readonly LabelSize[]>();
