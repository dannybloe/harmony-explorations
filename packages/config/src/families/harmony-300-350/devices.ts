/**
 * A catalogue device composed onto a Harmony 300 or 350 configuration: its infrared
 * group at the place of the key it goes on, in a table allocated at the model's maximum; its send lists, its
 * power variable and its name, through the shared device composer; its own key map, the device mode a person
 * meets after pressing its key; the key's bindings that select that map and light the key; and its names in
 * the metadata archive.
 *
 * **On a remote with no screen a device key is device mode.** Pressing the key and letting go selects the
 * device's key map, and from then on every key sends what that map binds, `reference/how-a-harmony-works.md`.
 * So a composed device needs, besides what every family's device has, the map and the key: without the key its
 * map is never selected and nothing it holds can be sent.
 *
 * **What it is measured against**, `packages/config/test/families/harmony-300-350/noscreen.test.ts`: the Panasonic plasma of the test
 * setup composed from the catalogue onto Logitech's compile of three devices for the bench Harmony 350, which
 * has a free key, and every part held against the same catalogue device in Logitech's compile of the whole test
 * setup, part by part, since Logitech's compiler numbers lists and maps in an order no compile shows a rule for
 * and reorders them between two compiles of one account.
 *
 * **A long press device** is the same device on the key's held event: its group is
 * `LONG_PRESS_GROUP_BASE` plus the key's place, its map, power and names are built as a short press device's are,
 * and the key gains a binding of its held event, `0xC0` and the scan code, to a list that cancels the timers and
 * selects the device's map, beside the release that selects the short press device. The key's press list, which
 * switches its pin and starts two timers per device on the key, gains a second such block with two new timers,
 * so it reads as Logitech's press list for a key with two devices: one list, the block twice, the second block's
 * cancel stopping the first block's timers. Held against the four long press devices of Logitech's compile of the
 * test setup, `packages/config/test/families/harmony-300-350/noscreen.test.ts`.
 *
 * **Logitech's routing is copied**, the rules and their counts in `keys.ts`: Input
 * borrows the TV mode device's binding, volume and mute the device `volumeFrom` names, a television's fifth
 * favourite key holds its Home or Internet, Teletext is stored with a send list and bound to no key, and the ten
 * digits' one block copies are stored for the device types Logitech stores them for, and the power variable gets
 * the two silent writes nothing calls, `POWER_RESETS`. A device on the top left
 * key's short press is the TV mode device: the start up's select names its map and every other map gains
 * its Input. Held in `noscreen.test.ts` and `noscreenrouting.test.ts`.
 *
 * **What it refuses**, each one something no compile here shows or nothing here builds yet: a short
 * press on a key that already holds a device, a long press on a key with no short press device or with a long
 * press device already, a device whose catalogue states no power steps, a television on a model with no fifth
 * favourite key measured, and a configuration whose key maps, start up instructions or timers name a state variable at
 * or above `narrow`, which the shared composer renumbers in action lists and the name tree only. A device whose type
 * no compile shows, `DIGIT_COPIES_BY_TYPE`, a DVD recorder among them, is not built yet, `NotBuiltError` naming the
 * requirement to add a device from the catalogue, since what is missing is a measurement and not a limit of the remote.
 *
 * **What it does not do**: a receiver composed onto a configuration does not take over the volume of the devices
 * already there, which Logitech's service would give it, and the test setup's LG television's second stored but
 * unbound record, its Back, is not reproduced, since no rule read says why it is there.
 */
import type { DeviceTiming } from '../../catalogue/driving.ts';
import type { ComposeLearned } from '../../shared/infrared.ts';
import type { CatalogueSource } from '../../catalogue/catalogue.ts';
import { stateVariableSite } from '../../container/actions.ts';
import { u8, u16 } from '../../support/bytes.ts';
import { catalogueDevicePlan, type CommandSending } from '../../compose/composecatalogue.ts';
import { Writer } from '../../container/emit.ts';
import { type Container, type Instruction, parse } from '../../container/gspm.ts';
import { irGroups } from '../../infrared/ir.ts';
import {
  compilerHash, devices, SELECT_BINDING_SET, SELECT_BINDING_SET_MASK,
} from '../../inventory/inventory.ts';
import { withMetadataDevice } from '../../container/metadata.ts';
import { excise, relocate } from '../../edit/relocate.ts';
import {
  ACTION_LIST_INDEX_OPCODE, stateTable, taggedList, taggedListBytes, taggedListExtent,
} from '../../container/sections.ts';
import { appendActionLists, ComposeError, nameOfLabel, restamped } from '../../shared/core.ts';
import { composeDeviceFor, type ComposeDevice, type ComposedDevice } from '../../shared/devices.ts';
import { appendTableEntries } from '../../shared/infrared.ts';
import { deviceModeLayout } from '../../compose/devicemode.ts';
import { channelFinish, deviceCopyLists, deviceDigitLists } from './digits.ts';
import {
  DEVICE_KEYS, DIGIT_COPIES_BY_TYPE, FAVOURITE_FIVE, INPUT_KEY, KEY_MAP_SLOT, KEY_TIMERS, LONG_PRESS_GROUP_BASE, NO_SCREEN_HARD_KEYS, POWER_RESETS,
  POWER_SCAN, SKIN_HARD_KEYS, START_UP_SELECT_ENTRY, START_UP_SLOT, STORED_UNBOUND, TELEVISION_STORED_UNBOUND, TELEVISION_TYPE,
  TIMER_SLOT, VOLUME_SCANS,
} from './keys.ts';
import {
  bodyOf, flipList, gateList, keyTimerRecords, pressList, resetList, selectList, TIMER_RECORD_LENGTH,
} from './lists.ts';
import { NO_SCREEN_SENDS } from './sends.ts';
import { CODE_FROM_A_CONFIGURATION } from '../../recipe/recipe.ts';
import { notBuilt } from '../../support/contract.ts';

/**
 * A key event's type, in the top two bits of a key map's tag, `reference/config-format/modes-and-keys.md`: the
 * press, the release, and the held event the firmware raises in place of the release once a key has been held for
 * the hold time, `reference/architectures/harmony-300-350/memory.md` "A device key and its long press".
 */
export const RELEASE = 0x40;
export const PRESS = 0x80;
export const HELD = 0xc0;
/** The scan code in the low six bits of a key map's tag. */
export const SCAN_MASK = 0x3f;

