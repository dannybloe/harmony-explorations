/**
 * **A setup made with other software, taken over: the beginning.** A configuration read off a remote says which
 * devices it drives, by the names a person gave them, which codes each sends, as numbers, and which activities there
 * are. It does not say which make and model a device is, nor what any of its commands is called. So a takeover is
 * begun here, `beginTakeover`, as data an application shows a person: the devices and the activities found, and what
 * is still open, each device to choose from a source of devices and each name that could not be read. The person
 * chooses each device, one by one, and each choice is held against the remote, `choiceFit`: how many of the codes
 * the remote sends for the device are in the code set of the device chosen.
 *
 * **Why the person chooses.** Finding a device from its codes alone needs every code set of the archive in hand,
 * which an application that reads the archive over the network does not hold; one device's code set, the one a person
 * picked, it does. The check is the same comparison turned round: not "which of 54610 code sets holds these numbers"
 * but "does this one".
 *
 * **A build of ours names its own choices.** Its configuration carries our record, which names per device
 * the catalogue device the document stated and per activity its type, so a takeover of it offers those as the choices
 * made, and a document lost on the application's side is taken over again with nothing looked up; the person may still
 * choose otherwise, and everything else is read off the configuration as for any other.
 *
 * **What a code's number is.** A configuration holds a code as the rhythm its lamp blinks, and the reader of that
 * rhythm gives the number it spells, `recordKey`: the frame reader's for a code whose bit is the length of a flash or
 * a pause, and the rhythm table's for a biphase code, whose bit is where the flash sits in its cell. The archive
 * writes the same number inside a command's keycode, and a code a keycode states two numbers for reads as the first,
 * the one its press starts with. Both are compared as `codeKey` writes them, since the archive pads a number to whole
 * nibbles and the reader does not. **A code sent in several fields**, as an RC-6 shaped long toggle code or an RC5Ex
 * code of two parts is, is its fields together, as `fieldsKey` writes them. **A code two families read as two
 * numbers**, `Magnavox 13 Bit` and `Philips 13 Bit`, is both readings, and a chosen device's keycode of either family
 * is written the same way, `keycodeKeys`, so the device holds the code under its own family's number. A code that
 * reads no way has no number and takes no part in the count. **A device may still have codes and next to no
 * number**, where its codes are of a rhythm no reading reaches. A choice for a device whose codes spell no number at
 * all is held against nothing, and `choiceFit` answers `not-checked` for it rather than a count of none of none, so an
 * application says the choice could not be checked.
 *
 * **Each code is also read as the runs its record holds**, `TakeoverCode.kept`, so a code no device chosen sends is
 * kept as the remote had it: word for word and never joined, since that is what every class 1 record of
 * the lab's images gives back written again, `reference/config-format/infrared-records.md`, "For a writer". A class 5
 * record, a Harmony 525's, 515's or 555's, is not. With each code comes the label its device's own screen draws for
 * it, and with each device the codes its power and its inputs are switched by, which name a device kept on its own
 * codes, `finishTakeover`.
 *
 * **An activity's devices are read from its start and from its keys together.** The start states the devices it
 * switches on, in the order it switches them, the input each is put on, and the devices it switches off,
 * `activityStartWrites`; the keys say which devices it sends a command to. Neither is all of it alone: read from the
 * build of a setup whose document is known, the keys left out a device that is switched on and put on an input and
 * sent no key in three of five activities, and a start says nothing of a device that is left on between activities.
 * An input is given as the value the configuration writes and the numbers of the codes that switch to it, since the
 * configuration states no input's name; the name comes with the device chosen. **An activity no record holds** is
 * read by its remote's family, `Family.ownActivities`: the Harmony 300's and 350's Watch TV, one list on its key, read
 * into the devices it switches in order, the inputs it writes and the device whose map it ends in, and what of it was
 * not read is said with it, `TakeoverActivity.readByFamily`.
 *
 * **What a key and a screen entry run is read as steps**, `TakeoverStep`: each code it sends and each wait of its own
 * between them, so a key or an entry that runs several codes, a sequence a person made, comes with its pauses. A wait
 * that belongs to the code before it, the quantity every send list of the Harmony One's and of the Harmony 600, 650
 * and 700's carries, is the device's own and no step, `QueuedStep.followsSend`. **An activity's extra steps** are read
 * the same way, off the lists its start and its leave handler call, where its remote's family says its compiles keep
 * them, `Family.readsActivitySteps`: the Harmony One's and the Harmony 600, 650 and 700's, read on one Harmony One
 * compile and one Harmony 650 compile holding them. Elsewhere they are `'not-read'`. A step running a sequence, which
 * our builds call as a copy of the sequence's list, is read as a run of the commands and pauses it runs,
 * `TakeoverActivityStep`, since no configuration names the sequence.
 *
 * **An activity's screen is read through its remote's family**, `Family.activityScreenItems`: the entries of the screen
 * the activity shows while it runs, each with the label drawn and what it runs. Read on the Harmony One and the
 * Harmony 600, 650 and 700; a family that does not read it yet, the Harmony 880 and 885's, leaves it not read, and the
 * Harmony 300 and 350 show an activity no screen.
 *
 * **A device's own map and its own screen are read as the remote holds them**, `TakeoverDevice.keys` and
 * `TakeoverDevice.screen`: the device mode record's own tagged list, a key's press alone, and its pages, never a map
 * made up from what the activities agree on, `reference/how-a-harmony-works.md`. **How a device is moved between its
 * inputs** is read move by move off its input variable, `TakeoverDevice.variables`, following every variable of its
 * own a move writes, so an input reached by several codes, by a code another input shares or by none comes with what
 * the remote does for it.
 *
 * **An activity's favourite channels** are read through its remote's family, `Family.activityFavourites`: the page its
 * working screen opens them on, each entry's channel read off what it runs, `channelOfList`, and the codes it sends,
 * `TakeoverActivity.favourites`. Read on Logitech's compiles of a Harmony One and a Harmony 650 holding favourites.
 *
 * **A device's key**, on a remote with a key per device and no screen, a Harmony 300's or 350's, is read off its group
 * by its remote's family, `TakeoverDevice.key`, since a document for those remotes states it for every device.
 *
 * **A remote given documents rather than a configuration**, a Harmony Touch, is taken over through the same two calls:
 * `beginTakeover` is handed its documents, `TakeoverDocuments`, as `readHeld` gives them from its adoption record, and
 * asks the family that serves its model, `DocumentFamily.takeover`, which reads them and keeps them on the takeover,
 * `Takeover.documents`, for `finishTakeover` to finish from. So an application calls the same two functions whatever
 * the model, and what differs lives behind the family. **What such a takeover states**: the documents name each device's
 * maker and model, `TakeoverDevice.named`, the search a person's choice starts from, and each activity's
 * type; its devices' codes, power and inputs as here. Its maps, screens and steps it does not read into this form,
 * since its family takes them over from the documents themselves: a device's `keys` and `screen` and an activity's
 * `screen`, `start` and `end` are `not-read`, and an activity's `keys` empty.
 *
 * **Which models**: the configurations whose devices and codes the readers read, a Harmony One, 600, 650 and 700's
 * among them, and the documents of a Harmony Touch; what each reader covers is its own to say. Nothing here builds,
 * and nothing reads the disk.
 */
import { ARCHIVE_SOURCE_NAME, type CarriedDevice, type FoundDevice } from '../catalogue/search.ts';
import { Container, EVENT_MASK, EVENT_PRESS } from '../container/gspm.ts';
import { ourRecord, OurRecordError } from '../container/ourrecord.ts';
import { deviceScreenItems, type DeviceScreenItem } from '../compose/activityroles.ts';
import { familyOf, familyOfModel } from '../families/registry.ts';
import { NotBuiltError } from '../support/contract.ts';
import type { ActivityKeyState, OwnActivity } from '../families/family.ts';
import { EditError } from '../edit/edit.ts';
import {
  IR_CLASS_STREAM,
  IR_POINTERS_PER_GROUP,
  IR_QUANTITY_OPCODE,
  IrEncodeError,
  irBlockWords,
  irBuildRecord,
  irCarrier,
  irClass,
  irGroups,
  irHeaderPointers,
  irRecordStart,
} from '../infrared/ir.ts';
import { pulsesOfWords } from '../infrared/irda.ts';
import type { Pulse } from '../infrared/irframe.ts';
import { channelOfList } from '../shared/channels.ts';
import { numberSenders } from '../container/tables.ts';
import { isCutOf } from '../shared/cutnames.ts';
import { learnedBlock } from '../shared/infrared.ts';
import { sameBytes } from '../support/bytes.ts';
import { CODE_FROM_A_CONFIGURATION, pulsesOfRun, runOfPulses, type RecipeLearnedCode } from './recipe.ts';
import { CODE_LEARNED } from './learning.ts';
import {
  codeReadings, keycodeCarriers, keycodeKeys, keycodeReadingKinds, nearCarrier, readingKinds, recordKey, sameKind,
} from '../infrared/stated.ts';
import { SCAN_CODE_MASK, SEND_INFRARED } from '../inventory/instructions.ts';
import { activities, deviceModeMaps, devices, type InfraredCode, infraredCodesPerList } from '../inventory/inventory.ts';
import { actionListSteps, activityStartWrites, type QueuedStep } from '../inventory/activities.ts';
import { ComposeError } from '../support/refusal.ts';
import type { DocumentFamily } from '../families/document.ts';
import { deviceIdentifiers, deviceTimings, INPUT_PROPERTY, POWER_PROPERTY } from '../inventory/power.ts';
import type { DeviceTiming } from '../catalogue/driving.ts';
import { deviceVariables } from '../inventory/statevariables.ts';
import { SILENT_WRITE, STATE_WRITE_BASE } from '../container/actions.ts';
import {
  ACTION_LIST_INDEX_OPCODE, HANDLER_TAG_ENTER, HANDLER_TAG_LEAVE, handlerSets, modeRecords, stateRecords, taggedList,
} from '../container/sections.ts';

