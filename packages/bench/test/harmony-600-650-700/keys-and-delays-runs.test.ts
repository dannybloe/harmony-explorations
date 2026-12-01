/**
 * **A key given a sequence and a device mode key given nothing, heard on a Harmony 650**, R31 and R32 for the 650, and
 * two delays a document states, a delay after an input change and a delay between commands, as the build holds them and
 * as far as the run's timings show them: the removals setup with four changes, synced to the bench unit through its
 * adoption record and run on the infrared monitor.
 *
 * **What was run.** The lab's `work/three-runs-650/h650-three-runs.json`, its build kept beside it as `.built.bin`, the
 * one the sync wrote. It is the document the unit held before, `work/removals-650/h650-removals.json`, with four
 * changes: the Denon states a delay after an input change of 4.0 seconds where its definition gives 1.0; the LG TV a
 * delay between commands of 1.5 seconds where its definition gives 0.1; TV kijken holds a sequence, Twice Mute, the LG
 * TV's Mute twice with no pause, on its Channel Up; and the KPN's own Channel Up is given nothing. The bench test
 * `irtests/done/650-three-runs.json`: Watch TV, Channel Up, Devices, KPN, Channel Up, Channel Down, All Off, Watch a
 * Movie, All Off. It expects nothing, so the monitor judged nothing at the bench and every verdict here is this file's.
 * The monitor's log the run was filed from holds 81 frames before the run, of the learns that went before it in the
 * same session, and none after it.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document is the one before with those four changes and nothing else**, but its description, and the toolkit
 *    answers TV kijken's Channel Up as the sequence and the KPN's Channel Up as nothing, neither a default, where the
 *    document before answered both as the KPN's ChannelUp by default.
 * 2. **Every press is a code the build stores, and every step is what the takeover walk of the build sends**,
 *    `takeovermodel.ts` reading the build's own key maps rather than the builder's plan, matched from the pulses
 *    against the build alone, `runs650.ts`, and named again by the document's own definitions. The first All Off is
 *    held as a set: the walk is sure the KPN's PowerToggle goes out before the Denon's PowerOff, and the remote sent it
 *    after, as the learned key run's All Off of the same activity heard it too. The walk reads the build's delays, and
 *    the unit holds saved delays of its own, the KPN's delay between devices of 1.0 second among them by the bench
 *    test's description; whether that is why is not settled here.
 * 3. **A key given a sequence, R31**: the walk sends the LG TV's code 65 twice from TV kijken's Channel Up, the copy of
 *    its Mute the build keeps for the sequence's step, stored alike with the Mute's own code 38. The run heard two
 *    presses of two frames each, both named as codes 38 and 65 alike, 324 ms apart start to start by the host's clock,
 *    the silence the receiver read between them 214 ms. With the run of keys chosen in an activity before it,
 *    `key-choices-runs.test.ts`, where TV kijken's Channel Up given the Denon's Mute sent it and its Channel Down given
 *    nothing sent nothing, a key in an activity has now been heard given each of the three a person can give it.
 * 4. **A device mode key given nothing, R32**: the walk sends nothing from the KPN's Channel Up in device mode, and the
 *    run holds no press in that step and the monitor's log, a second file written by another path, no frame; the KPN's
 *    Channel Down beside it, which nobody chose, sent its own code, one press of four frames. With the run of keys
 *    chosen before it, where the KPN's own Volume Up given the Denon's VolumeUp sent it, a device mode key has been
 *    heard given another device's command and given nothing.
 * 5. **The two delays are in the build, where the firmware reads them**: the quantity, in tenths of a second, that each
 *    send list carries beside its send, the `0x7C` of `reference/config-format/actions.md`. Read off the build by the
 *    takeover, the Denon's delay after an input change is 4000 ms and the LG TV's delay between commands 1500 ms,
 *    against 1000 and 100 in the build before. In the send lists, the Denon's 19 that carried 10 tenths in the build
 *    before carry 40 now, its other 120 at 1 in both; 10 of the LG TV's carry 15 where they carried 1, its PowerOn, its
 *    PowerOff and its input and screen state commands, and its other 64 carry 1, the Mute and the sequence's copy of it
 *    among them, one more than before, the copy being new. Every other device's quantities are the same in both builds.
 * 6. **What the run's timings show of them, as a measurement only.** At Watch a Movie the Denon's InputMediaPlayer came
 *    4553 ms after its PowerOn and the Plasma's InputHdmi2 3176 ms after the Denon's input, start to start, where the
 *    removals run, whose build held the definition's 1.0 second, had 4556 and 3181 ms: within a tenth of a second of
 *    each other, with 3.0 seconds more stated. The walk sends the Denon's input as its last code of that start. The two
 *    Mutes of the sequence came 324 ms apart, against 1.5 seconds stated for the LG TV, at the quantity of 1 their list
 *    carries. So neither delay showed where this run listened. Why, by the 0.2 build's reading, is the test notes' and
 *    `reference/architectures/harmony-600-650-700/compiler.md`'s: a send's quantity is waited after its code and holds
 *    back only that device's next code. No test here asserts that reading.
 *
 * **The control**: the build the unit held before sends the KPN's ChannelUp from TV kijken's Channel Up and from the
 * KPN's Channel Up in device mode, and the KPN's ChannelDown from Channel Down. The run judged by that build fails at
 * the two keys the document changed and holds at Watch TV, Channel Down, Watch a Movie and both All Offs; it names
 * neither press of Channel Up as the KPN's ChannelUp, and names both as its own Mute, code 38, which no key pressed
 * here sent in that build.
 *
 * **What would have falsified it**: Channel Up in TV kijken sending anything but two Mutes, or one; a frame in the
 * KPN's Channel Up step; Channel Down sending anything but the KPN's ChannelDown; a press not a code of the build; the
 * document differing from the one before in anything but the four changes; a delay the document states missing from the
 * build's quantities, or another device's quantity moving; the run holding whole against the build before.
 *
 * **What this does not show**: that either delay is waited where a person would notice it, which the test notes leave
 * open and later runs pursue; a key given a sequence in device mode; a delay put back to its default heard after one
 * stated. **Which architectures**: the Harmony 650 on application 0.2, one unit, one run; the 600, 665 and 700 build
 * the same and have not run it.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-650.md`, "A delay after an input change, a
 * delay between commands, a key given a sequence and a device key given nothing", and "Keys chosen, steps of their own,
 * a repeat count and an activity switched off"; `reference/config-format/actions.md` for the quantity beside a send;
 * `reference/how-a-harmony-works.md` for the two maps; the codec's tests of a key choice's build,
 * `packages/config/test/families/harmony-600-650-700/recipekeys.test.ts`; the runs tests beside this one, whose helpers
 * it uses. Logitech's client was not consulted: the question is what a configuration of ours does on a remote.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and intervals.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  beginTakeover,
  parse,
  recipe,
  type Container,
  type Recipe,
} from '@freeharmony-sdk/config/node';
import { DEVICE_QUANTITY, SEND_INFRARED } from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

import type { Run } from '../../src/irsession.ts';
import type { Step } from '../takeover/takeoverbench.ts';
import {
  PREAMBLE,
  asWalked,
  builtOf,
  documentOf,
  framesInSteps,
  framesOfStep,
  heardCodes,
  heardNames,
  loggedFrames,
  runOf,
  walkedCodes,
  type WalkedCodes,
} from './runs650.ts';

const DOCUMENT = 'h650_three_runs_document';
const RUN = 'h650_three_runs_run';
const LOG = 'h650_three_runs_monitor_log';

/** The document the unit held before, the removals setup, and its run. */
const BEFORE = 'h650_removals_document';
const BEFORE_RUN = 'h650_removals_run';

