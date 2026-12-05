/**
 * A document made the way an application makes one, checked, built and synced, on each of the eight release models:
 * the Harmony One, 300, 350, 600, 650, 665 and 700 and the Harmony Touch.
 *
 * **Why this test exists.** Every other whole document the tests build is a file of ours,
 * `packages/config/test/references/*.json`, and each of those states its model's skin. An application never writes
 * such a file: it calls `recipe.create` with the model's name alone, adds devices as a search hands them over, and
 * changes the document through the toolkit. So a document made that way was built by no test, and a gap between
 * the two ways of making one could not show. Two did. A Harmony 300's or 350's document made by name checked clean
 * and then failed to build once it held a device, since its family's builder read the skin off the document where the
 * build had already resolved it from the name. And the small document below, three devices and one activity, failed
 * to build for the Harmony 600, 650, 665 and 700, where our seven device test setups build: part way through, its
 * name tree came to a length at which the section also reads as a table of addresses, and a relocation rewrote it.
 *
 * **What is claimed**, for each model: that a document created by name alone, given devices with their definitions
 * carried, what the model's check asks of each (a device key on the Harmony 300 and 350), an activity and one key
 * chosen otherwise, has no error by `recipe.check`, builds, and syncs to a pretend remote of that model, ending
 * written. And that the document still states no skin at the end, so it is the name the build went by.
 *
 * **The control.** Run before either fault was corrected, two of the eight cases passed, the Harmony One's and the
 * Harmony Touch's. The Harmony 300's and 350's failed at the build with `the setup states no skin, so the model the
 * configuration is built for is not known`, the builder reading the skin off the document alone. The Harmony 600's,
 * 650's, 665's and 700's failed at the build with `the container has no name tree to put the label in`. **That
 * second fault is held here only by the chance of these devices' names**: what holds it for good is the test of the
 * frame itself, `packages/config/test/container/gspm.test.ts`, and a change to the devices below does not weaken it.
 *
 * **Only the public entries, by package name**, as `examples/*.ts` import them: this is an application's view, so a
 * step an application cannot take through them is a gap to report and not one to reach around.
 *
 * **Where the devices come from.** Each model's test setup among the reference documents carries its devices'
 * definitions, so the devices are taken from it the way a source of devices hands one over, and no archive is needed.
 * The Harmony 300 has no test setup of its own and takes the Harmony 350's devices, the two being one remote for a
 * configuration. Nothing else of those files is used: not their model, their keys or their activities.
 *
 * **What is not claimed.** Anything about a remote: the pretend remote reports what the write paths report, and what
 * a remote does with the result is the bench's to say.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  buildFromRecipe,
  recipe,
  type ActivityRoleName,
  type CarriedDevice,
  type Recipe,
  type TouchAccount,
} from '@freeharmony-sdk/config/node';
import { pretendRemote, syncDocument } from '@freeharmony-sdk/remote/write';

/** The reference documents, read for their devices' definitions alone. */
const REFERENCES = new URL('../../../config/test/references/', import.meta.url);

/** The moment every build here is stamped with, fixed so two builds of one document are the same bytes. */
const BUILT_AT = '2026-12-05T12:00:00';

/**
 * A Harmony Touch's account, invented: the identifiers its documents carry, which its build needs and an application
 * holds with its user's own data. The addresses are on a domain that resolves nowhere.
 */
const INVENTED_ACCOUNT: TouchAccount = {
  context: {
    'AccountId-': '1000001',
    CountryCode: 'NL',
    Email: 'someone@example.com',
    HouseholdUserProfileUri: 'https://example.invalid/household',
    InstallerId: null,
    Language: 'en-GB',
    SetupSession: {
      Type: 0,
      SetupType: null,
    },
  },
  tuning: {
    DeviceProfileUri: 'https://example.invalid/favourites',
    ContentProfileKey: 1,
  },
};

/** A device a case adds: its name in the reference document, and the device key it goes on where the model has them. */
interface CaseDevice {
  readonly name: string;
  readonly deviceKey?: number;
}

/** A device of a case's activity, by name, with the input it is switched to and its roles. */
interface CaseActivityDevice {
  readonly device: string;
  readonly input?: string;
  readonly roles: readonly ActivityRoleName[];
}

/** One model's document, as an application would put it together. */
interface Case {
  /** The model's name, which is all `recipe.create` is given. */
  readonly model: string;
  /** The reference document the devices' definitions are taken from. */
  readonly reference: string;
  readonly devices: readonly CaseDevice[];
  /** The one activity added, Watch TV. */
  readonly activity: readonly CaseActivityDevice[];
  /**
   * The key chosen otherwise: in the activity's map, or in the named device's own where `inDeviceMode` names one,
   * which is the only map a Harmony 300 or 350 binds a choice in.
   */
  readonly key: {
    readonly inDeviceMode?: string;
    readonly key: string;
    readonly device: string;
    readonly command: string;
  };
}

/** The television, the set top box and the receiver of our test setups, and Watch TV over the three. */
const THREE_DEVICES: readonly CaseDevice[] = [
  { name: 'LG TV' },
  { name: 'KPN' },
  { name: 'Denon' },
];

const WATCH_TV: readonly CaseActivityDevice[] = [
  {
    device: 'LG TV',
    input: 'HDMI 1',
    roles: ['Display'],
  },
  {
    device: 'KPN',
    roles: ['ChannelChanging'],
  },
  {
    device: 'Denon',
    input: 'CBL/SAT',
    roles: ['Volume'],
  },
];

