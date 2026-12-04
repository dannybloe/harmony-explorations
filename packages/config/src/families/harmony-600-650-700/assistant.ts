/**
 * **The Remote Assistant on the Harmony 600, 650, 665 and 700**, read off a configuration and built into one of ours.
 * `reference/architectures/harmony-600-650-700/compiler.md`, "The welcome tour and the Remote Assistant", holds the
 * reading this module puts in executable form.
 *
 * **What it is, for a person holding the remote.** MyHarmony's `RemoteAssistant` setting. With it on, every start of
 * an activity ends on a screen titled "Remote Assistant" in place of the activity's own screen: "If any devices are
 * not setup correctly, press "Help" now.", with "Turn off Assistant" on the lower left key and "Exit" under the
 * screen. Picking the running activity again shows it again. After All Off, and whenever the remote wakes with nothing
 * running, a second screen says "If any devices are still On press "Help" now.". Help on either screen is the Help of
 * what is running, since neither screen binds it. "Exit" goes on to the activity's own screen, or to the activity
 * menu after All Off; "Turn off Assistant" does the same and stops both screens from showing until the remote starts
 * again, which seeds every variable afresh.
 *
 * **How it is stored**, on every compile of Logitech's with it on, the Harmony 600 (skin 71), 650 (skin 72), 665
 * (skin 75) and 700 (skin 66), held by `test/families/harmony-600-650-700/assistant.test.ts`:
 *
 * * **one variable of one bit**, unnamed in the name tree, starting at 0, with no transition; on the Harmony 700 it is
 *   the variable the wiring's leaving of USB tests, `assistantSeen`;
 * * **the gate**, the list the wiring's quiet list, its idle resume and the idle entry's second step call where the
 *   setting is on, `assistantGate`: `[1F FB00, call t1]`, `t1 = [71 80|a, call g2, 72 location]`, so with the
 *   variable at 0 it goes on and otherwise maps the location as the off form does at once; `g2 = [1F FB00, call t2]`,
 *   `t2 = [71 80|tourMark, call tour, 7E off]`, so before the tour has run it runs the tour, whose skipped form marks
 *   it and comes back through the quiet list, and after it enters the Off screen;
 * * **per activity a chain of two lists**, `outer = [1F FB00, call branch]` and `branch = [71 80|a, 7E screen, 7E
 *   working]`, called where the off form enters the working screen: the deferred list's second instruction, `[3F D000,
 *   call outer]` in place of `[3F D000, 7E working]`, and tag 5's second to last, the step picking the running
 *   activity again ends on;
 * * **per activity a screen**, a mode whose own list binds the key under the screen to entering the working screen,
 *   and whose one page binds the lower left key to `[a := 1, 7E working]`;
 * * **the Off screen**, whose own list binds the key under the screen to mapping the location, and whose page binds
 *   the lower left key to `[a := 1, 72 location]`.
 *
 * Logitech's compiles also hold one copy of each screen's turning off list that nothing names; a configuration of
 * ours leaves those out. **The off form**, what a start runs where the setting is off, is the deferred list entering
 * the working screen itself and tag 5 ending on it, and the gate's three callers mapping the location directly, the
 * form every configuration of ours had before this module and keeps where the setting is off.
 *
 * **What a configuration of ours draws** is Logitech's words in our look, `FOUR_SLOT_WORDS`: the title, the sentence
 * centred above the lower corners and the bottom bar's word as the delay fixing menu's screens draw theirs,
 * `screenParts`, an activity's screen over the activity state's colour and the Off screen over the idle state's, each
 * with that state's corner program on the program tag as every screen of ours binds it.
 *
 * **Not built where the configuration holds no device**: an empty configuration's wiring has nothing to show a
 * person, the Off screen speaks of devices that are on, and the screens are drawn in the device list's fonts, which an
 * empty configuration has no page of. A document of no device with the setting on builds the off form,
 * `fromrecipe.ts`.
 *
 * Arch 14 only: the Harmony 600, 650, 665 and 700, whose builds are one family. Read only towards hardware.
 *
 * @privateRemarks
 * R50.
 */
