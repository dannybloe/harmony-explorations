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
 */
import { type Container, type Instruction, parse } from '../../container/gspm.ts';
import { ACTION_LIST_INDEX_OPCODE } from '../../container/sections.ts';
import { STATE_BAND } from '../../container/actions.ts';
import { valueMaps } from '../../container/valuemap.ts';
import { INTER_DEVICE_DELAY_VALUES, POWER_ON_DELAY_VALUES } from '../../inventory/power.ts';
import { stateVariables } from '../../inventory/statevariables.ts';
import { activityBindings, caseQueued } from '../../inventory/activities.ts';
import { appendActionLists, appendValueMap, ComposeError } from '../../shared/core.ts';
import { caseProgram } from '../../shared/menus.ts';
import { layOutContainer, takeApart } from '../../assembly/frame.ts';
import { withWiring } from '../../assembly/wiringparts.ts';
import { buildWiring, describeWiring } from './wiring.ts';
import { appendWideVariable, fourSlotIdentifier } from './sends.ts';
import { deviceNumbers, type Recipe, type RecipeDevice } from '../../recipe/recipe.ts';
import type { DeviceId, SavedDelayFound } from '../../recipe/toolkit.ts';
import { DELAY_MAX } from './statetables.ts';
import { handlerSets, modeRecords, modeTable, taggedList } from '../../container/sections.ts';
import { POP_MODE, PUSH_MODE } from '../../container/actions.ts';
import { archSlot } from '../../container/slots.ts';
import { Writer } from '../../container/emit.ts';
import {
  BYTE_REGISTER_LOAD,
  ENTER_MODE,
  MAP_VALUE_OPCODE,
  RUN_SCREEN_PROGRAM,
  SCAN_CODE_MASK,
} from '../../inventory/instructions.ts';
import { tagSlotOrder } from '../../inventory/compilerorder.ts';
import { type ModeProgram } from '../../shared/modes.ts';
import { codesFor, textWidth } from '../../shared/spelling.ts';
import { longestCut, noteCutName } from '../../shared/cutnames.ts';
import { type MenuPart } from '../../compose/screenparts.ts';
import { characterMap } from '../../screens/text.ts';
import { type FontSet, fontSets } from '../../screens/font.ts';
import {
  SCREEN_JUMP,
  SCREEN_SELECT_FONT,
  SCREEN_SWITCH_WIDE,
  SCREEN_TABLE_SLOT,
  SCREEN_TEXT_INLINE,
} from '../../screens/screen.ts';
import { type ContainerPiece } from '../../assembly/frame.ts';
import { appendModeWithLook, type CarriedLook, type LookCarrier, readLook } from './carry.ts';
import {
  helpProgram,
  helpProgramWith,
  HELP_HOLD_TAG,
  idleEntry,
  QUESTION_BOTTOM_Y,
  QUESTION_LINES,
  QUESTION_STEP,
  questionLines,
  withHandlerEntry,
} from './help.ts';
import { frameBackground, ourStateColours, stateLookOf, withStateLook } from './statelook.ts';
import { FOUR_SLOT_CHOICES } from './choices.ts';
import {
  bottomWord,
  DEVICE_MODE_PROGRAM_TAG,
  DEVICE_PAGE_BACK_Y,
  DEVICE_PAGE_BOTTOM_BAR_AT,
  DEVICE_PAGE_TOP_BAR_AT,
  fourSlotLabelLines,
  type KeyMapEntry,
  OUR_TITLE_XY,
  smallerLabelFonts,
} from './chrome.ts';
import {
  FOUR_SLOT_ITEMS,
  FOUR_SLOT_LABEL_Y,
  FOUR_SLOT_LEFT_X,
  FOUR_SLOT_RIGHT_END,
  FOUR_SLOT_ROWS,
  FOUR_SLOT_SCREEN_WIDTH,
} from './geometry.ts';
import {
  FOUR_SLOT_MAX_PAGES,
  type FourSlotMenuChrome,
  type FourSlotMenuPageContent,
  fourSlotMenuChrome,
  fourSlotPageList,
  idleDeviceList,
  menuPageContent,
  menuPageListBytes,
  menuPageParts,
} from './menus.ts';
import { FOUR_SLOT_WORDS } from './words.ts';
import { arch14Starts } from './start.ts';
import { buildScreenTexts, describeScreenTexts, withScreenTexts } from './screentexts.ts';
import { idleScreenChrome } from './activityscreen.ts';
import { TWO_LINE_RISE } from './devicemode.ts';
import { RUNNABLE_SCREEN_PROGRAMS } from './backgrounds.ts';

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

/** What the store answers for a key it does not hold. */
export const STORE_ABSENT = 0xfefd;

/** `0x07 0xFFF3` clears the store's marks, and `0x07 0xFFF2` erases every slot no read marked since. */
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
 * **The key a device's delays are saved under**, from its identifier: the last five decimal digits, or the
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
 * **How many state variables the delay fixing adds for `devices` devices**: `withFourSlotDelaySaves`' two defaults a
 * device and its temporary, and `withFourSlotDelayMenu`'s two working values where there is a device to fix. Asked by the
 * count of the variables a build will use, `variablecount.ts`; the build's count is held to it on the reference setups.
 */
