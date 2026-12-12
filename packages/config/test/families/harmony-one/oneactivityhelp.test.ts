/**
 * An activity's own help on the Harmony One: read on Logitech's compiles, and built from a document,
 * `reference/architectures/harmony-one/compiler.md`, "An activity's help".
 *
 * **What was read.** Help pressed while an activity runs is bound in the activity's own key map, base slot 9, tag
 * `0xA6`, straight to `0x7E` its attempt screen, on all 63 activities of the eighteen English compiles and on the Dutch
 * compile's one. The chains are found by that structure, and what each question sends is read by it on all 64; the
 * Dutch chain's words are not ours, so its description refuses at its first question. Each chain is the power off help's template,
 * `helpScreens`: the attempt screen, the "If not" question and four screens a question, titled with the activity's
 * name, asking "Is the X on?", "Is the X set to the Y input?", or where the catalogue reaches an input through states
 * of the device's own, "Is the TV Screen set to HDMI1?", with no "input"; and one screen, "Ensure the X is on." with
 * OK alone, for a device the activity switches on with no power command. What leaves it, Help on every question and
 * every way out, enters the activity's working screen, where the power off help runs its value map. 262 questions
 * over the 63: 129 a device's power, 110 an input (34 of them a state), 23 "Ensure" screens; 219 sent unasked.
 *
 * **What the start predicts.** The questions are the activity's start read by the shared `describeActivityHelp`, the
 * Harmony 600 family's reader: the codes and the order on 64 of 64 chains, the Dutch one among them, powers whose on
 * and off are one command first, then the rest, then the devices with no power command, then the inputs, each in the
 * start's order. Which are sent unasked is predicted on 57: the PlayStation 3, whose off is the long press version of its on, is not sent
 * unasked on six (the Off help rule of the Harmony 600 family, `describeOffHelp`, holds it there; on `one_config` it
 * is sent unasked all the same), and on `one_config_unprogrammed` a television whose on and off are two codes is not
 * either, with nothing in the configuration to say why. The codes are compared, not the lists: Logitech's questions
 * send the device's own command list, the same code where the start's transition sends a copy of it, one with a wait.
 *
 * **What the builder leans on**, each held over the 63: every number of an activity's chain that is not its own
 * list, a mode or a question's sends is the value the power off help's chain holds for the same role (the activity's
 * "Ensure" timer apart); the attempt screen and the questions are touched through the power off help's two pages and
 * draw its pictures, but for the picture under a question, which is the picture the activity's start up screen draws,
 * the same bytes, so a question of ours draws the start up screen's own.
 *
 * **What is built**, `withOneActivityHelp`, by default, as on the Harmony 600, 650, 665 and 700, and left out where
 * `RecipeSources.activityHelp` is false: per activity of a document the questions `oneActivityHelpQuestions` makes
 * from its start, one per input in the document's words as the Harmony 600, 650 and 700's are, and no "Ensure" screen;
 * read back by the same reader, `oneActivityHelpChains` and `describeOneActivityHelp`, and rebuilt byte for byte by the
 * builders' own check, `oneBuiltBytes`. A document built with it left out builds without the help, the fingerprint
 * the test setup's reference holds as run. The composer itself, `composeSetup`, builds it only where
 * asked, since it composes onto Logitech's compiles too; the One's build from a document asks unless told not to.
 *
 * Every figure is exact. Sources checked before the work: the reference's pages for both families and the One family's
 * power off help and its test; Logitech's client was not needed, every
 * question being read off the compiles.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ONE_FAMILY, require_, sampled, skipUnless, slow } from '@freeharmony-sdk/lab';
import { type Container, parse } from '../../../src/index.ts';
import { builtDigest, readRecipe } from '../../../src/node.ts';
import { composeSetup, layOutContainer, takeApart } from '../../../src/build.ts';
import { handlerSets, modeRecords, screenProgram, taggedList } from '../../../src/internal.ts';
import { activityBindings } from '../../../src/inventory/activities.ts';
import { SCREEN_CALL, SCREEN_DRAW_IMAGE, bitmapAt, pictureReference } from '../../../src/screens/screen.ts';
import { carriedCatalogue } from '../../../src/catalogue/carried.ts';
import { unblendedSelects } from '../../../src/drawing/blending.ts';
import { describeActivityHelp } from '../../../src/shared/activityhelp.ts';
import { buildEmptyOneConfiguration } from '../../../src/families/harmony-one/empty.ts';
import { oneBuiltBytes } from '../../../src/families/harmony-one/builders.ts';
import {
  HELP_TAG,
  NO,
  buildOneHelpScreens,
  checkOneActivityHelp,
  describeOneActivityHelp,
  describeOneHelpScreens,
  helpNumbering,
  oneActivityHelpChains,
  withOneHelpScreens,
} from '../../../src/families/harmony-one/helpscreens.ts';
import '../../../src/support/resources.node.ts';
import { builtConfiguration } from '../../references/built.ts';
import { referenceBuilt } from '../../references/shared.ts';

/** The one Harmony One compile in Dutch, whose screens draw Logitech's Dutch words. */
const DUTCH = 'one_friend_asfound_config';

