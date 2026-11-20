/**
 * The bench test of the first configuration built as a Harmony 300, `irtests/300-built-as-300.json`, held against
 * the file the bench unit holds: the lab's `work/adoption-300/h300-test.json.built.bin`, the Harmony 350's test setup
 * with its model set to the Harmony 300, skin 79, built from the document beside it.
 *
 * **Why a test of its own beside `final53.test.ts`.** That one holds the family's final test setup, a file built for
 * the Harmony 350's five favourite keys and given to both remotes. This file is built for the European 300's
 * printing: four favourites on the keys printed 1 to 4, scan codes 8, 9, 2 and 34, and no favourite on Teletext,
 * scan code 11, `reference/remotes/harmony-300/keys.md`. So the favourite steps press other keys and expect other
 * channels, and the step that presses Teletext expects nothing.
 *
 * **What this holds.** Every expectation in the bench test is what the family's model of the remote, `filemodel.ts`,
 * sends from the file for the keys the step names, named the way the monitor names it from that file, which
 * `BENCH_CONFIGS` lists: by its catalogue command where the catalogue gives that name to one code of the device, and
 * otherwise by its number in this file. A change to how a 300 document builds, which key holds which favourite or
 * which device a long press selects, moves the file's sends and fails this test.
 *
 * **What it does not show**: what the remote does. That is the run's.
 *
 * **Which architectures**: architecture 16, the European Harmony 300 only; the 350 has its own tests.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { devices, irGroups, parse, type Container } from '@freeharmony-sdk/config/node';
import { IR_ARCHIVE_SAMPLE, LAB, needing, skipWithoutIrArchiveSample, skipWithoutLab } from '@freeharmony-sdk/lab';

import { proves } from '@freeharmony-sdk/testkit/proof';
import { BENCH_CODESETS, BENCH_CONFIGS, CodeBook } from '../../src/irmonitor.ts';
import { type Expectation, type TestDefinition, testDefinitions } from '../../src/irsession.ts';
import { Remote, type Action, type Key, type Send } from './filemodel.ts';

/** The file the bench Harmony 300 holds, by its path in the lab. */
const OURS = 'work/adoption-300/h300-test.json.built.bin';
const DEFINITION = '300-built-as-300';

/**
 * Each key the test presses: the words the European Harmony 300 prints on it and its scan code,
 * `reference/remotes/harmony-300/keys.md` "Scan codes". The favourites are named by the digit printed on the key.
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
  Teletext: { words: 'Teletext', scan: 11 },
  Menu: { words: 'Menu', scan: 10 },
  Exit: { words: 'Exit', scan: 12 },
  Number1: { words: '1', scan: 24 },
  PrevChannel: { words: 'Previous Channel', scan: 32 },
  Info: { words: 'Info', scan: 36 },
  Stop: { words: 'Stop', scan: 40 },
  VolumeUp: { words: 'Volume Up', scan: 49 },
  DirectionUp: { words: 'Up', scan: 51 },
  ChannelUp: { words: 'Channel Up', scan: 55 },
};
const scanOf = (key: Key): number => (typeof key === 'number' ? key : KEYS[key]!.scan);

/** What each step does, in the file's order. */
const STEPS: readonly (readonly Action[])[] = [
  [{ short: 'Tv' }, { press: 'VolumeUp' }, { press: 'Info' }],
  [{ long: 'Tv' }, { press: 'VolumeUp' }, { press: 'DirectionUp' }],
  [{ short: 'CableSat' }, { press: 'VolumeUp' }, { press: 'Menu' }],
  [{ long: 'CableSat' }, { press: 'VolumeUp' }, { press: 'Exit' }],
  [{ short: 'Dvd' }, { press: 'VolumeUp' }, { press: 'Info' }],
  [{ long: 'Dvd' }, { press: 'VolumeUp' }, { press: 'Number1' }],
  [{ short: 'VcrAux' }, { press: 'VolumeUp' }, { press: 'PrevChannel' }],
  [{ long: 'VcrAux' }, { press: 'VolumeUp' }, { press: 'Stop' }],
  [{ short: 'CableSat' }, { press: 'Power' }, { press: 'Power' }],
  [{ press: 'WatchTV' }],
  [{ press: 'Favourite1' }, { press: 'Favourite2' }, { press: 'Favourite3' }],
  [{ press: 'Favourite4' }],
  [{ press: 'Teletext' }],
  [{ press: 'ChannelUp' }, { press: 'Number1' }],
  [{ press: 'WatchTV' }],
];

/** The step that presses Teletext in the KPN's mode, which the file gives nothing to send. */
const SILENT_STEP = 12;
/** The four long press steps, Knoll, Kodi, Switch and Sony HT, and the infrared group each one's last code is from. */
const LONG_PRESS_GROUPS: readonly [number, number][] = [[1, 4], [3, 5], [5, 6], [7, 7]];

