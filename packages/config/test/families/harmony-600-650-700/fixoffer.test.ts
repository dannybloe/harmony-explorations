/**
 * The counters a Yes in Help counts on and the "Fix it now" offer All Off makes from them, on the Harmony 600, 650, 665
 * and 700: read off Logitech's compiles and built into a configuration of ours, `fourSlotHelpCounts`, `fourSlotFixOffer`,
 * `withFourSlotHelpCounters` and `withFourSlotFixOffer`.
 *
 * **What the reading rests on.** Over the 22 compiles of `ARCH14_22_FAMILY` and Logitech's one compile of two devices
 * and no activity, every question of every help, an activity's and Off's, 464 of them, has a Yes that counts: the first
 * screen's lowers a counter where it is above 0, the two screens asked after a resend raise it below a top and at the
 * top write a number into the first free variable of a pair and the counter to 0. Two readers meet here that share
 * nothing: the counts are read from the questions' Yes, and the offers from All Off's list, through a record per pair
 * keyed by that number to a screen per device. Each counter's device, read off its name, is the device of the offer the
 * record gives its number, read off the name of the variable that offer's entering raises, and the kind is the same,
 * the device's power counted on `InterDeviceDelayFlagCounter` with a top of 3 and offered in the power pair, its input
 * on `PowerOnDelayFlagCounter` with a top of 5 and offered in the input pair: 464 of 464.
 *
 * **What "Fix it now" writes on Logitech's compiles** is read by a third walk, from each of the 290 offers' "Fix it
 * now" through every screen and list it reaches, short of the two screens leaving it: each reaches exactly one map
 * through a delay's save record, `fourSlotDelaySaves`, the record of the device's own inter device delay for a power
 * and its power on delay for an input, and no `0x6C` of its own. So the guided fixing ends where the delay fixing
 * menu's delay screen of that device and delay ends, which is why a configuration of ours opens that screen instead.
 *
 * **The build is read back by the same readers**: the Harmony 650's test setup built from its document, each question
 * counting on its device's counter of its kind, every counter offered, and every offer's "Fix it now" moving its pair
 * up and opening the menu's delay screen of the delay that device's offer fixes, `fourSlotDelayMenu`. **The control**
 * is the same document built with the offer left out, `fixOffer` false: no Yes counts, scan 6 switches off at once,
 * and the wiring is Off's Help and the menu bound alone, as before the offer.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { ARCH14_22_FAMILY, require_, sampled, skipUnless, slow } from '@freeharmony-sdk/lab';
import { buildFromRecipe, type Container, parse } from '../../../src/index.ts';
import { stateVariables } from '../../../src/inventory/statevariables.ts';
import { modeRecords, modeTable, stateTable, taggedList, type TaggedEntry } from '../../../src/container/sections.ts';
import { valueMaps } from '../../../src/container/valuemap.ts';
import { overflowingLists, queueRun } from '../../../src/container/queue.ts';
import { characterMap, screenStrings } from '../../../src/screens/text.ts';
import { takeApart } from '../../../src/assembly/frame.ts';
import { checkWiring, describeWiring } from '../../../src/families/harmony-600-650-700/wiring.ts';
import { fourSlotActivityHelp, fourSlotOffHelp } from '../../../src/families/harmony-600-650-700/help.ts';
import { fourSlotDelayMenu, fourSlotDelaySaves } from '../../../src/families/harmony-600-650-700/delayfixing.ts';
import {
  COUNTER_TOP,
  type FixKind,
  type FixOfferRead,
  fourSlotFixOffer,
  fourSlotHelpCounts,
  SHOWN_TOP,
} from '../../../src/families/harmony-600-650-700/fixoffer.ts';
import { bitmapAt, pictureReference, screenProgram } from '../../../src/screens/screen.ts';
import { ourStateColours, stateLookOf } from '../../../src/families/harmony-600-650-700/statelook.ts';
import { FOUR_SLOT_CHOICES } from '../../../src/families/harmony-600-650-700/choices.ts';
import '../../../src/support/resources.node.ts';

/** Logitech's compiles the readers walk: the family's pair on a step, all 22 in the slow tier, and the one of no activity. */
const WALKED = [...sampled(ARCH14_22_FAMILY), 'harvest_650_two_devices'];
const WHOLE = WALKED.length === ARCH14_22_FAMILY.full.length + 1;

