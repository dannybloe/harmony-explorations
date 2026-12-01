/**
 * **A learned command with a standard name lands on its usual key by its device's role, on a unit**, R22 for the
 * Harmony 650: the KPN box's Channel Up, learned off the box's own remote, kept as the KPN's ChannelUp and as a
 * SkipForward the KPN's definition lacks, sent by the bench unit from Channel Up and Skip in TV kijken and from Skip in
 * the KPN's device mode, with nobody mapping either key by hand.
 *
 * **What was run.** The lab's `work/learned-650/h650-learned-key.json` is the document the unit held before,
 * `h650-learned-channel-up.json`, with two changes made through the toolkit: TV kijken's Channel Up, which stated the
 * sequence Twice Mute, put back to its default, which by the KPN's channel changing role in TV kijken is the KPN's
 * ChannelUp, the learned code; and the KPN given a SkipForward with that same learned code. Each build is kept beside its
 * document as `.built.bin`, the one the sync wrote; `h650-learned-key.preview.bin` is the same document built before the
 * sync, on the bench's list, so the monitor named the build's codes during the run. The bench test
 * `irtests/done/650-learned-key.json`, "Harmony 650, a learned Channel Up on its usual keys by the KPN's role": Watch TV,
 * Channel Up three times, Skip three times, Devices, KPN, Skip twice, All Off.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document differs from the one before in those two changes alone**, and the toolkit answers TV kijken's
 *    Channel Up, its Skip and device mode's Skip as the KPN's commands by default, `recipe.key`.
 * 2. **The build holds the learned record twice**: the KPN group's code 14, ChannelUp, and code 38, SkipForward, are the
 *    same bytes, a class 1 record, and the same bytes as code 14 of the build before, the record the box obeyed in the
 *    run before this one. Code 38 is new: in the build before it was the KPN's PowerToggle, which moved to 39.
 * 3. **The keys send it, walked by the takeover's model of the remote**, `takeovermodel.ts`, which reads the build's own
 *    key maps and not the builder's plan: after Watch TV, Channel Up sends code 14 and Skip code 38, once a press, and
 *    the KPN's Skip in device mode code 38.
 * 4. **The run heard each press of those three steps as four frames**, from the monitor's log, a second file written by
 *    another path than the run: 12, 12 and 8 frames, split by the silence between them into 3, 3 and 2 presses of four,
 *    about 86 ms apart within a press. Every frame is matched from its pulses against the build alone, so the names the
 *    monitor gave it at the bench take no part. A frame the build names as the learned record, opening or repeat, is
 *    whole; a frame it names as nothing at all is broken. Channel Up: every first frame named as code 14 and 38 alike,
 *    10 frames whole and 2 broken. Skip: the first frames of two presses of three named so, the third press's first
 *    frame broken, 7 whole and 5 broken, which is the run's own verdict of 2 of 3. Skip in device mode: both first
 *    frames named so, 7 whole and 1 broken. The preview the monitor named from names every one of those frames as the
 *    build does. Why the Flirc hears the 650's 56 kHz frames broken where the box takes them is left open, as the test
 *    notes leave it.
 *
 * **The control**: the build the unit held before sends the LG TV's Mute twice a press from TV kijken's Channel Up, its
 * Twice Mute, and nothing from Skip in TV kijken or in device mode; none of the 32 frames of the three steps is that
 * Mute, and none is named as its code 38. It does name the whole frames as its code 14, since it already held the learned
 * code as the KPN's ChannelUp, sent then from device mode's Channel Up alone; so what makes this run the evidence is that
 * the keys pressed sent it, which in the build before they did not.
 *
 * **The Denon's power on and off, whose verdicts failed at the bench, "heard 0 of 1", while a Denon power code was heard
 * each time.** The judge, `judge` in `src/irsession.ts`, takes a frame for an expectation by a command when one of its
 * matches carries both the device's name and that command's name. Of the two power frames' matches, those of every
 * configuration on the bench's list carry no command, whatever it calls the receiver, Denon in the 650's builds among
 * them: a configuration's code gets its command's name from Logitech's catalogue, and here the catalogue route named the
 * Denon's input frame and neither power frame. PowerOn and PowerOff came only from the Harmony Touch's documents, under
 * their name for the receiver, Denon AV Receiver. The bench test expected Denon and PowerOn, which no match carried, so
 * the failed verdict was the expectation's.
 * The earlier runs of the same setup held because they expected otherwise: "Harmony 650, activities on the activity
 * keys a person chose" named both, Denon and Denon AV Receiver, and "Harmony 650, Logitech's compile of the test setup
 * taken over" named the power codes by their number in its preview, the form `expectationOf` in
 * `test/takeover/takeoverbench.ts` gives a code the catalogue does not name, and their frames were named the same way as
 * these. So the bench test's expectation now names them by number, codes 118 and 119 of the preview, the codes the walk
 * of Watch TV and All Off sends; judged again on the run's own presses, every verdict holds, and the expectation the run
 * was made with, kept in the run, fails as it did. Nothing in the monitor or the judge changed.
 *
 * **What would have falsified it**: a key sending something else or nothing, a second code in a step, a press heard as
 * any code of the build but the learned record, or a step whose presses the silence between frames does not split as
 * the instruction pressed them.
 *
 * **What this does not show**: that the box took these presses, since the 650 was pointed at the Flirc and the box was
 * not watched; the box's taking the same record from device mode's Channel Up is the run before,
 * `learned-channel-up-runs.test.ts`. A learned command on the volume keys, which take the volume device's own keys by
 * the same rule and were not built here; any model but the 650. **Which architectures**: the Harmony 650 on
 * application 0.4, one unit, one run.
 *
 * **Sources checked first**: the unit's test notes, "A learned command on its usual keys by its device's role"; the
 * codec's test of the same build on the reference, `packages/config/test/families/harmony-600-650-700/learnedkey.test.ts`,
 * whose reading by the takeover this repeats on the build the sync wrote; the learned Channel Up's runs test before it;
 * `reference/architectures/harmony-600-650-700/compiler.md` for the role rule. Logitech's client was not consulted: the
 * question is what a configuration of ours does on a remote.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { devices, parse, recipe } from '@freeharmony-sdk/config/node';
import { irClass, irGroups } from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

import { judge, testDefinitions, type Verdict } from '../../src/irsession.ts';
import { codeBytes, type Step } from '../takeover/takeoverbench.ts';
import {
  builtOf,
  codesOfFrame,
  documentOf,
  framesOfStep,
  loggedFrames,
  pressesOf,
  runOf,
  walkedCodes,
  type LoggedFrame,
} from './runs650.ts';

const DOCUMENT = 'h650_learned_key_document';
const BEFORE = 'h650_learned_channel_up_document';
const RUN = 'h650_learned_key_run';
const LOG = 'h650_learned_key_monitor_log';

/** The build before the sync, which the bench's list holds and the run's expectation names. */
const PREVIEW = 'work/learned-650/h650-learned-key.preview.bin';

