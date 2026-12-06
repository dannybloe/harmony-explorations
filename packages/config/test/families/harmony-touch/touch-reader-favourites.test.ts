/**
 * What the Harmony Touch reader, `src/families/harmony-touch/read.ts`, makes of the favourite channels, the
 * channel tuning, the pictures and the settings of the three recorded syncs: the measurements the reference's
 * page on favourites and settings quotes, each read through the view an application is handed and held
 * against the number measured on Logitech's documents or against what the remote itself asked for.
 *
 * **Why through the reader.** The favourites are spread over three documents that name each other by keys,
 * and the reader joins them by the rules the remote was read to apply. A walk of the documents by hand says
 * what they hold; only the reader's own joins say whether an application is handed the favourites the remote
 * would show. So each claim here is one of the view, with a literal or a request of the remote as its other
 * end.
 *
 * **What it holds.**
 *
 * 1. **The order is the user's document's and the detail the device's.** Five favourites in the order of the
 *    user's stations, which is also the order of the tuning device's dial positions, each with its dial
 *    position; reversed, the order is another. The user's document holds no dial position.
 * 2. **Whose they are.** One activity has favourites, the one tuning default, of type 1. The user's document
 *    keys them by that activity's channel changing device, by its content profile key, the device's document
 *    is at that device's profile address, and the service is named alike in all three documents.
 * 3. **Which documents the remote asks for.** All seven devices state a profile address, and the remote asked
 *    for one device's favourites alone, at the address the reader builds for the tuning device.
 * 4. **Numbers.** The line up holds 319 channels under 319 different numbers, for 264 stations. Four of the
 *    five favourites are listed: each is in the line up and its dial number is the line up's. The fifth was
 *    added by hand: it is in no line up, and it alone carries a picture of its own.
 * 5. **How a number is sent.** In the full sync the tuning device states three fixed digits and one press of
 *    an unnamed command in each of its four lists; in the trial sync the same device stated no fixed digits,
 *    three empty lists and a finishing press of `OK`. Both hold a command for each of the ten digits.
 * 6. **The pictures the remote asks for, in order**: the user's background and its small twin from the
 *    user's picture store, at the store's address and the picture's name; each favourite's logo in the order
 *    of the favourites; then the logos of the line up's popular channels, three, none of them a favourite.
 * 7. **Settings.** The same eleven rows in the same order in the trial sync, the full sync and the document
 *    the remote handed up in the sync the other way, none of them a vibration or press duration row, each
 *    row the same six fields under the document's four. The two rows the full sync states no value and no
 *    default for, the screen's brightness and its timeout, come out at the firmware's 85 and 10. Context is
 *    the same document in the two syncs that carried one. What
 *    the remote handed up differs from what the full sync delivered in three settings, the background and
 *    the two brightnesses, and the background it chose is not the user's own picture, which is still listed.
 * 8. **The account.** The address the remote hands its settings up at carries the account number Context
 *    states.
 *
 * **What is left to other tests**: that the three favourites addresses the reader builds are the three the
 * remote asked for, and the five logos its first five picture requests, `touch-reader.test.ts`; the firmware's
 * defaults for the settings the account states no value for, there too; that every picture delivered passes
 * the picture rule, with its size, `touch-favourites.test.ts`.
 *
 * **Width.** Three syncs of one Harmony Touch on firmware 4.15.330 through Harmony Desktop, one account, one
 * provider's line up, one activity with favourites.
 *
 * The recordings hold the account's data, addresses and an email address, so every comparison of two values
 * out of them is made as a boolean and a failure names the claim and prints neither. It skips without the lab.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

import * as lab from '@freeharmony-sdk/lab';
import { documentsOfAnswers } from '../../../src/families/harmony-touch/documents.ts';
import { FIRMWARE_SETTINGS, readConfiguration, type Configuration, type ReadFavourites, type ReadSettings } from '../../../src/families/harmony-touch/read.ts';
import { answersOf, FULL, requestsOf, REVERSE, TRIAL } from './touch-sync.ts';

const cache = new Map<string, Configuration>();

/** A recorded sync through the reader, read once. */
function read(fixture: string): Configuration {

  let one = cache.get(fixture);

  if (one === undefined) {
    one = readConfiguration(documentsOfAnswers(answersOf(fixture)));
    cache.set(fixture, one);
  }

  return one;

}

