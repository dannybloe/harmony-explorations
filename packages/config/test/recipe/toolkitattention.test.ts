/**
 * **An activity can be switched off, and marked as needing attention**. Both are stored in
 * the document, an activity's `enabled` and its `attention`, and neither is required: an activity is never invalid.
 *
 * **What is claimed, on the reference documents, with nothing attached and no archive**:
 *
 * * **Switched off, an activity is left out of every build and named**: on the Harmony One, the Harmony 650, the
 *   Harmony 350 and the Harmony Touch, a document whose last activity is switched off builds exactly what the same
 *   document with that activity removed builds, and `leftOut` names it by id and name. The control for "left out" is the
 *   build of the document as it was, which differs; the control for "named" is that build's `leftOut`, empty. Switched
 *   on again the document is the one it was, so its id is the one it had and every build follows.
 * * **On a Harmony Touch the favourite channels go to no other activity when the one showing them is switched off**:
 *   with Watch TV switched off no activity is marked as showing them, Switch Box, the other activity
 *   changing channels, included, every other activity keeps the id it was built with, and the set builds, the checks a
 *   sync makes before it is sent finding nothing the whole set does not. The control is the rule that gives them to the
 *   next activity changing channels, Switch Box: favourites belong to their device and nothing moves them.
 * * **Switching off the activity that shows the favourite channels says that no activity shows them while it is off**,
 *   on a Harmony Touch and a Harmony One alike, and switching off Switch Box afterwards says nothing, since it shows
 *   none. The controls are an activity that shows none, which says nothing, and the replaced rule's sentence naming
 *   Switch Box, which is not said.
 * * **The limit on activities counts those switched on**: on a Harmony 350, which takes one, an activity can be added
 *   once the one there is switched off, `check` lists no problem and the build builds, while switching the first on
 *   again is refused as over the limit; the control is the same document with both on, which `check` lists.
 * * **No device, no activity**: on the same four models a document whose
 *   last activity uses no device builds exactly what the document without that activity builds, and `leftOut` names
 *   it with the reason `no-device`; `activities` says the same without building, `check` lists a note and no error, and
 *   an activity both switched off and with no device is named `switched-off`, the person's choice. The controls are the
 *   document as it was, which builds otherwise and names nothing, and the activities that take part, which carry no
 *   reason. A Harmony Touch and a Harmony 350 build it where their own composers refuse one: the shared path takes it
 *   out before either is reached.
 * * **The limit counts only the activities that take part**: on a Harmony 350, an activity with no device is added
 *   beside the one there, the check lists no limit and the build leaves it out; giving it a device is refused as over
 *   the limit, and with the first switched off the same change is taken. The control is adding one with a device,
 *   refused.
 * * **Losing its last device keeps the activity and says it is now left out**: through `setActivity` on a Harmony One,
 *   an effect at the activity, and on a Harmony Touch the activity showing the favourite channels says that none shows
 *   them while it uses no device; through `remove` of the device, the activity kept, marked, and the same effect after its
 *   mark, while another activity that used the device and keeps others says nothing of it, nor one already switched off.
 * * **Removing a device marks every activity that used it**, with every press of the activity whose answer the removal
 *   changed, read off the model's maps before and after, what each did and what it does now; on the two models whose
 *   families state their maps, the Harmony One and the Harmony Touch. Not only the presses that sent the removed
 *   device's commands: removing the Touch's LG TV takes the held Tap from the receiver's Mute, removing its Blu-ray takes
 *   the short Yellow from a sequence, and removing the KPN takes Switch Box's NumberPlus from the LG TV. An activity that
 *   used the device and whose keys did not change is marked with an empty list, the pass through Switch. On the Harmony
 *   650, whose family states no maps yet, the activities are marked with no list, and the message says why.
 * * **A change of an activity itself through `setActivity` sets no mark** and reports every press it changed as an
 *   effect at the key: dropping the receiver, or clearing its roles, on a Touch and a One, and with the volume given to
 *   the device that stays the keys say they send its commands. The control is a `setActivity` keeping every device as it
 *   was, which reports nothing.
 * * **The mark is a record, set and cleared by hand**: `markAttention` adds a reason with the sentence given, trimmed,
 *   `clearAttention` takes every reason away. A rename never follows into the mark's device, a device that is gone, nor
 *   into what a key did, and does follow into what a key does now, a device that is there. A mark changes no build: the
 *   document with it and without it build the same bytes.
 * * **The reader holds both fields to their form**: each malformed field refused with its own words, one control
 *   accepted per field.
 *
 * **What is not claimed**: that a remote behaves as the build says, and nothing of what a remote would do with an
 * activity of no device, since none is ever given one. The keys of the 880 and 885 and
 * the 300 and 350 are not built yet, so their marks name none.
 *
 * Scope: the Harmony One, skin 54, the Harmony Touch, the Harmony 650 and the Harmony 350, their reference documents,
 * and the Harmony 600's and 700's for the marks a removal leaves.
 * No remote. The two claims that build every model's reference three times build the Harmony One's and the 650's in
 * the slow tier, as `BUILT_IN_THE_SLOW_TIER` says why.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';

import '../../src/support/resources.node.ts';
import { builtDigest, harmonyTouch, readRecipe, recipe, RecipeError, type Built } from '../../src/node.ts';
import { takingPart, type Recipe } from '../../src/recipe/recipe.ts';
import type { Change } from '../../src/recipe/toolkit.ts';
import { built as builtOnce } from '../references/built.ts';
import { referenceCutTo } from '../references/shared.ts';

type Json = any;
const REFERENCES = new URL('../references/', import.meta.url);
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const ACCOUNT = JSON.parse(readFileSync(new URL('john-doe-account.json', REFERENCES), 'utf8')) as unknown;
const BUILT_AT = '2026-11-15T09:00:00';

/** A reference document, opened, so every device and activity has its id. */
const reference = (name: string): Recipe => recipe.open(JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8')));
/**
 * A document built, once per file for each document: the tests build the same reference documents, as they are and
 * with their last activity removed, as the controls of several claims, and a Harmony One or 650 build is seconds each.
 * Keyed by the document's whole JSON, so two documents share a build only when they are the same document; every build
 * is a real one, and the tests only read what it gives. Our record is left out: it carries the document whole, marks
 * and activities switched off included, and these claims are about what the remote is given to run.
 */
const BUILDS = new Map<string, Built>();
const build = (document: Recipe): Built => {
  const key = JSON.stringify(document);
  let built = BUILDS.get(key);
  if (built === undefined) {
    // Made once and kept from run to run as well, `../references/built.ts`.
    built = builtOnce(document, { builtAt: BUILT_AT, account: ACCOUNT as never, record: false });
    BUILDS.set(key, built);
  }
  return built;
};

/** A change that leaves the document it was given alone, and returns a document that reads as a recipe. */
function kept(before: Recipe, change: () => Change): Change {
  const given = JSON.stringify(before);
  const result = change();
  assert.equal(JSON.stringify(before), given, 'the document given was changed');
  assert.deepEqual(readRecipe(copy(result.document)), result.document);
  return result;
}

/** An activity's devices as `setActivity` takes them, with the roles given replacing those stated, by device name. */
function devicesOf(document: Recipe, activity: number, roles: Readonly<Record<string, readonly string[]>> = {}): Json[] {
  const idOf = (name: string): string => document.devices.find((one) => one.name === name)!.id!;
  return document.activities[activity]!.devices.map((used) => ({
    device: idOf(used.device), ...(used.input === undefined ? {} : { input: used.input }), roles: roles[used.device] ?? used.roles,
  }));
}

// ---------------------------------------------------------------------------------------------------
// Switched off
// ---------------------------------------------------------------------------------------------------

test('setActivity switches an activity off and on again, the document then being the one it was', () => {
  const document = reference('one-test');
  const off = kept(document, () => recipe.setActivity(document, 'a3', { enabled: false }));
  assert.deepEqual(off.effects, []);
  assert.equal(off.document.activities[2]!.enabled, false);
  assert.deepEqual(recipe.activities(off.document).map((one) => one.enabled), [true, true, false, true, true]);
  // Why it is left out, asked without building: switched off, and nothing on the activities that take part.
  assert.deepEqual(recipe.activities(off.document).map((one) => one.leftOut), [undefined, undefined, 'switched-off', undefined, undefined]);
  assert.equal('leftOut' in recipe.activities(off.document)[0]!, false);
  // Left alone by a change that does not name it.
  assert.equal(recipe.setActivity(off.document, 'a3', { name: 'Muziek luisteren' }).document.activities[2]!.enabled, false);
  // Switched on, the field goes and the document is the one before, ids and all.
  const on = kept(off.document, () => recipe.setActivity(off.document, 'a3', { enabled: true }));
  assert.deepEqual(on.document, document);
  assert.equal('enabled' in on.document.activities[2]!, false);
  // Neither true nor false is refused, and the control is the same change with false.
  assert.throws(() => recipe.setActivity(document, 'a3', { enabled: 'no' as never }), (error: unknown) => {
    assert.ok(error instanceof recipe.ChangeRefused);
    assert.equal(error.reason, 'invalid');
    assert.equal(error.message, 'whether activity Muziek is switched on is neither true nor false');
    return true;
  });
});

/**
 * **Which models each tier builds.** The two claims below that build each model's reference three times hold for the
 * Harmony 350 and the Harmony Touch in every run, and for the Harmony One and the Harmony 650 in the slow tier,
 * `make ts-test-all` and so `make all`, since a build of either takes seconds and those builds would be the longest
 * run of the everyday tier. What a build leaves out is decided once, before any family builds, `takingPart` in
 * `families/fromrecipe.ts`, so the fast models' builds already exercise the path every model's build takes; the slow
 * tier holds that no family's own build undoes it.
 */
const BUILT_EVERY_RUN = ['h350-test', 'touch-test'] as const;
const BUILT_IN_THE_SLOW_TIER = ['one-test', 'h650-test'] as const;

/**
 * The document those two claims build three times over: a fast model's test setup whole, and the Harmony One's and
 * the Harmony 650's cut to its first and its last activity with the devices those two use. The claims are about one
 * activity left out of a build beside another that takes part, which a setup of two activities holds as the whole
 * one does, and a build of the whole one takes twice as long and more.
 */
function builtThreeTimes(name: string): Recipe {

  if (!(BUILT_IN_THE_SLOW_TIER as readonly string[]).includes(name)) return reference(name);

  const whole = JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8')) as Recipe;
  const kept = [whole.activities[0]!.name, whole.activities.at(-1)!.name];

  return recipe.open(referenceCutTo(whole, kept));

}

function switchedOffBuildsAsRemoved(names: readonly string[]): void {
  for (const name of names) {
    const document = builtThreeTimes(name);
    const last = document.activities.at(-1)!;
    const off = recipe.setActivity(document, last.id!, { enabled: false }).document;
    const builtOff = build(off);
    const builtGone = build(recipe.remove(document, { activity: last.id! }).document);
    const builtAsWas = build(document);
    assert.equal(builtDigest(builtOff), builtDigest(builtGone), `${name}: switched off builds as removed`);
    assert.deepEqual(builtOff.leftOut, [{ id: last.id, name: last.name, reason: 'switched-off' }], name);
    // The controls: the document as it was builds otherwise, and names nothing left out.
    assert.notEqual(builtDigest(builtAsWas), builtDigest(builtOff), name);
    assert.deepEqual(builtAsWas.leftOut, [], name);
    assert.deepEqual(builtGone.leftOut, [], name);
    // Switched on again, the document is the one it was, so its build is.
    assert.deepEqual(recipe.setActivity(off, last.id!, { enabled: true }).document, document, name);
  }
}

test('on the Harmony 350 and Touch an activity switched off builds what the document without it builds, and is named as left out', () => {
  switchedOffBuildsAsRemoved(BUILT_EVERY_RUN);
});

test('on the Harmony One and 650 an activity switched off builds what the document without it builds, and is named as left out', slow(), () => {
  switchedOffBuildsAsRemoved(BUILT_IN_THE_SLOW_TIER);
});

test('on a Harmony Touch the favourite channels go to no other activity when the one showing them is switched off, and every id stays', () => {
  const document = reference('touch-test');
  const shown = (built: Built): string[] => harmonyTouch.readConfiguration((built as Extract<Built, { kind: 'documents' }>).documents).activities
    .map((one: Json) => `${one.id} ${one.name}${one.tuningDefault === true ? ' favourites' : ''}`);
  assert.deepEqual(shown(build(document)), [
    '900000201 Watch TV favourites', '900000202 Watch a Blu-ray', '900000203 Listen to Music', '900000204 Switch Box', '900000205 Play a Game',
  ]);
  const tvOff = recipe.setActivity(document, 'a1', { enabled: false }).document;
  const one = build(tvOff);
  // The rule that would give them to Switch Box, the first activity left changing channels: the control.
  const replaced = ['900000202 Watch a Blu-ray', '900000203 Listen to Music', '900000204 Switch Box favourites', '900000205 Play a Game'];
  assert.notDeepEqual(shown(one), replaced);
  assert.deepEqual(shown(one), ['900000202 Watch a Blu-ray', '900000203 Listen to Music', '900000204 Switch Box', '900000205 Play a Game']);
  assert.deepEqual(one.leftOut, [{ id: 'a1', name: 'Watch TV', reason: 'switched-off' }]);
  // A set with no activity marked adds nothing to what the checks a sync makes before sending find: the same findings
  // as the set built whole, the household address of the account this test builds with among them.
  const findings = (built: Built): unknown => harmonyTouch.refusalsBeforeASync((built as Extract<Built, { kind: 'documents' }>).documents);
  assert.deepEqual(findings(one), findings(build(document)));
});

test('switching off the activity showing the favourite channels says that no activity shows them while it is off, on a Touch and a One alike', () => {
  const touch = reference('touch-test');
  const tvOff = kept(touch, () => recipe.setActivity(touch, 'a1', { enabled: false }));
  assert.deepEqual(tvOff.effects, [{ place: { kind: 'activity', activity: 'a1' }, effect: 'changed',
    message: 'activity Watch TV showed the favourite channels, and while it is switched off no activity shows them' }]);
  // Switch Box, which the replaced rule gave them to, shows none, so switching it off says nothing: the control.
  assert.deepEqual(recipe.setActivity(tvOff.document, 'a4', { enabled: false }).effects, []);
  // An activity showing none says nothing switched off.
  assert.deepEqual(recipe.setActivity(touch, 'a3', { enabled: false }).effects, []);
  // On the One the same: TV kijken marked, which changes channels with the KPN, and none shows them while it is off.
  const one = recipe.setActivity(reference('one-test'), 'a1', { favourites: true }).document;
  assert.deepEqual(recipe.setActivity(one, 'a1', { enabled: false }).effects.map((each) => each.message),
    ['activity TV kijken showed the favourite channels, and while it is switched off no activity shows them']);
  assert.deepEqual(recipe.setActivity(one, 'a5', { enabled: false }).effects, []);
  // A mark on an activity with no device changing channels shows nothing, so switching it off says nothing.
  const film = recipe.setActivity(reference('one-test'), 'a2', { favourites: true }).document;
  assert.deepEqual(recipe.setActivity(film, 'a2', { enabled: false }).effects, []);
});

test('on a Harmony 350 the limit on activities counts those switched on, in addActivity, setActivity, check and the build alike', () => {
  const document = reference('h350-test');
  assert.equal(document.activities.length, 1);
  // A second activity of the first one's devices, which the family's own rules take: one changes channels.
  const second = { name: 'Second', type: 'WatchTV', devices: devicesOf(document, 0) };
  const overLimit = (call: () => unknown): void => {
    assert.throws(call, (error: unknown) => error instanceof recipe.ChangeRefused && error.reason === 'over-limit'
      && error.message === 'a Harmony 350 holds 1 activity switched on with a device, and the document holds that many');
  };
  // With the one there switched on, no second; switched off, a second is added, and both build and check clean.
  overLimit(() => recipe.addActivity(document, second));
  const off = recipe.setActivity(document, 'a1', { enabled: false }).document;
  const both = kept(off, () => recipe.addActivity(off, second)).document;
  assert.deepEqual(recipe.check(both).filter((one) => one.code === 'over-limit'), []);
  assert.deepEqual(build(both).leftOut, [{ id: 'a1', name: 'TV kijken', reason: 'switched-off' }]);
  // Switching the first on again would give the remote two: refused as over the limit.
  overLimit(() => recipe.setActivity(both, 'a1', { enabled: true }));
  // The control: the same document with both on, which only a document edited by hand can be, is listed by check.
  const json: Json = copy(both);
  delete json.activities[0].enabled;
  assert.deepEqual(recipe.check(recipe.open(json)).filter((one) => one.code === 'over-limit').map((one) => one.message),
    ['a Harmony 350 holds 1 activity switched on with a device, and the document has 2']);
});

// ---------------------------------------------------------------------------------------------------
// No device, no activity
// ---------------------------------------------------------------------------------------------------

/** The sentence a change says when it leaves an activity with no device, and the check's note for one. */
const noDeviceNow = (name: string): string => `activity ${name} uses no device now, so a build and a sync leave it out until a device is added`;
const noDeviceNote = (name: string): string => `activity ${name} uses no device yet, so a build and a sync leave it out until one is added`;

function noDeviceBuildsAsRemoved(names: readonly string[]): void {
  for (const name of names) {
    // The last activity's own sequences go first, the One's and 650's Radio among them, so the activity emptied below
    // holds nothing of its own beside what the removal takes with it.
    let document = builtThreeTimes(name);
    const last = document.activities.at(-1)!;
    for (const one of recipe.sequences(document).filter((each) => each.activity === last.id)) {
      document = recipe.remove(document, { sequence: one.id }).document;
    }
    const empty = kept(document, () => recipe.setActivity(document, last.id!, { devices: [] })).document;
    assert.deepEqual(empty.activities.at(-1)!.devices, [], name);
    const builtEmpty = build(empty);
    const builtGone = build(recipe.remove(document, { activity: last.id! }).document);
    assert.equal(builtDigest(builtEmpty), builtDigest(builtGone), `${name}: with no device builds as removed`);
    assert.deepEqual(builtEmpty.leftOut, [{ id: last.id, name: last.name, reason: 'no-device' }], name);
    // Said without building, and a note of the check, never an error.
    assert.deepEqual(recipe.activities(empty).map((one) => one.leftOut), [...document.activities.slice(0, -1).map(() => undefined), 'no-device'], name);
    assert.deepEqual(recipe.check(empty).filter((one) => one.severity === 'error'), [], name);
    assert.deepEqual(recipe.check(empty).filter((one) => one.place.kind === 'activity' && one.place.activity === last.id), [
      { severity: 'note', code: 'unfinished', place: { kind: 'activity', activity: last.id }, message: noDeviceNote(last.name) },
    ], name);
    // Switched off as well, the person's choice is the reason named.
    const both = recipe.setActivity(empty, last.id!, { enabled: false }).document;
    assert.deepEqual(recipe.activities(both).at(-1)!.leftOut, 'switched-off', name);
    assert.deepEqual(takenOut(both), [{ id: last.id, name: last.name, reason: 'switched-off' }], name);
    // The control: the document as it was builds otherwise, and names nothing left out.
    assert.notEqual(builtDigest(build(document)), builtDigest(builtEmpty), name);
    assert.deepEqual(recipe.activities(document).map((one) => one.leftOut), document.activities.map(() => undefined), name);
  }
}

test('on the Harmony 350 and Touch an activity with no device builds what the document without it builds, and is named as left out with no device', () => {
  noDeviceBuildsAsRemoved(BUILT_EVERY_RUN);
});

test('on the Harmony One and 650 an activity with no device builds what the document without it builds, and is named as left out with no device', slow(), () => {
  noDeviceBuildsAsRemoved(BUILT_IN_THE_SLOW_TIER);
});

/** What a build leaves out, asked of the shared path alone, where a whole build would only repeat the one above. */
const takenOut = (document: Recipe): Built['leftOut'] => takingPart(document).leftOut;

test('on a Harmony 350 the limit counts only the activities that take part, so one with no device is added past it and left out', () => {
  const document = reference('h350-test');
  const overLimit = (call: () => unknown): void => {
    assert.throws(call, (error: unknown) => error instanceof recipe.ChangeRefused && error.reason === 'over-limit'
      && error.message === 'a Harmony 350 holds 1 activity switched on with a device, and the document holds that many');
  };
  // The control: a second activity with a device is refused.
  overLimit(() => recipe.addActivity(document, { name: 'Second', type: 'WatchTV', devices: devicesOf(document, 0) }));
  // With no device it takes no part, so it is added, the check lists no limit, and the build leaves it out.
  const added = kept(document, () => recipe.addActivity(document, { name: 'Second', type: 'WatchTV', devices: [] }));
  assert.deepEqual(added.effects, []);
  const second = added.document.activities[1]!;
  assert.deepEqual(recipe.check(added.document).filter((one) => one.severity === 'error'), []);
  assert.deepEqual(build(added.document).leftOut, [{ id: second.id, name: 'Second', reason: 'no-device' }]);
  // Given a device it would take part beside the first: refused as over the limit.
  overLimit(() => recipe.setActivity(added.document, second.id!, { devices: devicesOf(document, 0) }));
  // With the first switched off, the same change is taken, and only the first is left out.
  const off = recipe.setActivity(added.document, 'a1', { enabled: false }).document;
  const filled = recipe.setActivity(off, second.id!, { devices: devicesOf(document, 0) }).document;
  assert.deepEqual(takenOut(filled), [{ id: 'a1', name: 'TV kijken', reason: 'switched-off' }]);
  assert.deepEqual(recipe.check(filled).filter((one) => one.code === 'over-limit'), []);
});

test('an activity that loses its last device is kept, and the change says a build and a sync now leave it out', () => {
  // Through setActivity on a Harmony One: an effect at the activity, after the roles and presses it changed. Plasma
  // kijken's Radio sequence goes first, with its screen entry, so the effects below are the activity's alone: on the
  // One a sequence may send to any device of the document, so it no longer keeps the activity using the KPN, and
  // emptying the activity with the sequence still there is taken too.
  const radio = recipe.sequences(reference('one-test')).find((one) => one.name === 'Radio')!.id;
  assert.equal(recipe.setActivity(reference('one-test'), 'a5', { devices: [] }).document.activities[4]!.devices.length, 0);
  const one = recipe.remove(reference('one-test'), { sequence: radio }).document;
  const emptied = kept(one, () => recipe.setActivity(one, 'a5', { devices: [] }));
  assert.deepEqual(emptied.effects.at(-1), { place: { kind: 'activity', activity: 'a5' }, effect: 'changed', message: noDeviceNow('Plasma kijken') });
  assert.equal(emptied.effects.filter((each) => each.message === noDeviceNow('Plasma kijken')).length, 1);
  // The controls: one device kept says nothing of it, nor emptying an activity already switched off.
  const kpnOnly = devicesOf(one, 4).filter((used) => used.device === one.devices.find((d) => d.name === 'KPN')!.id);
  assert.equal(kpnOnly.length, 1);
  const narrowed = recipe.setActivity(one, 'a5', { devices: kpnOnly });
  assert.equal(narrowed.effects.some((each) => each.message.includes('uses no device')), false);
  const off = recipe.setActivity(one, 'a5', { enabled: false }).document;
  assert.equal(recipe.setActivity(off, 'a5', { devices: [] }).effects.some((each) => each.message.includes('uses no device')), false);

  // On a Harmony Touch, the activity showing the favourite channels shows none once no device of it changes channels,
  // and opens on its default screen, as a removal of the device leaves it; the mark goes with the device's role.
  const touch = reference('touch-test');
  assert.deepEqual(recipe.setActivity(touch, 'a1', { devices: [] }).effects.slice(-3).map((each) => each.message), [
    noDeviceNow('Watch TV'),
    'activity Watch TV showed LG TV\'s favourite channels, and no device of it changes channels now, so it shows none',
    'activity Watch TV opened on the favourite channels, and opens on its default screen now',
  ]);
  // Stating the mark keeps it, and then the activity with no device says that none shows them while it uses none.
  assert.equal(recipe.setActivity(touch, 'a1', { devices: [], favourites: true }).effects.at(-1)!.message,
    'activity Watch TV showed the favourite channels, and while it uses no device no activity shows them');

  // Through remove of the device: the activity kept and marked, and the same effect after its mark; TV kijken, which
  // used the KPN and keeps its other devices, says nothing of it.
  const kpn = one.devices.find((d) => d.name === 'KPN')!.id!;
  const before = narrowed.document;
  const removed = kept(before, () => recipe.remove(before, { device: kpn }));
  const after = removed.document.activities.find((a) => a.id === 'a5')!;
  assert.deepEqual(after.devices, []);
  assert.equal(after.attention?.length, 1);
  assert.deepEqual(removed.effects.filter((each) => each.message.includes('uses no device')),
    [{ place: { kind: 'activity', activity: 'a5' }, effect: 'changed', message: noDeviceNow('Plasma kijken') }]);
  assert.deepEqual(removed.effects.at(-1)!.message, noDeviceNow('Plasma kijken'));
  assert.deepEqual(takenOut(removed.document), [{ id: 'a5', name: 'Plasma kijken', reason: 'no-device' }]);
  // `uses` lists the same places the removal reports, the activity left with no device among them.
  assert.deepEqual(recipe.uses(before, { device: kpn }), removed.effects.map((each) => each.place));
  // The control: the same removal with Plasma kijken switched off says nothing of it, which was out already.
  const offFirst = recipe.setActivity(before, 'a5', { enabled: false }).document;
  assert.equal(recipe.remove(offFirst, { device: kpn }).effects.some((each) => each.message.includes('uses no device')), false);
});

// ---------------------------------------------------------------------------------------------------
// Needs attention
// ---------------------------------------------------------------------------------------------------

const NOTHING = { nothing: true };
/** A press as the tests read one: the key and press, what it did and what it does, each in short words. */
const pressed = (one: { key: string; press: string; was: Json; now: Json }): string => {
  const words = (action: Json): string => ('device' in action ? `${action.device} ${action.command}` : 'sequence' in action ? `sequence ${action.sequence}` : 'nothing');
  return `${one.key} ${one.press}: ${words(one.was)} -> ${words(one.now)}`;
};
const ONE_VOLUME = ['VolumeUp short: Denon VolumeUp -> nothing', 'VolumeDown short: Denon VolumeDown -> nothing', 'VolumeMute short: Denon Mute -> nothing'];
const TOUCH_VOLUME = [
  'VolumeDown short: Denon AV Receiver VolumeDown -> nothing', 'VolumeMute short: Denon AV Receiver Mute -> nothing',
  'VolumeUp short: Denon AV Receiver VolumeUp -> nothing', 'SwipeUp short: Denon AV Receiver VolumeUp -> nothing',
  'SwipeDown short: Denon AV Receiver VolumeDown -> nothing', 'Tap held: Denon AV Receiver Mute -> nothing',
];
/** The marks of a document by activity id: the device removed and each press, `unknown` where no list is given. */
const marks = (document: Recipe): Record<string, string[]> => Object.fromEntries(document.activities.filter((one) => one.attention !== undefined)
  .map((one) => [one.id!, one.attention!.flatMap((reason) => [`${reason.happened} ${reason.device ?? ''}`, ...(reason.keys === undefined ? ['unknown'] : reason.keys.map(pressed))])]));

test('on the Harmony One and the Harmony Touch removing a device marks every activity that used it, with every press whose answer changed', () => {
  // The receiver: every activity that used it, its volume presses sending nothing now.
  for (const [model, name, device, users, keys] of [
    ['Harmony One', 'one-test', 'd3', ['a1', 'a2'], ONE_VOLUME],
    ['Harmony Touch', 'touch-test', 'd2', ['a1', 'a2', 'a3', 'a5'], TOUCH_VOLUME],
  ] as const) {
    const document = reference(name);
    const gone = document.devices.find((one) => one.id === device)!.name;
    const removed = kept(document, () => recipe.remove(document, { device }));
    assert.deepEqual(marks(removed.document), Object.fromEntries(users.map((id) => [id, [`device-removed ${gone}`, ...keys]])), model);
    // One effect per activity marked, last and in the activities' order, and `uses` lists the same places.
    const said = `${gone} was removed; of the activity's keys, ${keys.map((one) => one.split(':')[0]!.replace(' short', '')).join(', ').replace(/, ([^,]*)$/, ' and $1')} send nothing now`;
    assert.deepEqual(removed.effects.slice(-users.length), users.map((id) => ({
      place: { kind: 'attention', activity: id }, effect: 'changed',
      message: `activity ${document.activities.find((one) => one.id === id)!.name} needs attention: ${said}`,
    })), model);
    assert.deepEqual(recipe.uses(document, { device }), removed.effects.map((one) => one.place), model);
    assert.deepEqual(recipe.activities(removed.document).map((one) => one.attention.length), document.activities.map((one) => ((users as readonly string[]).includes(one.id!) ? 1 : 0)), model);
  }
  const touch = reference('touch-test');
  // The presses that sent the removed device's commands, and no other: a key keeps what it was given. The LG TV: Watch
  // TV's Tap sent its Play and sends nothing now, among 39 presses that changed there, while the held Tap keeps the
  // receiver's Mute; two activities that used it and whose keys sent none of its commands are marked with none.
  const tv = marks(recipe.remove(touch, { device: 'd1' }).document);
  assert.deepEqual(Object.keys(tv), ['a1', 'a2', 'a4', 'a5']);
  assert.equal(tv.a1!.length, 1 + 39);
  assert.ok(tv.a1!.includes('Tap short: LG TV Play -> nothing'));
  assert.equal(tv.a1!.some((one) => one.startsWith('Tap held')), false);
  assert.deepEqual([tv.a2, tv.a5], [['device-removed LG TV'], ['device-removed LG TV']]);
  assert.deepEqual(tv.a4!.slice(1), ['VolumeDown short: LG TV VolumeDown -> nothing', 'VolumeMute short: LG TV Mute -> nothing', 'VolumeUp short: LG TV VolumeUp -> nothing', 'NumberPlus short: LG TV . -> nothing']);
  // The Blu-ray: Watch a Blu-ray's short Yellow ran a sequence that goes with it, among 33.
  const disc = marks(recipe.remove(touch, { device: 'd3' }).document);
  assert.equal(disc.a2!.length, 1 + 33);
  assert.ok(disc.a2!.includes('Yellow short: sequence Test Sequence -> nothing'));
  // The KPN: Switch Box's Yellow, which sent the KPN's, among 34; its NumberPlus sends the LG TV's dot as before.
  const box = marks(recipe.remove(touch, { device: 'd5' }).document);
  assert.equal(box.a4!.length, 1 + 34);
  assert.ok(box.a4!.includes('Yellow short: KPN Yellow -> nothing'));
  assert.equal(box.a4!.some((one) => one.startsWith('NumberPlus')), false);
  // The pass through Switch: Switch Box used it and no key changed, so it is marked with an empty list.
  const quiet = recipe.remove(touch, { device: 'd7' });
  assert.deepEqual(marks(quiet.document), { a4: ['device-removed Switch'] });
  assert.deepEqual(quiet.document.activities[3]!.attention![0]!.keys, []);
  assert.deepEqual(quiet.effects.at(-1)!.message, 'activity Switch Box needs attention: Switch was removed, and no key of the activity does otherwise now');
  // A second removal adds its reason to the mark already there.
  const twice = recipe.remove(recipe.remove(touch, { device: 'd2' }).document, { device: 'd1' }).document;
  assert.deepEqual(twice.activities[0]!.attention!.map((one) => [one.happened, one.device]), [['device-removed', 'Denon AV Receiver'], ['device-removed', 'LG TV']]);
});

test('on a Harmony 600, 650, 665 and 700 removing a device marks every activity that used it, with every press whose answer changed', () => {
  // The plasma screen, in each model's reference: the activity watching a film used it and none of its keys changed, so
  // it is marked with an empty list; the activity watching the plasma took its volume from it, and with no other device
  // of that activity holding volume, those three send nothing.
  const volume = [['VolumeUp', 'VolumeUp'], ['VolumeDown', 'VolumeDown'], ['VolumeMute', 'Mute']].map(([key, command]) => ({
    key,
    press: 'short',
    was: { device: 'Plasma', command },
    now: { nothing: true },
  }));
  const quiet = [{ happened: 'device-removed', device: 'Plasma', keys: [], message: 'Plasma was removed, and no key of the activity does otherwise now' }];
  const loud = [{
    happened: 'device-removed',
    device: 'Plasma',
    keys: volume,
    message: 'Plasma was removed; of the activity\'s keys, VolumeUp, VolumeDown and VolumeMute send nothing now',
  }];
  // The Harmony 600's reference has four activities, Muziek left out; the 650's, the 665's and the 700's five.
  for (const [name, expected] of [
    ['h600-five', [undefined, quiet, undefined, loud]],
    ['h650-test', [undefined, quiet, undefined, undefined, loud]],
    ['h665-test', [undefined, quiet, undefined, undefined, loud]],
    ['h700-test-bright', [undefined, quiet, undefined, undefined, loud]],
  ] as const) {
    const document = reference(name);
    const removed = kept(document, () => recipe.remove(document, { device: 'd2' }));
    assert.deepEqual(removed.document.activities.map((one) => one.attention), expected, name);
  }
  // The control for "every activity that used it": the pass through Switch, which one activity uses, marks that one.
  const document = reference('h650-test');
  assert.deepEqual(Object.keys(marks(recipe.remove(document, { device: 'd6' }).document)), ['a4']);
});

test('on the Harmony One and the Harmony Touch setActivity sets no mark and moves no key, and a reset reports every press it changes as an effect at the key', () => {
  const keyEffects = (change: Change): string[] => change.effects.filter((one) => one.place.kind === 'key').map((one) => one.message);
  for (const [model, document, activity, receiver, keeper, keys] of [
    ['Harmony Touch', reference('touch-test'), 0, 'Denon AV Receiver', 'LG TV', TOUCH_VOLUME],
    ['Harmony One', reference('one-test'), 1, 'Denon', 'Plasma', ONE_VOLUME],
  ] as const) {
    const now = document.activities[activity]!;
    const receiverId = document.devices.find((one) => one.name === receiver)!.id!;
    const said = (to: string): string[] => keys.map((one) => {
      const [press, rest] = one.split(': ');
      return `activity ${now.name}'s ${press!.replace(' short', '')} sent ${rest!.split(' -> ')[0]!.replace(`${receiver} `, `${receiver}'s `)} and sends ${to === 'nothing' ? 'nothing' : `${to}'s ${rest!.split(' -> ')[0]!.slice(receiver.length + 1)}`} now`;
    });
    // The presses a reset of the activity's keys changes, as its effects say them, but those a reset of the reference
    // changes too, a person's own choice there, the Touch's held Menu.
    const own = new Set(keyEffects(recipe.resetKeys(document, { activity: now.id! })));
    const resetSays = (changed: Change): string[] => keyEffects(recipe.resetKeys(changed.document, { activity: now.id! }))
      .filter((one) => !own.has(one));
    // Dropped: the role and no press, the keys as they were; no mark. Reset, the volume presses send nothing.
    const dropped = kept(document, () => recipe.setActivity(document, now.id!, { devices: devicesOf(document, activity).filter((one) => one.device !== receiverId) }));
    assert.equal(dropped.document.activities.some((one) => one.attention !== undefined), false, model);
    assert.deepEqual(dropped.effects.map((one) => one.place), [{ kind: 'role', activity: now.id, role: 'Volume' }], model);
    assert.deepEqual(dropped.document.activities[activity]!.keys, now.keys, model);
    assert.deepEqual(resetSays(dropped), said('nothing'), model);
    // Kept with no role: no press either, and still no mark; reset, the same presses.
    const idle = kept(document, () => recipe.setActivity(document, now.id!, { devices: devicesOf(document, activity, { [receiver]: [] }) }));
    assert.deepEqual(keyEffects(idle), [], model);
    assert.equal(idle.document.activities.some((one) => one.attention !== undefined), false, model);
    assert.deepEqual(resetSays(idle), said('nothing'), model);
    // With the volume given to the device that stays, no press moves, and reset, every press sends its command instead.
    const taken = devicesOf(document, activity, { [keeper]: [...now.devices.find((one) => one.device === keeper)!.roles, 'Volume'] })
      .filter((one) => one.device !== receiverId);
    const given = recipe.setActivity(document, now.id!, { devices: taken });
    assert.deepEqual(keyEffects(given), [], model);
    assert.deepEqual(resetSays(given), said(keeper), model);
  }
  // The control: keeping every device as it was changes no press, and a reset of a map as worked out changes none.
  const document = reference('touch-test');
  assert.deepEqual(recipe.setActivity(document, 'a1', { devices: devicesOf(document, 0) }).effects, []);
  const worked = recipe.resetKeys(document, { activity: 'a1' }).document;
  assert.deepEqual(recipe.resetKeys(worked, { activity: 'a1' }).effects, []);
});

test('a mark is set and cleared by hand, follows a rename only where a key now names a device that is there, and changes no build', () => {
  for (const name of ['one-test', 'touch-test']) {
    const document = reference(name);
    const receiver = name === 'one-test' ? 'd3' : 'd2';
    const removed = recipe.remove(document, { device: receiver }).document;
    // By hand: a reason added after the one already there, with no device and no keys, its sentence trimmed.
    const marked = kept(removed, () => recipe.markAttention(removed, 'a1', '  the new receiver is not set up yet '));
    assert.deepEqual(marked.effects, []);
    assert.deepEqual(marked.document.activities[0]!.attention!.slice(1), [{ happened: 'marked', message: 'the new receiver is not set up yet' }], name);
    // Cleared, every reason goes, and only that activity's.
    const cleared = kept(marked.document, () => recipe.clearAttention(marked.document, 'a1'));
    assert.deepEqual(cleared.effects, []);
    assert.equal('attention' in cleared.document.activities[0]!, false, name);
    assert.ok(cleared.document.activities.slice(1).some((one) => one.attention !== undefined), name);
    // A mark changes no build: the document with every mark and with none build the same.
    let none = removed;
    for (const one of removed.activities) none = recipe.clearAttention(none, one.id!).document;
    assert.equal(none.activities.filter((one) => one.attention !== undefined).length, 0, name);
    assert.equal(builtDigest(build(marked.document)), builtDigest(build(none)), name);
  }
  // A sentence with nothing in it is refused; the control is the one above, accepted.
  assert.throws(() => recipe.markAttention(reference('one-test'), 'a1', ' '), (error: unknown) => {
    assert.ok(error instanceof recipe.ChangeRefused);
    assert.deepEqual([error.reason, error.place, error.message], ['invalid', { kind: 'attention', activity: 'a1' }, 'the reason activity TV kijken needs attention says nothing']);
    return true;
  });
  // A rename. Watch TV's Info chosen to send the receiver's Mute, then the receiver removed: Info sends nothing now, as
  // every key that sent the receiver's commands, so no key of the mark names a device that is there. Another device
  // then given the receiver's name and renamed again leaves the mark's device and what Info did as they were, a device
  // that is gone; renaming the LG TV changes nothing of the mark either.
  const touch = reference('touch-test');
  const chosen = recipe.setKey(touch, { owner: { activity: 'a1' }, key: 'Info' }, { device: 'd2', command: 'Mute' }).document;
  const removed = recipe.remove(chosen, { device: 'd2' }).document;
  const info = (document: Recipe): string => pressed(document.activities[0]!.attention![0]!.keys!.find((one) => one.key === 'Info')! as Json);
  assert.equal(info(removed), 'Info short: Denon AV Receiver Mute -> nothing');
  const borrowed = recipe.setDevice(recipe.setDevice(removed, 'd6', { name: 'Denon AV Receiver' }).document, 'd6', { name: 'Game Console' }).document;
  assert.equal(borrowed.activities[0]!.attention![0]!.device, 'Denon AV Receiver');
  assert.equal(info(borrowed), 'Info short: Denon AV Receiver Mute -> nothing');
  const renamed = recipe.setDevice(borrowed, 'd1', { name: 'Television' }).document;
  assert.deepEqual(renamed.activities[0]!.attention, borrowed.activities[0]!.attention);
});

test('the reader holds an activity\'s switch and its mark to their form', () => {
  // The reference opened, which states version 2, the version the two fields belong to.
  const base: Json = copy(reference('one-test'));
  const withActivity = (fields: Json): Json => { const json: Json = copy(base); Object.assign(json.activities[0], fields); return json; };
  const reason = { happened: 'device-removed', device: 'Denon', keys: [{ key: 'VolumeUp', press: 'short', was: { device: 'Denon', command: 'VolumeUp' }, now: NOTHING }], message: 'Denon was removed' };
  // The controls: each field in its form reads, and reads as it was written, an empty list of keys among them.
  assert.equal(readRecipe(withActivity({ enabled: false })).activities[0]!.enabled, false);
  const read = [reason, { ...reason, keys: [] }, { happened: 'marked', message: 'by hand' }];
  assert.deepEqual(readRecipe(withActivity({ attention: read })).activities[0]!.attention, read);
  const refusals: [Json, string][] = [
    [{ enabled: true }, 'activity TV kijken\'s enabled is true, which is said by leaving it out'],
    [{ enabled: 'no' }, 'activity TV kijken\'s enabled is not false'],
    [{ attention: [] }, 'activity TV kijken\'s attention'],
    [{ attention: [{ ...reason, happened: 'device-dropped' }] }, 'says device-dropped happened, which is none of device-removed, marked'],
    [{ attention: [{ happened: 'marked', device: 'Denon', message: 'x' }] }, 'names a device, and a mark set by hand names none'],
    [{ attention: [{ happened: 'device-removed', message: 'x' }] }, 'names no device, and device-removed happens to one'],
    [{ attention: [{ happened: 'marked', keys: reason.keys, message: 'x' }] }, 'names keys, and a mark set by hand names none'],
    [{ attention: [{ ...reason, keys: [{ ...reason.keys[0], press: 'twice' }] }] }, 'is pressed neither short, held nor double'],
    [{ attention: [{ ...reason, keys: [{ key: 'VolumeUp', press: 'short', sent: 'VolumeUp', now: NOTHING }] }] }, 'key 1'],
    [{ attention: [{ happened: 'marked' }] }, 'activity TV kijken\'s attention 1'],
  ];
  for (const [fields, words] of refusals) {
    assert.throws(() => readRecipe(withActivity(fields)), (error: unknown) => error instanceof RecipeError && error.message.includes(words), JSON.stringify(fields));
  }
  assert.equal(refusals.length, 10);
});
