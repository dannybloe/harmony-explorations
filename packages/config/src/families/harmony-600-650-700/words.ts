/**
 * **The remote's own words on the Harmony 600, 650 and 700**, the ones a configuration of this family draws that no
 * person gave: the titles and bottom words of the menus and pages, the start up screen's and Off's lines, an activity's Help, and
 * Help held's delay fixing menu and the firmware's own screens. A device's name, an activity's name and a command's label are the document's or the
 * catalogue's and are not here.
 *
 * **The shape is `FourSlotWords`, and a language is a file of that shape**: `english.ts` is the first and `dutch.ts`
 * the second, and another is a file of the same keys, entered in `FOUR_SLOT_LANGUAGES`, which lists it for a document
 * to state. The English file holds every key; another may hold some, and a word it lacks is drawn in English and
 * reported, `shared/language.ts`. The words a screen draws in lines at fixed places are tuples, so a translation has to
 * say the same thing in as many lines as the screen has places for. Words are taken in Latin letters only. A language
 * Logitech compiled these remotes in takes those compiles' words, as the English file takes their English compiles',
 * since they are what a person who owns such a remote knows.
 *
 * **The builders take their words from `FOUR_SLOT_WORDS`**, which answers each word in the language the build speaks
 * at the moment it is asked, the document's, handed down by the family's entry points, `inTheDocumentsLanguage`; so
 * a builder asks inside the function that draws, never into a constant when its module loads.
 * `test/families/harmony-600-650-700/words.test.ts` holds the file to the keys the builders ask, both ways.
 */
import { spokenWords } from '../../shared/language.ts';
import { FOUR_SLOT_DUTCH } from './dutch.ts';
import { FOUR_SLOT_ENGLISH } from './english.ts';

