/**
 * **The Harmony 600, 650 and 700's maps answer what their build binds**: what `resolveMaps` says each key
 * of each device's own map and each activity's map does, before anything is built, is what the configuration built
 * from the same document binds there.
 *
 * **How the two sides are read, and why they are independent enough to mean something.** The answer side is
 * `resolveMaps` over the family's maps, `families/harmony-600-650-700/recipemaps.ts`: command names from the
 * catalogue's names and the family's rules, with no container. The build side is the configuration `buildFromRecipe`
 * makes, read back through the codec's readers alone, `deviceModeMaps` for a device's own map and `keyCodes` over an
 * activity's set for an activity's, which give the codes a key sends as a device's group and a record; a record is
 * named by matching it with the device's carried commands, `commandnames.ts`, never by asking the composer. So a key
 * agrees where the record the build sends is a code the answer's command states, of the device the answer names, and
 * nothing on both sides agrees where neither sends anything.
 *
 * **What it cannot show**: for a key whose code several commands of the device state, it shows that the build sends the
 * answer's code and not which of those names the build bound; those keys are the fourth count of each owner below.
 *
 * **Four documents.** The references' test setups of the three models, `h650-test`, `h600-five` and
 * `h700-test-bright`, each carrying every definition, so nothing outside the test is read. On them the activity rule's
 * volume keys and its arrow fallback fire, and its other two refinements do not: no control device there holds both a
 * Cancel and an Exit, so none draws Exit on its screen, and none sends its direction commands on the channel keys. So a
 * fourth document, made up here on the Harmony 650, has a control device that does both, and a NumberEnter, which the
 * Enter key takes, scan 54, the one word whose scan is argued rather than read, `recipekeys.ts`.
 *
 * **What is compared**: every place both maps bind, for each device the 41 keypad keys and for each activity those and
 * Help, which an activity's map binds on Logitech's compiles and the maps list as not built, answering nothing, each
 * short press, since the family has no other; and that no device mode or activity set binds a press outside those 41
 * but the device modes' key under Devices, scan 25, which every device mode maps to the device list and no choice
 * touches.
 *
 * **Where the two sides use separate code, it is held equal here**: whether a screen item is drawn as `Exit`, the one
 * name the family's rule looks for, `fourSlotDrawsName` over the built page against `fourSlotScreenEntryDraws` over a
 * command's name, on every item of every device's own screen of the four builds.
 *
 * **The counts are asserted exactly**, per device and per activity: keys compared, agreeing, sending a command, and
 * sending a code several commands state, and every difference is listed with what each side says.
 *
 * **The controls**: an answer altered three ways is found as a difference on the key altered and nowhere else: another
 * command of the same device, nothing where the build sends, and the right command of the wrong device.
 *
 * Scope: the Harmony 600, skin 73, the Harmony 650, skin 72, and the Harmony 700, skin 66, the skins the references
 * state, the made up document on the 650's. Read in configurations; no remote is involved.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import {
  activities, buildFromRecipe, type Container, deviceModeMaps, devices, irGroups, keyCodes, parse, readRecipe,
} from '../../../src/node.ts';
import { handlerSets, infraredCodesPerList, modeRecords, taggedList } from '../../../src/internal.ts';
import { deviceScreenItems, keyRulesIn } from '../../../src/build.ts';
import { carriedCatalogue } from '../../../src/catalogue/carried.ts';
import { resolveMaps, type ResolvedMaps, type ResolvedOwner } from '../../../src/families/maps.ts';
import { mapsOfModel } from '../../../src/families/registry.ts';
import { HARD_KEYS } from '../../../src/families/harmony-600-650-700/devicemode.ts';
import { FOUR_SLOT_ACTIVITY_KEYS } from '../../../src/families/harmony-600-650-700/keypadrules.ts';
import { FOUR_SLOT_RECIPE_KEYS } from '../../../src/families/harmony-600-650-700/recipekeys.ts';
import {
  FOUR_SLOT_MAPS, fourSlotActivityKeyWords, fourSlotScreenEntryDraws,
} from '../../../src/families/harmony-600-650-700/recipemaps.ts';
import { fourSlotDrawsName } from '../../../src/families/harmony-600-650-700/screenitems.ts';
import type { Recipe } from '../../../src/recipe/recipe.ts';
import { namer } from '../commandnames.ts';
import { builtConfiguration } from '../../references/built.ts';
import { withWholeMaps } from '../../references/shared.ts';

const REFERENCES = new URL('../../references/', import.meta.url);
type Json = Record<string, any>;
const reference = (name: string): Json => JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8')) as Json;
/** A reference's recorded moment of building, undefined for a document that is no reference. */
const builtAtOf = (name: string): string | undefined => (JSON.parse(readFileSync(new URL('references.json', REFERENCES), 'utf8')) as Json[])
  .find((one) => one.name === name)?.builtAt as string | undefined;

