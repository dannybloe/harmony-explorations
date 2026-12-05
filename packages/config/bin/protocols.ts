/**
 * The durations each protocol family uses, measured off the corpus, and the table they become.
 *
 * **The question, in the terms the application asks it in.** Logitech's device database hands out a
 * protocol name and a number, `G:Sony 12 Bit:()(0x910)():3`, and never the rhythm: the raw field was null
 * on all 419 commands ever fetched from it. A config holds the rhythm. `pulsesOfFrame` already turns a
 * number into one **given five durations**, and section 152 measured that those durations can be read off
 * any other code of the same appliance, exactly, on 3502 of 3502 records. So a config that already drives
 * the appliance can gain a code, and a document starting from nothing cannot, because there is no sibling
 * to read the durations from. This asks whether the durations belong to the **family** instead.
 *
 * **The family names are Logitech's and the durations are ours**, which is what lets the answer mean
 * something: the names come from their own analyser through `analyze.ts`, whose reports sit in the lab at
 * `work/myharmony/analyzed/`, and the durations are derived from real recorded rhythms by
 * `timingsOfFrame`. Two ends from two places. Nothing here calls the network.
 *
 * **Their answer also disambiguates ours.** A rhythm that fits both conventions is refused by `irFrame`,
 * correctly, since mark and space lengths alone cannot choose. Where their number matches one of the two
 * readings, that reading is the one.
 *
 * ```
 * node packages/config/bin/protocols.ts [--detail] [--family "Sony 12 Bit"] [--write]
 * ```
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { imagePath, IR_ARCHIVE, LAB } from '@freeharmony-sdk/lab';
import {
  ArchiveError, blockOfDefinition, familiesOfRhythm, rhythmOfDefinition, type ArchiveBlock, type ArchiveRhythm,
  type BlockRefusal, type CatalogueFamily, type ConversionRefusal,
} from '../src/catalogue/archive.ts';
import { archiveProtocols, catalogueByRhythm } from '../src/catalogue/archive.node.ts';
import { parse, type Container } from '../src/container/gspm.ts';
import { payloadOf } from '../src/container/ezhex.ts';
import { statedCode } from '../src/infrared/stated.ts';
import { devices } from '../src/inventory/inventory.ts';
import { IR_CLASS_STREAM, irBlockWords, irCarrier, irClass, irGroups,
         irHeaderPointers } from '../src/infrared/ir.ts';
import { pulsesOfWords } from '../src/infrared/irda.ts';
import {
  biphaseFrames, frameSegments, framesOfPulses, framesOfSegments, fromFirstMark, mergedIntervals,
  pulsesOfBiphaseFrame, pulsesOfBlock, pulsesOfFrame, pulsesOfLongToggle, pulsesOfQuad,
  timingsOfBiphase,
  timingsOfFrame, type BiphaseTimings, type BlockTail, type BlockTailItem, type FrameTimings,
  type LongToggleTimings, type Pulse,
  type QuadTimings,
} from '../src/infrared/irframe.ts';
import { commandLine } from '@freeharmony-sdk/lab/cli';

const cli = commandLine({
  usage: 'usage: node packages/config/bin/protocols.ts [--detail] [--family "Sony 12 Bit"] [--write]',
  values: ['family'],
  flags: ['detail', 'write'],
});

if (LAB === undefined) {
  console.error('no lab: this reads the analyser reports in work/myharmony/analyzed/');
  process.exit(1);
}

const detail = cli.flag('detail');
const write = cli.flag('write');
const only = cli.value('family');

interface Row { config: string; record: string; ours: string; theirs?: string }

/** One code, with the durations read off its own recorded rhythm. */
interface Measured {
  family: string;
  /**
   * What Logitech's **analyser** called this rhythm, kept when their catalogue named it something else.
   *
   * Evidence rather than history: section 160 retired the analyser as evidence for a rhythm, and the
   * three entries it named here were all wrong, so a row that records both names is a row somebody can
   * check that claim against.
   */
  heardAs?: string;
  /**
   * Which evidence this row came from, because the two are not equally strong.
   *
   * `corpus` is a record in a configuration somebody's remote was actually carrying, whose family came
   * from Logitech's **analyser** naming our decoding of it. `compiled` is a record in a configuration
   * their **compiler** produced on request, whose family came from their **catalogue** stating it for
   * the same command. The second involves no third party decoder at either end, and section 159
   * measured their analyser accepting two rhythms their compiler does not emit, so where the two
   * disagree the compiled row is the one to believe.
   */
  source: 'corpus' | 'compiled';
  /**
   * How the record was tied to a catalogue family: by its **value**, which is nearly unique and
   * therefore exact, or by its bit **width** where the value did not match and the owning appliance
   * states exactly one family at that width. The second is an inference and is counted separately.
   */
  joinedBy?: 'value' | 'width' | 'stated';
  /**
   * The carrier as the record states it, a period in nanoseconds.
   *
   * **The stored field and not the frequency**, because the frequency is derived from it by a division
   * and a writer has to emit the byte back. Section 92 measured that the period is `floor(1e9 / f)`, so
   * 36.4 kHz is stored as 27472 and going through the frequency and back would not always land on it.
   */
  periodNs: number;
  config: string;
  record: number;
  /**
   * Every frame the record's own catalogue code states, in order, where the join could name exactly
   * one code. What the tail measurement needs, section 171 stage two: a dual family's block carries
   * the code's **other** frame after the first, so a tail item can say "the code's frame at index k"
   * and be replayable for any code of the family.
   */
  codeFrames?: readonly { bits: number; value: bigint }[];
  /** The long toggle shape and the record's three wire values, section 168. Set instead of `timings`. */
  longToggle?: LongToggleTimings;
  ltValues?: readonly [bigint, bigint, bigint];
  /** The quaternary shape and the record's stated values, section 169. Set instead of `timings`. */
  quad?: QuadTimings;
  qValues?: readonly bigint[];
  bits: number;
  value: bigint;
  /** A pulse distance or pulse width family's five durations, absent on a biphase one. */
  timings?: FrameTimings;
  /** A biphase family's half cell, lead in and polarity, absent on the others. Section 162. */
  biphase?: BiphaseTimings;
}

/**
 * The durations that could belong to a protocol, as the key two codes are compared on.
 *
 * **`closing` is deliberately not in it, and leaving it in hid the answer for a run.** On a pulse width
 * protocol the space closing the last pair is the gap that pads the frame out to the protocol's frame
 * period, so it is shorter by one bit's worth for every one bit the code carries. Keyed with it, Sony 12
 * Bit came out as three sets over three codes, which reads as a protocol whose timings are per code.
 * Keyed without it each Sony family is one set, and the closing space is a consequence to be computed.
 */
function key(m: Measured): string {
  const q = m.quad;
  if (q !== undefined) {
    return `quad ${q.firstMark}/${q.mark} spaces ${q.spaces.join('/')} `
      + `digits ${q.digits.join('+')} gap ${q.gap.join('+')}`;
  }
  const lt = m.longToggle;
  if (lt !== undefined) {
    return `longtoggle ${lt.leader.join('/')} head ${lt.head.mark}/${lt.head.space}x${lt.head.bits} `
      + `toggle ${lt.toggle} data ${lt.data.first}/${lt.data.second}x${lt.data.bits} `
      + `gap ${lt.gap.join('+')} x${lt.copies}`;
  }
  const t = m.timings;
  if (t !== undefined) {
    // The sectioned fields are part of the key where they exist: two records disagreeing about the
    // structural space or the closing are two rhythms, exactly as a biphase lead in is.
    const sectioned = t.sections === undefined ? ''
      : ` sections ${t.sections.join('+')} boundary ${t.sectionSpace} closing ${t.closing}`;
    return `${t.header[0]}/${t.header[1]} flat ${t.flat}`
      + `${t.oneMark === undefined ? '' : `/${t.oneMark}`}`
      + ` zero ${t.zero} one ${t.one} ${t.carries}` + sectioned;
  }
  const b = m.biphase!;
  // The lead in is part of the key: it is a fixed prelude, so two records of one family that disagree
  // about it are two rhythms and have to show up as two sets rather than being averaged.
  return `biphase ${b.firstMark === undefined ? '' : `${b.firstMark}/`}${b.mark}/${b.space} `
    + `lead ${b.lead.map((one) => `${one.mark ? '+' : '-'}${one.us}`).join(' ')} `
    + `set is ${b.setIsMark ? 'mark' : 'space'} first`;
}

/**
 * How long a code's frame plus its closing space lasts, which is what lets `closing` be computed.
 *
 * Where a family's codes all give the same answer, that constant minus everything before the last space
 * **is** the closing space, so a code nobody has recorded can be emitted with no sibling to copy from.
 */
function framePeriod(m: Measured): number | undefined {
  const t = m.timings;
  // A biphase family has no closing space and no frame period: every cell is the same length, so there
  // is nothing to pad out to. A sectioned family, section 166, has a closing but it is a **measured
  // constant** rather than padding to a total, and the arithmetic below does not know the structural
  // boundary space, so a period computed for one would be wrong by exactly that space.
  if (t === undefined || t.closing === undefined || t.sections !== undefined) return undefined;
  let total = t.header[0] + t.header[1];
  for (let i = m.bits - 1; i >= 0; i -= 1) {
    total += (m.value >> BigInt(i)) & 1n ? t.one : t.zero;
    total += i === 0 ? t.closing : t.flat;
  }
  return total;
}

/** The closing space a stated frame period implies: the period minus everything before it. */
function closingFor(t: FrameTimings, bits: number, value: bigint, period: number): number {
  let before = t.header[0] + t.header[1];
  for (let i = bits - 1; i >= 0; i -= 1) {
    before += (value >> BigInt(i)) & 1n ? t.one : t.zero;
    if (i > 0) before += t.flat;
  }
  return period - before;
}

/**
 * The name the compiled sample is filed under, which is deliberately not in `IMAGES`.
 *
 * It is a **known answer** sample rather than a corpus member: the appliances on it were chosen to make
 * Logitech's compiler emit particular protocol families, so counting it in a corpus wide total would be
 * counting an experiment we designed. Same reason the two calibration containers sit outside
 * `CONTAINERS`.
 */
/**
 * The compiled samples, each paired with the catalogue capture filed **beside it**.
 *
 * **The pairing is the point and it was learned the hard way on 24 August 2026.** The catalogue half used
 * to be read from one mutable path in the lab's working directory, `responses-account2/OneResCommands.json`,
 * which is where the capture script writes. Capturing for the second sample overwrote the first sample's
 * half, and nothing would have complained: the generator would have joined the first config's records
 * against the second record's appliances, found the five appliances the two have in common, and reported
 * a smaller table with every remaining row still exact. A measurement's two inputs belong together, so
 * each sample now carries its own `catalogue-commands.json` in its own read directory.
 *
 * The first one's was rebuilt afterwards and is short: two of its fifteen appliances are not in the wide
 * census either, so 13 of 15 are recoverable and `X4S2000` and `AVR-28` are not. Anything that turns out
 * to depend on those two is a row that has to be measured again rather than trusted.
 */
const COMPILED_SAMPLES = ['compiled_protocols', 'compiled_protocols_2', 'compiled_protocols_3']
  .map((image) => ({ image, path: imagePath(image) ?? '' }))
  .filter((one) => one.path !== '')
  .map((one) => ({
    // The name a row records, which is what `--detail` prints and what a reader has to be able to find.
    name: one.image === 'compiled_protocols' ? 'compiled-20260824'
      : one.image === 'compiled_protocols_2' ? 'compiled-20260824b' : 'compiled-20260824c',
    path: one.path,
    commands: join(dirname(one.path), 'catalogue-commands.json'),
  }));
const COMPILED_NAMES = new Set(COMPILED_SAMPLES.map((one) => one.name));

const containers = new Map<string, Container>();
function container(name: string): Container | undefined {
  if (!containers.has(name)) {
    // The compiled sample is loaded by path rather than through `imagePath`, since it is a read filed
    // under its own date and not one of the lab's named images.
    if (COMPILED_NAMES.has(name)) {
      const sample = COMPILED_SAMPLES.find((one) => one.name === name)!;
      try {
        containers.set(name, parse(payloadOf(new Uint8Array(readFileSync(sample.path)), sample.path)));
      } catch { return undefined; }
      return containers.get(name);
    }
    const path = imagePath(name);
    if (path === undefined) return undefined;
    containers.set(name, parse(readFileSync(path)));
  }
  return containers.get(name);
}

/**
 * The entry a family plus a carrier makes, since the carrier is part of the key.
 *
 * **The reason for that was a mis-attribution and the key is right anyway.** It read that SharpO1 48 Bit
 * arrives at 36.4 and 38 kHz with two sets of durations, so a family needed splitting by carrier. The
 * two halves were two families, `Sharp 48 Bit 2` and `PanasonicV2 48 Bit`, named by Logitech's analyser
 * and wrong, and their catalogue states one carrier per family. So no family here arrives at two
 * frequencies. The carrier stays in the key because a rhythm is only a rhythm at a frequency and
 * `nameByCatalogue` looks one up by both, not because any family needs separating.
 */
function entryOf(m: Measured): string { return `${m.family}|${m.periodNs}`; }

const reports = join(LAB, 'work', 'myharmony', 'analyzed');
const files = readdirSync(reports).filter((one) => one.endsWith('.json'));

const byEntry = new Map<string, Measured[]>();
/** Which corpus records already have a row, so a later pass does not measure one twice. */
const measured = new Set<string>();
/** The configs the analyser reports name, which is the population the catalogue pass walks. */
const analysed: string[] = [];
/**
 * Corpus records their analyser named and no blind reading of ours matches, kept for a last pass.
 *
 * **Why a pass and not a branch.** A code whose bits are all the same has **one** carried length, so
 * there is nothing to split and the decoder refuses it, which is the guard that stops a pulse width
 * protocol being read as a pulse distance one. Section 162 measured four such records, all stating
 * `Logitech 24 Bit` as 24 zero bits. Reading one needs the family's rhythm from somewhere else, so it
 * runs after the compiled rows are in, and it can only ever confirm an entry rather than create one.
 */
const unresolved: { family: string; config: string; record: number; periodNs: number;
                    wanted: bigint; train: readonly Pulse[] }[] = [];
let rows = 0;
let named = 0;
const dropped = new Map<string, number>();
function drop(why: string): void { dropped.set(why, (dropped.get(why) ?? 0) + 1); }

