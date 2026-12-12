/**
 * **A learned command with a standard name lands on its usual key by its device's role**, on the Harmony 650: a
 * code a learn kept, given to a device's command through the toolkit, is sent from the key that command's name belongs
 * to, in device mode and in every activity whose roles give that device the key, with nobody mapping it by hand.
 *
 * **What that means for a person**, `reference/how-a-harmony-works.md`: device mode and each activity map the whole
 * keypad, and an activity's keys follow its devices' roles, the volume keys the volume device's own keys and the rest
 * the channel changing device's, `reference/architectures/harmony-600-650-700/compiler.md`. So a person who learns the
 * box's Channel Up off its own remote and keeps it as the box's ChannelUp expects Channel Up to send it, in the box's
 * device mode and in every activity where the box changes the channels. Two cases, both here:
 *
 * * **a name the device's definition has**, ChannelUp of the KPN box, its code replaced by the learned one;
 * * **a name the definition lacks**, SkipForward, which the KPN's definition does not hold, added with a learned code.
 *
 * **No code was written for this**: it measured as already built. The toolkit's maps answer a device's default map from
 * its commands, the definition's and those a document adds with a code of their own, `catalogueDeviceCommands` and
 * `learnedCodesOf`; the build lays a device out by the same layout over the same names, `composeCatalogueDevice`; and an
 * activity's keys are the rule over its devices' own maps, `activityKeysOfDevices`, which names a command and never a
 * code. So a learned code reaches every key its command's name reaches, and these tests hold that it does.
 *
 * **The captures**, copied here as numbers, each the first frame of a code the bench Harmony 650 on 0.2 kept off the
 * KPN box's own remote, a 56291 hertz code no reader of the codec names, two learns of each agreeing: the box's
 * Channel Up, kept by the lab's `reads/20261201T122219Z-h650-learn-run.json`,
 * and the box's Mute, kept by `reads/20261201T101603Z-h650-learn-run.json`. Two captures so that each key's read back
 * names its own record: SkipForward is given the Mute's capture here, a test's choice; the bench document gives it the
 * Channel Up's, so that the box shows it.
 *
 * **What is claimed**, on the Harmony 650 test setup of the references, `h650-test`, where the KPN holds the channel
 * changing role in two activities, TV kijken and Plasma kijken, and in no other, with three changes made through the
 * toolkit: the KPN's ChannelUp given the Channel Up capture, a SkipForward added to the KPN with the Mute capture, and
 * TV kijken's Channel Up set explicitly to the LG TV's Mute. Built without our record and read back by the takeover,
 * `beginTakeover`, which reads the build's bytes on its own and not the builder's plan:
 *
 * 1. **The toolkit's answer, before anything is built**, `recipe.key`: device mode's Channel Up and Skip keys, Plasma
 *    kijken's Channel Up, and the Skip of both activities are the KPN's ChannelUp and SkipForward as defaults; TV
 *    kijken's Channel Up is the LG TV's Mute, stated.
 * 2. **Device mode's Channel Up and Skip keys each send one code, the KPN's, a learned record playing its capture**: the
 *    takeover reads each back as the code `codeOfCapture` made, its learned run and carrier and no number, the two at two
 *    places of the KPN's group.
 * 3. **Every activity where the KPN changes the channels sends the same**: Plasma kijken's Channel Up and Skip, and TV
 *    kijken's Skip, each one step to the very place device mode's key reaches.
 * 4. **An explicit key setting of an activity is left as it is**: TV kijken's Channel Up sends the LG TV's Mute, its
 *    definition's `20DF906F`, and nothing of the KPN's.
 * 5. **No other activity sends either learned record**: Film kijken, Muziek and Kodi kijken, which hold no KPN, send
 *    nothing of the KPN's from any key.
 * 6. **The control**, in the slow tier since it builds the reference as it is: there device mode's Channel Up and the
 *    Channel Up of both activities send the KPN definition's ChannelUp, the number its keycode states, `20FF00FF`, and
 *    the Skip key sends nothing in device mode or either activity. So the keys reach the learned records because of the
 *    learned commands. And a build that laid out only the definition's commands fails claims 2 and 3: run once with the
 *    commands a document adds dropped from the device's layout in `composeCatalogueDevice`, device mode's Skip and both
 *    activities' Skip sent nothing and both tests failed, while the toolkit's answer, claim 1, still passed.
 *
 * **What would falsify it**: a learned key reaching a record that does not play its capture, or none; an activity where
 * the KPN changes the channels sending something else, or the definition's code; TV kijken's stated Channel Up giving
 * way to the learned code.
 *
 * **What is not claimed**: that the remote sends the codes from these keys or that the box obeys them, which is a bench
 * run; how the record plays, `learnedcode.test.ts`; a learned code on the volume keys,
 * which take the volume device's own keys by the same rule and were not built here.
 *
 * **Sources checked first**: `reference/how-a-harmony-works.md`, the architecture's `compiler.md` for the role rule,
 * the unit's test notes from the learns on, `learnedcode.test.ts` whose reading of a takeover this follows, and the
 * learned Channel Up's bench test. Logitech's client was not consulted: the question is what our build lays out.
 *
 * **Which architectures**: the build of the Harmony 600, 650 and 700's family, run on the 650's reference alone.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

import { slow } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import {
  beginTakeover,
  parse,
  recipe,
  type Container,
  type TakeoverDevice,
  type TakeoverKey,
  type TakeoverStep,
} from '../../../src/node.ts';
import { pulsesOfRun } from '../../../src/recipe/recipe.ts';
import { builtConfiguration } from '../../references/built.ts';
import { referenceBuilt } from '../../references/shared.ts';

const REFERENCES = new URL('../../references/', import.meta.url);
const BUILT_AT = '2026-12-01T12:00:00';

/** The KPN box's Channel Up as the 650 kept it, its first frame, which ends at the first pause over 20 milliseconds. */
const CHANNEL_UP = {
  carrierHz: 56291,
  periodUs: 17.764705882352942,
  edges: 18,
  durations: [
    308, 651, 627, 651, 308, 331, 627, 651, 627, 651, 308, 331, 308, 331, 308, 331, 308, 331,
    308, 331, 308, 332, 307, 331, 308, 332, 627, 331, 308, 651, 307, 332, 627, 651, 307,
  ],
  quietAfterUs: 655051,
  cutInAFlash: false,
};

