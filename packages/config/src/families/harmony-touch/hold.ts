/**
 * **A command held for a time on a Harmony Touch**, a document's `RecipeSending.holdMs`: written as the `Duration` of
 * each step of the device's own lists that sends the command, and refused where anything else also sends it.
 *
 * **Why only there.** The Touch's engine reads a press's `Duration`, the time it keeps the code going before it stops
 * it, on a press step of a device's own lists and nowhere else: every list of the input, power, channel tuning and state
 * features, an input's and a state value's among them. An activity's own start and end steps, a sequence's steps and a
 * key's, gesture's or screen entry's command carry no `Duration` the engine reads, a command in the device's command
 * list has no field for one, and the digits the engine sends for a channel are sent with none,
 * `reference/architectures/harmony-touch/devices-and-infrared.md`, "Delays a device states". A document's hold is on
 * the command and holds wherever the command is sent, R89, so the build writes it only where every place the build
 * sends the command is a step of the device's own lists, and otherwise refuses the document, naming the command and one
 * other place that sends it, which is the rule `commandSendingRefusals` in `shared/setup.ts` states for a lead in on the
 * Harmony 600, 650 and 700: a value holds wherever the command is sent or the document is not built as stated.
 *
 * **A hold the catalogue's own step already states**, the archive's `durationMs` on a power step, is replaced by the
 * document's on every step sending that command: a person's value stands over the catalogue's, as the compiled families'
 * composer puts a person's hold over a power step's hold from the catalogue, `CatalogueCodes.tuned`, and as R89 says,
 * never replaced by the catalogue's value. A step of the catalogue's holding a command the document does not tune keeps
 * its own hold.
 *
 * **Which of the compiled families' rules carry over, and which do not.** A command the device does not have is refused,
 * as there, since a hold on it would be written nowhere. A hold shorter than one press, and a hold on a family with no
 * stated segment lengths, are not refused: the compiled families count a held record's frames at the code's length,
 * where the Touch's engine starts the code from its own definition, keeps it going on its own clock and stops it, so
 * nothing is counted here. What a hold shorter than the code's own frames sends is not checked on a unit. A code held as
 * pulses is held like any other: the engine's send holds a raw code by the same path as a key code. A command sent by
 * nothing at all takes its hold and has nowhere to show it, as a compiled family's record of a command no key sends.
 *
 * **Which architectures**: the Harmony Touch alone, firmware 4.15.330; its firmware reports 17 and Logitech's templates
 * file it under 18. **Nothing here sends anything.**
 *
 * @privateRemarks
 * R89.
 */
import type { BuildRefusal, Recipe } from '../../recipe/recipe.ts';
import { touchCommandKey } from './archivedevice.ts';
import type { OwnActivityStep, OwnButton, OwnPress, OwnSequence } from './compose.ts';
import { kindOf, type DeviceFeature, type DeviceWithFeatures, type FeatureAction, type Input } from './documents.ts';
import type { SetupButton, SetupPress, TouchSetup } from './setup.ts';

/** One command a document holds for a time: the device by its name, the command by its name and its hold. */
export interface TouchCommandHold {
  readonly device: string;
  readonly command: string;
  readonly holdMs: number;
}

/** One place the build sends a command from that is not a step of the device's own lists, in words. */
interface SentElsewhere {
  readonly device: string;
  /** The command's name folded as the engine finds it, `touchCommandKey`. */
  readonly key: string;
  readonly where: string;
}

/**
 * The lists of a feature the engine reads a press's `Duration` on, by field: every list the reader of a device's
 * features passes to its reader of a list of steps, the one place it reads one. An input's and a state value's own
 * lists are in their entries, `Inputs` and `StateValues`.
 */
const FEATURE_LISTS = [
  'StartActions',
  'FinishActions',
  'NextActions',
  'PreviousActions',
  'ResetActions',
  'PowerOnActions',
  'PowerOffActions',
  'PowerToggleActions',
  'PowerOnResetActions',
  'GreaterTenActions',
  'GreaterHundredActions',
] as const;

/** The features whose lists the engine reads; an output feature it ignores. */
const FEATURES_READ: ReadonlySet<string> = new Set([
  'InputFeature',
  'PowerFeature',
  'ChannelTuningFeature',
  'InternalStateFeature',
]);

/** The characters the engine sends a channel's number as, each the command of that name: digits, a dot and a dash. */
const DIGIT_NAMES: ReadonlySet<string> = new Set([...'0123456789.-']);

/** Every command a document holds for a time, in the order its devices and their commands are stated. */
export function touchCommandHolds(recipe: Recipe): TouchCommandHold[] {

  return recipe.devices.flatMap((device) => Object
    .entries(device.commands ?? {})
    .flatMap(([command, stated]): TouchCommandHold[] => {

      const holdMs = stated.sending?.holdMs;

      return holdMs === undefined ? [] : [{ device: device.name, command, holdMs }];

    }));

}

