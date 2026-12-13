/**
 * A recipe's devices and activities put onto a donor by the composers: the steps every
 * family takes, whatever builds the rest. `assembleSetup` runs them on a Harmony 600, 650 or 700 before its
 * generators, and `composeSetup` runs them on a family no assembly builds whole yet, the Harmony One, followed
 * by the builders that family has for parts the donor carried, `Family.composedBuilders`. Cut out of
 * `assemble.ts` unchanged but for asking the family's choices where it read the four slot family's: the
 * activity keys and the delays.
 */
import {
  activityEntryLabel, activityKeyHolders, type BuildRefusal, channelEntryLabel, deviceEntryLabel, deviceNumbers, isChannelEntry, isSubscreenEntry, type Recipe, type RecipeActivity, type RecipeActivityStep, type RecipeChannelStep, type RecipeCommandStep, type RecipeDevice, type RecipeDeviceScreenItem, type RecipeScreenCommand, type RecipeScreenItem, type RecipeSending,
  type RecipeTarget, recipeTarget, recipeToBuild, removedCommands, sendingRangeRefusal, SENDING_VALUES, type StatedKey,
  statedKeys,
} from '../recipe/recipe.ts';
import {
  buildsActivitySteps,
  buildsChannelSteps,
  buildsPowerOrder,
  buildsSequences,
  familyOf,
  sendsOf,
} from '../families/registry.ts';
import { channelCommands, channelKey, channelRefusal, channelTuningOf, channelTuningRefusal, composeChannel } from './channels.ts';
import { NUMBER_SENDER_DIGITS } from '../container/tables.ts';
import { saveEdits } from '../edit/edit.ts';
import { coverage } from '../container/coverage.ts';
import { trailerAgrees } from '../edit/growth.ts';
import { roundTrip } from '../container/emit.ts';
import { ACTION_QUEUE_INSTRUCTIONS, assertQueueFits, QueueError } from '../container/queue.ts';
import type { BlendedSet } from '../drawing/blending.ts';
import { assertStateTableConsistent } from '../container/sections.ts';
import type {
  ActivityKeyEditor, ActivityStart, CommonChoices, ComposedDeviceNote, Family, ListBody, ScreenEntriesStated, SendShape, TimingRange,
} from '../families/family.ts';
import { parse, type Container } from '../container/gspm.ts';
import { layOutContainer, takeApart } from '../assembly/frame.ts';
import { composedIntoBody, loosen, placePieces } from '../assembly/placer.ts';
import {
  activities, devices, deviceVariables, infraredCodesPerList, SEND_INFRARED, DEVICE_QUANTITY,
} from '../inventory/inventory.ts';
import {
  type ComposeRow, type ComposeScreenRow, composeActivity, composeActivityMenuRow, keepDeviceOn,
  nextActivityValue, startsSwitchingOff,
} from '../compose/compose.ts';
import { subscreenRowsRefusal } from './menus.ts';
// From the module that imports nothing, since `AssemblyError` below extends it as this module loads.
import { ComposeError } from '../support/refusal.ts';
import { nameOfLabel } from './core.ts';
import { RECORD_SENDING_RANGES } from './infrared.ts';
import { type DrawnTextSources, drawnLetters, lettersRefusal } from './drawntexts.ts';
import { notBuilt } from '../support/contract.ts';
import {
  activityFromRoles, activityKeysFromRoles, activityScreenRows, type ActivityDevice,
} from '../compose/activityroles.ts';
import {
  cataloguePowerRefusal, cataloguePressRefusal, catalogueSendingRefusal, type CommandSending, drivingStated, composeCatalogueDevices, composeDonorDeviceInfrared, composeDonorDeviceInputs,
  type ComposedCatalogueDevice, type ComposedDonorInfrared, composedCommandList, learnedCodesOf,
  type CatalogueDeviceRequest, type CatalogueScreenEntry, type StatedDriving,
} from '../compose/composecatalogue.ts';
import { ArchiveError } from '../catalogue/archive.ts';
import {
  inputDelayRefusal,
  inputPlan,
  inputPlanWaits,
  inputTarget,
  steppedInputsRefusal,
  type ComposedInputs,
} from '../compose/inputs.ts';
import { alwaysSendRefusals } from '../compose/alwayssend.ts';
import type { DeviceDriving } from '../catalogue/driving.ts';
import type { CatalogueSource } from '../catalogue/catalogue.ts';
import {
  activityPauseGroups, composeSequence, composeSequenceSends, type ComposedSequence, PAUSE_TENTHS_MAX, sequencePauseGroups,
  sequenceQueuePeak, type SequenceStep,
} from '../compose/sequence.ts';

/**
 * A donor device whose infrared records were composed from the catalogue, `SetupParts.donorInfraredFromCatalogue`:
 * the setup's name for it and what `composeDonorDeviceInfrared` reports, each donor record and the composed one
 * its sends name now, with how the two differ.
 */
export type DonorInfrared = { readonly name: string } & Omit<ComposedDonorInfrared, 'bytes'>;

/**
 * A refusal, named so a caller can tell a setup the donor cannot serve from a bug. A build's refusal, `ComposeError`,
 * so an application that catches that one class catches this too, `support/refusal.ts`.
 */
export class AssemblyError extends ComposeError {}

export interface AssembleOptions {
  /** The container every part no generator builds is taken from: a Logitech compile, or a library. */
  readonly donor: Uint8Array;
  /** The build time to stamp, `YYYY-MM-DDTHH:MM:SS`; absent keeps the donor's. A write stamps again. */
  readonly builtAt?: string;
  /** False keeps the donor's placement of parked pieces and pictures instead of `placePieces`'. */
  readonly place?: boolean;
  /**
   * The device catalogue's archive, which composing a device needs, and naming a donor device's
   * input does, since an input's value is its place in the catalogue's list: `archiveAt` of a checkout on Node.
   */
  readonly archive?: CatalogueSource;
  /**
   * False leaves every activity's Help out on a donor of ours, and the Help with none running, Off's Help, with it,
   * `BuildSources.activityHelp`. A donor of Logitech's keeps
   * its own help either way, and a family whose assembly builds none never reads it. **`composeSetup` reads it the other
   * way round**: only true asks the family's builders for every activity's help, `ComposedBuildersOptions.activityHelp`,
   * since it composes onto Logitech's compiles too, which carry help of their own. The Harmony One's build from a
   * recipe, which composes onto a donor of ours, passes true unless its sources say false, so the help is built there
   * by default as on the Harmony 600, 650, 665 and 700.
   */
  readonly activityHelp?: boolean;
  /**
   * False leaves the remote's own delay fixing out on a donor of ours, `BuildSources.delayFixing`; so does
   * `activityHelp` false. A donor of Logitech's keeps its own.
   */
  readonly delayFixing?: boolean;
  /**
   * False leaves All Off's offer to fix a delay out on a donor of ours, and the counters a Yes in Help counts for it,
   * `BuildSources.fixOffer`; so do `activityHelp` and `delayFixing` false.
   */
  readonly fixOffer?: boolean;
}

/** One step of the assembly, for a caller that reports. */
export interface AssemblyStep {
  step: string;
  /** The container's length after the step. */
  bytes: number;
  detail?: string;
}

/** A device's name as base slot 0 spells it, with `_` for a space, read back as the setup writes it. */
const spoken = (name: string | undefined): string => (name ?? '').replaceAll('_', ' ');

/**
 * The family a setup is composed for and its choices as that family's composers take them: the working
 * screen an activity is given is the family's, the activity key a type of activity takes is in its choices
 * where its remotes have activity keys, and so are the delays a composed device starts with where its
 * devices carry delay variables. Nothing here asks which remote it is.
 */
export interface SetupParts {
  readonly family: Family<any>;
  readonly choices: CommonChoices;
  /**
   * True gives every device the donor holds the infrared records the catalogue composes for it, in place of the
   * donor's own, `composeDonorDeviceInfrared`: what `composeSetup` asks, whose
   * donor is Logitech's compile and whose result is to carry none of its infrared. The assembly does not ask it,
   * since its pinned results are composed onto Logitech's compiles of the same devices as they are.
   */
  readonly donorInfraredFromCatalogue?: boolean;
}

/**
 * **What the build asks the shared catalogue composer for one document device**, `composeCatalogueDevices`: the device
 * whole, its inputs included, with the person's tuning, codes held as pulses, own screen, stated driving, commands taken
 * away and always on, under its number in the document, `deviceNumbers`. `composeSetupParts` composes each device it
 * lacks from this, and the Harmony 600, 650, 665 and 700's count of the variables a build will use plans each from it,
 * `families/harmony-600-650-700/variablecount.ts`, so the two cannot ask for different devices.
 */
export function catalogueDeviceRequestOf(one: RecipeDevice, number: number): CatalogueDeviceRequest {

  const [manufacturer, model] = one.device.split('/');
  if (manufacturer === undefined || model === undefined) throw new AssemblyError(`${one.name}'s device is not <manufacturer>/<model>`);
  // A person's tuning of its commands, which the composer puts on every record built from each.
  const sending = commandSendingOf(one);
  // Its codes held as pulses, each the record of its command wherever it is sent.
  const learned = learnedCodesOf(one);
  // Its own screen as the person stated it, each entry a command of its own: one of another device's is
  // refused before anything is built, `VERSION_TWO`.
  // An entry opening a subscreen, carries the subscreen's entries, laid out alike.
  const screen = one.screen === undefined ? undefined : catalogueScreenOf(one, one.screen);
  // How the person states it is switched and moved between its inputs and states, over the catalogue's.
  const stated = statedDrivingOf(one);
  // The commands of its definition the person took away, which the composer leaves out whole.
  const removed = [...removedCommands(one)];
  return {
    manufacturer,
    model,
    label: one.name,
    number,
    full: true,
    inputs: true,
    ...(sending === undefined ? {} : { sending }),
    ...(learned === undefined ? {} : { learned }),
    ...(screen === undefined ? {} : { screen }),
    ...(stated === undefined ? {} : { stated }),
    ...(removed.length === 0 ? {} : { removed }),
    // A device the person keeps always on starts on and joins no list that switches devices off.
    ...(one.power?.alwaysOn === true ? { alwaysOn: true } : {}),
  };

}

/**
 * Steps 1 to 4 of the assembly, the setup's devices and activities put onto the donor by the composers:
 * the donor checked to hold nothing the setup does not, the devices it lacks composed from the catalogue,
 * keep on applied to its activities, and the activities it lacks composed. Shared by `assembleSetup` and
 * `composeSetup`, which differ in what runs after: the assembly builds every part a generator exists for,
 * and `composeSetup` keeps the donor's but for the parts its family's builders make, `Family.composedBuilders`,
 * which it tells of the devices composed, `devicesComposed`. `activityValues` is each of the setup's activities'
 * value in the setup's order, the donor's and the composed ones alike, which the assembly orders its activity menu by.
 */
