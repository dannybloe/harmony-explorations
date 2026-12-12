/**
 * **A recipe's key choices built on the Harmony One**: a key an activity's map or a device
 * mode's map is given otherwise in the recipe, `RecipeKey`, sends the command it names, or nothing, and every other key
 * of every map is what the build without the choice gives. The recipe names each key by Logitech's word for it,
 * `VolumeUp`, `Info`, `VolumeMute`, and the family turns the word into its scan, `ONE_KEYPAD_KEYS` in
 * `families/harmony-one/recipekeys.ts`; the readers report scans, so what a build bound is read back by scan.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **The chosen key, and only it, changes.** The Harmony One's shared document of keys, screens and activities
 *    arranged by hand, `test/references/shared/one-arranged.json`, chooses seven keys of the test setup's, each on an
 *    activity or a device of its own: five activity keys, of which one runs a sequence and one does nothing, and two in
 *    device mode, of which one does nothing. Its build, made once for every test that reads it, and the test setup's
 *    with no key chosen are read through the codec's readers, `keyCodes` for an activity's map and
 *    `deviceModeMaps` for a device's own, every key of every map, and compared key by key: exactly seven keys differ,
 *    the ones chosen. The count is asserted, not a bound.
 * 2. **A chosen key sends the stated device's stated command.** The command is resolved by its catalogue name, and the
 *    expectation is read another way: off the stated device's own device mode in the build without the choice, the key
 *    that device's hard key table puts that command on, `ONE_HARD_KEYS` (Info on scan 10, VolumeUp on scan 3). Two
 *    routes, a name and a key table, meet on one code. TV kijken's Menu key sends the television's Settings, a command
 *    on no key of the television's own map, so there the code is held to be the television's and none its keys send.
 * 3. **The classic device mode case holds**: the receiver's VolumeUp on the television's volume up key in the
 *    television's device mode, a command of another device. The reader finds such a map: `deviceModeMaps` picks a
 *    device's mode as the largest that sends one device alone, under which a television mode sending the receiver's code
 *    is no device's map, and takes the device list's mode where that pick finds none, so all seven devices are found
 *    here.
 * 4. **An activity key may send a device the activity does not use**: Kodi kijken's Info sends the Denon's, a device
 *    that activity does not switch on. Nothing in the file refuses it; what the remote then does with the device's
 *    power is the person's, since the activity neither switches it on nor off.
 * 5. **Nothing is a swallow.** A key chosen to do nothing is an entry running opcode and operand 0, in device mode's
 *    map as in an activity's, which matches the key so no map below sees it, `reference/config-format/modes-and-keys.md`.
 *    Device mode's maps already swallow every key a device has no command for; an activity's map leaving
 *    a key out instead lets it fall to the maps below, which on the Harmony One are not read.
 * 6. **The choice is the only byte that moves.** The comparison of bytes needs builds of its own that differ in the
 *    chosen keys and nothing else: the test setup built three times with our record left out, as it is, with three
 *    keys chosen (two activity keys and one device mode key), and with two keys chosen to do nothing (one of each
 *    kind), each build made once and kept. Each chosen key replaces a key already bound, so the builds are the same
 *    length and differ in the chosen entries' bytes and the trailer checksum alone: the look, the screens and every
 *    builder after the composers come out the same, which the key reading alone could not show.
 * 7. **What is not built refuses by name**: a held press, a word no map binds, a device the recipe does not
 *    hold, a command the definition does not have; and a recipe stating keys for a family that builds none, the Harmony
 *    300 and 350 and the Harmony Touch's earlier setup file, both through the one build and through the family's own
 *    route, so that no route builds the file without the choice. The Harmony 600, 650 and 700 build key choices too,
 *    `test/families/harmony-600-650-700/recipekeys.test.ts`; here their own route is held to take a stated key to the
 *    shared composer rather than refuse it at the family.
 * 8. **A recipe with no key choices builds what it built before**: the references' fingerprints,
 *    `test/recipe/references.test.ts`, are unchanged, and the build here without choices, which the shared document's
 *    is held against, is checked against `one-test`'s recorded fingerprint too.
 * 9. **Naming a key by its word builds what naming it by its scan built.** Until the recipe named keys by word, a
 *    choice named its key by scan code, 3 for VolumeUp, 10 for Info and 9 for VolumeMute. The two builds with choices
 *    here were built from those scan documents by the code before the change, at the same moment, and their
 *    fingerprints recorded below; the same choices by word build to the same fingerprints, so the translation from
 *    a word to its scan inside the family moved no byte. The bench's own document, synced to the spare Harmony One
 *    by scan, is rebuilt by word in `packages/bench/test/harmony-one/one-key-choices-runs.test.ts` and equals the
 *    remote's bytes, a second sample of the same claim.
 * 10. **A sequence on an activity's key is built**: Plasma kijken's Info key runs the activity's sequence Radio in the
 *    shared document, the box's 1, two seconds and its 2, which the activity's Radio entry runs too. It is the only key
 *    of that activity's map that differs from the reference's, and sends the box's two codes. Read back through the
 *    takeover's reader of what a key and an entry run, codes by the number each spells and pauses by their length: a
 *    key and a screen entry, two places a sequence is run from, meet on one run.
 * 11. **The family's words are 37, one per keypad scan a map binds**, `ONE_KEYPAD_SCANS`, each scan once; a word not
 *    in it has no scan. That they are the drawing's words for the same scans is held on the drawing's side,
 *    `packages/silhouettes/test/recipekeys.test.ts`, since the codec does not depend on the drawing's package.
 *
 * **Controls.** The comparison finds no difference between a build and itself, and it rejects a wrong expectation: the
 * differences of the shared document's build are not those of a key one scan off. The byte check rejects the build with
 * choices against the base when the chosen entries are not allowed to differ.
 *
 * **Scope.** The Harmony One alone, skin 54. Read in configurations; no remote has
 * been given a configuration with a key chosen otherwise, so what the remote does with one is not checked.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import {
  activities, beginTakeover, buildFromRecipe, builtDigest, type Container, deviceModeMaps, devices, keyCodes, parse, readRecipe,
  type Recipe,
} from '../../../src/node.ts';
import { encodeOurRecord, handlerSets, modeRecords, taggedList, diffRanges } from '../../../src/internal.ts';
import { TRAILER_CHECKSUM_OFFSET } from '../../../src/container/gspm.ts';
import { composeSetup, AssemblyError, withOurRecord } from '../../../src/build.ts';
import { buildEmptyOneConfiguration } from '../../../src/families/harmony-one/empty.ts';
import { ONE_KEYPAD_SCANS, ONE_RECIPE_KEYS } from '../../../src/families/harmony-one/recipekeys.ts';
import { carriedCatalogue } from '../../../src/catalogue/carried.ts';
import { recordContentOf } from '../../../src/recipe/record.ts';
import { chooseByModel } from '../../../src/families/registry.ts';
import { readEarlierTouchSetupFile } from '../../../src/families/harmony-touch/earlierform.ts';
import { NotBuiltError } from '../../../src/support/contract.ts';
import { builtConfiguration } from '../../references/built.ts';
import { choicesIn, referenceCutTo, sharedBuilt, sharedDocument } from '../../references/shared.ts';

const REFERENCES = new URL('../../references/', import.meta.url);
type Json = Record<string, any>;
const recipeJson = (name: string): Json => JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8')) as Json;
const BUILT_AT = '2026-10-24T10:23:01';
/** `one-test`'s fingerprint as `references.json` records it. */
const ONE_TEST_SHA256 = (JSON.parse(readFileSync(new URL('references.json', REFERENCES), 'utf8')) as Json[])
  .find((one) => one.name === 'one-test')?.sha256 as string;