/** The steps after the preamble, as the walk reads them. */
const STEPS: readonly Step[] = [
  { keys: ['Watch TV'], presses: [{ start: 'TV kijken' }] },
  { keys: ['Channel Up'], presses: [{ key: 'ChannelUp' }] },
  {
    keys: ['Devices', 'KPN', 'Channel Up'],
    presses: [{
      device: 'KPN',
      key: 'ChannelUp',
    }],
  },
  {
    keys: ['Channel Down'],
    presses: [{
      device: 'KPN',
      key: 'ChannelDown',
    }],
  },
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: ['Watch a Movie'], presses: [{ start: 'Film kijken' }] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
];

/** The places in `STEPS` of the steps read by name; the run's own step is one more, after the preamble. */
const CHANNEL_UP = 1;
const KPN_CHANNEL_UP = 2;
const CHANNEL_DOWN = 3;
const ALL_OFF = 4;
const WATCH_A_MOVIE = 5;

/** The groups of these builds, as the build stores them: the LG TV's, the Denon's and the KPN's. */
const LG_GROUP = 0;
const DENON_GROUP = 2;
const KPN_GROUP = 3;

/** The LG TV's Mute, and the one record the build keeps for the sequence's step, stored alike. */
const MUTE = `${LG_GROUP}.38`;
const MUTE_COPY = `${LG_GROUP}.65`;

