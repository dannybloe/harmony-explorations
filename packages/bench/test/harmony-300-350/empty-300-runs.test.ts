/**
 * **The bench Harmony 300 cleared to the model's empty configuration through its adoption record**, R61, and **a dry
 * run of the same sync with the unit in safe mode**, refused by the unit check because safe mode states the base skin.
 *
 * **What was run.** The model's empty document, `recipe.create` for the Harmony 300 at the skin its record states, kept
 * as the lab's `h300_empty_document`, synced with `file-family-sync.ts --adopted h300 --document ... --commit` after
 * its dry run. Then the unit was put in safe mode by hand, Play held while the batteries went in, its product string
 * on the cable `4-1.2.0`, and the same sync's dry run was run against it.
 *
 * **What it measured, each against something independent of the line that states it.**
 *
 * 1. **The document is the model's empty one**: read here, no device and no activity, the Harmony 300 at skin 79.
 * 2. **The write went through the record and read back identical**: the remote held what its record says before the
 *    open erased anything, one write command of the build's length, the read back that length less the four byte end
 *    marker the remote does not serve, and the outcome written.
 * 3. **In safe mode the configuration is served and the unit check refuses**: the remote stated firmware 1.2.0, its
 *    safe mode image's version, and served `/cfg/usercfg` at the length the write before had read back, so the
 *    configuration is readable in safe mode; and it stated skin `0x4E`, the family's base skin, where the record and
 *    the application state `0x4F`, and the sync refused before anything was sent that changes the remote.
 *
 * **What would have falsified it**: a document with a device or an activity, a read back of another length, a written
 * outcome without the record's check before it, or a safe mode run that wrote or was not refused.
 *
 * **What this does not show**: why safe mode states the base skin, an open question in the reference and a todo item;
 * the 350 in safe mode, not tried. **Which architectures**: 16, the Harmony 300 alone, one unit.
 *
 * **Sources checked first**: the unit's test notes, `reference/remotes/harmony-300/firmware.md` "Safe mode and
 * recovery", and the header of `packages/remote/bin/file-family-sync.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import * as lab from '@freeharmony-sdk/lab';
import { recipe } from '@freeharmony-sdk/config/node';
import { proves } from '@freeharmony-sdk/testkit/proof';

/** A lab text file as lines. */
function linesOf(name: string): string[] {
  return new TextDecoder().decode(lab.require_(name)).split('\n');
}

test('the Harmony 300 was written the model\'s empty configuration through its record, read back identical',
  lab.skipUnless('h300_empty_document', 'h300_empty_journal'), () => {

    proves(61, ['harmony-300'], ['docs/test-notes/harmony-300.md#the-empty-configuration-through-the-record-and-safe-mode-tried-8-december-2026']);

    const document = recipe.open(JSON.parse(new TextDecoder().decode(lab.require_('h300_empty_document'))));
    assert.equal(document.model.name, 'Harmony 300');
    assert.equal(document.model.skin, 79);
    assert.equal(document.devices.length, 0);
    assert.equal(document.activities.length, 0);

    const lines = linesOf('h300_empty_journal');
    const built = lines.map((line) => / built a configuration of (\d+) bytes for skin 79/.exec(line)).find(Boolean);
    assert.ok(built, 'the build line');
    const length = Number(built[1]);
    const held = lines.findIndex((line) => line.endsWith('the remote holds what its record says'));
    const opened = lines.findIndex((line) => line.includes('/cfg/usercfg for writing'));

    assert.match(lines[0]!, /--adopted h300 --document .*h300-empty\.json --commit$/);
    assert.ok(held >= 0 && held < opened, 'held to its record before the open erased anything');
    assert.ok(lines.some((line) => line.endsWith(`1 of 1: 21 packets, ${length} of ${length} bytes, answered 0xfe`)));
    assert.ok(lines.some((line) => line.endsWith(`read back ${length - 4} bytes: identical to what was sent, less the end marker the remote does not serve`)));
    assert.ok(lines.some((line) => line.endsWith('sync: written, the remote new-configuration')));

  });

test('in safe mode the Harmony 300 served its configuration and stated the base skin, so its record refused it and nothing was written',
  lab.skipUnless('h300_safe_mode_dry_run_journal', 'h300_empty_journal'), () => {

    const written = linesOf('h300_empty_journal')
      .map((line) => /read back (\d+) bytes: identical/.exec(line))
      .find(Boolean);
    const lines = linesOf('h300_safe_mode_dry_run_journal');

    assert.ok(written, 'the earlier read back');
    assert.ok(!lines[0]!.endsWith('--commit'), 'a dry run');
    assert.ok(lines.some((line) => line.endsWith(
      `the remote states architecture 0x10, skin 0x4E, firmware 1.2.0, and serves /cfg/usercfg as ${written[1]} bytes`,
    )));
    assert.ok(lines.some((line) => line.endsWith(
      'refused, the remote as-before: the remote states skin 0x4e, and a Harmony 300 states 0x4f: this is not the unit adopted names',
    )));
    assert.ok(!lines.some((line) => line.includes('for writing')), 'nothing opened for writing');

  });