/** Every English compile's activity help, `checkOneActivityHelp` summed over its chains, with its activities. */
const READ: Readonly<Record<string, { activities: number; chains: number; questions: number; inputs: number; screens: number; lists: number }>> = {
  one_config: { activities: 8, chains: 8, questions: 35, inputs: 15, screens: 144, lists: 1112 },
  one_config_unprogrammed: { activities: 1, chains: 1, questions: 3, inputs: 2, screens: 14, lists: 108 },
  one_spare_after_sync: { activities: 1, chains: 1, questions: 2, inputs: 1, screens: 10, lists: 76 },
  one_spare_myharmony: { activities: 7, chains: 7, questions: 29, inputs: 12, screens: 121, lists: 934 },
  one_spare_20260830: { activities: 7, chains: 7, questions: 29, inputs: 12, screens: 121, lists: 934 },
  calibration_one: { activities: 2, chains: 2, questions: 9, inputs: 4, screens: 40, lists: 312 },
  calibration_favchannels: { activities: 2, chains: 2, questions: 9, inputs: 4, screens: 40, lists: 312 },
  calibration_favzero: { activities: 7, chains: 7, questions: 29, inputs: 12, screens: 121, lists: 934 },
  compiled_protocols: { activities: 7, chains: 7, questions: 29, inputs: 12, screens: 121, lists: 934 },
  compiled_protocols_2: { activities: 7, chains: 7, questions: 29, inputs: 12, screens: 121, lists: 934 },
  compiled_protocols_3: { activities: 7, chains: 7, questions: 29, inputs: 12, screens: 121, lists: 934 },
  harvest_one_two_devices: { activities: 0, chains: 0, questions: 0, inputs: 0, screens: 0, lists: 0 },
  harvest_one_families_1: { activities: 0, chains: 0, questions: 0, inputs: 0, screens: 0, lists: 0 },
  harvest_one_families_2: { activities: 0, chains: 0, questions: 0, inputs: 0, screens: 0, lists: 0 },
  harvest_one_families_3: { activities: 0, chains: 0, questions: 0, inputs: 0, screens: 0, lists: 0 },
  one_friend_legacy_sync_config: { activities: 3, chains: 3, questions: 12, inputs: 4, screens: 51, lists: 394 },
  phase7_before: { activities: 2, chains: 2, questions: 9, inputs: 4, screens: 40, lists: 312 },
  phase7_after: { activities: 2, chains: 2, questions: 9, inputs: 4, screens: 40, lists: 312 },
};

/** The chains whose questions sent unasked the start does not predict, by compile and activity key map. */
const RESENT_OTHERWISE = [
  'calibration_favzero 9', 'compiled_protocols 8', 'compiled_protocols_2 8', 'compiled_protocols_3 8',
  'one_config_unprogrammed 7', 'one_spare_20260830 9', 'one_spare_myharmony 9',
];

const parsed = new Map<string, Container>();
const compile = (name: string): Container => {
  const held = parsed.get(name) ?? parse(require_(name));
  parsed.set(name, held);
  return held;
};

/** The infrared records a list sends through the lists it calls, joined: what a question sends, compared by code. */
function codesOf(c: Container, lists: readonly number[]): string {

  const bodies = c.actionLists() ?? [];

  return lists
    .map((index) => (bodies[index] ?? []).filter((one) => one.opcode === 0x7d).map((one) => one.operand.toString(16)).join('.'))
    .join('+');

}

