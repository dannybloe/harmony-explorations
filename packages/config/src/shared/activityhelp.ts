/**
 * **What an activity's help asks, read from the activity's start**, shared by the families whose remotes help an
 * activity with questions: the Harmony 600, 650, 665 and 700, `families/harmony-600-650-700/help.ts`, and the Harmony
 * One, `families/harmony-one/helpscreens.ts`. The start sets each device's power and input through its state
 * variables, and what each sends is the variable's transition to the value written; read so, the start predicts the
 * questions Logitech's compiler asks, in their order and with their codes, on the compiles of both families,
 * `reference/architectures/harmony-600-650-700/compiler.md`, "An activity's Help", and
 * `reference/architectures/harmony-one/compiler.md`, "An activity's help". What differs between the two families is
 * how a question is drawn and wired, which each family's module holds; what both write besides is the Help key's
 * binding in the activity's own key map, `withHandlerEntry`.
 *
 * Measured the same on arch 12 and arch 14, the Harmony One and the Harmony 600, 650 and 700; the other families'
 * starts are not read for this.
 */
import type { Container, Instruction } from '../container/gspm.ts';
import {
  ACTION_LIST_INDEX_OPCODE,
  HANDLER_TAG_ENTER,
  handlerSets,
  stateRecords,
  taggedList,
  type StateRecord,
} from '../container/sections.ts';
import { STATE_WRITE_BASE } from '../container/actions.ts';
import { Writer } from '../container/emit.ts';
import { relocate } from '../edit/relocate.ts';
import { ComposeError, restamped } from './core.ts';
import { SEND_INFRARED } from '../inventory/instructions.ts';
import { deviceVariables } from '../inventory/statevariables.ts';

/** The power property of a device's variable, `<label>_Power_2`. */
export const POWER = 'Power';

/** How deep a walk follows calls to the lists that send, deeper than any compile nests them. */
const SEND_DEPTH = 4;

/**
 * **What an activity's help asks, described from its start**, the rule each family's reader of Logitech's compiles
 * checks in executable form: one part per thing the start sets, each with the lists that send it and whether a resend
 * would undo it, in the order the module header gives.
 */
export interface HelpPart {
  /** The device's label as the configuration names its variables, underscores included. */
  readonly device: string;
  /** The variable the part sets and the value, a power variable's 1 or an input's or a state's value. */
  readonly variable: number;
  readonly value: number;
  /** `power` for a device's power, `input` for what the start sets besides. */
  readonly kind: 'power' | 'input';
  /** The lists that send it, each one holding a `0x7D`; empty where nothing is sent for it. */
  readonly sends: readonly number[];
  /** Whether a resend would undo it: a power whose on and off send the same, or a value reached by stepping. */
  readonly toggles: boolean;
}

/**
 * One input the start sets, and the parts it reaches: itself where it sends, and each state its transition sets, so
 * a reader comparing Logitech's one question per state, and a builder asking one question per input, both start here.
 */
export interface HelpInput {
  readonly device: string;
  readonly variable: number;
  readonly value: number;
  readonly parts: readonly HelpPart[];
}

/** An activity's help described, `describeActivityHelp`. */
export interface HelpDescription {
  /** The devices switched on, those whose power toggles first, then the rest, each in the start's order. */
  readonly powers: readonly HelpPart[];
  /** Every device the start names with no power variable, which Logitech asks the person to see to, in order. */
  readonly unpowered: number;
  /** The inputs the start sets, in its order. */
  readonly inputs: readonly HelpInput[];
}

/**
 * **An activity's help, described from its start**: the start's writes, read the way `startSwitchedOn` reads them, its
 * enter list and the lists it calls one level down; each device variable written to 1 whose property is `Power` a
 * power part, each other device variable written an input. A power's sends are the lists its transition from 0 to 1
 * reaches that send; it toggles where its transition from 1 to 0 reaches the same. An input's parts follow its
 * transition, `inputParts`.
 */
