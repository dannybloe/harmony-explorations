/**
 * The firmware's own wiring, built from a description, section 347.
 *
 * Section 318's frame lays a container out from pieces and section 324 builds the state variables.
 * What every arch 14 configuration carries besides its devices, activities and screens is the part
 * that connects the remote's own events to the configuration: the log area's three numbers, the event
 * map from a status code to its screen, the parameter block, the timers, base slot 8's leading list of
 * start up entry points, base slot 9's five fixed entries and the one left over, and the action lists
 * those name. Without this module all of it would come out of a Logitech compile.
 *
 * **What is generated**, each measured on the thirteen compiles section 312 lists:
 *
 * * **The log area**, sixteen thousand eight byte records from `0x1E0000` to `0x200000`, the same on
 *   all thirteen. Of the firmware read, the Harmony One's writes its log area, section 47, and so does
 *   the Harmony 880 and 885's, `tests/harmony_880_885/test_harmony_885_log_area.py`; no arch 14 image here has been
 *   found to. Built by `firmwaresections.ts`, with the parameter block.
 * * **The event map**: thirty firmware status codes, code `k` to mode `N + k`, and `N` is the number of
 *   screens the firmware owns at the front of base slot 6, fourteen on the Harmony 600 and 650 and
 *   nineteen on the Harmony 700. So it follows from the model.
 * * **The parameter block**, nine groups whose values are one set per model on the thirteen.
 * * **The firmware's timers** and the lists they queue: the screen light pair, the tick that follows
 *   it, the return to "USB Connected" after a learned command, and on the Harmony 700 a four frame
 *   cycle. Their durations are constants but the screen light's, which is MyHarmony's `GlowTime`.
 * * **Base slot 8's leading list**, the eleven start up entry points the firmware queues by index,
 *   section 286, whose screens are the firmware's own.
 * * **Base slot 9's entries 0 to 4**, which nothing selects, section 272: their tags, flags and order,
 *   which is `compilerTagOrder`'s slot order with ties measured per model, and their bindings.
 * * **The leftover entry**, the key map installed when no activity runs, section 329: its four
 *   bindings and the three lists it names, brackets included.
 * * **The front of base slot 10**: the lists the compiler emits first, up to the clock's hour list,
 *   section 324, in an order this module generates, so their indices are generated too.
 * * **The shared lists every key press runs**: the two lists base slot 9's entries 2 and 3 bind every
 *   press to, the one entries 0 and 4 bind their events to, the stack the boot list pushes, and the
 *   list the lead calls when the remote goes quiet. Entry 2 is the first the key walk consults,
 *   section 333, so these run under every activity.
 * * **The tree the generated lists call**, section 360: comparisons on the firmware's own variables
 *   and three of the configuration's, `conditionals`.
 *
 * **What is carried**, the description: which list, mode, variable, value map or base slot 9 entry a
 * generated structure names when that thing is not itself generated here, every list's index among
 * them. Three lists the generated ones call are not built, each belonging to something a configuration of
 * ours leaves out today: the restore of saved delays, the Assistant's gate and the Help list of scan 6, read
 * as All Off's, R44 for the help's two and R50 for the Assistant's; three settings leave them out,
 * `delayRestore`, `remoteAssistant` and `help`. Also carried: the settings, the screen light's time, the tilt
 * sensor, the Remote Assistant and the tour's form, sections 292, 345, 346 and 357, which are the
 * configuration's own; which base slot 9 entry each activity key selects, or that it is empty, section 314;
 * and a device's own timer, a power timer writing one variable, with its place in the table, since what
 * orders the table is not established.
 *
 * Arch 14 only, the Harmony 600, 650 and 700. Read only towards hardware: the result is pieces.
 *
 * **The family's catalogue over the shared engine.** The engine, symbols, encoding and putting pieces in a
 * layout, is `wiringparts.ts`, which the Harmony One's catalogue, `families/harmony-one/wiring.ts`, runs on too;
 * this module is the Harmony 600, 650 and 700's catalogue and numbering, asked as `Family.wiring`. The engine's
 * public names the codec's index takes from `wiringparts.ts` itself, not through this module.
 */
import { u16, u24, u8 } from '../../support/bytes.ts';
import { ACTION_LIST_TABLE_SLOT, BINDING_SLOT } from '../../container/gspm.ts';
import { Writer } from '../../container/emit.ts';
import type { ContainerLayout, ContainerPiece, PieceRef } from '../../assembly/frame.ts';
import { takeApart } from '../../assembly/frame.ts';
import { laidOutAs } from '../../shared/printing.ts';
import type { Container } from '../../container/gspm.ts';
import {
  BYTE_REGISTER_LOAD, CONDITION_OPCODE, CONDITION_TWO_ARMS, KEY_EVENT_PRESS, KEY_EVENT_SHIFT, tagSlotOrder,
} from '../../inventory/inventory.ts';
import { DEFERRED, POP_MODE as POP_MODE_INSTRUCTION, PUSH_MODE as PUSH_MODE_INSTRUCTION, STATE_BAND } from '../../container/actions.ts';
import { KEYPAD_FIRST_SCAN, KEYPAD_LAST_SCAN, type ModeZeroModel } from './modezero.ts';
import { EVENT_MAP_SLOT, HANDLER_TABLE_SLOT } from '../../container/sections.ts';
import { TIMER_KIND_SCHEDULED, TIMER_RECORD_LENGTH, TIMER_SLOT } from '../../container/tables.ts';
import { LOG_AREAS, buildLogArea, buildParameterBlock, type LogAreaRegion } from '../../assembly/firmwaresections.ts';
import {
  ONE, WiringError, buildEventMap, checkRange, compareWiring, decode, decodeEntry, decodeList, emptySymbols, encode,
  encodeEntry, encodeList, lookup, namedBy, orderOf, piece, tableTargets, tablePiece, tie, withWiring,
  type BuiltWiring, type DeviceTimer, type EntryTemplate, type SymbolKind, type Symbols, type WiringChecked, type WiringInstruction,
} from '../../assembly/wiringparts.ts';

/**
 * The models this builds for, by their skin, section 131. The European 650 and 700 are not measured. The Harmony
 * 665, skin 75, is a model of its own whose every table here holds the 650's values: Logitech's compile of the bench
 * unit's configuration checks byte for byte against the 650's wiring, the event map's base, the parameter block and
 * every list, and against no other model's, `test/families/harmony-600-650-700/harmony665.test.ts`. It wears the
 * 700's face and none of the 700's charging screens.
 */
export type WiringModel = ModeZeroModel;
export const WIRING_SKINS: ReadonlyMap<number, WiringModel> = new Map([
  [66, 'harmony-700'],
  [71, 'harmony-600'],
  [72, 'harmony-650'],
  [73, 'harmony-600'],
  [75, 'harmony-665'],
]);

/** The skins `WIRING_SKINS` names, as the set `laidOutAs` asks. */
const WIRING_SKIN_SET: ReadonlySet<number> = new Set(WIRING_SKINS.keys());

/**
 * The screens the firmware owns at the front of base slot 6, in mode order, named after what they
 * draw. The blank ones draw nothing the text reader decodes; the Harmony 700's first four are the
 * frames its four cycling timers enter in turn, and `batteryBlank` is named by its neighbours. `startUpdate`
 * and `startUpgrade` are the two sync screens, each named after the request that shows it: the mode entry 5
 * of the leading list enters and the mode entry 9 enters, `reference/architectures/harmony-600-650-700/compiler.md`,
 * "What starts an entry", and `usb.md`, `WRITE_MISC` selector `0x0A`. **Their count is the event map's base**, 13 of 13.
 */
/** The screen every status code enters where a configuration carries no status screens: draws nothing, binds no key. */
export const NO_STATUS_SCREEN = 'startUpdate';

export const FIRMWARE_SCREENS: Readonly<Record<WiringModel, readonly string[]>> = {
  'harmony-600': [
    'addActivityHere', 'addActivities', 'usbConnected', 'lowBattery', 'batteryBlank', 'insertBatteries',
    'unableToCharge', 'updateSuccessful', 'upgradeSuccessful', 'startUpdate', 'readyToLearn',
    'commandReceived', 'startUpgrade', 'terminateEntry',
  ],
  'harmony-650': [
    'addActivityHere', 'addActivities', 'usbConnected', 'lowBattery', 'batteryBlank', 'insertBatteries',
    'unableToCharge', 'updateSuccessful', 'upgradeSuccessful', 'startUpdate', 'readyToLearn',
    'commandReceived', 'startUpgrade', 'terminateEntry',
  ],
  // The 650's fourteen, read off Logitech's compile of the bench 665's configuration: no charging frame and no
  // "Please charge your remote".
  'harmony-665': [
    'addActivityHere', 'addActivities', 'usbConnected', 'lowBattery', 'batteryBlank', 'insertBatteries',
    'unableToCharge', 'updateSuccessful', 'upgradeSuccessful', 'startUpdate', 'readyToLearn',
    'commandReceived', 'startUpgrade', 'terminateEntry',
  ],
  'harmony-700': [
    'frame0', 'frame1', 'frame2', 'frame3', 'addActivityHere', 'addActivities', 'usbConnected', 'lowBattery',
    'pleaseCharge', 'batteryBlank', 'insertBatteries', 'unableToCharge', 'updateSuccessful',
    'upgradeSuccessful', 'startUpdate', 'readyToLearn', 'commandReceived', 'startUpgrade', 'terminateEntry',
  ],
};

