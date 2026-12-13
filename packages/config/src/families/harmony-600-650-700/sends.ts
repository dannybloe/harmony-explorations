/**
 * The four slot family's send, the Harmony 600, 650 and 700: every command opens with a call
 * into a delay step of three lists, a load and a condition private to the command and a delay list shared by
 * the device, and every device carries the two delay variables and the base slot 14 tables that map them.
 * `FOUR_SLOT_SENDS` is what the shared composers ask, `Family.sends`: the device composer for a
 * device's lists, the input composer for a send of a composed device, and the sequence composer for the
 * configuration's sends and a new one.
 *
 * The shared device, input and sequence composers ask this rather than each testing a trait and building
 * the shape itself. The donor input matcher has no answer here, `SendShape.donorSendList` absent: it matches a send
 * and its quantity alone, and nothing has matched a send behind this prelude.
 */
import { STATE_BAND } from '../../container/actions.ts';
import type { DelayDefaults, DeviceSends, ListBody, SendList, SendShape, TimingBuilt } from '../family.ts';
import type { RecipeSendingValue } from '../../recipe/recipe.ts';
import { Writer } from '../../container/emit.ts';
import { Container, type Instruction, parse } from '../../container/gspm.ts';
import {
  CONDITION_OPCODE, DEVICE_QUANTITY, deviceIds, INTER_DEVICE_DELAY_VALUES, interDeviceDelayCases, MAP_VALUE_OPCODE,
  POWER_ON_DELAY_CASES, POWER_ON_DELAY_CHUNK, POWER_ON_DELAY_VALUES, powerOnDelayAmounts, powerOnDelayCases,
  powerOnDelays, QUEUE_INTER_DEVICE_DELAY, SEND_INFRARED, SEND_PRELUDE_LOAD, sendPreludeCondition, sendPreludes,
} from '../../inventory/inventory.ts';
import { relocate } from '../../edit/relocate.ts';
import { SCREEN_END } from '../../screens/screen.ts';
import {
  ACTION_LIST_INDEX_OPCODE, assertStateTableConsistent, STATE_RECORD_HEADER, STATE_TABLE_HEADER, stateTable,
} from '../../container/sections.ts';
import {
  appendActionLists, appendNameNode, appendValueMap, ComposeError, FIRST_DEVICE_IDENTIFIER, nextDeviceIdentifier, queueing,
  STATE_WRITE_LIMIT,
  stateRecordEnd,
} from '../../shared/core.ts';
import type { ComposeDevice, ComposedDevice } from '../../shared/devices.ts';
import { callingList } from '../../shared/devices.ts';
import { arch14Starts } from './start.ts';
import { DELAY_MAX } from './statetables.ts';

/*
 * ---- The arch 14 delays ----
 *
 * **Every command Logitech's compiler writes for a Harmony 600, 650 or 700 opens with a call**, and
 * so does a composed one. `SendPrelude` in `inventory.ts` is the reading: a private
 * list that loads 1, a private list that runs the device's delay list only while the configuration's
 * start sequence variable equals it, and the delay list, one `0x72` mapping the device's
 * `InterDeviceDelay_<identifier>` through a base slot 14 table whose case for each value queues that
 * many tenths for the device's group. So in an activity's start, in All Off and in Help, the lists
 * that raise that variable, each command waits its device's inter device delay, and a device's own
 * command pressed in device mode, which reaches no such list, does not. The bench Harmony
 * 650 shows it in a start and in All Off: the device's own command waits a tenth of a second per
 * unit, and the wait seems to begin once the code before it has gone, which assumes the list's
 * instructions all ran first.
 *
 * **And a device's power on list ends with its power on delay**, `PowerOnDelay` in
 * `inventory.ts`: the `Power` variable's off to on transition runs a list that calls the power
 * command and then one `0x72` mapping `PowerOnDelay_<identifier>` through a 451 case table, whose
 * case for each value up to 450 tenths queues that value as `0x7C` quantities for the device's group,
 * a hundred at a time, a case above 100 through a list of its own. The off transition sends a code of
 * the device with no delay; a composed device sends its power off action there, the catalogue's own, or its
 * one power command where none is given.
 *
 * A composed device gets the same pieces the compiler gives one, and nothing is shared with another device except the
 * start sequence variable, which is the configuration's. **None of the three is copied**: the load and the condition
 * are built, `SEND_PRELUDE_LOAD` and `sendPreludeCondition` over the start variable the configuration's activities
 * raise, both tables' case order is `compilerCaseOrder`'s, and the identifier is `nextDeviceIdentifier`'s. **Two of the
 * three are checked against what the configuration holds**: its preludes against the built operands, and its power on
 * tables against the built order, a disagreement being refused rather than either side picked. The identifier is
 * checked against nothing, since it only has to be new, and the configuration's inter device tables are not checked
 * against `INTER_DEVICE_DELAY_VALUES`.
 *
 * **What `composeDelays` needs of a configuration**: the start variable is read off the Off key map,
 * `startSequenceOf`, one per configuration on each of the thirteen compiles, and every activity is
 * checked against it, so a configuration with an Off key map and no activity composes and one
 * whose activities raise another variable is refused. No configuration without an activity exists here
 * to show that every one has an Off key map.
 *
 * **What is deliberately not composed**: the device's other six delay variables, the defaults and the
 * two counter and flag pairs; the second table each device carries on each of its two delay
 * variables, whose cases call lists rather than queue a delay and whose reader is unread; and the
 * remote's "Set to default" page. That page is how `deviceIdOfGroup` joins a device to its
 * identifier, so `deviceDelays` still does not report a composed device.
 */