import { ACTION_LIST_TABLE_SLOT, type Container, type Instruction, parse } from '../../container/gspm.ts';
import {
  ACTION_LIST_INDEX_OPCODE,
  HANDLER_TAG_ENTER,
  handlerSets,
  modeRecords,
  modeTable,
  STATE_RECORD_HEADER,
  stateRecords,
  taggedList,
} from '../../container/sections.ts';
import { STATE_BAND, STATE_WRITE_BASE } from '../../container/actions.ts';
import { archSlot } from '../../container/slots.ts';
import { Writer } from '../../container/emit.ts';
import { BYTE_REGISTER_LOAD, CONDITION_OPCODE, CONDITION_TWO_ARMS, ENTER_MODE, MAP_VALUE_OPCODE, RUN_SCREEN_PROGRAM } from '../../inventory/instructions.ts';
import { compilerTagOrder } from '../../inventory/compilerorder.ts';
import {
  appendActionLists,
  appendNarrowStateVariable,
  ComposeError,
  HANDLER_TAG_RESUME,
  orderNameTree,
  restamped,
} from '../../shared/core.ts';
import { appendMode } from '../../shared/modes.ts';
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
import { EXIT_HELP_TAG, helpProgram, NO_TAG } from './help.ts';
import { type MenuFrame, screenParts } from './delayfixing.ts';

/** The key under the screen, which leaves either screen: Help's exit tag, `0x99`. */
const UNDER_SCREEN_TAG = EXIT_HELP_TAG;

/** The lower left key, "Turn off Assistant": the tag Help's No is bound by, `0x89`, scan 9. */
const TURN_OFF_TAG = NO_TAG;

/** The scan code a tag carries, the rest of it being the event. */
const SCAN_OF_TAG = 0x3f;

/** `1F FB00`: the byte register loaded with 0, which the `0x71` after it compares a variable against. */
const LOAD_ZERO: Instruction = { operand: BYTE_REGISTER_LOAD << 8, opcode: STATE_BAND };

/** The highest variable a state write's opcode can name, `0x80 + v` being one byte. */
const LAST_WRITABLE = 0x7f;

/** One activity's Assistant: its chain, its screen, and the lists that call the chain. */
export interface AssistantActivity {
  /** The activity's value, as the activity counter holds it while it runs. */
  readonly value: number;
  /** Its key map, base slot 9's entry. */
  readonly set: number;
  /** The deferred list tag 1 calls, whose second instruction calls `outer`. */
  readonly deferred: number;
  /** Tag 5's list, whose second to last instruction calls `outer`. */
  readonly resume: number;
  readonly outer: number;
  readonly branch: number;
  /** The Assistant's screen, entered while the variable is 0. */
  readonly screen: number;
  /** The activity's own screen, entered otherwise and by both ways out. */
  readonly working: number;
  /** The list the screen's lower left key runs. */
  readonly turnOff: number;
}

/** The Remote Assistant as a configuration holds it, `fourSlotRemoteAssistant`. */
export interface RemoteAssistant {
  /** The variable of one bit both chains test and both screens' lower left key sets. */
  readonly variable: number;
  /** The four lists of the gate, the wiring's `assistantGate` first. */
  readonly gate: readonly [number, number, number, number];
  /** The Off screen and the list its lower left key runs. */
  readonly off: { readonly mode: number; readonly turnOff: number };
  /** One per activity, in the order of the activity counter's values. */
  readonly activities: readonly AssistantActivity[];
}

/**
 * **The Remote Assistant a configuration holds**, or undefined where the setting is off, the wiring's
 * `remoteAssistant`. Refused, by a `ComposeError` naming the list or the mode, where the setting is on and a part
 * does not have the shape every compile of Logitech's with it on has, the module header: a reader that guessed past
 * one would describe a remote that does something else.
 */
