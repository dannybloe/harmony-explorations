/**
 * The one place a family is chosen, of either kind, and the place a remote no family serves is refused. Nothing else in
 * the codec tests which remote a configuration is for in order to pick behaviour; it asks for the family and calls it.
 *
 * **Two questions, two routes.** By model, `familyOfModel`: a model as a recipe or FreeHarmony names it, by
 * Logitech's name and the skin where known, looked up in the model table, `packages/base/src/models.ts`, or among
 * the models a family serves that the table holds no record of, `MODELS_OUTSIDE_THE_TABLE`; the answer is a family
 * of either kind, a compiled one, `Family`, or a document one, `DocumentFamily`. By container, `familyOf`: the
 * architecture a configuration states, which is how a configuration composed onto a donor or read off a remote
 * finds its family, and which answers with a compiled family only, since a container is compiled for one
 * architecture. The model route is the one by model and not by architecture number, because the
 * Harmony Touch's firmware reports 17, the number it shares with the hubs.
 *
 * **The refusal.** `traitsOf`, `sendsOf`, `activityStartOf` and `choicesOf`, the four questions a shared composer asks,
 * refuse a configuration no family serves, through `NoFamilyError`, naming its architecture and its model, rather than
 * answering with the Harmony One's shapes and building the One's lists without a word on a configuration of the Harmony
 * 525 or 890. `familyOf` itself answers undefined for such a configuration, since readers ask it whether a family reads
 * a part at all and read Logitech's compiles of every architecture either way.
 *
 * A switch rather than a table built at load time, so the choice never depends on the order the modules happen to
 * be evaluated in.
 */
import { MODELS_BY_SKIN, modelForSkin, type Model } from '@freeharmony-sdk/base/models';
import type { Container } from '../container/gspm.ts';
import type { CatalogueSource } from '../catalogue/catalogue.ts';
import type { Recipe, RecipeSendingValue, SendingRange } from '../recipe/recipe.ts';
import { ComposeError } from '../shared/core.ts';
import { HARMONY_TOUCH_FAMILY } from './harmony-touch/family.ts';
import type { DocumentFamily } from './document.ts';
import { workedOutMaps, type FamilyMaps, type MapPlace, type ResolvedMaps } from './maps.ts';
import type { FamilySettings } from './settings.ts';
import type { ActivityStart, CommonChoices, Family, FamilyTraits, SendShape, TimingRange } from './family.ts';
import { FOUR_SLOT } from './harmony-600-650-700/index.ts';
import { NO_SCREEN_FAMILY } from './harmony-300-350/index.ts';
import { SIDE_KEYS } from './harmony-880-885/index.ts';
import { ONE } from './harmony-one/index.ts';

/** A family of either kind: `kind` tells them apart.
 */
export type AnyFamily = Family | DocumentFamily;

/**
 * A family's kind, `Family.kind` or `DocumentFamily.kind`, which every family states.
 */
export function familyKind(family: AnyFamily): 'compiled' | 'document' {
  return family.kind;
}

/**
 * Whether `buildFromRecipe` builds a document for the remotes of a family: every document family does, and a compiled
 * family does where it states how, `Family.fromRecipe`. The one place the question is answered, so the build's own
 * not built refusal, `builtFrom` in `fromrecipe.ts`, and the answer an application reads beforehand,
 * `ModelCapabilities.builds` in `capabilities.ts`, cannot come apart: both call this. It reads only what the family
 * states, so a family that gains a build answers yes the moment it states one, with no list of models to update.
 */
export function buildsFromRecipe(family: AnyFamily): boolean {
  return family.kind === 'document' || family.fromRecipe !== undefined;
}

/**
 * Whether a family's build from a recipe builds an activity's own sequences, on a screen entry and on a key: the
 * Harmony Touch's documents hold them, and a compiled family builds them where it states so, `Family.buildsSequences`.
 * The one place the question is answered, so the reader's table of who reads what, `VERSION_TWO`, and the toolkit's
 * check of a sequence on a key cannot come apart.
 */
export function buildsSequences(family: AnyFamily): boolean {
  return family.kind === 'document' || family.buildsSequences === true;
}

