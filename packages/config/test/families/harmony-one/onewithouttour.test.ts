/**
 * The welcome tour and the start's Remote Assistant left out of a Harmony One configuration, `docs/findings.md`
 * section 421, and the list census that leaving anything out of base slot 10 rests on.
 *
 * **Three things are measured here.** The census, `listCallSites`, over the nineteen Harmony One compiles: since it
 * reads base slots 10 and 8 through `archSlot` it finds the calls inside action lists, which reading raw slots 10
 * and 8 missed, and every list nothing reaches drops out of every compile with every check passing; on the test
 * setup's donor each holder of the census is one the drop cannot do without but the leading list. Then
 * `withoutTourAndAssistant` on the sixteen English compiles of skin 54: what it takes out, that nothing left names
 * any of it, and that every builder of the One family rebuilds the result byte for byte. And the choice on the
 * composed path, `OneChoices.welcomeTour`, off by default.
 *
 * Arch 12 (Harmony One) alone: the One family's step, and the census measured here on that family's compiles;
 * the Harmony 600, 650 and 700's census is `assemble.test.ts`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { ONE_FAMILY, ONE_SKIN_54_FAMILY, require_, sampled, skipUnless, slow } from '@freeharmony-sdk/lab';
import { u16 } from '../../../src/support/bytes.ts';
import { BINDING_SLOT, archSlot, parse, type Container } from '../../../src/container/gspm.ts';
import { dropLists, instructionSites, listCallSites, namedLists } from '../../../src/assembly/assemble.ts';
import { assertStateTableConsistent, modeRecords, taggedList } from '../../../src/container/sections.ts';
import { touchPages } from '../../../src/container/tables.ts';
import { assertQueueFits } from '../../../src/container/queue.ts';
import { takeApart } from '../../../src/assembly/frame.ts';
import { recordReading } from '../../../src/compose/screenrecords.ts';
import { blobReader } from '../../../src/shared/spelling.ts';
import { reachablePrograms } from '../../../src/screens/screen.ts';
import { dropModes } from '../../../src/shared/dropmodes.ts';
import { withoutTourAndAssistant } from '../../../src/families/harmony-one/withouttour.ts';
import { oneTourScreenModes } from '../../../src/families/harmony-one/tourscreens.ts';
import { checkOneWiring, withoutOneStartupLadder } from '../../../src/families/harmony-one/wiring.ts';
import { checkOneScreenTexts, describeOneScreenTexts } from '../../../src/families/harmony-one/screentexts.ts';
import { ONE_FIXED_SCREENS, oneFixedScreenModes, withOneOptionsWithoutTour } from '../../../src/families/harmony-one/fixedscreens.ts';
import { withOneBuilders, withOneComposedBuilders } from '../../../src/families/harmony-one/builders.ts';
import { ONE_CHOICES } from '../../../src/families/harmony-one/choices.ts';
import '../../../src/support/resources.node.ts';

/** The sixteen English compiles of skin 54, the population every builder of the One family rebuilds. */
const SKIN_54 = ONE_SKIN_54_FAMILY.full;
/** The three beyond them: the European factory file and its programmed copy, and the Dutch one. */
const BEYOND = ['one_config', 'one_config_unprogrammed', 'one_friend_asfound_config'] as const;

const containerOf = (name: string): Container => parse(new Uint8Array(require_(name)));

/** The start list, base slot 8's call: no list below it is the composer's to drop. */
const startList = (c: Container): number => {
  const lead = c.sections[archSlot(c.architecture!, BINDING_SLOT)]!;
  return u16(c.blob, c.blobOffsetOf(lead.address)! + 1);
};

/** The lists nothing reaches, the census's own answer. */
const unreached = (c: Container): number[] => {
  const named = namedLists(c);
  return (c.actionLists() ?? []).map((_, k) => k).filter((k) => !named.has(k));
};

// ---------------------------------------------------------------------------------------------------------
// The census

