/**
 * **Favourite channels taken over as a page of the person's own**, `TakeoverActivity.favourites` and
 * `withFavouritesPage`: the Harmony One and the Harmony 600, 650, 665 and 700 take no favourites in a document, so a
 * takeover of a configuration holding some makes each activity's page of them a subscreen, each favourite an entry
 * tuning its channel through its device, `RecipeChannelEntry`.
 *
 * **What is claimed**, on Logitech's three compiles holding favourites the lab keeps:
 *
 * * **The takeover reads each activity's page**: on a Harmony One, `calibration_favchannels`, Watch TV's "Favorites" with
 *   three channels through the Sony television, 1, 100 and 666, each sent as a number with the Sony's Select after the
 *   digits; on the same One, `calibration_favzero`, TV kijken's five through the box, two spelled with a leading zero,
 *   001 and 011; on a Harmony 650, `h650_favourites_config`, TV kijken's "Favorite Channels", four through the box.
 *   Each with the label it drew and the codes a press sends, in order, read off the compile.
 * * **Finished with each device chosen as its catalogue device**, the document's activity holds a subscreen of that name,
 *   opened by the first entry of its screen, an entry per favourite tuning its channel under its label; nothing of a
 *   favourite is left out, the takeover says it made the subscreen, and `recipe.check` lists nothing.
 * * **Built, the subscreen sends what the favourites sent**: each entry of the page the built activity's screen opens,
 *   read back off the built file, tunes the same channel and sends the same codes in the same order as the remote's
 *   favourite did.
 * * **Held against the device chosen**: with the 650's box chosen as the Plasma's definition, whose digits are other
 *   codes, each favourite is still stated, and said to send otherwise.
 * * **The controls**: a configuration without favourites, the same One's compile before the favourites were added and
 *   the 650's compile of the test setup, reads no page and gets no subscreen; and a Harmony 350's favourites stay keys
 *   of a device's own map, no activity of it showing a page.
 *
 * **What is not claimed**: a favourite's logo. None of these compiles draws one, every favourite's pad or corner holding
 * its words, and a document has no field for a picture of a channel on these remotes; an entry draws its label. Nor
 * what a remote does with the page: that is a bench run's.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { IR_ARCHIVE_SAMPLE, needing, require_, skipUnless, skipWithoutIrArchiveSample, slow } from '@freeharmony-sdk/lab';

import '../../src/support/resources.node.ts';
import {
  activities, activityScreens, archiveSourceAt, beginTakeover, buildFromRecipe, fetchDevice, finishTakeover, irGroups,
  parse, payloadOf, recipe,
  type CarriedDevice, type Container, type Recipe, type RecipeDevice, type Takeover, type TakeoverChoices,
} from '../../src/node.ts';
import { actionListSteps } from '../../src/inventory/activities.ts';
import { channelOfList } from '../../src/shared/channels.ts';
import { numberSenders } from '../../src/container/tables.ts';
import { recordKey } from '../../src/infrared/stated.ts';
import { oneOpenedScreens, oneScreenItems } from '../../src/families/harmony-one/screenitems.ts';
import { fourSlotOpenedScreens, fourSlotScreenItems } from '../../src/families/harmony-600-650-700/screenitems.ts';
import { fourSlotWorkingScreens } from '../../src/families/harmony-600-650-700/activityscreen.ts';

/** The kinds of what a takeover leaves or changes that are about favourites. */
const FAVOURITE_KINDS = new Set(['favourites-made-a-subscreen', 'favourite-left-out', 'favourite-sent-otherwise', 'favourites-page-left-out']);

/** A reference document's device as a source would hand it to be chosen, as the takeover's own tests choose them. */
const asChoice = (device: RecipeDevice): CarriedDevice => ({
  source: 'archive',
  entry: device.device,
  definition: device.definition!,
  protocols: [],
});

