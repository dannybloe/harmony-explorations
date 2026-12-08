/**
 * A sync of a document to an attached Harmony 300 or 350, a remote that keeps its configuration as a file, through
 * `syncDocument`, against the pretend remote of the file write's tests: no remote is touched by any of this, and every
 * identity is made up.
 *
 * **What is claimed.**
 *
 * * **A committed sync writes the Harmony 300 and the 350 through the file write**, `writeFileFamilyConfiguration`,
 *   to a unit of the library's list: the reads first, then the file system reset, the open that erases, the write
 *   commands, the read back and the reboot, with the events a screen needs, the same phases as a write into flash.
 * * **Through an adoption record** it writes as well and ends with the record to keep, which states what the remote
 *   now holds; the same document again through that record is written again, as the file write writes whatever the
 *   remote holds; a later one moves the record on; and the record the first sync was given no longer says what the
 *   remote holds, so a sync through it stops with `differs` and nothing written, unless it is asked to write it all
 *   the same, when it writes with no backup taken and returns a record of what it wrote.
 * * **A write stopped part way leaves the remote with no whole configuration**, `file-write-unfinished`, and the sync
 *   run again writes it, through the list's unit and through a record alike; a file that reads back otherwise is
 *   `file-read-back-failed`, a reboot not taken `restart-owed`, and a remote that does not answer is refused nothing
 *   and failed in `identify` with the remote as it was.
 * * **Each refusal, with where it fires relative to the open that erases**, and each with a control that passes: the
 *   switches off, before anything is opened; another unit on the cable, a remote holding a configuration nobody holds
 *   a copy of (through a record, the stop of a remote that differs from it), a remote on a build nobody has read, each
 *   on the reads alone with nothing sent that changes the remote;
 *   a record's build not read, a damaged record, a label outside the list, a document of another model or printing and
 *   a keeper of another way, each before anything is opened.
 * * **A Harmony 300 in safe mode is refused on the reads**, through the list and through a record: safe mode 1.2 states
 *   skin 78, the family's base skin, as a constant of its own program, so a unit of skin 79 is not recognised there
 *   and the check names both skins, `reference/remotes/harmony-300/firmware.md` "Safe mode and recovery". The check
 *   is left as it is on purpose: taking the base skin in safe mode belongs with an install for these two models,
 *   which is not built. The same unit running its application is the control.
 * * **The door adds nothing to the bench's list**, and `adoptionAnswer` answers the Harmony 300 and 350 as adopted and
 *   written, by the skin a Harmony 300 enumerates with as well as its own.
 *
 * **What is not claimed.** Anything about a remote: the stand in answers as the 1.4 firmware reading says a remote
 * does, `fake-file-remote.ts`, and what a Harmony 300 or 350 does with a synced document is the bench's to show.
 *
 * The runs that commit are processes of their own with the file write's two flags set and the cable refused,
 * `sync-attached-file-run.ts`; every other run is in this process, where neither flag is set, which is itself the
 * control for the first of them.
 */
import test from 'node:test';
import { proves } from '@freeharmony-sdk/testkit/proof';
import assert from 'node:assert/strict';

import { capabilitiesOf } from '@freeharmony-sdk/config';
import { FILE_FAMILY_UNITS } from '@freeharmony-sdk/usb/write';

import { SWITCHED_OFF } from '../../src/sync.ts';
import { ADOPTED_WRITE_MODELS, SYNC_STATES, adoptionAnswer, syncIsBuilt } from '../../src/write.ts';
import { FILE_FLAGS, standInEnvironment } from './no-hardware.ts';
import { runFileSync, runFileSyncCommittedAll, type FileRun } from './sync-attached-file-run.ts';

/** The read path's four commands, ping, open, read and close: nothing that writes. */
const onlyReads = (sent: readonly string[]): boolean => sent.every((r) => ['ff 00', 'ff 01', 'ff 04', 'ff 07'].includes(r));

/**
 * A read of the file the stand in holds, in the pieces a read reports: the model's empty setup is 1281 bytes and is
 * served 1277, its end marker left off, in one piece, since a request brings up to 1984.
 */