/** The one activity's favourites of the full sync. */
function favourites(): ReadFavourites {

  const all = read(FULL).favourites;

  assert.equal(all.length, 1, 'one activity has favourites');

  return all[0]!;

}

/**
 * Two values out of the account's data compared as a boolean, so that a failure names the claim and prints
 * neither value.
 */
function same(a: unknown, b: unknown, claim: string): void {
  assert.ok(isDeepStrictEqual(a, b), claim);
}

/** Logitech's JSON, walked by field name where the reader hands a document on whole. */
type Loose = Record<string, any>;

test('the favourites are in the order of the user\'s stations, which is the order of the device\'s dial positions, five, each with its dial position, and the user\'s document holds none',
  lab.skipUnless(FULL), () => {
    const f = favourites();
    const user = f.user as Loose;
    const device = f.deviceDocument as Loose;
    const keys = Object.keys(user['preferences']);

    assert.equal(keys.length, 1, 'one device in the preferences');
    assert.deepEqual(Object.keys(user['preferences'][keys[0]!]), [f.serviceId], 'one service under it, the one the reader names');

    const stations: Loose[] = user['preferences'][keys[0]!][f.serviceId!].stations;
    const dials: Loose[] = device['services'][f.serviceId!].dialPositions;

    assert.deepEqual([stations.length, dials.length, f.favourites.length], [5, 5, 5]);
    assert.deepEqual(stations.map((one) => Object.keys(one)), Array(5).fill(['id']), 'a station is its id and nothing else');

    same(f.favourites.map((one) => one.station), stations.map((one) => one['id']), 'the reader keeps the user\'s order');
    same(f.favourites.map((one) => one.station), dials.map((one) => one['station']), 'which is the dial positions\' order');
    same(f.favourites.map((one) => one.dial), dials, 'and each favourite holds its own dial position');

    // The negative: the order is a claim, so the reversed list must not match.
    assert.ok(!isDeepStrictEqual([...f.favourites].reverse().map((one) => one.station), dials.map((one) => one['station'])), 'reversed, it differs');

    assert.ok(!JSON.stringify(user).includes('dialPositions'), 'the user\'s document holds no dial position');
    assert.deepEqual(Object.keys(user).sort(), ['id', 'location', 'preferences', 'user_profile_uri']);
    assert.deepEqual(Object.keys(device).sort(), ['device_profile_uri', 'id', 'services']);
  });

test('the favourites belong to the one tuning default activity, of type 1, and are keyed by its channel changing device\'s content profile key, with the service named alike in the three documents',
  lab.skipUnless(FULL), () => {
    const c = read(FULL);
    const f = favourites();

    // Compared by identity and counted: a view object is large and refers back to its map, so it is never
    // handed to a deep comparison, whose report of a difference would walk all of it.
    const marked = c.activities.filter((one) => one.tuningDefault);

    assert.equal(marked.length, 1);
    assert.ok(marked[0] === f.activity, 'the favourites\' activity is the tuning default');
    assert.equal(f.activity.type, 1);

    // The device is the one the activity's channel changing role names.
    const changing = f.activity.roles.filter((role) => role.kind === 'ChannelChangingActivityRole');

    assert.equal(changing.length, 1);
    assert.ok(changing[0]!.device === f.device, 'the tuning device is the channel changing role\'s');

    const user = f.user as Loose;
    const device = f.deviceDocument as Loose;
    const service = f.service as Loose;

    same(Object.keys(user['preferences']), [String(f.device!.contentProfileKey)], 'the preferences key is the device\'s content profile key');
    same(device['device_profile_uri'], f.device!.deviceProfileUri, 'the device document is that device\'s');
    same(service['id'], f.serviceId, 'the line up is the service the user\'s document names');
    same(Object.keys(device['services']), [f.serviceId], 'and so is the device document\'s');
  });

