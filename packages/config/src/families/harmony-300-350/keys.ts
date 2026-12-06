/**
 * The Harmony 300 and 350's keypad as a composed device meets it: which command each key takes in a device's
 * own key map, which scan code and output pin each of the four device keys has, and where the configuration
 * keeps the key maps, the start up instructions and the timers. The no screen family's own facts, plan 007; a
 * module outside `families/` reaches them through the family.
 *
 * **Measured on one compile of one model**, Logitech's compile of the Harmony 350 test setup, the lab's
 * `work/setups/h350-test/compile-Result.EzHex`, and nowhere else, which is why the
 * table below says the Harmony 350 where the family is the Harmony 300's as well: the 300's keypad is smaller
 * and no 300 compile has been fitted. `packages/config/test/families/harmony-300-350/noscreen.test.ts` holds the fit.
 */
import type { HardKey } from '../../compose/devicemode.ts';
import { DEVICE_KEY_SLOTS, type DeviceKey, type DeviceKeySlots } from '../../inventory/devicekeys.ts';
import { ComposeError } from '../../shared/core.ts';

/**
 * Which command each hard key takes in a device's own key map, the family's `deviceModeKeys`, `deviceModeLayout`
 * reading it: per key, the commands in order of preference, the first the device has.
 *
 * **Fitted to the eight devices of Logitech's compile of the Harmony 350 test setup**, each device's map read
 * key by key and each binding named by the catalogue command whose composed record is the record it sends, word
 * for word. On the five devices whose maps hold their own commands only (the LG TV, the Plasma, the Denon, the
 * Switch and the Knoll) this table gives every key Logitech bound to the device's own command and no other, 108
 * keys, with three kinds of binding left out on purpose, each a question this table cannot answer:
 *
 * * **The Input key, scan 35, sends the LG TV's InputNext on all eight maps**, the Plasma's included, which has
 *   inputs of its own: a binding to another device, which by the one compile is the TV the activity shows on,
 *   or the first television, and nothing here tells the two apart.
 * * **Favourite 5, scan 2, takes a command no other key takes on two devices**, Home on the LG and Internet on
 *   the Plasma, and nothing on the other six: a favourite key is one of the five soft buttons a device's button
 *   map in Logitech's service states, the KPN's saved one shows it, and which command a device's default soft
 *   buttons hold is not read. Its other four soft buttons, scans 8, 9, 11 and 34, hold nothing on any of the
 *   seven devices without favourites.
 * * **Volume and mute go to the Denon on five maps**, the Knoll's, the Switch's, the Kodi's, the Sony HT's and
 *   the KPN's, though the Sony HT and the Kodi have volume commands of their own; the LG TV, the Plasma and the
 *   Denon keep theirs. So which device a device mode's volume goes to is Logitech's choice per device, and this
 *   table gives every device its own.
 *
 * And the KPN's map binds three of the table's keys and nothing else of its own, so it is not a sample of a device's
 * own map. **Why is read**, and it is the account, not a rule: the service compiles
 * a device's keys from its mode map, and that account's KPN mode map is the one the setup builder saved with
 * `SaveButtonMaps` to put the favourites on, which reads its 35 hard buttons as unassigned. The same catalogue KPN on
 * an account nothing saved binds every key this table gives it, and two more, Replay and Advance on the skip keys,
 * which no prefer list here names, `noscreenfromnothing.test.ts`; the one other device of the family's compiles with
 * a Replay, a Sony VCR on a Harmony 300, binds it on no key, so one for and one against, and they are not added.
 * This gave the activity the map ends in as the reason, until another KPN box's map, the activity ending in it too,
 * was found binding 33 of its own codes, `noscreenactivity.test.ts`; and then no reason, until the saved mode map
 * above was read. **Scan 3, Power, is not here**: a device's power key sends its power step where
 * the catalogue's power is a toggle and switches its power variable where it is not, `devices.ts`.
 *
 * **Scan 16 takes a device's `List` where it has no `DVR`**: the key the Harmony 350 prints DVR and the European
 * Harmony 300 prints List, `reference/remotes/harmony-300/keys.md`. No device of the test setup has a `List`; over the
 * family's compiles the four devices with a DVR bind it there, and two of the three with a List and no DVR bind that,
 * a television on a Harmony 350 compile and a set top box on a Harmony 300 one, which a takeover with a catalogue
 * device chosen found missing from the build; the third, another owner's LG television, binds nothing there, and the
 * files do not say why, `noscreenrouting.test.ts`.
 *
 * The names are the scan codes' in `reference/remotes/harmony-350/keys.md`. Scan 54, Enter, takes `NumberEnter`
 * and otherwise `Enter` only where no other key holds it, the Harmony One's rule, `HardKey.ifFree`: the Kodi's
 * Enter is on it because its OK key sends Ok, and the Denon's is not because its OK key sends Enter.
 */
