/**
 * Choosing which attached remote to open: `openHarmony` and `openFileBasedRemote`, and the four lists beside them.
 *
 * An application opens a remote by saying nothing, when one is attached, or by naming a product id or a device path
 * when several are. The two functions answer with a transport or refuse, and **the refusal that matters most is the
 * one for several remotes that match**: two units of one model enumerate alike, so "whichever came first" must never
 * decide which unit a read, and one day a write, is about. Before this file every one of these refusals was run only
 * with hardware attached, behind the hardware switch, so the sentences an application shows a person for "nothing is
 * plugged in", "that is not the remote you named", "say which of the two" and "the system gave no path" were held by
 * nothing in an everyday run.
 *
 * **Nothing here reaches the USB bus.** The transport loads `node-hid` by a dynamic import at the moment it lists or
 * opens, and a resolve hook registered below answers that name with `fake-bus.ts`, a pretend bus whose devices a
 * test writes. The file checks before its first test that the name resolves to the pretend bus, and fails whole if
 * it does not, so no test can list the real one by accident. What is run is the functions' own choice, their
 * messages, which device they open and the guard on the transport they give; what is not run is `node-hid` itself,
 * which `hardware.test.ts` holds with a remote attached.
 *
 * **The family lines**, which a test of the predicates alone could not show: `openHarmony` never opens a Harmony
 * 300, 350 or Touch, nor a Harmony 890, nor a remote in its bootloader, and says no Harmony is attached when those
 * are all there is; `openFileBasedRemote` never opens a Harmony One. Each opens only what its own list holds.
 */
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  TransportError,
  listFileBasedRemotes,
  listHarmony,
  listMicrochipBootloaders,
  listTunnelledRemotes,
  openFileBasedRemote,
  openHarmony,
} from '../../src/index.ts';
import {
  ERASE_FLASH,
  FILE_OPEN,
  FILE_WRITE,
  GET_VERSION,
  MICROCHIP_BOOTLOADER_PRODUCT,
  MICROCHIP_VENDOR,
  encodeFileRequest,
} from '../../src/internal.ts';

import { bus, resetBus, type FakeDevice } from './fake-bus.ts';

const FAKE_BUS = new URL('./fake-bus.ts', import.meta.url).href;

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

/** The spare Harmony One and the everyday one: one product id, two paths, nothing else to tell them apart. */
const ONE_A: FakeDevice = {
  vendorId: LOGITECH,
  productId: 0xc121,
  path: 'pretend:one-a',
  product: 'Harmony Remote 0-3.4.0',
  manufacturer: 'Harmony Remote',
  release: 0x1054,
  serialNumber: 'a serial the lists must not carry',
};
const ONE_B: FakeDevice = {
  ...ONE_A,
  path: 'pretend:one-b',
};

/** A Harmony 650, on the product id the 600, 665 and 700 share. */
const H650: FakeDevice = {
  vendorId: LOGITECH,
  productId: 0xc122,
  path: 'pretend:650',
  product: 'Harmony Remote 0-0.4.0',
  manufacturer: 'Harmony Remote',
  release: 0x1072,
};

/** A Harmony 350 and a Harmony 300, which enumerate on one product id, and a Harmony Touch. */
const H350: FakeDevice = {
  vendorId: LOGITECH,
  productId: 0xc124,
  path: 'pretend:350',
  product: 'Harmony Remote 0-1.4.0',
  release: 0x1104,
};
const H300: FakeDevice = {
  ...H350,
  path: 'pretend:300',
  release: 0x1079,
};
const TOUCH: FakeDevice = {
  vendorId: LOGITECH,
  productId: 0xc12b,
  path: 'pretend:touch',
};

/** A Harmony 890, of the tunnelled family, a remote in its bootloader, and a Logitech mouse. */
const H890: FakeDevice = {
  vendorId: LOGITECH,
  productId: 0xc112,
  path: 'pretend:890',
};
const BOOTLOADER: FakeDevice = {
  vendorId: MICROCHIP_VENDOR,
  productId: MICROCHIP_BOOTLOADER_PRODUCT,
  path: 'pretend:bootloader',
};
const MOUSE: FakeDevice = {
  vendorId: LOGITECH,
  productId: 0xc077,
  path: 'pretend:mouse',
};

