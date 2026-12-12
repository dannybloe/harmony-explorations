/**
 * Every choice of ours the One family makes, the Harmony One, each defaulting to the value it had
 * while it was a constant. The rule that sorts a constant here rather than into the
 * module using it is `harmony-600-650-700/choices.ts`'s: nothing on a remote or in Logitech's compiles fixes it.
 *
 * One survives the sort. The row fonts `menus.ts` keeps are the corpus's own, font 9 for a device page's
 * rows and font 7 for a menu's; the title is where this project departs from it.
 */
import { iconNames } from '../../drawing/icons.ts';
import type { OxaniumWeight } from '../../drawing/lettering.ts';
import { ComposeError } from '../../shared/core.ts';
import type { CommonChoices } from '../family.ts';
import type { OneIconPicture } from './pictures.ts';

export interface OneChoices extends CommonChoices {
  /**
   * The font a composed device page's title is drawn in, as a base slot 7 index. The corpus titles its
   * device modes with font 10, which carries only the glyphs the existing titles use, so a new title would
   * be refused for most words; font 9, the row font, is the same height and the one set that carries the
   * whole alphabet the configuration draws anywhere.
   */
  readonly deviceTitleFont: number;
  /**
   * The colours of an activity's boxes, its pads on the working screen and its row on the activity menu, as
   * `#rrggbb`: the one colour it is filled with and the rim drawn around it. Logitech draws its activity pads
   * in a blue gradient and its device pads in orange. Ours are one flat blue, a deeper blue chosen with the colour
   * playground: a label's letters are smoothed against the colour behind them, which a gradient does not have.
   */
  readonly activityBox: { readonly fill: string; readonly rim: string };
  /**
   * The colours of a device's boxes, its pads on a device page and its row on the device list, as `activityBox`.
   * Flat. A green chosen with the colour playground, after Logitech's own orange-brown, the
   * average `#ae6a37` of its device gradient on the pads of all fifteen Harmony One compiles in the lab, was
   * tried and set aside; the rim is the one chosen for that orange-brown and kept.
   */
  readonly deviceBox: { readonly fill: string; readonly rim: string };
  /**
   * The colours of the settings screens' boxes, as `activityBox`: the rows on Options and the pads of the clock pickers
   * and Screen Sensitivity, which Logitech draws in a green gradient. Neither an activity's colour nor a device's, so a
   * third one, chosen with the colour playground. The pictures that take it are the fixed pictures of `pictures.ts`.
   */
  readonly settingsBox: { readonly fill: string; readonly rim: string };
  /**
   * Whether the configuration keeps Logitech's fixed pictures, the status strip's, the firmware screens', the power
   * off help's, the settings buttons' and the whole screen background with the three photographs six blank screens
   * draw. Off by default: ours are drawn in their place, each Logitech's size, its transparency by `logitechMasks`,
   * and the background is one black picture those six screens draw too.
   */
  readonly logitechPictures: boolean;
  /**
   * Whether our fixed pictures take their transparency off the Logitech picture each replaces, its mask,
   * `onePictureRows`. Off by default: a picture is transparent where our own drawing leaves a pixel empty,
   * `onePictureOwnRows`, which reads no picture of Logitech's and is what a configuration built from nothing has. The
   * masked form stays on offer while no remote has shown the rule's own. Taken only where `logitechPictures` is off.
   */
  readonly logitechMasks: boolean;
  /**
   * Whether the whole screen background, all black, is drawn by one instruction that fills the screen, screen opcode
   * 1, in place of a 176 by 220 picture of 77445 bytes, `withPictureFilled`. On by default since
   * the firmware's handler is read: it writes the rectangle's colour to every pixel of it, so the screen shows what the
   * picture showed. Off, the background stays the one black picture. Taken only where
   * `logitechPictures` is off, since it is that picture of ours that becomes the fill.
   */
  readonly backgroundFill: boolean;
  /**
   * The icon of Material Design Icons, `icons.ts`, each of our pictures that draws one wears, in white: the sending
   * mark of the status strip, the firmware screens' pictures and the power off help's. The Harmony 650's choices for
   * the same screens where it has them, and the rest chosen on a sample.
   */
  readonly pictureIcons: Readonly<Record<OneIconPicture, string>>;
  /**
   * The weight a label on one of our boxes is lettered in, when the blending step smooths it against the box,
   * `oneLabelWeight`. Lighter than the Bold the configuration's own sets take, a choice of ours.
   */
  readonly labelWeight: OxaniumWeight;
  /**
   * The weight the start up screen's "Starting" title is lettered in, in a set of its own smoothed against the
   * screen, `ExtraFontSet`: lighter than its face's Bold, a choice of ours.
   */
  readonly startTitleWeight: OxaniumWeight;
  /**
   * The colour keys, `entrylooks.ts`, by the names `SCREEN_COLOUR_KEYS` gives them: per colour, the labels that name it
   * on a pad no document states, compared without case, and the colour its circle is drawn in, which a circle a
   * document names by the colour's name takes too. English and Dutch names by default, since the test setup is Dutch;
   * the colours chosen with the colour playground.
   */
  readonly colourButtons: Readonly<Record<string, { readonly names: readonly string[]; readonly colour: string }>>;
  /**
   * A circle's diameter in pixels: behind nothing, behind an icon, and the least behind a text, which grows to hold
   * the text it stands behind, every such circle of a configuration as large as the largest, up to the pad's height
   * less a pixel above and below; and the outline drawn around it, its colour and its width in pixels.
   */
  readonly colourCircle: {
    readonly alone: number;
    readonly withIcon: number;
    readonly withLabel: number;
    readonly outline: { readonly colour: string; readonly width: number };
  };
  /**
   * The dark ink a text or an icon on a circle may take, `#rrggbb`, and the shadow its letters are drawn with. The
   * light ink is the pad's own, the white its labels are drawn in; of the two, the one whose contrast with the circle's
   * colour is higher is taken, `inkOn`, so a person states no ink.
   */
  readonly darkInk: { readonly ink: string; readonly shadow: string };
  /** The grid square, in pixels, an icon a screen entry shows is drawn in: on the pad's box, and on a circle. */
  readonly entryIconGrid: { readonly onBox: number; readonly onCircle: number };
  /** The grid square, in pixels, an activity's icon is drawn in on its menu row and on its start up screen. */
  readonly activityIconGrid: { readonly row: number; readonly startup: number };
  /**
   * The icon of Material Design Icons, `icons.ts`, an activity of each MyHarmony type wears on its menu row
   * and its start up screen, drawn in white; a type not listed wears `otherActivityIcon`.
   */
  readonly activityIcons: Readonly<Record<string, string>>;
  readonly otherActivityIcon: string;
  /**
   * The icon a device list row wears, by Logitech's numeric device type as the catalogue states it,
   * `CatalogueDevice.deviceType`: only the four types `DEVICE_TYPE_NAMES` names are given one, and every other
   * device wears `otherDeviceIcon`, since an icon for an unnamed type would be a guess at what it is.
   */
  readonly deviceIcons: Readonly<Record<number, string>>;
  readonly otherDeviceIcon: string;
  /**
   * How many seconds the screen stays lit, `withScreenLight`. Logitech's compiles all hold 10, which is the default;
   * the test setup takes longer, since ten seconds is too short to test with.
   *
   * **This and the next two are the remote's own settings**, which a document states in `settings` and never in
   * `choices`, `ONE_SETTINGS` in `settings.ts`: they stay members here because every builder composes with this one
   * object, and a build sets them from the document's settings, `oneRecipeChoices`. This one is the setting `GlowTime`.
   */
  readonly screenLightSeconds: number;
  /**
   * Whether the remote shows the Remote Assistant's welcome and its "devices off" screen when it starts, the setting
   * `startupAssistant`. Logitech's compiles show them, and since a write restarts the remote they come up after every
   * write; off, a choice of ours. On a configuration of ours on builds the start's ladder and the Assistant's five
   * screens without the tour, and Options' row, `emptynumbering.ts`; on one of Logitech's it starts the variable at 0 or
   * past the Assistant at 3, `withoutStartupAssistant`.
   */
  readonly startupAssistant: boolean;
  /**
   * Whether the Remote Assistant asks after an activity starts, the setting `activityAssistant`: five screens per
   * activity titled with its name, "The remote has now set up your system for this Activity." the first time after the
   * welcome, then "If any devices are not set up correctly, press "Help" now." at every start until a person hides it,
   * `activityassistant.ts`. Logitech's compiles hold it for every activity and switch it with the welcome at start, on
   * the one variable; ours switches each on its own, and both keep Options' row that shows the Assistant again. Off,
   * a choice of ours, as `startupAssistant`.
   */
  readonly activityAssistant: boolean;
  /**
   * Whether a setup composed onto one of Logitech's compiles keeps its welcome tour (eleven screens) and Remote Assistant
   * (five) at all. Off, a choice of ours, since a person reads the manual instead: the sixteen
   * screens, the lists, hit pages and pictures only they reach are left out, and Options loses "Turn Remote Assistant
   * On" and "Tutorial", `withoutTourAndAssistant`. On, the configuration keeps Logitech's, and `startupAssistant`
   * decides whether the assistant shows at start. A configuration of ours holds no tour, which is not built.
   */
  readonly welcomeTour: boolean;
  /**
   * Whether the remote starts with its screen's sounds on, the setting `screenSounds`: the start opens the firmware's
   * sound gate, as every compile of Logitech's does, or closes it, `OneWiringSettings.screenSounds`. On, as theirs.
   */
  readonly screenSounds: boolean;
  /**
   * The touch panel's sensitivity the remote starts with, the setting `screenSensitivity`: 0 sends none and the panel
   * keeps what it holds, as on every compile of Logitech's; 1 to 5 are Options' five levels from Very Low to Very High,
   * sent at every start, `oneSensitivityOperand`.
   */
  readonly screenSensitivity: number;
  /**
   * Whether the clock counts twelve hours, the setting `TwelveHourClock`: the strip along the top draws "1:" to "12:"
   * and Date and Time asks for AM or PM, as every English compile of Logitech's; or twenty four, "00:" to "23:" and
   * no Time of Day picker, as their European compiles. Twelve, as theirs in English.
   */
  readonly twelveHourClock: boolean;
  /**
   * Whether USB Connected draws two lines under its own telling a person to unplug the remote only when the app says
   * so, `OneWords.usbNotice`: the remote cannot tell when a write ends, so the screen sends the person to the program
   * writing it. The firmware draws nothing while a host erases and writes and no command a host sends makes it draw,
   * so the screen the cable brought up is what the remote shows through a write,
   * `reference/remotes/harmony-one/behaviour.md`, "On the cable"; it shows on every connection, a read included. On
   * by default, a choice of ours; off, the screen draws its one line, as Logitech's compiles do. A setup composed onto
   * one of Logitech's compiles keeps that compile's screen.
   */
  readonly usbNotice: boolean;
  /**
   * **The colour behind everything the screens draw**, `#rrggbb`, the setting `BackgroundColour`, which a document states
   * in `settings`: the whole screen background, drawn by one fill or one picture, and the paper of every fixed picture
   * of ours drawn on it, the status strip's, the firmware screens', the power off help's and the corners of the
   * settings buttons, `pictures.ts`, and the two font sets of ours smoothed against the screen, `fontsets.ts`. Black,
   * Logitech's, by default, which keeps every build as it was. Every other text is smoothed against what is drawn under
   * it by the blending, and every box of ours against the colour around it, so both follow the colour by themselves.
   */
  readonly background: string;
}

