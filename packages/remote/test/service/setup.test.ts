/**
 * The setup builder's offline half: the `SaveActivities` payload, its door,
 * and the starting setup's own data checked against the catalogue it names; the removal of devices and
 * activities from a record and the save of an activity unchanged, their payloads, refusals and read back
 * verdicts. Nothing here touches the network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { IR_ARCHIVE_SAMPLE } from '@freeharmony-sdk/lab';

import { ServiceRefusal, assertCallAllowed } from '../../src/myharmony.ts';
import { deleteDevicesPayload } from '../../src/harvest.ts';
import {
  activityDifferences, activityRoles, customPayload, deleteActivitiesPayload, keepOnPayload, parseSteps,
  removalPlan, removalProblems, resaveNumberingProblems, resavePayload, saveActivityPayload, stepsPayload,
  stepsSavedProblems, type Setup,
} from '../../src/setup.ts';

const START = JSON.parse(readFileSync(new URL('../../setups/h650-start.json', import.meta.url), 'utf8')) as Setup;
const IDS = new Map(START.devices.map((one, i) => [one.name, 1000 + i]));

test('saving an activity needs its own door, and no other door opens it', () => {
  const others = { MYHARMONY_ALLOW_COMPILE: '1', MYHARMONY_ALLOW_DEVICE_WRITE: '1', MYHARMONY_ALLOW_DELETE: '1' };
  assert.throws(() => assertCallAllowed('SaveActivities', others), ServiceRefusal);
  assert.doesNotThrow(() => assertCallAllowed('SaveActivities', { MYHARMONY_ALLOW_ACTIVITY_WRITE: '1' }));
});

test('an activity\'s roles: one per job, the input on every role of its device, a pass through for a device with no job', () => {
  const kodi = START.activities.find((one) => one.name === 'Kodi kijken')!;
  const roles = activityRoles(kodi, IDS) as { __type: string; DeviceId: { Value: number };
    SelectedInput: { Name: string } | null }[];
  assert.deepEqual(roles.map((one) => [one.__type.split(':')[0], one.DeviceId.Value, one.SelectedInput?.Name ?? null]), [
    ['DisplayActivityRole', IDS.get('LG TV'), 'HDMI 3'],
    ['VolumeActivityRole', IDS.get('LG TV'), 'HDMI 3'],
    ['PlayMovieActivityRole', IDS.get('Kodi'), null],
    ['PassThroughActivityRole', IDS.get('Switch'), 'Input 2'],
  ]);
  // The deserialiser binds a role's subclass only when `__type` comes first.
  for (const role of roles) assert.equal(Object.keys(role)[0], '__type');
  assert.throws(() => activityRoles(kodi, new Map()), /no device called LG TV/);
});

test('the payload names the account twice and carries the activity\'s type, name and place', () => {
  const tv = START.activities.find((one) => one.name === 'TV kijken')!;
  const payload = saveActivityPayload(tv, 16326458, IDS, 2) as { accountId: { Value: number };
    activities: { AccountId: { Value: number }; Name: string; Type: number; SuggestedDisplay: string;
      ActivityOrder: number; State: number; Id: null }[] };
  assert.equal(payload.accountId.Value, 16326458);
  assert.equal(payload.activities.length, 1);
  const [one] = payload.activities;
  assert.deepEqual([one!.AccountId.Value, one!.Name, one!.Type, one!.SuggestedDisplay, one!.ActivityOrder, one!.State, one!.Id],
    [16326458, 'TV kijken', 1, 'WatchTV', 2, 0, null]);
});

test('the starting setup: seven devices, four activities, and every input named as the catalogue names it',
  { skip: IR_ARCHIVE_SAMPLE === undefined ? 'no archive checkout' : false }, () => {
    assert.deepEqual([START.devices.length, START.activities.length], [7, 4]);
    const catalogue = new Map(START.devices.map((one) => {
      const path = join(IR_ARCHIVE_SAMPLE!, 'devices', `${one.device}.json`);
      assert.ok(existsSync(path), one.device);
      const entry = JSON.parse(readFileSync(path, 'utf8')) as { inputs?: { list?: { name: string }[] } };
      return [one.name, new Set((entry.inputs?.list ?? []).map((input) => input.name))];
    }));
    const inputs = START.activities.flatMap((activity) => activity.devices.filter((one) => one.input !== undefined));
    assert.equal(inputs.length, 7);
    for (const { device, input } of inputs) assert.ok(catalogue.get(device)?.has(input!), `${device} has no input ${input}`);
  });

const OPTIONS = JSON.parse(readFileSync(new URL('../../setups/h650-options.json', import.meta.url), 'utf8')) as Setup;

test('saving a device feature needs its own door, and the activity door does not open it', () => {
  const others = { MYHARMONY_ALLOW_COMPILE: '1', MYHARMONY_ALLOW_DEVICE_WRITE: '1', MYHARMONY_ALLOW_ACTIVITY_WRITE: '1' };
  assert.throws(() => assertCallAllowed('SaveUserFeatures', others), ServiceRefusal);
  assert.doesNotThrow(() => assertCallAllowed('SaveUserFeatures', { MYHARMONY_ALLOW_FEATURE_WRITE: '1' }));
});

test('the keep on payload changes the flag and the state and carries every other member through', () => {
  const power = { __type: 'PowerFeature:#Logitech.Harmony.Services.DataContract.UserFeature', DeviceId: { Value: 7 },
    IsPowerAlwaysOn: false, IsPoweredOnBetweenActivities: false, PowerOnDelay: 10000, State: 0 };
  const payload = keepOnPayload(power, true) as { deviceFeatures: Record<string, unknown>[] };
  assert.equal(payload.deviceFeatures.length, 1);
  const [one] = payload.deviceFeatures;
  assert.equal(Object.keys(one!)[0], '__type');
  const changed = Object.keys(power).filter((key) => JSON.stringify(one![key]) !== JSON.stringify(power[key as keyof typeof power]));
  assert.deepEqual(changed, ['IsPoweredOnBetweenActivities', 'State']);
  assert.deepEqual([one!['IsPoweredOnBetweenActivities'], one!['State']], [true, 1]);
  assert.throws(() => keepOnPayload({ __type: 'InputFeature:#x' }, true), /not a power feature/);
});

test('saving an activity as Custom keeps its id and roles and changes its type, display and group only', () => {
  const existing = { AccountId: { Value: 16326458 }, ActivityGroup: 3, Id: { IsPersisted: false, Value: 53989708 },
    Name: 'Muziek', Roles: [{ __type: 'VolumeActivityRole:#x' }], SuggestedDisplay: 'ListenToMusic', Type: 4 };
  const payload = customPayload(existing, 16326458) as { accountId: { Value: number }; activities: Record<string, unknown>[] };
  assert.equal(payload.accountId.Value, 16326458);
  const [one] = payload.activities;
  const changed = Object.keys(existing).filter((key) => JSON.stringify(one![key]) !== JSON.stringify(existing[key as keyof typeof existing]));
  assert.deepEqual(changed, ['ActivityGroup', 'SuggestedDisplay', 'Type']);
  assert.deepEqual([one!['ActivityGroup'], one!['SuggestedDisplay'], one!['Type']], [0, 'Custom', 5]);
  assert.throws(() => customPayload({ ...existing, Id: null }, 16326458), /no id/);
});

test('the options setup is the starting setup with the Denon kept on and Muziek made Custom, and nothing else', () => {
  const strip = (setup: Setup) => JSON.stringify({ devices: setup.devices, activities: setup.activities });
  assert.notEqual(strip(OPTIONS), strip(START));
  const undo: Setup = {
    model: OPTIONS.model,
    devices: OPTIONS.devices.map(({ poweredOnBetweenActivities: _, ...rest }) => rest),
    activities: OPTIONS.activities.map((one) => one.name === 'Muziek' ? { ...one, type: 'ListenToMusic' as const } : one),
  };
  assert.equal(strip(undo), strip(START));
  assert.deepEqual(OPTIONS.devices.filter((one) => one.poweredOnBetweenActivities === true).map((one) => one.name), ['Denon']);
});

/**
 * An activity as `ActivityList` returns one on the Harmony 650's record: three devices, each powered on and
 * off in its own place, the television holding two roles, and no step added yet.
 */
