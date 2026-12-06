/**
 * What the Harmony Touch reader, `src/families/harmony-touch/read.ts`, makes of the activities and the key maps of
 * the recorded full sync: the measurements the reference's page on activities and buttons quotes, each read
 * through the view an application is handed and held against the number measured on Logitech's documents.
 *
 * **Why through the reader.** These counts were first taken by walking the documents by hand. A walk of its
 * own says what the documents hold and nothing about the reader: a view that sorted a number pad entry among
 * the list entries, lost a long press or joined a role to the wrong device would have left every count
 * standing. Here each number is the reader's, so a count that moves is the reader reading the documents
 * otherwise, and the literal beside it is the second end.
 *
 * **What it holds**, all on the full sync, seven devices and five activities, twelve maps and 616 buttons:
 *
 * 1. **Whom a button sends to.** In a device's map every command goes to that map's own device, 387, and the
 *    six that do not are the screens' own action. In an activity's map every command, on a press, a long press
 *    or a double press, goes to a device with a role in that activity, 250 of 250.
 * 2. **`ButtonState`** is one value a map: 0 on nine maps and 1 on three, 410 and 206 buttons, and the three
 *    are the maps whose document carries a `ButtonMapId-` and a `ButtonId` on every button.
 * 3. **The kinds of button**: 264 keys, 230 screen entries, 102 number pad entries and 20 gestures. A label is
 *    on every entry of either kind and on nothing else, and outside the number pad it differs from the command
 *    on 8 of 230: the six entries labelled `123` that open the number pad, one command and one sequence.
 * 4. **The number pad** is group 2, 103 buttons of which one is a key, beside 507 of group 0 and the six of
 *    group 36. `numberPadKey` places 100 of the 102 entries on a key and leaves two, both named `Clear`. On
 *    ten maps the number pad and the list each count from 0.
 * 5. **A repeated index.** Two device maps each hold one entry that a later entry of the same index
 *    overwrote, and each then misses one index; no activity map does. One look at one unit after this sync,
 *    by the person holding it, found neither of the two overwritten entries on its device's screen; that
 *    look is recorded in `docs/test-notes/harmony-touch.md`, and what this file holds is the structure the
 *    look was predicted from.
 * 6. **Long and double presses**: 42 long presses, 32 on ten key names and 10 on three gestures, none on a
 *    screen entry, and 4 double presses, each on the tap.
 * 7. **Gestures** are five on each activity map but the one of the Custom type, and none on a device map.
 *    Every gesture action states a function id, 34, and the first button of that id in its own device's map,
 *    in the order the screens list them, names the same command, 34 of 34; in the first other device's map
 *    the same search finds nothing for 8.
 * 8. **One sequence**, on an activity map: a command, a delay of 1000 ms, a command, run by a key and by a
 *    screen entry. No device map holds one.
 * 9. **Steps added by hand** are on one activity: three at its start, ordered 4, 5 and 6, a command, a delay
 *    of 2000 ms that names no device, and a channel; and one command at its end.
 * 10. **Roles**: 17 in 13 pairs of an activity and a device, three pairs with two roles, the roles of a pair
 *    agreeing on both orders and the input, no two devices of an activity sharing an order, and no role
 *    stating a wait after its power on. Eleven roles select an input and each names one of its device's.
 * 11. **Type and group** differ on three of the five activities. One activity is the tuning default, of type
 *    1, and it holds one of the two channel changing roles.
 * 12. **`Zones`** is on every activity, beside the 25 fields Logitech's `Activity` entity lists in the data
 *    model this repository holds, which does not list it. A composed activity states it for that reason.
 *
 * **What is left to other tests**: that every map is found by the engine's identifier and every action finds
 * its command, `touch-reader.test.ts`; the two findings the check reports for the repeated index and for
 * `Clear`, there too; the 26 key names, `touch-compose.test.ts`; `SuggestedDisplay` and the group of each
 * type, `touch-activity-add.test.ts`.
 *
 * **Width.** One sync of one Harmony Touch on firmware 4.15.330 through Harmony Desktop, one account. Roles,
 * actions and kinds the account did not hold are not exercised.
 *
 * The recording holds the account's data, so this file asserts counts, kinds and equalities and prints no
 * identifier. It skips without the lab.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import * as lab from '@freeharmony-sdk/lab';
import { documentsOfAnswers } from '../../../src/families/harmony-touch/documents.ts';
import {
  numberPadKey,
  readConfiguration,
  type Configuration,
  type ReadButton,
  type ReadButtonAction,
  type ReadMap,
} from '../../../src/families/harmony-touch/read.ts';
import { answersOf, FULL } from './touch-sync.ts';

let cache: Configuration | undefined;

/** The full sync through the reader, read once. */
function full(): Configuration {

  cache ??= readConfiguration(documentsOfAnswers(answersOf(FULL)));

  return cache;

}

