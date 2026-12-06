/**
 * What a config says it is for: its devices, its activities, and what its state variables mean.
 *
 * **No test here quotes a brand out of a contributor's config.** What lands in this repository is
 * the shape and the count: how many variables carry a device identifier, not which; that a name ends
 * in its variable's value count, not what the name says. `CurrentActivityState`, `Root` and `State`
 * are the generator's own words and are quoted freely.
 *
 * `docs/findings.md` section 86.
 *
 * **The population figures here are exact, not floors.** Fourteen of them read `>= n` until 13 August
 * 2026, and the review that changed them found the two shapes that makes: a floor well under the
 * figure, `delegating >= 100` against 3021, which absorbs a whole sample dropping out; and a floor
 * that equals it, `agree >= 62` against 62, which reads as slack and has none, so it fails on the
 * first sample that adds a key and passes on any that removes one. Every list these loops walk is a
 * literal in this file, so an exact count moves only when a reader changes or a sample is added on
 * purpose, and then it moves in the diff where somebody sees it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ARCH14_FAMILY, ARCH14_22_FAMILY, LAB, load, require_, skipUnless, skipWithoutLab } from '@freeharmony-sdk/lab';
import {
  activities,
  deviceModeMaps,
  deviceListRows,
  devices,
  inventory,
  keyCodes,
  activityBindings,
  activityCount,
  activityNames,
  keyLabels,
  pageScans,
  deviceCount,
  deviceDelays,
  parse,
} from '../../src/index.ts';
import {
  ACTION_LIST_INDEX_OPCODE,
  handlerSets,
  ACTIVITY_STATE_NAME,
  EVENT_MASK,
  SEND_INFRARED,
  handlerSetRoles,
  deviceModeTitles,
  deviceVariables,
  infraredCodesPerList,
  infraredGroupsPerList,
  activityStartSteps,
  powerOnDelayReach,
  ACTIVITY_START_TAG,
  activityWriterCount,
  characterMap,
  idleActivityValue,
  KEY_EVENT_PRESS,
  nameNodes,
  pairLabelsToGroups,
  softKeyScans,
  FIRMWARE_STATE_VARIABLES,
  FIRMWARE_STATE_VARIABLE_MAX,
  FIRMWARE_STATE_VARIABLE_MAX_BY_ARCHITECTURE,
  firmwareStateVariableMax,
  stateTable,
  SCREEN_ROWS,
  touchOwner,
  touchPageOf,
  modePages,
  screenStrings,
  modeRecords,
  taggedList,
  archSlot,
  deviceIdOfGroup,
  deviceIds,
  IR_QUANTITY_CAP,
  parameterGroups,
  powerOnInstructions,
  valueMaps,
  STATE_WRITE_BASE,
  reading,
  stateRecords,
  stateVariables,
} from '../../src/internal.ts';
import { INLINE_DELAY_CONTAINERS } from '../../bin/corpus.ts';
import { tagFiveMisfit } from './tagfive.ts';
import '../../src/support/resources.node.ts';
import { proves } from '@freeharmony-sdk/testkit/proof';

/** `[sample, named variables, activities, devices, device ids in the names]`. */
const INVENTORY: readonly [string, number, number, number, number][] = [
  // The two configs of the deliberate pair, section 58. The second was compiled by Logitech's own
  // service for **one device and one activity**, chosen that day and written down before the read,
  // which is the calibration case for both numbers.
  ['one_spare_before_sync', 7, 1, 1, 0],
  ['one_spare_after_sync', 5, 1, 1, 0],
  ['one_config', 12, 8, 5, 0],
  ['one_config_unprogrammed', 7, 1, 1, 0],
  ['h600_config', 41, 3, 4, 4],
  ['h700_config', 60, 5, 6, 6],
  ['h700_config_2', 60, 5, 6, 6],
  ['arch8_config_a', 7, 1, 3, 0],
  ['arch8_config_b', 12, 2, 6, 0],
  ['arch8_config_c', 13, 3, 7, 0],
  ['arch8_config_d', 13, 3, 7, 0],
  ['h525_config', 8, 3, 4, 0],
  ['h525_config_2', 4, 1, 1, 0],
  // The two of 12 August 2026, and the 880 is the corpus's **only sample with a written description
  // of what is in it**: its contributor sent a sheet naming four devices and four activities, plus a
  // fifth menu entry for the remote's own settings which is deliberately not one. Both numbers agree
  // with it, which is the first time either has been checked against anything but another reader.
  ['arch8_config_880', 11, 4, 4, 0],
  ['arch8_config_885', 16, 9, 7, 0],
];

for (const [name, variables, activities, devices, ids] of INVENTORY) {
  test(`${name} names ${variables} variables, ${activities} activities and ${devices} devices`,
    skipUnless(name), () => {
      const c = parse(load(name) as Uint8Array);
      assert.equal(stateVariables(c).length, variables);
      assert.equal(activityCount(c), activities);
      assert.equal(deviceCount(c), devices);
      assert.equal(deviceIds(c).length, ids);
      // Where the names carry identifiers at all, there is one per device. The older generators
      // emit none, which is why this is a per sample number and not a rule.
      if (ids > 0) assert.equal(ids, devices, 'one identifier per infrared group');
    });
}

test('the reader agrees with a config whose owner wrote out its own screens by hand',
  skipUnless('arch8_config_885'), () => {
    // The second calibration for section 86, and the only one from a config nobody here compiled.
    // One of the eleven configs contributed on 10 August 2026 came with a hand written sheet of that
    // remote's devices screen and activity screen. Seven devices and nine activities on the sheet,
    // and this reader had never seen it.
    //
    // **The sheet's prose describes only eight activities**, while its own activity screen lists
    // nine and the ninth is simply the one the author did not write up. So the reader is right and
    // believing the prose over the listing would have called it wrong.
    //
    // Nothing out of the sheet is quoted here or anywhere in this repository: it names its owner's
    // own equipment by make and model.
    const c = parse(load('arch8_config_885') as Uint8Array);
    assert.equal(deviceCount(c), 7);
    assert.equal(activityCount(c), 9);
    // And the rule from the test above holds on it, which is the point of checking a sample that is
    // outside the population that tallies it: every record covers its whole range evenly.
    for (const variable of stateVariables(c)) {
      const record = variable.record;
      if (record === undefined || record.count === 0) continue;
      const tally = new Map<number, number>();
      for (const value of record.values) tally.set(value.to, (tally.get(value.to) ?? 0) + 1);
      for (let value = 0; value <= record.second; value += 1) {
        assert.ok(tally.has(value), `variable ${variable.index} skips value ${value}`);
      }
      assert.equal(new Set(tally.values()).size, 1, `variable ${variable.index} is uneven`);
      assert.equal(record.count, (tally.get(0) as number) * (record.second + 1));
    }
  });

test('a safe mode container has no activities and no devices', skipUnless('h525_safemode_ahcm'),
  () => {
    // The other end of the calibration: a container that drives nothing says so. Its one named
    // variable is the activity state, and its highest value is zero.
    const c = parse(load('h525_safemode_ahcm') as Uint8Array);
    assert.equal(activityCount(c), 0);
    assert.equal(stateVariables(c).length, 1);
    assert.equal(deviceCount(c), undefined, 'no infrared table at all');
  });

test('a level 1 name ends in the number of values its variable takes', skipWithoutLab(), () => {
  // Section 86, and the reason the `u16` at +0x02 of a base slot 13 record is the **highest**
  // value: the name says how many there are, and the two differ by one every time.
  let total = 0;
  for (const [name] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    for (const variable of stateVariables(c)) {
      if (variable.stated === undefined) continue;
      assert.notEqual(variable.record, undefined, `${name}: a name with no record`);
      assert.equal(variable.stated, (variable.record?.second as number) + 1,
        `${name}: variable ${variable.index}`);
      total += 1;
    }
  }
  assert.equal(total, 276, `${total} named variables checked`);
});

test('a record that enumerates anything enumerates every value the same number of times',
  skipWithoutLab(), () => {
    // The closure that ties the values to the header. A record either carries none, 164 of them, or
    // covers `0` to `second` with a constant number of entries per value: 1 in 100 records, 2 in
    // three, 3 in one and 4 in two. So the eight byte entries belong to the variable's range rather
    // than being a list that happens to sit after the header, and the count is the number of
    // transitions rather than the number of values.
    //
    // **The tally moved on 12 August 2026 and the rule did not**, which is what it is for: the two
    // arch 8 configs of that day added 17 records, every one of them even. The 3 and the second 4 are
    // theirs, so they widened the distribution rather than only lengthening it.
    const perValue = new Map<number, number>();
    let empty = 0;
    for (const [name] of INVENTORY) {
      const data = require_(name);
      const c = parse(data);
      for (const variable of stateVariables(c)) {
        const record = variable.record;
        if (record === undefined) continue;
        if (record.count === 0) { empty += 1; continue; }
        const tally = new Map<number, number>();
        for (const value of record.values) tally.set(value.to, (tally.get(value.to) ?? 0) + 1);
        for (let value = 0; value <= record.second; value += 1) {
          assert.ok(tally.has(value), `${name}: variable ${variable.index} skips value ${value}`);
        }
        const each = [...new Set(tally.values())];
        assert.equal(each.length, 1, `${name}: variable ${variable.index} is uneven`);
        assert.equal(record.count, (each[0] as number) * (record.second + 1));
        perValue.set(each[0] as number, (perValue.get(each[0] as number) ?? 0) + 1);
      }
    }
    assert.ok(empty > 0);
    assert.deepEqual(
      [...perValue.entries()].sort((a, b) => a[0] - b[0]),
      [[1, 100], [2, 3], [3, 1], [4, 2]],
    );
  });

test('a state value is a transition carrying one action list instruction', skipWithoutLab(), () => {
  // The eight bytes section 60 left undecoded. Four checks, all of them corpus wide: the lead byte
  // is the format's usual spare zero, the last three are a readable instruction, an instruction
  // that names a base slot 10 entry names one that exists, and no `from` or `to` names a value the
  // variable cannot take.
  let values = 0;
  let indexed = 0;
  let sentinels = 0;
  for (const [name] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    const lists = c.pointerArray(archSlot(c.architecture as number, 10)) ?? [];
    for (const record of stateRecords(c) ?? []) {
      for (const value of record.values) {
        values += 1;
        assert.equal(c.blob[value.start], 0, `${name}: the lead byte is not zero`);
        const read = reading({ opcode: value.opcode, operand: value.operand },
          c.architecture as number);
        assert.notEqual(read?.depth, 'none', `${name}: opcode 0x${value.opcode.toString(16)}`);
        if (value.opcode === ACTION_LIST_INDEX_OPCODE) {
          indexed += 1;
          assert.ok(value.operand < lists.length,
            `${name}: action list ${value.operand} of ${lists.length}`);
        }
        for (const field of [value.from, value.to]) {
          if (field < 0) { sentinels += 1; continue; }
          assert.ok(field <= record.second,
            `${name}: ${field} is past the variable's highest value ${record.second}`);
        }
      }
    }
  }
  assert.equal(values, 657, `${values} values`);
  assert.ok(indexed > 0 && sentinels > 0);
});

test('the sentinels are negative and there are two of them', skipWithoutLab(), () => {
  // `-2` in both fields and `-3` in `from`. Named rather than counted, because a third one turning
  // up is a change in the format and should fail here rather than be absorbed.
  const seen = new Set<number>();
  for (const [name] of INVENTORY) {
    const data = require_(name);
    for (const record of stateRecords(parse(data)) ?? []) {
      for (const value of record.values) {
        for (const field of [value.from, value.to]) if (field < 0) seen.add(field);
      }
    }
  }
  assert.deepEqual([...seen].sort((a, b) => b - a), [-2, -3]);
});

test('every container with a name tree names exactly one activity state', skipWithoutLab(), () => {
  for (const [name] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    const found = stateVariables(c)
      .filter((variable) => variable.name.split('_')[0] === ACTIVITY_STATE_NAME);
    assert.equal(found.length, 1, `${name}: activity state variables`);
    // And it is the qualified form, so a matcher on the whole label would miss it.
    assert.equal(found[0]?.label, `${ACTIVITY_STATE_NAME}_0`);
  }
});

test('the activity variable is written as many times as it has values', skipWithoutLab(), () => {
  // A second measurement of the same number, from the other interpreter: the action list language
  // writes state variable `n` with opcode `0x80 | n`, so the writes can be counted without going
  // near the name tree. Every value written is inside the range, and the number of distinct ones is
  // the highest value.
  //
  // **The value that means "no activity" is asserted now, and this comment used to say no sample
  // separated the two candidates.** It said either zero is idle or the top is. Both were wrong about
  // the mechanism: the idle value is base slot 13's own `first`, the field section 60 read as an
  // initial value and could not confirm, and `one_config` is the sample that separates it from
  // everything else because its `first` is 7 where its highest is 8. Section 121.
  for (const [name, , activities] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    const variable = stateVariables(c)
      .find((v) => v.name.split('_')[0] === ACTIVITY_STATE_NAME) as { index: number };
    // **The opcode carries the variable in seven bits and this line masked it to five**, until
    // 6 September 2026. It passed because every activity variable in `INVENTORY` is below 32, so the
    // mask was a no-op; on a container whose counter sits higher it would have selected **another
    // variable's** opcode and counted that one's writes as the activity's, with no error anywhere.
    // `activityBindings`'s own docstring predicted exactly this, naming `calibration_h600`, whose
    // counter is variable 34 and which is outside this list. Section 139 is the width.
    const opcode = STATE_WRITE_BASE + variable.index;
    const written = new Set<number>();
    for (const list of c.actionLists() ?? []) {
      for (const instruction of list) {
        if (instruction.opcode === opcode) written.add(instruction.operand);
      }
    }
    for (const value of written) {
      assert.ok(value >= 0 && value <= activities, `${name}: writes ${value} of ${activities}`);
    }
    assert.equal(written.size, activities, `${name}: distinct values written`);
    // And no list writes the idle value, in any user config. The safe mode container is the one that
    // does and it is the one with no activities, which is a separate test below.
    const idle = idleActivityValue(c);
    assert.equal(typeof idle, 'number', `${name}: states an idle value`);
    assert.ok(!written.has(idle as number), `${name}: nothing writes the idle value ${idle}`);
  }
});

test('the idle value is the one the corpus does not write, and it is not always the top',
  skipUnless('one_config'), () => {
    // The closure that makes the idle reading a finding rather than a guess. On 12 of the 15 user
    // configs `first` equals the highest value, so any rule of the form "the top value is idle" fits
    // most of them. `one_config` is one of the three counterexamples, and section 273 measures the
    // other two: eight activities, values 0 to 8, `first` of
    // 7, and the value **8** is bound to a key while 7 is bound to nothing. So the field states it.
    const c = parse(load('one_config') as Uint8Array);
    assert.equal(activityCount(c), 8);
    assert.equal(idleActivityValue(c), 7);
    const bound = new Set(activityBindings(c).map((one) => one.activity));
    assert.ok(bound.has(8), 'the highest value is an activity here, so it is not the idle one');
    assert.ok(!bound.has(7), 'and the idle value is bound to nothing');
    assert.equal(bound.size, 8, 'eight activities, eight of the nine values');
  });

test('the safe mode container is the only one whose lists write the idle value',
  skipUnless('h525_safemode_ahcm'), () => {
    // Which is why it reports zero activities while still carrying a list that writes the variable:
    // that list returns the remote to idle rather than starting anything. A container that behaved
    // this way and reported an activity would break the count.
    const c = parse(load('h525_safemode_ahcm') as Uint8Array);
    assert.equal(activityCount(c), 0);
    assert.equal(idleActivityValue(c), 0);
    assert.equal(activityWriterCount(c), 1);
    assert.equal(activityBindings(c).length, 0, 'and no key starts anything');
  });

test('every activity is started by a key, and all its keys are on one page', skipWithoutLab(), () => {
  // The chain of section 121: a page's tagged list binds a key to `0x7F`, that action list selects a
  // base slot 9 set with `0x1F` and operand `0xFF | set`, the set's own list writes the variable. Two
  // properties of the result are asserted here because both would break an interface: every activity
  // is reachable, and an activity belongs to one screen rather than being scattered over several.
  for (const [name, , activities] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    const bindings = activityBindings(c);
    const pages = new Map<number, Set<number>>();
    for (const one of bindings) {
      const seen = pages.get(one.activity) ?? new Set<number>();
      seen.add(one.page);
      pages.set(one.activity, seen);
    }
    assert.equal(pages.size, activities, `${name}: activities with a key`);
    for (const [activity, on] of pages) {
      assert.equal(on.size, 1, `${name}: activity ${activity} is bound on one page`);
    }
    // Every binding is a press rather than a release or a repeat, which is what makes the key the
    // thing a user pushes rather than an artefact of the event split. Section 17.
    for (const one of bindings) {
      assert.equal(one.tag & 0xc0, 0x80, `${name}: activity ${one.activity} is bound to a press`);
    }
  }
});

test('an activity page hands its keys a fresh run of action lists', skipWithoutLab(), () => {
  // The structural closure, and it discriminates: on an activity page the `0x7F` operands are a
  // contiguous ascending run of base slot 10 indices, one per key, in the tagged list's own order.
  // That holds for every activity page in the corpus and for well under half of the rest, so it is a
  // property of how the generator lays an activity menu out rather than of pages in general.
  let contiguous = 0;
  let total = 0;
  let elsewhereContiguous = 0;
  let elsewhere = 0;
  for (const [name] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    const activityPages = new Set(activityBindings(c).map((one) => one.page));
    for (const [index, page] of modePages(c).entries()) {
      const operands = (taggedList(c, page.list)?.entries ?? [])
        .filter((entry) => entry.opcode === ACTION_LIST_INDEX_OPCODE)
        .map((entry) => entry.operand);
      if (operands.length < 2) continue;
      const run = operands.every((n, at) => at === 0 || n === (operands[at - 1] as number) + 1);
      if (activityPages.has(index)) {
        total += 1;
        if (run) contiguous += 1;
      } else {
        elsewhere += 1;
        if (run) elsewhereContiguous += 1;
      }
    }
  }
  assert.equal(contiguous, total, 'every activity page carries one contiguous run');
  assert.equal(total, 20, `activity pages, got ${total}`);
  // The control. Without it "every activity page is contiguous" would be satisfied by a corpus where
  // every page is, which would make the property no evidence at all.
  assert.ok(
    elsewhereContiguous / elsewhere < 0.8,
    `ordinary pages are not all contiguous: ${elsewhereContiguous} of ${elsewhere}`,
  );
});

