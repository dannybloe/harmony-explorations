/**
 * The Harmony One's look in our own pictures, findings section 399: what
 * Logitech's nineteen Harmony One compiles draw on their pads, and the family's steps that draw ours instead,
 * the device look, each screen entry's look, decision 53, and the labels centred by their letters.
 *
 * The measurements come first, each over the whole population and asserted as a census rather than a bound,
 * then the steps, each run on one of Logitech's compiles and checked against what it was asked to do.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { load, ONE_FAMILY, skipUnless } from '@freeharmony-sdk/lab';
import { type Container, activityScreens, deviceModeMaps, parse } from '../../../src/index.ts';
import { composeDevice, composeDeviceScreen } from '../../../src/build.ts';
import { modeRecords, taggedList, touchPages } from '../../../src/internal.ts';
import { bitmapPixels, renderVariants } from '../../../src/screens/render.ts';
import { rgb565, rgbTo565 } from '../../../src/screens/png.ts';
import {
  bitmapAt, reachablePrograms, SCREEN_CALL, SCREEN_DRAW_IMAGE, SCREEN_END, SCREEN_JUMP, SCREEN_SWITCH_NARROW, SCREEN_TEXT_AT,
  SCREEN_SELECT_FONT, SCREEN_TEXT_INLINE, screenProgram,
} from '../../../src/screens/screen.ts';
import { characterMap, decode } from '../../../src/screens/text.ts';
import { textGlyphs } from '../../../src/shared/spelling.ts';
import { activityTitleFont } from '../../../src/families/harmony-one/activityscreen.ts';
import { padLabelShifts, withCentredPadLabels } from '../../../src/families/harmony-one/centring.ts';
import { ONE_CHOICES } from '../../../src/families/harmony-one/choices.ts';
import { withScreenEntryLooks } from '../../../src/families/harmony-one/entrylooks.ts';
import { oneActivityScreenItems, oneScreenItems } from '../../../src/families/harmony-one/screenitems.ts';
import { letterOneDonor } from '../../../src/families/harmony-one/look.ts';
import { withOneDeviceLook } from '../../../src/families/harmony-one/devicelook.ts';
import { ONE_PAD_HEIGHT, ONE_PAD_WIDTH } from '../../../src/families/harmony-one/labels.ts';
import { DEVICE_PAGE_SLOTS, MODE_TITLE_X, MODE_TITLE_Y, withPageKeyLights } from '../../../src/families/harmony-one/menus.ts';
import { ACTION_LIST_TABLE_SLOT, archSlot } from '../../../src/container/gspm.ts';
import { oneScreenLightTimer, withScreenLight } from '../../../src/families/harmony-one/screenlight.ts';
import { timers } from '../../../src/container/tables.ts';
import { restamped } from '../../../src/shared/core.ts';
import '../../../src/support/resources.node.ts';

/** The nineteen Harmony One compiles, as `fonttable.test.ts`'s. */
const ONE_COMPILES = ONE_FAMILY.full;

const containerOf = (name: string): Container => parse(load(name) as Uint8Array);

const u24 = (bytes: Uint8Array, at: number): number => (bytes[at] as number) | ((bytes[at + 1] as number) << 8) | ((bytes[at + 2] as number) << 16);
/** The codes a device page's pads and then its two keys take, section 417: the pads 48 up, then 43 and 44 once they run out. */
const HIT_ORDER = [48, 49, 50, 51, 52, 53, 43, 44];

/** A page's instructions, its own and its chrome's, following every transfer. */
function pageInstructions(c: Container, program: number) {
  const roots = [program];
  for (const one of screenProgram(c, program) ?? []) if (one.opcode === SCREEN_CALL && one.targets[0] !== undefined) roots.push(one.targets[0]);
  return [...reachablePrograms(c, roots).values()].flat();
}

