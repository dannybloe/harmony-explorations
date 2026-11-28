/**
 * **The remote's own delay fixing on the Harmony 600, 650, 665 and 700**: the save records that put a delay changed on
 * the remote into its settings store, and the restore that reads every saved delay back at start. Read off a
 * configuration and built into one of ours. `reference/architectures/harmony-600-650-700/compiler.md`, "Help held: the
 * delay fixing menu", holds the reading this module puts in executable form.
 *
 * **What it is, for a person holding the remote.** A device needs longer to wake than the configuration gives it, so a
 * command sent after its power on is lost. Help held opens a menu that changes a device's two delays on the remote
 * itself, and the remote keeps the value: it saves it in a small store of its own that a configuration write does not
 * touch, and the configuration reads it back at every start, so the changed delay wins from then on.
 *
 * **How it is stored**, on Logitech's compiles for the Harmony 600, 650 and 700 and held by
 * `test/families/harmony-600-650-700/delayfixing.test.ts`:
 *
 * * **a save record per delay**: a base slot 14 record keyed by the delay's value, 451 cases for a power on delay and
 *   21 for an inter device delay, in the delay tables' own case order, each case calling a list of two instructions,
 *   `0x7A key` putting the device's key in the accumulator and `0x6C value` saving the value under it, the value's bit
 *   15 set for an inter device delay. So only a value a case names can reach the store;
 * * **the restore**, the start list's second call, `start.reset`: `[07 FFF3, one call per saved delay, 07 FFF2]`, which
 *   clears the store's marks, reads each delay back, and erases every slot no read marked. Each call is a chain of
 *   four lists: read the key's slot into a temporary, `[7A key, 0F FF40, 1F ED00|t, call]`, `FF41` for the inter device
 *   table; load the store's answer for an absent key, `[7A FEFD, call]`; compare, `[70 01|t, call]`, going on only
 *   where the temporary is not that answer; and read the slot again into the delay's variable,
 *   `[7A key, 0F FF40, 1F ED00|v]`;
 * * **the key** is the device identifier's last five decimal digits, or its last four where five exceed 65535, section
 *   360, `delaySaveKey`; a build of ours makes the identifier from the device's number in its document, so its key is
 *   that number, `fourSlotIdentifier`;
 * * **two default variables per device**, `DefaultPowerOnDelay_<identifier>` and `DefaultInterDeviceDelay_<identifier>`,
 *   holding the configuration's values, which "Set to default" copies back.
 *
 * Arch 14 only: the Harmony 600, 650, 665 and 700, whose builds are one family. Read only towards hardware.
 *
 * @privateRemarks
 * R44, R8, R16; decision 60.
 */
import { type Container, type Instruction, parse } from '../../container/gspm.ts';
import { ACTION_LIST_INDEX_OPCODE } from '../../container/sections.ts';
import { STATE_BAND } from '../../container/actions.ts';
import { valueMaps } from '../../container/valuemap.ts';
import { INTER_DEVICE_DELAY_VALUES, POWER_ON_DELAY_VALUES } from '../../inventory/power.ts';
import { stateVariables } from '../../inventory/statevariables.ts';
import { caseQueued } from '../../inventory/activities.ts';
import { appendActionLists, appendValueMap, ComposeError } from '../../shared/core.ts';
import { caseProgram } from '../../shared/menus.ts';
import { layOutContainer, takeApart } from '../../assembly/frame.ts';
import { withWiring } from '../../assembly/wiringparts.ts';
import { buildWiring, describeWiring } from './wiring.ts';
import { appendWideVariable } from './sends.ts';
import { DELAY_MAX } from './statetables.ts';

/** `0x7A`: the interpreter's accumulator takes the operand, here a device's key. */
export const ACCUMULATOR_LOAD = 0x7a;

/** `0x6C`: the operand saved in the remote's settings store under the accumulator's key. */
export const STORE_SAVE = 0x6c;

/** Bit 15 of a saved value: the inter device table rather than the power on one. */
export const INTER_DEVICE_SAVED = 0x8000;

/** `0x0F` with `0xFF40` or `0xFF41`: the accumulator takes the store's value under its key, from either table. */
export const STORE_READ = 0x0f;
export const STORE_READ_POWER_ON = 0xff40;
export const STORE_READ_INTER_DEVICE = 0xff41;

/** What the store answers for a key it does not hold, section 303. */
export const STORE_ABSENT = 0xfefd;