export function fourSlotRemoteAssistant(c: Container): RemoteAssistant | undefined {

  const wiring = describeWiring(takeApart(c));
  if (!wiring.settings.remoteAssistant) return undefined;

  const lists = c.actionLists();
  const records = modeRecords(c);
  const sets = handlerSets(c);
  if (lists === undefined || records === undefined || sets === undefined) {
    throw new ComposeError('base slot 6, 9 or 10 does not read');
  }
  const gate = wiring.lists['assistantGate'];
  const tour = wiring.lists['tour'];
  const tourMark = wiring.variables['tourMark'];
  const location = wiring.variables['location'];
  if (gate === undefined || tour === undefined || tourMark === undefined || location === undefined) {
    throw new ComposeError('the wiring names no gate, tour, tour mark or location for the Assistant');
  }

  // `[1F FB00, call x]`, the form both of the gate's tests and every activity's outer list take: x.
  const afterLoad = (list: number, what: string): number => {
    const body = lists[list];
    const call = body?.[1];
    if (body?.length !== 2 || !same(body[0], LOAD_ZERO) || call?.opcode !== ACTION_LIST_INDEX_OPCODE) {
      throw new ComposeError(`${what}, list ${list}, is not the byte register loaded with 0 and a call`);
    }
    return call.operand;
  };
  // `[71 80|v, a, b]`: v, with the two arms.
  const twoArmed = (list: number, what: string): { variable: number; arms: [Instruction, Instruction] } => {
    const body = lists[list];
    const test = body?.[0];
    if (body?.length !== 3 || test?.opcode !== CONDITION_OPCODE || (test.operand & 0xff00) !== CONDITION_TWO_ARMS) {
      throw new ComposeError(`${what}, list ${list}, is not a test for equality with two arms`);
    }
    return { variable: test.operand & 0xff, arms: [body[1] as Instruction, body[2] as Instruction] };
  };

  // The gate: the variable, then the tour's mark, then the Off screen.
  const t1 = afterLoad(gate, 'the Assistant\'s gate');
  const first = twoArmed(t1, 'the gate\'s test of its variable');
  const variable = first.variable;
  // The way out of the Off screen is the gate's other arm, the location mapped through the record that enters the
  // activity menu. The wiring names that record where anything else of it maps the location, and on a compile with no
  // activity only the gate does, `harvest_650_two_devices`, so it is read here and checked against the wiring's.
  const [goOn, toLocation] = first.arms;
  const locationMap = wiring.maps['locationMap'] ?? toLocation.operand >> 8;
  if (goOn.opcode !== ACTION_LIST_INDEX_OPCODE
      || !same(toLocation, { operand: (locationMap << 8) | location, opcode: MAP_VALUE_OPCODE })) {
    throw new ComposeError(`the gate's test, list ${t1}, does not go on or map the location`);
  }
  const g2 = goOn.operand;
  const t2 = afterLoad(g2, 'the gate\'s second step');
  const second = twoArmed(t2, 'the gate\'s test of the tour\'s mark');
  const [runTour, enterOff] = second.arms;
  if (second.variable !== tourMark || !same(runTour, { operand: tour, opcode: ACTION_LIST_INDEX_OPCODE })
      || enterOff.opcode !== ENTER_MODE) {
    throw new ComposeError(`the gate's second test, list ${t2}, does not run the tour or enter a screen`);
  }
  const offMode = enterOff.operand;
  const offTurnOff = turnOffOf(c, offMode, variable, toLocation, 'the Off screen');

  // Every activity, by the start's own reading: the deferred list and tag 5 calling the same chain.
  const starts = arch14Starts(c);
  const activities = [...starts.sets.entries()].sort((a, b) => a[0] - b[0]).map(([value, set]): AssistantActivity => {
    const entries = taggedList(c, sets.addresses[set] as number)?.entries ?? [];
    const enter = lists[entries.find((one) => one.tag === HANDLER_TAG_ENTER)?.operand ?? -1];
    const deferred = enter?.at(-2)?.operand as number;
    const call = lists[deferred]?.[1];
    if (call?.opcode !== ACTION_LIST_INDEX_OPCODE) {
      throw new ComposeError(`activity ${value}'s deferred list, list ${deferred}, does not call the Assistant's chain`);
    }
    const outer = call.operand;
    const branch = afterLoad(outer, `activity ${value}'s chain`);
    const test = twoArmed(branch, `activity ${value}'s branch`);
    const [toScreen, toWorking] = test.arms;
    if (test.variable !== variable || toScreen.opcode !== ENTER_MODE || toWorking.opcode !== ENTER_MODE) {
      throw new ComposeError(`activity ${value}'s branch, list ${branch}, does not enter a screen on the Assistant's variable`);
    }
    const resumeEntry = entries.find((one) => one.tag === HANDLER_TAG_RESUME);
    const resume = resumeEntry?.opcode === ACTION_LIST_INDEX_OPCODE ? resumeEntry.operand : -1;
    if (!same(lists[resume]?.at(-2), call)) {
      throw new ComposeError(`activity ${value}'s picking again, list ${resume}, does not call the Assistant's chain`);
    }
    const working = toWorking.operand;
    const turnOff = turnOffOf(c, toScreen.operand, variable, { operand: working, opcode: ENTER_MODE }, `activity ${value}'s screen`);
    return { value, set, deferred, resume, outer, branch, screen: toScreen.operand, working, turnOff };
  });

  return {
    variable,
    gate: [gate, t1, g2, t2],
    off: { mode: offMode, turnOff: offTurnOff },
    activities,
  };

}