export const ONE_CHOICES: OneChoices = {
  deviceTitleFont: 9,
  screenLightSeconds: 10,
  startupAssistant: false,
  activityAssistant: false,
  welcomeTour: false,
  screenSounds: true,
  screenSensitivity: 0,
  twelveHourClock: true,
  usbNotice: true,
  background: '#000000',
  activityBox: { fill: '#166fa7', rim: '#bfeeff' },
  deviceBox: { fill: '#1c9c53', rim: '#e8cbb4' },
  settingsBox: { fill: '#f76100', rim: '#ffefde' },
  logitechPictures: false,
  logitechMasks: false,
  backgroundFill: true,
  pictureIcons: {
    'sending mark on': 'wifi', 'Low Battery': 'battery-alert-variant-outline', 'USB Connected': 'usb',
    'charging problem': 'close-circle-outline', 'charging screen': 'battery-charging', power: 'power', 'sending, large': 'wifi',
  },
  labelWeight: 'Medium',
  startTitleWeight: 'Medium',
  colourButtons: {
    red: { names: ['Red', 'Rood'], colour: '#db1200' },
    green: { names: ['Green', 'Groen'], colour: '#74a470' },
    yellow: { names: ['Yellow', 'Geel'], colour: '#e6c419' },
    blue: { names: ['Blue', 'Blauw'], colour: '#1164e8' },
  },
  colourCircle: { alone: 32, withIcon: 38, withLabel: 38, outline: { colour: '#ffffff', width: 1.5 } },
  darkInk: { ink: '#000000', shadow: '#5a5a5a' },
  entryIconGrid: { onBox: 32, onCircle: 26 },
  activityIconGrid: { row: 32, startup: 40 },
  activityIcons: {
    WatchTV: 'television-classic', WatchDvd: 'movie-open', ListenToMusic: 'music', PlayGame: 'gamepad-variant',
  },
  otherActivityIcon: 'remote-tv',
  deviceIcons: { 1: 'television', 2: 'vhs', 4: 'disc-player', 5: 'audio-video' },
  otherDeviceIcon: 'remote',
};

