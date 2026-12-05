/**
 * Subscreens and an activity's own icon, built from a document, as they ran on a Harmony One: the test setup with
 * subscreens on the Denon's own screen and on TV kijken's, and Muziek given an icon of its own, synced to the spare
 * Harmony One through its adoption record and run on the infrared monitor.
 *
 * **What was run.** The lab's `work/subscreens-one-spare/one-subscreens-icon.json`, the One's test setup with the
 * Denon's screen stated as Mute and two entries opening subscreens, Inputs and Sound; Inputs holding six inputs and an
 * entry opening Tuner, a subscreen inside it holding the tuner input; Sound holding three sound modes; TV kijken's
 * screen given an entry opening Extra, which holds the Denon's movie mode; and Muziek, of the type ListenToMusic, given
 * the icon `gamepad-variant`. The build the sync wrote is kept beside the document and read here; it is never rebuilt,
 * so this file holds the build as the remote received it, whatever the build does since. The bench test
 * `irtests/done/one-subscreens-icon.json`: Off; the Denon from Devices; Inputs and an input; the page keys to Tuner
 * and the tuner input; the left key below the screen twice; Sound and the stereo mode; the left key; Muziek and Off;
 * TV kijken, Extra and the movie mode; the left key; Off.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **Every press is a code the build stores**, matched from its pulses against the build alone, `runs650.ts`, whose
 *    matching knows no model; Off, the start of Muziek and the start of TV kijken are what the takeover walk of the
 *    build sends.
 * 2. **A command inside a subscreen sends its code once**, each named by the document's own definitions and held to the
 *    command the document's subscreen states at that place: the Denon's CBL/SAT on Inputs, the tuner input on Tuner, a
 *    subscreen inside a subscreen, the stereo mode on Sound, and the movie mode on TV kijken's Extra.
 * 3. **Opening a subscreen, paging through it and the left key below the screen send nothing**: every such step is
 *    silent.
 * 4. **The instructions name what the build draws.** The word each instruction gives the left key below the screen, in
 *    brackets, is the word the build draws on that key of the subscreen it was pressed on, every page of it, read back by
 *    `oneWaysBack`: "Inputs" on Tuner, "Denon" on Inputs and Sound, "TV kijken" on Extra; and that key on each enters
 *    the screen above. Each subscreen is titled with its own name, `onePageTitles`.
 * 5. **Muziek's icon is the gamepad's**: the pictures the build holds are those of the same document built with
 *    Muziek of the type PlayGame, whose icon `gamepad-variant` is, and Muziek's start up screen draws as its icon the
 *    picture that build draws there. The person at the bench saw the game controller on Muziek's row of the activity
 *    menu and on its start up screen, and the subscreens, their titles and the left key's words, test notes.
 *
 * **The control**: the commands the document states on the other subscreens, held to the same presses, fail at every
 * step a subscreen's command was pressed; and the same document with Muziek's icon left out builds pictures the remote
 * was not given.
 *
 * **What would have falsified it**: a code on opening, paging or leaving a subscreen; a command inside one sending
 * another code, or none; a word in the instructions the build does not draw on that key, or a way back entering another
 * screen than the one above; the build holding Muziek's type's icon.
 *
 * **What this does not show**: how a subscreen looks beyond what the person reported; Exit or any hard key on a
 * subscreen; any build of the left key's word since this one.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-one.md`; the codec's tests of the build,
 * `packages/config/test/families/harmony-one/onesubscreens.test.ts` and `oneactivityicon.test.ts`; the 650's runs test
 * of the same setup, `../harmony-600-650-700/subscreens-runs.test.ts`, whose shape this follows;
 * `reference/architectures/harmony-one/compiler.md`, "A touch button that opens another screen". Logitech's client was
 * not consulted: the question is what a configuration of ours does on a remote. **Which architectures**: the Harmony
 * One on firmware 3.4, one unit, one run.
 *
 * The document carries the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  activities,
  buildFromRecipe,
  devices,
  parse,
  type Container,
} from '@freeharmony-sdk/config/node';
import {
  oneOpenedScreens,
  onePageTitles,
  oneWaysBack,
  picturesByContent,
} from '@freeharmony-sdk/config/build';
import {
  bitmapReference,
  modeRecords,
  screenProgram,
  SCREEN_CALL,
  SCREEN_DRAW_IMAGE,
  type ScreenInstruction,
} from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

import { groupOf, walk, type Step } from '../takeover/takeoverbench.ts';
import {
  PREAMBLE,
  asWalked,
  builtOf,
  documentOf,
  heardCodes,
  heardNames,
  runOf,
  type WalkedCodes,
} from '../harmony-600-650-700/runs650.ts';

const DOCUMENT = 'one_subscreens_icon_document';
const RUN = 'one_subscreens_icon_run';
/** The moment the committed sync stamped its build with, its journal's; the pictures do not depend on it. */
const BUILT_AT = '2026-11-28T18:57:56';

