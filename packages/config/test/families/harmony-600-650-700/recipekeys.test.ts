/**
 * **A document's key choices built on the Harmony 600, 650 and 700**: a key an activity's map
 * or a device mode's map is given otherwise in the document, `RecipeKey`, sends the command it names, or nothing, and
 * every other key of every map is what the build without the choice gives. The document names each key by Logitech's
 * word for it, `Info`, `VolumeMute`, `VolumeUp`, and the family turns the word into its scan,
 * `families/harmony-600-650-700/recipekeys.ts`; the readers report scans, so what a build bound is read back by scan.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **The chosen keys, and only they, change.** The Harmony 650 test setup of the references, `h650-test`, is built
 *    from nothing twice: as it is, and with three keys chosen: an activity's key given another device's command, TV
 *    kijken's Info the LG TV's where its rule gives the KPN's; an activity's key given nothing, Film kijken's mute; and
 *    a device's own key given another device's command, the LG TV's volume up the Denon's, the classic case. Every key
 *    of every map is read back through the codec's readers, `keyCodes` for an activity's map and `deviceModeMaps` for a
 *    device's own, and compared key by key with the build without the choices: exactly three keys differ, the ones
 *    chosen. The count is asserted, not a bound.
 * 2. **A chosen key sends the stated device's stated command.** The command is resolved by its catalogue name, and the
 *    expectation is read another way: off the stated device's own device mode in the build without the choice, the key
 *    that device's hard key table puts that command on (Info on scan 36, VolumeUp on scan 14). Two routes, a name and a
 *    key table, meet on one code.
 * 3. **Nothing is a swallow.** A key chosen to do nothing is an entry running opcode and operand 0, which matches the key
 *    so no map below sees it, `reference/config-format/modes-and-keys.md`.
 * 4. **The choices are the only bytes that move.** Each chosen key replaces a key already bound, so the two builds are
 *    the same length and differ in the chosen entries' bytes and the trailer checksum alone: the screens, the wiring
 *    and every generator after the composers come out the same, which the key reading alone could not show.
 * 5. **A document with no key choices builds what it built before**: the build here without choices, with our record
 *    put in, is `h650-test`'s recorded fingerprint; `test/recipe/references.test.ts` holds every reference's.
 * 6. **The family's words are 41, one per scan of its hard key table**, each scan once; a word not among them has no
 *    scan. That they are the drawing's words for the same scans is held on the drawing's side,
 *    `packages/silhouettes/test/recipekeys.test.ts`, since the codec does not depend on the drawing's package.
 * 7. **What is not built refuses by name**, before any device is composed: a held press, and a word the family's maps
 *    bind no key of, a screen key, an activity key and Help. A sequence on a key whose pause no instruction can carry,
 *    longer than 25.5 seconds, is refused as the build's own refusal when it is composed.
 * 8. **A sequence on an activity's key is built**: Plasma kijken's Info key given a sequence of the
 *    activity's own, the box's 1, two seconds and its 2, by the commands' names, is the only key of every map that
 *    changes, and runs what the activity's Radio entry runs, the reference's own sequence of the same steps. Read back
 *    through the takeover's reader of what a key and an entry run, codes by the number each spells and pauses by their
 *    length: a key and a screen entry, two places a sequence is run from, meet on one run. On this family a sequence
 *    sends each command's one block copy, so the codes are not the box's own keys' codes, and the numbers
 *    they spell are what is compared.
 *
 * **Controls.** The comparison finds no difference between a build and itself, and it rejects a wrong expectation: the
 * differences of the build with choices are not those of a key one scan off. The byte check rejects the build with
 * choices against the base when one chosen entry is not allowed to differ.
 *
 * **Scope.** The Harmony 650, skin 72, whose reference this is; the Harmony 600 and 700 share the family, its key table
 * and its composer, and their references' maps are held to their builds in `recipemaps.test.ts`, not their choices.
 * Read in configurations; no remote has been given a configuration with a key chosen otherwise, so what the remote does
 * with one is not checked.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import {
  activities, beginTakeover, buildFromRecipe, builtDigest, type Container, deviceModeMaps, devices, keyCodes, parse, readRecipe,
} from '../../../src/node.ts';
import { diffRanges, encodeOurRecord, handlerSets, modeRecords, taggedList } from '../../../src/internal.ts';
import { AssemblyError, withOurRecord } from '../../../src/build.ts';
import { ComposeError } from '../../../src/support/refusal.ts';
import { TRAILER_CHECKSUM_OFFSET } from '../../../src/container/gspm.ts';
import { carriedCatalogue } from '../../../src/catalogue/carried.ts';
import { recordContentOf } from '../../../src/recipe/record.ts';
import { chooseByModel } from '../../../src/families/registry.ts';
import { FOUR_SLOT_KEYPAD_SCANS, FOUR_SLOT_RECIPE_KEYS } from '../../../src/families/harmony-600-650-700/recipekeys.ts';
import { NotBuiltError } from '../../../src/support/contract.ts';
import { builtConfiguration } from '../../references/built.ts';

const REFERENCES = new URL('../../references/', import.meta.url);
type Json = Record<string, any>;
const recipeJson = (name: string): Json => JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8')) as Json;
const REFERENCE = (JSON.parse(readFileSync(new URL('references.json', REFERENCES), 'utf8')) as Json[])
  .find((one) => one.name === 'h650-test') as Json;
const BUILT_AT = REFERENCE.builtAt as string;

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
 * sequences added to its own, so a key may run one by its name.
 */