export function describeActivityHelp(c: Container, set: number): HelpDescription {

  const lists = c.actionLists() ?? [];
  const address = handlerSets(c)?.addresses[set];
  const enter = address === undefined ? undefined
    : taggedList(c, address)?.entries.find((one) => one.tag === HANDLER_TAG_ENTER);

  return describeStartWrites(c, enter === undefined ? [] : lists[enter.operand] ?? []);

}

/**
 * **The help a start of `start`'s instructions asks**, `describeActivityHelp` for a start not yet in a configuration:
 * the same reading of its writes and of the lists it calls one level down, over the devices' variables and transitions
 * `c` holds. So a caller that knows what a start will write, before the activity is composed, asks the rule the help is
 * built by rather than a copy of it: the Harmony 600, 650, 665 and 700's count of the variables a build will use,
 * `families/harmony-600-650-700/variablecount.ts`.
 */
export function describeStartWrites(c: Container, start: readonly Instruction[]): HelpDescription {

  const lists = c.actionLists() ?? [];
  const byIndex = new Map(deviceVariables(c).map((one) => [one.index, one]));
  const records = stateRecords(c) ?? [];

  const powers: HelpPart[] = [];
  const inputs: HelpInput[] = [];
  let unpowered = 0;
  const read = (instructions: readonly Instruction[], depth: number): void => {
    for (const one of instructions) {
      if (one.opcode === ACTION_LIST_INDEX_OPCODE && depth === 0) {
        read(lists[one.operand] ?? [], depth + 1);
        continue;
      }
      // The null instruction, a device with no power variable switched on, `startSwitchedOn`.
      if (one.opcode === 0 && one.operand === 0) {
        unpowered += 1;
        continue;
      }
      if (one.opcode < STATE_WRITE_BASE) continue;
      const variable = byIndex.get(one.opcode - STATE_WRITE_BASE);
      if (variable === undefined) continue;
      if (variable.property === POWER) {
        if (one.operand !== 1) continue;
        const on = sendsOfTransition(c, records, variable.index, 0, 1);
        const off = sendsOfTransition(c, records, variable.index, 1, 0);
        powers.push({
          device: variable.device,
          variable: variable.index,
          value: 1,
          kind: 'power',
          sends: on,
          toggles: on.length > 0 && on.join() === off.join(),
        });
        continue;
      }
      inputs.push({
        device: variable.device,
        variable: variable.index,
        value: one.operand,
        parts: inputParts(c, records, variable.device, variable.index, one.operand, byIndex),
      });
    }
  };
  read(start, 0);

  return {
    powers: [...powers.filter((one) => one.toggles), ...powers.filter((one) => !one.toggles)],
    unpowered,
    inputs,
  };

}

/**
 * **The parts an input's value reaches**, in order: the input itself where its transition to the value sends, and
 * each state its transition writes, followed the same way. A variable with no such transition is
 * reached by stepping: its part sends one step, its transition from 0 to 1, and toggles. A variable with
 * a transition from any value, `-2`, or from any other value, `-3`, is set directly.
 */
function inputParts(
  c: Container,
  records: readonly StateRecord[],
  device: string,
  variable: number,
  value: number,
  byIndex: ReadonlyMap<number, { device: string; property: string }>,
): HelpPart[] {

  const lists = c.actionLists() ?? [];
  const values = records[variable]?.values ?? [];
  // A variable with no transitions sends nothing whatever it is set to, and is not asked about.
  if (values.length === 0) return [];
  const steps = !values.some((one) => SET_DIRECTLY.includes(one.from));
  if (steps) {
    return [{
      device,
      variable,
      value,
      kind: 'input',
      sends: sendsOfTransition(c, records, variable, 0, 1),
      toggles: true,
    }];
  }

  // No transition to the value sends nothing and is not asked about; one that runs nothing, a `NOOP` input's, is a
  // part with no sends, which Logitech's compiler asks the person to see to.
  const transition = values.find((one) => SET_DIRECTLY.includes(one.from) && one.to === value);
  if (transition === undefined) return [];

  const body: Instruction[] = transition.opcode === ACTION_LIST_INDEX_OPCODE
    ? lists[transition.operand] ?? [] : [{ opcode: transition.opcode, operand: transition.operand }];
  const own = transition.opcode === ACTION_LIST_INDEX_OPCODE && body.some((one) => one.opcode === SEND_INFRARED)
    ? [transition.operand] : [];
  const parts: HelpPart[] = [];
  if (own.length > 0) {
    parts.push({ device, variable, value, kind: 'input', sends: own, toggles: false });
    return parts;
  }
  const sends: number[] = [];
  for (const one of body) {
    if (one.opcode === ACTION_LIST_INDEX_OPCODE) sends.push(...sendingLists(lists, one.operand, 1));
    if (one.opcode < STATE_WRITE_BASE) continue;
    const state = one.opcode - STATE_WRITE_BASE;
    const named = byIndex.get(state);
    if (named === undefined || named.device !== device) continue;
    parts.push(...inputParts(c, records, device, state, one.operand, byIndex));
  }
  if (sends.length > 0) parts.unshift({ device, variable, value, kind: 'input', sends, toggles: false });
  if (parts.length === 0) parts.push({ device, variable, value, kind: 'input', sends: [], toggles: false });

  return parts;

}