interface ComposedDelays {
  bytes: Uint8Array;
  identifier: number;
  loadOperand: number;
  conditionOperand: number;
  /** Both variables as numbered before the power variable's renumbering, and their tables. */
  interDevice: { variable: number; table: number };
  powerOn: { variable: number; table: number };
}

/**
 * A two byte state variable with no transitions, appended at the end of base slot 13, named where `name` is given.
 *
 * All the compiled delay variables sit above `narrow`, though none is last, and appending means
 * `count` and `wide` both move and nothing is renumbered here. The delay fixing menu's variables go in by the same
 * route, `delayfixing.ts`: a device's two defaults, named, and the working values and the temporary the menu and the
 * restore share, unnamed as Logitech's compiler leaves them.
 */
export function appendWideVariable(
  c: Container,
  name: string | undefined,
  first: number,
  max: number = DELAY_MAX,
): { bytes: Uint8Array; variable: number } {

  const recordAt = stateRecordEnd(c);
  const recordHole = relocate(c, recordAt, STATE_RECORD_HEADER);
  recordHole.bytes.set(new Writer(STATE_RECORD_HEADER)
    .u16(first).u16(max).u16(0).u8(0).bytes, recordAt);
  let current = parse(recordHole.bytes);
  const states = stateTable(current);
  if (states === undefined) throw new ComposeError('base slot 13 stopped reading');
  const variable = states.count;
  if (variable >= STATE_WRITE_LIMIT) {
    throw new ComposeError(`a variable at ${variable} is past what a write opcode can name`);
  }
  const entryAt = states.start + STATE_TABLE_HEADER + 3 * variable;
  const entryHole = relocate(current, entryAt, 3);
  entryHole.bytes.set(new Writer(3).u24(current.flashBase + recordAt).bytes, entryAt);
  entryHole.bytes.set(new Writer(8)
    .u16(states.count + 1).u16(states.narrow).u16(states.wide + 1).u16(states.narrowAgain).bytes,
  states.start);
  current = parse(entryHole.bytes);
  assertStateTableConsistent(current);

  return { bytes: name === undefined ? current.blob : appendNameNode(current, name, variable), variable };

}

/**
 * Give a device on arch 14 its two delays: the variables, their names, the power on table's chunk
 * lists, and the two tables. The lists that name the tables are `composeDevice`'s.
 *
 * Both variables carry `nextDeviceIdentifier`'s identifier. The prelude's operands are built from the
 * start variable, which is the one thing about them the configuration decides, and both tables take
 * `compilerCaseOrder`'s case order.
 */
