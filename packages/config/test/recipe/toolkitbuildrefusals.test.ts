/**
 * **The check and the build agree on what only the person can settle**: a document the toolkit's `check` lists no
 * error for is one `buildFromRecipe` takes, and a document the build refuses is one the check lists an error for in the
 * build's own words, and no other error. Each case is a reference recipe changed the way a person or a change would
 * change it, held both ways, and each has a control: the one rule the case rests on taken out of what the family tells
 * the check, for the length of one call, after which the same document passes the check and is refused by the build,
 * so the comparison is shown to fail when the two part and the test is shown to depend on that rule and no other.
 *
 * **One derivation per rule.** The check asks the family, `Family.buildRefusals` and `Family.nameRefusal`, and the
 * build refuses by the same functions before anything is composed: `unwrittenFavourites` on the Harmony One, 600, 650
 * and 700, `sequenceRefusals` for a sequence's pause and its size against the remote's
 * action queue on the same four, `steppedInputRefusals` for a device's inputs that both step and state commands on
 * the same four, `fourSlotScreenLabelRefusals` for an activity screen's labels on the 600, 650
 * and 700 and `oneScreenLabelRefusals` on the One, `touchFavouritesRefusals` and `touchOpeningRefusals` on the Harmony Touch, `noScreenBuildRefusals` on the
 * Harmony 300 and 350, `stepsOutsideTheActivity` for a step sending to a device its activity does not use on the Harmony
 * Touch and the Harmony 300 and 350, `devicePageLabelRefusals` for a label of a device's own page, through the same two families'
 * judgements of an activity screen's labels, and `drawnNameRefusal` over the family's `nameRefusal` for a device's and an
 * activity's name on the same four. The name grammar's
 * rule, `deviceNameRefusal`, is the one the check asks itself rather than a family, since every compiled build keeps it. Taking one rule's
 * refusals out of the family's answer leaves the build refusing and the check silent, which is what the controls show.
 *
 * **Why each is listed rather than settled by a change**: which device goes on a key's short press, which
 * device's channels Watch TV changes, a name holding a letter our faces do not draw, favourite channels on a model
 * whose build writes none and a favourite channel stated twice on the Harmony Touch are each the person's to choose, so the check lists them and the build refuses them until
 * they do. A name only too wide for its place is not among them: the build cuts it short. **The one a change
 * settles itself** is an activity opening on the favourites of a device removed: the removal gives it its default
 * opening screen, as it gives a key that sent the device's commands its default, so every removal on the
 * Harmony Touch's document builds; the check lists only such a screen stated otherwise, and notes a document in which
 * no activity is marked to show the favourites though one changes channels. **What an activity's screen shows is not
 * among them**: a command its device's own screen does not show, or one whose label that screen draws for another
 * command too, is built as the document names it, its entry sending that command's own code, so the check lists
 * nothing and the build refuses nothing for it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { slow } from '@freeharmony-sdk/lab';
import '../../src/support/resources.node.ts';
import {
  buildFromRecipe, chooseByModel, ComposeError, deviceDriving, devices, NotBuiltError, parse, recipe,
  type Built, type Container, type DeviceInput, type Recipe, type RecipeActivity,
} from '../../src/node.ts';
import { activityScreenRows } from '../../src/compose/activityroles.ts';
import { beginTakeover } from '../../src/recipe/takeover.ts';
import { ACTION_QUEUE_INSTRUCTIONS, worstQueueRun } from '../../src/container/queue.ts';
import { carriedCatalogue } from '../../src/catalogue/carried.ts';
import { lettersOf } from '../../src/drawing/lettering.ts';
import { screenStrings } from '../../src/screens/text.ts';
import { drawnLetters } from '../../src/shared/drawntexts.ts';
import type { BuiltConfiguration } from '../references/built.ts';
import { referenceBuilt, referenceCutTo, sharedBuilt, sharedDocument, type SharedDocument } from '../references/shared.ts';

const FOLDER = fileURLToPath(new URL('../references/', import.meta.url));
const ACCOUNT = JSON.parse(readFileSync(join(FOLDER, 'john-doe-account.json'), 'utf8')) as never;
const BUILT_AT = '2026-11-18T09:00:00';
/** The invented account with a household address of nobody's: without one a Harmony Touch is asked for no favourites. */
const HOUSEHOLD = ((): never => {
  const account = ACCOUNT as unknown as { context: Record<string, unknown> };
  return { ...account, context: { ...account.context, HouseholdUserProfileUri: 'household-of-nobody' } } as never;
})();

/** A reference recipe as written, the JSON a document is opened from. */
function written(name: string): Recipe {
  return JSON.parse(readFileSync(join(FOLDER, `${name}.json`), 'utf8')) as Recipe;
}

/** What the check lists as errors and what the build refuses with, of one document. */
interface Verdicts {
  readonly errors: readonly string[];
  readonly refusal: string | undefined;
}

function verdicts(json: Recipe, account: never = ACCOUNT): Verdicts {
  return judged(json, account).verdicts;
}

/**
 * The verdicts of one document, and what the build gave where it took the document, so a test that goes on to read
 * the configuration back reads the build its verdict came from and the document is built once.
 */
function judged(
  json: Recipe,
  account: never = ACCOUNT,
): { readonly verdicts: Verdicts; readonly built: Built | undefined } {

  const document = recipe.open(json);
  const errors = recipe
    .check(document)
    .filter((problem) => problem.severity === 'error')
    .map((problem) => problem.message);

  try {
    const built = buildFromRecipe(document, { builtAt: BUILT_AT, account });
    return { verdicts: { errors, refusal: undefined }, built };
  } catch (error) {
    if (error instanceof ComposeError) return { verdicts: { errors, refusal: error.message }, built: undefined };
    throw error;
  }

}

/** The configuration a build gave, parsed, failing the test where the document was refused or built as documents. */
function configurationOf(built: Built | undefined): Container {

  if (built?.kind !== 'configuration') assert.fail(`no configuration was built: ${built?.kind ?? 'the build refused'}`);

  return parse(built.bytes);

}

/**
 * A shared document, `../references/shared/`, as the check and the build judge it: what the check lists of it as
 * errors, and its build, which is there to be read, so the build refused nothing. Many cases the build takes are
 * stated in one such document, each on a name, an entry or a command of its own, and built once.
 *
 * Asked outside any `withoutRule`: a build made while a rule is off a family is not one to keep.
 */
function sharedJudged(name: SharedDocument): {
  readonly document: Recipe;
  readonly verdicts: Verdicts;
  readonly built: BuiltConfiguration;
} {

  const document = recipe.open(sharedDocument(name));
  const errors = recipe
    .check(document)
    .filter((problem) => problem.severity === 'error')
    .map((problem) => problem.message);

  return {
    document,
    verdicts: { errors, refusal: undefined },
    built: sharedBuilt(name),
  };

}

/**
 * Whether the two agree: no error where the build takes the document, and where it refuses, exactly `expected` errors,
 * one of whose words the build's refusal ends with, since a build names where it was when it refused. An error the
 * check lists beyond those is a disagreement too: a document listed for something the build takes.
 */
function agree(found: Verdicts, expected = 1): boolean {
  const refusal = found.refusal;
  if (refusal === undefined) return found.errors.length === 0;
  return found.errors.length === expected && found.errors.some((one) => refusal.endsWith(one));
}

/**
 * `run` with one rule taken out of what the family that builds for `model` tells the check, put back afterwards: the
 * refusals of `Family.buildRefusals` whose words match `rule` are left out, and every other refusal stays, so a control
 * shows which rule a case depends on.
 */
function withoutRule<T>(
  model: string,
  rule: RegExp,
  run: () => T,
): T {

  const family = chooseByModel({ name: model }).family;
  const kept = family.buildRefusals;
  assert.ok(kept !== undefined, `${model}'s family states buildRefusals`);
  const narrowed: typeof kept = (...given) => kept(...given).filter((one) => !rule.test(one.message));
  assert.ok(Reflect.set(family, 'buildRefusals', narrowed), `${model}'s family lets buildRefusals be replaced`);
  try {
    return run();
  } finally {
    Reflect.set(family, 'buildRefusals', kept);
  }

}

/** `run` with the family's judgement of names, `Family.nameRefusal`, taken off the family for `model`. */
function withoutNameRefusal<T>(model: string, run: () => T): T {
  const family = chooseByModel({ name: model }).family;
  const kept: unknown = Reflect.get(family, 'nameRefusal');
  assert.ok(kept !== undefined, `${model}'s family states nameRefusal`);
  assert.ok(Reflect.set(family, 'nameRefusal', undefined), `${model}'s family lets nameRefusal be taken off`);
  try {
    return run();
  } finally {
    Reflect.set(family, 'nameRefusal', kept);
  }
}

test('a removal on a Harmony 350 the build refuses is one the check lists, the four short press devices', () => {
  const json = written('h350-test');
  const document = recipe.open(json);
  const refused: string[] = [];
  // Each short press device leaves the long press device of its key alone, one error; KPN leaves Watch TV with no
  // device changing channels too, which ends in the LG TV's map and is no error; removing a long press device leaves
  // nothing to settle.
  for (const device of document.devices) {
    const removed = recipe.remove(document, { device: device.id! }).document;
    const found = verdicts(removed);
    assert.ok(agree(found), `removing ${device.name}: ${JSON.stringify(found)}`);
    if (found.refusal !== undefined) refused.push(device.name);
  }
  assert.deepEqual(refused, ['LG TV', 'Plasma', 'Denon', 'KPN']);

  // An error the check lists beyond the build's is a disagreement: KPN removed and the LG TV no display in Watch TV
  // either is two errors where the build says one.
  const withoutKpn = recipe.remove(document, { device: document.devices[3]!.id! }).document;
  const undisplayed: Recipe = {
    ...withoutKpn,
    activities: withoutKpn.activities.map((one) => ({
      ...one,
      devices: one.devices.map((used) => ({ ...used, roles: used.roles.filter((role) => role !== 'Display') })),
    })),
  };
  const two = verdicts(undisplayed);
  assert.ok(two.errors.some((one) => one.includes('ChannelChanging role')), JSON.stringify(two.errors));
  assert.equal(two.errors.length, 2, JSON.stringify(two.errors));
  assert.equal(agree(two), false);

  // The control: without the rule of a long press alone on its key the check passes what the build refuses.
  const lgTv = recipe.remove(document, { device: document.devices[0]!.id! }).document;
  withoutRule('Harmony 350', /no device is on its short press/, () => {
    assert.equal(agree(verdicts(lgTv)), false);
  });
});

