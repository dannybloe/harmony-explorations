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
 * 7. **A reset ran whole from safe mode**, R97: the unit in safe mode by hand, `reset-remote.ts --unit h650 --firmware
 *    harmony-650-0.4-591df4b1.zip --commit`, since the install rail does not admit 0.4 from its application. Before anything changed the
 *    remote it was held to its record and the empty document built, the configuration write not being asked in safe
 *    mode; then the 0.4 installed and read back out of the processor byte for byte, the empty document written through
 *    the record on 0.4, six erases each measured to stay inside their block, and the store read, holding no delay. A run
 *    before it stopped with nothing sent, since the reset asked the configuration write about a remote in safe mode,
 *    and is the reason `resetRemote` checks such a remote by its record and a build instead. **The document it wrote
 *    is the model's empty one**, R61, kept beside the journal: a Harmony 650's, with no device and no activity, and the
 *    unit's screen showed the empty configuration afterwards, seen at the bench.
 *
 * 8. **On 0.4 the unit learned a code and held no saved delay**, R54: three sessions, the first frame of press 1 33 flashes
 *    and pauses long and those of presses 2 and 3 35, counted here from the sessions filed beside the run, so the
 *    verdict that the last two agreed is checked against the captures rather than taken from the journal; the code
 *    kept is press 2's; and the store read before it holding no delay.
 *
 * **What would have falsified it**: an embedded configuration that differs from the package's, a read back of another
 * version or length, an outcome other than `installed`, or a configuration run not on 0.4 or not written.
 *
 * **What this does not show**: the 0.4 build's behaviour past starting and running its configuration, which the screen
 * showed at the bench; a saved delay cleared by a reset, since the store held none. **Which architectures**: 14, the Harmony 650 alone, one unit and one run.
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
import { recipe } from '@freeharmony-sdk/config/node';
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

test('a reset ran whole on the Harmony 650 from safe mode: held to its record, the 0.4 confirmed, the empty document written, the store read',
  lab.skipUnless('h650_reset_journal'), () => {

    proves(97, ['harmony-650'], ['docs/test-notes/harmony-650.md#a-reset-from-safe-mode-8-december-2026']);
    proves(61, ['harmony-650'], ['docs/test-notes/harmony-650.md#a-reset-from-safe-mode-8-december-2026']);

    const lines = linesOf('h650_reset_journal');

    // The document written, the one the journal's first line names, kept beside it: the model's empty one.
    const document = recipe.open(JSON.parse(new TextDecoder().decode(beside('h650_reset_journal', 'reset-document.json'))));
    assert.equal(document.model.name, 'Harmony 650');
    assert.equal(document.devices.length, 0);
    assert.equal(document.activities.length, 0);
    const written = 'configuration: sync: written, the remote new-configuration';

    assert.match(lines[0]!, /^reset-remote: unit h650, document .*, firmware .*harmony-650-0\.4-591df4b1\.zip, commit$/);
    assert.ok(lines.includes('firmware: remote: firmware 0.2, safe mode, architecture 14, skin 72'));
    assert.ok(lines.includes('configuration: holds: the remote holds what its record says'));
    assert.ok(lines.includes('firmware: after: the firmware read back is 0.4, 75392 bytes, the image installed byte for byte'));
    assert.ok(lines.includes('configuration: firmware 0.4, flash id 15:1C, architecture 14, skin 72'));
    assert.ok(lines.includes('configuration: sync: the remote on the cable is the adopted Harmony 650'));
    assert.equal(
      lines.filter((line) => line === 'configuration: the erase stayed inside its own block, measured on both sides').length,
      6,
    );
    assert.ok(lines.includes(written));
    assert.ok(lines.includes('saved delays: unit: the remote is h650, by its identity block'));
    assert.ok(lines.includes('saved delays: saved: no delay; nothing to clear'));
    assert.equal(lines.filter((line) => line.startsWith('outcome:')).at(-1), 'outcome: reset');

    // The order: held to its record before the install, the install before the write, the store read after it.
    assert.ok(
      lines.indexOf('configuration: holds: the remote holds what its record says')
        < lines.findIndex((line) => line.startsWith('firmware: after: the firmware read back')),
    );
    assert.ok(lines.findIndex((line) => line.startsWith('firmware: after: the firmware read back')) < lines.indexOf(written));
    assert.ok(lines.indexOf(written) < lines.indexOf('saved delays: saved: no delay; nothing to clear'));

  });

test('on 0.4 the Harmony 650 learned a code and held no saved delay',
  lab.skipUnless('h650_learn_04_run', 'h650_learn_04_journal', 'h650_settings_04_read'), () => {

    proves(54, ['harmony-650'], ['docs/test-notes/harmony-650.md#a-learn-and-the-saved-delays-on-04-8-december-2026']);

    const run = JSON.parse(new TextDecoder().decode(lab.require_('h650_learn_04_run')));
    const lines = text('h650_learn_04_journal').split('\n');

    // The run was on 0.4, its last two presses agreed and the second of them was kept.
    assert.equal(run.unit, 'h650');
    assert.equal(run.firmware, '0.4');
    assert.equal(run.result, 'agreed');
    assert.deepEqual(run.agreed, [2, 3]);
    assert.equal(run.kept, 2);
    assert.ok(lines.includes('firmware 0.4, skin 72'));
    assert.ok(lines.includes('the unit on the cable is the recorded h650'));

    // Agreement judged independently of the journal's verdict: the kept capture's first frame against press 3's, read
    // from the sessions filed beside the run.
    const firstFrame = (session: number): number[] => {

      const filed = JSON.parse(new TextDecoder().decode(beside('h650_learn_04_run', `20261208T191145Z-h650-learn-${session}.json`)));
      const durations: number[] = filed.capture.durations;
      const gap = durations.findIndex((us, i) => i % 2 === 1 && us > 20000);

      return durations.slice(0, gap);

    };
    assert.equal(firstFrame(1).length, 33);
    assert.equal(firstFrame(2).length, 35);
    assert.equal(firstFrame(3).length, 35);
    assert.deepEqual(run.capture.durations, JSON.parse(new TextDecoder().decode(
      beside('h650_learn_04_run', '20261208T191145Z-h650-learn-2.json'),
    )).capture.durations);

    const settings = text('h650_settings_04_read').split('\n');
    assert.ok(settings.includes('firmware 0.4: 8 slots a table, from 0x00 and 0x20'));
    assert.ok(settings.includes('no saved delays'));

  });
