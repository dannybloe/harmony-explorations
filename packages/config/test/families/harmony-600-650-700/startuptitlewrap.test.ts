/**
 * **An activity's start up title that wraps onto the letters of an activity menu row builds**, on the Harmony 600, 650
 * and 700.
 *
 * The start up screen draws "Starting" and the activity's name, broken at 126 pixels onto two lines. A name too wide to
 * follow "Starting" drops alone to the second line, `Muziekzender`, which is then the same letters as the activity's
 * own row on the activity menu; and a name whose last word drops, `Klassiek Muziek`, draws there the whole name of
 * another activity, `Muziek`. A configuration draws every text inline once, at its lowest copy, and points at that
 * copy from everywhere else, and the start up screens are held to that each time an activity is composed,
 * `checkActivityScreens`. The start up screen is composed before its row and sits above the menu's pages, so a row
 * drawn inline there would be the lower copy and the start up screen's would be found away from it. A row of the
 * activity menu whose letters already have an inline copy above it points at that copy, `labelHomeAbove`, so the start
 * up screen's stays the one; a device list's labels stay inline.
 *
 * **Two forms, one between the composers and one written.** Between the composers the row is a text by reference
 * pointing at a higher address, which Logitech's compiles never hold: every one of the 37005 references on their 21
 * compiles of these models points down, and none of them holds a start up title line that is also a menu row, which
 * the census test below counts. A build from a document lays every text out again, the lowest copy inline and every
 * other pointing down at it, so the configuration it writes holds the row inline and the start up screen's line by
 * reference, Logitech's form, and no reference pointing up. Both are held here: the composers' form on Logitech's own
 * compiles of the three models, where the check the next activity runs passes it, and the written form of a build
 * from each model's reference document, with the container's own checks, both checksums, every byte claimed once and
 * the emitter's round trip, `checkComposed`.
 *
 * **Removing the activity that holds the copy.** On these models an activity is removed by changing the document and
 * building it again, which lays the texts out anew: the document without Klassiek Muziek builds, Muziek's row then the
 * one inline copy. Nothing removes an activity from such a configuration in place; the one generic remover of modes,
 * `dropModes`, refuses the start up screen while the activity's start still enters it.
 *
 * The controls put a second inline copy where the check forbids one: the row drawn inline below the start up screen's
 * copy between the composers, and in the written file the start up screen's line drawn inline above the row's. The
 * start up screens' check refuses both.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ARCH14_FAMILY, LATER_650_FAMILY, require_, skipUnless, slow } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import { activities, buildFromRecipe, type Container, deviceListRows, parse, recipe, type Recipe } from '../../../src/node.ts';
import {
  characterMap,
  deviceVariables,
  modeRecords,
  reachablePrograms,
  referencedStringAddress,
  relocate,
  SCREEN_TEXT_AT,
  SCREEN_TEXT_INLINE,
  type ScreenInstruction,
  screenProgram,
  screenStrings,
  taggedList,
} from '../../../src/internal.ts';
import { composeActivity, composeActivityMenuRow, composeActivityScreen, nextActivityValue } from '../../../src/build.ts';
import { textGlyphs } from '../../../src/shared/spelling.ts';
import { checkComposed } from '../../../src/shared/setup.ts';
import { ComposeError } from '../../../src/shared/core.ts';
import { activityScreenChrome, checkActivityScreens } from '../../../src/families/harmony-600-650-700/activityscreen.ts';
import { arch14Starts } from '../../../src/families/harmony-600-650-700/start.ts';
import { inlineHomes } from '../../../src/families/harmony-600-650-700/chrome.ts';
import { assertTextsAtHome, fourSlotMenus } from '../../../src/families/harmony-600-650-700/menus.ts';
import { dropModes } from '../../../src/shared/dropmodes.ts';
import { referenceBuilt, sharedBuilt, type SharedRemote } from '../../references/shared.ts';

const FOLDER = fileURLToPath(new URL('../../references/', import.meta.url));
const BUILT_AT = '2026-11-18T09:00:00';

/** What the start up screens' check says of a text drawn inline where a lower inline copy of it is the one. */
const AWAY = /start up screen \d+ draws '[\d,]+' inline away from the copy/;

/** A reference recipe with the activities at the given places renamed. */
function renamed(reference: string, names: Readonly<Record<number, string>>): Recipe {
  const json = JSON.parse(readFileSync(join(FOLDER, `${reference}.json`), 'utf8')) as Recipe;

  return {
    ...json,
    activities: json.activities.map((one, k) => (names[k] === undefined ? one : { ...one, name: names[k] })),
  };

}

