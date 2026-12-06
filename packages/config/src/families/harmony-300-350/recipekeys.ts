/**
 * The keys a document chooses otherwise in a device's own map, built on the Harmony 300 and 350, `Family.recipeKeys`:
 * which keys a document may name, by Logitech's word for each, the scan each word is on each printing, and how a
 * device's map takes another binding once every device is composed.
 *
 * **A device's own map only.** On these remotes a device key selects the device's map and that map is device mode,
 * `reference/how-a-harmony-works.md`; the one activity, Watch TV, has no map of its own, so an activity's key is not
 * built here, `owners`.
 *
 * **Which keys, per printing.** Every key of the keypad whose code was heard by pressing it with a receiver listening,
 * as the drawings carry them, `reference/remotes/harmony-350/keys.md` and `reference/remotes/harmony-300/keys.md`, but
 * the four device keys and Watch TV, which the key table binds and no device's map: 48 on the Harmony 350, skin 104,
 * and 44 on the European Harmony 300, skin 79. **The two printings differ on three keys**: scan 2 is the 350's fifth
 * favourite and the 300's third, scan 11 the 350's third favourite and the 300's Teletext, and scan 16 the 350's DVR
 * and the 300's List, so a word is turned into its scan on the printing the configuration states. **One more on the
 * Harmony 350, DVR**, which no press has decided and the drawing carries no scan for: scan 16 rests on configurations,
 * `reference/remotes/harmony-350/keys.md`, and it is the scan the family's build binds a device's DVR or List on,
 * `NO_SCREEN_HARD_KEYS`, as Logitech's compiles of the 350 bind a television's List there, so a document has to be able
 * to state that key as a build would otherwise lay it. **Two more on the European Harmony 300, the arrows**, for the
 * same reason: no press decided them, `reference/remotes/harmony-300/keys.md`, and scans 25 and 26 rest on
 * configurations, the 350's own and Logitech's compile of a Harmony 300 binding a receiver's PageUp and PageDown there,
 * as the family's build binds a device's, `NO_SCREEN_HARD_KEYS`, so a takeover states them doing nothing where the
 * remote leaves them unbound. The other keys whose code nothing measured are left out, the 350's Live and the 300's
 * Clear, Enter, Input and Live, which no build of the family binds, and so is every key of the US Harmony 300, skin 78,
 * which no one has pressed. `packages/silhouettes/test/recipekeys.test.ts`
 * holds each table to its drawing.
 *
 * **How a device's map is rebound.** These maps state only the keys a device binds, so a choice puts the key's entry in,
 * changes the list it runs, or takes it out for a key chosen to do nothing, `withMapBinding`. A command of another
 * device of the document runs that device's own send list, as a Logitech compile's television runs its receiver's
 * volume: the same list both maps name, `composeNoScreenSetup`.
 *
 * Measured on configurations: what a key bound so sends is what Logitech's compiles of these remotes hold, read by a
 * takeover and its build held side by side, `make takeover-census`; no unit has been given a configuration with a key
 * chosen otherwise.
 */
import type { Container } from '../../container/gspm.ts';
import { ComposeError } from '../../shared/core.ts';
import type { RecipeKeyBuilder } from '../family.ts';
import type { MapPlace } from '../maps.ts';
import { mapOfGroup, PRESS, withMapBinding } from './devices.ts';

/** One key of a printing a device's map may bind: Logitech's word, as the drawing names it, and the scan it raises. */
interface PrintedKey {
  readonly key: string;
  readonly scan: number;
}

/** The Harmony 350's, skin 104, by scan. */
const H350_KEYS: readonly PrintedKey[] = [
  { scan: 2, key: 'Favorite5' }, { scan: 3, key: 'Power' }, { scan: 8, key: 'Favorite1' }, { scan: 9, key: 'Favorite2' },
  { scan: 10, key: 'Menu' }, { scan: 11, key: 'Favorite3' }, { scan: 12, key: 'Exit' }, { scan: 13, key: 'Red' },
  { scan: 14, key: 'DirectionLeft' }, { scan: 15, key: 'VolumeMute' }, { scan: 16, key: 'Dvr' },
  { scan: 17, key: 'Number4' }, { scan: 18, key: 'Number7' }, { scan: 19, key: 'Clear' }, { scan: 20, key: 'Number0' }, { scan: 21, key: 'SkipBack' },
  { scan: 22, key: 'Rewind' }, { scan: 23, key: 'Record' }, { scan: 24, key: 'Number1' }, { scan: 25, key: 'UpArrow' },
  { scan: 26, key: 'DownArrow' }, { scan: 27, key: 'Green' }, { scan: 28, key: 'Yellow' }, { scan: 29, key: 'Blue' },
  { scan: 30, key: 'FastForward' }, { scan: 31, key: 'DirectionRight' }, { scan: 32, key: 'PrevChannel' },
  { scan: 33, key: 'Guide' }, { scan: 34, key: 'Favorite4' }, { scan: 35, key: 'Input' }, { scan: 36, key: 'Info' },
  { scan: 37, key: 'Number6' }, { scan: 38, key: 'SkipForward' }, { scan: 39, key: 'Number3' }, { scan: 40, key: 'Stop' },
  { scan: 41, key: 'ChannelDown' }, { scan: 42, key: 'DirectionDown' }, { scan: 44, key: 'Play' },
  { scan: 45, key: 'Number9' }, { scan: 46, key: 'Pause' }, { scan: 47, key: 'Number2' }, { scan: 48, key: 'Number5' },
  { scan: 49, key: 'VolumeUp' }, { scan: 50, key: 'Select' }, { scan: 51, key: 'DirectionUp' },
  { scan: 52, key: 'VolumeDown' }, { scan: 53, key: 'Number8' }, { scan: 54, key: 'Enter' }, { scan: 55, key: 'ChannelUp' },
];

