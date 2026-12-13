/**
 * **What a screen family's build from a document refuses before it composes anything**, and the judgement of the texts
 * its screens draw on the configuration it composes onto: the one half of the Harmony One's and the Harmony 600, 650,
 * 665 and 700's builds from a document that is the same on both, each family handing over what differs.
 *
 * **Why one half and not two copies.** Each family's `fromRecipe` held the whole of this once, under its own names: the
 * same chain of refusals in a different order, the same judgement of a document's letters, the same loop over an
 * activity's screen entries and the same memo of the configuration names are judged on. They had already parted: the
 * Harmony One named the subscreen an entry sits on in the refusal's owner and its words, and the Harmony 600 family's
 * copy dropped it, so a label too long for a subscreen was reported against the activity's own screen, where a person
 * looking for it finds nothing. Here the subscreen is named on both, `test/recipe/toolkitbuildrefusals.test.ts`.
 *
 * **What a family hands over**, `ScreenJudgeParts`: what its build draws a document's texts from, which printings it
 * lays out itself, how it builds the configuration a document is judged on and which of that configuration's parts the
 * letters are read back on, how it judges a device's and an activity's name there, how its activity screen lays out an
 * entry's label, and whether a device's own page judges a label beyond its letters. And for the chain,
 * `ScreenBuildParts`: its sends, its activity start, the sending and timing it builds, and the refusals of its own that
 * no other screen family makes, asked last. **Nothing here names a family**: a difference between the two is one of
 * those members.
 *
 * **The order is one list of steps per family**, `screenRefusalSteps`, which the build walks to its first refusal,
 * `refuseBeforeComposing`, and `Family.buildRefusals` walks whole for the check, `listedRefusals`, so the first a build
 * throws is the first the check lists: the names, the letters of the document, the labels its screens draw, then the
 * rails of what it sends, then the family's own. The drawn texts come before the rails since each is judged on the one
 * configuration the build composes onto, and a letter that configuration cannot spell stops every judgement after it.
 * The Harmony One's build judged its labels last, after the sends' rails, until the two became one, and each family's
 * check kept a list of its own written beside the build's order until the list was made once.
 */
import type { CatalogueSource } from '../catalogue/catalogue.ts';
import type { Container } from '../container/gspm.ts';
import { undrawnCharactersRefusal } from '../drawing/lettering.ts';
import type { Family } from '../families/family.ts';
import { activityEntryLabel, channelEntryLabel, isChannelEntry, screenAndSubscreenEntries, type BuildRefusal, type Recipe } from '../recipe/recipe.ts';
import { ComposeError } from '../support/refusal.ts';
import { ResourceError } from '../support/resources.ts';
import { drawnNameRefusal } from './core.ts';
import { type DrawnTextSources, devicePageLabelRefusals, drawnLetters, lettersRefusal } from './drawntexts.ts';
import { languageSpoken } from './language.ts';
import { laidOutAs } from './printing.ts';
import {
  activityStepRefusals,
  alwaysSentInputRefusals,
  commandSendingRefusals,
  devicePowerRefusals,
  deviceTimingRefusals,
  sequenceRefusals,
  steppedInputRefusals,
  unwrittenFavourites,
} from './setup.ts';
import { channelStepRefusals } from './channels.ts';
import { unreadLettersRefusal } from './spelling.ts';

/** Why a place of a screen cannot draw a label, in the words its builder refuses it with; undefined where it can. */
export type LabelJudge = (label: string) => string | undefined;

/**
 * **What a screen family's judgement of a document's drawn texts differs by**, each member its own. `Judged` is what
 * the family judges on: one configuration, or more than one where its builders see the configuration in different
 * states.
 */