/** One device of a setup being taken over. */
export interface TakeoverDevice {
  /** Its place among the takeover's devices, which the activities and the open items name it by. */
  readonly index: number;
  /** The name the remote shows for it; undefined where the configuration states none that could be read. */
  readonly name: string | undefined;
  /** How many codes the configuration holds for it. */
  readonly codes: number;
  /**
   * The numbers its codes spell, each once, as `recordKey` writes one: what a choice of device is held against. A
   * number as `codeKey` writes it, the fields of a code stated in several, or both readings of a code two families
   * read as two numbers. Fewer than `codes` where two codes spell one number or a code reads no way; empty for a
   * device that sends nothing.
   */
  readonly numbers: readonly string[];
  /**
   * **Each of its codes**, in the order its infrared group holds them, the place a step names one by,
   * `TakeoverStep.code`: the number it spells, the code held as pulses where reading it and writing it again gives
   * the code back, and the label the device's own screen draws for it. What a takeover keeps of a code no chosen device
   * holds.
   */
  readonly stored: readonly TakeoverCode[];
  /**
   * The codes its power sends, by their places among `stored`: those sent where its power is switched on and those
   * where it is switched off, each once in the order sent. Empty where the configuration switches it neither way.
   */
  readonly power: { readonly on: readonly number[]; readonly off: readonly number[] };
  /**
   * **What switching it on puts back without sending anything**: each of its own variables its power on list writes
   * behind the silent flag, by the name the configuration gives the variable, as `TakeoverVariable.name`, and the value
   * written, in the order written. Logitech's compiles write so the input a device comes on at, the catalogue's
   * `power.onReset`, so the remote's remembered input is where the device is after it comes on: a Plasma's input type
   * on the Harmony 650, a television's input and input type on the Harmony One. Absent where its power on writes none.
   */
  readonly resets?: readonly { readonly variable: string; readonly value: number }[];
  /**
   * The codes that put it on each of its inputs, by their places among `stored`, one list per input value the
   * configuration keeps for it, counted from 0; an input reached by no code has an empty list. Empty where the
   * configuration keeps no input for it.
   */
  readonly inputs: readonly (readonly number[])[];
  /**
   * **How the configuration moves it between its inputs**, move by move: its input variable, and every variable of its
   * own a move to an input writes, followed to the end, a state the device keeps such as which screen a television
   * shows, each as `TakeoverVariable` states it. What `inputs` sums up per input, here with every step in its order,
   * so a device kept on its own codes is moved as the remote moved it, `finishTakeover`. The input variable first;
   * empty where the configuration keeps no input for it.
   */
  readonly variables: readonly TakeoverVariable[];
  /**
   * **What each key of its own map sends in device mode**, by the key's scan code, in the map's order: the device's map
   * as the configuration states it, never one made up from what the activities send it, `reference/how-a-harmony-works.md`.
   * A key whose press sends nothing is not listed, so a key of the remote's that is not here does nothing in device
   * mode. A key may send a command of another device. `not-read` where the configuration keeps no device mode for the
   * device, one that sends nothing on any key or screen entry among them.
   */
  readonly keys: readonly TakeoverKey[] | 'not-read';
  /**
   * **Its favourite channels**, where its remote's family reads them off the device's own map, `Family.deviceFavourites`,
   * a Harmony 300's or 350's: each favourite key holding one, in the order of the family's favourite keys, by its place
   * in that order, counted from 0, and the key's scan code, with the channel as text, a leading zero kept, and what a press runs, one code per digit,
   * `TakeoverStep`. A key holding a channel is here and not among `keys`. Absent where the family reads none.
   */
  readonly favourites?: readonly {
    readonly place: number;
    readonly scan: number;
    readonly channel: string;
    readonly steps: readonly TakeoverStep[];
  }[];
  /**
   * **What each digit its favourite channels are sent through sends**, 0 to 9, where its remote's family reads them,
   * `Family.deviceDigits`, a Harmony 300's or 350's holding a favourite: the number sender's table the favourites go
   * through, which calls a list for every digit whichever digits the channels hold. So a device kept on its own codes
   * has a code for each digit a favourite channel may send, its commands named by no key. Absent where the family reads
   * none, or the device holds no favourite.
   */
  readonly digits?: readonly (readonly TakeoverStep[])[];
  /**
   * **The entries of its own screen in device mode**, in the order its pages show them, each with the label drawn and
   * what it runs, as `TakeoverActivity.screen` is read. `none` where the remote shows no screen, a Harmony 300's or
   * 350's; `not-read` where the configuration keeps no device mode for it, or its remote's family reads no device's
   * screen yet, an 880's or 885's.
   */
  readonly screen: readonly TakeoverScreenEntry[] | 'none' | 'not-read';
  /**
   * **The device key it is on**, on a remote with a key per device and no screen, a Harmony 300's or 350's: the key's
   * place and press as a document states them, read off its infrared group by its remote's family,
   * `Family.deviceKeyOf`. Absent on a remote that reaches a device through a screen, and for a device with no group.
   */
  readonly key?: { readonly place: number; readonly press: 'short' | 'long' };
  /**
   * **The catalogue device our record names for it**, where the configuration is a build of ours: the device as a search
   * finds one, to fetch, `fetchDevice`, and choose as it is, `TakeoverDeviceChoice.chosen`, or to show a person as the
   * choice already made, which they may change. Absent where the configuration carries no record this build reads, and
   * for a device the record names none for, one the document kept on the codes a remote stored.
   */
  readonly catalogue?: FoundDevice;
  /**
   * **Its delays as the configuration states them**, in milliseconds by the catalogue's member names, `DeviceTiming`:
   * the power on delay, the delay between devices, the delay between commands its power steps are sent at and the input
   * delay its input's own sends are sent at, each where the configuration states one that reads one way,
   * `deviceTimings`. Absent where it states none. What a takeover holds against what a build would give the device, and
   * states where the two differ, `finishTakeover`.
   */
  readonly timing?: TakeoverTiming;
  /**
   * **The maker, model and kind of device the remote names it as**, where its configuration states them, the documents of
   * a Harmony Touch: what a search for the device starts from, `findDevices`, a query of the catalogue's own words, so
   * that a person is offered first the device the remote was set up with and still chooses. Absent where
   * the configuration names no maker and model, a compiled configuration's, whose devices are named by a person.
   */
  readonly named?: { readonly manufacturer: string; readonly model: string; readonly type?: string };
  /**
   * **What our record says of a device made of learned commands**, where the configuration is a build of ours and the
   * document held such a device, `recipe.learnedDevice`: its maker and model as the person gave them and its kind as
   * Logitech numbers it, where the record states one. No catalogue holds such a device, so none is offered,
   * `catalogue`, and a takeover that chooses none for it keeps it on the codes the remote stored as a learned device
   * again, `finishTakeover`. Absent for every other device.
   */
  readonly learned?: { readonly manufacturer?: string; readonly model?: string; readonly type?: number };
  /**
   * **The identifier the configuration gives it**, on the Harmony 600, 650 and 700, whose configurations name a
   * device's delay variables by it, `deviceIdentifiers`: what the remote keeps a delay saved on it for this device under,
   * the key being its last digits. Kept by the takeover so a sync can name a saved delay by the document's device,
   * `TakenOver.formerIdentifiers`; never built into a configuration, whose devices take identifiers of ours. Absent
   * where the configuration names none.
   */
  readonly identifier?: number;
}

/**
 * **A device's delays as a configuration states them**, `TakeoverDevice.timing`, in milliseconds, each member absent
 * where the configuration states none that reads one way.
 */
export type TakeoverTiming = Readonly<Partial<Pick<DeviceTiming, 'powerOnDelay' | 'interDeviceDelay' | 'interKeyDelay' | 'inputDelay'>>>;

/** Milliseconds in a tenth of a second, the unit a configuration stores a delay in. */
const MS_PER_TENTH = 100;

/**
 * **One of a device's own variables as the configuration moves it**, `TakeoverDevice.variables`: its input, `Input`, or a
 * state the device keeps, by the name the configuration gives the variable, how many values it takes, counted from 0,
 * and each move it makes. A move runs where the variable is set to `to`: `from` a value, for one run only where the
 * variable held that value, `any` for one run whatever it held, the held value included, and `changed` for one run only
 * where the value changes, `reference/config-format/state.md`. A move's steps in order: a code of the device by its place
 * among `TakeoverDevice.stored`, a wait of its own in tenths of a second, a wait following a code being the code's own
 * and no step, or another of the device's variables set to a value, which runs that variable's move in turn.
 */
export interface TakeoverVariable {
  readonly name: string;
  readonly values: number;
  readonly moves: readonly {
    readonly from: number | 'any' | 'changed';
    readonly to: number;
    readonly steps: readonly (
      | { readonly code: number }
      | { readonly pause: number }
      | { readonly variable: string; readonly value: number }
    )[];
  }[];
}

/**
 * One code of a device, `TakeoverDevice.stored`.
 */
export interface TakeoverCode {
  /** The number it spells, as `TakeoverDevice.numbers` writes one; absent where it reads no way. */
  readonly number?: string;
  /**
   * The code held as pulses, its runs read off the record word for word, its source the configuration's,
   * `CODE_FROM_A_CONFIGURATION`; absent where the record does not come back whole written from them, a class 5 record
   * of a Harmony 525, 515 or 555 among them, `reference/config-format/infrared-records.md`, "For a writer".
   */
  readonly kept?: RecipeLearnedCode;
  /** The label the device's own screen draws for the item sending it alone; absent where none does. */
  readonly label?: string;
}

