/**
 * The infrared monitor without a receiver: lines as the Flirc's listener prints them, fed in by hand.
 *
 * Nothing here needs the lab or a device. The code book is a stand-in holding two stored frames of one
 * television code, the command and NEC's repeat frame, because what is under test is what the monitor
 * makes of a stream (which frame is a press, which a repeat, which is unreadable), not what the bench
 * remotes hold. The real book is exercised by the bench whenever it runs, against six configurations.
 *
 * The lines are the listener's own shapes, copied from a capture: a frame is signed durations starting
 * with a mark, a lone `+N` is the silence before the next frame in microseconds (the tool rounds it to
 * whole milliseconds), and anything else is a banner or a warning.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Pulse } from '@freeharmony-sdk/config/node';

import {
  IR_ARCHIVE_SAMPLE,
  LAB,
  needing,
  require_,
  skipUnless,
  skipWithoutIrArchiveSample,
  skipWithoutLab,
  slow,
} from '@freeharmony-sdk/lab';

import {
  BENCH_CODESETS,
  CodeBook,
  correctedDuration,
  frameNumber,
  HEAD_TOLERANCE_US,
  HIGH_CARRIER_BIAS,
  knownCodeset,
  framesOfTrain,
  IrMonitor,
  NO_BIAS,
  parseListenLine,
  receiverBias,
  REPEAT_WINDOW_US,
  sameFrame,
  sameTail,
  withinTolerance,
  type FrameBook,
  type HeardFrame,
  type KnownCode,
  type LineSource,
  type MonitorEvent,
} from '../../src/irmonitor.ts';
import { judge, type RunStep } from '../../src/irsession.ts';

/** An NEC frame as the receiver prints it: a 9 ms flash, a 4.5 ms pause, 32 bits and a closing flash. */
function necLine(bits: string, bias = 0): string {
  const parts = [`+${9000 + bias}`, `-${4500 - bias}`];
  for (const bit of bits) parts.push(`+${560 + bias}`, `-${(bit === '1' ? 1690 : 560) - bias}`);
  parts.push(`+${560 + bias}`);
  return parts.join(' ');
}

/** The same frame as stored durations, which is what a configuration holds. */
function necPulses(bits: string): Pulse[] {
  return parseListenLineOrThrow(necLine(bits));
}

function parseListenLineOrThrow(line: string): Pulse[] {
  const read = parseListenLine(line);
  if (read.kind !== 'frame') throw new Error(`not a frame: ${line}`);
  return read.pulses;
}

const VOLUME_UP = '00000100111110110000001011111101';
const OTHER = '00000100111110111000000001111111';
/** NEC's repeat: a header, a short pause and one flash, the same for every NEC code there is. */
const REPEAT_LINE = '+9000 -2250 +560';

function known(stored: Pulse[], repeat: boolean, opening: boolean): KnownCode {
  return { config: 'bench_remote', device: 'TV', group: 0, code: 16, command: 'VolumeUp', repeat, opening, stored };
}

/** Two stored frames of one code: the command, and the repeat a held key sends after it. */
class OneCodeBook implements FrameBook {
  readonly guessed: string[] = [];
  private readonly frames = [
    known(necPulses(VOLUME_UP), false, true),
    known(parseListenLineOrThrow(REPEAT_LINE), true, false),
  ];

  match(heard: readonly Pulse[]): KnownCode[] {
    return this.frames.filter((one) => sameFrame(one.stored, heard));
  }

  guess(key: string): { name: string; codesets: number }[] {
    this.guessed.push(key);
    return [{ name: 'PowerToggle', codesets: 3 }];
  }
}

/** A listener the test speaks for, so each line arrives when the test says. */
class HandSource implements LineSource {
  feed: (line: string) => void = () => {};
  start(onLine: (line: string) => void): void { this.feed = onLine; }
  stop(): void {}
}

function monitor(logPath?: string): { source: HandSource; book: OneCodeBook; frames: HeardFrame[]; m: IrMonitor } {
  const source = new HandSource();
  const book = new OneCodeBook();
  const m = new IrMonitor(source, () => book, () => new Date('2026-10-01T06:00:00.000Z'), logPath);
  const frames: HeardFrame[] = [];
  m.subscribe((event: MonitorEvent) => { if (event.type === 'frame') frames.push(event.frame); });
  m.start();
  return { source, book, frames, m };
}

