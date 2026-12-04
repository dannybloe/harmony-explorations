/**
 * A device's power keys in device mode pointed at the long press version its configuration already holds.
 *
 * **What a long press version is.** Some devices switch on or off only when their power key is held for a stated
 * time. Logitech's compiler then writes, beside the ordinary press of the power code, a record of its own that plays
 * the code for that time on one tap: one block, no held block, the press's frames cycled to a count,
 * `reference/infrared/sending.md`, "Holding the power key for a stated time". An activity's start sends it, since the
 * device's power variable runs it. **Device mode does not**: on Logitech's compiles a device's power keys on its own
 * screen send the ordinary press, which leaves such a device as it was. Pointing the key at the long press version,
 * one byte of the key's send list, switched a television on from device mode on a Harmony 650 where the press had
 * not, `docs/findings.md` section 309. Our own builds already point them there, `composeCatalogueDevice`; this is
 * the same for a configuration read off a remote.
 *
 * **How the long press version is found, by nothing but the configuration.** A power transition's record with one
 * block and no held or tail block, whose frames are an ordinary press's of the same group cycled further: the press
 * is a record with a held block, and its frames, from its first mark to its last, are word for word the start of the
 * long press version's, with more frames following. A power step with no hold is that press without its lead in,
 * as many frames as the press, and is not one. The frames are compared word for word because a frame's first
 * pulses are shared by many codes of one family, and a first frame alone matched a digit key and an aspect key to a
 * television's power code.
 *
 * **Which keys are the power keys.** The device mode screen keys of the device whose own send list sends that
 * ordinary press alone. A hard key sending the same code is another command's key whose code is the power code too,
 * a digit 1 on the Harmony 700's Thomson and Mivar televisions and the Harmony One's Thomson, so it is left alone
 * and reported. So is a code two ordinary presses carry, since which of them is the power command cannot be told,
 * and a code the other direction of the switch sends as a press, the PlayStation 3's, whose short press switches
 * it on and whose long press switches it off.
 *
 * **What the edit changes**, the route section 309 took by hand: the record index of the one send in the key's send
 * list, from the press to the long press version, one byte. A page's key and its pool copy name the list, and
 * the list is changed only where nothing else names it, every call of it in the configuration, `listCallSites`,
 * being a device mode screen key of this device: an activity's key, a sequence or another page reaching the same
 * list would change with it. Same length, through `applyEdits`, which restamps the trailer.
 *
 * **Scope, decision 16**: read on Logitech's compiles for the Harmony One and the Harmony 600, 650 and 700, whose
 * families state `Family.longPressPowerKeys`; every other family refuses. The refusal is for want of a case, not a
 * reading against one: none of the lab's eight compiles for the Harmony 880 and 885 holds a long press version, and
 * of its five for the Harmony 300 and 350 one does, a PlayStation's power off, whose short press is its power on key
 * and so would be left as it is, the case the Harmony 600's PlayStation is.
 *
 * @privateRemarks
 * R14. The measurement behind the reader and the keys is this module's test,
 * `test/edit/longpress.test.ts`.
 */
import { u16 } from '../support/bytes.ts';
import { ACTION_LIST_TABLE_SLOT, archSlot, Container } from '../container/gspm.ts';
import {
  ACTION_LIST_INDEX_OPCODE,
  modeRecords,
  pageListCopies,
  stateRecords,
  taggedList,
  type TaggedList,
} from '../container/sections.ts';
import { deviceModeMaps, deviceVariables, infraredCodesPerList, POWER_PROPERTY } from '../inventory/inventory.ts';
import { SEND_INFRARED } from '../inventory/instructions.ts';
import { IR_PULSE_MARK, irBlockWords, irGroups, irHeaderPointers } from '../infrared/ir.ts';
import { blockCopies } from '../infrared/irframe.ts';
import { listCallSites } from '../assembly/assemble.ts';
import { familyOf } from '../families/registry.ts';
import { EditError, type Edit } from './edit.ts';

