/**
 * **What the Harmony 600, 650, 665 and 700 reported of their firmware during the install, repair and reset runs, put
 * through `firmwareState`**, R69 on each.
 *
 * **What was run.** Each unit's firmware runs, `installFirmware`, `repairRemote` and `resetRemote` from
 * `install-firmware.ts` and `reset-remote.ts`, read the remote's version block before anything else and printed it in
 * their journal, `remote: firmware 0.2, safe mode, architecture 14, skin 71`, from `readVersion` of the remote's own
 * bytes. Every unit was read in safe mode, entered with Play held while the batteries went in, and the 665 and the 700
 * in their application as well. The journals are the lab's, the same ones `install-600-665-runs.test.ts`,
 * `install-650-runs.test.ts` and `install-700-runs.test.ts` read for the runs themselves.
 *
 * **What it measured.** The block each journal recorded, rebuilt by `versionOfJournalLine`, gives through
 * `firmwareState`:
 *
 * 1. **In safe mode**, on all four: the mode `safe mode`, not running, and no comparison with the newest, since a remote
 *    in safe mode reports the version of whatever answers. The 700's safe mode reported 2.3 while its application was
 *    2.8, which is why.
 * 2. **In the application**: the 665's 0.5, the newest Logitech names for skin 75; the 700's 2.5, older than the 2.8
 *    named for skin 66, and its 2.8 after the install, the newest.
 *
 * **What would have falsified it**: a safe mode reading answered as running, or compared with the newest; an
 * application reading answered other than the list says for its skin; or a journal line that does not rebuild into the
 * block it was printed from.
 *
 * **What this does not show**: a reading taken by this test off a remote; the journal is the record of the one each
 * run took. The 600's and the 650's application readings are not among these journals' version lines, and are what
 * `firmwareAgainstNewest`'s own tests cover against the list. **Which architectures**: 14, the four bench units.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import * as lab from '@freeharmony-sdk/lab';
import { firmwareState } from '@freeharmony-sdk/usb';
import { proves } from '@freeharmony-sdk/testkit/proof';

import { versionOfJournalLine } from './firmwarejournal.ts';
import { text } from './runs650.ts';

/** The version lines a journal of the lab's recorded, the time before each taken off. */
function versionLines(name: string): string[] {

  return text(name)
    .split('\n')
    .map((line) => line.replace(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z /, ''))
    .filter((line) => /^(?:firmware: )?remote: firmware /.test(line));

}

/**
 * The firmware state of a journal's version line. A repair or a reset reads the block once for itself and once more as
 * it starts the install, so a journal may record it twice; both are held to be the same reading.
 */
function stateOf(name: string) {

  const lines = versionLines(name);
  assert.ok(lines.length > 0, `${name} records a version line`);
  assert.ok(lines.every((line) => line === lines[0]), `${name} records one reading`);

  return firmwareState(versionOfJournalLine(lines[0]!));

}

/** What a safe mode reading must answer: safe mode, not running, no comparison. */
function assertSafeMode(name: string, version: string): void {

  const state = stateOf(name);

  assert.equal(state.mode, 'safe mode');
  assert.equal(state.running, false);
  assert.equal(state.againstNewest.kind, 'unknown');
  assert.equal(state.againstNewest.running, version);

}

test('the control: a journal line rebuilds into the block it was printed from, and another shape is refused', () => {

  const reading = versionOfJournalLine('firmware: remote: firmware 2.3, safe mode, architecture 14, skin 66');

  assert.equal(reading.firmware, '2.3');
  assert.equal(reading.softwareType, 4);
  assert.equal(reading.architecture, 14);
  assert.equal(reading.skin, 66);
  assert.throws(() => versionOfJournalLine('after: firmware 2.8, software type 0, skin 66'));
  assert.throws(() => versionOfJournalLine('remote: firmware 2.8, software type 9, architecture 14, skin 66'));

});

test('the Harmony 600 read in safe mode on its 0.2 answers safe mode, not running, with no comparison',
  lab.skipUnless('h600_install_journal', 'h600_repair_journal', 'h600_reset_journal'), () => {

    proves(69, ['harmony-600'], ['docs/test-notes/harmony-600.md#firmware-installed-repaired-and-reset-from-safe-mode-8-december-2026']);

    for (const name of ['h600_install_journal', 'h600_repair_journal', 'h600_reset_journal']) assertSafeMode(name, '0.2');

  });

test('the Harmony 650 read in safe mode on its 0.2 answers safe mode, not running, with no comparison',
  lab.skipUnless('h650_install_04_journal', 'h650_repair_journal', 'h650_reset_journal'), () => {

    proves(69, ['harmony-650'], ['docs/test-notes/harmony-650.md#firmware-04-installed-8-december-2026']);

    for (const name of ['h650_install_04_journal', 'h650_repair_journal', 'h650_reset_journal']) assertSafeMode(name, '0.2');

  });

test('the Harmony 665 answers safe mode on its safe mode reading and the newest on its application 0.5',
  lab.skipUnless('h665_install_journal', 'h665_repair_journal', 'h665_reset_journal'), () => {

    proves(69, ['harmony-665'], ['docs/test-notes/harmony-665.md#firmware-dumped-installed-repaired-and-reset-8-december-2026']);

    // The same version from both, told apart by the software type alone.
    assertSafeMode('h665_repair_journal', '0.5');

    for (const name of ['h665_install_journal', 'h665_reset_journal']) {

      const state = stateOf(name);
      assert.equal(state.mode, 'application');
      assert.equal(state.running, true);
      assert.deepEqual(state.againstNewest, { kind: 'newest', running: '0.5', newest: '0.5' });

    }

  });

test('the Harmony 700 answers safe mode on its 2.3 safe mode reading, a newer one on its 2.5 and the newest on its 2.8',
  lab.skipUnless('h700_repair_journal', 'h700_install_to_28_journal', 'h700_reset_journal'), () => {

    proves(69, ['harmony-700'], ['docs/test-notes/harmony-700.md#the-firmware-dumped-and-a-repair-from-safe-mode-8-december-2026']);

    assertSafeMode('h700_repair_journal', '2.3');

    const before = stateOf('h700_install_to_28_journal');
    assert.equal(before.running, true);
    assert.deepEqual(before.againstNewest, { kind: 'newer exists', running: '2.5', newest: '2.8' });

    const after = stateOf('h700_reset_journal');
    assert.equal(after.running, true);
    assert.deepEqual(after.againstNewest, { kind: 'newest', running: '2.8', newest: '2.8' });

  });
