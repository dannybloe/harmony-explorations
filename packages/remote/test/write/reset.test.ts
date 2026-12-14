/**
 * **A reset**, `resetRemote`: the configuration checked first, then the firmware, the saved delays cleared and the
 * configuration written, on the pretend remotes of `reset-run.ts`. No remote is opened.
 *
 * **What is claimed.**
 *
 * * **A dry run runs every step as its own dry run** and sends nothing that changes a remote: no stage, no restart,
 *   no settings write, nothing kept; and every line carries its step's name.
 * * **A reset with every step**: the 2.8 file staged and installed, the store's two delays cleared, and the empty
 *   document written through the record, the record returned stating 2.8, the build the remote now runs, in that
 *   order. **The control**: a reset with no firmware step leaves the record stating 2.5, so the 2.8 is the install's
 *   doing.
 * * **The clear is sent before the configuration's first write**, with a firmware before them or without, so the
 *   write's own restart starts the remote on an empty store.
 * * **A configuration the remote already holds is not written**, so nothing restarts the remote after the clear, and
 *   the outcome says so and asks for the batteries; with nothing cleared it says nothing.
 * * **A clear that does not finish**: with no firmware before it the configuration is not written; after a firmware
 *   it is written all the same, and the reset ends `stopped` saying the delays are left.
 * * **A document the sync refuses stops the reset before anything is sent**: no firmware opened, no settings opened,
 *   nothing kept. So firmware never goes on that no configuration can follow.
 * * **A remote that does not come back from its install stops the reset** with no configuration written and the
 *   saved delays left, the message saying the remote needs a configuration before it is used.
 * * **A stop is honoured only where nothing has changed the remote, or between the saved delays and the
 *   configuration with no firmware before them**, and ends `stopped as asked` with the steps taken: asked before the
 *   reset, nothing is sent; asked during the firmware's stage, every step after it runs; with no firmware, asked as the
 *   saved delays step begins or as the configuration step begins, the delays are cleared and the configuration is not
 *   written. **The control**: the same stops with the firmware before them are not honoured.
 * * **The steps a screen is told arrive in the reset's order**, the configuration step's being the events its own
 *   `onEvent` is called with, the same ones and not a second account; and an `onStep` that throws changes nothing sent.
 * * **A person's own remote is reset through its adoption record in every step**: the firmware and saved delays steps
 *   take the record's door, the saved delays step judged on the build the install moved the record to, and two steps
 *   through different doors are refused before anything is opened.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { skipUnlessFirmwareFile } from '@freeharmony-sdk/lab';

import { foundAgain } from '../../src/reset.ts';
import { FILE_700_25, FILE_700_28 } from './firmware-install-run.ts';
import { runReset, type ResetRun, type ResetScenario } from './reset-run.ts';
import { FIRMWARE_FLAGS, SETTINGS_FLAGS, standInEnvironment } from './no-hardware.ts';
import type { SavedDelay } from './clear-delays-run.ts';

/** The firmware step installs the lab's firmware file of the Harmony 700's 2.8. */
// Its 2.5 is what the pretend remote runs before; both files from
// the folder FIRMWARE_PATH names or the cache `make firmware` fills.
const FILES = skipUnlessFirmwareFile(FILE_700_28, FILE_700_25);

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

/** Two delays the store holds, one of each table. */
const TWO: readonly SavedDelay[] = [
  {
    table: 'power on',
    slot: 0,
    key: 10001,
    value: 60,
  },
  {
    table: 'inter device',
    slot: 1,
    key: 10002,
    value: 15,
  },
];

/** The calls that change a remote, of either pretend. */
const changes = (run: ResetRun): string[] => [
  ...run.firmwareCalls.filter((call) => /^(stageFirmware|requestFirmwareReinstall)/.test(call)),
  ...run.delaysCalls.filter((call) => call.startsWith('writeSettings')),
];

test('a dry run runs every step as its own dry run, sends nothing and keeps nothing, each line named by its step',
  FILES, async () => {

    const run = await runReset({ firmware: true, delays: TWO, commit: false });

    assert.equal(run.outcome, 'done');
    assert.equal(run.result?.outcome, 'dry run');
    assert.equal(run.result?.configuration?.result, 'dry-run');
    assert.equal(run.result?.firmware?.outcome, 'dry run');
    assert.equal(run.result?.savedDelays?.outcome, 'dry run');
    assert.deepEqual(changes(run), []);
    assert.equal(run.kept, 0);
    assert.equal(run.left.length, 2);
    assert.ok(run.lines.length > 0);
    assert.ok(run.lines.every((line) => /^(configuration|firmware|saved delays): /.test(line)), run.lines.join('\n'));

  });

