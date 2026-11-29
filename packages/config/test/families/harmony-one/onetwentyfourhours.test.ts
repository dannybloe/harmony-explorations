/**
 * **A Harmony One on a twenty four hour clock**, R47: the setting `TwelveHourClock`, Logitech's name for the same
 * choice on a Harmony Touch, true by default as every English compile of theirs, false as their two European compiles
 * of skin 59.
 *
 * **What differs on Logitech's European compiles**, read off the factory one, `one_config_unprogrammed`: the strip
 * along the top draws the hour as "00:" to "23:", which the clock header's description already reads as `hours`; Date
 * and Time's Hour picker offers "00" to "23" on four pages and its entering list does not move the hour by twelve; a
 * minute sets the clock with `07 FFF9` and enters Options, as AM and PM do on a twelve hour clock; and there is no Time
 * of Day picker, nor the hit page of two buttons it names. The minute's call and the hour's rollover in the clock are
 * the same on both, which the clock header's build holds.
 *
 * **What is claimed.**
 *
 * * **The template of the twenty four hour form is Logitech's**: the European factory compile's fixed screens, twenty two
 *   and the two a leap year brings, rebuild byte for byte from a description through it, which the twelve hour form
 *   refused for the Time of Day picker it does not hold.
 * * **A document stating false builds that form**: the Hour picker's twenty four hours, the minute's list setting the
 *   clock and entering Options, no Time of Day picker, and a clock header drawing twenty four hours; the setting reads
 *   back off the build and a takeover states it again.
 * * **Not stated, the twelve hour clock**, which the references hold byte for byte.
 * * **A model with no such setting says so**: a Harmony 650, whose screen shows no clock, refuses it.
 *
 * **The control**: Logitech's English compile reads as a twelve hour clock, so the reader does not answer twenty four
 * for every configuration.
 *
 * **Not read**: the programmed European compile, `one_config`, whose Options does not read with these templates, the
 * binding of a page of its Options naming no list.
 *
 * **Which models**: the Harmony One, arch 12, the only model in the family whose screen shows the time.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { require_, skipUnless } from '@freeharmony-sdk/lab';

import '../../../src/support/resources.node.ts';
import {
  beginTakeover, buildFromRecipe, finishTakeover, parse, payloadOf, recipe,
  type Container, type Recipe,
} from '../../../src/node.ts';
import { takeApart } from '../../../src/build.ts';
import { characterMap, decode, modeRecords, screenProgram } from '../../../src/internal.ts';
import { textGlyphs } from '../../../src/shared/spelling.ts';
import {
  checkOneFixedScreens, oneFixedClockHours, oneFixedScreenModes, oneFixedScreenNames,
} from '../../../src/families/harmony-one/fixedscreens.ts';
import { describeOneClockHeader } from '../../../src/families/harmony-one/clockheader.ts';
import { oneConfigurationSettings } from '../../../src/families/harmony-one/settings.ts';

/** A reference document, opened. */
function reference(name: string): Recipe {
  return recipe.open(JSON.parse(readFileSync(new URL(`../../references/${name}.json`, import.meta.url), 'utf8')) as Recipe);
}

/** The configuration a document builds to, at one fixed moment. */
function built(document: Recipe): Container {

  const out = buildFromRecipe(document, { builtAt: '2026-11-20T09:00:00' });
  assert.equal(out.kind, 'configuration');

  return parse((out as { bytes: Uint8Array }).bytes);

}

/** The words a mode's pages draw, through the configuration's own character map. */
function words(c: Container, mode: number): string[] {

  const map = characterMap(c);
  assert.ok(map !== undefined);
  const record = (modeRecords(c) ?? [])[mode];
  assert.ok(record !== undefined);

  return record.pages.flatMap((page) => (screenProgram(c, page.program) ?? []).flatMap((one) => {
    const glyphs = textGlyphs(c, one);
    return glyphs === undefined ? [] : [decode(glyphs, map)];
  }));

}

test('the European factory compile\'s fixed screens, twenty two and the two a leap year brings, rebuild byte for byte through the twenty four hour form', skipUnless('one_config_unprogrammed'), () => {

  const c = parse(payloadOf(require_('one_config_unprogrammed')));

  assert.equal(oneFixedClockHours(c), 24);
  assert.equal(describeOneClockHeader(c, takeApart(c)).spec.hours, 24);
  assert.deepEqual(checkOneFixedScreens(c), { screens: 24, lists: 819, described: 5530, structure: 17644 });

});

test('the control: Logitech\'s English compile reads as a twelve hour clock', skipUnless('harvest_one_two_devices'), () => {

  const c = parse(payloadOf(require_('harvest_one_two_devices')));

  assert.equal(oneFixedClockHours(c), 12);
  assert.equal(oneConfigurationSettings(c)['TwelveHourClock'], true);

});

test('stated false, the Hour picker offers 00 to 23 on four pages, a minute sets the clock and enters Options, there is no Time of Day picker, and the strip draws twenty four hours', () => {

  const c = built(recipe.setSetting(reference('one-empty'), 'TwelveHourClock', false).document);
  const names = oneFixedScreenNames(2026, 24);
  const modes = oneFixedScreenModes(c);
  const at = (name: string): number => modes[names.indexOf(name)] as number;

  assert.equal(names.includes('Time of Day'), false);
  assert.equal(modes.length, 22);
  assert.equal(modeRecords(c)?.[at('Hour')]?.pages.length, 4);
  assert.deepEqual(words(c, at('Hour')).filter((word) => /^\d\d$/.test(word)), Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0')));
  assert.equal(describeOneClockHeader(c, takeApart(c)).spec.hours, 24);

  // Every list the Minute picker's buttons run ends by setting the clock and entering Options.
  const options = at('Options');
  const minuteLists = (c.actionLists() ?? []).filter((list) => list.some((one) => one.opcode === 0x07 && one.operand === 0xfff9));
  assert.equal(minuteLists.length, 120);
  for (const list of minuteLists) assert.deepEqual(list.slice(-2).map((one) => [one.opcode, one.operand]), [[0x07, 0xfff9], [0x7e, options]]);

});

test('the setting reads back off the build and a takeover states it again; not stated, the clock counts twelve', () => {

  const c = built(recipe.setSetting(reference('one-empty'), 'TwelveHourClock', false).document);
  assert.equal(oneConfigurationSettings(c)['TwelveHourClock'], false);

  const finished = finishTakeover(beginTakeover(c), { model: { name: 'Harmony One', skin: 54 }, devices: [] });
  assert.deepEqual(finished.document.settings, { TwelveHourClock: false });

  const twelve = built(recipe.setSetting(reference('one-empty'), 'TwelveHourClock', 'default').document);
  assert.equal(oneFixedClockHours(twelve), 12);
  assert.equal(describeOneClockHeader(twelve, takeApart(twelve)).spec.hours, 12);

});

test('a Harmony 650, whose screen shows no clock, has no such setting, and says so', () => {

  assert.throws(() => recipe.setSetting(reference('h650-empty'), 'TwelveHourClock', false), /has no setting TwelveHourClock/);

});
