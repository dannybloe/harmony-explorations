/**
 * An activity's own Help on the Harmony 600, 650 and 700, read off Logitech's compiles and described from the
 * activity's start, `fourSlotActivityHelp` and `describeActivityHelp`.
 *
 * **What the reading rests on.** Over the 22 compiles of `ARCH14_22_FAMILY`, every one of the 78 activities binds
 * Help's release to a help that reads by structure alone: the attempt where there is one, then four screens per
 * question, whose No sends and asks again and whose Yes goes on, and every way out ending on the activity's working
 * screen. The reader takes no word of the screens to find its way, so the words it returns are a result and not an
 * input.
 *
 * **The calibration is the description against the reading**, by what each question sends: the description reads
 * the activity's start and the state table and nothing of the help, and the reading reads the help and nothing of the
 * start. Two independent ends, the start's writes and transitions and the help's screens and lists, meet on 76 of the
 * 78 activities: the questions in order, which kind each is, what its No sends, what its entering sends and what the
 * attempt sends, compared as infrared codes since Logitech's help sends a command through lists of its own that carry
 * the device's ordinary wait where the start's carry the input's.
 *
 * **The two that differ are one input**, a VCR's Line 1 in one Harmony 700 setup compiled twice, whose value is three
 * commands each a step further down a menu: entering its question sends all three, as the description says, and No
 * sends the last alone, where every other input of several commands, the Sony television's of the calibration setup,
 * sends them all on No. Nothing in the configuration tells the two apart, so the description states the common case
 * and this test counts the one exception exactly.
 *
 * **The build, `withFourSlotActivityHelp`, is read back by the same reader**: the Harmony 650's test setup built from
 * its document, every activity's help found by structure, asking one question per device switched on and one per
 * input the document sets, in the document's words, the attempt sending what the start sends unasked, and the
 * description of each activity's start predicting it as it predicts Logitech's. Left out, `activityHelp` false, no
 * activity binds Help's release; that the build is then the file the remotes ran byte for byte is
 * `test/recipe/references.test.ts`'s.
 *
 * **Off's Help, Help pressed and let go while no activity runs, is read and described the same way**,
 * `fourSlotOffHelp` and `describeOffHelp`. Every one of the 22 compiles binds it in the idle entry, as a map of the
 * location with one case, and asks "Is the X off?" of each device All Off switches off with a command, 131 questions,
 * each with an attempt first; every way out maps the location again, to the activity menu. The description reads All
 * Off's lists and the state table and nothing of the help, and meets the reading on 21 of the 22: the one that differs
 * is a Barco projector whose off has a long press version, which the description counts as toggling and Logitech's
 * help resends unasked. Our build asks after the Harmony 650's test setup's seven devices in the order and the words
 * Logitech's compile of the same setup asks them.
 *
 * **A setup of devices and no activity has Off's Help too.** Logitech's one compile of such a setup, two devices on a
 * Harmony 650, `harvest_650_two_devices`, binds Help's release in its idle entry as the 22 do, asks after both devices
 * in the order the description gives, and leaves through the location into the activity menu, the screen it opens on.
 * So a document of devices and no activity builds it, drawn with the idle chrome, which needs no activity, over the
 * idle state's look: the same seven questions as with the activities, read back by the same reader, leaving into the
 * activity menu as Logitech's does.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { ARCH14_22_FAMILY, require_, sampled, skipUnless, slow } from '@freeharmony-sdk/lab';
import { buildFromRecipe, type Container, parse } from '../../../src/index.ts';
import { activityBindings, caseQueued } from '../../../src/inventory/activities.ts';
import { handlerSets, modeRecords, taggedList } from '../../../src/container/sections.ts';
import { valueMaps } from '../../../src/container/valuemap.ts';
import { screenRecordModes } from '../../../src/families/harmony-600-650-700/screenrecords.ts';
import { arch14Starts } from '../../../src/families/harmony-600-650-700/start.ts';
import { overflowingLists, queueRun } from '../../../src/container/queue.ts';
import { stateVariables } from '../../../src/inventory/statevariables.ts';
import {
  describeActivityHelp,
  describeOffHelp,
  EXIT_HELP_TAG,
  fourSlotActivityHelp,
  fourSlotOffHelp,
  HELP_PRESS_TAG,
  HELP_RELEASE_TAG,
  helpScreenLines,
  idleEntry,
  type ActivityHelpRead,
} from '../../../src/families/harmony-600-650-700/help.ts';
import { describeWiring } from '../../../src/families/harmony-600-650-700/wiring.ts';
import { takeApart } from '../../../src/assembly/frame.ts';
import '../../../src/support/resources.node.ts';

const ALL = ARCH14_22_FAMILY.full;
/** The ones walked: the family's pair on a step, all 22 in the slow tier. */
const WALKED = sampled(ARCH14_22_FAMILY);
/** Whether this run walks all 22, so a total of all 22 is asserted. */
const WHOLE = WALKED.length === ALL.length;