/**
 * An owner's whole map with `chosen` standing over it: each key and press chosen replaces the map's entry for it where
 * the map states one, and comes after the rest where it does not, since a key is stated once.
 */
function over(map: readonly Json[] | undefined, chosen: readonly Json[]): Json[] {
  const at = (one: Json): string => `${one.key}/${one.press ?? 'short'}`;
  const given = new Map(chosen.map((one) => [at(one), one]));
  return [
    ...(map ?? []).map((one) => given.get(at(one)) ?? one),
    ...chosen.filter((one) => !(map ?? []).some((each) => at(each) === at(one))),
  ];
}

/**
 * The test setup with keys chosen: per device or activity by name, the keys its map is given; and per activity by name,
 * items added to the end of its screen, where a sequence a key runs is written so the reader finds it the activity's.
 */
function withKeys(
  chosen: { devices?: Record<string, Json[]>; activities?: Record<string, Json[]>; screens?: Record<string, Json[]> },
  name = 'one-test',
): Json {

  const json = structuredClone(recipeJson(name));
  for (const device of json.devices as Json[]) if (chosen.devices?.[device.name] !== undefined) device.keys = over(device.keys, chosen.devices[device.name]!);
  for (const activity of json.activities as Json[]) {
    if (chosen.activities?.[activity.name] !== undefined) activity.keys = over(activity.keys, chosen.activities[activity.name]!);
    if (chosen.screens?.[activity.name] !== undefined) activity.screen = [...(activity.screen ?? []), ...chosen.screens[activity.name]!];
  }

  return json;

}

