/**
 * **The counters a Yes in Help bumps, and the "Fix it now" offer All Off makes from them, on the Harmony 600, 650, 665
 * and 700.** Read off a configuration and built into one of ours. `reference/architectures/harmony-600-650-700/
 * compiler.md`, "The counters and All Off's offer", holds the reading this module puts in executable form.
 *
 * **What it is, for a person holding the remote.** Help asks "Is the TV on?" and a person answers No, the remote sends
 * the power again and asks "Now is the TV on?", and the person answers Yes: the TV needed a second try. When the same
 * device needs a second try three times, or its input five times, without a first try working in between, the remote
 * concludes that the device's delay is too short. The next time the person presses All Off while an activity runs, the
 * remote does not switch off at once but says "TV does not seem to turn on correctly in activities." and offers "Fix
 * it now"; "Exit" asks whether to switch the system off now, and the second time an offer is left that way it also
 * offers to turn these prompts off for good.
 *
 * **How it is stored**, on Logitech's compiles for the Harmony 600, 650 and 700 and held by
 * `test/families/harmony-600-650-700/fixoffer.test.ts`:
 *
 * * **two counters per device**, `InterDeviceDelayFlagCounter_<identifier>`, highest value 3, counted by the questions
 *   about the device's power, and `PowerOnDelayFlagCounter_<identifier>`, highest value 5, by the questions about its
 *   input, in an activity's help and in Off's alike. Yes to a first question lowers the counter when it is above 0,
 *   `[1F FB00, call [71 03|c, 1F F1|c]]`; Yes to the question asked after a resend raises it while below its top,
 *   `[1F FB top, call [71 02|c, 1F F2|c]]`, and at the top, `[1F FB top, call [71 05|c, call queue]]`, writes the
 *   device's number into the first of two variables that is 0 and the counter to 0, or, both taken, leaves the counter
 *   at its top;
 * * **two such pairs of variables**, one for the devices whose power needed sending again and one for those whose
 *   input did, each holding device numbers 1 up, 0 for none;
 * * **All Off's list**, scan 6's binding in base slot 9's entry 1, `allOff`: only while the wiring's `flag` is 1, which
 *   an activity's start sets and the idle entry clears, and while the prompts are not turned off, a variable of one bit,
 *   it maps the input pair's first variable through a record whose case per device number pushes the current mode and
 *   enters that device's offer, then the power pair's the same way, and selects the idle entry, switching off, where
 *   both are 0;
 * * **an offer screen per device and kind**, whose entering raises a variable of its own, highest value 100, counting
 *   how often it was shown: "Fix it now" on the lower right key, "Exit" on the key under the screen, which asks
 *   "Do you want to turn off your system now?" or, from the second showing on, first offers to turn the prompts off;
 *   every other key pops the mode it was entered over and switches off.
 *
 * "Fix it now" on Logitech's compiles enters a guided fixing of its own per device and kind, which ends by saving the
 * device's delay through the same save record the delay fixing menu saves through, `delayfixing.ts`. **A configuration
 * of ours enters the menu's own delay screen of that device instead**, the inter device delay for a power, the power
 * on delay for an input, after moving the pair's second device up into its first place, as Logitech's guided fixing
 * does when it ends; so the delay is changed and saved by the screen a long press of Help reaches, and the guided
 * fixing's twenty screens per device are not built.
 *
 * Arch 14 only: the Harmony 600, 650, 665 and 700, whose builds are one family. Read only towards hardware.
 */
import { type Container, type Instruction, parse } from '../../container/gspm.ts';
import { ACTION_LIST_INDEX_OPCODE, modeRecords, modeTable, taggedList, type TaggedEntry } from '../../container/sections.ts';
import { valueMaps } from '../../container/valuemap.ts';
import { POP_MODE, PUSH_MODE, STATE_BAND, STATE_WRITE_BASE } from '../../container/actions.ts';
import { caseQueued } from '../../inventory/activities.ts';
import { stateVariables } from '../../inventory/statevariables.ts';
import { tagSlotOrder } from '../../inventory/compilerorder.ts';
import {
  BYTE_REGISTER_LOAD,
  CONDITION_OPCODE,
  CONDITION_TWO_ARMS,
  ENTER_MODE,
  MAP_VALUE_OPCODE,
  RUN_SCREEN_PROGRAM,
  SCAN_CODE_MASK,
} from '../../inventory/instructions.ts';
import { appendActionLists, appendNarrowStateVariable, appendValueMap, ComposeError } from '../../shared/core.ts';
import { STATE_RECORD_HEADER } from '../../container/sections.ts';
import { Writer } from '../../container/emit.ts';
import { caseProgram } from '../../shared/menus.ts';
import { appendModeWithLook, type CarriedLook } from './carry.ts';
import { layOutContainer, takeApart } from '../../assembly/frame.ts';
import { withWiring } from '../../assembly/wiringparts.ts';
import { buildWiring, describeWiring } from './wiring.ts';
import { menuPageListBytes } from './menus.ts';
import { DEVICE_MODE_PROGRAM_TAG, type KeyMapEntry } from './chrome.ts';
import { ourStateColours, stateLookOf, withStateLook } from './statelook.ts';
import { FOUR_SLOT_CHOICES } from './choices.ts';
import { FOUR_SLOT_WORDS } from './words.ts';
import { buildScreenTexts, describeScreenTexts, withScreenTexts } from './screentexts.ts';
import { arch14Starts } from './start.ts';
import {
  describeOffHelp,
  EXIT_HELP_TAG,
  fourSlotActivityHelp,
  fourSlotHelpQuestions,
  type HelpActivity,
  fourSlotOffHelp,
  type HelpCounting,
  type HelpCountingOf,
  helpProgramWith,
  HELP_RELEASE_TAG,
  idleEntry,
  MODE_ENTER_TAG,
  NO_TAG,
  YES_TAG,
} from './help.ts';
import {
  ACCUMULATOR_FROM_VARIABLE,
  ALL_OFF_TAG,
  type BuiltDelayMenu,
  MENU_TAG_TIES,
  menuScreenCarrier,
  type MenuScreenLook,
  POP_AND_DROP,
  questionName,
  screenPartsWith,
  type ScreenWords,
  VARIABLE_FROM_ACCUMULATOR,
} from './delayfixing.ts';