test('every removal on the Harmony Touch\'s test setup, each of its seven devices and five activities, is one the check and the build judge alike, and removing the LG TV leaves Watch TV without its mark and its Favorites opening screen', () => {
  const document = recipe.open(written('touch-test'));
  const watchTv = document.activities[0]!;
  assert.deepEqual([watchTv.name, watchTv.favourites, watchTv.opensOn], ['Watch TV', true, 'Favorites']);
  const removals = [
    ...document.devices.map((one) => ({ device: one.id! })),
    ...document.activities.map((one) => ({ activity: one.id! })),
  ];
  assert.equal(removals.length, 12);
  // A removal leaves each key that sent the device's commands doing nothing, so a key whose press did and whose held
  // press sends another device's command is left with no press, which the Touch cannot carry: the check lists it in the
  // build's words. Every other removal is one the check passes and the build takes.
  const pressless = /is held or pressed twice and sends nothing on a press/;
  for (const what of removals) {
    const removed = recipe.remove(document, what).document;
    const verdict = verdicts(removed);
    assert.ok(agree(verdict, Math.max(1, verdict.errors.length)), JSON.stringify(what));
    assert.ok(verdict.errors.every((one) => pressless.test(one)), JSON.stringify(what));
    // Watch TV, where it is kept, keeps its mark and its opening screen while the LG TV still changes its channels.
    const after = removed.activities.find((one) => one.id === watchTv.id);
    if (after === undefined) continue;
    const tunes = after.devices.some((used) => used.roles.includes('ChannelChanging'));
    assert.deepEqual([after.favourites, after.opensOn], tunes ? [true, 'Favorites'] : [undefined, undefined], JSON.stringify(what));
  }
  const lgTv = recipe.remove(document, { device: document.devices[0]!.id! }).document.activities[0]!;
  assert.deepEqual([lgTv.favourites, lgTv.opensOn], [undefined, undefined]);

  // Stated otherwise, Watch TV opening on favourites it no longer shows, the check lists what the build refuses, and
  // says what is missing.
  const removed = recipe.remove(document, { device: document.devices[0]!.id! }).document;
  const stated: Recipe = {
    ...removed,
    activities: removed.activities.map((one, k) => (k === 0 ? { ...one, opensOn: 'Favorites' } : one)),
  };
  // Beside the Tap the removal left with no press, which the check lists too.
  const refused = verdicts(stated);
  assert.ok(agree(refused, 2), JSON.stringify(refused));
  assert.match(refused.refusal ?? '', /the activity Watch TV opens on Favorites, and no activity shows the favourite channels: only the activity the favourite channels belong to opens on them$/);
  withoutRule('Harmony Touch', /opens on Favorites/, () => {
    assert.equal(agree(verdicts(stated)), false);
  });
});

test('a Harmony Touch document with an activity changing channels and none marked to show the favourite channels is listed with a note, which stops nothing', () => {
  const json = written('touch-test');
  const unmarked: Recipe = {
    ...json,
    activities: json.activities.map((one) => {
      const { favourites: _favourites, opensOn, ...rest } = one;
      return opensOn === 'Favorites' ? rest : { ...rest, ...(opensOn === undefined ? {} : { opensOn }) };
    }),
  };
  const notes = recipe.check(recipe.open(unmarked)).filter((one) => one.code === 'unfinished' && one.place.kind === 'document');
  assert.deepEqual(notes.map((one) => [one.severity, one.message]), [[
    'note',
    'no activity shows the favourite channels, though the activity Watch TV changes channels with LG TV: mark the '
      + 'activity that should show them',
  ]]);
  assert.deepEqual(verdicts(unmarked), { errors: [], refusal: undefined });

  // The controls: marked, nothing is said; and with no activity changing channels there is nothing to show.
  const said = (document: Recipe): number =>
    recipe.check(recipe.open(document)).filter((one) => one.code === 'unfinished' && one.place.kind === 'document').length;
  assert.equal(said(json), 0);
  const untuned: Recipe = {
    ...unmarked,
    activities: unmarked.activities.map((one) => ({
      ...one,
      devices: one.devices.map((used) => ({ ...used, roles: used.roles.filter((role) => role !== 'ChannelChanging') })),
    })),
  };
  assert.equal(said(untuned), 0);
});

test('Watch TV on a Harmony 350 with no device changing channels builds, ending in its display, and with no display either is listed and refused alike', () => {
  const json = written('h350-test');
  const watchTv = json.activities[0]!;
  const without = (roles: readonly string[]): Recipe => ({
    ...json,
    activities: [{
      ...watchTv,
      devices: watchTv.devices.map((one) => ({ ...one, roles: one.roles.filter((role) => !roles.includes(role)) })),
    }],
  });

  // No device changing channels: the check and the build both take it, Watch TV ending in the LG TV's map.
  const untuned = verdicts(without(['ChannelChanging']));
  assert.equal(untuned.refusal, undefined, JSON.stringify(untuned));
  assert.deepEqual(untuned.errors, []);

  // Nor a display: nothing says whose map it ends in.
  const changed = without(['ChannelChanging', 'Display']);
  const found = verdicts(changed);
  assert.ok(agree(found), JSON.stringify(found));
  assert.match(found.refusal ?? '', /gives no device the ChannelChanging role and 0 the Display role/);
  assert.ok(agree(verdicts(json)), 'the reference as it is');

  withoutRule('Harmony 350', /ChannelChanging role/, () => {
    assert.equal(agree(verdicts(changed)), false);
  });
});

/**
 * The Harmony 650's test setup cut to two activities, Muziek under the name `name` and TV kijken after it, with the
 * devices those two use: a name's width is judged against its own row and titles, which a setup of two activities
 * draws as the whole one does, and an activity composed after it is there to pass the check of every start up screen.
 */
function widthNamed(name: string): Recipe {

  const cut = referenceCutTo(written('h650-test'), ['Muziek', 'TV kijken']);

  return {
    ...cut,
    activities: cut.activities.map((one) => (one.name === 'Muziek' ? { ...one, name } : one)),
  };

}

// The widest name a row draws whole, alone on the title's second line, beside the name one letter wider: two builds of
// their own, of a setup cut to two activities, since no person names an activity by its width.
test('a Harmony 650 activity whose start up title wraps onto an activity menu row\'s letters is passed and built alike, and one too wide for its row is passed, built cut short and reported', () => {
  // Whole: a name alone on the title's second line, which draws its own row's letters there, WWWWWWWW, as wide as a
  // row draws. The menu row points at the start up screen's copy of the letters, so the activity composed after it
  // passes the check of every start up screen. Cut: a name wider than a row of the activity menu, one W more, which the
  // build draws as the longest start of it that fits, on the row and on both of its screens, and reports at all three;
  // the check lists nothing for it.
  const everywhere = ['start-up-screen', 'working-screen-title', 'activity-menu-row'];
  for (const [name, places] of [['WWWWWWWW', []], ['WWWWWWWWW', everywhere]] as const) {
    const document = recipe.open(widthNamed(name));
    const errors = recipe.check(document).filter((problem) => problem.severity === 'error');
    assert.deepEqual(errors, [], name);
    const built = buildFromRecipe(document, { builtAt: BUILT_AT, account: ACCOUNT });
    assert.deepEqual(built.cutNames.filter((one) => one.name === name).map((one) => one.place), places, name);
    for (const one of built.cutNames) assert.match(one.drawn.at(-1) ?? '', /^W+\.\.$/, `${name} ${one.place}`);
  }

  // And as a person names one, in the shared document of names: Films in de woonkamer boven, too wide for its row,
  // is listed by nothing, built, drawn as a start of itself with two dots, and reported at the same three places.
  const { verdicts: found, built } = sharedJudged('h650-names');
  const wide = 'Films in de woonkamer boven';
  assert.deepEqual(found, { errors: [], refusal: undefined });
  const cut = built.cutNames.filter((one) => one.name === wide);
  assert.deepEqual(cut.map((one) => one.place), everywhere);
  for (const one of cut) {
    const drawn = one.drawn.join(' ').replace(/^Starting /, '');
    assert.match(drawn, /\.\.$/, one.place);
    assert.ok(wide.startsWith(drawn.slice(0, -2)), `${one.place}: ${drawn}`);
  }
});

test('a Harmony 650 activity named Muziekzender, alone on its title\'s second line, or with a last word that is another activity\'s whole name, or whose title\'s second line holds other text or that fits one line, is passed and built alike',
     slow(), () => {
  // The shared document of names holds one activity of each: Muziekzender alone on the title's second line; Klassiek
  // Muziek, whose second line is Muziek, another activity's whole name; Muziek luisteren, whose second line holds
  // other text; and TV kijken, which fits one line. The check lists nothing, the build is there, and each is drawn
  // whole. How each title is laid out is read back in `families/harmony-600-650-700/startuptitlewrap.test.ts`.
  const { document, verdicts: found, built } = sharedJudged('h650-names');
  assert.ok(agree(found), JSON.stringify(found));
  for (const name of ['Muziekzender', 'Klassiek Muziek', 'Muziek', 'Muziek luisteren', 'TV kijken']) {
    assert.ok(document.activities.some((one) => one.name === name), name);
    assert.deepEqual(built.cutNames.filter((one) => one.name === name), [], name);
  }
});

