/**
 * Four more commands tuned in a document, as they ran on the bench Harmony 650: the Plasma's HDMI 1 sent five times
 * after a lead in of two seconds by an activity's start, the KPN box's 1 sent five times a press from its key and from a
 * sequence, its Teletext five times from a screen entry, and the Plasma's Mute held a second on a tap. The three tunings
 * the 650 heard before, a count, a held key's wait and pace and a hold, all on keys of an activity, are
 * `tuned-commands-runs.test.ts` beside this file.
 *
 * **What a tuning is in the file.** A command's record holds a first block, sent once a press, and a held block, sent
 * again while the key is down, `reference/config-format/infrared-records.md`, "Once, held and tail". A count of five
 * makes the first block the frame and five repeat frames; a lead in is the silence the first block opens with, which
 * the remote waits before the first frame; a hold makes the first block as many frames as last the time, with no held
 * block. A sequence and an activity's steps send a copy of a command's record of their own, one block and no held
 * block, which the build gives the count and no lead in.
 *
 * **What was run.** The lab's `work/chapter7-bench/h650-chapter7-tuned.json`, the subscreens and tuned setup the 650's
 * earlier tuned run had, `h650_subscreens_document`, with four things more stated and nothing else changed: `sending` on
 * the Plasma's InputHdmi1 as `copies` 5 and `leadInMs` 2000, on its Mute as `holdMs` 1000, and on the KPN's 1 and
 * Teletext as `copies` 5. Synced through the adoption record, its build kept beside it as `.built.bin` and the sync's
 * journals beside that. The bench test `irtests/done/650-chapter7-tuned.json`: All Off; More Activities, page 3/3,
 * Plasma kijken; 1; Radio, the screen entry running the sequence of the KPN's 1, a pause of two seconds and its 2;
 * Teletext, a screen entry; Mute; All Off. Its frames are 853 to 903 of the monitor's log of the session.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document differs from the one before in the four tunings alone**, read as JSON, and built again it is the
 *    file the unit was given, byte for byte, at the moment the committed sync's journal states. Of every infrared record
 *    of the two builds, compared by what it holds, exactly five differ: the Plasma's HDMI 1, 1.31, and Mute, 1.39, and
 *    the KPN's 1, 3.1, its Teletext, 3.36, and the sequence's copy of its 1, 3.39.
 * 2. **Every press is a code the build stores and every step a key starts is what the takeover walk of the build
 *    sends**, `runs650.ts`; the two screen entries, which the walk does not read, are named by the document's own
 *    definitions as the screen states them: the sequence's 1 and 2, and Teletext.
 * 3. **The lead in**: the build's HDMI 1 opens with 2000 ms of silence and holds five frames, where the build before
 *    opens with 50 ms and holds three. Heard, five frames, each the record's frame at its place, **the first 8507 ms
 *    after the Plasma's PowerOn by the host's clock and 6952 ms after the frame before it by the receiver**. The control
 *    is the same start on the same unit from Logitech's compile of the test setup taken over, whose HDMI 1 opens with
 *    50 ms: 6569 ms and 5001 ms. The differences, 1938 and 1951 ms, against the 1950 between the two lead ins. Every
 *    earlier untuned start of this activity on this unit, fourteen runs in the lab of which that one alone is named
 *    here, put HDMI 1 6465 to 6637 ms after the PowerOn by the run files' own times.
 * 4. **The count from a key**: the KPN's 1 sent six frames, the frame and five repeat frames, its record's first block
 *    whole, where the build before holds the frame and one.
 * 5. **The count from a sequence**: Radio sent the KPN's 1 as six frames, the sequence copy's block whole, with no lead
 *    in and no held block, then the 2 as two frames, its copy's block; the 2's first frame 2669 ms after the 1's by the
 *    receiver and by the host's clock alike, the silence before it 2119 ms against the sequence's pause of 20 tenths.
 * 6. **The count from a screen entry**: Teletext sent six frames, its record's first block whole.
 * 7. **The hold on a tap**: the Plasma's Mute sent eight frames, the build's one block whole and no held block, the last
 *    starting 909.5 ms after the first by the receiver and 917 ms by the host's clock, and nothing after them in the
 *    step; the build before holds three frames and a held block.
 * 8. **All Off** sent the Plasma's PowerOff as its long press version, seven frames, and the KPN's power, two.
 *
 * **What would have falsified it**: HDMI 1 at the moment an untuned start puts it, or with three frames; a count heard
 * as the untuned two frames from the key, the sequence or the entry; a lead in on the sequence's 1; Mute repeating past
 * its eight frames or stopping short of them; a frame no code of the build stores.
 *
 * **What this does not show**: a lead in on a command a sequence or an activity's steps send, which the check refuses,
 * since their copy carries none; a hold sent by a start, a sequence or a screen entry; how long the finger was on each
 * key, which nothing records; any model but the 650.
 *
 * **Sources checked first**: `tuned-commands-runs.test.ts`, `tuned-commands-600-665-700-runs.test.ts`
 * and `subscreens-runs.test.ts`, whose readings this follows; `reference/infrared/sending.md`;
 * `reference/config-format/infrared-records.md`; the bench test's description, every prediction of which was read out of
 * the build before the run. Logitech's client was not consulted: the question is what a configuration of ours does on a
 * remote. **Which architectures**: the Harmony 650 on application 0.2, one unit, one run.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and lengths.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

import { buildFromRecipe, parse, recipe } from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';

import { framesOfTrain, sameFrame } from '../../src/irmonitor.ts';
import type { Run, RunPress } from '../../src/irsession.ts';
import type { Step } from '../takeover/takeoverbench.ts';
import {
  PREAMBLE,
  asWalked,
  builtOf,
  codesOfFrame,
  documentOf,
  framesInSteps,
  framesOfPress,
  fromFirstMark,
  heardCodes,
  heardNames,
  heldRecords,
  hostMs,
  leadInOf,
  loggedFrames,
  ms,
  recordAt,
  runOf,
  shapes,
  stampOf,
  startsOf,
  text,
  tuningsOf,
  untunedOf,
  walkedCodes,
  type LoggedFrame,
  withRecordOf,
} from './runs650.ts';

const DOCUMENT = 'h650_lead_in_document';
const BEFORE = 'h650_subscreens_document';
const RUN = 'h650_lead_in_run';
const LOG = 'tuned_and_help_monitor_log';
/** Logitech's compile of the test setup taken over and its run, which started Plasma kijken untuned. */
const TAKEOVER = 'h650_takeover_document';
const TAKEOVER_RUN = 'h650_takeover_run';