/** `0x1F` with these high bytes: raise and lower the variable the low byte names. */
const INCREMENT = 0xf2;
const DECREMENT = 0xf1;

/** `0x1F` with the high byte `0xFF`: select the base slot 9 entry the low byte names, here the idle entry. */
const SELECT_ENTRY = 0xff;

/** `0x71`'s operations on the byte register and a variable, `reference/config-format/actions.md`. */
const EQUAL = 0x0000;
const NOT_EQUAL = 0x0100;
const GREATER = 0x0200;
const LESS = 0x0300;
const LESS_OR_EQUAL = 0x0500;

/** The two kinds of trouble a counter counts: a power that needed sending again, and an input. */
export type FixKind = 'power' | 'input';

/** The top of each kind's counter on every compile read: three powers, five inputs. */
export const COUNTER_TOP: Readonly<Record<FixKind, number>> = { power: 3, input: 5 };

/** The counter's label in the name tree per kind, followed by the device's identifier. */
const COUNTER_LABEL: Readonly<Record<FixKind, string>> = {
  power: 'InterDeviceDelayFlagCounter',
  input: 'PowerOnDelayFlagCounter',
};

/** The offer's count of showings per kind, and its highest value. */
const SHOWN_LABEL: Readonly<Record<FixKind, string>> = {
  power: 'InterDeviceDelayFixingTriggered',
  input: 'PowerOnDelayFixingTriggered',
};
export const SHOWN_TOP = 100;

/** A Yes of a help question as read: the counter it counts on, its top, and where its top queues the device. */
export interface HelpCountRead {
  /** The question's first screen. */
  readonly mode: number;
  readonly counter: number;
  readonly top: number;
  /** The device's number the top writes, and the pair of variables it writes it into, first and second. */
  readonly number: number;
  readonly pair: readonly [number, number];
}

/** All Off's offer as read off a configuration, `fourSlotFixOffer`. */
export interface FixOfferRead {
  readonly flag: number;
  /** The variable of one bit that turns the prompts off. */
  readonly promptsOff: number;
  /** Per kind offered, the pair's first variable and its second, undefined where no Yes queues into the pair. */
  readonly pairs: Partial<Record<FixKind, readonly [number, number | undefined]>>;
  /** Per kind and device number, the offer screen its case enters and the variable that screen's entering raises. */
  readonly offers: readonly {
    readonly kind: FixKind;
    readonly number: number;
    readonly mode: number;
    readonly shown: number;
    /** What "Fix it now", the offer's lower right key, runs. */
    readonly fix: Instruction;
  }[];
  /** "Do you want to turn off your system now?", which Exit asks. */
  readonly turnOff: number;
  /** The screen offering to turn the prompts off, which Exit asks first from an offer's second showing. */
  readonly prompts: number;
}

/** A refusal to read: the structure is not the one the module header states. */
class Unread extends Error {}

/**
 * **What each Yes of every help counts**, read off a configuration: the first question's Yes lowering its counter, and
 * the Yes of the question asked after a resend raising it and, at its top, queueing the device. One read per question
 * whose Yes counts, the first screen's and the later two's read against each other; a question whose Yes counts
 * nothing, as on a configuration of ours built without the offer, is left out.
 */
export function fourSlotHelpCounts(c: Container): HelpCountRead[] {

  const lists = c.actionLists() ?? [];
  const records = modeRecords(c) ?? [];
  const bodyOf = (list: number): Instruction[] => {
    const body = lists[list];
    if (body === undefined) throw new Unread(`list ${list} is not held`);
    return body;
  };
  const yesOf = (mode: number): TaggedEntry | undefined => {
    const page = records[mode]?.pages[0];
    return (page === undefined ? [] : taggedList(c, page.list)?.entries ?? []).find((one) => one.tag === YES_TAG);
  };
  // `[1F FB value, call [71 operation|variable, then]]`: the value, the variable and the arm.
  const guarded = (list: number, operation: number): { value: number; variable: number; then: Instruction } => {
    const [load, call] = bodyOf(list);
    if (load?.opcode !== STATE_BAND || load.operand >> 8 !== BYTE_REGISTER_LOAD || call?.opcode !== ACTION_LIST_INDEX_OPCODE) {
      throw new Unread(`list ${list} is no load and call`);
    }
    const [test, then] = bodyOf(call.operand);
    if (test?.opcode !== CONDITION_OPCODE || (test.operand & 0xff00) !== operation || then === undefined) {
      throw new Unread(`list ${call.operand} is no test of operation 0x${(operation >> 8).toString(16)}`);
    }
    return { value: load.operand & 0xff, variable: test.operand & 0xff, then };
  };

  const helps = [...fourSlotActivityHelp(c), ...[fourSlotOffHelp(c)].filter((one) => one !== undefined)];
  const out: HelpCountRead[] = [];
  const seen = new Set<number>();
  for (const help of helps) {
    for (const question of help.questions) {
      const [asked, now, again] = question.modes;
      if (question.kind !== 'yes or no' || asked === undefined || seen.has(asked)) continue;
      seen.add(asked);
      const first = yesOf(asked);
      if (first?.opcode !== ACTION_LIST_INDEX_OPCODE) continue;
      try {
        // The first question's Yes: lower the counter where it is above 0, then go on.
        const [lower] = bodyOf(first.operand);
        if (lower?.opcode !== ACTION_LIST_INDEX_OPCODE) throw new Unread(`question ${asked}'s Yes calls nothing first`);
        const lowered = guarded(lower.operand, LESS);
        if (lowered.value !== 0 || lowered.then.opcode !== STATE_BAND || lowered.then.operand !== ((DECREMENT << 8) | lowered.variable)) {
          throw new Unread(`question ${asked}'s Yes does not lower a counter above 0`);
        }
        const counter = lowered.variable;
        // The two later screens' Yes: raise below the top, and at the top queue the device.
        const reads = [now, again].map((mode) => {
          const yes = mode === undefined ? undefined : yesOf(mode);
          if (yes?.opcode !== ACTION_LIST_INDEX_OPCODE) throw new Unread(`question ${asked}'s later Yes is no list`);
          const [raise, queue] = bodyOf(yes.operand);
          if (raise?.opcode !== ACTION_LIST_INDEX_OPCODE || queue?.opcode !== ACTION_LIST_INDEX_OPCODE) {
            throw new Unread(`question ${asked}'s later Yes is not two calls`);
          }
          const raised = guarded(raise.operand, GREATER);
          const topped = guarded(queue.operand, LESS_OR_EQUAL);
          if (raised.variable !== counter || topped.variable !== counter || raised.value !== topped.value
              || raised.then.operand !== ((INCREMENT << 8) | counter) || topped.then.opcode !== ACTION_LIST_INDEX_OPCODE) {
            throw new Unread(`question ${asked}'s later Yes does not count on its counter`);
          }
          return { top: raised.value, ...queued(topped.then.operand, counter, bodyOf) };
        });
        const [one, two] = reads;
        if (one === undefined || two === undefined || one.top !== two.top || one.number !== two.number || one.pair.join() !== two.pair.join()) {
          throw new Unread(`question ${asked}'s two later screens count differently`);
        }
        out.push({ mode: asked, counter, ...one });
      } catch (error) {
        if (error instanceof Unread) continue;
        throw error;
      }
    }
  }

  return out;

}