/** Which way a long press version switches its device: on, off, or both, a toggle. */
export type LongPressDirection =
  | 'on'
  | 'off'
  | 'toggle';

/** A power step a configuration sends as a long press version, read off the configuration alone. */
export interface LongPressVersion {
  /** The device, as its power variable's name spells it. */
  readonly device: string;
  /** The device's infrared group. */
  readonly group: number;
  /** The long press version's record in the group. */
  readonly record: number;
  readonly direction: LongPressDirection;
  /** How many frames it holds, `blockCopies`. */
  readonly frames: number;
  /** The ordinary presses of the same code: the group's records with a held block whose frames it cycles. */
  readonly presses: readonly number[];
  /** How many frames one ordinary press holds, the most of `presses`. */
  readonly pressFrames: number;
  /**
   * The records the other direction of the switch sends that carry the same code as a press of their own, which
   * makes the short press that direction's power key; empty for a toggle.
   */
  readonly otherDirection: readonly number[];
}

/** A record's first block as words, the silence it opens with left out, and its frames up to the last mark. */
interface RecordShape {
  readonly held: boolean;
  readonly frames: number;
  readonly body: readonly number[];
  readonly press: readonly number[];
}

/**
 * The shape of record `record` of group `group`, or undefined where it does not read. `body` is the first block
 * from its first mark, so a lead in, which an ordinary press opens with and a power step does not, is no
 * difference; `press` ends on the last mark, so the gap after it, which a long press version spells a microsecond
 * shorter, is none either, section 309.
 */
function recordShape(
  c: Container,
  group: number,
  record: number,
): RecordShape | undefined {

  const address = irGroups(c)?.[group]?.addresses[record];
  if (address === undefined) return undefined;
  const pointers = irHeaderPointers(c, address);
  const once = pointers[0];
  if (once === undefined || once === 0) return undefined;
  const words = irBlockWords(c, once);
  if (words === undefined) return undefined;

  const isMark = (word: number): boolean => (word & IR_PULSE_MARK) !== 0;
  const first = words.findIndex(isMark);
  const body = first < 0 ? [] : words.slice(first);
  let last = body.length - 1;
  while (last >= 0 && !isMark(body[last] as number)) last -= 1;

  // A tail pointer counts as held here: a long press version has neither, and a record with either is not one.
  const held = (pointers[1] ?? 0) !== 0 || (pointers[2] ?? 0) !== 0;
  return {
    held,
    frames: blockCopies(words),
    body,
    press: body.slice(0, last + 1),
  };

}

/** Whether `shape`'s frames, from first mark to last, are word for word the start of `longer`'s body. */
function startsWith(longer: RecordShape, shape: RecordShape): boolean {

  if (shape.press.length === 0 || shape.press.length >= longer.body.length) return false;
  return shape.press.every((word, k) => word === longer.body[k]);

}

/**
 * **Every power step the configuration sends as a long press version**, by its device: the records a device's
 * power variable's transitions send, each with one block, no held or tail block, and the frames of an ordinary press
 * of its own group cycled to more than that press holds. A record both directions send is a toggle's. A device whose
 * power steps are its presses without their lead in has none, and neither has a long press version whose code no
 * ordinary press of its group carries, since then no key of the device sends its short press.
 *
 * Generic over the configurations it reads: the transitions, the action lists and the infrared records read alike
 * on every architecture `deviceVariables` and `irGroups` read, and it was measured on Logitech's compiles for the
 * Harmony One, the Harmony 600, 650 and 700 and the Harmony 880 and 885, and on the Harmony 300 and 350's.
 */