/** The groups of these builds, as the build stores them: the LG TV's, the Denon's and the KPN's. */
const LG_GROUP = 0;
const DENON_GROUP = 2;
const KPN_GROUP = 3;

/** The Denon's power on and power off in the build the unit holds, as the walk of Watch TV and All Off sends them. */
const DENON_ON = 118;
const DENON_OFF = 119;

/** The run's steps that start TV kijken and end it, by their place in the run. */
const WATCH_TV_STEP = 1;
const ALL_OFF_STEP = 5;

/** The bench test this run was made from, by its file's name. */
const DEFINITION = '650-learned-key';

/** The KPN's ChannelUp and SkipForward in the build the unit holds, both the learned record. */
const CHANNEL_UP = 14;
const SKIP = 38;

/** The learned record as a step names it, `group.code`: two codes stored alike, so a frame of one is a frame of both. */
const LEARNED = [`${KPN_GROUP}.${CHANNEL_UP}`, `${KPN_GROUP}.${SKIP}`];

/** The run's steps that press a key sending the learned record, by their place in the run. */
const CHANNEL_UP_STEP = 2;
const SKIP_STEP = 3;
const DEVICE_SKIP_STEP = 4;
const LEARNED_STEPS = [CHANNEL_UP_STEP, SKIP_STEP, DEVICE_SKIP_STEP];

