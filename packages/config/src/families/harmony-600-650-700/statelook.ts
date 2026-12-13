/**
 * A state's look on a configuration of ours.
 *
 * In the state colours, a screen of a state draws that state's flat background and queues a
 * corner program whose case 0 paints the corner in the same colour, the case the sending mark is not drawn
 * in. An empty configuration holds the idle state's pair alone, since its two menus are the only screens it
 * has and the placer refuses a picture nothing draws. So the first device's pages find no device look to
 * draw, and this adds it: the background, the patch and a corner program, each made by the generator that
 * made the idle one, `stateBackgroundBytes`, `statePatchBytes` and `cornerProgram`. Nothing is read off a
 * compile. The mark the new program draws is the file's own, the picture the existing corner program's mark
 * case draws, so both programs show the same mark.
 *
 * **Found again by content in the colour**, `stateLookOf`, since every composer after this moves addresses:
 * the one picture of the background's bytes, the one of the patch's, and the one corner program, as
 * `cornerPrograms` lists them, whose case 0 draws that patch.
 *
 * **The program is appended to base slot 11**, so its entry is the table's length, and that has to stay
 * below the 256 a queued program can reach, since the firmware indexes the table with the operand's low byte
 * alone. An empty configuration's table holds six entries.
 *
 * **A subscreen is given a look of its own the same way**, in its own colour, `withSubscreenLooks`: a shade of the screen
 * it opens from, `subscreenShade`, or the colour its document states, `subscreenColours`. The remote draws it as it draws
 * the states' looks, a flat background, a patch and a corner program, so nothing here asks the firmware anything new.
 *
 * The Harmony 650 and 700, the models the state colours are built for. Read only towards hardware.
 */
import { u24 } from '../../support/bytes.ts';
import type { ContainerPiece, PieceRef } from '../../assembly/frame.ts';
import { layOutContainer, takeApart } from '../../assembly/frame.ts';
import { archSlot, type Container, parse } from '../../container/gspm.ts';

import { deviceListRows } from '../../inventory/inventory.ts';
import { SCREEN_TABLE_SLOT } from '../../screens/screen.ts';
import { modeRecords } from '../../container/sections.ts';
import { activityMenus, type ScreenOfRows } from '../../shared/menus.ts';
import { contentKey } from '../../screens/screencategories.ts';
import { rgb565, rgbTo565 } from '../../screens/png.ts';
import { colourChannels, contrastOf, contrastWithWhite, WHITE_TEXT_CONTRAST } from '../../support/colour.ts';
import { ComposeError } from '../../shared/core.ts';
import { cornerPrograms, DEVICE_MODE_PROGRAM_TAG, inOurLook, type KeyMapEntry, type PageFrame, picturesByContent } from './chrome.ts';
import { cornerPlaceAt, cornerProgram, cornerProgramAt } from './empty.ts';
import {
  type BackgroundColours, ONE_LOOK_SKINS, pageBackgroundColour, RUNNABLE_SCREEN_PROGRAMS, SCREEN_STATES, stateBackgroundBytes, stateBackgroundColour,
  statePatchBytes,
} from './backgrounds.ts';
import { fourSlotWorkingScreens } from './activityscreen.ts';
import { FOUR_SLOT_CHOICES } from './choices.ts';

/** Where a state's look sits: its background and its patch as addresses, its corner program as a base slot 11 entry. */
export interface StateLook {
  background: number;
  patch: number;
  corner: number;
}

/** Where `cornerProgram`'s cases draw their picture, past the draw opcode and the two coordinates. */
const CASE_PICTURE_AT = 3;

/**
 * The look of the state drawn in `colour`, or undefined where the configuration holds none of it. Refused
 * where it holds part of one, or any part twice, since a composer could then only guess which to draw.
 */
