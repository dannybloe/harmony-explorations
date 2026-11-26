/**
 * The bench test of the Harmony 300's own configuration taken over, `irtests/300-takeover.json`, held against a build
 * of the document the bench unit is synced with and against Logitech's compile it was taken over from.
 *
 * **What the files are.** Logitech's compile is the bench unit's configuration as Logitech's service put it there,
 * `h300_programmed_config`: four devices on the four device keys and four favourite channels on the KPN box. The
 * document is that configuration taken over as an application takes one over, `beginTakeover` and `finishTakeover`
 * with nothing chosen, so every device keeps the codes the remote stored, for the Harmony 300 at skin 79: the lab's
 * `work/takeover-300/h300-takeover.json`, made by `make-document.ts` beside it. The test builds that document as a
 * sync does, so it holds what the remote will be given, whatever moment the sync stamps.
 *
 * **What this holds.** Every step is walked on both files with the family's model of the remote, `filemodel.ts`, and
 * the two are compared by each code's bytes. The device keys, the keys in each device's mode, the power keys and the
 * four favourites send the same; three steps do not, and are in the run to show it:
 *
 * * a device key held past the hold time: Logitech's compile for a 300 selects the device as the key goes down, ours
 *   on its release, as a build for a 350 does, and a held key ends in a held event and no release,
 *   `reference/architectures/harmony-300-350/memory.md` "A device key and its long press", which nothing binds here,
 *   so the remote stays on the device before;
 * * Watch TV, twice: Logitech's compile sends two power toggles and selects the KPN box's mode, and the takeover reads
 *   no activity off this configuration, so the document holds none and the build binds nothing to the key.
 *
 * Every code our build sends is a code Logitech's compile stores with the same bytes, so each expectation is named
 * from the compile, which `BENCH_CONFIGS` lists: by its catalogue command where the catalogue gives that name to one
 * code of the device, and otherwise by its number in the compile.
 *
 * **What it does not show**: what the remote does. That is the run's.
 *
 * **Which architectures**: architecture 16, the European Harmony 300 only.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildFromRecipe, devices, irGroups, parse, type Container } from '@freeharmony-sdk/config/node';
import { irBlockWords, irHeaderPointers, taggedList } from '@freeharmony-sdk/config/internal';
import {
  IR_ARCHIVE_SAMPLE,
  LAB,
  needing,
  require_,
  skipWithoutIrArchiveSample,
  skipWithoutLab,
} from '@freeharmony-sdk/lab';

import { BENCH_CODESETS, BENCH_CONFIGS, CodeBook } from '../../src/irmonitor.ts';
import { type Expectation, type TestDefinition, testDefinitions } from '../../src/irsession.ts';
import { Remote, type Action, type Key, type Send } from './filemodel.ts';

/** Logitech's compile, by its lab name, and the document taken over from it, by its path in the lab. */
const COMPILE = 'h300_programmed_config';
const DOCUMENT = 'work/takeover-300/h300-takeover.json';
const DEFINITION = '300-takeover';

/** The instruction of the step before the presses, which sends nothing. */
const PREAMBLE = 'Off the cable, point at the Flirc';

/**
 * Each key the test presses: the words the European Harmony 300 prints on it and its scan code,
 * `reference/remotes/harmony-300/keys.md`. The favourites are named by the digit printed on the key.
 */
const KEYS: Readonly<Record<string, { readonly words: string; readonly scan: number }>> = {
  Tv: { words: 'TV', scan: 5 },
  CableSat: { words: 'Cable/Sat', scan: 1 },
  Dvd: { words: 'DVD', scan: 7 },
  VcrAux: { words: 'VCR/Aux', scan: 4 },
  Power: { words: 'Power', scan: 3 },
  WatchTV: { words: 'Watch TV', scan: 6 },
  Favourite1: { words: 'Favourite 1', scan: 8 },
  Favourite2: { words: 'Favourite 2', scan: 9 },
  Favourite3: { words: 'Favourite 3', scan: 2 },
  Favourite4: { words: 'Favourite 4', scan: 34 },
  Number1: { words: '1', scan: 24 },
  Info: { words: 'Info', scan: 36 },
  Play: { words: 'Play', scan: 44 },
  Stop: { words: 'Stop', scan: 40 },
  VolumeUp: { words: 'Volume Up', scan: 49 },
  ChannelUp: { words: 'Channel Up', scan: 55 },
};