/** One entry of a key map, the tag and the one instruction it runs, in the narrow form these maps take. */
export interface KeyEntry {
  readonly tag: number;
  readonly operand: number;
  readonly opcode: number;
}

/** What to compose: a catalogue device, its name, and the key it goes on. */
export interface NoScreenDeviceRequest {
  /** The catalogue folder and file, `devices/<manufacturer>/<model>.json` in the archive. */
  readonly manufacturer: string;
  readonly model: string;
  /**
   * The setup's name for the device, which the metadata archive states as it is and the name tree with each space
   * an underscore, `nameOfLabel`, as Logitech's compile names its `LG TV` `LG_TV_Power_2`.
   */
  readonly name: string;
  /** The device key's place, `DEVICE_KEYS`: 0 top left to 3 bottom right. */
  readonly place: number;
  /**
   * Which press of the key: the short one, selected when the key is let go, or the long one, selected when it is
   * held; short when not given. A long press goes on a key that holds a short press
   * device already.
   */
  readonly press?: 'short' | 'long';
  /**
   * The device whose volume and mute the device's map sends, by its setup name: `volumeSource` in `keys.ts` gives
   * Logitech's choice from the account's devices and their types. Its own when not given. Another device's means
   * the composed map binds the three keys to the lists that device's own map binds them to, and the device's own
   * volume and mute are not stored, as Logitech's compile stores none for a device whose volume it routes.
   */
  readonly volumeFrom?: string;
  /**
   * True where the setup holds this device and no other. Logitech's compile stores a television's `Back` uncalled
   * where its map leaves it unbound, `TELEVISION_STORED_UNBOUND`, but not in the one compile where the television is
   * the setup's only device, so the composer has to be told; it cannot see the devices composed after it. False when
   * not given, the case of every setup but that one.
   */
  readonly alone?: boolean;
  /**
   * How the device's commands are sent where a person tuned them, by command name, `CatalogueDeviceRequest.sending`:
   * this family builds the count alone, `NO_SCREEN_SENDING`, handed to every plan of the device's records so a copy
   * made of a command carries the count its own record does. R89.
   */
  readonly sending?: Readonly<Record<string, CommandSending>>;
  /** The device's codes held as pulses, by command name, `CatalogueDeviceRequest.learned`, handed to every plan of its records. */
  readonly learned?: Readonly<Record<string, ComposeLearned>>;
  /**
   * The device's delays and repeat count a person states, over the catalogue's, `StatedDriving.timing`, handed to every
   * plan of the device's records.
   *
   * @privateRemarks
   * R16; R17.
   */
  readonly timing?: Partial<DeviceTiming>;
  /**
   * **Commands stored with a send list though no key of the device's map binds them**, by name: those a key a setup
   * chooses otherwise sends, in this device's own map or another device's, which the setup binds once every device is
   * composed, `composeNoScreenSetup`. The build stores only what a key sends, so a command a chosen key names is stored
   * here or not at all. Each must be a command of the device.
   */
  readonly alsoStore?: readonly string[];
}

export interface ComposedNoScreenDevice {
  readonly bytes: Uint8Array;
  /** The infrared group: the key's place for a short press, `LONG_PRESS_GROUP_BASE` plus it for a long one. */
  readonly group: number;
  /** The device's key map, its index in raw slot 6. */
  readonly map: number;
  /** The catalogue commands composed, one record each in this order, then the power steps' records. */
  readonly commands: readonly string[];
  /** The send list of each command composed, by its name: what a key that sends the command is bound to. */
  readonly sendLists: ReadonlyMap<string, number>;
  /** Which of the device's own commands each key of its map sends, by scan code; the power key is in `power`. */
  readonly keys: ReadonlyMap<number, string>;
  /** How its power key works: the toggle's step sent, or the power variable switched. */
  readonly power: 'toggle' | 'variable';
  /** The bindings its map borrows from another device's map, by scan code: Input and the volume keys. */
  readonly borrowed: ReadonlyMap<number, number>;
  /** The commands stored with a send list and bound to no key, `STORED_UNBOUND` and `TELEVISION_STORED_UNBOUND`. */
  readonly unbound: readonly string[];
  /** The one block digit copies and their send lists made, `DIGIT_COPIES_BY_TYPE`. */
  readonly digitCopies: number;
  /** The command whose one block copy is stored beside the digits', the channel tuning's finish, `channelFinish`. */
  readonly finishCopy: string | undefined;
  readonly device: ComposedDevice;
}

/** A blob offset's instructions, `u8 count` then three bytes each, as raw slot 5 and an action list hold them. */
export function instructionsAt(blob: Uint8Array, at: number): Instruction[] {
  return Array.from({ length: u8(blob, at) }, (_, k) => ({ operand: u16(blob, at + 1 + 3 * k), opcode: u8(blob, at + 3 + 3 * k) }));
}

/** The end of whichever of a set of blob ranges ends highest: where a run of one kind of thing stops. */
export const highestEnd = (ranges: readonly { readonly start: number; readonly length: number }[]): number =>
  Math.max(...ranges.map((one) => one.start + one.length));

/**
 * Where this family puts a new infrared record's blocks and header: where the group arrays begin, as `fillIrGroup`
 * puts a group's, since the family's own sections sit right above the group table. The favourite channels' digit
 * copies and the activity's input copies go there, `appendCopyRecord`.
 */
export const arraysStart = (c: Container): number => Math.min(...(irGroups(c) ?? []).map((one) => one.start));

/** Every action list body's extent, through the action table. */
export function listExtents(c: Container): { start: number; length: number }[] {
  return (c.pointerArray(7) ?? []).map((address) => {
    const start = c.blobOffsetOf(address);
    if (start === undefined) throw new ComposeError('an action list is outside the container');
    return { start, length: 1 + 3 * u8(c.blob, start) };
  });
}

/** Every key map's extent and entries, raw slot 6, entry 0 the key table. */
export function keyMaps(c: Container): { start: number; length: number; entries: KeyEntry[] }[] {
  const table = c.pointerArray(KEY_MAP_SLOT);
  if (table === undefined || table.length === 0) throw new ComposeError('raw slot 6 does not read as the key map table');
  return table.map((address) => {
    const list = taggedList(c, address);
    if (list === undefined) throw new ComposeError(`the key map at ${address.toString(16)} does not read`);
    return { start: list.start, length: list.length, entries: list.entries };
  });
}

