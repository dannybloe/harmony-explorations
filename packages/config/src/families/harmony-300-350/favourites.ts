/**
 * Favourite channels composed onto a Harmony 350 configuration: each channel a binding
 * of a favourite key in its device's own map, sent either as a number through the number sender or digit by
 * digit, and the number sender's one record with its three digit tables.
 *
 * **What a favourite channel is on a remote with no screen.** Five keys below the screen's place on other models
 * hold a channel each; pressing one in the device's mode sends the channel as that device's digit codes, one code
 * per digit and nothing after the last, which was heard on a unit, `reference/remotes/harmony-350/features.md`
 * "Favourite channels". In the configuration a channel is one entry of the device's key map, `0x80` and the
 * favourite key's scan code, calling a list of its own:
 *
 * * **a channel that survives being written as an integer** loads it, `7A n`, and hands it to the number sender's
 *   record, `1F F300`, which queues the device's digit code for each of its decimal digits, record 0 being the one
 *   record every compile read holds;
 * * **a channel with a leading zero** calls the device's digit lists one by one, `07` as the list sending 0 and
 *   then the list sending 7, and never reaches the number sender,
 *   `reference/config-format/state.md` "Base slot 16: the number sender".
 *
 * The number sender's record, base slot 16 and raw slot 11 on this family, is flags, base and minimum all zero,
 * no prologue, epilogue or prefix, and three identical digit tables of ten calls, each a call of the list that
 * sends the device's own code for that digit; tables, then record, as one block after the last state record.
 * The digit lists are the device's own send lists, which a device's commands bring whether or not a favourite
 * uses them, so a favourite adds none.
 *
 * **What it is measured against**, `packages/config/test/families/harmony-300-350/noscreen.test.ts`: Logitech's two compiles of the Harmony
 * 350 test setup differ by the five favourite channels on the KPN and by nothing else but numbering, the lab's
 * `work/setups/h350-test/first-compile/compile-Result.EzHex` and `compile-Result.EzHex`. So the five composed onto
 * the first are held against the second part by part, and the byte count closes: the five lists, their table
 * pointers, the five map entries, the number sender's block and its table entry are the 186 bytes between them.
 *
 * **What it refuses**, each something no compile shows or a question about the remote nobody has answered: a
 * Harmony 300, whose favourite keys are in another order on one compile, `FAVOURITE_SCANS`; more channels than
 * keys; a channel that is not decimal digits, that is 0, or past what the instruction holds, none of them in any
 * compile; a configuration whose number sender holds a record already, since every compile read holds at most
 * one and favourites on a second device are not read; and a device map that binds a favourite key already, since
 * whether a channel replaces what the device's own map holds there, a television's Home or Internet on the fifth
 * favourite key, `keys.ts`, is read on one compile only, another owner's, whose LG television
 * holds a channel there and has a Home command, and one sample is not a rule.
 */
import { ArchiveError } from '../../catalogue/archive.ts';
import type { CatalogueSource } from '../../catalogue/catalogue.ts';
import type { DeviceTiming } from '../../catalogue/driving.ts';
import { catalogueCommandsCarried, type CommandSending, learnedCodesOf } from '../../compose/composecatalogue.ts';
import { STATE_BAND } from '../../container/actions.ts';
import { Writer } from '../../container/emit.ts';
import { archSlot, type Container, type Instruction, parse } from '../../container/gspm.ts';
import { ACCUMULATOR_LOAD_OPCODE } from '../../infrared/ir.ts';
import { devices } from '../../inventory/inventory.ts';
import { relocate } from '../../edit/relocate.ts';
import { ACTION_LIST_INDEX_OPCODE, stateRecords } from '../../container/sections.ts';
import { type BuildRefusal, favouriteChannel, type Recipe, type RecipeDevice, type RecipeFavourites } from '../../recipe/recipe.ts';
import { appendActionLists, ComposeError, nameOfLabel, restamped } from '../../shared/core.ts';
import { appendTableEntries } from '../../shared/infrared.ts';
import {
  NUMBER_SENDER_DIGITS, NUMBER_SENDER_RECORD_LENGTH, NUMBER_SENDER_SLOT, NUMBER_SENDER_TABLE_LENGTH, numberSenders,
} from '../../container/tables.ts';
import {
  highestEnd, instructionsAt, type KeyEntry, keyMaps, listExtents, mapOfGroup, PRESS, SCAN_MASK, withMapEntries,
} from './devices.ts';
import { deviceDigitLists } from './digits.ts';
import { FAVOURITE_FIVE, FAVOURITE_SCANS, TELEVISION_TYPE } from './keys.ts';
import { bodyOf, channelDigitsList, channelNumberList, NUMBER_SENDER_BAND, numberSenderBlock } from './lists.ts';

