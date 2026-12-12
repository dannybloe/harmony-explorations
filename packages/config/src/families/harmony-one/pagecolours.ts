/**
 * **A page in a colour of its own on the Harmony One: everything drawn on it belongs to that page.** A subscreen whose
 * document states a colour fills the screen with it, `OneSubscreenPlace.colour`, and its pads are boxes smoothed against
 * it; this module makes the rest of the page follow, the status strip along the top and the words drawn straight on
 * the page, the title and the words above the two keys below the screen.
 *
 * **The strip.** It is four screen programs of base slot 11, `clockheader.ts`: the gauge, the gauge while charging, the
 * sending mark and the clock. No page draws them; a page's mode runs them by entry number, a queued `0x73`, from three
 * places, all of the mode's own: its chrome queues the sending mark and a list running the clock and the charging gauge,
 * its header handler, tag `0x2D`, runs a list of the gauge, the clock and the sending mark, and its entering handler,
 * tag 6, starts a four second redraw timer whose list runs the clock and the charging gauge again. Every picture they
 * draw is painted on the background colour, `OneChoices.background`, the paper of every picture of ours, `pictures.ts`,
 * so on a page in another colour the battery, the sending mark and the day and time each stand on a block of the
 * background, as the spare Harmony One showed on a green page of a purple setup. The paper is load bearing and not to
 * be left out: the firmware draws a picture over what the screen held with no clear before it, so a gauge level and a
 * clock word are erased only by the paper of the next one drawn over them.
 *
 * **So each page colour gets the strip drawn on its own paper**, `withPageColouredStrips`: the strip's pictures drawn
 * again by their rules on the page's colour, `onePictureOnPaper`, the two that are that colour in every pixel, the
 * sending mark at rest and the clock's face, drawn as fills of their size, `withPictureFilled`; the gauge, the charging gauge and the sending mark built
 * again by the clock header's template over those pictures as programs of their own, at the next base slot 11 entries;
 * the clock as its face on the page's colour and then a jump into the original clock's switch on the weekday, since
 * every word it draws is in a font of one bit that no page reaches, which the blending leaves unsmoothed and which so
 * reads on any colour; a redraw timer of its own, `appendOneRedrawTimer`; and on each page of that colour the three
 * places pointed at the copies, through lists of their own, the configuration's lists left as they are since other
 * screens run them. The finder of the strip every other screen draws, `oneClockHeaderEntries`, refuses two programs of
 * one look, so no copy has the look: each of the three built again opens with a jump to its first instruction, which
 * draws nothing, and the clock's copy jumps where the clock switches on the weekday.
 *
 * **The words on the page**, `withPageColouredInks`: each keeps the ink it has on every other page where that ink reads
 * on the page's colour, a contrast of at least `WHITE_TEXT_CONTRAST`, the least every screen of the family is judged
 * at; otherwise it takes white, `LIGHT_INK`, or `OneChoices.darkInk`, whichever has the higher contrast there,
 * `inkOn`, as a text on a coloured button does, `entrylooks.ts`. A word in a set smoothed against another colour, the
 * page count in the set of ours smoothed against the background, keeps its ink and is smoothed against the page
 * instead. Either way the select is pointed at a copy of the set in that ink smoothed against the page's colour,
 * `withLetteredCopy`, before the letters are blended, which pass a smoothed set over: one set a colour and ink, as the
 * blended copy of the word's own set would have been.
 *
 * **Nothing here runs for a configuration with no page in a colour of its own**, so every other build keeps its bytes.
 * Runs in the look on a composed configuration after every builder, which neither reads nor rebuilds what it adds. The
 * Harmony One alone, the One family's: the Harmony 600, 650 and 700 draw no status strip.
 */