/** The KPN box's Mute as the 650 kept it, its first frame. */
const MUTE = {
  carrierHz: 56291,
  periodUs: 17.764705882352942,
  edges: 18,
  durations: [
    312, 646, 632, 646, 313, 327, 631, 647, 631, 647, 312, 327, 312, 327, 312, 327, 312, 327,
    312, 327, 312, 327, 312, 327, 312, 327, 632, 327, 312, 646, 313, 327, 312, 327, 631,
  ],
  quietAfterUs: 654728,
  cutInAFlash: false,
};

/** The activities of the reference where the KPN holds the channel changing role, and those that hold no KPN. */
const CHANGING = ['TV kijken', 'Plasma kijken'];
const WITHOUT_KPN = ['Film kijken', 'Muziek', 'Kodi kijken'];

/** The number the KPN definition's ChannelUp spells, its keycode `0x20FF00FF`, as the takeover writes it. */
const KPN_CHANNEL_UP = '20ff00ff';

/** A document built for its remote, our record left out, read as a container. */
function built(document: unknown): Container {

  // Made once and kept, `../../references/built.ts`.
  const made = builtConfiguration(document, {
    builtAt: BUILT_AT,
    record: false,
  });

  return parse(made.bytes);

}

/**
 * The reference, and the same with the KPN's ChannelUp given the Channel Up capture, a SkipForward added to the KPN
 * with the Mute capture, and TV kijken's Channel Up stated as the LG TV's Mute.
 */