/** Per compile, the census's sites, and the lists nothing reaches, which the drop takes out, and their bytes. */
const CENSUS: Readonly<Record<string, [number, number, number]>> = {
  harvest_one_two_devices: [3067, 59, 485], one_spare_after_sync: [3154, 60, 540], one_spare_myharmony: [7071, 106, 862],
  one_spare_20260830: [7476, 111, 903], calibration_one: [4322, 74, 638], calibration_favchannels: [4403, 64, 568],
  calibration_favzero: [7328, 111, 903], compiled_protocols: [10311, 173, 1385], compiled_protocols_2: [9429, 193, 1525],
  compiled_protocols_3: [8453, 135, 1071], harvest_one_families_1: [3462, 44, 380], harvest_one_families_2: [2937, 58, 478],
  harvest_one_families_3: [3642, 62, 506], one_friend_legacy_sync_config: [4877, 94, 778], phase7_before: [4403, 64, 568],
  phase7_after: [4676, 76, 652], one_config: [6701, 111, 987], one_config_unprogrammed: [3331, 52, 454],
  one_friend_asfound_config: [3281, 90, 774],
};

test('on each Harmony One compile walked, the pair on a step and all nineteen and their total in the slow tier, every list nothing reaches drops out, none below the start list, with every check passing, the wiring still read, and every list reached after',
     skipUnless(...SKIN_54, ...BEYOND), () => {
  const walked = sampled(ONE_FAMILY, [...SKIN_54, ...BEYOND]);
  const got: Record<string, [number, number, number]> = {};
  for (const name of walked) {
    const c = containerOf(name);
    const census = listCallSites(c);
    const gone = unreached(c);
    const floor = startList(c);
    assert.equal(gone.filter((k) => k < floor).length, 0, `${name}: a list below the start reached by nothing`);
    // The wiring reads on every one of the nineteen, so the drop has to leave it reading.
    checkOneWiring(c);
    const d = dropLists(c, gone, floor, census);
    const e = parse(d.bytes);
    assert.ok(e.allChecksPass, name);
    assert.equal(namedLists(e).size, e.actionLists()!.length, `${name}: a list is reached by nothing after`);
    checkOneWiring(e);
    got[name] = [census.length, d.dropped.length, d.length];
  }
  assert.deepEqual(got, Object.fromEntries(walked.map((name) => [name, CENSUS[name]])));
  // 102324 places in all; reading raw slots 10 and 8, as the census did before section 421, found 1553 of the 3067 on the
  // donor, none inside an action list, and the drop refused, section 413. A total of all nineteen.
  if (walked.length === ONE_FAMILY.full.length) assert.equal(Object.values(got).reduce((sum, one) => sum + one[0], 0), 102324);
});

test('on the test setup\'s donor every holder of the census names lists the drop moves and the drop refuses a census short of it, but the leading list, whose one call is the start list',
     skipUnless('harvest_one_two_devices'), () => {
  const c = containerOf('harvest_one_two_devices');
  const census = listCallSites(c);
  const gone = unreached(c);
  const floor = startList(c);
  const lowest = Math.min(...gone);
  assert.deepEqual([lowest, floor], [422, 238]);
  // Per holder: its places, those naming a list above the lowest drop, the lists no other holder names, and
  // whether the drop refuses the census without it.
  const by: Record<string, [number, number, number, boolean]> = {};
  for (const holder of new Set(census.map((one) => one.holder))) {
    const mine = census.filter((one) => one.holder === holder);
    const others = new Set(census.filter((one) => one.holder !== holder).map((one) => one.list));
    let refused = false;
    try {
      dropLists(c, gone, floor, census.filter((one) => one.holder !== holder));
    } catch {
      refused = true;
    }
    by[holder] = [mine.length, mine.filter((one) => one.list > lowest).length,
      new Set(mine.map((one) => one.list).filter((k) => !others.has(k))).size, refused];
  }
  assert.deepEqual(by, {
    'action list': [1513, 1496, 475, true], 'base slot 9 entry': [181, 13, 172, true], 'leading list': [1, 0, 1, false],
    'mode key map': [430, 228, 423, true], 'page list copy': [417, 415, 417, true], 'page list': [417, 417, 417, true],
    'screen program': [79, 42, 79, true], 'state transition': [10, 8, 9, true], timer: [19, 19, 18, true],
  });
  // The action lists' 1513 are what reading raw slot 10 missed: on the Harmony One that is base slot 9.
  assert.equal(census.length, 3067);
});

