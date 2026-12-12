/**
 * **One build from a recipe, for every remote the libraries serve**: a recipe goes in, the JSON an application hands
 * over with everything a remote is to hold, and what comes out is what is sent to that remote. It sits beside the
 * registry, in `families/`, since choosing a family and naming each kind's result is that folder's work and not a
 * shared module's, `generic.test.ts`. The application does not have to know which family builds for which model, nor
 * the four routes each family took before: the registry chooses by the recipe's model, `chooseByModel`, and the family
 * builds.
 *
 * **From nothing only.** No compile of Logitech's goes in, so the same recipe, sources and stamp give the same bytes,
 * which is what the committed references are held to. A build composed onto one of their compiles stays
 * its family's own function, for the tests that hold our composers to theirs.
 *
 * **Two kinds of result**, as there are two kinds of family. A compiled family's is the one configuration a remote is
 * written with, which `writeConfiguration` or the file write on `@freeharmony-sdk/remote/write` takes; a document
 * family's, the Harmony Touch's, is the documents and the pictures a sync delivers, which `answerTouchSync` takes.
 * Sending stays there, behind its rails.
 *
 * **What the families read of a recipe that others do not**: the Harmony 300 and 350 a device key per device,
 * `RecipeDevice.key`, and the Harmony Touch the fields of version 2 its documents are made from, and the
 * keys a person chose, through its family's `readSetup` and `build`, which also take the account's own identifiers from
 * the sources, since those come off the remote and never sit in a recipe. A Touch's document of the earlier form, with
 * a block of its own, is refused by the reader, naming the converter.
 *
 * **What the family does not read is refused before anything is built**: a field of the recipe's version 2 that the
 * build of the model's kind of family does not read stops the build as a function not built does,
 * `refuseUnbuiltFields` over `VERSION_TWO`, which says per part which kind of family reads it. Refused
 * rather than left out, since a configuration built without a person's timing or power order is one the remote accepts
 * and that does something else than the document says. Here first, before any source is asked for, and again by every
 * route below it, each family's `fromRecipe`, the composers of a setup and the Harmony Touch's builder, since this
 * repository's scripts and an application through a family's own entries reach those without passing here.
 */
import { modelForSkin, regionalTwin } from '@freeharmony-sdk/base/models';
import { outgrownRoom } from '../assembly/frame.ts';
import { withOurRecord } from '../assembly/ourrecord.ts';
import { ArchiveError } from '../catalogue/archive.ts';
import { carriedCatalogue, carriedClash, carriedClashMessage } from '../catalogue/carried.ts';
import type { CatalogueSource } from '../catalogue/catalogue.ts';
import { parse } from '../container/gspm.ts';
import { encodeOurRecord, ourRecord, OurRecordError, type OurRecord } from '../container/ourrecord.ts';
import { recordContentOf } from '../recipe/record.ts';
import { ComposeError } from '../shared/core.ts';
import { collectingCutNames, type CutName, type CutNamePlace, type NotedCut } from '../shared/cutnames.ts';
import { collectingUntranslated, type Untranslated } from '../shared/language.ts';
import {
  BuildStopsAnswer, readRecipe, RecipeError, refuseUnbuiltFields, statedKeys, takingPart, type LeftOutActivity, type LeftOutReason, type Recipe,
} from '../recipe/recipe.ts';
import { keepingGlyphFacts } from '../screens/text.ts';
import { notBuilt } from '../support/contract.ts';
import { resource } from '../support/resources.ts';
import type { SyncDocuments } from './harmony-touch/documents.ts';
import type { OwnPicture } from './harmony-touch/favourites.ts';
import type { TouchAccount } from './harmony-touch/fromnothing.ts';
import { keysOverLayout, type ResolvedMaps } from './maps.ts';
import { buildsFromRecipe, chooseByModel, keyRulesOfModel, NoFamilyError, type ModelBuiltKeys, type ModelChoice } from './registry.ts';

/**
 * The catalogue of a document that carries no device and was given no archive: it holds nothing, and a device asked of
 * it is refused, as a carried catalogue refuses one it does not hold. Its keys are worked out over no device.
 */
const NO_DEFINITIONS: CatalogueSource = {
  protocols: () => [],
  device: () => { throw new RecipeError('the document carries no definition, and no archive was given'); },
  commands: () => { throw new RecipeError('the document carries no definition, and no archive was given'); },
  driving: () => { throw new RecipeError('the document carries no definition, and no archive was given'); },
};

