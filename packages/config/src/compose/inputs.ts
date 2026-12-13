/**
 * A device's inputs: the state variables that say which input it is on, and the transitions that put
 * it there, composed from Logitech's catalogue and read back out of a configuration.
 *
 * **What an input is, before what the bytes are.** A television has several sockets and a key or a
 * menu that chooses between them. An activity such as "Watch TV" wants the television on the socket
 * the set top box is in. A Harmony does not send "HDMI 1" from the activity: the activity writes a
 * number into the device's `Input` variable, and the variable's transition for that number is what
 * sends the code, the same way the `Power` variable sends the power code (`composeActivity` says
 * how). So composing inputs is composing that variable and its transitions,
 * and letting an activity's start set it is one more `{variable, value}` target.
 *
 * **The catalogue states inputs in two layers, and the compiler keeps both**, measured on thirteen
 * Logitech compiles for the Harmony 600, 650 and 700:
 *
 * - `inputs.list`, the inputs a person picks from, becomes `<label>_Input_<n>`: value `v` is the
 *   `v`th input, and each value has one transition whose `from` is `-2`.
 * - `states`, the device's own internal state machines (Logitech's `InternalStateFeature`), each
 *   become `<label>_<state>_<n>`. An input whose commands are `{set, to}` steps does not send anything
 *   itself: its transition **writes the state variables**, and their transitions send. That is how
 *   an LG television reaches "DTV": its `Input` transition writes `Screen` to `Antenna` and `TVInput`
 *   to `DTV`; `Screen`'s transition sends `InputTv` and waits two seconds; `TVInput`'s transition
 *   from wherever it was steps forward with `InputTv` as many times as it takes.
 *
 * Two ways to reach a value, both measured:
 *
 * - **directly**: the value states commands that select it. Its transition is `from -2` when
 *   Logitech's `setType` is 1 and `from -3` when it is 2, which MyHarmony's client names
 *   `SetStateValue` and `ChangeSetStateValue` (client sourced). The Harmony One's transition walker
 *   treats `0xFFFE` as a wildcard and `0xFFFD` as "the value changed", read in its firmware, and the
 *   Harmony 600 and 650's 0.2 builds read the same: `from -2` fires on every write, the value already
 *   held included, and `from -3` only when the write changes it.
 *
 * **What a `from -3` value costs a device that is switched off and on**. The remote
 * remembers the value across the power cycle, so a second activity start that asks for the same value
 * sends nothing, while the device itself may have come on somewhere else. The catalogue's
 * `power.onReset` states where it comes on, and Logitech's compiler writes it after the power on delay
 * as a **silent** write, `0x07 0xFFFF` then the state write, one list per state, which puts the
 * remembered value back to where the device is without sending anything. `composeDeviceInputs` writes
 * the same, so a start that switches the device on and asks for anything but the reset value always
 * sends it. A start that finds the device already on runs no power on and so no reset, and asking for
 * the value already held then sends nothing, which is right: the device is still where it was put.
 * - **by stepping**: the state states one `next` list and its values nothing. Then there is a
 *   transition for every ordered pair of values `i` to `j`, holding `next` repeated
 *   `(j - i) mod n` times, so it always steps forward and wraps round.
 *
 * **Which variables exist at all**, measured: a device with one input gets an input variable only when
 * that input steps, and then it has one value and no transitions (the Quasar SP2717T; the KPN box and
 * the Plex player get none). A state that no input writes, directly or through another state, is not
 * compiled: the Quasar's six. A device with no power and one input that sends nothing has a one value input
 * variable too, the Chromecast of `h600_config` and the Kodi of `one_config`, which no transition moves.
 *
 * **A command is named the way the rules name it, matched without case** where the codeset spells it
 * otherwise, `commandIndex`.
 *
 * **How long each command waits is per layer**, the `0x7C` quantity paired with every send
 * (`DEVICE_QUANTITY`): a send an input states itself, or its `next`, waits the device's input delay;
 * one a state states waits its key delay. A Denon receiver's inputs wait 10 tenths and a Panasonic
 * television's state selects 1, though both devices' input delay is a second.
 *
 * **What the catalogue leaves unstated, and what this therefore gets wrong or refuses**. The first three
 * are stated in the raw capture behind the archive and `catalogueRules` in `catalogueraw.ts` now returns
 * them beside the archive's rules; nothing here reads them yet:
 *
 * - **A silent write.** Logitech's raw data says per state step whether it *sets* a state, sending
 *   its code, or only *records* it, `DevActionType` 2 and 1, and the compiler writes the second behind
 *   `0x07 0xFFFF`, the silent flag. The archive keeps the step and drops the flag, so a
 *   composed step always sends. 191850 of 193647 state steps in the raw capture's inputs are of the
 *   sending kind.
 * - **A connected app's wait.** An input Logitech marks online gets a conditional wait for the
 *   device's connected app ahead of its commands, on one compiled device here; the archive drops the
 *   mark, so a composed input has no such wait.
 * - **The input order.** The archive keeps its inputs in the order of the service's array, and the
 *   compiler numbers them by `InputOrder`, which the archive drops; on one of the calibration devices
 *   the two differ, and on another the account was reordered after it was added. The numbering is a
 *   name for a value and changes nothing the remote does, which is why the calibration compares
 *   inputs by what they send rather than by number.
 * - **Unexplained, and composed anyway.** The Panasonic TH-42PA30's catalogue entry reaches four
 *   values by one `Select` press each, and Logitech's compile holds no transition for any of the four,
 *   though the code is in its group and the same entry's other `-3` values compile. A composed device
 *   sends `Select` there.
 * - Refused, because no compile in the lab shows what Logitech does with them: an input list's or a
 *   state's `start`, `finish` or `previous`, and `canSkip`, on a device with inputs to move between; a press held for a time inside an input, but where a
 *   composer asks for it, `InputPlanOptions.heldSends`, the families' whose compiles show one; a
 *   value reached two ways; a state that both selects and steps; a `setType` other than 1 or 2; a
 *   device whose inputs nothing reaches; a delay that is not whole tenths; and the twelve devices whose
 *   input delay is above zero and below their key delay, where the two rules that fit every measured
 *   device give different answers.
 *
 * **Scope**: measured and composed on arch 14 only, the Harmony 600, 650 and 700. Other
 * architectures are refused rather than assumed.
 *
 * As in `driving.ts`, what is composed here is Logitech's data, and a composed device carries it.
 */
