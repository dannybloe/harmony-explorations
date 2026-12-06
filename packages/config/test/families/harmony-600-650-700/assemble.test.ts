/**
 * A setup description and a donor in, a whole container out, sections 362 and 364.
 *
 * **Four things are measured here.** The list census a renumbering of base slot 10 rests on, over 22
 * Logitech compiles of the Harmony 600, 650 and 700: dropping every list they reach by nothing changes
 * nothing a person sees and passes the builders' checks that read the compile, and the drop refuses a census short of any one
 * holder, every holder naming lists a drop moves. The assembly of the Harmony 650's test setup with Logitech's clean compile as the donor:
 * what it drops, what a person sees against the donor and against the 10.2.2 composition, and why the
 * two differ in length. And which bytes of each a generator reproduces, which is the premise table of
 * section 362: what is still the donor's. And, since section 364, the assembly composing the setup's
 * devices and activities the donor lacks: on the starting compile, the test setup there without its Radio sequence,
 * whose steps send to a device the compile holds, and refused on the smallest one.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { ARCH14_22_FAMILY, IR_ARCHIVE_SAMPLE, needing, require_, skipUnless, skipWithoutIrArchiveSample, slow } from '@freeharmony-sdk/lab';
import type { CatalogueSource, Container, Recipe, RecipeScreenItem } from '../../../src/index.ts';
import { archiveAt } from '../../../src/catalogue/catalogue.node.ts';
import { devices, parse, readRecipe } from '../../../src/index.ts';
import {
  AssemblyError,
  checkBlendedLetters,
  checkOxaniumFonts,
  dropLists,
  layOutContainer,
  listCallSites,
  namedLists,
  takeApart,
  withWiring,
} from '../../../src/build.ts';
import {
  characterMap,
  claims,
  ACTIVITY_STATE_NAME,
  MAP_VALUE_OPCODE,
  fontSets,
  modeRecords,
  screenStrings,
  stateVariables,
} from '../../../src/internal.ts';
import { FOUR_SLOT_CHOICES } from '../../../src/families/harmony-600-650-700/choices.ts';
import { DEVICES_KEY_TAG } from '../../../src/families/harmony-600-650-700/chrome.ts';
import { ladderOf, oxaniumLabelSizes } from '../../../src/families/harmony-600-650-700/devicemode.ts';
import { buildScreenTexts, checkScreenTexts, describeScreenTexts, withScreenTexts } from '../../../src/families/harmony-600-650-700/screentexts.ts';
import { buildFirmwareScreens, checkFirmwareScreens, describeFirmwareScreens, withFirmwareScreens } from '../../../src/families/harmony-600-650-700/firmwarescreens.ts';
import { buildWiring, checkWiring, describeWiring } from '../../../src/families/harmony-600-650-700/wiring.ts';
import { type Assembled, assembleSetup, attributeBytes, compareDrawnTexts } from '../../../src/families/harmony-600-650-700/assemble.ts';
import { activityEntriesByName, buildScreenRecords, checkScreenRecords, describeScreenRecords, inActivityOrder, withScreenRecords } from '../../../src/families/harmony-600-650-700/screenrecords.ts';
import { checkStateBackgrounds } from '../../../src/families/harmony-600-650-700/backgrounds.ts';
import { compareViews, setupView } from '../../../src/families/harmony-600-650-700/compare.ts';
import '../../../src/support/resources.node.ts';

/**
 * The 22 arch 14 compiles sections 356 to 360 measure, by the skin each states: 13 Harmony 650, 2 Harmony
 * 600, 7 Harmony 700. Section 360's 23 adds `harvest_650_two_devices`, which holds no activity to compare.
 */
const TWENTY_TWO = ARCH14_22_FAMILY.full;

const containerOf = (name: string): Container => parse(new Uint8Array(require_(name)));
/** What composing needs beside the donor: the catalogue's archive. The device count is the recipe's model's. */
const composing = (): { archive: CatalogueSource } => ({ archive: archiveAt(IR_ARCHIVE_SAMPLE!) });
/** A setup file, read as a recipe, which checks its shape. */
const setupOf = (file: string): Recipe =>
  readRecipe(JSON.parse(readFileSync(new URL(`../../../../remote/setups/${file}`, import.meta.url), 'utf8')));
/**
 * An assembly, made once per file for the same setup, choices and donor, and handed to every test that asks
 * for it again.
 *
 * **Why.** An assembly of the Harmony 650's test setup takes several seconds, and seven of this file's calls
 * asked for three assemblies between them: our letters on the starting compile three times, the blended
 * look twice and the clean compile twice, so four were made again. Measured on 23 October 2026, when this file was the
 * slowest of the suite. The calls that assemble something only one test makes, and every refusal, still
 * call `assembleSetup` themselves.
 *
 * **Every test only reads its assembly, and that is checked rather than assumed**: the bytes and the
 * container's blob are kept as copies when assembled and compared on every reuse, so a test that changed a
 * shared assembly fails in the next one that asks for it instead of passing on bytes it did not build.
 */
const ASSEMBLED = new Map<string, { out: Assembled; bytes: Uint8Array; blob: Uint8Array }>();
function assembled(setup: Recipe, donor: string, extra: { archive?: CatalogueSource } = {}): Assembled {
  // The setup is plain JSON data and the donor a lab name, so the key states the whole of the input.
  const key = JSON.stringify([setup, donor, extra]);
  const kept = ASSEMBLED.get(key);
  if (kept !== undefined) {
    assert.ok(Buffer.from(kept.out.bytes).equals(kept.bytes) && Buffer.from(kept.out.container.blob).equals(kept.blob),
      'a test changed an assembly another test reuses');
    return kept.out;
  }
  const out = assembleSetup(setup, { donor: require_(donor), ...extra });
  ASSEMBLED.set(key, { out, bytes: out.bytes.slice(), blob: out.container.blob.slice() });
  return out;
}
/** A recipe with no working screen stated for any activity. */
const withoutScreens = (recipe: Recipe): Recipe =>
  ({ ...recipe, activities: recipe.activities.map(({ screen: _, ...rest }) => rest) });
const front = (c: Container): number => buildWiring(describeWiring(takeApart(c))).frontLength;
/**
 * Per holder on `h650_test_config_clean`: its places, those naming a list the drop of its 323 unreached
 * lists moves, and the lists no other holder names. A page list and its second copy hold the same lists,
 * section 69, but 426 of the 700 places name a different table entry from the copy's, and 274 the same
 * one; the copy's own are lists no firmware path reaches, and the census keeps them, since an emitter
 * reproduces the copies.
 */
