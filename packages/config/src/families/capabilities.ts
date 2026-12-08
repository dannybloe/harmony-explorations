/**
 * What a bench model is and how far the FHSDK serves it, in one answer: the model's properties, as the model table
 * and the model's family state them, and the status of every requirement with its evidence, decision 33.
 *
 * **One call for an application.** `capabilitiesOf` takes the model's key, `harmony-650`, or a skin a connected
 * remote reported, and answers with everything an interface needs to decide what to offer: a feature is offered
 * where its requirement is met on that model; the other statuses, open, impossible and unknown, are for a developer,
 * each with the sentence that says why. An open one also says whose work is missing, `state.waitsOn`: the FHSDK's
 * for every model, the family's, the model's own, or only a run on a unit. Whether a document of the model builds at
 * all is `builds`, so a Build button is offered or left out before anything is built. The requirements and their statuses are data in the base,
 * `@freeharmony-sdk/base/requirements`, which has no import at all; this module joins them to what only the codec knows, the
 * family that builds for the model and the screen it draws on, so it sits beside the registry it asks.
 *
 * **A property the libraries do not hold is left out, never guessed.** Each comes from one of three places, said on
 * its field: the model table, `packages/base/src/models.ts`, whose capability fields are a community table's and
 * unconfirmed, the same standing they have there; the model's family, a constant the family builds with; or, for a
 * model the table deliberately holds no record of, a reference page that states the value, named in `references`.
 * The table keeps the Harmony 300, 350 and Touch out because nothing has read their capability fields out of their
 * firmware, `reference/remotes/harmony-300/features.md`, so their device limits are not answered here even though
 * Logitech's service and manuals state some: those are choices of Logitech's software, not limits of the remote.
 *
 * Loads anywhere, like the rest of the main entry: nothing here imports a Node module.
 */
import {
  BENCH_MODELS, benchModel, REQUIREMENTS, requirementState,
  type BenchModel, type BenchModelKey, type Requirement, type RequirementState, type RequirementStatus,
} from '@freeharmony-sdk/base/requirements';
import { hasLongPress, modelForSkin, type Panel } from '@freeharmony-sdk/base/models';
import {
  DEFAULT_LANGUAGE,
  modelsDisagree,
  SENDING_VALUES,
  type RecipeModel,
  type RecipeSendingValue,
  type SendingRange,
} from '../recipe/recipe.ts';
import { SCREEN_SIZES } from '../screens/render.ts';
import { ONE } from './harmony-one/index.ts';
import { FOUR_SLOT } from './harmony-600-650-700/index.ts';
import { ACTIVITY_KEYS } from './harmony-600-650-700/activitykeys.ts';
import { DEVICE_KEYS, NO_SCREEN_DEVICE_KEY_WORDS, NO_SCREEN_FAMILY } from './harmony-300-350/index.ts';
import { HARMONY_TOUCH_FAMILY } from './harmony-touch/family.ts';
import { FAVOURITES_LIMIT } from './harmony-touch/favourites.ts';
import { TOUCH_BACKGROUND_CONTRAST } from './harmony-touch/settings.ts';
import {
  buildsFromRecipe,
  chooseByModel,
  familyKind,
  nameOfSkin,
  NoFamilyError,
  sendingRange,
  type AnyFamily,
  type ModelNamed,
} from './registry.ts';

// The requirement types an application meets in an answer, so it needs no second import to name them.
export type { BenchModelKey, Proof, Requirement, RequirementState, RequirementStatus, RequirementWait } from '@freeharmony-sdk/base/requirements';