test('a listener line is a gap, a frame starting with a flash, or something to pass over', () => {
  assert.deepEqual(parseListenLine('+40000'), { kind: 'gap', us: 40000 });
  assert.deepEqual(parseListenLine('+9071 -2126 +627 '), {
    kind: 'frame',
    pulses: [{ mark: true, us: 9071 }, { mark: false, us: 2126 }, { mark: true, us: 627 }],
  });
  // The banner carries numbers too, which is why a frame has to be nothing but signed durations.
  const banner = '[E] fl_version_compare(286): Flirc iospirit found version: 4.10.7 0x71266B92 [release]';
  assert.equal(parseListenLine(banner).kind, 'other');
  assert.equal(parseListenLine('').kind, 'other');
});

test('a duration matches within a quarter of the stored value, and never tighter than 250 microseconds', () => {
  // 560 is held to the floor: the receiver lengthens a flash by about 50 and shortens a pause by about 80.
  assert.equal(withinTolerance(560, 810), true);
  assert.equal(withinTolerance(560, 811), false);
  // 9000 is held to a quarter, 2250 either way.
  assert.equal(withinTolerance(9000, 11250), true);
  assert.equal(withinTolerance(9000, 11251), false);
  assert.equal(withinTolerance(9000, 6750), true);
  assert.equal(withinTolerance(9000, 6749), false);
});

test('a frame matches a stored one of the same shape, and a trailing pause is not part of it', () => {
  const stored = necPulses(VOLUME_UP);
  // The receiver's own bias, flashes long and pauses short, is inside the tolerance.
  assert.equal(sameFrame(stored, parseListenLineOrThrow(necLine(VOLUME_UP, 60))), true);
  assert.equal(sameFrame([...stored, { mark: false, us: 40000 }], parseListenLineOrThrow(necLine(VOLUME_UP))), true);
  // One bit different is one pause three times as long, which no tolerance here absorbs.
  assert.equal(sameFrame(stored, parseListenLineOrThrow(necLine(OTHER))), false);
  assert.equal(sameFrame(stored, stored.slice(0, -2)), false, 'a shorter frame is not the same frame');
});

/**
 * The KPN box's 56 kHz family, as `receiverBias` in `irmonitor.ts` argues it: the receiver hears its flashes 93
 * microseconds long and its pauses 133 short on the median, against 48 and 78 on every other carrier, so the
 * difference, 45 and 55, is taken out of a heard frame before it is compared with a record of that carrier.
 *
 * The frames are the family's as configurations store them, flashes of 325 or 650 and pauses of 320 or 640, written
 * as one digit per duration, flash first, 1 for the short and 2 for the long. `KPN_CHANNEL_UP` is the KPN box's
 * Channel Up as the Harmony 650's configuration stores it, and the same durations a learned capture of that key
 * holds once rounded; `KPN_OTHER` is another of the box's codes in the Harmony 300's, the one closest to it: the
 * same shape, 650 where Channel Up has 325 at the sixteenth flash and the other way round at the seventeenth.
 */
const KPN_HZ = 56303;
const KPN_CHANNEL_UP = '12221122221111111111111111211211221';
const KPN_OTHER = '12221122221111111111111111211221121';
/** The family's median bias as the receiver hears it, over 1255 frames named whole. */
const KPN_HEARD = { flashUs: 93, pauseUs: 133 };

function kpnPulses(units: string): Pulse[] {
  return [...units].map((unit, at) => {

    const mark = at % 2 === 0;

    return {
      mark,
      us: (mark ? 325 : 320) * Number(unit),
    };

  });
}

/** A stored frame as the receiver hears it with the family's median bias, with some durations heard otherwise. */
function heardAs(stored: readonly Pulse[], otherwise: ReadonlyMap<number, number> = new Map()): Pulse[] {
  return stored.map((one, at) => {

    const biased = one.mark ? one.us + KPN_HEARD.flashUs : one.us - KPN_HEARD.pauseUs;

    return {
      mark: one.mark,
      us: otherwise.get(at) ?? biased,
    };

  });
}

/**
 * The same comparison as `sameFrame` with the correction, but with a floor of the test's choosing in place of 250:
 * the controls below show that a rule wider than the monitor's would name what the monitor does not.
 */
function namedWithFloor(stored: readonly Pulse[], heard: readonly Pulse[], floor: number): boolean {
  return stored.length === heard.length && stored.every((one, at) => {

    const other = heard[at]!;
    const corrected = correctedDuration(other, KPN_HZ);

    return one.mark === other.mark && Math.abs(one.us - corrected) <= Math.max(floor, one.us / 4);

  });
}

