/**
 * `writeConfiguration`, the configuration write for the compiled families as a function an application calls,
 * against `FakeClassicRemote` with the rails real.
 *
 * **What this holds.** The sequence `bin/write-config.ts` ran in its own body before the write went into the library, now the library's:
 * which commands reach the remote and in what order, where each rail refuses relative to them, and that every
 * refusal the script met is met by the function, before anything changes the remote. The fake asserts the real
 * rail behind each command that changes a remote, so a write that gets past the first door here also built a
 * permission the rails accept.
 *
 * **Two halves.** The shipped state, the flags unset, in this process: the dry run and every refusal, the first
 * write door among them. And the writes themselves, each in a process of its own with `HARMONY_ENABLE_WRITES=1`
 * and `HARMONY_FIRST_WRITE=1`, since the rails read the flags once when they load; the remote in that process is
 * the fake and nothing else, `write-config-run.ts`.
 *
 * **Width.** The Harmony One, arch 12, and the Harmony 885, arch 8, the two whose write ends differ most: the
 * 885's drop is required and its install status is read on either side of the erase. The arch 14 lines are driven
 * as a Harmony 650 on its 0.2 and as a Harmony 665 on its own 0.5, the one build of the 665's the writer names; the
 * 600 and 700 run the 650's sequence. The configurations are lab samples, so these skip without the lab; none of
 * this has met a remote, and the bench procedures stay the script's.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { skipUnless } from '@freeharmony-sdk/lab';

import { stoppedAfterErase } from '../../src/stamp.ts';
import { CONFIG_WRITE_MODELS, CONFIG_WRITE_UNITS } from '../../src/write.ts';
import { runWrite, type WriteRun, type WriteScenario } from './write-config-run.ts';
import { proves } from '@freeharmony-sdk/testkit/proof';

const ONE = 'one_spare_20260830';
const H885 = 'h885_a_config';
const H650 = 'h650_panasonic_config';
const H665 = 'h665_asfound_config';

/** The fake's calls that change a remote, which a run in the shipped state must never reach. */
const CHANGES = /^(eraseFlash|writeFlash|invalidateCachedRegions|resetDevice|saveStamped)/;
const changes = (r: WriteRun): string[] => r.calls.filter((c) => CHANGES.test(c));

/** One run in a process of its own with the two write flags set; the remote is the fake. */
function withFlags(scenario: WriteScenario): WriteRun {
  const script = fileURLToPath(new URL('./write-config-run.ts', import.meta.url));
  const out = execFileSync(process.execPath, [script], {
    input: JSON.stringify(scenario),
    env: { ...process.env, HARMONY_ENABLE_WRITES: '1', HARMONY_FIRST_WRITE: '1' },
    encoding: 'utf8',
    maxBuffer: 1 << 26,
  });
  return JSON.parse(out) as WriteRun;
}