export const NO_SCREEN_HARD_KEYS: readonly HardKey[] = [
  { scan: 10, button: 'Menu', prefer: ['Menu'] },
  { scan: 12, button: 'Exit', prefer: ['Exit', 'Back'] },
  { scan: 13, button: 'Red', prefer: ['Red'] },
  { scan: 27, button: 'Green', prefer: ['Green'] },
  { scan: 28, button: 'Yellow', prefer: ['Yellow'] },
  { scan: 29, button: 'Blue', prefer: ['Blue'] },
  { scan: 14, button: 'Left', prefer: ['DirectionLeft'] },
  { scan: 31, button: 'Right', prefer: ['DirectionRight'] },
  { scan: 42, button: 'Down', prefer: ['DirectionDown'] },
  { scan: 51, button: 'Up', prefer: ['DirectionUp'] },
  { scan: 15, button: 'Mute', prefer: ['Mute'] },
  { scan: 49, button: 'Volume up', prefer: ['VolumeUp'] },
  { scan: 52, button: 'Volume down', prefer: ['VolumeDown'] },
  { scan: 19, button: 'Clear', prefer: ['Clear', '-'] },
  { scan: 20, button: '0', prefer: ['0'] },
  { scan: 24, button: '1', prefer: ['1'] },
  { scan: 47, button: '2', prefer: ['2'] },
  { scan: 39, button: '3', prefer: ['3'] },
  { scan: 17, button: '4', prefer: ['4'] },
  { scan: 48, button: '5', prefer: ['5'] },
  { scan: 37, button: '6', prefer: ['6'] },
  { scan: 18, button: '7', prefer: ['7'] },
  { scan: 53, button: '8', prefer: ['8'] },
  { scan: 45, button: '9', prefer: ['9'] },
  { scan: 21, button: 'Skip back', prefer: ['ChapterPrev', 'SkipBack', 'SkipBackward'] },
  { scan: 38, button: 'Skip forward', prefer: ['ChapterNext', 'SkipForward'] },
  { scan: 22, button: 'Rewind', prefer: ['Rewind'] },
  { scan: 30, button: 'Fast forward', prefer: ['FastForward'] },
  { scan: 23, button: 'Record', prefer: ['Record'] },
  { scan: 40, button: 'Stop', prefer: ['Stop'] },
  { scan: 44, button: 'Play', prefer: ['Play'] },
  { scan: 46, button: 'Pause', prefer: ['Pause'] },
  { scan: 25, button: 'Up arrow', prefer: ['PageUp'] },
  { scan: 26, button: 'Down arrow', prefer: ['PageDown'] },
  { scan: 32, button: 'Previous channel', prefer: ['ChannelPrev', 'Prev', 'Back'] },
  { scan: 33, button: 'Guide', prefer: ['Guide'] },
  { scan: 36, button: 'Info', prefer: ['Info'] },
  { scan: 41, button: 'Channel down', prefer: ['ChannelDown'] },
  { scan: 55, button: 'Channel up', prefer: ['ChannelUp'] },
  { scan: 50, button: 'OK', prefer: ['OK', 'Ok', 'Select', 'Enter'] },
  { scan: 54, button: 'Enter', prefer: ['NumberEnter'], ifFree: ['Enter'] },
  { scan: 16, button: 'DVR', prefer: ['DVR', 'List'] },
];

/**
 * **Keys a device's own map takes on one printing and not the other**, per skin, read as `NO_SCREEN_HARD_KEYS` is: the
 * European Harmony 300's Teletext key, scan 11, `reference/remotes/harmony-300/keys.md`, which the Harmony 350 has as
 * its third favourite key. Logitech's two compiles of that printing bind the device's `Teletext` there on all three of
 * their devices that have one, a television in each and a set top box, `noscreenrouting.test.ts`. `TextTv` second is our
 * choice: the catalogue names the same code so on a television with no `Teletext`, and no compile read holds one. The
 * Harmony 350 stores the same command bound to no key, `STORED_UNBOUND`. A skin with no row has no such key.
 */