/** What a model is, as far as the libraries hold it. A field left out is a value nothing here states. */
export interface ModelProperties {
  /** The configuration architecture the model table gives the model, `reference/architectures/README.md`. */
  readonly architecture?: number;
  /**
   * The family that builds for the model, as the registry chooses it, by the name it gives itself and its kind: a
   * compiled family builds the one container the remote is written with, a document family the documents it
   * assembles one from. Left out for a model no family serves yet.
   */
  readonly family?: { readonly name: string; readonly kind: 'compiled' | 'document' };
  /** The most devices the host software lets the model hold, the model table's `maxDevices`. */
  readonly maxDevices?: number;
  /**
   * How many favourite channels the model holds: the model table's favourite channel buttons, or the family's limit
   * where the family composes favourites with one, the Harmony Touch's fifty.
   */
  readonly favourites?: number;
  /** The kind of panel: the model table's, or none for the two models without a screen, by their display pages. */
  readonly panel?: Panel;
  /** The screen's size in pixels, `SCREEN_SIZES`, by the architecture the model's remotes report. */
  readonly screen?: { readonly width: number; readonly height: number };
  /** Whether the screen is a touch panel: the model table's, or the Harmony Touch's display page. */
  readonly touch?: boolean;
  /** Whether Logitech's product records give the model a long press, a second action on a held key, `hasLongPress`. */
  readonly longPress: boolean;
  /** The most activities the model holds where the family builds a fixed number, one on the models without a screen. */
  readonly activitiesAtMost?: number;
  /** The keys printed on the remote that start an activity, by their printed names, where the family names them. */
  readonly activityKeys?: readonly string[];
  /**
   * **The keys a device is put on, one device per press**, in the order of their places, the number a document's device
   * key states, `RecipeDeviceKey.place`: the Harmony 300's and 350's four, top left, top right, bottom left and bottom
   * right, each with a short and a long press, from the family's own table, `DEVICE_KEYS`. Each names where it is on the
   * face, `name`, since what is printed on the four differs between units of one model, and the drawing's word for it,
   * `key`, by which an application finds it on the drawing, where the family names one for the model's printing. The
   * long press is the 300's too: Logitech's service gives the 300 none, a choice of the service, and a build of ours
   * with all four long presses ran on a Harmony 300, `reference/remotes/harmony-300/keys.md`. **An empty list for a
   * model that has none**, the Harmony One, 525, 515, 600, 650, 665, 700, 885 and Touch; left out where whether a model
   * has any is not known, the 785, the Elite and the Hub.
   *
   * @privateRemarks
   * R39, whose status per model says which have none, with the page that shows it.
   */
  readonly deviceKeys?: readonly {
    readonly place: number;
    readonly name: string;
    readonly key?: string;
    readonly presses: readonly ('short' | 'long')[];
  }[];
  /**
   * The colour the model's screens draw their text in over a background of the person's choice, where a document may
   * state the background as one colour, and the least contrast with that colour a background is taken at where the
   * document states none: a Harmony Touch's white, so a colour is taken only where `carriesWhiteText(colour,
   * leastContrast)` says white reads on it. A document may state its own least contrast, `BackgroundContrast` in its
   * settings, from 1 to 21, which then stands in for this one. Left out for a model whose background a
   * document does not choose.
   */
  readonly textOnBackground?: { readonly colour: 'white'; readonly leastContrast: number };
  /**
   * The languages a document of the model may state for the remote's fixed words, each a code of two lower case
   * letters, the first the one a document is in where it states none: the family's languages, `Family.languages` and
   * `DocumentFamily.languages`, the languages the Harmony Touch's firmware words its screens in, written in Latin
   * letters, and English alone so far for every model whose screens a family draws; left out for a model with no screen
   * or no family.
   */
  readonly languages?: readonly string[];
  /**
   * **Which values of how one command is sent the model's build takes, and how far each goes**, by the value's name
   * in `RecipeSending`: `copies`, `holdMs`, `heldDelayMs`, `heldPaceMs` and `leadInMs`. A value that is a member here is
   * one an application offers on this model, with its range, a count for `copies` and milliseconds for the others,
   * `most` left out where the model states no ceiling; a value that is no member is not built for the model yet, and
   * a document stating it is listed by `recipe.check` as `not-built`. A change of a document refuses a value outside
   * its range, `recipe.setDeviceCommand`. Asked of the model's family, `sendingRange`, so this answer and that
   * refusal are one statement. Left out for a model no family serves.
   */
  readonly commandTuning?: Readonly<Partial<Record<RecipeSendingValue, SendingRange>>>;
  /**
   * **The model's repair mode**, a second, smaller program in the remote that runs when the firmware or the configuration
   * cannot be used, and that a person can start by hand. Logitech calls it safe mode. What it lets an application do is
   * what a repair and a reset can do on the model: put firmware back and write a configuration, with the remote's own
   * firmware out of the way. Left out for a model that has none, the Harmony Touch, whose way back is a factory reset
   * that keeps its firmware and erases its documents and its link to the account, and for a model whose repair mode is
   * not read.
   *
   * * `enteredByHolding`: the keys, any one of them held while the batteries go in, that start it, each by its printed
   *   name and the drawing's word for it, `key`, by which an application finds it on the drawing.
   * * `leftByRestart`: whether a restart with no key held leaves it, once the firmware checks out; false where only
   *   software can end it.
   * * `configurationReadable` and `configurationWritable`: whether the remote takes those reads and writes in it, by
   *   its firmware. **The configuration writer of these libraries refuses a remote in it** all the same, since the
   *   cache drop and the restart it sends are not read in this mode.
   * * `installsStagedFirmware`: whether it installs firmware put in the remote's staging place, which is how
   *   `installFirmware` puts firmware on.
   * * `keepsStagedCopy`: whether the firmware staged stays there after an install and can be read off the remote, so
   *   the remote can put that copy back on its own and an application can tell beforehand which version it would put
   *   back; false where either is not so. Whether a given remote holds one is the remote's.
   */
  readonly repairMode?: {
    readonly enteredByHolding: readonly { readonly name: string; readonly key: string }[];
    readonly leftByRestart: boolean;
    readonly configurationReadable: boolean;
    readonly configurationWritable: boolean;
    readonly installsStagedFirmware: boolean;
    readonly keepsStagedCopy: boolean;
  };
  /**
   * **What an application can do with the model's firmware**, one answer per step, always all five and in this order:
   * `save`, saving the firmware the remote runs as a file; `install`, putting the firmware the libraries support on it;
   * `repair`, having a stuck remote put its own stored copy back; `reset`, starting the remote over; and `state`,
   * knowing whether it runs its application or its repair mode and whether a newer version exists. `FirmwareStep` says
   * how each is answered. Present for the models whose family states the steps, the Harmony One, 300, 350, 600, 650,
   * 665, 700 and Touch:
   *
   * * the Harmony One, 600, 650, 665 and 700: all five offered;
   * * the Harmony 300 and 350: the firmware saved as a file, `readFileFamilyFirmware`; the install and the repair not
   *   built; the reset's function named but the step not offered, since it puts no firmware on; the state not offered;
   * * the Harmony Touch: the state alone, the other four not offered, the firmware since no name of the remote serves
   *   it and the repair since no function an application calls sends the remote's recovery requests.
   *
   * Left out for every other model.
   */
  readonly firmwareSteps?: readonly FirmwareStep[];
  /** The reference pages a value above rests on, for the values no code holds. */
  readonly references: readonly string[];
}

