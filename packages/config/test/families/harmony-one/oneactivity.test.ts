/**
 * The Harmony One's activity screens as our builder makes them, checked against every activity of Logitech's One
 * compiles, findings section 402: each activity rebuilt from its name and its
 * pads onto its own compile, lettered in ours, and its working screen and start up screen compared with
 * Logitech's part by part.
 *
 * **What the comparison leaves out, each by a design choice section 399 or the builder's docstring records**:
 * where a text starts across, since our letters are other widths and a centred text moves with them; a font
 * select before every label, which ours makes for the blending; which list a screen queues or a timer it starts,
 * since ours shares one where Logitech gives each screen its own with the same instructions; a picture drawn
 * twice over one pad; and screen instruction 1, which 23 of the 64 carry in a program their working screen calls,
 * with operands naming the whole screen, and which is unread. Everything
 * else is compared: the record's key map and handlers, every page's hit areas and bindings, and every text, by
 * its height and its words, and every picture, by where it is drawn.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { load, ONE_FAMILY, sampled, skipUnless, slow } from '@freeharmony-sdk/lab';
import { activities, activityScreens, type Container, parse } from '../../../src/index.ts';
import { modeRecords, taggedList, touchPages, valueMaps } from '../../../src/internal.ts';
import { touchOwner } from '../../../src/inventory/touch.ts';
import {
  ENTER_MODE, SELECT_BINDING_SET, SELECT_BINDING_SET_MASK, activityBindings, caseQueued, deviceListRowMode, devices, idleActivityValue,
} from '../../../src/inventory/inventory.ts';
import { SCREEN_CALL, SCREEN_DRAW_IMAGE, SCREEN_JUMP, SCREEN_SELECT_FONT, SCREEN_SWITCH_NARROW, SCREEN_TEXT_AT, SCREEN_TEXT_INLINE, screenProgram } from '../../../src/screens/screen.ts';
import { deviceListMenus } from '../../../src/shared/menus.ts';
import { startSwitchedOn } from '../../../src/shared/activities.ts';
import { ComposeError } from '../../../src/shared/core.ts';
import { textGlyphs } from '../../../src/shared/spelling.ts';
import { characterMap, decode } from '../../../src/screens/text.ts';
import { fontSets } from '../../../src/screens/font.ts';
import { measureSet } from '../../../src/drawing/fonttable.ts';
import { buildOneActivityScreens, oneActivityFonts } from '../../../src/families/harmony-one/activityscreen.ts';
import { checkOneCasePrograms, oneValueMapRoles } from '../../../src/families/harmony-one/caseprograms.ts';
import { ONE_CHOICES } from '../../../src/families/harmony-one/choices.ts';
import { fontsOfFace } from '../../../src/families/harmony-one/labels.ts';
import { letterOneDonor } from '../../../src/families/harmony-one/look.ts';
import '../../../src/support/resources.node.ts';
import { proves } from '@freeharmony-sdk/testkit/proof';

/** The Harmony One compiles that hold an activity, fifteen of the nineteen. */
const WITH_ACTIVITIES = ['one_config', 'one_config_unprogrammed', 'one_spare_after_sync', 'one_spare_myharmony', 'one_spare_20260830',
  'calibration_one', 'calibration_favchannels', 'calibration_favzero', 'compiled_protocols', 'compiled_protocols_2',
  'compiled_protocols_3', 'one_friend_asfound_config', 'one_friend_legacy_sync_config', 'phase7_before', 'phase7_after'] as const;

/**
 * Where a working screen page draws its six pad boxes, in reading order. Which key a box is comes from the touch area
 * under its middle: on a screen with a Favourites key every pad is one key along, 50 to 53, 43 and 44, where it is
 * 49 to 53 and 43 on the rest.
 */
const PAD_PLACES = [[6, 38], [89, 38], [6, 92], [89, 92], [6, 146], [89, 146]] as const;
const PAD_SIZE = [81, 50] as const;

const hex = (n: number): string => n.toString(16);