export const SKIN_HARD_KEYS: Readonly<Record<number, readonly HardKey[]>> = {
  79: [{ scan: 11, button: 'Teletext', prefer: ['Teletext', 'TextTv'] }],
};

/** The Power key's scan code, whose binding in a device's map is the power step or the power variable's switch. */
export const POWER_SCAN = 3;

// ---------------------------------------------------------------------------------------------------------------
// Logitech's routing in a device's map. Every rule below is a choice Logitech's service
// makes and its compiler writes, copied so that a device composed here stores and binds what Logitech's compile of
// the same setup does. The service states two of them itself: its mode maps of the test setup's eight devices, the
// lab's `work/myharmony/responses/20261031-h350-setup_GetDeviceModeButtonMaps-all.json`, carry an override on the
// keys a device's map borrows, `TvInput` to the TV key's mode and the volume keys to the receiver, where a Harmony
// 300 record's give the volume keys to the TV key's mode, `VOLUME_ROUTING_BY_SKIN`. What the service
// does for a setup it was never asked about is not read; the rules are what its compiles show, with their counts.
// `packages/config/test/families/harmony-300-350/noscreenrouting.test.ts` holds each.

/**
 * The Input key, and the commands a device's own Input key takes, first the device has: on every compile of the
 * family read, every device map's Input sends the input command of the device on the TV key's short press, the
 * device mode the service calls its TV mode, and that device's own map binds it too; which command was each time
 * the first of these the device has: `InputNext` on the test setup's LG and the Harmony 300's Panasonic, `Input` on
 * another owner's LG, `Source` on the Philips of the bench 350's first configuration. A TV mode device with none of
 * them, the plasma of three compiles, leaves Input bound on no map.
 */
export const INPUT_KEY = { scan: 35, prefer: ['InputNext', 'Input', 'Source'] } as const;

/** Volume up, volume down and mute, which a device's map takes from another device where Logitech routes them. */
export const VOLUME_SCANS: readonly number[] = [49, 52, 15];

/**
 * Logitech's numeric device types the routing below asks about, the names its service's reply gives them in the
 * lab's test setup capture: a television, and the receiver, `StereoReceiver`.
 */
export const TELEVISION_TYPE = 1;
export const RECEIVER_TYPE = 5;

/**
 * The commands a television's fifth favourite key takes in its own map, first the device has, per skin, and the key's
 * scan where the skin's keypad has the key: `Fav5` in the service's mode maps, the Harmony 350's. The test setup's LG
 * holds Home there and its plasma Internet, and the plasma holds Internet there in both other Harmony 350 compiles it
 * is in; no device of another type binds it on any compile. **One compile disagrees**: the bench 350's first
 * configuration, compiled for its previous owner, binds nothing there on a Philips television with a Home command,
 * and nothing says whether that owner changed it; the test setup's compile is the one composed against, so it
 * decides. **The order of the two is not measured**: no television read has both commands, so putting Internet first
 * fails no test, a control run and reverted.
 *
 * **The European Harmony 300's keypad has no such key**: four favourite keys and Teletext where the 350 has five,
 * `reference/remotes/harmony-300/keys.md`. Its row has no scan, and the command is stored with a send list nothing
 * calls and bound to no key, as both of Logitech's Harmony 300 compiles whose television has either command store it,
 * 2 of 2, `noscreenstored.test.ts`; the order of the two is taken from the 350's row, neither television having both.
 */
export const FAVOURITE_FIVE: Readonly<Record<number, { readonly scan?: number; readonly prefer: readonly string[] }>> = {
  104: { scan: 2, prefer: ['Home', 'Internet'] },
  79: { prefer: ['Home', 'Internet'] },
};

/**
 * A command Logitech stores for a device and binds to no key of the Harmony 350, since the key the service puts it
 * on, `Teletext` in its mode maps, is not on that keypad: the device's Teletext, stored with a send list nothing
 * calls. In the service's maps of the test setup the key is on the plasma's and the KPN's, the two of eight devices
 * with a Teletext command; on the five Harmony 350 compiles read, 11 of 11 devices with the command store it so.
 * The Harmony 300, which has the key, binds it there, so this is the Harmony 350's.
 */
export const STORED_UNBOUND: readonly string[] = ['Teletext'];

