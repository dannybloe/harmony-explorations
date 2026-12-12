/**
 * **The remote's own words on the Harmony One**, the ones a configuration of this family draws that no person gave:
 * the menus' titles and the words of the keys below the screen, the start up screen's lines, Options and the clock
 * pickers, the status and firmware screens, the power off help, the welcome tour and the Remote Assistant. A device's
 * name, an activity's name and a command's label are the document's or the catalogue's and are not here.
 *
 * **The shape is `OneWords`, and a language is a file of that shape**: `english.ts` is the first and `dutch.ts` the
 * second, and another is a file of the same keys, entered in `ONE_LANGUAGES`, which lists it for a document to
 * state. The English file holds every key; another may hold some, and a word it lacks is drawn in English and
 * reported, `shared/language.ts`. The words a screen draws in lines at fixed places are tuples, so a translation has to say the same thing in as
 * many lines as the screen has places for; a block a screen centres, a status screen's or an assistant screen's, takes
 * any number of lines. Words are taken in Latin letters only. A language Logitech compiled a One in takes that compile's
 * words, as the English file takes their English compiles', since they are what a person who owns that One knows.
 *
 * **Every fixed word is here, and no reader finds a screen by one.** The family's readers find each screen, font and
 * name by the configuration's structure, its lists, records, handlers and the places things are drawn, so a
 * configuration built in any language reads as an English one does, `test/families/harmony-one/onereadersbystructure.test.ts`.
 *
 * **The builders take their words from `ONE_WORDS`**, which answers each word in the language the build speaks at the
 * moment it is asked, the document's, handed down by the family's entry points, `inTheDocumentsLanguage`; so a
 * builder asks inside the function that draws, never into a constant when its module loads.
 * `test/families/harmony-one/onewords.test.ts` holds the file to the keys the builders ask, both ways.
 */
import { spokenWords } from '../../shared/language.ts';
import { ONE_DUTCH } from './dutch.ts';
import { ONE_ENGLISH } from './english.ts';

/** Lines a screen draws at fixed places, as many as it has places. */
type Lines2 = readonly [string, string];
type Lines4 = readonly [string, string, string, string];
type Lines5 = readonly [string, string, string, string, string];
type Lines6 = readonly [string, string, string, string, string, string];
type Lines7 = readonly [string, string, string, string, string, string, string];

