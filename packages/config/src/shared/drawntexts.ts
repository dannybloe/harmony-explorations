/**
 * **The texts of a document a screen family's build spells into glyphs**, and the letters beyond ASCII they hold: what
 * the font table of a configuration built from the document has to give a code, and what the limit on those codes is
 * counted over.
 *
 * **Why the count is over the drawn texts and not the whole document.** A glyph code is seven bits and printable ASCII
 * takes 95 of them, so a configuration of ours spells at most `LETTER_CODES_BEYOND_ASCII` letters beyond ASCII. A
 * document holds many texts no screen ever draws: its description, the names of commands no page shows, the commands a
 * key or a sequence's step names, the names the colour keys are matched by. Counted over those as well, a document of a
 * French or Polish household taken over whole would be refused for letters nothing draws.
 *
 * **What the Harmony One and the Harmony 600, 650 and 700 draw of a document**, measured the same on both by building
 * a document with a letter of its own in each kind of text and reading every string the built configuration's screens
 * draw back through its character map, `screenStrings`, `test/recipe/toolkitbuildrefusals.test.ts`:
 *
 * * every device's name: its device list row, its device page's title, and on the Harmony One its help questions;
 * * every activity's name, of the activities that take part: its menu row, its start up title and its screen's title;
 * * the labels of a device's own pages: each entry's label, or its command's name, where the document states the
 *   device's screen, and otherwise the names of the commands the catalogue's layout puts on its pages, those no hard
 *   key of the family takes, `catalogueScreenNames`;
 * * the labels of an activity's screen: each command entry's, `activityEntryLabel`, and each sequence's name.
 *
 * **A label is counted where the entry shows an icon or nothing in its place**: the Harmony One's build spells it on
 * the pad first and cuts it after, `withScreenEntryLooks`, so its letters still need codes while it is built.
 *
 * **A command whose code does not compose is counted too**, where the catalogue's layout puts it on a page: the build
 * leaves it out, so its name is drawn nowhere, but telling it apart reads every code of the device, which is the
 * build's to judge and refuse, and a check runs on documents whose definitions it has not judged yet. The count is then
 * a letter or two over what is drawn, the same for check and build, since both ask this.
 *
 * **The remote's own words are counted beside them**, from the family's language file in the document's language,
 * where the family hands its files over, `DrawnTextSources.words`; English holds printable ASCII alone.
 *
 * The rule is the same on both screen families; what differs between them is which command each hard key takes, so
 * which commands a page shows, and that is the family's own table, `Family.deviceModeKeys`, which each family passes.
 * The Harmony 300 and 350 draw no text and the Harmony Touch draws its own, so neither asks this.
 */
import { ArchiveError } from '../catalogue/archive.ts';
import type { CatalogueSource } from '../catalogue/catalogue.ts';
import { catalogueScreenNames, learnedCodesOf } from '../compose/composecatalogue.ts';
import type { HardKey } from '../compose/devicemode.ts';
import { LETTER_CODES_BEYOND_ASCII, lettersOf, undrawnCharactersRefusal } from '../drawing/lettering.ts';
import {
  activityEntryLabel, channelEntryLabel, isChannelEntry, isSubscreenEntry, removedCommands, screenAndSubscreenEntries, takingPart, type BuildRefusal, type Recipe,
  type RecipeDevice,
} from '../recipe/recipe.ts';
import { ComposeError } from '../support/refusal.ts';

/** What a build draws a document's texts from besides the document. */
export interface DrawnTextSources {
  /**
   * The devices' definitions the build composes from, the document's own over an archive given, `carriedCatalogue`:
   * what tells which commands a device's page shows where the document states no screen for it. Undefined where
   * neither is given, and then those pages are not counted, since the build refuses such a device for want of a source
   * before it draws anything.
   */
  readonly catalogue: CatalogueSource | undefined;
  /** Which command each hard key takes in device mode on the family's remotes, `Family.deviceModeKeys`. */
  readonly hardKeys: readonly HardKey[];
  /**
   * The family's language files by language code, `ONE_LANGUAGES` or `FOUR_SLOT_LANGUAGES`: the remote's own words,
   * whose letters beyond ASCII a build in the document's language spells too, `drawnLetters`. Left out, only the
   * document's texts are counted.
   */
  readonly words?: Readonly<Record<string, object>>;
}

/**
 * **The texts a build of `recipe` draws on the Harmony One's or the Harmony 600, 650 and 700's screens**, per the
 * header: the devices' names and their pages' labels, and the names and the screens' labels of the activities that take
 * part. A text may come twice; the order is the document's.
 */