/**
 * The Harmony Touch's account, the identifiers its documents carry, which an application reads off the remote and
 * hands to the build as `BuildSources.account`; exported beside the sources, so an application holding one names its
 * type rather than the option's.
 */
export type { TouchAccount };

/**
 * An activity a build left out and why, switched off, or with no device, exported beside what a build
 * gives.
 */
export type { LeftOutActivity, LeftOutReason };

/**
 * A device's or an activity's name a build cut short with `..` and where, exported beside what a build gives.
 */
export type { CutName, CutNamePlace };

/** A remote's own word a build drew in English for want of a translation, exported beside what a build gives. */
export type { Untranslated };

/** What a build takes besides the recipe. */
export interface BuildSources {
  /** When it is built, `YYYY-MM-DDTHH:MM:SS`: every stamp and clock record a configuration holds is taken from it. */
  readonly builtAt: string;
  /**
   * The catalogue the codes of a device the recipe names and does not carry come from: `archiveAt` of a checkout on
   * Node. A device the recipe carries, `RecipeDevice.definition`, is served from the recipe first.
   */
  readonly archive?: CatalogueSource;
  /** The Harmony Touch's account: the identifiers its documents carry, read off the remote and never in a recipe. */
  readonly account?: TouchAccount;
  /**
   * **Whether the configuration carries our record**, true where not given: the FHSDK's version, the document's id and
   * checksum, and its devices' and activities' names with the catalogue devices and types it states, in base slot 0, so
   * that an application reading the configuration back off a remote finds the document it keeps, `matchRecord`, or
   * starts a takeover from what the record names, `beginTakeover`; never the document itself. False leaves it out, for
   * a build compared with a file that was written before the record existed, or for a model none of whose firmware
   * builds is read for it, which a build otherwise refuses as not built. A Harmony Touch's documents carry no record of
   * ours either way: its form has no place the libraries may write one to.
   */
  readonly record?: boolean;
  /**
   * **Whether every activity carries Help, pressed and let go**, true where not given: on a model whose family builds
   * it, the Harmony 600, 650, 665 and 700, the remote's own help screens for the activity, built from its start, and
   * Off's Help, the help with no activity running, asking after each device All Off switches off. False leaves both
   * out, for a build compared with a file that was written before builds made them. **On the Harmony One** it is each
   * activity's own help, the attempt that sends its start again and a question per device it switches on and per input
   * it sets, in the power off help's engine and chrome, built by default as on the other four since a build with it
   * ran on a Harmony One; false leaves it out, for a build compared with a file written before builds made it. A model
   * whose family builds no help is built the same either way.
   */
  readonly activityHelp?: boolean;
  /**
   * **Whether the remote's own delay fixing is built**, true where not given: on the Harmony 600, 650, 665 and 700, the
   * menu Help held opens, which changes a device's two delays on the remote, the records that save them in the remote's
   * own store, and the restore that reads every saved delay back at start, so a delay changed on the remote wins there.
   * False leaves them out, as does `activityHelp` false, for a build compared with a file written before builds made
   * them. A model whose family builds none is built the same either way.
   */
  readonly delayFixing?: boolean;
  /**
   * **Whether All Off offers to fix a delay**, true where not given: on the Harmony 600, 650, 665 and 700, a Yes in
   * Help counts, per device, the commands that needed sending again, and once a device's count is high enough All Off,
   * pressed while an activity runs, offers "Fix it now", which opens that device's delay screen of the delay fixing menu.
   * False leaves the counters and the offer out, as do `activityHelp` and `delayFixing` false, for a build compared
   * with a file written before builds made them. A model whose family builds none is built the same either way.
   */
  readonly fixOffer?: boolean;
  /**
   * **The skin the configuration states**, the number the remote it is written to reports where that is known: the
   * document's own, or the other printing of the same remote, `regionalTwin` in the model table, which is built as the
   * document's model is and states the number given. The document's own where not given. A skin that is neither is
   * refused, since a configuration stating it would be another model's.
   *
   * @privateRemarks
   * A configuration of ours states the number the remote reports, so a sync gives the remote's here.
   */
  readonly skin?: number;
}

