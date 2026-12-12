/**
 * The maps a family carries, `families/maps.ts`: four members a family states, the maps worked out from them once, and
 * one reading of a document's maps for every family. Held here against a family made up for the test, small enough to
 * read whole: three places, a device rule that binds a key to the command of its own name, and an activity rule that
 * takes the volume key from the device holding `Volume`, and everything else, its screen included, from the one
 * changing channels.
 *
 * What is held: the worked out maps answer every place an owner binds, bound or not, from the devices' **default**
 * maps, so a key a device's own map states changes no activity's worked out map, `reference/how-a-harmony-works.md`;
 * the document's maps are what a key does, a key it leaves out doing nothing, each marked as what was worked out or
 * not, and a key on a place or a press the model lacks not answered; a place no document states keeps what was worked
 * out; what a build whose composers lay keys out is asked to change of that layout; a screen stated is the document's
 * whole and an absent one the family's; a device whose commands cannot be read fails the whole answer; a place no
 * owner's map binds is answered for none, and a touch key keeps its surface; and the lookup by model answers the maps
 * of the families that state them.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import type { CatalogueSource } from '../../src/catalogue/catalogue.ts';
import {
  keysOverLayout,
  resolveMaps,
  workedOutMaps,
  type ActivityMap,
  type DeviceMap,
  type FamilyMaps,
  type MapCommand,
  type MapPlace,
  type ResolvedOwner,
} from '../../src/families/maps.ts';
import { mapsOfModel, NoFamilyError } from '../../src/families/registry.ts';
import { readRecipe, RecipeError, type Recipe, type RecipeKey } from '../../src/recipe/recipe.ts';

const PLACES: readonly MapPlace[] = [
  { key: 'VolumeUp', surface: 'keypad', presses: ['short', 'held'], boundBy: 'both', built: true },
  { key: 'Play', surface: 'keypad', presses: ['short'], boundBy: 'both', built: true },
  { key: 'SwipeUp', surface: 'gesture', presses: ['short', 'double'], boundBy: 'activity', built: true },
];

/**
 * A family made up for the test: a key sends the command of its own name where the device carries one. A device
 * carrying no definition has commands it cannot read, since no catalogue is given here, as a real family's would.
 */
const MADE_UP: FamilyMaps = {
  places: () => PLACES,
  commands: (device) => {
    if (device.definition === undefined) throw new RecipeError(`${device.name} carries no definition, and no catalogue holds ${device.device}`);
    return device.definition.commands.map((one) => ({ name: one.name, carried: !one.keycode.startsWith('none') }));
  },
  deviceMap: (commands: readonly MapCommand[]): DeviceMap => {
    const carried = new Set(commands.filter((one) => one.carried).map((one) => one.name));
    return {
      keys: ['VolumeUp', 'Play'].filter((key) => carried.has(key)).map((key) => ({ key, press: 'short' as const, command: key })),
      screen: commands.filter((one) => one.carried && one.name !== 'VolumeUp' && one.name !== 'Play').map((one) => ({ command: one.name })),
    };
  },
  activityMap: (activity, deviceOf): ActivityMap => {
    const holding = (role: string): string | undefined => activity.devices.find((one) => one.roles.some((r) => r === role))?.device;
    const out: ActivityMap['keys'][number][] = [];
    const volume = holding('Volume');
    const control = holding('ChannelChanging');
    for (const [device, keys] of [[volume, ['VolumeUp']], [control, ['Play']]] as const) {
      if (device === undefined) continue;
      for (const one of deviceOf(device).map.keys) if ((keys as readonly string[]).includes(one.key)) out.push({ ...one, device });
    }
    // The swipe takes the volume device's volume key, as a gesture of a made up remote might.
    const up = out.find((one) => one.key === 'VolumeUp');
    if (up !== undefined) out.push({ ...up, key: 'SwipeUp' });
    // The screen is the channel changing device's default screen, which a choice in its own map could differ from.
    const screen = control === undefined ? [] : deviceOf(control).map.screen.flatMap((one) => ('command' in one ? [{ device: control, command: one.command }] : []));
    return { keys: out, screen };
  },
};

