/**
 * The no screen family, plan 007: the Harmony 300 and 350, architecture 16, whose remotes have no screen, keep
 * their configuration as a file reached over the file protocol, and allocate their infrared table at the model's
 * maximum. This is the object the registry hands out.
 *
 * **What is real and what refuses.** A device is composed, so what a device needs is built: the key table its
 * map is laid out by, `deviceModeKeys`, and its send, `sends`, whose device half is real; the composer itself is
 * `composeNoScreenDevice` in `devices.ts`, since no member of the interface composes a whole device, and it puts a
 * device on a key's short press or its long press. The favourite channels are `composeNoScreenFavourites` in
 * `favourites.ts`, and the one activity, Watch TV, is `composeNoScreenActivity` in `activity.ts`, for the same
 * reason. A whole setup is `composeNoScreenSetup` in `setup.ts`, which runs the device, activity and favourite
 * composers in the order they need, and onto the empty configuration of `empty.ts` it is the setup built from
 * nothing, `buildNoScreenSetup`. A key a document chooses otherwise in a device's own map is `recipeKeys`,
 * `recipekeys.ts`, a device's alone, whose words a takeover names and whose unbound keys it states,
 * `deviceOwnKeys` and `deviceModeScans`. A power on delay's second copy, Watch TV's for a device with one power code, is
 * `powerOnDelayCopies`, `delay.ts`. Everything else refuses with a message saying why, as code-for-a-family's
 * fourth question asks, rather than borrowing another family's answer:
 *
 * * **No screen**, so the screen members refuse for good: a device's screen, an activity's row, menu and screen,
 *   the screen items, the font sets.
 * * **Not this family's shape**: the shared activity composer's start and activity keys, which build a start
 *   sequence, a menu row and keys of an activity map this family has none of, and the shared input composer's
 *   send, whose inputs send whole records after the input delay where this family's send one block copies after
 *   a tenth; the activity composer builds both its own way.
 * * **Not measured yet**: the wiring the builders check against, requirement R4; the sequences the send refuses,
 *   which no compile of this family holds. The state tables are the family's own, `statetables.ts`.
 *
 * A data member that cannot be stated refuses when it is read, `refusing` below, so a shared composer that asks
 * this family a question it has no answer to stops there with the reason, not with another family's answer.
 */
import type { ActivityKeyRules } from '../../compose/activityroles.ts';
import { ComposeError } from '../../shared/core.ts';
import { RECORD_SENDING_RANGES } from '../../shared/infrared.ts';
import type { ActivityStart, Family, FamilyFonts, FamilyTraits } from '../family.ts';
import { noScreenPowerOnDelayCopies } from './delay.ts';
import { NO_SCREEN_HARD_KEYS } from './keys.ts';
import { NO_SCREEN_SENDING, NO_SCREEN_SENDS, NO_SCREEN_TIMING } from './sends.ts';
import { NO_SCREEN_STATE_TABLES } from './statetables.ts';
import { noScreenBuildRefusals, noScreenFromRecipe } from './fromrecipe.ts';
import { placeOfGroup } from './setup.ts';
import { deviceModeScans, deviceOwnKeys } from './devices.ts';
import { deviceDigits, deviceFavourites } from './favourites.ts';
import { NO_SCREEN_RECIPE_KEYS } from './recipekeys.ts';
import { noScreenResolvedKeys } from './keyanswers.ts';
import { readWatchTv } from './activity.ts';

/** The models this family serves, as a person names them, for a refusal. */
const NAME = 'the Harmony 300 and 350';

/** Why a member about a screen has no answer here, for good. */
const NO_SCREEN = `${NAME} have no screen`;

/**
 * An object every property of which refuses when read, with `why`: a data member of the interface this family has
 * no answer for. A symbol, which is how a runtime asks whether something is a promise or how to print it, reads as
 * absent rather than refusing, so that holding the family is harmless and only asking it a question stops.
 */
function refusing<T extends object>(why: string): T {
  return new Proxy({} as T, {
    get(_target, property) {
      if (typeof property === 'symbol') return undefined;
      throw new ComposeError(`${why}: ${String(property)}`);
    },
  });
}

/** A member that is a function and refuses when called. */
const refuses = (why: string) => (): never => {
  throw new ComposeError(why);
};

