/**
 * The commands a mode's pages show on the Harmony 600, 650 and 700, the four slot family's
 * `screenItems` and `drawsName`: an item per corner, `FOUR_SLOT_ITEMS`, its label read back with a space
 * between its two lines, and a name drawn there as a device mode page lays it out.
 */
import type { Container } from '../../container/gspm.ts';
import { ACTION_LIST_INDEX_OPCODE, modeRecords, taggedList } from '../../container/sections.ts';

import { characterMap, screenStrings } from '../../screens/text.ts';
import { ComposeError } from '../../shared/core.ts';
import type { DeviceScreenItem } from '../../compose/activityroles.ts';
import { FOUR_SLOT_ITEMS, fourSlotCellAt } from './geometry.ts';
import { labelLayout, type LabelSize, ladderOf } from './devicemode.ts';

export function fourSlotScreenItems(c: Container, mode: number): DeviceScreenItem[] {
  const record = (modeRecords(c) ?? [])[mode];
  if (record === undefined) throw new ComposeError(`mode ${mode} does not exist`);
  const drawn = screenStrings(c, characterMap(c));
  const out: DeviceScreenItem[] = [];
  for (const page of record.pages) {
    const lines = drawn.filter((one) => one.program === page.program && one.y >= 20 && one.y <= 100);
    const entries = taggedList(c, page.list)?.entries ?? [];
    FOUR_SLOT_ITEMS.forEach((item, k) => {
      const entry = entries.find((one) => (one.tag & 0x3f) === item.scan && one.opcode === ACTION_LIST_INDEX_OPCODE);
      if (entry === undefined) return;
      const label = lines.filter((one) => fourSlotCellAt(one.x, one.y) === k)
        .sort((a, b) => a.y - b.y).map((one) => one.text.trim()).join(' ');
      out.push({ label, list: entry.operand });
    });
  }
  return out;
}

/**
 * Whether a corner draws `name`: its label read back is the name as written, or the name as a device mode page lays it
 * out, `labelLayout` in the configuration's own letters, `ladderOf`, its two lines read back with a space between them.
 * A page breaks a name with no space at its first word boundary and cuts one too long with `..`, so `PowerToggle` reads
 * back as `Power Toggle`. Read as written alone, a command a page breaks or cuts would be one its device's screen shows
 * and an activity's screen could never show.
 */
export function fourSlotDrawsName(c: Container, item: DeviceScreenItem, name: string): boolean {
  if (item.label === name) return true;

  const map = characterMap(c);
  if (map === undefined) return false;

  let ladder = LADDERS.get(c);
  if (ladder === undefined) {
    ladder = ladderOf(c, map);
    LADDERS.set(c, ladder);
  }

  return labelLayout(name, ladder)?.lines.join(' ') === item.label;

}

/** Each configuration's ladder, read once: a screen is searched item by item for one name. */
const LADDERS = new WeakMap<Container, readonly LabelSize[]>();