const containerOf = (name: string): Container => parse(require_(name));

/** The counter's name per kind, and the offer's count of showings', each followed by the device's identifier. */
const COUNTER_NAME: Readonly<Record<FixKind, string>> = { power: 'InterDeviceDelayFlagCounter', input: 'PowerOnDelayFlagCounter' };
const SHOWN_NAME: Readonly<Record<FixKind, string>> = { power: 'InterDeviceDelayFixingTriggered', input: 'PowerOnDelayFixingTriggered' };

/** Every question of every help that asks Yes or No, by its first screen, once. */
function questionsOf(c: Container): Set<number> {
  const helps = [...fourSlotActivityHelp(c), fourSlotOffHelp(c)].filter((one) => one !== undefined);
  return new Set(helps.flatMap((help) => help.questions.filter((one) => one.kind === 'yes or no').map((one) => one.modes[0] as number)));
}

/**
 * Each counter joined to the offer its top queues the device for: the counter's device and kind by its name, the
 * offer's by the name of the variable its entering raises. Returns how many joined, and refuses any that does not.
 */
function joinedToOffers(c: Container, offer: FixOfferRead, name: string): number {

  const named = new Map(stateVariables(c).map((one) => [one.index, one]));
  let joined = 0;
  for (const count of fourSlotHelpCounts(c)) {
    const counter = named.get(count.counter);
    assert.ok(counter !== undefined, `${name}: question ${count.mode} counts on variable ${count.counter}, which has no name`);
    const kind = (Object.keys(COUNTER_NAME) as FixKind[]).find((one) => counter.label === `${COUNTER_NAME[one]}_${counter.deviceId}`);
    assert.ok(kind !== undefined, `${name}: question ${count.mode} counts on ${counter?.name}`);
    assert.equal(count.top, COUNTER_TOP[kind], `${name}: ${counter?.name}`);
    assert.equal(counter?.record?.second, COUNTER_TOP[kind], `${name}: ${counter?.name}'s highest value`);
    assert.deepEqual(offer.pairs[kind]?.[0], count.pair[0], `${name}: ${counter?.name} queues into its kind's pair`);
    const offered = offer.offers.find((one) => one.kind === kind && one.number === count.number);
    const shown = offered === undefined ? undefined : named.get(offered.shown);
    assert.equal(shown?.label, `${SHOWN_NAME[kind]}_${counter?.deviceId}`, `${name}: ${counter?.name}'s offer`);
    assert.equal(shown?.record?.second, SHOWN_TOP, `${name}: ${shown?.name}'s highest value`);
    joined += 1;
  }

  return joined;

}

/** The save records a walk from an offer's "Fix it now" maps through, short of the screens leaving it, and its own saves. */
function savedFrom(c: Container, offer: FixOfferRead, fix: { opcode: number; operand: number }): { saved: string[]; direct: number } {

  const lists = c.actionLists() ?? [];
  const records = modeRecords(c) ?? [];
  const saves = fourSlotDelaySaves(c);
  const leaving = new Set([offer.turnOff, offer.prompts]);
  const seenModes = new Set<number>();
  const seenLists = new Set<number>();
  const modes: number[] = [];
  const saved = new Set<string>();
  let direct = 0;
  const visit = (one: { opcode: number; operand: number }): void => {
    if (one.opcode === 0x7e && !leaving.has(one.operand) && !seenModes.has(one.operand)) {
      seenModes.add(one.operand);
      modes.push(one.operand);
    }
    if (one.opcode === 0x7f && !seenLists.has(one.operand)) {
      seenLists.add(one.operand);
      for (const each of lists[one.operand] ?? []) visit(each);
    }
    if (one.opcode === 0x72) {
      const save = saves.find((each) => each.record === one.operand >> 8);
      if (save !== undefined) saved.add(`${save.kind} ${save.identifier}`);
    }
    if (one.opcode === 0x6c) direct += 1;
  };
  visit(fix);
  for (let mode = modes.shift(); mode !== undefined; mode = modes.shift()) {
    const record = records[mode];
    const entries: TaggedEntry[] = record === undefined ? [] : [
      ...record.entries,
      ...record.pages.flatMap((page) => taggedList(c, page.list)?.entries ?? []),
    ];
    entries.forEach(visit);
  }

  return { saved: [...saved], direct };

}

