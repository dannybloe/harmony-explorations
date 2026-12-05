/**
 * The Harmony One's power off help built from a description, findings section 415: the
 * screens Help runs while nothing is on, the attempt screen, the "If not" question and four questions per device,
 * built so that a configuration of ours can carry them as Logitech's does.
 *
 * **The blind control makes "generated" a test**, as sections 409 to 414 did: every byte of the screens the
 * description does not read is overwritten, in the file the description reads and the fonts are spelled from and
 * in the layout's own pieces, and the sixteen still come back byte for byte. The description still finds its way
 * through the container itself, which tag is where and how long a list is, and the modes and the chain's order
 * through the lists that link the screens. The devices' names are the one description value that is words, read
 * off each device's first question through the blinded reader, so those glyph codes count as read.
 *
 * **A chain whose devices are all toggles** has no "If not" question, and the one compile of Logitech's holding one is
 * Dutch, so it is not rebuilt byte for byte: it is taken over and built, and our chain and Logitech's are held screen
 * for screen by what each handler and touch area runs, `chainShape`, which no word and no number of either enters.
 * The takeover's one activity gets its own help in that build, as every activity of a build does, and its help sends
 * the television's input unasked, so it takes an "If not" question and the list after `07 FFFB`, which the power off
 * help of toggles holds no number for: it is numbered from the wiring's `lights`, as a chain of no device is for its
 * first devices, and read back as a chain of the activity's, three questions on fourteen screens.
 *
 * Every figure is exact, and the populations are literals in this file.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { require_, skipUnless } from '@freeharmony-sdk/lab';
import { type Container, parse } from '../../../src/index.ts';
import { beginTakeover, buildFromRecipe, finishTakeover, payloadOf, recipe } from '../../../src/node.ts';
import { type ContainerPiece, ScreenRecordError, layOutContainer, takeApart } from '../../../src/build.ts';
import {
  SCREEN_CALL,
  SCREEN_SELECT_FONT,
  SCREEN_TEXT_AT,
  SCREEN_TEXT_INLINE,
  characterMap,
  decode,
  deviceVariables,
  modeRecords,
  screenProgram,
  stateRecords,
  stateVariables,
  taggedList,
  timers,
  touchPages,
} from '../../../src/internal.ts';
import { HELP_HIT_PARTS, hitPageAreasOf } from '../../../src/families/harmony-one/hitpages.ts';
import { buildTemplateScreens, centred, font, wrapLines } from '../../../src/families/harmony-one/screentemplate.ts';
import {
  attemptLine, helpFixedRows, helpTitle, NO, QUESTION_WIDTH, YES, buildOneHelpScreens, checkOneActivityHelp, checkOneHelpScreens,
  describeOneHelpScreens, helpNumbering, helpScreens, numberedHelpScreens, oneHelpScreenModes, withOneHelpChain, withOneHelpScreens,
} from '../../../src/families/harmony-one/helpscreens.ts';
import { speller, textGlyphs } from '../../../src/shared/spelling.ts';
import { listsBelow } from './screenlists.ts';
import { ONE } from '../../../src/families/harmony-one/index.ts';
import { describeOneWiring } from '../../../src/families/harmony-one/wiring.ts';
import '../../../src/support/resources.node.ts';

test('on the test setup\'s donor lettered in ours the attempt line, 177 pixels, breaks in two by the questions\' wrap at 171 and the "If not" paragraph flows onto three lines of its own, each block centred again, where the engine refused the attempt line, which would start at x -1',
     skipUnless('harvest_one_two_devices'), () => {
  // As `composeSetup` letters the donor before anything is composed, section 415.
  const lettered = parse(ONE.composedLook!.letterDonor(parse(require_('harvest_one_two_devices')), ONE.choices).bytes);
  const d = describeOneHelpScreens(lettered, takeApart(lettered));
  const spell = speller(lettered);
  assert.equal(spell(d.spec.fonts.body, attemptLine()).width, 177);
  const lines = helpFixedRows().map((row) => wrapLines(row, QUESTION_WIDTH, (line) => spell(d.spec.fonts.body, line).width));
  assert.deepEqual(lines, OURS);
  // Built in place: one line more, the attempt line's second, drawn inline, three bytes (the paragraph keeps its
  // three lines); and the result reads as a chain and rebuilds from its own description, its lines found by their words.
  const out = withOneHelpChain(lettered);
  assert.equal(out.blob.length - lettered.blob.length, 3);
  const [attempt, ifNot] = oneHelpScreenModes(out).modes as [number, number];
  const drawn = (mode: number): string[] => textsOf(out, mode).filter((one) => one.word !== helpTitle()).map((one) => `${one.word} ${one.x},${one.y}`);
  assert.deepEqual(drawn(attempt), [
    'Attemping to fix the 29,37', 'problem... 59,49', 'Keep the remote pointed to 9,162', 'your system. 50,174',
  ]);
  assert.deepEqual(drawn(ifNot).slice(0, 4), IF_NOT_DRAWN);
  assert.deepEqual(checkOneHelpScreens(out), { devices: 2, screens: 10, lists: 76, described: 660, structure: 2368 });
  // The engine still refuses a text that would start off the screen, for every builder through it: a line centred
  // on the screen and wider than it, which the help screens no longer draw unwrapped.
  const screen = { name: 'Too Wide', own: [], chrome: [], pages: [{ list: [], parts: [font('body'), centred(`${attemptLine()} and more`, 100)] }] };
  assert.throws(() => buildTemplateScreens(lettered, { fonts: { body: d.spec.fonts.body }, screens: [{ mode: 0, leads: [0], pictures: [], numbers: [] }], homes: new Map() }, [screen]),
    (error: Error) => error instanceof ScreenRecordError && /'Attemping to fix the problem\.\.\. and more' is \d+ pixels wide and would start at x -\d+, off the screen/.test(error.message));
  // And the wrap refuses a piece of a question wider than 171 on its own, which no compile shows broken.
  const long = { ...d.spec, devices: d.spec.devices.map((one, i) => (i === 0 ? { ...one, name: 'Supercalifragilisticexpialidocious' } : one)) };
  assert.throws(() => buildOneHelpScreens(lettered, long),
    (error: Error) => error instanceof ScreenRecordError && /'Supercalifragilisticexpialidocious' is wider than 171 pixels on its own/.test(error.message));
});

/** The first offset two files differ at, or undefined where they are the same. */
function firstDifference(a: Uint8Array, b: Uint8Array): number | undefined {
  const length = Math.max(a.length, b.length);
  for (let at = 0; at < length; at += 1) if (a[at] !== b[at]) return at;
  return undefined;
}