function listedActivity(): Record<string, unknown> {

  const role = (kind: string, device: number, order: number) => ({
    __type: `${kind}ActivityRole:#Logitech.Harmony.Services.DataContract.Activity`,
    DeviceId: { IsPersisted: true, Value: device },
    PowerOffOrder: order,
    PowerOnOrder: order,
  });

  return {
    AccountId: { IsPersisted: true, Value: 16326458 },
    EnterActions: [],
    Id: { IsPersisted: true, Value: 53989706 },
    LeaveActions: [],
    Name: 'TV kijken',
    Roles: [
      role('Display', 1000, 1),
      role('Volume', 1000, 1),
      role('ChannelChanging', 1003, 3),
      role('Volume', 1002, 2),
    ],
  };
}

const STEP_IDS = new Map([['LG TV', 1000], ['Denon', 1002], ['KPN', 1003], ['Kodi', 1004]]);

test('steps written as text: a pause in whole seconds, a command by device and name, a device name with a space', () => {
  assert.deepEqual(parseSteps('pause:3, KPN:7,LG TV:Mute'), [
    { kind: 'pause', seconds: 3 },
    { kind: 'command', device: 'KPN', command: '7' },
    { kind: 'command', device: 'LG TV', command: 'Mute' },
  ]);
  assert.deepEqual(parseSteps(''), []);
  assert.throws(() => parseSteps('pause:0'), /whole seconds from 1/);
  assert.throws(() => parseSteps('pause:1.5'), /whole seconds from 1/);
  assert.throws(() => parseSteps('KPN'), /<device>:<command>/);
  assert.throws(() => parseSteps('KPN:'), /<device>:<command>/);
});