/** Every pad a page draws, at one of the six places, with the text instructions inside it. */
function pads(c: Container, program: number) {
  const all = pageInstructions(c, program);
  return all.filter((one) => one.opcode === SCREEN_DRAW_IMAGE
    && DEVICE_PAGE_SLOTS.some(([x, y]) => x === one.operands[0] && y === one.operands[1]))
    .map((draw) => {
      const [x, y] = [draw.operands[0] as number, draw.operands[1] as number];
      const texts = all.filter((one) => (one.opcode === SCREEN_TEXT_INLINE || one.opcode === SCREEN_TEXT_AT)
        && (one.operands[0] as number) >= x && (one.operands[0] as number) < x + ONE_PAD_WIDTH
        && (one.operands[1] as number) >= y && (one.operands[1] as number) < y + ONE_PAD_HEIGHT);
      return { draw, x, y, picture: u24(draw.operands, 2), texts };
    });
}

/** `#rrggbb` of a mean of RGB565 pixels. */
const hex = (rgb: readonly number[]): string => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** A pad picture's mean colour, its rim and corners left out. */
function meanOf(c: Container, picture: number): string | undefined {
  const bitmap = bitmapAt(c, picture);
  const pixels = bitmap === undefined ? undefined : bitmapPixels(c, bitmap);
  if (pixels === undefined) return undefined;
  const sum = [0, 0, 0];
  let n = 0;
  for (let y = 2; y < pixels.length - 2; y += 1) {
    for (let x = 3; x < (pixels[0]?.length ?? 0) - 3; x += 1) {
      const p = pixels[y]?.[x];
      if (p === undefined) continue;
      rgb565(p).forEach((v, k) => { sum[k] = (sum[k] as number) + v; });
      n += 1;
    }
  }
  return hex(sum.map((v) => v / n));
}

/** The pixel at (x, y) of a picture, as RGB565. */
function pixelOf(c: Container, picture: number, x: number, y: number): number | undefined {
  const bitmap = bitmapAt(c, picture);
  return bitmap === undefined ? undefined : bitmapPixels(c, bitmap)?.[y]?.[x];
}

const to565 = (colour: string): number => rgbTo565(...([1, 3, 5].map((k) => parseInt(colour.slice(k, k + 2), 16)) as [number, number, number]));

test('section 399: an activity\'s working screen draws its title in the activity menu header\'s font on every page of the fifteen One compiles with activities, and never in a device page\'s',
     skipUnless(...ONE_COMPILES), () => {
  const pages: Record<string, number> = {};
  for (const name of ONE_COMPILES) {
    const c = containerOf(name);
    const shown = activityScreens(c);
    if (shown === undefined || shown.screens.size === 0) continue;
    const records = modeRecords(c)!;
    const menu = activityTitleFont(c);
    const deviceFonts = new Set<number>();
    for (const { mode } of deviceModeMaps(c)) {
      renderVariants(c, records[mode]!.pages[0]!.program, 1, (text) => {
        if (text.x === MODE_TITLE_X && text.y === MODE_TITLE_Y) deviceFonts.add(text.font);
      });
    }
    assert.ok(!deviceFonts.has(menu), `${name}: the menu's title font is a device page's too`);
    let n = 0;
    for (const mode of new Set(shown.screens.values())) {
      for (const page of records[mode]?.pages ?? []) {
        let font: number | undefined;
        renderVariants(c, page.program, 1, (text) => {
          if (text.x === MODE_TITLE_X && text.y === MODE_TITLE_Y && !text.covered) font = text.font;
        });
        if (font === undefined) continue;
        assert.equal(font, menu, `${name}: a working page's title is in font ${font}`);
        n += 1;
      }
    }
    pages[name] = n;
  }
  assert.deepEqual(pages, {
    one_config: 15, one_config_unprogrammed: 2, one_spare_after_sync: 1, one_spare_myharmony: 9, one_spare_20260830: 11,
    calibration_one: 4, calibration_favchannels: 4, calibration_favzero: 9, compiled_protocols: 11, compiled_protocols_2: 11,
    compiled_protocols_3: 11, one_friend_asfound_config: 1, one_friend_legacy_sync_config: 4, phase7_before: 4, phase7_after: 4,
  });
});