function withKeys(chosen: { devices?: Record<string, Json[]>; activities?: Record<string, Json[]>; sequences?: Record<string, Json[]> }): Json {

  const json = structuredClone(recipeJson('h650-test'));
  for (const device of json.devices as Json[]) if (chosen.devices?.[device.name] !== undefined) device.keys = over(device.keys, chosen.devices[device.name]!);
  for (const activity of json.activities as Json[]) {
    if (chosen.activities?.[activity.name] !== undefined) activity.keys = over(activity.keys, chosen.activities[activity.name]!);
    if (chosen.sequences?.[activity.name] !== undefined) activity.sequences = [...(activity.sequences ?? []), ...chosen.sequences[activity.name]!];
  }

  return json;

}

/**
 * The configuration a document builds, our record left out: the record carries the document whole, so it differs
 * between two documents that choose different keys, and the claims here are about the chosen entries alone.
 */
const configuration = (json: Json): Container => {
  // Every build here is one a test reads back, so each is made once and kept, `../../references/built.ts`.
  return parse(builtConfiguration(json, { builtAt: BUILT_AT, record: false }).bytes);
};

/** The device's setup name as the configuration spells its label. */
const spoken = (name: string | undefined): string => (name ?? '?').replaceAll('_', ' ');
const sent = (codes: readonly { group: number; code: number }[]): string => codes.map((one) => `${one.group}.${one.code}`).join('+');

/**
 * Every key of every map, through the readers: an activity's keypad map, `keyCodes` over its set, and each device's
 * own, `deviceModeMaps`, as what each key's press sends; and the keys either kind of map swallows, read off the maps'
 * tagged lists, which no reader reports since a swallow sends nothing. A device mode's swallows are read on the keypad's
 * scans alone, since its corners and its key under Devices are entries of another kind.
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
      if (entry.tag >> 6 === 2 && entry.opcode === 0 && FOUR_SLOT_KEYPAD_SCANS.has(entry.tag & 0x3f)) {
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

/** The three choices: two of an activity's keys, one given another device's command and one nothing, and a device's own. */
const CHOSEN = {
  devices: { 'LG TV': [{ key: 'VolumeUp', action: { device: 'Denon', command: 'VolumeUp' } }] },
  activities: {
    'TV kijken': [{ key: 'Info', action: { device: 'LG TV', command: 'Info' } }],
    'Film kijken': [{ key: 'VolumeMute', action: { nothing: true } }],
  },
};

// The two builds, each made when the first test asks for it and parsed once for every test here: the slow tier.
// Apart, so that a test reading the build without the choices alone does not wait for the one with them.
const builds: { base?: Container; chosen?: Container } = {};

const built = () => ({

  get base(): Container {
    return builds.base ??= configuration(recipeJson('h650-test'));
  },

  get chosen(): Container {
    return builds.chosen ??= configuration(withKeys(CHOSEN));
  },

});

