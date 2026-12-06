/**
 * What is attached and the model each remote is, through `@freeharmony-sdk/remote/adopt`: `listAttached` over a
 * pretend USB bus, and `remoteModel` by a skin, a document and a name.
 *
 * **Why this test exists.** Finding what is attached took an application two enumerations, `skinId`, two openers and
 * `profileFor`, which refuses the Harmony 300, 350 and Touch; and going from what a remote reported to a document took
 * `capabilitiesOf` with a key written by hand. Here one list names, per remote, its model, skin, firmware, opener and
 * whether it is adopted, and the model it names is the one `recipe.create` takes.
 *
 * **Nothing here reaches the USB bus.** As in the USB package's `choosing-a-remote.test.ts`, a resolve hook answers
 * the name `node-hid` with the test kit's pretend bus, whose devices a test writes, and the file checks before its
 * first test that the hook bites. What is run is `listAttached` whole over the USB package's lists; what is not run
 * is `node-hid` itself.
 *
 * **What is claimed.** For each release model and its regional printing on the bus: the opener that takes it, its
 * skin, its firmware off its product string, its model's name, the model `recipe.create` takes and the drawing of its
 * face, and that the SDK adopts and writes it; that listing opens nothing; and that the opener named opens it by its
 * path. For a Harmony 300, which enumerates with its US printing's skin whatever its printing, the model's name with
 * no model and a sentence saying why; for a Harmony 890, no opener and a sentence naming no file; for a remote of no
 * known skin, no model and a sentence. And `remoteModel` for every release printing, by skin, by a document and by a
 * name, with its negatives: an unknown skin, a document of a model outside the release, and a name and a skin of two
 * models.
 *
 * **The controls**, run once each by a string replacement in `src/attached.ts` and reversed the same way: the command
 * protocol's remotes listed with the file protocol's opener fails the opener cases; the table of skins that name a
 * model and not its printing emptied fails the Harmony 300's case; and the adoption asked with no skin fails every
 * case's adoption.
 */
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { ModelMismatchError, recipe } from '@freeharmony-sdk/config';
import { listAttached, remoteModel } from '@freeharmony-sdk/remote/adopt';
import { openFileBasedRemote, openHarmony } from '@freeharmony-sdk/usb';
import { FAKE_BUS, bus, resetBus, type FakeDevice } from '@freeharmony-sdk/testkit/fake-bus';

// From here on the name `node-hid` is the pretend bus, for every module of this process. A test file runs in a
// process of its own, so no other file sees it.
registerHooks({
  resolve: (specifier, context, nextResolve) => {
    if (specifier === 'node-hid' || specifier.startsWith('node-hid/')) {
      return {
        url: FAKE_BUS,
        shortCircuit: true,
      };
    }
    return nextResolve(specifier, context);
  },
});

// The check that the hook bites, before any test: the name is asked for as the transport asks for it, and has to
// give the very object this file imported. Named through a constant so the compiler does not resolve it itself.
const NATIVE: string = 'node-hid';
const standIn = await import(NATIVE) as { bus?: unknown };

assert.equal(standIn.bus, bus, 'node-hid did not resolve to the pretend bus, so no test of this file may run');

const LOGITECH = 0x046d;

/** One release printing on the bus, and what `listAttached` is expected to say of it. */
interface OnTheBus {
  readonly device: FakeDevice;
  readonly opener: 'openHarmony' | 'openFileBasedRemote';
  readonly skin: number;
  readonly name: string;
  readonly recipeName: string;
  readonly silhouette: string;
}

/** A remote of the command protocol with this skin and product id, its descriptor's release BCD of 1000 and the skin. */
function commandRemote(
  skin: number,
  productId: number,
  version: string,
): FakeDevice {

  return {
    vendorId: LOGITECH,
    productId,
    path: `pretend:${skin}`,
    product: `Harmony Remote 0-${version}`,
    manufacturer: 'Harmony Remote',
    release: Number.parseInt(String(1000 + skin), 16),
    serialNumber: 'a serial the lists must not carry',
  };

}

