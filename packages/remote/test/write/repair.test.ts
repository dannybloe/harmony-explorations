/**
 * **A repair through the adoption record**, `repairRemote`, on the pretend remotes of `reset-run.ts`: the firmware
 * step's pretend Harmony 700 in safe mode with the 2.8 staged, the copy it keeps, and the configuration step's pretend
 * adopted through its record. No remote is opened.
 *
 * **What is claimed**, the rule for a repair:
 *
 * * **Where the copy is the version the record states, the configuration is kept**: the copy put back, nothing
 *   written, nothing kept by the keeper, the saved delays left, and the remote held to its record before and after.
 *   **The control**: the same repair with the record stating 2.5 writes the document, so keeping it is the versions'
 *   doing.
 * * **Where it is another version, the document is written after it**, as a reset with the copy as its firmware: the
 *   record returned stating 2.8, the build the remote now runs, and the delays cleared.
 * * **A remote that differs from its record stops the repair before anything is sent**, where the configuration would
 *   be kept, since nothing then says the copy suits what it holds.
 * * **A repair needs an adoption record, and a remote in safe mode**: a remote running its application has nothing to
 *   repair and is refused by the firmware step before anything is sent; so is a remote in safe mode that keeps no copy,
 *   every byte of its staging region erased, as a Harmony 650 and 665 come.
 * * **A dry run sends nothing** and says which way the repair would go.
 * * **A stop asked before the repair sends nothing**, ending `stopped as asked`, on either way; **the steps a screen is
 *   told** follow the repair, the copy's install among them, and where the document is written they are the reset's.
 * * **A person's own remote is repaired through its adoption record in every step**, the firmware step's door the
 *   record's as the configuration step's is: the configuration kept where the copy is the record's version, and the
 *   document written with the delays cleared where it is another, the saved delays step judged on the copy's build.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { skipUnlessFirmwareFile } from '@freeharmony-sdk/lab';

import { FILE_700_25, FILE_700_28 } from './firmware-install-run.ts';
import { runReset, type ResetRun, type ResetScenario } from './reset-run.ts';
import { FIRMWARE_FLAGS, SETTINGS_FLAGS, standInEnvironment } from './no-hardware.ts';
import type { SavedDelay } from './clear-delays-run.ts';

/** The pretend's staged copy is the lab's Harmony 700 2.8. */
// Its 2.5 is what the pretend remote runs before; both files from
// the folder FIRMWARE_PATH names or the cache `make firmware` fills.
const FILES = skipUnlessFirmwareFile(FILE_700_28, FILE_700_25);

/** The firmware pretend's calls that change it. */
const CHANGES = /^(stageFirmware|requestFirmwareReinstall)/;
const changes = (run: ResetRun): string[] => run.firmwareCalls.filter((call) => CHANGES.test(call));

/** One run in a process of its own with the firmware and settings flags set; every remote is a pretend one. */
function withFlags(scenario: ResetScenario): ResetRun {

  const script = fileURLToPath(new URL('./reset-run.ts', import.meta.url));
  const out = execFileSync(process.execPath, [script], {
    input: JSON.stringify(scenario),
    env: standInEnvironment({ ...FIRMWARE_FLAGS, ...SETTINGS_FLAGS }),
    encoding: 'utf8',
  });

  return JSON.parse(out) as ResetRun;

}

/** One delay the store holds. */
const ONE_DELAY: readonly SavedDelay[] = [
  {
    table: 'power on',
    slot: 0,
    key: 10001,
    value: 60,
  },
];

test('a repair whose copy is the record\'s version puts it back and keeps the configuration, held to its record before and after',
  FILES, () => {

    const run = withFlags({
      repair: true,
      recordFirmware: '2.8',
      delays: ONE_DELAY,
    });

    assert.equal(run.outcome, 'done', run.lines.join('\n'));
    assert.equal(run.repair?.outcome, 'repaired', run.repair?.message);
    assert.equal(run.repair?.copy, '2.8');
    assert.equal(run.repair?.configurationKept, true);
    assert.equal(run.repair?.firmware?.outcome, 'installed');
    assert.equal(run.repair?.reset, undefined);
    assert.deepEqual(changes(run), ['requestFirmwareReinstall']);

    // Nothing written: the keeper kept nothing, and the delays and the store were never opened.
    assert.equal(run.kept, 0);
    assert.deepEqual(run.delaysCalls, []);
    assert.equal(run.left.length, 1);

    // Held to its record twice, once before the copy and once after.
    const held = run.lines.filter((line) => /^configuration: .*holds what its record says/.test(line));
    assert.equal(held.length, 2, run.lines.join('\n'));

    // The control: the record stating 2.5, the copy another version, the document is written.
    const other = withFlags({
      repair: true,
      recordFirmware: '2.5',
    });
    assert.equal(other.repair?.configurationKept, false);
    assert.equal(other.kept, 1);

  });

test('a repair whose copy is another version writes the document after it, the record stating the copy\'s build',
  FILES, () => {

    const run = withFlags({
      repair: true,
      recordFirmware: '2.5',
      delays: ONE_DELAY,
    });

    assert.equal(run.repair?.outcome, 'repaired', run.repair?.message);
    assert.equal(run.repair?.copy, '2.8');
    assert.equal(run.repair?.recordFirmware, '2.5');
    assert.equal(run.repair?.configurationKept, false);
    assert.equal(run.repair?.reset?.outcome, 'reset');
    assert.equal(run.repair?.reset?.configuration?.result, 'written');
    assert.equal(run.repair?.reset?.configuration?.recordFirmware, '2.8');
    assert.equal(run.repair?.reset?.savedDelays?.outcome, 'cleared');
    assert.deepEqual(changes(run), ['requestFirmwareReinstall']);
    assert.equal(run.holds, 'Harmony 700');
    assert.ok(run.lines.includes('repair: the copy the remote keeps is 2.8 and its record says it ran 2.5, so the document '
      + 'is written after the copy is put back'));

  });

