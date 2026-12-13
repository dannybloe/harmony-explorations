/**
 * **Clearing every delay a Harmony 600, 650, 665 or 700 saved for itself**, `clearSavedDelays`, against a pretend
 * remote whose settings write goes through the real rail and whose store appends as the firmware does.
 *
 * What the clear has to hold, each a test below:
 *
 * * **every slot is emptied**, in runs the rail takes, each read back as predicted, and the store holds no delay at
 *   the end; a remote that appends otherwise stops the clear at that run;
 * * **the way back exists before the first write**: the store as found reaches `keepBackup` first, and a keeper that
 *   fails stops the clear with nothing sent;
 * * **the whole plan is judged before anything is sent**: a store without room for every record, a slot the build's
 *   write may not name, a build whose tables nobody read and a remote of another platform are refused with nothing
 *   sent, and so is a unit that is not the record's;
 * * **a dry run sends nothing**, and with the flags shut the rail refuses the first run itself;
 * * **a person's own remote is cleared through its adoption record** as a bench unit is, and a record of a model not
 *   on the list, of a build whose settings write nobody read or with an identity of filler opens nothing, while a
 *   remote on the cable that is not the record's unit is refused with nothing sent.
 *
 * The runs that commit take a process of their own with the two settings flags, since the rail reads them once as
 * `rails.ts` loads, and refuse `node-hid` there, `clear-delays-run.ts`; the rest run here with the flags shut.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { SAVED_DELAYS_CLEAR_MODELS, SAVED_DELAYS_CLEAR_UNITS } from '../../src/write.ts';
import {
  runClear,
  type ClearRun,
  type ClearScenario,
  type SavedDelay,
} from './clear-delays-run.ts';
import { SETTINGS_FLAGS, standInEnvironment } from './no-hardware.ts';

/** The pretend remote's calls that change it. */
const writes = (run: ClearRun): string[] => run.calls.filter((call) => call.startsWith('writeSettings'));

/** One run in a process of its own with the two settings flags set; the remote is the pretend one. */
function withFlags(scenario: ClearScenario): ClearRun {

  const script = fileURLToPath(new URL('./clear-delays-run.ts', import.meta.url));
  const out = execFileSync(process.execPath, [script], {
    input: JSON.stringify(scenario),
    env: standInEnvironment(SETTINGS_FLAGS),
    encoding: 'utf8',
  });

  return JSON.parse(out) as ClearRun;

}

/** Three delays on a 2.8 store: two power on delays and one between devices. */
const THREE: readonly SavedDelay[] = [
  {
    table: 'power on',
    slot: 0,
    key: 10001,
    value: 60,
  },
  {
    table: 'power on',
    slot: 3,
    key: 10004,
    value: 25,
  },
  {
    table: 'inter device',
    slot: 1,
    key: 10002,
    value: 10,
  },
];