test('start steps are numbered after the power on steps, end steps from 1, and the power off orders move up', () => {
  const payload = stepsPayload(
    listedActivity(),
    16326458,
    { start: parseSteps('pause:3,KPN:7'), end: parseSteps('KPN:3') },
    STEP_IDS,
  ) as { accountId: { Value: number }; activities: Record<string, unknown>[] };

  assert.equal(payload.accountId.Value, 16326458);
  assert.equal(payload.activities.length, 1);
  const [one] = payload.activities;
  const enter = one!['EnterActions'] as Record<string, unknown>[];
  const leave = one!['LeaveActions'] as Record<string, unknown>[];

  // Three devices are powered on, so the first added step is the fourth.
  assert.deepEqual(enter, [
    { __type: 'DelayActivityAction:#Logitech.Harmony.Services.DataContract.Activity', ActionOrder: 4, Id: 0, Duration: 3 },
    {
      __type: 'CommandActivityAction:#Logitech.Harmony.Services.DataContract.Activity',
      ActionOrder: 5,
      Id: 0,
      CommandName: '7',
      DeviceId: { IsPersisted: true, Value: 1003 },
      TargetLevel: null,
    },
  ]);
  assert.deepEqual(leave.map((action) => [action['ActionOrder'], action['CommandName']]), [[1, '3']]);
  for (const action of [...enter, ...leave]) assert.equal(Object.keys(action)[0], '__type');

  // One end step: each device's power off order moves up by one, both of the television's roles alike, and
  // the power on orders stay.
  const roles = one!['Roles'] as { DeviceId: { Value: number }; PowerOnOrder: number; PowerOffOrder: number }[];
  assert.deepEqual(roles.map((role) => [role.DeviceId.Value, role.PowerOnOrder, role.PowerOffOrder]), [
    [1000, 1, 2],
    [1000, 1, 2],
    [1003, 3, 4],
    [1002, 2, 3],
  ]);

  // Everything else is carried through, the id included, so the save replaces the activity.
  const changed = Object.keys(listedActivity()).filter((key) => JSON.stringify(one![key]) !== JSON.stringify(listedActivity()[key]));
  assert.deepEqual(changed, ['EnterActions', 'LeaveActions', 'Roles']);
});