// The band that hands the accumulator to a number sender, `NUMBER_SENDER_BAND`, lives in `lists.ts` with the channel
// list's writer, and is still named from here.
export { NUMBER_SENDER_BAND } from './lists.ts';

/** The largest number one `7A` load holds, its sixteen bit operand. */
const ACCUMULATOR_MAX = 0xffff;

/** What to compose: the device the channels are sent to, as the setup names it and as the catalogue holds it. */
export interface NoScreenFavouritesRequest {
  /** The setup's name for the device, `nameOfLabel` of it naming its power variable. */
  readonly name: string;
  /**
   * The device's catalogue folder and file, whose digit commands name which of the device's records sends each
   * digit: a configuration names no record, so a record is found by what it sends.
   */
  readonly manufacturer: string;
  readonly model: string;
  /** The channels in the order they are entered, each its decimal digits as typed. */
  readonly channels: readonly string[];
  /**
   * How the device's commands are sent where a person tuned them, by command name, `CatalogueDeviceRequest.sending`:
   * this family builds the count and a held key's wait and pace, `NO_SCREEN_SENDING`, handed to every plan of the
   * device's records so a copy made of a command carries the count and the first block's length its own record does.
   * R89.
   */
  readonly sending?: Readonly<Record<string, CommandSending>>;
  /**
   * The device's delays and repeat count a person states, over the catalogue's, `StatedDriving.timing`, handed to every
   * plan of the device's records.
   *
   * @privateRemarks
   * R16; R17.
   */
  readonly timing?: Partial<DeviceTiming>;
}

export interface ComposedNoScreenFavourites {
  readonly bytes: Uint8Array;
  /** The device's map the channels were put in, its index in raw slot 6. */
  readonly map: number;
  /** Per channel, in the order given: the favourite key's scan code and the list its binding calls. */
  readonly channels: readonly { readonly channel: string; readonly scan: number; readonly list: number; readonly sent: 'number' | 'digits' }[];
  /** The action list sending each digit, 0 to 9, which the digit tables and the spelled out channels call. */
  readonly digitLists: readonly number[];
  /** The one block digit copies and their send lists made because the device's group lacked them. */
  readonly copiesAdded: number;
  readonly listsAdded: number;
}

/**
 * **Why one favourite channel cannot be sent**, or undefined where it can: a channel is the device's digit codes, so a
 * dot or a dash, which a document may hold for a remote that sends one, is a character these remotes have no code for;
 * zero survives as an integer, and with a minimum of no digits the firmware's conversion may queue nothing for it, so,
 * in no compile read, it is refused rather than either route chosen; and a number past the one load's sixteen bits is
 * in no compile either. The composer refuses each, and the build from a recipe refuses before anything is composed in
 * the same words, `noScreenFavouritesRefusals`.
 */
export function favouriteChannelRefusal(channel: string): string | undefined {
  if (!/^[0-9]+$/.test(channel)) return `a favourite channel is decimal digits, not "${channel}", since the remote sends the device's digit codes alone`;
  if (channel.length > 1 && channel.startsWith('0')) return undefined;
  const value = Number(channel);
  if (value === 0) return 'a favourite channel of 0 is in no compile read, so how it is sent is not known';
  if (value > ACCUMULATOR_MAX) return `a favourite channel past ${ACCUMULATOR_MAX} does not fit the load, and no compile holds one`;
  return undefined;
}

/** How a channel goes out: a number through the number sender, or its digits one by one. */
function routeOf(channel: string): 'number' | 'digits' {
  const refused = favouriteChannelRefusal(channel);
  if (refused !== undefined) throw new ComposeError(refused);
  return channel.length > 1 && channel.startsWith('0') ? 'digits' : 'number';
}

