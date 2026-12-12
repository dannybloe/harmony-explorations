/**
 * **A channel tuned through a device's number sender**, on the Harmony One and the Harmony 600, 650, 665 and 700: a
 * channel an activity tunes as a step at its start or its end, `RecipeChannelStep`, sent the way the device's channel
 * tuning says, `DeviceChannelTuning`. The families state the one thing their compiles differ in, the record's flags,
 * `Family.numberSender`; the rest is read the same on Logitech's compiles of a Harmony One and of a Harmony 650, so it is
 * here and names no remote.
 *
 * **What a channel is in Logitech's compiles of these remotes**, the favourite channels, since those are the channels
 * they hold, `reference/config-format/state.md` "Base slot 16: the number sender":
 *
 * * **A channel that survives being written as an integer** is a list loading the number and handing it to the
 *   device's number sender record, `7A n` and `1F F3rr`, `rr` the record. The record queues one instruction per digit
 *   from its digit table and then its last instruction. A channel with a **leading zero** is a list calling the digit
 *   lists one by one, and reaches no record; read on the Harmony One, `calibration_favzero`, and on the Harmony 300 and
 *   350.
 * * **A record is one per device a channel is tuned through**, not one per channel. Every record read holds its base,
 *   its first instruction and its prefix zero, a minimum of no digits, and three identical digit tables, each digit a
 *   call of **the list the device's own key for that digit runs**: on the Harmony One the pair sending the key's record,
 *   on the Harmony 650 its send list with the delay prelude. In both no other list sends those records.
 * * **The finish is the record's last instruction**: a call of the list the device's own key for that command runs, the
 *   Sony television's Select on a Harmony One compile and the LG television's OK on two Harmony 650 compiles, each the
 *   command its catalogue entry's channel tuning finishes with; a device whose tuning states no finish, the KPN box,
 *   has none on both. The flags differ by family, `NumberSenderShape`.
 * * **The tables and the record are parked after base slot 14's records**, tables first, on both families.
 *
 * **What no compile shows, and the build takes from the firmware reading**: a device's fixed number of digits as the
 * record's minimum. No compile of a One or a 650 holds a device whose catalogue entry fixes its digits; the firmware's
 * conversion takes the minimum as a floor and queues a zero for every place below it, `state.md`, which is what a fixed
 * number of digits asks, and a Harmony 885's compile read off a remote holds a minimum of 3. So channel 7 with three
 * fixed digits is sent 0, 0, 7.
 *
 * **What no compile shows, and the build refuses as not built**: a start, a prefix above ten or above a hundred, a
 * finish of more than one command, and a channel with a leading zero through a device whose tuning finishes or fixes its
 * digits, since the spelled out list of a compile reaches no record and so shows neither. And **a channel step itself**
 * is in no compile of these remotes: Logitech's service states no `ActivityStartUpChannel` for any of them, so the call
 * of the channel's list among the activity's steps is ours, built from the two constructs above, the extra steps'
 * list, `ActivityStart.steps`, and the favourite's list.
 */
import { ArchiveError } from '../catalogue/archive.ts';
import type { CatalogueSource } from '../catalogue/catalogue.ts';
import type { DeviceChannelTuning } from '../catalogue/driving.ts';
import { layOutContainer, takeApart } from '../assembly/frame.ts';
import { SILENT_WRITE, STATE_BAND, STATE_WRITE_BASE } from '../container/actions.ts';
import { parse, type Container, type Instruction } from '../container/gspm.ts';
import { ACTION_LIST_INDEX_OPCODE, stateRecords } from '../container/sections.ts';
import {
  NUMBER_SENDER_BAND,
  NUMBER_SENDER_DIGITS,
  NUMBER_SENDER_SLOT,
  numberSenderPieces,
  numberSenders,
  numberSenderTable,
  type NumberSenderSpec,
} from '../container/tables.ts';
import type { ListBody, NumberSenderShape } from '../families/family.ts';
import { ACCUMULATOR_LOAD_OPCODE } from '../infrared/ir.ts';
import {
  isChannelEntry,
  screenAndSubscreenEntries,
  type BuildRefusal,
  type Recipe,
  type RecipeChannelStep,
  type RecipeDevice,
} from '../recipe/recipe.ts';
import { ComposeError } from '../support/refusal.ts';
import { appendActionLists } from './core.ts';

/** The largest number one `7A` load holds, its sixteen bit operand, so the largest channel sent as a number. */
const CHANNEL_MAX = 0xffff;

