/**
 * Logitech's firmware package read into its regions, so an application can install the image it carries (R70).
 *
 * **The closure is the image's own checksum.** The reader finds the phase typed `Firmware_Main` by its type and
 * decodes its hex; the image's header, at the front of that payload, states a length and a checksum over it, and
 * the checksum is computed here over the bytes the reader produced. A wrong member, a wrong phase or a decode that
 * dropped or doubled a byte fails it. The two lengths, 76672 for the Harmony 700's 2.8 and 75392 for the Harmony
 * 650's 0.4, are the builds' sizes in `reference/architectures/harmony-600-650-700/firmware.md`, read off remotes
 * and out of the processor's flash by another route.
 *
 * **Its account fields are never read**: `Data.xml` holds a stranger's account id and session cookie, so the
 * reader skips every `.xml` member unread, and an archive of one `.xml` member holds no region at all.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { require_, skipUnless } from '@freeharmony-sdk/lab';
import { checkFirmwareImage } from '@freeharmony-sdk/usb/internal';
import {
  applicationOfPackage,
  FirmwarePackageError,
  metadataZip,
  readFirmwarePackage,
} from '../../src/internal.ts';

const PACKAGES = [
  {
    image: 'h700_hfw',
    version: '2.8',
    size: 76672,
    skin: '66',
  },
  {
    image: 'h650_hfw',
    version: '0.4',
    size: 75392,
    skin: '72',
  },
];

for (const expected of PACKAGES) {

  test(`the ${expected.version} package's application verifies at its own length, and names skin ${expected.skin}`, skipUnless(expected.image), () => {

    const firmwarePackage = readFirmwarePackage(require_(expected.image));
    const application = applicationOfPackage(firmwarePackage);
    const check = checkFirmwareImage(application.phase.payload);

    assert.deepEqual(
      firmwarePackage.regions.map((region) => region.name),
      ['Region_2.EZUpgrade', 'Region_3.EZHex'],
    );
    assert.equal(application.region.name, 'Region_2.EZUpgrade');
    assert.equal(check.version, expected.version);
    assert.equal(check.size, expected.size);
    assert.equal(check.verifies, true);

    // Both entries of the intended list, safe mode (4) and the application (0), name the skin. The not intended
    // list names eight other architectures whole, and of the Harmony One's and this platform's only the bootloader
    // (3) and the test personality (1).
    assert.deepEqual(
      application.region.intended.map((version) => [version['SOFTWARETYPE'], version['SKIN']]),
      [['4', expected.skin], ['0', expected.skin]],
    );
    assert.deepEqual(
      application.region.notIntended.map((version) => [version['ARCHITECTURE'], version['SOFTWARETYPE']]),
      [
        ['2', undefined],
        ['3', undefined],
        ['6', undefined],
        ['7', undefined],
        ['8', undefined],
        ['9', undefined],
        ['10', undefined],
        ['11', undefined],
        ['12', '3'],
        ['12', '1'],
        ['14', '3'],
        ['14', '1'],
      ],
    );

  });

}

test('the Harmony One\'s package carries its application as one of two phases, found by its type', skipUnless('one_hfw'), () => {

  const application = applicationOfPackage(readFirmwarePackage(require_('one_hfw')));
  const check = checkFirmwareImage(application.phase.payload);

  assert.equal(application.region.phases.length, 2);
  assert.equal(check.version, '3.4');
  assert.equal(check.verifies, true);

});

test('an archive whose only member is an .xml file holds no region, so its text is never read', () => {

  const archive = metadataZip('<MetaData></MetaData>', {
    year: 2026,
    month: 1,
    day: 1,
    hour: 0,
    minute: 0,
    second: 0,
  });

  assert.throws(
    () => readFirmwarePackage(archive),
    (error: unknown) => error instanceof FirmwarePackageError && /no region/.test(error.message),
  );

});

test('bytes that are not a ZIP archive are refused', () => {

  assert.throws(
    () => readFirmwarePackage(new Uint8Array(64)),
    (error: unknown) => error instanceof FirmwarePackageError && /not a ZIP/.test(error.message),
  );

});