function documents() {

  const reference = recipe.open(JSON.parse(readFileSync(new URL('h650-test.json', REFERENCES), 'utf8')));
  const id = (name: string) => reference.devices.find((one) => one.name === name)!.id!;
  const tv = reference.activities.find((one) => one.name === 'TV kijken')!.id!;

  const replaced = recipe.setDeviceCommand(
    reference,
    id('KPN'),
    'ChannelUp',
    { code: recipe.codeOfCapture(CHANNEL_UP) },
  );
  const added = recipe.setDeviceCommand(
    replaced.document,
    id('KPN'),
    'SkipForward',
    { code: recipe.codeOfCapture(MUTE) },
  );
  // A command added moves no key: the KPN's map and the maps of the activities where it changes the channels are
  // worked out again, as a person does to put the new command on its key, before TV kijken's Channel Up is stated.
  let reset = added.document;
  const users = reset.activities.filter((one) => one.devices.some((used) => used.device === 'KPN' && used.roles.includes('ChannelChanging')));
  for (const owner of [{ device: id('KPN') }, ...users.map((one) => ({ activity: one.id! }))]) reset = recipe.resetKeys(reset, owner).document;
  const stated = recipe.setKey(
    reset,
    { owner: { activity: tv }, key: 'ChannelUp' },
    { device: id('LG TV'), command: 'Mute' },
  );

  assert.deepEqual([...replaced.effects, ...added.effects, ...stated.effects], []);

  return {
    reference,
    learned: stated.document,
    id,
  };

}

/**
 * A run of a code held as pulses as the lamp plays it: its flashes and pauses, two of one kind side by side joined, so
 * that a pause longer than a word, which the takeover reads back as two, compares equal to the code's one.
 */
function played(run: readonly number[]): number[] {

  const durations: number[] = [];
  let mark: boolean | undefined;

  for (const pulse of pulsesOfRun(run)) {
    if (pulse.mark === mark) durations[durations.length - 1]! += pulse.us;
    else durations.push(pulse.us);

    mark = pulse.mark;
  }

  return durations;

}

/** A step as these tests compare it: a pause as it is, a code by its device and its place among that device's codes. */
function stepOf(step: TakeoverStep) {

  if ('pause' in step) return { pause: step.pause };

  return {
    device: step.device,
    code: step.code,
  };

}

/** What a build's keys send, as the takeover reads them: per map of keys, each key's word to its steps. */
function keysOf(c: Container) {

  const taken = beginTakeover(c);
  const kpn = taken.devices.find((one) => one.name === 'KPN')!;
  const lg = taken.devices.find((one) => one.name === 'LG TV')!;

  // A map's keys by Logitech's word, each to its steps as device and code.
  const byWord = (keys: readonly TakeoverKey[]) => new Map(keys
    .filter((one) => one.key !== undefined)
    .map((one) => [one.key!, one.steps.map(stepOf)]));

  assert.ok(Array.isArray(kpn.keys));

  return {
    kpn,
    lg,
    device: byWord(kpn.keys),
    activity: (name: string) => byWord(taken.activities.find((one) => one.name === name)!.keys),
  };

}

/**
 * The one place of a device's stored codes holding the learned code made of a capture, as the takeover reads it back:
 * its learned run played as the code's, its carrier the code's, and no number. Refused unless exactly one does.
 */
function learnedPlace(device: TakeoverDevice, capture: typeof CHANNEL_UP): number {

  const code = recipe.codeOfCapture(capture);
  const isTheCode = (stored: TakeoverDevice['stored'][number]) => stored.number === undefined
    && stored.kept !== undefined
    && stored.kept.periodNs === code.periodNs
    && isDeepStrictEqual(played(stored.kept.learned), played(code.learned));

  const places = device.stored
    .map((stored, at) => ({ stored, at }))
    .filter((one) => isTheCode(one.stored))
    .map((one) => one.at);

  assert.equal(places.length, 1);

  return places[0]!;

}

/** Built once for the tests that read it. */
let learnedBuild: Container | undefined;
const learnedBuilt = (): Container => (learnedBuild ??= built(documents().learned));

