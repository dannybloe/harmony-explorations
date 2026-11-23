/**
 * A setup: named devices out of Logitech's catalogue and the activities that use them, as data, and the
 * `SaveActivities` payload that puts one activity on a remote record. `bin/build-setup.ts` sends it.
 * Needs no network, so the payload can be tested on its own.
 *
 * **How MyHarmony makes an activity**, read in its decompiled client in the lab
 * (`work/myharmony/src/`, the activity store, the activity converter and the activity setup wizard) and
 * not yet seen working from here: one call, `UserAccountDirector/SaveActivities`, with the account and a
 * list of activities. There is no list of an activity's devices; the devices are whichever devices its
 * **roles** name, a role being what a device does in that activity (shows the picture, takes the
 * volume, changes channels). A device the activity uses with no other role gets a pass through role, which is
 * how the client adds an HDMI switch. A device's input is set on **every** role of that device, by the
 * input's name as the catalogue states it. Ids, the power on and off order and the activity group are
 * left for the service to assign, which is what the replies captured in the lab show it doing.
 */
import type { ActivityRoleName, Recipe, RecipeActivity, RecipeDevice } from '@freeharmony-sdk/config';

/**
 * One device of a setup: what the remote calls it, and its catalogue entry as `<manufacturer>/<file>`.
 * `poweredOnBetweenActivities` is MyHarmony's "I want to keep this device on when switching Activities
 * and only turn it off when I press the Off button": `IsPoweredOnBetweenActivities` in the device's power
 * feature, read in the client's power settings view. Absent means the default, off.
 *
 * **The codec's type**: a setup file is the codec's recipe,
 * which its `assembleSetup` builds a container from, and the codec cannot import this package, so the shape lives there and this names
 * it. Two copies of one shape are two copies until one of them moves.
 */
export type SetupDevice = RecipeDevice;

/**
 * The roles a device can have in an activity, as the contract names their role types. The codec's list,
 * since the activity composer takes the same roles, `activityFromRoles`, and one vocabulary in two
 * places is two until one of them moves. A device listed with none is a pass through device here too.
 */
export type RoleName = ActivityRoleName;

/** The activity types this setup uses, by the contract's name; `Custom` holds no activity key. */
export const ACTIVITY_TYPES = { WatchTV: 1, WatchDvd: 2, ListenToMusic: 4, Custom: 5 } as const;

/** The codec's activity of a setup, with its type narrowed to the four this package sends. */
export interface SetupActivity extends RecipeActivity {
  readonly type: keyof typeof ACTIVITY_TYPES;
}

/**
 * A setup: the codec's recipe, whose model, screens and choices this package does not send, with its
 * activities' types narrowed to the four it does.
 */
export interface Setup extends Recipe {
  readonly activities: readonly SetupActivity[];
}

const ACTIVITY_CONTRACT = 'Logitech.Harmony.Services.DataContract.Activity';

function id(value: number): { IsPersisted: true; Value: number } {
  return { IsPersisted: true, Value: value };
}

/**
 * The roles of one activity: each role a device has, in the order the setup lists them, and a pass
 * through role for a device listed with no role. `deviceIds` maps a setup's device name to the account's
 * own device id, which is not the catalogue's.
 */
export function activityRoles(activity: SetupActivity, deviceIds: ReadonlyMap<string, number>):
    Record<string, unknown>[] {
  return activity.devices.flatMap(({ device, input, roles }) => {
    const deviceId = deviceIds.get(device);
    if (deviceId === undefined) throw new Error(`${activity.name}: no device called ${device} on the record`);
    // The contract's members in the order the service returns them, `__type` first as its deserialiser
    // requires. The input carries its name only; the service assigns its id.
    return (roles.length === 0 ? ['PassThrough'] : roles).map((role) => ({
      __type: `${role}ActivityRole:#${ACTIVITY_CONTRACT}`,
      DeviceId: id(deviceId),
      Id: null,
      NextDevicePowerOnDelay: null,
      PowerOffOrder: null,
      PowerOnOrder: null,
      SelectedInput: input === undefined ? null : { ChannelNumber: null, Id: null, Name: input },
    }));
  });
}

/**
 * The `SaveActivities` argument for one new activity on `record`. `order` is its place among the
 * record's activities, which the client counts as the activities already saved.
 */