/** The steps of the bench test after the preamble, as the walk reads them. */
const STEPS: readonly Step[] = [
  {
    keys: ['Watch TV'],
    presses: [{ start: 'TV kijken' }],
  },
  {
    keys: ['Channel Up', 'Channel Up', 'Channel Up'],
    presses: [
      { key: 'ChannelUp' },
      { key: 'ChannelUp' },
      { key: 'ChannelUp' },
    ],
  },
  {
    keys: ['Skip', 'Skip', 'Skip'],
    presses: [
      { key: 'SkipForward' },
      { key: 'SkipForward' },
      { key: 'SkipForward' },
    ],
  },
  {
    keys: ['Devices', 'KPN', 'Skip', 'Skip'],
    presses: [
      {
        device: 'KPN',
        key: 'SkipForward',
      },
      {
        device: 'KPN',
        key: 'SkipForward',
      },
    ],
  },
  {
    keys: ['All Off'],
    presses: [{ allOff: true }],
  },
];

/** The part of a document read here: each device's name and commands, each activity's name and keys. */
interface Document {
  readonly devices: {
    readonly id: string;
    readonly name: string;
    commands?: Record<string, { readonly code?: unknown }>;
  }[];
  readonly activities: {
    readonly id: string;
    readonly name: string;
    keys?: unknown;
  }[];
}

/** A file of the lab by its path, failing rather than skipping once the lab is there. */
function labFile(path: string): Uint8Array {

  const full = `${lab.LAB ?? ''}/${path}`;
  assert.ok(existsSync(full), `${path} is in the lab`);

  return new Uint8Array(readFileSync(full));

}

/** The frames of the monitor's log inside a step of the run. */
const framesOf = (at: number): LoggedFrame[] => framesOfStep(loggedFrames(LOG), runOf(RUN), at);

/** Whether a build names a frame as the learned record, opening or repeat. */
const isWhole = (built: Uint8Array, frame: LoggedFrame): boolean => codesOfFrame(built, frame, true)
  .includes(LEARNED[0]!);

test('the document puts TV kijken\'s Channel Up back to its default and gives the KPN a SkipForward with its learned ChannelUp\'s code, and differs from the one before in nothing else',
  lab.skipUnless(DOCUMENT, BEFORE), () => {

    const before = documentOf(BEFORE) as unknown as Document;
    const after = documentOf(DOCUMENT) as unknown as Document;
    const kpnAt = after.devices.findIndex((one) => one.name === 'KPN');
    const tvAt = after.activities.findIndex((one) => one.name === 'TV kijken');
    const kpn = after.devices[kpnAt]!;

    // The SkipForward holds the very code the ChannelUp holds, which the document before already gave it.
    assert.deepEqual(kpn.commands?.['SkipForward']?.code, kpn.commands?.['ChannelUp']?.code);
    assert.deepEqual(kpn.commands?.['ChannelUp'], before.devices[kpnAt]!.commands?.['ChannelUp']);
    assert.equal(before.devices[kpnAt]!.commands?.['SkipForward'], undefined);

    // TV kijken's Channel Up stated the sequence before and states nothing now.
    assert.deepEqual(before.activities[tvAt]!.keys, [{
      key: 'ChannelUp',
      action: { sequence: 'Twice Mute' },
    }]);
    assert.equal(after.activities[tvAt]!.keys, undefined);

    // With those two taken out of both, the documents are the same.
    const without = (document: Document): Document => {

      const copy = structuredClone(document);

      delete copy.activities[tvAt]!.keys;
      delete copy.devices[kpnAt]!.commands?.['SkipForward'];

      return copy;

    };

    assert.deepEqual(without(after), without(before));

    // The toolkit answers the three keys as the KPN's commands by default, by its role: nobody mapped them.
    const opened = recipe.open(after);
    const press = (owner: { device: string } | { activity: string }, key: string) => {

      const first = recipe.key(opened, { owner, key })?.presses[0];

      return {
        action: first?.action,
        isDefault: first?.isDefault,
      };

    };
    const kpnDefault = (command: string) => ({
      action: {
        device: kpn.id,
        command,
      },
      isDefault: true,
    });
    const tv = { activity: after.activities[tvAt]!.id };

    assert.deepEqual(press(tv, 'ChannelUp'), kpnDefault('ChannelUp'));
    assert.deepEqual(press(tv, 'SkipForward'), kpnDefault('SkipForward'));
    assert.deepEqual(press({ device: kpn.id }, 'SkipForward'), kpnDefault('SkipForward'));

  });

