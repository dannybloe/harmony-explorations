/**
 * **An activity's own Help on the Harmony 600, 650 and 700**, the short press: read off a configuration, described from
 * an activity's start, and built into a configuration of ours. `reference/architectures/harmony-600-650-700/compiler.md`,
 * "An activity's Help", holds the reading this module puts in executable form.
 *
 * **What it is, for a person holding the remote.** Something did not come on with the activity: Help, pressed and let
 * go, shows "Attempting to fix the problem..." while it sends again every power and input command of the activity's
 * devices that can be sent twice without harm, and asks "Did that fix the problem?". No goes on to one question at a
 * time, "Is the TV on?", "Is the Denon set to the CBL/SAT input?": No sends that command again and asks "Now is the
 * TV on?", whose No sends it again and asks the first question once more, until Yes; Yes on the second question goes
 * to "Did that fix the problem?" again, whose No goes on to the next question. Yes on the first question goes straight
 * on to the next one, and every Yes to "Did that fix the problem?", the last question's Yes and the key under the
 * screen, "Exit Help", go back to the activity's own screen.
 *
 * **How it is stored**, measured on the 22 compiles of `ARCH14_22_FAMILY`, 78 activities, and held by
 * `test/families/harmony-600-650-700/help.test.ts`:
 *
 * * the activity's key map binds Help's **release**, tag `0x43`, straight to `0x7E`, the first screen of its help; its
 *   repeat, tag `0xC3`, held five seconds, is the advanced help and is not this module's;
 * * the first screen is **the attempt**, a screen whose only binding is its enter handler, tag 6, running
 *   `[S := 1, call send..., S := 0, call [3F D000, 7E fixed]]`, the start variable held while it sends so each command
 *   waits for its device's delay as a start's does; it is left out where nothing is sent unasked, and Help's release
 *   then enters the first question itself, on one activity of one setup;
 * * **four screens per question**: the question, the question after one resend ("Now is"), the question again after a
 *   second resend, and "Did that fix the problem?"; each binds the key under the screen, tag `0x99`, and Help's press,
 *   tag `0x83`, to the activity's working screen, and the corner program under `0x2D`, and its page binds No, the
 *   lower left key, tag `0x89`, and Yes, the lower right key, tag `0xA2`;
 * * the question's enter handler runs `[S := 1, call send, S := 0]`, and is the bracket with nothing in it where the
 *   command is one a resend would undo, a toggling power or an input reached by stepping, which the attempt leaves out
 *   too; No runs `[call send, 7E next]`;
 * * Logitech's Yes lists also count, per device, the commands that needed sending again, a call or two per answer,
 *   which a configuration of ours does not carry yet; a question of ours answers Yes with the `0x7E` alone.
 *
 * **Which questions, in which order**, from the activity's start, `describeActivityHelp`: every device the start
 * switches on, those whose power toggles first, then those switched on by a discrete code, each group in the start's
 * order; then every input the start sets, in its order. **Only the activity's own devices are asked about**, on all 78,
 * which is the help Logitech's manuals call Smart; none asks about a device the activity leaves off, which would be
 * Full, and no compile of these models has Full help to read, `reference/remotes/harmony-650/features.md`.
 *
 * **Logitech's compiler asks one question per state an input sets**, "Is the LG TV Screen set to HDMI3?", where the
 * catalogue reaches an input through states of its own. A configuration of ours asks **one question per input**, in the
 * document's words, "Is the LG TV set to the HDMI 3 input?", and its No sends what the input's states send: a choice
 * of ours, since the state's name and its values' names are the catalogue's words and not the person's. Each question
 * of ours is otherwise the shape of Logitech's.
 *
 * Arch 14 only: the Harmony 600, 650, 665 and 700, whose builds are one family. Read only towards hardware.
 *
 * @privateRemarks
 * R44, R51.
 */