test('on a 56 kHz record a pause heard past 250 short is named, the receiver\'s larger bias there taken out', () => {

  const stored = kpnPulses(KPN_CHANNEL_UP);

  // The second duration is a pause of 640; heard 380, it is 260 short, past the tolerance itself.
  const short = heardAs(stored, new Map([[1, 380]]));

  assert.deepEqual(receiverBias(KPN_HZ), HIGH_CARRIER_BIAS);
  assert.deepEqual(HIGH_CARRIER_BIAS, { flashUs: 45, pauseUs: 55 });
  assert.equal(sameFrame(stored, heardAs(stored), KPN_HZ), true, 'the family heard with its median bias');
  assert.equal(sameFrame(stored, short, KPN_HZ), true);

  // The control: the rule as it was, which every other carrier and a record with none still get, does not name it.
  assert.deepEqual(receiverBias(40000), NO_BIAS);
  assert.deepEqual(receiverBias(undefined), NO_BIAS);
  assert.equal(sameFrame(stored, short), false);
  assert.equal(sameFrame(stored, short, 40000), false);

  // The new limit: 305 short is named, 306 is not.
  assert.equal(sameFrame(stored, heardAs(stored, new Map([[1, 335]])), KPN_HZ), true);
  assert.equal(sameFrame(stored, heardAs(stored, new Map([[1, 334]])), KPN_HZ), false);

});

test('a 56 kHz frame whose start the receiver ran together is named up to a shift of 295 microseconds and not past it', () => {

  const stored = kpnPulses(KPN_CHANNEL_UP);

  // Run together: the first flash, 325, heard long and the first pause, 640, short by the same amount.
  const runTogether = (by: number): Pulse[] => heardAs(stored, new Map([[0, 325 + by], [1, 640 - by]]));

  assert.equal(sameFrame(stored, runTogether(295), KPN_HZ), true);
  assert.equal(sameFrame(stored, runTogether(296), KPN_HZ), false);
  // A shift of 460, a first flash heard at 785, as in the starts run together the notes describe.
  assert.equal(sameFrame(stored, runTogether(460), KPN_HZ), false);

  // The first three durations heard as one flash of 1.3 ms: a frame two durations short, which no tolerance names.
  const merged = [{ mark: true, us: 1300 }, ...heardAs(stored).slice(3)];

  assert.equal(sameFrame(stored, merged, KPN_HZ), false);
  assert.equal(namedWithFloor(stored, merged, 5000), false);

  // The controls: the rule as it was stops at 250, and a floor of 500 would name the start the notes describe.
  assert.equal(sameFrame(stored, runTogether(251)), false);
  assert.equal(namedWithFloor(stored, runTogether(460), 500), true);

});

test('the two codes of the 56 kHz family that come closest when heard are told apart, each heard with its bias', () => {

  const channelUp = kpnPulses(KPN_CHANNEL_UP);
  const other = kpnPulses(KPN_OTHER);
  const heardUp = heardAs(channelUp);
  const heardOther = heardAs(other);

  // Each is named as itself and not as the other, under the correction and under the rule as it was.
  assert.deepEqual(
    [heardUp, heardOther].map((heard) => [channelUp, other].map((stored) => sameFrame(stored, heard, KPN_HZ))),
    [[true, false], [false, true]],
  );
  assert.deepEqual(
    [heardUp, heardOther].map((heard) => [channelUp, other].map((stored) => sameFrame(stored, heard))),
    [[true, false], [false, true]],
  );

  // The control: a floor of 420 names each as both.
  assert.deepEqual(
    [heardUp, heardOther].map((heard) => [channelUp, other].map((stored) => namedWithFloor(stored, heard, 420))),
    [[true, true], [true, true]],
  );

});

test('the code book takes each record\'s carrier from the configuration, and corrects a 56 kHz one alone',
  skipUnless('h650_devicelist_region'), () => {

    const book = new CodeBook(require_, ['h650_devicelist_region']);
    const stored = kpnPulses(KPN_CHANNEL_UP);
    const short = heardAs(stored, new Map([[1, 380]]));

    // The KPN's Channel Up as the 650's configuration stores it, at the family's carrier, named with a pause 260 short.
    const named = book
      .match(short)
      .map((one) => [one.device, one.code, one.repeat, Math.round(one.carrierHz ?? 0)]);

    assert.deepEqual(named, [['KPN', 49, false, KPN_HZ]]);

    // The control: the same durations held to that record by the rule as it was are not named.
    assert.equal(sameFrame(book.match(short)[0]!.stored, short), false);

  });