test('on every compile of Logitech\'s each Yes of Help counts on its device\'s counter, and the counter\'s top queues that device\'s offer',
  skipUnless(...WALKED), () => {

    let questions = 0;
    let joined = 0;
    let offers = 0;
    for (const name of WALKED) {
      const c = containerOf(name);
      const offer = fourSlotFixOffer(c);
      assert.ok(offer !== undefined, name);
      assert.equal(offer.flag, describeWiring(takeApart(c)).variables['flag'], name);
      // Every Yes or No question counts.
      const asked = questionsOf(c);
      assert.deepEqual(new Set(fourSlotHelpCounts(c).map((one) => one.mode)), asked, name);
      // Every device the menu offers is offered both kinds.
      assert.equal(offer.offers.length, 2 * (fourSlotDelayMenu(c)?.devices.length ?? 0), name);
      questions += asked.size;
      joined += joinedToOffers(c, offer, name);
      offers += offer.offers.length;
    }
    if (WHOLE) assert.deepEqual({ questions, joined, offers }, { questions: 464, joined: 464, offers: 290 });

  });

test('on every compile of Logitech\'s "Fix it now" ends saving the delay its offer names, through that delay\'s save record and no other',
  skipUnless(...WALKED), () => {

    let walked = 0;
    for (const name of WALKED) {
      const c = containerOf(name);
      const offer = fourSlotFixOffer(c)!;
      const named = new Map(stateVariables(c).map((one) => [one.index, one]));
      for (const one of offer.offers) {
        const identifier = named.get(one.shown)?.deviceId;
        const { saved, direct } = savedFrom(c, offer, one.fix);
        assert.deepEqual(saved, [`${one.kind === 'power' ? 'inter device' : 'power on'} ${identifier}`], `${name}: ${one.kind} offer ${one.number}`);
        assert.equal(direct, 0, `${name}: ${one.kind} offer ${one.number}`);
        walked += 1;
      }
    }
    if (WHOLE) assert.equal(walked, 290);

  });

const H650_TEST = JSON.parse(readFileSync(fileURLToPath(new URL('../../references/h650-test.json', import.meta.url)), 'utf8'));
const BUILT = new Map<boolean, Container>();

/** The Harmony 650's test setup built with the help and the delay fixing, and with the offer or without, once each per run. */
function builtTestSetup(fixOffer: boolean): Container {

  const held = BUILT.get(fixOffer);
  if (held !== undefined) return held;
  const built = buildFromRecipe(H650_TEST, {
    builtAt: '2026-11-01T12:00:00',
    fixOffer,
  });
  assert.equal(built.kind, 'configuration');
  const c = parse((built as { bytes: Uint8Array }).bytes);
  BUILT.set(fixOffer, c);

  return c;

}

test('a configuration of ours counts every Yes on its device\'s counter and offers every counter, as Logitech\'s do',
  slow(), () => {

    const c = builtTestSetup(true);
    const offer = fourSlotFixOffer(c);
    assert.ok(offer !== undefined);
    const asked = questionsOf(c);
    assert.deepEqual(new Set(fourSlotHelpCounts(c).map((one) => one.mode)), asked);
    assert.equal(joinedToOffers(c, offer, 'h650-test'), asked.size);
    // One offer per counter: the seven devices' powers and the five inputs the activities set.
    const counters = new Set(fourSlotHelpCounts(c).map((one) => one.counter));
    assert.equal(offer.offers.length, counters.size);
    assert.deepEqual(offer.offers.map((one) => `${one.kind} ${one.number}`), [
      'input 1', 'input 2', 'input 3', 'input 6', 'input 7',
      'power 1', 'power 2', 'power 3', 'power 4', 'power 5', 'power 6', 'power 7',
    ]);
    // The wiring binds it with Help whole, and its own check holds it.
    assert.equal(describeWiring(takeApart(c)).settings.help, true);
    checkWiring(c);

  });

