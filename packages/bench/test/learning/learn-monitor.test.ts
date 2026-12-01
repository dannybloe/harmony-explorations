/**
 * A learn's sessions beside what the infrared monitor heard, `learnbench.ts`: each session's record holds every frame
 * the monitor heard while it ran, and the press the remote heard is paired by the moment the remote first reported a
 * flash, not by the first frame of the session.
 *
 * **Why the pairing is by that moment.** The bench Harmony 650 misses presses during a learn, and within a session
 * every press it missed came before the one it heard, which ends the session, `docs/test-notes/harmony-650.md`,
 * "Learning a code from two presses that agree". The bench paired a session with the monitor's first frame in it,
 * which is a missed press whenever one came first; the numbers agreed in every run so far only because every press
 * of a learn is the same key. The fake here places a missed press of another code first, so a pairing by the first
 * frame names the wrong number and fails.
 *
 * The moments are modelled on that note's third session of the LG Mute: presses at 5.688, 8.775 and 11.108 seconds
 * missed, the one at 14.058 heard, and the remote's first report at about 13.95, a little before the monitor's line
 * of the press it heard, since the monitor's receiver reports a frame once it has ended.
 *
 * No remote, no rail and no lab: the learn is a stand in for `learnAgreedAndFile` that hands the bench the windows a
 * learn would, and the frames are the monitor's shape built by hand.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { AgreedLearnRunResult, LearnRunResult } from '@freeharmony-sdk/usb/write';

import type { HeardFrame, KnownCode } from '../../src/irmonitor.ts';
import { LearnBench, MONITOR_LINE_AFTER_MS, pressHeardBy } from '../../src/learnbench.ts';
import type { AgreedLearnAndFile, AgreedLearnFiled, SessionWindow } from '../../src/learnfile.ts';

const T0 = Date.parse('2026-12-01T09:37:56.916Z');

/** A moment `seconds` after the session's start. */
const at = (seconds: number): Date => new Date(T0 + Math.round(seconds * 1000));

/** A bench remote's code, by device and command. */
function known(device: string, command: string): KnownCode {
  return {
    config: 'bench_remote',
    device,
    group: 0,
    code: 1,
    command,
    repeat: false,
    opening: true,
    stored: [],
  };
}

let seq = 0;

/** One frame as the monitor hands it on: a command of its own, or a repeat of the press `repeatOf`. */
function frame(
  seconds: number,
  number: string | undefined,
  options: { repeatOf?: number; unreadable?: boolean; names?: KnownCode[] } = {},
): HeardFrame {

  seq += 1;

  return {
    seq,
    at: at(seconds).toISOString(),
    gapUs: undefined,
    pulses: [],
    number,
    bits: number === undefined ? undefined : 32,
    matches: options.names ?? [],
    guesses: [],
    repeatOf: options.repeatOf,
    bare: false,
    unreadable: options.unreadable ?? false,
    compare: undefined,
  };

}

/** A press: its frame and a repeat after it, as a short press of an NEC key sends. */
function press(seconds: number, number: string, names: KnownCode[] = []): HeardFrame[] {

  const first = frame(seconds, number, { names });

  return [first, frame(seconds + 0.11, undefined, { repeatOf: first.seq })];

}

// The session: two presses the remote missed, of a code that is not the one learned, a camera's light nothing reads,
// the press it heard, and a press after the session ended, which belongs to no session.
const MISSED_FIRST = press(5.688, '20df40bf', [known('LG TV', 'VolumeUp')]);
const MISSED_SECOND = press(8.775, '20df40bf', [known('LG TV', 'VolumeUp')]);
const STRAY = frame(11.2, undefined, { unreadable: true });
const HEARD = press(14.058, '20df906f', [known('LG TV', 'Mute')]);
const AFTER = press(16.5, '20df906f');
const FRAMES = [...MISSED_FIRST, ...MISSED_SECOND, STRAY, ...HEARD, ...AFTER];

const WINDOW: SessionWindow = {
  from: at(0),
  to: at(15.327),
  heardAt: at(13.95),
};

test('the press the remote heard is the last that began by its first report, not the first frame of the session', () => {

  const heard = pressHeardBy(FRAMES, WINDOW);

  assert.equal(heard?.seq, HEARD[0]?.seq);
  assert.equal(heard?.number, '20df906f');
  assert.deepEqual(heard?.names, ['LG TV Mute']);

});

