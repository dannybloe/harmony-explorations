/**
 * The Remote Assistant on the Harmony 600, 650, 665 and 700: read off Logitech's compiles and built into a
 * configuration of ours, `fourSlotRemoteAssistant` and `withFourSlotRemoteAssistant`.
 *
 * **What the reading rests on.** The reader walks the Assistant from two ends that share no list: from the wiring's gate,
 * which the quiet list, the idle resume and the idle entry's second step call, down to the Off screen; and from every
 * activity's start, its deferred list and its picking again, tag 5, down to the activity's Assistant screen. The two
 * meet on one variable, which the gate tests first and every activity's branch tests, and which both screens' lower
 * left key sets to 1. Over the 22 compiles of `ARCH14_22_FAMILY`, the Harmony 665's own and Logitech's compile of two
 * devices and no activity, and the Harmony 650 another owner compiled in French: on 21 of 25 the setting is on and the
 * walk closes on every activity, 69 of them, each tag 5 calling the same chain its deferred list calls; on the other
 * four, `h600_config`, `h650_assistant_off_config`, `h650_tilt_off_config` and `h650_issue8_config`, the wiring says
 * off and every deferred list and tag 5 enter the working screen themselves, the off form. The variable starts at 0,
 * goes no higher than 1, carries no transition and has no name, on 21 of 21; on the Harmony 700 it is the variable the
 * wiring's leaving of USB tests, on 7 of 7. On the English compiles both screens draw the words a configuration of ours
 * draws, `FOUR_SLOT_ENGLISH`, which ties our words to theirs; the Harmony 665's compile is in Dutch.
 *
 * **What the setting costs**, section 345's pair, `h650_favourites_base` on and `h650_assistant_off_config` off, one
 * account's setup compiled twice: 26 lists, 6 modes and 1 variable. That section counted the named variables, 79 and
 * 79, and wrote that the count does not move; the Assistant's variable is unnamed, and the totals are 113 and 112. Of
 * the 26 lists, 6 are copies of a screen's turning off list that nothing names, which a configuration of ours leaves
 * out, so the same setup of ours costs 20.
 *
 * **The build is read back by the same reader**: the test setups of the Harmony 600, 650, 665 and 700 built from their
 * documents with `RemoteAssistant` on, each activity's start and picking again calling its chain, the gate wired, and
 * every screen drawing our words. **The controls**: the Harmony 650's document with it off reads as off, and the four
 * documents with it off are what the references hold byte for byte, `test/recipe/references.test.ts`; and a build with it on whose one tag 5 is put back to
 * the off form is refused by the reader, so the reader's check of tag 5 can fail.
 *
 * Sources checked first: MyHarmony's source in the lab, which offers these models three remote settings, the screen
 * light, the tilt sensor and the Remote Assistant, and none for the "Starting Activity" screen; `reference/`'s compiler
 * page; `docs/findings.md` sections 333, 345 and 357.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { ARCH14_22_FAMILY, imagePath, require_, sampled, skipUnless, slow } from '@freeharmony-sdk/lab';
import { buildFromRecipe, type Container, parse } from '../../../src/index.ts';
import { stateVariables } from '../../../src/inventory/statevariables.ts';
import { handlerSets, modeRecords, stateRecords, stateTable, taggedList } from '../../../src/container/sections.ts';
import { ACTION_LIST_TABLE_SLOT } from '../../../src/container/gspm.ts';
import { STATE_WRITE_BASE } from '../../../src/container/actions.ts';
import { ENTER_MODE } from '../../../src/inventory/instructions.ts';
import { archSlot } from '../../../src/container/slots.ts';
import { characterMap, screenStrings } from '../../../src/screens/text.ts';
import { takeApart } from '../../../src/assembly/frame.ts';
import { HANDLER_TAG_RESUME, restamped } from '../../../src/shared/core.ts';
import { checkWiring, describeWiring } from '../../../src/families/harmony-600-650-700/wiring.ts';
import { arch14Starts } from '../../../src/families/harmony-600-650-700/start.ts';
import { fourSlotRemoteAssistant, type RemoteAssistant } from '../../../src/families/harmony-600-650-700/assistant.ts';
import { FOUR_SLOT_ENGLISH } from '../../../src/families/harmony-600-650-700/english.ts';
import '../../../src/support/resources.node.ts';

/** Logitech's compiles the reader walks: the family's pair on a step, all 22 in the slow tier, and three more. */
const WALKED = [...sampled(ARCH14_22_FAMILY), 'h665_asfound_config', 'harvest_650_two_devices', 'h650_issue8_config'];
const WHOLE = WALKED.length === ARCH14_22_FAMILY.full.length + 3;