/** A tally of values as an object with its keys in order, so two tallies compare whole. */
function tally(values: readonly unknown[]): Record<string, number> {

  const out: Record<string, number> = {};

  for (const value of values) out[String(value)] = (out[String(value)] ?? 0) + 1;

  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

}

/** Every button of every map. */
const buttons = (c: Configuration): ReadButton[] => c.maps.flatMap((map) => map.buttons);

/** The actions a button holds, a press, a long press and a double press, those it has. */
const actionsOf = (button: ReadButton): ReadButtonAction[] =>
  [button.press, button.longPress, button.doublePress].filter((one) => one !== undefined);

test('a device\'s map sends every command to its own device, 387 and six screen actions, and an activity\'s map only to a device with a role in the activity, 250 of 250',
  lab.skipUnless(FULL), () => {
    const c = full();
    const deviceMaps = c.maps.filter((map) => map.kind === 'device');
    const activityMaps = c.maps.filter((map) => map.kind === 'activity');

    // Twelve maps, one a device and one an activity, each reached by the identifier the engine builds, and
    // no map of another kind: no root map.
    assert.deepEqual([c.maps.length, deviceMaps.length, activityMaps.length, c.maps.filter((map) => map.reachable).length], [12, 7, 5, 12]);
    assert.deepEqual(
      [c.devices.filter((device) => device.map?.kind === 'device').length, c.activities.filter((activity) => activity.map?.kind === 'activity').length],
      [7, 5],
    );

    const own = deviceMaps.flatMap((map) => map.buttons.map((button) => (
      button.press?.kind === 'command' && button.press.deviceId === map.owner?.id ? 'own' : button.press?.kind
    )));

    assert.deepEqual(tally(own), {
      client: 6,
      own: 387,
    });

    const inTheActivity = activityMaps.flatMap((map) => {
      const activity = c.activities.find((one) => one.map === map)!;
      const devices = new Set(activity.roles.map((role) => role.deviceId));

      return map.buttons.flatMap(actionsOf).filter((action) => action.kind === 'command').map((action) => devices.has(action.deviceId!));
    });

    assert.deepEqual(tally(inTheActivity), { true: 250 });
  });

test('ButtonState is one value a map, 1 on the three maps that carry a ButtonMapId- and a ButtonId on every button and 0 on the nine others, 206 and 410 buttons',
  lab.skipUnless(FULL), () => {
    const c = full();

    const perMap = c.maps.map((map) => {
      const states = new Set(map.buttons.map((button) => button.state));
      const source = map.source as Record<string, unknown>;

      assert.equal(states.size, 1, 'one state a map');

      return `${[...states][0]} ${'ButtonMapId-' in source} ${'ButtonMapId' in source && source['ButtonMapId'] === null}`;
    });

    // The state, whether the map carries its own id, and whether it carries the field as null instead.
    assert.deepEqual(tally(perMap), {
      '0 false true': 9,
      '1 true false': 3,
    });

    assert.deepEqual(tally(buttons(c).map((button) => button.state)), {
      0: 410,
      1: 206,
    });

    const numbered = buttons(c).filter((button) => (button.source as Record<string, unknown>)['ButtonId'] !== 0);

    assert.deepEqual([numbered.length, numbered.filter((button) => button.state === 1).length], [206, 206]);
  });

