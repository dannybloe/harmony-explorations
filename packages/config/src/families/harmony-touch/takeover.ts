/**
 * **A Harmony Touch's setup made with Logitech's software, taken over from the documents it holds**: the family's half
 * of `beginTakeover` and `finishTakeover`, `DocumentFamily.takeover`, so an application takes a Touch over with the same
 * two calls it takes a compiled configuration over with, and nothing outside this folder knows it is a Touch.
 *
 * **What the documents state that a configuration does not.** A configuration states a device's codes as numbers and
 * names neither its maker nor its commands; a Touch's documents state each device by its maker and model, every command
 * by its name with its code in the catalogue's own notation, its power, inputs, channel tuning and states as steps of
 * named commands, and each activity by its type, roles, inputs, steps, keys, gestures, screen entries and sequences. So
 * almost nothing is to be guessed. **What stays the person's is which device each one is**: the documents'
 * maker and model are offered first, `TakeoverDevice.named`, the search a person's choice starts from, and a device the
 * person chooses none for is kept on the codes the documents hold, `keptTouchDevice`, as a compiled takeover keeps a
 * device on the codes the remote stored.
 *
 * **The route, and why it is the one the converter already takes.** The documents are read into the setup the Touch's
 * composer builds, item by item, `describeTouchSetupItems`; the devices and activities are made a document of version 2
 * by the toolkit, `create`, `addDevice`, `setDevice` and `addActivity`, so the document is one the toolkit made; and
 * every key, entry, delay, step, opening screen and sequence the family would derive otherwise is stated over it by
 * the comparison the converter of the earlier form makes, `touchDocumentOfSetup`. One comparison for both routes, so a
 * field the converter learns to state the takeover states too.
 *
 * **What it leaves out, per item**, `TakeoverLeft`: a device or an activity the description refuses, an activity using
 * a device left out, a button, step or sequence naming a command its device's definition lacks, a code that is not kept,
 * a field the document cannot state and a build gives otherwise (the setup the family derives from the document held
 * against the documents', field by field, and each device's power, inputs, channel tuning and states held against the
 * record a build writes), the favourites documents and the pictures, which the adoption record does not hold, and the
 * settings rows a document does not state. **A state the documents keep otherwise than the device chosen is stated**,
 * whole, as a compiled takeover states one, decision 55, so a build writes it as the documents keep it; what the
 * archive's shape of a state holds no place for, and a state of the device chosen the documents keep none of, is said.
 *
 * **Which architectures**: the Harmony Touch alone, firmware 4.15.330; its firmware reports 17 and Logitech's templates
 * file it under 18. Nothing here sends anything or reads the disk.
 *
 * @privateRemarks
 * R83; decision 50; decision 51.
 */
import { DEVICE_TYPE_NAMES, type CatalogueSource } from '../../catalogue/catalogue.ts';
import { carriedCatalogue } from '../../catalogue/carried.ts';
import { deviceDriving, type DeviceState } from '../../catalogue/driving.ts';
import type { CarriedDevice } from '../../catalogue/search.ts';
import { keycodeKeys, statedCode, statedProtocol } from '../../infrared/stated.ts';
import {
  CODE_FROM_A_CONFIGURATION,
  DEFAULT_LANGUAGE,
  runOfPulses,
  type Recipe,
  type RecipeLearnedCode,
  type RecipeSetting,
} from '../../recipe/recipe.ts';
import type {
  Takeover,
  TakeoverActivity,
  TakeoverCode,
  TakeoverDevice,
  TakeoverDocuments,
  TakeoverInput,
  TakeoverOpen,
  TakeoverSends,
} from '../../recipe/takeover.ts';
import type {
  TakenOver,
  TakenOverDevice,
  TakeoverChoices,
  TakeoverLeft,
} from '../../recipe/takenover.ts';
import type { ActivityDeviceChoice, DeviceId } from '../../recipe/toolkit.ts';
import type { DocumentTakeoverTools } from '../document.ts';
import type { ActivityRoleName } from '../../compose/activityroles.ts';
import { deviceRecordOfArchive } from './archivedevice.ts';
import { ACTIVITY_TYPES, ComposeRefusal, type OwnActivity, type OwnButton, type OwnSequence } from './compose.ts';
import { definitionOfRow, isDefinitionRefusal, keyCodeText } from './definition.ts';
import {
  kindOf,
  type DeviceFeature,
  type DeviceWithFeatures,
  type FeatureAction,
  type SyncDocuments,
} from './documents.ts';
import { HARMONY_TOUCH_MODEL } from './fromnothing.ts';
import { readTouchRaw } from './learned.ts';
import { touchLanguageOfContext, touchLanguages } from './language.ts';
import { readConfiguration, type ReadDevice } from './read.ts';
import { TOUCH_DOCUMENT_IDS, touchDocumentOfSetup, touchSetupOfDocument, typedSetting } from './recipemaps.ts';
import { TOUCH_SETTINGS } from './settings.ts';
import { composeSetupDevice, describeTouchSetupItems, type SetupButton, type SetupChannelTuning, type SetupDevice, type TouchSetup } from './setup.ts';

type Json = Record<string, unknown>;

/** A list a document may state as null or leave out, as an array. */
const listOf = <T>(x: readonly T[] | null | undefined): readonly T[] => (Array.isArray(x) ? x : []);

/**
 * The settings rows nothing on the remote reads, which a document has no reason to state and a takeover no reason to
 * report: `favourites-and-settings.md` "Settings". The two background rows are pictures, reported as such.
 */
const ROWS_READ_BY_NOTHING: ReadonlySet<string> = new Set(['IsWiFiEnabled', 'TimeZoneFlag']);

/** The two settings rows that name the background, a picture the record does not hold. */
const PICTURE_ROWS: ReadonlySet<string> = new Set(['UserImages', 'BackgroundImage']);

/** A protocol id of ours a code is tried against, `keptCommands`: any id of ours writes the same key code. */
const TRIAL_PROTOCOL_ID = 900_000_401;

// ---------------------------------------------------------------------------------------------------
// A device kept on the documents' own codes
// ---------------------------------------------------------------------------------------------------

/**
 * One step of a feature's list as the archive's record writes a step, `driveSteps` in `catalogue/driving.ts`: a press
 * a bare name, or the name and its hold where it states one; a hold, a wait, and a state set.
 */
function archiveStep(action: FeatureAction): unknown {

  const kind = kindOf(action);

  if (kind === 'IRPressAction') {
    const name = action.IRCommandName ?? '';
    return typeof action.Duration === 'number' && action.Duration > 0 ? { command: name, durationMs: action.Duration } : name;
  }

  if (kind === 'IRHoldAction') return { hold: action.IRCommandName ?? '' };
  if (kind === 'IRDelayAction') return { delayMs: action.Delay ?? 0 };
  if (kind === 'IRDevAction') return { set: action.StateName ?? '', to: action.StateValue ?? '' };

  throw new ComposeRefusal(`a step of the kind ${kind || 'none'} is not one the catalogue's record holds`);

}

