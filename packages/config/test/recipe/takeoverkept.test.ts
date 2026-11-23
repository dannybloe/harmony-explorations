/**
 * **A setup taken over on the codes its remote stored, built, and taken over again**, `beginTakeover`,
 * `finishTakeover` and `buildFromRecipe`, requirement R83, decision 51: a code a device chosen does not send, and every
 * code of a device with none chosen, is kept in the document as the runs its record holds, `RecipeLearnedCode`, and a
 * build writes it back as those runs.
 *
 * **Over what.** Logitech's own compiles in the lab, taken over with no device chosen at all, so every device of the
 * remote is kept on its own codes: one per compiled family a release builds, the Harmony 650's test setup with its
 * extra steps, and in the slow tier two of a Harmony One's, a 600's and a 700's. Each is built from the document and the
 * configuration built is taken over again; the two takeovers are held side by side, device by device and key by key,
 * every code as the runs it was kept as, by `behaviourOf` in `bin/takeoverbehaviour.ts`, the reading the takeover census
 * holds every compile of the lab by, `bin/takeovercensus.ts`.
 *
 * **What is claimed.**
 *
 * * **Every code of every device is kept**, none left: the counts per device are the codes its group holds, and a
 *   device with no code at all is left out, the 600's Chromecast.
 * * **Built and taken over again, every device holds the same codes**, run for run, the same set of distinct codes on
 *   both sides. The build stores a power step's code once more, so a device holds one or two codes more than it did,
 *   each the same as a code it held already.
 * * **Every key sends the same code to the same device**, compared on every key of every activity whose codes go to a
 *   device of the document, and so do the extra steps of an activity's start and end; on the 650, every activity's
 *   screen shows the same labels sending the same codes.
 * * **Device mode is taken over**, on a Harmony 600's compile: each device's own keys and its own screen are stated
 *   where a build would give it another, and built and taken over again every key of every device's own map and every
 *   entry of its own screen sends the same code, by the number the code spells; without them the build gives its own,
 *   58 of 104 keys and 38 of 135 entries the same.
 * * **A key the remote leaves doing nothing that a build binds is stated as doing nothing**, on the same compile: nine
 *   keys of two activities, and every activity key sends the same, where without them the build binds those nine.
 * * **A device kept on its own codes is moved between its inputs as the remote moved it**, on the same compile: its
 *   inputs and the states their moves set, so every start puts its devices on the same inputs, where without them none
 *   of the three does.
 * * **A device no start switches off, which a start leaves as it is, is kept on between activities**, on the 650's:
 *   every start switches the same devices, where without it the build switches that device off at three starts.
 * * **A Harmony Touch takes every code kept as the raw text it sends**, `learnedRawOf`: a document of the 650's compile
 *   built for a Touch carries each of its 482 commands kept, its 501 codes with a code stored twice one command, as a
 *   command's raw text.
 *
 * **What the compiles needed before they build, and why, each something other than a code kept**: the One's and the
 * 700's both hold a device the configuration switches neither on nor off, Kodi and the Roku, a device with no power
 * variable in Logitech's compile. The takeover states its power as `none`, what the configuration shows, and a build of
 * a compiled remote composes every device with a power variable and refuses it, as it refuses a catalogue device
 * stating no power; the check lists that refusal first, in the build's words, and that device is taken out of the
 * document before the build. A build of such a device is not built yet; the
 * screens of the One, the 600 and the 700 state entry labels of their own, which those builds do not read yet, so the
 * activities' screens are left to the build there; and two device names and an activity name of the 700's do not fit
 * its screen, so they are given shorter ones.
 *
 * **What is not claimed.** What a remote does with a code built from runs kept: none has been sent to one. Nor the
 * Harmony 300 and 350: the takeover reads no number of half our own 350 build's devices, and a device kept on its own
 * codes is not built there, its type unknown.
 *
 * **Which models**: the Harmony One, 600, 650 and 700 built and read; the Harmony Touch built.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { needing, require_, skipUnless, slow } from '@freeharmony-sdk/lab';

import '../../src/support/resources.node.ts';
import {
  beginTakeover, buildFromRecipe, finishTakeover, parse, payloadOf, recipe,
  type Recipe, type RecipeModel,
} from '../../src/node.ts';
import { learnedRawOf } from '../../src/families/harmony-touch/archivedevice.ts';
import {
  asNumber, behaviourOf, compared, deviceModeOf, type Behaviour, type DeviceMode, type Renames,
} from '../../bin/takeoverbehaviour.ts';

const BUILT_AT = '2026-11-20T09:00:00';

/** Why a compiled build refuses a device the configuration switches neither on nor off, in the composer's words. */
const NO_POWER = 'the catalogue states the power as none, and no compile here shows how a device without a power action is composed';
const ACCOUNT = JSON.parse(readFileSync(new URL('../references/john-doe-account.json', import.meta.url), 'utf8')) as never;