import { type Container, type Instruction, parse } from '../../container/gspm.ts';
import {
  ACTION_LIST_INDEX_OPCODE,
  HANDLER_TAG_ENTER,
  handlerSets,
  modeRecords,
  modeTable,
  stateRecords,
  taggedList,
  type StateRecord,
  type TaggedEntry,
} from '../../container/sections.ts';
import { DEFERRED, STATE_WRITE_BASE } from '../../container/actions.ts';
import { DEVICE_QUANTITY, ENTER_MODE, RUN_SCREEN_PROGRAM, SEND_INFRARED } from '../../inventory/instructions.ts';
import { deviceVariables } from '../../inventory/statevariables.ts';
import { activityBindings } from '../../inventory/activities.ts';
import { reachablePrograms } from '../../screens/screen.ts';
import { characterMap, screenStrings } from '../../screens/text.ts';
import { type FontSet, fontSets } from '../../screens/font.ts';
import { Writer } from '../../container/emit.ts';
import { compilerTagOrder } from '../../inventory/compilerorder.ts';
import { relocate } from '../../edit/relocate.ts';
import type { MenuPart } from '../../compose/screenparts.ts';
import { appendMode, type ModeProgram } from '../../shared/modes.ts';
import { appendActionLists, ComposeError, restamped } from '../../shared/core.ts';
import { codesFor, textWidth } from '../../shared/spelling.ts';
import { longestCut, noteCutName } from '../../shared/cutnames.ts';
import { activityScreenChrome, fixedLineScreenParts } from './activityscreen.ts';
import {
  bottomLineParts,
  DEVICE_MODE_PROGRAM_TAG,
  DEVICE_PAGE_TOP_BAR_AT,
  inlineHomes,
  type KeyMapEntry,
} from './chrome.ts';
import { fourSlotPageList, fourSlotTemplate, menuPageBytes, menuPageListBytes } from './menus.ts';
import { FOUR_SLOT_LABEL_Y, FOUR_SLOT_LEFT_X, FOUR_SLOT_RIGHT_END, FOUR_SLOT_SCREEN_WIDTH } from './geometry.ts';
import { arch14Starts } from './start.ts';
import { FOUR_SLOT_WORDS } from './words.ts';

/** Help's release, scan 3: what a short press of Help runs. */
export const HELP_RELEASE_TAG = 0x43;

/** Help's repeat, scan 3, which a hold of five seconds raises: the advanced help, not this module's. */
export const HELP_HOLD_TAG = 0xc3;

/** Help's press, which every help screen binds back to the activity's working screen. */
export const HELP_PRESS_TAG = 0x83;

/** The key under the screen, scan 25, "Exit Help" on every help screen. */
export const EXIT_HELP_TAG = 0x99;

/** The lower left key beside the screen, scan 9: No. */
export const NO_TAG = 0x89;

/** The lower right key beside the screen, scan 34: Yes, and OK where a screen asks nothing. */
export const YES_TAG = 0xa2;

/** The power property of a device's variable, `<label>_Power_2`. */
const POWER = 'Power';

/** How deep a walk follows calls to the lists that send, deeper than any compile nests them. */
const SEND_DEPTH = 4;

/**
 * One question of an activity's help, as read off a configuration: its words, what its No sends again, and whether
 * entering it sends that first, unasked.
 */
export interface HelpQuestionRead {
  /** The question's lines joined by a space, as the configuration draws them. */
  readonly text: string;
  /** `yes or no` for a question; `ok` for a screen that only asks the person to see to it, Logitech's "Ensure". */
  readonly kind: 'yes or no' | 'ok';
  /** The lists No calls before it asks again, each a list that sends, in order. Empty for an `ok` screen. */
  readonly sends: readonly number[];
  /**
   * The lists the question's enter handler calls first, unasked: every command the part sends, which ends with what No
   * sends; empty for a command a resend would undo.
   */
  readonly entered: readonly number[];
  /** Whether the question's enter handler sends anything: false for a command a resend would undo. */
  readonly resent: boolean;
  /** The question's four screens: asked, asked after a resend, asked again, and "Did that fix the problem?". */
  readonly modes: readonly number[];
}

/** An activity's help, as read off a configuration, `fourSlotActivityHelp`. */
export interface ActivityHelpRead {
  /** The activity's base slot 9 entry, its key map. */
  readonly set: number;
  /** What Help's release enters: the attempt, or the first question where there is no attempt. */
  readonly first: number;
  /** The attempt's screen and the lists it calls between raising the start variable and lowering it. */
  readonly attempt: { readonly mode: number; readonly sends: readonly number[] } | undefined;
  readonly questions: readonly HelpQuestionRead[];
  /** The screen every way out of help goes to, the activity's working screen. */
  readonly working: number;
}

/** The entry of `entries` with `tag`, or undefined. */
function entryOf(entries: readonly TaggedEntry[], tag: number): TaggedEntry | undefined {
  return entries.find((one) => one.tag === tag);
}

/**
 * **Every activity's help in a Harmony 600, 650 or 700 configuration**, read by structure and not by its words: from
 * the release of Help in the activity's key map through the attempt, if any, and the questions, to the working screen.
 * An activity whose Help's release enters nothing, or whose help does not read as the shape the module header states,
 * is left out, so a reader asking for one activity's help gets undefined rather than a guess.
 */