/**
 * What a build gives: the configuration of a compiled family, or a document family's documents and pictures; and on
 * both, **the activities the build left out and why**, in the document's order, empty where every activity
 * takes part: each one the document switches off, and each one that uses no device, which is left out the same
 * way on every model. Said here because the bytes or documents built cannot say it: an activity left out is simply not
 * in them, and a person who switched one off and forgot, or removed its last device, would otherwise see it vanish
 * unexplained.
 *
 * **And the names the build cut short**, `cutNames`, for the same reason: a device's or an activity's name too wide
 * for a place on the remote's screen is drawn as the longest start of it that fits with `..` after it, and the
 * document keeps the whole name, so the person sees on the remote what the document does not say. One entry per name
 * and place, in the order the build drew them; empty where every name is drawn whole, and always on a model whose
 * screens the build does not draw, the Harmony 300 and 350 and the Harmony Touch.
 *
 * **And the remote's own words it drew in English for want of a translation**, `untranslated`: a build draws the
 * words that are no name a person gave, its menus' titles and its keys' words, in the language the document states,
 * from the family's file of that language, and a word that file lacks in English, each named once by its family,
 * language and key, `shared/language.ts`. Empty for a document in English, the one language every family's words are
 * complete in, and always on a model whose screens the build does not draw.
 */
export type Built =
  | {
    readonly kind: 'configuration'; readonly model: string; readonly skin: number; readonly bytes: Uint8Array;
    readonly leftOut: readonly LeftOutActivity[];
    readonly cutNames: readonly CutName[];
    readonly untranslated: readonly Untranslated[];
    /**
     * Our record as the configuration carries it, read back off the bytes built: what it names the document by, its
     * devices and activities, the FHSDK's version and the record's size. Absent where `BuildSources.record` left it out.
     */
    readonly record?: OurRecord;
  }
  | {
    readonly kind: 'documents'; readonly model: string; readonly skin: number;
    readonly documents: SyncDocuments; readonly pictures: readonly OwnPicture[];
    readonly leftOut: readonly LeftOutActivity[];
    readonly cutNames: readonly CutName[];
    readonly untranslated: readonly Untranslated[];
  };

/**
 * The remote a recipe describes, built from nothing. Takes the recipe as parsed JSON and reads it, so a caller hands
 * over what it holds. **A build says no in three ways an application tells apart, on every model**:
 *
 * * `ComposeError`, the build refuses the document: the families refuse what they will not build with it or a
 *   subclass of it, `support/refusal.ts`, and so does the build for a document whose devices and activities make our
 *   record too large to carry, `OUR_RECORD_MAX_BYTES`, and for a document whose configuration the remote has no room
 *   for, `outgrownRoom`, naming the size built and the room there is;
 * * `NotBuiltError`, what the document asks for is not built yet, each naming what it waits on. Not built yet: a model
 *   whose family builds nothing from a recipe yet; a field of version 2 the family does not read; a key the document
 *   chooses otherwise where the family builds no such choice, a held press or a double press on a key where it builds
 *   only a short one, and a sequence on a key where its family builds no sequence; on a Harmony Touch, a sequence as a
 *   step of an activity's start or end, and a setting its build does not write yet, such as its vibration; on a
 *   Harmony One, its welcome tour switched on; on a Harmony 600, 650 or 700, its Remote Assistant switched on; and our record on
 *   a model none of whose firmware builds is read for it, unless `BuildSources.record` leaves it out, which no model
 *   a family builds meets, every model's firmware being read for it;
 * * `RecipeError`, a source the caller must give is missing: an account for a Harmony Touch, and an archive for a
 *   device the document carries no definition of. The same class refuses a recipe that is not one, before any of this,
 *   a model no family serves, a skin to state, `BuildSources.skin`, that is no printing of the document's model, and two
 *   devices carrying different definitions under one name, `carriedClash`, which the check lists in the same words.
 *
 * **Asking beforehand.** Whether a model's documents build at all, the first of the not built cases and a model no
 * family serves, is answered before anything is built by `capabilitiesOf`, its `builds`, from the same question this
 * build asks; so an application offers a build only where that answer is true, rather than finding out from the error.
 */
export function buildFromRecipe(json: unknown, sources: BuildSources): Built {

  // What a build remembers about the letters it reads is kept for its length and emptied when it ends, so an
  // application that stays open holds none of it between two builds.
  return keepingGlyphFacts(() => {

    const built = builtFrom(json, sources);
    const refused = outgrown(built);
    if (refused !== undefined) throw new ComposeError(refused);

    return built;

  });

}

/**
 * The document built as `buildFromRecipe` builds it, answering whether its configuration outgrows the room its remote
 * has, in the build's words, rather than refusing it: the question the check asks where it is given the sources to
 * build with, `CheckSources.build`. Every other refusal of the build is thrown as the build throws it.
 */