test('a stored train is cut into frames at every pause of ten milliseconds or more', () => {
  const frame = necPulses(VOLUME_UP);
  const repeat = parseListenLineOrThrow(REPEAT_LINE);
  const train: Pulse[] = [...frame, { mark: false, us: 40000 }, ...repeat, { mark: false, us: 9999 }, ...repeat];
  const frames = framesOfTrain(train);
  // The 9999 microsecond pause is inside a frame, so the last two repeats stay one frame.
  assert.equal(frames.length, 2);
  assert.equal(frames[0]!.length, frame.length);
  assert.equal(frames[1]!.length, repeat.length * 2 + 1);
});

test('a frame decodes to the same number however the receiver biased it', () => {
  const a = frameNumber(necPulses(VOLUME_UP));
  const b = frameNumber(parseListenLineOrThrow(necLine(VOLUME_UP, 60)));
  assert.ok(a !== undefined);
  assert.equal(a.bits, 32);
  assert.deepEqual(b, a);
  assert.notEqual(frameNumber(necPulses(OTHER))?.key, a.key);
});

test('a short press is one command, and the repeat that follows it is attached rather than listed', () => {
  const { source, frames } = monitor();
  source.feed('+45604000');
  source.feed(necLine(VOLUME_UP, 50));
  source.feed('+40000');
  source.feed(REPEAT_LINE);
  assert.equal(frames.length, 2);
  const [press, repeat] = frames as [HeardFrame, HeardFrame];
  // The first gap the tool prints is the time since it started, not a silence before this frame.
  assert.equal(press.gapUs, undefined);
  assert.equal(press.repeatOf, undefined);
  assert.equal(press.bare, false);
  assert.deepEqual(press.matches.map((one) => one.command), ['VolumeUp']);
  assert.equal(repeat.gapUs, 40000);
  assert.equal(repeat.repeatOf, press.seq);
  assert.equal(repeat.bare, false);
});

test('a repeat heard with no command before it is bare: it says what it could follow, not what it is', () => {
  const { source, frames } = monitor();
  source.feed('+1000000');
  source.feed(REPEAT_LINE);
  const [only] = frames as [HeardFrame];
  assert.equal(only.repeatOf, undefined);
  assert.equal(only.bare, true);
  assert.equal(only.matches.length, 1);
});

test('a frame after a pause longer than the repeat window is a press of its own', () => {
  const { source, frames } = monitor();
  source.feed('+1000000');
  source.feed(necLine(VOLUME_UP));
  source.feed(`+${REPEAT_WINDOW_US + 1000}`);
  source.feed(REPEAT_LINE);
  assert.equal(frames[1]!.repeatOf, undefined, 'too late to be the press\'s repeat');
  assert.equal(frames[1]!.bare, true);
});

test('a code no bench remote holds is unknown, decoded where it can be, and offered to the catalogue', () => {
  const { source, book, frames } = monitor();
  source.feed('+1000000');
  source.feed(necLine(OTHER));
  const [only] = frames as [HeardFrame];
  assert.equal(only.matches.length, 0);
  assert.equal(only.bits, 32);
  assert.deepEqual(book.guessed, [only.number]);
  assert.deepEqual(only.guesses.map((one) => one.name), ['PowerToggle']);
  assert.equal(only.unreadable, false, 'a number is a reading, so an unknown code is never hidden as unreadable');
});

test('a frame nothing reads is unreadable, and a press, a repeat and a bare repeat are not', () => {
  // One of the 21 frames a camera put into the Harmony 650's bench run of the test setup built from nothing, as the receiver
  // printed it: no stored code fits it and it decodes to no number.
  const { source, book, frames } = monitor();
  source.feed('+1000000');
  source.feed('+451 -1642 +216 -4548 +447 -840 +374');
  source.feed('+1000000');
  source.feed(necLine(VOLUME_UP));
  source.feed('+40000');
  source.feed(REPEAT_LINE);
  source.feed('+1000000');
  source.feed(REPEAT_LINE);
  const [camera, press, repeat, bare] = frames as [HeardFrame, HeardFrame, HeardFrame, HeardFrame];
  assert.equal(camera.matches.length, 0);
  assert.equal(camera.number, undefined);
  assert.deepEqual(book.guessed, [], 'nothing to offer the catalogue without a number');
  assert.equal(camera.unreadable, true);
  assert.equal(press.unreadable, false);
  assert.equal(repeat.repeatOf, press.seq);
  assert.equal(repeat.unreadable, false);
  assert.equal(bare.bare, true);
  assert.equal(bare.unreadable, false);
});