/** What is changed before a build, and why each is in the header: names, as `Renames`, and these. */
interface Before extends Renames {
  /** Devices taken out of the document, by name. */
  readonly remove?: readonly string[];
  /** Whether the activities' screens are left to the build. */
  readonly screensToBuild?: boolean;
  /** A change made last, for a control: the document as it would be without what a test holds. */
  readonly without?: (document: Recipe) => Recipe;
}

/**
 * **The lab compile `image` taken over with no device chosen, built for `model`, and taken over again**: the counts
 * of the first takeover's finish, and both takeovers read side by side.
 */
function keptAndBuilt(image: string, model: RecipeModel, before: Before = {}) {

  const original = parse(payloadOf(require_(image)));
  const takeover = beginTakeover(original);
  const finished = finishTakeover(takeover, {
    model,
    devices: takeover.devices.flatMap((one) => {
      const name = one.name === undefined ? undefined : before.names?.[one.name];
      return name === undefined ? [] : [{ device: one.index, name }];
    }),
    activities: takeover.activities.flatMap((one) => {
      const name = one.name === undefined ? undefined : before.activityNames?.[one.name];
      return name === undefined ? [] : [{ activity: one.index, name }];
    }),
  });

  let document: Recipe = finished.document;
  if (before.screensToBuild === true) {
    document = recipe.open({ ...document, activities: document.activities.map(({ screen: _, ...rest }) => rest) });
  }

  // What the check lists before a device is taken out, which the build would refuse.
  const listed = recipe.check(document).map((one) => one.message);

  for (const name of before.remove ?? []) {
    document = recipe.remove(document, { device: document.devices.find((one) => one.name === name)!.id! }).document;
  }
  if (before.without !== undefined) document = before.without(document);

  assert.deepEqual(recipe.check(document), []);
  const built = buildFromRecipe(document, { builtAt: BUILT_AT });
  assert.equal(built.kind, 'configuration');
  const rebuilt = parse((built as { bytes: Uint8Array }).bytes);
  const again = beginTakeover(rebuilt);

  const kept = new Set(document.devices.map((one) => one.name));

  return {
    finished,
    listed,
    document,
    before: behaviourOf(takeover, before, kept),
    after: behaviourOf(again, {}, kept),
    // Device mode by the number each code spells, since a power command on a device page of ours sends the power step's
    // copy of its code, which Logitech's sends as a key press does, with other durations.
    deviceMode: [deviceModeOf(original, takeover, before, kept, asNumber), deviceModeOf(rebuilt, again, {}, kept, asNumber)] as const,
  };

}

/**
 * **Device mode held side by side**, every device of both takeovers: how many keys of the devices' own maps send the
 * same and how many there are on either side, and the same of their own screens' entries, by label.
 */
function deviceModeSame(modes: readonly [Map<string, DeviceMode>, Map<string, DeviceMode>]) {

  const [before, after] = modes;
  const count = { keys: 0, keysSame: 0, entries: 0, entriesSame: 0 };

  for (const [name, mode] of before) {
    const again = after.get(name);
    for (const tag of new Set([...mode.keys.keys(), ...(again?.keys.keys() ?? [])])) {
      count.keys += 1;
      if (mode.keys.get(tag) === again?.keys.get(tag)) count.keysSame += 1;
    }
    const sendsOf = (screen: DeviceMode['screen'] | undefined, label: string) => screen?.find((one) => one[0] === label)?.[1];
    for (const label of new Set([...mode.screen, ...(again?.screen ?? [])].map((one) => one[0]))) {
      count.entries += 1;
      if (sendsOf(mode.screen, label) === sendsOf(again?.screen, label)) count.entriesSame += 1;
    }
  }

  return count;

}

/**
 * **Every activity's keys held side by side**, the keys of both takeovers: those either sends from, so a key the remote
 * left doing nothing that the build binds is counted, where `compared` counts the remote's keys alone.
 */