/** The timer records' extents, raw slot 8, seven bytes each, `TIMER_RECORD_LENGTH`. */
function timerExtents(c: Container): { start: number; length: number }[] {
  return (c.pointerArrayAt(TIMER_SLOT, true)?.values ?? []).map((address) => {
    const start = c.blobOffsetOf(address);
    if (start === undefined) throw new ComposeError('a timer record is outside the container');
    return { start, length: TIMER_RECORD_LENGTH };
  });
}

/**
 * Refuses a configuration where an instruction outside the action lists names a state variable at or above
 * `narrow`: the key maps, the start up instructions and the timers. The shared composer puts the power variable in
 * at `narrow` and renumbers what is above it in the action lists and the name tree, `renumberStateVariables`, and
 * those three are this family's own and not walked there. On Logitech's compiles of the Harmony 350 every one of
 * them is a call, a select, a pin or a timer, none of which names a variable, so this has refused nothing yet.
 */
export function assertNoVariablesOutsideLists(c: Container): void {
  const narrow = stateTable(c)?.narrow;
  if (narrow === undefined) throw new ComposeError('raw slot 9 does not read as the state table');
  const outside: Instruction[] = keyMaps(c).flatMap((map) => map.entries);
  const startUp = c.sections[START_UP_SLOT];
  const startUpAt = startUp === undefined || startUp.address === 0 ? undefined : c.blobOffsetOf(startUp.address);
  if (startUpAt !== undefined) outside.push(...instructionsAt(c.blob, startUpAt));
  for (const timer of timerExtents(c)) outside.push({ operand: u16(c.blob, timer.start + 4), opcode: u8(c.blob, timer.start + 6) });
  for (const one of outside) {
    const site = stateVariableSite(one);
    if (site !== undefined && site.index >= narrow) {
      throw new ComposeError(`an instruction outside the action lists names state variable ${site.index}, which composing a device would renumber`);
    }
  }
}

/** Java 6's `HashMap` starting table and load factor, which `tagSlotOrder` sizes a stored list by too. */
const HASH_TABLE_START = 16;
const HASH_LOAD_FACTOR = 0.75;

/**
 * A tagged list with `added` put in, in the order the compiler would store it: a Java 6 `HashMap` whose state is
 * `existing` as stored, into which `added` is inserted in its own order.
 *
 * **Why a simulation and not a sort.** A key map is written by walking the compiler's hash map, so tags come out
 * by slot, `hash & (size - 1)`, which is `tagSlotOrder`; two tags in one slot come out in the order the map holds
 * them, which is the order they went in, reversed. Java 6 puts a new entry at the head of its slot and, when an
 * insertion finds the map at three quarters full, doubles the table and moves each slot's entries over one by one
 * to the head of their new slot, which reverses them again. Any one pair's order fits some insertion order, so
 * what speaks for the rule is two measurements that a fixed insertion order would not give alone: `0x2E` and
 * `0x85` are stored with `0x85` first in the three key tables of 16 slots `noscreen.test.ts` reads and with `0x2E`
 * first in its three of 32, which is the reversal, another owner's compile of 32 agreeing; and the favourites
 * below. `0x85` and `0xC1` are stored both ways round in two compiles of 32, which is two insertion orders and
 * why no fixed tie table would do. So the stored order is the map's state, and inserting into it gives what the
 * compiler would have stored had it put our tags in last. `noscreen.test.ts` holds it on
 * Logitech's compile with favourites, whose favourites device's map is the compile without them plus five tags,
 * which is what this predicts with the five put in at the heads of their slots, and not at the tails.
 *
 * **Where it chooses.** The tags of a list built here from nothing go in in the order given, which is the family's
 * key table order and then the power key: that order is ours, and it gives the one pair sharing a slot in the
 * test setup's device maps, Left and Right, `0x8E` and `0x9F`, the order Logitech stores. A table doubled by our
 * insertions follows Java 6's rule, which no composition here has been held against yet, though one crosses it:
 * the long press composer takes the key table from 11 entries to 17, past the twelve at which 16 slots double,
 * and `noscreen.test.ts` scores the long press devices' maps against Logitech's and not that table's order.
 *
 * **None of it changes what the remote does**: the firmware stops at the first entry whose tag matches, read on
 * the other families' images, `reference/config-format/modes-and-keys.md` "For a writer", and a list holds each
 * tag once. It is reproduced so that a composed list stores as Logitech's would. A stored list whose tags are not
 * in slot order is not a hash map's and is refused, as is a tag given twice.
 */
export function inCompilerOrder(existing: readonly KeyEntry[], added: readonly KeyEntry[]): KeyEntry[] {
  const tags = [...existing, ...added].map((one) => one.tag);
  if (new Set(tags).size !== tags.length) throw new ComposeError('a tagged list cannot hold a tag twice');
  const slot = (tag: number, of: number): number => compilerHash(tag) & (of - 1);
  const stored = (of: number): KeyEntry[][] => {
    const into: KeyEntry[][] = Array.from({ length: of }, () => []);
    for (const one of existing) into[slot(one.tag, of)]!.push(one);
    return into;
  };
  // The table's size: the smallest the entries fit at three quarters full, or a larger one where the stored order
  // is that size's slot order and not the smaller's. A Java `HashMap` never shrinks, so a list that held more tags
  // and lost some keeps the size it grew to: the key table of Logitech's compile of the test setup is stored in 32
  // slots, and with its five devices taken out by `withoutNoScreenDevice` holds eleven tags still in that order,
  // `noscreensetup.test.ts`. A list in slot order at the smallest size is read at that
  // size, as before, so every list this read before reads the same.
  let size = HASH_TABLE_START;
  while (existing.length > size * HASH_LOAD_FACTOR) size *= 2;
  const largest = 2 * HASH_TABLE_START * Math.max(1, existing.length);
  let slots = stored(size);
  while (slots.flat().some((one, k) => one !== existing[k])) {
    size *= 2;
    if (size > largest) {
      throw new ComposeError('a tagged list here is not stored in the compiler\'s slot order, so it is not its hash map');
    }
    slots = stored(size);
  }
  let count = existing.length;
  for (const one of added) {
    // `addEntry`: the new entry at the head of its slot, then the table doubled if the map was already at its
    // threshold, each old slot's entries moved to the head of their new slot in turn.
    slots[slot(one.tag, size)]!.unshift(one);
    if (count >= size * HASH_LOAD_FACTOR) {
      const doubled: KeyEntry[][] = Array.from({ length: 2 * size }, () => []);
      for (const entries of slots) for (const entry of entries) doubled[slot(entry.tag, 2 * size)]!.unshift(entry);
      slots = doubled;
      size *= 2;
    }
    count += 1;
  }
  return slots.flat();
}