/** A feature's list as the archive's steps, in its stated order; absent where the documents state none. */
function archiveSteps(actions: readonly FeatureAction[] | null | undefined): { readonly steps?: unknown[] } {

  if (actions === null || actions === undefined) return {};

  const ordered = [...actions].sort((a, b) => (a.Order ?? 0) - (b.Order ?? 0));

  return { steps: ordered.map(archiveStep) };

}

/** A list of `archiveSteps` under `key`, or nothing where there is none. */
function stepsAt(key: string, actions: readonly FeatureAction[] | null | undefined): Json {

  const { steps } = archiveSteps(actions);

  return steps === undefined ? {} : { [key]: steps };

}

/**
 * The commands of a device whose code our rhythm table writes, as a definition's commands; those the documents hold as
 * a raw code, a code learned off a remote, as codes held as pulses, the document's own, `own`; and the places of the
 * rest. **A raw code is read by the engine's own grammar**, `readTouchRaw`, and only where the engine plays it, a command
 * with no key code, `learned.ts`; a raw text the engine would stop reading part way is not kept. Its code is the first
 * run the remote plays, at the carrier the text states, with no held run, since a Touch plays a raw code as one sequence,
 * and its source is the configuration's, `CODE_FROM_A_CONFIGURATION`, as every code a takeover keeps: the documents say
 * nothing of where it came from.
 */
function keptCommands(record: DeviceWithFeatures): {
  readonly commands: { name: string; keycode: string }[];
  readonly own: Record<string, RecipeLearnedCode>;
  readonly notKept: number[];
} {

  const commands: { name: string; keycode: string }[] = [];
  const own: Record<string, RecipeLearnedCode> = {};
  const notKept: number[] = [];

  for (const [at, command] of listOf(record.Commands).entries()) {

    const keycode = command.KeyCode;
    const raw = (keycode === null || keycode === undefined || keycode === '') && typeof command.Raw === 'string'
      ? readTouchRaw(command.Raw)
      : undefined;

    if (raw !== undefined && !('refusal' in raw) && raw.train.length > 0 && typeof command.Name === 'string') {
      own[command.Name] = {
        learned: runOfPulses(raw.train),
        periodNs: Math.floor(1e9 / raw.carrierHz),
        source: CODE_FROM_A_CONFIGURATION,
      };
      continue;
    }

    const code = typeof keycode === 'string' ? statedCode(keycode) : undefined;
    const row = code === undefined ? undefined : statedProtocol(code.family);
    const definition = row === undefined ? undefined : definitionOfRow(row, TRIAL_PROTOCOL_ID);
    const written = definition === undefined || isDefinitionRefusal(definition) ? undefined : keyCodeText(code!, definition);

    if (typeof written === 'string') commands.push({ name: command.Name, keycode: keycode! });
    else notKept.push(at);

  }

  return { commands, own, notKept };

}

/**
 * **A device kept on the codes the documents hold**, as a device of the catalogue is carried, `CarriedDevice`: its
 * record in the archive's shape, read back by the archive's own reader, `deviceDriving`, so it builds as a catalogue
 * device does, and every command whose code our rhythm table writes, with every raw code, a code learned off a remote,
 * among the device's own commands, `own`, for `addDevice` to carry, `keptCommands`. Its source is the configuration's,
 * `CODE_FROM_A_CONFIGURATION`, and its entry `configuration/<place>`, as a compiled takeover names a kept
 * device. **The record's timing is the device's own defaults** where the documents state them, so the person's delays
 * are stated over them as a person's choice. What the archive's record holds no place for, a step forcing a state, an
 * input chosen only on a change, an input marked online and a state's reset list, is not carried, and a build of the
 * device moves it as the record says, which `finishTouchTakeover` reports.
 *
 * Returns the device and the places of the commands not kept, by their place in the documents' list.
 */
export function keptTouchDevice(record: DeviceWithFeatures, place: number): {
  readonly device: CarriedDevice;
  readonly own: Readonly<Record<string, RecipeLearnedCode>>;
  readonly notKept: readonly number[];
} {

  const d = record.Device as typeof record.Device & Json;
  const features = listOf(record.DeviceFeatures);
  const ofKind = (kind: string) => features.filter((f) => kindOf(f) === kind);
  const power = ofKind('PowerFeature')[0] as (DeviceFeature & Json) | undefined;
  const input = ofKind('InputFeature')[0] as (DeviceFeature & Json) | undefined;
  const tuning = ofKind('ChannelTuningFeature')[0] as (DeviceFeature & Json) | undefined;
  const number = (value: unknown, otherwise: number): number => (typeof value === 'number' ? value : otherwise);

  const timing = {
    interKeyDelay: number(d['DefaultInterKeyDelay'], number(d.InterKeyDelay, 0)),
    interDeviceDelay: number(d['DefaultInterDeviceDelay'], number(d.InterDeviceDelay, 0)),
    holdInterDeviceDelay: number(d['HoldInterDeviceDelay'], 0),
    ...(power === undefined ? {} : { powerOnDelay: number(power['DefaultPowerOnDelay'], number(power.PowerOnDelay, 0)) }),
    inputDelay: number(input?.['DefaultInputDelay'], number(input?.InputDelay, 0)),
    connectedAppPowerOnDelay: number(power?.ConnectedAppPowerOnDelay, 0),
    pressMinRepeats: number(d['DefaultPressMinRepeats'], number(d.PressMinRepeats, 1)),
    isInterKeyDelayOptimized: d['IsInterKeyDelayOptimized'] === true,
  };

  // Logitech's `PowerTypeId`: 1 two discrete states, 2 one command that steps, 0 and 3 power by hand.
  const powerType = power?.PowerTypeId === 1 ? 'discrete' : power?.PowerTypeId === 2 ? 'toggle' : 'none';

  const inputs = input === undefined ? undefined : {
    type: number(input['InputType'], 0),
    ...(input.Inputs === null || input.Inputs === undefined ? {} : {
      list: [...input.Inputs]
        .sort((a, b) => (a.InputOrder ?? 0) - (b.InputOrder ?? 0))
        .map((one) => ({ name: one.InputName, ...stepsAt('commands', one.Actions) })),
    }),
    ...stepsAt('next', input['NextActions'] as FeatureAction[] | null),
    ...stepsAt('previous', input['PreviousActions'] as FeatureAction[] | null),
    ...stepsAt('start', input.StartActions),
    ...stepsAt('finish', input.FinishActions),
  };

  const states: Json = {};

  for (const state of ofKind('InternalStateFeature') as (DeviceFeature & Json)[]) {

    const values = new Map<string, { setType: number; commands: unknown[] }[]>();

    for (const value of listOf(state['StateValues'] as Json[] | null)) {
      const name = String(value['StateValueName']);
      const ways = values.get(name) ?? [];
      const steps = archiveSteps(value['Actions'] as FeatureAction[] | null).steps ?? [];
      if (number(value['ActionSetType'], 0) !== 0 || steps.length > 0) ways.push({ setType: number(value['ActionSetType'], 0), commands: steps });
      values.set(name, ways);
    }

    states[String(state['StateName'])] = {
      values: [...values].map(([name, ways]) => ({ name, ...(ways.length === 0 ? {} : { select: ways }) })),
      ...stepsAt('next', state['NextActions'] as FeatureAction[] | null),
      ...stepsAt('previous', state['PreviousActions'] as FeatureAction[] | null),
      ...stepsAt('start', state.StartActions),
      ...stepsAt('finish', state.FinishActions),
      ...(typeof state['ValueDelay'] === 'number' ? { valueDelay: state['ValueDelay'] } : {}),
    };

  }

  const kept = keptCommands(record);
  const codeset = `${CODE_FROM_A_CONFIGURATION} ${place}`;

  const definitionRecord: Json = {
    manufacturer: d.Manufacturer ?? '',
    model: d.Model ?? d.Name ?? '',
    globalDeviceId: 0,
    deviceType: number(d.DeviceType, 0),
    codeset,
    timing,
    power: {
      type: powerType,
      ...(powerType === 'discrete' ? { ...stepsAt('on', power?.PowerOnActions), ...stepsAt('off', power?.PowerOffActions) } : {}),
      ...(powerType === 'toggle' ? stepsAt('toggle', power?.PowerToggleActions) : {}),
      ...stepsAt('onReset', power?.['PowerOnResetActions'] as FeatureAction[] | null),
    },
    ...(inputs === undefined ? {} : { inputs }),
    ...(tuning === undefined ? {} : {
      channelTuning: {
        ...(typeof tuning.FixedDigits === 'number' ? { fixedDigits: tuning.FixedDigits } : {}),
        ...stepsAt('start', tuning.StartActions),
        ...stepsAt('finish', tuning.FinishActions),
        ...stepsAt('greaterTen', tuning.GreaterTenActions),
        ...stepsAt('greaterHundred', tuning.GreaterHundredActions),
      },
    }),
    ...(Object.keys(states).length === 0 ? {} : { states }),
  };

  // Read back by the archive's own reader, so a record it would refuse is refused here, where the device is named.
  deviceDriving(definitionRecord);

  return {
    device: {
      source: CODE_FROM_A_CONFIGURATION,
      entry: `${CODE_FROM_A_CONFIGURATION}/${place}`,
      definition: { record: definitionRecord, commands: kept.commands, source: CODE_FROM_A_CONFIGURATION },
      protocols: [],
    },
    own: kept.own,
    notKept: kept.notKept,
  };

}