test('section 399: Logitech\'s device pad averages #ae6a37 on all eighteen One compiles with a device page, and the plain activity pad #2b98ba on fifteen',
     skipUnless(...ONE_COMPILES), () => {
  const device = new Map<string, number>();
  let plainActivity = 0;
  for (const name of ONE_COMPILES) {
    const c = containerOf(name);
    const records = modeRecords(c)!;
    const deviceModes = new Set(deviceModeMaps(c).map((one) => one.mode));
    const working = new Set(activityScreens(c)?.screens.values() ?? []);
    const means = { device: new Set<string>(), activity: new Set<string>() };
    records.forEach((record, mode) => {
      const kind = deviceModes.has(mode) ? 'device' : working.has(mode) ? 'activity' : undefined;
      if (kind === undefined) return;
      for (const page of record.pages) for (const pad of pads(c, page.program)) means[kind].add(meanOf(c, pad.picture)!);
    });
    for (const mean of means.device) device.set(mean, (device.get(mean) ?? 0) + 1);
    if (means.activity.has('#2b98ba')) plainActivity += 1;
  }
  assert.deepEqual(Object.fromEntries(device), { '#ae6a37': 18 });
  assert.equal(plainActivity, 15);
});

test('section 399: only two One compiles draw a picture of its own under a colour button\'s word, one each for Red, Green, Yellow and Blue',
     skipUnless(...ONE_COMPILES), () => {
  const found: Record<string, string[]> = {};
  for (const name of ONE_COMPILES) {
    const c = containerOf(name);
    const map = characterMap(c)!;
    // Every picture drawn at a pad place, with every word drawn on it.
    const words = new Map<number, Set<string>>();
    for (const record of modeRecords(c)!) {
      for (const page of record.pages) {
        for (const pad of pads(c, page.program)) {
          const label = pad.texts.map((one) => { const glyphs = textGlyphs(c, one); return glyphs === undefined ? '' : decode(glyphs, map); }).join(' ').trim();
          words.set(pad.picture, (words.get(pad.picture) ?? new Set()).add(label));
        }
      }
    }
    // A picture of its own: drawn under one colour word only, and with a centre unlike its edge, which a plain
    // pad that happens to be drawn only under colour words is not.
    const own = [...words].filter(([picture, labels]) => labels.size === 1 && /^(Red|Green|Yellow|Blue)$/.test([...labels][0]!)
      && pixelOf(c, picture, 40, 25) !== pixelOf(c, picture, 10, 25));
    if (own.length > 0) found[name] = own.map(([, labels]) => [...labels][0]!).sort();
  }
  assert.deepEqual(found, {
    one_config: ['Blue', 'Green', 'Red', 'Yellow'],
    one_config_unprogrammed: ['Blue', 'Green', 'Red', 'Yellow'],
  });
});

test('section 399: on a One device page a pad\'s label lines sit at 20, at 15 and 26, or at 9, 20 and 31 pixels into the pad',
     skipUnless(...ONE_COMPILES), () => {
  const heights = new Map<string, number>();
  for (const name of ONE_COMPILES) {
    const c = containerOf(name);
    const records = modeRecords(c)!;
    for (const { mode } of new Map(deviceModeMaps(c).map((one) => [one.mode, one])).values()) {
      for (const page of records[mode]!.pages) {
        for (const pad of pads(c, page.program)) {
          if (pad.texts.length === 0) continue;
          const key = pad.texts.map((one) => (one.operands[1] as number) - pad.y).join(',');
          heights.set(key, (heights.get(key) ?? 0) + 1);
        }
      }
    }
  }
  assert.deepEqual(Object.fromEntries(heights), { 20: 2504, '15,26': 683, '9,20,31': 45 });
});

