/**
 * **A device the catalogue does not know, made of codes the Harmony 650 learned off original remotes, sent from its
 * device mode and read back as a learned device**, R11 for the Harmony 650: Old TV, Acme X1, a television powered by
 * one toggle, `recipe.learnedDevice` and `recipe.addDevice`, synced to the bench unit through its adoption record and
 * run on the infrared monitor.
 *
 * **What was run.** The lab's `work/learned-650/h650-learned-device.json` is the document the unit held before,
 * `h650-learned-held.json`, with Old TV added and nothing else. Its three codes are the unit's own filed learns made into
 * codes by `recipe.codeOfCapture`, the three the codec's learned device test pins,
 * `packages/config/test/families/learned-device.test.ts`: Power Toggle the KPN box's Mute, Mute the LG television's,
 * Volume Up the Denon receiver's. The sync took the fast route, every block it wrote read back as written, and the build
 * it wrote is kept beside the document as `.built.bin`; `h650-learned-device.preview.bin` is the same document built
 * before the sync, on the bench's list, so the monitor named Old TV's codes during the run. The two differ in six bytes,
 * the stamp. The bench test `irtests/done/learned-device-650.json`, "Harmony 650, a device made of learned codes":
 * Devices, Old TV, Mute; Volume Up; Power Toggle on the screen; Channel Up; then Devices, KPN, Channel Down. Its
 * prediction, held before the run, is `learned-device-predicted.test.ts`.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document is the one before with Old TV added**, by `recipe.addDevice` of `recipe.learnedDevice` over the
 *    three filed learns' codes, and with nothing else, the next device id counted on.
 * 2. **The document built again is the file the sync wrote**, byte for byte, 982749 bytes, at the moment its committed
 *    journal states, so the family's builder made the bytes read below. In the slow tier, since the build takes about
 *    twenty seconds.
 * 3. **The build the unit was given is taken over as a learned device**: the takeover of the file reads our record as
 *    Old TV learned, Acme X1 of type 1, with no catalogue device, its device mode's Mute and Volume Up keys sending its
 *    codes 1 and 2, its screen one entry, Power Toggle, sending code 3, and code 3 its power on and off. Finished with no
 *    choice, the document's device is `learned/0` with the source `learned` and the three commands, PowerToggle,
 *    VolumeMute and VolumeUp, each kept as read off the configuration. The sync wrote this file and read every block of
 *    it back as written, so it is what the unit holds.
 * 4. **The run heard each of Old TV's codes from its key, and nothing from Channel Up.** Each step's press is named
 *    from its pulses against the build alone, the bench's `CodeBook` over the one file: Mute's opening frame as Old TV's
 *    code 1, Volume Up's as its code 2, the screen's Power Toggle as its code 3 and code 0, the same capture stored a
 *    second time for the device's power; the Channel Up step holds no frame in the run or in the monitor's log. Every
 *    verdict of the run, judged again by the bench's own `judge` on the presses as filed, holds as recorded, and Old
 *    TV's three judged again on their presses named afresh by a `CodeBook` over the preview alone hold too. The preview
 *    names each press as the build does.
 *
 * **The control**: each of Old TV's three expectations judged on the other two steps' presses fails, heard 0 of 1, so a
 * verdict holds on its own code and not on any frame of Old TV's.
 *
 * **Measured beside it, not claimed as cause**: the LG's learned Mute repeats its NEC repeat frame while held, and the
 * step's frames run on past the moment Volume Up's step was marked started, 23 frames over 2.3 seconds, five of them
 * inside the next step; each of those is the Mute's repeat, `repeatOf` its press, so the next step's one press is
 * the Denon's Mute. The Denon's Mute was heard as five frames and the KPN's Mute as six, each more than its capture's
 * three and four.
 *
 * **What would have falsified it**: a key sending another code or none; a press named as a code of another device; the
 * takeover reading Old TV as a device kept on the remote's codes, which is what the same file without our record reads
 * as, the codec's control; a verdict that holds on the wrong step's presses.
 *
 * **What this does not show**: what Old TV's devices did, since none was watched; a learned device on any model but the
 * 650. **Which architectures**: the Harmony 650 on application 0.2, one unit, one run.
 *
 * **Sources checked first**: the unit's test notes; the prediction test; the codec's learned device test, whose
 * takeover of a build this repeats on the build the sync wrote; `learned-key-runs.test.ts` for a run judged again.
 * Logitech's client was not consulted here: the device's names and its power come from the toolkit, whose test header,
 * `packages/config/test/recipe/learneddevice.test.ts`, records what the client asks.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { beginTakeover, buildFromRecipe, finishTakeover, parse, recipe, type Recipe } from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';
import type { LearnCapture } from '@freeharmony-sdk/usb/write';

import { CodeBook } from '../../src/irmonitor.ts';
import { judge, type RunPress, type RunStep, type Verdict } from '../../src/irsession.ts';
import {
  builtOf,
  codesOfFrame,
  documentOf,
  framesOfStep,
  loggedFrames,
  runOf,
  text,
} from './runs650.ts';

const DOCUMENT = 'h650_learned_device_document';
const BEFORE = 'h650_learned_held_document';
const RUN = 'h650_learned_device_run';
const LOG = 'h650_learned_device_monitor_log';

/** The build before the sync, which the bench's list holds and the run's expectations name. */
const PREVIEW = 'work/learned-650/h650-learned-device.preview.bin';