/** How many status codes the event map carries, keys 0 to 29, section 36. */
export const EVENT_COUNT = 30;

/**
 * The architecture this module builds for, arch 14 (Harmony 600, 650 and 700), the family's own; the shared
 * builders it calls, the log area and the parameter block, take it as data.
 */
const WIRING_ARCHITECTURE = 14;

/**
 * The log area on every arch 14 user configuration: capacity in eight byte records, then the region,
 * `firmwaresections.ts`' table, where the Harmony One's sits beside it.
 */
export const LOG_AREA: LogAreaRegion = LOG_AREAS[WIRING_ARCHITECTURE]!;

/**
 * The parameter block's nine groups per model, as `u16` values. One set per model on the thirteen; the
 * Harmony 600 and 650 differ in group 3 alone and the Harmony 700 in groups 3 and 5. Group 3 is a second
 * light's four levels, section 392; what groups 2 and 8 hold on arch 14 is not read, and no setting was
 * seen to change any of them.
 */
const PARAMETERS_COMMON = {
  g0: [44],
  g1: [3, 5, 10, 32],
  g2: [44],
  g4: [96, 98, 308, 310, 768, 770],
  g6: [2025, 2075, 2375, 2425, 2475, 2525, 3300, 3300, 3300, 3300, 3300, 3300, 3300, 3300],
  g7: [0],
  g8: [1800, 10980],
} as const;
const GROUP5_600_650 = [2025, 2075, 2100, 2125, 2200, 2525, 3300, 3300, 3300, 3300, 3300, 3300, 3300, 3300];
export const PARAMETER_VALUES: Readonly<Record<WiringModel, readonly (readonly number[])[]>> = {
  'harmony-600': [PARAMETERS_COMMON.g0, PARAMETERS_COMMON.g1, PARAMETERS_COMMON.g2, [1, 3, 5, 32],
    PARAMETERS_COMMON.g4, GROUP5_600_650, PARAMETERS_COMMON.g6, PARAMETERS_COMMON.g7, PARAMETERS_COMMON.g8],
  'harmony-650': [PARAMETERS_COMMON.g0, PARAMETERS_COMMON.g1, PARAMETERS_COMMON.g2, [10, 20, 8, 32],
    PARAMETERS_COMMON.g4, GROUP5_600_650, PARAMETERS_COMMON.g6, PARAMETERS_COMMON.g7, PARAMETERS_COMMON.g8],
  // The 650's, on the one compile of a Harmony 665 read; the 600's group 3 differs there.
  'harmony-665': [PARAMETERS_COMMON.g0, PARAMETERS_COMMON.g1, PARAMETERS_COMMON.g2, [10, 20, 8, 32],
    PARAMETERS_COMMON.g4, GROUP5_600_650, PARAMETERS_COMMON.g6, PARAMETERS_COMMON.g7, PARAMETERS_COMMON.g8],
  'harmony-700': [PARAMETERS_COMMON.g0, PARAMETERS_COMMON.g1, PARAMETERS_COMMON.g2, [3, 5, 10, 32],
    PARAMETERS_COMMON.g4, PARAMETERS_COMMON.g6, PARAMETERS_COMMON.g6, PARAMETERS_COMMON.g7, PARAMETERS_COMMON.g8],
};


/** The settings a configuration carries, MyHarmony's names in the comments. */
export interface WiringSettings {
  /** `GlowTime`, seconds the screen stays lit, section 292. */
  glowTime: number;
  /** `TiltSensor`: the flag `3F F101` where Logitech puts it, section 346. */
  tiltSensor: boolean;
  /** `RemoteAssistant`: the quiet list's and the idle resume's call into the Assistant's gate, section 345. */
  remoteAssistant: boolean;
  /**
   * The boot list's `3F F715` after `3F F632`: on the five Harmony 700 compiles made in 2026 and on neither
   * of the two from 2021 and 2023, nor on any Harmony 600 or 650 compile. Not a MyHarmony setting that
   * is known; whether the firmware version the service compiles for or the service's own generation
   * decides it is not established, so it is carried, and refused on a model that has never shown it.
   */
  bootStep: boolean;
  /**
   * Whether the tour's start list enters the welcome tour's first screen, the shown form, or marks it
   * seen and goes quiet, the skipped form, section 286. Shown on two of section 357's 21 compiles and on
   * three of the 22 of sections 356 to 358; a configuration that leaves the tour's screens out has the
   * skipped form, section 357.
   */
  tourShown: boolean;
  /**
   * Whether the start list restores the delays saved on the remote, section 303: `start`'s second call,
   * a list that clears the settings store's marks, reads every saved delay back into its variable, and
   * erases what no read marked. On every Logitech compile. A configuration without it leaves `start`
   * one call shorter and the configuration does not touch the store at start, so the configuration's
   * delay wins then. The restore itself, which lets a delay fixed on the remote override the configuration's, is
   * not built here: a configuration of ours builds it with the delays' save records, `withFourSlotDelaySaves` in
   * `delayfixing.ts`, and names it to the wiring as `start.reset`. An empty restore is not the same: by section 303's
   * reading it would erase every saved delay at every start.
   */
  delayRestore: boolean;
  /**
   * Whether the configuration carries Help, section 333, which every Logitech compile does. With it,
   * scan 6, read as All Off's, runs a list of Help's that can offer a "Fix it now" wizard instead of
   * switching off, and the idle entry binds Help's release and hold. Without it, which is a configuration of
   * ours today, R44, scan 6 selects the idle entry itself, which is where every path
   * of Help's list that runs none of Help's own lists ends, and the idle entry binds neither.
   */
  help: boolean;
  /**
   * Off's Help alone, where `help` is false: the idle entry binds Help's release, through `helpRelease` on the
   * location, to the help a build of ours gives Off, `withFourSlotOffHelp` in `help.ts`, while scan 6 still selects
   * the idle entry and Help held binds nothing. Absent means false; with `help`, which binds it too, it is not read.
   * No Logitech compile has this form, since every one carries `help` whole.
   */
  offHelp?: boolean;
  /**
   * Help held alone, where `help` is false: the idle entry binds Help's repeat to `helpHold`, which pushes the current
   * mode and enters the delay fixing menu a build of ours gives, `withFourSlotDelayMenu` in `delayfixing.ts`, as
   * Logitech's compiles bind it with `help`. Absent means false; with `help`, which binds it too, it is not read. No
   * Logitech compile has this form, since every one carries `help` whole.
   */
  delayFixing?: boolean;
}


export interface WiringSpec {
  model: WiringModel;
  settings: WiringSettings;
  /**
   * The three activity keys of base slot 9's entry 1, by scan, section 314: the entry each selects,
   * or `null` for an empty key, which calls a front list entering the "add an Activity" screen.
   */
  activityKeys: Readonly<Record<number, number | null>>;
  /**
   * How many activities the configuration has. Read off base slot 9's table, whose entries are the five
   * fixed ones, the leftover entry and one per activity, `FIXED_ENTRIES` plus the count, which equals the
   * name tree's activity count, `activityCount`, on the 23 compiles of section 360.
   */
  activityCount: number;
  deviceTimers: readonly DeviceTimer[];
  /**
   * Whether the configuration carries the thirty status screens the event map leads to, which every
   * Logitech compile does and which the firmware never draws from a configuration, section 355. Absent
   * means they are carried. Without them, as a configuration built from nothing is, the event map's default and every
   * code name the sync screen entry 5 enters, `NO_STATUS_SCREEN`, which draws nothing and binds
   * no key, so that no code names a mode the configuration does not hold.
   */
  statusScreens?: boolean;
  /** What the generated structures name and do not generate, by the names `wiringNeeds` lists. */
  lists: Readonly<Record<string, number>>;
  modes: Readonly<Record<string, number>>;
  variables: Readonly<Record<string, number>>;
  maps: Readonly<Record<string, number>>;
  entries: Readonly<Record<string, number>>;
}


// ---------------------------------------------------------------------------------------------------
// The catalogue: every generated structure per model, as templates over symbols.
// ---------------------------------------------------------------------------------------------------

/** The catalogue's form of an instruction other modules spell, `actions.ts` and `inventory.ts`. */
const asWiring = (one: { readonly opcode: number; readonly operand: number }): WiringInstruction =>
  ({ op: one.opcode, operand: one.operand });
const PUSH_MODE = asWiring(PUSH_MODE_INSTRUCTION);
const POP_MODE = asWiring(POP_MODE_INSTRUCTION);
/** The tilt sensor's flag, section 346. */
const TILT_FLAG = { op: 0x3f, operand: 0xf101 } as const;
/** The Harmony 700's later boot step, `WiringSettings.bootStep`. */
const BOOT_STEP = { op: 0x3f, operand: 0xf715 } as const;
/** Where it goes in the boot list, and so where a reader looks for it. */
const BOOT_STEP_AT = 2;
/** `0x1F 0xFB0k`, load k into the byte register before a call that tests it, section 140. */
const load = (k: number): WiringInstruction => ({ op: STATE_BAND, operand: (BYTE_REGISTER_LOAD << 8) | k });
const LOAD_ONE = load(1);
const LOAD_ZERO = load(0);
const LOAD_TWO = load(2);
/** `0x07 0xFFF6`, which entry 1 binds event `0x19` to as well; what it does is not read. */
const FFF6 = { op: 0x07, operand: 0xfff6 } as const;

