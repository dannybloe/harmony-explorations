/**
 * **A setup taken over on the codes its remote stored, built, and taken over again**, `beginTakeover`,
 * `finishTakeover` and `buildFromRecipe`: a code a device chosen does not send, and every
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
 *   87 of 104 keys and 38 of 106 entries the same.
 * * **A key the remote leaves doing nothing that a build binds is stated as doing nothing**, on the same compile: 38
 *   keys of two activities, and every activity key sends the same, where without them the build binds those 38.
 * * **Each activity is stated on the activity key the remote put it on**, where the type a takeover assumes would put
 *   it on another: on the 650's compile four of five, and built and taken over again every activity key starts the
 *   same activity, on the 650's, a 600's and a 700's; without them the 650's build puts the first activity of the
 *   assumed type on Listen to Music and leaves the other two keys empty.
 * * **A Harmony 350's devices are kept on their keys and their own maps come back**, on Logitech's compile of one: each
 *   device on the key it was on, and each code its own map sends named by the command the family's map lays on that
 *   key, so a build lays it there again; 102 of 110 keys send the same, the other eight of three kinds a document
 *   cannot state on that family, and without the names the build has no command for the power key and refuses.
 * * **Watch TV, the Harmony 300's and 350's one activity, which no record holds, is read off the list its key runs and
 *   stated**, on Logitech's five compiles for the two models: built and taken over again it switches the same devices in
 *   the same order with the same waits, puts them on the same inputs and ends in the same map, where without the
 *   family's reader the document holds no activity, and without the document listing the devices in the order Watch
 *   TV switches them a build switches them otherwise on three of the five.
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
 * variable in Logitech's compile; the takeover states its power as `none`, what the configuration shows, and the build
 * composes it with no power variable, so nothing is taken out. The activities' screens of the One, the 600 and the 700
 * are left to the build, since some entries read back under other labels than the remote's, compared by the takeover
 * census and not held here; and two device names and an activity name of the 700's do not fit its screen, so they are
 * given shorter ones.
 *
 * **What is not claimed.** What a remote does with a code built from runs kept: none has been sent to one. Nor the
 * Harmony 300 and 350's codes no key binds: that family stores a code only where a key binds it, so a build holds those
 * its maps send and no other.
 *
 * **Which models**: the Harmony One, 600, 650 and 700, and the Harmony 300 and 350, built and read; the Harmony Touch
 * built.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { IR_ARCHIVE_SAMPLE, needing, require_, skipUnless, skipWithoutIrArchiveSample, slow } from '@freeharmony-sdk/lab';

import '../../src/support/resources.node.ts';
import {
  archiveSourceAt, beginTakeover, buildFromRecipe, chooseByModel, devices, fetchDevice, finishTakeover, parse, payloadOf,
  recipe, type CarriedDevice, type Recipe, type RecipeModel,
} from '../../src/node.ts';
import { learnedRawOf } from '../../src/families/harmony-touch/archivedevice.ts';
import { readWatchTv } from '../../src/families/harmony-300-350/activity.ts';
import { irGroups } from '../../src/infrared/ir.ts';
import { EVENT_PRESS } from '../../src/container/gspm.ts';
import type { Family } from '../../src/families/family.ts';
import {
  alikeButCodes, asNumber, behaviourOf, compared, deviceModeOf, receivedAlike, type Behaviour, type DeviceMode, type Renames,
} from '../../bin/takeoverbehaviour.ts';
import type { RecipeKey, RecipeLearnedCode } from '../../src/recipe/recipe.ts';

const BUILT_AT = '2026-11-20T09:00:00';

const ACCOUNT = JSON.parse(readFileSync(new URL('../references/john-doe-account.json', import.meta.url), 'utf8')) as never;

/** What is changed before a build, and why each is in the header: names, as `Renames`, and these. */
interface Before extends Renames {
  /** Devices taken out of the document, by name. */
  readonly remove?: readonly string[];
  /** Whether the activities' screens, and the subscreens they open, are left to the build. */
  readonly screensToBuild?: boolean;
  /** A change made last, for a control: the document as it would be without what a test holds. */
  readonly without?: (document: Recipe) => Recipe;
  /** For a control on the takeover itself: the first takeover run inside this, which puts back what it changed. */
  readonly takenOverIn?: <T>(run: () => T) => T;
  /** A catalogue device chosen for a device of the compile, by the device's name; every other is kept on its codes. */
  readonly chosen?: Readonly<Record<string, CarriedDevice>>;
}

/**
 * **The lab compile `image` taken over with no device chosen, built for `model`, and taken over again**: the counts
 * of the first takeover's finish, and both takeovers read side by side.
 */
