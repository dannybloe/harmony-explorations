/**
 * `capabilitiesOf`, the one answer an application gets per bench model: its properties and the status of every
 * requirement, decision 33.
 *
 * The properties are asserted whole and exactly for all fourteen models, so a value that changes, appears or disappears is
 * a line in this file's diff and gets asked whether it belongs. Each comes from the model table, the model's family, or
 * a reference page the answer names; the last test holds that every page named exists, and that the family and the
 * skins agree with the registry, the other place that turns a model into a family.
 *
 * **Whether a model's documents build**, `builds`, is held to the build itself: for every bench model it is exactly
 * whether `buildFromRecipe` of a freshly created document of that model gets past the build's not built refusal, and
 * the models it is true for are a literal below, so a family that gains or loses its build is a line in this diff.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BENCH_MODELS, REQUIREMENTS, requirementState, type BenchModel } from '@freeharmony-sdk/base/requirements';
import { buildFromRecipe, NotBuiltError, recipe, type BuildSources, type Recipe } from '../../src/node.ts';
import { ArchiveError } from '../../src/catalogue/archive.ts';
import { capabilitiesOf, type ModelProperties } from '../../src/families/capabilities.ts';
import { buildsFromRecipe, chooseByModel, NoFamilyError } from '../../src/families/registry.ts';
import { FOUR_SLOT as FOUR_SLOT_FAMILY } from '../../src/families/harmony-600-650-700/index.ts';
import { SIDE_KEYS } from '../../src/families/harmony-880-885/index.ts';
import { HARMONY_TOUCH_FAMILY } from '../../src/families/harmony-touch/family.ts';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));

const FOUR_SLOT = { name: 'the Harmony 600, 650 and 700', kind: 'compiled' } as const;
const NO_SCREEN = { name: 'the Harmony 300 and 350', kind: 'compiled' } as const;
const ACTIVITY_KEYS = ['Watch TV', 'Watch a Movie', 'Listen to Music'];
const NO_SCREEN_PAGES = [
  'reference/how-a-harmony-works.md#a-remote-with-no-screen-holds-exactly-one-activity',
  'reference/architectures/harmony-300-350/firmware.md#safe-mode-and-recovery',
];

/**
 * The values of how one command is sent a family's build takes, each with its range: the most the record of one code
 * stores on the families whose records the shared composer builds, all five on the Harmony One and the Harmony 600,
 * 650, 665 and 700, three on the Harmony 300 and 350; the hold alone, with no ceiling stated, on the Harmony Touch;
 * and none on the Harmony 880 and 885, whose build takes no tuning yet.
 */
const TIME = { least: 0, most: 134180 };
const COUNT = { least: 1, most: 2047 };
const EVERY_VALUE = { copies: COUNT, holdMs: TIME, heldDelayMs: TIME, heldPaceMs: TIME, leadInMs: TIME };
const NO_SCREEN_VALUES = { copies: COUNT, heldDelayMs: TIME, heldPaceMs: TIME };
const TOUCH_VALUES = { holdMs: { least: 0 } };

/**
 * The device keys of a model that has none, R39 impossible: an empty list, so "none" is an answer in the same field
 * the Harmony 300 and 350 answer in. The 785, the Elite and the Hub, whose R39 is not known, leave the field out.
 */
const NONE: NonNullable<ModelProperties['deviceKeys']> = [];

/**
 * The repair mode of the Harmony 600, 650, 665 and 700, safe mode, as the firmware page states it: Play or OK held while
 * the batteries go in, left by a restart, the configuration read and written in it, the staged firmware installed and
 * kept.
 */
const SAFE_MODE: NonNullable<ModelProperties['repairMode']> = {
  enteredByHolding: [
    { name: 'Play', key: 'Play' },
    { name: 'OK', key: 'Select' },
  ],
  leftByRestart: true,
  configurationReadable: true,
  configurationWritable: true,
  installsStagedFirmware: true,
  keepsStagedCopy: true,
};

const SAFE_MODE_PAGE = 'reference/architectures/harmony-600-650-700/firmware.md#safe-mode';

/** The Harmony One's: Off as well, measured, and a stored copy that can be read. */
const ONE_SAFE_MODE: NonNullable<ModelProperties['repairMode']> = {
  ...SAFE_MODE,
  enteredByHolding: [
    { name: 'Off', key: 'Off' },
    ...SAFE_MODE.enteredByHolding,
  ],
};

const ONE_SAFE_MODE_PAGE = 'reference/architectures/harmony-one/firmware.md#safe-mode-the-bootloader-and-recovery';

