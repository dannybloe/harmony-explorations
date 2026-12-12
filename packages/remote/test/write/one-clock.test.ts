/**
 * **Setting a running Harmony One's clock and reading it back**, `setOneClock`, against a pretend Harmony One whose
 * data memory write goes through the real rail, and the clock read as a time, `oneClockTime`.
 *
 * What the set has to hold, each a test below:
 *
 * * **the seven bytes are written so the remote's tick cannot carry into them**: the second to 0 first, the year down
 *   to the minute, the second last, every byte the field the configuration's own clock record would hold for that
 *   time, and the clock read back as the time written;
 * * **a clock that does not take the write stops the set**, and one the remote's tick moved on a second is still set;
 * * **everything is judged before anything is written**: a unit not on the list, a remote of another model, one in
 *   safe mode, a build whose addresses nobody read and a unit that is not the record's are refused with nothing
 *   written;
 * * **a dry run writes nothing**, and with the flag shut the rail refuses the first write itself;
 * * **the clock reads as a time** whatever its weekday, and refuses bytes that are no time.
 *
 * The runs that commit take a process of their own with the write flag, since the rail reads it once as `rails.ts`
 * loads, and refuse `node-hid` there, `one-clock-run.ts`; the rest run here with the flag shut.
 *
 * **What is not claimed.** That a Harmony One keeps the clock written: the firmware's guard over the variables it seeds
 * at a start covers state variable 18 up and not the clock, `archive/findings.md`, which no remote has shown yet.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { parse, recipe, type Recipe } from '@freeharmony-sdk/config/node';

import { oneClockTime, readConfig, readOneLiveSettings } from '../../src/index.ts';
import { ONE_CLOCK_UNITS, oneClockFields, pretendReader, pretendRemote } from '../../src/write.ts';
import { RAM_FLAGS, runClock, type ClockRun, type ClockScenario } from './one-clock-run.ts';
import { standInEnvironment } from './no-hardware.ts';

/** The pretend remote's calls that change it. */
const writes = (run: ClockRun): string[] => run.calls.filter((call) => call.startsWith('writeRam'));

/** One run in a process of its own with the write flag set; the remote is the pretend one. */
function withFlag(scenario: ClockScenario): ClockRun {

  const script = fileURLToPath(new URL('./one-clock-run.ts', import.meta.url));
  const out = execFileSync(process.execPath, [script], {
    input: JSON.stringify(scenario),
    env: standInEnvironment(RAM_FLAGS),
    encoding: 'utf8',
  });

  return JSON.parse(out) as ClockRun;

}