/**
 * The configuration a document builds, our record left out: the record carries the document whole, so it differs
 * between two documents that choose different keys, and the claims here are about the chosen entries alone.
 */
const configuration = (json: Json): Container => parse(builtConfiguration(json, { builtAt: BUILT_AT, record: false }).bytes);

/** The device's setup name as the configuration spells its label. */
const spoken = (name: string | undefined): string => (name ?? '?').replaceAll('_', ' ');
const sent = (codes: readonly { group: number; code: number }[]): string => codes.map((one) => `${one.group}.${one.code}`).join('+');

/**
 * Every key of every map, through the readers: an activity's keypad map, `keyCodes` over its set, and each device's
 * own, `deviceModeMaps`, as what each key's press sends; and the keys either kind of map swallows, read off the maps'
 * tagged lists, which no reader reports since a swallow sends nothing.
 */
function keyMaps(c: Container): Map<string, string> {
  const out = new Map<string, string>();
  const codes = keyCodes(c);
  for (const activity of activities(c)) {
    for (const key of codes.filter((one) => one.where === 'set' && one.index === activity.set && one.event === 2)) {
      out.set(`activity ${spoken(activity.name)} scan ${key.scan}`, sent(key.codes));
    }
    for (const entry of taggedList(c, handlerSets(c)?.addresses[activity.set as number] as number)?.entries ?? []) {
      if (entry.tag >> 6 === 2 && entry.opcode === 0) out.set(`activity ${spoken(activity.name)} scan ${entry.tag & 0x3f}`, 'nothing');
    }
  }
  const named = new Map(devices(c).map((one) => [one.group, spoken(one.name)]));
  for (const map of deviceModeMaps(c)) {
    const device = named.get(map.group);
    for (const key of map.keypad.filter((one) => one.event === 2)) out.set(`device ${device} scan ${key.scan}`, sent(key.codes));
    for (const entry of taggedList(c, (modeRecords(c) ?? [])[map.mode]?.start as number)?.entries ?? []) {
      if (entry.tag >> 6 === 2 && entry.opcode === 0 && entry.tag & 0x3f && (entry.tag & 0x3f) < 43) {
        out.set(`device ${device} scan ${entry.tag & 0x3f}`, 'nothing');
      }
    }
  }
  return out;
}

/** The keys whose binding differs between two readings, each with what it is in the second. */
function differences(before: Map<string, string>, after: Map<string, string>): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const key of new Set([...before.keys(), ...after.keys()])) {
    if (before.get(key) !== after.get(key)) out[key] = after.get(key);
  }
  return out;
}

/** The blob offsets of the press entry for `scan` in a tagged list at `address`, as a range. */
function entryRange(c: Container, address: number, scan: number): { start: number; end: number } {
  const list = taggedList(c, address);
  const index = list?.entries.findIndex((one) => one.tag === (0x80 | scan)) ?? -1;
  assert.ok(list !== undefined && index >= 0, `an entry for scan ${scan}`);
  const stride = list.wide ? 5 : 4;
  const start = list.start + (list.wide ? 2 : 1) + stride * index;
  return { start, end: start + stride };
}

/** Whether every byte where `a` and `b` differ is inside one of `allowed` or the trailer checksum. */
function onlyInside(a: Container, b: Container, allowed: readonly { start: number; end: number }[]): boolean {
  assert.equal(a.blob.length, b.blob.length, 'the two builds are the same length');
  const trailer = { start: b.blob.length - TRAILER_CHECKSUM_OFFSET, end: b.blob.length - TRAILER_CHECKSUM_OFFSET + 2 };
  return diffRanges(a.blob, b.blob).every((run) => [...allowed, trailer].some((one) => run.start >= one.start && run.start + run.length <= one.end));
}

const setOf = (c: Container, name: string): number => handlerSets(c)?.addresses[activities(c).find((one) => spoken(one.name) === name)?.set as number] as number;
const modeOf = (c: Container, name: string): number => {
  const group = devices(c).find((one) => spoken(one.name) === name)?.group;
  return (modeRecords(c) ?? [])[deviceModeMaps(c).find((one) => one.group === group)?.mode as number]?.start as number;
};