/** One activity of a setup being taken over. */
export interface TakeoverActivity {
  readonly index: number;
  /**
   * The name the remote shows for it; undefined where none could be read. On a build of ours whose record names it, the
   * record's name, which is whole where the build drew it cut short with `..`.
   */
  readonly name: string | undefined;
  /**
   * The devices it uses, by their `TakeoverDevice.index`: those its start switches on, in that order, then those it
   * only puts on an input, then those it only sends a command to.
   */
  readonly devices: readonly number[];
  /** The devices its start switches on, in the order it switches them. */
  readonly switchesOn: readonly number[];
  /** The devices its start switches off. */
  readonly switchesOff: readonly number[];
  /** The input its start puts a device on, one per device it states one for. */
  readonly inputs: readonly TakeoverInput[];
  /**
   * What its keys send while it runs, per device: the numbers of the codes, each once, as `TakeoverDevice.numbers`
   * writes them. Which device the volume keys go to and which the channel keys is read from these, once each
   * device is chosen and its commands have names.
   */
  readonly sends: readonly TakeoverSends[];
  /**
   * What each key of its map sends when pressed, by the key's scan code, in the map's order: what a key a person chose
   * otherwise is found by, held against what a build of the document gives the same key.
   */
  readonly keys: readonly TakeoverKey[];
  /**
   * The entries of the screen it shows while it runs, in the order the screen shows them, page by page: what screen
   * entries a person chose are found by, held against what a build of the document puts on the activity's screen.
   * `none` where the remote shows an activity no screen, a Harmony 300's or 350's; `not-read` where the screen was not
   * read, since the remote's family reads no activity's screen yet, a Harmony 880's or 885's, no family serves the
   * remote, or the reading found no working screen for the activity or refused the configuration.
   */
  readonly screen: readonly TakeoverScreenEntry[] | 'none' | 'not-read';
  /**
   * **The favourite channels it shows**, where its remote's family reads them, `Family.activityFavourites`: the page its
   * working screen opens them on, by the word drawn on what opens it, "Favorites" on a Harmony One and "Favorite
   * Channels" on a Harmony 650, and the page's entries in its order, `TakeoverFavourite`. A favourite belongs to a device
   * and shows in every activity that changes channels with it, so each such activity has its page. Absent where the
   * activity shows none, and where its family reads none: the Harmony 300's and 350's favourites are keys of a device's
   * own map, `TakeoverDevice.favourites`.
   */
  readonly favourites?: { readonly label: string; readonly entries: readonly TakeoverFavourite[] };
  /**
   * **The extra steps its start runs**, beyond switching its devices and putting them on their inputs, in order,
   * `TakeoverStep`: each code its start sends of its own and each wait of its own, through the lists it calls and never
   * through a device's state, whose codes are the device's. `not-read` where the remote's family does not say its
   * compiles keep them there, `Family.readsActivitySteps`, which the Harmony One's and the Harmony 600, 650 and
   * 700's say.
   */
  readonly start: readonly TakeoverActivityStep[] | 'not-read';
  /** The extra steps its end runs, read off its leave list as `start` is off its start. */
  readonly end: readonly TakeoverActivityStep[] | 'not-read';
  /**
   * **The activity keys that start it**, by the names printed on them, in its remote's family's order, read through the
   * family, `Family.activityKeyEditor`: what a takeover states as the activity's key where a build would put it on
   * another, `RecipeActivity.activityKey`. Empty where no key starts it; absent where the remote's family has no
   * activity keys, the Harmony One's, 300's and 350's among them, or where no family serves the remote or its keys could
   * not be read.
   */
  readonly activityKeys?: readonly string[];
  /**
   * **Its type as our record states it**, Logitech's word, `WatchTV`, where the configuration is a build of ours, or as
   * the documents state it, a Harmony Touch's: the type to give it, `TakeoverActivityChoice.type`, unless a person
   * chooses another. Absent where the configuration carries no record this build reads, or the record names no activity
   * of this name.
   */
  readonly type?: string;
  /**
   * **What its remote's family reads of an activity the configuration keeps no record of**, `Family.ownActivities`:
   * the Harmony 300's and 350's Watch TV, one list on the key printed with its name. Its `type` is the key's, Logitech's
   * word for its kind, stated and not assumed. `endsIn` is the device whose own map it selects at its end, by its
   * `TakeoverDevice.index`, which is the map its keys then send from, since such an activity has no map of its own;
   * absent where that map is no device's. `unread` is what of it was not read, a closed list: `list`, nothing, since its
   * key runs no list of a shape the family reads; `step`, a step of that list by its place counted from 0, of no shape
   * the family reads or switching no device the takeover found; `end`, no map selected at its end that is a device's;
   * `wait`, a device it switches by a toggle keeping a wait of the activity's own after it that is not the device's
   * own power on delay, `TakeoverDevice.timing`, where a build writes the one delay in both places. Absent on an
   * activity read off a record.
   */
  readonly readByFamily?: {
    readonly type: string;
    readonly endsIn?: number;
    readonly unread: readonly (
      | { readonly part: 'list' }
      | { readonly part: 'step'; readonly step: number }
      | { readonly part: 'end' }
      | { readonly part: 'wait'; readonly device: number }
    )[];
  };
}

/**
 * **One favourite channel on an activity's page of them**, `TakeoverActivity.favourites`: the label its entry draws, the
 * channel it tunes as text, a leading zero kept, read off what the entry runs, `channelOfList`, and the device the
 * channel goes to, by its `TakeoverDevice.index`, the one every code it sends goes to; and what a press sends, in order,
 * the digits and the finish, `TakeoverStep`. `channel` absent where the entry tunes no channel so read, `device` absent
 * where its codes go to no one device found.
 */
export interface TakeoverFavourite {
  readonly label: string;
  readonly channel?: string;
  readonly device?: number;
  readonly steps: readonly TakeoverStep[];
}

/**
 * One step of what a key or a screen entry runs, in order: a code, by the device it goes to, a `TakeoverDevice.index`,
 * the number it spells and its place among the device's codes, `TakeoverDevice.stored`, each absent where the device
 * is not found or the code reads no way; or a wait of its own, in tenths of a second, a sequence's pause.
 *
 * **A pause is one wait however many devices it names**: a sequence's pause writes the wait once per device of the
 * activity, in a run, `compose/sequence.ts`, and the run is read as one pause. A run ends where the wait changes or a
 * device comes round again, so two pauses of one length in a row stay two, as they were written; a remote that writes
 * a long pause as several of a hundred tenths reads as several, which waits as long.
 */
export type TakeoverStep =
  | { readonly device?: number; readonly number?: string; readonly code?: number }
  | { readonly pause: number };

/**
 * **One extra step of an activity's start or end**, `TakeoverActivity.start`: a step as a key's are, `TakeoverStep`, or
 * a run of a sequence, `runs`, the steps of a list the step calls that runs more than one code, or a pause: what a step
 * running one of the activity's sequences builds to on the Harmony One and the 600, 650, 665 and 700, a call of a copy of
 * the sequence's list. The sequence's name is in no configuration; a takeover gives the run the name of the activity's
 * sequence of the same steps where its keys or screen run one, and a name of its own otherwise, which it says it made
 * up, `sequence-name-made-up`. A sequence of one command and no pause is told from a step sending the command by the
 * list called: the copy holds a call of the command's send list, where a command step calls that send list itself.
 */
export type TakeoverActivityStep = TakeoverStep | { readonly runs: readonly TakeoverStep[] };

/** One entry of an activity's screen, `TakeoverActivity.screen`. */
export interface TakeoverScreenEntry {
  /** The label the screen draws for it, its lines joined with a space; empty where it draws none that reads. */
  readonly label: string;
  /**
   * Whether the label is the one the device's own screen draws for the same command: the entry sends one code, and an
   * item of that device's own screen draws the same label and sends the same code. True is an entry showing a command
   * as its device shows it; false is a label of the entry's own, or a command its device's own screen does not show.
   */
  readonly deviceLabel: boolean;
  /** What a press of it runs, in order: one code for a command, several codes and their pauses for a sequence. */
  readonly steps: readonly TakeoverStep[];
  /**
   * The colour its picture shows behind it, where the remote's family reads pictures: a colour key by its name,
   * `SCREEN_COLOUR_KEYS`, another as `#rrggbb`, and `false` for none; absent where the family reads none.
   */
  readonly circle?: string | false;
  /**
   * The symbol its picture shows in place of a word, by the icon that stands for it, `SCREEN_SYMBOL_KEYS`, where the
   * family's reader recognises one.
   */
  readonly icon?: string;
}

/** One key of an activity's map, `TakeoverActivity.keys`. */
export interface TakeoverKey {
  /** The key's scan code on the remote the configuration was read from. */
  readonly scan: number;
  /**
   * Logitech's word for the key, the one a document names a key by, from the family of the remote the configuration
   * was read from; undefined where no family serves that remote, its family names no keys, or it names none at this
   * scan. A word holds on every model, where a scan is one family's.
   */
  readonly key?: string;
  /**
   * **The command a build lays on the key in device mode**, the first its remote's family's device map takes there,
   * `Family.deviceModeKeys`: what a code kept off this key is named where the key has no word, or where the keys a
   * build gives cannot be asked of a document, so that a build lays it on the same key again. On a Harmony 300 or 350,
   * whose keys cannot be asked so, it is how a kept device's map comes back. A key of a device's own map only,
   * `TakeoverDevice.keys`; undefined on an activity's key, where no family serves the remote, where its device map takes
   * no command at this scan, or where the build fills the key from a device it chooses by the devices' types, a Harmony
   * 300's or 350's volume keys.
   */
  readonly command?: string;
  /**
   * What its press runs, in order, `TakeoverStep`: one code for a command, and for a sequence a person put on the key
   * its codes and the pauses between them.
   */
  readonly steps: readonly TakeoverStep[];
}

/** The codes an activity's keys send to one device, `TakeoverActivity.sends`. */
export interface TakeoverSends {
  readonly device: number;
  readonly numbers: readonly string[];
}

/** One device put on an input by an activity's start. */
export interface TakeoverInput {
  readonly device: number;
  /**
   * The value the configuration writes for the input, counted from 0: the input's place among the device's inputs
   * as the software that built the configuration listed them.
   */
  readonly value: number;
  /** How many inputs the configuration keeps for the device: what `value` is a place among. */
  readonly of: number;
  /**
   * The numbers of the codes the device is sent when it is switched to this input, each once, as
   * `TakeoverDevice.numbers` writes them: what the input's name is found by in the device chosen. Empty where the
   * switch sends no code that reads as a frame, where the configuration sends nothing to reach the input, and for
   * a device with one input, which keeps no switch; several where the input is reached by codes sent in a row.
   */
  readonly numbers: readonly string[];
}