import { ACTION_LIST_TABLE_SLOT, Container, type Instruction, archSlot, parse } from '../container/gspm.ts';
import { STATE_WRITE_BASE } from '../container/actions.ts';
import { ACTION_LIST_INDEX_OPCODE, STATE_RECORD_HEADER, STATE_VALUE_LENGTH, stateTable } from '../container/sections.ts';
import { DEVICE_QUANTITY, INPUT_PROPERTY, SEND_INFRARED, deviceVariables, stateVariables } from '../inventory/inventory.ts';
import { relocate } from '../edit/relocate.ts';
import { nameOfLabel } from '../shared/core.ts';
import { sendsOf } from '../families/registry.ts';
import type { ListBody } from '../families/family.ts';
import { Writer } from '../container/emit.ts';
import {
  ComposeError, type ComposeActivityTarget, type ComposedDevice, SILENT_WRITE,
  STATE_WRITE_LIMIT, activityPowerTargets, appendNarrowStateVariable, appendTableEntries, restamped,
} from './compose.ts';
import type { DeviceDriving, DeviceState, DriveStep } from '../catalogue/driving.ts';
import { statesInputsReach } from './alwayssend.ts';

// The property word an input variable's name carries, `<label>_Input_<n>`, is `INPUT_PROPERTY` in
// `inventory.ts`, where the tag 5 reader declares it: one copy, not two.
/** A transition's `from` that matches whatever the variable held, `0xFFFE`; `setType` 1. */
export const FROM_ANY = -2;
/** A transition's `from` that matches when the value changed, `0xFFFD`; `setType` 2. */
export const FROM_CHANGED = -3;
/**
 * The architectures the encoding was measured on: the Harmony 600, 650 and 700, and the
 * Harmony One, whose compiles hold the same variables, values, transitions and waits for the same catalogue
 * devices, with a send of two instructions and no prelude, `Family.sends`.
 */
const INPUT_ARCHITECTURES: ReadonlySet<number> = new Set([12, 14]);
/** Delays in the catalogue are milliseconds, the `0x7C` quantity tenths. */
const MS_PER_TENTH = 100;
/** The quantity is the operand's low byte. */
const QUANTITY_MAX = 0xff;

/** `setType` to the `from` sentinel the compiler writes, measured, see the module comment. */
const FROM_OF_SET_TYPE: ReadonlyMap<number, number> = new Map([[1, FROM_ANY], [2, FROM_CHANGED]]);

/** One step of a planned transition, in the catalogue's names. */
export type PlannedStep =
  /**
   * Send a command of the device, then wait `amount` tenths before its next command; held for `holdMs` where the
   * catalogue keeps the command going for that long, which only a plan asked with `InputPlanOptions.heldSends` holds.
   */
  | { readonly kind: 'send'; readonly command: string; readonly amount: number; readonly holdMs?: number }
  /** Wait, sending nothing: a bare `0x7C` for the device. */
  | { readonly kind: 'wait'; readonly tenths: number }
  /** Put one of the device's state variables into a value, which runs that variable's transition. */
  | { readonly kind: 'write'; readonly state: string; readonly value: number };

/** One transition: from a value or a sentinel, to a value, running `steps`; none is the null instruction. */
export interface PlannedTransition {
  readonly from: number;
  readonly to: number;
  readonly steps: readonly PlannedStep[];
}

/** One variable: its property word, the name of each value in order, and its transitions. */
export interface PlannedVariable {
  readonly property: string;
  readonly values: readonly string[];
  readonly transitions: readonly PlannedTransition[];
}

/** What a device's catalogue rules become: the input variable, if any, and one variable per state. */
export interface InputPlan {
  readonly input?: PlannedVariable;
  readonly states: readonly PlannedVariable[];
}

/** A whole number of tenths from milliseconds, or a refusal naming where it came from. */
function tenths(ms: number, what: string): number {
  if (!Number.isInteger(ms) || ms < 0 || ms % MS_PER_TENTH !== 0 || ms / MS_PER_TENTH > QUANTITY_MAX) {
    throw new ComposeError(`${what} is ${ms} ms, which is not a whole number of tenths up to ${QUANTITY_MAX}`);
  }
  return ms / MS_PER_TENTH;
}

/**
 * **Why a device's input delay cannot be built beside its key delay**, or undefined where it can: above zero and below
 * the key delay the two rules that fit every measured device disagree, so that case is refused rather than chosen
 * between. The words `inputPlan` refuses it with, and the check of a person's delays lists it with,
 * `deviceTimingRefusals` in `shared/setup.ts`.
 */
export function inputDelayRefusal(timing: Pick<DeviceDriving['timing'], 'inputDelay' | 'interKeyDelay'>): string | undefined {

  if (timing.inputDelay > 0 && timing.inputDelay < timing.interKeyDelay) {
    return `the input delay ${timing.inputDelay} ms is below the key delay ${timing.interKeyDelay} ms, and no compile `
      + 'shows which one an input\'s sends wait';
  }

  return undefined;

}

/**
 * **Why a device's inputs cannot be planned because they both step and state commands**, or undefined where they do
 * not: inputs the device moves through with one command, `DeviceInputs.next`, of which one or more also states a
 * command of its own, as a person's list over a catalogue entry that steps gives one when an input is given a command
 * taught off the original remote. No compile shows the two together, so `inputPlan` refuses it, and the check asks this
 * one rule before a build does, `steppedInputRefusals` in `shared/setup.ts`, so a document it passes is one the plan
 * takes.
 */
export function steppedInputsRefusal(driving: Pick<DeviceDriving, 'inputs'>): string | undefined {

  const inputs = driving.inputs;

  if (inputs?.next === undefined) return undefined;
  if (!(inputs.list ?? []).some((one) => one.commands !== undefined)) return undefined;

  return 'the inputs both step and state commands, which no compile shows';

}