const NO_CATALOGUE = {} as CatalogueSource;

const definition = (...names: string[]): unknown => ({ record: { codeset: 'made/up' }, commands: names.map((name) => ({ name, keycode: name === 'Netflix' ? 'none' : 'NEC1:1:0:1' })) });

function document(overrides: { device?: Record<string, unknown>; activity?: Record<string, unknown> } = {}) {
  return readRecipe({
    version: 2, model: { name: 'Harmony One', skin: 54 },
    devices: [
      { id: 'd1', name: 'Television', device: 'Made/TV', definition: definition('VolumeUp', 'Play', 'Guide', 'Netflix'), ...overrides.device },
      { id: 'd2', name: 'Receiver', device: 'Made/AVR', definition: definition('VolumeUp', 'Surround') },
    ],
    activities: [{
      id: 'a1', name: 'Watch TV', type: 'WatchTV',
      devices: [{ device: 'Television', roles: ['ChannelChanging'] }, { device: 'Receiver', roles: ['Volume'] }],
      ...overrides.activity,
    }],
  });
}

/** An owner's keys as rows of key, press, action and whether it is what was worked out. */
const rows = (owner: ResolvedOwner): unknown[] => owner.keys.map((one) => [one.key, one.press, one.action, one.isDefault]);

/** `document` with every owner's worked out keys written in, as the toolkit writes them when an owner is made. */
function whole(made: Recipe): Recipe {

  const worked = workedOutMaps(MADE_UP, 54, made, NO_CATALOGUE);
  const keysOf = (owner: ResolvedOwner): RecipeKey[] => owner.keys.map((one) => ({
    key: one.key,
    ...(one.press === 'short' ? {} : { press: one.press }),
    action: one.action,
  }));

  return {
    ...made,
    devices: made.devices.map((device, at) => ({ ...device, keys: keysOf(worked.devices[at]!) })),
    activities: made.activities.map((activity, at) => ({ ...activity, keys: keysOf(worked.activities[at]!) })),
  };

}

test('the worked out maps answer every place an owner binds, bound or not, a device\'s own map from its commands', () => {
  const { devices } = workedOutMaps(MADE_UP, 54, document(), NO_CATALOGUE);
  const tv = devices[0]!;
  assert.equal(tv.id, 'd1');
  // The gesture is the activity's alone; the held volume key is unbound; a command not carried is not shown.
  assert.deepEqual(rows(tv), [
    ['VolumeUp', 'short', { device: 'Television', command: 'VolumeUp' }, true],
    ['VolumeUp', 'held', { nothing: true }, true],
    ['Play', 'short', { device: 'Television', command: 'Play' }, true],
  ]);
  assert.deepEqual(tv.screen, { items: [{ device: 'Television', command: 'Guide' }], isDefault: true });
  assert.deepEqual(devices[1]!.keys.find((one) => one.key === 'Play')?.action, { nothing: true });
});

test('a key the document leaves out does nothing, and one it states as worked out is marked so', () => {
  // Nothing stated: every key does nothing, and a key the rules bind is marked as not what was worked out.
  const bare = resolveMaps(MADE_UP, 54, document(), NO_CATALOGUE).devices[0]!;
  assert.deepEqual(rows(bare), [
    ['VolumeUp', 'short', { nothing: true }, false],
    ['VolumeUp', 'held', { nothing: true }, true],
    ['Play', 'short', { nothing: true }, false],
  ]);
  // The control: the whole map written in, every key does what was worked out.
  const filled = resolveMaps(MADE_UP, 54, whole(document()), NO_CATALOGUE).devices[0]!;
  assert.deepEqual(rows(filled), rows(workedOutMaps(MADE_UP, 54, document(), NO_CATALOGUE).devices[0]!));
});