export function fourSlotActivityHelp(c: Container): ActivityHelpRead[] {

  const lists = c.actionLists() ?? [];
  const modes = modeRecords(c) ?? [];
  const sets = handlerSets(c);
  const out: ActivityHelpRead[] = [];

  // A screen's own bindings, its page's first, as the firmware looks a key up: page list, then the mode's own.
  const bindingsOf = (mode: number): TaggedEntry[] => {
    const record = modes[mode];
    const page = record?.pages[0];
    const pageEntries = page === undefined ? [] : taggedList(c, page.list)?.entries ?? [];
    return [...pageEntries, ...(record?.entries ?? [])];
  };
  // Where a key of a screen goes, and the lists it calls on the way: a `0x7E` bound straight, or a list of calls
  // that ends in one.
  const step = (mode: number, tag: number): { to: number; calls: number[] } | undefined => {
    const entry = entryOf(bindingsOf(mode), tag);
    if (entry === undefined) return undefined;
    if (entry.opcode === ENTER_MODE) return { to: entry.operand, calls: [] };
    if (entry.opcode !== ACTION_LIST_INDEX_OPCODE) return undefined;
    const body = lists[entry.operand] ?? [];
    const last = body.at(-1);
    if (last?.opcode !== ENTER_MODE) return undefined;
    // Calls, and a device's delay after one where the configuration waits after an input, as in the attempt.
    const inside = body.slice(0, -1);
    if (inside.some((one) => one.opcode !== ACTION_LIST_INDEX_OPCODE && one.opcode !== DEVICE_QUANTITY)) return undefined;
    const calls = inside.filter((one) => one.opcode === ACTION_LIST_INDEX_OPCODE);
    return { to: last.operand, calls: calls.map((one) => one.operand) };
  };
  // A screen's enter handler, tag 6, read as the start variable's bracket around calls: `[S := 1, calls, S := 0]`.
  const bracket = (mode: number): { calls: number[]; rest: Instruction[] } | undefined => {
    const enter = modes[mode]?.entries.find((one) => one.tag === MODE_ENTER_TAG);
    if (enter?.opcode !== ACTION_LIST_INDEX_OPCODE) return undefined;
    const body = lists[enter.operand] ?? [];
    const first = body[0];
    const close = body.findIndex((one, k) => k > 0 && one.opcode === first?.opcode && one.operand === 0);
    if (first === undefined || first.opcode < STATE_WRITE_BASE || first.operand !== 1 || close < 0) return undefined;
    // Calls, and a device's delay where the start holds one after an input, which sends nothing of its own.
    const inside = body.slice(1, close);
    if (inside.some((one) => one.opcode !== ACTION_LIST_INDEX_OPCODE && one.opcode !== DEVICE_QUANTITY)) return undefined;
    const calls = inside.filter((one) => one.opcode === ACTION_LIST_INDEX_OPCODE);
    return { calls: calls.map((one) => one.operand), rest: body.slice(close + 1) };
  };

  for (const binding of activityBindings(c)) {
    const address = sets?.addresses[binding.set];
    const release = address === undefined ? undefined : entryOf(taggedList(c, address)?.entries ?? [], HELP_RELEASE_TAG);
    if (release?.opcode !== ENTER_MODE) continue;

    const read = readHelp(release.operand);
    if (read !== undefined) out.push({ set: binding.set, first: release.operand, ...read });
  }

  return out;

  // The help that starts at `first`, or undefined where it does not read as the module header's shape.
  function readHelp(first: number): Omit<ActivityHelpRead, 'set' | 'first'> | undefined {

    // The attempt: a screen whose page binds nothing and whose enter handler ends by deferring "Did that fix it?".
    let attempt: { mode: number; sends: number[] } | undefined;
    let fixed: number | undefined;
    let ask: number | undefined;
    let working: number | undefined;
    const opening = bracket(first);
    const deferred = opening?.rest.length === 1 && opening.rest[0]?.opcode === ACTION_LIST_INDEX_OPCODE
      ? lists[opening.rest[0].operand] ?? [] : [];
    if (opening !== undefined && step(first, NO_TAG) === undefined && step(first, YES_TAG) === undefined) {
      const [defer, enter] = deferred;
      if (defer?.opcode !== DEFERRED.opcode || defer.operand !== DEFERRED.operand || enter?.opcode !== ENTER_MODE) {
        return undefined;
      }
      attempt = { mode: first, sends: opening.calls };
      fixed = enter.operand;
      ask = step(fixed, NO_TAG)?.to;
      working = step(fixed, YES_TAG)?.to;
    } else {
      ask = first;
      working = step(first, EXIT_HELP_TAG)?.to;
    }
    if (ask === undefined || working === undefined) return undefined;

    const questions: HelpQuestionRead[] = [];
    const seen = new Set<number>();
    while (ask !== working) {
      if (ask === undefined || seen.has(ask)) return undefined;
      seen.add(ask);
      const question = readQuestion(ask, working);
      if (question === undefined) return undefined;
      questions.push(question.read);
      ask = question.next;
    }

    return { attempt, questions, working };

  }

  // One question from its first screen: its four screens, what No sends, and where it goes on to.
  function readQuestion(asked: number, working: number): { read: HelpQuestionRead; next: number } | undefined {

    const text = questionText(asked);
    const no = step(asked, NO_TAG);
    const yes = step(asked, YES_TAG);
    if (yes === undefined) return undefined;
    // A screen that asks nothing, "Ensure the Kodi is on.", OK and on.
    if (no === undefined) {
      return {
        read: {
          text,
          kind: 'ok',
          sends: [],
          entered: [],
          resent: false,
          modes: [asked],
        },
        next: yes.to,
      };
    }

    const now = step(no.to, NO_TAG);
    const nowYes = step(no.to, YES_TAG);
    const again = now === undefined ? undefined : step(now.to, NO_TAG);
    const againYes = now === undefined ? undefined : step(now.to, YES_TAG);
    if (now === undefined || nowYes === undefined || again === undefined || againYes === undefined) return undefined;
    // The question asked again sends again and asks "Now is" once more, and both answer Yes alike.
    if (again.to !== no.to || againYes.to !== nowYes.to) return undefined;
    if ([now.calls, again.calls].some((calls) => calls.join() !== no.calls.join())) return undefined;
    const fixedNo = step(nowYes.to, NO_TAG);
    const fixedYes = step(nowYes.to, YES_TAG);
    if (fixedNo?.to !== yes.to || fixedYes?.to !== working) return undefined;
    const entered = bracket(asked);
    if (entered === undefined || entered.rest.length > 0) return undefined;
    // An input of several commands is sent whole on entering and its last command alone by No, one input in the
    // corpus; every other question sends the same on both.
    const resent = entered.calls.length > 0;
    if (resent && entered.calls.slice(-no.calls.length).join() !== no.calls.join()) return undefined;

    return {
      read: {
        text,
        kind: 'yes or no',
        sends: no.calls,
        entered: entered.calls,
        resent,
        modes: [asked, no.to, now.to, nowYes.to],
      },
      next: yes.to,
    };

  }

  // The words a question screen draws above the keys beside it, its lines joined.
  function questionText(mode: number): string {
    return helpScreenLines(c, mode).join(' ');
  }

}