function composeDelays(
  c: Container,
  group: number,
  interDevice: number,
  powerOn: number,
  number: number | undefined,
): ComposedDelays {
  if (!Number.isInteger(interDevice) || !INTER_DEVICE_DELAY_VALUES.includes(interDevice)) {
    throw new ComposeError(`an inter device delay is 0 to 20 tenths of a second, not ${interDevice}`);
  }
  if (!Number.isInteger(powerOn) || powerOn < 0 || powerOn >= POWER_ON_DELAY_CASES) {
    throw new ComposeError(`a power on delay is 0 to 450 tenths of a second, not ${powerOn}`);
  }
  // The prelude's operands, built: the load is a constant and the condition compares the start sequence variable, which
  // is the one the configuration's activities raise for the length of their start, read off its Off key map and checked
  // against every activity by `arch14Starts`. The configuration's own preludes are checked against it, so a
  // configuration whose commands test some other variable is refused rather than given a second one.
  const loadOperand = SEND_PRELUDE_LOAD;
  const conditionOperand = sendPreludeCondition(arch14Starts(c).startVariable);
  for (const one of sendPreludes(c)) {
    if (one.loadOperand !== loadOperand || one.conditionOperand !== conditionOperand) {
      throw new ComposeError(`list ${one.list}'s prelude is not the one built for this configuration`);
    }
  }
  // The power on table's case order, built; the configuration's own tables are checked against it
  // for the same reason, one order on all 71 of the thirteen compiles.
  const order = POWER_ON_DELAY_VALUES;
  for (const one of powerOnDelays(c)) {
    if ((powerOnDelayCases(c, one.table) ?? []).map((k) => k.value).join() !== order.join()) {
      throw new ComposeError(`base slot 14 record ${one.table} is a power on delay table in another order`);
    }
  }

  const identifier = number === undefined ? nextDeviceIdentifier(c) : fourSlotIdentifier(number);

  if (number !== undefined && deviceIds(c).includes(identifier)) {
    throw new ComposeError(`device number ${number} gives identifier ${identifier}, which a device of the configuration carries`);
  }

  // The variables, power on first, which is the order the compiler numbers them in on 9 of the 15
  // devices and not a rule; nothing reads the order.
  const powered = appendWideVariable(c, `PowerOnDelay_${identifier}_${DELAY_MAX + 1}`, powerOn);
  const spaced = appendWideVariable(parse(powered.bytes),
    `InterDeviceDelay_${identifier}_${DELAY_MAX + 1}`, interDevice);
  let current = parse(spaced.bytes);

  // The lists a case above 100 calls, one per value from 101 to 450, laid out as the compiler lays
  // them out: contiguous and in the table's own case order, not in value order, on 15 of 15.
  const chunked = order.filter((value) => value > POWER_ON_DELAY_CHUNK);
  const chunks = appendActionLists(current, chunked.map((value) =>
    powerOnDelayAmounts(value).map((amount) => [(group << 8) | amount, DEVICE_QUANTITY] as const)));
  current = parse(chunks.bytes);
  const chunkOf = new Map(chunked.map((value, k) => [value, chunks.first + k]));

  const inter = appendValueMap(current, INTER_DEVICE_DELAY_VALUES,
    INTER_DEVICE_DELAY_VALUES.map((value) => queueing((group << 8) | value, QUEUE_INTER_DEVICE_DELAY)));
  current = parse(inter.bytes);
  const power = appendValueMap(current, order, order.map((value) => {
    if (value === 0) return Uint8Array.of(SCREEN_END);
    const list = chunkOf.get(value);
    return list === undefined
      ? queueing((group << 8) | value, DEVICE_QUANTITY)
      : queueing(list, ACTION_LIST_INDEX_OPCODE);
  }));
  current = parse(power.bytes);

  // Both tables read back as what they are, through the readers the corpus was measured with.
  const spacing = interDeviceDelayCases(current, inter.table);
  if (spacing === undefined || spacing.length !== INTER_DEVICE_DELAY_VALUES.length
      || spacing.some((one) => one.group !== group || one.tenths !== one.value)) {
    throw new ComposeError('the composed inter device delay table does not read back as one');
  }
  const waits = powerOnDelayCases(current, power.table);
  if (waits === undefined || waits.length !== POWER_ON_DELAY_CASES
      || waits.some((one) => one.group !== group
        || one.amounts.join() !== powerOnDelayAmounts(one.value).join())) {
    throw new ComposeError('the composed power on delay table does not read back as one');
  }
  return {
    bytes: current.blob, identifier,
    loadOperand, conditionOperand,
    interDevice: { variable: spaced.variable, table: inter.table },
    powerOn: { variable: powered.variable, table: power.table },
  };
}