describe('the saved delays cleared', () => {

  it('empties every slot in two runs, each read back as predicted, with the store kept first', () => {

    const run = withFlags({ saved: THREE });

    assert.equal(run.outcome, 'done');
    assert.equal(run.result?.outcome, 'cleared');
    assert.equal(run.result?.found.length, 3);
    assert.deepEqual(run.left, []);
    assert.equal(run.keptAsFound, true);

    // Twelve records, eight and then four, the keeper before the first.
    assert.deepEqual(
      run.calls.filter((call) => call === 'keepBackup' || call.startsWith('writeSettings')),
      ['keepBackup', 'writeSettings 8', 'writeSettings 4'],
    );
    assert.ok(run.lines.includes('cleared: the store holds no delay'));

  });

  // A device whose power on delay and delay between devices were both changed with Help held, as a Harmony 600 on 0.2
  // was found holding them before a reset: one key, slot 0 of each table, both cleared in one run.
  it('empties a power on and an inter device delay of one device on 0.2, slot 0 of each table, in one run', () => {

    const run = withFlags({
      firmware: 0x02,
      saved: [
        {
          table: 'power on',
          slot: 0,
          key: 2,
          value: 50,
        },
        {
          table: 'inter device',
          slot: 0,
          key: 2,
          value: 5,
        },
      ],
    });

    assert.equal(run.outcome, 'done');
    assert.equal(run.result?.outcome, 'cleared');
    assert.equal(run.result?.found.length, 2);
    assert.deepEqual(run.left, []);
    assert.equal(run.keptAsFound, true);
    assert.deepEqual(
      run.calls.filter((call) => call === 'keepBackup' || call.startsWith('writeSettings')),
      ['keepBackup', 'writeSettings 8'],
    );

  });

  it('says there is nothing to clear on a store with no delay, and sends nothing', () => {

    const run = withFlags({});

    assert.equal(run.result?.outcome, 'nothing saved');
    assert.deepEqual(writes(run), []);
    assert.equal(run.calls.includes('keepBackup'), false);

  });

  it('stops at the run whose store reads back otherwise than predicted', () => {

    const run = withFlags({
      saved: THREE,
      misbehaves: true,
    });

    assert.match(run.outcome, /^stopped: run 2 of 2 stopped after 4 of 4 writes: the store read back differs/);
    assert.deepEqual(writes(run), ['writeSettings 8', 'writeSettings 4']);

  });

  it('stops with nothing sent when the backup cannot be kept', () => {

    const run = withFlags({
      saved: THREE,
      keeperFails: true,
    });

    assert.match(run.outcome, /^refused: the backup could not be kept: the disk is full/);
    assert.deepEqual(writes(run), []);

  });

});