/** What a caller of `inputPlan` asks beyond the rules every family shares. */
export interface InputPlanOptions {
  /**
   * **A send the catalogue keeps going for a time is planned rather than refused**, its `holdMs` on the step: asked by
   * the Harmony 300 and 350's activity composer, `reference/architectures/harmony-300-350/memory.md` "The activity",
   * and by the shared composer of a catalogue device for the Harmony One and the Harmony 600, 650 and 700, which gives
   * the held send a record of its own, `ComposeInputs.held`. Each family's compiles show such an input: a Philips
   * television picked from its own menu by Source, a pause of 0.3 s, DirectionUp held for two seconds, DirectionDown
   * and OK. Not asked, a hold is refused, as it is for a device a donor configuration holds, whose records are the
   * donor's and hold no long press version of such a step.
   */
  readonly heldSends?: boolean;
}

/**
 * The plan for a device's inputs out of its catalogue rules, pure, refusing every shape no compile in
 * the lab shows. The rules are the module comment's; each refusal names the shape.
 */
export function inputPlan(driving: DeviceDriving, options: InputPlanOptions = {}): InputPlan {

  const { heldSends = false } = options;

  const { timing, inputs } = driving;
  const states: ReadonlyMap<string, DeviceState> = driving.states ?? new Map<string, DeviceState>();

  // The two waits, measured: an input's own sends wait the input delay, a state's its key delay.
  // A device with no input delay waits its key delay on both, the Sony television of calibration_h600.
  const between = inputDelayRefusal(timing);
  if (between !== undefined) throw new ComposeError(between);
  const keyAmount = tenths(timing.interKeyDelay, 'the key delay');
  const inputAmount = timing.inputDelay > 0 ? tenths(timing.inputDelay, 'the input delay') : keyAmount;

  if (inputs === undefined) {
    if (states.size > 0) throw new ComposeError('the device states states and no inputs, which no compile shows');
    return { states: [] };
  }
  const list = inputs.list ?? [];

  // The states an input's own commands or the inputs' next write, the start of what `reached` below follows.
  const writes = (steps: readonly DriveStep[] | undefined): string[] =>
    (steps ?? []).flatMap((one) => (one.kind === 'state' ? [one.state] : []));
  const written = [...writes(inputs.next), ...list.flatMap((one) => writes(one.commands))];

  // A device with one input that does not step gets no input variable: the KPN box and the Plex
  // player on the Harmony 650's own configuration, one of them with a command for its one input and
  // one without. One that steps gets a variable of one value and no transitions, since there is
  // nowhere to step to: the Quasar SP2717T of h700_power_hold_compile_3, below.
  //
  // **A device with no power and one input that sends nothing gets a variable of one value**, which no transition
  // moves: Logitech's compiles give one to the Chromecast of `h600_config` and `h600_before_empty` and to the Kodi of
  // `one_config`, each a device no activity switches, where a device with power and one input gets none. A start
  // putting the device on its input writes it and sends nothing.
  //
  // **A device with nothing to move between has nothing the ways of moving say anything about**: its `start`, `finish`,
  // `previous` and `canSkip` are not read, and a state nothing writes is left out, the rule the Quasar SP2717T's six
  // states are measured by below. So a document stating an empty list over a catalogue entry that moves by a shape no
  // compile shows builds the device with no input variable, as Logitech's compiles hold a device whose inputs no
  // activity chooses: a Bluesky BS-2906T and a PEAQ PTV551203-B in one Harmony One compile, a Panasonic TH-42PY800 in a
  // Harmony 700 compile, each with no variable of inputs or states, `statedInputs` in `takenover.ts`.
  const noPower = driving.power === undefined || driving.power.type === 'none';
  const nothingToMove = list.length === 0 || (list.length === 1 && inputs.next === undefined);
  if (nothingToMove && written.length > 0) {
    throw new ComposeError('one input that does not step, and some states, which no compile shows');
  }
  if (nothingToMove && list.length === 1 && noPower && list[0]!.commands === undefined) {
    return { input: { property: INPUT_PROPERTY, values: [list[0]!.name], transitions: [] }, states: [] };
  }
  if (nothingToMove) return { states: [] };

  for (const key of ['start', 'finish', 'previous'] as const) {
    if (inputs[key] !== undefined) throw new ComposeError(`the inputs state a ${key} list, which no compile shows`);
  }
  if (inputs.canSkip !== undefined) throw new ComposeError('the inputs state canSkip, which no compile shows');

  const stateNames = [...states.keys()];
  for (const name of stateNames) {
    // The name becomes `<label>_<name>_<n>`, whose underscore is the separator.
    if (!/^[A-Za-z0-9]+$/.test(name) || name === INPUT_PROPERTY) {
      throw new ComposeError(`a state called ${JSON.stringify(name)} cannot be named in the name tree`);
    }
  }

  /** One catalogue step as a planned one, at the wait a send in this layer takes. */
  const step = (one: DriveStep, amount: number, where: string): PlannedStep => {
    switch (one.kind) {
      case 'send':
        if (one.holdMs === undefined) return { kind: 'send', command: one.command, amount };
        if (!heldSends) throw new ComposeError(`${where} holds ${one.command} for a time, which no compile shows`);
        return {
          kind: 'send',
          command: one.command,
          amount,
          holdMs: one.holdMs,
        };
      case 'hold':
        throw new ComposeError(`${where} holds ${one.command}, which no compile shows`);
      case 'wait':
        return { kind: 'wait', tenths: tenths(one.ms, `a wait in ${where}`) };
      case 'state': {
        const state = states.get(one.state);
        const value = state?.values.findIndex((v) => v.name === one.value) ?? -1;
        if (state === undefined || value < 0) {
          throw new ComposeError(`${where} sets ${one.state} to ${one.value}, which the device does not declare`);
        }
        return { kind: 'write', state: one.state, value };
      }
    }
  };
  const steps = (list: readonly DriveStep[], amount: number, where: string): PlannedStep[] =>
    list.map((one) => step(one, amount, where));

  /** Every ordered pair of distinct values, `next` repeated as many times as it takes going forward. */
  const stepping = (n: number, next: readonly PlannedStep[]): PlannedTransition[] => {
    const out: PlannedTransition[] = [];
    for (let from = 0; from < n; from += 1) {
      for (let to = 0; to < n; to += 1) {
        if (from === to) continue;
        const times = (to - from + n) % n;
        out.push({ from, to, steps: Array.from({ length: times }, () => next).flat() });
      }
    }
    return out;
  };

  // **A state no input reaches is left out**, measured on the Quasar SP2717T: its catalogue entry
  // states six states and one input that steps with `InputNext`, so nothing ever writes a state, and
  // Logitech's compile holds its power and input variables and none of the six. Reached means
  // written by an input's commands or by a reached state's own commands, followed to the end, `statesInputsReach`.
  const reached = statesInputsReach(driving);

  const planned: PlannedVariable[] = stateNames.filter((name) => reached.has(name)).map((name) => {
    const state = states.get(name)!;
    for (const key of ['start', 'finish', 'previous'] as const) {
      if (state[key] !== undefined) throw new ComposeError(`state ${name} states a ${key} list, which no compile shows`);
    }
    if (state.valueDelay !== undefined) throw new ComposeError(`state ${name} states a value delay, which no compile shows`);
    if (state.values.length < 1 || state.values.length > QUANTITY_MAX + 1) {
      throw new ComposeError(`state ${name} has ${state.values.length} values`);
    }
    const values = state.values.map((v) => v.name);
    const selecting = state.values.some((v) => v.select !== undefined);
    if (state.next !== undefined) {
      if (selecting) throw new ComposeError(`state ${name} both selects and steps, which no compile shows`);
      return {
        property: name, values,
        transitions: stepping(values.length, steps(state.next, keyAmount, `state ${name}'s next`)),
      };
    }
    const transitions: PlannedTransition[] = [];
    state.values.forEach((value, to) => {
      if (value.select === undefined) return;
      if (value.select.length !== 1) throw new ComposeError(`${name} ${value.name} is reached ${value.select.length} ways`);
      const way = value.select[0]!;
      const from = FROM_OF_SET_TYPE.get(way.setType);
      if (from === undefined) throw new ComposeError(`${name} ${value.name} has setType ${way.setType}, which no compile shows`);
      transitions.push({ from, to, steps: steps(way.steps, keyAmount, `${name} ${value.name}`) });
    });
    return { property: name, values, transitions };
  });

  const names = list.map((one) => one.name);
  const commanded = list.filter((one) => one.commands !== undefined);
  let transitions: PlannedTransition[];
  if (inputs.next !== undefined) {
    // Stepping through the inputs themselves, a Panasonic television of 2006 on the Harmony 650.
    const mixed = steppedInputsRefusal(driving);
    if (mixed !== undefined) throw new ComposeError(mixed);
    transitions = stepping(names.length, steps(inputs.next, inputAmount, 'the inputs\' next'));
  } else {
    // An input with no commands gets the null instruction, three inputs on the Harmony 700's
    // configuration; a device where no input has any is refused, since no compile shows one.
    if (commanded.length === 0) throw new ComposeError('no input states a command and the inputs do not step');
    transitions = list.map((one, to) => ({
      from: FROM_ANY, to,
      steps: one.commands === undefined ? [] : steps(one.commands, inputAmount, `input ${one.name}`),
    }));
  }
  return { input: { property: INPUT_PROPERTY, values: names, transitions }, states: planned };
}