/**
 * The five things an application can do with a remote's firmware, `ModelProperties.firmwareSteps`, in the order the
 * answer lists them: `save` saves the firmware the remote runs as a file, `install` puts the firmware the libraries
 * support on it, `repair` has a stuck remote put its stored copy back, `reset` starts it over, and `state` reads which
 * program runs and whether a newer version exists.
 */
export type FirmwareStepName =
  | 'save'
  | 'install'
  | 'repair'
  | 'reset'
  | 'state';

/**
 * **One step of what an application can do with a model's firmware.** Four of the five are requirements, and their
 * status is that requirement's on the model, the same answer `ModelCapabilities.requirements` carries, never a copy;
 * saving the firmware as a file, `save`, is no requirement and is answered by what the libraries offer for the model.
 *
 * * `function`: the function an application calls for the step, by its name and the entry it is on, where one does it
 *   on the model; left out where none does.
 * * `requirement` and `status`: the requirement the step is and its status on the model; both left out for `save`.
 * * `offered`: whether an application offers the step on the model. For a step that is a requirement, exactly where
 *   that requirement is met and a function does it; for `save`, where a function does it.
 * * `why`: where it is not offered, why: the requirement's own sentence while it is not met, `RequirementState.why`,
 *   and otherwise the family's, which says why no function does it.
 *
 * @privateRemarks
 * The state is R69, the install R70, the repair R71 and the reset R97.
 */
export interface FirmwareStep {
  readonly step: FirmwareStepName;
  readonly function?: { readonly name: string; readonly entry: string };
  readonly requirement?: number;
  readonly status?: RequirementStatus;
  readonly offered: boolean;
  readonly why?: string;
}

/** One requirement and where it stands on the model asked about. */
export interface RequirementAnswer {
  readonly requirement: Requirement;
  readonly state: RequirementState;
}

/**
 * A model of `BENCH_MODELS`, its properties, whether a document of it builds, and the status of every requirement on
 * it, in number order.
 *
 * @privateRemarks
 * A bench model.
 */