const HOLDERS_ON_THE_CLEAN_COMPILE = {
  'action list': [3308, 3308, 1837],
  'base slot 9 entry': [345, 339, 31],
  'leading list': [7, 2, 5],
  'mode key map': [734, 733, 377],
  'page list': [700, 698, 426],
  'page list copy': [700, 698, 426],
  'screen program': [5769, 5759, 5769],
  'state transition': [92, 91, 69],
  timer: [4, 4, 3],
};

/** The lists nothing reaches, the census's own answer. */
const unreached = (c: Container): number[] => {
  const named = namedLists(c);
  return (c.actionLists() ?? []).map((_, k) => k).filter((k) => !named.has(k));
};

// ---------------------------------------------------------------------------------------------------
// The census
// ---------------------------------------------------------------------------------------------------

test('dropping every list a Logitech compile reaches by nothing changes nothing a person sees and passes the wiring, screen record, firmware screen and text checks wherever they read the compile, on 22 compiles of three models',
     slow(skipUnless(...TWENTY_TWO)), () => {
  let dropped = 0;
  let bytes = 0;
  let sites = 0;
  const passing = new Map<string, number>();
  for (const name of TWENTY_TWO) {
    const c = containerOf(name);
    const census = listCallSites(c);
    sites += census.length;
    const gone = unreached(c);
    const floor = front(c);
    // None below the wiring's front, where an index is the firmware's.
    assert.equal(gone.filter((k) => k < floor).length, 0, `${name}: a list below the front reached by nothing`);
    const d = dropLists(c, gone, floor, census);
    dropped += d.dropped.length;
    bytes += d.length;
    const e = parse(d.bytes);
    assert.ok(e.allChecksPass, `${name}: the result fails its own checks`);
    assert.deepEqual(compareViews(setupView(e), setupView(c)), [], `${name}: a person sees a difference`);
    assert.equal(namedLists(e).size, (e.actionLists() ?? []).length, `${name}: a list is reached by nothing after`);
    checkWiring(e);
    checkScreenRecords(e);
    // The two builders that refuse a compile they do not read: held to pass after where they pass before.
    for (const [check, tally] of [[checkFirmwareScreens, 'firmware screens'], [checkScreenTexts, 'texts']] as const) {
      try {
        check(c);
      } catch {
        continue;
      }
      check(e);
      passing.set(tally, (passing.get(tally) ?? 0) + 1);
    }
  }
  // All 22 read before the drop and after. `h650_issue36_config`'s firmware screens did not read until
  // section 368 named its capital `I`, which their battery screen spells, and this said 21 until then.
  assert.deepEqual(Object.fromEntries(passing), { 'firmware screens': 22, texts: 22 });
  assert.equal(sites, 232309);
  assert.equal(dropped, 6528);
  assert.equal(bytes, 48801);
});

test('every holder of the census names lists a drop moves, and the drop refuses a census short of any one of them',
     skipUnless('h650_test_config_clean', 'h650_favourites_config'), () => {
  const c = containerOf('h650_test_config_clean');
  const census = listCallSites(c);
  const gone = unreached(c);
  const floor = front(c);
  const lowest = Math.min(...gone);
  // Per holder: its places, the places naming a list the drop renumbers, and the lists no other holder
  // names. A holder whose places all name lists below the lowest drop could be left out harmlessly here,
  // and none is such a holder.
  const by = new Map<string, [number, number, number]>();
  for (const holder of new Set(census.map((one) => one.holder))) {
    const mine = census.filter((one) => one.holder === holder);
    const others = new Set(census.filter((one) => one.holder !== holder).map((one) => one.list));
    by.set(holder, [mine.length, mine.filter((one) => one.list > lowest).length,
      new Set(mine.map((one) => one.list).filter((k) => !others.has(k))).size]);
  }
  assert.deepEqual(Object.fromEntries([...by].sort()), HOLDERS_ON_THE_CLEAN_COMPILE);
  // The whole census drops; short of any one holder, `checkRenumbering` refuses what is left.
  assert.equal(dropLists(c, gone, floor, census).dropped.length, 323);
  for (const holder of by.keys()) {
    assert.throws(() => dropLists(c, gone, floor, census.filter((one) => one.holder !== holder)), AssemblyError,
      `without the ${holder} places the drop is not refused`);
  }
  // The tenth holder, the number senders, section 154, has no place on the clean compile: put to the same
  // control on the favourites compile.
  const f = containerOf('h650_favourites_config');
  const fCensus = listCallSites(f);
  const fGone = unreached(f);
  const fFloor = front(f);
  const senders = fCensus.filter((one) => one.holder === 'number sender');
  assert.equal(senders.length, 30);
  assert.equal(senders.filter((one) => one.list > Math.min(...fGone)).length, 30);
  assert.equal(dropLists(f, fGone, fFloor, fCensus).dropped.length, 281);
  assert.throws(() => dropLists(f, fGone, fFloor, fCensus.filter((one) => one.holder !== 'number sender')), AssemblyError);
});

test('a list something reaches is not dropped, and nothing below the front is',
     skipUnless('h650_test_config_clean'), () => {
  const c = containerOf('h650_test_config_clean');
  const floor = front(c);
  const reached = [...namedLists(c)].filter((k) => k >= floor)[0] as number;
  assert.throws(() => dropLists(c, [reached], floor), AssemblyError);
  assert.throws(() => dropLists(c, [unreached(c)[0] as number], 1_000_000), AssemblyError);
});

// ---------------------------------------------------------------------------------------------------
// The assembly of the test setup
// ---------------------------------------------------------------------------------------------------

/** The 10.2.2 file, composed as the lab's `make-10-2-2.ts` does from the 6.2.13 file the 650 ran. */
function tenTwoTwo(): Container {
  const names = setupOf('h650-test.json').activities.map((one) => one.name);
  let c = containerOf('h650_7_1_base');
  let layout = takeApart(c);
  const records = describeScreenRecords(c, layout);
  const spec = inActivityOrder(records.spec, activityEntriesByName(c, names));
  c = parse(layOutContainer(withScreenRecords(layout, buildScreenRecords(spec, c), records.place)).bytes);
  layout = takeApart(c);
  const firmware = describeFirmwareScreens(c, layout);
  c = parse(layOutContainer(withFirmwareScreens(layout, buildFirmwareScreens(firmware.spec, c), firmware.place)).bytes);
  layout = takeApart(c);
  const texts = describeScreenTexts(c, layout);
  c = parse(layOutContainer(withScreenTexts(layout, buildScreenTexts(texts.spec, c), texts.place)).bytes);
  layout = takeApart(c);
  const read = describeWiring(layout);
  const settings = { ...read.settings, remoteAssistant: false, delayRestore: false, help: false, tourShown: false };
  return parse(layOutContainer(withWiring(layout, buildWiring({ ...read, settings }))).bytes);
}