function definition(): TestDefinition {
  const found = testDefinitions(fileURLToPath(new URL('../../irtests/', import.meta.url)))
    .concat(testDefinitions(fileURLToPath(new URL('../../irtests/done/', import.meta.url))))
    .find((one) => one.id === DEFINITION);
  assert.ok(found, `${DEFINITION}.json in irtests/ or irtests/done/`);
  return found.definition;
}

function container(): { c: Container; blob: Uint8Array } {
  const path = join(LAB!, OURS);
  // The lab is there, so a missing file fails rather than skips: the claim is about this one file.
  assert.ok(existsSync(path), `${OURS} is in the lab`);
  const blob = new Uint8Array(readFileSync(path));
  return { c: parse(blob), blob };
}

/** Every step's sends, walked on the file from its seeded state. */
function derived(c: Container): Send[][] {
  const remote = new Remote(c, scanOf);
  return STEPS.map((actions) => actions.flatMap((one) => remote.act(one)));
}

test('the instructions name only the keys the model presses, in order, as the European Harmony 300 prints them', () => {
  const steps = definition().steps;
  assert.equal(steps.length, STEPS.length);
  STEPS.forEach((actions, at) => {
    const words = actions.map((one) => {
      if ('long' in one) return `Long press ${KEYS[one.long as string]!.words}`;
      const key = 'short' in one ? one.short : 'press' in one ? one.press : 'Power';
      return KEYS[key as string]!.words;
    });
    assert.equal(steps[at]!.instruction, words.join(' → '), `step ${at + 1}`);
  });
});

test('the four long press steps send from infrared groups 4 to 7, the four favourite keys send the KPN\'s digits, and Teletext sends nothing',
  needing(skipWithoutLab()), () => {
    // The build this reads went to the bench 300 through its record, and all four long press devices were heard.
    proves(39, ['harmony-300'], ['docs/test-notes/harmony-300.md#the-recorded-infrared-run']);
    const { c } = container();
    const sends = derived(c);
    for (const [step, group] of LONG_PRESS_GROUPS) assert.equal(sends[step]!.at(-1)!.group, group, `step ${step + 1}`);
    const above = sends.flatMap((step, at) => (step.some((one) => one.group > 3) ? [at] : []));
    assert.deepEqual(above, LONG_PRESS_GROUPS.map(([step]) => step));
    // Channels 1, 2 and 3 are one digit each and 666 three, all from the KPN, the device the favourites name.
    const kpn = devices(c).find((one) => one.name === 'KPN')!.group;
    assert.deepEqual(sends[10]!.map((one) => one.group), [kpn, kpn, kpn]);
    assert.equal(new Set(sends[10]!.map((one) => one.code)).size, 3);
    assert.equal(sends[11]!.length, 3);
    assert.equal(new Set(sends[11]!.map((one) => `${one.group} ${one.code}`)).size, 1);
    assert.deepEqual(sends[SILENT_STEP], []);
  });

test('every expectation in the file is what the monitor will name the code the file sends',
  needing(skipWithoutLab(), skipWithoutIrArchiveSample()), () => {
    // That run heard a build made as a 300 whole: Watch TV off and on, each sequence complete, and the input set.
    proves(4, ['harmony-300'], ['docs/test-notes/harmony-300.md#the-recorded-infrared-run']);
    proves(21, ['harmony-300'], ['docs/test-notes/harmony-300.md#the-recorded-infrared-run']);
    proves(23, ['harmony-300'], ['docs/test-notes/harmony-300.md#the-recorded-infrared-run']);
    const { c, blob } = container();
    assert.ok(BENCH_CONFIGS.includes(OURS), 'the file is on the bench\'s list, so the monitor names its codes');
    const book = new CodeBook((name) => (name === OURS ? blob : undefined), [OURS], IR_ARCHIVE_SAMPLE);
    book.nameFromCatalogue(BENCH_CODESETS);
    const names = new Map(devices(c).map((d) => [d.group, d.name]));
    const expectation = (send: Send): Expectation => {
      const command = book.storedName(OURS, send.group, send.code)?.command;
      const device = names.get(send.group)!;
      // A name the catalogue gives two codes of one device does not say which was heard, so such a code is expected by
      // its number in this file.
      const twice = command === undefined
        || irGroups(c)![send.group]!.addresses.filter((_, code) => book.storedName(OURS, send.group, code)?.command === command).length > 1;
      return twice ? { device, code: send.code, config: OURS } : { device, command };
    };
    // The same code twice in a row is one expectation: the monitor folds a frame within 200 ms of the same code into the
    // press before it.
    const expected = derived(c).map((sends) => sends
      .filter((send, at, all) => at === 0 || send.group !== all[at - 1]!.group || send.code !== all[at - 1]!.code)
      .map(expectation));
    assert.deepEqual(definition().steps.map((step) => step.expect ?? []), expected);
    // Two fewer than the family's final test, whose fifth favourite sent two digits where Teletext here sends none.
    assert.equal(expected.flat().length, 31);
  });