/** The KPN's ChannelUp and ChannelDown. */
const KPN_UP = `${KPN_GROUP}.14`;
const KPN_DOWN = `${KPN_GROUP}.12`;

/** A tenth of a second, the unit a configuration states a delay in, in milliseconds. */
const TENTH = 100;

/** The sequence TV kijken holds, as the document states it. */
const SEQUENCE = {
  name: 'Twice Mute',
  steps: [
    {
      device: 'LG TV',
      command: 'Mute',
    },
    {
      device: 'LG TV',
      command: 'Mute',
    },
  ],
};

/** The part of a document read here: its description, each device's timing and keys, each activity's keys. */
interface Document {
  about?: string;
  readonly devices: {
    readonly id: string;
    readonly name: string;
    timing?: Record<string, number>;
    keys?: unknown;
  }[];
  readonly activities: {
    readonly id: string;
    readonly name: string;
    keys?: unknown;
    sequences?: unknown;
  }[];
}

/**
 * How many send lists of each device carry each quantity, `{ group: { tenths: lists } }`: every action list holding a
 * send, as the 650's build writes one, a `0x7F`, the send and the quantity of the send's device.
 */
function quantitiesOf(c: Container): Record<number, Record<number, number>> {

  const counted: Record<number, Record<number, number>> = {};

  for (const list of c.actionLists() ?? []) {

    const sends = list.filter((one) => one.opcode === SEND_INFRARED);
    if (sends.length === 0) continue;

    // One send and one quantity a list, naming the same device: the shape every send list of these builds has.
    const quantities = list.filter((one) => one.opcode === DEVICE_QUANTITY);

    assert.equal(sends.length, 1);
    assert.equal(quantities.length, 1);
    assert.equal(quantities[0]!.operand >> 8, sends[0]!.operand >> 8);

    const group = sends[0]!.operand >> 8;
    const tenths = quantities[0]!.operand & 0xff;
    const ofGroup = (counted[group] ??= {});

    ofGroup[tenths] = (ofGroup[tenths] ?? 0) + 1;

  }

  return counted;

}

/** The codes of one device whose send list carries a quantity other than 1, `group.code`, sorted. */
function codesAbove(c: Container, group: number): string[] {

  const codes = (c.actionLists() ?? [])
    .filter((list) => list.some((one) => one.opcode === SEND_INFRARED && one.operand >> 8 === group))
    .filter((list) => list.some((one) => one.opcode === DEVICE_QUANTITY && (one.operand & 0xff) !== 1))
    .map((list) => list.find((one) => one.opcode === SEND_INFRARED)!.operand & 0xff);

  return codes
    .sort((a, b) => a - b)
    .map((code) => `${group}.${code}`);

}

/** A step held as a set: every code the walk sends heard once and nothing else, in any order. */
const asASet = (heard: readonly (readonly string[])[], walked: WalkedCodes): boolean => asWalked(heard, {
  sent: walked.sent,
  heard: [],
});

/** A delay a document states for a device, by the device's name and the member's. */
function timingOfDocument(
  document: Document,
  device: string,
  member: string,
): number | undefined {
  return document.devices.find((one) => one.name === device)?.timing?.[member];
}

/** The interval from one press to another in a step, start to start by the host's clock, by their names. */
function between(
  run: Run,
  names: readonly (readonly string[])[],
  step: number,
  from: string,
  to: string,
): number {

  const presses = run.steps[step + 1]!.presses;
  const first = names[step]!.indexOf(from);
  const second = names[step]!.indexOf(to);

  assert.ok(first >= 0 && second >= 0, `${from} and ${to} in step ${step}`);

  return presses[second]!.atMs - presses[first]!.atMs;

}