/**
 * The list a counter's top calls: `[1F FB00, call [71 8000|first, call [first := n, counter := 0], call [71 0000|second,
 * call [second := n, counter := 0]]]]`, the device's number into the first variable of the pair that is 0.
 */
function queued(
  list: number,
  counter: number,
  bodyOf: (list: number) => Instruction[],
): { number: number; pair: readonly [number, number] } {

  const [load, call] = bodyOf(list);
  if (load?.opcode !== STATE_BAND || load.operand !== BYTE_REGISTER_LOAD << 8 || call?.opcode !== ACTION_LIST_INDEX_OPCODE) {
    throw new Unread(`the top's list ${list} loads no 0`);
  }
  const [test, into, other] = bodyOf(call.operand);
  if (test?.opcode !== CONDITION_OPCODE || (test.operand & 0xff00) !== (CONDITION_TWO_ARMS | EQUAL)
      || into?.opcode !== ACTION_LIST_INDEX_OPCODE || other?.opcode !== ACTION_LIST_INDEX_OPCODE) {
    throw new Unread(`the top's list ${call.operand} is no two armed test`);
  }
  const write = (body: readonly Instruction[], variable: number): number => {
    const [first, cleared] = body;
    if (first?.opcode !== STATE_WRITE_BASE + variable || cleared?.opcode !== STATE_WRITE_BASE + counter || cleared.operand !== 0) {
      throw new Unread(`the top writes no number into variable ${variable} and 0 into its counter`);
    }
    return first.operand;
  };
  const firstVariable = test.operand & 0xff;
  const number = write(bodyOf(into.operand), firstVariable);
  // The second place loads 0 again and tests the second variable with one arm.
  const [again, secondCall] = bodyOf(other.operand);
  if (again?.opcode !== STATE_BAND || again.operand !== BYTE_REGISTER_LOAD << 8 || secondCall?.opcode !== ACTION_LIST_INDEX_OPCODE) {
    throw new Unread(`the top's second place, list ${other.operand}, loads no 0`);
  }
  const [secondTest, secondInto] = bodyOf(secondCall.operand);
  if (secondTest?.opcode !== CONDITION_OPCODE || (secondTest.operand & 0xff00) !== EQUAL || secondInto?.opcode !== ACTION_LIST_INDEX_OPCODE) {
    throw new Unread(`the top's second place, list ${other.operand}, is no test`);
  }
  const secondVariable = secondTest.operand & 0xff;
  if (write(bodyOf(secondInto.operand), secondVariable) !== number) throw new Unread('the top writes two numbers');

  return { number, pair: [firstVariable, secondVariable] };

}


/**
 * **All Off's offer read off a configuration**, from scan 6's list in entry 1, `allOff`, through the tests of the flag
 * and the prompts' variable, one step per pair keyed by its first variable, and each offer screen to its Exit. The kind
 * of each pair is read off its offers' counts of showings, by their names. Undefined where scan 6 calls no list of
 * Help's; refused where the walk meets another shape, naming where.
 */