// ---------------------------------------------------------------------------------------------------
// Beginning
// ---------------------------------------------------------------------------------------------------

/** The first number a keycode spells, as `TakeoverDevice.numbers` writes one; undefined where it spells none. */
function numberOfKeycode(keycode: string | null | undefined): string | undefined {
  return typeof keycode === 'string' ? keycodeKeys(keycode)[0] : undefined;
}

/** The places among a device's commands of the commands a feature's list presses, each once, in the order pressed. */
function pressed(device: ReadDevice, names: readonly (string | undefined)[]): number[] {

  const out: number[] = [];

  for (const name of names) {
    if (name === undefined) continue;
    const at = device.commands.findIndex((one) => one.name?.toLowerCase() === name.toLowerCase());
    if (at >= 0 && !out.includes(at)) out.push(at);
  }

  return out;

}

/** The documents of a takeover, as the family reads them. */
function documentsOf(given: TakeoverDocuments): SyncDocuments {

  if (given.model !== HARMONY_TOUCH_MODEL) throw new ComposeRefusal(`the documents are a ${given.model}'s, not the ${HARMONY_TOUCH_MODEL}'s`);
  if (typeof given.documents !== 'object' || given.documents === null) throw new ComposeRefusal('the documents given are not an object of documents');

  return given.documents as SyncDocuments;

}

/**
 * **Begin the takeover of a Harmony Touch's documents**, `beginTakeover`'s answer for them: each device with its
 * commands as codes, `TakeoverDevice.stored`, the numbers they spell, its power and inputs by the codes their lists
 * press, its delays, and the maker, model and kind the documents name, `TakeoverDevice.named`; each activity with its
 * devices in the order its start switches them on, the input each is put on, what its keys send each device, and its
 * type. Every device is to be chosen and still open, `choose-device`; a device or an activity with no name
 * is to be named. The documents are kept on the takeover, which `finishTouchTakeover` finishes from.
 *
 * Its maps, screens and steps are not read into the takeover's form, `not-read` and empty: they are taken over from
 * the documents whole at the finish.
 */
