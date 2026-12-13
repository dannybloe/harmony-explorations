/**
 * **Installing Logitech's firmware on a Harmony 600, 650, 665 or 700 from a firmware file, and bringing one back from
 * safe mode**,
 * `installFirmware`, against a pretend Harmony 700 whose staging and install go through the real rails.
 *
 * What the install has to hold, each a test below:
 *
 * * **the way back exists before the erase that needs it**: on a commit that stages, the staging region as it was
 *   found reaches `keepBackup` before the first call that changes the remote, and a keeper that fails stops the
 *   install with nothing sent;
 * * **only the firmware the libraries support on the remote's model is installed**, judged by the image's
 *   fingerprint: the Harmony 650's 0.4 is refused on a remote reporting the Harmony 700's skin, and so is the 700's
 *   own 2.5, both before anything is sent; and bytes that are no firmware file open nothing;
 * * **the unit is the record's**, by its identity block, and a label off the list opens nothing;
 * * **a dry run sends nothing that changes the remote**, and with the firmware flags shut the rails refuse the stage
 *   itself;
 * * **a recovery installs what is staged**, and only on a remote in safe mode; a region holding nothing, erased as a
 *   Harmony 650 and 665 come, is refused as one that does not verify, and a file installs onto it from safe mode, the
 *   erased region kept first;
 * * the remote is waited for after the restart and read again, and an install it never answers after says so;
 * * **an install is shown by the firmware read back out of the processor**, byte for byte against the image, and not
 *   by the version it reports, which is the same number when the remote ran that version already: an application
 *   left as it was, or a read back that fails, ends `not confirmed`;
 * * **a stop is honoured only before the first command that changes the remote**: asked before the install, or while
 *   the backup is kept, it ends `FirmwareInstallStopped` with nothing staged or restarted, and for a recovery with no
 *   restart; asked once the stage has erased its first block, it is not honoured and the install runs to its end;
 * * **the steps a screen is told arrive in the order the install goes**, each count from 0 to its total, the backup's
 *   two reads together twice the region, the erase and the read back the region and the write the image; and a
 *   callback that throws changes nothing the remote is sent;
 * * **a person's own remote installs through its adoption record** as a bench unit does, its staging region kept
 *   first; a record of a model or build no bench run passed on, or with an identity of filler, opens nothing, and a
 *   remote on the cable that is not the record's unit is refused with nothing sent.
 *
 * The runs that commit take a process of their own with the three firmware flags, since the rails read them once as
 * `rails.ts` loads, and refuse `node-hid` there, `firmware-install-run.ts`; the rest run here with the flags shut.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { skipUnlessFirmwareFile } from '@freeharmony-sdk/lab';

import { ADOPTED_FIRMWARE_MODELS, FIRMWARE_INSTALL_UNITS } from '../../src/write.ts';
import {
  FILE_700_25,
  FILE_700_28,
  runInstall,
  type InstallRun,
  type InstallScenario,
} from './firmware-install-run.ts';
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

// The firmware files the runs read: the 2.8 installed, the 2.5 the pretend remote runs before, and the 650's 0.4 a
// run refuses. From the folder FIRMWARE_PATH names or the cache `make firmware` fills.
const FILES = skipUnlessFirmwareFile(
  FILE_700_28,
  FILE_700_25,
  'harmony-650-0.4-591df4b1',
);

describe('a firmware file installed', () => {

  it('keeps the staging region as found before anything is erased, stages the 2.8 image and finds it running after', FILES, () => {

    const run = withFlags({ file: FILE_700_28 });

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
    assert.equal(run.stagedThe28, true);
    assert.ok(run.lines.includes(`judged: Harmony 700 2.8, the firmware the libraries support on it`));

    // The keeper before the first change, and the install after the stage.
    assert.deepEqual(
      run.calls.filter((call) => call === 'keepBackup' || CHANGES.test(call)),
      ['keepBackup', 'stageFirmware 76672', 'requestFirmwareReinstall'],
    );

  });

  it('stops with nothing sent when the backup cannot be kept', FILES, () => {

    const run = withFlags({
      file: FILE_700_28,
      keeperFails: true,
    });

    assert.match(run.outcome, /^refused: the backup could not be kept: the disk is full/);
    assert.deepEqual(changes(run), []);

  });

  it('refuses the Harmony 650\'s 0.4 on a remote reporting the Harmony 700\'s skin, before anything is sent', FILES, () => {

    const run = withFlags({ file: 'harmony-650-0.4-591df4b1' });

    assert.equal(
      run.outcome,
      'refused: harmony-650-0.4-591df4b1 is not the firmware the libraries support on the remote, skin 66, '
        + 'which is Harmony 700 2.8',
    );
    assert.deepEqual(changes(run), []);
    assert.equal(run.calls.includes('keepBackup'), false);

  });

  it('refuses the Harmony 700\'s own 2.5, a version the libraries do not support, before anything is sent', FILES, () => {

    const run = withFlags({ file: 'harmony-700-2.5-e6e95e5b' });

    assert.match(run.outcome, /^refused: harmony-700-2\.5-e6e95e5b is not the firmware the libraries support/);
    assert.deepEqual(changes(run), []);
    assert.equal(run.calls.includes('keepBackup'), false);

  });

  // The pretend remote is made from the lab's flash reads whatever the case, so these two need the lab as well.
  it('refuses bytes that are no firmware file before the remote is opened', FILES, async () => {

    const run = await runInstall({ notAFirmwareFile: true });

    assert.match(run.outcome, /^refused: the firmware file cannot be read: not a firmware file/);
    assert.deepEqual(run.calls, []);

  });

  it('refuses a remote that is not the recorded unit, before anything is sent', FILES, () => {

    const run = withFlags({
      file: FILE_700_28,
      onCable: 2,
    });

    assert.match(run.outcome, /^refused: .*not the unit/);
    assert.deepEqual(changes(run), []);

  });

  it('says so when the remote does not answer after its restart', FILES, () => {

    const run = withFlags({
      file: FILE_700_28,
      opensFailing: -1,
    });

    assert.equal(run.result?.outcome, 'not back');
    assert.equal(run.result?.after, undefined);

  });

  it('waits out a remote that is off the bus for a while and reads it once it answers', FILES, () => {

    const run = withFlags({
      file: FILE_700_28,
      opensFailing: 3,
    });

    assert.equal(run.result?.outcome, 'installed');
    assert.equal(run.calls.filter((call) => call === 'open failed').length, 3);

  });

  it('reads a window of the staging region again when the remote answers one out of sequence', FILES, () => {

    const run = withFlags({
      file: FILE_700_28,
      firstFlashReadFails: true,
    });

    assert.equal(run.result?.outcome, 'installed');
    assert.equal(run.kept?.asFound, true);

    // The first window asked twice, the second time read whole.
    const reads = run.calls.filter((call) => call.startsWith('readFlash'));
    assert.equal(reads[0], reads[1]);

  });

  it('reads the 2.8 back out of the processor, byte for byte, before it says installed', FILES, () => {

    const run = withFlags({ file: FILE_700_28 });

    assert.equal(run.result?.outcome, 'installed');
    assert.deepEqual(run.result?.running, {
      version: '2.8',
      size: run.result?.image.size,
      sameAsImage: true,
    });

    // Every read of the processor's flash comes after the restart, so none of them is the application as it was.
    const restart = run.calls.indexOf('requestFirmwareReinstall');
    const first = run.calls.findIndex((call) => call.startsWith('readInternalMemory'));
    assert.ok(first > restart);

  });

  it('is not confirmed when the processor still runs the 2.5, whatever the version reports', FILES, () => {

    const run = withFlags({
      file: FILE_700_28,
      copyFails: true,
    });

    assert.equal(run.result?.outcome, 'not confirmed');
    assert.equal(run.result?.after?.firmware, '2.8');
    assert.equal(run.result?.running?.version, '2.5');
    assert.equal(run.result?.running?.sameAsImage, false);

  });

  it('is not confirmed when the firmware cannot be read back in three openings', FILES, () => {

    const run = withFlags({
      file: FILE_700_28,
      readsFail: true,
    });

    assert.equal(run.result?.outcome, 'not confirmed');
    assert.equal(run.result?.running, undefined);
    assert.ok(run.lines.some((line) => line.startsWith('after: the firmware could not be read back')));

    // One opening for the version once back, then three for the read back, each read retried within it.
    const restart = run.calls.indexOf('requestFirmwareReinstall');
    assert.equal(run.calls.slice(restart).filter((call) => call === 'open').length, 4);

  });

});

describe('a remote brought back from what it holds staged', () => {

  it('installs the staged image on a remote in safe mode, with no file and no erase', FILES, () => {

    const run = withFlags({
      softwareType: 4,
      staged: 'image',
    });

    assert.equal(run.result?.outcome, 'installed');
    assert.equal(run.result?.after?.firmware, '2.8');
    assert.equal(run.result?.after?.softwareType, 0);
    assert.equal(run.result?.running?.sameAsImage, true);
    assert.deepEqual(changes(run), ['requestFirmwareReinstall']);

  });

  it('refuses a remote running its application, which has nothing to bring back', FILES, () => {

    const run = withFlags({ staged: 'image' });

    assert.match(run.outcome, /^refused: the remote runs its application/);
    assert.deepEqual(changes(run), []);

  });

  it('refuses a staged image that does not verify', FILES, () => {

    const run = withFlags({ softwareType: 4 });

    assert.match(run.outcome, /^refused: the image staged on the remote cannot be installed/);
    assert.deepEqual(changes(run), []);

  });

  // A Harmony 650 and 665 come with nothing staged, every byte of the region erased, which is not an image that fails
  // its check but no image at all.
  it('refuses a remote in safe mode holding nothing staged, before anything is sent', FILES, () => {

    const run = withFlags({
      softwareType: 4,
      staged: 'nothing',
    });

    assert.match(run.outcome, /^refused: the image staged on the remote cannot be installed as it stands; give a firmware file/);
    assert.deepEqual(changes(run), []);

    // The journal says there is nothing, and names no version read out of erased bytes.
    assert.ok(run.lines.includes('staged: nothing, the region is erased'));
    assert.ok(!run.lines.some((text) => text.startsWith('staged: application')));

  });

  // The way back for such a remote is a file: a Harmony 600, and a 650 on 0.2 or 0.4, install from safe mode alone.
  it('installs a file on a remote in safe mode holding nothing staged, keeping the erased region first', FILES, () => {

    const run = withFlags({
      file: FILE_700_28,
      softwareType: 4,
      staged: 'nothing',
    });

    assert.equal(run.result?.outcome, 'installed');
    assert.equal(run.result?.before?.softwareType, 4);
    assert.equal(run.result?.after?.firmware, '2.8');
    assert.equal(run.result?.after?.softwareType, 0);
    assert.deepEqual(run.kept, {
      length: 0x20000,
      asFound: true,
    });
    assert.equal(run.stagedThe28, true);
    assert.deepEqual(
      run.calls.filter((call) => call === 'keepBackup' || CHANGES.test(call)),
      ['keepBackup', 'stageFirmware 76672', 'requestFirmwareReinstall'],
    );

  });

});

describe('a stop and the steps a screen is told', () => {

  /** The steps' names in order, each run of one name told once, as a screen's headline would change. */
  const headlines = (run: InstallRun): string[] => run.steps
    .map((at) => at.step)
    .filter((name, i, all) => name !== all[i - 1]);

  /** The last count told for a step, and its total. */
  const last = (run: InstallRun, name: string): { done: number; total: number } | undefined => {

    const counted = run.steps.filter((at) => at.step === name && 'done' in at) as { done: number; total: number }[];
    const end = counted.at(-1);

    return end === undefined ? undefined : {
      done: end.done,
      total: end.total,
    };

  };

  it('a stop asked before the install ends it stopped, with nothing staged, restarted or kept', FILES, () => {

    const run = withFlags({
      file: FILE_700_28,
      stop: 'before',
    });

    assert.equal(run.outcome, 'stopped: stopped before anything was sent that changes the remote');
    assert.deepEqual(changes(run), []);
    assert.equal(run.calls.includes('keepBackup'), false);
    assert.equal(run.stagedThe28, false);
    assert.ok(run.lines.includes('stopped as asked, before the first command that changes the remote: nothing was sent'));

    // The remote was still read and judged whole before the stop was honoured, so the account says what it holds.
    assert.ok(run.lines.some((text) => text.startsWith('backup: the staging region')));

  });

  it('a stop asked while the backup is kept is honoured before the first erase', FILES, () => {

    const run = withFlags({
      file: FILE_700_28,
      stop: 'in-keep',
    });

    assert.match(run.outcome, /^stopped: /);
    assert.equal(run.kept?.asFound, true);
    assert.deepEqual(changes(run), []);
    assert.equal(run.calls.some((call) => call.startsWith('erase')), false);

  });

  it('a stop asked after the stage\'s first erase is not honoured, and the install runs to its end', FILES, () => {

    const run = withFlags({
      file: FILE_700_28,
      stop: 'after-erase',
    });

    assert.equal(run.outcome, 'done', run.lines.join('\n'));
    assert.equal(run.result?.outcome, 'installed');
    assert.equal(run.stagedThe28, true);
    assert.deepEqual(changes(run), ['stageFirmware 76672', 'requestFirmwareReinstall']);
    assert.equal(run.lines.some((text) => text.startsWith('stopped as asked')), false);

  });

  it('a recovery asked to stop sends no restart, and without the stop it installs', FILES, () => {

    const stopped = withFlags({
      softwareType: 4,
      staged: 'image',
      stop: 'before',
    });

    assert.match(stopped.outcome, /^stopped: /);
    assert.deepEqual(changes(stopped), []);

    // The control: the same recovery with no stop asked.
    const plain = withFlags({
      softwareType: 4,
      staged: 'image',
    });

    assert.equal(plain.result?.outcome, 'installed');
    assert.deepEqual(changes(plain), ['requestFirmwareReinstall']);

  });

  it('tells the steps in the order the install goes, each count reaching its total', FILES, () => {

    const run = withFlags({ file: FILE_700_28 });

    assert.equal(run.result?.outcome, 'installed');
    assert.deepEqual(headlines(run), [
      'reading',
      'reading-backup',
      'keeping-backup',
      'erasing',
      'writing',
      'reading-back',
      'restarting',
      'waiting',
      'reading-result',
    ]);

    // The backup is the region read twice; the erase and the read back are the region, the write the image.
    assert.deepEqual(last(run, 'reading-backup'), {
      done: 2 * 0x20000,
      total: 2 * 0x20000,
    });
    assert.deepEqual(last(run, 'erasing'), {
      done: 0x20000,
      total: 0x20000,
    });
    assert.deepEqual(last(run, 'writing'), {
      done: 76672,
      total: 76672,
    });
    assert.deepEqual(last(run, 'reading-back'), {
      done: 0x20000,
      total: 0x20000,
    });

    // Every count only grows, from 0.
    for (const name of ['reading-backup', 'erasing', 'writing', 'reading-back']) {

      const counted = run.steps.filter((at) => at.step === name) as { done: number }[];

      assert.equal(counted[0]!.done, 0, name);
      assert.ok(counted.every((at, i) => i === 0 || at.done > counted[i - 1]!.done), name);

    }

    // A dry run tells only what it reads, and a recovery has no backup and no stage.
    const dry = withFlags({
      file: FILE_700_28,
      commit: false,
    });
    const recovery = withFlags({
      softwareType: 4,
      staged: 'image',
    });

    assert.deepEqual(headlines(dry), ['reading', 'reading-backup']);
    assert.deepEqual(headlines(recovery), ['reading', 'restarting', 'waiting', 'reading-result']);

  });

  it('an onStep that throws on every step stops nothing: the same calls go out and the install completes', FILES, () => {

    const run = withFlags({
      file: FILE_700_28,
      stepThrows: true,
    });
    const plain = withFlags({ file: FILE_700_28 });

    assert.equal(run.outcome, 'done');
    assert.equal(run.result?.outcome, 'installed');
    assert.deepEqual(run.calls, plain.calls);
    assert.equal(run.steps.length, plain.steps.length);

  });

});