test('the build holds the learned record as the KPN\'s code 14 and 38 alike, the same bytes as code 14 of the build before',
  lab.skipUnless(DOCUMENT, BEFORE), () => {

    const c = parse(builtOf(DOCUMENT));
    const was = parse(builtOf(BEFORE));

    assert.equal(devices(c).find((one) => one.group === KPN_GROUP)?.name, 'KPN');
    assert.equal(devices(c).find((one) => one.group === LG_GROUP)?.name, 'LG_TV');

    // Code 14 and code 38 are one record twice, and it is the record the build before held as code 14.
    const learned = codeBytes(c, KPN_GROUP, CHANNEL_UP);

    assert.equal(codeBytes(c, KPN_GROUP, SKIP), learned);
    assert.equal(codeBytes(was, KPN_GROUP, CHANNEL_UP), learned);
    assert.equal(irClass(c, irGroups(c)![KPN_GROUP]!.addresses[CHANNEL_UP]!), 1);

    // Code 38 is new: the KPN group has one record more, and the build before's 38 is now 39.
    assert.equal(irGroups(c)![KPN_GROUP]!.addresses.length, irGroups(was)![KPN_GROUP]!.addresses.length + 1);
    assert.notEqual(codeBytes(was, KPN_GROUP, SKIP), learned);
    assert.equal(codeBytes(c, KPN_GROUP, SKIP + 1), codeBytes(was, KPN_GROUP, SKIP));

  });

test('after Watch TV, Channel Up and Skip send the learned record in TV kijken, and Skip in the KPN\'s device mode, walked on the build the unit holds',
  lab.skipUnless(DOCUMENT), () => {

    const walked = walkedCodes(parse(builtOf(DOCUMENT)), STEPS);

    assert.deepEqual(walked.map((step) => step.sent), [
      ['0.63', '3.39', '2.118', '0.32', '2.40'],
      [LEARNED[0], LEARNED[0], LEARNED[0]],
      [LEARNED[1], LEARNED[1], LEARNED[1]],
      [LEARNED[1], LEARNED[1]],
      ['0.64', '2.119', '3.39'],
    ]);

  });