/** Whether two instructions are the same, either possibly absent. */
function same(a: Instruction | undefined, b: Instruction | undefined): boolean {
  return a !== undefined && b !== undefined && a.operand === b.operand && a.opcode === b.opcode;
}

/**
 * The list an Assistant screen's lower left key runs, `[v := 1, way out]`, after checking the screen: its own list
 * binds the key under the screen to `wayOut`, and its one page binds the lower left key to that list.
 */
function turnOffOf(c: Container, mode: number, variable: number, wayOut: Instruction, what: string): number {

  const record = modeRecords(c)?.[mode];
  const under = record?.entries.find((one) => one.tag === UNDER_SCREEN_TAG);
  if (record === undefined || !same(under, wayOut) || record.pages.length !== 1) {
    throw new ComposeError(`${what}, mode ${mode}, is not one page whose key under the screen leaves it`);
  }
  const page = taggedList(c, (record.pages[0] as { list: number }).list);
  const key = page?.entries.find((one) => one.tag === TURN_OFF_TAG);
  const body = key?.opcode === ACTION_LIST_INDEX_OPCODE ? c.actionLists()?.[key.operand] : undefined;
  if (key === undefined || body?.length !== 2 || !same(body[0], { operand: 1, opcode: STATE_WRITE_BASE + variable })
      || !same(body[1], wayOut)) {
    throw new ComposeError(`${what}'s lower left key, mode ${mode}, does not set the Assistant's variable and leave`);
  }

  return key.operand;

}

/**
 * **The Remote Assistant built into a configuration of ours**, switched on: the variable, the gate, a screen and a
 * chain per activity and the Off screen, as the module header gives them, then the wiring built again with
 * `remoteAssistant`, so its quiet list, idle resume and idle entry call the gate. Refused on a configuration that holds
 * it already, and on one with no device, the module header.
 *
 * The off form's two entering instructions per activity become calls into its chain in place, one instruction for
 * another of the same length, so no list moves; every text is drawn again by the rule the whole file keeps last, as
 * the other builders that add screens late do.
 */
