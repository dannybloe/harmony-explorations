/**
 * **The Harmony 600, 650 and 700's maps**, `FamilyMaps` in `families/maps.ts`: the model's places, the
 * commands it carries of a device, a device's default map and an activity's, each derived by the same functions the
 * family's build runs, so what an application is shown for a key before anything is built is what the build gives it.
 *
 * **Where each member's rule lives, and why none is restated here.** The three derived members are what every compiled
 * family's maps share, `families/compiledmaps.ts`, asked with this family's own tables:
 *
 * * **The commands** are the shared catalogue composer's judgement, the one the build takes a whole device's commands
 *   by: every name of the codeset once, carried where its code composes.
 * * **A device's default map** is the compiler's layout with this family's hard keys, `HARD_KEYS`, the table the build
 *   lays a whole device out by, `catalogueDevicePlan`, with what the build cannot carry dropped by the rule the build
 *   drops it by, `carriedLayout`.
 * * **An activity's default map** is the rule of two roles over its devices' own maps, the function the build's
 *   `activityKeysFromRoles` calls, given each device's default map with keys in Logitech's words and this family's
 *   rules, `FOUR_SLOT_ACTIVITY_KEYS`, in the same words, `keyRulesIn`.
 *
 * **Keys in words.** A key is Logitech's word for it, the family's recipe keys, `FOUR_SLOT_RECIPE_KEYS`; a scan is
 * turned into a word through that table and never anywhere else, so a word the family takes is a word the build binds.
 *
 * **What is not derived here, and why.** A device's screen in device mode is the layout's, and a page draws a command's
 * label from its name, so the default screen carries no label. An activity's working screen is empty by default: the
 * build puts on it what the document states and nothing else, `composeSetupActivity`. Help is in no activity's default
 * map: Logitech's compiles bind its release in every activity's map to that activity's own help, and an activity built
 * here binds nothing there, `compose/activityroles.ts`, so the maps answer what the build binds.
 *
 * Which architectures: the Harmony 600, 650 and 700, whose family this is. Which skins: every skin of the three is
 * answered with the same places, since the three share one face and one table of scans, `recipekeys.ts`.
 */
import { keyRulesIn, type ActivityKeyRules } from '../../compose/activityroles.ts';
import { catalogueDeviceCommands, hardKeysDeviceMap, ruleActivityMap } from '../compiledmaps.ts';
import type { FamilyMaps, MapPlace } from '../maps.ts';
import { HARD_KEYS } from './devicemode.ts';
import { FOUR_SLOT_ACTIVITY_KEYS } from './keypadrules.ts';
import { FOUR_SLOT_RECIPE_KEYS } from './recipekeys.ts';

/**
 * The word of each keypad scan the family's maps bind, from the recipe keys' own table, so a scan has one word in the
 * whole family: the word a document chooses a key by is the word its default is answered under.
 */
const WORD_OF_SCAN: ReadonlyMap<number, string> = new Map(FOUR_SLOT_RECIPE_KEYS.keys.flatMap((key) => {
  const scan = FOUR_SLOT_RECIPE_KEYS.scanOf(key);
  return scan === undefined ? [] : [[scan, key] as const];
}));

/** Why a person's choice is not built on a key the screen speaks for. */
const SCREEN_KEY = 'no device\'s or activity\'s map binds this key: the screen speaks for it, and it does what the page '
  + 'beside or above it draws';

/** Why a person's choice is not built on an activity key or More Activities. */
const ACTIVITY_KEY = 'no device\'s or activity\'s map binds this key: the map that is always installed binds it, to '
  + 'start an activity or open the activity menu';

/**
 * The keys of the drawing no choice is built on, by the words the drawing gives them, `reference/silhouettes/h600.svg`,
 * and why. Each is a hard key on the face; which of them a map can bind is the reference's,
 * `reference/remotes/harmony-600/keys.md`:
 *
 * * the four keys beside the screen and the three below it, scans 8, 2, 9 and 34 for the corners and 25 for the centre
 *   key, the two arrows' scans not measured: the screen speaks for them, and a device mode binds them to nothing;
 * * Watch TV, Watch a Movie and Listen to Music, scans 5, 1 and 7, and More Activities: the map that is always
 *   installed binds them;
 * * Help, scan 3: Logitech's compiles bind its release in every activity's map, to that activity's own help, and no
 *   device's map binds it. An activity's map could bind it, so it is bound by an activity's map and not
 *   built: an activity built here binds nothing on it, and what a press would do there instead is not measured;
 * * All Off: no scan of it is measured, so nothing here can bind it.
 */