/**
 * **Why `count` favourite channels on one device cannot be composed for `skin`**, or undefined where they can: the keys
 * they go on are a row of `FAVOURITE_SCANS`, one key per channel, so a skin with no row has no keys known for them, and
 * more channels than the row's keys, or none, are more than the keypad holds or nothing to put on it. The composer
 * refuses, and the build from a recipe refuses before anything is composed in the same words, `noScreenBuildRefusals`.
 */
export function favouriteKeysRefusal(skin: number, count: number): string | undefined {
  const scans = FAVOURITE_SCANS[skin];
  if (scans === undefined) return `no compile read for skin ${skin} says which key each favourite channel goes on`;
  if (count === 0 || count > scans.length) {
    return `the keypad of skin ${skin} has ${scans.length} favourite keys, one channel each, and ${count} channels are given`;
  }

  return undefined;
}

/**
 * **The favourite channels a device's own map holds**, the family's `deviceFavourites`: each favourite key of the
 * printing, in the order of `FAVOURITE_SCANS` and with its place there, whose press runs a channel as the composer
 * writes one, with the channel as text and the lists it runs, one per digit, each the send list of that digit's one block copy. Read in the two
 * shapes the composer writes, `channelNumberList` and `channelDigitsList`, against a number sender record of the shape
 * it writes, every field zero and three identical digit tables of calls, which is the record of every compile of the
 * family that holds one: a number loaded and handed to a record goes out as its decimal digits through the record's
 * table, and a list of calls of the table's lists is spelled digit by digit. A favourite key bound to anything else,
 * a television's Home on the 350's fifth, is a key and not read here.
 *
 * Undefined where the group's key selects no map, or no compile read says which key each favourite goes on for the
 * configuration's skin; an empty list where the map holds none. Measured against Logitech's compiles with favourites,
 * the Harmony 350's test setup with five on the KPN and the Harmony 300's with four, `noscreenfavourites.test.ts`.
 */
export function deviceFavourites(c: Container, group: number): { place: number; scan: number; channel: string; lists: number[] }[] | undefined {
  return favouritesRead(c, group)?.map((one) => ({
    place: one.place,
    scan: one.scan,
    channel: one.channel,
    lists: one.lists,
  }));
}

/**
 * **The ten digit lists a device's favourite channels are sent through**, the family's `deviceDigits`: the table of the
 * number sender record its favourites hand a number to, or whose lists a channel spelled digit by digit calls, each
 * digit's list from 0 to 9. A compile states all ten whichever digits its channels hold, since the number sender's
 * table calls each, so a reader finds the code of a digit no channel holds. Undefined where the device's map holds no
 * favourite read by `deviceFavourites`, and where its favourites run through two tables, which no compile shows.
 */
export function deviceDigits(c: Container, group: number): number[] | undefined {

  const tables = new Set((favouritesRead(c, group) ?? []).map((one) => one.table));
  const [table] = tables;

  return tables.size === 1 ? [...table!] : undefined;

}

/** The favourites `deviceFavourites` reads, each with the digit table it is sent through. */
function favouritesRead(c: Container, group: number): {
  place: number;
  scan: number;
  channel: string;
  lists: number[];
  table: readonly number[];
}[] | undefined {

  const scans = FAVOURITE_SCANS[(c.versionWord ?? -1) & 0xff];
  if (scans === undefined) return undefined;

  let map: number;
  try {
    map = mapOfGroup(c, group);
  } catch (error) {
    if (!(error instanceof ComposeError)) throw error;
    return undefined;
  }

  const entries = keyMaps(c)[map]?.entries;
  if (entries === undefined) return undefined;

  const tables = plainDigitTables(c);
  const lists = c.pointerArray(7) ?? [];
  const out: { place: number; scan: number; channel: string; lists: number[]; table: readonly number[] }[] = [];

  for (const [place, scan] of scans.entries()) {
    const entry = entries.find((one) => one.tag === (PRESS | scan) && one.opcode === ACTION_LIST_INDEX_OPCODE);
    const at = entry === undefined ? undefined : c.blobOffsetOf(lists[entry.operand] ?? -1);
    if (at === undefined) continue;
    const read = channelOfList(instructionsAt(c.blob, at), tables);
    if (read !== undefined) out.push({ place, scan, ...read });
  }

  return out;

}

/**
 * Each number sender record's digit lists, by its index, where the record is of the shape the composer writes, every
 * field zero and its three tables one table of calls; undefined for a record of any other shape, whose conversion this
 * does not read.
 */