export function saveActivityPayload(activity: SetupActivity, record: number, deviceIds: ReadonlyMap<string, number>,
    order: number): Record<string, unknown> {
  return {
    accountId: id(record),
    activities: [{
      AccountId: id(record),
      ActivityDisplayName: null,
      ActivityGroup: 0,
      ActivityOrder: order,
      DateCreated: null,
      DateModified: null,
      DefaultChannel: null,
      DefaultStation: null,
      DefaultStationName: null,
      EnterActions: [],
      Icon: null,
      Id: null,
      ImageKey: null,
      IsDefault: false,
      IsMultiZone: false,
      IsTuningDefault: false,
      LeaveActions: [],
      Name: activity.name,
      Roles: activityRoles(activity, deviceIds),
      StartScreen: null,
      // Setup, which the client sets just before it saves.
      State: 0,
      SuggestedDisplay: activity.type,
      Type: ACTIVITY_TYPES[activity.type],
    }],
  };
}

/**
 * A device's power feature as `GetUserFeatures` returned it, with the keep on flag set to `on`, as
 * MyHarmony's power settings view saves it: the one feature, marked completed, in a list of its own.
 * Every other member is carried through unchanged, so nothing but the flag can move.
 */
export function keepOnPayload(power: Record<string, unknown>, on: boolean): Record<string, unknown> {
  if (!String(power['__type'] ?? '').startsWith('PowerFeature:')) throw new Error('not a power feature');
  return { deviceFeatures: [{ ...power, IsPoweredOnBetweenActivities: on, State: FEATURE_COMPLETED }] };
}

/** `FeatureState.Completed`, the client's enum, whose two members are not completed and completed. */
const FEATURE_COMPLETED = 1;

/**
 * An activity already on the record, as `ActivityList` returned it, saved again as a `Custom` activity,
 * which holds no activity key. Only that change: the service picks an activity's key from its type, the
 * client never sets the group itself, so the group is cleared with it and everything else is carried
 * through, the id included, so the save replaces the activity rather than adding a second.
 */
export function customPayload(existing: Record<string, unknown>, record: number): Record<string, unknown> {
  if (existing['Id'] === null || existing['Id'] === undefined) throw new Error('the activity has no id to replace');
  return {
    accountId: id(record),
    activities: [{ ...existing, ActivityGroup: 0, SuggestedDisplay: 'Custom', Type: ACTIVITY_TYPES.Custom }],
  };
}

// ---------------------------------------------------------------------------------------------------
// Steps added to an activity's start and end
// ---------------------------------------------------------------------------------------------------
//
// **How MyHarmony saves the steps a person adds to an activity**, read in its decompiled client in the lab,
// `work/myharmony/src/` (the activity setup assembly's view model for adding steps, the converter to the
// account director's contract, and the steps grid of `Web.Library.Common.Controls`, of which only the grid's
// two types are decompiled there).
// On a remote that is not a hub, an activity's power and input steps are not actions at all: they are its
// roles' `PowerOnOrder`, `PowerOffOrder` and `SelectedInput`, and the screen shows them in grids of their own.
// What a person adds goes into two lists of actions, `EnterActions` for the start and `LeaveActions` for the
// end, each action a command to a device, a channel, or a delay of whole seconds (the grid writes 1 for an
// empty delay). The grids number their rows from a seed: the start steps after the power on steps, so with
// three devices powered the first added step is 4; the end steps from 1; and the power off grid's seed is the
// number of end steps, so adding one end step moves every device's power off order up by one, which the
// client then writes back onto the roles. That is why a save of steps also changes the roles.

/** The contract namespace of an activity's actions, as the client's proxy names it. */
const ACTIVITY_ACTION_CONTRACT = 'Logitech.Harmony.Services.DataContract.Activity';

/** One step a person adds to an activity: a command sent to a device, or a pause in whole seconds. */
export type ActivityStep =
  | { readonly kind: 'command'; readonly device: string; readonly command: string }
  | { readonly kind: 'pause'; readonly seconds: number };

/**
 * Steps written as text, `pause:3,KPN:7`: a comma between steps, and each step either `pause:<seconds>` or
 * `<device>:<command>`, the device by its name on the record. The first colon splits, since a device's name
 * may hold a space but no colon. A pause must be a whole number of seconds from 1, which is all the client
 * can enter.
 */