test('arch 14 names every activity and the corpus names most of them', skipWithoutLab(), () => {
  // The number section 121 reports, so that it cannot quietly fall. Arch 14 resolves completely; the
  // rest is stated rather than rounded up, and the arch 12 zero has its own test below because it is
  // a proof and not a shortfall.
  let named = 0;
  let total = 0;
  const perArchitecture = new Map<number, { named: number; total: number }>();
  for (const [name] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    const rows = activityNames(c);
    const here = rows.filter((one) => one.name !== undefined).length;
    named += here;
    total += rows.length;
    const architecture = c.architecture as number;
    const seen = perArchitecture.get(architecture) ?? { named: 0, total: 0 };
    seen.named += here;
    seen.total += rows.length;
    perArchitecture.set(architecture, seen);
    // Where a name resolved, it resolved to a place on the page as well. One without the other would
    // be a name nothing could put on a screen.
    for (const one of rows) {
      assert.equal(one.name === undefined, one.at === undefined, `${name}: name and place agree`);
    }
  }
  const arch14 = perArchitecture.get(14) as { named: number; total: number };
  assert.equal(arch14.named, arch14.total, 'arch 14 names every activity it binds');
  assert.equal(arch14.total, 13, `arch 14 activities, got ${arch14.total}`);
  assert.ok(named / total > 0.6, `the corpus names most activities: ${named} of ${total}`);
  // **Every architecture resolves completely since 12 August 2026**, arch 12 last, through the touch
  // hit map rather than through string matching. Asserted per architecture rather than as a share,
  // because a share hides which of them stopped working.
  for (const architecture of [8, 9, 12, 14]) {
    const here = perArchitecture.get(architecture) as { named: number; total: number };
    assert.equal(here.named, here.total, `arch ${architecture} names every activity it binds`);
  }
  assert.equal(named, total, `the corpus names every activity: ${named} of ${total}`);
  assert.equal(total, 50, `activities in the corpus, got ${total}`);
});

test('an activity page names as many activities as it binds, and each label once',
  skipUnless('arch8_config_880', 'arch8_config_885', 'h600_config', 'h700_config'), () => {
    // What "it resolves" has to mean for the application: a page that starts four activities hands
    // back four distinct labels, each with a place on the screen, and no two activities holding the
    // same one. The label text is never asserted here, because it is the contributor's own equipment.
    for (const name of ['arch8_config_880', 'arch8_config_885', 'h600_config', 'h700_config']) {
      const c = parse(load(name) as Uint8Array);
      const rows = activityNames(c);
      const labels = rows.map((one) => one.name);
      assert.ok(labels.every((one) => one !== undefined), `${name} names all of them`);
      assert.equal(new Set(labels).size, labels.length, `${name} gives each label to one activity`);
      for (const one of rows) {
        assert.ok((one.name as string).trim().length >= 2, `${name}: a label is a word`);
        assert.ok(one.at !== undefined && one.at.y >= 0, `${name}: and it has a place`);
      }
    }
    // The 880 is the calibration: its contributor described the remote in writing, four activities on
    // a menu of five entries. Four labels out of four is therefore checked against something outside
    // this codebase for the first time.
    const c = parse(load('arch8_config_880') as Uint8Array);
    assert.equal(activityNames(c).length, 4);
  });

test('a label the menu wraps onto a second row is read as one label', skipUnless('h525_config'), () => {
  // The Harmony 525 lays its activity menu out as two columns of two lines, so an activity's label is
  // drawn as two strings on consecutive rows and matching one row at a time returns a fragment. Three
  // of these read as `Watch`, `DVD -` and `Play on` until 12 August 2026, which is worse than reading
  // nothing: each is the first line of a different activity's label.
  //
  // What settles a continuation is not the column, since the second line is not aligned with the
  // first, but that the joined text is the **start** of something the activity's own modes say.
  const c = parse(load('h525_config') as Uint8Array);
  const rows = activityNames(c);
  assert.equal(rows.length, 3);
  for (const one of rows) {
    assert.ok(one.name !== undefined, 'every activity resolves');
    // A joined label, which is what makes this test different from the one above: two words, so the
    // fragment that used to be returned would fail it.
    assert.ok((one.name as string).includes(' '), `${one.name} spans the wrap`);
  }
  assert.equal(new Set(rows.map((one) => one.name)).size, 3);
});

test('no fixed key to row map can exist on a touch panel', skipUnless('one_config'), () => {
  // Why no **string** rule can resolve arch 12, proved from the container rather than asserted as a
  // limitation. It is also why the hit map is the answer rather than one more filter: a scan code on a
  // touch panel names a rectangle the config chose, and the rectangle is what holds the label. Section
  // 125 reads that rectangle; this test is why it had to.
  //
  // The Harmony One is the only touch model here, and base slot 17 gives it nine page shapes, so the
  // rectangle a scan code stands for is per screen. `one_config` shows the consequence: its three
  // activity pages bind activities on {50,51,52}, {50,48,49} and {48,49} while all three draw their
  // labels on the same rows. If a code named a row, code 48 would have to name one row on page 46 and
  // a different one on page 47, and the same for 49. So the hit map is what a One needs, and no
  // amount of comparing pages substitutes for it.
  const c = parse(load('one_config') as Uint8Array);
  const perPage = new Map<number, Set<number>>();
  for (const one of activityBindings(c)) {
    const seen = perPage.get(one.page) ?? new Set<number>();
    seen.add(one.scan);
    perPage.set(one.page, seen);
  }
  assert.equal(perPage.size, 3, 'three activity pages');
  const sets = [...perPage.values()].map((one) => [...one].sort((a, b) => a - b).join(','));
  assert.deepEqual(sets.sort(), ['48,49', '48,49,50', '50,51,52']);
  // The contradiction itself, which used to be a `rows.size > 0` over every page's rows collapsed into
  // one set: that says the pages draw text and nothing about the map the test is named for.
  //
  // Two of the three pages draw text on **exactly the same rows** and bind **different** scan sets, so
  // the rows cannot say which codes are bound. And scan 50 is bound on both of those, first in
  // ascending order on one and last on the other, which is what kills the rule that reads a page's
  // k-th key onto its k-th row: same rows, same code, different position.
  const rowsOf = (page: number): number[] => [...new Set(screenStrings(c)
    .filter((one) => one.program === modePages(c)[page]?.program && one.text.trim().length > 0)
    .map((one) => one.y))].sort((a, b) => a - b);
  const same = [...perPage.keys()].filter((page) => rowsOf(page).join(',') === rowsOf(45).join(','));
  assert.deepEqual(same.sort((a, b) => a - b), [45, 46], 'two pages draw identical rows');
  assert.deepEqual(rowsOf(45), [18, 57, 111, 165, 202], 'and this is where they draw them');
  const ascending = (page: number): number[] => [...(perPage.get(page) ?? [])].sort((a, b) => a - b);
  assert.notDeepEqual(ascending(45), ascending(46), 'while binding different codes');
  assert.equal(ascending(45).indexOf(50), 0, 'scan 50 is first on one of them');
  assert.equal(ascending(46).indexOf(50), 2, 'and last on the other');
});

/** Letters and digits only, since one encoding writes a space where the other writes an underscore. */
function plain(text: string): string {
  return text.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
}

test('every device in the corpus has a name, and most of them are stated rather than read off a screen',
  skipWithoutLab(), () => {
    // Section 126. The count is not the interesting column: the **source** is, because the three
    // routes are not equally strong and a regression can hold the total while moving work from base
    // slot 0's ASCII to a title decoded out of glyph pixels.
    let named = 0;
    let total = 0;
    const perSource = new Map<string, number>();
    const perArchitecture = new Map<number, { named: number; total: number }>();
    for (const [name] of INVENTORY) {
      const data = require_(name);
      const c = parse(data);
      const rows = devices(c);
      if (rows.length === 0) continue;
      named += rows.filter((one) => one.name !== undefined).length;
      total += rows.length;
      for (const one of rows) {
        if (one.source === undefined) continue;
        perSource.set(one.source, (perSource.get(one.source) ?? 0) + 1);
      }
      // A device is an infrared group, so the groups are exactly `0` to `count - 1` and each is one
      // device. A reader that dropped an empty group would still pass every count above.
      assert.deepEqual(rows.map((one) => one.group), [...rows.keys()], `${name}: one device per group`);
      const distinct = new Set(rows.map((one) => one.name));
      assert.equal(distinct.size, rows.length, `${name}: no two devices share a name`);
      const seen = perArchitecture.get(c.architecture as number) ?? { named: 0, total: 0 };
      seen.named += rows.filter((one) => one.name !== undefined).length;
      seen.total += rows.length;
      perArchitecture.set(c.architecture as number, seen);
    }
    assert.equal(total, 63, 'every device in the corpus, which is the same figure `make devices` prints');
    assert.equal(named, total, `every device is named: ${named} of ${total}`);
    for (const architecture of [8, 9, 12, 14]) {
      const here = perArchitecture.get(architecture) as { named: number; total: number };
      assert.equal(here.named, here.total, `arch ${architecture} names every device`);
    }
    // The ranking, asserted rather than described: the screen is the exception and stays one.
    const stated = perSource.get('names') ?? 0;
    assert.ok(stated / total > 0.8, `most names are stated: ${stated} of ${total}`);
    assert.ok((perSource.get('screen') ?? 0) <= 3, 'and the screen route stays a last resort');
  });

test('a device label is drawn on the screen as well, which is two encodings of one string',
  skipWithoutLab(), () => {
    // The independent closure for section 126's first route. A device's label comes out of base slot
    // 0 as ASCII and the config also **draws** it, out of base slot 7's glyph pixels through a
    // per config code table, and the two paths share no code at all. Every label the reader ties to
    // an infrared group turns up in the screen text, 53 of 55 exactly and 2 as a prefix, because a
    // menu truncates a long name to the width it has.
    let exact = 0;
    let truncated = 0;
    for (const [name] of INVENTORY) {
      const data = require_(name);
      const c = parse(data);
      const drawn = new Set<string>();
      for (const one of screenStrings(c, characterMap(c))) {
        if (one.text.trim().length > 1) drawn.add(plain(one.text));
      }
      const joined = [...drawn].join('|');
      for (const device of devices(c)) {
        if (device.source !== 'names' || device.name === undefined) continue;
        const label = plain(device.name);
        if (joined.includes(label)) exact += 1;
        else if ([...drawn].some((one) => one.length >= 6 && label.startsWith(one))) truncated += 1;
        else assert.fail(`${name}: a device label nothing draws`);
      }
    }
    assert.equal(exact, 53, 'the labels the drawn name check agrees on');
    assert.ok(truncated <= 2, `and the screen truncates few of them, got ${truncated}`);
  });

test('on arch 9 and arch 14 the device names its own mode, and the pairing is what agrees',
  skipWithoutLab(), () => {
    // The second closure, and the control that makes the first one worth having. Route one pairs an
    // ASCII label with an infrared group through the variable's transitions; on arch 9 and arch 14 the
    // device's own mode draws that label as its title, and the two agree 17 times out of 17. Shifting
    // the pairing to the next group breaks every one of them, so the agreement is about **which**
    // group and not about the label existing.
    //
    // Arch 8 and arch 12 are the reason this route is not the reader's first: they draw a command
    // name at the top of a device mode and no title at all, 1 of 31 and 0 of 7.
    let agree = 0;
    let shifted = 0;
    let shiftable = 0;
    for (const [name] of INVENTORY) {
      const data = require_(name);
      const c = parse(data);
      if (c.architecture !== 9 && c.architecture !== 14) continue;
      const titles = deviceModeTitles(c);
      const rows = devices(c);
      const says = (group: number, label: string): boolean =>
        [...(titles.get(group) ?? [])].some((one) => plain(one) === plain(label));
      for (const device of rows) {
        if (device.source !== 'names' || device.name === undefined || device.group === undefined) continue;
        if (says(device.group, device.name)) agree += 1;
        else assert.fail(`${name}: group ${device.group} does not say its own name`);
        // A config with one device cannot be shifted onto anything but itself.
        if (rows.length < 2) continue;
        shiftable += 1;
        if (!says((device.group + 1) % rows.length, device.name)) shifted += 1;
      }
    }
    assert.equal(agree, 17, `devices where the two routes agree, got ${agree}`);
    assert.equal(shifted, shiftable, 'and every shifted pairing breaks');
  });

test('a device variable ends in a word and a config variable ends in a number', skipWithoutLab(), () => {
  // The discriminator section 126 rests on, asserted both ways. `TV_Power_2` belongs to a device and
  // `CurrentActivityState_0_4` belongs to the config, and what separates them is that no property is
  // spelled as a number. The negative matters more than the positive here: reading a global as a
  // device would invent a device with no infrared group and then let elimination pair it with a real
  // one.
  let checked = 0;
  for (const [name] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    const belong = new Set(deviceVariables(c).map((one) => one.index));
    for (const variable of stateVariables(c)) {
      if (variable.name.startsWith(ACTIVITY_STATE_NAME) || variable.label === 'CurrentLocation') {
        assert.ok(!belong.has(variable.index), `${name}: ${variable.label} is not a device's`);
        checked += 1;
      }
    }
    for (const one of deviceVariables(c)) {
      assert.ok(one.device.length > 0, `${name}: a device label of nothing`);
      assert.ok(!/^[0-9]+$/.test(one.property), `${name}: ${one.property} reads as a qualifier`);
    }
  }
  assert.equal(checked, 30, `global variables, got ${checked}`);
});

test('an action list that sends a code is walked into, not only looked at', skipWithoutLab(), () => {
  // A bug this test exists because of. `infraredGroupsPerList` first memoised a nested walk, and a
  // nested walk stops at whatever the outer one had visited, so its answer is only right in that
  // context. Nothing failed on arch 8, 9 or 12, whose lists carry `0x7D` directly. Arch 14 emits
  // `{0x7F, 0x7D, 0x7C}`, where the send sits in the list the first instruction names, so every arch
  // 14 device lost its name at once. The property that catches it: a list reaching a group through
  // `0x7F` exists in the map, in every container that has one.
  let delegating = 0;
  for (const [name] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    const sent = infraredGroupsPerList(c);
    const lists = c.actionLists() ?? [];
    lists.forEach((list, index) => {
      const direct = list.some((one) => one.opcode === 0x7d);
      const names = list.some((one) => one.opcode === ACTION_LIST_INDEX_OPCODE);
      if (direct || !names) return;
      const reached = sent.get(index);
      if (reached === undefined) return;
      delegating += 1;
      assert.ok(reached.size > 0, `${name}: list ${index} is in the map with nothing in it`);
    });
  }
  assert.equal(delegating, 3021, `delegating lists, got ${delegating}`);
});

test('an activity drives one to three of the config\'s own devices', skipWithoutLab(), () => {
  // Section 126's last hop, and what an interface shows next to an activity's name. The devices are
  // the ones the base slot 9 set it installs sends to, so the closure is that they are devices: an
  // infrared group outside the table would mean the set was read wrong, and a set that sends to none
  // would mean the activity does nothing.
  let checked = 0;
  for (const [name] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    const known = devices(c).length;
    if (known === 0) continue;
    for (const one of activities(c)) {
      assert.ok(one.devices.length >= 1, `${name}: activity ${one.activity} drives nothing`);
      assert.ok(one.devices.length <= 3, `${name}: activity ${one.activity} drives too many`);
      for (const group of one.devices) {
        assert.ok(group < known, `${name}: activity ${one.activity} names group ${group}`);
      }
      assert.ok(one.set >= 0, `${name}: activity ${one.activity} installs no key map`);
      checked += 1;
    }
  }
  assert.equal(checked, 50, `activities, got ${checked}`);
});

test('every button that sends a code sends it on the press, and every code exists',
  skipWithoutLab(), () => {
    // Two properties of the button map, both corpus wide. Every code sending binding is event type
    // 0x80: nothing here sends a code on release or on repeat, which an interface would otherwise have
    // to allow for. And every operand names a record its group actually has, which is the bounds check
    // that says the group and the index have not been read the wrong way round.
    let bindings = 0;
    let macros = 0;
    let fromPages = 0;
    let fromSets = 0;
    let handlers = 0;
    for (const [name] of INVENTORY) {
      const data = require_(name);
      const c = parse(data);
      const sizes = devices(c).map((one) => one.codes);
      if (sizes.length === 0) continue;
      for (const key of keyCodes(c)) {
        // A press, or one of the handler entries a base slot 9 set carries instead of keys. Never a
        // release and never a repeat, which is the half of this that would change what an interface
        // has to allow for.
        if (key.event !== KEY_EVENT_PRESS) {
          assert.equal(key.event, 0, `${name}: ${key.where} ${key.index} sends on a release or repeat`);
          assert.equal(key.where, 'set', `${name}: a page binding with no event type sends a code`);
          assert.ok([1, 2, 5].includes(key.tag), `${name}: unexpected handler tag ${key.tag}`);
          handlers += 1;
        }
        assert.ok(key.codes.length >= 1);
        if (key.codes.length > 1) macros += 1;
        if (key.where === 'page') fromPages += 1; else fromSets += 1;
        for (const code of key.codes) {
          const size = sizes[code.group];
          assert.ok(size !== undefined, `${name}: code names group ${code.group}`);
          assert.ok(code.code < (size as number),
            `${name}: group ${code.group} has ${size} codes, not ${code.code + 1}`);
        }
        bindings += 1;
      }
    }
    assert.equal(bindings, 4448, 'every key binding in the corpus');
    assert.equal(macros, 88, 'of those, the macros: more than one code in an order that matters');
    // **Both kinds of list are covered**, which they were not at first: the hard keys of an activity
    // are in its base slot 9 set and in no mode page, so a view built on pages alone showed every
    // soft key and no volume key. Asserted as a count of each rather than a total.
    assert.equal(fromPages, 3106, 'the bindings that come from a mode page');
    assert.equal(fromSets, 1342, 'and the ones that come from a base slot 9 set');
    assert.equal(handlers, 17, 'and the handler entries that send are a known, small set');
  });

test('the codes of a list are kept in the order it sends them', skipWithoutLab(), () => {
  // A macro is an ordered thing: a start sequence that powers a device on and then switches its input
  // is not the same as the reverse. So the reader hands back an array and not a set, and this is the
  // test that fails if somebody makes it a set again, which would pass every count above.
  let ordered = 0;
  for (const [name] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    for (const [, codes] of infraredCodesPerList(c)) {
      if (codes.length < 2) continue;
      const keys = codes.map((one) => `${one.group}:${one.code}`);
      // A repeated code, or two codes in an order that sorting would change, is only representable
      // in a list. One of the two holds for most macros in the corpus.
      const sorted = [...keys].sort();
      if (new Set(keys).size !== keys.length || keys.join() !== sorted.join()) ordered += 1;
    }
    // The reduction to groups is the same walk, so it cannot disagree about which devices are reached.
    const groups = infraredGroupsPerList(c);
    for (const [index, codes] of infraredCodesPerList(c)) {
      assert.deepEqual([...(groups.get(index) ?? [])].sort(),
        [...new Set(codes.map((one) => one.group))].sort(), `${name}: list ${index}`);
    }
  }
  assert.equal(ordered, 169, `macros where order is visible, got ${ordered}`);
});

test('the composed inventory says the same as the readers it composes', skipWithoutLab(), () => {
  proves(2, ['harmony-one', 'harmony-600', 'harmony-650', 'harmony-525', 'harmony-885']);
  // `inventory` exists so that an application does not assemble this itself, section 126, so the one
  // thing it must not do is answer differently.
  let checked = 0;
  for (const [name] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    const whole = inventory(c);
    assert.equal(whole.architecture, c.architecture, name);
    assert.equal(whole.builtAt, c.builtAt, name);
    assert.equal(whole.idle, idleActivityValue(c), name);
    assert.deepEqual(whole.devices.map((one) => one.name), devices(c).map((one) => one.name), name);
    assert.deepEqual(whole.activities.map((one) => one.activity),
      activityNames(c).map((one) => one.activity), name);
    if (whole.devices.length > 0) checked += 1;
  }
  assert.equal(checked, 15, `containers, got ${checked}`);
});