/**
 * **The most devices a Harmony 600, 650, 665 or 700 tells apart, 16**, `Family.devicesAtMost`, where Logitech's software
 * allowed 5 on the 600, 8 on the 650 and 700 and 10 on the 665, a limit of its accounts and not of the remote.
 *
 * The firmware's infrared queue keeps the device of each entry in the low four bits of its tag, `kind << 4 | group`, so
 * groups 0 to 15 wait for their own sends and toggle their own codes, and a seventeenth group's bit 4 lands in the kind,
 * which the queue's picker skips, so its codes are never sent: on all five builds read, the scan splitting the tag with
 * `0xF0` and `0x0F` and the picker playing kind 0 alone, at `0x11EBE` and `0x1205E` on the 600's and 650's 0.2, `0x1216C`
 * and `0x123F4` on the 650's 0.4 and the 665's 0.5, and `0x13220` and `0x133CE` on the 700's 2.8,
 * `reference/config-format/actions.md`. A device a build of ours composes takes the next infrared group, so counting
 * devices is counting groups.
 *
 * **The state variables bind first**: a write names one in seven bits, so 128 in all, and a device costs eight to
 * twelve, so the real number depends on the devices, counted before the build, `variablecount.ts`. The settings store
 * keeps saved delays for six devices on the 0.2 builds and eight on the others, `memory.md`; a device past those saves no
 * delay from Help held and otherwise works.
 */
export const FOUR_SLOT_DEVICES_AT_MOST = 16;

/**
 * The most devices a document can number before two would share a key in the remote's settings store: the key is the
 * identifier's last five decimal digits, or its last four where five exceed 65535, and an identifier of
 * `fourSlotIdentifier` carries its number in those five, so numbers 1 to 65535 are their own keys.
 */
export const FOUR_SLOT_DEVICE_NUMBERS = 65_535;

/**
 * **The identifier of the device a document numbers `number`**, `deviceNumbers`: the first identifier a configuration
 * of ours takes, `FIRST_DEVICE_IDENTIFIER`, plus the number. Eight digits, as the compiler writes, and the number the
 * device's delay variables are named by, `PowerOnDelay_<identifier>`.
 *
 * **Why from the document's number and not the next free one**: the remote saves a delay a person changes on it under
 * a key it takes from the identifier and keeps it across every write. A number that followed the
 * device's place in the document would hand a removed device's saved delay to the device after it; the document's
 * number stays with the device. **The key is the number itself**, `delaySaveKey` in `delayfixing.ts`, so device 1
 * saves under key 1 and no device under key 0, which no unit has been seen to save under. A number past
 * `FOUR_SLOT_DEVICE_NUMBERS` is refused, its key being another's.
 */
export function fourSlotIdentifier(number: number): number {
  if (!Number.isInteger(number) || number < 1 || number > FOUR_SLOT_DEVICE_NUMBERS) {
    throw new ComposeError(`a device's number is 1 to ${FOUR_SLOT_DEVICE_NUMBERS}, which keeps its key in the remote's store its own, not ${number}`);
  }
  return FIRST_DEVICE_IDENTIFIER + number;
}

/*
 * ---- A device's lists, `composeDeviceFor`'s family half ----
 */

/**
 * A device's delay list, the one every command's private condition calls: one `0x72` mapping the device's
 * `InterDeviceDelay_<identifier>` variable, `variable`, through its base slot 14 table, `table`, whose case for each
 * value queues that many tenths for the device's group. What `fourSlotDevice` lays for every device, and
 * what a send of a sequence runs through last, `fourSlotSequenceSendLists`.
 */
function fourSlotDelayList(table: number, variable: number): ListBody {
  return [[(table << 8) | variable, MAP_VALUE_OPCODE]];
}

/**
 * A device's two delays composed into the configuration, then its lists laid out after its sends: each send
 * opens with a call, so it is three instructions, and the device gains one delay list plus two lists per
 * send, laid out after the sends: delay, then load and condition for send 0, then for send 1; then the power
 * on delay list and the list the power variable runs to switch the device on, which calls the on action's
 * steps and then that delay list. A delay the device does not state is the family's choice,
 * `CommonChoices.delays`.
 */