/** The compiles with the setting off, as their wiring says; every other one walked has it on. */
const OFF: ReadonlySet<string> = new Set(['h600_config', 'h650_assistant_off_config', 'h650_tilt_off_config', 'h650_issue8_config']);

/** The compiles not in English, whose screens draw other words. */
const NOT_ENGLISH: ReadonlySet<string> = new Set(['h665_asfound_config', 'h650_issue8_config']);

const containerOf = (name: string): Container => parse(require_(name));

/** The texts one mode's pages draw, in the order the programs draw them. */
function wordsOf(c: Container, mode: number): string[] {

  const strings = screenStrings(c, characterMap(c));
  const pages = modeRecords(c)?.[mode]?.pages ?? [];

  return strings.filter((one) => pages.some((page) => page.program === one.program)).map((one) => one.text);

}

/**
 * What every Assistant holds whoever compiled it, checked against the configuration's own readers: the variable's record
 * and that it has no name, an activity per activity the start reads with its working screen, and the words.
 */
function checkAssistant(c: Container, read: RemoteAssistant, name: string, english: boolean): void {

  const record = stateRecords(c)?.[read.variable];
  assert.deepEqual(record && { first: record.first, second: record.second, count: record.count }, { first: 0, second: 1, count: 0 }, `${name}: the variable's record`);
  assert.equal(stateVariables(c).find((one) => one.index === read.variable), undefined, `${name}: the variable has no name`);
  const starts = arch14Starts(c);
  assert.deepEqual(read.activities.map((one) => one.value), [...starts.startup.keys()].sort((a, b) => a - b), `${name}: every activity`);
  for (const one of read.activities) assert.equal(one.working, starts.endsOn.get(one.value), `${name}: activity ${one.value}'s working screen`);
  const wiring = describeWiring(takeApart(c));
  if (wiring.model === 'harmony-700') assert.equal(read.variable, wiring.variables['assistantSeen'], `${name}: the 700's variable`);
  if (!english) return;

  // The sentence is broken onto lines by the width of its font, so it is compared joined.
  const screens: [number, string][] = [
    ...read.activities.map((one): [number, string] => [one.screen, FOUR_SLOT_ENGLISH.assistantActivity]),
    [read.off.mode, FOUR_SLOT_ENGLISH.assistantOff],
  ];
  for (const [mode, sentence] of screens) {
    const drawn = wordsOf(c, mode);
    assert.equal(drawn[0], FOUR_SLOT_ENGLISH.assistantTitle, `${name}: mode ${mode}'s title`);
    assert.equal(drawn.slice(1, -3).join(' '), sentence, `${name}: mode ${mode}'s sentence`);
    assert.deepEqual(drawn.slice(-3), [...FOUR_SLOT_ENGLISH.assistantTurnOff, FOUR_SLOT_ENGLISH.assistantExit], `${name}: mode ${mode}'s keys`);
  }

}