/** The steps after the preamble, as the walk reads them; a screen entry is not a key and has no press here. */
const STEPS: readonly Step[] = [
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: ['More Activities', 'Plasma kijken'], presses: [{ start: 'Plasma kijken' }] },
  { keys: ['1'], presses: [{ key: 'Number1' }] },
  { keys: ['Radio'], presses: [] },
  { keys: ['Teletext'], presses: [] },
  { keys: ['Mute'], presses: [{ key: 'VolumeMute' }] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
];

/** Each step's place in the run, the preamble at 0. */
const START = 2;
const NUMBER = 3;
const RADIO = 4;
const TELETEXT = 5;
const MUTE = 6;
const LAST = 7;

/** The steps a key starts, by their place in `STEPS`: every one but the two screen entries. */
const WALKED = [0, 1, 2, 5, 6];

/** The press at a run's step, the first unless another is asked. */
const pressAt = (run: Run, step: number, which = 0): RunPress => run.steps[step]!.presses[which]!;

/** Whether every frame of a press is the block's frame at its place, and how many there are. */
function asStored(frames: readonly LoggedFrame[], block: Parameters<typeof framesOfTrain>[0]): [number, boolean] {

  const stored = framesOfTrain(block);

  return [frames.length, frames.length === stored.length && frames.every((one, at) => sameFrame(stored[at]!, one.pulses))];

}

/** What the walk of a build says each step of `STEPS` sends. */
function walkedCodesOf(built: Uint8Array): ReturnType<typeof walkedCodes> {
  return walkedCodes(parse(built), STEPS);
}