export interface ScreenJudgeParts<Judged> {
  /** What the family's build draws a document's texts from: the catalogue, its hard keys and its own words. */
  readonly drawing: (catalogue: CatalogueSource | undefined) => DrawnTextSources;
  /** The printings the family's builders lay out themselves; another is judged on its regional twin's, `laidOutAs`. */
  readonly laidOut: ReadonlySet<number>;
  /**
   * The configuration a document's names and labels are judged on, as the build composes onto it: on the printing
   * `skin`, with the document's choices and spelling `letters`, the letters beyond ASCII of the texts its screens draw.
   * Built afresh on every call; the judge keeps what it built, `screenJudge`.
   */
  readonly judgedOn: (
    recipe: Recipe,
    skin: number,
    letters: readonly string[],
  ) => Judged;
  /** The configuration of `judged` whose fonts a document's letters are read back on, `unreadLettersRefusal`. */
  readonly lettersOn: (judged: Judged) => Container;
  /**
   * Why the family's builders refuse to draw a device's or an activity's name on `judged`, in their own words, or
   * undefined where they draw it. Asked only of a name every font of our faces draws, of a document not refused for
   * its letters.
   */
  readonly nameJudge: (
    judged: Judged,
    recipe: Recipe,
    owner: 'device' | 'activity',
    name: string,
  ) => string | undefined;
  /** How an activity's screen of `judged` lays out an entry's label, a sequence's name or a subscreen's. */
  readonly entryJudge: (judged: Judged, recipe: Recipe) => LabelJudge;
  /**
   * How a device's own page of `judged` lays out a label, where it refuses one rather than cutting it short; absent
   * where the family's page cuts every label too wide for it, and only a label's letters are judged there.
   */
  readonly devicePageJudge?: (judged: Judged) => LabelJudge;
}

/**
 * **A screen family's judgement of a document's drawn texts**, each member asked by the family's `Family.buildRefusals`
 * and `Family.nameRefusal` and by its `fromRecipe` before anything is composed, so the check and the build refuse alike
 * and in the same words. `skin` is the printing as stated; each member judges on the layout the build lays out.
 */
export interface ScreenJudge {
  /** What the family's build draws a document's texts from, `ScreenJudgeParts.drawing`. */
  readonly drawing: (catalogue: CatalogueSource | undefined) => DrawnTextSources;
  /**
   * **The letters of a document a configuration of the family cannot read back**, `unreadLettersRefusal` on the
   * configuration names are judged on: two letters of the texts its screens draw, `drawnLetters`, that every font of it
   * draws alike. None asked where those texts hold more letters than a configuration spells, `lettersRefusal`, which
   * is refused first.
   */
  readonly letterRefusals: (
    recipe: Recipe,
    skin: number,
    catalogue: CatalogueSource | undefined,
  ) => BuildRefusal[];
  /** `letterRefusals` as `check` asks it: none where the codec was supplied nothing to draw with. */
  readonly letterJudgement: (
    recipe: Recipe,
    skin: number,
    catalogue: CatalogueSource | undefined,
  ) => BuildRefusal[];
  /**
   * **Why a build of `recipe` refuses a name**, `Family.nameRefusal`: a character our faces do not draw,
   * `undrawnCharactersRefusal`, which needs no configuration, and then the family's builders' own judgement on the
   * configuration the build composes onto, `ScreenJudgeParts.nameJudge`. None judged there for a document refused for
   * its letters, which has no configuration to judge a name on. **A width is never what is refused**: a name too wide
   * for a place is cut short there with `..` and the build reports it.
   */
  readonly nameRefusal: (
    recipe: Recipe,
    skin: number,
    owner: 'device' | 'activity',
    name: string,
    catalogue?: CatalogueSource,
  ) => string | undefined;
  /**
   * **The labels a device's own page or an activity's screen cannot draw**, one refusal per label, in the words the
   * build refuses it with. A device's page's labels by `devicePageLabelRefusals`, for their letters and, where the
   * family's page refuses rather than cuts, as its page lays them out. An activity's: every entry of its screen and of
   * each subscreen, owned by the subscreen it sits on and named by it; an entry's label is the one the build draws,
   * `activityEntryLabel`, a sequence's row is drawn by the sequence's name and an entry opening a subscreen by the
   * subscreen's. Each is judged for a character our faces do not draw, also where the document is refused for its
   * letters, and then as the family's activity screen lays it out, `ScreenJudgeParts.entryJudge`.
   */
  readonly screenLabelRefusals: (
    recipe: Recipe,
    skin: number,
    catalogue: CatalogueSource | undefined,
  ) => BuildRefusal[];
  /**
   * `screenLabelRefusals` as `check` asks it, or one note at the document that no label was judged where the codec was
   * supplied nothing to draw with: judging a label draws it, and the main entry loads with no font. The note stops
   * nothing, and a build asks `screenLabelRefusals` itself, which has every resource or refuses for want of one.
   */
  readonly screenLabelJudgement: (
    recipe: Recipe,
    skin: number,
    catalogue: CatalogueSource | undefined,
  ) => BuildRefusal[];
}