/** A build parsed once for the tests of this file, which only read it. */
const PARSED = new Map<string, Container>();
const parsedOnce = (name: string, bytes: () => Uint8Array): Container => {

  let container = PARSED.get(name);
  if (container === undefined) PARSED.set(name, container = parse(bytes()));

  return container;

};

/** The shared document that chooses seven keys, `shared/one-arranged.json`, as its file states it and built. */
const arrangedDocument = (): Json => sharedDocument('one-arranged') as Json;
const arranged = (): Container => parsedOnce('one-arranged', () => sharedBuilt('one-arranged').bytes);

/**
 * The test setup with no key chosen: this file's own build of it without our record, `built().base`, which the
 * comparison of bytes needs anyway and which is the reference's build less the record, the first test below. A key's
 * binding is the same with the record and without, so the shared document's build is held against it.
 */
const unarranged = (): Container => built().base;

/**
 * The keys a document chooses, by the device or activity that states them: each key's word and what it does, of the
 * keys its whole map states otherwise than the model's rules work them out.
 */
function keysStated(json: Json): Record<string, [string, unknown][]> {

  const document = json as unknown as Recipe;
  const out: Record<string, [string, unknown][]> = {};
  const kinds = [['device', 'devices'], ['activity', 'activities']] as const;

  for (const [kind, member] of kinds) {
    document[member].forEach((owner, at) => {
      const chosen = choicesIn(document, member, at);
      if (chosen !== undefined) out[`${kind} ${owner.name}`] = chosen.map((one) => [one.key, one.action]);
    });
  }

  return out;

}

// The three builds the comparison of bytes and the recorded fingerprints need, each made once and kept, `built.ts`:
// about nine seconds each where none is kept, the slow tier.
let builds: { base: Container; chosen: Container; nothing: Container } | undefined;
const built = () => {
  builds ??= {
    base: configuration(recipeJson('one-test')),
    chosen: configuration(withKeys({
      devices: { 'LG TV': [{ key: 'VolumeUp', action: { device: 'Denon', command: 'VolumeUp' } }] },
      activities: {
        'TV kijken': [{ key: 'Info', action: { device: 'LG TV', command: 'Info' } }],
        Muziek: [{ key: 'Info', action: { device: 'Denon', command: 'Info' } }],
      },
    })),
    nothing: configuration(withKeys({
      devices: { Denon: [{ key: 'VolumeMute', action: { nothing: true } }] },
      activities: { 'TV kijken': [{ key: 'VolumeMute', press: 'short', action: { nothing: true } }] },
    })),
  };
  return builds;
};

test('without key choices the test setup builds to the fingerprint its reference recorded', slow(), () => {
  const { base } = built();
  // Built here without our record; the reference's fingerprint is of the build with it, which is this one and the record.
  const json = recipeJson('one-test');
  const bytes = withOurRecord(base.blob, encodeOurRecord(recordContentOf(readRecipe(json), json)));
  assert.equal(builtDigest({ kind: 'configuration', model: 'Harmony One', skin: 54, bytes, leftOut: [], cutNames: [], untranslated: [] }), ONE_TEST_SHA256);
});

/**
 * The fingerprints of the two builds with choices, at `BUILT_AT`, 981977 bytes each. A colour key's word on its circle
 * and every activity's own help are the build's defaults: measured once, the same two documents with their sixteen
 * colour key entries stated as showing nothing and `activityHelp` false build to the fingerprints of the same choices
 * named by scan (3, 10 and 9), `f582e992...` and `0918cc90...`, so the word for a key builds what its scan built and
 * the two defaults are the whole difference. That was before USB Connected drew its notice, which the test setup
 * states, `usbNotice`, and which moved both fingerprints since.
 */
const BY_WORD_SHA256 = {
  chosen: 'db6bf73677a722adc38d0c283f265f69248421d3d399e2d43c34003fe7e15a97',
  nothing: '6e41dcd83155f2b0c7c210a611046846cdd1d3b5c5df8f3e8cb232d8db23f5fe',
};
const digestOf = (c: Container): string => builtDigest({ kind: 'configuration', model: 'Harmony One', skin: 54, bytes: c.blob, leftOut: [], cutNames: [], untranslated: [] });

test('the choices named by word build to the fingerprints recorded for them, which with the colour keys drawn as before are the ones the same choices named by scan built to', slow(), () => {
  const { base, chosen, nothing } = built();
  assert.equal(digestOf(chosen), BY_WORD_SHA256.chosen);
  assert.equal(digestOf(nothing), BY_WORD_SHA256.nothing);
  // The control: the three builds are three files, so a fingerprint here tells a choice from no choice.
  assert.equal(new Set([digestOf(base), digestOf(chosen), digestOf(nothing)]).size, 3);
});

