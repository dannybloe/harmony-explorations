/**
 * **The types an activity may be**, `RecipeActivity.type`: Logitech's own list, by the names their software gives
 * them, `reference/logitech/data-model/model.md`.
 *
 * **Why a module of its own, outside every family.** A document states an activity's type the same way on every
 * model, as it states a role, so the list is the document's and the reader holds a document to it, `readRecipe`.
 * Until it stood here the list was the Harmony Touch's composer's alone, which was the only build that refused a
 * type outside it: a document with a type nobody knows was taken by the toolkit, passed the check and built for one
 * remote, and was refused by the build for another. Now the reader refuses it, so no change returns such a
 * document and none opens.
 *
 * **What each family makes of a type is the family's**: the key an activity of a type is started by, the picture it
 * is drawn with, the number a Harmony Touch is told. The order here is Logitech's and is load bearing for the one
 * family that reads a type by its position, `families/harmony-touch/compose.ts`, so a name is never moved or put in
 * between.
 *
 * Generic: the list is the same for every remote, and nothing here is true of one and not another.
 */

/**
 * Every type an activity may be, in Logitech's order. An application offers a choice from this list; `Custom` is the
 * one for an activity that is none of the others. A document of any model takes every one of them; a type a model's
 * build does not make yet is listed by `recipe.check` as `not-built`, as the Harmony Touch's build lists every type
 * but `Custom`, `WatchTV`, `WatchDvd`, `ListenToMusic` and `PlayGame`.
 */
export const ACTIVITY_TYPES = [
  'NotSpecified', 'WatchTV', 'WatchDvd', 'PlayGame', 'ListenToMusic', 'Custom', 'SurfWeb', 'WatchNetflix', 'MakeVideoCall',
  'WatchAppleTV', 'WatchRoku', 'PCTV', 'SmartTV', 'WatchFireTV', 'ListenToSonos', 'WatchApp', 'ListenToSpeaker',
] as const;

/** One of `ACTIVITY_TYPES`. */
export type ActivityTypeName = (typeof ACTIVITY_TYPES)[number];

/** Whether `value` is a type an activity may be, one of `ACTIVITY_TYPES`. */
export function isActivityType(value: unknown): value is ActivityTypeName {
  return (ACTIVITY_TYPES as readonly unknown[]).includes(value);
}

/**
 * The sentence for a type no activity has, by the activity as a person names it, `activity Watch TV`: said once
 * here, so the reader, which refuses it, and the check, which lists it in a document no reader saw, use the same
 * words, and with the list in it, so a person reads what the types are and not only that this one is none.
 */
export function noSuchActivityType(activity: string, type: string): string {
  return `${activity} is of the type ${type}, which is no type an activity has: `
    + `the types are ${ACTIVITY_TYPES.join(', ')}`;
}