test('a key stated otherwise stands on its own press only, and changes no activity\'s worked out map', () => {
  const made = whole(document());
  const tv = made.devices[0]!;
  const chosen: Recipe = {
    ...made,
    devices: [{
      ...tv,
      keys: (tv.keys ?? []).map((one): RecipeKey => {
        if (one.key !== 'VolumeUp') return one;
        return one.press === 'held'
          ? { ...one, action: { device: 'Television', command: 'Guide' } }
          : { ...one, action: { device: 'Receiver', command: 'VolumeUp' } };
      }),
      screen: [{ device: 'Receiver', command: 'Surround', label: 'Sound' }],
    }, made.devices[1]!],
  };
  const { devices, activities } = resolveMaps(MADE_UP, 54, chosen, NO_CATALOGUE);
  assert.deepEqual(rows(devices[0]!), [
    ['VolumeUp', 'short', { device: 'Receiver', command: 'VolumeUp' }, false],
    ['VolumeUp', 'held', { device: 'Television', command: 'Guide' }, false],
    ['Play', 'short', { device: 'Television', command: 'Play' }, true],
  ]);
  assert.deepEqual(devices[0]!.screen, { items: [{ device: 'Receiver', command: 'Surround', label: 'Sound' }], isDefault: false });
  // The activity's worked out map still follows the television's default map, and its volume the receiver's.
  const watch = workedOutMaps(MADE_UP, 54, chosen, NO_CATALOGUE).activities[0]!;
  assert.deepEqual(watch.keys.filter((one) => one.press === 'short').map((one) => [one.key, one.action]), [
    ['VolumeUp', { device: 'Receiver', command: 'VolumeUp' }],
    ['Play', { device: 'Television', command: 'Play' }],
    ['SwipeUp', { device: 'Receiver', command: 'VolumeUp' }],
  ]);
  assert.deepEqual(watch.screen, { items: [{ device: 'Television', command: 'Guide' }], isDefault: true });
  // The control: the document with nothing stated otherwise works the activity out the same, the whole of it, so
  // neither the device's keys nor its screen reached the activity.
  assert.deepEqual(workedOutMaps(MADE_UP, 54, made, NO_CATALOGUE).activities[0], watch);
  assert.deepEqual(resolveMaps(MADE_UP, 54, chosen, NO_CATALOGUE).activities[0], resolveMaps(MADE_UP, 54, made, NO_CATALOGUE).activities[0]);
});

test('a key on a press the place lacks is not answered, and nothing on a place the rules leave unbound is what was worked out', () => {
  const made = whole(document());
  const tv = made.devices[0]!;
  const chosen: Recipe = { ...made, devices: [{ ...tv, keys: [...(tv.keys ?? []), { key: 'Play', press: 'held', action: { device: 'Television', command: 'Guide' } }] }, made.devices[1]!] };
  const { devices } = resolveMaps(MADE_UP, 54, chosen, NO_CATALOGUE);
  assert.deepEqual(devices[0]!.keys.filter((one) => one.key === 'Play').map((one) => [one.press, one.isDefault]), [['short', true]]);
  // The receiver carries no Play, so the rules leave its Play unbound, and the document's nothing is that.
  assert.deepEqual(devices[1]!.keys.find((one) => one.key === 'Play'), { key: 'Play', surface: 'keypad', press: 'short', action: { nothing: true }, isDefault: true });
});

test('a device whose commands cannot be read fails the whole answer, not that device alone', () => {
  const bare = document({ device: { definition: undefined } });
  for (const answer of [workedOutMaps, resolveMaps]) {
    assert.throws(() => answer(MADE_UP, 54, bare, NO_CATALOGUE), (error: unknown) => error instanceof RecipeError && /Television carries no definition/.test(error.message));
  }
});