/**
 * Off a remote's shared document of arranged screens, `shared/h650-arranged.json` or `shared/one-arranged.json`,
 * which the check lists nothing for and the build took: Pause, on a key of the Plasma and so not on its own screen, is
 * on Plasma kijken's screen, drawn as Pause and sending the code the Plasma's Pause key sends in device mode; and each
 * of `shown`, a command its device's own screen shows, is on the screen of the activity named with it.
 */
function sharedOffOwnScreenTaken(
  name: 'h650-arranged' | 'one-arranged',
  shown: readonly (readonly [string, string, string])[],
): void {

  const { document, verdicts: found, built } = sharedJudged(name);
  assert.deepEqual(found, { errors: [], refusal: undefined });

  const takeover = beginTakeover(parse(built.bytes));
  const screen = takeover.activities.find((one) => one.name === 'Plasma kijken')!.screen;
  assert.ok(typeof screen !== 'string');
  const entry = screen.find((one) => one.label === 'Pause');
  const plasma = takeover.devices.find((one) => one.name === 'Plasma')!;
  assert.ok(plasma.keys !== 'not-read', 'the Plasma\'s own map is read');
  const key = plasma.keys.find((one) => one.key === 'Pause');
  assert.ok(entry !== undefined && key !== undefined);
  assert.deepEqual(entry.steps, key.steps, 'the entry sends what the Plasma\'s Pause key sends');

  // The entries are the document's, by the device's and the command's name, since it names a device by its id.
  const named = new Map(document.devices.map((one) => [one.id, one.name]));
  for (const [activity, device, command] of [['Plasma kijken', 'Plasma', 'Pause'], ...shown] as const) {
    const stated = document.activities.find((one) => one.name === activity)!.screen ?? [];
    const holds = stated.some((item) => 'command' in item && item.command === command
      && [item.device, named.get(item.device)].includes(device));
    assert.ok(holds, `${activity} shows ${device}'s ${command}`);
  }

}