test('of the 3094 three byte runs `lo hi 7F` naming a list in the donor\'s file the census holds 3067, and the 27 it does not hold sit in no action list: 11 before the first section, 12 in base slot 10\'s address array, 4 in raw slots 4, 6 and 13',
     skipUnless('harvest_one_two_devices'), () => {
  const c = containerOf('harvest_one_two_devices');
  const lists = c.actionLists()!;
  const blob = c.blob;
  const at = new Set(listCallSites(c).map((one) => one.at));
  const runs: number[] = [];
  for (let i = 0; i + 2 < blob.length; i += 1) if (blob[i + 2] === 0x7f && u16(blob, i) < lists.length) runs.push(i);
  const left = runs.filter((i) => !at.has(i));
  assert.deepEqual([runs.length, at.size, left.length], [3094, 3067, 27]);
  // Every site is one of the runs, so the leftovers are the runs alone.
  assert.equal([...at].filter((one) => !runs.includes(one)).length, 0);
  // Where each sits: inside an action list's own bytes (count byte and instructions), or in which raw slot.
  const addresses = c.pointerArray(archSlot(c.architecture!, 10))!;
  const extents = addresses.map((a, k) => [c.blobOffsetOf(a)!, c.blobOffsetOf(a)! + 1 + 3 * lists[k]!.length] as const);
  const starts = c.sections.flatMap((s, slot) => (s.isNull || c.blobOffsetOf(s.address) === undefined ? [] : [{ slot, at: c.blobOffsetOf(s.address)! }]))
    .sort((a, b) => a.at - b.at);
  const where = (o: number): number => starts.filter((s) => s.at <= o).at(-1)?.slot ?? -1;
  const tally: Record<string, number> = {};
  for (const i of left) {
    const inside = extents.some(([from, to]) => i + 3 > from && i < to);
    const key = inside ? 'inside an action list' : where(i) === -1 ? 'before the first section' : `raw slot ${where(i)}`;
    tally[key] = (tally[key] ?? 0) + 1;
  }
  assert.deepEqual(tally, { 'before the first section': 11, 'raw slot 4': 1, 'raw slot 6': 2, 'raw slot 11': 12, 'raw slot 13': 1 });
});

// ---------------------------------------------------------------------------------------------------------
// The tour and the Remote Assistant left out

/**
 * Per compile: the bytes the file came down by (six more once Options of one page entered without the page keys'
 * on list, as Logitech's one page screens enter), the lists taken out and their bytes, of those the ones nothing
 * reached before either, and the hit pages taken out. Every compile loses the sixteen modes and the eleven
 * pictures only they drew.
 */
const LEFT_OUT: Readonly<Record<string, [number, number, number, number, number]>> = {
  harvest_one_two_devices: [245519, 121, 970, 0, 12], one_spare_after_sync: [245346, 118, 940, 0, 12],
  one_spare_myharmony: [245252, 118, 940, 0, 11], one_spare_20260830: [245329, 118, 940, 3, 12],
  calibration_one: [245338, 118, 940, 0, 12], calibration_favchannels: [245338, 118, 940, 0, 12],
  calibration_favzero: [245331, 118, 940, 3, 12], compiled_protocols: [245328, 118, 940, 3, 12],
  compiled_protocols_2: [245329, 118, 940, 3, 12], compiled_protocols_3: [245329, 118, 940, 3, 12],
  harvest_one_families_1: [245599, 121, 970, 0, 13], harvest_one_families_2: [245510, 121, 970, 0, 12],
  harvest_one_families_3: [245589, 121, 970, 0, 13], one_friend_legacy_sync_config: [245331, 118, 940, 0, 12],
  phase7_before: [245338, 118, 940, 0, 12], phase7_after: [245334, 118, 940, 0, 12],
};