export interface ModelCapabilities {
  readonly key: BenchModelKey;
  /** The model's own name, which its printings share: "Harmony One" for skin 54 and for 59 alike. */
  readonly name: string;
  readonly skins: readonly number[];
  /**
   * **The model a document is made for, as `recipe.create` takes it**: Logitech's name for the printing asked about
   * and its skin, `{ name: 'Harmony One EMEA', skin: 59 }` for a remote that reported 59, `{ name: 'Harmony One',
   * skin: 54 }` for 54 or for the key. Asked by a document or a name, the skin the registry chooses for it. So
   * `recipe.create(capabilitiesOf(skin).recipeModel)` starts a document for the remote that reported the skin; its
   * name is not always `name`, since a European printing carries Logitech's regional word.
   */
  readonly recipeModel: RecipeModel;
  /**
   * The id of the drawing of the printing's face in `@freeharmony-sdk/silhouettes`, its `MODELS` key, `one` or
   * `h300eu`; left out where no drawing of it exists.
   */
  readonly silhouette?: string;
  readonly properties: ModelProperties;
  /**
   * Whether `buildFromRecipe` builds a document of this model: true where it does, false where it answers
   * `NotBuiltError` or no family builds for the model at all. An application asks this before it offers to build,
   * rather than calling the build and catching the error. True does not promise that every document builds: a document
   * can still ask for something the build does not do yet, which the build then names, `NotBuiltError`.
   */
  readonly builds: boolean;
  readonly requirements: readonly RequirementAnswer[];
}

/** The family the registry chooses for a model by its name and first skin, or undefined where it refuses. */
function familyOfBenchModel(model: BenchModel): AnyFamily | undefined {
  try {
    return chooseByModel({ name: model.name, skin: model.skins[0]! }).family;
  } catch (error) {
    if (error instanceof NoFamilyError) return undefined;
    throw error;
  }
}

/**
 * A family's half of one firmware step: the function that does it on the family's models, by its name and entry, and
 * where none does, why, for a step that is no requirement or whose requirement may be met all the same. The status is
 * the model's and is added by `firmwareStepsOf`, so a family never states one.
 */
interface FirmwareStepPlan {
  readonly step: FirmwareStepName;
  readonly function?: FirmwareStep['function'];
  readonly why?: string;
}

/** What a family states: a model's properties, but the firmware steps as the family's plans, without a status. */
type FamilyStated = Omit<Partial<ModelProperties>, 'firmwareSteps'> & {
  readonly firmwareSteps?: readonly FirmwareStepPlan[];
};

/**
 * The requirement each firmware step is, read by its number from the requirement data: the install, the repair, the
 * reset and the state; saving the firmware is none.
 */
const FIRMWARE_STEP_REQUIREMENTS: Readonly<Record<FirmwareStepName, number | undefined>> = {
  save: undefined,
  install: 70,
  repair: 71,
  reset: 97,
  state: 69,
};

// The entries the firmware steps' functions are on, by the package names an application imports them by. The codec
// does not depend on either package, so they are named here and not imported: the remote package's tests hold every
// name to a function on its entry. Each name is put together from the scope and the package, so no line of the codec
// holds another package's specifier whole: the check that the codec imports nothing of the transport looks for that
// specifier in quotes, and it stays a check with no exception to list.
const SDK_SCOPE = '@freeharmony-sdk';
const USB_ENTRY = `${SDK_SCOPE}/usb`;
const REMOTE_ENTRY = `${SDK_SCOPE}/remote`;
const REMOTE_WRITE_ENTRY = `${SDK_SCOPE}/remote/write`;

/**
 * The firmware steps of the Harmony One and of the Harmony 600, 650, 665 and 700, which take the same five functions:
 * the firmware read as the application in external flash on the One and in the processor's own flash on the others,
 * `FIRMWARE_PLACES` in the remote package; the install, the repair and the reset through the remote's adoption record;
 * and the state from the version block.
 */
const VERSION_BLOCK_FIRMWARE_STEPS: readonly FirmwareStepPlan[] = [
  { step: 'save', function: { name: 'readFirmware', entry: REMOTE_ENTRY } },
  { step: 'install', function: { name: 'installFirmware', entry: REMOTE_WRITE_ENTRY } },
  { step: 'repair', function: { name: 'repairRemote', entry: REMOTE_WRITE_ENTRY } },
  { step: 'reset', function: { name: 'resetRemote', entry: REMOTE_WRITE_ENTRY } },
  { step: 'state', function: { name: 'firmwareState', entry: USB_ENTRY } },
];