/**
 * How many configurations a family's judge keeps, the most recently asked for. **Bounded, and keyed by value**: what a
 * judgement needs is the printing, the choices, the drawn letters and the language, so every document that shares those
 * shares one configuration, and an application's documents are replaced whole on every change, which would leave a
 * memo keyed on the document object building one configuration per change, and even per check, since the check hands
 * its families a copy with the activities taking part. Each kept configuration is a parsed empty one, half a megabyte
 * and up, and a module level memo that never empties grew by one per choice, letter and language a process met. Eight
 * covers a check and a build in two languages on more than one printing.
 */
const JUDGED_KEPT = 8;

/**
 * A moment for the configuration names are judged on, which each family's `ScreenJudgeParts.judgedOn` builds it with:
 * the stamp moves no glyph and no font.
 */
export const JUDGED_AT = '2026-01-01T00:00:00';

/**
 * **A screen family's judge**, `ScreenJudge`, from what differs, `parts`: one per family, built once at module level,
 * keeping the configurations it judged on, `JUDGED_KEPT`.
 */
export function screenJudge<Judged>(parts: ScreenJudgeParts<Judged>): ScreenJudge {

  const kept = new Map<string, Judged>();

  /** The configuration a document is judged on, kept by what it depends on and built where not kept. */
  const judgedOn = (
    recipe: Recipe,
    stated: number,
    catalogue: CatalogueSource | undefined,
  ): Judged => {

    // On the layout the build lays out, so a printing laid out as its twin's is judged on its twin's; with the letters
    // beyond ASCII the build's donor spells; and in the language spoken, since the configuration draws the remote's own
    // words in it, `shared/language.ts`.
    const skin = laidOutAs(stated, parts.laidOut);
    const letters = drawnLetters(recipe, parts.drawing(catalogue));
    const key = `${skin} ${JSON.stringify(recipe.choices ?? {})} ${letters.join('')} ${languageSpoken()}`;
    const found = kept.get(key);

    // A hit moves to the end, so the one dropped is the one asked for least recently.
    if (found !== undefined) {
      kept.delete(key);
      kept.set(key, found);
      return found;
    }

    const judged = parts.judgedOn(recipe, skin, letters);

    kept.set(key, judged);
    if (kept.size > JUDGED_KEPT) kept.delete(kept.keys().next().value!);

    return judged;

  };

  const letterRefusals = (
    recipe: Recipe,
    skin: number,
    catalogue: CatalogueSource | undefined,
  ): BuildRefusal[] => {

    const drawing = parts.drawing(catalogue);
    const letters = drawnLetters(recipe, drawing);

    if (letters.length === 0 || lettersRefusal(recipe, drawing).length > 0) return [];

    return unreadLettersRefusal(parts.lettersOn(judgedOn(recipe, skin, catalogue)), letters, recipe.model.name);

  };

  /** Whether the document is refused for its letters, so no name or label of it is judged on a configuration. */
  const lettersStand = (
    recipe: Recipe,
    skin: number,
    catalogue: CatalogueSource | undefined,
  ): boolean => {
    return lettersRefusal(recipe, parts.drawing(catalogue)).length > 0
      || letterRefusals(recipe, skin, catalogue).length > 0;
  };

  const screenLabelRefusals = (
    recipe: Recipe,
    skin: number,
    catalogue: CatalogueSource | undefined,
  ): BuildRefusal[] => {

    const entries = recipe.activities.flatMap((activity) => screenAndSubscreenEntries(activity).map((one) => ({
      activity: activity.name,
      item: one.item,
      subscreen: one.subscreen,
    })));
    // The configuration is built only where a label is judged on it: an activity's entry, or a device's page where the
    // family's page refuses a label rather than cutting it; and not for a document refused for its letters.
    const pads = parts.devicePageJudge !== undefined && recipe.devices.length > 0;
    const judged = (entries.length === 0 && !pads) || lettersStand(recipe, skin, catalogue)
      ? undefined
      : judgedOn(recipe, skin, catalogue);
    const page = judged === undefined ? undefined : parts.devicePageJudge?.(judged);
    const refused = devicePageLabelRefusals(recipe, parts.drawing(catalogue), page);
    const row = judged === undefined ? undefined : parts.entryJudge(judged, recipe);
    // A character our faces do not draw is refused whatever the configuration.
    const judge = (label: string): string | undefined => undrawnCharactersRefusal(label) ?? row?.(label);

    for (const one of entries) {
      const activity = one.activity;
      // An entry is owned by the subscreen it sits on and named by it, so a person is sent to where it is.
      const screen = one.subscreen === undefined
        ? `activity ${activity}'s screen`
        : `activity ${activity}'s subscreen ${one.subscreen}`;
      const owner = one.subscreen === undefined ? { activity } : { activity, subscreen: one.subscreen };

      if ('subscreen' in one.item) {
        // An entry opening a subscreen is drawn by the subscreen's name.
        const why = judge(one.item.subscreen);
        if (why !== undefined) {
          refused.push({
            owner,
            code: 'not-on-this-model',
            message: `${screen} opens the subscreen ${one.item.subscreen}, whose name it cannot draw: ${why}`,
          });
        }
        continue;
      }

      if (isChannelEntry(one.item)) {
        // A channel is drawn by its label, or by the channel where it states none.
        const why = judge(channelEntryLabel(one.item));
        if (why !== undefined) {
          refused.push({
            owner,
            code: 'not-on-this-model',
            message: `${screen} tunes the channel ${one.item.channel}, whose label it cannot draw: ${why}`,
          });
        }
        continue;
      }

      if (!('device' in one.item)) {
        // A sequence is drawn by its name, whether written where it sits or one of the activity's own.
        const why = judge(one.item.sequence);
        if (why !== undefined) {
          refused.push({
            owner,
            code: 'not-on-this-model',
            message: `${screen} shows the sequence ${one.item.sequence}, whose label it cannot draw: ${why}`,
          });
        }
        continue;
      }

      const { device, command } = one.item;
      const label = activityEntryLabel(recipe, one.item);
      const why = judge(label);

      if (why !== undefined) {
        refused.push({
          owner,
          code: 'not-on-this-model',
          message: label === command
            ? `${screen} shows ${device}'s ${command}, whose label it cannot draw: ${why}`
            : `${screen} shows ${device}'s ${command} as '${label}', which it cannot draw: ${why}`,
        });
      }
    }

    return refused;

  };

  return {
    drawing: parts.drawing,
    letterRefusals,
    letterJudgement: (recipe, skin, catalogue) => {

      try {
        return letterRefusals(recipe, skin, catalogue);
      } catch (error) {
        if (!(error instanceof ResourceError)) throw error;
        return [];
      }

    },
    nameRefusal: (recipe, skin, owner, name, catalogue) => {

      // A character our faces do not draw is refused whatever the configuration, so before any is asked for.
      const undrawn = undrawnCharactersRefusal(name);
      if (undrawn !== undefined) return undrawn;

      // A document refused for its letters has no configuration to judge a name on.
      if (lettersStand(recipe, skin, catalogue)) return undefined;

      return parts.nameJudge(
        judgedOn(recipe, skin, catalogue),
        recipe,
        owner,
        name,
      );

    },
    screenLabelRefusals,
    screenLabelJudgement: (recipe, skin, catalogue) => {

      try {
        return screenLabelRefusals(recipe, skin, catalogue);
      } catch (error) {
        if (!(error instanceof ResourceError)) throw error;

        return [{
          owner: 'document',
          code: 'names-not-judged',
          severity: 'note',
          message: `no screen entry's label was judged against what a ${recipe.model.name} draws, since ${error.message}`,
        }];
      }

    },
  };

}