/** The steps after the preamble, as the walk reads them; an entry of a screen is not a key and is held below. */
const STEPS: readonly Step[] = [
  { keys: ['Off'], presses: [{ allOff: true }] },
  { keys: ['Devices', 'Denon'], presses: [] },
  { keys: ['Inputs'], presses: [] },
  { keys: ['InputCbl/Sat'], presses: [] },
  { keys: ['Page right', 'Tuner'], presses: [] },
  { keys: ['InputTuner'], presses: [] },
  { keys: ['Left key below the screen', 'Left key below the screen'], presses: [] },
  { keys: ['Sound', 'ModeStereo'], presses: [] },
  { keys: ['Left key below the screen'], presses: [] },
  { keys: ['Activities', 'Muziek'], presses: [{ start: 'Muziek' }] },
  { keys: ['Off'], presses: [{ allOff: true }] },
  { keys: ['Activities', 'TV kijken'], presses: [{ start: 'TV kijken' }] },
  { keys: ['Extra', 'ModeMovie'], presses: [] },
  { keys: ['Left key below the screen'], presses: [] },
  { keys: ['Off'], presses: [{ allOff: true }] },
];

/** The steps the walk holds. */
const WALKED = [0, 9, 10, 11, 14];

/** A command on a subscreen: its owner, the subscreen and the entry's place on it. */
interface Entry {
  readonly owner: { readonly device: string } | { readonly activity: string };
  readonly subscreen: string;
  readonly item: number;
}

/** The steps that press a subscreen's command, by their place in `STEPS`, with the entry each presses. */
const ENTRIES: ReadonlyMap<number, Entry> = new Map([
  [3, { owner: { device: 'Denon' }, subscreen: 'Inputs', item: 0 }],
  [5, { owner: { device: 'Denon' }, subscreen: 'Tuner', item: 0 }],
  [7, { owner: { device: 'Denon' }, subscreen: 'Sound', item: 2 }],
  [12, { owner: { activity: 'TV kijken' }, subscreen: 'Extra', item: 0 }],
]);

/** The steps that open, page or leave a subscreen. */
const SILENT = [1, 2, 4, 6, 8, 13];

/** The part of the document this reads: each owner's subscreens and their entries. */
interface Subscreened {
  readonly name: string;
  readonly subscreens?: readonly {
    readonly name: string;
    readonly screen: readonly ({ readonly device: string; readonly command: string } | { readonly subscreen: string })[];
  }[];
}

/** The document's name for the command an entry states, `device command`. */
function stated(entry: Entry): string {

  const document = documentOf(DOCUMENT) as unknown as {
    devices: Subscreened[];
    activities: Subscreened[];
  };
  const owner = 'device' in entry.owner
    ? document.devices.find((one) => one.name === (entry.owner as { device: string }).device)
    : document.activities.find((one) => one.name === (entry.owner as { activity: string }).activity);
  const item = owner?.subscreens
    ?.find((one) => one.name === entry.subscreen)
    ?.screen[entry.item];
  assert.ok(item !== undefined && 'command' in item, `${entry.subscreen} ${entry.item} states a command`);

  return `${item.device} ${item.command}`;

}

/** What the walk of a build says each step sends, as `group.code`; the One's start waits no delay between devices. */
function walkedCodes(c: Container): WalkedCodes[] {

  const walked = walk(c, STEPS);
  const code = (one: Parameters<typeof groupOf>[2]): string => `${groupOf(c, walked.remote, one)}.${one.code}`;

  return walked.steps.map((step) => ({
    sent: step.sent.map(code),
    heard: step.heard.map(code),
  }));

}

/** The mode a screen of `c` opens under `label` from `mode`, found once. */
function opened(c: Container, mode: number, label: string): number {

  const found = oneOpenedScreens(c, mode).filter((one) => one.label === label);
  assert.equal(found.length, 1, `mode ${mode} opens ${label} once`);

  return found[0]!.mode;

}