export function parseSteps(text: string): ActivityStep[] {

  const parts = text
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part !== '');

  return parts.map((part) => {

    const at = part.indexOf(':');
    if (at <= 0 || at === part.length - 1) throw new Error(`a step is <device>:<command> or pause:<seconds>, not ${part}`);

    const head = part.slice(0, at).trim();
    const tail = part.slice(at + 1).trim();

    if (head === 'pause') {
      const seconds = Number(tail);
      if (!Number.isInteger(seconds) || seconds < 1) throw new Error(`a pause is whole seconds from 1, not ${tail}`);
      return {
        kind: 'pause',
        seconds,
      };
    }

    return {
      kind: 'command',
      device: head,
      command: tail,
    };
  });
}

/**
 * One step as the account director's contract states an action: `__type` first, which the deserialiser
 * needs to bind the subclass, then the members in the order the service returns them. `Id` is 0 for an
 * action the service has not stored yet, as the grid sets it, and `TargetLevel` is a volume level only a
 * speaker's volume step carries.
 */
export function activityAction(
  step: ActivityStep,
  order: number,
  deviceIds: ReadonlyMap<string, number>,
): Record<string, unknown> {

  if (step.kind === 'pause') {
    return {
      __type: `DelayActivityAction:#${ACTIVITY_ACTION_CONTRACT}`,
      ActionOrder: order,
      Id: 0,
      Duration: step.seconds,
    };
  }

  const deviceId = deviceIds.get(step.device);
  if (deviceId === undefined) throw new Error(`no device called ${step.device} on the record`);

  return {
    __type: `CommandActivityAction:#${ACTIVITY_ACTION_CONTRACT}`,
    ActionOrder: order,
    Id: 0,
    CommandName: step.command,
    DeviceId: id(deviceId),
    TargetLevel: null,
  };
}

/** A role as `ActivityList` returns it, the members the steps' numbering reads. */
interface ListedRole {
  readonly DeviceId?: { readonly Value?: number } | null;
  readonly PowerOnOrder?: number | null;
  readonly PowerOffOrder?: number | null;
}

/**
 * The devices of an activity's roles that hold a number in `field`, each once, in the order of that
 * number, the first role of a device deciding as it does in the client.
 */
function devicesByOrder(roles: readonly ListedRole[], field: 'PowerOnOrder' | 'PowerOffOrder'): number[] {

  const first = new Map<number, number>();

  for (const role of roles) {
    const device = role.DeviceId?.Value;
    const order = role[field];
    if (typeof device !== 'number' || first.has(device)) continue;
    if (typeof order === 'number') first.set(device, order);
  }

  return [...first]
    .sort((a, b) => a[1] - b[1])
    .map((entry) => entry[0]);
}

/**
 * The `SaveActivities` argument that adds `start` and `end` to an activity already on the record, as
 * `ActivityList` returned it, numbered the way the client's grids number them (the comment above). Every
 * other member is carried through, the id included, so the save replaces the activity rather than adding a
 * second. Refused for an activity that already holds steps, which this would replace and never does unseen,
 * and for a command to a device the activity does not use, which the client does not offer.
 *
 * **Not modelled**: the client counts only the devices whose power feature it can switch when it seeds the
 * start numbering; this counts every device with a power on order, which is the same on an activity whose
 * devices all switch.
 */
export function stepsPayload(
  existing: Record<string, unknown>,
  record: number,
  steps: { readonly start: readonly ActivityStep[]; readonly end: readonly ActivityStep[] },
  deviceIds: ReadonlyMap<string, number>,
): Record<string, unknown> {

  const { start, end } = steps;

  if (existing['Id'] === null || existing['Id'] === undefined) throw new Error('the activity has no id to replace');

  const held = [existing['EnterActions'], existing['LeaveActions']].map((list) => (list ?? []) as unknown[]);
  if (held.some((list) => list.length > 0)) {
    throw new Error(`the activity already holds ${held[0]!.length} start and ${held[1]!.length} end steps; refused rather than replaced`);
  }

  if (start.length + end.length === 0) throw new Error('no step to add');

  const roles = (existing['Roles'] ?? []) as ListedRole[];
  const used = new Set(roles.map((role) => role.DeviceId?.Value));

  for (const step of [...start, ...end]) {
    if (step.kind === 'command' && !used.has(deviceIds.get(step.device))) {
      throw new Error(`${step.device} is not a device of this activity`);
    }
  }

  const poweredOn = devicesByOrder(roles, 'PowerOnOrder').length;
  const poweredOff = devicesByOrder(roles, 'PowerOffOrder');

  // The end steps come before the power off steps, so each device's power off order moves up by their count.
  const offOrder = new Map(poweredOff.map((device, k) => [device, end.length + k + 1]));

  const newRoles = roles.map((role) => {
    const device = role.DeviceId?.Value;
    const order = device === undefined ? undefined : offOrder.get(device);
    return order === undefined ? role : { ...role, PowerOffOrder: order };
  });

  const activity = {
    ...existing,
    EnterActions: start.map((step, k) => activityAction(step, poweredOn + k + 1, deviceIds)),
    LeaveActions: end.map((step, k) => activityAction(step, k + 1, deviceIds)),
    Roles: newRoles,
  };

  return {
    accountId: id(record),
    activities: [activity],
  };

}