/**
 * A command Logitech stores for a television, with a send list nothing calls, where no key of its map binds it and
 * the setup holds another device: the television's `Back`.
 *
 * **Measured** over the twelve current compiles of the family, `noscreenstored.test.ts`. Three televisions have a
 * `Back` command no key of their map binds, each having `Exit` for the Exit key and `ChannelPrev` for the previous
 * channel key, which take it before `Back` does: the test setup's LG in six compiles, another owner's LG and the
 * bench 350's first Philips. Back is stored so in 7 of those 8 compiles; **the eighth is the one compile where the
 * LG is the setup's only device**, and it stores no Back at all. Of the devices of other types with a `Back` no key
 * binds there is one, a Humax video recorder, and it stores none. So the rule as stated fits all nine and **each of
 * its two conditions rests on one compile**: the type on the Humax, the other device on the lone LG. Every one of
 * the three televisions was also on the TV key, so "the TV mode device" fits the same files as "a television". What
 * Logitech stores Back for is not read; no key or list of any compile sends it.
 */
export const TELEVISION_STORED_UNBOUND: readonly string[] = ['Back'];

/**
 * The values a device's power variable is set to by a list of its own that nothing calls, `07 FFFF` then the write:
 * the silent flag, so the write runs no transition and sends nothing, `SILENT_WRITE` in `actions.ts`. Logitech's
 * compiles of this family store the two for every device, 0 and 1, 27 of 27 devices over the seven files of the
 * Harmony 300 and 350 read, none of the 54 lists called, and no other list there opens with the flag,
 * `noscreenrouting.test.ts`. What would call them is not read: on the other families a list of this shape is a
 * reset an activity's help or an input change runs, `inputs.ts`.
 */
export const POWER_RESETS: readonly number[] = [0, 1];

/**
 * Which device types Logitech stores one block copies of the ten digits for, each with a send list nothing calls
 * unless a favourite channel does. By type and not by a command, since a Playstation 3 holds copies and has no
 * ChannelUp. Measured on 25 devices of the six current compiles of the family, every one agreeing, ten copies or
 * none: held for 1 television (seven devices), 2 VCR, 16 a satellite receiver, 18 a PVR (six), 23 a game console and
 * 35 a media player (two); not for 4 DVD (two), 5 receiver, 7 projector, 21 a Marantz network receiver, 22 a home
 * theatre system and 30 a switch. A type not in this table is not built yet, `composeNoScreenDevice`, rather than
 * guessed.
 *
 * **Type 34, a DVD recorder, is read on one compile of its own**: Logitech's service compiled a Harmony 300 record
 * holding the catalogue's Panasonic DMR-E100H, which the service's device list names a DVD recorder of type 34, beside
 * a television, a PVR and a receiver, and the recorder's group holds the ten copies, as the television's and the PVR's
 * do and the receiver's does not, `noscreenrouting.test.ts`. So a DVD recorder stores them, as Logitech's client would
 * lead one to expect, since it counts a DVD recorder among the devices that change channels outright, and unlike a DVD
 * player, which the name alone would suggest; the reference has the client's half,
 * `reference/architectures/harmony-300-350/memory.md`. One device of the type, on the Harmony 300.
 */
export const DIGIT_COPIES_BY_TYPE: ReadonlyMap<number, boolean> = new Map([
  [1, true], [2, true], [16, true], [18, true], [23, true], [34, true], [35, true],
  [4, false], [5, false], [7, false], [21, false], [22, false], [30, false],
]);

/** A device of the account, as a setup names it, the catalogue types it and its device key holds it. */
export interface AccountDevice {
  readonly name: string;
  readonly deviceType: number;
  /**
   * Whether the device is on the TV key's short press, infrared group 0, the device key the service calls the TV
   * mode and the Harmony 300 routes volume to, `VOLUME_ROUTING_BY_SKIN`. False when not given.
   */
  readonly tvKey?: boolean;
}

/**
 * Where a model sends the volume and mute of a device that is neither a television nor a receiver: to the account's
 * receiver, or to the device on the TV key.
 */
export type VolumeRouting =
  | 'receiver'
  | 'tvKey';