import { Writer } from '../../container/emit.ts';
import { type Container, parse } from '../../container/gspm.ts';
import { type ContainerLayout, type ContainerPiece, countedTable, layOutContainer, takeApart } from '../../assembly/frame.ts';
import type { PieceTarget } from '../../assembly/statetables.ts';
import { modeRecords, taggedList } from '../../container/sections.ts';
import { timers } from '../../container/tables.ts';
import { picturesByContent, withPictureFilled } from '../../drawing/pictures.ts';
import { type SetFace, withLetteredCopy } from '../../drawing/fonttable.ts';
import type { LetterInks } from '../../drawing/lettering.ts';
import { BLEND_VARIANT_LIMIT } from '../../drawing/blending.ts';
import { rgb565, rgbTo565 } from '../../screens/png.ts';
import { bitmapPixels, renderVariants, type TextDrawn } from '../../screens/render.ts';
import {
  bitmapAt, BITMAP_RAW, SCREEN_CALL, SCREEN_DRAW_IMAGE, SCREEN_JUMP, SCREEN_QUEUE_INSTRUCTION, SCREEN_SELECT_FONT,
  SCREEN_SWITCH_NARROW, SCREEN_SWITCH_WIDE, SCREEN_TABLE_SLOT, type ScreenInstruction, screenProgram,
} from '../../screens/screen.ts';
import { contentKey } from '../../screens/screencategories.ts';
import { appendActionLists, ComposeError, restamped } from '../../shared/core.ts';
import { contrastOf, inkOn, WHITE_TEXT_CONTRAST } from '../../support/colour.ts';
import type { OneChoices } from './choices.ts';
import { CLOCK_HEADER_PROGRAMS, type ClockHeaderProgram, describeOneClockHeader, oneClockHeaderTemplates } from './clockheader.ts';
import { pageOwnColour } from './devicelook.ts';
import { appendOneRedrawTimer } from './emptywiring.ts';
import { onePictureOnPaper } from './pictures.ts';
import { buildTemplatePrograms } from './screentemplate.ts';

/** The instruction that runs a base slot 11 program, its operand's low byte the entry. */
const QUEUE_PROGRAM = 0x73;
/** The instruction that calls an action list. */
const CALL_LIST = 0x7f;
/** The band whose sub opcode, the operand's high byte, starts (`0xEB`) or cancels (`0xEA`) the timer its low byte names. */
const STATE_BAND = 0x1f;
const TIMER_BANDS: ReadonlySet<number> = new Set([0xeb, 0xea]);
/** The mode's handlers that reach the strip: entering, leaving and the header's, `screentemplate.ts`' tags. */
const STRIP_TAGS: ReadonlySet<number> = new Set([0x06, 0x07, 0x2d]);
/** The two bytes of base slot 11's count, before three per entry. */
const TABLE_COUNT_WIDTH = 2;
/** A queued `0x73` names its program in a byte, so a copy has to be among the table's first 256 entries. */
const QUEUED_ENTRIES = 0x100;
/**
 * The light ink a word on a page in a colour of its own may take where its own does not read there: white, the light
 * ink of a text on a coloured button too, the pads' labels' own, `OneChoices.darkInk`. Its shadow is the word's set's.
 */
const LIGHT_INK = '#ffffff';
/** The three programs whose copies are the template's; the clock's is its face and a jump into the original. */
const BUILT_AGAIN: readonly ClockHeaderProgram[] = ['gauge', 'charging', 'sending'];

/** RGB565 as `#rrggbb`, the form a choice and a contrast take; `colour565` reads it back to the same value. */
function hexOf(colour: number): string {
  return `#${rgb565(colour).map((one) => one.toString(16).padStart(2, '0')).join('')}`;
}

/** The program a page calls first, its chrome. */
function chromeOf(c: Container, program: number): number | undefined {
  return (screenProgram(c, program) ?? []).find((one) => one.opcode === SCREEN_CALL)?.targets[0];
}

/**
 * The modes whose pages fill the screen in a colour of their own, by that colour, RGB565, in mode order: a mode whose
 * first page's chrome draws one, `pageOwnColour`. Every page of a mode calls the one chrome, which is checked.
 */
function colouredModes(c: Container): Map<number, number[]> {

  const out = new Map<number, number[]>();

  (modeRecords(c) ?? []).forEach((record, mode) => {
    const first = record.pages[0];
    if (first === undefined) return;

    const colour = pageOwnColour(c, first.program);
    if (colour === undefined) return;

    const chrome = chromeOf(c, first.program);
    if (record.pages.some((page) => chromeOf(c, page.program) !== chrome)) {
      throw new ComposeError(`mode ${mode}'s pages, in a colour of their own, do not all call one chrome`);
    }

    out.set(colour, [...(out.get(colour) ?? []), mode]);
  });

  return out;

}

/**
 * Which colour each chrome and page program is drawn in, by address: the page's own colour, or undefined for a page
 * on the background. A program two kinds of page reach is listed under both, so it is changed for neither.
 */