describe('the clock set', () => {

  it('writes the second to 0 first, then the year down to the minute, then the second, and reads the time back', () => {

    // Saturday 12 December 2026, 14:30:59: the day counted from 0 and the weekday from Sunday.
    const run = withFlag({});

    assert.equal(run.outcome, 'done');
    assert.equal(run.result?.outcome, 'set');
    assert.equal(run.result?.before, '2026-01-01T00:00:00');
    assert.equal(run.result?.written, '2026-12-12T14:30:59');
    assert.equal(run.result?.readBack, '2026-12-12T14:30:59');
    assert.deepEqual(run.clock, [59, 30, 14, 11, 6, 11, 26]);
    assert.deepEqual(writes(run), [
      'writeRam 0x108 0',
      'writeRam 0x10e 26',
      'writeRam 0x10d 11',
      'writeRam 0x10c 6',
      'writeRam 0x10b 11',
      'writeRam 0x10a 14',
      'writeRam 0x109 30',
      'writeRam 0x108 59',
    ]);
    assert.equal(run.calls.at(-1), 'close');

  });

  it('writes the bytes the configuration\'s own clock record holds for the same time', () => {

    // The last day of a 31 day month is stored as 30, which is the firmware's own last index.
    const fields = oneClockFields(new Date(2026, 11, 31, 23, 59, 58));

    assert.deepEqual([...fields], [58, 59, 23, 30, 4, 11, 26]);

  });

  it('is set where the remote\'s own tick moved the second on once the writes were done', () => {

    const run = withFlag({
      now: [2026, 11, 12, 14, 30, 10],
      ticksAfter: 8,
    });

    assert.equal(run.result?.outcome, 'set');
    assert.equal(run.result?.readBack, '2026-12-12T14:30:11');

  });

  it('stops where the clock does not read back as written', () => {

    const run = withFlag({ ignoresWrites: true });

    assert.match(run.outcome, /^stopped: the clock reads back 2026-01-01T00:00:00 after 2026-12-12T14:30:59 was written/);
    assert.equal(writes(run).length, 8);

  });

  it('refuses a unit that is not on the list before anything is opened', () => {

    assert.deepEqual([...ONE_CLOCK_UNITS], ['one_spare']);

    const run = withFlag({ unit: 'h650' });

    assert.match(run.outcome, /^refused: h650 is not a unit whose clock may be set/);
    assert.deepEqual(run.calls, []);

  });

  it('refuses a remote of another model, one in safe mode and a build nobody read after the version, with nothing written', () => {

    const other = withFlag({ architecture: 14, firmware: 0x02 });
    const safe = withFlag({ softwareType: 4 });
    const unread = withFlag({ firmware: 0x33 });

    assert.match(other.outcome, /^refused: the remote reports architecture 14/);
    assert.match(safe.outcome, /^refused: the remote is in safe mode/);
    assert.match(unread.outcome, /^refused: the remote runs firmware 3\.3/);

    for (const run of [other, safe, unread]) assert.deepEqual(run.calls, ['open', 'getVersion', 'close']);

  });

  it('refuses a unit that is not the record\'s by its identity block, with no clock read and nothing written', () => {

    const run = withFlag({ onCable: 2 });

    assert.match(run.outcome, /^refused: /);
    assert.deepEqual(run.calls, ['open', 'getVersion', 'readUnitIdentity', 'close']);

  });

  it('reads the clock and writes nothing in a dry run', async () => {

    const run = await runClock({ commit: false });

    assert.equal(run.result?.outcome, 'dry run');
    assert.equal(run.result?.before, '2026-01-01T00:00:00');
    assert.deepEqual(writes(run), []);
    assert.ok(run.lines.some((line) => line.includes('a commit would write 2026-12-12T14:30:59')));

  });

  it('the control: with the write flag shut the rail refuses the first write', async () => {

    const run = await runClock({});

    assert.match(run.outcome, /^rail: writing is disabled/);
    assert.deepEqual(writes(run), []);
    assert.deepEqual(run.clock, [0, 0, 0, 0, 4, 0, 26]);

  });

});

describe('the clock read as a time', () => {

  it('reads the seven bytes whatever the weekday, since the firmware\'s step of the date is not read to move it', () => {

    assert.equal(oneClockTime([59, 30, 14, 11, 6, 11, 26]), '2026-12-12T14:30:59');
    assert.equal(oneClockTime([0, 0, 0, 0, 0, 0, 26]), '2026-01-01T00:00:00');

  });

  it('gives no time for bytes that are none: a month past December, a day past its month\'s last, a short read', () => {

    assert.equal(oneClockTime([0, 0, 0, 0, 0, 12, 26]), undefined);
    // 29 February 2027, a year the firmware's own test does not call leap.
    assert.equal(oneClockTime([0, 0, 0, 28, 1, 1, 27]), undefined);
    assert.equal(oneClockTime([0, 0, 0, 0, 0, 0]), undefined);

  });

  it('is what a read of a running Harmony One\'s settings gives back as its time', async () => {

    const file = new URL('../../../config/test/references/one-empty.json', import.meta.url);
    const document = recipe.open(JSON.parse(readFileSync(file, 'utf8')) as Recipe);
    const { reader, profile } = pretendReader(pretendRemote({ model: { name: 'Harmony One', skin: 54 }, holds: document }));
    const held = parse((await readConfig(reader, profile)).bytes);
    const live = await readOneLiveSettings(reader, held);

    assert.equal(live.time, '2026-01-01T00:00:00');

  });

});