test('a screen key and a keypad key never share a scan code', skipWithoutLab(), () => {
  // Section 128's founding measurement, and the reason `softKeyScans` is derived rather than tabulated:
  // a mode page's tagged list belongs to a screen and a base slot 9 set belongs to a running activity,
  // so the two populations should not overlap, and they do not. One scan on arch 8 is the only
  // exception in the corpus. The census itself is asserted because a wrong entry would silently stop a
  // key being labelled, and the arch 9 set is the one narrowed independently in the silhouette.
  const census = new Map<number, { soft: Set<number>; hard: Set<number>; shared: Set<number> }>();
  for (const [name] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    if (c.architecture === undefined) continue;
    const seen = census.get(c.architecture)
      ?? { soft: new Set<number>(), hard: new Set<number>(), shared: new Set<number>() };
    for (const scan of softKeyScans(c)) seen.soft.add(scan);
    for (const key of keyCodes(c)) if (key.where === 'set') seen.hard.add(key.scan);
    census.set(c.architecture, seen);
  }
  // How many keypad scans each architecture binds through a base slot 9 set. Measured, and stated
  // here rather than in the loop so the four numbers sit together where a fifth architecture would
  // have to be added deliberately.
  //
  // The first version of this table had the four values in the wrong order, because they were read off
  // a map whose insertion order is which container came first rather than the architecture. It failed
  // immediately, which is the argument for an exact count in one line: a floor of 20 could not have
  // told a right table from a shuffled one.
  const KEYPAD_SCANS: Record<number, number> = { 8: 42, 9: 39, 12: 37, 14: 41 };
  let shared = 0;
  for (const [architecture, seen] of census) {
    for (const scan of seen.soft) if (seen.hard.has(scan)) shared += 1;
    // Exact per architecture, not a floor of 20: 42 on arch 8 (Harmony 880 and 885), 39 on arch 9
    // (Harmony 525), 37 on arch 12 (Harmony One) and 41 on arch 14 (Harmony 600 and 700). A floor at
    // 20 would have absorbed half the keypad of any of them.
    assert.equal(seen.hard.size, KEYPAD_SCANS[architecture],
      `arch ${architecture} binds ${seen.hard.size} keypad keys`);
  }
  assert.equal(shared, 1, 'exactly one scan is bound both ways anywhere in the corpus');
  const soft = (architecture: number): number[] => [...(census.get(architecture)?.soft ?? [])]
    .sort((a, b) => a - b);
  assert.deepEqual(soft(8), [5, 6, 7, 8, 44, 45, 46, 48]);
  assert.deepEqual(soft(9), [22, 30, 31, 38, 39], 'the four the 525 silhouette narrows to, plus one');
  assert.deepEqual(soft(12), [43, 44, 48, 49, 50, 51, 52, 53], 'the touch codes of section 125');
  assert.deepEqual(soft(14), [2, 8, 9, 34]);
  // The set is per architecture and not per config, which is what makes it a property of the hardware
  // rather than of a generator's mood: six arch 8 configs agree exactly, four arch 12 ones do, three
  // arch 14 ones do. **Arch 9 is the exception and it is an addition, not a disagreement**: one 525
  // config binds a fifth, scan 22, which is column 6 of the group above scan 30, so it is a key in the
  // same column as two of the four rather than somewhere else entirely.
  const perConfig = new Map<number, Set<string>>();
  for (const [name] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    if (c.architecture === undefined) continue;
    const seen = perConfig.get(c.architecture) ?? new Set<string>();
    seen.add(softKeyScans(c).join(','));
    perConfig.set(c.architecture, seen);
  }
  assert.equal(perConfig.get(8)?.size, 1, 'every arch 8 config labels the same keys');
  assert.equal(perConfig.get(12)?.size, 1, 'and every arch 12 one');
  assert.equal(perConfig.get(14)?.size, 1, 'and every arch 14 one');
  assert.equal(perConfig.get(9)?.size, 2, 'while the two 525 configs differ by that one scan');
});

test('a Harmony One labels its soft keys from the hit map, and by the nearest region not the first',
  skipUnless('one_config'), () => {
    // The stated route, and the control that matters: `touchOwner` is the firmware's rule, the first
    // rectangle containing the point, which is right for a touch and wrong for a label. A label's x is
    // where its first glyph starts, so a long string in the right hand column starts inside the left
    // hand rectangle where the two overlap. If this test stops finding those cases, the labels have
    // silently moved to the wrong keys.
    const c = parse(load('one_config') as Uint8Array);
    const labels = keyLabels(c);
    const bindings = keyCodes(c).filter((key) => key.where === 'page');
    const named = bindings.filter((key) => labels.get(`${key.index}:${key.scan}`) !== undefined);
    assert.ok(named.length / bindings.length > 0.95,
      `${named.length} of ${bindings.length} soft keys are labelled`);

    // The cases the two rules disagree about: a label whose start point is inside two rectangles.
    const pages = modePages(c);
    const drawn = screenStrings(c, characterMap(c));
    let overlapping = 0;
    for (const page of pages) {
      const areas = touchPageOf(c, page)?.areas ?? [];
      for (const one of drawn) {
        if (one.program !== page.program || one.text.trim().length === 0) continue;
        const containing = areas.filter((area) => touchOwner([area], one.x, one.y) !== undefined);
        if (containing.length > 1) overlapping += 1;
      }
    }
    assert.equal(overlapping, 544, 'labels whose start point is inside two rectangles, where the floor said seven');
  });

test('the labels agree with the activity names derived a different way', skipWithoutLab(), () => {
  // The calibration for both routes, and the only one there is: section 121's chain names an activity
  // from the modes it enters, which uses no geometry at all, so wherever it and a drawn label both have
  // an opinion about the same key they must agree. 62 of 63 do, on all four architectures.
  //
  // **The exception is recorded rather than worked around**: `arch8_config_885` draws a "1 OF 2" page
  // indicator in the bottom row's continuation slot, so that row's label carries it. Nothing in the
  // config says which lines are chrome, and a rule that guessed would be worse than a stated exception.
  let agree = 0;
  const disagreed: string[] = [];
  const perSource = new Map<string, number>();
  for (const [name] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    const labels = keyLabels(c);
    for (const activity of activityNames(c)) {
      if (activity.name === undefined) continue;
      for (const scan of activity.scans) {
        const label = labels.get(`${activity.page}:${scan}`);
        if (label === undefined) continue;
        if (label.text === activity.name) {
          agree += 1;
          perSource.set(label.source, (perSource.get(label.source) ?? 0) + 1);
        } else {
          disagreed.push(`${name} page ${activity.page} scan ${scan} by ${label.source}`);
        }
      }
    }
  }
  assert.equal(agree, 62, `${agree} keys agree`);
  assert.deepEqual(disagreed, ['arch8_config_885 page 40 scan 44 by row'], 'the known exception, alone');
  // And both routes are calibrated, not just the stated one.
  // Exact, and the two now close on the total: 11 keys are named through the hit map and 51 through
  // the screen rows, and 11 plus 51 is the 62 asserted above. So a route quietly answering for the
  // other one cannot pass, which is what the two floors of 8 and 45 allowed.
  assert.equal(perSource.get('touch'), 11, 'keys named through the hit map');
  assert.equal(perSource.get('row'), 51, 'and through the screen rows');
  assert.equal((perSource.get('touch') ?? 0) + (perSource.get('row') ?? 0), agree,
    'the two routes account for every agreeing key');
});

test('a row with two items has two keys that do different things', skipWithoutLab(), () => {
  // The structural closure behind `SCREEN_ROWS`, and it is independent of every label text: if a row
  // really is a place on the screen with a key at each end, then a row drawing two items must have its
  // two keys bound to different action lists, and a row drawing one must be able to have them bound to
  // the same one. Every two item row in the corpus has keys that differ, with no exception anywhere.
  let twoItems = 0;
  let twoItemsSame = 0;
  let oneItemSame = 0;
  for (const [name] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    const rows = SCREEN_ROWS[c.architecture ?? -1];
    if (rows === undefined) continue;
    const lists = c.actionLists() ?? [];
    const labels = keyLabels(c);
    modePages(c).forEach((page, index) => {
      const bound = new Map<number, number>();
      for (const entry of taggedList(c, page.list)?.entries ?? []) {
        if (entry.opcode === ACTION_LIST_INDEX_OPCODE) bound.set(entry.tag & 0x3f, entry.operand);
      }
      for (const row of rows) {
        const left = bound.get(row.left);
        const right = bound.get(row.right);
        if (left === undefined || right === undefined) continue;
        const first = labels.get(`${index}:${row.left}`);
        const second = labels.get(`${index}:${row.right}`);
        if (first === undefined || second === undefined) continue;
        const sameList = JSON.stringify(lists[left]) === JSON.stringify(lists[right]);
        if (first.text === second.text) {
          if (sameList) oneItemSame += 1;
        } else {
          twoItems += 1;
          if (sameList) twoItemsSame += 1;
        }
      }
    });
  }
  // 1989 until the top row of a Harmony 600, 650 or 700 had its band start at y 23 rather than 29, which
  // brought two rows' first lines in.
  assert.equal(twoItems, 1991, `${twoItems} rows draw two items`);
  assert.equal(twoItemsSame, 0, 'two items always mean two different actions');
  assert.equal(oneItemSame, 82, 'rows where one item means one action');
});

test('on a Harmony 600, 650 or 700 the top left screen key is scan 8 and takes the left hand label',
  skipUnless(...ARCH14_22_FAMILY.full), () => {
  // Which of the top row's two keys is the left one, held by the drawing and not by the row table. A left
  // hand label starts at x 3 and a right hand one ends at x 125, `reference/architectures/harmony-600-650-700/
  // compiler.md`. So a page that binds one of the top row's keys to an action list and not the other says
  // which side that key is on: binding scan 8 alone, every label in the top row starts at x 3; binding
  // scan 2 alone, a label stands off the left edge, which is that key's, while the left edge holds a page
  // switch bound another way ("Commands", "Favorite Channels"). Then, on every top row drawing two labels,
  // the one `keyLabels` gives scan 8 must be the one drawn at the left edge.
  //
  // The table read the row the other way round, `left: 2, right: 8`<!--superseded-->, until a Harmony 650 page put a power on
  // command under "Power Off". Nothing caught it: the structural closure above compares a row's two keys
  // without asking which is which, and the activity calibration reads centred labels that belong to both.
  // With the old table this test fails on the first compile it reads. The band is held as well: a
  // two line label in the top row starts at y 25, and the old band, from 29, lost its first line.
  const TOP = SCREEN_ROWS[14]![0]!;
  let eightAlone = 0;
  let eightAloneLeft = 0;
  let twoAlone = 0;
  let twoAloneOffTheEdge = 0;
  let twoItems = 0;
  let twoLines = 0;
  for (const name of ARCH14_22_FAMILY.full) {
    const c = parse(require_(name));
    const labels = keyLabels(c);
    const drawn = screenStrings(c, characterMap(c));
    const scans = pageScans(c);
    modePages(c).forEach((page, index) => {
      const bound = new Set(scans[index]);
      const top = drawn.filter((one) => one.program === page.program && one.text.trim().length > 0
        && one.y >= TOP.from && one.y < TOP.to);
      if (top.length > 0 && bound.has(8) && !bound.has(2)) {
        eightAlone += 1;
        if (top.every((one) => one.x === 3)) eightAloneLeft += 1;
      }
      if (top.length > 0 && bound.has(2) && !bound.has(8)) {
        twoAlone += 1;
        if (top.some((one) => one.x !== 3)) twoAloneOffTheEdge += 1;
      }
      if (!bound.has(8) || !bound.has(2)) return;
      const left = labels.get(`${index}:8`);
      const right = labels.get(`${index}:2`);
      if (left === undefined || right === undefined || left.text === right.text) return;
      twoItems += 1;
      const first = top.filter((one) => one.x === 3).sort((a, b) => a.y - b.y)[0];
      assert.ok(first !== undefined && left.text.startsWith(first.text.trim()),
        `${name} page ${index}: scan 8 is labelled ${JSON.stringify(left.text)}, the left edge draws `
        + `${JSON.stringify(first?.text)}`);
      if (left.text.includes(' ') && first!.y < 29) twoLines += 1;
    });
  }
  assert.equal(eightAlone, 73, 'pages binding scan 8 and not scan 2, with a label in the top row');
  assert.equal(eightAloneLeft, 73, 'every label of them starting at the left edge');
  assert.equal(twoAlone, 11, 'pages binding scan 2 and not scan 8, with a label in the top row');
  assert.equal(twoAloneOffTheEdge, 11, 'each with a label off the left edge');
  assert.equal(twoItems, 1292, 'top rows drawing two labels, scan 8 taking the left hand one on each');
  assert.equal(twoLines, 733, 'of them scan 8 labels on two lines, whose first line the old band lost');
});

// Named keys against bound keys, per architecture. Stated here so the numbers are visible without
// reading the loop, and exact because the unlabelled remainder is the interesting half: 74 of the
// 6988 bindings this population walks, 71 of them on a Harmony One, whose pages can bind a code its
// hit page has a rectangle for and no text in. Section 128 quotes 6989 over its own population,
// which is not this one: the loop below skips a container that states no architecture.
const EXPECTED_LABELLED_KEYS: Record<number, string> = {
  8: '3152/3154',
  9: '231/232',
  12: '2001/2072',
  14: '1530/1530',
};

test('nearly every key a screen labels gets a label, and the misses are a Harmony One\'s',
  skipWithoutLab(), () => {
  // The coverage claim of section 128, as a floor per architecture rather than a corpus total, since a
  // total hides an architecture that stopped working. The unlabelled remainder is 74 keys of 6989, and
  // all but three of them are on a Harmony One, whose pages can bind a code their hit page has a
  // rectangle for and no text in.
  const per = new Map<number, { named: number; total: number }>();
  for (const [name] of INVENTORY) {
    const data = require_(name);
    const c = parse(data);
    if (c.architecture === undefined) continue;
    const labels = keyLabels(c);
    const seen = per.get(c.architecture) ?? { named: 0, total: 0 };
    modePages(c).forEach((page, index) => {
      const bound = new Set((taggedList(c, page.list)?.entries ?? [])
        .filter((entry) => entry.opcode === ACTION_LIST_INDEX_OPCODE)
        .map((entry) => entry.tag & 0x3f));
      for (const scan of bound) {
        seen.total += 1;
        if (labels.has(`${index}:${scan}`)) seen.named += 1;
      }
    });
    per.set(c.architecture, seen);
  }
  // The counts, per architecture, rather than a share above a bound. A share hides which keys are
  // missing and it hid the title too: this test was called `every key a screen labels gets a label`
  // and 74 keys of 6989 have none, so the title was false by construction the day it was written.
  const counted = Object.fromEntries([...per].sort(([a], [b]) => a - b)
    .map(([architecture, seen]) => [architecture, `${seen.named}/${seen.total}`]));
  assert.deepEqual(counted, EXPECTED_LABELLED_KEYS);
  assert.deepEqual([...per.keys()].sort((a, b) => a - b), [8, 9, 12, 14], 'all four architectures');
});

test('a label wrapped onto a second line is one label', skipUnless('one_config'), () => {
  // Two draws inside one rectangle are one key's label over two lines, so they are joined in reading
  // order. Without this a wrapped label reads as whichever line happened to come first.
  const c = parse(load('one_config') as Uint8Array);
  const joined = [...keyLabels(c).values()].filter((label) => label.text.includes(' '));
  assert.equal(joined.length, 27, 'labels that span more than one draw');
  for (const label of joined) assert.ok(label.text.trim() === label.text, 'and they are trimmed');
});