describe('the units and models are the library\'s, and hold what the script\'s table held', () => {
  it('holds every unit with the name and the model `write-config.ts`\'s table gave it at 24590a98, the Harmony 665 of decision 56, and no other', () => {
    // Copied by hand from `TARGETS` in `packages/remote/bin/write-config.ts` as it stood at 24590a98, the commit
    // before the write moved into the library, so a change to the list is a change to this test and is visible in its diff.
    // The one unit that table did not hold is the bench Harmony 665, permitted by decision 56.
    assert.deepEqual(CONFIG_WRITE_UNITS, {
      h885_a: { name: 'the Harmony 885 unit A', model: 'Harmony 885' },
      h885_b: { name: 'the Harmony 885 unit B', model: 'Harmony 885' },
      one_spare: { name: 'the spare Harmony One', model: 'Harmony One' },
      h650: { name: 'the Harmony 650', model: 'Harmony 650' },
      h600: { name: 'the Harmony 600', model: 'Harmony 600' },
      h700: { name: 'the Harmony 700', model: 'Harmony 700' },
      h665: { name: 'the Harmony 665', model: 'Harmony 665' },
    });
  });

  it('holds each model\'s architecture, builds, required drop and install status address as that table did, the Harmony 650 on 0.4 as well and the Harmony 665 on its 0.5', () => {
    const drop = 'on the Harmony 885 the cache drop moves every lookup to the built in '
      + 'configuration until the restart, and the firmware runs from the same flash part, so without it the '
      + 'remote can read a block between its erase and its write';
    assert.deepEqual(CONFIG_WRITE_MODELS, {
      'Harmony 885': {
        architecture: 8,
        sequenceReadOn: ['4.4'],
        dropRequired: drop,
        installStatusAt: 0x100,
        logArea: {
          capacity: 15360,
          start: 0x1e0000,
          limit: 0x1fe000,
        },
      },
      'Harmony One': { architecture: 12, sequenceReadOn: ['3.4'], eraseShownOn: [{ firmware: '3.4', flash: '1F:C8' }] },
      'Harmony 650': { architecture: 14, sequenceReadOn: ['0.2', '0.4'], eraseShownOn: [{ firmware: '0.2', flash: '15:1C' }, { firmware: '0.4', flash: '15:1C' }] },
      'Harmony 600': { architecture: 14, sequenceReadOn: ['0.2'], eraseShownOn: [{ firmware: '0.2', flash: '15:1C' }] },
      'Harmony 700': { architecture: 14, sequenceReadOn: ['2.5', '2.8'], eraseShownOn: [{ firmware: '2.8', flash: '15:1C' }] },
      'Harmony 665': { architecture: 14, sequenceReadOn: ['0.5'], eraseShownOn: [{ firmware: '0.5', flash: '15:1C' }] },
    });
  });

  it('the script hands every unit of the list its own region reads, each list from the reads its first write was compared against, read as the script\'s text since a script exports nothing', () => {
    // **Why this is text and the two tests above are values.** The units and the models are the library's and are
    // held above as the objects an application gets. Which lab reads are each unit's own content is the one table
    // the script keeps, `REGIONS` in `bin/write-config.ts`, and a script cannot be imported: it runs on import and
    // would claim a remote. So the table is read as text, and held to the library's list by value where it can be:
    // the labels it names are `CONFIG_WRITE_UNITS`'s keys, in the library's order, each with a list of its own.
    // This stood in the USB package's rehearsal test beside regular expressions over the library's own source,
    // which the two tests above and the refusals below hold by running the library instead.
    const script = readFileSync(
      fileURLToPath(new URL('../../bin/write-config.ts', import.meta.url)),
      'utf8',
    );

    const table = /const REGIONS: Readonly<Record<ConfigWriteUnitLabel, ReadonlySet<string>>> = \{\n([^}]*)\};/.exec(script);

    assert.ok(table, 'the script keeps one table of region reads, typed by the library\'s labels');

    const rows = [...table[1]!.matchAll(/^ {2}(\w+): (\w+),$/gm)].map((row) => ({
      label: row[1]!,
      list: row[2]!,
    }));

    assert.deepEqual(rows.map((row) => row.label), Object.keys(CONFIG_WRITE_UNITS));
    assert.equal(new Set(rows.map((row) => row.list)).size, 7, 'seven units, seven lists, none shared');

    // The names each list opens with, in the order they were added. A write appends the read it leaves behind, so
    // a list is held from its start and never to its end: the start is what a unit's first write was compared
    // against, the read taken straight after its one block went back unchanged, and for the two 885s and the 665
    // the region reads taken before anything was written to them.
    const opens = (list: string): string[] => {

      const body = new RegExp(`const ${list} = new Set(?:<string>)?\\(\\[([^\\]]*)\\]\\);`).exec(script);

      assert.ok(body, `${list} is a set of names written out in the script`);

      // Comment lines between the names say what each read is, so they are dropped before the names are taken.
      return body[1]!
        .split('\n')
        .filter((line) => !line.trimStart().startsWith('//'))
        .flatMap((line) => [...line.matchAll(/'(\w+)'/g)])
        .map((name) => name[1]!)
        .slice(0, 2);

    };

    const opening = Object.fromEntries(rows.map((row) => [row.label, opens(row.list)]));

    assert.deepEqual(
      {
        h600: opening.h600,
        h700: opening.h700,
        h665: opening.h665,
        h885_a: opening.h885_a,
        h885_b: opening.h885_b,
      },
      {
        h600: ['h600_after_rehearsal_region', 'h600_kpn45_region'],
        h700: ['h700_after_rehearsal_region', 'h700_delay90_region'],
        h665: ['h665_config_region', 'h665_combined_on'],
        h885_a: ['h885_a_region', 'h885_a_region_2'],
        h885_b: ['h885_b_region', 'h885_b_region_2'],
      },
    );

    // The 665's list is those two and no third, the one list held to its end: its configuration region before
    // anything was written to it, and the region under our combined bench document.
    assert.match(script, /const H665_DUMPS = new Set<string>\(\['h665_config_region', 'h665_combined_on'\]\);/);
  });

  it('refuses a label outside the list before it stamps, checks or opens anything', skipUnless(ONE), async () => {
    const run = await runWrite({ sample: ONE, architecture: 12, label: 'everyday_one' });
    assert.equal(run.error?.refusal, true, 'a ConfigWriteRefusal, by its class');
    assert.equal(run.error?.stopped, false);
    assert.match(run.error!.message, /^everyday_one is not a unit this may write: the units are the library's, h885_a, h885_b, one_spare, h650, h600, h700, h665\. /);
    assert.equal(run.opened, false);
    assert.deepEqual(run.lines, []);
    // The control: a label on the list with the same everything opens the remote.
    assert.equal((await runWrite({ sample: ONE, architecture: 12, label: 'one_spare' })).opened, true);
  });

  it('refuses a label that names an inherited property rather than a unit', skipUnless(ONE), async () => {
    const run = await runWrite({ sample: ONE, architecture: 12, label: 'constructor' });
    assert.match(run.error?.message ?? '', /^constructor is not a unit this may write/);
    assert.equal(run.opened, false);
  });
});