/**
 * How each model routes a device's volume, by skin: the Harmony 350, skin 104, to the account's first receiver, and
 * the European Harmony 300, skin 79, to the device on the TV key, whatever receiver the account holds.
 *
 * **Measured on Logitech's service**: on a Harmony 300 record holding a television on the TV key, a receiver, a video
 * recorder and a DVD recorder, the service's mode maps give the two recorders' volume keys an override to the TV key's
 * mode naming no device, the DVD recorder's set when it was added with the receiver already on the record; saving
 * the activity again, saving a second activity naming the receiver as its volume device and removing that activity
 * changed no device's override. On a Harmony 350 record every device that is not a television, the receiver's own
 * map included, holds an override naming the receiver, whatever its activities name now. So the override is the
 * product's rule per model, set when a device is added, and not something an activity sets.
 *
 * **Measured in configurations**: on every Logitech compile of the family the lab holds, the counts in
 * `noscreenrouting.test.ts`. The one Harmony 300 compile with a receiver sends both recorders' volume to the
 * television on the TV key, 2 of 2, where the receiver rule would name the receiver; the four Harmony 350 compiles
 * with a receiver send every other device's volume to it, 18 of 18. Where the account holds no receiver the two
 * rules name the same device on every compile read, the TV key's being the first television on each, so those
 * compiles cannot tell the models apart and the 350's falls back to the first television, as before.
 *
 * A table by skin rather than a test of the skin, so `volumeSource` asks it a question. Skin 78, the Harmony 300's
 * US printing, has no row: no configuration or record of it has been read, so it is refused rather than given the
 * European printing's answer.
 */
export const VOLUME_ROUTING_BY_SKIN: Readonly<Record<number, VolumeRouting>> = {
  104: 'receiver',
  79: 'tvKey',
};

/**
 * Whose volume and mute a device's map sends: its own if it is a television or a receiver; otherwise, as its model
 * routes, `VOLUME_ROUTING_BY_SKIN`, the account's first receiver, else its first television, on the Harmony 350, or
 * the device on the TV key on the Harmony 300; otherwise its own. In the account's order, which is the setup's and
 * the metadata archive's. Refuses a skin the table has no row for.
 *
 * **Measured** on all eleven of Logitech's compiles of the family the lab holds, `noscreenrouting.test.ts`: all
 * eight devices of the test setup's compile, which the service's mode maps state as overrides on the five that are
 * neither (the Denon's own map naming the Denon), the KPN's map binding no mute, which its service map gives no
 * override either; the Harmony 300's receiver compile, where the routing to the TV key decides; and with no
 * receiver, the television, which is the TV key's device too. Three devices keep their own on those compiles, a
 * QNAP media player and a Marantz network receiver, both on compiles made for earlier owners, where a person may
 * have used the service's volume screen, which offers that choice per key, and nothing in the files says; and a
 * Harmony 300's KPN, whose map binds no volume at all, for a reason no file states, `noscreenactivity.test.ts`.
 *
 * This named the first receiver on every model<!--superseded--> until Logitech's service was measured around an
 * activity's saves on a Harmony 300 record holding a receiver, `reference/architectures/harmony-300-350/memory.md`.
 */
export function volumeSource(
  device: AccountDevice,
  account: readonly AccountDevice[],
  skin: number,
): string {

  if (device.deviceType === TELEVISION_TYPE || device.deviceType === RECEIVER_TYPE) return device.name;

  const routing = VOLUME_ROUTING_BY_SKIN[skin];
  if (routing === undefined) {
    throw new ComposeError(`no configuration of skin ${skin} has been read, so how it routes a device's volume is not `
      + `known; the skins measured are ${Object.keys(VOLUME_ROUTING_BY_SKIN).join(' and ')}`);
  }

  // The Harmony 300: the TV key's device, whichever device that is, and the device's own where the key holds none.
  if (routing === 'tvKey') return account.find((one) => one.tvKey === true)?.name ?? device.name;

  // The Harmony 350: the first receiver, else the first television, else the device's own.
  const receiver = account.find((one) => one.deviceType === RECEIVER_TYPE);
  if (receiver !== undefined) return receiver.name;

  return account.find((one) => one.deviceType === TELEVISION_TYPE)?.name ?? device.name;

}

/**
 * The family's entry of the reader's table of device keys, `DEVICE_KEY_SLOTS` in `inventory/devicekeys.ts`, which the
 * inventory reads to tell a device from an empty slot; taken here under the family's own names, as the four slot family
 * takes its corner layout, so the keys have one home.
 */
const NO_SCREEN_DEVICE_KEY_SLOTS = DEVICE_KEY_SLOTS[16] as DeviceKeySlots;

