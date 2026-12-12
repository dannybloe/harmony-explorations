/**
 * **The Harmony Touch's maps in the one document shape every model shares**: its places, the default maps the family
 * derives, a document of version 2 turned into the setup the Touch's composer builds, and an old document with a
 * Touch's own block described in the new shape.
 *
 * **Why this module exists.** The toolkit's changes are written for the shape every model shares and would not reach a
 * block of the Touch's own, `Recipe.touch`, stating every key, every screen entry, every identifier and every delay. So
 * the Touch's document is that shared shape: a person's choices as ordinary fields, and everything else derived by the
 * family. This module is the family's half of that:
 *
 * * **`TOUCH_MAPS`**, the family's `FamilyMaps`, `families/maps.ts`: the places a person can bind, the commands the family
 *   carries for a device, and the default maps of a device and of an activity, each by calling the rule in
 *   `defaultmaps.ts`. Nothing here derives a map a second time; it only turns the rule's answer into the interface's
 *   words and back.
 * * **`touchSetupOfDocument`**, a document of version 2 to the `TouchSetup` that `composeTouchSetup` in `setup.ts` builds,
 *   through the shared `resolveMaps`, so what an application is shown of a key is what is built. The Touch's build,
 *   `buildTouchDocuments` in `fromnothing.ts`, starts here.
 * * **`describeTouchDocument`**, the converter: a setup file of the earlier form, with a Touch's own block, read by
 *   `earlierform.ts`, to the smallest document of version 2 that says the same, by comparing the block with the derived
 *   defaults and stating only what differs.
 *
 * **The places, in the words every model's drawing uses.** A key is named as `reference/silhouettes/touch.svg` names it,
 * so one choice of a key means the same key on every model that has it: the 26 keys a Touch's documents bind, the
 * drawing's `Dvr` among them, which the documents spell `DVR` (`DOCUMENT_KEYS` below, the one place the two spellings
 * meet); the number pad's places as keys named as the Harmony One's keys are, `Number0` to `Number9`, `NumberPlus`
 * left of 0 and `Enter` right of it, the One's words for the same three keys, so one `setKey` names the same key on
 * both models; and the five gestures by the names the
 * documents already give them, `SwipeUp`, `SwipeDown`, `SwipeLeft`, `SwipeRight` and `Tap`, which are the names this
 * interface asks for, so no name had to be chosen. Off, and the two touch zones Home and Favorites, are listed and not
 * built: the remote acts on them itself, `reference/remotes/harmony-touch/keys.md`.
 *
 * **The presses each place has**, read in the reference: a key a short press and a long press, chosen by how long it is
 * down, a property of the key, and no double press, which the engine reads only for home control rocker keys; a pad
 * place a tap alone, since the pad sends each tap as one request with no hold; a gesture a tap, a hold and a double tap,
 * `reference/architectures/harmony-touch/activities-and-buttons.md`. A key and a pad place can be bound by a device's
 * own map and by an activity's; a gesture by an activity's alone, since the documents measured put gestures on every
 * activity but the Custom one and on no device map.
 *
 * **Which architectures**: the Harmony Touch alone, firmware 4.15.330; its firmware reports 17 and Logitech's templates
 * file it under 18. Nothing here sends anything.
 */
import { ArchiveError } from '../../catalogue/archive.ts';
import type { CatalogueSource } from '../../catalogue/catalogue.ts';
import type { DeviceChannelTuning, DriveStep } from '../../catalogue/driving.ts';
import { IconError } from '../../drawing/icons.ts';
import { statedCode, statedProtocol } from '../../infrared/stated.ts';
import { notBuilt } from '../../support/contract.ts';
import {
  binds, resolveMaps, type ActivityMap, type ActivityMapBinding, type DeviceMap, type DeviceMapBinding, type DeviceMapEntry,
  type FamilyMaps, type MapActivity, type MapCommand, type MapDeviceView, type MapPlace, type MapScreenEntry,
  type ResolvedKey, type ResolvedOwner,
} from '../maps.ts';
import {
  changesChannels, favouriteChannel, favouritesShownBy, readRecipe, recipeToBuild, refuseEarlierTouchBlock, stepsOutsideTheActivity, type BuildRefusal, type Recipe, type RecipeActivity, type RecipeActivityStep, type RecipeChannelStep, type RecipeCommandStep, type RecipeDevice, type RecipeFavourites, type RecipeKey,
  type RecipeKeyAction, type RecipePress, type RecipeScreenCommand, type RecipeScreenItem, type RecipeSequence, type RecipeSetting,
} from '../../recipe/recipe.ts';
import {
  ACTIVITY_GROUPS, ACTIVITY_START_SCREENS, ACTIVITY_TYPES, BUTTON_KEYS, ComposeRefusal, GESTURE_KEYS, OWN_IDS,
  type ActivityTypeName, type OwnActivity, type OwnActivityStep, type OwnButton, type OwnPress, type OwnSequence,
  type TouchButtonKey, type TouchGestureKey,
} from './compose.ts';
import {
  defaultActivityGestures, defaultActivityKeys, defaultActivityNumberPad, defaultDeviceEntries, defaultDeviceKeys,
  LEFT_LABEL, LEFT_SLOT, LIST_GROUP, PAD_GROUP, PAD_KEYS, PAD_OPENER_GROUP, PAD_OPENER_LABEL, RIGHT_LABEL, RIGHT_SLOT,
  type DefaultActivityButton, type DefaultDeviceKeys, type DefaultEntry, type DeviceMapView,
} from './defaultmaps.ts';
import { ourActivityPicture } from './activitypicture.ts';
import { touchAlwaysSendRefusals, touchCommandKey } from './archivedevice.ts';
import { definitionOfRow, isDefinitionRefusal, keyCodeText } from './definition.ts';
import type { IrProtocol } from './documents.ts';
import { catalogueOfEarlierSetupFile, setupOfEarlierSetupFile, type EarlierTouchSetupFile } from './earlierform.ts';
import { FAVOURITES_LIMIT } from './favourites.ts';
import { HARMONY_TOUCH_MODEL, roleKindsOf } from './fromnothing.ts';
import {
  BACKGROUND_COLOUR,
  BACKGROUND_CONTRAST,
  backgroundColourRefusal,
  backgroundContrastRefusal,
  leastContrastOf,
  SETTING_ROWS,
  settingText,
  TOUCH_SETTINGS,
} from './settings.ts';
import type { SetupButton, SetupChannelTuning, SetupDevice, SetupPress, TouchSetup } from './setup.ts';

const refuse = (message: string): never => {
  throw new ComposeRefusal(message);
};

/**
 * The key and address of the picture of `icon` an activity, `what`, names, `ourActivityPicture`; refused in plain words
 * for a name the icon set does not have, which the check lists where the set was supplied.
 */
function activityPictureOf(icon: string, what: string): { readonly imageKey: string; readonly baseImageUri: string } {

  try {
    const drawn = ourActivityPicture(icon);

    return { imageKey: drawn.imageKey, baseImageUri: drawn.baseImageUri };
  } catch (error) {
    if (error instanceof IconError) return refuse(`${what}'s icon ${icon} is not one of Material Design Icons`);
    throw error;
  }

}

/**
 * A table built on its first use rather than when the module loads. **This module is loaded inside a cycle**: the
 * family object imports it, the registry imports the family object, and modules this one imports reach the registry,
 * so a table built at load from another module's constants can meet them before they are set. Built on first use, it
 * only ever meets them set.
 */
function once<T>(make: () => T): () => T {
  let made: { readonly value: T } | undefined;
  return () => (made ??= { value: make() }).value;
}

// ---------------------------------------------------------------------------------------------------
// The places
// ---------------------------------------------------------------------------------------------------

/**
 * **The one place the drawing's word for a key and the documents' word meet**: a key whose two spellings differ, by the
 * documents' spelling. The drawing names the key `Dvr`, as it reads the printed DVR, and a Touch's documents write
 * `DVR`; every other key is spelt alike in both. A key is a place by the drawing's word everywhere a document of
 * version 2 or an application names it, and by the documents' word only inside the documents this family composes.
 */
const DOCUMENT_KEYS: Readonly<Partial<Record<TouchButtonKey, string>>> = { DVR: 'Dvr' };

/** The place a key of the documents is, by the drawing's word. */
export function placeOfTouchKey(key: TouchButtonKey): string {
  return DOCUMENT_KEYS[key] ?? key;
}

/** The key of the documents a place is, or undefined where the place is no key of theirs. */
export function touchKeyOfPlace(place: string): TouchButtonKey | undefined {
  return BUTTON_KEYS.find((key) => placeOfTouchKey(key) === place);
}

/** One place of the number pad: its word, its slot, the label a person's choice there is given, and what the pad draws there. */
interface PadPlace {
  readonly key: string;
  readonly slot: number;
  readonly label: string;
  readonly draws: readonly string[];
}

/**
 * The number pad's places, one for each key of `PAD_KEYS` in `defaultmaps.ts`, named as the Harmony One names the same
 * keys: the digits `Number0` to `Number9`, the key left of 0 `NumberPlus` and the key right of 0 `Enter`. The word is
 * the place's and not a command's: the commands the pad draws on the key right of 0 keep their own names, `Enter`,
 * `NumberEnter`, `#` and `ENT`. A person's choice there is labelled as the rule labels the key.
 */
const padPlaces = once((): readonly PadPlace[] => PAD_KEYS.map((key): PadPlace => {
  if (key.slot === LEFT_SLOT) return { key: 'NumberPlus', slot: key.slot, label: LEFT_LABEL, draws: key.draws };
  if (key.slot === RIGHT_SLOT) return { key: 'Enter', slot: key.slot, label: RIGHT_LABEL, draws: key.draws };
  return { key: `Number${key.draws[0]!}`, slot: key.slot, label: key.draws[0]!, draws: key.draws };
}));

/** The pad's place at a slot of its numbering, or undefined where the pad has none there. */
function padPlaceAt(slot: number): string | undefined {
  return padPlaces().find((one) => one.slot === slot)?.key;
}

