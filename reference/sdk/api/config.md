# `@freeharmony-sdk/config`

<!-- introduction -->
The config package's main entry. An application takes from it the document it holds for a remote and the toolkit
that changes it, the build, the search for a device, and what each model can do. It also reads a configuration file a
remote holds: its devices, activities, keys and screens, its infrared codes, and a drawing of each screen. It loads in
a browser or an Electron renderer as well as in Node; on Node, [its Node entry](config-node.md) carries all of it and
adds what reads the disk. The document toolkit and the Harmony Touch's own documents are namespaces of this entry, each
on a page of its own: [`recipe`](config-recipe.md) and [`harmonyTouch`](config-harmony-touch.md).
<!-- /introduction -->

<!-- Generated from the source comments by `make api-reference-write`: change the source, not this page, apart from the introduction above. -->

## A person's own device library, a shelf of copies

An entry is a whole device definition, copied onto a document rather than pointed at, and a document's device notes the entry and version it was copied from. One namespace, `library`, beside the toolkit's, since its short names, `check`, `open`, `compare`, are of an entry and not a document.

### `library`

A namespace: every name of [`library`](config-library.md), as `library.<name>`.

## Before a write

The checks a writer runs before anything is erased, the action queue's peak depth and the state table's sizing.

### `assertQueueFits`

```ts
function assertQueueFits(c: Container): void
```

Refuse a container whose own lists overflow the ring.

**This is a rail and not a warning**: a config that overflows is one the remote
accepts, whose checksums verify, which this project accounts for to the byte, and which quietly
does less than it says. The caller that matters is the config writer, so nothing reaches a
remote without passing this.