export function stateLookOf(c: Container, colour: number): StateLook | undefined {
  const pictures = picturesByContent(c);
  const backgrounds = pictures.get(contentKey(stateBackgroundBytes(colour))) ?? [];
  const patches = pictures.get(contentKey(statePatchBytes(colour))) ?? [];
  const table = c.pointerArray(archSlot(c.architecture as number, SCREEN_TABLE_SLOT)) ?? [];
  const corners = patches.length !== 1 ? [] : cornerPrograms(c).filter((index) => {
    const pieces = cornerProgramAt(c, table[index] as number);
    const patchCase = pieces?.[1];
    return patchCase !== undefined && u24(c.blob, patchCase.at + CASE_PICTURE_AT) === patches[0];
  });
  if (backgrounds.length === 0 && patches.length === 0 && corners.length === 0) return undefined;
  if (backgrounds.length !== 1 || patches.length !== 1 || corners.length !== 1) {
    throw new ComposeError(`the look in colour ${colour.toString(16)} is held ${backgrounds.length}, ${patches.length} `
      + `and ${corners.length} times over for its background, patch and corner program, not once each`);
  }
  return { background: backgrounds[0] as number, patch: patches[0] as number, corner: corners[0] as number };
}

/**
 * The address of the background of the look in `frame`'s colour in `c` as it is now. A screen drawn over a look takes
 * its background from here inside the program builder `appendMode` calls, rather than an address read before: every
 * screen appended puts its page lists in below the pictures, so an earlier address names bytes that no longer hold the
 * picture, and the remote then draws no background and the screen before shows through.
 */
export function frameBackground(c: Container, frame: { readonly colour: number }): number {
  const look = stateLookOf(c, frame.colour);
  if (look === undefined) throw new ComposeError(`the look in colour ${frame.colour.toString(16)} is not in the configuration`);
  return look.background;
}

/**
 * The configuration with the look of the state drawn in `colour`, added where it holds none and returned
 * as it is otherwise. A configuration holding no corner program of `cornerProgram`'s form is refused, since
 * the new program's mark is taken from one.
 */
export function withStateLook(c: Container, colour: number): Container {
  if (c.architecture !== 14) throw new ComposeError('a state\'s look is built for the Harmony 650 only');
  if (stateLookOf(c, colour) !== undefined) return c;
  const addresses = c.pointerArray(archSlot(14, SCREEN_TABLE_SLOT)) ?? [];
  const existing = cornerPrograms(c).find((index) => cornerProgramAt(c, addresses[index] as number) !== undefined);
  if (existing === undefined) throw new ComposeError('no corner program of ours to take the sending mark from');

  const layout = takeApart(c);
  const table = layout.sections[archSlot(14, SCREEN_TABLE_SLOT)]?.head[0];
  if (table === undefined) throw new ComposeError('base slot 11 has no table');
  const count = table.bytes.length >= 2 ? (table.bytes[0] as number) | ((table.bytes[1] as number) << 8) : -1;
  if (table.bytes.length !== 2 + 3 * count) throw new ComposeError('base slot 11\'s table is not a two byte count and its entries');
  if (count >= RUNNABLE_SCREEN_PROGRAMS) {
    throw new ComposeError(`base slot 11 holds ${count} entries, and a program appended there is past the ${RUNNABLE_SCREEN_PROGRAMS} a screen can queue`);
  }
  // The mark, through the pieces: the table's entry, the switch's second case, the case's picture.
  const to = (piece: ContainerPiece | undefined, at: number): ContainerPiece | undefined => {
    const ref = piece?.refs.find((one) => one.at === at);
    return ref !== undefined && 'to' in ref ? ref.to : undefined;
  };
  const [rootModel, , markModel] = cornerProgram(blank(), blank()) as [ContainerPiece, ContainerPiece, ContainerPiece];
  const markCaseAt = (rootModel.refs[1] as PieceRef & { at: number }).at;
  const markAt = (markModel.refs[0] as PieceRef & { at: number }).at;
  const mark = to(to(to(table, 2 + 3 * existing), markCaseAt), markAt);
  if (mark === undefined) throw new ComposeError(`corner program ${existing}'s mark case names no picture`);

  const background: ContainerPiece = { bytes: stateBackgroundBytes(colour), refs: [], owner: 'picture-bank' };
  const patch: ContainerPiece = { bytes: statePatchBytes(colour), refs: [], owner: 'picture-bank' };
  // At the place the existing corner program draws, so a state added keeps its patch and mark where the rest are.
  const place = cornerPlaceAt(c, addresses[existing] as number);
  if (place === undefined) throw new ComposeError(`corner program ${existing} draws at no known place`);
  const program = cornerProgram(patch, mark, place);
  const grown = new Uint8Array(table.bytes.length + 3);
  grown.set(table.bytes);
  grown[0] = (count + 1) & 0xff;
  grown[1] = (count + 1) >> 8;
  table.bytes = grown;
  table.refs = [...table.refs, { at: 2 + 3 * count, to: program[0] as ContainerPiece, offset: 0 }];
  layout.body = [...layout.body, ...program];
  layout.pictures = [...layout.pictures, background, patch];
  const out = layOutContainer(layout).container;
  const look = stateLookOf(out, colour);
  if (look?.corner !== count) throw new ComposeError('the look added does not read back as one');
  return out;
}