/** An action as the read back states it, reduced to what a save is judged on. */
function actionShape(action: Record<string, unknown>): string {

  const kind = String(action['__type'] ?? '').split(':')[0];
  const device = (action['DeviceId'] as { Value?: number } | null | undefined)?.Value;

  return JSON.stringify([
    kind,
    action['ActionOrder'],
    action['CommandName'] ?? null,
    device ?? null,
    action['Duration'] ?? null,
  ]);
}

/**
 * The read back's verdict on a save of steps: the activity holds exactly the actions sent, by kind, order,
 * command, device and pause, with an id the service assigned, and its roles hold the power orders sent.
 * Returns what is wrong, or an empty list.
 */
export function stepsSavedProblems(sent: Record<string, unknown>, after: Record<string, unknown>): string[] {

  const problems: string[] = [];

  for (const list of ['EnterActions', 'LeaveActions']) {
    const want = ((sent[list] ?? []) as Record<string, unknown>[]).map(actionShape);
    const stored = (after[list] ?? []) as Record<string, unknown>[];
    const got = [...stored]
      .sort((a, b) => Number(a['ActionOrder']) - Number(b['ActionOrder']))
      .map(actionShape);
    if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`${list} holds ${got.join(' ')}, not ${want.join(' ')}`);
    if (stored.some((action) => typeof action['Id'] !== 'number' || action['Id'] === 0)) problems.push(`an action of ${list} has no stored id`);
  }

  // Each role's device and power orders, in a fixed order, since the read back need not list the roles as sent.
  const orders = (activity: Record<string, unknown>) => JSON.stringify(((activity['Roles'] ?? []) as ListedRole[])
    .map((role) => JSON.stringify([role.DeviceId?.Value, role.PowerOnOrder ?? null, role.PowerOffOrder ?? null]))
    .sort());
  if (orders(after) !== orders(sent)) problems.push(`the roles hold power orders ${orders(after)}, not ${orders(sent)}`);

  return problems;

}

// ---------------------------------------------------------------------------------------------------
// Favourite channels
// ---------------------------------------------------------------------------------------------------
//
// **How MyHarmony saves a favourite channel**, read in its decompiled client in the lab, `work/myharmony/
// src/`, and not yet sent from here. The dashboard's favourites control reads the one device's button map
// with `GetButtonMaps` and puts the account's surface on it (`FavoritesControlViewModel.GetButtonMapsCompleted`
// with `FillSurfaceData`); the add screen makes one `SoftRemoteButton` per channel, whose action is a
// `ButtonChannelAction` carrying the channel as text and the device, labelled with the channel when no label
// is typed, on the menu `FavoriteChannels` (`AddFavoriteChannelsViewModel.AddButton_Click`); the list screen
// numbers the menu's places (`FavoriteChannelsViewModel.OkButton_Click`); and the button mapping store takes
// that device's map as read, drops whatever favourites it held, appends the list and sends the one map with
// `UserButtonMappingManager/SaveButtonMaps` (`ButtonMappingStore.SaveFavoriteChannelList`). So saving one
// channel saves the device's whole map, which is what the replies in the lab show the service doing.
//
// **That is the route of the Harmony One, the 600, 650 and 700 and the 800 series, and not of the Harmony
// 300 or 350.** This said it was the route of every remote until the Harmony 350's setup was saved through it:
// the service accepted the five buttons, and the compile and MyHarmony's own favourites screen ignored them.
// The dashboard sends a Harmony 350 to a screen of its own, `FavouriteChannelsView` in the ButtonMapping task
// package, which saves with `UpdateDeviceModeButtonMaps` onto the device mode map that
// `GetDeviceModeButtonMaps` reads: hard buttons `Fav1` to `Fav5`, each a `ChannelButtonAssignment`. The
// record holds exactly that after MyHarmony's save, `test/service/favourites.test.ts`. The Harmony 300 has its own
// panel again and its save was not traced, so both are refused by `favouriteIndexBase` below until a stage
// sends that operation, behind a door of its own.

