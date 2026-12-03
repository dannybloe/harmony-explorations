/**
 * The bench script that learns a code, `bin/learn-code.ts`, and the filing it shares with the learn page, one session
 * with `learnAndFile` and a code from two presses that agree with `learnAgreedAndFile`, run against the test kit's fake
 * learner, `fake-learner.ts`, and a lab folder of its own, never against a remote.
 *
 * What it holds: a dry run reads and files a journal and nothing else; a committed run in the shipped state is refused
 * at the start by the learn rail and the remote never enters a session; a label the library does not name opens
 * nothing; and with both switches set, in a process of its own since the rail reads them when `rails.ts` loads, a
 * committed run through the guarded transport files the session's reports as they came, each with its moment, and the
 * capture, the code the fake was given; and a run whose remote leaves the bus at the stop, as the bench Harmony 650 did,
 * is filed with the moment and what passed before, sends nothing after, and is not thrown. A learn of two agreeing
 * presses files each session as a single learn is filed, with its number, its moments, the moment the remote first
 * reported a flash among them, and its press, and a record of the run naming every session's record and which two
 * agreed.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { guardMutations } from '@freeharmony-sdk/usb/internal';

import { learnAndFile } from '../../src/learnfile.ts';
import {
  EDGES,
  FIRST_CYCLE,
  NEC,
  QUICK,
  UNIT,
  learner,
  reportsOf,
  streamOf,
} from '@freeharmony-sdk/testkit/fake-learner';

const here = fileURLToPath(new URL('.', import.meta.url));
const SCRIPT = join(here, '..', '..', 'bin', 'learn-code.ts');
const RUN = join(here, '..', '..', 'src', 'learnfile.ts');
// The fake and the guard by their files, for the runs in a process of their own, which import them by path.
const FAKE = fileURLToPath(import.meta.resolve('@freeharmony-sdk/testkit/fake-learner')).replaceAll('\\', '/');
const INTERNAL = fileURLToPath(import.meta.resolve('@freeharmony-sdk/usb/internal')).replaceAll('\\', '/');
const AT = new Date('2026-01-02T03:04:05Z');

/** A lab folder of the test's own, removed afterwards whatever happened. */
async function inALab<T>(run: (lab: string) => Promise<T>): Promise<T> {

  const lab = mkdtempSync(join(tmpdir(), 'learn-code-'));

  try {
    return await run(lab);
  } finally {
    rmSync(lab, { recursive: true, force: true });
  }

}

test('the script answers --help with its usage, and runs nothing', () => {

  const usage = execFileSync(process.execPath, [SCRIPT, '--help'], { encoding: 'utf8' });

  assert.match(usage, /^usage: node packages\/bench\/bin\/learn-code\.ts --unit <label> \[--wait <seconds>\]/);
  assert.match(usage, /--commit \[--once\]/);

});

test('a dry run reads the remote, files its journal and nothing else, and sends nothing that is not a read', async () => {

  await inALab(async (lab) => {

    const { transport, log } = learner();
    const lines: string[] = [];
    const filed = await learnAndFile({
      unit: 'h650',
      permittedUnit: UNIT,
      open: async () => guardMutations(transport),
      commit: false,
      lab,
      at: AT,
      print: (line) => lines.push(line),
    });

    assert.equal(filed.record, undefined);
    assert.equal(filed.refusal, undefined);
    assert.deepEqual(readdirSync(join(lab, 'reads')), ['20260102T030405Z-h650-learn-journal.txt']);
    assert.equal(readFileSync(filed.journal, 'utf8'), `${lines.join('\n')}\n`);
    assert.ok(lines.some((line) => line.startsWith('a learn sends a3 0a 07 00 and reads f0 a0, then sends 70')));
    assert.deepEqual(log.filter((line) => line !== 'read'), ['version']);

  });

});

test('a committed run in the shipped state is refused at the start by the learn rail, and the remote is never in a session', async () => {

  await inALab(async (lab) => {

    const { transport, log } = learner({ heard: reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0)) });
    const filed = await learnAndFile({
      unit: 'h650',
      permittedUnit: UNIT,
      open: async () => guardMutations(transport),
      commit: true,
      lab,
      at: AT,
      session: QUICK,
      print: () => {},
    });

    assert.match(filed.refusal ?? '', /^the learn rail refused the start, so the remote never entered a session: writing is disabled/);
    assert.equal(filed.record, undefined);
    assert.ok(!log.includes('start'));

  });

});