test('the Harmony One offers 37 keys by word, one for each keypad scan its maps bind and each scan once, and a word not among them has no scan', () => {
  const { keys } = ONE_RECIPE_KEYS;
  assert.equal(keys.length, 37);
  assert.equal(new Set(keys).size, 37);
  const scans = keys.map((key) => ONE_RECIPE_KEYS.scanOf(key));
  assert.deepEqual([...scans].sort((a, b) => (a as number) - (b as number)), [...ONE_KEYPAD_SCANS].sort((a, b) => a - b));
  assert.equal(ONE_KEYPAD_SCANS.size, 37);
  // The control for that comparison: the words without Enter's give 36 scans, which it rejects.
  const withoutEnter = scans.filter((scan) => scan !== 13).sort((a, b) => (a as number) - (b as number));
  assert.notDeepEqual(withoutEnter, [...ONE_KEYPAD_SCANS].sort((a, b) => a - b));
  // The words the drawing and the reference give the keys this file's builds choose, by the scans the readers report.
  assert.deepEqual(['VolumeUp', 'Info', 'VolumeMute', 'Enter'].map((key) => ONE_RECIPE_KEYS.scanOf(key)), [3, 10, 9, 13]);
  // The control: the keys the drawing names that no map binds, a touch key and a number have no scan.
  for (const key of ['Activities', 'Help', 'Off', 'ScreenNext', 'Favorites', '3']) assert.equal(ONE_RECIPE_KEYS.scanOf(key), undefined, key);
});

/** The scan of a key by Logitech's word for it. */
const scanOf = (word: string): number => {

  const scan = ONE_RECIPE_KEYS.scanOf(word);
  assert.ok(scan !== undefined, `${word} is a key of the Harmony One`);

  return scan;

};

test('the seven keys the shared document chooses, five activity keys and two in device mode, are the only keys of every map that change, each sending the command named', slow(), () => {

  // The cases are the document's, each on an activity or a device of its own.
  assert.deepEqual(keysStated(arrangedDocument()), {
    'device LG TV': [['VolumeUp', { device: 'Denon', command: 'VolumeUp' }]],
    'device Sony HT': [['VolumeMute', { nothing: true }]],
    'activity TV kijken': [['Info', { device: 'LG TV', command: 'Info' }], ['Menu', { device: 'LG TV', command: 'Settings' }]],
    'activity Film kijken': [['VolumeMute', { nothing: true }]],
    'activity Kodi kijken': [['Info', { device: 'Denon', command: 'Info' }]],
    'activity Plasma kijken': [['Info', { sequence: 'Radio' }]],
  });
  assert.deepEqual([scanOf('VolumeUp'), scanOf('Info'), scanOf('VolumeMute'), scanOf('Menu')], [3, 10, 9, 40]);

  const before = keyMaps(unarranged());
  const after = keyMaps(arranged());
  // The readers find every device's map in both, the television's sending the receiver's code among them.
  assert.equal(deviceModeMaps(unarranged()).length, 7);
  assert.equal(deviceModeMaps(arranged()).length, 7);

  // The expectations read off the stated devices' own maps in the build without the choice: Kodi kijken's Info the
  // Denon's, a device that activity does not use, and Plasma kijken's the box's 1 and then its 2, the sequence's.
  const expected = {
    'activity TV kijken scan 10': before.get('device LG TV scan 10'),
    'activity Kodi kijken scan 10': before.get('device Denon scan 10'),
    'activity Plasma kijken scan 10': `${before.get(`device KPN scan ${scanOf('Number1')}`)}+${before.get(`device KPN scan ${scanOf('Number2')}`)}`,
    'device LG TV scan 3': before.get('device Denon scan 3'),
  };
  for (const [key, codes] of Object.entries(expected)) assert.ok(codes !== undefined && !codes.includes('undefined') && codes !== before.get(key), `${key} changes`);

  // TV kijken's Menu key sends the television's Settings, which no key of the television's own map sends, so no map
  // states the code: it is one of the television's group, and none its own keys send.
  const changed = differences(before, after);
  const settings = changed['activity TV kijken scan 40'];
  const television = devices(arranged()).find((one) => spoken(one.name) === 'LG TV')!.group;
  assert.match(settings ?? '', new RegExp(`^${television}\\.[0-9]+$`));
  const ownKeys = [...before].filter(([key]) => key.startsWith('device LG TV scan ')).map(([, codes]) => codes);
  assert.equal(ownKeys.length, 37, 'the television\'s own keys, counted');
  assert.ok(!ownKeys.includes(settings!), 'no key of the television\'s own sends its Settings');

  assert.deepEqual(changed, {
    ...expected,
    'activity TV kijken scan 40': settings,
    'activity Film kijken scan 9': 'nothing',
    'device Sony HT scan 9': 'nothing',
  });
  assert.equal(Object.keys(changed).length, 7);

});