function programColours(c: Container): Map<number, Set<number | undefined>> {

  const out = new Map<number, Set<number | undefined>>();
  const add = (program: number | undefined, colour: number | undefined): void => {
    if (program === undefined) return;
    out.set(program, (out.get(program) ?? new Set()).add(colour));
  };

  for (const record of modeRecords(c) ?? []) {
    for (const page of record.pages) {
      const colour = pageOwnColour(c, page.program);
      add(page.program, colour);
      add(chromeOf(c, page.program), colour);
    }
  }

  return out;

}

// ---------------------------------------------------------------------------------------------------------
// The status strip.

/** The strip's programs built for one page colour: the entry each is at. */
type StripCopy = Record<ClockHeaderProgram, number>;

/** An action list instruction, and what one becomes on a page of a colour: its new operand. */
type Step = { readonly operand: number; readonly opcode: number };
type StepMap = (step: Step) => number;

/**
 * The configuration with the status strip drawn on each page in a colour of its own on that colour, per the header.
 * Returns `c` itself where no page has a colour of its own. Refused where the strip's pictures are not ours in
 * `choices`' form, a Logitech compile keeping its own, since only ours can be drawn again on another paper; where the
 * copies would not be among the first 256 entries; and where a page's chrome is also drawn by a page of another colour.
 *
 * **What a page colour costs**, measured on the bench setup: nine pictures, eight gauge levels of 417 bytes and the
 * sending mark of 797, the three programs built again, about 2050 bytes, most of them the charging gauge's 120 arms of
 * its animation, and a few dozen bytes of lists, a timer and four table entries, about 6.3 KB in all.
 */
export function withPageColouredStrips(c: Container, choices: OneChoices): Container {

  const coloured = colouredModes(c);
  if (coloured.size === 0) return c;

  const colours = [...coloured.keys()];

  // 1. The strip's pictures on each colour, one per slot of the clock header's table of pictures.
  const slots = stripSlotPictures(c);
  const onColour = colours.map((colour) => slots.map((one) => {
    const drawn = onePictureOnPaper(one.bytes, one.pixels, choices, hexOf(colour));
    if (drawn === undefined) {
      throw new ComposeError(
        'a page in a colour of its own draws the status strip again on its colour, and the strip\'s pictures are not ours',
      );
    }
    return drawn;
  }));

  // 2. The pictures in the bank and the programs drawing them put after the strip's own, with their entries at the
  // table's end, all in one layout: a picture nothing names yet is no piece of its own to refer to.
  const built = withStripCopies(c, onColour);
  let current = built.container;

  // The pictures of the copies that are the page's colour in every pixel, the sending mark when it is not sending and
  // the clock's face, drawn as a fill of their size: seven bytes a draw in place of the picture, 797 and 1765 bytes.
  for (const bytes of new Set(onColour.flat().map((one) => contentKey(one)))) {
    const address = picturesByContent(current).get(bytes)?.[0];
    const header = address === undefined ? undefined : bitmapAt(current, address);
    const pixels = header === undefined ? undefined : bitmapPixels(current, header);
    const colour = pixels?.[0]?.[0];
    const oneColour = header?.kind === BITMAP_RAW && colour !== undefined && colours.includes(colour)
      && pixels?.every((row) => row.every((pixel) => pixel === colour)) === true;
    if (address === undefined || !oneColour) continue;
    current = withPictureFilled(current, address).container;
  }

  // 3. A redraw timer per colour, queueing that colour's clock and charging gauge.
  const timerOf = new Map<number, number>();
  colours.forEach((colour, k) => {
    const copy = built.copies[k] as StripCopy;
    const appended = appendOneRedrawTimer(current, { clock: copy.clock, charging: copy.charging });
    current = appended.container;
    timerOf.set(colour, appended.timer);
  });

  // 4. Each page of a colour pointed at that colour's copies, through lists of its own.
  const copyOf = new Map(colours.map((colour, k) => [colour, built.copies[k] as StripCopy]));

  return withStripPointed(
    current,
    coloured,
    built.original,
    copyOf,
    timerOf,
  );

}