function fourSlotDevice(c: Container, group: number, device: ComposeDevice, delays: DelayDefaults | undefined): DeviceSends {
  if (delays === undefined) throw new ComposeError('the family states no delays a device starts with');
  const delay = composeDelays(
    c,
    group,
    device.interDeviceDelay ?? delays.interDevice,
    device.powerOnDelay ?? delays.powerOn,
    device.number,
  );
  return {
    container: parse(delay.bytes),
    lay(firstList, sends, onCalls) {
      const n = sends.length;
      const delayList = firstList + n;
      const loadList = (k: number): number => delayList + 1 + 2 * k;
      const bodies: Writer[] = sends.map((one, k) => new Writer(10).u8(3)
        .u16(loadList(k)).u8(ACTION_LIST_INDEX_OPCODE)
        .u16((group << 8) | one.record).u8(SEND_INFRARED)
        .u16((group << 8) | one.quantity).u8(DEVICE_QUANTITY));
      const powerDelayList = delayList + 1 + 2 * n;
      const onList = powerDelayList + 1;
      const spacing = delay.interDevice;
      const [[spacingOperand, spacingOpcode]] = fourSlotDelayList(spacing.table, spacing.variable) as [[number, number]];
      bodies.push(new Writer(4).u8(1).u16(spacingOperand).u8(spacingOpcode));
      sends.forEach((_, k) => {
        bodies.push(new Writer(7).u8(2)
          .u16(delay.loadOperand).u8(STATE_BAND)
          .u16(loadList(k) + 1).u8(ACTION_LIST_INDEX_OPCODE));
        bodies.push(new Writer(7).u8(2)
          .u16(delay.conditionOperand).u8(CONDITION_OPCODE)
          .u16(delayList).u8(ACTION_LIST_INDEX_OPCODE));
      });
      const waits = delay.powerOn;
      bodies.push(new Writer(4).u8(1).u16((waits.table << 8) | waits.variable).u8(MAP_VALUE_OPCODE));
      // The on list: every step of the on action, then the power on delay. For one step that is the
      // shape every arch 14 device Logitech compiled has. **For several it is inferred**:
      // the steps are called in this list directly rather than through the action's own list, which is
      // what the one step shape extends to, and no compile here switches a device on in several steps.
      bodies.push(callingList([...onCalls, powerDelayList]));
      return {
        bodies, next: onList + 1, switchOn: onList,
        // The delay variables were appended at the end, so the power variable's renumbering moved them up by
        // one, and the delay lists' `0x72`s with them, and a device with no power variable moved them by none.
        // Read back rather than assumed.
        described(named, moved) {
          const renumbered = (list: number, one: { variable: number; table: number }): number => {
            const mapped = named.actionLists()?.[list]?.[0];
            if (mapped?.opcode !== MAP_VALUE_OPCODE || mapped.operand >>> 8 !== one.table
                || (mapped.operand & 0xff) !== one.variable + moved) {
              throw new ComposeError(`delay list ${list} does not name its renumbered variable`);
            }
            return one.variable + moved;
          };
          return {
            delay: {
              variable: renumbered(delayList, delay.interDevice), table: delay.interDevice.table,
              list: delayList, identifier: delay.identifier,
            },
            powerOnDelay: {
              variable: renumbered(powerDelayList, delay.powerOn), table: delay.powerOn.table,
              list: powerDelayList, on: onList,
            },
          };
        },
      };
    },
  };
}

/*
 * ---- A send of a device already composed, `composeDeviceInputs` ----
 */

/** The arch 14 send prelude of a device's commands, read off one of its own send lists. */
interface Prelude {
  /** `0x1F` operand of the load list: load the byte register with 1. */
  load: Instruction;
  /** `0x71` operand of the condition list: only while the start sequence variable equals it. */
  condition: Instruction;
  /** The device's delay list, which the condition calls. */
  delayList: number;
}