/** The European Harmony 300's, skin 79, by scan. */
const H300_EUROPEAN_KEYS: readonly PrintedKey[] = [
  { scan: 2, key: 'Favorite3' }, { scan: 3, key: 'Power' }, { scan: 8, key: 'Favorite1' }, { scan: 9, key: 'Favorite2' },
  { scan: 10, key: 'Menu' }, { scan: 11, key: 'Teletext' }, { scan: 12, key: 'Exit' }, { scan: 13, key: 'Red' },
  { scan: 14, key: 'DirectionLeft' }, { scan: 15, key: 'VolumeMute' }, { scan: 16, key: 'List' },
  { scan: 17, key: 'Number4' }, { scan: 18, key: 'Number7' }, { scan: 20, key: 'Number0' }, { scan: 21, key: 'SkipBack' },
  { scan: 22, key: 'Rewind' }, { scan: 23, key: 'Record' }, { scan: 24, key: 'Number1' }, { scan: 25, key: 'UpArrow' },
  { scan: 26, key: 'DownArrow' }, { scan: 27, key: 'Green' }, { scan: 28, key: 'Yellow' }, { scan: 29, key: 'Blue' }, { scan: 30, key: 'FastForward' },
  { scan: 31, key: 'DirectionRight' }, { scan: 32, key: 'PrevChannel' }, { scan: 33, key: 'Guide' },
  { scan: 34, key: 'Favorite4' }, { scan: 36, key: 'Info' }, { scan: 37, key: 'Number6' }, { scan: 38, key: 'SkipForward' },
  { scan: 39, key: 'Number3' }, { scan: 40, key: 'Stop' }, { scan: 41, key: 'ChannelDown' },
  { scan: 42, key: 'DirectionDown' }, { scan: 44, key: 'Play' }, { scan: 45, key: 'Number9' }, { scan: 46, key: 'Pause' },
  { scan: 47, key: 'Number2' }, { scan: 48, key: 'Number5' }, { scan: 49, key: 'VolumeUp' }, { scan: 50, key: 'Select' },
  { scan: 51, key: 'DirectionUp' }, { scan: 52, key: 'VolumeDown' }, { scan: 53, key: 'Number8' },
  { scan: 55, key: 'ChannelUp' },
];

/** Each printing's keys, by skin; a skin with no row has no key a choice is built on. */
export const NO_SCREEN_KEYS_BY_SKIN: Readonly<Record<number, readonly PrintedKey[]>> = {
  104: H350_KEYS,
  79: H300_EUROPEAN_KEYS,
};

/**
 * **The four device keys by the drawing's word for each, per printing**, in the order of `DEVICE_KEYS`, top left, top
 * right, bottom left and bottom right: on the Harmony 350, skin 104, TV/Media, Cable/PC, AVR/Game and DVD/Music, and on
 * the European Harmony 300, skin 79, TV, Cable/Sat, DVD and VCR/Aux, `reference/remotes/harmony-350/keys.md` and
 * `reference/remotes/harmony-300/keys.md`. What is printed on them differs between units of one model, so a device key
 * is known by its place and the word is the drawing's for that place, the one an application finds the key by on the
 * drawing, `data-name`. `packages/silhouettes/test/recipekeys.test.ts` holds each word to the drawing's key at the
 * place's scan. A skin with no row, the US Harmony 300's 78, has no drawing word here, as it has no recipe key.
 */
export const NO_SCREEN_DEVICE_KEY_WORDS: Readonly<Record<number, readonly string[]>> = {
  104: ['TvMedia', 'CablePc', 'AvrGame', 'DvdMusic'],
  79: ['Tv', 'CableSat', 'Dvd', 'VcrAux'],
};