/** The button mapping contracts' namespace, as the service's replies name it. */
const BUTTON_MAPPING_CONTRACT = 'Logitech.Harmony.Services.DataContract.UserButtonMapping';
/** The common contracts' namespace, where every identifier type lives. */
const COMMON_CONTRACT = 'Logitech.Harmony.Services.Common.Contracts.Data';

/** The menu a favourite channel's button sits on, the client's own string. */
export const FAVOURITE_MENU = 'FavoriteChannels';

/**
 * `ButtonState.Added`, the client's enum, whose members are default, original, added, modified and deleted,
 * 0 to 4. A new button carries it because the client's list marks every button it gains as added before the
 * save, `StatefulObservableCollection`; a button the service returned carries original, 1.
 */
const BUTTON_ADDED = 2;

/**
 * Where a model's first favourite channel sits on the favourites menu. MyHarmony's favourites list puts an
 * entry called Commands at place 0 on every remote but the Harmony One and the 800 series, numbers the
 * channels after it, and removes it before saving, so on those remotes the channels are saved from place 1;
 * on a Harmony One they start at 0, as the three channels MyHarmony saved on one read back, 0, 1 and 2. A
 * model this has not been read for is refused rather than given either answer, and so are the Harmony 300
 * and 350, whose favourites are not on this menu at all, the comment above.
 */
export function favouriteIndexBase(modelName: string): number {
  if (modelName === 'Harmony One') return 0;
  if (['Harmony 600', 'Harmony 650', 'Harmony 700'].includes(modelName)) return 1;
  if (['Harmony 300', 'Harmony 350'].includes(modelName)) {
    throw new Error(`the ${modelName} keeps its favourite channels on its device mode map, saved with UpdateDeviceModeButtonMaps, which nothing here sends; a SoftRemoteButton saved for it is accepted and ignored`);
  }
  throw new Error(`where the ${modelName}'s favourite channels start on their menu is not read`);
}

/**
 * The `GetButtonMaps` argument for some devices' maps, as the client asks it: the devices as typed
 * identifiers, `__type` first, no activities, the remote's skin, the record as the account, and the
 * surface's number, which is a plain number here and an identifier on a map.
 */
export function getButtonMapsRequest(deviceIds: readonly number[], skin: number, record: number, surface: number):
    Record<string, unknown> {
  return {
    deviceIds: deviceIds.map((value) => ({ __type: `DeviceId:#${COMMON_CONTRACT}`, IsPersisted: true, Value: value })),
    activityIds: [],
    remoteSkinId: skin,
    accountId: id(record),
    surfaceId: surface,
  };
}

/** One favourite channel as it sits on a map: the channel's text, the device it tunes, its menu place. */
export interface FavouriteOnMap {
  readonly channel: string;
  readonly device: number | undefined;
  readonly index: number;
}

/** The favourite channels a map holds, in menu order. A map's own buttons are read, nothing else. */
export function favouritesOnMap(map: Record<string, unknown>): FavouriteOnMap[] {
  const buttons = (map['Buttons'] ?? []) as Record<string, unknown>[];
  return buttons
    .filter((button) => (button['MenuItem'] as { MenuName?: string } | null)?.MenuName === FAVOURITE_MENU)
    .map((button) => {
      const action = (button['ButtonAction'] ?? {}) as { ChannelNumber?: string; DeviceId?: { Value?: number } };
      return {
        channel: String(action.ChannelNumber), device: action.DeviceId?.Value,
        index: (button['MenuItem'] as { IndexInMenu: number }).IndexInMenu,
      };
    })
    .sort((a, b) => a.index - b.index);
}

