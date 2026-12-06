/**
 * A Harmony Touch's **Settings** and **Context** documents composed by us from a description, and what the remote
 * would mishandle in either, `favourites-and-settings.md` "Settings" and "Context".
 *
 * **What the two documents are, in one paragraph.** Settings is the remote's own settings, eleven rows each a name
 * and a list of values of which the remote reads the first: the screen's and the keys' brightness, how long the
 * screen stays on, the clock's format, the lock screen, the edit lock, the background, the motion sensor.
 * Context is about the account the remote belongs to: its number, the address of the user's favourites, the
 * screens' language, the user name shown on the account screen, whether an installer set the remote up, the setup
 * session, the country. Both arrive in every sync down among the six configuration documents,
 * `reference/architectures/harmony-touch/favourites-and-settings.md`, "Settings", "Settings, field by field" and
 * "Context".
 *
 * **Why Settings is composed as a change of rows the remote holds.** Settings is the one document the remote also
 * writes itself: a change on its own settings screens replaces the first value of a row in the document it holds
 * and hands the whole document up at the next sync, and it adds no row, so a setting missing from the document is
 * one nothing on the remote stores. A description therefore names rows by name and gives each a new first value,
 * and every other row, field and value is carried as the remote holds it; a row the remote does not hold is
 * refused rather than added, which is the same rule the remote's screens keep.
 *
 * **What the screens do with each value, read in the lab's firmware copy** (the screens' Lua,
 * `juniper/init.lua` and `appscommon/harmony.lua`; the lab's `work/touch-firmware/notes/8.4-preflight.md` has the
 * lines). `getRemoteSettings` reads a number row's first value with `tonumber` and a yes or no row's as `"true"` or
 * not, and gives the firmware's default when that leaves nothing. At the end of a committed sync the screens empty
 * their document cache and post `syncDone`, whose handler sets the screen's and the keys' backlight, the suspend
 * timeout, the clock and the background from the new document: **so those rows act at the sync's end, with no
 * restart**. The lock screen and the edit lock are read each time they are needed. The motion sensor and the
 * vibration are set only at start and on a change made on the screens, never at a sync's end: **a sync's value for
 * those acts at the next start**. `SETTING_ROWS` holds each row's kind, range and moment.
 *
 * **The ranges a composer allows** are the remote's own sliders where the reading shows a value outside them is
 * mishandled, and the reading's own range where it is designed:
 *
 * * the screen's brightness, 10 to 100: the backlight is held to that, but the fade before the screen sleeps reads
 *   the stored value unheld, `fadeBrightness`, and counts down from the backlight step it gives, so below 4 the
 *   count starts at 0, never meets 0 again, and the fade never ends; above 100 it starts above the backlight's top
 *   step, 26. The slider is 10 to 100;
 * * the keys' brightness, 0 to 100: below 5 the key light is off by design, `getVal`, which only a document
 *   reaches, the slider starting at 10; above 100 it is held to 100;
 * * the screen's timeout, 1 to 30 seconds, the slider's: the value times 1000 goes to the suspend timer unclamped,
 *   so 0 is a timer that fires at once after every wake, inferred, and above 30 is a timeout the slider cannot show;
 * * a yes or no row, `"true"` or `"false"`, the text Logitech's documents and the screens' own writes carry: a JSON
 *   `true` would read as off, since only the text `"true"` is yes.
 *
 * **Why Context is composed whole from a description of the fields that act.** Seven of Context's 21 fields are
 * read on a Touch synced through a computer, the six the reference names as acting and the country the usage report
 * carries; the other fourteen are read by nothing on such a remote or only by a hub's, a network client's or the
 * pairing code. So a description states exactly the seven, and the rest is carried as the remote holds it. Two of
 * the seven are the account's and are refused when they differ from what the remote holds: the account's number,
 * which the screens join into the address of every document they read and hand up, and the household's favourites
 * address, which decides which favourites document the remote asks for. A description that equals what the remote
 * holds gives exactly the document it holds: Context written by us with no change of behaviour.
 *
 * **What the gate refuses beyond the composer**, in `check.ts`, rule `setting mishandled`: the two values above
 * whose cost is more than one screen, a screen brightness whose fade never ends, so the remote never sleeps on
 * battery, and a timeout below a second, so it fades and sleeps right after every wake. Context's values that cost
 * more than one screen were already the gate's, `screens raise`.
 *
 * **Which architectures**: the Harmony Touch alone, firmware 4.15.330; its firmware reports 17 and Logitech's
 * templates file it under 18. The screens read are the production image's `juniper` skin.
 */