export function fourSlotFixOffer(c: Container): FixOfferRead | undefined {

  const wiring = describeWiring(takeApart(c));
  const list = wiring.lists['allOff'];
  const flag = wiring.variables['flag'];
  const idle = idleEntry(c);
  if (!wiring.settings.help || list === undefined || flag === undefined || idle === undefined) return undefined;
  const lists = c.actionLists() ?? [];
  const records = modeRecords(c) ?? [];
  const maps = valueMaps(c) ?? [];
  const labels = new Map(stateVariables(c).map((one) => [one.index, one.label]));
  const bodyOf = (n: number): Instruction[] => {
    const body = lists[n];
    if (body === undefined) throw new ComposeError(`All Off's offer names list ${n}, which base slot 10 does not hold`);
    return body;
  };
  // `[1F FB value, call [71 operation|variable, a, b]]`.
  const step = (n: number, operation: number): { value: number; variable: number; arms: Instruction[] } => {
    const [load, call] = bodyOf(n);
    if (load?.opcode !== STATE_BAND || load.operand >> 8 !== BYTE_REGISTER_LOAD || call?.opcode !== ACTION_LIST_INDEX_OPCODE) {
      throw new ComposeError(`All Off's list ${n} is no load and call`);
    }
    const [test, ...arms] = bodyOf(call.operand);
    if (test?.opcode !== CONDITION_OPCODE || (test.operand & 0xff00) !== operation) {
      throw new ComposeError(`All Off's list ${call.operand} is no test of operation 0x${(operation >> 8).toString(16)}`);
    }
    return { value: load.operand & 0xff, variable: test.operand & 0xff, arms };
  };
  const callOf = (one: Instruction | undefined, where: string): number => {
    if (one?.opcode !== ACTION_LIST_INDEX_OPCODE) throw new ComposeError(`${where} calls nothing`);
    return one.operand;
  };
  const switchesOff = (one: Instruction | undefined): boolean => one?.opcode === STATE_BAND && one.operand === ((SELECT_ENTRY << 8) | idle);

  const flagged = step(list, CONDITION_TWO_ARMS | EQUAL);
  if (flagged.value !== 1 || flagged.variable !== flag || !switchesOff(flagged.arms[1])) {
    throw new ComposeError('All Off\'s list does not test the flag first, switching off where no activity ran');
  }
  const prompted = step(callOf(flagged.arms[0], 'the flag\'s arm'), CONDITION_TWO_ARMS | EQUAL);
  if (prompted.value !== 0 || !switchesOff(prompted.arms[1])) throw new ComposeError('All Off\'s list does not test the prompts');

  // One step per pair: a device queued in its first variable maps it through the record of offers, and otherwise
  // the next pair is asked, the last switching off.
  const steps: { variable: number; mapped: Instruction | undefined }[] = [];
  let next = prompted.arms[0];
  while (next?.opcode === ACTION_LIST_INDEX_OPCODE) {
    const one = step(next.operand, CONDITION_TWO_ARMS | NOT_EQUAL);
    if (one.value !== 0) throw new ComposeError(`All Off's step ${next.operand} tests its pair against ${one.value}, not 0`);
    steps.push({ variable: one.variable, mapped: one.arms[0] });
    next = one.arms[1];
  }
  if (!switchesOff(next) || steps.length === 0) throw new ComposeError('All Off\'s steps do not end switching off');

  const offers: FixOfferRead['offers'][number][] = [];
  const pairs: Partial<Record<FixKind, readonly [number, number | undefined]>> = {};
  let turnOff: number | undefined;
  let prompts: number | undefined;
  const counts = fourSlotHelpCounts(c);
  for (const { variable, mapped } of steps) {
    if (mapped?.opcode !== MAP_VALUE_OPCODE || (mapped.operand & 0xff) !== variable) throw new ComposeError(`All Off's step on ${variable} maps no record`);
    const record = maps[mapped.operand >> 8];
    if (record === undefined) throw new ComposeError(`All Off's record ${mapped.operand >> 8} is not held`);
    const kinds = new Set<FixKind>();
    for (const [number, address] of record.entries) {
      const queuedCall = caseQueued(c, address);
      const [push, enter] = bodyOf(callOf(queuedCall, `the offer's case ${number}`));
      if (push?.opcode !== PUSH_MODE.opcode || push.operand !== PUSH_MODE.operand || enter?.opcode !== ENTER_MODE) {
        throw new ComposeError(`the offer's case ${number} does not push and enter`);
      }
      const mode = enter.operand;
      const own = records[mode]?.entries ?? [];
      const shownEntry = own.find((one) => one.tag === MODE_ENTER_TAG);
      if (shownEntry?.opcode !== STATE_BAND || shownEntry.operand >> 8 !== INCREMENT) throw new ComposeError(`offer ${mode} counts no showing`);
      const shown = shownEntry.operand & 0xff;
      const kind = (Object.keys(SHOWN_LABEL) as FixKind[]).find((one) => labels.get(shown) === `${SHOWN_LABEL[one]}_${labels.get(shown)?.split('_')[1]}`);
      if (kind === undefined) throw new ComposeError(`offer ${mode}'s count of showings is not named for a kind`);
      kinds.add(kind);
      const page = records[mode]?.pages[0];
      const fix = (page === undefined ? [] : taggedList(c, page.list)?.entries ?? []).find((one) => one.tag === YES_TAG);
      if (fix === undefined) throw new ComposeError(`offer ${mode} binds no "Fix it now"`);
      // Exit: from the second showing on it offers to turn the prompts off, every showing asks to switch off. A power
      // offer's Exit on Logitech's compiles first puts back the delay its guided fixing may have changed: two calls, the
      // second the question.
      const exitList = callOf(own.find((one) => one.tag === EXIT_HELP_TAG), `offer ${mode}'s Exit`);
      const exitBody = bodyOf(exitList);
      const asking = exitBody[0]?.opcode === ACTION_LIST_INDEX_OPCODE ? callOf(exitBody.at(-1), `offer ${mode}'s Exit`) : exitList;
      const asked = step(asking, CONDITION_TWO_ARMS | LESS);
      if (asked.variable !== shown || asked.value !== 1) throw new ComposeError(`offer ${mode}'s Exit does not test its showings`);
      const [pushed, entered] = bodyOf(callOf(asked.arms[0], `offer ${mode}'s Exit's first arm`));
      const off = asked.arms[1];
      if (pushed?.operand !== PUSH_MODE.operand || entered?.opcode !== ENTER_MODE || off?.opcode !== ENTER_MODE) {
        throw new ComposeError(`offer ${mode}'s Exit does not ask`);
      }
      prompts ??= entered.operand;
      turnOff ??= off.operand;
      if (prompts !== entered.operand || turnOff !== off.operand) throw new ComposeError('two offers ask with different screens');
      offers.push({
        kind,
        number,
        mode,
        shown,
        fix: { opcode: fix.opcode, operand: fix.operand },
      });
    }
    const [kind, ...others] = [...kinds];
    if (kind === undefined || others.length > 0) throw new ComposeError(`All Off's record on ${variable} offers ${kinds.size} kinds, not one`);
    // The pair's second variable is the one a counter's top queues into after the first; none where no Yes counts.
    pairs[kind] = [variable, counts.find((one) => one.pair[0] === variable)?.pair[1]];
  }
  if (turnOff === undefined || prompts === undefined) throw new ComposeError('All Off offers nothing');

  return {
    flag,
    promptsOff: prompted.variable,
    pairs,
    offers,
    turnOff,
    prompts,
  };

}

