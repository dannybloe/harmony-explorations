/**
 * **An activity whose name is the end of another's builds, wherever the two stand in the document**, on the Harmony
 * 600, 650 and 700, and on the Harmony One, whose build composes its activities through the same shared steps.
 *
 * The shape is Muziek beside Zondagse Muziek. On the Harmony 600, 650 and 700 the activity menu shows two activities to
 * a page, and the start up screen of the longer one breaks its title as `Starting Zondagse` over `Muziek`, so both
 * activities' screens say `Muziek` on a line of its own. The reader that names an activity from the strings its screens
 * draw, `activityNames`, then finds `Muziek` claimed by every activity of the menu page the two share, reads it as the
 * page's chrome, and leaves the shorter activity without a name. The build put the activity menu in the document's
 * order by looking each activity up by that read name, so with the two on one page it refused a document the check
 * passes: the configuration holds 0 activities called Muziek. With the two on different pages it built.
 *
 * The build knows each activity it composed without reading a name back: the activity's value, the number the remote
 * keeps for the running activity, is chosen when the activity is composed, and the key map it installs is read off
 * the configuration's own chain from that value, `activityBindings`, which reads no string. The donor's activities are
 * named once, off the donor, before anything is composed onto it.
 *
 * Held per model on the test setup's reference document, its third activity named Muziek and Zondagse Muziek put
 * right after it, so the two share a menu page: the check lists nothing, the build makes a configuration, and the
 * activity menu draws the document's names in its order. On the Harmony 600, 650 and 700 each activity's working
 * screen is also titled with its name, in the order the activities were composed; on the Harmony One the reader names
 * every activity from the touch panel's own map, which no drawn string confuses.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { slow } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import {
  activities,
  activityBindings,
  buildFromRecipe,
  type Container,
  parse,
  recipe,
  type Recipe,
} from '../../../src/node.ts';
import {
  caseQueued,
  characterMap,
  modeRecords,
  screenStrings,
  valueMaps,
} from '../../../src/internal.ts';
import { activityMenus } from '../../../src/shared/menus.ts';
import { activityKeyedRecords } from '../../../src/families/harmony-600-650-700/activityscreen.ts';
import { arch14Starts } from '../../../src/families/harmony-600-650-700/start.ts';
import { FOUR_SLOT_TITLE_XY } from '../../../src/families/harmony-600-650-700/chrome.ts';
import { sharedBuilt, sharedDocument } from '../../references/shared.ts';

const FOLDER = fileURLToPath(new URL('../../references/', import.meta.url));
const BUILT_AT = '2026-11-19T09:00:00';

/** The shorter name, and the longer one that ends with it. */
const SHORT = 'Muziek';
const LONG = 'Zondagse Muziek';

/**
 * The reference document `reference` with its third activity named `SHORT` and a copy of it named `LONG` right after
 * it, the third and fourth activities, which a menu of two to a page shows together.
 */
function nameEndingAnother(reference: string): Recipe {

  const json = JSON.parse(readFileSync(join(FOLDER, `${reference}.json`), 'utf8')) as Recipe;
  const third = {
    ...json.activities[2]!,
    name: SHORT,
  };

  return {
    ...json,
    activities: [
      ...json.activities.slice(0, 2),
      third,
      {
        ...third,
        name: LONG,
      },
      ...json.activities.slice(3),
    ],
  };

}

/** The document built, after the check has listed nothing for it. */
function built(document: Recipe): Container {

  const opened = recipe.open(document);
  assert.deepEqual(recipe.check(opened), []);
  const result = buildFromRecipe(opened, { builtAt: BUILT_AT });
  assert.equal(result.kind, 'configuration');

  return parse((result as { bytes: Uint8Array }).bytes);

}

/**
 * The names the activity menu of a Harmony 600, 650 or 700 draws, page by page from the top: every string between
 * the title and the bottom word.
 */
function menuRows(c: Container): string[] {

  const strings = screenStrings(c, characterMap(c));
  const pages = modeRecords(c)![activityMenus(c).menu!]!.pages;

  return pages.flatMap((page) => strings
    .filter((one) => one.program === page.program && one.y >= 20 && one.y <= 100)
    .sort((a, b) => a.y - b.y)
    .map((one) => one.text));

}