/** `0x07 0xFFF3` clears the store's marks, and `0x07 0xFFF2` erases every slot no read marked since, section 303. */
export const STORE_CLEAR_MARKS = { opcode: 0x07, operand: 0xfff3 } as const;
export const STORE_SWEEP = { opcode: 0x07, operand: 0xfff2 } as const;

/** `0x1F` band `0xED`: the state variable the low byte names takes the accumulator. */
export const VARIABLE_FROM_ACCUMULATOR = 0xed;

/** `0x70` form 1 on a variable: the condition is the accumulator differing from it, which the next call consumes. */
const DIFFERS_FROM = 0x0100;
const ACCUMULATOR_COMPARE = 0x70;

/** A default delay variable's stated maximum, as the compiler writes it, `statetables.ts`. */
const DEFAULT_DELAY_MAX = 254;

/** Which of a device's two delays. */
export type DelayKind = 'power on' | 'inter device';

/**
 * **The key a device's delays are saved under**, from its identifier, section 360: the last five decimal digits, or the
 * last four where five would exceed 65535, on 290 of 290 restore leaves over 23 compiles. 44063548 gives 63548 and
 * 92595307 gives 5307.
 */
export function delaySaveKey(identifier: number): number {
  const five = identifier % 100_000;
  return five > 0xffff ? identifier % 10_000 : five;
}

/** One delay's save record, read off a configuration, `fourSlotDelaySaves`. */
export interface DelaySaveRead {
  /** The device identifier the delay's variable is named by, `PowerOnDelay_<identifier>`. */
  readonly identifier: number;
  readonly kind: DelayKind;
  /** The delay's state variable, and the base slot 14 record its value is mapped through to save it. */
  readonly variable: number;
  readonly record: number;
  /** The key every case saves under. */
  readonly key: number;
}

/** The variable's kind from its label, or undefined for a label that is no device delay's. */
function delayOfLabel(label: string): { kind: DelayKind; identifier: number } | undefined {
  const match = /^(PowerOnDelay|InterDeviceDelay)_([0-9]+)$/.exec(label);
  if (match === null) return undefined;
  return { kind: match[1] === 'PowerOnDelay' ? 'power on' : 'inter device', identifier: Number(match[2]) };
}

/** The values a delay's save record has a case for, in the delay tables' own case order. */
export function delayValues(kind: DelayKind): readonly number[] {
  return kind === 'power on' ? POWER_ON_DELAY_VALUES : INTER_DEVICE_DELAY_VALUES;
}

/**
 * **Every delay's save record in a Harmony 600, 650 or 700 configuration**, read by structure: a base slot 14 record
 * whose cases are exactly a delay's values in the delay tables' order, each calling a list `[0x7A key, 0x6C value]`
 * with one key throughout, bit 15 of every value set for an inter device delay and of none for a power on delay;
 * joined to the delay variable whose identifier gives that key, `delaySaveKey`, and whose kind the flag names. The
 * join is by the key and not by a list mapping the variable through the record, since the record is reached by the
 * menu's lists, which the restore does not need. A record no variable joins is left out.
 */
export function fourSlotDelaySaves(c: Container): DelaySaveRead[] {

  const lists = c.actionLists() ?? [];
  const found = new Map<string, number>();

  (valueMaps(c) ?? []).forEach((map, record) => {
    if (map.ranges.length > 0 || map.entries.length === 0) return;
    const kind: DelayKind = map.entries.length === POWER_ON_DELAY_VALUES.length ? 'power on' : 'inter device';
    if (map.entries.map(([value]) => value).join() !== delayValues(kind).join()) return;
    const flag = kind === 'inter device' ? INTER_DEVICE_SAVED : 0;
    let key: number | undefined;
    const saves = map.entries.every(([value, at]) => {
      const queued = caseQueued(c, at);
      const body = queued?.opcode === ACTION_LIST_INDEX_OPCODE ? lists[queued.operand] : undefined;
      const [load, save] = body ?? [];
      if (body?.length !== 2 || load?.opcode !== ACCUMULATOR_LOAD || save?.opcode !== STORE_SAVE) return false;
      if (save.operand !== (value | flag) || (key !== undefined && key !== load.operand)) return false;
      key = load.operand;
      return true;
    });
    if (saves && key !== undefined) found.set(`${key} ${kind}`, record);
  });

  const out: DelaySaveRead[] = [];
  for (const variable of stateVariables(c)) {
    const delay = delayOfLabel(variable.label);
    const key = delay === undefined ? undefined : delaySaveKey(delay.identifier);
    const record = delay === undefined ? undefined : found.get(`${key} ${delay.kind}`);
    if (delay === undefined || key === undefined || record === undefined) continue;
    out.push({
      identifier: delay.identifier,
      kind: delay.kind,
      variable: variable.index,
      record,
      key,
    });
  }

  return out;

}