import type { FamilySetting, FamilySettings, SettingShown } from '../settings.ts';
import type { RecipeSetting } from '../../recipe/recipe.ts';
import { contrastWithWhite, WHITE_TEXT_CONTRAST } from '../../support/colour.ts';
import { copyOf } from '../../support/copy.ts';
import { ComposeRefusal } from './compose.ts';
import type { Context, Settings } from './documents.ts';

/** When a row's new value acts on the remote, read in the screens. */
export type SettingMoment = 'at the sync\'s end' | 'when it is next read' | 'at the next start';

/** One row a description may change: its kind, its range when a number, and when a sync's value acts. */
export type SettingRow =
  | { readonly kind: 'yes or no'; readonly acts: SettingMoment; readonly what: string }
  | { readonly kind: 'whole number'; readonly min: number; readonly max: number; readonly acts: SettingMoment; readonly what: string };

/**
 * The rows a description may change, the module header's ranges and moments. The background and the user's pictures
 * are not here: a background of the user's own needs its picture delivered with it, which is the picture route of
 * `favourites.ts` and not this composer's. `IsWiFiEnabled` and `TimeZoneFlag` are read by nothing on the remote, and
 * `HapticEffect` and `ActivityPressDuration` arrived in no sync measured, so none of them is offered.
 */
export const SETTING_ROWS: Readonly<Record<string, SettingRow>> = {
  ScreenBrightness: { kind: 'whole number', min: 10, max: 100, acts: 'at the sync\'s end', what: 'the screen\'s backlight' },
  KeyBrightness: { kind: 'whole number', min: 0, max: 100, acts: 'at the sync\'s end', what: 'the keys\' backlight, off below 5' },
  ScreenTimeout: { kind: 'whole number', min: 1, max: 30, acts: 'at the sync\'s end', what: 'seconds before the screen fades and sleeps, off USB power' },
  TwelveHourClock: { kind: 'yes or no', acts: 'at the sync\'s end', what: 'the clock in 12 hour form' },
  ScreenLockFlag: { kind: 'yes or no', acts: 'when it is next read', what: 'the lock screen when the screen fades' },
  EditLock: { kind: 'yes or no', acts: 'when it is next read', what: 'the Remote, Devices and Activities menus locked' },
  AccelFlag: { kind: 'yes or no', acts: 'at the next start', what: 'the motion sensor reporting' },
  HapticFlag: { kind: 'yes or no', acts: 'at the next start', what: 'vibration' },
};

/** Rows a description names that this composer does not change, each with the reason. */
const NOT_COMPOSED: Readonly<Record<string, string>> = {
  BackgroundImage: 'a background is a picture, and delivering one belongs to the picture route, not this composer',
  UserImages: 'the user\'s pictures are pictures, and delivering one belongs to the picture route, not this composer',
  IsWiFiEnabled: 'nothing on the remote reads it',
  TimeZoneFlag: 'nothing on the remote reads it',
  HapticEffect: 'no sync measured carried it, and the remote reads it as text with no stated range',
  ActivityPressDuration: 'no sync measured carried it, and no screen asks for it',
};

/** A Settings description, as `packages/remote/touch-settings/` holds them: rows by name, each its new first value. */
export interface OwnSettings {
  readonly values: Readonly<Record<string, string>>;
}

/**
 * The seven Context fields read on a Touch synced through a computer, the module header: the six that act and the
 * country of the usage report. A description states each of them and nothing else.
 */
export const CONTEXT_FIELDS_READ = ['AccountId-', 'HouseholdUserProfileUri', 'Language', 'Email', 'InstallerId', 'SetupSession', 'CountryCode'] as const;
export type ContextFieldRead = (typeof CONTEXT_FIELDS_READ)[number];

/** A Context description: the seven fields read, each as the document states it. It holds the account's identifiers, so it is kept with the user's data and never in a document. */
export type OwnContext = { readonly [field in ContextFieldRead]: unknown };