/**
 * **Which of a device's two waits a send of its input plan carries**, by the rule `inputPlan` plans by: the key delay
 * where a state's moves send a code, or where the inputs' own moves do and the device has no input delay; the input
 * delay where the inputs' own moves send a code and the device has one. What a device with no power to switch keeps a
 * place for a member by where it has no power steps, `TimingRange.withoutPower`.
 */
export function inputPlanWaits(
  plan: InputPlan,
  timing: Pick<DeviceDriving['timing'], 'inputDelay'>,
): { readonly key: boolean; readonly input: boolean } {

  const sends = (variable: PlannedVariable): boolean => variable.transitions
    .some((one) => one.steps.some((step) => step.kind === 'send'));

  const states = plan.states.some(sends);
  const inputs = plan.input !== undefined && sends(plan.input);

  return {
    key: states || (inputs && timing.inputDelay === 0),
    input: inputs && timing.inputDelay > 0,
  };

}

/**
 * Where a driving rule's command name sits among a codeset's names. Exactly first, and otherwise
 * ignoring case, because the catalogue's two halves spell some names differently: the Denon
 * AVR-X4800H's rules say `InputTvAudio`, `InputUSB` and `InputHeos` where its codeset says
 * `InputTVAudio`, `InputUsb` and `InputHEOS`, and the Panasonic TX-P42GT30E's say `InputHdmi3` for
 * `InputHDMI3`. Logitech's compiler sends those commands, so the names are one command each. Two names
 * that differ only in case would make that guess, so they are refused instead.
 */
export function commandIndex(names: readonly string[], command: string): number {
  const exact = names.indexOf(command);
  if (exact >= 0) return exact;
  const folded = command.toLowerCase();
  const loose = names.flatMap((name, at) => (name.toLowerCase() === folded ? [at] : []));
  if (loose.length === 1) return loose[0]!;
  throw new ComposeError(loose.length === 0
    ? `the inputs send ${command}, which is not among the device's commands`
    : `the inputs send ${command}, and ${loose.length} of the device's commands differ from it only in case`);
}