/** The most digits a channel sent as a number has, `CHANNEL_MAX`'s five, and so the most a fixed count may ask. */
const CHANNEL_DIGITS_MAX = String(CHANNEL_MAX).length;

/** What a refusal here says, without its owner: the caller knows where the channel or the tuning was stated. */
interface Refused {
  readonly code: BuildRefusal['code'];
  readonly message: string;
}

/**
 * **The channel tuning a build sends a device's channels with**: the catalogue's, with each member the document states
 * over it, member by member as `RecipeDevice.channelTuning` says. Undefined where neither states one. A device whose
 * definition the catalogue cannot read, a device kept on the codes a remote stored, has the document's alone.
 */
export function channelTuningOf(
  device: RecipeDevice,
  catalogue: CatalogueSource | undefined,
): DeviceChannelTuning | undefined {

  const at = device.device.indexOf('/');
  let catalogued: DeviceChannelTuning | undefined;

  if (catalogue !== undefined && at > 0) {
    try {
      const driving = catalogue.driving(device.device.slice(0, at), device.device.slice(at + 1));
      catalogued = driving.channelTuning;
    } catch (error) {
      if (!(error instanceof ArchiveError)) throw error;
    }
  }

  if (catalogued === undefined && device.channelTuning === undefined) return undefined;

  return {
    ...catalogued,
    ...device.channelTuning,
  };

}

/**
 * **Why a channel cannot be sent through a device with `tuning`**, or undefined where it can, the build refusing before
 * anything is composed in these words:
 *
 * * steps before the digits, `start`, or before a number of two or three digits, `greaterTen` and `greaterHundred`: no
 *   compile of these remotes holds one, and the record's one prefix cannot hold both of the last two;
 * * a finish of more than one step, or of a step that is not a command sent once, which no compile holds either;
 * * more fixed digits than a channel sent as a number has, five.
 */
export function channelTuningRefusal(tuning: DeviceChannelTuning | undefined): Refused | undefined {

  if (tuning === undefined) return undefined;

  const members = ['start', 'greaterTen', 'greaterHundred'] as const;
  const unread = members.find((member) => (tuning[member] ?? []).length > 0);
  if (unread !== undefined) {
    const what = unread === 'start' ? 'something before the digits' : `a prefix (${unread})`;
    return {
      code: 'not-built',
      message: `its channel tuning sends ${what}, which no compile of Logitech's for this remote holds, so where it `
        + 'goes is not known',
    };
  }

  const finish = tuning.finish ?? [];
  const only = finish[0];
  if (finish.length > 1 || (only !== undefined && (only.kind !== 'send' || only.holdMs !== undefined))) {
    return {
      code: 'not-built',
      message: 'its channel tuning finishes with something other than one command sent once, which no compile holds',
    };
  }

  if (tuning.fixedDigits !== undefined && tuning.fixedDigits > CHANNEL_DIGITS_MAX) {
    return {
      code: 'over-limit',
      message: `its channel tuning fixes ${tuning.fixedDigits} digits, and a channel holds at most ${CHANNEL_DIGITS_MAX}`,
    };
  }

  return undefined;

}

/** The command a channel tuning finishes with, or undefined: one command sent, `channelTuningRefusal` having passed it. */
function finishOf(tuning: DeviceChannelTuning | undefined): string | undefined {

  const only = tuning?.finish?.[0];

  return only?.kind === 'send' ? only.command : undefined;

}

/** Whether a channel is spelled out digit by digit rather than handed to a record as a number: it has a leading zero. */
function spelled(channel: string): boolean {
  return channel.length > 1 && channel.startsWith('0');
}

/**
 * **Why `channel` cannot be tuned through a device with `tuning`**, or undefined where it can: it is decimal digits,
 * since the remote sends the device's digit codes alone; as a number it is not 0, which no compile holds and whose
 * conversion a minimum of no digits may leave empty, and fits the load's sixteen bits; and with a leading zero, which
 * is spelled out and reaches no record, its device's tuning neither finishes nor fixes its digits, since no compile
 * shows either on a spelled channel.
 */
export function channelRefusal(channel: string, tuning: DeviceChannelTuning | undefined): Refused | undefined {

  if (!/^[0-9]+$/.test(channel)) {
    return {
      code: 'invalid',
      message: `a channel is decimal digits, not "${channel}", since the remote sends the device's digit codes alone`,
    };
  }

  if (spelled(channel)) {
    if (finishOf(tuning) === undefined && tuning?.fixedDigits === undefined) return undefined;
    return {
      code: 'not-built',
      message: 'a channel with a leading zero is spelled out digit by digit, and no compile spells one for a device whose '
        + 'channel tuning finishes with a command or fixes its digits',
    };
  }

  const value = Number(channel);
  if (value === 0) {
    return {
      code: 'not-built',
      message: 'a channel of 0 is in no compile read, so how it is sent is not known',
    };
  }
  if (value > CHANNEL_MAX) {
    return {
      code: 'over-limit',
      message: `a channel past ${CHANNEL_MAX} does not fit the load`,
    };
  }

  return undefined;

}