function blank(): ContainerPiece {
  return { bytes: new Uint8Array(0), refs: [], owner: 'picture-bank' };
}

/**
 * The colours a configuration of ours draws its three states in, read off the pages that draw them rather
 * than assumed, since they are a choice: the idle state's from the activity menu's first page,
 * the device state's from the first device mode page, and the activity state's from the first activity's working
 * screen, each the state background that page draws first. A state the file has no page of yet, an empty
 * configuration's device and activity states, is left out, and so is every state on a configuration not drawn in our
 * look. On a model drawn in one look, `ONE_LOOK_SKINS`, every state is the idle state's colour, so a composer adding
 * the first device or activity page draws it in that look.
 *
 * **The activity's is read off a working screen, not found as the one other state background the file holds with its
 * corner patch beside it**: a subscreen's look is a state background with its patch too, so a device's subscreen
 * composed before the first activity would be taken for the activity's colour. Where no working screen reads, the
 * activity's colour is left out, as on a file with no activity.
 */
export function ourStateColours(c: Container): Partial<BackgroundColours> {
  const idle = modeBackgroundColour(c, activityMenus(c).menu);
  if (oneLook(c)) return idle === undefined ? {} : { idle, device: idle, activity: idle };
  const device = modeBackgroundColour(c, deviceListRows(c)[0]?.mode);
  const activity = modeBackgroundColour(c, firstWorkingScreen(c));
  return {
    ...(idle === undefined ? {} : { idle }), ...(device === undefined ? {} : { device }), ...(activity === undefined ? {} : { activity }),
  };
}

/** The mode of the first activity's working screen, or undefined on a file whose activities do not read. */
function firstWorkingScreen(c: Container): number | undefined {

  try {
    return [...fourSlotWorkingScreens(c).values()][0];
  } catch (error) {
    if (error instanceof ComposeError) return undefined;
    throw error;
  }

}

/**
 * Every colour a whole screen of the file is filled with, each with whether it is a look's, a state's or a subscreen's:
 * a picture that is a state background, with the corner patch of its colour beside it where it is a look. The patch is
 * what makes a fill a look: the firmware screens of an empty configuration draw over a dark fill of their own, which has
 * none.
 */
function flatColours(c: Container): Map<number, boolean> {

  const out = new Map<number, boolean>();
  const pictures = picturesByContent(c);

  for (const addresses of pictures.values()) {
    for (const address of addresses) {
      const at = c.blobOffsetOf(address);
      const colour = at === undefined ? undefined : stateBackgroundColour(c.blob.subarray(at));
      if (colour === undefined || out.has(colour)) continue;
      out.set(colour, (pictures.get(contentKey(statePatchBytes(colour)))?.length ?? 0) > 0);
    }
  }

  return out;

}

/** Whether the configuration is of a model drawn in one look for every state, `ONE_LOOK_SKINS`. */
export function oneLook(c: Container): boolean {
  return ONE_LOOK_SKINS.has((c.versionWord ?? -1) & 0xff);
}