export function outgrownBuild(json: unknown, sources: BuildSources): string | undefined {
  return keepingGlyphFacts(() => outgrown(builtFrom(json, sources)));
}

/** The build itself, `buildFromRecipe` without what it tidies up afterwards. */
function builtFrom(json: unknown, sources: BuildSources): Built {
  const model = modelOf(json);
  let choice: ModelChoice;
  try {
    choice = chooseByModel(model);
  } catch (error) {
    if (error instanceof NoFamilyError) throw new RecipeError(error.message);
    throw error;
  }
  const { family } = choice;
  // The number the configuration states: the remote's printing where the caller knows it, which a family
  // lays out as its twin's where it does not lay that printing out itself, `laidOutAs`.
  const skin = statedSkin(choice.skin, sources.skin, model.name);
  // A family that builds nothing from a recipe, the Harmony 880 and 885's today: what is missing is the build. The
  // question is the registry's `buildsFromRecipe`, which `capabilitiesOf` asks too, so the answer an application reads
  // beforehand and this refusal are one.
  if (!buildsFromRecipe(family)) notBuilt(`buildFromRecipe for ${family.name}`);
  const read = readRecipe(json);
  // A field of version 2 this kind of family's build does not read, before anything is built or any source is asked for.
  refuseUnbuiltFields(read, 'buildFromRecipe', family.kind);
  // The activities that take no part, left out here, once, before any family builds: those switched off,
  // and those that use no device, on every model alike. Every family's build reads both by never meeting such an
  // activity, so a family's own refusal of an activity with no device is never reached from here, and the result says
  // which were left out and why.
  const taking = takingPart(read);
  const { leftOut } = taking;
  // A device the document carries no definition of is built from the archive, which is then a source the caller must
  // give; without it the catalogue's own refusal would come from deep inside a family, of a class no caller expects.
  const uncarried = taking.recipe.devices.find((one) => one.definition === undefined);
  // A key the document states is what the key does. On a compiled family whose composers lay keys out by its rules, the
  // Harmony One's, the Harmony 600, 650 and 700's and the Harmony 300 and 350's, the document's keys become what the
  // composers must change of that layout, `keysOverLayout`, so every key ends as the document states it and a key it
  // leaves out does nothing; worked out over the definitions the document carries, before any refusal of a choice.
  const rules = family.kind === 'compiled' && (uncarried === undefined || sources.archive !== undefined)
    ? keyRulesOfModel(model)
    : undefined;
  const recipe = rules === undefined ? taking.recipe : keysOverLayoutOf(taking.recipe, rules, sources.archive);
  // A key the recipe asks of the layout is built by a compiled family that states how, `Family.recipeKeys`, and refused
  // by every other before anything is built: a file built without the choice is one the remote accepts and whose key
  // does something else. The Harmony Touch builds every key its places take, its maps' `resolveMaps`, and refuses
  // one they do not, `touchSetupOfDocument`. A family whose builder takes a device's own key alone, the Harmony 300 and
  // 350's, refuses an activity's the same way.
  const chosen = statedKeys(recipe).find((one) => family.kind === 'compiled'
    && (family.recipeKeys === undefined || (family.recipeKeys.owners !== undefined && family.recipeKeys.owners !== one.owner)));
  if (chosen !== undefined) {
    notBuilt(`buildFromRecipe for ${chosen.where} on ${family.name}`);
  }
  if (uncarried !== undefined && sources.archive === undefined) {
    throw new RecipeError(`${uncarried.name} carries no definition of ${uncarried.device}, and no archive was given to build it from`);
  }
  // Two devices carrying different definitions under one name would both be served one of them, so it is refused here,
  // in the words the check lists it in.
  const clash = carriedClash(recipe);
  if (clash !== undefined) throw new RecipeError(carriedClashMessage(clash));
  // The devices the recipe carries, over the archive given, `catalogue/carried.ts`.
  const archive = carriedCatalogue(recipe, sources.archive);
  if (family.kind === 'document') {
    // A document that names no device needs nothing of a catalogue, the reset's empty document among them, so it is
    // built with one that holds nothing and refuses every lookup, as a carried catalogue refuses what it does not hold.
    const catalogue = archive ?? (recipe.devices.length === 0 ? carriedCatalogue({ ...recipe, protocols: [] }) : undefined);
    if (catalogue === undefined) throw new RecipeError(`the ${model.name} is built from the catalogue, and the recipe carries no device and no archive was given`);
    if (sources.account === undefined) throw new RecipeError(`the ${model.name}'s documents carry its account's identifiers, and no account was given`);
    // The family reads the document with the activities that take no part taken out, as it was read here.
    const setup = family.readSetup(recipe);
    return {
      kind: 'documents', model: model.name, skin,
      documents: family.build(setup, { archive: catalogue, account: sources.account }) as SyncDocuments,
      pictures: family.buildPictures(setup) as readonly OwnPicture[],
      leftOut,
      // The Harmony Touch draws its names itself, so nothing of ours cuts one, and its own words are the firmware's.
      cutNames: [],
      untranslated: [],
    };
  }
  // Our record, encoded before anything is built, so a record too large to carry is refused before the seconds a build
  // takes. Made of the document read, all its activities, and of the checksum of the document as the caller holds it,
  // since that is what an application holds against the record later, `matchRecord`.
  let record: Uint8Array | undefined;
  if (sources.record !== false) {
    try {
      record = encodeOurRecord(recordContentOf(read, json));
    } catch (error) {
      if (error instanceof OurRecordError) throw new ComposeError(error.message);
      throw error;
    }
  }
  // The names the family's builders cut short as they draw them, and the words they drew in English for
  // want of a translation, each collected around the whole build. The family's entry point speaks the document's
  // language itself, `inTheDocumentsLanguage`.
  const spoken = collectingUntranslated(() => collectingCutNames(() => family.fromRecipe!(recipe, skin, {
    builtAt: sources.builtAt,
    ...(archive === undefined ? {} : { archive }),
    ...(sources.activityHelp === undefined ? {} : { activityHelp: sources.activityHelp }),
    ...(sources.delayFixing === undefined ? {} : { delayFixing: sources.delayFixing }),
    ...(sources.fixOffer === undefined ? {} : { fixOffer: sources.fixOffer }),
  })));
  const built = spoken.result;
  const { untranslated } = spoken;
  const bytes = built.result;
  const cutNames = withIds(built.cut, recipe);
  if (record === undefined) return { kind: 'configuration', model: model.name, skin, bytes, leftOut, cutNames, untranslated };
  // Written only for a skin whose family lists a firmware build read for it, `recordReadOn`: a model none of whose
  // builds is read gets no record rather than an unchecked one, and is refused as not built unless the caller leaves
  // the record out. Asked after the family's build, so a model the family itself does not
  // build is refused for that first, in the family's words. Which build the remote runs is the write's to check.
  if ((family.recordReadOn?.[skin] ?? []).length === 0) notBuilt(`our record in a configuration for the ${model.name}`);
  // The record put in after the tree, and read back off the result, so what the build says it wrote is what an
  // application reading the remote will find.
  const carried = withOurRecord(bytes, record);

  return {
    kind: 'configuration', model: model.name, skin,
    bytes: carried,
    leftOut,
    cutNames,
    untranslated,
    // A record of this build's own version, just written, so it reads as one and never as another version's.
    record: ourRecord(parse(carried)) as OurRecord,
  };

}