const READ = 'backup 1277/1277';

/**
 * The words of a sync that wrote, whichever keeper it went through: the file read for the judgement and again inside
 * the write, both in `backup`, and read back in `verify`, each counted against the size the remote stated.
 */
const WRITTEN = [
  'identify', 'check', 'build', 'backup', READ, READ, '! do-not-unplug', 'write', 'write 1/1', 'verify',
  'verify 1277/1277', '! restarting', 'restart', '! safe-to-unplug', '= written',
];

/** Asserts a run was refused with the remote as it was, nothing sent but reads, and how often its keeper opened it. */
function refusedAsItWas(run: FileRun, words: RegExp, opened: number): void {
  assert.equal(run.outcome.result, 'refused', run.outcome.message);
  assert.equal(run.outcome.remote, 'as-before');
  assert.match(run.outcome.message ?? '', words);
  assert.equal(run.opened, opened, 'how often the remote was opened');
  assert.ok(onlyReads(run.sent), run.sent.join(', '));
  assert.equal(run.erased, false);
  assert.equal(run.unchanged, true);
  // A commit keeps what it builds before it opens anything, so only a refusal before the open keeps nothing.
  if (opened === 0) assert.equal(run.kept, 0, 'nothing was kept for a write refused before the open');
  if (run.given !== undefined) assert.deepEqual(run.outcome.record, run.given, 'the record to keep is the one given');
}

/**
 * Asserts a run through a record stopped at a remote that differs from it, as `refusedAsItWas` asserts a refusal, the
 * write path's own account of what differed in the journal.
 */
function differsAsItWas(run: FileRun, words: RegExp): void {
  assert.equal(run.outcome.result, 'differs', run.outcome.message);
  assert.equal(run.outcome.remote, 'as-before');
  assert.match(run.outcome.message ?? '', /holds something other than its record says/);
  assert.ok(run.lines.some((line) => words.test(line)), run.lines.join('\n'));
  assert.equal(run.opened, 1, 'how often the remote was opened');
  assert.ok(onlyReads(run.sent), run.sent.join(', '));
  assert.equal(run.erased, false);
  assert.equal(run.unchanged, true);
  assert.deepEqual(run.outcome.record, run.given, 'the record to keep is the one given');
}

test('a committed sync writes the Harmony 300 and 350 to a unit of the list: the reads, the reset, the open that erases, the write, the read back and the reboot', () => {
  const runs = runFileSyncCommittedAll([
    { commit: true },
    { commit: true, model: 'Harmony 300' },
  ]);
  for (const run of runs) {
    assert.equal(run.outcome.result, 'written', run.outcome.message);
    assert.deepEqual(run.words, WRITTEN);
    assert.ok(run.holdsTheBuild && run.rebooted && run.erased);
    assert.equal(run.kept, 1);
    // Nothing but reads until the file system reset, the first command that is not one.
    const firstWrite = run.sent.findIndex((r) => !onlyReads([r]));
    assert.ok(firstWrite > 0);
    assert.equal(run.sent[firstWrite], 'ff ff');
    // The journal carries the file write's own account under the sync's lines.
    assert.ok(run.lines.some((line) => /^verified: \d+ bytes read back identical, check answered m, reboot sent$/.test(line)), run.lines.join('\n'));
  }
  // The Harmony 300 enumerates with its family's base skin and states its own in its identity file, and is synced.
  assert.ok(runs[1]!.lines.some((line) => /skin 0x4f/.test(line)));
});

