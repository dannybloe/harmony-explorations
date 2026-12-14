# The documents

The shapes the SDK takes and gives, each shown as its type in the libraries' source and filled into this page from
it, so the shape here is the one the code has. A field's own comment is in the shape; the name links to its entry in
[the API reference](api/README.md), where the types it uses are linked in turn.

## The document

The document an application holds for one remote, called a recipe in the source: plain JSON, the same shape for
every model, version 2. What each field means, and which model's build reads it, is written out field by field in
[the description of the recipe](../../docs/recipe.md), which is the one place it is described. An application never
has to write the document by hand: [`recipe.create`](api/config-recipe.md#recipecreate) starts one and the toolkit's
changes keep it consistent.

<!-- shape:@freeharmony-sdk/config#Recipe -->
```ts
interface Recipe {
  /**
   * The version of the recipe's format, a whole number from 1; absent is 1. It moves when a field changes meaning,
   * so that a document saved by an older application is brought up on opening rather than misread.
   */
  readonly version?: number;
  /**
   * **The document's own id**, made when a document is created, `recipe.create`, and by a takeover, which creates one,
   * and kept through every change: what our record names the document by, so an application finds the document a
   * configuration on a remote was built from among those it keeps, and tells it from one changed since, `matchRecord`.
   * A document moved to another model is a new document and takes a new id; a copy into a document keeps the target's.
   * Absent in a document written by hand, which `recipe.open` leaves without one, since an id given on opening would be
   * another each time the same file is opened, and two builds of one document would then differ. No build reads it but
   * into our record. Version 2.
   */
  readonly id?: string;
  readonly about?: string;
  readonly model: RecipeModel;
  readonly devices: readonly RecipeDevice[];
  readonly activities: readonly RecipeActivity[];
  /**
   * Favourite channels, per device. A device absent here states none of its own, and a Harmony Touch keeps the ones it
   * holds; a device with an empty list states that it has none, and a Touch is given none, `RecipeFavourites`.
   */
  readonly favourites?: readonly RecipeFavourites[];
  /**
   * The model's family's choices over its defaults, the look among them, `FourSlotChoices` for a Harmony 600, 650 or
   * 700 and `OneChoices` for a Harmony One. Read by the family, which refuses one it does not make. **Never the remote's
   * own settings**, which are `settings` on every model, and which the family refuses here as choices it does not make.
   */
  readonly choices?: Readonly<Record<string, unknown>>;
  /**
   * The protocol definitions the carried devices' commands are written in, as the archive's protocol files hold
   * them; served before the archive's, by name.
   */
  readonly protocols?: readonly Readonly<Record<string, unknown>>[];
  /**
   * The remote's own settings a person chose, by the names the model's family gives them, each a text, a number
   * or true or false; absent is the family's defaults. Which names there are is the family's to say, and the toolkit's
   * `settings` answers each with a label and a unit an interface can show: a Harmony Touch's seven rows,
   * `TwelveHourClock`, `ScreenBrightness`, `ScreenTimeout`, `ScreenLockFlag`, `EditLock`, `KeyBrightness` and
   * `AccelFlag`, with its `BackgroundColour` and `BackgroundContrast`; a Harmony One's six, `GlowTime`,
   * `startupAssistant`, `activityAssistant`, `screenSounds`, `screenSensitivity` and `TwelveHourClock`; and a Harmony 600,
   * 650, 665 or 700's three, `GlowTime`, `TiltSensor` and `RemoteAssistant`. Version 2.
   */
  readonly settings?: Readonly<Record<string, RecipeSetting>>;
  /**
   * The highest number the toolkit has given an id of each kind, so that an id is never given twice: a device added
   * after one was removed takes a new number, and nothing keyed by the old id, a favourite on a Harmony Touch among
   * them, passes to it. Version 2. See `RecipeIds`.
   */
  readonly highestIds?: RecipeIds;
  /**
   * The language of the remote's fixed words, those that are no name a person gave: a code of two lower case letters,
   * `en`, `nl`. Absent is English, `DEFAULT_LANGUAGE`. Which languages a model takes is its capabilities' to say,
   * `ModelProperties.languages`, and the toolkit's check holds the code to that list; this reader holds it to its
   * form alone. A build draws those words in it, and a word that language's file lacks in English, which it names,
   * `Built.untranslated`. Version 2.
   */
  readonly language?: string;
}
```

From [`Recipe`](api/config.md#recipe).
<!-- /shape -->

A device and an activity as the document holds them:

<!-- shape:@freeharmony-sdk/config#RecipeDevice -->
```ts
interface RecipeDevice {
  /**
   * The device's id in this document, which the toolkit gives it and addresses it by, `recipe/toolkit.ts`: kept
   * through every rename, so an application's selection and undo never hold a name. Absent in a recipe written by
   * hand, which the toolkit's `open` gives one. The number it carries is the device's number, `deviceNumbers`, which
   * the Harmony 600, 650, 665 and 700's build makes the device's identifier of, the key a delay saved on the remote is
   * kept under; nothing else of it is read by a build.
   */
  readonly id?: string;
  readonly name: string;
  /**
   * The catalogue device, `<manufacturer>/<file>`, which is also the name a build asks the document's carried
   * definitions for it by. **A second definition of the same catalogue device** in one document, a variant a person keeps
   * on purpose, is carried under a name of its own, the entry with a number after `VARIANT_MARK`, `LG/OLED65G26LA#2`, and
   * its record's codeset numbered alike, since a build serves one definition per name, `carriedClash`;
   * `catalogueEntryOf` reads the catalogue device back out of either.
   */
  readonly device: string;
  readonly poweredOnBetweenActivities?: boolean;
  /**
   * The device key it goes on, on a remote with a key per device and no screen, the Harmony 300 and 350: the key's
   * place as `DevicePlace` counts it, from 0, `DEVICE_KEYS` in the family's `keys.ts`, and a short or a long press, short unless given. A
   * person chooses it in MyHarmony, so it is the recipe's, and only that family reads it.
   */
  readonly key?: RecipeDeviceKey;
  /**
   * **This device's own map in device mode, whole**: every key the model has for it with what it does, a command or
   * nothing, as the toolkit writes it when the device is added and a person changes it. A key left out does nothing.
   */
  readonly keys?: readonly RecipeKey[];
  /**
   * The device's definition carried in the recipe: the catalogue's record of it and its codeset's
   * commands, served before any archive, `carriedCatalogue` in `catalogue/carried.ts`. Absent, the build reads the
   * catalogue entry `device` names from the archive it is given.
   */
  readonly definition?: RecipeDefinition;
  /**
   * A person's timing for the device, in the catalogue's own member names, `DeviceTiming`, each member
   * given standing over the catalogue's and every other the catalogue's. Kept apart from `definition` so that fetching
   * the definition again replaces the catalogue's statement and never the person's. Version 2.
   */
  readonly timing?: Partial<DeviceTiming>;
  /**
   * A person's statement of the device's inputs, in the catalogue's own shape, `DeviceInputs`: which inputs it has, by
   * the names an activity chooses one by, with the steps that reach each, and the steps that move between them, `next`,
   * `previous`, `start` and `finish`. **Member by member, as `timing` is**: each member stated stands over the
   * definition's, and each one left out keeps the definition's. `list` is stated whole, an empty list for a device with
   * no input to choose; `next` empty for inputs that do not step, over a definition whose inputs do, `inputsOver`. Kept
   * apart from `definition` so that fetching the definition again replaces nothing a person chose. Version 2.
   */
  readonly inputs?: Partial<DeviceInputs>;
  /**
   * A statement of the states the device keeps, which an input or a step sets, such as which picture source a
   * television is on, by state name, each in the catalogue's own shape, `DeviceState`: its values, per value the ways
   * that reach it, each a set type and its steps, set type 1 sent on every write and 2 only where the device is not on
   * that value already; and the steps around a change. **Each state stated is stated whole** and stands in place of the
   * definition's state of that name, with no merge of values between the two; a state left out is the definition's.
   * Kept apart from `definition` so that fetching the definition again replaces nothing stated here. Version 2.
   */
  readonly states?: Readonly<Record<string, DeviceState>>;
  /**
   * A person's choice of how the device is powered: the catalogue's own members, `DevicePower`, each given
   * standing over the catalogue's, and `alwaysOn`, a device that is never switched off, which the catalogue does not
   * state. Kept on between activities is `poweredOnBetweenActivities`, the field version 1 has. Version 2.
   */
  readonly power?: RecipeDevicePower;
  /**
   * **Send the device's input every time an activity puts it on one**, whatever the remote remembers of where the
   * device is: true sends it, absent or false leaves the remote to send it only where it believes the device is
   * elsewhere, as Logitech's software always does. A person who changes a television's input with its own remote
   * otherwise starts the next activity on the wrong one. An input of a code of its own goes out on every start on every
   * family already; what changes is a state an input sets, which the remote sends only on a change, and what a family
   * builds for it is `compose/alwayssend.ts`. An input reached by stepping, by holding a key, or the device's only input,
   * cannot be sent so, and the check lists each one an activity puts the device on. Not in Logitech's software, and so
   * never stated by a takeover of a configuration it built. Version 2.
   */
  readonly alwaysSendInput?: boolean;
  /**
   * A person's choice of how a channel number is entered, in the catalogue's shape, `DeviceChannelTuning`, whose
   * steps name the device's commands by name. **Member by member, as `timing` is**: each member stated, the digits or
   * one of the four lists, stands over the catalogue's, and each one left out keeps the catalogue's. Version 2.
   */
  readonly channelTuning?: DeviceChannelTuning;
  /**
   * The device's screen list in device mode as a person chose it, stated whole: every entry in order, an empty
   * list for none. Absent is what the family derives. Version 2.
   */
  readonly screen?: readonly RecipeDeviceScreenItem[];
  /**
   * The device's subscreens, each opened by an entry of its screen or of another of its subscreens, with a
   * way back. Absent is none. Version 2.
   */
  readonly subscreens?: readonly RecipeSubscreen<RecipeDeviceScreenItem>[];
  /**
   * A person's changes to single commands of the device, by command name: a code replacing the definition's,
   * how it is sent, `RecipeSending`, built value by value where the model's family builds it, and a command of the
   * definition taken away. Kept apart from `definition` for the same reason as `timing`, so the definition stays as
   * it came. Version 2.
   */
  readonly commands?: Readonly<Record<string, RecipeCommand>>;
  /**
   * **The library entry the device was copied from, and which version of it**, `RecipeCopiedFrom`, written when an
   * entry of a person's device library is copied onto the document or the device is put on the shelf, and read by
   * nothing that builds: an application holds it against the shelf to tell which documents hold a device copied from
   * an earlier version of an entry. Left out of the checksum our record states, `documentChecksum`, so it is never a
   * change of what a remote holds. Absent for a device that came from no entry. Version 2.
   */
  readonly copiedFrom?: RecipeCopiedFrom;
  /**
   * **The colour of the device's button**, written `#rrggbb`: its row on the device lists, drawn as a box in that colour
   * where the remote draws every device's row in one colour. Absent is that one colour, the look's. Built on the Harmony
   * One, `Family.buildsButtonColours`, and refused as not built on every other model. Version 2.
   */
  readonly colour?: string;
}
```

From [`RecipeDevice`](api/config.md#recipedevice).
<!-- /shape -->

<!-- shape:@freeharmony-sdk/config#RecipeActivity -->
```ts
interface RecipeActivity {
  /** The activity's id in this document, as `RecipeDevice.id` is a device's. */
  readonly id?: string;
  readonly name: string;
  readonly type: string;
  /**
   * The devices it uses. **None is allowed and kept**: an activity with no device stays in the document,
   * and every build and sync leaves it out and says so, `leftOutBecause`, until a device is added.
   */
  readonly devices: readonly RecipeActivityDevice[];
  readonly screen?: readonly RecipeScreenItem[];
  /**
   * **This activity's map, whole**: every key the model has for it with what it does, a command, a sequence or nothing,
   * as the toolkit writes it when the activity is made and a person changes it. A key left out does nothing.
   */
  readonly keys?: readonly RecipeKey[];
  /**
   * The screen the activity opens on, by the word the model's family names it by; absent is the family's
   * default. Which words there are is the family's to say, so this reader takes any. Version 2.
   */
  readonly opensOn?: string;
  /**
   * **The activity key that starts it**, on a model with activity keys: the key's place among the model's activity
   * keys, counted from 0 in the order its capabilities list them by their printed names, `ModelProperties.activityKeys`,
   * as a device key's place is counted, `RecipeDeviceKey.place`; or `'none'`, on no activity key, started from the list
   * alone. **Absent is the default of its type**: the key the model's family puts an activity of that type on,
   * `CommonChoices.activityKeys`, unless an activity taking part states that key, `activityKeyHolders`. One activity per
   * key: the reader refuses two activities stating the same key, and the toolkit takes a key off the activity that held
   * it. Version 2.
   */
  readonly activityKey?: number | 'none';
  /**
   * The activity's own icon, by its name in Material Design Icons, the set the builds draw from, `television-play`:
   * it wins over the icon of the activity's type. Absent is the type's. The name is held to the set by the toolkit's
   * check, where the set was supplied, and not by this reader, which loads with no icon list. Version 2.
   */
  readonly icon?: string;
  /**
   * Whether this activity shows the favourite channels, at most one activity of a document saying true. A favourite
   * belongs to the device whose codes tune it, and the activity shows those of the device it changes channels with,
   * its `ChannelChanging` role, so the mark shows nothing while the activity has no such device, and nothing while it
   * is switched off or uses no device, since a build leaves it out. Absent and false alike leave this activity showing
   * none, and no rule gives them to another. Version 2.
   */
  readonly favourites?: boolean;
  /**
   * The order the activity switches its devices on and off in, by their names: every device of the activity once.
   * Absent is the family's default. Version 2.
   */
  readonly powerOrder?: readonly string[];
  /** Extra steps when the activity starts; absent is none. Version 2. */
  readonly start?: readonly RecipeActivityStep[];
  /** Extra steps when the activity ends; absent is none. Version 2. */
  readonly end?: readonly RecipeActivityStep[];
  /** The activity's own sequences, each named once within it. Version 2. */
  readonly sequences?: readonly RecipeSequence[];
  /**
   * The activity's subscreens, each opened by an entry of its screen or of another of its subscreens, with a
   * way back. Absent is none. Version 2.
   */
  readonly subscreens?: readonly RecipeSubscreen[];
  /**
   * **Switched off**: stated only as `false`, since an activity is on unless it says otherwise, and a
   * field stating what holds anyway is said by leaving it out. A person switches an activity off on purpose, to keep it
   * in the document without giving it to the remote: every build leaves it out, `takingPart`, before any family builds,
   * and says which it left out. Kept apart from everything else about the activity, so switching it on again gives back
   * the activity it was, under the same id. Version 2.
   */
  readonly enabled?: false;
  /**
   * **Needs attention**: why a change may have left the activity in a state the person does not want,
   * one reason or more, each as data an application words itself, `RecipeAttention`. **Stored, because it cannot be
   * worked out again**: once a device is removed, nothing left in the document says what the activity's keys did with
   * it. It changes no build: an activity needing attention is built and synced as it is, since it is never invalid. The
   * toolkit sets it when a device the activity used is removed, and an application clears it by one call. Version 2.
   */
  readonly attention?: readonly RecipeAttention[];
  /**
   * **The colour of the activity's button**, written `#rrggbb`: its row on the activity menu, drawn as a box in that
   * colour where the remote draws every activity's row in one colour. Absent is that one colour, the look's. Built on
   * the Harmony One, `Family.buildsButtonColours`, and refused as not built on every other model. Version 2.
   */
  readonly colour?: string;
}
```

From [`RecipeActivity`](api/config.md#recipeactivity).
<!-- /shape -->

## A check's problems

[`recipe.check`](api/config-recipe.md#recipecheck) returns every problem of a document as a list. An error stops a
build and a sync, a note stops nothing; the code is what an application acts on, and the place says which screen and
which field to show it at.

<!-- shape:@freeharmony-sdk/config#recipe.Problem -->
```ts
interface Problem {
  readonly severity: 'error' | 'note';
  readonly code: ProblemCode;
  readonly place: Place;
  readonly message: string;
}
```

From [`recipe.Problem`](api/config-recipe.md#recipeproblem).
<!-- /shape -->

<!-- shape:@freeharmony-sdk/config#recipe.PROBLEM_CODES -->
```ts
const PROBLEM_CODES = [
  'unknown-device', 'unknown-command', 'unknown-input', 'unknown-key', 'unknown-sequence', 'unknown-state',
  'no-definition',
  'name-taken', 'name-not-drawable', 'names-not-judged',
  'unknown-icon', 'icons-not-judged',
  'over-limit',
  'not-on-this-model',
  'not-built',
  'invalid',
  'sequence-too-long',
  'unfinished',
] as const
```

From [`recipe.PROBLEM_CODES`](api/config-recipe.md#recipeproblem_codes).
<!-- /shape -->

<!-- shape:@freeharmony-sdk/config#recipe.Place -->
```ts
type Place =
  | { readonly kind: 'document' }
  | { readonly kind: 'device'; readonly device: DeviceId }
  | { readonly kind: 'command'; readonly device: DeviceId; readonly command: string }
  | { readonly kind: 'activity'; readonly activity: ActivityId }
  | { readonly kind: 'activity-device'; readonly activity: ActivityId; readonly device: DeviceId }
  /**
   * One role of an activity, by the document's word for it, `ActivityRoleName`, Logitech's: where a change says that no
   * device of the activity has that role any more. A role is the document's and the same word on every model, and never
   * required; what a model does without it, such as volume keys that then send nothing, is the model's
   * family's and not said here.
   */
  | { readonly kind: 'role'; readonly activity: ActivityId; readonly role: ActivityRoleName }
  /**
   * An activity's mark of needing attention, `RecipeActivity.attention`: where a change says it set
   * the mark, or added a reason to it, and why.
   */
  | { readonly kind: 'attention'; readonly activity: ActivityId }
  | { readonly kind: 'step'; readonly activity: ActivityId; readonly when: 'start' | 'end'; readonly step: number }
  /** A device's place in the order an activity switches its devices on and off, `ActivityChanges.powerOrder`. */
  | { readonly kind: 'power-order'; readonly activity: ActivityId; readonly device: DeviceId }
  | { readonly kind: 'key'; readonly owner: Owner; readonly key: string; readonly press?: RecipePress }
  /** An entry of an owner's screen, or of one of its subscreens where `subscreen` names it, counted from 0. */
  | { readonly kind: 'screen-item'; readonly owner: Owner; readonly item: number; readonly subscreen?: string }
  /** A subscreen of an owner, by its name, `RecipeSubscreen`. */
  | { readonly kind: 'subscreen'; readonly owner: Owner; readonly subscreen: string }
  | { readonly kind: 'sequence'; readonly sequence: SequenceId }
  /** One step of a sequence, counted from 0. */
  | { readonly kind: 'sequence-step'; readonly sequence: SequenceId; readonly step: number }
  | { readonly kind: 'favourite'; readonly device: DeviceId; readonly favourite: number }
  | { readonly kind: 'look' }
  | { readonly kind: 'setting'; readonly setting: string };
```

From [`recipe.Place`](api/config-recipe.md#recipeplace).
<!-- /shape -->

## A change and its effects

Every change of the toolkit returns the new document and what else it touched to keep it consistent. A change that
cannot be made throws, and the document given stays as it was.

<!-- shape:@freeharmony-sdk/config#recipe.Change -->
```ts
interface Change {
  readonly document: Recipe;
  readonly effects: readonly Effect[];
}
```

From [`recipe.Change`](api/config-recipe.md#recipechange).
<!-- /shape -->

<!-- shape:@freeharmony-sdk/config#recipe.Effect -->
```ts
interface Effect {
  readonly place: Place;
  readonly effect: 'removed' | 'changed' | 'missing';
  readonly message: string;
}
```

From [`recipe.Effect`](api/config-recipe.md#recipeeffect).
<!-- /shape -->

<!-- shape:@freeharmony-sdk/config#recipe.ChangeRefused -->
```ts
class ChangeRefused extends RecipeError {
  readonly reason: RefusalReason;
  readonly place: Place;
  constructor(reason: RefusalReason, place: Place, message: string);
}
```

From [`recipe.ChangeRefused`](api/config-recipe.md#recipechangerefused).
<!-- /shape -->

<!-- shape:@freeharmony-sdk/config#recipe.RefusalReason -->
```ts
type RefusalReason = 'unknown' | 'over-limit' | 'invalid' | 'not-on-this-model';
```

From [`recipe.RefusalReason`](api/config-recipe.md#reciperefusalreason).
<!-- /shape -->

What nobody has built yet throws a class of its own, which names the requirement it waits on:

<!-- shape:@freeharmony-sdk/config#NotBuiltError -->
```ts
class NotBuiltError extends Error {
  /**
   * What is not built yet, as an application asked for it: the function as it is called, `recipe.setKey`,
   * `findDevices`, `syncDocument`, and where only a part of it waits, that part and the model after it,
   * `recipe.setFavourites for the Harmony One`.
   */
  readonly contract: string;
  constructor(contract: string);
}
```

From [`NotBuiltError`](api/config.md#notbuilterror).
<!-- /shape -->

## A build's result

[`buildFromRecipe`](api/config.md#buildfromrecipe) takes a document and what it needs besides, and gives what the
remote is sent. Instead of a result it throws one of three classes, `ComposeError` when it refuses the document,
`NotBuiltError` when what the document asks for is not built yet, and `RecipeError` when a source the caller must
give is missing.

<!-- shape:@freeharmony-sdk/config#BuildSources -->
```ts
interface BuildSources {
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
   */
  readonly skin?: number;
}
```

From [`BuildSources`](api/config.md#buildsources).
<!-- /shape -->

<!-- shape:@freeharmony-sdk/config#Built -->
```ts
type Built =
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
```

From [`Built`](api/config.md#built).
<!-- /shape -->

<!-- shape:@freeharmony-sdk/config#LeftOutActivity -->
```ts
interface LeftOutActivity {
  readonly id?: string;
  readonly name: string;
  readonly reason: LeftOutReason;
}
```

From [`LeftOutActivity`](api/config.md#leftoutactivity).
<!-- /shape -->

## A sync's events and outcome

[`syncDocument`](api/remote-write.md#syncdocument) reports what it does as events and resolves with its outcome,
which is also its last event. Every refusal and failure from the check on is an outcome; a sync rejects only before
anything is opened, with `NotBuiltError` for a model whose sync is not built yet and with a `TypeError` for a pretend
remote `pretendRemote` did not make. A failure that leaves the remote needing something done names a state of a
closed list, which says what is true of the remote, whether it may be unplugged and what puts it right.

<!-- shape:@freeharmony-sdk/remote/write#SyncEvent -->
```ts
type SyncEvent =
  | { readonly kind: 'phase'; readonly phase: SyncPhase }
  | { readonly kind: 'progress'; readonly phase: SyncPhase; readonly done: number; readonly total: number }
  | { readonly kind: 'attention'; readonly attention: SyncAttention; readonly message: string }
  | { readonly kind: 'outcome'; readonly outcome: SyncOutcome };
```

From [`SyncEvent`](api/remote-write.md#syncevent).
<!-- /shape -->

<!-- shape:@freeharmony-sdk/remote/write#SyncPhase -->
```ts
type SyncPhase =
  | 'identify'
  | 'check' | 'build'
  | 'backup'
  | 'hand-over'
  | 'write' | 'verify' | 'restart';
```

From [`SyncPhase`](api/remote-write.md#syncphase).
<!-- /shape -->

<!-- shape:@freeharmony-sdk/remote/write#SyncAttention -->
```ts
type SyncAttention =
  | 'do-not-unplug'
  | 'safe-to-unplug'
  | 'restarting'
  | 'restart-by-hand';
```

From [`SyncAttention`](api/remote-write.md#syncattention).
<!-- /shape -->

<!-- shape:@freeharmony-sdk/remote/write#SyncOutcome -->
```ts
interface SyncOutcome {
  /** How it ended: one of `SYNC_ENDINGS`' results, each described there. */
  readonly result: SyncEnding['result'];
  /** The remote as the sync left it: untouched, holding the new configuration, or needing its recovery route. */
  readonly remote: SyncEnding['remote'];
  /** Why, in a sentence, for every result but `written`. */
  readonly message?: string;
  /**
   * **The phase a failure happened in**, on a `failed` outcome and on no other, and `message` is worded for that
   * phase: a write that stopped part way, a read back that did not come back as written, a restart that failed or was
   * withheld, a hand over that was refused, an answer that never came. It is the phase last entered, but for two pieces
   * of work done outside the phase they belong to: the remote is opened and asked which unit it is once the document is
   * built, on both kinds of remote, and a failure there is `identify`'s; and on a write into flash the check that can
   * withhold the restart runs after the read back and before the restart phase is entered, and a restart it withheld
   * is `restart`'s.
   */
  readonly phase?: SyncPhase;
  /**
   * **What the remote was left needing**, on a `failed` outcome that leaves it needing something done: one of
   * `SYNC_STATES`, which says what is true of the remote, whether it may be unplugged and what puts it right.
   */
  readonly state?: SyncState;
  /**
   * **The activities the build left out, and why**, in the document's order: each one the document switches
   * off, `reason: 'switched-off'`, and each one that uses no device, `reason: 'no-device'`. On every outcome reached
   * after the build, whatever it was, and absent where every activity takes part or the sync ended before the build.
   * Stated on the outcome, the one event a screen is sure to show, since what the remote holds afterwards cannot say it: an activity left out is simply not there. The build's own result says the same,
   * `Built.leftOut`, and the journal has a line of it.
   */
  readonly leftOut?: readonly LeftOutActivity[];
  /**
   * **The names the build cut short**, each device's or activity's name a place on the remote's screen draws as the
   * longest start of it that fits with `..` after it, by owner, id, the whole name, the place and the lines drawn. On
   * every outcome reached after the build, and absent where every name is drawn whole or the sync ended before the
   * build. Stated on the outcome for the reason `leftOut` is: the document keeps the whole name, so the person sees on
   * the remote what the document does not say. The build's own result says the same, `Built.cutNames`, and the journal
   * has a line of each.
   */
  readonly cutNames?: readonly CutName[];
  /**
   * **The adoption record to keep from now on**, on every outcome of a sync through a record, `AdoptedKeeper`,
   * `AdoptedFileKeeper` or `AdoptedDocumentKeeper`: the record the sync was given, with what the remote was left holding where the sync left it holding a
   * new configuration whole, `written` or a restart owed or withheld, and the record as it was otherwise. The
   * application replaces the record it keeps with this one, whatever the result. **And on a sync with no record whose
   * keeper asked for one**, `UnrecordedKeeper.record`, once the sync left the remote holding the new configuration
   * whole: a record of that remote whose backup is what it holds then, through which the next sync can go. On no other
   * outcome.
   */
  readonly record?: AdoptionRecord;
  /**
   * **The delays the remote had saved for itself**, read off it before anything was written, on the Harmony 600, 650,
   * 665 and 700, whose Help held changes a device's delays on the remote and keeps them in a store of its own that a
   * write does not touch. On every outcome reached after the remote was opened and identified, and absent before that
   * and on every other model. `SavedDelaysReport` says what each one is and what becomes of it.
   */
  readonly savedDelays?: SavedDelaysReport;
  /**
   * **The remote's battery, read off it before anything was written**, and judged against the remote's own two tests,
   * `BatteryJudgement`: the level the new configuration's curve gives the reading, with the reading at or below which
   * that level falls to 2, where the remote starts warning, and the cut off below which the build the remote runs takes
   * a sleep of its own, on the Harmony One with its charger absent and on the 600, 650, 665 and 700 off its cable by the
   * image. On the Harmony One on 3.4 and the Harmony 600, 650, 665 and 700 on 0.2, 0.4, 0.5 and 2.8, the builds
   * whose answer to the read is read, on every outcome reached after the remote was opened and identified, in a dry run
   * as in a commit; absent before that, on any other build or model, where the read failed, and on a Harmony 300, 350
   * or Touch.
   *
   * **Data, never a refusal**: a sync writes whatever the reading, `low` and `below cut off` included. No client of
   * Logitech's applies a threshold before a sync and nothing read says a write fails on a low battery, so what to tell
   * a person, and whether to go on, is the application's. A dry run's outcome carries it, which is where an application
   * that warns before writing finds it.
   */
  readonly battery?: BatteryJudgement;
  /**
   * **What a person changed on the remote's own Options**, read off it before anything was written, on the Harmony One,
   * which keeps what a person sets there in its data memory until its next start: every setting the remote holds
   * otherwise than its configuration started it at and the document states, `LiveSettingsReport`. On every outcome
   * reached after the remote was opened and identified, in a dry run as in a commit, where a change was found or the
   * settings could not be read; absent where nothing differs, before the remote was identified and on every other
   * model.
   */
  readonly liveSettings?: LiveSettingsReport;
}
```

From [`SyncOutcome`](api/remote-write.md#syncoutcome).
<!-- /shape -->

Every way a sync ends, per kind of remote, and every state it can leave a remote in:

<!-- shape:@freeharmony-sdk/remote/write#SYNC_ENDINGS -->
```ts
const SYNC_ENDINGS = {
  compiled: [
    { result: 'written', remote: 'new-configuration' },
    { result: 'nothing-to-write', remote: 'as-before' },
    { result: 'dry-run', remote: 'as-before' },
    { result: 'stopped', remote: 'as-before' },
    { result: 'refused', remote: 'as-before' },
    { result: 'differs', remote: 'as-before' },
    { result: 'failed', remote: 'as-before' },
    { result: 'failed', remote: 'needs-recovery', state: 'write-unfinished' },
    { result: 'failed', remote: 'needs-recovery', state: 'neighbour-erased' },
    { result: 'failed', remote: 'needs-recovery', state: 'read-back-failed' },
    { result: 'failed', remote: 'new-configuration', state: 'restart-owed' },
    { result: 'failed', remote: 'new-configuration', state: 'restart-withheld' },
    { result: 'failed', remote: 'needs-recovery', state: 'file-write-unfinished' },
    { result: 'failed', remote: 'needs-recovery', state: 'file-read-back-failed' },
  ],
  document: [
    { result: 'written', remote: 'new-configuration' },
    { result: 'dry-run', remote: 'as-before' },
    { result: 'stopped', remote: 'as-before' },
    { result: 'refused', remote: 'as-before' },
    { result: 'differs', remote: 'as-before' },
    { result: 'failed', remote: 'as-before' },
    { result: 'failed', remote: 'needs-recovery', state: 'stopped-in-hand-over' },
    { result: 'failed', remote: 'needs-recovery', state: 'stopped-after-hand-over' },
  ],
} as const satisfies Readonly<Record<string, readonly { readonly result: string; readonly remote: string; readonly state?: SyncState }[]>>
```

From [`SYNC_ENDINGS`](api/remote-write.md#sync_endings).
<!-- /shape -->

<!-- shape:@freeharmony-sdk/remote/write#SYNC_STATES -->
```ts
const SYNC_STATES = {
  'write-unfinished': {
    holds: 'part of the configuration it held and part of the new one, the block being written when the write stopped '
      + 'erased or half written, and it has not been restarted',
    unplug: false,
    next: 'leave it on its cable with its batteries in and run the same sync again, built at the same moment, which '
      + 'finishes the blocks it left',
  },
  'neighbour-erased': {
    holds: 'part of the configuration it held and part of the new one, and a block beside the one being written erased '
      + 'as well, outside the block the write was told to erase; what that block held is in the backup the sync was '
      + 'given where the backup reaches it, which the message says, and it has not been restarted',
    unplug: false,
    next: 'send this remote nothing more and do not run the sync again: putting the erased block back is not built yet',
  },
  'read-back-failed': {
    holds: 'every block of the new configuration, each read back as it was written, and the whole configuration did not '
      + 'read back as written; it has not been restarted',
    unplug: false,
    next: 'leave it on its cable with its batteries in and run the same sync again, built at the same moment, which '
      + 'writes again every block that holds the new configuration or erased flash, and refuses a block that holds '
      + 'anything else',
  },
  'restart-owed': {
    holds: 'the new configuration, written and read back whole, and it has not restarted to take it up',
    unplug: true,
    next: 'restart it by hand, its batteries out and back in',
  },
  'restart-withheld': {
    holds: 'the new configuration, written and read back whole, and a check before the restart withheld it, so it has '
      + 'not taken it up; the message says what the check found',
    unplug: false,
    next: 'leave it as it is until what the check found is understood: no restart, by hand or over the cable, is '
      + 'offered for it',
  },
  'file-write-unfinished': {
    holds: 'no whole configuration: opening its configuration file for writing erased the one it held, and the new one '
      + 'was written part way or not at all; it has not been restarted',
    unplug: false,
    next: 'leave it on its cable with its batteries in and run the sync again, which writes the whole configuration '
      + 'from its start',
  },
  'file-read-back-failed': {
    holds: 'the whole of the new configuration was sent, and the file did not read back as written, or the remote\'s own '
      + 'check of it did not match; it has not been restarted',
    unplug: false,
    next: 'leave it on its cable with its batteries in and run the sync again, which writes the whole configuration '
      + 'from its start',
  },
  'stopped-in-hand-over': {
    holds: 'the set it held before, still committed; a sync may be left marked running on it, and a change made on its '
      + 'own screens may be waiting to be handed up',
    unplug: false,
    next: 'ask it first whether a sync is marked running: if none is, nothing is owed; if one is, it is aborted and the '
      + 'remote restarted, and an abort now can leave a change made on its own screens without the tag that hands it '
      + 'up, so the person is asked before it; if it gives no answer, stop there. The library offers none of these '
      + 'steps yet',
  },
  'stopped-after-hand-over': {
    holds: 'the set it held before with what it handed up committed; a sync may be left marked running on it',
    unplug: false,
    next: 'ask it first whether a sync is marked running: if none is, nothing is owed; if one is, it is aborted and the '
      + 'remote restarted, which costs nothing; if it gives no answer, stop there. The library offers none of these '
      + 'steps yet',
  },
} as const satisfies Readonly<Record<string, { readonly holds: string; readonly unplug: boolean; readonly next: string }>>
```

From [`SYNC_STATES`](api/remote-write.md#sync_states).
<!-- /shape -->

## A read's progress

[`readConfig`](api/remote.md#readconfig) reports how far it is, and gives the configuration with what it read
besides.

<!-- shape:@freeharmony-sdk/remote#ReadProgress -->
```ts
interface ReadProgress {
  /** Bytes in hand, including the header probe. */
  readonly done: number;
  readonly total: number;
}
```

From [`ReadProgress`](api/remote.md#readprogress).
<!-- /shape -->

<!-- shape:@freeharmony-sdk/remote#ConfigRead -->
```ts
interface ConfigRead {
  readonly profile: RemoteProfile;
  readonly header: ConfigHeader;
  readonly versionBlock: Uint8Array;
  readonly bytes: Uint8Array;
  readonly durationMs: number;
  /**
   * How many windows had to be asked for again.
   *
   * Reported rather than swallowed: a read that needed retries is still a good read, since every
   * window is verified by the sequence check and the whole file by the end marker and the trailer
   * checksum, but a link that needs them constantly is a fault somebody should see. Zero is the
   * normal value and the one worth noticing when it changes.
   */
  readonly retries: number;
  /**
   * **Our record, as the configuration read carries it**: the document a configuration of ours was built from, by its
   * id and its checksum, its devices' and activities' names with the catalogue devices and types it states, and the
   * FHSDK's version that built it, so an application that reads its own build back finds the document it keeps,
   * `matchRecord`, or takes the remote over with the record's choices offered, `beginTakeover`. A record of a version
   * this build does not read is said to be one, `OurRecordOfAnotherVersion`. Undefined where the configuration carries
   * none, as Logitech's do, and where the codec cannot read the container at all.
   *
   * It says who built the configuration and from what, and never which remote holds it: the same file can sit on two
   * remotes.
   */
  readonly record: OurRecord | OurRecordOfAnotherVersion | undefined;
  /**
   * Why a record marked as ours could not be read, damaged; undefined where it read, where it is of another version
   * and where there is none. Said beside the read rather than thrown, since the configuration itself passed both
   * closures and is still a good read, and never folded into `record` being undefined, since an application that took
   * "no record" for a configuration of somebody else's would not look for the document it keeps.
   */
  readonly recordUnreadable: string | undefined;
}
```

From [`ConfigRead`](api/remote.md#configread).
<!-- /shape -->