/** The two fields of the seven that are the account's own and are not changed by a description. */
const ACCOUNT_FIELDS: readonly ContextFieldRead[] = ['AccountId-', 'HouseholdUserProfileUri'];

const refuse = (message: string): never => {
  throw new ComposeRefusal(message);
};

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/**
 * Compose Settings from a description and the Settings the remote holds: each row the description names gets its
 * new value as its first value, and everything else is the held document's. **Refuses**, naming the row and never
 * quoting a held value: a held document with no list of rows; a description that names no row; a row this composer
 * does not change, with the reason (`NOT_COMPOSED`), or one it does not know; a row the held document lacks, or
 * holds twice; a value that is not text; a yes or no row's value other than `"true"` or `"false"`; a number row's
 * value that is not a whole number in decimal digits, or outside the row's range; and a value equal to the row's
 * first value now, which changes nothing.
 */
export function composeTouchSettings(description: OwnSettings, held: Settings): Settings {
  if (!isObject(held) || !Array.isArray(held.Settings)) refuse('the Settings the remote holds states no list of rows');
  const names = Object.keys(description.values ?? {});
  if (names.length === 0) refuse('the description changes no row');
  const out = copyOf(held) as Settings & { Settings: { Name?: unknown; Values?: unknown }[] };
  for (const name of names) {
    const value = description.values[name];
    if (NOT_COMPOSED[name] !== undefined) refuse(`${name} is not changed here: ${NOT_COMPOSED[name]}`);
    const row = SETTING_ROWS[name];
    if (row === undefined) refuse(`${name} is not a setting the remote reads`);
    const rows = out.Settings.filter((r) => isObject(r) && r.Name === name);
    if (rows.length !== 1) {
      refuse(`${name}: the Settings the remote holds has ${rows.length === 0 ? 'no such row, and a row is changed here as the remote\'s own screens change one, never added' : 'it twice'}`);
    }
    if (typeof value !== 'string') refuse(`${name}: the value is not text, which is what the remote's own writes and Logitech's documents carry`);
    if (row!.kind === 'yes or no' && value !== 'true' && value !== 'false') refuse(`${name}: a yes or no setting takes "true" or "false"`);
    if (row!.kind === 'whole number') {
      if (!/^(0|[1-9][0-9]*)$/.test(value!)) refuse(`${name}: the value is not a whole number written in decimal digits`);
      const n = Number(value);
      if (n < row!.min || n > row!.max) refuse(`${name}: ${value} is outside ${row!.min} to ${row!.max}, which the remote mishandles or its own screens cannot show`);
    }
    const target = rows[0]! as { Values?: unknown };
    const values: unknown[] = Array.isArray(target.Values) ? target.Values : [];
    if (values[0] === value) refuse(`${name}: the value equals the one the remote holds, which changes nothing`);
    target.Values = [value!, ...values.slice(1)];
  }
  return out;
}

/**
 * The seven fields read, as the Context the remote holds states them: the description that composes that Context
 * again unchanged. For the lab, where a description of the account's own Context is kept; nothing here prints it.
 */
export function describeTouchContext(held: Context): OwnContext {
  if (!isObject(held)) refuse('the Context the remote holds is not a JSON object');

  const fields = Object.fromEntries(CONTEXT_FIELDS_READ.map((f) => {
    return [f, copyOf((held as Record<string, unknown>)[f] ?? null)];
  }));

  return fields as OwnContext;

}

/**
 * Compose Context from a description of the seven fields read and the Context the remote holds: those seven from the
 * description, the other fourteen carried in the held document's order. **Refuses**, naming the field and never
 * quoting a value: a held document that is not an object; a description field that is not one of the seven, or one of
 * the seven left out; the account's number or the household's favourites address differing from what the remote
 * holds; an account number that is not a whole number or its digits; a language that is not a language and a region
 * joined by a hyphen; a user name that is not text; an installer that is neither null nor text; a setup session that
 * is not an object, whose `Type` is not 0, the setup complete, or whose `SetupType` is neither null nor text; and a
 * country that is neither null nor two capital letters.
 */