/**
 * **The devices and kinds the help of a configuration of ours will count**, read off it before the help is built by the
 * rule the help builders ask by, `fourSlotHelpQuestions` and `describeOffHelp`: each device whose power an activity's
 * help or Off's asks about, and each whose input an activity's help asks about. Empty where no activity's help asks
 * anything or there is no Off's Help, since All Off's offer, the one reader of the counters, is built only with both:
 * the offer shows only after an activity ran, and it is bound with Off's Help and the menu, `withFourSlotFixOffer`.
 */
export function fourSlotCountedQuestions(
  c: Container,
  activities: readonly HelpActivity[],
  names: ReadonlyMap<string, string>,
): { device: string; kind: FixKind }[] {

  const starts = arch14Starts(c);
  const asked = activities.flatMap((activity) => {
    const set = starts.sets.get(activity.value);
    if (set === undefined) throw new ComposeError(`activity ${activity.value} has no key map to count its help in`);
    return fourSlotHelpQuestions(c, set, activity, names).map((question) => ({
      device: question.device,
      kind: question.input === undefined ? 'power' as const : 'input' as const,
    }));
  });
  const off = describeOffHelp(c).map((part) => {
    const device = names.get(part.device);
    if (device === undefined) throw new ComposeError(`no device of the document is the configuration's ${part.device}`);
    return { device, kind: 'power' as const };
  });

  return asked.length === 0 || off.length === 0 ? [] : [...asked, ...off];

}

/** A device of the document as the counters and the offer are built for it: its name, number and identifier. */
export interface FixDevice {
  readonly name: string;
  readonly number: number;
  readonly identifier: number;
}

/** One device's counter of one kind as built, and the three lists a Yes calls on it. */
export interface BuiltCounter {
  readonly device: string;
  /** The device's place in the document, 1 up, which the counter's top queues and All Off's record keys its offer by. */
  readonly number: number;
  readonly identifier: number;
  readonly kind: FixKind;
  readonly variable: number;
  /** The variable counting how often All Off showed the device's offer of this kind. */
  readonly shown: number;
  readonly counting: HelpCounting;
}

/** What `withFourSlotHelpCounters` built: the counters, the pairs and the prompts' variable, and the lists a pair moves up by. */
export interface BuiltHelpCounters {
  readonly counters: readonly BuiltCounter[];
  readonly pairs: Partial<Record<FixKind, readonly [number, number]>>;
  readonly promptsOff: number;
  /** Per kind, the list moving the pair's second device into its first place, or clearing the first. */
  readonly shift: Partial<Record<FixKind, number>>;
}

/** Each device and kind `asked` names once, in the order of `devices`, power first: the counters a build makes. */
function countedPairs<D extends { readonly name: string }>(
  devices: readonly D[],
  asked: readonly { readonly device: string; readonly kind: FixKind }[],
): { device: D; kind: FixKind }[] {

  const deviceOf = (name: string): D => {
    const device = devices.find((one) => one.name === name);
    if (device === undefined) throw new ComposeError(`no device of the document is called ${name}`);
    return device;
  };

  return (['power', 'input'] as const).flatMap((kind) => devices
    .filter((device) => asked.some((one) => one.kind === kind && deviceOf(one.device) === device))
    .map((device) => ({ device, kind })));

}

/**
 * **How many state variables `withFourSlotHelpCounters` adds for `asked`**: the prompts' bit, a pair per kind counted,
 * and per device and kind a counter and its offer's count of showings, the order the builder appends them in; none
 * where nothing counts, as the assembly then builds no counter. Asked by the count of the variables a build will use,
 * `variablecount.ts`, so the count follows the builder's own pairing, `countedPairs`.
 */
export function fourSlotHelpCounterVariables(
  devices: readonly string[],
  asked: readonly { readonly device: string; readonly kind: FixKind }[],
): number {

  const wanted = countedPairs(devices.map((name) => ({ name })), asked);
  const kinds = new Set(wanted.map((one) => one.kind));

  return wanted.length === 0 ? 0 : 1 + 2 * kinds.size + 2 * wanted.length;

}

/**
 * **The counters a Yes counts on, built onto a configuration of ours before its help**, one per device and kind the help
 * will ask about, `asked`: the variables as Logitech's compiler names them, the pairs and the prompts' variable, which it
 * leaves unnamed, each offer's count of showings, and the lists a Yes calls, shared by every question about the same
 * device and kind, as `fourSlotHelpCounts` reads them. Gives the help builders their `HelpCountingOf` through
 * `countingOf`.
 */