test('a reset with every step installs the firmware, clears the delays, and writes the configuration with the record on the new build, in that order',
  FILES, () => {

    const run = withFlags({ firmware: true, delays: TWO });

    assert.equal(run.outcome, 'done', run.lines.join('\n'));
    assert.equal(run.result?.outcome, 'reset', run.result?.message);
    assert.equal(run.result?.firmware?.after?.firmware, '2.8');
    assert.equal(run.result?.configuration?.result, 'written');
    assert.equal(run.result?.configuration?.recordFirmware, '2.8');
    assert.equal(run.holds, 'Harmony 700');
    assert.equal(run.result?.savedDelays?.outcome, 'cleared');
    assert.deepEqual(run.left, []);

    // The order: every firmware line before the first saved delays line, and every saved delays line before the first
    // configuration line of the commit, which comes after the firmware's; the configuration's dry run came before both.
    const lastFirmware = run.lines.findLastIndex((line) => line.startsWith('firmware: '));
    const firstDelays = run.lines.findIndex((line) => line.startsWith('saved delays: '));
    const lastDelays = run.lines.findLastIndex((line) => line.startsWith('saved delays: '));
    const firstCommitted = run.lines.findIndex((line, i) => i > lastFirmware && line.startsWith('configuration: '));
    assert.ok(lastFirmware < firstDelays && lastDelays < firstCommitted, run.lines.join('\n'));

    // The control: with no firmware step the record keeps the build it stated.
    const plain = withFlags({});
    assert.equal(plain.result?.outcome, 'reset', plain.result?.message);
    assert.equal(plain.result?.configuration?.recordFirmware, '2.5');
    assert.deepEqual(changes(plain), []);

  });

test('a Harmony One resets with the configuration step alone, its empty document written through its record and nothing else opened',
  FILES, () => {

    const run = withFlags({ one: true });

    assert.equal(run.result?.outcome, 'reset', run.result?.message);
    assert.equal(run.result?.configuration?.result, 'written');
    assert.equal(run.result?.configuration?.recordFirmware, '3.4');
    assert.equal(run.result?.firmware, undefined);
    assert.equal(run.result?.savedDelays, undefined);
    assert.equal(run.holds, 'Harmony One');
    assert.equal(run.kept, 1);
    assert.deepEqual(run.firmwareCalls, []);
    assert.deepEqual(run.delaysCalls, []);
    assert.ok(run.lines.every((line) => line.startsWith('configuration: ')), run.lines.join('\n'));

  });

test('the clear is sent before the configuration\'s first write, with a firmware before them and without',
  FILES, () => {

    for (const firmware of [true, false]) {

      const run = withFlags({ firmware, delays: TWO });

      assert.equal(run.result?.outcome, 'reset', run.result?.message);

      const lastClear = run.sent.findLastIndex((sent) => sent.startsWith('writeSettings'));
      const firstWrite = run.sent.indexOf('configuration phase write');

      assert.ok(lastClear !== -1 && firstWrite !== -1, run.sent.join('\n'));
      assert.ok(lastClear < firstWrite, run.sent.join('\n'));
      assert.ok(run.sent.slice(firstWrite).every((sent) => !sent.startsWith('writeSettings')));

    }

  });

test('a configuration the remote already holds is not written, and the outcome asks for the restart the clear needs',
  FILES, () => {

    const run = withFlags({ delays: TWO, alreadyHeld: true });

    assert.equal(run.result?.outcome, 'reset', run.result?.message);
    assert.equal(run.result?.configuration?.result, 'nothing-to-write');
    assert.equal(run.result?.savedDelays?.outcome, 'cleared');
    assert.deepEqual(run.left, []);
    assert.ok(!run.sent.includes('configuration phase write'), run.sent.join('\n'));
    assert.match(run.result?.message ?? '', /^the remote already held this configuration, so it was not restarted/);
    assert.match(run.result?.message ?? '', /take its batteries out and put them back/);

    // The control: with nothing saved there is nothing the remote still uses, and nothing to say.
    const empty = withFlags({ delays: [], alreadyHeld: true });

    assert.equal(empty.result?.outcome, 'reset', empty.result?.message);
    assert.equal(empty.result?.configuration?.result, 'nothing-to-write');
    assert.equal(empty.result?.savedDelays?.outcome, 'nothing saved');
    assert.equal(empty.result?.message, undefined);

  });