function activityKeysSame(before: Behaviour, after: Behaviour) {

  let keys = 0;
  let same = 0;

  for (const [activity, words] of before.keys) {
    const again = after.keys.get(activity) ?? new Map<string, string>();
    for (const word of new Set([...words.keys(), ...again.keys()])) {
      keys += 1;
      if (words.get(word) === again.get(word)) same += 1;
    }
  }

  return { keys, same };

}

/** How many activities' starts switch the same devices on in the same order, off, and put them on the same inputs. */
function startsSame(before: Behaviour, after: Behaviour): readonly [number, number] {
  return [[...before.starts].filter(([name, start]) => after.starts.get(name) === start).length, before.starts.size];
}

test('Logitech\'s compile of a Harmony 650 kept on its own codes: every code kept, and built and taken over again the same codes, keys, steps and screens', skipUnless('h650_steps_config'), () => {

  const { finished, before, after } = keptAndBuilt('h650_steps_config', { name: 'Harmony 650' });

  assert.deepEqual(finished.devices.map((one) => [one.fromChosen, one.kept, one.notKept]), [
    ['none-chosen', 85, 0], ['none-chosen', 49, 0], ['none-chosen', 139, 0], ['none-chosen', 70, 0],
    ['none-chosen', 58, 0], ['none-chosen', 85, 0], ['none-chosen', 15, 0],
  ]);
  assert.deepEqual(
    finished.left.filter((one) => one.left !== 'type-assumed' && one.left !== 'input-not-named'),
    [],
  );

  const { devices, keys, differ } = compared(before, after);
  assert.deepEqual(devices, [
    ['Plasma', true], ['KPN', true], ['Denon', true], ['Kodi', true], ['Sony HT', true], ['LG TV', true], ['Switch', true],
  ]);
  assert.deepEqual([keys, differ], [201, []]);
  assert.deepEqual(after.steps, before.steps);
  assert.deepEqual(after.screens, before.screens);
  // The control on the steps: TV kijken's start and end are among them, a pause and a code and a code.
  assert.equal(JSON.parse(before.steps.get('TV kijken')!).map((one: string) => JSON.parse(one).length).join(), '2,1');

});

test('Logitech\'s compile of a Harmony One kept on its own codes, the device it switches neither way listed by the check and taken out: built and taken over again the same codes and keys', needing(skipUnless('one_config'), slow()), () => {

  const { finished, listed, before, after } = keptAndBuilt('one_config', { name: 'Harmony One' }, { remove: ['Kodi'], screensToBuild: true });

  // The device switched neither way, listed by the check before it is taken out, in the build's words.
  assert.deepEqual(listed, [`the device Kodi cannot be switched as stated: ${NO_POWER}`]);

  assert.deepEqual(finished.devices.map((one) => [one.fromChosen, one.kept, one.notKept]), [
    ['none-chosen', 83, 0], ['none-chosen', 53, 0], ['none-chosen', 59, 0], ['none-chosen', 74, 0], ['none-chosen', 59, 0],
  ]);

  const { devices, keys, differ } = compared(before, after);
  assert.deepEqual(devices, [['Denon', true], ['PS3', true], ['TV', true], ['KPN', true]]);
  assert.deepEqual([keys, differ], [158, []]);
  assert.deepEqual(after.steps, before.steps);

});

test('Logitech\'s compile of a Harmony One with two devices and no activity kept on its own codes: nothing listed, built, and taken over again the same codes', needing(skipUnless('harvest_one_families_2'), slow()), () => {

  // A device kept on its own codes whose own map sends nothing has a device page that no map sending only it finds, so
  // the build reads its pad font off the pages the device list names, `oneDevicePageModes`; a build that looked for
  // them by their maps alone found none here and refused the whole setup. The names are a contributor's, so only the
  // counts are asserted.
  const { finished, listed, before, after } = keptAndBuilt('harvest_one_families_2', { name: 'Harmony One' });

  assert.deepEqual(listed, []);
  assert.deepEqual(finished.devices.map((one) => [one.fromChosen, one.kept, one.notKept]), [
    ['none-chosen', 47, 0], ['none-chosen', 109, 0],
  ]);
  assert.deepEqual(finished.left, []);

  const { devices, keys, differ } = compared(before, after);
  assert.deepEqual(devices.map((one) => one[1]), [true, true]);
  assert.deepEqual([keys, differ], [0, []]);

});