test('base slot 13 starts with the firmware\'s own clock, seeded from the build timestamp',
  skipWithoutLab(), () => {
    // Section 130, and it is the strongest kind of closure this project gets: a field nobody had read
    // turns out to equal a value that is already known from somewhere else, in every sample, with no
    // freedom left over. `first` is the value the variable holds when the config is generated and
    // `second` is its maximum, so the first seven records are second, minute, hour, day, weekday,
    // month and year, and all seven agree with base slot 3's timestamp.
    //
    // The expected values are computed from the date here, not read back from base slot 3's bytes, so
    // the comparison is against the calendar: the day counted from 0 and the weekday from Sunday,
    // section 322, which is how the firmware's calendar counts both. This computed days since 1 January
    // 2000 against the day itself<!--superseded-->, which is the same two numbers on every date in
    // the corpus because the reader was a day early too.
    let agreeing = 0;
    for (const [name] of INVENTORY) {
      const data = require_(name);
      const c = parse(data);
      if (c.builtAt === undefined) continue;
      const records = stateRecords(c);
      if (records === undefined) continue;
      const [date, time] = c.builtAt.split('T') as [string, string];
      const [year, month, day] = date.split('-').map(Number) as [number, number, number];
      const [hour, minute, second] = time.split(':').map(Number) as [number, number, number];
      const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
      const expected: Array<[number, number, number]> = [
        [0, second, 59],
        [1, minute, 59],
        [2, hour, 23],
        [3, day - 1, 30],
        [4, weekday, 6],
        [5, month - 1, 11],
        [6, year - 2000, year - 2000 + 1],
      ];
      for (const [index, value, most] of expected) {
        const record: { first: number; second: number } | undefined = records[index];
        assert.ok(record !== undefined, `${name} has no record ${index}`);
        assert.equal(record.first, value,
          `${name}: record ${index} is ${record.first} where the timestamp says ${value}`);
        assert.equal(record.second, most, `${name}: record ${index} maximum`);
      }
      // And they are firmware owned rather than config owned: base slot 0 names none of them.
      const named = new Set(stateVariables(c).map((one) => one.index));
      for (const [index] of expected) assert.ok(!named.has(index), `${name} names record ${index}`);
      agreeing += 1;
    }
    // Exactly the population, not a floor under it. This read `>= 15` while INVENTORY held 15 rows,
    // so it was equal to "all of them" by coincidence and would have stopped being so the moment a
    // row was added, letting one container skip in silence. Section 137 needed the claim to cover
    // every sample, because what rests on it is that the corpus contains no container where base slot
    // 3 and base slot 13 disagree, and one absent sample is exactly where such a container would hide.
    assert.equal(agreeing, INVENTORY.length,
      `${agreeing} of ${INVENTORY.length} containers were checked, so one skipped silently`);
    // The table is what a caller reads, so it must cover exactly what is proven and no more.
    // The table is what a caller reads, so it must cover exactly what is proven and no more. Thirteen
    // entries since section 138, where the six above the clock are proven by a different argument: they
    // are fixed per architecture and named by nothing. The boundary is asserted in its own test below.
    assert.deepEqual(Object.keys(FIRMWARE_STATE_VARIABLES),
      ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']);
    assert.equal(FIRMWARE_STATE_VARIABLE_MAX, 12);
  });

test('the firmware owns 0 to 12 on every architecture, and the six above the clock are per architecture',
  skipUnless(...INVENTORY.map(([name]) => name)), () => {
    // Section 138. The clock's own seven are proven by equalling base slot 3's timestamp, which says
    // nothing about 7 to 12. Those rest on two things instead: within one architecture every container
    // states the identical `first` and `second`, and no container names any of them through base slot 0.
    // A config author has no freedom there, which is what "the firmware owns it" means operationally.
    const perArch = new Map<string, Set<string>>();
    let checked = 0;
    for (const [name] of INVENTORY) {
      const c = parse(load(name) as Uint8Array);
      const records = stateRecords(c);
      assert.ok(records !== undefined, `${name} has no base slot 13`);
      const table = stateTable(c);
      assert.ok(table !== undefined, `${name} has no base slot 13 table`);
      // Every index this claim covers has to be in the narrow block, or `0x108 + index` is not its
      // address and the firmware reads two bytes where the table states one.
      assert.ok(table.narrow > FIRMWARE_STATE_VARIABLE_MAX,
        `${name} declares ${table.narrow} narrow variables, so index ` +
        `${FIRMWARE_STATE_VARIABLE_MAX} is wide and the address arithmetic differs`);
      const named = new Set(stateVariables(c).map((one) => one.index));
      for (let index = 0; index <= FIRMWARE_STATE_VARIABLE_MAX; index += 1) {
        const record = records[index];
        assert.ok(record !== undefined, `${name} has no record ${index}`);
        assert.ok(!named.has(index), `${name} names firmware variable ${index}`);
      }
      // Only 7 to 12: the clock's values move with the build timestamp by design, so they are
      // deliberately outside this comparison.
      for (let index = 7; index <= FIRMWARE_STATE_VARIABLE_MAX; index += 1) {
        const record = records[index] as { first: number; second: number };
        const key = `${c.architecture}/${index}`;
        if (!perArch.has(key)) perArch.set(key, new Set());
        perArch.get(key)?.add(`${record.first}/${record.second}`);
      }
      checked += 1;
    }
    assert.equal(checked, INVENTORY.length);
    for (const [key, values] of perArch) {
      assert.equal(values.size, 1,
        `${key} takes ${values.size} values across its architecture (${[...values].join(', ')}), so it ` +
        'is not a firmware constant');
    }
    // And the boundary is measured rather than chosen: index 13 is where a config starts naming one, on
    // arch 9 only, section 284; elsewhere nothing below 18 is named and the next test says why.
    const namesThirteen = [...INVENTORY].filter(([name]) => {
      const c = parse(load(name) as Uint8Array);
      return c.architecture === 9
        && new Set(stateVariables(c).map((one) => one.index)).has(FIRMWARE_STATE_VARIABLE_MAX + 1);
    });
    assert.ok(namesThirteen.length > 0,
      'no arch 9 container names variable 13, so its block may reach further than 12 and this test ' +
      'would not notice: arch 9\'s half of the boundary rests on that name being visible');

    // The closure, and the reason to believe the meanings rather than only the fixedness: section 111
    // measured these four bytes on a connected Harmony One and section 103 read their level counts out
    // of the firmware, neither of them looking at base slot 13. Four levels wants a maximum of 3 and
    // eight levels wants 7.
    const one = parse(load('one_config') as Uint8Array);
    const records = stateRecords(one) as Array<{ first: number; second: number }>;
    assert.equal(records[8]?.second, 3, 'the display light band has four levels, section 103');
    assert.equal(records[9]?.second, 7, 'the battery gauge has eight levels, section 111');
    // The values section 111 read off the remote have to fit inside the maxima the config states, and
    // the battery sat exactly at its own, which is what a charging remote reads.
    for (const [index, measured] of [[8, 1], [9, 7], [10, 3], [11, 20]] as const) {
      const record = records[index] as { second: number };
      assert.ok(measured <= record.second,
        `section 111 measured ${measured} at 0x${(0x108 + index).toString(16)} where the config's ` +
        `maximum is ${record.second}`);
    }
  });

/** The 22 containers of section 284's table; the lab's other readable ones agree and are not listed. */
const FIRMWARE_BLOCK_POPULATION: Readonly<Record<number, readonly string[]>> = {
  8: ['arch8_config_880', 'arch8_config_885', 'arch8_config_a', 'arch8_config_b', 'arch8_config_c',
    'arch8_config_d'],
  9: ['h525_config', 'h525_config_2', 'h525_safemode_ahcm'],
  12: ['one34_region2', 'one_config', 'one_config_unprogrammed', 'one_safemode', 'one_spare_after_sync',
    'one_spare_before_sync'],
  14: ['h600_config', 'h600_safemode_gspm', 'h650_config_region', 'h650_safemode_gspm', 'h700_config',
    'h700_config_2', 'h700_gspm'],
};

test('the firmware owns 0 to 17 on arch 8, 12 and 14, and 0 to 12 on arch 9',
  skipUnless(...Object.values(FIRMWARE_BLOCK_POPULATION).flat()), () => {
    // Section 284. Section 138 cut the block at 12 because index 13 varies and is named on arch 9, and
    // read that as every architecture's boundary. Measured per architecture instead: on 8, 12 and 14
    // indices 13 to 17 state one `first` and `second` in every container, safe mode ones included, and
    // no container names one, while 18 varies on all three. The one exception is 14 on arch 12, where
    // the two safe mode containers state their own pair, which is still no freedom for a config.
    const pairs = new Map<string, Set<string>>();
    const namedPerContainer = new Map<string, number[]>();
    for (const [arch, names] of Object.entries(FIRMWARE_BLOCK_POPULATION)) {
      for (const name of names) {
        const c = parse(require_(name));
        assert.equal(c.architecture, Number(arch), `${name} is arch ${arch}`);
        const records = stateRecords(c) as Array<{ first: number; second: number }>;
        const named = stateVariables(c).map((one) => one.index);
        const kind = /safemode|region2|_gspm$/.test(name) ? 'safe' : 'user';
        for (let index = 13; index <= 18; index += 1) {
          // The Harmony 525's safe mode container holds sixteen variables, so it has no 16 to 18; any other
          // container short of 18 records fails here rather than passing on what it lacks.
          if (records[index] === undefined && name === 'h525_safemode_ahcm') continue;
          assert.ok(records[index] !== undefined, `${name} has no record ${index}`);
          const key = `${arch}/${index}/${index === 14 && arch === '12' ? kind : 'any'}`;
          if (!pairs.has(key)) pairs.set(key, new Set());
          pairs.get(key)?.add(`${records[index]?.first}/${records[index]?.second}`);
        }
        const namedInBlock = named.filter((index) => index >= 13 && index <= 17).sort((a, b) => a - b);
        namedPerContainer.set(name, namedInBlock);
        if (arch !== '9') {
          assert.deepEqual(named.filter((index) => index <= 17), [], `${name} names part of 0 to 17`);
        }
      }
    }
    for (const arch of ['8', '12', '14']) {
      for (let index = 13; index <= 17; index += 1) {
        for (const [key, values] of pairs) {
          if (!key.startsWith(`${arch}/${index}/`)) continue;
          assert.equal(values.size, 1, `${key} takes ${[...values].join(', ')}`);
        }
      }
    }
    // 18 varies on all three: four pairs on arch 8 and three on arch 12 and on arch 14.
    assert.deepEqual(['8', '12', '14'].map((arch) => pairs.get(`${arch}/18/any`)?.size), [4, 3, 3]);
    // On arch 9 it is naming that carries the boundary, not fixedness, since 13 is 0/0 in both user
    // configurations: both name some of 13 to 17 and the safe mode container names 14.
    assert.deepEqual(['h525_config', 'h525_config_2', 'h525_safemode_ahcm'].map((n) => namedPerContainer.get(n)),
      [[13, 15, 16, 17], [13, 15, 17], [14]]);
    // The rail follows, and an architecture nothing measured gets the widest block. Arch 16 (Harmony 300
    // and 350) is the firmware's reading alone, `tests/firmware/test_firmware_state_block.py` and
    // `tests/harmony_300_350/test_harmony_350_clock.py`; its configurations are outside this population.
    assert.deepEqual(FIRMWARE_STATE_VARIABLE_MAX_BY_ARCHITECTURE, { 8: 17, 9: 12, 12: 17, 14: 17, 16: 17 });
    assert.deepEqual([8, 9, 12, 14, 16, 10, undefined].map(firmwareStateVariableMax), [17, 12, 17, 17, 17, 17, 17]);
  });

test('a page binds more keys than it sends codes with, which is why pageScans exists',
  skipWithoutLab(), () => {
    // The guard on a bug that has now been made twice: `keyCodes` reports a binding that ends in an
    // infrared code, so anything asking "what does this page bind" through it silently drops the keys
    // that start an activity or open a menu. Every activity page in the corpus is such a page, so the
    // difference is not a detail: it is exactly the pages a person looks for.
    let pages = 0;
    let extra = 0;
    for (const [name] of INVENTORY) {
      const data = require_(name);
      const c = parse(data);
      const scans = pageScans(c);
      const sending = new Map<number, Set<number>>();
      for (const key of keyCodes(c)) {
        if (key.where !== 'page') continue;
        const seen = sending.get(key.index) ?? new Set<number>();
        seen.add(key.scan);
        sending.set(key.index, seen);
      }
      scans.forEach((bound, index) => {
        const sends = sending.get(index) ?? new Set<number>();
        for (const scan of sends) {
          assert.ok(bound.includes(scan), `${name} page ${index} sends with scan ${scan} unbound`);
        }
        if (bound.length === 0) return;
        pages += 1;
        extra += bound.length - sends.size;
      });
      // And the activity pages are in the second population and not the first.
      for (const activity of activityNames(c)) {
        const bound = scans[activity.page] ?? [];
        for (const scan of activity.scans) {
          assert.ok(bound.includes(scan), `${name}: activity scan ${scan} is not bound by its page`);
        }
      }
    }
    assert.equal(pages, 2184, `${pages} pages bind anything`);
    assert.equal(extra, 3882, 'bindings that send no code, which is what makes the two populations differ');
  });

test('a key label names a scan its own page binds, on every architecture', skipWithoutLab(), () => {
  // **The touch route emitted a label for every region holding text and ignored what the page
  // binds**, where the row route has always required it. 292 of `one_config`'s 1103 entries named a
  // scan its page does not bind, 98 in each unprogrammed Harmony One and 97 in the synced one. Inert
  // for the bench, which looks up by bound scan; live for anything that **iterates** the map, which
  // is what a `Map` invites. Section 139.
  //
  // The claim is over every container that states an architecture, not just the Harmony Ones, since
  // the row route satisfying it already is half of what makes this a rule rather than a patch.
  let labels = 0;
  let pages = 0;
  for (const [name] of INVENTORY) {
    const c = parse(require_(name));
    if (c.architecture === undefined) continue;
    const found = keyLabels(c);
    const bound = new Map<number, Set<number>>();
    modePages(c).forEach((page, index) => {
      bound.set(index, new Set(
        (taggedList(c, page.list)?.entries ?? [])
          .filter((entry) => entry.opcode === 0x7f)
          .map((entry) => entry.tag & 0x3f),
      ));
      pages += 1;
    });
    for (const [key] of found) {
      const [index, scan] = key.split(':').map(Number) as [number, number];
      assert.ok(bound.get(index)?.has(scan), `${name} page ${index} labels unbound scan ${scan}`);
      labels += 1;
    }
  }
  // Exact, so the population moves in a diff rather than silently. 585 fewer than before the filter,
  // all of them on the four Harmony Ones: 292, 98, 98 and 97.
  assert.equal(labels, 6914);
  assert.equal(pages, 3321);
});

test('two device labels reaching one infrared group name nobody', skipWithoutLab(), () => {
  // Route one kept the first label and left the second **free**, so route two could then pair it
  // with an unrelated leftover group and hand the result back as `source: 'elimination'`, which
  // reads as a weaker but real answer where the evidence in fact contradicts itself. This is where a
  // wrong device name would reach FreeHarmony. No container in the corpus contests a group, so the
  // case is constructed by aliasing one label onto another's group. Section 139.
  // The uncontested case first, so the refusal is not simply "names nobody, ever".
  assert.deepEqual(
    [...pairLabelsToGroups([{ label: 'a', group: 0 }, { label: 'b', group: 1 }]).named],
    [['a', 0], ['b', 1]],
  );
  // Two variables of one label agreeing is not a contest.
  const agreeing = pairLabelsToGroups([{ label: 'a', group: 0 }, { label: 'a', group: 0 }]);
  assert.deepEqual([...agreeing.named], [['a', 0]]);
  assert.equal(agreeing.contested.size, 0);
  // The contest: both labels lose the group, and the group is marked so the forced pairing in
  // `devices` cannot treat it as merely free. Keeping the first label was the old behaviour.
  const contested = pairLabelsToGroups([{ label: 'a', group: 3 }, { label: 'b', group: 3 }]);
  assert.deepEqual([...contested.named], []);
  assert.deepEqual([...contested.contested], [3]);
  // A third label on an uncontested group still gets it, so one contest does not poison the rest.
  const mixed = pairLabelsToGroups(
    [{ label: 'a', group: 3 }, { label: 'b', group: 3 }, { label: 'c', group: 4 }],
  );
  assert.deepEqual([...mixed.named], [['c', 4]]);

  // And the corpus really does not contain the case, so the fix cannot be hiding behind a container
  // that already had it.
  for (const [name] of INVENTORY) {
    const other = parse(require_(name));
    const groups = devices(other).filter((d) => d.source === 'names').map((d) => d.group);
    assert.equal(new Set(groups).size, groups.length, `${name} already contests a group`);
  }
});

test('an activity whose keys are on two pages is refused, not labelled from one of them',
  skipWithoutLab(), () => {
  // `activityNames` takes the page from the first binding and the scans from all of them, which is
  // sound only because all of an activity's keys are on one page, section 120. That closure was
  // measured and then depended on with nothing stating it: were it to fail, the label would be
  // looked up on one page using scans from another and come back plausible. 0 counterexamples in
  // the corpus, so this states a rule rather than guarding a case that exists. Section 139.
  let activities = 0;
  for (const [name] of INVENTORY) {
    const c = parse(require_(name));
    const perActivity = new Map<number, Set<number>>();
    for (const binding of activityBindings(c)) {
      const pages = perActivity.get(binding.activity) ?? new Set<number>();
      pages.add(binding.page);
      perActivity.set(binding.activity, pages);
    }
    for (const [activity, pages] of perActivity) {
      assert.equal(pages.size, 1, `${name} activity ${activity} spans ${pages.size} pages`);
      activities += 1;
    }
  }
  assert.equal(activities, 50);
});

/**
 * The population for section 151: every user config, derived from the table at the top of this file.
 *
 * Derived rather than written out, because a second list of fifteen names in one file is a second list
 * to keep in step, and `tests/project/test_toolchain.py` compares this one against `lab.USER_CONFIGS`.
 */
const USER_CONFIGS = INVENTORY.map(([name]) => name);

test('a button map belongs to a device, and an activity map is that plus its overrides',
     skipUnless(...USER_CONFIGS), () => {
  // **Section 151, and it exists because a design was got wrong.** FreeHarmony's device page was built
  // to show a keypad per activity, on the strength of every keypad binding here sitting in an activity's
  // map. The measurement was right and the question was wrong: a Harmony has a **device mode**, where
  // the Devices key points the whole keypad at one chosen device, and that is what a page about a device
  // is for. `reference/how-a-harmony-works.md` is the context that was missing.
  //
  // What the corpus does say, once asked properly: for each pair of a device and a scan code, the
  // command that pair sends is the **same in every activity that binds it**, 1096 of 1105 times. So the
  // device's own map is what the activity maps agree on, and an activity map is that plus its own
  // overrides. The nine exceptions are what an override looks like: an amplifier whose input selection
  // differs per activity, and two keys customised inside one.
  let pairs = 0;
  let sameEverywhere = 0;
  let inEveryActivity = 0;
  let inSomeOnly = 0;
  let devices = 0;
  let devicesAgreeing = 0;
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const activityOfSet = new Map(activities(c).map((one) => [one.set, one.activity]));
    // One code only, so the question is "which command", not "which macro". A macro is a key sending
    // several codes in an order that matters and it is a different claim.
    const keys = keyCodes(c).filter((one) =>
      one.event !== 0 && one.where !== 'page' && one.codes.length === 1);

    // Which activities drive each device, from the bindings rather than from the activity record, so
    // the two ends of the comparison below come from different places.
    const driving = new Map<number, Set<number>>();
    for (const key of keys) {
      const group = key.codes[0]!.group;
      driving.set(group, new Set([...(driving.get(group) ?? []), activityOfSet.get(key.index) ?? -1]));
    }

    // Per device and scan: which command, and which activities said so.
    const per = new Map<string, Map<number, Set<number>>>();
    for (const key of keys) {
      const { group, code } = key.codes[0]!;
      const where = `${group}:${key.scan}`;
      const row = per.get(where) ?? new Map<number, Set<number>>();
      row.set(code, new Set([...(row.get(code) ?? []), activityOfSet.get(key.index) ?? -1]));
      per.set(where, row);
    }

    const perDevice = new Map<number, number>();
    for (const [where, row] of per) {
      const group = Number(where.split(':')[0]);
      pairs += 1;
      perDevice.set(group, (perDevice.get(group) ?? 0) + (row.size > 1 ? 1 : 0));
      if (row.size > 1) continue;
      sameEverywhere += 1;
      const said = new Set([...row.values()].flatMap((one) => [...one])).size;
      if (said === driving.get(group)!.size) inEveryActivity += 1;
      else inSomeOnly += 1;
    }
    for (const [, disagreeing] of perDevice) {
      devices += 1;
      if (disagreeing === 0) devicesAgreeing += 1;
    }
  }

  // Exact, per this repository's rule about a corpus total: the population is a literal in this file,
  // so these move only when a reader changes or a sample is added, and then they move in the diff.
  assert.equal(pairs, 1105);
  assert.equal(sameEverywhere, 1096, 'the same command in every activity that binds the pair');
  assert.equal(pairs - sameEverywhere, 9, 'and the overrides, which are the interesting nine');
  assert.equal(inEveryActivity, 970, 'bound in every activity that drives the device');
  assert.equal(inSomeOnly, 126, 'bound in only some of them, which is authoring rather than structure');
  assert.equal(devices, 50);
  assert.equal(devicesAgreeing, 47, 'devices whose every button agrees across the activities');
});