/** The words of one language, by what each is on the remote's screens. */
export interface OneWords {
  /** The words of the keys below the screen, each by where it goes: to the activity menu, Options, the device list. */
  readonly activitiesKey: string;
  /** The left key's two lines while an activity runs, where it goes back to that activity. */
  readonly currentActivityKey: Lines2;
  readonly optionsKey: string;
  readonly devicesKey: string;
  /** A working screen's left key, where the activity has favourite channels. */
  readonly favouritesKey: string;
  /** The left key on the settings screens, which goes back. */
  readonly back: string;
  readonly ok: string;
  readonly yes: string;
  readonly no: string;
  /** The welcome tour's key below the screen's right, which leaves the tour. */
  readonly exit: string;
  /** The activity menu's title. */
  readonly activityMenuTitle: string;
  /** The device lists' title. */
  readonly deviceListTitle: string;
  /** The word after a screen's page total at the top, "2 pages", on a screen of several pages. */
  readonly pages: string;
  /** What an activity's start up screen draws before its name, as one title with it. */
  readonly starting: string;
  /** The two lines every start up screen draws under its title. */
  readonly startupLines: Lines2;
  /** Options: its title and its rows. */
  readonly optionsTitle: string;
  readonly dateAndTime: string;
  readonly screenSoundsOff: string;
  readonly screenSoundsOn: string;
  readonly screenSensitivity: string;
  /** "Turn Remote Assistant" over "On" or "Off", one row. */
  readonly remoteAssistant: string;
  readonly on: string;
  readonly off: string;
  readonly tutorial: string;
  /** The settings pickers' titles. */
  readonly sensitivityTitle: string;
  readonly yearTitle: string;
  readonly monthTitle: string;
  readonly dayTitle: string;
  readonly hourTitle: string;
  readonly minuteTitle: string;
  readonly timeOfDayTitle: string;
  /** A sensitivity confirmation's line above the level chosen. */
  readonly sensitivitySet: string;
  /** The five sensitivity levels, the picker's order, Very Low first; a confirmation draws its level's. */
  readonly sensitivityLevels: Lines5;
  /** The Month picker's twelve, January first. */
  readonly months: readonly [string, string, string, string, string, string, string, string, string, string, string, string];
  readonly am: string;
  readonly pm: string;
  /** The clock's days along the top of the screen, Sunday first, as the weekday counts them. */
  readonly days: Lines7;
  /** A status screen's title, by its code. */
  readonly statusTitle: (code: number) => string;
  /** Each status code's lines, in code order, thirty, centred as a block. */
  readonly statusLines: readonly (readonly string[])[];
  /** The firmware screens' lines, each at its own place. */
  readonly lowBatteryMessage: string;
  readonly usbConnected: string;
  /**
   * The two lines USB Connected draws under its own on a configuration of ours, `OneChoices.usbNotice`, telling a
   * person to unplug the remote only when the app says so: the firmware draws nothing during a write and the remote
   * cannot tell when a write ends, so this screen sends the person to the program writing it.
   */
  readonly usbNotice: Lines2;
  readonly updateSuccessful: string;
  readonly upgradeSuccess: string;
  readonly updateInProgress: string;
  readonly learning: string;
  readonly firmwareUpgrade: string;
  readonly chargingProblem: Lines4;
  /** The power off help's title on every screen of it, the name of the state Help is pressed in. */
  readonly helpTitle: string;
  /** The attempt screen's first line, and the screen a household with nothing to switch off gets beside it. */
  readonly helpAttemptLine: string;
  readonly helpNothing: string;
  /** The power off help's paragraphs, each wrapped at the questions' width, and its questions about a device. */
  readonly helpAttempt: string;
  readonly helpFixed: string;
  readonly helpIfNot: string;
  readonly helpIsOff: (device: string) => string;
  readonly helpNowOff: (device: string) => string;
  /** An activity's help: a device's power asked, and asked again after a resend, the device as named. */
  readonly helpIsOn: (device: string) => string;
  readonly helpNowOn: (device: string) => string;
  /** An activity's help: a device's input asked, and asked again after a resend, both as named. */
  readonly helpIsSet: (device: string, input: string) => string;
  readonly helpNowSet: (device: string, input: string) => string;
  /**
   * An activity's help as Logitech's compiler words a state of its catalogue's, the device's and the state's names
   * together and the value with no "input", and a device with no power command; built only where their compiles are.
   */
  readonly helpIsAt: (device: string, value: string) => string;
  readonly helpNowAt: (device: string, value: string) => string;
  readonly helpEnsureOn: (device: string) => string;
  /** The welcome tour's screens: each one's lines at the margin, and the words drawn on its pictures. */
  readonly tourAnotherActivity: Lines5;
  readonly tourHelpButton: Lines4;
  readonly tourSelectingWatchTv: Lines6;
  readonly tourDisplay: Lines5;
  readonly tourDisplayButtons: Lines2;
  readonly tourHelpAsks: Lines4;
  readonly tourHelpQuestion: string;
  readonly tourActivities: Lines7;
  readonly tourWatchTv: Lines6;
  readonly tourWatchTvButton: string;
  readonly tourWelcomeTitle: string;
  readonly tourWelcome: Lines5;
  readonly tourArrows: Lines4;
  readonly tourOffButton: Lines5;
  readonly tourEasy: Lines6;
  /** The Remote Assistant's title on every screen of it, and the first line each draws. */
  readonly assistantTitle: string;
  readonly assistantHead: string;
  /** The Remote Assistant's screens' lines under its first, each a block centred on the screen. */
  readonly assistantHideQuestion: readonly string[];
  readonly assistantHidden: readonly string[];
  readonly assistantWelcome: readonly string[];
  readonly assistantDevicesOff: readonly string[];
  /**
   * The Remote Assistant's check after an activity starts, its five screens titled with the activity's name: what the
   * first start of an activity after the welcome says, and what every start says before Help is offered.
   */
  readonly assistantSetUp: readonly string[];
  readonly assistantHelpNow: readonly string[];
}

/**
 * Every language this family's words are written in, by the code a document states it by, English first and complete;
 * the family lists these for a document to state, `oneLanguages`.
 */
export const ONE_LANGUAGES: Readonly<Record<string, Partial<OneWords>>> = {
  en: ONE_ENGLISH,
  nl: ONE_DUTCH,
};

/** The codes of the languages this family has words in, English first: the languages a document of it may state. */
export function oneLanguages(): readonly string[] {
  return Object.keys(ONE_LANGUAGES);
}

/** The words the family's builders draw, each in the language spoken when it is asked, `spokenWords`. */
export const ONE_WORDS: OneWords = spokenWords('the Harmony One', ONE_ENGLISH, ONE_LANGUAGES);