test('steps are refused on an activity that holds steps, for a device the activity does not use, and when there are none', () => {
  const steps = { start: parseSteps('KPN:7'), end: [] };
  const holding = { ...listedActivity(), LeaveActions: [{ ActionOrder: 1 }] };
  assert.throws(() => stepsPayload(holding, 16326458, steps, STEP_IDS), /already holds 0 start and 1 end steps/);
  assert.throws(() => stepsPayload(listedActivity(), 16326458, { start: parseSteps('Kodi:Play'), end: [] }, STEP_IDS),
    /Kodi is not a device of this activity/);
  assert.throws(() => stepsPayload(listedActivity(), 16326458, { start: [], end: [] }, STEP_IDS), /no step to add/);
  assert.throws(() => stepsPayload({ ...listedActivity(), Id: null }, 16326458, steps, STEP_IDS), /no id/);
});

test('the read back of a save of steps passes when it holds what was sent, ids assigned, and names what differs', () => {
  const payload = stepsPayload(
    listedActivity(),
    16326458,
    { start: parseSteps('pause:3,KPN:7'), end: parseSteps('KPN:3') },
    STEP_IDS,
  ) as { activities: Record<string, unknown>[] };
  const sent = payload.activities[0]!;

  // The service assigns ids and may list the actions and the roles in another order.
  const stored = (list: string, first: number): Record<string, unknown>[] => [...(sent[list] as Record<string, unknown>[])]
    .map((action, k) => ({ ...action, Id: first + k }))
    .reverse();
  const after = {
    ...sent,
    EnterActions: stored('EnterActions', 500),
    LeaveActions: stored('LeaveActions', 600),
    Roles: [...(sent['Roles'] as unknown[])].reverse(),
  };
  assert.deepEqual(stepsSavedProblems(sent, after), []);

  const unstored = { ...after, LeaveActions: sent['LeaveActions'] };
  assert.deepEqual(stepsSavedProblems(sent, unstored), ['an action of LeaveActions has no stored id']);

  const longer = { ...after, EnterActions: stored('EnterActions', 500).map((action) => ({ ...action, Duration: action['Duration'] === 3 ? 4 : undefined })) };
  assert.equal(stepsSavedProblems(sent, longer).length, 1);
  assert.match(stepsSavedProblems(sent, longer)[0]!, /^EnterActions holds/);

  const reordered = { ...after, Roles: listedActivity()['Roles'] };
  assert.match(stepsSavedProblems(sent, reordered).join(), /power orders/);
});

// ---------------------------------------------------------------------------------------------------
// Taking devices and activities off a record
// ---------------------------------------------------------------------------------------------------

/** The Harmony 350's record as a dry run read it: eight devices, and one activity using three of them. */
const RECORD_DEVICES = new Map([
  ['LG TV', 1000],
  ['Plasma', 1001],
  ['Denon', 1002],
  ['KPN', 1003],
  ['Kodi', 1004],
  ['Switch', 1005],
  ['Sony HT', 1006],
  ['Knoll', 1007],
]);

test('removing an activity needs its own door, which opens no other write and which no other door opens', () => {

  const others = {
    MYHARMONY_ALLOW_COMPILE: '1',
    MYHARMONY_ALLOW_DEVICE_WRITE: '1',
    MYHARMONY_ALLOW_DELETE: '1',
    MYHARMONY_ALLOW_ACTIVITY_WRITE: '1',
    MYHARMONY_ALLOW_FEATURE_WRITE: '1',
    MYHARMONY_ALLOW_BUTTONMAP_WRITE: '1',
  };
  const door = { MYHARMONY_ALLOW_ACTIVITY_DELETE: '1' };

  assert.throws(() => assertCallAllowed('DeleteActivities', others), ServiceRefusal);
  assert.doesNotThrow(() => assertCallAllowed('DeleteActivities', door));
  assert.throws(() => assertCallAllowed('DeleteDevices', door), ServiceRefusal);
  assert.throws(() => assertCallAllowed('SaveActivities', door), ServiceRefusal);
});