/** A mode's enter handler, tag 6, which the firmware runs on entering it. */
const MODE_ENTER_TAG = 6;

/**
 * **The lines a help screen draws as its question**, top to bottom: every text above the keys beside the screen's
 * lower half, `QUESTION_FLOOR`, which is where "No", "Yes" and "OK" sit on Logitech's help screens, y 82 and 90, and
 * on ours, y 90.
 */
export function helpScreenLines(c: Container, mode: number): string[] {
  const page = modeRecords(c)?.[mode]?.pages[0];
  if (page === undefined) return [];
  return screenLinesOf(c, page.program).filter((one) => one.y < QUESTION_FLOOR).map((one) => one.text);
}

/** Below every question's lines, the lowest drawn at y 47 on Logitech's and on ours, and above the keys' labels. */
const QUESTION_FLOOR = 60;

/** The texts a page's program draws, and the programs it reaches, by where each is drawn, top to bottom. */
function screenLinesOf(c: Container, program: number): { text: string; y: number }[] {
  const reached = reachablePrograms(c, [program]);
  return screenStrings(c)
    .filter((one) => reached.has(one.program))
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map((one) => ({ text: one.text, y: one.y }));
}

/**
 * **What an activity's help asks, described from its start**, the rule `fourSlotActivityHelp` reads on Logitech's
 * compiles in executable form: one part per thing the start sets, each with the lists that send it and whether a resend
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
  const start = enter === undefined ? [] : lists[enter.operand] ?? [];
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
function sendsOfTransition(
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
 * One question of an activity's help as a configuration of ours asks it: its words before and after one resend, the
 * lists No sends, and the lists entering it sends unasked, empty where a resend would undo the command.
 */
export interface HelpQuestion {
  /** The device by the document's name, and the input the document sets it to where the question is the input's. */
  readonly device: string;
  readonly input?: string | undefined;
  readonly sends: readonly number[];
  readonly entered: readonly number[];
}