/**
 * A transition's `from` that fires whatever the value was, `-2`, or whenever it differs, `-3`: either is a value set
 * directly, where a variable with neither is reached by stepping. `reference/config-format/state.md`.
 */
const SET_DIRECTLY: readonly number[] = [-2, -3];

/** The lists that send that a variable's transition from `from` to `to` reaches, in order. */
export function sendsOfTransition(
  c: Container,
  records: readonly StateRecord[],
  variable: number,
  from: number,
  to: number,
): number[] {
  const transition = records[variable]?.values.find((one) => one.from === from && one.to === to);
  if (transition?.opcode !== ACTION_LIST_INDEX_OPCODE) return [];
  return sendingLists(c.actionLists() ?? [], transition.operand, 0);
}

/**
 * The lists that send which list `index` is or reaches through its calls, in order: a list holding a `0x7D` is one
 * and is not looked into further; any other is looked into, `SEND_DEPTH` calls deep. A value map is not followed,
 * since a delay's queued entry sends nothing.
 */
function sendingLists(lists: readonly (readonly Instruction[])[], index: number, depth: number): number[] {
  const body = lists[index] ?? [];
  if (body.some((one) => one.opcode === SEND_INFRARED)) return [index];
  if (depth >= SEND_DEPTH) return [];
  return body.flatMap((one) => (one.opcode === ACTION_LIST_INDEX_OPCODE ? sendingLists(lists, one.operand, depth + 1) : []));
}

/**
 * Base slot 9 entry `set`'s tagged list with `entry` added where the tags run past it, as an activity's key map of ours
 * holds its tags in order, on either family: a length change, made through `relocate`. Refused where the set already binds the tag or is
 * of the wide form, which a key map of ours never is.
 */
export function withHandlerEntry(
  c: Container,
  set: number,
  entry: { readonly tag: number; readonly operand: number; readonly opcode: number },
): Uint8Array {

  const address = handlerSets(c)?.addresses[set];
  const list = address === undefined ? undefined : taggedList(c, address);
  if (list === undefined) throw new ComposeError(`base slot 9 entry ${set} does not read`);
  if (list.wide) throw new ComposeError(`base slot 9 entry ${set} is of the wide form, which a key map of ours never is`);
  if (list.entries.some((one) => one.tag === entry.tag)) {
    throw new ComposeError(`base slot 9 entry ${set} already binds tag 0x${entry.tag.toString(16)}`);
  }
  const k = list.entries.findIndex((one) => one.tag > entry.tag);
  const at = list.start + 1 + NARROW_ENTRY * (k < 0 ? list.entries.length : k);
  const hole = relocate(c, at, NARROW_ENTRY);
  hole.bytes.set(new Writer(NARROW_ENTRY).u8(entry.tag).u16(entry.operand).u8(entry.opcode).bytes, at);
  hole.bytes[list.start] = list.entries.length + 1;

  return restamped(hole.bytes);

}

/** A narrow tagged list entry's length: the tag, the operand and the opcode. */
const NARROW_ENTRY = 4;