/** The Harmony 300's and 350's: Power as well, and a staged copy that cannot be read off the remote. */
const NO_SCREEN_SAFE_MODE: NonNullable<ModelProperties['repairMode']> = {
  ...SAFE_MODE,
  enteredByHolding: [
    { name: 'Play', key: 'Play' },
    { name: 'Power', key: 'Power' },
    { name: 'OK', key: 'Select' },
  ],
  keepsStagedCopy: false,
};

/**
 * The Harmony 300's and 350's four device keys, top left, top right, bottom left and bottom right, each with a short
 * and a long press, by the drawing's words for the printing: the European 300's, skin 79, and the 350's, skin 104.
 * The words are the ones `packages/silhouettes` draws at the four keys, held there by its own test.
 */
function deviceKeysNamed(words: readonly string[]): NonNullable<ModelProperties['deviceKeys']> {

  const places = ['top left', 'top right', 'bottom left', 'bottom right'];

  return places.map((name, place) => ({
    place,
    name,
    key: words[place]!,
    presses: ['short', 'long'],
  }));

}

/** Every bench model's properties, exactly. */
const PROPERTIES: Readonly<Record<string, ModelProperties>> = {
  'harmony-one': {
    architecture: 12, maxDevices: 15, family: { name: 'the Harmony One', kind: 'compiled' }, favourites: 24, panel: 'colour',
    screen: { width: 176, height: 220 }, touch: true, longPress: false, deviceKeys: NONE, languages: ['en'], commandTuning: EVERY_VALUE,
    repairMode: ONE_SAFE_MODE, references: [ONE_SAFE_MODE_PAGE],
  },
  'harmony-600': {
    architecture: 14, maxDevices: 5, family: FOUR_SLOT, favourites: 23, panel: 'monochrome', screen: { width: 128, height: 128 },
    touch: false, longPress: false, deviceKeys: NONE, activityKeys: ACTIVITY_KEYS, languages: ['en'], commandTuning: EVERY_VALUE,
    repairMode: SAFE_MODE, references: [SAFE_MODE_PAGE],
  },
  'harmony-650': {
    architecture: 14, maxDevices: 8, family: FOUR_SLOT, favourites: 23, panel: 'colour', screen: { width: 128, height: 128 },
    touch: false, longPress: false, deviceKeys: NONE, activityKeys: ACTIVITY_KEYS, languages: ['en'], commandTuning: EVERY_VALUE,
    repairMode: SAFE_MODE, references: [SAFE_MODE_PAGE],
  },
  // The Harmony 665 takes ten devices, two more than the 650 and 700, by the model table's row for skin 75.
  'harmony-665': {
    architecture: 14, maxDevices: 10, family: FOUR_SLOT, favourites: 23, panel: 'colour', screen: { width: 128, height: 128 },
    touch: false, longPress: false, deviceKeys: NONE, activityKeys: ACTIVITY_KEYS, languages: ['en'], commandTuning: EVERY_VALUE,
    repairMode: SAFE_MODE, references: [SAFE_MODE_PAGE],
  },
  'harmony-700': {
    architecture: 14, maxDevices: 8, family: FOUR_SLOT, favourites: 23, panel: 'colour', screen: { width: 128, height: 128 },
    touch: false, longPress: false, deviceKeys: NONE, activityKeys: ACTIVITY_KEYS, languages: ['en'], commandTuning: EVERY_VALUE,
    repairMode: SAFE_MODE, references: [SAFE_MODE_PAGE],
  },
  // No family serves the Harmony 525, and its record holds no favourite channel buttons.
  'harmony-525': {
    architecture: 9, maxDevices: 12, panel: 'monochrome', screen: { width: 96, height: 64 }, touch: false, longPress: false, deviceKeys: NONE,
    references: [],
  },
  // No family serves the Harmony 515 either, and its record holds no favourite channel buttons.
  'harmony-515': {
    architecture: 9, maxDevices: 5, panel: 'monochrome', screen: { width: 96, height: 64 }, touch: false, longPress: false, deviceKeys: NONE,
    references: [],
  },
  'harmony-885': {
    architecture: 8, maxDevices: 15, family: { name: 'the Harmony 880 and 885', kind: 'compiled' }, favourites: 16, panel: 'colour',
    screen: { width: 128, height: 160 }, touch: false, longPress: false, deviceKeys: NONE, languages: ['en'], commandTuning: {}, references: [],
  },
  // The 885's family by the model table's architecture, and its own limits from the table's row for skin 45.
  'harmony-785': {
    architecture: 8, maxDevices: 12, family: { name: 'the Harmony 880 and 885', kind: 'compiled' }, favourites: 24, panel: 'colour',
    screen: { width: 128, height: 160 }, touch: false, longPress: false, languages: ['en'], commandTuning: {}, references: [],
  },
  // No model record: no architecture, device limit or favourites here, by design.
  'harmony-300': {
    family: NO_SCREEN, panel: 'none', touch: false, longPress: false, activitiesAtMost: 1, activityKeys: ['Watch TV'],
    deviceKeys: deviceKeysNamed(['Tv', 'CableSat', 'Dvd', 'VcrAux']),
    commandTuning: NO_SCREEN_VALUES, repairMode: NO_SCREEN_SAFE_MODE,
    references: [...NO_SCREEN_PAGES, 'reference/remotes/harmony-300/display.md'],
  },
  'harmony-350': {
    family: NO_SCREEN, panel: 'none', touch: false, longPress: true, activitiesAtMost: 1, activityKeys: ['Watch TV'],
    deviceKeys: deviceKeysNamed(['TvMedia', 'CablePc', 'AvrGame', 'DvdMusic']),
    commandTuning: NO_SCREEN_VALUES, repairMode: NO_SCREEN_SAFE_MODE,
    references: [...NO_SCREEN_PAGES, 'reference/remotes/harmony-350/display.md'],
  },
  'harmony-touch': {
    family: { name: 'the Harmony Touch', kind: 'document' }, favourites: 50, screen: { width: 240, height: 320 }, touch: true,
    longPress: true, deviceKeys: NONE, textOnBackground: { colour: 'white', leastContrast: 4.5 },
    // The firmware's languages in Latin letters, English first, Russian not among them: `touch-language.test.ts`.
    languages: ['en', 'da', 'de', 'es', 'fi', 'fr', 'it', 'nb', 'nl', 'pl', 'pt', 'sv'],
    commandTuning: TOUCH_VALUES, references: ['reference/remotes/harmony-touch/display.md'],
  },
  // The set of decision 40: no model record and no family for either, so only what Logitech's product records say of
  // a long press is answered, yes for the Elite's skin and no for the hub's.
  'harmony-elite': { longPress: true, references: [] },
  'harmony-hub': { longPress: false, references: [] },
};