for (const file of files) {
  const report = JSON.parse(readFileSync(join(reports, file), 'utf8')) as
    { config: string; rows: Row[] };
  analysed.push(report.config);
  for (const row of report.rows) {
    rows += 1;
    const stated = /^G:([^:]+):\(\)\(0x([0-9A-Fa-f]+)\)/.exec(row.theirs ?? '');
    if (stated === null) { drop('their analyser named no protocol'); continue; }
    named += 1;
    const family = stated[1]!.trim();
    if (only !== undefined && family !== only) continue;
    const c = container(report.config);
    if (c === undefined) { drop('the config is not in this lab'); continue; }
    const record = Number(row.record);
    if (irClass(c, record) !== IR_CLASS_STREAM) { drop('not a stream record'); continue; }
    const first = irHeaderPointers(c, record)[0];
    if (first === undefined) { drop('no block pointer'); continue; }
    const words = irBlockWords(c, first);
    const periodNs = irCarrier(c, record)?.periodNs;
    if (words === undefined || periodNs === undefined || periodNs === 0) {
      drop('no block or no carrier'); continue;
    }
    const train = fromFirstMark(pulsesOfWords(words));
    const wanted = BigInt(`0x${stated[2]!}`);
    const frame = framesOfPulses(train).find((f) => f.value === wanted);
    if (frame !== undefined) {
      const timings = timingsOfFrame(train, frame);
      if (timings === undefined) { drop('the durations do not split'); continue; }
      const m: Measured = { family, source: 'corpus', joinedBy: 'value', periodNs,
        config: report.config, record, bits: frame.bits, value: frame.value, timings };
      byEntry.set(entryOf(m), [...(byEntry.get(entryOf(m)) ?? []), m]);
      measured.add(`${report.config}:${record}`);
      continue;
    }
    // **The biphase route on real configurations**, section 162, which is where the confirmation is: the
    // reading was worked out on a configuration their compiler made for appliances we chose, and these
    // are four contributed configs from somebody else's household with their analyser's answer beside
    // each record. A family measured on both routes carries `both`.
    let bi: Measured | undefined;
    for (const f of biphaseFrames(train)) {
      for (let bits = f.bits; bits >= 8 && bi === undefined; bits -= 1) {
        const mask = (1n << BigInt(bits)) - 1n;
        const low = f.value & mask;
        for (const setIsMark of [true, false]) {
          if ((setIsMark ? low : low ^ mask) !== wanted) continue;
          const biphase = timingsOfBiphase(train, f.skipped + 2 * (f.bits - bits), bits, setIsMark);
          if (biphase === undefined) continue;
          bi = { family, source: 'corpus', joinedBy: 'value', periodNs,
            config: report.config, record, bits, value: wanted, biphase };
          break;
        }
      }
      if (bi !== undefined) break;
    }
    if (bi === undefined) {
      // Kept rather than dropped here: a family's rhythm measured on the other route can still read
      // this record, and that pass has to wait until every row is in. Section 162.
      unresolved.push({ family, config: report.config, record, periodNs, wanted, train });
      continue;
    }
    byEntry.set(entryOf(bi), [...(byEntry.get(entryOf(bi)) ?? []), bi]);
    measured.add(`${report.config}:${record}`);
  }
}

/**
 * The second evidence source: a configuration **Logitech's own compiler** produced on request.
 *
 * **Why this exists, and why it is stronger than the loop above.** Their catalogue states a command as
 * a protocol family and a number and never the rhythm, so a family no configuration here holds a record
 * of cannot be measured off the corpus at all, and section 159 established that their analyser cannot
 * rule on one either: it recognises a rhythm at a bit width from its own list and refuses the rest. So
 * fifteen appliances were put on a test account on 24 August 2026, chosen to cover families the corpus
 * has never seen, and the service was asked to compile a configuration for a Harmony One. That file
 * holds the durations **their generator emits**, and their catalogue states the family for the same
 * commands, so joining the two involves no decoder of anybody's at either end.
 *
 * The join is per group and then per record, and both halves were got wrong first:
 *
 * * **The owning appliance is named by the config itself**, section 161, and the overlap is the fallback
 *   rather than the rule. A group's device name comes out of base slot 0 through base slot 13, section
 *   126, and the account states the same name for the appliance, so the two join on a string with no
 *   number involved. That agrees with the overlap on 11 of the 11 groups the overlap could decide, and
 *   it decides the 4 it could not, which had been dropped whole: 242 records, including every record of
 *   three protocol families. Pooling every appliance's numbers, which came first, left 88 of them
 *   claimed by two appliances at once and therefore unusable.
 * * **A family may carry its bits the other way up**, section 161. `Logitech 24 Bit` states the number
 *   whose complement our decoder reads, on 71 of 71 records, because its set bit is the **shorter**
 *   space where every other family here uses the longer one. Nothing in the durations says which, so the
 *   join tries the complement and, where it hits, records the stated value with `zero` and `one`
 *   exchanged. That needs no new field: the entry says `zero: 1000, one: 500` and an encoder reading it
 *   emits the right pulses, which `reproduces` then checks against the record byte for byte.
 * * **The header convention is per record**, not per group. One Denon receiver carries a 48 bit family
 *   that opens with a lead in and a 15 bit one that opens on its first bit; deciding it per group read
 *   the headerless half with a header, which eats its first bit cell and yields a number no catalogue
 *   code carries.
 */

interface Appliance {
  make: string;
  model: string;
  /**
   * The name the account gives this appliance, which is what the config's own device name matches.
   *
   * Optional because a catalogue capture rebuilt from the wide census does not have it: the census
   * states a make, a model and the commands. Such an appliance is attributed by its numbers alone.
   */
  name?: string;
  commands: { name: string; keyCode: string }[];
}

/** The complement of a value at its own width, which is one family's bit polarity. */
function complement(value: bigint, bits: number): bigint { return value ^ ((1n << BigInt(bits)) - 1n); }

/** Every compiled sample, measured in turn. A sample missing either half is skipped and says so. */
function compiledRows(): Measured[] {
  if (COMPILED_SAMPLES.length === 0) {
    console.log('no compiled sample in this lab, so only the analyser reports are measured\n');
    return [];
  }
  return COMPILED_SAMPLES.flatMap((sample) => rowsOfCompiled(sample));
}