/**
 * The comparisons the tree makes of the firmware's own variables, 0 to 17, whose numbers are the
 * firmware's and the same on every arch 14 compile, section 324: `0x71`, the form in the high byte and
 * the variable in the low one, section 140. Named by the variable and the form, not by a meaning: what
 * variables 9, 14, 15, 16 and 17 hold is not read here.
 */
const FIRMWARE_TEST = (form: number, variable: number): WiringInstruction => ({ op: CONDITION_OPCODE, operand: form | variable });
const ONE_ARMED = 0x0000;
const TWO_ARMED = CONDITION_TWO_ARMS;
/** `0x3F 0xD000`, which takes the next instruction as its argument, section 73. */
const SIX_BYTE = asWiring(DEFERRED);
/** The light lists' firmware operations, `0x1F` with high bytes `0xE8` and `0xE9`, the same on every compile. */
const E8 = (low: number): WiringInstruction => ({ op: 0x1f, operand: 0xe800 | low });
const E9 = (low: number): WiringInstruction => ({ op: 0x1f, operand: 0xe900 | low });

/** The screen key presses a shared list of their own serves in entry 2: scans 1 to 5, 7 to 9, 11, 34, 35. */
const ELEVEN_KEY_SCANS: ReadonlySet<number> = new Set([1, 2, 3, 4, 5, 7, 8, 9, 11, 34, 35]);
/**
 * The scan read as All Off's. Read from its binding in entry 1, whose every path that runs none of Help's
 * own lists ends by selecting the idle entry, which is All Off, section 335; not pressed on a remote to
 * check, and `reference/remotes/harmony-650/keys.md` lists All Off's scan as unmeasured.
 */
export const ALL_OFF_SCAN = 6;
/** Base slot 9's entries every configuration has: entries 0 to 4 and the leftover entry. */
export const FIXED_ENTRIES = 6;
/** The activity keys of entry 1: Watch a Movie, Watch TV and Listen to Music, section 314. */
export const ACTIVITY_KEY_SCANS = [1, 5, 7] as const;

/** A press tag for a scan, the key table's split, section 17. */
const press = (scan: number): number => (KEY_EVENT_PRESS << KEY_EVENT_SHIFT) | scan;
/** Every scan of the keypad, 1 to 54. */
const keypadScans = (): number[] =>
  Array.from({ length: KEYPAD_LAST_SCAN - KEYPAD_FIRST_SCAN + 1 }, (_, k) => KEYPAD_FIRST_SCAN + k);


interface TimerTemplate {
  name: string;
  /** Seconds, or the screen light's setting. */
  duration: number | 'glowTime';
  instruction: WiringInstruction;
}

interface Catalogue {
  screens: readonly string[];
  lists: Map<string, WiringInstruction[]>;
  front: string[];
  lead: WiringInstruction[];
  entries: EntryTemplate[];
  timers: TimerTemplate[];
}


/**
 * The lists the generated ones call: a tree of comparisons on the
 * firmware's own variables, whose numbers are the firmware's, and on three of the configuration's, the
 * low battery flag, the tour's mark and, on the Harmony 700, the variable the Assistant's gate tests.
 *
 * Most have one shape, 28 of the 40 on a Harmony 600 or 650, `[load k, call test]` and `test = [compare,
 * then, else]`, section 140: the compiler emits a comparison as a list of its own behind the list that
 * loads what it compares against. `branch` writes that pair. The arms are lists of their own where they
 * hold more than one instruction.
 *
 * Within these lists, 40 on a Harmony 600 or 650 and 78 on a Harmony 700, whether two call sites share
 * one list or each get a list of the same body is the compiler's, per model; elsewhere in the wiring,
 * section 347's own lists, sharing is the rule, `everyKey` alone called from over a hundred sites. Each
 * list has one name here, so a shared list is one name several templates call and a
 * repeated body is several names. Shared on all 23 compiles of section 360: `stopLights`, five callers;
 * `tour`, two where the Assistant is on. Also shared on the Harmony 700: `everyKey.on`, two, and
 * `entry1.0x27.shared` and `entry1.0x24.shared`, four each. Repeated: `lightOn` and `lightOnAgain` on
 * all 23, and on the Harmony 700 `cycle0` and `entry1.0x23.second` and six battery comparisons of one
 * body. The rebuild is exact about which, since `describeWiring` refuses one name at two indices and
 * `buildWiring` two names at one, and all 23 rebuild byte for byte.
 *
 * Measured per model over the 22 compiles of sections 356 to 358; the shapes are the same on every
 * compile of a model, the Harmony 600's and 650's identical. Three lists the generated ones call are
 * not built, and the description names them by index: the restore of saved delays, `start.reset`, R44; the
 * Assistant's gate, `assistantGate`, R50; and the Help list of scan 6, read as All Off's, `allOff`, R44. A
 * configuration of ours has none of the three today, `WiringSettings`.
 */