test('a key chosen to do nothing is swallowed in an activity\'s map and in device mode\'s, where the reference sends a code', slow(), () => {
  const before = keyMaps(unarranged());
  const after = keyMaps(arranged());
  // Film kijken's mute key and the home theatre's own, in the shared document; that no other key changes is the test above.
  for (const key of ['activity Film kijken scan 9', 'device Sony HT scan 9']) {
    assert.match(before.get(key) ?? '', /^[0-9]+\.[0-9]+$/, `${key} sends a code without the choice`);
    assert.equal(after.get(key), 'nothing', key);
  }
  // The control: an activity whose mute key the document leaves alone sends what the reference's sends.
  assert.equal(after.get('activity Muziek scan 9'), before.get('activity Muziek scan 9'));
  assert.notEqual(after.get('activity Muziek scan 9'), 'nothing');
});

test('the chosen entries and the trailer checksum are the only bytes that differ from the build without the choices', slow(), () => {
  const { base, chosen, nothing } = built();
  const chosenEntries = [
    entryRange(chosen, setOf(chosen, 'TV kijken'), 10), entryRange(chosen, setOf(chosen, 'Muziek'), 10),
    entryRange(chosen, modeOf(chosen, 'LG TV'), 3),
  ];
  assert.ok(onlyInside(base, chosen, chosenEntries));
  assert.ok(onlyInside(base, nothing, [entryRange(nothing, setOf(nothing, 'TV kijken'), 9), entryRange(nothing, modeOf(nothing, 'Denon'), 9)]));
  // Control: with one chosen entry not allowed to differ, the same check finds the bytes that did.
  assert.equal(onlyInside(base, chosen, chosenEntries.slice(1)), false);
});

test('control: the key comparison finds nothing between a build and itself, and rejects an expectation one scan off', slow(), () => {
  assert.deepEqual(differences(keyMaps(unarranged()), keyMaps(unarranged())), {});
  // The main test's keys, given one scan off for one of the seven: the comparison has to reject them.
  const found = Object.keys(differences(keyMaps(unarranged()), keyMaps(arranged()))).sort();
  const right = [
    'activity Film kijken scan 9', 'activity Kodi kijken scan 10', 'activity Plasma kijken scan 10', 'activity TV kijken scan 10',
    'activity TV kijken scan 40', 'device LG TV scan 3', 'device Sony HT scan 9',
  ];
  assert.deepEqual(found, right);
  assert.throws(() => assert.deepEqual(found, right.map((key) => (key === 'activity Kodi kijken scan 10' ? 'activity Kodi kijken scan 11' : key))), assert.AssertionError);
});

// ---------------------------------------------------------------------------------------------------------------
// Refusals. Each before any device is composed, onto one empty Harmony One shared by all, through the composer every
// recipe of the Harmony One's goes through, `composeSetup`; and the same refusal through the one build, once.

let donor: Uint8Array | undefined;
const refusedOnTheOne = (chosen: Parameters<typeof withKeys>[0], message: RegExp, kind: typeof AssemblyError | typeof NotBuiltError = AssemblyError): void => {
  donor ??= buildEmptyOneConfiguration({ skin: 54, builtAt: BUILT_AT, blend: false }).bytes;
  // Cut to TV kijken and its three devices, the television, the box and the Denon, which every choice here names:
  // a refusal comes before anything is composed, and the control that composes needs no more than what is refused.
  const recipe = readRecipe(referenceCutTo(withKeys(chosen) as Recipe, ['TV kijken']));
  assert.throws(() => composeSetup(recipe, { donor: donor as Uint8Array, builtAt: BUILT_AT, archive: carriedCatalogue(recipe) as never }),
    (error: unknown) => error instanceof kind && message.test(error.message));
};