test('on every compile of Logitech\'s with the Remote Assistant on, every activity\'s start and picking again call one chain on one variable, which the gate before the Off screen tests too',
  skipUnless(...WALKED), () => {

    let on = 0;
    let activities = 0;
    let sevenHundreds = 0;
    for (const name of WALKED) {
      const c = containerOf(name);
      const read = fourSlotRemoteAssistant(c);
      if (OFF.has(name)) {
        assert.equal(read, undefined, name);
        continue;
      }
      assert.ok(read !== undefined, name);
      checkAssistant(c, read, name, !NOT_ENGLISH.has(name));
      on += 1;
      activities += read.activities.length;
      if (((c.versionWord ?? -1) & 0xff) === 66) sevenHundreds += 1;
    }
    if (WHOLE) assert.deepEqual({ on, activities, sevenHundreds }, { on: 21, activities: 69, sevenHundreds: 7 });

  });

test('where the Remote Assistant is off on Logitech\'s compiles, every deferred list and every picking again enter the working screen themselves',
  skipUnless(...[...OFF].filter((name) => WALKED.includes(name))), () => {

    let activities = 0;
    for (const name of [...OFF].filter((one) => WALKED.includes(one))) {
      const c = containerOf(name);
      const lists = c.actionLists()!;
      const sets = handlerSets(c)!;
      const starts = arch14Starts(c);
      for (const [value, set] of starts.sets) {
        const entries = taggedList(c, sets.addresses[set]!)!.entries;
        const enter = lists[entries.find((one) => one.tag === 1)!.operand]!;
        const deferred = lists[enter.at(-2)!.operand]!;
        const resume = lists[entries.find((one) => one.tag === HANDLER_TAG_RESUME)!.operand]!;
        const working = { operand: starts.endsOn.get(value), opcode: 0x7e };
        assert.deepEqual(deferred.map((one) => ({ ...one })), [{ operand: 0xd000, opcode: 0x3f }, working], `${name}: activity ${value}`);
        assert.deepEqual({ ...resume.at(-2) }, working, `${name}: activity ${value} picked again`);
        activities += 1;
      }
    }
    if (WHOLE) assert.equal(activities, 17);

  });

const REFERENCES = new URL('../../references/', import.meta.url);
const referenceOf = (name: string): { settings: Record<string, unknown> } & Record<string, unknown> => JSON.parse(
  readFileSync(fileURLToPath(new URL(`${name}.json`, REFERENCES)), 'utf8'),
) as { settings: Record<string, unknown> } & Record<string, unknown>;

/** The test setups of the four models, each built once per run with the Assistant on or off. */
const SETUPS = ['h600-five', 'h650-test', 'h665-test', 'h700-test-bright'] as const;
const BUILT = new Map<string, Container>();

function built(name: string, assistant: boolean): Container {

  const key = `${name} ${assistant}`;
  const held = BUILT.get(key);
  if (held !== undefined) return held;
  const document = referenceOf(name);
  document.settings = { ...document.settings, RemoteAssistant: assistant };
  const result = buildFromRecipe(document, { builtAt: '2026-12-04T12:00:00' });
  assert.equal(result.kind, 'configuration', name);
  const c = parse((result as { bytes: Uint8Array }).bytes);
  BUILT.set(key, c);

  return c;

}

for (const name of SETUPS) {
  test(`${name} built with the Remote Assistant on reads back as Logitech's do: a chain and a screen per activity, the gate and the Off screen, our words`,
    slow(), () => {

      const c = built(name, true);
      const read = fourSlotRemoteAssistant(c);
      assert.ok(read !== undefined);
      checkAssistant(c, read, name, true);
      const activities = referenceOf(name)['activities'];
      assert.ok(Array.isArray(activities));
      assert.equal(read.activities.length, activities.length);
      // The wiring calls the gate and its own check holds it.
      const wiring = describeWiring(takeApart(c));
      assert.equal(wiring.settings.remoteAssistant, true);
      assert.equal(wiring.lists['assistantGate'], read.gate[0]);
      checkWiring(c);

    });
}