/** The state background a mode's first page draws first, as its colour; undefined where it draws none. */
function modeBackgroundColour(c: Container, mode: number | undefined): number | undefined {
  const program = mode === undefined ? undefined : (modeRecords(c) ?? [])[mode]?.pages[0]?.program;
  return program === undefined ? undefined : pageBackgroundColour(c, program);
}

/**
 * A configuration of ours redrawn in other state colours: each state's background and corner patch, found by
 * `stateLookOf` in the colour it has, written over in the colour it is given. Both are a fill stored raw, so a
 * colour changes none of their lengths and nothing moves. A state the file holds no look of is skipped, and
 * three colours that are not three different ones are refused, since `stateLookOf` then could not tell the
 * states apart. Run before the letters are smoothed, which reads the colour under each text.
 *
 * **A subscreen drawn in a shade of its state's colour follows it**, `subscreenShade`: the look in the shade of the
 * colour a state has, and in the shade of that, as deep as the file holds one, is written over in the same shade of the
 * colour the state is given, so a subscreen stays a step from the screen above whatever the person chose. A colour a
 * document stated for a subscreen is not on those shades, `subscreenColours`, and is left as it is. Refused where two
 * looks would end in one colour, or one colour would have to become two, since `stateLookOf` could then not find either.
 */
export function recolouredStates(c: Container, to: Readonly<BackgroundColours>): Container {
  const colours = new Set(SCREEN_STATES.map((state) => to[state])).size;
  if (oneLook(c) ? colours !== 1 : colours !== SCREEN_STATES.length) {
    throw new ComposeError(oneLook(c)
      ? 'a model drawn in one look takes one colour for all three states'
      : 'the three state colours have to differ, or a state\'s look cannot be found again');
  }
  // On one look the three states are one background and one patch, written over once.
  const read = ourStateColours(c);
  const from: Partial<BackgroundColours> = oneLook(c) ? (read.idle === undefined ? {} : { idle: read.idle }) : read;
  const flat = flatColours(c);
  const held = new Set([...flat].flatMap(([colour, look]) => (look ? [colour] : [])));
  // Each look written over, by the colour it has, to the colour it is given: a state's own, then its shades as deep as
  // the file holds them.
  const repaint = new Map<number, number>();
  for (const state of SCREEN_STATES) {

    let had = from[state];
    let given = to[state];
    const seen = new Set<number>();

    for (let depth = 0; had !== undefined && !seen.has(had) && (depth === 0 || held.has(had)); depth += 1) {

      const already = repaint.get(had);

      if (already !== undefined && already !== given) {
        throw new ComposeError(`the look in ${had.toString(16)} is a shade of two states, and would have to become both `
          + `${already.toString(16)} and ${given.toString(16)}`);
      }
      repaint.set(had, given);
      seen.add(had);
      had = subscreenShade(had);
      given = subscreenShade(given);

    }

  }
  // A colour given that a look keeps, or a fill with no look, or two looks given one colour, would leave two pictures of
  // one colour.
  const kept = [...flat.keys()].filter((colour) => !repaint.has(colour));
  const given = [...repaint.values()];
  const twice = given.find((colour, k) => given.indexOf(colour) !== k || kept.includes(colour));
  if (twice !== undefined) {
    throw new ComposeError(`the colours given would draw two whole screens in ${twice.toString(16)}, a state's shade meeting a colour a `
      + 'subscreen states or the firmware screens\' own');
  }
  const blob = Uint8Array.from(c.blob);
  for (const [had, given] of repaint) {
    if (had === given) continue;
    const look = stateLookOf(c, had);
    if (look === undefined) throw new ComposeError(`the background in ${had.toString(16)} has no look around it`);
    for (const [address, bytes] of [[look.background, stateBackgroundBytes(given)], [look.patch, statePatchBytes(given)]] as const) {
      const at = c.blobOffsetOf(address);
      if (at === undefined) throw new ComposeError(`the look in ${had.toString(16)} names an address outside the file`);
      blob.set(bytes, at);
    }
  }
  return parse(blob);
}