test('the document is the one before with four tunings more, and the build differs from the build before in five infrared records',
  lab.skipUnless(DOCUMENT, BEFORE), () => {

    const document = documentOf(DOCUMENT);

    assert.deepEqual(tuningsOf(document), {
      sending: [
        ['Plasma InputHdmi1', { copies: 5, leadInMs: 2000 }],
        ['Plasma Mute', { holdMs: 1000 }],
        ['Denon VolumeUp', { heldDelayMs: 600, heldPaceMs: 200 }],
        ['KPN 1', { copies: 5 }],
        ['KPN Info', { copies: 3 }],
        ['KPN Teletext', { copies: 5 }],
        ['Kodi Play', { holdMs: 1000 }],
      ],
      alwaysSendInput: [],
    });
    assert.deepEqual(tuningsOf(documentOf(BEFORE)).sending.map(([name]) => name), ['Denon VolumeUp', 'KPN Info', 'Kodi Play']);
    assert.deepEqual(untunedOf(document), untunedOf(documentOf(BEFORE)));

    const now = heldRecords(parse(builtOf(DOCUMENT)));
    const was = heldRecords(parse(builtOf(BEFORE)));
    const differing = now.flatMap((group, g) => group
      .map((record, r) => (isDeepStrictEqual(record, was[g]![r]) ? '' : `${g}.${r}`))
      .filter((one) => one !== ''));

    assert.deepEqual(now.map((group) => group.length), was.map((group) => group.length));
    assert.deepEqual(differing, ['1.31', '1.39', '3.1', '3.36', '3.39']);

  });

test('the document built again is the file the unit was given, byte for byte, at the moment its journal states',
  lab.needing(lab.skipUnless(DOCUMENT), lab.slow()), () => {

    // Opened as the write opened it, which gives every device and activity the id our record states.
    const built = buildFromRecipe(recipe.open(JSON.parse(text(DOCUMENT))), { builtAt: stampOf(DOCUMENT) });
    assert.equal(built.kind, 'configuration');

    const bytes = (built as { bytes: Uint8Array }).bytes;

    assert.equal(stampOf(DOCUMENT), '2026-12-05T19:04:58');
    assert.deepEqual([bytes.length, Buffer.from(withRecordOf(bytes, builtOf(DOCUMENT))).equals(Buffer.from(builtOf(DOCUMENT)))], [1157928, true]);

  });

test('every press is a code the build stores, every step a key starts is the walk of the build, and the two screen entries send what the screen states',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    const built = builtOf(DOCUMENT);
    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'All Off, wait until the remote is done',
      'More Activities → page 3/3 → Plasma kijken, wait until the remote is done',
      '1, a short tap',
      'Radio, wait for the 2',
      'Teletext',
      'Mute, a short tap',
      'All Off, wait until the remote is done',
    ]);
    assert.deepEqual(run.steps[0]!.presses, []);
    assert.ok(run.steps.every((step) => step.reached), 'every step reached');

    const heard = heardCodes(built, run);
    const walked = walkedCodesOf(built);

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.deepEqual(heard.map((step) => step.length), [0, 3, 1, 2, 1, 1, 2]);

    for (const at of WALKED) assert.ok(asWalked(heard[at]!, walked[at]!), STEPS[at]!.keys.join(', '));

    // The screen entries, named by the document: Radio's sequence's two commands, and Teletext.
    const document = documentOf(DOCUMENT) as unknown as {
      activities: {
        name: string;
        screen: ({ device: string; command: string } | { sequence: string })[];
        sequences: { name: string; steps: ({ device: string; command: string } | { pause: number })[] }[];
      }[];
    };
    const activity = document.activities.find((one) => one.name === 'Plasma kijken')!;
    const radio = activity.sequences.find((one) => one.name === 'Radio')!;

    assert.deepEqual(activity.screen[3], { sequence: 'Radio' });
    assert.deepEqual(activity.screen[0], { device: 'KPN', command: 'Teletext' });
    assert.deepEqual(radio.steps, [{ device: 'KPN', command: '1' }, { pause: 20 }, { device: 'KPN', command: '2' }]);

    const names = heardNames(documentOf(DOCUMENT), run);

    assert.deepEqual([names[RADIO - 1], names[TELETEXT - 1]], [['KPN 1', 'KPN 2'], ['KPN Teletext']]);
    assert.deepEqual([heard[RADIO - 1], heard[TELETEXT - 1]], [[['3.1', '3.39'], ['3.2', '3.40']], [['3.36']]]);

    // The log holds no frame in the steps but these presses' own.
    assert.deepEqual(framesInSteps(loggedFrames(LOG), run), [0, 0, 14, 6, 8, 6, 8, 9]);

  });