test('on the sixteen English compiles of skin 54 the tour\'s eleven screens and the Remote Assistant\'s five go with what only they reach, nothing left names any of it, every check holds, and every builder of the family rebuilds the result byte for byte',
     slow(skipUnless(...SKIN_54)), () => {
  const got: Record<string, [number, number, number, number, number]> = {};
  for (const name of SKIN_54) {
    const c = containerOf(name);
    const w = withoutTourAndAssistant(c);
    const e = w.container;
    assert.deepEqual([w.modes.length, w.pictures], [16, 11], name);
    assert.ok(e.allChecksPass, name);
    // Nothing left names what went: every list call, every mode entered and every page's hit page resolves.
    const lists = e.actionLists()!.length;
    const records = modeRecords(e)!;
    const pages = touchPages(e)!.records.length;
    assert.equal(listCallSites(e).filter((one) => one.list >= lists).length, 0, `${name}: a call past base slot 10`);
    assert.equal(instructionSites(e, 0x7e).filter((one) => one.operand >= records.length).length, 0, `${name}: a mode past base slot 6`);
    assert.equal(records.flatMap((one) => one.pages).filter((page) => page.lead! >= pages).length, 0, `${name}: a hit page past base slot 17`);
    // The rails a writer has to respect, and the family's own reading of the result.
    assertStateTableConsistent(e);
    assertQueueFits(e);
    checkOneWiring(e);
    checkOneScreenTexts(e);
    assert.deepEqual(oneTourScreenModes(e).modes, [], name);
    // Lists nothing reaches: what there was, less the ones that named what went.
    assert.equal(unreached(e).length, unreached(c).length - w.unreachedBefore, name);
    // Every builder rebuilds the result as it is: it is in the form Logitech's compiles hold, fourteen parts.
    assert.equal(Buffer.compare(withOneBuilders(e).container.blob, e.blob), 0, `${name}: a builder changes the result`);
    // A configuration without the sixteen comes back as it is: the step returns its input at once when the tour
    // finder reads nothing. That is an early return and not a second run of the step, which this asserts.
    assert.equal(withoutTourAndAssistant(e).container, e);
    got[name] = [c.blob.length - e.blob.length, w.lists.length, w.listBytes, w.unreachedBefore, w.hitPages.length];
  }
  assert.deepEqual(got, LEFT_OUT);
});