/**
 * **How far darker a subscreen's own colour is than the screen above it**, each channel times this, where a document
 * states no colour for it, `subscreenShade`. A choice of this project, made for subscreens in a colour of their own,
 * and no reading of any remote.
 */
export const SUBSCREEN_DARKER = 0.6;

/**
 * **How far lighter a subscreen's own colour is than the screen above it** where darker would hardly show, each
 * channel this share of the way to white, `subscreenShade`. A choice of this project, as `SUBSCREEN_DARKER` is.
 */
export const SUBSCREEN_LIGHTER = 0.3;

/**
 * **The least step from the screen above that the darker shade has to make**, as a contrast of the two colours, which
 * counts brightness alone: below it the screen above is already so dark that the lighter shade is taken. A choice of
 * this project, as `SUBSCREEN_DARKER` is.
 */
export const SUBSCREEN_STEP = 1.3;

/**
 * **A subscreen's colour where its document states none, from the colour of the screen it opens from**: the same colour
 * darker, each channel times `SUBSCREEN_DARKER`, where that is a step of at least `SUBSCREEN_STEP` in contrast; and
 * otherwise, on a screen already so dark that darker would hardly show, the same colour lighter, each channel
 * `SUBSCREEN_LIGHTER` of the way to white, while white text still reads on it at `WHITE_TEXT_CONTRAST`, and darker where it
 * would not. **A step in brightness alone**, the hue kept: a subscreen is told from the screen above by how light it is,
 * which reads to an eye that tells no red from green, and the white text and the sending mark stay as readable as on
 * the screen above or more. On the default colours as the remote stores them the device's rgb(181 32 57) gives
 * rgb(107 20 33) and that one rgb(66 12 16), the activity's rgb(16 36 198) gives rgb(8 20 115), and the Harmony 600's
 * one look, grey rgb(33 32 33), gives rgb(99 97 99), lighter.
 *
 * Colours here are RGB565, as a state's colour is; the shade is worked out on eight bits a channel and stored back.
 */
export function subscreenShade(colour: number): number {

  const channels = rgb565(colour);
  const darker = rgbTo565(...shadeChannels(channels, (one) => one * SUBSCREEN_DARKER));

  if ((contrastOf(hexOf(rgb565(darker)), hexOf(channels)) ?? 0) >= SUBSCREEN_STEP) return darker;

  const lighter = rgbTo565(...shadeChannels(channels, (one) => one + (255 - one) * SUBSCREEN_LIGHTER));

  return (contrastWithWhite(hexOf(rgb565(lighter))) ?? 0) >= WHITE_TEXT_CONTRAST ? lighter : darker;

}

/** Three channels each moved by `move` and rounded to a whole channel. */
function shadeChannels(
  channels: readonly [number, number, number],
  move: (channel: number) => number,
): [number, number, number] {
  return [Math.round(move(channels[0])), Math.round(move(channels[1])), Math.round(move(channels[2]))];
}

