/**
 * `writeFileFamilyConfiguration`, the file write for the Harmony 300 and 350 as a function an application calls,
 * against `FakeFileRemote`.
 *
 * **What this holds**: the run that was `bin/write-file-config.ts`'s body at first, around `writeFileConfig`,
 * whose own sequence `filewrite.test.ts` holds byte for byte. The container is judged before anything is opened,
 * and a container as a remote serves it gets its end marker back; the skin, the unit and what the remote holds
 * are judged on the reads alone, so a dry run refuses where a commit would; a dry run sends nothing but reads; a
 * commit in the shipped state meets the rail inside `writeFileConfig`; and with both flags the commit writes,
 * verifies and reboots, the caller's interrupt armed after the reads and before the first command that erases.
 * Through an adoption record in place of a unit of the list, the record's model, build and identity are judged before
 * anything is opened and its skin, build and unit on the reads, and the commit writes the same way; the steps a caller
 * shows are reported as they happen; and a stop is honoured after the judgement and before anything that writes.
 * And the function is on the write subpath and on no other entry.
 *
 * **Width.** One family, the Harmony 300 and 350, which share the application and the protocol; the fake answers
 * as the 1.4 firmware reading says a remote does. None of this has met a remote.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { readFileSync } from 'node:fs';

import { FILE_FAMILY_UNITS } from '../../src/filewrite.ts';
import { exportedNames } from '../package/entries.ts';
import { runFileFamily, type FileFamilyRun, type FileFamilyScenario } from './file-family-run.ts';
import { proves } from '@freeharmony-sdk/testkit/proof';

/** The read path's four commands, ping, open, read and close: nothing that writes. */
const onlyReads = (sent: readonly string[]): boolean => sent.every((r) => ['ff 00', 'ff 01', 'ff 04', 'ff 07'].includes(r));

function withFlags(scenario: FileFamilyScenario): FileFamilyRun {
  const script = fileURLToPath(new URL('./file-family-run.ts', import.meta.url));
  const out = execFileSync(process.execPath, [script], {
    input: JSON.stringify(scenario),
    env: { ...process.env, HARMONY_ENABLE_WRITES: '1', HARMONY_FILE_WRITE: '1' },
    encoding: 'utf8',
  });
  return JSON.parse(out) as FileFamilyRun;
}