test('the start\'s HDMI 1 came after its two second lead in, five frames, 8507 ms after the Plasma\'s PowerOn where Logitech\'s compile untuned put it at 6569',
  lab.skipUnless(DOCUMENT, BEFORE, RUN, LOG, TAKEOVER, TAKEOVER_RUN), () => {

    const built = builtOf(DOCUMENT);
    const tuned = recordAt(built, 1, 31);
    const untuned = recordAt(builtOf(BEFORE), 1, 31);

    // The build: a lead in of 2000 ms and five frames, where the build before opens with 50 ms and holds three.
    assert.deepEqual([leadInOf(tuned.once), shapes(tuned.once), tuned.count], [2_000_000, [99, 99, 99, 99, 99], 5]);
    assert.deepEqual([leadInOf(untuned.once), shapes(untuned.once), untuned.count], [50_000, [99, 99, 99], 3]);

    // Heard: the PowerOn, the KPN's power, then HDMI 1's five frames, each the record's at its place.
    const run = runOf(RUN);
    const [powerOn, , input] = run.steps[START]!.presses;

    assert.deepEqual(codesOfFrame(built, input!.frame), ['1.31']);
    assert.deepEqual(asStored(framesOfPress(loggedFrames(LOG), input!), tuned.once), [5, true]);
    assert.deepEqual([input!.atMs - powerOn!.atMs, input!.frame.gapUs], [8507, 6_952_000]);

    // The control: the same start from Logitech's compile taken over, its HDMI 1 opening with 50 ms.
    const takeover = builtOf(TAKEOVER);
    const step = runOf(TAKEOVER_RUN).steps[10]!;
    const [onBefore, , inputBefore] = step.presses;
    const [group, code] = codesOfFrame(takeover, inputBefore!.frame)[0]!.split('.').map(Number);

    assert.equal(step.instruction, 'Right arrow → Button beside Plasma kijken');
    assert.deepEqual(step.presses.map((one) => one.frame.number), ['400401007c7d', '20ff50af', '400401200d2c']);
    assert.equal(leadInOf(recordAt(takeover, group!, code!).once), 50_000);
    assert.deepEqual([inputBefore!.atMs - onBefore!.atMs, inputBefore!.frame.gapUs], [6569, 5_001_000]);

    // 1938 ms later by the host and 1951 by the silence before it, where the lead ins differ by 1950.
    assert.deepEqual([8507 - 6569, (6_952_000 - 5_001_000) / 1000], [1938, 1951]);

  });

test('the KPN\'s 1 from its key sent six frames, its record\'s first block whole, where the build before holds the frame and one',
  lab.skipUnless(DOCUMENT, BEFORE, RUN, LOG), () => {

    const tuned = recordAt(builtOf(DOCUMENT), 3, 1);
    const untuned = recordAt(builtOf(BEFORE), 3, 1);

    assert.deepEqual([shapes(tuned.once), shapes(tuned.held), tuned.count], [[67, 3, 3, 3, 3, 3], [3], 5]);
    assert.deepEqual([shapes(untuned.once), shapes(untuned.held), untuned.count], [[67, 3], [3], 1]);
    assert.equal(ms(fromFirstMark(tuned.once)), 647.2);

    const press = pressAt(runOf(RUN), NUMBER);
    const frames = framesOfPress(loggedFrames(LOG), press);

    assert.equal(press.repeats, 5);
    assert.deepEqual(asStored(frames, tuned.once), [6, true]);
    assert.deepEqual(startsOf(frames).map(ms), [0, 106.9, 215.7, 323.5, 431.3, 540.1]);

  });