/** The Denon's own screen, its three subscreens, TV kijken's working screen and its Extra, read off the build. */
function modesOf(c: Container): { denon: number; inputs: number; tuner: number; sound: number; working: number; extra: number } {

  const denon = devices(c).find((one) => one.name === 'Denon')?.mode;
  assert.ok(denon !== undefined, 'the Denon\'s device mode');

  const inputs = opened(c, denon, 'Inputs');
  const working = (modeRecords(c) ?? []).flatMap((_, mode) => (oneOpenedScreens(c, mode).some((one) => one.label === 'Extra') ? [mode] : []));
  assert.equal(working.length, 1, 'one screen opens Extra');

  return {
    denon,
    inputs,
    tuner: opened(c, inputs, 'Tuner'),
    sound: opened(c, denon, 'Sound'),
    working: working[0]!,
    extra: opened(c, working[0]!, 'Extra'),
  };

}

/** Every picture a screen program draws, following its calls, by address in the order drawn. */
function drawnBy(c: Container, address: number | undefined): number[] {

  const images: number[] = [];
  const walkProgram = (at: number | undefined, depth: number): void => {
    for (const one of (at === undefined ? [] : screenProgram(c, at) ?? []) as ScreenInstruction[]) {
      if (one.opcode === SCREEN_CALL && depth < 4) walkProgram(one.targets[0], depth + 1);
      else if (one.opcode === SCREEN_DRAW_IMAGE) images.push(bitmapReference(one) as number);
    }
  };
  walkProgram(address, 0);

  return images;

}

/** The picture an activity's start up screen draws last, its icon, by its content. */
function startupIcon(c: Container, name: string): string | undefined {

  const keyAt = new Map<number, string>();
  for (const [key, addresses] of picturesByContent(c)) for (const address of addresses) keyAt.set(address, key);
  const activity = activities(c).find((one) => one.name === name);
  assert.ok(activity !== undefined, name);

  return keyAt.get(drawnBy(c, (modeRecords(c) ?? [])[activity.modes[0] as number]?.pages[0]?.program).at(-1) as number);

}

/** The lab's document built through the one build an application calls, our record left out, with Muziek changed. */
function builtWithMuziek(change: (activity: Record<string, unknown>) => void): Container {

  const document = structuredClone(documentOf(DOCUMENT)) as unknown as { activities: Record<string, unknown>[] };
  change(document.activities.find((one) => one['name'] === 'Muziek')!);

  // Every activity's own help left out, as in the file the spare was given, which was built before the Harmony One's
  // build made it by default.
  const built = buildFromRecipe(document, {
    builtAt: BUILT_AT,
    record: false,
    activityHelp: false,
  });
  assert.equal(built.kind, 'configuration');

  return parse((built as { bytes: Uint8Array }).bytes);

}

test('the run is the bench test\'s steps, and every press is a code the build stores, Off and the two starts as the walk predicts',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const built = builtOf(DOCUMENT);
    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'Off',
      'Devices → Denon',
      'Inputs',
      'InputCbl/Sat',
      'Page right → Tuner',
      'InputTuner',
      'Left key below the screen (Inputs) → Left key below the screen (Denon)',
      'Sound → ModeStereo',
      'Left key below the screen (Denon)',
      'Activities → Muziek, wait until the remote is done',
      'Off',
      'Activities → TV kijken, wait until the remote is done',
      'Extra → ModeMovie',
      'Left key below the screen (TV kijken)',
      'Off',
    ]);
    assert.deepEqual(run.steps[0]!.presses, []);
    assert.ok(run.steps.every((step) => step.reached), 'every step reached');

    const heard = heardCodes(built, run);
    const walked = walkedCodes(parse(built));

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    // The first Off sent nothing, the remote having nothing on after its restart, as the walk predicts.
    assert.deepEqual(heard.map((step) => step.length), [0, 0, 0, 1, 0, 1, 0, 1, 0, 5, 2, 5, 1, 0, 3]);

    for (const at of WALKED) {
      assert.ok(asWalked(heard[at]!, walked[at]!), `${STEPS[at]!.keys.join(', ')}`);
    }

  });

