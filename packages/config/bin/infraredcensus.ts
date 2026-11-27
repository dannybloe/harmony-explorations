/**
 * **The infrared records of the lab's configurations, counted**: the one measurement behind every lab wide total the
 * documents quote about how a stored code reads, how it comes back written again, and what it holds beyond one run.
 *
 *   node packages/config/bin/infraredcensus.ts             the totals, `make infrared-census`
 *   node packages/config/bin/infraredcensus.ts --detail    and each total per architecture
 *
 * **The population**, printed first in the same words: every image of the lab's registered image table, `IMAGES` in
 * `packages/lab`, whose file is present and whose payload parses as a container, each container once by the SHA-256 of
 * its payload; of those, the containers holding an infrared table; and every record those tables name, each once per
 * container by its address. **The lab gains images, so these totals move**: a sentence quoting one quotes this script's
 * output of a stated moment, with the population in words, and no test asserts a lab wide total. The tests assert
 * what holds per named configuration, `recordnumber.test.ts`, `recordroundtrip.test.ts` and `takeoverkept.test.ts`.
 *
 * **What is counted**, each by the codec's own function, so the count is the library's judgement and not a copy of it:
 *
 * * **the record's class**, `irClass`: class 1 stores durations, class 5, the Harmony 525's, 515's and 555's, indices
 *   into shared blocks, `reference/config-format/infrared-records.md`;
 * * **how it reads**, `recordKey`: as one number, as fields, as two frames, as both readings of the two 13 bit families
 *   that differ only in polarity, or no way at all. A code read as two frames is counted with how many keys those
 *   records hold per container and how many numbers their first frames are, which is what they keyed as when a code
 *   was read by its first frame alone;
 * * **whether it comes back whole**, `keptCode`, the takeover's judgement of a code it keeps as the remote stored it:
 *   the header and every block written again from the carrier, the pointers and the durations word by word give the
 *   same bytes. And the control, each block's durations joined into intervals and spelt again as Logitech's compiler
 *   spells a block, `compiledBlockWords`, which gives other words where a record holds two durations of one kind side
 *   by side;
 * * **what a kept code holds beyond its first run**: a held run, and of those one that differs from the first run from
 *   its first flash; a toggled group; a release run;
 * * **the takeover's devices**, `beginTakeover`, each with at least one code: how many have a number for fewer than a
 *   quarter of their codes, which is what a choice of catalogue device has the least to hold against.
 *
 * Read only: it parses and counts, and goes near no remote. Needs the lab.
 */
import { createHash } from 'node:crypto';

import { sameBytes } from '@freeharmony-sdk/base/bytes';
import { IMAGES, LAB, load } from '@freeharmony-sdk/lab';
import { commandLine } from '@freeharmony-sdk/lab/cli';

import { payloadOf } from '../src/container/ezhex.ts';
import { parse, type Container } from '../src/container/gspm.ts';
import {
  IR_BLOCK_TAIL,
  IR_CLASS_STREAM,
  IR_POINTERS_PER_GROUP,
  irBlockWords,
  irBuildBlock,
  irCarrier,
  irClass,
  irGroups,
  irHeaderPointers,
  irSentWords,
} from '../src/infrared/ir.ts';
import { pulsesOfWords } from '../src/infrared/irda.ts';
import { mergedIntervals } from '../src/infrared/irframe.ts';
import { codeReadings, readingKey, recordKey } from '../src/infrared/stated.ts';
import { pulsesOfRun } from '../src/recipe/recipe.ts';
import { beginTakeover, keptCode } from '../src/recipe/takeover.ts';
import { compiledBlockWords } from '../src/shared/infrared.ts';
import '../src/support/resources.node.ts';

const cli = commandLine({
  usage: 'usage: node packages/config/bin/infraredcensus.ts [--detail]',
  flags: ['detail'],
});

if (LAB === undefined) {
  console.error('no lab found; set HARMONY_LAB');
  process.exit(1);
}

/** The totals counted, over every container or one architecture's. */
interface Totals {
  containers: number;
  records: number;
  classStream: number;
  classOther: number;
  read: number;
  oneNumber: number;
  fields: number;
  twoFrames: number;
  twoFrameKeys: number;
  twoFrameFirsts: number;
  bothReadings: number;
  readNoWay: number;
  comesBack: number;
  comesBackJoined: number;
  held: number;
  heldOther: number;
  toggled: number;
  release: number;
  devices: number;
  devicesUnderAQuarter: number;
}

const zero = (): Totals => ({
  containers: 0,
  records: 0,
  classStream: 0,
  classOther: 0,
  read: 0,
  oneNumber: 0,
  fields: 0,
  twoFrames: 0,
  twoFrameKeys: 0,
  twoFrameFirsts: 0,
  bothReadings: 0,
  readNoWay: 0,
  comesBack: 0,
  comesBackJoined: 0,
  held: 0,
  heldOther: 0,
  toggled: 0,
  release: 0,
  devices: 0,
  devicesUnderAQuarter: 0,
});

/**
 * Whether every block the record names comes back as its bytes joined into intervals and spelt as Logitech's compiler
 * spells a block, the closing microsecond carved off every block but a tail: the control on `keptCode`'s words.
 */
function comesBackJoined(c: Container, address: number): boolean {

  return irHeaderPointers(c, address).every((pointer, at) => {

    if (pointer === 0) return true;

    const words = irBlockWords(c, pointer);
    const from = c.blobOffsetOf(pointer);
    if (words === undefined || from === undefined) return false;

    const joined = compiledBlockWords(
      mergedIntervals(pulsesOfWords(words.slice(0, -1))),
      0,
      { carve: at % IR_POINTERS_PER_GROUP !== IR_BLOCK_TAIL },
    );

    return sameBytes(c.blob.subarray(from, from + 2 * words.length), irBuildBlock(joined));

  });

}