test('all seven devices state a profile address, and the remote asked for one device\'s favourites alone, at the address the reader builds for the tuning device',
  lab.skipUnless(FULL), () => {
    const c = read(FULL);
    const f = favourites();
    const stating = c.devices.filter((device) => typeof device.deviceProfileUri === 'string' && device.deviceProfileUri.length > 0);

    assert.deepEqual([c.devices.length, stating.length], [7, 7]);

    const asked = requestsOf(FULL).map((request) => request.uri).filter((uri) => uri.startsWith('content://1.0/device;'));

    assert.equal(asked.length, 1);
    same(asked, [f.addresses.device], 'the address the reader builds');
    same(asked, [`content://1.0/device;${f.device!.deviceProfileUri}`], 'which is the tuning device\'s profile address');

    // The other two favourites documents, asked for once each: the user's at the address Context states, which
    // the user's document names as its own, and the line up at the service's id.
    const all = requestsOf(FULL).map((request) => request.uri);
    const profile = c.context!.userProfileUri;

    same(all.filter((uri) => uri.startsWith('content://1.0/user;')), [f.addresses.user], 'the user\'s document at the address the reader builds');
    same(f.addresses.user, `content://1.0/user;${profile}`, 'which is Context\'s household user profile');
    same((f.user as Loose)['user_profile_uri'], profile, 'and the user\'s document names it as its own');
    same(all.filter((uri) => uri.startsWith('content://1.0/service/')), [f.addresses.service], 'the line up at the address the reader builds');
    same(f.addresses.service, `content://1.0/service/${f.serviceId}`, 'which is the service\'s id');
  });

test('the line up holds 319 channels under 319 numbers for 264 stations; four favourites are listed, each with the line up\'s number, and the one added by hand is in no line up and alone carries a picture',
  lab.skipUnless(FULL), () => {
    const f = favourites();
    const channels: Loose[] = (f.service as Loose)['channels'];

    assert.deepEqual(
      [channels.length, new Set(channels.map((one) => one['number'])).size, new Set(channels.map((one) => one['station'].id)).size],
      [319, 319, 264],
    );

    const listed = f.favourites.filter((one) => !one.added);
    const added = f.favourites.filter((one) => one.added);

    assert.deepEqual([listed.length, added.length], [4, 1]);

    // A listed favourite: the reader found its channel in the line up, and the dial position states that number.
    assert.equal(listed.filter((one) => one.channel !== undefined).length, 4);

    for (const one of listed) {
      const first = channels.find((channel) => channel['station'].id === one.station);

      same((one.dial as Loose)['number'], first!['number'], 'a listed favourite\'s dial number is the line up\'s');
      same(one.number, first!['number'], 'and it is the number the reader sends');
    }

    // The one added by hand: no channel of the line up, and a picture of its own on the dial position.
    assert.equal(added[0]!.channel, undefined);
    assert.equal(channels.filter((channel) => channel['station'].id === added[0]!.station).length, 0);
    assert.equal(typeof (added[0]!.dial as Loose)['image'], 'string');
    assert.equal(listed.filter((one) => 'image' in (one.dial as Loose)).length, 0);

    // Every number is text of digits, the form a channel is sent digit by digit from.
    assert.equal(f.favourites.filter((one) => typeof one.number === 'string' && /^\d+$/.test(one.number)).length, 5);
  });