test('the document is the one the unit held before with a delay after an input change, a delay between commands, a key given a sequence and a device key given nothing, and nothing else changed',
  lab.skipUnless(DOCUMENT, BEFORE), () => {

    const before = documentOf(BEFORE) as unknown as Document;
    const after = documentOf(DOCUMENT) as unknown as Document;
    const lg = after.devices.findIndex((one) => one.name === 'LG TV');
    const denon = after.devices.findIndex((one) => one.name === 'Denon');
    const kpn = after.devices.findIndex((one) => one.name === 'KPN');
    const tv = after.activities.findIndex((one) => one.name === 'TV kijken');

    // The four changes, as the document states them, against nothing or the definition's in the one before.
    assert.deepEqual(after.devices[lg]!.timing, { interKeyDelay: 1500 });
    assert.equal(before.devices[lg]!.timing, undefined);
    assert.equal(after.devices[denon]!.timing?.['inputDelay'], 4000);
    assert.equal(before.devices[denon]!.timing?.['inputDelay'], undefined);
    assert.deepEqual(after.activities[tv]!.sequences, [SEQUENCE]);
    assert.deepEqual(after.activities[tv]!.keys, [{
      key: 'ChannelUp',
      action: { sequence: 'Twice Mute' },
    }]);
    assert.deepEqual(after.devices[kpn]!.keys, [{
      key: 'ChannelUp',
      action: { nothing: true },
    }]);

    // With those four and the description taken out of both, the documents are the same.
    const without = (document: Document): Document => {

      const copy = structuredClone(document);

      delete copy.about;
      delete copy.devices[lg]!.timing;
      delete copy.devices[denon]!.timing?.['inputDelay'];
      delete copy.devices[kpn]!.keys;
      delete copy.activities[tv]!.keys;
      delete copy.activities[tv]!.sequences;

      return copy;

    };

    assert.deepEqual(without(after), without(before));

    // The toolkit answers the two keys as chosen, neither a default; before, both were the KPN's ChannelUp by default.
    const answer = (document: Document, owner: { device: string } | { activity: string }) => {

      const opened = recipe.open(document as unknown as Recipe);
      const first = recipe.key(opened, {
        owner,
        key: 'ChannelUp',
      })?.presses[0];

      return [first?.action, first?.isDefault];

    };
    const tvOwner = { activity: after.activities[tv]!.id };
    const kpnOwner = { device: after.devices[kpn]!.id };
    const kpnChannelUp = {
      device: after.devices[kpn]!.id,
      command: 'ChannelUp',
    };

    assert.deepEqual(answer(after, tvOwner), [{ sequence: 'Twice Mute' }, false]);
    assert.deepEqual(answer(after, kpnOwner), [{ nothing: true }, false]);
    assert.deepEqual(answer(before, tvOwner), [kpnChannelUp, true]);
    assert.deepEqual(answer(before, kpnOwner), [kpnChannelUp, true]);

  });

