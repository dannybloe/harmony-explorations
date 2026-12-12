/**
 * **The Harmony One's screen entries drawn as a document states them**: what each pad shows, a text, an
 * icon or nothing, and what stands behind it, a colour circle or nothing, on every device page and every working
 * screen.
 *
 * **What a pad looks like comes from the document where it states the entry**, `ScreenEntriesStated`, each entry's look
 * with its defaults filled in, `screenEntryLook`; **and from the pad's label where no document does**, a device whose
 * screen is the catalogue's or a page of a Logitech compile: a label naming a colour by `OneChoices.colourButtons` is
 * that colour key, any other label the command it names. So a colour key is its circle with its word on it and a symbol
 * key its symbol with no word by default, and every other pad its text.
 *
 * **How a pad is drawn.** Its picture is our box in the device or the activity look, as the device look and the
 * activity screens draw it, with the circle over it centred on the pad and the icon over that, both drawn into one
 * picture of the bank, `colourButtonRows` and `iconOverRows`; the pad's draw is pointed at it, three address bytes, so
 * no program moves. **A pad showing an icon or nothing has its text cut out of the page**, a text drawn by reference
 * with its pointer, and a word other texts draw by reference once those are gone, as the colour buttons cut theirs.
 *
 * **A text on a circle stays a text**, so a reader reads its label as it reads any pad's, and lies wholly on the
 * circle's own colour: every circle behind a text in a configuration is as large as the largest such text needs,
 * `OneChoices.colourCircle.withLabel` at least and the pad's height less two pixels at most, so the blending smooths
 * its letters against that colour alone. A text no such circle holds keeps a circle only where the document states one;
 * a colour key's default circle is left out there, and the text drawn on the box.
 *
 * **The ink is chosen, not stated**: of the pad's own light ink and `OneChoices.darkInk`, the one whose contrast with
 * the circle's colour is higher, `inkOn`, so dark on yellow and light on blue. An icon takes it in its picture. A text
 * that takes the dark ink is drawn in a copy of its set lettered in it, `withLetteredCopy`, its select pointed there:
 * the copy is one bit, so the blending smooths it as any set, and the character map reads it by that ink. A pad whose
 * texts no select of its own chooses the font for, which a page of Logitech's draws once a page, keeps its ink.
 *
 * Runs on a composed configuration after the device look and the centring of the labels, and before the letters are
 * blended. The Harmony One alone, the One family's; the Harmony 600, 650 and 700 draw a text alone and refuse the rest
 * as not built, `Family.buildsScreenIcons` and `Family.buildsScreenCircles`.
 */
import { Writer } from '../../container/emit.ts';
import { type Container, parse } from '../../container/gspm.ts';
import { activities, activityScreens, deviceModeMaps, devices } from '../../inventory/inventory.ts';
import { oneOpenedScreens } from './screenitems.ts';
import { iconOverRows, picturesByContent, withBankPictures } from '../../drawing/pictures.ts';
import { type SetFace, withLetteredCopy } from '../../drawing/fonttable.ts';
import { rgb565, rgbTo565 } from '../../screens/png.ts';
import { excise, RelocateError } from '../../edit/relocate.ts';
import { contentKey } from '../../screens/screencategories.ts';
import {
  encodeBitmap, reachablePrograms, SCREEN_CALL, SCREEN_DRAW_IMAGE, SCREEN_SELECT_FONT, SCREEN_TEXT_AT, SCREEN_TEXT_INLINE,
  type ScreenInstruction, screenProgram,
} from '../../screens/screen.ts';
import { modeRecords } from '../../container/sections.ts';
import { fontSets } from '../../screens/font.ts';
import { ComposeError, nameOfLabel, restamped } from '../../shared/core.ts';
import { textGlyphs, textWidth } from '../../shared/spelling.ts';
import { characterMap, decode } from '../../screens/text.ts';
import { inkOn } from '../../support/colour.ts';
import { type RecipeScreenCommand, SCREEN_COLOUR_KEYS, type ScreenEntryLook, screenEntryLook } from '../../recipe/recipe.ts';
import type { ScreenEntriesStated } from '../family.ts';
import { activityBoxRows } from './activitypictures.ts';
import { activityPadBehind } from './activityscreen.ts';
import type { OneChoices } from './choices.ts';
import { ONE_PAD_HEIGHT, ONE_PAD_WIDTH } from './labels.ts';
import { DEVICE_PAGE_SLOTS } from './menus.ts';
import { pageOwnColour } from './devicelook.ts';