function rowsOfCompiled(sample: { name: string; path: string; commands: string }): Measured[] {
  const COMPILED = sample.path;
  const COMPILED_NAME = sample.name;
  let blob: Uint8Array;
  let catalogue: { appliances: Appliance[] };
  try {
    blob = new Uint8Array(readFileSync(COMPILED));
    catalogue = JSON.parse(readFileSync(sample.commands, 'utf8')) as { appliances: Appliance[] };
  } catch {
    console.log(`${sample.name}: no container or no catalogue beside it, skipped\n`);
    return [];
  }
  const c = parse(payloadOf(blob, COMPILED));
  // Per appliance: value to family, and which widths it states. The widths are what lets a record whose
  // value does not join still be attributed, where the appliance states one family at that width.
  const appliances = catalogue.appliances.map((a) => {
    // **A value maps to every family that states it, not to the last one written.** This was a
    // `Map<string, string>` until 24 August 2026, so where two families on one appliance state the same
    // value the code went to whichever happened to be written last. Measured across the three compiled
    // samples it is one value on one appliance, `32:c53a9966` on a Pioneer CLD50, and it cost a whole
    // family: `Pioneer 32 Bit 2` shares its **first** frame with `Pioneer 32 Bit Dual` and is told apart
    // only by its second, so all three of its records were attributed to the sibling and the table had
    // no entry to emit its codes from. A single collision is easy to dismiss and it silently loses a
    // family, which is why this is a list.
    const byValue = new Map<string, string[]>();
    const byWidth = new Map<number, Set<string>>();
    /** Each code as its whole frame list, which is what decides a shared value, plus its words:
     * a code stating `Start` is a code whose record opens with a lead in, section 170, and the
     * join demands that consistency where two stated codes fit one record. */
    const codes: { family: string; keys: string[]; words: readonly string[];
      frames: { bits: number; value: bigint }[] }[] = [];
    /**
     * Codes whose family names **one** width and states **several** values, section 166: the width is
     * across the pair, so no single frame read can match them and the sectioned reading below is what
     * does. Kept with their values in order, because the order is the order the sections go out in.
     */
    const sectioned: { family: string; width: number; values: readonly bigint[] }[] = [];
    for (const cmd of a.commands) {
      const read = statedCode(cmd.keyCode);
      if (read === undefined) continue;
      const keys = read.frames.map((f) => `${f.bits}:${f.value.toString(16)}`);
      codes.push({ family: read.family, keys, words: read.words,
        frames: read.frames.map((f) => ({ bits: f.bits, value: f.value })) });
      if (read.frames.length > 1 && read.frames.every((f) => f.bits === read.bits)) {
        sectioned.push({ family: read.family, width: read.bits,
          values: read.frames.map((f) => f.value) });
      }
      for (const f of read.frames) {
        const key = `${f.bits}:${f.value.toString(16)}`;
        const already = byValue.get(key) ?? [];
        if (!already.includes(read.family)) byValue.set(key, [...already, read.family]);
        byWidth.set(f.bits, (byWidth.get(f.bits) ?? new Set()).add(read.family));
      }
    }
    return { label: `${a.make} ${a.model}`, name: a.name, byValue, byWidth, codes, sectioned };
  });
  type Owner = (typeof appliances)[number];

  /**
   * Which family a value belongs to, deciding a shared value by the whole code rather than by one frame.
   *
   * **A record states every frame of its command**, so where a value is stated by more than one family
   * the record's own other frames say which: the family with a code all of whose frames the record
   * carries. Exactly one such family wins; none or several is a refusal rather than a guess, because
   * picking one there is what the overwritten map was doing.
   */
  const familyOf = (owner: Owner, key: string, readKeys: ReadonlySet<string>): string | undefined => {
    const families = owner.byValue.get(key);
    if (families === undefined || families.length === 0) return undefined;
    if (families.length === 1) return families[0];
    const whole = new Set(owner.codes
      .filter((code) => code.keys.includes(key) && code.keys.every((k) => readKeys.has(k)))
      .map((code) => code.family));
    return whole.size === 1 ? [...whole][0] : undefined;
  };

  // **The config names its own groups**, so the attribution is a string join rather than a vote. A
  // device's name is a prefix of a state variable's, reached through the list that sends its codes,
  // section 126, and the account gives the same name to the appliance. Underscores are the config's
  // spelling of the spaces in it.
  // **An appliance with no `name` cannot take this route, and one sample has eight of them.** The first
  // compiled sample's catalogue capture was overwritten and had to be rebuilt out of the wide census,
  // which states a make, a model and the commands and not the name the account gave the appliance. So
  // those eight fall through to the number vote, which is the weaker route and is why the rebuild is
  // recorded as a loss rather than as a repair.
  const named = new Map<number, number>();
  for (const device of devices(c)) {
    const at = device.name === undefined ? -1
      : appliances.findIndex((a) => (a.name ?? '').replace(/ /g, '_') === device.name
        && (a.name ?? '') !== '');
    if (at >= 0 && device.group !== undefined) named.set(device.group, at);
  }

  const out: Measured[] = [];
  /** How the attribution routes compared, which is the closure rather than a diagnostic. */
  const attribution = { agree: 0, differ: 0, namedOnly: 0, votedOnly: 0, byElimination: 0 };
  // **`framesOfSegments` and not `framesOfPulses`**, since 24 August 2026: a record commonly holds
  // several frames and this asks which numbers it carries, which is exactly the question the segmented
  // reader answers. Ten families in their catalogue were unanswered while their records sat here.
  const readings = (train: readonly Pulse[], pairs: number) =>
    framesOfSegments(train, pairs).map((f) => ({ f, key: `${f.bits}:${f.value.toString(16)}` }));

  /** Every group's records, decoded once, because the attribution needs all of them before any join. */
  const groups = (irGroups(c) ?? []).map((group) => {
    const decoded: { record: number; periodNs: number; train: readonly Pulse[] }[] = [];
    for (const record of group.addresses) {
      if (irClass(c, record) !== IR_CLASS_STREAM) { drop('compiled: not a stream record'); continue; }
      const first = irHeaderPointers(c, record)[0];
      if (first === undefined) { drop('compiled: no block pointer'); continue; }
      const words = irBlockWords(c, first);
      const periodNs = irCarrier(c, record)?.periodNs;
      if (words === undefined || periodNs === undefined || periodNs === 0) {
        drop('compiled: no block or carrier'); continue;
      }
      decoded.push({ record, periodNs, train: fromFirstMark(pulsesOfWords(words)) });
    }
    return decoded;
  });

  // **Three routes in order, which is what section 126 does for a device's name and for the same
  // reason.** The name the config states, then the number overlap, then elimination once one group and
  // one appliance are left. Elimination is what reaches a group whose codes nothing here can read at
  // all, which is exactly the case the overlap cannot speak for.
  const ownerOf = new Map<number, number>();
  // An appliance the config has already named for another group is out of the vote's reach. Without
  // that, a group nothing reads is claimed by whichever appliance shares one number with it, which is a
  // vote of one, and it happened: the group holding every `Kreatel IP 22 Bit` record went to a Denon
  // receiver that the config names for a different group.
  const claimedByName = new Set(named.values());
  for (const [groupAt, decoded] of groups.entries()) {
    let vote = { hits: 0, at: -1 };
    for (const [at, a] of appliances.entries()) {
      if (claimedByName.has(at) && named.get(groupAt) !== at) continue;
      let hits = 0;
      for (const d of decoded) {
        if ([1, 0].some((pairs) => readings(d.train, pairs).some((k) => a.byValue.has(k.key)))) {
          hits += 1;
        }
      }
      if (hits > vote.hits) vote = { hits, at };
    }
    const stated = named.get(groupAt) ?? -1;
    if (stated >= 0 && vote.at >= 0) {
      if (stated === vote.at) attribution.agree += 1; else attribution.differ += 1;
    } else if (stated >= 0) attribution.namedOnly += 1;
    else if (vote.at >= 0) attribution.votedOnly += 1;
    const at = stated >= 0 ? stated : vote.at;
    if (at >= 0) ownerOf.set(groupAt, at);
  }
  const spareGroups = groups.map((_, i) => i).filter((i) => !ownerOf.has(i));
  const taken = new Set(ownerOf.values());
  const spareAppliances = appliances.map((_, i) => i).filter((i) => !taken.has(i));
  if (spareGroups.length === 1 && spareAppliances.length === 1) {
    ownerOf.set(spareGroups[0]!, spareAppliances[0]!);
    attribution.byElimination += 1;
  }

  for (const [groupAt, decoded] of groups.entries()) {
    const at = ownerOf.get(groupAt) ?? -1;
    if (at < 0) { drop('compiled: no appliance matches any number in the group'); continue; }
    const owner = appliances[at]!;
    for (const d of decoded) {
      let landed = false;
      let read = false;
      // Every number this record carries, under both header conventions, which is what a shared value
      // is decided against. Computed before the loops because it is a property of the record.
      const readKeys = new Set([1, 0].flatMap((pairs) => readings(d.train, pairs).map((r) => r.key)));
      // **A pulse distance reading that only matches by width waits for the biphase route**, section 164.
      // Merging adjacent durations, which the reader does now, gives a biphase code a plausible pulse
      // distance shape whenever two carrier halves fall next to each other: two RC5 records of this
      // sample come out as a mark carrier with a flat of 900 and bits of 880 and 1760, which is 880 twice.
      // Both land on a stated number only because the appliance has one command of that width, while
      // their biphase reading lands on the **value**. So the order is by strength of evidence and not by
      // shape: a number that matches beats a width that matches, whichever reader produced it.
      let byWidthOnly: Measured | undefined;
      /** Whether a reading landed on a stated number but its durations would not split. */
      let matched = false;
      for (const pairs of [1, 0]) {
        for (const r of readings(d.train, pairs)) {
          read = true;
          // **A family may carry its bits the other way up.** `Logitech 24 Bit` states the complement
          // of what our decoder reads, because its set bit is the shorter space. Where the complement
          // is what the appliance states, the frame recorded is theirs and the two carried lengths are
          // exchanged, so an encoder built from the entry emits this record again exactly.
          const flipped = complement(r.f.value, r.f.bits);
          const flippedKey = `${r.f.bits}:${flipped.toString(16)}`;
          const measured = timingsOfFrame(d.train, r.f, pairs);
          // **A code that states a `Start` frame is not matched by a reading that measured no lead
          // in**, section 170, and one record needs the rule: the JVC A-X5 states `JVC 16 Bit`
          // 0xC508 with a Start word and `Panasonic 16 Bit` 0x3AF7 with none, 0x3AF7 is 0xC508's
          // complement, and the appliance's one Panasonic record reads 0xC508 headerless. Without
          // the check the value join hands that record to JVC, whose 107 real records all open on
          // an 8400/4200 lead in. The word is the catalogue's own statement of the lead in, per
          // section 159's grammar, so the consistency is theirs and not an inference of ours.
          const headerless = measured !== undefined
            && measured.header[0] === 0 && measured.header[1] === 0;
          const statesStart = (family: string, key: string) => owner.codes.some((code) =>
            code.family === family && code.keys.includes(key) && code.words.includes('Start'));
          let asRead = familyOf(owner, r.key, readKeys);
          if (asRead !== undefined && headerless && statesStart(asRead, r.key)) asRead = undefined;
          let asFlipped = asRead === undefined
            ? familyOf(owner, flippedKey, readKeys) : undefined;
          if (asFlipped !== undefined && headerless && statesStart(asFlipped, flippedKey)) {
            asFlipped = undefined;
          }
          const widths = owner.byWidth.get(r.f.bits);
          const byWidth = asRead === undefined && asFlipped === undefined && widths?.size === 1
            ? [...widths][0] : undefined;
          const family = asRead ?? asFlipped ?? byWidth;
          if (family === undefined) continue;
          // **Remembered rather than dropped here**, section 165: a record whose durations do not split
          // also reaches the fall through below, so dropping in both places counted ten records twenty
          // times and read as though twenty had failed. One record, one reason, the specific one.
          if (measured === undefined) { matched = true; continue; }
          // Exchanging zero and one also exchanges the two marks where the mark rides with the
          // bit, section 170: the pair is the cell, so the halves travel together.
          const timings = asFlipped === undefined ? measured
            : { ...measured, zero: measured.one, one: measured.zero,
                ...(measured.oneMark === undefined ? {}
                  : { flat: measured.oneMark, oneMark: measured.flat }) };
          // **The record's own code, where exactly one qualifies**: the family's code containing
          // the joined key all of whose frames the record reads. Two codes sharing a first frame
          // are told apart by the rest, which is `familyOf`'s own rule reused for the identity, and
          // where several still qualify no code is claimed rather than the wrong one. Section 171
          // stage two: a tail item can then say "the code's frame at index k".
          const joinedKey = asFlipped === undefined ? r.key : flippedKey;
          const owning = owner.codes.filter((code) => code.family === family
            && code.keys.includes(joinedKey) && code.keys.every((k) => readKeys.has(k)));
          const candidate: Measured = { family, source: 'compiled',
            joinedBy: asRead === undefined && asFlipped === undefined ? 'width' : 'value',
            periodNs: d.periodNs, config: COMPILED_NAME, record: d.record,
            bits: r.f.bits, value: asFlipped === undefined ? r.f.value : flipped, timings,
            ...(owning.length === 1 ? { codeFrames: owning[0]!.frames } : {}) };
          if (candidate.joinedBy === 'width') { byWidthOnly ??= candidate; continue; }
          out.push(candidate);
          landed = true;
          break;
        }
        if (landed) break;
      }
      // **The biphase route, tried where no pulse distance reading matched.** Three families in this
      // sample carry the bit in which half of one cell the carrier is on, and section 162 measured that
      // the alignment, the polarity and the width are decided by which of them lands on a number the
      // appliance states. Every one that lands then rebuilds its record byte for byte.
      if (!landed) {
        for (const f of biphaseFrames(d.train)) {
          for (const bits of owner.byWidth.keys()) {
            if (bits > f.bits) continue;
            const mask = (1n << BigInt(bits)) - 1n;
            const low = f.value & mask;
            for (const setIsMark of [true, false]) {
              const value = setIsMark ? low : low ^ mask;
              const family = familyOf(owner, `${bits}:${value.toString(16)}`, readKeys);
              if (family === undefined) continue;
              // The leading bits this reading has over the stated width are lead in, so they move into
              // the prelude: two half cells per bit.
              const skipped = f.skipped + 2 * (f.bits - bits);
              const biphase = timingsOfBiphase(d.train, skipped, bits, setIsMark);
              if (biphase === undefined) { drop('compiled: the half cells are not one length'); continue; }
              out.push({ family, source: 'compiled', joinedBy: 'value',
                periodNs: d.periodNs, config: COMPILED_NAME, record: d.record,
                bits, value, biphase });
              landed = true;
              break;
            }
            if (landed) break;
          }
          if (landed) break;
        }
      }
      // **The sectioned reading, section 166: one width across several values.** `Samsung 38 Bit`
      // states two values per code and one width, and the record is one frame in two sections: a
      // header, sixteen cells, a structural 4470 space, twenty one more cells whose last is inside the
      // closing silence. Reading the structural space as section one's final set bit and the closing as
      // section two's makes 17 + 21 the stated 38 exactly, and lands all 35 records on their stated
      // pairs. The segments are cut by the same rule as everywhere else; what is particular here is
      // only how the boundary spaces are read back as bits.
      if (!landed && owner.sectioned.length > 0) {
        // Segmented over the merged train, section 164: the closing silence is longer than one stored
        // word can say, so on the raw words it becomes several boundary spaces in a row and the last
        // of them a trailing segment holding no frame at all.
        const segments = frameSegments(fromFirstMark(mergedIntervals(d.train)), false);
        const reads = segments.map((seg, at) => {
          const one = framesOfPulses(seg, at === 0 ? 1 : 0)
            .find((f) => f.carries === 'space');
          return one === undefined ? undefined : { bits: one.bits, value: one.value };
        });
        if (reads.length > 1 && reads.every((one) => one !== undefined)) {
          // **Every segment reads short by exactly its final set bit, and the arithmetic is uniform.**
          // With the boundary dropped, a non final section loses its last bit to the dropped boundary
          // space that was carrying it, and the final section loses its own to the closing silence the
          // decoder rightly reads as a gap. So each section is its read with a set bit appended, and it
          // is a set bit for the same reason the emitter demands one: no record shows the other case.
          const values = reads.map((one) => one!.value * 2n + 1n);
          const widths = reads.map((one) => one!.bits + 1);
          const total = widths.reduce((a, b) => a + b, 0);
          const code = owner.sectioned.find((one) => one.width === total
            && one.values.length === values.length
            && one.values.every((v, i) => v === values[i]));
          const timings = code === undefined ? undefined
            : sectionedTimings(d.train, widths);
          if (code !== undefined && timings !== undefined) {
            const value = values.reduce((v, one, i) => (v << BigInt(widths[i]!)) | one, 0n);
            out.push({ family: code.family, source: 'compiled', joinedBy: 'value',
              periodNs: d.periodNs, config: COMPILED_NAME, record: d.record,
              bits: total, value, timings });
            landed = true;
          }
        }
      }
      // **The long toggle reading, section 168**, tried where the appliance states three values at one
      // width and nothing else landed. The reading is structural, so the join is the closure: the three
      // wire values have to equal a stated triple exactly, under the one convention that fits all 46.
      if (!landed && owner.sectioned.some((one) => one.values.length === 3)) {
        const lt = longToggleReading(d.train);
        const code = lt === undefined ? undefined
          : owner.sectioned.find((one) => one.values.length === 3
            && one.values[0] === lt.values[0] && one.values[1] === lt.values[1]
            && one.values[2] === lt.values[2]);
        if (lt !== undefined && code !== undefined) {
          const bits = lt.shape.head.bits + 1 + lt.shape.data.bits;
          const value = (((lt.values[0] << 1n) | lt.values[1]) << BigInt(lt.shape.data.bits))
            | lt.values[2];
          out.push({ family: code.family, source: 'compiled', joinedBy: 'value',
            periodNs: d.periodNs, config: COMPILED_NAME, record: d.record,
            bits, value, longToggle: lt.shape, ltValues: lt.values });
          landed = true;
        }
      }
      // **The quaternary reading, section 169**, the same trigger and the same closure discipline: the
      // wire digits partitioned by the stated values' own digit counts have to equal a stated triple.
      if (!landed && owner.sectioned.some((one) => one.values.length > 1)) {
        const q = quadReading(d.train);
        if (q !== undefined) {
          const wire = q.values.map(Number);
          const code = owner.sectioned.find((one) => {
            // Partition the wire digits by each stated value's own quaternary digit count. The counts
            // come from the catalogue's raw digit strings, which `statedCode` preserves as values, so
            // they are recomputed here as the smallest count that holds the value, plus the family's
            // fixed field widths where the value is small. The honest test is the partition summing.
            const widths = one.values.map((v) => Math.max(1, Math.ceil(v.toString(4).length)));
            // A fixed field can be wider than its value needs, so try to grow the head fields to
            // absorb the slack, left to right, which is how leading zeros sit in a fixed field.
            const slack = wire.length - widths.reduce((a, b) => a + b, 0);
            if (slack < 0) return false;
            widths[0]! += slack;
            let cursor = 0;
            for (const [i, width] of widths.entries()) {
              const field = wire.slice(cursor, cursor + width)
                .reduce((v, digit) => v * 4n + BigInt(digit), 0n);
              if (field !== one.values[i]) return false;
              cursor += width;
            }
            return cursor === wire.length;
          });
          if (code !== undefined) {
            // The stated digit counts are the shape's, so the emitter needs no slack rule.
            const widths: number[] = [];
            let rest = wire.length;
            for (const v of code.values.slice().reverse()) {
              const need = Math.max(1, v.toString(4).length);
              widths.unshift(need); rest -= need;
            }
            widths[0]! += rest;
            out.push({ family: code.family, source: 'compiled', joinedBy: 'value',
              periodNs: d.periodNs, config: COMPILED_NAME, record: d.record,
              bits: 2 * wire.length,
              value: wire.reduce((v, digit) => (v << 2n) | BigInt(digit), 0n),
              quad: { ...q.shape, digits: widths }, qValues: code.values });
            landed = true;
          }
        }
      }
      // The deferred width match, taken where no biphase reading landed on a number.
      if (!landed && byWidthOnly !== undefined) { out.push(byWidthOnly); landed = true; }
      // **Two reasons, not one.** The old label said no reading matched a code, which was also what a
      // record nothing could read at all reported, and those need different work: one is a number
      // question and the other is the decoder's.
      if (!landed) {
        drop(matched ? 'compiled: the code is named and its durations do not split'
          : read ? 'compiled: no reading matches a code of the record\'s own appliance'
                 : 'compiled: no reading of ours at all, which is a biphase code or a long bit space');
      }
    }
  }
  console.log(`attribution: the config's own device name and the number overlap agree on `
    + `${attribution.agree} group(s) and differ on ${attribution.differ}; `
    + `${attribution.namedOnly} named where no number matched, `
    + `${attribution.votedOnly} matched where the config states no name, `
    + `${attribution.byElimination} by elimination\n`);
  return out;
}

for (const m of compiledRows()) byEntry.set(entryOf(m), [...(byEntry.get(entryOf(m)) ?? []), m]);

/**
 * The last pass: a record no reading of ours matches, read under a rhythm the other route measured.
 *
 * **This can confirm an entry and never create one**, which is what keeps it out of a circle. The family
 * and the number both come from Logitech, the durations come from a row measured elsewhere, and the test
 * is that emitting their number under those durations reproduces this record byte for byte. A wrong
 * rhythm fails it, and so does the wrong **polarity**, which is the part worth having: all four records
 * this rescues state 24 zero bits, and under the opposite polarity the same number would put a 500 where
 * the record has a 1000. So they are independent evidence for the polarity section 161 derived from the
 * complement, on four configs including two of the bench remotes' own.
 */
for (const row of unresolved) {
  let rescued: Measured | undefined;
  for (const [, list] of byEntry) {
    for (const m of list) {
      if (m.family !== row.family || m.timings === undefined) continue;
      // The width comes from the family's own name, as `statedCode` reads it, since there is no reading
      // of ours here to take it from.
      const read = statedCode(`G:${row.family}:()(0x${row.wanted.toString(16)})():3`);
      const bits = read?.frames[0]?.bits;
      if (bits === undefined) continue;
      let built: Pulse[];
      try { built = pulsesOfFrame(m.timings, bits, row.wanted); } catch { continue; }
      const same = built.length <= row.train.length
        && built.every((one, i) => row.train[i]!.mark === one.mark && row.train[i]!.us === one.us);
      if (!same) continue;
      rescued = { family: row.family, source: 'corpus', joinedBy: 'stated', periodNs: row.periodNs,
        config: row.config, record: row.record, bits, value: row.wanted, timings: m.timings };
      break;
    }
    if (rescued !== undefined) break;
  }
  if (rescued === undefined) {
    drop('no reading of ours carries their number, and no measured rhythm reproduces it');
    continue;
  }
  byEntry.set(entryOf(rescued), [...(byEntry.get(entryOf(rescued)) ?? []), rescued]);
  measured.add(`${rescued.config}:${rescued.record}`);
}

/** One frame period per entry, where every code of it agrees on one. */
const periods = new Map<string, number>();
for (const [entry, list] of byEntry) {
  const seen = new Set(list.map(framePeriod).filter((one) => one !== undefined));
  if (seen.size === 1) periods.set(entry, [...seen][0]!);
}

/**
 * Whether one set of durations reproduces this code's own rhythm, exactly or within a band.
 *
 * **Exact and near are two different questions and both matter.** An appliance's receiver tolerates a
 * few percent, so near enough is a rhythm that works; identical is what Logitech's own compiler would
 * have emitted. A table drawn from a family's commonest durations aims at the first, and only a compile
 * of that very appliance reaches the second.
 */
/**
 * The timings of a sectioned record, or `undefined` where they do not hold to the shape.
 *
 * `timingsOfFrame` rightly refuses these trains: their carried half holds three lengths, because the
 * structural spaces sit among the bit cells. So the boundary spaces are set aside first, by position,
 * which the section widths state; what is left must then satisfy exactly what every frame satisfies,
 * one flat length and at most two carried ones. Section 166.
 */