/**
 * **The commands a channel sends, in order**, as the remote queues them: a channel with a leading zero its digits; any
 * other its digits with zeros in front up to the tuning's fixed count, as the number sender's conversion queues them,
 * then the finish. What the action queue's model counts, `activityStepRefusals`, and what a bench run hears.
 */
export function channelCommands(channel: string, tuning: DeviceChannelTuning | undefined): string[] {

  if (spelled(channel)) return [...channel];

  const digits = String(Number(channel)).padStart(tuning?.fixedDigits ?? 0, '0');
  const finish = finishOf(tuning);

  return [...digits, ...(finish === undefined ? [] : [finish])];

}

/**
 * **What a build refuses about the channels an activity tunes**, one refusal per step or entry, in the words the build
 * refuses with before anything is composed and `check` lists: a step at its start or its end, and an entry of its
 * screen or of one of its subscreens, `RecipeChannelEntry`, through a device the document does not hold; a channel the
 * remote cannot send, `channelRefusal`; and a device whose channel tuning cannot be built, `channelTuningRefusal`. Only
 * the person can settle each, by another channel, another device or another tuning.
 */
export function channelStepRefusals(recipe: Recipe, catalogue: CatalogueSource | undefined): BuildRefusal[] {

  const refused: BuildRefusal[] = [];

  // One channel through one device, `where` saying where the document states it and `owner` whose it is.
  const judge = (step: RecipeChannelStep, where: string, owner: BuildRefusal['owner']): void => {

    const device = recipe.devices.find((one) => one.name === step.device);
    const tuning = device === undefined ? undefined : channelTuningOf(device, catalogue);
    const why = device === undefined
      ? { code: 'invalid' as const, message: 'no device of the document is called so' }
      : channelRefusal(step.channel, tuning) ?? channelTuningRefusal(tuning);

    if (why === undefined) return;

    refused.push({
      owner,
      code: why.code,
      message: `${where} tunes the channel ${step.channel} through ${step.device}: ${why.message}`,
    });

  };

  for (const activity of recipe.activities) {

    for (const when of ['start', 'end'] as const) {
      (activity[when] ?? []).forEach((step, at) => {
        if ('channel' in step) judge(step, `activity ${activity.name}'s step ${at + 1} at its ${when}`, { activity: activity.name });
      });
    }

    for (const { item, subscreen, at } of screenAndSubscreenEntries(activity)) {

      if (!isChannelEntry(item)) continue;

      const where = subscreen === undefined
        ? `activity ${activity.name}'s screen entry ${at + 1}`
        : `activity ${activity.name}'s subscreen ${subscreen}'s entry ${at + 1}`;
      const owner = subscreen === undefined ? { activity: activity.name } : { activity: activity.name, subscreen };

      judge(item, where, owner);

    }

  }

  return refused;

}

/** What composing one channel needs: the device's lists, its tuning and its family's record shape. */
export interface ComposeChannel {
  readonly channel: string;
  readonly tuning: DeviceChannelTuning | undefined;
  /** The list each digit's key runs on the device, 0 to 9. */
  readonly digitLists: readonly number[];
  /** The list the finish's key runs on the device, where its tuning finishes with a command. */
  readonly finishList?: number;
  readonly shape: NumberSenderShape;
}

/**
 * **One channel composed onto `c`**: the list an activity's step calls to tune it, and the configuration holding it,
 * the device's number sender record added where the channel is sent as a number and no record of the same method is
 * there already. A channel with a leading zero calls the digit lists one by one and adds no record.
 */