/**
 * The Harmony 300 and 350's firmware builds on which our record may be written, `Family.recordReadOn`: 1.4, read in
 * both images that state it, the package's, which a Harmony 350 runs, and the Harmony 300's own build; in each the
 * section seeker is called for raw slots 3 to 12 and never 0 or 1, and the one routine that addresses the container's
 * header from a constant is called by the seeker and by the validator alone. The Harmony 300's two skins, 78 and 79,
 * beside the Harmony 350's 104. The file write, which cannot import this package, refuses any other build from a copy
 * of this list, `FILE_RECORD_READ_ON`, and `packages/remote/test/write/record-builds.test.ts` holds the two equal.
 */
export const NO_SCREEN_RECORD_READ_ON: Readonly<Record<number, readonly string[]>> = {
  104: ['1.4'],
  78: ['1.4'],
  79: ['1.4'],
};

export const NO_SCREEN_FAMILY: Family = {
  kind: 'compiled',
  name: NAME,
  traits: refusing<FamilyTraits>(`${NO_SCREEN}, so a screen item has no traits`),
  // No choice of ours is made for this family yet: a device's power on delay is the catalogue's, as Logitech's
  // compile of the test setup states every device's, and no activity key exists to choose.
  choices: {},
  deviceModeKeys: NO_SCREEN_HARD_KEYS,
  activityKeyRules: refusing<ActivityKeyRules>(`${NAME} have no activity map, so an activity's keys are its channel device's; the activity is composeNoScreenActivity`),
  // The facts measured on the family's 13 compiles, `statetables.ts`; the allocator beside them numbers a
  // setup's own variables, `noScreenStateVariables`.
  stateTables: NO_SCREEN_STATE_TABLES,
  wiring: { check: refuses(`the wiring is not built for ${NAME} yet, requirement R4`) },
  fonts: {
    faces: [],
    faceOf: () => ({ refusal: `${NO_SCREEN}, so nothing is lettered` }),
    sharesGlyphs: false,
    refusal: () => `${NO_SCREEN}, so nothing is lettered`,
  } satisfies FamilyFonts,
  sends: NO_SCREEN_SENDS,
  // How one command is sent, R89: the count and a held key's wait and pace, which reach every record and every copy
  // built from the command; the hold and the lead in would not reach the one block copies these remotes send digits and
  // inputs as, `sends.ts`.
  buildsSending: NO_SCREEN_SENDING,
  // How far each of those values goes: the shared composer's own bounds, since it builds this family's records.
  sendingRanges: RECORD_SENDING_RANGES,
  // A device's delays and repeat count a person states, R16 and R17, where the family keeps each, `sends.ts`.
  buildsTiming: NO_SCREEN_TIMING,
  buildsLearnedCodes: true,
  // A device's input sent every time, R95: Watch TV sends an input of a code of its own on every start already, and an
  // input that sets states, which this family sends nothing for, is not built, `composeNoScreenActivity`.
  buildsAlwaysSentInput: true,
  activityStart: refusing<ActivityStart>(`${NAME}'s activity has no start sequence of the screen families' shape; it is composeNoScreenActivity`),
  screenItems: refuses(NO_SCREEN),
  drawsName: refuses(NO_SCREEN),
  // No `activityScreenItems`: these remotes show an activity no screen, so there is none to read back and none to
  // refuse, which is what leaving the member out says, `Family.activityScreenItems`.
  // Watch TV, which no record holds, read off the list its key runs.
  ownActivities: readWatchTv,
  // Watch TV switches its devices in the metadata archive's order, which a build writes in the document's.
  switchesInDeviceOrder: true,
  // A device's key, read off its infrared group.
  deviceKeyOf: placeOfGroup,
  // A device's own map, the one its key selects, which is its device mode, and the keys a build binds in it by itself.
  deviceOwnKeys,
  deviceModeScans,
  // The favourite channels a device's own map holds, and the build that lays a document's there.
  deviceFavourites,
  deviceDigits,
  buildsFavourites: true,
  // The keys a document chooses otherwise in a device's own map; an activity has none here. What every key does is
  // read off a build of the document, `keyanswers.ts`, since a device's map here takes keys of other devices.
  recipeKeys: { ...NO_SCREEN_RECIPE_KEYS, resolve: noScreenResolvedKeys },
  composeDeviceScreen: refuses(NO_SCREEN),
  activityMenu: refuses(NO_SCREEN),
  menuMarkerWriter: refuses(NO_SCREEN),
  composeActivityRow: refuses(NO_SCREEN),
  activityDeviceList: refuses(`${NO_SCREEN}, and an activity's device list is a screen`),
  composeActivityScreen: refuses(NO_SCREEN),
  powerOnDelayCopies: noScreenPowerOnDelayCopies,
  // The configuration a recipe describes, from nothing, plan 014.
  fromRecipe: noScreenFromRecipe,
  // Where our record is written, decision 48.
  recordReadOn: NO_SCREEN_RECORD_READ_ON,
  buildRefusals: noScreenBuildRefusals,
};