describe('with the flags shut, as the library ships', () => {

  it('a dry run reads the remote and sends nothing that changes it', FILES, async () => {

    const run = await runInstall({
      file: FILE_700_28,
      commit: false,
    });

    assert.equal(run.result?.outcome, 'dry run');
    assert.deepEqual(changes(run), []);
    assert.equal(run.calls.includes('keepBackup'), false);
    assert.ok(run.lines.some((text) => text.startsWith('dry run:')));

  });

  it('a commit keeps the backup and is then refused by the staging rail, with nothing erased', FILES, async () => {

    const run = await runInstall({ file: FILE_700_28 });

    assert.match(run.outcome, /^rail: writing is disabled/);
    assert.deepEqual(changes(run), []);
    assert.equal(run.stagedThe28, false);

  });

  it('a label off the list opens nothing', FILES, async () => {

    const run = await runInstall({ unit: 'oneprod' });

    assert.match(run.outcome, /^refused: oneprod is not a unit firmware may be installed on/);
    assert.deepEqual(run.calls, []);

  });

  it('a commit that stages and gives no keeper is refused before the remote is opened', FILES, async () => {

    const run = await runInstall({
      file: FILE_700_28,
      noKeeper: true,
    });

    assert.match(run.outcome, /^refused: a commit that stages needs keepBackup/);
    assert.deepEqual(run.calls, []);

  });

  it('the units are the bench\'s Harmony 600, 650, 665 and 700 and the spare Harmony One, and no others', () => {
    assert.deepEqual([...FIRMWARE_INSTALL_UNITS], ['h600', 'h650', 'h665', 'h700', 'one_spare']);
  });

});