/** A refusal of the transport's own kind with exactly this sentence. */
function refusal(message: string): (error: unknown) => boolean {

  return (error) => {
    assert.ok(error instanceof TransportError, `a TransportError, not ${String(error)}`);
    assert.equal(error.message, message);
    return true;
  };

}

/** A report of the command protocol with this first byte, padded as the transport is handed one. */
function commandReport(first: number): Uint8Array {

  const out = new Uint8Array(64);

  out[0] = first;

  return out;

}

test('each list holds its own family off one bus, with six fields and no serial number', async () => {

  resetBus([ONE_A, H650, H350, TOUCH, H890, BOOTLOADER, MOUSE]);

  const harmony = await listHarmony();
  const fileBased = await listFileBasedRemotes();
  const tunnelled = await listTunnelledRemotes();
  const bootloaders = await listMicrochipBootloaders();

  assert.deepEqual(harmony.map((found) => found.path), ['pretend:one-a', 'pretend:650']);
  assert.deepEqual(fileBased.map((found) => found.path), ['pretend:350', 'pretend:touch']);
  assert.deepEqual(tunnelled.map((found) => found.path), ['pretend:890']);
  assert.deepEqual(bootloaders.map((found) => found.path), ['pretend:bootloader']);

  // What a found remote is: the six fields, each as the bus stated it, and the serial number left behind,
  // since a report built from this structure is published.
  assert.deepEqual(harmony[0], {
    vendorId: LOGITECH,
    productId: 0xc121,
    path: 'pretend:one-a',
    product: 'Harmony Remote 0-3.4.0',
    manufacturer: 'Harmony Remote',
    release: 0x1054,
  });
  assert.deepEqual(Object.keys(fileBased[1]!), ['vendorId', 'productId', 'path', 'product', 'manufacturer', 'release']);

  // Listing is not opening: four lists, four enumerations, no device claimed.
  assert.equal(bus.listed, 4);
  assert.deepEqual(bus.opened, []);

});

test('openHarmony with nothing attached says no Harmony remote is found, and opens nothing', async () => {

  resetBus([]);

  await assert.rejects(() => openHarmony(), refusal('no Harmony remote found on the USB bus'));
  assert.deepEqual(bus.opened, []);

});

test('openHarmony opens no Harmony 300, 350, Touch or 890 and no bootloader: with only those attached it finds no Harmony', async () => {

  // The claim the predicates alone cannot carry: the open itself, with a remote of each family it does not speak
  // to on the bus, named by product id and by path as well, since a selector must not reach past the family.
  resetBus([H350, H300, TOUCH, H890, BOOTLOADER, MOUSE]);

  await assert.rejects(() => openHarmony(), refusal('no Harmony remote found on the USB bus'));
  await assert.rejects(() => openHarmony({ productId: 0xc124 }), refusal('no Harmony remote found on the USB bus'));
  await assert.rejects(() => openHarmony({ path: 'pretend:touch' }), refusal('no Harmony remote found on the USB bus'));
  await assert.rejects(() => openHarmony({ path: 'pretend:890' }), refusal('no Harmony remote found on the USB bus'));
  assert.deepEqual(bus.opened, []);

  // And beside a Harmony it does open, the same selectors are told what is attached, which is that Harmony alone.
  resetBus([H350, ONE_A, TOUCH]);

  await assert.rejects(
    () => openHarmony({ productId: 0xc124 }),
    refusal('no attached remote matches the selector; attached: 0xc121'),
  );
  await assert.rejects(
    () => openHarmony({ path: 'pretend:touch' }),
    refusal('no attached remote matches the selector; attached: 0xc121'),
  );
  assert.deepEqual(bus.opened, []);

});

