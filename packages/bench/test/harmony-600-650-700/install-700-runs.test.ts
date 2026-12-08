/**
 * **A firmware install shown on a unit**: the bench Harmony 700 taken from 2.8 to Logitech's 2.5 and back to 2.8 by
 * `installFirmware`, which reads the firmware back out of the processor after the restart, and its configuration
 * written through its adoption record after the install, R70.
 *
 * **What a firmware install is, for a person holding the remote.** The remote keeps a copy to install from in its
 * external flash; an install writes Logitech's application there, sets a byte that asks for it to be installed and
 * restarts the remote, whose safe mode copies it into the processor and starts it. The screen shows "Upgrading" and
 * then "Upgrade successful".
 *
 * **Why the run goes through 2.5.** Installing the 2.8 the unit already ran would end with a remote reporting 2.8 and
 * running 2.8 whether anything was installed or not. So the unit was first taken to 2.5 by the bench's older route,
 * `packages/usb/bin/reinstall-firmware.ts` with the raw 2.5 image cut from the lab's firmware file, and only then given
 * the 2.8 file through `installFirmware`, so the version moves on both legs and the second one is the library's.
 *
 * **What it measured, each against something independent of the line that states it.**
 *
 * 1. **The first leg ended on 2.5**: the bench script started on 2.8, staged an image of 2.5 at the length the lab's
 *    2.5 file holds, read it back identical, and the remote came back reporting 2.5 in its application.
 * 2. **The second leg started where the first ended**: the copy `installFirmware` kept as the way back, the staging
 *    region read twice before any erase, holds the lab's 2.5 image byte for byte, a file the first leg's script
 *    never read; and the journal states the remote on 2.5 before it, and keeps the backup before it stages.
 * 3. **The install is shown by the firmware read out of the processor**: the journal states the read back as 2.8 at
 *    the length of the lab's 2.8 image, byte for byte the image, and the outcome `installed`, which `installFirmware`
 *    gives only on that comparison.
 * 4. **The configuration was written after**, as decision 18 asks: a commit through the unit's record on the fast
 *    route, the remote matched to its record, and a written result.
 * 5. **A reset ran whole on the unit after it**, R97, `reset-remote.ts --firmware`: the 2.8 file installed and read
 *    back out of the processor byte for byte, the model's empty document written through the record, and the saved
 *    delays step reading the store, which held none, so nothing was cleared; clearing a saved delay on this unit is
 *    its own run in the test notes. Two runs before it stopped and are the reason for two changes to `resetRemote`,
 *    the remote found again at its new path after the install and the store opened once the remote is back from the
 *    configuration's restart; the run that counts is the third.
 * 6. **The 2.8 dumped off the unit is Logitech's**: `read-firmware.ts`, read only, its bytes the image cut from the
 *    lab's 2.8 file byte for byte.
 * 7. **A repair through the record from safe mode**, R71, `reset-remote.ts --repair`, `repairRemote`: the unit put in
 *    safe mode by hand, the staged copy read as 2.8 and verifying, the version the record states, so the configuration
 *    was kept; the remote held to its record before the install and again after it, nothing staged by the host and no
 *    document written, and the firmware read back out of the processor 2.8 at the image's length, byte for byte.
 *
 * **What would have falsified it**: a second leg starting from anything but the 2.5 image, a read back of another
 * version or length, or an outcome other than `installed`; a configuration run that was a dry run or not on the
 * adopted unit.
 *
 * **What this does not show**: an install on the 600, 650 or 665, whose runs are their own; an install of a file
 * through safe mode on this unit, since both legs ran from the application and the repair installed the staged copy; and anything about the 2.5 build beyond that it
 * starts. **Which architectures**: 14, the Harmony 700 alone, one unit and one run.
 *
 * **Sources checked first**: the unit's test notes, `reference/architectures/harmony-600-650-700/firmware.md`
 * "Installing firmware", and `installFirmware`'s header. The screens were seen at the bench and are the test notes'.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import * as lab from '@freeharmony-sdk/lab';
import { unpackFirmware } from '@freeharmony-sdk/remote';
import { proves } from '@freeharmony-sdk/testkit/proof';

import { text } from './runs650.ts';

const TO_25 = 'h700_install_to_25_journal';
const TO_28 = 'h700_install_to_28_journal';
const CONFIGURATION = 'h700_install_configuration_journal';
const RESET = 'h700_reset_journal';

/** A firmware file of the lab's, by its name less `.zip`, unpacked to its application image. */
function image(name: string): Uint8Array {
  return unpackFirmware(new Uint8Array(readFileSync(join(lab.LAB!, 'firmware', 'files', `${name}.zip`)))).image;
}

/** A journal's lines with the time `install-firmware.ts` puts before each one taken off. */
function linesOf(name: string): string[] {
  return text(name)
    .split('\n')
    .map((line) => line.replace(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z /, ''));
}

test('the first leg took the Harmony 700 from 2.8 to the lab\'s 2.5', lab.skipUnless(TO_25), () => {

  const lines = linesOf(TO_25);
  const the25 = image('harmony-700-2.5-e6e95e5b');

  assert.ok(lines.includes('firmware 2.8, software type 0, architecture 14, skin 66'));
  assert.ok(lines.includes(`image to stage: version 2.5, ${the25.length} bytes of ${the25.length}, verifies`));
  assert.ok(lines.includes('staged and read back identical'));
  assert.ok(lines.includes('after: firmware 2.5, software type 0'));

});