function conditionals(model: WiringModel, settings: WiringSettings, lists: Map<string, WiringInstruction[]>): void {
  const seven = model === 'harmony-700';
  const branch = (name: string, load: WiringInstruction, test: WiringInstruction, ...arms: WiringInstruction[]): void => {
    lists.set(name, [load, { call: `${name}.test` }]);
    lists.set(`${name}.test`, [test, ...arms]);
  };
  const lowBatteryPush = (name: string): void => branch(name, LOAD_ZERO, { test: 'lowBattery', form: ONE_ARMED }, PUSH_MODE);

  // `start`'s last call: with variable 16 at 1 the remote starts on "USB Connected".
  branch('start.last', LOAD_ONE, FIRMWARE_TEST(ONE_ARMED, 16), { call: 'start.last.usb' });
  lists.set('start.last.usb', [PUSH_MODE, { enter: 'usbConnected' }]);

  // Entry 1's event 0x27: last, `0x07 0xFFF6` while variable 9 is 1.
  branch('entry1.0x27.last', LOAD_ONE, FIRMWARE_TEST(ONE_ARMED, 9), FFF6);

  // Entry 1's event 0x10: the Low Battery screen while variable 9 is 2, and the battery screen after it
  // while it is 1, each pushed over the current mode.
  const battery = (name: string, load: WiringInstruction, screen: string): void => {
    branch(name, load, FIRMWARE_TEST(ONE_ARMED, 9), { call: `${name}.then` });
    lists.set(`${name}.then`, [PUSH_MODE, { enter: screen }, { call: 'everyKey' }]);
  };
  if (seven) {
    // On the Harmony 700 both sit behind a test of variable 14, and the second screen is "Please charge".
    branch('entry1.0x10.second', LOAD_ZERO, FIRMWARE_TEST(ONE_ARMED, 14), { call: 'entry1.0x10.second.then' });
    lists.set('entry1.0x10.second.then', [{ call: 'entry1.0x10.second.low' }, { call: 'entry1.0x10.second.charge' }]);
    battery('entry1.0x10.second.low', LOAD_TWO, 'lowBattery');
    battery('entry1.0x10.second.charge', LOAD_ONE, 'pleaseCharge');
  } else {
    battery('entry1.0x10.first', LOAD_TWO, 'lowBattery');
    battery('entry1.0x10.second', LOAD_ONE, 'batteryBlank');
  }

  // Entry 1's event 0x30, "Insert batteries": push the mode only while the low battery flag is 0.
  lowBatteryPush('entry1.0x30.first');

  // Entry 0's and 4's events, and the boot list's last call.
  branch('events', LOAD_ONE, FIRMWARE_TEST(TWO_ARMED, 14), E8(0x03), { call: 'events.1' });
  branch('events.1', LOAD_ONE, FIRMWARE_TEST(TWO_ARMED, 16), E8(0x03), { call: 'events.2' });
  branch('events.2', LOAD_TWO, FIRMWARE_TEST(TWO_ARMED, 9), E8(0x00), E8(0x04));
  // `events`, `elevenKeys` and `everyKey` were already `[load 1, call <name>.test]` above, so `branch`
  // writes each again unchanged and adds its comparison.

  // The light: stop both light timers and the light off, then light the screen and start one of them.
  lists.set('stopLights', [{ stop: 'lightOn' }, { stop: 'lightOnAgain' }, { stop: 'lightOff' }]);
  const relight = (name: string, extra: WiringInstruction[], timer?: string): void => {
    lists.set(name, [{ call: 'stopLights' }, E9(0x0c), ...extra, ...(timer === undefined ? [] : [{ start: timer }])]);
  };
  // The eleven screen keys of entry 2.
  branch('elevenKeys', LOAD_ONE, FIRMWARE_TEST(TWO_ARMED, 14), E9(0x0c), { call: 'elevenKeys.1' });
  branch('elevenKeys.1', LOAD_ONE, FIRMWARE_TEST(TWO_ARMED, 16), E9(0x0c), { call: 'elevenKeys.2' });
  branch('elevenKeys.2', LOAD_TWO, FIRMWARE_TEST(TWO_ARMED, 9), { call: 'elevenKeys.again' }, { call: 'elevenKeys.on' });
  relight('elevenKeys.again', [], 'lightOnAgain');
  relight('elevenKeys.on', [], 'lightOn');
  // Every other key.
  if (seven) {
    branch('everyKey', LOAD_ONE, FIRMWARE_TEST(TWO_ARMED, 14), { call: 'everyKey.on' }, { call: 'everyKey.1' });
    relight('everyKey.on', [E9(0x18)], 'lightOn');
    branch('everyKey.1', LOAD_ONE, FIRMWARE_TEST(TWO_ARMED, 16), { call: 'everyKey.lit' }, { call: 'everyKey.2' });
    relight('everyKey.lit', [E9(0x18)]);
    branch('everyKey.2', LOAD_TWO, FIRMWARE_TEST(TWO_ARMED, 9), { call: 'everyKey.again' }, { call: 'everyKey.on' });
    relight('everyKey.again', [E9(0x18)], 'lightOnAgain');
  } else {
    branch('everyKey', LOAD_ONE, FIRMWARE_TEST(TWO_ARMED, 16), { call: 'everyKey.lit' }, { call: 'everyKey.1' });
    relight('everyKey.lit', [E9(0x18)]);
    branch('everyKey.1', LOAD_TWO, FIRMWARE_TEST(TWO_ARMED, 9), { call: 'everyKey.again' }, { call: 'everyKey.on' });
    relight('everyKey.again', [E9(0x18)], 'lightOnAgain');
    relight('everyKey.on', [E9(0x18)], 'lightOn');
  }
  // The screen light's tick.
  branch('lightTick', LOAD_ZERO, FIRMWARE_TEST(TWO_ARMED, 17), { call: 'lightTick.off' }, { start: 'lightTick' });
  lists.set('lightTick.off', [E9(0x03), { start: 'lightOff' }]);

  // The idle entry's enter list: Off, section 356, once the tour's mark is 1, section 357; then, with
  // variable 16's other comparison, the Assistant's gate or the location map behind `0x3F 0xD000`.
  branch('idleEnter.first', LOAD_ONE, { test: 'tourMark', form: ONE_ARMED }, { enter: 'off' });
  branch('idleEnter.second', LOAD_ONE, FIRMWARE_TEST(ONE_ARMED | 0x0100, 16), { call: 'idleEnter.second.then' });
  lists.set('idleEnter.second.then', [
    SIX_BYTE, settings.remoteAssistant ? { call: 'assistantGate' } : { map: 'locationMap', on: 'location' },
  ]);

  // The tour's start list, section 357: the mark, then the tour's first screen or the quiet list.
  lists.set('tour', [{ write: 'tourMark', value: 1 }, settings.tourShown ? { enter: 'tourFirst' } : { call: 'quiet' }]);

  if (!seven) return;
  // The Harmony 700's own: its USB screen's leave handler's second call, the battery events 0x23 to
  // 0x25, 0x1E and 0x30, and the list entry 1's events 0x27, 0x10 and 0x1F and the quiet list share.
  branch('usbLeave.second', LOAD_ZERO, { test: 'assistantSeen', form: ONE_ARMED }, { map: 'usbLeaveMap', on: 'location' });
  lowBatteryPush('entry1.0x23.first');
  lists.set('entry1.0x23.second', [{ enter: 'frame0' }, { start: 'cycle1' }]);
  branch('entry1.0x27.shared', LOAD_ONE, FIRMWARE_TEST(ONE_ARMED, 14), { call: 'entry1.0x27.shared.then' });
  branch('entry1.0x27.shared.then', LOAD_ZERO, FIRMWARE_TEST(TWO_ARMED, 15), { call: 'entry1.0x27.shared.off' }, { call: 'entry1.0x27.shared.on' });
  branch('entry1.0x27.shared.off', LOAD_ZERO, FIRMWARE_TEST(ONE_ARMED, 16), { op: 0x3f, operand: 0xf201 });
  branch('entry1.0x27.shared.on', LOAD_ONE, FIRMWARE_TEST(ONE_ARMED, 16), { op: 0x3f, operand: 0xf200 });
  lowBatteryPush('entry1.0x24.first');
  lists.set('entry1.0x24.shared', [{ stop: 'cycle1' }, { stop: 'cycle2' }, { stop: 'cycle3' }, { stop: 'cycle0' }]);
  lowBatteryPush('entry1.0x25.third');
  branch('entry1.0x1e.third', LOAD_ONE, FIRMWARE_TEST(ONE_ARMED | 0x0400, 9), FFF6);
  lists.set('entry1.0x1e.fourth', [{ call: 'entry1.0x24.shared' }, { call: 'entry1.0x1e.fourth.1' }]);
  branch('entry1.0x1e.fourth.1', LOAD_ONE, FIRMWARE_TEST(TWO_ARMED, 9), { call: 'entry1.0x1e.fourth.charge' }, { call: 'entry1.0x1e.fourth.2' });
  lists.set('entry1.0x1e.fourth.charge', [{ call: 'entry1.0x1e.fourth.charge.push' }, { enter: 'pleaseCharge' }]);
  lowBatteryPush('entry1.0x1e.fourth.charge.push');
  branch('entry1.0x1e.fourth.2', LOAD_TWO, FIRMWARE_TEST(TWO_ARMED, 9), { call: 'entry1.0x1e.fourth.low' }, { call: 'entry1.0x1e.fourth.pop' });
  lists.set('entry1.0x1e.fourth.low', [{ call: 'entry1.0x1e.fourth.low.push' }, { enter: 'lowBattery' }]);
  lowBatteryPush('entry1.0x1e.fourth.low.push');
  branch('entry1.0x1e.fourth.pop', LOAD_ONE, { test: 'lowBattery', form: ONE_ARMED }, POP_MODE);
}

/**
 * Every generated structure for one model and one set of settings and activity keys.
 *
 * The list names are this module's. Where a list's purpose is read it is named after it; otherwise
 * after where it is bound: `entry1.0x26` is entry 1's binding of tag `0x26`. Names with a dot after a
 * list's own name are the description's lists that list calls.
 */
