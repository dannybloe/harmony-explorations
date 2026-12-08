/**
 * Four reads of `HarmonyRemote` run whole over a pretend remote: `readUnitIdentity`, `readSettingsStore`,
 * `readUpdateStatus` and `readHardwareFeature`.
 *
 * An application meets the first on every write: the unit's identity block is what says **which** remote is on
 * the cable, and every rail that names a unit compares what this method read. It meets the second when it shows
 * or clears a delay a Harmony 600, 650, 665 or 700 saved, the third around a firmware reinstall, and the fourth
 * where it asks for the battery. Each method's rail, its request builder and the address table were tested; what
 * was not is the method: **which reports it sends, in which order, to which address, and what it makes of the
 * replies**. A method that asked the right table and sent the read through the wrong path, or returned the bytes
 * of another place, passed everything.
 *
 * **The pretend remote does not read the library's address table**, `simulated-remote.ts`: each test places the
 * identity block or the store at an address written here as a number, and holds the report the method sent to
 * the same number, so the table, the method and this file have to agree and no two of them can agree alone.
 *
 * Only reads, so no flag is involved and everything runs in this process over an object with three methods.
 * The two members that change a remote, `requestFirmwareReinstall` and `writeSettings`, are run in
 * `../write/remote-writes.test.ts`, in processes started with their flags.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { HarmonyRemote, RemoteError } from '../../src/index.ts';
import { ProtocolError, UnitIdentityError } from '../../src/internal.ts';

import { simulatedRemote, unitBlock, type SimulatedRemoteOptions } from './simulated-remote.ts';

/**
 * A remote object over a pretend remote, with the short waits a stand in needs. The caller pins the architecture
 * the pretend remote states unless told another, or `'unpinned'` for a remote nobody has asked yet.
 */
function opened(options: SimulatedRemoteOptions, pinned: number | 'unpinned' = options.architecture) {

  const pretend = simulatedRemote(options);
  const settings = pinned === 'unpinned'
    ? { timeoutMs: 1, idlePolls: 3 }
    : { timeoutMs: 1, idlePolls: 3, architecture: pinned };

  return {
    pretend,
    remote: new HarmonyRemote(pretend.transport, settings),
  };

}

/** The first bytes of a report, as numbers. */
const head = (report: Uint8Array | undefined, count: number): number[] => [...(report ?? new Uint8Array(0)).subarray(0, count)];

const UNIT = unitBlock(1);

/** A store's two blocks with something in them, so a read of the wrong place cannot pass as a read of this. */
const STORE = Uint8Array.from({ length: 0x800 }, (_, at) => (at * 11 + 5) & 0xff);

test('readUnitIdentity on a Harmony One and on a Harmony 650 is one flash read of 64 bytes at page 0xFF offset 0xF400, returned as read', async () => {

  for (const architecture of [12, 14]) {
    const { pretend, remote } = opened({
      architecture,
      memory: [{ at: 0xfff400, bytes: UNIT }],
    });

    const block = await remote.readUnitIdentity();

    // One report, `READ_FLASH` with five bytes: the address high byte first, then the count.
    assert.deepEqual(pretend.log, ['read 0xfff400 64'], `architecture ${architecture}`);
    assert.equal(pretend.written.length, 1);
    assert.deepEqual(head(pretend.written[0], 6), [0x55, 0xff, 0xf4, 0x00, 0x00, 0x40]);

    // The 64 bytes arrive as a chunk of 62 and a chunk of 2, and come back joined in order.
    assert.deepEqual([...block], [...UNIT]);
  }

});

test('readUnitIdentity on a Harmony 525 reads its EEPROM at 0x200010 and on a Harmony 885 its flash at 0x000110', async () => {

  const places: readonly (readonly [number, number, string, number[]])[] = [
    [9, 0x200010, 'read 0x200010 64', [0x55, 0x20, 0x00, 0x10, 0x00, 0x40]],
    [8, 0x000110, 'read 0x110 64', [0x55, 0x00, 0x01, 0x10, 0x00, 0x40]],
  ];

  for (const [architecture, at, logged, bytes] of places) {
    const { pretend, remote } = opened({
      architecture,
      // The block where this model keeps it, and another unit's at the Harmony One's place: a method that
      // asked there would return the wrong unit, where one that asked nowhere returns `0xFF`.
      memory: [{ at, bytes: UNIT }, { at: 0xfff400, bytes: unitBlock(2) }],
    });

    assert.deepEqual([...await remote.readUnitIdentity()], [...UNIT], `architecture ${architecture}`);
    assert.deepEqual(pretend.log, [logged]);
    assert.deepEqual(head(pretend.written[0], 6), bytes);
  }

});

test('readUnitIdentity sends nothing while the architecture is unknown or has no known place, and reads once getVersion has said which', async () => {

  const memory = [{ at: 0xfff400, bytes: UNIT }];

  // Not pinned by the caller and not asked of the remote yet: where the block is cannot be known.
  const unknown = opened({ architecture: 14, memory }, 'unpinned');

  await assert.rejects(() => unknown.remote.readUnitIdentity(), UnitIdentityError);
  assert.deepEqual(unknown.pretend.log, []);

  // The version block says 14, and from then on the read goes out.
  await unknown.remote.getVersion();
  assert.deepEqual([...await unknown.remote.readUnitIdentity()], [...UNIT]);
  assert.deepEqual(unknown.pretend.log, ['version', 'read 0xfff400 64']);

  // An architecture nobody has an address for, the Harmony 890's, refuses rather than guessing a page.
  const noPlace = opened({ architecture: 10, memory });

  await assert.rejects(() => noPlace.remote.readUnitIdentity(), UnitIdentityError);
  assert.deepEqual(noPlace.pretend.log, []);

});