describe('the shipped state, the flags unset', () => {
  it('a dry run reads the unit and every block it would change, and sends nothing that changes the remote', skipUnless(ONE), async () => {
    const run = await runWrite({ sample: ONE, architecture: 12 });
    assert.equal(run.error, undefined, run.error?.message);
    assert.equal(run.outcome?.outcome, 'dry run');
    assert.equal(run.outcome?.unit, 'the spare Harmony One');
    assert.equal(run.outcome?.firmware, '3.4');
    assert.ok((run.outcome?.blocks.length ?? 0) > 0, 'the stamp changes at least one block');
    assert.deepEqual(changes(run), []);
    assert.deepEqual(run.calls, ['drainLeftovers', 'getVersion', 'readUnitIdentity', 'readFlash', 'close']);
    assert.ok(run.unchanged);
    assert.match(run.lines[0]!, /^stamped 2026-10-07T09:30:15: /);
    assert.ok(run.lines.some((l) => /^every block matches r byte for byte/.test(l)));
    assert.match(run.lines.at(-1)!, /^dry run: nothing was written/);
  });

  it('a commit is refused by the first write door after every read, before the stamp is saved or anything is sent', skipUnless(ONE), async () => {
    const run = await runWrite({ sample: ONE, architecture: 12, commit: true });
    assert.equal(run.error?.rail, true, 'a RailError, by its class');
    assert.match(run.error!.message, /HARMONY_ENABLE_WRITES=1/);
    assert.deepEqual(changes(run), []);
    assert.ok(run.closed, 'the remote is closed after a refusal');
    assert.ok(run.unchanged);
  });

  it('refuses a damaged configuration, a damaged one it would stamp, and a region read too short, before it opens the remote', skipUnless(ONE), async () => {
    const damaged = await runWrite({ sample: ONE, architecture: 12, stamp: 'as-is', configFlip: 0x200 });
    assert.equal(damaged.error?.refusal, true, 'a ConfigWriteRefusal, by its class');
    assert.match(damaged.error!.message, /^x\.bin states checksum 0x[0-9a-f]+ and its bytes give 0x[0-9a-f]+: it is damaged/);
    assert.equal(damaged.opened, false);
    const stamped = await runWrite({ sample: ONE, architecture: 12, configFlip: 0x200 });
    assert.match(stamped.error!.message, /It would also be refused by the remote at boot$/);
    assert.equal(stamped.opened, false);
    const short = await runWrite({ sample: ONE, architecture: 12, regionShort: true });
    assert.match(short.error!.message, /^the config is \d+ bytes and r covers \d+: the dump has to reach/);
    assert.equal(short.opened, false);
    // The control: the same configuration undamaged opens the remote.
    assert.equal((await runWrite({ sample: ONE, architecture: 12, stamp: 'as-is', regionFlip: 0x200 })).opened, true);
  });

  it('chooses the unit by what the remote reports, and refuses before the identity is read when none fits', skipUnless(ONE), async () => {
    const arch = await runWrite({ sample: ONE, architecture: 12, label: 'h650' });
    assert.equal(arch.error?.message, 'architecture 12 has no unit this may write to (14: the Harmony 650)');
    const region = await runWrite({ sample: ONE, architecture: 12, regionName: 'someone-else' });
    assert.match(region.error!.message, /^someone-else is not one of the region reads of an architecture 12 unit \(the spare Harmony One: r\)/);
    for (const run of [arch, region]) {
      assert.deepEqual(run.calls, ['drainLeftovers', 'getVersion', 'close'], 'the version and nothing after it');
    }
  });

  it('refuses a commit on a build whose drop and restart nobody read, and a unit with no record, before reading its identity', skipUnless(ONE), async () => {
    const build = await runWrite({ sample: ONE, architecture: 12, firmware: 0x33, commit: true });
    assert.match(build.error!.message, /^the spare Harmony One reports firmware 3\.3, and the cache drop and the restart this sends have been read in build 3\.4 only/);
    const record = await runWrite({ sample: ONE, architecture: 12, recorded: false });
    assert.match(record.error!.message, /^the records hold no identity for one_spare, .* Its record belongs at units\/one_spare\.txt$/);
    for (const run of [build, record]) assert.ok(!run.calls.includes('readUnitIdentity'));
    // The control: the same build without a commit is a dry run, since only a commit sends the two commands.
    assert.equal((await runWrite({ sample: ONE, architecture: 12, firmware: 0x33 })).outcome?.outcome, 'dry run');
  });

  it('refuses another unit on the cable at its identity block, before any block is read', skipUnless(ONE), async () => {
    proves(63, ['harmony-one'], ['docs/test-notes/harmony-one.md#telling-the-two-ones-apart']);
    proves(63, ['harmony-650'], ['docs/test-notes/harmony-650.md#the-unit']);
    proves(63, ['harmony-700'], ['docs/test-notes/harmony-700.md#what-was-sent-to-the-unit']);
    proves(63, ['harmony-665'], ['docs/test-notes/harmony-665.md#its-configuration-region-read-and-the-first-block-written-back-unchanged']);
    proves(63, ['harmony-885'], ['docs/test-notes/harmony-885.md#7-november-2026-unit-as-whole-flash-and-the-first-write-to-a-harmony-885']);
    const run = await runWrite({ sample: ONE, architecture: 12, onCable: 2 });
    assert.equal(run.error?.rail, true, 'a RailError, by its class');
    assert.deepEqual(run.calls, ['drainLeftovers', 'getVersion', 'readUnitIdentity', 'close']);
  });

  it('refuses a remote that does not hold the region read, before any erase, and says what it found', skipUnless(ONE), async () => {
    const run = await runWrite({ sample: ONE, architecture: 12, remoteHolds: 'other' });
    assert.match(run.error!.message, new RegExp('^the remote differs from the backup it was given, r, at 0x[0-9a-f]+: '
      + "0x[0-9a-f]+ on the remote, 0x[0-9a-f]+ in the backup\\. So the backup is not this unit's current content, "
      + 'what an erase would destroy is not known, and nothing was written\\.$'));
    assert.deepEqual(changes(run), []);
  });

  it('writes nothing when the configuration is the region read, and refuses a control on a remote that does not hold it', skipUnless(ONE), async () => {
    const same = await runWrite({ sample: ONE, architecture: 12, stamp: 'as-is' });
    assert.equal(same.outcome?.outcome, 'nothing to write');
    assert.equal(same.lines.at(-1), 'the config is byte identical to the dump: there is nothing to write');
    const drop = await runWrite({ sample: ONE, architecture: 12, stamp: 'as-is', regionFlip: 0x200, only: 'drop' });
    assert.match(drop.error!.message, /^--drop-only wants a remote that already holds x\.bin, and 1 block\(s\) differ from r/);
  });

  it('on a Harmony 885 refuses the write without the drop before the identity is read', skipUnless(H885), async () => {
    const run = await runWrite({ sample: H885, architecture: 8, invalidate: false });
    assert.match(run.error!.message, /^--no-invalidate is refused for the Harmony 885 unit A: on the Harmony 885 the cache drop/);
    assert.deepEqual(run.calls, ['drainLeftovers', 'getVersion', 'close']);
  });

  it('on a Harmony 885 refuses a configuration whose log area starts elsewhere, before anything is erased, and takes its own', skipUnless(H885), async () => {
    // The remote writes its own flash where this pointer says.
    const moved = await runWrite({ sample: H885, architecture: 8, logAreaStart: 0x0c0000 });
    assert.match(moved.error!.message, /^x\.bin states a log area of 15360 records from 0xc0000 to 0x1fe000, and every configuration of the Harmony 885 states 15360 records from 0x1e0000 to 0x1fe000: /);
    assert.equal(moved.error!.refusal, true);
    assert.deepEqual(moved.calls, ['drainLeftovers', 'getVersion', 'readUnitIdentity', 'close']);
    // The control: the same configuration put through the same edit with its own start goes on to the dry run.
    const own = await runWrite({ sample: H885, architecture: 8, logAreaStart: 0x1e0000 });
    assert.equal(own.outcome?.outcome, 'dry run');
  });

  it('on a Harmony 885 reads the install status before the first erase, in a dry run too, and refuses one that is set', skipUnless(H885), async () => {
    const clear = await runWrite({ sample: H885, architecture: 8 });
    assert.equal(clear.outcome?.outcome, 'dry run');
    assert.ok(clear.lines.includes('install status at data 0x100 before the first erase: 0 (0x101 holds 0)'));
    const set = await runWrite({ sample: H885, architecture: 8, ram: { 0x100: 2 } });
    assert.match(set.error!.message, /^the staged install status at data 0x100 reads 2, .* Nothing was erased or written/);
    assert.deepEqual(changes(set), []);
    assert.deepEqual(set.calls.slice(-3), ['readRam 0x100', 'readRam 0x101', 'close']);
  });
});