test('the buttons are 264 keys, 230 screen entries, 102 number pad entries and 20 gestures; every entry carries a label, and outside the number pad it differs from the command on 8 of 230',
  lab.skipUnless(FULL), () => {
    const all = buttons(full());

    assert.deepEqual(tally(all.map((button) => button.kind)), {
      entry: 230,
      gesture: 20,
      key: 264,
      'number pad': 102,
    });

    assert.deepEqual(tally(all.filter((button) => button.label !== undefined).map((button) => button.kind)), {
      entry: 230,
      'number pad': 102,
    });

    const differing = all.filter((button) => button.kind === 'entry' && button.label !== button.press?.commandName);

    assert.deepEqual(tally(differing.map((button) => button.press?.kind)), {
      client: 6,
      command: 1,
      sequence: 1,
    });

    // The six are the entry that opens the number pad, once on each map that has one in its list.
    assert.deepEqual(
      differing.filter((button) => button.press?.kind === 'client').map((button) => [button.label, button.press!.actionName]),
      Array(6).fill(['123', 'Numpad']),
    );
  });

test('the number pad is group 2, 103 buttons beside 507 of group 0 and six of group 36, and numberPadKey places 100 of its 102 entries on a key and neither of the two named Clear',
  lab.skipUnless(FULL), () => {
    const c = full();
    const all = buttons(c);

    assert.deepEqual(tally(all.map((button) => button.group)), {
      0: 507,
      2: 103,
      36: 6,
    });

    assert.deepEqual(tally(all.filter((button) => button.group === 2).map((button) => button.kind)), {
      key: 1,
      'number pad': 102,
    });

    assert.deepEqual(all.filter((button) => button.group === 36).map((button) => button.press?.kind), Array(6).fill('client'));

    // The number pad screen's own placement, by the reader's statement of it.
    const placed = c.maps.flatMap((map) => map.numberPad).map((button) => {
      const name = String(button.press?.commandName);

      return numberPadKey(name) === undefined ? name : 'on a key';
    });

    assert.deepEqual(tally(placed), {
      Clear: 2,
      'on a key': 100,
    });

    // The number pad counts its entries from 0 beside the list, which counts from 0 too.
    const bothFromZero = c.maps.filter((map) => (
      map.numberPad.length > 0
      && Math.min(...map.numberPad.map((button) => button.index!)) === 0
      && Math.min(...map.entries.keys()) === 0
    ));

    assert.equal(bothFromZero.length, 10);
  });

test('two device maps each hold one entry a later entry of the same index overwrote, and each misses one index; no activity map does',
  lab.skipUnless(FULL), () => {
    const shape = full().maps.map((map) => {
      const missing = map.entries.size === 0 ? 0 : Math.max(...map.entries.keys()) + 1 - map.entries.size;

      return `${map.kind} overwritten ${map.shadowed.length} missing ${missing}`;
    });

    assert.deepEqual(tally(shape), {
      'activity overwritten 0 missing 0': 5,
      'device overwritten 0 missing 0': 5,
      'device overwritten 1 missing 1': 2,
    });
  });

test('42 long presses, 32 on ten key names and 10 on three gestures and none on a screen entry, and 4 double presses, each on the tap',
  lab.skipUnless(FULL), () => {
    const all = buttons(full());
    const held = all.filter((button) => button.longPress !== undefined);

    assert.deepEqual(tally(held.map((button) => button.kind)), {
      gesture: 10,
      key: 32,
    });

    const names = (kind: ReadButton['kind']): string[] =>
      [...new Set(held.filter((button) => button.kind === kind).map((button) => button.key!))].sort();

    assert.deepEqual(names('key'), ['ChannelDown', 'ChannelUp', 'FastForward', 'Guide', 'Info', 'Menu', 'PrevChannel', 'Rewind', 'Stop', 'Yellow']);
    assert.deepEqual(names('gesture'), ['SwipeLeft', 'SwipeRight', 'Tap']);

    assert.deepEqual(
      all.filter((button) => button.doublePress !== undefined).map((button) => `${button.kind} ${button.key}`),
      Array(4).fill('gesture Tap'),
    );
  });

