/**
 * **A key a document chooses for a device's own map, built on the Harmony 300 and 350**: the family's recipe keys,
 * `families/harmony-300-350/recipekeys.ts`, and the setup composer that lays each choice once every device is composed,
 * `composeNoScreenSetup`.
 *
 * **What is claimed.** On these remotes a device key selects the device's own map and that map is device mode, so a
 * device's key is the one place a person chooses what a key does; the one activity has no map. A choice of a command of
 * another device of the document makes the key run the very list that device's own map runs for that command, as
 * Logitech's compiles make a television's volume keys run the receiver's; a choice of nothing takes the key's entry out
 * of the map; and a choice of what the build lays there already changes no byte, which is the closure: the binding a
 * choice writes and the binding the build writes by itself are made by different code, `withMapBinding` and the device
 * composer's map, and they agree. A word is turned into its scan on the printing the document's model states, so the
 * European Harmony 300's Teletext key is scan 11, where the Harmony 350 has its third favourite key and no Teletext.
 *
 * **What is refused**: before anything is composed, and by the check an application runs, a word the printing has no
 * key for and a key a favourite channel of the same device is on; and as the setup is composed, a sequence, which a
 * device's map does not run, and a command the device does not have.
 *
 * **Why it was built**: Logitech's compiles of the family hold 26 device mode keys a document could not state, a key
 * sending another device's volume, the Harmony 350's fifth favourite key and the Harmony 300's Teletext key, found by
 * taking each compile over and building it again, `make takeover-census`. That census holds the build against those
 * compiles; this test holds the mechanism on our own test setup, with no lab.
 *
 * **Which architectures**: arch 16 alone, the Harmony 300 and 350; the other compiled families build a device's key
 * choice through the shared composer, `shared/setup.ts`, and their own tests.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Our letters and pictures are drawn from the font and icon files the Node resources supply.
import '../../../src/support/resources.node.ts';
import { buildFromRecipe, ComposeError, type Container, devices, parse } from '../../../src/node.ts';
import { deviceOwnKeys } from '../../../src/families/harmony-300-350/devices.ts';

const BUILT_AT = '2026-11-09T12:00:00';

type Json = Record<string, unknown>;

/**
 * Our Harmony 350 test setup, with `keys` stated on the devices named; on another model where given, its favourite
 * channels cut to the four keys the European Harmony 300 has for them.
 */
function setup(keys: Readonly<Record<string, readonly Json[]>>, model?: Json): Json {

  const json = JSON.parse(readFileSync(new URL('../../references/h350-test.json', import.meta.url), 'utf8')) as Json;
  const devicesOf = json.devices as Json[];

  for (const one of devicesOf) {
    const stated = keys[one.name as string];
    if (stated !== undefined) one.keys = stated;
  }

  if (model === undefined) return json;

  const favourites = (json.favourites as Json[]).map((one) => ({ ...one, channels: (one.channels as string[]).slice(0, 4) }));

  return { ...json, model, favourites };

}

/** The configuration a document builds, as bytes. */
function bytesOf(json: Json): Uint8Array {

  const out = buildFromRecipe(json, { builtAt: BUILT_AT, record: false });
  assert.equal(out.kind, 'configuration');

  return (out as { bytes: Uint8Array }).bytes;

}

function built(json: Json): Container {
  return parse(bytesOf(json));
}

/** The action list each scan of a device's own map runs on a press, by the device's name. */
function mapOf(c: Container, name: string): Map<number, number> {

  const group = devices(c).find((one) => one.name === name.replaceAll(' ', '_'))?.group;
  assert.ok(group !== undefined, name);

  return new Map(deviceOwnKeys(c, group)!.map((one) => [one.scan, one.list]));

}