test('a document the sync refuses stops the reset before anything changes the remote: the firmware step only read, the store not opened, nothing kept',
  FILES, () => {

    const run = withFlags({ firmware: true, delays: TWO, otherModel: true });

    assert.equal(run.result?.outcome, 'stopped');
    assert.equal(run.result?.configuration?.result, 'refused');
    assert.match(run.result?.message ?? '', /^the configuration would not be written, .*, so nothing was sent$/);
    assert.equal(run.result?.firmware?.outcome, 'dry run');
    assert.ok(run.firmwareCalls.length > 0);
    assert.deepEqual(changes(run), []);
    assert.deepEqual(run.delaysCalls, []);
    assert.equal(run.kept, 0);

  });

test('a remote in safe mode is reset: held to its record and the document built before the install, then written on the new build and its delays cleared',
  FILES, () => {

    const run = withFlags({ firmware: true, delays: TWO, safeMode: true });

    assert.equal(run.outcome, 'done', run.lines.join('\n'));
    assert.equal(run.result?.outcome, 'reset', run.result?.message);
    assert.equal(run.result?.firmware?.before.softwareType, 4);
    assert.equal(run.result?.firmware?.after?.firmware, '2.8');
    assert.equal(run.result?.configuration?.result, 'written');
    assert.equal(run.result?.configuration?.recordFirmware, '2.8');
    assert.equal(run.holds, 'Harmony 700');
    assert.equal(run.kept, 1);
    assert.equal(run.result?.savedDelays?.outcome, 'cleared');
    assert.deepEqual(run.left, []);
    assert.ok(run.lines.some((line) => /^configuration: the remote is in safe mode, so the write is not asked/.test(line)));

    // The control: out of safe mode that line is never said, since the write is asked.
    const plain = withFlags({ firmware: true, delays: TWO });
    assert.ok(!plain.lines.some((line) => /safe mode/.test(line)), plain.lines.join('\n'));

  });

test('a dry run of a remote in safe mode leaves its saved delays unread, saying they are read once it runs the application',
  FILES, async () => {

    const run = await runReset({ firmware: true, delays: TWO, safeMode: true, commit: false });

    assert.equal(run.result?.outcome, 'dry run', run.result?.message);
    assert.equal(run.result?.configuration?.result, 'dry-run');
    assert.equal(run.result?.savedDelays, undefined);
    assert.deepEqual(run.delaysCalls, []);
    assert.deepEqual(changes(run), []);
    assert.ok(run.lines.includes('saved delays: the remote is in safe mode; the store is read once it runs the application again'));

  });

test('a remote in safe mode that does not hold what its record says stops the reset before anything changes it',
  FILES, () => {

    const run = withFlags({ firmware: true, delays: TWO, safeMode: true, differs: true });

    assert.equal(run.result?.outcome, 'stopped');
    assert.match(run.result?.message ?? '', /^the configuration would not be written, .*, so nothing was sent$/);
    assert.deepEqual(changes(run), []);
    assert.deepEqual(run.delaysCalls, []);
    assert.equal(run.kept, 0);

    // The control: the same remote out of safe mode is stopped by the write's own dry run, as before.
    const plain = withFlags({ firmware: true, delays: TWO, differs: true });
    assert.equal(plain.result?.outcome, 'stopped');
    assert.deepEqual(changes(plain), []);

  });

test('a remote that does not come back from its install stops the reset with no configuration written and the delays left',
  FILES, () => {

    const run = withFlags({ firmware: true, delays: TWO, notBack: true });

    assert.equal(run.result?.outcome, 'stopped');
    assert.equal(run.result?.firmware?.outcome, 'not back');
    assert.match(run.result?.message ?? '', /did not come back, so no configuration was written after it; the remote needs one before it is used/);
    assert.equal(run.kept, 0);
    assert.deepEqual(run.delaysCalls, []);
    assert.equal(run.left.length, 2);

  });

test('the delays are cleared once the remote answers again after the install\'s restart',
  FILES, () => {

    // The bench Harmony 700's store was opened while it left the bus and its first read timed out.
    const run = withFlags({ firmware: true, delays: TWO, delaysAway: 3 });

    assert.equal(run.result?.outcome, 'reset', run.result?.message);
    assert.equal(run.result?.savedDelays?.outcome, 'cleared');
    assert.equal(run.delaysCalls.filter((call) => call === 'getVersion unanswered').length, 3);
    assert.deepEqual(run.left, []);

  });

test('a store that never answers after the install stops the reset with the configuration written after the firmware all the same',
  FILES, () => {

    const run = withFlags({ firmware: true, delays: TWO, delaysAway: 1000 });

    assert.equal(run.outcome, 'done');
    assert.equal(run.result?.outcome, 'stopped');
    assert.equal(run.result?.configuration?.result, 'written');
    assert.equal(run.result?.configuration?.recordFirmware, '2.8');
    assert.equal(run.kept, 1);
    assert.match(
      run.result?.message ?? '',
      /^the firmware was installed and the configuration written; the saved delays were not cleared, .*, and running the reset again clears them$/,
    );
    assert.equal(run.left.length, 2);

  });

