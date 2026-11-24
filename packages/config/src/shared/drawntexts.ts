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
 * **The remote's own words are not here**: they come from the family's language file, which is English and holds
 * printable ASCII alone.
 *
 * The rule is the same on both screen families; what differs between them is which command each hard key takes, so
 * which commands a page shows, and that is the family's own table, `Family.deviceModeKeys`, which each family passes.
 * The Harmony 300 and 350 draw no text and the Harmony Touch draws its own, so neither asks this.
 */
import { ArchiveError } from '../catalogue/archive.ts';
import type { CatalogueSource } from '../catalogue/catalogue.ts';
import { catalogueScreenNames, learnedCodesOf } from '../compose/composecatalogue.ts';
import type { HardKey } from '../compose/devicemode.ts';
import { LETTER_CODES_BEYOND_ASCII, lettersOf } from '../drawing/lettering.ts';
import { activityEntryLabel, takingPart, type BuildRefusal, type Recipe, type RecipeDevice } from '../recipe/recipe.ts';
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
    texts.push(device.name, ...devicePageLabels(device, sources));
  }

  for (const activity of built.activities) {
    texts.push(activity.name);

    // A command entry draws its own label, or its device's for the command; a sequence draws its name.
    for (const item of activity.screen ?? []) {
      texts.push('device' in item ? activityEntryLabel(built, item) : item.sequence);
    }
  }

  return texts;

}

/**
 * The labels a device's own pages draw: its stated screen's, each entry's label or its command's name, as the
 * composer lays them out; and where it states none, the names of the commands the catalogue's layout puts on its pages,
 * `catalogueScreenNames`, laid out from the names as the composer lays them out, the device's codes held as pulses
 * among them, with no code judged. None where the catalogue does not hold the device or no catalogue is given, which
 * the build refuses before drawing.
 */
function devicePageLabels(device: RecipeDevice, sources: DrawnTextSources): string[] {

  if (device.screen !== undefined) return device.screen.map((entry) => entry.label ?? entry.command);

  const at = device.device.indexOf('/');

  if (sources.catalogue === undefined || at <= 0) return [];

  const learned = learnedCodesOf(device);
  const entry = {
    manufacturer: device.device.slice(0, at),
    model: device.device.slice(at + 1),
    ...(learned === undefined ? {} : { learned }),
  };

  try {
    return catalogueScreenNames(sources.catalogue, entry, sources.hardKeys);
  } catch (error) {
    // A device the catalogue cannot lay out is refused by the build for that, in its own words, before any page.
    if (error instanceof ArchiveError || error instanceof ComposeError) return [];
    throw error;
  }

}

/**
 * **The letters beyond ASCII a build of `recipe` spells**, `lettersOf` over the texts it draws, `drawnTexts`: the ones
 * the font table of the configuration it builds on gives a code beside printable ASCII. A document whose drawn texts are
 * ASCII alone gives none, which leaves its build as it was. Asked before anything is built, so every builder finds the
 * letters of the texts it draws; a letter only a text no screen draws holds takes no code.
 */
export function drawnLetters(recipe: Recipe, sources: DrawnTextSources): string[] {
  return lettersOf(drawnTexts(recipe, sources));
}

/**
 * **A document whose drawn texts hold more letters beyond ASCII than a configuration has codes for**, one refusal on the
 * document in the words a screen family's build refuses it with: `drawnLetters` past `LETTER_CODES_BEYOND_ASCII`,
 * naming them. Part of `Family.buildRefusals` on the Harmony One, 600, 650 and 700, through `screenFamilyRefusals`;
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