test('every bench model\'s properties are exactly these', () => {
  for (const model of BENCH_MODELS) {
    assert.deepEqual(capabilitiesOf(model.key)?.properties, PROPERTIES[model.key], model.name);
  }
  assert.deepEqual(Object.keys(PROPERTIES), BENCH_MODELS.map((model) => model.key));
});

test('the answer carries every requirement in number order, with the status the data gives the model', () => {
  for (const model of BENCH_MODELS) {
    const answer = capabilitiesOf(model.key)!;
    assert.equal(answer.name, model.name);
    assert.deepEqual(answer.skins, model.skins);
    assert.deepEqual(answer.requirements.map((one) => one.requirement.number), REQUIREMENTS.map((one) => one.number));
    for (const one of answer.requirements) assert.equal(one.state, requirementState(model.key, one.requirement.number));
  }
});

test('a skin a remote reports finds its model, and a key or skin of no bench model finds nothing', () => {
  for (const model of BENCH_MODELS) {
    for (const skin of model.skins) assert.equal(capabilitiesOf(skin)?.key, model.key, `skin ${skin}`);
  }
  assert.equal(capabilitiesOf(18), undefined, 'the 520');
  assert.equal(capabilitiesOf(15), undefined, 'the 880');
  assert.equal(capabilitiesOf('harmony-890' as never), undefined);
});

test('the family named is the one the registry chooses for the model, and every page named exists', () => {
  for (const model of BENCH_MODELS) {
    const properties = capabilitiesOf(model.key)!.properties;
    let chosen: string | undefined;
    try {
      chosen = chooseByModel({ name: model.name, skin: model.skins[0]! }).family.name;
    } catch (error) {
      if (!(error instanceof NoFamilyError)) throw error;
    }
    assert.equal(properties.family?.name, chosen, model.name);
    for (const page of properties.references) assert.ok(existsSync(ROOT + page.split('#')[0]!), page);
  }
});

/**
 * What a build of an empty document is given: a moment, a made up account for the Harmony Touch, whose documents carry
 * one, and a catalogue that holds nothing, since an empty document names no device; a Touch's build asks for a
 * catalogue all the same, and one that answers no device keeps the test off any archive.
 */