const scanOf = (key: Key): number => (typeof key === 'number' ? key : KEYS[key]!.scan);

/** What each step after the preamble does, in the file's order. */
const STEPS: readonly (readonly Action[])[] = [
  [{ short: 'Tv' }, { press: 'VolumeUp' }, { press: 'Info' }],
  [{ short: 'CableSat' }, { press: 'ChannelUp' }, { press: 'Number1' }],
  [{ short: 'Dvd' }, { press: 'VolumeUp' }, { press: 'Play' }, { press: 'Stop' }],
  [{ short: 'VcrAux' }, { press: 'VolumeUp' }, { press: 'Play' }, { press: 'Stop' }],
  [{ short: 'Tv' }, { press: 'Power' }],
  [{ short: 'CableSat' }, { press: 'Power' }],
  [{ press: 'Favourite1' }, { press: 'Favourite2' }, { press: 'Favourite3' }],
  [{ press: 'Favourite4' }],
  [{ short: 'Dvd' }, { long: 'Tv' }, { press: 'Info' }, { press: 'Play' }],
  [{ short: 'Dvd' }, { press: 'WatchTV' }, { press: 'ChannelUp' }, { press: 'Play' }],
  [{ press: 'WatchTV' }],
];

/** The steps where ours is meant to differ from Logitech's compile, by their place in `STEPS`. */
const DIFFERING_STEPS: readonly number[] = [8, 9, 10];

function definition(): TestDefinition {

  const found = testDefinitions(fileURLToPath(new URL('../../irtests/', import.meta.url)))
    .concat(testDefinitions(fileURLToPath(new URL('../../irtests/done/', import.meta.url))))
    .find((one) => one.id === DEFINITION);

  assert.ok(found, `${DEFINITION}.json in irtests/ or irtests/done/`);

  return found.definition;

}

/** The document built as a sync builds it; the codes do not depend on the moment stamped. */
function ours(): Container {

  const path = join(LAB!, DOCUMENT);

  // The lab is there, so a missing document fails rather than skips: the claim is about this one file.
  assert.ok(existsSync(path), `${DOCUMENT} is in the lab`);

  const built = buildFromRecipe(JSON.parse(readFileSync(path, 'utf8')), { builtAt: '2026-11-26T16:00:00' });
  if (built.kind !== 'configuration') assert.fail(`a build of ${built.kind}`);

  return parse(built.bytes);

}

/** Every step's sends, walked on a file from its seeded state. */
function derived(c: Container): Send[][] {

  const remote = new Remote(c, scanOf);

  return STEPS.map((actions) => actions.flatMap((one) => remote.act(one)));

}

/** A code by its bytes: the words of its three blocks, which is what the receiver can hear of it and more. */
function bytesOf(c: Container, send: Send): string {

  const address = irGroups(c)![send.group]!.addresses[send.code]!;

  return irHeaderPointers(c, address)
    .map((pointer) => (pointer ? (irBlockWords(c, pointer) ?? []).join(',') : '-'))
    .join('|');

}

/** A step's sends by device name and bytes, the form two files are compared in. */
function read(c: Container): string[][] {

  const names = new Map(devices(c).map((one) => [one.group, one.name]));

  return derived(c).map((sends) => sends.map((one) => `${names.get(one.group)} ${bytesOf(c, one)}`));

}

test('the instructions name only the keys the model presses, in order, as the European Harmony 300 prints them', () => {

  const steps = definition().steps;

  assert.equal(steps.length, STEPS.length + 1);
  assert.equal(steps[0]!.instruction, PREAMBLE);
  assert.deepEqual(steps[0]!.expect ?? [], []);

  STEPS.forEach((actions, at) => {
    const words = actions.map((one) => {
      if ('long' in one) return `Long press ${KEYS[one.long as string]!.words}`;
      const key = 'short' in one ? one.short : 'press' in one ? one.press : 'Power';
      return KEYS[key as string]!.words;
    });
    assert.equal(steps[at + 1]!.instruction, words.join(' → '), `step ${at + 2}`);
  });

});