export function composeSetupParts(
  donor: Container, setup: Recipe, target: RecipeTarget, options: AssembleOptions, parts: SetupParts,
  note: (step: string, detail?: string) => void,
): {
  container: Container; composed: { devices: string[]; activities: string[] }; keptOn: string[];
  devicesComposed: ComposedDeviceNote[]; donorInfrared: DonorInfrared[];
  activityValues: readonly number[];
} {
  let c = donor;
  // A field of version 2 no compiled family's build reads yet stops this route as every other, and an
  // activity switched off or with no device is left out as every build leaves it out, `recipeToBuild`.
  setup = recipeToBuild(setup, 'composeSetupParts', 'compiled');
  // 0. Favourite channels no composer here writes, refused for every family alike rather than built without them,
  //    `unwrittenFavourites`, the rule the toolkit's check lists them by.
  const favourites = unwrittenFavourites(setup)[0];
  if (favourites !== undefined) throw new AssemblyError(favourites.message);
  // 1. The donor holds nothing the setup does not, since no composer removes a device or an activity.
  //    A donor device is the setup's by the setup's name, or by `<manufacturer>_<model>`, the name the
  //    service's compiles of catalogue devices for this project carry; other owners' configurations name
  //    a device by manufacturer and type instead. It keeps the donor's label either way.
  const wantedDevices = new Set(setup.devices.map((one) => one.name));
  if (wantedDevices.size !== setup.devices.length) throw new AssemblyError('the setup names one device twice');
  const setupDeviceOf = (label: string | undefined): RecipeDevice | undefined =>
    setup.devices.find((one) => one.name === spoken(label) || one.device.replace('/', '_') === label);
  for (const one of devices(c)) {
    if (setupDeviceOf(one.name) === undefined) {
      throw new AssemblyError(`the donor holds a device called ${spoken(one.name)} that the setup does not, and no composer removes one`);
    }
  }
  const names = setup.activities.map((one) => one.name);
  if (new Set(names).size !== names.length) throw new AssemblyError('the setup names one activity twice');

  // The donor's activities by name, read once, off the donor, before any composer draws a screen. Every later step
  // asks this map rather than reading names again: the reader names an activity from the strings its screens draw,
  // `activityNames`, and once this build has drawn its own screens a name that is the end of another's can be read
  // as nobody's. An activity composed here is known by the value it is given instead, step 4.
  const donorActivities = new Map(activities(c).map((one) => [spoken(one.name), one.activity]));
  for (const name of donorActivities.keys()) {
    if (!names.includes(name)) {
      throw new AssemblyError(`the donor holds an activity called ${name} that the setup does not, and no composer removes one`);
    }
  }
  // The devices composed here, step 2, by their setup names.
  const composedDevices = new Map<string, ComposedCatalogueDevice>();
  /**
   * The donor's or a composed device's label for a setup device, once it is in the container. **A device composed with
   * no power to switch and no input has no variable to read its label off**, and on the Harmony One no device list row
   * names it until the family's builders have run, so a composed device is known by the label it was composed with.
   */
  const labelOf = (name: string): string | undefined =>
    devices(c).find((one) => setupDeviceOf(one.name)?.name === name)?.name
      ?? (composedDevices.has(name) ? nameOfLabel(name) : undefined);

  // 1a. The keys the recipe chooses otherwise, checked before anything is composed: a family that builds
  //     none refuses them, as does every choice no builder makes yet, rather than building a file whose key does
  //     something else than the recipe says. What each command's list is can only be said once its device is composed.
  const chosen = statedKeys(setup);
  if (chosen.length > 0) {
    checkStatedKeys(
      chosen,
      setup,
      parts.family,
      options.archive,
      labelOf,
      [...donorActivities.keys()],
    );
  }

  // 1a'. An activity's extra steps, checked before anything is composed: built where the family's start places
  //      them, `buildsActivitySteps`, each step a command, a pause, one of the activity's sequences where the family
  //      builds sequences too, or a channel where it builds a number sender, `buildsChannelSteps`, and only on an
  //      activity composed here, since the donor's is not composed and so takes no step.
  const stepping = setup.activities.filter((one) => (one.start ?? []).length > 0 || (one.end ?? []).length > 0);
  let unbuiltStep: string | undefined;
  for (const one of stepping) {
    if (!buildsActivitySteps(parts.family)) unbuiltStep ??= `the activity ${one.name}'s steps on ${parts.family.name}`;
    for (const when of ['start', 'end'] as const) {
      // A step tuning a channel or running a sequence where the family builds none, which the guard of version 2
      // stops first on every route here.
      const at = (one[when] ?? []).findIndex((step) => ('channel' in step && !buildsChannelSteps(parts.family))
        || ('sequence' in step && !buildsSequences(parts.family)));
      if (at >= 0) unbuiltStep ??= `the activity ${one.name}'s step ${at + 1} at its ${when}`;
    }
  }
  if (unbuiltStep !== undefined) notBuilt(`composeSetupParts for ${unbuiltStep}`);
  // A donor's activity keeps the donor's start, so the order it switches its devices on in is not composed either.
  const donorOrdered = setup.activities.find((one) => one.powerOrder !== undefined && donorActivities.has(one.name));
  if (donorOrdered !== undefined) {
    notBuilt(`composeSetupParts for the donor's activity ${donorOrdered.name}'s power order`);
  }
  const donorStepping = stepping.find((one) => donorActivities.has(one.name));
  if (donorStepping !== undefined) {
    throw new AssemblyError(`the activity ${donorStepping.name} states steps at its start or end, and it is the donor's `
      + 'activity, which is not composed here');
  }

  // 1b'. How a command is sent, is built on a device composed here, where every record of its commands is built
  //      with it; a donor's device keeps the donor's records, or is given the catalogue's matched to the donor's
  //      by their codes, so a tuning of one of its commands is not built rather than left out.
  for (const wanted of setup.devices) {
    const tuned = Object.entries(wanted.commands ?? {}).find((entry) => entry[1].sending !== undefined);
    if (tuned !== undefined && labelOf(wanted.name) !== undefined) {
      notBuilt(`composeSetupParts for the donor's device ${wanted.name}'s command ${tuned[0]}, tuned`);
    }
    // A code held as pulses likewise, since a donor's device keeps the donor's records.
    const held = Object.keys(learnedCodesOf(wanted) ?? {})[0];
    if (held !== undefined && labelOf(wanted.name) !== undefined) {
      notBuilt(`composeSetupParts for the donor's device ${wanted.name}'s command ${held}, a code held as pulses`);
    }
    // And a command taken away, since a donor's device keeps every record, key and page entry the donor gave it.
    const [takenAway] = removedCommands(wanted);
    if (takenAway !== undefined && labelOf(wanted.name) !== undefined) {
      notBuilt(`composeSetupParts for the donor's device ${wanted.name}'s command ${takenAway}, taken away`);
    }
    // And a device's own screen, which is laid out as the device is composed: a donor's keeps the donor's pages.
    if (wanted.screen !== undefined && labelOf(wanted.name) !== undefined) {
      notBuilt(`composeSetupParts for the donor's device ${wanted.name}'s screen`);
    }
    // And a person's power, inputs and states, and delays and repeat count, which are composed
    // with the device: a donor's keeps the donor's. So does its input sent every time, which is its states composed
    // otherwise.
    if (labelOf(wanted.name) !== undefined && (wanted.power !== undefined || wanted.inputs !== undefined || wanted.states !== undefined)) {
      notBuilt(`composeSetupParts for the donor's device ${wanted.name}'s power, inputs or states`);
    }
    if (labelOf(wanted.name) !== undefined && wanted.alwaysSendInput === true) {
      notBuilt(`composeSetupParts for the donor's device ${wanted.name}'s input sent every time`);
    }
    if (labelOf(wanted.name) !== undefined && wanted.timing !== undefined) {
      const counts = Object.keys(wanted.timing).every((one) => one === 'pressMinRepeats' || one === 'minRepeats');
      notBuilt(`composeSetupParts for the donor's device ${wanted.name}'s delays or repeat count`);
    }
  }

  // 1c. The donor's devices given the catalogue's infrared records, where the caller asks: before anything below
  //     reads a record, so the donor inputs' matching at 2b finds the composed ones.
  const donorInfrared: DonorInfrared[] = [];
  if (parts.donorInfraredFromCatalogue === true) {
    for (const wanted of setup.devices) {
      const label = labelOf(wanted.name);
      if (label === undefined) continue;
      if (options.archive === undefined) {
        throw new AssemblyError(`the donor holds ${wanted.name}, and composing its infrared needs the catalogue's archive`);
      }
      const [manufacturer, model] = wanted.device.split('/');
      let infrared: ComposedDonorInfrared;
      try {
        infrared = composeDonorDeviceInfrared(c, options.archive, { label, manufacturer: manufacturer ?? '', model: model ?? '' });
      } catch (error) {
        if (error instanceof ComposeError) throw new AssemblyError(`composing ${wanted.name}'s infrared: ${error.message}`);
        throw error;
      }
      c = parse(infrared.bytes);
      const { bytes: _, ...told } = infrared;
      donorInfrared.push({ name: wanted.name, ...told });
    }
    if (donorInfrared.length > 0) note('donor infrared composed', donorInfrared.map((one) => one.name).join(', '));
  }

  // 2. The setup's devices the donor lacks, from the catalogue, in the setup's order.
  const composed = { devices: [] as string[], activities: [] as string[] };
  const missingDevices = setup.devices.filter((one) => labelOf(one.name) === undefined);
  if (missingDevices.length > 0) {
    if (options.archive === undefined) {
      throw new AssemblyError(`the donor lacks ${missingDevices.map((one) => one.name).join(', ')}, and composing a device needs the catalogue's archive`);
    }
    // Each device's number in the document, which stays with it, so a family that keys anything by the device keys it
    // by a number no later device inherits, `deviceNumbers`.
    const numbers = deviceNumbers(setup);
    const numberOf = new Map(setup.devices.map((one, k) => [one, numbers[k]!]));
    const requests = missingDevices.map((one) => catalogueDeviceRequestOf(one, numberOf.get(one)!));
    let result;
    try {
      // The remote's own limit where its family states one, `Family.devicesAtMost`, and otherwise the model table's.
      const maxDevices = target.family.devicesAtMost ?? target.model.maxDevices;
      result = composeCatalogueDevices(
        c,
        options.archive,
        requests,
        {
          maxDevices,
          ...(parts.choices.delays === undefined ? {} : { delays: parts.choices.delays }),
        },
      );
    } catch (error) {
      if (error instanceof ComposeError) throw new AssemblyError(`composing ${missingDevices.map((one) => one.name).join(', ')}: ${error.message}`);
      throw error;
    }
    c = parse(result.bytes);
    result.devices.forEach((one, k) => composedDevices.set(missingDevices[k]!.name, one));
    composed.devices.push(...missingDevices.map((one) => one.name));
    note('devices composed', composed.devices.join(', '));
  }

  // 2b. The inputs of a donor device an activity puts on one, where the donor has no input variable for
  //     it: a Logitech compile with no activities writes none, and the Harmony One's donor is one.
  //     Only where the family matches a donor's sends, `SendShape.donorSendList`: the send and its quantity
  //     alone, the Harmony One's, which is what `composeDonorDeviceInputs` matches; the Harmony 600 family's
  //     donors are refused at step 4 as before.
  const donorInputs = new Map<string, ComposedInputs>();
  for (const wanted of setup.devices) {
    if (sendsOf(c).donorSendList === undefined || composedDevices.has(wanted.name)) continue;
    if (!setup.activities.some((a) => a.devices.some((d) => d.device === wanted.name && d.input !== undefined))) continue;
    const label = labelOf(wanted.name);
    if (label === undefined) continue;
    if (deviceVariables(c).some((one) => one.device === label && one.property === 'Input')) continue;
    if (options.archive === undefined) {
      throw new AssemblyError(`an activity puts ${wanted.name} on an input, and naming a donor device's input needs the catalogue's archive`);
    }
    const [manufacturer, model] = wanted.device.split('/');
    let inputs: ComposedInputs | undefined;
    try {
      inputs = composeDonorDeviceInputs(c, options.archive, { label, manufacturer: manufacturer ?? '', model: model ?? '' });
    } catch (error) {
      if (error instanceof ComposeError) throw new AssemblyError(`composing ${wanted.name}'s inputs: ${error.message}`);
      throw error;
    }
    if (inputs === undefined) continue;
    c = parse(inputs.bytes);
    donorInputs.set(wanted.name, inputs);
  }
  if (donorInputs.size > 0) note('donor inputs composed', [...donorInputs.keys()].join(', '));

  // 3. Keep on between activities, on the activities already there. A device with no
  //    power variable is always on. The activities composed below leave a kept on device on themselves.
  const keptOn: string[] = [];
  const present = [...donorActivities.keys()];
  /** The power variable of a setup device, by its label in the container. */
  const powerOf = (name: string): number | undefined => {
    const label = labelOf(name);
    return deviceVariables(c).find((one) => one.device === label && one.property === 'Power')?.index;
  };
  for (const wanted of setup.devices) {
    const power = powerOf(wanted.name);
    if (power === undefined || present.length === 0) continue;
    const off = new Set([...startsSwitchingOff(c, power).values()].flatMap((one) => [...one].map(spoken)));
    const unused = setup.activities.filter((one) => present.includes(one.name)
      && !one.devices.some((d) => d.device === wanted.name)).map((one) => one.name);
    if (wanted.poweredOnBetweenActivities === true) {
      if (off.size > 0) {
        c = parse(keepDeviceOn(c, power).bytes);
        keptOn.push(wanted.name);
      }
    } else if (unused.some((name) => !off.has(name))) {
      throw new AssemblyError(`the donor keeps ${wanted.name} on in ${unused.filter((name) => !off.has(name)).join(', ')}, `
        + 'which the setup does not ask for, and no composer puts a switch off back');
    }
  }
  if (keptOn.length > 0) note('kept on', keptOn.join(', '));

  /**
   * The list that sends a command of a device composed here: the composed command's list, by the rule its own device
   * mode binds it by, `composedCommandList`, checked against `at` to still send that device's codes and no other's,
   * since it was numbered when its device was composed. **The one derivation of where a command is** for whatever names
   * one by its device and its name: a key chosen to send it, and a step of a sequence. `where` says who names it.
   */
  const commandList = (device: string, command: string, at: Container, where: string): number => {
    const composedDevice = composedDevices.get(device);
    if (composedDevice === undefined) throw new AssemblyError(`${where} sends a command of ${device}, which is not composed here`);
    const list = composedCommandList(composedDevice, command);
    if (list === undefined) {
      throw new AssemblyError(composedDevice.leftOut.includes(command)
        ? `${where} sends ${command} of ${device}, whose code does not compose`
        : `${where} sends ${command}, which ${device} was not composed with`);
    }
    const group = groupOfDevice(at, labelOf(device), device, composedDevices);
    const sent = infraredCodesPerList(at).get(list) ?? [];
    if (sent.length === 0 || sent.some((code) => code.group !== group)) {
      throw new AssemblyError(`${where}: list ${list}, ${device}'s ${command}, no longer sends ${device}'s codes alone`);
    }
    return list;
  };

  /**
   * The list a chosen key runs, or undefined for a key chosen to do nothing: the command's list, `commandList`. A key
   * that runs a sequence is given its list by the activity's composer, which composes the sequence, and never asks this.
   */
  const listOfChoice = (one: StatedKey, at: Container): number | undefined => {
    const { action } = one.key;
    if ('nothing' in action) return undefined;
    if (!('device' in action)) throw new AssemblyError(`${one.where} runs a sequence, whose list its activity composes`);
    return commandList(action.device, action.command, at, one.where);
  };

  // 4. The setup's activities the donor lacks, in the setup's order: the start and the keypad from the
  //    roles, the inputs by their names, the working screen from the recipe, its
  //    sequences first, the menu row and the activity's own device list, `compose-activity.ts`'s route.
  //    Each activity's value is kept in the setup's order, the donor's as read off the donor and a composed one's as
  //    its composer chose it, so a later step finds the activity without reading its name back.
  const activityValues: number[] = [];
  for (const activity of setup.activities) {
    const held = donorActivities.get(activity.name);
    if (held !== undefined) {
      // The donor's activity keeps the donor's key: nothing here composes it, so nothing moves it onto another.
      if (activity.activityKey !== undefined) {
        throw new AssemblyError(`activity ${activity.name} is the donor's, which keeps the donor's activity key, and this route moves none`);
      }
      activityValues.push(held);
      continue;
    }

    try {
      const added = composeSetupActivity(
        c,
        setup,
        activity,
        options,
        parts,
        labelOf,
        powerOf,
        composedDevices,
        donorInputs,
        listOfChoice,
        commandList,
      );
      c = added.container;
      activityValues.push(added.activity);
    } catch (error) {
      if (error instanceof ComposeError || error instanceof AssemblyError) {
        throw new AssemblyError(`composing ${activity.name}: ${error.message}`);
      }
      throw error;
    }
    composed.activities.push(activity.name);
    note('activity composed', activity.name);
  }

  // 5. Device mode's keys the recipe chooses otherwise, after every activity: an activity's keypad map is built
  //    from its devices' own maps, and a device's map and an activity's are two maps authored apart, so a
  //    device's choice is no activity's; and after every device, since a device mode may send another device's command,
  //    the receiver's volume in the television's. The family rebinds the composed map, `RecipeKeyBuilder`.
  const deviceKeys = chosen.filter((one) => one.owner === 'device');
  for (const one of deviceKeys) {
    const builder = parts.family.recipeKeys as NonNullable<Family['recipeKeys']>;
    try {
      const group = groupOfDevice(c, labelOf(one.name), one.name, composedDevices);
      c = parse(builder.bindDeviceModeKey(c, group, one.key.key, listOfChoice(one, c)));
    } catch (error) {
      if (error instanceof ComposeError) throw new AssemblyError(`${one.where}: ${error.message}`);
      throw error;
    }
  }
  if (deviceKeys.length > 0) note('device mode keys chosen', deviceKeys.map((one) => one.where).join(', '));
  // The devices composed, as a builder on the composed path is told of them: each one's label read back off the
  // finished configuration, and the power type the catalogue stated, which the configuration does not say.
  const devicesComposed = composed.devices.map((name): ComposedDeviceNote => {
    const label = labelOf(name);
    if (label === undefined) throw new AssemblyError(`the composed device ${name} is not in the container`);
    // A device with no power has no power variable, so no help asks about it, and no power type is passed on.
    const type = composedDevices.get(name)?.power?.type;
    const power = type === 'none' ? undefined : type;
    // An always on device, whose power transitions the family takes out once its builders have read them, `withAlwaysOn`.
    const alwaysOn = power !== undefined && composedDevices.get(name)?.request.alwaysOn === true;
    return {
      name,
      label,
      ...(power === undefined ? {} : { power }),
      ...(alwaysOn ? { alwaysOn: true } : {}),
    };
  });
  return {
    container: c,
    composed,
    keptOn,
    devicesComposed,
    donorInfrared,
    activityValues,
  };
}