function plainDigitTables(c: Container): (readonly number[] | undefined)[] {

  return (numberSenders(c)?.records ?? []).map((record) => {

    const plain = record.flags === 0
      && record.base === 0
      && record.digits === 0
      && [record.prologue, record.epilogue, record.prefix].every((one) => one.opcode === 0 && one.operand === 0);
    const first = record.tables[0]?.instructions ?? [];
    const same = record.tables.every((table) => table.instructions.every((one, d) => one.opcode === first[d]?.opcode && one.operand === first[d]?.operand));
    if (!plain || !same || !first.every((one) => one.opcode === ACTION_LIST_INDEX_OPCODE)) return undefined;

    return first.map((one) => one.operand);

  });

}

/**
 * The channel a favourite's list sends, the digit lists it runs and the table they are of, or undefined where the list is neither of the
 * composer's two shapes over a number sender record read: a number loaded and handed to record `r`, `7A n` and
 * `1F F3rr`, sent as its decimal digits; or one call or more, each of a digit list of one record's table.
 */
function channelOfList(
  list: readonly Instruction[],
  tables: readonly (readonly number[] | undefined)[],
): { channel: string; lists: number[]; table: readonly number[] } | undefined {

  const [load, hand] = list;
  const handed = list.length === 2
    && load!.opcode === ACCUMULATOR_LOAD_OPCODE
    && hand!.opcode === STATE_BAND
    && hand!.operand >> 8 === NUMBER_SENDER_BAND;

  if (handed) {
    const table = tables[hand!.operand & 0xff];
    if (table === undefined || load!.operand === 0) return undefined;
    const channel = String(load!.operand);
    return { channel, lists: [...channel].map((digit) => table[Number(digit)]!), table };
  }

  if (list.length === 0 || !list.every((one) => one.opcode === ACTION_LIST_INDEX_OPCODE)) return undefined;

  const table = tables.find((one) => one !== undefined && list.every((call) => one.includes(call.operand)));
  if (table === undefined) return undefined;

  return {
    channel: list.map((call) => String(table.indexOf(call.operand))).join(''),
    lists: list.map((call) => call.operand),
    table,
  };

}

/**
 * **What the Harmony 300 and 350's build refuses in a document's favourite channels**, in the words the build refuses
 * with before anything is composed, `noScreenFromRecipe`, and `check` lists, `noScreenBuildRefusals`. Each concerns
 * one device's favourites, and only the person can settle it, by another channel, another device or fewer channels:
 *
 * * **a device the document does not hold**, which no change of the toolkit's leaves but which a document written by
 *   hand may;
 * * **more channels than the printing has favourite keys**, or none, `favouriteKeysRefusal`;
 * * **a channel the remote cannot send**, `favouriteChannelRefusal`, each at its place among the device's channels;
 * * **a digit the device has no command for**, where `catalogue` says which commands it has: a channel sent as a number
 *   goes through the number sender's table of all ten digits, so the device needs every one, `deviceDigitLists`;
 * * **favourites on a second device**: the number sender holds one record in every compile read, and how a second
 *   device's would be sent is not read, so the second device's and every later one's are refused.
 *
 * @privateRemarks
 * R45; R78.
 */
export function noScreenFavouritesRefusals(recipe: Recipe, skin: number, catalogue?: CatalogueSource): BuildRefusal[] {

  const refused: BuildRefusal[] = [];
  // A device stated as having none asks for nothing here, a build holding no favourite it was not given.
  const stated = statedFavourites(recipe);

  for (const [k, one] of stated.entries()) {

    const say = (message: string, code: BuildRefusal['code'], favourite?: number): void => {
      refused.push({
        owner: {
          favourites: one.device,
          ...(favourite === undefined ? {} : { favourite }),
        },
        code,
        // What is not built waits on the favourite channels' own requirement, which travels as a field.
        ...(code === 'not-built' ? { requirement: 45 } : {}),
        message: `${one.device}'s favourite channels: ${message}`,
      });
    };

    const device = recipe.devices.find((held) => held.name === one.device);
    if (device === undefined) {
      say('no device of the document is called so', 'invalid');
      continue;
    }

    const keys = favouriteKeysRefusal(skin, one.channels.length);
    if (keys !== undefined) say(keys, 'not-on-this-model');

    for (const [at, entry] of one.channels.entries()) {
      const channel = favouriteChannel(entry);
      const why = favouriteChannelRefusal(channel);
      if (why !== undefined) say(`favourite ${at + 1}, channel ${channel}: ${why}`, 'not-on-this-model', at);
    }

    for (const why of catalogueRefusals(device, one.channels.length, skin, catalogue)) say(why, 'not-on-this-model');

    if (k > 0) {
      // How a second device's channels are sent has not been read in any configuration, so this is not built
      // rather than something these remotes cannot do.
      say(`${stated[0]!.device} holds favourite channels already, and favourite channels on a second device are not built for a Harmony 300 or 350 yet`, 'not-built');
    }

  }

  return refused;

}