Uses [`Container`](#container).

### `assertStateTableConsistent`

```ts
function assertStateTableConsistent(c: Container): void
```

Refuse a container whose base slot 13 header does not add up.

**`narrow` and `wide` size the state variable storage and `count` does not**. The
firmware computes `narrow + 2 * wide` as the RAM the variables occupy, which is what the store's
own width arithmetic needs, and then **fills every byte above it with `0xFE` at each boot**. The
seeding loop runs first and over `count`, so a container whose `count` exceeds the sum seeds
variables into bytes the fill then paints over: they hold 65278 rather than what their record
says, and nothing anywhere reports it. Read in the firmware of the Harmony One and the Harmony 700.

Uses [`Container`](#container).

### `QueueError`

```ts
class QueueError extends Error {}
```

Lists of actions that do not fit the remote's queue of instructions, so the remote would not run them whole.

### `StateTableError`

```ts
class StateTableError extends Error {}
```

Base slot 13: how many state variables there are and how wide each one is. It opens with four 16 bit words,
`count`, `narrow`, `wide` and `narrow` again, and `count` entries of 24 bits each follow them.

The split is what the firmware's lookup uses: an index below `narrow` reads one byte and an
index at or above it reads two, so the width belongs to the index and not to the value.

## Building

The recipe a build starts from, the document an application holds for one remote. A build chooses the family that builds for the recipe's model, of either kind: a compiled family writes one configuration file, a document family, the Harmony Touch's, the documents its sync delivers.

**The one build an application makes**: a recipe in, the configuration or the documents a remote is sent out, the family chosen by the recipe's model.

### `buildFromRecipe`

```ts
function buildFromRecipe(json: unknown, sources: BuildSources): Built
```

The remote a recipe describes, built from nothing. Takes the recipe as parsed JSON and reads it, so a caller hands
over what it holds. **A build says no in three ways an application tells apart, on every model**:

* [`ComposeError`](#composeerror), the build refuses the document: the families refuse what they will not build with it or a
  subclass of it, [`support/refusal.ts`](../../../packages/config/src/support/refusal.ts), and so does the build for a document whose devices and activities make our
  record too large to carry, [`OUR_RECORD_MAX_BYTES`](#our_record_max_bytes), and for a document whose configuration the remote has no room
  for, `outgrownRoom`, naming the size built and the room there is;
* [`NotBuiltError`](#notbuilterror), what the document asks for is not built yet, each naming what it waits on. Not built yet: a model
  whose family builds nothing from a recipe yet; a field of version 2 the family does not read; a key the document
  chooses otherwise where the family builds no such choice, a held press or a double press on a key where it builds
  only a short one, and a sequence on a key where its family builds no sequence; on a Harmony Touch, a sequence as a
  step of an activity's start or end, and a setting its build does not write yet, such as its vibration; on a
  Harmony One, its welcome tour switched on; on a Harmony 600, 650 or 700, its Remote Assistant switched on; and our record on
  a model none of whose firmware builds is read for it, unless [`BuildSources.record`](#buildsources) leaves it out, which no model
  a family builds meets, every model's firmware being read for it;
* [`RecipeError`](#recipeerror), a source the caller must give is missing: an account for a Harmony Touch, and an archive for a
  device the document carries no definition of. The same class refuses a recipe that is not one, before any of this,
  a model no family serves, a skin to state, [`BuildSources.skin`](#buildsources), that is no printing of the document's model, and two
  devices carrying different definitions under one name, `carriedClash`, which the check lists in the same words.

**Asking beforehand.** Whether a model's documents build at all, the first of the not built cases and a model no
family serves, is answered before anything is built by [`capabilitiesOf`](#capabilitiesof), its `builds`, from the same question this
build asks; so an application offers a build only where that answer is true, rather than finding out from the error.

Uses [`BuildSources`](#buildsources), [`Built`](#built).

### `BuildSources`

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

What a build takes besides the recipe.

Uses [`CatalogueSource`](#cataloguesource), [`TouchAccount`](#touchaccount).

### `Built`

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

What a build gives: the configuration of a compiled family, or a document family's documents and pictures; and on
both, **the activities the build left out and why**, in the document's order, empty where every activity
takes part: each one the document switches off, and each one that uses no device, which is left out the same
way on every model. Said here because the bytes or documents built cannot say it: an activity left out is simply not
in them, and a person who switched one off and forgot, or removed its last device, would otherwise see it vanish
unexplained.

**And the names the build cut short**, `cutNames`, for the same reason: a device's or an activity's name too wide
for a place on the remote's screen is drawn as the longest start of it that fits with `..` after it, and the
document keeps the whole name, so the person sees on the remote what the document does not say. One entry per name
and place, in the order the build drew them; empty where every name is drawn whole, and always on a model whose
screens the build does not draw, the Harmony 300 and 350 and the Harmony Touch.

**And the remote's own words it drew in English for want of a translation**, `untranslated`: a build draws the
words that are no name a person gave, its menus' titles and its keys' words, in the language the document states,
from the family's file of that language, and a word that file lacks in English, each named once by its family,
language and key, [`shared/language.ts`](../../../packages/config/src/shared/language.ts). Empty for a document in English, the one language every family's words are
complete in, and always on a model whose screens the build does not draw.

Uses [`LeftOutActivity`](#leftoutactivity), [`CutName`](#cutname), [`Untranslated`](#untranslated), [`OurRecord`](#ourrecord-type), [`harmonyTouch.SyncDocuments`](config-harmony-touch.md#harmonytouchsyncdocuments), [`OwnPicture`](config-types.md#ownpicture).

### `builtDigest`

```ts
function builtDigest(built: Built): string
```

**A build's fingerprint**: the SHA-256 of what is sent, so two builds are the same exactly when their fingerprints
are. A configuration's is that of its bytes. A set of documents' is that of one text holding each document as JSON
in the order the build gives them, and each picture's address and the SHA-256 of its bytes, so a document or a
picture changed anywhere changes it.

Uses [`Built`](#built).

### `captureNumbers`

```ts
function captureNumbers(capture: LearnedCapture): string[]
```

**The numbers a capture reads as**, each as [`codeKey`](#codekey) writes one: the code `codeOfCapture` makes of it read by the
codec's own frame reader, `codeReadings`, the reader a takeover reads a kept code's first run with. None where the
reader reads no number out of it, which says nothing about whether the code works: a code is kept as captured.

So a capture can be held against what another receiver heard of the same press, number for number, and an
application can say what a learned code is where the reader knows it. Throws as `codeOfCapture` does.

Uses [`recipe.LearnedCapture`](config-recipe.md#recipelearnedcapture).

### `CODE_FROM_A_CONFIGURATION`

```ts
const CODE_FROM_A_CONFIGURATION = 'configuration'
```

**The source of a code kept from a configuration other software built**, [`RecipeLearnedCode.source`](#recipelearnedcode): what a takeover
writes on every code it keeps, so the code says where it came from for as long as a document holds it. Such a code
is what that software compiled, from Logitech's database where Logitech's compiler built it: no code learned from
hardware. The origin is information, kept per code, and limits nothing a person does with the code.

### `CODE_LEARNED`

```ts
const CODE_LEARNED = 'learned'
```

**The source of a code learned off a device's original remote**, [`RecipeLearnedCode.source`](#recipelearnedcode): what
`codeOfCapture` writes on every code it makes, so the code says where it came from for as long as a document holds
it, beside [`CODE_FROM_A_CONFIGURATION`](#code_from_a_configuration). Information, kept per code, which limits nothing. A device made of learned
commands, `recipe.learnedDevice`, carries it as its definition's source too.

### `CutName`

```ts
interface CutName {
  readonly owner: 'device' | 'activity';
  readonly id?: string;
  readonly name: string;
  readonly place: CutNamePlace;
  readonly drawn: readonly string[];
  readonly subscreen?: string;
}
```

**A name the build cut short, and where**: whose name it is, its id where the document gives one, the whole name as
the document holds it, the place, and the lines the place draws, the last of them ending in `..`. A name cut in two
places is two of these. **A subscreen's title** is the subscreen's own name: `name` and `id` are still its owner's,
the device or the activity it belongs to, and `subscreen` is the subscreen's whole name, the one cut. **A subscreen's
way back** names the screen above it: `subscreen` is the subscreen it is drawn on, and `drawn` the way back as cut.

Uses [`CutNamePlace`](#cutnameplace).

### `CutNamePlace`

```ts
type CutNamePlace =
  | 'device-list-row'
  | 'device-page-title'
  | 'help-question'
  | 'activity-menu-row'
  | 'start-up-screen'
  | 'working-screen-title'
  | 'subscreen-title'
  | 'subscreen-way-back';
```

**Where a name was cut**, by what a person holding the remote sees:

* `device-list-row`: the device's row or corner on a device list, the idle one and every activity's own;
* `device-page-title`: the title of the device's own pages;
* `help-question`: a question that names the device, of the Harmony One's power off help or of an activity's Help on
  the Harmony 600, 650, 665 and 700;
* `activity-menu-row`: the activity's row on the activity menu;
* `start-up-screen`: the screen drawn while the activity starts, "Starting" and its name;
* `working-screen-title`: the title of the activity's own screen while it runs;
* `subscreen-title`: the title of one of the device's or the activity's subscreens, which is the subscreen's own name,
  [`CutName.subscreen`](#cutname);
* `subscreen-way-back`: the way back of one of the device's or the activity's subscreens, `<` and the name of the
  screen above it, drawn under the key below the screen on the subscreen [`CutName.subscreen`](#cutname) names.

### `LEARNED_CLOSING_PAUSE_US`

```ts
const LEARNED_CLOSING_PAUSE_US = 50_000
```

**The silence `codeOfCapture` puts after a captured code's last flash where the code has no held run**, in
microseconds: 50 milliseconds. Chosen, not measured: meant to be long enough that a receiver takes the next code as a
new one and short enough that a press does not hold the remote up. Whether it is either for a given device is not
checked. A code with a held run closes on the pause the capture measured in front of its last frame instead.

### `LeftOutActivity`

```ts
interface LeftOutActivity {
  readonly id?: string;
  readonly name: string;
  readonly reason: LeftOutReason;
}
```

An activity a build left out: its id where it has one, its name, and why, [`LeftOutReason`](#leftoutreason).

Uses [`LeftOutReason`](#leftoutreason).

### `LeftOutReason`

```ts
type LeftOutReason = 'switched-off' | 'no-device';
```

**Why a build leaves an activity out**, a closed list an application words itself:

* `switched-off`: a person switched it off, [`RecipeActivity.enabled`](#recipeactivity);
* `no-device`: it uses no device, so there is nothing for it to switch on, put on an input or send a key to. **No
  device, no activity**: it is left out as a switched off one is, on every model, and never refused, since an
  activity is never invalid.

An activity both switched off and with no device is left out as `switched-off`, the person's own choice, which is
what switching it on again would answer first.

### `ModelMismatchError`

```ts
class ModelMismatchError extends RecipeError {
  /** The name the model was given, "Harmony One". */
  readonly named: string;
  /** The skin it was given, 59. */
  readonly skin: number;
  /** The model that skin is, by Logitech's name, "Harmony One EMEA". */
  readonly skinIs: string;
  /** The skins the name goes with, `[54]`: the skin to give beside the name, or none at all. */
  readonly namedSkins: readonly number[];
  constructor(
      named: string,
      skin: number,
      skinIs: string,
      namedSkins: readonly number[],
    );
}
```

**A model named by a name and a skin that are two different models**: "Harmony One" with skin 59, which is the Harmony
One EMEA. A refusal of its own, so that an application tells "these two do not go together" from a model that is not
built yet, [`NotBuiltError`](#notbuilterror), and from a name that is no Harmony at all, a plain [`RecipeError`](#recipeerror). Its sentence names both
models and the skin the name goes with, so a person can see which half to correct.

Uses [`RecipeError`](#recipeerror).

### `readRecipe`

```ts
function readRecipe(json: unknown): Recipe
```

A recipe out of parsed JSON, its shape checked: every field one a recipe has, every name a name, every
role one of the contract's, and a field of version 2 only in a document of version 2. Refused with the first thing
wrong, by where it is.

Uses [`Recipe`](#recipe).

### `RECIPE_VERSION`

```ts
const RECIPE_VERSION = 2
```

The version of the recipe's format this reads and writes, [`Recipe.version`](#recipe). Version 2 adds the fields of one shape
for every model, and changes the meaning of none, so a document of version 1 reads as before, but for a sequence
written out on its screen, which is read in no version: a sequence is one of the activity's own, of version 2.

### `RecipeError`

```ts
class RecipeError extends Error {}
```

A recipe that cannot be read, or names a model nothing here can build for.

### `recipeTarget`

```ts
function recipeTarget(recipe: Recipe): RecipeTarget
```

The model a recipe names, its skin and its definition, and the family that builds for it, chosen by the registry,
[`chooseByModel`](#choosebymodel): by its skin where given and by its name otherwise. Refused as a [`ModelMismatchError`](#modelmismatcherror) where a name
and a skin are two different models; as a [`RecipeError`](#recipeerror) with the registry's message where the table has no such
model, where a name is two skins' and none is given, and where no family serves the model's architecture; and
refused where the model's family is a
document family, the Harmony Touch's, which builds its documents from the recipe through its own members,
`HARMONY_TOUCH_FAMILY.readSetup` and `build`, rather than from a recipe target.

Uses [`Recipe`](#recipe), [`RecipeTarget`](#recipetarget-type).

### `SCREEN_COLOUR_KEYS`

```ts
const SCREEN_COLOUR_KEYS = ['red', 'green', 'yellow', 'blue'] as const
```

**The colour keys a screen entry may be, by the word a catalogue names each command**: what a colour
circle behind an entry may be named by, and the commands whose entry is its circle with its word on it unless the
document says otherwise. A family shades each as its own screens draw that key, `OneChoices.colourButtons` on the
Harmony One.

### `SCREEN_SYMBOL_KEYS`

```ts
const SCREEN_SYMBOL_KEYS: Readonly<Record<string, string>>
```

**The symbol keys a screen entry may be, and the icon each shows**: the four symbols of a games
console's pad, by the word a catalogue names each command, each with the icon of Material Design Icons that is its
symbol. An entry of one shows its symbol, with no word and no circle, unless the document says otherwise.

### `ScreenColourKey`

```ts
type ScreenColourKey = typeof SCREEN_COLOUR_KEYS[number];
```

One of the four colour keys by its name, [`SCREEN_COLOUR_KEYS`](#screen_colour_keys).

Uses [`SCREEN_COLOUR_KEYS`](#screen_colour_keys).

### `ScreenEntryLook` (type)

```ts
interface ScreenEntryLook {
  readonly shows: { readonly text: string } | { readonly icon: string } | 'nothing';
  readonly circle?: string;
}
```

**What a screen entry shows and what stands behind it, its defaults filled in**: `shows` the text, the
icon by its name, or nothing; `circle` a colour key by name or a `#rrggbb`, absent for none. `label` is the text a
build draws where the entry shows one, the label its own or its device's screen gives, `activityEntryLabel`.

### `screenEntryLook`

```ts
function screenEntryLook(
  entry: Pick<RecipeScreenCommand, 'command' | 'label' | 'icon' | 'blank' | 'circle'>,
  label: string,
): ScreenEntryLook
```

**An entry's look with its defaults filled in**, the one reading of the four members: what it states,
and where it states nothing, the default of the command it sends. **A colour key**, a command named as one of
[`SCREEN_COLOUR_KEYS`](#screen_colour_keys) is, compared without case, is its circle with its word on it; **a symbol key**, one of
[`SCREEN_SYMBOL_KEYS`](#screen_symbol_keys), its symbol with no word and no circle; every other entry its text with nothing behind it. What
shows and what stands behind are defaulted apart, so a colour key showing an icon keeps its circle and one stating no
circle keeps its word.

A family draws what it can of it: one that draws text alone draws the text and refuses a stated icon or circle as not
built, [`Family.buildsScreenIcons`](config-types.md#family) and [`Family.buildsScreenCircles`](config-types.md#family); a default it cannot draw is not stated, so it draws
the text.

Uses [`RecipeScreenCommand`](#recipescreencommand), [`ScreenEntryLook`](#screenentrylook-type).

### `TouchAccount`

```ts
interface TouchAccount {
  readonly context: OwnContext;
  readonly tuning?: { readonly DeviceProfileUri: string; readonly ContentProfileKey: Id };
  /**
   * **The provider's service whose line up the remote holds**, where it holds one: the first service the user's
   * favourites document names under the tuning device's profile key, the one the screens ask the line up of. A build
   * stating favourite channels files them under it and builds no line up, so a sync answers the remote's own 304 and
   * its add screen keeps offering the provider's channels; absent, they go under a service of ours with an empty line
   * up, `favouritesOfDocument`.
   */
  readonly lineUpService?: string;
}
```

What a set of ours takes from the account: Context's seven fields a Touch reads, and the address and key of the
tuning device's favourites documents. An application reads it off the remote and keeps it with its user's data,
never inside a document: it is the account's, and a document may be shared.

Uses [`OwnContext`](config-types.md#owncontext), [`harmonyTouch.Id`](config-harmony-touch.md#harmonytouchid).

### `unstatedChoices`

```ts
function unstatedChoices(json: unknown): readonly string[]
```

**The choices and the remote's settings a recipe leaves to its family's defaults**, by name, both in one list: each
choice the family makes that `choices` does not state, by its name there, and each setting the family states that
`settings` does not, by its name there, such as `GlowTime`. Empty where the recipe states every choice its family
makes and every setting its family states, which a reference recipe does, so that a default changed later cannot
change a reference without its recipe saying so. A family that makes no choice and states no setting answers empty;
a Harmony Touch, which makes no choice, answers the settings it leaves out.

**A setting is not a choice**, even where the family's builders keep it among their choices, as the Harmony One's keep
its screen light, [`FamilySettings.settingChoices`](config-types.md#familysettings): it is stated in the settings, and the family refuses it among the
choices, so it is not asked for there.

### `Untranslated`

```ts
interface Untranslated {
  readonly family: string;
  readonly language: string;
  readonly word: string;
}
```

**A word a build drew in English because the language it builds in has no such word**: the family's words it was
asked of, the language, and the word by its key in the family's file, `OneWords` or `FourSlotWords`.

## Editing it in place

The edits a configuration takes without changing its length, and the stamp a save gives it.

A device's power keys in device mode pointed at the long press version its configuration holds, and the long press versions read off it.

### `applyEdits`

```ts
function applyEdits(c: Container, edits: Edit[]): EditReport
```

Apply the edits to a copy of the container's bytes and recompute the trailer.

Refuses, in this order: a container whose own trailer checksum disagrees with its bytes, an edit
outside the blob, an edit touching the container frame, an edit no reader's claim covers, and two
edits on one byte. An empty list is the identity and gives the input back, which is the check that
this writes nothing of its own.

Uses [`Container`](#container), [`Edit`](#edit), [`EditReport`](#editreport).

### `clockStateEdits`

```ts
function clockStateEdits(c: Container, builtAt: string): Edit[]
```

The edits that stamp base slot 13's clock, which is the **second** place the build time is stored.

Base slot 13's first seven records are the firmware's own clock, and each one's
`first` is the corresponding field of base slot 3's timestamp in every container of the corpus.
So a config carried over with its old records carries a stale clock in two places, not one, and
[`timestampEdit`](#timestampedit) on its own leaves the remote's seconds, minute and hour set to whenever the input
was generated.

**Seven values are stamped and an eighth is derived**, which is the part that is easy to miss. The
year's maximum is that year plus one, where the other six maxima are fixed. Stamp the year without it and a config saved more than a year after it was built
declares a value outside the variable's own declared range: built in 2023 the year record is 23 with
a maximum of 24, and saving it in 2026 would write 26 into a range that stops at 24. This is a rail
taken from the format's own rule rather than from a remote seen to mishandle such a value.

The seven values come from `clockRecordFields`, the same encoder base slot 3 uses, rather than from
a second decomposition of the same string: that is the rule this project bans two copies of.

The transitions those records carry are **not** touched. They are structural, not date derived: on
the Harmony 880 and 885, the Harmony 525, the Harmony One and the Harmony 600, 650 and 700 the seven
records carry one skeleton in every container, the carry: the minute
adds one to the hour, the hour calls a list adding one to the day and the weekday, the day adds one to
the month and the month to the year, the other three carry nothing, and the only part that varies is
which action list the hour's `0x7F` names (the Harmony One's minute carries a second transition). On
the Harmony 300 and 350 the records carry none at all, so the remote's clock stops at the minute; a
save leaves that alone too.

Uses [`Container`](#container), [`Edit`](#edit).

### `Edit`

```ts
interface Edit {
  start: number;
  bytes: Uint8Array;
  /** Which structure asked for it. Reported back, and used in the refusals. */
  owner: string;
}
```

One same length replacement, as a blob offset.

### `EditError`

```ts
class EditError extends GspmError {}
```

What a caller may not do. Separate from [`GspmError`](#gspmerror) so an editor can catch only its own.

Uses [`GspmError`](#gspmerror).

### `EditReport`

```ts
interface EditReport {
  bytes: Uint8Array;
  /** Every run that differs from the input, in order, the trailer word included. */
  changed: { start: number; length: number }[];
}
```

A configuration after an edit, and every run of bytes the edit changed.

### `IntroductionTour` (type)

```ts
interface IntroductionTour {
  /**
   * `shown` when the list enters the tour's first screen, `skipped` when it calls the tour's exit
   * instead, which is the form Logitech's own compiler writes for a Harmony 600 and both Harmony 700
   * configurations measured and the form `skipIntroductionTour` produces.
   */
  state: 'shown' | 'skipped';
  /** The base slot 10 list that marks the tour started and then enters it or skips it. */
  list: number;
  /** The state variable that list sets to 1, which no other `0x80 + v` write in an action list sets. */
  variable: number;
  /** The tour's first screen, where the list enters one; a skipped tour names none. */
  mode?: number;
  /** How many screens the tour is, walking every mode its screens enter. */
  modes: number;
  /** The list the tour's last screen runs, which is how the tour ends. */
  exit: number;
}
```

Where a configuration's introduction tour starts and how it ends, as [`introductionTour`](#introductiontour) found it.

### `introductionTour`

```ts
function introductionTour(c: Container): IntroductionTour
```

Find the introduction tour a configuration opens after every reload, and whether it is skipped.

**What the tour is**: ten screens, `Welcome to your Harmony 650 remote` to `You can now
enjoy your entertainment system`, which a Harmony 650 was seen opening after a write, when the
configuration is reloaded. It is started by one list of two instructions, **set a variable
to 1, then enter the tour's first screen**, and it ends when its last screen runs one list, the
list that returns the remote to its Remote Assistant screen. The variable is seeded 0, and that exit
route calls the tour itself while it is 0, which is why the tour sets it first.

**Logitech's compiler writes the same list in a second form**, set the variable and then call the
exit, so the tour is never entered: on a Harmony 600's configuration and both Harmony 700 configurations
measured, lists 364 and 1157, where on a Harmony 650's configuration and another 600's it enters the tour. So the
edit below produces the vendor's own form rather than one of ours.

Found structurally rather than by number: a two instruction list `[0x80 + v := 1, x]` whose
variable no other `0x80 + v` write in an action list sets, where `x` either enters a mode whose screens reach exactly
one list between them, or calls a list that exactly one set of screens reaches in that way.

Uses [`Container`](#container), [`IntroductionTour`](#introductiontour-type).

### `localTimestamp`

```ts
function localTimestamp(when: Date): string
```

A local wall clock timestamp for [`saveEdits`](#saveedits), from a `Date`.

**The one place a timezone enters this codec**, and deliberately: the record carries no zone, the
remote displays it as the time of day, so a save wants the wall clock of whoever is saving rather
than UTC. `clockRecord` stays zone free on the way back out, which is what keeps the golden
vectors independent of where the tests run, so the two are not symmetrical on purpose.

**Which zone Logitech stamps in is open, and it does not look like the saver's**: a
MyHarmony sync of the Harmony 650 stamped 14:32:27 and the remote was read at 14:34:08 UTC on the
same day, so that stamp was within two minutes of UTC and could not have been the local time of
the computer that synced it, two hours later. Other Logitech stamps sit an hour or more from UTC either way, so no
single zone explains all of them. This stays local until the remote's own display says otherwise.

### `LongPressDirection`

```ts
type LongPressDirection =
  | 'on'
  | 'off'
  | 'toggle';
```

Which way a long press version switches its device: on, off, or both, a toggle.

### `LongPressVersion`

```ts
interface LongPressVersion {
  /** The device, as its power variable's name spells it. */
  readonly device: string;
  /** The device's infrared group. */
  readonly group: number;
  /** The long press version's record in the group. */
  readonly record: number;
  readonly direction: LongPressDirection;
  /** How many frames it holds, `blockCopies`. */
  readonly frames: number;
  /** The ordinary presses of the same code: the group's records with a held block whose frames it cycles. */
  readonly presses: readonly number[];
  /** How many frames one ordinary press holds, the most of `presses`. */
  readonly pressFrames: number;
  /**
   * The records the other direction of the switch sends that carry the same code as a press of their own, which
   * makes the short press that direction's power key; empty for a toggle.
   */
  readonly otherDirection: readonly number[];
}
```

A power step a configuration sends as a long press version, read off the configuration alone.

Uses [`LongPressDirection`](#longpressdirection).

### `longPressVersions`

```ts
function longPressVersions(c: Container): LongPressVersion[]
```

**Every power step the configuration sends as a long press version**, by its device: the records a device's
power variable's transitions send, each with one block, no held or tail block, and the frames of an ordinary press
of its own group cycled to more than that press holds. A record both directions send is a toggle's. A device whose
power steps are its presses without their lead in has none, and neither has a long press version whose code no
ordinary press of its group carries, since then no key of the device sends its short press.

Generic over the configurations it reads: the transitions, the action lists and the infrared records read alike
on every architecture `deviceVariables` and [`irGroups`](#irgroups) read, and it was measured on Logitech's compiles for the
Harmony One, the Harmony 600, 650 and 700 and the Harmony 880 and 885, and on the Harmony 300 and 350's.

Uses [`Container`](#container), [`LongPressVersion`](#longpressversion).

### `pointPowerKeysAtLongPress`

```ts
function pointPowerKeysAtLongPress(c: Container): PowerKeysPointed
```

**Point each device's device mode power keys at the long press version the configuration already holds**, a
configuration read off a remote or any other: for every long press version [`longPressVersions`](#longpressversions) finds, the
device mode screen keys of its device whose own send list sends the ordinary press alone get that send's record
changed to the long press version. The edits are returned for [`applyEdits`](#applyedits) or [`saveEdits`](#saveedits), with what changed
and what was left and why; a configuration with no such key gives no edits, and so does one already pointed.

Refused, as an [`EditError`](#editerror), on a configuration whose family states no [`Family.longPressPowerKeys`](config-types.md#family), naming the
family or, where none serves it, its architecture. A key is left, and reported, where its code is a hard key's,
where two ordinary presses carry it, where the other direction sends it as a press, where its list is not the
family's send shape, and where anything but this device's screen keys runs its list.

Uses [`Container`](#container), [`PowerKeysPointed`](#powerkeyspointed).

### `PowerKeyLeft`

```ts
interface PowerKeyLeft {
  readonly device: string;
  readonly group: number;
  readonly direction: LongPressDirection;
  /** The key concerned, where the reason is about one key. */
  readonly scan?: number;
  readonly reason: string;
}
```

A long press version whose keys are left as they are, with why.

Uses [`LongPressDirection`](#longpressdirection).

### `PowerKeyPointed`

```ts
interface PowerKeyPointed {
  readonly device: string;
  readonly group: number;
  readonly direction: LongPressDirection;
  /** The key: its page, an index into `modePages`, and its scan code. */
  readonly page: number;
  readonly scan: number;
  /** The send list the key reaches, its own or the one its own calls, whose send changes. */
  readonly list: number;
  /** The record it sent, the ordinary press, and the one it sends now, the long press version. */
  readonly from: number;
  readonly to: number;
}
```

A device mode screen key pointed at a long press version.

Uses [`LongPressDirection`](#longpressdirection).

### `PowerKeysPointed`

```ts
interface PowerKeysPointed {
  /** The same length edits, for `applyEdits` or `saveEdits`; empty where nothing is to change. */
  readonly edits: Edit[];
  readonly pointed: readonly PowerKeyPointed[];
  readonly left: readonly PowerKeyLeft[];
}
```

What [`pointPowerKeysAtLongPress`](#pointpowerkeysatlongpress) would change and what it leaves.

Uses [`Edit`](#edit), [`PowerKeyPointed`](#powerkeypointed), [`PowerKeyLeft`](#powerkeyleft).

### `saveEdits`

```ts
function saveEdits(c: Container, edits: Edit[], builtAt: string): EditReport
```

Apply the edits **as a save**: everything [`applyEdits`](#applyedits) does, plus every field the build time owns.

Uses [`Container`](#container), [`Edit`](#edit), [`EditReport`](#editreport).

### `setPageListEntry`

```ts
function setPageListEntry(
  c: Container,
  page: number,
  index: number,
  entry: Pick<TaggedEntry, 'tag' | 'operand' | 'opcode'>,
): Edit[]
```

One entry of one mode page's tagged list, **and its copy**.

The rail this exists for. Every page's list has a second copy in the pool, which
nothing reads and which an emitter still has to reproduce; an editor that changed one and not the
other would produce a file the remote accepts and every check here passes. So both are written,
and a caller cannot ask for only one.

Opcode `0x7F` is refused in either copy. It is the one field the two are allowed to disagree on,
because they name different base slot 10 entries holding identical action lists, so writing one
value into both would break exactly the thing this function exists to preserve.

Uses [`Container`](#container), [`TaggedEntry`](config-types.md#taggedentry), [`Edit`](#edit).

### `setParameter`

```ts
function setParameter(c: Container, group: number, index: number, value: number): Edit[]
```

One `u16` of one parameter group.

The group's own length is what the firmware demands: a group of a different length is
silently replaced by compiled in defaults, and a group index does not port between architectures.
Neither is at risk here, since nothing can change a length, but both are why the index is checked
against the group's own count rather than against the section.

Uses [`Container`](#container), [`Edit`](#edit).

### `setPowerOnDelay`

```ts
function setPowerOnDelay(c: Container, group: number, tenths: number): Edit[]
```

One device's power on delay, on the architectures that inline it.

**The smallest change this format admits**: one byte per copy, in place, moving nothing and restamping no
count. The instruction
is the single `0x7C` at the top level of the action list that device's `Power` variable runs on
its 0 to 1 transition, `powerOnInstructions`.

**`tenths` is capped at 100, which no inline power on delay here exceeds, not a field width.** A byte
holds 255, and the enqueueing worker folds two consecutive quantities for one device by taking the
larger **except** at 100, where it pushes a second entry instead. No inline power on delay
in Logitech's configurations of the Harmony 880 and 885, the Harmony 525 or the Harmony One exceeds 100,
and a larger one spelled out would be a length change and not a byte
edit. Logitech's compiler does write a single `0x7C` above 100 for a sequence's pause on the Harmony
One, and the configuration a Harmony 350 arrived with holds one of 170 in its activity's start,
but whether the remote honours one is unmeasured, so a caller asking for one here is asking for something
this function cannot honestly do. The same configuration spells that television's own power on delay as
two instructions, 100 and 70, which `powerOnInstructions` does not report and this does not edit.

**Where a family keeps another copy that a key reaches, this changes it too**, asking [`Family.powerOnDelayCopies`](config-types.md#family).
On the Harmony 300 and 350 Watch TV switches a device with one power code on by calling that code's list
and a `0x7C` of its own, so the delay is written twice; a device with separate codes is switched through its
`Power` variable and has the one copy.

**What it will not tell you is whether the delay does anything**. The quantity holds
back the next command to its own device and nothing else, so in an activity that sends that device
only its power code the value is inert however large it is. That is a question about an activity
rather than about a device, `powerOnDelayReach` answers it, and it deliberately does not gate this
edit: a delay that is inert in one activity may not be in another.

Uses [`Container`](#container), [`Edit`](#edit).

### `setTimerDuration`

```ts
function setTimerDuration(c: Container, index: number, seconds: number): Edit[]
```

A timer's duration, in seconds.

Uses [`Container`](#container), [`Edit`](#edit).

### `skipIntroductionTour`

```ts
function skipIntroductionTour(c: Container): Edit[]
```

The edit [`introductionTour`](#introductiontour) describes: the tour list's enter becomes a call to its exit.

Uses [`Container`](#container), [`Edit`](#edit).

### `timestampEdit`

```ts
function timestampEdit(c: Container, builtAt: string): Edit[]
```

The edit that stamps base slot 3's record with `builtAt`.

Seven bytes, and the day of week is **computed** rather than taken from the caller, because both
parsers refuse a record whose weekday disagrees with its date. So a caller cannot
produce a record this project's own readers would reject, which is the closure worth having here.

Exported on its own as well as through [`saveEdits`](#saveedits), so a caller who wants to see it in the edit
list before applying it can, and so it goes through exactly the same rails as any other edit.

Uses [`Container`](#container), [`Edit`](#edit).

## Finding a device

Across every source at once, and fetched as a definition a document carries.

The words a document takes for an activity's type and for the screen it opens on, each a list an application offers a choice from: the types are every model's, and the screens are those of the models that have a choice of them, the Harmony Touch's so far.

### `ACTIVITY_ROLE_NAMES`

```ts
const ACTIVITY_ROLE_NAMES = ['Display', 'Volume', 'ChannelChanging', 'PlayMovie', 'PlayMedia', 'PlayGame'] as const
```

The roles a device can have in an activity, by the names Logitech's contract gives their role types,
[`reference/logitech/data-model/model.md`](../../logitech/data-model/model.md). A device listed with **none** of them is a pass through device, the
contract's `PassThroughActivityRole`: one the signal passes through unaltered, an HDMI switch or an
amplifier that only routes the picture. MyHarmony states it as a role of its own; here it is the
empty list, because it has none of the roles and the compile gives it nothing a role would.

### `ACTIVITY_START_SCREENS`

```ts
const ACTIVITY_START_SCREENS = ['Commands', 'Favorites', 'Gesturepad'] as const
```

The start screens an activity of ours may open on. `Commands` is the command list, the screens' fallback for any
value whose condition fails, `activities-and-buttons.md`, the table under "An activity: what it is made of".
`Favorites` and `Gesturepad` were added for the whole test setup, [`setup.ts`](../../../packages/config/src/families/harmony-touch/setup.ts), whose Watch TV opens on its
favourites and Watch a Blu-ray on its gesture screen: each is written only where what it needs is, the favourites
only on the tuning default activity with a channel changing role, the gesture screen only on a map with gestures,
`composeTouchActivity`. The others (Numpad, Trackpad, Nowplaying) each need something of the activity this composer
does not write, so they are refused until it does.

**On the main entry too**, as the words a document's activity may open on, `ActivityChanges.opensOn`, for an
application to offer a choice from: the Harmony Touch's, the one model with a choice of screens so far. On a model
with no screen a change refuses any of them as not on this model, and on a model whose screens are not named yet
it answers not built.

### `ACTIVITY_TYPES`

```ts
const ACTIVITY_TYPES = [
  'NotSpecified', 'WatchTV', 'WatchDvd', 'PlayGame', 'ListenToMusic', 'Custom', 'SurfWeb', 'WatchNetflix', 'MakeVideoCall',
  'WatchAppleTV', 'WatchRoku', 'PCTV', 'SmartTV', 'WatchFireTV', 'ListenToSonos', 'WatchApp', 'ListenToSpeaker',
] as const
```

Every type an activity may be, in Logitech's order. An application offers a choice from this list; `Custom` is the
one for an activity that is none of the others. A document of any model takes every one of them; a type a model's
build does not make yet is listed by `recipe.check` as `not-built`, as the Harmony Touch's build lists every type
but `Custom`, `WatchTV`, `WatchDvd`, `ListenToMusic` and `PlayGame`.

### `ActivityRoleName`

```ts
type ActivityRoleName = (typeof ACTIVITY_ROLE_NAMES)[number];
```

A role a device plays in an activity, in Logitech's word for it.

Uses [`ACTIVITY_ROLE_NAMES`](#activity_role_names).

### `ActivityTypeName`

```ts
type ActivityTypeName = (typeof ACTIVITY_TYPES)[number];
```

One of [`ACTIVITY_TYPES`](#activity_types).

Uses [`ACTIVITY_TYPES`](#activity_types).

### `AnyFamily`

```ts
type AnyFamily = Family | DocumentFamily;
```

A family of either kind: `kind` tells them apart.

Uses [`Family`](config-types.md#family-type), [`DocumentFamily`](#documentfamily).

### `ARCHIVE_RELEASE`

```ts
const ARCHIVE_RELEASE = '20261110'
```

The release of the archive the libraries' measurements over the whole of it were made at. A source reads the newest
release unless it is given one; this is the one to hand in to read what was measured.

### `archiveReleases`

```ts
async function archiveReleases(options: Pick<NetworkArchiveOptions, 'fetch' | 'cache'>): Promise<string[]>
```

**The releases of the archive the publisher offers**, newest first, by their tags: what an application shows a
person who wants another release than the newest, and what a source reads the newest from. Fetched through the
application's own fetch and kept in its cache; where the fetch fails, the list the cache last kept is given, and
where it keeps none, the fetch's own refusal is thrown. A list naming no release is refused.

Uses [`NetworkArchiveOptions`](#networkarchiveoptions).

### `CarriedDevice`

```ts
interface CarriedDevice {
  readonly source: string;
  readonly entry: string;
  readonly definition: RecipeDefinition;
  /** The protocol definitions the definition's commands name, as the archive's protocol files hold them. */
  readonly protocols: readonly Readonly<Record<string, unknown>>[];
  /**
   * The release of the catalogue the definition was fetched at, where the source states one: the archive over the
   * network names its release by its tag. Kept with the definition, `RecipeDefinition.release`.
   */
  readonly release?: string;
  /**
   * **What the source holds of the device and did not carry, each with why**, in plain words: a command by its name,
   * or with no command a part of the device's definition. Absent where everything was carried, as from the archive.
   * Logitech's service serves a code with no definition of its family, so a command whose family our rhythm table does
   * not rebuild is not carried and named here, and never guessed.
   */
  readonly notCarried?: readonly { readonly command?: string; readonly reason: string }[];
}
```

A device as a document carries it: where it came from, and its definition with the protocol definitions its
commands are written in. `recipe.addDevice` takes one.

Uses [`RecipeDefinition`](config-types.md#recipedefinition).

### `chooseByModel`

```ts
function chooseByModel(asked: ModelNamed): ModelChoice
```

The model asked about and the family that builds for it, either kind, by its skin where given and by its name
otherwise. **Refuses**, through [`NoFamilyError`](#nofamilyerror) and naming the model: a skin no model has, a name no model has, a
name and a skin that disagree, a name two skins share and no skin given, and a model whose architecture no family
serves.

Uses [`ModelNamed`](#modelnamed), [`ModelChoice`](#modelchoice).

### `DeviceCache`

```ts
interface DeviceCache {
  get(key: string): Promise<Uint8Array | undefined>;
  set(key: string, value: Uint8Array): Promise<void>;
}
```

Where a network source keeps what it fetched, so a device asked for twice is fetched once. The application's:
a folder, a browser's storage, or nothing at all in a test. Keys are the paths the source asked for.

### `DeviceQuery`

```ts
interface DeviceQuery {
  readonly manufacturer?: string;
  readonly model?: string;
  /** The kind of device, by the catalogue's own name for it: `Television`, `StereoReceiver`. */
  readonly type?: string;
  /** The most results wanted over all sources together; absent is a source's own bound. */
  readonly limit?: number;
}
```

What a person typed to find a device: the manufacturer and the model number as text, typing errors allowed,
and the kind of device where they chose one. A field left out is not asked about, so a model typed alone is searched
for under every manufacturer, where a source can.

### `DeviceSearch`

```ts
interface DeviceSearch {
  readonly found: readonly FoundDevice[];
  readonly failed: readonly { readonly source: string; readonly message: string }[];
}
```

One search over every source at once: the results of all of them in one list, best first, each naming
its source. A source that fails does not fail the search; what it said is in `failed`.

Uses [`FoundDevice`](#founddevice).

### `DeviceSource`

```ts
interface DeviceSource {
  /** What a result shows as its origin: `archive`, `logitech`, `library`. */
  readonly name: string;
  find(query: DeviceQuery): Promise<FoundDevice[]>;
  fetch(found: FoundDevice, options?: { readonly version?: string }): Promise<CarriedDevice>;
}
```

One place devices are found. `find` answers from the source's index and `fetch` brings one result's definition;
both are asynchronous because two of the four sources are on the network.

Uses [`DeviceQuery`](#devicequery), [`FoundDevice`](#founddevice), [`CarriedDevice`](#carrieddevice).

### `DocumentFamily`

```ts
interface DocumentFamily<T extends DocumentTypes = DocumentTypes> {
  readonly kind: 'document';
  /** For a refusal or a report: the models this family serves, as a person names them. */
  readonly name: string;
  /** A setup file read and checked, refused where it is not one this family builds from. */
  readSetup(json: unknown): T['setup'];
  /** The documents built from a setup alone, with no document of Logitech's as input. */
  build(setup: T['setup'], sources: T['sources']): T['documents'];
  /**
   * The pictures of ours a set built from a setup carries beside its documents, at the addresses the documents make
   * the remote ask for them: a build is the documents and these together.
   */
  buildPictures(setup: T['setup']): readonly T['picture'][];
  /** The configuration with no device and no activity, made from the documents a remote holds. */
  empty(documents: T['documents']): T['documents'];
  /** The documents with a device of ours added. */
  withDevice(documents: T['documents'], device: T['device']): T['documents'];
  /** The documents with an activity of ours added. */
  withActivity(documents: T['documents'], activity: T['activity']): T['documents'];
  /** The documents with devices and activities taken out, with everything that names them. */
  without(documents: T['documents'], removal: T['removal']): T['documents'];
  /** The documents with favourites composed from a description, and the pictures of ours they ask for. */
  withFavourites(documents: T['documents'], favourites: T['favourites']): { readonly documents: T['documents']; readonly pictures: readonly T['picture'][] };
  /** The documents with the remote's settings changed as a description says. */
  withSettings(documents: T['documents'], settings: T['settings']): T['documents'];
  /** The documents read as the remote reads them. */
  read(documents: T['documents']): T['configuration'];
  /** What the remote would refuse in the documents, empty where a sync may deliver them. */
  check(documents: T['documents']): readonly T['finding'][];
  /**
   * The family's maps, `maps.ts`: the same interface a compiled family carries, `Family.maps`, so the
   * places, the default maps and their resolving are asked the same way of every model. Absent where the family states
   * none yet, as the Harmony Touch's family does.
   */
  readonly maps?: FamilyMaps;
  /**
   * The remote's own settings a document may state, `settings.ts`: the same interface a compiled family carries,
   * `Family.settings`, so which settings a model has is asked the same way of every model. Absent where the family's
   * build reads none from a document.
   */
  readonly settings?: FamilySettings;
  /**
   * What the build from a recipe refuses that only the person can settle, `BuildRefusal`, and the notes beside it: the
   * same member a compiled family carries, `Family.buildRefusals`, so `check` asks it the same way of every model.
   */
  readonly buildRefusals?: (
    recipe: Recipe,
    skin: number,
    catalogue: CatalogueSource | undefined,
  ) => readonly BuildRefusal[];
  /**
   * **Whether the family's build from a recipe builds a device's favourite channels**, `Recipe.favourites`: the same
   * member a compiled family carries, `Family.buildsFavourites`, so the toolkit's change of them asks it the same way of
   * every model. True on the Harmony Touch's, whose build writes them into its three favourites documents. Absent where
   * the build writes none. The question is the registry's, `buildsFavourites`.
   */
  readonly buildsFavourites?: true;
  /**
   * **Whether the family's build from a recipe draws an activity's own icon**, `RecipeActivity.icon`: the same member a
   * compiled family carries, `Family.buildsActivityIcons`. True on the Harmony Touch's, whose build draws it into the
   * activity's own picture and its twin and names them in the activity list. The question is the registry's,
   * `buildsActivityIcons`.
   */
  readonly buildsActivityIcons?: true;
  /**
   * **Which of a person's values of how one command is sent the family's build from a recipe builds**, version 2's
   * `RecipeSending`: the same member a compiled family carries, `Family.buildsSending`, so the reader's table of who
   * reads what, `VERSION_TWO`, the guard over it and `check` ask it the same way of every model. The Harmony Touch's
   * states `holdMs` alone, written as the `Duration` of each step of the device's own lists that sends the command, and
   * its build refuses a hold on a command a key, a screen entry, a sequence, an activity's own step or a channel's digit
   * also sends, since no `Duration` reaches the engine there, `families/harmony-touch/hold.ts`. A value it does not
   * state is refused as not built. The question is the registry's, `buildsSending`.
   */
  readonly buildsSending?: readonly RecipeSendingValue[];
  /**
   * **How far each value of `buildsSending` may go**, `SendingRange`: the same member a compiled family carries,
   * `Family.sendingRanges`, so a change and an application ask it the same way of every model. The Harmony Touch's
   * states none: nothing read in its engine puts a ceiling on a hold, so its hold has the reader's floor alone.
   */
  readonly sendingRanges?: SendingRanges;
  /**
   * **The languages a document of this family may state for the remote's own words**, English first: the same member a
   * compiled family carries, `Family.languages`, so which languages a model takes is asked the same way of every model.
   * The Harmony Touch's are the languages its firmware has the screens' words in, written in Latin letters, and its build
   * writes the one a document states into the Context, `families/harmony-touch/language.ts`. Absent where the family's
   * build writes no language.
   */
  readonly languages?: () => readonly string[];
  /**
   * **A setup made with other software, taken over from the documents a remote holds**: what `beginTakeover` and
   * `finishTakeover` ask where they are given documents, so an application calls the same two functions for every model.
   * `begin` reads the documents into a takeover that keeps them, `Takeover.documents`; `finish` makes the document of
   * version 2 from them and the person's choices, with what it could not carry. Absent where the family takes nothing
   * over yet.
   *
   * **`finish` is handed the toolkit it makes the document with**, `DocumentTakeoverTools`, rather than importing it:
   * the toolkit stands on the recipe's reader, which stands on the registry, which holds the family, so a family
   * module that loaded the toolkit itself would close that circle and find the recipe's classes not yet made.
   */
  readonly takeover?: {
    begin(documents: TakeoverDocuments): Takeover;
    finish(
      takeover: Takeover,
      choices: TakeoverChoices,
      tools: DocumentTakeoverTools,
    ): TakenOver;
  };
}
```

A family whose remotes are given documents. Every change returns the whole set, the
documents it changed in place of the ones it was given and every other as given, so a caller never merges.
Each member refuses what the family's composer or reader refuses, with that refusal.

Uses [`DocumentTypes`](#documenttypes), [`FamilyMaps`](config-types.md#familymaps), [`FamilySettings`](config-types.md#familysettings), [`Recipe`](#recipe), [`CatalogueSource`](#cataloguesource), [`BuildRefusal`](config-types.md#buildrefusal), [`RecipeSendingValue`](#recipesendingvalue), [`SendingRanges`](config-types.md#sendingranges), [`TakeoverDocuments`](#takeoverdocuments), [`Takeover`](#takeover), [`TakeoverChoices`](#takeoverchoices), [`DocumentTakeoverTools`](config-types.md#documenttakeovertools), [`TakenOver`](#takenover).

### `DocumentTypes`

```ts
interface DocumentTypes {
  /** A set of the remote's documents, the whole set a remote holds or is to be given. */
  readonly documents: unknown;
  /** A setup the family builds from, as its own reader of a setup file gives it. */
  readonly setup: unknown;
  /** What building from a setup takes besides the setup: an archive, an account. */
  readonly sources: unknown;
  /** A device as a description states it. */
  readonly device: unknown;
  /** An activity as a description states it. */
  readonly activity: unknown;
  /** What to take out: devices and activities, by the ids the documents give them. */
  readonly removal: unknown;
  /** Favourites as a description states them. */
  readonly favourites: unknown;
  /** A picture of ours that goes with the documents, at the address the remote asks for it. */
  readonly picture: unknown;
  /** The remote's settings as a description states them. */
  readonly settings: unknown;
  /** The documents read: what the remote will do with them. */
  readonly configuration: unknown;
  /** One thing the check finds the remote would refuse or ignore. */
  readonly finding: unknown;
}
```

The types a document family works in, each the family's own.

### `familyKind`

```ts
function familyKind(family: AnyFamily): 'compiled' | 'document'
```

A family's kind, [`Family.kind`](config-types.md#family) or [`DocumentFamily.kind`](#documentfamily), which every family states.

Uses [`AnyFamily`](#anyfamily).

### `familyOfModel`

```ts
function familyOfModel(asked: ModelNamed): AnyFamily
```

The family that builds for a model, either kind, or a refusal naming the model, [`chooseByModel`](#choosebymodel).

Uses [`ModelNamed`](#modelnamed), [`AnyFamily`](#anyfamily).

### `fetchDevice`

```ts
async function fetchDevice(
  sources: readonly DeviceSource[], found: FoundDevice, options?: { readonly version?: string },
): Promise<CarriedDevice>
```

Fetch one result's definition from the source that found it; `version` chooses among [`FoundDevice.versions`](#founddevice).
Refused, as an [`ArchiveError`](#archiveerror), where the result names a source that was not handed in: a result is only good with
the sources it came from.

Uses [`DeviceSource`](#devicesource), [`FoundDevice`](#founddevice), [`CarriedDevice`](#carrieddevice).

### `findDevices`

```ts
async function findDevices(sources: readonly DeviceSource[], query: DeviceQuery): Promise<DeviceSearch>
```

Ask every source for a device: all of them at once, their results in one list, best first and then by
manufacturer and model so that the order is the same on every run, cut to the query's limit. A source that throws
is named in `failed` with what it said and the others' results stand, since one source being away is the ordinary
case and not a reason to show nothing.

Uses [`DeviceSource`](#devicesource), [`DeviceQuery`](#devicequery), [`DeviceSearch`](#devicesearch).

### `FoundDevice`

```ts
interface FoundDevice {
  /** The name of the source it came from, `DeviceSource.name`, which is what a result shows as its origin. */
  readonly source: string;
  /** The source's own name for the device, `<manufacturer>/<file>` in the archive; what a document keeps as `device`. */
  readonly entry: string;
  readonly manufacturer: string;
  readonly model: string;
  /** The kind of device, where the source states one. */
  readonly type?: string;
  /** How well it fits what was typed, from 0 to 1, 1 an exact match. Results come best first. */
  readonly match: number;
  /** The versions of its code set, where the source holds several; the first is the one fetched unless another is asked for. */
  readonly versions?: readonly string[];
  /**
   * The name a person gave the device, for a result of their own library, where two entries of one model are told
   * apart by it; absent for a result of a catalogue.
   */
  readonly name?: string;
}
```

One result of a search: enough to show in a list and to fetch the device by.

### `ModelChoice`

```ts
interface ModelChoice {
  readonly skin: number;
  /** The model table's record, or undefined for a model `MODELS_OUTSIDE_THE_TABLE` names. */
  readonly model: Model | undefined;
  readonly family: AnyFamily;
}
```

What choosing by model found: the skin, the model table's record where it has one, and the family.

Uses [`Model`](base.md#model), [`AnyFamily`](#anyfamily).

### `ModelIndexOptions`

```ts
interface ModelIndexOptions {
  /** Called after each model index held, fetched or found in the cache: how many of how many, and their bytes. */
  readonly onProgress?: (progress: { readonly done: number; readonly total: number; readonly bytes: number }) => void;
  /** Stops the fetch: no model index is asked for after it is aborted, and those already asked for are kept. */
  readonly signal?: AbortSignal;
  /** How many model indexes are asked for at once, `MODEL_INDEX_PARALLEL` unless given. */
  readonly parallel?: number;
}
```

How the model indexes are fetched: how far it is, when to stop, and how many at a time.

### `ModelIndexStatus`

```ts
interface ModelIndexStatus {
  /** The release they are of. */
  readonly release: string;
  /** How many manufacturers the release's top index names, each with one model index. */
  readonly total: number;
  /** How many of those model indexes the cache holds. */
  readonly held: number;
  /** The bytes of the model indexes the cache holds. */
  readonly bytesHeld: number;
  /**
   * About how many bytes all of them are: those held as they are, and each one not held by the number of devices the
   * top index counts for its manufacturer at `MODEL_INDEX_BYTES_PER_DEVICE`.
   */
  readonly bytes: number;
  /** Every one of them is held, so a search by the model alone is answered. */
  readonly complete: boolean;
}
```

Whether the model indexes of a release are in the cache, and how large they are: what an application shows a person
before and while they fetch them, [`NetworkArchiveSource.fetchModelIndex`](#networkarchivesource-type).

### `modelName`

```ts
function modelName(model: Model): string
```

Logitech's name for a model record: "Harmony 650" for the record called "650".

Uses [`Model`](base.md#model).

### `ModelNamed`

```ts
interface ModelNamed {
  readonly name: string;
  readonly skin?: number;
}
```

A model as it is asked about: Logitech's name, "Harmony 650", and the skin where known.

### `NetworkArchiveOptions`

```ts
interface NetworkArchiveOptions {
  /** Fetch one URL's bytes; refuses by throwing, which a search reports for that source and goes on with the others. */
  readonly fetch: (url: string) => Promise<Uint8Array>;
  readonly cache: DeviceCache;
  /** The archive release to read, by its tag; absent is the newest the publisher lists, `archiveReleases`. */
  readonly release?: string;
}
```

What the network's archive source is given: the application's way to fetch a URL, its cache, and which release it reads.

Uses [`DeviceCache`](#devicecache).

### `NetworkArchiveSource` (type)

```ts
interface NetworkArchiveSource extends DeviceSource {
  /** The release this source reads: the one it was given, or the newest the publisher lists, asked once. */
  readonly release: () => Promise<string>;
  /**
   * **Whether every manufacturer's model index of the release is in the cache, and how large they are.** Reads the
   * manifest and the top index, fetched once as any search fetches them, and asks the cache for each model index; it
   * fetches no model index.
   */
  readonly modelIndex: () => Promise<ModelIndexStatus>;
  /**
   * **Fetch the model index of every manufacturer of the release into the cache**, the download a search by the
   * model alone needs, which only a person's asking starts. A model index the cache holds is not fetched again, so a
   * fetch that was stopped or failed takes up where it was; `options.parallel` are asked for at once, through the
   * application's own fetch, each kept as it comes. Resolves with where it ended, complete or stopped; a model index
   * that does not come stops the fetch once those asked for have come, and its refusal is thrown, the others kept.
   */
  readonly fetchModelIndex: (options?: ModelIndexOptions) => Promise<ModelIndexStatus>;
}
```

The archive over the network as a source, which also says which release it reads.

Uses [`DeviceSource`](#devicesource), [`ModelIndexStatus`](#modelindexstatus), [`ModelIndexOptions`](#modelindexoptions).

### `networkArchiveSource`

```ts
function networkArchiveSource(options: NetworkArchiveOptions): NetworkArchiveSource
```

The archive over the network as a source: `find` and `fetch` as the archive on disk answers them, from files
fetched through `options.fetch` and kept in `options.cache`.

Uses [`NetworkArchiveOptions`](#networkarchiveoptions), [`NetworkArchiveSource`](#networkarchivesource-type).

### `NoFamilyError`

```ts
class NoFamilyError extends ComposeError {}
```

What the registry refuses with: a model or a configuration no family serves. A [`ComposeError`](#composeerror), since what asks
is a composer and every caller that already meets a composer's refusal meets this one the same way.

Uses [`ComposeError`](#composeerror).

## Infrared

A configuration's codes, a code heard or learned cut into frames, Pronto Hex, the table of protocol rhythms, and Logitech's device catalogue and protocol definitions as parsed from what a caller hands over (the Node entry reads them off the disk).

### `ArchiveError`

```ts
class ArchiveError extends Error {}
```

A device archive that cannot be read or does not hold what was asked of it: an archive missing, or without its
index or manifest, or of a version this reader does not know; no such manufacturer, device or code set in it; an
entry whose steps or fields have a shape this reader does not know, or a key that names a code set or a protocol
the archive does not hold; a press with no command; and a device found by a source that is not among those given.

### `ArchiveManifest`

```ts
interface ArchiveManifest {
  readonly schemaVersion: number;
  readonly generated: string;
  readonly counts: Readonly<Record<string, number>>;
}
```

What an archive's manifest states, once its schema version is one this reader knows.

### `ArchiveProtocol`

```ts
interface ArchiveProtocol {
  readonly name: string;
  readonly carrierHz: number;
  readonly definition: Definition;
  /** Per field, the width in bits and which segment carries it. */
  readonly keycodeFields: Readonly<Record<string, {
    readonly bits: number;
    readonly segment: string;
    readonly sequence: string;
    readonly toggleBit: number | null;
    /** Their own ordering key. Object key order is not the field order and must not be relied on. */
    readonly token: number;
  }>> | null;
  readonly logitechProtocolId: number | null;
  /** Their own name for the standard the family is a case of, `NEC1`, `Denon-K`, `SharpDVD`. */
  readonly standardProtocol: string | null;
  readonly pressMinimumRepeats: number | null;
  /** The rhythm in IRP notation, kept for a human reader and deliberately not parsed. */
  readonly irp: string | null;
}
```

One protocol file of the archive, as it sits on disk.

Uses [`Definition`](config-types.md#definition).

### `CatalogueCommand`

```ts
interface CatalogueCommand {
  /** Logitech's own canonical command name: `VolumeUp`, `ChannelPrev`, `4`, `Mute`. */
  readonly name: string;
  /** The keycode string, which `statedCode` parses. */
  readonly keycode: string;
  /** The archive's rendered waveform, only when asked for: it is 95% of the file's bytes. */
  readonly pronto?: string;
}
```

One command: the name a person would recognise, and the code to send.

### `CatalogueDevice`

```ts
interface CatalogueDevice {
  readonly manufacturer: string;
  /** Null for the same three devices, and for the same reason. See `CatalogueModel.model`. */
  readonly model: string | null;
  /**
   * Logitech's own numeric device type. **Not an index into the `DeviceType` enum** in
   * `reference/logitech/data-model/model.json`, which is serialised alphabetically, so its index 1 is `Default` and
   * its 4 is `CableBox`. See `DEVICE_TYPE_NAMES` for the values that are named and how.
   */
  readonly deviceType: number;
  readonly globalDeviceId: number;
  /** The codeset path relative to the archive root, absent for the 18781 devices with no codes. */
  readonly codeset?: string;
}
```

One device: what it is, and where its codes live.

### `CatalogueManufacturer`

```ts
interface CatalogueManufacturer {
  /** The display name, which is what a person picks from: `1 by one`, `3B Technology`, `Sony`. */
  readonly name: string;
  /** The directory name, which is the display name with its punctuation replaced. */
  readonly slug: string;
  /** How many devices the manufacturer has, so a picker can show it without opening the directory. */
  readonly devices: number;
}
```

One manufacturer, as `index.json` states it.

### `CatalogueModel`

```ts
interface CatalogueModel {
  /**
   * **Null for the three devices that state no model name**, of 278220: one each under Thomson,
   * Gemini and Sony, whose only identity is `globalDeviceId` and whose file is named for it.
   */
  readonly model: string | null;
  /** The file inside `devices/<slug>/`, which is not always the model name: two models may collide. */
  readonly file: string;
  /** Logitech's own id for the device, which is what their live service takes as a key. */
  readonly globalDeviceId: number;
}
```

One model of one manufacturer, as its manufacturer's own index states it.

### `CatalogueSource`

```ts
interface CatalogueSource {
  /** Every protocol definition, `archiveProtocols`. */
  readonly protocols: () => ArchiveProtocol[];
  /** One device by its manufacturer slug and file name, `catalogueDevice`. */
  readonly device: (slug: string, file: string) => CatalogueDevice;
  /** The commands of one codeset, by the path a device states, `catalogueCommands`. */
  readonly commands: (codeset: string, options?: { readonly pronto?: boolean }) => CatalogueCommand[];
  /** One device's driving rules, `catalogueDriving`. */
  readonly driving: (slug: string, file: string) => DeviceDriving;
}
```

The device archive as a builder reads it: the four questions a composer asks of it, handed in rather than read
from a path, so the builders load where there is no disk. [`archiveAt`](config-node.md#archiveat) of `@freeharmony-sdk/config/node` answers them
from a folder on disk; a renderer answers them from wherever it holds the archive. Each answers as the reader it is
named after.

Uses [`ArchiveProtocol`](#archiveprotocol), [`CatalogueDevice`](#cataloguedevice), [`CatalogueCommand`](#cataloguecommand), [`DeviceDriving`](#devicedriving-type).

### `codeKey`

```ts
function codeKey(hex: string): string
```

How a code number is keyed: lower case hexadecimal with no leading zeroes.

**The normalisation is load bearing.** Logitech pads a keycode's number to a whole number of nibbles
and our decoder does not, so a Sony frame is `70` here and `070` there, which is the same code. That
exact mistake was made once already when comparing our decoding against their analyser.

### `commandsOfCodeset`

```ts
function commandsOfCodeset(parsed: unknown, options: { readonly pronto?: boolean } = {}): CatalogueCommand[]
```

The commands of a parsed codeset file, with `pronto` left out unless asked for, [`catalogueCommands`](config-node.md#cataloguecommands) in
[`catalogue.node.ts`](../../../packages/config/src/catalogue/catalogue.node.ts) says why.

Uses [`CatalogueCommand`](#cataloguecommand).

### `DEVICE_TYPE_NAMES`

```ts
const DEVICE_TYPE_NAMES: ReadonlyMap<number, string>
```

What Logitech's numeric device type means, for the values something outside the archive has named.

**Three of these are Logitech's own words** and one is corroborated rather than stated. Their live
service returns a `DeviceType` number beside a `DeviceTypeDisplayName`, and a captured reply of
theirs pairs 1 with `Television`, 4 with `DVD` and 5 with `StereoReceiver`. Type 2 is not in that reply;
what names it is our own corpus, where the one device group a config's owner labelled `VCR` identifies
a device the archive types 2, and the archive's own README says 2 is a VCR as well.

**The other 42 values in use are not named here**, though Logitech's client states every kind's number beside its
name, `DISPLAY_KINDS`: this table names the kind a search for a device answers with and asks by, and naming the rest
there is a change of what a search answers, not yet made. Naming them by guessing from the models that carry them
would be the kind of fit this project refuses.

### `DeviceChannelTuning`

```ts
interface DeviceChannelTuning {
  /** Every number is sent with exactly this many digits, so channel 7 is `07`. */
  readonly fixedDigits?: number;
  readonly start?: readonly DriveStep[];
  /** After the digits, usually `Enter`. */
  readonly finish?: readonly DriveStep[];
  /** Before the digits of a number above 9, and above 99. */
  readonly greaterTen?: readonly DriveStep[];
  readonly greaterHundred?: readonly DriveStep[];
}
```

How a channel number is entered.

Uses [`DriveStep`](config-types.md#drivestep).

### `DeviceDriving` (type)

```ts
interface DeviceDriving {
  readonly timing: DeviceTiming;
  readonly power?: DevicePower;
  readonly inputs?: DeviceInputs;
  readonly channelTuning?: DeviceChannelTuning;
  /** By state name, in the record's order. */
  readonly states?: ReadonlyMap<string, DeviceState>;
}
```

Everything the archive says about driving one device. `timing` is on every record; the other four are
**absent rather than empty** where Logitech had nothing to say, which is the archive's own convention.

Uses [`DeviceTiming`](#devicetiming), [`DevicePower`](#devicepower), [`DeviceInputs`](#deviceinputs), [`DeviceChannelTuning`](#devicechanneltuning), [`DeviceState`](#devicestate).

### `deviceDriving`

```ts
function deviceDriving(record: unknown): DeviceDriving
```

The driving half of one parsed device record. Pure, so a caller holding the record already, or a test
holding a record it made up, needs no checkout; [`catalogueDriving`](config-node.md#cataloguedriving) in [`driving.node.ts`](../../../packages/config/src/catalogue/driving.node.ts) reads one off a checkout.

Throws on a record with no `timing`, which is every record of schema version 1: a reader that returned
nothing there would report a device with no rules, where the truth is an archive too old to say.

Uses [`DeviceDriving`](#devicedriving-type).

### `DeviceInput`

```ts
interface DeviceInput {
  readonly name: string;
  /** What reaches it. Absent on 411756 inputs, which belong to devices that can only step through. */
  readonly commands?: readonly DriveStep[];
  /** Logitech's own labels for the sockets behind it, `HDMI`, `Antenna`, an open set. */
  readonly ports?: readonly string[];
}
```

One input as the device names it.

Uses [`DriveStep`](config-types.md#drivestep).

### `DeviceInputs`

```ts
interface DeviceInputs {
  /** A Logitech enumeration nobody has decoded, passed through as the number it is. */
  readonly type: number;
  /** Absent on three records that state a type and no list. */
  readonly list?: readonly DeviceInput[];
  readonly next?: readonly DriveStep[];
  readonly previous?: readonly DriveStep[];
  /** Performed before an input change and after it. */
  readonly start?: readonly DriveStep[];
  readonly finish?: readonly DriveStep[];
  readonly canSkip?: boolean;
}
```

A device's inputs as the catalogue states them, and the steps that move between them.

Uses [`DeviceInput`](#deviceinput), [`DriveStep`](config-types.md#drivestep).

### `deviceOfRecord`

```ts
function deviceOfRecord(parsed: unknown): CatalogueDevice
```

One device of a parsed `devices/<slug>/<file>.json`.

Uses [`CatalogueDevice`](#cataloguedevice).

### `DevicePower`

```ts
interface DevicePower {
  readonly type: 'discrete' | 'toggle' | 'none' | 'unknown';
  readonly on?: readonly DriveStep[];
  readonly off?: readonly DriveStep[];
  readonly toggle?: readonly DriveStep[];
  /** Run after power on to put the device in a known state, usually a `state` step naming an input. */
  readonly onReset?: readonly DriveStep[];
}
```

How the device is switched on and off. **Read `type` before sending anything**: on a `toggle` device
the one power command flips the state, so sending it blind switches a device that is already on off.

Uses [`DriveStep`](config-types.md#drivestep).

### `DeviceState`

```ts
interface DeviceState {
  readonly values: readonly DeviceStateValue[];
  readonly next?: readonly DriveStep[];
  readonly previous?: readonly DriveStep[];
  readonly start?: readonly DriveStep[];
  readonly finish?: readonly DriveStep[];
  /** A pause between steps through the values, on 36 states. */
  readonly valueDelay?: number;
}
```

One state a device keeps, which a `state` step names.

Uses [`DeviceStateValue`](config-types.md#devicestatevalue), [`DriveStep`](config-types.md#drivestep).

### `DeviceTiming`

```ts
interface DeviceTiming {
  /** The pause after a command before the next one to this device. */
  readonly interKeyDelay: number;
  /** The pause after a command before one to another device. */
  readonly interDeviceDelay: number;
  /** The same while a key is held. */
  readonly holdInterDeviceDelay: number;
  /** How long the device needs after power on before it listens. Absent on 8184 of 278220 records. */
  readonly powerOnDelay?: number;
  /** How long an input change takes to settle. */
  readonly inputDelay: number;
  /** Logitech's delay for a device driven through a connected app. Zero on 270945 of 278220 records. */
  readonly connectedAppPowerOnDelay: number;
  /** How many times one press sends the code. */
  readonly pressMinRepeats: number;
  /** A second repeat count on 79464 records, Logitech's `MinRepeats`; which one wins is not read here. */
  readonly minRepeats?: number;
  readonly isInterKeyDelayOptimized: boolean;
}
```

How fast the device may be driven. Every value is in milliseconds except the two repeat counts.

### `framesOfPulses`

```ts
function framesOfPulses(train: readonly Pulse[], headerPairs = 1, gapUs?: number): IrFrame[]
```

The same as [`irFrames`](#irframes), from a pulse train a caller already has, with no container: the leading gap is trimmed,
and adjacent durations of one kind are merged first, since a receiver cannot see the join.

Uses [`Pulse`](#pulse), [`IrFrame`](#irframe-type).

### `fromFirstMark`

```ts
function fromFirstMark(train: readonly Pulse[]): readonly Pulse[]
```

A pulse train from its first mark, which is where a frame starts.

Exported so that the encoder below and the decoder above agree about it. A block commonly opens with
several 32767 spaces and then a shorter one, and two copies of that rule are two copies.

Uses [`Pulse`](#pulse).

### `Identification`

```ts
interface Identification {
  readonly codeset: string;
  /** How many of the group's numbers this codeset holds. */
  readonly hits: number;
  /** How many the next best codeset holds, which is what says whether the answer is a single one. */
  readonly runnerUp: number;
  readonly of: number;
}
```

What an identification found: the codeset, how many of the asked for numbers it holds, and the margin.

### `identifyCodeset`

```ts
function identifyCodeset(
  index: ReadonlyMap<string, string[]>, values: readonly string[],
): Identification | undefined
```

Which codeset a set of code numbers came from, ranked.

**The margin is the point, not the winner.** Logitech's catalogue holds families of near identical
codesets, one per model of a range, so a device that matches 108 of 108 will often have a runner up at
105: the answer is a **model range** rather than a single model, and a caller that reads only the top
entry will report a precision the data does not have. Hence `runnerUp` sits in the result rather than
being filtered out here.

Uses [`Identification`](#identification).

### `IrFrame` (type)

```ts
interface IrFrame {
  /** How many bits the train encodes. */
  bits: number;
  /**
   * The bits as one integer, first transmitted bit in the most significant position.
   *
   * A `bigint` because 48 bit frames are ordinary here: two of the three protocol families in the
   * calibration account are 48 bits, which a `number` cannot hold exactly above 2 to the 53.
   */
  value: bigint;
  carries: FrameCarrier;
  /**
   * The short and the long duration the split was made on, in microseconds, for a caller that wants
   *  to sanity check the decode against a protocol it already knows.
   */
  short: number;
  long: number;
}
```

An infrared code read as the bits it sends, and the shape of the signal that carries them.

Uses [`FrameCarrier`](config-types.md#framecarrier).

### `irFrame`

```ts
function irFrame(
  c: Container,
  record: number,
  headerPairs = 1,
): IrFrame | undefined
```

The frame a record's first block encodes, or `undefined` where it does not read as one.

**The convention selects itself and that is the closure this rests on.** Under the wrong one every
measured duration is the constant half of the pair, so `SPLIT_RATIO` rejects it: a pulse width
protocol read as pulse distance yields a train of identical spaces. So the caller does not have to
know the protocol family, and a record that decodes under both conventions is a warning rather
than a result. [`irFrames`](#irframes) returns every reading so that a caller can see such a case.

The header is skipped as `headerPairs` whole pairs, one by default: Sony leads with 2400 and 600,
and the two 48 bit families with about 3400 and 1700. A protocol with no header would need zero, so
the parameter exists rather than the constant being wired in.

Uses [`Container`](#container), [`IrFrame`](#irframe-type).

### `irFrames`

```ts
function irFrames(c: Container, record: number, headerPairs = 1): IrFrame[]
```

Every convention under which a record's first block reads as a frame.

Uses [`Container`](#container), [`IrFrame`](#irframe-type).

### `IrGroup`

```ts
interface IrGroup {
  addresses: number[];
  /** The group's own array, so the accounting claims exactly what was read. */
  start: number;
  length: number;
}
```

One device's infrared codes in a configuration: the address of each, and where the list of them sits.

### `irGroups`

```ts
function irGroups(c: Container): IrGroup[] | undefined
```

One group per entry of base slot 5, each a second array of the same shape: a zero byte, the same spare byte the
section table carries, then a 16 bit count, then that many 24 bit record addresses.

Uses [`Container`](#container), [`IrGroup`](#irgroup).

### `irSendsPerPress`

```ts
function irSendsPerPress(c: Container, record: number): number | undefined
```

**How many times one press repeats a code, read off a record's two blocks**, or undefined where they do not say: how
many copies of the held block end the first block, `pressRepetitions`. A record's first block is what one press sends
and its second what repeats while the key is down, [`reference/config-format/infrared-records.md`](../../config-format/infrared-records.md), "Once, held and
tail".

Undefined where the record names no second block, which is 1927 of the corpus's 3387 records, since the count is then
not stated by anything a reader can match; and where the first block does not end in a copy of the held one, which on
the configurations read is the Harmony 525's records alone, whose blocks are not durations.

Uses [`Container`](#container).

### `manufacturersOfIndex`

```ts
function manufacturersOfIndex(parsed: unknown): CatalogueManufacturer[]
```

The manufacturers of a parsed `index.json`, in its own order, which is by display name.

Uses [`CatalogueManufacturer`](#cataloguemanufacturer).

### `modelsOfIndex`

```ts
function modelsOfIndex(parsed: unknown): CatalogueModel[]
```

The models of a manufacturer's parsed `devices/<slug>/index.json`.

Uses [`CatalogueModel`](#cataloguemodel).

### `ProntoCode`

```ts
interface ProntoCode {
  /** The carrier word as written, which is what every duration is a multiple of. */
  readonly carrier: number;
  /** The carrier in Hz, derived from that word. */
  readonly hz: number;
  /** Microseconds per unit, which is the carrier word times the clock. */
  readonly unitUs: number;
  /** The first section, one signed value per interval, positive a mark and negative a space. */
  readonly once: readonly number[];
  /** The looping section, empty where the string states none. */
  readonly repeat: readonly number[];
  /**
   * True where a word was wider than the format's four hexadecimal digits, which is a defect in
   * whoever wrote the string rather than a variant of it.
   *
   * A Pronto word is a 16 bit field. The value is read anyway, since it is unambiguous and refusing it
   * loses a comparison over somebody else's overflow, and this flag is what keeps that visible rather
   * than quietly widening the format.
   */
  readonly overlong: boolean;
}
```

A Pronto string read into its two sections, in Pronto units rather than in microseconds.

### `PROTOCOLS`

```ts
const PROTOCOLS: readonly StatedProtocol[]
```

Every family of infrared codes this package can write a code of from its value.

Uses [`StatedProtocol`](#statedprotocol).

### `Pulse`

```ts
interface Pulse {
  mark: boolean;
  us: number;
}
```

A mark or a space, in microseconds.

### `pulsesOfFrame`

```ts
function pulsesOfFrame(t: FrameTimings, bits: number, value: bigint): Pulse[]
```

The pulse train a frame and its timings make, which is the encoder.

**The frame and nothing after it.** A record's block holds the frame one, three, seven, eleven or
thirty times over, with a gap between the copies and a closing silence at the end, and none of that
follows from the bits: it is 140 distinct shapes across the corpus. So this stops where the evidence
does, and a caller that wants a whole block copies the rest from a record that already has one.

Refuses a pulse width frame with no closing space rather than falling back on `flat`, because that
would emit a frame no remote in the corpus has ever stored.

Uses [`FrameTimings`](config-types.md#frametimings), [`Pulse`](#pulse).

### `pulsesOfStatedCode`

```ts
function pulsesOfStatedCode(
  family: string, bits: number, value: bigint, periodNs?: number,
): Pulse[] | undefined
```

The pulses a code of a known family sends for a value of so many bits, or undefined for a family not in
[`PROTOCOLS`](#protocols).

Uses [`Pulse`](#pulse).

### `readPronto`

```ts
function readPronto(text: string): ProntoCode | undefined
```

Read a Pronto string, or undefined where it is not a well formed learned code.

Refused rather than repaired: a wrong word count, a format other than `0000`, a carrier of zero, or
a section whose stated pair count does not match the words present. A silent repair here would show
up later as a waveform that disagrees for a reason nobody could find.

Uses [`ProntoCode`](#prontocode).

### `StatedCode` (type)

```ts
interface StatedCode {
  readonly family: string;
  /** Every item both slots state, in the order they are written, which is the order they are sent. */
  readonly items: readonly StatedItem[];
  /** The values alone, which is what an encoder needs. `items` filtered, kept because every caller wants it. */
  readonly frames: readonly StatedFrame[];
  /** The words alone, in order. A code with none of them states every frame it sends. */
  readonly words: readonly StatedWord[];
  /** The first value's width, which is what a code stating one value means by its width. */
  readonly bits: number;
  /**
   * The same items split back into the three slots the code writes them in, always three arrays and any
   * of them possibly empty.
   */
  readonly groups: readonly (readonly StatedItem[])[];
}
```

An infrared code as a configuration states it, by its family and the values it sends, rather than as pulses.

Uses [`StatedItem`](config-types.md#stateditem), [`StatedFrame`](config-types.md#statedframe), [`StatedWord`](config-types.md#statedword).

### `statedCode`

```ts
function statedCode(
  keyCode: string,
  options: {
    /** The width of each value in **bits**, from the definition rather than the name. */
    readonly widths?: readonly number[];
    /** How many bits one digit of this code's values carries, from the definition rather than the name. */
    readonly bitsPerDigit?: number | readonly number[];
  } = {},
): StatedCode | undefined
```

Read one of Logitech's catalogue codes, or `undefined` where the shape is not one this has seen. The field
widths come out of the family's name, and a value that does not fit its width is refused rather than read as a
wider frame.

Uses [`StatedCode`](#statedcode-type).

### `StatedProtocol`

```ts
interface StatedProtocol {
  /** Logitech's own name for it, as their analyser and their catalogue spell it. */
  readonly family: string;
  /** The carrier as a record states it, a period in nanoseconds. 38 kHz is 26315. */
  readonly periodNs: number;
  /**
   * `[0, 0]` where the protocol has no lead in and opens on its first bit cell.
   *
   * **Absent, with `flat`, `zero`, `one` and `carries`, on a biphase family**, which has none of
   * them: see `biphase` below. A row has one shape or the other and never both, and
   * `test/infrared/stated.test.ts` asserts that.
   */
  readonly header?: readonly [number, number];
  readonly flat?: number;
  /**
   * The opening burst, where the protocol makes it longer than the rest.
   *
   * Only the Sharp family here does, 270 against 260 on every record of it, and it matters because
   * without it a rebuilt code differs from what their compiler emits on its very first pulse.
   */
  readonly firstMark?: number;
  /**
   * The mark of a **set** cell, on the three families whose mark rides with its own cell's bit. `flat` is then the clear cell's mark. Absent everywhere the flat half really is
   * one length.
   */
  readonly oneMark?: number;
  /**
   * The cell states its carried half **first**, so a pair goes out as (carried, constant).
   *
   * `FrameTimings.carriedFirst` in `irframe.ts` carries the argument. The short of it: this spelling is
   * needed only where storing the pair the other way round would change the wire, which is seven of the
   * 37 families that state it this way, and **no measured row sets it**, our corpus decoder reading a
   * stored train as (mark, space) pairs by construction.
   */
  readonly carriedFirst?: boolean;
  readonly zero?: number;
  readonly one?: number;
  readonly carries?: FrameCarrier;
  /** The constant total a pulse width frame is padded out to, absent on a pulse distance one. */
  readonly framePeriod?: number;
  /**
   * The whole first block past the frame: the frame in its copies (`full` with the
   * lead in, `bare` without), literal words (signed microseconds, positive a mark), and pad
   * spaces sharing one per record value plus the stated extra, solved from `total`. Absent where
   * the family's records do not agree on one shape, and `blockOfStatedCode` refuses such a
   * family rather than guessing, because a tail can hold a second command.
   *
   * **On a `source: 'stated'` row this is derived from Logitech's own definition rather than
   * measured**, and `tailExact` is absent there because there is nothing to have
   * rebuilt. The derivation reproduces all 29 measured blocks to the microsecond, which is the
   * reason to believe it; a stated row only carries one where the definition also states how many
   * times a repetition is sent, since that half is stated on 39 of their 684 definitions.
   */
  readonly tail?: {
    readonly items: readonly ({
      readonly copy: 'full' | 'bare';
      readonly at?: number;
      /** Which of the family's rhythms this copy goes out in, indexing `also` offset by one. */
      readonly shape?: number;
    }
      | {
        readonly words: readonly number[];
        /** These words are the following copy's own lead in, so its copy period counts them, `BlockTailItem`. */
        readonly ofCopy?: boolean;
      }
      | {
        readonly pad: number;
        /** This pad's own copy period, overriding the block's. */
        readonly period?: number;
      })[];
    readonly total?: number;
    readonly copyPeriod?: number;
  };
  /** How many of the family's records rebuild their whole first block from this entry. */
  readonly tailExact?: number;
  /**
   * The held block, the record's second pointer: what repeats for as long as the key is down, and
   * whose duration is the repeat rate the user feels. Same shape as `tail`. Whether
   * a record carries one at all is the command's own property, so `heldOf` states the population
   * On a stated row it is derived from Logitech's definition rather than measured, and every stated row
   * carries one, a repetition holding no count.
   * this was measured over, and Toshiba's is its ditto frame alone with no copy in it.
   */
  readonly held?: {
    readonly items: readonly ({
      readonly copy: 'full' | 'bare';
      readonly at?: number;
      /** Which of the family's rhythms this copy goes out in, indexing `also` offset by one. */
      readonly shape?: number;
    }
      | {
        readonly words: readonly number[];
        /** These words are the following copy's own lead in, so its copy period counts them, `BlockTailItem`. */
        readonly ofCopy?: boolean;
      }
      | {
        readonly pad: number;
        /** This pad's own copy period, overriding the block's. */
        readonly period?: number;
      })[];
    readonly total?: number;
    readonly copyPeriod?: number;
  };
  readonly heldExact?: number;
  readonly heldOf?: number;
  /**
   * The first transmission at **one** repetition: what precedes the repetition, then one of it. Written on a
   * stated row whose definition states no repeat count, where `tail` is not.
   *
   * **Why a field of its own and not a `tail` at a count of 1.** A `tail` is the compiler's first block, the
   * repetition sent as many times as the family's count, and a builder of a compiled configuration sends it as
   * it stands; written at a count nobody stated, it would be the guess the paragraph on stated rows refuses.
   * This is the same block with the count left out, which is all a reader that takes the count from somewhere
   * else needs: a Harmony Touch sends a code as many times as the device says and never reads a family's own,
   * so `definitionOfRow` in `families/harmony-touch/definition.ts` takes the start group from it. Nothing that builds
   * a compiled configuration reads it.
   */
  readonly opening?: {
    readonly items: readonly ({
      readonly copy: 'full' | 'bare';
      readonly at?: number;
      /** Which of the family's rhythms this copy goes out in, indexing `also` offset by one. */
      readonly shape?: number;
    }
      | {
        readonly words: readonly number[];
        /** These words are the following copy's own lead in, so its copy period counts them, `BlockTailItem`. */
        readonly ofCopy?: boolean;
      }
      | {
        readonly pad: number;
        /** This pad's own copy period, overriding the block's. */
        readonly period?: number;
      })[];
    readonly total?: number;
    readonly copyPeriod?: number;
  };
  /**
   * A biphase family, where the bit is in **which half** of one cell the carrier is on.
   * There is no lead in pair, no constant half and no two carried lengths, so none of the
   * fields above apply: what there is instead is one half cell, a fixed prelude the family always sends,
   * and which half of the cell means a set bit. Four families here are of this kind and each reproduces
   * every one of its records byte for byte.
   */
  readonly biphase?: {
    /** One half cell of carrier. */
    readonly mark: number;
    /** One half cell of silence. */
    readonly space: number;
    /** A different opening mark where the family sends one. */
    readonly firstMark?: number;
    /** Everything before the first bit cell, exactly as a record stores it. */
    readonly lead: readonly { readonly mark: boolean; readonly us: number }[];
    /** Whether a mark in the **first** half of a cell means a set bit. RC-6 is the other way up. */
    readonly setIsMark: boolean;
  };
  /**
   * The frame is one value sent in sections of these widths.
   *
   * `Samsung 38 Bit` is the family that needed it: the catalogue states two values per code and one
   * width, and the wire is one header, the first section's cells, a structural space carrying that
   * section's final set bit, the second section's cells, and a closing silence carrying the last bit of
   * all. The widths sum to the width the family's name states, which is the closure that settled what
   * "38 Bit" means: across the pair.
   */
  readonly sections?: readonly number[];
  /** The space carrying a non final section's last set bit. Present exactly when `sections` is. */
  readonly sectionSpace?: number;
  /** The closing silence, which on a sectioned family carries the final bit and is a measured constant. */
  readonly closing?: number;
  /**
   * The long toggle shape, set instead of the frame and biphase fields, one family.
   *
   * A code states three values, and the wire is a leader, head cells per kind, one double width toggle
   * cell stored merged, data cells per position, and the whole frame `copies` times with the stored
   * `gap` words after each. A set bit is the cell whose first half is silence, in all three regions.
   * `pulsesOfLongToggle` in `irframe.ts` is the emitter and reproduces every record of the
   * family word for word, copies and gaps included.
   */
  readonly longToggle?: {
    readonly leader: readonly [number, number];
    readonly head: { readonly mark: number; readonly space: number; readonly bits: number };
    readonly toggle: number;
    readonly data: { readonly first: number; readonly second: number; readonly bits: number };
    readonly gap: readonly number[];
    readonly copies: number;
  };
  /**
   * The quaternary shape, set instead of the frame and biphase fields, one family.
   *
   * `Quad` in the family's name is the base of its digits twice over: the catalogue writes the
   * values in base 4 and the wire sends one digit per cell as one of four space lengths, two bits at a
   * time, each cell closed by the constant `mark`. A constant start digit of 0 precedes the values,
   * `digits` says how many quaternary digits each stated value takes, and the stored `gap` words
   * close the record. `pulsesOfQuad` in `irframe.ts` is the emitter and reproduces every record
   * word for word, gap included.
   */
  readonly quad?: {
    readonly firstMark: number;
    readonly mark: number;
    readonly spaces: readonly [number, number, number, number];
    readonly digits: readonly number[];
    readonly gap: readonly number[];
  };
  /**
   * A cell table family: the bit is **which of four or sixteen cell shapes** goes on the wire.
   * Logitech's own `EncodingType` 2 and 3 say so and their definition then lists one cell
   * per symbol value, so a value is read a digit at a time and each digit picks a whole cell rather
   * than a length. 140 of their families are of this kind, against the one the corpus could see, and
   * that one, `Galaxis 16 Bit Quad Toggle`, is the `quad` shape above: the same idea read off a
   * stored train instead of off a definition, which is why both exist.
   *
   * A row has this or one of the shapes above and never two, and `test/infrared/stated.test.ts` asserts it.
   * The width comes from the code, so `bits` here is one **cell's** width and not the frame's.
   */
  readonly cells?: {
    readonly lead: readonly number[];
    readonly cells: readonly (readonly number[])[];
    readonly bits: number;
  };
  /**
   * The **other** rhythms this family sends, where one repetition is not all one shape.
   * `Classe 16 Bit Toggle` sends four mode bits at a 442 microsecond half cell, then one
   * bit at 880, then sixteen data bits at 442, so three of Logitech's own segments with three different
   * cells go out back to back. A copy item's `shape` indexes this list, offset by one because index 0
   * is the row's own shape above.
   *
   * **Written in the emitter's own spelling and not in the row's**, deliberately: the fields above are
   * this table's older flat spelling of one shape, and the extras are handed to `pulsesOfBlock` as they
   * stand. Two spellings in one row is the cost of not migrating 600 rows, and `shapeOf` in
   * `stated.ts` is the single place that joins them.
   *
   * **A row carrying a block whose copies name a shape must carry that shape.** That is asserted rather
   * than assumed, because the same omission has already shipped once: `carriedFirst` was live in the
   * reader and missing from this generator's template for one run, and seven rows then described a
   * rhythm correctly and emitted the wrong wire.
   */
  readonly also?: readonly FrameShape[];
  /** How many corpus codes the entry was measured over, and how many it reproduces exactly. */
  readonly codes: number;
  readonly exact: number;
  /** The tightest band, as a fraction, that covers every code of the entry. */
  readonly spread: number;
  /**
   * Where the durations came from, which decides what the entry is worth.
   *
   * `corpus` is measured off records a configuration already holds, so it reproduces what Logitech's
   * own compiler emitted and `exact` says how often. `documented` is the published nominal timing of
   * that protocol, taken from third party protocol documentation, for a family **no configuration here
   * holds a single record of**: the corpus cannot supply it and no amount of reading it will.
   *
   * A documented entry has `codes: 0` because it was measured over none, which is the honest number
   * and not a placeholder. What it has instead is `readBack`.
   *
   * `learned` is never in this table: it is a row of our own fitted to one learned code that no row here
   * fits, `rhythmOfLearned` in `families/harmony-touch/learned.ts`, measured over that one code and rendered back
   * against it, so its `codes` and `exact` are 1 and 0 and its `spread` is the largest share any of
   * its durations sits from the learned one.
   */
  readonly source: 'corpus' | 'compiled' | 'both' | 'documented' | 'stated' | 'learned';
  /**
   * Catalogue codes emitted with this rhythm that Logitech's own analyser decoded back to the exact
   * number they were built from.
   */
  readonly readBack?: number;
  /**
   * What their analyser calls this rhythm, where that is not what their catalogue calls it.
   *
   * **Their analyser's family list is coarser than their catalogue's**, which is measured: emitting a
   * `Pioneer 32 Bit 2` code with Pioneer's durations comes back named `Pioneer 32 Bit`, and their two
   * Sharp families both come back `Proceed 14 Bit`. So a name that does not match is not a wrong
   * rhythm, and name agreement is sufficient evidence rather than necessary.
   */
  readonly heardAs?: string;
}
```

One family of infrared codes, in Logitech's name for it: its carrier, how its bits are sent, and what follows
a code.

Uses [`FrameCarrier`](config-types.md#framecarrier), [`FrameShape`](config-types.md#frameshape).

### `statedProtocol` (value)

```ts
function statedProtocol(family: string, periodNs?: number): StatedProtocol | undefined
```

The entry for a family, at a carrier where one is given.

**The carrier is part of the key and that is measured, not tidiness.** SharpO1 48 Bit arrives at 36.4
and 38 kHz and its durations come out as two sets unless they are split that way, and then each half
reproduces every one of its codes to the microsecond. So asking without a carrier is asking for
whichever variant was measured over more codes, which is the best guess available and is not the same
question.

Uses [`StatedProtocol`](#statedprotocol).

### `waveformOfArchiveCommand`

```ts
function waveformOfArchiveCommand(
  protocol: ArchiveProtocol, keycode: string,
  options: {
    readonly storedForm?: boolean; readonly repeats?: number; readonly asStored?: boolean;
    /** Under `asStored`, the code with its toggle bit flipped, `withToggleFlipped`: a record's second group. */
    readonly toggleFlipped?: boolean;
  } = {},
): { once: Pulse[]; held: Pulse[]; release?: Pulse[] } | { refusal: WaveformRefusal }
```

The waveform one command of Logitech's catalogue sends, from their own protocol definition. `storedForm` keeps the
one microsecond a configuration's last duration carries and a rendering does not, so a comparison against the
archive's own renderings passes `false` and a writer wants the default. `asStored` gives the blocks as a configuration holds them:
the toggle bit as the code states it, and the release block apart as `release`.

Uses [`ArchiveProtocol`](#archiveprotocol), [`Pulse`](#pulse), [`WaveformRefusal`](config-types.md#waveformrefusal).

### `writePronto`

```ts
function writePronto(
  hz: number,
  once: readonly { readonly mark: boolean; readonly us: number }[],
  repeat: readonly { readonly mark: boolean; readonly us: number }[] = [],
): string
```

Render a pulse train as a Pronto string, the once section and the looping one.

## Its devices and activities

What each device is and sends, what each activity starts and binds, the device mode maps and the keys, and the delays.

### `activities`

```ts
function activities(c: Container): Activity[]
```

The activities, with what each one actually does.

[`activityNames`](#activitynames) says which key starts an activity and what it is called; this adds which **devices**
it drives, which is the other half of what an interface shows. The route is the base slot 9 set the
starting chain selects: that set is the key map the activity installs, so the devices
its bindings send to are the devices the activity uses. An activity in the corpus drives one to three
of them.

The union is over the whole set rather than over the start sequence alone, deliberately: an activity
that sends the volume to a receiver is using that receiver whether or not it switched it on.

Uses [`Container`](#container), [`Activity`](#activity).

### `Activity`

```ts
interface Activity extends ActivityName {
  /** The base slot 9 set the chain selects: the activity's own key map while it runs. */
  set: number;
  /** The devices it addresses, by infrared group, ascending. */
  devices: number[];
  /**
   * Every code its key map sends, in the map's order, a code two keys send stated twice: what `devices` is the
   * groups of. Which command goes to which device is how a reader tells the device the volume keys drive from the
   * one the channel keys do.
   */
  sends: InfraredCode[];
  /**
   * What each key of its map sends when pressed, one per press entry of the set in the map's order, by the key's scan:
   * the same codes as `sends`, kept apart per key, an entry that sends nothing left out. A key's press alone, since a
   * release or a repeat entry is the same key again.
   */
  keys: ActivityKey[];
}
```

An activity, with the devices it drives and the key map it installs.

Uses [`ActivityName`](#activityname), [`InfraredCode`](#infraredcode), [`ActivityKey`](config-types.md#activitykey).

### `ActivityBinding`

```ts
interface ActivityBinding {
  /** The value written into `CurrentActivityState`. */
  activity: number;
  /** Index into `modePages`, which is the screen the button belongs to. */
  page: number;
  /** The tagged list's key code: an event type in `0xC0` and a scan code in `0x3F`. */
  tag: number;
  /** The scan code alone, which is what a silhouette would eventually name. */
  scan: number;
  /** The base slot 10 list the binding runs, which is where the selection happens. */
  list: number;
  /** The base slot 9 set that list selects. */
  set: number;
}
```

One way a button reaches one activity.

### `activityBindings`

```ts
function activityBindings(c: Container): ActivityBinding[]
```

Every button binding that starts an activity, and which activity it starts.

**This is the chain an interface needs, and it is four hops long.** A page's
tagged list binds a key to opcode `0x7F`, which names a base slot 10 action list; that list
carries `0x1F` with operand `0xFF | set`, which selects a base slot 9 binding set; that set's own
tagged list carries another `0x7F`, naming the list that writes `CurrentActivityState`. There is one
such list per activity and no spares.

Uses [`Container`](#container), [`ActivityBinding`](#activitybinding).

### `activityCount`

```ts
function activityCount(c: Container): number | undefined
```

How many activities the config defines, or undefined when it has no name tree to say so.

Uses [`Container`](#container).

### `ActivityName`

```ts
interface ActivityName {
  activity: number;
  /** Index into `modePages`: the one page in the container whose keys start this activity. */
  page: number;
  /** The scan codes on that page which start it, in the page's own order. */
  scans: number[];
  /** The base slot 6 modes the chain enters, which is where the name comes from. */
  modes: number[];
  /** The label drawn on the page for this activity, when exactly one string resolves to it. */
  name?: string;
  /** Where that label is drawn, which is what makes it attributable in the first place. */
  at?: { x: number; y: number };
}
```

An activity, the page whose keys start it, and its name where the config lets us name it.

### `activityNames`

```ts
function activityNames(c: Container): ActivityName[]
```

Which activity a drawn name belongs to.

The question the application could not answer: a mode page's screen program draws the activity
names and nothing else names them, so listing them was possible and saying which entry
starts which activity was not. [`activityBindings`](#activitybindings) gets as far as the **page**. This gets to the
string on it, and the route is not geometry:

1. the activity's chain enters one or more base slot 6 modes, by opcode `0x7E`
2. those modes' own pages draw text, and one of their strings is the activity's name, because a
   remote entering an activity puts its name on the screen
3. so the page's string that relates to one of those is this activity's label

"Relates to" is a string the modes say **exactly**, and containment either way only where nothing is
said exactly, which is what the Harmony 700 needs: its menu label is the name plus a qualifier and
its splash screen is a verb plus the name, so the two share the name and neither equals it.

**A string several activities of one page claim is chrome**, a title or a footer, and is dropped.
That is what separates the label from the "Starting" splash text every row shares. The exception is a
string that is one activity's only candidate while every other claimant has another: that activity's name, which
another's screens also draw, as an activity called Muziek has beside one called Zondagse Muziek.

**A label the menu wrapped onto a second row** is looked for last, and only for an activity nothing
else resolved.

**The Harmony One does not use any of that, and it runs first**. No string rule can work on a
touch panel: one page binds its activities on other scans than the next while each draws its labels
at the same rows, so no fixed code to row map exists. A Harmony One takes
the label from base slot 17's hit map instead, through the index in the mode page's own `lead` byte,
so the rectangle is stated and the label is the text the firmware's hit test puts inside it.

Uses [`Container`](#container), [`ActivityName`](#activityname).

### `ActivityScreens` (type)

```ts
interface ActivityScreens {
  /** The base slot 14 record, by index, which is what an `0x72` operand's high byte selects. */
  map: number;
  /** Activity value to the base slot 6 mode that activity shows once it is running. */
  screens: Map<number, number>;
}
```

Where each activity's working screen is stated: one base slot 14 record, keyed by activity.

### `activityScreens`

```ts
function activityScreens(c: Container): ActivityScreens | undefined
```

The screen each activity shows while it runs, read from the table the remote itself consults to
get back to it.

**An activity has two screens and this is the second.** Its enter list opens by entering a mode
whose page says "Keep the remote pointed at your system" and binds every key to nothing; the
screen with the activity's own pads and "Devices" in the corner is entered at the end of the
chain, behind the infrared. So the first `0x7E` of an enter list is the wrong place to look, and
following the chain is worse, because it branches on the Remote Assistant's state variables and
reaches half a dozen help screens.

The table is the reliable source, and it is found the way the remote reaches it. **Device mode's
"Activities" key** maps a state variable through base slot 14, and while an activity runs that
chain lands in a record keyed by `CurrentActivityState` whose cases are the two instruction screen
program `queue 0x7E:mode; end`. So this walks the Activities key of every device mode page, follows
`0x7F` into lists and `0x72` into the record it selects and on through the instructions its cases
queue, and keeps the records the walk selects **on the activity variable**. Only that key: walking
every key a device mode page binds reaches the Devices key's record too, which is keyed by the same
variable, and then there are two answers.

**Shape alone was tried first and is not enough**: on twelve of the thirteen Harmony One
configurations with activities, three records are keyed by the activity and enter a mode on every
case an activity binds, and on the factory one five. The others map each activity to its own device
list, which is what the Devices key of the activity's screen enters. Every one of them also carries
a case for the idle value, which enters no mode, so "every case" is the wrong test. The walk
separates them where the shape cannot: from the Activities key alone it finds exactly one record on
463 of 463 device mode pages over those thirteen.

Cases for values no activity binds are ignored, and so is a binding with no case, which is exactly
what a composed activity is before its screen is composed. Undefined when the walk reaches no such
record or more than one, since two candidates would be a guess.

Uses [`Container`](#container), [`ActivityScreens`](#activityscreens-type).

### `Device`

```ts
interface Device {
  /**
   * Index into base slot 5's group array, which is the device's identity when it sends infrared. **Undefined for a
   * device that sends nothing**, which the remote lists all the same, with a row on the device list and a device mode
   * of its own.
   */
  group?: number;
  /** How many infrared codes it has. A group may be empty, and a device may have no group. */
  codes: number;
  /** The name, where the config states one. */
  name?: string;
  /**
   * Where that name came from, because the four routes are not equally strong:
   *
   * * `names` is base slot 0's own ASCII, tied to this group by the variable's transitions. Stated.
   * * `elimination` is the one label left over for the one group left over. Forced, not read.
   * * `screen` is the title the device's own mode draws, decoded from glyph pixels. Last resort.
   * * `list` is the label drawn on the device's row of the device list, decoded the same way. It is
   *   what the person holding the remote reads, and it is the only route that reaches a device with
   *   no infrared codes, so it fills the gaps the first three leave and overrides none of them.
   */
  source?: 'names' | 'elimination' | 'screen' | 'list';
  /** The base slot 13 variables whose name carries this device's label. */
  variables: number[];
  /**
   * The mode the device list enters for this device, as a base slot 6 index. Harmony One only,
   * since the row shape it is read from is that model's, and undefined where no row reaches
   * the device.
   */
  mode?: number;
}
```

One device: an infrared group, and the name the config gives it.

### `deviceCount`

```ts
function deviceCount(c: Container): number | undefined
```

How many devices the config drives: one infrared group per device.

Base slot 5's groups are the device partition of the infrared database, and a group may be empty.

Uses [`Container`](#container).

### `DeviceDelays` (type)

```ts
interface DeviceDelays {
  /** The infrared group, which is what identifies a device everywhere else in this codec. */
  group: number;
  /** The device's own label, as `devices` gives it, underscores and all. */
  name: string;
  /**
   * Where the number was read, because the two architectures keep it in unrelated places and a
   * caller that wants to **change** one has to know which.
   *
   * `variable` is the Harmony 600, 650 and 700's: a state variable in base slot 13 whose name carries
   * Logitech's device identifier. `instruction` is the Harmony 880 and 885's, the Harmony 525's and the
   * Harmony One's: a `0x7C` inline in the action list that switches the device on.
   */
  source: 'variable' | 'instruction';
  /** Tenths of a second between switching the device on and sending it anything. */
  powerOn: number;
  /**
   * Logitech's numeric identifier for the device. **Harmony 600, 650 and 700 only**, since it is the
   * variable's name that carries it and the other models have no variable.
   */
  id?: number;
  /** What the remote's own "set to default" page would put back into `powerOn`. Harmony 600, 650 and 700 only. */
  defaultPowerOn?: number;
  /**
   * Tenths of a second between two codes when the second goes to a different device. **Harmony 600,
   * 650 and 700 only**, and its absence elsewhere is honest rather than settled: where the Harmony 880
   * and 885, the Harmony 525 and the Harmony One keep this, if they keep it at all, is open.
   */
  interDevice?: number;
  /** What that page would put back into `interDevice`. Harmony 600, 650 and 700 only. */
  defaultInterDevice?: number;
}
```

How long a device makes the remote wait, in tenths of a second, and which device it is.

### `deviceDelays`

```ts
function deviceDelays(c: Container): DeviceDelays[]
```

How long each device makes the remote wait, in tenths of a second. The delays are ordinary state variables in
base slot 13, eight per device, and the value is the record's `first`, which is both what the generator wrote and
what the firmware seeds the running variable from: a `first` of 80 is eight seconds. A device with no join to a
group is left out rather than reported with a guessed name.

Uses [`Container`](#container), [`DeviceDelays`](#devicedelays-type).

### `DeviceListRow`

```ts
interface DeviceListRow {
  /** The menu mode the row is on, as a base slot 6 index. */
  menu: number;
  /** Which page of that menu, zero based. */
  page: number;
  /** The touch scan the row is bound to: 48 is the top row, 49 the middle, 50 the bottom. */
  scan: number;
  /** The device mode the row enters. */
  mode: number;
  /** The label drawn on the row, where the page's strings pair with its rows one to one. */
  label?: string;
}
```

One row of the device list: where it sits, which mode it enters, and what it says.

### `deviceListRows`

```ts
function deviceListRows(c: Container): DeviceListRow[]
```

The device list, read off the widest menu that lists devices.

**This is the list the Devices button shows**, and it is the authoritative population of devices,
per [`reference/how-a-harmony-works.md`](../../how-a-harmony-works.md): a device is what that list offers, whether or not it sends
infrared. A configuration carries several copies of the list, one per context it is shown in,
all reaching the same modes, so the first menu reaching the most distinct device modes is taken.

A row's label is the string drawn on its page at the row's rank, top to bottom, and only when the
page draws exactly as many strings of two characters or more as it has rows. A page that draws
more, a page indicator say, leaves its rows unlabelled rather than mislabelled.

Uses [`Container`](#container), [`DeviceListRow`](#devicelistrow).

### `DeviceModeMap`

```ts
interface DeviceModeMap {
  /** The device, as an index into base slot 5's group array. */
  group: number;
  /** The base slot 6 mode it is, which is what the device list enters for this device. */
  mode: number;
  /**
   * The keypad bindings, from the **mode record's own** tagged list rather than a page's.
   *
   * The tag is the whole key code, an event type in `0xC0` and a scan code in `0x3F`, exactly as
   * base slot 9 spells one. These are physical keys: the scan codes here and the ones a page binds
   * are disjoint populations on the Harmony 525, the Harmony One and the Harmony 600, 650 and 700.
   */
  keypad: KeyCode[];
  /** The same for every page of that mode, which is device mode's screen and is usually the larger half. */
  screen: KeyCode[];
  /** How many pages those screen bindings are spread over. */
  pages: number;
}
```

One device's own map: the keypad it takes over in device mode, and the screen pages beside it.

Uses [`KeyCode`](#keycode).

### `deviceModeMaps`

```ts
function deviceModeMaps(c: Container): DeviceModeMap[]
```

Device mode's own map, per device: the map the remote installs when somebody picks a device.

Uses [`Container`](#container), [`DeviceModeMap`](#devicemodemap).

### `devices`

```ts
function devices(c: Container): Device[]
```

The devices a configuration holds, in its own order, each with its name where the configuration states one.

Uses [`Container`](#container), [`Device`](#device).

### `InfraredCode`

```ts
interface InfraredCode {
  /** Index into base slot 5's group array, so the device. */
  group: number;
  /** Index into that group's own record array. */
  code: number;
}
```

One infrared code: which device it goes to, and which of that device's codes it is.

### `Inventory` (type)

```ts
interface Inventory {
  /** The architecture the config states, which is the only place it says so. */
  architecture?: number;
  /** When the config was built, from base slot 3. On the Harmony One this is also what the clock is set to. */
  builtAt?: string;
  devices: Device[];
  activities: Activity[];
  /** The value `CurrentActivityState` holds when no activity is running. */
  idle?: number;
}
```

Everything an interface needs to show a config, in one object.

Uses [`Device`](#device), [`Activity`](#activity).

### `inventory`

```ts
function inventory(c: Container): Inventory
```

The whole inventory of a config, composed.

**Here so that a caller does not have to know the order.** Naming a device needs the infrared groups,
the state variables, the action lists and, for some devices, the screen text; naming an
activity needs the touch hit map on the Harmony One and the modes elsewhere. An application that
assembled that itself would be a second copy of the composition, and the first thing to drift.

Uses [`Container`](#container), [`Inventory`](#inventory-type).

### `KeyCode`

```ts
interface KeyCode {
  /** Which kind of tagged list the binding is in. */
  where: 'page' | 'set';
  /** Index into `modePages` or into base slot 9's addresses, according to `where`. */
  index: number;
  /** The tagged list's key code: an event type in `0xC0` and a scan code in `0x3F`. */
  tag: number;
  /**
   * The event type: 0 none, 1 release, 2 press, 3 repeat.
   *
   * **A code sending binding is a press, with seventeen exceptions in the corpus and they are all
   * type 0**, tags 1, 2 and 5 in a base slot 9 set, which are that set's enter and leave handlers
   * rather than keys at all. Nothing sends a code on a release or on a repeat, anywhere.
   */
  event: number;
  /** The scan code alone. Only a key when `event` is not 0. */
  scan: number;
  /** The codes the binding sends, in the order the action list sends them. */
  codes: InfraredCode[];
}
```

What a button does: the codes it sends, in order, and where it is.

Uses [`InfraredCode`](#infraredcode).

### `keyCodes`

```ts
function keyCodes(c: Container): KeyCode[]
```

Every button binding in the config that sends infrared, and what it sends: the button map an interface shows for
a device or for a running activity. **A binding may send several codes**, a macro, which is why the order is kept.
A code is sent on the press, never on a release or a repeat, and most bindings send nothing at all, since
navigation and screen switching are bindings too. A code carries no name of its own.

Uses [`Container`](#container), [`KeyCode`](#keycode).

### `KeyLabel`

```ts
interface KeyLabel {
  /** Index into `modePages`. Only a page binding can have a label; a set binding is a hard key. */
  index: number;
  scan: number;
  /** The text, with a wrapped label's rows joined by a space. */
  text: string;
  /** How it was attributed, and the two are not equally strong. */
  source: 'touch' | 'row';
}
```

A drawn label attributed to a button.

### `keyLabels`

```ts
function keyLabels(c: Container): Map<string, KeyLabel>
```

The word each key's screen label shows, by key, as the remote draws it.

Uses [`Container`](#container), [`KeyLabel`](#keylabel).

### `pageScans`

```ts
function pageScans(c: Container): number[][]
```

The scan codes each mode page binds, in page order, whatever the binding does.

**Not the same population as [`keyCodes`](#keycodes)**, and the difference has bitten twice: [`keyCodes`](#keycodes) only
reports a binding that ends in an infrared code, so a key that starts an activity or opens another
menu is absent from it. Anything asking "which pages are there and what do they bind" wants this,
or it silently loses every activity page.

Uses [`Container`](#container).

### `PowerOnDelay`

```ts
interface PowerOnDelay {
  group: number;
  /** The list the `Power` variable's off to on transition runs. */
  on: number;
  /** The one list holding the `0x72`. */
  delay: number;
  table: number;
  variable: number;
}
```

A device's power on delay on a Harmony 600, 650 or 700, read from the list its `Power` variable runs when it
goes from off to on. That on list calls the device's power command first and the delay list last, each by a
`0x7F`; the delay list holds one `0x72`, whose operand is `(table << 8) | variable` and whose variable is the
device's `PowerOnDelay_<identifier>`. Some devices carry a further instruction between the two calls, or a third
call after them. The off transition sends a code of the device with no delay.

The Harmony One, the Harmony 525 and the Harmony 880 and 885 state the delay inline instead, as a `0x7C`,
which `powerOnInstructions` reads.

### `powerOnDelays`

```ts
function powerOnDelays(c: Container): PowerOnDelay[]
```

Every device's power on delay on the Harmony 600, 650 and 700, by the route [`PowerOnDelay`](#powerondelay) describes.

Uses [`Container`](#container), [`PowerOnDelay`](#powerondelay).

## Its screens

Drawn as the remote draws them, and a drawing written as a PNG.

### `describeChoices`

```ts
function describeChoices(c: Container, choices: readonly ScreenChoice[]): string[]
```

A screen variant's conditions in words, one per branch the program took.

**The name is the point.** A variant is a list of switch arms, and "arm 1 of 2 at state 35" tells a
person nothing, while `PS3_Power = 1` tells them exactly when the screen looks like that. Base slot 0
names the state variables, so the two readings meet here.

Only some variables are named: one Harmony One configuration has 46 base slot 13 records and 12 names, so
an unnamed one is shown by its index rather than invented, since a name made up for it would read as one the
configuration states.

Uses [`Container`](#container), [`ScreenChoice`](#screenchoice).

### `encodePng`

```ts
function encodePng(width: number, height: number, rgb: Uint8Array, channels: 3 | 4 = 3): Uint8Array
```

A truecolour PNG from RGB rows, or from RGBA rows when `channels` is 4, which is colour type 6. Each row is
prefixed with filter type 0, which is no filter.

### `PngHeader`

```ts
interface PngHeader {
  readonly width: number;
  readonly height: number;
  readonly bitDepth: number;
  /** 0 grey, 2 truecolour, 3 palette, 4 grey with alpha, 6 truecolour with alpha. */
  readonly colourType: number;
  readonly interlace: number;
  readonly chunks: readonly string[];
}
```

What [`readPng`](#readpng) finds in a file: its header's fields and its chunks' kinds in order.

### `Raster`

```ts
interface Raster {
  width: number;
  height: number;
  /** One entry per pixel, row major: an RGB565 value, or `UNDRAWN`. */
  pixels: Int32Array;
}
```

A drawn screen: its size, and a colour for every pixel.

### `rasterPng`

```ts
function rasterPng(raster: Raster, undrawn?: [number, number, number]): Uint8Array
```

A whole raster as a PNG, which is the two calls above and the pair a caller almost always wants.

Uses [`Raster`](#raster).

### `readPng`

```ts
function readPng(bytes: Uint8Array): PngHeader
```

A PNG file read back far enough to say it decodes: the signature, every chunk's length and CRC, `IHDR` first
and `IEND` last with nothing after it, the `IDAT` chunks together, and their data inflated to exactly one
filter byte and one row of samples per row, each filter byte one of the five PNG defines. A file that fails
any of it throws a `RangeError` saying which. **Interlaced images are read only as far as the header**, since
their data is seven passes of other sizes; a caller that refuses them refuses them by the header's field.
The pixels are not unfiltered: nothing here needs them, and a file whose rows inflate to the right length
with valid filter bytes is one a decoder can unfilter.

Uses [`PngHeader`](#pngheader).

### `RenderedPage`

```ts
interface RenderedPage {
  raster: Raster;
  /** How many pictures were drawn, and how many the program named and this could not decode. */
  pictures: number;
  picturesMissing: number;
  /** How many filled rectangles were drawn, opcode 1, `SCREEN_FILL`. */
  fills: number;
  /** How many strings were drawn, and how many glyph codes had no glyph in the selected font. */
  strings: number;
  glyphsMissing: number;
  /**
   * Switches passed, each of which had more than one target.
   *
   * A screen is one path through the program, so this is how many other screens the same program can
   * draw. Zero means the page has exactly one appearance.
   */
  branches: number;
}
```

A page of a configuration drawn as the remote draws it, and what the drawing met.

Uses [`Raster`](#raster).

### `renderPage`

```ts
function renderPage(c: Container, page: ModePage): RenderedPage | undefined
```

Render a mode page, which is the unit a person sees: one screen of one mode.

Uses [`Container`](#container), [`ModePage`](config-types.md#modepage), [`RenderedPage`](#renderedpage).

### `renderPages`

```ts
function renderPages(c: Container): (RenderedPage | undefined)[]
```

Every mode page rendered, in mode table order, which is the order [`keyLabels`](#keylabels) indexes them by.

Uses [`Container`](#container), [`RenderedPage`](#renderedpage).

### `renderVariants`

```ts
function renderVariants(
  c: Container,
  address: number,
  limit = 12,
  observe?: (text: TextDrawn) => void,
): { variants: ScreenVariant[]; truncated: boolean }
```

Every appearance a page can have, or as many as `limit` allows.

Uses [`Container`](#container), [`TextDrawn`](config-types.md#textdrawn), [`ScreenVariant`](#screenvariant).

### `SCREEN_SIZES`

```ts
const SCREEN_SIZES: Readonly<Record<number, { width: number; height: number }>>
```

Each platform's screen in pixels, by the platform number a configuration states.

### `ScreenChoice`

```ts
interface ScreenChoice extends ScreenCase {
  /** The base slot 13 state variable the switch reads. `inventory.ts` turns it into a name. */
  variable: number;
  /** How many arms the switch had, so a caller can say one of how many. */
  arms: number;
}
```

A branch a screen took, which is what says under what conditions the screen looks like this.

Uses [`ScreenCase`](config-types.md#screencase).

### `ScreenVariant`

```ts
interface ScreenVariant {
  page: RenderedPage;
  /** The arms taken, in the order the program met them. Empty for a page that cannot vary. */
  choices: ScreenChoice[];
}
```

One way a page can look, and the choices in its program that give it.

Uses [`RenderedPage`](#renderedpage), [`ScreenChoice`](#screenchoice).

## Our record

What a configuration we built says about itself, the document it was built from by its id and its checksum among it, read back off a configuration as `ourRecord(parse(bytes))`; undefined on one that carries none. [`matchRecord`](#matchrecord) holds a document an application keeps against it.

### `matchRecord`

```ts
function matchRecord(
  record: OurRecord,
  document: Recipe,
): 'same-document' | 'changed-since' | 'another-document'
```

**Whether `document` is the one `record` was built from**: `same-document` where its checksum is the record's, so the
configuration on the remote is a build of exactly this document; `changed-since` where its id is the record's and its
checksum is not, so it is that document edited after the build; `another-document` otherwise, a document without an
id among them unless its checksum is the record's. An application holding several documents asks of each and opens the
one that is the same, or the one changed since, before it offers to take the remote over.

Uses [`OurRecord`](#ourrecord-type), [`Recipe`](#recipe).

### `OUR_RECORD_MAX_BYTES`

```ts
const OUR_RECORD_MAX_BYTES = 0x2000
```

The most bytes a record may take, the mark to the padding's end.

### `OurRecord` (type)

```ts
interface OurRecord {
  readonly kind: 'record';
  readonly version: number;
  readonly sdkVersion: string;
  readonly documentId?: string;
  readonly checksum: string;
  readonly devices: readonly {
    readonly name: string;
    readonly catalogue?: {
      readonly entry: string;
      readonly source?: string;
      readonly manufacturer?: string;
      readonly model?: string;
      readonly type?: number;
    };
  }[];
  readonly activities: readonly { readonly name: string; readonly type: string }[];
  readonly size: number;
}
```

**What a configuration of ours carries, read back**: the record's own version, the FHSDK's version that built it, the
document it was built from by its id and its checksum, and the document's devices and activities by name. `size` is
the record's bytes in the configuration.

* `documentId`: the document's own id, [`Recipe.id`](#recipe); absent where the document had none.
* `checksum`: the SHA-256 of the document as it was built, over its canonical text, as 64 hex digits: what
  [`matchRecord`](#matchrecord) holds a document an application keeps against.
* [`devices`](#devices): in the document's order, each its name and the catalogue device the document names for it, `entry` its
  [`RecipeDevice.device`](#recipedevice), `source`, `manufacturer` and `model` where its carried definition states them, and `type`,
  Logitech's number for its kind, for a device made of learned commands, `learned/<n>`, whose entry names no catalogue
  device to look its kind up in; no `catalogue` for a device kept on the codes a remote stored, which names none.
* [`activities`](#activities): in the document's order, each its name and its type, Logitech's word, `WatchTV`.

### `ourRecord`

```ts
function ourRecord(c: Container): OurRecord | OurRecordOfAnotherVersion | undefined
```

**The record `c` carries**, read back, or undefined where it carries none: a configuration with nothing between its
name tree and base slot 1, Logitech's among them, one whose bytes there are not marked as ours, and one whose record
an edit retired. **A record of a version this build does not read is answered as that**, [`OurRecordOfAnotherVersion`](#ourrecordofanotherversion),
never thrown: an earlier build's record on a remote is an ordinary thing to meet. A record of this version that is
marked as ours and does not read, damaged, is refused with [`OurRecordError`](#ourrecorderror) rather than read as none, since what an
application finds its document by has to be what was built.

Uses [`Container`](#container), [`OurRecord`](#ourrecord-type), [`OurRecordOfAnotherVersion`](#ourrecordofanotherversion).

### `OurRecordError`

```ts
class OurRecordError extends Error {}
```

A record that is marked as ours and cannot be read, damaged, and content that cannot be carried: too large, or not
the content a record holds.

### `OurRecordOfAnotherVersion`

```ts
interface OurRecordOfAnotherVersion {
  readonly kind: 'another-version';
  readonly version: number;
  readonly size: number;
}
```

**A record of ours of a version this build does not read**: one an earlier build wrote, or a later one. Marked as ours
and found where a record sits, so its bytes are accounted for and an edit retires it, but nothing of what it says is
read: an application treats the configuration as one of ours whose document it cannot find, as for a document lost.

### `Recipe`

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
   * `startupAssistant`, `welcomeTour`, `screenSounds`, `screenSensitivity` and `TwelveHourClock`; and a Harmony 600,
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

A recipe. The activities are in the order the activity menu lists them.

Uses [`RecipeModel`](#recipemodel), [`RecipeDevice`](#recipedevice), [`RecipeActivity`](#recipeactivity), [`RecipeFavourites`](#recipefavourites), [`RecipeSetting`](#recipesetting), [`RecipeIds`](#recipeids).

### `RecipeActivity`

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

One activity: its name, MyHarmony's type, its devices, and its working screen's items in order, which
a person chooses and the compile does not derive. Absent or empty is a screen with no item.

Uses [`RecipeActivityDevice`](#recipeactivitydevice), [`RecipeScreenItem`](#recipescreenitem), [`RecipeKey`](#recipekey), [`RecipeActivityStep`](#recipeactivitystep), [`RecipeSequence`](#recipesequence), [`RecipeSubscreen`](#recipesubscreen), [`RecipeAttention`](config-types.md#recipeattention).

### `RecipeActivityDevice`

```ts
interface RecipeActivityDevice {
  readonly device: string;
  readonly input?: string;
  readonly roles: readonly ActivityRoleName[];
}
```

One device's part in an activity: the input it is switched to, by the catalogue's name, and its roles.

Uses [`ActivityRoleName`](#activityrolename).

### `RecipeActivityStep`

```ts
type RecipeActivityStep = RecipeCommandStep | { readonly sequence: string } | RecipeChannelStep;
```

One step an activity takes at its start or its end beyond what its devices need anyway: a device's command, a
pause in tenths of a second, one of the activity's sequences by its name, or a channel tuned through a device,
[`RecipeChannelStep`](#recipechannelstep). The first three are the toolkit's `ActivityStep`'s; the channel is the document's alone, since
the toolkit's step has no channel. Devices by name, since the recipe names a device by its name underneath. Version 2.

Uses [`RecipeCommandStep`](#recipecommandstep), [`RecipeChannelStep`](#recipechannelstep).

### `RecipeChannelEntry`

```ts
interface RecipeChannelEntry extends RecipeChannelStep {
  readonly label?: string;
}
```

**An entry of an activity's screen, or of one of its subscreens, that tunes a channel through a device**: the
channel's digits as text, a leading zero kept, tuned the way the device's channel tuning says, as a channel step at an
activity's start does, [`RecipeChannelStep`](#recipechannelstep), and drawn under `label`, the channel itself where none is given. Not on a
device's own screen, whose entries are that device's commands.

**Why it exists**: the Harmony One and the Harmony 600, 650, 665 and 700 take no favourite channels in a document,
`unwrittenFavourites`, and a person puts channels on a page of their own instead, a subscreen; a takeover of a setup
holding favourites makes each one such an entry, [`finishTakeover`](#finishtakeover). Built by a model whose compiled family sends a
channel through the device's number sender, [`shared/channels.ts`](../../../packages/config/src/shared/channels.ts). Version 2.

Uses [`RecipeChannelStep`](#recipechannelstep).

### `RecipeChannelStep`

```ts
interface RecipeChannelStep {
  readonly device: string;
  readonly channel: string;
}
```

A channel tuned through a device of the document as a step at an activity's start or its end: the channel's digits
**as text**, so a leading zero survives, as a favourite channel's does, and the device tunes it the way its channel
tuning says. A step of the activity's own and never of a sequence: a Harmony Touch, the one remote whose documents
were measured holding one, keeps a channel step among an activity's start steps, and its engine skips a sequence's
step of any kind but a command or a pause, [`reference/architectures/harmony-touch/activities-and-buttons.md`](../../architectures/harmony-touch/activities-and-buttons.md). Version 2.

### `RecipeCommand`

```ts
interface RecipeCommand {
  readonly code?: RecipeCommandCode;
  readonly sending?: RecipeSending;
  /**
   * **Taken away**: the definition has this command and the person does not want it. Stated only as `true`, and
   * alone, since a command taken away has no code and is not sent. The definition is left as it came, so fetching it
   * again keeps the command taken away, and dropping the mark gives the command back. A device's commands, its default
   * keys and screen among them, are its definition's without the ones taken away, `removedCommands`. Version 2.
   */
  readonly removed?: true;
}
```

One command a person changed, [`RecipeDevice.commands`](#recipedevice): a code of its own, how it is sent, or both; or, for a command
of the device's definition, the mark that it is taken away.

Uses [`RecipeCommandCode`](#recipecommandcode), [`RecipeSending`](#recipesending).

### `RecipeCommandCode`

```ts
type RecipeCommandCode = { readonly keycode: string; readonly source?: string } | RecipeLearnedCode;
```

A code for one command: the catalogue's own notation, or a code held as pulses, [`RecipeLearnedCode`](#recipelearnedcode). The toolkit's
`CommandCode` is this. **Either form may say where the code came from**, `source`, as a carried definition says it of
its own codes, [`RecipeDefinition.source`](config-types.md#recipedefinition): the archive, Logitech's service, a configuration taken over, learned from
hardware, typed by hand. Absent is not known, and nothing fills it in. Information only, which limits nothing.

Uses [`RecipeLearnedCode`](#recipelearnedcode).

### `RecipeCommandStep`

```ts
type RecipeCommandStep = { readonly device: string; readonly command: string } | { readonly pause: number };
```

One step of a version 2 sequence: a device's command by the device's name and the command's, or a pause in
tenths of a second, as the toolkit's `SequenceStep` counts a pause.

### `RecipeCopiedFrom`

```ts
interface RecipeCopiedFrom {
  readonly entry: string;
  readonly version: string;
  /**
   * **The fingerprint of the device as the copy left it in this document**, its content and its own keys and screen,
   * where the entry carried a layout of the device's own map: the version names the entry's content on every model,
   * and this what the copy laid on this document's model, so a later comparison tells a device changed here from an
   * entry changed on another model's layout. Absent where the entry carried no layout, the version saying it all, and
   * where a replacement kept the arrangement the document made for the device's own map, which is the document's and
   * no layout of the entry's to follow.
   */
  readonly asCopied?: string;
}
```

**Which entry of a person's device library a device was copied from**, [`RecipeDevice.copiedFrom`](#recipedevice): the entry's id,
which it keeps through every version, and the version copied, the fingerprint of the entry's content at the time.
The device follows that entry and no other: it is behind where the entry's version has moved on and the device is
as it was copied.

### `RecipeDevice`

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

One device: what the remote calls it, its catalogue entry as `<manufacturer>/<file>`, and MyHarmony's
"I want to keep this device on when switching Activities", absent meaning off.

Uses [`RecipeDeviceKey`](#recipedevicekey), [`RecipeKey`](#recipekey), [`RecipeDefinition`](config-types.md#recipedefinition), [`DeviceTiming`](#devicetiming), [`DeviceInputs`](#deviceinputs), [`DeviceState`](#devicestate), [`RecipeDevicePower`](#recipedevicepower), [`DeviceChannelTuning`](#devicechanneltuning), [`RecipeDeviceScreenItem`](#recipedevicescreenitem), [`RecipeSubscreen`](#recipesubscreen), [`RecipeCommand`](#recipecommand), [`RecipeCopiedFrom`](#recipecopiedfrom).

### `RecipeDeviceKey`

```ts
interface RecipeDeviceKey {
  readonly place: number;
  readonly press?: 'short' | 'long';
}
```

A device key, [`RecipeDevice.key`](#recipedevice).

### `RecipeDevicePower`

```ts
interface RecipeDevicePower extends Partial<DevicePower> {
  readonly alwaysOn?: boolean;
}
```

[`RecipeDevice.power`](#recipedevice): the catalogue's power members a person states, and whether the device is always on.

Uses [`DevicePower`](#devicepower).

### `RecipeDeviceScreenItem`

```ts
type RecipeDeviceScreenItem = RecipeScreenCommand | RecipeSubscreenEntry;
```

One entry of a device's own screen: one of the document's commands, or an entry opening one of the device's subscreens.

Uses [`RecipeScreenCommand`](#recipescreencommand), [`RecipeSubscreenEntry`](#recipesubscreenentry).

### `RecipeFavourites`

```ts
interface RecipeFavourites {
  readonly device: string;
  readonly channels: readonly (string | { readonly channel: string; readonly name?: string })[];
}
```

One device's favourite channels, in the order of the remote's favourite keys: the device by its setup
name, and each channel as **text**, because Logitech's service holds a channel as text and a leading
zero is a channel of its own ("07" is not "7"), [`reference/logitech/service.md`](../../logitech/service.md), "Button maps". A digit,
a dot or a dash only, the characters MyHarmony's favourites screen reads a channel number for.

**A channel is its text, or the text with a name**, `{ channel, name }`: the name a person gave it, which a remote
with a screen may show beside it and one without keeps in the document alone. The one shape for every model, since
a favourite is the same thing on each, [`reference/how-a-harmony-works.md`](../../how-a-harmony-works.md), "A favourite channel is a screen button,
and the channel is text": a device, the channel it tunes, a name and an order. `favouriteChannel` reads either form.

**An empty list states that the device has none**, which is not the same as stating nothing: a remote that keeps its
favourites in documents of its own, the Harmony Touch, is given documents holding none for an empty list, and keeps
the ones it holds where the device's favourites are not stated at all. A build whose configuration holds no
favourite it was not given, every compiled family's, builds an empty list as it builds none.

**Built for the Harmony 300, 350 and Touch**, the 300 and 350 composing them onto the device's map with no screen to
show a name on, the Touch writing them into its three favourites documents. Every other family's build refuses a
recipe that states a channel, since none of them writes a favourite channel, rather than build a configuration
without what the recipe asked for, and `check` lists them for those models from the same rule,
[`Family.buildRefusals`](config-types.md#family); an empty list asks for nothing and is refused by none.

### `RecipeIds`

```ts
interface RecipeIds {
  readonly device?: number;
  readonly activity?: number;
  readonly sequence?: number;
}
```

[`Recipe.highestIds`](#recipe): per kind, the highest number an id of that kind has carried, the toolkit's ids being a letter
and a number, `d3` a device's, `a2` an activity's, `s1` a sequence's. Three numbers is the smallest record that
keeps the ids apart without listing every id ever given; a kind absent is one that never had an id past what the
document holds now. No build reads it, nor needs to: it changes no byte a remote receives.

### `RecipeKey`

```ts
interface RecipeKey {
  readonly key: string;
  readonly press?: RecipePress;
  readonly action: RecipeKeyAction;
}
```

What one key does, [`RecipeDevice.keys`](#recipedevice) for a device's own map in device mode and [`RecipeActivity.keys`](#recipeactivity) for an
activity's: the key by Logitech's word for it, the press, short unless given, and what it does: a command of any
device of the recipe, by the device's name and the command's, a sequence of the same owner's screen by its name, or
nothing at all. **A key keeps what it was given until the person changes it**: the toolkit writes an owner's whole
map when the owner is made, worked out from the catalogue and the roles once, and a build reads only the map, so a
key not listed does nothing, and a command taken away, a catalogue entry changed or a device joining an activity
moves no key. A person works a map out again by resetting it, `recipe.resetKeys`.

**The key is named by its word, `VolumeMute`, `Info`, `Number0`, never by a number.** The words are Logitech's,
the ones every model's drawing carries, `packages/silhouettes` and `reference/silhouettes/`, and they are the same
key on every model that has it, where a scan code is a number inside one family's firmware: Mute is scan 9 on a
Harmony One and another number on a Harmony 650, and a Harmony Touch has no scan codes at all. So a document moved
to another model still means the same keys, and only the family that builds for the model turns a word into its
own number, [`Family.recipeKeys`](config-types.md#family). Which words a model takes is the family's to say, and the toolkit asks it,
`recipe.keyNames`; this module only reads that a key has a name.

Uses [`RecipePress`](#recipepress), [`RecipeKeyAction`](#recipekeyaction).

### `RecipeKeyAction`

```ts
type RecipeKeyAction =
  | { readonly device: string; readonly command: string }
  | { readonly sequence: string }
  | { readonly nothing: true };
```

What a key does: a device's command, by the device's name and the command's, one of the activity's sequences,
or nothing.

### `RecipeLearnedCode`

```ts
interface RecipeLearnedCode {
  readonly learned: readonly number[];
  readonly periodNs: number;
  readonly held?: readonly number[];
  readonly release?: readonly number[];
  readonly toggled?: {
    readonly learned: readonly number[];
    readonly held?: readonly number[];
    readonly release?: readonly number[];
  };
  readonly source?: string;
}
```

**A code held as pulses**: how fast the lamp flickers and how long it is lit and dark, in turn, and nothing of any
family's stored bytes, so a setup moves to another model with it. The form a code learned from a device's original
remote takes, the first run and a carrier, and the form a code a takeover keeps takes, every run the remote stored.

* `learned`, the first run, what a press sends once, from its first duration: a silence in front of the first flash
  included where the code has one.
* **A run is one flat list of whole numbers, microseconds, alternating flash and pause**, starting with a flash:
  `[9000, 4500, 560, 560]` is a flash of 9000, a pause of 4500, a flash and a pause of 560 each. A run that starts
  with a pause starts with 0, a flash of no length, `[0, 50000, 9000, 4500]`. **Two durations of one kind side by
  side, which a stored record can hold, have a 0 between them**, a duration of the other kind of no length:
  `[560, 560, 0, 560]` is a flash and two pauses of 560 in a row. A 0 stands nowhere else, so a run has one
  spelling, and the reader refuses any other with its place.
* `periodNs`, the carrier as its period in nanoseconds, `floor(1e9 / hertz)`, as every compiled remote stores it,
  so a kept code's carrier comes back to the nanosecond, [`reference/config-format/infrared-records.md`](../../config-format/infrared-records.md), "The carrier".
* `held`, what is sent again and again while the key stays down, and `release`, what is sent when it comes up,
  each absent where the code has none: the three blocks of a record, "Once, held and tail".
* `toggled`, the same three runs with the code's toggle bit flipped, which a remote alternates with the first group
  press by press, "Two pointer groups: a toggling code".
* `source`, where the code came from; absent is not known. `configuration` is a code kept from a configuration
  other software built, [`CODE_FROM_A_CONFIGURATION`](#code_from_a_configuration).

**Every run is kept as the durations were given, never joined**: two durations of one kind side by side stay two,
since a remote stores some codes so, and a code joined comes back in other words.

### `RecipeModel`

```ts
interface RecipeModel {
  readonly name: string;
  readonly skin?: number;
}
```

The model a recipe is for: Logitech's name and the skin where known.

### `RecipePress`

```ts
type RecipePress = 'short' | 'held' | 'double';
```

How a key is pressed, wherever a key's choice or a key's place names one: `held` is the long press, a second
command chosen by how long the key is down, which is a property of the key, and not repeating while held, which is
the command's, [`reference/how-a-harmony-works.md`](../../how-a-harmony-works.md); `double` is two presses in quick succession, which a Harmony
Touch's gestures take. `double` is of version 2. Which presses a model has is its family's to say.

### `RecipeScreenCommand`

```ts
interface RecipeScreenCommand {
  readonly device: string;
  readonly command: string;
  readonly label?: string;
  readonly icon?: string;
  readonly blank?: true;
  readonly circle?: string | false;
  /**
   * **The colour of the entry's button**, written `#rrggbb`: the box it is drawn on, where the remote draws every entry
   * of a screen in its kind's one colour. Absent is that colour. A circle stands on it as on any box.
   */
  readonly colour?: string;
}
```

A command entry of a screen list: a device's command, by the device's name and the command's, and in version 2 what
the entry shows and what stands behind it, two separate things.

* **What it shows**: a text, `label`, absent for the label its device's own screen gives the command or the command's
  own name; an icon, `icon`, by its name in Material Design Icons as an activity's icon is named; or
  nothing, `blank`. One of the three: a text and an icon together, or either beside `blank`, is what the check lists
  and a build refuses, since an entry on a Harmony One's screen has no room for both.
* **What stands behind it**: a colour circle, `circle`, one of the four colour keys' colours by its name, which each
  family shades as its screens draw that key, or a colour written `#rrggbb`; `false` for none.

Left out, each is its default, [`screenEntryLook`](#screenentrylook): a colour key is its circle with its word on it, a symbol key its
symbol with no word and no circle, every other entry its text.

### `RecipeScreenItem`

```ts
type RecipeScreenItem =
  | RecipeScreenCommand
  | { readonly sequence: string }
  | RecipeSubscreenEntry
  | RecipeChannelEntry;
```

One item of an activity's working screen: a device's command by the label that device's own screen
draws it under, or a sequence, Logitech's "sequence" of MyHarmony, by the name of one of the activity's own,
[`RecipeActivity.sequences`](#recipeactivity). **A sequence is written by its commands and in no other form**: its steps name a
device's command and never a key, so a document moved to another model means the same commands. Or a channel tuned
through a device, [`RecipeChannelEntry`](#recipechannelentry). Version 2.

Uses [`RecipeScreenCommand`](#recipescreencommand), [`RecipeSubscreenEntry`](#recipesubscreenentry), [`RecipeChannelEntry`](#recipechannelentry).

### `RecipeSending`

```ts
interface RecipeSending {
  /**
   * How many times one press sends the code, from 1: how many times it repeats what a held key repeats. On a code that
   * is sent once and then followed by a short repeat frame, the frame and as many repeat frames, as Logitech's compiler
   * writes such a code for a device stating a count, `reference/infrared/sending.md`, "How many times a press sends a
   * code".
   */
  readonly copies?: number;
  /**
   * How long one press holds the code, in milliseconds: a press that sends for that long whatever the finger does, the
   * least the remote sends and less than one frame more, its frames counted at the length the code plays them.
   */
  readonly holdMs?: number;
  /**
   * How long a held key waits after its first send before it repeats, in milliseconds: from the start of the press's
   * first frame, its lead in not counted, to the start of the first repeat. Longer than the press's own frames, since
   * the repeat starts when the press has been sent. It is the length of what a press sends, so a tap of the key lasts
   * that long too.
   */
  readonly heldDelayMs?: number;
  /** The time from one repeat of a held key to the next, in milliseconds: longer than one repeat's own frames. */
  readonly heldPaceMs?: number;
  /** The silence before the first block, in milliseconds. */
  readonly leadInMs?: number;
}
```

How one command is sent, where a person tuned it over what its code and the catalogue state. **The four values a
person tunes**, each on the command and used wherever the command is sent, a key, a screen entry, a sequence or a
start: how many times one press sends the code, `copies`; how long one press holds it, `holdMs`; how long a held key
waits before it repeats, `heldDelayMs`; and how fast it then repeats, `heldPaceMs`. Beside them the silence before the
first block, `leadInMs`, the lead in the compiled families' composers already take per command. Every time is in
milliseconds. A member left out is what the code and the catalogue state.

**A hold excludes the wait and the pace.** A command held for a time, `holdMs`, is sent once, for that long, and
does not repeat, so it has no wait before a repeat and no pace: `holdMs` beside `heldDelayMs` or `heldPaceMs` on
one command is refused by the reader, so by every change, `recipe.setDeviceCommand` among them, and by
`recipe.open`. Every other pair goes together.

**How far each value goes.** `copies` is a whole number from 1; each time is a number from 0, and a part of a
microsecond is not stored. Past that the range is the model's, which its family states for each value its build
takes, [`SendingRange`](#sendingrange): on the Harmony One, 300, 350, 600, 650, 665 and 700 a count goes to 2047 and each time to
134180 ms, the most the record of one code stores; the Harmony Touch states no ceiling for its hold. A change
refuses a value outside the model's range, saying the range. **Inside the range the code decides**: a hold
shorter than one press of the code, or a wait or a pace no longer than the frames it is counted over, cannot be
built, and that needs the device's definition, so `recipe.check` lists it. Which of the five a model takes at all is
`capabilitiesOf(model).properties.commandTuning`.

**Which builds read which value is told per value by the model's family**, `buildsSending`: a compiled family
hands the values it builds to the composer of the device's records, so each lands on every record built from the
command, its own, a power step and an input step sending it. How long a held key waits before it repeats and how
fast it then repeats are the lengths of the record's first block and of its held block,
[`reference/config-format/infrared-records.md`](../../config-format/infrared-records.md), "Once, held and tail", so they land on the records that repeat while
held and not on a power step, which the remote never repeats; a family builds them only where its remote's record
player has been read, and a build of any other refuses a document stating one. **The Harmony Touch builds the hold
alone**, as the `Duration` of each step of the device's own lists that sends the command, the only place its engine
reads one, and refuses a hold on a command anything else also sends, [`families/harmony-touch/hold.ts`](../../../packages/config/src/families/harmony-touch/hold.ts).

### `RecipeSendingValue`

```ts
type RecipeSendingValue = keyof RecipeSending;
```

One of the values of [`RecipeSending`](#recipesending), by its member's name: what a family states it builds, [`Family.buildsSending`](config-types.md#family).

Uses [`RecipeSending`](#recipesending).

### `RecipeSequence`

```ts
interface RecipeSequence {
  readonly id?: string;
  readonly name: string;
  readonly steps: readonly RecipeCommandStep[];
}
```

A named sequence an activity owns: its id in the document, which the toolkit gives it as it gives a device's,
its name, and its steps, at least one of them sending a command. A step sends to any device of the document, and on
the remotes that keep a step to the activity's own devices that is their family's refusal, `stepsOutsideTheActivity`;
a key, a screen item and an extra step of the same activity name it. Version 2.

Uses [`RecipeCommandStep`](#recipecommandstep).

### `RecipeSetting`

```ts
type RecipeSetting = string | number | boolean;
```

One setting's value, [`Recipe.settings`](#recipe).

### `RecipeSubscreen`

```ts
interface RecipeSubscreen<Item = RecipeScreenItem> {
  readonly name: string;
  readonly screen: readonly Item[];
  /**
   * **The subscreen's own background colour**, written `#rrggbb`. Left out, the Harmony 600, 650, 665 and 700 derive one
   * from the screen it opens from, a shade of the device's or the activity's colour, and the Harmony One draws the
   * background of the screen above; built on those five, `Family.buildsSubscreenColours`, and refused as not built on
   * every other model.
   * Version 2.
   */
  readonly colour?: string;
}
```

**A subscreen on a device's or an activity's screen**, so a device or an activity with many commands
is organised by kind rather than paged through: its name, which the entry opening it draws, and its entries in
order, stated as the owner's screen states its own, a device's commands on a device's subscreen and, on an activity's,
a command of any of its devices or one of its sequences. An entry of a subscreen may open another subscreen. **Each subscreen is
opened by exactly one entry**, on the owner's screen or on a subscreen opened from it, so it has one way back; a subscreen
nothing opens, or opened twice, or only from within itself, is refused by the check and the build alike,
`subscreenRefusals`. Named once among its owner's subscreens. Version 2.

Uses [`RecipeScreenItem`](#recipescreenitem).

### `RecipeSubscreenEntry`

```ts
interface RecipeSubscreenEntry {
  readonly subscreen: string;
}
```

**An entry that opens a subscreen**, by the subscreen's name among its owner's subscreens, [`RecipeSubscreen`](#recipesubscreen): drawn
under that name, it opens the subscreen, and the subscreen's first entry goes back to the screen the entry sits on. One shape on
every model, the model's family saying what its build makes of it, `buildsSubscreens`. Version 2.

### `RecipeTarget` (type)

```ts
interface RecipeTarget {
  readonly skin: number;
  readonly model: Model;
  readonly family: Family;
}
```

The model a recipe names, its skin and its definition, and the family that builds for it.

Uses [`Model`](base.md#model), [`Family`](config-types.md#family-type).

### `SDK_VERSION`

```ts
const SDK_VERSION = '0.0.0'
```

The FHSDK's version, which every record states: the version the libraries' packages carry. It is
`0.0.0` until the first numbered release.

### `SendingRange`

```ts
interface SendingRange {
  readonly least: number;
  readonly most?: number;
}
```

**How far one value of [`RecipeSending`](#recipesending) may go on a family's remotes**, in the unit a document states it in: a count
for `copies`, milliseconds for every time. `most` is absent where the family states no ceiling. Stated per value by
the family whose build takes the value, [`Family.sendingRanges`](config-types.md#family) and [`DocumentFamily.sendingRanges`](#documentfamily), since the reader
knows no model's limits; the one judgement by it is `sendingRangeRefusal`, which a change and a build both ask, so
neither passes what the other refuses.

## Reading a configuration

The container out of its bytes, or out of Logitech's EzHex file, and what it says about itself.

The names a Harmony 300 or 350 keeps of its devices and their commands, in the archive inside its container.

### `allChecksPass`

```ts
function allChecksPass(checked: { checks: Record<string, boolean> }): boolean
```

Whether every check of a read configuration file held.

### `ConfigLanguage` (type)

```ts
interface ConfigLanguage {
  /** An IETF language tag, lower case, matching a key of `LANGUAGE_MARKERS`. */
  readonly tag: string;
  /** How many of that language's markers the container's strings matched. */
  readonly matched: number;
  /** The best any other language scored, which is 0 on every container in the corpus. */
  readonly runnerUp: number;
}
```

The language a configuration's own words are in, as [`configLanguage`](#configlanguage) judges it.

### `configLanguage`

```ts
function configLanguage(c: Container): ConfigLanguage | undefined
```

The language of a container's interface, or `undefined` because the evidence is too thin.

`undefined` is a real answer and the common one outside a user config: a safe mode container draws
fifty strings, almost all of them fault messages, and matches one marker. So the threshold is what
separates "this config is in Dutch" from "this container barely speaks", and the margin behind it
is one marker, which is thin and is stated rather than hidden.

Uses [`Container`](#container), [`ConfigLanguage`](#configlanguage-type).

### `Container`

```ts
class Container {
  /** Offset of the cookie within whatever was parsed: an EZHex file, or a read of a remote's flash. */
  readonly blobOffset: number;
  readonly length: number;
  readonly flashBase: number;
  readonly endAddr: number;
  readonly formatRaw: number;
  readonly pointerCount: number;
  readonly markerOffset: number;
  readonly marker: string;
  readonly family: Family;
  readonly trailerChecksum: number;
  /** The container itself, cookie through end marker. */
  readonly blob: Uint8Array;
  readonly sections: readonly Section[];
  /** Which raw slot the architecture record was found in, 1 normally and 0 on the Harmony 890 and 895. */
  architectureSlot?: number;
  /** Stated by section slot 1, see `ARCH_RECORD_SLOT`. */
  architecture: number | undefined;
  /** The u16 beside it, meaning not established. */
  versionWord: number | undefined;
  /** Slot 0's 0xFEED frame, undefined when absent. */
  frameLength: number | undefined;
  /** Slot 3's timestamp as `YYYY-MM-DDTHH:MM:SS`, see `CLOCK_RECORD_SLOT`. */
  builtAt: string | undefined;
  keys: KeyRecord[];
  checks: Record<string, boolean>;
  constructor(fields: {
      blobOffset: number;
      length: number;
      flashBase: number;
      endAddr: number;
      formatRaw: number;
      pointerCount: number;
      markerOffset: number;
      marker: string;
      family: Family;
      trailerChecksum: number;
      blob: Uint8Array;
      sections: readonly Section[];
    });
  get hasKeyTable(): boolean;
  /**
   * How many bytes slot 0's frame occupies, terminator included.
   *
   * `frameLength` is the field, and for an empty frame the field is **zero**, which is a sentinel
   * meaning `EMPTY_FRAME_LENGTH` and nothing in the type says so. Three call sites decoded it
   * separately and a caller writing `frameLength + FRAME_END_LENGTH` gets 2 where the answer
   * is 7: so read, the frame tiles to the next section on 24 of the 26 containers that have one, and
   * the two misses are exactly the two empty frames.
   */
  get frameExtent(): number | undefined;
  /** The pointer count the header states, independent of `pointerCount`. */
  get statedPointerCount(): number;
  /**
   * The **legacy label**, kept because every document and sample table here uses it.
   *
   * It splits one byte into nibbles and prints them as major.minor, which reads as a plausible
   * version for `0x14` to `0x17` and as nonsense otherwise: a Harmony 350's container comes
   * out `0.15`, a lower version than a remote five years older. The byte is the pointer count: prefer
   * `statedPointerCount`.
   */
  get formatVersion(): string;
  get allChecksPass(): boolean;
  /**
   * Convert an absolute flash address to an offset within the container blob.
   *
   * Undefined for a NULL pointer and for an address outside the blob.
   */
  blobOffsetOf(address: number): number | undefined;
  /**
   * Convert an absolute flash address to an offset within the file that was parsed.
   *
   * Distinct from `blobOffsetOf` by `blobOffset`, which is non zero whenever the container sits
   * inside something larger: an EZHex file with its XML header, or a read of a remote's flash. Conflating the
   * two silently shifts every section by the header length and produces a plausible looking
   * wrong answer rather than an error, which has already cost time here.
   */
  fileOffset(address: number): number | undefined;
  /** Bytes from this section's start to the next non NULL one, or to the end marker. */
  sectionLength(slot: number): number | undefined;
  /**
   * Read a section as a count followed by that many three byte flash pointers.
   *
   * Six sections per architecture are arrays of this shape, and they are recognised rather than
   * tabulated: the count is a `u8` or a `u16` and is accepted only when `width + 3 * count`
   * accounts for the section exactly. That test is strict enough to pick out the same six slots
   * in the same six slots per architecture across the corpus and in no others.
   *
   * Returns undefined when the section is not this shape, or when there is no blob to read.
   *
   * **A section that states its own form is never recognised by its length**: raw slot 0 where it reads as the name
   * tree's frame, `frameLength`. A frame opens with `0xED`, 237, and a tree of 710 bytes makes a section of 712,
   * which is one count byte and 237 pointers exactly. A Harmony 650 setup of three devices and one activity met
   * that length part way through its build: the census then took the tree for a table, a relocation rewrote three
   * bytes of it that happened to read as an address above the insertion, the frame's length among them, and the
   * next step found no name tree. The cookie and the terminator it validates say what the section is, and the
   * length agreeing with a count is chance.
   */
  pointerArray(slot: number): number[] | undefined;
  /**
   * The same read, with the bytes it occupies.
   *
   * `pointerArray` is this with the extent dropped. One implementation rather than two, because
   * the byte accounting of `coverage` needs exactly the width this loop settles on, and a second
   * copy of the width rule would be free to disagree with the first. The same reason there is one
   * opcode table.
   */
  pointerArrayAt(
      slot: number,
      empty = false,
    ): { values: number[]; start: number; length: number; width: number } | undefined;
  /** Which slots read as pointer arrays. A per architecture fingerprint in practice. */
  get pointerArraySlots(): number[];
  /**
   * The action list at an absolute flash address: a count, then that many instructions.
   *
   * ```
   * +0x00  u8   count
   *        { u16 operand; u8 opcode }[count]
   * ```
   *
   * Returns undefined when the address is outside the container. Nothing else is validated,
   * because there is nothing to validate against: what makes this reading believable is that
   * consecutive entries of the table sit `1 + 3 * count` apart, which `actionListPacking` checks
   * in aggregate rather than per list.
   */
  actionList(address: number): Instruction[] | undefined;
  /**
   * Where each instruction of one action list sits in the blob, for a rewriter that pokes a field.
   *
   * **Deliberately immediately below `actionList`, because the two share one rule** and the layout
   * is stated once per method rather than derived twice in different files: a list is a `u8` count
   * then `count` instructions of an operand `u16` and an opcode `u8`. If that rule ever changes,
   * both bodies are on the same screen. `compose.ts` uses this to renumber a state variable, whose
   * index sits either in an opcode byte or in an operand's low byte.
   *
   * Returns undefined on exactly the conditions `actionList` does, so a caller that has a parsed
   * list has an offset list of the same length.
   */
  actionListSites(address: number): { operandAt: number; opcodeAt: number }[] | undefined;
  /** Every action list the table at base slot 10 addresses, in table order. */
  actionLists(): Instruction[][] | undefined;
  /**
   * How many consecutive table entries sit exactly `1 + 3 * count` apart, and of how many.
   *
   * This is the check that carries the whole reading: the addresses come from the pointer table
   * and the counts come from the lists themselves, so agreement between them is two unrelated
   * parts of the file telling the same story. Across the corpus it holds for all but exactly four
   * pairs per config, and those four are the boundaries between the runs the lists are packed
   * into.
   */
  actionListPacking(): [number, number];
}
```

A configuration as read by [`parse`](#parse): its header, its table of sections, and its bytes, which every reader of
this package takes.

Uses [`Family`](config-types.md#family), [`Section`](config-types.md#section), [`KeyRecord`](config-types.md#keyrecord), [`Instruction`](config-types.md#instruction).

### `decodePayload`

```ts
function decodePayload(blob: Uint8Array, name = '<blob>'): Region
```

Extract the payload from an EZUp or EZHex file.

Uses [`Region`](config-types.md#region).

### `EzFileError`

```ts
class EzFileError extends Error {}
```

A configuration file that cannot be read: no header, or a header that does not say what follows it, or a payload
written as hex with an odd number of digits or with characters that are not hex.

### `EzHex`

```ts
interface EzHex {
  readonly name: string;
  readonly xml: string;
  readonly payload: Uint8Array;
  readonly declaredSize: number | undefined;
  readonly declaredChecksum: number | undefined;
  readonly intendedVersion: Partial<Record<IntendedVersionField, string>>;
  readonly checks: Record<string, boolean>;
  /** Where the header terminator puts the split, or undefined when there is no header. */
  readonly structuralSplit: number | undefined;
  readonly lineEnding: LineEnding | undefined;
}
```

A configuration file as Logitech's service delivers it: its text header, what the header states, and the
configuration after it, with the result of each check.

Uses [`IntendedVersionField`](#intendedversionfield), [`LineEnding`](config-types.md#lineending).

### `GspmError`

```ts
class GspmError extends Error {}
```

Bytes that are not a configuration, or one that cannot be read as its header states.

### `INTENDED_VERSION_FIELDS`

```ts
const INTENDED_VERSION_FIELDS = [
  'PROTOCOL',
  'SKIN',
  'FLASH',
  'BOARD',
  'SOFTWARETYPE',
  'ARCHITECTURE',
] as const
```

The six fields a compatibility check compares.

`SOFTWARETYPE` says which of the remote's images is running
and `ARCHITECTURE` is compared too; a field that is absent or empty matches anything, which
is how one entry is written to match every remote. `SOFTWARE` is **not** one of the six, so a
version that looks like a gate is not one. The reader looks up these six names only, so it drops `SOFTWARE`
before the comparison sees it.

### `IntendedVersionField`

```ts
type IntendedVersionField = (typeof INTENDED_VERSION_FIELDS)[number];
```

Uses [`INTENDED_VERSION_FIELDS`](#intended_version_fields).

### `Metadata`

```ts
interface Metadata {
  /** The file's whole text, so a caller can read what this reader does not model. */
  readonly xml: string;
  /** Where the length word sits in the blob, for the byte accounting. */
  readonly offset: number;
  /** The length the `u32` states, the archive only, excluding the word itself. */
  readonly length: number;
  readonly devices: readonly MetadataDevice[];
}
```

The list of devices and commands by name that a Harmony 300, 350, 890 or 895 configuration carries.

Uses [`MetadataDevice`](#metadatadevice).

### `metadataArchive`

```ts
function metadataArchive(c: Container): Metadata | undefined
```

The metadata archive of a container, or undefined where it holds none.

**The pointer first and a search behind it.** On the two architectures that are known to carry one
the slot is followed, which is the reading; the search is what would find one on an architecture
nobody has looked at, and it is deliberately kept rather than removed now that both slots are known,
because it is also the control: it finds the same offset the pointer does, so a slot that moved
would be noticed rather than turning into a silent undefined. A candidate is only tried when the
`u32` in front of it states the archive's own length, which is what makes a hit a hit rather than a
`PK` inside picture data.

Uses [`Container`](#container), [`Metadata`](#metadata).

### `MetadataCommand`

```ts
interface MetadataCommand {
  /** The index a base slot 5 record is addressed by, as the archive states it. */
  readonly index: number;
  readonly name: string;
}
```

One command of a device, by its number and its name.

### `MetadataDevice`

```ts
interface MetadataDevice {
  readonly name: string;
  readonly index: number;
  /** The archive's `DeviceId`, which is **not** a catalogue id. */
  readonly deviceId?: string;
  readonly commands: readonly MetadataCommand[];
}
```

One device as the list a configuration carries names it, with its commands.

Uses [`MetadataCommand`](#metadatacommand).

### `parse`

```ts
function parse(data: Uint8Array): Container
```

Read a configuration, from bytes read off a remote or from a file, into a [`Container`](#container). Refuses bytes that are not
one.

It looks for the container in the bytes it is given, so a read off a remote, a bare container and a file whose
payload follows its header as it is all parse directly. It does not unwrap a `.EZHex` file whose payload is
written out as hex inside the XML: pass such a file through [`payloadOf`](#payloadof) first, which hands back the bytes to parse
whatever form the file arrived in.

Uses [`Container`](#container).

### `parseEzhex`

```ts
function parseEzhex(blob: Uint8Array, name = '<blob>'): EzHex
```

Split an EZHex file into XML header and payload, two ways, and compare them.

The **structural** split is the format's own: the payload is everything after the line
carrying `</INFORMATION>`, and a file whose header is missing entirely is all payload. The
**declared** split is `BINARYDATASIZE` bytes off the end. Either can be absent, and when both
are present they must agree; the structural one is preferred, because it does not depend on
the file having been truncated or extended by a byte.

Falls back to locating a container cookie when neither is available, which is a guess and is
the only branch here that is.

Uses [`EzHex`](#ezhex).

### `payloadOf`

```ts
function payloadOf(blob: Uint8Array, name = '<blob>'): Uint8Array
```

Accepts whatever a config arrives as and hands back the bytes to parse.

A raw flash read from a remote is passed through untouched, because `gspm.parse` finds the
container inside a larger read of the flash on its own. Anything that starts as XML is unwrapped first.

### `summary`

```ts
function summary(c: Container): Record<string, unknown>
```

The container as a plain object, the same shape `tools/gspm_parse.py --json` emits.

That shape is the golden vector format, which is why the field names are snake_case here and
camelCase everywhere else: the vector is generated by the Python parser and read back by both,
so the JSON is a contract between the two rather than this package's own idiom.

Pointer array entries are counted rather than listed, because the largest array seen holds
8037 of them and would bury everything else.

Uses [`Container`](#container).

### `timestampOf`

```ts
function timestampOf(
  year: number, month: number, day: number, hour: number, minute: number, second: number,
): string
```

The one place a `builtAt` string is spelled, `YYYY-MM-DDTHH:MM:SS` with every field padded.

## Resources

What the codec asks its loader for, the fonts, the icon list, a PNG's deflate and SHA-256. The Node entry supplies them as it loads; a renderer supplies them through [`supplyResources`](#supplyresources) before it builds or draws. Reading a configuration asks for none of them.

### `CodecResources`

```ts
interface CodecResources {
  /** A cut of Oxanium, the bytes of `packages/config/fonts/Oxanium/static/Oxanium-<weight>.ttf`. */
  readonly oxanium: (weight: string) => Uint8Array;
  /** Material Design Icons' font, the bytes of `@mdi/font`'s `fonts/materialdesignicons-webfont.ttf`. */
  readonly iconFont: () => Uint8Array;
  /** Its icons' names and code points, the text of `@mdi/font`'s `scss/_variables.scss`. */
  readonly iconList: () => string;
  /** `bytes` as a zlib stream, RFC 1950, exactly as Node's `zlib.deflateSync` writes it at its defaults. */
  readonly deflate: (bytes: Uint8Array) => Uint8Array;
  /** The SHA-256 of `bytes`, in lower case hexadecimal. */
  readonly sha256: (bytes: Uint8Array) => string;
}
```

Everything the codec asks its loader for.

### `ResourceError`

```ts
class ResourceError extends Error {}
```

A resource the codec needed and nobody supplied, by its name.

### `supplyResources`

```ts
function supplyResources(resources: Partial<CodecResources>): void
```

Hand the codec what it asks for. Later calls replace the resources they name and keep the others.

Uses [`CodecResources`](#codecresources).

## Taking over a setup made with other software

What a configuration read, or the documents a Harmony Touch was given, says of its devices and activities, what it leaves for a person to say, and a chosen device held against the codes the remote sends for it.

Devices and activities imported from one document into another, empty or not, each adapted to what the target holds, with what was left out and what only the person can settle as data an application words itself.

A colour of the person's choice, and whether white text reads on it.

### `Adapted`

```ts
interface Adapted {
  readonly document: Recipe;
  readonly left: readonly AdaptedLeft[];
  readonly ids: AdaptedIds;
  readonly questions: readonly AdaptedQuestion[];
}
```

An import done, or asked about: the document made, what was not carried, and where each id went; or, where a
question is open, the target as given, nothing left and no id, and the questions.

Uses [`Recipe`](#recipe), [`AdaptedLeft`](#adaptedleft), [`AdaptedIds`](#adaptedids), [`AdaptedQuestion`](#adaptedquestion).

### `AdaptedActivityPart`

```ts
type AdaptedActivityPart =
  | 'powerOrder'
  | 'start'
  | 'end'
  | 'opensOn'
  | 'activityKey'
  | 'icon'
  | 'favourites';
```

A member of an activity a change writes on its own, `ActivityChanges`, as [`AdaptedLeft`](#adaptedleft) names one left out.

### `AdaptedDevicePart`

```ts
type AdaptedDevicePart =
  | 'keptOnBetweenActivities'
  | 'alwaysSendInput'
  | 'deviceKey'
  | 'timing'
  | 'power'
  | 'inputs'
  | 'states'
  | 'channelTuning';
```

A member of a device a change writes on its own, `DeviceChanges`, as [`AdaptedLeft`](#adaptedleft) names one left out.

### `AdaptedIds`

```ts
interface AdaptedIds {
  readonly devices: Readonly<Record<DeviceId, DeviceId>>;
  readonly activities: Readonly<Record<ActivityId, ActivityId>>;
  readonly sequences: Readonly<Record<SequenceId, SequenceId>>;
}
```

Every id of the source that was carried, and its id in the result: a device the person chose to use the target's for
maps to the target's.

Uses [`recipe.DeviceId`](config-recipe.md#recipedeviceid), [`recipe.ActivityId`](config-recipe.md#recipeactivityid), [`recipe.SequenceId`](config-recipe.md#recipesequenceid).

### `AdaptedLeft`

```ts
type AdaptedLeft =
  | { readonly left: 'device-part'; readonly device: DeviceId; readonly part: AdaptedDevicePart } & AdaptedWhy
  | { readonly left: 'command'; readonly device: DeviceId; readonly command: string } & AdaptedWhy
  | { readonly left: 'activity'; readonly activity: ActivityId } & AdaptedWhy
  | { readonly left: 'activity-part'; readonly activity: ActivityId; readonly part: AdaptedActivityPart } & AdaptedWhy
  | { readonly left: 'sequence'; readonly sequence: SequenceId } & AdaptedWhy
  | { readonly left: 'key'; readonly owner: Owner; readonly key: string; readonly press: RecipePress } & AdaptedWhy
  | { readonly left: 'screen'; readonly owner: Owner } & AdaptedWhy
  | { readonly left: 'screen-entry'; readonly owner: Owner; readonly entry: number } & AdaptedWhy
  | { readonly left: 'favourites'; readonly device: DeviceId } & AdaptedWhy;
```

One thing an import did not carry, a closed list. Every device, activity, sequence and owner is named by its id **in
the source**, so an application shows the person what they had:

* `device-part`: a member of the device the target does not take, [`AdaptedDevicePart`](#adapteddevicepart), such as a device key on a
  model without device keys;
* `command`: a change to one command of the device the target does not take;
* `activity`: the activity is not in the result, since the toolkit refuses it on the target;
* `activity-part`: a member of the activity the target does not take, [`AdaptedActivityPart`](#adaptedactivitypart), such as the screen it
  opens on on a model without one; also its mark on the favourite channels, where the target already marks another
  activity to show them, and its activity key, where taking it would take it off an activity the target held, since
  one activity shows them, one activity holds a key, and an import changes nothing the target held;
* `sequence`: one of the activity's own sequences the target does not take;
* `key`: one press of a key of a device's own map or an activity's the target does not take, a key it has no place
  for, a press its key lacks, a choice its family refuses, or a model whose keys nobody builds yet; also a key
  sending a command of a device that is not imported, `unknown`;
* `screen`: the owner's screen whole, where the target takes no screen at all;
* `screen-entry`: one entry of the owner's screen, counted from 0 in the source's list, the rest of the screen
  carried without it; also an entry sending a command of a device that is not imported, `unknown`;
* `favourites`: a device's favourite channels, which the target's build does not take.

Uses [`recipe.DeviceId`](config-recipe.md#recipedeviceid), [`AdaptedDevicePart`](#adapteddevicepart), [`AdaptedWhy`](#adaptedwhy), [`recipe.ActivityId`](config-recipe.md#recipeactivityid), [`AdaptedActivityPart`](#adaptedactivitypart), [`recipe.SequenceId`](config-recipe.md#recipesequenceid), [`recipe.Owner`](config-recipe.md#recipeowner), [`RecipePress`](#recipepress).

### `AdaptedQuestion`

```ts
type AdaptedQuestion =
  | { readonly ask: 'same-device'; readonly device: DeviceId; readonly held: readonly DeviceId[] }
  | { readonly ask: 'device-name'; readonly device: DeviceId; readonly name: string }
  | { readonly ask: 'activity-name'; readonly activity: ActivityId; readonly name: string }
  | { readonly ask: 'fewer-devices'; readonly over: number; readonly message: string }
  | { readonly ask: 'fewer-activities'; readonly over: number; readonly message: string };
```

One thing only the person can settle before an import goes ahead, a closed list, each answered in [`CopyChoice`](#copychoice). While
any is open the import changes nothing, so an application asks them all and imports again. Devices and activities
are named by their ids in the source, a device of the target by its id there:

* `same-device`: the target already holds `held`, each with the same content as `device`, as the library recognises
  the same device, `library.deviceVersion`; answered in [`CopyChoice.sameDevices`](#copychoice), one of `held` to use it, or
  `copy` to add the device again;
* `device-name`: the target already holds a device named `name`, the name the device would be added under;
  answered in [`CopyChoice.deviceNames`](#copychoice);
* `activity-name`: the same of an activity; answered in [`CopyChoice.activityNames`](#copychoice);
* `fewer-devices`: the devices to add are `over` more than the target has room for, after what it holds, in the
  toolkit's words; answered by choosing fewer, or by using devices the target holds;
* `fewer-activities`: the activities taking part are `over` more than the target has room for, after what it holds,
  in the toolkit's words; answered by choosing fewer.

Uses [`recipe.DeviceId`](config-recipe.md#recipedeviceid), [`recipe.ActivityId`](config-recipe.md#recipeactivityid).

### `AdaptedWhy`

```ts
interface AdaptedWhy {
  readonly reason: RefusalReason | 'not-built';
  readonly message: string;
}
```

Why a change could not be carried, in the toolkit's terms: a reason a change is refused, `RefusalReason`, with the
sentence it was refused in, or `not-built`, a function nobody has written yet, with its sentence. An application
words the reason itself and has the sentence for a person where it does not.

Uses [`recipe.RefusalReason`](config-recipe.md#reciperefusalreason).

### `beginTakeover`

```ts
function beginTakeover(c: Container | TakeoverDocuments): Takeover
```

**Begin the takeover of a configuration**: its devices with the numbers their codes spell, its activities with the
devices each uses, and what is still open. Every device is to be chosen; a device or an activity whose name could
not be read is to be named besides. **On a build of ours the choices come offered**, from our record: each device's
catalogue device, [`TakeoverDevice.catalogue`](#takeoverdevice), and each activity's type, [`TakeoverActivity.type`](#takeoveractivity), so that a document
lost is taken over again without a person looking every device up; still open, since the person may choose otherwise.

**Given documents**, a Harmony Touch's, [`TakeoverDocuments`](#takeoverdocuments), the family that serves the model begins it,
[`DocumentFamily.takeover`](#documentfamily), and the takeover keeps them, [`Takeover.documents`](#takeover). Refused as [`NoFamilyError`](#nofamilyerror) for a model no
family serves.

Not built yet: the takeover of a document family that takes nothing over, [`NotBuiltError`](#notbuilterror). The one family given
documents, the Harmony Touch's, takes its documents over, so no model meets it.

Uses [`Container`](#container), [`TakeoverDocuments`](#takeoverdocuments), [`Takeover`](#takeover).

### `carriesWhiteText`

```ts
function carriesWhiteText(colour: string, least: number = WHITE_TEXT_CONTRAST): boolean
```

**Whether white text reads on a background of this colour**: its contrast with white is at least `least`, which is
[`WHITE_TEXT_CONTRAST`](#white_text_contrast) where none is given. False for a text that is no `#rrggbb`. What an application asks while a
person picks a colour, with the least contrast the model's capabilities state, so the picker says no before the
check does.

### `ChoiceFit` (type)

```ts
interface ChoiceFit {
  /** How many of the numbers the remote's device sends the chosen device's code set holds. */
  readonly held: number;
  /** How many numbers the remote's device sends, `TakeoverDevice.numbers`: what `held` is out of. */
  readonly of: number;
  /** The numbers the chosen device's code set does not hold, as `TakeoverDevice.numbers` writes them. */
  readonly missing: readonly string[];
}
```

How a device chosen fits the device on the remote, [`choiceFit`](#choicefit), where its codes spell numbers to check it by.

### `choiceFit`

```ts
function choiceFit(device: TakeoverDevice, chosen: CarriedDevice): ChoiceFit | 'not-checked'
```

**A choice of device held against the remote**: of the numbers the remote's device sends, how many the chosen
device's code set holds, and which it does not. **Held is a command sending the device's code**, `keycodeSends`: its
number, its kind and its carrier, so a code set that spells a number in another kind of code, a biphase code where
the remote stored one whose bit is a pause's length, or at a carrier the remote's receiver does not read, does not
hold it, and the count says the choice does not fit where the numbers alone would say it does. A count and never a verdict: the archive holds ranges of near
identical code sets, one per model of a series, so a right choice may miss a code a person taught the remote, and
a neighbour of the right model may hold them all. An application shows the count and lets the person judge.

**`not-checked` where there is nothing to hold the choice against**: a device whose codes spell no number, being of
rhythms no reading reaches, and a device that sends nothing. Its own answer and never a count of none of none, which
would read as a choice that fits; how many codes the device has is [`TakeoverDevice.codes`](#takeoverdevice).

Uses [`TakeoverDevice`](#takeoverdevice), [`CarriedDevice`](#carrieddevice), [`ChoiceFit`](#choicefit-type).

### `contrastWithWhite`

```ts
function contrastWithWhite(colour: string): number | undefined
```

**The contrast of a colour with white**, 1 for white itself to 21 for black; undefined for a text that is no
`#rrggbb`.

### `CopyChoice`

```ts
interface CopyChoice {
  readonly devices?: readonly DeviceId[];
  readonly activities?: readonly ActivityId[];
  readonly sameDevices?: Readonly<Record<DeviceId, DeviceId | 'copy'>>;
  readonly deviceNames?: Readonly<Record<DeviceId, string>>;
  readonly activityNames?: Readonly<Record<ActivityId, string>>;
}
```

What an import takes from its source, by id: devices, and activities, each bringing the devices it uses. Either may
be left out. Then the person's answers to its questions, [`AdaptedQuestion`](#adaptedquestion), each by the source's id:

* `sameDevices`: for a device the target already holds with the same content, the target's device to use, or `copy`
  to add it again. An answer naming a device that is not the same is refused;
* `deviceNames` and [`activityNames`](#activitynames): the name to add a device or an activity under, in place of its own.

An answer to a question that does not arise is not used.

Uses [`recipe.DeviceId`](config-recipe.md#recipedeviceid), [`recipe.ActivityId`](config-recipe.md#recipeactivityid).

### `copyIntoDocument`

```ts
function copyIntoDocument(source: Recipe, target: Recipe, chosen: CopyChoice): Adapted
```

**Import chosen devices and activities from one document into another**: `target` with the devices and activities
of `source` that `chosen` names added after its own, each under an id of the target's, and what was left out,
[`AdaptedLeft`](#adaptedleft); or, while the person has something to settle, the target unchanged and the questions,
[`AdaptedQuestion`](#adaptedquestion). **An activity brings the devices it uses**: every device of its list, each copied whole, or the
target's own where the person answered so. A device copied brings its favourite channels, after the target's.
**Only an activity's list of devices is brought**: a key or a screen entry sending a command of a device that is
neither chosen nor in the list is left out as unknown, rather than a device added that the person did not ask for.

The devices and activities come in the source's order, after the target's. Nothing of the target's own is changed:
its remote settings, language, look and `about` stay its own, and so does its mark on the favourite channels and
every activity key it holds. **A whole setup moved to another model** is every device and activity of the source
imported into an empty document of that model, `recipe.create`.

Refused as a `ChangeRefused`, `unknown`, for an id the source does not hold, and `invalid` for an answer naming a
device of the target that is not the same device; as a [`RecipeError`](#recipeerror) for a document that did not come through
`recipe.open` or `recipe.create`; and as a change on the target's model is refused, a model no family serves.

Uses [`Recipe`](#recipe), [`CopyChoice`](#copychoice), [`Adapted`](#adapted).

### `finishTakeover`

```ts
function finishTakeover(takeover: Takeover, choices: TakeoverChoices): TakenOver
```

**Finish a takeover**: the document for `choices.model` holding every device a choice was made for and every
activity that has a name, and what was left or assumed on the way. The devices come in the remote's order and the
activities in the remote's, each activity's devices in the order it switched them on. The document is a start a
person looks over: `recipe.check` says what a build would refuse, as for any document.

Refused as the toolkit refuses a change: a model no family builds for, two devices under one name, a device chosen
twice, and more devices or activities than the model holds. **A takeover begun from documents**, [`Takeover.documents`](#takeover),
is finished by the family that began it, [`DocumentFamily.takeover`](#documentfamily), whose refusals are its own.

Uses [`Takeover`](#takeover), [`TakeoverChoices`](#takeoverchoices), [`TakenOver`](#takenover).

### `TakenOver`

```ts
interface TakenOver {
  readonly document: Recipe;
  readonly left: readonly TakeoverLeft[];
  /** Where each device of the document has its codes from, in the remote's order. */
  readonly devices: readonly TakenOverDevice[];
  /**
   * **The identifier the remote's configuration gave each device the document kept from it**, by the document's device,
   * where the configuration states one, `TakeoverDevice.identifier`: what a delay the remote saved for that device is
   * kept under. An application keeps it beside the document and hands it to a sync, `SyncRequest.formerIdentifiers`, so
   * a delay the remote saved before the takeover is reported by the document's device before the new configuration's
   * first start sweeps it. Never built into a configuration. Empty where no device states one.
   */
  readonly formerIdentifiers: readonly { readonly device: DeviceId; readonly identifier: number }[];
}
```

A takeover finished: the document made, and what it does not carry or carries on an assumption.

Uses [`Recipe`](#recipe), [`TakeoverLeft`](#takeoverleft), [`TakenOverDevice`](#takenoverdevice), [`recipe.DeviceId`](config-recipe.md#recipedeviceid).

### `TakenOverDevice`

```ts
interface TakenOverDevice {
  /** The remote's device, by its `TakeoverDevice.index`. */
  readonly device: number;
  /**
   * How many of its codes the device chosen sends; `none-chosen` where it was kept on its own codes alone, which counts
   * no code, so `kept` and `notKept` are then every code stored.
   */
  readonly fromChosen: number | 'none-chosen';
  readonly kept: number;
  readonly notKept: number;
}
```

**Where one device's codes come from in the document**, counted over the codes the remote stored for it,
[`TakeoverDevice.stored`](#takeoverdevice): those the device chosen sends, those kept as the remote had them, and those neither, each of
which is a `code-not-kept`. Where a device was chosen the three add up to the codes stored; where none was,
`fromChosen` is `none-chosen` and `kept` and `notKept` add up to them.

### `Takeover`

```ts
interface Takeover {
  readonly devices: readonly TakeoverDevice[];
  readonly activities: readonly TakeoverActivity[];
  /** What is still needed of a person, the devices first, in the configuration's order. */
  readonly open: readonly TakeoverOpen[];
  /**
   * **The documents the takeover was begun from**, on a remote given documents, a Harmony Touch: what its family
   * finishes it from, `finishTakeover`, which an application passes back unread. Absent on a takeover of a configuration.
   */
  readonly documents?: TakeoverDocuments;
  /**
   * **The remote's own settings its configuration holds**, by the names its family's settings give them, as the
   * family reads them back, `Family.readSettings`: how long the screen stays lit, whether the Remote Assistant greets
   * the remote at start, whether the tour is kept, whether its screen's sounds start on and the touch panel's level
   * the start sends, on a Harmony One.
   * `finishTakeover` states each where it differs from what a build of the document makes with nothing stated. Absent
   * where the configuration's family reads none back, and on a takeover of documents, whose family reads its own.
   */
  readonly settings?: Readonly<Record<string, boolean | number>>;
}
```

A takeover begun: what was found in the configuration, and what is still open.

Uses [`TakeoverDevice`](#takeoverdevice), [`TakeoverActivity`](#takeoveractivity), [`TakeoverOpen`](#takeoveropen), [`TakeoverDocuments`](#takeoverdocuments).

### `TakeoverActivity`

```ts
interface TakeoverActivity {
  readonly index: number;
  /**
   * The name the remote shows for it; undefined where none could be read. On a build of ours whose record names it, the
   * record's name, which is whole where the build drew it cut short with `..`.
   */
  readonly name: string | undefined;
  /**
   * The devices it uses, by their `TakeoverDevice.index`: those its start switches on, in that order, then those it
   * only puts on an input, then those it only sends a command to.
   */
  readonly devices: readonly number[];
  /** The devices its start switches on, in the order it switches them. */
  readonly switchesOn: readonly number[];
  /** The devices its start switches off. */
  readonly switchesOff: readonly number[];
  /** The input its start puts a device on, one per device it states one for. */
  readonly inputs: readonly TakeoverInput[];
  /**
   * What its keys send while it runs, per device: the numbers of the codes, each once, as `TakeoverDevice.numbers`
   * writes them. Which device the volume keys go to and which the channel keys is read from these, once each
   * device is chosen and its commands have names.
   */
  readonly sends: readonly TakeoverSends[];
  /**
   * What each key of its map sends when pressed, by the key's scan code, in the map's order: what a key a person chose
   * otherwise is found by, held against what a build of the document gives the same key.
   */
  readonly keys: readonly TakeoverKey[];
  /**
   * The entries of the screen it shows while it runs, in the order the screen shows them, page by page: what screen
   * entries a person chose are found by, held against what a build of the document puts on the activity's screen.
   * `none` where the remote shows an activity no screen, a Harmony 300's or 350's; `not-read` where the screen was not
   * read, since the remote's family reads no activity's screen yet, a Harmony 880's or 885's, no family serves the
   * remote, or the reading found no working screen for the activity or refused the configuration.
   */
  readonly screen: readonly TakeoverScreenEntry[] | 'none' | 'not-read';
  /**
   * **The favourite channels it shows**, where its remote's family reads them, `Family.activityFavourites`: the page its
   * working screen opens them on, by the word drawn on what opens it, "Favorites" on a Harmony One and "Favorite
   * Channels" on a Harmony 650, and the page's entries in its order, `TakeoverFavourite`. A favourite belongs to a device
   * and shows in every activity that changes channels with it, so each such activity has its page. Absent where the
   * activity shows none, and where its family reads none: the Harmony 300's and 350's favourites are keys of a device's
   * own map, `TakeoverDevice.favourites`.
   */
  readonly favourites?: { readonly label: string; readonly entries: readonly TakeoverFavourite[] };
  /**
   * **The extra steps its start runs**, beyond switching its devices and putting them on their inputs, in order,
   * `TakeoverStep`: each code its start sends of its own and each wait of its own, through the lists it calls and never
   * through a device's state, whose codes are the device's. `not-read` where the remote's family does not say its
   * compiles keep them there, `Family.readsActivitySteps`, which the Harmony One's and the Harmony 600, 650 and
   * 700's say.
   */
  readonly start: readonly TakeoverActivityStep[] | 'not-read';
  /** The extra steps its end runs, read off its leave list as `start` is off its start. */
  readonly end: readonly TakeoverActivityStep[] | 'not-read';
  /**
   * **The activity keys that start it**, by the names printed on them, in its remote's family's order, read through the
   * family, `Family.activityKeyEditor`: what a takeover states as the activity's key where a build would put it on
   * another, `RecipeActivity.activityKey`. Empty where no key starts it; absent where the remote's family has no
   * activity keys, the Harmony One's, 300's and 350's among them, or where no family serves the remote or its keys could
   * not be read.
   */
  readonly activityKeys?: readonly string[];
  /**
   * **Its type as our record states it**, Logitech's word, `WatchTV`, where the configuration is a build of ours, or as
   * the documents state it, a Harmony Touch's: the type to give it, `TakeoverActivityChoice.type`, unless a person
   * chooses another. Absent where the configuration carries no record this build reads, or the record names no activity
   * of this name.
   */
  readonly type?: string;
  /**
   * **What its remote's family reads of an activity the configuration keeps no record of**, `Family.ownActivities`:
   * the Harmony 300's and 350's Watch TV, one list on the key printed with its name. Its `type` is the key's, Logitech's
   * word for its kind, stated and not assumed. `endsIn` is the device whose own map it selects at its end, by its
   * `TakeoverDevice.index`, which is the map its keys then send from, since such an activity has no map of its own;
   * absent where that map is no device's. `unread` is what of it was not read, a closed list: `list`, nothing, since its
   * key runs no list of a shape the family reads; `step`, a step of that list by its place counted from 0, of no shape
   * the family reads or switching no device the takeover found; `end`, no map selected at its end that is a device's;
   * `wait`, a device it switches by a toggle keeping a wait of the activity's own after it that is not the device's
   * own power on delay, `TakeoverDevice.timing`, where a build writes the one delay in both places. Absent on an
   * activity read off a record.
   */
  readonly readByFamily?: {
    readonly type: string;
    readonly endsIn?: number;
    readonly unread: readonly (
      | { readonly part: 'list' }
      | { readonly part: 'step'; readonly step: number }
      | { readonly part: 'end' }
      | { readonly part: 'wait'; readonly device: number }
    )[];
  };
}
```

One activity of a setup being taken over.

Uses [`TakeoverInput`](#takeoverinput), [`TakeoverSends`](#takeoversends), [`TakeoverKey`](#takeoverkey), [`TakeoverScreenEntry`](#takeoverscreenentry), [`TakeoverFavourite`](#takeoverfavourite), [`TakeoverActivityStep`](#takeoveractivitystep).

### `TakeoverActivityChoice`

```ts
interface TakeoverActivityChoice {
  /** The remote's activity, by its `TakeoverActivity.index`. */
  readonly activity: number;
  /** Its name in the document; absent is the name the remote showed. Needed where none could be read. */
  readonly name?: string;
  /**
   * Its kind, in Logitech's word for it, `WatchTV`; absent is the kind the configuration states,
   * `TakeoverActivity.type`, and where it states none, assumed from the roles found.
   */
  readonly type?: string;
}
```

What a person says of one activity of the remote; every member may be left out.

### `TakeoverActivityStep`

```ts
type TakeoverActivityStep = TakeoverStep | { readonly runs: readonly TakeoverStep[] };
```

**One extra step of an activity's start or end**, [`TakeoverActivity.start`](#takeoveractivity): a step as a key's are, [`TakeoverStep`](#takeoverstep), or
a run of a sequence, `runs`, the steps of a list the step calls that runs more than one code, or a pause: what a step
running one of the activity's sequences builds to on the Harmony One and the 600, 650, 665 and 700, a call of a copy of
the sequence's list. The sequence's name is in no configuration; a takeover gives the run the name of the activity's
sequence of the same steps where its keys or screen run one, and a name of its own otherwise, which it says it made
up, `sequence-name-made-up`. A sequence of one command and no pause is told from a step sending the command by the
list called: the copy holds a call of the command's send list, where a command step calls that send list itself.

Uses [`TakeoverStep`](#takeoverstep).

### `TakeoverChoices`

```ts
interface TakeoverChoices {
  readonly model: RecipeModel;
  /** At most one per device of the takeover. A device with none is kept on the codes the remote stored. */
  readonly devices: readonly TakeoverDeviceChoice[];
  readonly activities?: readonly TakeoverActivityChoice[];
}
```

What a person chose for a takeover: the model the document is for, and a choice per device and activity.

Uses [`RecipeModel`](#recipemodel), [`TakeoverDeviceChoice`](#takeoverdevicechoice), [`TakeoverActivityChoice`](#takeoveractivitychoice).

### `TakeoverCode`

```ts
interface TakeoverCode {
  /** The number it spells, as `TakeoverDevice.numbers` writes one; absent where it reads no way. */
  readonly number?: string;
  /**
   * The code held as pulses, its runs read off the record word for word, its source the configuration's,
   * `CODE_FROM_A_CONFIGURATION`; absent where the record does not come back whole written from them, a class 5 record
   * of a Harmony 525, 515 or 555 among them, `reference/config-format/infrared-records.md`, "For a writer".
   */
  readonly kept?: RecipeLearnedCode;
  /** The label the device's own screen draws for the item sending it alone; absent where none does. */
  readonly label?: string;
}
```

One code of a device, [`TakeoverDevice.stored`](#takeoverdevice).

Uses [`RecipeLearnedCode`](#recipelearnedcode).

### `TakeoverDevice`

```ts
interface TakeoverDevice {
  /** Its place among the takeover's devices, which the activities and the open items name it by. */
  readonly index: number;
  /** The name the remote shows for it; undefined where the configuration states none that could be read. */
  readonly name: string | undefined;
  /** How many codes the configuration holds for it. */
  readonly codes: number;
  /**
   * The numbers its codes spell, each once, as `recordKey` writes one: what a choice of device is held against. A
   * number as `codeKey` writes it, the fields of a code stated in several, or both readings of a code two families
   * read as two numbers. Fewer than `codes` where two codes spell one number or a code reads no way; empty for a
   * device that sends nothing.
   */
  readonly numbers: readonly string[];
  /**
   * **Each of its codes**, in the order its infrared group holds them, the place a step names one by,
   * `TakeoverStep.code`: the number it spells, the code held as pulses where reading it and writing it again gives
   * the code back, and the label the device's own screen draws for it. What a takeover keeps of a code no chosen device
   * holds.
   */
  readonly stored: readonly TakeoverCode[];
  /**
   * The codes its power sends, by their places among `stored`: those sent where its power is switched on and those
   * where it is switched off, each once in the order sent. Empty where the configuration switches it neither way.
   */
  readonly power: { readonly on: readonly number[]; readonly off: readonly number[] };
  /**
   * **What switching it on puts back without sending anything**: each of its own variables its power on list writes
   * behind the silent flag, by the name the configuration gives the variable, as `TakeoverVariable.name`, and the value
   * written, in the order written. Logitech's compiles write so the input a device comes on at, the catalogue's
   * `power.onReset`, so the remote's remembered input is where the device is after it comes on: a Plasma's input type
   * on the Harmony 650, a television's input and input type on the Harmony One. Absent where its power on writes none.
   */
  readonly resets?: readonly { readonly variable: string; readonly value: number }[];
  /**
   * The codes that put it on each of its inputs, by their places among `stored`, one list per input value the
   * configuration keeps for it, counted from 0; an input reached by no code has an empty list. Empty where the
   * configuration keeps no input for it.
   */
  readonly inputs: readonly (readonly number[])[];
  /**
   * **How the configuration moves it between its inputs**, move by move: its input variable, and every variable of its
   * own a move to an input writes, followed to the end, a state the device keeps such as which screen a television
   * shows, each as `TakeoverVariable` states it. What `inputs` sums up per input, here with every step in its order,
   * so a device kept on its own codes is moved as the remote moved it, `finishTakeover`. The input variable first;
   * empty where the configuration keeps no input for it.
   */
  readonly variables: readonly TakeoverVariable[];
  /**
   * **What each key of its own map sends in device mode**, by the key's scan code, in the map's order: the device's map
   * as the configuration states it, never one made up from what the activities send it, `reference/how-a-harmony-works.md`.
   * A key whose press sends nothing is not listed, so a key of the remote's that is not here does nothing in device
   * mode. A key may send a command of another device. `not-read` where the configuration keeps no device mode for the
   * device, one that sends nothing on any key or screen entry among them.
   */
  readonly keys: readonly TakeoverKey[] | 'not-read';
  /**
   * **Its favourite channels**, where its remote's family reads them off the device's own map, `Family.deviceFavourites`,
   * a Harmony 300's or 350's: each favourite key holding one, in the order of the family's favourite keys, by its place
   * in that order, counted from 0, and the key's scan code, with the channel as text, a leading zero kept, and what a press runs, one code per digit,
   * `TakeoverStep`. A key holding a channel is here and not among `keys`. Absent where the family reads none.
   */
  readonly favourites?: readonly {
    readonly place: number;
    readonly scan: number;
    readonly channel: string;
    readonly steps: readonly TakeoverStep[];
  }[];
  /**
   * **What each digit its favourite channels are sent through sends**, 0 to 9, where its remote's family reads them,
   * `Family.deviceDigits`, a Harmony 300's or 350's holding a favourite: the number sender's table the favourites go
   * through, which calls a list for every digit whichever digits the channels hold. So a device kept on its own codes
   * has a code for each digit a favourite channel may send, its commands named by no key. Absent where the family reads
   * none, or the device holds no favourite.
   */
  readonly digits?: readonly (readonly TakeoverStep[])[];
  /**
   * **The entries of its own screen in device mode**, in the order its pages show them, each with the label drawn and
   * what it runs, as `TakeoverActivity.screen` is read. `none` where the remote shows no screen, a Harmony 300's or
   * 350's; `not-read` where the configuration keeps no device mode for it, or its remote's family reads no device's
   * screen yet, an 880's or 885's.
   */
  readonly screen: readonly TakeoverScreenEntry[] | 'none' | 'not-read';
  /**
   * **The device key it is on**, on a remote with a key per device and no screen, a Harmony 300's or 350's: the key's
   * place and press as a document states them, read off its infrared group by its remote's family,
   * `Family.deviceKeyOf`. Absent on a remote that reaches a device through a screen, and for a device with no group.
   */
  readonly key?: { readonly place: number; readonly press: 'short' | 'long' };
  /**
   * **The catalogue device our record names for it**, where the configuration is a build of ours: the device as a search
   * finds one, to fetch, `fetchDevice`, and choose as it is, `TakeoverDeviceChoice.chosen`, or to show a person as the
   * choice already made, which they may change. Absent where the configuration carries no record this build reads, and
   * for a device the record names none for, one the document kept on the codes a remote stored.
   */
  readonly catalogue?: FoundDevice;
  /**
   * **Its delays as the configuration states them**, in milliseconds by the catalogue's member names, `DeviceTiming`:
   * the power on delay, the delay between devices, the delay between commands its power steps are sent at and the input
   * delay its input's own sends are sent at, each where the configuration states one that reads one way,
   * `deviceTimings`. Absent where it states none. What a takeover holds against what a build would give the device, and
   * states where the two differ, `finishTakeover`.
   */
  readonly timing?: TakeoverTiming;
  /**
   * **The maker, model and kind of device the remote names it as**, where its configuration states them, the documents of
   * a Harmony Touch: what a search for the device starts from, `findDevices`, a query of the catalogue's own words, so
   * that a person is offered first the device the remote was set up with and still chooses. Absent where
   * the configuration names no maker and model, a compiled configuration's, whose devices are named by a person.
   */
  readonly named?: { readonly manufacturer: string; readonly model: string; readonly type?: string };
  /**
   * **What our record says of a device made of learned commands**, where the configuration is a build of ours and the
   * document held such a device, `recipe.learnedDevice`: its maker and model as the person gave them and its kind as
   * Logitech numbers it, where the record states one. No catalogue holds such a device, so none is offered,
   * `catalogue`, and a takeover that chooses none for it keeps it on the codes the remote stored as a learned device
   * again, `finishTakeover`. Absent for every other device.
   */
  readonly learned?: { readonly manufacturer?: string; readonly model?: string; readonly type?: number };
  /**
   * **The identifier the configuration gives it**, on the Harmony 600, 650 and 700, whose configurations name a
   * device's delay variables by it, `deviceIdentifiers`: what the remote keeps a delay saved on it for this device under,
   * the key being its last digits. Kept by the takeover so a sync can name a saved delay by the document's device,
   * `TakenOver.formerIdentifiers`; never built into a configuration, whose devices take identifiers of ours. Absent
   * where the configuration names none.
   */
  readonly identifier?: number;
}
```

One device of a setup being taken over.

Uses [`TakeoverCode`](#takeovercode), [`TakeoverVariable`](#takeovervariable), [`TakeoverKey`](#takeoverkey), [`TakeoverStep`](#takeoverstep), [`TakeoverScreenEntry`](#takeoverscreenentry), [`FoundDevice`](#founddevice), [`TakeoverTiming`](config-types.md#takeovertiming).

### `TakeoverDeviceChoice`

```ts
interface TakeoverDeviceChoice {
  /** The remote's device, by its `TakeoverDevice.index`. */
  readonly device: number;
  /** The catalogue's device standing for it; absent keeps it on the codes the remote stored, `finishTakeover`. */
  readonly chosen?: CarriedDevice;
  /** Its name in the document; absent is the name the remote showed. Needed where none could be read. */
  readonly name?: string;
}
```

The device a person chose for one device of the remote, and the name to give it where the remote's is not kept. A
choice with no device chosen keeps the remote's device on its own codes, as a device with no choice at all is kept.

Uses [`CarriedDevice`](#carrieddevice).

### `TakeoverDocuments`

```ts
interface TakeoverDocuments {
  readonly kind: 'documents';
  readonly model: string;
  readonly skin?: number;
  readonly documents: unknown;
}
```

**A remote's configuration as documents**, a Harmony Touch's, as [`readHeld`](remote-write.md#readheld) gives them from its adoption record,
[`HeldDocuments`](remote-write.md#helddocuments), which is this shape: the model by the libraries' name, its skin where known, and the documents by
their key, as parsed JSON. What [`beginTakeover`](#begintakeover) takes in place of a parsed configuration.

### `TakeoverFavourite`

```ts
interface TakeoverFavourite {
  readonly label: string;
  readonly channel?: string;
  readonly device?: number;
  readonly steps: readonly TakeoverStep[];
}
```

**One favourite channel on an activity's page of them**, [`TakeoverActivity.favourites`](#takeoveractivity): the label its entry draws, the
channel it tunes as text, a leading zero kept, read off what the entry runs, `channelOfList`, and the device the
channel goes to, by its [`TakeoverDevice.index`](#takeoverdevice), the one every code it sends goes to; and what a press sends, in order,
the digits and the finish, [`TakeoverStep`](#takeoverstep). `channel` absent where the entry tunes no channel so read, `device` absent
where its codes go to no one device found.

Uses [`TakeoverStep`](#takeoverstep).

### `TakeoverInput`

```ts
interface TakeoverInput {
  readonly device: number;
  /**
   * The value the configuration writes for the input, counted from 0: the input's place among the device's inputs
   * as the software that built the configuration listed them.
   */
  readonly value: number;
  /** How many inputs the configuration keeps for the device: what `value` is a place among. */
  readonly of: number;
  /**
   * The numbers of the codes the device is sent when it is switched to this input, each once, as
   * `TakeoverDevice.numbers` writes them: what the input's name is found by in the device chosen. Empty where the
   * switch sends no code that reads as a frame, where the configuration sends nothing to reach the input, and for
   * a device with one input, which keeps no switch; several where the input is reached by codes sent in a row.
   */
  readonly numbers: readonly string[];
}
```

One device put on an input by an activity's start.

### `TakeoverKey`

```ts
interface TakeoverKey {
  /** The key's scan code on the remote the configuration was read from. */
  readonly scan: number;
  /**
   * Logitech's word for the key, the one a document names a key by, from the family of the remote the configuration
   * was read from; undefined where no family serves that remote, its family names no keys, or it names none at this
   * scan. A word holds on every model, where a scan is one family's.
   */
  readonly key?: string;
  /**
   * **The command a build lays on the key in device mode**, the first its remote's family's device map takes there,
   * `Family.deviceModeKeys`: what a code kept off this key is named where the key has no word, or where the keys a
   * build gives cannot be asked of a document, so that a build lays it on the same key again. On a Harmony 300 or 350,
   * whose keys cannot be asked so, it is how a kept device's map comes back. A key of a device's own map only,
   * `TakeoverDevice.keys`; undefined on an activity's key, where no family serves the remote, where its device map takes
   * no command at this scan, or where the build fills the key from a device it chooses by the devices' types, a Harmony
   * 300's or 350's volume keys.
   */
  readonly command?: string;
  /**
   * What its press runs, in order, `TakeoverStep`: one code for a command, and for a sequence a person put on the key
   * its codes and the pauses between them.
   */
  readonly steps: readonly TakeoverStep[];
}
```

One key of an activity's map, [`TakeoverActivity.keys`](#takeoveractivity).

Uses [`TakeoverStep`](#takeoverstep).

### `TakeoverLeft`

```ts
type TakeoverLeft =
  | { readonly left: 'device-left-out'; readonly device: number }
  | { readonly left: 'code-not-kept'; readonly device: number; readonly code: number }
  | { readonly left: 'activity-device-left-out'; readonly activity: number; readonly device: number }
  | { readonly left: 'activity-left-out'; readonly activity: number }
  | { readonly left: 'activity-not-read'; readonly activity: number }
  | { readonly left: 'activity-step-not-read'; readonly activity: number; readonly step: number }
  | { readonly left: 'activity-end-not-read'; readonly activity: number }
  | { readonly left: 'activity-wait-not-stated'; readonly activity: number; readonly device: number }
  | { readonly left: 'activity-keys-left-out'; readonly activity: number; readonly device: number }
  | { readonly left: 'key-left-out'; readonly activity: number; readonly scan: number; readonly key?: string }
  | { readonly left: 'keys-not-compared'; readonly activity: number }
  | { readonly left: 'screen-entry-left-out'; readonly activity: number; readonly entry: number; readonly label: string }
  | { readonly left: 'screen-left-out'; readonly activity: number }
  | { readonly left: 'screen-not-compared'; readonly activity: number }
  | { readonly left: 'steps-left-out'; readonly activity: number; readonly when: 'start' | 'end' }
  | { readonly left: 'device-key-left-out'; readonly device: number; readonly scan: number; readonly key?: string }
  | { readonly left: 'device-keys-not-compared'; readonly device: number }
  | { readonly left: 'favourites-left-out'; readonly device: number }
  | { readonly left: 'favourites-made-a-subscreen'; readonly activity: number; readonly subscreen: string }
  | { readonly left: 'favourite-left-out'; readonly activity: number; readonly entry: number; readonly label: string }
  | { readonly left: 'favourite-sent-otherwise'; readonly activity: number; readonly entry: number; readonly label: string }
  | { readonly left: 'favourites-page-left-out'; readonly activity: number }
  | { readonly left: 'device-screen-entry-left-out'; readonly device: number; readonly entry: number; readonly label: string }
  | { readonly left: 'device-screen-left-out'; readonly device: number }
  | { readonly left: 'device-screen-not-compared'; readonly device: number }
  | { readonly left: 'power-not-stated'; readonly device: number }
  | { readonly left: 'inputs-not-stated'; readonly device: number }
  | { readonly left: 'input-wait-not-stated'; readonly device: number }
  | { readonly left: 'input-not-named'; readonly activity: number; readonly device: number }
  | { readonly left: 'input-uncertain'; readonly activity: number; readonly device: number }
  | { readonly left: 'display-uncertain'; readonly activity: number; readonly devices: readonly number[] }
  | { readonly left: 'sequence-name-made-up'; readonly activity: number; readonly sequence: string }
  | { readonly left: 'type-assumed'; readonly activity: number }
  | { readonly left: 'second-activity-key'; readonly activity: number; readonly key: string }
  | { readonly left: 'field-not-stated'; readonly device?: number; readonly activity?: number; readonly field: string }
  | { readonly left: 'pictures-left-out' }
  | { readonly left: 'setting-not-stated'; readonly setting: string };
```

One thing a takeover did not carry into the document, or carried on an assumption, a closed list:

* `device-left-out`: no device was chosen for the device and none of its codes could be kept, or no name was read for
  it and none given, or, on a remote given documents, its family could not read it, so the document does not hold it;
* `code-not-kept`: a code of the device, by its place among [`TakeoverDevice.stored`](#takeoverdevice), that the device chosen does not
  send and that could not be kept as the remote had it, [`TakeoverCode.kept`](#takeovercode), so the document's device lacks it;
* `activity-device-left-out`: the activity uses a device that was left out, and the document's activity does not;
* `activity-left-out`: no name was read for the activity and none given, or, on a remote given documents, its family
  could not read it, or it uses a device left out, so the document does not hold it;
* `activity-not-read`: the activity is one its remote's family reads itself and none of it was read,
  [`TakeoverActivity.readByFamily`](#takeoveractivity), so the document does not hold it;
* `activity-step-not-read`: a step of such an activity's list, by its place counted from 0, that was not read, so
  what it does is not in the document's activity;
* `activity-end-not-read`: the map such an activity selects at its end was not read as a device's, so no device is
  given the part that map would give it, and a build ends the activity where the roles stated say;
* `activity-wait-not-stated`: such an activity switches the device by a toggle and keeps a wait of its own after
  it other than the device's power on delay; the document states the device's own, which a build writes in both
  places;
* `activity-keys-left-out`: a key of the activity sends a command of a device the activity neither switches on
  nor puts on an input and that plays no part in it, a key a person chose, and the document's activity does not
  hold that device or that key;
* `key-left-out`: a key of the activity does something a build of the document would not give it, and the document
  does not state it: the key has no word, a code it sends is not read, goes to a device not found or is no command of
  the device chosen, or the model takes no such choice, of a command or of a sequence. A key of a device that was
  left out is not said again;
* `keys-not-compared`: the model's keys cannot be asked for before a build, so none of the activity's keys was held
  against what a build gives it;
* `screen-entry-left-out`: an entry of the activity's screen, by its place on the remote's screen counted from 0 and
  the label drawn, that the document's screen does not hold: it sends nothing, a code it sends is not read, goes to a
  device not found or is no command of the device chosen, or the model takes no such sequence. An entry of a device
  that was left out is not said again;
* `screen-left-out`: the activity's screen differs from what a build gives it, and the model takes no such screen,
  one with no screen at all among them, so the document's activity keeps the build's;
* `screen-not-compared`: the activity's screen was not read off the remote, [`TakeoverActivity.screen`](#takeoveractivity), or the model's
  screens cannot be asked for before a build, so the document's activity keeps the build's;
* `steps-left-out`: the activity's extra steps at its start or its end, `when`, that the document does not state:
  a code among them is not read, goes to a device not found or is no command of the device chosen. A step to a device
  the activity does not use is stated, as a change states one, and `check` lists it where the model's family refuses
  it. Steps sending to a device that was left out are not said again;
* `device-key-left-out`: a key of the device's own map, device mode's, by its scan, that does something a build of
  the document would not give it and the document does not state: the key has no word or none the model's device map
  binds, it runs several codes, which a device's map cannot, or a code it sends is not read, goes to a device not
  found or is no command of the device chosen. A key sending to a device that was left out is not said again;
* `device-keys-not-compared`: the device's own map was not read off the remote, [`TakeoverDevice.keys`](#takeoverdevice), or the
  model's keys cannot be asked for before a build, so the document's device keeps the build's;
* `favourites-left-out`: the favourite channels the device's own map holds, [`TakeoverDevice.favourites`](#takeoverdevice), which the
  document does not state: a favourite key before the last one holding a channel holds none, so stated in order they
  would go on other keys, or the model's toolkit refuses them, `setFavourites`;
* `favourites-made-a-subscreen`: not left out but changed: the activity's page of favourite channels,
  [`TakeoverActivity.favourites`](#takeoveractivity), opened on the remote by a key of its own, is a subscreen of the activity's in the
  document, `subscreen` by its name, opened by the first entry of its screen, each favourite an entry tuning its channel,
  `withFavouritesPage`, since the document's model takes no favourites;
* `favourite-left-out`: a favourite on that page, by its place counted from 0 and the label drawn, that the subscreen
  does not hold: its channel was not read, its codes go to no one device found, the device has no command for a digit
  or the finish its channel tuning sends, or the build would refuse the channel through that device, `channelRefusal`.
  A favourite of a device that was left out is not said again;
* `favourite-sent-otherwise`: a favourite the subscreen holds, by its place and label, whose entry sends other codes
  than the remote sent for it, since the device chosen tunes a channel otherwise, a finish of its own among them;
* `favourites-page-left-out`: the activity's page of favourite channels, of which the document holds nothing: the
  document's model builds no subscreen tuning a channel, or its toolkit refuses the activity's screen or the subscreen;
* `device-screen-entry-left-out`: an entry of the device's own screen, by its place counted from 0 and the label
  drawn, that the document's screen for the device does not hold: it sends nothing or several codes, or a code it
  sends is not read, goes to a device not found or is no command of the device chosen;
* `device-screen-left-out`: the device's own screen differs from what a build gives it, and the model takes no such
  screen, so the document's device keeps the build's;
* `device-screen-not-compared`: the device's own screen was not read off the remote, [`TakeoverDevice.screen`](#takeoverdevice), or the
  model's screens cannot be asked for before a build, so the document's device keeps the build's;
* `power-not-stated`: the configuration switches the device otherwise than the device chosen states, another type or
  other codes, or not at all, and the document does not state the configuration's way: a code it sends is no command
  of the device, or the model's build does not take a person's power, so the document's device is switched as the
  catalogue states;
* `inputs-not-stated`: the configuration moves the device between its inputs otherwise than the device chosen states,
  and the document does not state the configuration's way: a move cannot be read or stated, a code it sends is no
  command of the device, or what the device chosen states beside the inputs and states, its lists around a change,
  would still move it otherwise, so the document's device is moved as the catalogue states; a state the device chosen
  lacks or moves otherwise is stated whole; held only on a model whose build takes a person's inputs,
  `buildsStatedInputs`, since what is compared is how that build moves a device;
* `input-wait-not-stated`: the configuration waits before one of the device's inputs while the device's connected app
  starts, a wait that runs only for a time after the device is switched on, and the document does not state it: the
  inputs are stated as the configuration moves the device without it, so a build sends that input's steps at once,
  as it does for a device of the catalogue's;
* `input-not-named`: the activity puts the device on an input, and the chosen device lists none at that place;
* `input-uncertain`: the input is named by its place, though the chosen device lists another number of inputs
  than the configuration keeps for the device;
* `display-uncertain`: more than one of the activity's devices could show its picture, [`devices`](#devices) by their
  [`TakeoverDevice.index`](#takeoverdevice), and the configuration does not say which does; the document gives the part to those of the
  kind Logitech's client puts forward first, a television before a projector;
* `sequence-name-made-up`: a step of the activity's start or end runs a sequence that none of its keys and none of its
  screen's entries runs, so nothing in the configuration names it, and the document names it `sequence`, a name of
  the takeover's own;
* `type-assumed`: the activity's kind was assumed from its devices' roles, since neither a person nor the
  configuration stated it, [`TakeoverActivity.type`](#takeoveractivity);
* `second-activity-key`: an activity key, by its printed name, that starts the activity besides the first in its
  family's order: a document puts an activity on one key, [`RecipeActivity.activityKey`](#recipeactivity), so the build puts this key on
  no activity;
* `field-not-stated`, on a remote given documents: a field of the device, of the activity or, with neither, of the
  documents as a whole, by the documents' own name for it, `ControlPort`, `PowerOffOrder`, a button by its key,
  gesture or label, a setting by its row, that the document cannot state and a build of it gives otherwise;
* `pictures-left-out`, on a remote given documents: the pictures they name, a background of the person's and the
  favourite channels' logos, which the record they were read from does not hold; a build names its own background;
* `setting-not-stated`: a setting of the remote's own the configuration holds, by its name, [`Takeover.settings`](#takeover), at a
  value a build of the document with nothing stated does not give, which the document does not state: the document's
  model has no such setting, or its build does not write that value yet, as a Harmony One's Remote Assistant at
  start switched on or its tour kept; a build gives the setting its default.

### `TakeoverOpen`

```ts
type TakeoverOpen =
  | { readonly need: 'choose-device'; readonly device: number }
  | { readonly need: 'name-device'; readonly device: number }
  | { readonly need: 'name-activity'; readonly activity: number };
```

One thing a takeover still needs of a person, a closed list an application words itself:

* `choose-device`: which make and model the device is, chosen from a source of devices, or the statement that it
  is none of them, after which it keeps its codes as they are;
* `name-device` and `name-activity`: a name, where the configuration states none that could be read.

### `TakeoverScreenEntry`

```ts
interface TakeoverScreenEntry {
  /** The label the screen draws for it, its lines joined with a space; empty where it draws none that reads. */
  readonly label: string;
  /**
   * Whether the label is the one the device's own screen draws for the same command: the entry sends one code, and an
   * item of that device's own screen draws the same label and sends the same code. True is an entry showing a command
   * as its device shows it; false is a label of the entry's own, or a command its device's own screen does not show.
   */
  readonly deviceLabel: boolean;
  /** What a press of it runs, in order: one code for a command, several codes and their pauses for a sequence. */
  readonly steps: readonly TakeoverStep[];
  /**
   * The colour its picture shows behind it, where the remote's family reads pictures: a colour key by its name,
   * `SCREEN_COLOUR_KEYS`, another as `#rrggbb`, and `false` for none; absent where the family reads none.
   */
  readonly circle?: string | false;
  /**
   * The symbol its picture shows in place of a word, by the icon that stands for it, `SCREEN_SYMBOL_KEYS`, where the
   * family's reader recognises one.
   */
  readonly icon?: string;
}
```

One entry of an activity's screen, [`TakeoverActivity.screen`](#takeoveractivity).

Uses [`TakeoverStep`](#takeoverstep).

### `TakeoverSends`

```ts
interface TakeoverSends {
  readonly device: number;
  readonly numbers: readonly string[];
}
```

The codes an activity's keys send to one device, [`TakeoverActivity.sends`](#takeoveractivity).

### `TakeoverStep`

```ts
type TakeoverStep =
  | { readonly device?: number; readonly number?: string; readonly code?: number }
  | { readonly pause: number };
```

One step of what a key or a screen entry runs, in order: a code, by the device it goes to, a [`TakeoverDevice.index`](#takeoverdevice),
the number it spells and its place among the device's codes, [`TakeoverDevice.stored`](#takeoverdevice), each absent where the device
is not found or the code reads no way; or a wait of its own, in tenths of a second, a sequence's pause.

**A pause is one wait however many devices it names**: a sequence's pause writes the wait once per device of the
activity, in a run, [`compose/sequence.ts`](../../../packages/config/src/compose/sequence.ts), and the run is read as one pause. A run ends where the wait changes or a
device comes round again, so two pauses of one length in a row stay two, as they were written; a remote that writes
a long pause as several of a hundred tenths reads as several, which waits as long.

### `TakeoverVariable`

```ts
interface TakeoverVariable {
  readonly name: string;
  readonly values: number;
  readonly moves: readonly {
    readonly from: number | 'any' | 'changed';
    readonly to: number;
    readonly steps: readonly (
      | { readonly code: number }
      | { readonly pause: number }
      | { readonly variable: string; readonly value: number }
    )[];
  }[];
}
```

**One of a device's own variables as the configuration moves it**, [`TakeoverDevice.variables`](#takeoverdevice): its input, `Input`, or a
state the device keeps, by the name the configuration gives the variable, how many values it takes, counted from 0,
and each move it makes. A move runs where the variable is set to `to`: `from` a value, for one run only where the
variable held that value, `any` for one run whatever it held, the held value included, and `changed` for one run only
where the value changes, [`reference/config-format/state.md`](../../config-format/state.md). A move's steps in order: a code of the device by its place
among [`TakeoverDevice.stored`](#takeoverdevice), a wait of its own in tenths of a second, a wait following a code being the code's own
and no step, or another of the device's variables set to a value, which runs that variable's move in turn.

### `WHITE_TEXT_CONTRAST`

```ts
const WHITE_TEXT_CONTRAST = 4.5
```

The least contrast with white a background needs for white text to read on it where no other is given, the module header.

## The document toolkit

Everything an application does to one remote's setup, as functions on the recipe that each return a new one, the questions it asks one, and the check that lists every problem without building. One namespace, `recipe`, so that its short names, `remove`, `move`, [`devices`](#devices), stand apart from the readers of a compiled configuration above. What is not built yet refuses by name, [`NotBuiltError`](#notbuilterror).

### `recipe`

A namespace: every name of [`recipe`](config-recipe.md), as `recipe.<name>`.

### `NotBuiltError`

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

A function of the contract that nothing is behind yet, by its name.

**The sentence is what an application may show a person**, so it says what is not built yet and no more.

## The Harmony Touch's configuration

Not a container but Logitech's documents, which the remote fetches through the computer and keeps itself. Read into a typed view, checked for what the remote would refuse or ignore, its engine's sends predicted, and its family. One namespace, `harmonyTouch`, kept apart by name from the families of the compiled remotes; its composers are the namespace of the same name on `./build`.

### `harmonyTouch`

A namespace: every name of [`harmonyTouch`](config-harmony-touch.md), as `harmonyTouch.<name>`.

## What a model can do

Its properties, whether a document of it builds and which firmware steps are offered on it. Asked by the skin a remote reported or by a document, it also gives the model a document is made for, `recipeModel`, and the drawing of the remote's face; a name and a skin of two different models are refused, [`ModelMismatchError`](#modelmismatcherror).

* `BenchModelKey`: documented on [`@freeharmony-sdk/base`](base.md#benchmodelkey).

### `capabilitiesOf`

```ts
function capabilitiesOf(asked: ModelAsked): ModelCapabilities | undefined
```

**What a model is and what an application can offer on it**: its properties, whether [`buildFromRecipe`](#buildfromrecipe) builds a
document of it, the model a document of it is made for, `recipeModel`, and the drawing of its face, for the models
of [`BENCH_MODELS`](base.md#bench_models). Asked by the model's key, by a skin a remote of it reported, by a model's name with or without its
skin, or by a document; undefined where what is asked names none of those models: a skin the libraries hold no such
model for, the Harmony 300's US printing, 78, among them, and a name no model has. **A name and a skin of two different models are refused**,
[`ModelMismatchError`](#modelmismatcherror), naming both.

Uses [`ModelAsked`](#modelasked), [`ModelCapabilities`](#modelcapabilities).

### `ComposeError`

```ts
class ComposeError extends Error {}
```

**A build's refusal**, the one class an application catches when a build of any model says no, for every family of
either kind: a document it will not build, a device it cannot compose, a choice it does not make.

**Why one class.** An application holds a document and a model and calls one build, [`buildFromRecipe`](#buildfromrecipe); which family
builds is the registry's choice, not the application's. If each family said no with a class of its own, the
application would have to know every family's classes to tell a refusal, which it shows the person, from a fault in
the code, which it reports. So every class a family's build refuses with at its surface extends this one: the
compiled families' composers throw it directly, the shared assembly's refusal, the Harmony 600, 650 and 700's
refusal of a choice and the Harmony One's refusal of a builder extend it, and so does the Harmony Touch's composer.
A subclass keeps its own name for the code that tells them apart inside the codec; an application needs only this.

**What is not a refusal.** A source the caller must give and did not, an account or an archive for a device the
document carries no definition of, is a [`RecipeError`](#recipeerror), as is a document that is not one; a function nobody has
written yet is a [`NotBuiltError`](#notbuilterror), [`contract.ts`](../../../packages/config/src/support/contract.ts). A device an archive that was given does not hold is still the
catalogue's [`ArchiveError`](#archiveerror). Anything else thrown out of a build, a `TypeError` above all, is a
fault in the code and not an answer about the document.

**Why it sits here, in a module that imports nothing.** The classes that extend it sit in modules that reach each
other in cycles, the shared assembly, the families and the registry among them; a class declared with `extends` needs
its base defined when its own module runs, so the base has to be in a module no cycle passes through. The composers
import it from [`shared/core.ts`](../../../packages/config/src/shared/core.ts), which re-exports it, and so does the main entry.

### `FirmwareStep`

```ts
interface FirmwareStep {
  readonly step: FirmwareStepName;
  readonly function?: { readonly name: string; readonly entry: string };
  readonly offered: boolean;
  readonly why?: string;
}
```

**One step of what an application can do with a model's firmware.**

* `function`: the function an application calls for the step, by its name and the entry it is on, where one does it
  on the model; left out where none does.
* `offered`: whether an application offers the step on the model: exactly where a function does it.
* `why`: where it is not offered, the family's sentence saying why no function does it.

Uses [`FirmwareStepName`](#firmwarestepname).

### `FirmwareStepName`

```ts
type FirmwareStepName =
  | 'save'
  | 'install'
  | 'repair'
  | 'reset'
  | 'state';
```

The five things an application can do with a remote's firmware, [`ModelProperties.firmwareSteps`](#modelproperties), in the order the
answer lists them: `save` saves the firmware the remote runs as a file, `install` puts the firmware the libraries
support on it, `repair` has a stuck remote put its stored copy back, `reset` starts it over, and `state` reads which
program runs and whether a newer version exists.

### `ModelAsked`

```ts
type ModelAsked =
  | BenchModelKey
  | number
  | ModelNamed
  | { readonly model: ModelNamed };
```

What [`capabilitiesOf`](#capabilitiesof) is asked about: a model's key, `harmony-650`; a skin a remote reported, 74; a model by name and
skin, `{ name: 'Harmony 650' }`, as a document states it; or a document itself, by the model it states.

Uses [`BenchModelKey`](base.md#benchmodelkey), [`ModelNamed`](#modelnamed).

### `ModelCapabilities`

```ts
interface ModelCapabilities {
  readonly key: BenchModelKey;
  /** The model's own name, which its printings share: "Harmony One" for skin 54 and for 59 alike. */
  readonly name: string;
  readonly skins: readonly number[];
  /**
   * **The model a document is made for, as `recipe.create` takes it**: Logitech's name for the printing asked about
   * and its skin, `{ name: 'Harmony One EMEA', skin: 59 }` for a remote that reported 59, `{ name: 'Harmony One',
   * skin: 54 }` for 54 or for the key. Asked by a document or a name, the skin the registry chooses for it. So
   * `recipe.create(capabilitiesOf(skin).recipeModel)` starts a document for the remote that reported the skin; its
   * name is not always `name`, since a European printing carries Logitech's regional word.
   */
  readonly recipeModel: RecipeModel;
  /**
   * The id of the drawing of the printing's face in `@freeharmony-sdk/silhouettes`, its `MODELS` key, `one` or
   * `h300eu`; left out where no drawing of it exists.
   */
  readonly silhouette?: string;
  readonly properties: ModelProperties;
  /**
   * Whether `buildFromRecipe` builds a document of this model: true where it does, false where it answers
   * `NotBuiltError` or no family builds for the model at all. An application asks this before it offers to build,
   * rather than calling the build and catching the error. True does not promise that every document builds: a document
   * can still ask for something the build does not do yet, which the build then names, `NotBuiltError`.
   */
  readonly builds: boolean;
}
```

A model of [`BENCH_MODELS`](base.md#bench_models), its properties and whether a document of it builds.

Uses [`BenchModelKey`](base.md#benchmodelkey), [`RecipeModel`](#recipemodel), [`ModelProperties`](#modelproperties).

### `ModelProperties`

```ts
interface ModelProperties {
  /** The configuration architecture the model table gives the model, `reference/architectures/README.md`. */
  readonly architecture?: number;
  /**
   * The family that builds for the model, as the registry chooses it, by the name it gives itself and its kind: a
   * compiled family builds the one container the remote is written with, a document family the documents it
   * assembles one from. Left out for a model no family serves yet.
   */
  readonly family?: { readonly name: string; readonly kind: 'compiled' | 'document' };
  /**
   * The most devices the model holds: the remote's own where its family states it, `Family.devicesAtMost`, the
   * Harmony One's 16; otherwise the model table's `maxDevices`, the most Logitech's software let the model hold.
   */
  readonly maxDevices?: number;
  /**
   * How many favourite channels the model holds: the model table's favourite channel buttons, or the family's limit
   * where the family composes favourites with one, the Harmony Touch's fifty.
   */
  readonly favourites?: number;
  /** The kind of panel: the model table's, or none for the two models without a screen, by their display pages. */
  readonly panel?: Panel;
  /** The screen's size in pixels, `SCREEN_SIZES`, by the architecture the model's remotes report. */
  readonly screen?: { readonly width: number; readonly height: number };
  /** Whether the screen is a touch panel: the model table's, or the Harmony Touch's display page. */
  readonly touch?: boolean;
  /** Whether Logitech's product records give the model a long press, a second action on a held key, `hasLongPress`. */
  readonly longPress: boolean;
  /** The most activities the model holds where the family builds a fixed number, one on the models without a screen. */
  readonly activitiesAtMost?: number;
  /** The keys printed on the remote that start an activity, by their printed names, where the family names them. */
  readonly activityKeys?: readonly string[];
  /**
   * **The keys a device is put on, one device per press**, in the order of their places, the number a document's device
   * key states, `RecipeDeviceKey.place`: the Harmony 300's and 350's four, top left, top right, bottom left and bottom
   * right, each with a short and a long press, from the family's own table, `DEVICE_KEYS`. Each names where it is on the
   * face, `name`, since what is printed on the four differs between units of one model, and the drawing's word for it,
   * `key`, by which an application finds it on the drawing, where the family names one for the model's printing. The
   * long press is the 300's too: Logitech's service gives the 300 none, a choice of the service, and a build of ours
   * with all four long presses ran on a Harmony 300, `reference/remotes/harmony-300/keys.md`. **An empty list for a
   * model that has none**, the Harmony One, 525, 515, 600, 650, 665, 700, 885 and Touch, as the bench model states it,
   * `BenchModel.lacks`, with the page that shows it; left out where whether a model has any is not known, the 785, the
   * Elite and the Hub.
   */
  readonly deviceKeys?: readonly {
    readonly place: number;
    readonly name: string;
    readonly key?: string;
    readonly presses: readonly ('short' | 'long')[];
  }[];
  /**
   * The colour the model's screens draw their text in over a background of the person's choice, where a document may
   * state the background as one colour, and the least contrast with that colour a background is taken at where the
   * document states none: a Harmony Touch's white, so a colour is taken only where `carriesWhiteText(colour,
   * leastContrast)` says white reads on it. A document may state its own least contrast, `BackgroundContrast` in its
   * settings, from 1 to 21, which then stands in for this one. Left out for a model whose background a
   * document does not choose.
   */
  readonly textOnBackground?: { readonly colour: 'white'; readonly leastContrast: number };
  /**
   * The languages a document of the model may state for the remote's fixed words, each a code of two lower case
   * letters, the first the one a document is in where it states none: the family's languages, `Family.languages` and
   * `DocumentFamily.languages`, the languages the Harmony Touch's firmware words its screens in, written in Latin
   * letters, and English alone so far for every model whose screens a family draws; left out for a model with no screen
   * or no family.
   */
  readonly languages?: readonly string[];
  /**
   * **Which values of how one command is sent the model's build takes, and how far each goes**, by the value's name
   * in `RecipeSending`: `copies`, `holdMs`, `heldDelayMs`, `heldPaceMs` and `leadInMs`. A value that is a member here is
   * one an application offers on this model, with its range, a count for `copies` and milliseconds for the others,
   * `most` left out where the model states no ceiling; a value that is no member is not built for the model yet, and
   * a document stating it is listed by `recipe.check` as `not-built`. A change of a document refuses a value outside
   * its range, `recipe.setDeviceCommand`. Asked of the model's family, `sendingRange`, so this answer and that
   * refusal are one statement. Left out for a model no family serves.
   */
  readonly commandTuning?: Readonly<Partial<Record<RecipeSendingValue, SendingRange>>>;
  /**
   * **The model's repair mode**, a second, smaller program in the remote that runs when the firmware or the configuration
   * cannot be used, and that a person can start by hand. Logitech calls it safe mode. What it lets an application do is
   * what a repair and a reset can do on the model: put firmware back and write a configuration, with the remote's own
   * firmware out of the way. Left out for a model that has none, the Harmony Touch, whose way back is a factory reset
   * that keeps its firmware and erases its documents and its link to the account, and for a model whose repair mode is
   * not read.
   *
   * * `enteredByHolding`: the keys, any one of them held while the batteries go in, that start it, each by its printed
   *   name and the drawing's word for it, `key`, by which an application finds it on the drawing.
   * * `leftByRestart`: whether a restart with no key held leaves it, once the firmware checks out; false where only
   *   software can end it.
   * * `configurationReadable` and `configurationWritable`: whether the remote takes those reads and writes in it, by
   *   its firmware. **The configuration writer of these libraries refuses a remote in it** all the same, since the
   *   cache drop and the restart it sends are not read in this mode.
   * * `installsStagedFirmware`: whether it installs firmware put in the remote's staging place, which is how
   *   `installFirmware` puts firmware on.
   * * `keepsStagedCopy`: whether the firmware staged stays there after an install and can be read off the remote, so
   *   the remote can put that copy back on its own and an application can tell beforehand which version it would put
   *   back; false where either is not so. Whether a given remote holds one is the remote's.
   */
  readonly repairMode?: {
    readonly enteredByHolding: readonly { readonly name: string; readonly key: string }[];
    readonly leftByRestart: boolean;
    readonly configurationReadable: boolean;
    readonly configurationWritable: boolean;
    readonly installsStagedFirmware: boolean;
    readonly keepsStagedCopy: boolean;
  };
  /**
   * **What an application can do with the model's firmware**, one answer per step, always all five and in this order:
   * `save`, saving the firmware the remote runs as a file; `install`, putting the firmware the libraries support on it;
   * `repair`, having a stuck remote put its own stored copy back; `reset`, starting the remote over; and `state`,
   * knowing whether it runs its application or its repair mode and whether a newer version exists. `FirmwareStep` says
   * how each is answered. Present for the models whose family states the steps, the Harmony One, 300, 350, 600, 650,
   * 665, 700 and Touch:
   *
   * * the Harmony One, 600, 650, 665 and 700: all five offered;
   * * the Harmony 300 and 350: the firmware saved as a file, `readFileFamilyFirmware`, the reset, `resetRemote`, which
   *   writes the configuration and puts no firmware on, and the state, `firmwareStateOfProduct`; the install and the
   *   repair not offered, since no function does them;
   * * the Harmony Touch: the state alone, the other four not offered, the firmware since no name of the remote serves
   *   it, the install and the reset since no function an application calls does them, and the repair since no
   *   function an application calls sends the remote's recovery requests.
   *
   * Left out for every other model.
   */
  readonly firmwareSteps?: readonly FirmwareStep[];
  /** The reference pages a value above rests on, for the values no code holds. */
  readonly references: readonly string[];
}
```

What a model is, as far as the libraries hold it. A field left out is a value nothing here states.

Uses [`Panel`](base.md#panel), [`RecipeSendingValue`](#recipesendingvalue), [`SendingRange`](#sendingrange), [`FirmwareStep`](#firmwarestep).
