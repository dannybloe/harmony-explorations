/**
 * Help pressed in three activities on the spare Harmony One, holding a build of its test setup with every activity's
 * help: what each press sent, and what the screen showed, each against what the build states. The Harmony 650's run of
 * the same help is `../harmony-600-650-700/activity-help-runs.test.ts`.
 *
 * **What was run.** The lab's `work/help-one/one-test-help.json`, the spare's test setup, built with `activityHelp`,
 * which the Harmony One's build made only when asked at the time and makes by default since, and synced through the
 * adoption record, its build kept beside it as
 * `.built.bin` and the sync's journals beside that. The bench test, `irtests/done/one-activity-help.json`, whose
 * description holds the predictions: Off; TV kijken, Help, No, No, Yes, No, Yes, Yes, Yes, Yes; Muziek, Help, Yes; Film
 * kijken, Help, No, Help; Off. The last Off was pressed after the run had ended, so the run holds nothing for it. At
 * every step the person typed what the screen showed as the step began, which the run keeps as the step's `problem`;
 * they also reported that every help screen was titled with the activity's name, in orange.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The run's codes are the build's, step by step**: every press a code the build stores; each start what the
 *    takeover walk of the build sends, `runs650.ts`, Muziek's excepted below; and each press of Help and its answers what the build's help
 *    sends, walked here off the file alone: Help enters the activity's attempt screen, `oneActivityHelpChains`; entering
 *    a screen runs its enter list, the record's entry of tag 6; a touch area of No or Yes runs its list, and Help on a
 *    question its record's binding; a list sends with `0x7D`, calls with `0x7F` and enters a screen with `0x7E`.
 *    TV kijken's attempt sent the LG TV's power on, the Denon's, the LG TV's HDMI 1 and the Denon's CBL/SAT; No on "Is
 *    the KPN on?" the KPN's power toggle; entering each later question its own code; Muziek's attempt nothing, every
 *    command of its start toggling; Film kijken's attempt the Plasma's power on, the Denon's, the Plasma's HDMI 2 and the
 *    Denon's Media Player.
 * 2. **What the screen showed is the screen the walk is on**, by the typed notes: each note names the screen the walk
 *    of the step before ends on, "Did that fix the problem?" where the walk is on the help's "If not" or "fixed"
 *    screen, a question naming the device and the input the build's description gives that screen, "Now is" on the
 *    question after a resend, and the activity's own screen where the walk has left the help. Fourteen notes, each of
 *    them so.
 * 3. **The help's title is the activity's name** on all three chains, read off the build, `describeOneActivityHelp`,
 *    as the person saw it.
 *
 * **What did not hold.** At Muziek's start the walk of the build, from the starting values the file states, sends the
 * Sony HT's Function three times to step it to its Audio 2 input, and the remote sent none of them: the rest of the start,
 * the Kodi's and the Sony HT's power toggles and the LG TV's and the Denon's power off, was as walked. The earlier run
 * of Muziek on this unit, `one-subscreens-icon-runs.test.ts`, sent the three. The firmware seeds every variable from
 * the file or none, by a check over data memory, `reference/config-format/state.md`, so a remote whose memory passed
 * the check after the write would still hold the input it was left on; this run is consistent with that and does not
 * show it, since nothing read the variable.
 *
 * **The controls.** The walk of the help with No and Yes swapped, which predicts other codes at eight of the fourteen
 * presses; and the notes of TV kijken's first questions held against the same places in Film kijken's chain, which
 * name other devices at four of five, the Denon's power being asked third in both.
 *
 * **What would have falsified it**: a press sending a code the build's help does not send there, or nothing where it
 * sends one; a typed screen another than the walk's; a title other than the activity's name.
 *
 * **What this does not show**: the colour of the title, which no reader here reads; the picture under each question;
 * the delay fixing, which the One does not build; what Help shows with nothing running. The notes are the person's
 * words, typed loosely ("is the lg set to hdmi1 input?"), so each is held to a device's name and input by its words and
 * not as the screen's text.
 *
 * **Sources checked first**: the 650's run of the same help;
 * `reference/architectures/harmony-one/compiler.md`, "An activity's help", for how Logitech's compiles link and send;
 * the codec's reader of the chains, `packages/config/src/families/harmony-one/helpscreens.ts`. Logitech's client was not consulted: the question is what a
 * configuration of ours does on a remote. **Which architectures**: the Harmony One on application 3.4, the spare, one
 * run. The Harmony 600, 665 and 700 build the 650's help and are not run here.
 *
 * The document carries the setup and no account; this file asserts equalities and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { activities, buildFromRecipe, parse, recipe, type Container } from '@freeharmony-sdk/config/node';
import {
  ONE_HELP_NO,
  ONE_HELP_TAG,
  ONE_HELP_YES,
  describeOneActivityHelp,
  oneActivityHelpChains,
  takeApart,
  type OneActivityHelpChain,
} from '@freeharmony-sdk/config/build';
import {
  ACTION_LIST_INDEX_OPCODE,
  ENTER_MODE,
  SEND_INFRARED,
  modeRecords,
  taggedList,
} from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';

import type { Step } from '../takeover/takeoverbench.ts';
import {
  PREAMBLE,
  asWalked,
  builtOf,
  documentOf,
  heardCodes,
  heardNames,
  runOf,
  stampOf,
  text,
  walkedCodes,
  withRecordOf,
} from '../harmony-600-650-700/runs650.ts';

const DOCUMENT = 'one_spare_help_document';
const RUN = 'one_spare_help_run';

/** A step of the run: its instruction, what the walk reads it as, and a help key pressed, if one was. */
interface HelpStep {
  readonly instruction: string;
  readonly step: Step;
  readonly help?: {
    readonly activity: string;
    readonly key: 'Help' | 'No' | 'Yes';
  };
}

