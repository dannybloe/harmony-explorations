/**
 * **The bench Harmony 665 and Harmony 600, each on the one version the libraries support for it, taken through every
 * firmware step**: the dump, an install of its own firmware file, a repair from safe mode through its adoption record
 * and a reset, R69 to R71 and R97.
 *
 * **What was run.** On the 665, on 0.5: `read-firmware.ts`, read only; `install-firmware.ts --file
 * harmony-665-0.5-35c1687e.zip --commit` from the application, since 0.5's install request is read; then, in safe mode
 * entered by hand, `reset-remote.ts --repair --commit`; then from the application `reset-remote.ts --firmware ...
 * --commit`. On the 600, on 0.2, whose own install request is not read, every run started in safe mode entered by hand:
 * the install, the repair and the reset, the reset holding the remote to its record and building the document before
 * the install. Each commit followed its dry run.
 *
 * **What it measured, each against something independent of the line that states it.**
 *
 * 1. **The 0.5 dumped off the 665 is the supported file's image byte for byte**: the lab's dump against the image cut
 *    from the firmware file in the lab, two files of two sources.
 * 2. **Each install ended on the version it wrote, read back out of the processor byte for byte**: the journal's read
 *    back line at the length of the image cut from the file here, and the outcome `installed`. The 665's staging region
 *    kept before the erase held no image that verifies, so it kept no copy until this install gave it one; the 600's
 *    held a 0.2 that verifies and is the file's image byte for byte.
 * 3. **Each repair kept the configuration**: the copy read as the version the record states, the remote held to its
 *    record before the install and again after it, nothing staged by the host and no document written, and the read
 *    back of the version byte for byte. The 665's repair installed the copy the install before it had staged, which the
 *    order of the two journals shows.
 * 4. **Each reset ran whole**: the firmware installed and read back byte for byte, the model's empty document written
 *    through the record, and the store read. The 665's held no delay. **The 600's held two**, a power on delay and a
 *    delay between devices, which the reset cleared and read back as predicted, so a reset that clears a saved delay
 *    has run on a unit; the store as found is kept beside the journal and read here, independently of the journal's
 *    account of it.
 *
 * **What would have falsified it**: a dump or a read back of another version or length, a staging region as found that
 * contradicts the journal, a repair that wrote a document or was not held to its record twice, or a reset whose store
 * still held a delay.
 *
 * **What this does not show**: the 650 and 700, whose runs are `install-650-runs.test.ts` and
 * `install-700-runs.test.ts`; the screen after each step, seen at the bench and in the test notes. **Which
 * architectures**: 14, the Harmony 600 and 665, one unit each and one run of each step.
 *
 * **Sources checked first**: the units' test notes, `reference/architectures/harmony-600-650-700/firmware.md`, and the
 * headers of `installFirmware`, `repairRemote` and `resetRemote`.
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

const FILE_665 = 'harmony-665-0.5-35c1687e';
const FILE_600 = 'harmony-600-0.2-8cf8422a';

/** A firmware file of the lab's, by its name less `.zip`, unpacked to its application image. */
function image(name: string): Uint8Array {
  return unpackFirmware(new Uint8Array(readFileSync(join(lab.LAB!, 'firmware', 'files', `${name}.zip`)))).image;
}

/** A journal's lines with the time the scripts put before each one taken off. */
function linesOf(name: string): string[] {

  return text(name)
    .split('\n')
    .map((line) => line.replace(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z /, ''));

}

/** A file beside a journal of the lab's. */
function beside(name: string, file: string): Uint8Array {
  return new Uint8Array(readFileSync(join(dirname(lab.imagePath(name)!), file)));
}

/** The last outcome line of a journal. */
function outcomeOf(lines: readonly string[]): string | undefined {
  return lines.filter((line) => line.startsWith('outcome:')).at(-1);
}