/**
 * Whether a family's build from a recipe builds an activity's extra steps, version 2's `RecipeActivity.start` and `end`,
 * where each is a command of a device of the document or a pause: the Harmony Touch's documents hold them, and a
 * compiled family builds them where it states so, `Family.buildsActivitySteps`, the Harmony One's and the Harmony 600,
 * 650 and 700's. A step running a sequence or tuning a channel is another question, which `VERSION_TWO` answers per
 * step. The one place the question is answered, so the
 * reader's table of who reads what and the shared composer cannot come apart.
 */
export function buildsActivitySteps(family: AnyFamily): boolean {
  return family.kind === 'document' || family.buildsActivitySteps === true;
}

/**
 * **Whether a family's build reads a device's channel tuning**, version 2's `RecipeDevice.channelTuning`: every
 * document family's, the Harmony Touch's writing it into the device's record, and a compiled family's where it states
 * how it writes a number sender, `Family.numberSender`, the Harmony One's and the Harmony 600, 650 and 700's, which put
 * it in the record a channel is sent through. The one place the question is answered, so the reader's table and the
 * shared composer cannot come apart.
 */
export function buildsChannelTuning(family: AnyFamily): boolean {
  return family.kind === 'document' || family.numberSender !== undefined;
}

/**
 * **Whether a family's build tunes a channel as an activity's extra step**, version 2's `RecipeChannelStep`: every
 * document family's, and a compiled family's where it builds the extra steps and a number sender both,
 * `buildsActivitySteps` and `buildsChannelTuning`. The one place the question is answered, as the one above.
 */
export function buildsChannelSteps(family: AnyFamily): boolean {
  return buildsActivitySteps(family) && buildsChannelTuning(family);
}

/**
 * Whether a family's build from a recipe builds a device's favourite channels, `Recipe.favourites`: a family's where it
 * states so, `Family.buildsFavourites` for a compiled family, the Harmony 300 and 350's, and
 * `DocumentFamily.buildsFavourites` for a document family, the Harmony Touch's, whose build writes them into its three
 * favourites documents. The one place the question is answered, which the toolkit's change of them and the reader's
 * table of who reads a favourite's name ask.
 */
export function buildsFavourites(family: AnyFamily): boolean {
  return family.buildsFavourites === true;
}

/**
 * Whether a family's build from a recipe draws an activity's own icon, `RecipeActivity.icon`: a family's where it
 * states so, `Family.buildsActivityIcons` for a compiled family, the Harmony One's, and
 * `DocumentFamily.buildsActivityIcons` for a document family, the Harmony Touch's. The one place the question is
 * answered, which the reader's table of who reads an activity's icon asks.
 */
export function buildsActivityIcons(family: AnyFamily): boolean {
  return family.buildsActivityIcons === true;
}

/**
 * Whether a family's build from a recipe builds a command's code held as pulses, version 2's `RecipeLearnedCode`: every
 * document family's, the Harmony Touch's writing the first run as a raw code, and a compiled family's where it states
 * so, `Family.buildsLearnedCodes`. The one place the question is answered, so the reader's table of who reads what,
 * `VERSION_TWO`, and every build's guard over it cannot come apart.
 */
export function buildsLearnedCodes(family: AnyFamily): boolean {
  return family.kind === 'document' || family.buildsLearnedCodes === true;
}

/**
 * Whether a family's build from a recipe switches a device as a person states its power, version 2's
 * `RecipeDevice.power` but for `alwaysOn`: a compiled family's where it states so, `Family.buildsStatedPower`, the
 * Harmony One's and the Harmony 600, 650 and 700's. No document family's yet: the Harmony Touch's build reads the
 * catalogue's power. The one place the question is answered, so the reader's table of who reads what, `VERSION_TWO`, and
 * the shared composer cannot come apart.
 */
export function buildsStatedPower(family: AnyFamily): boolean {
  return family.kind === 'compiled' && family.buildsStatedPower === true;
}

/**
 * **Whether a family's build from a recipe keeps a device a document states always on**, version 2's
 * `RecipeDevice.power.alwaysOn`: every document family's, the Harmony Touch's leaving it on at Off, and a compiled
 * family's where it states so, `Family.buildsAlwaysOn`, the Harmony One's and the Harmony 600, 650 and 700's. The one
 * place the question is answered, so the reader's table of who reads what and the builds cannot come apart.
 */
