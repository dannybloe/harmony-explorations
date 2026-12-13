/**
 * The bench test of a device the catalogue does not know, made of codes the Harmony 650 learned, "Harmony 650, a device
 * made of learned codes", `irtests/done/learned-device-650.json`, held against the infrared monitor's naming before the run:
 * whether a press of each of its three codes can meet its step's expectation at all.
 *
 * **What the files are.** The lab's `bench/documents/learned-650/h650-learned-device.json` is the 650's held Channel Up document
 * with one device added by `recipe.learnedDevice` and `recipe.addDevice`, Old TV, a television powered by one toggle,
 * its three codes the 650's own filed learns made into codes by `recipe.codeOfCapture`: Power Toggle the KPN box's Mute,
 * Mute the LG television's, Volume Up the Denon receiver's, the three the learned device test of the codec pins,
 * `packages/config/test/families/learned-device.test.ts`. `h650-learned-device.preview.bin` beside it is its build,
 * which `BENCH_CONFIGS` lists so the monitor names its codes before any sync. In that build Old TV is the seventh
 * device, and the monitor names its codes 1 to 3 Mute, Volume Up and Power Toggle and code 0 the power toggle the build
 * stores a second time for the device's power.
 *
 * **The frames** are what the Flirc heard of each original remote while the 650 learned it, copied here as numbers from
 * the lab's monitor logs: the LG's Mute from `reads/20261130T1708Z-ir-monitor.jsonl`, frames 7 to 9, its NEC frame and
 * two repeat frames, heard while the 650 learned the capture filed as `reads/20261130T180139Z-h650-learn.json`; the
 * Denon's Mute from the same log, frames 16 to 18, three frames of 99 flashes and pauses, heard while it learned
 * `reads/20261130T180217Z-h650-learn.json`; and the KPN's Mute from `reads/20261201T1008Z-ir-monitor.jsonl`, frames 10
 * to 13, the four frames `learned-mute-predicted.test.ts` holds too. They stand in for the 650's own sending, which no run
 * had heard when this was written: the 650 plays what its receiver measured, which sits within the monitor's tolerance
 * of what the Flirc heard of the original.
 *
 * **What is claimed.** Through the monitor's own line reader and its naming from the preview build alone, the opening
 * frame of each press is the opening frame of Old TV's code for it, the LG's Mute code 1, the Denon's code 2 and the
 * KPN's code 3 (and code 0, the same capture), so each press meets its step's expectation, judged by the bench's own
 * `judge`, and the expectations are the ones the test file states. **The control**: the build of the document before
 * Old TV was added, the learned Channel Up's, names none of the frames as Old TV's.
 *
 * **What it does not show**: what the remote sends, and whether a takeover of what it holds returns Old TV as learned.
 * Those are the run's, `learned-device-runs.test.ts`.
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

const PREVIEW = 'bench/documents/learned-650/h650-learned-device.preview.bin';
const BEFORE = 'bench/documents/learned-650/h650-learned-channel-up.preview.bin';
const DEFINITION = 'learned-device-650';

/** One press as the listener prints it: each frame a line, a flash positive and a pause negative, in microseconds. */
interface Press {
  /** What was pressed, by the step it is pressed in. */
  readonly step: number;
  /** The code of Old TV's it is predicted to be named as, and any other code of its holding the same capture. */
  readonly codes: readonly number[];
  readonly frames: readonly string[];
  /** The silences the listener printed between the frames, in microseconds. */
  readonly gapsUs: readonly number[];
}

const LG_MUTE: Press = {
  step: 1,
  codes: [1],
  frames: [
    '+9057 -4459 +593 -478 +616 -482 +616 -1583 +620 -478 +589 -483 +615 -478 +620 -479 +615 -483 +589 -1610 +593 '
      + '-1614 +590 -491 +607 -1583 +620 -1588 +615 -1588 +615 -1588 +616 -1587 +616 -1588 +620 -478 +615 -479 +593 '
      + '-1610 +594 -478 +615 -483 +615 -479 +615 -483 +589 -478 +620 -1583 +621 -1583 +620 -478 +616 -1588 +620 -1583 '
      + '+621 -1583 +620 -1584 +620',
    '+9059 -2164 +616',
    '+9058 -2169 +589',
  ],
  gapsUs: [40000, 97000],
};

const DENON_MUTE: Press = {
  step: 2,
  codes: [2],
  frames: [
    '+3450 -1609 +484 -346 +483 -346 +484 -1191 +484 -346 +483 -1191 +484 -342 +487 -1187 +505 -325 +488 -342 +487 '
      + '-1187 +488 -342 +488 -341 +484 -1191 +483 -1192 +483 -346 +484 -346 +483 -346 +484 -341 +488 -342 +488 -343 '
      + '+486 -342 +488 -341 +488 -1187 +488 -342 +488 -1187 +488 -341 +484 -346 +483 -346 +483 -346 +485 -1190 +483 '
      + '-346 +484 -346 +483 -1191 +484 -1191 +484 -1191 +484 -346 +483 -1192 +483 -342 +488 -341 +488 -342 +488 -341 '
      + '+488 -1187 +488 -1187 +488 -341 +488 -1187 +488 -1187 +488 -1187 +488 -332 +462',
    '+3445 -1614 +483 -346 +484 -346 +483 -1191 +484 -346 +483 -1191 +484 -346 +483 -1192 +483 -346 +483 -342 +488 '
      + '-1187 +488 -341 +488 -342 +488 -1187 +488 -1187 +488 -341 +488 -342 +488 -342 +483 -346 +484 -346 +483 -346 '
      + '+484 -345 +484 -346 +483 -1192 +483 -342 +504 -1171 +487 -342 +488 -341 +488 -342 +487 -342 +488 -1186 +488 '
      + '-342 +488 -341 +484 -1191 +462 -1213 +507 -1168 +488 -341 +484 -1191 +488 -341 +462 -368 +483 -346 +484 -345 '
      + '+484 -1191 +484 -1191 +462 -367 +484 -1191 +462 -1213 +488 -1186 +488 -337 +457',
    '+3449 -1610 +488 -341 +484 -346 +483 -1192 +483 -346 +484 -1191 +484 -342 +488 -1191 +483 -342 +488 -341 +488 '
      + '-1187 +488 -341 +488 -342 +488 -1186 +488 -1187 +488 -341 +484 -346 +483 -346 +483 -346 +483 -346 +484 -345 '
      + '+484 -346 +483 -342 +487 -1192 +483 -341 +488 -1191 +484 -341 +488 -342 +487 -342 +488 -341 +488 -1187 +488 '
      + '-341 +488 -341 +488 -1187 +488 -1187 +488 -1186 +488 -342 +483 -1192 +483 -346 +483 -346 +484 -341 +488 -341 '
      + '+488 -1187 +488 -1186 +488 -342 +487 -1187 +488 -1186 +488 -1187 +487 -337 +457',
  ],
  gapsUs: [76000, 75000],
};