/** What `composeDeviceInputs` needs: the device as `composeDevice` returned it, and its rules. */
export interface ComposeInputs {
  /** The device, composed into the container being extended. */
  readonly device: ComposedDevice;
  /** The device's label, the same one `composeDevice` was given. */
  readonly label: string;
  /** The catalogue name of each of the device's commands, index for index with its `commands`. */
  readonly commandNames: readonly string[];
  /**
   * Each command's record in the device's group, index for index with `commandNames`, where that is not the
   * command's own index. Absent, a command's record is its index, which is what a device composed from the
   * catalogue holds, its records laid out in command order. A device the configuration already held keeps its
   * compiler's order, so `composeDonorDeviceInputs` states the record it matched each command's code to.
   *
   * **Absent for a donor's device, the inputs send the wrong commands**: the record taken is the command's
   * place among the inputs' own commands, so on the Harmony One test setup composed onto Logitech's compile of
   * two devices the Denon's CBL/SAT sent its Pure mode and the LG's HDMI 1 its picture mode.
   */
  readonly records?: readonly number[];
  /**
   * **The record of each send an input holds for a time**, by `heldSendKey`, its place among the device's commands:
   * the long press version a catalogue device is composed with, `CatalogueDevicePlan.held`. Given, the inputs are
   * planned with such sends, `InputPlanOptions.heldSends`, and each is sent from that record; absent, a held send is
   * refused, as for a donor's device.
   */
  readonly held?: ReadonlyMap<string, number>;
  readonly driving: DeviceDriving;
}

/** The key a send an input holds for a time is found by, `ComposeInputs.held`: the command as the rules name it and the hold. */
export function heldSendKey(command: string, holdMs: number): string {
  return `${command} held ${holdMs}`;
}

/** One composed variable: its index in base slot 13, and the value each name took. */
export interface ComposedVariable {
  readonly variable: number;
  readonly values: ReadonlyMap<string, number>;
}

/**
 * One state the device's power on puts back, `power.onReset` in the catalogue, written silently after
 * the power on delay. `named` is the value as the catalogue spells it and `value` the number written.
 */
export interface ComposedReset {
  readonly state: string;
  readonly named: string;
  readonly variable: number;
  readonly value: number;
  /**
   * False where the catalogue names a value the variable does not declare, and 0 is written: the
   * TX-29AK40F's `Input` to `TunerMode` and the Quasar SP2717T's `Input` to `True`, whose inputs are
   * called `Tuner`. Logitech's compiles write 0 for both; whether that is a rule or the
   * first value by coincidence two cases cannot say, since `Tuner` is value 0 in both.
   */
  readonly declared: boolean;
}

export interface ComposedInputs {
  bytes: Uint8Array;
  /** The input variable, absent for a device with one input or none. */
  input?: ComposedVariable;
  /** One per catalogue state, by its name. */
  states: ReadonlyMap<string, ComposedVariable>;
  /** The states the power on puts back, in the catalogue's order, which is the order of the lists. */
  resets: readonly ComposedReset[];
  /**
   * Resets the catalogue states for a variable this did not compose, as `<state> := <value>`, left out
   * rather than guessed at: no compile in the lab has one, so what Logitech does there is unknown.
   */
  resetsLeftOut: readonly string[];
  /**
   * The plan the bytes were built from, for a caller that wants to know what was composed. Note that
   * `ComposedDevice.delay` and `.powerOnDelay` name variables this insertion renumbered, being above
   * `narrow`; the power variable and the variables here are below it and do not move.
   */
  plan: InputPlan;
}

/** An action list as a writer, `u8 count` and then `u16 operand; u8 opcode` per instruction. */
function encodedList(body: ListBody): Writer {
  const out = new Writer(1 + 3 * body.length).u8(body.length);
  for (const [operand, opcode] of body) out.u16(operand).u8(opcode);
  return out;
}

/**
 * A transition record: a seven byte header, then eight bytes per transition, `first` 0
 * and `max` one under the count of values. Exported for the Harmony 300 and 350's activity composer,
 * `families/harmony-300-350/activity.ts`, whose input variables and activity flag are records of the same shape.
 */
export function encodeStateRecord(values: number, encoded: readonly { from: number; to: number; instruction: Instruction }[]): Uint8Array {
  const out = new Writer(STATE_RECORD_HEADER + STATE_VALUE_LENGTH * encoded.length)
    .u16(0).u16(values - 1).u16(encoded.length).u8(0);
  for (const one of encoded) {
    out.u8(0).u16(one.from & 0xffff).u16(one.to & 0xffff).u16(one.instruction.operand).u8(one.instruction.opcode);
  }
  return out.bytes;
}

/**
 * Compose a device's inputs into a configuration that already holds the device: one variable per
 * catalogue state and one for its inputs, every transition the plan states, and the action lists they
 * run, and the power on resets. Arch 14 and arch 12.
 *
 * **The layout follows Logitech's where the bytes say so.** A transition whose whole body is one
 * state write carries that write itself, opcode `0x80 | variable`; one whose body is one send runs
 * the send list directly; one with no steps is the null instruction; anything longer runs a list of
 * its own, each send in it a call to a send list and each wait a bare `0x7C`. A send list is the arch
 * 14 shape `composeDevice` builds, `[0x7F load, 0x7D, 0x7C]` with a private load and condition list
 * of its own calling the device's delay list, one per command and wait amount, shared by every
 * transition that sends it, as Logitech's `InputTv` list is shared by the LG's `Screen` and
 * `TVInput`.
 *
 * **The order of the three insertions is forced.** Every variable goes in at `narrow` and that
 * renumbers whatever sits at or above it, action lists included, so the variables go in first, their
 * records naming list indices that do not exist yet; the lists go in after, naming variables whose
 * indices no longer move. The prelude is read after the variables for the same reason, since its
 * condition names the start sequence variable.
 */