test('the removal bodies: the activity ids as listed, the devices in the form the harvest sends', () => {

  const listed = { ...listedActivity(), Id: { IsPersisted: false, Value: 53989706 } };
  const activities = deleteActivitiesPayload(16321262, [listed]);

  assert.deepEqual(activities, {
    accountId: { IsPersisted: true, Value: 16321262 },
    activityIds: [{ IsPersisted: false, Value: 53989706 }],
  });
  assert.throws(() => deleteActivitiesPayload(16321262, [{ ...listed, Id: null }]), /TV kijken has no id to remove/);

  assert.deepEqual(deleteDevicesPayload(16321262, [1007, 1006]), {
    accountId: { Value: 16321262 },
    deviceIds: [{ Value: 1007 }, { Value: 1006 }],
  });
});

test('a removal plan takes the named activities and devices, and refuses what would leave an activity naming a device gone', () => {

  const tv = listedActivity();
  const plan = removalPlan(
    RECORD_DEVICES,
    [tv],
    ['Knoll', 'LG TV'],
    ['TV kijken'],
  );

  assert.deepEqual(plan.activities, [tv]);
  assert.deepEqual(plan.devices, [{ name: 'Knoll', id: 1007 }, { name: 'LG TV', id: 1000 }]);

  // A device no activity names may go while the activity stays.
  assert.deepEqual(removalPlan(RECORD_DEVICES, [tv], ['Knoll'], []).devices, [{ name: 'Knoll', id: 1007 }]);

  assert.throws(() => removalPlan(RECORD_DEVICES, [tv], [], []), /nothing named/);
  assert.throws(() => removalPlan(RECORD_DEVICES, [tv], ['Philips TV'], []), /no device called Philips TV/);
  assert.throws(() => removalPlan(RECORD_DEVICES, [tv], [], ['Film kijken']), /holds 0 activities called Film kijken/);
  assert.throws(() => removalPlan(RECORD_DEVICES, [tv, tv], [], ['TV kijken']), /holds 2 activities called TV kijken/);
  assert.throws(() => removalPlan(RECORD_DEVICES, [tv], ['Knoll', 'Knoll'], []), /named twice: Knoll/);
  assert.throws(() => removalPlan(RECORD_DEVICES, [tv], ['LG TV'], []), /TV kijken stays and names LG TV/);

  // A device an activity names only in a step is named all the same.
  const stepping = {
    ...tv,
    EnterActions: [{ __type: 'CommandActivityAction:#x', ActionOrder: 4, DeviceId: { Value: 1004 } }],
  };
  assert.throws(() => removalPlan(RECORD_DEVICES, [stepping], ['Kodi'], []), /stays and names Kodi/);

  // Every device going while an activity stays, even one that names none of them.
  const empty = { ...tv, Roles: [] };
  const all = [...RECORD_DEVICES.keys()];
  assert.throws(() => removalPlan(RECORD_DEVICES, [empty], all, []), /every device would go while 1 activities stay/);
});

test('the read back of a removal passes when exactly the named things are gone, and names what is not', () => {

  const tv = listedActivity();
  const film = { ...listedActivity(), Id: { IsPersisted: true, Value: 53989707 }, Name: 'Film kijken' };
  const plan = removalPlan(
    RECORD_DEVICES,
    [tv, film],
    ['Knoll'],
    ['TV kijken'],
  );

  const before = { deviceIds: [...RECORD_DEVICES.values()], activities: [tv, film] };
  const left = [...RECORD_DEVICES.values()].filter((one) => one !== 1007);

  assert.deepEqual(removalProblems(plan, before, { deviceIds: [...left].reverse(), activities: [film] }), []);

  const stillThere = removalProblems(plan, before, { deviceIds: [...RECORD_DEVICES.values()], activities: [film] });
  assert.equal(stillThere.length, 1);
  assert.match(stillThere[0]!, /^the record holds devices .*1007, not/);

  const tooMuch = removalProblems(plan, before, { deviceIds: left, activities: [] });
  assert.deepEqual(tooMuch, ['the record holds activities , not 53989707']);
});