test('a device\'s button is often another device\'s in one of the activities that drive it',
     skipUnless(...USER_CONFIGS), () => {
  // **The half of section 151 that a count of pairs hides**, and it decided the shape of FreeHarmony's
  // writer. The test above asks whether the activities that **bind** a pair agree about its command,
  // which they do 1096 times of 1105. This asks a different question, the one an editor has to answer
  // before it writes: across the activities that **drive the device**, is that button available at all?
  //
  // Often it is not, because a button that works the television while you are watching television and
  // the amplifier while you are listening to music is how a Harmony is set up. So a change to a device's
  // button cannot simply be written into every activity that drives the device: that takes the button off
  // the other device. Nor can it be refused when one activity is in the way, since that blocks most of the
  // keypad. It goes where there is room, and the activities in the way are named rather than touched.
  //
  // The two ends come from different fields: which activities drive a device is the activity's own record
  // through `activities`, and who holds a scan code in an activity is the keypad maps. Same split as the
  // test above, asked per activity instead of per pair.
  let pairs = 0;
  let settled = 0;
  let anotherDeviceSomewhere = 0;
  let unboundSomewhere = 0;
  let both = 0;
  // One remote's first device as well, because a corpus total cannot show how concentrated this is: the
  // figure that matters to somebody editing is what they see on one page.
  const one = { pairs: 0, settled: 0, another: 0, unbound: 0, driving: 0 };
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const acts = activities(c);
    const activityOfSet = new Map(acts.map((a) => [a.set, a.activity]));
    const keys = keyCodes(c).filter((one) =>
      one.event !== 0 && one.where !== 'page' && one.codes.length === 1);

    // Who holds each scan code in each activity, over the whole remote.
    const holder = new Map<number, Map<number, number>>();
    for (const key of keys) {
      const activity = activityOfSet.get(key.index);
      if (activity === undefined) continue;
      const row = holder.get(key.scan) ?? new Map<number, number>();
      row.set(activity, key.codes[0]!.group);
      holder.set(key.scan, row);
    }

    // Every pair of a device and a scan code that device holds somewhere, deduplicated.
    const held = new Set(keys
      .filter((key) => activityOfSet.get(key.index) !== undefined)
      .map((key) => `${key.codes[0]!.group}:${key.scan}`));

    for (const where of held) {
      const [device, scan] = where.split(':').map(Number);
      const driving = acts.filter((a) => a.devices.includes(device!)).map((a) => a.activity);
      const row = holder.get(scan!) ?? new Map<number, number>();
      const elsewhere = driving.filter((a) => row.has(a) && row.get(a) !== device).length;
      const nowhere = driving.filter((a) => !row.has(a)).length;
      pairs += 1;
      if (elsewhere > 0) anotherDeviceSomewhere += 1;
      if (nowhere > 0) unboundSomewhere += 1;
      if (elsewhere > 0 && nowhere > 0) both += 1;
      if (elsewhere === 0 && nowhere === 0) settled += 1;
      if (name === 'one_config' && device === 0) {
        one.pairs += 1;
        one.driving = driving.length;
        if (elsewhere > 0) one.another += 1;
        if (nowhere > 0) one.unbound += 1;
        if (elsewhere === 0 && nowhere === 0) one.settled += 1;
      }
    }
  }

  // Exact, per this repository's rule about a corpus total.
  // The population is the test above's, reached a different way; settled is a button that is this device's in every
  // activity that drives it; another device holds it in at least one of them, or nothing does, and some are both, which
  // is why the three do not sum to the population.
  assert.deepEqual(
    { pairs, settled, anotherDeviceSomewhere, unboundSomewhere, both },
    { pairs: 1105, settled: 973, anotherDeviceSomewhere: 101, unboundSomewhere: 82, both: 51 },
  );

  // The Harmony One's receiver, which is the case that makes the rail necessary rather than tidy: eight
  // activities drive it, and only three of its 35 buttons are its own in all eight.
  assert.deepEqual(one, { pairs: 35, settled: 3, another: 32, unbound: 29, driving: 8 });
});

test('every base slot 9 keypad map that sends a code is an activity\'s',
     skipUnless(...USER_CONFIGS), () => {
  // The other half of section 151, **with its conclusion removed rather than its measurement**. This
  // was titled "so no config here holds a device mode map" until section 271, and every number below
  // is unchanged: what was wrong is that base slot 9 was taken for the whole of the keypad. A device's
  // own map is a base slot 6 mode record's own tagged list, and the test for it is
  // `a device mode map addresses exactly one device` below.
  //
  // So what this still says, and it is worth saying, is that base slot 9 belongs to the activities:
  // every map in it that sends a code is one an activity installs, with no spares.
  let maps = 0;
  let installedByTheConfig = 0;
  let installedByAnActivity = 0;
  let sending = 0;
  let sendingAndNotAnActivity = 0;
  let bindingTheWholeKeypad = 0;
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const sets = handlerSets(c);
    assert.ok(sets !== undefined, `${name}: no keypad maps at all`);
    // `infraredCodesPerList` rather than a walk of our own, and that matters: a first attempt threaded
    // one visited set through the whole recursion, so a list seen on one branch was skipped on every
    // other. That is section 126's defect, which this repository warns about and which only produced
    // the right number here by luck.
    const codes = infraredCodesPerList(c);
    const byAnActivity = new Set(activities(c).map((one) => one.set).filter((one) => one >= 0));
    // Which maps the config installs: `0x1F` with a high byte of `0xFF` selects one, section 120.
    const chosen = new Set<number>();
    for (const list of c.actionLists() ?? []) {
      for (const one of list ?? []) {
        if (one.opcode === 0x1f && (one.operand >> 8) === 0xff) chosen.add(one.operand & 0xff);
      }
    }

    maps += sets.addresses.length;
    installedByTheConfig += chosen.size;
    installedByAnActivity += byAnActivity.size;
    sets.addresses.forEach((address, index) => {
      const entries = taggedList(c, address)?.entries ?? [];
      const emits = entries.some((one) =>
        one.opcode === ACTION_LIST_INDEX_OPCODE && codes.has(one.operand));
      if (emits) {
        sending += 1;
        if (!byAnActivity.has(index)) sendingAndNotAnActivity += 1;
      }
      if (entries.length >= 50) bindingTheWholeKeypad += 1;
    });
  }

  assert.equal(maps, 158);
  assert.equal(installedByTheConfig, 65);
  assert.equal(installedByAnActivity, 50);
  assert.equal(sending, 50, 'exactly as many send a code as an activity installs');
  // **The assertion that carries the claim**, which is now about base slot 9 alone: a map in it that
  // sends a code and that no activity installs would be a slot 9 map belonging to something else.
  assert.equal(sendingAndNotAnActivity, 0);
  // And the counterweight, so the zero above is not read as "there are no other maps": 38 of them bind
  // fifty or more keys, to lists of comparisons, register work and mode entries. That is a menu.
  assert.equal(bindingTheWholeKeypad, 38);
});

test('a device mode map addresses exactly one device, and every device with codes has one',
     skipUnless(...USER_CONFIGS), () => {
  // Section 271. Device mode points the whole keypad at one device, and the map that does it is the
  // device's own base slot 6 mode record: its **own** tagged list is the keypad and its pages are the
  // screen. `deviceModeMaps` picks the mode whose two maps are largest for a device, and the three
  // things asserted here are what make that pick a reading rather than a heuristic: it exists, it is
  // unique, and it sends nothing but its own device.
  let withCodes = 0;
  let mapped = 0;
  let keypad = 0;
  let screen = 0;
  let impure = 0;
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    withCodes += devices(c).filter((one) => one.group !== undefined && one.codes > 0).length;
    const maps = deviceModeMaps(c);
    mapped += maps.length;
    for (const map of maps) {
      keypad += map.keypad.length;
      screen += map.screen.length;
      const groups = new Set(
        [...map.keypad, ...map.screen].flatMap((one) => one.codes.map((sent) => sent.group)),
      );
      // **The assertion that carries the claim**, and it is Logitech's own sentence about the product
      // measured in the file: "after you select a device, the Harmony One controls only that device".
      if (groups.size !== 1 || !groups.has(map.group)) impure += 1;
    }
  }
  assert.equal(withCodes, 62, 'device groups in the corpus with at least one infrared code');
  // 62 of 62, so the one group with none is the Harmony 600 config's third and no map could send for
  // it. The exclusion is the population's rather than the reader's.
  assert.equal(mapped, 62);
  assert.equal(impure, 0);
  // 1609 and 1818 while the reader counted a mode's enter handler as a key: the Harmony 700 pair's A/V switch
  // was read as a Help screen of one handler binding and one entry, where its own mode binds no key and its
  // screen sends five, so the keypad lost two bindings and the screen gained eight.
  assert.equal(keypad, 1607);
  assert.equal(screen, 1826);
  // **The two totals are not a claim that device mode is mostly screen**, and they were written up as
  // one for an afternoon. Per configuration the larger half is the screen on 10 and the keypad on 5, so
  // the corpus figures are close by coincidence rather than because one half dominates. Asserted here
  // beside them so the totals cannot be quoted as the stronger claim again. It was 8 and 7 while the
  // Harmony 700 pair's A/V switch was read as a Help screen: each of the two holds 136 keypad bindings and
  // 140 screen entries, where the misreading gave 137 and 136.
  let screenLarger = 0;
  let keypadLarger = 0;
  for (const name of USER_CONFIGS) {
    const maps = deviceModeMaps(parse(require_(name)));
    const here = maps.reduce((a, one) => a + one.keypad.length, 0);
    const there = maps.reduce((a, one) => a + one.screen.length, 0);
    if (there > here) screenLarger += 1;
    else keypadLarger += 1;
  }
  assert.equal(screenLarger, 10);
  assert.equal(keypadLarger, 5);
});

test('an arch 14 device list is read, and its labels pair with their corners',
     skipUnless('h650_config_region', 'h600_config', 'h700_config', 'h700_config_2'), () => {
  // Section 285. Every arch 14 row is two instructions, enter a mode and write the marker, with no
  // beep, so the Harmony One's shape found none of them and every arch 14 device had no mode. The
  // labels pair by corner: two sit side by side on one line, which the Harmony One's rank pairing
  // would have read as one label.
  const expected: Record<string, [number, number, number, string][]> = {
    h650_config_region: [[0, 9, 230, 'Denon'], [0, 8, 160, 'TV'], [0, 34, 243, 'PS3'],
                         [0, 2, 103, 'KPN'], [1, 8, 157, 'Kodi']],
    h600_config: [[0, 9, 224, 'PS'], [0, 8, 106, 'KPN'], [0, 34, 161, 'GChromeca..'], [0, 2, 156, 'TV']],
    h700_config: [[0, 9, 158, 'Bluray'], [0, 8, 262, 'TV'], [0, 34, 246, 'Roku'], [0, 2, 347, 'VCR'],
                  [1, 8, 120, 'Receiver'], [1, 2, 267, 'A/V Switch']],
  };
  expected['h700_config_2'] = expected['h700_config']!;
  for (const [name, rows] of Object.entries(expected)) {
    const c = parse(require_(name));
    assert.deepEqual(deviceListRows(c).map((row) => [row.page, row.scan, row.mode, row.label]), rows, name);
    // And every device gets its mode, the Chromecast too: its mode's one page binds nothing, so it
    // reaches no infrared group, and its elided label is what ties it to the device already named.
    const found = devices(c);
    assert.equal(found.length, rows.length, `${name}: one device per row, none twice`);
    assert.deepEqual(found.map((one) => one.mode).sort(), rows.map((row) => row[2]).sort(), name);
  }
});

test('the drawn device list enters the same mode the infrared groups pick', skipUnless(
  'one_config', 'one_config_unprogrammed', 'one_spare_before_sync', 'one_spare_after_sync'), () => {
  // **The independent closure of section 271.** `deviceListRows` reads a row's `0x7E` off the screen
  // and never looks at an infrared group; `deviceModeMaps` starts from the infrared groups and never
  // looks at the device list. Arch 12 (Harmony One) alone, since the row shape is that model's.
  let rows = 0;
  let agreeing = 0;
  for (const name of ['one_config', 'one_config_unprogrammed', 'one_spare_before_sync',
                      'one_spare_after_sync']) {
    const c = parse(require_(name));
    const maps = new Map(deviceModeMaps(c).map((one) => [one.group, one.mode]));
    for (const device of devices(c)) {
      if (device.mode === undefined || device.group === undefined) continue;
      rows += 1;
      if (maps.get(device.group) === device.mode) agreeing += 1;
    }
  }
  assert.equal(rows, 8, 'device list rows that reach a device on the arch 12 containers');
  assert.equal(agreeing, 8);
});

test('on arch 14 the drawn device list enters the mode the infrared groups pick, for every device',
     skipUnless('h650_config_region', 'h600_config', 'h700_config', 'h700_config_2', 'calibration_h600'), () => {
  // Section 285, section 271's closure run where it could not be before. It stood at 21 of 23 while the
  // reader counted a mode's enter handler, tag 6, as a key: the Harmony 700 pair's A/V switch has a device
  // mode whose own map binds every key to nothing, so the only mode with a "keypad" sending the switch was a
  // Help screen whose enter handler sends its Input 2, and the reader took that. With the handlers left out
  // of the keypad, and the device list's mode taken where it sends the device on its screen alone, the
  // reader and the list agree on every row.
  let rows = 0;
  let agreeing = 0;
  const disagreeing: string[] = [];
  for (const name of ['h650_config_region', 'h600_config', 'h700_config', 'h700_config_2', 'calibration_h600']) {
    const c = parse(require_(name));
    const maps = new Map(deviceModeMaps(c).map((one) => [one.group, one.mode]));
    for (const device of devices(c)) {
      if (device.mode === undefined || device.group === undefined || !maps.has(device.group)) continue;
      rows += 1;
      if (maps.get(device.group) === device.mode) agreeing += 1;
      else disagreeing.push(`${name} ${device.name} ${device.mode} ${maps.get(device.group)}`);
    }
  }
  assert.equal(rows, 23);
  assert.equal(agreeing, 23);
  assert.deepEqual(disagreeing, []);
});

test('a device mode whose own map binds every key to nothing is read as its screen alone',
     skipUnless('h700_config', 'h700_config_2'), () => {
  // The Harmony 700 pair's fifth group, the A/V switch: its own mode's list binds all 45 keys to nothing
  // and its two pages send its power and its four inputs, five entries. A Help screen elsewhere in the
  // same configuration sends the switch's Input 2 from its enter handler and from one of its two answers,
  // which is what the reader took for the device mode while it counted the handler as a key.
  for (const name of ['h700_config', 'h700_config_2']) {
    const c = parse(require_(name));
    const map = deviceModeMaps(c).find((one) => one.group === 4);
    assert.ok(map !== undefined, `${name}: the switch has a device mode`);
    assert.equal(map.mode, 267, name);
    assert.equal(map.keypad.length, 0, name);
    assert.equal(map.screen.length, 5, name);
    assert.equal(map.pages, 2, name);

    // No keypad anywhere holds a mode's enter or leave handler.
    for (const one of deviceModeMaps(c)) {
      assert.deepEqual(one.keypad.filter((key) => key.tag === 6 || key.tag === 7), [], `${name} group ${one.group}`);
    }
  }
});

test('the one television config\'s one activity agrees with its one device\'s stated map',
     skipUnless('one_config_unprogrammed'), () => {
  // The calibration case of section 271: one device and one activity, so the two maps can be compared
  // with nothing else in the way. A reader picking the wrong mode would have to agree on all 24 by
  // luck.
  //
  // It was called the factory configuration of a Harmony One until its one device was read: a television
  // named TV, started by an activity named Watch TV. No remote leaves the factory set up for somebody's
  // television, so it is a compile of Logitech's service, the smallest in the corpus, and the two names
  // are asserted because they are what settles that.
  const c = parse(require_('one_config_unprogrammed'));
  assert.deepEqual(devices(c).map((one) => one.name), ['TV']);
  assert.deepEqual(activities(c).map((one) => one.name), ['Watch TV']);
  const maps = deviceModeMaps(c);
  assert.equal(maps.length, 1);
  const map = maps[0] as (typeof maps)[number];
  assert.equal(map.keypad.length, 30);
  assert.equal(map.screen.length, 50);
  assert.equal(map.pages, 9);

  const spell = (codes: readonly { group: number; code: number }[]): string =>
    codes.map((one) => `${one.group}:${one.code}`).join('+');
  const stated = new Map(map.keypad.map((one) => [one.tag, spell(one.codes)]));
  const codes = infraredCodesPerList(c);
  const sets = handlerSets(c);
  const running = activities(c);
  assert.equal(running.length, 1);
  let shared = 0;
  let differing = 0;
  let missing = 0;
  for (const entry of taggedList(c, sets?.addresses[(running[0] as (typeof running)[number]).set] as number)?.entries ?? []) {
    const sent = codes.get(entry.operand);
    if (sent === undefined) continue;
    const here = stated.get(entry.tag);
    if (here === undefined) missing += 1;
    else if (here === spell(sent)) shared += 1;
    else differing += 1;
  }
  assert.equal(shared, 24, 'keys the activity binds that the device map spells identically');
  assert.equal(differing, 0);
  assert.equal(missing, 0);
  // And the device map is the larger of the two, by six keys, which is the whole point of device mode.
  assert.equal(map.keypad.length - shared, 6);
});

test('a device mode keypad and a device mode screen never share a scan code',
     skipUnless(...USER_CONFIGS), () => {
  // Section 271, and section 128's disjointness seen from a third side: the mode record's own list
  // binds physical keys and its pages bind screen keys, so the split between the two halves is
  // structural. Asserted per container rather than in total, because a corpus wide zero would be
  // satisfied by a container that binds nothing.
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const keypad = new Set<number>();
    const screen = new Set<number>();
    for (const map of deviceModeMaps(c)) {
      for (const one of map.keypad) keypad.add(one.scan);
      for (const one of map.screen) screen.add(one.scan);
    }
    assert.ok(keypad.size > 0 && screen.size > 0, `${name}: one of the two halves is empty`);
    const shared = [...keypad].filter((one) => screen.has(one));
    assert.deepEqual(shared, [], `${name}: a scan code on both halves`);
  }
});

test('reconstructing a device map from the activity maps is wrong and blind',
     skipUnless(...USER_CONFIGS), () => {
  // **The consequence of section 271.** Section 151 said a device map is reconstructable as what the
  // activity maps agree on. The file states one, so the reconstruction can be scored, and the score is
  // the reason FreeHarmony reads the stated map instead.
  const spell = (codes: readonly { group: number; code: number }[]): string =>
    codes.map((one) => `${one.group}:${one.code}`).join('+');
  let pairs = 0;
  let same = 0;
  let differing = 0;
  let activitiesDisagree = 0;
  let unbound = 0;
  let statedOnly = 0;
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const codes = infraredCodesPerList(c);
    const sets = handlerSets(c);
    // What each activity map says, per device and key. A binding sending two devices at once is a
    // macro and belongs to neither, so it is left out rather than attributed to the first.
    const byActivity = new Map<number, Map<number, Set<string>>>();
    for (const binding of activityBindings(c)) {
      for (const entry of taggedList(c, sets?.addresses[binding.set] as number)?.entries ?? []) {
        const sent = codes.get(entry.operand);
        if (sent === undefined) continue;
        const group = (sent[0] as (typeof sent)[number]).group;
        if (sent.some((one) => one.group !== group)) continue;
        const keys = byActivity.get(group) ?? new Map<number, Set<string>>();
        const seen = keys.get(entry.tag) ?? new Set<string>();
        seen.add(spell(sent));
        keys.set(entry.tag, seen);
        byActivity.set(group, keys);
      }
    }
    for (const map of deviceModeMaps(c)) {
      const stated = new Map(map.keypad.map((one) => [one.tag, spell(one.codes)]));
      const keys = byActivity.get(map.group) ?? new Map<number, Set<string>>();
      for (const [tag, seen] of keys) {
        pairs += 1;
        const here = stated.get(tag);
        if (here === undefined) unbound += 1;
        else if (seen.size > 1) activitiesDisagree += 1;
        else if (seen.has(here)) same += 1;
        else differing += 1;
      }
      for (const tag of stated.keys()) if (!keys.has(tag)) statedOnly += 1;
    }
  }
  assert.equal(pairs, 1123);
  assert.equal(same, 896);
  // **The assertion that carries the claim.** The reconstruction is wrong on 136 of the 1032 pairs
  // where every activity agrees, so "where the activities agree, that is the device's answer" is not a
  // rule; and it never sees the 566. That was 568 while a mode's enter handler counted as a key, the two
  // being the Harmony 700 pair's Help screen read as its A/V switch's map.
  assert.equal(differing, 136);
  assert.equal(statedOnly, 566);
  assert.equal(unbound, 82);
  // Section 151's own nine, over a population counted differently, which is what says the two
  // measurements are of the same thing.
  assert.equal(activitiesDisagree, 9);
});