test('through a record each model is written, and the record returned says what it holds; the same document again is written again, a later one moves the record on, and a stale record stops the sync', () => {
  // Both models have a bench unit that was adopted and synced through its record, the route tested here.
  proves(6, ['harmony-300'], ['docs/test-notes/harmony-300.md#adopted-and-the-first-configuration-built-as-a-300-synced-through-its-record']);
  proves(6, ['harmony-350'], ['docs/test-notes/harmony-350.md#adopted-and-synced-through-its-record']);
  const [same, later, stale] = runFileSyncCommittedAll([
    { commit: true, keeper: 'adopted-file', then: 'same' },
    { commit: true, keeper: 'adopted-file', model: 'Harmony 300', then: 'later' },
    { commit: true, keeper: 'adopted-file', then: 'stale' },
  ]) as [FileRun, FileRun, FileRun];
  for (const run of [same, later, stale]) {
    assert.equal(run.outcome.result, 'written', run.outcome.message);
    assert.deepEqual(run.words, WRITTEN);
    const record = run.outcome.record!;
    assert.deepEqual(record.backup, run.given!.backup, 'the backup never moves');
    assert.notEqual(record.written, undefined);
  }
  // The same document at the same moment through the record returned: the file write writes again whatever the
  // remote holds, so it is written again, and the record says the same as before.
  assert.equal(same.second?.outcome.result, 'written', same.second?.outcome.message);
  assert.deepEqual(same.second?.outcome.record, same.outcome.record);
  assert.equal(same.recordMatchesTheRemote, true);
  // A later moment through the record returned: written, and the record moves on with the remote.
  assert.equal(later.second?.outcome.result, 'written', later.second?.outcome.message);
  assert.notDeepEqual(later.second?.outcome.record?.written, later.outcome.record?.written);
  assert.equal(later.recordMatchesTheRemote, true);
  // The record the first sync was given no longer says what the remote holds: the sync stops before the open that
  // erases, and the remote still holds the first sync's configuration.
  assert.equal(stale.second?.outcome.result, 'differs');
  assert.equal(stale.second?.outcome.remote, 'as-before');
  assert.ok(stale.lines.some((line) => /neither the one its adoption record says it was left holding nor the one being written/.test(line)));
  assert.deepEqual(stale.second?.outcome.record, stale.given);
  assert.equal(stale.holdsTheBuild, true);
});

test('through a stale record a sync asked to write a remote that differs writes it with no backup taken, and the record it returns says what it wrote', () => {
  const [stale] = runFileSyncCommittedAll([
    { commit: true, keeper: 'adopted-file', then: 'stale', whenTheRemoteDiffers: 'write' },
  ]) as [FileRun];
  assert.equal(stale.second?.outcome.result, 'written', stale.second?.outcome.message);
  assert.deepEqual(stale.second?.words, WRITTEN);
  assert.ok(stale.lines.some((line) => /another configuration than its record says, and the write was asked to go on all the same/.test(line)), stale.lines.join('\n'));
  // The backup is the adoption's still, and the record says what the remote holds now.
  assert.deepEqual(stale.second?.outcome.record?.backup, stale.given!.backup);
  assert.notEqual(stale.second?.outcome.record?.written, undefined);
  assert.equal(stale.recordMatchesTheRemote, true);
});

test('a write stopped part way leaves no whole configuration, and the sync run again writes it, through the list and through a record', () => {
  const runs = runFileSyncCommittedAll([
    { commit: true, answersChunks: 0, then: 'same' },
    { commit: true, keeper: 'adopted-file', answersChunks: 0, then: 'later' },
  ]);
  for (const run of runs) {
    assert.deepEqual(
      [run.outcome.result, run.outcome.remote, run.outcome.phase, run.outcome.state],
      ['failed', 'needs-recovery', 'write', 'file-write-unfinished'],
      run.outcome.message,
    );
    assert.deepEqual(run.words, ['identify', 'check', 'build', 'backup', READ, READ, '! do-not-unplug', 'write', '= failed']);
    assert.match(run.outcome.message ?? '', /^the write stopped part way, after the remote erased the configuration it held: /);
    // A stopped write leaves the record as it was given: nothing was written whole.
    if (run.given !== undefined) assert.deepEqual(run.outcome.record, run.given);
    // The sync again, at the same moment or another, writes the whole file from its start. What the remote holds then
    // is erased, so it is read as a file of no bytes and tells no progress, where the first run's read told the file.
    assert.equal(run.second?.outcome.result, 'written', run.second?.outcome.message);
    assert.deepEqual(run.second?.words, WRITTEN.filter((word) => word !== READ));
  }
  assert.equal(runs[1]!.recordMatchesTheRemote, true);
  assert.equal(SYNC_STATES['file-write-unfinished'].unplug, false);
});