export function buildsAlwaysOn(family: AnyFamily): boolean {
  return family.kind === 'document' || family.buildsAlwaysOn === true;
}

/**
 * Whether a family's build from a recipe moves a device between its inputs as a person states them, version 2's
 * `RecipeDevice.inputs`: a compiled family's where it states so, `Family.buildsStatedInputs`, as `buildsStatedPower`.
 */
export function buildsStatedInputs(family: AnyFamily): boolean {
  return family.kind === 'compiled' && family.buildsStatedInputs === true;
}

/**
 * **Whether a family's build from a recipe sends a device's input every time an activity puts it on one**, version 2's
 * `RecipeDevice.alwaysSendInput`: a compiled family's where it states so, `Family.buildsAlwaysSentInput`, the Harmony
 * One's, the Harmony 600, 650 and 700's and the Harmony 300 and 350's, and every document family's, the Harmony Touch's
 * forcing each state an input sets before setting it, `compose/alwayssend.ts`. The one place the question is answered,
 * so the reader's table of who reads what and the builds cannot come apart.
 */
export function buildsAlwaysSentInput(family: AnyFamily): boolean {
  return family.kind === 'document' || family.buildsAlwaysSentInput === true;
}

/**
 * **Whether a family's build from a recipe leaves out a command a document takes away**, version 2's
 * `RecipeCommand.removed`: a compiled family's where it states so, `Family.buildsRemovedCommands`, the Harmony One's and
 * the Harmony 600, 650 and 700's. No document family's yet: the Harmony Touch's build writes every command of the
 * definition. The one place the question is answered, so the reader's table of who reads what, `VERSION_TWO`, and the
 * shared composer cannot come apart.
 */
export function buildsRemovedCommands(family: AnyFamily): boolean {
  return family.kind === 'compiled' && family.buildsRemovedCommands === true;
}

/**
 * **Whether a compiled family's build switches an activity's devices on in the order a document states**, version 2's
 * `RecipeActivity.powerOrder`, `Family.buildsPowerOrder`, the Harmony One's and the Harmony 600, 650 and 700's. The
 * Harmony Touch's build reads it as a document family's, which `VERSION_TWO` says by kind. The one place the question is
 * answered, so the reader's table and the shared activity composer cannot come apart.
 */
export function buildsPowerOrder(family: AnyFamily): boolean {
  return family.kind === 'compiled' && family.buildsPowerOrder === true;
}

/**
 * Whether a family's build from a recipe drives a device by the states a person states, version 2's
 * `RecipeDevice.states`, each whole over the catalogue's state of its name, `statesOver`: a compiled family's where it
 * builds a person's inputs, `buildsStatedInputs`, since the one input plan composes both, and every document family's,
 * the Harmony Touch's writing each state into the device's record as the catalogue's are written.
 */
export function buildsStatedStates(family: AnyFamily): boolean {
  return family.kind === 'document' || buildsStatedInputs(family);
}

/**
 * **How far a family's build from a recipe takes one member of a device's timing a person states**, version 2's
 * `RecipeDevice.timing`, or undefined where it writes none: a compiled family's where it states the member,
 * `Family.buildsTiming`. A document family's are its own, the Harmony Touch's five members, `VERSION_TWO`. The one
 * place the question is answered for a compiled family, so the reader's table of who reads what, the check of a
 * stated value and the takeover that states one cannot come apart.
 */
export function timingBuilt(family: AnyFamily, member: string): TimingRange | undefined {

  if (family.kind !== 'compiled' || family.buildsTiming === undefined) return undefined;

  const built: Readonly<Record<string, TimingRange | undefined>> = family.buildsTiming;

  return Object.hasOwn(built, member) ? built[member] : undefined;

}

/**
 * Whether a family's build from a recipe builds a device's own screen as a person states it, version 2's
 * `RecipeDevice.screen`, each entry a command of the device itself: the Harmony Touch's documents hold it, and a
 * compiled family builds it where it states so, `Family.buildsDeviceScreens`, the Harmony One's and the Harmony 600, 650
 * and 700's. An entry sending another device's command is another question, which `VERSION_TWO` answers per entry. The
 * one place the question is answered, so the reader's table of who reads what and the shared composer cannot come
 * apart.
 */