/** A pad place's slot, or undefined where the place is not the pad's. */
function slotOfPadPlace(place: string): number | undefined {
  return padPlaces().find((one) => one.key === place)?.slot;
}

/**
 * Why a key the remote binds itself takes no choice, `reference/remotes/harmony-touch/keys.md`: Off is the firmware's
 * `PowerOffActivity`, and Home and Favorites are zones of the touch sensor rather than keys; none is among the 26 names
 * a Touch's documents bind.
 */
const REMOTE_PLACES: readonly { readonly key: string; readonly why: string }[] = [
  { key: 'Off', why: 'the remote ends the running activity on it itself, and no map binds it' },
  { key: 'Home', why: 'a zone of the touch sensor that the screens act on themselves, and no map binds it' },
  { key: 'Favorites', why: 'a zone of the touch sensor that the screens act on themselves, and no map binds it' },
];

/**
 * Every place of a Harmony Touch, in this order: its 26 keys a map binds, in the documents' order with the drawing's
 * words, then the three the remote binds itself, then the pad by its numbering, then the five gestures.
 */
const touchPlaces = once((): readonly MapPlace[] => [
  ...BUTTON_KEYS.map((key): MapPlace => ({ key: placeOfTouchKey(key), surface: 'keypad', presses: ['short', 'held'], boundBy: 'both', built: true })),
  ...REMOTE_PLACES.map((one): MapPlace => ({ key: one.key, surface: 'keypad', presses: ['short'], boundBy: 'remote', built: false, why: one.why })),
  ...padPlaces().map((one): MapPlace => ({ key: one.key, surface: 'pad', presses: ['short'], boundBy: 'both', built: true })),
  ...GESTURE_KEYS.map((key): MapPlace => ({ key, surface: 'gesture', presses: ['short', 'held', 'double'], boundBy: 'activity', built: true })),
]);

// ---------------------------------------------------------------------------------------------------
// The commands the family carries
// ---------------------------------------------------------------------------------------------------

/** A catalogue entry's two halves, `<manufacturer slug>/<file>`, as `deviceRecordOfArchive` splits it. */
function entryOf(entry: string): { readonly slug: string; readonly file: string } {
  const slash = entry.indexOf('/');
  if (slash <= 0 || slash === entry.length - 1) refuse(`"${entry}" is not a catalogue entry, a manufacturer and a file joined by a slash`);
  return { slug: entry.slice(0, slash), file: entry.slice(slash + 1) };
}

/**
 * Whether the family can write a keycode, by the same steps `deviceRecordOfArchive` takes: the code reads as a family
 * and numbers, our rhythm table holds a row of that family, the row writes as a definition, and the numbers write into
 * it. The id given the definition here is a placeholder, since only whether it writes is asked; each family's answer is
 * kept, since a device's commands mostly share one.
 */
function carrier(): (keycode: string) => boolean {
  const definitions = new Map<string, IrProtocol | undefined>();
  return (keycode) => {
    const code = statedCode(keycode);
    if (code === undefined) return false;
    if (!definitions.has(code.family)) {
      const row = statedProtocol(code.family);
      const written = row === undefined ? undefined : definitionOfRow(row, OWN_IDS.first);
      definitions.set(code.family, written === undefined || isDefinitionRefusal(written) ? undefined : written);
    }
    const definition = definitions.get(code.family);
    return definition !== undefined && typeof keyCodeText(code, definition) === 'string';
  };
}

/** A device's catalogue commands, each its name and keycode, from its entry. */
function catalogueCommands(device: RecipeDevice, catalogue: CatalogueSource): readonly { readonly name: string; readonly keycode: string }[] {
  const { slug, file } = entryOf(device.device);
  const found = catalogue.device(slug, file);
  if (found.codeset === undefined) refuse(`${device.device}: the catalogue holds no codes for it`);
  return catalogue.commands(found.codeset!);
}

// ---------------------------------------------------------------------------------------------------
// The default maps, in the interface's words, from the rule
// ---------------------------------------------------------------------------------------------------

/** A device's default map from its carried commands: the rule's keys, its pad as pad places, and its list. */
function touchDeviceMap(commands: readonly MapCommand[]): DeviceMap {
  const names = commands.filter((one) => one.carried).map((one) => one.name);
  const keys: DeviceMapBinding[] = [];
  for (const [key, bound] of Object.entries(defaultDeviceKeys(names)) as [TouchButtonKey, { press: string; longPress?: string }][]) {
    keys.push({ key: placeOfTouchKey(key), press: 'short', command: bound.press });
    if (bound.longPress !== undefined) keys.push({ key: placeOfTouchKey(key), press: 'held', command: bound.longPress });
  }
  const entries = defaultDeviceEntries(names);
  const screen: DeviceMapEntry[] = [];
  for (const entry of entries) {
    if (entry.group === PAD_GROUP) {
      // The rule's pad entries always send a command; the opener is the list's.
      keys.push({ key: padPlaceAt(entry.index)!, press: 'short', command: entry.press as string, label: entry.entry });
      continue;
    }
    // The list and the opener share one numbering and the rule writes them in it, so their order is the list's.
    screen.push(typeof entry.press === 'string'
      ? { command: entry.press, ...(entry.entry === entry.press ? {} : { label: entry.entry }) }
      : { label: entry.entry, client: entry.press.client });
  }
  return { keys, screen };
}

/**
 * A device's default map as the activity's rule reads it, `DeviceMapView` of `defaultmaps.ts`: the keys by the
 * documents' words and the pad by its numbering. A translation of the interface's map back to the rule's own form,
 * never the rule run again, so an activity reads the same default map a device page is shown.
 */
function ruleViewOf(view: MapDeviceView): DeviceMapView {
  const keys: DefaultDeviceKeys = {};
  const pad: DefaultEntry[] = [];
  for (const binding of view.map.keys) {
    const key = touchKeyOfPlace(binding.key);
    if (key !== undefined) {
      const was = keys[key];
      keys[key] = binding.press === 'held' ? { press: was?.press ?? '', longPress: binding.command } : { ...was, press: binding.command };
      continue;
    }
    const slot = slotOfPadPlace(binding.key);
    if (slot !== undefined) pad.push({ entry: binding.label ?? binding.command, index: slot, group: PAD_GROUP, press: binding.command });
  }
  return { commands: view.commands.filter((one) => one.carried).map((one) => one.name), keys, pad: pad.sort((a, b) => a.index - b.index) };
}

/** An activity's default map from the rule: its keys, its gestures and its pad, and an empty list, which the rule does not state. */
function touchActivityMap(activity: MapActivity, deviceOf: (device: string) => MapDeviceView): ActivityMap {
  const views = new Map<string, DeviceMapView>();
  const mapOf = (device: string): DeviceMapView => {
    const known = views.get(device);
    if (known !== undefined) return known;
    const view = ruleViewOf(deviceOf(device));
    views.set(device, view);
    return view;
  };
  const rule = { type: activity.type, devices: activity.devices };
  const keys: ActivityMapBinding[] = [];
  const bindingsOf = (place: string, button: DefaultActivityButton): void => {
    keys.push({ key: place, press: 'short', device: button.press.device, command: button.press.command });
    if (button.longPress !== undefined) keys.push({ key: place, press: 'held', device: button.longPress.device, command: button.longPress.command });
    if (button.doublePress !== undefined) keys.push({ key: place, press: 'double', device: button.doublePress.device, command: button.doublePress.command });
  };
  for (const [key, button] of Object.entries(defaultActivityKeys(rule, mapOf)) as [TouchButtonKey, DefaultActivityButton][]) bindingsOf(placeOfTouchKey(key), button);
  for (const [gesture, button] of Object.entries(defaultActivityGestures(rule, mapOf)) as [string, DefaultActivityButton][]) bindingsOf(gesture, button);
  for (const entry of defaultActivityNumberPad(rule, mapOf)) {
    keys.push({ key: padPlaceAt(entry.index)!, press: 'short', device: entry.press.device, command: entry.press.command, label: entry.entry });
  }
  return { keys, screen: [] };
}

/** The opening screen that shows the favourite channels, `FamilyMaps.favouritesScreen`. */
const FAVOURITES_SCREEN = 'Favorites';

/**
 * **The Harmony Touch's maps**: its places, the commands it carries for a device, and the default maps,
 * each from `defaultmaps.ts`'s rule. The skin is not asked, since the Touch is one model.
 */
export const TOUCH_MAPS: FamilyMaps = {
  places: () => touchPlaces(),
  commands: (device, catalogue) => {
    const carries = carrier();
    // A code held as pulses is carried as a raw code, `learnedRawOf`, after the catalogue's commands, and stands over
    // the catalogue's of its name without regard to case, as the device's record writes them, `touchCommandKey`.
    const held = Object
      .entries(device.commands ?? {})
      .filter((entry) => entry[1].code !== undefined && 'learned' in entry[1].code)
      .map((entry) => entry[0]);
    const over = new Set(held.map(touchCommandKey));
    const listed = catalogueCommands(device, catalogue)
      .filter((one) => !over.has(touchCommandKey(one.name)))
      .map((one) => ({ name: one.name, carried: carries(one.keycode) }));
    return [...listed, ...held.map((name) => ({ name, carried: true }))];
  },
  deviceMap: (commands) => touchDeviceMap(commands),
  activityMap: (activity, deviceOf) => touchActivityMap(activity, deviceOf),
  // The opening screen that shows the favourite channels, which only the activity showing them opens on.
  favouritesScreen: FAVOURITES_SCREEN,
  // A person's choice on a pad place that the pad would draw on no key, which the build refuses, `refuseUndrawnChoice`:
  // asked of that same check here, so the toolkit refuses the choice where it is made and its check lists one a
  // document holds, with the build's own sentence. A device's commands are spelt as the engine finds them, without
  // regard to case; where the document does not say which a device has, the command is taken as it is named.
  refusedChoice: (_skin, choice) => {
    const pad = padPlaces().find((one) => one.key === choice.key);
    if (pad === undefined) return undefined;
    const spelling = (device: string): Spelling => {
      const names = choice.commandsOf(device);
      if (names === undefined) return (command) => command;
      const known = new Map<string, string>();
      for (const name of names) if (!known.has(name.toLowerCase())) known.set(name.toLowerCase(), name);
      return (command) => known.get(command.toLowerCase());
    };
    try {
      refuseUndrawnChoice(pad, { key: choice.key, surface: 'pad', press: choice.press, action: choice.action, isDefault: false }, spelling, choice.what);
      return undefined;
    } catch (error) {
      if (error instanceof ComposeRefusal) return error.message;
      throw error;
    }
  },
  // The words the build takes for the screen an activity opens on, the list it refuses any other word against.
  openingScreens: ACTIVITY_START_SCREENS,
};