/** One delay the restore reads back, `fourSlotDelayRestore`. */
export interface DelayRestoreRead {
  readonly key: number;
  readonly kind: DelayKind;
  /** The variable the saved value goes into. */
  readonly variable: number;
}

/** The restore as read off a configuration: the list the start calls, the temporary, and each delay in its order. */
export interface DelayRestore {
  readonly list: number;
  readonly temporary: number;
  readonly delays: readonly DelayRestoreRead[];
}

/**
 * **The restore of saved delays in a Harmony 600, 650 or 700 configuration**, `start.reset`, read by structure off the
 * list the wiring's start calls: undefined where the start calls none, and refused where the list or a chain under it
 * is not the shape the module header states, or the chains do not share one temporary.
 */
export function fourSlotDelayRestore(c: Container): DelayRestore | undefined {

  const wiring = describeWiring(takeApart(c));
  const list = wiring.settings.delayRestore ? wiring.lists['start.reset'] : undefined;
  if (list === undefined) return undefined;
  const lists = c.actionLists() ?? [];
  const body = lists[list] ?? [];
  const same = (one: Instruction | undefined, want: { opcode: number; operand: number }): boolean =>
    one?.opcode === want.opcode && one.operand === want.operand;
  if (body.length < 2 || !same(body[0], STORE_CLEAR_MARKS) || !same(body.at(-1), STORE_SWEEP)) {
    throw new ComposeError(`the restore, list ${list}, is not bracketed by the store's clear and sweep`);
  }

  let temporary: number | undefined;
  const delays = body.slice(1, -1).map((call): DelayRestoreRead => {
    const chain = readChain(lists, call);
    if (chain === undefined) throw new ComposeError(`the restore's call of list ${call.operand} is not a chain of four lists reading one delay`);
    if (temporary !== undefined && temporary !== chain.temporary) throw new ComposeError('the restore\'s chains read into different temporaries');
    temporary = chain.temporary;
    return chain.delay;
  });
  if (temporary === undefined && delays.length > 0) throw new ComposeError('the restore names no temporary');

  return { list, temporary: temporary ?? -1, delays };

}

/** One chain of the restore from the call that starts it, or undefined where it is not the module header's shape. */
function readChain(
  lists: readonly (readonly Instruction[])[],
  call: Instruction,
): { delay: DelayRestoreRead; temporary: number } | undefined {

  const at = (one: Instruction | undefined): readonly Instruction[] | undefined =>
    one?.opcode === ACTION_LIST_INDEX_OPCODE ? lists[one.operand] : undefined;
  const read = (one: readonly Instruction[] | undefined, length: number) => {
    const [load, from, store] = one ?? [];
    if (one?.length !== length || load?.opcode !== ACCUMULATOR_LOAD || from?.opcode !== STORE_READ) return undefined;
    if (from.operand !== STORE_READ_POWER_ON && from.operand !== STORE_READ_INTER_DEVICE) return undefined;
    if (store?.opcode !== STATE_BAND || store.operand >> 8 !== VARIABLE_FROM_ACCUMULATOR) return undefined;
    return { key: load.operand, table: from.operand, variable: store.operand & 0xff };
  };

  const first = at(call);
  const probe = read(first, 4);
  const absent = at(first?.[3]);
  const compare = at(absent?.[1]);
  const final = read(at(compare?.[1]), 3);
  if (probe === undefined || absent?.length !== 2 || compare?.length !== 2 || final === undefined) return undefined;
  if (absent[0]?.opcode !== ACCUMULATOR_LOAD || absent[0].operand !== STORE_ABSENT) return undefined;
  if (compare[0]?.opcode !== ACCUMULATOR_COMPARE || compare[0].operand !== (DIFFERS_FROM | probe.variable)) return undefined;
  if (final.key !== probe.key || final.table !== probe.table) return undefined;

  return {
    delay: {
      key: probe.key,
      kind: probe.table === STORE_READ_POWER_ON ? 'power on' : 'inter device',
      variable: final.variable,
    },
    temporary: probe.variable,
  };

}

/** A device of the document whose delays the remote's delay fixing reaches, by its identifier. */
export interface DelayFixingDevice {
  /** The identifier the device's delay variables are named by, `fourSlotIdentifier`. */
  readonly identifier: number;
  /** The device's name in the document, which the menu shows. */
  readonly name: string;
}

