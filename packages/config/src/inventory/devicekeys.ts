/**
 * Where a configuration allocates one infrared group per device key and press, per architecture: the device keys, the
 * key map table their bindings sit in, and which key map a group's key selects.
 *
 * **A reader's table**, the one exception to testing no architecture outside a family, the way `CORNER_LAYOUTS` in
 * `cornerlayout.ts` is: reading which map a device key selects is per architecture by nature, so the architecture is
 * looked up here, once, and never tested inline. Only arch 16 (Harmony 300 and 350) has an entry. On a remote with no
 * screen a device key **is** device mode: pressing it selects the device's key map, `reference/how-a-harmony-works.md`.
 * So each group stands for a key and a press, the key's place for a short press and the number of keys plus it for a
 * long one, and Logitech's compiler allocates every group whether a device is on its key or not,
 * `reference/architectures/harmony-300-350/memory.md` "Which infrared group a device takes". A group no device of its
 * own is on is an empty slot, and `devices` in `devices.ts` leaves it out, `emptyDeviceSlots`.
 *
 * The Harmony 300 and 350 family's builders take the same entry, `DEVICE_KEYS` and `mapOfGroup` in
 * `families/harmony-300-350/`, so that the device keys have one home rather than a reader's copy and a builder's,
 * which is also why the entry holds the output pin a key's press switches, which only a builder needs.
 *
 * Why it sits below the family rather than in it: `devices` is read by every family's composers, so a reader that
 * asked the registry for the family's answer would import the families from below them, a cycle that leaves a family's
 * constants unset when the inventory first loads.
 */
import type { Container, PerArchitecture } from '../container/gspm.ts';
import { ACTION_LIST_INDEX_OPCODE, taggedList } from '../container/sections.ts';
import { irGroups } from '../infrared/ir.ts';
import { SELECT_BINDING_SET, SELECT_BINDING_SET_MASK } from './instructions.ts';

/** One device key: where it sits on the keypad, the scan code it raises, and the output pin its press switches. */
export interface DeviceKey {
  readonly place: string;
  readonly scan: number;
  readonly pin: number;
}

/** One architecture's device keys, whose groups are slots. */
export interface DeviceKeySlots {
  /**
   * The device keys by place, top left, top right, bottom left and bottom right. A device on a key's short press takes
   * the infrared group of the key's place, and a long press device the number of keys plus it.
   */
  readonly keys: readonly DeviceKey[];
  /** The raw slot of the key map table, whose entry 0 is the key table that binds the device keys. */
  readonly keyMapSlot: number;
}

/**
 * The device keys, by architecture.
 *
 * Arch 16 (Harmony 300 and 350): the four device keys and their pins are the same on both models,
 * `reference/architectures/harmony-300-350/memory.md` "A device key and its long press", and the key maps are raw slot
 * 6, `tests/harmony_300_350/test_harmony_350_slots.py`.
 */
export const DEVICE_KEY_SLOTS: PerArchitecture<DeviceKeySlots> = {
  16: {
    keys: [
      { place: 'top left', scan: 5, pin: 0 },
      { place: 'top right', scan: 1, pin: 2 },
      { place: 'bottom left', scan: 7, pin: 1 },
      { place: 'bottom right', scan: 4, pin: 3 },
    ],
    keyMapSlot: 6,
  },
};

/** The key event types in a key map's tag, `reference/config-format/modes-and-keys.md`. */
const RELEASE = 0x40;
const PRESS = 0x80;
const HELD = 0xc0;

/**
 * The key map `group`'s device key selects, as a raw slot 6 index, or undefined where the key's binding selects none,
 * where the architecture's groups are not slots, or where the group is no key's.
 *
 * A short press device is selected on its key's release on a Harmony 350 and on the press on a Harmony 300, whose device
 * keys select on the press, so both are tried, the release first; a long press device on the held event the firmware
 * raises in place of the release once the key has been held, `reference/architectures/harmony-300-350/memory.md` "A
 * device key and its long press". The map is the operand of the bound list's select of a whole binding set. Read off the
 * key table itself, so it answers for Logitech's compiles and ours alike, and it asks for no resource.
 */
export function mapSelectedByDeviceKey(c: Container, group: number): number | undefined {

  const slots = DEVICE_KEY_SLOTS[c.architecture ?? -1];
  if (slots === undefined) return undefined;

  const count = slots.keys.length;
  if (!Number.isInteger(group) || group < 0 || group >= 2 * count) return undefined;

  const key = slots.keys[group % count] as DeviceKey;
  const events = group < count ? [RELEASE, PRESS] : [HELD];
  const table = c.pointerArray(slots.keyMapSlot)?.[0];
  const entries = table === undefined ? undefined : taggedList(c, table)?.entries;
  const lists = c.actionLists();
  if (entries === undefined || lists === undefined) return undefined;

  for (const event of events) {
    const binding = entries.find((one) => one.tag === (event | key.scan));
    if (binding?.opcode !== ACTION_LIST_INDEX_OPCODE) continue;
    const select = lists[binding.operand]?.find((one) => one.opcode === SELECT_BINDING_SET
      && (one.operand & SELECT_BINDING_SET_MASK) === SELECT_BINDING_SET_MASK);
    if (select !== undefined) return select.operand & 0xff;
  }

  return undefined;

}

/**
 * The groups of a configuration that are empty slots and no device: on an architecture whose groups are slots, a group
 * with no infrared code whose device key selects no map, or selects only a map a group with codes is selected for. No
 * device is on that key and press of its own, so no person would know it as one. Empty on every other architecture.
 *
 * **Three cases, each measured**, over the nine configurations of the Harmony 300 and 350 the lab holds, in
 * `packages/config/test/inventory/devicekeys.test.ts`:
 *
 * * **No code and no map**: the key holds nothing. 17 of the 20 codeless groups.
 * * **No code and a map of its own**: a device with no code, selected by its key all the same, so it is kept. 2 groups,
 *   which is why no code alone does not mark an empty slot.
 * * **No code and another device's map**: the key's press selects a device already on another key, which keeps its
 *   own group, so a device on two keys has one group, `reference/architectures/harmony-300-350/memory.md` "Which
 *   infrared group a device takes". 1 group, the bottom left key's long press selecting the device on the top right
 *   key's short press.
 *
 * A codeless group is a real device on the other architectures, whose groups are not slots, so they never ask.
 */
export function emptyDeviceSlots(c: Container): ReadonlySet<number> {

  const empty = new Set<number>();
  const slots = DEVICE_KEY_SLOTS[c.architecture ?? -1];
  if (slots === undefined) return empty;

  // Only the groups of the keys' presses are slots; none beyond them is read on arch 16, whose configurations allocate
  // a group per press and no more.
  const groups = irGroups(c) ?? [];
  const presses = Math.min(groups.length, 2 * slots.keys.length);
  const codesOf = (group: number): number => groups[group]?.addresses.length ?? 0;
  const mapOf = Array.from({ length: presses }, (_, group) => mapSelectedByDeviceKey(c, group));

  // The maps a device with codes is selected for: a codeless group selecting one of these is that device again.
  const devicesMaps = new Set(mapOf.flatMap((map, group) => (map === undefined || codesOf(group) === 0 ? [] : [map])));

  mapOf.forEach((map, group) => {
    if (codesOf(group) > 0) return;
    if (map === undefined || devicesMaps.has(map)) empty.add(group);
  });

  return empty;

}