/**
 * The Harmony 300's and 350's: the firmware read as the file `/fw/normalmode`; no install, since nothing of the FHSDK
 * writes that file, and so no repair; the reset as the configuration step alone, `resetRemote` through the remote's
 * record; and the state from the product string on the bus, since `openHarmony` does not open these two.
 */
const FILE_FAMILY_FIRMWARE_STEPS: readonly FirmwareStepPlan[] = [
  { step: 'save', function: { name: 'readFileFamilyFirmware', entry: REMOTE_ENTRY } },
  { step: 'install' },
  { step: 'repair' },
  { step: 'reset', function: { name: 'resetRemote', entry: REMOTE_WRITE_ENTRY } },
  { step: 'state', function: { name: 'firmwareStateOfProduct', entry: USB_ENTRY } },
];

/**
 * The Harmony Touch's: the state from its identity file, and nothing else. Its firmware is not read since no name of
 * its native program serves it, `reference/remotes/harmony-touch/firmware.md`; and its repair has no function, since
 * it keeps no copy for a repair mode to put back and its recovery requests are a rail's own tier, sent one at a time by
 * a script, `reference/architectures/harmony-touch/firmware.md` "Recovery". The install and the reset take their
 * requirements' sentences.
 */
const TOUCH_FIRMWARE_STEPS: readonly FirmwareStepPlan[] = [
  {
    step: 'save',
    why: 'No name of the Touch\'s native program serves its firmware: /fw/otaupdate takes a package and has no length '
      + 'slot, and no name reaches a flash partition, so Logitech\'s signed package for the version the remote reports '
      + 'stands for it.',
  },
  { step: 'install' },
  {
    step: 'repair',
    why: 'The Touch keeps no copy of firmware for a repair mode to put back; its recovery requests, the abort of a '
      + 'sync, the delete of its stored documents and the restart, are behind a rail of their own, and no function an '
      + 'application calls sends them.',
  },
  { step: 'reset' },
  { step: 'state', function: { name: 'firmwareStateOfIdentity', entry: USB_ENTRY } },
];

/**
 * **A model's firmware steps from its family's plans**, `ModelProperties.firmwareSteps`: each plan with its
 * requirement's status on the model, read from the requirement data as `requirementState` gives it, and whether it is
 * offered by the rule `FirmwareStep` states. A step whose requirement is not met takes the requirement's own sentence
 * as its why, the same string, so the two cannot say different things.
 */
function firmwareStepsOf(model: BenchModel, plans: readonly FirmwareStepPlan[]): FirmwareStep[] {

  return plans.map((plan) => {

    const number = FIRMWARE_STEP_REQUIREMENTS[plan.step];
    const done = plan.function === undefined ? {} : { function: plan.function };

    if (number === undefined) {
      const offered = plan.function !== undefined;
      return {
        step: plan.step,
        ...done,
        offered,
        ...(offered || plan.why === undefined ? {} : { why: plan.why }),
      };
    }

    const state = requirementState(model.key, number);
    const met = state.status === 'met';
    const offered = met && plan.function !== undefined;
    const why = offered ? undefined : met ? plan.why : state.why;

    return {
      step: plan.step,
      ...done,
      requirement: number,
      status: state.status,
      offered,
      ...(why === undefined ? {} : { why }),
    };

  });

}

/**
 * The properties a family states for every model it serves, beyond the model table: the Harmony One's repair mode, the
 * 600 family's three activity keys and its repair mode, the no screen family's one activity on its Watch TV key, its
 * missing screen and its repair mode, and the Harmony Touch's
 * favourites limit and its touch screen; and each of the four its firmware steps. A family not named here states none,
 * which leaves the fields out. Each value that is a reference page's and not a constant the family builds with names
 * the page.
 */