test('a configuration of ours opens from "Fix it now" the menu\'s delay screen of the delay the offer names, the pair moved up first',
  slow(), () => {

    const c = builtTestSetup(true);
    const offer = fourSlotFixOffer(c)!;
    const menu = fourSlotDelayMenu(c)!;
    const saves = fourSlotDelaySaves(c);
    const lists = c.actionLists()!;
    const named = new Map(stateVariables(c).map((one) => [one.index, one]));
    for (const one of offer.offers) {
      // "Fix it now" calls the pair's move up, then a list copying the delay into the working value and entering the screen.
      assert.equal(one.fix.opcode, 0x7f);
      const [shift, into, ...rest] = lists[one.fix.operand]!;
      assert.deepEqual(rest, []);
      const pair = offer.pairs[one.kind]!;
      const moveUp = lists[lists[shift!.operand]![1]!.operand]!;
      assert.deepEqual(moveUp.map((each) => `${each.opcode.toString(16)} ${each.operand.toString(16)}`).slice(0, 1), [`71 ${(0x8100 | pair[1]!).toString(16)}`]);
      const entered = lists[into!.operand]!.find((each) => each.opcode === 0x7e)?.operand;
      const identifier = named.get(one.shown)?.deviceId;
      const device = menu.devices.find((each) => saves.find((save) => save.record === each.powerOn.record)?.identifier === identifier);
      const screen = one.kind === 'power' ? device?.interDevice : device?.powerOn;
      assert.equal(entered, screen?.mode, `${one.kind} offer ${one.number}`);
      // That screen's Done saves through the record of the delay the offer names, as Logitech's guided fixing ends.
      const save = saves.find((each) => each.record === screen?.record);
      assert.deepEqual(save && `${save.kind} ${save.identifier}`, `${one.kind === 'power' ? 'inter device' : 'power on'} ${identifier}`);
    }

    // The words each screen draws, the first device's two offers and the three screens they share.
    const strings = screenStrings(c, characterMap(c));
    const records = modeRecords(c)!;
    const wordsOf = (mode: number): string[] => strings
      .filter((one) => records[mode]?.pages.some((page) => page.program === one.program))
      .map((one) => one.text);
    const firstOf = (kind: FixKind): number => offer.offers.find((one) => one.kind === kind && one.number === 1)!.mode;
    assert.deepEqual(wordsOf(firstOf('power')), ['Delay Fixing', 'The LG TV did not', 'always come on in an', 'activity.', 'Fix it now', 'Exit']);
    assert.deepEqual(wordsOf(firstOf('input')), ['Delay Fixing', 'The LG TV did not', 'always switch inputs', 'in an activity.', 'Fix it now', 'Exit']);
    assert.deepEqual(wordsOf(offer.turnOff), ['Delay Fixing', 'Switch the system', 'off now?', 'No', 'Yes']);
    assert.deepEqual(wordsOf(offer.prompts), ['Delay Fixing', 'Stop offering to fix', 'delays at All Off?', 'Back', 'Stop', 'Exit']);
    assert.deepEqual(wordsOf(offer.prompts + 1), ['Delay Fixing', 'All Off will not offer', 'to fix delays again.', 'OK']);

  });

test('the control: with the offer left out no Yes counts, All Off switches off at once, and Off\'s Help and the menu are bound alone',
  slow(), () => {

    const c = builtTestSetup(false);
    assert.deepEqual(fourSlotHelpCounts(c), []);
    assert.equal(fourSlotFixOffer(c), undefined);
    const settings = describeWiring(takeApart(c)).settings;
    assert.deepEqual({ help: settings.help, offHelp: settings.offHelp, delayFixing: settings.delayFixing }, { help: false, offHelp: true, delayFixing: true });

  });