/** The test setup for the Harmony 650, whose devices Logitech's compile of the 650 holds by the same names. */
const h650Test = (): Recipe => recipe.open(JSON.parse(readFileSync(new URL('../references/h650-test.json', import.meta.url), 'utf8')) as Recipe);

/** A catalogue device of the archive's sample, by its entry. */
async function fromSample(entry: string): Promise<CarriedDevice> {

  const [manufacturer, model] = entry.split('/') as [string, string];
  const sources = [archiveSourceAt(IR_ARCHIVE_SAMPLE as string)];

  return fetchDevice(sources, {
    source: 'archive',
    entry,
    manufacturer,
    model,
    match: 1,
  });

}

/** A compile of the lab's, taken over. */
const takenOver = (name: string): Takeover => beginTakeover(parse(payloadOf(require_(name))));

/** What each favourite of an activity's page reads as: its label, its channel and the numbers of the codes it sends. */
function pageRead(takeover: Takeover, activity: string) {

  const page = takeover.activities.find((one) => one.name === activity)!.favourites!;

  return {
    label: page.label,
    entries: page.entries.map((entry) => ({
      label: entry.label,
      channel: entry.channel,
      device: entry.device === undefined ? undefined : takeover.devices[entry.device]!.name,
      sends: entry.steps.map((step) => ('number' in step ? step.number : undefined)),
    })),
  };

}

/**
 * **What the subscreen a built activity's screen opens sends**, read back off the built file through the family's own
 * readers: each entry's label, the channel its list tunes and the numbers of the codes the lists it runs send, in order.
 * The digit each list sends is the built number sender's table's, which every channel through a device with a record
 * calls, those spelled out among them.
 */
function builtPage(c: Container, activity: string, family: 'one' | 'four-slot') {

  const value = activities(c).find((one) => one.name === activity)!.activity;
  const mode = family === 'one'
    ? activityScreens(c)!.screens.get(value)!
    : fourSlotWorkingScreens(c).get(value)!;
  const [opened, ...others] = family === 'one' ? oneOpenedScreens(c, mode) : fourSlotOpenedScreens(c, mode);
  assert.equal(others.length, 0);

  const digitOf = new Map<number, number>();
  for (const sender of numberSenders(c)?.records ?? []) {
    for (const table of sender.tables) table.instructions.forEach((one, digit) => digitOf.set(one.operand, digit));
  }
  const groups = irGroups(c) ?? [];
  const numbersOf = (list: number) => actionListSteps(c, list).flatMap((step) => (step.kind === 'send'
    ? [recordKey(c, groups[step.group]!.addresses[step.value]!)]
    : []));
  const items = family === 'one' ? oneScreenItems(c, opened!.mode) : fourSlotScreenItems(c, opened!.mode);

  return {
    label: opened!.label,
    entries: items.map((item) => {
      const read = channelOfList(c, item.list, (list) => digitOf.get(list));
      return {
        label: item.label,
        channel: read?.channel,
        sends: (read?.lists ?? []).flatMap(numbersOf),
      };
    }),
  };

}

/**
 * Takes a compile over and finishes it, then checks the document, builds it and holds the built page to the remote's:
 * the subscreen named as the page, opened first, an entry per favourite, nothing left out, and the same sends.
 */
function heldThrough(
  takeover: Takeover,
  choices: TakeoverChoices,
  activity: string,
  family: 'one' | 'four-slot',
): void {

  const read = pageRead(takeover, activity);
  const finished = finishTakeover(takeover, choices);
  const index = takeover.activities.find((one) => one.name === activity)!.index;

  // The takeover says it made the page a subscreen, and leaves no favourite out.
  assert.deepEqual(finished.left.filter((one) => FAVOURITE_KINDS.has(one.left)), [
    { left: 'favourites-made-a-subscreen', activity: index, subscreen: read.label },
  ]);

  // The subscreen, opened by the first entry of the activity's screen, an entry per favourite in the page's order.
  const stated = finished.document.activities.find((one) => one.name === activity)!;
  assert.deepEqual(stated.screen![0], { subscreen: read.label });
  assert.deepEqual(stated.subscreens, [{
    name: read.label,
    screen: read.entries.map((entry) => ({ device: entry.device, channel: entry.channel, label: entry.label })),
  }]);
  assert.deepEqual(recipe.check(finished.document), []);

  // Built, the page sends what the remote's favourites sent, code for code.
  const built = buildFromRecipe(finished.document, { builtAt: '2026-11-20T09:00:00' });
  assert.equal(built.kind, 'configuration');
  const page = builtPage(parse((built as { bytes: Uint8Array }).bytes), activity, family);
  assert.deepEqual(page, {
    label: read.label,
    entries: read.entries.map((entry) => ({ label: entry.label, channel: entry.channel, sends: entry.sends })),
  });

}