test('with no firmware, a store that does not answer stops the reset before the configuration is written',
  FILES, () => {

    // Nothing restarted the remote, so the store is opened as given and not waited for.
    const run = withFlags({ delays: TWO, delaysAway: 1 });

    assert.equal(run.outcome, 'done');
    assert.equal(run.result?.outcome, 'stopped');
    assert.equal(run.result?.configuration?.result, 'dry-run');
    assert.match(
      run.result?.message ?? '',
      /^the saved delays were not cleared, .*, so the configuration was not written and the remote keeps the one it had$/,
    );
    assert.equal(run.kept, 0);
    assert.equal(run.left.length, 2);
    assert.ok(!run.sent.includes('configuration phase write'));

  });

test('a stop asked before the reset sends nothing: no firmware staged, no configuration written, no store opened',
  FILES, () => {

    const run = withFlags({ firmware: true, delays: TWO, stop: 'before' });

    assert.equal(run.outcome, 'done', run.lines.join('\n'));
    assert.equal(run.result?.outcome, 'stopped as asked');
    assert.deepEqual(run.result?.taken, []);
    assert.equal(run.result?.message, 'before anything was sent, so the remote is as it was');
    assert.deepEqual(changes(run), []);
    assert.deepEqual(run.delaysCalls, []);
    assert.equal(run.kept, 0);
    assert.equal(run.left.length, 2);

  });

test('a stop asked during the firmware\'s stage is not honoured: every step after the firmware runs',
  FILES, () => {

    for (const delays of [undefined, TWO]) {

      const run = withFlags({
        firmware: true,
        ...(delays === undefined ? {} : { delays }),
        stop: 'after-erase',
      });

      assert.equal(run.result?.outcome, 'reset', run.result?.message);
      assert.equal(run.result?.firmware?.outcome, 'installed');
      assert.equal(run.result?.configuration?.result, 'written');
      assert.equal(run.result?.configuration?.recordFirmware, '2.8');
      assert.equal(run.kept, 1);
      assert.deepEqual(run.left, []);

    }

  });

test('with no firmware, a stop asked as the configuration step begins is honoured before it writes; after a firmware it is not',
  FILES, () => {

    // With no saved delays step nothing was sent before it.
    const plain = withFlags({ stop: 'in-configuration' });

    assert.equal(plain.result?.outcome, 'stopped as asked', plain.result?.message);
    assert.deepEqual(plain.result?.taken, []);
    assert.equal(plain.result?.configuration?.result, 'stopped');
    assert.equal(plain.result?.message, 'before the configuration was written, so the remote is as it was');
    assert.deepEqual(changes(plain), []);
    assert.equal(plain.kept, 0);

    // With one, the delays were cleared before it, and the remote keeps its configuration with an empty store.
    const run = withFlags({ delays: TWO, stop: 'in-configuration' });

    assert.equal(run.result?.outcome, 'stopped as asked', run.result?.message);
    assert.deepEqual(run.result?.taken, ['saved delays']);
    assert.equal(run.result?.configuration?.result, 'stopped');
    assert.equal(run.result?.savedDelays?.outcome, 'cleared');
    assert.match(run.result?.message ?? '', /^after the saved delays were cleared and before the configuration was written/);
    assert.deepEqual(run.left, []);
    assert.equal(run.kept, 0);

    // The control: the same stop with the firmware before it, and every step runs.
    const after = withFlags({ firmware: true, delays: TWO, stop: 'in-configuration' });

    assert.equal(after.result?.outcome, 'reset', after.result?.message);
    assert.equal(after.result?.configuration?.result, 'written');
    assert.deepEqual(after.left, []);

  });

test('with no firmware, a stop asked as the saved delays step begins is honoured once they are cleared, before the configuration',
  FILES, () => {

    const run = withFlags({ delays: TWO, stop: 'in-delays' });

    assert.equal(run.result?.outcome, 'stopped as asked', run.result?.message);
    assert.deepEqual(run.result?.taken, ['saved delays']);
    assert.equal(run.result?.configuration?.result, 'dry-run');
    assert.equal(run.result?.savedDelays?.outcome, 'cleared');
    assert.equal(
      run.result?.message,
      'after the saved delays were cleared and before the configuration was written, so the remote keeps the '
        + 'configuration it had, its saved delays cleared; running the reset again writes the new one',
    );
    assert.deepEqual(run.left, []);
    assert.equal(run.kept, 0);
    assert.ok(!run.sent.includes('configuration phase write'));

    // The control: after a firmware the same stop is not honoured, and the configuration is written.
    const after = withFlags({ firmware: true, delays: TWO, stop: 'in-delays' });

    assert.equal(after.result?.outcome, 'reset', after.result?.message);
    assert.equal(after.result?.configuration?.result, 'written');
    assert.equal(after.kept, 1);

  });