/** A record's first block read every way `codeReadings` reads it, as `recordKey` reads it. */
function readingsOf(c: Container, address: number) {

  const first = irHeaderPointers(c, address)[0];
  const words = first === undefined || first === 0 ? undefined : irSentWords(c, address, first);

  return words === undefined ? [] : codeReadings(pulsesOfWords(words), irCarrier(c, address)?.periodNs);

}

/** A run from its first flash, as text, so two runs compare from where the lamp first lights. */
function fromFirstFlash(run: readonly number[]): string {
  const pulses = pulsesOfRun(run);
  return JSON.stringify(pulses.slice(pulses.findIndex((one) => one.mark)));
}

const all = zero();
const perArchitecture = new Map<number | undefined, Totals>();
const seen = new Set<string>();
let present = 0;
let parsed = 0;

for (const name of Object.keys(IMAGES)) {

  const bytes = load(name);
  if (bytes === undefined) continue;
  present += 1;

  let payload: Uint8Array;
  let c: Container;
  try {
    payload = payloadOf(bytes);
    c = parse(payload);
  } catch {
    continue;
  }

  const sha = createHash('sha256').update(payload).digest('hex');
  if (seen.has(sha)) continue;
  seen.add(sha);
  parsed += 1;

  const groups = irGroups(c);
  if (groups === undefined) continue;

  const own = perArchitecture.get(c.architecture) ?? zero();
  perArchitecture.set(c.architecture, own);
  const count = (key: keyof Totals, by = 1): void => {
    all[key] += by;
    own[key] += by;
  };

  count('containers');

  // The keys of the codes read as two frames, and their first frames, each once in this container.
  const twoFrameKeys = new Set<string>();
  const twoFrameFirsts = new Set<bigint>();

  for (const address of new Set(groups.flatMap((group) => group.addresses))) {

    count('records');
    count(irClass(c, address) === IR_CLASS_STREAM ? 'classStream' : 'classOther');

    const key = recordKey(c, address);
    const readings = readingsOf(c, address);
    const twoFrames = readings.length === 1 && readings[0]!.family === undefined && readings[0]!.values.length === 2;

    if (key !== readingKey(readings)) throw new Error(`record ${address} keys otherwise than its readings`);

    if (key === undefined) count('readNoWay');
    else {
      count('read');
      count(key.includes('|') ? 'bothReadings' : twoFrames ? 'twoFrames' : key.includes('_') ? 'fields' : 'oneNumber');
    }

    if (twoFrames) {
      twoFrameKeys.add(key!);
      twoFrameFirsts.add(readings[0]!.values[0]!);
    }

    const kept = keptCode(c, address);
    if (kept === undefined) continue;
    count('comesBack');
    if (comesBackJoined(c, address)) count('comesBackJoined');
    if (kept.held !== undefined) {
      count('held');
      if (fromFirstFlash(kept.held) !== fromFirstFlash(kept.learned)) count('heldOther');
    }
    if (kept.toggled !== undefined) count('toggled');
    if (kept.release !== undefined) count('release');

  }

  count('twoFrameKeys', twoFrameKeys.size);
  count('twoFrameFirsts', twoFrameFirsts.size);

  for (const device of beginTakeover(c).devices) {
    if (device.stored.length === 0) continue;
    count('devices');
    const numbered = device.stored.filter((one) => one.number !== undefined).length;
    if (4 * numbered < device.stored.length) count('devicesUnderAQuarter');
  }

}

/** The lines of one set of totals, in the words the documents quote them in. */
function report(totals: Totals, indent: string): void {
  const line = (text: string): void => console.log(`${indent}${text}`);
  line(`${totals.containers} containers holding an infrared table, ${totals.records} records`);
  line(`  class 1, durations: ${totals.classStream}; another class, indices into shared blocks: ${totals.classOther}`);
  line(`  read: ${totals.read}, as one number ${totals.oneNumber}, as fields ${totals.fields}, `
    + `as two frames ${totals.twoFrames}, as both readings ${totals.bothReadings}; read no way: ${totals.readNoWay}`);
  line(`  read as two frames: ${totals.twoFrameKeys} keys, whose first frames are ${totals.twoFrameFirsts} numbers, `
    + 'each counted once per container');
  line(`  come back whole written again word by word: ${totals.comesBack}; `
    + `joined into intervals and spelt again: ${totals.comesBackJoined}, `
    + `${totals.comesBack - totals.comesBackJoined} in other words`);
  line(`  of those coming back: a held run ${totals.held}, differing from the first run from its first flash `
    + `${totals.heldOther}; a toggled group ${totals.toggled}; a release run ${totals.release}`);
  line(`  devices with a code: ${totals.devices}; with a number for fewer than a quarter of their codes: `
    + `${totals.devicesUnderAQuarter}`);
}

console.log(`images in the lab's image table: ${Object.keys(IMAGES).length}; present: ${present}; `
  + `containers that parse, each once by the SHA-256 of its payload: ${parsed}`);
report(all, '');

if (cli.flag('detail')) {
  const order = [...perArchitecture.keys()].sort((a, b) => (a ?? -1) - (b ?? -1));
  for (const architecture of order) {
    console.log(`architecture ${architecture ?? 'not stated'}:`);
    report(perArchitecture.get(architecture)!, '  ');
  }
}