/** The pictures of the clock header's table, by slot: each one's bytes and pixels. */
function stripSlotPictures(c: Container): { bytes: Uint8Array; pixels: (number | undefined)[][] }[] {

  const layout = takeApart(c);
  const laid = layOutContainer(layout);
  const { spec } = describeOneClockHeader(c, layout);

  return spec.slots.map((slot) => {
    const at = laid.offsetOf(slot.to);
    const address = at === undefined ? undefined : c.flashBase + at + slot.offset;
    const header = address === undefined ? undefined : bitmapAt(c, address);
    const pixels = header === undefined ? undefined : bitmapPixels(c, header);
    const off = address === undefined ? undefined : c.blobOffsetOf(address);
    if (header?.length === undefined || pixels === undefined || off === undefined) {
      throw new ComposeError('a picture of the status strip does not read');
    }

    return { bytes: c.blob.slice(off, off + header.length), pixels };
  });

}

/**
 * The strip's programs built again per colour over `onColour`'s pictures, a list per colour of one picture per slot,
 * each put in the bank where the bank does not hold it, and named by new entries at the table's end, laid out right
 * after the strip's own programs. The original entries and each colour's, in `CLOCK_HEADER_PROGRAMS`' names.
 */
function withStripCopies(
  c: Container,
  onColour: readonly (readonly Uint8Array[])[],
): { container: Container; original: StripCopy; copies: StripCopy[] } {

  const layout = takeApart(c);
  const { spec, place } = describeOneClockHeader(c, layout);
  const templates = oneClockHeaderTemplates(spec.hours).programs;
  const indexOf = (name: ClockHeaderProgram): number => CLOCK_HEADER_PROGRAMS.indexOf(name);
  const entryOf = (name: ClockHeaderProgram): number => {
    const entry = spec.programs[indexOf(name)]?.entry;
    if (entry === undefined) throw new ComposeError(`the status strip holds no ${name}`);
    return entry;
  };
  const original: StripCopy = {
    gauge: entryOf('gauge'),
    charging: entryOf('charging'),
    sending: entryOf('sending'),
    clock: entryOf('clock'),
  };

  if (spec.programs.some((one) => one.pictures.length > 0)) {
    throw new ComposeError('the status strip draws a picture of no slot, which a copy cannot be drawn again for');
  }

  // Every text the copies draw points at the copy the strip's own programs hold, or at the home those point at, so a
  // copy draws no word inline a second time.
  const homes = new Map(spec.homes);
  for (const piece of place.programs.flat()) {
    for (const [offset, key] of place.inline.get(piece) ?? []) if (!homes.has(key)) homes.set(key, { to: piece, offset });
  }

  // The clock's own piece opens with its face and then its switch on the weekday, which a copy jumps into.
  const clock = place.programs[indexOf('clock')]?.[0];
  const faceRef = clock?.refs.find((one) => one.at === 3);
  const switchAt = 6;
  if (clock === undefined || faceRef === undefined || !('to' in faceRef) || clock.bytes[0] !== SCREEN_DRAW_IMAGE
    || (clock.bytes[switchAt] !== SCREEN_SWITCH_NARROW && clock.bytes[switchAt] !== SCREEN_SWITCH_WIDE)) {
    throw new ComposeError('the clock does not open with its face and then its switch on the weekday');
  }

  const table = layout.sections[SCREEN_TABLE_SLOT]?.head[0];
  if (table === undefined || table.bytes.length !== TABLE_COUNT_WIDTH + 3 * table.refs.length) {
    throw new ComposeError('base slot 11 holds no table');
  }

  const held = [...table.refs].sort((a, b) => a.at - b.at).map((ref): PieceTarget => {
    if (!('to' in ref)) throw new ComposeError('base slot 11 names an address outside the configuration');
    return { to: ref.to, offset: ref.offset };
  });
  // A picture the bank holds is found by its bytes; one it does not goes in at the bank's end, once.
  const byContent = new Map(layout.pictures.map((piece) => [contentKey(piece.bytes), piece]));
  const bank = [...layout.pictures];
  for (const bytes of onColour.flat()) {
    if (byContent.has(contentKey(bytes))) continue;
    const piece: ContainerPiece = { bytes, refs: [], owner: 'picture-bank' };
    bank.push(piece);
    byContent.set(contentKey(bytes), piece);
  }

  const added: ContainerPiece[] = [];
  const named: PieceTarget[] = [];
  const copies = onColour.map((pictures): StripCopy => {
    const slotsOn = pictures.map((bytes, k): PieceTarget => {
      const to = byContent.get(contentKey(bytes));
      if (to === undefined) throw new ComposeError('a picture of the strip on a page\'s colour is not in the bank');
      return { to, offset: spec.slots[k]?.offset ?? 0 };
    });
    const first = held.length + named.length;
    const copy: StripCopy = {
      gauge: first,
      charging: first + 1,
      sending: first + 2,
      clock: first + 3,
    };
    if (copy.clock >= QUEUED_ENTRIES) {
      throw new ComposeError(
        `the status strip on a page's colour would be base slot 11 entry ${copy.clock}, past the 256 a queued program names`,
      );
    }

    // The four built again over the pictures on this colour, since the template holds a description to every picture
    // it carries; the gauge's, the charging gauge's and the sending mark's are kept, and the clock's is not.
    const programs = CLOCK_HEADER_PROGRAMS.map((name) => ({
      entry: copy[name],
      pictures: [],
      numbers: [...(spec.programs[indexOf(name)]?.numbers ?? [])],
    }));
    const made = buildTemplatePrograms(c, {
      fonts: spec.fonts,
      programs,
      slots: slotsOn,
      calls: [],
      homes,
    }, templates);
    if (made.lists.size > 0) throw new ComposeError('the status strip\'s programs build lists, which a copy would build twice');

    // Each opens with a jump to its first instruction, so the finder of the strip does not take it for the strip, and
    // the entry names that jump.
    const entries = new Map<ClockHeaderProgram, ContainerPiece>();
    BUILT_AGAIN.forEach((name) => {
      const pieces = made.programs[indexOf(name)] ?? [];
      const root = pieces[0];
      if (root === undefined) throw new ComposeError(`the ${name}'s copy built no program`);
      const lead: ContainerPiece = {
        bytes: Uint8Array.of(SCREEN_JUMP, 0, 0, 0),
        refs: [{ at: 1, to: root, offset: 0 }],
        owner: 'slot-11-program',
      };
      added.push(lead, ...pieces);
      entries.set(name, lead);
    });

    // The clock: its face on this colour, then on into the original's switch on the weekday, whose words read anywhere.
    // Its jump after the face is what tells it from the clock, which switches on the weekday there.
    const face = slotsOn[spec.slots.findIndex((one) => one.to === faceRef.to)];
    if (face === undefined) throw new ComposeError('the clock\'s face is no picture of the strip\'s table');
    const clockCopy: ContainerPiece = {
      bytes: Uint8Array.of(...clock.bytes.subarray(0, switchAt), SCREEN_JUMP, 0, 0, 0),
      refs: [{ at: 3, to: face.to, offset: faceRef.offset }, { at: switchAt + 1, to: clock, offset: switchAt }],
      owner: 'slot-11-program',
    };
    added.push(clockCopy);
    entries.set('clock', clockCopy);

    for (const name of CLOCK_HEADER_PROGRAMS) named.push({ to: entries.get(name) as ContainerPiece, offset: 0 });

    return copy;
  });

  // Laid out right after the last piece of the strip's own programs, in the part of the layout that holds the first.
  const own = new Set(place.programs.flat());
  const rootOf = place.programs[0]?.[0] as ContainerPiece;
  const tableSection = layout.sections[SCREEN_TABLE_SLOT];
  const parts = [
    layout.body,
    ...layout.sections.flatMap((one) => (one === undefined ? [] : [one.before, one.head])),
  ];
  const home = parts.find((pieces) => pieces.includes(rootOf));
  if (home === undefined) throw new ComposeError('the status strip\'s programs are in no part of the layout to put copies beside');
  const beside = (pieces: ContainerPiece[]): ContainerPiece[] => (pieces === home ? withAfter(pieces, own, added) : pieces);
  const tableMade = countedTable(
    TABLE_COUNT_WIDTH,
    [...held, ...named].map((one) => one.to),
    table.owner ?? 'slot-11-table',
    [...held, ...named].map((one) => one.offset),
  );
  const sections = layout.sections.map((section) => {
    if (section === undefined) return undefined;
    const head = beside(section.head);
    return {
      before: beside(section.before),
      head: section === tableSection ? head.map((piece) => (piece === table ? tableMade : piece)) : head,
    };
  });
  const grown: ContainerLayout = { ...layout, body: beside(layout.body), sections, pictures: bank };

  return { container: layOutContainer(grown).container, original, copies };

}