test('the run is the bench test\'s steps, judged by nothing at the bench, every press a code the build stores and every step the walk\'s, and the log holds its 65 frames step for step and 81 before it',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    const built = builtOf(DOCUMENT);
    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'Watch TV, wait until the remote is done',
      'Channel Up',
      'Devices → KPN → Channel Up (nothing should be heard)',
      'Channel Down',
      'All Off, wait until the remote is done',
      'Watch a Movie, wait until the remote is done',
      'All Off, wait until the remote is done',
    ]);
    assert.deepEqual(run.steps.map((step) => step.expect), run.steps.map(() => []));

    const heard = heardCodes(built, run);
    const walked = walkedCodes(parse(built), STEPS);

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.deepEqual(heard.map((step) => step.length), [5, 2, 0, 1, 3, 4, 2]);

    // Every step as the walk sends it, and All Off also as a set, below.
    const held = walked.map((step, at) => asWalked(heard[at]!, step));

    assert.deepEqual(held, [true, true, true, true, false, true, true]);
    assert.ok(asASet(heard[ALL_OFF]!, walked[ALL_OFF]!));

    // At All Off the walk is sure the KPN's PowerToggle goes before the Denon's PowerOff, and the remote sent it after:
    // the LG TV's PowerOff, the Denon's PowerOff and the KPN's PowerToggle, in the order heard.
    const allOffCodes = [`${LG_GROUP}.64`, `${DENON_GROUP}.119`, `${KPN_GROUP}.38`];

    assert.deepEqual(walked[ALL_OFF]!.heard, [allOffCodes[0], allOffCodes[2], allOffCodes[1]]);
    assert.deepEqual(
      heard[ALL_OFF]!.map((codes) => allOffCodes.find((one) => codes.includes(one))),
      allOffCodes,
    );

    // Named again by the document's own definitions.
    assert.deepEqual(heardNames(documentOf(DOCUMENT), run), [
      ['LG TV PowerOn', 'KPN PowerToggle', 'Denon PowerOn or Denon PowerOn-MainZone', 'Denon InputCbl/Sat', 'LG TV InputHdmi1'],
      ['LG TV Mute', 'LG TV Mute'],
      [],
      ['KPN ChannelDown or KPN DirectionDown'],
      ['LG TV PowerOff', 'Denon PowerOff or Denon PowerOff-MainZone', 'KPN PowerToggle'],
      ['Plasma PowerOn', 'Denon PowerOn or Denon PowerOn-MainZone', 'Denon InputMediaPlayer', 'Plasma InputHdmi2'],
      ['Plasma PowerOff', 'Denon PowerOff or Denon PowerOff-MainZone'],
    ]);

    // The log: per step the frames the run holds, its presses and their repeats; before the run, the learns of the
    // session; nothing after it.
    const log = loggedFrames(LOG);
    const counted = run.steps.map((step) => step.presses.reduce((sum, one) => sum + 1 + one.repeats, 0));
    const startedAt = Date.parse(run.startedAt);
    const endedAt = Date.parse(run.endedAt ?? '');

    assert.ok(!Number.isNaN(endedAt), 'the run records its end');
    assert.deepEqual(framesInSteps(log, run), counted);
    assert.deepEqual(counted, [0, 15, 4, 0, 4, 10, 19, 13]);
    assert.equal(log.length, 146);
    assert.equal(log.filter((one) => Date.parse(one.at) < startedAt).length, 81);
    assert.equal(log.filter((one) => Date.parse(one.at) >= endedAt).length, 0);

  });

test('TV kijken\'s Channel Up given the sequence Twice Mute sent the LG TV\'s Mute twice, two presses of two frames named so by the build alone, 324 ms apart start to start with a silence of 214 ms between them',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    // Shown on the unit by this run and the run of keys chosen before it, by their tests and their test notes.
    proves(31, ['harmony-650'], [
      'packages/bench/test/harmony-600-650-700/keys-and-delays-runs.test.ts',
      'packages/bench/test/harmony-600-650-700/key-choices-runs.test.ts',
      'docs/test-notes/harmony-650.md#a-delay-after-an-input-change-a-delay-between-commands-a-key-given-a-sequence-and-a-device-key-given-nothing-1-december-2026',
      'docs/test-notes/harmony-650.md#keys-chosen-steps-of-their-own-a-repeat-count-and-an-activity-switched-off-30-november-2026',
    ]);

    const built = builtOf(DOCUMENT);
    const c = parse(built);
    const run = runOf(RUN);
    const walked = walkedCodes(c, STEPS);

    // The walk: the sequence's step twice, the one record the build keeps for it.
    assert.deepEqual(walked[CHANNEL_UP]!.sent, [MUTE_COPY, MUTE_COPY]);

    // Heard: two presses, each one frame and one repeat, each named as the Mute and its copy alike, stored alike.
    const presses = run.steps[CHANNEL_UP + 1]!.presses;

    assert.deepEqual(heardCodes(built, run)[CHANNEL_UP], [[MUTE, MUTE_COPY], [MUTE, MUTE_COPY]]);
    assert.deepEqual(presses.map((one) => one.repeats), [1, 1]);
    assert.equal(framesOfStep(loggedFrames(LOG), run, CHANNEL_UP + 1).length, 4);

    // The spacing: start to start by the host's clock, and the silence the receiver read in front of the second.
    assert.equal(presses[1]!.atMs - presses[0]!.atMs, 324);
    assert.equal(presses[1]!.frame.gapUs, 214_000);

  });

