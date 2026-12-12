/**
 * **Setting a running remote's clock and reading it back**, `setClock`, against a pretend Harmony One or Harmony 600,
 * 650, 665 or 700 whose data memory write goes through the real rail, and the clock read as a time, `oneClockTime`.
 *
 * What the set has to hold, each a test below:
 *
 * * **the seven bytes are written so the remote's tick cannot carry into them**: the second to 0 first, the year down
 *   to the minute, the second last, every byte the field the configuration's own clock record would hold for that
 *   time, and the clock read back as the time written;
 * * **a clock that does not take the write stops the set**, and one the remote's tick moved on a second is still set;
 * * **the clock is read where each build keeps it**: the Harmony One's 3.4 at `0x108`, the 0.2 builds at `0xE10`, the
 *   650's 0.4, the 665's 0.5 and the 700's 2.8 at `0x900`;
 * * **the Harmony 600 family is set as the One is**, at the address its build keeps the clock;
 * * **two doors, each judged before anything is written**: a bench unit not on the list, and an adoption record of a
 *   model not on it, of a build nobody read or with an identity that tells no unit apart, are refused before anything
 *   is opened; a remote of another model, one in safe mode, a build whose address nobody read and a unit that is not
 *   the record's are refused with nothing written;
 * * **a dry run writes nothing**, and with the flag shut the rail refuses the first write itself;
 * * **the clock reads as a time** whatever its weekday, and refuses bytes that are no time.
 *
 * The runs that commit take a process of their own with the write flag, since the rail reads it once as `rails.ts`
 * loads, and refuse `node-hid` there, `clock-run.ts`; the rest run here with the flag shut.
 *
 * **What is not claimed.** That a remote keeps the clock written across a start, which on the Harmony One and the
 * later builds of the Harmony 600 family rests on the firmware's guard over the variables it seeds and on the 0.2
 * builds is measured not to hold; no remote has shown a clock set this way yet.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { parse, recipe, type Recipe } from '@freeharmony-sdk/config/node';

import { oneClockTime, readConfig, readOneLiveSettings } from '../../src/index.ts';
import { CLOCK_MODELS, CLOCK_UNITS, clockFields, pretendReader, pretendRemote } from '../../src/write.ts';
import { RAM_FLAGS, runClock, type ClockRun, type ClockScenario } from './clock-run.ts';
import { standInEnvironment } from './no-hardware.ts';

/** The pretend remote's calls that change it. */
const writes = (run: ClockRun): string[] => run.calls.filter((call) => call.startsWith('writeRam'));

/** The addresses the pretend remote was asked to read. */
const reads = (run: ClockRun): string[] => run.calls.filter((call) => call.startsWith('readRam'));

/** One run in a process of its own with the write flag set; the remote is the pretend one. */
function withFlag(scenario: ClockScenario): ClockRun {

  const script = fileURLToPath(new URL('./clock-run.ts', import.meta.url));
  const out = execFileSync(process.execPath, [script], {
    input: JSON.stringify(scenario),
    env: standInEnvironment(RAM_FLAGS),
    encoding: 'utf8',
  });

  return JSON.parse(out) as ClockRun;

}