test('the control: the Harmony 650\'s test setup with the Remote Assistant off reads as off, as the references the four models ran hold it',
  slow(), () => {

    const c = built('h650-test', false);
    assert.equal(fourSlotRemoteAssistant(c), undefined);
    assert.equal(describeWiring(takeApart(c)).settings.remoteAssistant, false);

  });

test('the control: a build whose one picking again is put back to the off form is refused by the reader, so its check of tag 5 can fail',
  slow(), () => {

    const c = built('h650-test', true);
    const read = fourSlotRemoteAssistant(c)!;
    const first = read.activities[0]!;
    const address = c.pointerArray(archSlot(14, ACTION_LIST_TABLE_SLOT))![first.resume]!;
    const sites = c.actionListSites(address)!;
    const site = sites[sites.length - 2]!;
    const bytes = c.blob.slice();
    bytes[site.operandAt] = first.working & 0xff;
    bytes[site.operandAt + 1] = first.working >> 8;
    bytes[site.opcodeAt] = 0x7e;
    assert.throws(() => fourSlotRemoteAssistant(parse(restamped(bytes))), /picking again/);

  });

test('what the Remote Assistant costs: Logitech\'s pair 26 lists, 6 screens and 1 variable, the Harmony 650\'s test setup of ours 20 lists, 6 screens and 1 variable',
  slow(skipUnless('h650_favourites_base', 'h650_assistant_off_config')), () => {

    const cost = (on: Container, off: Container) => ({
      lists: on.actionLists()!.length - off.actionLists()!.length,
      modes: modeRecords(on)!.length - modeRecords(off)!.length,
      variables: stateTable(on)!.count - stateTable(off)!.count,
      named: stateVariables(on).length - stateVariables(off).length,
    });
    const theirs = { on: containerOf('h650_favourites_base'), off: containerOf('h650_assistant_off_config') };
    assert.deepEqual(cost(theirs.on, theirs.off), { lists: 26, modes: 6, variables: 1, named: 0 });
    assert.deepEqual([stateTable(theirs.on)!.count, stateTable(theirs.off)!.count], [113, 112]);
    // Five activities and Off: per activity a chain of two and a turning off, Off's turning off, and the gate's four.
    assert.deepEqual(cost(built('h650-test', true), built('h650-test', false)), { lists: 5 * 3 + 1 + 4, modes: 6, variables: 1, named: 0 });

  });

test('a document of no device with the Remote Assistant on builds the off form, since the Assistant would speak of devices it does not have', () => {

  const document = referenceOf('h650-empty');
  document.settings = { ...document.settings, RemoteAssistant: true };
  // Our record left out, since it carries the document's own checksum, which the setting moves.
  const result = buildFromRecipe(document, { builtAt: '2026-12-04T12:00:00', record: false });
  assert.equal(result.kind, 'configuration');
  const c = parse((result as { bytes: Uint8Array }).bytes);
  assert.equal(fourSlotRemoteAssistant(c), undefined);
  // The control: the same document with it off is the same bytes, so nothing of the Assistant went in.
  document.settings = { ...document.settings, RemoteAssistant: false };
  const off = buildFromRecipe(document, { builtAt: '2026-12-04T12:00:00', record: false }) as { bytes: Uint8Array };
  assert.deepEqual(c.blob, parse(off.bytes).blob);

});