test('section 399: centring moves each pad label of Logitech\'s compile of two devices up by one or two pixels, moves nothing on a second pass, and puts back a label moved down',
     skipUnless('harvest_one_two_devices'), () => {
  const c = containerOf('harvest_one_two_devices');
  const shifts = padLabelShifts(c);
  const tally = new Map<number, number>();
  for (const shift of shifts.values()) tally.set(shift, (tally.get(shift) ?? 0) + 1);
  assert.deepEqual(Object.fromEntries(tally), { '-2': 348, '-1': 20 });
  const centred = withCentredPadLabels(c);
  assert.ok(centred.allChecksPass);
  assert.ok([...padLabelShifts(centred).values()].every((shift) => shift === 0), 'a second pass moves a label');
  // Every byte the step changed is a moved text's y, and nothing else, the restamped checksum aside.
  const changed = [...c.blob.keys()].filter((at) => c.blob[at] !== centred.blob[at] && at < c.blob.length - 6);
  assert.deepEqual(changed, [...shifts].filter(([, shift]) => shift !== 0).map(([at]) => at + 2).sort((a, b) => a - b));
  // The control: one label pushed three pixels down is put back where the step put it.
  const [at] = [...shifts.keys()];
  const pushed = Uint8Array.from(centred.blob);
  pushed[at! + 2] = (pushed[at! + 2] as number) + 3;
  assert.equal(padLabelShifts(parse(pushed)).get(at!), -3);
});

test('section 399: the device look points every device page pad at a box in the family\'s device colour, and leaves the rest of the screen',
     skipUnless('harvest_one_two_devices'), () => {
  const c = containerOf('harvest_one_two_devices');
  const looked = withOneDeviceLook(c, ONE_CHOICES, () => undefined);
  assert.ok(looked.allChecksPass);
  const records = modeRecords(looked)!;
  const fill = to565(ONE_CHOICES.deviceBox.fill);
  let n = 0;
  for (const { mode } of new Map(deviceModeMaps(looked).map((one) => [one.mode, one])).values()) {
    for (const page of records[mode]!.pages) {
      for (const pad of pads(looked, page.program)) {
        assert.equal(pixelOf(looked, pad.picture, 40, 25), fill);
        n += 1;
      }
    }
  }
  assert.ok(n > 0);
  // Logitech's pads were not in that colour, so the check above can fail.
  const before = modeRecords(c)!;
  const [first] = deviceModeMaps(c);
  const [pad] = pads(c, before[first!.mode]!.pages[0]!.program);
  assert.notEqual(pixelOf(c, pad!.picture, 40, 25), fill);
});