/**
 * **What the Harmony Touch's build refuses about a command held for a time**, one refusal per command, in the words the
 * build refuses it with and `check` lists it with: a command the device does not have, and a command something other
 * than a step of the device's own lists sends, the first such place named. Judged on what the build sends, `setup` as
 * the document's choices and the family's defaults made it, `touchSetupOfDocument`, and each device's record as the
 * build writes it, `records` by the setup's device's name: a key's, a gesture's or a screen entry's press, long press
 * or double press, a sequence a button runs, an activity's own steps at its start or its end, and a channel's digits,
 * which a channel step and the favourite channels the engine tunes send; and a step of the device's own lists that holds
 * a key down rather than pressing it, which carries no `Duration`.
 *
 * @privateRemarks
 * R89; R78.
 */
export function touchHoldRefusalsOf(
  recipe: Recipe,
  setup: TouchSetup,
  records: readonly DeviceWithFeatures[],
): BuildRefusal[] {

  const holds = touchCommandHolds(recipe);
  if (holds.length === 0) return [];

  const elsewhere = sentElsewhere(setup);
  const refused: BuildRefusal[] = [];

  for (const hold of holds) {

    const say = (why: string, code: BuildRefusal['code']): void => {
      refused.push({
        owner: { device: hold.device, command: hold.command },
        code,
        message: `the device ${hold.device}'s command ${hold.command} cannot be sent as stated: ${why}`,
      });
    };

    const key = touchCommandKey(hold.command);
    const record = records.find((one) => one.Device.Name === hold.device);
    // A device the build has no record of is refused by the build for that first.
    if (record === undefined) continue;

    if (!(record.Commands ?? []).some((one) => touchCommandKey(one.Name) === key)) {
      say(`${hold.device} has no command called ${hold.command}, so how it is sent cannot be built`, 'invalid');
      continue;
    }

    const notHeld = ' on a Harmony Touch, whose engine holds a code for a time only on a press step of a device\'s'
      + ` own lists, so its hold of ${hold.holdMs} ms would not be sent there`;

    const other = elsewhere.find((one) => one.device === hold.device && one.key === key);
    if (other !== undefined) {
      say(`${other.where}${notHeld}`, 'not-on-this-model');
      continue;
    }

    const heldDown = listActions(record)
      .some((action) => kindOf(action) === 'IRHoldAction' && touchCommandKey(action.IRCommandName ?? '') === key);
    if (heldDown) say(`a step of the device's own lists holds its key down rather than pressing it${notHeld}`, 'not-on-this-model');

  }

  return refused;

}

/**
 * **Each device's records with the document's holds written**: every press step of the device's own lists that sends a
 * held command takes the command's hold as its `Duration`, over the catalogue's where its step states one; every other
 * step, list, feature and record is the one given, so a document holding nothing gives back `records` itself. Judged
 * first by `touchHoldRefusalsOf`, which the build asks before this.
 *
 * @privateRemarks
 * R89.
 */
export function withTouchHolds(recipe: Recipe, records: readonly DeviceWithFeatures[]): readonly DeviceWithFeatures[] {

  const holds = touchCommandHolds(recipe);
  if (holds.length === 0) return records;

  return records.map((record) => {

    const own = new Map(holds
      .filter((one) => one.device === record.Device.Name)
      .map((one) => [touchCommandKey(one.command), one.holdMs]));
    if (own.size === 0 || record.DeviceFeatures === null) return record;

    const held = (actions: readonly FeatureAction[] | null | undefined): readonly FeatureAction[] | null | undefined => {

      if (actions === null || actions === undefined) return actions;

      return actions.map((action) => {

        const holdMs = own.get(touchCommandKey(action.IRCommandName ?? ''));

        return kindOf(action) === 'IRPressAction' && holdMs !== undefined ? { ...action, Duration: holdMs } : action;

      });

    };

    const features = record.DeviceFeatures.map((feature): DeviceFeature => {

      if (!FEATURES_READ.has(kindOf(feature))) return feature;

      const out: Record<string, unknown> = { ...feature };
      for (const field of FEATURE_LISTS) {
        if (field in out) out[field] = held(out[field] as readonly FeatureAction[] | null);
      }

      const entries = feature as { readonly Inputs?: readonly Input[] | null; readonly StateValues?: unknown };
      if (Array.isArray(entries.Inputs)) {
        out['Inputs'] = entries.Inputs.map((input) => ({ ...input, Actions: held(input.Actions) }));
      }
      if (Array.isArray(entries.StateValues)) {
        out['StateValues'] = (entries.StateValues as { readonly Actions?: readonly FeatureAction[] | null }[])
          .map((value) => ({ ...value, Actions: held(value.Actions) }));
      }

      return out as DeviceFeature;

    });

    return { ...record, DeviceFeatures: features };

  });

}