test('a file that reads back otherwise, a reboot not taken and a remote that does not answer each end where the file write left the remote', async () => {
  const [verify, restart] = runFileSyncCommittedAll([
    { commit: true, corruptAt: 100 },
    { commit: true, rebootFails: true },
  ]) as [FileRun, FileRun];
  assert.deepEqual([verify.outcome.result, verify.outcome.remote, verify.outcome.phase, verify.outcome.state],
    ['failed', 'needs-recovery', 'verify', 'file-read-back-failed']);
  assert.equal(verify.rebooted, false, 'no reboot after a read back that differs');
  assert.deepEqual([restart.outcome.result, restart.outcome.remote, restart.outcome.phase, restart.outcome.state],
    ['failed', 'new-configuration', 'restart', 'restart-owed']);
  assert.ok(restart.words.includes('! restart-by-hand'));
  assert.ok(restart.holdsTheBuild);
  // A remote that does not answer: failed in identify with nothing sent but the first read, and nothing written.
  const silent = await runFileSync({ silent: true });
  assert.deepEqual([silent.outcome.result, silent.outcome.remote, silent.outcome.phase], ['failed', 'as-before', 'identify']);
  assert.ok(onlyReads(silent.sent) && !silent.erased);
});

test('a dry run opens the remote, reads and judges, and sends nothing that changes it, through the list and through a record', async () => {
  for (const scenario of [{}, { model: 'Harmony 300' as const }, { keeper: 'adopted-file' as const }]) {
    const run = await runFileSync(scenario);
    assert.equal(run.outcome.result, 'dry-run', run.outcome.message);
    assert.deepEqual(run.words, ['identify', 'check', 'build', 'backup', READ, '= dry-run']);
    assert.match(run.outcome.message ?? '', /^everything up to the write was done, and a configuration of \d+ bytes would be written whole, in 1 write command$/);
    assert.equal(run.opened, 1);
    assert.ok(onlyReads(run.sent) && !run.erased && run.unchanged);
    assert.equal(run.kept, 0);
  }
});

test('without the switches a committed sync is refused before anything is opened or kept, through the list and through a record', async () => {
  assert.equal(process.env['HARMONY_ENABLE_WRITES'], undefined);
  for (const keeper of ['file', 'adopted-file'] as const) {
    const run = await runFileSync({ commit: true, keeper });
    refusedAsItWas(run, new RegExp(SWITCHED_OFF), 0);
    assert.deepEqual(run.words, ['identify', 'check', 'build', '= refused']);
    // The rail's own words, which name the switch, are in the journal and not in the outcome.
    assert.ok(run.lines.some((line) => /HARMONY_ENABLE_WRITES/.test(line)));
  }
  // The control: the committed runs of the first two tests, in a process with both switches set, are written.
  assert.deepEqual(Object.keys(standInEnvironment(FILE_FLAGS)).filter((key) => key.startsWith('HARMONY_')).sort(),
    ['HARMONY_ENABLE_WRITES', 'HARMONY_FILE_WRITE']);
});

test('another unit on the cable is refused on the reads, through the list and through a record, committed or not; the recorded unit is the control', async () => {
  const committed = runFileSyncCommittedAll([
    { commit: true, onCable: 2 },
    { commit: true, keeper: 'adopted-file', onCable: 2 },
  ]);
  for (const run of [await runFileSync({ onCable: 2 }), await runFileSync({ keeper: 'adopted-file', onCable: 2 }), ...committed]) {
    refusedAsItWas(run, /not the unit this write is permitted for/, 1);
  }
  assert.equal((await runFileSync({ onCable: 1 })).outcome.result, 'dry-run');
});