test('of the three compiles beyond the sixteen, the European factory compile has its tour and Assistant left out, read on its twenty four hour clock, and the other two are refused, by the fixed screens\' description and the tour\'s finder',
     skipUnless(...BEYOND), () => {
  // The European two are read on their twenty four hour clock, which holds no Time of Day picker, since section 434
  // reads their second Month picker as the leap year's: the factory one goes through, and the programmed one's Options
  // binds a page key to no list.
  assert.ok(withoutTourAndAssistant(containerOf('one_config_unprogrammed')).container.blob.length > 0);
  assert.throws(() => withoutTourAndAssistant(containerOf('one_config')), /Options's page 1's list's binding of tag 0xb2 calls no list/);
  assert.throws(() => withoutTourAndAssistant(containerOf('one_friend_asfound_config')), /holds 0 screens of the look of Tour Another Activity, not one/);
});

test('where a screen that stays draws text by reference into the sixteen, dropping them without first drawing the texts away is refused by the step each compile walked is recorded for, the drop on eleven and the Options step on three of all sixteen in the slow tier, the pair on a step, and the real sequence goes through on every one walked',
     skipUnless(...sampled(ONE_SKIN_54_FAMILY)), () => {
  const walked = sampled(ONE_SKIN_54_FAMILY);
  // The control on `withTextsSharedAway`, per compile, with the step that refuses named. The ladder and Options steps
  // run first as the real sequence runs them and the drop follows: the same steps without the texts drawn away. On
  // three compiles a text that stays points into Options' own page, which the Options step refuses before the drop
  // is reached; on the donor and `harvest_one_families_1` no text of the kind exists and nothing is refused; on the
  // other eleven the Options step passes and the drop is what refuses, so those are the clean control.
  const got: Record<string, string> = {};
  for (const name of walked) {
    const c = containerOf(name);
    let options: Container;
    try {
      options = withOneOptionsWithoutTour(withoutOneStartupLadder(c));
    } catch {
      got[name] = 'options step refuses';
      continue;
    }
    try {
      dropModes(options, oneTourScreenModes(c).modes);
      got[name] = 'nothing to refuse';
    } catch (error) {
      assert.match((error as Error).message, /that stays names a slot-11-program being taken out/, name);
      got[name] = 'drop refuses';
    }
  }
  // The five that are not refused by the drop, by name; every other compile is.
  const otherwise: Record<string, string> = {
    harvest_one_two_devices: 'nothing to refuse', one_spare_after_sync: 'options step refuses',
    compiled_protocols: 'options step refuses', harvest_one_families_1: 'nothing to refuse',
    harvest_one_families_2: 'options step refuses',
  };
  assert.deepEqual(got, Object.fromEntries(walked.map((name) => [name, otherwise[name] ?? 'drop refuses'])));
  assert.equal(got['one_spare_myharmony'], 'drop refuses');
  // With the texts drawn away the whole step goes through on each of them.
  for (const name of walked) assert.ok(withoutTourAndAssistant(containerOf(name)).container.allChecksPass, name);
});

test('Options comes out one page, its three rows Date and Time, Sounds and Screen Sensitivity, without Tutorial or Turn Remote Assistant, its page turn keys swallowed and no page count or number drawn',
     skipUnless('harvest_one_two_devices'), () => {
  const pageOf = (c: Container) => {
    const mode = oneFixedScreenModes(c)[ONE_FIXED_SCREENS.indexOf('Options')]!;
    const record = modeRecords(c)![mode]!;
    const d = describeOneScreenTexts(c, takeApart(c));
    const words = record.pages.map((page) => {
      const starts = new Set([...reachablePrograms(c, [page.program]).values()].flat().map((one) => one.start));
      return d.texts.filter((_, k) => starts.has(d.draws[k]!)).map((one) => one.word);
    });
    const own = (taggedList(c, record.start)?.entries ?? []).map((one) => `${one.tag & 0x3f} ${one.opcode.toString(16)}`);
    const lists = record.pages.map((page) => (taggedList(c, page.list)?.entries ?? []).map((one) => `${one.tag & 0x3f} ${one.opcode.toString(16)}`));
    return { words, own, lists };
  };
  const c = containerOf('harvest_one_two_devices');
  const before = pageOf(c);
  assert.deepEqual(before.words, [
    ['Options', '2', 'pages', 'Options', 'Tutorial', 'Date and Time', '1', '/', 'Turn Remote Assistant', 'On', 'Turn Remote Assistant', 'Off', 'Activities', 'Current', 'Activity'],
    ['Options', '2', 'pages', 'Options', 'Screen Sensitivity', '2', '/', 'Turn Screen Sounds Off', 'Turn Screen Sounds On', 'Activities', 'Current', 'Activity'],
  ]);
  const after = pageOf(withoutTourAndAssistant(c).container);
  assert.deepEqual(after.words, [
    ['Options', 'Options', 'Date and Time', 'Screen Sensitivity', 'Turn Screen Sounds Off', 'Turn Screen Sounds On', 'Activities', 'Current', 'Activity'],
  ]);
  // The rail of a one page screen, section 275: its own key map takes scans 46 and 47, the page turn keys, and
  // does nothing with them, where the two page form left them to turn the page.
  assert.deepEqual(before.own, ['6 7f', '7 7f', '38 0', '45 7f']);
  assert.deepEqual(after.own, ['47 0', '46 0', '6 7f', '7 7f', '38 0', '45 7f']);
  // The rows, by scan: 48 Date and Time, 49 the sounds' value map, 50 Screen Sensitivity, 51 the key's value map.
  assert.deepEqual(after.lists, [['50 7f', '51 72', '48 7f', '49 72']]);
});

test('on each English compile of skin 54 walked, the pair on a step and all sixteen in the slow tier, Options of one page enters as Screen Sensitivity, a screen of one page, does, its timer and the same light list, without the page keys\' on list that two page Options and Month call',
     skipUnless(...SKIN_54), () => {
  // Each entering list's steps as `opcode operand`, read through the record reader the builders use.
  const entering = (c: Container, name: string): string[] => {
    const record = modeRecords(c)![oneFixedScreenModes(c)[ONE_FIXED_SCREENS.indexOf(name)]!]!;
    const enter = (taggedList(c, record.start)?.entries ?? []).find((one) => one.tag === 6)!;
    const bytes = recordReading(c, takeApart(c), blobReader(c)).list(enter.operand, name).piece.bytes;
    return Array.from({ length: bytes[0]! }, (_, k) => {
      const at = 1 + 3 * k;
      return `${bytes[at + 2]!.toString(16)} ${u16(bytes, at).toString(16)}`;
    });
  };
  for (const name of sampled(ONE_SKIN_54_FAMILY)) {
    const c = containerOf(name);
    const one = withoutTourAndAssistant(c).container;
    const sensitivity = entering(one, 'Screen Sensitivity');
    const options = entering(one, 'Options');
    const [twoPage, month] = [entering(c, 'Options'), entering(c, 'Month')];
    // Two page Options: the timer, the light list, the page keys' list and the light list again; Month, of two
    // pages, calls the page keys' list too, and Screen Sensitivity, of one, does not.
    assert.equal(twoPage.length, 4, name);
    assert.equal(twoPage[1], twoPage[3], name);
    assert.ok(month.includes(twoPage[2]!) && !sensitivity.includes(twoPage[2]!), name);
    // Ours: a timer start of its own (the timers differ per screen) and the same light list as Screen Sensitivity.
    assert.equal(options.length, 2, name);
    assert.ok(options[0]!.startsWith('1f eb') && sensitivity[0]!.startsWith('1f eb'), name);
    assert.deepEqual([options[0], options[1]], [twoPage[0], sensitivity[1]], name);
  }
});

// ---------------------------------------------------------------------------------------------------------
// The choice

test('the composed path leaves the tour and the Remote Assistant out unless the family\'s choice keeps them, and kept it builds what it built before',
     skipUnless('harvest_one_two_devices'), () => {
  assert.equal(ONE_CHOICES.welcomeTour, false);
  const c = containerOf('harvest_one_two_devices');
  // Logitech's pictures kept, the family's choice of section 422, so what is held here is the tour's choice alone.
  const kept = withOneComposedBuilders(c, [], { ...ONE_CHOICES, welcomeTour: true, logitechPictures: true }).container;
  assert.equal(Buffer.compare(kept.blob, withOneBuilders(c).container.blob), 0);
  assert.equal(Buffer.compare(kept.blob, c.blob), 0);
  const left = withOneComposedBuilders(c, [], { ...ONE_CHOICES, welcomeTour: false, logitechPictures: true }).container;
  assert.equal(Buffer.compare(left.blob, withoutTourAndAssistant(c).container.blob), 0);
  assert.equal(c.blob.length - left.blob.length, 245519);
});