/** An activity of the document as its help is built: its value on the activity counter and its devices' inputs. */
export interface HelpActivity {
  readonly value: number;
  /** Each device of the activity by the document's name, with the input the document sets it to, if any. */
  readonly devices: readonly { readonly device: string; readonly input?: string | undefined }[];
}

/**
 * **The questions an activity's help asks, built from its start**, `describeActivityHelp`, in the document's words:
 * one per device switched on, toggling powers first, "Is the LG TV on?", and **one per input the document sets**,
 * "Is the LG TV set to the HDMI 1 input?", where Logitech's compiler asks one per state the input reaches. An input's
 * No sends every part of it in order, and entering its question sends the parts a resend would not undo. A device the
 * start switches on with no power command, and an input whose transition sends nothing, are asked nothing: Logitech's
 * "Ensure" screens are not built.
 *
 * `names` maps a device's label, as the configuration names its variables, to the name the document gives it.
 */
export function fourSlotHelpQuestions(
  c: Container,
  set: number,
  activity: HelpActivity,
  names: ReadonlyMap<string, string>,
): HelpQuestion[] {

  const described = describeActivityHelp(c, set);
  const nameOf = (label: string): string => {
    const name = names.get(label);
    if (name === undefined) throw new ComposeError(`no device of the document is the configuration's ${label}`);
    return name;
  };
  const questions: HelpQuestion[] = [];

  for (const power of described.powers) {
    if (power.sends.length === 0) continue;
    questions.push({
      device: nameOf(power.device),
      sends: power.sends,
      entered: power.toggles ? [] : power.sends,
    });
  }

  for (const input of described.inputs) {
    const sends = input.parts.flatMap((part) => part.sends);
    if (sends.length === 0) continue;
    const device = nameOf(input.device);
    const stated = activity.devices.find((one) => one.device === device)?.input;
    if (stated === undefined) throw new ComposeError(`the activity's start sets the ${device}'s input and the document names none`);
    questions.push({
      device,
      input: stated,
      sends,
      entered: input.parts.filter((part) => !part.toggles).flatMap((part) => part.sends),
    });
  }

  return questions;

}

/** What `withFourSlotActivityHelp` built for one activity: its key map, its screens and its questions. */
export interface BuiltActivityHelp {
  readonly value: number;
  readonly set: number;
  /** The attempt's screen and the "Did that fix the problem?" after it, absent where nothing is sent unasked. */
  readonly attempt: { readonly mode: number; readonly fixed: number } | undefined;
  /** Per question its four screens, in the order `HelpQuestionRead.modes` reads them. */
  readonly questions: readonly { readonly words: string; readonly modes: readonly number[] }[];
}

/** The most lines a question of ours takes: from y 19 to y 47, below the top bar and above the labels. */
const QUESTION_LINES = 3;

/** The lowest question line's y, Logitech's, and the step between lines, the start up font's height. */
const QUESTION_BOTTOM_Y = 47;
const QUESTION_STEP = 14;

/** The widest question line, a start up title's, `STARTUP_TITLE_MAX`. */
const QUESTION_WIDTH = 126;

/** `text` broken greedily at its spaces into lines no wider than `width`, or undefined where a word is wider alone. */
function questionLines(text: string, widthOf: (line: string) => number): string[] | undefined {

  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines.at(-1);
    if (last !== undefined && widthOf(`${last} ${word}`) <= QUESTION_WIDTH) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }

  return lines.some((line) => widthOf(line) > QUESTION_WIDTH) ? undefined : lines;

}

/**
 * **Help, pressed and let go, in every activity of a configuration of ours**, built as Logitech's compiler builds it on
 * the Harmony 600, 650 and 700, `reference/architectures/harmony-600-650-700/compiler.md`, "An activity's Help", and
 * drawn in our look:
 *
 * * **the attempt** is a start up screen titled "Attempting to fix the problem...", `fixedLineScreenParts`, whose
 *   enter handler raises the start variable, sends every command a resend would not undo, lowers it and defers
 *   entering "Did that fix the problem?"; left out where nothing is sent unasked;
 * * **a question's four screens** each draw the activity state's background and corner program, the question in the
 *   start up font broken at 126 pixels and centred above y 47, No and Yes on the lower corners in the label font, and
 *   "Exit Help" on the bottom line, and bind the key under the screen and Help's press to the activity's working
 *   screen and the corner program under its tag; No sends and asks again, Yes goes on, with the screens linked as
 *   Logitech's are;
 * * **the activity's key map** gains Help's release, entering the attempt or the first question.
 *
 * The commands are the start's own send lists, so each waits the delay the start gives it, held by the start
 * variable as in the start; Logitech's compiler sends them through lists of the help's own with the device's
 * ordinary wait. A Yes runs the `0x7E` alone: Logitech's counts, per device, the commands that needed sending again,
 * which nothing of ours reads. An activity whose start asks nothing gets no help, Help's release staying unbound.
 *
 * A device's name too long for a question's three lines is cut short with `..`, noted at `help-question`.
 */