test('Logitech\'s compile of a Harmony One with three favourites: the takeover reads Watch TV\'s page, each a number with the Sony\'s Select after it, and the document\'s subscreen built sends the same codes', needing(skipUnless('calibration_favchannels'), skipWithoutIrArchiveSample(), slow()), async () => {

  const takeover = takenOver('calibration_favchannels');

  // Read off the compile: the page's word, each favourite's label and channel through the Sony, and its codes, the
  // digits and then Select, `a70`.
  assert.deepEqual(pageRead(takeover, 'Watch TV'), {
    label: 'Favorites',
    entries: [
      { label: 'Chan1', channel: '1', device: 'Sony TV', sends: ['10', 'a70'] },
      { label: 'Chan100', channel: '100', device: 'Sony TV', sends: ['10', '910', '910', 'a70'] },
      { label: 'Chan666', channel: '666', device: 'Sony TV', sends: ['a10', 'a10', 'a10', 'a70'] },
    ],
  });
  // The other activity shows none.
  assert.equal(takeover.activities.find((one) => one.name === 'Watch a Movie')!.favourites, undefined);

  // The Sony is the archive's KDL-32W705B, whose code set holds every number its codes read as and whose channel
  // tuning finishes with Select; the other two devices are kept on the codes the remote stored.
  const sony = takeover.devices.find((one) => one.name === 'Sony TV')!.index;
  heldThrough(takeover, {
    model: { name: 'Harmony One' },
    devices: [{ device: sony, chosen: await fromSample('Sony/KDL-32W705B') }],
  }, 'Watch TV', 'one');

});

test('Logitech\'s compile of a Harmony One with five favourites, two with a leading zero: the takeover reads 001 and 011 spelled out, and the document\'s subscreen built spells them the same', needing(skipUnless('calibration_favzero'), skipWithoutIrArchiveSample(), slow()), async () => {

  const takeover = takenOver('calibration_favzero');

  // The box's 0 is `128015` and its 1 `128002`; the box's tuning finishes with nothing.
  assert.deepEqual(pageRead(takeover, 'TV kijken'), {
    label: 'Favorites',
    entries: [
      { label: 'Chan1', channel: '001', device: 'KPN', sends: ['128015', '128015', '128002'] },
      { label: 'Chan_1', channel: '1', device: 'KPN', sends: ['128002'] },
      { label: 'Chan_11', channel: '11', device: 'KPN', sends: ['128002', '128002'] },
      { label: 'Chan11', channel: '011', device: 'KPN', sends: ['128015', '128002', '128002'] },
      { label: 'Chan111', channel: '111', device: 'KPN', sends: ['128002', '128002', '128002'] },
    ],
  });

  // The box is the archive's Motorola vip 1853, as the takeover's own tests choose it for this account's box.
  const box = takeover.devices.find((one) => one.name === 'KPN')!.index;
  heldThrough(takeover, {
    model: { name: 'Harmony One' },
    devices: [{ device: box, chosen: await fromSample('Motorola/vip_1853') }],
  }, 'TV kijken', 'one');

});