/**
 * A key map with `added` put in, in the compiler's order, `inCompilerOrder`, rewritten in place at its own address
 * with the room made at its end: nothing points inside a tagged list, so only what follows it moves. The device
 * composer grows entry 0, the key table, this way, the favourite channels a device's map, and the activity entry 0.
 */
export function withMapEntries(c: Container, map: number, added: readonly KeyEntry[]): Container {
  const now = keyMaps(c)[map];
  if (now === undefined) throw new ComposeError(`raw slot 6 holds no map ${map}`);
  const grown = taggedListBytes(inCompilerOrder(now.entries, added));
  if (taggedListExtent(c.blob, now.start)?.wide !== false) throw new ComposeError(`map ${map} is not in the narrow form`);
  const hole = relocate(c, now.start + now.length, grown.length - now.length);
  hole.bytes.set(grown, now.start);
  return parse(hole.bytes);
}

/**
 * A key map with the entry of `tag` running `list`, or with no entry of `tag` where `list` is undefined, rewritten in
 * place at its own address, the room made or given back at its end as `withMapEntries` makes it: an entry already
 * there keeps its place in the stored order and takes the new list, a new one goes in in the compiler's order,
 * `inCompilerOrder`, and one taken out leaves the others in theirs. A key with no entry does nothing when pressed, as a
 * map of Logitech's leaves a key the device has no command for.
 */
export function withMapBinding(
  c: Container,
  map: number,
  tag: number,
  list: number | undefined,
): Container {

  const now = keyMaps(c)[map];
  if (now === undefined) throw new ComposeError(`raw slot 6 holds no map ${map}`);
  if (taggedListExtent(c.blob, now.start)?.wide !== false) throw new ComposeError(`map ${map} is not in the narrow form`);

  const held = now.entries.some((one) => one.tag === tag);
  if (!held && list === undefined) return c;

  const entry = { tag, operand: list ?? 0, opcode: ACTION_LIST_INDEX_OPCODE };
  const entries = list === undefined
    ? now.entries.filter((one) => one.tag !== tag)
    : held
      ? now.entries.map((one) => (one.tag === tag ? entry : one))
      : inCompilerOrder(now.entries, [entry]);
  const bytes = taggedListBytes(entries);
  const delta = bytes.length - now.length;

  // The list grows or shrinks at its own end; nothing points inside a tagged list, so only what follows it moves.
  const out = delta > 0
    ? relocate(c, now.start + now.length, delta).bytes
    : delta < 0
      ? excise(c, now.start + bytes.length, -delta).bytes
      : c.blob.slice();
  out.set(bytes, now.start);

  return parse(restamped(out));

}

/**
 * The key map a device's key selects: its key's release for a short press device on a Harmony 350, its press on a
 * Harmony 300, whose device keys select on the press, `reference/architectures/harmony-300-350/memory.md` "A device
 * key and its long press", and the held event for a long press device. Read off entry 0's binding for the key, the
 * map its list selects, so it answers for Logitech's compiles and ours alike.
 */
export function mapOfGroup(c: Container, group: number): number {
  const key = DEVICE_KEYS[group % LONG_PRESS_GROUP_BASE];
  if (key === undefined || group < 0 || group >= 2 * LONG_PRESS_GROUP_BASE) throw new ComposeError(`group ${group} is no device key's`);
  const events = group < LONG_PRESS_GROUP_BASE ? [RELEASE, PRESS] : [HELD];
  const lists = c.pointerArray(7) ?? [];
  for (const event of events) {
    const binding = keyMaps(c)[0]!.entries.find((one) => one.tag === (event | key.scan));
    const list = binding?.opcode === ACTION_LIST_INDEX_OPCODE ? lists[binding.operand] : undefined;
    const at = list === undefined ? undefined : c.blobOffsetOf(list);
    const select = at === undefined ? undefined
      : instructionsAt(c.blob, at).find((one) => one.opcode === SELECT_BINDING_SET && (one.operand & SELECT_BINDING_SET_MASK) === SELECT_BINDING_SET_MASK);
    if (select !== undefined) return select.operand & 0xff;
  }
  throw new ComposeError(`the ${key.place} key's ${group < LONG_PRESS_GROUP_BASE ? 'short' : 'long'} press selects no map`);
}

/**
 * **What each key of a device's own map runs when pressed**, the family's `deviceOwnKeys`: the map the device's key
 * selects, `mapOfGroup`, each press bound to an action list, by its scan, in the map's order. The power key is among
 * them, and so are the keys the map borrows from another device's, the Input key and the volume, since a device's map
 * is what its key puts on the whole keypad. Undefined where the group is on no device key or its key selects no map.
 *
 * The device on the TV key's short press, group 0, the TV mode device, has its Input key named by the command the
 * composer lays there for it, the first of `INPUT_KEY`'s, so a code kept from that key is named so and laid there again,
 * and every other device's map borrows it, as the composer does; the table every device's map is laid out by,
 * `NO_SCREEN_HARD_KEYS`, holds no Input, since every other device's Input is borrowed. A key of the printing's own,
 * `SKIN_HARD_KEYS`, is named by the first command its row takes, as the table's are. The volume keys, `VOLUME_SCANS`,
 * are `routed`: the composer fills them from the map of the device `volumeSource` chooses by the setup's types, so it
 * lays no command of the device itself there by name.
 */