export function withFourSlotActivityHelp(
  c: Container,
  activities: readonly HelpActivity[],
  names: ReadonlyMap<string, string>,
): { container: Container; built: BuiltActivityHelp[] } {

  const starts = arch14Starts(c);
  const built: BuiltActivityHelp[] = [];
  let current = c;

  for (const activity of activities) {
    const set = starts.sets.get(activity.value);
    const working = starts.endsOn.get(activity.value);
    if (set === undefined || working === undefined) {
      throw new ComposeError(`activity ${activity.value} has no key map or working screen to build its help on`);
    }
    const questions = fourSlotHelpQuestions(current, set, activity, names);
    if (questions.length === 0) continue;

    const result = withOneActivityHelp(current, {
      set,
      working,
      startVariable: starts.startVariable,
      questions,
    });
    current = result.container;
    built.push({ value: activity.value, ...result.built });
  }

  return { container: current, built };

}

/** One activity's help built onto `c`, `withFourSlotActivityHelp`. */
function withOneActivityHelp(
  c: Container,
  help: {
    readonly set: number;
    readonly working: number;
    readonly startVariable: number;
    readonly questions: readonly HelpQuestion[];
  },
): { container: Container; built: Omit<BuiltActivityHelp, 'value'> } {

  const { set, working, startVariable, questions } = help;
  const table = modeTable(c);
  if (table === undefined) throw new ComposeError('base slot 6 states no table');

  // The modes, numbered before anything moves: the attempt and its "Did that fix", then four per question.
  const unasked = questions.flatMap((one) => one.entered);
  const base = table.addresses.length;
  const attempt = unasked.length === 0 ? undefined : { mode: base, fixed: base + 1 };
  const first = attempt === undefined ? base : base + 2;
  const modesOf = (k: number): [number, number, number, number] => {
    const at = first + 4 * k;
    return [at, at + 1, at + 2, at + 3];
  };
  const after = (k: number): number => (k + 1 < questions.length ? modesOf(k + 1)[0] : working);

  // The lists, each body `[operand, opcode]` pairs, appended after the table's last before the modes, whose numbers
  // they already name, as the lists name each other by the indices they are appended at.
  const firstList = c.actionLists()?.length;
  if (firstList === undefined) throw new ComposeError('base slot 10 does not read');
  const listAt = (k: number): number => firstList + k;
  const raise = (value: number): [number, number] => [value, STATE_WRITE_BASE + startVariable];
  const calls = (lists: readonly number[]): [number, number][] => lists.map((list) => [list, ACTION_LIST_INDEX_OPCODE]);
  const enter = (mode: number): [number, number] => [mode, ENTER_MODE];
  const bodies: [number, number][][] = [];
  const add = (body: [number, number][]): number => bodies.push(body) - 1;
  const deferred = attempt === undefined ? undefined : add([[DEFERRED.operand, DEFERRED.opcode], enter(attempt.fixed)]);
  const attemptList = deferred === undefined ? undefined : add([raise(1), ...calls(unasked), raise(0), ...calls([listAt(deferred)])]);
  const questionLists = questions.map((question, k) => {
    const [, now, again] = modesOf(k);
    return {
      enter: add([raise(1), ...calls(question.entered), raise(0)]),
      no: add([...calls(question.sends), enter(now)]),
      nowNo: add([...calls(question.sends), enter(again)]),
      againNo: add([...calls(question.sends), enter(now)]),
    };
  });
  const appended = appendActionLists(c, bodies);
  if (appended.first !== firstList) throw new ComposeError(`the lists went in at ${appended.first} and not after the table's last`);
  let current = parse(appended.bytes);

  const chrome = activityScreenChrome(current);
  const corner = chrome.working.corner;
  const exits: KeyMapEntry[] = [
    { tag: EXIT_HELP_TAG, operand: working, opcode: ENTER_MODE },
    { tag: HELP_PRESS_TAG, operand: working, opcode: ENTER_MODE },
    { tag: DEVICE_MODE_PROGRAM_TAG, operand: corner, opcode: RUN_SCREEN_PROGRAM },
  ];
  const ownOf = (enterList: number | undefined): KeyMapEntry[] => {
    const own = enterList === undefined ? exits : [{ tag: MODE_ENTER_TAG, operand: enterList, opcode: ACTION_LIST_INDEX_OPCODE }, ...exits];
    const order = compilerTagOrder(own.map((one) => one.tag));
    return order.map((tag) => own.find((one) => one.tag === tag) as KeyMapEntry);
  };
  const keys = (no: { list: number } | { mode: number }, yes: number): Uint8Array => menuPageListBytes([
    { scan: NO_TAG & 0x3f, ...no },
    { scan: YES_TAG & 0x3f, mode: yes },
  ]);

  // The attempt, a start up screen with its own title, whose page binds nothing.
  if (attempt !== undefined && attemptList !== undefined) {
    current = appendMode(
      current,
      attempt.mode,
      [{ tag: MODE_ENTER_TAG, operand: listAt(attemptList), opcode: ACTION_LIST_INDEX_OPCODE }],
      [fourSlotPageList([])],
      (now) => {
        // Read again off the container as it is now, since the page lists went in below the pictures.
        const startup = activityScreenChrome(now);
        return [helpProgram(now, fixedLineScreenParts(now, startup.startupPicture, startup.startupFont, FOUR_SLOT_WORDS.helpAttempt))];
      },
    );
    current = appendMode(current, attempt.fixed, ownOf(undefined), [keys({ mode: modesOf(0)[0] }, working)],
      (now) => [helpProgram(now, questionParts(now, FOUR_SLOT_WORDS.helpFixed))]);
  }

  const words: string[] = [];
  questions.forEach((question, k) => {

    const [asked, now, again, fixed] = modesOf(k);
    const lists = questionLists[k] as (typeof questionLists)[number];
    const drawn = questionWords(current, question);
    words.push(drawn.asked);

    current = appendMode(current, asked, ownOf(listAt(lists.enter)), [keys({ list: listAt(lists.no) }, after(k))],
      (here) => [helpProgram(here, questionParts(here, drawn.asked))]);
    current = appendMode(current, now, ownOf(undefined), [keys({ list: listAt(lists.nowNo) }, fixed)],
      (here) => [helpProgram(here, questionParts(here, drawn.askedAgain))]);
    current = appendMode(current, again, ownOf(undefined), [keys({ list: listAt(lists.againNo) }, fixed)],
      (here) => [helpProgram(here, questionParts(here, drawn.asked))]);
    current = appendMode(current, fixed, ownOf(undefined), [keys({ mode: after(k) }, working)],
      (here) => [helpProgram(here, questionParts(here, FOUR_SLOT_WORDS.helpFixed))]);

  });

  // Help's release in the activity's key map, entering the attempt or the first question.
  current = parse(withHandlerEntry(current, set, { tag: HELP_RELEASE_TAG, operand: attempt?.mode ?? first, opcode: ENTER_MODE }));

  return {
    container: current,
    built: {
      set,
      attempt,
      questions: questions.map((_, k) => ({ words: words[k] as string, modes: modesOf(k) })),
    },
  };

}