/** Samples per pixel side when a pixel's coverage by the circle is measured. */
const SAMPLES = 4;

/** The largest circle a pad holds: the pad's height less a pixel above and below, so the box's rim shows around it. */
const LARGEST_CIRCLE = ONE_PAD_HEIGHT - 2;

/** `#rrggbb` as its three channels. */
function channels(hex: string): number[] {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (m === null) throw new ComposeError(`${hex} is not a colour of the form #rrggbb`);
  return [1, 2, 3].map((k) => parseInt(m[k] as string, 16));
}

/** RGB565 as `#rrggbb`, the form the contrast is computed in. */
function hexOf(colour: number): string {
  return `#${rgb565(colour).map((one) => one.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * A circle `diameter` pixels across, in `hex`, with an outline `outline.width` pixels wide in `outline.colour`, centred
 * on the box `under` and smoothed into it. The outline is white by default, asked for so that the
 * circle stands out from the box.
 */
export function colourButtonRows(
  under: readonly (readonly (number | undefined)[])[],
  hex: string,
  diameter: number,
  outline: { readonly colour: string; readonly width: number },
): (number | undefined)[][] {

  const fill = channels(hex);
  const rim = channels(outline.colour);
  const height = under.length;
  const width = under[0]?.length ?? 0;
  const [cx, cy, r] = [width / 2, height / 2, diameter / 2];

  const covered = (x: number, y: number, radius: number): number => {
    let inside = 0;
    for (let sy = 0; sy < SAMPLES; sy += 1) {
      for (let sx = 0; sx < SAMPLES; sx += 1) {
        if ((x + (sx + 0.5) / SAMPLES - cx) ** 2 + (y + (sy + 0.5) / SAMPLES - cy) ** 2 <= radius ** 2) inside += 1;
      }
    }
    return inside / (SAMPLES * SAMPLES);
  };

  return under.map((row, y) => row.map((pixel, x) => {
    const outer = covered(x, y, r);
    if (pixel === undefined || outer === 0) return pixel;
    const inner = covered(x, y, r - outline.width);
    const paper = rgb565(pixel);
    const mixed = [0, 1, 2].map((k) => Math.round((paper[k] as number) * (1 - outer)
      + (rim[k] as number) * (outer - inner) + (fill[k] as number) * inner));
    return rgbTo565(mixed[0] as number, mixed[1] as number, mixed[2] as number);
  }));

}

/** One text a pad draws: where its instruction is, how long it is, and the box its letters fill. */
interface PadText {
  at: number;
  length: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** One pad of a device page or a working screen, read off the configuration as it is. */
interface Pad {
  /** Blob offset of the pad's picture draw. */
  drawAt: number;
  x: number;
  y: number;
  look: 'activity' | 'device';
  /** The pad's own font select, right after its draw, where it has one. */
  select?: number;
  /** The font its texts are drawn in. */
  font?: number;
  /** The colour its page fills the screen with where it is a subscreen's own, RGB565, `pageOwnColour`. */
  behind?: number;
  label: string;
  texts: PadText[];
  /** What it shows and what stands behind it, its defaults filled in. */
  entry: ScreenEntryLook;
  /** Whether the document states the circle, so one too small for its text is kept rather than left out. */
  circleStated: boolean;
  /** The box's own colour as the document states it, `RecipeScreenCommand.colour`, `#rrggbb`; absent is its kind's. */
  box?: string;
}

/**
 * The look of a pad no document states, read off its label: a label naming a colour by the choice's names is that colour
 * key, and any other is the command it names, so a symbol key's word is its symbol.
 */
function lookOfLabel(choices: OneChoices, label: string): ScreenEntryLook {
  const wanted = label.trim().toLowerCase();
  const colour = Object.entries(choices.colourButtons).find(([, one]) => one.names.some((name) => name.toLowerCase() === wanted))?.[0];
  return screenEntryLook({ command: colour ?? label }, label);
}