/** The words of one language, by what each is on the remote's screens. */
export interface FourSlotWords {
  /** An activity's start up screen's title, broken greedily onto at most two lines, `fixedLineScreenParts`. */
  readonly startupTitle: (activity: string) => string;
  /** The three lines every start up screen draws under its title, each centred, `STARTUP_FIXED_LINE_Y`. */
  readonly startupLines: readonly [string, string, string];
  /** All Off's title, drawn where a start up screen draws its own. */
  readonly offTitle: string;
  /** The word under the working screen's centre key, which goes to the device list. */
  readonly workingScreenBottom: string;
  /** The word under a device page's centre key, which goes back. */
  readonly devicePageBottom: string;
  /** The title of the device lists, the idle one, each activity's own and the two row one. */
  readonly deviceListTitle: string;
  /** The title of the activity menu. */
  readonly activityMenuTitle: string;
  /** The idle device list's bottom word, which goes to the activities. */
  readonly idleDeviceListBottom: string;
  /** An activity's own device list's bottom word and the two row list's, which go back to the activity. */
  readonly activityDeviceListBottom: string;
  /** The activity menu's bottom word, which goes to the device list. */
  readonly activityMenuBottom: string;
  /** The bottom word of the firmware screens that have one, the two placeholders and Low Battery. */
  readonly firmwareExit: string;
  /** The placeholder an activity key with no activity on it opens, four lines from the left edge. */
  readonly addActivityHere: readonly [string, string, string, string];
  /** The placeholder the menus open while there is no activity, three lines from the left edge. */
  readonly addActivities: readonly [string, string, string];
  /** The firmware screens' lines, each at its own place, `firmwareTemplatesByName`. */
  readonly usbConnected: string;
  readonly lowBattery: string;
  readonly pleaseCharge: readonly [string, string];
  readonly insertBatteries: string;
  readonly unableToCharge: readonly [string, string];
  readonly updateSuccessful: string;
  readonly upgradeSuccessful: readonly [string, string];
  readonly readyToLearn: readonly [string, string, string];
  readonly commandReceived: readonly [string, string];
  readonly terminateEntry: string;
  /** An activity's Help: the attempt's title, drawn where a start up screen draws its own, `fixedLineScreenParts`. */
  readonly helpAttempt: string;
  /** An activity's Help: the screen after each answer that may have fixed it, centred above No and Yes. */
  readonly helpFixed: string;
  /** An activity's Help: a device's power asked, and asked again after one resend, the device as named. */
  readonly helpIsOn: (device: string) => string;
  readonly helpNowOn: (device: string) => string;
  /** An activity's Help: a device's input asked, and asked again after one resend, both as the document names them. */
  readonly helpIsSet: (device: string, input: string) => string;
  readonly helpNowSet: (device: string, input: string) => string;
  /** Off's Help: a device asked whether it is off, and asked again after one resend, the device as named. */
  readonly helpIsOff: (device: string) => string;
  readonly helpNowOff: (device: string) => string;
  /** An activity's Help: the lower left and lower right keys beside the screen, and the word under its centre key. */
  readonly helpNo: string;
  readonly helpYes: string;
  readonly helpExit: string;
  /** Help held, the delay fixing menu: the title on its screens, and the question it opens with, centred above No and Yes. */
  readonly delayFixingTitle: string;
  readonly delayFixingAsk: string;
  /** The picker's title, one corner per device, and the word under its centre key, which leaves the menu. */
  readonly delayPickerTitle: string;
  readonly delayExit: string;
  /** A device's own screen: its two rows, and the word under the centre key, which goes back. */
  readonly delaySetToDefault: string;
  readonly delayChange: string;
  readonly delayBack: string;
  /** The choice of delay: its two rows. */
  readonly delayPowerOn: string;
  readonly delayInterDevice: string;
  /** A delay's own screen: its title, what it asks of the device as named, the keys beside it and the word under it. */
  readonly delayPowerOnTitle: string;
  readonly delayInterDeviceTitle: string;
  readonly delaySetPowerOn: (device: string) => string;
  readonly delaySetInterDevice: (device: string) => string;
  readonly delayLess: string;
  readonly delayMore: string;
  readonly delayDone: string;
  /** A delay's value as the screen draws it between the two keys, from tenths of a second. */
  readonly delayValue: (tenths: number) => string;
  /** The screen after "Set to default", the device as named, and its one key. */
  readonly delayDefaulted: (device: string) => string;
  readonly delayOk: string;
  /**
   * All Off's offer, after Help found a device needing a second try several times: what went wrong, the device as
   * named, for its power and for its input, and the lower right key that opens the device's delay screen.
   */
  readonly fixOfferPower: (device: string) => string;
  readonly fixOfferInput: (device: string) => string;
  readonly fixNow: string;
  /** Leaving the offer: whether to switch the system off now, centred above No and Yes. */
  readonly fixTurnOff: string;
  /** From an offer's second showing on, before that question: whether to stop offering, and the key that stops it. */
  readonly fixPrompts: string;
  readonly fixPromptsOff: string;
  /** The screen after the offers are turned off, above OK. */
  readonly fixNoMore: string;
  /**
   * The Remote Assistant, `assistant.ts`: its title; what an activity's screen says, centred above the lower corners;
   * what the screen after All Off says; the lower left key that turns it off, on two lines; and the word under the
   * centre key, which leaves it.
   */
  readonly assistantTitle: string;
  readonly assistantActivity: string;
  readonly assistantOff: string;
  readonly assistantTurnOff: readonly [string, string];
  readonly assistantExit: string;
}

/**
 * Every language this family's words are written in, by the code a document states it by, English first and complete;
 * the family lists these for a document to state, `fourSlotLanguages`.
 */
export const FOUR_SLOT_LANGUAGES: Readonly<Record<string, Partial<FourSlotWords>>> = {
  en: FOUR_SLOT_ENGLISH,
  nl: FOUR_SLOT_DUTCH,
};

/** The codes of the languages this family has words in, English first: the languages a document of it may state. */
export function fourSlotLanguages(): readonly string[] {
  return Object.keys(FOUR_SLOT_LANGUAGES);
}

/** The words the family's builders draw, each in the language spoken when it is asked, `spokenWords`. */
export const FOUR_SLOT_WORDS: FourSlotWords = spokenWords('the Harmony 600, 650 and 700', FOUR_SLOT_ENGLISH, FOUR_SLOT_LANGUAGES);