/** `pieces` with `added` right after the last of `own` among them, or as they are where none is. */
function withAfter(
  pieces: readonly ContainerPiece[],
  own: ReadonlySet<ContainerPiece>,
  added: readonly ContainerPiece[],
): ContainerPiece[] {

  const last = pieces.findLastIndex((piece) => own.has(piece));
  if (last < 0) return [...pieces];

  return [...pieces.slice(0, last + 1), ...added, ...pieces.slice(last + 1)];

}

/**
 * Each page in a colour of its own pointed at its colour's strip: its mode's entering, leaving and header handlers and
 * its chrome's queued instructions, each that runs a strip program or starts or cancels a redraw timer, through a
 * list of its own where it was a list. The configuration's lists are left as they are, since other screens run them;
 * a chrome is changed in place, refused where a page of another colour calls it too.
 */
function withStripPointed(
  c: Container,
  coloured: ReadonlyMap<number, readonly number[]>,
  original: StripCopy,
  copies: ReadonlyMap<number, StripCopy>,
  timerOf: ReadonlyMap<number, number>,
): Container {

  // The redraw timers, those whose list queues the strip's own clock: what a page starts on entering and cancels on
  // leaving, and what its copy replaces.
  const lists = c.actionLists() ?? [];
  const runsClock = (index: number): boolean => (lists[index] ?? [])
    .some((step) => step.opcode === QUEUE_PROGRAM && (step.operand & 0xff) === original.clock);
  const redraws = new Set((timers(c)?.records ?? [])
    .flatMap((one, k) => (one.instruction.opcode === CALL_LIST && runsClock(one.instruction.operand) ? [k] : [])));
  const users = programColours(c);

  // What an instruction's operand becomes on a page of `colour`: a strip program run its copy, and a redraw timer
  // started or cancelled the colour's own; every other instruction as it is.
  const mapping = (colour: number): StepMap => {
    const copy = copies.get(colour);
    const timer = timerOf.get(colour);
    if (copy === undefined || timer === undefined) throw new ComposeError('a page colour has no strip of its own');
    const entryOf = new Map(CLOCK_HEADER_PROGRAMS.map((name) => [original[name], copy[name]]));
    return (step) => {
      const entry = entryOf.get(step.operand & 0xff);
      if (step.opcode === QUEUE_PROGRAM && entry !== undefined) return entry;
      if (step.opcode === STATE_BAND && TIMER_BANDS.has(step.operand >> 8) && redraws.has(step.operand & 0xff)) {
        return (step.operand & 0xff00) | timer;
      }
      return step.operand;
    };
  };

  // Pass one: what each place becomes, and the lists that takes, each body once.
  const bodies: (readonly [number, number])[][] = [];
  const bodyIndex = new Map<string, number>();
  const first = lists.length;
  const listFor = (index: number, map: StepMap): number => {
    const body = lists[index] ?? [];
    const mapped = body.map((step) => [map(step), step.opcode] as const);
    if (mapped.every(([operand], k) => operand === body[k]?.operand)) return index;
    const key = JSON.stringify(mapped);
    const known = bodyIndex.get(key);
    if (known !== undefined) return known;
    bodies.push([...mapped]);
    bodyIndex.set(key, first + bodies.length - 1);
    return first + bodies.length - 1;
  };
  const operandFor = (step: Step, map: StepMap): number => (step.opcode === CALL_LIST ? listFor(step.operand, map) : map(step));

  const records = modeRecords(c) ?? [];
  const plan: { mode: number; own: Map<number, number>; queued: number[] }[] = [];
  for (const [colour, modes] of coloured) {
    const map = mapping(colour);
    for (const mode of modes) {
      const record = records[mode];
      const chrome = record?.pages[0] === undefined ? undefined : chromeOf(c, record.pages[0].program);
      if (record === undefined || chrome === undefined) throw new ComposeError(`mode ${mode} draws no chrome`);
      if ([...users.get(chrome) ?? []].some((one) => one !== colour)) {
        throw new ComposeError(`mode ${mode}'s chrome is also drawn by a page of another colour, so its strip cannot be its own`);
      }
      const own = new Map(record.entries
        .filter((entry) => STRIP_TAGS.has(entry.tag))
        .map((entry) => [entry.tag, operandFor(entry, map)] as const));
      const queued = queuedIn(c, chrome).map((one) => operandFor(queuedStep(one), map));
      plan.push({ mode, own, queued });
    }
  }

  // Pass two: the lists appended, which moves what lies after the action table, and every place read again and written.
  let current = c;
  if (bodies.length > 0) {
    const appended = appendActionLists(current, bodies);
    if (appended.first !== first) throw new ComposeError(`the strip's lists went in at ${appended.first}, not ${first}`);
    current = parse(appended.bytes);
  }

  const bytes = Uint8Array.from(current.blob);
  const again = modeRecords(current) ?? [];
  for (const { mode, own, queued } of plan) {
    const record = again[mode];
    const list = record === undefined ? undefined : taggedList(current, record.start);
    const chrome = record?.pages[0] === undefined ? undefined : chromeOf(current, record.pages[0].program);
    if (record === undefined || list === undefined || chrome === undefined) throw new ComposeError(`mode ${mode} stopped reading`);

    // An entry's operand sits three bytes before its end, in either form of the list.
    const stride = list.wide ? 5 : 4;
    const base = list.start + (list.wide ? 2 : 1);
    list.entries.forEach((entry, k) => {
      const operand = own.get(entry.tag);
      if (operand !== undefined) bytes.set(new Writer(2).u16(operand).bytes, base + stride * k + stride - 3);
    });

    const steps = queuedIn(current, chrome);
    if (steps.length !== queued.length) {
      throw new ComposeError(`mode ${mode}'s chrome queues ${steps.length} instructions, ${queued.length} before`);
    }
    steps.forEach((one, k) => bytes.set(new Writer(2).u16(queued[k] as number).bytes, one.start + 1));
  }

  return parse(restamped(bytes));

}

