/**
 * The bench test of a code the Harmony 650 learned, built into a device and sent by it, "Harmony 650, the KPN's Mute
 * learned off its own remote", `irtests/done/650-learned-mute.json`, held against the infrared monitor's naming before the
 * run: whether a press of the learned code can meet the step's expectation at all.
 *
 * **What the files are.** The lab's `bench/documents/learned-650/h650-learned.json` is the three runs setup with the KPN's Mute
 * given the code the bench 650 kept off the KPN box's own remote; `h650-learned.preview.bin` beside it is its build,
 * which `BENCH_CONFIGS` lists so the monitor names the build's codes before any sync. In that build the KPN's Mute is
 * the KPN group's code 26, one class 1 record whose one block is the capture word for word,
 * `packages/config/test/families/harmony-600-650-700/learnedcode.test.ts`.
 *
 * **The frames** are what the Flirc heard of the original remote's Mute while the 650 learned it, the press the kept
 * session captured, copied here as numbers from the lab's `reads/20261201T1008Z-ir-monitor.jsonl`, frames 10 to 13:
 * four frames about 86 ms apart, the first of 35 flashes and pauses and three of 33. They stand in for the 650's own
 * sending, which no run has heard yet: the Flirc heard the original remote's flashes about 140 microseconds longer and
 * its pauses about 175 shorter than the 650's receiver measured them, and the 650 plays what its receiver measured, so
 * the frames of its sending are predicted to sit between the two, each inside the monitor's tolerance of the stored
 * frame on both sides.
 *
 * **What is claimed.** Through the monitor's own line reader and its naming from the preview build alone, the first
 * frame of each press is the opening frame of the KPN's code 26 and the three after it its repeats, so three presses
 * meet the step's expectation, judged by the bench's own `judge`, and the expectation is the one the test file states.
 * **The control**: the build the 650 held before, where the KPN's Mute is the definition's 38 kHz code, names none of
 * the frames as the KPN's code 26.
 *
 * **What it does not show**: what the remote sends. That is the run's.
 *
 * **Which architectures**: architecture 14, the Harmony 650 alone.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { filePath } from '@freeharmony-sdk/lab';

import { BENCH_CONFIGS, CodeBook, IrMonitor, type HeardFrame, type LineSource } from '../../src/irmonitor.ts';
import { judge, testDefinitions, type RunPress } from '../../src/irsession.ts';

const PREVIEW = 'bench/documents/learned-650/h650-learned.preview.bin';
const BEFORE = 'bench/documents/three-runs-650/h650-three-runs.json.built.bin';
const DEFINITION = '650-learned-mute';

/**
 * The Flirc's four frames of one press of the KPN box's own Mute, each as the listener prints it, a flash positive
 * and a pause negative, in microseconds.
 */
const PRESS: readonly string[] = [
  '+448 -471 +770 -471 +450 -152 +770 -475 +773 -468 +450 -152 +450 -151 +450 -152 +450 -151 +450 -152 +450 -151 '
    + '+451 -151 +450 -152 +770 -151 +455 -471 +465 -136 +450 -152 +770',
  '+449 -471 +770 -471 +450 -158 +764 -471 +770 -471 +451 -151 +450 -152 +450 -151 +451 -151 +450 -152 +770 -475 '
    + '+450 -152 +770 -151 +451 -471 +450 -151 +451 -151 +770',
  '+444 -476 +770 -471 +451 -151 +770 -471 +771 -471 +450 -151 +451 -151 +451 -151 +464 -138 +450 -151 +770 -472 '
    + '+450 -151 +771 -151 +450 -471 +451 -151 +450 -152 +770',
  '+448 -472 +770 -471 +450 -152 +770 -471 +770 -471 +451 -151 +450 -152 +450 -152 +450 -151 +451 -151 +770 -472 '
    + '+450 -152 +774 -152 +446 -475 +451 -151 +450 -152 +770',
];

/** The silences the listener printed between the frames of the press, and a second between two presses. */
const BETWEEN_FRAMES = '+86000';
const BETWEEN_PRESSES = '+1000000';

/** A file by its path, as the bench loads one: a `bench/` path from this repository, any other from the lab. */
const load = (name: string): Uint8Array | undefined => {

  const path = filePath(name);

  return path === undefined ? undefined : new Uint8Array(readFileSync(path));

};

/** A listener that is never started: the lines are handed to the monitor by the test. */
const SILENT: LineSource = {
  start: () => {},
  stop: () => {},
};

/** Three presses through the monitor, naming from `configs`, as the frames it heard. */
function heard(configs: readonly string[]): HeardFrame[] {

  const book = new CodeBook(load, configs);

  assert.deepEqual(book.configs, configs, 'every file named is in the lab and parses');

  const monitor = new IrMonitor(SILENT, () => book, () => new Date('2026-12-01T12:00:00Z'), undefined);
  const frames: HeardFrame[] = [];

  monitor.subscribe((event) => {
    if (event.type === 'frame') frames.push(event.frame);
  });

  for (let press = 0; press < 3; press += 1) {
    monitor.line(BETWEEN_PRESSES);

    PRESS.forEach((line, at) => {
      if (at > 0) monitor.line(BETWEEN_FRAMES);
      monitor.line(line);
    });
  }

  return frames;

}

/** The step the presses are made in, as the test file states it. */
function mutes() {

  const directory = fileURLToPath(new URL('../../irtests/', import.meta.url));
  const found = testDefinitions(directory)
    .concat(testDefinitions(join(directory, 'done')))
    .find((one) => one.id === DEFINITION);

  assert.ok(found !== undefined, `${DEFINITION} is a bench test`);

  return found.definition.steps[1]!;

}

test('three presses of the original remote\'s Mute, named from the preview build, are each the KPN\'s code 26 with its three repeats, and meet the step\'s expectation', () => {

  assert.ok(BENCH_CONFIGS.includes(PREVIEW), 'the preview build is on the bench\'s list, so the monitor names its codes');

  const frames = heard([PREVIEW]);
  const opening = frames.filter((one) => one.repeatOf === undefined);

  assert.equal(frames.length, 12);
  assert.equal(opening.length, 3);

  for (const one of opening) {
    assert.deepEqual(one.matches.map((match) => [match.device, match.group, match.code, match.opening]), [['KPN', 3, 26, true]]);
    assert.equal(one.bare, false);
  }

  // Every other frame is a repeat of the press before it, of the same code.
  for (const one of frames.filter((frame) => frame.repeatOf !== undefined)) {
    assert.ok(one.matches.length > 0 && one.matches.every((match) => match.device === 'KPN' && match.code === 26));
  }

  const step = mutes();

  assert.deepEqual(step.expect, [{
    device: 'KPN',
    code: 26,
    config: PREVIEW,
    times: 3,
  }]);

  const presses: RunPress[] = opening.map((frame, at) => ({
    frame,
    repeats: frames.filter((one) => one.repeatOf === frame.seq).length,
    atMs: 1000 * at,
  }));

  assert.deepEqual(presses.map((one) => one.repeats), [3, 3, 3]);

  const verdicts = judge({
    expect: step.expect ?? [],
    presses,
  });

  assert.deepEqual(verdicts.map((one) => one.ok), [true]);

});

test('the control: the build the 650 held before, whose KPN Mute is the definition\'s 38 kHz code, names none of the frames as the KPN\'s code 26', () => {

  const frames = heard([BEFORE]);

  assert.equal(frames.length, 12);
  assert.deepEqual(frames.filter((one) => one.matches.some((match) => match.device === 'KPN' && match.code === 26)), []);

});