// ---------------------------------------------------------------------------------------------------
// A document of version 2 to the setup the composer builds
// ---------------------------------------------------------------------------------------------------

/**
 * **Where the ids of ours a document's toolkit ids become start**, one hundred apart: the toolkit's `d3` is device
 * 900000103, `a2` activity 900000202, `s1` sequence 900000301, and the n-th infrared family the devices name is under
 * protocol id 900000400 and n. These are the numbers the bench setup's block states, so a document converted from it
 * keeps every id the remote knows. Each kind holds 99, which the Touch's fifteen devices stay well inside.
 */
const ID_BASES = { device: 900_000_100, activity: 900_000_200, sequence: 900_000_300, protocol: 900_000_400 } as const;
const ID_LETTERS = { device: 'd', activity: 'a', sequence: 's' } as const;
const MOST_OF_A_KIND = 99;

/**
 * The id of ours a toolkit id is, or a refusal where the document gives none of the toolkit's exact form: the kind's
 * letter and a number from 1 with no leading zero. **The exact form, because two spellings of one number would be one
 * id on the remote**: `d1` and `d01` both give 900000101, and the composer would refuse the second only as a device
 * already given, far from the document's mistake.
 */
function ourId(kind: keyof typeof ID_LETTERS, id: string | undefined, what: string): number {
  const match = id === undefined ? null : new RegExp(`^${ID_LETTERS[kind]}([1-9][0-9]*)$`).exec(id);
  const n = match === null ? 0 : Number(match[1]);
  if (n < 1 || n > MOST_OF_A_KIND) {
    const given = id === undefined ? 'has no id' : `has the id ${id}, which is not`;
    refuse(`${what} ${given} of the toolkit's form, ${ID_LETTERS[kind]}1 to ${ID_LETTERS[kind]}${MOST_OF_A_KIND} with no leading zero, which its id on the remote is derived from; the toolkit's open gives one`);
  }
  return ID_BASES[kind] + n;
}

/** The toolkit id an id of ours is, the inverse of `ourId`, or a refusal where the id is outside the kind's hundred. */
function toolkitId(kind: keyof typeof ID_LETTERS, id: number, what: string): string {
  const n = id - ID_BASES[kind];
  if (!Number.isInteger(n) || n < 1 || n > MOST_OF_A_KIND) refuse(`${what}'s id ${id} is not one a document's id can give back, ${ID_BASES[kind] + 1} to ${ID_BASES[kind] + MOST_OF_A_KIND}`);
  return `${ID_LETTERS[kind]}${n}`;
}

/** The Harmony Touch's skin, the remote's own, as the registry chooses the model by; its places do not depend on it. */
const TOUCH_SKIN = 99;

/**
 * The screen an activity opens on when the document states none: the command list, the screens' own fallback for a
 * start screen whose condition fails, `activities-and-buttons.md`. **A hypothesis** as a default: three of the bench
 * setup's five activities open on it and two on screens a person chose in Logitech's client, the favourites and the
 * gesture screen, and which screen Logitech's service gives a new activity was not read.
 */
const DEFAULT_OPENS_ON: OwnActivity['startScreen'] = 'Commands';

/**
 * The order an activity switches its devices on in when the document states none: the device holding `Display`, then
 * the one holding `Volume`, then the rest in the document's order. **A hypothesis**, fitted to the bench setup's five
 * activities, all five of which it gives.
 */
function defaultPowerOrder(activity: RecipeActivity): string[] {
  const holding = (role: string): string[] => activity.devices.filter((one) => one.roles.some((r) => r === role)).map((one) => one.device);
  const display = holding('Display');
  const volume = holding('Volume').filter((name) => !display.includes(name));
  const rest = activity.devices.map((one) => one.device).filter((name) => !display.includes(name) && !volume.includes(name));
  return [...display, ...volume, ...rest];
}

/** The four step lists of a channel tuning. */
const TUNING_LISTS = ['start', 'finish', 'greaterTen', 'greaterHundred'] as const;

/** A device's command as the device spells it, found without regard to case as the engine finds one; undefined where it has none. */
type Spelling = (command: string) => string | undefined;

/** The spelling of one device's commands, its catalogue's and its own, `TOUCH_MAPS.commands`, the first of a name kept. */
function spellingOfDevice(device: RecipeDevice, catalogue: CatalogueSource): Spelling {
  const known = new Map<string, string>();
  for (const one of TOUCH_MAPS.commands(device, catalogue)) {
    if (!known.has(one.name.toLowerCase())) known.set(one.name.toLowerCase(), one.name);
  }
  return (command) => known.get(command.toLowerCase());
}

/**
 * A channel tuning's steps as presses of commands by name, as the setup states them, each in the device's own
 * spelling. Refused: a step other than a plain press, which a Harmony Touch's channel tuning does not hold.
 */
function tuningPressesOf(steps: readonly DriveStep[], spell: Spelling, what: string): string[] {
  return steps.map((step) => {
    if (step.kind !== 'send' || step.holdMs !== undefined) refuse(`${what}: a step of channel tuning is a press of a command, and a ${step.kind === 'send' ? 'held send' : step.kind} is not one a Harmony Touch's channel tuning holds`);
    return spell((step as { command: string }).command) ?? (step as { command: string }).command;
  });
}

/**
 * **A device's channel tuning, member by member**: each member a document states stands over the catalogue's, and each
 * it does not state keeps the catalogue's, as `timing` does, so a person who changes how a number ends changes nothing
 * of how it starts. The catalogue's members are written as the device's record writes them, `featuresOfDriving` in
 * `archivedevice.ts`, so a member kept is the record's own. **A document's empty list is Logitech's press of no
 * command**, `['']`: their client saves "no command" that way, `favourites-and-settings.md` "How a channel is entered",
 * and a document says the same thing as an empty list, so the two are one statement, written in the documents' form
 * so a set converted from theirs keeps its bytes. **Refused**: a stated step naming a command the device does not have,
 * which the engine would send as nothing, and a stated step other than a plain press.
 */
function setupTuningOf(stated: DeviceChannelTuning, catalogue: DeviceChannelTuning | undefined, spell: Spelling, what: string): SetupChannelTuning {
  const out: { -readonly [K in keyof SetupChannelTuning]: SetupChannelTuning[K] } = { fixedDigits: stated.fixedDigits ?? catalogue?.fixedDigits ?? null };
  for (const member of TUNING_LISTS) {
    const steps = stated[member];
    if (steps !== undefined) {
      for (const step of steps) {
        if (step.kind === 'send' && spell(step.command) === undefined) refuse(`${what}'s ${member} presses ${step.command}, which the device has no command of`);
      }
      out[member] = steps.length === 0 ? [''] : tuningPressesOf(steps, spell, `${what}'s ${member}`);
      continue;
    }
    const kept = catalogue?.[member];
    if (kept !== undefined) out[member] = tuningPressesOf(kept, spell, `${what}'s catalogue ${member}, kept since the document states none,`);
  }
  return out;
}

/**
 * Refuses a device key, the Harmony 300 and 350's, which a Harmony Touch has none of. What a document states of a
 * device that the Touch's composer writes nothing of, a timing member, a power member or a command of its own, is the
 * guard's, `refuseUnbuiltFields` over `VERSION_TWO`, which says per part which builds read it.
 */
function refuseDeviceKey(device: RecipeDevice): void {
  if (device.key !== undefined) refuse(`the device ${device.name} states a device key, which is the Harmony 300 and 350's; a Harmony Touch has none`);
}

/**
 * **Refuses a key a document chooses that no place of the Touch takes**: a word that is no place, a place the owner's map
 * does not bind (a gesture in a device's map), one the remote binds itself, or a press the place does not have.
 * `resolveMaps` answers none of these and leaves them to the toolkit's check, so a build that did not refuse them would
 * build a remote whose key does something other than the document says, without a word.
 */
function refuseUnplaced(document: Recipe): void {
  const owners = [
    ...document.devices.map((one) => ({ keys: one.keys, owner: 'device' as const, what: `the device ${one.name}` })),
    ...document.activities.map((one) => ({ keys: one.keys, owner: 'activity' as const, what: `the activity ${one.name}` })),
  ];
  for (const { keys, owner, what } of owners) {
    for (const key of keys ?? []) {
      const press = key.press ?? 'short';
      const place = touchPlaces().find((one) => one.key === key.key);
      if (place === undefined) refuse(`${what} chooses the key ${key.key}, which is no place of a Harmony Touch`);
      if (!place!.built) refuse(`${what} chooses ${key.key}, which the remote binds itself: ${place!.why ?? ''}`);
      if (place!.boundBy !== 'both' && place!.boundBy !== owner) refuse(`${what} chooses ${key.key}, which a ${owner}'s map does not bind`);
      if (!place!.presses.includes(press)) refuse(`${what} chooses ${key.key} ${press}, a press that place does not have on a Harmony Touch`);
    }
  }
}

/** A key's or an entry's action as the setup states it: a device's own command by its name alone, as the block did. */
function setupPressOf(action: RecipeKeyAction, own: string | undefined, what: string): SetupPress | undefined {
  if ('nothing' in action) return undefined;
  if ('sequence' in action) {
    if (own !== undefined) refuse(`${what} runs a sequence, and a device has no sequences`);
    return { sequence: action.sequence };
  }
  return own !== undefined && action.device === own ? action.command : { device: action.device, command: action.command };
}

