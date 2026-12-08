/**
 * **The spare Harmony One's application installed over the copy it keeps, and repaired from safe mode through its
 * adoption record**, R70 and R71 on the Harmony One, decision 62, and what it reported of its firmware in both, R69.
 *
 * **What was run.** First `install-firmware.ts --unit one_spare --file harmony-one-3.4-812350ea.zip --commit`, from the
 * application on 3.4: the stored copy at external `0x3D0000` read twice and kept, erased, Logitech's 3.4 written over
 * it and read back, the status byte set to 2 and the remote restarted, so safe mode copied the stored image over the
 * application. Then the unit was put in safe mode by hand and `reset-remote.ts --unit one_spare --repair --commit`
 * ran `repairRemote`: the copy the remote keeps read, found to be the version its record says it ran, the remote held to
 * its record, the copy put back by safe mode, and the remote found again and held to its record once more.
 *
 * **What it measured, each against something independent of the line that states it.**
 *
 * 1. **The install ended in the application on 3.4, read back out of the processor byte for byte**: the journal's read
 *    back line names the length of the lab's 3.4 image, cut from Logitech's package here, and the outcome is
 *    `installed`.
 * 2. **The stored copy kept before the erase was Logitech's 3.4**: the region as found, read off the remote before
 *    anything changed, holds an image that verifies and is the package's application byte for byte, so the erase lost
 *    nothing the write did not put back.
 * 3. **The repair started in safe mode and ended in the application on 3.4 with the configuration kept**: the copy
 *    read as 3.4 and verifying, the remote held to its record before the install and after it, nothing staged by the
 *    host, and the outcome `repaired` with the configuration kept. The document named is the model's empty one, which
 *    a repair that keeps the configuration never writes.
 *
 * 4. **A reset ran whole after both**, R97: the 3.4 written over the stored copy, installed and read back byte for byte,
 *    then the model's empty document, kept beside the journal and read here, written through the record. The One keeps
 *    nothing a person sets outside its configuration, so the reset has no store to clear.
 *
 * **What would have falsified it**: a read back of another version or length, a region as found that does not verify
 * or differs from the package, an outcome other than `installed` or `repaired`, or a repair that wrote a document.
 *
 * **What this does not show**: an install of a version other than the one the remote ran, since 3.4 is the only build
 * Logitech made for the Harmony One that the libraries support; a repair whose copy differs from the record, which
 * writes the document after the install and is held against pretend remotes alone. **Which architectures**: 12, the
 * spare Harmony One alone, one unit and one run of each.
 *
 * **Sources checked first**: the unit's test notes, `reference/architectures/harmony-one/firmware.md`, and the headers
 * of `installFirmware` and `repairRemote`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { firmwareState } from '@freeharmony-sdk/usb';
import { checkFirmwareImage } from '@freeharmony-sdk/usb/internal';
import * as lab from '@freeharmony-sdk/lab';
import { unpackFirmware } from '@freeharmony-sdk/remote';
import { recipe } from '@freeharmony-sdk/config/node';
import { proves } from '@freeharmony-sdk/testkit/proof';

import { versionOfJournalLine } from '../harmony-600-650-700/firmwarejournal.ts';

const INSTALL = 'one_spare_install_journal';
const REPAIR = 'one_spare_repair_journal';
const PACKAGE = 'harmony-one-3.4-812350ea.zip';

/** A journal's lines with the time the scripts put before each one taken off. */
function linesOf(name: string): string[] {

  return new TextDecoder()
    .decode(lab.require_(name))
    .split('\n')
    .map((line) => line.replace(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z /, ''));

}

/** A file beside a journal of the lab's. */
function beside(name: string, file: string): Uint8Array {
  return new Uint8Array(readFileSync(join(dirname(lab.imagePath(name)!), file)));
}

/** Logitech's 3.4 application for the Harmony One, cut from their package in the lab. */
function the34(): Uint8Array {

  const packaged = readFileSync(join(lab.LAB!, 'firmware', 'files', PACKAGE));

  return unpackFirmware(new Uint8Array(packaged)).image;

}

test('the spare Harmony One\'s 3.4 went over its stored copy and was installed, read back out of the processor byte for byte',
  lab.skipUnless(INSTALL), () => {

    proves(70, ['harmony-one'], ['docs/test-notes/harmony-one.md#firmware-34-installed-over-the-stored-copy-8-december-2026']);

    const lines = linesOf(INSTALL);
    const image = the34();

    assert.match(lines[0]!, new RegExp(`^install-firmware: unit one_spare, file .*${PACKAGE.replace(/\./g, '\\.')}, commit$`));
    assert.ok(lines.includes('remote: firmware 3.4, application, architecture 12, skin 54'));
    assert.ok(lines.includes('unit: the remote is one_spare, by its identity block'));
    assert.ok(lines.indexOf('backup: kept') < lines.indexOf('staged: 3.4, read back identical'));
    assert.ok(lines.indexOf('staged: 3.4, read back identical') < lines.indexOf('install: status byte 2 and the restart sent'));
    assert.ok(lines.includes('after: firmware 3.4, software type 0, skin 54'));
    assert.ok(lines.includes(
      `after: the firmware read back is 3.4, ${image.length} bytes, the image installed byte for byte`,
    ));
    assert.equal(lines.filter((line) => line.startsWith('outcome:')).at(-1), 'outcome: installed');

    // The stored copy as found, read before the erase: Logitech's 3.4, so the erase lost nothing.
    const kept = beside(INSTALL, 'staging-region-as-found.bin');
    assert.equal(kept.length, 0x20000);
    assert.equal(checkFirmwareImage(kept).verifies, true);
    assert.ok(image.every((byte, i) => byte === kept[i]));

  });