/** The Watch TV key, by the drawing's word, the same on both printings: it starts the one activity, scan 6. */
const WATCH_TV_WORD = 'WatchTV';

/** Why a person's choice is not built on a device key, which selects a device's own map rather than sitting in one. */
const DEVICE_KEY_WHY = 'no device\'s map binds this key: a device key selects one device\'s own map, device mode, and which '
  + 'device it selects is the device key that device states';

/** Why a person's choice is not built on Watch TV. */
const WATCH_TV_WHY = 'no device\'s map binds this key: it starts the remote\'s one activity, and the key table binds it outside '
  + 'every map';

/**
 * **The places of the printing of `skin`**, `RecipeKeyBuilder.places`: each key a device's own map binds, the words
 * above in the order of the printing's scans, a short press each, since these remotes give a key in a device's map no
 * second press; then the four device keys and Watch TV, which the key table binds outside every map, `remote` and not
 * built, each with why. Undefined for a skin with no row, so the questions answer it as not built rather than as a
 * remote without keys. A device key's long press, which selects a second device, is the device key a device states and
 * not a press a map binds, so it is not a press of the place here.
 */
function noScreenPlaces(skin: number): readonly MapPlace[] | undefined {

  const keys = NO_SCREEN_KEYS_BY_SKIN[skin];
  const deviceKeys = NO_SCREEN_DEVICE_KEY_WORDS[skin];
  if (keys === undefined || deviceKeys === undefined) return undefined;

  const remote = (key: string, why: string): MapPlace => ({
    key,
    surface: 'keypad',
    presses: ['short'],
    boundBy: 'remote',
    built: false,
    why,
  });

  return [
    ...keys.map((one): MapPlace => ({
      key: one.key,
      surface: 'keypad',
      presses: ['short'],
      boundBy: 'device',
      built: true,
    })),
    ...deviceKeys.map((key) => remote(key, DEVICE_KEY_WHY)),
    remote(WATCH_TV_WORD, WATCH_TV_WHY),
  ];

}

/** Every word of every printing, the 350's first and then the 300's own, each once. */
const WORDS: readonly string[] = [...new Set(Object.values(NO_SCREEN_KEYS_BY_SKIN).flatMap((keys) => keys.map((one) => one.key)))];

/** The scan of `key` on the printing of `skin`, or undefined where that printing has no such key. */
function scanOnSkin(key: string, skin: number): number | undefined {
  return NO_SCREEN_KEYS_BY_SKIN[skin]?.find((one) => one.key === key)?.scan;
}

/**
 * The scan of `key`: on the printing of `skin` where given, and otherwise the scan every printing that has the key puts
 * it on, undefined where two put it on different scans, as the favourite keys 3 and 5 and Teletext.
 */
function scanOf(key: string, skin?: number): number | undefined {

  if (skin !== undefined) return scanOnSkin(key, skin);

  const scans = new Set(Object.keys(NO_SCREEN_KEYS_BY_SKIN).flatMap((one) => {
    const scan = scanOnSkin(key, Number(one));
    return scan === undefined ? [] : [scan];
  }));
  const printings = Object.keys(NO_SCREEN_KEYS_BY_SKIN).length;
  const holding = Object.values(NO_SCREEN_KEYS_BY_SKIN).filter((keys) => keys.some((one) => one.key === key)).length;

  return scans.size === 1 && holding === printings ? [...scans][0] : undefined;

}

/**
 * The device's own map, the one the key of `group` selects, with the press of the key named `key` running `list`, or
 * with no entry for it where `list` is undefined: the word turned into its scan on the configuration's printing.
 */
function bindNoScreenDeviceModeKey(c: Container, group: number, key: string, list: number | undefined): Uint8Array {

  const skin = (c.versionWord ?? -1) & 0xff;
  const scan = scanOnSkin(key, skin);
  if (scan === undefined) throw new ComposeError(`a Harmony 300 or 350 of skin ${skin} has no key named ${key} a device's map binds`);

  return withMapBinding(c, mapOfGroup(c, group), PRESS | scan, list).blob;

}

/**
 * The family's builder of a document's keys. Its `resolve`, which reads a build back, lives beside the build in
 * `keyanswers.ts` and joins this object in the family's index, since the build itself binds a choice through
 * `bindDeviceModeKey` here.
 */
export const NO_SCREEN_RECIPE_KEYS: RecipeKeyBuilder = {
  keys: WORDS,
  scanOf,
  owners: 'device',
  bindDeviceModeKey: bindNoScreenDeviceModeKey,
  places: noScreenPlaces,
};