export function composeDeviceInputs(c: Container, inputs: ComposeInputs): ComposedInputs {
  if (c.architecture === undefined || !INPUT_ARCHITECTURES.has(c.architecture)) {
    throw new ComposeError(`inputs are measured on arch ${[...INPUT_ARCHITECTURES].join(' and ')} only, and this is ${c.architecture}`);
  }
  // A send is the family's, `Family.sends`, as the device composer writes it: the delay prelude on the
  // Harmony 600, 650 and 700 and the send and its quantity alone on the Harmony One, three lists or one.
  const shape = sendsOf(c);
  const { listsPerSend } = shape;
  const plan = inputPlan(inputs.driving, { heldSends: inputs.held !== undefined });
  const variables = [...plan.states, ...(plan.input === undefined ? [] : [plan.input])];

  // The states a power on puts back, `power.onReset`, resolved against the plan before any byte moves.
  // `catalogueDevicePower` refuses an `onReset` holding anything but states, and so does this, since a
  // send there would be a command the device misses while it is still coming on.
  const resetPlan: { variable: PlannedVariable; state: string; named: string; value: number; declared: boolean }[] = [];
  const resetsLeftOut: string[] = [];
  for (const one of inputs.driving.power?.onReset ?? []) {
    if (one.kind !== 'state') {
      throw new ComposeError(`the catalogue's power on is followed by a ${one.kind}, which is not composed`);
    }
    // The input variable is `Input` in the catalogue's own steps, the property word it is named by.
    const variable = one.state === INPUT_PROPERTY ? plan.input : plan.states.find((v) => v.property === one.state);
    if (variable === undefined) {
      resetsLeftOut.push(`${one.state} := ${one.value}`);
      continue;
    }
    const at = variable.values.indexOf(one.value);
    resetPlan.push({ variable, state: one.state, named: one.value, value: Math.max(at, 0), declared: at >= 0 });
  }

  if (variables.length === 0) return { bytes: Uint8Array.from(c.blob), states: new Map(), resets: [], resetsLeftOut, plan };

  // The list the power variable runs to switch the device on, which the resets are appended to. Every
  // arch 14 device `composeDevice` builds has one, ending in the power on delay.
  // The list the power variable runs to switch the device on, which the resets are appended to after its
  // power on delay. On the Harmony 600, 650 and 700 that delay is a call to the device's delay list. On
  // the Harmony One it is a bare `0x7C` wait at the end of the on list, and the resets come after it in
  // Logitech's compiles of the One that hold any, 3 of 19, in the same shape,
  // `reference/architectures/harmony-one/compiler.md`, a Thomson television's and a Samsung's among them.
  // Whether the input then goes out is the remote's to show, so a bench run is what hears it.
  const switchOn = shape.switchOnList(c, inputs.device);
  if (resetPlan.length > 0 && switchOn === undefined) {
    throw new ComposeError('the catalogue resets a state after a power on, and the device has no power on list');
  }

  const { group } = inputs.device;
  // A send held for a time is sent from its own record, the long press version, `ComposeInputs.held`.
  const recordOf = (command: string, holdMs?: number): number => {
    if (holdMs !== undefined) {
      const record = inputs.held?.get(heldSendKey(command, holdMs));
      if (record === undefined) throw new ComposeError(`the inputs hold ${command} for ${holdMs} ms, and no record of the device is that`);
      return record;
    }
    const at = commandIndex(inputs.commandNames, command);
    if (at >= inputs.device.lists.length) {
      throw new ComposeError(`the inputs send ${command}, which is not among the device's commands`);
    }
    if (inputs.records === undefined) return at;
    const record = inputs.records[at];
    if (record === undefined) throw new ComposeError(`the inputs send ${command}, and no record of the device is stated for it`);
    return record;
  };

  const table = stateTable(c);
  const actionSlot = archSlot(c.architecture, ACTION_LIST_TABLE_SLOT);
  const actionTable = c.pointerArrayAt(actionSlot);
  if (table === undefined || actionTable === undefined) throw new ComposeError('base slots 10 and 13 do not read');
  if (table.count + variables.length > STATE_WRITE_LIMIT) {
    throw new ComposeError(`${variables.length} more variables would pass the ${STATE_WRITE_LIMIT} a state write can name`);
  }
  // Each variable goes in at the `narrow` of its moment, which the one before it raised by one.
  const indexOf = new Map(variables.map((one, k) => [one.property, table.narrow + k]));

  // ---- the list layout, decided before any byte moves ----
  // Send lists first, three lists each, then one list per transition that needs a body of its own.
  const firstList = actionTable.values.length;
  // Each send list by the command, its wait and its hold, and the record it sends: a send held for a time is a list of
  // its own, sending the long press version.
  const sendLists = new Map<string, number>();
  const sendRecords = new Map<string, { record: number; amount: number }>();
  const sendKey = (one: { command: string; amount: number; holdMs?: number }): string => `${one.command}|${one.amount}|${one.holdMs ?? ''}`;
  for (const variable of variables) {
    for (const transition of variable.transitions) {
      for (const one of transition.steps) {
        if (one.kind === 'send' && !sendLists.has(sendKey(one))) {
          sendRecords.set(sendKey(one), { record: recordOf(one.command, one.holdMs), amount: one.amount });
          sendLists.set(sendKey(one), firstList + listsPerSend * sendLists.size);
        }
      }
    }
  }
  const bodies: { list: number; steps: readonly PlannedStep[] }[] = [];
  /** The one instruction a transition holds. */
  const instructionOf = (steps: readonly PlannedStep[]): Instruction => {
    if (steps.length === 0) return { opcode: 0, operand: 0 };
    const only = steps.length === 1 ? steps[0]! : undefined;
    if (only?.kind === 'write') return { opcode: STATE_WRITE_BASE + indexOf.get(only.state)!, operand: only.value };
    if (only?.kind === 'send') return { opcode: ACTION_LIST_INDEX_OPCODE, operand: sendLists.get(sendKey(only))! };
    const list = firstList + listsPerSend * sendLists.size + bodies.length;
    bodies.push({ list, steps });
    return { opcode: ACTION_LIST_INDEX_OPCODE, operand: list };
  };
  const records = variables.map((variable) => encodeStateRecord(variable.values.length, variable.transitions.map(
    (one) => ({ from: one.from, to: one.to, instruction: instructionOf(one.steps) }))));

  // ---- 1. the variables ----
  let current = c;
  for (const [k, variable] of variables.entries()) {
    const appended = appendNarrowStateVariable(
      current, records[k]!, `${nameOfLabel(inputs.label)}_${variable.property}_${variable.values.length}`);
    if (appended.variable !== indexOf.get(variable.property)) {
      throw new ComposeError(`${variable.property} landed at ${appended.variable}, not where its writes name it`);
    }
    current = parse(appended.bytes);
  }

  const composedOf = (variable: PlannedVariable): ComposedVariable => ({
    variable: indexOf.get(variable.property)!,
    values: new Map(variable.values.map((name, value) => [name, value])),
  });

  // ---- 2. the lists ----
  // Each send's lists as the family writes them, read off the device's own sends after the variables went
  // in: on the Harmony 600, 650 and 700 the send, then its private load and condition lists, as `list`,
  // `+1` and `+2`.
  const writeSend = shape.sendWriter(current, inputs.device);
  const encoded: Writer[] = [];
  for (const [key, list] of sendLists) {
    const { record, amount } = sendRecords.get(key)!;
    for (const body of writeSend(list, group, record, amount)) encoded.push(encodedList(body));
  }
  for (const body of bodies) {
    if (body.steps.length > QUANTITY_MAX) throw new ComposeError(`a list of ${body.steps.length} steps`);
    const out = new Writer(1 + 3 * body.steps.length).u8(body.steps.length);
    for (const one of body.steps) {
      if (one.kind === 'send') out.u16(sendLists.get(sendKey(one))!).u8(ACTION_LIST_INDEX_OPCODE);
      else if (one.kind === 'wait') out.u16((group << 8) | one.tenths).u8(DEVICE_QUANTITY);
      else out.u16(one.value).u8(STATE_WRITE_BASE + indexOf.get(one.state)!);
    }
    encoded.push(out);
  }
  // The resets, one list each, `[0x07 0xFFFF, 0x80 | variable value]`, laid out after the bodies.
  // **Silent**, as all fourteen Logitech compiled are: without the flag the write would run the
  // variable's transition and send the very command the reset exists to make unnecessary.
  const firstReset = firstList + listsPerSend * sendLists.size + bodies.length;
  const resets: ComposedReset[] = resetPlan.map((one) => ({
    state: one.state, named: one.named, variable: indexOf.get(one.variable.property)!, value: one.value,
    declared: one.declared,
  }));
  for (const one of resets) {
    encoded.push(new Writer(7).u8(2)
      .u16(SILENT_WRITE.operand).u8(SILENT_WRITE.opcode)
      .u16(one.value).u8(STATE_WRITE_BASE + one.variable));
  }
  // A device whose only variable steps over one value and states no reset has no list to add.
  if (encoded.length === 0) {
    return {
      bytes: restamped(Uint8Array.from(current.blob)),
      ...(plan.input === undefined ? {} : { input: composedOf(plan.input) }),
      states: new Map(plan.states.map((one) => [one.property, composedOf(one)])),
      resets, resetsLeftOut,
      plan,
    };
  }
  const grownTable = current.pointerArrayAt(actionSlot);
  if (grownTable === undefined || grownTable.values.length !== firstList) {
    throw new ComposeError('base slot 10 moved while the variables went in');
  }
  const listsAt = grownTable.start;
  const length = encoded.reduce((sum, one) => sum + one.bytes.length, 0);
  const hole = relocate(current, listsAt, length);
  const addresses: number[] = [];
  let at = listsAt;
  for (const one of encoded) {
    if (one.remaining !== 0) throw new ComposeError(`a list is ${one.remaining} bytes short`);
    hole.bytes.set(one.bytes, at);
    addresses.push(current.flashBase + at);
    at += one.bytes.length;
  }
  current = parse(appendTableEntries(parse(hole.bytes), actionSlot, addresses));
  if (resets.length > 0) current = parse(appendResetCalls(current, actionSlot, switchOn!, group, firstReset, resets.length));

  return {
    bytes: restamped(Uint8Array.from(current.blob)),
    ...(plan.input === undefined ? {} : { input: composedOf(plan.input) }),
    states: new Map(plan.states.map((one) => [one.property, composedOf(one)])),
    resets, resetsLeftOut,
    plan,
  };
}