/**
 * **The devices a document states favourite channels for**, in its order, leaving out a device stated as having none,
 * `RecipeFavourites`: a configuration of the Harmony 300 and 350 holds no favourite it was not given, so an empty list
 * builds as favourites never stated, byte for byte.
 */
export function statedFavourites(recipe: Recipe): readonly RecipeFavourites[] {
  return (recipe.favourites ?? []).filter((one) => one.channels.length > 0);
}

/**
 * What the composer refuses of `count` favourite channels on `device` from what its catalogue entry holds, in its
 * words, or nothing where `catalogue` gives none or holds no such device:
 *
 * * **the digits it has no command for**, `deviceDigitLists`, since the number sender's table calls all ten;
 * * **a favourite key its own map binds already**, a television's Home or Internet on the Harmony 350's fifth, which
 *   the device composer lays there, `FAVOURITE_FIVE`, where a fifth channel would go too: what such a key holds beside
 *   a favourite is read on one compile only.
 */
function catalogueRefusals(
  device: RecipeDevice,
  count: number,
  skin: number,
  catalogue: CatalogueSource | undefined,
): string[] {

  const at = device.device.indexOf('/');
  if (catalogue === undefined || at <= 0) return [];

  const manufacturer = device.device.slice(0, at);
  const model = device.device.slice(at + 1);
  let names: ReadonlySet<string>;
  let type: number;
  try {
    // The commands whose code the composer carries, the ones it plans a whole device from and finds a digit among.
    const stated = device.timing === undefined ? undefined : { timing: device.timing };
    const carried = catalogueCommandsCarried(catalogue, manufacturer, model, learnedCodesOf(device), stated);
    names = new Set(carried.filter((one) => one.carried).map((one) => one.name));
    type = catalogue.device(manufacturer, model).deviceType;
  } catch (error) {
    if (error instanceof ArchiveError || error instanceof ComposeError) return [];
    throw error;
  }

  const refused: string[] = [];
  const missing = Array.from({ length: NUMBER_SENDER_DIGITS }, (_, d) => String(d)).filter((digit) => !names.has(digit));
  if (missing.length > 0) refused.push(`${manufacturer} ${model} states no command for the digits ${missing.join(', ')}`);

  // The fifth favourite key, where the printing has one and a channel goes on it.
  const five = FAVOURITE_FIVE[skin];
  const keys = (FAVOURITE_SCANS[skin] ?? []).slice(0, count);
  const laid = type === TELEVISION_TYPE && five?.scan !== undefined && keys.includes(five.scan)
    && five.prefer.some((name) => names.has(name));
  if (laid) refused.push(bindsAlready(1));

  return refused;

}

/** The composer's refusal of a map that binds `count` of the keys its favourite channels go on. */
const bindsAlready = (count: number): string =>
  `the device's map binds ${count} favourite key(s) already, and what such a key holds beside a favourite is not answered`;

/**
 * Compose favourite channels onto a Harmony 350 configuration, on one device. Restamped at the end.
 *
 * The digits a channel sends are the device's one block copies, `deviceDigitLists` in `digits.ts`. Logitech's
 * compile stores those copies for a device of some types whether or not a favourite calls them, and the device
 * composer makes them for the same types, `DIGIT_COPIES_BY_TYPE`, so on a device composed here they are
 * usually found rather than made.
 */