const PRINTINGS: readonly OnTheBus[] = [
  {
    device: commandRemote(54, 0xc121, '3.4.0'),
    opener: 'openHarmony',
    skin: 54,
    name: 'Harmony One',
    recipeName: 'Harmony One',
    silhouette: 'one',
  },
  {
    device: commandRemote(59, 0xc121, '3.4.0'),
    opener: 'openHarmony',
    skin: 59,
    name: 'Harmony One',
    recipeName: 'Harmony One EMEA',
    silhouette: 'one',
  },
  {
    device: commandRemote(71, 0xc122, '0.2.0'),
    opener: 'openHarmony',
    skin: 71,
    name: 'Harmony 600',
    recipeName: 'Harmony 600',
    silhouette: 'h600',
  },
  {
    device: commandRemote(74, 0xc122, '0.4.0'),
    opener: 'openHarmony',
    skin: 74,
    name: 'Harmony 650',
    recipeName: 'Harmony 650 EMEA',
    silhouette: 'h650',
  },
  {
    device: commandRemote(75, 0xc122, '0.5.0'),
    opener: 'openHarmony',
    skin: 75,
    name: 'Harmony 665',
    recipeName: 'Harmony 665',
    silhouette: 'h665',
  },
  {
    device: commandRemote(69, 0xc122, '2.8.0'),
    opener: 'openHarmony',
    skin: 69,
    name: 'Harmony 700',
    recipeName: 'Harmony 700 EMEA',
    silhouette: 'h700',
  },
  {
    device: {
      vendorId: LOGITECH,
      productId: 0xc124,
      path: 'pretend:350',
      product: 'Harmony Remote 0-1.4.0',
      release: 0x1104,
    },
    opener: 'openFileBasedRemote',
    skin: 104,
    name: 'Harmony 350',
    recipeName: 'Harmony 350',
    silhouette: 'h350',
  },
  {
    device: {
      vendorId: LOGITECH,
      productId: 0xc12b,
      path: 'pretend:touch',
      release: 0x1099,
    },
    opener: 'openFileBasedRemote',
    skin: 99,
    name: 'Harmony Touch',
    recipeName: 'Harmony Touch',
    silhouette: 'touch',
  },
];

/** A Harmony 300, which enumerates with skin 78 whatever its printing, on the 350's product id. */
const H300: FakeDevice = {
  vendorId: LOGITECH,
  productId: 0xc124,
  path: 'pretend:300',
  product: 'Harmony Remote 0-1.4.0',
  release: 0x1078,
};

/** A Harmony 890, of the tunnelled family, skin 19 in its descriptor's plain binary form. */
const H890: FakeDevice = {
  vendorId: LOGITECH,
  productId: 0xc112,
  path: 'pretend:890',
  release: 0x0913,
};

/** A remote of the command protocol whose skin no model has. */
const UNKNOWN: FakeDevice = {
  vendorId: LOGITECH,
  productId: 0xc121,
  path: 'pretend:unknown',
  release: 0x1001,
};

/** A Logitech mouse, which no list names. */
const MOUSE: FakeDevice = {
  vendorId: LOGITECH,
  productId: 0xc077,
  path: 'pretend:mouse',
};

test('every release printing on the cable is listed with its opener, skin, firmware and model, and nothing is opened', async () => {

  resetBus([MOUSE, ...PRINTINGS.map((one) => one.device)]);

  const attached = await listAttached();

  assert.equal(bus.opened.length, 0, 'listing opened a remote');
  assert.deepEqual(attached.map((one) => one.found.path), PRINTINGS.map((one) => one.device.path));

  for (const [place, expected] of PRINTINGS.entries()) {

    const listed = attached[place]!;
    const what = `${expected.recipeName} at ${expected.device.path}`;

    assert.equal(listed.opener, expected.opener, what);
    assert.equal(listed.skin, expected.skin, what);
    assert.equal(listed.name, expected.name, what);
    assert.equal(listed.message, undefined, what);
    assert.deepEqual(listed.model?.recipeModel, { name: expected.recipeName, skin: expected.skin }, what);
    assert.equal(listed.model?.silhouette, expected.silhouette, what);
    assert.equal(listed.model?.builds, true, what);
    assert.equal(listed.adoption.adopt, true, what);
    assert.equal(listed.adoption.write, true, what);
    assert.deepEqual(listed.model?.adoption, listed.adoption, what);

    // The firmware is the product string's where it states one; the Touch's states none.
    const stated = expected.device.product?.replace('Harmony Remote 0-', '');

    assert.equal(listed.firmware?.againstNewest.running, stated, what);

    // The serial number enumeration also reports is not carried.
    assert.ok(!('serialNumber' in listed.found), what);

    // And the model listed is the one a document is made for.
    assert.deepEqual(recipe.create(listed.model!.recipeModel).model, listed.model!.recipeModel, what);

  }

});