test('what the offer costs the Harmony 650\'s test setup: lists, records, variables and screens, every list far from the queue\'s top',
  slow(), () => {

    const without = builtTestSetup(false);
    const c = builtTestSetup(true);
    const offer = fourSlotFixOffer(c)!;
    const counters = new Set(fourSlotHelpCounts(c).map((one) => one.counter)).size;
    const questions = questionsOf(c).size;

    // Per counter twelve lists of counting, lowering, raising and the top's three tests and two writes, and its offer's
    // four: the list its case calls, "Fix it now", Exit and Exit's test; per kind the pair's move up, three lists; five
    // shared by the screens, and eight of All Off's list and steps for the two kinds; per question two Yes lists. Two records, one a kind. The prompts' bit, two pairs, and per counter the
    // counter and its count of showings. A screen per counter and three shared.
    assert.deepEqual(
      {
        lists: (c.actionLists()?.length ?? 0) - (without.actionLists()?.length ?? 0),
        records: (valueMaps(c)?.length ?? 0) - (valueMaps(without)?.length ?? 0),
        named: stateVariables(c).length - stateVariables(without).length,
        variables: (stateTable(c)?.count ?? 0) - (stateTable(without)?.count ?? 0),
        modes: (modeTable(c)?.addresses.length ?? 0) - (modeTable(without)?.addresses.length ?? 0),
      },
      {
        lists: 12 * counters + 4 * counters + 3 * 2 + 5 + 8 + 2 * questions,
        records: 2,
        named: 2 * counters,
        variables: 1 + 4 + 2 * counters,
        modes: counters + 3,
      },
    );
    // Every variable is one byte, as Logitech's are, and the table stays within what a write names.
    const table = stateTable(c)!;
    assert.equal(table.wide, stateTable(without)!.wide);
    assert.equal(table.count <= 128, true);
    assert.equal(table.narrow + 2 * table.wide, 135);

    // All Off's list peaks at 5 of the queue's 40, and a counting Yes at 4.
    assert.equal(queueRun(c, describeWiring(takeApart(c)).lists['allOff']!)?.peak, 5);
    const records = modeRecords(c)!;
    const yesLists = [...questionsOf(c)].flatMap((mode) => [mode, mode + 1].map((each) => (taggedList(c, records[each]!.pages[0]!.list)?.entries ?? [])
      .find((entry) => entry.tag === 0xa2)!.operand));
    assert.equal(Math.max(...yesLists.map((list) => queueRun(c, list)?.peak ?? 0)), 4);
    assert.ok(offer.offers.every((one) => (queueRun(c, one.fix.operand)?.peak ?? 0) <= 10));
    assert.deepEqual(overflowingLists(c), []);

  });

/**
 * The screens drawn over the idle state's look, Off's Help after its attempt, the delay fixing menu and the offer, each
 * open with that look's background where the configuration holds it now. A page's background is a picture address,
 * and every screen appended puts its page lists in below the pictures: an address read before the screens went in named
 * bytes that held no picture by the end, the remote drew no background, and the screen before showed through, Off's
 * Help and the menu alike on a Harmony 650. So every picture any page of the build names is a picture, and each of
 * these screens draws the idle background first.
 */
test('Off\'s Help, the delay fixing menu and the offer each open with the idle background as the configuration holds it, and every picture a page names is one',
  slow(), () => {

    const c = builtTestSetup(true);
    const records = modeRecords(c)!;
    const colour = ourStateColours(c).idle ?? FOUR_SLOT_CHOICES.stateColours.idle;
    const background = stateLookOf(c, colour)?.background;
    assert.ok(background !== undefined && bitmapAt(c, background) !== undefined);

    // Every picture named by every page of the build.
    let named = 0;
    const stale: number[] = [];
    records.forEach((record, mode) => {
      for (const page of record?.pages ?? []) {
        for (const one of screenProgram(c, page.program) ?? []) {
          const address = pictureReference(one);
          if (address === undefined) continue;
          named += 1;
          if (bitmapAt(c, address) === undefined) stale.push(mode);
        }
      }
    });
    assert.equal(named, 751);
    assert.deepEqual(stale, []);

    // The screens over the idle look: Off's Help's but its attempt, which draws the start up picture, the menu's and the offer's.
    const off = fourSlotOffHelp(c)!;
    const menu = fourSlotDelayMenu(c)!;
    const offer = fourSlotFixOffer(c)!;
    const idleScreens = [
      off.attempt!.fixed,
      ...off.questions.flatMap((one) => one.modes),
      menu.confirm,
      menu.picker,
      ...menu.devices.flatMap((one) => [one.screen, one.choice, one.powerOn.mode, one.interDevice.mode, one.defaulted]),
      ...offer.offers.map((one) => one.mode),
      offer.turnOff,
      offer.prompts,
      offer.prompts + 1,
    ];
    assert.equal(idleScreens.length, 1 + 4 * 7 + 2 + 5 * 7 + 12 + 3);
    for (const mode of idleScreens) {
      const first = screenProgram(c, records[mode]!.pages[0]!.program)?.find((one) => pictureReference(one) !== undefined);
      assert.equal(first && pictureReference(first), background, `mode ${mode}`);
    }

  });