test('a remote holding a configuration nobody holds a copy of is refused on the reads, through the list and through a record; holding the copy is the control', async () => {
  const listed = await runFileSync({ remoteHolds: 'other' });
  refusedAsItWas(listed, /neither the backup nor the one being written/, 1);
  // Through a record the remote differs from it, and the sync stops there.
  const adopted = await runFileSync({ remoteHolds: 'other', keeper: 'adopted-file' });
  differsAsItWas(adopted, /neither the one its adoption record says it was left holding nor the one being written/);
  // The words a person is shown name no lab, which is the bench's word, where the remote is a user's own.
  assert.doesNotMatch(adopted.outcome.message ?? '', /\blab\b/);
  // Committed, the same stop comes before the open that erases.
  const [committed] = runFileSyncCommittedAll([{ commit: true, keeper: 'adopted-file', remoteHolds: 'other' }]) as [FileRun];
  differsAsItWas(committed, /changed since the record/);
  // The controls: holding the copy, a dry run each, and the committed writes above. A remote holding no whole
  // configuration, as a stopped write leaves it, is written too, the test of a stopped write.
  assert.equal((await runFileSync({})).outcome.result, 'dry-run');
  assert.equal((await runFileSync({ keeper: 'adopted-file' })).outcome.result, 'dry-run');
  assert.equal((await runFileSync({ remoteHolds: 'partial', keeper: 'adopted-file' })).outcome.result, 'dry-run');
});

test('a firmware build nobody has read is refused: the record\'s before anything is opened, the remote\'s on the reads; the build read is the control', async () => {
  const stated = await runFileSync({ keeper: 'adopted-file', recordFirmware: '1.5.0' });
  refusedAsItWas(stated, /runs firmware 1\.5\.0/, 0);
  assert.equal(stated.outcome.message?.includes('can be adopted'), true);
  const reported = await runFileSync({ keeper: 'adopted-file', remoteFirmware: '1.5.0' });
  refusedAsItWas(reported, /the remote states firmware 1\.5\.0, and a Harmony 350 is written through its record on build 1\.4\.0 only/, 1);
  // Through the list the remote's build is held to the builds read for our record by the write's own rail, since every
  // configuration we build carries it.
  const listed = await runFileSync({ remoteFirmware: '1.5.0' });
  refusedAsItWas(listed, /carries our record, and the remote states firmware 1\.5\.0/, 1);
  assert.equal((await runFileSync({ keeper: 'adopted-file', remoteFirmware: '1.4.0' })).outcome.result, 'dry-run');
});

test('a damaged record, a label outside the list, a document of another model or printing and a keeper of another way are refused before anything is opened', async () => {
  const damaged = await runFileSync({ keeper: 'adopted-file', damaged: true });
  assert.equal(damaged.outcome.result, 'refused');
  assert.match(damaged.outcome.message ?? '', /digest/);
  assert.equal(damaged.outcome.record, undefined);
  assert.equal(damaged.opened, 0);
  refusedAsItWas(await runFileSync({ label: 'h515' }), /h515 is not a unit of this family this may write/, 0);
  // The unit h300 is a Harmony 300 of skin 79; the remote enumerates as a 350 and the document is one.
  refusedAsItWas(await runFileSync({ label: 'h300' }), /the unit h300 is a Harmony 300 of skin 79/, 0);
  // A Harmony 350's document to a remote that enumerates as a Harmony 300, and the other way round.
  refusedAsItWas(await runFileSync({ model: 'Harmony 300', documentModel: 'Harmony 350' }), /reports skin 78/, 0);
  refusedAsItWas(await runFileSync({ documentModel: 'Harmony 300' }), /reports skin 104/, 0);
  refusedAsItWas(await runFileSync({ keeper: 'compiled' }), /put on it as a file, and its keeper holds what another way/, 0);
  // The control: the same document of the remote's model, to the unit of the list of that model, is a dry run.
  assert.equal((await runFileSync({ model: 'Harmony 300' })).outcome.result, 'dry-run');
});