/**
 * Whether a person's choice on a pad place is one the pad shows there: the pad screen places an entry by its command's
 * name, so a command of another name than those `PAD_KEYS` gives the key would be on no key of the pad, and a sequence
 * has no command name to be placed by. Nothing is always a choice it takes. The rule's own defaults are not held to
 * this, since the rule puts the Plex's `Clear` on the key left of 0, `DEFAULT_PAD_LEFT`.
 */
function refuseUndrawnChoice(place: PadPlace, key: ResolvedKey, deviceSpelling: (device: string) => Spelling, what: string): void {
  if (key.isDefault || 'nothing' in key.action) return;
  if ('sequence' in key.action) refuse(`${what} runs the sequence ${key.action.sequence} on the pad's ${place.key}, and the pad places an entry by its command's name, which a sequence has none of`);
  const action = key.action as { device: string; command: string };
  const spelt = deviceSpelling(action.device)(action.command);
  if (spelt === undefined) refuse(`${what} puts ${action.device}'s ${action.command} on the pad's ${place.key}, and ${action.device} has no command of that name`);
  if (!place.draws.includes(spelt!)) {
    refuse(`${what} puts ${action.device}'s ${spelt!} on the pad's ${place.key}, and the pad draws on that key only a command named ${place.draws.join(', ')}; a command of any other name is on no key of the pad`);
  }
}

/**
 * **The keys a document leaves held or pressed twice with nothing on their press**, each a refusal in the words the
 * build refuses it with, `buttonsOf`: the documents name a button's action by its short press, so a button cannot carry
 * a held or a double press without one. A document reaches this where the press it states does nothing, a key taken
 * out of a map or a command taken away leaving it so, since a key keeps what it was given and is never worked out again
 * by itself. Read off the document's own keys, a press left out doing nothing, so the check lists what the build refuses.
 */
export function touchPresslessRefusals(recipe: Recipe): BuildRefusal[] {

  const refused: BuildRefusal[] = [];
  const statedAt = (keys: readonly RecipeKey[] | undefined, key: string, press: RecipePress): boolean => (keys ?? [])
    .some((one) => one.key === key && (one.press ?? 'short') === press && !('nothing' in one.action));
  const judge = (keys: readonly RecipeKey[] | undefined, owner: BuildRefusal['owner'], what: string): void => {
    for (const place of touchPlaces()) {
      if (!place.built || statedAt(keys, place.key, 'short')) continue;
      if (!statedAt(keys, place.key, 'held') && !statedAt(keys, place.key, 'double')) continue;
      refused.push({
        owner,
        code: 'invalid',
        message: `${what}'s ${place.key} is held or pressed twice and sends nothing on a press, which a button of a Harmony Touch cannot carry`,
      });
    }
  };

  for (const device of recipe.devices) judge(device.keys, { device: device.name }, `the device ${device.name}`);
  for (const activity of recipe.activities) judge(activity.keys, { activity: activity.name }, `the activity ${activity.name}`);

  return refused;

}

/**
 * An owner's resolved keys as buttons of the ordered form: each key with its press, long press and double press, each
 * gesture alike, and each pad place an entry of the pad's group at its slot, labelled as the default labels it or, for
 * a person's choice, by the place's own label. **Refuses** a long or a double press on a key or gesture whose short
 * press sends nothing, which a button cannot carry, since the documents name a button's action by its short press; and
 * a choice on a pad place the pad would draw on no key, `refuseUndrawnChoice`.
 */
function buttonsOf(owner: ResolvedOwner, own: string | undefined, deviceSpelling: (device: string) => Spelling): SetupButton[] {
  const what = own === undefined ? `the activity ${owner.name}` : `the device ${owner.name}`;
  const at = (key: string, press: RecipePress): ResolvedKey | undefined => owner.keys.find((one) => one.key === key && one.press === press);
  const out: SetupButton[] = [];
  for (const place of touchPlaces()) {
    // A place the remote binds itself is answered for no owner; `refuseUnplaced` refused a choice on one.
    if (!place.built) continue;
    const short = at(place.key, 'short');
    if (short === undefined) continue;
    const pressed = (press: RecipePress): SetupPress | undefined => {
      const k = at(place.key, press);
      return k === undefined ? undefined : setupPressOf(k.action, own, `${what}'s ${place.key} key`);
    };
    const press = pressed('short');
    const longPress = pressed('held');
    const doublePress = pressed('double');
    if (press === undefined) {
      if (longPress !== undefined || doublePress !== undefined) refuse(`${what}'s ${place.key} is held or pressed twice and sends nothing on a press, which a button of a Harmony Touch cannot carry`);
      continue;
    }
    const pad = padPlaces().find((one) => one.key === place.key);
    if (place.surface === 'pad' && pad !== undefined) {
      refuseUndrawnChoice(pad, short, deviceSpelling, what);
      out.push({ entry: short.label ?? pad.label, index: pad.slot, group: PAD_GROUP, press });
      continue;
    }
    const named = place.surface === 'gesture' ? { gesture: place.key as TouchGestureKey } : { key: touchKeyOfPlace(place.key)! };
    out.push({
      ...named, press,
      ...(longPress === undefined ? {} : { longPress }),
      ...(doublePress === undefined ? {} : { doublePress }),
    });
  }
  return out;
}

/**
 * An owner's screen list as entries of the ordered form, numbered from 0 in the list's order. **A device's stated list
 * gets the pad's opener** where its pad binds a place, since a list a person states names commands and the opener is
 * none; it goes where the rule puts it, right after an entry sending Home that leads the list, or first.
 *
 * **That default is a hypothesis.** What it rests on: in the bench setup's documents every device map with number pad
 * entries holds the opener, the six command actions naming no device, `activities-and-buttons.md` "How a key press
 * becomes a command", and the rule in `defaultmaps.ts` places it after a leading Home on that sample. What was not read is what Logitech's
 * client does with the opener when a person reorders or empties a device's list, so a list stated whole that ends up
 * without the opener, or with it elsewhere, cannot be stated yet.
 */
function entriesOf(owner: ResolvedOwner, own: string | undefined, sequences: ReadonlySet<string>): SetupButton[] {
  const what = own === undefined ? `the activity ${owner.name}` : `the device ${owner.name}`;
  const items: MapScreenEntry[] = [...owner.screen.items];
  if (own !== undefined && !owner.screen.isDefault) {
    const padBound = owner.keys.some((one) => one.surface === 'pad' && !('nothing' in one.action));
    if (padBound) {
      const first = items[0];
      const homeFirst = first !== undefined && 'command' in first && first.command.toLowerCase() === 'home';
      items.splice(homeFirst ? 1 : 0, 0, { label: PAD_OPENER_LABEL, client: 'Numpad' });
    }
  }
  return items.map((item, index): SetupButton => {
    if ('client' in item) {
      if (item.client !== 'Numpad') refuse(`${what}'s screen holds an entry acting as ${item.client}, which a list of ours does not carry`);
      return { entry: item.label, index, group: PAD_OPENER_GROUP, press: { client: 'Numpad' } };
    }
    // A subscreen is not built for a Harmony Touch, whose engine was not read to take one, so every
    // route refuses a document stating one before this is reached, `VERSION_TWO`.
    if ('subscreen' in item) return refuse(`${what}'s screen opens the subscreen ${item.subscreen}, which a Touch's documents do not hold`);
    // A Touch keeps a channel among its favourites, not as a screen entry, so every route refuses a document stating
    // one there before this is reached, `VERSION_TWO`.
    if ('channel' in item) return refuse(`${what}'s screen tunes the channel ${item.channel}, which a Touch's documents hold as a favourite`);
    if ('sequence' in item) {
      if (!sequences.has(item.sequence)) refuse(`${what}'s screen names the sequence ${item.sequence}, which it does not hold`);
      return { entry: item.label ?? item.sequence, index, press: { sequence: item.sequence } };
    }
    return { entry: item.label ?? item.command, index, press: setupPressOf({ device: item.device, command: item.command }, own, `${what}'s screen`)! };
  });
}

/** A step an activity of a Harmony Touch can hold: a command, a pause or a channel, and never one running a sequence. */
type HeldStep = RecipeCommandStep | RecipeChannelStep;

/**
 * **An activity's steps with each step running one of its sequences laid out in its place as the sequence's own
 * commands and pauses.** A Harmony Touch's activity holds a command, a channel or a delay as a step and nothing that runs
 * a sequence, `reference/architectures/harmony-touch/activities-and-buttons.md` "An activity: what it is made of", while
 * a sequence is itself a list of commands and delays the engine sends in order, "Sequences". So the start or end sends
 * the codes the sequence's key sends, with the same pauses, at the step's place among the others. Read back, they are
 * those commands and pauses, since nothing in the documents says they came from a sequence.
 *
 * **Refuses** a step naming a sequence the activity does not hold.
 */
function laidOut(
  steps: readonly RecipeActivityStep[],
  sequences: readonly RecipeSequence[],
  what: string,
): HeldStep[] {

  return steps.flatMap((step, at): HeldStep[] => {
    if (!('sequence' in step)) return [step];
    const sequence = sequences.find((one) => one.name === step.sequence)
      ?? refuse(`${what}'s step ${at + 1} runs the sequence ${step.sequence}, which the activity does not hold`);

    return [...sequence.steps];
  });

}

/** An activity's step as the setup states it: a pause in tenths as seconds, the order the family numbers it by. */
function stepOf(step: HeldStep, order: number): OwnActivityStep {
  if ('pause' in step) return { delaySeconds: step.pause / 10, order };
  if ('channel' in step) return { device: step.device, channel: step.channel, order };
  return { device: step.device, command: step.command, order };
}

/** A sequence's steps as the setup states them, a pause in tenths as seconds. */
function sequenceOf(sequence: RecipeSequence, what: string): OwnSequence {
  return {
    id: ourId('sequence', sequence.id, `${what}'s sequence ${sequence.name}`),
    name: sequence.name,
    steps: sequence.steps.map((step) => ('pause' in step ? { delaySeconds: step.pause / 10 } : { device: step.device, command: step.command })),
  };
}