test('a label the library does not name is refused before anything opens', async () => {

  await inALab(async (lab) => {

    let opened = 0;
    // A bench unit the learn does not name, a write target of another platform.
    const filed = await learnAndFile({
      unit: 'h885_a',
      permittedUnit: UNIT,
      open: async () => {
        opened += 1;
        return learner().transport;
      },
      commit: true,
      lab,
      at: AT,
      print: () => {},
    });

    assert.match(filed.refusal ?? '', /^h885_a is not a unit a learn may be run on/);
    assert.equal(opened, 0);
    assert.match(readFileSync(filed.journal, 'utf8'), /refused: h885_a/);

  });

});

test('with both switches set, a committed run through the guarded transport files the reports as they came and the capture of the code it heard', () => {

  const lab = mkdtempSync(join(tmpdir(), 'learn-code-'));

  try {

    const fake = FAKE;
    const internal = INTERNAL;
    const output = execFileSync(
      process.execPath,
      ['--input-type=module', '--eval', `
        import { learnAndFile } from '${RUN.replaceAll('\\', '/')}';
        import * as fake from '${fake}';
        import { guardMutations } from '${internal}';
        // The carrier's three words in the first report, as the firmware appends them and the client reads them.
        const heard = fake.reportsOf(fake.streamOf(fake.FIRST_CYCLE, fake.EDGES, fake.NEC, 70000), [3, 9]);
        const learner = fake.learner({ heard });
        const filed = await learnAndFile({
          unit: 'h650',
          permittedUnit: fake.UNIT,
          open: async () => guardMutations(learner.transport),
          commit: true,
          lab: ${JSON.stringify(lab)},
          at: new Date('2026-01-02T03:04:05Z'),
          session: fake.QUICK,
          print: () => {},
        });
        console.log(JSON.stringify({ filed, log: learner.log.filter((line) => line !== 'read'), reports: heard.length }));
      `],
      { env: { ...process.env, HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, encoding: 'utf8' },
    );

    const { filed, log, reports } = JSON.parse(output) as {
      filed: { record?: string; refusal?: string };
      log: string[];
      reports: number;
    };

    assert.equal(filed.refusal, undefined);
    assert.equal(filed.record, join(lab, 'reads', '20260102T030405Z-h650-learn.json'));
    assert.deepEqual(log, ['version', 'version', 'start learn', 'start', 'stop', 'stop learn']);

    const record = JSON.parse(readFileSync(filed.record, 'utf8')) as {
      ending: string;
      result: string;
      reports: string[];
      reportsAtMs: number[];
      capture: { carrierHz: number; durations: number[] };
    };

    assert.equal(record.ending, 'heard');
    assert.equal(record.result, 'captured');
    // Every report the session read, start learn's answer first, the stop's answer and then stop learn's last, and
    // each one's moment beside it.
    assert.equal(record.reports.length, reports + 3);
    assert.equal(record.reportsAtMs.length, record.reports.length);
    assert.match(record.reports[0] ?? '', /^f0 a0 /);
    assert.match(record.reports.at(-2) ?? '', /^f0 70 /);
    assert.match(record.reports.at(-1) ?? '', /^f0 a0 /);
    assert.equal(record.capture.carrierHz, 37999);
    assert.deepEqual(record.capture.durations, NEC);

  } finally {
    rmSync(lab, { recursive: true, force: true });
  }

});

test('with both switches set, a run whose remote leaves the bus at the stop is filed with the moment, and sends nothing after', () => {

  const lab = mkdtempSync(join(tmpdir(), 'learn-code-'));

  try {

    const fake = FAKE;
    const internal = INTERNAL;
    const output = execFileSync(
      process.execPath,
      ['--input-type=module', '--eval', `
        import { learnAndFile } from '${RUN.replaceAll('\\', '/')}';
        import * as fake from '${fake}';
        import { guardMutations } from '${internal}';
        const heard = fake.reportsOf(fake.streamOf(fake.FIRST_CYCLE, fake.EDGES, fake.NEC, 0));
        const learner = fake.learner({ heard, gone: 'stop' });
        const filed = await learnAndFile({
          unit: 'h650',
          permittedUnit: fake.UNIT,
          open: async () => guardMutations(learner.transport),
          commit: true,
          lab: ${JSON.stringify(lab)},
          at: new Date('2026-01-02T03:04:05Z'),
          session: { ...fake.QUICK, listenMs: 100 },
          print: () => {},
        });
        console.log(JSON.stringify({ filed, log: learner.log.filter((line) => line !== 'read'), reports: heard.length }));
      `],
      { env: { ...process.env, HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, encoding: 'utf8' },
    );

    const { filed, log, reports } = JSON.parse(output) as {
      filed: { record?: string; refusal?: string; journal: string };
      log: string[];
      reports: number;
    };

    // The stop was tried once, met the remote gone, and nothing followed it, stop learn included.
    assert.deepEqual(log, ['version', 'version', 'start learn', 'start', '0x80, off the bus']);
    assert.equal(filed.record, join(lab, 'reads', '20260102T030405Z-h650-learn.json'));
    assert.match(filed.refusal ?? '', /^the connection failed on a write while stopping, \d+ ms into the session and \d+ ms after the last report: Cannot write to hid device: Device is disconnected$/);

    const record = JSON.parse(readFileSync(filed.record!, 'utf8')) as {
      ending: string;
      result: string;
      reports: string[];
      reportsAtMs: number[];
      capture?: unknown;
      disconnect: {
        during: string;
        operation: string;
        atMs: number;
        sinceLastReportMs: number;
        lastSent: string;
        lastRead: string;
        message: string;
      };
    };

    assert.equal(record.ending, 'disconnected');
    assert.equal(record.result, 'disconnected');
    // Start learn's answer and the reports of the session.
    assert.equal(record.reports.length, reports + 1);
    assert.equal(record.reportsAtMs.length, reports + 1);
    assert.match(record.reports[0] ?? '', /^f0 a0 /);
    assert.equal(record.capture, undefined);
    assert.equal(record.disconnect.during, 'stopping');
    assert.equal(record.disconnect.operation, 'write');
    assert.match(record.disconnect.lastSent, /^70 00 /);
    assert.equal(record.disconnect.lastRead, record.reports.at(-1));
    assert.equal(record.disconnect.atMs - record.disconnect.sinceLastReportMs, record.reportsAtMs.at(-1));
    assert.equal(record.disconnect.message, 'Cannot write to hid device: Device is disconnected');

    // The journal says so too, and that the close failed rather than ending the run.
    const journal = readFileSync(filed.journal, 'utf8');
    assert.match(journal, /session: disconnected/);
    assert.match(journal, /nothing more was sent/);
    assert.match(journal, /the close failed/);

  } finally {
    rmSync(lab, { recursive: true, force: true });
  }

});

test('with both switches set, a learn of two agreeing presses files each session and a record of the run naming them and which two agreed', () => {

  const lab = mkdtempSync(join(tmpdir(), 'learn-code-'));

  try {

    const output = execFileSync(
      process.execPath,
      ['--input-type=module', '--eval', `
        import { learnAgreedAndFile } from '${RUN.replaceAll('\\', '/')}';
        import * as fake from '${FAKE}';
        import { guardMutations } from '${INTERNAL}';
        // Nothing heard, then the same code twice, the second with a repeat frame after it.
        const code = fake.reportsOf(fake.streamOf(fake.FIRST_CYCLE, fake.EDGES, fake.NEC, 0));
        const repeated = fake.reportsOf(fake.streamOf(fake.FIRST_CYCLE, fake.EDGES, [...fake.NEC, 40000, 9000, 2250, 560], 0));
        const learner = fake.learner({ heardEach: [[], code, repeated] });
        const filed = await learnAgreedAndFile({
          unit: 'h650',
          permittedUnit: fake.UNIT,
          open: async () => guardMutations(learner.transport),
          commit: true,
          lab: ${JSON.stringify(lab)},
          at: new Date('2026-01-02T03:04:05Z'),
          session: { ...fake.QUICK, listenMs: 20 },
          pressAfterMs: 1,
          print: () => {},
          alongside: () => ({ added: 'by the caller' }),
          // The window each session is handed, with the moment the remote first reported a flash, as the page pairs it.
          alongsideSession: (_result, window) => ({ windowHeardAt: window.heardAt?.toISOString() ?? null }),
        });
        console.log(JSON.stringify({ filed, log: learner.log.filter((line) => line === 'start') }));
      `],
      { env: { ...process.env, HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, encoding: 'utf8' },
    );

    const { filed, log } = JSON.parse(output) as {
      filed: { record?: string; refusal?: string; sessions: string[]; journal: string };
      log: string[];
    };

    assert.equal(log.length, 3);
    assert.equal(filed.refusal, undefined);
    assert.deepEqual(filed.sessions, [1, 2, 3].map((n) => join(lab, 'reads', `20260102T030405Z-h650-learn-${n}.json`)));
    assert.equal(filed.record, join(lab, 'reads', '20260102T030405Z-h650-learn-run.json'));
    assert.deepEqual(readdirSync(join(lab, 'reads')).sort(), [
      '20260102T030405Z-h650-learn-1.json',
      '20260102T030405Z-h650-learn-2.json',
      '20260102T030405Z-h650-learn-3.json',
      '20260102T030405Z-h650-learn-journal.txt',
      '20260102T030405Z-h650-learn-run.json',
    ]);

    const run = JSON.parse(readFileSync(filed.record!, 'utf8')) as Record<string, unknown>;

    assert.equal(run['result'], 'agreed');
    assert.deepEqual(run['agreed'], [1, 2]);
    // The first press, a frame alone, is shorter than the second, a frame and a repeat, and is kept.
    assert.equal(run['kept'], 1);
    assert.equal(run['keptRecord'], '20260102T030405Z-h650-learn-2.json');
    assert.equal(run['added'], 'by the caller');
    assert.deepEqual(run['sessions'], [
      { session: 1, record: '20260102T030405Z-h650-learn-1.json', result: 'nothing-heard' },
      { session: 2, record: '20260102T030405Z-h650-learn-2.json', result: 'captured', press: 1, agreesWith: [] },
      { session: 3, record: '20260102T030405Z-h650-learn-3.json', result: 'captured', press: 2, agreesWith: [1] },
    ]);
    assert.deepEqual((run['capture'] as { durations: number[] }).durations, NEC);

    // Each session as a single learn is filed, with its number, its moments and its press.
    const second = JSON.parse(readFileSync(filed.sessions[1]!, 'utf8')) as Record<string, unknown>;

    assert.equal(second['session'], 2);
    assert.equal(second['press'], 1);
    assert.equal(second['result'], 'captured');
    assert.match(String(second['startedAt']), /^\d{4}-\d\d-\d\dT/);
    assert.ok(Date.parse(String(second['endedAt'])) >= Date.parse(String(second['startedAt'])));
    assert.equal(typeof second['pressNowAt'], 'string');
    assert.equal((second['reports'] as string[]).length, (second['reportsAtMs'] as number[]).length);

    // The moment the remote first reported a flash, absolute as `startedAt` is, inside the session's window, and the
    // same moment in the window the caller was handed; a session that heard nothing has none.
    const heardAt = Date.parse(String(second['heardAt']));

    assert.ok(heardAt >= Date.parse(String(second['startedAt'])) && heardAt <= Date.parse(String(second['endedAt'])));
    assert.equal(second['windowHeardAt'], second['heardAt']);

    const first = JSON.parse(readFileSync(filed.sessions[0]!, 'utf8')) as Record<string, unknown>;

    assert.equal(first['heardAt'], undefined);
    assert.equal(first['windowHeardAt'], null);

    // The journal holds both sessions' lines and the press each asked for.
    const journal = readFileSync(filed.journal, 'utf8');
    assert.match(journal, /session 2, for press 1: Nothing heard, press again: 1 of 2\./);
    assert.match(journal, /presses 1 and 2 agree; press 1 is kept/);

  } finally {
    rmSync(lab, { recursive: true, force: true });
  }

});