test('a held press answers not built, and a scan no map binds, an unknown device and an unknown command are each refused by name', () => {
  // Not built rather than refused: a held press, is in the contract.
  refusedOnTheOne({ activities: { 'TV kijken': [{ key: 'Info', press: 'held', action: { device: 'KPN', command: 'Info' } }] } },
    /^composeSetupParts for the activity TV kijken's Info key, held is not built yet$/, NotBuiltError);
  // The Activities key is on the keypad and no map binds it; ScreenNext is the page strip beside the screen; and
  // Favorites is a word of the Harmony Touch's that the Harmony One has no key of.
  refusedOnTheOne({ devices: { KPN: [{ key: 'Activities', action: { nothing: true } }] } }, /^the device KPN's Activities key: Activities is no key the Harmony One's maps bind$/);
  refusedOnTheOne({ activities: { 'TV kijken': [{ key: 'ScreenNext', action: { nothing: true } }] } }, /^the activity TV kijken's ScreenNext key: ScreenNext is no key/);
  refusedOnTheOne({ activities: { 'TV kijken': [{ key: 'Favorites', action: { nothing: true } }] } }, /^the activity TV kijken's Favorites key: Favorites is no key/);
  refusedOnTheOne({ devices: { 'LG TV': [{ key: 'VolumeUp', action: { device: 'Yamaha', command: 'VolumeUp' } }] } },
    /^the device LG TV's VolumeUp key sends a command of Yamaha, which is no device of the recipe$/);
  refusedOnTheOne({ devices: { 'LG TV': [{ key: 'VolumeUp', action: { device: 'Denon', command: 'VolumeUpLouder' } }] } },
    /^the device LG TV's VolumeUp key sends VolumeUpLouder, which Denon's definition does not have$/);
  // The one build answers the same, not built.
  const heldInfo = withKeys({ activities: { 'TV kijken': [{ key: 'Info', press: 'held', action: { device: 'KPN', command: 'Info' } }] } });
  assert.throws(() => buildFromRecipe(heldInfo, { builtAt: BUILT_AT }),
    (error: unknown) => error instanceof NotBuiltError);
});

test('a sequence of the activity\'s own on its Info key is the only key of the activity that changes, and runs what the Radio entry runs', slow(), () => {
  // Plasma kijken in the shared document: its Info key runs Radio, the reference's own sequence, which its screen's
  // Radio entry runs too.
  const document = arrangedDocument() as unknown as Recipe;
  const at = document.activities.findIndex((one) => one.name === 'Plasma kijken');
  const stated = (document.activities as unknown as Json[])[at]!;
  assert.deepEqual(choicesIn(document, 'activities', at), [{ key: 'Info', action: { sequence: 'Radio' } }]);
  assert.ok((stated.screen as Json[]).some((one) => one.sequence === 'Radio'));
  assert.deepEqual(stated.sequences[0], { name: 'Radio', steps: [{ device: 'KPN', command: '1' }, { pause: 20 }, { device: 'KPN', command: '2' }] });

  const chosen = arranged();
  // The Info key of Plasma kijken alone, and it sends the box's two codes.
  const changed = differences(keyMaps(unarranged()), keyMaps(chosen));
  const ofPlasma = Object.keys(changed).filter((key) => key.startsWith('activity Plasma kijken '));
  assert.deepEqual(ofPlasma, ['activity Plasma kijken scan 10']);
  const box = devices(chosen).find((one) => spoken(one.name) === 'KPN')!.group;
  assert.deepEqual(changed['activity Plasma kijken scan 10']?.split('+').map((one) => Number(one.split('.')[0])), [box, box]);
  // What the key runs is what the Radio entry runs, codes by number and the pause by its length, read off the
  // configuration by the reader a takeover reads a key and an entry with.
  const read = beginTakeover(chosen).activities.find((one) => one.name === 'Plasma kijken')!;
  assert.ok(read.screen !== 'none' && read.screen !== 'not-read');
  const radio = read.screen.find((one) => one.label === 'Radio')!;
  const info = read.keys.find((one) => one.key === 'Info')!;
  assert.deepEqual(info.steps, radio.steps);
  assert.deepEqual(info.steps.map((one) => ('pause' in one ? one.pause : 'code')), ['code', 20, 'code']);
  // The control: a code of the run is a number, so two runs of other codes would differ.
  assert.ok(info.steps.every((one) => 'pause' in one || /^[0-9a-f]+$/.test(one.number ?? '')));
  // And on the reference, whose Info key no sequence is on, the key runs one code and not the entry's run.
  const plain = beginTakeover(unarranged()).activities.find((one) => one.name === 'Plasma kijken')!;
  assert.equal(plain.keys.find((one) => one.key === 'Info')!.steps.length, 1);
});

test('control: the refusal check fails where the refusal names another thing than expected', () => {
  // A held press refused, and expected to be refused as a sequence: the check has to reject it.
  assert.throws(() => refusedOnTheOne({ activities: { 'TV kijken': [{ key: 'Info', press: 'held', action: { nothing: true } }] } },
    /a sequence on a key is not built yet/), (error: unknown) => error instanceof assert.AssertionError);
});

test('control: the refusal check fails on a recipe whose choice is one the build makes', slow(), () => {
  assert.throws(() => refusedOnTheOne({ activities: { 'TV kijken': [{ key: 'Info', action: { nothing: true } }] } }, /./),
    (error: unknown) => error instanceof assert.AssertionError);
});

test('every family that builds no key choice of an owner answers not built for a recipe stating one, through the one build and through its own route', () => {
  const key = [{ key: 'VolumeUp', action: { nothing: true } }];
  for (const name of ['h350-test']) {
    const json = recipeJson(name);
    const first = (json.activities as Json[])[0] as Json;
    first.keys = key;
    // The Harmony 300 and 350's family builds a device's key and no activity's, whose activity has no map: an
    // activity's key choice is a button in an activity sending another command, and the one build names the family
    // and the place.
    assert.throws(() => buildFromRecipe(json, { builtAt: BUILT_AT, account: {} as never }),
      (error: unknown) => error instanceof NotBuiltError
        && error.contract === `buildFromRecipe for the activity ${first.name}'s VolumeUp key on ${chooseByModel(json.model).family.name}`,
      name);
  }
  // The control: the Harmony Touch builds a key choice its places take, so the one build goes past the
  // keys and stops only at the account it is not given.
  const touchKeyed = recipeJson('touch-test');
  ((touchKeyed.devices as Json[])[0] as Json).keys = key;
  assert.throws(() => buildFromRecipe(touchKeyed, { builtAt: BUILT_AT }), /no account was given/);
  // The family's own route, which a script may take without the one build.
  const h350 = readRecipe({ ...recipeJson('h350-test'), activities: (recipeJson('h350-test').activities as Json[]).map((one, k) => (k === 0 ? { ...one, keys: key } : one)) });
  const noScreen = chooseByModel(h350.model);
  assert.throws(() => noScreen.family.kind === 'compiled' && noScreen.family.fromRecipe?.(h350, noScreen.skin, { builtAt: BUILT_AT, archive: carriedCatalogue(h350) as never }),
    (error: unknown) => error instanceof NotBuiltError && /^composeNoScreenSetup for the activity /.test(error.contract));
  // A Harmony Touch's setup file of the earlier form takes its keys from its own block and refuses the recipe's.
  const touch = JSON.parse(readFileSync(new URL('../harmony-touch/touch-test-earlier-form.json', import.meta.url), 'utf8')) as Json;
  (touch.activities as Json[])[0]!.keys = key;
  assert.throws(() => readEarlierTouchSetupFile(touch), /a Harmony Touch's keys are built from its own part/);
});

test('the Harmony 600 family\'s own route takes a recipe stating keys to the shared composer, which judges each key by the family\'s words', () => {
  const recipe = readRecipe(withKeys({ devices: {} }, 'h600-five'));
  const first = recipe.devices[0]!;
  const four = chooseByModel(recipe.model);
  const keyed = (key: { key: string; press?: 'held' }) => ({ ...recipe, devices: [{ ...first, keys: [{ ...key, action: { nothing: true as const } }] }, ...recipe.devices.slice(1)] });
  const route = (one: ReturnType<typeof keyed>) => () => four.family.kind === 'compiled' && four.family.fromRecipe?.(one, four.skin, { builtAt: BUILT_AT, archive: carriedCatalogue(one) as never });
  // The family states its keys, so a key choice is no longer refused as a whole: a held press is judged as one,
  // and a word of the Harmony One's that is no key of this family is refused by the family's name.
  assert.throws(route(keyed({ key: 'VolumeUp', press: 'held' })),
    (error: unknown) => error instanceof NotBuiltError
      && error.contract === `composeSetupParts for the device ${first.name}'s VolumeUp key, held`);
  assert.throws(route(keyed({ key: 'Activities' })),
    (error: unknown) => error instanceof AssemblyError
      && error.message === `the device ${first.name}'s Activities key: Activities is no key the Harmony 600, 650 and 700's maps bind`);
});