/** Per question of a chain: what No sends and whether the attempt sends it unasked, or `ensure` for an "Ensure" screen. */
function chainAsks(c: Container, chain: ReturnType<typeof oneActivityHelpChains>[number]): string[] {

  const records = modeRecords(c) ?? [];
  const bodies = c.actionLists() ?? [];

  return chain.firsts.map((first) => {
    if (first.ensure === true) return 'ensure';
    const page = records[first.mode]?.pages[0];
    const no = page === undefined ? undefined : taggedList(c, page.list)?.entries.find((one) => one.tag === NO);
    const calls = (bodies[no?.operand ?? -1] ?? []).filter((one) => one.opcode === 0x7f).map((one) => one.operand);
    return `${codesOf(c, calls)}${first.resend ? '' : ' (not unasked)'}`;
  });

}

/** The same, predicted from the activity's start by `describeActivityHelp`. */
function predictedAsks(c: Container, set: number): string[] {

  const d = describeActivityHelp(c, set);
  const asked = (part: { sends: readonly number[]; toggles: boolean }): string =>
    `${codesOf(c, part.sends)}${part.toggles ? ' (not unasked)' : ''}`;

  return [
    ...d.powers.filter((one) => one.sends.length > 0).map(asked),
    ...Array.from({ length: d.unpowered }, () => 'ensure'),
    ...d.inputs.flatMap((one) => one.parts.filter((part) => part.sends.length > 0).map(asked)),
  ];

}

/** The pictures a mode's page and the chrome it calls draw, as `x,y` and the picture's bytes. */
function picturesOf(c: Container, mode: number): { at: string; bytes: string }[] {

  const page = modeRecords(c)?.[mode]?.pages[0];
  const program = page === undefined ? [] : screenProgram(c, page.program) ?? [];
  const drawn = [
    ...program.filter((one) => one.opcode === SCREEN_CALL).flatMap((one) => one.targets.flatMap((at) => screenProgram(c, at) ?? [])),
    ...program,
  ].filter((one) => one.opcode === SCREEN_DRAW_IMAGE);

  return drawn.map((one) => {
    const address = pictureReference(one) as number;
    const length = bitmapAt(c, address)?.length ?? 0;
    const from = c.blobOffsetOf(address) as number;
    return { at: `${one.operands[0]},${one.operands[1]}`, bytes: Buffer.from(c.blob.slice(from, from + length)).toString('hex') };
  });

}

test('Logitech\'s activity help on all nineteen Harmony One compiles: 63 chains on the 63 activities of the eighteen in English, each rebuilt byte for byte from a description, 262 questions, 110 of them an input, 1105 screens and 8542 lists; the Dutch compile\'s one chain is found by its structure and refused at its first question\'s Dutch words',
     slow(skipUnless(...ONE_FAMILY.full)), () => {

  const totals = { activities: 0, chains: 0, questions: 0, inputs: 0, screens: 0, lists: 0 };
  for (const name of ONE_FAMILY.full.filter((one) => one !== DUTCH)) {
    const c = compile(name);
    const rows = checkOneActivityHelp(c);
    const got = {
      activities: new Set(activityBindings(c).map((one) => one.activity)).size,
      chains: rows.length,
      questions: rows.reduce((sum, one) => sum + one.questions, 0),
      inputs: rows.reduce((sum, one) => sum + one.inputs, 0),
      screens: rows.reduce((sum, one) => sum + one.screens, 0),
      lists: rows.reduce((sum, one) => sum + one.lists, 0),
    };
    assert.deepEqual(got, READ[name], name);
    for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += got[key];
  }

  assert.deepEqual(totals, { activities: 63, chains: 63, questions: 262, inputs: 110, screens: 1105, lists: 8542 });

  // The Dutch compile's one activity has its chain, found by the Help binding and the attempt screen it enters, and
  // its description reads a question's device and input out of the words, which are Logitech's Dutch and not ours.
  const dutch = compile(DUTCH);

  assert.equal(new Set(activityBindings(dutch).map((one) => one.activity)).size, 1);
  assert.equal(oneActivityHelpChains(dutch).length, 1);
  assert.throws(() => checkOneActivityHelp(dutch), /mode 42 asks 'Staat uw Tv Philips aan\?'/);

});