function familyProperties(family: AnyFamily | undefined): FamilyStated {
  if (family === ONE) {
    return {
      // Off, Play and OK each measured to enter it on a unit, Off's code inferred from the one code the key table leaves
      // unnamed; read in the bootloader and safe mode of 3.4. The stored copy at 0x3D0000 stays after an
      // install, which copies it to the application's place, and its header states its version.
      repairMode: {
        enteredByHolding: [
          { name: 'Off', key: 'Off' },
          { name: 'Play', key: 'Play' },
          { name: 'OK', key: 'Select' },
        ],
        leftByRestart: true,
        configurationReadable: true,
        configurationWritable: true,
        installsStagedFirmware: true,
        keepsStagedCopy: true,
      },
      firmwareSteps: VERSION_BLOCK_FIRMWARE_STEPS,
      references: ['reference/architectures/harmony-one/firmware.md#safe-mode-the-bootloader-and-recovery'],
    };
  }

  if (family === FOUR_SLOT) {
    return {
      activityKeys: Object.keys(ACTIVITY_KEYS),
      // Read in the bootloader and in every safe mode image of the four models, Play and OK each tried on a remote of
      // each. The key of scan code 0x06 is the firmware's word alone, and stays out since nobody knows
      // which key gives it.
      repairMode: {
        enteredByHolding: [
          { name: 'Play', key: 'Play' },
          { name: 'OK', key: 'Select' },
        ],
        leftByRestart: true,
        configurationReadable: true,
        configurationWritable: true,
        installsStagedFirmware: true,
        keepsStagedCopy: true,
      },
      firmwareSteps: VERSION_BLOCK_FIRMWARE_STEPS,
      references: ['reference/architectures/harmony-600-650-700/firmware.md#safe-mode'],
    };
  }

  if (family === NO_SCREEN_FAMILY) {
    return {
      // The family builds one activity, started by the Watch TV key, the only key either model's face gives one.
      activitiesAtMost: 1,
      activityKeys: ['Watch TV'],
      panel: 'none',
      touch: false,
      // Read in the bootloader and safe mode of both models. Play held at power on was tried on a Harmony 300 and
      // entered safe mode, its configuration read there; Power and OK, and any key on a Harmony 350, are not tried.
      // A staged copy's file can be written and not read, so neither whether one is held nor its version can be
      // known off the remote.
      repairMode: {
        enteredByHolding: [
          { name: 'Play', key: 'Play' },
          { name: 'Power', key: 'Power' },
          { name: 'OK', key: 'Select' },
        ],
        leftByRestart: true,
        configurationReadable: true,
        configurationWritable: true,
        installsStagedFirmware: true,
        keepsStagedCopy: false,
      },
      firmwareSteps: FILE_FAMILY_FIRMWARE_STEPS,
      references: [
        'reference/how-a-harmony-works.md#a-remote-with-no-screen-holds-exactly-one-activity',
        'reference/architectures/harmony-300-350/firmware.md#safe-mode-and-recovery',
      ],
    };
  }
  if (family === HARMONY_TOUCH_FAMILY) {
    return {
      favourites: FAVOURITES_LIMIT,
      touch: true,
      textOnBackground: { colour: 'white', leastContrast: TOUCH_BACKGROUND_CONTRAST },
      firmwareSteps: TOUCH_FIRMWARE_STEPS,
      references: [
        'reference/remotes/harmony-touch/display.md',
        'reference/remotes/harmony-touch/firmware.md',
        'reference/architectures/harmony-touch/firmware.md#recovery',
      ],
    };
  }
  return {};
}

/**
 * The display pages of the two models without a screen, which state that they have none; named per model so each
 * answer points at its own model's page.
 */
const DISPLAY_PAGES: Readonly<Partial<Record<BenchModelKey, string>>> = {
  'harmony-300': 'reference/remotes/harmony-300/display.md',
  'harmony-350': 'reference/remotes/harmony-350/display.md',
};

/**
 * The architecture a remote of the model reports for itself where the model table has no record: the Harmony Touch's
 * 17, which `SCREEN_SIZES` holds its screen under, `reference/remotes/harmony-touch/README.md`. Only used to find the
 * screen; the property `architecture` stays the model table's.
 */
const REPORTED_ARCHITECTURE: Readonly<Partial<Record<BenchModelKey, number>>> = { 'harmony-touch': 17 };

/** The languages a document of the family may state, English first: the family's files, or English alone. */
function languagesOf(family: AnyFamily): readonly string[] {
  return family.languages === undefined ? [DEFAULT_LANGUAGE] : [...family.languages()];
}

/**
 * The values of a command's tuning a family's build takes, each with its range, in the order a document states them:
 * the registry's answer per value, `sendingRange`, gathered, so no family is asked by name here.
 */
function commandTuningOf(family: AnyFamily): Partial<Record<RecipeSendingValue, SendingRange>> {

  const taken: Partial<Record<RecipeSendingValue, SendingRange>> = {};

  for (const value of SENDING_VALUES) {
    const range = sendingRange(family, value);
    if (range !== undefined) taken[value] = range;
  }

  return taken;

}