test('a repair had the spare Harmony One\'s safe mode put its stored 3.4 back, held to its record before and after, the configuration kept',
  lab.skipUnless(REPAIR), () => {

    proves(71, ['harmony-one'], ['docs/test-notes/harmony-one.md#a-repair-from-safe-mode-through-the-record-8-december-2026']);

    const lines = linesOf(REPAIR);
    const holds = 'configuration: holds: the remote holds what its record says';
    const readBack = 'firmware: after: the firmware read back is 3.4, 60050 bytes, the image installed byte for byte';

    assert.match(lines[0]!, /^reset-remote: unit one_spare, the empty document, a repair from the copy the remote keeps, commit$/);
    assert.ok(lines.includes('firmware: remote: firmware 3.4, safe mode, architecture 12, skin 54'));
    assert.ok(lines.includes('firmware: staged: application 3.4, 60050 bytes, verifies'));
    assert.ok(lines.includes(
      'repair: the copy the remote keeps is 3.4, the version its record says it ran, so its configuration is kept',
    ));
    assert.ok(!lines.some((line) => line.startsWith('firmware: staged: 3.4, read back identical')), 'nothing staged by the host');
    assert.ok(!lines.some((line) => line.startsWith('configuration: sync: written')), 'no document written');
    assert.ok(lines.includes(readBack));
    assert.equal(
      lines.filter((line) => line.startsWith('outcome:')).at(-1),
      'outcome: repaired, the copy 3.4, the record 3.4, configuration kept',
    );

    // Held to its record before the install and again after it, the last time once the remote was back.
    const held = lines.flatMap((line, i) => (line === holds ? [i] : []));
    assert.equal(held.length, 2);
    assert.ok(held[0]! < lines.indexOf(readBack));
    assert.ok(lines.indexOf(readBack) < held[1]!);

    // The document named, kept beside the journal, is the model's empty one, and was not written.
    const document = recipe.open(JSON.parse(new TextDecoder().decode(beside(REPAIR, 'repair-document.json'))));
    assert.equal(document.model.name, 'Harmony One');
    assert.equal(document.devices.length, 0);
    assert.equal(document.activities.length, 0);

  });

test('a reset ran whole on the spare Harmony One: its 3.4 installed and read back byte for byte, the empty document written through its record',
  lab.skipUnless('one_spare_reset_journal'), () => {

    proves(97, ['harmony-one'], ['docs/test-notes/harmony-one.md#a-reset-through-the-record-8-december-2026']);

    const lines = linesOf('one_spare_reset_journal');
    const readBack = `firmware: after: the firmware read back is 3.4, ${the34().length} bytes, the image installed byte for byte`;
    const written = 'configuration: sync: written, the remote new-configuration';

    assert.match(lines[0]!, new RegExp(`^reset-remote: unit one_spare, the empty document, firmware .*${PACKAGE.replace(/\./g, '\\.')}, commit$`));
    assert.ok(lines.includes('firmware: remote: firmware 3.4, application, architecture 12, skin 54'));
    assert.ok(lines.includes('firmware: staged: 3.4, read back identical'));
    assert.ok(lines.includes(readBack));
    assert.ok(lines.includes('configuration: sync: the remote on the cable is the adopted Harmony One'));
    assert.ok(lines.includes(written));
    assert.ok(lines.indexOf(readBack) < lines.indexOf(written));
    assert.equal(lines.filter((line) => line.startsWith('outcome:')).at(-1), 'outcome: reset');

    // The document written, kept beside the journal: the model's empty one.
    const document = recipe.open(JSON.parse(new TextDecoder().decode(beside('one_spare_reset_journal', 'reset-document.json'))));
    assert.equal(document.model.name, 'Harmony One');
    assert.equal(document.devices.length, 0);
    assert.equal(document.activities.length, 0);

  });

test('what the spare Harmony One reported in safe mode and in its application, put through firmwareState: safe mode with no comparison, and 3.4 the newest',
  lab.skipUnless(INSTALL, REPAIR), () => {

    proves(69, ['harmony-one'], ['docs/test-notes/harmony-one.md#a-repair-from-safe-mode-through-the-record-8-december-2026']);

    // The version block each run read off the remote before anything else, as its journal recorded it, R69.
    const safe = linesOf(REPAIR).find((line) => line.startsWith('firmware: remote: firmware '));
    const application = linesOf(INSTALL).find((line) => line.startsWith('remote: firmware '));

    const inSafeMode = firmwareState(versionOfJournalLine(safe!));
    assert.equal(inSafeMode.mode, 'safe mode');
    assert.equal(inSafeMode.running, false);
    assert.equal(inSafeMode.againstNewest.kind, 'unknown');

    const running = firmwareState(versionOfJournalLine(application!));
    assert.equal(running.mode, 'application');
    assert.equal(running.running, true);
    assert.deepEqual(running.againstNewest, { kind: 'newest', running: '3.4', newest: '3.4' });

  });