/**
 * **A recipe's choices over `ONE_CHOICES`**, checked, which `oneRecipeChoices` in `settings.ts` takes with the
 * members a document's settings set over them, for `Family.readChoices` and the build: a choice
 * the family does not make is refused by name, so a misspelt one is not silently the default, and an icon is refused
 * where Material Design Icons has none of that name. **Each choice is taken whole**: a recipe that states
 * `activityBox` states its fill and its rim, since a reference recipe states every choice anyway and a half stated box
 * would be a default slipping in.
 */
export function oneChoices(given: Readonly<Record<string, unknown>>): OneChoices {
  for (const name of Object.keys(given)) {
    if (!(name in ONE_CHOICES)) throw new ComposeError(`the Harmony One makes no choice called ${name}`);
  }
  const choices = { ...ONE_CHOICES, ...given } as OneChoices;
  const icons = new Map<string, string>([
    ...Object.entries(choices.pictureIcons), ...Object.entries(choices.activityIcons),
    ...Object.entries(choices.deviceIcons).map(([type, icon]) => [`device type ${type}`, icon] as [string, string]),
    ['other activities', choices.otherActivityIcon], ['other devices', choices.otherDeviceIcon],
  ]);
  for (const [what, icon] of icons) {
    if (!iconNames().has(icon)) throw new ComposeError(`${what} cannot draw ${icon}: Material Design Icons has no icon of that name`);
  }
  return choices;
}