/**
 * **The favourite channels a family writes none of**, one refusal per device the recipe states them for, in the words
 * `composeSetupParts` refuses with: favourite channels are a recipe field Logitech's service is given and no composer
 * of a screen family writes, so a recipe stating some is refused rather than built without them, which would be a
 * configuration missing what its recipe asked for and saying nothing about it. The Harmony 300 and 350's build writes
 * them, and does not ask this. A device stated as having none, an empty list, is refused nothing. Only the person can
 * settle it, by taking the channels out or choosing a remote that takes them, so it is a refusal and no change makes it
 * for them.
 */
export function unwrittenFavourites(setup: Recipe): BuildRefusal[] {
  // A device stated as having none asks for nothing, so a document that keeps it builds here as one without it.
  return (setup.favourites ?? []).filter((one) => one.channels.length > 0).map((one): BuildRefusal => ({
    owner: { favourites: one.device },
    // Not offered on these remotes, by choice: a person puts channels on a page of their own, a subscreen, which they
    // draw the same way as Logitech's favourites page. So an application says "use a subscreen", not "not yet".
    code: 'not-on-this-model',
    message: `a ${setup.model.name} takes no favourite channels; put the channels on a page of their own, a subscreen, `
      + `and the document states some for ${one.device}`,
  }));
}

/**
 * **A device's own screen as the catalogue composer takes it**, `CatalogueScreenEntry`: each command by its name with the
 * label drawn for it, and each entry opening a subscreen of the device as that subscreen's entries. A subscreen named by no
 * subscreen of the device, or reached again from within itself, is refused, as `subscreenRefusals` lists it first.
 */
function catalogueScreenOf(
  device: RecipeDevice,
  items: readonly RecipeDeviceScreenItem[],
  opened: ReadonlySet<string> = new Set(),
): CatalogueScreenEntry[] {
  return items.map((entry): CatalogueScreenEntry => {
    if (!isSubscreenEntry(entry)) return { command: entry.command, ...(entry.label === undefined ? {} : { label: entry.label }) };
    const subscreen = device.subscreens?.find((one) => one.name === entry.subscreen);
    if (subscreen === undefined || opened.has(entry.subscreen)) {
      throw new AssemblyError(`device ${device.name}'s screen opens the subscreen ${entry.subscreen}, which no subscreen of the device is once`);
    }
    return {
      subscreen: entry.subscreen,
      screen: catalogueScreenOf(device, subscreen.screen, new Set([...opened, entry.subscreen])),
      ...(subscreen.colour === undefined ? {} : { colour: subscreen.colour }),
    };
  });
}

/** Whether two lists of `c` send the same codes in the same order, `infraredCodesPerList`. */
function sameSends(c: Container, one: number, other: number): boolean {
  const codes = infraredCodesPerList(c);
  return JSON.stringify(codes.get(one) ?? []) === JSON.stringify(codes.get(other) ?? []);
}

/**
 * What a screen family's build from a recipe refuses that only the person can settle about its letters and favourites:
 * the favourite channels it writes none of, `unwrittenFavourites`, and more letters beyond ASCII in the texts its screens
 * draw than a configuration spells, `lettersRefusal`, which `drawing` says how to find. The Harmony One's and the 600,
 * 650 and 700's, whose builds both run `composeSetupParts`. Their builds and `Family.buildRefusals` ask the two as steps
 * of one list, `screenRefusalSteps`, not through this; it stays for what `./build` offers. **An activity's
 * screen command its device's own screen does not show is no refusal**: the build runs the command's own list for it,
 * as Logitech's compiles hold such entries.
 */
export function screenFamilyRefusals(recipe: Recipe, drawing: DrawnTextSources): BuildRefusal[] {
  return [...lettersRefusal(recipe, drawing), ...unwrittenFavourites(recipe)];
}

/**
 * **What a build from a document refuses about a sequence it composes**, one refusal per sequence, in the words the
 * build refuses it with before anything is composed and `check` lists it with: a pause longer than one pause waits,
 * `PAUSE_TENTHS_MAX`, the limit the composer's `sequenceBody` refuses by, at the step; and a sequence too large for
 * the remote's action queue, `ACTION_QUEUE_INSTRUCTIONS`, by `sequenceQueuePeak`, the queue's model run over the lists
 * the composer makes, as the composer's rail `assertQueueFits` runs it. A sequence with a pause too long is not judged
 * against the queue as well, since the build stops at the pause. The Harmony One's and the 600, 650 and 700's, whose
 * builds compose a sequence through `composeSequence`; `sends` is the family's, `Family.sends`, and a family whose sends
 * compose no sequence is refused nothing here.
 *
 * **Which sequences**: those a build composes, each one a screen entry or an activity's key runs, once however many
 * run it; one of the activity's own that nothing runs is not composed and so not refused. Each activity
 * of `recipe` is judged, so a caller hands it the activities that take part, as every build and `check` do.
 *
 * **Why every device of the activity is paused**: a pause names the devices the activity's start switches on, each
 * with a power variable, and every device a build from a document composes has one, `composeDeviceFor`, so a pause is
 * one instruction per device of the activity, and one more for each device outside the activity a command of the
 * sequence sends to, which the build names after them so the pause holds it too, `sequencePauseGroups`; the queue's
 * model adds those itself from the steps. That is a build from a document's: composed onto one of Logitech's
 * compiles, a donor's device may have none, which is why this is asked by a family's `fromRecipe` and not by
 * `composeSetupParts`, where the composer's rail still judges.
 *
 * A step that names what the recipe does not hold is the reader's and the check's to say, and is counted as a command
 * like any other. Only the person can settle either refusal, by splitting the pause in two, or taking steps out or
 * putting the sequence on an activity with fewer devices, so each is listed and no change makes it for them.
 */
export function sequenceRefusals(recipe: Recipe, sends: SendShape): BuildRefusal[] {

  if (sends.sequenceSendLists === undefined) return [];

  const model = recipe.model.name;
  const deviceOf = new Map(recipe.devices.map((one, index) => [one.name, index]));
  const refused: BuildRefusal[] = [];

  for (const activity of recipe.activities) {

    // The names of the sequences the build composes, in the order it composes them: the screen's, then the keys'.
    const named = [
      ...(activity.screen ?? []).flatMap((item) => ('sequence' in item ? [item.sequence] : [])),
      ...statedKeys(recipe)
        .filter((one) => one.owner === 'activity' && one.name === activity.name)
        .flatMap((one) => ('sequence' in one.key.action ? [one.key.action.sequence] : [])),
    ];
    const pauseGroups = activity.devices.map((one) => deviceOf.get(one.device) ?? -1);

    for (const name of new Set(named)) {

      const steps = sequenceNamed(activity, name);
      if (steps === undefined) continue;

      const owner = { activity: activity.name, sequence: name };
      const long = steps.findIndex((step) => 'pause' in step && step.pause > PAUSE_TENTHS_MAX);
      if (long >= 0) {
        const tenths = (steps[long] as { readonly pause: number }).pause;
        refused.push({
          owner: { ...owner, step: long },
          code: 'over-limit',
          message: `activity ${activity.name}'s sequence ${name} pauses for ${tenths} tenths of a second at step ${long + 1}, `
            + `and one pause on a ${model} waits at most ${PAUSE_TENTHS_MAX} tenths, so a longer wait is two pauses`,
        });
        continue;
      }

      // Each command told apart by its device and its command, which is all the queue's model asks of it.
      const commands = new Map<string, number>();
      const counted = steps.map((step): SequenceStep => {
        if ('pause' in step) return { pause: step.pause };

        const key = `${step.device}\u0000${step.command}`;
        if (!commands.has(key)) commands.set(key, commands.size);

        return { send: { group: deviceOf.get(step.device) ?? -1, code: commands.get(key)! } };
      });
      const peak = sequenceQueuePeak(counted, pauseGroups, sends);
      if (peak === undefined || peak <= ACTION_QUEUE_INSTRUCTIONS) continue;

      // Whether a pause holds devices beyond the activity's, those the sequence sends to outside it, which the message
      // then names as costing one each too.
      const outside = sequencePauseGroups(pauseGroups, counted).length > pauseGroups.length;
      refused.push({
        owner,
        code: 'over-limit',
        message: `activity ${activity.name}'s sequence ${name} holds ${peak} instructions in a ${model}'s action queue at `
          + `once, which holds ${ACTION_QUEUE_INSTRUCTIONS}, so the remote would drop the rest: each pause takes one for `
          + `every device of the activity${outside ? ' and for every other device the sequence sends to' : ''}`,
      });

    }

  }

  return refused;

}

/**
 * An activity's start as its leave list's maker is handed it, for the queue's model before anything is built: the model
 * follows calls alone, so the variables and screens a leave list writes stand in as 0.
 */
const STAND_IN_SCREEN = {
  startupMode: 0,
  workingMode: 0,
  activity: 0,
  startVariable: 0,
  flagVariable: 0,
  set: 0,
} as const;

/**
 * **An activity key a document states that the model does not have**: a place past the family's activity keys,
 * counted from 0, `RecipeActivity.activityKey`. Asked by the build of a family that puts an activity on a given key and by
 * the toolkit's check through `Family.buildRefusals`, in the same words. Two activities stating one key never get here,
 * since the reader refuses them.
 */
export function activityKeyRefusals(recipe: Recipe, editor: Pick<ActivityKeyEditor, 'keys'>): BuildRefusal[] {

  const { keys } = editor;
  const named = keys.map((key, place) => `${place} ${key}`).join(', ');

  return recipe.activities.flatMap((activity): BuildRefusal[] => {
    const place = activity.activityKey;
    if (typeof place !== 'number' || place < keys.length) return [];
    return [{
      owner: { activity: activity.name },
      code: 'not-on-this-model',
      message: `activity ${activity.name} is on activity key ${place}, and a ${recipe.model.name} has ${keys.length}, `
        + `counted from 0: ${named}`,
    }];
  });

}

/**
 * **The activity key the build puts `activity` on**, by the name printed on it, or undefined for none: the one reading of
 * the document every build and the toolkit share, `activityKeyHolders`, over the family's keys and its choice by type.
 * Undefined on a family with no activity keys, whatever the choices say.
 */
function activityKeyOfActivity(setup: Recipe, activity: RecipeActivity, parts: SetupParts): string | undefined {

  const editor = parts.family.activityKeyEditor;
  if (editor === undefined) return undefined;

  const refused = activityKeyRefusals(setup, editor)[0];
  if (refused !== undefined) throw new AssemblyError(refused.message);

  const holders = activityKeyHolders(
    setup,
    editor.keys,
    parts.choices.activityKeys ?? {},
  );
  const place = holders.indexOf(activity.name);

  return place < 0 ? undefined : editor.keys[place];

}