test('a command inside a subscreen sends the code the document states there, once, and opening, paging and leaving send nothing',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const names = heardNames(documentOf(DOCUMENT), runOf(RUN));

    for (const [at, entry] of ENTRIES) {
      assert.deepEqual(names[at], [stated(entry)], `${STEPS[at]!.keys.join(', ')}`);
    }

    assert.deepEqual([...ENTRIES.keys()].map((at) => names[at]![0]), [
      'Denon InputCbl/Sat',
      'Denon InputTuner',
      'Denon ModeStereo',
      'Denon ModeMovie',
    ]);
    assert.deepEqual(SILENT.map((at) => names[at]), SILENT.map(() => []));

  });

test('the left key below each subscreen draws the word the run pressed, on every page, and enters the screen above, and each subscreen is titled with its own name',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const c = parse(builtOf(DOCUMENT));
    const modes = modesOf(c);
    const pages = (mode: number): number => modeRecords(c)?.[mode]?.pages.length ?? 0;
    const back = (label: string, mode: number, of: number): { label: string; mode: number }[] => Array(pages(of)).fill({ label, mode });

    assert.deepEqual([modes.inputs, modes.tuner, modes.sound, modes.extra].map((mode) => oneWaysBack(c, mode)), [
      back('Denon', modes.denon, modes.inputs),
      back('Inputs', modes.inputs, modes.tuner),
      back('Denon', modes.denon, modes.sound),
      back('TV kijken', modes.working, modes.extra),
    ]);
    // Inputs has the two pages the run paged through to reach Tuner.
    assert.equal(pages(modes.inputs), 2);
    assert.deepEqual([modes.inputs, modes.tuner, modes.sound, modes.extra].map((mode) => onePageTitles(c, mode)), [
      ['Inputs', 'Inputs'],
      ['Tuner'],
      ['Sound'],
      ['Extra'],
    ]);

    // Each word the run's instructions give the left key below the screen, in brackets, in the order pressed: from
    // Tuner, Inputs, Sound and Extra.
    const pressed = runOf(RUN).steps
      .flatMap((step) => step.instruction.split(' → '))
      .flatMap((key) => /^Left key below the screen \((.+)\)$/.exec(key)?.slice(1) ?? []);

    assert.deepEqual(pressed, [
      oneWaysBack(c, modes.tuner)[0]!.label,
      oneWaysBack(c, modes.inputs)[0]!.label,
      oneWaysBack(c, modes.sound)[0]!.label,
      oneWaysBack(c, modes.extra)[0]!.label,
    ]);

    proves(36, ['harmony-one'], ['docs/test-notes/harmony-one.md#subscreens-and-an-activitys-own-icon-28-november-2026']);

  });

test('the control: the commands stated on the other subscreens disagree with every press of a subscreen\'s command',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const names = heardNames(documentOf(DOCUMENT), runOf(RUN));
    const entries = [...ENTRIES.entries()];

    // Each press held to the entry of the next step in the list, the last to the first's.
    const shifted = entries.map(([at], k) => names[at]![0] === stated(entries[(k + 1) % entries.length]![1]));

    assert.deepEqual(shifted, entries.map(() => false));

  });

test('Muziek\'s own icon is the gamepad\'s: the build holds the pictures of Muziek built as a game, its start up screen drawing that icon, and not those of its own type',
  lab.skipUnless(DOCUMENT), () => {

    const document = documentOf(DOCUMENT) as unknown as { activities: { name: string; type: string; icon?: string }[] };

    // One activity of five states an icon of its own, Muziek, whose type draws another.
    assert.deepEqual(document.activities.filter((one) => one.icon !== undefined).map((one) => [one.name, one.type, one.icon]), [
      ['Muziek', 'ListenToMusic', 'gamepad-variant'],
    ]);

    const remote = parse(builtOf(DOCUMENT));
    const game = builtWithMuziek((activity) => {
      delete activity['icon'];
      activity['type'] = 'PlayGame';
    });
    const plain = builtWithMuziek((activity) => {
      delete activity['icon'];
    });
    const keys = (c: Container): string[] => [...picturesByContent(c).keys()].sort();

    assert.deepEqual(keys(remote), keys(game));
    assert.equal(startupIcon(remote, 'Muziek'), startupIcon(game, 'Muziek'));

    // The control: Muziek drawn by its own type holds pictures the remote was not given, its start up icon among them.
    assert.notDeepEqual(keys(remote), keys(plain));
    assert.ok(!keys(remote).includes(startupIcon(plain, 'Muziek')!), 'the type\'s start up icon is not on the remote');

    proves(27, ['harmony-one'], ['docs/test-notes/harmony-one.md#subscreens-and-an-activitys-own-icon-28-november-2026']);

  });