test('a family that holds a key by sending the whole frame again is one press with repeats', () => {
  // Not in the book, so only the number can say it is the same press: that is the second arm.
  const { source, frames } = monitor();
  source.feed('+1000000');
  source.feed(necLine(OTHER));
  source.feed('+108000');
  source.feed(necLine(OTHER, 40));
  assert.equal(frames[1]!.repeatOf, frames[0]!.seq);
});

test('a line that is neither a frame nor a gap goes into the log rather than vanishing', () => {
  // A receiver that reports a code in a shape this reader does not know would otherwise look exactly
  // like a receiver that heard nothing, which is what an outdated Flirc firmware did with long codes.
  const dir = mkdtempSync(join(tmpdir(), 'irmonitor-'));
  try {
    const log = join(dir, 'monitor.jsonl');
    const { source, frames } = monitor(log);
    source.feed('[W] something the listener had to say');
    source.feed('+1000000');
    source.feed(necLine(VOLUME_UP));
    assert.equal(frames.length, 1);
    const lines = readFileSync(log, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
    assert.equal(lines.length, 2);
    assert.deepEqual([lines[0].type, lines[0].text], ['other', '[W] something the listener had to say']);
    assert.equal(lines[1].seq, frames[0]!.seq);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the monitor keeps what it heard for a page that opens later', () => {
  const { source, m } = monitor();
  source.feed('+1000000');
  source.feed(necLine(VOLUME_UP));
  source.feed('+40000');
  source.feed(REPEAT_LINE);
  assert.equal(m.recent().length, 2);
  assert.deepEqual(m.status, { listening: true, detail: 'listening' });
});

/**
 * `BENCH_CODESETS` is a copy of what the whole archive pass finds, written down so the bench tests can
 * skip that pass, and a copy nobody compares drifts. So this test runs the pass, once, over every
 * configuration the tests that pass the table read, and holds the table to it: every device named from
 * the archive, by the codeset the table states, and the one the archive cannot name, as `null`. In the
 * slow tier, since the pass is the cost the table exists to avoid.
 */
test('the bench codeset table is what the whole archive pass identifies for every bench device',
  slow(needing(skipWithoutLab(), skipWithoutIrArchiveSample())), () => {
    const names = [
      'work/setups/h350-test/compile-Result.EzHex', 'work/setups/h350-test/from-nothing-5.4.bin',
      'work/setups/h350-test/from-nothing-5.1.6.bin', 'h350_config', 'h350_programmed_config',
      'h350_three_devices_config', 'h300_config', 'h300_programmed_config',
    ];
    const load = (name: string): Uint8Array => (name.startsWith('work/')
      ? new Uint8Array(readFileSync(join(LAB!, name)))
      : require_(name));
    const book = new CodeBook(load, names, IR_ARCHIVE_SAMPLE);
    assert.deepEqual(book.configs, names, 'every configuration loads');
    book.nameFromCatalogue();
    // Every device the pass named, named by the table alike, and nothing the table states left over.
    const used = new Set<string>();
    for (const [at, codeset] of book.identified) {
      const space = at.lastIndexOf(' ');
      const config = at.slice(0, space);
      const device = at.slice(space + 1);
      assert.equal(knownCodeset(BENCH_CODESETS, config, device), codeset, at);
      used.add(BENCH_CODESETS.has(at) ? at : device);
    }
    assert.equal(book.identified.size, 31);
    const unnamed = [...BENCH_CODESETS].filter(([, codeset]) => codeset === null).map(([device]) => device);
    assert.deepEqual(unnamed, ['PS'], 'one device the archive names none of the codes of');
    assert.deepEqual([...BENCH_CODESETS.keys()].filter((key) => !used.has(key)), unnamed);
  });

/**
 * A frame of the KPN box's 56 kHz family whose start the receiver ran together, as section 303 of
 * `docs/findings.md` met it: the first three durations, a flash, a pause and a flash, heard as one flash `by`
 * microseconds longer than the three, and the pause after them `by` shorter, so the start lasts as long as the
 * record's; every duration after it heard with the family's median bias. Two durations short of the record.
 */
function runTogether(stored: readonly Pulse[], by: number, flashUs?: number): Pulse[] {

  const merged = stored[0]!.us + stored[1]!.us + stored[2]!.us + by;
  const head = flashUs ?? merged;

  return [
    { mark: true, us: head },
    { mark: false, us: stored[3]!.us - by + (merged - head) },
    ...heardAs(stored).slice(4),
  ];

}

/** A code book of stored KPN frames at the family's carrier, matching as `CodeBook` does, whole and by the tail. */
class KpnBook implements FrameBook {

  private readonly frames: KnownCode[];

  constructor(stored: ReadonlyMap<number, Pulse[]>) {
    this.frames = [...stored].map(([code, frame]) => ({
      config: 'bench_remote',
      device: 'KPN',
      group: 3,
      code,
      command: undefined,
      repeat: false,
      opening: true,
      stored: frame,
      carrierHz: KPN_HZ,
    }));
  }

  match(heard: readonly Pulse[]): KnownCode[] {
    return this.frames.filter((one) => sameFrame(one.stored, heard, one.carrierHz));
  }

  matchTail(heard: readonly Pulse[]): KnownCode[] {

    if (this.match(heard).length > 0) return [];

    return this.frames.filter((one) => sameTail(one.stored, heard, one.carrierHz) !== undefined);

  }

  guess(): { name: string; codesets: number }[] {
    return [];
  }

}

function kpnMonitor(book: FrameBook): { source: HandSource; frames: HeardFrame[] } {

  const source = new HandSource();
  const m = new IrMonitor(
    source,
    () => book,
    () => new Date('2026-10-01T09:36:00.000Z'),
    undefined,
  );
  const frames: HeardFrame[] = [];

  m.subscribe((event: MonitorEvent) => {
    if (event.type === 'frame') frames.push(event.frame);
  });
  m.start();

  return { source, frames };

}

const lineOf = (pulses: readonly Pulse[]): string => pulses
  .map((one) => `${one.mark ? '+' : '-'}${one.us}`)
  .join(' ');

test('a 56 kHz frame whose start the receiver ran together is named by its tail, and marked so', () => {

  const stored = kpnPulses(KPN_CHANNEL_UP);
  const heard = runTogether(stored, 300);

  // Nothing names it whole: it is two durations short of the record.
  assert.equal(sameFrame(stored, heard, KPN_HZ), false);
  assert.equal(sameTail(stored, heard, KPN_HZ), 2, 'a head of one flash and one pause');

  const { source, frames } = kpnMonitor(new KpnBook(new Map([[49, stored]])));

  source.feed('+1000000');
  source.feed(lineOf(heard));
  source.feed('+1000000');
  source.feed(lineOf(heardAs(stored)));

  const [byTail, whole] = frames as [HeardFrame, HeardFrame];

  assert.deepEqual(byTail.matches.map((one) => one.code), [49]);
  assert.equal(byTail.byTail, true);
  assert.equal(byTail.unreadable, false);
  assert.equal(byTail.bare, false);

  // The comparison holds the stored frame aligned at its end: the run together head out of tolerance, the rest in.
  assert.equal(byTail.compare?.stored.length, heard.length);
  assert.deepEqual(byTail.compare?.within.map((ok, at) => [at, ok]).filter(([, ok]) => !ok), [[0, false], [1, false]]);

  // The control: the same record heard whole is matched whole, and not marked.
  assert.deepEqual(whole.matches.map((one) => one.code), [49]);
  assert.equal(whole.byTail, false);
  assert.ok(whole.compare?.within.every(Boolean));

});

test('a frame matched whole is never matched by its tail, though the tail rule alone would take it', () => {

  const stored = kpnPulses(KPN_CHANNEL_UP);
  const book = new KpnBook(new Map([[49, stored]]));
  const whole = heardAs(stored);

  // The receiver's bias makes a whole frame's first flash longer than the record's, so the rule on its own names it
  // with a head of two: what keeps the whole match whole is that the tail is asked only where nothing matched whole.
  assert.equal(sameTail(stored, whole, KPN_HZ), 2);
  assert.deepEqual(book.matchTail(whole), []);
  assert.deepEqual(book.match(whole).map((one) => one.code), [49]);

});

test('a run together frame whose tail is another code\'s, or whose start lasts otherwise, or loses light, stays unnamed', () => {

  const channelUp = kpnPulses(KPN_CHANNEL_UP);
  const other = kpnPulses(KPN_OTHER);
  const book = new KpnBook(new Map([[49, channelUp]]));

  // The tail of the box's closest other code, which differs from Channel Up only past the start.
  const otherTail = runTogether(other, 300);

  assert.equal(sameTail(other, otherTail, KPN_HZ), 2, 'it is that code by its tail');
  assert.equal(sameTail(channelUp, otherTail, KPN_HZ), undefined);

  // The start lasting 400 microseconds longer than the record's, the merged flash heard that much longer.
  const longer = runTogether(channelUp, 300);

  longer[0] = { mark: true, us: longer[0]!.us + 400 };
  assert.equal(sameTail(channelUp, longer, KPN_HZ), undefined);

  // The limit: within `HEAD_TOLERANCE_US` of the record's, after the correction, and not past it.
  const lasting = (extra: number): Pulse[] => {

    const heard = runTogether(channelUp, 300);
    heard[0] = { mark: true, us: heard[0]!.us + extra };

    return heard;

  };
  const corrected = (heard: readonly Pulse[]): number => correctedDuration(heard[0]!, KPN_HZ)
    + correctedDuration(heard[1]!, KPN_HZ);
  const recorded = channelUp
    .slice(0, 4)
    .reduce((sum, one) => sum + one.us, 0);
  const extra = HEAD_TOLERANCE_US - (corrected(lasting(0)) - recorded);

  assert.notEqual(sameTail(channelUp, lasting(extra), KPN_HZ), undefined);
  assert.equal(sameTail(channelUp, lasting(extra + 1), KPN_HZ), undefined);

  // Light lost rather than added: the same start's time, its flash heard at 100 and the pause after it the rest.
  const dimmed = runTogether(channelUp, 300, 100);

  assert.equal(sameTail(channelUp, dimmed, KPN_HZ), undefined);

  // Through the monitor, none of the three is named, and none is marked.
  const { source, frames } = kpnMonitor(book);

  for (const heard of [otherTail, longer, dimmed]) {
    source.feed('+1000000');
    source.feed(lineOf(heard));
  }

  assert.deepEqual(frames.map((one) => [one.matches.length, one.byTail]), [[0, false], [0, false], [0, false]]);

});

/**
 * The two runs of section 303 of `docs/findings.md`, the Harmony 600's bench test of the KPN box's power on delay,
 * as the monitor heard them: each run's frames fed again, line by line, to a monitor whose book is the configuration
 * the 600 held, `h600_config`, and each run's step judged again with the frames the monitor names now.
 *
 * In each run one of the two frames the section measured came with its start run together, the box's next command,
 * code 41, in the run before the raise and its power code, code 35, in the run after it, and the run file judged
 * that code "heard 0 of 1". Named by its tail, each is the code the section identified by its place in the run, and
 * the step's three expectations hold, the one so named marked as matched by its tail. The frames that follow the
 * power code within the repeat window, run together as well, are named its trailing frame and attached to it.
 *
 * **The controls**: every frame something matches whole is matched whole and not marked, and the frames whose start
 * is whole and whose flashes fade towards the end, or which are broken through, stay unnamed. **What it does not
 * show**: why the receiver runs a start together, which the Flirc's firmware holds.
 */
test('the frames of section 303 whose start the receiver ran together are named by their tail, and the runs\' steps hold',
  skipUnless('h600_config', 'h600_delay_ir_before', 'h600_delay_ir_after', 'h600_delay_ir_monitor_before', 'h600_delay_ir_monitor_after'),
  () => {

    const book = new CodeBook(require_, ['h600_config']);

    const replay = (runName: string, logName: string) => {

      const run = JSON.parse(new TextDecoder().decode(require_(runName))) as { steps: RunStep[] };
      const last = Math.max(...run.steps.flatMap((step) => step.presses.map((press) => press.frame.seq)));
      const { source, frames } = kpnMonitor(book);

      // The log's lines as the listener printed them, the silence before each frame and then the frame, up to the
      // last frame the run kept; the log goes on with later sessions.
      for (const line of new TextDecoder().decode(require_(logName)).trim().split('\n')) {

        const logged = JSON.parse(line) as { type?: string; seq: number; gapUs?: number; pulses: Pulse[] };

        if (logged.type === 'other' || logged.seq > last) continue;

        if (logged.gapUs !== undefined) source.feed(`+${logged.gapUs}`);

        source.feed(lineOf(logged.pulses));

      }

      // A press keeps the frame the run kept unless the monitor names it by its tail now: the run's frames carry the
      // catalogue's command names, which a book of one configuration and no archive does not, and a frame matched
      // whole is matched as it was, which the controls below hold.
      const bySeq = new Map(frames.map((frame) => [frame.seq, frame]));
      const step = run.steps[1]!;
      const presses = step.presses.map((press) => {

        const now = bySeq.get(press.frame.seq)!;

        return {
          ...press,
          frame: now.byTail === true ? now : press.frame,
        };

      });

      return { frames, step, presses };

    };

    const codes = (frame: HeardFrame): string[] => [...new Set(frame.matches.map((one) => `${one.code} ${one.opening ? 'opening' : 'trailing'}`))];
    const before = replay('h600_delay_ir_before', 'h600_delay_ir_monitor_before');
    const after = replay('h600_delay_ir_after', 'h600_delay_ir_monitor_after');

    assert.deepEqual([before.frames.length, after.frames.length], [23, 29]);

    // Which frames are named by their tail, and which nothing names, in each run.
    const seqs = (frames: HeardFrame[], which: (frame: HeardFrame) => boolean) => frames
      .filter(which)
      .map((frame) => frame.seq);

    assert.deepEqual(seqs(before.frames, (frame) => frame.byTail === true), [12]);
    assert.deepEqual(seqs(after.frames, (frame) => frame.byTail === true), [1, 2, 3, 4]);
    assert.deepEqual(seqs(before.frames, (frame) => frame.unreadable), [14, 15]);
    assert.deepEqual(seqs(after.frames, (frame) => frame.unreadable), [28, 29]);

    // The frames section 303 measured: code 41's in the run before, by its tail, as code 3 too, whose frames are the
    // same; code 35's in the run after, by its tail, and the three after it its repeats, code 35's trailing frame.
    const at = (frames: HeardFrame[], seq: number): HeardFrame => frames.find((frame) => frame.seq === seq)!;

    assert.deepEqual(codes(at(before.frames, 12)), ['3 opening', '41 opening']);
    assert.deepEqual(codes(at(after.frames, 1)), ['35 opening']);
    assert.deepEqual([2, 3, 4].map((seq) => [at(after.frames, seq).repeatOf, codes(at(after.frames, seq))]), [
      [1, ['35 trailing']],
      [1, ['35 trailing']],
      [1, ['35 trailing']],
    ]);

    // The controls: the other frame measured in each run, matched whole, and every frame something matches whole
    // matched so, unmarked.
    assert.deepEqual([codes(at(before.frames, 1)), at(before.frames, 1).byTail], [['35 opening'], false]);
    assert.deepEqual([codes(at(after.frames, 12)), at(after.frames, 12).byTail], [['3 opening', '41 opening'], false]);

    for (const frame of [...before.frames, ...after.frames]) {
      if (book.match(frame.pulses).length > 0) assert.equal(frame.byTail, false, `frame ${frame.seq}`);
    }

    // And the book itself offers no tail match for a frame it matches whole, whoever asks.
    assert.deepEqual(book.matchTail(at(before.frames, 1).pulses), []);

    // The steps judged again: the run files said "heard 0 of 1" for the frame run together, and now all three hold.
    const verdicts = (replayed: typeof before) => judge({ expect: replayed.step.expect, presses: replayed.presses })
      .map((verdict) => [verdict.expected, verdict.ok, verdict.detail.replace(/heard at [0-9.]+ s/, 'heard')]);

    assert.deepEqual(before.step.verdicts.map((verdict) => verdict.ok), [true, true, false]);
    assert.deepEqual(after.step.verdicts.map((verdict) => verdict.ok), [false, true, true]);
    assert.deepEqual(verdicts(before), [
      ['kpn · code 35 of h600_config', true, 'heard'],
      ['tv · PowerOn', true, 'heard'],
      ['kpn · code 41 of h600_config', true, 'heard, matched by its tail'],
    ]);
    assert.deepEqual(verdicts(after), [
      ['kpn · code 35 of h600_config', true, 'heard, matched by its tail'],
      ['tv · PowerOn', true, 'heard'],
      ['kpn · code 41 of h600_config', true, 'heard'],
    ]);

  });