/** A screen reduced to what it does, the parts the file's docstring names left out. */
function shapeOf(c: Container, mode: number, self: { working: number; startup: number }) {
  const lists = c.actionLists() ?? [];
  const record = modeRecords(c)![mode]!;
  const hits = touchPages(c)!;
  const map = characterMap(c);
  const deviceLists = new Set(deviceListMenus(c).menus);
  const modeName = (m: number): string =>
    m === self.working ? 'working' : m === self.startup ? 'startup' : deviceLists.has(m) ? 'device list' : 'another mode';
  const instruction = (one: { opcode: number; operand: number }, depth: number): string => {
    if (one.opcode === 0x7f) return depth < 3 ? `[${(lists[one.operand] ?? []).map((i) => instruction(i, depth + 1)).join(' ')}]` : 'call';
    if (one.opcode === 0x7e) return `enter ${modeName(one.operand)}`;
    if (one.opcode === 0x72 || one.opcode === 0x71) return `${hex(one.opcode)} map`;
    if (one.opcode === 0x1f && (one.operand & 0xff00) === 0xeb00) return 'timer start';
    if (one.opcode === 0x1f && (one.operand & 0xff00) === 0xea00) return 'timer cancel';
    return `${hex(one.opcode)}:${hex(one.operand)}`;
  };
  const entry = (one: { tag: number; opcode: number; operand: number }): string =>
    `${hex(one.tag)}=${one.opcode === 0 && one.operand === 0 ? 'nothing' : instruction(one, 0)}`;
  let instructionOne = 0;
  const program = (address: number, depth: number): string[] => {
    const out: string[] = [];
    for (const one of screenProgram(c, address) ?? []) {
      const o = one.opcode;
      if (o === SCREEN_CALL && depth < 3) out.push('call{', ...program(one.targets[0] as number, depth + 1), '}');
      else if (o === SCREEN_TEXT_INLINE || o === SCREEN_TEXT_AT) {
        const glyphs = textGlyphs(c, one);
        out.push(`text at ${one.operands[1]} "${glyphs === undefined || map === undefined ? '?' : decode(glyphs, map)}"`);
      } else if (o === SCREEN_DRAW_IMAGE) {
        const drawn = `picture at ${one.operands[0]},${one.operands[1]}`;
        if (out.at(-1) !== drawn) out.push(drawn);
      } else if (o === SCREEN_SELECT_FONT) continue;
      else if (o === 17 && one.operands[2] === 0x7f) {
        const queued = lists[(one.operands[0] as number) | ((one.operands[1] as number) << 8)] ?? [];
        out.push(`queue [${queued.map((i) => instruction(i, 1)).join(' ')}]`);
      } else if (o === 1) instructionOne += 1;
      else if (o === SCREEN_SWITCH_NARROW || o === SCREEN_JUMP) out.push(`op ${o}`);
      else out.push(`op ${o} ${[...one.operands].map(hex).join(' ')}`);
    }
    return out;
  };
  const pages = record.pages.map((page) => ({
    hits: (hits.records[page.lead as number]?.areas ?? []).map((a) => `${a.code} at ${a.x},${a.y},${a.width},${a.height}`),
    list: (taggedList(c, page.list)?.entries ?? []).map(entry),
    program: program(page.program, 0),
  }));
  return { record: record.entries.map(entry), pages, instructionOne };
}