test('the second leg installed the 2.8 file and read it back out of the processor byte for byte',
  lab.skipUnless(TO_28), () => {

    proves(70, ['harmony-700'], ['docs/test-notes/harmony-700.md#firmware-installed-from-a-file-8-december-2026']);

    const lines = linesOf(TO_28);
    const the25 = image('harmony-700-2.5-e6e95e5b');
    const the28 = image('harmony-700-2.8-ae341df2');

    // The way back kept before the erase is the image the first leg installed, read off the remote's staging region.
    const kept = new Uint8Array(readFileSync(join(dirname(lab.imagePath(TO_28)!), 'step2-staging-region-as-found.bin')));
    assert.equal(kept.length, 0x20000);
    assert.ok(the25.every((byte, i) => byte === kept[i]));

    assert.match(lines[0]!, /^install-firmware: unit h700, file .*harmony-700-2\.8-ae341df2\.zip, commit$/);
    assert.ok(lines.includes('remote: firmware 2.5, application, architecture 14, skin 66'));
    assert.ok(lines.indexOf('backup: kept') < lines.indexOf('staged: 2.8, read back identical'));
    assert.ok(lines.includes('after: firmware 2.8, software type 0, skin 66'));
    assert.ok(lines.includes(
      `after: the firmware read back is 2.8, ${the28.length} bytes, the image installed byte for byte`,
    ));
    assert.equal(lines.filter((line) => line.startsWith('outcome:')).at(-1), 'outcome: installed');

  });

test('the configuration was written through the record after the install', lab.skipUnless(CONFIGURATION), () => {

  const lines = linesOf(CONFIGURATION);

  assert.match(lines[0]!, /--adopted h700 --fast --commit$/);
  assert.ok(lines.includes('firmware 2.8, flash id 15:1C, architecture 14, skin 66'));
  assert.ok(lines.includes('sync: the remote on the cable is the adopted Harmony 700'));
  assert.ok(lines.includes('sync: written, the remote new-configuration'));

});

test('a reset ran whole on the Harmony 700: the 2.8 confirmed, the empty document written, the store read',
  lab.skipUnless(RESET), () => {

    proves(97, ['harmony-700'], ['docs/test-notes/harmony-700.md#a-reset-8-december-2026']);

    const lines = linesOf(RESET);
    const the28 = image('harmony-700-2.8-ae341df2');

    assert.match(lines[0]!, /^reset-remote: unit h700, the empty document, firmware .*harmony-700-2\.8-ae341df2\.zip, commit$/);
    assert.ok(lines.includes(
      `firmware: after: the firmware read back is 2.8, ${the28.length} bytes, the image installed byte for byte`,
    ));
    assert.ok(lines.includes('configuration: sync: the remote on the cable is the adopted Harmony 700'));
    assert.ok(lines.includes('configuration: sync: written, the remote new-configuration'));
    assert.ok(lines.includes('saved delays: unit: the remote is h700, by its identity block'));
    assert.ok(lines.includes('saved delays: saved: no delay; nothing to clear'));
    assert.equal(lines.filter((line) => line.startsWith('outcome:')).at(-1), 'outcome: reset');

    // The order: the firmware's last line before the configuration's write, the store read after the write.
    assert.ok(
      lines.findIndex((line) => line.startsWith('firmware: after: the firmware read back'))
        < lines.indexOf('configuration: sync: written, the remote new-configuration'),
    );
    assert.ok(
      lines.indexOf('configuration: sync: written, the remote new-configuration')
        < lines.indexOf('saved delays: saved: no delay; nothing to clear'),
    );

  });

test('the 2.8 dumped off the Harmony 700 is Logitech\'s byte for byte', lab.skipUnless('h700_dump_28'), () => {

  const dumped = lab.require_('h700_dump_28');
  const the28 = image('harmony-700-2.8-ae341df2');

  assert.equal(dumped.length, the28.length);
  assert.ok(dumped.every((byte, i) => byte === the28[i]));

});

test('a repair through the record had the Harmony 700\'s safe mode put its staged 2.8 back, held to its record before and after, the configuration kept',
  lab.skipUnless('h700_repair_journal'), () => {

    proves(71, ['harmony-700'], ['docs/test-notes/harmony-700.md#the-firmware-dumped-and-a-repair-from-safe-mode-8-december-2026']);

    const lines = linesOf('h700_repair_journal');
    const holds = 'configuration: holds: the remote holds what its record says';
    const readBack = `firmware: after: the firmware read back is 2.8, ${image('harmony-700-2.8-ae341df2').length} bytes, the image installed byte for byte`;

    assert.match(lines[0]!, /^reset-remote: unit h700, the empty document, a repair from the copy the remote keeps, commit$/);
    assert.ok(lines.includes('firmware: remote: firmware 2.3, safe mode, architecture 14, skin 66'));
    assert.ok(lines.includes('firmware: staged: application 2.8, 76672 bytes, verifies'));
    assert.ok(lines.includes(
      'repair: the copy the remote keeps is 2.8, the version its record says it ran, so its configuration is kept',
    ));
    assert.ok(!lines.some((line) => line.startsWith('firmware: staged: 2.8, read back identical')), 'nothing staged by the host');
    assert.ok(!lines.some((line) => line.startsWith('configuration: sync: written')), 'no document written');
    assert.ok(lines.includes('firmware: after: firmware 2.8, software type 0, skin 66'));
    assert.ok(lines.includes(readBack));
    assert.equal(
      lines.filter((line) => line.startsWith('outcome:')).at(-1),
      'outcome: repaired, the copy 2.8, the record 2.8, configuration kept',
    );

    // Held to its record before the install and again once it was back.
    const held = lines.flatMap((line, i) => (line === holds ? [i] : []));
    assert.equal(held.length, 2);
    assert.ok(held[0]! < lines.indexOf(readBack));
    assert.ok(lines.indexOf(readBack) < held[1]!);

  });