export function composeChannel(c: Container, request: ComposeChannel): { container: Container; list: number } {

  const refused = channelRefusal(request.channel, request.tuning) ?? channelTuningRefusal(request.tuning);
  if (refused !== undefined) throw new ComposeError(refused.message);

  if (request.digitLists.length !== NUMBER_SENDER_DIGITS) {
    const given = request.digitLists.length;
    throw new ComposeError(`a channel is sent through ${NUMBER_SENDER_DIGITS} digit lists, not ${given}`);
  }

  const call = (list: number): Instruction => ({ opcode: ACTION_LIST_INDEX_OPCODE, operand: list });
  let current = c;
  let body: ListBody;

  if (spelled(request.channel)) {
    const digits = [...request.channel].map(Number);
    body = digits.map((digit) => [request.digitLists[digit]!, ACTION_LIST_INDEX_OPCODE] as const);
  } else {

    const tuned = request.tuning !== undefined && Object.keys(request.tuning).length > 0;
    const spec: NumberSenderSpec = {
      flags: tuned ? request.shape.flags.tuned : request.shape.flags.untuned,
      digits: request.tuning?.fixedDigits ?? 0,
      ...(request.finishList === undefined ? {} : { epilogue: call(request.finishList) }),
      table: request.digitLists.map(call),
    };
    const sender = withNumberSender(current, spec);
    current = sender.container;
    body = [
      [Number(request.channel), ACCUMULATOR_LOAD_OPCODE],
      [(NUMBER_SENDER_BAND << 8) | sender.record, STATE_BAND],
    ];

  }

  const appended = appendActionLists(current, [[...body]]);

  return { container: parse(appended.bytes), list: appended.first };

}

/**
 * **The number sender record `spec` states, in `c`**: the index of a record of the configuration that states it
 * already, its flags, minimum, last instruction and table the same and its other fields zero, or one added. An added
 * record's three tables and the record go into the body after base slot 14's records, or after the last number sender
 * record where there is one, as Logitech's compiles park them, and base slot 16's table names it last. Taken apart and
 * laid out again by the frame, which gives every build of ours back byte for byte, so the record is all that changes.
 */
export function withNumberSender(c: Container, spec: NumberSenderSpec): { container: Container; record: number } {

  const same = (one: Instruction, other: Instruction | undefined): boolean =>
    one.opcode === (other?.opcode ?? 0) && one.operand === (other?.operand ?? 0);
  const records = numberSenders(c)?.records ?? [];
  const held = records.findIndex((record) => record.flags === spec.flags
    && record.base === 0
    && record.digits === spec.digits
    && same(record.prologue, undefined)
    && same(record.prefix, undefined)
    && same(record.epilogue, spec.epilogue)
    && record.tables.every((table) => table.instructions.every((one, d) => same(one, spec.table[d]))));

  if (held >= 0) return { container: c, record: held };

  const layout = takeApart(c);
  const placed = layout.sections[NUMBER_SENDER_SLOT];
  const table = placed?.head[0];
  if (placed === undefined || table === undefined) {
    throw new ComposeError(`base slot ${NUMBER_SENDER_SLOT} has no table`);
  }

  // The records the table names, in its order, which `numberSenderTable` names again before the new one.
  const named = [...table.refs]
    .sort((one, other) => one.at - other.at)
    .flatMap((ref) => ('to' in ref ? [ref.to] : []));
  const pieces = numberSenderPieces(spec);
  const kinds = layout.body.map((piece) => piece.owner);
  const after = Math.max(kinds.lastIndexOf('slot-16-record'), kinds.lastIndexOf('slot-14-record'));
  const at = after < 0 ? layout.body.length : after + 1;
  layout.body.splice(at, 0, ...pieces.tables, pieces.record);
  layout.sections[NUMBER_SENDER_SLOT] = {
    before: placed.before,
    head: [numberSenderTable([...named, pieces.record]), ...placed.head.slice(1)],
  };

  return {
    container: layOutContainer(layout).container,
    record: named.length,
  };

}

/**
 * **A channel read back off a list a configuration runs**, `channelOfList`: the channel as text, a leading zero kept, and
 * the lists the remote runs to tune it, in the order it runs them, each the list a digit, the finish or the record's other
 * instructions call, so a reader turns them into the codes sent.
 */
export interface ChannelRead {
  readonly channel: string;
  readonly lists: readonly number[];
}

/** How deep `channelOfList` follows a list into the lists and transitions it runs, as the readers of a start do. */
const CHANNEL_READ_DEPTH = 8;