/** Bytes per coverage owner, an action list counted as reached or not. */
function owners(c: Container): Map<string, number> {
  const named = namedLists(c);
  const listAt = new Map<number, number>();
  (c.pointerArray(10) ?? []).forEach((address, index) => {
    const at = c.blobOffsetOf(address);
    if (at !== undefined && !listAt.has(at)) listAt.set(at, index);
  });
  const out = new Map<string, number>();
  for (const claim of claims(c)) {
    let name = claim.owner;
    if (name === 'slot-10-list') name = named.has(listAt.get(claim.start) ?? -1) ? 'list reached' : 'list reached by nothing';
    out.set(name, (out.get(name) ?? 0) + claim.length);
  }
  return out;
}

test('the test setup assembled on Logitech\'s clean compile drops section 360\'s 70 lists and differs from the donor only in the menu\'s order',
     skipUnless('h650_test_config_clean'), () => {
  const donor = containerOf('h650_test_config_clean');
  const out = assembleSetup(setupOf('h650-test.json'), { donor: donor.blob });
  assert.deepEqual(out.steps.map((one) => [one.step, one.bytes]), [
    ['donor', 1000819], ['screen records', 1000819], ['firmware screens', 1000819], ['texts', 1000819],
    ['pictures', 1000819],
    ['wiring', 1000808], ['state tables', 1000808], ['mode 0', 1000808], ['lists dropped', 999922], ['placed', 999922],
  ]);
  assert.deepEqual(out.keptOn, []);
  // Section 360's count: the restore of saved delays 57, scan 6's Help list 8, the Assistant's gate 4 and
  // the help hold list 1. 676 bytes of lists and 70 table entries of three.
  assert.equal(out.dropped.length, 70);
  assert.equal(unreached(out.container).length, unreached(donor).length);
  assert.deepEqual(compareViews(setupView(out.container), setupView(donor), { menuOrder: false }), []);
  assert.deepEqual(compareViews(setupView(out.container), setupView(donor)).map((one) => one.key), [
    'activity menu | page 1 | cell 0', 'activity menu | page 1 | cell 2', 'activity menu | page 2 | cell 2',
    'activity menu | page 3 | cell 0',
  ]);
  const texts = compareDrawnTexts(out.container, donor);
  assert.equal(texts.length, 8);
  assert.ok(texts.every((one) => one.text.startsWith('activity menu|')), 'a text off the activity menu differs');
});

test('the assembled test setup and the 10.2.2 composition show and draw the same, and the 1723 bytes are Logitech\'s Plasma kijken with its Help, the 70 lists the old way left behind, and the two donors\' own unreached lists',
     skipUnless('h650_test_config_clean', 'h650_7_1_base'), () => {
  const ours = assembled(setupOf('h650-test.json'), 'h650_test_config_clean').container;
  const theirs = tenTwoTwo();
  assert.equal(theirs.blob.length, 998199);
  assert.deepEqual(compareViews(setupView(ours), setupView(theirs)), []);
  assert.deepEqual(compareDrawnTexts(ours, theirs), []);
  assert.equal(ours.blob.length - theirs.blob.length, 1723);
  // By owner: the fifteen screens Logitech compiles for Plasma kijken and our composition does not, its two
  // Help bindings, its lists, and the 70 lists the 10.2.2 file still carries.
  const [a, b] = [owners(ours), owners(theirs)];
  const delta = (key: string): number => (a.get(key) ?? 0) - (b.get(key) ?? 0);
  const screens = ['slot-6-mode', 'slot-6-entry', 'slot-6-page', 'slot-6-page-list', 'slot-6-page-list-copy',
    'slot-6-table', 'slot-11-program', 'slot-11-table'].reduce((n, key) => n + delta(key), 0);
  assert.equal((modeRecords(ours) ?? []).length - (modeRecords(theirs) ?? []).length, 15);
  assert.equal(screens, 1574);
  assert.equal(delta('slot-9-list'), 8);
  assert.equal(delta('list reached'), 614);
  assert.equal(delta('list reached by nothing'), -554);
  assert.equal(delta('slot-10-table'), 81);
  assert.equal(screens + 8 + 614 - 554 + 81, 1723);
  const all = new Set([...a.keys(), ...b.keys()]);
  const others = [...all].filter((key) => ![
    'slot-6-mode', 'slot-6-entry', 'slot-6-page', 'slot-6-page-list', 'slot-6-page-list-copy', 'slot-6-table',
    'slot-11-program', 'slot-11-table', 'slot-9-list', 'list reached', 'list reached by nothing', 'slot-10-table',
  ].includes(key) && delta(key) !== 0);
  assert.deepEqual(others, []);
  // The 10.2.2 file's lists reached by nothing are its donor's own and the 70; ours are the clean compile's.
  assert.equal(unreached(theirs).length, 376);
  assert.equal(unreached(ours).length, 323);
});

test('a second setup assembles and passes every check: the starting setup on its own compile, and the options setup kept on from the setup file',
     skipUnless('h650_start_config', 'h650_options_config'), () => {
  const start = assembleSetup(setupOf('h650-start.json'), { donor: require_('h650_start_config') });
  assert.equal(start.bytes.length, 996014);
  assert.equal(start.dropped.length, 70);
  assert.deepEqual(compareViews(setupView(start.container), setupView(containerOf('h650_start_config')), { menuOrder: false }), []);
  // The Denon kept on by the setup file's flag, on Logitech's compile without it: what a person sees is
  // Logitech's compile with it, section 340.
  const options = assembleSetup(setupOf('h650-options.json'), { donor: require_('h650_start_config') });
  assert.deepEqual(options.keptOn, ['Denon']);
  assert.deepEqual(compareViews(setupView(options.container), setupView(containerOf('h650_options_config')), { menuOrder: false }), []);
  // And the same setup on that compile keeps nothing on, since it is already in force.
  assert.deepEqual(assembleSetup(setupOf('h650-options.json'), { donor: require_('h650_options_config') }).keptOn, []);
});

