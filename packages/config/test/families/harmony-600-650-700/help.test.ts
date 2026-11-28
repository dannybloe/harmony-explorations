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
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { ARCH14_22_FAMILY, require_, sampled, skipUnless } from '@freeharmony-sdk/lab';
import { type Container, parse } from '../../../src/index.ts';
import { activityBindings } from '../../../src/inventory/activities.ts';
import { modeRecords } from '../../../src/container/sections.ts';
import {
  describeActivityHelp,
  EXIT_HELP_TAG,
  fourSlotActivityHelp,
  HELP_PRESS_TAG,
  helpScreenLines,
  type ActivityHelpRead,
} from '../../../src/families/harmony-600-650-700/help.ts';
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