/** The one input whose No sends less than its entering does: its compile and the activity's key map. */
const STEPPED_MENU_INPUT = [
  'h700_config 5',
  'h700_config_2 5',
];

/**
 * The one compile whose Off's Help resends a device the description counts as toggling: a Barco projector in a Harmony
 * 700 setup, whose off has a long press version and which Logitech's help resends unasked and asks after last.
 */
const RESENT_LONG_PRESS = ['h700_power_hold_compile'];

const containerOf = (name: string): Container => parse(require_(name));

/** Each activity's help once, by its key map: two activity keys can share one. */
function helpsOf(c: Container): ActivityHelpRead[] {
  const seen = new Set<number>();
  return fourSlotActivityHelp(c).filter((help) => {
    if (seen.has(help.set)) return false;
    seen.add(help.set);
    return true;
  });
}

/** The infrared codes a list sends, following no call: every list a help names is one that sends. */
function codes(c: Container, lists: readonly number[]): string {
  const actions = c.actionLists() ?? [];
  return lists
    .map((list) => (actions[list] ?? []).filter((one) => one.opcode === 0x7d).map((one) => one.operand.toString(16)).join(' '))
    .join(';');
}

test('every activity\'s Help on a Harmony 600, 650 or 700 reads as the attempt and four screens a question, ending on the working screen',
  skipUnless(...WALKED), () => {

    let activities = 0;
    let attempts = 0;
    let questions = 0;
    let asksNothing = 0;
    for (const name of WALKED) {
      const c = containerOf(name);
      const bound = new Set(activityBindings(c).map((one) => one.set));
      const helps = helpsOf(c);
      assert.deepEqual(new Set(helps.map((one) => one.set)), bound, `${name}: every activity's Help reads`);

      for (const help of helps) {
        activities += 1;
        if (help.attempt !== undefined) {
          attempts += 1;
          assert.deepEqual(helpScreenLines(c, help.attempt.mode), ['Attempting to fix', 'the problem...'], `${name} ${help.set}`);
          // The screen the attempt defers to is the help's fifth kind of screen, counted by whoever counts its screens.
          assert.deepEqual(helpScreenLines(c, help.attempt.fixed), ['Did that fix the', 'problem?'], `${name} ${help.set}`);
        }
        for (const question of help.questions) {
          questions += 1;
          if (question.kind === 'ok') asksNothing += 1;
          else assert.equal(question.modes.length, 4, `${name} ${help.set}: ${question.text}`);
          const last = question.modes.at(-1)!;
          if (question.kind !== 'ok') {
            assert.deepEqual(helpScreenLines(c, last), ['Did that fix the', 'problem?'], `${name} ${help.set}`);
          }
        }
      }
    }

    if (WHOLE) {
      assert.deepEqual(
        {
          activities,
          attempts,
          questions,
          asksNothing,
        },
        {
          activities: 78,
          attempts: 70,
          questions: 342,
          asksNothing: 11,
        },
      );
    }

  });