export function composeTouchContext(description: OwnContext, held: Context): Context {
  if (!isObject(held)) refuse('the Context the remote holds is not a JSON object');
  const given = Object.keys(description);
  for (const f of given) if (!(CONTEXT_FIELDS_READ as readonly string[]).includes(f)) refuse(`${f} is not one of the seven Context fields a Touch reads, and the others are carried as the remote holds them`);
  for (const f of CONTEXT_FIELDS_READ) if (!given.includes(f)) refuse(`the description leaves out ${f}, one of the seven Context fields a Touch reads`);
  const h = held as Record<string, unknown>;
  for (const f of ACCOUNT_FIELDS) {
    if (JSON.stringify(description[f] ?? null) !== JSON.stringify(h[f] ?? null)) refuse(`${f} differs from the Context the remote holds, and it is the account's, which a description does not change`);
  }
  const account = description['AccountId-'];
  if (!(typeof account === 'number' && Number.isInteger(account) && account > 0) && !(typeof account === 'string' && /^[1-9][0-9]*$/.test(account))) {
    refuse('AccountId- is not a whole number or its digits, and the screens join it into the address of every document they read');
  }
  const household = description.HouseholdUserProfileUri;
  if (household !== null && typeof household !== 'string') refuse('HouseholdUserProfileUri is neither null nor text');
  const language = description.Language;
  if (typeof language !== 'string' || !/^[a-z]{2,3}-[A-Za-z]{2,4}$/.test(language)) {
    refuse('Language is not a language and a region joined by a hyphen, the part before which the screens take as their language');
  }
  if (typeof description.Email !== 'string') refuse('Email is not text, and the account screen shows it as the user name');
  const installer = description.InstallerId;
  if (installer !== null && typeof installer !== 'string') refuse('InstallerId is neither null nor text');
  const session = description.SetupSession;
  if (!isObject(session)) refuse('SetupSession is not an object, which the screens read into when an activity first starts');
  const s = session as Record<string, unknown>;
  if (s['Type'] !== 0) refuse('SetupSession.Type is not 0, which marks the setup complete');
  if (s['SetupType'] !== null && s['SetupType'] !== undefined && typeof s['SetupType'] !== 'string') refuse('SetupSession.SetupType is neither null nor text');
  const country = description.CountryCode;
  if (country !== null && !(typeof country === 'string' && /^[A-Z]{2}$/.test(country))) refuse('CountryCode is neither null nor two capital letters');

  // The held document's own order, the seven replaced where they stand and appended where it lacks one.
  const out: Record<string, unknown> = {};

  for (const [k, v] of Object.entries(h)) {
    const read = (CONTEXT_FIELDS_READ as readonly string[]).includes(k);

    out[k] = read ? copyOf(description[k as ContextFieldRead]) : copyOf(v);
  }

  for (const f of CONTEXT_FIELDS_READ) {
    if (!(f in out)) {
      out[f] = copyOf(description[f]);
    }
  }

  return out as Context;
}

/**
 * A value as the screens' `tonumber` reads it, LuaJIT's: a JSON number as it is, a string of decimal or hexadecimal
 * digits with an optional sign and surrounding blanks as that number; anything else gives nothing, which the screens
 * replace with the firmware's default. A string LuaJIT would read some other way, `inf` or `nan`, is not modelled.
 */
export function luaNumber(x: unknown): number | undefined {
  if (typeof x === 'number') return Number.isFinite(x) ? x : undefined;
  if (typeof x !== 'string') return undefined;
  const t = x.trim();
  if (/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(t)) return Number(t);
  const hex = /^([+-]?)0[xX]([0-9a-fA-F]+)$/.exec(t);
  if (hex !== null) return (hex[1] === '-' ? -1 : 1) * Number.parseInt(hex[2]!, 16);
  return undefined;
}

/** The screen backlight's top step, `MAX_LCD_BRIGHTNESS` in the screens: a level of 100 is step 26. */
export const BACKLIGHT_STEPS = 26;

// ---------------------------------------------------------------------------------------------------
// A document's settings: the value a build writes for a row, and the family's defaults
// ---------------------------------------------------------------------------------------------------