describe('a person\'s own remote, through its adoption record', () => {

  it('installs the 2.8 on a person\'s own Harmony 700 on 2.5 as on the bench unit, the region kept first', FILES, () => {

    const run = withFlags({
      file: FILE_700_28,
      adopted: { model: 'Harmony 700', firmware: '2.5' },
    });

    assert.equal(run.outcome, 'done');
    assert.equal(run.result?.outcome, 'installed');
    assert.equal(run.stagedThe28, true);
    assert.ok(run.lines.includes('unit: the remote is the adopted Harmony 700, by its identity block'));
    assert.deepEqual(
      run.calls.filter((call) => call === 'keepBackup' || CHANGES.test(call)),
      ['keepBackup', 'stageFirmware 76672', 'requestFirmwareReinstall'],
    );

  });

  it('brings a person\'s own remote in safe mode back from what it holds staged', FILES, () => {

    const run = withFlags({
      softwareType: 4,
      staged: 'image',
      adopted: { model: 'Harmony 700', firmware: '2.8' },
    });

    assert.equal(run.result?.outcome, 'installed');
    assert.deepEqual(changes(run), ['requestFirmwareReinstall']);

  });

  it('names the builds a bench run passed on, per model', () => {

    const builds = Object.entries(ADOPTED_FIRMWARE_MODELS).map(([model, list]) => `${model} ${list.join(' ')}`);

    assert.deepEqual(builds, [
      'Harmony One 3.4',
      'Harmony 600 0.2',
      'Harmony 650 0.2 0.4',
      'Harmony 665 0.5',
      'Harmony 700 2.5 2.8',
    ]);

  });

  it('refuses before anything is opened a model not named, a build no bench run passed on and an identity of filler', FILES, async () => {

    const model = await runInstall({ file: FILE_700_28, adopted: { model: 'Harmony 885', firmware: '4.4' } });
    // The Harmony 600's 0.3, which no bench unit ran.
    const build = await runInstall({ file: FILE_700_28, adopted: { model: 'Harmony 600', firmware: '0.3' } });
    const filler = await runInstall({ file: FILE_700_28, adopted: { model: 'Harmony 700', firmware: '2.8', unit: 0 } });

    assert.match(model.outcome, /^refused: a Harmony 885 is not a model firmware is put on through its adoption record/);
    assert.match(build.outcome, /^refused: the record says the Harmony 600 runs firmware 0\.3/);
    assert.match(filler.outcome, /^refused: the record's unit identity carries no per unit value/);

    for (const run of [model, build, filler]) assert.deepEqual(run.calls, []);

  });

  it('refuses a remote on the cable that is not the record\'s unit, with nothing sent', FILES, () => {

    const run = withFlags({
      file: FILE_700_28,
      adopted: {
        model: 'Harmony 700',
        firmware: '2.5',
        unit: 2,
      },
    });

    assert.match(run.outcome, /^refused: .*not the unit/);
    assert.deepEqual(changes(run), []);
    assert.equal(run.calls.includes('keepBackup'), false);

  });

});