/**
 * **What a build from a document refuses about an activity's extra steps**, one refusal per start or end, in the words
 * the build refuses it with before anything is composed and `check` lists it with: a pause longer than one pause
 * waits, `PAUSE_TENTHS_MAX`, the limit a sequence's pause has, since a step's pause is composed as one, at the step;
 * and steps too many for the remote's action queue, `ACTION_QUEUE_INSTRUCTIONS`, by `sequenceQueuePeak` over the lists
 * the composer makes, inside what the family's start puts around them, `ActivitySteps`: the start's steps with what the
 * start still has to run once it calls them, the devices it switches off among it, and the end's inside the leave list.
 * The composer's own rail, `assertQueueFits` over the activity it composed, judges the same lists after the build.
 *
 * **Which steps**: those a build composes, the commands, the pauses and the sequences run of each activity's start and
 * end, a sequence run as a call of a copy of its list, which the model follows into, `SequenceQueueOptions.called`; and
 * the channels tuned, each as a call of a list sending the commands the number sender queues for it, `channelCommands`,
 * with the device's channel tuning read off `catalogue`: the record queues every digit and the finish at once, as a
 * called list puts its calls in the queue at once, and the queue's own model does not follow the hand over to the
 * record. A start or an end holding a channel the build refuses, `channelStepRefusals`, is not judged, since that
 * refusal comes first. **Which devices a pause names, and which the start switches off**, as a build from a document composes
 * them: a pause names every device of the activity and every other device a step sends to, a sequence it runs and a
 * channel it tunes counting for the step, `sequencePauseGroups`, which the queue's model adds from the steps and the
 * lists they call; the start switches off every other device of the document but one kept on between activities, each
 * having a power variable, as `sequenceRefusals` says of a pause. `family` states its sends and its start, and a family
 * whose start places no extra step is refused nothing here, since the guard of version 2 stops its build first.
 *
 * Only the person can settle either, by splitting the pause in two or taking steps out, so each is listed and no change
 * makes it for them.
 */
export function activityStepRefusals(
  recipe: Recipe,
  family: { readonly sends: SendShape; readonly activityStart: ActivityStart },
  catalogue?: CatalogueSource,
): BuildRefusal[] {

  const placing = family.activityStart.steps;
  if (placing === undefined || family.sends.sequenceSendLists === undefined) return [];

  const model = recipe.model.name;
  const deviceOf = new Map(recipe.devices.map((one, index) => [one.name, index]));
  const refused: BuildRefusal[] = [];

  for (const activity of recipe.activities) {

    const pauseGroups = activity.devices.map((one) => deviceOf.get(one.device) ?? -1);
    const used = new Set(activity.devices.map((one) => one.device));
    // A device kept on between activities or always on is switched off by no start.
    const switchingOff = recipe.devices
      .filter((one) => !used.has(one.name) && one.poweredOnBetweenActivities !== true && one.power?.alwaysOn !== true)
      .length;

    for (const when of ['start', 'end'] as const) {

      const steps = activity[when] ?? [];
      // The channel tuning of each device a step tunes a channel through, and a channel the build refuses first.
      const tuningOf = (name: string) => {
        const device = recipe.devices.find((one) => one.name === name);
        return device === undefined ? undefined : channelTuningOf(device, catalogue);
      };
      const refusedChannel = steps.some((step) => 'channel' in step && (
        !deviceOf.has(step.device)
        || channelRefusal(step.channel, tuningOf(step.device)) !== undefined
        || channelTuningRefusal(tuningOf(step.device)) !== undefined));
      if (steps.length === 0 || refusedChannel) continue;
      const ownSteps = steps;

      const long = ownSteps.findIndex((step) => 'pause' in step && step.pause > PAUSE_TENTHS_MAX);
      if (long >= 0) {
        const tenths = (ownSteps[long] as { readonly pause: number }).pause;
        refused.push({
          owner: { activity: activity.name },
          code: 'over-limit',
          message: `activity ${activity.name} pauses for ${tenths} tenths of a second at step ${long + 1} at its ${when}, `
            + `and one pause on a ${model} waits at most ${PAUSE_TENTHS_MAX} tenths, so a longer wait is two pauses`,
        });
        continue;
      }

      // Each command told apart by its device and its name, which is all the queue's model asks of it, the same command
      // in a sequence a step runs and in a step of its own being one.
      const commands = new Map<string, number>();
      const countedCommand = (step: RecipeCommandStep): SequenceStep => {
        if ('pause' in step) return { pause: step.pause };

        const key = `${step.device}\u0000${step.command}`;
        if (!commands.has(key)) commands.set(key, commands.size);

        return { send: { group: deviceOf.get(step.device) ?? -1, code: commands.get(key)! } };
      };
      // A step running one of the activity's sequences is a call of a copy of its list, `called`: laid once per step
      // here where the composer calls one copy per sequence, which puts the same instructions in the queue at every
      // moment. The sequence's own pause too long is `sequenceRefusals`' to list.
      const called: SequenceStep[][] = [];
      const counted = ownSteps.map((step): SequenceStep => {
        // A channel, a call of the list of what the number sender queues for it, `channelCommands`.
        if ('channel' in step) {
          const commands = channelCommands(step.channel, tuningOf(step.device));
          called.push(commands.map((command) => countedCommand({ device: step.device, command })));
          return { call: called.length - 1 };
        }
        if (!('sequence' in step)) return countedCommand(step);

        const sequence = activity.sequences?.find((one) => one.name === step.sequence)?.steps ?? [];
        called.push(sequence.map(countedCommand));

        return { call: called.length - 1 };
      });
      // What surrounds the steps: under the start's list, the start's instructions still to run, each standing in as
      // one that calls nothing; around the end's, the leave list the family makes of them.
      const after = placing.afterStartSteps(switchingOff);
      const around = when === 'start'
        ? (body: ListBody): ListBody => [...body, ...Array.from({ length: after }, () => [0, 0] as const)]
        : (body: ListBody): ListBody => placing.end(STAND_IN_SCREEN, body);
      const peak = sequenceQueuePeak(
        counted,
        pauseGroups,
        family.sends,
        { around, called },
      );
      if (peak === undefined || peak <= ACTION_QUEUE_INSTRUCTIONS) continue;

      // Whether a pause of the steps holds devices beyond the activity's, those the steps send to outside it, a list a
      // step calls counting for that step, as the queue's model counts them; the message then names them too.
      const reached = counted.flatMap((step) => ('call' in step ? called[step.call] ?? [] : [step]));
      const outside = sequencePauseGroups(pauseGroups, reached).length > pauseGroups.length;
      refused.push({
        owner: { activity: activity.name },
        code: 'over-limit',
        message: `activity ${activity.name}'s steps at its ${when} hold ${peak} instructions in a ${model}'s action queue `
          + `at once, which holds ${ACTION_QUEUE_INSTRUCTIONS}, so the remote would drop the rest: each pause takes one `
          + `for every device of the activity${outside ? ' and for every other device the steps send to' : ''}`,
      });

    }

  }

  return refused;

}

/** A millisecond in the unit a block's durations are stored in, microseconds, `reference/config-format/infrared-records.md`. */
const MICROSECONDS_PER_MILLISECOND = 1000;

/** The values of `RecipeSending` that are times a block stores, each with the words a refusal names it by. */
const SENDING_TIMES: readonly (readonly ['leadInMs' | 'heldDelayMs' | 'heldPaceMs', string])[] = [
  ['leadInMs', 'a lead in'],
  ['heldDelayMs', 'a wait before a held key repeats'],
  ['heldPaceMs', 'a pace for a held key'],
];

/**
 * Why the times a command's sending states cannot be stored, or undefined where they can, the first refused: a block's
 * durations are whole microseconds, so each time has to be one, and anything finer, a time shorter than one microsecond
 * among it, is a time no word holds. Any whole number of microseconds is spelt, over as many words as it needs,
 * `compiledBlockWords`. Whether a wait or a pace is long enough for the code's frames is the composer's to say, since
 * only the code knows how long its frames are, `catalogueSendingRefusal`.
 */
function timeRefusal(sending: RecipeSending): string | undefined {
  for (const [value, what] of SENDING_TIMES) {
    const ms = sending[value];
    if (ms !== undefined && microsecondsOf(ms) === undefined) {
      return `${what} of ${ms} ms is finer than a remote stores a time: a thousandth of a millisecond is the smallest step`;
    }
  }

  return undefined;

}

/**
 * A time of `ms` milliseconds in whole microseconds, or undefined where it is none. A millisecond written with
 * decimals is a binary fraction, 12.345 times 1000 being a hair over 12345, so a product within a millionth of a whole
 * number is that number.
 */
function microsecondsOf(ms: number): number | undefined {
  const us = ms * MICROSECONDS_PER_MILLISECOND;
  const whole = Math.round(us);

  return Math.abs(us - whole) < 1e-6 ? whole : undefined;

}

/**
 * **A person's power, inputs, states and timing for a device**, as the composer of a catalogue device takes
 * them, `StatedDriving`: the document's `power` but for `alwaysOn`, which is no member of the catalogue's, its `inputs`,
 * its `states`, its `timing`, and whether its input is sent every time, `alwaysSendInput`, stated only where true.
 * Undefined where it states none of them. Read by the build of a family that states it builds them, `buildsStatedPower`
 * and `buildsStatedInputs`, the states with the inputs, since the one input plan composes both, each member of the
 * timing where `timingBuilt`, and the input sent every time where `buildsAlwaysSentInput`; every other build refuses a
 * document stating them first, `VERSION_TWO`.
 */
export function statedDrivingOf(device: RecipeDevice): StatedDriving | undefined {

  const { alwaysOn: _alwaysOn, ...power } = device.power ?? {};
  const hasPower = Object.keys(power).length > 0;

  const always = device.alwaysSendInput === true;

  if (!hasPower && device.inputs === undefined && device.states === undefined && device.timing === undefined && !always) {
    return undefined;
  }

  return {
    ...(hasPower ? { power } : {}),
    ...(device.inputs === undefined ? {} : { inputs: device.inputs }),
    ...(device.states === undefined ? {} : { states: device.states }),
    ...(device.timing === undefined ? {} : { timing: device.timing }),
    ...(always ? { alwaysSendInput: true } : {}),
  };

}

/** The words a refusal names each member of a device's timing a build writes by, `deviceTimingRefusals`. */
const TIMING_WORDS: Readonly<Record<string, string>> = {
  powerOnDelay: 'power on delay',
  interDeviceDelay: 'delay between devices',
  interKeyDelay: 'delay between commands',
  inputDelay: 'input delay',
  pressMinRepeats: 'repeat count',
};

/** The repeat counts among a device's timing; every other member a build writes is a delay in milliseconds. */
const TIMING_COUNTS: ReadonlySet<string> = new Set(['pressMinRepeats', 'minRepeats']);

/** Milliseconds in one tenth of a second, the unit every family's configuration stores a delay in. */
const MS_PER_TENTH = 100;

/**
 * **What a build from a document refuses about a device's delays and repeat count**, one refusal per
 * member, in the words the build refuses it with before anything is composed and `check` lists it with, for the members
 * `family` writes, `Family.buildsTiming`; a member it does not write is the guard's to refuse, `VERSION_TWO`:
 *
 * - a delay that is no whole number of tenths of a second, which is what every family's configuration stores;
 * - a delay or a count outside the family's range, `TimingRange`;
 * - a member a device with no power to switch keeps no place for, on its definition with the person's power, inputs
 *   and states over it, `TimingRange.withoutPower`: a build composes such a device with no power variable, so a
 *   member that goes only where its power goes would be built and never waited;
 * - an input delay above zero and below the delay between commands, with the catalogue's standing for a member not
 *   stated, `inputDelayRefusal`, where either is stated: no compile shows which an input's sends wait;
 * - a repeat count the composer would leave codes out at, `cataloguePressRefusal`: a family of the device's codes states
 *   another count.
 *
 * The last three are judged on `catalogue`'s definitions, and said nothing of where it is not given or does not hold the
 * device, since the build refuses on the missing source first. Only the person can settle any of them, by another value
 * or none.
 */
export function deviceTimingRefusals(
  recipe: Recipe,
  catalogue: CatalogueSource | undefined,
  family: Pick<Family, 'buildsTiming'>,
): BuildRefusal[] {

  const built: Readonly<Record<string, TimingRange | undefined>> = family.buildsTiming ?? {};
  const refused: BuildRefusal[] = [];

  for (const device of recipe.devices) {

    const timing: Readonly<Record<string, number | boolean | undefined>> = device.timing ?? {};
    const stated = Object.keys(timing).filter((one) => Object.hasOwn(built, one));
    if (stated.length === 0) continue;

    const say = (message: string): void => {
      refused.push({
        owner: { device: device.name },
        code: 'not-on-this-model',
        message,
      });
    };

    let inRange = true;
    for (const member of stated) {

      const range = built[member]!;
      const value = timing[member] as number;
      const words = `the device ${device.name}'s ${TIMING_WORDS[member] ?? member}`;

      if (TIMING_COUNTS.has(member)) {
        if (value < range.least || (range.most !== undefined && value > range.most)) {
          inRange = false;
          say(`${words} of ${value} is not ${spanOf(range, '')}, which is what a ${recipe.model.name} takes`);
        }
        continue;
      }

      if (value % MS_PER_TENTH !== 0) {
        inRange = false;
        say(`${words} of ${value} ms is not a whole number of tenths of a second, which is what a ${recipe.model.name} stores`);
        continue;
      }

      const tenths = value / MS_PER_TENTH;
      if (tenths < range.least || (range.most !== undefined && tenths > range.most)) {
        inRange = false;
        say(`${words} of ${value} ms is not ${spanOf(range, ' ms', MS_PER_TENTH)}, which is what a ${recipe.model.name} takes`);
      }

    }

    // What is judged on the catalogue's definition, once every value stated is one the family takes.
    const at = device.device.indexOf('/');
    if (!inRange || catalogue === undefined || at <= 0) continue;
    const entry = { manufacturer: device.device.slice(0, at), model: device.device.slice(at + 1) };
    const own = { timing: Object.fromEntries(stated.map((one) => [one, timing[one]])) };

    // A member a device with no power to switch keeps no place for, said alone, since it is the one to take out first.
    let driving: DeviceDriving | undefined;
    try {
      driving = drivingStated(catalogue.driving(entry.manufacturer, entry.model), statedDrivingOf(device));
    } catch (error) {
      if (!(error instanceof ArchiveError || error instanceof ComposeError)) throw error;
    }

    const placeless = driving === undefined ? [] : placelessMembers(driving, stated, built);
    for (const one of placeless) {
      const words = `the device ${device.name}'s ${TIMING_WORDS[one.member] ?? one.member}`;
      const why = one.inputs
        ? 'the device has no power to switch and no code its inputs or states send waits it'
        : 'the device has no power to switch';
      say(`${words} has no place on a ${recipe.model.name}, since ${why}`);
    }

    if (placeless.length > 0) continue;

    if (stated.includes('inputDelay') || stated.includes('interKeyDelay')) {
      let between: string | undefined;
      try {
        between = inputDelayRefusal(drivingStated(catalogue.driving(entry.manufacturer, entry.model), own).timing);
      } catch (error) {
        if (!(error instanceof ArchiveError || error instanceof ComposeError)) throw error;
      }
      if (between !== undefined) say(`the device ${device.name}'s delays cannot be built as stated: ${between}`);
    }

    if (stated.includes('pressMinRepeats')) {
      const why = cataloguePressRefusal(catalogue, entry, own);
      if (why !== undefined) say(`the device ${device.name}'s repeat count of ${timing['pressMinRepeats']} cannot be built: ${why}`);
    }

  }

  return refused;

}