test('what each question of Logitech\'s 64 chains sends, the Dutch compile\'s one among them, is what the activity\'s start sends, in the start\'s order by describeActivityHelp, on 64 of 64; which are sent unasked on 57, the other seven named, 220 questions in all and something on every chain',
     slow(skipUnless(...ONE_FAMILY.full)), () => {

  const codesDiffer: string[] = [];
  const resentDiffers: string[] = [];
  let chains = 0;
  let unasked = 0;
  let sendingUnasked = 0;
  for (const name of ONE_FAMILY.full) {
    const c = compile(name);
    for (const chain of oneActivityHelpChains(c)) {
      chains += 1;
      unasked += chain.firsts.filter((one) => one.resend === true).length;
      if (chain.firsts.some((one) => one.resend === true)) sendingUnasked += 1;
      const read = chainAsks(c, chain);
      const predicted = predictedAsks(c, chain.set);
      const plain = (asks: readonly string[]): string => asks.map((one) => one.replace(' (not unasked)', '')).join(' | ');
      if (plain(read) !== plain(predicted)) codesDiffer.push(`${name} ${chain.set}`);
      else if (read.join(' | ') !== predicted.join(' | ')) resentDiffers.push(`${name} ${chain.set}`);
    }
  }

  assert.equal(chains, 64);
  assert.deepEqual(codesDiffer, []);
  assert.deepEqual(resentDiffers.sort(), RESENT_OTHERWISE);

  // 219 of the English chains' 262 questions are sent unasked and one of the Dutch chain's, and every chain sends something unasked, so none of Logitech's has
  // the shape of the power off help with nothing to send, which keeps the "If not" question out.
  assert.equal(unasked, 220);
  assert.equal(sendingUnasked, 64);

});

test('on Logitech\'s 63 English chains every number but the chain\'s own lists, modes and sends is the power off help\'s for the same role, but the "Ensure" timer of the 23 holding an "Ensure" screen; every screen is touched through the power off help\'s page of its kind; and a question draws the start up screen\'s picture, the same bytes',
     slow(skipUnless(...ONE_FAMILY.full)), () => {

  let chains = 0;
  let ensureTimers = 0;
  for (const name of ONE_FAMILY.full) {
    const c = compile(name);
    const found = oneActivityHelpChains(c);
    // The Dutch compile's power off help is described out of its words, which are not ours, so it has no roles to
    // hold its chain's numbers against.
    if (found.length === 0 || name === DUTCH) continue;
    const off = describeOneHelpScreens(c, takeApart(c));
    const offRoles = helpNumbering(off).roles;
    const offScreens = off.spec.screens;
    const sets = handlerSets(c)?.addresses ?? [];
    for (const chain of found) {
      chains += 1;
      const d = describeOneActivityHelp(c, takeApart(c), chain);
      for (const [role, value] of helpNumbering(d).roles) {
        if (role.startsWith('mode ') || role.startsWith('off ') || role.startsWith('wait ')) continue;
        if (role === 'ensure timer') {
          ensureTimers += 1;
          continue;
        }
        assert.equal(value, offRoles.get(role), `${name} ${chain.set} ${role}`);
      }
      // The attempt on the power off attempt's page, every other screen on the question's, an "Ensure" screen apart.
      d.spec.devices.forEach((one, i) => {
        if (one.ensure === true) return;
        const first = chain.firsts[i]?.mode;
        const screen = d.spec.screens.find((each) => each.mode === first);
        assert.deepEqual(screen?.leads, offScreens[offScreens.length - 4]?.leads, `${name} ${chain.set} question ${i}`);
      });
      assert.deepEqual(d.spec.screens[0]?.leads, offScreens[0]?.leads, `${name} ${chain.set} attempt`);
      assert.deepEqual(picturesOf(c, chain.modes[0] as number), picturesOf(c, offScreens[0]?.mode as number), `${name} ${chain.set} attempt`);
      // The start up screen, the first mode the activity's enter list enters, draws the question's picture at 57, 67.
      const enter = taggedList(c, sets[chain.set] as number)?.entries.find((one) => one.tag === 1);
      const startup = (c.actionLists()?.[enter?.operand ?? -1] ?? []).find((one) => one.opcode === 0x7e)?.operand as number;
      const icon = picturesOf(c, startup).find((one) => one.at === '57,67');
      const question = picturesOf(c, chain.modes[1] as number).find((one) => one.at === '57,67');
      assert.ok(icon !== undefined, `${name} ${chain.set}`);
      assert.equal(question?.bytes, icon.bytes, `${name} ${chain.set}`);
    }
  }

  assert.equal(chains, 63);
  assert.equal(ensureTimers, 23);

});