export function buildsDeviceScreens(family: AnyFamily): boolean {
  return family.kind === 'document' || family.buildsDeviceScreens === true;
}

/**
 * Whether a family's build from a recipe builds a subscreen on a device's or an activity's screen, version
 * 2's `RecipeDevice.subscreens` and `RecipeActivity.subscreens`: a compiled family where it states so, `Family.buildsSubscreens`,
 * the Harmony 600, 650 and 700's. No document family: the Harmony Touch's engine was not read to take one. The one
 * place the question is answered, so the reader's table of who reads what and the composers cannot come apart.
 */
export function buildsSubscreens(family: AnyFamily): boolean {
  return family.kind === 'compiled' && family.buildsSubscreens === true;
}

/**
 * Whether a family's build from a recipe draws a subscreen in a colour of its own, `RecipeSubscreen.colour`: a compiled
 * family where it states so, `Family.buildsSubscreenColours`, and no other.
 */
export function buildsSubscreenColours(family: AnyFamily): boolean {
  return family.kind === 'compiled' && family.buildsSubscreenColours === true;
}

/**
 * Whether a family's build from a recipe draws an activity's screen entry under a label of the person's own, version 2's
 * `RecipeScreenCommand.label`: the Harmony Touch's documents hold it, and a compiled family draws it where it states so,
 * `Family.buildsActivityScreenLabels`, the Harmony One's and the Harmony 600, 650 and 700's. The one place the question is
 * answered, so the reader's table of who reads what and the shared composer cannot come apart.
 */
export function buildsActivityScreenLabels(family: AnyFamily): boolean {
  return family.kind === 'document' || family.buildsActivityScreenLabels === true;
}

/**
 * Whether a family's build from a recipe puts an activity on the activity key a document states for it, version 2's
 * `RecipeActivity.activityKey`: a compiled family's whose remotes have activity keys a composer knows,
 * `Family.activityKeyEditor`, since the shared composer that builds an activity puts it on the key through that editor
 * and nothing else does. The Harmony 600, 650, 665 and 700's. No document family's, the Harmony Touch having no activity
 * keys. The one place the question is answered, so the reader's table of who reads what and the toolkit's change cannot
 * come apart.
 */
export function buildsActivityKeys(family: AnyFamily): boolean {
  return family.kind === 'compiled' && family.activityKeyEditor !== undefined;
}

/**
 * Whether a family's build from a recipe draws a screen entry showing an icon, or nothing, in place of its text,
 * version 2's `RecipeScreenCommand.icon` and `blank`: a compiled family's where it states so,
 * `Family.buildsScreenIcons`, the Harmony One's, and no document family's, since a Harmony Touch's screens are its
 * documents' matter. The one place the question is answered, so the reader's table of who reads what and every build's
 * guard over it cannot come apart.
 */
export function buildsScreenIcons(family: AnyFamily): boolean {
  return family.kind === 'compiled' && family.buildsScreenIcons === true;
}

/**
 * Whether a family's build from a recipe draws a colour circle behind a screen entry, version 2's
 * `RecipeScreenCommand.circle`: a compiled family's where it states so, `Family.buildsScreenCircles`, the Harmony One's,
 * and no document family's, as `buildsScreenIcons`.
 */
export function buildsScreenCircles(family: AnyFamily): boolean {
  return family.kind === 'compiled' && family.buildsScreenCircles === true;
}

/**
 * Whether a family's build from a recipe draws a button in a colour of its own, an activity's or a device's row or a
 * screen entry's box: a compiled family's where it states so, `Family.buildsButtonColours`, the Harmony One's, and no
 * document family's, as `buildsScreenCircles`.
 */
export function buildsButtonColours(family: AnyFamily): boolean {
  return family.kind === 'compiled' && family.buildsButtonColours === true;
}

/**
 * Whether a family's build from a recipe builds `value` of a person's tuning of how one command is sent, version 2's
 * `RecipeSending`: a family's where it states the value, `Family.buildsSending` for a compiled family and
 * `DocumentFamily.buildsSending` for a document family, the Harmony Touch's stating a hold alone, which its build writes
 * on the steps of a device's own lists. The one place the question is answered, so the reader's table of who reads
 * what, `VERSION_TWO`, and every build's guard over it cannot come apart.
 */