const UNBUILT_PLACES: readonly MapPlace[] = [
  ...['ScreenUpperLeft', 'ScreenUpperRight', 'ScreenLowerLeft', 'ScreenLowerRight', 'ScreenSelect', 'ScreenPrev', 'ScreenNext']
    .map((key): MapPlace => ({
      key,
      surface: 'keypad',
      presses: ['short'],
      boundBy: 'remote',
      built: false,
      why: SCREEN_KEY,
    })),
  ...['WatchTV', 'WatchAMovie', 'ListenToMusic', 'MoreActivities'].map((key): MapPlace => ({
    key,
    surface: 'keypad',
    presses: ['short'],
    boundBy: 'remote',
    built: false,
    why: ACTIVITY_KEY,
  })),
  {
    key: 'Help',
    surface: 'keypad',
    presses: ['short'],
    boundBy: 'activity',
    built: false,
    why: 'Logitech\'s compiles bind Help in every activity\'s map to that activity\'s own help, and this build binds '
      + 'nothing on it yet',
  },
  {
    key: 'AllOff',
    surface: 'keypad',
    presses: ['short'],
    boundBy: 'remote',
    built: false,
    why: 'no device\'s or activity\'s map binds this key: it switches everything off, and its scan is not measured',
  },
];

/**
 * The family's places: the 41 keypad keys its maps bind, in the scan order of the recipe keys' table, a short press
 * each, since the firmware tells no long press from a short one, bindable in a device's own map and an activity's; then
 * the 13 keys of the drawing no choice is built on. 54 in all, the drawing's count.
 */
const FOUR_SLOT_PLACES: readonly MapPlace[] = [
  ...FOUR_SLOT_RECIPE_KEYS.keys.map((key): MapPlace => ({
    key,
    surface: 'keypad',
    presses: ['short'],
    boundBy: 'both',
    built: true,
  })),
  ...UNBUILT_PLACES,
];

/**
 * The family's activity key rules in its words, made on first use rather than as the module loads: this module and the
 * one holding the rule reach each other through the registry, and a table made at load could run before the rule's
 * module is ready. Refused, by `keyRulesIn`, where a scan of the rules has no word.
 */
let wordRules: ActivityKeyRules<string> | undefined;
export const fourSlotActivityKeyWords = (): ActivityKeyRules<string> => {
  wordRules ??= keyRulesIn(FOUR_SLOT_ACTIVITY_KEYS, (scan) => WORD_OF_SCAN.get(scan));
  return wordRules;
};

/**
 * **Whether a default screen's entry is drawn as `name`**, as the activity rule asks it of the control device's screen
 * for the Exit key, the one name this family's rule looks for: where the entry's label, or its command's own name when
 * it has none, is `name`.
 *
 * **Why this is not the build's own function.** The build asks the same question of a container, `fourSlotDrawsName`:
 * an item draws `name` where its label read back is `name`, or is the label a page lays `name` out as, in the
 * configuration's own letters. That needs a container's letters, which the maps do not read. The two agree for `Exit`:
 * a page draws `Exit` whole on one line, so an item draws it exactly where the page laid out a command named `Exit`, and
 * a page's layout of any other name is that name whole, broken over two lines read back with a space, or cut with `..`,
 * none of which reads `Exit`. `test/families/harmony-600-650-700/recipemaps.test.ts` holds the two item by item on
 * the three reference documents and on one whose control device draws Exit.
 */
export function fourSlotScreenEntryDraws(entry: { readonly command: string; readonly label?: string }, name: string): boolean {
  return (entry.label ?? entry.command) === name;
}

/**
 * **The screens an activity of the Harmony 600, 650, 665 and 700 opens on**, by the words a document states them in,
 * `RecipeActivity.opensOn`, `FamilyMaps.openingScreens`: its working screen, "Commands", the default and the word
 * Logitech's favourites page draws on its way back to it, and its own device list, "Devices", the word the working
 * screen draws over the centre key below it, which opens that list, `reference/architectures/harmony-600-650-700/
 * compiler.md`, "The working screen". The words are the Harmony One's, so a document keeps its meaning across the two
 * families. The start shows each, `fourSlotOpeningInstruction` in `activityscreen.ts`.
 */
export const FOUR_SLOT_OPENING_SCREENS = ['Commands', 'Devices'] as const;

/**
 * **The screen an activity of these remotes has that the build opens none on yet**, `FamilyMaps.unbuiltOpeningScreens`:
 * the favourites page, "Favorites", which Logitech's compiles of a Harmony 650 draw behind an entry of the working screen
 * of an activity showing favourite channels, and which this family's build draws as a page of the person's own instead.
 */
export const FOUR_SLOT_UNBUILT_OPENING_SCREENS = ['Favorites'] as const;

export const FOUR_SLOT_MAPS: FamilyMaps = {
  places: () => FOUR_SLOT_PLACES,
  // The device's catalogue entry as the build reads it, through what every compiled family's maps share.
  commands: catalogueDeviceCommands,
  // The compiler's layout with the family's hard keys, what the build cannot carry dropped, each scan in its word.
  deviceMap: (commands) => hardKeysDeviceMap(
    commands,
    HARD_KEYS,
    (scan) => WORD_OF_SCAN.get(scan),
    'the Harmony 600, 650 and 700',
  ),
  // The rule of two roles in the family's words over the devices' default maps.
  activityMap: (activity, deviceOf) => ruleActivityMap(
    activity,
    deviceOf,
    fourSlotActivityKeyWords(),
    fourSlotScreenEntryDraws,
  ),
  openingScreens: FOUR_SLOT_OPENING_SCREENS,
  unbuiltOpeningScreens: FOUR_SLOT_UNBUILT_OPENING_SCREENS,
};