test('a blinded input rebuilds every chain of the English compiles of the two a step walks, the Dutch compile\'s chain being refused at its words: no byte of an activity\'s help outside its description reaches the build',
     skipUnless(...sampled(ONE_FAMILY)), () => {

  for (const name of sampled(ONE_FAMILY)) {
    const c = compile(name);
    for (const chain of oneActivityHelpChains(c)) {
      // The Dutch chain is found by its structure and described out of its words, which are Logitech's Dutch.
      if (name === DUTCH) {
        assert.throws(() => describeOneActivityHelp(c, takeApart(c), chain), /asks 'Staat uw Tv Philips aan\?'/);
        continue;
      }

      const first = describeOneActivityHelp(c, takeApart(c), chain);
      const blinded = c.blob.slice();
      const flipped = [...first.structure].filter((at) => !first.described.has(at)).sort((a, b) => a - b);
      for (const at of flipped) blinded[at] = (blinded[at] as number) ^ 0xff;
      // The description finds its way through the configuration and reads every value through the blinded bytes, and
      // the build runs over a layout whose pieces hold the blinded bytes too.
      const layout = takeApart(c);
      const d = describeOneActivityHelp(c, layout, chain, (at) => blinded[at] as number);
      assert.deepEqual(d.spec.devices, first.spec.devices, `${name} ${chain.set}`);
      const laid = layOutContainer(layout);
      const pieces = [layout.keyTable, ...layout.body,
        ...layout.sections.flatMap((s) => (s === undefined ? [] : [...s.before, ...s.head])), ...layout.pictures];
      const starts = pieces.map((piece) => ({ piece, at: laid.offsetOf(piece) as number })).sort((a, b) => a.at - b.at);
      let k = 0;
      for (const at of flipped) {
        while (k + 1 < starts.length && (starts[k + 1] as (typeof starts)[number]).at <= at) k += 1;
        const one = starts[k] as (typeof starts)[number];
        one.piece.bytes[at - one.at] = blinded[at] as number;
      }
      assert.ok(flipped.length > 0);
      const out = layOutContainer(withOneHelpScreens(layout, buildOneHelpScreens(parse(blinded), d.spec), d.place)).bytes;
      const differs = out.findIndex((one, k) => one !== c.blob[k]);
      assert.equal(differs, -1, `${name} ${chain.set} differs at ${differs}`);
    }
  }

});

test('a description of Logitech\'s chain with two questions swapped, a name changed, an input changed or a question sent unasked made one that is not, is refused by the builder or the byte comparison',
     skipUnless('calibration_one'), () => {

  const c = compile('calibration_one');
  const chain = oneActivityHelpChains(c)[0]!;
  type Spec = ReturnType<typeof describeOneActivityHelp>['spec'];
  const tamper = (change: (spec: Spec) => void): void => {
    const layout = takeApart(c);
    const d = describeOneActivityHelp(c, layout, chain);
    change(d.spec);
    const out = layOutContainer(withOneHelpScreens(layout, buildOneHelpScreens(c, d.spec), d.place)).bytes;
    if (out.length !== c.blob.length || out.some((one, k) => one !== c.blob[k])) throw new Error('the rebuilt file differs');
  };

  tamper(() => undefined);
  // The byte comparison, or the builder finding that a text drawn by reference elsewhere no longer matches a word of the
  // screens it builds: a name moved to another question is such a text.
  const refused = /differs|names the inside of a replaced structure/;
  assert.throws(() => tamper((spec) => { [spec.devices[0], spec.devices[1]] = [spec.devices[1]!, spec.devices[0]!]; }), refused);
  assert.throws(() => tamper((spec) => { spec.devices[0]!.name = spec.devices[0]!.name.slice(1); }), refused);
  const input = (spec: Spec) => spec.devices.find((one) => one.input !== undefined)!;
  assert.throws(() => tamper((spec) => { input(spec).input = input(spec).input!.slice(1); }), refused);
  // A question sent unasked made one that is not takes fewer numbers, so a list of the screen's own is built twice.
  assert.throws(() => tamper((spec) => { spec.devices[0]!.resend = false; }), /list \d+ is built two ways/);

});

// ---------------------------------------------------------------------------------------------------------
// Built from a document.

const REFERENCES = fileURLToPath(new URL('../../references/', import.meta.url));
const ONE_TEST = (): unknown => JSON.parse(readFileSync(join(REFERENCES, 'one-test.json'), 'utf8')) as unknown;
const REFERENCE = (JSON.parse(readFileSync(join(REFERENCES, 'references.json'), 'utf8')) as { name: string; builtAt: string; sha256: string }[])
  .find((one) => one.name === 'one-test')!;