/**
 * **The members stated that a device with no power to switch keeps no place for**, by the catalogue's member name, as
 * the family's `TimingRange.withoutPower` says of each, or none where the device has power: a power type of none or none stated, which the
 * composer builds with no power variable, `catalogueDevicePower`. A member that goes only into what the device's inputs
 * and states send has no place where none of their sends waits it, `inputPlanWaits`, and is said nothing of where the
 * inputs cannot be planned, since the build refuses on them first. `inputs` says which kind of place was missing.
 */
function placelessMembers(
  driving: DeviceDriving,
  stated: readonly string[],
  built: Readonly<Record<string, TimingRange | undefined>>,
): { readonly member: string; readonly inputs: boolean }[] {

  const powered = driving.power !== undefined && driving.power.type !== 'none';
  if (powered) return [];

  let waits: { readonly key: boolean; readonly input: boolean } | undefined;
  const waited = (member: string): boolean | undefined => {

    if (waits === undefined) {
      try {
        // Planned as every compiled family's build plans the inputs, a send held for a time among them.
        waits = inputPlanWaits(inputPlan(driving, { heldSends: true }), driving.timing);
      } catch (error) {
        if (!(error instanceof ComposeError)) throw error;
        return undefined;
      }
    }

    if (member === 'interKeyDelay') return waits.key;
    if (member === 'inputDelay') return waits.input;

    return false;

  };

  return stated.flatMap((member): { readonly member: string; readonly inputs: boolean }[] => {

    const where = built[member]?.withoutPower;
    const nowhere = where === 'nowhere';
    const inputs = where === 'inputs' && waited(member) === false;

    return nowhere || inputs ? [{ member, inputs }] : [];

  });

}

/** A range in words, its ends multiplied by `scale` into the unit a person states: `100 to 25500 ms`, `from 1`. */
function spanOf(range: TimingRange, unit: string, scale = 1): string {
  return range.most === undefined
    ? `from ${range.least * scale}${unit}`
    : `${range.least * scale} to ${range.most * scale}${unit}`;
}

/**
 * **A device's tuning of how its commands are sent as the composer takes it**, `CommandSending` by the catalogue's
 * name of the command, from the document's `RecipeSending`: the count and the hold as they are, the lead in, the held
 * key's wait and its pace in the microseconds a block stores. Undefined where the device tunes nothing. A value the
 * model's family does not build never gets here, since every build's guard refuses a document stating it first,
 * `VERSION_TWO`; a time no word can hold is refused here in the words the check lists it with,
 * `commandSendingRefusals`, which a build asks before this.
 */
export function commandSendingOf(device: RecipeDevice): Readonly<Record<string, CommandSending>> | undefined {

  const tuned = Object
    .entries(device.commands ?? {})
    .filter((entry) => entry[1].sending !== undefined);
  if (tuned.length === 0) return undefined;

  const out: Record<string, CommandSending> = {};
  for (const [name, command] of tuned) {
    const sending = command.sending!;
    const why = timeRefusal(sending);
    if (why !== undefined) throw new ComposeError(`the device ${device.name}'s command ${name} cannot be sent as stated: ${why}`);
    out[name] = {
      ...(sending.copies === undefined ? {} : { copies: sending.copies }),
      ...(sending.holdMs === undefined ? {} : { holdMs: sending.holdMs }),
      ...(sending.leadInMs === undefined ? {} : { leadInUs: microsecondsOf(sending.leadInMs)! }),
      ...(sending.heldDelayMs === undefined ? {} : { heldDelayUs: microsecondsOf(sending.heldDelayMs)! }),
      ...(sending.heldPaceMs === undefined ? {} : { heldPaceUs: microsecondsOf(sending.heldPaceMs)! }),
    };
  }

  return out;

}

/**
 * **What a build from a document refuses about how a command is sent**, one refusal per command, in the words the build
 * refuses it with before anything is composed and `check` lists it with, for the values `family` builds,
 * `Family.buildsSending`; a value it does not build is the guard's to refuse, `VERSION_TWO`:
 *
 * - a lead in, a held key's wait or its pace that no word can hold, a part of a microsecond, `timeRefusal`;
 * - a value the composer cannot build on that command's code, by the composer's own derivation,
 *   `catalogueSendingRefusal`: a count the code's definition and the row's block disagree about, a hold shorter than one
 *   press or on a family with no stated segment lengths, a held key's wait or pace on a command whose record does not
 *   repeat, a command held for a time among them, or not longer than the frames it is counted over, and a command the
 *   device does not have or cannot send;
 * - a lead in on a command a sequence or an activity's own steps send, where the family's sequences send a command as
 *   its one block copy, `SendShape.sequenceRecords`, the Harmony 600, 650 and 700's: a copy is the record's first block
 *   less its opening silence, so the lead in would not reach that send. Only that command is refused, a
 *   step naming its command; the same command sent by a key or a screen entry would carry it, but a value holds
 *   wherever the command is sent or the document is not built as stated.
 *
 * Says nothing of a device it cannot read, one `catalogue` does not hold or one with no catalogue at all, since the
 * build refuses on the missing source first. Only the person can settle any of them, by another value or none.
 * `family` is what the family states, the values it builds and its sends, handed over by its own `fromRecipe` and its
 * `buildRefusals` alike, so the two ask one statement.
 */
export function commandSendingRefusals(
  recipe: Recipe,
  catalogue: CatalogueSource | undefined,
  family: Pick<Family, 'buildsSending' | 'sends'>,
): BuildRefusal[] {

  const refused: BuildRefusal[] = [];

  for (const device of recipe.devices) {
    for (const [name, command] of Object.entries(device.commands ?? {})) {

      const sending = command.sending;
      if (sending === undefined) continue;
      // Only what the family builds; a value it does not is listed by the guard, as not built.
      const built: RecipeSending = Object.fromEntries(SENDING_VALUES
        .filter((one) => sending[one] !== undefined && (family.buildsSending ?? []).includes(one))
        .map((one) => [one, sending[one]]));
      if (Object.keys(built).length === 0) continue;

      // At the command and not at its device, so an application shows the problem beside the one command tuned.
      const say = (why: string, code: BuildRefusal['code']): void => {
        refused.push({
          owner: {
            device: device.name,
            command: name,
          },
          code,
          message: `the device ${device.name}'s command ${name} cannot be sent as stated: ${why}`,
        });
      };

      // Outside what a record this composer builds holds at all, `RECORD_SENDING_RANGES`, in the words a change of
      // the document refuses it with, so a document that came from elsewhere is told the range too and not how many
      // bytes its record would have been.
      const range = sendingRangeRefusal(built, (value) => RECORD_SENDING_RANGES[value], recipe.model.name);
      if (range !== undefined) {
        say(range, 'invalid');
        continue;
      }

      const time = timeRefusal(built);
      if (time !== undefined) {
        say(time, 'invalid');
        continue;
      }

      const why = sendingOnTheCode(device, name, built, catalogue);
      if (why !== undefined) {
        say(why, 'invalid');
        continue;
      }

      if (built.leadInMs !== undefined && family.sends.sequenceRecords === 'copy') {
        const sequence = sequenceSending(recipe, device.name, name);
        if (sequence !== undefined) {
          say(`${sequence} on a ${recipe.model.name}, which sends a command in a sequence or an activity's steps as a copy of its code `
            + `with no silence in front, so its lead in of ${built.leadInMs} ms would not be sent there`, 'not-on-this-model');
        }
      }

    }
  }

  return refused;

}

/**
 * **What a build from a document refuses about how a device is switched on and off**, one refusal per device, in the
 * words the composer refuses it with, `cataloguePowerRefusal`: a power no compile here shows composed, `none` among
 * them, the power of a device the configuration switches neither on nor off and a takeover keeps on its own codes, and
 * a catalogue device stating none or `unknown`. The Harmony One's, the 600, 650 and 700's and the 300 and 350's, whose
 * builds compose every device with a power variable through `catalogueDevicePower`, so a document refused here is one
 * their build refuses, and `check` lists it first.
 *
 * Says nothing of a device it cannot read, one `catalogue` does not hold or one with no catalogue at all, since the
 * build refuses on the missing source first. A person settles it by stating the device's power, or by choosing another
 * device.
 */
export function devicePowerRefusals(recipe: Recipe, catalogue: CatalogueSource | undefined): BuildRefusal[] {

  if (catalogue === undefined) return [];

  return recipe.devices.flatMap((device): BuildRefusal[] => {

    const at = device.device.indexOf('/');
    if (at <= 0) return [];
    // A delay of a person's that is no whole number of tenths is said by the check of the delays, in its own words,
    // `deviceTimingRefusals`, and not again here as though it were the catalogue's.
    if (Object.entries(device.timing ?? {}).some(([member, value]) => !TIMING_COUNTS.has(member) && typeof value === 'number' && value % MS_PER_TENTH !== 0)) {
      return [];
    }

    const learned = learnedCodesOf(device);
    const why = cataloguePowerRefusal(
      catalogue,
      { manufacturer: device.device.slice(0, at), model: device.device.slice(at + 1) },
      learned,
      statedDrivingOf(device),
    );

    return why === undefined ? [] : [{
      owner: { device: device.name },
      code: 'not-on-this-model',
      message: `the device ${device.name} cannot be switched as stated: ${why}`,
    }];

  });

}

/**
 * **What a build from a document refuses about a device whose input is sent every time**, `RecipeDevice.alwaysSendInput`,
 * one refusal per input an activity puts it on that cannot be sent so, `alwaysSendRefusals`: one reached by stepping or
 * by holding a key, and the device's only input. Judged on `catalogue`'s definition with the person's power, inputs and
 * states over it, as the composer reads it, and said nothing of a device it cannot read, which the build refuses on the
 * missing source first. The Harmony One's, the 600, 650 and 700's and the 300 and 350's, whose builds read the setting,
 * `buildsAlwaysSentInput`; each asks it before anything is composed, so a document refused here is one their build
 * refuses, and `check` lists it first.
 */
export function alwaysSentInputRefusals(recipe: Recipe, catalogue: CatalogueSource | undefined): BuildRefusal[] {

  if (catalogue === undefined) return [];

  return alwaysSendRefusals(recipe, (device) => statedCatalogueDriving(catalogue, device));

}

/**
 * **What a build from a document refuses about a device whose inputs both step and state commands**, one refusal per
 * device, in the words the input plan refuses it with, `steppedInputsRefusal`: a catalogue entry whose inputs are moved
 * through with one command, of which the person gave one input a command of its own, a code taught off the original
 * remote among them. Judged as `alwaysSentInputRefusals` judges, on `catalogue`'s definition with the person's driving
 * over it, and said nothing of a device it cannot read. The Harmony One's and the 600, 650 and 700's, whose builds plan
 * every device's inputs through `inputPlan`, so a document refused here is one their build refuses, and `check` lists
 * it where the person can settle it: the input's command taken away again, or the device's inputs stated as a list of
 * commands with no stepping.
 */
export function steppedInputRefusals(recipe: Recipe, catalogue: CatalogueSource | undefined): BuildRefusal[] {

  if (catalogue === undefined) return [];

  return recipe.devices.flatMap((device): BuildRefusal[] => {

    const driving = statedCatalogueDriving(catalogue, device);
    const why = driving === undefined ? undefined : steppedInputsRefusal(driving);

    return why === undefined ? [] : [{
      owner: { device: device.name },
      code: 'invalid',
      message: `the device ${device.name}'s inputs cannot be built: ${why}`,
    }];

  });

}

/**
 * A device's definition in `catalogue` with the person's power, inputs and states over it, as the composer reads it,
 * or undefined where the catalogue cannot read it, which the build refuses on the missing source first.
 */
function statedCatalogueDriving(catalogue: CatalogueSource, device: RecipeDevice): DeviceDriving | undefined {

  const at = device.device.indexOf('/');
  if (at <= 0) return undefined;

  try {
    return drivingStated(catalogue.driving(device.device.slice(0, at), device.device.slice(at + 1)), statedDrivingOf(device));
  } catch (error) {
    if (error instanceof ArchiveError) return undefined;
    throw error;
  }

}

/**
 * The composer's judgement of a tuning on the device's code, `catalogueSendingRefusal`, or undefined where it builds or
 * where the device cannot be read, which the build refuses on first.
 */