test('an activity\'s keys are the document\'s, a gesture\'s second press among them, and its screen is the document\'s where stated', () => {
  const made = whole(document());
  const activity = made.activities[0]!;
  const chosen: Recipe = {
    ...made,
    activities: [{
      ...activity,
      keys: (activity.keys ?? []).map((one): RecipeKey => {
        if (one.key === 'Play') return { ...one, action: { nothing: true } };
        if (one.key === 'SwipeUp' && one.press === 'double') return { ...one, action: { device: 'Television', command: 'Guide' } };
        return one;
      }),
      sequences: [{ name: 'Films', steps: [{ device: 'Television', command: 'Netflix' }] }],
      screen: [{ device: 'Television', command: 'Guide', label: 'TV guide' }, { sequence: 'Films' }],
    }],
  };
  const watch = resolveMaps(MADE_UP, 54, chosen, NO_CATALOGUE).activities[0]!;
  assert.deepEqual(rows(watch), [
    ['VolumeUp', 'short', { device: 'Receiver', command: 'VolumeUp' }, true],
    ['VolumeUp', 'held', { nothing: true }, true],
    ['Play', 'short', { nothing: true }, false],
    ['SwipeUp', 'short', { device: 'Receiver', command: 'VolumeUp' }, true],
    ['SwipeUp', 'double', { device: 'Television', command: 'Guide' }, false],
  ]);
  assert.deepEqual(watch.screen, { items: [{ device: 'Television', command: 'Guide', label: 'TV guide' }, { sequence: 'Films' }], isDefault: false });
  // A key for a place the model does not have builds nothing and is the check's to list, so it is not answered.
  const elsewhere = document({ activity: { keys: [{ key: 'Red', action: { nothing: true } }] } });
  assert.equal(resolveMaps(MADE_UP, 54, elsewhere, NO_CATALOGUE).activities[0]!.keys.some((one) => one.key === 'Red'), false);
});

test('a build that lays keys out is asked for each key the document states otherwise, in its order, and nothing where it leaves one out', () => {
  const made = whole(document());
  const worked = workedOutMaps(MADE_UP, 54, made, NO_CATALOGUE);
  // A whole map as it was worked out asks nothing of the layout.
  const same = keysOverLayout(made, PLACES, worked);
  assert.deepEqual([...same.devices, ...same.activities].map((one) => one.keys), [undefined, undefined, undefined]);
  // Play stated otherwise, VolumeUp left out, a held press stated as worked out and a key the model lacks: the
  // layout is asked for Play as stated, for the model's lacking key as stated, and for VolumeUp to do nothing.
  const tv = made.devices[0]!;
  const keys: RecipeKey[] = [
    { key: 'Red', action: { nothing: true } },
    { key: 'Play', action: { device: 'Television', command: 'Guide' } },
    { key: 'VolumeUp', press: 'held', action: { nothing: true } },
  ];
  const asked = keysOverLayout({ ...made, devices: [{ ...tv, keys }, made.devices[1]!] }, PLACES, worked);
  assert.deepEqual(asked.devices[0]!.keys, [
    { key: 'Red', action: { nothing: true } },
    { key: 'Play', action: { device: 'Television', command: 'Guide' } },
    { key: 'VolumeUp', action: { nothing: true } },
  ]);
  // The control: the other owners, stated whole, ask nothing.
  assert.equal(asked.devices[1]!.keys, undefined);
});

/**
 * A place no device's or activity's map binds, `remote`, is answered for no owner, even where the document states it,
 * since no owner's map says what it does; a place no document states, `built` false, keeps what was worked out; and a
 * touch key, the `touch` surface, is answered like any other place for the owners that bind it, its surface carried
 * through. The family is the made up one with two places more.
 */
