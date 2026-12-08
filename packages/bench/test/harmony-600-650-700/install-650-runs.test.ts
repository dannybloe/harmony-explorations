/**
 * **The bench Harmony 650 taken from 0.2 to Logitech's 0.4** by `installFirmware`, from safe mode, and its
 * configuration written through its adoption record on 0.4, R70.
 *
 * **What was run.** The unit, on 0.2, was put in safe mode by hand, Play held while the batteries went in, since an
 * install from 0.2's application is not admitted. `install-firmware.ts --unit h650 --file harmony-650-0.4-591df4b1.zip
 * --commit` then kept the staging region, staged the 0.4 and had safe mode install it; the remote came back in its
 * application. The configuration it held went back through its record, `write-config.ts --adopted h650 --fast
 * --commit`, as decision 18 asks after an install.
 *
 * **Why the install wrote the application alone.** Logitech's package writes two regions, the application and the
 * embedded configuration at external `0x020000`, the screens safe mode shows. The unit's own embedded configuration,
 * read before the install, is the 0.4 package's region 3 byte for byte, so the region the install leaves alone is
 * already what Logitech's install would have written.
 *
 * **What it measured, each against something independent of the line that states it.**
 *
 * 1. **The unit's embedded configuration is the 0.4 package's region 3**: the lab's read of it against the lab's
 *    region 3 cut from Logitech's package, two files from two sources, equal over the container's 7115 bytes and
 *    erased past them.
 * 2. **The install started in safe mode on 0.2 and ended in the application on 0.4**, the read back out of the
 *    processor the length of the lab's 0.4 image and byte for byte that image, outcome `installed`.
 * 3. **The staging region kept before the erase is what the 650 holds as it comes**: no image that verifies, so
 *    nothing of a staged copy was lost.
 * 4. **The configuration was written on 0.4** through the record, the adopted unit matched, three erases each
 *    measured to stay inside their block, and a written result.
 *
 * 5. **The 0.4 dumped off the unit is Logitech's**: `read-firmware.ts`, read only, its bytes the lab's 0.4 image byte
 *    for byte.
 * 6. **A repair put the staged 0.4 back**, R71: the unit in safe mode by hand again, `install-firmware.ts --unit h650
 *    --commit` with no file, which asks safe mode to install what it keeps staged; the staged copy read as 0.4 and
 *    verifying before, nothing staged by the host, and the read back out of the processor 0.4 byte for byte after.
 *    The configuration came through it as its record says, by a dry run of a sync after.
 *
 * **What would have falsified it**: an embedded configuration that differs from the package's, a read back of another
 * version or length, an outcome other than `installed`, or a configuration run not on 0.4 or not written.
 *
 * **What this does not show**: the 0.4 build's behaviour past starting and running its configuration, which the screen
 * showed at the bench; a reset on the 650. **Which architectures**: 14, the Harmony 650 alone, one unit and one run.
 *
 * **Sources checked first**: the unit's test notes, `reference/architectures/harmony-600-650-700/firmware.md` "How
 * Logitech's client installs a package", and `installFirmware`'s header.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { checkFirmwareImage } from '@freeharmony-sdk/usb/internal';
import * as lab from '@freeharmony-sdk/lab';
import { unpackFirmware } from '@freeharmony-sdk/remote';
import { proves } from '@freeharmony-sdk/testkit/proof';

import { text } from './runs650.ts';

const INSTALL = 'h650_install_04_journal';
const CONFIGURATION = 'h650_install_configuration_journal';

/** A journal's lines with the time `install-firmware.ts` puts before each one taken off. */
function linesOf(name: string): string[] {
  return text(name)
    .split('\n')
    .map((line) => line.replace(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z /, ''));
}

/** A file beside a journal of the lab's. */
function beside(name: string, file: string): Uint8Array {
  return new Uint8Array(readFileSync(join(dirname(lab.imagePath(name)!), file)));
}