test('a stop is honoured up to the open that erases and not after it', async () => {
  const [compared, writing] = runFileSyncCommittedAll([
    { commit: true, stopAt: 'backup' },
    { commit: true, stopAt: 'write' },
  ]) as [FileRun, FileRun];
  assert.deepEqual(compared.outcome, { result: 'stopped', remote: 'as-before', message: 'stopped before the write, with nothing written' });
  assert.ok(onlyReads(compared.sent) && !compared.erased);
  // Asked once the write has begun: it runs to its end.
  assert.equal(writing.outcome.result, 'written');
  assert.ok(writing.holdsTheBuild);
  const before = await runFileSync({ commit: true, stopAt: 'start' });
  assert.deepEqual(before.words, ['= stopped']);
  assert.equal(before.opened, 0);
});

test('a Harmony 300 in safe mode states skin 78 and is refused on the reads as another unit, naming both skins; the same unit in its application is the control', async () => {
  const listed = await runFileSync({ model: 'Harmony 300', safeMode: true });
  refusedAsItWas(listed, /the remote states skin 0x4e, and a Harmony 300 states 0x4f: this is not the unit h300 names/, 1);
  const adopted = await runFileSync({ model: 'Harmony 300', keeper: 'adopted-file', safeMode: true });
  refusedAsItWas(adopted, /the remote states skin 0x4e, and a Harmony 300 states 0x4f/, 1);
  // The control: the same unit running its application, skin 79 and build 1.4.0, through the record.
  assert.equal((await runFileSync({ model: 'Harmony 300', keeper: 'adopted-file' })).outcome.result, 'dry-run');
});

test('the door adds nothing to the bench\'s list, and the Harmony 300 and 350 are adopted and written through a record', () => {
  assert.deepEqual(Object.keys(FILE_FAMILY_UNITS), ['h350', 'h300']);
  assert.ok((ADOPTED_WRITE_MODELS as readonly string[]).includes('Harmony 300'));
  assert.ok((ADOPTED_WRITE_MODELS as readonly string[]).includes('Harmony 350'));
  assert.deepEqual(adoptionAnswer({ skin: 104 }), { model: 'Harmony 350', adopt: true, write: true, builds: ['1.4.0'], supportedFirmware: '1.4' });
  assert.deepEqual(adoptionAnswer({ skin: 79 }), { model: 'Harmony 300', adopt: true, write: true, builds: ['1.4.0'], supportedFirmware: '1.4' });
  // The remote spells its build with a third part the list of supported firmware leaves out, and the two are the same.
  assert.equal(adoptionAnswer({ skin: 79, firmware: '1.4.0' }).runsSupportedFirmware, true);
  assert.equal(adoptionAnswer({ skin: 79, firmware: '1.3.0' }).installFirst, true);
  // The skin every Harmony 300 enumerates with names the model, so a 300 found on the cable is answered before it is
  // opened, adopted; the control is a skin of no model, which is not.
  assert.equal(adoptionAnswer({ skin: 77 }).adopt, false);
  // It is also the US printing's own number, which nothing builds a configuration for. Before the remote is read the
  // number does not say which printing is on the cable, so the answer is the model's; of a remote that was read, which
  // its firmware build in the question shows, it is adopted and not written, as the build and the sync answer it. A
  // European 300's record states its own, 79, written.
  assert.equal(adoptionAnswer({ skin: 78 }).write, true);
  const us = adoptionAnswer({ skin: 78, firmware: '1.4.0' });
  assert.deepEqual([us.model, us.adopt, us.write, us.reason], ['Harmony 300', true, false, 'sync-not-built']);
  assert.match(us.message ?? '', /US printing/);
  assert.doesNotMatch(us.message ?? '', /HARMONY_|\bnode\b|\.ts\b/);
  assert.equal(capabilitiesOf(78)?.builds ?? false, false);
  assert.equal(syncIsBuilt({ name: 'Harmony 300', skin: 78 }), false);
  assert.equal(syncIsBuilt({ name: 'Harmony 300', skin: 79 }), true);
  const unread = adoptionAnswer({ skin: 104, firmware: '1.5.0' });
  assert.deepEqual([unread.adopt, unread.write, unread.reason], [true, false, 'build-not-read']);
  assert.equal(adoptionAnswer({ skin: 104, firmware: '1.4.0' }).write, true);
});
