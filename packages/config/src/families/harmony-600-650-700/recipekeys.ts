/**
 * The keys a document chooses otherwise, built on the Harmony 600, 650 and 700, `Family.recipeKeys`, requirements R31
 * and R32: which keys a document may name, by Logitech's word for each, the scan each word is, and how a device mode's
 * own map takes another binding once the device is composed.
 *
 * **Which keys.** The 41 keypad keys of the family's hard key table, `HARD_KEYS`: the keys a device mode's own map holds
 * an entry for on every device mode this family's builder writes, `deviceModeKeyMap`, and the keys an activity's map is
 * built over by the activity key rule, whose every key is among them. Left out, each for its reason, and listed by the
 * maps as places no choice is built on, `recipemaps.ts`: the four keys beside the screen and the three below it, which
 * the screen speaks for and a device mode binds to nothing; the activity keys and Help, which the map that is always
 * installed binds; and All Off, whose scan is not measured. An activity's keypad map is a set of keypad keys,
 * `reference/config-format/modes-and-keys.md`, so a choice on a screen's key would take that key away from the screen.
 *
 * **One table for the three models.** The Harmony 600, 650 and 700 share one face and the 650's and 700's drawings take
 * every scan from the 600's, `reference/remotes/harmony-650/keys.md` and `reference/remotes/harmony-700/keys.md`; each
 * has mode 0 listing every scan from 1 to 54. So no row here differs by skin, and a difference measured later would be
 * a table by skin in this family, never a test of which remote it is.
 *
 * **How device mode's map is rebound: in place.** Every device mode the family's builder writes states one entry for
 * the press of each of these keys, bound to a list or swallowed, so changing what a key does is one entry's operand and
 * opcode, `bindDeviceModeKey`, and leaving it bound to nothing is the swallow the builder already writes for a key the
 * device has no command for. The press only: the firmware tells no long press from a short one, section 340.
 *
 * Measured on configurations, never on a unit: no Harmony 600, 650 or 700 has been given a configuration with a key
 * chosen otherwise, so what the remote does with one is not checked.
 */
import type { Container } from '../../container/gspm.ts';
import { ComposeError } from '../../shared/core.ts';
import { bindDeviceModeKey } from '../../shared/modes.ts';
import type { RecipeKeyBuilder } from '../family.ts';
import { HARD_KEYS } from './devicemode.ts';

/**
 * Logitech's word for each of the 41 keypad keys a document may choose on the Harmony 600, 650 and 700, by scan, in
 * scan order: the words the drawing gives each scan, `packages/silhouettes/src/models/h600.ts`, which Logitech's button
 * maps named against a configuration compiled to a known setup, section 133, the devices' own maps deciding the four up
 * and down keys, section 323. `packages/silhouettes/test/recipekeys.test.ts` holds them to the drawing.
 *
 * **Scan 54 is `Enter`, the key printed "E" with "enter" below it**, which the drawing names but carries no scan for,
 * since no button map of section 133's names it. What gives it is what Logitech's compiler binds there: a device's
 * `NumberEnter`, the one candidate any device of the family's population offered, `HARD_KEYS`, and the command the
 * Harmony One's Enter key takes too. Scans 6, 11 and 35 are the others no reading names, against All Off and the two
 * arrows below the screen, so elimination alone does not settle it. No press of the key on a unit has measured it.
 */
const FOUR_SLOT_KEYPAD_KEYS: readonly { readonly scan: number; readonly key: string }[] = [
  { scan: 10, key: 'Menu' }, { scan: 12, key: 'Exit' }, { scan: 13, key: 'Red' }, { scan: 14, key: 'VolumeUp' },
  { scan: 15, key: 'VolumeDown' }, { scan: 16, key: 'VolumeMute' }, { scan: 17, key: 'Number4' },
  { scan: 18, key: 'Number7' }, { scan: 19, key: 'NumberPlus' }, { scan: 20, key: 'Number0' },
  { scan: 21, key: 'SkipBack' }, { scan: 22, key: 'Rewind' }, { scan: 23, key: 'Record' }, { scan: 24, key: 'Number1' },
  { scan: 26, key: 'UpArrow' }, { scan: 27, key: 'DownArrow' }, { scan: 28, key: 'Yellow' }, { scan: 29, key: 'Blue' },
  { scan: 30, key: 'FastForward' }, { scan: 31, key: 'ChannelUp' }, { scan: 32, key: 'ChannelDown' },
  { scan: 33, key: 'Guide' }, { scan: 36, key: 'Info' }, { scan: 37, key: 'Number6' }, { scan: 38, key: 'SkipForward' },
  { scan: 39, key: 'Number3' }, { scan: 40, key: 'Stop' }, { scan: 41, key: 'DirectionRight' },
  { scan: 42, key: 'DirectionDown' }, { scan: 43, key: 'PrevChannel' }, { scan: 44, key: 'Play' },
  { scan: 45, key: 'Number9' }, { scan: 46, key: 'Pause' }, { scan: 47, key: 'Number2' }, { scan: 48, key: 'Number5' },
  { scan: 49, key: 'Green' }, { scan: 50, key: 'DirectionUp' }, { scan: 51, key: 'Select' },
  { scan: 52, key: 'DirectionLeft' }, { scan: 53, key: 'Number8' }, { scan: 54, key: 'Enter' },
];

/** The scan of each word, for the shared composer and the binding below; a word not on the keypad has none. */
const SCAN_OF_KEY: ReadonlyMap<string, number> = new Map(FOUR_SLOT_KEYPAD_KEYS.map((one) => [one.key, one.scan]));

/**
 * The scans a device mode's map and an activity's map bind on the Harmony 600, 650 and 700: the hard key table's, which
 * every device mode the builder writes states an entry for. The words above are these scans exactly, which
 * `test/families/harmony-600-650-700/recipekeys.test.ts` holds.
 */
export const FOUR_SLOT_KEYPAD_SCANS: ReadonlySet<number> = new Set(HARD_KEYS.map((key) => key.scan));

/**
 * Device mode's own map for the device of `group`, with the press of the key named `key` running `list`, or swallowed
 * where `list` is undefined: the word turned into its scan here, and the entry rebound in place by the step the
 * compiled families whose device modes state every key share, `bindDeviceModeKey`.
 */
function bindFourSlotDeviceModeKey(c: Container, group: number, key: string, list: number | undefined): Uint8Array {

  const scan = SCAN_OF_KEY.get(key);
  if (scan === undefined || !FOUR_SLOT_KEYPAD_SCANS.has(scan)) {
    throw new ComposeError(`a Harmony 600, 650 or 700 device mode binds no key named ${key}`);
  }

  return bindDeviceModeKey(c, group, scan, list, key);

}

export const FOUR_SLOT_RECIPE_KEYS: RecipeKeyBuilder = {
  keys: FOUR_SLOT_KEYPAD_KEYS.map((one) => one.key),
  scanOf: (key) => SCAN_OF_KEY.get(key),
  bindDeviceModeKey: bindFourSlotDeviceModeKey,
};