test('the KPN\'s Channel Up in device mode given nothing sent nothing, no press and no frame in its step, and its Channel Down beside it sent the KPN\'s own ChannelDown, one press of four frames',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    // Shown on the unit by this run and the run of keys chosen before it, by their tests and their test notes.
    proves(32, ['harmony-650'], [
      'packages/bench/test/harmony-600-650-700/keys-and-delays-runs.test.ts',
      'packages/bench/test/harmony-600-650-700/key-choices-runs.test.ts',
      'docs/test-notes/harmony-650.md#a-delay-after-an-input-change-a-delay-between-commands-a-key-given-a-sequence-and-a-device-key-given-nothing-1-december-2026',
      'docs/test-notes/harmony-650.md#keys-chosen-steps-of-their-own-a-repeat-count-and-an-activity-switched-off-30-november-2026',
    ]);

    const built = builtOf(DOCUMENT);
    const run = runOf(RUN);
    const walked = walkedCodes(parse(built), STEPS);
    const log = loggedFrames(LOG);

    // The walk: nothing from Channel Up, the KPN's ChannelDown from Channel Down.
    assert.deepEqual(walked[KPN_CHANNEL_UP]!.sent, []);
    assert.deepEqual(walked[CHANNEL_DOWN]!.sent, [KPN_DOWN]);

    // Heard: nothing in the Channel Up step, by the run and by the log, a second file written by another path.
    assert.deepEqual(run.steps[KPN_CHANNEL_UP + 1]!.presses, []);
    assert.equal(framesOfStep(log, run, KPN_CHANNEL_UP + 1).length, 0);

    // And Channel Down's one press: its frame named as the KPN's ChannelDown, three repeats after it.
    const down = run.steps[CHANNEL_DOWN + 1]!.presses;

    assert.equal(down.length, 1);
    assert.ok(heardCodes(built, run)[CHANNEL_DOWN]![0]!.includes(KPN_DOWN));
    assert.equal(down[0]!.repeats, 3);
    assert.equal(framesOfStep(log, run, CHANNEL_DOWN + 1).length, 4);

  });

test('the Denon\'s delay after an input change and the LG TV\'s delay between commands are the build\'s send quantities, 19 lists at 40 tenths and 10 at 15, every other device\'s as before',
  lab.skipUnless(DOCUMENT, BEFORE), () => {

    const c = parse(builtOf(DOCUMENT));
    const was = parse(builtOf(BEFORE));

    // Read off each build by the takeover: the document's, against the definition's in the build before.
    const timing = (container: Container, name: string) => beginTakeover(container)
      .devices
      .find((one) => one.name === name)?.timing;

    assert.deepEqual([timing(c, 'Denon')?.inputDelay, timing(was, 'Denon')?.inputDelay], [4000, 1000]);
    assert.deepEqual([timing(c, 'LG TV')?.interKeyDelay, timing(was, 'LG TV')?.interKeyDelay], [1500, 100]);

    // The send lists' quantities, per device: the Denon's 19 from 10 tenths to 40, ten of the LG TV's from 1 to 15.
    const now = quantitiesOf(c);
    const before = quantitiesOf(was);

    assert.deepEqual(now[DENON_GROUP], {
      1: 120,
      40: 19,
    });
    assert.deepEqual(before[DENON_GROUP], {
      1: 120,
      10: 19,
    });
    assert.deepEqual(now[LG_GROUP], {
      1: 64,
      15: 10,
    });
    assert.deepEqual(before[LG_GROUP], { 1: 73 });

    // The same lists carry them: the Denon's input commands' lists in both builds, and the LG TV's PowerOn, PowerOff and
    // the commands its states send, which carried 1 before.
    assert.deepEqual(codesAbove(c, DENON_GROUP), codesAbove(was, DENON_GROUP));
    assert.deepEqual(codesAbove(c, LG_GROUP), [26, 32, 33, 34, 35, 37, 39, 47, 63, 64].map((code) => `${LG_GROUP}.${code}`));
    assert.deepEqual(codesAbove(was, LG_GROUP), []);

    // The LG TV's one more list is the sequence's copy of its Mute, at 1 as the Mute's own list is.
    const quantityOf = (container: Container, code: string) => (container.actionLists() ?? [])
      .filter((list) => list.some((one) => one.opcode === SEND_INFRARED && `${one.operand >> 8}.${one.operand & 0xff}` === code))
      .map((list) => list.find((one) => one.opcode === DEVICE_QUANTITY)!.operand & 0xff);

    assert.deepEqual([quantityOf(c, MUTE), quantityOf(c, MUTE_COPY)], [[1], [1]]);
    assert.deepEqual([quantityOf(was, MUTE), quantityOf(was, MUTE_COPY)], [[1], []]);

    // Every other device's quantities are the same in both builds.
    const others = (counted: Record<number, Record<number, number>>) => Object.entries(counted)
      .filter((one) => Number(one[0]) !== DENON_GROUP && Number(one[0]) !== LG_GROUP);

    assert.deepEqual(others(now), others(before));
    assert.equal(others(now).length, 4);

  });