/**
 * The document's keys as what the composers must change of the layout they make, `keysOverLayout`, the layout worked
 * out by the model's rules over the definitions the document carries and the archive given. **Where working the layout
 * out takes a build that refuses the document**, the Harmony 300's and 350's, `BuildStopsAnswer`, **or a device whose
 * commands the catalogue cannot serve**, the document goes on as it is: the family's own build refuses it in its own
 * words, since it meets what the layout met, and refuses before it what it refuses first.
 */
function keysOverLayoutOf(recipe: Recipe, rules: ModelBuiltKeys, archive: CatalogueSource | undefined): Recipe {

  let workedOut: ResolvedMaps;
  try {
    workedOut = rules.workedOut(recipe, carriedCatalogue(recipe, archive) ?? NO_DEFINITIONS);
  } catch (error) {
    if (error instanceof BuildStopsAnswer || error instanceof RecipeError || error instanceof ArchiveError) return recipe;
    throw error;
  }

  return keysOverLayout(recipe, rules.places, workedOut);

}

/**
 * Whether a build's configuration outgrows the room its remote has, in the words the build and the check both say it
 * in, `outgrownRoom`: judged on the whole of what is handed to the write, our record included, against the room of the
 * architecture the model table gives the skin it states. A Harmony Touch's documents are not judged here.
 */
function outgrown(built: Built): string | undefined {
  if (built.kind !== 'configuration') return undefined;
  return outgrownRoom(built.model, modelForSkin(built.skin)?.architecture, built.bytes.length);
}