test('the steps arrive in the reset\'s order, the configuration\'s being the events its own onEvent is called with',
  FILES, () => {

    const run = withFlags({ firmware: true, delays: TWO });

    assert.equal(run.result?.outcome, 'reset', run.result?.message);

    const headlines = run.steps.filter((name, i, all) => name !== all[i - 1]);
    const configuration = run.steps.filter((name) => name.startsWith('configuration '));

    assert.deepEqual(headlines.slice(0, 11), [
      'checking',
      'firmware reading',
      'firmware reading-backup',
      'firmware keeping-backup',
      'firmware erasing',
      'firmware writing',
      'firmware reading-back',
      'firmware restarting',
      'firmware waiting',
      'firmware reading-result',
      'finding-again',
    ]);
    assert.equal(headlines[11], 'saved-delays');
    assert.equal(run.steps.at(-1), 'configuration outcome written');
    assert.ok(run.steps.indexOf(configuration[0]!) > run.steps.indexOf('saved-delays'));

    // The commit's events are the last ones the step's own onEvent heard, the same events in the same order: the
    // dry run's came before them, and nothing was told twice.
    assert.deepEqual(
      configuration.map((name) => name.slice('configuration '.length)),
      run.events.slice(-configuration.length),
    );
    assert.ok(run.events.length > configuration.length, 'the dry run\'s events reached onEvent and not onStep');

  });

test('an onStep that throws on every step stops nothing: the same calls go out and the reset completes',
  FILES, () => {

    const run = withFlags({ firmware: true, delays: TWO, stepThrows: true });
    const plain = withFlags({ firmware: true, delays: TWO });

    assert.equal(run.result?.outcome, 'reset', run.result?.message);
    assert.deepEqual(run.firmwareCalls, plain.firmwareCalls);
    assert.deepEqual(run.delaysCalls, plain.delaysCalls);
    assert.deepEqual(run.steps, plain.steps);
    assert.deepEqual(run.left, []);

  });

test('after the install\'s restart the remote is found again by its product id, at the path it has now', () => {

  const at = (path: string, productId = 0xc122) => ({
    vendorId: 0x046d,
    productId,
    path,
    product: 'Harmony Remote 0-2.8.0',
    manufacturer: 'Logitech',
    release: undefined,
  });

  // The bench Harmony 700 came back from its install at another path; the path it had before is gone.
  assert.equal((foundAgain(at('before'), [at('after')]) as { path: string }).path, 'after');
  assert.match(foundAgain(at('before'), []) as string, /^no remote with product id 0xc122 is on the cable/);
  assert.match(foundAgain(at('before'), [at('a'), at('b')]) as string, /^2 remotes with product id 0xc122 are/);
  assert.match(foundAgain(at('before'), [at('a', 0xc11f)]) as string, /^no remote/);

});

test('a person\'s own remote is reset through its adoption record in every step, the saved delays on the new build',
  FILES, () => {

    // The record states 2.5, on which the settings write is not read; the install moves it to 2.8 before the clear.
    const run = withFlags({
      firmware: true,
      delays: TWO,
      byRecord: true,
    });

    assert.equal(run.result?.outcome, 'reset', run.result?.message);
    assert.equal(run.result?.firmware?.after?.firmware, '2.8');
    assert.equal(run.result?.configuration?.recordFirmware, '2.8');
    assert.equal(run.result?.savedDelays?.outcome, 'cleared');
    assert.deepEqual(run.left, []);
    assert.ok(run.lines.includes('firmware: unit: the remote is the adopted Harmony 700, by its identity block'));
    assert.ok(run.lines.includes('saved delays: unit: the remote is the adopted Harmony 700, by its identity block'));

  });

test('a reset whose firmware step goes through the record and whose saved delays step names a label is refused before anything opens',
  FILES, async () => {

    const run = await runReset({
      firmware: true,
      delays: TWO,
      byRecord: 'mixed',
    });

    assert.match(run.outcome, /^range: the firmware step names the adopted Harmony 700 and the saved delays step h700/);
    assert.deepEqual(run.firmwareCalls, []);
    assert.deepEqual(run.delaysCalls, []);

  });