describe('the plan judged before anything is sent', () => {

  it('refuses a store without room for every record the clear appends', () => {

    // 510 records fit in a block after its header; 498 of setting 0x80 and the three delays' 12 fill it.
    const run = withFlags({
      saved: THREE,
      filler: 498,
    });

    assert.match(run.outcome, /^refused: the store has no room to clear every slot/);
    assert.deepEqual(writes(run), []);
    assert.equal(run.left.length, 3);

  });

  it('refuses a slot the build\'s write may not name, the 0.2 builds\' sixth', () => {

    const run = withFlags({
      firmware: 0x02,
      saved: [{
        table: 'power on',
        slot: 5,
        key: 10006,
        value: 30,
      }],
    });

    assert.match(run.outcome, /^refused: power on slot 5, key 10006, 3 s is past the 5 slots a write may name on firmware 0\.2/);
    assert.deepEqual(writes(run), []);

  });

  it('refuses a build whose tables nobody read, the Harmony 700\'s 2.5', () => {

    const run = withFlags({
      firmware: 0x25,
      saved: THREE,
    });

    assert.match(run.outcome, /^refused: the saved delays' tables are read on firmware/);
    assert.deepEqual(writes(run), []);

  });

  it('refuses a remote of another platform, which keeps no saved delays', () => {

    const run = withFlags({ architecture: 12 });

    assert.match(run.outcome, /^refused: the remote reports architecture 12, which keeps no saved delays/);
    assert.deepEqual(writes(run), []);

  });

  it('refuses a remote that is not the recorded unit', () => {

    const run = withFlags({
      saved: THREE,
      onCable: 2,
    });

    assert.match(run.outcome, /^refused: .*not the unit/);
    assert.deepEqual(writes(run), []);

  });

});

describe('with the flags shut, as the library ships', () => {

  it('a dry run reads the remote and sends nothing', async () => {

    const run = await runClear({
      saved: THREE,
      commit: false,
    });

    assert.equal(run.result?.outcome, 'dry run');
    assert.deepEqual(writes(run), []);
    assert.equal(run.calls.includes('keepBackup'), false);
    assert.ok(run.lines.includes('plan: 12 records in 2 runs, 497 free in the store'));

  });

  it('a commit keeps the backup and is then refused by the settings rail, with nothing written', async () => {

    const run = await runClear({ saved: THREE });

    assert.match(run.outcome, /^rail: writing is disabled/);
    assert.deepEqual(writes(run), []);
    assert.equal(run.left.length, 3);

  });

  it('a label off the list opens nothing', async () => {

    const run = await runClear({ unit: 'oneprod' });

    assert.match(run.outcome, /^refused: oneprod is not a unit whose saved delays may be cleared/);
    assert.deepEqual(run.calls, []);

  });

  it('a commit that gives no keeper is refused before the remote is opened', async () => {

    const run = await runClear({ noKeeper: true });

    assert.match(run.outcome, /^refused: a commit needs keepBackup/);
    assert.deepEqual(run.calls, []);

  });

  it('the units are the Harmony 600, 650, 665 and 700 and no others', () => {
    assert.deepEqual([...SAVED_DELAYS_CLEAR_UNITS], ['h600', 'h650', 'h665', 'h700']);
  });

});

describe('the saved delays cleared through an adoption record', () => {

  it('clears a person\'s own Harmony 700 as it clears the bench unit, checked against the record\'s identity', () => {

    const run = withFlags({
      saved: THREE,
      adopted: { model: 'Harmony 700', firmware: '2.8' },
    });

    assert.equal(run.outcome, 'done');
    assert.equal(run.result?.outcome, 'cleared');
    assert.deepEqual(run.left, []);
    assert.equal(run.keptAsFound, true);
    assert.ok(run.lines.includes('unit: the remote is the adopted Harmony 700, by its identity block'));

  });

  it('clears a person\'s own Harmony 600 on 0.2, in the shape of its six slot tables', () => {

    const run = withFlags({
      firmware: 0x02,
      saved: [{
        table: 'power on',
        slot: 1,
        key: 4,
        value: 45,
      }],
      adopted: { model: 'Harmony 600', firmware: '0.2' },
    });

    assert.equal(run.result?.outcome, 'cleared');
    assert.deepEqual(writes(run), ['writeSettings 4']);

  });

  it('names the Harmony 600, 650, 665 and 700', () => {
    assert.deepEqual([...SAVED_DELAYS_CLEAR_MODELS], ['Harmony 600', 'Harmony 650', 'Harmony 665', 'Harmony 700']);
  });

  it('refuses before anything is opened a model not on the list, a build nobody read and an identity of filler', () => {

    const model = withFlags({ adopted: { model: 'Harmony One', firmware: '3.4' } });
    // The Harmony 700's 2.5, whose settings write is not read.
    const build = withFlags({ adopted: { model: 'Harmony 700', firmware: '2.5' } });
    const filler = withFlags({ adopted: { model: 'Harmony 650', firmware: '0.4', unit: 0 } });

    assert.match(model.outcome, /^refused: a Harmony One is not a model whose saved delays this clears/);
    assert.match(build.outcome, /^refused: the record says the Harmony 700 runs firmware 2\.5, and the settings write is read on/);
    assert.match(filler.outcome, /^refused: the record's unit identity carries no per unit value/);

    for (const run of [model, build, filler]) assert.deepEqual(run.calls, []);

  });

  it('refuses a remote on the cable that is not the record\'s unit, with nothing sent', () => {

    const run = withFlags({
      saved: THREE,
      adopted: {
        model: 'Harmony 700',
        firmware: '2.8',
        unit: 2,
      },
    });

    assert.match(run.outcome, /^refused: .*not the unit/);
    assert.deepEqual(writes(run), []);
    assert.equal(run.calls.includes('readSettingsStore'), false);

  });

  it('a dry run through the record lists what is saved and sends nothing, the flags shut', async () => {

    const run = await runClear({
      saved: THREE,
      commit: false,
      adopted: { model: 'Harmony 665', firmware: '0.5' },
    });

    assert.equal(run.result?.outcome, 'dry run');
    assert.equal(run.result?.found.length, 3);
    assert.deepEqual(writes(run), []);

  });

});