test('a first report that falls inside a press, after its first frame, pairs with that press', () => {

  // The Denon's long frames: the remote's first report came about a quarter of a second after the monitor's line.
  const heard = pressHeardBy(FRAMES, { ...WINDOW, heardAt: at(14.3) });

  assert.equal(heard?.seq, HEARD[0]?.seq);

});

test('a press whose first frame came more than the margin after the first report is not the one heard', () => {

  // The margin is what lets the monitor's line come after the remote's report; past it the press is a later one.
  const early = new Date(Date.parse(HEARD[0]!.at) - MONITOR_LINE_AFTER_MS - 1);
  const heard = pressHeardBy(FRAMES, { ...WINDOW, heardAt: early });

  assert.equal(heard?.seq, MISSED_SECOND[0]?.seq);

});

test('a session in which the remote heard nothing is paired with no press', () => {

  const { heardAt, ...nothing } = WINDOW;

  assert.notEqual(heardAt, undefined);
  assert.equal(pressHeardBy(FRAMES, nothing), undefined);

});

test('each session\'s record holds every frame the monitor heard while it ran, and the kept code is held against the press the remote heard', async () => {

  const capture = {
    carrierHz: 37999,
    periodUs: 26.3,
    edges: 342,
    durations: [9000, 4500, 560],
    quietAfterUs: 0,
    cutInAFlash: false,
  };
  const session: LearnRunResult = {
    firmware: '0.2',
    skin: 72,
    capture,
    outcome: { result: 'captured', capture },
  };
  const result: AgreedLearnRunResult = {
    firmware: '0.2',
    skin: 72,
    sessions: [{ result: session, press: 1, agreesWith: [] }],
    capture,
    outcome: {
      result: 'agreed',
      message: 'kept',
      capture,
      agreed: [1, 2],
      kept: 1,
      presses: 2,
      sessions: 1,
    },
  };

  // What the learn's filing would write beside the session and the run: the fields the bench adds.
  let sessionFields: Readonly<Record<string, unknown>> = {};
  let runFields: Readonly<Record<string, unknown>> = {};

  const pretend = async (options: AgreedLearnAndFile): Promise<AgreedLearnFiled> => {
    sessionFields = options.alongsideSession?.(session, WINDOW) ?? {};
    runFields = options.alongside?.(result, [WINDOW]) ?? {};

    return {
      result,
      journal: '/lab/reads/journal.txt',
      sessions: ['/lab/reads/learn-1.json'],
      record: '/lab/reads/learn-run.json',
    };
  };

  const learning = new LearnBench({
    switches: { writes: true, learn: true },
    enumerate: async () => [],
    open: async () => {
      throw new Error('the test never opens a remote');
    },
    identity: () => new Uint8Array(64),
    lab: () => '/lab',
    listen: () => {},
    heard: () => FRAMES,
    now: () => at(0),
    learn: pretend,
  });

  await learning.start('h650');

  let view = await learning.view();

  for (let tries = 0; tries < 100 && view.running; tries += 1) {
    await new Promise((resolve) => setTimeout(resolve, 10));
    view = await learning.view();
  }

  // Every frame in the session's window, the missed presses and the light nothing reads included, each with its
  // moment; the press after the session is not in it.
  const listed = sessionFields['monitorFrames'] as { seq: number; at: string; repeatOf?: number; unreadable?: true }[];

  assert.deepEqual(listed.map((one) => one.seq), [...MISSED_FIRST, ...MISSED_SECOND, STRAY, ...HEARD].map((one) => one.seq));
  assert.equal(listed[1]?.repeatOf, MISSED_FIRST[0]?.seq);
  assert.equal(listed[4]?.unreadable, true);
  assert.equal(listed[0]?.at, MISSED_FIRST[0]?.at);

  // The session, the run and the page all name the press the remote heard, and the capture against it.
  assert.equal((sessionFields['monitor'] as { seq: number }).seq, HEARD[0]?.seq);
  assert.equal((runFields['monitor'] as { seq: number }).seq, HEARD[0]?.seq);
  assert.equal(view.outcome?.monitor?.seq, HEARD[0]?.seq);
  assert.equal(view.outcome?.monitor?.number, '20df906f');

});