/** Three channels written `#rrggbb`. */
function hexOf(channels: readonly [number, number, number]): string {
  return `#${channels.map((one) => one.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * **Why a colour stated for a subscreen is not drawn**, or undefined where it is: one that is no `#rrggbb`, or one too
 * light for the white text the family's screens draw on it, at `WHITE_TEXT_CONTRAST`. The one judgement the build and
 * the check take.
 */
export function subscreenColourRefusal(colour: unknown): string | undefined {

  const contrast = typeof colour === 'string' ? contrastWithWhite(colour) : undefined;

  if (contrast === undefined) return 'a subscreen\'s colour is written #rrggbb';
  if (contrast >= WHITE_TEXT_CONTRAST) return undefined;

  return `${colour as string} is too light for the white text a Harmony 600, 650 or 700 draws on a subscreen, a contrast `
    + `of ${contrast.toFixed(1)} to 1 where ${WHITE_TEXT_CONTRAST} to 1 is the least taken`;

}

/**
 * **The colour each of a device's or an activity's screens is drawn in**, by its place among `screensOfRows`: the
 * owner's own screen in `owner`, its state's colour, and each subscreen in the colour its document states, or where it
 * states none in `subscreenShade` of the screen it opens from, so a subscreen opened from a subscreen is a step further.
 * RGB565, as a state's colour is.
 *
 * **A subscreen's colour stays its own when the state colours are chosen otherwise**, `recolouredStates`, which follows
 * the shades of each state's colour. So a colour stated, and a shade of one, that falls on a state's colour or on one of
 * its shades is moved off them by the least steps of blue, which no eye tells apart; otherwise choosing the state
 * colours would carry it along.
 */
export function subscreenColours(c: Container, screens: readonly ScreenOfRows[], owner: number): number[] {

  const states = ourStateColours(c);
  // A colour of its own keeps off the state colours' shades and off a whole screen fill that is no look, the firmware
  // screens' dark one, which it could not share; a look another subscreen states it shares.
  const shades = new Set([
    ...shadesOf(SCREEN_STATES.map((state) => states[state] ?? FOUR_SLOT_CHOICES.stateColours[state])),
    ...[...flatColours(c)].flatMap(([colour, look]) => (look ? [] : [colour])),
  ]);
  const colours: number[] = [];
  // Whether a screen's colour is a state's or a shade of one, which a subscreen with no colour of its own then is too.
  const followsState: boolean[] = [];

  screens.forEach((screen, s) => {

    const above = screen.from === undefined ? undefined : colours[screen.from];

    if (s === 0 || above === undefined) {
      colours.push(owner);
      followsState.push(true);
      return;
    }

    if (screen.colour === undefined && followsState[screen.from as number] === true) {
      colours.push(subscreenShade(above));
      followsState.push(true);
      return;
    }

    const why = screen.colour === undefined ? undefined : subscreenColourRefusal(screen.colour);
    if (why !== undefined) throw new ComposeError(`the subscreen ${screen.name ?? s}: ${why}`);
    const stated = screen.colour === undefined ? undefined : colourChannels(screen.colour);
    colours.push(offShades(stated === undefined ? subscreenShade(above) : rgbTo565(...stated), shades));
    followsState.push(false);

  });

  return colours;

}

/** Every colour `colours` hold and every shade of each, `subscreenShade`, until a shade repeats. */
function shadesOf(colours: readonly number[]): Set<number> {

  const out = new Set<number>();

  for (let colour of colours) {
    while (!out.has(colour)) {
      out.add(colour);
      colour = subscreenShade(colour);
    }
  }

  return out;

}

/**
 * **How far a state's colour may move from a background stated as one colour**, in steps of the blue channel's 32, the
 * channel weighing least in how light a colour looks. On the colours tried, one to three steps where subscreens nest at
 * most two deep, and up to eight only where they nest deeper.
 */
const BACKGROUND_STEPS = 8;

/** `colour` and its shades, `subscreenShade`, `depth` of them at most, as deep as subscreens nest. */
function shadesTo(colour: number, depth: number): number[] {

  const out: number[] = [];

  for (let k = 0; k <= depth && !out.includes(colour); k += 1) {
    out.push(colour);
    colour = subscreenShade(colour);
  }

  return out;

}

/**
 * **The three state colours a background of the person's choice is drawn in**, on a model whose states each have a
 * look of their own, the Harmony 650, 665 and 700: the colour itself, and for the other two states the nearest colours
 * by their blue alone, RGB565, `BACKGROUND_STEPS` either way at most. **One colour cannot be three looks**: each
 * state's look is found again by its colour, `stateLookOf`, and three alike are refused, `recolouredStates`, so the
 * screens show the person's colour three times over a step of blue apart, as a subscreen's own colour is moved off a
 * state's shades, `subscreenColours`. Each is chosen so that none of its shades as deep as `depth`, how deep the
 * document's subscreens nest, meets another's or a colour of `avoid`, the firmware screens' fill, since one look would
 * otherwise have to become two. The states take the colour in the order `SCREEN_STATES` gives them, the device state
 * the colour itself. Refused where no such three lie that near.
 */
export function backgroundStateColours(colour: number, avoid: readonly number[] = [], depth = 0): BackgroundColours {

  const taken = new Set<number>(avoid);
  const [red, green, blue] = [colour >> 11, (colour >> 5) & 0x3f, colour & 0x1f];
  const steps = [0, ...Array.from({ length: BACKGROUND_STEPS }, (_, k) => [k + 1, -(k + 1)]).flat()];
  const chosen: number[] = [];

  for (const state of SCREEN_STATES) {

    const near = steps
      .filter((step) => blue + step >= 0 && blue + step <= 0x1f)
      .map((step) => (red << 11) | (green << 5) | (blue + step))
      .find((one) => shadesTo(one, depth).every((shade) => !taken.has(shade)));
    if (near === undefined) {
      throw new ComposeError(`no colour near ${colour.toString(16)} gives the ${state} state a look of its own with `
        + `subscreens ${depth} deep`);
    }

    shadesTo(near, depth).forEach((shade) => taken.add(shade));
    chosen.push(near);

  }

  const [device, activity, idle] = chosen as [number, number, number];

  return { device, activity, idle };

}

/** `colour`, or the nearest colour to it by its blue alone that `shades` does not hold. */
function offShades(colour: number, shades: ReadonlySet<number>): number {

  for (let step = 0; step <= 0x1f; step += 1) {
    if (!shades.has(colour ^ step)) return colour ^ step;
  }

  throw new ComposeError(`no colour near ${colour.toString(16)} is off the state colours' shades`);

}

/**
 * **A device's or an activity's screens with each subscreen in a colour of its own**, `subscreenColours`: the
 * configuration with a look added for each colour, `withStateLook`, before any address is read, since each adds a
 * background, a patch and a corner program, and the colours by the screens' places, undefined where nothing changes. A
 * screen with no subscreen, or a file not drawn in our look, keeps its state's look on every screen; on the
 * second a colour a document states for a subscreen is refused rather than left out.
 */
export function withSubscreenLooks(
  c: Container,
  screens: readonly ScreenOfRows[],
  state: 'device' | 'activity',
): { readonly container: Container; readonly colours: readonly number[] | undefined } {

  if (screens.length < 2) return { container: c, colours: undefined };

  if (!inOurLook(c)) {
    const stated = screens.find((screen) => screen.colour !== undefined);
    if (stated !== undefined) {
      throw new ComposeError(`the subscreen ${stated.name ?? ''} states a colour of its own, which is drawn in our look alone`);
    }
    return { container: c, colours: undefined };
  }

  const colours = subscreenColours(c, screens, ourStateColours(c)[state] ?? FOUR_SLOT_CHOICES.stateColours[state]);
  let container = c;

  for (const colour of new Set(colours.slice(1))) container = withStateLook(container, colour);

  return { container, colours };

}

/**
 * **A page's frame in a subscreen's own look**: its backgrounds and the corner program it queues those of the look in
 * `colour`, `stateLookOf`; the frame as it is where `colour` is undefined.
 */
export function inSubscreenLook<F extends PageFrame>(c: Container, frame: F, colour: number | undefined): F {

  if (colour === undefined) return frame;

  const look = stateLookOf(c, colour);
  if (look === undefined) throw new ComposeError(`no look in ${colour.toString(16)} to draw a subscreen in`);

  return {
    ...frame,
    single: look.background,
    crossed: look.background,
    corner: look.corner,
  };

}

/**
 * **A subscreen's key map running its own look's corner program**, under the tag a mode runs the program its pages
 * queue, `DEVICE_MODE_PROGRAM_TAG`, so the corner the sending mark leaves is painted in the subscreen's colour; the key
 * map as it is where `colour` is undefined.
 */
export function withSubscreenCorner<E extends KeyMapEntry>(c: Container, keyMap: readonly E[], colour: number | undefined): E[] {

  if (colour === undefined) return [...keyMap];

  const corner = stateLookOf(c, colour)?.corner;
  if (corner === undefined) throw new ComposeError(`no look in ${colour.toString(16)} to run a subscreen's corner from`);

  return keyMap.map((entry) => (entry.tag === DEVICE_MODE_PROGRAM_TAG ? { ...entry, operand: corner } : entry));

}