/** Mute follows the receiver, the activity's volume device, by default; chosen otherwise it mutes the television. */
const MUTE_THE_TELEVISION = {
  key: 'VolumeMute',
  device: 'LG TV',
  command: 'Mute',
};

/** A model with a screen and activities of its own: the three devices, Watch TV, and Mute chosen in the activity. */
function withAScreen(model: string, reference: string): Case {

  return {
    model,
    reference,
    devices: THREE_DEVICES,
    activity: WATCH_TV,
    key: MUTE_THE_TELEVISION,
  };

}

/**
 * A model with a key per device and no screen: each device on a device key of its own, which its check asks for, and
 * the key chosen in the television's own map, since its one activity has no map.
 */
function withDeviceKeys(model: string): Case {

  return {
    model,
    reference: 'h350-test.json',
    devices: THREE_DEVICES.map((device, place) => ({
      ...device,
      deviceKey: place,
    })),
    activity: WATCH_TV,
    key: {
      inDeviceMode: 'LG TV',
      key: 'Info',
      device: 'LG TV',
      command: 'Guide',
    },
  };

}

const CASES: readonly Case[] = [
  withAScreen('Harmony One', 'one-test.json'),
  withDeviceKeys('Harmony 300'),
  withDeviceKeys('Harmony 350'),
  withAScreen('Harmony 600', 'h600-five.json'),
  withAScreen('Harmony 650', 'h650-test.json'),
  withAScreen('Harmony 665', 'h665-test.json'),
  withAScreen('Harmony 700', 'h700-test-bright.json'),
  {
    model: 'Harmony Touch',
    reference: 'touch-test.json',
    devices: [
      { name: 'LG TV' },
      { name: 'Denon AV Receiver' },
    ],
    activity: [
      {
        device: 'LG TV',
        input: 'HDMI 1',
        roles: ['Display', 'ChannelChanging'],
      },
      {
        device: 'Denon AV Receiver',
        input: 'TV Audio',
        roles: ['Volume'],
      },
    ],
    key: MUTE_THE_TELEVISION,
  },
];

/**
 * One device of a reference document with its definition, as a source of devices hands it over and `recipe.addDevice`
 * takes it.
 */
function carried(reference: Recipe, name: string): CarriedDevice {

  const device = reference.devices.find((one) => one.name === name);

  assert.ok(device?.definition !== undefined, `the reference document carries no definition of ${name}`);

  return {
    source: 'library',
    entry: device.device,
    definition: device.definition,
    protocols: reference.protocols ?? [],
  };

}

/** The document of one case, made through the toolkit from the model's name alone. */
function madeByAnApplication(one: Case): Recipe {

  const file = readFileSync(new URL(one.reference, REFERENCES), 'utf8');
  const reference = recipe.open(JSON.parse(file));

  // By name alone, as an application creates one: no skin is stated, here or by any change below.
  let document = recipe.create({
    name: one.model,
  });

  for (const added of one.devices) {

    document = recipe.addDevice(document, {
      name: added.name,
      device: carried(reference, added.name),
    }).document;

    if (added.deviceKey === undefined) {
      continue;
    }

    // A device is added last, so the one just added is the last listed.
    const device = recipe.devices(document).at(-1)!;

    document = recipe.setDevice(document, device.id, {
      deviceKey: {
        place: added.deviceKey,
        press: 'short',
      },
    }).document;

  }

  // Everything refers to a device by its id, which the toolkit gave it as it was added.
  const idOf = (name: string) => {
    return recipe.devices(document).find((device) => device.name === name)!.id;
  };

  document = recipe.addActivity(document, {
    name: 'Watch TV',
    type: 'WatchTV',
    devices: one.activity.map((member) => ({
      device: idOf(member.device),
      roles: member.roles,
      ...(member.input === undefined ? {} : { input: member.input }),
    })),
  }).document;

  const [activity] = recipe.activities(document);

  const owner = one.key.inDeviceMode === undefined
    ? { activity: activity!.id }
    : { device: idOf(one.key.inDeviceMode) };

  const place = {
    owner,
    key: one.key.key,
  };

  const action = {
    device: idOf(one.key.device),
    command: one.key.command,
  };

  return recipe.setKey(
    document,
    place,
    action,
  ).document;

}

for (const one of CASES) {

  test(`a ${one.model}'s document made by name alone checks clean, builds and syncs`, async () => {

    const document = madeByAnApplication(one);

    // The name is all the document says of its model, which is the case this test is for.
    assert.deepEqual(document.model, { name: one.model });

    // What it was given is in it: every device, the activity, and the one key chosen.
    assert.equal(recipe.devices(document).length, one.devices.length);
    assert.equal(recipe.activities(document).length, 1);

    const chosen = [...document.devices, ...document.activities].flatMap((owner) => {
      return owner.keys ?? [];
    });

    assert.equal(chosen.length, 1);

    const errors = recipe
      .check(document)
      .filter((problem) => problem.severity === 'error');

    assert.deepEqual(errors, []);

    // A Harmony Touch's build takes its account's identifiers; the other models' builds take none.
    const sources = one.model === 'Harmony Touch'
      ? { builtAt: BUILT_AT, account: INVENTED_ACCOUNT }
      : { builtAt: BUILT_AT };

    const built = buildFromRecipe(document, sources);

    assert.equal(built.model, one.model);

    // The sync checks and builds the document itself, and writes it to a remote that is not there.
    const outcome = await syncDocument({
      document,
      remote: pretendRemote({
        model: {
          name: one.model,
        },
      }),
      sources,
      commit: true,
      onEvent: () => {},
      journal: () => {},
    });

    assert.equal(outcome.result, 'written', outcome.message);

  });

}