const start = (name: string): HelpStep => ({
  instruction: `Activities, ${name}, wait until the remote is done`,
  step: { keys: ['Activities', name], presses: [{ start: name }] },
});

const help = (activity: string, key: 'Help' | 'No' | 'Yes'): HelpStep => ({
  instruction: key,
  step: { keys: [key], presses: [] },
  help: { activity, key },
});

/** The run's steps after the preamble. The last Off was pressed after the run ended, so the walk sends nothing there. */
const STEPS: readonly HelpStep[] = [
  { instruction: 'Off', step: { keys: ['Off'], presses: [{ allOff: true }] } },
  start('TV kijken'),
  help('TV kijken', 'Help'),
  help('TV kijken', 'No'),
  help('TV kijken', 'No'),
  help('TV kijken', 'Yes'),
  help('TV kijken', 'No'),
  help('TV kijken', 'Yes'),
  help('TV kijken', 'Yes'),
  help('TV kijken', 'Yes'),
  help('TV kijken', 'Yes'),
  start('Muziek'),
  help('Muziek', 'Help'),
  help('Muziek', 'Yes'),
  start('Film kijken'),
  help('Film kijken', 'Help'),
  help('Film kijken', 'No'),
  help('Film kijken', 'Help'),
  { instruction: 'Off', step: { keys: ['Off'], presses: [] } },
];

/** The place in `STEPS` of Muziek's start, and the Sony HT's Function, which steps it through its inputs. */
const MUZIEK = 11;
const SONY_FUNCTION = '6.24';

/** An activity's help chain, by the activity's name. */
function chainOf(c: Container, name: string): OneActivityHelpChain {

  const set = activities(c).find((one) => one.name === name)?.set;
  const chain = oneActivityHelpChains(c).find((one) => one.set === set);
  assert.ok(chain !== undefined, `${name} has a help`);

  return chain;

}