function keptAndBuilt(image: string, model: RecipeModel, before: Before = {}) {

  const original = parse(payloadOf(require_(image)));
  const takeover = (before.takenOverIn ?? ((run) => run()))(() => beginTakeover(original));
  const finished = finishTakeover(takeover, {
    model,
    devices: takeover.devices.flatMap((one) => {
      const name = one.name === undefined ? undefined : before.names?.[one.name];
      const chosen = one.name === undefined ? undefined : before.chosen?.[one.name];
      if (name === undefined && chosen === undefined) return [];
      return [{ device: one.index, ...(name === undefined ? {} : { name }), ...(chosen === undefined ? {} : { chosen }) }];
    }),
    activities: takeover.activities.flatMap((one) => {
      const name = one.name === undefined ? undefined : before.activityNames?.[one.name];
      return name === undefined ? [] : [{ activity: one.index, name }];
    }),
  });

  let document: Recipe = finished.document;
  if (before.screensToBuild === true) {
    // A subscreen goes with the screen that opens it, the favourites a takeover makes one of among them.
    document = recipe.open({ ...document, activities: document.activities.map(({ screen: _, subscreens: _s, ...rest }) => rest) });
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
    original,
    rebuilt,
    before: behaviourOf(takeover, before, kept),
    after: behaviourOf(again, {}, kept),
    // Both read by the number each code spells, for a device chosen from the catalogue, whose codes a build sends as
    // the catalogue words them: a start's inputs are read by what reaching them sends.
    byNumber: [behaviourOf(takeover, before, kept, asNumber), behaviourOf(again, {}, kept, asNumber)] as const,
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

test('Logitech\'s compile of a Harmony One kept on its own codes, the device it switches neither way built with no power: built and taken over again the same codes and keys', needing(skipUnless('one_config'), slow()), () => {

  const { finished, listed, before, after } = keptAndBuilt('one_config', { name: 'Harmony One' }, { screensToBuild: true });

  // The device switched neither way, Kodi, is built with no power to switch, so the check lists nothing.
  assert.deepEqual(listed, []);

  assert.deepEqual(finished.devices.map((one) => [one.fromChosen, one.kept, one.notKept]), [
    ['none-chosen', 83, 0], ['none-chosen', 53, 0], ['none-chosen', 59, 0], ['none-chosen', 74, 0], ['none-chosen', 59, 0],
  ]);

  const { devices, keys, differ } = compared(before, after);
  assert.deepEqual(devices, [['Denon', true], ['PS3', true], ['TV', true], ['Kodi', true], ['KPN', true]]);
  assert.deepEqual([keys, differ], [220, []]);
  assert.deepEqual(after.steps, before.steps);

});

test('Logitech\'s compile of a Harmony One with two devices switched by no activity and holding no input, kept on their own codes: built with no variable, as the compile has none, and taken over again by the names its device list draws, with the same codes', needing(skipUnless('one_spare_20260830'), slow()), () => {

  // The KPN box and Kodi are on no activity's start and have no input, so Logitech's compile gives them no variable
  // and the device list alone names them; a build of ours gives them none either, `ComposeDevice.noPower`.
  const original = parse(payloadOf(require_('one_spare_20260830')));
  const unnamed = devices(original).filter((one) => one.variables.length === 0 && one.name !== undefined);
  assert.deepEqual(unnamed.map((one) => [one.name, one.source]), [['KPN', 'list'], ['Kodi', 'list']]);

  const { finished, listed, before, after } = keptAndBuilt('one_spare_20260830', { name: 'Harmony One' }, { screensToBuild: true });
  assert.deepEqual(listed, []);
  assert.equal(finished.devices.length, 6);
  const { devices: same } = compared(before, after);
  assert.deepEqual(same.filter(([name]) => name === 'KPN' || name === 'Kodi'), [['KPN', true], ['Kodi', true]]);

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
  // Left, only the tour the compile keeps, which a build from a document does not write; its Assistant at start is
  // stated, which one does.
  assert.deepEqual(finished.left, [
    { left: 'setting-not-stated', setting: 'welcomeTour' },
  ]);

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

test('Logitech\'s compile of a Harmony 700 kept on its own codes, the device it switches neither way built with no power, and three names shortened: built and taken over again the same codes and keys', needing(skipUnless('h700_config'), slow()), () => {

  const { finished, listed, before, after } = keptAndBuilt('h700_config', { name: 'Harmony 700' }, {
    names: { 'A/V Switch': 'AV', Receiver: 'Amp' },
    activityNames: { 'Play Audio Cassette': 'Cassette' },
    screensToBuild: true,
  });

  // The device switched neither way, the Roku, is built with no power to switch, so the check lists nothing.
  assert.deepEqual(listed, []);

  assert.deepEqual(finished.devices.map((one) => [one.fromChosen, one.kept, one.notKept]), [
    ['none-chosen', 30, 0], ['none-chosen', 111, 0], ['none-chosen', 65, 0], ['none-chosen', 52, 0],
    ['none-chosen', 10, 0], ['none-chosen', 82, 0],
  ]);

  const { devices, keys, differ } = compared(before, after);
  assert.deepEqual(devices, [['Roku', true], ['TV', true], ['Bluray', true], ['VCR', true], ['AV', true], ['Amp', true]]);
  assert.deepEqual([keys, differ], [126, []]);
  assert.deepEqual(after.steps, before.steps);

});

const H600 = { name: 'Harmony 600' } as const;

/**
 * The keys an owner's map states otherwise than its model's rules work them out, the person's choices, in the
 * document's order: every map is whole, so these are what a takeover states where a build would give another.
 */
function choicesOf(document: Recipe, owner: recipe.Owner, keys: readonly RecipeKey[] | undefined): RecipeKey[] {
  const worked = new Set(recipe.keys(document, owner)
    .flatMap((one) => one.presses.filter((press) => press.isDefault).map((press) => `${one.key}/${press.press}`)));
  return (keys ?? []).filter((key) => !worked.has(`${key.key}/${key.press ?? 'short'}`));
}

/** `document` with every press of an owner's map stating nothing given what the model's rules work out for it. */
function nothingWorkedOut(document: Recipe, owners: readonly recipe.Owner[]): Recipe {
  let out = document;
  for (const owner of owners) {
    const reset = recipe.resetKeys(out, owner).document;
    const pick = (now: readonly RecipeKey[] | undefined, worked: readonly RecipeKey[] | undefined) => (now ?? []).map((key) => ('nothing' in key.action
      ? worked?.find((one) => one.key === key.key && (one.press ?? 'short') === (key.press ?? 'short')) ?? key
      : key));
    out = {
      ...out,
      activities: out.activities.map((one, at) => ('activity' in owner && one.id === owner.activity ? { ...one, keys: pick(one.keys, reset.activities[at]!.keys) } : one)),
    };
  }
  return out;
}

test('Logitech\'s compile of a Harmony 600 taken over: each device\'s own keys and screen stated where a build gives another, and built and taken over again, every device mode key and screen entry sends the same', skipUnless('h600_before_empty'), () => {

  const { finished, document, deviceMode } = keptAndBuilt('h600_before_empty', H600, { screensToBuild: true });

  // Per device, the keys of its own map and the entries of its own screen the document states.
  assert.deepEqual(document.devices.map((one) => [one.name, choicesOf(document, { device: one.id! }, one.keys).length, one.screen?.length]), [
    ['TV', 3, 28], ['KPN', 6, 5], ['PS', 12, 23],
  ]);
  assert.deepEqual(finished.left.filter((one) => one.left.startsWith('device-key') || one.left.startsWith('device-screen')), []);
  assert.deepEqual(deviceModeSame(deviceMode), { keys: 98, keysSame: 98, entries: 56, entriesSame: 56 });

  // The control: with the devices' own keys worked out again and no screen of their own, the build gives its own.
  const control = keptAndBuilt('h600_before_empty', H600, {
    screensToBuild: true,
    without: (taken) => {
      const opened = recipe.open({ ...taken, devices: taken.devices.map(({ screen: _s, ...rest }) => rest) });
      return opened.devices.reduce((out, one) => recipe.resetKeys(out, { device: one.id! }).document, opened);
    },
  });
  assert.deepEqual(deviceModeSame(control.deviceMode), { keys: 104, keysSame: 87, entries: 106, entriesSame: 38 });

});

test('Logitech\'s compile of a Harmony 600 taken over: a key it leaves doing nothing that a build binds is stated as doing nothing, and built and taken over again, every activity key sends the same', skipUnless('h600_before_empty'), () => {

  const { document, before, after } = keptAndBuilt('h600_before_empty', H600, { screensToBuild: true });

  const nothing = (one: Recipe['activities'][number]) => choicesOf(document, { activity: one.id! }, one.keys).filter((key) => 'nothing' in key.action);
  assert.deepEqual(document.activities.map((one) => [one.name, nothing(one).length]), [
    ['PS3', 6], ['TV kijken', 0], ['Chromecast', 32],
  ]);
  assert.deepEqual(activityKeysSame(before, after), { keys: 74, same: 74 });

  // The control: without those keys the build binds them, 38 keys sending where the remote's sent nothing.
  const control = keptAndBuilt('h600_before_empty', H600, {
    screensToBuild: true,
    without: (taken) => {
      const opened = recipe.open(taken);
      return nothingWorkedOut(opened, opened.activities.map((one) => ({ activity: one.id! })));
    },
  });
  assert.deepEqual(activityKeysSame(control.before, control.after), { keys: 112, same: 74 });

});

/**
 * Which activity each activity key starts, side by side: `[key, before, after]` for every key either takeover puts an
 * activity on, `-` for none.
 */
function activityKeysSide(before: Behaviour, after: Behaviour): [string, string, string][] {
  return [...new Set([...before.activityKeys.keys(), ...after.activityKeys.keys()])]
    .sort()
    .map((key) => [key, before.activityKeys.get(key) ?? '-', after.activityKeys.get(key) ?? '-']);
}

test('Logitech\'s compile of a Harmony 650 taken over: each activity stated on the activity key the remote put it on where the type the takeover assumes would put it elsewhere, and built and taken over again every activity key starts the same activity', needing(skipUnless('h650_steps_config'), slow()), () => {

  const { document, before, after } = keptAndBuilt('h650_steps_config', { name: 'Harmony 650' });

  // With no device chosen every type is assumed as Listen to Music, so an activity the remote put on another key, or
  // on none ahead of the one on Listen to Music, is stated; the one the remote put there, and one behind it on none,
  // are not.
  assert.deepEqual(document.activities.map((one) => [one.name, one.type, one.activityKey]), [
    ['Kodi kijken', 'ListenToMusic', 'none'],
    ['Film kijken', 'ListenToMusic', 1],
    ['Plasma kijken', 'ListenToMusic', undefined],
    ['Muziek', 'ListenToMusic', 2],
    ['TV kijken', 'ListenToMusic', 0],
  ]);
  assert.deepEqual(activityKeysSide(before, after), [
    ['Listen to Music', 'Muziek', 'Muziek'],
    ['Watch TV', 'TV kijken', 'TV kijken'],
    ['Watch a Movie', 'Film kijken', 'Film kijken'],
  ]);

  // The control: without the keys stated, the first activity of the assumed type takes Listen to Music and the other
  // two keys start nothing.
  const control = keptAndBuilt('h650_steps_config', { name: 'Harmony 650' }, {
    without: (taken) => recipe.open({ ...taken, activities: taken.activities.map(({ activityKey: _, ...rest }) => rest) }),
  });
  assert.deepEqual(activityKeysSide(control.before, control.after), [
    ['Listen to Music', 'Muziek', 'Kodi kijken'],
    ['Watch TV', 'TV kijken', '-'],
    ['Watch a Movie', 'Film kijken', '-'],
  ]);

});

test('Logitech\'s compiles of a Harmony 600 and a 700 taken over: built and taken over again every activity key starts the same activity', needing(skipUnless('h600_config', 'h700_config'), slow()), () => {

  const h600 = keptAndBuilt('h600_config', { name: 'Harmony 600' }, { screensToBuild: true });
  assert.deepEqual(activityKeysSide(h600.before, h600.after), [
    ['Listen to Music', 'PS3', 'PS3'],
    ['Watch TV', 'TV kijken', 'TV kijken'],
    ['Watch a Movie', 'Chromecast', 'Chromecast'],
  ]);

  const h700 = keptAndBuilt('h700_config', { name: 'Harmony 700' }, {
    names: { 'A/V Switch': 'AV', Receiver: 'Amp' },
    activityNames: { 'Play Audio Cassette': 'Cassette' },
    screensToBuild: true,
  });
  assert.deepEqual(activityKeysSide(h700.before, h700.after), [
    ['Listen to Music', 'Cassette', 'Cassette'],
    ['Watch TV', 'Watch TV', 'Watch TV'],
    ['Watch a Movie', 'Watch Bluray', 'Watch Bluray'],
  ]);

});

const H350 = { name: 'Harmony 350', skin: 104 } as const;

test('Logitech\'s compile of a Harmony 350 kept on its own codes: each device on its key, its own map read, every code named by the key it sits on and a code two keys send named once and stated on the second, and built and taken over again the keys of every device\'s map send the same', skipUnless('h350_programmed_config'), () => {

  const { finished, document, before, after, deviceMode } = keptAndBuilt('h350_programmed_config', H350);

  // Every code kept, as many as each device's infrared group holds, and each device on the key it was on: the
  // television on the top left key's short press.
  assert.deepEqual(finished.devices.map((one) => [one.fromChosen, one.kept, one.notKept]), [
    ['none-chosen', 51, 0], ['none-chosen', 46, 0], ['none-chosen', 45, 0],
  ]);
  const groups = irGroups(parse(payloadOf(require_('h350_programmed_config')))) ?? [];
  assert.deepEqual(finished.devices.map((one) => one.kept), [0, 1, 2].map((group) => groups[group]?.addresses.length));
  // The document lists the box before the television, the order Watch TV switches them in, so a build switches them so.
  assert.deepEqual(document.devices.map((one) => [one.name, one.key]), [
    ['KPN', { place: 1, press: 'short' }], ['TV', { place: 0, press: 'short' }], ['PS', { place: 2, press: 'short' }],
  ]);
  // The family stores a code only where a key binds it, so of each device's distinct codes the build holds those its map
  // sends and no other: the television's fifth favourite key among them, which the document states, the box's
  // favourite channels, which the document states too and which send the one block copies of its digits, and the box's
  // two input codes, which Watch TV's input variable sends.
  assert.deepEqual([...before.codes].map(([name, codes]) => {
    const again = after.codes.get(name) ?? new Set<string>();
    return [codes.size, again.size, [...again].every((one) => codes.has(one))];
  }), [[51, 40, true], [45, 44, true], [45, 35, true]]);
  // The box's five favourite channels are stated, and none is said to be left out.
  assert.deepEqual(document.favourites?.map((one) => [one.device, one.channels.length]), [['KPN', 5]]);
  assert.deepEqual(finished.left.filter((one) => one.left === 'favourites-left-out'), []);

  // The box's Play and Pause keys send one code, which is named once, by the command the build lays on the Pause key,
  // and the Play key is stated sending it, so no code is held under two commands of the document. Each other key the
  // document states is one the build would lay otherwise by name: the television's volume and mute on all three maps,
  // routed by the devices' types, and the television's fifth favourite key, laid for a television type alone.
  const sharing = document.devices.map((device) => {
    const byCode = new Map<string, string[]>();
    for (const [name, command] of Object.entries(device.commands ?? {})) {
      const code = JSON.stringify(command.code);
      byCode.set(code, [...(byCode.get(code) ?? []), name]);
    }
    return [...byCode.values()].filter((names) => names.length > 1);
  });
  assert.deepEqual(sharing, [[], [], []]);
  const volume = (device: string) => ['VolumeMute', 'VolumeUp', 'VolumeDown'].map((key) => [key, { device, command: key }]);
  // By the keys' words, since a whole map states its keys in the order of the model's places.
  const byWord = (list: unknown[][]): unknown[][] => [...list].sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  const stated = document.devices.map((one) => byWord(choicesOf(document, { device: one.id! }, one.keys).map((key) => [key.key, key.action])));
  assert.deepEqual(stated, [
    byWord([volume('TV')[0]!, ['Play', { device: 'KPN', command: 'Pause' }], volume('TV')[1]!, volume('TV')[2]!]),
    // The television's own volume keys are what its map works out, its mute named by its kept code otherwise.
    byWord([volume('TV')[0]!, ['Favorite5', { device: 'TV', command: 'Favorite5' }]]),
    byWord(volume('TV')),
  ]);

  // A device's map is its device mode on this remote. A build's keys cannot be asked for on this family, so the document
  // states each key the build would lay otherwise by name: the television's volume and mute on every map, which a build
  // routes by the devices' types and a device kept on its own codes has none of; and the fifth favourite key of the
  // television, which the family lays a command on for a television alone. Every key sends the same, the document
  // stating otherwise than worked out the nine a type alone would not give.
  assert.deepEqual(deviceModeSame(deviceMode), { keys: 110, keysSame: 110, entries: 0, entriesSame: 0 });

  // The control: taken over without the command each key takes in device mode, a code is named by its role or its
  // place alone, the build lays fewer of them on a key by name, and so the document states more keys otherwise than
  // worked out, 15 where it stated 9, and every key still sends the same. Naming a code by the command the build lays on its
  // key is what leaves the document stating only what differs.
  const family = chooseByModel(H350).family;
  const control = keptAndBuilt('h350_programmed_config', H350, {
    takenOverIn: (run) => {
      const kept = Reflect.get(family, 'deviceModeKeys');
      assert.ok(Reflect.set(family, 'deviceModeKeys', []), 'the family lets its device map\'s keys be replaced');
      try {
        return run();
      } finally {
        Reflect.set(family, 'deviceModeKeys', kept);
      }
    },
  });
  assert.deepEqual(control.document.devices.map((one) => choicesOf(control.document, { device: one.id! }, one.keys).length), [6, 3, 6]);
  assert.deepEqual(deviceModeSame(control.deviceMode), { keys: 110, keysSame: 110, entries: 0, entriesSame: 0 });

});

/**
 * **Watch TV taken over on the Harmony 300 and 350**, the family's one activity, which no record holds: one list bound to
 * the key's press, read back by the family, `readWatchTv`, into the devices it switches in order, the input it puts each
 * on, the wait it keeps after a toggle and the device whose map it ends in, `TakeoverActivity.readByFamily`. Over every
 * compile of Logitech's the lab holds for the two models with a device, two for a Harmony 300, one of them of an older
 * generation of Logitech's compiler, and three for a Harmony 350, each kept on its own codes: the document states the
 * activity under the key's name and its kind, the end device changing the channels and the device the end map's
 * volume keys send to changing the volume; built and taken over again, Watch TV switches the same devices in the same
 * order with the same waits after them, puts them on the same inputs and ends in the same device's map.
 *
 * **What the build needed for it**, each measured here: a device kept on its own codes whose input the compile sent as a
 * copy holds the copy as its code, which the activity composer now carries as it stands, `recordAsCopy`, on the 350's
 * KPN of two compiles; and a television with one input reached by sending nothing, which the composer gives a variable
 * of one value as Logitech's compile does, on the factory 350's.
 *
 * **The controls**: the family's reader taken away, the takeover reads no activity and the document holds none, so
 * built and taken over again no start is compared at all; and the document's devices left in the remote's order, the
 * build switches them in that order, which on three of the five is not the order the compile switches them in.
 */
const WATCH_TV_COMPILES: readonly (readonly [string, RecipeModel])[] = [
  ['h300_programmed_config', { name: 'Harmony 300', skin: 79 }],
  ['h300_config', { name: 'Harmony 300', skin: 79 }],
  ['h350_programmed_config', H350],
  ['h350_three_devices_config', H350],
  ['h350_config', H350],
];

/** Watch TV as the family reads it off `c`, its devices by name, so that two files' groups need not agree. */
function watchTvOf(c: ReturnType<typeof parse>) {

  const names = new Map(devices(c).map((one) => [one.group, one.name]));

  return readWatchTv(c).map((one) => ({
    switches: one.switches.map((step) => [names.get(step.group), step.wait ?? null]),
    inputs: one.inputs.map((input) => [names.get(input.group), input.value]),
    endsIn: one.endsIn === undefined ? undefined : names.get(one.endsIn),
    unread: one.unread,
  }));

}

test('Logitech\'s compiles of a Harmony 300 and 350 kept on their own codes: Watch TV read off the list its key runs and stated, and built and taken over again it switches the same devices in the same order with the same waits, puts them on the same inputs and ends in the same map', skipUnless(...WATCH_TV_COMPILES.map(([image]) => image)), () => {

  const read: unknown[] = [];
  const stated: unknown[] = [];

  for (const [image, model] of WATCH_TV_COMPILES) {

    const { finished, document, original, rebuilt, before, after } = keptAndBuilt(image, model);

    // Nothing of it left out or assumed, and its start the same before and after, by the census's own reading.
    assert.deepEqual(finished.left.filter((one) => 'activity' in one), [], image);
    assert.deepEqual(startsSame(before, after), [1, 1], image);
    assert.deepEqual(watchTvOf(rebuilt), watchTvOf(original), image);

    read.push(watchTvOf(original).map((one) => [one.switches, one.inputs, one.endsIn]));
    stated.push(document.activities.map((one) => [one.name, one.type, one.devices.map((device) => [device.device, device.input, device.roles])]));

  }

  // What the compiles hold: each device switched by a toggle and a wait of the activity's own, or by its power
  // variable, which keeps its wait in the device's own list; the input each is put on, value 0 on every one; the map.
  assert.deepEqual(read, [
    [[[['KPN', 15], ['Panasonic_TV', 50]], [], 'KPN']],
    [[[['Panasonic_TX-29PS11P', 50], ['Sagem_ITAD-83_SD', 15]], [], 'Sagem_ITAD-83_SD']],
    [[[['KPN', 15], ['TV', null]], [['KPN', 0]], 'KPN']],
    [[[['KPN', 15], ['TV', null]], [['KPN', 0]], 'KPN']],
    [[[['TV', 170], ['Delta', 15]], [['TV', 0]], 'Delta']],
  ]);

  // What the document states: the activity by the key's name and kind, its devices in the order it switches them,
  // each kept device's input by its place, the end device changing the channels and the device the end map's volume
  // keys send to changing the volume, where that map sends the volume anywhere.
  assert.deepEqual(stated, [
    [['Watch TV', 'WatchTV', [['KPN', undefined, ['ChannelChanging']], ['Panasonic TV', undefined, []]]]],
    [['Watch TV', 'WatchTV', [['Panasonic TX-29PS11P', undefined, ['Volume']], ['Sagem ITAD-83 SD', undefined, ['ChannelChanging']]]]],
    [['Watch TV', 'WatchTV', [['KPN', 'Input 1', ['ChannelChanging']], ['TV', undefined, ['Volume']]]]],
    [['Watch TV', 'WatchTV', [['KPN', 'Input 1', ['ChannelChanging']], ['TV', undefined, ['Volume']]]]],
    [['Watch TV', 'WatchTV', [['TV', 'Input 1', ['Volume']], ['Delta', undefined, ['ChannelChanging']]]]],
  ]);

  // The control on the reading: the family's reader taken away, no activity is read, the document holds none and the
  // build binds nothing to Watch TV, so no start is there to compare.
  const family = chooseByModel(H350).family;
  const control = keptAndBuilt('h300_programmed_config', { name: 'Harmony 300', skin: 79 }, {
    takenOverIn: (run) => {
      const own = Reflect.get(family, 'ownActivities');
      assert.ok(Reflect.deleteProperty(family, 'ownActivities'), 'the family lets its activity reader be taken away');
      try {
        return run();
      } finally {
        Reflect.set(family, 'ownActivities', own);
      }
    },
  });
  assert.deepEqual(control.document.activities, []);
  assert.deepEqual(startsSame(control.before, control.after), [0, 0]);
  assert.deepEqual(watchTvOf(control.rebuilt), []);

  // The control on the order: the document's devices left in the remote's order, by their keys, the build switches the
  // television first on three of the five, where the compile switches it after the box.
  let reordered = 0;
  for (const [image, model] of WATCH_TV_COMPILES) {
    const flag = Reflect.get(family, 'switchesInDeviceOrder');
    assert.ok(Reflect.deleteProperty(family, 'switchesInDeviceOrder'), 'the family lets its order be taken away');
    try {
      const { before, after } = keptAndBuilt(image, model);
      if (startsSame(before, after)[0] === 0) reordered += 1;
    } finally {
      Reflect.set(family, 'switchesInDeviceOrder', flag);
    }
  }
  assert.equal(reordered, 3);

});

/**
 * **The Input key of the device on the TV key**, which every other device's map borrows on this family: the family names
 * the code the TV mode device's own Input key sends by the command its build lays there, `Family.deviceOwnKeys`, so the
 * build lays it on that device's map again and every other map borrows it, and the document states the television's
 * own Input key as its `InputNext`, which a build lays there, and the other two maps' as sending it, every map whole.
 * On this compile the television sends a code of its own on the Input key and the other two devices' maps send that code. The control:
 * taken over with the family naming no command on the key, the code is named by its place, and the document has to
 * state the television's own Input key too, as sending that code, so the three Input keys still come back. The volume
 * and mute one other map borrows from the television, three keys, which a build routes by the devices' types, are
 * stated in the document as that map's, so every key sends the same.
 */
/** The Input key's scan on the Harmony 300 and 350, `reference/remotes/harmony-350/keys.md`. */
const INPUT_SCAN = 35;

test('Logitech\'s compile of a Harmony 350 kept on its own codes: the Input key of the device on the TV key is named by the command the family lays there, and built and taken over again every device\'s Input key sends the same', skipUnless('h350_config'), () => {

  const input = (deviceMode: readonly [Map<string, DeviceMode>, Map<string, DeviceMode>]) => deviceMode.map((modes) =>
    [...modes.values()].map((mode) => mode.keys.get(EVENT_PRESS | INPUT_SCAN) !== undefined));

  const { document, deviceMode } = keptAndBuilt('h350_config', H350);
  assert.ok(document.devices[0]!.commands?.['InputNext'] !== undefined, 'the television\'s Input code is named InputNext');
  assert.deepEqual(input(deviceMode), [[true, true, true], [true, true, true]]);
  assert.deepEqual(deviceModeSame(deviceMode), { keys: 111, keysSame: 111, entries: 0, entriesSame: 0 });

  // The control: the family's own maps read with no command named on any key.
  const family = chooseByModel(H350).family;
  const control = keptAndBuilt('h350_config', H350, {
    takenOverIn: (run) => {
      const own = Reflect.get(family, 'deviceOwnKeys') as NonNullable<Family['deviceOwnKeys']>;
      assert.ok(Reflect.set(family, 'deviceOwnKeys', (c: Parameters<typeof own>[0], group: number) =>
        own(c, group)?.map(({ scan, list }) => ({ scan, list }))), 'the family lets its own map reader be replaced');
      try {
        return run();
      } finally {
        Reflect.set(family, 'deviceOwnKeys', own);
      }
    },
  });
  // Every map states its Input key, whole: the television's own and the two that borrow it, each its InputNext.
  const inputKeys = (one: Recipe) => one.devices.map((device) => (device.keys ?? []).filter((key) => key.key === 'Input').map((key) => key.action));
  assert.deepEqual(inputKeys(document), [[{ device: 'TV', command: 'InputNext' }], [{ device: 'TV', command: 'InputNext' }], [{ device: 'TV', command: 'InputNext' }]]);
  assert.deepEqual(inputKeys(control.document), [[{ device: 'TV', command: 'Input' }], [{ device: 'TV', command: 'Input' }], [{ device: 'TV', command: 'Input' }]]);
  assert.deepEqual(input(control.deviceMode), [[true, true, true], [true, true, true]]);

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

/** A device of the lab's sample of the infrared archive, by its entry, as a person would choose it. */
async function sampleDevice(entry: string): Promise<CarriedDevice> {
  const [manufacturer, model] = entry.split('/') as [string, string];
  return fetchDevice([archiveSourceAt(IR_ARCHIVE_SAMPLE as string)], { source: 'archive', entry, manufacturer, model, match: 1 });
}

/** The document's device of that name with its power and inputs taken out, as a build of the catalogue's alone sees it. */
function withoutDriving(document: Recipe, name: string): Recipe {
  return recipe.open({
    ...document,
    devices: document.devices.map((one) => {
      if (one.name !== name) return one;
      const { power: _p, inputs: _i, ...rest } = one;
      return rest;
    }),
    activities: document.activities.map((one) => ({ ...one, devices: one.devices.map(({ input: _i, ...rest }) => rest) })),
  });
}

test('Logitech\'s compile of a Harmony 600 taken over with its television chosen as its catalogue device, whose inputs the compile numbers in another order: the document states the inputs as the remote moves them, each named by the catalogue input reached the same way where one is, and built and taken over again every start puts its devices on the same inputs', needing(skipUnless('h600_before_empty'), skipWithoutIrArchiveSample()), async () => {

  const chosen = { TV: await sampleDevice('Panasonic/TX-P42GT30E') };
  const { finished, document, byNumber } = keptAndBuilt('h600_before_empty', H600, { screensToBuild: true, chosen });

  const tv = document.devices.find((one) => one.name === 'TV')!;
  assert.deepEqual(tv.power, undefined);
  // Eight by the catalogue input that sets the same state values; the four that set the tuner state in a pairing no
  // catalogue input has as `Input` and their place, since a catalogue name would say they are an input they are not.
  assert.deepEqual(tv.inputs?.list?.map((one) => one.name), [
    'AV 1', 'AV 2', 'Component', 'HDMI 1', 'HDMI 2', 'HDMI 3', 'HDMI 4', 'Input 8', 'Input 9', 'Input 10', 'Input 11', 'SD Card/USB',
  ]);
  assert.deepEqual(finished.left.filter((one) => one.left.endsWith('-stated')), []);
  assert.deepEqual(startsSame(...byNumber), [3, 3]);

  // The control: with the catalogue's inputs alone, the starts put the television on other inputs.
  const control = keptAndBuilt('h600_before_empty', H600, { screensToBuild: true, chosen, without: (taken) => withoutDriving(taken, 'TV') });
  assert.deepEqual(startsSame(...control.byNumber), [0, 3]);

});

test('Logitech\'s compile of a Harmony 600 taken over with a device the compile keeps no input for chosen as a catalogue device that moves between its inputs by lists no compile shows: the document states an empty list, and the build composes the device with none, where the catalogue\'s alone is refused', needing(skipUnless('h600_before_empty'), skipWithoutIrArchiveSample()), async () => {

  const chosen = { PS: await sampleDevice('Philips/65OLED865_12') };
  const { document, before, after } = keptAndBuilt('h600_before_empty', H600, { screensToBuild: true, chosen });

  assert.deepEqual(document.devices.find((one) => one.name === 'PS')!.inputs, { list: [] });
  assert.deepEqual(startsSame(before, after), [3, 3]);

  // The control: the catalogue's inputs alone, a start, finish and previous list around a change, are refused.
  assert.throws(() => keptAndBuilt('h600_before_empty', H600, {
    screensToBuild: true,
    chosen,
    without: (taken) => withoutDriving(taken, 'PS'),
  }), /the inputs state a start list, which no compile shows/);

});

/**
 * **A device kept on its own codes takes its favourite channels' digits from the number sender they go through**: on a
 * Harmony 350 compile of Logitech's whose KPN holds five favourite channels and binds no digit on a key of its map, its
 * codes are named by no key, so the favourites' check, which asks the device for a command per digit, found none and
 * the document did not build. The compile's number sender calls a list for every digit, whichever digits the channels
 * hold, so each code it sends for a digit is named by that digit, `TakeoverDevice.digits`.
 */
test('Logitech\'s compile of a Harmony 350 whose KPN, kept on its own codes, holds favourite channels and binds no digit on its map: each code its favourites\' number sender sends for a digit is named by that digit, so the document builds and built and taken over again every favourite key sends the same', needing(skipUnless('h350_stepped_config')), () => {

  const { document, deviceMode } = keptAndBuilt('h350_stepped_config', H350);

  const kpn = document.devices.find((one) => one.name === 'KPN')!;
  const digits = Array.from({ length: 10 }, (_, digit) => String(digit));
  assert.deepEqual(digits.filter((digit) => kpn.commands?.[digit] === undefined), []);
  assert.deepEqual(document.favourites, [{ device: 'KPN', channels: ['1', '2', '3', '666', '07'] }]);

  // Every favourite key on the same key sending the same digit codes, by the number each code spells.
  const [before, after] = deviceMode.map((modes) => [...modes.get('KPN')!.favourites]);
  assert.equal(before!.length, 5);
  assert.deepEqual(after, before);

  // The digits named, which the KPN's map binds on no key, are stated doing nothing there, so every key of every map
  // sends the same.
  assert.deepEqual(deviceModeSame(deviceMode), { keys: 229, keysSame: 229, entries: 0, entriesSame: 0 });

});

/**
 * **A device the configuration keeps one input for, reached by sending nothing, is put on no input of a device chosen
 * that lists others**: the factory compile of a Harmony 350 keeps one input value for its television, which Watch TV
 * writes and nothing sends; the Philips 55POS9002 lists twelve, the first, Satellite, reached by five steps. Named at
 * its place, a build would send those five steps where the remote sends nothing. Named none, the build sends nothing,
 * and the start, held by what reaching each input sends, is the remote's.
 */
test('Logitech\'s factory compile of a Harmony 350 taken over with its television chosen as a catalogue device listing twelve inputs, where the compile keeps one that sends nothing: the document puts the television on no input, and built and taken over again Watch TV sends what the compile does, where the input at that place would send five steps', needing(skipUnless('h350_config'), skipWithoutIrArchiveSample()), async () => {

  const chosen = { TV: await sampleDevice('Philips/55POS9002') };
  const { finished, document, before, after } = keptAndBuilt('h350_config', H350, { chosen });

  // An activity names its devices by their names.
  const watch = document.activities.find((one) => one.name === 'Watch TV')!;
  assert.deepEqual(watch.devices.map((one) => [one.device, one.input]), [['TV', undefined], ['Delta', undefined]]);
  assert.deepEqual(finished.left.filter((one) => one.left.startsWith('input-')), []);
  assert.deepEqual(startsSame(before, after), [1, 1]);

  // The control: on the input at the compile's place, the catalogue's first, the build sends its five steps, and the
  // start held by what it sends differs from the remote's.
  const control = keptAndBuilt('h350_config', H350, {
    chosen,
    without: (taken) => recipe.open({
      ...taken,
      activities: taken.activities.map((one) => ({
        ...one,
        devices: one.devices.map((device) => (device.device === 'TV' ? { ...device, input: 'Satellite' } : device)),
      })),
    }),
  });
  assert.deepEqual(startsSame(control.before, control.after), [0, 1]);

});

test('Logitech\'s compile of a Harmony 700 taken over with its Blu-ray player chosen as a catalogue device that switches it by one toggle, where the remote switches it by two codes: the document states the remote\'s two, and built and taken over again every start switches the same', needing(skipUnless('h700_config'), skipWithoutIrArchiveSample(), slow()), async () => {

  const chosen = { Bluray: await sampleDevice('LG/bp520') };
  const names = { names: { 'A/V Switch': 'AV', Receiver: 'Amp' }, activityNames: { 'Play Audio Cassette': 'Cassette' } };
  const { finished, document, before, after } = keptAndBuilt('h700_config', { name: 'Harmony 700' }, { ...names, screensToBuild: true, chosen });

  assert.deepEqual(document.devices.find((one) => one.name === 'Bluray')!.power, {
    type: 'discrete', on: [{ kind: 'send', command: 'PwrOn' }], off: [{ kind: 'send', command: 'PwrOff' }],
  });
  assert.deepEqual(finished.left.filter((one) => one.left.endsWith('-stated')), []);
  assert.deepEqual(startsSame(before, after), [5, 5]);

  // The control: switched by the catalogue's toggle, the starts that switch the player differ.
  const control = keptAndBuilt('h700_config', { name: 'Harmony 700' }, {
    ...names, screensToBuild: true, chosen, without: (taken) => withoutDriving(taken, 'Bluray'),
  });
  assert.deepEqual(startsSame(control.before, control.after), [0, 5]);

});

/**
 * **A device chosen is moved between its inputs by the codes the remote sends, where a compile waits for the device's
 * connected app before one of them**: Logitech's compile of a Harmony 600 puts its Sony television on each of eleven
 * inputs by codes of its own, in an order of its own, and before the one input its service marks as an app, Netflix, it
 * waits up to 45 seconds while the television's own timer says the app is starting, a wait the reading gives as plain
 * pauses around a write of a mark the device's power starts the timer for, `OnlinePower`. Neither the catalogue nor a
 * document states that wait, so the takeover reported the whole inputs as not stated and the build moved the
 * television as the catalogue's KDL-32W705B states, its inputs in the archive's order, so both starts put it on another
 * input than the remote did. The takeover now states the inputs as the compile sends them with the app's wait left out,
 * and says so, `input-wait-not-stated`.
 *
 * **What the wait is, read in this compile**: the Netflix move of the television's input variable calls a list that
 * tests the mark, `0x71` on its variable, then the waits, 452 tenths in seven, the write of the mark and a wait of one
 * tenth, and after that list the one sending the input's code. Over the 175 distinct containers the lab held, 29
 * devices keep a variable of their own that no transition moves, `OnlinePower` on every one, and each is set by exactly
 * one move, of the input, after waits of 302 or 452 tenths and before a wait of one, `withoutAppWait` in
 * `takenover.ts`. Checked first: `reference/config-format/state.md`, the timer that writes the mark, and
 * `compose/inputs.ts`, which says the archive drops the service's online mark, so no build composes the wait.
 */
test('Logitech\'s compile of a Harmony 600 taken over with its Sony television chosen from the catalogue, whose app input the compile waits for: the document states the inputs as the remote sends them, says the app\'s wait is left out, and built and taken over again every start puts the television on the same input', needing(skipUnless('calibration_h600'), skipWithoutIrArchiveSample()), async () => {

  const chosen = { 'Sony TV': await sampleDevice('Sony/KDL-32W705B') };
  const { finished, document, byNumber } = keptAndBuilt('calibration_h600', H600, { screensToBuild: true, chosen });
  const sony = finished.devices.find((one) => one.fromChosen !== 'none-chosen')!.device;

  // Said once: the app's wait, and nothing about the inputs as a whole.
  assert.deepEqual(finished.left.filter((one) => 'device' in one && one.device === sony && /input/.test(one.left)), [
    { left: 'input-wait-not-stated', device: sony },
  ]);

  // Eleven inputs, each by the codes the remote sends; the app's input its code alone, and no state for the mark.
  const tv = document.devices.find((one) => one.name === 'Sony TV')!;
  assert.equal(tv.inputs?.list?.length, 11);
  assert.deepEqual(tv.inputs?.list?.filter((one) => (one.commands ?? []).length === 1).map((one) => one.commands), [
    [{ kind: 'send', command: 'Netflix' }],
  ]);
  assert.equal(tv.states, undefined);
  assert.deepEqual(startsSame(...byNumber), [2, 2]);

  // The control: moved as the catalogue's entry states, both starts put the television on another input.
  const control = keptAndBuilt('calibration_h600', H600, { screensToBuild: true, chosen, without: (taken) => withoutDriving(taken, 'Sony TV') });
  assert.deepEqual(startsSame(...control.byNumber), [0, 2]);

});

/**
 * **A device chosen whose catalogue entry steps through its inputs, where the remote reaches each by codes of its own**:
 * Logitech's compile of a Harmony 700 puts its video recorder on each of three inputs by two codes and then its input
 * key as often as it takes, each move from wherever it was. A document states a device's inputs member by member over
 * the catalogue's, so the stated list stood beside the entry's stepping, which no compile shows and the composer
 * refuses, and the takeover reported the inputs as not stated; the census's catalogue choice, a Panasonic PV-9450-K that
 * steps through two inputs, then put the recorder on its input by the input key alone. The takeover now states that the
 * inputs do not step, an empty `next`, which stands over the catalogue's.
 *
 * The device chosen here is the lab sample's Sony RDR-GXD500, a recorder that steps through five inputs by its input
 * key, since the sample holds no Panasonic recorder: none of its codes is the remote's, so each is kept, and what is
 * held is how the inputs are stated over an entry that steps.
 */
test('Logitech\'s compile of a Harmony 700 taken over with its video recorder chosen as a catalogue device that steps through its inputs, where the remote reaches each by codes of its own: the document states the inputs as the remote sends them and that they do not step, and built and taken over again every start puts the recorder on the same input', needing(skipUnless('h700_config'), skipWithoutIrArchiveSample(), slow()), async () => {

  const chosen = { VCR: await sampleDevice('Sony/RDR-GXD500') };
  const names = { names: { 'A/V Switch': 'AV', Receiver: 'Amp' }, activityNames: { 'Play Audio Cassette': 'Cassette' } };
  const { finished, document, before, after } = keptAndBuilt('h700_config', { name: 'Harmony 700' }, { ...names, screensToBuild: true, chosen });

  assert.deepEqual(finished.left.filter((one) => one.left === 'inputs-not-stated'), []);
  const vcr = document.devices.find((one) => one.name === 'VCR')!;
  assert.deepEqual(vcr.inputs?.next, []);
  assert.deepEqual(vcr.inputs?.list?.map((one) => (one.commands ?? []).length), [2, 3, 4]);
  assert.deepEqual(startsSame(before, after), [5, 5]);

});

/**
 * **A power command's pad sends the command alone where a document states the device's power steps**, `padPower` in
 * `composecatalogue.ts`: Logitech's compiles send the plain command on a device mode's power key, and compiles of two
 * Harmony 700s whose devices are switched on by their power command and one more send it alone on the command's pad
 * and on an activity's entry naming it, where running the power action there would send both.
 *
 * **What the compiles showed.** Three Harmony 700 compiles of Logitech's, two of them of one remote, each taken over
 * and read by the takeover's reader of a device's power lists, its own screen and an activity's screen: on two devices,
 * a video recorder switched on by its power toggle and then its TV/VCR command, and a television by its power on and
 * then its TV command, the device's power on list calls two send lists, and the screen entry of each of the two
 * commands, and an activity's entry naming the first, calls that command's own send list alone. This test holds the
 * build to the same: a document stating such steps switches the device on by both and its pad sends the one.
 */
test('a device whose power on a document states as two commands is switched on by both, while its power command\'s pad sends that command alone', () => {

  const reference = recipe.open(JSON.parse(readFileSync(new URL('../references/h650-test.json', import.meta.url), 'utf8')) as Recipe);
  const stated = recipe.open({
    ...reference,
    devices: reference.devices.map((one) => (one.name !== 'LG TV' ? one : {
      ...one,
      power: { on: [{ kind: 'send', command: 'PowerOn' }, { kind: 'send', command: 'InputHdmi1' }] },
    })),
  });

  /** The LG television of a build of the document: how many codes its power on sends, and its PowerOn entry. */
  const television = (document: Recipe) => {
    const built = buildFromRecipe(document, { builtAt: BUILT_AT }) as { bytes: Uint8Array };
    const c = parse(built.bytes);
    const again = beginTakeover(c);
    const device = again.devices.find((one) => one.name === 'LG TV')!;
    const mode = deviceModeOf(c, again, {}, new Set(['LG TV']), asNumber).get('LG TV')!;
    const entry = mode.screen.find(([label]) => label === 'Power On')!;
    return [device.power.on.length, (JSON.parse(entry[1]) as unknown[]).length];
  };

  // Switched on by both, its pad sending one; the control, the catalogue's one step, switched on by one.
  assert.deepEqual(television(stated), [2, 1]);
  assert.deepEqual(television(reference), [1, 1]);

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

/**
 * **Two codes a receiver reads as one**, the census's `receivedAlike`: a frame of a pulse distance family, a lead in
 * and 32 bits, read with one number. Sent with its durations a twentieth longer, or with two frames to a press where
 * the other sends one, or with a held run the other lacks, it is received alike, and what still differs is said; sent
 * with its durations two fifths longer, past `RECEIVER_TOLERANCE`, on another carrier, or as another number, it is not.
 * And two sides differing in such codes alone are alike, `alikeButCodes`, where a pause between them is not.
 */
test('two codes of one family and number within a receiver\'s tolerance are received alike, and what still differs between them is said', () => {

  const frame = (value: number, scale = 1): number[] => {
    const at = (us: number) => Math.round(us * scale);
    const bits = Array.from({ length: 32 }, (_, k) => ((value >>> (31 - k)) & 1) === 1);
    return [at(9000), at(4500), ...bits.flatMap((one) => [at(560), at(one ? 1690 : 560)]), at(560), 40000];
  };
  const code = (learned: number[], extra: Partial<RecipeLearnedCode> = {}): RecipeLearnedCode =>
    ({ learned, periodNs: 26316, ...extra });
  const base = code(frame(0x20df10ef));

  assert.deepEqual(receivedAlike(base, base), []);
  assert.deepEqual(receivedAlike(base, code(frame(0x20df10ef, 1.05))), ['first frame durations']);
  assert.deepEqual(receivedAlike(base, code([...frame(0x20df10ef), ...frame(0x20df10ef)])), ['frames per press']);
  assert.deepEqual(receivedAlike(base, code(frame(0x20df10ef), { held: frame(0x20df10ef) })), ['held run']);
  assert.deepEqual(receivedAlike(base, code(frame(0x20df10ef), { periodNs: 26800 })), ['carrier']);

  assert.equal(receivedAlike(base, code(frame(0x20df10ef, 1.4))), undefined);
  assert.equal(receivedAlike(base, code(frame(0x20df10ef), { periodNs: 30000 })), undefined);
  assert.equal(receivedAlike(base, code(frame(0x20df906f))), undefined);

  const sends = (one: RecipeLearnedCode, pause?: number) =>
    JSON.stringify([{ device: 'Television', code: one }, ...(pause === undefined ? [] : [{ pause }])]);
  assert.deepEqual(alikeButCodes(sends(base), sends(code(frame(0x20df10ef, 1.05)))), ['first frame durations']);
  assert.equal(alikeButCodes(sends(base, 3), sends(code(frame(0x20df10ef, 1.05)), 4)), undefined);

});