test('Logitech\'s compile of a Harmony 650 with four favourites on the box: the takeover reads TV kijken\'s page behind its corner, and the document\'s subscreen built sends the same codes', needing(skipUnless('h650_favourites_config'), slow()), () => {

  const takeover = takenOver('h650_favourites_config');

  assert.deepEqual(pageRead(takeover, 'TV kijken'), {
    label: 'Favorite Channels',
    entries: [
      { label: 'FvKPN1', channel: '1', device: 'KPN', sends: ['20ff8877'] },
      { label: 'FvKPN2', channel: '2', device: 'KPN', sends: ['20ff48b7'] },
      { label: 'Fv KPN33', channel: '33', device: 'KPN', sends: ['20ffc837', '20ffc837'] },
      { label: 'Fv KPN666', channel: '666', device: 'KPN', sends: ['20ff6897', '20ff6897', '20ff6897'] },
    ],
  });
  assert.deepEqual(takeover.activities.filter((one) => one.favourites !== undefined).map((one) => one.name), ['TV kijken']);

  // Every device chosen as the test setup's of the same name, as the takeover's own tests choose them on this account.
  const document = h650Test();
  heldThrough(takeover, {
    model: document.model,
    devices: takeover.devices.map((device) => ({
      device: device.index,
      chosen: asChoice(document.devices.find((one) => one.name === device.name)!),
    })),
  }, 'TV kijken', 'four-slot');

});

test('a favourite is held against the device chosen: with the 650\'s box chosen as a television, whose digits are other codes, each is stated and said to send otherwise', skipUnless('h650_favourites_config'), () => {

  const takeover = takenOver('h650_favourites_config');
  const document = h650Test();
  const plasma = document.devices.find((one) => one.name === 'Plasma')!;
  const tv = takeover.activities.find((one) => one.name === 'TV kijken')!.index;

  const finished = finishTakeover(takeover, {
    model: document.model,
    devices: takeover.devices.map((device) => ({
      device: device.index,
      chosen: asChoice(device.name === 'KPN' ? plasma : document.devices.find((one) => one.name === device.name)!),
    })),
  });

  const labels = ['FvKPN1', 'FvKPN2', 'Fv KPN33', 'Fv KPN666'];
  assert.deepEqual(finished.left.filter((one) => FAVOURITE_KINDS.has(one.left)), [
    ...labels.map((label, entry) => ({ left: 'favourite-sent-otherwise', activity: tv, entry, label })),
    { left: 'favourites-made-a-subscreen', activity: tv, subscreen: 'Favorite Channels' },
  ]);
  const stated = finished.document.activities.find((one) => one.name === 'TV kijken')!;
  assert.deepEqual(stated.subscreens?.[0]?.screen.map((one) => ('channel' in one ? one.channel : undefined)), ['1', '2', '33', '666']);

});

test('the controls: a configuration without favourites reads no page and gets no subscreen, and a Harmony 350\'s favourites stay keys of a device\'s own map', skipUnless('calibration_one', 'h650_test_config', 'h350_programmed_config'), () => {

  // The same Harmony One's compile before its favourites were added, and the 650's compile of the test setup.
  for (const name of ['calibration_one', 'h650_test_config']) {
    const takeover = takenOver(name);
    assert.deepEqual(takeover.activities.filter((one) => one.favourites !== undefined), [], name);
    const finished = finishTakeover(takeover, {
      model: name === 'calibration_one' ? { name: 'Harmony One' } : h650Test().model,
      devices: [],
    });
    assert.deepEqual(finished.left.filter((one) => FAVOURITE_KINDS.has(one.left)), [], name);
    assert.ok(finished.document.activities.every((one) => one.subscreens === undefined), name);
  }

  // The Harmony 350 keeps its favourites on a device's keys, which its family reads; no activity shows a page.
  const h350 = takenOver('h350_programmed_config');
  assert.ok(h350.devices.some((one) => (one.favourites ?? []).length > 0));
  assert.deepEqual(h350.activities.filter((one) => one.favourites !== undefined), []);

});
