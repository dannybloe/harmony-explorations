/**
 * The bench script that learns one code, `bin/learn-code.ts`, run against the fake learner of `learner.ts` and a lab
 * folder of its own, never against a remote.
 *
 * What it holds: a dry run reads and files a journal and nothing else; a committed run on the transport `openHarmony`
 * returns is refused at the start and the remote never enters a session, since nothing authorises the session's two
 * reports; a label the library does not name opens nothing; and a committed run against the fake learner, which no
 * guard stands in front of, files the session's reports as they came and the capture, the code the fake was given.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { learnAndFile } from '../../bin/learn-code.ts';
import { guardMutations } from '../../src/internal.ts';
import {
  EDGES,
  FIRST_CYCLE,
  NEC,
  QUICK,
  UNIT,
  learner,
  reportsOf,
  streamOf,
} from './learner.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const SCRIPT = join(here, '..', '..', 'bin', 'learn-code.ts');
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

  assert.match(usage, /^usage: node packages\/usb\/bin\/learn-code\.ts --unit <label> \[--wait <seconds>\]/);
  assert.match(usage, /--commit/);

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
    assert.ok(lines.some((line) => line.startsWith('a learn sends 70')));
    assert.deepEqual(log.filter((line) => line !== 'read'), ['version']);

  });

});

test('a committed run on the transport openHarmony returns is refused at the start, and the remote is never in a session', async () => {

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

    assert.match(filed.refusal ?? '', /^the transport refused the start/);
    assert.equal(filed.record, undefined);
    assert.ok(!log.includes('start'));

  });

});

test('a label the library does not name is refused before anything opens', async () => {

  await inALab(async (lab) => {

    let opened = 0;
    const filed = await learnAndFile({
      unit: 'h700',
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

    assert.match(filed.refusal ?? '', /^h700 is not a unit a learn may be run on/);
    assert.equal(opened, 0);
    assert.match(readFileSync(filed.journal, 'utf8'), /refused: h700/);

  });

});

test('a committed run against the fake learner files the reports as they came and the capture of the code it heard', async () => {

  await inALab(async (lab) => {

    const heard = reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 70_000), [2, 9]);
    const { transport, log } = learner({ heard });
    const filed = await learnAndFile({
      unit: 'h650',
      permittedUnit: UNIT,
      open: async () => transport,
      commit: true,
      lab,
      at: AT,
      session: QUICK,
      print: () => {},
    });

    assert.equal(filed.refusal, undefined);
    assert.equal(filed.record, join(lab, 'reads', '20260102T030405Z-h650-learn.json'));
    assert.deepEqual(log.filter((line) => line !== 'read'), ['version', 'version', 'start', 'stop']);

    const record = JSON.parse(readFileSync(filed.record, 'utf8')) as {
      ending: string;
      reports: string[];
      capture: { carrierHz: number; durations: number[] };
    };

    assert.equal(record.ending, 'heard');
    // Every report the session read, the stop's answer last.
    assert.equal(record.reports.length, heard.length + 1);
    assert.match(record.reports.at(-1) ?? '', /^f0 70 /);
    assert.equal(record.capture.carrierHz, 37999);
    assert.deepEqual(record.capture.durations, NEC);

  });

});