// A step holds the Harmony 650's cases, read off its shared document, and the refusal, which builds nothing; the slow
// tier the Harmony One's, off its own shared document.
test('an activity screen command its device\'s own screen does not show is passed and built, sending its own code, one whose name it cannot draw uncut is listed and refused alike, and one with no space that breaks at a word boundary is taken', () => {
  // Pause is on a key of the Plasma, so not on its own screen, and an activity's screen shows it all the same: the
  // build lays its own entry; Caption is on the LG TV's screen.
  // On the Harmony 650 a command its device's screen shows, broken at a word boundary there, is broken there on an
  // activity's screen too and taken: TeletextSubtitle, Teletext over Subtitle, on Plasma kijken's screen.
  sharedOffOwnScreenTaken('h650-arranged', [
    ['Kodi kijken', 'LG TV', 'Caption'],
    ['Plasma kijken', 'Plasma', 'TeletextSubtitle'],
  ]);

  // One with no space and no word boundary, too wide for a corner in every label font, a device page cuts with `..`
  // and an activity's screen, which never cuts, cannot draw: made up and carried by the Plasma.
  const cut = withCommands(written('h650-test'), 'Plasma', ['Supercalifragilistic']);
  const uncut: Recipe = {
    ...cut,
    activities: cut.activities.map((one, k) => (k === 0
      ? { ...one, screen: [...(one.screen ?? []), { device: 'Plasma', command: 'Supercalifragilistic' }] }
      : one)),
  };
  const found = verdicts(uncut);
  assert.ok(agree(found), JSON.stringify(found));
  assert.match(found.refusal ?? '', /screen shows Plasma's Supercalifragilistic, whose label it cannot draw/);
  withoutRule('Harmony 650', /whose label it cannot draw/, () => {
    assert.equal(agree(verdicts(uncut)), false);
  });
});

test('on the Harmony One an activity screen command its device\'s own screen does not show is passed and built, sending its own code, and two it shows are taken, and on the Harmony 650 PowerToggle, which a page draws on two lines, is taken',
     slow(), () => {
  // Pause is on a key of the Plasma on both models; Caption and PowerToggle are on the LG TV's screen, PowerToggle on
  // a Harmony 650 page drawn on two lines, Power and Toggle, and an activity's screen shows both: Plasma kijken's and
  // Kodi kijken's of each remote's shared arranged document.
  sharedOffOwnScreenTaken('one-arranged', [
    ['Kodi kijken', 'LG TV', 'Caption'],
    ['Kodi kijken', 'LG TV', 'PowerToggle'],
  ]);
  sharedOffOwnScreenTaken('h650-arranged', [['Kodi kijken', 'LG TV', 'PowerToggle']]);
});

/** A reference whose device `device` carries two more commands, `names`, each sending the code of its first command. */
function withCommands(json: Recipe, device: string, names: readonly string[]): Recipe {
  return {
    ...json,
    devices: json.devices.map((one) => {
      if (one.name !== device) return one;
      const definition = one.definition!;
      const code = definition.commands[0]!.keycode;
      return { ...one, definition: { ...definition, commands: [...definition.commands, ...names.map((name) => ({ name, keycode: code }))] } };
    }),
  };
}

test('a Harmony 650 activity screen command whose label its device\'s own screen draws for another command too is passed and built, each entry sending its own command\'s code', () => {
  // The LG TV's own SoundMode, and Sound Mode made up beside it with the code of its digit 0: a device page breaks
  // SoundMode at its word boundary, so both read back off the page as Sound Mode, and the build lays the entry of
  // the command the document names, not the first the label finds. A made up command is no person's, so this is a
  // build of its own, of the test setup cut to the one activity whose screen shows both, Kodi kijken.
  const json = referenceCutTo(written('h650-test'), ['Kodi kijken']);
  const lg = json.devices.find((one) => one.name === 'LG TV')!.definition!;
  const codeOf = (name: string): string => /\(0x([0-9A-F]+)\)/.exec(lg.commands.find((one) => one.name === name)!.keycode)![1]!.toLowerCase();
  const pair: Recipe = {
    ...json,
    devices: json.devices.map((one) => (one.name !== 'LG TV' ? one : {
      ...one,
      definition: { ...lg, commands: [...lg.commands, { name: 'Sound Mode', keycode: lg.commands.find((command) => command.name === '0')!.keycode }] },
    })),
  };
  const both: Recipe = {
    ...pair,
    activities: pair.activities.map((one) => ({
      ...one,
      screen: [...(one.screen ?? []), { device: 'LG TV', command: 'SoundMode' }, { device: 'LG TV', command: 'Sound Mode' }],
    })),
  };
  // Different codes, so the entry read back says which command it runs.
  assert.notEqual(codeOf('SoundMode'), codeOf('0'));
  const found = judged(both);
  assert.deepEqual(found.verdicts, { errors: [], refusal: undefined });
  const c = configurationOf(found.built);
  const takeover = beginTakeover(c);
  const screen = takeover.activities[0]!.screen;
  assert.ok(typeof screen !== 'string');
  // The last two entries, in the document's order, both drawn as Sound Mode.
  for (const [entry, command, code] of [[screen.at(-2)!, 'SoundMode', codeOf('SoundMode')], [screen.at(-1)!, 'Sound Mode', codeOf('0')]] as const) {
    const step = entry.steps[0]!;
    assert.ok(!('pause' in step) && step.device !== undefined && step.code !== undefined, command);
    assert.equal(entry.label, 'Sound Mode', command);
    assert.equal(takeover.devices[step.device]!.stored[step.code]!.number, code, command);
  }
  // Two commands a page cuts alike never reach the comparison: an activity's screen cannot draw a cut name at all.
  const cut = withCommands(written('h650-test'), 'LG TV', ['Mode Supercalifragilistic', 'Mode Supercalifragile']);
  const long = verdicts({
    ...cut,
    activities: cut.activities.map((each, k) => (k === 0 ? { ...each, screen: [...(each.screen ?? []), { device: 'LG TV', command: 'Mode Supercalifragile' }] } : each)),
  });
  assert.ok(agree(long), JSON.stringify(long));
  assert.match(long.refusal ?? '', /whose label it cannot draw/);

  // Resolving an entry by its label alone, on a built configuration, still cannot say which of the two it runs; the
  // build passes the command's own list where the label is drawn twice.
  // A configuration names a device by its label, the name with a space written as an underscore.
  const group = devices(c).find((one) => one.name === 'LG_TV')!.group!;
  for (const label of ['SoundMode', 'Sound Mode']) {
    assert.throws(() => activityScreenRows(c, [{ group, label }]), new RegExp(`own screen draws '${label}' as the label of 2 commands, so an activity's screen showing it cannot say which it runs$`), label);
  }
  assert.equal(activityScreenRows(c, [{ group, label: 'Caption' }]).length, 1);
});

/** An activity as written with its sequences, and the screen entries running them, given the name `name`. */
function withSequenceNamed(activity: RecipeActivity, name: string): RecipeActivity {
  return {
    ...activity,
    ...(activity.screen === undefined ? {} : {
      screen: activity.screen.map((item) => ('sequence' in item ? { ...item, sequence: name } : item)),
    }),
    ...(activity.sequences === undefined ? {} : {
      sequences: activity.sequences.map((one) => ({ ...one, name })),
    }),
  };
}

test('a Harmony 650 activity screen sequence whose name its screen cannot draw is listed and refused alike', () => {
  const json = written('h650-test');
  const named = (name: string): Recipe => ({
    ...json,
    activities: json.activities.map((one) => withSequenceNamed(one, name)),
  });
  const found = verdicts(named('Supercalifragilistic'));
  assert.ok(agree(found), JSON.stringify(found));
  assert.match(found.refusal ?? '', /screen shows the sequence Supercalifragilistic, whose label it cannot draw: /);
  // The control on the document: its own name, Radio, is drawn and taken, the test setup as its reference builds it;
  // and so is a name with no space that breaks at its word boundary, TeletextSubtitle, on two lines, a sequence of
  // TV kijken's in the shared document of names, which its screen shows; and on the rule.
  assert.deepEqual(named('Radio'), json);
  assert.deepEqual(recipe.check(recipe.open(json)).filter((problem) => problem.severity === 'error'), []);
  assert.equal(referenceBuilt('h650-test').kind, 'configuration');
  const names = sharedJudged('h650-names');
  const shown = names.document.activities.find((one) => one.name === 'TV kijken')!;
  assert.deepEqual(shown.sequences?.map((one) => one.name), ['TeletextSubtitle']);
  assert.ok(shown.screen?.some((item) => 'sequence' in item));
  assert.deepEqual(names.verdicts, { errors: [], refusal: undefined });
  withoutRule('Harmony 650', /the sequence .* whose label it cannot draw/, () => {
    assert.equal(agree(verdicts(named('Supercalifragilistic'))), false);
  });
});

/**
 * A reference whose first activity shows its first command entry once more under `label`: on a subscreen of its own,
 * Extra, which an entry of its screen opens, or, with `onScreen`, on the activity's own screen.
 */
function withExtraEntry(
  name: string,
  label: string,
  onScreen = false,
): Recipe {

  const json = written(name);
  const [first, ...rest] = json.activities;
  const screen = first!.screen ?? [];
  const entry = screen.flatMap((item) => ('device' in item ? [item] : []))[0]!;
  const shown = { ...entry, label };
  const activity: RecipeActivity = onScreen
    ? { ...first!, screen: [...screen, shown] }
    : {
      ...first!,
      screen: [...screen, { subscreen: 'Extra' }],
      subscreens: [{ name: 'Extra', screen: [shown] }],
    };

  return { ...json, activities: [activity, ...rest] };

}

/**
 * **A label too long for a subscreen is reported against that subscreen**, on every screen family: the check lists it at
 * the subscreen, and the build refuses it in words naming the subscreen, where an entry of the activity's own screen is
 * listed at the activity and named as its screen. Until the two families' judgements became one the Harmony 600, 650,
 * 665 and 700's dropped the subscreen, so a person was sent to the activity's screen to find an entry that is not
 * there. The Harmony One and the Harmony 650 in the fast tier, the 600, 665 and 700 in the slow one.
 */
function subscreenLabelReported(name: string, model: string): void {

  // More lines than a pad of the Harmony One holds, and wider than two rows of the 600 family's activity screen.
  const long = 'Aaaa Bbbb Cccc Dddd Eeee Ffff Gggg Hhhh Iiii Jjjj';
  const shows = `shows KPN's Teletext as '${long}', which it cannot draw: `;

  for (const onScreen of [false, true]) {
    const json = withExtraEntry(name, long, onScreen);
    const document = recipe.open(json);
    const activity = document.activities[0]!.id!;
    const errors = recipe
      .check(document)
      .filter((problem) => problem.severity === 'error');
    const where = onScreen ? 'screen' : 'subscreen Extra';
    // The control on the document is the same entry on the activity's own screen, listed at the activity.
    const place = onScreen
      ? { kind: 'activity', activity }
      : { kind: 'subscreen', owner: { activity }, subscreen: 'Extra' };

    assert.equal(errors.length, 1, `${name} ${where} ${JSON.stringify(errors)}`);
    assert.deepEqual(errors[0]!.place, place, `${name} ${where}`);
    assert.ok(errors[0]!.message.startsWith(`activity TV kijken's ${where} ${shows}`), `${name} ${where}: ${errors[0]!.message}`);

    const found = verdicts(json);

    assert.ok(agree(found), `${name} ${where} ${JSON.stringify(found)}`);
  }

  // And on the rule: with it taken out of what the family tells the check, the build still refuses alone.
  withoutRule(model, /which it cannot draw/, () => {
    assert.equal(agree(verdicts(withExtraEntry(name, long))), false, name);
  });

}

test('an activity subscreen entry\'s label its screen cannot draw is listed at the subscreen and refused naming it, on the Harmony One and the Harmony 650, where one on the activity\'s screen is listed at the activity', () => {
  subscreenLabelReported('one-test', 'Harmony One');
  subscreenLabelReported('h650-test', 'Harmony 650');
});

test('an activity subscreen entry\'s label its screen cannot draw is listed at the subscreen and refused naming it on the Harmony 600, 665 and 700 too',
     slow(), () => {
  subscreenLabelReported('h600-five', 'Harmony 600 EMEA');
  subscreenLabelReported('h665-test', 'Harmony 665');
  subscreenLabelReported('h700-test-bright', 'Harmony 700');
});

/**
 * A reference whose first device is named `device` and whose first activity's first command entry is shown as `label`,
 * by the toolkit's own changes, so every place naming the device follows it.
 */
function accented(name: string, label: string, device = 'T\u00e9l\u00e9'): Recipe {

  let document = recipe.open(written(name));
  document = recipe.setDevice(document, document.devices[0]!.id!, { name: device }).document;
  const activity = document.activities[0]!;
  const idOf = (named: string): string => document.devices.find((one) => one.name === named)!.id!;
  const first = (activity.screen ?? []).findIndex((item) => 'device' in item);
  // The activity's own command entries, as `setScreen` takes them, the first given `label`.
  const items = (activity.screen ?? []).flatMap((item, at) => {
    if (!('command' in item)) return [];
    const entry = { device: idOf(item.device), command: item.command };
    return [at === first ? { ...entry, label } : entry];
  });

  return recipe.setScreen(document, { activity: activity.id! }, items).document;

}

test('an activity screen entry\'s label with a letter our face does not hold is listed and refused alike on the Harmony One and the Harmony 650, and one with letters it holds is passed and built',
     slow(), () => {
  for (const [name, model] of [['one-test', 'Harmony One'], ['h650-test', 'Harmony 650']] as const) {
    // W with a circumflex is one of the letters Oxanium lacks, so no font of ours spells it.
    const found = verdicts(accented(name, '\u0174ow'));
    assert.ok(agree(found), `${name} ${JSON.stringify(found)}`);
    assert.equal(found.refusal, 'activity TV kijken\'s screen shows KPN\'s Teletext as \'\u0174ow\', which it cannot draw: the letters its screens draw hold no \'\u0174\'', name);
    // The control on the document: a label of Czech letters and a device named with French ones are drawn and taken.
    // Both are in each remote's shared document of names, a screen entry of TV kijken's shown as Žlutá and the home
    // theatre named Stéréo.
    const drawn = sharedJudged(name === 'h650-test' ? 'h650-names' : 'one-names');
    assert.deepEqual(drawn.verdicts, { errors: [], refusal: undefined }, name);
    const labels = drawn.document.activities[0]!.screen!.flatMap((item) => ('label' in item ? [item.label] : []));
    assert.ok(labels.includes('\u017dlut\u00e1'), `${name} ${JSON.stringify(labels)}`);
    // The name the build writes reads back as written, in the name tree, `nameBytes`.
    assert.ok(devices(configurationOf(drawn.built)).some((one) => one.name === 'St\u00e9r\u00e9o'), name);
    // And on the rule: with it taken out of what the family tells the check, the build still refuses alone.
    withoutRule(model, /which it cannot draw/, () => {
      assert.equal(agree(verdicts(accented(name, '\u0174ow'))), false, name);
    });
  }
});

/**
 * A reference whose Switch's own page draws `text` as `form` says: the label of the one entry of a screen stated for
 * it, `label`; the name of the command that entry runs, `command`, a command carried beside its others with the code of
 * its first; or, with no screen stated, the name of such a command the catalogue's layout puts on its page, `defaulted`.
 */
function onDevicePage(name: string, form: 'label' | 'command' | 'defaulted', text: string): Recipe {

  const json = written(name);
  const devicesWritten = json.devices.map((one) => {
    if (one.name !== 'Switch') return one;
    if (form === 'label') return { ...one, screen: [{ device: 'Switch', command: 'Input1', label: text }] };

    const definition = one.definition!;
    const carried = {
      ...one,
      definition: { ...definition, commands: [...definition.commands, { name: text, keycode: definition.commands[0]!.keycode }] },
    };

    return form === 'command' ? { ...carried, screen: [{ device: 'Switch', command: text }] } : carried;
  });

  return recipe.open({ ...json, devices: devicesWritten });

}

/** The places `check` lists errors at, of one document. */
function errorPlaces(document: Recipe): unknown[] {
  return recipe
    .check(document)
    .filter((problem) => problem.severity === 'error')
    .map((problem) => problem.place);
}

test('a label of a device\'s own page holding a letter our faces do not draw, stated, by its command\'s name or laid out from the catalogue, is listed at its place and refused alike on the Harmony One and the Harmony 650, naming the letter', () => {
  // W with a circumflex is one of the letters Oxanium lacks. Before this was judged, the Harmony One's build refused it
  // in the middle of composing in terms of a font number and the Harmony 650's drew the label without the letter, and
  // neither was listed by the check.
  const lacking = 'the letters its screens draw hold no \'\u0174\'';
  const cases = [
    ['label', { kind: 'screen-item', owner: { device: 'd6' }, item: 0 }, `device Switch's screen shows Input1 as '\u0174ow', which it cannot draw: ${lacking}`],
    ['command', { kind: 'screen-item', owner: { device: 'd6' }, item: 0 }, `device Switch's screen shows \u0174ow, whose label it cannot draw: ${lacking}`],
    ['defaulted', { kind: 'command', device: 'd6', command: '\u0174ow' }, `device Switch's screen shows its command \u0174ow, whose name it cannot draw: ${lacking}`],
  ] as const;
  for (const [name, model] of [['one-test', 'Harmony One'], ['h650-test', 'Harmony 650']] as const) {
    for (const [form, place, message] of cases) {
      const document = onDevicePage(name, form, '\u0174ow');
      const found = verdicts(document);
      assert.deepEqual(found, { errors: [message], refusal: message }, `${name} ${form}`);
      assert.deepEqual(errorPlaces(document), [place], `${name} ${form}`);
      // The control on the rule: taken out of what the family tells the check, the check is silent and the build
      // refuses alone.
      withoutRule(model, /screen shows .*cannot draw: the letters its screens draw/, () => {
        assert.equal(agree(verdicts(document)), false, `${name} ${form}`);
      });
    }
    // The control on the document: a label of Czech letters our faces draw is listed by none of the three forms. That
    // such a label is built and drawn is the spread of letters over every kind of text below.
    for (const [form] of cases) {
      assert.deepEqual(errorPlaces(onDevicePage(name, form, '\u017dlu\u0165')), [], `${name} ${form}`);
    }
  }
});

test('a label of a Harmony One device\'s own page its pads cannot draw, of more lines than a pad holds or with a double space, is listed at its place and refused alike in all three forms, and the Harmony 650, whose pages cut a label short, lists neither', () => {
  // The One lays a device page's label out on a pad as it lays out an activity screen's, `oneLabelLines`, which refuses
  // both; before this was judged the build refused them in the middle of composing and the check listed nothing.
  const places = {
    label: { kind: 'screen-item', owner: { device: 'd6' }, item: 0 },
    command: { kind: 'screen-item', owner: { device: 'd6' }, item: 0 },
    defaulted: { kind: 'command', device: 'd6', command: '' },
  } as const;
  for (const text of ['Aaaa Bbbb Cccc Dddd Eeee Ffff Gggg Hhhh Iiii Jjjj', 'Aaaa  Bbbb']) {
    for (const form of ['label', 'command', 'defaulted'] as const) {
      const document = onDevicePage('one-test', form, text);
      const found = verdicts(document);
      assert.ok(agree(found), `${form} ${text} ${JSON.stringify(found)}`);
      assert.match(found.refusal ?? '', /^device Switch's screen shows .*cannot draw: '.*'(: a label with a leading| takes \d+ lines)/, `${form} ${text}`);
      const place = form === 'defaulted' ? { ...places.defaulted, command: text } : places[form];
      assert.deepEqual(errorPlaces(document), [place], `${form} ${text}`);
      // The control on the rule: taken out of what the family tells the check, the check is silent and the build
      // refuses alone.
      withoutRule('Harmony One', /^device Switch's screen shows/, () => {
        assert.equal(agree(verdicts(document)), false, `${form} ${text}`);
      });
      // The Harmony 650's page cuts a label too wide for its corner short with `..`, the build's way with it, and
      // lists nothing.
      assert.deepEqual(errorPlaces(onDevicePage('h650-test', form, text)), [], `${form} ${text}`);
    }
  }
});

test('a device\'s name and an activity\'s name the build cannot draw, for a letter our faces do not draw, are listed and refused alike in the same words on the Harmony One and the Harmony 650, and one only too wide is passed and built alike', () => {
  // Before the build judged every name first, it met a device's name, and on the Harmony One an activity's, in
  // whichever builder drew it first, in that builder's words: on the One a device's name lacking a letter in another
  // font than the one the check named. A name only too wide for a place is cut short by the build, so the check lists
  // nothing for it and the build takes it.
  const named = (name: string, owner: 'device' | 'activity', text: string): Recipe => {
    const document = recipe.open(written(name));
    return owner === 'device'
      ? recipe.setDevice(document, document.devices[0]!.id!, { name: text }).document
      : recipe.setActivity(document, document.activities[0]!.id!, { name: text }).document;
  };
  for (const [name, model] of [['one-test', 'Harmony One'], ['h650-test', 'Harmony 650']] as const) {
    for (const owner of ['device', 'activity'] as const) {
      const lacking = verdicts(named(name, owner, '\u0174ow'));
      assert.deepEqual(lacking, {
        errors: [`the build cannot draw the ${owner} \u0174ow's name: the letters its screens draw hold no '\u0174'`],
        refusal: `the build cannot draw the ${owner} \u0174ow's name: the letters its screens draw hold no '\u0174'`,
      }, `${name} ${owner}`);
      // Only too wide: each remote's shared document of names, whose television is named Television on the Harmony
      // 650 and Woonkamertelevisie beneden on the Harmony One, and whose films activity Films in de woonkamer boven,
      // each built cut short and reported.
      const television = name === 'h650-test' ? 'Television' : 'Woonkamertelevisie beneden';
      const wide = owner === 'device' ? television : 'Films in de woonkamer boven';
      const shared = sharedJudged(name === 'h650-test' ? 'h650-names' : 'one-names');
      assert.deepEqual(shared.verdicts, { errors: [], refusal: undefined }, `${name} ${owner}`);
      assert.ok(shared.built.cutNames.some((one) => one.owner === owner && one.name === wide), `${name} ${owner}`);
      // The control on the rule: with the family's judgement of names taken off, the check is silent and the build
      // still refuses, by the same judgement it asks itself.
      withoutNameRefusal(model, () => {
        assert.equal(agree(verdicts(named(name, owner, '\u0174ow'))), false, `${name} ${owner}`);
      });
    }
  }
});

test('a document holding more letters beyond ASCII than a configuration has codes for is listed and refused alike on the Harmony One and the Harmony 650, and built on the Harmony 350, which draws none', () => {
  // 33 letters beyond ASCII over the first devices' names, one past the 32 codes printable ASCII leaves of seven bits.
  const names = ['\u00c0\u00c1\u00c2\u00c3\u00c4\u00c5', '\u00c6\u00c7\u00c8\u00c9\u00ca\u00cb', '\u00cc\u00cd\u00ce\u00cf\u00d1',
    '\u00d2\u00d3\u00d4\u00d5\u00d6\u00d8', '\u00d9\u00da\u00db\u00dc\u00dd\u00de', '\u00e0\u00e1\u00e2\u00e3'];
  const lettered = (name: string, count: number): Recipe => {
    let document = recipe.open(written(name));
    const all = names.join('').slice(0, count);
    // Six letters a name, as many names as the letters take.
    for (let k = 0; k * 6 < all.length; k += 1) {
      document = recipe.setDevice(document, document.devices[k]!.id!, { name: all.slice(k * 6, k * 6 + 6) }).document;
    }
    return document;
  };
  for (const [name, model] of [['one-test', 'Harmony One'], ['h650-test', 'Harmony 650']] as const) {
    const found = verdicts(lettered(name, 33));
    assert.ok(agree(found), `${name} ${JSON.stringify(found)}`);
    assert.match(found.refusal ?? '', /^the names and labels its screens draw hold 33 letters beyond ASCII, .*, and a configuration spells at most 32$/, name);
    // The control on the rule: taken out of what the family tells the check, the check is silent and the build refuses.
    withoutRule(model, /letters beyond ASCII/, () => {
      assert.equal(agree(verdicts(lettered(name, 33))), false, name);
    });
  }
  // The Harmony 350 draws no text, so its build keeps every name as written, and the Harmony Touch draws its own, so its
  // documents keep them too: no limit on letters applies to either.
  assert.deepEqual(verdicts(lettered('h350-test', 33)), { errors: [], refusal: undefined });
  assert.deepEqual(verdicts(lettered('touch-test', 33)), { errors: [], refusal: undefined });
});

/**
 * Letters beyond ASCII our faces draw, Latin-1's capitals and four small letters, none two a Harmony 600, 650 or 700
 * face draws alike: the texts a screen draws are given these. 33, one past the 32 codes printable ASCII leaves.
 */
const DRAWN_POOL = 'ÀÁÂÃÄÅÆÇÈÉËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝÞàáâãä';

/** Letters of Latin Extended-A our faces draw, none in `DRAWN_POOL`: the texts no screen draws are given these. */
const UNDRAWN_POOL = 'āăąćčďēėęěğģīįķĺļľłńņňōőœŕŗřśşšţťūůűųźżž';

/**
 * **A reference whose drawn texts hold `drawn` and whose undrawn texts hold `undrawn`**, each a run of letters beyond
 * ASCII. `drawn` is spread over every kind of text a screen family's build draws, four letters a text: the first
 * activity's name, the label of its first screen entry, the label of the Switch's own page, stated as its screen, the
 * name of the sequence on Plasma kijken's screen, and then the devices' names in turn. `undrawn` is spread over texts no
 * screen draws: the names of two of the Switch's commands its stated page leaves out, the name of an activity switched
 * off, and the document's description, which takes the rest.
 */
function spreadLetters(name: string, drawn: string, undrawn: string): Recipe {

  const chunks = (letters: string): string[] => letters.match(/.{1,4}/gu) ?? [];
  const toDraw = chunks(drawn);
  const notToDraw = chunks(undrawn);
  const json = written(name);
  const take = (from: string[]): string => from.shift() ?? '';

  // Texts no screen draws, set in the document as written: two of the Switch's commands, renamed, left off its page.
  const renamed = new Map([
    ['InputPrev', `Prev ${take(notToDraw)}`],
    ['InputNext', `Next ${take(notToDraw)}`],
  ]);
  const switchDevice = json.devices.find((one) => one.name === 'Switch')!;
  const commands = switchDevice.definition!.commands.map((one) => ({
    ...one,
    name: renamed.get(one.name) ?? one.name,
  }));

  // Texts a screen draws, set in the document as written: the Switch's own page, one entry under a label of its own, and
  // the name of Plasma kijken's sequence, which its screen shows.
  const pageLabel = take(toDraw);
  const sequenceName = take(toDraw);
  const devicesWritten = json.devices.map((one) => (one.name !== 'Switch' ? one : {
    ...one,
    definition: { ...one.definition!, commands },
    screen: [{ device: 'Switch', command: 'Input1', label: pageLabel }],
  }));
  const activitiesWritten = json.activities.map((one) => (one.name !== 'Plasma kijken' ? one : withSequenceNamed(one, sequenceName)));

  let document = recipe.open({
    ...json,
    devices: devicesWritten,
    activities: activitiesWritten,
  });

  // The first activity's name and its first command entry's label, by the toolkit's changes.
  const first = document.activities[0]!;
  const idOf = (named: string): string => document.devices.find((one) => one.name === named)!.id!;
  const at = (first.screen ?? []).findIndex((item) => 'device' in item);
  const entryLabel = take(toDraw);
  const items = (first.screen ?? []).flatMap((item, k) => {
    if (!('command' in item)) return [];
    const entry = { device: idOf(item.device), command: item.command };
    return [k === at ? { ...entry, label: entryLabel } : entry];
  });
  document = recipe.setScreen(document, { activity: first.id! }, items).document;
  document = recipe.setActivity(document, first.id!, { name: take(toDraw) }).document;

  // The devices' names, in turn, until the drawn letters are spent; the Switch keeps its name, which its page is
  // stated by above.
  for (const device of document.devices.filter((one) => one.name !== 'Switch')) {
    if (toDraw.length === 0) break;
    document = recipe.setDevice(document, device.id!, { name: take(toDraw) }).document;
  }

  assert.equal(toDraw.length, 0, `${name} has texts enough to draw ${drawn}`);

  // An activity switched off is drawn nowhere, so its name is undrawn; the description takes the rest.
  const off = document.activities.find((one) => one.name === 'Muziek')!;
  document = recipe.setActivity(document, off.id!, { name: `Off ${take(notToDraw)}` }).document;
  document = recipe.setActivity(document, off.id!, { enabled: false }).document;

  return { ...document, about: `Not drawn: ${notToDraw.join(' ')}` };

}

/** The letters beyond ASCII the screens of a built configuration draw, read back through its fonts. */
function lettersDrawnBy(built: Built | undefined): string[] {
  return lettersOf(screenStrings(configurationOf(built)).map((one) => one.text));
}

/** The letters of `run`, as `lettersOf` sorts them. */
const sorted = (run: string): string[] => lettersOf([run]);

test('a document whose undrawn texts hold more than 32 letters beyond ASCII is passed and built on the Harmony One and the Harmony 650, and its screens draw the drawn letters alone', slow(), () => {
  // Twenty drawn, one text of each kind a screen draws, and 36 undrawn, more than a configuration spells on their own.
  const drawn = DRAWN_POOL.slice(0, 20);
  const undrawn = UNDRAWN_POOL.slice(0, 36);
  for (const name of ['one-test', 'h650-test']) {
    const document = spreadLetters(name, drawn, undrawn);
    // The control on the premise: the document as a whole holds 56 letters beyond ASCII, which counted whole is past
    // the 32 a configuration spells.
    const everyText = JSON.stringify(document);
    assert.equal(lettersOf([everyText]).length, 56, name);
    // The count is over what the screens draw, the same rule for check and build.
    const family = chooseByModel(document.model).family;
    assert.ok(family.kind === 'compiled', name);
    const sources = { catalogue: carriedCatalogue(document), hardKeys: family.deviceModeKeys };
    assert.deepEqual(drawnLetters(document, sources), sorted(drawn), name);
    const found = judged(document);
    assert.deepEqual(found.verdicts, { errors: [], refusal: undefined }, name);
    // The closure: read back off the built configuration's screens, the letters drawn are the twenty, and none of the
    // 36 the build was not asked to draw.
    assert.deepEqual(lettersDrawnBy(found.built), sorted(drawn), name);
  }
});

test('a document whose drawn texts hold 33 letters beyond ASCII is listed and refused alike on the Harmony One and the Harmony 650, naming the 33 and none of its undrawn ones', () => {
  for (const name of ['one-test', 'h650-test']) {
    const found = verdicts(spreadLetters(name, DRAWN_POOL, UNDRAWN_POOL.slice(0, 12)));
    assert.ok(agree(found), `${name} ${JSON.stringify(found)}`);
    assert.equal(found.refusal, `the names and labels its screens draw hold 33 letters beyond ASCII, ${sorted(DRAWN_POOL).join(' ')}, and a configuration spells at most 32`, name);
  }
});

test('a document whose drawn texts hold exactly 32 letters beyond ASCII is passed and built on the Harmony One and the Harmony 650, its screens drawing all 32', slow(), () => {
  const drawn = DRAWN_POOL.slice(0, 32);
  for (const name of ['one-test', 'h650-test']) {
    const document = spreadLetters(name, drawn, UNDRAWN_POOL.slice(0, 12));
    const found = judged(document);
    assert.deepEqual(found.verdicts, { errors: [], refusal: undefined }, name);
    assert.deepEqual(lettersDrawnBy(found.built), sorted(drawn), name);
  }
});

test('two letters the Harmony 650\'s fonts draw alike, E with a circumflex and with a caron, are listed and refused alike by name, and the Harmony One, whose faces tell them apart, builds them', slow(), () => {
  const named = (name: string): Recipe => {
    let document = recipe.open(written(name));
    document = recipe.setDevice(document, document.devices[0]!.id!, { name: '\u00catre' }).document;
    return recipe.setDevice(document, document.devices[1]!.id!, { name: '\u011ava' }).document;
  };
  const found = verdicts(named('h650-test'));
  assert.ok(agree(found), JSON.stringify(found));
  assert.equal(found.refusal, 'the letters \u00ca \u011a are drawn alike in every font of a Harmony 650\'s configuration, so a screen cannot tell them apart: a document holds one letter of each such pair');
  // The control on the rule: taken out of what the family tells the check, the check is silent and the build refuses.
  withoutRule('Harmony 650', /drawn alike/, () => {
    assert.equal(agree(verdicts(named('h650-test'))), false);
  });
  // The Harmony One's faces give an accent rows enough to draw the two apart.
  assert.deepEqual(verdicts(named('one-test')), { errors: [], refusal: undefined });
});

test('a device name with an underscore is listed and refused alike on the Harmony 350, which draws no name, and an accented one is built', () => {
  const document = recipe.open(written('h350-test'));
  const named = (device: string): Recipe => recipe.setDevice(document, document.devices[0]!.id!, { name: device }).document;
  const refused = verdicts(named('Tele_Box'));
  assert.ok(agree(refused), JSON.stringify(refused));
  assert.match(refused.refusal ?? '', /a device's name holds no underscore/);
  // The control: the same device named with accents and none of the grammar's separators is built.
  assert.deepEqual(verdicts(named('T\u00e9l\u00e9')), { errors: [], refusal: undefined });
  assert.deepEqual(verdicts(named('\u0141\u00f3d\u017a')), { errors: [], refusal: undefined });
});

test('favourite channels are listed and refused alike where the build writes none, and built on the Harmony 350 and the Harmony Touch', () => {
  for (const [model, reference] of [['Harmony One', 'one-test'], ['Harmony 650', 'h650-test']] as const) {
    const json = written(reference);
    const stated: Recipe = {
      ...json,
      favourites: [{ device: json.devices[0]!.name, channels: ['1', '07'] }],
    };

    const found = verdicts(stated);
    assert.ok(agree(found), `${reference}: ${JSON.stringify(found)}`);
    assert.notEqual(found.refusal, undefined, reference);
    withoutRule(model, /favourite channel/, () => {
      assert.equal(agree(verdicts(stated)), false, `${reference} without the rule`);
    });
  }

  // The Harmony 350's reference states favourite channels for KPN, which its build writes.
  const h350 = verdicts(written('h350-test'));
  assert.deepEqual(h350, { errors: [], refusal: undefined });

  // The Harmony Touch's build writes the favourites of the LG TV, which Watch TV changes channels with and is marked to
  // show, given an account that names the household the remote asks for them by.
  const json = written('touch-test');
  const touch: Recipe = { ...json, favourites: [{ device: 'LG TV', channels: ['1', '07'] }] };
  assert.deepEqual(verdicts(touch, HOUSEHOLD), { errors: [], refusal: undefined });

  // A channel stated twice is listed and refused alike, and the control: without the rule the two part.
  const twice: Recipe = { ...json, favourites: [{ device: 'LG TV', channels: ['1', '1'] }] };
  const found = verdicts(twice, HOUSEHOLD);
  assert.ok(agree(found), JSON.stringify(found));
  assert.equal(found.refusal, 'the favourite channel 1 of LG TV is stated twice, which the remote\'s screens refuse');
  withoutRule('Harmony Touch', /stated twice/, () => {
    assert.equal(agree(verdicts(twice, HOUSEHOLD)), false);
  });
});

/**
 * The Harmony 350's reference with its favourite channels stated otherwise, `favourites`, as a person or a takeover
 * would state them: what the build cannot send is listed by the check and refused by the build in the same words, each
 * at the favourites of the device it concerns.
 */
function withFavourites(favourites: NonNullable<Recipe['favourites']>): Recipe {
  // Of version 2, which a named channel is, as `recipe.open` makes every document it opens. A device given favourite
  // channels gives up its favourite keys in its own map, where they would go, as `recipe.setFavourites` takes them out,
  // so what is judged is the channels alone.
  const document = written('h350-test');
  const given = new Set(favourites.map((one) => one.device));
  const devices = document.devices.map((one) => (given.has(one.name)
    ? { ...one, keys: (one.keys ?? []).filter((key) => !key.key.startsWith('Favorite')) }
    : one));
  return { ...document, devices, version: 2, favourites };
}

test('on the Harmony 350, favourite channels the build cannot send are listed and refused alike: a channel of 0, with a dot or past 65535, a device without every digit, a television whose own map lays its Home on the fifth favourite key, and a second device', () => {
  const cases: readonly (readonly [NonNullable<Recipe['favourites']>, RegExp, string])[] = [
    [[{ device: 'KPN', channels: ['1', '0'] }], /^KPN's favourite channels: favourite 2, channel 0: a favourite channel of 0 is in no compile read/, 'of 0'],
    [[{ device: 'KPN', channels: ['1.5'] }], /^KPN's favourite channels: favourite 1, channel 1\.5: a favourite channel is decimal digits/, 'decimal digits'],
    [[{ device: 'KPN', channels: ['70000'] }], /^KPN's favourite channels: favourite 1, channel 70000: a favourite channel past 65535 does not fit the load/, 'does not fit'],
    [[{ device: 'Switch', channels: ['1'] }], /^Switch's favourite channels: Ligawo 3090063 states no command for the digits 0, 4, 5, 6, 7, 8, 9$/, 'states no command'],
    [[{ device: 'LG TV', channels: ['1', '2', '3', '4', '5'] }], /^LG TV's favourite channels: the device's map binds 1 favourite key\(s\) already/, 'binds'],
    [[{ device: 'KPN', channels: ['1'] }, { device: 'Denon', channels: ['2'] }], /^Denon's favourite channels: KPN holds favourite channels already/, 'holds favourite channels already'],
  ];

  for (const [favourites, words, rule] of cases) {
    const stated = withFavourites(favourites);
    const found = verdicts(stated);
    assert.ok(agree(found), JSON.stringify(found));
    assert.match(found.refusal ?? '', words);
    // The control: the one rule taken out of what the family tells the check, the check passes what the build refuses.
    withoutRule('Harmony 350', new RegExp(rule), () => {
      assert.equal(agree(verdicts(stated)), false, `without ${rule}`);
    });
  }

  // A channel's refusal is at that channel of the device's favourites.
  const document = recipe.open(withFavourites([{ device: 'KPN', channels: ['1', '0'] }]));
  const kpn = document.devices.find((one) => one.name === 'KPN')!.id!;
  const places = recipe.check(document).filter((one) => one.severity === 'error').map((one) => one.place);
  assert.deepEqual(places, [{ kind: 'favourite', device: kpn, favourite: 1 }]);

  // And what the build sends is built: four channels on the Denon, a receiver with every digit, and a channel spelled
  // digit by digit on the KPN, each alone.
  assert.deepEqual(verdicts(withFavourites([{ device: 'Denon', channels: ['1', '2', '3', '4'] }])), { errors: [], refusal: undefined });
  assert.deepEqual(verdicts(withFavourites([{ device: 'KPN', channels: ['007', { channel: '12', name: 'News' }] }])), { errors: [], refusal: undefined });
});

/**
 * The Harmony 350's reference as a document for the Harmony 300, the European printing, skin 79, the name the
 * registry gives that skin: the same devices on the same keys and the same favourite channels, and each device's own
 * map without the keys the 300 lacks.
 */
function forHarmony300(json: Recipe): Recipe {

  // The keys the European printing has; a key of the 350's alone, its fifth favourite key and its DVR key among them,
  // is taken out of every map, as moving a document to another model leaves out a key that model lacks.
  const model = {
    name: 'Harmony 300',
    skin: 79,
  };
  const words = new Set(recipe.keyNames(recipe.create(model)).map((one) => one.key));
  const devices = json.devices.map((one) => ({ ...one, keys: (one.keys ?? []).filter((key) => words.has(key.key)) }));

  return {
    ...json,
    model,
    devices,
  };

}

/** `document` with the devices named removed one after another, as a person removes them. */
function removedInTurn(document: Recipe, names: readonly string[]): Recipe {

  let after = recipe.open(document);
  for (const name of names) {
    const device = after.devices.find((one) => one.name === name);
    assert.ok(device !== undefined, `the document holds ${name}`);
    after = recipe.remove(after, { device: device.id! }).document;
  }

  return after;

}

/** The four favourite channels the European Harmony 300's keypad has keys for, of the reference's five on the KPN. */
const FOUR_FAVOURITES = [{ device: 'KPN', channels: ['1', '2', '3', '666'] }];

/** Each device a document's build holds, by its name in the configuration, with the infrared group it took. */
function groupsBuilt(document: Recipe): Record<string, number | undefined> {

  const built = buildFromRecipe(recipe.open(document), { builtAt: BUILT_AT, account: ACCOUNT });
  assert.equal(built.kind, 'configuration');
  if (built.kind !== 'configuration') return {};

  return Object.fromEntries(devices(parse(built.bytes))
    .filter((one) => one.name !== undefined)
    .map((one) => [one.name!, one.group]));

}

test('the Harmony 350\'s test setup for a Harmony 300 builds, televisions and long presses included, and its fifth favourite channel, which the European keypad has no key for, is listed and refused alike', () => {
  const as300 = forHarmony300(written('h350-test'));
  const found = verdicts(as300);
  assert.ok(agree(found), JSON.stringify(found));
  assert.equal(found.refusal, 'KPN\'s favourite channels: the keypad of skin 79 has 4 favourite keys, one channel each, and 5 channels are given');

  // With the four channels it has keys for, it builds: every device in the group its key and press give it, the long
  // presses in groups 4 to 7, the two televisions among them.
  const four: Recipe = { ...as300, favourites: FOUR_FAVOURITES };
  assert.deepEqual(verdicts(four), { errors: [], refusal: undefined });
  assert.deepEqual(groupsBuilt(four), {
    LG_TV: 0, Plasma: 1, Denon: 2, KPN: 3, Knoll: 4, Kodi: 5, Switch: 6, Sony_HT: 7,
  });

  withoutRule('Harmony 300', /favourite keys/, () => {
    assert.equal(agree(verdicts(as300)), false);
  });
});

test('the Harmony 350\'s test setup for a Harmony 300 with four devices removed builds the four left, the Switch and the Sony HT on their long presses', () => {
  // The path a person takes: the two televisions removed, which leaves the Kodi and the Knoll alone on their keys and
  // is listed so, beside the fifth favourite channel; and those two removed as well, which leaves the favourite alone.
  const twoGone = removedInTurn(forHarmony300(written('h350-test')), ['LG TV', 'Plasma']);
  assert.ok(agree(verdicts(twoGone), 3), JSON.stringify(verdicts(twoGone)));
  const fourGone = removedInTurn(twoGone, ['Kodi', 'Knoll']);
  assert.deepEqual(fourGone.devices.map((one) => one.name), ['Denon', 'KPN', 'Switch', 'Sony HT']);
  const found = verdicts(fourGone);
  assert.ok(agree(found), JSON.stringify(found));
  assert.match(found.refusal ?? '', /^KPN's favourite channels: /);

  const four: Recipe = { ...fourGone, favourites: FOUR_FAVOURITES };
  assert.deepEqual(verdicts(four), { errors: [], refusal: undefined });
  assert.deepEqual(groupsBuilt(four), { Denon: 2, KPN: 3, Switch: 6, Sony_HT: 7 });
});

/**
 * A reference setup with a sequence of its first activity's on that activity's Info key: `sends` of the set top box's
 * commands and then `pauses` pauses of `tenths` each. The activity switches three devices on, so each pause is three
 * instructions in the remote's action queue, one per device.
 */
function withSequence(
  name: string,
  shape: { readonly sends: number; readonly pauses: number; readonly tenths: number },
): { readonly document: Recipe; readonly sequence: string } {

  // The setup cut to its first activity and the three devices it switches on: the queue is one activity's, so the
  // other four and their devices only make each build longer.
  const whole = written(name);
  let document = recipe.open(referenceCutTo(whole, [whole.activities[0]!.name]));
  const activity = document.activities[0]!;
  const kpn = document.devices.find((one) => one.name === 'KPN')!.id!;
  assert.equal(activity.devices.length, 3);

  const steps = [
    ...['1', '2', '3', '4', '5'].slice(0, shape.sends).map((command) => ({ device: kpn, command })),
    ...Array.from({ length: shape.pauses }, () => ({ pause: shape.tenths })),
  ];
  document = recipe.addSequence(document, activity.id!, { name: 'Long', steps }).document;
  const sequence = recipe.sequences(document).find((one) => one.name === 'Long')!.id;
  document = recipe.setKey(
    document,
    { owner: { activity: activity.id! }, key: 'Info' },
    { sequence },
  ).document;

  return { document, sequence };

}

/**
 * `run` with the model of a sequence's lists taken off the family's sends for `model`, `SendShape.sequenceSendLists`,
 * put back afterwards: the check and the build from a document then judge no sequence, and only the composer's own
 * rails, `sequenceBody` and `assertQueueFits`, are left to refuse one.
 */
function withoutSequenceModel<T>(model: string, run: () => T): T {
  const family = chooseByModel({ name: model }).family;
  assert.ok(family.kind === 'compiled', `${model}'s family is compiled`);
  const sends = family.sends;
  const kept: unknown = Reflect.get(sends, 'sequenceSendLists');
  assert.ok(kept !== undefined, `${model}'s family states sequenceSendLists`);
  assert.ok(Reflect.set(sends, 'sequenceSendLists', undefined), `${model}'s sends let sequenceSendLists be taken off`);
  try {
    return run();
  } finally {
    Reflect.set(sends, 'sequenceSendLists', kept);
  }
}

/**
 * At the action queue's size, by family: a send of the Harmony One calls one list of two instructions, and one of the
 * Harmony 600, 650 and 700 a chain of four lists whose deepest holds four at once with the two it returns to, so with
 * twelve pauses on three devices the One takes three sends and the 650 one before the queue is full.
 */
const AT_THE_LIMIT = [
  { name: 'one-test', model: 'Harmony One', sends: 3 },
  { name: 'h650-test', model: 'Harmony 650', sends: 1 },
] as const;

for (const at of AT_THE_LIMIT) {
  test(`${at.name}: a sequence at the action queue's size, with pauses of the longest a pause waits, is one the check passes and the build takes, and its list fills the queue exactly`, () => {
    const { document } = withSequence(at.name, { sends: at.sends, pauses: 12, tenths: 255 });
    assert.deepEqual(recipe.check(document), []);

    // Read off the configuration the build gave, by the queue's own model over its lists: the deepest of them is the
    // sequence's, at the queue's size and not above it.
    const built = buildFromRecipe(document, { builtAt: BUILT_AT, account: ACCOUNT });
    assert.equal(built.kind, 'configuration');
    const worst = worstQueueRun(parse((built as { bytes: Uint8Array }).bytes));
    assert.equal(worst?.peak, ACTION_QUEUE_INSTRUCTIONS);
  });

  test(`${at.name}: a sequence one send over the action queue's size, and one pausing a tenth longer than a pause waits, are each listed at their place and refused by the build in the same words`, () => {

    const over = withSequence(at.name, { sends: at.sends + 1, pauses: 12, tenths: 10 });
    const listed = recipe.check(over.document);
    assert.deepEqual(listed.map((one) => [one.severity, one.code, one.place]), [
      ['error', 'over-limit', { kind: 'sequence', sequence: over.sequence }],
    ]);
    assert.equal(
      listed[0]!.message,
      `activity TV kijken's sequence Long holds 41 instructions in a ${at.model}'s action queue at once, which holds 40, `
        + 'so the remote would drop the rest: each pause takes one for every device of the activity',
    );
    const refusedOver = verdicts(over.document);
    assert.ok(agree(refusedOver), JSON.stringify(refusedOver));

    // The first pause, the step after the sends, counted from 0.
    const long = withSequence(at.name, { sends: 1, pauses: 1, tenths: 256 });
    const said = recipe.check(long.document);
    assert.deepEqual(said.map((one) => [one.severity, one.code, one.place]), [
      ['error', 'over-limit', { kind: 'sequence-step', sequence: long.sequence, step: 1 }],
    ]);
    assert.equal(
      said[0]!.message,
      `activity TV kijken's sequence Long pauses for 256 tenths of a second at step 2, and one pause on a ${at.model} `
        + 'waits at most 255 tenths, so a longer wait is two pauses',
    );
    const refusedLong = verdicts(long.document);
    assert.ok(agree(refusedLong), JSON.stringify(refusedLong));

  });
}

test('the reference\'s Radio sequence, its screen entry\'s, pausing longer than a pause waits, is listed at its step and refused by the build', () => {

  // The last activity's Radio sequence, which its screen shows: KPN's 1 and 2 with a pause of two seconds between them,
  // the pause made thirty.
  const json = written('one-test');
  const activities = json.activities.map((activity) => ({
    ...activity,
    sequences: activity.sequences?.map((one) => ({
      ...one,
      steps: one.steps.map((step) => ('pause' in step ? { pause: 300 } : step)),
    })),
  }));
  const document = recipe.open({ ...json, activities });
  const radio = document.activities[4]!.sequences![0]!;

  const listed = recipe.check(document);
  assert.deepEqual(listed.map((one) => [one.code, one.place]), [
    ['over-limit', { kind: 'sequence-step', sequence: radio.id!, step: 1 }],
  ]);
  const refused = verdicts(document);
  assert.ok(agree(refused), JSON.stringify(refused));

});

test('the control: with the model of a sequence\'s lists taken off the Harmony 650\'s family, the check passes both sequences and the composer\'s own rails still refuse them', () => {
  const over = withSequence('h650-test', { sends: 2, pauses: 12, tenths: 10 }).document;
  const long = withSequence('h650-test', { sends: 1, pauses: 1, tenths: 256 }).document;

  withoutSequenceModel('Harmony 650', () => {
    const queue = verdicts(over);
    assert.deepEqual(queue.errors, []);
    assert.match(queue.refusal ?? '', /the sequence Long: 1 action list\(s\) do not fit the 40 instruction queue: list \d+ peaks at 41$/);
    assert.equal(agree(queue), false);

    const pause = verdicts(long);
    assert.deepEqual(pause.errors, []);
    assert.match(pause.refusal ?? '', /a pause is 1 to 255 tenths of a second, not 256$/);
    assert.equal(agree(pause), false);
  });
});

test('a step sending to a device its activity does not use is listed and refused alike, in the same words, on the Harmony Touch, and listed on the Harmony 350, whose build stops on a step as not built first', () => {

  // On the Harmony Touch: Watch TV, which switches on the LG TV and the Denon, given the Blu-ray's Stop at its start, and
  // Watch a Blu-ray's sequence given a last step sending to the KPN box, which that activity does not use either.
  const touch = written('touch-test');
  const kpn = recipe.commands(recipe.open(touch), 'd5')[0]!.name;
  const outside: Recipe = {
    ...touch,
    activities: touch.activities.map((one): RecipeActivity => {
      if (one.name === 'Watch TV') return { ...one, start: [{ device: 'Blu-ray', command: 'Stop' }] };
      if (one.name !== 'Watch a Blu-ray') return one;
      return {
        ...one,
        sequences: one.sequences!.map((sequence) => ({ ...sequence, steps: [...sequence.steps, { device: 'KPN', command: kpn }] })),
      };
    }),
  };
  const found = verdicts(outside);
  assert.deepEqual(found.errors, [
    'activity Watch TV\'s start step 1 sends to Blu-ray, which is not one of the activity\'s devices, and on a Harmony '
      + 'Touch a step sends only to a device of its own activity',
    'activity Watch a Blu-ray\'s sequence Test Sequence\'s step 4 sends to KPN, which is not one of the activity\'s '
      + 'devices, and on a Harmony Touch a step sends only to a device of its own activity',
  ]);
  assert.ok(agree(found, 2), JSON.stringify(found));
  // Each listed where it is: the start's step at its activity, the sequence's at its step.
  const places = recipe
    .check(recipe.open(outside))
    .filter((one) => one.code === 'not-on-this-model')
    .map((one) => one.place.kind);
  assert.deepEqual(places, ['activity', 'sequence-step']);

  // The control: with the rule taken out of what the family tells the check, the check passes it and the build still
  // refuses it.
  withoutRule('Harmony Touch', /a step sends only to a device of its own activity/, () => {
    assert.equal(agree(verdicts(outside), 2), false);
  });

  // On the Harmony 350: TV kijken, which switches on the LG TV, the box and the Denon, given the Kodi's Stop at its
  // start. The check lists it in the same sentence beside the step not built yet, and the build stops on that first,
  // since no build of this family composes a step. Steps are of version 2, which the reference is written in before.
  const h350: Recipe = { ...written('h350-test'), version: 2 };
  const stepped: Recipe = {
    ...h350,
    activities: h350.activities.map((one): RecipeActivity => ({ ...one, start: [{ device: 'Kodi', command: 'Stop' }] })),
  };
  const listed = recipe
    .check(recipe.open(stepped))
    .filter((one) => one.code === 'not-on-this-model')
    .map((one) => one.message);
  assert.deepEqual(listed, [
    'activity TV kijken\'s start step 1 sends to Kodi, which is not one of the activity\'s devices, and on a Harmony '
      + '350 a step sends only to a device of its own activity',
  ]);
  assert.throws(
    () => buildFromRecipe(recipe.open(stepped), { builtAt: BUILT_AT }),
    (error: unknown) => error instanceof NotBuiltError && /steps at its start/.test(error.message),
  );
  // The control: a step to one of its own devices is not listed for this rule.
  const own: Recipe = {
    ...h350,
    activities: h350.activities.map((one): RecipeActivity => ({ ...one, start: [{ device: 'KPN', command: '7' }] })),
  };
  assert.deepEqual(recipe.check(recipe.open(own)).filter((one) => one.code === 'not-on-this-model'), []);

});

/**
 * The Harmony 650 test setup with `device`'s input `input` switched by a command taught off its original remote, as a
 * person states it through the toolkit: the code taught first, then the device's list of inputs stated again with that
 * one input sending it.
 */
function withTaughtInput(device: string, input: string): Recipe {

  const document = recipe.open(written('h650-test'));
  const id = document.devices.find((one) => one.name === device)!.id!;
  const code = recipe.codeOfCapture({
    carrierHz: 38000,
    durations: [9000, 4500, 560, 600, 560, 1690, 560],
    cutInAFlash: false,
  });
  const taught = recipe.setDeviceCommand(document, id, 'Taught input', { code }).document;
  const record = taught.devices.find((one) => one.id === id)!.definition!.record;
  const list = (deviceDriving(record).inputs?.list ?? []).map((one): DeviceInput => (one.name === input
    ? { ...one, commands: [{ kind: 'send', command: 'Taught input' }] }
    : one));

  return recipe.setDevice(taught, id, { inputs: { list } }).document;

}

test('a taught command given to one input of a device whose inputs step is listed and refused alike, in the input plan\'s words, and one given to a device whose inputs each send a command is passed', () => {

  // The Sony HT steps through its inputs with Function, so an input of its own command is a shape the input plan
  // refuses: the check lists it once, at the device, and the build refuses it in the same words before composing.
  const stepped = verdicts(withTaughtInput('Sony HT', 'Audio 2'));
  assert.deepEqual(stepped.errors, [
    'the device Sony HT\'s inputs cannot be built: the inputs both step and state commands, which no compile shows',
  ]);
  assert.ok(agree(stepped), JSON.stringify(stepped));

  // The LG TV states a command per input, so its HDMI 1 switched by the taught code is a list the plan takes.
  const listed = recipe
    .check(recipe.open(withTaughtInput('LG TV', 'HDMI 1')))
    .filter((problem) => problem.severity === 'error');
  assert.deepEqual(listed, []);

  // The control: without the rule the check passes the Sony HT's, and the build still refuses it, while composing.
  withoutRule('Harmony 650', /both step and state commands/, () => {
    assert.equal(agree(verdicts(withTaughtInput('Sony HT', 'Audio 2'))), false);
  });

});