test('an activity states the room it wants and the codes come out of the transitions',
     skipUnless(...USER_CONFIGS), () => {
  // **The load bearing claim of `reference/config-format/activities-and-devices.md`**, and it is the opposite of the
  // obvious design: an activity's enter list does not name the codes it sends. It writes the DEVICE's
  // state variables, and the code goes out because that variable's transition runs a list that sends
  // it. A composer therefore states a target state and emits no send instruction of its own.
  //
  // **The count with transitions is `activityStartSteps` and deliberately not a walk of this test's
  // own.** A second walk was written here first and disagreed, 399 against 424, because it stopped
  // one level shallower: it followed a state write into its transition and then did not follow a
  // write that transition itself made. Two copies of one derivation is the state this repository's
  // oldest rule forbids, and this one had already produced a wrong number in a document. The control
  // below is a walk, because it has to be: it is the count that must NOT follow a transition.
  let inline = 0;
  let throughATransition = 0;
  let activityBindingsSeen = 0;
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const lists = c.actionLists() ?? [];
    const sets = handlerSets(c);
    for (const binding of activityBindings(c)) {
      activityBindingsSeen += 1;
      throughATransition += activityStartSteps(c, binding.set)
        .filter((one) => one.kind === 'send').length;

      const entries = taggedList(c, sets?.addresses[binding.set] as number)?.entries ?? [];
      const enter = entries.find(
        (one) => one.tag === ACTIVITY_START_TAG && one.opcode === ACTION_LIST_INDEX_OPCODE);
      if (enter === undefined) continue;
      // A fresh visited set, never shared with anything: section 126's defect is a walk that
      // memoises across branches, and `infraredCodesPerList` carries the same comment.
      const seen = new Set<number>();
      const walk = (index: number, depth: number): void => {
        if (seen.has(index) || depth > 8) return;
        seen.add(index);
        for (const one of lists[index] ?? []) {
          if (one.opcode === SEND_INFRARED) inline += 1;
          else if (one.opcode === ACTION_LIST_INDEX_OPCODE) walk(one.operand, depth + 1);
        }
      };
      walk(enter.operand, 0);
    }
  }
  assert.equal(activityBindingsSeen, 63);
  // A list two calls within one walk reach is counted at each, as the remote sends it at each; the walk cuts a list
  // only where a branch calls itself back.
  assert.equal(throughATransition, 443);
  // **The control, and it is not zero on purpose.** P5 of that document says inline sends exist and
  // does not explain them; a test asserting zero here would assert something false. They are on
  // arch 8 and arch 9 and on neither of the two containers the document was scored against.
  assert.equal(inline, 12, 'sends written into an activity rather than reached through a transition');
});

test('every activity binding reaches all three lifecycle handlers, and a release is not one',
     skipUnless(...USER_CONFIGS), () => {
  // **The title says binding rather than activity on purpose.** The loop walks `activityBindings`,
  // which reports one row per **button**, so its 63 is not the corpus's 50 activities: arch 14 binds
  // each activity twice. The claim about activities is the test above, which walks base slot 9's
  // entries and counts 50 of 50. Both are worth having, since this one also proves that every route
  // in reaches the handlers and that one is not a stray.
  // P3 of `reference/config-format/activities-and-devices.md`, with the correction its scoring produced. The document
  // said a tag below 0x80 is not a key, which is false: a tag is an event type plus a scan code, so a
  // **release** of scan 3 is 0x43 and sits below 0x80 looking exactly like a handler. Every activity
  // on arch 14 carries one. What separates them is the event type.
  let activitiesSeen = 0;
  let withAllThree = 0;
  let releasesMistakableForHandlers = 0;
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const sets = handlerSets(c);
    for (const binding of activityBindings(c)) {
      activitiesSeen += 1;
      const entries = taggedList(c, sets?.addresses[binding.set] as number)?.entries ?? [];
      const handlers = new Set(entries
        .filter((one) => (one.tag & EVENT_MASK) === 0)
        .map((one) => one.tag));
      if ([1, 2, 5].every((tag) => handlers.has(tag))) withAllThree += 1;
      releasesMistakableForHandlers += entries
        .filter((one) => one.tag < 0x80 && (one.tag & EVENT_MASK) !== 0).length;
    }
  }
  assert.equal(activitiesSeen, 63, 'bindings, not activities: 50 activities and 13 bound twice');
  assert.equal(withAllThree, 63, 'every binding reaches an entry carrying tags 1, 2 and 5');
  // The control for the correction: a bare "below 0x80" test would have called these handlers.
  assert.equal(releasesMistakableForHandlers, 26);
});

test('an activity menu is several pages, which one specimen could not have shown',
     skipUnless(...USER_CONFIGS), () => {
  // P7 of `reference/config-format/activities-and-devices.md` was **wrong** and this is what it should have said. The
  // one television configuration has one activity and therefore one menu page, and the prediction took that
  // for the structure. Adding an activity may mean adding a page, which is the problem section 239
  // hit from the other side with a seventh device needing a third row of the device list.
  let containersWithOnePage = 0;
  let containersWithSeveral = 0;
  let mostPages = 0;
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const pages = new Set(activityNames(c).map((one) => one.page));
    if (pages.size === 0) continue;
    if (pages.size === 1) containersWithOnePage += 1; else containersWithSeveral += 1;
    mostPages = Math.max(mostPages, pages.size);
  }
  // 5 and 10, not the 8 and 7 first written here, which were a guess rather than a count and were
  // refuted the first time this test ran.
  assert.equal(containersWithSeveral, 5, 'containers whose activities span more than one menu page');
  assert.equal(containersWithOnePage, 10);
  assert.equal(mostPages, 3);
});

test('the activity variable has one value per activity plus one, and one of them is idle',
     skipUnless(...USER_CONFIGS), () => {
  // Section 273, and it replaces a description with a rule. This project had recorded that the idle
  // value happened to equal the highest on most containers, and called the rest an oddity.
  // There is one rule: the variable takes 0 to `second`, those values are exactly the activities plus
  // the idle one, and where the idle one sits is what varies.
  let exact = 0;
  let secondIsTheCount = 0;
  let idleIsTheMaximum = 0;
  let idleInsideTheRun = 0;
  let idleIsNotAnActivity = 0;
  let idleOneBelowTheTop = 0;
  let oneEntryEach = 0;
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const used = [...new Set(activityBindings(c).map((one) => one.activity))].sort((a, b) => a - b);
    const idle = idleActivityValue(c);
    const record = stateVariables(c)
      .find((one) => one.label.startsWith(ACTIVITY_STATE_NAME))?.record;
    assert.ok(record !== undefined, `${name}: no activity variable record`);
    assert.ok(idle !== undefined && used.length > 0, `${name}: no activities`);

    const every = [...Array(record.second + 1).keys()];
    const filled = [...used, idle].sort((a, b) => a - b);
    if (JSON.stringify(every) === JSON.stringify(filled)) exact += 1;
    if (record.second === used.length) secondIsTheCount += 1;
    if (idle === record.second) idleIsTheMaximum += 1; else idleInsideTheRun += 1;
    if (idle === record.second - 1) idleOneBelowTheTop += 1;
    if (!used.includes(idle)) idleIsNotAnActivity += 1;
    if (new Set(activityBindings(c).map((one) => one.set)).size === used.length) oneEntryEach += 1;
  }
  // **The two that carry the rule**, and they are the reason a composer can number an activity at all.
  assert.equal(exact, 15, 'the values 0 to second are the activities plus idle, with no gap or spare');
  assert.equal(secondIsTheCount, 15);
  // **And the split that says the rule is not "idle is the highest".** Stated as both counts rather
  // than as a share, so it is visible which side moves.
  assert.equal(idleIsTheMaximum, 12);
  assert.equal(idleInsideTheRun, 3);
  // **And all three sit in the same place**, which "inside the run" was too vague to
  // say<!--superseded-->: exactly one below the maximum, out of 8, 4 and 9 non-top positions they
  // could each have taken. Danny's question of 6 September 2026 is what prompted measuring it, and
  // it is the evidence section 273 had recorded as absent: it is what "one activity was added after
  // the file was built, and the idle value did not move" predicts, and nothing else predicts it.
  assert.equal(idleOneBelowTheTop, 3);
  // **The two the blind re-measure added.** The first is what makes the row above a partition rather
  // than a coincidence; the second is what a composer needs, that an activity value is not shared.
  assert.equal(idleIsNotAnActivity, 15);
  assert.equal(oneEntryEach, 15);
});

test('the four hop reader agrees with a direct walk of the first two hops',
     skipUnless(...USER_CONFIGS), () => {
  // Section 273's closure, and it was prose with no body until the sentence audit said so. Every count
  // in that section rests on `activityBindings`, which reaches an activity's number in four hops, so a
  // defect in the last two would move all of them together and nothing would notice.
  //
  // This walk stops after hop two: which base slot 10 lists write the activity variable and to what
  // value, then which base slot 9 entries run one of those. It never asks which list selects a set or
  // which page binding runs that list, which is where the reader spends its other two hops.
  let containers = 0;
  let agreeing = 0;
  let pairs = 0;
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const variable = stateVariables(c).find((one) => one.label.startsWith(ACTIVITY_STATE_NAME));
    const lists = c.actionLists();
    const sets = handlerSets(c);
    assert.ok(variable !== undefined && lists !== undefined && sets !== undefined, name);
    const writeOpcode = STATE_WRITE_BASE + variable.index;

    const writes = new Map<number, number>();
    lists.forEach((list, index) => {
      const found = list.find((one) => one.opcode === writeOpcode);
      if (found !== undefined) writes.set(index, found.operand);
    });
    const direct = new Map<number, number>();
    sets.addresses.forEach((address, index) => {
      for (const entry of taggedList(c, address)?.entries ?? []) {
        if (entry.opcode !== ACTION_LIST_INDEX_OPCODE) continue;
        const activity = writes.get(entry.operand);
        if (activity !== undefined) direct.set(index, activity);
      }
    });

    // The reader's own answer, deduplicated to entries because it reports **bindings**, which the
    // test above measures: on arch 14 two rows carry the same pair.
    const reader = new Map(activityBindings(c).map((one) => [one.set, one.activity]));
    containers += 1;
    pairs += reader.size;
    const same = reader.size === direct.size
      && [...reader].every(([set, activity]) => direct.get(set) === activity);
    if (same) agreeing += 1;
  }
  assert.equal(containers, 15);
  assert.equal(agreeing, 15, 'the same pairs by a route that skips the last two hops');
  // **The magnitude, so the agreement is not agreement about nothing.** Fifty is the corpus activity
  // count, which is also what `activityCount` reports and what the 63 bindings collapse to.
  assert.equal(pairs, 50);
});

test("tag 5's state writes are a subset of the enter list's, and are often none",
     skipUnless(...USER_CONFIGS), () => {
  // Section 273, and it exists to bound what a composer may put on tag 5. What the handler **does**
  // is already read, in `ACTIVITY_START_TAG`'s docstring: it re-sends the inputs with no power
  // change, measured off the sends it reaches. What fires it is still not established.
  //
  // This measures the other half, the state writes, because that is what a composer emits. Two
  // candidate rules die here and are recorded so nobody fits them again.
  let activities = 0;
  let subset = 0;
  let empty = 0;
  let matchesEnterWithoutPower = 0;
  let isAPrefix = 0;
  let isANonEmptyPrefix = 0;
  let writesAnything = 0;
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const sets = handlerSets(c);
    const lists = c.actionLists();
    assert.ok(sets !== undefined && lists !== undefined, name);
    const roles = handlerSetRoles(c);
    const power = new Set((nameNodes(c) ?? [])
      .filter((one) => /_Power_\d+$/.test(one.name)).map((one) => one.index));
    const writesOf = (index: number) => (lists[index] ?? [])
      .filter((one) => one.opcode >= STATE_WRITE_BASE)
      .map((one) => `${one.opcode - STATE_WRITE_BASE}=${one.operand}`);

    sets.addresses.forEach((address, index) => {
      if (roles[index] !== 'activity') return;
      activities += 1;
      const handlers = new Map((taggedList(c, address)?.entries ?? [])
        .filter((one) => (one.tag & EVENT_MASK) === 0).map((one) => [one.tag, one]));
      const enter = handlers.get(1);
      const resume = handlers.get(5);
      assert.ok(enter?.opcode === ACTION_LIST_INDEX_OPCODE
        && resume?.opcode === ACTION_LIST_INDEX_OPCODE, `${name}: entry ${index}`);
      const inEnter = writesOf(enter.operand);
      const inResume = writesOf(resume.operand);
      if (inResume.every((one) => inEnter.includes(one))) subset += 1;
      if (inResume.length === 0) empty += 1; else writesAnything += 1;
      if (inResume.every((one, k) => inEnter[k] === one)) {
        isAPrefix += 1;
        if (inResume.length > 0) isANonEmptyPrefix += 1;
      }
      const withoutPower = inEnter
        .filter((one) => !power.has(Number((one.split('=')[0]) as string)));
      if (JSON.stringify([...inResume].sort()) === JSON.stringify([...withoutPower].sort())) {
        matchesEnterWithoutPower += 1;
      }
    });
  }
  assert.equal(activities, 50);
  // **The envelope a composer may sit inside**, which is what makes pointing tag 5 at the enter
  // list defensible rather than arbitrary: the enter list's writes are trivially a subset of
  // themselves.
  assert.equal(subset, 50);
  assert.equal(empty, 24, 'writing nothing at all is attested and common');
  // **The rule that reads best and is false**, kept as a measurement so it is not fitted again:
  // "the enter list without the power writes" matches nothing.
  assert.equal(matchesEnterWithoutPower, 0);
  // **And the one that is neither true nor false.** "A prefix of the enter list" was written into
  // three documents and a docstring as failing everywhere, with no assertion behind it, and an audit
  // refuted it in one measurement. It holds on 28, but 24 of those hold only because tag 5 writes
  // nothing at all, so the figure that carries any weight is 4 of the 26 that write anything.
  assert.equal(writesAnything, 26);
  assert.equal(isAPrefix, 28);
  assert.equal(isANonEmptyPrefix, 4);
});

/**
 * Section 313's population: the thirteen Harmony 600, 650 and 700 compiles section 312 names, plus the
 * one container carrying an activity of ours, which is the test's own counterexample.
 */
const RESELECT_CONTAINERS = ['h600_config', 'calibration_h600', 'h650_config_region',
  'h650_panasonic_config', 'h650_post144_region', 'h700_config', 'h700_config_2',
  'h700_28_config_region', 'h650_power_hold_compile', 'h650_power_hold_compile_2',
  'h700_power_hold_compile', 'h700_power_hold_compile_2', 'h700_power_hold_compile_3',
  'h700_power_hold_compile_4'];

test("picking the running activity again runs tag 5: the start without its screen, power or activity write",
     skipUnless(...RESELECT_CONTAINERS), () => {
  // Section 313. The firmware runs tag 5 when the activity asked for is the one already running,
  // which `tests/firmware/test_interpreter.py` reads on three images. This is what Logitech's compiler puts
  // there on arch 14, measured against the same activity's tag 1, so a composer can build it. The
  // predicate is `tagFiveMisfit` in `tagfive.ts`, shared with the composer's test in
  // `compose.test.ts` so the corpus's statement and the composer's check are one copy.
  let activities = 0;
  let shaped = 0;
  const misfits: string[] = [];
  for (const name of RESELECT_CONTAINERS) {
    const c = parse(require_(name));
    const sets = handlerSets(c);
    assert.ok(sets !== undefined && c.actionLists() !== undefined, name);
    const roles = handlerSetRoles(c);
    sets.addresses.forEach((_, index) => {
      if (roles[index] !== 'activity') return;
      activities += 1;
      if (tagFiveMisfit(c, index) === undefined) shaped += 1; else misfits.push(`${name}:${index}`);
    });
  }
  assert.equal(activities, 44);
  assert.equal(shaped, 43);
  // The one that does not fit is the activity our composer added to the Harmony 650, whose tag 5
  // points at its enter list, section 273's default, which the composer used until it learned
  // Logitech's shape. The container is what was written then, so it keeps the old shape; what the
  // composer builds now is checked in `compose.test.ts`.
  assert.deepEqual(misfits, ['h650_post144_region:9']);
});

/**
 * Section 314's population: every Harmony 600, 650 and 700 configuration Logitech compiled that the lab
 * holds once each, the same thirteen as section 312's.
 */
const ACTIVITY_KEY_CONTAINERS = ARCH14_FAMILY.full;

test('an activity key is one select in base slot 9 entry 1, or the placeholder when it has none',
     skipUnless(...ACTIVITY_KEY_CONTAINERS), () => {
  // Section 314. Entry 1 is one of section 272's prefix entries, which nothing in a configuration
  // selects, and its press entries for Watch TV, Watch a Movie and Listen to Music, scans 5, 1 and 7,
  // either select an activity's own entry with `1F FF00 + n` or call `[07 FFFD, 7E p]`, push the mode
  // and enter the "add an Activity" placeholder. More Activities, scan 4, calls a list that sets one
  // state variable to 0 and then runs `0x72`.
  const SELECT = 0x1f;
  const PUSH = 0x07;
  const ENTER_MODE = 0x7e;
  const tally = new Map<string, number>();
  let selectsEntryOne = 0;
  for (const name of ACTIVITY_KEY_CONTAINERS) {
    const c = parse(require_(name));
    const sets = handlerSets(c);
    const lists = c.actionLists();
    assert.ok(sets !== undefined && lists !== undefined, name);
    const roles = handlerSetRoles(c);
    for (const list of lists) {
      selectsEntryOne += list.filter((one) => one.opcode === SELECT && one.operand === 0xff01).length;
    }
    // The placeholder is the mode whose one page writes "add an Activity", found by its text so the
    // test does not assume which mode number a model uses.
    const programs = new Set(screenStrings(c, characterMap(c))
      .filter((one) => /add an Activity on/.test(one.text)).map((one) => one.program));
    const placeholder = (modeRecords(c) ?? []).findIndex((record) =>
      record.pages.some((page) => programs.has(page.program)));
    const entries = taggedList(c, sets.addresses[1]!)?.entries ?? [];
    for (const scan of [5, 1, 7, 4]) {
      const entry = entries.find((one) => one.tag === (KEY_EVENT_PRESS << 6 | scan));
      const list = entry?.opcode === ACTION_LIST_INDEX_OPCODE ? lists[entry.operand] ?? [] : [];
      let kind = 'other';
      if (entry?.opcode === SELECT && entry.operand >> 8 === 0xff
          && roles[entry.operand & 0xff] === 'activity') kind = 'selects an activity';
      else if (list.length === 2 && list[0]!.opcode === PUSH && list[0]!.operand === 0xfffd
               && list[1]!.opcode === ENTER_MODE && list[1]!.operand === placeholder) kind = 'placeholder';
      else if (list.length === 2 && list[0]!.opcode >= STATE_WRITE_BASE && list[0]!.operand === 0
               && list[1]!.opcode === 0x72) kind = 'a write of 0, then 0x72';
      tally.set(`${scan} ${kind}`, (tally.get(`${scan} ${kind}`) ?? 0) + 1);
    }
  }
  assert.equal(selectsEntryOne, 0, 'nothing in a configuration selects entry 1');
  assert.deepEqual(Object.fromEntries([...tally].sort()), {
    '1 selects an activity': 13,
    '4 a write of 0, then 0x72': 13,
    '5 selects an activity': 13,
    '7 placeholder': 6,
    '7 selects an activity': 7,
  });
});