// ---------------------------------------------------------------------------------------------------
// An activity saved again with nothing changed
// ---------------------------------------------------------------------------------------------------

test('saving an activity again sends it exactly as listed, member for member and in order', () => {

  const listed = listedActivity();
  const payload = resavePayload(listed, 16326458) as { accountId: unknown; activities: Record<string, unknown>[] };

  assert.deepEqual(payload.accountId, { IsPersisted: true, Value: 16326458 });
  assert.equal(payload.activities.length, 1);
  assert.equal(JSON.stringify(payload.activities[0]), JSON.stringify(listed));

  // An activity whose steps the steps stage added is numbered as the grids number it, so it may be saved again.
  const stepped = stepsPayload(
    listed,
    16326458,
    { start: parseSteps('pause:3,KPN:7'), end: parseSteps('KPN:3') },
    STEP_IDS,
  ) as { activities: Record<string, unknown>[] };
  assert.deepEqual(resaveNumberingProblems(stepped.activities[0]!), []);

  assert.throws(() => resavePayload({ ...listed, Id: null }, 16326458), /no id to save again/);
});

test('saving an activity again is refused where the screen\'s grids would number it otherwise than it is listed', () => {

  type Role = { PowerOnOrder: number | null };

  /** The listed activity with one role's power on order changed. */
  const withPowerOn = (role: number, order: number) => {
    const activity = structuredClone(listedActivity());
    (activity['Roles'] as Role[])[role]!.PowerOnOrder = order;
    return activity;
  };

  // The television's two roles disagree, and the screen writes one order onto both.
  const split = withPowerOn(1, 2);
  assert.match(resaveNumberingProblems(split).join(), /device 1000's roles hold PowerOnOrder 1 and 2/);
  assert.throws(() => resavePayload(split, 16326458), /would not save this activity as listed/);

  // A gap in the power on orders.
  assert.deepEqual(resaveNumberingProblems(withPowerOn(2, 4)), ['the power on orders hold 1, 2, 4, not 1, 2, 3']);

  // An end step, and the power off orders not after it.
  const end = {
    ...listedActivity(),
    LeaveActions: [{ __type: 'DelayActivityAction:#x', ActionOrder: 1, Duration: 2 }],
  };
  assert.deepEqual(resaveNumberingProblems(end), ['the power off orders hold 1, 2, 3, not 2, 3, 4']);

  // A start step numbered among the power on steps.
  const start = {
    ...listedActivity(),
    EnterActions: [{ __type: 'DelayActivityAction:#x', ActionOrder: 2, Duration: 2 }],
  };
  assert.deepEqual(resaveNumberingProblems(start), ['the start steps hold 2, not 4']);
});

test('two reads of an activity differ field by field, a role matched by its kind and device whatever the listing order', () => {

  const before = listedActivity();

  const reversed = { ...before, Roles: [...(before['Roles'] as unknown[])].reverse() };
  assert.deepEqual(activityDifferences(before, reversed), []);
  assert.deepEqual(activityDifferences(before, structuredClone(before)), []);

  const roles = structuredClone(before['Roles']) as { PowerOnOrder: number }[];
  roles[2]!.PowerOnOrder = 1;
  const after = { ...before, DateModified: '/Date(2)/', Roles: roles };

  assert.deepEqual(activityDifferences(before, after), [
    'DateModified: absent -> "/Date(2)/"',
    'Roles, ChannelChangingActivityRole of device 1003, PowerOnOrder: 3 -> 1',
  ]);

  const fewer = { ...before, Roles: (before['Roles'] as unknown[]).slice(0, 3) };
  assert.deepEqual(activityDifferences(before, fewer), ['Roles, VolumeActivityRole of device 1002: present -> absent']);
});