export function beginTouchTakeover(given: TakeoverDocuments): Takeover {

  const documents = documentsOf(given);
  const c = readConfiguration(documents);
  const indexOf = new Map(c.devices.map((d, k) => [d.id, k]));

  const devices = c.devices.map((d, index): TakeoverDevice => {

    const numbers = new Set<string>();

    // The label the device's own list shows on an entry sending this command alone.
    const labelOf = new Map<string, string>();
    for (const entry of d.map?.entries.values() ?? []) {
      const press = entry.press;
      if (entry.label === undefined || press?.kind !== 'command' || press.deviceId !== d.id || press.commandName === undefined) continue;
      if (!labelOf.has(press.commandName.toLowerCase())) labelOf.set(press.commandName.toLowerCase(), entry.label);
    }

    const stored = d.commands.map((command): TakeoverCode => {
      const number = numberOfKeycode(command.keyCode);
      const label = command.name === undefined ? undefined : labelOf.get(command.name.toLowerCase());
      if (number !== undefined) numbers.add(number);
      return {
        ...(number === undefined ? {} : { number }),
        ...(label === undefined ? {} : { label }),
      };
    });

    const power = d.power;
    const on = power === undefined ? [] : [...power.on, ...power.toggle];
    const off = power === undefined ? [] : [...power.off, ...power.toggle];
    const type = d.deviceType === undefined ? undefined : DEVICE_TYPE_NAMES.get(d.deviceType);

    return {
      index,
      name: d.name,
      codes: d.commands.length,
      numbers: [...numbers],
      stored,
      power: {
        on: pressed(d, on.map((one) => one.commandName)),
        off: pressed(d, off.map((one) => one.commandName)),
      },
      inputs: d.inputs.map((one) => pressed(d, one.actions.map((action) => action.commandName))),
      variables: [],
      keys: 'not-read',
      screen: 'not-read',
      timing: {
        ...(power?.onDelayMs === undefined ? {} : { powerOnDelay: power.onDelayMs }),
        ...(d.interDeviceDelayMs === undefined ? {} : { interDeviceDelay: d.interDeviceDelayMs }),
        ...(d.interKeyDelayMs === undefined ? {} : { interKeyDelay: d.interKeyDelayMs }),
        ...(d.inputDelayMs === undefined ? {} : { inputDelay: d.inputDelayMs }),
      },
      ...(d.manufacturer === undefined || d.model === undefined ? {} : {
        named: {
          manufacturer: d.manufacturer,
          model: d.model,
          ...(type === undefined ? {} : { type }),
        },
      }),
    };

  });

  const activities = c.activities.map((a, index): TakeoverActivity => {

    const used = (ids: readonly string[]): number[] => [...new Set(ids
      .map((id) => indexOf.get(id))
      .filter((k): k is number => k !== undefined))];
    const byOrder = (order: (role: (typeof a.roles)[number]) => number | undefined): number[] => used([...a.roles]
      .filter((role) => order(role) !== undefined)
      .sort((x, y) => order(x)! - order(y)!)
      .map((role) => role.deviceId));

    const inputs = a.devices.flatMap((one): TakeoverInput[] => {
      const device = indexOf.get(one.deviceId);
      const read = one.device;
      const name = one.role.input;
      if (device === undefined || read === undefined || typeof name !== 'string') return [];
      const value = read.inputs.findIndex((input) => input.name === name);
      if (value < 0) return [];
      const numbers = read.inputs[value]!.actions
        .map((action) => numberOfKeycode(read.commandsByName.get((action.commandName ?? '').toLowerCase())?.keyCode))
        .filter((n): n is string => n !== undefined);
      return [{ device, value, of: read.inputs.length, numbers: [...new Set(numbers)] }];
    });

    // What its keys, gestures and entries send each device, by the numbers the codes spell.
    const sent = new Map<number, Set<string>>();
    for (const button of a.map?.buttons ?? []) {
      for (const action of [button.press, button.longPress, button.doublePress]) {
        if (action?.kind !== 'command' || action.deviceId === undefined) continue;
        const device = indexOf.get(action.deviceId);
        const number = numberOfKeycode(action.command?.keyCode);
        if (device === undefined || number === undefined) continue;
        sent.set(device, (sent.get(device) ?? new Set()).add(number));
      }
    }
    const sends = [...sent].map(([device, numbers]): TakeoverSends => ({ device, numbers: [...numbers] }));
    const type = ACTIVITY_TYPES[a.type ?? -1];

    return {
      index,
      name: a.name,
      devices: used(a.devices.map((one) => one.deviceId)),
      switchesOn: byOrder((role) => role.powerOnOrder),
      switchesOff: byOrder((role) => role.powerOffOrder),
      inputs,
      sends,
      keys: [],
      screen: 'not-read',
      start: 'not-read',
      end: 'not-read',
      ...(type === undefined ? {} : { type }),
    };

  });

  const open: TakeoverOpen[] = [
    ...devices.flatMap((d): TakeoverOpen[] => [
      { need: 'choose-device', device: d.index },
      ...(d.name === undefined || d.name === '' ? [{ need: 'name-device' as const, device: d.index }] : []),
    ]),
    ...activities.flatMap((a): TakeoverOpen[] => (a.name === undefined || a.name === ''
      ? [{ need: 'name-activity', activity: a.index }]
      : [])),
  ];

  return {
    devices,
    activities,
    open,
    documents: given,
  };

}

// ---------------------------------------------------------------------------------------------------
// Finishing
// ---------------------------------------------------------------------------------------------------

/** A recipe's role, `Display`, of a role kind of the documents, `DisplayActivityRole`; none for a pass through. */
function roleNameOf(kind: string): ActivityRoleName | 'pass' | undefined {

  if (kind === 'PassThroughActivityRole') return 'pass';

  const name = kind.endsWith('ActivityRole') ? kind.slice(0, -'ActivityRole'.length) : undefined;
  const names: readonly string[] = ['Display', 'Volume', 'ChannelChanging', 'PlayMovie', 'PlayMedia', 'PlayGame'];

  return name !== undefined && names.includes(name) ? name as ActivityRoleName : undefined;

}

/** Every `device` named in a described setup's part, by walking it: the devices its presses, steps and roles name. */
function devicesNamed(part: unknown, out: Set<string> = new Set()): Set<string> {

  if (Array.isArray(part)) {
    for (const one of part) devicesNamed(one, out);
  } else if (typeof part === 'object' && part !== null) {
    for (const [key, value] of Object.entries(part)) {
      if (key === 'device' && typeof value === 'string') out.add(value);
      else devicesNamed(value, out);
    }
  }

  return out;

}

/** A described setup's part with every device named again, `names` from the documents' name to the document's. */
function renamed<T>(part: T, names: ReadonlyMap<string, string>): T {

  const walk = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(walk);
    if (typeof value !== 'object' || value === null) return value;
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [
      key,
      key === 'device' && typeof inner === 'string' ? names.get(inner) ?? inner : walk(inner),
    ]));
  };

  return walk(part) as T;

}

/** A button by the name a person knows it by: its key, its gesture, or its label. */
function buttonName(button: SetupButton | OwnButton): string {
  return `button ${button.key ?? button.gesture ?? button.entry ?? '?'}`;
}

/** The commands a press, step or sequence step names, `{ device, command }`, each with the device's name. */
function commandsNamed(part: unknown, out: { device: string; command: string }[] = []): { device: string; command: string }[] {

  if (Array.isArray(part)) {
    for (const one of part) commandsNamed(one, out);
  } else if (typeof part === 'object' && part !== null) {
    const x = part as Json;
    if (typeof x['device'] === 'string' && typeof x['command'] === 'string') out.push({ device: x['device'], command: x['command'] });
    for (const value of Object.values(x)) commandsNamed(value, out);
  }

  return out;

}

/**
 * **A chosen device given the channel tuning the documents state**, as a person's choice over the catalogue's. The
 * setup `describeTouchSetup` reads carries no tuning of its own, since its composer carried the documents' record whole;
 * a chosen device is written from the catalogue's record instead, so without this a channel the remote entered with
 * three digits would be entered as the catalogue says. A device kept on the documents' codes needs none: its record is
 * the documents'.
 *
 * Each list the documents leave out or leave empty where the catalogue has one is stated as a press of no command, which sends
 * nothing as an absent list does and which a document can state. A tuning that sends a number as it stands where the
 * catalogue fixes its digits is one a document cannot state, so the device keeps the catalogue's, and the comparison of
 * the features after the build says so.
 */
function withTuningOfDocuments(
  described: SetupDevice,
  record: DeviceWithFeatures,
  catalogue: CatalogueSource,
  entry: string,
): SetupDevice {

  const tuning = listOf(record.DeviceFeatures).find((f) => kindOf(f) === 'ChannelTuningFeature') as (DeviceFeature & Json) | undefined;

  if (tuning === undefined) return described;

  const slash = entry.indexOf('/');
  const theirs = catalogue.driving(entry.slice(0, slash), entry.slice(slash + 1)).channelTuning;
  const digits = typeof tuning.FixedDigits === 'number' ? tuning.FixedDigits : null;

  if (digits === null && theirs?.fixedDigits !== undefined) return described;

  const names = (actions: readonly FeatureAction[] | null | undefined, catalogued: unknown): readonly string[] | undefined => {
    // An empty list sends nothing, as an absent one does, so both are said the same way.
    if (actions === null || actions === undefined || actions.length === 0) return catalogued === undefined ? undefined : [''];
    return [...actions]
      .sort((a, b) => (a.Order ?? 0) - (b.Order ?? 0))
      .map((one) => one.IRCommandName ?? '');
  };

  const start = names(tuning.StartActions, theirs?.start);
  const finish = names(tuning.FinishActions, theirs?.finish);
  const greaterTen = names(tuning.GreaterTenActions, theirs?.greaterTen);
  const greaterHundred = names(tuning.GreaterHundredActions, theirs?.greaterHundred);

  const channelTuning: SetupChannelTuning = {
    fixedDigits: digits,
    ...(start === undefined ? {} : { start }),
    ...(finish === undefined ? {} : { finish }),
    ...(greaterTen === undefined ? {} : { greaterTen }),
    ...(greaterHundred === undefined ? {} : { greaterHundred }),
  };

  return { ...described, channelTuning };

}