export function fourSlotDelayFixingVariables(devices: number): number {
  return 2 * devices + 1 + (devices > 0 ? 2 : 0);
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

/*
 * ---- Help held: the delay fixing menu ----
 */

/** `0x07` with `0xFFF5`: pop the interpreter stack and mark its slot empty, so a later pop goes nowhere. */
export const POP_AND_DROP = { opcode: 0x07, operand: 0xfff5 } as const;

/** `0x07` with `0xFFF7`, which every step of "-" and "+" ends with: the screen drawn again, the value with it. */
const REDRAW = { opcode: 0x07, operand: 0xfff7 } as const;

/** `0x1F` band `0xEF`: the accumulator takes the state variable the low byte names. */
export const ACCUMULATOR_FROM_VARIABLE = 0xef;

/** `0x79`: the operand added to the accumulator, in sixteen bits, so `0xFFF6` takes 10 off. */
const ACCUMULATOR_ADD = 0x79;

/** `0x6E`: the accumulator modulo the operand. */
const ACCUMULATOR_MODULO = 0x6e;

/** `0x70` and `0x71` forms: the accumulator, or the byte register, against a variable. */
const LESS_THAN = 0x0300;
const GREATER_THAN = 0x0200;
const SUBTRACTED_FROM = 0x0700;
const BYTE_REGISTER_COMPARE = 0x71;

/** A delay's bounds and step on its screen, as Logitech's "-" and "+" load them, `compiler.md`. */
const POWER_ON_STEP = { low: 10, high: 450, step: 10 } as const;
const INTER_DEVICE_STEP = { low: 0, high: 20, step: 5 } as const;

/** The keys every screen of the menu binds as Logitech's do: Help's release and the activity keys pop and drop. */
const DROPPED_TAGS: readonly number[] = [0x43, 0x81, 0x85, 0x84, 0x87];

/** All Off's press, scan 6, which leaves the menu for the idle entry. */
export const ALL_OFF_TAG = 0x86;

/** The key under the screen, scan 25. */
const UNDER_SCREEN_TAG = 0x99;

/** The lower corners beside the screen, scans 9 and 34: No and Yes, "-" and "+", and OK. */
const LOWER_LEFT_TAG = 0x89;
const LOWER_RIGHT_TAG = 0xa2;

/**
 * The two shared slots the menu's screens meet, in the order Logitech's compile of the Harmony 650 read stores them on
 * every screen of the menu: Help's repeat before Help's release, and the corner program's tag before All Off.
 */
export const MENU_TAG_TIES: ReadonlyMap<string, readonly [number, number]> = new Map([
  ['135,195', [0xc3, 0x87] as const],
  ['45,134', [0x2d, 0x86] as const],
]);

/** The screens one device of the menu takes, in the order their modes are numbered. */
interface DeviceModes {
  readonly screen: number;
  readonly choice: number;
  readonly powerOn: number;
  readonly interDevice: number;
  readonly defaulted: number;
}

/** What `withFourSlotDelayMenu` built. */
export interface BuiltDelayMenu {
  /** The confirmation Help held opens, and the picker its Yes opens. */
  readonly confirm: number;
  readonly picker: number;
  /**
   * Per device, in the saves' order, its five screens, and the two lists that open its delay screens, each copying the
   * delay into the working value before it enters, which All Off's offer opens too, `fixoffer.ts`.
   */
  readonly devices: readonly (DeviceModes & {
    readonly identifier: number;
    readonly name: string;
    readonly into: { readonly powerOn: number; readonly interDevice: number };
  })[];
  /** The list Help's repeat calls, in the idle entry and in every activity's key map. */
  readonly hold: number;
  /** The working values a delay screen changes, and the base slot 11 programs that draw them. */
  readonly working: { readonly powerOn: number; readonly interDevice: number };
  readonly programs: { readonly powerOn: number; readonly interDevice: number };
}

/**
 * **Help held, the delay fixing menu, built onto a configuration of ours** with the save records and the restore
 * `withFourSlotDelaySaves` built, as Logitech's compiler builds it on the Harmony 600, 650 and 700 and drawn in our look,
 * `reference/architectures/harmony-600-650-700/compiler.md`, "Help held: the delay fixing menu":
 *
 * * **Help's repeat**, in the idle entry and in every activity's key map, calls one list pushing the current mode and
 *   entering the confirmation; the wiring is built again with `delayFixing`, so the idle entry is the wiring's;
 * * **the confirmation**, "Delay Fixing", No and the key under the screen going back where Help was held, Yes opening
 *   the picker, a corner per device paged as a device list;
 * * **five screens a device**: its own, "Set to default" and "Change Delay"; the choice of delay; the two delay screens,
 *   "-" and "+" stepping a working value by 10 within 10 to 450 or by 5 within 0 to 20, rounding a value off the step
 *   first, and Done copying it into the delay's variable and saving it through the delay's save record; and the screen
 *   "Set to default" ends on, after it copies both defaults back and saves both;
 * * **every key a screen does not use** as Logitech's: Help's release and the activity keys pop the interpreter stack
 *   and drop the slot, Help's repeat does nothing, and All Off pops and selects the idle entry;
 * * **two base slot 11 programs** drawing the working values, a case per value, which the delay screens queue.
 *
 * Where it differs, by choice: "Set to default" copies a default through the accumulator, `0x1F` bands `0xEF` and
 * `0xED`, where Logitech's compiler copies it through the byte register, bands `0xF0` and `0xEE`, since a power on delay
 * may be up to 450 tenths and the byte register's width is not read; the screens draw our words in our look, over the
 * idle state's background and corner program; and the lists two screens' keys share are one list each.
 *
 * A configuration with no device gets no menu, Help's repeat staying unbound.
 */
export function withFourSlotDelayMenu(
  c: Container,
  saves: BuiltDelaySaves,
): { container: Container; built: BuiltDelayMenu | undefined } {

  if (saves.devices.length === 0) return { container: c, built: undefined };
  const idle = idleEntry(c);
  if (idle === undefined) throw new ComposeError('the configuration has no one idle entry to leave the delay fixing menu for');
  for (const device of saves.devices) {
    for (const delay of [device.powerOn, device.interDevice]) {
      if (delay.record > 0xff || delay.variable > 0xff) throw new ComposeError(`the ${device.name}'s save record ${delay.record} is past what a map names`);
    }
  }

  // The working values, unnamed as Logitech's compiler leaves them: the power on delay's up to 450, the inter device
  // delay's up to 20, both two bytes since a variable appended goes in among the wide ones.
  let current = c;
  const powerWorking = appendWideVariable(current, undefined, 0, POWER_ON_STEP.high);
  current = parse(powerWorking.bytes);
  const interWorking = appendWideVariable(current, undefined, 0, DELAY_MAX);
  current = parse(interWorking.bytes);
  const working = { powerOn: powerWorking.variable, interDevice: interWorking.variable };

  // The look of the state with no activity running, which the menu's screens are drawn over.
  const colour = ourStateColours(current).idle ?? FOUR_SLOT_CHOICES.stateColours.idle;
  current = withStateLook(current, colour);
  const look = stateLookOf(current, colour);
  if (look === undefined) throw new ComposeError('the look of the state with no activity running was not added');

  // The two programs drawing a working value, a case per value.
  const programs = {
    powerOn: 0,
    interDevice: 0,
  };
  const valued = withValuePrograms(current, working);
  current = valued.container;
  programs.powerOn = valued.powerOn;
  programs.interDevice = valued.interDevice;

  // The modes, numbered before anything moves: the confirmation, the picker, then five a device.
  const table = modeTable(current);
  if (table === undefined) throw new ComposeError('base slot 6 states no table');
  const confirm = table.addresses.length;
  const picker = confirm + 1;
  const modesOf = (k: number): DeviceModes => {
    const at = picker + 1 + 5 * k;
    return {
      screen: at,
      choice: at + 1,
      powerOn: at + 2,
      interDevice: at + 3,
      defaulted: at + 4,
    };
  };

  // The lists, each reserved before it is written so a list names one written after it.
  const firstList = current.actionLists()?.length;
  if (firstList === undefined) throw new ComposeError('base slot 10 does not read');
  const bodies: (readonly [number, number])[][] = [];
  const reserve = (): number => firstList + bodies.push([]) - 1;
  const write = (list: number, body: (readonly [number, number])[]): number => {
    bodies[list - firstList] = body;
    return list;
  };
  const add = (body: (readonly [number, number])[]): number => write(reserve(), body);
  const call = (list: number): readonly [number, number] => [list, ACTION_LIST_INDEX_OPCODE];
  const enter = (mode: number): readonly [number, number] => [mode, ENTER_MODE];
  const plain = (one: { readonly opcode: number; readonly operand: number }): readonly [number, number] => [one.operand, one.opcode];
  const load = (variable: number): readonly [number, number] => [(ACCUMULATOR_FROM_VARIABLE << 8) | variable, STATE_BAND];
  const store = (variable: number): readonly [number, number] => [(VARIABLE_FROM_ACCUMULATOR << 8) | variable, STATE_BAND];
  const copy = (from: number, to: number): number => add([load(from), store(to)]);

  // Shared by every screen and device: leaving for the idle entry, and Help's repeat opening the confirmation.
  const exitAll = add([plain(POP_AND_DROP), [0xff00 | idle, STATE_BAND]]);
  const hold = add([plain(PUSH_MODE), enter(confirm)]);

  // "-" and "+", on the working values, as Logitech's compiler writes them: a guarded call, the value rounded down to
  // the step through the temporary, then the step taken or added, the screen drawn again.
  const subtract = add([[SUBTRACTED_FROM | saves.temporary, ACCUMULATOR_COMPARE], [0, 0]]);
  const rounding = (variable: number, step: number): number => add([
    load(variable),
    store(saves.temporary),
    load(variable),
    [step, ACCUMULATOR_MODULO],
    call(subtract),
    [0, ACCUMULATOR_LOAD],
    load(saves.temporary),
    store(variable),
  ]);
  const stepped = (variable: number, amount: number): number => add([load(variable), [amount & 0xffff, ACCUMULATOR_ADD], store(variable)]);
  const guard = (bound: readonly [number, number], compare: readonly [number, number], then: number): number => {
    const test = add([compare, call(then)]);
    return add([bound, call(test)]);
  };
  const keys = (variable: number, range: { low: number; high: number; step: number }, byte: boolean) => {
    const bound = (value: number): readonly [number, number] => (byte ? [(BYTE_REGISTER_LOAD << 8) | value, STATE_BAND] : [value, ACCUMULATOR_LOAD]);
    const compare = (form: number): readonly [number, number] => [form | variable, byte ? BYTE_REGISTER_COMPARE : ACCUMULATOR_COMPARE];
    const round = rounding(variable, range.step);
    const less = guard(bound(range.low), compare(DIFFERS_FROM), stepped(variable, -range.step));
    const more = stepped(variable, range.step);
    return {
      less: guard(bound(range.low), compare(LESS_THAN), add([call(round), call(less), plain(REDRAW)])),
      more: guard(bound(range.high), compare(GREATER_THAN), add([call(round), call(more), plain(REDRAW)])),
    };
  };
  const powerKeys = keys(working.powerOn, POWER_ON_STEP, false);
  const interKeys = keys(working.interDevice, INTER_DEVICE_STEP, true);

  // Per device: into a delay screen, Done, and "Set to default".
  const deviceLists = saves.devices.map((device, k) => {
    const modes = modesOf(k);
    const save = (delay: BuiltDelay): number => add([[(delay.record << 8) | delay.variable, MAP_VALUE_OPCODE]]);
    const savePower = save(device.powerOn);
    const saveInter = save(device.interDevice);
    const defaults = add([
      call(add([call(copy(device.powerOn.defaultVariable, device.powerOn.variable)), call(copy(device.interDevice.defaultVariable, device.interDevice.variable))])),
      call(add([call(savePower), call(saveInter)])),
    ]);
    return {
      toPower: add([call(copy(device.powerOn.variable, working.powerOn)), enter(modes.powerOn)]),
      toInter: add([call(copy(device.interDevice.variable, working.interDevice)), enter(modes.interDevice)]),
      donePower: add([call(copy(working.powerOn, device.powerOn.variable)), call(savePower), enter(modes.choice)]),
      doneInter: add([call(copy(working.interDevice, device.interDevice.variable)), call(saveInter), enter(modes.choice)]),
      setDefault: add([call(defaults), enter(modes.defaulted)]),
    };
  });

  const appended = appendActionLists(current, bodies);
  if (appended.first !== firstList) throw new ComposeError(`the menu's lists went in at ${appended.first} and not after the table's last`);
  current = parse(appended.bytes);

  // The keys every screen binds, in the order Logitech's compiles store them on these screens: the hash's, with Help's
  // repeat before Help's release where the two share a slot, as on every screen of the menu read.
  const ownOf = (entries: readonly KeyMapEntry[]): KeyMapEntry[] => {
    const all: KeyMapEntry[] = [
      ...DROPPED_TAGS.map((tag) => ({ tag, ...POP_AND_DROP })),
      { tag: HELP_HOLD_TAG, operand: 0, opcode: 0 },
      ...entries,
    ];
    return tagSlotOrder(all.map((one) => one.tag), MENU_TAG_TIES).map((tag) => all.find((one) => one.tag === tag) as KeyMapEntry);
  };
  const leaving: KeyMapEntry = { tag: ALL_OFF_TAG, operand: exitAll, opcode: ACTION_LIST_INDEX_OPCODE };
  const toMode = (tag: number, mode: number): KeyMapEntry => ({ tag, operand: mode, opcode: ENTER_MODE });
  const toList = (tag: number, list: number): KeyMapEntry => ({ tag, operand: list, opcode: ACTION_LIST_INDEX_OPCODE });
  const scan = (tag: number): number => tag & SCAN_CODE_MASK;
  const [upper, lower] = FOUR_SLOT_ROWS as readonly [readonly number[], readonly number[]];
  const rows = (top: { list: number } | { mode: number }, bottom: { list: number } | { mode: number }): Uint8Array => menuPageListBytes([
    ...upper.map((one) => ({ scan: one, ...top })),
    ...lower.map((one) => ({ scan: one, ...bottom })),
  ]);
  const frame = { colour, corner: look.corner };

  // The menu's look, read off the configuration at its first screen and carried from screen to screen,
  // `appendModeWithLook`, the picker included, which is drawn another way but has to be carried past.
  const carrier = delayMenuCarrier(frame);
  let carried: CarriedLook<DelayMenuLook> | undefined;
  const place = (
    mode: number,
    own: readonly KeyMapEntry[],
    lists: readonly Uint8Array[],
    programsFor: (look: DelayMenuLook, homes: ReadonlyMap<string, number>, here: Container) => ModeProgram[],
  ): void => {
    const placed = appendModeWithLook(
      current,
      carried,
      carrier,
      mode,
      own,
      lists,
      programsFor,
    );
    current = placed.container;
    carried = placed.carried;
  };
  const drawn = (words: ScreenWords) => (menu: DelayMenuLook, homes: ReadonlyMap<string, number>): ModeProgram[] => [
    helpProgramWith(homes, screenPartsWith(menu.screen, frame, words)),
  ];

  // The confirmation and the picker.
  place(
    confirm,
    ownOf([{ tag: UNDER_SCREEN_TAG, ...POP_MODE }, leaving]),
    [menuPageListBytes([{ scan: scan(LOWER_LEFT_TAG), ...POP_MODE }, { scan: scan(LOWER_RIGHT_TAG), mode: picker }])],
    drawn({
      title: FOUR_SLOT_WORDS.delayFixingTitle,
      lines: FOUR_SLOT_WORDS.delayFixingAsk,
      left: FOUR_SLOT_WORDS.helpNo,
      right: FOUR_SLOT_WORDS.helpYes,
      bottom: FOUR_SLOT_WORDS.delayExit,
    }),
  );
  const pages = pickerPages(current, saves.devices.map((one) => one.name), frame);
  place(
    picker,
    ownOf([{ tag: UNDER_SCREEN_TAG, ...POP_MODE }, { tag: ALL_OFF_TAG, ...POP_AND_DROP }]),
    pages.map((names, p) => fourSlotPageList(names.map((_, k) => ({ mode: modesOf(4 * p + k).screen })))),
    (_look, _homes, here) => pickerPrograms(here, pages, frame),
  );

  // Five screens a device.
  saves.devices.forEach((device, k) => {

    const modes = modesOf(k);
    const lists = deviceLists[k] as (typeof deviceLists)[number];
    place(
      modes.screen,
      ownOf([toMode(UNDER_SCREEN_TAG, picker), leaving]),
      [rows({ list: lists.setDefault }, { mode: modes.choice })],
      (menu, homes) => [helpProgramWith(homes, rowPartsWith(menu, frame, device.name, [FOUR_SLOT_WORDS.delaySetToDefault, FOUR_SLOT_WORDS.delayChange]))],
    );
    place(
      modes.choice,
      ownOf([toMode(UNDER_SCREEN_TAG, modes.screen), leaving]),
      [rows({ list: lists.toPower }, { list: lists.toInter })],
      (menu, homes) => [helpProgramWith(homes, rowPartsWith(menu, frame, device.name, [FOUR_SLOT_WORDS.delayPowerOn, FOUR_SLOT_WORDS.delayInterDevice]))],
    );
    const delayScreen = (mode: number, done: number, keys: { less: number; more: number }, title: string, ask: string, program: number): void => {
      place(
        mode,
        ownOf([toList(UNDER_SCREEN_TAG, done), leaving]),
        [menuPageListBytes([{ scan: scan(LOWER_LEFT_TAG), list: keys.less }, { scan: scan(LOWER_RIGHT_TAG), list: keys.more }])],
        drawn({
          title,
          lines: ask,
          left: FOUR_SLOT_WORDS.delayLess,
          right: FOUR_SLOT_WORDS.delayMore,
          value: program,
          bottom: FOUR_SLOT_WORDS.delayDone,
        }),
      );
    };
    carried ??= readLook(carrier, current);
    const named = questionNameWith(carried.look.screen, device.name, [FOUR_SLOT_WORDS.delaySetPowerOn, FOUR_SLOT_WORDS.delaySetInterDevice, FOUR_SLOT_WORDS.delayDefaulted]);
    delayScreen(modes.powerOn, lists.donePower, powerKeys, FOUR_SLOT_WORDS.delayPowerOnTitle, FOUR_SLOT_WORDS.delaySetPowerOn(named), programs.powerOn);
    delayScreen(modes.interDevice, lists.doneInter, interKeys, FOUR_SLOT_WORDS.delayInterDeviceTitle, FOUR_SLOT_WORDS.delaySetInterDevice(named), programs.interDevice);
    place(
      modes.defaulted,
      ownOf([{ tag: DEVICE_MODE_PROGRAM_TAG, operand: look.corner, opcode: RUN_SCREEN_PROGRAM }, leaving]),
      [menuPageListBytes([{ scan: scan(LOWER_RIGHT_TAG), mode: modes.screen }])],
      drawn({
        title: FOUR_SLOT_WORDS.delayFixingTitle,
        lines: FOUR_SLOT_WORDS.delayDefaulted(named),
        right: FOUR_SLOT_WORDS.delayOk,
      }),
    );

  });

  // Help's repeat in every activity's key map, then the wiring built again with it in the idle entry.
  for (const set of new Set(arch14Starts(current).sets.values())) {
    current = parse(withHandlerEntry(current, set, { tag: HELP_HOLD_TAG, operand: hold, opcode: ACTION_LIST_INDEX_OPCODE }));
  }
  const laid = takeApart(current);
  const now = describeWiring(laid);
  const wired = buildWiring({
    ...now,
    settings: {
      ...now.settings,
      delayFixing: true,
    },
    lists: {
      ...now.lists,
      helpHold: hold,
    },
    modes: {
      ...now.modes,
      delayFixing: confirm,
    },
  });
  current = parse(layOutContainer(withWiring(laid, wired)).bytes);

  // Every text drawn again by the rule the whole file keeps: the first draw of a run of glyphs inline, every later one
  // pointing at it, which a screen's own pages and a title the picker repeats on its second page need.
  const texts = takeApart(current);
  const described = describeScreenTexts(current, texts);
  const container = parse(layOutContainer(withScreenTexts(texts, buildScreenTexts(described.spec, current), described.place)).bytes);

  return {
    container,
    built: {
      confirm,
      picker,
      devices: saves.devices.map((device, k) => {

        const lists = deviceLists[k] as (typeof deviceLists)[number];

        return {
          identifier: device.identifier,
          name: device.name,
          ...modesOf(k),
          into: {
            powerOn: lists.toPower,
            interDevice: lists.toInter,
          },
        };

      }),
      hold,
      working,
      programs,
    },
  };

}

/**
 * The look the menu's screens are drawn over: the idle state's, by its colour, with its corner program.
 *
 * **The background is named by its colour and read again off the container each screen is drawn into**,
 * `frameBackground`, never carried as an address: `appendMode` puts a screen's page lists in below the pictures, so
 * an address read before one screen goes in names bytes that no longer hold the picture by the time the next is drawn,
 * and the remote then draws nothing under the screen, leaving the one before it showing through. The corner program
 * is an index into base slot 11 and stays put.
 */
export interface MenuFrame {
  readonly colour: number;
  readonly corner: number;
}

/** What one of the menu's own screens draws, `screenParts`. */
export interface ScreenWords {
  readonly title: string;
  /** Centred above the lower corners, broken onto at most three lines. */
  readonly lines: string;
  readonly left?: string;
  /**
   * The lower left corner's word on two lines, where `left` holds one: the second line where `left` sits and the first
   * `TWO_LINE_RISE` above it, as every two line corner label of these models is drawn, `fourSlotLabelLines`. The
   * Remote Assistant's "Turn off Assistant" is the one such corner on a screen of this kind, `assistant.ts`.
   */
  readonly leftLines?: readonly [string, string];
  readonly right?: string;
  /** The base slot 11 program drawing a working value between the lower corners. */
  readonly value?: number;
  /** The word under the centre key, on the bottom bar; absent, no bottom bar is drawn. */
  readonly bottom?: string;
}

/** What the menu's screens are drawn with: the title, question and label fonts, the bars and the spelling. */
type MenuLook = ReturnType<typeof menuLook>;

/**
 * **What one of the menu's own screens is drawn with, `screenParts`**: the menu's look, the frame's background, and
 * the bottom line's words spelled as they are, read off a configuration once and carried from screen to screen by
 * `menuScreenCarrier`. The spelling reads the configuration it was read off, whose glyphs no screen added changes.
 */
export interface MenuScreenLook extends MenuLook {
  readonly background: number;
  readonly bottomOf: (word: string) => { font: number; codes: number[]; x: number };
}

/** The menu screens' look over `frame`, `MenuScreenLook`, read off `c`. */
function menuScreenLook(c: Container, frame: MenuFrame): MenuScreenLook {
  return {
    ...menuLook(c),
    background: frameBackground(c, frame),
    bottomOf: (word) => bottomWord(c, word),
  };
}

/** `look` with its three pictures, the background and the two bars, passed through `moved`. */
function movedMenuScreenLook(look: MenuScreenLook, moved: (address: number) => number): MenuScreenLook {
  return {
    ...look,
    background: moved(look.background),
    topBar: moved(look.topBar),
    bottomBar: moved(look.bottomBar),
  };
}

/**
 * How the menu screens' look over `frame` is read and carried, for a composer of other screens drawn the same way,
 * `withFourSlotFixOffer`'s and the assistant's: the pictures move with the screens added, the fonts are numbers.
 */
export function menuScreenCarrier(frame: MenuFrame): LookCarrier<MenuScreenLook> {
  return {
    read: (c) => menuScreenLook(c, frame),
    move: movedMenuScreenLook,
  };
}

/**
 * **What the delay fixing menu's screens are drawn with**: the screens' look, `MenuScreenLook`, and what a device's
 * own screen and its choice of delay take besides, the two row device list's chrome, the label fonts smaller than the
 * menu's and the page builder, reading the configuration it was read off for the spelling.
 */
interface DelayMenuLook {
  readonly screen: MenuScreenLook;
  readonly rows: FourSlotMenuChrome;
  readonly smaller: readonly number[];
  readonly pageParts: (chrome: FourSlotMenuChrome, page: FourSlotMenuPageContent) => MenuPart[];
}

/** How the delay fixing menu's look over `frame` is read and carried: every picture it names moves. */
function delayMenuCarrier(frame: MenuFrame): LookCarrier<DelayMenuLook> {
  return {
    read: (c) => {
      const screen = menuScreenLook(c, frame);
      const map = characterMap(c);
      if (map === undefined) throw new ComposeError('the config draws no text this can spell from');
      return {
        screen,
        rows: fourSlotMenuChrome(c, 'two row device list'),
        smaller: smallerLabelFonts(c, map, screen.labelFont, new Set()),
        pageParts: (chrome, page) => menuPageParts(c, chrome, page),
      };
    },
    move: (look, moved) => ({
      ...look,
      screen: movedMenuScreenLook(look.screen, moved),
      rows: {
        ...look.rows,
        one: look.rows.one === undefined ? undefined : moved(look.rows.one),
        several: look.rows.several === undefined ? undefined : moved(look.rows.several),
        topBar: moved(look.rows.topBar),
        bottomBar: moved(look.rows.bottomBar),
      },
    }),
  };
}

function menuLook(c: Container): {
  readonly titleFont: number;
  readonly counterFont: number;
  readonly questionFont: number;
  readonly labelFont: number;
  readonly topBar: number;
  readonly bottomBar: number;
  readonly codesOf: (text: string, font: number) => number[];
  readonly widthOf: (text: string, font: number) => number;
} {

  const map = characterMap(c);
  if (map === undefined) throw new ComposeError('the config draws no text this can spell from');
  const setOf = (font: number): FontSet => {
    const set = (fontSets(c) ?? [])[font];
    if (set === undefined) throw new ComposeError(`the config does not carry font ${font}`);
    return set;
  };
  const codesOf = (text: string, font: number): number[] => codesFor(map, c, setOf(font), text, font);
  const idle = idleScreenChrome(c);
  const list = menuPageContent(c, 'idle device list', idleDeviceList(c), 0);
  const label = list.labels[0];
  if (label === undefined) throw new ComposeError('the idle device list\'s first page holds no device to take the label font from');

  return {
    titleFont: list.titleFont,
    counterFont: list.counterFont,
    questionFont: idle.startupFont,
    labelFont: label.font,
    topBar: idle.topBar,
    bottomBar: idle.bottomBar,
    codesOf,
    widthOf: (text: string, font: number) => textWidth(c, setOf(font), codesOf(text, font)),
  };

}

/**
 * One of the menu's own screens as parts: the idle look's background and corner program, the top bar with the title,
 * the lines centred above y 47 as a help question's, the working value's program queued where one is given, the lower
 * corners' words in the label font, and the bottom bar with its word where one is given.
 */
export function screenParts(c: Container, frame: MenuFrame, words: ScreenWords): MenuPart[] {
  return screenPartsWith(menuScreenLook(c, frame), frame, words);
}

/** One of the menu's own screens as parts, `screenParts`, drawn with `look`. */
export function screenPartsWith(look: MenuScreenLook, frame: MenuFrame, words: ScreenWords): MenuPart[] {

  const lines = questionLines(words.lines, (line) => look.widthOf(line, look.questionFont));
  if (lines === undefined || lines.length > QUESTION_LINES) {
    throw new ComposeError(`'${words.lines}' does not fit the delay fixing screen's ${QUESTION_LINES} lines`);
  }
  const lowerY = FOUR_SLOT_LABEL_Y[1];
  const parts: MenuPart[] = [
    { op: 'image', address: look.background },
    { op: 'queue', program: frame.corner },
    { op: 'bar', at: DEVICE_PAGE_TOP_BAR_AT, address: look.topBar },
    { op: 'font', font: look.titleFont },
    // Our title's place: these screens are built on a configuration of ours alone, `assembleSetup`.
    {
      op: 'text',
      x: OUR_TITLE_XY[0],
      y: OUR_TITLE_XY[1],
      codes: look.codesOf(words.title, look.titleFont),
      role: 'title',
    },
    { op: 'font', font: look.questionFont },
    ...lines.map((one, k): MenuPart => ({
      op: 'text',
      x: Math.floor((FOUR_SLOT_SCREEN_WIDTH - look.widthOf(one, look.questionFont)) / 2),
      y: QUESTION_BOTTOM_Y - QUESTION_STEP * (lines.length - 1 - k),
      codes: look.codesOf(one, look.questionFont),
      role: 'fixed',
    })),
    ...(words.value === undefined ? [] : [{ op: 'queue', program: words.value } as const]),
    { op: 'font', font: look.labelFont },
  ];
  if (words.left !== undefined && words.leftLines !== undefined) {
    throw new ComposeError('a lower left corner holds one word or two lines, not both');
  }
  if (words.left !== undefined) {
    parts.push({
      op: 'text',
      x: FOUR_SLOT_LEFT_X,
      y: lowerY,
      codes: look.codesOf(words.left, look.labelFont),
      role: 'label',
    });
  }
  // Two lines, the lower where a one line word sits, the upper a line's height above it.
  words.leftLines?.forEach((line, k) => {
    parts.push({
      op: 'text',
      x: FOUR_SLOT_LEFT_X,
      y: lowerY - TWO_LINE_RISE * (1 - k),
      codes: look.codesOf(line, look.labelFont),
      role: 'label',
    });
  });
  if (words.right !== undefined) {
    parts.push({
      op: 'text',
      x: FOUR_SLOT_RIGHT_END - look.widthOf(words.right, look.labelFont),
      y: lowerY,
      codes: look.codesOf(words.right, look.labelFont),
      role: 'label',
    });
  }
  if (words.bottom !== undefined) {
    const bottom = look.bottomOf(words.bottom);
    parts.push(
      { op: 'bar', at: DEVICE_PAGE_BOTTOM_BAR_AT, address: look.bottomBar },
      { op: 'font', font: bottom.font },
      { op: 'text', x: bottom.x, y: DEVICE_PAGE_BACK_Y, codes: bottom.codes, role: 'bottom' },
    );
  }
  parts.push({ op: 'end' });

  return parts;

}

/**
 * A device's own screen and the choice of delay: a two row page, the device's name its title, the rows' words, drawn
 * with the menu's carried look.
 */
function rowPartsWith(menu: DelayMenuLook, frame: MenuFrame, device: string, labels: readonly [string, string]): MenuPart[] {

  const look = menu.screen;
  const room = FOUR_SLOT_SCREEN_WIDTH - 2 * FOUR_SLOT_LEFT_X;
  const fits = (text: string): boolean => look.widthOf(text, look.titleFont) <= room;
  const title = fits(device) ? device : longestCut(device, fits);
  if (title === undefined) throw new ComposeError(`the ${device}'s name does not fit a delay fixing screen's title even cut short`);
  if (title !== device) noteCutName({ owner: 'device', name: device, place: 'device-page-title', drawn: [title] });
  const label = (text: string): { font: number; lines: number[][] } => {
    const font = [look.labelFont, ...menu.smaller].find((one) => look.widthOf(text, one) <= room);
    if (font === undefined) throw new ComposeError(`'${text}' does not fit a row of a delay fixing screen`);
    return { font, lines: [look.codesOf(text, font)] };
  };

  return menu.pageParts({
    ...menu.rows,
    one: look.background,
    several: look.background,
    corner: frame.corner,
    title: title,
    bottom: { word: FOUR_SLOT_WORDS.delayBack, ...look.bottomOf(FOUR_SLOT_WORDS.delayBack) },
  }, {
    number: 1,
    total: 1,
    titleFont: look.titleFont,
    counterFont: look.counterFont,
    labels: labels.map(label),
  });

}

/** The picker's pages: the devices' names, four a page in the order the saves give them. */
function pickerPages(c: Container, names: readonly string[], frame: MenuFrame): string[][] {
  void c;
  void frame;
  const pages: string[][] = [];
  names.forEach((name, k) => {
    if (k % FOUR_SLOT_ITEMS.length === 0) pages.push([]);
    (pages.at(-1) as string[]).push(name);
  });
  if (pages.length > FOUR_SLOT_MAX_PAGES) throw new ComposeError(`the picker would take ${pages.length} pages, and a menu takes ${FOUR_SLOT_MAX_PAGES}`);
  return pages;
}

/** The picker's page programs, a corner list in the idle look titled "Select device", each name in a corner. */
function pickerPrograms(c: Container, pages: readonly (readonly string[])[], frame: MenuFrame): ModeProgram[] {

  const look = menuLook(c);
  const map = characterMap(c);
  if (map === undefined) throw new ComposeError('the config draws no text this can spell from');
  const sets = fontSets(c) ?? [];
  const smaller = smallerLabelFonts(c, map, look.labelFont, new Set());
  const label = (name: string): { font: number; lines: number[][] } => {
    const lines = (text: string) => fourSlotLabelLines(map, c, sets[look.labelFont] as FontSet, look.labelFont, text, smaller);
    try {
      return lines(name);
    } catch (error) {
      if (!(error instanceof ComposeError)) throw error;
      const fits = (text: string): boolean => {
        try {
          lines(text);
          return true;
        } catch (refused) {
          if (refused instanceof ComposeError) return false;
          throw refused;
        }
      };
      const cut = longestCut(name, fits);
      if (cut === undefined) throw error;
      noteCutName({ owner: 'device', name, place: 'device-list-row', drawn: [cut] });
      return lines(cut);
    }
  };
  const chrome = {
    ...fourSlotMenuChrome(c, 'idle device list'),
    one: frameBackground(c, frame),
    several: frameBackground(c, frame),
    corner: frame.corner,
    title: FOUR_SLOT_WORDS.delayPickerTitle,
    bottom: { word: FOUR_SLOT_WORDS.delayExit, ...bottomWord(c, FOUR_SLOT_WORDS.delayExit) },
  };

  return pages.map((names, p) => helpProgram(c, menuPageParts(c, chrome, {
    number: p + 1,
    total: pages.length,
    titleFont: look.titleFont,
    counterFont: look.counterFont,
    labels: names.map(label),
  })));

}

/**
 * The device's name as the delay screens' sentences draw it: whole where every sentence fits the screen's three lines,
 * and otherwise the longest start of it with `..` that does, noted as a cut where a help question is.
 */
export function questionName(c: Container, frame: MenuFrame, device: string, sentences: readonly ((device: string) => string)[]): string {
  void frame;
  return questionNameWith(menuLook(c), device, sentences);
}

/** `questionName` with the menu's look, `look`, already read. */
function questionNameWith(look: MenuLook, device: string, sentences: readonly ((device: string) => string)[]): string {

  const fits = (name: string): boolean => sentences.every((sentence) => {
    const lines = questionLines(sentence(name), (line) => look.widthOf(line, look.questionFont));
    return lines !== undefined && lines.length <= QUESTION_LINES;
  });
  if (fits(device)) return device;
  const cut = longestCut(device, fits);
  if (cut === undefined) throw new ComposeError(`the ${device}'s delay fixing screens do not fit even with its name cut short`);
  noteCutName({ owner: 'device', name: device, place: 'help-question', drawn: [cut] });

  return cut;

}

/**
 * The two base slot 11 programs drawing a working value, appended to the table as pieces: a switch on the variable, a
 * case per value, 0 to 450 and 0 to 20, each drawing the value in tenths centred between the lower corners and jumping
 * back to the end that follows the switch, as Logitech's compiler draws the value on these screens. Refused where the
 * table has no room below the 256 entries a screen can queue.
 */
function withValuePrograms(
  c: Container,
  working: { readonly powerOn: number; readonly interDevice: number },
): { container: Container; powerOn: number; interDevice: number } {

  const look = menuLook(c);
  const layout = takeApart(c);
  const table = layout.sections[archSlot(c.architecture as number, SCREEN_TABLE_SLOT)]?.head[0];
  if (table === undefined) throw new ComposeError('base slot 11 has no table');
  const count = table.bytes.length >= 2 ? (table.bytes[0] as number) | ((table.bytes[1] as number) << 8) : -1;
  if (table.bytes.length !== 2 + 3 * count) throw new ComposeError('base slot 11\'s table is not a two byte count and its entries');
  if (count + 2 > RUNNABLE_SCREEN_PROGRAMS) {
    throw new ComposeError(`base slot 11 holds ${count} entries, and two programs more pass the ${RUNNABLE_SCREEN_PROGRAMS} a screen can queue`);
  }

  const program = (variable: number, values: number): ContainerPiece[] => {
    // The switch: the variable, the count, a value and an address a case, no range, and the end every case jumps to.
    const switchLength = 1 + 1 + 2 + 5 * values + 2;
    const root: ContainerPiece = {
      bytes: new Uint8Array(switchLength + 1),
      refs: [],
      owner: 'slot-11-program',
    };
    const head = new Writer(4).u8(SCREEN_SWITCH_WIDE).u8(variable).u16(values).bytes;
    root.bytes.set(head, 0);
    const cases = Array.from({ length: values }, (_, value): ContainerPiece => {
      const text = FOUR_SLOT_WORDS.delayValue(value);
      const codes = look.codesOf(text, look.labelFont);
      const x = Math.floor((FOUR_SLOT_SCREEN_WIDTH - look.widthOf(text, look.labelFont)) / 2);
      const bytes = Uint8Array.from([SCREEN_SELECT_FONT, look.labelFont, SCREEN_TEXT_INLINE, x, FOUR_SLOT_LABEL_Y[1], ...codes, 0, SCREEN_JUMP, 0, 0, 0]);
      root.bytes.set(new Writer(2).u16(value).bytes, 4 + 5 * value);
      return {
        bytes,
        refs: [{ at: bytes.length - 3, to: root, offset: switchLength }],
        owner: 'slot-11-program',
      };
    });
    root.refs = cases.map((one, value) => ({ at: 4 + 5 * value + 2, to: one, offset: 0 }));
    return [root, ...cases];
  };
  const power = program(working.powerOn, POWER_ON_STEP.high + 1);
  const inter = program(working.interDevice, INTER_DEVICE_STEP.high + 1);

  const grown = new Uint8Array(table.bytes.length + 6);
  grown.set(table.bytes);
  grown[0] = (count + 2) & 0xff;
  grown[1] = (count + 2) >> 8;
  table.bytes = grown;
  table.refs = [
    ...table.refs,
    { at: 2 + 3 * count, to: power[0] as ContainerPiece, offset: 0 },
    { at: 2 + 3 * (count + 1), to: inter[0] as ContainerPiece, offset: 0 },
  ];
  layout.body = [...layout.body, ...power, ...inter];

  return { container: layOutContainer(layout).container, powerOn: count, interDevice: count + 1 };

}

/** One delay screen of the menu as read: where Done saves the value and how "-" and "+" bound and step it. */
export interface DelayScreenRead {
  readonly mode: number;
  /** The working value the screen changes, and the delay's own variable Done copies it into. */
  readonly working: number;
  readonly variable: number;
  /** The save record Done maps the delay's variable through. */
  readonly record: number;
  readonly low: number;
  readonly high: number;
  readonly step: number;
}

/** The delay fixing menu as read off a configuration, `fourSlotDelayMenu`. */
export interface DelayMenuRead {
  /** The list Help's repeat calls in the idle entry, and whether every activity's key map binds a list entering the same confirmation. */
  readonly hold: number;
  readonly everyActivity: boolean;
  readonly confirm: number;
  readonly picker: number;
  /** Per corner of the picker, in the order its pages fill them, the device's screens. */
  readonly devices: readonly {
    readonly screen: number;
    readonly choice: number;
    readonly defaulted: number;
    readonly powerOn: DelayScreenRead;
    readonly interDevice: DelayScreenRead;
  }[];
}

/**
 * **The delay fixing menu read off a configuration** by walking it from Help's repeat in the idle entry, Logitech's and
 * ours alike: the confirmation it enters, the picker the confirmation's Yes enters, and per corner of the picker the
 * device's screen, its choice of delay and the two delay screens, each with the save record Done saves through and the
 * bounds and step of "-" and "+". Undefined where the idle entry binds no Help repeat; refused where the walk meets a
 * shape it does not know, naming where.
 */
export function fourSlotDelayMenu(c: Container): DelayMenuRead | undefined {

  const sets = handlerSets(c);
  const idle = idleEntry(c);
  const records = modeRecords(c);
  const lists = c.actionLists();
  if (sets === undefined || idle === undefined || records === undefined || lists === undefined) return undefined;
  const entriesOf = (set: number) => taggedList(c, sets.addresses[set] as number)?.entries ?? [];
  const hold = entriesOf(idle).find((one) => one.tag === HELP_HOLD_TAG && one.opcode === ACTION_LIST_INDEX_OPCODE);
  if (hold === undefined) return undefined;

  const bodyOf = (list: number): Instruction[] => {
    const body = lists[list];
    if (body === undefined) throw new ComposeError(`the delay fixing menu names list ${list}, which base slot 10 does not hold`);
    return body;
  };
  const one = (body: readonly Instruction[], opcode: number, where: string): Instruction => {
    const found = body.filter((ins) => ins.opcode === opcode);
    if (found.length !== 1) throw new ComposeError(`${where} holds ${found.length} instructions 0x${opcode.toString(16)}, not one`);
    return found[0] as Instruction;
  };
  const pageEntries = (mode: number) => {
    const record = records[mode];
    if (record === undefined) throw new ComposeError(`the delay fixing menu enters mode ${mode}, which base slot 6 does not hold`);
    return record.pages.map((page) => taggedList(c, page.list)?.entries ?? []);
  };
  const ownEntry = (mode: number, tag: number) => records[mode]?.entries.find((entry) => entry.tag === tag);
  const pressed = (scan: number): number => 0x80 | scan;
  const [upper, lower] = FOUR_SLOT_ROWS as readonly [readonly number[], readonly number[]];
  const rowEntry = (mode: number, row: readonly number[]) => pageEntries(mode)[0]?.find((entry) => row.includes(entry.tag & SCAN_CODE_MASK));

  const confirm = one(bodyOf(hold.operand), ENTER_MODE, `Help's repeat, list ${hold.operand},`).operand;
  const yes = pageEntries(confirm)[0]?.find((entry) => entry.tag === LOWER_RIGHT_TAG && entry.opcode === ENTER_MODE);
  if (yes === undefined) throw new ComposeError(`the confirmation, mode ${confirm}, has no Yes entering the picker`);
  const picker = yes.operand;

  // A delay screen: Done's copy and save, then "-" and "+", whose bound is the first instruction and whose step is the
  // addition two calls in.
  const delayScreen = (mode: number): DelayScreenRead => {
    const done = ownEntry(mode, UNDER_SCREEN_TAG);
    if (done?.opcode !== ACTION_LIST_INDEX_OPCODE) throw new ComposeError(`delay screen ${mode} binds no list to the key under the screen`);
    const calls = bodyOf(done.operand).filter((ins) => ins.opcode === ACTION_LIST_INDEX_OPCODE);
    const [copyBack, save] = calls.map((ins) => bodyOf(ins.operand));
    const map = save === undefined ? undefined : one(save, MAP_VALUE_OPCODE, `delay screen ${mode}'s save`);
    if (copyBack?.length !== 2 || map === undefined) throw new ComposeError(`delay screen ${mode}'s Done is not a copy and a save`);
    const bound = (tag: number): { value: number; then: Instruction[] } => {
      const entry = pageEntries(mode)[0]?.find((one) => one.tag === tag);
      const body = entry === undefined ? undefined : bodyOf(entry.operand);
      const first = body?.[0];
      const call = body?.[1];
      if (first === undefined || call?.opcode !== ACTION_LIST_INDEX_OPCODE) throw new ComposeError(`delay screen ${mode}'s 0x${tag.toString(16)} is no bound and call`);
      const value = first.opcode === ACCUMULATOR_LOAD ? first.operand : first.operand & 0xff;
      return { value, then: bodyOf(call.operand) };
    };
    const more = bound(LOWER_RIGHT_TAG);
    const steps = bodyOf((more.then[1] as Instruction).operand).filter((ins) => ins.opcode === ACTION_LIST_INDEX_OPCODE);
    const add = steps[1] === undefined ? undefined : bodyOf(steps[1].operand).find((ins) => ins.opcode === ACCUMULATOR_ADD);
    if (add === undefined) throw new ComposeError(`delay screen ${mode}'s "+" adds nothing`);

    return {
      mode,
      working: (copyBack[0] as Instruction).operand & 0xff,
      variable: map.operand & 0xff,
      record: map.operand >> 8,
      low: bound(LOWER_LEFT_TAG).value,
      high: more.value,
      step: add.operand,
    };
  };

  const devices = pageEntries(picker).flatMap((entries) => FOUR_SLOT_ITEMS.flatMap((item) => {
    const corner = entries.find((entry) => entry.tag === pressed(item.scan));
    if (corner === undefined) return [];
    const screen = corner.operand;
    const change = rowEntry(screen, lower);
    const reset = rowEntry(screen, upper);
    if (change?.opcode !== ENTER_MODE || reset?.opcode !== ACTION_LIST_INDEX_OPCODE) throw new ComposeError(`device screen ${screen} is not "Set to default" and "Change Delay"`);
    const choice = change.operand;
    const into = (row: readonly number[]) => {
      const entry = rowEntry(choice, row);
      if (entry?.opcode !== ACTION_LIST_INDEX_OPCODE) throw new ComposeError(`the choice of delay, mode ${choice}, binds no list to a row`);
      return one(bodyOf(entry.operand), ENTER_MODE, `the choice of delay, mode ${choice},`).operand;
    };

    return [{
      screen,
      choice,
      defaulted: one(bodyOf(reset.operand), ENTER_MODE, `device screen ${screen}'s "Set to default"`).operand,
      powerOn: delayScreen(into(upper)),
      interDevice: delayScreen(into(lower)),
    }];
  }));

  // Every activity's key map binds Help's repeat to a list entering the same confirmation: a list of its own on
  // Logitech's compiles, the idle entry's one on ours.
  const activitySets = new Set(activityBindings(c).map((binding) => binding.set));
  const everyActivity = [...activitySets].every((set) => entriesOf(set).some((entry) => entry.tag === HELP_HOLD_TAG
    && entry.opcode === ACTION_LIST_INDEX_OPCODE
    && bodyOf(entry.operand).some((ins) => ins.opcode === ENTER_MODE && ins.operand === confirm)));

  return {
    hold: hold.operand,
    everyActivity,
    confirm,
    picker,
    devices,
  };

}

/** A delay as a remote's settings store holds it: the key, which of the two tables, and the value in tenths. */
export interface StoredDelay {
  readonly key: number;
  readonly delay: DelayKind;
  readonly tenths: number;
}

/** The identifier a remote's earlier configuration gave a device the document kept from it, `TakenOver.formerIdentifiers`. */
export interface FormerIdentifier {
  readonly device: DeviceId;
  readonly identifier: number;
}

/**
 * **The delays a remote saved, against the configuration about to be written**, `built`, from `document`: every stored
 * delay a device of the new configuration reads back and whose value differs from the one the configuration states,
 * `kept`, since it wins at every start; every one under a key that a device kept from a takeover was saved under by the
 * remote's earlier configuration, `formerIdentifiers`, and whose value differs, named by the document's device; and
 * every other, under its key alone. A stored delay no device reads back is `swept` where the configuration's restore
 * ends with the sweep, which erases it at the remote's next start, and `left` where the configuration has no restore,
 * so nothing erases it and it stays saved, read by nothing. A stored delay equal to the configuration's is not
 * reported, since nothing is lost or overruled. Each device of `built` is the document's device of the same number,
 * `deviceNumbers`, as the build makes its identifier, `fourSlotIdentifier`.
 *
 * @privateRemarks
 * **Which configurations sweep is read off the configuration, not off the document**: the restore,
 * `fourSlotDelayRestore`, always opens with clearing the store's marks and ends with the sweep, and a configuration
 * without one carries neither instruction. The one built from a document with no device and no activity is the family's
 * empty configuration, which has none. That nothing else erases a saved delay is read on the 0.2 builds, where the slot
 * erase is called from the sweep alone and the sweep from the action list interpreter's `0x07` arm alone, and measured
 * on a Harmony 650 on 0.2, whose two saved delays stayed across two starts on the empty configuration; the callers of
 * the slot erase on 0.4, 0.5 and 2.8 are not read, `reference/architectures/harmony-600-650-700/compiler.md`, "A saved
 * delay wins over a later sync".
 */
export function savedDelaysAgainst(
  built: Container,
  document: Recipe,
  stored: readonly StoredDelay[],
  formerIdentifiers: readonly FormerIdentifier[] = [],
): SavedDelayFound[] {

  const records = stateVariables(built);
  const firstOf = (variable: number): number | undefined => records.find((one) => one.index === variable)?.record?.first;
  const numbers = deviceNumbers(document);
  const deviceOfNumber = new Map(numbers.map((number, k) => [number, document.devices[k] as RecipeDevice]));
  const ours = new Map(fourSlotDelaySaves(built).map((save) => [`${save.key} ${save.kind}`, save]));
  const configured = (number: number, delay: DelayKind): number | undefined => {
    const save = ours.get(`${delaySaveKey(fourSlotIdentifier(number))} ${delay}`);
    return save === undefined ? undefined : firstOf(save.variable);
  };
  const former = new Map(formerIdentifiers.map((one) => [delaySaveKey(one.identifier), one.device]));
  // Whether the configuration's start sweeps the store, which decides what becomes of a saved delay no device reads.
  const unread: SavedDelayFound['fate'] = fourSlotDelayRestore(built) === undefined ? 'left' : 'swept';
  const named = (device: RecipeDevice) => ({ ...(device.id === undefined ? {} : { id: device.id }), name: device.name });

  const found: SavedDelayFound[] = [];
  for (const one of stored) {
    const savedMs = one.tenths * 100;
    const save = ours.get(`${one.key} ${one.delay}`);
    if (save !== undefined) {
      const number = numbers.find((each) => delaySaveKey(fourSlotIdentifier(each)) === one.key);
      const device = number === undefined ? undefined : deviceOfNumber.get(number);
      const tenths = firstOf(save.variable);
      if (tenths === one.tenths) continue;
      found.push({
        key: one.key,
        delay: one.delay,
        savedMs,
        ...(device === undefined ? {} : { device: named(device) }),
        ...(tenths === undefined ? {} : { documentMs: tenths * 100 }),
        fate: 'kept',
      });
      continue;
    }

    const id = former.get(one.key);
    const k = id === undefined ? -1 : document.devices.findIndex((device) => device.id === id);
    const device = document.devices[k];
    const tenths = device === undefined ? undefined : configured(numbers[k] as number, one.delay);
    if (device !== undefined && tenths === one.tenths) continue;
    found.push({
      key: one.key,
      delay: one.delay,
      savedMs,
      ...(device === undefined ? {} : { device: named(device) }),
      ...(tenths === undefined ? {} : { documentMs: tenths * 100 }),
      fate: unread,
    });
  }

  return found;

}