export function withFourSlotHelpCounters(
  c: Container,
  devices: readonly FixDevice[],
  asked: readonly { readonly device: string; readonly kind: FixKind }[],
): { container: Container; built: BuiltHelpCounters } {

  // Each device and kind once, in the document's order, power first.
  const wanted = countedPairs(devices, asked);
  if (wanted.length === 0) throw new ComposeError('no question counts, so no counter is built');
  const kinds = (['power', 'input'] as const).filter((kind) => wanted.some((one) => one.kind === kind));
  // A pair holds a device by its place in the document, 1 up, as Logitech's by its place in theirs: a value that lives
  // only while the remote runs, since the start seeds every variable again, and stays a byte where a device's number
  // need not.
  const placeOf = (device: FixDevice): number => devices.indexOf(device) + 1;
  const highest = Math.max(...wanted.map((one) => placeOf(one.device)));

  // The variables: the prompts' bit, a pair per kind counted, then per device and kind a counter and its offer's count
  // of showings. Each holds a byte, so it goes in among the one byte variables, as Logitech's compiler puts them and
  // as the state tables' rebuild places a variable by its maximum; every two byte variable moves up one, and nothing
  // else of a configuration of ours names one before the delay fixing menu's programs are drawn.
  let current = c;
  const variable = (name: string | undefined, max: number): number => {
    const record = new Writer(STATE_RECORD_HEADER).u16(0).u16(max).u16(0).u8(0).bytes;
    const appended = appendNarrowStateVariable(current, record, name);
    current = parse(appended.bytes);
    return appended.variable;
  };
  const promptsOff = variable(undefined, 1);
  const pairs: Partial<Record<FixKind, readonly [number, number]>> = {};
  for (const kind of kinds) pairs[kind] = [variable(undefined, highest), variable(undefined, highest)];
  const counterVariables = wanted.map((one) => variable(
    `${COUNTER_LABEL[one.kind]}_${one.device.identifier}_${COUNTER_TOP[one.kind] + 1}`,
    COUNTER_TOP[one.kind],
  ));
  const shownVariables = wanted.map((one) => variable(
    `${SHOWN_LABEL[one.kind]}_${one.device.identifier}_${SHOWN_TOP + 1}`,
    SHOWN_TOP,
  ));

  // The lists, each body `[operand, opcode]` pairs, a list naming one appended after it by the index it will have.
  const firstList = current.actionLists()?.length;
  if (firstList === undefined) throw new ComposeError('base slot 10 does not read');
  const bodies: (readonly [number, number])[][] = [];
  const add = (body: (readonly [number, number])[]): number => firstList + bodies.push(body) - 1;
  const call = (list: number): readonly [number, number] => [list, ACTION_LIST_INDEX_OPCODE];
  const load = (value: number): readonly [number, number] => [(BYTE_REGISTER_LOAD << 8) | value, STATE_BAND];
  const test = (operation: number, on: number): readonly [number, number] => [operation | on, CONDITION_OPCODE];
  const write = (on: number, value: number): readonly [number, number] => [value, STATE_WRITE_BASE + on];
  const guarded = (value: number, operation: number, on: number, ...then: (readonly [number, number])[]): number => {
    return add([load(value), call(add([test(operation, on), ...then]))]);
  };

  const counters: BuiltCounter[] = wanted.map((one, k) => {
    const counter = counterVariables[k] as number;
    const top = COUNTER_TOP[one.kind];
    const [first, second] = pairs[one.kind] as readonly [number, number];
    const number = placeOf(one.device);
    const intoSecond = guarded(0, EQUAL, second, call(add([write(second, number), write(counter, 0)])));
    const queue = guarded(0, CONDITION_TWO_ARMS | EQUAL, first, call(add([write(first, number), write(counter, 0)])), call(intoSecond));
    return {
      device: one.device.name,
      number,
      identifier: one.device.identifier,
      kind: one.kind,
      variable: counter,
      shown: shownVariables[k] as number,
      counting: {
        lower: guarded(0, LESS, counter, [(DECREMENT << 8) | counter, STATE_BAND]),
        raise: guarded(top, GREATER, counter, [(INCREMENT << 8) | counter, STATE_BAND]),
        top: guarded(top, LESS_OR_EQUAL, counter, call(queue)),
      },
    };
  });

  // Per kind, the pair moved up: the second device into the first place where there is one, else the first cleared.
  const shift: Partial<Record<FixKind, number>> = {};
  for (const kind of kinds) {
    const [first, second] = pairs[kind] as readonly [number, number];
    const moveUp = add([[(ACCUMULATOR_FROM_VARIABLE << 8) | second, STATE_BAND], [(VARIABLE_FROM_ACCUMULATOR << 8) | first, STATE_BAND], write(second, 0)]);
    shift[kind] = guarded(0, CONDITION_TWO_ARMS | NOT_EQUAL, second, call(moveUp), write(first, 0));
  }

  const appended = appendActionLists(current, bodies);
  if (appended.first !== firstList) throw new ComposeError(`the counters' lists went in at ${appended.first} and not after the table's last`);

  return {
    container: parse(appended.bytes),
    built: {
      counters,
      pairs,
      promptsOff,
      shift,
    },
  };

}

/** The counting lists of `built` for a device by the document's name and a kind, as the help builders ask them. */
export function countingOf(built: BuiltHelpCounters): HelpCountingOf {
  return (device, kind) => built.counters.find((one) => one.device === device && one.kind === kind)?.counting;
}

/** What `withFourSlotFixOffer` built: the offer screens and the three screens they share, and All Off's list. */
export interface BuiltFixOffer {
  readonly allOff: number;
  readonly offers: readonly { readonly kind: FixKind; readonly number: number; readonly mode: number; readonly shown: number }[];
  readonly turnOff: number;
  readonly prompts: number;
  readonly noMore: number;
}

/** The keys an offer screen and its three shared screens leave alone as Logitech's: the activity keys and Help's press. */
const LEFT_TAGS: readonly number[] = [0x81, 0x83, 0x85, 0x84, 0x87];

/**
 * **All Off's offer, built onto a configuration of ours** after its help, its counters and the delay fixing menu, as
 * Logitech's compiler builds it on the Harmony 600, 650 and 700 and drawn in our look over the idle state's colour, as
 * the menu is:
 *
 * * **All Off's list**, scan 6's binding in entry 1, switching off at once unless an activity ran and the prompts are
 *   on, and otherwise mapping each pair's first variable, inputs first, through a record of one case per device queued
 *   there, which pushes the current mode and enters that device's offer; the wiring is built again with `help`, which
 *   binds it, so the wiring's own check holds it;
 * * **an offer per counter**, "The TV did not always come on in an activity." or "... switch inputs ...", whose
 *   entering counts its showings; "Fix it now" moves the pair up and opens the device's delay screen of the menu, the
 *   inter device delay for a power, the power on delay for an input; Exit asks "Switch the system off now?", from the
 *   second showing on first offering to stop the offers; the activity keys and Help's press pop and drop, All Off pops
 *   and switches off;
 * * **three shared screens**: "Switch the system off now?", No going back where All Off was pressed and Yes switching
 *   off; the offer to stop offering, Back going back to the offer, Stop setting the prompts' bit; and the screen saying
 *   so, whose OK asks to switch off.
 *
 * Where it differs from Logitech's, by choice: "Fix it now" opens the menu's delay screen rather than a guided fixing of
 * its own, and the words are ours.
 */