const EMPTY_SOURCES: BuildSources = {
  builtAt: '2026-11-16T12:00:00',
  account: {
    context: {
      'AccountId-': '1000001',
      CountryCode: 'NL',
      Email: 'john.doe@example.com',
      HouseholdUserProfileUri: null,
      InstallerId: null,
      Language: 'en-GB',
      SetupSession: { Type: 0, SetupType: null },
    },
    tuning: {
      DeviceProfileUri: 'https://example.invalid/john-doe/favourites',
      ContentProfileKey: 1,
    },
  } as never,
  archive: {
    protocols: () => [],
    device: () => assert.fail('an empty document asks the catalogue for no device'),
    commands: () => assert.fail('an empty document asks the catalogue for no commands'),
    driving: () => assert.fail('an empty document asks the catalogue for no driving rules'),
  },
};

/**
 * Whether the build of a document gets past the build's own not built refusal, the one `builds` answers beforehand:
 * true where it builds, false where it throws that refusal, `NotBuiltError` naming `buildFromRecipe` for the model's
 * family with the build's requirement. Anything else is thrown on, a not built of another kind among it, so the test
 * cannot read some other refusal as the answer.
 */
function getsPastTheGate(document: Recipe, sources: BuildSources = EMPTY_SOURCES): boolean {

  try {
    buildFromRecipe(document, sources);
    return true;
  } catch (error) {

    const gate = error instanceof NotBuiltError
      && error.requirement === 4
      && /^buildFromRecipe for the /.test(error.contract);

    if (gate) return false;

    throw error;
  }

}

/**
 * Whether a freshly created document of a bench model builds, or false where no document of it can be created at all,
 * which is a model no family serves: `recipe.create` says not built for it, naming the model.
 */
function freshDocumentBuilds(model: BenchModel): boolean {

  let document: Recipe;
  try {
    document = recipe.create({ name: model.name, skin: model.skins[0]! });
  } catch (error) {
    const noFamily = error instanceof NotBuiltError && error.contract === `recipe.create for the ${model.name}`;
    if (noFamily) return false;
    throw error;
  }

  // Our record left out: whether a build carries one is a question of its own, R3, refused as not built on a model none
  // of whose firmware builds is read for one, and the gate asked here is the family's build.
  return getsPastTheGate(document, { ...EMPTY_SOURCES, record: false });

}

test('a model builds exactly where a fresh document of it gets past the build\'s not built refusal, and these models build', () => {

  for (const model of BENCH_MODELS) {
    assert.equal(capabilitiesOf(model.key)?.builds, freshDocumentBuilds(model), model.name);
  }

  const building = BENCH_MODELS
    .filter((model) => capabilitiesOf(model.key)!.builds)
    .map((model) => model.key);

  assert.deepEqual(building, [
    'harmony-one',
    'harmony-600',
    'harmony-650',
    'harmony-665',
    'harmony-700',
    'harmony-300',
    'harmony-350',
    'harmony-touch',
  ]);

});

test('the control: the answer follows what a family states, and the gate is told apart from a not built of another kind', () => {

  // The question reads the family and nothing else: a compiled family with its build taken away answers no, the
  // same family with it answers yes, and a document family answers yes, as the build does.
  const { fromRecipe, ...withoutBuild } = FOUR_SLOT_FAMILY;
  assert.equal(typeof fromRecipe, 'function');
  assert.equal(buildsFromRecipe(FOUR_SLOT_FAMILY), true);
  assert.equal(buildsFromRecipe(withoutBuild as typeof FOUR_SLOT_FAMILY), false);
  assert.equal(buildsFromRecipe(SIDE_KEYS), false);
  assert.equal(buildsFromRecipe(HARMONY_TOUCH_FAMILY), true);

  // A document of a model that builds, asking for a held press, which the build does not choose yet, is refused as not
  // built by another requirement after the gate; the classifier throws it on rather than reading it as "does not build".
  // The build judges every name it draws before it reaches the press, for a letter our faces lack; a name too wide for
  // a corner, `Television` at 71 pixels in the label font against a corner's 59, would be cut short, decision 54.
  const keyed = recipe.open({
    model: { name: 'Harmony 650', skin: 72 },
    devices: [{
      name: 'TV',
      device: 'Made/TV',
      keys: [{
        key: 'VolumeUp',
        press: 'held',
        action: { nothing: true },
      }],
    }],
    activities: [],
  });

  // The document holds a device, so the build asks the catalogue for it when it judges the device's power, before it
  // reaches the held press; a catalogue that does not hold the device leaves that judgement to the composer.
  const withoutTheDevice: BuildSources = {
    ...EMPTY_SOURCES,
    archive: {
      ...EMPTY_SOURCES.archive!,
      device: () => { throw new ArchiveError('no such device'); },
    },
  };

  assert.throws(
    () => getsPastTheGate(keyed, withoutTheDevice),
    (error: unknown) => error instanceof NotBuiltError && error.requirement === 38,
  );

});