/**
 * Help's scan, 3, `reference/remotes/harmony-600/keys.md`: a place an activity's map binds on Logitech's compiles and
 * the family's maps list as not built, so an activity's answer holds it, as nothing, and the build side reads it too.
 */
const HELP_SCAN = 3;

// ---------------------------------------------------------------------------------------------------
// The made up document whose control device makes the rule's refinements fire
// ---------------------------------------------------------------------------------------------------

/** A code of the Toshiba 32 Bit family, which `h650-test` carries the definition of: an address and one command byte. */
const toshiba = (byte: number): string => {
  const hex = (n: number): string => n.toString(16).toUpperCase().padStart(2, '0');
  return `G:Toshiba 32 Bit:(0x20DF${hex(byte)}${hex(~byte & 0xff)})(Repeat)():3`;
};
const commandsOf = (names: readonly string[], first: number): Json[] => names.map((name, k) => ({ name, keycode: toshiba(first + k) }));

/**
 * The disc player: no channel commands, so the channel keys take its DirectionUp and DirectionDown as the direction keys
 * do; Cancel and Exit both, so its Exit key takes Cancel and its screen draws Exit; no PageUp and no PageDown, so the
 * arrows above the direction pad are its own map's unbound keys; NumberEnter, which the Enter key takes; and six
 * commands no key takes, so its screen runs to more than one page, which the family's builder reads the fonts of a
 * device page off when it composes the next device.
 */
const PLAYER_COMMANDS = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'Cancel', 'Exit', 'DirectionUp', 'DirectionDown', 'DirectionLeft',
  'DirectionRight', 'OK', 'SkipForward', 'SkipBack', 'Play', 'Pause', 'Stop', 'Menu', 'Info', 'Guide', 'PowerToggle',
  'NumberEnter', 'Teletext', 'Eject', 'Home', 'Subtitle', 'Audio', 'Netflix', 'Youtube',
];
/** The amplifier: the volume keys, its power and two inputs. */
const AMP_COMMANDS = ['VolumeUp', 'VolumeDown', 'Mute', 'PowerOn', 'PowerOff', 'Input1', 'Input2', '1', '2'];

/** The made up document with every owner's whole map written, as the toolkit writes one when the owner is made. */
function madeUpDocument(): Json {
  // Written by hand as JSON, which the build and the toolkit read as a recipe.
  return withWholeMaps(madeUpKeys() as Recipe);
}

function madeUpKeys(): Json {
  const h650Test = reference('h650-test');
  const record = (name: string): Json => structuredClone((h650Test.devices as Json[]).find((one) => one.name === name)!.definition.record);
  const player = { ...record('Kodi'), codeset: 'codesets/made/player.json', manufacturer: 'Made', model: 'Player', globalDeviceId: 1 };
  const amp = {
    ...record('Switch'), codeset: 'codesets/made/amp.json', manufacturer: 'Made', model: 'Amp', globalDeviceId: 2,
    inputs: { list: [{ commands: ['Input1'], name: 'Input 1' }, { commands: ['Input2'], name: 'Input 2' }], type: 1 },
  };
  return {
    version: h650Test.version,
    about: 'A made up setup whose disc player makes the activity rule\'s Exit, arrow and channel refinements fire.',
    model: h650Test.model,
    devices: [
      { name: 'Player', device: 'Made/Player', definition: { record: player, commands: commandsOf(PLAYER_COMMANDS, 0x10) } },
      { name: 'Amp', device: 'Made/Amp', definition: { record: amp, commands: commandsOf(AMP_COMMANDS, 0x80) } },
    ],
    activities: [
      { name: 'Film', type: 'WatchDvd', devices: [{ device: 'Player', roles: ['PlayMovie'] }, { device: 'Amp', roles: ['Volume'] }] },
      { name: 'Radio', type: 'ListenToMusic', devices: [{ device: 'Amp', roles: ['PlayMedia', 'Volume'] }] },
    ],
    choices: h650Test.choices,
    settings: h650Test.settings,
    protocols: h650Test.protocols,
  };
}

/** The device's setup name as the configuration spells its label. */
const spoken = (name: string | undefined): string => (name ?? '?').replaceAll('_', ' ');

// ---------------------------------------------------------------------------------------------------
// The build side: every keypad key of every map, as the device and the names of what its press sends
// ---------------------------------------------------------------------------------------------------

