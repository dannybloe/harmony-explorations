/**
 * The commands a mode's pages show on the Harmony One, the One family's `screenItems` and `drawsName`.
 *
 * An item is a pad: one of the six places, `DEVICE_PAGE_SLOTS`, bound by the page's list on its scan,
 * `DEVICE_PAGE_SCANS`, with the lines drawn inside its box. **A label cannot be read back into the name it
 * was drawn from**, since a name breaks at a capital after a lower case letter with nothing drawn between
 * the parts, and a word too wide is cut with `..`, section 394. So a name is matched the other way round:
 * laid out by the same rule, `oneLabelLines`, in the configuration's pad font, and compared line for line.
 */
import type { Container } from '../../container/gspm.ts';
import { fontSets } from '../../screens/font.ts';
import { ACTION_LIST_INDEX_OPCODE, type ModePage, modeRecords, taggedList } from '../../container/sections.ts';
import { characterMap, screenStrings } from '../../screens/text.ts';
import { ComposeError } from '../../shared/core.ts';
import type { DeviceScreenItem } from '../../compose/activityroles.ts';
import { DEVICE_PAGE_SCANS, DEVICE_PAGE_SLOTS } from './menus.ts';
import { padFontOf, ONE_PAD_HEIGHT, ONE_PAD_WIDTH, oneLabelLines } from './labels.ts';
import { activityScreens } from '../../inventory/inventory.ts';
import { touchPageOf } from '../../inventory/touch.ts';
import { PAD_HITS } from './activityscreen.ts';
import { renderBackdrop } from '../../screens/render.ts';
import { padLook } from './padlooks.ts';

/**
 * **The items of a device's pages**, each pad found by its area on the page's hit page, as an activity's working
 * screen's are, `PAD_HITS`. A hit page numbers its areas in its own order, pads first and the two keys below the screen
 * after them, so a page of fewer than six pads gives those keys the codes the later pads have on a full page: on a page
 * of two, codes 50 and 51, on Logitech's compiles and our builds alike. Read by the full page's codes,
 * `DEVICE_PAGE_SCANS`, the key below the screen a page's list binds read as a pad with no label. A page whose hit page
 * is not read is read by those codes still.
 */
export function oneScreenItems(c: Container, mode: number): DeviceScreenItem[] {
  return padItems(c, mode, (page) => {
    const areas = touchPageOf(c, page)?.areas;
    if (areas === undefined) return DEVICE_PAGE_SCANS;
    return PAD_HITS.map((hit) => areas.find((one) => one.x === hit.x && one.y === hit.y)?.code);
  });
}

/**
 * **The items of each activity's working screen, by the activity's value**, the One family's `activityScreenItems`:
 * the screen each activity shows while it runs, `activityScreens`, read pad by pad as a device's own pages are. The
 * pads sit in the same six places, `DEVICE_PAGE_SLOTS`, and report other key codes: a working screen's hit page holds
 * the Devices key first, and the Favorites key before it on an activity with favourites, so a pad is found by its
 * area, `PAD_HITS`, and its code read off the page. An activity whose working screen the walk does not find is left
 * out. Held by the takeover's tests on our builds of the test setup for the Harmony One; tried once on a compile of
 * Logitech's for a Harmony One, where it read five activities' pads with their labels and two sequences, which no test
 * holds, since no document of that setup is kept beside it.
 */
export function oneActivityScreenItems(c: Container): Map<number, DeviceScreenItem[]> {

  const out = new Map<number, DeviceScreenItem[]>();

  for (const [activity, mode] of activityScreens(c)?.screens ?? []) {
    out.set(activity, padItems(c, mode, (page) => {
      const areas = touchPageOf(c, page)?.areas ?? [];
      return PAD_HITS.map((hit) => areas.find((one) => one.x === hit.x && one.y === hit.y)?.code);
    }));
  }

  return out;

}

/**
 * The items of every page of a mode, pad by pad in the order the pads fill `DEVICE_PAGE_SLOTS`, each the entry its
 * page binds on the pad's code, `scansOf` giving the codes of one page in that order, undefined for a pad it has not.
 * Each with what its picture shows behind or instead of its word, `padLook`, decision 53.
 */
function padItems(
  c: Container,
  mode: number,
  scansOf: (page: ModePage) => readonly (number | undefined)[],
): DeviceScreenItem[] {
  const record = (modeRecords(c) ?? [])[mode];
  if (record === undefined) throw new ComposeError(`mode ${mode} does not exist`);
  const drawn = screenStrings(c, characterMap(c));
  const out: DeviceScreenItem[] = [];
  for (const page of record.pages) {
    const entries = taggedList(c, page.list)?.entries ?? [];
    const backdrop = renderBackdrop(c, page.program);
    scansOf(page).forEach((scan, k) => {
      if (scan === undefined) return;
      const entry = entries.find((one) => (one.tag & 0x3f) === scan && one.opcode === ACTION_LIST_INDEX_OPCODE);
      if (entry === undefined) return;
      const [x, y] = DEVICE_PAGE_SLOTS[k] as readonly [number, number];
      const lines = drawn.filter((one) => one.program === page.program
        && one.x >= x && one.x < x + ONE_PAD_WIDTH && one.y >= y && one.y < y + ONE_PAD_HEIGHT)
        .sort((a, b) => a.y - b.y).map((one) => one.text);
      const look = backdrop === undefined ? undefined : padLook(backdrop, x, y);
      out.push({
        label: lines.join(' '),
        list: entry.operand,
        lines,
        ...(look === undefined ? {} : { circle: look.circle }),
        ...(look?.icon === undefined ? {} : { icon: look.icon }),
      });
    });
  }
  return out;
}

/** Whether `name` laid out on a pad by the compiler's rule gives the item's lines; false where it cannot be spelt. */
export function oneDrawsName(c: Container, item: DeviceScreenItem, name: string): boolean {
  const map = characterMap(c);
  const font = padFontOf(c);
  const set = font === undefined ? undefined : (fontSets(c) ?? [])[font];
  if (map === undefined || font === undefined || set === undefined || item.lines === undefined) return false;
  let lines: string[];
  try {
    lines = oneLabelLines(c, map, set, font, name, { x: 0, y: 0 }).map((one) => one.text);
  } catch (error) {
    if (error instanceof ComposeError) return false;
    throw error;
  }
  return lines.length === item.lines.length && lines.every((one, k) => one === item.lines![k]);
}