/**
 * One thing a takeover still needs of a person, a closed list an application words itself:
 *
 * * `choose-device`: which make and model the device is, chosen from a source of devices, or the statement that it
 *   is none of them, after which it keeps its codes as they are;
 * * `name-device` and `name-activity`: a name, where the configuration states none that could be read.
 */
export type TakeoverOpen =
  | { readonly need: 'choose-device'; readonly device: number }
  | { readonly need: 'name-device'; readonly device: number }
  | { readonly need: 'name-activity'; readonly activity: number };

/** A takeover begun: what was found in the configuration, and what is still open. */
export interface Takeover {
  readonly devices: readonly TakeoverDevice[];
  readonly activities: readonly TakeoverActivity[];
  /** What is still needed of a person, the devices first, in the configuration's order. */
  readonly open: readonly TakeoverOpen[];
  /**
   * **The documents the takeover was begun from**, on a remote given documents, a Harmony Touch: what its family
   * finishes it from, `finishTakeover`, which an application passes back unread. Absent on a takeover of a configuration.
   */
  readonly documents?: TakeoverDocuments;
  /**
   * **The remote's own settings its configuration holds**, by the names its family's settings give them, as the
   * family reads them back, `Family.readSettings`: how long the screen stays lit, whether the Remote Assistant greets
   * the remote at start and after an activity starts, whether its screen's sounds start on, the touch panel's level
   * the start sends and the clock's hours, on a Harmony One. Its welcome tour is no setting, and a takeover states
   * nothing of it.
   * `finishTakeover` states each where it differs from what a build of the document makes with nothing stated. Absent
   * where the configuration's family reads none back, and on a takeover of documents, whose family reads its own.
   */
  readonly settings?: Readonly<Record<string, boolean | number>>;
}

/**
 * **A remote's configuration as documents**, a Harmony Touch's, as `readHeld` gives them from its adoption record,
 * `HeldDocuments`, which is this shape: the model by the libraries' name, its skin where known, and the documents by
 * their key, as parsed JSON. What `beginTakeover` takes in place of a parsed configuration.
 */
export interface TakeoverDocuments {
  readonly kind: 'documents';
  readonly model: string;
  readonly skin?: number;
  readonly documents: unknown;
}

/**
 * **Begin the takeover of a configuration**: its devices with the numbers their codes spell, its activities with the
 * devices each uses, and what is still open. Every device is to be chosen; a device or an activity whose name could
 * not be read is to be named besides. **On a build of ours the choices come offered**, from our record: each device's
 * catalogue device, `TakeoverDevice.catalogue`, and each activity's type, `TakeoverActivity.type`, so that a document
 * lost is taken over again without a person looking every device up; still open, since the person may choose otherwise.
 *
 * **Given documents**, a Harmony Touch's, `TakeoverDocuments`, the family that serves the model begins it,
 * `DocumentFamily.takeover`, and the takeover keeps them, `Takeover.documents`. Refused as `NoFamilyError` for a model no
 * family serves.
 *
 * Not built yet: the takeover of a document family that takes nothing over, `NotBuiltError`. The one family given
 * documents, the Harmony Touch's, takes its documents over, so no model meets it.
 */