/**
 * The settings as the remote reads a row, as text: every row a Settings of ours writes, `TOUCH_SETTINGS`, the document's
 * value where it states one and the family's default where it does not, `TOUCH_SETTING_DEFAULTS`, each through
 * `settingText`, the check every route to a Touch's Settings takes. A row the remote has and a Settings of ours does not
 * write from a document yet is not built; any other name is a setting a Harmony Touch
 * does not have and is refused. The toolkit's `setSetting` and `check` judge a name and a value by the same table and
 * the same check, so neither passes what this refuses.
 */
function settingsOf(document: Recipe): Record<string, string> {
  const stated: Readonly<Record<string, RecipeSetting>> = document.settings ?? {};
  const rows = TOUCH_SETTINGS.rows.map((one) => one.name);
  for (const name of Object.keys(stated)) {
    if (rows.includes(name)) continue;
    // The background's colour is no row of Settings: the background is drawn from it, `backgroundColourOf`.
    if (name === BACKGROUND_COLOUR) continue;
    // Nor is the least contrast the colour is judged at, which is judged here, where a build reads it.
    if (name === BACKGROUND_CONTRAST) {
      const why = backgroundContrastRefusal(stated[name], stated);
      if (why !== undefined) refuse(why);
      continue;
    }
    if (TOUCH_SETTINGS.notBuilt.includes(name)) notBuilt(`the Harmony Touch's Settings for the setting ${name}`);
    refuse(`a Harmony Touch has no setting ${name}: the settings a document states are ${rows.join(', ')}`);
  }
  const out: Record<string, string> = {};
  for (const row of TOUCH_SETTINGS.rows) out[row.name] = settingText(row.name, stated[row.name] ?? row.default);
  return out;
}

/**
 * **The colour a document states for the background**, `BACKGROUND_COLOUR`, or undefined where it states none and the
 * background is the picture of ours. Refuses what `backgroundColourRefusal` refuses, in its words, at the least
 * contrast the document states, `BACKGROUND_CONTRAST`, or the model's where it states none, `leastContrastOf`. Asked
 * by the build of Settings, which names the background's picture, and by the build's pictures, which draw it, so the
 * two agree.
 */
export function backgroundColourOf(document: Recipe): string | undefined {

  const stated: Readonly<Record<string, RecipeSetting>> = document.settings ?? {};

  if (!Object.hasOwn(stated, BACKGROUND_COLOUR)) return undefined;

  const why = backgroundColourRefusal(stated[BACKGROUND_COLOUR], leastContrastOf(stated));

  if (why !== undefined) refuse(why);

  return stated[BACKGROUND_COLOUR] as string;

}

/**
 * The protocol id of ours each infrared family is written under: 900000400 and n for the n-th family the devices name,
 * the devices in the document's order and each device's commands in its codeset's, a family counted where a command's
 * code first names it. Every family a readable code names is counted, carried or not, since `deviceRecordOfArchive`
 * asks for an id for every one before it finds whether our rhythm table holds it.
 *
 * **What moves, and why that is accepted.** The numbering follows the devices, so removing a device, moving one, or
 * adding one before another renumbers the families of devices it did not touch: take out the LG TV, the first to name
 * `Toshiba 32 Bit`, and every family after it moves down one. That costs nothing a person keeps. A protocol id joins a
 * command to its definition inside the two documents built together, the device list and the protocol list, and both
 * are built whole from the same document every time; nothing the remote keeps between syncs, the favourites documents
 * among them, is keyed by a protocol id, as far as `devices-and-infrared.md` says, which is the reference's account of
 * what a writer must carry.
 */
function protocolIdsOf(document: Recipe, catalogue: CatalogueSource): Record<string, number> {
  const out: Record<string, number> = {};
  let next = ID_BASES.protocol;
  for (const device of document.devices) {
    for (const command of catalogueCommands(device, catalogue)) {
      const family = statedCode(command.keycode)?.family;
      if (family === undefined || family in out) continue;
      next += 1;
      if (next - ID_BASES.protocol > MOST_OF_A_KIND) refuse(`the devices name more than ${MOST_OF_A_KIND} infrared families`);
      out[family] = next;
    }
  }
  return out;
}

/** What `touchSetupOfDocument` gives: the setup the composer builds, and the two things a setup does not hold. */
export interface TouchDocumentParts {
  readonly setup: TouchSetup;
  /** Each infrared family the devices' codes name, and the protocol id of ours its definition goes under. */
  readonly protocols: Readonly<Record<string, number>>;
  /** The remote's settings by row, each as the text the remote reads. */
  readonly settings: Readonly<Record<string, string>>;
  /** The background's colour where the document states one, `backgroundColourOf`. */
  readonly background?: string;
}

/**
 * **An activity opening on the favourite channels it does not show**, in the words the Touch's composer refuses with:
 * only the activity whose channel changing device tunes them opens on them, `favouritesShownBy`. The
 * message says what is missing: the activity marked with no device of it changing channels, no activity showing them,
 * or another activity showing them. A removal that takes that device, or a change of the activity's devices that leaves
 * none changing channels, gives the activity its default opening screen itself, so this is met in a document stated
 * otherwise, and only the person can settle it there: mark the activity, give it a device changing channels, or choose
 * another opening screen.
 */
/**
 * **An activity of a type this family's build does not make yet**, one refusal per activity, so the check lists what
 * the build would refuse: a document takes every type of Logitech's list, `ACTIVITY_TYPES`, and the composer writes
 * an activity only of a type whose group has been measured, `ACTIVITY_GROUPS`, five of them, since the engine reads
 * the group as an index and an activity with a wrong one makes its reader fail. Not built, and not something a Touch
 * lacks: Logitech's own software gives a Touch activities of the other types. A type outside the list is the
 * reader's to refuse and is not said here.
 */
export function touchTypeRefusals(document: Recipe): BuildRefusal[] {

  const built = Object.keys(ACTIVITY_GROUPS).join(', ');

  return document.activities.flatMap((activity): BuildRefusal[] => {

    const known = (ACTIVITY_TYPES as readonly string[]).includes(activity.type);
    const measured = Object.hasOwn(ACTIVITY_GROUPS, activity.type);
    if (!known || measured) return [];

    return [{
      owner: { activity: activity.name },
      code: 'not-built',
      message: `activity ${activity.name} is of the type ${activity.type}, which is not built for a Harmony Touch yet: `
        + `the types built are ${built}`,
    }];

  });

}

export function touchOpeningRefusals(document: Recipe): BuildRefusal[] {
  const shown = favouritesShownBy(document.activities);
  const missing = (activity: RecipeActivity): string => {
    if (shown >= 0) return `and the activity ${document.activities[shown]!.name} shows the favourite channels`;
    if (activity.favourites === true) return 'and no device of it changes channels, so it shows no favourite channels';
    return 'and no activity shows the favourite channels';
  };

  return document.activities
    .filter((activity, k) => activity.opensOn === FAVOURITES_SCREEN && k !== shown)
    .map((activity): BuildRefusal => ({
      owner: { activity: activity.name },
      code: 'invalid',
      message: `the activity ${activity.name} opens on ${FAVOURITES_SCREEN}, ${missing(activity)}: only the activity the `
        + 'favourite channels belong to opens on them',
    }));

}

/**
 * **A Harmony Touch showing no favourite channels though an activity changes channels**, a note and no refusal: the
 * build takes the document and shows the favourites on no activity, since no rule chooses one for the person. Said
 * once, at the document, naming the first activity that could show them, so a document opened
 * without the mark, or left without it by a change, does not lose its favourites unseen.
 */
export function touchFavouritesShownNote(document: Recipe): BuildRefusal[] {
  if (favouritesShownBy(document.activities) >= 0) return [];
  const could = document.activities.find((activity) => changesChannels(activity));
  if (could === undefined) return [];

  const tuner = could.devices.find((used) => used.roles.includes('ChannelChanging'))!.device;
  return [{
    owner: 'document',
    code: 'unfinished',
    severity: 'note',
    message: `no activity shows the favourite channels, though the activity ${could.name} changes channels with `
      + `${tuner}: mark the activity that should show them`,
  }];

}

/**
 * **What a Harmony Touch's build refuses in the favourite channels a document states, and what it leaves out**, in the
 * words `touchSetupOfDocument` refuses with, so the toolkit's check lists what the build refuses. The build writes the
 * favourites of the device the activity showing them changes channels with, `favouritesShownBy`, into the
 * three favourites documents, `favouritesOfDocument`. Of that device's channels it refuses more than the remote holds,
 * `FAVOURITES_LIMIT`, `over-limit`, and a channel stated twice, which the remote's screens refuse and its edit screen
 * cannot tell apart, `invalid`, each at the channel. **A device's favourites that no activity shows** are a note,
 * `unfinished`: they stay in the document and are built for no activity, since an activity shows only those of the
 * device it changes channels with, and no rule gives them to another; the person marks an activity that changes
 * channels with that device, or leaves them.
 *
 * **Two favourites that send the same digits** are a note, `unfinished`, naming both, and never a refusal: two channels
 * of other text, `07` and `7` on a device whose channel tuning pads a number to three digits, are two stations to the
 * remote, which shows both, and a tap on either sends `0 0 7`, `touchDigitsSent`. Judged where the channel tuning is
 * known, the document's own or the one `catalogue` gives the device; with neither, nothing is said.
 */