function sectionedTimings(train: readonly Pulse[], widths: readonly number[])
  : FrameTimings | undefined {
  const merged = fromFirstMark(mergedIntervals(train));
  const total = widths.reduce((a, b) => a + b, 0);
  if (merged.length !== 2 * (total + 1)) return undefined;
  const spaces = merged.filter((one) => !one.mark).map((one) => one.us);
  const marks = merged.filter((one) => one.mark).map((one) => one.us);
  const flat = new Set(marks.slice(1));
  if (flat.size !== 1) return undefined;
  // The section-final space positions, 1 based after the header's space at index 0.
  const finals: number[] = [];
  let at = 0;
  for (const width of widths) { at += width; finals.push(at); }
  const boundaries = new Set(finals.slice(0, -1).map((one) => spaces[one]!));
  if (boundaries.size !== 1) return undefined;
  const closing = spaces[finals[finals.length - 1]!]!;
  const cells = spaces.filter((_, i) => i > 0 && !finals.includes(i));
  const carried = [...new Set(cells)].sort((a, b) => a - b);
  if (carried.length > 2 || carried.length === 0) return undefined;
  return { header: [merged[0]!.us, merged[1]!.us], flat: [...flat][0]!,
    zero: carried[0]!, one: carried[carried.length - 1]!, carries: 'space',
    sections: widths, sectionSpace: [...boundaries][0]!, closing };
}

/**
 * The long toggle reading, section 168, tried where an appliance states three values at one width.
 *
 * Returns the shape and the three wire values, or `undefined` where the train is not of this kind.
 * The bit convention is fixed rather than tried, because 46 of 46 records matched under exactly one:
 * a set bit is the cell whose first half is silence, in all three regions.
 */
function longToggleReading(train: readonly Pulse[])
  : { shape: LongToggleTimings; values: [bigint, bigint, bigint] } | undefined {
  // The copies, split at the long silences; words under 100 us are the record's terminator pair and
  // are not part of any copy.
  const copies: Pulse[][] = [[]];
  const gaps: number[][] = [];
  for (const p of train) {
    if (p.us < 100) continue;
    if (!p.mark && p.us >= 10000) {
      if (copies[copies.length - 1]!.length === 0) { gaps[gaps.length - 1]?.push(p.us); continue; }
      gaps.push([p.us]); copies.push([]); continue;
    }
    copies[copies.length - 1]!.push(p);
  }
  const full = copies.filter((one) => one.length > 10);
  if (full.length < 2) return undefined;
  const sig = (one: Pulse[]) => one.map((p) => `${p.mark ? '+' : '-'}${p.us}`).join(' ');
  if (!full.every((one) => sig(one) === sig(full[0]!))) return undefined;
  if (!gaps.every((one) => one.join() === gaps[0]!.join())) return undefined;
  const copy = full[0]!;
  const leader: [number, number] = [copy[0]!.us, copy[1]!.us];
  if (!copy[0]!.mark || copy[1]!.mark) return undefined;
  // The half cell grid: the shortest word in the body is one half, and every word is one or two.
  const body = copy.slice(2);
  const unit = Math.min(...body.map((one) => one.us));
  const halves: { mark: boolean; us: number; wide: boolean }[] = [];
  for (const word of body) {
    const n = Math.round(word.us / unit);
    if (n !== 1 && n !== 2) return undefined;
    halves.push({ mark: word.mark, us: word.us, wide: n === 2 });
  }
  // The toggle is the unique adjacent pair of double words, one cell of two double halves.
  const wideAt = halves.flatMap((one, i) => one.wide ? [i] : []);
  if (wideAt.length !== 2 || wideAt[1]! !== wideAt[0]! + 1) return undefined;
  const [toggleAt] = wideAt;
  if ((toggleAt! % 2) !== 0) return undefined;
  const headHalves = halves.slice(0, toggleAt);
  const dataHalves = halves.slice(toggleAt! + 2);
  if (headHalves.length % 2 !== 0 || dataHalves.length % 2 !== 0) return undefined;
  // One bit per cell: set when the first half is silence.
  const bitsOf = (cells: { mark: boolean }[]): bigint => {
    let value = 0n;
    for (let i = 0; i < cells.length; i += 2) value = (value << 1n) | (cells[i]!.mark ? 0n : 1n);
    return value;
  };
  const head = bitsOf(headHalves);
  const toggle = halves[toggleAt!]!.mark ? 0n : 1n;
  const data = bitsOf(dataHalves);
  // The lengths, per region: head per kind, data per position, each one value or the reading refuses.
  const one = (list: number[]): number | undefined =>
    new Set(list).size === 1 ? list[0] : undefined;
  const headMark = one(headHalves.filter((h) => h.mark).map((h) => h.us));
  const headSpace = one(headHalves.filter((h) => !h.mark).map((h) => h.us));
  const toggleUs = one([halves[toggleAt!]!.us, halves[toggleAt! + 1]!.us]);
  const dataFirst = one(dataHalves.filter((_, i) => i % 2 === 0).map((h) => h.us));
  const dataSecond = one(dataHalves.filter((_, i) => i % 2 === 1).map((h) => h.us));
  if (headMark === undefined || headSpace === undefined || toggleUs === undefined
      || dataFirst === undefined || dataSecond === undefined) return undefined;
  return {
    shape: { leader, head: { mark: headMark, space: headSpace, bits: headHalves.length / 2 },
      toggle: toggleUs, data: { first: dataFirst, second: dataSecond, bits: dataHalves.length / 2 },
      gap: gaps[0] ?? [], copies: full.length },
    values: [head, toggle, data],
  };
}

/**
 * The quaternary reading, section 169, tried where an appliance states three values at one width.
 *
 * Structural like the long toggle one: the record must be one opening mark, cells of a space and a
 * constant mark whose spaces take exactly four lengths, a constant start digit of 0, and digit counts
 * that partition into the stated values. The digit order is the four space lengths ascending, which is
 * the assignment the closure confirms on every record.
 */
function quadReading(train: readonly Pulse[])
  : { shape: QuadTimings; values: bigint[] } | undefined {
  const body = [...fromFirstMark(train.filter((one) => one.us >= 100))];
  const opening = body[0];
  if (opening === undefined || !opening.mark) return undefined;
  // The cells, up to the first space that is not one of the four digit lengths.
  const spaces: number[] = [];
  const marks = new Set<number>();
  let at = 1;
  const lengths = new Set<number>();
  while (at + 1 < body.length) {
    const space = body[at]!, mark = body[at + 1]!;
    if (space.mark || !mark.mark) break;
    if (space.us >= 10000) break;
    spaces.push(space.us); marks.add(mark.us); lengths.add(space.us);
    at += 2;
  }
  if (lengths.size !== 4 || marks.size !== 1) return undefined;
  const gap = body.slice(at);
  if (gap.some((one) => one.mark)) return undefined;
  const sorted = [...lengths].sort((a, b) => a - b) as [number, number, number, number];
  const digits = spaces.map((us) => sorted.indexOf(us));
  if (digits[0] !== 0) return undefined;
  return {
    shape: { firstMark: opening.us, mark: [...marks][0]!, spaces: sorted,
      digits: [], gap: gap.map((one) => one.us) },
    values: digits.slice(1).map((d) => BigInt(d)),
  };
}

function reproduces(m: Measured, shape: Measured, tolerance = 0): boolean {
  const t = shape.timings;
  const b = shape.biphase;
  // A pulse distance shape cannot answer for a biphase record or the other way round, and the two
  // never mix inside one entry, so this is a guard rather than a case.
  if ((shape.longToggle === undefined) !== (m.longToggle === undefined)) return false;
  if ((shape.quad === undefined) !== (m.quad === undefined)) return false;
  if (shape.longToggle === undefined && shape.quad === undefined) {
    if ((t === undefined) !== (m.timings === undefined)) return false;
    if (t !== undefined && t.carries !== m.timings!.carries) return false;
  }
  const c = container(m.config);
  const first = c === undefined ? undefined : irHeaderPointers(c, m.record)[0];
  const words = first === undefined ? undefined : irBlockWords(c!, first);
  if (words === undefined) return false;
  let built: Pulse[];
  let original: readonly Pulse[];
  const train = fromFirstMark(pulsesOfWords(words));
  if (shape.quad !== undefined) {
    // The whole record word for word, gap included, like the long toggle shape, section 169.
    if (m.qValues === undefined) return false;
    try { built = pulsesOfQuad(shape.quad, m.qValues); } catch { return false; }
    original = train.slice(0, built.length);
  } else if (shape.longToggle !== undefined) {
    // Every copy and every gap, word for word and unmerged, which is the strongest reproduction in
    // this file: word boundaries are part of the claim, section 168. What stays outside it is the
    // leading silence, like every entry here, and the record's closing terminator pair of 1 and 0.
    if (m.ltValues === undefined) return false;
    try { built = pulsesOfLongToggle(shape.longToggle, m.ltValues); } catch { return false; }
    original = train.slice(0, built.length);
  } else if (t?.sections !== undefined) {
    // The whole train including the closing silence, because the final bit lives inside it. Merged,
    // section 164: the closing is longer than one stored word can say, so the record spells it as
    // several and an unmerged comparison would fail on the spelling rather than on the sound.
    if (m.timings?.sections === undefined) return false;
    try { built = pulsesOfFrame(t, m.bits, m.value); } catch { return false; }
    original = fromFirstMark(mergedIntervals(train));
  } else if (b !== undefined) {
    // The lead in plus one word per half cell, which is exactly what a record stores.
    built = pulsesOfBiphaseFrame(b, m.bits, m.value);
    original = train.slice(0, built.length);
  } else {
    // **The lead in pair is only there when the protocol has one.** A headerless family's frame is bit
    // cells and nothing else, so slicing two extra pulses off the front compares the rebuilt frame
    // against one bit cell too many and every record of it fails. That reported Sharp as 0 of 162.
    const headerPulses = t!.header[0] === 0 && t!.header[1] === 0 ? 0 : 2;
    original = train.slice(0, headerPulses + 2 * m.bits);
    const period = periods.get(entryOf(m));
    const used = t!.carries === 'mark' && period !== undefined
      ? { ...t!, closing: closingFor(t!, m.bits, m.value, period) }
      : t!;
    try { built = pulsesOfFrame(used, m.bits, m.value); } catch { return false; }
  }
  if (built.length !== original.length) return false;
  return built.every((p, i) => {
    const want = original[i]!;
    if (p.mark !== want.mark) return false;
    return tolerance === 0 ? p.us === want.us
      : Math.abs(p.us - want.us) <= Math.max(1, want.us * tolerance);
  });
}

/** The tightest band that still covers a whole entry, so the spread is a number and not a bound. */
const BANDS = [0, 0.001, 0.002, 0.005, 0.01, 0.02, 0.03, 0.05, 0.1];

interface Entry {
  family: string;
  /** The analyser's name for it, where the catalogue named it something else. */
  heardAs?: string;
  periodNs: number;
  timings?: FrameTimings;
  /** Set instead of `timings` where the family is biphase, section 162. */
  biphase?: BiphaseTimings;
  /** Set instead of both where the family is the long toggle shape, section 168. */
  longToggle?: LongToggleTimings;
  /** Set instead of all where the family is quaternary on the wire, section 169. */
  quad?: QuadTimings;
  period?: number;
  codes: number;
  exact: number;
  band: number;
  configs: readonly string[];
  sets: number;
  /** `both` is the one worth looking for: two routes with no shared code landing on one rhythm. */
  source: 'corpus' | 'compiled' | 'both';
  /** How many of its rows were tied to a family by bit width rather than by value. */
  byWidth: number;
  /** The whole block's shape past the frame, where the family's records agree on one, section 171. */
  tail?: BlockTail;
  /** How many records rebuild their whole first block from the entry plus their own value. */
  tailExact?: number;
  /** Why there is no tail, printed rather than serialized: the tests name the tailless set. */
  tailRefusal?: string;
  /**
   * The held block, the record's second pointer: what repeats for as long as the key is down, and
   * whose duration is the repeat rate the user feels, section 127. Same grammar as `tail`, measured
   * off the records that carry one, which is per command rather than per family.
   */
  held?: BlockTail;
  /** How many records rebuild their held block, out of how many carry one at all. */
  heldExact?: number;
  heldOf?: number;
  heldRefusal?: string;
}

/**
 * The last route: a biphase corpus record whose number their catalogue states somewhere.
 *
 * **Why this one needs no analyser answer.** The three biphase families were measured off the compiled
 * sample, and 109 records of two of the bench remotes' own configs are biphase and were never asked
 * about, because the analyser runs were sampled. Their numbers are in the catalogue anyway: the
 * appliance is a model, and `GetGlobalLanguageCommands` answers for a model rather than for an account.
 *
 * So the family comes from whichever catalogue appliance states the number, the durations come from a row
 * measured on the other route, and the test is that emitting their number under those durations rebuilds
 * this record byte for byte. A value collision would have to coincide with that family's exact durations,
 * which is why the pass is safe without a name to match on. Section 163.
 */
function biphaseFromCatalogue(configs: readonly string[]): Measured[] {
  // **Every sample's catalogue, pooled deliberately here and nowhere else.** This pass asks only "does
  // any catalogue appliance state this number", because the record it is naming belongs to somebody's
  // own remote and not to any of these appliances, so there is no owning appliance to scope it to. The
  // measurement pass above scopes strictly by appliance, which is what keeps a shared value from being
  // attributed to the wrong family.
  const appliances: Appliance[] = [];
  for (const sample of COMPILED_SAMPLES) {
    try {
      appliances.push(...(JSON.parse(readFileSync(sample.commands, 'utf8')) as
        { appliances: Appliance[] }).appliances);
    } catch { /* a sample with no catalogue beside it contributes nothing */ }
  }
  if (appliances.length === 0) return [];
  const stated = new Map<string, string>();
  for (const a of appliances) {
    for (const cmd of a.commands) {
      const read = statedCode(cmd.keyCode);
      if (read === undefined) continue;
      for (const f of read.frames) stated.set(`${f.bits}:${f.value.toString(16)}`, read.family);
    }
  }
  /** The biphase rows already measured, by family, which is where the durations come from. */
  const rhythms = new Map<string, BiphaseTimings>();
  for (const [, list] of byEntry) {
    for (const m of list) if (m.biphase !== undefined) rhythms.set(m.family, m.biphase);
  }
  const out: Measured[] = [];
  for (const name of configs) {
    const c = container(name);
    if (c === undefined) continue;
    for (const group of irGroups(c) ?? []) {
      for (const record of group.addresses) {
        if (irClass(c, record) !== IR_CLASS_STREAM) continue;
        // Already measured by one of the routes above, so nothing to add.
        if (measured.has(`${name}:${record}`)) continue;
        const first = irHeaderPointers(c, record)[0];
        if (first === undefined) continue;
        const words = irBlockWords(c, first);
        const periodNs = irCarrier(c, record)?.periodNs;
        if (words === undefined || periodNs === undefined || periodNs === 0) continue;
        const train = fromFirstMark(pulsesOfWords(words));
        let found: Measured | undefined;
        for (const f of biphaseFrames(train)) {
          for (let bits = f.bits; bits >= 8 && found === undefined; bits -= 1) {
            const mask = (1n << BigInt(bits)) - 1n;
            const low = f.value & mask;
            for (const setIsMark of [true, false]) {
              const value = setIsMark ? low : low ^ mask;
              const family = stated.get(`${bits}:${value.toString(16)}`);
              const rhythm = family === undefined ? undefined : rhythms.get(family);
              if (family === undefined || rhythm === undefined) continue;
              const built = pulsesOfBiphaseFrame(rhythm, bits, value);
              const same = built.length <= train.length
                && built.every((one, i) => train[i]!.mark === one.mark && train[i]!.us === one.us);
              if (!same) continue;
              found = { family, source: 'corpus', joinedBy: 'stated', periodNs,
                config: name, record, bits, value, biphase: rhythm };
              break;
            }
          }
          if (found !== undefined) break;
        }
        if (found !== undefined) out.push(found);
      }
    }
  }
  return out;
}