test('openHarmony with a selector no attached remote matches names what is attached, and opens nothing', async () => {

  resetBus([ONE_A, H650]);

  const attached = 'no attached remote matches the selector; attached: 0xc121, 0xc122';

  await assert.rejects(() => openHarmony({ productId: 0xc111 }), refusal(attached));
  await assert.rejects(() => openHarmony({ path: 'pretend:gone' }), refusal(attached));

  // Both parts of a selector have to hold: the 650's product id with the One's path is no remote.
  await assert.rejects(() => openHarmony({ productId: 0xc122, path: 'pretend:one-a' }), refusal(attached));
  assert.deepEqual(bus.opened, []);

});

test('openHarmony refuses to pick between several remotes that match, and opens nothing', async () => {

  // Two Harmony Ones: alike in everything but the path.
  resetBus([ONE_A, ONE_B]);

  const twoOnes = '2 remotes match; pass a path to say which. '
    + 'Attached: 0xc121 at pretend:one-a, 0xc121 at pretend:one-b';

  await assert.rejects(() => openHarmony(), refusal(twoOnes));
  await assert.rejects(() => openHarmony({ productId: 0xc121 }), refusal(twoOnes), 'the product id tells them apart no better');
  assert.deepEqual(bus.opened, []);

  // Two different models and no selector is the same refusal: nothing said which.
  resetBus([ONE_A, H650]);

  await assert.rejects(
    () => openHarmony(),
    refusal('2 remotes match; pass a path to say which. Attached: 0xc121 at pretend:one-a, 0xc122 at pretend:650'),
  );

  // Three, one of them stating no path: the count is of the matches, and the list says so of the one.
  resetBus([ONE_A, ONE_B, { ...ONE_A, path: undefined }]);

  await assert.rejects(
    () => openHarmony(),
    refusal('3 remotes match; pass a path to say which. '
      + 'Attached: 0xc121 at pretend:one-a, 0xc121 at pretend:one-b, 0xc121 at no path'),
  );
  assert.deepEqual(bus.opened, []);

});

test('openHarmony opens the one remote a path or a product id names among several, and no other', async () => {

  resetBus([ONE_A, ONE_B, H650]);

  await openHarmony({ path: 'pretend:one-b' });
  assert.deepEqual(bus.opened, ['pretend:one-b']);

  await openHarmony({ productId: 0xc122 });
  assert.deepEqual(bus.opened, ['pretend:one-b', 'pretend:650']);

  // And with one Harmony attached nothing has to be said, whatever else is on the bus.
  resetBus([H350, MOUSE, ONE_A, BOOTLOADER]);

  await openHarmony();
  assert.deepEqual(bus.opened, ['pretend:one-a']);

});

test('openHarmony refuses a remote the system states no path for, since nothing could be opened', async () => {

  resetBus([{ ...ONE_A, path: undefined }]);

  await assert.rejects(() => openHarmony(), refusal('the remote reported no device path'));
  assert.deepEqual(bus.opened, []);

});

test('the transport openHarmony gives passes a read to the device and refuses a report that changes the remote', async () => {

  resetBus([ONE_A]);

  const transport = await openHarmony();

  // A bare version request is a read, and reaches the device as its 64 bytes.
  await transport.write(commandReport(GET_VERSION));
  assert.equal(bus.written.length, 1);
  assert.equal(bus.written[0]!.length, 64);
  assert.equal(bus.written[0]![0], GET_VERSION);

  // An erase built by hand and handed straight to the transport is refused before the device sees it.
  await assert.rejects(
    () => transport.write(commandReport(ERASE_FLASH | 3)),
    (error: unknown) => error instanceof TransportError && /refusing to send command 0x/.test(error.message),
  );
  assert.equal(bus.written.length, 1, 'the erase reached no device');

  await transport.close();
  assert.equal(bus.closed, 1);

});