/** Putting devices on the device keys, a short and a long press each: impossible on a model that has none. */
const DEVICE_KEYS_REQUIREMENT = 39;

/**
 * **A model's device keys**, `ModelProperties.deviceKeys`: the no screen family's four from its table, with the drawing's
 * word for each on `skin`'s printing where the family names one; none for a model whose R39, putting devices on the
 * device keys, is impossible, which is a model without them, the requirement's page saying so; undefined otherwise,
 * where it is not known. Asked of the family and of the requirement's status, never of a model by name.
 */
function deviceKeysOf(model: BenchModel, family: AnyFamily | undefined): ModelProperties['deviceKeys'] {

  if (family === NO_SCREEN_FAMILY) {
    const words = NO_SCREEN_DEVICE_KEY_WORDS[model.skins[0]!];
    return DEVICE_KEYS.map((one, place) => {
      const key = words?.[place];
      return {
        place,
        name: one.place,
        ...(key === undefined ? {} : { key }),
        presses: ['short', 'long'],
      };
    });
  }

  if (requirementState(model.key, DEVICE_KEYS_REQUIREMENT).status === 'impossible') return [];

  return undefined;

}

/** A model's properties, from the model table, its family and the pages named. */
function propertiesOf(model: BenchModel): ModelProperties {
  const record = modelForSkin(model.skins[0]);
  const family = familyOfBenchModel(model);
  const own = familyProperties(family);
  const screenArchitecture = record?.architecture ?? REPORTED_ARCHITECTURE[model.key];
  const screen = screenArchitecture === undefined ? undefined : SCREEN_SIZES[screenArchitecture];
  const display = DISPLAY_PAGES[model.key];
  const references = [...(own.references ?? []), ...(display === undefined ? [] : [display])];
  const favourites = record?.favourites ?? own.favourites;
  const panel = record?.panel ?? own.panel;
  const touch = record?.touch ?? own.touch;
  const deviceKeys = deviceKeysOf(model, family);
  return {
    ...(record === undefined ? {} : { architecture: record.architecture, maxDevices: record.maxDevices }),
    ...(family === undefined ? {} : { family: { name: family.name, kind: familyKind(family) } }),
    ...(favourites === undefined ? {} : { favourites }),
    ...(panel === undefined ? {} : { panel }),
    ...(screen === undefined ? {} : { screen: { width: screen.width, height: screen.height } }),
    ...(touch === undefined ? {} : { touch }),
    longPress: model.skins.some((skin) => hasLongPress(skin)),
    ...(own.activitiesAtMost === undefined ? {} : { activitiesAtMost: own.activitiesAtMost }),
    ...(own.activityKeys === undefined ? {} : { activityKeys: own.activityKeys }),
    ...(deviceKeys === undefined ? {} : { deviceKeys }),
    ...(own.textOnBackground === undefined ? {} : { textOnBackground: own.textOnBackground }),
    // The languages the family has the remote's own words in, English where it states none, and a remote with no
    // screen shows none.
    ...(family === undefined || panel === 'none' ? {} : { languages: languagesOf(family) }),
    ...(family === undefined ? {} : { commandTuning: commandTuningOf(family) }),
    ...(own.repairMode === undefined ? {} : { repairMode: own.repairMode }),
    ...(own.firmwareSteps === undefined ? {} : { firmwareSteps: firmwareStepsOf(model, own.firmwareSteps) }),
    references,
  };
}

/**
 * **The drawing of each printing's face**, by the skin a remote of it reports: the key of `MODELS` in
 * `@freeharmony-sdk/silhouettes`, for the skins of `BENCH_MODELS` a drawing exists of. A skin left out has no drawing.
 *
 * @privateRemarks
 * A table and not a lookup, since the codec does not depend on the drawings' package, which depends on it for its
 * tests. `packages/silhouettes/test/models.test.ts` holds it to the drawings both ways: every skin here names a
 * drawing that serves that skin, and every bench skin a drawing serves is here. The Harmony 300's two printings have
 * two drawings, `h300` for 78 and `h300eu` for 79, the colour keys and the favourites block differing; 78 is no bench
 * skin, so only 79 is here. The Harmony Elite and the Hub have none.
 */