test('the three steps heard 3, 3 and 2 presses of four frames, each first frame named as the learned record by the build alone but one of Skip\'s, 10, 7 and 7 frames whole and 2, 5 and 1 broken',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    proves(22, ['harmony-650'], ['docs/test-notes/harmony-650.md#a-learned-command-on-its-usual-keys-by-its-devices-role-1-december-2026']);

    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      'Off the cable, point at the KPN box',
      'Watch TV, wait until the remote is done',
      'Channel Up → Channel Up → Channel Up',
      'Skip → Skip → Skip',
      'Devices → KPN → Skip → Skip',
      'All Off, wait until the remote is done',
    ]);

    // The log is the one the run was filed from: every frame of it falls inside a step, and every press of the run is
    // a frame of it.
    const log = loggedFrames(LOG);

    assert.deepEqual(run.steps.map((_, at) => framesOf(at).length), [0, 15, 12, 12, 8, 10]);
    assert.equal(log.length, 57);

    for (const press of run.steps.flatMap((step) => step.presses)) {
      assert.ok(log.some((one) => one.seq === press.frame.seq && one.at === press.frame.at), `frame ${press.frame.seq}`);
    }

    const built = builtOf(DOCUMENT);
    const steps = LEARNED_STEPS.map((at) => pressesOf(framesOf(at)));

    // Split by the silence between them, each press four frames, about 86 ms apart within a press.
    assert.deepEqual(steps.map((presses) => presses.map((press) => press.length)), [[4, 4, 4], [4, 4, 4], [4, 4]]);

    const within = steps.flat().flatMap((press) => press.slice(1).map((frame) => frame.gapUs));

    assert.deepEqual([...new Set(within)].sort(), [85000, 86000]);

    // Each press's first frame against the build alone: the learned record, as code 14 and 38 alike, or nothing.
    assert.deepEqual(steps.map((presses) => presses.map((press) => codesOfFrame(built, press[0]!))), [
      [LEARNED, LEARNED, LEARNED],
      [LEARNED, [], LEARNED],
      [LEARNED, LEARNED],
    ]);

    // Whole and broken frames per step: a frame the build does not name as the learned record it names as nothing.
    const frames = LEARNED_STEPS.map((at) => framesOf(at));
    const broken = frames.map((list) => list.filter((frame) => !isWhole(built, frame)));

    assert.deepEqual(frames.map((list) => list.filter((frame) => isWhole(built, frame)).length), [10, 7, 7]);
    assert.deepEqual(broken.map((list) => list.length), [2, 5, 1]);
    assert.deepEqual(broken.flat().map((frame) => codesOfFrame(built, frame, true)), broken.flat().map(() => []));

    // The monitor's own split of the same frames into presses, which takes a broken frame it cannot tie to the press
    // before for a press of its own.
    assert.deepEqual(LEARNED_STEPS.map((at) => run.steps[at]!.presses.length), [5, 9, 3]);

    // The run's own expectation is the same codes of the preview, which names every frame as the build does.
    const expected = (code: number, times: number) => [{
      device: 'KPN',
      code,
      config: PREVIEW,
      times,
    }];

    assert.deepEqual(LEARNED_STEPS.map((at) => run.steps[at]!.expect), [
      expected(CHANNEL_UP, 3),
      expected(SKIP, 3),
      expected(SKIP, 2),
    ]);

    const preview = labFile(PREVIEW);

    for (const frame of frames.flat()) {
      assert.deepEqual(codesOfFrame(preview, frame, true), codesOfFrame(built, frame, true), `frame ${frame.seq}`);
    }

  });

test('the control: the build before sends the LG TV\'s Mute twice from Channel Up and nothing from Skip, and names none of the three steps\' frames as either',
  lab.skipUnless(BEFORE, RUN, LOG), () => {

    const was = builtOf(BEFORE);
    const walked = walkedCodes(parse(was), STEPS);
    const mute = `${LG_GROUP}.65`;

    // Twice Mute: the LG TV's Mute two times a press, and Skip given nothing in TV kijken or in device mode.
    assert.deepEqual(walked.slice(1, 4).map((step) => step.sent), [
      [mute, mute, mute, mute, mute, mute],
      [],
      [],
    ]);

    // None of the frames is that Mute or the build before's code 38, its KPN PowerToggle; the whole ones are its code
    // 14, the learned ChannelUp it already held, which no key pressed here sent in that build.
    const frames = LEARNED_STEPS.flatMap((at) => framesOf(at));
    const named = frames.map((frame) => codesOfFrame(was, frame, true));

    assert.equal(frames.length, 32);
    assert.deepEqual(named.filter((codes) => codes.includes(mute) || codes.includes(`${KPN_GROUP}.${SKIP}`)), []);
    assert.deepEqual([...new Set(named.map((codes) => codes.join(' ')))].sort(), ['', `${KPN_GROUP}.${CHANNEL_UP}`]);

  });

