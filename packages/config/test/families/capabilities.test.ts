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
 *
 * **What an application can do with a model's firmware**, `firmwareSteps`, five steps for each release model: saving
 * it as a file, installing, repairing, resetting and its state. Four are requirements, and a step that is one carries
 * that requirement's status and, while it is not met, its sentence, read from the requirement data and never copied;
 * a step is offered where its requirement is met and a function does it. The table below writes per model the function
 * each step names and whether it is offered, as the claim, and takes the statuses from the data. The claims beyond the
 * table: every release model answers all five in order and no other model any; the Harmony Touch saves no firmware and
 * repairs nothing, each with its reason; the Harmony 300 and 350 neither install nor repair. **The control** shows both
 * halves of an offer are needed, the Touch's repair met and not offered and the 300's reset named and not offered, and
 * that the check of a status fails on a step carrying another; run once more by a string replacement in the source,
 * an offer taken on the met alone, which failed four of these tests, and reversed the same way. That the functions
 * named are functions on the entries named is `packages/remote/test/package/firmware-steps.test.ts`, since the codec
 * does not depend on the packages they are in.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  BENCH_MODELS,
  REQUIREMENTS,
  requirementState,
  type BenchModel,
  type BenchModelKey,
} from '@freeharmony-sdk/base/requirements';
import { buildFromRecipe, NotBuiltError, recipe, type BuildSources, type Recipe } from '../../src/node.ts';
import { ArchiveError } from '../../src/catalogue/archive.ts';
import { capabilitiesOf, type FirmwareStepName, type ModelProperties } from '../../src/families/capabilities.ts';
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

/**
 * The function each firmware step names, by the entry an application imports it from; the remote package's tests hold
 * every one of them to a function on that entry.
 */
const FIRMWARE_FUNCTIONS: Readonly<Record<string, string>> = {
  readFirmware: '@freeharmony-sdk/remote',
  readFileFamilyFirmware: '@freeharmony-sdk/remote',
  installFirmware: '@freeharmony-sdk/remote/write',
  repairRemote: '@freeharmony-sdk/remote/write',
  resetRemote: '@freeharmony-sdk/remote/write',
  firmwareState: '@freeharmony-sdk/usb',
  firmwareStateOfProduct: '@freeharmony-sdk/usb',
  firmwareStateOfIdentity: '@freeharmony-sdk/usb',
};

/** The requirement each firmware step is: the state, the install, the repair and the reset; saving the firmware none. */
const FIRMWARE_REQUIREMENTS: Readonly<Record<FirmwareStepName, number | undefined>> = {
  save: undefined,
  install: 70,
  repair: 71,
  reset: 97,
  state: 69,
};

/** The Harmony Touch's own reasons, for the two steps whose why is not a requirement's. */
const TOUCH_SAVE_WHY = 'No name of the Touch\'s native program serves its firmware: /fw/otaupdate takes a package and has '
  + 'no length slot, and no name reaches a flash partition, so Logitech\'s signed package for the version the remote '
  + 'reports stands for it.';
const TOUCH_REPAIR_WHY = 'The Touch keeps no copy of firmware for a repair mode to put back; its recovery requests, the '
  + 'abort of a sync, the delete of its stored documents and the restart, are behind a rail of their own, and no '
  + 'function an application calls sends them.';

/**
 * A model's five firmware steps as expected: per step the function named, or none, whether it is offered, written
 * here as the claim, and the reason a step gives where it is not offered and its requirement is met all the same or it
 * is none. The status and a not met requirement's why are the requirement data's, read here as the answer reads them,
 * so this table holds the functions and the offers and the data stays the one place a status lives.
 */
function firmwareSteps(
  model: BenchModelKey,
  steps: readonly (readonly [FirmwareStepName, string | undefined, boolean, string?])[],
): NonNullable<ModelProperties['firmwareSteps']> {

  return steps.map((one) => {

    const [step, name, offered, own] = one;
    const number = FIRMWARE_REQUIREMENTS[step];
    const state = number === undefined ? undefined : requirementState(model, number);
    const why = offered ? undefined : state === undefined || state.status === 'met' ? own : state.why;

    return {
      step,
      ...(name === undefined ? {} : { function: { name, entry: FIRMWARE_FUNCTIONS[name]! } }),
      ...(number === undefined ? {} : { requirement: number, status: state!.status }),
      offered,
      ...(why === undefined ? {} : { why }),
    };

  });

}

/** The five steps of the Harmony One, 600, 650, 665 and 700, every one offered. */
function everyFirmwareStep(model: BenchModelKey): NonNullable<ModelProperties['firmwareSteps']> {
  return firmwareSteps(model, [
    ['save', 'readFirmware', true],
    ['install', 'installFirmware', true],
    ['repair', 'repairRemote', true],
    ['reset', 'resetRemote', true],
    ['state', 'firmwareState', true],
  ]);
}