test('an activity\'s help asks about what its start sets, toggling powers first, and sends what the start sends',
  skipUnless(...WALKED), () => {

    const differ: string[] = [];
    let compared = 0;
    for (const name of WALKED) {
      const c = containerOf(name);
      for (const help of helpsOf(c)) {
        compared += 1;
        const described = describeActivityHelp(c, help.set);
        const parts = [
          ...described.powers,
          ...Array.from({ length: described.unpowered }, () => undefined),
          ...described.inputs.flatMap((one) => one.parts),
        ];
        const expected = parts.map((part) => {
          if (part === undefined || part.sends.length === 0) {
            return {
              kind: 'ok',
              sends: '',
              entered: '',
            };
          }
          return {
            kind: 'yes or no',
            sends: codes(c, part.sends),
            entered: part.toggles ? '' : codes(c, part.sends),
          };
        });
        const read = help.questions.map((question) => ({
          kind: question.kind,
          sends: codes(c, question.sends),
          entered: codes(c, question.entered),
        }));
        const attempt = parts.filter((part) => part !== undefined && !part.toggles).flatMap((part) => part!.sends);
        const same = JSON.stringify(read) === JSON.stringify(expected)
          && codes(c, help.attempt?.sends ?? []) === codes(c, attempt);
        if (!same) differ.push(`${name} ${help.set}`);
      }
    }

    assert.ok(compared > 0);
    assert.deepEqual(differ, STEPPED_MENU_INPUT.filter((one) => WALKED.includes(one.split(' ')[0]!)));
    if (WHOLE) assert.equal(compared, 78);

  });

test('every help screen of Logitech\'s binds Exit Help and Help\'s press to the working screen, and asks in words of one form',
  skipUnless(...WALKED), () => {

    for (const name of WALKED) {
      const c = containerOf(name);
      const modes = modeRecords(c) ?? [];
      for (const help of helpsOf(c)) {
        for (const question of help.questions) {
          for (const mode of question.modes) {
            const own = modes[mode]?.entries ?? [];
            for (const tag of [EXIT_HELP_TAG, HELP_PRESS_TAG]) {
              const entry = own.find((one) => one.tag === tag);
              assert.deepEqual([entry?.opcode, entry?.operand], [0x7e, help.working], `${name} ${help.set} mode ${mode}`);
            }
          }
          const words = helpScreenLines(c, question.modes[0]!).join(' ');
          assert.match(words, question.kind === 'ok' ? /^Ensure the / : /^Is the /, `${name} ${help.set}`);
        }
      }
    }

  });

test('Help with no activity running, Off\'s Help, reads on every compile as the attempt and four screens a device, leaving through the location',
  skipUnless(...WALKED), () => {

    let read = 0;
    let questions = 0;
    let attempts = 0;
    for (const name of WALKED) {
      const c = containerOf(name);
      const help = fourSlotOffHelp(c);
      assert.ok(help !== undefined, `${name}: Off's Help reads`);
      read += 1;
      assert.equal(help.set, idleEntry(c), name);
      // Every way out maps the location through one record, which enters the activity menu.
      assert.equal(help.wayOut.opcode, 0x72, name);
      assert.equal(help.wayOut.operand & 0xff, describeWiring(takeApart(c)).variables['location'], name);
      if (help.attempt !== undefined) {
        attempts += 1;
        assert.deepEqual(helpScreenLines(c, help.attempt.mode).slice(0, 2), ['Attempting to fix', 'the problem...'], name);
      }
      const modes = modeRecords(c) ?? [];
      for (const question of help.questions) {
        questions += 1;
        assert.equal(question.kind, 'yes or no', `${name}: ${question.text}`);
        assert.match(question.text, /^Is the .+ off\?$/, name);
        assert.equal(question.modes.length, 4, `${name}: ${question.text}`);
        assert.deepEqual(helpScreenLines(c, question.modes.at(-1)!), ['Did that fix the', 'problem?'], name);
        for (const mode of question.modes) {
          for (const tag of [EXIT_HELP_TAG, HELP_PRESS_TAG]) {
            const entry = modes[mode]?.entries.find((one) => one.tag === tag);
            assert.deepEqual([entry?.opcode, entry?.operand], [help.wayOut.opcode, help.wayOut.operand], `${name} mode ${mode}`);
          }
        }
      }
    }

    if (WHOLE) {
      assert.deepEqual(
        {
          read,
          questions,
          attempts,
        },
        {
          read: 22,
          questions: 131,
          attempts: 22,
        },
      );
    }

  });