/** Every text a help screen draws points at an inline copy of the same glyphs where the configuration holds one. */
const POINTED: ReadonlySet<string> = new Set(['title', 'fixed', 'label', 'bottom']);

/** A help screen's program from its parts, its texts pointing at their homes in `c`, `menuPageBytes`. */
function helpProgram(c: Container, parts: readonly MenuPart[]): ModeProgram {

  const homes = inlineHomes(c);

  return {
    length: menuPageBytes(parts, homes, POINTED, (address) => address).length,
    build: (shifted) => menuPageBytes(parts, homes, POINTED, shifted),
  };

}

/** What the help screens are drawn with in `c`: the activity state's frame, the two fonts and the spelling. */
function helpLook(c: Container): {
  frame: ReturnType<typeof activityScreenChrome>['working'];
  questionFont: number;
  labelFont: number;
  codesOf: (text: string, font: number) => number[];
  widthOf: (text: string, font: number) => number;
} {

  const chrome = activityScreenChrome(c);
  const template = fourSlotTemplate(c, undefined);
  const map = characterMap(c);
  if (map === undefined) throw new ComposeError('the config draws no text this can spell from');
  const setOf = (font: number): FontSet => {
    const set = (fontSets(c) ?? [])[font];
    if (set === undefined) throw new ComposeError(`the config does not carry font ${font}`);
    return set;
  };
  const codesOf = (text: string, font: number): number[] => codesFor(map, c, setOf(font), text, font);

  return {
    frame: chrome.working,
    questionFont: chrome.startupFont,
    labelFont: template.labelFont,
    codesOf,
    widthOf: (text, font) => textWidth(c, setOf(font), codesOf(text, font)),
  };

}