/** What a key's press sends on the build side: nothing, or the device and the names of each record it sends. */
type BuiltKey = { readonly nothing: true } | { readonly devices: readonly string[]; readonly names: readonly (readonly string[])[] };

/** Each owner's keys on the build side, by the key's word. */
interface BuiltMaps {
  readonly devices: ReadonlyMap<string, ReadonlyMap<string, BuiltKey>>;
  readonly activities: ReadonlyMap<string, ReadonlyMap<string, BuiltKey>>;
}

function builtMaps(c: Container, recipe: Recipe): BuiltMaps {

  const groups = irGroups(c) ?? [];
  const nameOfGroup = new Map(devices(c).map((one) => [one.group, spoken(one.name)]));
  const namers = new Map(recipe.devices.map((device) => [device.name, namer(c, device.definition?.commands ?? [])]));

  /** A binding's codes as the build side reads them, or nothing where the press sends none. */
  const read = (codes: readonly { group: number; code: number }[]): BuiltKey => {
    if (codes.length === 0) return { nothing: true };
    return {
      devices: codes.map((one) => nameOfGroup.get(one.group) ?? `group ${one.group}`),
      names: codes.map((one) => {
        const record = groups[one.group]?.addresses[one.code];
        const name = nameOfGroup.get(one.group);
        return record === undefined || name === undefined ? [] : [...(namers.get(name)?.(record) ?? [])].sort();
      }),
    };
  };

  /** The 41 keypad keys a map can bind and Help, by word; a key no binding sends from is nothing. */
  const byWord = (bindings: readonly { scan: number; codes: readonly { group: number; code: number }[] }[]): Map<string, BuiltKey> =>
    new Map([...FOUR_SLOT_RECIPE_KEYS.keys, 'Help'].map((key) => {
      const scan = key === 'Help' ? HELP_SCAN : FOUR_SLOT_RECIPE_KEYS.scanOf(key);
      return [key, read(bindings.find((one) => one.scan === scan)?.codes ?? [])];
    }));

  const out = { devices: new Map<string, Map<string, BuiltKey>>(), activities: new Map<string, Map<string, BuiltKey>>() };
  for (const map of deviceModeMaps(c)) {
    out.devices.set(nameOfGroup.get(map.group) ?? `group ${map.group}`, byWord(map.keypad.filter((one) => one.event === 2)));
  }
  const codes = keyCodes(c);
  for (const activity of activities(c)) {
    const bound = codes.filter((one) => one.where === 'set' && one.index === activity.set && one.event === 2);
    out.activities.set(spoken(activity.name), byWord(bound));
  }

  return out;

}

// ---------------------------------------------------------------------------------------------------
// The comparison
// ---------------------------------------------------------------------------------------------------

/**
 * One owner's comparison: keys compared, keys agreeing, how many of the agreeing keys send a command rather than
 * nothing, how many of those the build sends a record of that more than one command names, and each difference in
 * words.
 */
interface Compared {
  readonly compared: number;
  readonly agreeing: number;
  readonly sending: number;
  readonly shared: number;
  readonly differences: readonly string[];
}

type Action = ResolvedOwner['keys'][number]['action'];

/** Whether the build's key is what the answer says: nothing on both, or one record of the device, named the command. */
function agrees(answer: Action, built: BuiltKey): boolean {
  if ('nothing' in answer) return 'nothing' in built;
  if ('nothing' in built || !('device' in answer)) return false;
  return built.devices.length === 1 && built.devices[0] === answer.device && (built.names[0] ?? []).includes(answer.command);
}

const describe = (built: BuiltKey | undefined): string => (built === undefined ? 'no map'
  : 'nothing' in built ? 'nothing'
    : built.devices.map((device, k) => `${device} ${(built.names[k] ?? []).join('|') || 'an unnamed code'}`).join(' + '));

const describeAnswer = (action: Action): string =>
  ('nothing' in action ? 'nothing' : 'device' in action ? `${action.device} ${action.command}` : `sequence ${action.sequence}`);

function compare(owners: readonly ResolvedOwner[], built: ReadonlyMap<string, ReadonlyMap<string, BuiltKey>>): Map<string, Compared> {

  const out = new Map<string, Compared>();
  for (const owner of owners) {
    const keys = built.get(owner.name);
    let agreeing = 0;
    let sending = 0;
    let shared = 0;
    const differences: string[] = [];
    for (const key of owner.keys) {
      const theirs = keys?.get(key.key);
      if (theirs === undefined || !agrees(key.action, theirs)) {
        differences.push(`${key.key}: answered ${describeAnswer(key.action)}, built ${describe(theirs)}`);
        continue;
      }
      agreeing += 1;
      if ('nothing' in theirs) continue;
      sending += 1;
      if ((theirs.names[0]?.length ?? 0) > 1) shared += 1;
    }
    out.set(owner.name, { compared: owner.keys.length, agreeing, sending, shared, differences });
  }

  return out;

}