test('Off\'s Help asks after every device All Off switches off, toggling ones first, and sends what All Off sends',
  skipUnless(...WALKED), () => {

    const differ: string[] = [];
    for (const name of WALKED) {
      const c = containerOf(name);
      const help = fourSlotOffHelp(c)!;
      const parts = describeOffHelp(c);
      const expected = parts.map((part) => ({
        sends: codes(c, part.sends),
        entered: part.toggles ? '' : codes(c, part.sends),
      }));
      const read = help.questions.map((question) => ({
        sends: codes(c, question.sends),
        entered: codes(c, question.entered),
      }));
      const attempt = parts.filter((part) => !part.toggles).flatMap((part) => part.sends);
      const same = JSON.stringify(read) === JSON.stringify(expected)
        && codes(c, help.attempt?.sends ?? []) === codes(c, attempt);
      if (!same) differ.push(name);
    }

    assert.deepEqual(differ, RESENT_LONG_PRESS.filter((one) => WALKED.includes(one)));

  });

/** The Harmony 650's test setup, a reference document of five activities on seven devices. */
const H650_TEST = JSON.parse(readFileSync(fileURLToPath(new URL('../../references/h650-test.json', import.meta.url)), 'utf8')) as {
  activities: { name: string; devices: { device: string; input?: string }[] }[];
};

/** The document's builds, each made once: a build takes seconds. */
const BUILT = new Map<boolean, Container>();

/** The document built with no catalogue, every device being carried, at a moment of no meaning. */
function builtTestSetup(activityHelp: boolean): Container {

  const held = BUILT.get(activityHelp);
  if (held !== undefined) return held;
  // The delay fixing left out: its own test counts what it adds, `delayfixing.test.ts`.
  const built = buildFromRecipe(H650_TEST, {
    builtAt: '2026-11-01T12:00:00',
    activityHelp,
    delayFixing: false,
  });
  assert.equal(built.kind, 'configuration');
  const c = parse((built as { bytes: Uint8Array }).bytes);
  BUILT.set(activityHelp, c);

  return c;

}

test('a configuration of ours built from a document gives every activity Help, read back as Logitech\'s is read, in the document\'s words',
  slow(), () => {

    const c = builtTestSetup(true);
    const helps = helpsOf(c);
    const starts = arch14Starts(c);
    assert.equal(helps.length, H650_TEST.activities.length);

    // In the order the activity keys and the menu bind the activities, which is the reader's.
    const asked = helps.map((help) => help.questions.map((question) => question.text));
    assert.deepEqual(asked, [
      ['Is the Kodi on?', 'Is the Plasma on?', 'Is the Denon on?', 'Is the Plasma set to the HDMI 2 input?',
        'Is the Denon set to the Media Player input?'],
      ['Is the KPN on?', 'Is the LG TV on?', 'Is the Denon on?', 'Is the LG TV set to the HDMI 1 input?',
        'Is the Denon set to the CBL/SAT input?'],
      ['Is the Kodi on?', 'Is the LG TV on?', 'Is the Switch on?', 'Is the LG TV set to the HDMI 3 input?',
        'Is the Switch set to the Input 2 input?'],
      ['Is the Kodi on?', 'Is the Sony HT on?', 'Is the Sony HT set to the Audio 2 input?'],
      ['Is the KPN on?', 'Is the Plasma on?', 'Is the Plasma set to the HDMI 1 input?'],
    ]);

    for (const help of helps) {
      // Every way out goes to the activity's own working screen.
      const value = [...starts.sets].find(([, set]) => set === help.set)?.[0];
      assert.equal(help.working, starts.endsOn.get(value!), `set ${help.set}`);
      // The start predicts the help as it predicts Logitech's: one part per power, and an input's parts in one question.
      const described = describeActivityHelp(c, help.set);
      const inputs = described.inputs.filter((one) => one.parts.some((part) => part.sends.length > 0));
      assert.equal(help.questions.length, described.powers.length + inputs.length, `set ${help.set}`);
      const unasked = [
        ...described.powers.filter((one) => !one.toggles).flatMap((one) => one.sends),
        ...inputs.flatMap((one) => one.parts.filter((part) => !part.toggles).flatMap((part) => part.sends)),
      ];
      assert.deepEqual(help.attempt?.sends ?? [], unasked, `set ${help.set}`);
      if (help.attempt !== undefined) {
        // Broken greedily in our letters, as a start up title is, where Logitech's break after "fix".
        assert.deepEqual(helpScreenLines(c, help.attempt.mode), ['Attempting to fix the', 'problem...']);
        assert.deepEqual(helpScreenLines(c, help.attempt.fixed), ['Did that fix the', 'problem?']);
      }
    }

    // Muziek's every command would be undone by a resend, so Help's release enters its first question, as Logitech's
    // compile of the same setup does.
    const music = helps.find((help) => help.questions.length === 3 && help.questions[1]!.text === 'Is the Sony HT on?');
    assert.equal(music?.attempt, undefined);
    assert.equal(music?.first, music?.questions[0]?.modes[0]);

  });