test('the toolkit answers device mode\'s Channel Up and Skip, and Skip in both activities where the KPN changes the channels, as the KPN\'s commands by default, and TV kijken\'s stated Channel Up as stated', () => {

  const { learned, id } = documents();
  const kpn = id('KPN');
  const activity = (name: string) => learned.activities.find((one) => one.name === name)!.id!;

  // The first press of a key as the toolkit answers it: its action and whether it is the default.
  const answer = (owner: { device: string } | { activity: string }, key: string) => {

    const press = recipe.key(learned, { owner, key }).presses[0]!;

    return {
      action: press.action,
      isDefault: press.isDefault,
    };
  };

  const kpnDefault = (command: string) => ({
    action: {
      device: kpn,
      command,
    },
    isDefault: true,
  });

  assert.deepEqual(answer({ device: kpn }, 'ChannelUp'), kpnDefault('ChannelUp'));
  assert.deepEqual(answer({ device: kpn }, 'SkipForward'), kpnDefault('SkipForward'));
  assert.deepEqual(answer({ activity: activity('Plasma kijken') }, 'ChannelUp'), kpnDefault('ChannelUp'));

  for (const name of CHANGING) {
    assert.deepEqual(answer({ activity: activity(name) }, 'SkipForward'), kpnDefault('SkipForward'));
  }

  assert.deepEqual(answer({ activity: activity('TV kijken') }, 'ChannelUp'), {
    action: {
      device: id('LG TV'),
      command: 'Mute',
    },
    isDefault: false,
  });

});

test('device mode\'s Channel Up and Skip each send one learned record of the KPN\'s, read back by the takeover as the code made of its capture', () => {

  const { kpn, device } = keysOf(learnedBuilt());

  for (const [key, capture] of [['ChannelUp', CHANNEL_UP], ['SkipForward', MUTE]] as const) {

    const steps = device.get(key);

    assert.equal(steps?.length, 1, key);
    assert.equal(steps[0]!.device, kpn.index);

    // The record at that place is the learned code, as the toolkit made it, and spells no number.
    const stored = kpn.stored[steps[0]!.code!]!;
    const code = recipe.codeOfCapture(capture);

    assert.deepEqual(played(stored.kept!.learned), played(code.learned), key);
    assert.equal(stored.kept?.periodNs, code.periodNs);
    assert.equal(stored.number, undefined);

  }

  // Two records, one per command.
  assert.notEqual(device.get('ChannelUp')![0]!.code, device.get('SkipForward')![0]!.code);

});

test('every activity where the KPN changes the channels sends the learned records from Channel Up and Skip, but TV kijken\'s stated Channel Up, which sends the LG TV\'s Mute', () => {

  const { kpn, lg, activity } = keysOf(learnedBuilt());

  // Each key's one step, found from the record and not from device mode's key, so that a key sending nothing in both
  // could not pass as the two agreeing.
  const sends = (capture: typeof CHANNEL_UP) => [{
    device: kpn.index,
    code: learnedPlace(kpn, capture),
  }];

  // Plasma kijken takes both from the KPN's own map, and TV kijken its Skip.
  assert.deepEqual(activity('Plasma kijken').get('ChannelUp'), sends(CHANNEL_UP));

  for (const name of CHANGING) {
    assert.deepEqual(activity(name).get('SkipForward'), sends(MUTE), name);
  }

  // TV kijken's Channel Up as the document states it: one step, the LG TV's Mute, its definition's code.
  const stated = activity('TV kijken').get('ChannelUp')!;

  assert.equal(stated.length, 1);
  assert.equal(stated[0]!.device, lg.index);
  assert.equal(lg.stored[stated[0]!.code!]!.number, '20df906f');

  // No step of any key of the activities without the KPN goes to it.
  for (const name of WITHOUT_KPN) {
    const toKpn = [...activity(name).values()].flat().filter((step) => step.device === kpn.index);

    assert.deepEqual(toKpn, [], name);
  }

});

test('the control: the reference\'s build sends the KPN definition\'s ChannelUp from Channel Up in device mode and both activities, and nothing from Skip', slow(), () => {

  // The test setup as its reference builds it, which the other tests of the Harmony 650 read too.
  const { kpn, device, activity } = keysOf(parse(referenceBuilt('h650-test').bytes));

  // Channel Up: one step to the KPN, the number its definition's ChannelUp spells.
  const channelUp = device.get('ChannelUp')!;

  assert.equal(channelUp.length, 1);
  assert.equal(channelUp[0]!.device, kpn.index);

  assert.equal(kpn.stored[channelUp[0]!.code!]!.number, KPN_CHANNEL_UP);

  for (const name of CHANGING) {
    assert.deepEqual(activity(name).get('ChannelUp'), channelUp, name);
    assert.equal(activity(name).has('SkipForward'), false, name);
  }

  // Skip sends nothing: the KPN's definition has no command for it.
  assert.equal(device.has('SkipForward'), false);

});