test('Logitech\'s compile of a Harmony 600 kept on its own codes: the device with no code left out, and built and taken over again the same codes and keys', needing(skipUnless('h600_config'), slow()), () => {

  const { finished, before, after } = keptAndBuilt('h600_config', { name: 'Harmony 600' }, { screensToBuild: true });

  assert.deepEqual(finished.devices.map((one) => [one.device, one.fromChosen, one.kept, one.notKept]), [
    [0, 'none-chosen', 81, 0], [1, 'none-chosen', 51, 0], [3, 'none-chosen', 54, 0],
  ]);
  assert.deepEqual(finished.left.filter((one) => one.left === 'device-left-out'), [{ left: 'device-left-out', device: 2 }]);

  const { devices, keys, differ } = compared(before, after);
  assert.deepEqual(devices, [['TV', true], ['KPN', true], ['PS', true]]);
  assert.deepEqual([keys, differ], [74, []]);
  assert.deepEqual(after.steps, before.steps);

});

test('Logitech\'s compile of a Harmony 700 kept on its own codes, the device it switches neither way listed by the check and taken out, and three names shortened: built and taken over again the same codes and keys', needing(skipUnless('h700_config'), slow()), () => {

  const { finished, listed, before, after } = keptAndBuilt('h700_config', { name: 'Harmony 700' }, {
    names: { 'A/V Switch': 'AV', Receiver: 'Amp' },
    activityNames: { 'Play Audio Cassette': 'Cassette' },
    remove: ['Roku'],
    screensToBuild: true,
  });

  // The device switched neither way, listed by the check before it is taken out, in the build's words.
  assert.deepEqual(listed, [`the device Roku cannot be switched as stated: ${NO_POWER}`]);

  assert.deepEqual(finished.devices.map((one) => [one.fromChosen, one.kept, one.notKept]), [
    ['none-chosen', 30, 0], ['none-chosen', 111, 0], ['none-chosen', 65, 0], ['none-chosen', 52, 0],
    ['none-chosen', 10, 0], ['none-chosen', 82, 0],
  ]);

  const { devices, keys, differ } = compared(before, after);
  assert.deepEqual(devices, [['TV', true], ['Bluray', true], ['VCR', true], ['AV', true], ['Amp', true]]);
  assert.deepEqual([keys, differ], [107, []]);
  assert.deepEqual(after.steps, before.steps);

});

const H600 = { name: 'Harmony 600' } as const;

test('Logitech\'s compile of a Harmony 600 taken over: each device\'s own keys and screen stated where a build gives another, and built and taken over again, every device mode key and screen entry sends the same', skipUnless('h600_before_empty'), () => {

  const { finished, document, deviceMode } = keptAndBuilt('h600_before_empty', H600, { screensToBuild: true });

  // Per device, the keys of its own map and the entries of its own screen the document states.
  assert.deepEqual(document.devices.map((one) => [one.name, one.keys?.length, one.screen?.length]), [
    ['TV', 33, 28], ['KPN', 7, 5], ['PS', 12, 23],
  ]);
  assert.deepEqual(finished.left.filter((one) => one.left.startsWith('device-key') || one.left.startsWith('device-screen')), []);
  assert.deepEqual(deviceModeSame(deviceMode), { keys: 98, keysSame: 98, entries: 56, entriesSame: 56 });

  // The control: without the devices' own keys and screens the build gives its own.
  const control = keptAndBuilt('h600_before_empty', H600, {
    screensToBuild: true,
    without: (taken) => recipe.open({ ...taken, devices: taken.devices.map(({ keys: _k, screen: _s, ...rest }) => rest) }),
  });
  assert.deepEqual(deviceModeSame(control.deviceMode), { keys: 104, keysSame: 58, entries: 135, entriesSame: 38 });

});

test('Logitech\'s compile of a Harmony 600 taken over: a key it leaves doing nothing that a build binds is stated as doing nothing, and built and taken over again, every activity key sends the same', skipUnless('h600_before_empty'), () => {

  const { document, before, after } = keptAndBuilt('h600_before_empty', H600, { screensToBuild: true });

  const nothing = (keys: Recipe['activities'][number]['keys']) => (keys ?? []).filter((key) => 'nothing' in key.action);
  assert.deepEqual(document.activities.map((one) => [one.name, nothing(one.keys).length]), [
    ['PS3', 6], ['TV kijken', 0], ['Chromecast', 3],
  ]);
  assert.deepEqual(activityKeysSame(before, after), { keys: 74, same: 74 });

  // The control: without those keys the build binds them, nine keys sending where the remote's sent nothing.
  const control = keptAndBuilt('h600_before_empty', H600, {
    screensToBuild: true,
    without: (taken) => recipe.open({
      ...taken,
      activities: taken.activities.map((one) => ({ ...one, keys: (one.keys ?? []).filter((key) => !('nothing' in key.action)) })),
    }),
  });
  assert.deepEqual(activityKeysSame(control.before, control.after), { keys: 83, same: 74 });

});