export function withFourSlotFixOffer(
  c: Container,
  counters: BuiltHelpCounters,
  menu: BuiltDelayMenu,
): { container: Container; built: BuiltFixOffer } {

  const idle = idleEntry(c);
  if (idle === undefined) throw new ComposeError('the configuration has no one idle entry for All Off to switch off through');
  const flag = describeWiring(takeApart(c)).variables['flag'];
  if (flag === undefined) throw new ComposeError('the wiring names no flag for an activity having run');

  // Each counter's offer, inputs first as All Off asks them, and its count of showings.
  const offered = (['input', 'power'] as const).flatMap((kind) => counters.counters.filter((one) => one.kind === kind));
  let current = c;
  const shown = offered.map((one) => one.shown);

  // The look of the state with no activity running, which the menu's screens are drawn over too.
  const colour = ourStateColours(current).idle ?? FOUR_SLOT_CHOICES.stateColours.idle;
  current = withStateLook(current, colour);
  const look = stateLookOf(current, colour);
  if (look === undefined) throw new ComposeError('the look of the state with no activity running was not added');
  const frame = { colour, corner: look.corner };

  // The modes, numbered before anything moves: an offer per counter, then the three shared screens.
  const table = modeTable(current);
  if (table === undefined) throw new ComposeError('base slot 6 states no table');
  const firstMode = table.addresses.length;
  const turnOff = firstMode + offered.length;
  const prompts = turnOff + 1;
  const noMore = turnOff + 2;

  // The records All Off maps a pair's first variable through, one a kind, numbered before they are appended.
  const firstRecord = (valueMaps(current) ?? []).length;
  const kinds = (['input', 'power'] as const).filter((kind) => offered.some((one) => one.kind === kind));
  const recordOf = (kind: FixKind): number => firstRecord + kinds.indexOf(kind);

  // The lists.
  const firstList = current.actionLists()?.length;
  if (firstList === undefined) throw new ComposeError('base slot 10 does not read');
  const bodies: (readonly [number, number])[][] = [];
  const add = (body: (readonly [number, number])[]): number => firstList + bodies.push(body) - 1;
  const call = (list: number): readonly [number, number] => [list, ACTION_LIST_INDEX_OPCODE];
  const enter = (mode: number): readonly [number, number] => [mode, ENTER_MODE];
  const plain = (one: { readonly opcode: number; readonly operand: number }): readonly [number, number] => [one.operand, one.opcode];
  const load = (value: number): readonly [number, number] => [(BYTE_REGISTER_LOAD << 8) | value, STATE_BAND];
  const test = (operation: number, on: number): readonly [number, number] => [operation | on, CONDITION_OPCODE];
  const switchOff: readonly [number, number] = [(SELECT_ENTRY << 8) | idle, STATE_BAND];

  const exitAll = add([plain(POP_AND_DROP), switchOff]);
  const askPrompts = add([plain(PUSH_MODE), enter(prompts)]);
  const toTurnOff = add([plain(POP_AND_DROP), enter(turnOff)]);
  const leaveBoth = add([plain(POP_AND_DROP), plain(POP_AND_DROP), switchOff]);
  const stop = add([[1, STATE_WRITE_BASE + counters.promptsOff], plain(POP_AND_DROP), enter(noMore)]);
  const offerLists = offered.map((one, k) => {
    const device = menu.devices.find((each) => each.identifier === one.identifier);
    const shift = counters.shift[one.kind];
    if (device === undefined || shift === undefined) throw new ComposeError(`the ${one.device} has no delay screens to open from its offer`);
    const mode = firstMode + k;
    return {
      open: add([plain(PUSH_MODE), enter(mode)]),
      fix: add([call(shift), call(one.kind === 'power' ? device.into.interDevice : device.into.powerOn)]),
      exit: add([load(1), call(add([test(CONDITION_TWO_ARMS | LESS, shown[k] as number), call(askPrompts), enter(turnOff)]))]),
    };
  });
  // The steps of All Off's list, from the last: each pair's first variable mapped through its record, or the next step.
  let next: readonly [number, number] = switchOff;
  for (const kind of [...kinds].reverse()) {
    const first = (counters.pairs[kind] as readonly [number, number])[0];
    next = call(add([load(0), call(add([test(CONDITION_TWO_ARMS | NOT_EQUAL, first), [(recordOf(kind) << 8) | first, MAP_VALUE_OPCODE], next]))]));
  }
  const prompted = add([load(0), call(add([test(CONDITION_TWO_ARMS | EQUAL, counters.promptsOff), next, switchOff]))]);
  const allOff = add([load(1), call(add([test(CONDITION_TWO_ARMS | EQUAL, flag), call(prompted), switchOff]))]);
  const appended = appendActionLists(current, bodies);
  if (appended.first !== firstList) throw new ComposeError(`the offer's lists went in at ${appended.first} and not after the table's last`);
  current = parse(appended.bytes);

  // The records, a case per device queued, each calling the list that pushes and enters its offer.
  for (const kind of kinds) {
    const cases = offered.map((one, k) => ({ one, k })).filter((each) => each.one.kind === kind).sort((a, b) => a.one.number - b.one.number);
    const mapped = appendValueMap(
      current,
      cases.map((each) => each.one.number),
      cases.map((each) => caseProgram(ACTION_LIST_INDEX_OPCODE, (offerLists[each.k] as (typeof offerLists)[number]).open)),
    );
    if (mapped.table !== recordOf(kind)) throw new ComposeError(`the ${kind} offers' record went in at ${mapped.table}, not ${recordOf(kind)}`);
    current = parse(mapped.bytes);
  }

  // The screens. The keys every one binds as Logitech's do, in the order the menu's screens store them.
  const ownOf = (left: { readonly opcode: number; readonly operand: number }, entries: readonly KeyMapEntry[]): KeyMapEntry[] => {
    const all: KeyMapEntry[] = [
      ...LEFT_TAGS.map((tag) => ({ tag, ...left })),
      { tag: DEVICE_MODE_PROGRAM_TAG, operand: look.corner, opcode: RUN_SCREEN_PROGRAM },
      ...entries,
    ];
    return tagSlotOrder(all.map((one) => one.tag), MENU_TAG_TIES).map((tag) => all.find((one) => one.tag === tag) as KeyMapEntry);
  };
  const toList = (tag: number, list: number): KeyMapEntry => ({ tag, operand: list, opcode: ACTION_LIST_INDEX_OPCODE });
  const scan = (tag: number): number => tag & SCAN_CODE_MASK;
  const leaving = toList(ALL_OFF_TAG, exitAll);
  const named = new Map(offered.map((one) => [one.device, questionName(current, frame, one.device, [FOUR_SLOT_WORDS.fixOfferPower, FOUR_SLOT_WORDS.fixOfferInput])]));

  // The screens' look, read off the configuration at the first of them and carried from screen to screen,
  // `appendModeWithLook`, as the delay fixing menu's are.
  const carrier = menuScreenCarrier(frame);
  let carried: CarriedLook<MenuScreenLook> | undefined;
  const place = (mode: number, own: readonly KeyMapEntry[], list: Uint8Array, words: ScreenWords): void => {
    const placed = appendModeWithLook(
      current,
      carried,
      carrier,
      mode,
      own,
      [list],
      (look, homes) => [helpProgramWith(homes, screenPartsWith(look, frame, words))],
    );
    current = placed.container;
    carried = placed.carried;
  };

  offered.forEach((one, k) => {
    const lists = offerLists[k] as (typeof offerLists)[number];
    const device = named.get(one.device) as string;
    place(
      firstMode + k,
      ownOf(POP_AND_DROP, [
        { tag: MODE_ENTER_TAG, operand: (INCREMENT << 8) | (shown[k] as number), opcode: STATE_BAND },
        toList(EXIT_HELP_TAG, lists.exit),
        leaving,
      ]),
      menuPageListBytes([{ scan: scan(YES_TAG), list: lists.fix }]),
      {
        title: FOUR_SLOT_WORDS.delayFixingTitle,
        lines: one.kind === 'power' ? FOUR_SLOT_WORDS.fixOfferPower(device) : FOUR_SLOT_WORDS.fixOfferInput(device),
        right: FOUR_SLOT_WORDS.fixNow,
        bottom: FOUR_SLOT_WORDS.delayExit,
      },
    );
  });
  place(
    turnOff,
    ownOf(POP_MODE, [{ tag: HELP_RELEASE_TAG, ...POP_MODE }, leaving]),
    menuPageListBytes([{ scan: scan(NO_TAG), ...POP_MODE }, { scan: scan(YES_TAG), list: exitAll }]),
    {
      title: FOUR_SLOT_WORDS.delayFixingTitle,
      lines: FOUR_SLOT_WORDS.fixTurnOff,
      left: FOUR_SLOT_WORDS.helpNo,
      right: FOUR_SLOT_WORDS.helpYes,
    },
  );
  place(
    prompts,
    ownOf(POP_MODE, [toList(EXIT_HELP_TAG, toTurnOff), toList(ALL_OFF_TAG, leaveBoth)]),
    menuPageListBytes([{ scan: scan(NO_TAG), ...POP_MODE }, { scan: scan(YES_TAG), list: stop }]),
    {
      title: FOUR_SLOT_WORDS.delayFixingTitle,
      lines: FOUR_SLOT_WORDS.fixPrompts,
      left: FOUR_SLOT_WORDS.delayBack,
      right: FOUR_SLOT_WORDS.fixPromptsOff,
      bottom: FOUR_SLOT_WORDS.delayExit,
    },
  );
  place(
    noMore,
    ownOf(POP_MODE, [leaving]),
    menuPageListBytes([{ scan: scan(YES_TAG), list: toTurnOff }]),
    {
      title: FOUR_SLOT_WORDS.delayFixingTitle,
      lines: FOUR_SLOT_WORDS.fixNoMore,
      right: FOUR_SLOT_WORDS.delayOk,
    },
  );

  // The wiring built again with Help whole: All Off's list on scan 6, Help's release and repeat in the idle entry as
  // Off's Help and the menu bound them.
  const laid = takeApart(current);
  const now = describeWiring(laid);
  const { offHelp, delayFixing, ...settings } = now.settings;
  if (offHelp !== true || delayFixing !== true) throw new ComposeError('All Off\'s offer is built where Off\'s Help and the delay fixing menu are');
  const wired = buildWiring({
    ...now,
    settings: {
      ...settings,
      help: true,
    },
    lists: {
      ...now.lists,
      allOff,
    },
  });
  current = parse(layOutContainer(withWiring(laid, wired)).bytes);

  // Every text drawn again by the rule the whole file keeps, as the menu does.
  const texts = takeApart(current);
  const described = describeScreenTexts(current, texts);
  const container = parse(layOutContainer(withScreenTexts(texts, buildScreenTexts(described.spec, current), described.place)).bytes);

  return {
    container,
    built: {
      allOff,
      offers: offered.map((one, k) => ({ kind: one.kind, number: one.number, mode: firstMode + k, shown: shown[k] as number })),
      turnOff,
      prompts,
      noMore,
    },
  };

}