/**
 * One new favourite channel's button, with the members the service returns for one and in its order,
 * `__type` first in the button and in its action, which the service's deserialiser needs to bind the
 * subclass. What the client leaves unset goes as the contract's default: no button id, which the service
 * assigns, no picture, no long or double press action. The label is the channel itself, which is what the
 * client writes when no label is typed, and the Harmony 300 and 350 have no screen to show another.
 */
export function favouriteButton(channel: string, deviceId: number, index: number): Record<string, unknown> {
  return {
    __type: `SoftRemoteButton:#${BUTTON_MAPPING_CONTRACT}`,
    ButtonAction: {
      __type: `ButtonChannelAction:#${BUTTON_MAPPING_CONTRACT}`,
      EventType: 0,
      Id: 0,
      Order: 0,
      ChannelNumber: channel,
      DeviceId: id(deviceId),
    },
    ButtonDoublePressAction: null,
    ButtonId: 0,
    ButtonLongPressAction: null,
    ButtonState: BUTTON_ADDED,
    FunctionGroupType: 0,
    ButtonImageKey: null,
    ButtonImagePath: null,
    ImageId: null,
    MenuItem: { IndexInMenu: index, MenuName: FAVOURITE_MENU },
    TextOnRemote: channel,
  };
}

/**
 * The `SaveButtonMaps` argument that puts `channels` on a device: the device's map as `GetButtonMaps`
 * returned it, every member and every button carried through in order, the account's surface set on both
 * of its surface members as the client sets them, and one button per channel appended, numbered from
 * `indexBase`. Refused for a map that is not this device's, and for one that already holds favourites,
 * which the client would replace and this never does, so an earlier save is never overwritten unseen.
 *
 * **One difference from the client, deliberate**: the client's list also carries the device's other soft
 * buttons, the very objects already in the map, so its request names each of them twice; the service
 * keeps one, as the Harmony One's map read back with three more buttons and not twice as many. This sends
 * each once, which is the map the service ends up holding.
 */
export function favouritesPayload(map: Record<string, unknown>, deviceId: number, channels: readonly string[],
    surface: number, indexBase: number): Record<string, unknown> {
  if (!String(map['__type'] ?? '').startsWith('DeviceButtonMap:')) throw new Error('not a device\'s button map');
  if ((map['DeviceId'] as { Value?: number } | null)?.Value !== deviceId) throw new Error(`not device ${deviceId}'s map`);
  const held = favouritesOnMap(map);
  if (held.length > 0) {
    throw new Error(`device ${deviceId} already holds ${held.length} favourite channels, ${held.map((one) => one.channel).join(', ')}`);
  }
  if (channels.length === 0) throw new Error('no channel to save');
  if (channels.some((one) => typeof one !== 'string')) throw new Error('a channel is not text');
  const buttons = (map['Buttons'] ?? []) as Record<string, unknown>[];
  return {
    buttonMaps: [{
      ...map,
      ButtonMapSurfaceId: id(surface),
      Buttons: [...buttons, ...channels.map((channel, k) => favouriteButton(channel, deviceId, indexBase + k))],
      SurfaceId: id(surface),
    }],
  };
}

/**
 * The read back's verdict on a save: the device's map is now a stored one, with a number for an
 * identifier, and holds exactly `channels` as favourites, in that order, each tuning this device, with
 * every other button it held before still there. Returns what is wrong, or an empty list.
 */
export function favouritesSavedProblems(before: Record<string, unknown>, after: Record<string, unknown>, deviceId: number,
    channels: readonly string[]): string[] {
  const problems: string[] = [];
  const stored = (after['ButtonMapId'] as { Value?: unknown } | null)?.Value;
  if (typeof stored !== 'number') problems.push('the map has no stored identifier');
  const found = favouritesOnMap(after);
  if (JSON.stringify(found.map((one) => one.channel)) !== JSON.stringify(channels)) {
    problems.push(`the map holds favourites ${found.map((one) => one.channel).join(', ') || 'none'}, not ${channels.join(', ')}`);
  }
  if (found.some((one) => one.device !== deviceId)) problems.push(`a favourite tunes another device than ${deviceId}`);
  const count = (map: Record<string, unknown>) => ((map['Buttons'] ?? []) as unknown[]).length;
  if (count(after) !== count(before) + channels.length) {
    problems.push(`the map held ${count(before)} buttons and holds ${count(after)}, not ${count(before) + channels.length}`);
  }
  return problems;
}