/** The document built, and parsed. */
function built(document: Recipe): Container {
  const result = buildFromRecipe(recipe.open(document), { builtAt: BUILT_AT });
  assert.equal(result.kind, 'configuration');

  return parse((result as { bytes: Uint8Array }).bytes);

}

/** Every start up screen of `c` drawing each text at its one inline copy, the half of the check that is about texts. */
function startupScreensAtHome(c: Container): void {
  const homes = inlineHomes(c);
  for (const [activity, mode] of arch14Starts(c).startup) {
    const page = modeRecords(c)![mode]!.pages[0]!;
    assertTextsAtHome(
      c,
      homes,
      screenProgram(c, page.program)!,
      `activity ${activity}'s start up screen ${mode}`,
    );
  }
}

/** The instructions of the programs `programs` that draw the text `text`, inline or by reference. */
function drawing(c: Container, programs: readonly number[], text: string): ScreenInstruction[] {
  const strings = screenStrings(c, characterMap(c));

  return programs.flatMap((program) => screenProgram(c, program)!
    .filter((one) => strings.some((each) => each.program === program && each.at === one.start && each.text === text)));

}

/** The activity menu's one text drawing `name`. */
function menuRow(c: Container, name: string): ScreenInstruction {
  const menu = fourSlotMenus(c).find((one) => one.kind === 'activity menu')!.menu;
  const rows = drawing(c, modeRecords(c)![menu]!.pages.map((page) => page.program), name);
  assert.equal(rows.length, 1, `the activity menu draws ${name} once`);

  return rows[0]!;

}

/** The start up screen of the activity named `name`: its program, and its title lines as read. */
function startupOf(c: Container, name: string): { program: number; title: string[] } {
  const activity = activities(c).find((one) => one.name === name)!.activity;
  const mode = arch14Starts(c).startup.get(activity)!;
  const program = modeRecords(c)![mode]!.pages[0]!.program;
  const title = screenStrings(c, characterMap(c))
    .filter((one) => one.program === program && one.y < 40)
    .map((one) => one.text);

  return { program, title };

}

/** `c` with `instruction`, a text by reference, drawn inline instead: a second inline copy of its letters. */
function drawnInline(c: Container, instruction: ScreenInstruction): Container {
  const codes = [...textGlyphs(c, instruction)!];
  const inline = [SCREEN_TEXT_INLINE, instruction.operands[0]!, instruction.operands[1]!, ...codes, 0];
  const room = relocate(
    c,
    instruction.start + instruction.length,
    inline.length - instruction.length,
  );
  room.bytes.set(inline, instruction.start);

  return parse(room.bytes);

}

/** Whether `instruction` is a text by reference to the one inline copy of its letters, and which way it points. */
function pointsAtHome(c: Container, instruction: ScreenInstruction): 'up' | 'down' | false {
  if (instruction.opcode !== SCREEN_TEXT_AT) return false;
  const home = inlineHomes(c).get([...textGlyphs(c, instruction)!].join(','));
  const target = referencedStringAddress(instruction);
  if (home === undefined || target !== home) return false;

  return target > c.flashBase + instruction.start ? 'up' : 'down';

}

/** Every Logitech compile of the three models the census reads. */
const ALL_HOSTS = [...ARCH14_FAMILY.full, ...LATER_650_FAMILY.full];

test('the census: on Logitech\'s 21 compiles of the Harmony 600, 650 and 700 all 37005 texts by reference point down, and no start up title\'s second line draws the letters of an activity menu row',
     skipUnless(...ALL_HOSTS), () => {
  let references = 0;
  let up = 0;
  let secondLines = 0;
  const onRows: string[] = [];
  for (const host of ALL_HOSTS) {
    const c = parse(require_(host));
    for (const program of reachablePrograms(c).values()) {
      for (const one of program) {
        const target = referencedStringAddress(one);
        if (target === undefined) continue;
        references += 1;
        if (target > c.flashBase + one.start) up += 1;
      }
    }

    // The activity menu rows' letters, and each start up screen's second title line, at y 19 on Logitech's.
    const strings = screenStrings(c, characterMap(c));
    const menu = fourSlotMenus(c).find((one) => one.kind === 'activity menu')!.menu;
    const menuPrograms = new Set(modeRecords(c)![menu]!.pages.map((page) => page.program));
    const rows = new Set(strings
      .filter((one) => menuPrograms.has(one.program) && one.y >= 20 && one.y <= 100)
      .map((one) => one.text));
    for (const mode of arch14Starts(c).startup.values()) {
      const program = modeRecords(c)![mode]!.pages[0]!.program;
      for (const line of strings.filter((one) => one.program === program && one.y === 19)) {
        secondLines += 1;
        if (rows.has(line.text)) onRows.push(`${host}: ${line.text}`);
      }
    }
  }
  assert.deepEqual({ references, up, secondLines, onRows }, { references: 37005, up: 0, secondLines: 3, onRows: [] });
});