export function beginTakeover(c: Container | TakeoverDocuments): Takeover {

  if (!(c instanceof Container)) return documentTakeoverOf(c).begin(c);

  const groups = irGroups(c) ?? [];
  const read = devices(c);

  // The words of the remote's keys, from its own family's table turned round on the configuration's printing; none where
  // no family names its keys.
  const named = familyOf(c)?.recipeKeys;
  const skin = c.versionWord === undefined ? undefined : c.versionWord & 0xff;
  const wordOfScan = new Map<number, string>();
  for (const word of named?.keys ?? []) {
    const scan = named!.scanOf(word, skin);
    if (scan !== undefined) wordOfScan.set(scan, word);
  }

  // A device is its infrared group where it has one; the activities name their devices by group.
  const indexOfGroup = new Map<number, number>();

  const codesOfList = infraredCodesPerList(c);

  // A device's own variables, by what each tracks: its power and its input.
  const propertyOf = new Map(deviceVariables(c).map((one) => [one.index, one.property]));
  const records = stateRecords(c);
  // Each device's delays, by group, in the tenths the configuration stores.
  const timings = deviceTimings(c);
  // Each device's identifier, by group, where the configuration names its delay variables by it.
  const identifiers = deviceIdentifiers(c);

  // Each device's codes, power and inputs; its own map and screen join it below, once a list can be read as steps.
  const bare: Omit<TakeoverDevice, 'keys' | 'screen'>[] = read.map((one, index) => {

    const numbers = new Set<string>();
    const stored: TakeoverCode[] = [];

    if (one.group !== undefined) {
      indexOfGroup.set(one.group, index);
      const labels = ownLabels(c, one.group, codesOfList);
      for (const [at, address] of (groups[one.group]?.addresses ?? []).entries()) {
        const number = numberOf(c, address);
        const kept = keptCode(c, address);
        const label = labels.get(at);
        if (number !== undefined) numbers.add(number);
        stored.push({
          ...(number === undefined ? {} : { number }),
          ...(kept === undefined ? {} : { kept }),
          ...(label === undefined ? {} : { label }),
        });
      }
    }

    // The codes its own variables' moves send, by their places in its group: its power to 1 and to 0, and its input
    // to each value its record states.
    const sent = (variable: number, value: number): number[] => [...new Set(switchSends(c, variable, value)
      .filter((send) => send.group === one.group)
      .map((send) => send.code))];
    const power = { on: [] as number[], off: [] as number[] };
    const resets: { variable: string; value: number }[] = [];
    const inputs: number[][] = [];
    for (const variable of one.variables) {
      if (propertyOf.get(variable) === POWER_PROPERTY) {
        power.on.push(...sent(variable, 1).filter((code) => !power.on.includes(code)));
        power.off.push(...sent(variable, 0).filter((code) => !power.off.includes(code)));
        // What its power on puts back silently, into a variable of its own other than its power.
        for (const write of silentWrites(c, variable, 1)) {
          const name = propertyOf.get(write.variable);
          if (!one.variables.includes(write.variable) || name === undefined || name === POWER_PROPERTY) continue;
          if (!resets.some((reset) => reset.variable === name)) resets.push({ variable: name, value: write.value });
        }
      }
      if (propertyOf.get(variable) === INPUT_PROPERTY && inputs.length === 0) {
        const values = (records?.[variable]?.second ?? 0) + 1;
        for (let value = 0; value < values; value += 1) inputs.push(sent(variable, value));
      }
    }

    const timing = one.group === undefined ? undefined : timings.get(one.group);
    const identifier = one.group === undefined ? undefined : identifiers.get(one.group);

    return {
      index,
      // A configuration writes a space of a device's name as an underscore, which a name of its own cannot hold,
      // since the underscore is what parts a device's name from what follows it; so the space is given back.
      name: one.name?.replaceAll('_', ' '),
      codes: one.codes,
      numbers: [...numbers],
      stored,
      power,
      ...(resets.length === 0 ? {} : { resets }),
      inputs,
      variables: movedVariables(c, one.group, one.variables, propertyOf),
      ...(timing === undefined ? {} : {
        timing: Object.fromEntries(Object
          .entries(timing)
          .map(([member, tenths]) => [member, tenths * MS_PER_TENTH])),
      }),
      ...(identifier === undefined ? {} : { identifier }),
    };

  });

  // A code as a step: the device it goes to and the number it spells, either left out where it is not found.
  const codeStep = (code: InfraredCode): TakeoverStep => {
    const device = indexOfGroup.get(code.group);
    const address = groups[code.group]?.addresses[code.code];
    const number = numberOf(c, address);
    return {
      ...(device === undefined ? {} : { device }),
      ...(number === undefined ? {} : { number }),
      ...(device === undefined || address === undefined ? {} : { code: code.code }),
    };
  };

  // What a list runs, as steps: each send a code, a wait that follows its send dropped, and every other wait a pause,
  // a run of one wait over several devices one pause, `TakeoverStep`.
  const stepsOfQueued = (queued: readonly QueuedStep[]): TakeoverStep[] => {

    const out: TakeoverStep[] = [];
    let run: Set<number> | undefined;

    for (const step of queued) {
      if (step.kind === 'send') {
        run = undefined;
        out.push(codeStep({ group: step.group, code: step.value }));
        continue;
      }
      if (step.followsSend === true) continue;
      const last = out.at(-1);
      const sameRun = run !== undefined
        && last !== undefined
        && 'pause' in last
        && last.pause === step.value
        && !run.has(step.group);
      if (sameRun) {
        run!.add(step.group);
        continue;
      }
      run = new Set([step.group]);
      out.push({ pause: step.value });
    }

    return out;

  };
  const stepsOf = (list: number): TakeoverStep[] => stepsOfQueued(actionListSteps(c, list));

  // An activity's extra steps, off the list that holds them as its own, reached `depth` calls below `list`: each call
  // there of a list running more than one code, or a pause, or holding no send of its own, is a step running a
  // sequence, a call of a copy of its list, and reads as that run; every other call, of a command's send list, which
  // holds its send, reads as the code it sends. So a sequence of one command and no pause, whose copy holds a call of
  // the command's send list and nothing else, reads as a run of that command.
  const lists = c.actionLists() ?? [];
  const holdsSend = (one: number | undefined): boolean => one !== undefined
    && (lists[one] ?? []).some((instruction) => instruction.opcode === SEND_INFRARED);
  const activityStepsOf = (list: number, depth: number): TakeoverActivityStep[] => {

    const queued = actionListSteps(c, list, { through: depth });
    const out: TakeoverActivityStep[] = [];

    for (let at = 0; at < queued.length;) {

      const { through, throughList } = queued[at]!;
      let end = at + 1;
      while (end < queued.length && queued[end]!.through === through) end += 1;

      const steps = stepsOfQueued(queued.slice(at, end));
      const runs = through !== undefined
        && (steps.length > 1 || steps.some((step) => 'pause' in step) || !holdsSend(throughList));

      if (runs) out.push({ runs: steps });
      else out.push(...steps);

      at = end;

    }

    return out;

  };

  const screens = screenItems(c);

  // The digit each list a channel may be spelled through sends, 0 to 9: a number sender's table entries by their place,
  // and a device's own number keys by the digit printed on them, since a channel with a leading zero calls the lists
  // those keys run, `channelOfList`.
  const digitOfList = new Map<number, number>();
  for (const sender of numberSenders(c)?.records ?? []) {
    for (const table of sender.tables) {
      table.instructions.forEach((one, digit) => {
        if (one.opcode === ACTION_LIST_INDEX_OPCODE && !digitOfList.has(one.operand)) digitOfList.set(one.operand, digit);
      });
    }
  }
  for (const { mode } of deviceModeMaps(c)) {
    for (const entry of modeRecords(c)?.[mode]?.entries ?? []) {
      if (entry.opcode !== ACTION_LIST_INDEX_OPCODE || (entry.tag & EVENT_MASK) !== EVENT_PRESS) continue;
      const digit = /^Number([0-9])$/.exec(wordOfScan.get(entry.tag & SCAN_CODE_MASK) ?? '')?.[1];
      if (digit !== undefined && !digitOfList.has(entry.operand)) digitOfList.set(entry.operand, Number(digit));
    }
  }

  // Each activity's favourite channels, where its family reads the page they are on: each entry's channel read off what
  // it runs, and the codes the channel sends, the device being the one they all go to.
  const favouritePages = favouritePagesOf(c);
  const favouritesOfActivity = (activity: number): TakeoverActivity['favourites'] => {

    const page = favouritePages.get(activity);
    if (page === undefined) return undefined;

    const entries = page.items.map((item): TakeoverFavourite => {

      const read = channelOfList(c, item.list, (list) => digitOfList.get(list));
      const steps = read === undefined ? stepsOf(item.list) : read.lists.flatMap((list) => stepsOf(list));
      const devices = new Set(steps.flatMap((step) => ('device' in step && step.device !== undefined ? [step.device] : [])));
      const sendsToOne = devices.size === 1 && steps.every((step) => 'device' in step && step.device !== undefined);

      return {
        label: item.label,
        ...(read === undefined ? {} : { channel: read.channel }),
        ...(sendsToOne ? { device: [...devices][0]! } : {}),
        steps,
      };

    });

    return { label: page.label, entries };

  };

  // An activity's extra steps, where its family says its compiles keep them: what the list a handler of the activity's
  // map calls runs of its own, the start's tag 1 and the end's tag 2. A handler that calls no list runs no step. The
  // start's steps are a list of their own the start calls and the end's are the leave list's, on the Harmony One and the
  // 600, 650 and 700 alike, so a sequence's copy is called two lists below the start and one below the leave list.
  const readsSteps = familyOf(c)?.readsActivitySteps === true;
  const sets = handlerSets(c);
  const stepsOfHandler = (set: number, tag: number): readonly TakeoverActivityStep[] | 'not-read' => {
    if (!readsSteps) return 'not-read';
    const address = sets?.addresses[set];
    const entry = address === undefined
      ? undefined
      : taggedList(c, address)?.entries.find((one) => one.tag === tag && one.opcode === ACTION_LIST_INDEX_OPCODE);
    return entry === undefined ? [] : activityStepsOf(entry.operand, tag === HANDLER_TAG_ENTER ? 2 : 1);
  };

  // A device's own screen items, read once per device, by its group; none where its family does not read them, which
  // `unreadScreens` remembers.
  const ownItems = new Map<number, readonly DeviceScreenItem[]>();
  const unreadScreens = new Set<number>();
  const ownItemsOf = (group: number): readonly DeviceScreenItem[] => {
    let found = ownItems.get(group);
    if (found === undefined) {
      try {
        found = deviceScreenItems(c, group);
      } catch (error) {
        if (!(error instanceof ComposeError)) throw error;
        found = [];
        unreadScreens.add(group);
      }
      ownItems.set(group, found);
    }
    return found;
  };

  // Whether an item sends one code, and an item of that code's device's own screen sends it too under the same label.
  const drawnAsItsDevice = (item: DeviceScreenItem): boolean => {
    const sent = codesOfList.get(item.list) ?? [];
    const code = sent.length === 1 ? sent[0]! : undefined;
    if (code === undefined) return false;
    return ownItemsOf(code.group).some((own) => {
      const theirs = codesOfList.get(own.list) ?? [];
      return own.label === item.label
        && theirs.length === 1
        && theirs[0]!.group === code.group
        && theirs[0]!.code === code.code;
    });
  };

  // Each device's own map and screen in device mode, by its group: the mode the inventory finds for it, `deviceModeMaps`,
  // its record's own tagged list for the keys, a key's press alone as an activity's, and its pages for the screen.
  const modeOfGroup = new Map(deviceModeMaps(c).map((one) => [one.group, one.mode]));
  const modes = modeRecords(c);
  const family = familyOf(c);
  // The command the family's device map lays on each key, its first choice there; none where the family has not read
  // which command a key takes, a Harmony 880's or 885's, which refuses the question.
  const commandOfScan = new Map<number, string | undefined>();
  try {
    for (const one of family?.deviceModeKeys ?? []) commandOfScan.set(one.scan, one.prefer[0]);
  } catch (error) {
    if (!(error instanceof ComposeError)) throw error;
  }
  // A family that reads a device's own map itself may name the command a key of that device takes, `own`, where its
  // device map gives that device another than every other's, or say the key is `routed`, filled from a device its build
  // chooses by the devices' types, so that no command of this device is laid there by name.
  const keyOfList = (scan: number, list: number, own?: string, routed?: true): TakeoverKey[] => {
    const steps = stepsOf(list);
    if (!steps.some((step) => !('pause' in step))) return [];
    const word = wordOfScan.get(scan);
    const command = routed ? undefined : own ?? commandOfScan.get(scan);
    return [{ scan, ...(word === undefined ? {} : { key: word }), ...(command === undefined ? {} : { command }), steps }];
  };
  const ownKeys = (group: number | undefined): TakeoverDevice['keys'] => {
    if (group === undefined) return 'not-read';
    const mode = modeOfGroup.get(group);
    const record = mode === undefined ? undefined : modes?.[mode];
    if (record === undefined) {
      // A family whose device mode is a map of the device's own with no mode record, the Harmony 300's and 350's,
      // reads it itself, `Family.deviceOwnKeys`.
      const own = family?.deviceOwnKeys?.(c, group);
      return own === undefined ? 'not-read' : own.flatMap((one) => keyOfList(one.scan, one.list, one.command, one.routed));
    }
    return record.entries.flatMap((entry): TakeoverKey[] => {
      if (entry.opcode !== ACTION_LIST_INDEX_OPCODE || (entry.tag & EVENT_MASK) !== EVENT_PRESS) return [];
      return keyOfList(entry.tag & SCAN_CODE_MASK, entry.operand);
    });
  };
  // A family whose remotes show an activity no screen shows a device none either, the Harmony 300's and 350's.
  const showsNoScreen = family !== undefined && family.activityScreenItems === undefined;
  const ownScreen = (group: number | undefined): TakeoverDevice['screen'] => {
    if (showsNoScreen) return 'none';
    if (group === undefined || !modeOfGroup.has(group)) return 'not-read';
    const items = ownItemsOf(group);
    if (unreadScreens.has(group)) return 'not-read';
    return items.map((item) => screenEntryOf(item, drawnAsItsDevice(item), stepsOf(item.list)));
  };
  // The device key each device is on, where its family reads one, `Family.deviceKeyOf`.
  const keyOf = (group: number | undefined) => (group === undefined ? undefined : family?.deviceKeyOf?.(group));
  // Its favourite channels, where its family reads them off its own map, each digit's list read as the codes it sends.
  const favouritesOf = (group: number | undefined): TakeoverDevice['favourites'] => {
    const held = group === undefined ? undefined : family?.deviceFavourites?.(c, group);
    return held?.map((one) => ({
      place: one.place,
      scan: one.scan,
      channel: one.channel,
      steps: one.lists.flatMap((list) => stepsOf(list)),
    }));
  };
  // The digits its favourites are sent through, each digit's list read as the codes it sends.
  const digitsOf = (group: number | undefined): TakeoverDevice['digits'] => {
    const held = group === undefined ? undefined : family?.deviceDigits?.(c, group);
    return held?.map((list) => stepsOf(list));
  };
  const found: TakeoverDevice[] = bare.map((one, index) => {
    const group = read[index]!.group;
    const key = keyOf(group);
    const favourites = favouritesOf(group);
    const digits = digitsOf(group);
    // A key holding a favourite channel is the channel's, and not a key of the map as well.
    const channelScans = new Set((favourites ?? []).map((held) => held.scan));
    const keys = ownKeys(group);
    return {
      ...one,
      keys: keys === 'not-read' ? keys : keys.filter((held) => !channelScans.has(held.scan)),
      ...(favourites === undefined ? {} : { favourites }),
      ...(digits === undefined ? {} : { digits }),
      screen: ownScreen(group),
      ...(key === undefined ? {} : { key }),
    };
  });

  // Which device a variable is its own of.
  const deviceOfVariable = new Map<number, number>();
  read.forEach((one, index) => one.variables.forEach((variable) => deviceOfVariable.set(variable, index)));

  // Which activity key starts which activity, by the key map each key selects; none where the family has no activity
  // keys, or where they cannot be read off this configuration, which the editor refuses rather than guesses.
  const onKeys = activityKeysOfConfiguration(c);

  const made: TakeoverActivity[] = activities(c).map((one, index) => {

    const switchesOn: number[] = [];
    const switchesOff: number[] = [];
    const inputs: TakeoverInput[] = [];

    for (const write of activityStartWrites(c, one.set)) {
      const device = deviceOfVariable.get(write.variable);
      if (device === undefined) continue;
      const property = propertyOf.get(write.variable);
      if (property === POWER_PROPERTY) (write.value === 0 ? switchesOff : switchesOn).push(device);
      if (property === INPUT_PROPERTY) {
        inputs.push({
          device,
          value: write.value,
          // A record states the highest value its variable takes, so the count is one more.
          of: (records?.[write.variable]?.second ?? write.value) + 1,
          numbers: switchNumbers(c, write.variable, write.value),
        });
      }
    }

    const sentTo = one.devices.flatMap((group) => {
      const at = indexOfGroup.get(group);
      return at === undefined ? [] : [at];
    });

    // The numbers its keys send, gathered per device in the order a device is first sent to.
    const sent = new Map<number, Set<string>>();

    for (const code of one.sends) {
      const at = indexOfGroup.get(code.group);
      const address = groups[code.group]?.addresses[code.code];
      const number = numberOf(c, address);
      if (at === undefined || number === undefined) continue;
      if (!sent.has(at)) sent.set(at, new Set());
      sent.get(at)!.add(number);
    }

    const keys: TakeoverKey[] = one.keys.map((key) => {
      const word = wordOfScan.get(key.scan);
      return {
        scan: key.scan,
        ...(word === undefined ? {} : { key: word }),
        steps: stepsOf(key.list),
      };
    });

    // The screen, where the family read one for the activity.
    const entries = typeof screens === 'string' ? screens : screens.get(one.activity);
    const screen: TakeoverActivity['screen'] = entries === undefined
      ? 'not-read'
      : typeof entries === 'string'
        ? entries
        : entries.map((item) => screenEntryOf(item, drawnAsItsDevice(item), stepsOf(item.list)));
    const favourites = favouritesOfActivity(one.activity);

    return {
      index,
      name: one.name,
      devices: [...new Set([...switchesOn, ...inputs.map((input) => input.device), ...sentTo])],
      switchesOn,
      switchesOff,
      inputs,
      sends: [...sent].map(([device, numbers]) => ({ device, numbers: [...numbers] })),
      keys,
      screen,
      ...(favourites === undefined ? {} : { favourites }),
      start: stepsOfHandler(one.set, HANDLER_TAG_ENTER),
      end: stepsOfHandler(one.set, HANDLER_TAG_LEAVE),
      ...(onKeys === undefined ? {} : { activityKeys: onKeys.filter((key) => key.set === one.set).map((key) => key.key) }),
    };

  });

  // An activity its family reads itself, as one of a record is read: its devices by their places among the takeover's,
  // each input with the codes that reach it. It has no map, no screen and no steps of its own beyond switching its
  // devices: its keys are the map it ends in, `readByFamily.endsIn`.
  const ownActivity = (one: OwnActivity, index: number): TakeoverActivity => {

    const unread: NonNullable<TakeoverActivity['readByFamily']>['unread'][number][] = [...one.unread];

    const switchesOn: number[] = [];
    for (const step of one.switches) {
      const device = indexOfGroup.get(step.group);
      if (device === undefined) {
        unread.push({ part: 'step', step: step.step });
        continue;
      }
      switchesOn.push(device);
      // The wait the activity keeps after a toggle, against the device's own, which a build writes in both places.
      const own = timings.get(step.group)?.powerOnDelay;
      if (step.wait !== undefined && step.wait !== own) unread.push({ part: 'wait', device });
    }

    const inputs = one.inputs.flatMap((input): TakeoverInput[] => {
      const device = indexOfGroup.get(input.group);
      if (device === undefined) return [];
      return [{
        device,
        value: input.value,
        of: (records?.[input.variable]?.second ?? input.value) + 1,
        numbers: switchNumbers(c, input.variable, input.value),
      }];
    });

    const endsIn = one.endsIn === undefined ? undefined : indexOfGroup.get(one.endsIn);
    if (one.endsIn !== undefined && endsIn === undefined) unread.push({ part: 'end' });

    return {
      index,
      name: one.name,
      devices: [...new Set([...switchesOn, ...inputs.map((input) => input.device)])],
      switchesOn,
      switchesOff: [],
      inputs,
      sends: [],
      keys: [],
      screen: 'none',
      start: 'not-read',
      end: 'not-read',
      readByFamily: {
        type: one.type,
        ...(endsIn === undefined ? {} : { endsIn }),
        unread,
      },
    };

  };

  // The activities its family reads itself, where the configuration keeps no record of one, after those of records.
  for (const one of family?.ownActivities?.(c) ?? []) made.push(ownActivity(one, made.length));

  const open: TakeoverOpen[] = [
    ...found.map((one) => ({ need: 'choose-device', device: one.index }) as const),
    ...found
      .filter((one) => one.name === undefined)
      .map((one) => ({ need: 'name-device', device: one.index }) as const),
    ...made
      .filter((one) => one.name === undefined)
      .map((one) => ({ need: 'name-activity', activity: one.index }) as const),
  ];

  // The remote's own settings, where its family reads them back.
  const settings = family?.readSettings?.(c);

  return withRecordOffer(c, {
    devices: found,
    activities: made,
    open,
    ...(settings === undefined ? {} : { settings }),
  });

}