export function withFourSlotRemoteAssistant(c: Container): { container: Container; built: RemoteAssistant } {

  const before = describeWiring(takeApart(c));
  if (before.settings.remoteAssistant) throw new ComposeError('the configuration holds the Remote Assistant already');

  // The variable, before anything is numbered, since a narrow one goes in at `narrow` and renumbers what is above it.
  // On the Harmony 700 the wiring already holds it, as the variable leaving USB tests.
  let current = c;
  let held = before.variables['assistantSeen'];
  if (held === undefined) {
    const record = new Writer(STATE_RECORD_HEADER).u16(0).u16(1).u16(0).u8(0).bytes;
    // Unnamed, as Logitech's compiler leaves it. The insertion renumbers every variable from `narrow` up, which moves
    // their names out of the compiler's order, so the tree is put back in it, as naming one would have.
    const appended = appendNarrowStateVariable(current, record, undefined);
    current = parse(orderNameTree(parse(appended.bytes)));
    held = appended.variable;
  }
  const variable = held;
  if (variable > LAST_WRITABLE) throw new ComposeError(`the Assistant's variable would be ${variable}, which no state write names`);
  const seeded = (stateRecords(current) ?? [])[variable];
  if (seeded?.first !== 0) throw new ComposeError(`the Assistant's variable ${variable} does not start at 0`);

  // What the lists name, read after the variable went in.
  const wiring = describeWiring(takeApart(current));
  const tour = wiring.lists['tour'];
  const tourMark = wiring.variables['tourMark'];
  const location = wiring.variables['location'];
  const locationMap = wiring.maps['locationMap'];
  if (tour === undefined || tourMark === undefined || location === undefined || locationMap === undefined) {
    throw new ComposeError('the wiring names no tour, tour mark, location or location record for the Assistant');
  }
  const starts = arch14Starts(current);
  const sets = handlerSets(current);
  const lists = current.actionLists();
  if (sets === undefined || lists === undefined) throw new ComposeError('base slot 9 or 10 does not read');
  const activities = [...starts.sets.entries()].sort((a, b) => a[0] - b[0]).map(([value, set]) => {
    const working = starts.endsOn.get(value);
    const entries = taggedList(current, sets.addresses[set] as number)?.entries ?? [];
    const enter = lists[entries.find((one) => one.tag === HANDLER_TAG_ENTER)?.operand ?? -1];
    const resume = entries.find((one) => one.tag === HANDLER_TAG_RESUME);
    if (working === undefined || enter === undefined || resume?.opcode !== ACTION_LIST_INDEX_OPCODE) {
      throw new ComposeError(`activity ${value} has no working screen, start or picking again to call the Assistant from`);
    }
    return { value, set, working, deferred: enter.at(-2)?.operand as number, resume: resume.operand };
  });

  // The modes, numbered before anything moves: a screen per activity, then the Off screen.
  const table = modeTable(current);
  if (table === undefined) throw new ComposeError('base slot 6 states no table');
  const screenOf = (k: number): number => table.addresses.length + k;
  const offMode = screenOf(activities.length);

  // The lists, each body `[operand, opcode]` pairs, numbered from the table's last.
  const firstList = lists.length;
  const bodies: (readonly [number, number])[][] = [];
  const add = (body: (readonly [number, number])[]): number => firstList + bodies.push(body) - 1;
  const plain = (one: Instruction): readonly [number, number] => [one.operand, one.opcode];
  const call = (list: number): readonly [number, number] => [list, ACTION_LIST_INDEX_OPCODE];
  const enter = (mode: number): readonly [number, number] => [mode, ENTER_MODE];
  const test = (on: number): readonly [number, number] => [CONDITION_TWO_ARMS | on, CONDITION_OPCODE];
  const turnedOff: readonly [number, number] = [1, STATE_WRITE_BASE + variable];
  const toLocation: Instruction = { operand: (locationMap << 8) | location, opcode: MAP_VALUE_OPCODE };

  const chains = activities.map((activity, k) => {
    const turnOff = add([turnedOff, enter(activity.working)]);
    const branch = add([test(variable), enter(screenOf(k)), enter(activity.working)]);
    const outer = add([plain(LOAD_ZERO), call(branch)]);
    return { ...activity, turnOff, branch, outer, screen: screenOf(k) };
  });
  const offTurnOff = add([turnedOff, plain(toLocation)]);
  const t2 = add([test(tourMark), call(tour), enter(offMode)]);
  const g2 = add([plain(LOAD_ZERO), call(t2)]);
  const t1 = add([test(variable), call(g2), plain(toLocation)]);
  const gate = add([plain(LOAD_ZERO), call(t1)]);
  const appended = appendActionLists(current, bodies);
  if (appended.first !== firstList) throw new ComposeError(`the Assistant's lists went in at ${appended.first} and not after the table's last`);
  current = parse(appended.bytes);

  // The screens: an activity's over the activity state's look, the Off screen over the idle state's, each binding its
  // state's corner program on the program tag as every screen of ours does.
  const frameOf = (colour: number): MenuFrame => {
    current = withStateLook(current, colour);
    const look = stateLookOf(current, colour);
    if (look === undefined) throw new ComposeError(`the look in colour ${colour.toString(16)} was not added`);
    return { colour, corner: look.corner };
  };
  const colours = ourStateColours(current);
  const ownOf = (wayOut: Instruction, frame: MenuFrame): KeyMapEntry[] => {
    const own: KeyMapEntry[] = [
      { tag: UNDER_SCREEN_TAG, ...wayOut },
      { tag: DEVICE_MODE_PROGRAM_TAG, operand: frame.corner, opcode: RUN_SCREEN_PROGRAM },
    ];
    return compilerTagOrder(own.map((one) => one.tag)).map((tag) => own.find((one) => one.tag === tag) as KeyMapEntry);
  };
  const screen = (mode: number, wayOut: Instruction, turnOff: number, frame: MenuFrame, lines: string): void => {
    current = appendMode(
      current,
      mode,
      ownOf(wayOut, frame),
      [menuPageListBytes([{ scan: TURN_OFF_TAG & SCAN_OF_TAG, list: turnOff }])],
      (now) => [helpProgram(now, screenParts(now, frame, {
        title: FOUR_SLOT_WORDS.assistantTitle,
        lines,
        leftLines: FOUR_SLOT_WORDS.assistantTurnOff,
        bottom: FOUR_SLOT_WORDS.assistantExit,
      }))],
    );
  };
  if (chains.length > 0) {
    const frame = frameOf(colours.activity ?? FOUR_SLOT_CHOICES.stateColours.activity);
    for (const chain of chains) {
      screen(chain.screen, { operand: chain.working, opcode: ENTER_MODE }, chain.turnOff, frame, FOUR_SLOT_WORDS.assistantActivity);
    }
  }
  screen(offMode, toLocation, offTurnOff, frameOf(colours.idle ?? FOUR_SLOT_CHOICES.stateColours.idle), FOUR_SLOT_WORDS.assistantOff);

  // Each activity's two entering instructions become calls into its chain, in place: the deferred list's second and
  // tag 5's second to last, which are `7E working` in the off form.
  const bytes = current.blob.slice();
  const addresses = current.pointerArray(archSlot(14, ACTION_LIST_TABLE_SLOT)) ?? [];
  const nowLists = current.actionLists() ?? [];
  const rewritten = new Set<number>();
  const callOuter = (list: number, at: number, chain: (typeof chains)[number]): void => {
    const body = nowLists[list] ?? [];
    const k = at < 0 ? body.length + at : at;
    const site = current.actionListSites(addresses[list] as number)?.[k];
    if (site === undefined || !same(body[k], { operand: chain.working, opcode: ENTER_MODE })) {
      throw new ComposeError(`activity ${chain.value}'s list ${list} does not enter its working screen where the off form does`);
    }
    if (rewritten.has(list)) throw new ComposeError(`list ${list} is two activities' start, and each calls its own chain`);
    rewritten.add(list);
    bytes.set(new Writer(2).u16(chain.outer).bytes, site.operandAt);
    bytes[site.opcodeAt] = ACTION_LIST_INDEX_OPCODE;
  };
  for (const chain of chains) {
    callOuter(chain.deferred, 1, chain);
    callOuter(chain.resume, -2, chain);
  }
  current = parse(restamped(bytes));

  // The wiring built again with the Assistant on, its three callers calling the gate.
  const laid = takeApart(current);
  const now = describeWiring(laid);
  const wired = buildWiring({
    ...now,
    settings: {
      ...now.settings,
      remoteAssistant: true,
    },
    lists: {
      ...now.lists,
      assistantGate: gate,
    },
  });
  current = parse(layOutContainer(withWiring(laid, wired)).bytes);

  // Every text drawn again by the rule the whole file keeps.
  const texts = takeApart(current);
  const described = describeScreenTexts(current, texts);
  const container = parse(layOutContainer(withScreenTexts(texts, buildScreenTexts(described.spec, current), described.place)).bytes);

  return {
    container,
    built: {
      variable,
      gate: [gate, t1, g2, t2],
      off: { mode: offMode, turnOff: offTurnOff },
      activities: chains.map((chain) => ({
        value: chain.value,
        set: chain.set,
        deferred: chain.deferred,
        resume: chain.resume,
        outer: chain.outer,
        branch: chain.branch,
        screen: chain.screen,
        working: chain.working,
        turnOff: chain.turnOff,
      })),
    },
  };

}