/**
 * **One setting's value as the text the remote reads, checked against its row**, `SETTING_ROWS`: the one check every
 * route to a Touch's Settings takes, `settingsOfRows` in `fromnothing.ts`, which a document of version 2 reaches through
 * `touchSetupOfDocument` in `recipemaps.ts` and a setup file of the earlier form through its own block, and the one
 * judgement of a value the toolkit asks, `TOUCH_SETTINGS.refusedValue`, so a change, the check and the build say the
 * same of it. A document may state a yes or no row as true or false and a number row as a number; the earlier form's
 * block states every row as text. **Refuses**: a yes or no row's value other than true, false, `"true"` or `"false"`;
 * and a number row's value that is not a whole number in decimal digits, or is outside the range `SETTING_ROWS` gives
 * it, which is where the remote mishandles a value or its own screens cannot show it.
 */
export function settingText(name: string, value: string | number | boolean): string {
  const text = typeof value === 'string' ? value : String(value);
  const row = SETTING_ROWS[name];
  if (row === undefined) return refuse(`${name} is not a setting a Settings of ours writes`);
  if (row.kind === 'yes or no') {
    // A number stated for a yes or no row is refused like any other text: 1 is not true here.
    if (typeof value === 'number' || (text !== 'true' && text !== 'false')) refuse(`${name}: a yes or no setting takes "true" or "false"`);
    return text;
  }
  // A boolean stated for a number row would read as the text "true", which is no number, and is refused as one.
  if (typeof value === 'boolean' || !/^(0|[1-9][0-9]*)$/.test(text)) refuse(`${name}: the value is not a whole number written in decimal digits`);
  const n = Number(text);
  if (n < row.min || n > row.max) refuse(`${name}: ${text} is outside ${row.min} to ${row.max}, which the remote mishandles or its own screens cannot show`);
  return text;
}

/**
 * **What a Settings of ours writes for a row a document does not state**: the value the Settings document Logitech's
 * service writes for an account states, a table of ours. Read off the Settings their service sent the bench Touch in
 * the earliest sync recorded, and the same in the full sync after it: every row that states a value states the same
 * one as its default, `DefaultValue`, so the value the remote reads and Logitech's default agree,
 * `packages/config/test/families/harmony-touch/touch-setting-defaults.test.ts`.
 *
 * * **Five rows are Logitech's value**: the clock in 24 hour form, the lock screen on, the edit lock off, the keys'
 *   light at 35 and the motion sensor on. Two of them are not what the firmware takes for a row with no value, the
 *   clock, 12 hour there, and the lock screen, off there, `FIRMWARE_SETTINGS` in `read.ts`: a remote on an account
 *   shows Logitech's, so a document of ours starts where an account Logitech's service made starts.
 * * **Two rows are the firmware's**: Logitech's document states the screen's brightness and its timeout with no value
 *   and no default, and the remote then reads the firmware's own, 85 and 10 seconds, so a row of ours states those, which
 *   the remote reads alike.
 *
 * Every value is inside its row's range, `SETTING_ROWS`. **Which architectures**: the Harmony Touch alone; its firmware
 * reports 17 and Logitech's templates file it under 18.
 */
export const TOUCH_SETTING_DEFAULTS = {
  TwelveHourClock: false,
  ScreenBrightness: 85,
  ScreenTimeout: 10,
  ScreenLockFlag: true,
  EditLock: false,
  KeyBrightness: 35,
  AccelFlag: true,
} as const satisfies Readonly<Record<string, boolean | number>>;

/**
 * **How an interface shows each row a Settings of ours writes**, `SettingShown`, every label and unit as
 * `reference/architectures/harmony-touch/favourites-and-settings.md`, "Settings", states the row:
 *
 * * the clock, 12 hour or 24 hour, as named values, since on and off would not say which is which;
 * * the screen's and the keys' brightness as a share of the brightest: 100 is the backlight's top step and a lower
 *   setting is scaled in proportion, `reference/remotes/harmony-touch/display.md`, "The panel"; the keys' light is off
 *   below 5, which the range allows and the label does not need to say;
 * * the timeout in seconds before the screen goes to sleep, off USB power;
 * * the lock screen, the edit lock and the motion sensor on or off, the edit lock locking the Remote, Devices and
 *   Activities menus.
 *
 * **The motion sensor says what is not known**: the screens offer it only on hardware that reports the part, whether a
 * Touch has one is not checked, `reference/remotes/harmony-touch/hardware.md`, and what the remote does when it reports
 * is read nowhere.
 */