/**
 * What each activity key of `c` does, as its family's editor reads it, `Family.activityKeyEditor`: undefined where the
 * family has none, no family serves the configuration, or the editor refuses it, as a configuration with no press entry
 * for a key, since then which activity a key starts is not read.
 */
function activityKeysOfConfiguration(c: Container): readonly ActivityKeyState[] | undefined {

  const editor = familyOf(c)?.activityKeyEditor;
  if (editor === undefined) return undefined;

  try {
    return editor.read(c);
  } catch (error) {
    if (error instanceof EditError) return undefined;
    throw error;
  }

}

/**
 * **The takeover with what our record names offered as its choices**: each device the record names a
 * catalogue device for, `TakeoverDevice.catalogue`, and each activity's type, `TakeoverActivity.type`, found by the name
 * the remote shows, the first of the record's entries under that name not taken yet. Nothing is offered where the
 * configuration carries no record of ours, carries one of a version this build does not read, or carries a damaged one:
 * the takeover then is one of a configuration of somebody else's, which it reads in full all the same.
 *
 * **A name the build cut short is found too.** An activity's name is read off what the remote draws, and a build of ours
 * draws a name too wide for its place as its longest start that fits with `..` after it, while the document, and so the
 * record, keeps the whole name. So where no entry carries the drawn name itself, the first entry not taken yet whose name
 * the drawn one is a cut of, `isCutOf`, is the activity's, and the activity takes the record's whole name with its type:
 * the cut is the build's and never the document's, so a takeover that kept it would write it into the next document.
 * A device's name is read off the configuration's text and never drawn, so it comes back whole; it is matched the same
 * way, which changes nothing for it.
 */
function withRecordOffer(c: Container, takeover: Takeover): Takeover {

  let record: ReturnType<typeof ourRecord>;
  try {
    record = ourRecord(c);
  } catch (error) {
    if (error instanceof OurRecordError) return takeover;
    throw error;
  }

  if (record?.kind !== 'record') return takeover;

  // Each entry is taken once, so two devices of one name take the record's two entries in order. The name itself is
  // looked for first, so a name a person wrote ending in two dots is never taken for a cut of another entry's; then a
  // name the drawn one is a cut of, the first in the record's order, so two names cut to the same start take the
  // record's entries in the order it lists them. A name the remote never shows, `unshown`, takes the next entry left.
  const pick = <T extends { readonly name: string }>(entries: readonly T[]) => {

    const left = [...entries];

    return (name: string | undefined, unshown = false): T | undefined => {

      if (name === undefined) return undefined;

      let at = left.findIndex((one) => one.name === name);
      if (at < 0) at = left.findIndex((one) => isCutOf(name, one.name));
      if (at < 0 && unshown) at = 0;

      return at < 0 ? undefined : left.splice(at, 1)[0];

    };

  };

  const deviceOf = pick(record.devices);
  const activityOf = pick(record.activities);

  const devices = takeover.devices.map((device): TakeoverDevice => {

    const catalogue = deviceOf(device.name)?.catalogue;

    if (catalogue === undefined) return device;

    // A device made of learned commands is in no catalogue, so there is nothing to fetch: what the record says of it is
    // what the takeover gives it back as, a learned device kept on the codes the remote stored.
    if (catalogue.source === CODE_LEARNED) {
      return {
        ...device,
        learned: {
          ...(catalogue.manufacturer === undefined ? {} : { manufacturer: catalogue.manufacturer }),
          ...(catalogue.model === undefined ? {} : { model: catalogue.model }),
          ...(catalogue.type === undefined ? {} : { type: catalogue.type }),
        },
      };
    }

    // The device as a search would have found it, to fetch from the source it came from, `fetchDevice`. A definition
    // that states no source came from the archive, which is where a document's catalogue entry is named, and a
    // manufacturer or a model it does not state is the entry's own part, `<manufacturer>/<file>`.
    const [maker, file] = catalogue.entry.split('/');
    const found: FoundDevice = {
      source: catalogue.source ?? ARCHIVE_SOURCE_NAME,
      entry: catalogue.entry,
      manufacturer: catalogue.manufacturer ?? maker ?? catalogue.entry,
      model: catalogue.model ?? file ?? catalogue.entry,
      match: 1,
    };

    return { ...device, catalogue: found };

  });

  // The record's name, whole where the remote draws it cut short, and its type. An activity its family reads itself is
  // named by the words printed on its key, a remote with no screen drawing no name, so it takes the record's next
  // entry, the one activity of a Harmony 300's or 350's.
  const activities = takeover.activities.map((activity): TakeoverActivity => {

    const entry = activityOf(activity.name, activity.readByFamily !== undefined);

    return entry === undefined ? activity : {
      ...activity,
      name: entry.name,
      type: entry.type,
    };

  });

  return { ...takeover, devices, activities };

}