const SILHOUETTES: Readonly<Record<number, string>> = {
  17: 'h885',
  22: 'h525',
  45: 'h785',
  54: 'one',
  59: 'one',
  66: 'h700',
  67: 'h515',
  69: 'h700',
  71: 'h600',
  72: 'h650',
  73: 'h600',
  74: 'h650',
  75: 'h665',
  79: 'h300eu',
  99: 'touch',
  104: 'h350',
};

/**
 * What `capabilitiesOf` is asked about: a model's key, `harmony-650`; a skin a remote reported, 74; a model by name and
 * skin, `{ name: 'Harmony 650' }`, as a document states it; or a document itself, by the model it states.
 */
export type ModelAsked =
  | BenchModelKey
  | number
  | ModelNamed
  | { readonly model: ModelNamed };

/**
 * The skin a name goes with where none is given: the one the registry chooses for it, "Harmony 650" 72, or for a bench
 * model no family serves, the first of its skins whose name it is. Undefined for a name no model has.
 */
function skinOfName(name: string): number | undefined {

  try {
    return chooseByModel({ name }).skin;
  } catch (error) {
    if (!(error instanceof NoFamilyError)) throw error;
  }

  // A model in the table no family serves, the Harmony 525, or a bench model outside the table, the Harmony Elite.
  const bench = BENCH_MODELS.find((one) => one.name === name);
  if (bench !== undefined) return bench.skins.find((skin) => (nameOfSkin(skin) ?? bench.name) === name);

  return undefined;

}

/**
 * The bench model asked about and the skin it was asked by: the skin itself, a key's first skin, or a document's or a
 * name's skin, stated or chosen by the registry. Undefined where it names no bench model; a name and a skin of two
 * models are refused, `ModelMismatchError`.
 */
function askedModel(asked: ModelAsked): { readonly model: BenchModel; readonly skin: number } | undefined {

  if (typeof asked === 'number') {
    const model = benchModel(asked);
    return model === undefined ? undefined : { model, skin: asked };
  }

  if (typeof asked === 'string') {
    const model = benchModel(asked);
    return model === undefined ? undefined : { model, skin: model.skins[0]! };
  }

  const named = 'model' in asked ? asked.model : asked;

  // The one judgement of the pair, so this and `recipe.create` refuse it alike.
  const disagreement = modelsDisagree(named);
  if (disagreement !== undefined) throw disagreement;

  const skin = named.skin ?? skinOfName(named.name);
  if (skin === undefined) return undefined;

  const model = benchModel(skin);
  if (model === undefined) return undefined;

  // A name that is no model's beside a skin that is: the pair names no remote, and nothing is answered for it.
  if ((nameOfSkin(skin) ?? model.name) !== named.name) return undefined;

  return { model, skin };

}

/**
 * **What a model is and how far the SDK serves it**: its properties, whether `buildFromRecipe` builds a document of
 * it, the model a document of it is made for, `recipeModel`, the drawing of its face, and the status of every
 * requirement on it, for the models of `BENCH_MODELS`. Asked by the model's key, by a skin a remote of it reported, by
 * a model's name with or without its skin, or by a document; undefined where what is asked names none of those models,
 * a remote these statuses were never judged for: a skin the libraries hold no such model for, the Harmony 300's US
 * printing, 78, among them, and a name no model has. **A name and a skin of two different models are refused**,
 * `ModelMismatchError`, naming both.
 *
 * @privateRemarks
 * A bench model.
 */
export function capabilitiesOf(asked: ModelAsked): ModelCapabilities | undefined {

  const found = askedModel(asked);
  if (found === undefined) return undefined;

  const { model, skin } = found;

  // Whether the build takes the model is the registry's question, the one the build's own refusal asks, so the two
  // cannot disagree; a model no family serves builds nothing.
  const family = familyOfBenchModel(model);
  const builds = family !== undefined && buildsFromRecipe(family);
  const silhouette = SILHOUETTES[skin];

  return {
    key: model.key,
    name: model.name,
    skins: model.skins,
    // The registry's name beside the skin, which is the name `recipe.create` takes with it; a bench model the
    // registry does not know, the Elite and the Hub, by its own.
    recipeModel: {
      name: nameOfSkin(skin) ?? model.name,
      skin,
    },
    ...(silhouette === undefined ? {} : { silhouette }),
    properties: propertiesOf(model),
    builds,
    requirements: REQUIREMENTS.map((requirement) => ({ requirement, state: requirementState(model.key, requirement.number) })),
  };

}

