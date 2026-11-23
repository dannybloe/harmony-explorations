/**
 * **A setup taken over on the codes its remote stored, built, and taken over again**, `beginTakeover`,
 * `finishTakeover` and `buildFromRecipe`, requirement R83, decision 51: a code a device chosen does not send, and every
 * code of a device with none chosen, is kept in the document as the runs its record holds, `RecipeLearnedCode`, and a
 * build writes it back as those runs.
 *
 * **Over what.** Logitech's own compiles in the lab, taken over with no device chosen at all, so every device of the
 * remote is kept on its own codes: one per compiled family a release builds, the Harmony 650's test setup with its
 * extra steps, and in the slow tier a Harmony One's, a 600's and a 700's. Each is built from the document and the
 * configuration built is taken over again; the two takeovers are held side by side, device by device and key by key,
 * every code as the runs it was kept as.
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
  type Recipe, type RecipeModel, type Takeover, type TakeoverStep,
} from '../../src/node.ts';
import { learnedRawOf } from '../../src/families/harmony-touch/archivedevice.ts';

const BUILT_AT = '2026-11-20T09:00:00';

/** Why a compiled build refuses a device the configuration switches neither on nor off, in the composer's words. */
const NO_POWER = 'the catalogue states the power as none, and no compile here shows how a device without a power action is composed';
const ACCOUNT = JSON.parse(readFileSync(new URL('../references/john-doe-account.json', import.meta.url), 'utf8')) as never;

/** What is changed before a build, and why each is in the header. */
interface Before {
  /** Device names the build cannot draw, by the remote's name. */
  readonly names?: Readonly<Record<string, string>>;
  /** Activity names likewise. */
  readonly activityNames?: Readonly<Record<string, string>>;
  /** Devices taken out of the document, by name. */
  readonly remove?: readonly string[];
  /** Whether the activities' screens are left to the build. */
  readonly screensToBuild?: boolean;
}

/** One takeover as compared: per device its distinct codes, per activity each key's and step's sends, and its screen. */
interface Read {
  readonly codes: Map<string, Set<string>>;
  readonly keys: Map<string, Map<string, string>>;
  readonly steps: Map<string, string>;
  readonly screens: Map<string, string>;
}

/** A takeover read as `Read`, every name renamed as the document renames it, only what reaches a device of `kept`. */
function readOf(takeover: Takeover, before: Before, kept: ReadonlySet<string>): Read {

  const device = (index: number | undefined) => {
    const name = index === undefined ? undefined : takeover.devices[index]?.name;
    return name === undefined ? undefined : before.names?.[name] ?? name;
  };
  const activity = (name: string | undefined) => (name === undefined ? '' : before.activityNames?.[name] ?? name);
  const sent = (steps: readonly TakeoverStep[]): string | undefined => {
    const out = [];
    for (const step of steps) {
      if ('pause' in step) {
        out.push({ pause: step.pause });
        continue;
      }
      const name = device(step.device);
      if (name === undefined || !kept.has(name) || step.code === undefined) return undefined;
      out.push({ device: name, code: takeover.devices[step.device!]!.stored[step.code]!.kept });
    }
    return JSON.stringify(out);
  };

  const codes = new Map<string, Set<string>>();
  for (const one of takeover.devices) {
    const name = device(one.index);
    if (name !== undefined && kept.has(name)) codes.set(name, new Set(one.stored.map((code) => JSON.stringify(code.kept))));
  }

  const keys = new Map<string, Map<string, string>>();
  const steps = new Map<string, string>();
  const screens = new Map<string, string>();
  for (const one of takeover.activities) {
    const words = new Map<string, string>();
    for (const key of one.keys) {
      const sends = sent(key.steps);
      if (key.key !== undefined && sends !== undefined) words.set(key.key, sends);
    }
    keys.set(activity(one.name), words);
    const [start, end] = [one.start, one.end].map((read) => (read === 'not-read' ? read : sent(read)));
    steps.set(activity(one.name), JSON.stringify([start, end]));
    if (typeof one.screen !== 'string') {
      screens.set(activity(one.name), JSON.stringify(one.screen.map((entry) => [entry.label, sent(entry.steps)])));
    }
  }

  return { codes, keys, steps, screens };

}

/**
 * **The lab compile `image` taken over with no device chosen, built for `model`, and taken over again**: the counts
 * of the first takeover's finish, and both takeovers read side by side.
 */
function keptAndBuilt(image: string, model: RecipeModel, before: Before = {}) {

  const takeover = beginTakeover(parse(payloadOf(require_(image))));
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

  assert.deepEqual(recipe.check(document), []);
  const built = buildFromRecipe(document, { builtAt: BUILT_AT });
  assert.equal(built.kind, 'configuration');
  const again = beginTakeover(parse((built as { bytes: Uint8Array }).bytes));

  const kept = new Set(document.devices.map((one) => one.name));

  return {
    finished,
    listed,
    document,
    before: readOf(takeover, before, kept),
    after: readOf(again, {}, kept),
  };

}

/**
 * The two takeovers held side by side: for each device of the document how many codes it held before and after, and
 * whether its distinct codes are the same set; how many keys were compared, and those that differ.
 */
function compared(before: Read, after: Read) {

  const devices = [...before.codes].map(([name, codes]) => {
    const again = after.codes.get(name) ?? new Set<string>();
    const same = codes.size === again.size && [...codes].every((one) => again.has(one));
    return [name, same];
  });

  let keys = 0;
  const differ: string[] = [];
  for (const [activity, words] of before.keys) {
    for (const [word, sends] of words) {
      keys += 1;
      if (after.keys.get(activity)?.get(word) !== sends) differ.push(`${activity} ${word}`);
    }
  }

  return { devices, keys, differ };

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