test('Logitech\'s compile of a Harmony 600 taken over: each device kept on its own codes moved between its inputs as the remote moved it, and built and taken over again, every start puts its devices on the same inputs', skipUnless('h600_before_empty'), () => {

  const { finished, document, before, after } = keptAndBuilt('h600_before_empty', H600, { screensToBuild: true });

  // Per device its inputs and the states their moves set, as the catalogue's record states a device's.
  const record = (one: Recipe['devices'][number]) => one.definition!.record as { inputs?: { list?: unknown[] }; states?: object };
  assert.deepEqual(document.devices.map((one) => [one.name, record(one).inputs?.list?.length, Object.keys(record(one).states ?? {}).length]), [
    ['TV', 12, 1], ['KPN', 2, 0], ['PS', undefined, 0],
  ]);
  assert.deepEqual(finished.left.filter((one) => one.left === 'input-not-named'), []);
  assert.deepEqual(startsSame(before, after), [3, 3]);

  // The control: without the inputs, none of the starts puts its devices on the inputs the remote's did.
  const control = keptAndBuilt('h600_before_empty', H600, {
    screensToBuild: true,
    without: (taken) => recipe.open({
      ...taken,
      devices: taken.devices.map((one) => {
        const { inputs: _i, states: _s, ...rest } = one.definition!.record as Record<string, unknown>;
        return { ...one, definition: { ...one.definition!, record: rest } };
      }),
      activities: taken.activities.map((one) => ({ ...one, devices: one.devices.map(({ input: _i, ...rest }) => rest) })),
    }),
  });
  assert.deepEqual(startsSame(control.before, control.after), [0, 3]);

});

test('Logitech\'s compile of a Harmony 650 taken over: a device no start switches off, which three starts leave as it is, is kept on between activities, and built and taken over again, every start switches the same', skipUnless('h650_steps_config'), () => {

  const { document, before, after } = keptAndBuilt('h650_steps_config', { name: 'Harmony 650' });

  assert.deepEqual(document.devices.filter((one) => one.poweredOnBetweenActivities === true).map((one) => one.name), ['KPN']);
  assert.deepEqual(startsSame(before, after), [5, 5]);

  // The control: without it the build switches KPN off at the three starts that left it as it was.
  const control = keptAndBuilt('h650_steps_config', { name: 'Harmony 650' }, {
    without: (taken) => recipe.open({ ...taken, devices: taken.devices.map(({ poweredOnBetweenActivities: _p, ...rest }) => rest) }),
  });
  assert.deepEqual(startsSame(control.before, control.after), [2, 5]);

});

test('Logitech\'s compile of a Harmony 650 kept on its own codes and built for a Harmony Touch: every command kept is a command\'s raw text', skipUnless('h650_steps_config'), () => {

  const takeover = beginTakeover(parse(payloadOf(require_('h650_steps_config'))));
  const { document } = finishTakeover(takeover, { model: { name: 'Harmony Touch', skin: 99 }, devices: [] });
  const built = buildFromRecipe(document, { builtAt: BUILT_AT, account: ACCOUNT, record: false });
  assert.equal(built.kind, 'documents');

  // Every raw text the documents hold, by walking them.
  const raws: string[] = [];
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value !== null && typeof value === 'object') {
      for (const [key, one] of Object.entries(value)) {
        if (key === 'Raw' && typeof one === 'string') raws.push(one);
        else walk(one);
      }
    }
  };
  walk((built as { documents: unknown }).documents);

  const wanted = document.devices.flatMap((device) => Object.values(device.commands ?? {}).map((one) => {
    assert.ok(one.code !== undefined && 'learned' in one.code);
    return learnedRawOf(one.code);
  }));

  assert.equal(wanted.length, 482);
  assert.deepEqual(raws.slice().sort(), wanted.slice().sort());

});