/**
 * **What a screen family's refusals differ by**: its judge of drawn texts, the members of `Family` the rails of what it
 * sends are judged by, and the refusals of its own that no other screen family's build makes, asked last and in order.
 */
export interface ScreenBuildParts
  extends Pick<Family, 'sends' | 'activityStart' | 'buildsSending' | 'buildsTiming'> {
  readonly judge: ScreenJudge;
  /** Each given the document, its printing and the catalogue, as every step is, `RefusalJudgement`. */
  readonly ownRefusals?: readonly RefusalJudgement[];
}

/** How a step of a screen family's refusals is asked: of the document the build reads, its printing and catalogue. */
export type RefusalJudgement = (
  recipe: Recipe,
  skin: number,
  catalogue: CatalogueSource | undefined,
) => readonly BuildRefusal[];

/**
 * **One step of what a screen family refuses before composing.** The build asks the steps in order and throws the first
 * refusal of the first step that finds one, `refuseBeforeComposing`; the check asks every step and lists every refusal,
 * `listedRefusals`. Both walk the one list a family makes with `screenRefusalSteps`, so the first refusal a build
 * throws is the first error the check lists, and neither can take a step in an order of its own: until the list was
 * made once, the build's order was written in this module and the check's in each family's `index.ts`, and they agreed
 * only as far as somebody had kept them alike, which was not the whole way: the build judged the names after the
 * letters where the check judges them first, and the favourite channels after every rail where the check lists them
 * beside the letters, `test/shared/screenrefusals.test.ts`.
 */