test('a setup the donor cannot serve is refused: an input named with no catalogue to number it, an activity the donor holds and the setup does not, another model, a device kept on against the setup, favourite channels, which no composer writes',
     skipUnless('h650_start_config', 'h650_test_config_clean', 'h700_config', 'h650_options_config'), () => {
  assert.throws(() => assembleSetup(setupOf('h650-test.json'), { donor: require_('h650_start_config') }),
    /composing Plasma kijken: Plasma kijken puts Plasma on HDMI 1, and naming a donor device's input needs the catalogue's archive/);
  assert.throws(() => assembleSetup(setupOf('h650-start.json'), { donor: require_('h650_test_config_clean') }),
    /holds an activity called Plasma kijken that the setup does not/);
  assert.throws(() => assembleSetup(setupOf('h650-start.json'), { donor: require_('h700_config') }), AssemblyError);
  assert.throws(() => assembleSetup(setupOf('h650-start.json'), { donor: require_('h650_options_config') }),
    /keeps Denon on/);
  assert.throws(() => assembleSetup({ ...setupOf('h650-start.json'), favourites: [{ device: 'KPN', channels: ['1'] }] },
    { donor: require_('h650_start_config') }), /favourite channels are not built for a Harmony 650 yet, and the document states some/);
});

// ---------------------------------------------------------------------------------------------------
// Which bytes a generator reproduces
// ---------------------------------------------------------------------------------------------------

test('a generator lays 148256 bytes of the test setup assembled on the clean compile and rewrites 67836 of address fields in the donor\'s pieces, and the rest is the donor\'s by what it is',
     skipUnless('h650_test_config_clean'), () => {
  const out = assembled(setupOf('h650-test.json'), 'h650_test_config_clean');
  const a = attributeBytes(out.container);
  assert.equal(a.total, 999922);
  assert.deepEqual(a.generated, {
    frame: 136, addresses: 67836, description: 37738, 'mode 0': 649, wiring: 1140, 'state tables': 51631,
    'screen records': 858, 'firmware screens': 4712, 'corner programs': 114, texts: 10212, pictures: 41066, letters: 0,
  });
  const carried = (...keys: string[]): number => keys.reduce((n, key) => n + (a.carried.get(key) ?? 0), 0);
  assert.equal(carried('slot-7-glyph', 'slot-7-set'), 92170);
  // The eleven designed pictures, todo 9.1.2; the six a rule draws are the generators' since section 363.
  assert.equal(carried('picture-bank'), 360664);
  assert.equal(carried('slot-5-block', 'slot-5-header', 'slot-5-group'), 220607);
  // Less the clock's hour list since section 375.
  assert.equal(carried('slot-10-list reached'), 74506);
  assert.equal(carried('slot-10-list reached by nothing'), 2393);
  assert.equal(carried('slot-11-program', 'slot-6-mode', 'slot-6-entry', 'slot-6-page-list', 'slot-6-page-list-copy',
    'slot-9-list'), 33490);
  const generated = Object.values(a.generated).reduce((n, v) => n + v, 0);
  assert.equal(generated + [...a.carried.values()].reduce((n, v) => n + v, 0), a.total);
  assert.equal(a.carried.get('unclaimed'), undefined);
});

test('the track settings are the ones the 10.2.2 file was built with, with the screen lit 20 seconds',
     skipUnless('h650_7_1_base'), () => {
  // `tenTwoTwo` takes the 6.2.13 file's settings and turns the Assistant, the restore, Help and the tour off.
  const read = describeWiring(takeApart(containerOf('h650_7_1_base'))).settings;
  assert.deepEqual(FOUR_SLOT_CHOICES.settings, { ...read, remoteAssistant: false, delayRestore: false, help: false, tourShown: false });
  assert.deepEqual(FOUR_SLOT_CHOICES.settings, {
    glowTime: 20, tiltSensor: true, remoteAssistant: false, bootStep: false, tourShown: false,
    delayRestore: false, help: false,
  });
});

// ---------------------------------------------------------------------------------------------------
// The composing route: the setup's devices and activities the donor lacks, from the composers, section 364
// ---------------------------------------------------------------------------------------------------

/**
 * Plasma kijken's working screen, as the setup file states it: the three device commands and the Radio sequence
 * Logitech's compile of the setup draws there, the sequence one of the activity's own, by its name.
 */
const PLASMA_KIJKEN_SCREEN: readonly RecipeScreenItem[] = [
  { device: 'KPN', command: 'Teletext' }, { device: 'KPN', command: 'DVR' }, { device: 'Plasma', command: 'Aspect' },
  { sequence: 'Radio' },
];

/** The Radio sequence as the setup's `about` states it, KPN 1, a two second pause, KPN 2, by the commands. */
const PLASMA_KIJKEN_SEQUENCES = [
  { name: 'Radio', steps: [{ device: 'KPN', command: '1' }, { pause: 20 }, { device: 'KPN', command: '2' }] },
];

/**
 * **The test setup without its Radio sequence**: Plasma kijken's screen entry running it and the sequence itself left
 * out, everything else as the setup file states it.
 *
 * **Why.** A sequence step names a device's command, and a build onto Logitech's starting compile finds a command
 * only on a device it composes itself. The KPN is one the starting compile holds and the assembly keeps, so the Radio
 * sequence's steps reach nothing there and the assembly refuses the setup whole, as it refuses a key given a command
 * of a kept device; the first test below holds that refusal. The tests on the starting compile compose the setup
 * without it, and the one difference that leaves against Logitech's compile, the Radio label on Plasma kijken's
 * working screen, is expected by name, `RADIO_ONLY_IN_LOGITECHS`.
 */
const withoutRadio = (recipe: Recipe): Recipe => ({
  ...recipe,
  activities: recipe.activities.map((one) => {
    if (one.name !== 'Plasma kijken') return one;
    const { sequences: _, ...rest } = one;
    return one.screen === undefined ? rest : { ...rest, screen: one.screen.filter((item) => !('sequence' in item)) };
  }),
});
/** What a person sees on Logitech's compile and not on one assembled `withoutRadio`: the Radio label on its key. */
const RADIO_ONLY_IN_LOGITECHS = [['activity Plasma kijken | page 1 | scan 34', 'only in b', 'Radio']];
/** A comparison of two views, by what a person would miss, as `RADIO_ONLY_IN_LOGITECHS` states it. */
const missed = (a: Container, b: Container, options?: { menuOrder: boolean }): string[][] =>
  compareViews(setupView(a), setupView(b), options).map((one) => [one.key, one.kind, one.b?.label ?? '']);