test('adding an activity is a name tree length edit on one of the fifteen',
     skipUnless(...USER_CONFIGS), () => {
  // Section 273, and it is deliberately **not** a second copy of the closure above it. That the name
  // node's trailing number is `second + 1` is section 86's, tested over 276 named variables by
  // 'a level 1 name ends in the number of values its variable takes'. Re-asserting it here for one
  // variable would be two copies of one derivation, which is the state this project's oldest rule
  // forbids, and it was written that way first.
  //
  // What is new is the consequence for a composer: because the count is stated in the name as text,
  // raising it can make the string **longer**, and then inserting an activity is a length edit to
  // base slot 0 rather than a field poke. It happens exactly when the count crosses a power of ten.
  let seen = 0;
  let lengthens = 0;
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const variable = stateVariables(c).find((one) => one.label.startsWith(ACTIVITY_STATE_NAME));
    assert.ok(variable?.stated !== undefined, `${name}: the activity variable states no count`);
    seen += 1;
    if (String(variable.stated + 1).length > String(variable.stated).length) lengthens += 1;
  }
  assert.equal(seen, 15, 'every user config names its activity variable with a count');
  // **One**, and the first version of this test guessed four and was refuted on its first run.
  // `one_config` sits at nine values and would go to ten; `arch8_config_885` is already at ten. So
  // the case is rare, which is the argument for handling it rather than for ignoring it.
  assert.equal(lengthens, 1);
});

test('the entry that is neither prefix nor activity is the one without a leave handler',
     skipUnless(...USER_CONFIGS), () => {
  // Section 273. Section 272 identified the extra base slot 9 entry by **exclusion**, as the selected
  // one no activity binding names, which is a definition rather than a description. This is the
  // independent property: it carries tags 1 and 5 and no tag 2, where every activity carries all
  // three. So the extra entry can be recognised from its own bytes.
  let activities = 0;
  let activitiesWithAllThree = 0;
  let extras = 0;
  let extrasWithoutALeaveHandler = 0;
  let nullLeaveHandlers = 0;
  let realLeaveHandlers = 0;
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const sets = handlerSets(c);
    assert.ok(sets !== undefined, name);
    const roles = handlerSetRoles(c);
    sets.addresses.forEach((address, index) => {
      if (roles[index] === 'unselected') return;
      const handlers = new Map((taggedList(c, address)?.entries ?? [])
        .filter((one) => (one.tag & EVENT_MASK) === 0)
        .map((one) => [one.tag, one]));
      const tags = [...handlers.keys()].sort((a, b) => a - b).join(',');
      if (roles[index] === 'activity') {
        activities += 1;
        if (tags === '1,2,5') activitiesWithAllThree += 1;
        const leave = handlers.get(2);
        if (leave !== undefined && leave.opcode === 0 && leave.operand === 0) nullLeaveHandlers += 1;
        else realLeaveHandlers += 1;
      } else {
        extras += 1;
        if (tags === '1,5') extrasWithoutALeaveHandler += 1;
      }
    });
  }
  assert.equal(activities, 50);
  assert.equal(activitiesWithAllThree, 50, 'exactly tags 1, 2 and 5, no more and no fewer');
  assert.equal(extras, 15, 'one extra entry per container, which is section 272');
  assert.equal(extrasWithoutALeaveHandler, 15);
  // **And a leave handler may be a null instruction**, which a composer needs: 21 of the 50 carry
  // opcode 0 with operand 0, all of them on arch 8 and arch 9. So emitting the tag is required and
  // giving it something to run is not.
  assert.equal(nullLeaveHandlers, 21);
  assert.equal(realLeaveHandlers, 29);
});

test('an activity is bound by two keys on arch 14 and by one everywhere else',
     skipUnless(...USER_CONFIGS), () => {
  // Found while checking a blind reviewer's claim that base slot 9 holds one entry per activity: it
  // does, and `activityBindings` still returns **six** rows for three activities on a Harmony 600,
  // because it reports **button bindings** rather than entries, as its own name says. The duplicate
  // rows are two different keys on the same page, both a press, so this is a real property of the
  // model rather than a reader emitting a row twice.
  //
  // **A composer has to know it**: on arch 14 (Harmony 600, or the Harmony 700 for the reference
  // image) an activity needs two bindings and on the other three architectures one.
  const ARCH_14 = ['h600_config', 'h700_config', 'h700_config_2'];
  let twoEach = 0;
  let oneEach = 0;
  let bothEventsArePresses = 0;
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const perActivity = new Map<number, number>();
    let presses = 0;
    let rows = 0;
    for (const one of activityBindings(c)) {
      perActivity.set(one.activity, (perActivity.get(one.activity) ?? 0) + 1);
      rows += 1;
      // `KEY_EVENT_PRESS` is the event **number**, 2, not the masked byte 0x80.
      if (((one.tag & EVENT_MASK) >> 6) === KEY_EVENT_PRESS) presses += 1;
    }
    const counts = new Set(perActivity.values());
    if (counts.size === 1 && counts.has(2)) twoEach += 1;
    if (counts.size === 1 && counts.has(1)) oneEach += 1;
    if (presses === rows) bothEventsArePresses += 1;
  }
  assert.equal(twoEach, ARCH_14.length);
  assert.equal(oneEach, USER_CONFIGS.length - ARCH_14.length);
  // **The control that says the pair is not a press and a release.** Had it been, the second row
  // would have been the same key leaving and a composer would need one binding, not two.
  assert.equal(bothEventsArePresses, 15);
});

test('a base slot 9 entry\'s position does not say which activity it starts',
     skipUnless(...USER_CONFIGS), () => {
  // The other half of section 273, and it is a licence rather than a constraint: a composer may
  // append its entry, because the activity's number is carried by the write in the enter list and by
  // nothing structural. Asserted as a count because the claim is that the order is NOT meaningful,
  // and a test that simply required disorder would fail on a container with one activity.
  let ascending = 0;
  let containers = 0;
  let ascendingWithSeveral = 0;
  let several = 0;
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const roles = handlerSetRoles(c);
    const byIndex = new Map(activityBindings(c).map((one) => [one.set, one.activity]));
    const sequence = roles
      .map((role, index) => (role === 'activity' ? byIndex.get(index) : undefined))
      .filter((one): one is number => one !== undefined);
    if (sequence.length === 0) continue;
    containers += 1;
    if (sequence.length > 1) several += 1;
    const rises = sequence.every((one, k) => k === 0 || one > (sequence[k - 1] as number));
    if (rises) {
      ascending += 1;
      if (sequence.length > 1) ascendingWithSeveral += 1;
    }
  }
  assert.equal(containers, 15);
  assert.equal(ascending, 5);
  // **The sharper statement of the same result**, and it is the one the finding quotes: of the ten
  // containers that hold more than one activity, none is in value order. The 5 above counts the five
  // single activity containers, where a one element sequence ascends vacuously.
  assert.equal(several, 10);
  // **The assertion that carries the claim.** All five are containers with a single activity, where
  // there is no order to get wrong: no container with two or more has its entries in value order, so
  // a reader that recovered a number from a position would be wrong on every one that could tell.
  assert.equal(ascendingWithSeveral, 0);
});

/** The base slot 9 prefix no configuration selects, per architecture. Section 272. */
const UNSELECTED_PREFIX: Readonly<Record<number, number>> = { 8: 7, 9: 4, 12: 7, 14: 5 };

test('base slot 9 is a per model prefix, one entry per activity, and exactly one more',
     skipUnless(...USER_CONFIGS), () => {
  // Section 272, and it replaces "devices and activities together", which `reference/config-format/modes-and-keys.md`
  // recorded as the reading the counts support. A device never has an entry.
  let contiguous = 0;
  let matchingActivities = 0;
  let exactlyOneIdle = 0;
  let prefixEntries = 0;
  let fitsTheOldReading = 0;
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const roles = handlerSetRoles(c);
    const running = activities(c).length;
    const unselected = roles.filter((one) => one === 'unselected').length;
    prefixEntries += unselected;

    // The prefix is a prefix, which is what makes it a population rather than a leftover.
    if (roles.slice(0, unselected).every((one) => one === 'unselected')) contiguous += 1;
    assert.equal(unselected, UNSELECTED_PREFIX[c.architecture as number],
      `${name}: the prefix is per architecture`);

    if (roles.filter((one) => one === 'activity').length === running) matchingActivities += 1;
    if (roles.filter((one) => one === 'idle').length === 1) exactlyOneIdle += 1;
    // The reading this replaces, scored on the same corpus rather than argued against.
    if (roles.length === running + devices(c).length) fitsTheOldReading += 1;
  }
  assert.equal(contiguous, 15);
  assert.equal(matchingActivities, 15);
  assert.equal(exactlyOneIdle, 15);
  assert.equal(prefixEntries, 93, 'prefix entries across the corpus, none of them ever selected');
  // **The assertion that keeps the dead reading dead.** It fits the two Harmony 700 containers, which
  // differ in one binding and are the installation it was fitted to, and nothing else.
  assert.equal(fitsTheOldReading, 2);
});

test('the one entry that is neither the prefix nor an activity carries an enter handler',
     skipUnless(...USER_CONFIGS), () => {
  // Section 272's weakest claim stated as its strongest available check. What that entry **is** is not
  // established; what is measured is that there is one, that something selects it, and that it has the
  // tag 1 handler an activity's entry has.
  for (const name of USER_CONFIGS) {
    const c = parse(require_(name));
    const roles = handlerSetRoles(c);
    const sets = handlerSets(c);
    const idle = roles.indexOf('idle');
    assert.ok(idle >= 0, `${name}: no entry left over`);
    assert.equal(roles.lastIndexOf('idle'), idle, `${name}: more than one left over`);
    const entries = taggedList(c, sets?.addresses[idle] as number)?.entries ?? [];
    assert.ok(entries.some((one) => one.tag === ACTIVITY_START_TAG),
      `${name}: the left over entry has no enter handler`);
  }
});

/**
 * The four containers that carry per device delays, with what each device should read.
 *
 * `[sample, [group, tenths of a second before the device answers, tenths between two devices]]`.
 * The labels are the owners' own and stay out of this file; the group is the infrared group, which
 * is how a device is identified everywhere else here. Section 234.
 */
const DELAYS: readonly [string, readonly (readonly [number, number, number])[]][] = [
  ['h600_config', [[0, 80, 5], [1, 15, 5], [2, 0, 5], [3, 15, 5]]],
  ['h700_config', [[0, 0, 5], [1, 50, 5], [2, 15, 5], [3, 15, 3], [4, 15, 5], [5, 75, 5]]],
  ['h700_config_2', [[0, 0, 5], [1, 50, 5], [2, 15, 5], [3, 15, 3], [4, 15, 5], [5, 75, 5]]],
  // Logitech compiled this one for three devices we chose the same day, section 121, so its rows
  // are the calibration: a reader that paired the delays with the wrong device would have to get
  // three known devices right by luck.
  ['calibration_h600', [[0, 35, 5], [1, 15, 5], [2, 15, 5]]],
];

/**
 * Every container the lab holds that drives devices: `INVENTORY` plus the five Logitech's own
 * service compiled for us, which are outside the corpus lists deliberately, section 121.
 *
 * Named once because five tests below walk it and a population that drifts between them is the
 * defect `docs/findings.md` section 143 is about.
 */
const DELAY_POPULATION: readonly string[] = [
  ...INVENTORY.map(([name]) => name),
  'calibration_one',
  'calibration_h600',
  'calibration_favchannels',
  'one_spare_myharmony',
  'calibration_favzero',
];

for (const [name, rows] of DELAYS) {
  test(`${name} states a power on delay for each of its ${rows.length} devices`,
    skipUnless(name), () => {
      const c = parse(load(name) as Uint8Array);
      const read = deviceDelays(c);
      assert.equal(read.length, rows.length, 'every device joined, none left behind');
      assert.deepEqual(
        read.map((one) => [one.group, one.powerOn, one.interDevice]),
        rows.map((one) => [...one]),
      );
      // The identifiers are a bijection with the groups: a join that collapsed two devices onto one
      // identifier would still pass the row check above if the delays happened to agree.
      assert.equal(new Set(read.map((one) => one.id)).size, rows.length);
    });
}

test('every architecture states a power on delay, and only arch 14 keeps it in a variable',
  skipWithoutLab(), () => {
    // **This test's title used to be "nothing but an arch 14 config carries a device delay at all",
    // and section 235 refuted it.** What is arch 14's alone is the **storage**: it holds the number
    // in a state variable, and arch 8, 9 and 12 hold it as a `0x7C` inline in the list that switches
    // the device on. The counterweight the old test provided is kept in a form that survives: the two
    // sources are disjoint, so no device is read twice and no architecture uses both.
    let variable = 0;
    let instruction = 0;
    let devicesSeen = 0;
    const architectures = new Map<number, Set<string>>();
    for (const name of DELAY_POPULATION) {
      const c = parse(require_(name));
      const arch = c.architecture as number;
      devicesSeen += devices(c).length;
      const kinds = architectures.get(arch) ?? new Set<string>();
      for (const row of deviceDelays(c)) {
        kinds.add(row.source);
        if (row.source === 'variable') {
          variable += 1;
          assert.notEqual(row.id, undefined, `${name}: a variable row with no identifier`);
        } else {
          instruction += 1;
          assert.equal(row.id, undefined, `${name}: an instruction row cannot know an identifier`);
          assert.equal(row.interDevice, undefined, `${name}: nor an inter device delay`);
        }
      }
      architectures.set(arch, kinds);
    }
    assert.equal(variable, 19);
    assert.equal(instruction, 57);
    assert.equal(devicesSeen, 83, 'so 7 devices of 83 state no delay: nothing switches them on');
    // No architecture mixes the two, which is what makes `source` a property of the format rather
    // than of the sample.
    assert.deepEqual([...architectures].sort((a, b) => a[0] - b[0]).map(([a, k]) => [a, [...k]]),
      [[8, ['instruction']], [9, ['instruction']], [12, ['instruction']], [14, ['variable']]]);
  });

test('the power on delay is one instruction at the top of the list that switches the device on',
  skipWithoutLab(), () => {
    // The split with no exception either way, which is what says the reading is structural rather
    // than fitted: every power on transition on the three inlining architectures carries exactly one
    // `0x7C` in its own list, and every one on arch 14 carries none. Reading the nested list too
    // would add the per send quantity of 1 that follows every code, so the top level is the rule.
    let inlining = 0;
    let arch14 = 0;
    const values = new Set<number>();
    for (const name of DELAY_POPULATION) {
      const c = parse(require_(name));
      const held = powerOnInstructions(c);
      for (const [group, one] of held) {
        assert.ok(one.tenths <= IR_QUANTITY_CAP, `${name} ${group}: above the firmware's own cap`);
        values.add(one.tenths);
      }
      if (c.architecture === 14) {
        assert.equal(held.size, 0, `${name}: arch 14 states its delays in variables`);
        arch14 += 1;
      } else {
        inlining += held.size;
      }
    }
    assert.equal(inlining, 57);
    assert.equal(arch14, 4);
    // Every distinct value in the corpus, so a new sample carrying an implausible one shows up here.
    assert.deepEqual([...values].sort((a, b) => a - b),
      [10, 15, 20, 25, 30, 35, 50, 52, 60, 80, 85, 95, 100]);
  });

test('the same three devices give the same delays on a Harmony One and on a Harmony 600',
  skipUnless('calibration_one', 'calibration_h600', 'calibration_favchannels'), () => {
    // **The closure that settles the unit of `0x7C`**, section 235, and it is the strongest thing in
    // this file: Logitech compiled a configuration for the same three devices twice, once for each
    // architecture, and the two keep the delay in unrelated places. The Harmony 600 states it in a
    // state variable whose unit the screen spells out in tenths of a second; the Harmony One states
    // it as a `0x7C` operand whose unit section 70 could not name. They agree device for device, so
    // the operand is tenths of a second.
    const byName = (sample: string): Map<string, number> =>
      new Map(deviceDelays(parse(load(sample) as Uint8Array)).map((one) => [one.name, one.powerOn]));
    const h600 = byName('calibration_h600');
    assert.equal(h600.size, 3);
    for (const one of ['calibration_one', 'calibration_favchannels']) {
      const arch12 = byName(one);
      assert.deepEqual([...arch12.keys()].sort(), [...h600.keys()].sort(), one);
      for (const [name, tenths] of h600) assert.equal(arch12.get(name), tenths, `${one} ${name}`);
    }
    // And scored against the wrong answer, because the inter device delay is the other candidate for
    // what a `0x7C` beside a power code could be: it is 5 for all three on the Harmony 600 and the
    // Harmony One's values are 15, 35 and 15, so nothing here matches it.
    const inter = new Set(deviceDelays(parse(load('calibration_h600') as Uint8Array))
      .map((one) => one.interDevice));
    assert.deepEqual([...inter], [5]);
    assert.deepEqual([...new Set(h600.values())].sort((a, b) => a - b), [15, 35]);
  });

test("the list that switches a device on names that device's delay variable too", skipWithoutLab(),
  () => {
    // **The independent route to the identifier join**, and it needs no drawn text at all: on arch 14
    // the same list carries a `0x72` naming `PowerOnDelay_<identifier>` and a `0x7D` naming the
    // infrared group, so the two are related structurally. It agrees with the screen route on 16 of
    // 16, and the three devices it cannot answer for are the ones nothing switches on, so it is a
    // corroboration rather than a replacement: `deviceIdOfGroup` keeps the screen, which answers 19.
    let overlap = 0;
    for (const [name] of DELAYS) {
      const c = parse(require_(name));
      const lists = c.actionLists() as { opcode: number; operand: number }[][];
      const records = stateRecords(c) ?? [];
      const identifiers = new Map(stateVariables(c).map((one) => [one.index, one.deviceId]));
      const fromScreen = deviceIdOfGroup(c);
      for (const variable of stateVariables(c)) {
        for (const value of records[variable.index]?.values ?? []) {
          if (value.opcode !== ACTION_LIST_INDEX_OPCODE || value.from !== 0 || value.to !== 1) continue;
          const ids = new Set<number>();
          const groups = new Set<number>();
          const walk = (index: number, seen: Set<number>, depth: number): void => {
            if (seen.has(index) || depth > 5 || lists[index] === undefined) return;
            seen.add(index);
            for (const one of lists[index] as { opcode: number; operand: number }[]) {
              if (one.opcode === 0x72) {
                const id = identifiers.get(one.operand & 0xff);
                if (id !== undefined) ids.add(id);
              }
              if (one.opcode === 0x7d) groups.add(one.operand >> 8);
              if (one.opcode === ACTION_LIST_INDEX_OPCODE) walk(one.operand, seen, depth + 1);
            }
          };
          walk(value.operand, new Set(), 0);
          if (ids.size !== 1 || groups.size !== 1) continue;
          const group = [...groups][0] as number;
          assert.equal(fromScreen.get(group), [...ids][0], `${name}: group ${group}`);
          overlap += 1;
        }
      }
    }
    // Eighteen rather than nineteen, because the loop walks every variable's 0 to 1 transition and
    // not only a `Power` one, so a device may be reached twice and one is reached not at all.
    assert.equal(overlap, 18);
  });