test('section 402: our builder rebuilds 52 of the 64 activities of Logitech\'s One compiles part for part, and each of the other 12 is a feature it does not build or a screen in a language other than English',
     slow(skipUnless(...WITH_ACTIVITIES)), () => {
  const tally = {
    activities: 0,
    same: 0,
    favourites: 0,
    gaps: 0,
    picturePads: 0,
    notLettered: 0,
    notEnglish: 0,
    instructionOne: 0,
    other: [] as string[],
  };
  for (const name of WITH_ACTIVITIES) {
    const original = parse(load(name) as Uint8Array);
    const screens = activityScreens(original)!.screens;
    tally.activities += screens.size;
    let c: Container;
    try {
      c = parse(letterOneDonor(original, ONE_CHOICES).bytes);
    } catch (error) {
      // A compile drawing a letter ours do not have; its activities are counted and not rebuilt. None since our letters
      // hold every Latin-1 letter, the Dutch compile's "ë" among them.
      assert.match((error as Error).message, /which our letters do not have/, name);
      tally.notLettered += screens.size;
      continue;
    }
    const lists = c.actionLists() ?? [];
    const map = characterMap(c)!;
    const deviceLists = new Set(deviceListMenus(c).menus);
    const records = modeRecords(c)!;
    const named = activities(c);
    const values = [...screens.keys()];
    const idle = idleActivityValue(c);
    let fresh = 0;
    while (values.includes(fresh) || fresh === idle) fresh += 1;
    for (const [value, working] of screens) {
      const activity = named.find((one) => one.activity === value)!;
      const startup = activity.modes[0] as number;
      const pages = records[working]!.pages;
      // What a pad holds is read off the page by its place: the key the touch area under its box reports, that
      // key's binding, and the text drawn inside the box.
      let favourites = false;
      const pads = pages.map((page) => {
        const entries = taggedList(c, page.list)?.entries ?? [];
        const areas = touchPages(c)!.records[page.lead as number]?.areas ?? [];
        const scans = PAD_PLACES.map(([x, y]) => touchOwner(areas, x + PAD_SIZE[0] / 2, y + PAD_SIZE[1] / 2)?.code);
        // A key other than a pad entering a screen that is not a device list: the Favourites key.
        favourites ||= entries.some((one) => !scans.includes(one.tag & 0x3f) && (lists[one.operand] ?? [])
          .some((i) => i.opcode === 0x7e && !deviceLists.has(i.operand)));
        const texts = (screenProgram(c, page.program) ?? []).filter((one) => one.opcode === SCREEN_TEXT_INLINE || one.opcode === SCREEN_TEXT_AT);
        return PAD_PLACES.flatMap(([x, y], k) => {
          const scan = scans[k];
          const bound = scan === undefined ? undefined : entries.find((one) => one.tag === (0x80 | scan));
          if (bound === undefined) return [];
          const words = texts.filter((one) => (one.operands[0] as number) >= x && (one.operands[0] as number) < x + PAD_SIZE[0]
            && (one.operands[1] as number) >= y && (one.operands[1] as number) < y + PAD_SIZE[1])
            .sort((a, b) => (a.operands[1] as number) - (b.operands[1] as number)).map((one) => decode(textGlyphs(c, one)!, map));
          const body = lists[bound.operand] ?? [];
          const list = body.length === 2 && body[0]!.opcode === 0x75 && body[1]!.opcode === 0x7f ? body[1]!.operand : bound.operand;
          return [{ label: words.join(' '), list }];
        });
      });
      // Favourite channels, which the builder has no input for.
      if (favourites) { tally.favourites += 1; continue; }
      if (pads.flat().some((one) => one.label === '')) { tally.picturePads += 1; continue; }
      // A page short of six before the last, which a list of rows does not state.
      if (pads.slice(0, -1).some((one) => one.length < PAD_PLACES.length)) { tally.gaps += 1; continue; }
      // The builder takes the fonts of the words it draws from the words the compile draws in English, "Devices" first,
      // so a compile whose screens are in another language, the Dutch one, is refused for the word it does not find.
      let built: ReturnType<typeof buildOneActivityScreens>;
      try {
        built = buildOneActivityScreens(c, fresh, activity.name as string, pads.flat(), {});
      } catch (error) {
        if (!(error instanceof ComposeError) || !/draws "Devices" in 0 fonts/.test(error.message)) throw error;
        tally.notEnglish += 1;
        continue;
      }
      const b = parse(built.bytes);
      const theirs = [shapeOf(c, working, { working, startup }), shapeOf(c, startup, { working, startup })];
      const ours = [shapeOf(b, built.mode, { working: built.mode, startup: built.startupMode }),
        shapeOf(b, built.startupMode, { working: built.mode, startup: built.startupMode })];
      if (theirs.some((one) => one.instructionOne > 0)) tally.instructionOne += 1;
      const strip = (one: ReturnType<typeof shapeOf>) => JSON.stringify({ record: one.record, pages: one.pages });
      if (theirs.every((one, k) => strip(one) === strip(ours[k]!))) tally.same += 1;
      else tally.other.push(`${name} ${activity.name}`);
    }
  }
  assert.deepEqual(tally, {
    activities: 64, same: 52, favourites: 8, gaps: 2, picturePads: 1, notLettered: 0, notEnglish: 1, instructionOne: 13, other: [],
  });
});

/** Each text a program draws, with the font set selected before it, following the programs it calls one deep. */
function textsWithFonts(c: Container, address: number): { font: number | undefined; y: number }[] {
  const out: { font: number | undefined; y: number }[] = [];
  let font: number | undefined;
  const walk = (at: number, depth: number): void => {
    for (const one of screenProgram(c, at) ?? []) {
      if (one.opcode === SCREEN_SELECT_FONT) font = one.operands[0];
      if (one.opcode === SCREEN_CALL && depth === 0) walk(one.targets[0] as number, 1);
      if (one.opcode === SCREEN_TEXT_INLINE || one.opcode === SCREEN_TEXT_AT) out.push({ font, y: one.operands[1] as number });
    }
  };
  walk(address, 0);
  return out;
}

