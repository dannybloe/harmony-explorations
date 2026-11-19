/**
 * **A regional printing is built as its twin's layout**, the one rule every compiled family with two printings of a
 * remote follows: a configuration stating a skin the family does not lay out itself is laid out as that skin's
 * regional twin, `regionalTwin` in the model table, where the family lays the twin out, and then states its own number,
 * `withStatedSkin` in `assembly/frame.ts`. So a document of the European Harmony One, skin 59, builds the bytes of a
 * Harmony One of skin 54 with 59 stated, and the European Harmony 700, skin 69, those of the 700 of skin 66.
 *
 * **Why the twin's layout and not a layout of its own.** Two printings of one remote run one firmware image and differ
 * in the words printed on the keys, `reference/remotes/README.md`. Which layout a family's builders lay out is a set of
 * skins each family states, the skins they were measured on, and the twin needs no measurement of its own to take one:
 * the builders' tables are keyed by those skins, and a twin's number in them would be a copy of its twin's row.
 *
 * **What it rests on, and what it does not.** That a remote of one printing runs a configuration stating the other was
 * measured on the Harmony 600, whose firmware reports 71 and which ran configurations stating 73, Logitech's and ours,
 * and ours stating 71. No remote of skin 59 or 69 has been read, nor a compile of skin 69, so a configuration stating either is not
 * known to run on any remote; a configuration of ours states the number the remote it is written to reports, decision
 * 23, which on every Harmony One read is 54.
 *
 * Generic: it names no remote, and asks each family's own set.
 */
import { modelForSkin, regionalTwin } from '@freeharmony-sdk/base/models';
import { modelName } from '../families/registry.ts';
import type { Recipe } from '../recipe/recipe.ts';

/**
 * The skin a family whose builders lay out the skins of `laidOut` builds a configuration stating `skin` as: `skin`
 * itself where the family lays it out, its regional twin where the family lays that out instead, and `skin` again
 * otherwise, so that the family's own refusal of a skin it does not build is the one a caller meets.
 */
export function laidOutAs(skin: number, laidOut: ReadonlySet<number>): number {

  if (laidOut.has(skin)) return skin;

  const twin = regionalTwin(skin);

  return twin !== undefined && laidOut.has(twin) ? twin : skin;

}

/**
 * `recipe` as a recipe for the model of `skin`, the printing a family lays the configuration out as, `laidOutAs`: its
 * model named by the model table, everything else as it is. What a family's builders are handed for a printing laid out
 * as its twin's, since the assembly and the composer hold the recipe's model to the skin of the configuration they
 * build on, and read it otherwise only to name it in a refusal. For the printing the recipe names already this is the
 * model it names; `recipe` itself for a skin the model table holds no record of.
 */
export function asLaidOut(recipe: Recipe, skin: number): Recipe {

  const record = modelForSkin(skin);
  if (record === undefined) return recipe;

  return {
    ...recipe,
    model: { name: modelName(record), skin },
  };

}