// ---------------------------------------------------------------------------------------------------
// What a build binds outside the places
// ---------------------------------------------------------------------------------------------------

/** The 41 scans the built places name. */
const PLACE_SCANS: ReadonlySet<number> = new Set(FOUR_SLOT_RECIPE_KEYS.keys.map((key) => FOUR_SLOT_RECIPE_KEYS.scanOf(key) as number));

/**
 * Every press each device mode's own map and each activity's set binds to anything, a swallow excepted, on a scan the
 * places do not name, by owner: what a build could bind that the comparison by word would not see.
 */
function boundOutside(c: Container): Record<string, number[]> {

  const out: Record<string, number[]> = {};
  const outside = (start: number | undefined): number[] => (start === undefined ? [] : (taggedList(c, start)?.entries ?? [])
    .filter((one) => one.tag >> 6 === 2 && !(one.opcode === 0 && one.operand === 0) && !PLACE_SCANS.has(one.tag & 0x3f))
    .map((one) => one.tag & 0x3f)
    .sort((a, b) => a - b));
  const nameOfGroup = new Map(devices(c).map((one) => [one.group, spoken(one.name)]));
  for (const map of deviceModeMaps(c)) out[`device ${nameOfGroup.get(map.group)}`] = outside((modeRecords(c) ?? [])[map.mode]?.start);
  for (const activity of activities(c)) out[`activity ${spoken(activity.name)}`] = outside(handlerSets(c)?.addresses[activity.set]);

  return out;

}

// ---------------------------------------------------------------------------------------------------
// The documents, each answered and built once
// ---------------------------------------------------------------------------------------------------

/** A document, the maps' answer, the build and the build's maps. */
interface Both {
  readonly recipe: Recipe;
  readonly answer: ResolvedMaps;
  readonly c: Container;
  readonly built: BuiltMaps;
}

function bothOf(name: string, json: Json = reference(name)): Both {

  const recipe = readRecipe(json);
  const maps = mapsOfModel(recipe.model);
  assert.ok(maps !== undefined, `the ${recipe.model.name} states its maps`);
  const answer = resolveMaps(maps.maps, maps.skin, recipe, carriedCatalogue(recipe)!);
  // A made up document is built at the moment `h650-test` records, a reference at its own, which makes a reference's
  // build here the one its fingerprint is of; made once and kept, `../../references/built.ts`, it is the build every
  // other test that reads the reference asks for.
  const result = builtConfiguration(json, { builtAt: builtAtOf(name) ?? builtAtOf('h650-test') as string });
  const c = parse(result.bytes);

  return { recipe, answer, c, built: builtMaps(c, recipe) };

}

/** Each document made and built once, for the tests below that read it. */
const once = <T>(make: () => T): (() => T) => {
  let made: T | undefined;
  return () => (made ??= make());
};
const h650 = once(() => bothOf('h650-test'));
const h600 = once(() => bothOf('h600-five'));
const h700 = once(() => bothOf('h700-test-bright'));
const madeUp = once(() => bothOf('made up', madeUpDocument()));

/** Per owner: keys compared, agreeing, sending a command, and sending a record several commands name. */
const counts = (compared: ReadonlyMap<string, Compared>): Record<string, [number, number, number, number]> =>
  Object.fromEntries([...compared].map(([name, one]) => [name, [one.compared, one.agreeing, one.sending, one.shared]]));
const listed = (compared: ReadonlyMap<string, Compared>): Record<string, readonly string[]> =>
  Object.fromEntries([...compared].filter(([, one]) => one.differences.length > 0).map(([name, one]) => [name, one.differences]));

/** An owner's answer with one key's action replaced. */
const alter = (owner: ResolvedOwner, key: string, action: Action): ResolvedOwner =>
  ({ ...owner, keys: owner.keys.map((one) => (one.key === key ? { ...one, action } : one)) });

// --- The maps' own glue, with nothing built ---------------------------------------------------------

/**
 * The places: the 41 keypad keys the maps bind, every word the recipe keys take and no other, a short press each,
 * bound by a device's own map and an activity's; and the 13 keys of the drawing no choice is built on, listed not built
 * with why, Help among them as an activity's map's key. 54 in all, the drawing's count, `reference/remotes/harmony-600/keys.md`.
 * The same on every skin of the three models.
 */