/** A map's buttons in the order the screens list them: everything but the list entries, then the list by index. */
function screenOrder(map: ReadMap): ReadButton[] {

  const listed = [...map.entries.entries()].sort(([a], [b]) => a - b).map(([, button]) => button);

  return [...map.buttons.filter((button) => button.kind !== 'entry'), ...listed];

}

test('gestures are five on each activity map but the one of the Custom type and none on a device map; every gesture action states a function id, and the first button of that id in its own device\'s map names the same command, 34 of 34',
  lab.skipUnless(FULL), () => {
    const c = full();

    // `Custom` is position 5 of Logitech's activity types.
    const perMap = c.maps.map((map) => {
      const custom = c.activities.find((one) => one.map === map)?.type === 5;

      return `${map.kind}${custom ? ' custom' : ''}: ${map.gestures.map((button) => button.key).sort().join(',')}`;
    });

    assert.deepEqual(tally(perMap), {
      'activity custom: ': 1,
      'activity: SwipeDown,SwipeLeft,SwipeRight,SwipeUp,Tap': 4,
      'device: ': 7,
    });

    const actions = c.maps.flatMap((map) => map.gestures).flatMap(actionsOf);

    assert.equal(actions.filter((action) => (action.functionId ?? 0) > 0).length, 34);
    assert.equal(actions.length, 34);

    /** What the screens' search by function id finds for an action in one device's map. */
    const look = (action: ReadButtonAction, map: ReadMap | undefined): string => {
      const hit = screenOrder(map!).find((button) => button.press !== undefined && button.press.functionId === action.functionId);

      if (hit === undefined) return 'none';

      return hit.press!.commandName === action.commandName ? 'same command' : 'another command';
    };

    assert.deepEqual(tally(actions.map((action) => look(action, action.device?.map))), { 'same command': 34 });

    // The negative: in the first other device's map the same search finds nothing for 8 of the 34, so the
    // lookup in the action's own device is not one any map would satisfy.
    const elsewhere = actions.map((action) => look(action, c.devices.find((device) => device.id !== action.deviceId)!.map));

    assert.deepEqual(tally(elsewhere), {
      none: 8,
      'same command': 26,
    });
  });

test('one sequence, on an activity map: a command, a delay of 1000 ms and a command, run by a key and by a screen entry, and no device map holds one',
  lab.skipUnless(FULL), () => {
    const c = full();
    const holding = c.maps.filter((map) => map.sequences.length > 0);

    assert.deepEqual(holding.map((map) => [map.kind, map.sequences.length]), [['activity', 1]]);

    const [sequence] = holding[0]!.sequences;

    assert.deepEqual(
      sequence!.steps.map((step) => [step.order, step.kind, step.durationMs]),
      [[1, 'command', undefined], [2, 'delay', 1000], [3, 'command', undefined]],
    );

    // The document states the delay as 1, in seconds; the reader hands on milliseconds, as the engine multiplies.
    assert.equal((sequence!.steps[1]!.source as Record<string, unknown>)['Duration'], 1);

    const runners = holding[0]!.buttons.filter((button) => button.press?.kind === 'sequence');

    assert.deepEqual(runners.map((button) => button.kind).sort(), ['entry', 'key']);
    assert.deepEqual(runners.map((button) => button.press!.sequenceId), [sequence!.id, sequence!.id]);

    // And no other button of any map runs a sequence, on any of its three actions.
    assert.equal(buttons(c).flatMap(actionsOf).filter((action) => action.kind === 'sequence').length, 2);
  });