/**
 * **A device's or an activity's buttons and sequences held to the commands the devices hold**, case blind as the engine
 * finds a command: a sequence with a step naming a command its device lacks is taken out, with every button running
 * it; then every button naming such a command, a device's own commands named alone among them. Each taken out is said.
 */
function heldToCommands<T extends { readonly buttons?: readonly (SetupButton | OwnButton)[]; readonly sequences?: readonly OwnSequence[] }>(
  part: T,
  own: string | undefined,
  has: (device: string, command: string) => boolean,
  said: (field: string) => void,
): T {

  const lacks = (x: unknown): boolean => commandsNamed(x).some((one) => !has(one.device, one.command));
  const ownLacks = (press: unknown): boolean => own !== undefined && typeof press === 'string' && !has(own, press);
  const sequences = (part.sequences ?? []).filter((one) => {
    if (!lacks(one.steps)) return true;
    said(`sequence ${one.name}`);
    return false;
  });
  const gone = new Set((part.sequences ?? []).filter((one) => !sequences.includes(one)).map((one) => one.name));
  const runsGone = (press: unknown): boolean => typeof press === 'object' && press !== null && gone.has(String((press as Json)['sequence']));
  const buttons = (part.buttons ?? []).filter((button) => {
    const presses = [button.press, button.longPress, button.doublePress];
    if (!presses.some((press) => lacks(press) || ownLacks(press) || runsGone(press))) return true;
    said(buttonName(button));
    return false;
  });

  return {
    ...part,
    buttons,
    ...(part.sequences === undefined ? {} : { sequences }),
  };

}

/** The engine's reading of a feature list's steps, for comparing two records: each command case blind, with its hold. */
function stepShape(actions: readonly FeatureAction[] | null | undefined): string {
  return JSON.stringify([...listOf(actions)]
    .sort((a, b) => (a.Order ?? 0) - (b.Order ?? 0))
    .map((one) => [kindOf(one), one.IRCommandName?.toLowerCase(), one.Duration || 0, one.Delay, one.StateName, one.StateValue]));
}

/**
 * **What a device's features do, as the engine reads them**, for holding the documents' record to the one a build
 * writes: power, inputs, channel tuning and each state, each as text compared whole. Ids, dates and the values a
 * person's choice states over the record, the delays and the two power flags, are left out: those are compared as the
 * setup's.
 */
function featureShapes(record: DeviceWithFeatures): ReadonlyMap<string, string> {

  const out = new Map<string, string>();
  const json = (f: DeviceFeature) => f as DeviceFeature & Json;

  for (const f of listOf(record.DeviceFeatures)) {
    const x = json(f);
    switch (kindOf(f)) {
      case 'PowerFeature': {
        // 0 and 3 are both power by hand, `getStatesConfiguration`.
        const type = x.PowerTypeId === 1 || x.PowerTypeId === 2 ? x.PowerTypeId : 0;
        out.set('PowerFeature', JSON.stringify([type, stepShape(x.PowerOnActions), stepShape(x.PowerOffActions), stepShape(x.PowerToggleActions)]));
        break;
      }
      case 'InputFeature':
        out.set('InputFeature', JSON.stringify([
          [...listOf(x.Inputs)]
            .sort((a, b) => (a.InputOrder ?? 0) - (b.InputOrder ?? 0))
            .map((one) => [one.InputName, one.IsOnline === true, (one as Json)['ActionSetTypeId'] === 2 ? 2 : 1, stepShape(one.Actions)]),
          stepShape(x.StartActions),
          stepShape(x.FinishActions),
          stepShape(x['NextActions'] as FeatureAction[] | null),
          stepShape(x['PreviousActions'] as FeatureAction[] | null),
        ]));
        break;
      case 'ChannelTuningFeature':
        out.set('ChannelTuningFeature', JSON.stringify([
          x.FixedDigits ?? null,
          stepShape(x.StartActions),
          stepShape(x.FinishActions),
          stepShape(x.GreaterTenActions),
          stepShape(x.GreaterHundredActions),
        ]));
        break;
      case 'InternalStateFeature':
        // A value is named by its first entry, and reached by each entry that sends something or is of a set type: an
        // entry of set type 0 with nothing in it only names the value, which Logitech's records write beside the others.
        out.set(`InternalStateFeature ${String(x['StateName'])}`, JSON.stringify([
          [...new Set(listOf(x['StateValues'] as Json[] | null).map((v) => v['StateValueName']))],
          listOf(x['StateValues'] as Json[] | null)
            .filter((v) => (v['ActionSetType'] ?? 0) !== 0 || listOf(v['Actions'] as FeatureAction[] | null).length > 0)
            .map((v) => [v['StateValueName'], v['ActionSetType'] ?? 0, stepShape(v['Actions'] as FeatureAction[] | null)]),
          stepShape(x.StartActions),
          stepShape(x.FinishActions),
          stepShape(x['NextActions'] as FeatureAction[] | null),
          stepShape(x['PreviousActions'] as FeatureAction[] | null),
          stepShape(x['ResetActions'] as FeatureAction[] | null),
          x['ValueDelay'] ?? null,
        ]));
        break;
      default:
        // The outputs and any other feature, which the engine does not read.
        break;
    }
  }

  // A record with no power, input or tuning feature does what one with an empty feature does: nothing is sent for it.
  // A build writes all three for every device, so a device composed with none, as a device of ours can be, would
  // otherwise read as three differences that change nothing the remote does.
  const none = stepShape([]);
  if (!out.has('PowerFeature')) out.set('PowerFeature', JSON.stringify([0, none, none, none]));
  if (!out.has('InputFeature')) out.set('InputFeature', JSON.stringify([[], none, none, none, none]));
  if (!out.has('ChannelTuningFeature')) out.set('ChannelTuningFeature', JSON.stringify([null, none, none, none, none]));

  return out;

}

/** The start of a state's feature in `featureShapes`, its state's name after it. */
const STATE_FEATURE = 'InternalStateFeature ';

/**
 * **The states a device record of the documents keeps, as a document states them**: written into the archive's shape
 * as a device kept on the documents' codes is, `keptTouchDevice`, and read back by the archive's own reader, so a state
 * stated from them is one the toolkit and every build read. What that shape holds no place for is not carried.
 *
 * @privateRemarks
 * R15; decision 55.
 */