/** The three filed learns Old TV's codes are made of, by the command each became. */
const FILED = {
  PowerToggle: 'h650_learn_kpn_mute_1',
  Mute: 'h650_learn_lg_mute_1',
  VolumeUp: 'h650_learn_denon_mute_1',
} as const;

/** Old TV's infrared group in the build, the seventh device. */
const OLD_TV = 6;

/** The run's steps by their place, and the code of Old TV's each expects. */
const MUTE_STEP = 1;
const VOLUME_UP_STEP = 2;
const POWER_STEP = 3;
const CHANNEL_UP_STEP = 4;
const CHANNEL_DOWN_STEP = 5;
const OLD_TV_STEPS = [MUTE_STEP, VOLUME_UP_STEP, POWER_STEP];

/** A file of the lab by its path, failing rather than skipping once the lab is there. */
function labFile(path: string): Uint8Array {

  const full = `${lab.LAB ?? ''}/${path}`;
  assert.ok(existsSync(full), `${path} is in the lab`);

  return new Uint8Array(readFileSync(full));

}

/** A capture as the lab's learn page filed it. */
const filed = (name: string): LearnCapture => (JSON.parse(text(name)) as { capture: LearnCapture }).capture;

/**
 * The committed write's journal beside the document: the one whose command line ends in the flag and
 * which wrote. A later commit through a second adoption record of the same unit found the remote
 * holding another configuration than that record said and wrote nothing, so a commit alone is not a
 * write.
 */
function committedJournal(): string {

  const document = lab.imagePath(DOCUMENT)!;
  const found = readdirSync(dirname(document))
    .filter((one) => one.startsWith(`${basename(document)}.sync-`))
    .sort()
    .map((one) => readFileSync(join(dirname(document), one), 'utf8'))
    .filter((one) => one.split('\n')[0]!.endsWith(' --commit'))
    .filter((one) => one.includes('sync: written'));

  assert.equal(found.length, 1, 'one committed write that wrote');

  return found[0]!;

}

/** The step's presses with each frame named afresh by a `CodeBook` over the preview alone. */
function namedByPreview(step: RunStep): RunPress[] {

  const preview = labFile(PREVIEW);
  const book = new CodeBook((name) => (name === PREVIEW ? preview : undefined), [PREVIEW]);

  return step.presses.map((press) => ({
    ...press,
    frame: {
      ...press.frame,
      matches: book.match(press.frame.pulses),
    },
  }));

}

/**
 * The document the unit was given, with Old TV's power toggle under the name `recipe.learnedDevice` gives it now.
 * It was made when the toggle carried the name Logitech's client gives it, `Power Toggle`, and is kept as the
 * unit was given it; the catalogue's spelling, `PowerToggle`, is the one change, made wherever Old TV names the
 * command, its commands and its power alike, so the comparison still fails on anything else the function would not
 * give.
 */
function clientSpelt(document: unknown): unknown {

  const copy = structuredClone(document) as { devices: { name: string }[] };
  const at = copy.devices.findIndex((one) => one.name === 'Old TV');
  const tv = JSON.stringify(copy.devices[at]);

  assert.match(tv, /"Power Toggle"/, 'the document names the toggle as the client does');

  copy.devices[at] = JSON.parse(tv.replaceAll('"Power Toggle"', '"PowerToggle"'));

  return copy;

}

/** A verdict as its expectation and whether it held. */
const outcome = (verdicts: readonly Verdict[]) => verdicts.map((one) => [one.expected, one.ok, one.detail]);