/** A screen item as a takeover reports it, with what its picture shows where the family reads it. */
function screenEntryOf(item: DeviceScreenItem, deviceLabel: boolean, steps: readonly TakeoverStep[]): TakeoverScreenEntry {
  return {
    label: item.label,
    deviceLabel,
    steps,
    ...(item.circle === undefined ? {} : { circle: item.circle }),
    ...(item.icon === undefined ? {} : { icon: item.icon }),
  };
}

/**
 * **Every activity's page of favourite channels** as the remote's family reads it, `Family.activityFavourites`, by the
 * activity's value; none where no family serves the configuration, its family reads none, or it refuses this
 * configuration, so a takeover then states no favourites and says nothing of them.
 */
function favouritePagesOf(c: Container): ReadonlyMap<number, { readonly label: string; readonly items: readonly DeviceScreenItem[] }> {

  const family = familyOf(c);

  if (family?.activityFavourites === undefined) return new Map();

  try {
    return family.activityFavourites(c);
  } catch (error) {
    if (!(error instanceof ComposeError)) throw error;
    return new Map();
  }

}

/**
 * Every activity's screen items as the remote's family reads them, `Family.activityScreenItems`: `none` for a family
 * whose remotes show an activity no screen, and `not-read` where no family serves the configuration, or its family
 * reads no activity's screen yet or refuses this configuration.
 */
function screenItems(c: Container): ReadonlyMap<number, readonly DeviceScreenItem[]> | 'none' | 'not-read' {

  const family = familyOf(c);

  if (family === undefined) return 'not-read';
  if (family.activityScreenItems === undefined) return 'none';

  try {
    return family.activityScreenItems(c);
  } catch (error) {
    if (!(error instanceof ComposeError)) throw error;
    return 'not-read';
  }

}

/** How deep `switchNumbers` follows one write into the next before giving up, as the readers of a start do. */
const SWITCH_DEPTH = 8;

/** The numbers of the codes a variable's move to `value` sends, each once, `switchSends`. */
function switchNumbers(c: Container, variable: number, value: number): string[] {

  const groups = irGroups(c) ?? [];
  const numbers = new Set<string>();

  for (const send of switchSends(c, variable, value)) {
    const number = numberOf(c, groups[send.group]?.addresses[send.code]);
    if (number !== undefined) numbers.add(number);
  }

  return [...numbers];

}

/**
 * The codes a variable's move to `value` sends, in the order sent: what its transitions to that value run, whichever
 * value it moves from, nested lists followed, and a write to another variable followed into that variable's own
 * transitions, since a device with an input per code keeps a second variable between the input and its codes. Bounded
 * in depth and by the writes already followed, since two variables may write each other.
 *
 * **A silent write is not followed**: the silent flag, `SILENT_WRITE`, makes the next state write store its value and
 * fire no transition, `reference/config-format/state.md`, "Which transitions a write fires". A device's power on list
 * that records the input it starts on that way, as Logitech's compiles of the Harmony 650 write a television's input
 * type, sends no input code, so the input's code is not one its power sends.
 */
function switchSends(c: Container, variable: number, value: number): InfraredCode[] {

  const lists = c.actionLists();
  const records = stateRecords(c);
  const sends: InfraredCode[] = [];
  const written = new Set<string>();

  if (lists === undefined || records === undefined) return [];

  // Set by the silent flag and spent by the next state write, wherever in the lists it comes.
  let silent = false;

  const run = (opcode: number, operand: number, seen: Set<number>, depth: number): void => {

    if (depth > SWITCH_DEPTH) return;

    if (opcode === SILENT_WRITE.opcode && operand === SILENT_WRITE.operand) {
      silent = true;
    } else if (opcode >= STATE_WRITE_BASE) {
      if (silent) silent = false;
      else write(opcode - STATE_WRITE_BASE, operand, depth + 1);
    } else if (opcode === ACTION_LIST_INDEX_OPCODE) {
      if (seen.has(operand)) return;
      seen.add(operand);
      for (const instruction of lists[operand] ?? []) run(instruction.opcode, instruction.operand, seen, depth + 1);
    } else if (opcode === SEND_INFRARED) {
      sends.push({ group: operand >>> 8, code: operand & 0xff });
    }

  };

  const write = (to: number, wanted: number, depth: number): void => {

    const key = `${to}=${wanted}`;

    if (written.has(key)) return;
    written.add(key);

    for (const transition of records[to]?.values ?? []) {
      if (transition.to === wanted) run(transition.opcode, transition.operand, new Set(), depth);
    }

  };

  write(variable, value, 0);

  return sends;

}

/**
 * **The writes a variable's move to `value` makes behind the silent flag**, in the order made: each variable and the value
 * it is set to, which fires none of its transitions, `reference/config-format/state.md`, "Which transitions a write
 * fires". The lists the move runs are followed, each once; a write that is not silent is not, since what it sends is
 * `switchSends`'s and what it sets is a move of its own.
 */
function silentWrites(c: Container, variable: number, value: number): { variable: number; value: number }[] {

  const lists = c.actionLists();
  const records = stateRecords(c);
  const out: { variable: number; value: number }[] = [];

  if (lists === undefined || records === undefined) return out;

  // Set by the silent flag and spent by the next state write, wherever in the lists it comes.
  let silent = false;

  const run = (
    opcode: number,
    operand: number,
    seen: Set<number>,
    depth: number,
  ): void => {

    if (depth > SWITCH_DEPTH) return;

    if (opcode === SILENT_WRITE.opcode && operand === SILENT_WRITE.operand) {
      silent = true;
    } else if (opcode >= STATE_WRITE_BASE) {
      if (silent) out.push({ variable: opcode - STATE_WRITE_BASE, value: operand });
      silent = false;
    } else if (opcode === ACTION_LIST_INDEX_OPCODE && !seen.has(operand)) {
      seen.add(operand);
      for (const instruction of lists[operand] ?? []) run(instruction.opcode, instruction.operand, seen, depth + 1);
    }

  };

  for (const transition of records[variable]?.values ?? []) {
    if (transition.to === value) run(transition.opcode, transition.operand, new Set(), 0);
  }

  return out;

}

/** The value a move runs from, `TakeoverVariable`, by the sentinel a state record stores for it. */
const FROM_SENTINELS: ReadonlyMap<number, 'any' | 'changed'> = new Map([[-2, 'any'], [-3, 'changed']]);

/**
 * **A device's input variable and the variables its moves write, each move read whole**, `TakeoverDevice.variables`:
 * the input first, then each variable of the device's own a move writes, in the order first written, followed to the
 * end. A move's steps are read through the lists it calls: a send of the device's own group a code, a quantity right
 * after a send of the same group the send's own wait and no step, any other quantity a wait, and a write to another of
 * the device's variables a step setting it; any other instruction, the delay prelude an arch 14 send list opens with
 * among them, sends nothing and is passed over. **Empty where a move cannot be read whole**: a code of another device, a
 * write to a variable of another device's or to the device's power, or a move whose value is out of the record's
 * range, since a move stated without one of its steps would put the device somewhere else; and empty where the device
 * keeps no input variable.
 */
function movedVariables(
  c: Container,
  group: number | undefined,
  own: readonly number[],
  propertyOf: ReadonlyMap<number, string>,
): TakeoverVariable[] {

  const lists = c.actionLists();
  const records = stateRecords(c);
  const input = own.find((variable) => propertyOf.get(variable) === INPUT_PROPERTY);

  if (lists === undefined || records === undefined || input === undefined || group === undefined) return [];

  type Step = TakeoverVariable['moves'][number]['steps'][number];
  const order = [input];
  const out: TakeoverVariable[] = [];

  // A move's steps, or undefined where one cannot be read; each variable written joins `order`, to be read in turn.
  const stepsOf = (opcode: number, operand: number): Step[] | undefined => {

    const steps: Step[] = [];
    let readable = true;

    const run = (instructions: readonly { readonly opcode: number; readonly operand: number }[], seen: Set<number>, depth: number): void => {
      let after: number | undefined;
      for (const instruction of instructions) {
        const sent = after;
        after = undefined;
        if (instruction.opcode >= STATE_WRITE_BASE) {
          const variable = instruction.opcode - STATE_WRITE_BASE;
          const name = propertyOf.get(variable);
          if (!own.includes(variable) || name === undefined || name === POWER_PROPERTY) {
            readable = false;
            continue;
          }
          if (!order.includes(variable)) order.push(variable);
          steps.push({ variable: name, value: instruction.operand });
        } else if (instruction.opcode === SEND_INFRARED) {
          if (instruction.operand >>> 8 !== group) readable = false;
          after = instruction.operand >>> 8;
          steps.push({ code: instruction.operand & 0xff });
        } else if (instruction.opcode === IR_QUANTITY_OPCODE) {
          if (sent !== instruction.operand >>> 8) steps.push({ pause: instruction.operand & 0xff });
        } else if (instruction.opcode === ACTION_LIST_INDEX_OPCODE) {
          if (seen.has(instruction.operand) || depth > SWITCH_DEPTH) {
            readable = false;
            continue;
          }
          run(lists[instruction.operand] ?? [], new Set([...seen, instruction.operand]), depth + 1);
        }
      }
    };

    run([{ opcode, operand }], new Set(), 0);

    return readable ? steps : undefined;

  };

  for (let at = 0; at < order.length; at += 1) {
    const variable = order[at]!;
    const record = records[variable];
    const name = propertyOf.get(variable);
    if (record === undefined || name === undefined) return [];
    const moves: TakeoverVariable['moves'][number][] = [];
    for (const value of record.values) {
      const from = value.from >= 0 ? value.from : FROM_SENTINELS.get(value.from);
      const steps = stepsOf(value.opcode, value.operand);
      if (from === undefined || steps === undefined || value.to < 0 || value.to > record.second) return [];
      moves.push({ from, to: value.to, steps });
    }
    out.push({ name, values: record.second + 1, moves });
  }

  return out;

}