const KPN_MUTE: Press = {
  step: 3,
  codes: [0, 3],
  frames: [
    '+448 -471 +770 -471 +450 -152 +770 -475 +773 -468 +450 -152 +450 -151 +450 -152 +450 -151 +450 -152 +450 -151 '
      + '+451 -151 +450 -152 +770 -151 +455 -471 +465 -136 +450 -152 +770',
    '+449 -471 +770 -471 +450 -158 +764 -471 +770 -471 +451 -151 +450 -152 +450 -151 +451 -151 +450 -152 +770 -475 '
      + '+450 -152 +770 -151 +451 -471 +450 -151 +451 -151 +770',
    '+444 -476 +770 -471 +451 -151 +770 -471 +771 -471 +450 -151 +451 -151 +451 -151 +464 -138 +450 -151 +770 -472 '
      + '+450 -151 +771 -151 +450 -471 +451 -151 +450 -152 +770',
    '+448 -472 +770 -471 +450 -152 +770 -471 +770 -471 +451 -151 +450 -152 +450 -152 +450 -151 +451 -151 +770 -472 '
      + '+450 -152 +774 -152 +446 -475 +451 -151 +450 -152 +770',
  ],
  gapsUs: [86000, 86000, 86000],
};

const PRESSES = [LG_MUTE, DENON_MUTE, KPN_MUTE];

/** The silence the listener prints between two presses. */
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

/** One press through the monitor, naming from `configs`, as the frames it heard. */
function heard(configs: readonly string[], press: Press): HeardFrame[] {

  const book = new CodeBook(load, configs);

  assert.deepEqual(book.configs, configs, 'every file named is in the lab and parses');

  const monitor = new IrMonitor(SILENT, () => book, () => new Date('2026-12-04T12:00:00Z'), undefined);
  const frames: HeardFrame[] = [];

  monitor.subscribe((event) => {
    if (event.type === 'frame') frames.push(event.frame);
  });

  monitor.line(BETWEEN_PRESSES);

  press.frames.forEach((line, at) => {
    if (at > 0) monitor.line(`+${press.gapsUs[at - 1]}`);
    monitor.line(line);
  });

  return frames;

}

/** The test's steps, as its file states them. */
function steps() {

  const directory = fileURLToPath(new URL('../../irtests/', import.meta.url));
  const found = testDefinitions(directory)
    .concat(testDefinitions(join(directory, 'done')))
    .find((one) => one.id === DEFINITION);

  assert.ok(found !== undefined, `${DEFINITION} is a bench test`);

  return found.definition.steps;

}

/** Old TV's codes a frame is named as, sorted. */
function oldTvCodes(frame: HeardFrame): number[] {
  return [...new Set(frame.matches.filter((match) => match.device === 'Old_TV').map((match) => match.code))].sort((a, b) => a - b);
}

test('each original remote\'s Mute, named from the preview build, is Old TV\'s code for it, and meets its step\'s expectation as the test file states it', () => {

  assert.ok(BENCH_CONFIGS.includes(PREVIEW), 'the preview build is on the bench\'s list, so the monitor names its codes');

  const definition = steps();

  for (const press of PRESSES) {
    const frames = heard([PREVIEW], press);
    const opening = frames.filter((one) => one.repeatOf === undefined);

    assert.equal(opening.length, 1, `step ${press.step}: one press`);
    assert.deepEqual(oldTvCodes(opening[0]!), press.codes, `step ${press.step}: the opening frame is Old TV's code`);
    assert.equal(opening[0]!.bare, false);

    const step = definition[press.step]!;

    assert.deepEqual(step.expect, [{
      device: 'Old_TV',
      code: press.codes.at(-1),
      config: PREVIEW,
    }]);

    const presses: RunPress[] = [{
      frame: opening[0]!,
      repeats: frames.length - 1,
      atMs: 0,
    }];

    assert.deepEqual(judge({ expect: step.expect ?? [], presses }).map((one) => one.ok), [true], `step ${press.step}: judged held`);
  }

});

test('the control: the build before Old TV was added names none of the three presses as Old TV\'s', () => {

  for (const press of PRESSES) {
    const frames = heard([BEFORE], press);

    assert.ok(frames.length > 0);
    assert.deepEqual(frames.flatMap(oldTvCodes), [], `step ${press.step}`);
  }

});