/**
 * Append a call to each reset list to the end of the device's power on list, after its power on delay, which is where
 * Logitech's compiler puts them: on every one of the nine test device instances whose catalogue states a reset, the on
 * list is the power steps, the delay, then one call per reset, in the catalogue's order; eight of the nine compose
 * here, and their 13 lists agree. The list grows in place, so nothing else that names it has to change, and `relocate`
 * moves everything after it.
 *
 * **After the delay and not before** is measured off Logitech's compiler, not derived from the
 * firmware: what an instruction appends runs next, so a silent write before the delay or after it
 * leaves the same value in place by the time the start writes the input, and either would do. The
 * placement copies theirs so the composed list compares with theirs byte for byte.
 */
function appendResetCalls(
  c: Container, actionSlot: number, switchOn: { list?: number; on: number }, group: number, first: number, count: number,
): Uint8Array {
  const table = c.pointerArrayAt(actionSlot);
  const address = table?.values[switchOn.on];
  const at = address === undefined ? undefined : c.blobOffsetOf(address);
  const list = c.actionLists()?.[switchOn.on];
  // The on list `composeDevice` writes: calls, the last of them to the power on delay list, or on the
  // Harmony One calls ending in the device's own `0x7C` wait. Anything else means the list is not the one
  // this was written against, and appending to it would be a guess.
  const last = list?.at(-1);
  const endsInDelay = switchOn.list === undefined
    ? last?.opcode === DEVICE_QUANTITY && last.operand >> 8 === group
      && list!.slice(0, -1).every((one) => one.opcode === ACTION_LIST_INDEX_OPCODE)
    : list?.every((one) => one.opcode === ACTION_LIST_INDEX_OPCODE) === true && last?.operand === switchOn.list;
  if (at === undefined || list === undefined || list.length === 0 || c.blob[at] !== list.length || !endsInDelay) {
    const shape = (list ?? []).map((one) => `${one.opcode.toString(16)}:${one.operand.toString(16)}`).join(' ');
    throw new ComposeError(`the power on list ${switchOn.on}, [${shape}], is not a list of calls ending in the power on delay`);
  }
  if (list.length + count > QUANTITY_MAX) throw new ComposeError(`a power on list of ${list.length + count} steps`);
  const end = at + 1 + 3 * list.length;
  const grown = relocate(c, end, 3 * count);
  const calls = new Writer(3 * count);
  for (let k = 0; k < count; k += 1) calls.u16(first + k).u8(ACTION_LIST_INDEX_OPCODE);
  grown.bytes.set(calls.bytes, end);
  grown.bytes[at] = list.length + count;
  return restamped(grown.bytes);
}