/**
 * The title each activity's working screen draws, by the activity's value, ascending: the screen the working screen
 * record's case for the value enters, `activityKeyedRecords`.
 */
function workingTitles(c: Container): string[] {

  const strings = screenStrings(c, characterMap(c));
  const records = modeRecords(c)!;
  const working = valueMaps(c)![activityKeyedRecords(c).working]!;
  const values = [...new Set(activityBindings(c).map((one) => one.activity))].sort((a, b) => a - b);

  return values.map((value) => {
    const target = working.entries.find((entry) => entry[0] === value)![1];
    const mode = caseQueued(c, target)!.operand;
    const page = records[mode]!.pages[0]!;
    const [x, y] = FOUR_SLOT_TITLE_XY;
    return strings.find((one) => one.program === page.program && one.x === x && one.y === y)?.text ?? '';
  });

}

/** The document of `reference` built, its menu and working screens read back in the document's order. */
function fourSlotBuilds(reference: string): void {
  const document = nameEndingAnother(reference);
  const names = document.activities.map((one) => one.name);
  fourSlotRead(built(document), names, names, reference);
}

/**
 * What the claim reads off a configuration whose activities are named `names`, the shorter name third and the longer
 * fourth, and drawn on their rows and titles as `drawn`, which is the names but where the build cut one short.
 */
function fourSlotRead(
  c: Container,
  names: readonly string[],
  drawn: readonly string[],
  reference: string,
): void {

  assert.deepEqual([names[2], names[3]], [SHORT, LONG], reference);
  assert.deepEqual(menuRows(c), drawn, reference);
  assert.deepEqual(workingTitles(c), drawn, reference);

  // And read back by name: the reader gives each activity the document's name, the shorter one too, though both
  // activities of its menu page draw it.
  const named = activities(c)
    .sort((x, y) => x.activity - y.activity)
    .map((one) => one.name);
  assert.deepEqual(named, drawn, reference);

  // The shape the refusal needed, so the test still holds it: the two share a menu page, and the longer one's start
  // up screen draws the shorter name on a line of its own.
  const values = [...new Set(activityBindings(c).map((one) => one.activity))].sort((a, b) => a - b);
  const [short, long] = [values[2], values[3]];
  const pageOf = (value: number | undefined): number | undefined => activityBindings(c)
    .find((one) => one.activity === value)?.page;
  assert.equal(pageOf(short), pageOf(long), reference);
  const startup = arch14Starts(c).startup.get(long!)!;
  const strings = screenStrings(c, characterMap(c));
  const lines = modeRecords(c)![startup]!.pages
    .flatMap((page) => strings.filter((one) => one.program === page.program))
    .map((one) => one.text);
  assert.ok(lines.includes(SHORT), `${reference}: ${lines.join(' / ')}`);
}

test('the Harmony 650 builds Muziek and Zondagse Muziek on one menu page, in the document\'s order', () => {
  // Read off the Harmony 650's shared document of names, `shared/h650-names.json`, which holds the two third and
  // fourth among its seven activities. One of the seven is too wide for its row and its title and is drawn cut
  // short there, as the build reports it.
  const document = sharedDocument('h650-names') as Recipe;
  const shared = sharedBuilt('h650-names');
  const names = document.activities.map((one) => one.name);
  const cut = new Map(shared.cutNames
    .filter((one) => one.owner === 'activity' && one.place === 'activity-menu-row')
    .map((one) => [one.name, one.drawn[0]!]));
  assert.equal(cut.size, 1);
  fourSlotRead(
    parse(shared.bytes),
    names,
    names.map((name) => cut.get(name) ?? name),
    'h650-names',
  );
});

test('the Harmony 700 builds Muziek and Zondagse Muziek on one menu page, in the document\'s order', slow(), () => {
  fourSlotBuilds('h700-test-bright');
});

test('the Harmony 600 builds Muziek and Zondagse Muziek on one menu page, in the document\'s order', slow(), () => {
  fourSlotBuilds('h600-five');
});

test('the Harmony One builds Muziek and Zondagse Muziek one after the other, each named on its menu', slow(), () => {
  const document = nameEndingAnother('one-test');
  const c = built(document);
  const named = activities(c)
    .sort((a, b) => a.activity - b.activity)
    .map((one) => one.name);
  assert.deepEqual(named, document.activities.map((one) => one.name));
});