export function touchFavouritesRefusals(document: Recipe, catalogue?: CatalogueSource): BuildRefusal[] {
  if (document.favourites === undefined) return [];

  const shown = favouritesShownBy(document.activities);
  const tuner = shown < 0 ? undefined : document.activities[shown]!.devices.find((used) => used.roles.includes('ChannelChanging'))!.device;
  const out: BuildRefusal[] = [];

  for (const one of document.favourites) {
    if (one.channels.length === 0) continue;

    if (one.device !== tuner) {
      out.push({
        owner: { favourites: one.device },
        code: 'unfinished',
        severity: 'note',
        // Says what is missing in the document's own words: the role, and the mark.
        message: `no activity shows the favourite channels of ${one.device}: an activity shows the favourite channels `
          + 'of the device that has its channel changing role, once the activity is marked to show them',
      });
      continue;
    }

    if (one.channels.length > FAVOURITES_LIMIT) {
      out.push({
        owner: { favourites: one.device, favourite: FAVOURITES_LIMIT },
        code: 'over-limit',
        message: `${one.device} has ${one.channels.length} favourite channels, where a Harmony Touch holds ${FAVOURITES_LIMIT}`,
      });
    }

    const seen = new Set<string>();
    one.channels.forEach((entry, k) => {
      const channel = favouriteChannel(entry);
      if (seen.has(channel)) {
        out.push({
          owner: { favourites: one.device, favourite: k },
          code: 'invalid',
          message: `the favourite channel ${channel} of ${one.device} is stated twice, which the remote's screens refuse`,
        });
      }
      seen.add(channel);
    });

    out.push(...sameDigitsNotes(document, one, catalogue));
  }

  return out;

}

/**
 * The notes of `touchFavouritesRefusals` for two favourites of one device whose texts differ and whose digits sent are
 * the same, each pair once, at the later of the two. Nothing where the device's padding is not known.
 */
function sameDigitsNotes(document: Recipe, favourites: RecipeFavourites, catalogue: CatalogueSource | undefined): BuildRefusal[] {

  const device = document.devices.find((one) => one.name === favourites.device);
  const fixedDigits = device === undefined ? undefined : fixedDigitsOf(device, catalogue);

  if (fixedDigits === undefined) return [];

  const out: BuildRefusal[] = [];
  const channels = favourites.channels.map(favouriteChannel);

  channels.forEach((channel, k) => {
    const sent = touchDigitsSent(channel, fixedDigits);
    const earlier = channels.findIndex((other, j) => j < k && other !== channel && touchDigitsSent(other, fixedDigits) === sent);
    if (earlier < 0) return;

    out.push({
      owner: { favourites: favourites.device, favourite: k },
      code: 'unfinished',
      severity: 'note',
      message: `the favourite channels ${channels[earlier]} and ${channel} of ${favourites.device} both send ${sent.split('').join(' ')}, `
        + 'so the remote shows two favourites that tune the same channel',
    });
  });

  return out;

}

/**
 * **The digits a Harmony Touch sends for a favourite channel**, as its engine shapes a number for a device's channel
 * tuning, `favourites-and-settings.md` "How a favourite becomes key presses": a number of digits alone padded with
 * leading zeros to `fixedDigits`, and one holding a dot or a dash sent as it stands, without the padding. The start,
 * finish and prefix presses around them are the same for every channel of one device but the prefixes, which follow
 * the padded digits, so the digits decide whether two channels send the same.
 */
export function touchDigitsSent(channel: string, fixedDigits: number): string {
  return /[.-]/.test(channel) ? channel : channel.padStart(fixedDigits, '0');
}

/**
 * How many digits a device's channel tuning pads a number to: the document's own where it states one, else the
 * catalogue's, `setupTuningOf`'s order; 0 for none, which pads nothing. Undefined where neither is known, a device whose
 * definition the catalogue given does not hold, or no catalogue and no padding stated.
 */
function fixedDigitsOf(device: RecipeDevice, catalogue: CatalogueSource | undefined): number | undefined {

  const stated = device.channelTuning?.fixedDigits;
  if (stated !== undefined) return stated;
  if (catalogue === undefined) return undefined;

  const slash = device.device.indexOf('/');
  if (slash <= 0) return undefined;

  try {
    return catalogue.driving(device.device.slice(0, slash), device.device.slice(slash + 1)).channelTuning?.fixedDigits ?? 0;
  } catch (error) {
    if (error instanceof ArchiveError) return undefined;
    throw error;
  }

}

/**
 * **A document of version 2 as the setup the Touch's composer builds**: the document's choices over the
 * family's defaults through the shared `resolveMaps`, and every field of version 2 a Touch carries read from it.
 *
 * **What comes from where.**
 *
 * * **Ids** from the toolkit's, `ID_BASES`; a device, an activity or a sequence without one is refused.
 * * **The control port is 0**, the remote's own lamp, whatever Logitech's documents said: it is not a person's choice,
 *   and a device of ours was heard sending from it on the bench.
 * * **A device's timing** is the document's `timing` over the catalogue's, the press count, the two delays, the power on
 *   delay and the input delay; **always on** is its `power.alwaysOn`, kept on between activities its
 *   `poweredOnBetweenActivities`, each false where absent; **its channel tuning** the document's where it states one,
 *   the catalogue's otherwise, which the composer keeps when the setup states none.
 * * **Keys, pad and gestures** from the resolved maps; **a device's list** the rule's, or the document's whole with
 *   the pad's opener added where its pad binds a place.
 * * **An activity's place** is its place in the document; **the screen it opens on** its `opensOn`, the command list
 *   where absent; **the favourites** on the activity the document marks while it has a device changing channels, and
 *   on none otherwise, `favouritesShownBy`; **the power on order** its `powerOrder` or
 *   `defaultPowerOrder`; **its list, its sequences and its extra steps** the document's, a step running one of its
 *   sequences laid out as that sequence's commands and pauses, `laidOut`.
 *
 * **How the steps and power places are numbered**, which only orders each list, the engine sorting each by number,
 * `activities-and-buttons.md` "An activity: what it is made of": the power on places 1 to n in the power order, the start
 * steps on from n + 1, the end steps from 1, and the power off places on from after the end steps. That is how
 * Logitech's client numbered the one activity of the bench setup with steps, so a set converted from theirs keeps its
 * numbers. **The power off order is the power on order, a hypothesis**: the document has one power order, and on all
 * five activities of the bench setup the devices are switched off in the order they are switched on.
 *
 * **Refuses**: a document carrying the earlier form's block, `refuseEarlierTouchBlock`, as the reader does; a field of
 * version 2 the Touch's build does not read, as not built, `refuseUnbuiltFields`; a document for
 * another model, favourite channels the build cannot write, `touchFavouritesRefusals`, an activity opening on favourites
 * it does not show,
 * `touchOpeningRefusals`, choices; a device key, `refuseDeviceKey`; a step sending to a device its activity does not
 * use, `stepsOutsideTheActivity`; a key no place takes,
 * `refuseUnplaced`; a start screen the
 * Touch's composer does not write; a step running a sequence the activity does not hold, `laidOut`; a document stating no
 * settings or not every row; and whatever `resolveMaps` and the family's maps refuse.
 */
export function touchSetupOfDocument(document: Recipe, catalogue: CatalogueSource): TouchDocumentParts {
  // The one place every build of a Touch passes through, so a document that skipped the reader cannot carry the earlier
  // form's block into a build that would ignore it.
  refuseEarlierTouchBlock(document);
  if (document.model.name !== HARMONY_TOUCH_MODEL) refuse(`the document is for the ${document.model.name}, not the ${HARMONY_TOUCH_MODEL}`);
  // What the Touch's composer writes nothing of stops here as on every route to a build, before any of it
  // is read: the table says per part which builds read it.
  // An activity switched off or with no device is left out here as every build leaves it out, `recipeToBuild`.
  document = recipeToBuild(document, 'the Harmony Touch\'s documents', 'document');
  const statedFavourites = [...touchFavouritesRefusals(document), ...touchOpeningRefusals(document)]
    .find((one) => one.severity !== 'note');
  if (statedFavourites !== undefined) refuse(statedFavourites.message);
  if (document.choices !== undefined) refuse('the document states choices, and the Harmony Touch\'s family makes none');
  for (const device of document.devices) refuseDeviceKey(device);
  // An input sent every time that the engine cannot be made to send so, in the words the check lists it with.
  const always = touchAlwaysSendRefusals(document, catalogue)[0];
  if (always !== undefined) refuse(always.message);
  // A step sending to a device its activity does not use, in the words the check lists it with: whether the Touch's
  // firmware takes one is not read, so the family keeps a step to the activity's own devices.
  const outside = stepsOutsideTheActivity(document)[0];
  if (outside !== undefined) refuse(outside.message);
  refuseUnplaced(document);
  const resolved = resolveMaps(TOUCH_MAPS, document.model.skin ?? TOUCH_SKIN, document, catalogue);
  // Each device's commands by their name folded to lower case, as the engine finds a command, for the checks below.
  const spellings = new Map<string, Spelling>();
  const spellingOf = (name: string): Spelling => {
    let spell = spellings.get(name);
    if (spell === undefined) {
      spell = spellingOfDevice(document.devices.find((d) => d.name === name)!, catalogue);
      spellings.set(name, spell);
    }
    return spell;
  };

  const devices = document.devices.map((device, k): SetupDevice => {
    const what = `the device ${device.name}`;
    const { slug, file } = entryOf(device.device);
    const found = catalogue.device(slug, file);
    const t = { ...catalogue.driving(slug, file).timing, ...device.timing };
    const owner = resolved.devices[k]!;
    return {
      id: ourId('device', device.id, what),
      name: device.name,
      manufacturer: found.manufacturer,
      model: found.model ?? refuse(`${device.device}: the catalogue states no model`),
      controlPort: 0,
      pressRepeats: t.pressMinRepeats,
      interKeyDelayMs: t.interKeyDelay,
      interDeviceDelayMs: t.interDeviceDelay,
      power: {
        onDelayMs: t.powerOnDelay ?? 0,
        keptOnBetweenActivities: device.poweredOnBetweenActivities ?? false,
        alwaysOn: device.power?.alwaysOn ?? false,
      },
      inputDelayMs: t.inputDelay,
      // No tuning stated is the catalogue's whole, which the composer keeps when the setup states none.
      ...(device.channelTuning === undefined ? {} : {
        channelTuning: setupTuningOf(device.channelTuning, catalogue.driving(slug, file).channelTuning, spellingOf(device.name), `${what}'s channel tuning`),
      }),
      buttons: [...buttonsOf(owner, device.name, spellingOf), ...entriesOf(owner, device.name, new Set())],
    };
  });

  // The one activity whose channel changing device tunes the favourites, `IsTuningDefault`: the document's mark while
  // its activity still has that device, and otherwise none.
  const favourites = favouritesShownBy(document.activities);
  const activities = document.activities.map((activity, k): OwnActivity => {
    const what = `the activity ${activity.name}`;
    const owner = resolved.activities[k]!;
    if (!(ACTIVITY_TYPES as readonly string[]).includes(activity.type)) refuse(`${what} is of the type ${activity.type}, which is no type of Logitech's`);
    const opensOn = activity.opensOn ?? DEFAULT_OPENS_ON;
    if (!(ACTIVITY_START_SCREENS as readonly string[]).includes(opensOn)) refuse(`${what} opens on ${opensOn}, and a Harmony Touch's activity of ours opens on ${ACTIVITY_START_SCREENS.join(', ')}`);
    const order = activity.powerOrder ?? defaultPowerOrder(activity);
    // A step running one of the activity's sequences becomes the sequence's commands and pauses, so the numbering
    // below counts what the activity holds.
    const start = laidOut(activity.start ?? [], activity.sequences ?? [], `${what}'s start`);
    const end = laidOut(activity.end ?? [], activity.sequences ?? [], `${what}'s end`);
    const sequences = (activity.sequences ?? []).map((one) => sequenceOf(one, what));
    return {
      id: ourId('activity', activity.id, what),
      name: activity.name,
      type: activity.type as ActivityTypeName,
      startScreen: opensOn as OwnActivity['startScreen'],
      order: k,
      ...(k === favourites ? { tuningDefault: true } : {}),
      // The activity's own icon drawn into a picture of its own, which the family's pictures deliver.
      ...(activity.icon === undefined ? {} : { picture: activityPictureOf(activity.icon, what) }),
      devices: activity.devices.map((u) => ({
        device: u.device,
        roles: roleKindsOf(u.roles),
        powerOn: order.indexOf(u.device) + 1,
        // The power off order is the power on order, numbered after the end steps: the module docstring's hypothesis.
        powerOff: end.length + order.indexOf(u.device) + 1,
        ...(u.input === undefined ? {} : { input: u.input }),
      })),
      ...(start.length === 0 ? {} : { enter: start.map((step, j) => stepOf(step, order.length + j + 1)) }),
      ...(end.length === 0 ? {} : { leave: end.map((step, j) => stepOf(step, j + 1)) }),
      buttons: [...buttonsOf(owner, undefined, spellingOf), ...entriesOf(owner, undefined, new Set(sequences.map((one) => one.name)))] as OwnButton[],
      ...(sequences.length === 0 ? {} : { sequences }),
    };
  });

  const background = backgroundColourOf(document);

  return {
    setup: { devices, activities },
    protocols: protocolIdsOf(document, catalogue),
    settings: settingsOf(document),
    ...(background === undefined ? {} : { background }),
  };
}