/** The queued instructions of the chrome at `address`, in order. */
function queuedIn(c: Container, address: number): ScreenInstruction[] {
  return (screenProgram(c, address) ?? []).filter((one) => one.opcode === SCREEN_QUEUE_INSTRUCTION);
}

/** A queued instruction's operand and opcode: a `u16` and a byte after the screen opcode. */
function queuedStep(one: ScreenInstruction): Step {

  const [low = 0, high = 0, opcode = 0] = one.operands;

  return { operand: low | (high << 8), opcode };

}

// ---------------------------------------------------------------------------------------------------------
// The words on the page.

/** What `withPageColouredInks` did, beside the configuration: the faces, one per set, and the copies it made. */
export interface PageColouredInks {
  container: Container;
  faces: SetFace[];
  /** Per copy, the set it was copied from and the page colour it is smoothed against, RGB565, `withLetteredCopy`. */
  copies: { set: number; source: number; background: number }[];
}

/** One select a page in a colour of its own makes for words drawn straight on it. */
interface PageSelect {
  mode: number;
  page: number;
  /** Which program of the page holds it, and its place among that program's instructions. */
  where: 'page' | 'chrome';
  ordinal: number;
  font: number;
  /** The page's colour, which its copy is smoothed against, and the inks the copy is lettered in. */
  colour: number;
  inks: LetterInks;
}