function catalogue(
  model: WiringModel, settings: WiringSettings, activityKeys: Readonly<Record<number, number | null>>, activityCount: number,
): Catalogue {
  const seven = model === 'harmony-700';
  const lists = new Map<string, WiringInstruction[]>();
  const tilt = (body: WiringInstruction[]): WiringInstruction[] => (settings.tiltSensor ? [...body, TILT_FLAG] : body);

  // The shared lists every key press runs, entries 0 and 2 to 4 and the boot list's stack, section 333.
  lists.set('boot', [
    { op: 0x3f, operand: 0xf00a }, { op: 0x3f, operand: 0xf632 },
    ...(settings.bootStep ? [BOOT_STEP] : []),
    { op: 0x1f, operand: 0xfe01 }, { op: 0x1f, operand: 0xfefe }, { op: 0x1f, operand: 0xfefd },
    { op: 0x1f, operand: 0xfefc }, { op: 0x1f, operand: 0xfe02 }, { call: 'events' },
  ]);
  lists.set('events', [LOAD_ONE, { call: 'events.test' }]);
  lists.set('everyKey', [LOAD_ONE, { call: 'everyKey.test' }]);
  lists.set('elevenKeys', [LOAD_ONE, { call: 'elevenKeys.test' }]);
  // The list the lead names twice, entry points 6 and 10, and the tour's last Exit, section 286.
  // On the Harmony 700 it opens with the call entry 1's events 0x27, 0x10 and 0x1F make too.
  lists.set('quiet', tilt([
    ...(seven ? [{ call: 'entry1.0x27.shared' }] : []),
    { call: 'everyKey' },
    settings.remoteAssistant ? { call: 'assistantGate' } : { map: 'locationMap', on: 'location' },
  ]));

  // The leftover entry's lists, section 329: `S` and `F` bracket both.
  lists.set('idleEnter', [
    { call: 'idleEnter.first' }, { map: 'idleEnterMap', on: 'location' }, { write: 'start', value: 1 },
    { write: 'flag', value: 0 }, { call: 'idleEnter.second' }, { map: 'idleMap', on: 'location' },
    { write: 'start', value: 0 },
  ]);
  lists.set('idleResume', [
    { write: 'start', value: 1 }, { write: 'flag', value: 0 },
    settings.remoteAssistant ? { call: 'assistantGate' } : { map: 'locationMap', on: 'location' },
    { map: 'idleMap', on: 'location' }, { write: 'start', value: 0 },
  ]);
  // Help held five seconds while no activity runs, Help's delay fixing screen, R44.
  if (settings.help || settings.delayFixing === true) lists.set('helpHold', [PUSH_MODE, { enter: 'delayFixing' }]);

  // The timers' lists.
  lists.set('lightOff', [{ op: 0x1f, operand: 0xe900 }, TILT_FLAG]);
  lists.set('lightOn', [{ op: 0x1f, operand: 0xe910 }, { call: 'lightTick' }]);
  lists.set('lightOnAgain', [{ op: 0x1f, operand: 0xe910 }, { call: 'lightTick' }]);
  lists.set('lightTick', [LOAD_ZERO, { call: 'lightTick.test' }]);
  if (seven) {
    lists.set('cycle1', [{ enter: 'frame1' }, { start: 'cycle2' }]);
    lists.set('cycle2', [{ enter: 'frame2' }, { start: 'cycle3' }]);
    lists.set('cycle3', [{ enter: 'frame3' }, { start: 'cycle0' }]);
    lists.set('cycle0', [{ enter: 'frame0' }, { start: 'cycle1' }]);
  }
  conditionals(model, settings, lists);

  // The front, in the order the compiler emits it. First what the firmware's screens bind: the Harmony
  // 700's USB screen's leave handler, then the Low Battery screen's Exit.
  const front: string[] = [];
  const addFront = (name: string, body: WiringInstruction[]): void => {
    lists.set(name, body);
    front.push(name);
  };
  if (seven) addFront('usbLeave', [{ call: 'usbLeave.first' }, { call: 'usbLeave.second' }]);
  addFront('lowBatteryExit', [POP_MODE, { write: 'lowBattery', value: 0 }]);
  // The lead's four start up entry points, then the learned command's screen.
  // `start.reset` is the restore of the delays saved on the remote, section 303, which the description names and
  // `delayfixing.ts` builds. Without it the start list goes straight to the idle entry.
  addFront('start', settings.delayRestore
    ? [{ call: 'boot' }, { call: 'start.reset' }, { select: 'idle' }, { call: 'start.last' }]
    : [{ call: 'boot' }, { select: 'idle' }, { call: 'start.last' }]);
  addFront('startUsb', [{ call: 'boot' }, { enter: 'usbConnected' }]);
  addFront('startTour', [{ call: 'boot' }, { call: 'tour' }]);
  addFront('startUpgraded', [{ call: 'boot' }, { enter: 'upgradeSuccessful' }]);
  addFront('learned', [{ enter: 'commandReceived' }, { start: 'usbReturn' }]);

  // Entry 1: the firmware's events, the activity keys and a few screen keys, section 314.
  const entry1 = new Map<number, WiringInstruction | { front: WiringInstruction[] }>();
  if (seven) {
    entry1.set(0x23, { front: [{ call: 'entry1.0x23.first' }, { call: 'entry1.0x23.second' }, { call: 'everyKey' }] });
  }
  entry1.set(press(11), { op: 0x0f, operand: 0xffa0 });
  entry1.set(0x26, { front: [{ call: 'events' }, { call: 'everyKey' }, PUSH_MODE, { enter: 'usbConnected' }] });
  entry1.set(0x27, {
    front: seven
      ? [{ call: 'events' }, { call: 'everyKey' }, { call: 'entry1.0x27.shared' }, POP_MODE, { call: 'entry1.0x27.last' }]
      : [{ call: 'events' }, { call: 'everyKey' }, POP_MODE, { call: 'entry1.0x27.last' }],
  });
  if (seven) {
    entry1.set(0x24, { front: [{ call: 'entry1.0x24.first' }, { call: 'entry1.0x24.shared' }, { enter: 'unableToCharge' }, { call: 'everyKey' }] });
    entry1.set(0x25, { front: [{ op: 0x3f, operand: 0xf200 }, { call: 'entry1.0x24.shared' }, { call: 'entry1.0x25.third' }, { enter: 'batteryBlank' }, { call: 'everyKey' }] });
  }
  entry1.set(press(35), { op: 0x0f, operand: 0xffa1 });
  // Scan 4's press maps the location, which reaches the activity menu, or with no activity at all pushes
  // the "add Activities" placeholder. `harvest_650_two_devices`, a Harmony 650, is the one compile with no
  // activity, so the rule is one sample's; on the Harmony 700 it is ours, section 382, and `buildWiring`
  // refuses it on the Harmony 600.
  const noActivities = activityCount === 0;
  entry1.set(press(4), {
    front: noActivities
      ? [{ write: 'menuMarker', value: 0 }, PUSH_MODE, { enter: 'addActivities' }]
      : [{ write: 'menuMarker', value: 0 }, { map: 'locationMap', on: 'location' }],
  });
  // Scan 6, read as All Off's. With Help, a list of Help's that may offer a "Fix it now" wizard before
  // switching off, carried and not built, R44; without, the Off key map itself, section 335.
  entry1.set(press(ALL_OFF_SCAN), settings.help ? { call: 'allOff' } : { select: 'idle' });
  entry1.set(0x2d, { op: 0x07, operand: 0xfffa });
  entry1.set(0x10, {
    front: seven ? [{ call: 'entry1.0x27.shared' }, { call: 'entry1.0x10.second' }] : [{ call: 'entry1.0x10.first' }, { call: 'entry1.0x10.second' }],
  });
  entry1.set(0x30, {
    front: seven
      ? [{ call: 'entry1.0x30.first' }, { call: 'entry1.0x24.shared' }, { enter: 'insertBatteries' }, { call: 'everyKey' }]
      : [{ call: 'entry1.0x30.first' }, { enter: 'insertBatteries' }, { call: 'everyKey' }],
  });
  entry1.set(0x19, { op: 0x07, operand: 0xfff6 });
  if (seven) {
    entry1.set(0x1f, { front: [{ call: 'events' }, { call: 'everyKey' }, { call: 'entry1.0x27.shared' }] });
    entry1.set(0x1e, {
      front: [{ call: 'everyKey' }, { op: 0x3f, operand: 0xf200 }, { call: 'entry1.0x1e.third' }, { call: 'entry1.0x1e.fourth' }, { write: 'lowBattery', value: 0 }],
    });
  }
  for (const scan of ACTIVITY_KEY_SCANS) {
    const entry = activityKeys[scan];
    if (entry === undefined) throw new WiringError(`activity key ${scan} is neither an entry nor empty`);
    entry1.set(press(scan), entry === null ? { front: [PUSH_MODE, { enter: 'addActivityHere' }] } : { select: `activityKey${scan}` });
  }
  const entry1Ties = new Map(seven ? [tie(0x81, 0xa3), tie(0x86, 0x2d)] : [tie(0xa3, 0x81), tie(0x86, 0x2d)]);
  const entry1Bindings = new Map<number, WiringInstruction>();
  for (const tag of tagSlotOrder([...entry1.keys()], entry1Ties)) {
    const binding = entry1.get(tag)!;
    if ('front' in binding) {
      const name = ACTIVITY_KEY_SCANS.some((scan) => press(scan) === tag) ? `emptyKey${tag & 0x3f}` : `entry1.0x${tag.toString(16)}`;
      addFront(name, binding.front);
      entry1Bindings.set(tag, { call: name });
    } else {
      entry1Bindings.set(tag, binding);
    }
  }
  // Entry 2's one binding that is not a key press closes the front. It exists only with the tilt
  // sensor on, list and binding both, so `0x17` is read as the tilt event, section 347.
  if (settings.tiltSensor) addFront('entry2.0x17', [{ call: 'everyKey' }, TILT_FLAG]);

  const allPresses = (to: (scan: number) => WiringInstruction): Map<number, WiringInstruction> =>
    new Map(keypadScans().map((scan) => [press(scan), to(scan)]));
  const entry2 = allPresses((scan) => ({ call: ELEVEN_KEY_SCANS.has(scan) ? 'elevenKeys' : 'everyKey' }));
  if (settings.tiltSensor) entry2.set(0x17, { call: 'entry2.0x17' });
  const entry3 = allPresses(() => ({ call: 'everyKey' }));
  if (seven) entry3.set(0x1e, { op: 0x07, operand: 0xfffb });
  const events = (tags: number[]): Map<number, WiringInstruction> => new Map(tags.map((t) => [t, { call: 'events' }]));
  const none = new Map<string, readonly [number, number]>();

  const entries: EntryTemplate[] = [
    { index: 0, wide: true, bindings: events([0x1a, 0x1b, 0x1c, 0x1d]), ties: none },
    { index: 1, wide: false, bindings: entry1Bindings, ties: entry1Ties },
    { index: 2, wide: true, bindings: entry2, ties: new Map([tie(0x17, 0x9e)]) },
    { index: 3, wide: true, bindings: entry3, ties: new Map([tie(0x1e, 0x97)]) },
    { index: 4, wide: true, bindings: events([0x18, 0x19]), ties: none },
    {
      index: 'idle', wide: false, ties: none,
      bindings: new Map<number, WiringInstruction>([
        [0x01, { call: 'idleEnter' }], [0x05, { call: 'idleResume' }],
        // Help's release and hold, scan 3, section 333: Help's and only with it, or Off's Help alone with its release and
        // the delay fixing alone with its hold.
        ...(settings.help || settings.offHelp === true ? [[0x43, { map: 'helpRelease', on: 'location' }]] as const : []),
        ...(settings.help || settings.delayFixing === true ? [[0xc3, { call: 'helpHold' }]] as const : []),
      ]),
    },
  ];

  const lead: WiringInstruction[] = [
    { enter: 'terminateEntry' }, { call: 'start' }, { call: 'startUsb' }, { call: 'startTour' },
    { call: 'startUpgraded' }, { enter: 'startUpdate' }, { call: 'quiet' }, { enter: 'readyToLearn' },
    { call: 'learned' }, { enter: 'startUpgrade' }, { call: 'quiet' },
  ];

  const timers: TimerTemplate[] = [
    { name: 'lightOff', duration: 10, instruction: settings.tiltSensor ? { call: 'lightOff' } : { op: 0x1f, operand: 0xe900 } },
    ...(seven
      ? (['cycle1', 'cycle2', 'cycle3', 'cycle0'] as const).map((name) => ({ name, duration: 2, instruction: { call: name } }))
      : []),
    { name: 'lightOn', duration: 'glowTime', instruction: { call: 'lightOn' } },
    { name: 'lightTick', duration: 2, instruction: { call: 'lightTick' } },
    { name: 'lightOnAgain', duration: 10, instruction: { call: 'lightOnAgain' } },
    { name: 'usbReturn', duration: 3, instruction: { enter: 'usbConnected' } },
  ];
  if (!settings.tiltSensor) lists.delete('lightOff');

  return { screens: FIRMWARE_SCREENS[model], lists, front, lead, entries, timers };
}