/**
 * The cuts a build noted, each with the id the document gives its device or activity, found by its name, as the
 * builders draw a name and know no id. A name the document gives no id keeps none.
 */
function withIds(cut: readonly NotedCut[], recipe: Recipe): CutName[] {

  return cut.map((one) => {
    const owners = one.owner === 'device' ? recipe.devices : recipe.activities;
    const id = owners.find((owner) => owner.name === one.name)?.id;
    return id === undefined ? { ...one } : { ...one, id };
  });

}

/**
 * The skin a build states, `BuildSources.skin`: the one given where it is the document's own or that skin's regional
 * twin, the document's own where none is given, and a refusal otherwise, naming both.
 */
function statedSkin(own: number, given: number | undefined, name: string): number {

  if (given === undefined || given === own || given === regionalTwin(own)) return given ?? own;

  const twin = regionalTwin(own);
  const printings = twin === undefined ? `skin ${own}` : `skin ${own} or ${twin}`;
  throw new RecipeError(`a configuration for the ${name} states ${printings}, and skin ${given} was asked for`);

}

/** The model a recipe names, read before the rest so the family's own reader reads the rest. */
function modelOf(json: unknown): { readonly name: string; readonly skin?: number } {
  const model = typeof json === 'object' && json !== null ? (json as { model?: unknown }).model : undefined;
  const name = typeof model === 'object' && model !== null ? (model as { name?: unknown }).name : undefined;
  if (typeof name !== 'string' || name === '') throw new RecipeError('the recipe names no model');
  const skin = (model as { skin?: unknown }).skin;
  if (skin !== undefined && !Number.isInteger(skin)) throw new RecipeError('the model\'s skin is not a number');
  return { name, ...(skin === undefined ? {} : { skin: skin as number }) };
}

/**
 * **The choices and the remote's settings a recipe leaves to its family's defaults**, by name, both in one list: each
 * choice the family makes that `choices` does not state, by its name there, and each setting the family states that
 * `settings` does not, by its name there, such as `GlowTime`. Empty where the recipe states every choice its family
 * makes and every setting its family states, which a reference recipe does, so that a default changed later cannot
 * change a reference without its recipe saying so. A family that makes no choice and states no setting answers empty;
 * a Harmony Touch, which makes no choice, answers the settings it leaves out.
 *
 * **A setting is not a choice**, even where the family's builders keep it among their choices, as the Harmony One's keep
 * its screen light, `FamilySettings.settingChoices`: it is stated in the settings, and the family refuses it among the
 * choices, so it is not asked for there.
 */
export function unstatedChoices(json: unknown): readonly string[] {

  const { family } = chooseByModel(modelOf(json));

  // The recipe is the JSON the caller holds, not read yet: only its two fields are looked at, and only for their names.
  const document = json as { choices?: Readonly<Record<string, unknown>>; settings?: Readonly<Record<string, unknown>> };
  const given = document.choices ?? {};
  const stated = document.settings ?? {};

  // A choice of the builders that is a setting in a document, by its name among the choices, is never asked for there.
  const settingChoices = new Set(family.settings?.settingChoices ?? []);
  const choices = family.kind === 'document' ? [] : Object
    .keys(family.choices)
    .filter((name) => !settingChoices.has(name) && !(name in given));

  const settings = (family.settings?.rows ?? [])
    .map((row) => row.name)
    .filter((name) => !(name in stated));

  return [...choices, ...settings].sort();

}

/**
 * **A build's fingerprint**: the SHA-256 of what is sent, so two builds are the same exactly when their fingerprints
 * are. A configuration's is that of its bytes. A set of documents' is that of one text holding each document as JSON
 * in the order the build gives them, and each picture's address and the SHA-256 of its bytes, so a document or a
 * picture changed anywhere changes it.
 *
 * @privateRemarks
 * Our own builds are held as references by their recipes and these fingerprints: the bytes a
 * reference stood for are rebuilt from its recipe at the commit that recorded it, which is what `bin/reference.ts`
 * does to show where two builds differ.
 */
export function builtDigest(built: Built): string {
  const sha256 = resource('sha256');
  if (built.kind === 'configuration') return sha256(built.bytes);
  const text = JSON.stringify({
    documents: built.documents,
    pictures: built.pictures.map((p) => [p.uri, sha256(p.png)]),
  });
  return sha256(new TextEncoder().encode(text));
}