/** The instructions a page runs, its own and its chrome's, following its transfers, in the order they are stored. */
function pageInstructions(c: Container, program: number): ScreenInstruction[] {
  const roots = [program];
  for (const one of screenProgram(c, program) ?? []) if (one.opcode === SCREEN_CALL && one.targets[0] !== undefined) roots.push(one.targets[0]);
  const seen = new Map<number, ScreenInstruction>();
  for (const one of [...reachablePrograms(c, roots).values()].flat()) seen.set(one.start, one);
  return [...seen.values()].sort((a, b) => a.start - b.start);
}

/**
 * Every pad of every device page and working screen, its owner's pads in the order its pages fill, each with its look:
 * a device's by its name, `ScreenEntriesStated.devices`, an activity's by its, and a pad no stated entry covers by its
 * label, `lookOfLabel`.
 */
function padsOf(c: Container, choices: OneChoices, stated: ScreenEntriesStated | undefined): Pad[] {

  const map = characterMap(c);

  if (map === undefined) return [];

  const sets = fontSets(c) ?? [];
  const records = modeRecords(c) ?? [];
  const deviceNames = new Map(devices(c).flatMap((one) => (one.mode === undefined ? [] : [[one.mode, one.name] as const])));
  const activityNames = new Map(activities(c).map((one) => [one.activity, one.name]));
  const owners = new Map<number, { look: 'activity' | 'device'; entries: readonly (RecipeScreenCommand | undefined)[] | undefined }>();

  // A name as the configuration spells it, a space an underscore, `nameOfLabel`: the setup's "LG TV" is stored `LG_TV`.
  const statedDevices = new Map([...(stated?.devices ?? [])].map(([name, entries]) => [nameOfLabel(name), entries]));
  const statedActivities = new Map([...(stated?.activities ?? [])].map(([name, entries]) => [nameOfLabel(name), entries]));

  for (const { mode } of deviceModeMaps(c)) {
    const name = deviceNames.get(mode);
    owners.set(mode, { look: 'device', entries: name === undefined ? undefined : statedDevices.get(nameOfLabel(name)) });
  }

  for (const [activity, mode] of activityScreens(c)?.screens ?? []) {
    const name = activityNames.get(activity);
    owners.set(mode, { look: 'activity', entries: name === undefined ? undefined : statedActivities.get(nameOfLabel(name)) });
  }

  // Each owner's subscreens: the modes its pads open, depth first in the order the pads stand, which is the order the
  // document's subscreens are laid out in, `ScreenEntriesStated`, each drawn in its owner's look.
  const statedSubscreens = {
    device: new Map([...(stated?.deviceSubscreens ?? [])].map(([name, entries]) => [nameOfLabel(name), entries])),
    activity: new Map([...(stated?.activitySubscreens ?? [])].map(([name, entries]) => [nameOfLabel(name), entries])),
  };
  const ownerNames = new Map<number, string | undefined>([
    ...deviceModeMaps(c).map(({ mode }): [number, string | undefined] => [mode, deviceNames.get(mode)]),
    ...[...activityScreens(c)?.screens ?? []].map(([activity, mode]): [number, string | undefined] => [mode, activityNames.get(activity)]),
  ]);
  for (const [mode, owner] of [...owners]) {
    const seen = new Set([mode]);
    const opened = (from: number): number[] => oneOpenedScreens(c, from).flatMap((one) => {
      if (seen.has(one.mode)) return [];
      seen.add(one.mode);
      return [one.mode, ...opened(one.mode)];
    });
    const name = ownerNames.get(mode);
    const entries = name === undefined ? undefined : statedSubscreens[owner.look].get(nameOfLabel(name));
    opened(mode).forEach((sub, k) => {
      if (!owners.has(sub)) owners.set(sub, { look: owner.look, entries: entries?.[k] });
    });
  }

  const out: Pad[] = [];

  for (const [mode, owner] of [...owners].sort((a, b) => a[0] - b[0])) {
    let index = 0;

    for (const page of records[mode]?.pages ?? []) {
      const instructions = pageInstructions(c, page.program);
      const behind = pageOwnColour(c, page.program);

      for (const [x, y] of DEVICE_PAGE_SLOTS) {
        const draw = instructions.find((one) => one.opcode === SCREEN_DRAW_IMAGE && one.operands[0] === x && one.operands[1] === y);

        if (draw === undefined) continue;

        const next = instructions.find((one) => one.start === draw.start + draw.length);
        const select = next?.opcode === SCREEN_SELECT_FONT ? next : undefined;
        const inPad = instructions.filter((one) => (one.opcode === SCREEN_TEXT_INLINE || one.opcode === SCREEN_TEXT_AT)
          && (one.operands[0] as number) >= x && (one.operands[0] as number) < x + ONE_PAD_WIDTH
          && (one.operands[1] as number) >= y && (one.operands[1] as number) < y + ONE_PAD_HEIGHT);
        // The font the pad's texts are drawn in: its own select, or the last select before its first text.
        const first = inPad[0];
        const font = select?.operands[0] ?? (first === undefined
          ? undefined
          : instructions.filter((one) => one.opcode === SCREEN_SELECT_FONT && one.start < first.start).at(-1)?.operands[0]);
        const set = font === undefined ? undefined : sets[font];
        const texts = inPad.map((one): PadText => {
          const glyphs = textGlyphs(c, one);
          return {
            at: one.start,
            length: one.length,
            x: (one.operands[0] as number) - x,
            y: (one.operands[1] as number) - y,
            width: glyphs === undefined || set === undefined ? 0 : textWidth(c, set, [...glyphs]),
            height: set?.height ?? 0,
          };
        });
        const label = inPad
          .map((one) => {
            const glyphs = textGlyphs(c, one);
            return glyphs === undefined ? '' : decode(glyphs, map);
          })
          .join(' ');
        const own = owner.entries?.[index];
        const entry = own === undefined ? lookOfLabel(choices, label) : screenEntryLook(own, label);

        out.push({
          drawAt: draw.start,
          x,
          y,
          look: owner.look,
          ...(select === undefined ? {} : { select: select.start }),
          ...(font === undefined ? {} : { font }),
          ...(behind === undefined ? {} : { behind }),
          label,
          texts,
          entry,
          circleStated: own?.circle !== undefined && own.circle !== false,
          ...(own?.colour === undefined ? {} : { box: own.colour }),
        });
        index += 1;
      }
    }
  }

  return out;

}