// ---------------------------------------------------------------------------------------------------
// The converter: an old document's block in the shape of version 2
// ---------------------------------------------------------------------------------------------------

/** One place and press of a map, by the place's word, and what it does there. */
type Bindings = Map<string, RecipeKeyAction>;

/** An action of the ordered form as a document states one. */
function actionOf(press: SetupPress | OwnPress | undefined, own: string | undefined, what: string): RecipeKeyAction | undefined {
  if (press === undefined) return undefined;
  if (typeof press === 'string') return { device: own!, command: press };
  if ('client' in press) return refuse(`${what} opens the number pad, which a key of a document does not state`);
  if ('sequence' in press) return { sequence: press.sequence };
  return { device: press.device, command: press.command };
}

/** Every key, gesture and pad place a map binds, by `place/press`. */
function bindingsOf(buttons: readonly (SetupButton | OwnButton)[], own: string | undefined, what: string): Bindings {
  const out: Bindings = new Map();
  const put = (place: string, press: RecipePress, p: SetupPress | OwnPress | undefined): void => {
    const action = actionOf(p, own, `${what}'s ${place}`);
    if (action !== undefined) out.set(`${place}/${press}`, action);
  };
  for (const b of buttons) {
    const named = b.key !== undefined ? placeOfTouchKey(b.key) : b.gesture;
    if (named !== undefined) {
      put(named, 'short', b.press);
      put(named, 'held', b.longPress);
      put(named, 'double', b.doublePress);
      continue;
    }
    if (b.group === PAD_GROUP) {
      const place = padPlaceAt(b.index ?? -1);
      if (place === undefined) refuse(`${what}'s number pad holds an entry at ${String(b.index)}, where the pad has no key`);
      put(place!, 'short', b.press);
    }
  }
  return out;
}

/**
 * **The whole map `given` binds, as a document states it**: every place and press an owner of `owner`'s kind binds
 * and a document may state, in the order of the places and their presses, with what `given` binds there or nothing. A
 * key keeps what it was given, so a setup read back into a document states every key, and the family's rules, which
 * gave the defaults a document of the earlier form left out, are read once, here, and never again.
 */
function keyChoices(given: Bindings, owner: 'device' | 'activity'): RecipeKey[] {
  const out: RecipeKey[] = [];
  for (const place of touchPlaces()) {
    if (!place.built || !binds(place, owner)) continue;
    for (const press of place.presses) {
      out.push({ key: place.key, ...(press === 'short' ? {} : { press }), action: given.get(`${place.key}/${press}`) ?? { nothing: true } });
    }
  }
  return out;
}

/** A map's list entries, the pad's aside, in the order of their place, a shared place in the map's own order. */
function listOf(buttons: readonly (SetupButton | OwnButton)[]): (SetupButton | OwnButton)[] {
  return buttons.filter((b) => b.entry !== undefined && b.group !== PAD_GROUP).map((b, k) => ({ b, k }))
    .sort((x, y) => (x.b.index! - y.b.index!) || (x.k - y.k)).map((one) => one.b);
}

/** What one entry is, its group, label and action, so two lists can be compared entry for entry. */
const entryText = (b: SetupButton | OwnButton): string => JSON.stringify([b.group ?? LIST_GROUP, b.entry, b.press]);

/**
 * Whether a derived list says what a given one does: the same entries, each at the same place, but where the given list
 * puts two entries on one place. **A document's list cannot stack two entries on one place**, and the remote shows only
 * the later of two, `activities-and-buttons.md` "Three traps in IndexInMenu"; the rule puts each at a place of its own.
 * So an entry Logitech's set stacks on another's place is read as the rule's entry at its own place, and the difference
 * is the round trip's to list, not a list the converter states.
 */
function sameList(given: readonly (SetupButton | OwnButton)[], derived: readonly (SetupButton | OwnButton)[]): boolean {
  if (given.length !== derived.length) return false;
  const placeOf = new Map(derived.map((b) => [entryText(b), b.index]));
  const shared = (index: number | undefined): boolean => given.filter((b) => b.index === index).length > 1;
  return given.every((b) => placeOf.has(entryText(b)) && (placeOf.get(entryText(b)) === b.index || shared(b.index)));
}

/** A list of the ordered form as a document's screen items, the pad's opener left to the family. */
function screenOf(list: readonly (SetupButton | OwnButton)[], own: string | undefined, what: string): RecipeScreenItem[] {
  return list.flatMap((b): RecipeScreenItem[] => {
    if (typeof b.press !== 'string' && 'client' in b.press) {
      if (own === undefined) refuse(`${what}'s list holds an entry opening the number pad, which an activity's list of a document does not state`);
      return [];
    }
    if (typeof b.press !== 'string' && 'sequence' in b.press) {
      if (b.entry !== b.press.sequence) refuse(`${what}'s entry ${String(b.entry)} runs the sequence ${b.press.sequence} under another name, which a document's list does not state`);
      return [{ sequence: b.press.sequence }];
    }
    const action = actionOf(b.press, own, what) as { device: string; command: string };
    return [{ device: action.device, command: action.command, ...(b.entry === action.command ? {} : { label: b.entry! }) }];
  });
}

/** A step of the setup as a document states it: seconds as whole tenths, the order left to the family. */
function documentStepOf(step: OwnActivityStep, what: string): RecipeActivityStep {
  if ('delaySeconds' in step) {
    const tenths = Math.round(step.delaySeconds * 10);
    if (Math.abs(tenths - step.delaySeconds * 10) > 1e-9 || tenths < 1) refuse(`${what} pauses ${step.delaySeconds} seconds, which is no whole number of tenths`);
    return { pause: tenths };
  }
  if ('channel' in step) return { device: step.device, channel: step.channel };
  return { device: step.device, command: step.command };
}

/**
 * **A block's channel tuning as the members a document states**, member by member against the catalogue's, which is
 * what `setupTuningOf` keeps for a member a document leaves out: a member the block gives as the catalogue's is left
 * out, and one it gives otherwise is stated. Undefined where nothing differs, the block states no tuning among them.
 * **Refused**: a member the block gives as none, a null list or null digits, where the catalogue's has one, since a
 * document leaving the member out keeps the catalogue's and an empty list is a press of no command, not none.
 */
function tuningChoicesOf(tuning: SetupChannelTuning | undefined, device: RecipeDevice, catalogue: CatalogueSource, what: string): DeviceChannelTuning | undefined {
  if (tuning === undefined) return undefined;
  const { slug, file } = entryOf(device.device);
  const kept = setupTuningOf({}, catalogue.driving(slug, file).channelTuning, spellingOfDevice(device, catalogue), `${what}'s channel tuning`);
  // Logitech's press of no command is an empty list in a document, `setupTuningOf`.
  const steps = (names: readonly string[]): DriveStep[] => (names.length === 1 && names[0] === '' ? [] : names.map((command) => ({ kind: 'send' as const, command })));
  const out: { fixedDigits?: number; start?: DriveStep[]; finish?: DriveStep[]; greaterTen?: DriveStep[]; greaterHundred?: DriveStep[] } = {};
  if (tuning.fixedDigits !== kept.fixedDigits) {
    if (tuning.fixedDigits === null) refuse(`${what}'s channel tuning sends a number as it stands where the catalogue's fixes its digits at ${kept.fixedDigits}, which a document cannot state`);
    out.fixedDigits = tuning.fixedDigits!;
  }
  for (const member of TUNING_LISTS) {
    const given = tuning[member];
    if (JSON.stringify(given) === JSON.stringify(kept[member])) continue;
    if (given === undefined) refuse(`${what}'s channel tuning has no ${member} where the catalogue's has one, which a document cannot state`);
    out[member] = steps(given!);
  }
  return Object.keys(out).length === 0 ? undefined : out;
}