test('the Harmony 650\'s embedded configuration is the 0.4 package\'s region 3 byte for byte',
  lab.skipUnless(INSTALL, 'h650_safemode_gspm'), () => {

    const own = beside(INSTALL, 'embedded-before-04.bin');
    const packaged = lab.require_('h650_safemode_gspm');

    assert.equal(packaged.length, 7115);
    assert.ok(packaged.every((byte, i) => byte === own[i]));
    assert.ok(own.subarray(packaged.length).every((byte) => byte === 0xff));

  });

test('the Harmony 650 went from 0.2 in safe mode to 0.4, read back out of the processor byte for byte',
  lab.skipUnless(INSTALL), () => {

    proves(70, ['harmony-650'], ['docs/test-notes/harmony-650.md#firmware-04-installed-8-december-2026']);

    const lines = linesOf(INSTALL);
    const the04 = unpackFirmware(
      new Uint8Array(readFileSync(join(lab.LAB!, 'firmware', 'files', 'harmony-650-0.4-591df4b1.zip'))),
    ).image;

    assert.match(lines[0]!, /^install-firmware: unit h650, file .*harmony-650-0\.4-591df4b1\.zip, commit$/);
    assert.ok(lines.includes('remote: firmware 0.2, safe mode, architecture 14, skin 72'));
    assert.ok(lines.indexOf('backup: kept') < lines.indexOf('staged: 0.4, read back identical'));
    assert.ok(lines.includes('after: firmware 0.4, software type 0, skin 72'));
    assert.ok(lines.includes(
      `after: the firmware read back is 0.4, ${the04.length} bytes, the image installed byte for byte`,
    ));
    assert.equal(lines.filter((line) => line.startsWith('outcome:')).at(-1), 'outcome: installed');

    // What the 650 held staged as it came: no image that verifies, so the erase lost no copy.
    const kept = beside(INSTALL, 'staging-region-as-found.bin');
    assert.equal(kept.length, 0x20000);
    assert.equal(checkFirmwareImage(kept).verifies, false);

  });

test('the Harmony 650\'s configuration was written through its record on 0.4', lab.skipUnless(CONFIGURATION), () => {

  const lines = text(CONFIGURATION).split('\n');

  assert.match(lines[0]!, /--adopted h650 --fast --commit$/);
  assert.ok(lines.includes('firmware 0.4, flash id 15:1C, architecture 14, skin 72'));
  assert.ok(lines.includes('sync: the remote on the cable is the adopted Harmony 650'));
  assert.equal(lines.filter((line) => line === 'the erase stayed inside its own block, measured on both sides').length, 3);
  assert.ok(lines.includes('sync: written, the remote new-configuration'));

});

test('the 0.4 dumped off the Harmony 650 is Logitech\'s byte for byte', lab.skipUnless('h650_dump_04'), () => {

  const dumped = lab.require_('h650_dump_04');
  const the04 = unpackFirmware(
    new Uint8Array(readFileSync(join(lab.LAB!, 'firmware', 'files', 'harmony-650-0.4-591df4b1.zip'))),
  ).image;

  assert.equal(dumped.length, the04.length);
  assert.ok(dumped.every((byte, i) => byte === the04[i]));

});

test('a repair had safe mode put the staged 0.4 back on the Harmony 650, read back byte for byte',
  lab.skipUnless('h650_repair_journal'), () => {

    proves(71, ['harmony-650'], ['docs/test-notes/harmony-650.md#firmware-04-installed-8-december-2026']);

    const lines = linesOf('h650_repair_journal');

    assert.match(lines[0]!, /^install-firmware: unit h650, no file, a recovery, commit$/);
    assert.ok(lines.includes('remote: firmware 0.2, safe mode, architecture 14, skin 72'));
    assert.ok(lines.includes('staged: application 0.4, 75392 bytes, verifies'));
    assert.ok(!lines.some((line) => line.startsWith('staged: 0.4, read back identical')), 'nothing staged by the host');
    assert.ok(lines.includes('after: firmware 0.4, software type 0, skin 72'));
    assert.ok(lines.includes('after: the firmware read back is 0.4, 75392 bytes, the image installed byte for byte'));
    assert.equal(lines.filter((line) => line.startsWith('outcome:')).at(-1), 'outcome: installed');

  });