export function drawnTexts(recipe: Recipe, sources: DrawnTextSources): string[] {

  // The activities a build leaves out are drawn nowhere, so they are taken out here as every build takes them out.
  const built = takingPart(recipe).recipe;
  const texts: string[] = [];

  for (const device of built.devices) {
    texts.push(device.name, ...devicePageLabels(device, sources).map((one) => one.text));
  }

  for (const activity of built.activities) {
    texts.push(activity.name);

    // A command entry draws its own label, or its device's for the command; a sequence draws its name, an entry
    // opening a subscreen the subscreen's name, and a channel's its label or the channel; on the activity's screen and
    // on its subscreens alike.
    for (const { item } of screenAndSubscreenEntries(activity)) {
      if (isChannelEntry(item)) texts.push(channelEntryLabel(item));
      else texts.push('device' in item ? activityEntryLabel(built, item) : 'subscreen' in item ? item.subscreen : item.sequence);
    }
  }

  return texts;

}

/**
 * A label a device's own pages draw, with where the document states it: the entry of its stated screen, by its place in
 * that screen and the command it runs, and its own label where it gives one; or, where the device states no screen, the
 * command of its definition whose name the page draws.
 */
type DevicePageLabel =
  | { readonly text: string; readonly item: number; readonly subscreen?: string; readonly command: string; readonly label?: string }
  | { readonly text: string; readonly item: number; readonly subscreen?: string; readonly opens: string }
  | { readonly text: string; readonly command: string };

/**
 * The labels a device's own pages draw: its stated screen's, each entry's label or its command's name, as the
 * composer lays them out; and where it states none, the names of the commands the catalogue's layout puts on its pages,
 * `catalogueScreenNames`, laid out from the names as the composer lays them out, the device's codes held as pulses
 * among them, with no code judged. None where the catalogue does not hold the device or no catalogue is given, which
 * the build refuses before drawing.
 */
function devicePageLabels(device: RecipeDevice, sources: DrawnTextSources): DevicePageLabel[] {
  return knownDevicePageLabels(device, sources) ?? [];
}

/**
 * `devicePageLabels`, or undefined where they cannot be told: no catalogue given, or a device the catalogue does not
 * hold or cannot lay out, which the build refuses for that before drawing anything.
 */
function knownDevicePageLabels(device: RecipeDevice, sources: DrawnTextSources): DevicePageLabel[] | undefined {

  // A stated screen draws its entries, and so do the subscreens its entries open: a command its label or its name, an
  // entry opening a subscreen the subscreen's name.
  if (device.screen !== undefined) {
    return screenAndSubscreenEntries(device).map((one): DevicePageLabel => {

      const { item: entry, subscreen, at: item } = one;
      const where = subscreen === undefined ? {} : { subscreen };

      if (isSubscreenEntry(entry)) {
        return {
          text: entry.subscreen,
          item,
          ...where,
          opens: entry.subscreen,
        };
      }

      return {
        text: entry.label ?? entry.command,
        item,
        ...where,
        command: entry.command,
        ...(entry.label === undefined ? {} : { label: entry.label }),
      };

    });
  }

  const at = device.device.indexOf('/');

  if (sources.catalogue === undefined || at <= 0) return undefined;

  const learned = learnedCodesOf(device);
  // A command taken away is on no page, so its name is no text a build draws.
  const removed = [...removedCommands(device)];
  const entry = {
    manufacturer: device.device.slice(0, at),
    model: device.device.slice(at + 1),
    ...(learned === undefined ? {} : { learned }),
    ...(removed.length === 0 ? {} : { removed }),
  };

  try {
    return catalogueScreenNames(sources.catalogue, entry, sources.hardKeys).map((command) => ({ text: command, command }));
  } catch (error) {
    // A device the catalogue cannot lay out is refused by the build for that, in its own words, before any page.
    if (error instanceof ArchiveError || error instanceof ComposeError) return undefined;
    throw error;
  }

}

/**
 * **The letters beyond ASCII a build of `recipe` spells**, `lettersOf` over the texts it draws, `drawnTexts`, and over
 * the remote's own words in the document's language, `sources.words`: the ones the font table of the configuration it
 * builds on gives a code beside printable ASCII. A document whose drawn texts are ASCII alone, in English, gives none,
 * which leaves its build as it was. Asked before anything is built, so every builder finds the letters of the texts it
 * draws; a letter only a text no screen draws holds takes no code.
 *
 * **Every word of the language's file is counted, not only those a build draws**: which of the family's words a
 * configuration draws is the builders' to know, and a letter a word the build leaves out holds costs one code of the
 * `LETTER_CODES_BEYOND_ASCII`. Without the words, a build in a language whose words hold an accent stopped partway,
 * its speller finding no code for the letter.
 */
export function drawnLetters(recipe: Recipe, sources: DrawnTextSources): string[] {
  const file = sources.words?.[recipe.language ?? 'en'];
  return lettersOf([...drawnTexts(recipe, sources), ...(file === undefined ? [] : wordsIn(file))]);
}

/** Every string a language's file holds, its lists and nested tables walked. */
function wordsIn(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(wordsIn);
  if (value !== null && typeof value === 'object') return Object.values(value).flatMap(wordsIn);
  return [];
}