/** One device's delays as `withFourSlotDelaySaves` built them. */
export interface BuiltDeviceDelays {
  readonly identifier: number;
  readonly name: string;
  readonly key: number;
  readonly powerOn: BuiltDelay;
  readonly interDevice: BuiltDelay;
}

/** One delay as built: its variable, its default's, and its save record. */
export interface BuiltDelay {
  readonly variable: number;
  readonly defaultVariable: number;
  readonly record: number;
}

/** What `withFourSlotDelaySaves` built. */
export interface BuiltDelaySaves {
  readonly devices: readonly BuiltDeviceDelays[];
  /** The temporary the restore reads each slot into first, which the menu's rounding uses too. */
  readonly temporary: number;
  /** The restore, `start.reset`. */
  readonly restore: number;
}

/**
 * **The save records, the defaults and the restore, built onto a configuration of ours**, as Logitech's compiler
 * builds them on the Harmony 600, 650 and 700, `fourSlotDelaySaves` and `fourSlotDelayRestore` reading them back:
 *
 * * per device, its two default variables holding the delays the configuration states, and a save record per delay,
 *   one list per case, `[0x7A key, 0x6C value]`, under `delaySaveKey`'s key;
 * * a temporary the restore reads into, unnamed;
 * * the restore, a chain of four lists per delay, power on first, the devices in ascending identifier as on 20 of 23
 *   compiles, bracketed by the store's clear and sweep; and the wiring built again with `delayRestore` naming it, so
 *   the start calls it between the boot list and the idle entry and the wiring's own check holds it.
 *
 * A device whose delay variables the configuration does not hold is refused, as is a key two devices would share.
 * Nothing here saves a value: the save records are reached by the menu's Done and "Set to default", both key presses.
 * On a remote with nothing saved the restore reads nothing back, and the sweep erases every slot it did not read, so
 * a value saved under a key no device of this configuration holds is gone after the first start.
 */