const TOUCH_SETTING_SHOWN: Readonly<Record<keyof typeof TOUCH_SETTING_DEFAULTS, SettingShown>> = {
  TwelveHourClock: {
    label: 'Clock',
    unit: {
      kind: 'named values',
      names: [
        { value: true, name: '12 hour' },
        { value: false, name: '24 hour' },
      ],
    },
  },
  ScreenBrightness: {
    label: 'Screen brightness',
    unit: { kind: 'percent' },
  },
  ScreenTimeout: {
    label: 'Screen timeout',
    unit: { kind: 'seconds' },
  },
  ScreenLockFlag: {
    label: 'Lock screen',
    unit: { kind: 'on or off' },
  },
  EditLock: {
    label: 'Edit lock',
    unit: { kind: 'on or off' },
  },
  KeyBrightness: {
    label: 'Key brightness',
    unit: { kind: 'percent' },
  },
  AccelFlag: {
    label: 'Motion sensor',
    unit: { kind: 'on or off' },
    notKnown: 'Whether a Harmony Touch has a motion sensor, and what the remote does when it reports, is not known.',
  },
};

/**
 * **The background as one colour of the person's choice**, the setting's name in a document: where stated, a set of
 * ours draws its background as that colour alone, with its small twin, in place of the picture of ours, R42. Not a
 * row of the remote's Settings: the remote holds a background as a picture's name, and the colour is what the picture
 * is drawn from.
 */
export const BACKGROUND_COLOUR = 'BackgroundColour';

/**
 * **The least contrast with white a Harmony Touch's background is taken at where the document states none**: the one
 * place the figure is stated for this model, read by the judgement below and by the model's capabilities, so changing
 * it here changes the change, the check, the build and what an application is told alike. The shared default, a choice
 * of ours and no reading of the remote's screens.
 */
export const TOUCH_BACKGROUND_CONTRAST: number = WHITE_TEXT_CONTRAST;

/**
 * **The least contrast with white as the document states it**, the setting's name: optional, a number from 1, which
 * takes every colour, to 21, white on black and the most any colour gives, and `TOUCH_BACKGROUND_CONTRAST` where left
 * out. Not a row of the remote's Settings: nothing on the remote holds it, and a background colour is judged by it.
 *
 * @privateRemarks
 * Decision 51.
 */
export const BACKGROUND_CONTRAST = 'BackgroundContrast';

/** The least a document may state, which every colour gives, and the most, which black alone gives. */
const LEAST_CONTRAST = 1;
const MOST_CONTRAST = 21;

/** Why a document's least contrast is not one, or undefined where it is: a number from 1 to 21. */
function contrastValueRefusal(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value >= LEAST_CONTRAST && value <= MOST_CONTRAST) return undefined;
  return `${BACKGROUND_CONTRAST} takes a number from ${LEAST_CONTRAST} to ${MOST_CONTRAST}, the contrast with white a `
    + `background colour must give at least`;
}

/**
 * **The least contrast a background colour is judged at for a document stating `stated`**: the document's own where it
 * states one the judgement takes, and the model's, `TOUCH_BACKGROUND_CONTRAST`, where it states none. A stated value
 * that is not one is refused on its own name, so it judges no colour and the model's stands.
 */
export function leastContrastOf(stated: Readonly<Record<string, RecipeSetting>> = {}): number {
  const own = Object.hasOwn(stated, BACKGROUND_CONTRAST) ? stated[BACKGROUND_CONTRAST] : undefined;
  return own !== undefined && contrastValueRefusal(own) === undefined ? own as number : TOUCH_BACKGROUND_CONTRAST;
}

/**
 * **Why a set of ours does not take a background colour**, or undefined where it does: a value that is no `#rrggbb`,
 * and a colour too light for the white text a Harmony Touch's screens draw on their background,
 * `reference/remotes/harmony-touch/display.md`, at `least`, the document's least contrast where it states one,
 * `leastContrastOf`, and `TOUCH_BACKGROUND_CONTRAST` where it does not. The one judgement the toolkit's change, its
 * check and the build take.
 */