export function deviceOwnKeys(c: Container, group: number): { scan: number; list: number; command?: string; routed?: true }[] | undefined {
  let map: number;
  try {
    map = mapOfGroup(c, group);
  } catch (error) {
    if (!(error instanceof ComposeError)) throw error;
    return undefined;
  }
  const entries = keyMaps(c)[map]?.entries;
  if (entries === undefined) return undefined;
  const printing = SKIN_HARD_KEYS[(c.versionWord ?? -1) & 0xff] ?? [];
  return entries
    .filter((one) => (one.tag & (PRESS | RELEASE)) === PRESS && one.opcode === ACTION_LIST_INDEX_OPCODE)
    .map((one) => {
      const scan = one.tag & SCAN_MASK;
      const tvInput = group === 0 && scan === INPUT_KEY.scan;
      const command = tvInput ? INPUT_KEY.prefer[0] : printing.find((key) => key.scan === scan)?.prefer[0];
      const routed = VOLUME_SCANS.includes(scan);
      return {
        scan,
        list: one.operand,
        ...(command === undefined ? {} : { command }),
        ...(routed ? { routed: true as const } : {}),
      };
    });
}

/**
 * **The keys a build of the family may bind by itself in the own map of a device with `commands`**, by scan, on the
 * printing of `skin`, the family's `deviceModeScans`: the table's keys the device has a command for, `deviceModeLayout`
 * over `NO_SCREEN_HARD_KEYS` as the composer lays them; the volume keys and the Input key whatever its commands, since
 * the composer fills them from another device's map, `volumeSource` and `INPUT_KEY`; the fifth favourite key where the
 * printing has it and the device has its command, which the composer lays on a television alone, `FAVOURITE_FIVE`; and
 * the printing's own keys the device has a command for, `SKIN_HARD_KEYS`. The power key is not among them, since every
 * device's map binds it, and nor are the favourite keys, which only a setup's favourite channels bind. A key of these
 * that a configuration's map leaves unbound does nothing on the remote, and a build may bind it, so a takeover states
 * it as doing nothing.
 */
export function deviceModeScans(skin: number, commands: readonly string[]): number[] {

  const have = new Set(commands);
  const laid = deviceModeLayout(commands, NO_SCREEN_HARD_KEYS).keys;
  const five = FAVOURITE_FIVE[skin];
  const fiveScan = five?.scan !== undefined && five.prefer.some((name) => have.has(name)) ? [five.scan] : [];
  const printing = (SKIN_HARD_KEYS[skin] ?? []).filter((one) => one.prefer.some((name) => have.has(name)));

  return [...new Set([
    ...laid.keys(),
    ...VOLUME_SCANS,
    INPUT_KEY.scan,
    ...fiveScan,
    ...printing.map((one) => one.scan),
  ])];

}

/**
 * The press list of a key with one device: the timers cancelled, the key's pin switched on and two timers started,
 * `07 FFFB`, `1F E9p2` and two `1F EBnn`, as Logitech's compiles and the short press composer below write it.
 * A long press appends the same block again, so a press list of any other shape is refused rather than extended.
 */
function isOneDevicePress(list: readonly Instruction[], pin: number): boolean {
  // One block of `pressList`'s, its timers whatever the list names: the writer's own shape, not a second spelling of
  // it, and the timers description, as Logitech's compiles number them in no order of ours.
  if (list.length !== 2 + KEY_TIMERS.length) return false;
  const built = pressList(pin, [list.slice(2).map((one) => one.operand & 0xff)]);
  return built.every((one, k) => one.opcode === list[k]!.opcode && one.operand === list[k]!.operand);
}

/** The start up event list that selects the TV mode device's map, `START_UP_SELECT_ENTRY`, and where it is. */
function startUpSelectList(c: Container): { list: number; at: number; body: Instruction[] } {
  const startUp = c.sections[START_UP_SLOT];
  const startUpAt = startUp === undefined || startUp.address === 0 ? undefined : c.blobOffsetOf(startUp.address);
  if (startUpAt === undefined) throw new ComposeError('raw slot 5 holds no start up events');
  const entry = instructionsAt(c.blob, startUpAt)[START_UP_SELECT_ENTRY];
  if (entry?.opcode !== ACTION_LIST_INDEX_OPCODE) throw new ComposeError(`start up event ${START_UP_SELECT_ENTRY} is not a call of a list`);
  const at = c.blobOffsetOf(c.pointerArray(7)![entry.operand]!)!;
  return { list: entry.operand, at, body: instructionsAt(c.blob, at) };
}

const isSelect = (one: Instruction | undefined): boolean =>
  one?.opcode === SELECT_BINDING_SET && (one.operand & SELECT_BINDING_SET_MASK) === SELECT_BINDING_SET_MASK;

/**
 * The start up event list with its last instruction selecting `map`: in all seven
 * compiles of the family read, entry 1's list is the same two calls as entries 2 to 4's and then a select of the
 * map of the device on infrared group 0, so the remote starts in that device's mode. A select already there is
 * restated; with none, as after the device on group 0 is taken out, one is appended to the list.
 */
export function withStartUpSelect(c: Container, map: number): Container {
  const { at, body } = startUpSelectList(c);
  const select = new Writer(3).u16(SELECT_BINDING_SET_MASK | map).u8(SELECT_BINDING_SET).bytes;
  if (isSelect(body.at(-1))) {
    const out = c.blob.slice();
    out.set(select, at + 1 + 3 * (body.length - 1));
    return parse(restamped(out));
  }
  if (body.some(isSelect)) throw new ComposeError('the start up list selects a map before its end, which no compile shows');
  const hole = relocate(c, at + 1 + 3 * body.length, select.length);
  hole.bytes.set(select, at + 1 + 3 * body.length);
  hole.bytes[at] = body.length + 1;
  return parse(restamped(hole.bytes));
}

/**
 * The start up event list without its select: the inverse of `withStartUpSelect`, which leaves entry 1's list as
 * entries 2 to 4's are, for a configuration whose device on infrared group 0 is taken out. **That is not what
 * Logitech writes there**: the one compile of the family whose top left key holds no device selects the map of its
 * one device, on group 2, `startUpGroup` in `constants.ts` and `test/families/harmony-300-350/noscreenconstants.test.ts`, so a removal that
 * leaves another device would select it, and only a configuration with no device has no select.
 */
export function withoutStartUpSelect(c: Container): Container {
  const { at, body } = startUpSelectList(c);
  if (!isSelect(body.at(-1))) return c;
  const hole = excise(c, at + 1 + 3 * (body.length - 1), 3);
  hole.bytes[at] = body.length - 1;
  return parse(restamped(hole.bytes));
}