function sendingOnTheCode(
  device: RecipeDevice,
  name: string,
  built: RecipeSending,
  catalogue: CatalogueSource | undefined,
): string | undefined {

  const at = device.device.indexOf('/');
  if (catalogue === undefined || at <= 0) return undefined;

  const composed = commandSendingOf({ ...device, commands: { [name]: { sending: built } } })?.[name];
  if (composed === undefined) return undefined;
  // With the person's driving over the catalogue's, as the composition builds the command.
  const stated = statedDrivingOf(device);
  try {
    return catalogueSendingRefusal(catalogue, {
      manufacturer: device.device.slice(0, at),
      model: device.device.slice(at + 1),
      ...(stated === undefined ? {} : { stated }),
    }, name, composed);
  } catch (error) {
    if (error instanceof ArchiveError) return undefined;
    throw error;
  }

}

/**
 * **The first place a build sends the device's command as a sequence's step**, in words, or undefined: the sequences
 * each screen entry and each activity's key runs, `sequenceNamed`, and each activity's own steps at its start and at
 * its end, a command step or a sequence the step runs, since the composer builds those as a sequence's steps,
 * `composeSetupActivity`. A step names its device's command by name, `RecipeCommandStep`, so only that command is
 * meant; a channel step tunes through the number sender and is not composed by any family that sends a copy.
 */
function sequenceSending(recipe: Recipe, device: string, command: string): string | undefined {

  const sends = (steps: readonly RecipeActivityStep[]): boolean => steps
    .some((step) => 'command' in step && step.device === device && step.command === command);

  for (const activity of recipe.activities) {

    const named = [
      ...(activity.screen ?? []).flatMap((item) => ('sequence' in item ? [item.sequence] : [])),
      ...statedKeys(recipe)
        .filter((one) => one.owner === 'activity' && one.name === activity.name)
        .flatMap((one) => ('sequence' in one.key.action ? [one.key.action.sequence] : [])),
    ];
    for (const name of new Set(named)) {
      if (sends(sequenceNamed(activity, name) ?? [])) return `activity ${activity.name}'s sequence ${name} sends it`;
    }

    for (const when of ['start', 'end'] as const) {
      const steps = activity[when] ?? [];
      if (sends(steps)) return `activity ${activity.name}'s steps at its ${when} send it`;
      const run = steps.flatMap((step) => ('sequence' in step ? [step.sequence] : []));
      for (const name of new Set(run)) {
        if (sends(sequenceNamed(activity, name) ?? [])) {
          return `activity ${activity.name}'s sequence ${name}, which its steps at its ${when} run, sends it`;
        }
      }
    }

  }

  return undefined;

}

/**
 * The keys a recipe chooses otherwise, checked before anything is composed, step 1a of `composeSetupParts`: refused by
 * name where the family builds none, `Family.recipeKeys`, and where a choice is one no builder makes yet, a held or a
 * double press, or a sequence on a key where the family builds no sequence, `buildsSequences`; where the key is named
 * by a word the family's maps bind no key of; where a sequence is not one of the activity's, by its name in either
 * form, or is put on a device's key, since a device has no sequences; where the command is of a device the recipe
 * does not hold, of a device the donor holds, whose commands nothing here names, or one the device's definition does
 * not have; and where the activity is the donor's, which is not composed here and so takes no choice.
 */
function checkStatedKeys(
  chosen: readonly StatedKey[], setup: Recipe, family: Family<any>, archive: CatalogueSource | undefined,
  labelOf: (name: string) => string | undefined, donorActivities: readonly string[],
): void {
  const builder = family.recipeKeys;
  if (builder === undefined) {
    // Not built rather than refused: the family builds no key choice yet, for an activity's key or a device's.
    const first = chosen[0] as StatedKey;
    notBuilt(`composeSetupParts for ${first.where} on ${family.name}`);
  }
  for (const one of chosen) {
    const { key, where } = one;
    // A held press and a double press alike: built as a short press, either would give a key that does something
    // else than the recipe says.
    // `where` names the press already, `, held` or `, double`.
    if (key.press === 'held') notBuilt(`composeSetupParts for ${where}`);
    if (key.press === 'double') notBuilt(`composeSetupParts for ${where}`);
    if ('sequence' in key.action) {
      const { sequence } = key.action;
      if (!buildsSequences(family)) notBuilt(`composeSetupParts for ${where}, running the sequence ${sequence}`);
      if (one.owner === 'device') throw new AssemblyError(`${where} runs the sequence ${sequence}, and a device has no sequences`);
      const activity = setup.activities.find((each) => each.name === one.name);
      if (activity === undefined || sequenceNamed(activity, sequence) === undefined) {
        throw new AssemblyError(`${where} runs the sequence ${sequence}, which is not one of the activity's`);
      }
    }
    if (!builder.keys.includes(key.key)) throw new AssemblyError(`${where}: ${key.key} is no key ${family.name}'s maps bind`);
    if (one.owner === 'activity' && donorActivities.includes(one.name)) {
      throw new AssemblyError(`${where}: ${one.name} is the donor's activity, which is not composed here`);
    }
    if (!('device' in key.action)) continue;
    const { device, command } = key.action;
    const wanted = setup.devices.find((each) => each.name === device);
    if (wanted === undefined) throw new AssemblyError(`${where} sends a command of ${device}, which is no device of the recipe`);
    if (labelOf(device) !== undefined) throw new AssemblyError(`${where} sends a command of ${device}, the donor's device, whose commands nothing here names`);
    if (archive === undefined) throw new AssemblyError(`${where} sends a command of ${device}, and naming its commands needs the catalogue's archive`);
    const [slug, file] = wanted.device.split('/');
    const codeset = archive.device(slug ?? '', file ?? '').codeset;
    // The device's codes held as pulses are commands of it as the definition's are, and a key may send one.
    const names = [
      ...(codeset === undefined || codeset === null ? [] : archive.commands(codeset).map((each) => each.name)),
      ...Object.keys(learnedCodesOf(wanted) ?? {}),
    ];
    if (!names.includes(command)) throw new AssemblyError(`${where} sends ${command}, which ${device}'s definition does not have`);
  }
}

/**
 * The group of the device a setup names, through its label in the container, or for a device composed here that the
 * configuration does not name, one with no power to switch and no input, the group it was composed into.
 */
function groupOfDevice(
  c: Container,
  label: string | undefined,
  name: string,
  composed?: ReadonlyMap<string, ComposedCatalogueDevice>,
): number {
  const group = (label === undefined ? undefined : devices(c).find((one) => one.name === label)?.group)
    ?? composed?.get(name)?.device.group;
  if (group === undefined) throw new AssemblyError(`the setup's device ${name} is not in the container`);
  return group;
}

/** The list that sends a device's command, by the device's name and the command's, `commandList` in `composeSetupParts`. */
type CommandList = (device: string, command: string, at: Container, where: string) => number;

/** An activity's extra step running one of its own sequences by its name, `RecipeActivityStep`. */
type RunsSequence = { readonly sequence: string };

/** Any of an activity's extra steps the composer builds, `RecipeActivityStep`, as composeSetupActivity names them. */
type OwnStep = RecipeCommandStep | RunsSequence | RecipeChannelStep;

/**
 * The steps of the activity's own sequence named `name`, `RecipeActivity.sequences`, whose steps name commands; or
 * undefined where it has none of that name.
 */
function sequenceNamed(activity: RecipeActivity, name: string): readonly RecipeCommandStep[] | undefined {
  return activity.sequences?.find((one) => one.name === name)?.steps;
}

/**
 * One activity of the setup composed onto `c`, the route `compose-activity.ts` takes: the start's writes and the keypad
 * from the roles, `activityFromRoles`, with each input written by its place in the catalogue's list of the device's
 * inputs, which is how the composer numbers a composed device's and how Logitech's compiler numbers its own; the
 * devices the setup keeps on between activities get no write of 0; the working screen from the recipe, a sequence
 * composed first as `composeSequence` composes one; a sequence each of its keys runs composed after the screen's; then
 * the menu row, the activity's own device list, and its activity key, the one the document states or its type's.
 * Returns the configuration with the activity in it, and the activity's value, the number the remote keeps for the
 * running activity, which identifies it everywhere else in the configuration.
 */