test('readSettingsStore on a Harmony 650 is one flash read of 2048 bytes at page 0xFF offset 0xEC00, returned as read', async () => {

  const { pretend, remote } = opened({
    architecture: 14,
    memory: [{ at: 0xffec00, bytes: STORE }, { at: 0xfff400, bytes: UNIT }],
  });

  const store = await remote.readSettingsStore();

  assert.deepEqual(pretend.log, ['read 0xffec00 2048']);
  assert.deepEqual(head(pretend.written[0], 6), [0x55, 0xff, 0xec, 0x00, 0x08, 0x00]);
  assert.equal(store.length, 2048);
  assert.deepEqual([...store], [...STORE]);

});

test('readSettingsStore on a Harmony 525 and on a Harmony 885 is refused before anything is sent, since neither has that page', async () => {

  for (const architecture of [9, 8]) {
    const { pretend, remote } = opened({
      architecture,
      memory: [{ at: 0xffec00, bytes: STORE }],
    });

    await assert.rejects(() => remote.readSettingsStore(), ProtocolError, `architecture ${architecture}`);
    assert.deepEqual(pretend.log, []);
  }

});

test('readUpdateStatus on a Harmony 700 and a Harmony One sends B2 06 00 and returns the byte the remote holds', async () => {

  // The Harmony One's READ_MISC selector 6 answers data memory 0x100 for an index of 0, as the 700's does, decision 62.
  for (const architecture of [14, 12] as const) {
    for (const status of [0, 2, 4]) {
      const { pretend, remote } = opened({
        architecture,
        memory: [],
        status,
      });

      assert.equal(await remote.readUpdateStatus(), status);
      assert.deepEqual(pretend.log, ['read misc 0x6 0x0']);
      assert.deepEqual(head(pretend.written[0], 3), [0xb2, 0x06, 0x00]);
    }
  }

});

test('readUpdateStatus is refused on every architecture but 14 and 12, and while it is unknown, before anything is sent', async () => {

  for (const architecture of [8, 9, 'unpinned'] as const) {
    const { pretend, remote } = opened({ architecture: 14, memory: [], status: 2 }, architecture);

    await assert.rejects(
      () => remote.readUpdateStatus(),
      (error: unknown) => error instanceof RemoteError
        && error.message === 'the update status byte is read on the architectures that install from it, 14 and 12, '
          + `and this remote is ${architecture}`,
    );
    assert.deepEqual(pretend.log, []);
  }

});

test('readUpdateStatus refuses a reply that echoes another selector, and one that is no value at all', async () => {

  // Selector 7 is the data memory read: a byte from it would look exactly like a status.
  const echoed = opened({ architecture: 14, memory: [], status: 2, echoesSelector: 0x07 });

  await assert.rejects(() => echoed.remote.readUpdateStatus(), RemoteError);

  const acknowledged = opened({ architecture: 14, memory: [], status: 2, answersMiscWithAnAck: true });

  await assert.rejects(
    () => acknowledged.remote.readUpdateStatus(),
    (error: unknown) => error instanceof RemoteError
      && error.message === 'the update status read answered with a ack reply',
  );

});

test('readHardwareFeature sends B3 0C 00 and the detail, and returns the two bytes after the selector, high byte first', async () => {

  const hardwareFeature = {
    0: [0x00, 0x01],
    1: [0x12, 0x34],
  } as const;

  for (const architecture of [12, 14]) {
    for (const detail of [0, 1] as const) {
      const { pretend, remote } = opened({ architecture, memory: [], hardwareFeature });

      assert.deepEqual([...await remote.readHardwareFeature(detail)], [...hardwareFeature[detail]]);
      assert.deepEqual(pretend.log, [`read misc 0xc 0x0 0x${detail}`]);
      assert.deepEqual(head(pretend.written[0], 4), [0xb3, 0x0c, 0x00, detail]);
    }
  }

});

test('readHardwareFeature is refused on a Harmony 525, while the architecture is unknown, and for a detail with no arm, before anything is sent', async () => {

  const unknown = opened({ architecture: 14, memory: [] }, 'unpinned');

  await assert.rejects(
    () => unknown.remote.readHardwareFeature(1),
    (error: unknown) => error instanceof RemoteError
      && error.message === 'the architecture is unknown; call getVersion() first',
  );
  assert.deepEqual(unknown.pretend.log, []);

  // Only selector 1 has a body on a Harmony 525, so this would answer two bytes it had just cleared.
  const h525 = opened({ architecture: 9, memory: [] });

  await assert.rejects(
    () => h525.remote.readHardwareFeature(1),
    (error: unknown) => error instanceof RemoteError && /a Harmony 525 has no READ_MISC body for selector 0x0c/.test(error.message),
  );
  assert.deepEqual(h525.pretend.log, []);

  // Details 0 and 1 have an arm in the firmware; any other would answer stale bytes.
  const stale = opened({ architecture: 14, memory: [] });

  await assert.rejects(() => stale.remote.readHardwareFeature(2), ProtocolError);
  assert.deepEqual(stale.pretend.log, []);

});

test('readHardwareFeature refuses a reply that echoes another selector, and one that is no value at all', async () => {

  const echoed = opened({ architecture: 14, memory: [], echoesSelector: 0x07 });

  await assert.rejects(
    () => echoed.remote.readHardwareFeature(1),
    (error: unknown) => error instanceof RemoteError && error.message === 'the remote echoed selector 0x7',
  );

  const acknowledged = opened({ architecture: 14, memory: [], answersMiscWithAnAck: true });

  await assert.rejects(
    () => acknowledged.remote.readHardwareFeature(1),
    (error: unknown) => error instanceof RemoteError
      && error.message === 'a hardware feature read answered with a ack reply',
  );

});