test('the opener a remote is listed with opens it by its path, and the other opener does not', async () => {

  resetBus(PRINTINGS.map((one) => one.device));

  for (const listed of await listAttached()) {

    const path = listed.found.path!;
    const open = listed.opener === 'openHarmony' ? openHarmony : openFileBasedRemote;
    const other = listed.opener === 'openHarmony' ? openFileBasedRemote : openHarmony;
    const transport = await open({ path });

    await transport.close();
    assert.equal(bus.opened.at(-1), path);
    await assert.rejects(other({ path }));

  }

});

test('a Harmony 300 is named with no model, its printing being read when it is adopted', async () => {

  resetBus([H300]);

  const [listed] = await listAttached();

  assert.equal(listed?.opener, 'openFileBasedRemote');
  assert.equal(listed?.skin, 78);
  assert.equal(listed?.name, 'Harmony 300');
  assert.equal(listed?.model, undefined);
  assert.match(listed?.message ?? '', /a Harmony 300 says which of its printings it is only once it is read: adopt it/);
  // Adopted before its printing is known, as `adoptionAnswer` says of a skin off the cable.
  assert.equal(listed?.adoption.adopt, true);
  assert.equal(listed?.adoption.model, 'Harmony 300');

});

test('a Harmony 890 is listed with no opener, and a remote of no known skin with no model, each saying why in no file\'s words', async () => {

  resetBus([H890, UNKNOWN]);

  const attached = await listAttached();
  const unknown = attached.find((one) => one.found.path === UNKNOWN.path);
  const h890 = attached.find((one) => one.found.path === H890.path);

  assert.equal(bus.opened.length, 0);
  assert.equal(attached.length, 2);

  assert.equal(h890?.opener, undefined);
  assert.equal(h890?.skin, 19);
  assert.equal(h890?.model, undefined);
  assert.equal(h890?.adoption.adopt, false);
  assert.match(h890?.message ?? '', /another protocol over USB, which this library does not open/);

  assert.equal(unknown?.opener, 'openHarmony');
  assert.equal(unknown?.skin, 1);
  assert.equal(unknown?.model, undefined);
  assert.equal(unknown?.name, undefined);
  assert.match(unknown?.message ?? '', /this library knows no model of skin 1/);

  // No sentence sends a person to a file of this repository.
  for (const one of attached) {
    assert.doesNotMatch(one.message ?? '', /\.md\b|docs\/|reference\//);
  }

});

test('nothing attached is an empty list', async () => {

  resetBus([MOUSE]);

  assert.deepEqual(await listAttached(), []);

});

test('remoteModel answers each release printing by its skin, a document and its name alike, adopted and written', () => {

  for (const expected of PRINTINGS) {

    const bySkin = remoteModel(expected.skin);

    assert.ok(bySkin !== undefined, expected.recipeName);
    assert.deepEqual(bySkin.recipeModel, { name: expected.recipeName, skin: expected.skin });
    assert.equal(bySkin.adoption.adopt, true);
    assert.equal(bySkin.adoption.write, true);

    assert.deepEqual(remoteModel(recipe.create(bySkin.recipeModel)), bySkin);
    assert.deepEqual(remoteModel({ name: expected.recipeName }), bySkin);

  }

  // The Harmony 300's European printing, which a record states and a document is made for.
  assert.deepEqual(remoteModel(79)?.recipeModel, { name: 'Harmony 300', skin: 79 });
  assert.equal(remoteModel(79)?.silhouette, 'h300eu');

});

test('remoteModel answers nothing for an unknown skin and a model outside the bench, not adopted for one outside the release, and refuses two models', () => {

  assert.equal(remoteModel(9999), undefined);
  assert.equal(remoteModel(78), undefined);
  assert.equal(remoteModel(recipe.create({ name: 'Harmony 880' })), undefined);

  const h885 = remoteModel(recipe.create({ name: 'Harmony 885' }));

  assert.equal(h885?.builds, false);
  assert.equal(h885?.adoption.adopt, false);
  assert.equal(h885?.adoption.reason, 'model-not-built');

  assert.throws(() => remoteModel({ name: 'Harmony One', skin: 59 }), ModelMismatchError);

});