function statesOfRecord(record: DeviceWithFeatures): ReadonlyMap<string, DeviceState> {

  const states = deviceDriving(keptTouchDevice(record, 0).device.definition.record).states ?? new Map<string, DeviceState>();

  // An empty list of steps is written as none, which the engine reads alike, `featureShapes`, so it is not stated.
  const lists = ['next', 'previous', 'start', 'finish'] as const;

  return new Map([...states].map(([name, state]) => [name, Object.fromEntries(Object
    .entries(state)
    .filter(([member, value]) => !(lists.includes(member as typeof lists[number]) && Array.isArray(value) && value.length === 0))) as DeviceState]));

}

/**
 * The documents' states of a device whose feature the documents keep otherwise than a build of the document would
 * write it, `theirs` against `ours` by `featureShapes`, by name: each a state the documents keep, `statesOfRecord`.
 */
function statesDiffering(
  theirs: ReadonlyMap<string, string>,
  ours: ReadonlyMap<string, string>,
  record: DeviceWithFeatures,
): Record<string, DeviceState> {

  const names = [...theirs.keys()]
    .filter((feature) => feature.startsWith(STATE_FEATURE) && theirs.get(feature) !== ours.get(feature))
    .map((feature) => feature.slice(STATE_FEATURE.length));

  if (names.length === 0) return {};

  const kept = statesOfRecord(record);

  return Object.fromEntries(names.flatMap((name) => {
    const state = kept.get(name);
    return state === undefined ? [] : [[name, state] as const];
  }));

}

/** A button of a setup as text, so two setups' buttons are compared whatever order their maps hold them in. */
function buttonText(button: SetupButton | OwnButton, own: string | undefined): string {

  const press = (p: unknown): unknown => (typeof p === 'string' && own !== undefined ? { device: own, command: p } : p);

  return JSON.stringify([button.key, button.gesture, button.entry, button.index, button.group ?? 0, press(button.press), press(button.longPress), press(button.doublePress)]);

}

/** The names of the buttons two maps hold differently, by `buttonName`, each once, in the documents' order then the build's. */
function buttonsDiffering(
  given: readonly (SetupButton | OwnButton)[],
  derived: readonly (SetupButton | OwnButton)[],
  own: string | undefined,
): string[] {

  const theirs = new Set(derived.map((b) => buttonText(b, own)));
  const ours = new Set(given.map((b) => buttonText(b, own)));
  const out = new Set<string>();

  for (const b of given) if (!theirs.has(buttonText(b, own))) out.add(buttonName(b));
  for (const b of derived) if (!ours.has(buttonText(b, own))) out.add(buttonName(b));

  return [...out];

}

/**
 * **Finish the takeover of a Harmony Touch's documents**, `finishTakeover`'s answer for them: the document of version 2
 * for the Harmony Touch, each device as the person chose it or kept on the documents' own codes, `keptTouchDevice`,
 * under the name the person gave or the documents' own, and kept on between activities where the documents keep it;
 * each activity under the name and type the person gave or the documents' own, with its devices, roles and inputs; and
 * every key, gesture, entry, sequence, step, delay, opening screen and the favourites' mark stated over what the family
 * derives where the documents hold otherwise, `touchDocumentOfSetup`; the settings rows a document states, typed; and
 * the screens' language the Context states, where a document may state it and it is not English. Beside it, what could
 * not be carried, `TakeoverLeft`, and where each device's codes come from, `TakenOverDevice`.
 *
 * **A device or an activity whose part refuses is left out with what uses it**, the rest taken over: the whole is tried
 * first, and where it refuses each device alone and then each activity with the devices kept, so one item the
 * conversion cannot state costs that item. Refused as a whole: a choice of another model than the Harmony Touch, which
 * importing the document into one of that model afterwards takes, `copyIntoDocument`.
 */