test('what the run\'s timings show of the two delays, as a measurement: the Denon\'s input and the Plasma\'s after it came 4553 and 3176 ms after the code before, the removals run 4556 and 3181, and the sequence\'s Mutes 324 ms apart',
  lab.skipUnless(DOCUMENT, RUN, BEFORE, BEFORE_RUN), () => {

    const runs = { now: runOf(RUN), before: runOf(BEFORE_RUN) };
    const names = {
      now: heardNames(documentOf(DOCUMENT), runs.now),
      before: heardNames(documentOf(BEFORE), runs.before),
    };

    // Watch a Movie, by its place among the steps after the preamble: the sixth in this run, the first in the one before.
    const movie = { now: WATCH_A_MOVIE, before: 0 };
    const denonOn = 'Denon PowerOn or Denon PowerOn-MainZone';
    const denonInput = 'Denon InputMediaPlayer';
    const plasmaInput = 'Plasma InputHdmi2';
    const intervals = (way: 'now' | 'before') => [
      between(runs[way], names[way], movie[way], denonOn, denonInput),
      between(runs[way], names[way], movie[way], denonInput, plasmaInput),
    ];

    assert.deepEqual(names.before[movie.before], names.now[movie.now]);
    assert.deepEqual([intervals('now'), intervals('before')], [[4553, 3176], [4556, 3181]]);

    // Within a tenth of a second of the run before, with 3.0 seconds more stated for the Denon's input.
    const moved = intervals('now').map((one, at) => one - intervals('before')[at]!);

    assert.ok(moved.every((one) => Math.abs(one) < TENTH), `${moved.join(' and ')} ms`);

    // The walk sends the Denon's input as its last code of that start.
    const walked = walkedCodes(parse(builtOf(DOCUMENT)), STEPS)[WATCH_A_MOVIE]!.heard;
    const denonCodes = walked.filter((one) => one.startsWith(`${DENON_GROUP}.`));

    assert.deepEqual(denonCodes, [`${DENON_GROUP}.118`, `${DENON_GROUP}.48`]);

    // The sequence's two Mutes, start to start, against the LG TV's 1.5 seconds stated.
    const mutes = runs.now.steps[CHANNEL_UP + 1]!.presses;
    const stated = timingOfDocument(documentOf(DOCUMENT) as unknown as Document, 'LG TV', 'interKeyDelay');

    assert.deepEqual([mutes[1]!.atMs - mutes[0]!.atMs, stated], [324, 1500]);

  });

test('the control: the build before sends the KPN\'s ChannelUp from both Channel Ups, fails the run at those two steps and holds at the other five, and names neither press of Channel Up as the KPN\'s',
  lab.skipUnless(BEFORE, RUN), () => {

    const was = builtOf(BEFORE);
    const run = runOf(RUN);
    const walked = walkedCodes(parse(was), STEPS);
    const heard = heardCodes(was, run);

    // What the keys sent in that build: the KPN's ChannelUp from both, its ChannelDown from Channel Down.
    assert.deepEqual(walked.slice(CHANNEL_UP, CHANNEL_DOWN + 1).map((step) => step.sent), [
      [KPN_UP],
      [KPN_UP],
      [KPN_DOWN],
    ]);

    // Judged by it, the run fails at the two keys the document changed and holds at the rest, All Off as a set.
    const held = walked.map((step, at) => (at === ALL_OFF ? asASet(heard[at]!, step) : asWalked(heard[at]!, step)));

    assert.deepEqual(held, [true, false, false, true, true, true, true]);

    // Channel Up's two presses are its Mute, code 38, which no key pressed here sent in that build, and never its KPN's.
    assert.deepEqual(heard[CHANNEL_UP], [[MUTE], [MUTE]]);
    assert.ok(walked.every((step) => !step.sent.includes(MUTE)));

  });