test('the document is the one before with Old TV added, a learned device of the three filed learns\' codes, and nothing else',
  lab.skipUnless(DOCUMENT, BEFORE, ...Object.values(FILED)), () => {

    const codes = Object.fromEntries(Object.entries(FILED).map(([name, file]) => [name, recipe.codeOfCapture(filed(file))]));
    const device = recipe.learnedDevice({
      name: 'Old TV',
      manufacturer: 'Acme',
      model: 'X1',
      type: 1,
      power: 'toggle',
      commands: codes,
    });
    const before = documentOf(BEFORE) as unknown as Recipe;
    const added = recipe.addDevice(recipe.open(before), device).document;

    assert.deepEqual(JSON.parse(JSON.stringify(added)), clientSpelt(documentOf(DOCUMENT)));

    // The one device more is Old TV, and the device before it is the last device of the document before.
    const after = documentOf(DOCUMENT) as unknown as Recipe;

    assert.deepEqual(after.devices.map((one) => one.name), [...before.devices.map((one) => one.name), 'Old TV']);

  });

test('the document built again is the file the unit was given, byte for byte, at the moment its journal states',
  lab.needing(lab.skipUnless(DOCUMENT), lab.slow()), () => {

    const stamp = /stamped (\S+)/.exec(committedJournal())?.[1];
    assert.equal(stamp, '2026-12-04T10:30:46');

    const built = buildFromRecipe(JSON.parse(text(DOCUMENT)), { builtAt: stamp });
    assert.equal(built.kind, 'configuration');

    const bytes = (built as { bytes: Uint8Array }).bytes;

    assert.deepEqual([bytes.length, Buffer.from(bytes).equals(Buffer.from(builtOf(DOCUMENT)))], [982749, true]);

    // The fast route read every block it wrote back as written.
    assert.match(committedJournal(), /every block written read back byte for byte as written/);
    assert.match(committedJournal(), /sync: written, the remote new-configuration/);

  });

test('the build the unit was given is taken over as Old TV, learned, Acme X1 of type 1, its keys and screen sending its codes, and finished as learned/0 with its three commands',
  lab.skipUnless(DOCUMENT, RUN), () => {

    proves(11, ['harmony-650'], [
      'docs/test-notes/harmony-650.md#a-device-made-of-learned-codes-4-december-2026',
      'packages/bench/test/harmony-600-650-700/learned-device-runs.test.ts',
    ]);

    const document = documentOf(DOCUMENT) as unknown as Recipe;
    const takeover = beginTakeover(parse(builtOf(DOCUMENT)));
    const tv = takeover.devices.find((one) => one.name === 'Old TV')!;

    // Our record names it learned, with its maker, model and kind, and offers no catalogue device.
    assert.equal(tv.index, OLD_TV);
    assert.deepEqual(tv.learned, {
      manufacturer: 'Acme',
      model: 'X1',
      type: 1,
    });
    assert.equal(tv.catalogue, undefined);

    // Device mode: Mute and Volume Up send codes 1 and 2, the screen's one entry code 3, which is also its power.
    const keys = tv.keys as readonly { key: string; steps: readonly { device: number; code?: number }[] }[];

    assert.deepEqual(keys.map((one) => [one.key, one.steps.map((step) => `${step.device}.${step.code}`)]).sort(), [
      ['VolumeMute', [`${OLD_TV}.1`]],
      ['VolumeUp', [`${OLD_TV}.2`]],
    ]);
    assert.deepEqual(tv.screen, [{
      label: 'Power Toggle',
      deviceLabel: true,
      steps: [{
        device: OLD_TV,
        code: 3,
      }],
    }]);
    assert.deepEqual(tv.power, {
      on: [3],
      off: [3],
    });

    // Finished with no choice, the document's device is learned again, its commands as read off the configuration.
    const done = finishTakeover(takeover, { model: document.model, devices: [] });
    const back = done.document.devices.find((one) => one.name === 'Old TV')!;

    assert.equal(back.device, 'learned/0');
    assert.equal(back.definition?.source, 'learned');
    assert.equal(back.definition?.record['manufacturer'], 'Acme');
    assert.equal(back.definition?.record['model'], 'X1');
    assert.equal(back.definition?.record['deviceType'], 1);
    assert.deepEqual(Object.keys(back.commands ?? {}).sort(), ['PowerToggle', 'VolumeMute', 'VolumeUp']);
    assert.ok(Object.values(back.commands ?? {}).every((command) => command.code?.source === 'configuration'));
    assert.equal(recipe.devices(done.document).find((one) => one.name === 'Old TV')?.learned, true);

  });