test('composed on Logitech\'s compiles of the Harmony 650, 600 and 700, a name alone on its title\'s second line has a row pointing up at its start up screen\'s copy, which passes the check the next activity runs, and drawn inline fails it',
     skipUnless('h650_config_region', 'h600_config', 'h700_config'), () => {
  // Muziekzender's case in letters these compiles carry: a font holds only the glyphs its own texts draw, and the start
  // up font of each lacks the M. Tentoonstelling is too wide to follow "Starting" and drops alone to the second line.
  const name = 'Tentoonstelling';
  for (const host of ['h650_config_region', 'h600_config', 'h700_config']) {
    const c = parse(require_(host));
    const mode = modeRecords(c)![deviceListRows(c)[0]!.mode]!;
    const commands = mode.pages.flatMap((page) => taggedList(c, page.list)!.entries.map((one) => one.operand));
    const screen = composeActivityScreen(
      c,
      nextActivityValue(c),
      name,
      [{ label: 'Menu', list: commands[0]! }],
    );
    const middle = parse(screen.bytes);
    const target = deviceVariables(middle).filter((one) => one.property === 'Power').at(-1)!;
    const activity = composeActivity(middle, {
      label: name,
      targets: [{ variable: target.index, value: 1 }],
      screen: {
        startupMode: screen.startupMode, workingMode: screen.mode, activity: screen.activity,
        startVariable: screen.startVariable, flagVariable: screen.flagVariable, set: screen.set,
      },
    });
    const rowAdded = composeActivityMenuRow(
      parse(activity.bytes),
      activity.label,
      activity.set,
    );
    const rowed = parse(rowAdded.bytes);

    // The second title line is the start up screen's own inline copy, and the row points up at it.
    const startup = modeRecords(rowed)![screen.startupMode]!.pages[0]!.program;
    const line = drawing(rowed, [startup], name);
    assert.deepEqual(line.map((one) => one.opcode), [SCREEN_TEXT_INLINE], host);
    const row = menuRow(rowed, name);
    assert.equal(pointsAtHome(rowed, row), 'up', host);
    assert.equal(referencedStringAddress(row), rowed.flashBase + line[0]!.start + 3, host);
    checkActivityScreens(rowed, activityScreenChrome(rowed));

    // The start up screen holding the copy cannot be dropped while the activity's start enters it.
    assert.throws(() => dropModes(rowed, [screen.startupMode]),
      (error: unknown) => error instanceof ComposeError && /cannot be dropped/.test(error.message), host);

    // The control: the row drawn inline, below the start up screen's copy. Reading the chrome runs the same check.
    const inline = drawnInline(rowed, row);
    assert.throws(() => checkActivityScreens(inline, activityScreenChrome(inline)),
      (error: unknown) => error instanceof ComposeError && AWAY.test(error.message), host);
  }
});

/** One renaming of a reference's activities, the activity it is about, its start up title's two lines and its row. */
interface Case {
  readonly names: Readonly<Record<number, string>>;
  readonly name: string;
  readonly title: readonly string[];
  readonly row: string;
}

/** A name alone on its title's second line, the row the activity's own. */
const MUZIEKZENDER: Case = { names: { 1: 'Muziekzender' }, name: 'Muziekzender', title: ['Starting', 'Muziekzender'], row: 'Muziekzender' };

/** A name whose last word drops to the second line, there the whole name of another activity, `muziek` its place. */
function klassiekMuziek(muziek: number): Case {
  return {
    names: { 1: 'Klassiek Muziek', [muziek]: 'Muziek' },
    name: 'Klassiek Muziek',
    title: ['Starting Klassiek', 'Muziek'],
    row: 'Muziek',
  };
}

/** One case read back off a configuration that holds it. */
function caseRead(
  c: Container,
  one: Case,
  where: string,
): void {

  checkComposed(c);

  // Read back: the name, its start up screen's two lines, and the row drawing the second line's letters.
  const startup = startupOf(c, one.name);
  assert.deepEqual(startup.title, one.title, where);
  const row = menuRow(c, one.row);
  const line = drawing(c, [startup.program], one.row);
  assert.equal(line.length, 1, where);

  // Written as Logitech writes it: the row the one inline copy, the start up screen's line pointing down at it, and
  // no reference in the configuration pointing up.
  assert.equal(row.opcode, SCREEN_TEXT_INLINE, where);
  assert.equal(pointsAtHome(c, line[0]!), 'down', where);
  const up = [...reachablePrograms(c).values()]
    .flat()
    .filter((each) => (referencedStringAddress(each) ?? 0) > c.flashBase + each.start);
  assert.equal(up.length, 0, where);
  startupScreensAtHome(c);

  // The control: the start up screen's line drawn inline again, above the row's copy.
  assert.throws(() => startupScreensAtHome(drawnInline(c, line[0]!)),
    (error: unknown) => error instanceof ComposeError && AWAY.test(error.message), where);
}