test('without key choices the Harmony 650 test setup builds to the fingerprint its reference recorded', slow(), () => {
  const { base } = built();
  // Built here without our record; the reference's fingerprint is of the build with it, which is this one and the record.
  const json = recipeJson('h650-test');
  const bytes = withOurRecord(base.blob, encodeOurRecord(recordContentOf(readRecipe(json), json)));
  assert.equal(builtDigest({ kind: 'configuration', model: 'Harmony 650', skin: 72, bytes, leftOut: [], cutNames: [], untranslated: [] }), REFERENCE.sha256);
});

test('the Harmony 600, 650 and 700 offer 41 keys by word, one for each scan of their hard key table and each scan once, and a word not among them has no scan', () => {
  const { keys } = FOUR_SLOT_RECIPE_KEYS;
  assert.equal(keys.length, 41);
  assert.equal(new Set(keys).size, 41);
  const scans = keys.map((key) => FOUR_SLOT_RECIPE_KEYS.scanOf(key) as number).sort((a, b) => a - b);
  assert.deepEqual(scans, [...FOUR_SLOT_KEYPAD_SCANS].sort((a, b) => a - b));
  assert.equal(FOUR_SLOT_KEYPAD_SCANS.size, 41);
  // The control for that comparison: the words without Enter's give 40 scans, which it rejects.
  assert.notDeepEqual(scans.filter((scan) => scan !== 54), [...FOUR_SLOT_KEYPAD_SCANS].sort((a, b) => a - b));
  // The words the drawing and the reference give the keys this file's build chooses, by the scans the readers report.
  assert.deepEqual(['VolumeUp', 'Info', 'VolumeMute', 'Enter'].map((key) => FOUR_SLOT_RECIPE_KEYS.scanOf(key)), [14, 36, 16, 54]);
  // The control: keys the drawing names that no map binds, a screen key, an activity key, Help and All Off, have none.
  for (const key of ['ScreenUpperLeft', 'WatchTV', 'Help', 'AllOff', 'Activities', '3']) assert.equal(FOUR_SLOT_RECIPE_KEYS.scanOf(key), undefined, key);
});

test('three keys chosen on the Harmony 650, two activity keys and the television\'s volume up in device mode, are the only keys of every map that change, each as chosen', slow(), () => {
  const { base, chosen } = built();
  const before = keyMaps(base);
  const after = keyMaps(chosen);
  // The readers find every device's map in both, the television's sending the receiver's code among them.
  assert.equal(deviceModeMaps(base).length, 7);
  assert.equal(deviceModeMaps(chosen).length, 7);
  // The expectations read off the stated devices' own maps in the build without the choice.
  const expected = {
    'activity TV kijken scan 36': before.get('device LG TV scan 36'),
    'activity Film kijken scan 16': 'nothing',
    'device LG TV scan 14': before.get('device Denon scan 14'),
  };
  for (const [key, codes] of Object.entries(expected)) assert.ok(codes !== undefined && codes !== before.get(key), `${key} changes`);
  assert.deepEqual(differences(before, after), expected);
  assert.equal(Object.keys(differences(before, after)).length, 3);
});

test('the chosen entries and the trailer checksum are the only bytes that differ from the build without the choices', slow(), () => {
  const { base, chosen } = built();
  const chosenEntries = [
    entryRange(chosen, setOf(chosen, 'TV kijken'), 36),
    entryRange(chosen, setOf(chosen, 'Film kijken'), 16),
    entryRange(chosen, modeOf(chosen, 'LG TV'), 14),
  ];
  assert.ok(onlyInside(base, chosen, chosenEntries));
  // Control: with one chosen entry not allowed to differ, the same check finds the bytes that did.
  assert.equal(onlyInside(base, chosen, chosenEntries.slice(1)), false);
});

test('control: the key comparison finds nothing between a build and itself, and rejects an expectation one scan off', slow(), () => {
  const { base, chosen } = built();
  assert.deepEqual(differences(keyMaps(base), keyMaps(base)), {});
  const found = Object.keys(differences(keyMaps(base), keyMaps(chosen))).sort();
  assert.deepEqual(found, ['activity Film kijken scan 16', 'activity TV kijken scan 36', 'device LG TV scan 14']);
  // The same assertion, given the keys one scan off for one of the three: it has to reject them.
  assert.throws(() => assert.deepEqual(found, ['activity Film kijken scan 16', 'activity TV kijken scan 37', 'device LG TV scan 14']), assert.AssertionError);
});

// ---------------------------------------------------------------------------------------------------------------
// Refusals, through the family's own route and through the one build: each before any device is composed.