/**
 * The sixteen English compiles of skin 54, section 405, with what the check returns on each: the devices the
 * chain asks about, the screens (4n + 2, or the two of a household with none) and their lists, the bytes the
 * description reads and the screens' bytes.
 */
const SKIN_54: Readonly<Record<string, { devices: number; screens: number; lists: number; described: number; structure: number }>> = {
  harvest_one_two_devices: { devices: 2, screens: 10, lists: 76, described: 660, structure: 2365 },
  one_spare_after_sync: { devices: 1, screens: 6, lists: 44, described: 569, structure: 1387 },
  one_spare_myharmony: { devices: 4, screens: 18, lists: 140, described: 1466, structure: 3760 },
  one_spare_20260830: { devices: 5, screens: 22, lists: 172, described: 1765, structure: 4580 },
  calibration_one: { devices: 3, screens: 14, lists: 108, described: 1218, structure: 3027 },
  calibration_favchannels: { devices: 3, screens: 14, lists: 108, described: 1218, structure: 3027 },
  calibration_favzero: { devices: 5, screens: 22, lists: 172, described: 1765, structure: 4580 },
  compiled_protocols: { devices: 14, screens: 58, lists: 460, described: 4068, structure: 12092 },
  compiled_protocols_2: { devices: 14, screens: 58, lists: 460, described: 4145, structure: 12037 },
  compiled_protocols_3: { devices: 8, screens: 34, lists: 268, described: 2680, structure: 7107 },
  harvest_one_families_1: { devices: 0, screens: 2, lists: 9, described: 81, structure: 511 },
  harvest_one_families_2: { devices: 2, screens: 10, lists: 76, described: 715, structure: 2376 },
  harvest_one_families_3: { devices: 4, screens: 18, lists: 140, described: 1440, structure: 4058 },
  one_friend_legacy_sync_config: { devices: 3, screens: 14, lists: 108, described: 1205, structure: 3005 },
  phase7_before: { devices: 3, screens: 14, lists: 108, described: 1218, structure: 3027 },
  phase7_after: { devices: 4, screens: 18, lists: 140, described: 1520, structure: 3851 },
};
const SIXTEEN = Object.keys(SKIN_54);
/** The two European compiles of skin 59, the factory file and the everyday One's, and the Dutch one. */
const EUROPEAN: Readonly<Record<string, { devices: number; screens: number; lists: number; described: number; structure: number }>> = {
  one_config: { devices: 4, screens: 18, lists: 140, described: 1466, structure: 3760 },
  one_config_unprogrammed: { devices: 1, screens: 6, lists: 44, described: 590, structure: 1344 },
};
const DUTCH = 'one_friend_asfound_config';

/** The lines `helpFixedRows` gives are drawn in on every English compile, which the wrap at 171 has to give back. */
const LOGITECH = [
  [attemptLine()], ['Keep the remote pointed to', 'your system.'], ['Did that fix the problem?'],
  ['If not, the remote will ask you', 'questions to help correct the', 'problem.'], ['Nothing to do'],
];
/** The same rows wrapped in our letters, the test setup's donor lettered in ours. */
const OURS = [
  ['Attemping to fix the', 'problem...'], ['Keep the remote pointed to', 'your system.'], ['Did that fix the problem?'],
  ['If not, the remote will ask', 'you questions to help correct', 'the problem.'], ['Nothing to do'],
];
/** The "If not" question in ours: the paragraph's three lines in a block of five rows on y 143, the second blank. */
const IF_NOT_DRAWN = ['Did that fix the problem? 16,119', 'If not, the remote will ask 13,143', 'you questions to help correct 4,155', 'the problem. 51,167'];
const ENGLISH = [...SIXTEEN, ...Object.keys(EUROPEAN)];

test('the power off help\'s own words wrapped at the questions\' 171 pixels in Logitech\'s letters give Logitech\'s own lines on all eighteen English compiles, each paragraph flowed as one, the attempt line one line at 170, the widest; and each compile rebuilds byte for byte',
     skipUnless(...ENGLISH), () => {
  let widest = 0;
  for (const name of ENGLISH) {
    const c = parse(require_(name));
    const body = describeOneHelpScreens(c, takeApart(c)).spec.fonts.body;
    const spell = speller(c);
    const width = (line: string): number => spell(body, line).width;
    const lines = helpFixedRows().map((row) => wrapLines(row, QUESTION_WIDTH, width));
    assert.deepEqual(lines, LOGITECH, name);
    widest = Math.max(widest, ...lines.flat().map(width));
    // The rebuild through the wrapped blocks is held to the compile byte for byte.
    checkOneHelpScreens(c);
  }
  assert.equal(widest, 170);
});

