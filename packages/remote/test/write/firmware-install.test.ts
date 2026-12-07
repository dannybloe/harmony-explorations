/**
 * **Installing Logitech's firmware on a Harmony 600, 650 or 700, and bringing one back from safe mode**,
 * `installFirmware`, against a pretend Harmony 700 whose staging and install go through the real rails (R70, R71).
 *
 * What the install has to hold, each a test below:
 *
 * * **the way back exists before the erase that needs it**: on a commit that stages, the staging region as it was
 *   found reaches `keepBackup` before the first call that changes the remote, and a keeper that fails stops the
 *   install with nothing sent;
 * * **the package is held to the remote it names**: the Harmony 650's 0.4 is refused on a remote reporting the
 *   Harmony 700's skin, before anything is sent;
 * * **the unit is the record's**, by its identity block, and a label off the list opens nothing;
 * * **a dry run sends nothing that changes the remote**, and with the firmware flags shut the rails refuse the stage
 *   itself;
 * * **a recovery installs what is staged**, and only on a remote in safe mode;
 * * the remote is waited for after the restart and read again, and an install it never answers after says so.
 *
 * The runs that commit take a process of their own with the three firmware flags, since the rails read them once as
 * `rails.ts` loads, and refuse `node-hid` there, `firmware-install-run.ts`; the rest run here with the flags shut.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { skipUnless } from '@freeharmony-sdk/lab';

import { FIRMWARE_INSTALL_UNITS } from '../../src/write.ts';
import { runInstall, type InstallRun, type InstallScenario } from './firmware-install-run.ts';
import { FIRMWARE_FLAGS, standInEnvironment } from './no-hardware.ts';

/** The pretend remote's calls that change it, which a run that is refused or dry must never reach. */
const CHANGES = /^(stageFirmware|requestFirmwareReinstall)/;
const changes = (run: InstallRun): string[] => run.calls.filter((call) => CHANGES.test(call));

/** One run in a process of its own with the three firmware flags set; the remote is the pretend one. */
function withFlags(scenario: InstallScenario): InstallRun {

  const script = fileURLToPath(new URL('./firmware-install-run.ts', import.meta.url));
  const out = execFileSync(process.execPath, [script], {
    input: JSON.stringify(scenario),
    env: standInEnvironment(FIRMWARE_FLAGS),
    encoding: 'utf8',
    maxBuffer: 1 << 26,
  });

  return JSON.parse(out) as InstallRun;

}

const LAB = skipUnless('h700_hfw', 'h650_hfw');

describe('a package installed', () => {

  it('keeps the staging region as found before anything is erased, stages the 2.8 image and finds it running after', LAB, () => {

    const run = withFlags({ package: 'h700_hfw' });

    assert.equal(run.outcome, 'done');
    assert.equal(run.result?.outcome, 'installed');
    assert.deepEqual(run.result?.before, {
      firmware: '2.5',
      softwareType: 0,
      skin: 66,
    });
    assert.deepEqual(run.result?.after, {
      firmware: '2.8',
      softwareType: 0,
      skin: 66,
    });
    assert.deepEqual(run.kept, {
      length: 0x20000,
      asFound: true,
    });
    assert.equal(run.stagedThePackage, true);

    // The keeper before the first change, and the install after the stage.
    assert.deepEqual(
      run.calls.filter((call) => call === 'keepBackup' || CHANGES.test(call)),
      ['keepBackup', 'stageFirmware 76672', 'requestFirmwareReinstall'],
    );

  });

  it('stops with nothing sent when the backup cannot be kept', LAB, () => {

    const run = withFlags({
      package: 'h700_hfw',
      keeperFails: true,
    });

    assert.match(run.outcome, /^refused: the backup could not be kept: the disk is full/);
    assert.deepEqual(changes(run), []);

  });

  it('refuses the Harmony 650\'s package on a remote reporting the Harmony 700\'s skin, before anything is sent', LAB, () => {

    const run = withFlags({ package: 'h650_hfw' });

    assert.match(run.outcome, /^refused: Region_2\.EZUpgrade is meant for skin 72, and the remote reports skin 66/);
    assert.deepEqual(changes(run), []);
    assert.equal(run.calls.includes('keepBackup'), false);

  });

  it('refuses a remote that is not the recorded unit, before anything is sent', LAB, () => {

    const run = withFlags({
      package: 'h700_hfw',
      onCable: 2,
    });

    assert.match(run.outcome, /^refused: .*not the unit/);
    assert.deepEqual(changes(run), []);

  });

  it('says so when the remote does not answer after its restart', LAB, () => {

    const run = withFlags({
      package: 'h700_hfw',
      opensFailing: -1,
    });

    assert.equal(run.result?.outcome, 'not back');
    assert.equal(run.result?.after, undefined);

  });

  it('waits out a remote that is off the bus for a while and reads it once it answers', LAB, () => {

    const run = withFlags({
      package: 'h700_hfw',
      opensFailing: 3,
    });

    assert.equal(run.result?.outcome, 'installed');
    assert.equal(run.calls.filter((call) => call === 'open failed').length, 3);

  });

});

describe('a remote brought back from what it holds staged', () => {

  it('installs the staged image on a remote in safe mode, with no package and no erase', LAB, () => {

    const run = withFlags({
      softwareType: 4,
      staged: 'image',
    });

    assert.equal(run.result?.outcome, 'installed');
    assert.equal(run.result?.after?.firmware, '2.8');
    assert.equal(run.result?.after?.softwareType, 0);
    assert.deepEqual(changes(run), ['requestFirmwareReinstall']);

  });

  it('refuses a remote running its application, which has nothing to bring back', LAB, () => {

    const run = withFlags({ staged: 'image' });

    assert.match(run.outcome, /^refused: the remote runs its application/);
    assert.deepEqual(changes(run), []);

  });

  it('refuses a staged image that does not verify', LAB, () => {

    const run = withFlags({ softwareType: 4 });

    assert.match(run.outcome, /^refused: the image staged on the remote cannot be installed/);
    assert.deepEqual(changes(run), []);

  });

});

describe('with the flags shut, as the library ships', () => {

  it('a dry run reads the remote and sends nothing that changes it', LAB, async () => {

    const run = await runInstall({
      package: 'h700_hfw',
      commit: false,
    });

    assert.equal(run.result?.outcome, 'dry run');
    assert.deepEqual(changes(run), []);
    assert.equal(run.calls.includes('keepBackup'), false);
    assert.ok(run.lines.some((text) => text.startsWith('dry run:')));

  });

  it('a commit keeps the backup and is then refused by the staging rail, with nothing erased', LAB, async () => {

    const run = await runInstall({ package: 'h700_hfw' });

    assert.match(run.outcome, /^rail: writing is disabled/);
    assert.deepEqual(changes(run), []);
    assert.equal(run.stagedThePackage, false);

  });

  it('a label off the list opens nothing', async () => {

    const run = await runInstall({ unit: 'oneprod' });

    assert.match(run.outcome, /^refused: oneprod is not a unit firmware may be installed on/);
    assert.deepEqual(run.calls, []);

  });

  it('a commit that stages and gives no keeper is refused before the remote is opened', LAB, async () => {

    const run = await runInstall({
      package: 'h700_hfw',
      noKeeper: true,
    });

    assert.match(run.outcome, /^refused: a commit that stages needs keepBackup/);
    assert.deepEqual(run.calls, []);

  });

  it('the units are the bench\'s Harmony 600, 650 and 700 and no others', () => {
    assert.deepEqual([...FIRMWARE_INSTALL_UNITS], ['h600', 'h650', 'h700']);
  });

});