test('the Harmony 600, 650 and 700\'s places are their 41 keypad keys, a short press each, and the 13 keys no choice is built on', () => {
  const places = FOUR_SLOT_MAPS.places(72);
  assert.equal(places.length, 54);
  const built = places.filter((one) => one.built);
  assert.deepEqual(built.map((one) => one.key), FOUR_SLOT_RECIPE_KEYS.keys);
  assert.equal(built.length, 41);
  assert.ok(built.every((one) => one.boundBy === 'both' && one.surface === 'keypad' && one.presses.join() === 'short'));
  const unbuilt = places.filter((one) => !one.built);
  assert.deepEqual(unbuilt.map((one) => [one.key, one.boundBy]), [
    ['ScreenUpperLeft', 'remote'], ['ScreenUpperRight', 'remote'], ['ScreenLowerLeft', 'remote'], ['ScreenLowerRight', 'remote'],
    ['ScreenSelect', 'remote'], ['ScreenPrev', 'remote'], ['ScreenNext', 'remote'],
    ['WatchTV', 'remote'], ['WatchAMovie', 'remote'], ['ListenToMusic', 'remote'], ['MoreActivities', 'remote'],
    ['Help', 'activity'], ['AllOff', 'remote'],
  ]);
  assert.ok(unbuilt.every((one) => one.surface === 'keypad' && (one.why ?? '').length > 0));
  // One table for the three models: every skin of the family is answered with the same places.
  for (const skin of [66, 69, 71, 73, 74]) assert.deepEqual(FOUR_SLOT_MAPS.places(skin), places, `skin ${skin}`);
});

/**
 * Every scan the build binds by rule has a word, so the maps can name it: each of the family's hard keys, through which
 * a device's own map is laid out, and each key of the activity rule. The words are the hard keys' scans exactly, 41 and
 * 41. The rule in words is held whole, and the control: a rule naming a scan with no word refuses.
 */
test('every scan of the family\'s hard keys and of its activity rule has a word, and the rule in words is the rule in scans', () => {
  const wordOf = (scan: number): string | undefined => FOUR_SLOT_RECIPE_KEYS.keys.find((key) => FOUR_SLOT_RECIPE_KEYS.scanOf(key) === scan);
  assert.deepEqual(HARD_KEYS.filter((key) => wordOf(key.scan) === undefined).map((key) => key.scan), []);
  assert.equal(HARD_KEYS.length, 41);
  assert.deepEqual(FOUR_SLOT_RECIPE_KEYS.keys.filter((key) => !HARD_KEYS.some((one) => one.scan === FOUR_SLOT_RECIPE_KEYS.scanOf(key))), []);
  const rules = fourSlotActivityKeyWords();
  assert.deepEqual({ ...rules, fallback: [...rules.fallback] }, {
    volume: ['VolumeUp', 'VolumeDown', 'VolumeMute'],
    fallback: [['UpArrow', 'DirectionUp'], ['DownArrow', 'DirectionDown']],
    channel: ['ChannelUp', 'ChannelDown'], direction: ['DirectionUp', 'DirectionDown'], skip: ['SkipForward', 'SkipBack'],
    exit: 'Exit',
  });
  // The control: Help's scan 3 has no word, and a rule naming it refuses.
  assert.throws(() => keyRulesIn({ ...FOUR_SLOT_ACTIVITY_KEYS, exit: 3 }, wordOf), /no other name, 3/);
});

/**
 * A device's default map drops what the build cannot carry from its keys and its screen, and moves nothing in its place,
 * as the build does: Cancel not carried leaves the Exit and Previous channel keys unbound rather than giving the Exit key
 * Exit, which stays on the screen where the layout put it; VolumeUp not carried leaves its key unbound; Teletext not
 * carried leaves the screen. The control: with everything carried, Cancel takes both keys and Teletext is on the screen.
 */
test('a device\'s default map drops an uncarried command from its keys and its screen and moves nothing onto its key', () => {
  const map = FOUR_SLOT_MAPS.deviceMap([
    { name: 'Cancel', carried: false }, { name: 'Exit', carried: true }, { name: 'VolumeUp', carried: false },
    { name: 'VolumeDown', carried: true }, { name: 'Teletext', carried: false }, { name: 'Netflix', carried: true },
  ]);
  assert.deepEqual(map.keys, [{ key: 'VolumeDown', press: 'short', command: 'VolumeDown' }]);
  assert.deepEqual(map.screen, [{ command: 'Exit' }, { command: 'Netflix' }]);
  const whole = FOUR_SLOT_MAPS.deviceMap(['Cancel', 'Exit', 'VolumeUp', 'VolumeDown', 'Teletext', 'Netflix'].map((name) => ({ name, carried: true })));
  assert.deepEqual(whole.keys.map((one) => [one.key, one.command]),
    [['Exit', 'Cancel'], ['VolumeUp', 'VolumeUp'], ['VolumeDown', 'VolumeDown'], ['PrevChannel', 'Cancel']]);
  assert.deepEqual(whole.screen, [{ command: 'Teletext' }, { command: 'Exit' }, { command: 'Netflix' }]);
});