/** The compiles of Logitech's for the Harmony One holding no activity, four of the nineteen. */
const WITHOUT_ACTIVITIES = ['harvest_one_two_devices', 'harvest_one_families_1', 'harvest_one_families_2', 'harvest_one_families_3'] as const;

test('section 402: every Logitech One compile with an activity holds two font sets of the start up title\'s face, draws every start up title in the one without a shadow and nothing at the title\'s height in the other, and the four compiles with none hold the shadowed one',
     skipUnless(...WITH_ACTIVITIES, ...WITHOUT_ACTIVITIES), () => {
  let titled = 0;
  for (const name of WITH_ACTIVITIES) {
    const c = parse(load(name) as Uint8Array);
    const sets = fontsOfFace(c, 'One15');
    assert.equal(sets.length, 2, name);
    const chosen = oneActivityFonts(c, ONE_CHOICES)[0]!.like;
    const other = sets.find((one) => one !== chosen);
    assert.ok(sets.includes(chosen) && other !== undefined, name);
    // The two have one ink and differ in their shadow: the titles' set has none.
    const shadow = (set: number): number | undefined => measureSet(c, (fontSets(c) ?? [])[set]!, characterMap(c)!).shadow;
    assert.deepEqual([shadow(chosen) ?? 0, (shadow(other) ?? 0) !== 0], [0, true], name);
    const records = modeRecords(c)!;
    for (const activity of activities(c)) {
      // Each activity's start up screen, its first mode, draws "Starting" and its name at the title's height
      // in the set the builder chose.
      const titles = records[activity.modes[0] as number]!.pages.flatMap((page) => textsWithFonts(c, page.program))
        .filter((one) => one.y === 124);
      assert.ok(titles.length > 0 && titles.every((one) => one.font === chosen), `${name} ${activity.name}`);
      titled += 1;
    }
    // The other set draws nothing at that height anywhere in the configuration.
    for (const record of records) {
      for (const page of record?.pages ?? []) {
        assert.ok(!textsWithFonts(c, page.program).some((one) => one.y === 124 && one.font === other), name);
      }
    }
  }
  assert.equal(titled, 64);
  // The four with none hold the shadowed one only.
  for (const name of WITHOUT_ACTIVITIES) {
    const c = parse(load(name) as Uint8Array);
    const sets = fontsOfFace(c, 'One15');
    assert.equal(sets.length, 1, name);
    assert.notEqual(measureSet(c, (fontSets(c) ?? [])[sets[0]!]!, characterMap(c)!).shadow ?? 0, 0, name);
  }
});