test('a remote that differs from its record stops a repair that would keep its configuration, with nothing sent', FILES, () => {

  const run = withFlags({
    repair: true,
    recordFirmware: '2.8',
    differs: true,
  });

  assert.equal(run.repair?.outcome, 'stopped');
  assert.match(run.repair?.message ?? '', /^the remote does not hold what its record says, .*, so nothing was sent$/);
  assert.deepEqual(changes(run), []);
  assert.equal(run.kept, 0);

});

test('a repair of a remote running its application is refused by the firmware step before anything is sent', FILES, () => {

  const run = withFlags({
    repair: true,
    recordFirmware: '2.8',
    running: true,
  });

  assert.match(run.outcome, /^refused: the remote runs its application, so there is nothing to bring back/);
  assert.equal(run.repair, undefined);
  assert.deepEqual(changes(run), []);
  assert.equal(run.kept, 0);

});

// A Harmony 650 and 665 come with no copy staged, so a repair has nothing to put back until an install has staged one.
test('a repair of a remote in safe mode that keeps no copy is refused by the firmware step before anything is sent', FILES, () => {

  const run = withFlags({
    repair: true,
    recordFirmware: '2.8',
    nothingStaged: true,
  });

  assert.match(run.outcome, /^refused: the image staged on the remote cannot be installed as it stands/);
  assert.equal(run.repair, undefined);
  assert.deepEqual(changes(run), []);
  assert.equal(run.kept, 0);

});

test('a dry run of a repair sends nothing and says which way it would go', FILES, async () => {

  const keep = await runReset({
    repair: true,
    recordFirmware: '2.8',
    commit: false,
  });

  assert.equal(keep.repair?.outcome, 'dry run');
  assert.equal(keep.repair?.configurationKept, true);
  assert.deepEqual(changes(keep), []);
  assert.equal(keep.kept, 0);

  const write = await runReset({
    repair: true,
    recordFirmware: '2.5',
    commit: false,
  });

  assert.equal(write.repair?.outcome, 'dry run');
  assert.equal(write.repair?.configurationKept, false);
  assert.equal(write.repair?.reset?.configuration?.result, 'dry-run');
  assert.deepEqual(changes(write), []);
  assert.equal(write.kept, 0);

});

test('a stop asked before a repair sends nothing, where the configuration is kept and where the document is written',
  FILES, () => {

    const keep = withFlags({
      repair: true,
      recordFirmware: '2.8',
      stop: 'before',
    });

    assert.equal(keep.outcome, 'done', keep.lines.join('\n'));
    assert.equal(keep.repair?.outcome, 'stopped as asked');
    assert.equal(keep.repair?.configurationKept, true);
    assert.equal(keep.repair?.message, 'before anything was sent, so the remote is as it was');
    assert.deepEqual(changes(keep), []);
    assert.equal(keep.kept, 0);

    const write = withFlags({
      repair: true,
      recordFirmware: '2.5',
      delays: ONE_DELAY,
      stop: 'before',
    });

    assert.equal(write.repair?.outcome, 'stopped as asked');
    assert.equal(write.repair?.configurationKept, false);
    assert.equal(write.repair?.reset?.outcome, 'stopped as asked');
    assert.deepEqual(write.repair?.reset?.taken, []);
    assert.deepEqual(changes(write), []);
    assert.equal(write.kept, 0);
    assert.equal(write.left.length, 1);

  });

test('the steps of a repair that keeps the configuration follow it: checked, the copy put back, found again and held to its record',
  FILES, () => {

    const run = withFlags({
      repair: true,
      recordFirmware: '2.8',
    });

    assert.equal(run.repair?.outcome, 'repaired', run.repair?.message);
    assert.deepEqual(run.steps.filter((name, i, all) => name !== all[i - 1]), [
      'checking',
      'firmware reading',
      'firmware restarting',
      'firmware waiting',
      'firmware reading-result',
      'finding-again',
      'checking-record',
    ]);

    // Where the document is written, the steps are the reset's, the copy's install among them.
    const other = withFlags({
      repair: true,
      recordFirmware: '2.5',
    });

    assert.equal(other.repair?.outcome, 'repaired', other.repair?.message);
    assert.equal(other.steps[0], 'checking');
    assert.ok(other.steps.includes('firmware restarting'));
    assert.equal(other.steps.at(-1), 'configuration outcome written');

  });

test('a person\'s own remote is repaired through its adoption record in every step, either way the copy goes',
  FILES, () => {

    const kept = withFlags({
      repair: true,
      recordFirmware: '2.8',
      byRecord: true,
    });

    assert.equal(kept.repair?.outcome, 'repaired', kept.repair?.message);
    assert.equal(kept.repair?.configurationKept, true);
    assert.deepEqual(changes(kept), ['requestFirmwareReinstall']);
    assert.equal(kept.kept, 0);
    assert.ok(kept.lines.includes('firmware: unit: the remote is the adopted Harmony 700, by its identity block'));

    // The record states 2.5, so the document is written after the copy, and the delays cleared on the copy's 2.8.
    const written = withFlags({
      repair: true,
      recordFirmware: '2.5',
      delays: ONE_DELAY,
      byRecord: true,
    });

    assert.equal(written.repair?.outcome, 'repaired', written.repair?.message);
    assert.equal(written.repair?.configurationKept, false);
    assert.equal(written.kept, 1);
    assert.deepEqual(written.left, []);

  });