export function withFourSlotDelaySaves(
  c: Container,
  devices: readonly DelayFixingDevice[],
): { container: Container; built: BuiltDelaySaves } {

  const byIdentifier = new Map<number, Map<DelayKind, number>>();
  for (const variable of stateVariables(c)) {
    const delay = delayOfLabel(variable.label);
    if (delay === undefined) continue;
    const kinds = byIdentifier.get(delay.identifier) ?? new Map<DelayKind, number>();
    kinds.set(delay.kind, variable.index);
    byIdentifier.set(delay.identifier, kinds);
  }
  const ordered = [...devices].sort((a, b) => a.identifier - b.identifier);
  const keys = new Set<number>();
  for (const device of ordered) {
    const key = delaySaveKey(device.identifier);
    if (keys.has(key)) throw new ComposeError(`two devices save their delays under key ${key}`);
    keys.add(key);
    const kinds = byIdentifier.get(device.identifier);
    if (kinds?.get('power on') === undefined || kinds.get('inter device') === undefined) {
      throw new ComposeError(`the configuration holds no delay variables for the ${device.name}, identifier ${device.identifier}`);
    }
  }

  // The defaults, the configuration's own values, and the temporary.
  let current = c;
  const firstOf = (variable: number): number => {
    const record = (stateVariables(current).find((one) => one.index === variable))?.record;
    if (record === undefined) throw new ComposeError(`variable ${variable} has no record`);
    return record.first;
  };
  const defaults = new Map<number, { powerOn: number; interDevice: number }>();
  for (const device of ordered) {
    const kinds = byIdentifier.get(device.identifier) as Map<DelayKind, number>;
    const powerOn = appendWideVariable(
      current,
      `DefaultPowerOnDelay_${device.identifier}_${DEFAULT_DELAY_MAX + 1}`,
      firstOf(kinds.get('power on') as number),
      DEFAULT_DELAY_MAX,
    );
    current = parse(powerOn.bytes);
    const interDevice = appendWideVariable(
      current,
      `DefaultInterDeviceDelay_${device.identifier}_${DEFAULT_DELAY_MAX + 1}`,
      firstOf(kinds.get('inter device') as number),
      DEFAULT_DELAY_MAX,
    );
    current = parse(interDevice.bytes);
    defaults.set(device.identifier, { powerOn: powerOn.variable, interDevice: interDevice.variable });
  }
  const temporary = appendWideVariable(current, undefined, 0, DELAY_MAX);
  current = parse(temporary.bytes);

  // The save lists, every device's two delays in turn, then a record per delay naming them.
  const saveLists: (readonly [number, number])[][] = [];
  const firstSave = new Map<string, number>();
  for (const device of ordered) {
    const key = delaySaveKey(device.identifier);
    for (const kind of ['power on', 'inter device'] as const) {
      firstSave.set(`${device.identifier} ${kind}`, saveLists.length);
      const flag = kind === 'inter device' ? INTER_DEVICE_SAVED : 0;
      for (const value of delayValues(kind)) saveLists.push([[key, ACCUMULATOR_LOAD], [value | flag, STORE_SAVE]]);
    }
  }
  const saves = appendActionLists(current, saveLists);
  current = parse(saves.bytes);
  const records = new Map<string, number>();
  for (const device of ordered) {
    for (const kind of ['power on', 'inter device'] as const) {
      const from = saves.first + (firstSave.get(`${device.identifier} ${kind}`) as number);
      const values = delayValues(kind);
      const record = appendValueMap(current, values, values.map((_, k) => caseProgram(ACTION_LIST_INDEX_OPCODE, from + k)));
      current = parse(record.bytes);
      records.set(`${device.identifier} ${kind}`, record.table);
    }
  }

  // The restore: four lists a delay, then the list the start calls, all appended in one go at known indices.
  const firstList = current.actionLists()?.length;
  if (firstList === undefined) throw new ComposeError('base slot 10 does not read');
  const bodies: (readonly [number, number])[][] = [];
  const add = (body: (readonly [number, number])[]): number => firstList + bodies.push(body) - 1;
  const calls: number[] = [];
  for (const device of ordered) {
    const key = delaySaveKey(device.identifier);
    const kinds = byIdentifier.get(device.identifier) as Map<DelayKind, number>;
    for (const kind of ['power on', 'inter device'] as const) {
      const table = kind === 'power on' ? STORE_READ_POWER_ON : STORE_READ_INTER_DEVICE;
      const variable = kinds.get(kind) as number;
      // Appended last to first, so each list names the next by an index already known.
      const final = add([[key, ACCUMULATOR_LOAD], [table, STORE_READ], [(VARIABLE_FROM_ACCUMULATOR << 8) | variable, STATE_BAND]]);
      const compare = add([[DIFFERS_FROM | temporary.variable, ACCUMULATOR_COMPARE], [final, ACTION_LIST_INDEX_OPCODE]]);
      const absent = add([[STORE_ABSENT, ACCUMULATOR_LOAD], [compare, ACTION_LIST_INDEX_OPCODE]]);
      calls.push(add([
        [key, ACCUMULATOR_LOAD],
        [table, STORE_READ],
        [(VARIABLE_FROM_ACCUMULATOR << 8) | temporary.variable, STATE_BAND],
        [absent, ACTION_LIST_INDEX_OPCODE],
      ]));
    }
  }
  const restore = add([
    [STORE_CLEAR_MARKS.operand, STORE_CLEAR_MARKS.opcode],
    ...calls.map((one) => [one, ACTION_LIST_INDEX_OPCODE] as const),
    [STORE_SWEEP.operand, STORE_SWEEP.opcode],
  ]);
  const appended = appendActionLists(current, bodies);
  if (appended.first !== firstList) throw new ComposeError(`the restore went in at ${appended.first} and not after the table's last`);

  // The wiring built again with the restore, so the start calls it.
  const laid = takeApart(parse(appended.bytes));
  const now = describeWiring(laid);
  const wired = buildWiring({
    ...now,
    settings: {
      ...now.settings,
      delayRestore: true,
    },
    lists: {
      ...now.lists,
      'start.reset': restore,
    },
  });
  const container = parse(layOutContainer(withWiring(laid, wired)).bytes);

  return {
    container,
    built: {
      devices: ordered.map((device) => {
        const kinds = byIdentifier.get(device.identifier) as Map<DelayKind, number>;
        const own = defaults.get(device.identifier) as { powerOn: number; interDevice: number };
        return {
          identifier: device.identifier,
          name: device.name,
          key: delaySaveKey(device.identifier),
          powerOn: {
            variable: kinds.get('power on') as number,
            defaultVariable: own.powerOn,
            record: records.get(`${device.identifier} power on`) as number,
          },
          interDevice: {
            variable: kinds.get('inter device') as number,
            defaultVariable: own.interDevice,
            record: records.get(`${device.identifier} inter device`) as number,
          },
        };
      }),
      temporary: temporary.variable,
      restore,
    },
  };

}