export interface RefusalStep {
  /**
   * Every refusal the step finds, as the build judges it: a resource the judgement needs and the codec was not supplied
   * throws, since a build cannot go on without it.
   */
  readonly refused: RefusalJudgement;
  /**
   * What the check lists of the step, where it is not `refused`: the same judgement where the codec may have been
   * supplied nothing to draw with, which a check answers with none or a note rather than failing, or none at all for a
   * step the check asks through another member of the family. Absent where the check lists `refused` as it is.
   */
  readonly listed?: RefusalJudgement;
}

/** A step's single refusal at the document, for a judgement that answers with the words of the first refusal alone. */
function atTheDocument(message: string | undefined): BuildRefusal[] {

  if (message === undefined) return [];

  return [{
    owner: 'document',
    code: 'not-on-this-model',
    message,
  }];

}

/**
 * **The steps of what a screen family refuses before composing, in the one order the build and the check share**, from
 * what the family hands over, `family`. Built once per family at module level, and handed to `refuseBeforeComposing` by
 * the family's `fromRecipe` and to `listedRefusals` by its `Family.buildRefusals`.
 *
 * **Why this order.** The names come first since the check judges them before every other refusal here, through
 * `Family.nameRefusal`, and a name with a character our faces do not draw is refused whatever else the document holds;
 * a name judged on a configuration is judged only where the document is not refused for its letters, so the letters'
 * steps that follow still stand before any judgement that needs that configuration. Then the drawn texts, each judged
 * on the one configuration the build composes onto, then the rails of what the build sends, then the family's own. The
 * favourite channels no screen family writes sit where the check always listed them, beside the count of letters: the
 * composer refuses them in the same words, `composeSetupParts`, but only once it runs, which put them after every rail
 * here in the build and before them in the check.
 */