/** A circle's colour as `#rrggbb`: a colour key's by the family's shade of it, or the colour stated. */
function circleColour(choices: OneChoices, circle: string): string {
  if (!(SCREEN_COLOUR_KEYS as readonly string[]).includes(circle)) return circle;
  const shade = choices.colourButtons[circle]?.colour;
  if (shade === undefined) throw new ComposeError(`the Harmony One's choices shade no colour key called ${circle}`);
  return shade;
}

/**
 * The diameter a circle needs to hold a pad's texts on its own colour: every pixel of every text's box, as the blending
 * reads the colour under a text, wholly inside the circle less its outline. The circle is centred on the pad.
 */
function circleHolding(texts: readonly PadText[], outline: number): number {
  const [cx, cy] = [ONE_PAD_WIDTH / 2, ONE_PAD_HEIGHT / 2];
  let far = 0;
  for (const one of texts) {
    for (const [x, y] of [[one.x, one.y], [one.x + one.width, one.y], [one.x, one.y + one.height], [one.x + one.width, one.y + one.height]] as const) {
      far = Math.max(far, Math.hypot(x - cx, y - cy));
    }
  }
  // A pixel at the box's corner is whole inside the circle once its far corner is, and the outline lies outside that.
  return Math.ceil(2 * (far + outline)) + 1;
}

/** How a pad is drawn, once the circle's size and the ink are settled. */
interface Drawn {
  pad: Pad;
  /** The circle's colour, `#rrggbb`, and its diameter, where one stands behind the pad. */
  circle?: { hex: string; diameter: number };
  /** The icon and the ink it is drawn in, RGB565, where the pad shows one. */
  icon?: { name: string; ink: number };
  /** Whether the pad's texts are cut out of the page. */
  cut: boolean;
  /** Whether its texts take the dark ink, drawn in a copy of its font lettered in it. */
  dark: boolean;
}

