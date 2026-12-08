/**
 * **The functions `capabilitiesOf` names for a model's firmware steps are functions on the entries it names.** The
 * codec answers what an application can do with a model's firmware, `ModelProperties.firmwareSteps`, and names the
 * function per step by its name and its entry: `readFirmware` and `readFileFamilyFirmware` on this package's main
 * entry, `installFirmware`, `repairRemote` and `resetRemote` on its write subpath, and `firmwareState`,
 * `firmwareStateOfProduct` and `firmwareStateOfIdentity` on the USB package's main entry. The codec depends on neither
 * package, so it cannot import them and holds the names as text; this package depends on both, so the names are held
 * to the code here, and a function renamed or moved off its entry fails this file rather than leaving an application a
 * name that resolves to nothing.
 *
 * **And the firmware read is named where it reads.** `readFirmware` reads the architectures `FIRMWARE_PLACES` names,
 * which `test/read/firmware.test.ts` holds; so the models whose answer names it for saving the firmware as a file are
 * exactly those whose architecture the table names, the Harmony One and the Harmony 600, 650, 665 and 700, and no
 * other model is offered the read by that name.
 *
 * **The control**: a name no entry carries and an entry that names no module are each caught by the same lookup, so
 * the check can fail.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { BENCH_MODELS } from '@freeharmony-sdk/base/requirements';
import { capabilitiesOf } from '@freeharmony-sdk/config';

import { FIRMWARE_PLACES } from '../../src/index.ts';

const PACKAGE = '@freeharmony-sdk/remote';
const MANIFEST = new URL('../../package.json', import.meta.url);

/**
 * The module an entry names: this package's own through its manifest's `exports`, since a package's tests reach its
 * sources by path; another package's by its name. Undefined for a subpath of this package the manifest does not export.
 */
function moduleOfEntry(entry: string): string | undefined {

  if (entry !== PACKAGE && !entry.startsWith(`${PACKAGE}/`)) return entry;

  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8')) as { exports: Record<string, string> };
  const subpath = entry === PACKAGE ? '.' : `.${entry.slice(PACKAGE.length)}`;
  const target = manifest.exports[subpath];

  return target === undefined ? undefined : new URL(`../../${target}`, import.meta.url).href;

}

/** Whether an entry carries a function of a name. */
async function isFunctionOn(name: string, entry: string): Promise<boolean> {

  const module = moduleOfEntry(entry);
  if (module === undefined) return false;

  const loaded = await import(module) as Record<string, unknown>;

  return typeof loaded[name] === 'function';

}

test('every function a release model\'s firmware steps name is a function on the entry named', async () => {

  const named: string[] = [];

  for (const model of BENCH_MODELS) {
    for (const step of capabilitiesOf(model.key)!.properties.firmwareSteps ?? []) {

      if (step.function === undefined) continue;

      const { name, entry } = step.function;
      assert.ok(await isFunctionOn(name, entry), `${model.name} ${step.step}: ${name} on ${entry}`);
      named.push(`${name} ${entry}`);

    }
  }

  // Every function the codec names, once each, so a name that leaves the answer is a line in this diff too.
  assert.deepEqual([...new Set(named)].sort(), [
    'firmwareState @freeharmony-sdk/usb',
    'firmwareStateOfIdentity @freeharmony-sdk/usb',
    'firmwareStateOfProduct @freeharmony-sdk/usb',
    'installFirmware @freeharmony-sdk/remote/write',
    'readFileFamilyFirmware @freeharmony-sdk/remote',
    'readFirmware @freeharmony-sdk/remote',
    'repairRemote @freeharmony-sdk/remote/write',
    'resetRemote @freeharmony-sdk/remote/write',
  ]);

});

test('saving the firmware names readFirmware exactly for the models whose architecture FIRMWARE_PLACES names', () => {

  const reading: string[] = [];

  for (const model of BENCH_MODELS) {

    const properties = capabilitiesOf(model.key)!.properties;
    const save = properties.firmwareSteps?.find((step) => step.step === 'save');
    const placed = properties.architecture !== undefined && FIRMWARE_PLACES[properties.architecture] !== undefined;

    // A model with a place but no firmware steps would be a read the answer never offers; none is.
    if (save === undefined) {
      assert.equal(placed, false, model.name);
      continue;
    }

    assert.equal(save.function?.name === 'readFirmware', placed, model.name);
    if (placed) reading.push(model.key);

  }

  assert.deepEqual(reading, [
    'harmony-one',
    'harmony-600',
    'harmony-650',
    'harmony-665',
    'harmony-700',
  ]);

});

test('the control: a name no entry carries, and an entry no module answers to, are caught', async () => {

  assert.equal(await isFunctionOn('readFirmware', PACKAGE), true);
  assert.equal(await isFunctionOn('installFirmware', PACKAGE), false, 'a write function is on no main entry');
  assert.equal(await isFunctionOn('readFirmwareOff', PACKAGE), false);
  assert.equal(await isFunctionOn('readFirmware', `${PACKAGE}/nowhere`), false);

});