test('the tuning device states three fixed digits and one press of an unnamed command in each of its four lists in the full sync, and no fixed digits and a finishing OK alone in the trial sync',
  lab.skipUnless(TRIAL, FULL), () => {
    const f = favourites();
    const trialDevice = read(TRIAL).devices.find((device) => device.id === f.device!.id);

    assert.ok(trialDevice !== undefined, 'the trial holds the same device');

    /** A device's channel tuning as its fixed digits and the command each press of its four lists names. */
    const shape = (tuning: ReadFavourites['tuning']): unknown => ({
      fixedDigits: tuning!.fixedDigits,
      start: tuning!.start.map((step) => [step.kind, step.commandName]),
      ten: tuning!.greaterTen.map((step) => [step.kind, step.commandName]),
      hundred: tuning!.greaterHundred.map((step) => [step.kind, step.commandName]),
      finish: tuning!.finish.map((step) => [step.kind, step.commandName]),
    });

    const press = [['IRPressAction', '']];

    assert.ok(f.tuning === f.device!.channelTuning, 'the favourites\' tuning is the tuning device\'s');

    assert.deepEqual(shape(f.tuning), {
      fixedDigits: 3,
      start: press,
      ten: press,
      hundred: press,
      finish: press,
    });

    assert.deepEqual(shape(trialDevice.channelTuning), {
      fixedDigits: null,
      start: [],
      ten: [],
      hundred: [],
      finish: [['IRPressAction', 'OK']],
    });

    // Either way the number goes out digit by digit, and the device holds a command for each digit.
    for (const device of [trialDevice, f.device!]) {
      assert.deepEqual('0123456789'.split('').filter((digit) => device.commandsByName.has(digit)).length, 10);
    }
  });

/** The address the remote asks for a station's logo at, as the screens build it. */
const stationLogo = (station: string): string => `content-image://1.0/station/${station}/image;maxX=54;maxY=54;type=png`;

test('the ten pictures the remote asked for are the user\'s background and its small twin from the user\'s picture store, each favourite\'s logo in the favourites\' order, then the logos of the three popular channels, none a favourite',
  lab.skipUnless(FULL), () => {
    const f = favourites();
    const settings = read(FULL).settings!;
    const pictures = requestsOf(FULL).map((request) => request.uri).filter((uri) => uri.startsWith('https://') || uri.startsWith('content-image://'));

    assert.equal(pictures.length, 10);
    assert.deepEqual(settings.userImages.length, 1);

    // The background: the store's address and the picture's name, then the same with `_small` before the type.
    const background = `${settings.userImageBucketUri}${settings.userImages[0]}`;

    same(pictures.slice(0, 2), [background, background.replace('.png', '_small.png')], 'the user\'s background and its twin, first');
    same(pictures.filter((uri) => uri.startsWith('https://')), pictures.slice(0, 2), 'and no other picture from the store');

    // The favourites' logos, in the favourites' order, as the reader builds each address.
    same(pictures.slice(2, 7), f.favourites.map((one) => one.logo), 'then each favourite\'s logo, in order');
    assert.ok(!isDeepStrictEqual(pictures.slice(2, 7), f.favourites.map((one) => one.logo).reverse()), 'reversed, they differ');

    // Then the popular channels of the line up, which no document of the favourites names.
    const popular = ((f.service as Loose)['channels'] as Loose[]).filter((channel) => channel['popularRank'] !== undefined).map((channel) => stationLogo(channel['station'].id));

    assert.equal(new Set(popular).size, 3);
    same(new Set(pictures.slice(7)), new Set(popular), 'then the popular channels\' logos');
    assert.equal(popular.filter((uri) => f.favourites.some((one) => stationLogo(one.station) === uri)).length, 0, 'no popular channel is a favourite');
  });

/** The fields of a Settings document, in order of name. */
const SETTINGS_FIELDS = ['DefaultImageBucketUri', 'RemoteName', 'Settings', 'UserImageBucketUri'];

const ROWS = ['UserImages', 'BackgroundImage', 'TwelveHourClock', 'ScreenBrightness', 'ScreenTimeout', 'IsWiFiEnabled', 'ScreenLockFlag', 'EditLock', 'KeyBrightness', 'AccelFlag', 'TimeZoneFlag'];