// ---------------------------------------------------------------------------------------------------
// Building.
// ---------------------------------------------------------------------------------------------------

/** The symbols this module generates for a catalogue: the firmware's screens, the front, the timers. */
function generatedSymbols(cat: Catalogue, timerOrder: string[]): Symbols {
  const out = emptySymbols();
  cat.screens.forEach((name, k) => out.modes.set(name, k));
  cat.front.forEach((name, k) => out.lists.set(name, k));
  timerOrder.forEach((name, k) => { if (name !== '') out.timers.set(name, k); });
  return out;
}

/**
 * The symbols a description has to supply for these settings, by kind: every one the catalogue names and
 * does not generate. A builder that numbers a configuration itself, `empty.ts`, allocates
 * exactly these; `describeWiring` reads the same ones off a compile.
 */
export function wiringNeeds(
  model: WiringModel, settings: WiringSettings, activityKeys: Readonly<Record<number, number | null>>, activityCount: number,
): Record<'lists' | 'modes' | 'variables' | 'maps' | 'entries', string[]> & { frontLength: number } {
  const cat = catalogue(model, settings, activityKeys, activityCount);
  const generated = generatedSymbols(cat, timerOrder(cat, []));
  const out = { lists: new Set<string>(), modes: new Set<string>(), variables: new Set<string>(), maps: new Set<string>(), entries: new Set<string>() };
  const add = (kind: SymbolKind, name: string): void => {
    // No four slot catalogue queues a screen program, and its timers are all generated.
    if (kind === 'timers' || kind === 'programs' || generated[kind].has(name)) return;
    if (kind === 'entries' && name.startsWith('activityKey')) return;
    out[kind].add(name);
  };
  const named = (ins: WiringInstruction): void => { for (const [kind, name] of namedBy(ins)) add(kind, name); };
  for (const [name, body] of cat.lists) { add('lists', name); body.forEach(named); }
  cat.lead.forEach(named);
  for (const one of cat.entries) {
    if (typeof one.index === 'string') add('entries', one.index);
    for (const ins of one.bindings.values()) named(ins);
  }
  for (const one of cat.timers) named(one.instruction);
  return {
    lists: [...out.lists], modes: [...out.modes], variables: [...out.variables], maps: [...out.maps], entries: [...out.entries],
    frontLength: cat.front.length,
  };
}

/** The firmware's timers with the device timers at their places: a name per index, `''` for a device's. */
function timerOrder(cat: Catalogue, deviceTimers: readonly DeviceTimer[]): string[] {
  const total = cat.timers.length + deviceTimers.length;
  const slots: (string | undefined)[] = new Array(total);
  for (const one of deviceTimers) {
    checkRange('a device timer\'s place', one.at, total - 1);
    if (slots[one.at] !== undefined) throw new WiringError(`two device timers at ${one.at}`);
    slots[one.at] = '';
  }
  let next = 0;
  for (let k = 0; k < total; k += 1) if (slots[k] === undefined) slots[k] = cat.timers[next++]!.name;
  return slots as string[];
}

/**
 * The base slot 10 index this module generates for one of its front lists, for a structure built
 * elsewhere that calls it: the Low Battery screen's Exit, `lowBatteryExit`, and the Harmony 700's "USB
 * Connected" leave handler, `usbLeave`, both bound in the firmware's own screens, section 357. Refused
 * for a name the front does not hold for that model.
 */
export function wiringFrontIndex(spec: Pick<WiringSpec, 'model' | 'settings' | 'activityKeys' | 'activityCount'>, name: string): number {
  const index = catalogue(spec.model, spec.settings, spec.activityKeys, spec.activityCount).front.indexOf(name);
  if (index < 0) throw new WiringError(`a ${spec.model}'s front holds no list ${JSON.stringify(name)}`);
  return index;
}

/** The longest glow time, a timer's duration being sixteen bits. */
const LONGEST_GLOW_TIME = 0xffff;

/**
 * **Why a glow time of `seconds` is refused**, or undefined where it is taken: anything but a whole number from 0 to a
 * timer's sixteen bits. The one rule `buildWiring` refuses by, in the words the range check gave before it was a rule of
 * its own, and the one the family's judgement of a document's `GlowTime` asks, `FOUR_SLOT_SETTINGS`, so the toolkit's
 * change, its check and the build say the same of a value.
 */
export function glowTimeRefusal(seconds: unknown): string | undefined {
  if (typeof seconds === 'number' && Number.isInteger(seconds) && seconds >= 0 && seconds <= LONGEST_GLOW_TIME) return undefined;

  return `a glow time ${String(seconds)} is outside 0 to ${LONGEST_GLOW_TIME}`;
}

/**
 * The model a skin names, or a refusal. A regional printing the table does not name is read as its twin, by the rule a
 * build lays it out by, `laidOutAs`: a configuration stating the European 650's 74 or the European 700's 69 is laid out
 * as the 650's or the 700's and states its own number, so its wiring is its twin's. Without this the saved delays of a
 * European 650 or 700 could not be held against the configuration a sync was about to write to it, since that reading
 * takes the wiring apart, and the sync stopped there with nothing written.
 */
export function wiringModelOfSkin(skin: number): WiringModel {
  const model = WIRING_SKINS.get(laidOutAs(skin, WIRING_SKIN_SET));
  if (model === undefined) throw new WiringError(`skin ${skin} is not a Harmony 600, 650, 665 or 700 measured here`);
  return model;
}

/**
 * Build the wiring from a description, as pieces `withWiring` puts in a layout.
 *
 * Refuses a glow time outside a timer's sixteen bits, an activity key that is neither, a device timer
 * outside the table or two at one place, a symbol the description lacks, and a value too wide for the
 * field it goes in.
 */