export function buildsSending(family: AnyFamily, value: RecipeSendingValue): boolean {
  return (family.buildsSending ?? []).includes(value);
}

/**
 * **How far `value` of a person's tuning may go on a family's remotes**, or undefined where the family's build does not
 * take the value at all, which is another answer, not built. The family's own range where it states one,
 * `sendingRanges`, and otherwise the reader's floor with no ceiling: a count from 1, a time from 0. The one place the
 * question is answered, so a change of a document and what an application is told beforehand cannot come apart.
 */
export function sendingRange(family: AnyFamily, value: RecipeSendingValue): SendingRange | undefined {

  if (!buildsSending(family, value)) return undefined;

  return family.sendingRanges?.[value] ?? { least: value === 'copies' ? 1 : 0 };

}

/**
 * What the registry refuses with: a model or a configuration no family serves. A `ComposeError`, since what asks
 * is a composer and every caller that already meets a composer's refusal meets this one the same way.
 */
export class NoFamilyError extends ComposeError {}

/**
 * The family of the remotes of an architecture, or undefined for one no family serves yet, for the container route:
 * the compiled families alone, since an architecture a container states is a compiled one. The Harmony 300 and
 * 350's family serves architecture 16 and the Harmony 880 and 885's architecture 8, each composing what it states
 * and refusing the rest.
 */
export function familyOfArchitecture(architecture: number | undefined): Family | undefined {
  switch (architecture) {
    case 8: return SIDE_KEYS;
    case 12: return ONE;
    case 14: return FOUR_SLOT;
    case 16: return NO_SCREEN_FAMILY;
    default: return undefined;
  }
}

/**
 * The family a configuration's remote is in, by the architecture the container states, or undefined where no family
 * serves it. The container route: a container is compiled for one architecture, so the answer is a compiled family.
 * A reader asks this to learn whether a family reads a part; a builder asks the four questions below, which refuse.
 */
export function familyOf(c: Container): Family | undefined {
  return familyOfArchitecture(c.architecture);
}

// ---------------------------------------------------------------------------------------------------
// By model
// ---------------------------------------------------------------------------------------------------

/** A model as it is asked about: Logitech's name, "Harmony 650", and the skin where known.
 *
 * @privateRemarks
 * FreeHarmony's `RemoteModel`.
 */
export interface ModelNamed {
  readonly name: string;
  readonly skin?: number;
}

/** Logitech's name for a model record: "Harmony 650" for the record called "650". */
export function modelName(model: Model): string {
  return `Harmony ${model.name}`;
}

/**
 * The models a family serves that the model table holds no record of, by Logitech's name and their skin. The table
 * keeps out a model whose capability fields nothing has read, `SKINS_WITHOUT_A_MODEL_RECORD`, and the Harmony Touch is
 * not in it, so the Touch is chosen here: skin 99, the remote's own, read off its `/sys/sysinfo` and its `bcdDevice`,
 * `reference/remotes/harmony-touch/README.md`. Not by product id: `0xc12b` is the Harmony Ultimate's too.
 *
 * **The Harmony 300 and 350 are here too**, skins 79 and 104, which the table holds no record of: the no screen family
 * serves their architecture and builds a configuration from a setup with its own builder, `buildNoScreenSetup`, so
 * choosing them by model answers that family, and `recipeTarget` refuses them as a recipe target, naming that builder.
 */
const MODELS_OUTSIDE_THE_TABLE: readonly { readonly name: string; readonly skin: number; readonly family: () => AnyFamily }[] = [
  { name: 'Harmony Touch', skin: 99, family: () => HARMONY_TOUCH_FAMILY },
  { name: 'Harmony 300', skin: 79, family: () => NO_SCREEN_FAMILY },
  { name: 'Harmony 350', skin: 104, family: () => NO_SCREEN_FAMILY },
];

/**
 * **Logitech's name for the model a skin names, as `chooseByModel` takes it with that skin**: the model table's,
 * "Harmony 650 EMEA" for 74, or that of a model `MODELS_OUTSIDE_THE_TABLE` names, "Harmony 300" for 79 and "Harmony
 * Touch" for 99; undefined for a skin neither holds.
 *
 * @privateRemarks
 * Read off the two tables `chooseByModel` reads and no third, so the name it gives is the one the registry accepts
 * beside that skin. The model table's records come first, as they do there.
 */