/** The seven reads of a clock from its first address. */
function clockReads(first: number): string[] {
  return Array.from({ length: 7 }, (_, k) => `readRam 0x${(first + k).toString(16)}`);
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
    const fields = clockFields(new Date(2026, 11, 31, 23, 59, 58));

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

  it('reads the clock where each build of the Harmony 600 family keeps it', async () => {

    const builds = [
      { unit: 'h600', firmware: 0x02, first: 0xe10 },
      { unit: 'h650', firmware: 0x02, first: 0xe10 },
      { unit: 'h650', firmware: 0x04, first: 0x900 },
      { unit: 'h665', firmware: 0x05, first: 0x900 },
      { unit: 'h700', firmware: 0x28, first: 0x900 },
    ];

    for (const build of builds) {

      const run = await runClock({
        unit: build.unit,
        architecture: 14,
        firmware: build.firmware,
        commit: false,
      });

      assert.equal(run.result?.outcome, 'dry run', build.unit);
      assert.equal(run.result?.before, '2026-01-01T00:00:00', build.unit);
      assert.deepEqual(reads(run), clockReads(build.first), build.unit);
      assert.deepEqual(writes(run), [], build.unit);

    }

  });

  it('sets a Harmony 600 family remote where its build keeps the clock, in the same order', () => {

    // The Harmony 650's 0.4 keeps its clock at 0x900, and its firmware stores a data memory write as the One's does.
    const run = withFlag({
      unit: 'h650',
      architecture: 14,
      firmware: 0x04,
    });

    assert.equal(run.outcome, 'done');
    assert.equal(run.result?.outcome, 'set');
    assert.equal(run.result?.readBack, '2026-12-12T14:30:59');
    assert.deepEqual(writes(run), [
      'writeRam 0x900 0',
      'writeRam 0x906 26',
      'writeRam 0x905 11',
      'writeRam 0x904 6',
      'writeRam 0x903 11',
      'writeRam 0x902 14',
      'writeRam 0x901 30',
      'writeRam 0x900 59',
    ]);

  });

  it('refuses a unit that is not on the list before anything is opened', () => {

    assert.deepEqual(Object.keys(CLOCK_UNITS), ['one_spare', 'h600', 'h650', 'h665', 'h700']);

    for (const unit of ['h885_a', 'one_everyday', 'constructor']) {

      const run = withFlag({ unit });

      assert.match(run.outcome, new RegExp(`^refused: ${unit} is not a unit whose clock may be set`));
      assert.deepEqual(run.calls, []);

    }

  });

  it('refuses a remote of another model, one in safe mode and a build nobody read after the version, with nothing written', () => {

    const other = withFlag({ architecture: 14, firmware: 0x02 });
    const safe = withFlag({ softwareType: 4 });
    const unread = withFlag({ firmware: 0x33 });
    // A Harmony 700 build of no image, whose clock address nobody read.
    const older = withFlag({
      unit: 'h700',
      architecture: 14,
      firmware: 0x27,
    });

    assert.match(other.outcome, /^refused: the remote reports architecture 14, and the spare Harmony One reports 12/);
    assert.match(safe.outcome, /^refused: the remote is in safe mode/);
    assert.match(unread.outcome, /^refused: the remote runs firmware 3\.3/);
    assert.match(older.outcome, /^refused: the remote runs firmware 2\.7, and where it keeps its clock is read in 0\.2, 2\.5, 0\.4, 0\.5, 2\.8 only/);

    for (const run of [other, safe, unread, older]) assert.deepEqual(run.calls, ['open', 'getVersion', 'close']);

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

describe('the clock set through an adoption record', () => {

  it('sets a person\'s own Harmony One as it sets the spare, checked against the record\'s identity', () => {

    const run = withFlag({ adopted: { model: 'Harmony One', firmware: '3.4' } });

    assert.equal(run.result?.outcome, 'set');
    assert.equal(run.result?.readBack, '2026-12-12T14:30:59');
    assert.equal(writes(run).length, 8);
    assert.ok(run.lines.includes('unit: the remote is the adopted Harmony One, by its identity block'));

  });

  it('names the models of the Harmony One and the Harmony 600 family, each with the architecture it reports', () => {

    const models = Object.entries(CLOCK_MODELS).map(([model, facts]) => `${model} ${facts.architecture}`);

    assert.deepEqual(models, [
      'Harmony One 12',
      'Harmony 600 14',
      'Harmony 650 14',
      'Harmony 665 14',
      'Harmony 700 14',
    ]);

  });

  it('refuses before anything is opened a model not on the list, a build nobody read and an identity of filler', () => {

    const model = withFlag({ adopted: { model: 'Harmony 885', firmware: '4.4' } });
    const build = withFlag({ adopted: { model: 'Harmony 700', firmware: '2.7' } });
    const filler = withFlag({ adopted: { model: 'Harmony One', firmware: '3.4', unit: 0 } });

    assert.match(model.outcome, /^refused: a Harmony 885 is not a model whose clock this sets/);
    assert.match(build.outcome, /^refused: the record says the Harmony 700 runs firmware 2\.7/);
    assert.match(filler.outcome, /^refused: the record's unit identity carries no per unit value/);

    for (const run of [model, build, filler]) assert.deepEqual(run.calls, []);

  });

  it('refuses a remote on the cable that is not the record\'s unit, or not its model, with nothing read of the clock', () => {

    const unit = withFlag({ adopted: { model: 'Harmony One', firmware: '3.4', unit: 2 } });
    // A record of a Harmony 650 with a Harmony One on the cable.
    const model = withFlag({ adopted: { model: 'Harmony 650', firmware: '0.4' } });

    assert.match(unit.outcome, /^refused: /);
    assert.deepEqual(unit.calls, ['open', 'getVersion', 'readUnitIdentity', 'close']);
    assert.match(model.outcome, /^refused: the remote reports architecture 12, and the adopted Harmony 650 reports 14/);
    assert.deepEqual(model.calls, ['open', 'getVersion', 'close']);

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