export function screenRefusalSteps(family: ScreenBuildParts): readonly RefusalStep[] {

  const { judge, sends, activityStart } = family;

  return [
    // A device's or an activity's name the build would refuse by drawing it, before the composer meets it on whichever
    // screen draws it first. The check asks the same judgement through `Family.nameRefusal`, at each device and
    // activity, before it asks `Family.buildRefusals`, so it lists none of it here.
    {
      refused: (recipe, skin, catalogue) => atTheDocument(drawnNameRefusal(recipe, (owner, named) => judge.nameRefusal(
        recipe,
        skin,
        owner,
        named,
        catalogue,
      ))),
      listed: () => [],
    },
    // More letters beyond ASCII in the texts the screens draw than a configuration has codes for.
    { refused: (recipe, _skin, catalogue) => lettersRefusal(recipe, judge.drawing(catalogue)) },
    // Favourite channels, which no screen family's build writes.
    { refused: (recipe) => unwrittenFavourites(recipe) },
    // Two letters of the texts the screens draw that every font draws alike, before any label is judged on a
    // configuration that could not tell them apart.
    { refused: judge.letterRefusals, listed: judge.letterJudgement },
    // A label a device's own page or an activity's screen cannot draw.
    { refused: judge.screenLabelRefusals, listed: judge.screenLabelJudgement },
    // A sequence the composer would compose and its rails refuse, a pause too long or a sequence too large for the
    // action queue, by the model the queue's rail runs.
    { refused: (recipe) => sequenceRefusals(recipe, sends) },
    // A channel an activity's step tunes that the remote cannot send, or through a device whose channel tuning the
    // number sender cannot hold, before the queue's model counts what the channel sends.
    { refused: (recipe, _skin, catalogue) => channelStepRefusals(recipe, catalogue) },
    // The same rails for an activity's extra steps: a pause too long, and steps too many for the action queue
    // once the start or the leave list runs them.
    {
      refused: (recipe, _skin, catalogue) => activityStepRefusals(
        recipe,
        { sends, activityStart },
        catalogue,
      ),
    },
    // A tuning of how a command is sent the composer cannot build, or a lead in a sequence's copy would not carry.
    { refused: (recipe, _skin, catalogue) => commandSendingRefusals(recipe, catalogue, family) },
    // A device's delay or repeat count stated past what the family takes: before its power, whose
    // judgement reads the same delays.
    { refused: (recipe, _skin, catalogue) => deviceTimingRefusals(recipe, catalogue, family) },
    // A device's power the composer does not take, a device switched neither on nor off among them.
    { refused: (recipe, _skin, catalogue) => devicePowerRefusals(recipe, catalogue) },
    // An input sent every time that cannot be, one reached by stepping or by holding a key, or a device's only input,
    { refused: (recipe, _skin, catalogue) => alwaysSentInputRefusals(recipe, catalogue) },
    // Inputs that both step and state commands, one of them given a taught code over an entry that steps: the input
    // plan refuses them while the device is composed, so the check says it before the build gets there.
    { refused: (recipe, _skin, catalogue) => steppedInputRefusals(recipe, catalogue) },
    // The family's own, last.
    ...(family.ownRefusals ?? []).map((own): RefusalStep => ({ refused: own })),
  ];

}

/**
 * **Refuses what a screen family's build from a document refuses before anything is composed**, by throwing the first
 * refusal of the first of `steps` that finds one as a `ComposeError`, in the words `check` lists it with, since the
 * check walks the same steps, `listedRefusals`. `recipe` is the document the build reads, the activities that take no
 * part already left out, and `skin` the printing it lays out. Each step is asked only where every one before it found
 * nothing, since the drawn texts' judgements build a configuration to judge on.
 */
export function refuseBeforeComposing(
  recipe: Recipe,
  skin: number,
  catalogue: CatalogueSource | undefined,
  steps: readonly RefusalStep[],
): void {

  for (const step of steps) {
    const why = step.refused(recipe, skin, catalogue)[0];
    if (why !== undefined) throw new ComposeError(why.message);
  }

}

/**
 * **Every refusal of `steps`, in their order, as `check` lists them**: a family's `Family.buildRefusals`, over the steps
 * its `fromRecipe` hands to `refuseBeforeComposing`.
 */
export function listedRefusals(steps: readonly RefusalStep[]): RefusalJudgement {
  return (recipe, skin, catalogue) => steps.flatMap((step) => (step.listed ?? step.refused)(recipe, skin, catalogue));
}