test('decision 53: by default a pad named Red, Green, Yellow or Blue on a device page or a working screen keeps its word and gains a circle in the family\'s colour where the word fits in one, and every other draw stays; on Logitech\'s pages, which select a font once a page, no word changes ink',
     skipUnless('one_config'), () => {
  // Lettered in ours first, as the composed path letters its donor, so every font has a face.
  const lettered = letterOneDonor(containerOf('one_config'), ONE_CHOICES);
  const c = parse(lettered.bytes);
  const deviceModes = new Set(deviceModeMaps(c).map((one) => one.mode));
  const working = new Set(activityScreens(c)?.screens.values() ?? []);
  const isColour = (label: string): boolean => /^(Red|Green|Yellow|Blue)$/.test(label);
  // Per configuration: the pad draws under a colour word on the pages the look draws, each with the font its word is
  // selected in, and every other picture draw of every page.
  const census = (x: Container) => {
    const map = characterMap(x)!;
    const named: [string, number | undefined][] = [];
    let others = 0;
    modeRecords(x)!.forEach((record, mode) => {
      for (const page of record.pages) {
        const instructions = pageInstructions(x, page.program);
        const all = pads(x, page.program);
        const padAt = new Set(all.map((pad) => pad.draw.start));
        others += instructions.filter((one) => one.opcode === SCREEN_DRAW_IMAGE && !padAt.has(one.start)).length;
        for (const pad of all) {
          const label = pad.texts.map((one) => { const glyphs = textGlyphs(x, one); return glyphs === undefined ? '' : decode(glyphs, map); }).join(' ').trim();
          const looked = deviceModes.has(mode) || working.has(mode);
          const select = instructions.find((one) => one.start === pad.draw.start + pad.draw.length);
          if (looked && isColour(label)) named.push([label, select?.opcode === SCREEN_SELECT_FONT ? select.operands[0] : undefined]);
          else others += 1;
        }
      }
    });
    return { named, others };
  };
  // What each colour pad shows, as the family's screen reader reads it back, `padLook`.
  const shown = (x: Container): Record<string, number> => {
    const tally: Record<string, number> = {};
    const count = (where: string, item: { readonly label: string; readonly circle?: string | false }) => {
      if (!isColour(item.label)) return;
      const key = `${where} ${item.label} ${item.circle === false ? 'no circle' : item.circle}`;
      tally[key] = (tally[key] ?? 0) + 1;
    };
    for (const { mode } of new Map(deviceModeMaps(x).map((one) => [one.mode, one])).values()) {
      for (const item of oneScreenItems(x, mode)) count('device', item);
    }
    for (const items of oneActivityScreenItems(x).values()) for (const item of items) count('activity', item);
    return tally;
  };

  const before = census(c);
  const drawn = withScreenEntryLooks(c, lettered.faces, ONE_CHOICES);
  assert.ok(drawn.container.allChecksPass);
  const after = census(drawn.container);

  // Every colour word still drawn, and no other draw lost or gained.
  assert.equal(before.named.length, 20);
  assert.deepEqual(after.named.map(([label]) => label).sort(), before.named.map(([label]) => label).sort());
  assert.equal(after.others, before.others);

  // Before, Logitech's pictures: a disc on the working screen's four and plain pads on the device pages. After, ours: a
  // circle under every word that fits in one, which on a device page "Yellow" in the pad font does not, so it keeps the
  // plain box, as a default circle is left out where its word does not fit.
  assert.deepEqual(shown(c), {
    'device Red no circle': 3, 'device Green no circle': 3, 'device Yellow no circle': 3, 'device Blue no circle': 3,
    'activity Red red': 1, 'activity Green green': 1, 'activity Yellow yellow': 1, 'activity Blue blue': 1,
  });
  assert.deepEqual(shown(drawn.container), {
    'device Red red': 3, 'device Green green': 3, 'device Yellow no circle': 3, 'device Blue blue': 3,
    'activity Red red': 1, 'activity Green green': 1, 'activity Yellow yellow': 1, 'activity Blue blue': 1,
  });

  // The ink: a word takes the dark one through a select of its own, which our pages draw before every pad and
  // Logitech's draw once a page, so here no copy in the dark ink is made and every word keeps its font. Our pages'
  // words on green and yellow in the dark ink are the composed setup's, `composesetup.test.ts`.
  assert.deepEqual(drawn.darkCopies, []);
  assert.deepEqual(after.named.map(([, font]) => font), before.named.map(([, font]) => font));

});

test('section 400: the step that lights a screen\'s page keys leaves the 28 multi page screens of the everyday One\'s configuration as they are, and puts back a call cut from one',
     skipUnless('one_config'), () => {
  const c = containerOf('one_config');
  const lists = c.actionLists()!;
  const records = modeRecords(c)!;
  // Every screen of the everyday One's configuration whose entry already makes the call is left byte for byte.
  let screens = 0;
  let untouched = 0;
  records.forEach((record, mode) => {
    if (record.pages.length < 2) return;
    screens += 1;
    if (withPageKeyLights(c, mode) === c) untouched += 1;
  });
  assert.deepEqual({ screens, untouched }, { screens: 28, untouched: 28 });
  // The control: the device list's call switching the amber pair on, mode 57's, pointed at the list beside it
  // instead, a same length edit; the step puts the call back, and only that.
  const enter = records[57]!.entries.find((one) => one.tag === 6)!.operand;
  const listAt = c.blobOffsetOf(c.pointerArray(archSlot(12, ACTION_LIST_TABLE_SLOT))![enter]!)!;
  const call = lists[enter]!.findIndex((one) => one.opcode === 0x7f && lists[one.operand]!.some((i) => i.operand === 0xc022));
  assert.equal(call, 1);
  const bytes = Uint8Array.from(c.blob);
  bytes.set([0, 0], listAt + 1 + 3 * call);
  const without = parse(restamped(bytes));
  const back = withPageKeyLights(without, 57);
  assert.equal(back.blob.length, without.blob.length + 3);
  const entering = back.actionLists()![enter]!;
  assert.ok(entering.some((one) => one.opcode === 0x7f && lists[one.operand]?.[0]?.operand === 0xc022));
  // Only that: every other list as it was, by content.
  const show = (list: readonly { opcode: number; operand: number }[] | undefined) => JSON.stringify(list?.map((i) => [i.opcode, i.operand]));
  const before = without.actionLists()!;
  const changed = back.actionLists()!.flatMap((list, k) => (show(list) === show(before[k]) ? [] : [k]));
  assert.deepEqual(changed, [enter]);
});