test('the screen route beats both orderings of the identifiers it could have been',
  skipWithoutLab(), () => {
    // The calibration, scored against wrong answers. The two guesses anybody would try are that the
    // identifiers pair with the groups in the order base slot 0 lists them, and that they pair in
    // ascending numeric order. Neither is close, which is the point: the screen is carrying the
    // join and no arithmetic on the identifiers would have found it.
    let joined = 0;
    let byAppearance = 0;
    let byValue = 0;
    for (const [name] of DELAYS) {
      const c = parse(require_(name));
      const appearance = deviceIds(c);
      const ascending = [...appearance].sort((a, b) => a - b);
      for (const row of deviceDelays(c)) {
        joined += 1;
        if (appearance[row.group] === row.id) byAppearance += 1;
        if (ascending[row.group] === row.id) byValue += 1;
      }
    }
    assert.equal(joined, 19);
    assert.equal(byAppearance, 1);
    assert.equal(byValue, 4);
  });

test('a device delay is a tenth of a second, which the config draws 451 of', skipWithoutLab(), () => {
  // The independent closure on the unit, and it needs nothing but the config: the remote offers a
  // slider, and the label under it is drawn text. 451 of them, `( 0 sec )` through `( 45 sec )`,
  // contiguous in tenths with no gap, so a stored 80 is eight seconds and not eighty.
  const written = /^\(\s*([0-9]+(?:\.[0-9])?)\s*sec\s*\)$/;
  let drawn = 0;
  let silent = 0;
  for (const [name] of INVENTORY) {
    const c = parse(require_(name));
    const tenths = new Set<number>();
    for (const one of screenStrings(c, characterMap(c))) {
      const match = written.exec(one.text.trim());
      if (match !== null) tenths.add(Math.round(Number(match[1]) * 10));
    }
    // **Keyed on the storage and not on having delays**, which is section 235's correction to this
    // test: every architecture states a power on delay, and only the one that keeps it in a variable
    // offers the slider that draws these labels.
    if (!deviceDelays(c).some((one) => one.source === 'variable')) {
      assert.equal(tenths.size, 0, `${name}: no delay variable and yet a delay slider`);
      silent += 1;
      continue;
    }
    const sorted = [...tenths].sort((a, b) => a - b);
    assert.equal(sorted.length, 451, name);
    assert.equal(sorted[0], 0, name);
    assert.equal(sorted[sorted.length - 1], 450, name);
    assert.deepEqual(sorted.filter((one, at) => at > 0 && one !== (sorted[at - 1] as number) + 1),
      [], `${name}: the ladder has a gap`);
    // And every device's stored value is one of the positions the slider offers.
    for (const row of deviceDelays(c)) assert.ok(tenths.has(row.powerOn), `${name} ${row.group}`);
    // The same ladder a third time, from a third place: base slot 14's record for a delay variable
    // has one entry per position, which is what turns the stored number into something the firmware
    // can act on. Section 235.
    const perValue = new Set(valueMaps(c)?.map((one) => one.entries.length));
    assert.ok(perValue.has(sorted.length), `${name}: no value map with ${sorted.length} entries`);
    drawn += 1;
  }
  assert.equal(drawn, 3, 'the three arch 14 configs of INVENTORY');
  assert.equal(silent, 12);
});

test('base slot 15 is per model and states nothing about a device', skipWithoutLab(), () => {
  // **The refutation.** `docs/plans/002-the-roadmap.md` carried "which base slot 15 group holds a device's delays"<!--superseded-->
  // as the last reading before the first write that changes something, and the answer is that no
  // group does. Two controls make that a measurement rather than an absence: the group lengths are
  // identical within an architecture across containers holding 0 to 7 devices, and the values are
  // identical across containers of one **model** that hold different numbers of devices.
  const shapes = new Map<number, Set<string>>();
  const values = new Map<string, Set<number>>();
  let checked = 0;
  for (const name of DELAY_POPULATION) {
    const c = parse(require_(name));
    const groups = parameterGroups(c);
    if (groups === undefined) continue;
    const arch = c.architecture as number;
    (shapes.get(arch) ?? shapes.set(arch, new Set()).get(arch) as Set<string>)
      .add(groups.map((one) => one.values.length).join(','));
    const key = groups.map((one) => one.values.join(',')).join('|');
    (values.get(key) ?? values.set(key, new Set()).get(key) as Set<number>)
      .add(devices(c).length);
    checked += 1;
  }
  assert.equal(checked, 20);
  // One shape per architecture, over device counts that differ by seven.
  assert.deepEqual(
    [...shapes].map(([arch, set]) => [arch, set.size])
      .sort((a, b) => (a[0] as number) - (b[0] as number)),
    [[8, 1], [9, 1], [12, 1], [14, 1]]);
  // And the values are not counting devices either. Twenty containers carry five distinct value
  // sets, four of which are shared by containers holding **different** numbers of devices: one by
  // Harmony Ones holding 1, 3, 5 and 6, and one by arch 8 containers holding 3, 4, 6 and 7. The
  // fifth is the two Harmony 700 configs, one model and six devices each, so it is silent rather
  // than contrary.
  const spans = [...values.values()].map((one) => [...one].sort((a, b) => a - b));
  assert.equal(spans.length, 5);
  assert.equal(spans.filter((one) => one.length > 1).length, 4);
  assert.deepEqual(
    spans.sort((a, b) => b.length - a.length || a.join().localeCompare(b.join())),
    [[1, 3, 5, 6], [3, 4, 6, 7], [1, 4], [3, 4], [6]]);
});

test("a device's delay equals its default in every config here", skipWithoutLab(), () => {
  // Nobody in the corpus has ever moved one of these sliders on the remote. That matters twice: it
  // is why the two fields could be swapped without any test noticing, so this states which is which
  // from the name rather than from the value; and it says the delays a config carries are the ones
  // Logitech's own database gave the device, not something its owner tuned.
  let pairs = 0;
  for (const [name] of DELAYS) {
    for (const row of deviceDelays(parse(require_(name)))) {
      assert.equal(row.powerOn, row.defaultPowerOn, `${name} ${row.group}`);
      assert.equal(row.interDevice, row.defaultInterDevice, `${name} ${row.group}`);
      pairs += 1;
    }
  }
  assert.equal(pairs, 19);
});

test("Logitech's own button map agrees about which device an identifier is",
  skipUnless('calibration_h600'), () => {
    // **The external closure, and it is the only one available**: the join above is read off the
    // screen, so a second route has to come from outside the config. Logitech's service was asked
    // for the button maps of the account that generated this config, and its reply says which
    // device each button addresses, by the same numeric identifier. Both of its activities give
    // three buttons to one shared device, which is the receiver taking the volume, and the rest to
    // a device of their own.
    //
    // The reply lives in the lab, since it carries an account identity, and nothing about it is
    // quoted here: the test finds the shared identifier itself and asks our reader which group that
    // is, then asks the config which group both activities drive. No identifier appears in this
    // file.
    // `LAB!` rather than a guard: `skipUnless` cannot pass without a lab, so an `if` here would be
    // unreachable, and an unreachable guard reads as protection. `stated.test.ts` does the same.
    const path = join(LAB!, 'work', 'myharmony', 'responses', 'GET_MapList_skin71.json');
    const reply = JSON.parse(readFileSync(path, 'utf8')) as {
      ButtonMaps: { ActivityId?: unknown; Buttons?: { ButtonAction?: { DeviceId?: { Value?: number } } }[] }[];
    };
    const perActivity = reply.ButtonMaps
      .filter((one) => one.ActivityId !== undefined)
      .map((one) => new Set((one.Buttons ?? []).flatMap((button) => {
        const id = button.ButtonAction?.DeviceId?.Value;
        return typeof id === 'number' ? [id] : [];
      })));
    assert.equal(perActivity.length, 2, 'two activities on that account');
    const shared = [...perActivity[0] as Set<number>]
      .filter((one) => (perActivity[1] as Set<number>).has(one));
    assert.equal(shared.length, 1, 'exactly one device is in both activities');

    const c = parse(load('calibration_h600') as Uint8Array);
    const groups = deviceIdOfGroup(c);
    const ours = activities(c).map((one) => one.devices);
    assert.equal(ours.length, 2);
    const inBoth = (ours[0] as number[]).filter((one) => (ours[1] as number[]).includes(one));
    assert.deepEqual(inBoth, [groups.get(0) === shared[0] ? 0 : 2]);
    assert.equal(groups.get(inBoth[0] as number), shared[0],
      'the group both our activities drive is the device both their activities address');
  });

test("Logitech's own account states the same delays, in milliseconds", skipUnless('one_spare_myharmony'),
  () => {
    // **The external check on the whole reading**, section 235. Everything else that confirms a power
    // on delay is read out of a configuration; this is Logitech's own database, asked what the same
    // devices are set to. It answers in **milliseconds** and the configuration carries tenths of a
    // second, so the two should differ by exactly 100.
    //
    // The reply lives in the lab, since it carries an account identity, and is a **dated** capture:
    // the account is a live thing whose contents change, so a test that read whatever is there today
    // would be asserting about the future. Nothing here quotes a device: the join is by the name the
    // configuration itself carries, and the assertions are the factor and the count.
    const at = (file: string): unknown => JSON.parse(readFileSync(
      join(LAB!, 'work', 'myharmony', 'responses-account2', file), 'utf8'));
    const listed = (at('GetDevicesInAccount_20260831.json') as
      { GetDevicesInAccountResult: { Id: { Value: number }; Name: string }[] })
      .GetDevicesInAccountResult;
    const features = at('GetUserFeatures_20260831.json') as
      { GetUserFeaturesResult: { Key: { Value: number } | number; Value: { PowerOnDelay?: number }[] }[] };
    const milliseconds = new Map<string, number>();
    for (const pair of features.GetUserFeaturesResult) {
      const key = typeof pair.Key === 'number' ? pair.Key : pair.Key.Value;
      const power = pair.Value.find((one) => one.PowerOnDelay !== undefined);
      const device = listed.find((one) => one.Id.Value === key);
      if (power?.PowerOnDelay === undefined || device === undefined) continue;
      milliseconds.set(device.Name, power.PowerOnDelay);
    }
    assert.equal(milliseconds.size, 10, 'ten devices on that account record');

    const c = parse(load('one_spare_myharmony') as Uint8Array);
    let checked = 0;
    for (const row of deviceDelays(c)) {
      const theirs = milliseconds.get(row.name);
      assert.notEqual(theirs, undefined, `${row.name}: not on the account`);
      assert.equal(theirs, row.powerOn * 100, row.name);
      checked += 1;
    }
    // Four of the config's five devices; the fifth is a media player nothing switches on.
    assert.equal(checked, 4);
  });

test('the config carries the delay the account is set to and not the one it came with',
  skipUnless('one_spare_myharmony'), () => {
    // The same capture, scored against the wrong answer, and the wrong answer is really present in
    // the data rather than invented: `PowerFeature` states both the current delay and the default
    // Logitech's database gave the device, and on two of these four they differ, because their owner
    // has tuned them. The configuration takes the **current** one both times. Section 235.
    //
    // **The configuration's side is read by the inventory reader**, `deviceDelays`, and held against both
    // figures of the account record per device, joined by the name the configuration carries as in the
    // test above. Where the two figures differ, the reader's delay has to be the current one and not the
    // default, which is the claim; counting the differing pairs in the record alone, as this did before,
    // said something about the capture and nothing about the configuration.
    const at = (file: string): unknown => JSON.parse(readFileSync(
      join(LAB!, 'work', 'myharmony', 'responses-account2', file), 'utf8'));
    const listed = (at('GetDevicesInAccount_20260831.json') as
      { GetDevicesInAccountResult: { Id: { Value: number }; Name: string }[] })
      .GetDevicesInAccountResult;
    const features = at('GetUserFeatures_20260831.json') as {
      GetUserFeaturesResult: {
        Key: { Value: number } | number;
        Value: { PowerOnDelay?: number; DefaultPowerOnDelay?: number }[];
      }[];
    };
    const stated = new Map<string, { current: number; byDefault: number | undefined }>();
    let differing = 0;
    for (const pair of features.GetUserFeaturesResult) {
      const key = typeof pair.Key === 'number' ? pair.Key : pair.Key.Value;
      const power = pair.Value.find((one) => one.PowerOnDelay !== undefined);
      const device = listed.find((one) => one.Id.Value === key);
      if (power?.PowerOnDelay === undefined || device === undefined) continue;
      if (power.PowerOnDelay !== power.DefaultPowerOnDelay) differing += 1;

      stated.set(device.Name, {
        current: power.PowerOnDelay,
        byDefault: power.DefaultPowerOnDelay,
      });
    }
    assert.equal(differing, 2, 'two of the ten are tuned away from their catalogue default');

    const c = parse(load('one_spare_myharmony') as Uint8Array);
    const tuned: [number, number | undefined][] = [];
    let checked = 0;
    for (const row of deviceDelays(c)) {
      const theirs = stated.get(row.name);
      assert.notEqual(theirs, undefined, `${row.name}: not on the account`);
      assert.equal(row.powerOn * 100, theirs!.current, `${row.name}: the current delay`);
      checked += 1;
      if (theirs!.current === theirs!.byDefault) continue;

      // The wrong answer, present in the data: the catalogue's default for this device.
      assert.notEqual(row.powerOn * 100, theirs!.byDefault, `${row.name}: the default it came with`);
      tuned.push([row.powerOn * 100, theirs!.byDefault]);
    }
    assert.equal(checked, 4, 'the four devices of the configuration that have a power on delay');

    // Both tuned devices of the account are in this configuration, one raised and one lowered, so the
    // reader is held to the current figure from either side of the default: what the configuration
    // carries, in milliseconds, beside the default it did not take.
    assert.deepEqual(tuned, [[6000, 2000], [5000, 10000]]);
  });

/**
 * Every container that inlines a power on delay, with how many activity-and-device pairs it has and
 * how many of those the activity could ever feel. Section 236.
 *
 * Arch 14 (Harmony 600 and 700) is absent by construction: it keeps the delay in a state variable,
 * so `powerOnInstructions` finds none and `powerOnDelayReach` returns nothing. That is asserted
 * below rather than left implicit, because a reader that silently stopped finding delays would
 * otherwise turn this whole table into a row of zeroes and pass.
 */
const DELAY_REACH: readonly [string, number, number][] = [
  ['one_spare_before_sync', 1, 1],
  ['one_spare_after_sync', 1, 1],
  ['one_config', 16, 15],
  ['one_config_unprogrammed', 1, 1],
  ['arch8_config_a', 3, 2],
  ['arch8_config_b', 5, 4],
  ['arch8_config_c', 8, 6],
  ['arch8_config_d', 8, 6],
  ['h525_config', 5, 4],
  ['h525_config_2', 1, 1],
  ['arch8_config_880', 6, 2],
  ['arch8_config_885', 22, 20],
  ['calibration_one', 5, 4],
  ['calibration_favchannels', 5, 4],
  ['one_spare_myharmony', 14, 7],
  ['calibration_favzero', 14, 7],
  // The unit the hardware measurement of 1 September 2026 was made on, in the state it was in before
  // the write. Its "TV kijken" is the case in the flesh: the receiver's six seconds has a command
  // behind it and the television's five has nothing, and raising the television's to ten changed
  // nothing anybody could see.
  ['one_spare_20260830', 14, 7],
];

test('the delay table names exactly the containers the reports run the same totals over', () => {
  // Two population lists nobody compares drift apart, so this one is compared: `bin/devices.ts`
  // computes the totals the documents quote over `INLINE_DELAY_CONTAINERS`, and the table above is
  // what asserts them per container.
  assert.deepEqual(DELAY_REACH.map(([name]) => name), INLINE_DELAY_CONTAINERS);
});

for (const [name, pairs, felt] of DELAY_REACH) {
  test(`${name} has ${pairs} activity and device pairs with a power on delay, ${felt} of them felt`,
    skipUnless(name), () => {
      const reach = powerOnDelayReach(parse(load(name) as Uint8Array));
      assert.equal(reach.length, pairs);
      assert.equal(reach.filter((one) => one.laterCommands > 0).length, felt);
    });
}

test('a power on delay is felt only where the activity sends that device a second command',
  skipWithoutLab(), () => {
    // **The corpus half of section 236, and it is what explains a negative hardware result.** The
    // send queue tags every entry with a device and emits a command only when no earlier entry names
    // the same device, so a quantity delays exactly one thing: the next command to its own device.
    // An activity that sends a device its power code and nothing else cannot show that device's
    // delay at all, which is what happened on the bench on 1 September 2026 when the television's
    // was raised to ten seconds and nothing changed.
    let pairs = 0;
    let felt = 0;
    for (const [name] of DELAY_REACH) {
      const reach = powerOnDelayReach(parse(require_(name)));
      pairs += reach.length;
      felt += reach.filter((one) => one.laterCommands > 0).length;
    }
    assert.equal(pairs, 129, 'an activity and a device it switches on');
    assert.equal(felt, 92);
    assert.equal(pairs - felt, 37, 'delays no activity of theirs can show');
    // Not vacuous in either direction: both outcomes really occur, and they occur inside the same
    // configuration rather than one container being all of one kind.
    const mixed = DELAY_REACH.filter(([, all, some]) => some > 0 && some < all);
    assert.equal(mixed.length, 13, 'containers holding both kinds at once');
  });

test('arch 14 keeps the delay in a variable, so it has no pairs to count',
  skipUnless('h600_config', 'h700_config', 'h700_config_2', 'calibration_h600'), () => {
    // The control for the table above. Without it a `powerOnInstructions` that had stopped working
    // would report zero pairs everywhere and only the exact per container counts would notice.
    for (const name of ['h600_config', 'h700_config', 'h700_config_2', 'calibration_h600']) {
      assert.equal(powerOnDelayReach(parse(load(name) as Uint8Array)).length, 0, name);
    }
  });

test('the start sequence is the handler set entry tagged 1, and the other low tags are not it',
  skipWithoutLab(), () => {
    // What `ACTIVITY_START_TAG` rests on. Three tags below 0x80 appear across this corpus and the
    // walk from tag 1 is the one carrying the power on delays: every pair the table above counts is
    // found through it. The claim that would be too strong is that the others send nothing, and they
    // do send, so it is stated as a share rather than as an absence.
    let onStart = 0;
    let elsewhere = 0;
    for (const [name] of DELAY_REACH) {
      const c = parse(require_(name));
      const power = powerOnInstructions(c);
      for (const binding of activityBindings(c)) {
        const steps = activityStartSteps(c, binding.set);
        for (const [group, one] of power) {
          const here = steps.some((s) => s.kind === 'delay' && s.group === group && s.value === one.tenths);
          if (here) onStart += 1; else elsewhere += 1;
        }
      }
    }
    assert.equal(ACTIVITY_START_TAG, 1);
    assert.equal(onStart, 129, 'the pairs the table above counts, all of them reached through tag 1');
    // The rest are a device that activity does not switch on, which is the ordinary case and is why
    // the number is large: 62 activities times the devices each config has.
    assert.equal(elsewhere, 154);
  });