test('sections 402 and 424: each activity of Logitech\'s One compiles has a device list of its own holding every device once, as some devices and then the rest in the idle list\'s order; the devices its start switches on first, in that order, fits 61 of the 64 and refuses the other three, and its devices in infrared group order fits 12',
     skipUnless(...WITH_ACTIVITIES), () => {
  const tally = { lists: 0, idleComplete: 0, everyDevice: 0, headThenIdle: 0, headWithAnother: 0, switchedOn: 0, refused: 0, groupOrder: 0, idleOrder: 0 };
  for (const name of WITH_ACTIVITIES) {
    const c = parse(load(name) as Uint8Array);
    const actionLists = c.actionLists() ?? [];
    const records = modeRecords(c)!;
    const hits = touchPages(c)!.records;
    const { menus, marker } = deviceListMenus(c);
    // The device modes a device list's rows enter, in the order the rows stand on the screen: page by page, and
    // on a page by its touch area, the panel's y running upwards.
    const rows = (mode: number): number[] => records[mode]!.pages.flatMap((page) => {
      const areas = hits[page.lead as number]?.areas ?? [];
      return (taggedList(c, page.list)?.entries ?? []).flatMap((one) => {
        if (one.opcode !== 0x7f) return [];
        const entered = deviceListRowMode(actionLists[one.operand] ?? [], c.architecture, marker);
        const area = areas.find((a) => a.code === (one.tag & 0x3f));
        return entered === undefined || area === undefined ? [] : [{ entered, y: area.y, x: area.x }];
      }).sort((a, b) => (b.y - a.y) || (a.x - b.x)).map((one) => one.entered);
    });
    const named = activities(c);
    const own = new Map<number, number>();
    for (const activity of named) for (const mode of activity.modes) if (menus.includes(mode)) own.set(activity.activity, mode);
    // The list no activity enters is the one the Devices key opens with no activity running.
    const idle = rows(menus.find((mode) => ![...own.values()].includes(mode))!);
    const inventory = devices(c);
    if (idle.length === inventory.length && inventory.every((one) => idle.includes(one.mode as number))) tally.idleComplete += 1;
    const modeOfGroup = new Map(inventory.map((one) => [one.group, one.mode as number]));
    for (const activity of named) {
      const mode = own.get(activity.activity);
      if (mode === undefined) continue;
      tally.lists += 1;
      const actual = rows(mode);
      const same = (order: number[]): boolean => JSON.stringify(order) === JSON.stringify(actual);
      if (actual.length === idle.length && new Set(actual).size === actual.length && actual.every((one) => idle.includes(one))) tally.everyDevice += 1;
      // The activity's devices, by infrared group.
      const mine = activity.devices.map((group) => modeOfGroup.get(group) as number);
      // The order section 402 called the 600 family's and which is not: the activity's devices by infrared group.
      if (same([...mine, ...idle.filter((one) => !mine.includes(one))])) tally.groupOrder += 1;
      // The 600 family's rule, section 352, shared since section 424: the devices the start switches on, in that
      // order. Refused where the start switches on two devices with no power variable, whose places it cannot tell.
      try {
        const head = startSwitchedOn(c, activity.set, idle, activity.name ?? `activity ${activity.activity}`);
        if (same([...head, ...idle.filter((one) => !head.includes(one))])) tally.switchedOn += 1;
      } catch (error) {
        if (!(error instanceof ComposeError)) throw error;
        tally.refused += 1;
      }
      if (same(idle)) tally.idleOrder += 1;
      // The shortest head holding the activity's devices after which the rest follow in the idle order.
      for (let k = 0; k <= actual.length; k += 1) {
        const head = actual.slice(0, k);
        if (!mine.every((one) => head.includes(one)) || !same([...head, ...idle.filter((one) => !head.includes(one))])) continue;
        tally.headThenIdle += 1;
        if (head.some((one) => !mine.includes(one))) tally.headWithAnother += 1;
        break;
      }
    }
  }
  assert.deepEqual(tally, {
    lists: 64, idleComplete: 15, everyDevice: 64, headThenIdle: 64, headWithAnother: 32, switchedOn: 61, refused: 3, groupOrder: 12, idleOrder: 8,
  });
});

test('section 402: screen instruction 1 stands on the working screens of 23 of Logitech\'s 64 One activities, one call deep, naming the whole screen, and on no start up screen',
     skipUnless(...WITH_ACTIVITIES), () => {
  const seen = new Map<string, number>();
  let carriers = 0;
  for (const name of WITH_ACTIVITIES) {
    const c = parse(load(name) as Uint8Array);
    const records = modeRecords(c)!;
    for (const [value, working] of activityScreens(c)!.screens) {
      const activity = activities(c).find((one) => one.activity === value)!;
      const found = (mode: number): string[] => records[mode]!.pages.flatMap((page) => {
        const out: string[] = [];
        const walk = (at: number, depth: number): void => {
          for (const one of screenProgram(c, at) ?? []) {
            if (one.opcode === SCREEN_CALL && depth < 3) walk(one.targets[0] as number, depth + 1);
            if (one.opcode === 1) out.push(`depth ${depth}: ${[...one.operands].join(' ')}`);
          }
        };
        walk(page.program, 0);
        return out;
      });
      assert.deepEqual(found(activity.modes[0] as number), [], `${name} ${activity.name}`);
      const here = found(working);
      if (here.length > 0) carriers += 1;
      for (const one of here) seen.set(one, (seen.get(one) ?? 0) + 1);
    }
  }
  assert.equal(carriers, 23);
  // The One's screen is 176 by 220.
  assert.deepEqual([...seen.keys()], ['depth 1: 0 0 176 220 0 0']);
});

/** The four records an activity's case goes in, by the One family's catalogue, section 416. */
const ACTIVITY_ROLES = ['devices', 'devices unread', 'working', 'select'] as const;