// --- The three references ----------------------------------------------------------------------------

test('h650-test: each device\'s own map as the maps answer it is the map the build binds, key by key', slow(), () => {
  const { answer, built } = h650();
  const compared = compare(answer.devices, built.devices);
  assert.deepEqual(listed(compared), {});
  assert.deepEqual(counts(compared), {
    'LG TV': [41, 41, 36, 2], Plasma: [41, 41, 37, 0], Denon: [41, 41, 31, 11], KPN: [41, 41, 33, 5],
    Kodi: [41, 41, 36, 0], Switch: [41, 41, 3, 3], 'Sony HT': [41, 41, 34, 2],
  });
});

test('h650-test: each activity\'s map as the maps answer it is the map the build binds, key by key', slow(), () => {
  const { answer, built } = h650();
  const compared = compare(answer.activities, built.activities);
  assert.deepEqual(listed(compared), {});
  assert.deepEqual(counts(compared), {
    'TV kijken': [42, 42, 37, 7], 'Film kijken': [42, 42, 38, 0], Muziek: [42, 42, 38, 0],
    'Kodi kijken': [42, 42, 38, 0], 'Plasma kijken': [42, 42, 37, 7],
  });
});

test('h600-five: each device\'s and each activity\'s map as the maps answer it is the map the build binds, key by key', slow(), () => {
  const { answer, built } = h600();
  const devicesCompared = compare(answer.devices, built.devices);
  const activitiesCompared = compare(answer.activities, built.activities);
  assert.deepEqual(listed(devicesCompared), {});
  assert.deepEqual(listed(activitiesCompared), {});
  assert.deepEqual(counts(devicesCompared), {
    'LG TV': [41, 41, 36, 2], Plasma: [41, 41, 37, 0], Denon: [41, 41, 31, 11], KPN: [41, 41, 33, 5],
    Kodi: [41, 41, 36, 0],
  });
  assert.deepEqual(counts(activitiesCompared), {
    'TV kijken': [42, 42, 37, 7], 'Film kijken': [42, 42, 38, 0], 'Kodi kijken': [42, 42, 38, 0],
    'Plasma kijken': [42, 42, 37, 7],
  });
});

test('h700-test-bright: each device\'s and each activity\'s map as the maps answer it is the map the build binds, key by key', slow(), () => {
  const { answer, built } = h700();
  const devicesCompared = compare(answer.devices, built.devices);
  const activitiesCompared = compare(answer.activities, built.activities);
  assert.deepEqual(listed(devicesCompared), {});
  assert.deepEqual(listed(activitiesCompared), {});
  assert.deepEqual(counts(devicesCompared), {
    'LG TV': [41, 41, 36, 2], Plasma: [41, 41, 37, 0], Denon: [41, 41, 31, 11], KPN: [41, 41, 33, 5],
    Kodi: [41, 41, 36, 0], Switch: [41, 41, 3, 3], 'Sony HT': [41, 41, 34, 2],
  });
  assert.deepEqual(counts(activitiesCompared), {
    'TV kijken': [42, 42, 37, 7], 'Film kijken': [42, 42, 38, 0], Muziek: [42, 42, 38, 0],
    'Kodi kijken': [42, 42, 38, 0], 'Plasma kijken': [42, 42, 37, 7],
  });
});

/**
 * Nothing either map binds escapes the comparison: no map binds a press outside the 41 but each device mode's key under
 * Devices, scan 25, which maps the device list and is no place a choice is built on.
 */
test('the three references: the build binds no press outside the 41 places but the device modes\' key under Devices', slow(), () => {
  // Each device mode's key under Devices and nothing else; each activity's set nothing at all, Help's press among it.
  const expected = (devicesOf: readonly string[], activitiesOf: readonly string[]): Record<string, number[]> => ({
    ...Object.fromEntries(devicesOf.map((name) => [`device ${name}`, [25]])),
    ...Object.fromEntries(activitiesOf.map((name) => [`activity ${name}`, []])),
  });
  const seven = ['LG TV', 'Plasma', 'Denon', 'KPN', 'Kodi', 'Switch', 'Sony HT'];
  const five = ['TV kijken', 'Film kijken', 'Muziek', 'Kodi kijken', 'Plasma kijken'];
  assert.deepEqual(boundOutside(h650().c), expected(seven, five));
  assert.deepEqual(boundOutside(h600().c), expected(seven.slice(0, 5), five.filter((name) => name !== 'Muziek')));
  assert.deepEqual(boundOutside(h700().c), expected(seven, five));
});