/** Every step of a device's own lists the engine reads, in no particular order. */
function listActions(record: DeviceWithFeatures): FeatureAction[] {

  const out: FeatureAction[] = [];

  for (const feature of record.DeviceFeatures ?? []) {

    if (!FEATURES_READ.has(kindOf(feature))) continue;

    const fields = feature as unknown as Record<string, unknown>;
    for (const field of FEATURE_LISTS) {
      if (Array.isArray(fields[field])) out.push(...(fields[field] as FeatureAction[]));
    }

    for (const entry of [fields['Inputs'], fields['StateValues']]) {
      if (!Array.isArray(entry)) continue;
      for (const one of entry as { readonly Actions?: unknown }[]) {
        if (Array.isArray(one.Actions)) out.push(...(one.Actions as FeatureAction[]));
      }
    }

  }

  return out;

}

/**
 * **Every place the build sends a device's command from that is not a step of the device's own lists**, in words, in
 * the order the setup holds them: each device's map, then each activity's, then each activity's steps and favourites.
 */
function sentElsewhere(setup: TouchSetup): SentElsewhere[] {

  const out: SentElsewhere[] = [];
  const add = (device: string, command: string, where: string): void => {
    out.push({ device, key: touchCommandKey(command), where });
  };

  for (const device of setup.devices) {
    const owner = `the device ${device.name}'s`;
    const pressOf = (press: SetupPress): OwnPress => (typeof press === 'string' ? { device: device.name, command: press } : press);
    const buttons = device.buttons.map((button) => ownButtonOf(button, pressOf));
    buttonSends(buttons, device.sequences ?? [], owner, add);
  }

  for (const activity of setup.activities) {

    const owner = `activity ${activity.name}'s`;
    const buttons: OwnButton[] = [
      ...(activity.buttons ?? []),
      ...Object.entries(activity.keys ?? {}).map(([key, one]) => ({
        key: key as NonNullable<OwnButton['key']>,
        press: { device: one.device, command: one.command },
        ...(one.longPress === undefined ? {} : { longPress: one.longPress }),
      })),
      ...(activity.entries ?? []).map((one) => ({ entry: one.label, press: { device: one.device, command: one.command } })),
    ];
    buttonSends(buttons, activity.sequences ?? [], owner, add);

    for (const [when, steps] of [['start', activity.enter], ['end', activity.leave]] as const) {
      for (const step of steps ?? []) stepSends(step, `${owner} steps at its ${when}`, add);
    }

    if (activity.tuningDefault === true) {
      const tuner = activity.devices.find((one) => one.roles.includes('ChannelChangingActivityRole'));
      if (tuner !== undefined) digitsOf(tuner.device, `the favourite channels of activity ${activity.name} send it as a digit`, add);
    }

  }

  return out;

}

/** A channel's digits as the engine sends them to `device`: each digit, a dot and a dash, by name, with no `Duration`. */
function digitsOf(
  device: string,
  where: string,
  add: (device: string, command: string, where: string) => void,
): void {
  for (const digit of DIGIT_NAMES) add(device, digit, where);
}

/** One step of an activity's start or end: a command sends it, a channel sends the digits, a pause nothing. */
function stepSends(
  step: OwnActivityStep,
  steps: string,
  add: (device: string, command: string, where: string) => void,
): void {

  if ('command' in step) add(step.device, step.command, `${steps} send it`);
  else if ('channel' in step) digitsOf(step.device, `a channel tuned among ${steps} sends it as a digit`, add);

}

/** A device's map button with every press made a press of the ordered form. */
function ownButtonOf(button: SetupButton, pressOf: (press: SetupPress) => OwnPress): OwnButton {

  const { press, longPress, doublePress, ...rest } = button;

  return {
    ...rest,
    press: pressOf(press),
    ...(longPress === undefined ? {} : { longPress: pressOf(longPress) }),
    ...(doublePress === undefined ? {} : { doublePress: pressOf(doublePress) }),
  };

}

/**
 * What a map's buttons send: each press, long press and double press of a key, a gesture or a screen entry that names a
 * command, and each command of a sequence a press runs, once per sequence; a client action sends nothing.
 */
function buttonSends(
  buttons: readonly OwnButton[],
  sequences: readonly OwnSequence[],
  owner: string,
  add: (device: string, command: string, where: string) => void,
): void {

  const run = new Set<string>();

  for (const button of buttons) {

    const name = button.key !== undefined ? `key ${button.key}`
      : button.gesture !== undefined ? `gesture ${button.gesture}`
        : `screen entry ${button.entry ?? ''}`;
    const presses = [
      [button.press, ''],
      [button.longPress, ', held,'],
      [button.doublePress, ', pressed twice,'],
    ] as const;

    for (const [press, how] of presses) {
      if (press === undefined) continue;
      if ('command' in press) add(press.device, press.command, `${owner} ${name}${how} sends it`);
      else if ('sequence' in press) run.add(press.sequence);
    }

  }

  for (const sequence of sequences) {
    if (!run.has(sequence.name)) continue;
    for (const step of sequence.steps) {
      if ('command' in step) add(step.device, step.command, `${owner} sequence ${sequence.name} sends it`);
    }
  }

}