export function backgroundColourRefusal(value: unknown, least: number = TOUCH_BACKGROUND_CONTRAST): string | undefined {

  const contrast = typeof value === 'string' ? contrastWithWhite(value) : undefined;

  if (contrast === undefined) return `${BACKGROUND_COLOUR} takes a colour written #rrggbb`;
  if (contrast >= least) return undefined;

  return `${BACKGROUND_COLOUR}: ${value as string} is too light for the white text a Harmony Touch draws on its `
    + `background, a contrast of ${contrast.toFixed(1)} to 1 where ${least} to 1 is the least taken`;

}

/**
 * **Why a set of ours does not take a least contrast**, or undefined where it does: a value that is no number from 1 to
 * 21, and one the background colour the document states does not give, in the colour's words, since the two are one
 * judgement and a document stating both has to hold them together.
 */
export function backgroundContrastRefusal(
  value: unknown,
  stated: Readonly<Record<string, RecipeSetting>> = {},
): string | undefined {

  const own = contrastValueRefusal(value);
  if (own !== undefined) return own;

  const colour = Object.hasOwn(stated, BACKGROUND_COLOUR) ? stated[BACKGROUND_COLOUR] : undefined;
  const why = colour === undefined ? undefined : backgroundColourRefusal(colour, value as number);

  return why === undefined ? undefined : `${BACKGROUND_CONTRAST} at ${value as number}: ${why}`;

}

/**
 * **The Harmony Touch's settings as its family states them**, `FamilySettings` in `families/settings.ts`: every row a
 * Settings of ours writes from a document, in the order it writes them, each with its kind from `SETTING_ROWS` and its
 * default from `TOUCH_SETTING_DEFAULTS`; and the rows the remote has that a Settings of ours does not write from a
 * document yet.
 *
 * **Why those are not built rather than not on the model.** The firmware reads each: the vibration and its effect,
 * which no sync measured carried, and the activity press duration, which no screen asks for, R47; and a background of
 * the person's own and the person's pictures, which a Settings of ours fills with our background, a picture delivered
 * beside the documents, so a person's choice of one waits on the look, R42. `IsWiFiEnabled` and `TimeZoneFlag` are rows
 * Logitech's documents carry and nothing on the remote reads, so they are in neither list: a document stating either
 * names a setting the remote does not have.
 */
export const TOUCH_SETTINGS: FamilySettings = {
  rows: Object.entries(TOUCH_SETTING_DEFAULTS).map(([name, value]): FamilySetting => {
    const row = SETTING_ROWS[name]!;
    return {
      name,
      takes: row.kind === 'yes or no' ? { kind: 'yes or no', choices: [true, false] } : { kind: 'whole number', min: row.min, max: row.max },
      default: value,
      // The name is a key of the defaults, which `Object.entries` forgets: both tables are keyed by the same names.
      ...TOUCH_SETTING_SHOWN[name as keyof typeof TOUCH_SETTING_DEFAULTS],
    };
  }),
  notBuilt: { HapticFlag: 47, HapticEffect: 47, ActivityPressDuration: 47, BackgroundImage: 42, UserImages: 42 },
  // The background drawn as one colour, seen on a unit, `reference/remotes/harmony-touch/display.md`.
  colours: [
    {
      name: BACKGROUND_COLOUR,
      label: 'Background colour',
    },
  ],
  // A choice of ours, decision 51, that the colour is judged by: shown as the ratio it is, against the white text the
  // screens draw on the background.
  limits: [
    {
      name: BACKGROUND_CONTRAST,
      takes: {
        kind: 'number',
        min: LEAST_CONTRAST,
        max: MOST_CONTRAST,
      },
      default: TOUCH_BACKGROUND_CONTRAST,
      label: 'Least contrast with white text',
      unit: { kind: 'contrast ratio' },
    },
  ],
  // The build's own check, asked rather than copied, so the toolkit refuses what the build refuses in its words.
  refusedValue: (name, value, stated = {}) => {
    if (name === BACKGROUND_COLOUR) return backgroundColourRefusal(value, leastContrastOf(stated));
    if (name === BACKGROUND_CONTRAST) return backgroundContrastRefusal(value, stated);
    try {
      settingText(name, value);
      return undefined;
    } catch (error) {
      if (error instanceof ComposeRefusal) return error.message;
      throw error;
    }
  },
};