/** The settings the reader gives a value for, by name, values only. */
function values(settings: ReadSettings): Record<string, unknown> {
  return {
    background: settings.background.value,
    twelveHourClock: settings.twelveHourClock.value,
    screenBrightness: settings.screenBrightness.value,
    screenTimeout: settings.screenTimeout.value,
    screenLock: settings.screenLock.value,
    editLock: settings.editLock.value,
    keyBrightness: settings.keyBrightness.value,
    motionSensor: settings.motionSensor.value,
    vibration: settings.vibration.value,
    vibrationEffect: settings.vibrationEffect.value,
    activityPressDuration: settings.activityPressDuration.value,
  };
}

test('Settings is the same eleven rows in the trial sync, the full sync and what the remote handed up; handed up, it differs from the full sync\'s in the background and the two brightnesses, and the background chosen is not the user\'s own picture',
  lab.skipUnless(TRIAL, FULL, REVERSE), () => {
    const [trial, full, handedUp] = [TRIAL, FULL, REVERSE].map((fixture) => read(fixture).settings!);

    for (const settings of [trial!, full!, handedUp!]) {
      assert.deepEqual([...settings.rows.keys()], ROWS);
      assert.equal(['HapticFlag', 'HapticEffect', 'ActivityPressDuration'].filter((name) => settings.rows.has(name)).length, 0);

      // The document is four fields, and a row six, the same in every row of every sync.
      assert.deepEqual(Object.keys(settings.source).sort(), SETTINGS_FIELDS);
      assert.deepEqual(
        [...new Set([...settings.rows.values()].map((row) => Object.keys(row).sort().join(' ')))],
        ['DefaultValue MaxCount MinCount Name SettingId Values'],
      );
    }

    // The two rows the full sync states no value and no default for, which the reader fills from the firmware's.
    for (const name of ['ScreenBrightness', 'ScreenTimeout']) {
      const row = full!.rows.get(name) as Loose;

      assert.deepEqual([row['Values'], row['DefaultValue']], [[], null], name);
    }

    assert.deepEqual(
      [full!.screenBrightness, full!.screenTimeout],
      [{ value: FIRMWARE_SETTINGS.ScreenBrightness, from: 'firmware' }, { value: FIRMWARE_SETTINGS.ScreenTimeout, from: 'firmware' }],
    );
    assert.deepEqual([FIRMWARE_SETTINGS.ScreenBrightness, FIRMWARE_SETTINGS.ScreenTimeout], [85, 10]);

    // Context came the same in the two syncs that carried one, and the sync the other way carried none.
    same(read(TRIAL).context!.source, read(FULL).context!.source, 'the trial and the full sync deliver the same Context');
    assert.equal(read(REVERSE).context, undefined);

    // Three settings changed on the remote's screens between the two, and nothing else the reader reads.
    const before = values(full!);
    const after = values(handedUp!);

    assert.deepEqual(
      Object.keys(after).filter((name) => !isDeepStrictEqual(before[name], after[name])).sort(),
      ['background', 'keyBrightness', 'screenBrightness'],
    );

    same(
      [handedUp!.remoteName, handedUp!.userImageBucketUri, handedUp!.defaultImageBucketUri],
      [full!.remoteName, full!.userImageBucketUri, full!.defaultImageBucketUri],
      'nothing outside the rows changed',
    );

    // The user's picture is still listed, and the background chosen is not it: one of the built in ones.
    same(handedUp!.userImages, full!.userImages, 'the user\'s picture is still listed');
    assert.equal(handedUp!.userImages.includes(String(handedUp!.background.value)), false);
    assert.equal(handedUp!.background.from, 'account');
  });

test('the address the remote hands its settings up at carries the account number Context states',
  lab.skipUnless(FULL, REVERSE), () => {
    const put = requestsOf(REVERSE)[0]!;
    const account = /^harmony:\/\/Account\/(\d+)\/Remote\/[^/]+\/Settings$/.exec(put.uri);

    assert.equal(put.verb, 'put');
    assert.ok(account !== null, 'the hand over goes to the account\'s remote settings');
    same(account![1], read(FULL).context!.accountId, 'the account part is Context\'s account id');
  });