/**
 * The help as a walk over the file: the screen it is on, and what each press sends, as `group.code`, entering a screen
 * running its enter list, a list sending, calling and entering as its instructions say.
 */
class HelpWalk {

  mode: number | undefined;

  private readonly c: Container;
  private readonly records: NonNullable<ReturnType<typeof modeRecords>>;
  private readonly lists: NonNullable<ReturnType<Container['actionLists']>>;

  constructor(c: Container) {
    this.c = c;
    this.records = modeRecords(c)!;
    this.lists = c.actionLists()!;
  }

  /** Help on an activity's own screen: its attempt screen, the first of its chain. */
  help(chain: OneActivityHelpChain): string[] {

    const sent: string[] = [];
    this.enter(chain.modes[0]!, sent, 0);

    return sent;

  }

  /** A key on a help screen: No or Yes by its touch area, Help by the record's binding. */
  press(key: 'Help' | 'No' | 'Yes'): string[] {

    const record = this.records[this.mode!]!;
    const sent: string[] = [];
    const binding = key === 'Help'
      ? record.entries.find((one) => one.tag === ONE_HELP_TAG)
      : taggedList(this.c, record.pages[0]!.list)?.entries.find((one) => one.tag === (key === 'No' ? ONE_HELP_NO : ONE_HELP_YES));

    assert.ok(binding !== undefined, `${key} is bound on screen ${this.mode}`);
    this.run(binding, sent, 0);

    return sent;

  }

  private enter(mode: number, sent: string[], depth: number): void {

    this.mode = mode;

    const entry = this.records[mode]!.entries.find((one) => one.tag === 6);
    if (entry !== undefined) this.run(entry, sent, depth + 1);

  }

  private run(one: { opcode: number; operand: number }, sent: string[], depth: number): void {

    assert.ok(depth < 16, 'the help\'s lists call one another in a loop');

    if (one.opcode === SEND_INFRARED) sent.push(`${one.operand >> 8}.${one.operand & 0xff}`);
    else if (one.opcode === ENTER_MODE) this.enter(one.operand, sent, depth);
    else if (one.opcode === ACTION_LIST_INDEX_OPCODE) {
      for (const action of this.lists[one.operand] ?? []) this.run(action, sent, depth + 1);
    }

  }

}

/** Each help step walked: what it sends and the screen it ends on, the starts leaving the help. */
function walkHelp(c: Container, swap = false): { sent: string[]; mode: number | undefined }[] {

  const walk = new HelpWalk(c);

  return STEPS.map((one) => {

    if (one.help === undefined) {
      walk.mode = undefined;
      return { sent: [], mode: undefined };
    }

    // Help on the activity's own screen enters its help; on a help screen it is that screen's binding.
    const chain = chainOf(c, one.help.activity);
    const key = !swap || one.help.key === 'Help' ? one.help.key : one.help.key === 'No' ? 'Yes' : 'No';
    const own = walk.mode === undefined || walk.mode === chain.working;
    const sent = key === 'Help' && own ? walk.help(chain) : walk.press(key);

    return { sent, mode: walk.mode };

  });

}

/** A screen as a note names it: its kind, and the device and input a question asks about, or the activity's name. */
interface Screen {
  readonly kind: string;
  readonly device?: string;
  readonly input?: string;
}

/**
 * What a typed note should name for the screen at `mode`: the activity's own screen, or a help screen by its place in
 * the chain, the attempt, "If not", and four per question, the first, "Now is", the first again and "fixed".
 */
function screenOf(c: Container, mode: number): Screen {

  for (const name of activities(c).flatMap((one) => (one.name === undefined ? [] : [one.name]))) {

    const chain = chainOf(c, name);
    if (mode === chain.working) return { kind: 'activity', device: name };

    const at = chain.modes.indexOf(mode);
    if (at < 0) continue;
    if (at === 0) return { kind: 'attempt' };
    if (at === 1) return { kind: 'fix' };

    const device = describeOneActivityHelp(c, takeApart(c), chain).spec.devices[Math.floor((at - 2) / 4)]!;
    const kind = ['first', 'now', 'first', 'fix'][(at - 2) % 4]!;

    return device.input === undefined ? { kind, device: device.name } : { kind, device: device.name, input: device.input };

  }

  throw new Error(`screen ${mode} is no activity's and no help's`);

}