test('section 401: every device page of the One compiles closes on the two arm switch, and every one whose hit page offers both keys below the screen binds both',
     skipUnless(...ONE_COMPILES), () => {
  const tally = { containers: 0, pages: 0, switched: 0, offering: 0, bindsBoth: 0, bindsOne: 0, boundNotOffered: 0 };
  for (const name of ONE_COMPILES) {
    const c = containerOf(name);
    const records = modeRecords(c)!;
    const hits = touchPages(c)!;
    const modes = new Set(deviceModeMaps(c).map((one) => one.mode));
    if (modes.size > 0) tally.containers += 1;
    for (const mode of modes) {
      for (const page of records[mode]!.pages) {
        tally.pages += 1;
        const closing = (screenProgram(c, page.program) ?? []).at(-1);
        if (closing?.opcode === SCREEN_SWITCH_NARROW && closing.operands[1] === 2) tally.switched += 1;
        const codes = (hits.records[page.lead!]?.areas ?? []).map((area) => area.code);
        const offers = codes.includes(43) && codes.includes(44);
        const entries = taggedList(c, page.list)?.entries ?? [];
        const bound = [43, 44].filter((scan) => entries.some((one) => one.tag === (0x80 | scan) && one.opcode !== 0)).length;
        if (offers) {
          tally.offering += 1;
          if (bound === 2) tally.bindsBoth += 1;
          if (bound === 1) tally.bindsOne += 1;
        } else if (bound > 0) {
          tally.boundNotOffered += 1;
        }
      }
    }
  }
  // Eighteen of the nineteen have a device page; the pages that do not offer both are a device's short last page.
  assert.deepEqual(tally,
    { containers: 18, pages: 571, switched: 571, offering: 508, bindsBoth: 508, bindsOne: 0, boundNotOffered: 14 });
});