test('Watch TV and All Off hold every verdict on the bench test\'s expectation, which names the Denon\'s power codes by their number in the preview, since the monitor named those frames by no command under the Denon\'s name in the 650\'s builds',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const run = runOf(RUN);
    const built = builtOf(DOCUMENT);
    const found = testDefinitions(fileURLToPath(new URL('../../irtests/done/', import.meta.url)))
      .find((one) => one.id === DEFINITION);

    assert.ok(found, `${DEFINITION}.json in irtests/done/`);

    // The Denon's power press of each step, found by the build alone: one press each, its power on and its power off.
    const power = [WATCH_TV_STEP, ALL_OFF_STEP].map((at, place) => {

      const code = `${DENON_GROUP}.${[DENON_ON, DENON_OFF][place]!}`;
      const presses = run.steps[at]!.presses.filter((press) => codesOfFrame(built, press.frame).includes(code));

      assert.equal(presses.length, 1, code);

      return presses[0]!;

    });

    // What the monitor named those two frames by at the bench: under the name the 650's builds give the receiver,
    // Denon, no command at all, and the power command's name only under the Harmony Touch's, Denon AV Receiver.
    const commandsUnder = (device: string) => power.map((press) => [...new Set(press.frame.matches
      .filter((one) => one.device === device)
      .map((one) => one.command))]);

    assert.deepEqual(commandsUnder('Denon'), [[undefined], [undefined]]);
    assert.deepEqual(commandsUnder('Denon AV Receiver'), [
      ['PowerOn', 'PowerOn-MainZone'],
      ['PowerOff', 'PowerOff-MainZone'],
    ]);

    // And no match of any configuration carries a command: every name comes from the Touch's documents.
    const namedUnder = power.map((press) => [...new Set(press.frame.matches
      .filter((one) => one.command !== undefined)
      .map((one) => one.device))]);

    assert.deepEqual(namedUnder, [['Denon AV Receiver'], ['Denon AV Receiver']]);
    // The preview the expectation names holds both, under Denon.
    const inPreview = (press: (typeof power)[number]) => press.frame.matches
      .some((one) => one.config === PREVIEW && one.device === 'Denon');

    assert.ok(power.every(inPreview));

    // The Denon's input in the same start is named under Denon, which is why it held where its power on did not.
    const input = run.steps[WATCH_TV_STEP]!.presses
      .find((press) => codesOfFrame(built, press.frame).includes(`${DENON_GROUP}.40`));
    const inputNames = input?.frame.matches
      .filter((one) => one.device === 'Denon' && one.command !== undefined)
      .map((one) => one.command);

    assert.ok(inputNames !== undefined && inputNames.length > 0);
    assert.deepEqual([...new Set(inputNames)], ['InputCbl/Sat']);

    // The control: the expectation the run was made with, kept in the run, judged again fails on the Denon's power
    // alone, as the run recorded it, so the verdict is the judge reading that expectation and not a frame not heard.
    const failing = (verdicts: readonly Verdict[]) => verdicts
      .filter((one) => !one.ok)
      .map((one) => `${one.expected}: ${one.detail}`);

    assert.deepEqual([WATCH_TV_STEP, ALL_OFF_STEP].map((at) => failing(judge(run.steps[at]!))), [
      ['denon · PowerOn: heard 0 of 1'],
      ['denon · PowerOff: heard 0 of 1'],
    ]);
    assert.deepEqual([WATCH_TV_STEP, ALL_OFF_STEP].map((at) => failing(run.steps[at]!.verdicts)), [
      ['denon · PowerOn: heard 0 of 1'],
      ['denon · PowerOff: heard 0 of 1'],
    ]);

    // The bench test's expectation now, the codes the walk sends by their number in the preview, judged on the same
    // presses: every verdict holds, the Denon's power on and off among them.
    const judged = [WATCH_TV_STEP, ALL_OFF_STEP].map((at) => judge({
      expect: found.definition.steps[at]!.expect ?? [],
      presses: run.steps[at]!.presses,
    }));

    assert.deepEqual(judged.map((verdicts) => verdicts.length), [5, 3]);
    assert.deepEqual(judged.map(failing), [[], []]);

  });