test('openFileBasedRemote with nothing of its family attached says so, a Harmony One on the bus or not', async () => {

  resetBus([]);

  await assert.rejects(() => openFileBasedRemote(), refusal('no remote of the file based family is attached'));

  // It opens no Harmony One, 650 or 890 and no bootloader, by any selector.
  resetBus([ONE_A, H650, H890, BOOTLOADER, MOUSE]);

  await assert.rejects(() => openFileBasedRemote(), refusal('no remote of the file based family is attached'));
  await assert.rejects(
    () => openFileBasedRemote({ productId: 0xc121 }),
    refusal('no remote of the file based family is attached'),
  );
  await assert.rejects(
    () => openFileBasedRemote({ path: 'pretend:one-a' }),
    refusal('no remote of the file based family is attached'),
  );
  assert.deepEqual(bus.opened, []);

});

test('openFileBasedRemote with a selector no attached remote matches names what is attached, and opens nothing', async () => {

  resetBus([H350, ONE_A]);

  const attached = 'no attached remote of that family matches the selector; attached: 0xc124';

  await assert.rejects(() => openFileBasedRemote({ productId: 0xc12b }), refusal(attached));
  await assert.rejects(() => openFileBasedRemote({ path: 'pretend:one-a' }), refusal(attached));
  await assert.rejects(() => openFileBasedRemote({ productId: 0xc124, path: 'pretend:300' }), refusal(attached));
  assert.deepEqual(bus.opened, []);

});

test('openFileBasedRemote refuses to pick between several remotes that match, and opens nothing', async () => {

  // A Harmony 300 and a Harmony 350 share a product id, so the id names neither.
  resetBus([H350, H300]);

  const both = '2 remotes match; pass a path to say which. Attached: 0xc124 at pretend:350, 0xc124 at pretend:300';

  await assert.rejects(() => openFileBasedRemote(), refusal(both));
  await assert.rejects(() => openFileBasedRemote({ productId: 0xc124 }), refusal(both));

  // A 350 and a Touch with no selector: the same refusal.
  resetBus([H350, TOUCH]);

  await assert.rejects(
    () => openFileBasedRemote(),
    refusal('2 remotes match; pass a path to say which. Attached: 0xc124 at pretend:350, 0xc12b at pretend:touch'),
  );
  assert.deepEqual(bus.opened, []);

});

test('openFileBasedRemote opens the one remote a path or a product id names among several, and no other', async () => {

  resetBus([H350, H300, TOUCH, ONE_A]);

  await openFileBasedRemote({ path: 'pretend:300' });
  assert.deepEqual(bus.opened, ['pretend:300']);

  await openFileBasedRemote({ productId: 0xc12b });
  assert.deepEqual(bus.opened, ['pretend:300', 'pretend:touch']);

  resetBus([ONE_A, H350, MOUSE]);

  await openFileBasedRemote();
  assert.deepEqual(bus.opened, ['pretend:350']);

});

test('openFileBasedRemote refuses a remote the system states no path for', async () => {

  resetBus([{ ...H350, path: undefined }]);

  await assert.rejects(() => openFileBasedRemote(), refusal('the remote reported no device path'));
  assert.deepEqual(bus.opened, []);

});

test('the transport openFileBasedRemote gives passes an open for reading and refuses a write, and puts a zero in front of what it sends', async () => {

  resetBus([H350]);

  const transport = await openFileBasedRemote();
  const read = encodeFileRequest(FILE_OPEN, [
    { kind: 'string', value: '/sys/sysinfo' },
    { kind: 'string', value: 'R' },
  ]);

  await transport.write(read);

  // The report id of zero in front, which the system drops, so the remote gets the report whole.
  assert.equal(bus.written.length, 1);
  assert.deepEqual(bus.written[0], [0x00, ...read]);

  await assert.rejects(
    () => transport.write(encodeFileRequest(FILE_WRITE, [{ kind: 'byte', value: 1 }])),
    TransportError,
  );
  assert.equal(bus.written.length, 1, 'the write reached no device');

  await transport.close();
  assert.equal(bus.closed, 1);

});