function preludeOf(c: Container, device: ComposedDevice): Prelude {
  const lists = c.actionLists();
  const send = lists?.[device.lists[0] ?? -1];
  const load = send?.[0]?.opcode === ACTION_LIST_INDEX_OPCODE ? lists?.[send[0].operand] : undefined;
  const condition = load?.[1]?.opcode === ACTION_LIST_INDEX_OPCODE ? lists?.[load[1].operand] : undefined;
  if (send?.length !== 3 || send[1]?.opcode !== SEND_INFRARED || load?.length !== 2 || condition?.length !== 2
      || condition[1]?.opcode !== ACTION_LIST_INDEX_OPCODE) {
    throw new ComposeError('the device\'s first command does not open with the arch 14 send prelude');
  }
  return { load: load[0]!, condition: condition[0]!, delayList: condition[1].operand };
}

/**
 * A new send of a composed device, the shape `fourSlotDevice` builds, `[0x7F load, 0x7D, 0x7C]` with a private
 * load and condition list of its own calling the device's delay list, as `list`, `+1` and `+2`. The prelude is
 * read off the device's first command, refused where that does not open with one.
 */
function fourSlotSendWriter(c: Container, device: ComposedDevice): (list: number, group: number, record: number, amount: number) => ListBody[] {
  const prelude = preludeOf(c, device);
  return (list, group, record, amount) => [
    [[list + 1, ACTION_LIST_INDEX_OPCODE], [(group << 8) | record, SEND_INFRARED], [(group << 8) | amount, DEVICE_QUANTITY]],
    [[prelude.load.operand, prelude.load.opcode], [list + 2, ACTION_LIST_INDEX_OPCODE]],
    [[prelude.condition.operand, prelude.condition.opcode], [prelude.delayList, ACTION_LIST_INDEX_OPCODE]],
  ];
}

/*
 * ---- The sequence composer's sends ----
 */

/** Every list in the configuration's ordinary send shape, the delay step `sendPreludes` reads in front of the pair. */
function fourSlotSendLists(c: Container): SendList[] {
  const lists = c.actionLists() ?? [];
  const out: SendList[] = [];
  for (const one of sendPreludes(c)) {
    const body = lists[one.list] as Instruction[];
    const send = body[1] as Instruction;
    const quantity = body[2] as Instruction;
    if (quantity.operand >>> 8 !== one.group) continue;
    out.push({
      list: one.list, group: one.group, code: send.operand & 0xff,
      quantity: quantity.operand & 0xff,
      prelude: { delay: one.delay, load: one.loadOperand, condition: one.conditionOperand },
    });
  }
  return out;
}

/**
 * A new send for a sequence: a send opens with a delay step of three lists, a load and a
 * condition **private to the command**, then a delay list **shared by the device**, which queues its inter
 * device delay while a start, All Off or Help runs. So a new send gets a new pair, laid out after
 * it in `fourSlotDevice`'s order, calling the device's one delay list with the operands its other commands'
 * pairs carry. More than one delay list or operand for one device is a configuration this was not measured on.
 */
function fourSlotNewSendLists(
  existing: readonly SendList[], group: number, code: number, quantity: number, list: number,
): ListBody[] {
  const preludes = existing.filter((one) => one.group === group).map((one) => one.prelude);
  const distinct = new Set(preludes.map((one) => `${one?.delay}:${one?.load}:${one?.condition}`));
  if (distinct.size !== 1 || preludes[0] === undefined) {
    throw new ComposeError(`group ${group}'s send lists open with ${distinct.size} different delay steps`);
  }
  const { delay, load, condition } = preludes[0];
  return [
    [[list + 1, ACTION_LIST_INDEX_OPCODE], [(group << 8) | code, SEND_INFRARED], [(group << 8) | quantity, DEVICE_QUANTITY]],
    [[load, STATE_BAND], [list + 2, ACTION_LIST_INDEX_OPCODE]],
    [[condition, CONDITION_OPCODE], [delay, ACTION_LIST_INDEX_OPCODE]],
  ];
}

/**
 * The lists one send of a sequence runs through, `SendShape.sequenceSendLists`: the three a new send takes,
 * `fourSlotNewSendLists`, and the device's delay list their condition calls, `fourSlotDelayList`, laid right after
 * them. The prelude's load is the one `composeDelays` builds; its condition compares the configuration's start
 * variable, which no configuration states here, so the first variable stands in, and the delay list's table and
 * variable likewise: none of them is a call, so none moves what the queue holds.
 */
