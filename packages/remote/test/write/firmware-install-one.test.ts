/**
 * **Installing Logitech's 3.4 on the spare Harmony One, and bringing one back from the copy it keeps**, `installFirmware`
 * against a pretend One whose staging and install go through the real rails for architecture 12.
 *
 * The One installs as the Harmony 600 does from another place, `reference/architectures/harmony-one/firmware.md`,
 * "Installing an application": its staged copy is the stored copy at external `0x3D0000`, 128 KiB, which its safe mode
 * copies whole over the application at `0x020000` when it starts with the status byte at 2, **checking nothing**. So
 * what the install has to hold on it, each a test below:
 *
 * * **a firmware file is staged over the stored copy only after that copy is kept**, and the application read back
 *   from `0x020000` afterwards is the 3.4 byte for byte;
 * * **an application that does not verify is replaced**, from safe mode, as a running 3.4 is;
 * * **a recovery copies what is stored**, and only a stored copy that verifies: the One's copy checks nothing, so a
 *   broken one would be copied over the application, and the install refuses it before anything is sent;
 * * **the blocks on both sides of the stored copy are left as found**, the configuration's top below and the sector
 *   above;
 * * **a build whose status byte nobody read is refused by the rail**, 3.3 running its application;
 * * a dry run sends nothing that changes the remote.
 *
 * The runs that commit take a process of their own with the three firmware flags, `firmware-install-one-run.ts`, as
 * `firmware-install.test.ts` does for the Harmony 700.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { skipUnlessFirmwareFile } from '@freeharmony-sdk/lab';

import {
  FILE_ONE_34,
  runOne,
  type OneRun,
  type OneScenario,
} from './firmware-install-one-run.ts';
import { FIRMWARE_FLAGS, standInEnvironment } from './no-hardware.ts';

/** The pretend remote's calls that change it, which a run that is refused or dry must never reach. */
const CHANGES = /^(stageFirmware|requestFirmwareReinstall)/;
const changes = (run: OneRun): string[] => run.calls.filter((call) => CHANGES.test(call));

/** One run in a process of its own with the three firmware flags set; the remote is the pretend One. */
function withFlags(scenario: OneScenario): OneRun {

  const script = fileURLToPath(new URL('./firmware-install-one-run.ts', import.meta.url));
  const out = execFileSync(process.execPath, [script], {
    input: JSON.stringify(scenario),
    env: standInEnvironment(FIRMWARE_FLAGS),
    encoding: 'utf8',
    maxBuffer: 1 << 26,
  });

  return JSON.parse(out) as OneRun;

}

// The Harmony One's 3.4 file the runs install, from the folder FIRMWARE_PATH names or the cache `make firmware` fills.
const FILES = skipUnlessFirmwareFile(FILE_ONE_34);

describe('the 3.4 installed on a Harmony One from its firmware file', () => {

  it('keeps the stored copy as found, stages the 3.4 over it and reads the 3.4 back from the application', FILES, () => {

    const run = withFlags({});

    assert.equal(run.outcome, 'done');
    assert.equal(run.result?.outcome, 'installed');
    assert.deepEqual(run.result?.after, {
      firmware: '3.4',
      softwareType: 0,
      skin: 54,
    });
    assert.equal(run.result?.running?.sameAsImage, true);
    assert.deepEqual(run.kept, {
      length: 0x20000,
      asFound: true,
    });
    assert.equal(run.applicationIsThe34, true);
    assert.equal(run.storedIsThe34, true);
    assert.equal(run.besideKept, true);
    assert.ok(run.lines.includes('judged: Harmony One 3.4, the firmware the libraries support on it'));

    // The keeper before the first change, and the install after the stage.
    assert.deepEqual(
      run.calls.filter((call) => call === 'keepBackup' || CHANGES.test(call)),
      ['keepBackup', `stageFirmware ${run.result?.image.size}`, 'requestFirmwareReinstall'],
    );

  });

  it('replaces an application that does not verify, from safe mode', FILES, () => {

    const run = withFlags({
      softwareType: 4,
      application: 'broken',
    });

    assert.equal(run.result?.outcome, 'installed');
    assert.equal(run.result?.before.softwareType, 4);
    assert.equal(run.result?.after?.softwareType, 0);
    assert.equal(run.applicationIsThe34, true);
    assert.equal(run.besideKept, true);

  });

  it('refuses the Harmony One\'s 3.3, whose status byte nobody read, at the rail with nothing sent', FILES, () => {

    const run = withFlags({ firmware: 0x33 });

    assert.match(run.outcome, /^rail: /);
    assert.deepEqual(changes(run), []);
    assert.equal(run.applicationIsThe34, true);
    assert.equal(run.besideKept, true);

  });

});

describe('a Harmony One brought back from the copy it keeps', () => {

  it('copies the stored 3.4 over an application that does not verify, with no file and no erase of the copy', FILES, () => {

    const run = withFlags({
      file: false,
      softwareType: 4,
      application: 'broken',
    });

    assert.equal(run.result?.outcome, 'installed');
    assert.equal(run.result?.after?.firmware, '3.4');
    assert.equal(run.result?.running?.sameAsImage, true);
    assert.deepEqual(changes(run), ['requestFirmwareReinstall']);
    assert.equal(run.applicationIsThe34, true);
    assert.equal(run.storedIsThe34, true);

  });

  it('refuses a stored copy that does not verify, which the One would copy unchecked, before anything is sent', FILES, () => {

    const run = withFlags({
      file: false,
      softwareType: 4,
      application: 'broken',
      stored: 'broken',
    });

    assert.match(run.outcome, /^refused: the image staged on the remote cannot be installed/);
    assert.deepEqual(changes(run), []);
    assert.equal(run.applicationIsThe34, false);

  });

});

describe('a Harmony One with the flags shut, as the library ships', () => {

  it('a dry run reads the One and sends nothing that changes it', FILES, async () => {

    const run = await runOne({ commit: false });

    assert.equal(run.result?.outcome, 'dry run');
    assert.deepEqual(changes(run), []);
    assert.equal(run.calls.includes('keepBackup'), false);

  });

  it('a commit is refused by the staging rail, with nothing erased', FILES, async () => {

    const run = await runOne({});

    assert.match(run.outcome, /^rail: writing is disabled/);
    assert.deepEqual(changes(run), []);
    assert.equal(run.storedIsThe34, true);

  });

});