export function nameOfSkin(skin: number): string | undefined {

  const record = MODELS_BY_SKIN[skin];
  if (record !== undefined) return modelName(record);

  return MODELS_OUTSIDE_THE_TABLE.find((one) => one.skin === skin)?.name;

}

/** Every skin the registry knows a model by, the model table's and those outside it, in number order. */
export function skinsOfTheRegistry(): readonly number[] {

  const skins = [
    ...Object.keys(MODELS_BY_SKIN).map(Number),
    ...MODELS_OUTSIDE_THE_TABLE.map((one) => one.skin),
  ];

  return [...new Set(skins)].sort((a, b) => a - b);

}

/** What choosing by model found: the skin, the model table's record where it has one, and the family. */
export interface ModelChoice {
  readonly skin: number;
  /** The model table's record, or undefined for a model `MODELS_OUTSIDE_THE_TABLE` names. */
  readonly model: Model | undefined;
  readonly family: AnyFamily;
}

/**
 * The model asked about and the family that builds for it, either kind, by its skin where given and by its name
 * otherwise. **Refuses**, through `NoFamilyError` and naming the model: a skin no model has, a name no model has, a
 * name and a skin that disagree, a name two skins share and no skin given, and a model whose architecture no family
 * serves.
 */
export function chooseByModel(asked: ModelNamed): ModelChoice {
  const { name, skin } = asked;
  const outside = MODELS_OUTSIDE_THE_TABLE.filter((one) => (skin === undefined ? one.name === name : one.skin === skin));
  if (outside.length === 1) {
    const [one] = outside as [typeof outside[number]];
    if (one.name !== name) throw new NoFamilyError(`skin ${one.skin} is the ${one.name}, not the ${name}`);
    return { skin: one.skin, model: undefined, family: one.family() };
  }
  let chosen: [number, Model];
  if (skin !== undefined) {
    const model = MODELS_BY_SKIN[skin];
    if (model === undefined) throw new NoFamilyError(`no model has skin ${skin}`);
    if (modelName(model) !== name) throw new NoFamilyError(`skin ${skin} is the ${modelName(model)}, not the ${name}`);
    chosen = [skin, model];
  } else {
    const named = Object.entries(MODELS_BY_SKIN).filter(([, model]) => modelName(model) === name);
    if (named.length === 0) throw new NoFamilyError(`no model is called ${name}`);
    if (named.length > 1) throw new NoFamilyError(`${name} is skins ${named.map(([one]) => one).join(' and ')}: name the skin`);
    const [only] = named as [[string, Model]];
    chosen = [Number(only[0]), only[1]];
  }
  const family = familyOfArchitecture(chosen[1].architecture);
  if (family === undefined) {
    throw new NoFamilyError(`nothing here builds a configuration for the ${name}: no family serves arch ${chosen[1].architecture}`);
  }
  return { skin: chosen[0], model: chosen[1], family };
}

/** The family that builds for a model, either kind, or a refusal naming the model, `chooseByModel`. */
export function familyOfModel(asked: ModelNamed): AnyFamily {
  return chooseByModel(asked).family;
}

/** A model's maps and the skin its places are asked for, `mapsOfModel`. */
export interface ModelMaps {
  readonly skin: number;
  readonly maps: FamilyMaps;
}

/**
 * The maps of the family that builds for a model, either kind of family alike, with the model's skin,
 * which is what the family's places are asked by; undefined where the family states no maps yet, and refused as
 * `chooseByModel` refuses a model no family serves. Asked by model and never by a family's kind, so a caller holds one
 * interface for every remote.
 */
export function mapsOfModel(asked: ModelNamed): ModelMaps | undefined {
  const { family, skin } = chooseByModel(asked);
  return family.maps === undefined ? undefined : { skin, maps: family.maps };
}

/**
 * A model's places and what its family works out for a document's keys, for a family whose builder states them and
 * that carries no maps, `builtKeysOfModel`: the same two answers `ModelMaps` gives through `places` and `workedOutMaps`.
 */