test('an activity our builder composes onto each Logitech One compile walked, the pair on a step and all nineteen and their tally in the slow tier, takes a case in the four records every activity of theirs has one in, the unread copy of the Devices record among them, and base slot 11\'s table then names its cases as their compiler names every case, the case programs\' builder rebuilding the file with the table it generates',
     skipUnless(...WITH_ACTIVITIES, ...WITHOUT_ACTIVITIES), () => {
  proves(21, ['harmony-one'], ['docs/test-notes/harmony-one.md#the-empty-configuration-and-the-setup-on-it']);
  // Section 402's method: each compile lettered in ours, as `composeSetup` letters its donor, and an activity built
  // onto it under a fresh number. Its pads do not matter here, so it has none.
  const tally = { compiles: 0, theirs: 0, notLettered: [] as string[], notEnglish: [] as string[] };
  const walked = sampled(ONE_FAMILY, [...WITH_ACTIVITIES, ...WITHOUT_ACTIVITIES]);
  for (const name of walked) {
    let c: Container;
    try {
      c = parse(letterOneDonor(parse(load(name) as Uint8Array), ONE_CHOICES).bytes);
    } catch {
      tally.notLettered.push(name);
      continue;
    }
    const { records, idle } = oneValueMapRoles(c);
    const values = [...new Set(activityBindings(c).map((one) => one.activity))];
    // Per activity value, the cases held at it among the four records keyed by the activity; the other records are
    // keyed by the location, a picker's cell or a toggle, whose values an activity's may equal.
    const casesAt = (cc: Container, value: number) => ACTIVITY_ROLES.flatMap((role) => {
      const target = valueMaps(cc)![records.get(role)!]!.entries.find(([key]) => key === value)?.[1];
      return target === undefined ? [] : [{ role, queued: caseQueued(cc, target)! }];
    });
    // Logitech's: every activity a case in all four, the unread copy's queuing what the Devices record's does.
    for (const value of values) {
      const theirs = casesAt(c, value);
      assert.deepEqual(theirs.map((one) => one.role), [...ACTIVITY_ROLES], `${name}: activity ${value}`);
      assert.deepEqual(theirs[1]!.queued, theirs[0]!.queued, `${name}: activity ${value}`);
      tally.theirs += 1;
    }
    const entries = checkOneCasePrograms(c).entries;
    let fresh = 0;
    while (values.includes(fresh) || fresh === idle) fresh += 1;
    // A compile whose screens are in another language is refused for the English word the builder takes a font from.
    let built: ReturnType<typeof buildOneActivityScreens>;
    try {
      built = buildOneActivityScreens(c, fresh, 'Test', [], {});
    } catch (error) {
      if (!(error instanceof ComposeError) || !/draws "Devices" in 0 fonts/.test(error.message)) throw error;
      tally.notEnglish.push(name);
      continue;
    }
    const b = parse(built.bytes);
    // Ours: the same four records, the two under Devices entering the idle device list, which the One family then
    // points at a list of the activity's own, `withOneActivityDeviceList`, section 424, working its working screen,
    // select its keypad map. On the four compiles with no activity the unread copy is the record the composer used to pass by.
    const idleList = caseQueued(c, valueMaps(c)![records.get('devices')!]!.entries.find(([key]) => key === idle)![1])!;
    assert.deepEqual(casesAt(b, fresh).map((one) => [one.role, one.queued.opcode, one.queued.operand]), [
      ['devices', idleList.opcode, idleList.operand], ['devices unread', idleList.opcode, idleList.operand],
      ['working', ENTER_MODE, built.mode], ['select', SELECT_BINDING_SET, SELECT_BINDING_SET_MASK | built.set!],
    ], name);
    // And the table: the case programs' builder generates it whole by the rule every compile of theirs follows and
    // rebuilds the composed file byte for byte, four entries longer than the compile's. Before
    // the case programs were built, section 416, this refused, the generated table naming cases the composed one did
    // not.
    assert.equal(checkOneCasePrograms(b).entries, entries + 4, name);
    tally.compiles += 1;
  }
  // One compile of two devices has no single device mode header to letter by, refused by the letterer and not composed
  // onto; the Dutch compile is lettered, since our letters hold its "ë", and its activity's cases are counted, but the
  // builder finds no "Devices" on its screens to take a font from and refuses it. The 64 of theirs are section 402's.
  // A tally of all nineteen, so asserted when the slow tier walks all nineteen.
  if (walked.length === ONE_FAMILY.full.length) {
    assert.deepEqual(tally, {
      compiles: 17,
      theirs: 64,
      notLettered: ['harvest_one_families_1'],
      notEnglish: ['one_friend_asfound_config'],
    });
  } else {
    assert.equal(tally.compiles, walked.length, 'the pair are both lettered and composed onto');
  }
});