const fromCatalogue = biphaseFromCatalogue([...new Set(analysed)]);
console.log(`the catalogue route reads ${fromCatalogue.length} biphase record(s) `
  + `their analyser was never asked about\n`);
for (const m of fromCatalogue) {
  byEntry.set(entryOf(m), [...(byEntry.get(entryOf(m)) ?? []), m]);
}

/**
 * The record's whole first block, or undefined where it cannot be read. Merged for a pulse timing
 * shape and **unmerged for a biphase one**, section 164: two adjacent half cells of one kind are two
 * cells there, and merging them away makes no biphase frame ever match its own record.
 */
function wholeBlock(m: Measured, merged: boolean, slot = 0): Pulse[] | undefined {
  const c = container(m.config);
  const at = c === undefined ? undefined : irHeaderPointers(c, m.record)[slot];
  const words = at === undefined ? undefined : irBlockWords(c!, at);
  if (words === undefined || words.length === 0) return undefined;
  const train = pulsesOfWords(words);
  return [...fromFirstMark(merged ? mergedIntervals(train) : train)];
}

/** One candidate copy: a frame of the record's code, with or without its lead in. */
interface CopyToken { at: number; kind: 'full' | 'bare'; pulses: Pulse[]; }

/**
 * The copy tokens a record makes under the family shape: every frame its own code states, section
 * 171 stage two, each with its lead in and bare where the family has one to drop. A pulse width
 * copy excludes its closing space, which is the tail's to state, per `pulsesOfBlock`. The frames
 * default to the joined one where the join could not name exactly one code.
 */
function copyTokensOf(shape: Measured, m: Measured): CopyToken[] {
  const frames = m.codeFrames ?? [{ bits: m.bits, value: m.value }];
  const out: CopyToken[] = [];
  for (const [at, frame] of frames.entries()) {
    if (shape.timings !== undefined) {
      const t = shape.timings;
      // A sectioned frame is the whole block already, section 166, so there is no tail to speak of.
      if (t.sections !== undefined) continue;
      const emit = (timings: FrameTimings): Pulse[] | undefined => {
        try {
          return timings.carries === 'mark'
            ? pulsesOfFrame({ ...timings, closing: 1 }, frame.bits, frame.value).slice(0, -1)
            : pulsesOfFrame(timings, frame.bits, frame.value);
        } catch { return undefined; }
      };
      const full = emit(t);
      if (full !== undefined) out.push({ at, kind: 'full', pulses: full });
      if (t.header[0] !== 0 || t.header[1] !== 0) {
        const bare = emit({ ...t, header: [0, 0] });
        if (bare !== undefined) out.push({ at, kind: 'bare', pulses: bare });
      }
    } else if (shape.biphase !== undefined) {
      try { out.push({ at, kind: 'full', pulses: pulsesOfBiphaseFrame(shape.biphase, frame.bits, frame.value) }); }
      catch { /* a frame the shape cannot spell contributes no token */ }
    }
  }
  // Longest first, so a frame that happens to prefix another cannot shadow it, and full before bare
  // at equal length so a lead in is never read as a bare copy plus two literal words.
  return out.sort((a, b) => (b.pulses.length - a.pulses.length)
    || (a.kind === 'full' ? -1 : 1) - (b.kind === 'full' ? -1 : 1));
}

/** One token of a block: a copy of one of the code's frames, or a literal signed word, positive mark. */
type BlockToken = { copy: 'full' | 'bare'; at: number } | number;

function blockTokensOf(train: readonly Pulse[], copies: readonly CopyToken[]): BlockToken[] {
  const matches = (pos: number, want: readonly Pulse[]): boolean => {
    if (want.length === 0 || pos + want.length > train.length) return false;
    for (let i = 0; i < want.length; i += 1) {
      if (train[pos + i]!.mark !== want[i]!.mark || train[pos + i]!.us !== want[i]!.us) return false;
    }
    return true;
  };
  const out: BlockToken[] = [];
  let pos = 0;
  while (pos < train.length) {
    const hit = copies.find((one) => matches(pos, one.pulses));
    if (hit !== undefined) { out.push({ copy: hit.kind, at: hit.at }); pos += hit.pulses.length; continue; }
    const p = train[pos]!;
    out.push(p.mark ? p.us : -p.us);
    pos += 1;
  }
  return out;
}

/**
 * The block tail a family's records agree on, or the reason they do not, section 171.
 *
 * **The model is what the tail shape census of 25 August 2026 measured.** A block is the frame in
 * one or more copies, literal words between and after them, and pad spaces. Within one record every
 * pad takes one value plus a constant per position extra (the block's final space is stored one
 * microsecond long across families), and that value is solved from a constant total block duration.
 * JVC 16 Bit, Thomson 12 Bit Toggle and Sony's three families all show exactly that, and it is why
 * no per copy frame period is needed: every copy carries the same value, so padding each copy and
 * sharing one pad value are the same statement.
 *
 * **The refusals are the rail.** A literal is only believed value independent when records of
 * different values state it identically, so a family whose tail holds a second, value dependent
 * frame (the duals, and section 152's systematic variants) refuses here rather than having one
 * record's second command replayed for every value. And a family of one value cannot show its tail
 * is the family's rather than the value's, so it refuses too.
 */