/** The activity holding Muziek's copy removed from the document: Muziek's row is then the one inline copy. */
function removalBuilt(reference: string, muziek: number): void {
  const beside = renamed(reference, klassiekMuziek(muziek).names);
  const without = built({
    ...beside,
    activities: beside.activities.filter((one) => one.name !== 'Klassiek Muziek'),
  });
  checkComposed(without);
  assert.equal(menuRow(without, 'Muziek').opcode, SCREEN_TEXT_INLINE, reference);
  startupScreensAtHome(without);
}

/**
 * A remote's shared document of names, `shared/h650-names.json` and its like for the Harmony 600 and 700, built:
 * the remote's setup with seven activities, Klassiek Muziek, Muziek, Zondagse Muziek, Muziekzender and Muziek
 * luisteren among them, `shared/README.md`.
 */
const NAMES = new Map<SharedRemote, Container>();

function namesBuilt(remote: SharedRemote = 'h650'): Container {

  let names = NAMES.get(remote);
  if (names === undefined) NAMES.set(remote, names = parse(sharedBuilt(`${remote}-names`).bytes));

  return names;

}

// The Harmony 650's cases are read off its shared document of names, which holds both at once, and the removal off
// its test setup as the reference builds it, which holds Muziek and no Klassiek Muziek; the Harmony 600 and 700
// build all three, in the slow tier.
test('on the Harmony 650, an activity named Muziekzender read back with the row inline and the start up screen pointing down at it', () => {
  caseRead(namesBuilt(), MUZIEKZENDER, 'h650-names, Muziekzender');
});

test('on the Harmony 650, Klassiek Muziek beside Muziek read back with the row inline and the start up screen pointing down at it, and without Klassiek Muziek Muziek\'s row the one inline copy',
     slow(), () => {
  caseRead(namesBuilt(), klassiekMuziek(2), 'h650-names, Klassiek Muziek');

  // The other shapes a title takes are in the same document: a second line that holds other text, and one line.
  assert.deepEqual(startupOf(namesBuilt(), 'Muziek luisteren').title, ['Starting Muziek', 'luisteren']);
  assert.deepEqual(startupOf(namesBuilt(), 'TV kijken').title, ['Starting TV kijken']);

  // Without Klassiek Muziek, the test setup as it is: Muziek's row the one inline copy, with no line pointing at it.
  const without = parse(referenceBuilt('h650-test').bytes);
  assert.ok(!activities(without).some((one) => one.name === 'Klassiek Muziek'));
  checkComposed(without);
  assert.equal(menuRow(without, 'Muziek').opcode, SCREEN_TEXT_INLINE);
  startupScreensAtHome(without);
});

test('on the Harmony 700, an activity named Muziekzender, and Klassiek Muziek beside Muziek, read back with the row inline and the start up screen pointing down at it',
     slow(), () => {
  // Both read off the Harmony 700's shared document of names, and the removal off its test setup as the reference
  // builds it, which holds Muziek and no Klassiek Muziek.
  caseRead(namesBuilt('h700'), MUZIEKZENDER, 'h700-names, Muziekzender');
  caseRead(namesBuilt('h700'), klassiekMuziek(2), 'h700-names, Klassiek Muziek');
  const without = parse(referenceBuilt('h700-test-bright').bytes);
  assert.ok(!activities(without).some((one) => one.name === 'Klassiek Muziek'));
  checkComposed(without);
  assert.equal(menuRow(without, 'Muziek').opcode, SCREEN_TEXT_INLINE);
  startupScreensAtHome(without);
});

test('on the Harmony 600, an activity named Muziekzender, and Klassiek Muziek beside Muziek, read back with the row inline and the start up screen pointing down at it',
     slow(), () => {
  // Both read off the Harmony 600's shared document of names. The Harmony 600's reference holds no Muziek, so the
  // removal is a build of its own: its third activity renamed Muziek, beside no Klassiek Muziek.
  caseRead(namesBuilt('h600'), MUZIEKZENDER, 'h600-names, Muziekzender');
  caseRead(namesBuilt('h600'), klassiekMuziek(2), 'h600-names, Klassiek Muziek');
  removalBuilt('h600-five', 2);
});