function composeSetupActivity(
  c: Container, setup: Recipe, activity: RecipeActivity, options: AssembleOptions, parts: SetupParts,
  labelOf: (name: string) => string | undefined, powerOf: (name: string) => number | undefined,
  composedDevices: ReadonlyMap<string, ComposedCatalogueDevice>, donorInputs: ReadonlyMap<string, ComposedInputs>,
  listOfChoice: (one: StatedKey, at: Container) => number | undefined,
  commandList: CommandList,
): { container: Container; activity: number } {
  // A family whose remotes have activity keys knows which a type takes; the Harmony One has none.
  if (parts.choices.activityKeys !== undefined && !(activity.type in parts.choices.activityKeys)) {
    throw new AssemblyError(`${activity.name}'s type ${activity.type} is not one this assembly knows`);
  }
  // The devices in the order the start switches them on, and so writes their inputs in: the document's power order
  // where it states one, `Family.buildsPowerOrder`, and the order the activity lists them otherwise. The pauses of its
  // steps and of its sequences follow it too, as they follow the start's order without one.
  const ordered = activity.powerOrder === undefined
    ? activity.devices
    : activity.powerOrder.map((name) => {
      const used = activity.devices.find((one) => one.device === name);
      if (used === undefined) throw new AssemblyError(`${activity.name}'s power order names ${name}, which the activity does not use`);
      return used;
    });
  if (activity.powerOrder !== undefined && !buildsPowerOrder(parts.family)) {
    notBuilt(`composeSetupActivity for the activity ${activity.name}'s power order on ${parts.family.name}`);
  }
  const listed: ActivityDevice[] = ordered.map((one) => {
    const label = labelOf(one.device);
    const group = groupOfDevice(c, label, one.device, composedDevices);
    if (one.input === undefined) return { group, roles: one.roles };
    const setupDevice = setup.devices.find((each) => each.name === one.device);
    const own = composedDevices.get(one.device)?.inputs ?? donorInputs.get(one.device);
    let names: readonly string[] | undefined;
    if (own !== undefined) {
      names = own.input === undefined ? undefined : [...own.input.values.keys()];
    } else {
      if (options.archive === undefined) {
        throw new AssemblyError(`${activity.name} puts ${one.device} on ${one.input}, and naming a donor device's input needs the catalogue's archive`);
      }
      const [slug, file] = (setupDevice?.device ?? '').split('/');
      names = inputPlan(options.archive.driving(slug ?? '', file ?? '')).input?.values;
    }
    const variable = deviceVariables(c).find((each) => each.device === label && each.property === 'Input')?.index;
    // A device with one input that does not step has no input variable, and Logitech's compiler writes
    // none for it: the input named is the only one there is.
    if (names === undefined && variable === undefined) return { group, roles: one.roles };
    // Logitech's compile of the two device donor gives neither device an input variable, where the
    // catalogue lists ten inputs for its television, so that is said apart from an input name the
    // catalogue does not know.
    if (variable === undefined) throw new AssemblyError(`${one.device} has no input variable here to put on ${one.input}`);
    const value = names?.indexOf(one.input) ?? -1;
    if (value < 0) throw new AssemblyError(`${one.device} has no input called ${JSON.stringify(one.input)}`);
    if (own !== undefined) {
      const target = inputTarget(own, one.input);
      if (target.value !== value) throw new AssemblyError(`${one.device}'s ${one.input} is ${target.value} to its composer and ${value} by its place`);
    }
    return { group, roles: one.roles, input: { variable, value } };
  });
  const from = activityFromRoles(c, listed);
  const keep = new Set<number>();
  for (const one of setup.devices) {
    const power = one.poweredOnBetweenActivities === true ? powerOf(one.name) : undefined;
    if (power !== undefined) keep.add(power);
  }
  const targets = from.targets.filter((one) => !(one.value === 0 && keep.has(one.variable)));
  // A device whose pages hold the screen a person stated is read by its layout's screen: an activity's keys come
  // from its devices' default maps, never from a choice made for a device, as `recipe.keys` answers them.
  const layoutScreens = new Map<number, readonly ComposeRow[]>();
  for (const one of activity.devices) {
    const layout = composedDevices.get(one.device)?.layoutScreen;
    if (layout !== undefined) layoutScreens.set(groupOfDevice(c, labelOf(one.device), one.device, composedDevices), layout);
  }
  const keys = activityKeysFromRoles(c, from.roles, layoutScreens);

  // The working screen, in the order given; a sequence's lists are appended, so the rows read before
  // it keep their numbers.
  const powered = (group: number): boolean => {
    const label = devices(c).find((each) => each.group === group)?.name;
    return deviceVariables(c).some((each) => each.device === label && each.property === 'Power');
  };
  const pauseGroups = listed.filter((one) => powered(one.group)).map((one) => one.group);

  /**
   * **The devices a pause of `steps` holds**: the activity's, `pauseGroups`, and after them every other device a command
   * of the steps sends to, `sequencePauseGroups`, a sequence a step runs and a channel a step tunes counting for that
   * step with the devices they send to. A pause names a device to hold that device's next code back, and a device left
   * out is not held: on a Harmony 600 a Kodi outside the activity got its Stop 335 ms after its Menu across a pause of
   * half a second. The queue's model before the build counts the same devices, `sequenceQueuePeak`.
   */
  const heldBy = (steps: readonly OwnStep[]): number[] => {

    const groupOf = (device: string): number => groupOfDevice(c, labelOf(device), device, composedDevices);
    // Each step as the sends it reaches, the code standing in as 0, since only the device counts here.
    const sendTo = (device: string): SequenceStep => ({ send: { group: groupOf(device), code: 0 } });
    const reached = steps.flatMap((step): SequenceStep[] => {
      if ('pause' in step) return [];
      if ('sequence' in step) {
        return (sequenceNamed(activity, step.sequence) ?? []).flatMap((one) => ('pause' in one ? [] : [sendTo(one.device)]));
      }
      return [sendTo(step.device)];
    });

    return sequencePauseGroups(pauseGroups, reached);

  };

  /**
   * A sequence of the activity's composed onto `c`, the list a binding runs returned: one key copy, without the click,
   * since the activity screen's pad clicks itself on the Harmony One and the two copies are the same body on the 600
   * family; one list per binding, as Logitech's compiles bind one. **A step resolves to the list its
   * device's own map runs for its command**, `commandList`, the derivation a key chosen to send the command takes, and
   * is sent as that list sends: the code that list sends at that list's quantity. On the Harmony 600, 650 and 700 a
   * command's own list carries 1 whatever delay between commands the device states, so a sequence's steps are spaced
   * by that and not by the device's delay, `reference/config-format/actions.md`; the other families are not checked.
   * Refused, as a build's refusal, where a step's list sends no
   * code, and where the sequence does not fit the remote's action queue, `assertQueueFits` in `composeSequence`: a
   * sequence too large hung a Harmony One, the `writing-a-config` skill.
   */
  const resolveSteps = (
    steps: readonly OwnStep[],
    what: string,
    label: string,
    calls: ReadonlyMap<string, number> = new Map(),
  ) => {

    const lists = c.actionLists() ?? [];
    const interKeyDelays: Record<number, number> = {};
    const resolved = steps.map((step, at): SequenceStep => {
      if ('pause' in step) return { pause: step.pause };
      // A step running a sequence, a call of the copy of its list composed for it already, `calls`.
      if ('sequence' in step) {
        const list = calls.get(step.sequence);
        if (list === undefined) throw new AssemblyError(`${label}: step ${at + 1} runs the sequence ${step.sequence}, which was not composed`);
        return { call: list };
      }
      // A step tuning a channel, a call of the channel's list composed for it already, `calls` by `channelKey`.
      if ('channel' in step) {
        const list = calls.get(channelKey(step));
        if (list === undefined) throw new AssemblyError(`${label}: step ${at + 1} tunes the channel ${step.channel}, which was not composed`);
        return { call: list };
      }
      const group = groupOfDevice(c, labelOf(step.device), step.device, composedDevices);
      const list = commandList(step.device, step.command, c, `${what}'s step ${at + 1},`);
      const body = list === undefined ? undefined : lists[list];
      const send = body?.find((one) => one.opcode === SEND_INFRARED);
      const quantity = body?.find((one) => one.opcode === DEVICE_QUANTITY);
      if (send === undefined || quantity === undefined) {
        throw new AssemblyError(`${label}: ${step.device}'s ${step.command} sends no code to put in a sequence`);
      }
      interKeyDelays[group] = quantity.operand & 0xff;
      return { send: { group, code: send.operand & 0xff } };
    });

    return { resolved, interKeyDelays };

  };

  const composeNamed = (name: string, steps: readonly RecipeCommandStep[], where: string): number =>
    composeAsSequence(steps, `${where}, the sequence ${name}`, name);

  /**
   * `composeNamed`'s work, `what` and `label` naming the steps in a refusal: one list, a sequence's key copy. `calls`
   * names the list of each sequence a step runs, for an activity's extra steps.
   */
  const composeAsSequence = (
    steps: readonly OwnStep[],
    what: string,
    label: string,
    calls?: ReadonlyMap<string, number>,
  ): number => {

    const { resolved, interKeyDelays } = resolveSteps(steps, what, label, calls);

    let sequence: ComposedSequence;
    try {
      sequence = composeSequence(c, {
        steps: resolved,
        pauseGroups: heldBy(steps),
        interKeyDelays,
        copies: ['key'],
      });
    } catch (error) {
      // The queue's rail refuses as a build refuses, so an application catching a build's refusal catches it.
      if (error instanceof QueueError) throw new AssemblyError(`${what}: ${error.message}`);
      throw error;
    }
    c = parse(sequence.bytes);

    return sequence.lists[0] as number;

  };

  let sequenced = false;
  /** One entry of the activity's screen or of one of its subscreens as the row it is laid out as. */
  const rowOf = (item: RecipeScreenItem, opened: ReadonlySet<string>): ComposeScreenRow => {
    // An entry opening a subscreen of the activity: the subscreen's entries laid out alike, under the subscreen's name.
    // A subscreen reached again from within itself is refused before anything is composed, `subscreenRefusals`.
    if ('subscreen' in item) {
      const subscreen = activity.subscreens?.find((one) => one.name === item.subscreen);
      if (subscreen === undefined || opened.has(item.subscreen)) {
        throw new AssemblyError(`activity ${activity.name}'s screen opens the subscreen ${item.subscreen}, which no subscreen of the activity is once`);
      }
      const within = new Set([...opened, item.subscreen]);
      return {
        label: item.subscreen,
        subscreen: subscreen.screen.map((one) => rowOf(one, within)),
        ...(subscreen.colour === undefined ? {} : { colour: subscreen.colour }),
      };
    }
    // A channel tuned through a device: the channel's own list, under its label, `composeChannelOf`.
    if (isChannelEntry(item)) {
      return { label: channelEntryLabel(item), list: composeChannelOf(item, `activity ${activity.name}'s screen`) };
    }
    if ('device' in item) {
      const group = groupOfDevice(c, labelOf(item.device), item.device, composedDevices);
      // The item of the device's own screen drawn as the command is under the label its screen states for it,
      // and under the command's name where none is stated: its list, under the device page's click.
      const drawn = deviceEntryLabel(setup, item.device, item.command);
      const where = `activity ${activity.name}'s screen`;
      // A device composed here runs the command's own list wherever its own screen does not show the command, or two of
      // its items draw it, or the item drawing it sends another command: the document names the command, so there
      // is nothing to guess, and Logitech's compiles hold activity entries of commands their device's screen does not
      // show. Where the item drawing it sends what the command's list sends, the item's list, as before.
      const own = composedDevices.has(item.device) ? commandList(item.device, item.command, c, where) : undefined;
      let list = own;
      try {
        const [row] = activityScreenRows(c, [{ group, label: drawn }]);
        if (own === undefined || sameSends(c, row!.list, own)) list = row!.list;
      } catch (error) {
        if (!(error instanceof ComposeError) || own === undefined) throw error;
      }
      // Drawn under the label the activity states for the entry, and otherwise as its device's screen draws it.
      return { label: activityEntryLabel(setup, item), list: list! };
    }
    // One of the activity's own by its name, drawn by its name.
    const steps = sequenceNamed(activity, item.sequence);
    if (steps === undefined) throw new AssemblyError(`activity ${activity.name}'s screen names the sequence ${item.sequence}, which is not one of the activity's`);
    sequenced = true;
    return { label: item.sequence, list: composeNamed(item.sequence, steps, `activity ${activity.name}'s screen`) };
  };
  const rows = (activity.screen ?? []).map((item) => rowOf(item, new Set()));

  // The sequences the activity's keys run, each its own copy, after the screen's, so a screen's lists are
  // numbered as they are without a key's. A key's list is found by its place in the recipe's keys.
  const keySequences = new Map<string, number>();
  for (const one of statedKeys(setup).filter((each) => each.owner === 'activity' && each.name === activity.name)) {
    if (!('sequence' in one.key.action)) continue;
    const { sequence } = one.key.action;
    const steps = sequenceNamed(activity, sequence);
    if (steps === undefined) throw new AssemblyError(`${one.where} runs the sequence ${sequence}, which is not one of the activity's`);
    keySequences.set(one.where, composeNamed(sequence, steps, one.where));
    sequenced = true;
  }

  // The extra steps at its start and its end, made of the pieces a sequence is made of: each command resolved as a
  // sequence's step is, its send the same one block copy at the same send list, `composeSequenceSends`, and each pause
  // one wait per device of the activity. The start's go into a list of their own, composed as a sequence's key copy,
  // since the start and picking the activity again both call it; the end's are written into the leave list. Where each
  // goes is the family's, `ActivityStart.steps`, which `composeActivity` asks. A step running one of the activity's
  // sequences is a call of a copy of that sequence's list, one copy for each sequence the start or the end runs, composed
  // as a key's copy is, `composeNamed`, before the steps that call it: no compile of Logitech's holds such a step, since
  // their software offers none, so the call is ours and not measured on a unit. A step tuning a channel is a call of a
  // list of its own too, handing the number to the device's number sender record or spelling its digits, composed
  // before the steps that call it, `composeChannel`: no compile of Logitech's for these remotes holds a channel at an
  // activity's start or end either, so that call is ours as well, of a list in the shape their favourite channels take.
  // `composeSetupParts` has stopped any step the family does not build as not built. An entry of the screen tuning a
  // channel calls such a list as well, as a favourite of Logitech's does, so this is a declaration the screen's rows,
  // laid out above, reach.
  function composeChannelOf(step: RecipeChannelStep, what: string): number {

    const shape = parts.family.numberSender;
    const device = setup.devices.find((one) => one.name === step.device);
    if (shape === undefined) throw new AssemblyError(`${what} tunes a channel, and ${parts.family.name} builds no number sender`);
    if (device === undefined) throw new AssemblyError(`${what} tunes a channel through ${step.device}, which is no device of the setup`);

    // The device's own lists, each the one its key for that command runs, as the number senders of Logitech's compiles
    // call them; the tuning the catalogue's with the document's members over it.
    const tuning = channelTuningOf(device, options.archive);
    const where = `${what}, tuning the channel ${step.channel} through ${step.device},`;
    const digitLists = Array.from({ length: NUMBER_SENDER_DIGITS }, (_, d) => commandList(
      step.device,
      String(d),
      c,
      where,
    ));
    const finish = tuning?.finish?.[0];
    const finishList = finish?.kind === 'send' ? commandList(step.device, finish.command, c, where) : undefined;

    const made = composeChannel(c, {
      channel: step.channel,
      tuning,
      digitLists,
      ...(finishList === undefined ? {} : { finishList }),
      shape,
    });
    c = made.container;

    return made.list;

  }
  const ownSteps = (when: 'start' | 'end'): readonly OwnStep[] => activity[when] ?? [];
  const callsOf = (when: 'start' | 'end', what: string): Map<string, number> => {

    const calls = new Map<string, number>();

    for (const step of ownSteps(when)) {
      if ('channel' in step) {
        if (!calls.has(channelKey(step))) calls.set(channelKey(step), composeChannelOf(step, what));
        continue;
      }
      if (!('sequence' in step) || calls.has(step.sequence)) continue;

      const steps = sequenceNamed(activity, step.sequence);
      if (steps === undefined) throw new AssemblyError(`${what} runs the sequence ${step.sequence}, which is not one of the activity's`);
      calls.set(step.sequence, composeNamed(step.sequence, steps, what));
    }

    return calls;

  };
  const stepsOf: { start?: number; end?: ListBody } = {};
  if (ownSteps('start').length > 0) {
    const what = `activity ${activity.name}'s steps at its start`;
    stepsOf.start = composeAsSequence(ownSteps('start'), what, what, callsOf('start', what));
  }
  if (ownSteps('end').length > 0) {
    const what = `activity ${activity.name}'s steps at its end`;
    const calls = callsOf('end', what);
    const { resolved, interKeyDelays } = resolveSteps(ownSteps('end'), what, what, calls);
    const sends = composeSequenceSends(c, {
      steps: resolved,
      pauseGroups: heldBy(ownSteps('end')),
      interKeyDelays,
    });
    c = parse(sends.bytes);
    stepsOf.end = sends.body.map((one) => [one.operand, one.opcode] as const);
  }
  // A pause names the activity's devices as its start switches them on, which is read back below as a sequence's is;
  // a sequence run may hold one.
  const stepped = stepsOf.start !== undefined || stepsOf.end !== undefined;
  if ([...ownSteps('start'), ...ownSteps('end')].some((step) => 'pause' in step || 'sequence' in step)) sequenced = true;

  // The activity's own icon where the document states one, over its type's.
  const ownIcon = activity.icon === undefined ? {} : { icon: activity.icon };
  // A row opening a subscreen reaches only a family whose screens build one.
  const subscreens = subscreenRowsRefusal(parts.family.buildsSubscreens === true, rows, parts.family.name);
  if (subscreens !== undefined) throw new AssemblyError(subscreens);
  const screen = parts.family.composeActivityScreen(
    c,
    nextActivityValue(c),
    activity.name,
    rows,
    {
      choices: parts.choices,
      type: activity.type,
      ...ownIcon,
      // The screen the document opens the activity on, which a family naming its screens builds and every other's build
      // refuses before composing, `VERSION_TWO`.
      ...(activity.opensOn === undefined ? {} : { opensOn: activity.opensOn }),
    },
  );
  // The key the document puts it on, its own or its type's where it states none.
  const key = activityKeyOfActivity(setup, activity, parts);
  // The keys the screens need bound, which take the place of a role's on the same key.
  const screenKeys = screen.keys ?? [];
  const derived = [...keys.filter((one) => !screenKeys.some((other) => other.scan === one.scan)), ...screenKeys];
  // The keys the recipe chooses otherwise, over the derived ones: a key bound already keeps its place in the map
  // and runs the chosen list or, chosen to do nothing, is swallowed there, and one the roles left out is added after
  // the rest.
  // Resolved on the configuration the activity is composed onto, where every device is composed already.
  // A choice names its key by Logitech's word, and the keypad map is bound by scan, so the family that builds the
  // choice turns the one into the other; a word it has no scan for was refused before anything was composed.
  const onScreen = parse(screen.bytes);
  const choices = new Map<number, number | undefined>();
  for (const one of statedKeys(setup).filter((each) => each.owner === 'activity' && each.name === activity.name)) {
    const scan = parts.family.recipeKeys?.scanOf(one.key.key);
    if (scan === undefined) throw new AssemblyError(`${one.where}: ${parts.family.name} binds no key of that name`);
    if (screenKeys.some((other) => other.scan === scan)) {
      throw new AssemblyError(`${one.where}: the activity's screens bind that key themselves`);
    }
    choices.set(scan, keySequences.get(one.where) ?? listOfChoice(one, onScreen));
  }
  const allKeys = [
    ...derived.map((one) => (choices.has(one.scan) ? { scan: one.scan, list: choices.get(one.scan) } : one)),
    ...[...choices].flatMap(([scan, list]) => (derived.some((one) => one.scan === scan) ? [] : [{ scan, list }])),
  ];
  const built = composeActivity(onScreen, {
    label: activity.name, targets, keys: allKeys,
    screen: {
      startupMode: screen.startupMode, workingMode: screen.mode, activity: screen.activity, activeList: screen.activeList,
      startVariable: screen.startVariable, flagVariable: screen.flagVariable, set: screen.set,
      ...(screen.opening === undefined ? {} : { opening: screen.opening }),
    },
    ...(key === undefined ? {} : { activityKey: key }),
    ...(stepped ? { steps: stepsOf } : {}),
  });
  // The row draws the name as the activity's screens draw it, which is a start of it cut short where the name does not
  // fit them.
  const rowOptions = {
    type: activity.type,
    ...ownIcon,
    ...(screen.drawnName === undefined ? {} : { drawnName: screen.drawnName }),
    ...(activity.colour === undefined ? {} : { colour: activity.colour }),
  };
  const rowed = parse(composeActivityMenuRow(parse(built.bytes), built.label, built.set, rowOptions).bytes);
  const after = parse(parts.family.activityDeviceList(rowed, built.activity));
  // The rail over the lists the steps went into, the start and the leave list, as a sequence's rail runs over its own:
  // a start too large for the action queue would drop the rest of what it runs, the `writing-a-config` skill.
  if (stepped) {
    try {
      assertQueueFits(after);
    } catch (error) {
      if (error instanceof QueueError) throw new AssemblyError(`activity ${activity.name}'s steps at its start or end: ${error.message}`);
      throw error;
    }
  }
  // A sequence's pauses name the activity's devices as its start switches them on, which is read back.
  if (sequenced) {
    const started = activityPauseGroups(after, built.set);
    if (started.join() !== pauseGroups.join()) {
      throw new AssemblyError(`${activity.name}'s sequence pauses name ${pauseGroups.join(', ')} where its start switches on ${started.join(', ')}`);
    }
  }
  return { container: after, activity: built.activity };
}