export function composeNoScreenFavourites(
  c: Container, archive: CatalogueSource, request: NoScreenFavouritesRequest,
): ComposedNoScreenFavourites {
  if (c.architecture === undefined) throw new ComposeError('the container states no architecture');
  const skin = (c.versionWord ?? -1) & 0xff;
  const count = request.channels.length;
  const refused = favouriteKeysRefusal(skin, count);
  if (refused !== undefined) throw new ComposeError(refused);
  const scans = FAVOURITE_SCANS[skin]!;
  const routes = request.channels.map(routeOf);
  const senderSlot = archSlot(c.architecture, NUMBER_SENDER_SLOT);
  const senders = numberSenders(c);
  if (senders === undefined) throw new ComposeError('the number sender does not read');
  if (senders.records.length > 0) {
    throw new ComposeError('the number sender holds a record already: one per configuration in every compile read, and favourites on a second device are not read');
  }
  const device = devices(c).find((one) => one.name === nameOfLabel(request.name));
  if (device?.group === undefined) throw new ComposeError(`no device called ${request.name} is here`);
  const map = mapOfGroup(c, device.group);
  const before = keyMaps(c)[map]!;
  const taken = before.entries.filter((one) => scans.slice(0, count).includes(one.tag & SCAN_MASK));
  if (taken.length > 0) {
    throw new ComposeError(bindsAlready(taken.length));
  }
  // 0. The digits a favourite sends, made where the device's group lacks them.
  const digits = deviceDigitLists(c, archive, request, device.group);
  const digitLists = digits.lists;
  let current = digits.container;

  // 1. The number sender's block after the last state record, where Logitech's compile puts it: three identical
  //    digit tables, then the record naming them. Its table entry, raw slot 11, sits after the block in every
  //    compile of this family, so making room there moves nothing the block's pointers name; checked, not assumed.
  const records = stateRecords(current);
  if (records === undefined || records.length === 0) throw new ComposeError('raw slot 9 holds no state record to put the number sender after');
  const blockAt = highestEnd(records.map((one) => ({ start: current.blobOffsetOf(one.address)!, length: one.length })));
  if (numberSenders(current)!.start < blockAt) throw new ComposeError('the number sender\'s table sits below the state records, which no compile shows');
  const written = numberSenderBlock(digitLists);
  const tablesLength = 3 * NUMBER_SENDER_TABLE_LENGTH;
  const block = new Uint8Array(tablesLength + NUMBER_SENDER_RECORD_LENGTH);
  for (let k = 0; k < 3; k += 1) block.set(written.table, k * NUMBER_SENDER_TABLE_LENGTH);
  block.set(written.record, tablesLength);
  // Flags, base, minimum, prologue, epilogue and prefix all zero, then the three table pointers: Logitech's
  // record in the five compiles of this family that hold one, as read while writing this; the test holds it on the
  // second compile.
  const pointers = new Writer(9);
  for (let k = 0; k < 3; k += 1) pointers.u24(current.flashBase + blockAt + k * NUMBER_SENDER_TABLE_LENGTH);
  block.set(pointers.bytes, tablesLength + NUMBER_SENDER_RECORD_LENGTH - 9);
  const hole = relocate(current, blockAt, block.length);
  hole.bytes.set(block, blockAt);
  current = parse(appendTableEntries(parse(hole.bytes), senderSlot, [current.flashBase + blockAt + tablesLength]));

  // 2. One list per channel, after the last list body, as the device composer puts its lists.
  const bodies = request.channels.map((channel, k) => bodyOf(routes[k] === 'number'
    ? channelNumberList(Number(channel)) : channelDigitsList(digitLists, channel)));
  const appended = appendActionLists(current, bodies, highestEnd(listExtents(current)));
  current = parse(appended.bytes);

  // 3. The device's map gains a press of each favourite key, rewritten in place at its own address with the room
  //    made at its end; nothing points inside a tagged list.
  const added: KeyEntry[] = request.channels.map((_, k) => ({
    tag: PRESS | scans[k]!, operand: appended.first + k, opcode: ACTION_LIST_INDEX_OPCODE,
  }));
  current = withMapEntries(current, map, added);

  return {
    bytes: restamped(current.blob),
    map,
    channels: request.channels.map((channel, k) => ({ channel, scan: scans[k]!, list: appended.first + k, sent: routes[k]! })),
    digitLists,
    copiesAdded: digits.copiesAdded,
    listsAdded: digits.listsAdded,
  };
}