export function longPressVersions(c: Container): LongPressVersion[] {

  const records = stateRecords(c) ?? [];
  const codes = infraredCodesPerList(c);
  const shapes = new Map<string, RecordShape | undefined>();
  const shapeOf = (group: number, record: number): RecordShape | undefined => {
    const key = `${group}/${record}`;
    if (!shapes.has(key)) shapes.set(key, recordShape(c, group, record));
    return shapes.get(key);
  };
  const out: LongPressVersion[] = [];

  for (const variable of deviceVariables(c)) {
    if (variable.property !== POWER_PROPERTY) continue;

    // What each switch sends, by direction: a transition from a value to a higher one switches the device on.
    const steps: { group: number; record: number; on: boolean }[] = [];
    for (const transition of records[variable.index]?.values ?? []) {
      if (transition.opcode !== ACTION_LIST_INDEX_OPCODE) continue;
      if (transition.from < 0 || transition.to < 0 || transition.from === transition.to) continue;
      for (const sent of codes.get(transition.operand) ?? []) {
        steps.push({ group: sent.group, record: sent.code, on: transition.to > transition.from });
      }
    }

    const seen = new Set<string>();
    for (const step of steps) {
      const key = `${step.group}/${step.record}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const shape = shapeOf(step.group, step.record);
      if (shape === undefined || shape.held) continue;

      // The ordinary presses whose frames it cycles, each holding fewer frames than it.
      const group = irGroups(c)?.[step.group]?.addresses ?? [];
      const presses = group.flatMap((_, record) => {
        const press = shapeOf(step.group, record);
        return press !== undefined && press.held && startsWith(shape, press) ? [record] : [];
      });
      if (presses.length === 0) continue;
      const pressFrames = Math.max(...presses.map((record) => shapeOf(step.group, record)!.frames));
      if (shape.frames <= pressFrames) continue;

      const same = steps.filter((one) => one.group === step.group && one.record === step.record);
      const toggle = same.some((one) => one.on) && same.some((one) => !one.on);
      const direction: LongPressDirection = toggle ? 'toggle' : step.on ? 'on' : 'off';
      // The other way's records carrying this code: a press of the same frames, or a step built from it.
      const otherDirection = toggle ? [] : [...new Set(steps
        .filter((one) => one.on !== step.on && one.group === step.group && one.record !== step.record)
        .filter((one) => {
          const other = shapeOf(one.group, one.record);
          const press = shapeOf(step.group, presses[0]!)!;
          return other !== undefined && press.press.every((word, k) => word === other.body[k]);
        })
        .map((one) => one.record))];

      out.push({
        device: variable.device,
        group: step.group,
        record: step.record,
        direction,
        frames: shape.frames,
        presses,
        pressFrames,
        otherDirection,
      });
    }
  }

  return out;

}

/** A device mode screen key pointed at a long press version. */
export interface PowerKeyPointed {
  readonly device: string;
  readonly group: number;
  readonly direction: LongPressDirection;
  /** The key: its page, an index into `modePages`, and its scan code. */
  readonly page: number;
  readonly scan: number;
  /** The send list the key reaches, its own or the one its own calls, whose send changes. */
  readonly list: number;
  /** The record it sent, the ordinary press, and the one it sends now, the long press version. */
  readonly from: number;
  readonly to: number;
}

/** A long press version whose keys are left as they are, with why. */
export interface PowerKeyLeft {
  readonly device: string;
  readonly group: number;
  readonly direction: LongPressDirection;
  /** The key concerned, where the reason is about one key. */
  readonly scan?: number;
  readonly reason: string;
}

/** What `pointPowerKeysAtLongPress` would change and what it leaves. */
export interface PowerKeysPointed {
  /** The same length edits, for `applyEdits` or `saveEdits`; empty where nothing is to change. */
  readonly edits: Edit[];
  readonly pointed: readonly PowerKeyPointed[];
  readonly left: readonly PowerKeyLeft[];
}

/** One tagged list entry naming an action list, with the blob offset of its operand, the census's `at`. */
interface ListEntry {
  readonly scan: number;
  readonly list: number;
  readonly at: number;
}

/** The entries of a tagged list that run an action list, each with where its operand sits. */
function listEntries(list: TaggedList | undefined): ListEntry[] {

  if (list === undefined) return [];
  const stride = list.wide ? 5 : 4;
  const first = list.wide ? 2 : 1;
  return list.entries.flatMap((entry, k) => (entry.opcode === ACTION_LIST_INDEX_OPCODE
    ? [{ scan: entry.tag & 0x3f, list: entry.operand, at: list.start + first + stride * k + stride - 3 }]
    : []));

}

/**
 * **Point each device's device mode power keys at the long press version the configuration already holds**, a
 * configuration read off a remote or any other: for every long press version `longPressVersions` finds, the
 * device mode screen keys of its device whose own send list sends the ordinary press alone get that send's record
 * changed to the long press version. The edits are returned for `applyEdits` or `saveEdits`, with what changed
 * and what was left and why; a configuration with no such key gives no edits, and so does one already pointed.
 *
 * Refused, as an `EditError`, on a configuration whose family states no `Family.longPressPowerKeys`, naming the
 * family or, where none serves it, its architecture. A key is left, and reported, where its code is a hard key's,
 * where two ordinary presses carry it, where the other direction sends it as a press, where its list is not the
 * family's send shape, and where anything but this device's screen keys runs its list.
 *
 * @privateRemarks
 * R14; section 309 is the one byte edit this generalises.
 */
export function pointPowerKeysAtLongPress(c: Container): PowerKeysPointed {

  const family = familyOf(c);
  if (family?.longPressPowerKeys !== true) {
    throw new EditError(`${family === undefined ? `architecture ${c.architecture ?? 'not stated'}` : family.name}: `
      + 'pointing device mode\'s power keys at a long press version is not read for this remote');
  }

  const versions = longPressVersions(c);
  const edits: Edit[] = [];
  const pointed: PowerKeyPointed[] = [];
  const left: PowerKeyLeft[] = [];
  if (versions.length === 0) return { edits, pointed, left };

  const maps = deviceModeMaps(c);
  const modes = modeRecords(c) ?? [];
  const copies = pageListCopies(c);
  const perList = infraredCodesPerList(c);
  const lists = c.actionLists() ?? [];
  const sendLists = new Map(family.sends.sendLists(c).map((one) => [one.list, one]));
  const sites = listCallSites(c);
  const table = c.architecture === undefined ? [] : c.pointerArray(archSlot(c.architecture, ACTION_LIST_TABLE_SLOT)) ?? [];
  const changed = new Set<number>();

  for (const version of versions) {
    const { device, group, direction } = version;
    const leave = (reason: string, scan?: number): void => {
      left.push({ device, group, direction, ...(scan === undefined ? {} : { scan }), reason });
    };
    if (version.presses.length !== 1) {
      leave(`${version.presses.length} ordinary presses carry its code, so which is the power command's cannot be told`);
      continue;
    }
    if (version.otherDirection.length > 0) {
      leave('switching it the other way sends the same code as a press, so its short press is that way\'s power key');
      continue;
    }
    const press = version.presses[0] as number;
    const map = maps.find((one) => one.group === group);
    const record = map === undefined ? undefined : modes[map.mode];
    if (map === undefined || record === undefined) {
      leave('it has no device mode');
      continue;
    }

    // Which lists send the press alone: what a key that sends it runs.
    const sendsPress = (list: number): boolean => {
      const sent = perList.get(list) ?? [];
      return sent.length === 1 && sent[0]!.group === group && sent[0]!.code === press;
    };

    // A hard key sending the press is another command's key with the same code, a digit, and stays.
    for (const entry of listEntries(taggedList(c, record.start))) {
      if (sendsPress(entry.list)) leave('a hard key sends its code, as another command\'s key', entry.scan);
    }

    // The screen keys: every page of the device's mode, the page's list and its copy, each entry with its operand.
    const firstPage = modes.slice(0, map.mode).reduce((sum, one) => sum + one.pages.length, 0);
    const keys: (ListEntry & { readonly page: number })[] = [];
    record.pages.forEach((page, k) => {
      const index = firstPage + k;
      const copy = copies[index];
      for (const entry of listEntries(taggedList(c, page.list))) keys.push({ ...entry, page: index });
      if (copy !== undefined) for (const entry of listEntries(taggedList(c, copy + c.flashBase))) keys.push({ ...entry, page: index });
    });
    // The send list each key reaches: its own list where that is the family's send, the Harmony 600, 650 and 700's
    // screen keys, or the one send list its own list calls with no send of its own, the Harmony One's, whose screen
    // key's list opens with the beeper, `FamilyTraits.screenItemsBeep`, and whose page and pool copy name two such
    // lists, section 69.
    const reached = (list: number): number | undefined => {
      if (sendLists.has(list)) return list;
      const body = lists[list] ?? [];
      const calls = body.filter((one) => one.opcode === ACTION_LIST_INDEX_OPCODE);
      if (body.some((one) => one.opcode === SEND_INFRARED) || calls.length !== 1) return undefined;
      const callee = calls[0]!.operand;
      return sendLists.has(callee) ? callee : undefined;
    };
    const pressKeys = keys
      .filter((key) => sendsPress(key.list))
      .map((key) => ({ ...key, send: reached(key.list) }));
    for (const key of pressKeys) {
      if (key.send === undefined) leave(`its list ${key.list} sends the press in a shape not the family's send`, key.scan);
    }

    // Every list naming the same bytes as `list`, by address, and every call of any of them.
    const callsOf = (list: number) => {
      const address = table[list];
      const named = table.flatMap((one, index) => (one === address ? [index] : []));
      return sites.filter((site) => named.includes(site.list));
    };

    for (const list of new Set(pressKeys.flatMap((key) => (key.send === undefined ? [] : [key.send])))) {
      const mine = pressKeys.filter((key) => key.send === list);
      const scans = [...new Set(mine.map((key) => key.scan))];
      const send = sendLists.get(list);
      if (send === undefined || send.group !== group || send.code !== press) {
        for (const scan of scans) leave(`its list ${list} sends the press in a shape not the family's send`, scan);
        continue;
      }

      // Nothing but these keys may run the send list's bytes: each call of it is one of their entries, or sits in a
      // list one of them runs that calls it, and each such list is run by their entries alone.
      const entries = new Set(mine.map((key) => key.at));
      const wrappers = [...new Set(mine.map((key) => key.list).filter((one) => one !== list))];
      const wrapperAddresses = new Set(wrappers.map((one) => table[one]));
      const others = [
        ...callsOf(list).filter((site) => !entries.has(site.at)
          && !(site.holder === 'action list' && site.within !== undefined && wrapperAddresses.has(table[site.within]))),
        ...wrappers.flatMap((one) => callsOf(one).filter((site) => !entries.has(site.at))),
      ];
      const address = table[list];
      if (address === undefined || others.length > 0) {
        const holders = [...new Set(others.map((site) => site.holder))].join(', ');
        for (const scan of scans) leave(`its list ${list} is also run by ${holders || 'an index the table does not hold'}`, scan);
        continue;
      }

      // The one send in the list naming the press, whose record byte becomes the long press version's.
      const operand = (group << 8) | press;
      const at = (c.actionListSites(address) ?? []).filter((site) => c.blob[site.opcodeAt] === SEND_INFRARED
        && u16(c.blob, site.operandAt) === operand);
      if (at.length !== 1 || version.record > 0xff) {
        for (const scan of scans) leave(`its list ${list} names the press ${at.length} times`, scan);
        continue;
      }
      if (!changed.has(list)) {
        changed.add(list);
        edits.push({
          start: at[0]!.operandAt,
          bytes: Uint8Array.of(version.record),
          owner: `${device}'s list ${list}, the long press version`,
        });
      }
      for (const key of mine) {
        if (pointed.some((one) => one.page === key.page && one.scan === key.scan && one.list === list)) continue;
        pointed.push({ device, group, direction, page: key.page, scan: key.scan, list, from: press, to: version.record });
      }
    }
  }

  return { edits, pointed, left };

}