/**
 * The configuration with the words drawn straight on each page in a colour of its own in an ink that reads there, per
 * the header. `faces` is one per font set, as the blending takes them, and comes back with a face for each copy. Returns
 * `c` as it is where nothing needs another ink.
 */
export function withPageColouredInks(
  c: Container,
  faces: readonly SetFace[],
  choices: OneChoices,
): PageColouredInks {

  const coloured = colouredModes(c);
  const unchanged = { container: c, faces: [...faces], copies: [] };
  if (coloured.size === 0) return unchanged;

  const light = colourOf(LIGHT_INK);
  const dark = { ink: colourOf(choices.darkInk.ink), shadow: colourOf(choices.darkInk.shadow) };

  // 1. The selects, each with the inks it takes: those whose every word lies on its page's colour, in a program only
  // pages of that colour draw. A word drawn and then covered, the chrome's first title, is passed over.
  const users = programColours(c);
  const records = modeRecords(c) ?? [];
  // By the select's offset: a chrome is drawn by every page of its mode, and a select met twice is one select.
  const found = new Map<number, PageSelect>();
  const mixed = new Set<number>();
  for (const [colour, modes] of coloured) {
    for (const mode of modes) {
      (records[mode]?.pages ?? []).forEach((page, p) => {
        const programs = { page: page.program, chrome: chromeOf(c, page.program) };
        renderVariants(c, page.program, BLEND_VARIANT_LIMIT, (text: TextDrawn) => {
          if (text.covered || text.selectAt === undefined) return;

          const at = text.selectAt;
          const where = (['page', 'chrome'] as const).find((one) => {
            const program = programs[one];
            return program !== undefined && (screenProgram(c, program) ?? []).some((step) => step.start === at);
          });
          const program = where === undefined ? undefined : programs[where];
          const own = program !== undefined && [...users.get(program) ?? []].every((one) => one === colour);
          const onPage = text.under.length > 0 && text.under.every((pixel) => pixel === colour);
          const inks = inksOn(faces[text.font], colour, light, dark);
          if (where === undefined || program === undefined || !own || !onPage) {
            mixed.add(at);
            return;
          }

          if (inks === undefined || found.has(at)) return;
          const ordinal = (screenProgram(c, program) ?? []).findIndex((step) => step.start === at);
          found.set(at, { mode, page: p, where, ordinal, font: text.font, colour, inks });
        });
      });
    }
  }
  const selects = [...found].filter(([at]) => !mixed.has(at)).map(([, one]) => one);
  if (selects.length === 0) return unchanged;

  // 2. A copy per set, inks and colour, lettered smoothed against the page's colour, so the blending passes it over as
  // a set already smoothed and one set is all a word on the page costs, as the blended copy of its own set would have.
  // Added first: growing the font table moves everything after it, so every select is read again below by where it
  // sits in its program.
  let current = c;
  let allFaces = [...faces];
  const copies: PageColouredInks['copies'] = [];
  const copyOf = new Map<string, number>();
  const keyOf = (one: PageSelect): string => `${one.font} ${one.colour} ${JSON.stringify(one.inks)}`;
  for (const one of selects) {
    if (copyOf.has(keyOf(one))) continue;
    const on = allFaces.map((face, k) => (k === one.font ? { ...face, background: one.colour } : face));
    const copied = withLetteredCopy(current, on, one.font, one.inks);
    current = copied.container;
    allFaces = [...allFaces, copied.faces[copied.set] as SetFace];
    copyOf.set(keyOf(one), copied.set);
    copies.push({ set: copied.set, source: one.font, background: one.colour });
  }

  // 3. Every select pointed at its copy.
  const bytes = Uint8Array.from(current.blob);
  const again = modeRecords(current) ?? [];
  for (const one of selects) {
    const page = again[one.mode]?.pages[one.page];
    const program = page === undefined ? undefined : one.where === 'page' ? page.program : chromeOf(current, page.program);
    const step = program === undefined ? undefined : screenProgram(current, program)?.[one.ordinal];
    if (step?.opcode !== SCREEN_SELECT_FONT || step.operands[0] !== one.font) {
      throw new ComposeError(`a select on mode ${one.mode}'s page moved`);
    }
    bytes[step.start + 1] = copyOf.get(keyOf(one)) as number;
  }

  return { container: parse(restamped(bytes)), faces: allFaces, copies };

}