/** Whether a typed note names the screen: by its words, loosely, as typed. */
function notes(note: string, screen: Screen): boolean {

  const said = note.toLowerCase().replaceAll(' ', '');
  const has = (words: string): boolean => said.includes(words.toLowerCase().replaceAll(' ', ''));
  const first = (name: string): string => name.split(' ')[0]!;

  if (screen.kind === 'activity') return has('activity screen') && has(screen.device!);
  if (screen.kind === 'fix') return has('did that fix the problem');
  if (screen.input !== undefined) return has(`is the ${first(screen.device!)}`) && has(screen.input) && !has('now is');
  if (screen.kind === 'now') return has(`now is the ${first(screen.device!)}`);

  return has(`is the ${first(screen.device!)}`) && !has('now is');

}

test('Harmony One: the document built again with every activity\'s help is the file the spare was given, byte for byte',
  lab.needing(lab.skipUnless(DOCUMENT), lab.slow()), () => {

    // Opened as the write opened it, which gives every device and activity the id our record states.
    const built = buildFromRecipe(recipe.open(JSON.parse(text(DOCUMENT))), {
      builtAt: stampOf(DOCUMENT),
      activityHelp: true,
    });
    assert.equal(built.kind, 'configuration');

    const bytes = (built as { bytes: Uint8Array }).bytes;

    assert.equal(stampOf(DOCUMENT), '2026-12-05T15:47:38');
    assert.equal(Buffer.from(withRecordOf(bytes, builtOf(DOCUMENT))).equals(Buffer.from(builtOf(DOCUMENT))), true);

  });

test('Harmony One: every press is a code the build stores, each start as the walk of the build, each press of Help and its answers as the build\'s help sends',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const built = builtOf(DOCUMENT);
    const c = parse(built);
    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [PREAMBLE, ...STEPS.map((one) => one.instruction)]);
    assert.ok(run.steps.every((step) => step.reached), 'every step reached');

    const heard = heardCodes(built, run);
    const walked = walkedCodes(c, STEPS.map((one) => one.step));
    const helped = walkHelp(c);

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.deepEqual(heard.map((step) => step.length), [0, 5, 4, 0, 1, 0, 1, 1, 1, 1, 0, 4, 0, 0, 5, 4, 0, 0, 0]);

    for (const [at, one] of STEPS.entries()) {

      // Muziek's start: the walk's codes but the Sony HT's three steps to its input, which the remote did not send.
      if (at === MUZIEK) {
        const without = { sent: walked[at]!.sent.filter((code) => code !== SONY_FUNCTION), heard: [] };
        assert.equal(walked[at]!.sent.filter((code) => code === SONY_FUNCTION).length, 3);
        assert.ok(asWalked(heard[at]!, without), `${at}: ${one.instruction}`);
        assert.equal(heard[at]!.flat().includes(SONY_FUNCTION), false);
        continue;
      }

      if (one.help === undefined) {
        assert.ok(asWalked(heard[at]!, walked[at]!), `${at}: ${one.instruction}`);
        continue;
      }

      // A help press: the codes the walk of the help sends, one for one and in order.
      const sent = helped[at]!.sent;
      assert.ok(heard[at]!.length === sent.length && sent.every((code, k) => heard[at]![k]!.includes(code)), `${at}: ${one.instruction}`);

    }

    // By the document's own names, the help presses alone.
    const names = heardNames(documentOf(DOCUMENT), run);

    assert.deepEqual(STEPS.flatMap((one, at) => (one.help === undefined ? [] : [names[at]])), [
      ['LG TV PowerOn', 'Denon PowerOn or Denon PowerOn-MainZone', 'LG TV InputHdmi1', 'Denon InputCbl/Sat'],
      [],
      ['KPN PowerToggle'],
      [],
      ['LG TV PowerOn'],
      ['Denon PowerOn or Denon PowerOn-MainZone'],
      ['LG TV InputHdmi1'],
      ['Denon InputCbl/Sat'],
      [],
      [],
      [],
      ['Plasma PowerOn', 'Denon PowerOn or Denon PowerOn-MainZone', 'Plasma InputHdmi2', 'Denon InputMediaPlayer'],
      [],
      [],
    ]);

    // The control: No and Yes swapped predicts other codes at eight presses, seven of TV kijken's and Film kijken's
    // second, where the run heard the build's own walk at every one.
    const swapped = walkHelp(c, true);
    const differing = STEPS.flatMap((one, at) => (one.help !== undefined && swapped[at]!.sent.join() !== helped[at]!.sent.join() ? [at] : []));

    assert.deepEqual(differing, [4, 5, 6, 7, 8, 9, 10, 17]);

  });