/**
 * The checks every configuration a composer touched has to pass, whatever family it is for: the container's
 * own and both checksums' agreement, every byte claimed once, the emitter's round trip, and the queue and
 * state table rails of the `writing-a-config` skill. `checkAssembled` adds each generator's calibration.
 */
export function checkComposed(c: Container): void {
  if (!c.allChecksPass) {
    throw new AssemblyError(`the result fails ${Object.entries(c.checks).filter(([, ok]) => !ok).map(([name]) => name).join(', ')}`);
  }
  if (!trailerAgrees(c)) throw new AssemblyError('the result does not state its own trailer checksum');
  const report = coverage(c);
  if (report.accounted !== report.total) throw new AssemblyError(`${report.total - report.accounted} bytes of the result are claimed by nothing`);
  if (report.overlaps.length > 0) throw new AssemblyError(`${report.overlaps.length} byte ranges of the result are claimed twice`);
  if (!roundTrip(c).equal) throw new AssemblyError('the emitter does not reproduce the result');
  assertQueueFits(c);
  assertStateTableConsistent(c);
}

/**
 * A device's catalogue type by the name a configuration states it under: the recipe's name for a device the
 * composers add, and the catalogue's own manufacturer and model, joined by `_`, for one the donor already
 * holds, the way Logitech names a device it compiled. Unknown without the archive.
 */
function catalogueTypes(setup: Recipe, archive: CatalogueSource | undefined): (name: string | undefined) => number | undefined {
  const types = new Map<string, number>();
  if (archive !== undefined) {
    for (const device of setup.devices) {
      const [slug, file] = device.device.split('/');
      if (slug === undefined || file === undefined) continue;
      const type = archive.device(slug, file).deviceType;
      types.set(device.name, type);
      types.set(`${slug}_${file}`, type);
    }
  }
  return (name) => (name === undefined ? undefined : types.get(name));
}

/**
 * **The screen entries a setup states, for the family's look**, `ScreenEntriesStated`: each device's own
 * screen where the setup states one, and each activity's working screen, a sequence's entry left undefined, by name and
 * in order, as the composers lay their pads. Read by the look and by nothing that composes, so it is generic.
 */
function screenEntriesOf(setup: Recipe): ScreenEntriesStated {

  // An entry opening a subscreen is undefined, so each entry keeps its place among the pads a composer lays out.
  // A channel's entry states no look of its own either, `RecipeChannelEntry`, and is drawn by its label.
  const commandOf = (item: object): RecipeScreenCommand | undefined => ('device' in item && !isSubscreenEntry(item) && !isChannelEntry(item)
    ? item as RecipeScreenCommand
    : undefined);
  const devices = new Map(setup.devices.flatMap((device): [string, readonly (RecipeScreenCommand | undefined)[]][] => (device.screen === undefined
    ? []
    : [[device.name, device.screen.map(commandOf)]])));
  const activities = new Map(setup.activities.map((activity): [string, readonly (RecipeScreenCommand | undefined)[]] => [
    activity.name,
    (activity.screen ?? []).map(commandOf),
  ]));
  const deviceSubscreens = new Map(setup.devices.flatMap((device) => (device.subscreens === undefined
    ? []
    : [[device.name, subscreenEntriesOf(device.screen ?? [], device.subscreens, commandOf)] as const])));
  const activitySubscreens = new Map(setup.activities.flatMap((activity) => (activity.subscreens === undefined
    ? []
    : [[activity.name, subscreenEntriesOf(activity.screen ?? [], activity.subscreens, commandOf)] as const])));

  const deviceColours = new Map(setup.devices.flatMap((device) => (device.colour === undefined
    ? []
    : [[device.name, device.colour] as const])));
  const activityColours = new Map(setup.activities.flatMap((activity) => (activity.colour === undefined
    ? []
    : [[activity.name, activity.colour] as const])));

  return { devices, activities, deviceSubscreens, activitySubscreens, deviceColours, activityColours };

}

/**
 * **An owner's subscreens' entries in the order `screensOfRows` lays the subscreens out**: depth first from the owner's
 * screen, each subscreen where the entry opening it stands and then the subscreens it opens, each entry passed through
 * `commandOf`. A subscreen opened twice is taken once, as the check refuses it anyway.
 */
function subscreenEntriesOf<Item extends object>(
  screen: readonly Item[],
  subscreens: readonly { readonly name: string; readonly screen: readonly Item[] }[],
  commandOf: (item: Item) => RecipeScreenCommand | undefined,
): (RecipeScreenCommand | undefined)[][] {

  const out: (RecipeScreenCommand | undefined)[][] = [];
  const seen = new Set<string>();

  const visit = (items: readonly Item[]): void => {
    for (const item of items) {
      if (!isSubscreenEntry(item)) continue;
      const subscreen = subscreens.find((one) => one.name === item.subscreen);
      if (subscreen === undefined || seen.has(subscreen.name)) continue;
      seen.add(subscreen.name);
      out.push(subscreen.screen.map(commandOf));
      visit(subscreen.screen);
    }
  };

  visit(screen);

  return out;

}

export interface ComposedSetup {
  bytes: Uint8Array;
  container: Container;
  steps: AssemblyStep[];
  /** The devices `keepDeviceOn` was applied to, by the setup's name. */
  keptOn: string[];
  /** The setup's devices and activities the composers added, by the setup's name, in the order added. */
  composed: { devices: string[]; activities: string[] };
  /**
   * The copies of a font set the family's look blended, empty where it blends nothing: what a reader of the result
   * needs to point a blended select back at its set, `unblendedSelects`, as the Harmony One's attribution does.
   */
  blended: readonly BlendedSet[];
  /**
   * The donor's devices given the catalogue's infrared records, in the setup's order,
   * each donor record with the composed record that took its place and how the two differ.
   */
  donorInfrared: readonly DonorInfrared[];
}

/**
 * The setup's devices and activities put onto the donor by the composers, and the parts the family has builders
 * for put in place of the donor's, `Family.composedBuilders`; every other byte the donor's: a Logitech compile
 * with the test setup composed onto it, for a family no assembly builds whole yet, with its parts built one at a
 * time. The family is the recipe's model's and its choices
 * are the family's own; a recipe stating choices is refused, since what a choice changes is the generators' work.
 */
export function composeSetup(setup: Recipe, options: AssembleOptions): ComposedSetup {
  // A field of version 2 no compiled family's build reads yet stops this route as every other, and an
  // activity switched off or with no device is left out as every build leaves it out, `recipeToBuild`.
  setup = recipeToBuild(setup, 'composeSetup', 'compiled');
  const target = recipeTarget(setup);
  // The skins composing alone has been run on are the family's, `Family.composedSkins`; a family the assembly's
  // generators build for goes through `assembleSetup`.
  if (target.family.composedSkins?.has(target.skin) !== true) {
    throw new AssemblyError(`composing a setup alone is measured on the Harmony One, skin 54, and the recipe is for the ${setup.model.name}, skin ${target.skin}`);
  }
  // The recipe's choices over the family's, with the members its settings set, checked by the family: every
  // step below composes with these.
  let choices = target.family.choices;
  if (setup.choices !== undefined || setup.settings !== undefined) {
    if (target.family.readChoices === undefined) {
      throw new AssemblyError(`${target.family.name} takes no choices or settings from a recipe, and the recipe states some`);
    }

    choices = target.family.readChoices(setup);
  }
  let c = parse(options.donor);
  if (familyOf(c) !== target.family) throw new AssemblyError(`the donor is arch ${c.architecture}, which is not ${target.family.name}`);
  const skin = (c.versionWord ?? -1) & 0xff;
  if (skin !== target.skin) throw new AssemblyError(`the recipe is for skin ${target.skin}, and the donor is skin ${skin}`);
  const steps: AssemblyStep[] = [];
  const note = (step: string, detail?: string): void => {
    steps.push({ step, bytes: c.blob.length, ...(detail === undefined ? {} : { detail }) });
  };
  note('donor');
  // The family's look, where it has one: the donor lettered first, so every name a composer spells finds its
  // letters, and the rest over the composed file below. A donor of ours, the family's empty configuration, is in our
  // letters already and draws our pictures, so it is not lettered and no step turning Logitech's pictures into ours
  // runs on it; its faces are its stated table's, which the look's blending letters.
  const look = target.family.composedLook;
  const ours = look?.donorOfOurs?.(c, choices);
  if (ours !== undefined) note('a donor of ours', `${ours.length} sets of our letters`);
  // The letters beyond ASCII of the texts the screens will draw, by the family's own hard keys, `drawnLetters`.
  const letters = drawnLetters(setup, {
    catalogue: options.archive,
    hardKeys: target.family.deviceModeKeys,
  });
  const lettered = ours !== undefined ? undefined : look?.letterDonor(c, choices, letters);
  if (lettered !== undefined) {
    c = parse(lettered.bytes);
    note('lettered');
  }
  const faces = ours ?? lettered?.faces;
  // Every device the donor holds is given the catalogue's infrared records, so the result carries none of
  // Logitech's: the five the donor lacks are composed from the catalogue anyway.
  const parts = composeSetupParts(c, setup, target, options,
    { family: target.family, choices, donorInfraredFromCatalogue: true }, note);
  c = parts.container;
  // The parts the family's builders make, each from a description of the configuration composed so far, in place
  // of the donor's: before the look, whose blending gives one role of a screen several
  // fonts, which a builder's description refuses. A builder's refusal is the composition's; nothing falls back to
  // the donor's part.
  const builders = target.family.composedBuilders;
  if (builders !== undefined) {
    // Every activity's own help where the options ask for it, told what the configuration does not say: each
    // activity's value, name and inputs, and the setup's name for each device.
    const activityHelp = options.activityHelp !== true ? undefined : {
      activities: setup.activities.map((activity, k) => ({
        value: parts.activityValues[k] as number,
        name: activity.name,
        devices: activity.devices.map((one) => ({ device: one.device, input: one.input })),
      })),
      names: new Map(setup.devices.map((one) => [nameOfLabel(one.name), one.name])),
    };
    const built = builders(c, parts.devicesComposed, choices, {
      donorOfOurs: ours !== undefined,
      ...(activityHelp === undefined ? {} : { activityHelp }),
    });
    c = built.container;
    note('built', built.built.join(', '));
  }
  let blended: readonly BlendedSet[] = [];
  if (look !== undefined && faces !== undefined) {
    const looked = look.look(c, faces, choices, catalogueTypes(setup, options.archive), screenEntriesOf(setup));
    c = looked.container;
    blended = looked.blended;
    note('look');
  }
  // Placement: what is parked in front of a table and the picture bank put where the placer puts them rather than
  // where the donor, a composer or the look left them, as the assembly places its result, after the look so that
  // the sets its blending adds and the pictures it draws are placed by the same rule. The placer is the same for
  // every family. A composer's parked pieces of a kind the placer has no rule
  // for, a composed device's infrared records and an activity's key map, go into the body first. The order of the
  // font sets is the font table's, so a blended set's index, which `blended` names, is unchanged.
  if (options.place !== false) {
    const into = composedIntoBody(takeApart(c));
    c = parse(layOutContainer(placePieces(loosen(into.layout)).layout).bytes);
    note('placed', into.moved === 0 ? undefined : `${into.moved} composed pieces moved into the body first`);
  }
  if (options.builtAt !== undefined) {
    c = parse(saveEdits(c, [], options.builtAt).bytes);
    note('stamped', options.builtAt);
  }
  checkComposed(c);
  return { bytes: c.blob, container: c, steps, keptOn: parts.keptOn, composed: parts.composed, blended, donorInfrared: parts.donorInfrared };
}