test('on Logitech\'s starting compile the test setup is refused while its Radio sequence sends to a kept device, and without it the fifth activity is composed from the setup file and its screen, shows what the 6.2.13 file shows but the Radio label, and lays 147789 bytes as content',
     needing(skipWithoutIrArchiveSample(), skipUnless('h650_start_config', 'h650_7_1_base', 'h650_test_config_clean')), () => {
  // The setup file states the screen and the sequence on it.
  const plasma = setupOf('h650-test.json').activities.find((one) => one.name === 'Plasma kijken');
  assert.deepEqual(plasma?.screen, PLASMA_KIJKEN_SCREEN);
  assert.deepEqual(plasma?.sequences, PLASMA_KIJKEN_SEQUENCES);
  // The Radio sequence sends to the KPN, which the starting compile holds and the assembly keeps: refused whole.
  assert.throws(() => assembleSetup(setupOf('h650-test.json'), { donor: require_('h650_start_config'), ...composing() }), (error: unknown) =>
    error instanceof AssemblyError && /the sequence Radio's step 1, sends a command of KPN, which is not composed here/.test(error.message));
  const out = assembleSetup(withoutRadio(setupOf('h650-test.json')), { donor: require_('h650_start_config'), ...composing() });
  assert.deepEqual(out.composed, { devices: [], activities: ['Plasma kijken'] });
  assert.deepEqual(out.keptOn, ['KPN']);
  assert.equal(out.bytes.length, 997280);
  assert.equal(out.dropped.length, 70);
  // The 6.2.13 file, the lab's chain of composers on the same compile, through the same passes, with the Radio
  // sequence, which a chain's donor holds. What a person sees is the same but the Radio label, and the same texts are
  // drawn but that one, 33 bytes the composed working screen does not hold.
  const chain = assembleSetup(setupOf('h650-test.json'), { donor: require_('h650_7_1_base') });
  assert.deepEqual(chain.composed, { devices: [], activities: [] });
  assert.equal(chain.bytes.length - out.bytes.length, 33);
  assert.deepEqual(missed(out.container, chain.container), RADIO_ONLY_IN_LOGITECHS);
  assert.deepEqual(compareDrawnTexts(out.container, chain.container), [{ text: 'corner page|Radio|85,90', a: 0, b: 1 }]);
  // Against Logitech's compile of the setup, the menu's order and the Radio label; against the 10.2.2 file, the label.
  const clean = containerOf('h650_test_config_clean');
  assert.deepEqual(missed(out.container, clean, { menuOrder: false }), RADIO_ONLY_IN_LOGITECHS);
  assert.equal(compareDrawnTexts(out.container, clean).length, 9);
  const ten = tenTwoTwo();
  assert.deepEqual(missed(out.container, ten), RADIO_ONLY_IN_LOGITECHS);
  assert.deepEqual(compareDrawnTexts(out.container, ten), [{ text: 'corner page|Radio|85,90', a: 0, b: 1 }]);
  assert.equal(ten.blob.length - out.bytes.length, 919);
  // Which bytes are ours, and what composing Plasma kijken added: the same assembly without it.
  const a = attributeBytes(out.container);
  assert.deepEqual(a.generated, {
    frame: 136, addresses: 67215, description: 37561, 'mode 0': 649, wiring: 1140, 'state tables': 51631,
    'screen records': 858, 'firmware screens': 4712, 'corner programs': 114, texts: 9922, pictures: 41066, letters: 0,
  });
  assert.equal([...a.carried.values()].reduce((n, v) => n + v, 0), 782276);
  const setup = setupOf('h650-test.json');
  const without = assembleSetup({ ...setup, activities: setup.activities.filter((one) => one.name !== 'Plasma kijken') },
    { donor: require_('h650_start_config'), ...composing() });
  assert.equal(out.bytes.length - without.bytes.length, 1275);
});

test('with no screen stated, the composed activity\'s screen is empty: the menu\'s order aside, its four items are what a person misses',
     needing(skipWithoutIrArchiveSample(), skipUnless('h650_start_config', 'h650_test_config_clean')), () => {
  const out = assembleSetup(withoutScreens(setupOf('h650-test.json')), { donor: require_('h650_start_config'), ...composing() });
  const missing = compareViews(setupView(out.container), setupView(containerOf('h650_test_config_clean')), { menuOrder: false });
  assert.deepEqual(missing.map((one) => [one.key, one.kind, one.b?.label]).sort(), [
    ['activity Plasma kijken | page 1 | scan 2', 'only in b', 'DVR'],
    ['activity Plasma kijken | page 1 | scan 34', 'only in b', 'Radio'],
    ['activity Plasma kijken | page 1 | scan 8', 'only in b', 'Teletext'],
    ['activity Plasma kijken | page 1 | scan 9', 'only in b', 'Aspect'],
  ]);
  // The drawn texts: the menu's 8 as with the screen given, and the four the empty screen does not draw.
  const texts = compareDrawnTexts(out.container, containerOf('h650_test_config_clean'));
  assert.equal(texts.length, 12);
  assert.equal(texts.filter((one) => one.text.startsWith('activity menu|')).length, 8);
});

test('in our letters the test setup assembles on Logitech\'s starting compile with every label in its page\'s font, and Teletext, too wide for it in ours, a size down',
     needing(skipWithoutIrArchiveSample(), skipUnless('h650_start_config', 'h650_test_config_clean')), () => {
  // Without the Radio sequence, whose steps a build onto the starting compile cannot reach, `withoutRadio`.
  const out = assembled({ ...withoutRadio(setupOf('h650-test.json')), choices: { letters: 'oxanium' } }, 'h650_start_config', composing());
  assert.deepEqual(out.composed, { devices: [], activities: ['Plasma kijken'] });
  assert.ok(out.container.allChecksPass);
  assert.deepEqual(missed(out.container, containerOf('h650_test_config_clean'), { menuOrder: false }), RADIO_ONLY_IN_LOGITECHS);
  // Every set still our letters and spelling every printable character, so no composer had to borrow one.
  assert.ok(out.faces !== undefined);
  checkOxaniumFonts(out.container, out.faces);
  // The composed working screen: the title, the three labels and the bottom word, two labels in the
  // page's label font and Teletext, 60 pixels in it, in a set one size down of the same colours.
  const program = Math.max(...screenStrings(out.container).filter((one) => one.text === 'Teletext').map((one) => one.program));
  const drawn = screenStrings(out.container).filter((one) => one.program === program);
  assert.deepEqual(drawn.map((one) => one.text), ['Plasma kijken', 'Teletext', 'DVR', 'Aspect', 'Devices']);
  const sets = fontSets(out.container)!;
  const labels = drawn.slice(1, -1);
  assert.deepEqual(labels.map((one) => one.text), ['Teletext', 'DVR', 'Aspect']);
  const labelFont = labels[1]!.font;
  assert.ok(labels.slice(1).every((one) => one.font === labelFont));
  assert.equal(sets[labelFont]!.height, 15);
  assert.equal(sets[labels[0]!.font]!.height, 14);
  assert.equal(out.faces[labels[0]!.font]!.face, 'F14W');
  // The tally knows our letters with no memory of the build: every glyph byte is ours, none carried, and
  // Logitech's letters count none, in the tests above.
  const a = attributeBytes(out.container);
  // 93675 until section 375 counted the eighteen sets' three byte headers.
  assert.equal(a.generated.letters, 93729);
  assert.equal(a.carried.get('slot-7-glyph'), undefined);
});

test('the four slot family\'s choices reach the assembly: state colours and blended letters as its last two steps, a label too wide refused when that is chosen, and blending refused without our letters',
     needing(skipWithoutIrArchiveSample(), skipUnless('h650_start_config', 'h650_test_config_clean')), () => {
  const given = { donor: require_('h650_start_config'), ...composing() };
  // Without the Radio sequence, whose steps a build onto the starting compile cannot reach, `withoutRadio`.
  const setup = withoutRadio(setupOf('h650-test.json'));
  // Blending needs grey levels, which only our letters have: refused before anything is built.
  assert.throws(() => assembleSetup({ ...setup, choices: { blendLetters: true } }, given), /only our letters can be blended/);
  // A label too wide for its corner refused rather than drawn a size down: Teletext, 60 pixels in ours.
  assert.throws(() => assembleSetup({ ...setup, choices: { letters: 'oxanium', labelTooWide: 'refuse' } }, given),
    /'Teletext' is 60 pixels wide and a corner holds 59/);
  // The look the Harmony 650 was written with, 9.1.2.1 and 8.2.6, from the assembly alone.
  const out = assembled({ ...setup, choices: { letters: 'oxanium', backgrounds: 'state colours', blendLetters: true } }, 'h650_start_config', composing());
  assert.deepEqual(out.steps.slice(-2).map((one) => one.step), ['state colours', 'blended letters']);
  assert.ok(out.container.allChecksPass);
  assert.deepEqual(missed(out.container, containerOf('h650_test_config_clean'), { menuOrder: false }), RADIO_ONLY_IN_LOGITECHS);
  checkStateBackgrounds(out.container, takeApart(out.container), FOUR_SLOT_CHOICES.stateColours);
  assert.ok(out.faces !== undefined && out.blended !== undefined && out.blended.length > 0);
  checkBlendedLetters(out.container, out.faces, out.blended);
});

test('the letters\' colours are a choice, and letters in other inks are read back as ours, by every reader that reads letters',
     slow(needing(skipWithoutIrArchiveSample(), skipUnless('h650_start_config', 'h650_test_config_clean'))), () => {
  const given = { donor: require_('h650_start_config'), ...composing() };
  // Without the Radio sequence, whose steps a build onto the starting compile cannot reach, `withoutRadio`.
  const setup = withoutRadio(setupOf('h650-test.json'));
  // Yellow letters on a red shadow and blue ones on the bars: three inks no compile of Logitech's letters in.
  // Blended over the state colours as the Harmony 650 was written, and plain where the tally reads it, since
  // the tally knows a device page by its designed backgrounds.
  const inks = { shadowed: 0xffe0, plain: 0x001f, shadow: 0xf800 };
  const ours = assembled({ ...setup, choices: { letters: 'oxanium' } }, 'h650_start_config', composing());
  const out = assembleSetup({ ...setup, choices: { letters: 'oxanium', letterInks: inks } }, given);
  const blended = assembleSetup({ ...setup, choices: {
    letters: 'oxanium', letterInks: inks, backgrounds: 'state colours', blendLetters: true,
  } }, given);
  for (const one of [out, blended]) {
    assert.ok(one.container.allChecksPass);
    assert.deepEqual(missed(one.container, containerOf('h650_test_config_clean'), { menuOrder: false }), RADIO_ONLY_IN_LOGITECHS);
  }
  // Every set lettered in the inks chosen, and both checks read them back from the pixels.
  assert.ok(out.faces !== undefined && blended.faces !== undefined && blended.blended !== undefined);
  assert.ok(out.faces.every((one) => one.inks?.shadowed === 0xffe0 && one.inks.plain === 0x001f && one.inks.shadow === 0xf800));
  checkOxaniumFonts(out.container, out.faces);
  checkBlendedLetters(blended.container, blended.faces, blended.blended);
  // The text reader knows them as our alphabet with no memory of the build, every drawn code resolved, and
  // reads every text as it reads the same build in the default inks, blended or not.
  const texts = (c: typeof out.container): string[] => screenStrings(c).map((one) => one.text).sort();
  for (const one of [out, blended]) {
    const map = characterMap(one.container);
    assert.equal(map?.alphabet, characterMap(ours.container)?.alphabet);
    assert.equal(map?.drawn.resolved, map?.drawn.total);
    assert.deepEqual(texts(one.container), texts(ours.container));
  }
  // The tally counts the same glyph bytes as ours in either inks.
  assert.equal(attributeBytes(out.container).generated.letters, attributeBytes(ours.container).generated.letters);
  // Two inks alike would leave a letter's shadow or colouring unreadable, so that is refused.
  assert.throws(() => assembleSetup({ ...setup, choices: { letters: 'oxanium', letterInks: { shadow: 0xffff } } }, given),
    /three colours/);
});

test('the weight each face is drawn in is a choice, and a configuration in other weights is read and measured in them with no memory of the build',
     slow(needing(skipWithoutIrArchiveSample(), skipUnless('h650_start_config', 'h650_test_config_clean'))), () => {
  const given = { donor: require_('h650_start_config'), ...composing() };
  // Without the Radio sequence, whose steps a build onto the starting compile cannot reach, `withoutRadio`.
  const setup = withoutRadio(setupOf('h650-test.json'));
  // Bolder labels, lighter regular screens: every face moved from the weight decided in 8.2.
  const faceWeights = {
    F15: 'Bold', F14W: 'Bold', F14: 'Bold', F13: 'Bold', F11: 'Medium', F10: 'Medium', R15: 'Light', R14: 'Light', R13: 'Light',
  } as const;
  const ours = assembled({ ...setup, choices: { letters: 'oxanium' } }, 'h650_start_config', composing());
  const out = assembleSetup({ ...setup, choices: { letters: 'oxanium', faceWeights } }, given);
  assert.ok(out.container.allChecksPass);
  assert.deepEqual(missed(out.container, containerOf('h650_test_config_clean'), { menuOrder: false }), RADIO_ONLY_IN_LOGITECHS);
  assert.ok(out.faces !== undefined);
  // The Harmony One's faces are in the table too and no 650 set is one of them, so the lookup is by name.
  assert.ok(out.faces.every((one) => one.weight === (faceWeights as Readonly<Record<string, string>>)[one.face]));
  checkOxaniumFonts(out.container, out.faces);
  // Read back with no memory of the build: every drawn code resolved, every text as in the default weights,
  // and the size table the one of these weights, read off the letters.
  const map = characterMap(out.container)!;
  assert.equal(map.drawn.resolved, map.drawn.total);
  const texts = (c: typeof out.container): string[] => screenStrings(c).map((one) => one.text).sort();
  assert.deepEqual(texts(out.container), texts(ours.container));
  assert.equal(ladderOf(out.container, map), oxaniumLabelSizes(faceWeights));
  assert.notEqual(oxaniumLabelSizes(faceWeights), oxaniumLabelSizes());
  assert.equal(attributeBytes(out.container).generated.letters > 0, true);
  assert.equal(attributeBytes(out.container).carried.get('slot-7-glyph'), undefined);
  // Blended, too.
  const blended = assembleSetup({ ...setup, choices: { letters: 'oxanium', faceWeights, backgrounds: 'state colours', blendLetters: true } }, given);
  assert.ok(blended.faces !== undefined && blended.blended !== undefined);
  checkBlendedLetters(blended.container, blended.faces, blended.blended);
  assert.deepEqual(texts(blended.container), texts(ours.container));
  // Refused: a weight Oxanium has no cut in, and a label face lighter than the regular face of its height,
  // which share one geometry and are told apart by Logitech's convention alone.
  assert.throws(() => assembleSetup({ ...setup, choices: { letters: 'oxanium', faceWeights: { F14: 'Heavy' as never } } }, given),
    /F14 cannot be drawn in Heavy/);
  assert.throws(() => assembleSetup({ ...setup, choices: { letters: 'oxanium', faceWeights: { F15: 'Light' } } }, given),
    /F15 in Light is lighter than R15 in Regular/);
});

test('our pictures replace the six that are no state\'s background, after the checks and the colours, the setup and every text unchanged',
     needing(skipWithoutIrArchiveSample(), skipUnless('h650_start_config', 'h650_test_config_clean')), () => {
  const given = { donor: require_('h650_start_config'), ...composing() };
  // Without the Radio sequence, whose steps a build onto the starting compile cannot reach, `withoutRadio`.
  const setup = withoutRadio(setupOf('h650-test.json'));
  const look = { letters: 'oxanium', backgrounds: 'state colours', blendLetters: true } as const;
  const theirs = assembled({ ...setup, choices: look }, 'h650_start_config', composing());
  const out = assembleSetup({ ...setup, choices: { ...look, pictures: 'ours' } }, given);
  assert.ok(out.container.allChecksPass);
  assert.deepEqual(missed(out.container, containerOf('h650_test_config_clean'), { menuOrder: false }), RADIO_ONLY_IN_LOGITECHS);
  // Between the colours and the blending, all six found and replaced; `checkOurPictures` read them back.
  assert.deepEqual(out.steps.slice(-3).map((one) => one.step), ['state colours', 'our pictures', 'blended letters']);
  assert.deepEqual(out.steps.at(-2)!.detail!.split(', ').sort(), [
    'Low Battery', 'USB Connected', 'battery blank screen', 'corner mark', 'start up picture', 'upgrade and learn blank screens']);
  const texts = (c: Container): string[] => screenStrings(c).map((one) => one.text).sort();
  assert.deepEqual(texts(out.container), texts(theirs.container));
  checkBlendedLetters(out.container, out.faces!, out.blended!);
  // The five raw pictures are the size of Logitech's; our corner mark encodes in 109 bytes where theirs is 161.
  assert.equal(theirs.bytes.length - out.bytes.length, 161 - 109);
  // Refused: an icon the font lacks, and a picture that is not one of the six.
  assert.throws(() => assembleSetup({ ...setup, choices: { pictures: 'ours', icons: { 'USB Connected': 'no-such-icon' } } }, given),
    /USB Connected cannot draw no-such-icon/);
  assert.throws(() => assembleSetup({ ...setup, choices: { pictures: 'ours', icons: { 'Help': 'usb' } as never } }, given),
    /icons has no Help/);
});

test('the smallest Harmony 650 compile the lab registers, two devices and no activity, takes no composer: the device composer meets its two row device list, whose page draws no title, its fonts lack letters, and an activity finds no start up screen to take its font from',
     needing(skipWithoutIrArchiveSample(), skipUnless('harvest_650_two_devices')), () => {
  const smallest = require_('harvest_650_two_devices');
  // Its two devices are the setup's LG television and Denon receiver under the names Logitech gives them.
  assert.deepEqual(devices(parse(smallest)).map((one) => one.name), ['LG_OLED65G26LA', 'Denon_AVR-X4800H']);
  // The file does map the key under Devices through the activity counter, in three modes. What refused here
  // until section 375 was the reader, which picked the activity menu as the mode whose rows select the most
  // activities; it finds it by its record now. With no activity the key's record is held to its idle case
  // since section 377, and the device composer goes on to the two row device list, menu 98, which on this
  // compile draws no title: [bg, top bar, then three label texts], a page no composer has met.
  const c = parse(smallest);
  const counter = stateVariables(c).find((one) => one.label.startsWith(ACTIVITY_STATE_NAME));
  const mapped = (modeRecords(c) ?? []).flatMap((record, index) => record.entries.some((one) =>
    one.tag === DEVICES_KEY_TAG && one.opcode === MAP_VALUE_OPCODE && (one.operand & 0xff) === counter?.index) ? [index] : []);
  assert.deepEqual(mapped, [96, 97, 101]);
  assert.throws(() => assembleSetup(setupOf('h650-test.json'), { donor: smallest, ...composing() }),
    /composing Plasma, KPN, Kodi, Switch, Sony HT: menu 98's page 1 draws no title/);
  // Each device alone, by its first refusal. The Sony HT's 'Eject', which no font of this compile spells, is
  // substituted rather than refused, so it meets the same two row list as Plasma and Switch.
  const alone = (name: string): string => {
    const setup = setupOf('h650-test.json');
    const one = { model: setup.model, devices: setup.devices.filter((d) => ['LG TV', 'Denon', name].includes(d.name)), activities: [] };
    try {
      assembleSetup(one, { donor: smallest, ...composing() });
      return 'composed';
    } catch (error) {
      return (error as Error).message.replace(/^composing [^:]+: /, '');
    }
  };
  assert.deepEqual(Object.fromEntries(['Plasma', 'KPN', 'Kodi', 'Switch', 'Sony HT'].map((name) => [name, alone(name)])), {
    Plasma: 'menu 98\'s page 1 draws no title',
    KPN: 'font 6 has no glyph for \'K\', so it cannot be drawn',
    Kodi: 'font 6 has no glyph for \'K\', so it cannot be drawn',
    Switch: 'menu 98\'s page 1 draws no title',
    'Sony HT': 'menu 98\'s page 1 draws no title',
  });
  // In our letters no refusal names a font, 8.2.3: every set spells every printable character, and what is
  // left is the same two row list, whose page is not the one built, and for KPN, whose pages hold one command,
  // the one item background this compile does not hold.
  const ours = (name: string): string => {
    const setup = setupOf('h650-test.json');
    const one = { model: setup.model, devices: setup.devices.filter((d) => ['LG TV', 'Denon', name].includes(d.name)), activities: [] };
    try {
      assembleSetup({ ...one, choices: { letters: 'oxanium' } }, { donor: smallest, ...composing() });
      return 'composed';
    } catch (error) {
      return (error as Error).message;
    }
  };
  for (const name of ['Plasma', 'Kodi', 'Switch', 'Sony HT']) {
    assert.equal(ours(name), `composing ${name}: menu 98's last page is not the page built for it: instruction 5 is not the label built at -1, 35`, name);
  }
  assert.equal(ours('KPN'), 'composing KPN: no page here draws the background a page needs');
  // And an activity on its own two devices: with an input, the television has no input variable to put it
  // on, nor has the receiver, since this compile gave neither one; without, the activity composer refuses.
  const tv = (input?: string): Recipe => ({
    model: setupOf('h650-test.json').model,
    devices: setupOf('h650-test.json').devices.filter((d) => ['LG TV', 'Denon'].includes(d.name)),
    activities: [{ name: 'TV', type: 'Custom', devices: [
      { device: 'LG TV', ...(input === undefined ? {} : { input }), roles: ['Display'] }, { device: 'Denon', roles: ['Volume'] }] }],
  });
  assert.throws(() => assembleSetup(tv('HDMI 1'), { donor: smallest, ...composing() }),
    /composing TV: LG TV has no input variable here to put on HDMI 1/);
  // Without, the records keyed by the activity are told apart by what their idle case does since section
  // 379, and the composer goes on to the start up screen, of which a compile with no activity holds none.
  assert.throws(() => assembleSetup(tv(), { donor: smallest, ...composing() }),
    /composing TV: the start up screens select 0 fonts, so none is the start up font/);
});

test('a device the donor lacks is composed from the catalogue with an activity on it, and every check passes',
     needing(skipWithoutIrArchiveSample(), skipUnless('h650_start_config')), () => {
  const start = setupOf('h650-start.json');
  const setup: Recipe = {
    model: start.model,
    devices: [...start.devices, { name: 'Pana', device: 'Panasonic/TX-P42GT30E' }],
    activities: [...start.activities, { name: 'Kijk twee', type: 'Custom', devices: [
      { device: 'Pana', input: 'HDMI 2', roles: ['Display', 'Volume'] }, { device: 'KPN', roles: ['ChannelChanging'] }] }],
  };
  const out = assembleSetup(setup, { donor: require_('h650_start_config'), ...composing() });
  assert.deepEqual(out.composed, { devices: ['Pana'], activities: ['Kijk twee'] });
  assert.equal(out.bytes.length, 1068094);
  assert.ok(devices(out.container).some((one) => one.name === 'Pana'));
  // A device past the model's count is refused rather than composed: the Harmony 650 holds eight, which
  // its definition states and the recipe does not.
  const ninth = { ...setup, devices: [...setup.devices, { name: 'Pana 2', device: 'Panasonic/TX-P42GT30E' }] };
  assert.throws(() => assembleSetup(ninth, { donor: require_('h650_start_config'), ...composing() }), /this model holds 8/);
  // A name the corner cannot hold is cut short on the device's row rather than refused, decision 54: Plasma 2, 61
  // pixels, is drawn as the longest start of it a corner of 59 holds with `..` after it, and the name tree keeps it
  // whole. In our letters, which draw every character; Logitech's label font on this compile holds only the glyphs its
  // own texts drew and no full stop, so there the cut cannot be drawn and the composer says why.
  const wide = { ...setup, devices: [...start.devices, { name: 'Plasma 2', device: 'Panasonic/TX-P42GT30E' }],
    activities: start.activities };
  assert.throws(() => assembleSetup(wide, { donor: require_('h650_start_config'), ...composing() }),
    /composing Plasma 2: font \d+ has no glyph for '\.', so it cannot be drawn/);
  const cut = assembleSetup({ ...wide, choices: { letters: 'oxanium' } }, { donor: require_('h650_start_config'), ...composing() });
  assert.ok(devices(cut.container).some((one) => one.name?.replaceAll('_', ' ') === 'Plasma 2'));
  const texts = screenStrings(cut.container).map((one) => one.text);
  assert.deepEqual(texts.filter((text) => text.startsWith('Plasma') && text.endsWith('..')).slice(0, 1), ['Plasma..']);
  assert.ok(texts.includes('Plasma 2'), 'its device page\'s title, which holds it, draws it whole');
});