test('a configuration of ours gives Off\'s Help, asking after every device All Off switches off, as Logitech\'s compile of the same setup asks',
  slow(), () => {

    const c = builtTestSetup(true);
    const help = fourSlotOffHelp(c);
    assert.ok(help !== undefined);
    // The order and the words of Logitech's compile of the same setup: the devices whose off and on are one command
    // first, each in the document's name.
    assert.deepEqual(help.questions.map((question) => question.text), [
      'Is the KPN off?',
      'Is the Kodi off?',
      'Is the Sony HT off?',
      'Is the LG TV off?',
      'Is the Plasma off?',
      'Is the Denon off?',
      'Is the Switch off?',
    ]);
    assert.deepEqual(helpScreenLines(c, help.questions[0]!.modes[1]!), ['Now is the KPN off?']);
    assert.deepEqual(helpScreenLines(c, help.attempt!.mode), ['Attempting to fix the', 'problem...']);

    // What each asks and sends is what All Off's lists predict, as on Logitech's.
    const parts = describeOffHelp(c);
    assert.deepEqual(
      help.questions.map((question) => [question.sends, question.entered]),
      parts.map((part) => [part.sends, part.toggles ? [] : part.sends]),
    );
    assert.deepEqual(help.attempt!.sends, parts.filter((part) => !part.toggles).flatMap((part) => part.sends));

    // Bound in the idle entry through the wiring, which names it, and leaving through the location as Logitech's does.
    const wiring = describeWiring(takeApart(c));
    assert.equal(wiring.settings.offHelp, true);
    assert.deepEqual(help.wayOut, {
      opcode: 0x72,
      operand: (wiring.maps['locationMap']! << 8) | wiring.variables['location']!,
    });

  });

/** The mode Off's Help's way out enters: the one case of the record it maps the location through. */
function wayOutEnters(c: Container, help: NonNullable<ReturnType<typeof fourSlotOffHelp>>): number | undefined {

  const record = (valueMaps(c) ?? [])[help.wayOut.operand >> 8];
  const only = record?.entries.length === 1 && record.ranges.length === 0 ? record.entries[0] : undefined;
  const queued = only === undefined ? undefined : caseQueued(c, only[1]);

  return queued?.opcode === 0x7e ? queued.operand : undefined;

}

test('Logitech\'s compile of two devices and no activity has Off\'s Help, asking after both as described and leaving into the activity menu',
  skipUnless('harvest_650_two_devices'), () => {

    const c = containerOf('harvest_650_two_devices');
    assert.deepEqual(activityBindings(c), []);
    const help = fourSlotOffHelp(c);
    assert.ok(help !== undefined);
    assert.equal(help.set, idleEntry(c));
    assert.equal(help.questions.length, 2);
    assert.ok(help.questions.every((question) => /^Is the .+ off\?$/.test(question.text)));
    const parts = describeOffHelp(c);
    assert.deepEqual(
      help.questions.map((question) => [codes(c, question.sends), codes(c, question.entered)]),
      parts.map((part) => [codes(c, part.sends), part.toggles ? '' : codes(c, part.sends)]),
    );
    assert.equal(wayOutEnters(c, help), screenRecordModes(c, takeApart(c))['activity menu']);

  });