test('on every English compile with a device the chain\'s numbers read by role give back the description\'s, each role one value throughout, which is what numbers a composed device\'s questions; a role held two ways is refused',
     skipUnless(...ENGLISH), () => {
  let chains = 0;
  for (const name of ENGLISH) {
    const c = parse(require_(name));
    const d = describeOneHelpScreens(c, takeApart(c));
    if (d.spec.devices.length === 0) {
      assert.throws(() => helpNumbering(d), (error: Error) => error instanceof ScreenRecordError && /asks about no device/.test(error.message), name);
      continue;
    }
    const { roles, own } = helpNumbering(d);
    assert.deepEqual(numberedHelpScreens(helpScreens(d.spec.devices), roles, own), d.spec.screens.map((one) => one.numbers), name);
    chains += 1;
  }
  assert.equal(chains, 17);
  // The donor's "If not" question made to start another question timer on entering than it cancels on leaving.
  const c = parse(require_('harvest_one_two_devices'));
  const d = describeOneHelpScreens(c, takeApart(c));
  const ifNot = d.spec.screens[1]!;
  const moved = { ...d, spec: { ...d.spec, screens: d.spec.screens.map((one, s) => (s === 1 ? { ...ifNot, numbers: ifNot.numbers.map((v, k) => (k === 3 ? v + 1 : v)) } : one)) } };
  assert.throws(() => helpNumbering(moved),
    (error: Error) => error instanceof ScreenRecordError && /^Help If Not holds 18 as its question timer where the chain's other screens hold 19$/.test(error.message));
});

test('the power off help of the sixteen English compiles of skin 54 is rebuilt byte for byte from a description, 4n + 2 screens for n devices and the two of the household with none, 332 screens and 2589 lists over the sixteen',
     skipUnless(...SIXTEEN), () => {
  const totals = { devices: 0, screens: 0, lists: 0 };
  for (const name of SIXTEEN) {
    const got = checkOneHelpScreens(parse(require_(name)));
    assert.deepEqual(got, SKIN_54[name], name);
    assert.equal(got.screens, got.devices === 0 ? 2 : 4 * got.devices + 2, name);
    totals.devices += got.devices;
    totals.screens += got.screens;
    totals.lists += got.lists;
  }
  assert.deepEqual(totals, { devices: 75, screens: 332, lists: 2589 });
});

test('beyond the sixteen, both European compiles rebuild the same way, and the Dutch compile is found by its structure and refused at its first question\'s words',
     skipUnless(...Object.keys(EUROPEAN), DUTCH), () => {
  for (const [name, want] of Object.entries(EUROPEAN)) assert.deepEqual(checkOneHelpScreens(parse(require_(name))), want, name);
  // No language branch: the attempt screen is found by the Help binding's value map, the Dutch compile's too, and a
  // question's device is read out of its words, which there are Logitech's Dutch.
  assert.deepEqual(oneHelpScreenModes(parse(require_(DUTCH))).modes, [111, 114, 73, 43, 100, 51, 81, 44, 56]);
  assert.throws(() => checkOneHelpScreens(parse(require_(DUTCH))),
    (error: Error) => error instanceof ScreenRecordError && /mode 114 asks 'Staat uw Tv Philips uit\?', not whether a device is off/.test(error.message));
});

/** Every text a mode's page and chrome draw, in order, with its font and its width in that font. */
function textsOf(c: Container, mode: number): { word: string; x: number; y: number; font: number; width: number; inline: boolean }[] {
  const map = characterMap(c);
  if (map === undefined) throw new Error('no character map');
  const spell = speller(c);
  const page = modeRecords(c)?.[mode]?.pages[0];
  if (page === undefined) throw new Error(`mode ${mode} has no page`);
  const program = screenProgram(c, page.program) ?? [];
  const call = program.find((one) => one.opcode === SCREEN_CALL);
  const out: { word: string; x: number; y: number; font: number; width: number; inline: boolean }[] = [];
  for (const one of [...(screenProgram(c, call?.targets[0] as number) ?? []), ...program]) {
    // The chrome selects its own font, so each program's selections are followed in order.
    if (one.opcode === SCREEN_SELECT_FONT) out.push({ word: '', x: -1, y: -1, font: one.operands[0] as number, width: 0, inline: false });
    if (one.opcode !== SCREEN_TEXT_AT && one.opcode !== SCREEN_TEXT_INLINE) continue;
    const word = decode(textGlyphs(c, one) as Uint8Array, map);
    const font = [...out].reverse().find((t) => t.x === -1)?.font as number;
    out.push({ word, x: one.operands[0] as number, y: one.operands[1] as number, font, width: spell(font, word).width, inline: one.opcode === SCREEN_TEXT_INLINE });
  }
  return out.filter((t) => t.x !== -1);
}

test('every text of the power off help sits by the rules on all eighteen English compiles: the title at 6, 4 twice, questions centred rounded down in a block centred on y 143, "Yes" and "No" on the halves at y 201, the attempt\'s first line at y 43 and its other two centred on y 168',
     skipUnless(...ENGLISH), () => {
  let texts = 0;
  let odd = 0;
  for (const name of ENGLISH) {
    const c = parse(require_(name));
    for (const mode of oneHelpScreenModes(c).modes) {
      const all = textsOf(c, mode);
      const title = all.filter((t) => t.y === 4);
      assert.deepEqual(title.map((t) => `${t.word} ${t.x}`), [`${helpTitle()} 6`, `${helpTitle()} 6`], `${name} mode ${mode}`);
      const body = all.filter((t) => t.y !== 4 && t.y !== 201);
      const keys = all.filter((t) => t.y === 201);
      // The keys' words centred on their half: "Yes" on the left and "No" on the right, "OK" alone on the right.
      for (const key of keys) {
        const left = key.word === 'Yes' ? 0 : 88;
        assert.equal(key.x, left + Math.floor((88 - key.width) / 2), `${name} mode ${mode}: ${key.word}`);
      }
      const centredX = (t: { width: number }) => Math.floor((176 - t.width) / 2);
      if (body[0]?.word === attemptLine()) {
        assert.deepEqual(body.map((t) => [t.x, t.y]), [[centredX(body[0]), 43], [centredX(body[1]!), 162], [centredX(body[2]!), 174]], `${name} mode ${mode}`);
      } else if (body.length === 4) {
        // The "If not" question, a block of five rows centred on y 143 with its second row blank.
        assert.deepEqual(body.map((t) => [t.x, t.y]), body.map((t, r) => [centredX(t), [119, 143, 155, 167][r]]), `${name} mode ${mode}`);
      } else {
        assert.deepEqual(body.map((t) => [t.x, t.y]), body.map((t, r) => [centredX(t), 143 - 6 * (body.length - 1) + 12 * r]), `${name} mode ${mode}`);
      }
      texts += all.length;
      odd += body.filter((t) => (176 - t.width) % 2 === 1).length;
    }
  }
  // 1907 texts over the eighteen; the 316 lines with an odd remainder tell rounding down from rounding up.
  assert.deepEqual({ texts, odd }, { texts: 1907, odd: 316 });
});

/**
 * Every help question of a compile asking whether a device is on, off or set to an input, the power off help's
 * and every activity's: its drawn lines in the order drawn, and its font.
 */
function questions(c: Container): { lines: string[]; font: number }[] {
  const map = characterMap(c);
  if (map === undefined) throw new Error('no character map');
  const out: { lines: string[]; font: number }[] = [];
  for (const record of modeRecords(c) ?? []) {
    if (record.pages.length !== 1) continue;
    let font = -1;
    const lines: { word: string; font: number; y: number }[] = [];
    for (const one of screenProgram(c, (record.pages[0] as { program: number }).program) ?? []) {
      if (one.opcode === SCREEN_SELECT_FONT) font = one.operands[0] as number;
      const glyphs = textGlyphs(c, one);
      if (glyphs !== undefined) lines.push({ word: decode(glyphs, map), font, y: one.operands[1] as number });
    }
    // The question's lines are the ones between the title and the keys' words, in the question's font.
    const asked = lines.filter((one) => one.y > 100 && one.y < 190);
    if (asked.length === 0 || !/^(Now is|Is) the /.test(asked[0]!.word) || asked.some((one) => one.font !== asked[0]!.font)) continue;
    out.push({ lines: asked.map((one) => one.word), font: asked[0]!.font });
  }
  return out;
}

test('every help question of the eighteen English compiles, on, off or an input, the power off help\'s and every activity\'s, breaks into the lines drawn by one greedy wrap at 171 pixels, at spaces and after hyphens; 171 is the widest line drawn and 172 the narrowest a next piece makes',
     skipUnless(...ENGLISH), () => {
  let all = 0;
  let wrapped = 0;
  let widest = 0;
  let narrowestOver = Infinity;
  for (const name of ENGLISH) {
    const c = parse(require_(name));
    const spell = speller(c);
    for (const { lines, font } of questions(c)) {
      const width = (line: string): number => spell(font, line).width;
      // The question as one text: a line after one ending in a hyphen joins without a space.
      const whole = lines.reduce((sum, line) => (sum === '' ? line : sum + (sum.endsWith('-') ? '' : ' ') + line), '');
      assert.deepEqual(wrapLines(whole, QUESTION_WIDTH, width), lines, `${name}: ${whole}`);
      all += 1;
      if (lines.length > 1) wrapped += 1;
      for (const line of lines) widest = Math.max(widest, width(line));
      lines.slice(1).forEach((line, k) => {
        const before = lines[k] as string;
        const next = (/^[^ -]*-?/.exec(line) as RegExpExecArray)[0];
        narrowestOver = Math.min(narrowestOver, width(before.endsWith('-') ? before + next : `${before} ${next}`));
      });
    }
  }
  assert.deepEqual({ all, wrapped, widest, narrowestOver }, { all: 957, wrapped: 426, widest: 171, narrowestOver: 172 });
});

test('on the eighteen English compiles the attempt screen resends the power off lists of exactly the devices whose first question resends them, in the chain\'s order, and every screen titled "PowerOff" is in the chain',
     skipUnless(...ENGLISH), () => {
  const totals = { devices: 0, resent: 0, twoLists: 0 };
  for (const name of ENGLISH) {
    const c = parse(require_(name));
    const { modes, firsts } = oneHelpScreenModes(c);
    const records = modeRecords(c) ?? [];
    const lists = c.actionLists() ?? [];
    const calls = (mode: number, tag: number, own: boolean): number[] => {
      const entries = own ? records[mode]?.entries : taggedList(c, records[mode]?.pages[0]?.list as number)?.entries;
      const entry = entries?.find((one) => one.tag === tag);
      return (lists[entry?.operand as number] ?? []).filter((one) => one.opcode === 0x7f).map((one) => one.operand);
    };
    // The attempt screen's enter list's calls, against the resent devices' No lists, in the chain's order.
    const resent = firsts.filter((one) => one.resend).flatMap((one) => calls(one.mode, NO, false));
    assert.deepEqual(calls(modes[0] as number, 0x06, true), resent, name);
    totals.devices += firsts.length;
    totals.resent += firsts.filter((one) => one.resend).length;
    totals.twoLists += firsts.filter((one) => one.offLists === 2).length;
    // Yes on a device's first question runs no list: it goes on, or leaves help.
    for (const one of firsts) assert.deepEqual(calls(one.mode, YES, false), [], `${name} mode ${one.mode}`);
  }
  assert.deepEqual(totals, { devices: 80, resent: 39, twoLists: 1 });
});

test('of the 80 chain entries of the eighteen English compiles, the 34 whose power is a toggle are not resent unasked and the 39 discrete ones are, and the PS3, discrete, is not, on all seven compiles that hold it',
     skipUnless(...ENGLISH), () => {
  // Per entry: its power variable is the one whose change to off sends the codes (0x7D) its power off lists send,
  // and a toggle is a variable whose change to on sends those same codes. Two places, so the reading is checked
  // against the configuration's state table and not against the lists it was read from.
  const tally: Record<string, number> = {};
  const exceptions: string[] = [];
  let ps3 = 0;
  for (const name of ENGLISH) {
    const c = parse(require_(name));
    const lists = c.actionLists() ?? [];
    const sends = (opcode: number, operand: number, depth = 0): number[] => {
      if (opcode === 0x7d) return [operand];
      if (opcode === 0x7f && depth < 4) return (lists[operand] ?? []).flatMap((one) => sends(one.opcode, one.operand, depth + 1));
      return [];
    };
    const records = modeRecords(c) ?? [];
    const powers = stateVariables(c).filter((one) => /_Power$/.test(one.label) && one.record !== undefined);
    const d = describeOneHelpScreens(c, takeApart(c));
    oneHelpScreenModes(c).firsts.forEach((first, i) => {
      const no = taggedList(c, records[first.mode]?.pages[0]?.list as number)?.entries.find((one) => one.tag === NO);
      const off = (lists[no?.operand as number] ?? []).filter((one) => one.opcode === 0x7f).flatMap((one) => sends(0x7f, one.operand));
      let kind = 'no power variable';
      for (const power of powers) {
        const values = power.record?.values ?? [];
        const toOff = values.filter((v) => v.to === 0).flatMap((v) => sends(v.opcode, v.operand));
        const toOn = values.filter((v) => v.to === 1).flatMap((v) => sends(v.opcode, v.operand));
        if (toOff.length === 0 || toOff.join() !== off.join()) continue;
        kind = toOn.join() === toOff.join() ? 'toggle' : 'discrete';
        break;
      }
      const key = `${first.resend ? 'resent' : 'not resent'} ${kind}`;
      tally[key] = (tally[key] ?? 0) + 1;
      if (key === 'not resent discrete') exceptions.push(d.spec.devices[i]!.name);
      if (d.spec.devices[i]!.name === 'PS3') ps3 += 1;
    });
  }
  assert.deepEqual(tally, { 'resent discrete': 39, 'not resent toggle': 34, 'not resent discrete': 7 });
  // Every exception is the PS3, and every PS3 entry is an exception: seven of seven.
  assert.deepEqual(new Set(exceptions), new Set(['PS3']));
  assert.equal(ps3, 7);
});

test('with no device in the chain, harvest_one_families_1, "Nothing to do" is entered by one list, the instruction of a three second timer the attempt screen starts first',
     skipUnless('harvest_one_families_1'), () => {
  const c = parse(require_('harvest_one_families_1'));
  const [attempt, nothing] = oneHelpScreenModes(c).modes as [number, number];
  const lists = c.actionLists() ?? [];
  const entering = lists.flatMap((list, index) => (list.some((one) => one.opcode === 0x7e && one.operand === nothing) ? [index] : []));
  assert.equal(entering.length, 1);
  const records = timers(c)?.records ?? [];
  const timer = records.findIndex((one) => one.instruction.opcode === 0x7f && one.instruction.operand === entering[0]);
  assert.equal(records[timer]?.duration, 3);
  // The attempt screen's enter list starts that timer first: `1F EB` and the timer's number.
  const enter = records.length === 0 ? undefined : (modeRecords(c)?.[attempt]?.entries ?? []).find((one) => one.tag === 0x06);
  assert.deepEqual((lists[enter?.operand as number] ?? [])[0], { opcode: 0x1f, operand: 0xeb00 | timer });
});

/**
 * **A help chain as the remote runs it, in no language**: from the attempt screen, every screen the chain reaches in the
 * order a walk meets it, and per screen what its enter and leave handlers and its No and Yes run, each instruction by
 * what it does: a device's power off list called, another list called, a timer of so many seconds started or cancelled
 * (and the screen the started timer's list enters), a screen entered by its place in the walk, the click, and the value
 * map that leaves help. List and mode numbers drop out, so two configurations numbered apart compare.
 */
function chainShape(c: Container, attempt: number): string[][][] {

  const records = modeRecords(c) ?? [];
  const lists = c.actionLists() ?? [];
  const timerTable = timers(c)?.records ?? [];
  const powerOff = new Set(deviceVariables(c)
    .filter((one) => one.property === 'Power')
    .flatMap((one) => stateRecords(c)?.[one.index]?.values.filter((v) => v.from === 1 && v.to === 0).map((v) => v.operand) ?? []));

  const order = [attempt];
  const placeOf = (mode: number): number => {
    if (!order.includes(mode)) order.push(mode);
    return order.indexOf(mode);
  };
  const timerEnters = (index: number): number | undefined => {
    const timer = timerTable[index];
    if (timer?.instruction.opcode !== 0x7f) return undefined;
    return (lists[timer.instruction.operand] ?? []).find((one) => one.opcode === 0x7e)?.operand;
  };
  const symbol = (one: { opcode: number; operand: number }): string => {
    if (one.opcode === 0x7f) return powerOff.has(one.operand) ? 'power off' : 'call';
    if (one.opcode === 0x7e) return `enter ${placeOf(one.operand)}`;
    if (one.opcode === 0x72) return 'value map';
    if (one.opcode === 0x75) return 'click';
    if (one.opcode === 0x1f && one.operand >> 8 === 0xea) return `cancel a ${timerTable[one.operand & 0xff]?.duration} s timer`;
    if (one.opcode === 0x1f && one.operand >> 8 === 0xeb) {
      const enters = timerEnters(one.operand & 0xff);
      return `start a ${timerTable[one.operand & 0xff]?.duration} s timer${enters === undefined ? '' : ` entering ${placeOf(enters)}`}`;
    }
    return `${one.opcode.toString(16)} ${one.operand.toString(16)}`;
  };
  // A handler or touch area: the list it calls, or the one instruction bound directly.
  const runs = (entry: { opcode: number; operand: number } | undefined): string[] => {
    if (entry === undefined) return [];
    if (entry.opcode !== 0x7f) return [symbol(entry)];
    return (lists[entry.operand] ?? []).map(symbol);
  };

  const shapes: string[][][] = [];
  for (let k = 0; k < order.length; k += 1) {
    const record = records[order[k] as number];
    const page = record?.pages[0];
    const touch = page === undefined ? [] : taggedList(c, page.list)?.entries ?? [];
    shapes.push([
      runs(record?.entries.find((one) => one.tag === 0x06)),
      runs(record?.entries.find((one) => one.tag === 0x07)),
      runs(touch.find((one) => one.tag === NO)),
      runs(touch.find((one) => one.tag === YES)),
    ]);
  }

  return shapes;

}

test('Logitech\'s one compile whose devices are both toggles, the Dutch one, taken over with nothing chosen, builds: its help asks about each device with no "If not" question, the attempt screen sending nothing and its three second timer entering the first device\'s first question, as the compile\'s own help does screen for screen',
     skipUnless(DUTCH, 'harvest_one_two_devices'), () => {

  const original = parse(payloadOf(require_(DUTCH)));
  const takeover = beginTakeover(original);
  const document = finishTakeover(takeover, {
    model: { name: 'Harmony One' },
    devices: [],
    activities: [],
  }).document;

  // The check listed, and the build refused, a setup none of whose devices has separate on and off codes.
  assert.deepEqual(recipe.check(document), []);
  const built = buildFromRecipe(document, { builtAt: '2026-11-20T09:00:00' });
  assert.equal(built.kind, 'configuration');
  const ours = parse((built as { bytes: Uint8Array }).bytes);

  // The activity's own help, built where the power off help of two toggles holds no number for the list after
  // `07 FFFB`: read back as one chain, the attempt screen, the "If not" question and four screens for each of its
  // three questions, both devices' powers and the television's input.
  assert.deepEqual(checkOneActivityHelp(ours).map((one) => [one.questions, one.inputs, one.screens]), [[3, 1, 14]]);

  // Ours read as a chain: nine screens, the attempt screen and four per device, neither device sent unasked.
  const chain = oneHelpScreenModes(ours);
  assert.equal(chain.modes.length, 9);
  assert.deepEqual(chain.firsts.map((one) => [one.resend, one.offLists]), [[false, 1], [false, 1]]);

  // Logitech's attempt screen found in no language: the one screen whose enter list starts the timer that runs the
  // wiring's three second list, `show3`, the timer a chain sending nothing goes on by.
  const show3 = describeOneWiring(takeApart(original)).lists['show3'];
  const timer = (timers(original)?.records ?? []).findIndex((one) => one.instruction.opcode === 0x7f && one.instruction.operand === show3);
  const lists = original.actionLists() ?? [];
  const starting = (modeRecords(original) ?? []).flatMap((record, mode) => {
    const enter = record.entries.find((one) => one.tag === 0x06 && one.opcode === 0x7f);
    const starts = (lists[enter?.operand as number] ?? []).some((one) => one.opcode === 0x1f && one.operand === (0xeb00 | timer));
    return enter !== undefined && starts ? [mode] : [];
  });
  assert.equal(starting.length, 1);

  const theirs = chainShape(original, starting[0] as number);
  assert.equal(theirs.length, 9);
  assert.deepEqual(chainShape(ours, chain.modes[0] as number), theirs);

  // What it amounts to, on the attempt screen and the first device's first question: nothing sent, a three second timer
  // entering that question, and a No that sends the device's power off again.
  assert.deepEqual(theirs[0], [['start a 3 s timer entering 1', 'start a 4 s timer'], ['cancel a 4 s timer'], [], []]);
  assert.deepEqual(theirs[1]?.[2], ['click', 'power off', 'enter 2']);

  // The control: an English chain with a device sent unasked, which has an "If not" question, does not compare.
  const english = parse(require_('harvest_one_two_devices'));
  assert.notDeepEqual(chainShape(english, oneHelpScreenModes(english).modes[0] as number), theirs);

});

test('a blinded input rebuilds all sixteen: no byte of the screens outside the description reaches the build',
     skipUnless(...SIXTEEN), () => {
  const totals = { structure: 0, inside: 0, outside: 0, blinded: 0 };
  for (const name of SIXTEEN) {
    const c = parse(require_(name));
    const first = describeOneHelpScreens(c, takeApart(c));
    totals.structure += first.structure.size;
    for (const at of first.described) totals[first.structure.has(at) ? 'inside' : 'outside'] += 1;
    const blinded = c.blob.slice();
    for (const at of first.structure) {
      if (first.described.has(at)) continue;
      blinded[at] = (blinded[at] as number) ^ 0xff;
      totals.blinded += 1;
    }
    const layout = takeApart(c);
    const laid = layOutContainer(layout);
    const pieces = [layout.keyTable, ...layout.body,
      ...layout.sections.flatMap((s) => (s === undefined ? [] : [...s.before, ...s.head])), ...layout.pictures];
    const starts = pieces.map((piece) => ({ piece, at: laid.offsetOf(piece) as number })).sort((a, b) => a.at - b.at);
    const d = describeOneHelpScreens(c, layout, (at) => blinded[at] as number);
    assert.deepEqual([...d.described].sort((a, b) => a - b), [...first.described].sort((a, b) => a - b), `${name}: reads`);
    assert.deepEqual(d.spec.devices, first.spec.devices, `${name}: devices`);
    let k = 0;
    for (const at of [...first.structure].sort((a, b) => a - b)) {
      if (first.described.has(at)) continue;
      while (k + 1 < starts.length && (starts[k + 1] as (typeof starts)[number]).at <= at) k += 1;
      const one = starts[k] as { piece: ContainerPiece; at: number };
      one.piece.bytes[at - one.at] = blinded[at] as number;
    }
    const out = layOutContainer(withOneHelpScreens(layout, buildOneHelpScreens(parse(blinded), d.spec), d.place)).bytes;
    assert.equal(firstDifference(out, c.blob), undefined, `${name} differs`);
  }
  assert.deepEqual(totals, { structure: 70790, inside: 23702, outside: 2031, blinded: 47088 });
});

test('a description with a name changed, two devices swapped, a device\'s resend or list count changed, no device sent unasked, a timer moved, a list moved, the two fonts swapped or two screens\' modes swapped is refused, by the builder or the byte comparison',
     skipUnless('harvest_one_two_devices'), () => {
  const c = parse(require_('harvest_one_two_devices'));
  type Spec = ReturnType<typeof describeOneHelpScreens>['spec'];
  const tamper = (change: (spec: Spec) => void): void => {
    const layout = takeApart(c);
    const d = describeOneHelpScreens(c, layout);
    change(d.spec);
    const out = layOutContainer(withOneHelpScreens(layout, buildOneHelpScreens(c, d.spec), d.place)).bytes;
    if (firstDifference(out, c.blob) !== undefined) throw new ScreenRecordError('the rebuilt file differs');
  };
  tamper(() => undefined);
  const moved = /the rebuilt file differs/;
  // The chain asks about the Denon first and the LG second; a name one letter different respells its questions.
  assert.throws(() => tamper((spec) => { spec.devices[0]!.name = 'Denon AVR-X4800I'; }), moved);
  assert.throws(() => tamper((spec) => { spec.devices.reverse(); }), moved);
  // Resent unasked or not changes how many numbers the template takes, so the builder runs out of them or has
  // some left; a second power off list likewise.
  assert.throws(() => tamper((spec) => { spec.devices[0]!.resend = false; }), /list 26 is built two ways/);
  // Neither device sent unasked: a chain with no "If not" question, the Dutch compile's shape, one screen fewer than
  // the ten the description places, refused by the builder.
  assert.throws(() => tamper((spec) => { for (const one of spec.devices) one.resend = false; }), /the description holds 10 screens, not 9/);
  assert.throws(() => tamper((spec) => { spec.devices[1]!.offLists = 2; }), /too few numbers/);
  // The attempt screen's numbers in walk order: its enter list's index, then that list's two power off lists, the
  // "If not" question's mode and the timer it starts, then its leave list's index. Its enter list moved one on is
  // its leave list, which the builder refuses to build two ways before any byte is compared.
  const attempt = (spec: Spec): number[] => (spec.screens[0] as { numbers: number[] }).numbers;
  assert.throws(() => tamper((spec) => { attempt(spec)[0]! += 1; }), /list 979 is built two ways/);
  assert.throws(() => tamper((spec) => { attempt(spec)[4]! += 1; }), moved);
  assert.throws(() => tamper((spec) => { [spec.fonts.body, spec.fonts.ok] = [spec.fonts.ok, spec.fonts.body]; }), /has no glyph for/);
  assert.throws(() => tamper((spec) => {
    const [a, b] = [spec.screens[2], spec.screens[3]] as { mode: number }[];
    [a!.mode, b!.mode] = [b!.mode, a!.mode];
  }), moved);
});

test('the lists built are named by nothing outside the help screens on all eighteen English compiles, and every list below them is reached from outside too, so nothing below is the help screens\' alone',
     skipUnless(...ENGLISH), () => {
  const totals = { below: 0, shared: 0 };
  for (const name of ENGLISH) {
    const c = parse(require_(name));
    const d = describeOneHelpScreens(c, takeApart(c));
    const built = new Set(buildOneHelpScreens(c, d.spec).lists.keys());
    const got = listsBelow(c, new Set(oneHelpScreenModes(c).modes), built);
    assert.deepEqual(got.namedFromOutside, [], name);
    assert.equal(got.sharedBelow, got.below, name);
    totals.below += got.below;
    totals.shared += got.shared;
  }
  assert.deepEqual(totals, { below: 916, shared: 287 });
});

/** A hit page's areas as their rectangles and codes, for comparing a page by what it holds. */
const areaForm = (areas: readonly { x: number; width: number; y: number; height: number; code: number }[]): string =>
  areas.map((a) => `${a.x},${a.width},${a.y},${a.height}:${a.code}`).join(' ');

test('the power off help is touched through three hit pages, the attempt screen\'s, every question\'s and "Nothing to do"\'s, each one page wherever it is named on the sixteen English compiles of skin 54, and built from HELP_HIT_PARTS byte for byte with the screens: 32 pages of 2657 bytes',
     skipUnless(...SIXTEEN), () => {
  const kinds = new Map<string, Set<string>>();
  let pages = 0;
  let bytes = 0;
  for (const name of SIXTEEN) {
    const c = parse(require_(name));
    const d = describeOneHelpScreens(c, takeApart(c));
    const map = touchPages(c)!;
    const { modes } = oneHelpScreenModes(c);
    // Each kind of screen names one index, the same for every screen of the kind.
    const byKind = new Map<string, Set<number>>();
    d.spec.screens.forEach((one, s) => {
      const kind = s === 0 ? 'attempt' : d.spec.devices.length === 0 ? 'nothing' : 'question';
      byKind.set(kind, new Set([...(byKind.get(kind) ?? []), ...one.leads]));
    });
    assert.equal(modes.length, d.spec.screens.length, name);
    for (const [kind, indices] of byKind) {
      assert.equal(indices.size, 1, `${name} ${kind}`);
      const index = [...indices][0]!;
      const page = map.records[index]!;
      // The configuration's page is the rules' page for the kind, rectangle for rectangle and code for code.
      const want = areaForm(hitPageAreasOf(HELP_HIT_PARTS[kind as keyof typeof HELP_HIT_PARTS], kind).map(({ area, code }) => ({ ...area, code })));
      assert.equal(areaForm(page.areas), want, `${name} ${kind}`);
      kinds.set(kind, new Set([...(kinds.get(kind) ?? []), name]));
      pages += 1;
      bytes += 15 * page.areas.length + 1;
    }
    assert.equal(buildOneHelpScreens(c, d.spec).hits.size, byKind.size, name);
  }
  // The attempt screen's on all sixteen, the questions' on the fifteen with a device to ask about, "Nothing to do"'s on the one without.
  assert.deepEqual([...kinds].map(([kind, set]) => [kind, set.size]).sort(), [['attempt', 16], ['nothing', 1], ['question', 15]]);
  assert.deepEqual({ pages, bytes }, { pages: 32, bytes: 2657 });
});

test('the attempt screen\'s and the questions\' hit pages swapped in a description are not copied back: the builder puts each kind\'s page at the index it is given and the file differs; and two kinds named to one index are refused',
     skipUnless('harvest_one_two_devices'), () => {
  const c = parse(require_('harvest_one_two_devices'));
  const rebuilt = (change: (spec: ReturnType<typeof describeOneHelpScreens>['spec']) => void): Uint8Array => {
    const layout = takeApart(c);
    const d = describeOneHelpScreens(c, layout);
    change(d.spec);
    return layOutContainer(withOneHelpScreens(layout, buildOneHelpScreens(c, d.spec), d.place)).bytes;
  };
  assert.equal(firstDifference(rebuilt(() => undefined), c.blob), undefined);
  // On this compile the attempt screen is touched through hit page 24 and every question through 4, the composed
  // test setup's donor indices.
  const d = describeOneHelpScreens(c, takeApart(c));
  assert.deepEqual([...new Set(d.spec.screens.map((one) => one.leads[0]))], [24, 4]);
  const swapped = rebuilt((spec) => spec.screens.forEach((one) => { one.leads = [one.leads[0] === 24 ? 4 : 24]; }));
  assert.notEqual(firstDifference(swapped, c.blob), undefined);
  // And the pages themselves moved with their kinds: 24 holds the questions' six areas, 4 the attempt screen's five.
  const map = touchPages(parse(swapped))!;
  const form = (kind: keyof typeof HELP_HIT_PARTS): string => areaForm(hitPageAreasOf(HELP_HIT_PARTS[kind], kind).map(({ area, code }) => ({ ...area, code })));
  assert.equal(areaForm(map.records[24]!.areas), form('question'));
  assert.equal(areaForm(map.records[4]!.areas), form('attempt'));
  assert.throws(() => rebuilt((spec) => { spec.screens[0]!.leads = [4]; }), /two help screens of other kinds are both hit page 4/);
});