/** The Harmony 300's and 350's: the firmware saved as a file, the reset named and not offered, the rest not offered. */
function fileFamilyFirmwareSteps(model: BenchModelKey): NonNullable<ModelProperties['firmwareSteps']> {
  return firmwareSteps(model, [
    ['save', 'readFileFamilyFirmware', true],
    ['install', undefined, false],
    ['repair', undefined, false],
    ['reset', 'resetRemote', false],
    ['state', 'firmwareStateOfProduct', false],
  ]);
}

/** Every bench model's properties, exactly. */
const PROPERTIES: Readonly<Record<string, ModelProperties>> = {
  'harmony-one': {
    architecture: 12, maxDevices: 15, family: { name: 'the Harmony One', kind: 'compiled' }, favourites: 24, panel: 'colour',
    screen: { width: 176, height: 220 }, touch: true, longPress: false, deviceKeys: NONE, languages: ['en'], commandTuning: EVERY_VALUE,
    repairMode: ONE_SAFE_MODE, firmwareSteps: everyFirmwareStep('harmony-one'), references: [ONE_SAFE_MODE_PAGE],
  },
  'harmony-600': {
    architecture: 14, maxDevices: 5, family: FOUR_SLOT, favourites: 23, panel: 'monochrome', screen: { width: 128, height: 128 },
    touch: false, longPress: false, deviceKeys: NONE, activityKeys: ACTIVITY_KEYS, languages: ['en'], commandTuning: EVERY_VALUE,
    repairMode: SAFE_MODE, firmwareSteps: everyFirmwareStep('harmony-600'), references: [SAFE_MODE_PAGE],
  },
  'harmony-650': {
    architecture: 14, maxDevices: 8, family: FOUR_SLOT, favourites: 23, panel: 'colour', screen: { width: 128, height: 128 },
    touch: false, longPress: false, deviceKeys: NONE, activityKeys: ACTIVITY_KEYS, languages: ['en'], commandTuning: EVERY_VALUE,
    repairMode: SAFE_MODE, firmwareSteps: everyFirmwareStep('harmony-650'), references: [SAFE_MODE_PAGE],
  },
  // The Harmony 665 takes ten devices, two more than the 650 and 700, by the model table's row for skin 75.
  'harmony-665': {
    architecture: 14, maxDevices: 10, family: FOUR_SLOT, favourites: 23, panel: 'colour', screen: { width: 128, height: 128 },
    touch: false, longPress: false, deviceKeys: NONE, activityKeys: ACTIVITY_KEYS, languages: ['en'], commandTuning: EVERY_VALUE,
    repairMode: SAFE_MODE, firmwareSteps: everyFirmwareStep('harmony-665'), references: [SAFE_MODE_PAGE],
  },
  'harmony-700': {
    architecture: 14, maxDevices: 8, family: FOUR_SLOT, favourites: 23, panel: 'colour', screen: { width: 128, height: 128 },
    touch: false, longPress: false, deviceKeys: NONE, activityKeys: ACTIVITY_KEYS, languages: ['en'], commandTuning: EVERY_VALUE,
    repairMode: SAFE_MODE, firmwareSteps: everyFirmwareStep('harmony-700'), references: [SAFE_MODE_PAGE],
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
    commandTuning: NO_SCREEN_VALUES, repairMode: NO_SCREEN_SAFE_MODE, firmwareSteps: fileFamilyFirmwareSteps('harmony-300'),
    references: [...NO_SCREEN_PAGES, 'reference/remotes/harmony-300/display.md'],
  },
  'harmony-350': {
    family: NO_SCREEN, panel: 'none', touch: false, longPress: true, activitiesAtMost: 1, activityKeys: ['Watch TV'],
    deviceKeys: deviceKeysNamed(['TvMedia', 'CablePc', 'AvrGame', 'DvdMusic']),
    commandTuning: NO_SCREEN_VALUES, repairMode: NO_SCREEN_SAFE_MODE, firmwareSteps: fileFamilyFirmwareSteps('harmony-350'),
    references: [...NO_SCREEN_PAGES, 'reference/remotes/harmony-350/display.md'],
  },
  'harmony-touch': {
    family: { name: 'the Harmony Touch', kind: 'document' }, favourites: 50, screen: { width: 240, height: 320 }, touch: true,
    longPress: true, deviceKeys: NONE, textOnBackground: { colour: 'white', leastContrast: 4.5 },
    // The firmware's languages in Latin letters, English first, Russian not among them: `touch-language.test.ts`.
    languages: ['en', 'da', 'de', 'es', 'fi', 'fr', 'it', 'nb', 'nl', 'pl', 'pt', 'sv'],
    commandTuning: TOUCH_VALUES,
    firmwareSteps: firmwareSteps('harmony-touch', [
      ['save', undefined, false, TOUCH_SAVE_WHY],
      ['install', undefined, false],
      ['repair', undefined, false, TOUCH_REPAIR_WHY],
      ['reset', undefined, false],
      ['state', 'firmwareStateOfIdentity', true],
    ]),
    references: [
      'reference/remotes/harmony-touch/display.md',
      'reference/remotes/harmony-touch/firmware.md',
      'reference/architectures/harmony-touch/firmware.md#recovery',
    ],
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

/** The release models, whose families state the firmware steps; every other bench model's answer leaves them out. */
const RELEASE_MODELS: readonly BenchModelKey[] = [
  'harmony-one',
  'harmony-600',
  'harmony-650',
  'harmony-665',
  'harmony-700',
  'harmony-300',
  'harmony-350',
  'harmony-touch',
];

const STEP_ORDER: readonly FirmwareStepName[] = ['save', 'install', 'repair', 'reset', 'state'];

/** One firmware step of an answer. */
type AnsweredStep = NonNullable<ModelProperties['firmwareSteps']>[number];

/** A model's answer for one firmware step. */
function stepOf(model: BenchModelKey, step: FirmwareStepName): AnsweredStep {
  return capabilitiesOf(model)!.properties.firmwareSteps!.find((one) => one.step === step)!;
}

/**
 * Whether a step that is a requirement carries that requirement exactly as the data has it on the model: its number,
 * its status, and while it is not met its sentence as the step's why, the same string. A step that is no requirement
 * passes when it names none.
 */
function carriesItsRequirement(model: BenchModelKey, step: AnsweredStep): boolean {

  const number = FIRMWARE_REQUIREMENTS[step.step];
  if (number === undefined) return step.requirement === undefined && step.status === undefined;

  const state = requirementState(model, number);
  const why = state.status === 'met' || step.why === state.why;

  return step.requirement === number && step.status === state.status && why;

}

test('every release model answers all five firmware steps in order, and no other model answers any', () => {

  for (const model of BENCH_MODELS) {

    const steps = capabilitiesOf(model.key)!.properties.firmwareSteps;

    if (!RELEASE_MODELS.includes(model.key)) {
      assert.equal(steps, undefined, model.name);
      continue;
    }

    assert.deepEqual(steps?.map((one) => one.step), STEP_ORDER, model.name);

    // A step not offered always says why; one offered names the function that does it and gives no reason.
    for (const one of steps!) {
      if (one.offered) {
        assert.ok(one.function !== undefined && one.why === undefined, `${model.name} ${one.step}`);
      } else {
        assert.ok(typeof one.why === 'string' && one.why.length > 0, `${model.name} ${one.step}`);
      }
    }

  }

});

test('a firmware step that is a requirement carries exactly that requirement\'s status, and is offered only where it is met', () => {

  for (const model of RELEASE_MODELS) {
    for (const one of capabilitiesOf(model)!.properties.firmwareSteps!) {
      assert.ok(carriesItsRequirement(model, one), `${model} ${one.step}`);
      if (one.requirement !== undefined && one.offered) assert.equal(one.status, 'met', `${model} ${one.step}`);
    }
  }

});

test('the Touch saves no firmware and repairs nothing, each with its reason, and the 300 and 350 neither install nor repair', () => {

  const save = stepOf('harmony-touch', 'save');
  const repair = stepOf('harmony-touch', 'repair');

  assert.equal(save.offered, false);
  assert.equal(save.function, undefined);
  assert.equal(save.why, TOUCH_SAVE_WHY);
  assert.equal(repair.offered, false);
  assert.equal(repair.function, undefined);
  assert.equal(repair.why, TOUCH_REPAIR_WHY);

  for (const model of ['harmony-300', 'harmony-350'] as const) {
    for (const step of ['install', 'repair'] as const) {
      const one = stepOf(model, step);
      assert.equal(one.offered, false, `${model} ${step}`);
      assert.equal(one.function, undefined, `${model} ${step}`);
      assert.equal(one.why, requirementState(model, one.requirement!).why, `${model} ${step}`);
    }
  }

});

test('the control: an offer needs both the met requirement and a function, and a step carrying another status is caught', () => {

  // The Touch's repair requirement is met by its recovery requests, which no function an application calls sends, so
  // the step is not offered and gives the family's reason rather than the met's sentence.
  const touchRepair = stepOf('harmony-touch', 'repair');
  assert.equal(requirementState('harmony-touch', 71).status, 'met');
  assert.equal(touchRepair.status, 'met');
  assert.equal(touchRepair.offered, false);

  // The 300's reset names the function that resets it, and its requirement is open, since that reset puts no firmware
  // on, so it is not offered, with the requirement's sentence.
  const reset300 = stepOf('harmony-300', 'reset');
  assert.equal(reset300.function?.name, 'resetRemote');
  assert.equal(reset300.status, 'open');
  assert.equal(reset300.offered, false);

  // The check above can fail: the same step with another status, sentence or requirement is not carried exactly.
  const install = stepOf('harmony-350', 'install');
  assert.equal(carriesItsRequirement('harmony-350', install), true);
  assert.equal(carriesItsRequirement('harmony-350', { ...install, status: 'met' }), false);
  assert.equal(carriesItsRequirement('harmony-350', { ...install, why: 'some other sentence' }), false);
  assert.equal(carriesItsRequirement('harmony-350', { ...install, requirement: 71 }), false);

});