test('Mute, Volume Up and the screen\'s Power Toggle were heard as Old TV\'s codes 1, 2 and 3, Channel Up as nothing, and every verdict judged again holds as recorded',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      'Off the cable, point at the Flirc',
      'Devices → Old TV → Mute',
      'Volume Up',
      'Power Toggle on the screen',
      'Channel Up',
      'Devices → KPN → Channel Down',
    ]);

    // Each step's one press, named by the build alone: Old TV's code, stored alike under other devices where the same
    // capture or the same definition is kept, and the KPN's ChannelDown, Logitech's definition, at the end.
    const built = builtOf(DOCUMENT);
    const heard = run.steps.map((step) => step.presses.map((press) => codesOfFrame(built, press.frame)));

    assert.deepEqual(heard, [
      [],
      [['0.38', '0.65', `${OLD_TV}.1`]],
      [['2.75', `${OLD_TV}.2`]],
      [['3.26', `${OLD_TV}.0`, `${OLD_TV}.3`]],
      [],
      [['3.12', '3.16']],
    ]);

    // Channel Up: nothing in the run and nothing in the monitor's log.
    const log = loggedFrames(LOG);

    assert.equal(framesOfStep(log, run, CHANNEL_UP_STEP).length, 0);
    assert.deepEqual(run.steps.map((_, at) => framesOfStep(log, run, at).length), [0, 18, 10, 6, 0, 3]);

    // The preview the expectations name names every press as the build does.
    const preview = labFile(PREVIEW);

    for (const press of run.steps.flatMap((step) => step.presses)) {
      assert.deepEqual(codesOfFrame(preview, press.frame), codesOfFrame(built, press.frame), `frame ${press.frame.seq}`);
    }

    // Every verdict judged again by the bench's judge on the presses as filed: as recorded, every one held.
    const recorded = [
      [],
      [['old_tv · code 1 of work/learned-650/h650-learned-device.preview.bin', true, 'heard at 13.19 s']],
      [['old_tv · code 2 of work/learned-650/h650-learned-device.preview.bin', true, 'heard at 17.26 s']],
      [['old_tv · code 3 of work/learned-650/h650-learned-device.preview.bin', true, 'heard at 21.63 s']],
      [],
      [['kpn · ChannelDown', true, 'heard at 37.23 s']],
    ];

    assert.deepEqual(run.steps.map((step) => outcome(step.verdicts)), recorded);
    assert.deepEqual(run.steps.map((step) => outcome(judge(step))), recorded);

    // And Old TV's three on their presses named afresh by the preview alone.
    for (const at of OLD_TV_STEPS) {
      const step = run.steps[at]!;

      assert.deepEqual(outcome(judge({
        expect: step.expect,
        presses: namedByPreview(step),
      })), recorded[at]);
    }

  });

test('the LG\'s held Mute ran on into Volume Up\'s step as repeats of its press, and the Denon\'s Mute and the KPN\'s were heard as five and six frames',
  lab.skipUnless(RUN, LOG), () => {

    const run = runOf(RUN);
    const log = loggedFrames(LOG);
    const mute = run.steps[MUTE_STEP]!.presses[0]!.frame.seq;
    const repeatsOf = (seq: number) => log.filter((frame) => frame.repeatOf === seq);

    // The Mute's press and its 22 repeats, five of them inside the next step, whose one press is the Denon's Mute.
    assert.equal(repeatsOf(mute).length, 22);
    assert.equal(framesOfStep(log, run, VOLUME_UP_STEP).filter((frame) => frame.repeatOf === mute).length, 5);

    const denon = run.steps[VOLUME_UP_STEP]!.presses;

    assert.equal(denon.length, 1);
    assert.equal(repeatsOf(denon[0]!.frame.seq).length + 1, 5);
    assert.equal(framesOfStep(log, run, POWER_STEP).length, 6);
    assert.equal(run.steps[CHANNEL_DOWN_STEP]!.presses.length, 1);

  });

test('the control: each of Old TV\'s expectations judged on the other two steps\' presses fails, heard 0 of 1',
  lab.skipUnless(RUN), () => {

    const run = runOf(RUN);
    const failed = OLD_TV_STEPS.flatMap((want) => OLD_TV_STEPS
      .filter((at) => at !== want)
      .map((at) => judge({
        expect: run.steps[want]!.expect,
        presses: run.steps[at]!.presses,
      })[0]!)
      .map((one) => [one.ok, one.detail]));

    assert.deepEqual(failed, OLD_TV_STEPS.flatMap(() => [[false, 'heard 0 of 1'], [false, 'heard 0 of 1']]));

  });