describe('the file write as a library function, in the shipped state', () => {
  it('a dry run reads the three files, judges them and says what a commit would send, sending nothing else', async () => {
    const run = await runFileFamily({});
    assert.equal(run.error, undefined, run.error?.message);
    assert.equal(run.result?.before, 'the backup');
    assert.equal(run.result?.written, undefined);
    assert.ok(onlyReads(run.sent) && !run.erased);
    assert.deepEqual(run.lines.slice(2, 4), ['/sys/guid matches units/h350.txt', 'the remote holds the backup']);
    // The file read once, in the pieces it arrived in, before the unit is matched and what it holds judged.
    assert.deepEqual(run.steps, ['reading 1984/4996', 'reading 3968/4996', 'reading 4996/4996', 'identified', 'compared']);
    assert.match(run.lines.at(-1)!, /^read only: nothing was sent that changes the remote\. With --commit, HARMONY_ENABLE_WRITES=1 \(not set\)/);
    assert.equal(run.onCommitAt, -1);
  });

  it('refuses bytes that are no container before the remote is opened, and puts the marker back on a container as read', async () => {
    const refused = await runFileFamily({ notAContainer: true });
    assert.equal(refused.error?.name, 'RailError');
    assert.match(refused.error!.message, /^x\.bin is not a whole configuration for this family: /);
    assert.equal(refused.opened, false);
    const asRead = await runFileFamily({ asRead: true });
    assert.equal(asRead.error, undefined, asRead.error?.message);
    assert.equal(asRead.result?.markerPutBack, true);
    assert.equal(asRead.result?.containerLength, 62 * 50 + 100);
    assert.match(asRead.lines[0]!, /^x\.bin is 3196 bytes, as a remote serves it: the four byte end marker is put back/);
  });

  it('refuses a remote stating another skin, another unit, and a configuration the caller holds no copy of, on the reads alone', async () => {
    proves(63, ['harmony-350'], ['docs/test-notes/harmony-350.md']);
    proves(63, ['harmony-300'], ['docs/test-notes/harmony-300.md#adopted-and-the-first-configuration-built-as-a-300-synced-through-its-record']);
    // The record names the Harmony 300, whose skin the library holds, and the remote states a Harmony 350's.
    const skin = await runFileFamily({ label: 'h300' });
    assert.equal(skin.error?.message, 'the remote states skin 0x68, and a Harmony 300 states 0x4f: this is not the unit h300 names');
    const unit = await runFileFamily({ onCable: 2 });
    assert.match(unit.error!.message, /^refused: the remote on the cable is not the unit/);
    const unknown = await runFileFamily({ remoteHolds: 'unknown' });
    // 4000 bytes stored, which the remote serves four short, as it serves every configuration.
    assert.match(unknown.error!.message, /^refused: the remote holds a 3996 byte configuration that is neither the backup nor/);
    for (const run of [skin, unit, unknown]) {
      assert.equal(run.error?.name, 'RailError');
      assert.ok(run.opened && onlyReads(run.sent) && !run.erased);
    }
  });

  it('refuses a label outside the library\'s list before the container is judged or anything is opened', async () => {
    for (const label of ['h515', 'constructor']) {
      const run = await runFileFamily({ label, commit: true });
      assert.equal(run.error?.name, 'RailError');
      assert.match(run.error!.message, new RegExp(`^${label} is not a unit of this family this may write: the units are the library's, h350, h300`));
      assert.equal(run.opened, false);
      assert.deepEqual(run.lines, []);
    }
  });

  it('holds the units the script\'s table held, and the script\'s table is the library\'s', async () => {
    assert.deepEqual(FILE_FAMILY_UNITS, { h350: { model: 'Harmony 350', skin: 0x68 }, h300: { model: 'Harmony 300', skin: 0x4f } });
    // The script names the library's table rather than keeping a copy; it is not importable, since it runs.
    const script = readFileSync(new URL('../../bin/write-file-config.ts', import.meta.url), 'utf8');
    assert.match(script, /^const UNITS = FILE_FAMILY_UNITS;$/m);
  });

  it('refuses a container carrying our record, built or retired, on a firmware build not read for it, on the reads alone', async () => {
    for (const recordMark of ['FHSDKREC', 'FHSDKOLD'] as const) {
      const run = await runFileFamily({ recordMark, fwVer: '1.5.0' });
      assert.equal(run.error?.name, 'RailError');
      assert.equal(run.error?.message, 'refused: the configuration carries our record, and the remote states firmware '
        + '1.5.0 on skin 0x68, a build nobody has read for whether it reaches the record; read for it: 1.4.0');
      assert.ok(run.opened && onlyReads(run.sent) && !run.erased);
    }
    // The controls: the same record on the build read for it, and no record on the unread build, both pass.
    for (const scenario of [{ recordMark: 'FHSDKREC', fwVer: '1.4.0' }, { fwVer: '1.5.0' }] as const) {
      const run = await runFileFamily(scenario);
      assert.equal(run.error, undefined, run.error?.message);
      assert.equal(run.result?.before, 'the backup');
    }
    // A build stated in the codec's form is not the remote's: refused, never taken for 1.4.0.
    assert.match((await runFileFamily({ recordMark: 'FHSDKREC', fwVer: '1.4' })).error!.message, /states firmware 1\.4 on skin/);
  });

  it('through an adoption record, refuses a model outside the door, a build not read and an identity of filler before anything is opened', async () => {
    for (const [adopted, words] of [
      [{ model: 'Harmony One' }, /^a Harmony One is not a model whose configuration file this writes onto a user's own remote/],
      [{ firmware: '1.5.0' }, /runs firmware 1\.5\.0, and a configuration of ours is written on build 1\.4\.0 only/],
      [{ skin: 0x77 }, /on build none of that skin only/],
      [{ filler: true }, /carries no per unit value/],
    ] as const) {
      const run = await runFileFamily({ adopted });
      assert.equal(run.error?.name, 'RailError', JSON.stringify(adopted));
      assert.match(run.error!.message, words);
      assert.match(run.error!.message, /Refusing before anything is opened\.$/);
      assert.equal(run.opened, false);
    }
    // The control: the record of the unit on the cable, on the build read, is a dry run that reports its steps.
    const control = await runFileFamily({ adopted: {} });
    assert.equal(control.error, undefined, control.error?.message);
    assert.deepEqual(control.steps, ['reading 1984/4996', 'reading 3968/4996', 'reading 4996/4996', 'identified', 'compared']);
    assert.ok(control.lines.includes('/sys/guid matches the adoption record'));
    // The copy compared is the record's, its backup or what the last sync wrote, so the match is never called the backup.
    assert.equal(control.result?.before, 'what its record says');
    assert.ok(control.lines.includes('the remote holds what its record says'));
  });

  it('through an adoption record, refuses on the reads a remote on a build not read, another unit and another skin', async () => {
    const build = await runFileFamily({ adopted: {}, fwVer: '1.5.0' });
    assert.match(build.error?.message ?? '', /^refused: the remote states firmware 1\.5\.0, and a Harmony 350 is written through its record on build 1\.4\.0 only/);
    const unit = await runFileFamily({ adopted: {}, onCable: 2 });
    assert.match(unit.error?.message ?? '', /^refused: the remote on the cable is not the unit/);
    // A record of a Harmony 300's skin on a remote stating a 350's: this is not the record's unit.
    const skin = await runFileFamily({ adopted: { model: 'Harmony 300', skin: 0x4f } });
    assert.match(skin.error?.message ?? '', /the remote states skin 0x68, and a Harmony 300 states 0x4f/);
    // A remote holding what nobody holds a copy of, in words that name the record rather than the lab, refused as a
    // remote that no longer holds what its record says, which a sync tells from every other refusal.
    const held = await runFileFamily({ adopted: {}, remoteHolds: 'unknown' });
    assert.match(held.error?.message ?? '', /^refused: .*neither the one its adoption record says it was left holding/);
    for (const run of [build, unit, skin]) assert.equal(run.error?.name, 'RailError');
    assert.equal(held.error?.name, 'RecordNotHeld');
    for (const run of [build, unit, skin, held]) assert.ok(run.opened && onlyReads(run.sent) && !run.erased);
    // Stopping is the default: asked to stop, the same refusal.
    const stopping = await runFileFamily({ adopted: {}, remoteHolds: 'unknown', whenTheRemoteDiffers: 'stop' });
    assert.equal(stopping.error?.name, 'RecordNotHeld');
  });

  it('through an adoption record, a remote that differs is judged another configuration when the write is asked to go on all the same', async () => {
    const run = await runFileFamily({ adopted: {}, remoteHolds: 'unknown', whenTheRemoteDiffers: 'write' });
    assert.equal(run.error, undefined, run.error?.message);
    assert.equal(run.result?.before, 'another configuration');
    assert.ok(onlyReads(run.sent) && !run.erased);
    // The control: the same remote without a record, the bench's door, which has no such choice.
    const listed = await runFileFamily({ remoteHolds: 'unknown', whenTheRemoteDiffers: 'write' });
    assert.match(listed.error?.message ?? '', /neither the backup nor/);
  });

  it('a commit in the shipped state meets the rail inside the write, after the interrupt is armed and before any erase', async () => {
    const run = await runFileFamily({ commit: true });
    assert.match(run.error?.message ?? '', /HARMONY_ENABLE_WRITES=1/);
    assert.ok(run.onCommitAt > 0, 'the caller was told a commit was starting');
    assert.ok(onlyReads(run.sent) && !run.erased);
  });
});

describe('the file write as a library function, with both flags set and the fake as the only remote', () => {
  it('writes, verifies and reboots, and arms the caller\'s interrupt after the reads and before anything that writes', () => {
    proves(5, ['harmony-300'], ['docs/test-notes/harmony-300.md', 'packages/config/test/families/harmony-300-350/noscreenfinalunits.test.ts']);
    proves(5, ['harmony-350'], ['docs/test-notes/harmony-350.md']);
    proves(59, ['harmony-300'], ['docs/test-notes/harmony-300.md']);
    const run = withFlags({ commit: true });
    assert.equal(run.error, undefined, run.error?.message);
    assert.ok(run.flashHoldsIt && run.rebooted);
    assert.equal(run.result?.written?.checkAnswer, 'm');
    assert.match(run.lines.at(-1)!, /^verified: 3196 bytes read back identical, check answered m, reboot sent$/);
    assert.ok(onlyReads(run.sent.slice(0, run.onCommitAt)), 'nothing but reads before the interrupt is armed');
    // After it the write reads the three files again, its own judgement, and then the reset starts the write.
    const after = run.sent.slice(run.onCommitAt);
    const firstWrite = after.findIndex((r) => !onlyReads([r]));
    assert.ok(firstWrite > 0 && onlyReads(after.slice(0, firstWrite)));
    assert.equal(after[firstWrite], 'ff ff', 'the first command that is not a read is the file system reset');
  });

  it('reports its steps as it goes, each read of the file in pieces of the size the open stated, and through an adoption record writes the same way', () => {
    // The remote holds 5000 bytes and serves 4996, its end marker left off; the new file is 3200 and reads back as
    // 3196. A read asks for 32 packets of 62 bytes at a time, 1984 bytes, and counts what arrived against the size the
    // open stated; a commit reads what the remote holds twice, for the judgement and again inside the write.
    const held = ['reading 1984/4996', 'reading 3968/4996', 'reading 4996/4996'];
    const steps = [
      ...held, 'identified', 'compared', ...held, 'writing 0/2', 'writing 1/2', 'writing 2/2', 'verifying',
      'reading-back 1984/3196', 'reading-back 3196/3196', 'verified', 'restarting',
    ];
    const listed = withFlags({ commit: true });
    assert.deepEqual(listed.steps, steps);
    const adopted = withFlags({ commit: true, adopted: {} });
    assert.equal(adopted.error, undefined, adopted.error?.message);
    assert.ok(adopted.flashHoldsIt && adopted.rebooted);
    assert.deepEqual(adopted.steps, steps);
  });

  it('through an adoption record writes a remote that differs from it when asked to go on all the same, with no copy kept, and refuses it otherwise', () => {
    const written = withFlags({ commit: true, adopted: {}, remoteHolds: 'unknown', whenTheRemoteDiffers: 'write' });
    assert.equal(written.error, undefined, written.error?.message);
    assert.ok(written.flashHoldsIt && written.rebooted);
    assert.equal(written.result?.before, 'another configuration');
    assert.ok(written.lines.some((line) => /another configuration than its record says, and the write was asked to go on all the same/.test(line)));
    const stopped = withFlags({ commit: true, adopted: {}, remoteHolds: 'unknown' });
    assert.equal(stopped.error?.name, 'RecordNotHeld');
    assert.ok(onlyReads(stopped.sent) && !stopped.erased);
  });

  it('honours a stop after the judgement and before anything that writes, and the run without one is the control', () => {
    const stopped = withFlags({ commit: true, stop: true });
    assert.equal(stopped.error?.name, 'FileWriteStopped');
    assert.ok(onlyReads(stopped.sent) && !stopped.erased && stopped.onCommitAt === -1);
    // The stop comes after the file was read once and judged, and before the write reads it again.
    assert.deepEqual(stopped.steps, ['reading 1984/4996', 'reading 3968/4996', 'reading 4996/4996', 'identified', 'compared']);
  });

  it('sends no reboot without one, the control', () => {
    const run = withFlags({ commit: true, reboot: false });
    assert.ok(run.flashHoldsIt && !run.rebooted);
    assert.match(run.lines.at(-1)!, /, no reboot sent$/);
  });

  it('writes a container carrying our record to the build read for it, and commits nothing to another', () => {
    const read = withFlags({ commit: true, recordMark: 'FHSDKREC' });
    assert.equal(read.error, undefined, read.error?.message);
    assert.ok(read.flashHoldsIt);
    const unread = withFlags({ commit: true, recordMark: 'FHSDKREC', fwVer: '1.5.0' });
    assert.match(unread.error?.message ?? '', /carries our record, and the remote states firmware 1\.5\.0/);
    assert.ok(onlyReads(unread.sent) && !unread.erased && unread.onCommitAt === -1);
  });
});

it('is on the write subpath and on no other entry', async () => {
  const exported = await exportedNames();
  assert.deepEqual(exported.get('writeFileFamilyConfiguration'), ['./write']);
});