/**
 * A key map entry put in every device map but `except`, where the map does not bind the tag already: the TV mode
 * device's Input on every other device's map, as Logitech's compiles carry it, `INPUT_KEY`. Each map is rewritten in
 * place at its own address with the room made at its end; nothing points inside a tagged list.
 */
function withBindingOnEveryMap(c: Container, except: number, tag: number, list: number): Container {
  let current = c;
  for (let entry = 1; entry < keyMaps(current).length; entry += 1) {
    if (entry === except) continue;
    if (keyMaps(current)[entry]!.entries.some((one) => one.tag === tag)) continue;
    current = withMapEntries(current, entry, [{ tag, operand: list, opcode: ACTION_LIST_INDEX_OPCODE }]);
  }
  return current;
}

/**
 * Compose a catalogue device onto a Harmony 300 or 350 configuration, on a key's short or long press. Unstamped
 * where the shared composer leaves it so; the result is restamped once at the end.
 */
export function composeNoScreenDevice(c: Container, archive: CatalogueSource, request: NoScreenDeviceRequest): ComposedNoScreenDevice {
  const key = DEVICE_KEYS[request.place];
  if (key === undefined) throw new ComposeError(`a device key's place is 0 to ${DEVICE_KEYS.length - 1}, not ${request.place}`);
  const long = request.press === 'long';
  // A long press device's group is four on from the short press device's, whichever device is on the short press.
  const group = long ? LONG_PRESS_GROUP_BASE + request.place : request.place;
  // The top left key's short press device is the TV mode's, in the service's words: the start up instructions select
  // its map, and every other device's Input key sends its input command, as Logitech routes it, `keys.ts`. A long
  // press device on the same key is neither, as Logitech's compile of the test setup shows, whose start up selects
  // the LG TV's map with the Knoll on the same key's long press.
  const tvMode = request.place === 0 && !long;
  const label = request.name;
  if (devices(c).some((one) => one.name === nameOfLabel(label))) throw new ComposeError(`a device called ${label} is already here`);
  const before = keyMaps(c);
  const onKey = (event: number) => before[0]!.entries.filter((one) => one.tag === (event | key.scan));
  if (!long && before[0]!.entries.some((one) => (one.tag & SCAN_MASK) === key.scan)) {
    throw new ComposeError(`the ${key.place} key already holds a device; a second one is its long press`);
  }
  // The held event is bound only on a key whose release selects a device too, in both compiles read with a long
  // press: what a key with nothing on its short press should do when let go is not answered by any of them, so a
  // long press there is refused rather than leaving the short press to whatever the firmware does with a release
  // nothing binds.
  if (long && onKey(RELEASE).length === 0) {
    throw new ComposeError(`the ${key.place} key holds no short press device, and a long press device goes on a key that has one`);
  }
  if (long && onKey(HELD).length > 0) throw new ComposeError(`the ${key.place} key already holds a long press device`);
  // The press list a long press extends, read and checked before anything is changed.
  const press = long ? onKey(PRESS) : [];
  if (long) {
    const at = press.length === 1 && press[0]!.opcode === ACTION_LIST_INDEX_OPCODE
      ? c.blobOffsetOf(c.pointerArray(7)![press[0]!.operand]!) : undefined;
    if (at === undefined || !isOneDevicePress(instructionsAt(c.blob, at), key.pin)) {
      throw new ComposeError(`the ${key.place} key's press is not the one device press a long press extends`);
    }
  }
  assertNoVariablesOutsideLists(c);

  // The catalogue's device, whole, laid out on the family's keys; only the commands a key binds are stored, as
  // Logitech's compile stores them, `keys.ts`.
  const planned = catalogueDevicePlan(c, archive, {
    manufacturer: request.manufacturer, model: request.model, label, full: true,
    ...(request.sending === undefined ? {} : { sending: request.sending }),
    ...(request.learned === undefined ? {} : { learned: request.learned }),
    ...(request.timing === undefined ? {} : { stated: { timing: request.timing } }),
  });
  // The device as the copies below plan it again, with the same tuning.
  const digitDevice = {
    name: label,
    manufacturer: request.manufacturer,
    model: request.model,
    ...(request.sending === undefined ? {} : { sending: request.sending }),
    ...(request.learned === undefined ? {} : { learned: request.learned }),
    ...(request.timing === undefined ? {} : { timing: request.timing }),
  };
  const bound = planned.layout?.keys;
  if (bound === undefined) throw new ComposeError('the family states no key table');
  const type = planned.entry.deviceType;
  // A device kept on the codes another configuration held states no type, since no configuration says one, and is
  // given no digit copies: a favourite that needs them makes them where the group lacks them, `composeNoScreenFavourites`.
  const kept = request.manufacturer === CODE_FROM_A_CONFIGURATION;
  const copies = kept ? false : DIGIT_COPIES_BY_TYPE.get(type);

  // A type no compile of the family holds is not built yet, rather than refused: nothing says the remote could not
  // hold such a device, only that no compile shows whether Logitech stores the copies for it, and a measurement on
  // one type is not taken for another. The case met first is type 34, which Logitech's client names a DVD recorder,
  // `DIGIT_COPIES_BY_TYPE` says what that and the nearest measured types do and do not settle.
  if (copies === undefined) {
    const measured = [...DIGIT_COPIES_BY_TYPE.keys()].join(', ');

    notBuilt(
      `composeNoScreenDevice for ${request.manufacturer} ${request.model} on the Harmony 300 and 350, a device of `
        + `Logitech's type ${type}, for which no compile read shows whether Logitech stores copies of its digit codes `
        + `for favourite channels (the compiles read hold the types ${measured})`,
      10,
    );
  }

  // Logitech's routing, `keys.ts`: which keys the map binds to the device's own
  // commands, and which it borrows from another device's map, the same list that map calls.
  const own = new Map(bound);
  const borrowed = new Map<number, number>();
  // Input: the TV mode device's own input command on its own map, and its binding on every other map.
  let inputOwn: string | undefined;
  if (tvMode) {
    inputOwn = INPUT_KEY.prefer.find((name) => planned.wanted.includes(name));
    if (inputOwn !== undefined) own.set(INPUT_KEY.scan, inputOwn);
  } else if (devices(c).some((one) => one.group === 0 && one.name !== undefined)) {
    const tv = keyMaps(c)[mapOfGroup(c, 0)]!.entries.find((one) => one.tag === (PRESS | INPUT_KEY.scan));
    if (tv !== undefined) borrowed.set(INPUT_KEY.scan, tv.operand);
  }
  // Volume and mute: the device's own, or the lists the named device's map binds them to.
  if (request.volumeFrom !== undefined && nameOfLabel(request.volumeFrom) !== nameOfLabel(label)) {
    const from = devices(c).find((one) => one.name === nameOfLabel(request.volumeFrom!));
    if (from?.group === undefined) throw new ComposeError(`no device called ${request.volumeFrom} is here to take the volume from`);
    const fromMap = keyMaps(c)[mapOfGroup(c, from.group)]!;
    for (const scan of VOLUME_SCANS) {
      own.delete(scan);
      const entry = fromMap.entries.find((one) => one.tag === (PRESS | scan));
      if (entry !== undefined) borrowed.set(scan, entry.operand);
    }
  }
  // A television's fifth favourite command, per skin: on that key where the skin's keypad has it, and otherwise stored
  // with the commands below that no key binds.
  let fifthUnbound: string[] = [];
  if (type === TELEVISION_TYPE) {
    const skin = (c.versionWord ?? -1) & 0xff;
    const five = FAVOURITE_FIVE[skin];
    if (five === undefined) throw new ComposeError(`where a television's Home or Internet goes is read for no configuration of skin ${skin}`);
    const command = five.prefer.find((name) => planned.wanted.includes(name));
    if (command !== undefined && five.scan !== undefined) own.set(five.scan, command);
    if (command !== undefined && five.scan === undefined) fifthUnbound = [command];
  }
  // The keys one printing has and the other not, per skin, each the first command of its list the device has, on a key
  // the device's map does not take already, `SKIN_HARD_KEYS`.
  for (const one of SKIN_HARD_KEYS[(c.versionWord ?? -1) & 0xff] ?? []) {
    const command = one.prefer.find((name) => planned.wanted.includes(name));
    if (command !== undefined && !own.has(one.scan)) own.set(one.scan, command);
  }
  // And what Logitech stores with a send list and binds to no key of this keypad: Teletext on any device, a
  // television's Back where the setup holds another device, `TELEVISION_STORED_UNBOUND`, and its fifth favourite
  // command on a keypad without that key.
  const ownNames = new Set(own.values());
  const storedUnbound = [...STORED_UNBOUND,
    ...(type === TELEVISION_TYPE && request.alone !== true ? TELEVISION_STORED_UNBOUND : []), ...fifthUnbound];
  const unbound = storedUnbound.filter((name) => planned.wanted.includes(name) && !ownNames.has(name));
  // The channel tuning's finish, whose one block copy goes in beside the digits' below; asked here, before anything
  // is composed, so that a device it is refused for is refused with nothing done.
  const finish = channelFinish(planned.driving, `${request.manufacturer} ${request.model}`);
  if (finish !== undefined && !copies) {
    throw new ComposeError(`${request.manufacturer} ${request.model} finishes a channel with ${finish}, and whether Logitech stores its copy for a `
      + `device of type ${type}, which stores no digit copies, is in no compile read`);
  }
  // And the commands a key a setup chooses otherwise sends, stored so that key can be bound to them.
  const chosen = request.alsoStore ?? [];
  const absent = chosen.find((name) => !planned.wanted.includes(name));
  if (absent !== undefined) throw new ComposeError(`${label} has no command ${absent} for a key to send`);
  const names = planned.wanted.filter((name) => ownNames.has(name) || unbound.includes(name) || chosen.includes(name));
  const commands = names.map((name) => planned.device.commands[planned.wanted.indexOf(name)]!);
  if (planned.power === undefined || planned.device.powerOn === undefined || planned.device.powerOff === undefined) {
    throw new ComposeError(`${request.manufacturer} ${request.model} states no power steps, and a device without them is not measured on this family`);
  }
  const device: ComposeDevice = { ...planned.device, commands, power: 0 };

  // The shared device composer: the group the key and its press give, the send lists after the last list body,
  // since the key map table sits right in front of the action table, the power variable and its name.
  const composed = composeDeviceFor(c, device, NO_SCREEN_SENDS, undefined, {
    group,
    listsAt: (at) => highestEnd(listExtents(at)),
  });
  let current = parse(composed.bytes);
  const sendList = (name: string): number => composed.lists[names.indexOf(name)]!;
  // Every device composed here has its power steps, refused above otherwise, so the shared composer gave it a power
  // variable.
  const powerVariable = composed.variable;
  if (powerVariable === undefined) throw new ComposeError(`${request.manufacturer} ${request.model} was composed with no power variable`);

  // The power key. A toggle, one step that switches the device both ways, sends that step's own list, the KPN's
  // and the Sony HT's in Logitech's compile; a device switched on and off by different steps switches its power
  // variable, the byte register loaded with 0 and the variable written 1 where it holds that and 0 where it does
  // not, two lists, the Plasma's and the Knoll's.
  const steps = composed.powerSteps;
  const toggle = steps?.on !== undefined && steps.on === steps.off;
  let powerList: number;
  if (toggle) {
    powerList = steps.on!;
  } else {
    // The two lists go in at the end of the action table, so the first takes its length as its index and the second
    // the next; the gate is written calling that second index, and the append is held to having put them there.
    const variable = powerVariable;
    const first = current.pointerArray(7)?.length;
    if (first === undefined) throw new ComposeError('raw slot 7 does not read as the action list table');
    const lists = appendActionLists(current, [bodyOf(gateList(0, first + 1)), bodyOf(flipList(variable))], highestEnd(listExtents(current)));
    if (lists.first !== first) throw new ComposeError('the power switch\'s lists did not go in at the end of the action table');
    current = parse(lists.bytes);
    powerList = lists.first;
  }
  // The power variable's two silent writes, which nothing calls, as Logitech stores them for every device,
  // `POWER_RESETS`.
  current = parse(appendActionLists(current,
    POWER_RESETS.map((value) => bodyOf(resetList(powerVariable, value))),
    highestEnd(listExtents(current))).bytes);

  // The device's own map: every key the family's table gives it, then the power key, in the compiler's order,
  // after the last map, and named by a pointer appended to the table.
  // The borrowed keys go in where the family's table has them and the rest after, then the power key; the order
  // only matters where two tags share a slot of the compiler's hash map, `inCompilerOrder`.
  const mapEntries: KeyEntry[] = [
    ...[...own].map(([scan, name]) => ({ tag: PRESS | scan, operand: sendList(name), opcode: ACTION_LIST_INDEX_OPCODE })),
    ...[...borrowed].map(([scan, list]) => ({ tag: PRESS | scan, operand: list, opcode: ACTION_LIST_INDEX_OPCODE })),
    { tag: PRESS | POWER_SCAN, operand: powerList, opcode: ACTION_LIST_INDEX_OPCODE },
  ];
  const mapBytes = taggedListBytes(inCompilerOrder([], mapEntries));
  const mapsNow = keyMaps(current);
  const mapAt = highestEnd(mapsNow);
  const mapHole = relocate(current, mapAt, mapBytes.length);
  mapHole.bytes.set(mapBytes, mapAt);
  current = parse(appendTableEntries(parse(mapHole.bytes), KEY_MAP_SLOT, [current.flashBase + mapAt]));
  const map = mapsNow.length;

  // The key's two timers, the pin switched off at 400 ticks and on at 600, after the last timer record. A
  // configuration with no timer yet, the empty one of `empty.ts` that a build from nothing starts from, puts them
  // after the last list body instead: in all seven of Logitech's compiles the timer records follow the lists, plan 011 "the regions of the file come in one order", and every later list goes
  // in at the end of the lists, so they stay after them. Where they sit is carried, not read: the table names each.
  const timersNow = timerExtents(current);
  const timerAt = timersNow.length === 0 ? highestEnd(listExtents(current)) : highestEnd(timersNow);
  const timerBytes = Uint8Array.from(keyTimerRecords(key.pin).flatMap((one) => [...one]));
  const timerHole = relocate(current, timerAt, timerBytes.length);
  timerHole.bytes.set(timerBytes, timerAt);
  current = parse(appendTableEntries(parse(timerHole.bytes), TIMER_SLOT,
    KEY_TIMERS.map((_, k) => current.flashBase + timerAt + TIMER_RECORD_LENGTH * k)));
  const firstTimer = timersNow.length;

  // The key's lists. A short press: the press cancels the timers, switches its pin on and starts its two timers,
  // and the release cancels the timers and selects the device's map, `reference/architectures/harmony-300-350/memory.md`.
  // A long press: the held event cancels the timers and selects the device's map, and the press list the short
  // press device already has gains the same block again with the new timers, as Logitech's press list for a key
  // with two devices carries it; the release stays the short press device's.
  const pressBlock = bodyOf(pressList(key.pin, [KEY_TIMERS.map((_, k) => firstTimer + k)]));
  const select = bodyOf(selectList(map));
  let added: KeyEntry[];
  if (long) {
    const held = appendActionLists(current, [select], highestEnd(listExtents(current)));
    current = parse(held.bytes);
    // The press list grows at its own end, its count raised; nothing points inside a list, and the list after it
    // moves up with everything else at or above the cut.
    const at = current.blobOffsetOf(current.pointerArray(7)![press[0]!.operand]!)!;
    const count = u8(current.blob, at);
    const block = new Writer(3 * pressBlock.length);
    for (const [operand, opcode] of pressBlock) block.u16(operand).u8(opcode);
    const pressHole = relocate(current, at + 1 + 3 * count, block.bytes.length);
    pressHole.bytes.set(block.bytes, at + 1 + 3 * count);
    pressHole.bytes[at] = count + pressBlock.length;
    current = parse(pressHole.bytes);
    added = [{ tag: HELD | key.scan, operand: held.first, opcode: ACTION_LIST_INDEX_OPCODE }];
  } else {
    const keyLists = appendActionLists(current, [pressBlock, select], highestEnd(listExtents(current)));
    current = parse(keyLists.bytes);
    added = [
      { tag: PRESS | key.scan, operand: keyLists.first, opcode: ACTION_LIST_INDEX_OPCODE },
      { tag: RELEASE | key.scan, operand: keyLists.first + 1, opcode: ACTION_LIST_INDEX_OPCODE },
    ];
  }

  // Entry 0, the key table, gains the bindings.
  current = withMapEntries(current, 0, added);

  // The TV mode device: the start up's select names its map, and every other device's
  // map gains its Input binding where it has an input command.
  if (tvMode) {
    current = withStartUpSelect(current, map);
    if (inputOwn !== undefined) current = withBindingOnEveryMap(current, map, PRESS | INPUT_KEY.scan, sendList(inputOwn));
  }

  // The ten digits' one block copies, each with a send list nothing calls until a favourite does, for the device
  // types Logitech stores them for, `DIGIT_COPIES_BY_TYPE`; a device without the ten digit commands has none to copy.
  let digitCopies = 0;
  const digitNames = Array.from({ length: 10 }, (_, d) => String(d));
  if (copies && digitNames.every((name) => planned.wanted.includes(name))) {
    const made = deviceDigitLists(current, archive, digitDevice, group);
    current = made.container;
    digitCopies = made.copiesAdded;
  }
  // And the channel tuning's finish, a one block copy of its own with a send list nothing calls, as Logitech stores it
  // beside the digits' copies, `channelFinish`. A device with a finish and no ten digits to copy is in no
  // compile read, so it is refused rather than given the copy alone.
  if (finish !== undefined) {
    if (!digitNames.every((name) => planned.wanted.includes(name))) {
      throw new ComposeError(`${request.manufacturer} ${request.model} finishes a channel with ${finish} and has no ten digits, which no compile read shows`);
    }
    current = deviceCopyLists(current, archive, digitDevice, group, [finish],
      'the channel tuning\'s finish').container;
  }

  // And its names, for whatever reads the metadata archive; the remote does not, `metadata.ts`.
  const commandNames = [...new Set(planned.available.map((one) => one.name))];
  current = parse(withMetadataDevice(current, { name: request.name, commands: commandNames }));

  return {
    bytes: restamped(current.blob),
    group: composed.group,
    map,
    commands: names,
    sendLists: new Map(names.map((name) => [name, sendList(name)])),
    keys: new Map([...own].map(([scan, name]) => [scan, name])),
    power: toggle ? 'toggle' : 'variable',
    borrowed,
    unbound,
    digitCopies,
    finishCopy: finish,
    device: composed,
  };
}