test('Harmony One: every screen the person typed is the screen the walk of the build\'s help is on, and every help is titled with its activity\'s name',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const c = parse(builtOf(DOCUMENT));
    const run = runOf(RUN);
    const helped = walkHelp(c);

    // A step's note is the screen as it began, so the screen the walk of the step before ended on.
    const typed = run.steps.slice(1).flatMap((step, at) => {
      const note = (step as { problem?: string }).problem;
      return note === undefined ? [] : [{ at, note }];
    });

    assert.deepEqual(typed.map((one) => one.note), [
      'did that fix the problem? If not....',
      'is the kpn on?',
      'now is the kpn on?',
      'did that fix the problem?',
      'Is the lg tv on?',
      'is the denon on?',
      'is the lg set to hdmi1 input?',
      'is the denon set to cbl/sat input?',
      'Activity screen: tv kijken',
      'did that fix the problem? if not ....',
      'Activity screen: Muziek',
      'Did that fix the problem? ...',
      'Is the kodi on?',
      'Activity screen: film kijken',
    ]);

    // The screen before each note: the walk's, where the step before was a help press, or the activity's own after a start.
    const before = (at: number): number => {
      const previous = helped[at - 1]!.mode;
      return previous ?? chainOf(c, STEPS[at - 1]!.instruction.split(', ')[1]!).working;
    };
    const screens = typed.map((one) => screenOf(c, before(one.at)));

    assert.deepEqual(typed.map((one, k) => notes(one.note, screens[k]!)), typed.map(() => true));
    assert.deepEqual(screens.map((one) => one.kind), [
      'fix', 'first', 'now', 'fix', 'first', 'first', 'first', 'first', 'activity', 'fix', 'activity', 'fix', 'first', 'activity',
    ]);

    // The control: each question's note held against the same place in Film kijken's chain names another device.
    const film = chainOf(c, 'Film kijken');
    const tv = chainOf(c, 'TV kijken');
    const elsewhere = typed
      .filter((_, k) => screens[k]!.kind === 'first' && tv.modes.includes(before(typed[k]!.at)))
      .map((one) => notes(one.note, screenOf(c, film.modes[tv.modes.indexOf(before(one.at))]!)));

    // The Denon's power is asked third in both chains, so its note names the same device there.
    assert.deepEqual(elsewhere, [false, false, true, false, false]);

    // The titles, read off the build: each activity's name, on all three chains the run entered.
    const titles = ['TV kijken', 'Muziek', 'Film kijken']
      .map((name) => describeOneActivityHelp(c, takeApart(c), chainOf(c, name)).spec.kind?.title);

    assert.deepEqual(titles, ['TV kijken', 'Muziek', 'Film kijken']);

  });