export function finishTouchTakeover(
  takeover: Takeover,
  choices: TakeoverChoices,
  tools: DocumentTakeoverTools,
): TakenOver {

  const {
    addActivity,
    addDevice,
    ChangeRefused,
    create,
    inputs: inputsOf,
    setDevice,
  } = tools;

  if (takeover.documents === undefined) throw new ComposeRefusal('the takeover holds no documents to finish from');
  if (choices.model.name !== HARMONY_TOUCH_MODEL) {
    throw new ComposeRefusal(`a Harmony Touch's documents are taken over as a document for the ${HARMONY_TOUCH_MODEL}, not the ${choices.model.name}: import the document into one of that model after, copyIntoDocument`);
  }

  const documents = documentsOf(takeover.documents);
  const records = listOf((documents.DeviceList?.DevicesWithFeatures ?? null) as DeviceWithFeatures[] | null);
  const items = describeTouchSetupItems(documents, TOUCH_DOCUMENT_IDS);
  const choiceOf = new Map(choices.devices.map((one) => [one.device, one]));
  const saidOf = new Map((choices.activities ?? []).map((one) => [one.activity, one]));
  const left: TakeoverLeft[] = [];
  const counted: TakenOverDevice[] = [];

  // Each device's definition: the device chosen, or the documents' own kept, and the codes that are not kept.
  const carried = new Map<number, {
    device: CarriedDevice;
    own?: Readonly<Record<string, RecipeLearnedCode>>;
    notKept: readonly number[];
    name: string;
  }>();

  for (const device of takeover.devices) {

    const item = items.devices[device.index];
    const choice = choiceOf.get(device.index);
    const name = choice?.name ?? device.name;
    const record = records[device.index];

    if (item === undefined || item instanceof ComposeRefusal || record === undefined || name === undefined || name === '') {
      left.push({ left: 'device-left-out', device: device.index });
      continue;
    }

    try {

      const chosen = choice?.chosen;

      if (chosen === undefined) {

        const kept = keptTouchDevice(record, device.index);
        carried.set(device.index, { ...kept, name });

      } else {

        // The documents' codes the chosen device spells by a command, by the numbers both spell.
        const spelled = new Set(chosen.definition.commands.flatMap((one) => keycodeKeys(one.keycode)));
        const notKept = device.stored.flatMap((code, at) => (code.number !== undefined && spelled.has(code.number) ? [] : [at]));
        carried.set(device.index, { device: chosen, notKept, name });

      }

    } catch (error) {
      if (!(error instanceof ComposeRefusal) && !(error instanceof Error && error.name === 'ArchiveError')) throw error;
      left.push({ left: 'device-left-out', device: device.index });
    }

  }

  // The activities whose own part refuses, or that use a device left out, are left out before anything is tried.
  const usable = new Map<number, OwnActivity>();
  const nameOfIndex = new Map([...items.devices.entries()].flatMap(([k, item]) => (item instanceof ComposeRefusal ? [] : [[item.name, k] as const])));

  for (const activity of takeover.activities) {

    const item = items.activities[activity.index];
    const said = saidOf.get(activity.index);
    const name = said?.name ?? activity.name;

    if (item === undefined || item instanceof ComposeRefusal || name === undefined || name === '') {
      left.push({ left: 'activity-left-out', activity: activity.index });
      continue;
    }

    const missing = [...devicesNamed(item)]
      .map((one) => nameOfIndex.get(one))
      .filter((k): k is number => k === undefined || !carried.has(k));

    if (missing.length > 0) {
      for (const device of new Set(missing)) if (device !== undefined) left.push({ left: 'activity-device-left-out', activity: activity.index, device });
      left.push({ left: 'activity-left-out', activity: activity.index });
      continue;
    }

    usable.set(activity.index, item);

  }

  // The account's settings rows a document states, typed; the rest said.
  const settings: Record<string, RecipeSetting> = {};
  const rows = TOUCH_SETTINGS.rows.map((one) => one.name);
  let pictures = false;

  for (const row of listOf(documents.Settings?.Settings)) {
    const value = row.Values?.[0];
    if (PICTURE_ROWS.has(row.Name)) {
      if (typeof value === 'string' && value !== '') pictures = true;
      continue;
    }
    if (ROWS_READ_BY_NOTHING.has(row.Name)) continue;
    if (rows.includes(row.Name) && typeof value === 'string') settings[row.Name] = typedSetting(row.Name, value);
    else left.push({ left: 'field-not-stated', field: row.Name });
  }

  // The screens' language, the part of the Context's `Language` before its hyphen, stated where it is one a document of
  // the Touch is offered and not English, which a document leaves unstated; a language a document is not offered,
  // Russian, is said, since a build of the document writes English in its place. A Context stating no language is
  // read as English, the language a build then writes. R94.
  const spoken = touchLanguageOfContext(documents.Context?.Language);
  let language: string | undefined;

  if (spoken !== undefined && spoken !== DEFAULT_LANGUAGE) {
    if (touchLanguages().includes(spoken)) language = spoken;
    else left.push({ left: 'field-not-stated', field: 'Language' });
  }

  /** The document of the devices and activities given, and the setup the documents state for them. */
  const assemble = (deviceIndices: readonly number[], activityIndices: readonly number[]) => {

    let document: Recipe = create(choices.model);
    const idOf = new Map<number, DeviceId>();
    const names = new Map<string, string>();
    // The takeover's place of a device by the name the document gives it.
    const indexOfName = new Map<string, number>();
    const commandsOf = new Map<string, ReadonlySet<string>>();
    const notes: TakeoverLeft[] = [];

    for (const k of deviceIndices) {
      const one = carried.get(k)!;
      // A device kept on the documents' codes brings its raw codes as commands of its own, `keptCommands`.
      const own = one.own === undefined || Object.keys(one.own).length === 0 ? undefined : one.own;
      document = addDevice(document, {
        name: one.name,
        device: one.device,
        ...(own === undefined ? {} : { commands: own }),
      }).document;
      const id = document.devices.at(-1)!.id!;
      idOf.set(k, id);
      names.set((items.devices[k] as SetupDevice).name, one.name);
      indexOfName.set(one.name, k);
      commandsOf.set(one.name, new Set([...one.device.definition.commands.map((command) => command.name), ...Object.keys(own ?? {})].map((command) => command.toLowerCase())));
      if ((items.devices[k] as SetupDevice).power?.keptOnBetweenActivities === true) {
        document = setDevice(document, id, { keptOnBetweenActivities: true }).document;
      }
    }

    const has = (device: string, command: string) => commandsOf.get(device)?.has(command.toLowerCase()) === true;

    const devices = deviceIndices.map((k) => {

      const described = renamed(items.devices[k] as SetupDevice, names);
      const tuned = carried.get(k)!.device.source === CODE_FROM_A_CONFIGURATION
        ? described
        : withTuningOfDocuments(described, records[k]!, carriedCatalogue(document)!, carried.get(k)!.device.entry);

      return heldToCommands(tuned, tuned.name, has, (field) => notes.push({ left: 'field-not-stated', device: k, field }));

    });

    const activities = activityIndices.map((k) => {

      const said = saidOf.get(k);
      const described = renamed(usable.get(k)!, names);
      const held = heldToCommands(described, undefined, has, (field) => notes.push({ left: 'field-not-stated', activity: k, field }));
      const steps = (when: 'start' | 'end', list: OwnActivity['enter']) => {
        if (list === undefined || !commandsNamed(list).some((one) => !has(one.device, one.command))) return list;
        notes.push({ left: 'steps-left-out', activity: k, when });
        return undefined;
      };
      const enter = steps('start', held.enter);
      const leave = steps('end', held.leave);
      const name = said?.name ?? described.name;
      const type = said?.type ?? described.type;

      // Each device by the document's name, its input kept where the device as chosen names it.
      const placed = described.devices.map((u) => {
        const id = idOf.get(indexOfName.get(u.device)!)!;
        const named = u.input !== undefined && inputsOf(document, id).includes(u.input);
        if (u.input !== undefined && !named) notes.push({ left: 'input-not-named', activity: k, device: indexOfName.get(u.device)! });
        return { u, id, named };
      });

      const used = placed.map((one): ActivityDeviceChoice => {
        const roles = one.u.roles.map(roleNameOf);
        if (roles.some((role) => role === undefined)) throw new ComposeRefusal(`the activity ${name} gives ${one.u.device} a role a document does not state`);
        return {
          device: one.id,
          roles: roles.filter((role): role is ActivityRoleName => role !== undefined && role !== 'pass'),
          ...(one.named ? { input: one.u.input! } : {}),
        };
      });

      document = addActivity(document, { name, type, devices: used }).document;

      const { enter: _, leave: __, ...rest } = held;

      return {
        ...rest,
        name,
        type: type as OwnActivity['type'],
        ...(enter === undefined ? {} : { enter }),
        ...(leave === undefined ? {} : { leave }),
        devices: placed.map((one) => {
          if (one.named || one.u.input === undefined) return one.u;
          const { input: ___, ...without } = one.u;
          return without;
        }),
      };

    });

    if (Object.keys(settings).length > 0) document = { ...document, settings };
    if (language !== undefined) document = { ...document, language };

    const given: TouchSetup = { devices, activities };
    const catalogue = carriedCatalogue(document)!;

    return { document: touchDocumentOfSetup(document, given, catalogue), given, catalogue, notes };

  };

  /** Whether the devices and activities given take over, as `assemble` makes them. */
  const takes = (deviceIndices: readonly number[], activityIndices: readonly number[]): boolean => {
    try {
      assemble(deviceIndices, activityIndices);
      return true;
    } catch (error) {
      if (error instanceof ComposeRefusal || error instanceof ChangeRefused) return false;
      throw error;
    }
  };

  let deviceIndices = takeover.devices.map((d) => d.index).filter((k) => carried.has(k));
  let activityIndices = [...usable.keys()];

  if (!takes(deviceIndices, activityIndices)) {

    if (!takes(deviceIndices, [])) {
      const alone = deviceIndices.filter((k) => takes([k], []));
      for (const k of deviceIndices) if (!alone.includes(k)) left.push({ left: 'device-left-out', device: k });
      deviceIndices = alone;
    }

    const kept = activityIndices.filter((k) => {
      const uses = [...devicesNamed(usable.get(k))].map((one) => nameOfIndex.get(one)!);
      if (uses.every((one) => deviceIndices.includes(one)) && takes(deviceIndices, [k])) return true;
      for (const one of new Set(uses)) if (!deviceIndices.includes(one)) left.push({ left: 'activity-device-left-out', activity: k, device: one });
      left.push({ left: 'activity-left-out', activity: k });
      return false;
    });

    activityIndices = kept;

  }

  const made = assemble(deviceIndices, activityIndices);
  left.push(...made.notes);

  // What the document cannot state: the setup the family derives from it, held to the documents', field by field.
  const derived = touchSetupOfDocument(made.document, made.catalogue);
  let document = made.document;

  for (const [j, k] of deviceIndices.entries()) {

    const g = made.given.devices[j]!;
    const d = derived.setup.devices[j]!;
    const say = (field: string) => left.push({ left: 'field-not-stated', device: k, field });

    if (g.controlPort !== d.controlPort) say('ControlPort');
    if (g.pressRepeats !== d.pressRepeats) say('PressMinRepeats');
    if (g.interKeyDelayMs !== d.interKeyDelayMs) say('InterKeyDelay');
    if (g.interDeviceDelayMs !== d.interDeviceDelayMs) say('InterDeviceDelay');
    if ((g.power?.onDelayMs ?? 0) !== (d.power?.onDelayMs ?? 0)) say('PowerOnDelay');
    if ((g.power?.alwaysOn ?? false) !== (d.power?.alwaysOn ?? false)) say('IsPowerAlwaysOn');
    if ((g.inputDelayMs ?? 0) !== (d.inputDelayMs ?? 0)) say('InputDelay');
    for (const field of buttonsDiffering(g.buttons, d.buttons, g.name)) say(field);

    // The features a build writes, from the definition the document carries and the person's choices over it, held to
    // the documents' own.
    const ownDevice = document.devices[j]!;
    const shapesOf = (states?: Readonly<Record<string, DeviceState>>) => featureShapes(composeSetupDevice(d, deviceRecordOfArchive(made.catalogue, {
      entry: ownDevice.device,
      id: d.id,
      protocolIds: derived.protocols,
      ...(states === undefined ? {} : { states }),
    }).record));
    const theirs = featureShapes(records[k]!);
    let ours = shapesOf();

    // A state the documents keep otherwise than the device chosen, or keep where it keeps none, stated whole, decision
    // 55, as the documents keep it in the archive's shape, `statesOfRecord`, where a build then writes it as they do; a
    // state the archive's shape holds no place for, and a state of the device chosen the documents keep none of, which
    // cannot be taken away, is said below. A device kept on the documents' codes carries their states already.
    const differing = carried.get(k)!.device.source === CODE_FROM_A_CONFIGURATION ? {} : statesDiffering(theirs, ours, records[k]!);
    const fixed = Object.fromEntries(Object.entries(differing).filter(([name, state]) => {
      const feature = `${STATE_FEATURE}${name}`;
      return shapesOf({ ...ownDevice.states, [name]: state }).get(feature) === theirs.get(feature);
    }));
    if (Object.keys(fixed).length > 0) {
      try {
        const states = { ...ownDevice.states, ...fixed };
        document = setDevice(document, ownDevice.id!, { states }).document;
        ours = shapesOf(states);
      } catch (error) {
        if (!(error instanceof ChangeRefused)) throw error;
      }
    }

    for (const feature of new Set([...theirs.keys(), ...ours.keys()])) {
      if (theirs.get(feature) === ours.get(feature)) continue;
      if (feature === 'PowerFeature') left.push({ left: 'power-not-stated', device: k });
      else if (feature === 'InputFeature') left.push({ left: 'inputs-not-stated', device: k });
      else say(feature);
    }

    const one = carried.get(k)!;
    for (const code of one.notKept) left.push({ left: 'code-not-kept', device: k, code });
    const chosen = choiceOf.get(k)?.chosen !== undefined;
    counted.push({
      device: k,
      fromChosen: chosen ? takeover.devices[k]!.codes - one.notKept.length : 'none-chosen',
      kept: chosen ? 0 : takeover.devices[k]!.codes - one.notKept.length,
      notKept: one.notKept.length,
    });

  }

  for (const [j, k] of activityIndices.entries()) {

    const g = made.given.activities[j]!;
    const d = derived.setup.activities.find((one) => one.name === g.name)!;
    const say = (field: string) => left.push({ left: 'field-not-stated', activity: k, field });
    const steps = (xs: OwnActivity['enter']) => JSON.stringify([...(xs ?? [])].map(({ order: _, ...step }) => step));

    if (g.startScreen !== d.startScreen) say('StartScreen');
    if ((g.tuningDefault ?? false) !== (d.tuningDefault ?? false)) say('IsTuningDefault');
    if (JSON.stringify(g.devices.map((u) => [u.device, u.roles, u.input])) !== JSON.stringify(d.devices.map((u) => [u.device, u.roles, u.input]))) say('Roles');
    const on = (xs: OwnActivity['devices']) => JSON.stringify([...xs].sort((x, y) => x.powerOn - y.powerOn).map((u) => u.device));
    const off = (xs: OwnActivity['devices']) => JSON.stringify([...xs].sort((x, y) => x.powerOff - y.powerOff).map((u) => u.device));
    if (on(g.devices) !== on(d.devices)) say('PowerOnOrder');
    if (off(g.devices) !== off(d.devices)) say('PowerOffOrder');
    if (steps(g.enter) !== steps(d.enter)) say('EnterActions');
    if (steps(g.leave) !== steps(d.leave)) say('LeaveActions');
    if (JSON.stringify(g.sequences ?? []) !== JSON.stringify(d.sequences ?? [])) say('Sequences');
    for (const field of buttonsDiffering(g.buttons ?? [], d.buttons ?? [], undefined)) say(field);

  }

  // The favourites documents stay the remote's: the device whose favourites the remote shows is said to lose them.
  const favourites = items.activities.find((one) => !(one instanceof ComposeRefusal) && one.tuningDefault === true) as OwnActivity | undefined;
  const tuner = favourites?.devices.find((u) => u.roles.includes('ChannelChangingActivityRole'))?.device;
  const tunerIndex = tuner === undefined ? undefined : nameOfIndex.get(tuner);
  if (tunerIndex !== undefined) left.push({ left: 'favourites-left-out', device: tunerIndex });
  if (pictures) left.push({ left: 'pictures-left-out' });

  // A Touch keeps no settings store, so no delay is saved under an identifier of its documents.
  return {
    document,
    left,
    devices: counted,
    formerIdentifiers: [],
  };

}

/** The family's half of the takeover, `DocumentFamily.takeover`. */
export const TOUCH_TAKEOVER = {
  begin: beginTouchTakeover,
  finish: finishTouchTakeover,
} as const;