/**
 * The inks a word in a set of `face` takes on `colour`: undefined where it keeps its set, its own ink reading there in a
 * set not smoothed against another colour; its own inks where the set is smoothed against another colour; and
 * otherwise the light ink, with the set's own shadow, or the dark one, whichever reads better on `colour`. Undefined
 * too for a set no face letters, one of Logitech's, which is left as it is.
 */
function inksOn(
  face: SetFace | undefined,
  colour: number,
  light: number,
  dark: { ink: number; shadow: number },
): LetterInks | undefined {

  if (face?.inks === undefined) return undefined;

  const own = face.inks[face.lettering];
  const reads = (contrastOf(hexOf(own), hexOf(colour)) ?? 0) >= WHITE_TEXT_CONTRAST;
  const smoothedElsewhere = face.background !== undefined && face.background !== colour;

  if (reads && !smoothedElsewhere) return undefined;
  if (reads) return face.inks;

  const darker = inkOn(hexOf(colour), [hexOf(light), hexOf(dark.ink)]) === hexOf(dark.ink);
  const chosen = darker ? dark : { ink: light, shadow: face.inks.shadow };

  return { shadowed: chosen.ink, plain: chosen.ink, shadow: chosen.shadow };

}

/** `#rrggbb` as RGB565. */
function colourOf(hex: string): number {

  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (m === null) throw new ComposeError(`${hex} is not a colour of the form #rrggbb`);

  return rgbTo565(parseInt(m[1] as string, 16), parseInt(m[2] as string, 16), parseInt(m[3] as string, 16));

}