test('a device\'s key chosen to send another device\'s command runs that device\'s own list, one chosen to do nothing loses its entry, and the rest of the map stays', () => {

  const plain = built(setup({}));
  const chosen = built(setup({
    Knoll: [{ key: 'VolumeUp', action: { device: 'LG TV', command: 'VolumeUp' } }],
    'LG TV': [{ key: 'Favorite5', action: { nothing: true } }],
  }));

  // Before: the Knoll's volume up is the receiver's, as Logitech routes it, and the LG's fifth favourite its Home.
  assert.equal(mapOf(plain, 'Knoll').get(49), mapOf(plain, 'Denon').get(49));
  assert.notEqual(mapOf(plain, 'Knoll').get(49), mapOf(plain, 'LG TV').get(49));
  assert.ok(mapOf(plain, 'LG TV').has(2));

  // After: the Knoll's volume up runs the LG's own list, the LG's fifth favourite key is unbound, and every other key
  // of both maps runs what it ran.
  assert.equal(mapOf(chosen, 'Knoll').get(49), mapOf(chosen, 'LG TV').get(49));
  assert.equal(mapOf(chosen, 'LG TV').has(2), false);
  const without = (map: Map<number, number>, scan: number) => [...map.keys()].filter((one) => one !== scan).sort((a, b) => a - b);
  assert.deepEqual(without(mapOf(chosen, 'Knoll'), 49), without(mapOf(plain, 'Knoll'), 49));
  assert.deepEqual(without(mapOf(chosen, 'LG TV'), 2), without(mapOf(plain, 'LG TV'), 2));
  assert.equal(mapOf(chosen, 'Knoll').size, mapOf(plain, 'Knoll').size);
  assert.equal(mapOf(chosen, 'LG TV').size, mapOf(plain, 'LG TV').size - 1);

});

test('a key chosen to do what the build lays there already gives the same configuration, byte for byte', () => {

  const plain = bytesOf(setup({}));
  const same = bytesOf(setup({
    Knoll: [{ key: 'VolumeUp', action: { device: 'Denon', command: 'VolumeUp' } }],
    'LG TV': [{ key: 'Favorite5', action: { device: 'LG TV', command: 'Home' } }, { key: 'Exit', action: { device: 'LG TV', command: 'Exit' } }],
  }));
  assert.ok(plain.length > 0);
  assert.deepEqual(same, plain);

  // The control: another command of the LG's own on its Exit key changes the file.
  const other = bytesOf(setup({ 'LG TV': [{ key: 'Exit', action: { device: 'LG TV', command: 'Back' } }] }));
  assert.notDeepEqual(other, plain);

});

test('a word is turned into its scan on the printing the model states: the European Harmony 300\'s Teletext key is scan 11', () => {

  const h300 = { name: 'Harmony 300', skin: 79 };
  const plain = built(setup({}, h300));
  const chosen = built(setup({ 'LG TV': [{ key: 'Teletext', action: { device: 'Plasma', command: 'Teletext' } }] }, h300));

  // The plasma's own map binds its Teletext on the key; the LG's binds nothing there until a choice puts the plasma's on.
  assert.ok(mapOf(plain, 'Plasma').has(11));
  assert.equal(mapOf(plain, 'LG TV').has(11), false);
  assert.equal(mapOf(chosen, 'LG TV').get(11), mapOf(chosen, 'Plasma').get(11));

  // The Harmony 350 has no Teletext key: scan 11 is its third favourite there.
  assert.throws(() => built(setup({ 'LG TV': [{ key: 'Teletext', action: { nothing: true } }] })),
    (error: unknown) => error instanceof ComposeError && /has no Teletext key its maps bind/.test(error.message));

});

test('a key the build cannot lay is refused: a favourite channel\'s key before anything is composed, a sequence, and a command the device lacks', () => {

  // The KPN's five favourite channels are on the five favourite keys.
  assert.throws(() => built(setup({ KPN: [{ key: 'Favorite1', action: { nothing: true } }] })),
    (error: unknown) => error instanceof ComposeError && /one of its favourite channels is on that key/.test(error.message));
  assert.throws(() => built(setup({ Knoll: [{ key: 'Menu', action: { sequence: 'Start' } }] })),
    (error: unknown) => error instanceof ComposeError && /runs a sequence, and a device has none/.test(error.message));
  assert.throws(() => built(setup({ Knoll: [{ key: 'Menu', action: { device: 'Denon', command: 'NoSuchCommand' } }] })),
    (error: unknown) => error instanceof ComposeError && /NoSuchCommand/.test(error.message));

});