/**
 * **A document whose drawn texts hold more letters beyond ASCII than a configuration has codes for**, one refusal on the
 * document in the words a screen family's build refuses it with: `drawnLetters` past `LETTER_CODES_BEYOND_ASCII`,
 * naming them. Part of `Family.buildRefusals` on the Harmony One, 600, 650 and 700, through `screenRefusalSteps`;
 * while it stands, their judgements of a name or a label judge none, since the configuration they draw on cannot be
 * built.
 */
export function lettersRefusal(recipe: Recipe, sources: DrawnTextSources): BuildRefusal[] {

  const letters = drawnLetters(recipe, sources);

  if (letters.length <= LETTER_CODES_BEYOND_ASCII) return [];

  const message = `the names and labels its screens draw hold ${letters.length} letters beyond ASCII, `
    + `${letters.join(' ')}, and a configuration spells at most ${LETTER_CODES_BEYOND_ASCII}`;

  return [{
    owner: 'document',
    code: 'not-on-this-model',
    message,
  }];

}

/**
 * **The labels of a device's own pages a screen family's build cannot draw**, and a device whose pages would draw none,
 * which neither family's build can compose. One refusal per label, at the entry of
 * the device's stated screen or at the command whose name a page draws where the device states none, in the words the
 * build refuses with before anything is composed. Every label is judged for a character our faces do not draw,
 * `undrawnCharactersRefusal`: past it the Harmony One's composer meets the speller's refusal in the middle of
 * composing, in terms of a font number, and the Harmony 600, 650 and 700's page builder leaves the character out of the
 * label without a word, `compiledDeviceModePages`, since it also lays out Logitech's compiles, whose character maps
 * lack letters a catalogue name holds. That rule is the same on both screen families, since their faces are one
 * catalogue; which labels a page draws is the family's, `sources.hardKeys`.
 *
 * **How a label is laid out is the family's**, `laidOut`: its judgement of a label where its page refuses one rather
 * than cutting it short. The Harmony One's pad refuses a label of more lines than a pad was drawn with, or with a
 * leading, trailing or double space, `oneLabelLines`; the Harmony 600, 650 and 700's page cuts a label too wide for its
 * corner short with `..`, and its family passes none. A command the catalogue's layout puts on a page whose code does
 * not compose is judged too, as `drawnTexts` counts it, so check and build refuse the same label even where the build
 * would have left the command out: a refusal of a name no page draws, which renaming the command settles.
 *
 * Asked by each screen family's judgement of its screens' labels, which `Family.buildRefusals` and `fromRecipe` both
 * ask.
 */
export function devicePageLabelRefusals(
  recipe: Recipe,
  sources: DrawnTextSources,
  laidOut?: (label: string) => string | undefined,
): BuildRefusal[] {

  const refused: BuildRefusal[] = [];

  for (const device of recipe.devices) {
    const labels = knownDevicePageLabels(device, sources);

    // A device whose pages would draw nothing: every command it has is taken by a hard key, or its stated screen is
    // empty. Both screen families' builds need one entry at least on a device's page and stop in the middle of composing
    // without one, so it is refused here, before anything is built, in words the person can act on.
    if (labels !== undefined && labels.length === 0) {
      refused.push({
        owner: { device: device.name },
        code: 'not-on-this-model',
        message: device.screen === undefined
          ? `device ${device.name}'s own screen would show nothing, since every command it has is on a key, `
            + 'and a device\'s screen needs one entry at least: give it a command a key does not take, or state its screen'
          : `device ${device.name}'s own screen is stated empty, and a device's screen needs one entry at least`,
      });
      continue;
    }

    for (const one of labels ?? []) {
      const why = undrawnCharactersRefusal(one.text) ?? laidOut?.(one.text);
      if (why === undefined) continue;

      refused.push(devicePageLabelRefusal(device.name, one, why));
    }
  }

  return refused;

}

/** The refusal of one label of `device`'s pages, `why`, at its place: the stated entry, or the command it names. */
function devicePageLabelRefusal(device: string, one: DevicePageLabel, why: string): BuildRefusal {

  if (!('item' in one)) {
    return {
      owner: { device, command: one.command },
      code: 'not-on-this-model',
      message: `device ${device}'s screen shows its command ${one.command}, whose name it cannot draw: ${why}`,
    };
  }

  const screen = one.subscreen === undefined ? `device ${device}'s screen` : `device ${device}'s subscreen ${one.subscreen}`;
  let message: string;

  if ('opens' in one) message = `${screen} opens the subscreen ${one.opens}, whose name it cannot draw: ${why}`;
  else if (one.label === undefined) message = `${screen} shows ${one.command}, whose label it cannot draw: ${why}`;
  else message = `${screen} shows ${one.command} as '${one.label}', which it cannot draw: ${why}`;

  return {
    owner: one.subscreen === undefined ? { device, item: one.item } : { device, subscreen: one.subscreen, item: one.item },
    code: 'not-on-this-model',
    message,
  };

}