/** The family's own route, which a script may take without the one build, given the document with `chosen`. */
const familyRoute = (chosen: Parameters<typeof withKeys>[0]): (() => unknown) => {
  const recipe = readRecipe(withKeys(chosen));
  const four = chooseByModel(recipe.model);
  assert.ok(four.family.kind === 'compiled' && four.family.fromRecipe !== undefined);
  const build = four.family.fromRecipe;
  return () => build(recipe, four.skin, { builtAt: BUILT_AT, archive: carriedCatalogue(recipe) as never });
};

/**
 * A sequence Sleep of Muziek's own, so a key may name it: a pause of fifty seconds and then Kodi's Sleep, since a
 * sequence sends something. The pause is longer than the 25.5 seconds one pause instruction carries, so composing it
 * is refused.
 */
const MUZIEK_SLEEP = { Muziek: [{ name: 'Sleep', steps: [{ pause: 500 }, { device: 'Kodi', command: 'Sleep' }] }] };

/** The refusal of Sleep's pause, in the words the check lists it with, before anything is composed. */
const SLEEP_REFUSED = /sequence Sleep pauses for 500 tenths of a second at step 1, and one pause on a Harmony 650 waits at most 255 tenths/;

/**
 * A sequence Zender of Plasma kijken's own, the box's 1, a pause of two seconds and its 2, by the commands' names: the
 * steps of the reference's Radio sequence, which the activity's Radio entry runs.
 */
const ZENDER = [{ name: 'Zender', steps: [{ device: 'KPN', command: '1' }, { pause: 20 }, { device: 'KPN', command: '2' }] }];

test('a sequence of the activity\'s own on its Info key is the only key that changes, and runs what the Radio entry runs', slow(), () => {
  const { base } = built();
  const json = withKeys({ activities: { 'Plasma kijken': [{ key: 'Info', action: { sequence: 'Zender' } }] } });
  // Beside the reference's own Radio, which the screen entry runs.
  const plasma = json.activities.find((one: Json) => one.name === 'Plasma kijken');
  plasma.sequences = [...plasma.sequences, ...ZENDER];
  const chosen = configuration(json);
  // The Info key of Plasma kijken alone, and it sends two codes of the box.
  const changed = differences(keyMaps(base), keyMaps(chosen));
  assert.deepEqual(Object.keys(changed), ['activity Plasma kijken scan 36']);
  const box = devices(chosen).find((one) => spoken(one.name) === 'KPN')!.group;
  assert.deepEqual(changed['activity Plasma kijken scan 36']?.split('+').map((one) => Number(one.split('.')[0])), [box, box]);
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
});

test('on the Harmony 650 a held press answers not built, a sequence on a key whose pause no instruction carries is refused, and a key no map binds is refused by name', slow(), () => {
  // Not built rather than refused: a held press is in the contract.
  assert.throws(familyRoute({ activities: { 'TV kijken': [{ key: 'Info', press: 'held', action: { device: 'KPN', command: 'Info' } }] } }),
    (error: unknown) => error instanceof NotBuiltError
      && error.contract === 'composeSetupParts for the activity TV kijken\'s Info key, held');
  assert.throws(familyRoute({ activities: { Muziek: [{ key: 'Info', action: { sequence: 'Sleep' } }] }, sequences: MUZIEK_SLEEP }),
    (error: unknown) => error instanceof ComposeError && SLEEP_REFUSED.test(error.message));
  // A screen key, an activity key and Help: on the face, and bound by no map this family's build writes.
  for (const key of ['ScreenUpperLeft', 'WatchTV', 'Help']) {
    assert.throws(familyRoute({ devices: { KPN: [{ key, action: { nothing: true } }] } }),
      (error: unknown) => error instanceof AssemblyError
        && error.message === `the device KPN's ${key} key: ${key} is no key the Harmony 600, 650 and 700's maps bind`, key);
  }
  // The one build answers the same, a build's refusal.
  assert.throws(() => buildFromRecipe(withKeys({ activities: { Muziek: [{ key: 'Info', action: { sequence: 'Sleep' } }] }, sequences: MUZIEK_SLEEP }), { builtAt: BUILT_AT }),
    (error: unknown) => error instanceof ComposeError && SLEEP_REFUSED.test(error.message));
});