function blockTailOf(list: readonly Measured[], shape: Measured, slot = 0)
  : { tail: BlockTail; exact: number; of: number } | { refusal: string } {
  if (shape.longToggle !== undefined || shape.quad !== undefined
    || shape.timings?.sections !== undefined) {
    return { refusal: 'the shape already reproduces the whole record' };
  }
  const merged = shape.biphase === undefined;
  const rows: { m: Measured; tokens: BlockToken[]; total: number }[] = [];
  for (const m of list) {
    const copies = copyTokensOf(shape, m);
    const train = copies.length === 0 ? undefined : wholeBlock(m, merged, slot);
    if (train === undefined) continue;
    const tokens = blockTokensOf(train, copies);
    // A record that does not open with the family frame is a record of another duration set, and
    // its all literal token list would be a giant value dependent pattern, so it drops out here and
    // is counted by `exact` below like every other failure. **The first block only**: a held block
    // may hold no copy at all, Toshiba's being its ditto frame alone, and there the value diversity
    // gate below is what establishes the literals are the family's rather than the value's.
    if (slot === 0 && typeof tokens[0] === 'number') continue;
    rows.push({ m, tokens, total: train.reduce((n, one) => n + one.us, 0) });
  }
  if (rows.length === 0) {
    return { refusal: slot === 0 ? 'no record opens with the family frame'
      : 'no record carries this block' };
  }
  const patternOf = (tokens: BlockToken[]) =>
    tokens.map((t) => (typeof t === 'number' ? (t > 0 ? '+' : '-') : `${t.copy}@${t.at}`)).join(' ');
  const groups = new Map<string, typeof rows>();
  for (const r of rows) {
    const k = patternOf(r.tokens);
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  // Commonest pattern, like the commonest duration set: one odd record cannot decide the tail.
  const debug = process.env['TAILS_DEBUG'];
  if (debug !== undefined && list[0]!.family.includes(debug)) {
    console.log(`\n[tails] ${list[0]!.family}: ${list.length} records, ${rows.length} tokenized,`
      + ` ${groups.size} pattern(s), ${list.filter((m) => m.codeFrames !== undefined).length}`
      + ` with a code identity`);
    for (const [k, of] of [...groups.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 5)) {
      const values = new Set(of.map((r) => r.m.value.toString(16)));
      console.log(`  x${of.length} (${values.size} value(s), [${[...new Set(of.map((r) => r.m.config))]}]):`
        + ` ${k.length > 140 ? k.slice(0, 140) + '...' : k}`);
    }
  }
  // **Value diversity beats size**: a pattern shown by six values is better evidence of the
  // family's shape than one shown by ten records of a single value, because the whole point of the
  // grouping is to establish that the tail does not depend on the value. Pioneer 32 Bit is the case:
  // ten corpus records of one command against nine records of six commands with the clean shape.
  // A record's identity is its whole code where the join named one, because a dual family's records
  // all share their joined frame and differ only in the second, section 171 stage two: counting the
  // joined value alone would call two different commands one value.
  const valuesOf = (of: typeof rows) => new Set(of.map((r) =>
    r.m.codeFrames?.map((f) => `${f.bits}:${f.value.toString(16)}`).join('_')
      ?? `${r.m.bits}:${r.m.value.toString(16)}`));
  const group = [...groups.values()]
    .sort((a, b) => (valuesOf(b).size - valuesOf(a).size) || (b.length - a.length))[0]!;
  const values = valuesOf(group);
  if (group.length < 2 || values.size < 2) {
    return { refusal: 'one value cannot show the tail is the family\'s' };
  }
  const width = group[0]!.tokens.length;
  const varying: number[] = [];
  for (let at = 0; at < width; at += 1) {
    const t0 = group[0]!.tokens[at]!;
    if (typeof t0 !== 'number') continue;
    if (!group.every((r) => r.tokens[at] === t0)) varying.push(at);
  }
  let total: number | undefined;
  let copyPeriod: number | undefined;
  const extras = new Map<number, number>();
  if (varying.length > 0) {
    if (group.some((r) => varying.some((at) => (r.tokens[at] as number) > 0))) {
      return { refusal: 'a varying word is a mark, which no pad can be' };
    }
    // First reading: the pads share one value per record, solved from a constant total.
    let shared = true;
    for (const r of group) {
      const value = Math.min(...varying.map((at) => -(r.tokens[at] as number)));
      for (const at of varying) {
        const extra = -(r.tokens[at] as number) - value;
        const known = extras.get(at);
        if (known === undefined) extras.set(at, extra);
        else if (known !== extra) { shared = false; break; }
      }
      if (!shared) break;
    }
    if (shared) {
      const totals = new Set(group.map((r) => r.total));
      if (totals.size !== 1) return { refusal: 'pads without a constant total block duration' };
      total = [...totals][0]!;
    } else {
      // Second reading, section 171: each pad stretches its own copy to a constant period. Only
      // distinguishable from the first where a block's copies differ in duration, which the Sharp
      // 15 families' alternating pair of frames does: their two gaps differ within one record.
      extras.clear();
      const durationAt = (r: (typeof group)[number], at: number): number | undefined => {
        // The duration from the most recent copy's first word through the pad at `at`.
        let sum = 0;
        for (let back = at; back >= 0; back -= 1) {
          const token = r.tokens[back]!;
          if (typeof token === 'number') { sum += Math.abs(token); continue; }
          const hit = copyTokensOf(shape, r.m).find((one) =>
            one.at === token.at && one.kind === token.copy);
          if (hit === undefined) return undefined;
          return sum + hit.pulses.reduce((n, one) => n + one.us, 0);
        }
        return undefined;
      };
      let period: number | undefined;
      for (const r of group) {
        const periods = varying.map((at) => durationAt(r, at));
        if (periods.some((one) => one === undefined)) {
          return { refusal: 'a pad with no copy before it cannot take the copy period rule' };
        }
        const base = Math.min(...(periods as number[]));
        if (period === undefined) period = base;
        else if (period !== base) {
          return { refusal: 'the varying spaces share neither one pad value nor one copy period' };
        }
        for (const [i, at] of varying.entries()) {
          const extra = (periods[i] as number) - base;
          const known = extras.get(at);
          if (known === undefined) extras.set(at, extra);
          else if (known !== extra) {
            return { refusal: 'the varying spaces share neither one pad value nor one copy period' };
          }
        }
      }
      copyPeriod = period;
    }
  }
  const items: BlockTailItem[] = [];
  let run: number[] = [];
  const flush = () => { if (run.length > 0) { items.push({ words: run }); run = []; } };
  group[0]!.tokens.forEach((t, at) => {
    if (typeof t !== 'number') {
      flush();
      // `exactOptionalPropertyTypes` and row compactness both want the default index absent.
      items.push(t.at === 0 ? { copy: t.copy } : { copy: t.copy, at: t.at });
      return;
    }
    if (varying.includes(at)) { flush(); items.push({ pad: extras.get(at)! }); return; }
    run.push(t);
  });
  flush();
  const tail: BlockTail = { items, ...(total === undefined ? {} : { total }),
    ...(copyPeriod === undefined ? {} : { copyPeriod }) };
  // The count that carries the claim: whole blocks rebuilt from the family shape plus each record's
  // own value, compared word for word against what the record stores, over the whole list.
  let exact = 0;
  let of = 0;
  for (const m of list) {
    const train = wholeBlock(m, merged, slot);
    if (train === undefined) continue;
    of += 1;
    let built: Pulse[];
    const frames = m.codeFrames ?? [{ bits: m.bits, value: m.value }];
    try { built = pulsesOfBlock(shape, frames, tail); } catch { continue; }
    if (built.length === train.length
      && built.every((p, i) => p.mark === train[i]!.mark && p.us === train[i]!.us)) exact += 1;
  }
  return { tail, exact, of };
}

/**
 * The reading that describes an entry: its records grouped by shape, and the commonest group's.
 *
 * Commonest rather than first, so one odd appliance cannot decide an entry. Extracted because the
 * catalogue naming pass below needs the same shape the row is built from, and two copies of that
 * selection would be two copies of a derivation.
 */
function representative(list: Measured[]): { sets: Map<string, Measured[]>; shape: Measured } {
  const sets = new Map<string, Measured[]>();
  for (const m of list) sets.set(key(m), [...(sets.get(key(m)) ?? []), m]);
  const best = [...sets.values()].sort((a, b) => b.length - a.length)[0]!;
  return { sets, shape: best[0]! };
}

/**
 * Name every measured rhythm by Logitech's **catalogue** rather than by their analyser.
 *
 * **This is the fix for all three of the analyser named entries, and all three were wrong.** A corpus
 * measured entry took its family from `row.theirs`, the analyser's answer, and section 160 retired that
 * as evidence for a rhythm: it names a family correctly for durations their own compiler never emits.
 * Their **catalogue** states the rhythm outright, so the rhythm can be looked up in it, and the three
 * came back `Sharp 48 Bit 2`, `PanasonicV2 48 Bit` and `Toshiba 32 Bit`, with no ambiguity and nothing
 * hardcoded. Two of them then merge with the compiled entry of the same family, which is what turns a
 * duplicate row into a second route measuring one family.
 *
 * **It runs per shape and not per entry, which is what the data asked for.** The group their analyser
 * called `MemorexO1 32 Bit` holds three rhythms, and one of them, three records of an arch 8
 * configuration, is Logitech's **real** `MemorexO1 32 Bit` to the microsecond: 9000/4500 with 560, 560
 * and 1690, where the other 727 records carry Toshiba's 8990/4490 with 568, 552 and 1662. Renaming the
 * whole group would have buried those three under Toshiba's name and taken its exactness from 622 of 622
 * to 703 of 730 to do it. So a shape the catalogue names becomes its own entry.
 *
 * **A shape the catalogue does not name follows the majority**, which keeps the existing design: an
 * entry deliberately absorbs a little variation between remotes and states it as `spread`, and the 24
 * records of the two Harmony 700 configurations that read 562/562/1688 are that, not a fourth family.
 * The rule is therefore Logitech's statement where they make one and today's behaviour where they do
 * not, with no threshold of ours anywhere in it.
 *
 * A rhythm the catalogue does not hold at all keeps the name it had, because an absence means either
 * that Logitech states no such family or that its shape is one the converter still refuses, and those
 * two cannot be told apart. An **ambiguous** rhythm keeps its name too, since a guess is worse than an
 * old name.
 */
function nameByCatalogue(catalogue: Map<string, CatalogueFamily[]>): {
  readonly renamed: { from: string; to: string; codes: number }[];
  readonly ambiguous: { from: string; among: string[] }[];
  readonly absent: string[];
} {
  const renamed: { from: string; to: string; codes: number }[] = [];
  const ambiguous: { from: string; among: string[] }[] = [];
  const absent: string[] = [];
  /**
   * The one family the catalogue gives this shape, or undefined for none and for unbroken ambiguity.
   *
   * **The analyser breaks a catalogue tie and nothing else does.** Three records here carry
   * 9000/4500 with 560, 560 and 1690, which Logitech states for `MemorexO1 32 Bit` and for `PDP 32 Bit`
   * alike, and their analyser called them MemorexO1. Two sources naming the same family out of two
   * candidates is this project's ordinary standard for believing an attribution, where either alone is
   * not: section 160 retired the analyser for the **rhythm**, not for the name, and the catalogue is
   * being asked here for the rhythm.
   */
  const named = (m: Measured, heard: string): string | undefined => {
    const hits = familiesOfRhythm(catalogue, m.periodNs, m, m.bits);
    if (hits.length === 1) return hits[0]!.family;
    return hits.find((one) => one.family === heard)?.family;
  };
  for (const list of [...byEntry.values()]) {
    const { sets, shape } = representative(list);
    // A biphase entry is looked up too, since section 227's second pass reads the catalogue's 105
    // biphase definitions and our four rows agree with theirs pulse for pulse. The quad and long toggle
    // shapes have no reading of their definitions yet, so those keep whatever name they had.
    if (shape.timings === undefined && shape.biphase === undefined) continue;
    const was = list[0]!.family;
    const hits = familiesOfRhythm(catalogue, shape.periodNs, shape, shape.bits);
    if (hits.length === 0) absent.push(was);
    else if (hits.length > 1 && !hits.some((one) => one.family === was)) {
      ambiguous.push({ from: was, among: hits.map((one) => one.family) });
    }
    // The majority's name where the catalogue gives one, otherwise the name the entry already had.
    const majority = named(shape, was) ?? was;
    for (const set of sets.values()) {
      const to = named(set[0]!, was) ?? majority;
      if (to === was) continue;
      renamed.push({ from: was, to, codes: set.length });
      for (const m of set) { m.heardAs = m.family; m.family = to; }
    }
  }
  // Re-key, which is what merges a renamed shape onto the entry the compiler already measured, and what
  // gives a shape named differently from its group an entry of its own.
  const merged = new Map<string, Measured[]>();
  for (const list of byEntry.values()) {
    for (const m of list) merged.set(entryOf(m), [...(merged.get(entryOf(m)) ?? []), m]);
  }
  byEntry.clear();
  for (const [at, list] of merged) byEntry.set(at, list);
  return { renamed, ambiguous, absent };
}

/**
 * The catalogue, or a refusal, and the refusal covers three cases with one message.
 *
 * No checkout, a `HARMONY_IR_ARCHIVE` pointing at nothing, and a schema version this reader does not
 * know all mean the same thing here: the names cannot be checked. The first version of this guard tested
 * only for `undefined`, so an environment variable pointing at a missing directory gave a stack trace
 * where it should have given the instruction.
 */
function catalogueOrRefuse(): Map<string, CatalogueFamily[]> {
  try {
    if (IR_ARCHIVE === undefined) throw new ArchiveError('no checkout found');
    return catalogueByRhythm(IR_ARCHIVE);
  } catch (why) {
    if (!(why instanceof ArchiveError)) throw why;
    console.error(`no usable infrared archive: ${why.message}.`);
    console.error('A measured rhythm is named by Logitech\'s own catalogue, so without it this table');
    console.error('would carry their analyser\'s names, and those were wrong three times out of three.');
    console.error('Clone logitech-harmony-ir-archive alongside the repository or set HARMONY_IR_ARCHIVE.');
    process.exit(1);
  }
}
const naming = nameByCatalogue(catalogueOrRefuse());
console.log(`\nnamed against Logitech's catalogue: ${naming.renamed.length} renamed, `
  + `${naming.ambiguous.length} ambiguous and left alone, ${naming.absent.length} not in it`);
for (const one of naming.renamed) {
  console.log(`  ${one.from} -> ${one.to}  (${one.codes} codes, their analyser's name was the old one)`);
}
for (const one of naming.ambiguous) console.log(`  ${one.from} is any of ${one.among.join(', ')}`);

const entries: Entry[] = [];
for (const [entry, list] of [...byEntry.entries()].sort((a, b) => b[1].length - a[1].length)) {
  const { sets, shape } = representative(list);
  const band = BANDS.find((b) => list.every((m) => reproduces(m, shape, b)));
  const tailed = blockTailOf(list, shape);
  const held = blockTailOf(list, shape, 1);
  entries.push({
    family: list[0]!.family,
    ...(list.find((m) => m.heardAs !== undefined) === undefined ? {}
      : { heardAs: list.find((m) => m.heardAs !== undefined)!.heardAs! }),
    periodNs: list[0]!.periodNs,
    ...(shape.timings === undefined ? {} : { timings: shape.timings }),
    ...(shape.biphase === undefined ? {} : { biphase: shape.biphase }),
    ...(shape.longToggle === undefined ? {} : { longToggle: shape.longToggle }),
    ...(shape.quad === undefined ? {} : { quad: shape.quad }),
    ...(periods.get(entry) === undefined ? {} : { period: periods.get(entry)! }),
    codes: list.length,
    exact: list.filter((m) => reproduces(m, shape)).length,
    band: band ?? 1,
    configs: [...new Set(list.map((m) => m.config))],
    sets: sets.size,
    source: list.every((m) => m.source === 'corpus') ? 'corpus'
      : list.every((m) => m.source === 'compiled') ? 'compiled' : 'both',
    byWidth: list.filter((m) => m.joinedBy === 'width').length,
    ...('tail' in tailed ? { tail: tailed.tail, tailExact: tailed.exact }
      : { tailRefusal: tailed.refusal }),
    ...('tail' in held ? { held: held.tail, heldExact: held.exact, heldOf: held.of }
      : { heldRefusal: held.refusal }),
  });
  if (detail) {
    for (const [k, of] of [...sets.entries()].sort((a, b) => b[1].length - a[1].length)) {
      console.log(`  ${String(of.length).padStart(4)}  ${k}  [${[...new Set(of.map((m) => m.config))]}]`);
    }
  }
}

console.log(`${rows} codes in ${files.length} analyser reports, ${named} of them named a protocol\n`);
const head = `${'protocol family'.padEnd(20)} ${'kHz'.padStart(5)} ${'codes'.padStart(6)} `
  + `${'sets'.padStart(5)} ${'period'.padStart(7)} ${'exact'.padStart(11)} ${'spread'.padStart(7)}`;
console.log(head);
console.log('-'.repeat(head.length));
for (const e of entries) {
  console.log(`${e.family.padEnd(20)} ${(Math.round(1e7 / e.periodNs) / 10).toFixed(1).padStart(5)} `
    + `${String(e.codes).padStart(6)} ${String(e.sets).padStart(5)} `
    + `${(e.period === undefined ? 'n/a' : String(e.period)).padStart(7)} `
    + `${`${e.exact}/${e.codes}`.padStart(11)} ${`${(e.band * 100).toFixed(1)}%`.padStart(7)}`);
}
console.log('-'.repeat(head.length));
const codes = entries.reduce((n, e) => n + e.codes, 0);
const exact = entries.reduce((n, e) => n + e.exact, 0);
console.log(`${'total'.padEnd(20)} ${''.padStart(5)} ${String(codes).padStart(6)} `
  + `${''.padStart(5)} ${''.padStart(7)} ${`${exact}/${codes}`.padStart(11)}`);

console.log('\nnot measured, and why:');
for (const [why, n] of [...dropped.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${String(n).padStart(4)}  ${why}`);
}

// The whole block per family, section 171: what follows the frame, and how many records rebuild
// their whole first block from the entry plus their own value.
console.log('\nthe whole block, per family:');
const tailSummary = (tail: BlockTail): string => {
  const parts = tail.items.map((item) => {
    if ('copy' in item) return (item.copy === 'full' ? 'F' : 'f') + (item.at === undefined ? '' : `@${item.at}`);
    if ('words' in item) return item.words.map((w) => (w > 0 ? `+${w}` : String(w))).join(' ');
    return item.pad === 0 ? 'pad' : `pad+${item.pad}`;
  }).join('  ');
  if (tail.copyPeriod !== undefined) return `${parts}  (copy period ${tail.copyPeriod})`;
  return tail.total === undefined ? parts : `${parts}  (total ${tail.total})`;
};
for (const e of entries) {
  if (e.tail !== undefined) {
    console.log(`  ${e.family.padEnd(30)} ${`${e.tailExact}/${e.codes}`.padStart(9)}  ${tailSummary(e.tail)}`);
  }
}
console.log('\nno block tail, and why:');
for (const e of entries) {
  if (e.tail === undefined) {
    console.log(`  ${e.family.padEnd(30)} ${String(e.codes).padStart(5)}  ${e.tailRefusal}`);
  }
}

// The held block, section 127: the record's second pointer, per family, over the records that
// carry one. Whether a command has one at all is the command's own property.
console.log('\nthe held block, per family:');
for (const e of entries) {
  if (e.held !== undefined) {
    console.log(`  ${e.family.padEnd(30)} ${`${e.heldExact}/${e.heldOf}`.padStart(9)}  ${tailSummary(e.held)}`);
  }
}
console.log('\nno held block, and why:');
for (const e of entries) {
  if (e.held === undefined) {
    console.log(`  ${e.family.padEnd(30)} ${String(e.codes).padStart(5)}  ${e.heldRefusal}`);
  }
}

/** The head of the generated file, kept here so the generator and its output cannot drift. */
const GENERATED = `/**
 * What rhythm each protocol family uses, so a code stated as a name and a number can be emitted.
 *
 * **Generated by \`packages/config/bin/protocols.ts --write\`, do not edit by hand.** \`make protocols\`
 * prints the measurement and \`--write\` puts it here, the same arrangement as the glyph table.
 *
 * **Why this file has to exist.** Logitech's device database gives a protocol name and a number and never
 * the rhythm: the raw field was null on all 419 commands ever fetched. So a device taken from their
 * catalogue cannot be written to a remote without knowing what "Sony 12 Bit" sounds like. Section 152
 * measured that the durations can be copied off any other code of the same **appliance**, which serves a
 * config that already drives it and cannot serve a document starting from nothing.
 *
 * **An entry is a family at a carrier frequency**, because a rhythm is only a rhythm at a frequency and
 * that is how a family is looked up in Logitech's catalogue. It is **not** because a family arrives at
 * two of them: that reading came from two entries their analyser both called SharpO1 48 Bit, which are
 * \`Sharp 48 Bit 2\` at 38 kHz and \`PanasonicV2 48 Bit\` at 36.4 kHz, and Logitech states one carrier
 * per family.
 *
 * **\`framePeriod\` replaces the closing space rather than tabling it.** On a pulse width protocol the
 * space that closes the last pair pads the frame out to a constant total, so it is shorter by one bit's
 * worth for every one bit the code carries. Tabling it made Sony 12 Bit look like three protocols over
 * three codes; computing it from the period makes it one. Both Sony families come out at exactly 45000
 * microseconds, which is the published frame period of that protocol and was not fitted to.
 *
 * **A family is named by Logitech's catalogue, and their analyser's name is kept beside it as
 * \`heardAs\`.** This said the table held both names for one rhythm because there was no rule for which a
 * caller would ask with. There is a rule: the catalogue **states** the rhythm, so the rhythm identifies
 * the family, and \`nameByCatalogue\` does that lookup. It moved four groups, of which their analyser had
 * named three outright wrongly, and the fourth apart from a family it had merged into. Their two
 * vocabularies still differ, section 159, which is what \`heardAs\` is for.
 *
 * **\`exact\` and \`spread\` are what the entry is worth, and they are two different claims.** \`exact\` is
 * how many of its codes this rhythm reproduces to the microsecond, which is what Logitech's own compiler
 * emitted. \`spread\` is the tightest band that covers all of them, which is what an appliance's receiver
 * cares about. An entry with a spread of 0.02 will be accepted by the equipment and will not be byte
 * identical to a config Logitech built.
 */
import type { FrameCarrier, FrameShape } from './irframe.ts';

/**
 * One family of infrared codes, in Logitech's name for it: its carrier, how its bits are sent, and what follows
 * a code.
 */
export interface StatedProtocol {
  /** Logitech's own name for it, as their analyser and their catalogue spell it. */
  readonly family: string;
  /** The carrier as a record states it, a period in nanoseconds. 38 kHz is 26315. */
  readonly periodNs: number;
  /**
   * \`[0, 0]\` where the protocol has no lead in and opens on its first bit cell.
   *
   * **Absent, with \`flat\`, \`zero\`, \`one\` and \`carries\`, on a biphase family**, which has none of
   * them: see \`biphase\` below. A row has one shape or the other and never both, and
   * \`test/infrared/stated.test.ts\` asserts that.
   */
  readonly header?: readonly [number, number];
  readonly flat?: number;
  /**
   * The opening burst, where the protocol makes it longer than the rest.
   *
   * Only the Sharp family here does, 270 against 260 on every record of it, and it matters because
   * without it a rebuilt code differs from what their compiler emits on its very first pulse.
   */
  readonly firstMark?: number;
  /**
   * The mark of a **set** cell, on the three families whose mark rides with its own cell's bit. \`flat\` is then the clear cell's mark. Absent everywhere the flat half really is
   * one length.
   *
   * @privateRemarks
   * section 170.
   */
  readonly oneMark?: number;
  /**
   * The cell states its carried half **first**, so a pair goes out as (carried, constant).
   *
   * \`FrameTimings.carriedFirst\` in \`irframe.ts\` carries the argument. The short of it: this spelling is
   * needed only where storing the pair the other way round would change the wire, which is seven of the
   * 37 families that state it this way, and **no measured row sets it**, our corpus decoder reading a
   * stored train as (mark, space) pairs by construction.
   *
   * @privateRemarks
   * Section 230.
   */
  readonly carriedFirst?: boolean;
  readonly zero?: number;
  readonly one?: number;
  readonly carries?: FrameCarrier;
  /** The constant total a pulse width frame is padded out to, absent on a pulse distance one. */
  readonly framePeriod?: number;
  /**
   * The whole first block past the frame: the frame in its copies (\`full\` with the
   * lead in, \`bare\` without), literal words (signed microseconds, positive a mark), and pad
   * spaces sharing one per record value plus the stated extra, solved from \`total\`. Absent where
   * the family's records do not agree on one shape, and \`blockOfStatedCode\` refuses such a
   * family rather than guessing, because a tail can hold a second command.
   *
   * **On a \`source: 'stated'\` row this is derived from Logitech's own definition rather than
   * measured**, and \`tailExact\` is absent there because there is nothing to have
   * rebuilt. The derivation reproduces all 29 measured blocks to the microsecond, which is the
   * reason to believe it; a stated row only carries one where the definition also states how many
   * times a repetition is sent, since that half is stated on 39 of their 684 definitions.
   *
   * @privateRemarks
   * section 228; section 171; section 152.
   */
  readonly tail?: {
    readonly items: readonly ({
      readonly copy: 'full' | 'bare';
      readonly at?: number;
      /** Which of the family's rhythms this copy goes out in, indexing \`also\` offset by one. */
      readonly shape?: number;
    }
      | {
        readonly words: readonly number[];
        /** These words are the following copy's own lead in, so its copy period counts them, \`BlockTailItem\`. */
        readonly ofCopy?: boolean;
      }
      | {
        readonly pad: number;
        /**
         * This pad's own copy period, overriding the block's.
         *
         * @privateRemarks
         * section 233.
         */
        readonly period?: number;
      })[];
    readonly total?: number;
    readonly copyPeriod?: number;
  };
  /** How many of the family's records rebuild their whole first block from this entry. */
  readonly tailExact?: number;
  /**
   * The held block, the record's second pointer: what repeats for as long as the key is down, and
   * whose duration is the repeat rate the user feels. Same shape as \`tail\`. Whether
   * a record carries one at all is the command's own property, so \`heldOf\` states the population
   * On a stated row it is derived from Logitech's definition rather than measured, and every stated row
   * carries one, a repetition holding no count.
   * this was measured over, and Toshiba's is its ditto frame alone with no copy in it.
   *
   * @privateRemarks
   * section 127.
   */
  readonly held?: {
    readonly items: readonly ({
      readonly copy: 'full' | 'bare';
      readonly at?: number;
      /** Which of the family's rhythms this copy goes out in, indexing \`also\` offset by one. */
      readonly shape?: number;
    }
      | {
        readonly words: readonly number[];
        /** These words are the following copy's own lead in, so its copy period counts them, \`BlockTailItem\`. */
        readonly ofCopy?: boolean;
      }
      | {
        readonly pad: number;
        /**
         * This pad's own copy period, overriding the block's.
         *
         * @privateRemarks
         * section 233.
         */
        readonly period?: number;
      })[];
    readonly total?: number;
    readonly copyPeriod?: number;
  };
  readonly heldExact?: number;
  readonly heldOf?: number;
  /**
   * The first transmission at **one** repetition: what precedes the repetition, then one of it. Written on a
   * stated row whose definition states no repeat count, where \`tail\` is not.
   *
   * **Why a field of its own and not a \`tail\` at a count of 1.** A \`tail\` is the compiler's first block, the
   * repetition sent as many times as the family's count, and a builder of a compiled configuration sends it as
   * it stands; written at a count nobody stated, it would be the guess the paragraph on stated rows refuses.
   * This is the same block with the count left out, which is all a reader that takes the count from somewhere
   * else needs: a Harmony Touch sends a code as many times as the device says and never reads a family's own,
   * so \`definitionOfRow\` in \`families/harmony-touch/definition.ts\` takes the start group from it. Nothing that builds
   * a compiled configuration reads it.
   */
  readonly opening?: {
    readonly items: readonly ({
      readonly copy: 'full' | 'bare';
      readonly at?: number;
      /** Which of the family's rhythms this copy goes out in, indexing \`also\` offset by one. */
      readonly shape?: number;
    }
      | {
        readonly words: readonly number[];
        /** These words are the following copy's own lead in, so its copy period counts them, \`BlockTailItem\`. */
        readonly ofCopy?: boolean;
      }
      | {
        readonly pad: number;
        /**
         * This pad's own copy period, overriding the block's.
         *
         * @privateRemarks
         * section 233.
         */
        readonly period?: number;
      })[];
    readonly total?: number;
    readonly copyPeriod?: number;
  };
  /**
   * A biphase family, where the bit is in **which half** of one cell the carrier is on.
   * There is no lead in pair, no constant half and no two carried lengths, so none of the
   * fields above apply: what there is instead is one half cell, a fixed prelude the family always sends,
   * and which half of the cell means a set bit. Four families here are of this kind and each reproduces
   * every one of its records byte for byte.
   *
   * @privateRemarks
   * Section 162.
   */
  readonly biphase?: {
    /** One half cell of carrier. */
    readonly mark: number;
    /** One half cell of silence. */
    readonly space: number;
    /** A different opening mark where the family sends one. */
    readonly firstMark?: number;
    /** Everything before the first bit cell, exactly as a record stores it. */
    readonly lead: readonly { readonly mark: boolean; readonly us: number }[];
    /** Whether a mark in the **first** half of a cell means a set bit. RC-6 is the other way up. */
    readonly setIsMark: boolean;
  };
  /**
   * The frame is one value sent in sections of these widths.
   *
   * \`Samsung 38 Bit\` is the family that needed it: the catalogue states two values per code and one
   * width, and the wire is one header, the first section's cells, a structural space carrying that
   * section's final set bit, the second section's cells, and a closing silence carrying the last bit of
   * all. The widths sum to the width the family's name states, which is the closure that settled what
   * "38 Bit" means: across the pair.
   *
   * @privateRemarks
   * section 166.
   */
  readonly sections?: readonly number[];
  /** The space carrying a non final section's last set bit. Present exactly when \`sections\` is. */
  readonly sectionSpace?: number;
  /** The closing silence, which on a sectioned family carries the final bit and is a measured constant. */
  readonly closing?: number;
  /**
   * The long toggle shape, set instead of the frame and biphase fields, one family.
   *
   * A code states three values, and the wire is a leader, head cells per kind, one double width toggle
   * cell stored merged, data cells per position, and the whole frame \`copies\` times with the stored
   * \`gap\` words after each. A set bit is the cell whose first half is silence, in all three regions.
   * \`pulsesOfLongToggle\` in \`irframe.ts\` is the emitter and reproduces every record of the
   * family word for word, copies and gaps included.
   *
   * @privateRemarks
   * section 168.
   */
  readonly longToggle?: {
    readonly leader: readonly [number, number];
    readonly head: { readonly mark: number; readonly space: number; readonly bits: number };
    readonly toggle: number;
    readonly data: { readonly first: number; readonly second: number; readonly bits: number };
    readonly gap: readonly number[];
    readonly copies: number;
  };
  /**
   * The quaternary shape, set instead of the frame and biphase fields, one family.
   *
   * \`Quad\` in the family's name is the base of its digits twice over: the catalogue writes the
   * values in base 4 and the wire sends one digit per cell as one of four space lengths, two bits at a
   * time, each cell closed by the constant \`mark\`. A constant start digit of 0 precedes the values,
   * \`digits\` says how many quaternary digits each stated value takes, and the stored \`gap\` words
   * close the record. \`pulsesOfQuad\` in \`irframe.ts\` is the emitter and reproduces every record
   * word for word, gap included.
   *
   * @privateRemarks
   * section 169.
   */
  readonly quad?: {
    readonly firstMark: number;
    readonly mark: number;
    readonly spaces: readonly [number, number, number, number];
    readonly digits: readonly number[];
    readonly gap: readonly number[];
  };
  /**
   * A cell table family: the bit is **which of four or sixteen cell shapes** goes on the wire.
   * Logitech's own \`EncodingType\` 2 and 3 say so and their definition then lists one cell
   * per symbol value, so a value is read a digit at a time and each digit picks a whole cell rather
   * than a length. 140 of their families are of this kind, against the one the corpus could see, and
   * that one, \`Galaxis 16 Bit Quad Toggle\`, is the \`quad\` shape above: the same idea read off a
   * stored train instead of off a definition, which is why both exist.
   *
   * A row has this or one of the shapes above and never two, and \`test/infrared/stated.test.ts\` asserts it.
   * The width comes from the code, so \`bits\` here is one **cell's** width and not the frame's.
   *
   * @privateRemarks
   * Section 231.
   */
  readonly cells?: {
    readonly lead: readonly number[];
    readonly cells: readonly (readonly number[])[];
    readonly bits: number;
  };
  /**
   * The **other** rhythms this family sends, where one repetition is not all one shape.
   * \`Classe 16 Bit Toggle\` sends four mode bits at a 442 microsecond half cell, then one
   * bit at 880, then sixteen data bits at 442, so three of Logitech's own segments with three different
   * cells go out back to back. A copy item's \`shape\` indexes this list, offset by one because index 0
   * is the row's own shape above.
   *
   * **Written in the emitter's own spelling and not in the row's**, deliberately: the fields above are
   * this table's older flat spelling of one shape, and the extras are handed to \`pulsesOfBlock\` as they
   * stand. Two spellings in one row is the cost of not migrating 600 rows, and \`shapeOf\` in
   * \`stated.ts\` is the single place that joins them.
   *
   * **A row carrying a block whose copies name a shape must carry that shape.** That is asserted rather
   * than assumed, because the same omission has already shipped once: \`carriedFirst\` was live in the
   * reader and missing from this generator's template for one run, and seven rows then described a
   * rhythm correctly and emitted the wrong wire.
   *
   * @privateRemarks
   * Section 232.
   */
  readonly also?: readonly FrameShape[];
  /** How many corpus codes the entry was measured over, and how many it reproduces exactly. */
  readonly codes: number;
  readonly exact: number;
  /** The tightest band, as a fraction, that covers every code of the entry. */
  readonly spread: number;
  /**
   * Where the durations came from, which decides what the entry is worth.
   *
   * \`corpus\` is measured off records a configuration already holds, so it reproduces what Logitech's
   * own compiler emitted and \`exact\` says how often. \`documented\` is the published nominal timing of
   * that protocol, taken from third party protocol documentation, for a family **no configuration here
   * holds a single record of**: the corpus cannot supply it and no amount of reading it will.
   *
   * A documented entry has \`codes: 0\` because it was measured over none, which is the honest number
   * and not a placeholder. What it has instead is \`readBack\`.
   *
   * \`learned\` is never in this table: it is a row of our own fitted to one learned code that no row here
   * fits, \`rhythmOfLearned\` in \`families/harmony-touch/learned.ts\`, measured over that one code and rendered back
   * against it, so its \`codes\` and \`exact\` are 1 and 0 and its \`spread\` is the largest share any of
   * its durations sits from the learned one.
   */
  readonly source: 'corpus' | 'compiled' | 'both' | 'documented' | 'stated' | 'learned';
  /**
   * Catalogue codes emitted with this rhythm that Logitech's own analyser decoded back to the exact
   * number they were built from.
   *
   * @privateRemarks
   * **This is the only evidence a documented entry has, and it is weaker than \`exact\` in a way worth
   * stating.** \`exact\` says the durations are the ones their compiler emitted. This says their own
   * decoder, hearing our train, recovers the bits: the marks and spaces land in the bands it sorts into
   * zeros and ones. That is what an appliance's receiver does too, so it is the right kind of evidence,
   * and it is still not an appliance and still not byte equality.
   */
  readonly readBack?: number;
  /**
   * What their analyser calls this rhythm, where that is not what their catalogue calls it.
   *
   * **Their analyser's family list is coarser than their catalogue's**, which is measured: emitting a
   * \`Pioneer 32 Bit 2\` code with Pioneer's durations comes back named \`Pioneer 32 Bit\`, and their two
   * Sharp families both come back \`Proceed 14 Bit\`. So a name that does not match is not a wrong
   * rhythm, and name agreement is sufficient evidence rather than necessary.
   */
  readonly heardAs?: string;
}

/** Every family of infrared codes this package can write a code of from its value. */`;

/**
 * Published nominal rhythms for families the corpus holds no record of, so it can never measure them.
 *
 * **Why these are here and not in the measurement.** `make analyze` asked Logitech's analyser to name
 * every code in this corpus, and the families it came back with are eight, of which the table above
 * covers the five that our own frame decoder can read. The catalogue uses 33. So the missing families
 * are missing by construction: no configuration here drives an appliance that uses them, and reading
 * more of the corpus cannot change that.
 *
 * **Each one is third party documentation, marked as such per entry**, on the same footing as anything
 * believed on Logitech's client's word alone. What promotes a seed from a guess to an entry worth
 * shipping is `bin/emitcheck.ts`: it builds a real catalogue code with these durations and asks their
 * own analyser what it just received. `readBack` is that count and it is filled in by hand from a run,
 * so the number sits in the diff where somebody can see it.
 *
 * `header: [0, 0]` means the protocol opens on its first bit, which the Sharp scheme does.
 */
const DOCUMENTED: {
  family: string; periodNs: number; header: [number, number]; flat: number; zero: number;
  one: number; carries: 'mark' | 'space'; framePeriod?: number; readBack: number; heardAs?: string;
}[] = [
  // **Empty on purpose, and it held one entry for a few hours.** `Sharp 15 Bit` was seeded from
  // published protocol documentation at 320/680/1680, on the strength of Logitech's analyser reading 17
  // catalogue codes built with it back to the exact number. The compiled sample refutes the numbers the
  // same day: the two Denon receivers on it emit their 15 bit family with a mark of **260** and spaces
  // of **790** and **1850**, at 37 kHz, so the published figures are out by a fifth to a quarter on
  // every duration. The shape was right, headerless and space carrying, and the numbers were not.
  //
  // What that says about `readBack` is the reason this list is empty rather than corrected: their
  // analyser accepted a rhythm their compiler does not emit, twice in one day, the other case being
  // `JVC 16 Bit` under NEC's durations. So a rhythm judged only by their analyser is not evidence worth
  // shipping, and a documented entry that cannot do better than that does not belong in the table.
];

/**
 * Rhythms tried and **not** adopted, kept so the next run does not re-derive them.
 *
 * **Their analyser turned out not to be a general decoder**, which is what these three establish and it
 * is the reason the seed approach stops here rather than covering nine families. It recognises a rhythm
 * **at a bit count**, from its own list, and refuses anything else: the Samsung lead in, a mark and a
 * space of equal length, is accepted at 32 bits, where it answers `GoVideoO1 32 Bit`, and refused at 16,
 * 20 and 38, which is what their own catalogue states those codes as. So for a family whose bit count
 * their analyser has no entry for, a refusal says nothing about the rhythm and the judge cannot rule.
 *
 * Measured on 24 August 2026, every combination refused unless noted:
 *
 * | family | rhythm tried | carrier | answer |
 * |---|---|---|---|
 * | Samsung 16 and 20 Bit, 16 bits | 4500/4500, 560/560/1690 | 38 and 37 kHz | refused |
 * | Samsung 16 and 20 Bit, 16 bits | 4500/4500, 590/590/1690 and 550/550/1650 | 38 kHz | refused |
 * | Samsung 16 and 20 Bit, 20 bits | 4500/4500, 560/560/1690 and 550/550/1650 | 38 kHz | refused |
 * | Samsung 38 Bit, 38 bits | 4500/4500 and the NEC lead in | 38 kHz | refused |
 * | Panasonic 16 Bit, 16 bits | 3456/1728, 432/432/1296 | 36.7, 37 and 38 kHz | refused |
 * | Panasonic 16 Bit, 16 bits | 3400/1700, 400/400/1200 | 36.7 kHz | refused |
 *
 * The control that makes those refusals informative rather than a broken request: the **same** 4500/4500
 * lead in, sent at 32 bits, is decoded and named. So the request shape is right and the bit count is
 * what it turns on.
 *
 * What would settle these is not another guess. It is Logitech's own compiler: add an appliance of the
 * family to an account, have the service compile a configuration, and read the durations out of it,
 * which is `exact` evidence rather than `readBack`. That writes to the account, so it is a decision
 * rather than a run.
 */

if (write) {
  const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'infrared', 'protocols.ts');
  const blockOut = (block: BlockTail): string => `{ items: [${block.items.map((item) => {
    if ('copy' in item) {
      // **Every field of the item, named one by one, and that is a trap this has fallen into twice.**
      // `shape` was live in the emitter and missing here for one run, section 232, which is exactly what
      // `carriedFirst` did in section 230: a row then states a block whose copies all read as the
      // family's first rhythm and emits one segment's rhythm for three. Adding a field to
      // `BlockTailItem` means adding it here in the same commit.
      return `{ copy: '${item.copy}'${item.at === undefined ? '' : `, at: ${item.at}`}`
        + `${item.shape === undefined ? '' : `, shape: ${item.shape}`} }`;
    }
    // \`ofCopy\` was once missing here, the third field this list has dropped: no row carried
    // one while blocks were written only where a count is stated, and twelve count free rows do.
    if ('words' in item) return `{ words: [${item.words.join(', ')}]${item.ofCopy === true ? ', ofCopy: true' : ''} }`;
    return `{ pad: ${item.pad}${item.period === undefined ? '' : `, period: ${item.period}`} }`;
  }).join(', ')}]${block.total === undefined ? '' : `, total: ${block.total}`}${
    block.copyPeriod === undefined ? '' : `, copyPeriod: ${block.copyPeriod}`} }`;
  const rowsOut = entries.map((e) => {
    const tailOut = e.tail === undefined ? '' : ` tail: ${blockOut(e.tail)}, tailExact: ${e.tailExact},`;
    const heldOut = e.held === undefined ? ''
      : ` held: ${blockOut(e.held)}, heldExact: ${e.heldExact}, heldOf: ${e.heldOf},`;
    const tail = `${tailOut}${heldOut} codes: ${e.codes}, exact: ${e.exact}, spread: ${e.band}, `
      + `source: '${e.source}'${e.heardAs === undefined ? '' : `, heardAs: '${e.heardAs}'`} },`;
    const head = `  { family: '${e.family}', periodNs: ${e.periodNs}, `;
    const b = e.biphase;
    if (b !== undefined) {
      const lead = b.lead.map((one) => `{ mark: ${one.mark}, us: ${one.us} }`).join(', ');
      return `${head}biphase: { mark: ${b.mark}, space: ${b.space}, `
        + `${b.firstMark === undefined ? '' : `firstMark: ${b.firstMark}, `}`
        + `lead: [${lead}], setIsMark: ${b.setIsMark} },${tail}`;
    }
    const q = e.quad;
    if (q !== undefined) {
      return `${head}quad: { firstMark: ${q.firstMark}, mark: ${q.mark}, `
        + `spaces: [${q.spaces.join(', ')}], digits: [${q.digits.join(', ')}], `
        + `gap: [${q.gap.join(', ')}] },${tail}`;
    }
    const lt = e.longToggle;
    if (lt !== undefined) {
      return `${head}longToggle: { leader: [${lt.leader.join(', ')}], `
        + `head: { mark: ${lt.head.mark}, space: ${lt.head.space}, bits: ${lt.head.bits} }, `
        + `toggle: ${lt.toggle}, `
        + `data: { first: ${lt.data.first}, second: ${lt.data.second}, bits: ${lt.data.bits} }, `
        + `gap: [${lt.gap.join(', ')}], copies: ${lt.copies} },${tail}`;
    }
    const t = e.timings!;
    return `${head}header: [${t.header[0]}, ${t.header[1]}], flat: ${t.flat}, `
      + `${t.carriedFirst === true ? 'carriedFirst: true, ' : ''}`
      + `${t.firstMark === undefined ? '' : `firstMark: ${t.firstMark}, `}`
      + `${t.oneMark === undefined ? '' : `oneMark: ${t.oneMark}, `}`
      + `zero: ${t.zero}, one: ${t.one}, `
      + `carries: '${t.carries}',${e.period === undefined ? '' : ` framePeriod: ${e.period},`}`
      + `${t.sections === undefined ? ''
        : ` sections: [${t.sections.join(', ')}], sectionSpace: ${t.sectionSpace}, closing: ${t.closing},`}`
      + tail;
  }).join('\n');
  /**
   * The families Logitech states a rhythm for and this corpus holds no record of.
   *
   * **`source: 'stated'`, `codes: 0` and `exact: 0` are the honest numbers, not placeholders.** Nothing
   * here was measured off a remote or off a configuration: it is Logitech's own definition, converted,
   * and the reason to believe it is the calibration in `test/catalogue/archive.test.ts`, where 34 of the 35
   * families we did measure are reproduced from their definitions field for field with none disagreeing.
   * A caller that needs to know the difference reads `source`.
   *
   * **A stated row carries a `tail` only where the definition states its repeat count**,
   * section 228. Their `KeyCode` field states a block's whole **shape**, and the derivation is believed
   * because it reproduces all 29 blocks measured off their compiler to the microsecond. What it does not
   * state, on 645 definitions of 684, is how many repetitions the compiler emits, and a block is the
   * shape plus that count. Defaulting it to the 3 that 22 of our 24 unstated families happen to use
   * would be fitting to the corpus, which is the mistake that produced three wrong family names in the
   * first place, so a family whose count is unstated keeps no block and stays buildable rather than
   * writable. Section 348 found the count is the **device's**, `timing.pressMinRepeats`, so the catalogue
   * composer builds such a family's blocks per device, and the table still holds none: a row here would
   * fix one device's count for every device, which is what the measured rows of 26 such families do.
   *
   * **Where the count is unstated the row carries `held` and `opening` instead**: one
   * repetition, and the first transmission at one repetition, neither of which holds a count. A compiled
   * configuration's builder reads `tail` for a press and so still refuses such a family; a Harmony Touch,
   * which takes its count from the device and never from the family, writes its definition from these two.
   *
   * Ordered by family name so the generated file's diff is stable, since the filesystem's order is not.
   */
  const measured = new Set(entries.map((e) => e.family));
  const stated: { rhythm: ArchiveRhythm; block?: ArchiveBlock; countFree?: ArchiveBlock }[] = [];
  const refused = new Map<ConversionRefusal, number>();
  const blockRefused = new Map<BlockRefusal | 'the definition states no repeat count', number>();
  for (const one of archiveProtocols(IR_ARCHIVE!)) {
    const read = rhythmOfDefinition(one);
    if ('refusal' in read) { refused.set(read.refusal, (refused.get(read.refusal) ?? 0) + 1); continue; }
    if (measured.has(read.family)) continue;
    // The block needs a repeat count the definition may not state, so ask for the shape with the count
    // it states and drop the block where it states none. Nothing here guesses a count.
    const built = one.pressMinimumRepeats === null ? undefined
      : blockOfDefinition(one, one.pressMinimumRepeats);
    const why = built === undefined ? 'the definition states no repeat count'
      : 'refusal' in built ? built.refusal : undefined;
    if (why !== undefined) blockRefused.set(why, (blockRefused.get(why) ?? 0) + 1);
    // **Where no count is stated, the two blocks that need none**: one repetition,
    // \`held\`, and the first transmission at one repetition, \`opening\`. The count is left out rather
    // than guessed, so no \`tail\` is written and a compiled configuration's builder still refuses.
    const once = one.pressMinimumRepeats !== null ? undefined : blockOfDefinition(one, 1);
    const countFree = once === undefined || 'refusal' in once ? undefined : once;
    stated.push({
      rhythm: read,
      ...(built !== undefined && !('refusal' in built) ? { block: built } : {}),
      ...(countFree === undefined ? {} : { countFree }),
    });
  }
  stated.sort((a, b) => a.rhythm.family.localeCompare(b.rhythm.family));
  const statedOut = stated.map(({ rhythm: e, block, countFree }) => {
    const head = `  { family: '${e.family.replace(/'/g, "\\'")}', periodNs: ${e.periodNs}, `;
    const blocks = block !== undefined ? ` tail: ${blockOut(block.tail)}, held: ${blockOut(block.held)},`
      : countFree !== undefined ? ` held: ${blockOut(countFree.held)}, opening: ${blockOut(countFree.tail)},` : '';
    // **The other rhythms, written where the block that names them is written.** Omitting them is the
    // `carriedFirst` omission again: a copy naming shape 1 throws in the emitter without it, which is
    // the right way round, but a row with a block and no shapes is a row nobody can use.
    const named = block ?? countFree;
    const also = named === undefined || named.also.length === 0 ? ''
      : ` also: ${JSON.stringify(named.also)},`;
    const tail = `${blocks}${also} codes: 0, exact: 0, spread: 0, source: 'stated' },`;
    const b = e.biphase;
    if (b !== undefined) {
      const lead = b.lead.map((one) => `{ mark: ${one.mark}, us: ${one.us} }`).join(', ');
      return `${head}biphase: { mark: ${b.mark}, space: ${b.space}, `
        + `lead: [${lead}], setIsMark: ${b.setIsMark} },${tail}`;
    }
    // A cell table family, whose bit is which of four or sixteen shapes goes out, section 231. It has
    // none of the five durations, so it is written out whole and the fallback below never sees it.
    const c = e.cells;
    if (c !== undefined) {
      const cellsOut = c.cells.map((one) => `[${one.join(', ')}]`).join(', ');
      return `${head}cells: { lead: [${c.lead.join(', ')}], cells: [${cellsOut}], `
        + `bits: ${c.bits} },${tail}`;
    }
    const t = e.timings!;
    return `${head}header: [${t.header[0]}, ${t.header[1]}], flat: ${t.flat}, `
      + `${t.carriedFirst === true ? 'carriedFirst: true, ' : ''}`
      + `${t.firstMark === undefined ? '' : `firstMark: ${t.firstMark}, `}`
      + `${t.oneMark === undefined ? '' : `oneMark: ${t.oneMark}, `}`
      + `zero: ${t.zero}, one: ${t.one}, carries: '${t.carries}',`
      + `${e.framePeriod === undefined ? '' : ` framePeriod: ${e.framePeriod},`}${tail}`;
  }).join('\n');
  const withBlockCount = stated.filter((one) => one.block !== undefined).length;
  const statedBlock = stated.length === 0 ? '' :
    `\n  // **Stated by Logitech and measured by nobody**, converted out of their own protocol`
    + `\n  // definitions in the infrared archive, sections 227 and 228. \`codes: 0\` is the honest`
    + `\n  // count: this corpus holds no record of any of these families. ${withBlockCount} of them carry a`
    + `\n  // whole block, being the ones whose definition states how many times a repetition is sent;`
    + `\n  // the rest carry no \`tail\`, so \`blockOfStatedCode\` refuses their press, and carry instead the two`
    + `\n  // blocks that state no count, \`held\` and \`opening\`, which a Harmony Touch's definition is written from.`
    + `\n  // The count is`
    + `\n  // never guessed: see blockOfDefinition in src/catalogue/archiveblock.ts.\n${statedOut}`;

  const seedsOut = DOCUMENTED.map((e) =>
    `  { family: '${e.family}', periodNs: ${e.periodNs}, `
    + `header: [${e.header[0]}, ${e.header[1]}], flat: ${e.flat}, zero: ${e.zero}, one: ${e.one}, `
    + `carries: '${e.carries}',${e.framePeriod === undefined ? '' : ` framePeriod: ${e.framePeriod},`}`
    + ` codes: 0, exact: 0, spread: 0, source: 'documented', readBack: ${e.readBack}`
    + `${e.heardAs === undefined ? '' : `, heardAs: '${e.heardAs}'`} },`).join('\n');
  // The documented block is omitted entirely when there is nothing in it, because a heading over an
  // empty list reads as a category the table has rather than one it deliberately does not.
  const documentedOut = DOCUMENTED.length === 0 ? '' :
    `\n  // Documented rather than measured, see DOCUMENTED in bin/protocols.ts. \`codes: 0\` is the`
    + `\n  // honest count: the corpus holds no record of these families at all.\n${seedsOut}`;
  writeFileSync(out,
    `${GENERATED}\nexport const PROTOCOLS: readonly StatedProtocol[] = [\n`
    + `${rowsOut}${documentedOut}${statedBlock}\n];\n`);
  console.log(`\n${stated.length} stated entries converted out of Logitech's own definitions, `
    + `${[...refused.values()].reduce((n, one) => n + one, 0)} definitions refused:`);
  for (const [why, n] of [...refused.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${String(n).padStart(4)}  ${why}`);
  }
  const withBlock = stated.filter((one) => one.block !== undefined).length;
  console.log(`\nof those ${stated.length}, ${withBlock} carry a whole block and `
    + `${stated.length - withBlock} carry only a frame:`);
  for (const [why, n] of [...blockRefused.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${String(n).padStart(4)}  ${why}`);
  }
  console.log(`\n${entries.length} measured and ${DOCUMENTED.length} documented entries `
    + 'written to src/infrared/protocols.ts');
}