/**
 * A question's two forms with the device's name whole where both break into `QUESTION_LINES` lines, and otherwise
 * with the longest start of it and `..` that does, noted as a cut at `help-question`.
 */
function questionWords(c: Container, question: HelpQuestion): { asked: string; askedAgain: string } {

  const look = helpLook(c);
  const widthOf = (line: string): number => look.widthOf(line, look.questionFont);
  const forms = (device: string): [string, string] => (question.input === undefined
    ? [FOUR_SLOT_WORDS.helpIsOn(device), FOUR_SLOT_WORDS.helpNowOn(device)]
    : [FOUR_SLOT_WORDS.helpIsSet(device, question.input), FOUR_SLOT_WORDS.helpNowSet(device, question.input)]);
  const fits = (device: string): boolean => forms(device).every((text) => {
    const lines = questionLines(text, widthOf);
    return lines !== undefined && lines.length <= QUESTION_LINES;
  });

  if (fits(question.device)) {
    const [asked, askedAgain] = forms(question.device);
    return { asked, askedAgain };
  }

  const cut = longestCut(question.device, fits);
  if (cut === undefined) {
    throw new ComposeError(`the question about the ${question.device}${question.input === undefined ? '' : `'s ${question.input} input`} `
      + `does not fit ${QUESTION_LINES} lines of ${QUESTION_WIDTH} pixels even with its name cut short`);
  }
  const [asked, askedAgain] = forms(cut);
  noteCutName({
    owner: 'device',
    name: question.device,
    place: 'help-question',
    drawn: questionLines(asked, widthOf) ?? [asked],
  });

  return { asked, askedAgain };

}

/**
 * A question screen's parts: the activity state's background, its corner program and top bar, the question centred
 * line by line above y 47, No and Yes on the lower corners, and the bottom bar with "Exit Help".
 */
function questionParts(c: Container, text: string): MenuPart[] {

  const look = helpLook(c);
  const lines = questionLines(text, (line) => look.widthOf(line, look.questionFont));
  if (lines === undefined || lines.length > QUESTION_LINES) {
    throw new ComposeError(`'${text}' does not fit a help screen's ${QUESTION_LINES} lines of ${QUESTION_WIDTH} pixels`);
  }
  if (look.frame.single === undefined) throw new ComposeError('the configuration holds no activity background to draw help on');
  const bottom = bottomLineParts(c, look.frame.bottomBar, FOUR_SLOT_WORDS.helpExit);
  const lowerY = FOUR_SLOT_LABEL_Y[1];
  const line = (one: string, k: number): MenuPart => ({
    op: 'text',
    x: Math.floor((FOUR_SLOT_SCREEN_WIDTH - look.widthOf(one, look.questionFont)) / 2),
    y: QUESTION_BOTTOM_Y - QUESTION_STEP * (lines.length - 1 - k),
    codes: look.codesOf(one, look.questionFont),
    role: 'fixed',
  });

  return [
    { op: 'image', address: look.frame.single },
    { op: 'queue', program: look.frame.corner },
    { op: 'bar', at: DEVICE_PAGE_TOP_BAR_AT, address: look.frame.topBar },
    { op: 'font', font: look.questionFont },
    ...lines.map(line),
    { op: 'font', font: look.labelFont },
    {
      op: 'text',
      x: FOUR_SLOT_LEFT_X,
      y: lowerY,
      codes: look.codesOf(FOUR_SLOT_WORDS.helpNo, look.labelFont),
      role: 'label',
    },
    {
      op: 'text',
      x: FOUR_SLOT_RIGHT_END - look.widthOf(FOUR_SLOT_WORDS.helpYes, look.labelFont),
      y: lowerY,
      codes: look.codesOf(FOUR_SLOT_WORDS.helpYes, look.labelFont),
      role: 'label',
    },
    bottom.bar,
    { op: 'font', font: bottom.font },
    bottom.text,
    { op: 'end' },
  ];

}

/**
 * Base slot 9 entry `set`'s tagged list with `entry` added where the tags run past it, as an activity's key map of ours
 * holds its tags in order: a length change, made through `relocate`. Refused where the set already binds the tag or is
 * of the wide form, which a key map of ours never is.
 */
function withHandlerEntry(c: Container, set: number, entry: KeyMapEntry): Uint8Array {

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