/** A setting's text as a document states it: a yes or no row true or false, a number row a number. */
export function typedSetting(name: string, value: string): RecipeSetting {
  const row = SETTING_ROWS[name];
  if (row?.kind === 'yes or no' && (value === 'true' || value === 'false')) return value === 'true';
  if (row?.kind === 'whole number' && /^(0|[1-9][0-9]*)$/.test(value)) return Number(value);
  return value;
}

/**
 * **An old document with a Touch's own block, as the smallest document of version 2 that says the same**. The block's
 * setup, `setupOfEarlierSetupFile` over the records `catalogueOfEarlierSetupFile` writes from `catalogue`, is compared
 * with the setup the family derives from a document stating only the devices, the activities and the settings, and
 * every field of version 2 is stated where the two differ and left out where they agree; but the keys, each owner's
 * whole map as the block binds it, since a key keeps what it was given, `keyChoices`.
 *
 * **What it cannot state, and so leaves for the comparison to list**: a control port, which the family writes as 0; two
 * list entries stacked on one place, `sameList`; a pad entry's label, which the family gives; a key's group; the numbers
 * the block gives steps and power places, which the family numbers; and a power off order other than the power on order.
 * Each changes a field of the documents built; `touch-resolve.test.ts` lists what it changes on the bench setup.
 *
 * **Refuses**: an id outside the hundred `ID_BASES` gives each kind, since a document's id could not give it back; a
 * press count of null, which a document's timing cannot state; a pause that is no whole number of tenths; an entry
 * opening the pad on an activity's list, or one running a sequence under another name; and what `setupOfEarlierSetupFile`
 * and `touchSetupOfDocument` refuse.
 */
export function describeTouchDocument(old: EarlierTouchSetupFile, catalogue: CatalogueSource): Recipe {
  const given = setupOfEarlierSetupFile(old, catalogueOfEarlierSetupFile(old, catalogue));
  const partOfActivity = (name: string) => old.touch.activities.find((one) => one.activity === name)!;
  // The activities in the order the block lists them, which is the document's order in version 2.
  const activities = [...old.activities].sort((a, b) => partOfActivity(a.name).order - partOfActivity(b.name).order);
  const base: Recipe = {
    version: 2,
    ...(old.about === undefined ? {} : { about: old.about }),
    model: old.model,
    devices: old.devices.map((d): RecipeDevice => {
      const part = old.touch.devices.find((one) => one.device === d.name)!;
      return {
        id: toolkitId('device', part.id, `the device ${d.name}`), name: d.name, device: d.device,
        ...(d.poweredOnBetweenActivities === undefined ? {} : { poweredOnBetweenActivities: d.poweredOnBetweenActivities }),
        ...(d.definition === undefined ? {} : { definition: d.definition }),
      };
    }),
    activities: activities.map((a): RecipeActivity => ({
      id: toolkitId('activity', partOfActivity(a.name).id, `the activity ${a.name}`), name: a.name, type: a.type, devices: a.devices,
    })),
    ...(old.protocols === undefined ? {} : { protocols: old.protocols }),
    settings: Object.fromEntries(Object.entries(old.touch.settings).map(([name, value]) => [name, typedSetting(name, value)])),
  };
  return touchDocumentOfSetup(base, given, catalogue);
}

/**
 * **Where the ids of ours a described setup is numbered from**, `describeTouchSetup`'s `ids`, so that every id of it is
 * one a document's toolkit id gives back: the toolkit's `d1`, `a1` and `s1`. What `touchDocumentOfSetup` reads of a
 * setup described from documents.
 */
export const TOUCH_DOCUMENT_IDS = {
  device: ID_BASES.device + 1,
  activity: ID_BASES.activity + 1,
  sequence: ID_BASES.sequence + 1,
} as const;

/**
 * **A Touch's setup as the smallest document of version 2 that says the same**, over `base`: the document stating only
 * the devices, the activities and the settings, whose devices are `given`'s in the same order and whose activities are
 * named as `given`'s. The setup the family derives from `base` is compared with `given`, and every field of version 2
 * is stated where the two differ and left out where they agree, but the keys, each owner's whole map as `given` binds
 * it, `keyChoices`. The ids come from `base`, but a sequence's, which comes
 * from `given` and has to be one a document's id gives back, `TOUCH_DOCUMENT_IDS`. What it cannot state is
 * `describeTouchDocument`'s list, and its refusals are those below it.
 *
 * Asked by `describeTouchDocument`, with the setup an old document's block states, and by the takeover of a Touch's
 * documents, with the setup `describeTouchSetup` reads off them.
 */
export function touchDocumentOfSetup(base: Recipe, given: TouchSetup, catalogue: CatalogueSource): Recipe {
  const derived = touchSetupOfDocument(base, catalogue).setup;

  const devices = base.devices.map((device, k): RecipeDevice => {
    const what = `the device ${device.name}`;
    const g = given.devices[k]!;
    const d = derived.devices[k]!;
    // The five members a Touch's build reads, `TIMING_READ_BY_DOCUMENTS` in `recipe/recipe.ts`, each a number.
    const timing: { pressMinRepeats?: number; interKeyDelay?: number; interDeviceDelay?: number; powerOnDelay?: number; inputDelay?: number } = {};
    if (g.pressRepeats !== d.pressRepeats) {
      if (g.pressRepeats === null) refuse(`${what} repeats a press as the engine's own count, which a document's timing does not state`);
      timing.pressMinRepeats = g.pressRepeats!;
    }
    if (g.interKeyDelayMs !== d.interKeyDelayMs) timing.interKeyDelay = g.interKeyDelayMs;
    if (g.interDeviceDelayMs !== d.interDeviceDelayMs) timing.interDeviceDelay = g.interDeviceDelayMs;
    if (g.power?.onDelayMs !== undefined && g.power.onDelayMs !== d.power?.onDelayMs) timing.powerOnDelay = g.power.onDelayMs;
    if (g.inputDelayMs !== undefined && g.inputDelayMs !== d.inputDelayMs) timing.inputDelay = g.inputDelayMs;
    const channelTuning = tuningChoicesOf(g.channelTuning, device, catalogue, what);
    const keys = keyChoices(bindingsOf(g.buttons, device.name, what), 'device');
    const list = listOf(g.buttons);
    const screen = sameList(list, listOf(d.buttons)) ? undefined : screenOf(list, device.name, what);
    return {
      ...device,
      ...(keys.length === 0 ? {} : { keys }),
      ...(Object.keys(timing).length === 0 ? {} : { timing }),
      ...(g.power?.alwaysOn === true && d.power?.alwaysOn !== true ? { power: { alwaysOn: true } } : {}),
      ...(channelTuning === undefined ? {} : { channelTuning }),
      // A device's list names commands alone, `screenOf` leaving the pad's opener to the family.
      ...(screen === undefined ? {} : { screen: screen as readonly RecipeScreenCommand[] }),
    };
  });

  const givenActivity = (name: string): OwnActivity => given.activities.find((one) => one.name === name)!;
  const favouritesGiven = base.activities.findIndex((a) => givenActivity(a.name).tuningDefault === true);
  const activityDocs = base.activities.map((activity, k): RecipeActivity => {
    const what = `the activity ${activity.name}`;
    const g = givenActivity(activity.name);
    const d = derived.activities[k]!;
    // The favourites: stated on the activity the block marks, since no rule gives them to one.
    const favourites = k === favouritesGiven ? true : undefined;
    const byPlace = (orders: (u: OwnActivity['devices'][number]) => number) => [...g.devices].sort((x, y) => orders(x) - orders(y)).map((u) => u.device);
    const powerOrder = byPlace((u) => u.powerOn);
    const derivedOrder = [...d.devices].sort((x, y) => x.powerOn - y.powerOn).map((u) => u.device);
    const sorted = (steps: readonly OwnActivityStep[] | undefined) => [...(steps ?? [])].map((step, j) => ({ step, j }))
      .sort((x, y) => ((x.step.order ?? x.j + 1) - (y.step.order ?? y.j + 1))).map((one) => one.step);
    const start = sorted(g.enter).map((step) => documentStepOf(step, `${what}'s start`));
    const end = sorted(g.leave).map((step) => documentStepOf(step, `${what}'s end`));
    const sequences = (g.sequences ?? []).map((s): RecipeSequence => ({
      id: toolkitId('sequence', s.id, `${what}'s sequence ${s.name}`), name: s.name,
      steps: s.steps.map((step) => ('delaySeconds' in step ? documentStepOf(step, `${what}'s sequence ${s.name}`) as { pause: number } : step)),
    }));
    const keys = keyChoices(bindingsOf(g.buttons ?? [], undefined, what), 'activity');
    const list = listOf(g.buttons ?? []);
    const screen = sameList(list, listOf(d.buttons ?? [])) ? undefined : screenOf(list, undefined, what);
    return {
      ...activity,
      ...(screen === undefined ? {} : { screen }),
      ...(keys.length === 0 ? {} : { keys }),
      ...(g.startScreen === d.startScreen ? {} : { opensOn: g.startScreen }),
      ...(favourites === undefined ? {} : { favourites }),
      ...(JSON.stringify(powerOrder) === JSON.stringify(derivedOrder) ? {} : { powerOrder }),
      ...(start.length === 0 ? {} : { start }),
      ...(end.length === 0 ? {} : { end }),
      ...(sequences.length === 0 ? {} : { sequences }),
    };
  });

  // Read back as a document, so what the converter gives is one the reader takes, and every member left undefined goes.
  return readRecipe(JSON.parse(JSON.stringify({ ...base, devices, activities: activityDocs })));
}