function fourSlotSequenceSendLists(group: number, code: number, quantity: number, list: number): ListBody[] {

  const delay = list + 3;
  const existing: SendList[] = [{
    list,
    group,
    code,
    quantity,
    prelude: { delay, load: SEND_PRELUDE_LOAD, condition: sendPreludeCondition(0) },
  }];

  return [
    ...fourSlotNewSendLists(
      existing,
      group,
      code,
      quantity,
      list,
    ),
    fourSlotDelayList(0, 0),
  ];

}

/** The four slot family's send, `Family.sends`. */
/**
 * **Which values of how one command is sent this family's build builds**, `Family.buildsSending`: all five the shared
 * composer of a catalogue device's records takes per command, `CommandSending`, the count, the hold, the lead in, and
 * how long a held key waits before it repeats and how fast it then repeats, each a property of the stored code and so
 * of every record built from the command. A sequence here sends a command's one block copy, the record's first block
 * less its opening silence, `sequenceRecords` below, which carries the count and the hold and no lead in, so a lead in
 * on a command a sequence sends is refused, `commandSendingRefusals`. The copy carries the held key's wait too, as the
 * silence after its frames, so a longer wait makes the sequence's send of the command that much longer; it carries no
 * pace, having no held block.
 *
 * **The wait and the pace are the lengths of the record's first block and of its held block**, because the record
 * player steps from the first block to the held block, and from the held block to itself, only at a block's end and
 * only while a key is down: read in the Harmony 600's 0.2 and the Harmony 700's 2.8 firmware, and the Harmony 650's 0.2
 * holds the 600's player byte for byte, `reference/config-format/infrared-records.md`, "Once, held and tail". Nothing
 * tuned has been heard on a unit.
 */
export const FOUR_SLOT_SENDING: readonly RecipeSendingValue[] = ['copies', 'holdMs', 'heldDelayMs', 'heldPaceMs', 'leadInMs'];

/**
 * **Which of a device's delays and repeat counts this family's build writes where a person states them**,
 * `Family.buildsTiming`, each in what the configuration stores and where the catalogue's goes:
 *
 * * the power on delay, the device's `PowerOnDelay` variable, 0 to 450 tenths, the cases of its table, `composeDelays`;
 * * the delay between devices, its `InterDeviceDelay` variable, 0 to 20 tenths, the cases of its table;
 * * the delay between commands, the quantity every power step's send carries and a sequence's or an activity's step
 *   sends the device at, one byte of tenths, `composeDeviceFor`;
 * * the input delay, the quantity an input's own sends carry, one byte of tenths, `inputPlan`;
 * * the repeat count, from 1, how many times a press sends a code whose family states no count, `cataloguePressRepeats`.
 *
 * The hold delay between devices, the connected app's power on delay, the second repeat count and the flag for an
 * optimised delay between keys are read by no composer, so they have no place.
 *
 * **A device with no power to switch**, `TimingRange.withoutPower`, keeps its two delay variables, as Logitech's
 * compiles of such a device do, so both delays stay; it keeps the delay between commands only in what its inputs and
 * states send, since it has no power steps.
 */
export const FOUR_SLOT_TIMING: TimingBuilt = {
  powerOnDelay: { least: 0, most: POWER_ON_DELAY_CASES - 1 },
  interDeviceDelay: { least: 0, most: Math.max(...INTER_DEVICE_DELAY_VALUES) },
  interKeyDelay: {
    least: 0,
    most: 0xff,
    withoutPower: 'inputs',
  },
  inputDelay: { least: 0, most: 0xff },
  pressMinRepeats: { least: 1 },
};

export const FOUR_SLOT_SENDS: SendShape = {
  listsPerSend: 3,
  device: fourSlotDevice,
  // Every arch 14 device `composeDevice` builds has an on list, ending in the power on delay.
  switchOnList: (_c, device) => device.powerOnDelay,
  sendWriter: fourSlotSendWriter,
  sendLists: fourSlotSendLists,
  newSendLists: fourSlotNewSendLists,
  sequenceSendLists: fourSlotSequenceSendLists,
  // Logitech's way on these remotes: the named record's one block copy.
  sequenceRecords: 'copy',
  oneBlockCopyRefusal: undefined,
};