/**
 * The four device keys by place, top left, top right, bottom left and bottom right: the scan code each raises
 * and the output pin its press switches, on both models, `reference/architectures/harmony-300-350/memory.md`
 * "A device key and its long press". A device on a key's short press takes the infrared group of the key's
 * place, and a long press device `4 + place`. The table itself is the reader's, `NO_SCREEN_DEVICE_KEY_SLOTS`.
 */
export const DEVICE_KEYS: readonly DeviceKey[] = NO_SCREEN_DEVICE_KEY_SLOTS.keys;

/**
 * The infrared group a long press device takes is this plus its key's place: on all
 * four keys of Logitech's compile of the Harmony 350 test setup, groups 4 to 7 for the top left to the bottom
 * right, and on the one long press of another owner's Harmony 350 compile that selects a device of its own,
 * `reference/architectures/harmony-300-350/memory.md` "Which infrared group a device takes". Logitech's service gives
 * the Harmony 300 no long press, a choice of the service and not a limit of the remote: a 350 build with all four long
 * presses ran on a Harmony 300, groups 4 to 7 heard, so a build of ours gives the 300 the same groups.
 */
export const LONG_PRESS_GROUP_BASE = DEVICE_KEYS.length;

/**
 * The scan codes of the keys a favourite channel goes on, in the order the channels are given, per skin: the
 * Harmony 350's, skin 104. Logitech's compile of the test setup puts the channels 1,
 * 2, 3, 666 and 07, entered in that order, on scans 8, 9, 11, 34 and 2; the three other Harmony 350 compiles with
 * five favourites, which come from two remotes, hold them on the same five scans, and with the fourth and fifth
 * on 34 and 2 where their channels, 4 and then 666 or 130, read as entered in that order too, though nothing
 * records how they were. So the order is scored on one compile and measured with five channels; fewer take the
 * first of them, which is our choice, since no compile holds fewer on a Harmony 350. Which scan is which printed key is `reference/remotes/harmony-350/keys.md`.
 *
 * **The European Harmony 300, skin 79, has four favourite keys**, printed 1 to 4, which raise scans 8, 9, 2 and 34,
 * pressed on a unit, `reference/remotes/harmony-300/keys.md`; scan 11, the 350's third favourite, is its Teletext
 * key. The channels go on them in printed order, our choice: its one compile with favourites holds 1, 2, 3 and 666 on
 * scans 8, 2, 9 and 34, channel 2 on the key printed 3, which is not explained, and one compile says nothing of how the
 * channels were entered. A fifth channel has no key on that printing. Skin 78, the US printing with five, has no row:
 * no configuration of it has been read. A table by skin rather than a test of the skin, so the composer asks it a
 * question.
 */
export const FAVOURITE_SCANS: Readonly<Record<number, readonly number[]>> = {
  104: [8, 9, 11, 34, 2],
  79: [8, 9, 2, 34],
};

/**
 * The two timers a device key's press starts per device on the key, in the order it starts them, as the low
 * byte of the instruction each runs when it fires and its duration in ticks: the pin switched one way at 400
 * and back at 600, measured on every press list of the Harmony 350 compiles read, `memory.md`.
 */
export const KEY_TIMERS: readonly { readonly ticks: number; readonly pinState: number }[] = [
  { ticks: 400, pinState: 0 },
  { ticks: 600, pinState: 2 },
];

/**
 * The raw slots the family's composer edits that the slot map does not name, so that no reader of a base slot is
 * handed a container it has not been run on, `ARCH16_SLOT_MAP`'s docstring: the key maps, base slot 9 by the
 * firmware's reading, and the timers, base slot 12, `tests/harmony_300_350/test_harmony_350_slots.py`. A family's own table, since
 * the family is one architecture's. The key maps' slot is the reader's entry, `NO_SCREEN_DEVICE_KEY_SLOTS`, which reads
 * the device keys' bindings out of the same table.
 */
export const KEY_MAP_SLOT = NO_SCREEN_DEVICE_KEY_SLOTS.keyMapSlot;
export const TIMER_SLOT = 8;
/** The start up instructions, the family's own, raw slot 5. */
export const START_UP_SLOT = 5;
/**
 * The start up event whose list selects the map of the device on infrared group 0, the TV key's short press, as its
 * last instruction: entry 1, on all seven compiles of the family read, `reference/architectures/harmony-300-350/memory.md`.
 */
export const START_UP_SELECT_ENTRY = 1;