/**
 * The controls on `h650-test`: an answer altered each way an answer can be wrong is found on the key altered and
 * nowhere else. The LG TV's 1 key answered as its 2, a command of the same device with another code; TV kijken's volume
 * up answered as nothing where the build sends the Denon's; and TV kijken's 1 key answered as the LG TV's 1 where the
 * build sends the KPN's 1, which only the comparison of the device catches, since the command's name is the KPN's too.
 */
test('h650-test, the controls: an altered answer is a difference, on the key altered and nowhere else', slow(), () => {
  const { answer, built } = h650();
  const tv = answer.devices.find((one) => one.name === 'LG TV')!;
  assert.deepEqual(tv.keys.find((one) => one.key === 'Number1')?.action, { device: 'LG TV', command: '1' });
  const devicesCompared = compare([alter(tv, 'Number1', { device: 'LG TV', command: '2' })], built.devices);
  assert.deepEqual(listed(devicesCompared), { 'LG TV': ['Number1: answered LG TV 2, built LG TV 1'] });
  const watch = answer.activities.find((one) => one.name === 'TV kijken')!;
  assert.deepEqual(watch.keys.find((one) => one.key === 'VolumeUp')?.action, { device: 'Denon', command: 'VolumeUp' });
  const nothing = listed(compare([alter(watch, 'VolumeUp', { nothing: true })], built.activities));
  assert.deepEqual(Object.keys(nothing), ['TV kijken']);
  assert.equal(nothing['TV kijken']!.length, 1);
  assert.match(nothing['TV kijken']![0]!, /^VolumeUp: answered nothing, built Denon .*VolumeUp/);
  assert.deepEqual(watch.keys.find((one) => one.key === 'Number1')?.action, { device: 'KPN', command: '1' });
  const elsewhere = compare([alter(watch, 'Number1', { device: 'LG TV', command: '1' })], built.activities);
  assert.deepEqual(listed(elsewhere), { 'TV kijken': ['Number1: answered LG TV 1, built KPN 1'] });
});

// --- The made up document --------------------------------------------------------------------------

/**
 * The refinements fire on the maps' side: Film's Exit key sends the player's Exit where its own Exit key sends Cancel,
 * its arrows above the direction pad the player's DirectionUp and DirectionDown, which its own map leaves unbound, and
 * its channel keys the player's skip commands where its own map sends DirectionUp and DirectionDown on them; and the
 * Enter key, scan 54, sends NumberEnter in the player's own map and in Film's. Held before the comparison, so that the
 * comparison below is known to cover them.
 */
test('made up: the disc player makes the Exit, arrow and channel refinements fire in the maps\' answer', slow(), () => {
  const { answer } = madeUp();
  const own = answer.devices.find((one) => one.name === 'Player')!;
  const film = answer.activities.find((one) => one.name === 'Film')!;
  const at = (owner: ResolvedOwner, key: string) => owner.keys.find((one) => one.key === key)?.action;
  assert.deepEqual([at(own, 'Exit'), at(film, 'Exit')], [{ device: 'Player', command: 'Cancel' }, { device: 'Player', command: 'Exit' }]);
  assert.deepEqual([at(own, 'UpArrow'), at(own, 'DownArrow'), at(film, 'UpArrow'), at(film, 'DownArrow')], [
    { nothing: true }, { nothing: true }, { device: 'Player', command: 'DirectionUp' }, { device: 'Player', command: 'DirectionDown' },
  ]);
  assert.deepEqual([at(own, 'ChannelUp'), at(own, 'ChannelDown'), at(film, 'ChannelUp'), at(film, 'ChannelDown')], [
    { device: 'Player', command: 'DirectionUp' }, { device: 'Player', command: 'DirectionDown' },
    { device: 'Player', command: 'SkipForward' }, { device: 'Player', command: 'SkipBack' },
  ]);
  assert.deepEqual([at(own, 'Enter'), at(film, 'Enter')], [{ device: 'Player', command: 'NumberEnter' }, { device: 'Player', command: 'NumberEnter' }]);
  assert.deepEqual(at(film, 'VolumeUp'), { device: 'Amp', command: 'VolumeUp' });
});