export function buildWiring(spec: WiringSpec): BuiltWiring {
  const glow = glowTimeRefusal(spec.settings.glowTime);
  if (glow !== undefined) throw new WiringError(glow);
  if (spec.settings.bootStep && spec.model !== 'harmony-700') {
    throw new WiringError(`no ${spec.model} compile carries the boot list's 3F F715`);
  }
  // The Harmony 700's USB leave handler compares the variable the Assistant's gate compares, and no
  // Harmony 700 compile with the Assistant off has been read, so what Logitech's compiler writes then is
  // not known. Off is a configuration of ours: the handler keeps the shape of
  // Logitech's 700 compiles and compares a variable of ours that nothing writes, so it holds its first
  // value and the handler always maps the location through `usbLeaveMap`. Our choice, section 382; the
  // variable is the configuration's own, past the firmware's eighteen, so the firmware reads nothing into it.
  // With no activity, scan 4 pushes the "add Activities" placeholder; that is one Harmony 650 compile's.
  // What Logitech's compiler binds there with activities and every activity key empty is not read, and
  // this binds what it binds with any activity, the location map that reaches the activity menu: our
  // choice, for an activity of the Custom type on a configuration of ours, section 379.
  const emptyKeys = ACTIVITY_KEY_SCANS.filter((scan) => spec.activityKeys[scan] === null).length;
  if (!Number.isInteger(spec.activityCount) || spec.activityCount < 0) throw new WiringError(`${spec.activityCount} activities is not a count`);
  // No activity is one Harmony 650 compile's, and on the Harmony 700 and 600 a configuration of ours that
  // carries the 650's form over, sections 382 and 387.
  if (spec.activityCount === 0 && emptyKeys !== ACTIVITY_KEY_SCANS.length) throw new WiringError('an activity key selects an entry and there is no activity');
  const cat = catalogue(spec.model, spec.settings, spec.activityKeys, spec.activityCount);
  const order = timerOrder(cat, spec.deviceTimers);
  const generated = generatedSymbols(cat, order);
  const symbols = emptySymbols();
  for (const kind of Object.keys(symbols) as SymbolKind[]) for (const [k, v] of generated[kind]) symbols[kind].set(k, v);
  const fill = (kind: SymbolKind, given: Readonly<Record<string, number>>): void => {
    for (const [name, value] of Object.entries(given)) {
      if (generated[kind].has(name)) throw new WiringError(`${ONE[kind]} ${JSON.stringify(name)} is generated, not described`);
      symbols[kind].set(name, value);
    }
  };
  fill('lists', spec.lists);
  fill('modes', spec.modes);
  fill('variables', spec.variables);
  fill('maps', spec.maps);
  fill('entries', spec.entries);
  for (const scan of ACTIVITY_KEY_SCANS) {
    const entry = spec.activityKeys[scan];
    if (entry !== null && entry !== undefined) symbols.entries.set(`activityKey${scan}`, entry);
  }

  const described = new Map<ContainerPiece, number[]>();
  const made = (bytes: Uint8Array, owner: string, marks: number[], refs: PieceRef[] = []): ContainerPiece => {
    const p = piece(bytes, owner, refs);
    described.set(p, marks);
    return p;
  };

  // Base slot 2: capacity, then the region's two ends, which are addresses outside the container.
  const logArea = buildLogArea(WIRING_ARCHITECTURE);
  described.set(logArea, []);

  // Base slot 4: status code k enters the firmware screen after the model's own screens, or with no status
  // screens carried, every code the one blank screen that binds nothing.
  const carried = spec.statusScreens !== false;
  const base = carried ? cat.screens.length : cat.screens.indexOf(NO_STATUS_SCREEN);
  // Its base is what the description reads to tell the two forms apart, section 375.
  const eventMap = made(buildEventMap(base, EVENT_COUNT, carried), 'slot-4-event', [0, 1, 2]);

  // Base slot 8's leading list.
  const lead = encodeList(cat.lead, symbols, generated);
  const leadingList = made(lead.bytes, 'slot-8-list', lead.described);

  // Base slot 15, the model's values: none of it is the description's.
  const { table: parameterTable, groups } = buildParameterBlock(WIRING_ARCHITECTURE, { groups: PARAMETER_VALUES[spec.model] });
  for (const p of [parameterTable, ...groups]) described.set(p, []);

  // Base slot 12: the firmware's timers and the device timers at their places.
  const byName = new Map(cat.timers.map((t) => [t.name, t]));
  let device = 0;
  const sortedDevice = [...spec.deviceTimers].sort((a, b) => a.at - b.at);
  const timerRecords = order.map((name) => {
    const w = new Writer(TIMER_RECORD_LENGTH).u8(TIMER_KIND_SCHEDULED);
    if (name === '') {
      const one = sortedDevice[device++]!;
      w.u24(checkRange('a device timer\'s duration', one.duration, 0xffffff));
      w.u16(checkRange('an operand', one.instruction.operand, 0xffff)).u8(checkRange('an opcode', one.instruction.opcode, 0xff));
      return made(w.bytes, 'slot-12-record', [1, 2, 3, 4, 5, 6]);
    }
    const t = byName.get(name)!;
    const marks: number[] = [];
    if (t.duration === 'glowTime') {
      w.u24(spec.settings.glowTime);
      marks.push(1, 2, 3);
    } else {
      w.u24(t.duration);
    }
    const e = encode(t.instruction, symbols, generated);
    w.u16(e.operand).u8(e.opcode);
    for (const at of e.described) marks.push(4 + at);
    // The opcode is what tells a firmware timer from a device's, so the description is read there.
    if (!marks.includes(6)) marks.push(6);
    return made(w.bytes, 'slot-12-record', marks);
  });
  const ttable = new Writer(1 + 3 * timerRecords.length).u8(timerRecords.length);
  for (let k = 0; k < timerRecords.length; k += 1) ttable.u24(0);
  const timerTable = made(ttable.bytes, 'slot-12-table', [], timerRecords.map((to, k) => ({ at: 1 + 3 * k, to, offset: 0 })));

  // Base slot 9's entries.
  const entries = new Map<number, ContainerPiece>();
  for (const template of cat.entries) {
    const index = typeof template.index === 'number' ? template.index : lookup(symbols, 'entries', template.index);
    const e = encodeEntry(template, symbols, generated);
    const marks = [...e.described];
    // Entry 1's activity keys: whether each selects or calls is the description's, read off the opcode.
    if (template.index === 1) {
      const order1 = orderOf(template);
      for (const scan of ACTIVITY_KEY_SCANS) marks.push(1 + 4 * order1.indexOf(press(scan)) + 3);
      // So is whether scan 6, read as All Off's, calls Help's list or selects the idle entry: `help`.
      marks.push(1 + 4 * order1.indexOf(press(ALL_OFF_SCAN)) + 3);
    }
    if (entries.has(index)) throw new WiringError(`base slot 9 entry ${index} is built twice`);
    entries.set(index, made(e.bytes, 'slot-9-list', marks));
  }

  // Base slot 10: the front at its generated indices, the shared lists at the description's.
  const lists = new Map<number, ContainerPiece>();
  const listNames = new Map<number, string>();
  for (const [name, body] of cat.lists) {
    const index = lookup(symbols, 'lists', name);
    const e = encodeList(body, symbols, generated);
    const marks = [...e.described];
    // The quiet list's second instruction says whether the Remote Assistant is on: read there.
    if (name === 'quiet') marks.push(1 + 3 * (spec.model === 'harmony-700' ? 2 : 1) + 2);
    // So does the boot list's third instruction, for the boot step.
    if (name === 'boot') marks.push(...[0, 1, 2].map((at) => 1 + 3 * BOOT_STEP_AT + at));
    // The start list's second instruction, a call or a select, says whether delays are restored, and the
    // tour's second, an enter or a call, whether the tour is shown.
    if (name === 'start' || name === 'tour') marks.push(1 + 3 * 1 + 2);
    if (lists.has(index)) throw new WiringError(`action list ${index} is built twice, as ${listNames.get(index)} and as ${name}`);
    lists.set(index, made(e.bytes, 'slot-10-list', marks));
    listNames.set(index, name);
  }

  return {
    logArea, eventMap, leadingList, parameterTable, parameterGroups: groups, timerTable, timerRecords,
    entries, lists, listNames, frontLength: cat.front.length, described,
  };
}

// ---------------------------------------------------------------------------------------------------
// Reading a description back off a laid out container.
// ---------------------------------------------------------------------------------------------------


/**
 * What a layout's wiring is shaped by and the description's symbols are not: the model, the timers a
 * device owns, the tilt sensor's flag, how many activities base slot 9 holds and how each activity key is
 * bound. Read off the bytes alone, so it reads a layout whose wiring a composer has just made stale, which
 * is what `rewiredForActivities` needs it for.
 */
function wiringShape(layout: ContainerLayout): {
  model: WiringModel; entryPieces: ContainerPiece[]; firmware: ContainerPiece[]; deviceTimers: DeviceTimer[];
  tiltSensor: boolean; activityCount: number; activityKeys: Record<number, number | null>; probe: Catalogue;
} {
  const model = wiringModelOfSkin(layout.skin);
  const entryPieces = tableTargets(tablePiece(layout, HANDLER_TABLE_SLOT));
  const timerPieces = tableTargets(tablePiece(layout, TIMER_SLOT));
  const instructionAt = (bytes: Uint8Array, at: number): { operand: number; opcode: number } => ({ operand: u16(bytes, at), opcode: u8(bytes, at + 2) });

  // The timers: a device's writes a variable, the firmware's do not, 13 of 13.
  const deviceTimers: DeviceTimer[] = [];
  const firmware: ContainerPiece[] = [];
  timerPieces.forEach((p, at) => {
    const ins = instructionAt(p.bytes, 4);
    if (ins.opcode >= 0x80) deviceTimers.push({ at, duration: u24(p.bytes, 1), instruction: ins });
    else firmware.push(p);
  });
  const tiltSensor = u8(firmware[0]!.bytes, 6) === 0x7f;

  // Entry 1's activity keys, at the places the generated order puts them.
  // The activity count is the frame's: base slot 9's entries less the fixed five and the leftover entry.
  const activityCount = entryPieces.length - FIXED_ENTRIES;
  if (activityCount < 0) throw new WiringError(`base slot 9 holds ${entryPieces.length} entries, fewer than the ${FIXED_ENTRIES} every configuration has`);
  const probe = catalogue(model, {
    glowTime: 0, tiltSensor, remoteAssistant: true, bootStep: false, tourShown: false, delayRestore: true, help: true,
  }, { 1: null, 5: null, 7: null }, activityCount);
  const order1 = orderOf(probe.entries.find((e) => e.index === 1)!);
  const activityKeys: Record<number, number | null> = {};
  for (const scan of ACTIVITY_KEY_SCANS) {
    const ins = instructionAt(entryPieces[1]!.bytes, 1 + 4 * order1.indexOf(press(scan)) + 1);
    activityKeys[scan] = ins.opcode === 0x7f ? null : ins.operand & 0xff;
  }
  return { model, entryPieces, firmware, deviceTimers, tiltSensor, activityCount, activityKeys, probe };
}