test('steps added by hand are on one activity: at its start a command, a delay of 2000 ms naming no device and a channel, ordered 4, 5 and 6, and at its end one command',
  lab.skipUnless(FULL), () => {
    const stepped = full().activities.filter((activity) => activity.enter.length > 0 || activity.leave.length > 0);

    assert.equal(stepped.length, 1);

    const [one] = stepped;

    assert.deepEqual(
      one!.enter.map((step) => [step.order, step.kind, step.durationMs]),
      [[4, 'command', undefined], [5, 'delay', 2000], [6, 'channel', undefined]],
    );
    assert.deepEqual(one!.leave.map((step) => [step.order, step.kind]), [[1, 'command']]);

    // The document states the delay as 2, in seconds, and a delay names no device.
    assert.equal((one!.enter[1]!.source as Record<string, unknown>)['Duration'], 2);
    assert.equal(one!.enter[1]!.deviceId, undefined);
  });

test('17 roles in 13 pairs of an activity and a device, three pairs with two roles, each pair agreeing on its orders and its input, no two devices of an activity on one order, and each of the 11 selected inputs one of its device\'s',
  lab.skipUnless(FULL), () => {
    const c = full();
    const roles = c.activities.flatMap((activity) => activity.roles);

    assert.equal(roles.length, 17);
    assert.deepEqual(roles.map((role) => role.nextDevicePowerOnDelay), Array(17).fill(null));

    const pairs = c.activities.flatMap((activity) => activity.devices.map((device) => ({
      device,
      roles: activity.roles.filter((role) => role.deviceId === device.deviceId),
    })));

    assert.deepEqual(
      [pairs.length, pairs.filter((pair) => pair.roles.length > 1).length, pairs.filter((pair) => pair.device.kinds.length > 1).length],
      [13, 3, 3],
    );

    const agreeing = pairs.filter((pair) => (
      new Set(pair.roles.map((role) => JSON.stringify([role.powerOnOrder, role.powerOffOrder, role.input ?? null]))).size === 1
    ));

    assert.equal(agreeing.length, 13);

    for (const activity of c.activities) {
      const on = activity.devices.map((device) => device.role.powerOnOrder);
      const off = activity.devices.map((device) => device.role.powerOffOrder);

      assert.deepEqual([new Set(on).size, new Set(off).size], [on.length, off.length], 'the orders are distinct within an activity');
    }

    const selecting = roles.filter((role) => typeof role.input === 'string' && role.input.length > 0);

    assert.deepEqual([selecting.length, selecting.filter((role) => role.inputKnown).length], [11, 11]);
  });

test('type and group differ on three of the five activities, and the one tuning default, of type 1, holds one of the two channel changing roles',
  lab.skipUnless(FULL), () => {
    const activities = full().activities;
    const changing = (roles: readonly { kind: string }[]): number => roles.filter((role) => role.kind === 'ChannelChangingActivityRole').length;

    assert.equal(activities.length, 5);
    assert.equal(activities.filter((activity) => activity.type !== activity.group).length, 3);

    const tuning = activities.filter((activity) => activity.tuningDefault);

    assert.deepEqual(tuning.map((activity) => [activity.type, changing(activity.roles)]), [[1, 1]]);
    assert.equal(activities.reduce((sum, activity) => sum + changing(activity.roles), 0), 2);
  });

/** Logitech's data model as this repository holds it, `reference/logitech/data-model/model.json`. */
const MODEL = join(import.meta.dirname, '..', '..', '..', '..', '..', 'reference', 'logitech', 'data-model', 'model.json');

test('every activity carries Zones, which Logitech\'s Activity entity does not list, and the entity\'s 25 fields',
  lab.skipUnless(FULL), () => {
    const model = JSON.parse(readFileSync(MODEL, 'utf8')) as { entities: Record<string, { fields: { name: string }[] }> };
    const fields = model.entities['Activity']!.fields.map((field) => field.name);

    assert.equal(fields.length, 25);
    assert.equal(fields.includes('Zones'), false);

    // The documents mark an identifier with a trailing hyphen; the schema does not.
    const carrying = full().activities.filter((activity) => {
      const stated = Object.keys(activity.source).map((key) => key.replace(/-$/, '')).sort();

      return JSON.stringify(stated) === JSON.stringify([...fields, 'Zones'].sort());
    });

    assert.equal(carrying.length, 5);
  });