export interface ModelBuiltKeys {
  readonly skin: number;
  readonly places: readonly MapPlace[];
  /**
   * Every owner of `document`, a document of this model, with what the family works out for each key, `catalogue`
   * serving its definitions, `RecipeKeyBuilder.workedOut`.
   */
  workedOut(document: Recipe, catalogue: CatalogueSource): ResolvedMaps;
}

/**
 * **The keys of a model whose family carries no maps but whose builder answers them**: the places of the
 * model's skin and what the builder works out, `RecipeKeyBuilder.places` and `workedOut`, the Harmony 300's and 350's,
 * whose keys are read off a build. Undefined where the family carries maps, `mapsOfModel` being the answer there, where
 * its builder states neither, and where it names no place on the model's skin; refused as `chooseByModel` refuses a
 * model no family serves. Asked by model, as `mapsOfModel` is.
 */
export function builtKeysOfModel(asked: ModelNamed): ModelBuiltKeys | undefined {

  const { family, skin } = chooseByModel(asked);
  if (family.maps !== undefined || family.kind !== 'compiled') return undefined;

  const builder = family.recipeKeys;
  const places = builder?.places?.(skin);
  const workedOut = builder?.workedOut;
  if (places === undefined || workedOut === undefined) return undefined;

  return {
    skin,
    places,
    workedOut: (document, catalogue) => workedOut(document, skin, catalogue),
  };

}

/**
 * **How a model's keys are worked out, by either route**: its family's maps, `workedOutMaps`, or its builder's build,
 * `builtKeysOfModel`, each with the model's places. What the toolkit writes into a document when a device is added, an
 * activity made or an owner's keys reset, and what a build and the questions hold the document's maps against.
 * Undefined for a model whose family works out no key, and refused as `chooseByModel` refuses a model no family serves.
 */
export function keyRulesOfModel(asked: ModelNamed): ModelBuiltKeys | undefined {

  const found = mapsOfModel(asked);
  if (found === undefined) return builtKeysOfModel(asked);

  const { skin, maps } = found;

  return {
    skin,
    places: maps.places(skin),
    workedOut: (document, catalogue) => workedOutMaps(maps, skin, document, catalogue),
  };

}

/**
 * The settings a document of a model may state, `settings.ts`, either kind of family alike: undefined where the
 * family's build reads none from a document, and refused as `chooseByModel` refuses a model no family serves.
 */
export function settingsOfModel(asked: ModelNamed): FamilySettings | undefined {
  return chooseByModel(asked).family.settings;
}

// ---------------------------------------------------------------------------------------------------
// The four questions a shared composer asks, which refuse
// ---------------------------------------------------------------------------------------------------

/** The configuration's model as a refusal names it, by the skin its architecture record states. */
function modelOfContainer(c: Container): string {
  const skin = c.versionWord === undefined ? undefined : c.versionWord & 0xff;
  if (skin === undefined) return 'a skin it does not state';
  const model = modelForSkin(skin);
  return model === undefined ? `skin ${skin}, which the model table holds no record of` : `skin ${skin}, the ${modelName(model)}`;
}

/** The configuration's family, or the refusal every question below gives where none serves it. */
function servingFamily(c: Container, question: string): Family {
  const family = familyOf(c);
  if (family === undefined) {
    throw new NoFamilyError(`no family serves arch ${c.architecture}, ${modelOfContainer(c)}, so ${question} has no answer for it`);
  }
  return family;
}

/** The traits a shared composer asks about, of the configuration's family; refused where no family serves it. */
export function traitsOf(c: Container): FamilyTraits {
  return servingFamily(c, 'how its action lists are shaped').traits;
}

/**
 * How a configuration's commands are sent, its family's; refused where no family serves it. Read at the call and not
 * held in a constant, so the order the families' modules are evaluated in never leaves it unset.
 */
export function sendsOf(c: Container): SendShape {
  return servingFamily(c, 'how its commands are sent').sends;
}

/** The shape of an activity's start, its family's; refused where no family serves it. */
export function activityStartOf(c: Container): ActivityStart {
  return servingFamily(c, 'how its activities start').activityStart;
}

/** The choices a shared composer asks about, of the configuration's family; refused where no family serves it. */
export function choicesOf(c: Container): CommonChoices {
  return servingFamily(c, 'what its family chooses').choices;
}