/**
 * The layout with its wiring rebuilt for the activities and activity keys it holds now, from `before`,
 * the description read off it before a composer changed them, section 379.
 *
 * Two of the wiring's structures follow the activities: scan 4's front list pushes the "add Activities"
 * screen while there is none and maps the location once there is one, and an empty activity key calls a
 * front list of its own that a key selecting an activity has no use for. So the first activity, or an
 * activity on an empty key, leaves a wiring that describes nothing, the front a list too long and scan 4
 * pushing a screen it should not, and every reader after it refuses. The symbols are what they were,
 * since a composer appends lists, modes and entries and renumbers none, and only the shape is read again.
 * A front list the shorter front no longer holds keeps its bytes and is named by nothing: the assembly's
 * step 12 drops it, and a composition outside the assembly keeps its few bytes, since dropping a list
 * renumbers every list after it and that is the assembly's step.
 */
export function rewiredForActivities(layout: ContainerLayout, before: WiringSpec): ContainerLayout {
  const { model, deviceTimers, activityCount, activityKeys } = wiringShape(layout);
  if (model !== before.model) throw new WiringError(`the wiring was described on a ${before.model} and the layout is a ${model}`);
  return withWiring(layout, buildWiring({ ...before, activityCount, activityKeys, deviceTimers }));
}

/**
 * Read a description back off a laid out arch 14 container, `takeApart`'s result.
 *
 * Reads the model off the skin, and then only the bytes `BuiltWiring.described` marks: the symbols
 * the generated structures name and do not generate, the three settings where they show, which timer
 * records are a device's, and how each activity key is bound. So a rebuild that equals the container
 * computed every other byte of these structures, which the blind control in `test/families/harmony-600-650-700/wiring.test.ts`
 * checks by overwriting them first.
 */
export function describeWiring(layout: ContainerLayout): WiringSpec {
  const { model, entryPieces, firmware, deviceTimers, tiltSensor, activityCount, activityKeys, probe } = wiringShape(layout);
  const listPieces = tableTargets(tablePiece(layout, ACTION_LIST_TABLE_SLOT));
  const instructionAt = (bytes: Uint8Array, at: number): { operand: number; opcode: number } => ({ operand: u16(bytes, at), opcode: u8(bytes, at + 2) });
  const order1 = orderOf(probe.entries.find((e) => e.index === 1)!);

  // The lead names the quiet list, whose second instruction says whether the Assistant is on.
  const leadPiece = tablePiece(layout, BINDING_SLOT);
  const quietIndex = u16(leadPiece.bytes, 1 + 3 * probe.lead.findIndex((ins) => 'call' in ins && ins.call === 'quiet'));
  const gateAt = probe.lists.get('quiet')!.findIndex((ins) => 'call' in ins && ins.call === 'assistantGate');
  const remoteAssistant = u8(listPieces[quietIndex]!.bytes, 1 + 3 * gateAt + 2) === 0x7f;

  const glowAt = probe.timers.findIndex((t) => t.duration === 'glowTime');
  // The boot list is the first thing the start entry point calls, and the start is a front list.
  const startIndex = probe.front.indexOf('start');
  const bootIndex = u16(listPieces[startIndex]!.bytes, 1);
  const step = instructionAt(listPieces[bootIndex]!.bytes, 1 + 3 * BOOT_STEP_AT);
  const bootStep = step.opcode === BOOT_STEP.op && step.operand === BOOT_STEP.operand;
  // The start list's second instruction calls the restore of saved delays or selects the idle entry.
  const delayRestore = u8(listPieces[startIndex]!.bytes, 1 + 3 * 1 + 2) === 0x7f;
  // The tour's start list is `startTour`'s second call, and its own second instruction enters the tour
  // or calls the quiet list.
  const tourIndex = u16(listPieces[probe.front.indexOf('startTour')]!.bytes, 1 + 3 * 1);
  const tourPiece = listPieces[tourIndex];
  if (tourPiece === undefined) throw new WiringError(`the tour's start list would be action list ${tourIndex}, which the table does not hold`);
  const tourShown = u8(tourPiece.bytes, 1 + 3 * 1 + 2) === 0x7e;
  // Scan 6, read as All Off's, calls Help's list or selects the idle entry.
  const help = instructionAt(entryPieces[1]!.bytes, 1 + 4 * order1.indexOf(press(ALL_OFF_SCAN)) + 1).opcode === 0x7f;
  // Without it, an idle entry binding Help's release is Off's Help alone, and one binding its repeat the delay fixing
  // alone: the catalogue's idle entry binds the enter and the resume, then Help's release with either help and its
  // repeat with `help` or the delay fixing. Read only where `help` is false, so a Logitech compile, which carries it
  // whole, is never read here. The idle entry is the one the start list selects, its third instruction with the
  // restore of saved delays and its second without.
  const idleTags = help ? [] : ((): number[] => {
    const idleIndex = u16(listPieces[startIndex]!.bytes, 1 + 3 * (delayRestore ? 2 : 1)) & 0xff;
    const idle = entryPieces[idleIndex]?.bytes;
    if (idle === undefined || idle.length < 1 || u8(idle, 0) === 0) return [];
    // An entry whose count runs past its own bytes is no idle entry; the catalogue's check below says what is wrong.
    if (1 + 4 * u8(idle, 0) > idle.length) return [];
    return Array.from({ length: u8(idle, 0) }, (_, k) => u8(idle, 1 + 4 * k));
  })();
  const offHelp = idleTags.includes(0x43);
  const delayFixing = idleTags.includes(0xc3);
  const settings: WiringSettings = {
    glowTime: u24(firmware[glowAt]!.bytes, 1), tiltSensor, remoteAssistant, bootStep, tourShown, delayRestore, help,
    ...(offHelp ? { offHelp } : {}),
    ...(delayFixing ? { delayFixing } : {}),
  };
  const cat = catalogue(model, settings, activityKeys, activityCount);
  if (firmware.length !== cat.timers.length) {
    throw new WiringError(`base slot 12 holds ${firmware.length} firmware timers where a ${model} has ${cat.timers.length}`);
  }
  const generated = generatedSymbols(cat, timerOrder(cat, deviceTimers));
  const symbols = emptySymbols();
  for (const scan of ACTIVITY_KEY_SCANS) {
    if (activityKeys[scan] !== null) generated.entries.set(`activityKey${scan}`, activityKeys[scan]!);
  }

  // A list and an entry are read back by the readers that sit beside their encoders, `assembly/wiringparts.ts`,
  // the ones the Harmony One's wiring reads through too, so how either is stored is stated once for both families.
  decodeList(
    cat.lead,
    leadPiece.bytes,
    symbols,
    generated,
  );
  firmware.forEach((p, k) => {
    const t = cat.timers[k]!;
    decode(t.instruction, u16(p.bytes, 4), u8(p.bytes, 6), symbols, generated);
  });
  // Lists and the leftover entry are found through symbols read before them, so read until nothing new.
  const pending = new Map(cat.lists);
  const entriesPending = [...cat.entries];
  for (let progress = true; progress;) {
    progress = false;
    for (const [name, body] of pending) {
      const index = generated.lists.get(name) ?? symbols.lists.get(name);
      if (index === undefined) continue;
      const p = listPieces[index];
      if (p === undefined) throw new WiringError(`list ${name} would be action list ${index}, which the table does not hold`);
      decodeList(
        body,
        p.bytes,
        symbols,
        generated,
      );
      pending.delete(name);
      progress = true;
    }
    for (let k = entriesPending.length - 1; k >= 0; k -= 1) {
      const template = entriesPending[k]!;
      const index = typeof template.index === 'number' ? template.index : symbols.entries.get(template.index);
      if (index === undefined) continue;
      decodeEntry(
        template,
        entryPieces[index]!.bytes,
        symbols,
        generated,
      );
      entriesPending.splice(k, 1);
      progress = true;
    }
  }
  if (pending.size > 0 || entriesPending.length > 0) {
    throw new WiringError(`nothing names ${[...pending.keys(), ...entriesPending.map((e) => String(e.index))].join(', ')}`);
  }

  // The status screens, by where the event map's base points: past the model's screens where they are
  // carried, every compile's form, or at the blank that binds nothing where they are not, ours.
  const eventBase = u24(tablePiece(layout, EVENT_MAP_SLOT).bytes, 0);
  const statusScreens = eventBase === cat.screens.length ? undefined
    : eventBase === cat.screens.indexOf(NO_STATUS_SCREEN) ? false : null;
  if (statusScreens === null) throw new WiringError(`the event map's base, ${eventBase}, is neither form the wiring builds`);
  const record = (kind: SymbolKind): Record<string, number> => Object.fromEntries(symbols[kind]);
  return {
    model, settings, activityKeys, activityCount, deviceTimers, ...(statusScreens === false ? { statusScreens } : {}),
    lists: record('lists'), modes: record('modes'), variables: record('variables'), maps: record('maps'), entries: record('entries'),
  };
}

/**
 * The configuration's wiring against the one built from its own description: described, built, put
 * back, laid out and compared byte for byte, refused with the first difference and the built piece it
 * falls in, by its name where it is a list. The calibration of sections 347 and 360.
 */
export function checkWiring(c: Container): WiringChecked {
  const layout = takeApart(c);
  return compareWiring(c, layout, buildWiring(describeWiring(layout)));
}