test('a document of devices and no activity builds Off\'s Help, the seven questions the activities\' build asks, leaving into the activity menu',
  slow(), () => {

    const built = buildFromRecipe({ ...H650_TEST, activities: [] }, { builtAt: '2026-11-01T12:00:00' });
    assert.equal(built.kind, 'configuration');
    const c = parse((built as { bytes: Uint8Array }).bytes);
    assert.deepEqual(activityBindings(c), []);
    const help = fourSlotOffHelp(c);
    assert.ok(help !== undefined, 'Off\'s Help reads');
    assert.deepEqual(
      help.questions.map((question) => question.text),
      fourSlotOffHelp(builtTestSetup(true))!.questions.map((question) => question.text),
    );
    assert.deepEqual(helpScreenLines(c, help.attempt!.mode), ['Attempting to fix the', 'problem...']);
    const parts = describeOffHelp(c);
    assert.deepEqual(
      help.questions.map((question) => [question.sends, question.entered]),
      parts.map((part) => [part.sends, part.toggles ? [] : part.sends]),
    );
    assert.equal(describeWiring(takeApart(c)).settings.offHelp, true);
    assert.equal(wayOutEnters(c, help), screenRecordModes(c, takeApart(c))['activity menu']);

  });

test('the control: with the help left out no activity binds Help\'s release, and nothing runs while none does', slow(), () => {

  const c = builtTestSetup(false);
  assert.deepEqual(fourSlotActivityHelp(c), []);
  assert.equal(fourSlotOffHelp(c), undefined);
  assert.equal(describeWiring(takeApart(c)).settings.offHelp, undefined);
  for (const set of arch14Starts(c).sets.values()) {
    const entries = taggedList(c, handlerSets(c)!.addresses[set]!)!.entries;
    assert.equal(entries.some((one) => one.tag === HELP_RELEASE_TAG), false, `set ${set}`);
  }

});

test('what the help costs the Harmony 650\'s test setup: its screens and lists, no state variable, and a queue far from full',
  slow(), () => {

    const without = builtTestSetup(false);
    const c = builtTestSetup(true);
    const off = fourSlotOffHelp(c)!;
    const helps = [...helpsOf(c), off];
    const questions = helps.reduce((sum, help) => sum + help.questions.length, 0);
    const attempts = helps.filter((help) => help.attempt !== undefined).length;

    assert.deepEqual(
      {
        before: without.blob.length,
        grown: c.blob.length - without.blob.length,
        questions,
        attempts,
        screens: (modeRecords(c)?.length ?? 0) - (modeRecords(without)?.length ?? 0),
        lists: (c.actionLists()?.length ?? 0) - (without.actionLists()?.length ?? 0),
        variables: stateVariables(c).length - stateVariables(without).length,
      },
      {
        before: 852179,
        // An activity's help 24451 bytes, Off's Help 16253: its screens draw over the idle state's background, and the
        // font its words are smoothed into for that colour is its own.
        grown: 24451 + 16253,
        questions: 21 + 7,
        attempts: 4 + 1,
        screens: 4 * 28 + 2 * 5,
        lists: 4 * 28 + 2 * 5,
        variables: 0,
      },
    );
    // The attempt's list sends the most of any help list, and peaks far below the queue's forty.
    const peaks = helps.flatMap((help) => {
      const enter = help.attempt === undefined ? undefined : modeRecords(c)?.[help.attempt.mode]?.entries.find((one) => one.tag === 6);
      return enter === undefined ? [] : [queueRun(c, enter.operand)?.peak ?? Infinity];
    });
    assert.equal(Math.max(...peaks), 9);
    assert.deepEqual(overflowingLists(c), []);

  });
