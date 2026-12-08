// What an application offers for a remote's firmware, asked before anything
// is opened: the steps the model offers, the firmware state off the bus, the
// supported firmware and where it is fetched from, and a reset of a pretend
// remote. The steps that change a remote's firmware run only on the units the
// libraries list.
import assert from 'node:assert/strict';
import { appendFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { firmwareAgainstNewest } from '@freeharmony-sdk/base';
import { capabilitiesOf, recipe } from '@freeharmony-sdk/config/node';
import {
  fetchSupportedFirmware,
  FirmwareFetchError,
  supportedFirmwareOf,
  type FirmwareCache,
} from '@freeharmony-sdk/remote';
import {
  adoptionAnswer,
  FirmwareInstallRefusal,
  installFirmware,
  pretendRemote,
  resetRemote,
  type RemoteResetStep,
} from '@freeharmony-sdk/remote/write';
import {
  firmwareStateOfIdentity,
  firmwareStateOfProduct,
} from '@freeharmony-sdk/usb';

// Five steps for every model that states them, always in this order, each
// with the function that does it and the entry it is on, or why it is not
// offered. On a Harmony 650 all five are offered.
const harmony650 = {
  name: 'Harmony 650',
};

const harmony300 = {
  name: 'Harmony 300',
};

const steps = capabilitiesOf(harmony650)!.properties.firmwareSteps!;

assert.deepEqual(
  steps.map((step) => step.step),
  ['save', 'install', 'repair', 'reset', 'state'],
);

assert.ok(steps.every((step) => step.offered));

const install = steps.find((step) => step.step === 'install')!;

assert.deepEqual(install.function, {
  name: 'installFirmware',
  entry: '@freeharmony-sdk/remote/write',
});

// A step not offered says why. A Harmony 300's firmware is saved as a file,
// and its install is not built.
const forThe300 = capabilitiesOf(harmony300)!.properties.firmwareSteps!;
const notYet = forThe300.find((step) => step.step === 'install')!;

assert.equal(notYet.offered, false);
assert.ok(notYet.why !== undefined && notYet.why.length > 0);

// The repair mode, Logitech's safe mode, and the keys a person holds while
// the batteries go in to start it: on a Harmony 600 and 650 that is also
// where an install starts.
const repairMode = capabilitiesOf(harmony650)!.properties.repairMode!;

assert.deepEqual(
  repairMode.enteredByHolding.map((key) => key.name),
  ['Play', 'OK'],
);

// The firmware state, from what a remote states on the bus before it is
// opened. A Harmony 700 on 2.5 is told a newer firmware exists.
const running = firmwareStateOfProduct({
  product: 'Harmony Remote 0-2.5.0',
  release: 0x1066,
});

assert.equal(running?.running, true);
assert.deepEqual(running?.againstNewest, {
  kind: 'newer exists',
  running: '2.5.0',
  newest: '2.8',
});

// In safe mode it reports the version of its safe mode image, 2.3 on a
// Harmony 700, which says nothing about its application, so nothing is
// compared.
const inSafeMode = firmwareStateOfProduct({
  product: 'Harmony Remote 4-2.3.0',
  release: 0x1066,
});

assert.equal(inSafeMode?.mode, 'safe mode');
assert.equal(inSafeMode?.running, false);
assert.equal(inSafeMode?.againstNewest.kind, 'unknown');

// A Harmony Touch states its version in its identity file alone, and the
// comparison is the same one, by skin.
const touch = firmwareStateOfIdentity(new Map([
  ['fw_type', '0'],
  ['fw_ver', '4.15.330'],
  ['skin', '99'],
]));

assert.equal(touch?.againstNewest.kind, 'newest');
assert.equal(firmwareAgainstNewest(99, '4.15.330').kind, 'newest');

// One firmware version per model is supported, known by its image's
// fingerprint. Asked about a remote, the adoption answer says which, whether
// the remote runs it and, on a build nobody has read, whether installing it
// first would make the remote written: a Harmony 600 on Logitech's 0.3.
assert.equal(supportedFirmwareOf('Harmony 650')?.version, '0.4');

const answer = adoptionAnswer({
  skin: 71,
  firmware: '0.3',
});

assert.equal(answer.write, false);
assert.equal(answer.reason, 'build-not-read');
assert.equal(answer.supportedFirmware, '0.2');
assert.equal(answer.runsSupportedFirmware, false);
assert.equal(answer.installFirst, true);

// The supported firmware is fetched on the application's say alone. Without
// `download` only the application's cache is looked in, and nothing goes out.
const empty: FirmwareCache = {
  read: async () => undefined,
  write: async () => {},
};

let requests = 0;

/** A network that answers every request with a 404. */
const nowhere = async (): Promise<Response> => {
  requests += 1;

  return new Response(null, {
    status: 404,
  });

};

const offline = await fetchSupportedFirmware('Harmony 650', {
  cache: empty,
  fetch: nowhere,
});

assert.equal(offline, undefined);
assert.equal(requests, 0);

// With `download` it is asked for twice before the fetch gives up, and a file
// is kept only where its image's fingerprint is the list's.
await assert.rejects(
  fetchSupportedFirmware('Harmony 650', {
    cache: empty,
    download: true,
    fetch: nowhere,
  }),
  FirmwareFetchError,
);

assert.equal(requests, 2);

// An install opens a remote only for a unit on the libraries' list, the units
// a firmware install has run on. Any other unit, a person's own remote
// among them, is refused before anything is opened.
let opened = 0;

await assert.rejects(
  installFirmware({
    unit: 'living-room-650',
    permittedUnit: new Uint8Array(16),
    open: async () => {
      opened += 1;
      throw new Error('never opened');
    },
    line: () => {},
  }),
  FirmwareInstallRefusal,
);

assert.equal(opened, 0);

// A reset with no firmware step is the configuration alone: the model's empty
// document written. Keep the document until the reset ends: a reset that
// stops part way is run again with the same one, since an empty document made
// again takes a new identifier and builds other bytes.
const model = {
  name: 'Harmony One',
};

const document = recipe.create(model);
const remote = pretendRemote({ model });

// The journal is required, as for a sync, and kept where it outlives the
// process. `onStep` is told where the reset is, the configuration step's own
// events among them, and can never stop it.
const folder = mkdtempSync(join(tmpdir(), 'reset-journal-'));
const journal = join(folder, 'reset.log');
const told: RemoteResetStep['step'][] = [];

const reset = await resetRemote({
  document,
  sync: {
    remote,
    sources: {
      builtAt: '2026-12-08T10:00:00',
    },
    onEvent: () => {},
  },
  line: (text) => appendFileSync(journal, `${text}\n`),
  onStep: (step) => {
    told.push(step.step);
  },
  commit: true,
});

assert.equal(reset.outcome, 'reset');
assert.equal(reset.configuration?.result, 'written');
assert.ok(told.includes('configuration'));
assert.ok(!told.includes('firmware'));