test('Radio sent the sequence\'s 1 as six frames with no lead in and no held block, then its 2 as two frames 2669 ms after the 1\'s first',
  lab.skipUnless(DOCUMENT, BEFORE, RUN, LOG), () => {

    const built = builtOf(DOCUMENT);
    const one = recordAt(built, 3, 39);
    const two = recordAt(built, 3, 40);
    const oneBefore = recordAt(builtOf(BEFORE), 3, 39);

    // The sequence's copies: one block each, no held block, no lead in; the 1's the frame and five repeat frames.
    assert.deepEqual([shapes(one.once), shapes(one.held), leadInOf(one.once)], [[67, 3, 3, 3, 3, 3], [], 0]);
    assert.deepEqual([shapes(two.once), shapes(two.held), leadInOf(two.once)], [[67, 3], [], 0]);
    assert.deepEqual([shapes(oneBefore.once), shapes(oneBefore.held)], [[67, 3], []]);

    const run = runOf(RUN);
    const log = loggedFrames(LOG);
    const first = framesOfPress(log, pressAt(run, RADIO, 0));
    const second = framesOfPress(log, pressAt(run, RADIO, 1));

    assert.deepEqual([asStored(first, one.once), asStored(second, two.once)], [[6, true], [2, true]]);

    // The 2 after the 1's six frames and the sequence's pause of 20 tenths: the silence before it, and its start.
    const starts = startsOf([...first, ...second]);

    assert.equal(second[0]!.gapUs, 2_119_000);
    assert.deepEqual([ms(starts[6]!), hostMs(second[0]!) - hostMs(first[0]!)], [2669, 2669]);

  });

test('Teletext from its screen entry sent six frames, its record\'s first block whole, where the build before holds the frame and one',
  lab.skipUnless(DOCUMENT, BEFORE, RUN, LOG), () => {

    const tuned = recordAt(builtOf(DOCUMENT), 3, 36);
    const untuned = recordAt(builtOf(BEFORE), 3, 36);

    assert.deepEqual([shapes(tuned.once), tuned.count], [[67, 3, 3, 3, 3, 3], 5]);
    assert.deepEqual([shapes(untuned.once), untuned.count], [[67, 3], 1]);

    const press = pressAt(runOf(RUN), TELETEXT);

    assert.equal(press.repeats, 5);
    assert.deepEqual(asStored(framesOfPress(loggedFrames(LOG), press), tuned.once), [6, true]);

  });

test('the Plasma\'s Mute tapped sent eight frames, the build\'s one block and no held block, the last starting 909.5 ms after the first, and nothing after',
  lab.skipUnless(DOCUMENT, BEFORE, RUN, LOG), () => {

    const tuned = recordAt(builtOf(DOCUMENT), 1, 39);
    const untuned = recordAt(builtOf(BEFORE), 1, 39);

    assert.deepEqual([shapes(tuned.once), shapes(tuned.held)], [[99, 99, 99, 99, 99, 99, 99, 99], []]);
    assert.deepEqual([shapes(untuned.once), shapes(untuned.held)], [[99, 99, 99], [99]]);
    assert.equal(ms(fromFirstMark(tuned.once)), 1049.1);

    const run = runOf(RUN);
    const log = loggedFrames(LOG);
    const press = pressAt(run, MUTE);
    const frames = framesOfPress(log, press);

    assert.deepEqual([run.steps[MUTE]!.presses.length, press.repeats], [1, 7]);
    assert.deepEqual(asStored(frames, tuned.once), [8, true]);
    assert.deepEqual([ms(startsOf(frames).at(-1)!), hostMs(frames.at(-1)!) - hostMs(frames[0]!)], [909.5, 917]);
    assert.equal(framesInSteps(log, run)[MUTE], 8);

  });

test('All Off sent the Plasma\'s PowerOff as its long press version, seven frames, and the KPN\'s power, two',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    const built = builtOf(DOCUMENT);
    const run = runOf(RUN);
    const log = loggedFrames(LOG);
    const [off, kpn] = run.steps[LAST]!.presses;

    assert.deepEqual(heardNames(documentOf(DOCUMENT), run)[LAST - 1], ['Plasma PowerOff', 'KPN PowerToggle']);
    assert.deepEqual(asStored(framesOfPress(log, off!), recordAt(built, 1, 64).once), [7, true]);
    assert.deepEqual(asStored(framesOfPress(log, kpn!), recordAt(built, 3, 38).once), [2, true]);

  });