/** The target an activity's start writes to put the device on the input called `name`. */
export function inputTarget(inputs: ComposedInputs, name: string): ComposeActivityTarget {
  const value = inputs.input?.values.get(name);
  if (inputs.input === undefined || value === undefined) {
    throw new ComposeError(`the device has no input called ${JSON.stringify(name)}`);
  }
  return { variable: inputs.input.variable, value };
}

/**
 * An activity's start writes in the order Logitech's compiler writes them: 1 into each `on` power
 * variable, then each input, then 0 into every other device's power variable. Measured on all 40
 * activities of the thirteen arch 14 compiles, every one of which writes an input.
 * **The caller orders `inputs`**: Logitech's follow the order the devices are switched on in, and
 * this keeps whatever order it is given. `activityPowerTargets` is the power half, and `keepOn` passes
 * through to it: the devices kept on between activities, which get no write of 0.
 */
export function activityStartTargets(
  c: Container, on: readonly number[], inputs: readonly ComposeActivityTarget[],
  keepOn: readonly number[] = [],
): ComposeActivityTarget[] {
  const power = activityPowerTargets(c, on, keepOn);
  return [...power.slice(0, on.length), ...inputs, ...power.slice(on.length)];
}

// ---- reading it back ----

/** One step of a transition as the configuration holds it. */
export type HeldStep =
  | { readonly kind: 'send'; readonly group: number; readonly record: number; readonly amount: number }
  | { readonly kind: 'wait'; readonly group: number; readonly tenths: number }
  | { readonly kind: 'write'; readonly variable: number; readonly value: number; readonly silent: boolean }
  /** Anything else, kept rather than dropped: Logitech's connected app wait is one. */
  | { readonly kind: 'other'; readonly opcode: number; readonly operand: number };

export interface HeldTransition {
  readonly from: number;
  readonly to: number;
  readonly steps: readonly HeldStep[];
}

/** One of a device's state variables other than `Power`, with its transitions flattened into steps. */
export interface HeldVariable {
  readonly variable: number;
  readonly property: string;
  /** How many values it takes, from its record. */
  readonly values: number;
  readonly first: number;
  readonly transitions: readonly HeldTransition[];
}

/** A send list: `[0x7F prelude, 0x7D, 0x7C]` on arch 14, `[0x7D, 0x7C]` elsewhere, one device. */
function sendOf(list: readonly Instruction[] | undefined): HeldStep | undefined {
  if (list === undefined) return undefined;
  const body = list.length === 3 && list[0]?.opcode === ACTION_LIST_INDEX_OPCODE ? list.slice(1) : list;
  const [send, quantity] = body;
  if (body.length !== 2 || send?.opcode !== SEND_INFRARED || quantity?.opcode !== DEVICE_QUANTITY
      || send.operand >> 8 !== quantity.operand >> 8) return undefined;
  return { kind: 'send', group: send.operand >> 8, record: send.operand & 0xff, amount: quantity.operand & 0xff };
}

/**
 * Every state variable of the device labelled `label` except its power, the reader the calibration
 * compares Logitech's compile and ours with. A transition's body is flattened one level: a send list
 * becomes a send, a bare `0x7C` a wait, the silent flag marks the write after it, a call to a list of
 * the flag and one write is that write marked silent, and anything else is kept as `other`.
 */
export function deviceStateMachines(c: Container, label: string): HeldVariable[] {
  const lists = c.actionLists() ?? [];
  const records = new Map(stateVariables(c).map((one) => [one.index, one.record]));
  const writeOf = (one: Instruction, silent: boolean): HeldStep | undefined =>
    one.opcode >= STATE_WRITE_BASE ? { kind: 'write', variable: one.opcode - STATE_WRITE_BASE, value: one.operand, silent } : undefined;
  /**
   * A call to a list that is exactly the silent flag and one write, which is how Logitech's compiler
   * spells a silent write inside a longer list: `0x7F` to `[0x07 0xFFFF, 0x80|v]`, measured on the
   * TX-29AK40F, the TH-42PA30 and the Thomson of the power hold compiles. Read as the write, marked.
   */
  const silentCall = (index: number): HeldStep | undefined => {
    const list = lists[index];
    if (list?.length !== 2 || list[0]!.opcode !== SILENT_WRITE.opcode || list[0]!.operand !== SILENT_WRITE.operand) return undefined;
    return writeOf(list[1]!, true);
  };
  const flatten = (one: Instruction): HeldStep[] => {
    if (one.opcode === 0 && one.operand === 0) return [];
    const inline = writeOf(one, false);
    if (inline !== undefined) return [inline];
    if (one.opcode !== ACTION_LIST_INDEX_OPCODE) return [{ kind: 'other', opcode: one.opcode, operand: one.operand }];
    const direct = sendOf(lists[one.operand]) ?? silentCall(one.operand);
    if (direct !== undefined) return [direct];
    const out: HeldStep[] = [];
    let silent = false;
    for (const item of lists[one.operand] ?? []) {
      if (item.opcode === SILENT_WRITE.opcode && item.operand === SILENT_WRITE.operand) { silent = true; continue; }
      const write = writeOf(item, silent);
      silent = false;
      if (write !== undefined) out.push(write);
      else if (item.opcode === DEVICE_QUANTITY) out.push({ kind: 'wait', group: item.operand >> 8, tenths: item.operand & 0xff });
      else out.push((item.opcode === ACTION_LIST_INDEX_OPCODE ? sendOf(lists[item.operand]) ?? silentCall(item.operand) : undefined)
        ?? { kind: 'other', opcode: item.opcode, operand: item.operand });
    }
    return out;
  };
  const out: HeldVariable[] = [];
  for (const one of deviceVariables(c)) {
    if (one.device !== label || one.property === 'Power') continue;
    const record = records.get(one.index);
    if (record === undefined) continue;
    out.push({
      variable: one.index, property: one.property, values: record.second + 1, first: record.first,
      transitions: record.values.map((t) => ({ from: t.from, to: t.to, steps: flatten({ opcode: t.opcode, operand: t.operand }) })),
    });
  }
  return out;
}