export {
  ACTIVITY_FLAG, type ActivityPowerStep, composeNoScreenActivity, type ComposedNoScreenActivity, type NoScreenActivityDevice,
  type NoScreenActivityRequest, readWatchTv, WATCH_TV_SCAN,
} from './activity.ts';
export { composeNoScreenDevice, type ComposedNoScreenDevice, inCompilerOrder, mapOfGroup, type NoScreenDeviceRequest } from './devices.ts';
export {
  HOLD_TIME, NO_SCREEN_PARAMETERS, noScreenDigitEntryTable, noScreenLogArea, noScreenParameterBlock, noScreenSendEventEntries,
  noScreenSendEventLists, type NoScreenSendEventNumbers, noScreenStartUpLists, type NoScreenStartUpNumbers, noScreenStartUpTable,
  SEND_EVENT_PINS, type SendEventLists, SENDING_FLAG, START_UP_EVENT_COUNT, START_UP_OWN_EVENTS, startUpGroup,
  // The entry binding event 0xFF that makes a Harmony 300 send from groups 4 to 7, decision 28.
  ACKNOWLEDGED_AS, noScreenAcknowledgingEntry, UNMASKED_SEND_EVENT,
} from './constants.ts';
export {
  composeNoScreenFavourites, type ComposedNoScreenFavourites, NUMBER_SENDER_BAND, type NoScreenFavouritesRequest,
} from './favourites.ts';
export {
  type AccountDevice, DEVICE_KEYS, DIGIT_COPIES_BY_TYPE, FAVOURITE_SCANS, LONG_PRESS_GROUP_BASE, NO_SCREEN_HARD_KEYS,
  RECEIVER_TYPE, TELEVISION_TYPE, volumeSource,
} from './keys.ts';
export { type DelayCopy, noScreenPowerOnDelayCopies } from './delay.ts';
export { NO_SCREEN_SENDS, powerOnWaits } from './sends.ts';
export { NO_SCREEN_DEVICE_KEY_WORDS } from './recipekeys.ts';
export {
  buildEmptyNoScreenConfiguration, EMPTY_LIST_NUMBERS, EMPTY_ZONE_HOURS, type EmptyNoScreenConfiguration, type EmptyNoScreenOptions,
  INFRARED_GROUPS_BY_SKIN, infraredGroupsOf, NO_SCREEN_COUNT_WIDTHS,
} from './empty.ts';
export { noScreenSites, type NoScreenSite, type RemovedNoScreenDevice, withoutNoScreenDevice } from './remove.ts';
export {
  buildNoScreenStateTables, NO_SCREEN_FIRMWARE_STATE_RECORDS, NO_SCREEN_NARROW_MAX, NO_SCREEN_STATE_TABLES, type NoScreenStateDevice,
  type NoScreenStateRequest, type NoScreenStateTables, noScreenStateVariables, type NoScreenStateVariables, type NoScreenVariableRole,
} from './statetables.ts';
export {
  buildNoScreenSetup, composeNoScreenSetup, type ComposedNoScreenSetup, devicePlaces, type DevicePlace, groupOfPlace,
  type NoScreenSetupFromNothing, type NoScreenSetupRequest,
} from './setup.ts';
export {
  NO_SCREEN_ATTRIBUTIONS, type NoScreenAttributed, type NoScreenAttribution, noScreenAttributedBytes, type NoScreenAttributionOptions,
  noScreenRegions,
} from './attribution.ts';
export {
  activityList, type ActivityStepWrite, channelDigitsList, channelNumberList, type ConditionArm, conditionList, flipList, gateList,
  keyTimerRecords, type ListKind, type ListNames, NO_SCREEN_LIST_KINDS, numberSenderBlock, powerOnList, pressList, readChannelDigits,
  resetList, selectList, sendList, TIMER_RECORD_LENGTH, writesList,
} from './lists.ts';
export {
  NO_SCREEN_METADATA_AFTER, NO_SCREEN_METADATA_BEFORE, type NoScreenMetadataChoices, type NoScreenMetadataDevice,
  noScreenMetadataSection, noScreenMetadataXml, noScreenZipTime, ZIP_TIME_BEFORE_STAMP_SECONDS,
} from './metadata.ts';