test('section 401, rebuilt by section 420: a composed device page binds the keys below the screen at the codes after its pads as the configuration\'s own device pages do, and closes on their switch, and a configuration whose device pages bind no keys is refused',
     skipUnless('harvest_one_two_devices'), () => {
  // **This test asserted a copy until section 420**: the composer took the first device page of Logitech's that
  // binds both keys and copied its two bindings and its switch's arms, and with none to copy it closed plainly.
  // The device pages are built by the template now, `devicepages.ts`, so a composed page binds the keys at the two
  // codes after its pads (43 and 44 on a page of six, 49 and 50 on a page of one) and the right key runs a list of
  // its own, as each of Logitech's pages does; what has to agree with the configuration's own pages is the left
  // key's value map, the right key's instructions, and what the switch's arms draw.
  const TELEVISION = [
    { stated: 'G:Toshiba 32 Bit:(0x20DF10EF)(Repeat)():3', held: false },
    { stated: 'G:Toshiba 32 Bit:(0x20DF40BF)(Repeat)():3', held: true },
  ] as const;
  const rows = ['Power', 'Mute', 'Input', 'Guide', 'Menu', 'Exit', 'Info'];
  const compose = (c: Container) => {
    const device = composeDevice(c, { label: 'TV', commands: TELEVISION, power: 0 });
    const screen = composeDeviceScreen(parse(device.bytes), 'TV', rows.map((label) => ({ label, list: device.lists[0] as number })));
    return { after: parse(screen.bytes), mode: screen.mode };
  };
  const c = containerOf('harvest_one_two_devices');
  const { after, mode } = compose(c);
  const records = modeRecords(after)!;
  const lists = after.actionLists()!;
  // A page's pads are the codes 48 up whose list opens with the click and calls a command; the keys take the next two
  // codes of section 417's order, 48 to 53 and then 43 and 44, so 43 and 44 on a page of six.
  const padsOf = (list: number) => (taggedList(after, list)?.entries ?? []).filter((one) => (one.tag & 0x3f) >= 48
    && one.opcode === 0x7f && lists[one.operand]?.[1]?.opcode === 0x7f).length;
  const keysOf = (list: number) => {
    const pads = padsOf(list);
    const entries = taggedList(after, list)?.entries ?? [];
    return [HIT_ORDER[pads]!, HIT_ORDER[pads + 1]!].map((code) => entries.find((one) => one.tag === (0x80 | code))).map((one) => one === undefined
      ? undefined : one.opcode === 0x7f ? [one.opcode, lists[one.operand]!.map((item) => [item.opcode, item.operand])] : [one.opcode, one.operand]);
  };
  // The page to agree with: a page of Logitech's that is not the first in mode order, so its texts are drawn by
  // reference as every page after the first draws them, and the arms' bytes compare whole.
  const held = [...new Set(deviceModeMaps(after).map((one) => one.mode))].filter((one) => one !== mode).sort((a, b) => a - b)
    .flatMap((one) => records[one]!.pages);
  const donor = held[1]!;
  const armsOf = (program: number) => {
    const closing = screenProgram(after, program)!.at(-1)!;
    assert.equal(closing.opcode, SCREEN_SWITCH_NARROW);
    return [u24(closing.operands, 3), u24(closing.operands, 7)].map((arm) => {
      const program = screenProgram(after, arm)!;
      const jump = program.findIndex((one) => one.opcode === SCREEN_JUMP);
      return program.slice(0, jump).map((one) => [...after.blob.slice(one.start, one.start + one.length)].join(','));
    });
  };
  const pages = records[mode]!.pages;
  assert.equal(pages.length, 2);
  assert.deepEqual(pages.map((page) => padsOf(page.list)), [6, 1]);
  for (const page of pages) {
    assert.deepEqual(keysOf(page.list), keysOf(donor.list));
    assert.deepEqual(armsOf(page.program), armsOf(donor.program));
  }
  // The right key's list is each page's own, as on Logitech's pages: two pages, two lists.
  const rightOf = (list: number) => taggedList(after, list)!.entries.find((one) => one.tag === (0x80 | HIT_ORDER[padsOf(list) + 1]!))!.operand;
  assert.notEqual(rightOf(pages[0]!.list), rightOf(pages[1]!.list));
  // The control: the same configuration with every device page's two bindings cut to nothing, a same length edit,
  // holds device pages that are not the template's shape, and the composer refuses rather than build a page whose
  // keys do nothing.
  const cut = Uint8Array.from(c.blob);
  for (const one of new Set(deviceModeMaps(c).map((m) => m.mode))) {
    for (const page of modeRecords(c)![one]!.pages) {
      const at = c.blobOffsetOf(page.list)!;
      (taggedList(c, page.list)?.entries ?? []).forEach((entry, k) => {
        if ([0x80 | 43, 0x80 | 44].includes(entry.tag)) cut.set([0, 0, 0], at + 1 + 4 * k + 1);
      });
    }
  }
  assert.throws(() => compose(parse(restamped(cut))), /page 1's list's binding of tag 0xab is not 0x72/);
});

/** A three instruction list switching two key light channels and writing the pair's variable: the channels, or undefined. */
function lightPair(list: readonly { opcode: number; operand: number }[] | undefined, on: boolean): string | undefined {
  if (list?.length !== 3) return undefined;
  const channels = list.slice(0, 2).map((one) => (one.opcode === 0x3f && (one.operand & 0xff0f) === (0xc000 | (on ? 2 : 0))
    ? (one.operand >> 4) & 0xf : undefined));
  if (channels.includes(undefined) || list[2]!.opcode < 0x80 || list[2]!.operand !== (on ? 1 : 0)) return undefined;
  return channels.join('+');
}