/**
 * **The channel a list tunes**, read the way `composeChannel` writes one and Logitech's compiles of the Harmony One and
 * the Harmony 650 hold their favourite channels: the list and the lists it calls, a write to a state variable followed
 * into the transitions to the value written, since a favourite's entry writes its index and the index's transition runs
 * the channel. The first channel met is the one tuned:
 *
 * * **as a number**, `7A n` and `1F F3rr`: `n` with the record's base added, and the lists the record queues for it, its
 *   first instruction, its prefix where the record's flags fire it, a digit from the first, middle or last table by where
 *   the digit sits with the record's minimum of digits in front, and its last instruction, `reference/config-format/state.md`,
 *   "Base slot 16: the number sender". A record whose prefix would take a digit, flag bit 0, is set in no configuration
 *   read and is not read. Which table a channel of one digit takes is not settled by any compile read, whose three tables
 *   are the same, and is taken to be the first;
 * * **spelled out**, a list opening with calls of digit lists, a channel with a leading zero: those digits, each list one
 *   `digitOf` names a digit, the table entries of the device's number sender or the device's own number keys.
 *
 * Undefined where the list tunes no channel so read, or an instruction the record queues calls no list. **Which models**:
 * read on Logitech's compiles of a Harmony One and a Harmony 650 holding favourites and on our builds of the channel steps.
 */
export function channelOfList(
  c: Container,
  list: number,
  digitOf: (list: number) => number | undefined,
): ChannelRead | undefined {

  const lists = c.actionLists() ?? [];
  const records = stateRecords(c);
  const senders = numberSenders(c)?.records ?? [];
  const seen = new Set<number>();
  const written = new Set<string>();
  // Set by the silent flag and spent by the next state write, which then fires no transition.
  let silent = false;

  const ofNumber = (value: number, record: number): ChannelRead | undefined => {

    const sender = senders[record];
    if (sender === undefined || (sender.flags & 1) !== 0) return undefined;

    const total = value + sender.base;
    const digits = [...String(total).padStart(sender.digits, '0')].map(Number);
    // The prefix's threshold: a hundred with bit 2, ten with bit 1, and with neither ten thousand, `state.md`.
    const threshold = (sender.flags & 4) !== 0 ? 100 : (sender.flags & 2) !== 0 ? 10 : 10000;
    const queued: Instruction[] = [
      sender.prologue,
      ...(total >= threshold ? [sender.prefix] : []),
      ...digits.map((digit, at) => {
        const table = at === 0 ? 0 : at === digits.length - 1 ? 2 : 1;
        return sender.tables[table]!.instructions[digit]!;
      }),
      sender.epilogue,
    ].filter((one) => one.opcode !== 0 || one.operand !== 0);

    if (queued.some((one) => one.opcode !== ACTION_LIST_INDEX_OPCODE)) return undefined;

    return { channel: String(total), lists: queued.map((one) => one.operand) };

  };

  const ofList = (at: number, depth: number): ChannelRead | undefined => {

    if (depth > CHANNEL_READ_DEPTH || seen.has(at)) return undefined;
    seen.add(at);

    const body = lists[at] ?? [];

    // Spelled out: the digit lists the list opens with, one call each.
    const spelled: number[] = [];
    for (const one of body) {
      const digit = one.opcode === ACTION_LIST_INDEX_OPCODE ? digitOf(one.operand) : undefined;
      if (digit === undefined) break;
      spelled.push(one.operand);
    }
    if (spelled.length > 0) {
      return {
        channel: spelled.map((one) => String(digitOf(one))).join(''),
        lists: spelled,
      };
    }

    for (const [k, one] of body.entries()) {

      const next = body[k + 1];
      if (one.opcode === ACCUMULATOR_LOAD_OPCODE
        && next?.opcode === STATE_BAND
        && next.operand >>> 8 === NUMBER_SENDER_BAND) {
        return ofNumber(one.operand, next.operand & 0xff);
      }

      let found: ChannelRead | undefined;
      if (one.opcode === SILENT_WRITE.opcode && one.operand === SILENT_WRITE.operand) {
        silent = true;
      } else if (one.opcode >= STATE_WRITE_BASE) {
        if (silent) silent = false;
        else found = ofWrite(one.opcode - STATE_WRITE_BASE, one.operand, depth + 1);
      } else if (one.opcode === ACTION_LIST_INDEX_OPCODE) {
        found = ofList(one.operand, depth + 1);
      }
      if (found !== undefined) return found;

    }

    return undefined;

  };

  const ofWrite = (variable: number, value: number, depth: number): ChannelRead | undefined => {

    const key = `${variable}=${value}`;
    if (written.has(key)) return undefined;
    written.add(key);

    for (const transition of records?.[variable]?.values ?? []) {
      if (transition.to !== value || transition.opcode !== ACTION_LIST_INDEX_OPCODE) continue;
      const found = ofList(transition.operand, depth);
      if (found !== undefined) return found;
    }

    return undefined;

  };

  return ofList(list, 0);

}

/** A channel step's key among the channels an activity's steps tune: its device and its digits. */
export function channelKey(step: RecipeChannelStep): string {
  return `${step.device}\u0000${step.channel}`;
}