test('the build binds firmware event 0xFF to the list event 0x30 runs, which a Harmony 300 needs to run a build for the 350',
  needing(skipWithoutLab()), () => {

    const c = ours();
    const keyTable = taggedList(c, c.pointerArray(6)![0]!)!.entries;
    const ff = keyTable.filter((one) => one.tag === 0xff);
    const thirty = keyTable.find((one) => one.tag === 0x30)!;

    assert.equal(ff.length, 1);
    assert.deepEqual([ff[0]!.opcode, ff[0]!.operand], [thirty.opcode, thirty.operand]);

  });

test('the build sends what Logitech\'s compile sends, by the bytes, but for a long press on a device key and Watch TV',
  needing(skipWithoutLab()), () => {

    const mine = ours();
    const theirs = parse(require_(COMPILE));
    const [a, b] = [read(mine), read(theirs)];

    STEPS.forEach((_, at) => {
      if (DIFFERING_STEPS.includes(at)) return;
      assert.deepEqual(a[at], b[at], `step ${at + 2}`);
    });

    // What each side sends in the three steps that differ, by device and the name the file's own order gives it.
    const named = (c: Container): string[][] => {
      const names = new Map(devices(c).map((one) => [one.group, one.name]));
      const sends = derived(c);
      return DIFFERING_STEPS.map((at) => sends[at]!.map((one) => `${names.get(one.group)} ${one.code}`));
    };

    // Logitech's: the TV selected as its key went down, so its Info and Play; Watch TV the KPN's power and the TV's
    // toggle, then the KPN's Channel Up and Play in the mode Watch TV selected; and the two toggles again.
    assert.deepEqual(named(theirs), [
      ['Panasonic_TV 47', 'Panasonic_TV 30'],
      ['KPN 29', 'Panasonic_TV 5', 'KPN 35', 'KPN 31'],
      ['KPN 29', 'Panasonic_TV 5'],
    ]);

    // Ours: the held TV key selects nothing, so the DVD's Play; Watch TV sends nothing and selects nothing, so the
    // DVD's map, which binds no Channel Up, and its Play; and Watch TV nothing again.
    assert.deepEqual(named(mine), [
      ['Panasonic_DVD 17'],
      ['Panasonic_DVD 17'],
      [],
    ]);

    // And the DVD's Play is the code Logitech's compile sends for it.
    assert.deepEqual(read(mine)[8], [b[2]![1]]);

  });

test('every expectation in the bench test is what the monitor will name the code the build sends',
  needing(skipWithoutLab(), skipWithoutIrArchiveSample()), () => {

    const mine = ours();
    const blob = require_(COMPILE);
    const theirs = parse(blob);

    assert.ok(BENCH_CONFIGS.includes(COMPILE), 'the compile is on the bench\'s list, so the monitor names its codes');

    const book = new CodeBook(
      (name) => (name === COMPILE ? blob : undefined),
      [COMPILE],
      IR_ARCHIVE_SAMPLE,
    );
    book.nameFromCatalogue(BENCH_CODESETS);

    const names = new Map(devices(theirs).map((one) => [one.group, one.name]));

    const expectation = (send: Send): Expectation => {

      // The compile's code of the same bytes in the same group. The compile stores some codes twice, the VCR's Play
      // among them, and the monitor names a frame with every code it matches, so the first stands for them all.
      const want = bytesOf(mine, send);
      const code = irGroups(theirs)![send.group]!.addresses
        .map((_, one) => one)
        .find((one) => bytesOf(theirs, { group: send.group, code: one }) === want);

      assert.ok(code !== undefined, `group ${send.group} code ${send.code} is a code the compile stores`);

      const command = book.storedName(COMPILE, send.group, code)?.command;
      const device = names.get(send.group)!;

      // A name the catalogue gives two codes of one device does not say which was heard, so such a code is expected
      // by its number in the compile.
      const twice = command === undefined
        || irGroups(theirs)![send.group]!.addresses
          .filter((_, one) => book.storedName(COMPILE, send.group, one)?.command === command)
          .length > 1;

      return twice ? { device, code, config: COMPILE } : { device, command };

    };

    // The same code twice in a row is one expectation: the monitor folds a frame within 200 ms of the same code into
    // the press before it.
    const expected = derived(mine).map((sends) => sends
      .filter((send, at, all) => at === 0 || send.group !== all[at - 1]!.group || send.code !== all[at - 1]!.code)
      .map(expectation));

    assert.deepEqual(definition().steps.slice(1).map((step) => step.expect ?? []), expected);
    assert.equal(expected.flat().length, 18);

  });