test('section 400: of the 840 One screens whose leaving switches a page key pair off, the entry switches it on exactly where both page keys do something',
     skipUnless(...ONE_COMPILES), () => {
  const rows = new Map<string, number>();
  const pairs = new Map<string, number>();
  let deviceModes = 0;
  let deviceModesOnTheSecond = 0;
  for (const name of ONE_COMPILES) {
    const c = containerOf(name);
    const lists = c.actionLists()!;
    const devices = new Set(deviceModeMaps(c).map((one) => one.mode));
    modeRecords(c)!.forEach((record, mode) => {
      const call = (tag: number) => {
        const entry = record.entries.find((one) => one.tag === tag);
        return entry?.opcode === 0x7f ? entry.operand : undefined;
      };
      const enter = call(0x06);
      const leave = call(0x07);
      if (enter === undefined || leave === undefined) return;
      const off = (lists[leave] ?? []).filter((one) => one.opcode === 0x7f).map((one) => lightPair(lists[one.operand], false))
        .find((pair) => pair !== undefined);
      if (off === undefined) return;
      pairs.set(off, (pairs.get(off) ?? 0) + 1);
      if (devices.has(mode)) {
        deviceModes += 1;
        if (off === '2+0') deviceModesOnTheSecond += 1;
      }
      const on = (lists[enter] ?? []).some((one) => one.opcode === 0x7f && lightPair(lists[one.operand], true) === off);
      const bound = record.entries.filter((one) => [0x80 | 46, 0x80 | 47].includes(one.tag) && one.opcode !== 0).length;
      const kind = record.pages.length > 1 ? 'several' : ['neither', 'one', 'both'][bound]!;
      const key = `${kind} ${on ? 'on' : 'dark'}`;
      rows.set(key, (rows.get(key) ?? 0) + 1);
    });
  }
  assert.deepEqual(Object.fromEntries([...rows].sort()),
    { 'both on': 95, 'neither dark': 313, 'one dark': 95, 'several on': 337 });
  assert.deepEqual(Object.fromEntries([...pairs].sort()), { '2+0': 194, '3+1': 646 });
  assert.deepEqual({ deviceModes, deviceModesOnTheSecond }, { deviceModes: 90, deviceModesOnTheSecond: 90 });
});

test('section 400: the screen light is the lower of the One pair of timers queueing lists of the same content, 10 seconds against 20, timer 2 on thirteen compiles and 3 on six',
     skipUnless(...ONE_COMPILES), () => {
  const at = new Map<number, number>();
  for (const name of ONE_COMPILES) {
    const c = containerOf(name);
    const index = oneScreenLightTimer(c);
    assert.notEqual(index, undefined, name);
    at.set(index!, (at.get(index!) ?? 0) + 1);
    const records = timers(c)!.records;
    assert.equal(records[index!]!.duration, 10, name);
    // Its partner, counted here without the reader: the one other timer queueing a list of the same content.
    const lists = c.actionLists()!;
    const content = (k: number) => JSON.stringify(lists[records[k]!.instruction.operand]?.map((i) => [i.opcode, i.operand]));
    const partners = records.flatMap((one, k) => (k !== index && one.instruction.opcode === 0x7f && content(k) === content(index!) ? [k] : []));
    assert.equal(partners.length, 1, name);
    assert.ok(partners[0]! > index!, name);
    assert.equal(records[partners[0]!]!.duration, 20, name);
  }
  assert.deepEqual(Object.fromEntries([...at].sort()), { 2: 13, 3: 6 });
});

test('section 400: the screen light choice rewrites that one timer and nothing else, and refuses what a timer cannot hold',
     skipUnless('one_config'), () => {
  const c = containerOf('one_config');
  const index = oneScreenLightTimer(c)!;
  const lit = withScreenLight(c, 60);
  assert.equal(lit.blob.length, c.blob.length);
  const durations = (one: Container) => timers(one)!.records.map((t) => t.duration);
  assert.deepEqual(durations(lit), durations(c).map((d, k) => (k === index ? 60 : d)));
  assert.ok(lit.allChecksPass);
  assert.equal(withScreenLight(lit, 60), lit);
  assert.equal(ONE_CHOICES.screenLightSeconds, 10);
  assert.throws(() => withScreenLight(c, 0x10000), /outside a timer/);
  assert.throws(() => withScreenLight(c, 0), /outside a timer/);
});