// The build the bench Harmony 650 was given when its Assistant's variable was read over USB, made offline from the same
// document before the session. The reading of that variable is by address: on the 650's 0.2 build a variable the state
// table keeps narrow sits at data memory 0xE10 plus its number, `reference/architectures/harmony-600-650-700/memory.md`,
// so the reader's variable and the table's count of narrow variables are what put the read at 0xE57. The run is
// `packages/bench/test/harmony-600-650-700/assistant-variable-runs.test.ts`.
test('the build the bench Harmony 650 ran when its Assistant\'s variable was read holds the Assistant on variable 71, narrow, so at 0xE57 on 0.2',
  skipUnless('h650_assistant_offline_build'), () => {

    const c = containerOf('h650_assistant_offline_build');
    const read = fourSlotRemoteAssistant(c);
    const table = stateTable(c)!;

    assert.equal(read?.variable, 71);
    assert.deepEqual([table.count, table.narrow, table.wide], [104, 72, 32]);
    assert.ok(read!.variable < table.narrow, 'a narrow variable');
    assert.equal(0xe10 + read!.variable, 0xe57);

  });

// The builds the bench Harmony 600 on 0.2 and Harmony 700 on 2.8 ran when their Assistant's variable was read over USB,
// each the build a sync through the unit's adoption record wrote, kept beside its document. A variable the state table
// keeps narrow sits at data memory 0xE10 plus its number on 0.2 and at 0x900 plus its number on 2.8,
// `reference/architectures/harmony-600-650-700/memory.md`, so the reader's variable and the table's narrow count are what
// put the reads at 0xE4B and 0x91A. On the 600 Exit was pressed on the first Assistant screen and the screen showed
// again on the next start, and Turn off Assistant then wrote 1: in each build the variable is written by the lists of the
// lower left key alone, one per Assistant screen, and the key under the screen, whose bottom bar word is Exit, enters the
// activity's own screen and writes nothing. The run is
// `packages/bench/test/harmony-600-650-700/lights-tilt-assistant-600-700-runs.test.ts`, and the reads are the units' test
// notes'.
const BENCH_ASSISTANT_BUILDS = [
  {
    document: 'h600_tilt_off_document',
    variable: 59,
    table: [84, 60, 24],
    base: 0xe10,
    address: 0xe4b,
    screens: 5,
  },
  {
    document: 'h700_tilt_off_document',
    variable: 26,
    table: [104, 72, 32],
    base: 0x900,
    address: 0x91a,
    screens: 6,
  },
] as const;

for (const one of BENCH_ASSISTANT_BUILDS) {
  test(`the build ${one.document} wrote holds the Assistant on variable ${one.variable}, narrow, so at 0x${one.address.toString(16).toUpperCase()}, written by the Turn off Assistant lists alone`,
    skipUnless(one.document), () => {

      const c = parse(new Uint8Array(readFileSync(`${imagePath(one.document)!}.built.bin`)));
      const read = fourSlotRemoteAssistant(c)!;
      const table = stateTable(c)!;
      const lists = c.actionLists() ?? [];

      assert.equal(read.variable, one.variable);
      assert.deepEqual([table.count, table.narrow, table.wide], one.table);
      assert.ok(read.variable < table.narrow, 'a narrow variable');
      assert.equal(one.base + read.variable, one.address);
      assert.equal(stateRecords(c)?.[read.variable]?.first, 0, 'it starts at 0');

      // Every list that writes the variable, and the lists the screens' lower left key runs: the same lists.
      const writers = lists
        .map((list, index) => ({ list, index }))
        .filter((entry) => entry.list.some((ins) => ins.opcode === STATE_WRITE_BASE + read.variable))
        .map((entry) => entry.index);
      const turnOffs = [read.off.turnOff, ...read.activities.map((activity) => activity.turnOff)];

      assert.equal(turnOffs.length, one.screens);
      assert.deepEqual(writers, [...turnOffs].sort((a, b) => a - b));

      // The key under each activity's Assistant screen enters that activity's own screen, with no list and no write.
      const records = modeRecords(c)!;

      for (const activity of read.activities) {

        const under = records[activity.screen]!.entries.find((entry) => entry.tag === 0x99);

        assert.deepEqual(
          under && { opcode: under.opcode, operand: under.operand },
          { opcode: ENTER_MODE, operand: activity.working },
          `activity ${activity.value}`,
        );

      }

    });
}
