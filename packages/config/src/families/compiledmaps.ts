/**
 * **What the maps of a compiled family share**: the three members of `FamilyMaps` that a family whose
 * build composes catalogue devices and derives its activities' keys from roles answers by the same functions its build
 * runs, so what an application is shown for a key before anything is built is what the build binds there. Each family
 * states only what is its own, its words for its scans, its hard key table and its activity key rules, and asks these.
 *
 * **Why each half is one derivation and not a copy of the build's.**
 *
 * * **A device's commands** are the shared catalogue composer's judgement, `catalogueCommandsCarried`, the one
 *   `catalogueDevicePlan` takes a whole device's commands by: every name of the codeset once, carried where its code
 *   composes.
 * * **A device's default map** is the compiler's layout over every command, carried or not, `deviceModeLayout`, with
 *   what the configuration cannot carry dropped, `carriedLayout`: the rule `composeCatalogueDevice` lays a whole device
 *   out by, so a key whose command is dropped is left unbound and nothing moves onto it.
 * * **An activity's default map** is the rule of two roles over its devices' own maps, `activityKeysOfDevices`, the
 *   function the build's `activityKeysFromRoles` calls with the same rules read off a container, given here each
 *   device's default map with its keys in the family's words and the two devices the activity's roles name,
 *   `keyDevicesOfRoles`.
 *
 * **What a family still says for itself**: the words of its scans, since a scan with no word would be a key the build
 * binds and the maps cannot name; and whether a screen entry is drawn as a name the rule looks for, since each family's
 * pages draw a name their own way and the maps read no container.
 *
 * Generic: nothing here names a remote. Asked by the Harmony One's maps, `families/harmony-one/recipemaps.ts`, and the
 * Harmony 600, 650 and 700's, `families/harmony-600-650-700/recipemaps.ts`, the two compiled families whose builds lay
 * a device out by `composeCatalogueDevice` and an activity's keys out by `activityKeysFromRoles`.
 */
import type { CatalogueSource } from '../catalogue/catalogue.ts';
import {
  activityKeysOfDevices,
  keyDevicesOfRoles,
  type ActivityKeyRules,
  type KeyRuleDevice,
} from '../compose/activityroles.ts';
import { catalogueCommandsCarried, learnedCodesOf } from '../compose/composecatalogue.ts';
import { carriedLayout, deviceModeLayout, type HardKey } from '../compose/devicemode.ts';
import { RecipeError, type RecipeDevice } from '../recipe/recipe.ts';
import type {
  ActivityMap,
  ActivityMapBinding,
  DeviceMap,
  DeviceMapBinding,
  MapActivity,
  MapCommand,
  MapDeviceView,
} from './maps.ts';

/**
 * **A document's device's commands as a compiled family carries them**, `FamilyMaps.commands`: its catalogue entry as
 * the build reads it, `<manufacturer>/<model>`, every command once in the definition's order with whether its code
 * composes, and then the device's codes held as pulses the definition has no command for, each carried, since its
 * record is built as stated, `learnedCodesOf`. A code in the catalogue's notation of a person's own is not counted: no
 * compiled build reads one yet, and every build refuses a document stating one, `refuseUnbuiltFields`.
 */
export function catalogueDeviceCommands(device: RecipeDevice, catalogue: CatalogueSource): MapCommand[] {

  const [manufacturer, model] = device.device.split('/');
  if (manufacturer === undefined || model === undefined) {
    throw new RecipeError(`${device.name}'s device is not <manufacturer>/<model>`);
  }

  // A repeat count the person states decides which codes compose, as the build composes them.
  const stated = device.timing === undefined ? undefined : { timing: device.timing };

  return catalogueCommandsCarried(
    catalogue,
    manufacturer,
    model,
    learnedCodesOf(device),
    stated,
  );

}

/**
 * **A device's default map by a family's hard keys**, `FamilyMaps.deviceMap`: the compiler's layout over every command
 * with `hardKeys`, the family's `Family.deviceModeKeys`, what is not carried dropped from both halves, `carriedLayout`,
 * and each scan turned into the family's word for it by `wordOf`, a short press each. A scan the hard keys bind that has
 * no word would be a key the build binds and the maps cannot name, so it is refused rather than left out, naming
 * `family`. The screen carries no label, since a compiled family draws a command's label from its name.
 */
export function hardKeysDeviceMap(
  commands: readonly MapCommand[],
  hardKeys: readonly HardKey[],
  wordOf: (scan: number) => string | undefined,
  family: string,
): DeviceMap {

  const carried = new Set(commands.filter((one) => one.carried).map((one) => one.name));
  const layout = carriedLayout(deviceModeLayout(commands.map((one) => one.name), hardKeys), carried);

  const keys: DeviceMapBinding[] = [];
  for (const [scan, command] of layout.keys) {
    const key = wordOf(scan);
    if (key === undefined) throw new RecipeError(`${family}'s hard keys bind scan ${scan}, which has no word`);
    keys.push({ key, press: 'short', command });
  }

  return { keys, screen: layout.screen.map((command) => ({ command })) };

}

/**
 * One device's default map as the activity rule reads it: its keys by word, short presses alone since the rule binds
 * presses, and its screen's commands in order, each drawn as a name where the family's `draws` says.
 */
function ruleDevice(
  view: MapDeviceView,
  draws: (entry: { readonly command: string; readonly label?: string }, name: string) => boolean,
): KeyRuleDevice<string, string> {

  const keys = new Map(view.map.keys
    .filter((one) => one.press === 'short')
    .map((one) => [one.key, one.command]));

  return {
    keys,
    screen: () => view.map.screen.flatMap((one) => ('command' in one
      ? [{ command: one.command, draws: (name: string) => draws(one, name) }]
      : [])),
  };

}

/**
 * **An activity's default map by its devices' roles**, `FamilyMaps.activityMap`: the two devices its keys follow, from
 * its devices' roles, `keyDevicesOfRoles`, the rule over their **default** maps, `deviceOf`, with the family's rules in
 * its words, and each key bound to the command of the device it came from, a short press. The screen is empty: a
 * compiled family's build puts on an activity's working screen what the document states and nothing else.
 */
export function ruleActivityMap(
  activity: MapActivity,
  deviceOf: (device: string) => MapDeviceView,
  rules: ActivityKeyRules<string>,
  draws: (entry: { readonly command: string; readonly label?: string }, name: string) => boolean,
): ActivityMap {

  const { volume, control } = keyDevicesOfRoles(activity.devices, (one) => one.device);
  const keys = activityKeysOfDevices(
    rules,
    control === undefined ? undefined : ruleDevice(deviceOf(control), draws),
    volume === undefined ? undefined : ruleDevice(deviceOf(volume), draws),
  );

  // The rule says which of the two devices each key's command is of; the device it names is there, since it gave it.
  const bindings: ActivityMapBinding[] = [...keys].map(([key, one]) => ({
    key,
    press: 'short',
    command: one.command,
    device: (one.from === 'control' ? control : volume) as string,
  }));

  return { keys: bindings, screen: [] };

}