/**
 * The labels a device's own screen draws, by the place in its group of the one code an item sends; an item sending
 * several codes, or none, names none. The first item to draw a code's label wins. None where its family reads no
 * device screen.
 */
function ownLabels(c: Container, group: number, codesOfList: ReadonlyMap<number, readonly InfraredCode[]>): Map<number, string> {

  const out = new Map<number, string>();
  let items: readonly DeviceScreenItem[];
  try {
    items = deviceScreenItems(c, group);
  } catch (error) {
    if (!(error instanceof ComposeError)) throw error;
    return out;
  }

  for (const item of items) {
    const sent = codesOfList.get(item.list) ?? [];
    const only = sent.length === 1 ? sent[0]! : undefined;
    if (only === undefined || only.group !== group || item.label === '' || out.has(only.code)) continue;
    out.set(only.code, item.label);
  }

  return out;

}

/**
 * **The code at `address` held as pulses**, or undefined where it cannot be kept as the remote had it: a record of
 * class 1, one or two pointer groups each with a first block, the byte at `+0x00` zero and the on time half the
 * period, every block's words a duration from 1, and every block and the header coming back as the same bytes written
 * again from the runs and the carrier, `learnedBlock` and `irBuildRecord`, the writing every build of the code goes
 * through. A class 5 record is never kept, its blocks being bodies of indices,
 * `reference/config-format/infrared-records.md`, "For a writer". Exported for the count of the lab's records that come
 * back whole, `bin/infraredcensus.ts`, so the count is this judgement and not a copy of it; on no entry.
 */
export function keptCode(c: Container, address: number): RecipeLearnedCode | undefined {

  if (irClass(c, address) !== IR_CLASS_STREAM) return undefined;

  const start = irRecordStart(c, address);
  const at = start === undefined ? undefined : c.blobOffsetOf(start);
  const carrier = irCarrier(c, address);
  if (start === undefined || at === undefined || carrier === undefined) return undefined;
  if (c.blob[at] !== 0 || carrier.onNs !== carrier.periodNs >> 1) return undefined;

  const pointers = irHeaderPointers(c, address);
  const groupCount = pointers.length / IR_POINTERS_PER_GROUP;
  if (groupCount < 1 || groupCount > 2) return undefined;
  let header: Uint8Array;
  try {
    header = irBuildRecord({ periodNs: carrier.periodNs, start, pointers }).bytes;
  } catch (error) {
    if (error instanceof IrEncodeError) return undefined;
    throw error;
  }
  if (!sameBytes(c.blob.subarray(at, at + header.length), header)) return undefined;

  // One block as a run, where its words come back as its bytes.
  const run = (pointer: number): Pulse[] | undefined => {
    const words = irBlockWords(c, pointer);
    const from = c.blobOffsetOf(pointer);
    if (words === undefined || from === undefined) return undefined;
    const pulses = pulsesOfWords(words.slice(0, -1));
    if (pulses.length === 0 || pulses.some((one) => one.us === 0)) return undefined;
    return sameBytes(c.blob.subarray(from, from + 2 * words.length), learnedBlock(pulses)) ? pulses : undefined;
  };

  const groups: { learned: number[]; held?: number[]; release?: number[] }[] = [];
  for (let group = 0; group < groupCount; group += 1) {
    const [once = 0, held = 0, release = 0] = pointers.slice(IR_POINTERS_PER_GROUP * group, IR_POINTERS_PER_GROUP * (group + 1));
    const first = once === 0 ? undefined : run(once);
    const repeat = held === 0 ? undefined : run(held);
    const last = release === 0 ? undefined : run(release);
    if (first === undefined || (held !== 0 && repeat === undefined) || (release !== 0 && last === undefined)) return undefined;
    // Each run in the document's form, the durations word for word, `runOfPulses`.
    groups.push({
      learned: runOfPulses(first),
      ...(repeat === undefined ? {} : { held: runOfPulses(repeat) }),
      ...(last === undefined ? {} : { release: runOfPulses(last) }),
    });
  }

  const [code, toggled] = groups;

  return {
    ...code!,
    periodNs: carrier.periodNs,
    ...(toggled === undefined ? {} : { toggled }),
    source: CODE_FROM_A_CONFIGURATION,
  };

}

/** How a device chosen fits the device on the remote, `choiceFit`, where its codes spell numbers to check it by. */
export interface ChoiceFit {
  /** How many of the numbers the remote's device sends the chosen device's code set holds. */
  readonly held: number;
  /** How many numbers the remote's device sends, `TakeoverDevice.numbers`: what `held` is out of. */
  readonly of: number;
  /** The numbers the chosen device's code set does not hold, as `TakeoverDevice.numbers` writes them. */
  readonly missing: readonly string[];
}

/**
 * The number the code at `address` spells, as `recordKey` writes one; undefined where there is no code there or it
 * reads no way.
 */
function numberOf(c: Container, address: number | undefined): string | undefined {
  return address === undefined ? undefined : recordKey(c, address);
}

/**
 * **Whether a keycode sends a code the remote stored**: it spells the code's number, `keycodeKeys`, and its code is of
 * the kind the stored one reads as, `sameKind`, so a code whose bit is a pause's length and a biphase code that happen
 * to spell one number are two codes; and it is sent at a carrier within `CARRIER_TOLERANCE` of the stored code's,
 * `keycodeCarriers`, so a code set of one number at 56 kHz does not send a remote's code at 38 kHz, which the
 * receiver it was taught for does not read. Where the stored code is not held as pulses, `TakeoverCode.kept`, its kind
 * and carrier are not known and the number alone decides, as it does for a code that cannot be kept either way.
 */
export function keycodeSends(keycode: string, code: TakeoverCode): boolean {

  if (code.number === undefined || !keycodeKeysOf(keycode).has(code.number)) return false;

  if (!sameKind(kindsOfCode(code), kindsOfKeycode(keycode))) return false;

  // At a carrier a receiver of the stored code reads, where both are known.
  const carriers = carriersOfKeycode(keycode);
  const period = code.kept?.periodNs;

  return carriers === undefined || period === undefined || [...carriers].some((one) => nearCarrier(one, period));

}

/** `keycodeCarriers` of a keycode, read once per keycode. */
function carriersOfKeycode(keycode: string): ReadonlySet<number> | undefined {
  if (!KEYCODE_CARRIERS.has(keycode)) KEYCODE_CARRIERS.set(keycode, keycodeCarriers(keycode));
  return KEYCODE_CARRIERS.get(keycode);
}

const KEYCODE_CARRIERS = new Map<string, ReadonlySet<number> | undefined>();

/** `keycodeKeys` of a keycode, read once per keycode. */
function keycodeKeysOf(keycode: string): ReadonlySet<string> {
  let found = KEYCODE_KEYS.get(keycode);
  if (found === undefined) {
    found = new Set(keycodeKeys(keycode));
    KEYCODE_KEYS.set(keycode, found);
  }
  return found;
}

/** `keycodeReadingKinds` of a keycode, read once per keycode. */
function kindsOfKeycode(keycode: string): ReadonlySet<string> | undefined {
  if (!KEYCODE_KINDS.has(keycode)) KEYCODE_KINDS.set(keycode, keycodeReadingKinds(keycode));
  return KEYCODE_KINDS.get(keycode);
}

const KEYCODE_KEYS = new Map<string, ReadonlySet<string>>();
const KEYCODE_KINDS = new Map<string, ReadonlySet<string> | undefined>();

/** The kinds a stored code reads as, `readingKinds`, from its first run; undefined where it is not held as pulses. */
function kindsOfCode(code: TakeoverCode): ReadonlySet<string> | undefined {
  const kept = code.kept;
  return kept === undefined ? undefined : readingKinds(codeReadings(pulsesOfRun(kept.learned), kept.periodNs));
}

/**
 * **A choice of device held against the remote**: of the numbers the remote's device sends, how many the chosen
 * device's code set holds, and which it does not. **Held is a command sending the device's code**, `keycodeSends`: its
 * number, its kind and its carrier, so a code set that spells a number in another kind of code, a biphase code where
 * the remote stored one whose bit is a pause's length, or at a carrier the remote's receiver does not read, does not
 * hold it, and the count says the choice does not fit where the numbers alone would say it does. A count and never a verdict: the archive holds ranges of near
 * identical code sets, one per model of a series, so a right choice may miss a code a person taught the remote, and
 * a neighbour of the right model may hold them all. An application shows the count and lets the person judge.
 *
 * **`not-checked` where there is nothing to hold the choice against**: a device whose codes spell no number, being of
 * rhythms no reading reaches, and a device that sends nothing. Its own answer and never a count of none of none, which
 * would read as a choice that fits; how many codes the device has is `TakeoverDevice.codes`.
 */
export function choiceFit(device: TakeoverDevice, chosen: CarriedDevice): ChoiceFit | 'not-checked' {

  if (device.numbers.length === 0) return 'not-checked';

  // A number is held where a command of the chosen device sends a code of the device's that spells it, `keycodeSends`.
  const missing = device.numbers.filter((number) => !device.stored.some((code) => code.number === number
    && chosen.definition.commands.some((command) => keycodeSends(command.keycode, code))));

  return {
    held: device.numbers.length - missing.length,
    of: device.numbers.length,
    missing,
  };

}

/**
 * **The takeover of the family that serves a model given documents**, `DocumentFamily.takeover`: refused as the
 * registry refuses a model no family serves, as not built for a document family that takes nothing over, and for a
 * model whose family builds a configuration, which is never given documents.
 */
export function documentTakeoverOf(given: { readonly model: string; readonly skin?: number }): NonNullable<DocumentFamily['takeover']> {

  const family = familyOfModel({ name: given.model, ...(given.skin === undefined ? {} : { skin: given.skin }) });

  if (family.kind !== 'document') {
    throw new ComposeError(`a ${given.model} keeps a configuration, which is taken over from its bytes and not from documents`);
  }

  return family.takeover ?? notBuiltTakeover();

}

/** A document family that takes nothing over yet, refused by name. */
function notBuiltTakeover(): never {
  throw new NotBuiltError('beginTakeover');
}