/** What the step did, beside the configuration: the faces of its sets, one per set, and the copies in the dark ink. */
export interface ScreenEntryLooksDrawn {
  container: Container;
  faces: SetFace[];
  /** Per copy in the dark ink, the set it was copied from and the ink, RGB565, `withLetteredCopy`. */
  darkCopies: { set: number; source: number; ink: number }[];
  /** The colours of the circles a text stands on, RGB565, which the blending letters as a box's label. */
  circleColours: number[];
}

/**
 * The configuration with every pad drawn as its entry's look, per the header. `faces` is one per font set, as the
 * blending takes them, and comes back with a face for each copy in the dark ink.
 */
export function withScreenEntryLooks(
  c: Container,
  faces: readonly SetFace[],
  choices: OneChoices,
  stated?: ScreenEntriesStated,
): ScreenEntryLooksDrawn {

  const pads = padsOf(c, choices, stated);
  const plain = pads.every((pad) => pad.entry.circle === undefined && pad.box === undefined
    && typeof pad.entry.shows === 'object' && 'text' in pad.entry.shows);

  if (plain) return { container: c, faces: [...faces], darkCopies: [], circleColours: [] };

  const outline = choices.colourCircle.outline;
  const darkInk = rgbTo565(...(channels(choices.darkInk.ink) as [number, number, number]));
  const darkShadow = rgbTo565(...(channels(choices.darkInk.shadow) as [number, number, number]));
  const lightOf = (pad: Pad): number => {
    const face = pad.font === undefined ? undefined : faces[pad.font];
    return face?.inks?.[face.lettering] ?? 0xffff;
  };

  // The one diameter of every circle behind a text: as large as the largest text it holds needs, within the pad. A
  // text no circle holds is left out of the reckoning.
  const holding = pads
    .filter((pad) => pad.entry.circle !== undefined && typeof pad.entry.shows === 'object' && 'text' in pad.entry.shows)
    .map((pad) => circleHolding(pad.texts, outline.width))
    .filter((one) => one <= LARGEST_CIRCLE);
  const withLabel = Math.max(choices.colourCircle.withLabel, ...holding);

  const drawn = pads.map((pad): Drawn => {
    const { shows } = pad.entry;
    const text = typeof shows === 'object' && 'text' in shows;
    let circle: Drawn['circle'];

    if (pad.entry.circle !== undefined) {
      const fits = !text || circleHolding(pad.texts, outline.width) <= LARGEST_CIRCLE;
      // A default circle no text fits in is left out; one the document states is drawn as large as a pad takes.
      if (fits || pad.circleStated) {
        const diameter = text ? (fits ? withLabel : LARGEST_CIRCLE) : shows === 'nothing' ? choices.colourCircle.alone : choices.colourCircle.withIcon;
        circle = { hex: circleColour(choices, pad.entry.circle), diameter };
      }
    }

    const light = lightOf(pad);
    // The ink is chosen against what the text or the icon stands on: the circle, or a box in a colour of its own.
    const ground = circle?.hex ?? pad.box;
    const ink = ground === undefined ? light : (inkOn(ground, [hexOf(light), hexOf(darkInk)]) === hexOf(darkInk) ? darkInk : light);
    const icon = typeof shows === 'object' && 'icon' in shows ? { name: shows.icon, ink } : undefined;

    return {
      pad,
      ...(circle === undefined ? {} : { circle }),
      ...(icon === undefined ? {} : { icon }),
      cut: !text,
      dark: text && ground !== undefined && ink === darkInk && pad.select !== undefined && pad.font !== undefined,
    };
  });

  // 1. The copies of a font in the dark ink, one per font a dark text is drawn in, added first: growing the font table
  // moves everything after it, so every pad is read again below.
  let current = c;
  let allFaces = [...faces];
  const darkCopies: { set: number; source: number; ink: number }[] = [];
  const copyOf = new Map<number, number>();
  for (const font of [...new Set(drawn.filter((one) => one.dark).map((one) => one.pad.font as number))].sort((a, b) => a - b)) {
    const inks = { shadowed: darkInk, plain: darkInk, shadow: darkShadow };
    const copied = withLetteredCopy(current, allFaces, font, inks);
    current = copied.container;
    allFaces = copied.faces;
    copyOf.set(font, copied.set);
    darkCopies.push({ set: copied.set, source: font, ink: darkInk });
  }

  // 2. The pictures, in the bank, each once.
  const pictureOf = (one: Drawn): Uint8Array | undefined => {
    if (one.circle === undefined && one.icon === undefined && one.pad.box === undefined) return undefined;
    const behind = one.pad.behind ?? activityPadBehind(current);
    const kind = one.pad.look === 'activity' ? choices.activityBox : choices.deviceBox;
    // A box in a colour of its own keeps its kind's rim, so it reads as the same kind of button.
    const look = one.pad.box === undefined ? kind : { fill: one.pad.box, rim: kind.rim };
    let rows = activityBoxRows(ONE_PAD_WIDTH, ONE_PAD_HEIGHT, look, behind);
    if (one.circle !== undefined) rows = colourButtonRows(rows, one.circle.hex, one.circle.diameter, outline);
    if (one.icon !== undefined) {
      const grid = one.circle === undefined ? choices.entryIconGrid.onBox : choices.entryIconGrid.onCircle;
      rows = iconOverRows(rows, 0, 0, ONE_PAD_WIDTH, ONE_PAD_HEIGHT, one.icon.name, grid, one.icon.ink);
    }
    return encodeBitmap(rows);
  };
  const pictures = drawn.map(pictureOf);
  current = withBankPictures(current, pictures.filter((one): one is Uint8Array => one !== undefined)).container;
  const held = picturesByContent(current);

  // 3. Every pad pointed at its picture and a dark text's select at its copy, read again where the growth left them:
  // the same pads in the same order, since nothing a pad is found by moved but its offset.
  const again = padsOf(current, choices, stated);
  if (again.length !== drawn.length) throw new ComposeError(`the pads read ${again.length} times after the pictures went in, ${drawn.length} before`);
  const bytes = Uint8Array.from(current.blob);
  again.forEach((pad, k) => {
    const picture = pictures[k];
    const one = drawn[k] as Drawn;
    if (picture !== undefined) {
      const address = held.get(contentKey(picture))?.[0];
      if (address === undefined) throw new ComposeError('a pad\'s picture left the bank');
      bytes.set(new Writer(3).u24(address).bytes, pad.drawAt + 3);
    }
    if (one.dark && pad.select !== undefined) bytes[pad.select + 1] = copyOf.get(pad.font as number) as number;
  });
  current = parse(restamped(bytes));

  // 4. The texts of a pad showing an icon or nothing cut, last first so an earlier cut does not move a later one's
  // offset. A word another text draws by reference cannot go while that text stays, so the cuts run again, read
  // afresh, for as long as one of them lands: the referencing texts go in one pass and the word they drew in the next.
  const cutting = new Set(drawn.flatMap((one, k) => (one.cut ? [k] : [])));
  for (;;) {
    // Once each: a place can draw two pictures under one word, and the word is listed under both.
    const cuts = [...new Map(padsOf(current, choices, stated)
      .flatMap((pad, k) => (cutting.has(k) ? pad.texts : []))
      .map((one) => [one.at, one])).values()]
      .sort((a, b) => b.at - a.at);
    let landed = 0;
    for (const cut of cuts) {
      const opcode = current.blob[cut.at];
      if (opcode !== SCREEN_TEXT_INLINE && opcode !== SCREEN_TEXT_AT) throw new ComposeError(`the text at ${cut.at} is not a text to cut`);
      try {
        current = parse(restamped(excise(current, cut.at, cut.length, { wholeFields: true }).bytes));
        landed += 1;
      } catch (error) {
        // Another text draws these bytes by reference, or a pointer lands in them: the text stays this pass.
        if (!(error instanceof RelocateError)) throw error;
      }
    }
    if (landed === 0) break;
  }

  // The colours a text stands on that are not a kind's box, which the blending letters as a box's label: a circle's,
  // or a box's of its own where no circle stands on it.
  const circleColours = [...new Set(drawn
    .flatMap((one) => (one.cut ? [] : one.circle !== undefined ? [one.circle.hex] : one.pad.box !== undefined ? [one.pad.box] : []))
    .map((hex) => rgbTo565(...(channels(hex) as [number, number, number]))))];

  return { container: current, faces: allFaces, darkCopies, circleColours };

}