/** The test setup's reference composed onto the empty One with every activity's help, once for the tests below. */
let helpedOnce: ReturnType<typeof composeSetup> | undefined;
const helped = (): ReturnType<typeof composeSetup> => {

  if (helpedOnce !== undefined) return helpedOnce;

  const recipe = readRecipe(ONE_TEST());
  const donor = buildEmptyOneConfiguration({ skin: 54, builtAt: REFERENCE.builtAt, blend: false });
  helpedOnce = composeSetup(recipe, {
    donor: donor.bytes,
    builtAt: REFERENCE.builtAt,
    archive: carriedCatalogue(recipe)!,
    activityHelp: true,
  });

  return helpedOnce;

};

/** The questions each activity of the test setup's reference asks, in the document's words, by its start. */
const TEST_SETUP_QUESTIONS = [
  'TV kijken: KPN (not unasked), LG TV, Denon, LG TV / HDMI 1, Denon / CBL/SAT',
  'Film kijken: Kodi (not unasked), Plasma, Denon, Plasma / HDMI 2, Denon / Media Player',
  'Muziek: Kodi (not unasked), Sony HT (not unasked), Sony HT / Audio 2 (not unasked)',
  'Kodi kijken: Kodi (not unasked), LG TV, Switch, LG TV / HDMI 3, Switch / Input 2',
  'Plasma kijken: KPN (not unasked), Plasma, Plasma / HDMI 1',
];

test('the test setup\'s five activities built with their help read back as five chains asking in the document\'s words, one question per power and per input, Help in each activity\'s key map entering its attempt screen, and every byte rebuilt by the builders\' own check',
     slow(), () => {

  const out = helped();
  const view = unblendedSelects(out.container, out.blended);
  const chains = oneActivityHelpChains(view);
  const sets = handlerSets(view)?.addresses ?? [];

  const asked = chains.map((chain) => {
    const d = describeOneActivityHelp(view, takeApart(view), chain);
    const help = taggedList(view, sets[chain.set] as number)?.entries.find((one) => one.tag === HELP_TAG);
    assert.deepEqual([help?.opcode, help?.operand], [0x7e, chain.modes[0]], d.spec.kind?.title);
    const questions = d.spec.devices.map((one) => `${one.name}${one.input === undefined ? '' : ` / ${one.input}`}${one.resend ? '' : ' (not unasked)'}`);
    return `${d.spec.kind?.title}: ${questions.join(', ')}`;
  });
  assert.deepEqual(asked, TEST_SETUP_QUESTIONS);
  assert.deepEqual(chains.map((one) => one.modes.length), [22, 22, 14, 22, 14]);

  // Each chain described, built and put back byte for byte, and the whole file's builders' attribution with it.
  assert.deepEqual(checkOneActivityHelp(view).map((one) => one.screens), [22, 22, 14, 22, 14]);
  assert.equal(oneBuiltBytes(out.container, out.blended).generated['help screens'], 26462);

});

test('a document built as it comes carries every activity\'s help and is its reference\'s build, the same as asking for it, and leaving it out is the build from before the help: the control',
     slow(), () => {

  // The document as it comes is its reference's own build, the one every test that reads the test setup asks for.
  const plain = referenceBuilt('one-test');
  assert.equal(builtDigest(plain), REFERENCE.sha256);

  // Asking for it is the default, byte for byte. A build with an option stated is this file's own, made once and
  // kept, `../../references/built.ts`.
  const asked = builtConfiguration(ONE_TEST(), { builtAt: REFERENCE.builtAt, activityHelp: true });
  assert.equal(builtDigest(asked), REFERENCE.sha256);
  assert.deepEqual(asked.bytes, plain.bytes);

  // Left out, the build is the one the reference held before the help was built by default, but for USB Connected's
  // notice, which came later, so the help is the whole of what moves the two apart. With the notice off as well it is
  // the build the spare Harmony One's test setup ran, `references.test.ts`.
  const leftOut = builtConfiguration(ONE_TEST(), { builtAt: REFERENCE.builtAt, activityHelp: false });
  assert.equal(builtDigest(leftOut), '10b181f5481a0b29e370485fa66740a22a4efb10e0233964f44b437a4434176a');

  assert.equal(oneActivityHelpChains(parse(plain.bytes)).length, 5);
  assert.equal(oneActivityHelpChains(parse(leftOut.bytes)).length, 0);

  // What the help costs the test setup, the figure the reference quotes: without it, then with it.
  const sizes = [leftOut, plain].map((one) => one.bytes.length);
  assert.deepEqual(sizes, [960451, 983023]);

});