/** Two images equal over their whole length. */
function same(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

test('the 0.5 dumped off the Harmony 665 is the supported file\'s image byte for byte', lab.skipUnless('h665_dump_05'), () => {

  assert.ok(same(lab.require_('h665_dump_05'), image(FILE_665)));

});

test('the Harmony 665 installed its 0.5 from the application, read back byte for byte, and kept no staged copy before it',
  lab.skipUnless('h665_install_journal'), () => {

    proves(70, ['harmony-665'], ['docs/test-notes/harmony-665.md#firmware-dumped-installed-repaired-and-reset-8-december-2026']);

    const lines = linesOf('h665_install_journal');
    const the05 = image(FILE_665);

    assert.match(lines[0]!, new RegExp(`^install-firmware: unit h665, file .*${FILE_665}\\.zip, commit$`));
    assert.ok(lines.includes('remote: firmware 0.5, application, architecture 14, skin 75'));
    assert.ok(lines.indexOf('backup: kept') < lines.indexOf('staged: 0.5, read back identical'));
    assert.ok(lines.includes(`after: the firmware read back is 0.5, ${the05.length} bytes, the image installed byte for byte`));
    assert.equal(outcomeOf(lines), 'outcome: installed');

    // The region as found, read before the erase: nothing that verifies, as on a 665 as it comes.
    const kept = beside('h665_install_journal', 'staging-region-as-found.bin');
    assert.equal(kept.length, 0x20000);
    assert.equal(checkFirmwareImage(kept).verifies, false);

  });

test('the Harmony 600 installed its 0.2 from safe mode, read back byte for byte, over a staged 0.2 that was the file\'s',
  lab.skipUnless('h600_install_journal'), () => {

    proves(70, ['harmony-600'], ['docs/test-notes/harmony-600.md#firmware-installed-repaired-and-reset-from-safe-mode-8-december-2026']);

    const lines = linesOf('h600_install_journal');
    const the02 = image(FILE_600);

    assert.match(lines[0]!, new RegExp(`^install-firmware: unit h600, file .*${FILE_600}\\.zip, commit$`));
    assert.ok(lines.includes('remote: firmware 0.2, safe mode, architecture 14, skin 71'));
    assert.ok(lines.indexOf('backup: kept') < lines.indexOf('staged: 0.2, read back identical'));
    assert.ok(lines.includes('after: firmware 0.2, software type 0, skin 71'));
    assert.ok(lines.includes(`after: the firmware read back is 0.2, ${the02.length} bytes, the image installed byte for byte`));
    assert.equal(outcomeOf(lines), 'outcome: installed');

    const kept = beside('h600_install_journal', 'staging-region-as-found.bin');
    assert.equal(kept.length, 0x20000);
    assert.equal(checkFirmwareImage(kept).verifies, true);
    assert.ok(the02.every((byte, i) => byte === kept[i]));

  });

for (const unit of [
  { label: 'h665', name: 'Harmony 665', version: '0.5', skin: 75, file: FILE_665 },
  { label: 'h600', name: 'Harmony 600', version: '0.2', skin: 71, file: FILE_600 },
] as const) {

  test(`a repair through the record had the ${unit.name}'s safe mode put its staged ${unit.version} back, held to its record before and after, the configuration kept`,
    lab.skipUnless(`${unit.label}_repair_journal`), () => {

      // A proof is read off its literal arguments, so each unit's is written out.
      if (unit.label === 'h665') proves(71, ['harmony-665'], ['docs/test-notes/harmony-665.md#firmware-dumped-installed-repaired-and-reset-8-december-2026']);
      else proves(71, ['harmony-600'], ['docs/test-notes/harmony-600.md#firmware-installed-repaired-and-reset-from-safe-mode-8-december-2026']);

      const lines = linesOf(`${unit.label}_repair_journal`);
      const length = image(unit.file).length;
      const holds = 'configuration: holds: the remote holds what its record says';
      const readBack = `firmware: after: the firmware read back is ${unit.version}, ${length} bytes, the image installed byte for byte`;

      assert.match(lines[0]!, new RegExp(`^reset-remote: unit ${unit.label}, the empty document, a repair from the copy the remote keeps, commit$`));
      assert.ok(lines.includes(`firmware: remote: firmware ${unit.version}, safe mode, architecture 14, skin ${unit.skin}`));
      assert.ok(lines.includes(`firmware: staged: application ${unit.version}, ${length} bytes, verifies`));
      assert.ok(lines.includes(
        `repair: the copy the remote keeps is ${unit.version}, the version its record says it ran, so its configuration is kept`,
      ));
      assert.ok(!lines.some((line) => line.startsWith(`firmware: staged: ${unit.version}, read back identical`)), 'nothing staged by the host');
      assert.ok(!lines.some((line) => line.startsWith('configuration: sync: written')), 'no document written');
      assert.ok(lines.includes(readBack));
      assert.equal(
        outcomeOf(lines),
        `outcome: repaired, the copy ${unit.version}, the record ${unit.version}, configuration kept`,
      );

      const held = lines.flatMap((line, i) => (line === holds ? [i] : []));
      assert.equal(held.length, 2);
      assert.ok(held[0]! < lines.indexOf(readBack));
      assert.ok(lines.indexOf(readBack) < held[1]!);

    });

  test(`a reset ran whole on the ${unit.name}: the ${unit.version} read back byte for byte, the empty document written, the store read`,
    lab.skipUnless(`${unit.label}_reset_journal`), () => {

      if (unit.label === 'h665') proves(97, ['harmony-665'], ['docs/test-notes/harmony-665.md#firmware-dumped-installed-repaired-and-reset-8-december-2026']);
      else proves(97, ['harmony-600'], ['docs/test-notes/harmony-600.md#firmware-installed-repaired-and-reset-from-safe-mode-8-december-2026']);

      const name = `${unit.label}_reset_journal`;
      const lines = linesOf(name);
      const written = 'configuration: sync: written, the remote new-configuration';
      const readBack = `firmware: after: the firmware read back is ${unit.version}, ${image(unit.file).length} bytes, the image installed byte for byte`;

      // The document written, kept beside the journal: the model's empty one.
      const document = recipe.open(JSON.parse(new TextDecoder().decode(beside(name, 'reset-document.json'))));
      assert.equal(document.model.name, unit.name);
      assert.equal(document.devices.length, 0);
      assert.equal(document.activities.length, 0);

      assert.match(lines[0]!, new RegExp(`^reset-remote: unit ${unit.label}, the empty document, firmware .*${unit.file}\\.zip, commit$`));
      assert.ok(lines.includes(readBack));
      assert.ok(lines.includes(`configuration: sync: the remote on the cable is the adopted ${unit.name}`));
      assert.ok(lines.includes(written));
      assert.ok(lines.includes(`saved delays: unit: the remote is ${unit.label}, by its identity block`));
      assert.ok(lines.indexOf(readBack) < lines.indexOf(written));
      assert.equal(outcomeOf(lines), 'outcome: reset');

    });

}

test('the Harmony 665\'s repair installed the copy its install had staged: the install first, the repair after',
  lab.skipUnless('h665_install_journal', 'h665_repair_journal'), () => {

    // Each journal's first line carries the time the script started; the install's precedes the repair's.
    const started = (name: string): string => /^(\S+) /.exec(text(name))![1]!;

    assert.ok(started('h665_install_journal') < started('h665_repair_journal'));

  });

test('the Harmony 665\'s reset found no saved delay; the Harmony 600\'s cleared the two it had saved',
  lab.skipUnless('h665_reset_journal', 'h600_reset_journal'), () => {

    assert.ok(linesOf('h665_reset_journal').includes('saved delays: saved: no delay; nothing to clear'));

    const lines = linesOf('h600_reset_journal');
    const cleared = 'saved delays: cleared: the store holds no delay';

    assert.ok(lines.includes('configuration: the remote is in safe mode, so the write is not asked: the remote is held to its record and the document built'));
    assert.ok(lines.includes('saved delays: saved: power on slot 0, key 2, 5 s'));
    assert.ok(lines.includes('saved delays: saved: inter device slot 0, key 2, 0.5 s'));
    assert.ok(lines.includes('saved delays: cleared: run 1 of 1, 8 writes, read back as predicted'));
    assert.ok(lines.indexOf('configuration: sync: written, the remote new-configuration') < lines.indexOf(cleared));

    // The store as found, kept before the clearing: read here, it is not empty, so the clearing had something to do.
    const store = beside('h600_reset_journal', 'settings-store-as-found.bin');
    assert.ok(store.length > 0);
    assert.ok(store.some((byte) => byte !== 0xff && byte !== 0x00));

  });