test('a remote place is answered for no owner, even where stated, and a touch key keeps its surface in the answer', () => {
  const more: FamilyMaps = {
    ...MADE_UP,
    places: () => [
      ...PLACES,
      { key: 'Off', surface: 'keypad', presses: ['short'], boundBy: 'remote', built: false, why: 'no map binds it' },
      { key: 'SoftLeft', surface: 'touch', presses: ['short'], boundBy: 'device', built: true },
    ],
  };
  const chosen = document({
    device: { keys: [{ key: 'Off', action: { device: 'Television', command: 'Guide' } }] },
    activity: { keys: [{ key: 'Off', action: { nothing: true } }] },
  });
  const { devices, activities } = resolveMaps(more, 54, chosen, NO_CATALOGUE);
  for (const owner of [...devices, ...activities]) assert.equal(owner.keys.some((one) => one.key === 'Off'), false, owner.name);
  assert.deepEqual(devices[0]!.keys.find((one) => one.key === 'SoftLeft'),
    { key: 'SoftLeft', surface: 'touch', press: 'short', action: { nothing: true }, isDefault: true });
  assert.equal(activities[0]!.keys.some((one) => one.key === 'SoftLeft'), false);
  // The control: the same place bound by both owners and stated by a document is answered for each as stated.
  const bound: FamilyMaps = { ...more, places: () => more.places(54).map((one) => (one.key === 'Off' ? { ...one, boundBy: 'both' as const, built: true } : one)) };
  const answered = resolveMaps(bound, 54, chosen, NO_CATALOGUE);
  assert.deepEqual(answered.devices[0]!.keys.find((one) => one.key === 'Off')?.action, { device: 'Television', command: 'Guide' });
  assert.deepEqual(answered.activities[0]!.keys.find((one) => one.key === 'Off')?.action, { nothing: true });
  // A place bound by both and stated by no document, `built` false, keeps what was worked out, whatever the document says.
  const unstated: FamilyMaps = { ...more, places: () => more.places(54).map((one) => (one.key === 'Off' ? { ...one, boundBy: 'both' as const } : one)) };
  const kept = resolveMaps(unstated, 54, chosen, NO_CATALOGUE);
  assert.deepEqual(kept.devices[0]!.keys.find((one) => one.key === 'Off')?.action, { nothing: true });
  assert.equal(kept.devices[0]!.keys.find((one) => one.key === 'Off')?.isDefault, true);
});

test('an activity using a device the document does not hold is refused, since there is no map to derive from', () => {
  const lost = document({ activity: { devices: [{ device: 'Player', roles: ['ChannelChanging'] }] } });
  assert.throws(() => resolveMaps(MADE_UP, 54, lost, NO_CATALOGUE), /uses Player, which is no device of the document/);
});

test('the lookup by model answers the maps of the families that state them, none for the rest, and refuses a model no family serves', () => {
  // The Harmony One's family states its maps, asked by the skin of the model asked for.
  const one = mapsOfModel({ name: 'Harmony One', skin: 54 });
  assert.equal(one?.skin, 54);
  assert.equal(typeof one?.maps.places, 'function');
  // The Harmony Touch's family states its maps too, its document family alike, at the remote's own skin.
  const touch = mapsOfModel({ name: 'Harmony Touch' });
  assert.equal(touch?.skin, 99);
  assert.equal(typeof touch?.maps.places, 'function');
  // The Harmony 600, 650 and 700's family states them, each model at its own first skin.
  for (const [name, skin] of [['Harmony 600', 71], ['Harmony 650', 72], ['Harmony 700', 66]] as const) {
    const four = mapsOfModel({ name });
    assert.equal(four?.skin, skin, name);
    assert.equal(typeof four?.maps.places, 'function', name);
  }
  for (const model of [{ name: 'Harmony 350' }, { name: 'Harmony 885' }]) {
    assert.equal(mapsOfModel(model), undefined, model.name);
  }
  assert.throws(() => mapsOfModel({ name: 'Harmony 525' }), NoFamilyError);
});