/** Every key of every device and activity of the made up document agrees, the refinements and the Enter key among them. */
test('made up: each device\'s and each activity\'s map as the maps answer it is the map the build binds, key by key', slow(), () => {
  const { answer, built } = madeUp();
  const devicesCompared = compare(answer.devices, built.devices);
  const activitiesCompared = compare(answer.activities, built.activities);
  assert.deepEqual(listed(devicesCompared), {});
  assert.deepEqual(listed(activitiesCompared), {});
  assert.deepEqual(counts(devicesCompared), { Player: [41, 41, 28, 0], Amp: [41, 41, 5, 0] });
  // Film is the player's 28 keys, its two arrows from the fallback and the amplifier's three volume keys.
  assert.deepEqual(counts(activitiesCompared), { Film: [42, 42, 33, 0], Radio: [42, 42, 5, 0] });
  assert.deepEqual(boundOutside(madeUp().c), {
    'device Player': [25], 'device Amp': [25], 'activity Film': [], 'activity Radio': [],
  });
});

/**
 * **The two decisions of whether a screen item is drawn as `Exit` agree**: the build's, `fourSlotDrawsName`, over the
 * built page's label in the configuration's letters, and the maps', `fourSlotScreenEntryDraws`, over the command's name.
 * Asked of every item of each device's own screen in the four builds, for `Exit`, against the maps' default screen
 * entry of that item's command: the item is named by the records its press sends, and an item whose records name no
 * single command of the default screen is counted and not asked, since the entry it is cannot be told.
 *
 * **The control is the measured parting**: asked for the item's own command's name instead, the two part on eight of
 * the Denon's long names in each reference's build, whose page draws a label other than the one `labelLayout` gives that name, so
 * the build does not draw the item as its own name where the maps do. `Exit` is one short word a page draws whole,
 * which is why it is what the two must agree on, and do.
 */
test('the four documents: whether a screen item is drawn as Exit is decided alike by the build and by the maps, item by item', slow(), () => {
  const out: Record<string, { items: number; ambiguous: number; exit: number; parted: number }> = {};
  const differences: string[] = [];
  const parted: string[] = [];
  for (const [name, both] of [['h650-test', h650()], ['h600-five', h600()], ['h700-test-bright', h700()], ['made up', madeUp()]] as const) {
    const { recipe, c } = both;
    const catalogue = carriedCatalogue(recipe)!;
    const sends = infraredCodesPerList(c);
    const groups = irGroups(c) ?? [];
    const count = { items: 0, ambiguous: 0, exit: 0, parted: 0 };
    for (const device of devices(c)) {
      const own = recipe.devices.find((one) => one.name === spoken(device.name))!;
      const named = namer(c, own.definition?.commands ?? []);
      const entries = FOUR_SLOT_MAPS.deviceMap(FOUR_SLOT_MAPS.commands(own, catalogue)).screen.flatMap((one) => ('command' in one ? [one] : []));
      assert.ok(device.group !== undefined, `${own.name} has an infrared group`);
      for (const item of deviceScreenItems(c, device.group)) {
        count.items += 1;
        const records = (sends.get(item.list) ?? []).map((one) => groups[one.group]?.addresses[one.code] as number);
        const commands = [...new Set(records.flatMap((record) => [...named(record)]))]
          .filter((command) => entries.some((one) => one.command === command));
        if (commands.length !== 1) {
          count.ambiguous += 1;
          continue;
        }
        const entry = entries.find((one) => one.command === commands[0])!;
        const build = fourSlotDrawsName(c, item, 'Exit');
        if (build) count.exit += 1;
        if (build !== fourSlotScreenEntryDraws(entry, 'Exit')) differences.push(`${name} ${own.name} ${entry.command}: build ${build}`);
        if (fourSlotDrawsName(c, item, entry.command) !== fourSlotScreenEntryDraws(entry, entry.command)) {
          count.parted += 1;
          if (name === 'h650-test') parted.push(`${own.name} ${entry.command}`);
        }
      }
    }
    out[name] = count;
  }
  assert.deepEqual(differences, []);
  // On the references no item draws Exit, since no control device there holds both a Cancel and an Exit; on the made up
  // document the player's Exit item does, the one the Film activity's Exit key takes.
  assert.deepEqual(out, {
    'h650-test': { items: 207, ambiguous: 10, exit: 0, parted: 8 },
    'h600-five': { items: 173, ambiguous: 10, exit: 0, parted: 8 },
    'h700-test-bright': { items: 207, ambiguous: 10, exit: 0, parted: 8 },
    'made up': { items: 13, ambiguous: 0, exit: 1, parted: 0 },
  });
  assert.deepEqual(parted, [
    'Denon AllZoneStereoOff', 'Denon AllZoneStereoOn', 'Denon HdmiMonitorSelAuto', 'Denon ModeDolbyPLIICinema',
    'Denon ModeDolbyPLIIMusic', 'Denon ModeDSPSimulation', 'Denon ModeDTSNeo6Music', 'Denon ModeMultiChStereo',
  ]);
});