describe('the writes, each in a process with the two flags set and the fake as the only remote', () => {
  it('a Harmony One: the stamp saved, the drop, each block written and read back, the whole read back, the restart', skipUnless(ONE), () => {
    proves(5, ['harmony-one'], ['docs/test-notes/harmony-one.md#the-empty-configuration-and-the-setup-on-it']);
    const run = withFlags({ sample: ONE, architecture: 12, commit: true });
    assert.equal(run.error, undefined, run.error?.message);
    assert.equal(run.outcome?.outcome, 'written');
    assert.equal(run.outcome?.restarted, true);
    assert.ok(run.holdsTheConfig, 'the remote holds the stamped configuration');
    const order = run.calls.filter((c) => CHANGES.test(c) || c === 'readUnitIdentity' || c === 'close')
      .map((c) => c.split(' ')[0]);
    const erases = order.filter((c) => c === 'eraseFlash').length;
    assert.equal(erases, run.outcome?.blocks.length);
    assert.deepEqual(order, [
      'readUnitIdentity', 'saveStamped', 'invalidateCachedRegions',
      ...Array.from({ length: erases }, () => ['eraseFlash', 'writeFlash']).flat(),
      'resetDevice', 'close',
    ]);
    // Every erase is read around and the whole configuration is read back before the restart.
    assert.equal(run.calls.at(-3), 'readFlash');
    assert.deepEqual(run.pastTheErase, Array.from({ length: erases }, () => [true, false]).flat());
    assert.ok(run.lines.includes('the whole configuration reads back byte for byte identical to the file. A config we produced is on the remote.'));
    // The journal's two lines a rerun reads: this one finished, so a rerun stamps afresh.
    assert.equal(stoppedAfterErase(run.lines.join('\n')), false);
    assert.equal(stoppedAfterErase(run.lines.filter((l) => !l.includes('reads back byte for byte identical')).join('\n')), true,
      'the control: without its last read back the same account reads as a run that stopped after an erase');
  });

  it('a stop asked for ends the run as ConfigWriteStopped, a refusal by its class, after every read and with nothing written or saved', skipUnless(ONE), () => {
    // What an application that calls the write itself catches: the class, so a stop the person asked for is told
    // apart from a refusal it has to explain, and is still a refusal for a caller that handles every one alike.
    const run = withFlags({ sample: ONE, architecture: 12, stamp: 'as-is', regionFlip: 0x200, commit: true, stop: true });
    assert.equal(run.error?.stopped, true, run.error?.message);
    assert.equal(run.error?.refusal, true);
    assert.equal(run.outcome, undefined);
    assert.deepEqual(changes(run), []);
    assert.ok(!run.calls.includes('saveStamped'), 'stopped before the stamped bytes are handed over');
    assert.ok(run.calls.includes('readFlash'), 'every read was done first');
    assert.ok(run.unchanged);
    // The control: a refusal that is not a stop is not taken for one.
    const refused = withFlags({ sample: ONE, architecture: 12, stamp: 'as-is', regionFlip: 0x200, commit: true, label: 'everyday_one' });
    assert.deepEqual([refused.error?.refusal, refused.error?.stopped], [true, false]);
  });

  it('a rerun after a stop past the erase writes the saved file, and takes an erased block as known content', skipUnless(ONE), () => {
    const run = withFlags({ sample: ONE, architecture: 12, stamp: 'resume', regionFlip: 0x200, remoteHolds: 'erased-first', commit: true });
    assert.equal(run.outcome?.outcome, 'written', run.error?.message);
    assert.match(run.lines[0]!, /^x\.bin\.write-20261007T093015000Z\.log erased flash and never read the configuration back/);
    assert.ok(run.lines.some((l) => /^0x40000 holds erased flash, so an earlier run erased it and wrote nothing/.test(l)));
    assert.ok(!run.calls.includes('saveStamped'), 'nothing was stamped, so nothing is saved');
    assert.ok(run.holdsTheConfig);
  });

  it('the two controls that leave a command out, the restart and the drop, each leave out only that one', skipUnless(ONE), () => {
    const noRestart = withFlags({ sample: ONE, architecture: 12, stamp: 'as-is', regionFlip: 0x200, commit: true, restart: false });
    assert.equal(noRestart.outcome?.outcome, 'written', noRestart.error?.message);
    assert.ok(!noRestart.calls.includes('resetDevice'));
    assert.ok(noRestart.calls.includes('invalidateCachedRegions'));
    const noDrop = withFlags({ sample: ONE, architecture: 12, stamp: 'as-is', regionFlip: 0x200, commit: true, invalidate: false });
    assert.equal(noDrop.outcome?.outcome, 'written', noDrop.error?.message);
    assert.ok(!noDrop.calls.includes('invalidateCachedRegions'));
    assert.ok(noDrop.calls.includes('resetDevice'));
    assert.ok(noRestart.holdsTheConfig && noDrop.holdsTheConfig);
  });

  it('the drop alone and the restart alone read the whole configuration first and erase nothing', skipUnless(ONE), () => {
    for (const only of ['drop', 'restart'] as const) {
      const run = withFlags({ sample: ONE, architecture: 12, stamp: 'as-is', remoteHolds: 'written', commit: true, only });
      assert.equal(run.outcome?.outcome, only === 'drop' ? 'dropped' : 'restarted', run.error?.message);
      assert.deepEqual(changes(run), [only === 'drop' ? 'invalidateCachedRegions' : 'resetDevice']);
      assert.ok(run.unchanged);
    }
  });

  it('a Harmony 650: the arch 14 drop, each block written and read back, the restart, and no install status read', skipUnless(H650), () => {
    proves(5, ['harmony-600'], ['docs/test-notes/harmony-600.md#what-has-been-sent-to-this-unit']);
    proves(5, ['harmony-650'], ['docs/test-notes/harmony-650.md#what-has-been-sent-to-this-unit']);
    proves(5, ['harmony-700'], ['docs/test-notes/harmony-700.md#what-was-sent-to-the-unit']);
    proves(59, ['harmony-650'], ['docs/test-notes/harmony-650.md#what-has-been-sent-to-this-unit']);
    proves(59, ['harmony-700'], ['docs/test-notes/harmony-700.md#the-configurations-run-on-it']);
    const run = withFlags({ sample: H650, architecture: 14, commit: true });
    assert.equal(run.error, undefined, run.error?.message);
    assert.equal(run.outcome?.outcome, 'written');
    assert.equal(run.outcome?.unit, 'the Harmony 650');
    assert.equal(run.outcome?.firmware, '0.2');
    assert.ok(run.holdsTheConfig);
    assert.ok(run.lines.some((l) => l.startsWith('arch 14: the first erase is ')), 'the arch 14 account of the drop');
    const order = run.calls.filter((c) => CHANGES.test(c)).map((c) => c.split(' ')[0]);
    const erases = order.filter((c) => c === 'eraseFlash').length;
    assert.equal(erases, run.outcome?.blocks.length);
    assert.deepEqual(order, [
      'saveStamped', 'invalidateCachedRegions',
      ...Array.from({ length: erases }, () => ['eraseFlash', 'writeFlash']).flat(),
      'resetDevice',
    ]);
    assert.ok(!run.calls.some((c) => c.startsWith('readRam')), 'the install status is the 885\'s alone');
  });

  it('a Harmony 665 on its 0.5: the arch 14 drop, each block written and read back, the restart, and a commit on another build refused', skipUnless(H665), async () => {
    proves(5, ['harmony-665'], ['docs/test-notes/harmony-665.md#the-test-setup-written-and-heard-26-november-2026']);
    // Its own configuration as found was put back this way on the bench unit, over our combined bench document: 14
    // blocks erased, written and read back, the whole configuration read back identical, and the restart sent.
    proves(59, ['harmony-665'], ['docs/test-notes/harmony-665.md#its-own-configuration-put-back-26-november-2026']);
    // The 665's own configuration, as read off the bench unit, written as the unit `h665` reporting 0.5.
    const run = withFlags({ sample: H665, architecture: 14, firmware: 0x05, label: 'h665', commit: true });
    assert.equal(run.error, undefined, run.error?.message);
    assert.equal(run.outcome?.outcome, 'written');
    assert.equal(run.outcome?.unit, 'the Harmony 665');
    assert.equal(run.outcome?.firmware, '0.5');
    assert.ok(run.holdsTheConfig);
    assert.ok(run.lines.some((l) => l.startsWith('arch 14: the first erase is ')), 'the arch 14 account of the drop');
    const order = run.calls.filter((c) => CHANGES.test(c)).map((c) => c.split(' ')[0]);
    const erases = order.filter((c) => c === 'eraseFlash').length;
    assert.equal(erases, run.outcome?.blocks.length);
    assert.deepEqual(order, [
      'saveStamped', 'invalidateCachedRegions',
      ...Array.from({ length: erases }, () => ['eraseFlash', 'writeFlash']).flat(),
      'resetDevice',
    ]);
    assert.ok(run.lines.includes('the whole configuration reads back byte for byte identical to the file. A config we produced is on the remote.'));
    // The control: the same unit reporting the 0.2 the 600 and 650 run is refused before its identity is read, since
    // the drop and the restart the writer names for a 665 are those read in its 0.5.
    const other = await runWrite({ sample: H665, architecture: 14, firmware: 0x02, label: 'h665', commit: true });
    assert.match(other.error?.message ?? '', /^the Harmony 665 reports firmware 0\.2, and the cache drop and the restart this sends have been read in build 0\.5 only/);
    assert.ok(!other.calls.includes('readUnitIdentity'));
    assert.deepEqual(changes(other), []);
    // Safe mode on a 665 reports 0.5, the very string of the application build the writer names, so the version alone
    // would pass it; the software type is what tells the two apart, and safe mode's drop and restart are not read.
    const safe = await runWrite({
      sample: H665,
      architecture: 14,
      firmware: 0x05,
      softwareType: 4,
      label: 'h665',
      commit: true,
    });
    assert.match(safe.error?.message ?? '', /^the Harmony 665 is in safe mode, firmware 0\.5, and the cache drop and the restart this sends have not been read in safe mode/);
    assert.ok(!safe.calls.includes('readUnitIdentity'));
    assert.deepEqual(changes(safe), []);
  });

  it('a Harmony 885: the status read before the first erase and before the restart, the drop and the restart its own', skipUnless(H885), () => {
    proves(5, ['harmony-885'], ['docs/test-notes/harmony-885.md#7-november-2026-the-first-whole-configuration-unit-bs-own-restarted']);
    proves(59, ['harmony-885'], ['docs/test-notes/harmony-885.md#7-november-2026-the-first-whole-configuration-unit-bs-own-restarted']);
    const run = withFlags({ sample: H885, architecture: 8, commit: true });
    assert.equal(run.outcome?.outcome, 'written', run.error?.message);
    assert.ok(run.holdsTheConfig);
    const first = run.calls.indexOf('readRam 0x100');
    const last = run.calls.lastIndexOf('readRam 0x100');
    assert.ok(first < run.calls.indexOf('invalidateCachedRegions') && first < run.calls.findIndex((c) => c.startsWith('eraseFlash')));
    assert.deepEqual(run.calls.slice(last), ['readRam 0x100', 'readRam 0x101', 'resetDevice', 'close']);
    assert.ok(run.lines.some((l) => l.startsWith('arch 8: from the drop until the restart')));
  });

  it('a Harmony 885 whose install status is set after the erase keeps the written configuration and withholds the restart', skipUnless(H885), () => {
    const run = withFlags({ sample: H885, architecture: 8, commit: true, ramAfterErase: { 0x100: 6 } });
    assert.match(run.error?.message ?? '', /^the configuration is written and reads back identical to the file, and the restart is withheld/);
    assert.ok(!run.calls.includes('resetDevice'));
    assert.ok(run.holdsTheConfig);
    assert.ok(run.closed);
  });
});
