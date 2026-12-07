# `library` on `@freeharmony-sdk/config`

<!-- introduction -->
A person's own device library, imported as `library` from the config package's main entry: a shelf of copies. An entry
is a whole device definition with where each code came from; copying it onto a document puts the whole of it into the
document's device, which then notes the entry and version it was copied from, and changing an entry changes no
document. The functions here check an entry, copy one onto a document, put a document's device on the shelf, hold the
two against each other, and say which documents are behind. The application keeps the shelf's files; nothing here
reads or writes one. [The guide](../guide.md#the-persons-own-device-library) says what the library is for.
<!-- /introduction -->

<!-- Generated from the source comments by `make api-reference-write`: change the source, not this page, apart from the introduction above. -->

## Between an entry and a document

### `library.CodeOrigin`

```ts
interface CodeOrigin {
  readonly command: string;
  readonly origin?: string;
  readonly stated: boolean;
}
```

Where one command's code came from: the command, its origin as the entry states it, absent where it was never
recorded, and whether that origin is Logitech's own statement, so the code is stated and unverified. Information
that limits nothing.

### `library.codeOrigins`

```ts
function codeOrigins(entry: Entry): CodeOrigin[]
```

**Where each code of an entry came from**, by command in the order of their names: every command of its definition
with the definition's source, and over them each command a person gave a code of its own with that code's source. A
command taken away has no code and is not listed.

Uses [`library.Entry`](#libraryentry), [`library.CodeOrigin`](#librarycodeorigin).

### `library.Copied`

```ts
interface Copied {
  readonly document: Recipe;
  readonly device: DeviceId;
  readonly laid?: Laid;
}
```

What copying an entry onto a document gives: the new document, the id of the device it now holds, and where the entry
carries a layout of the device's own map, what of it was laid, [`Laid`](#librarylaid).

Uses [`Recipe`](config.md#recipe), [`recipe.DeviceId`](config-recipe.md#recipedeviceid), [`library.Laid`](#librarylaid).

### `library.copyOnto`

```ts
function copyOnto(
  document: Recipe,
  entry: Entry,
  options: { readonly name?: string } = {},
): Copied
```

**Copy an entry onto a document**: a device added last, under the entry's name or `options.name`, holding the
whole of the entry, its definition and every code's origin as the entry states them, with the protocol definitions
its codes are written in, and noting the entry and the version it was copied from. Nothing else in the document
changes, and the entry is not read again by anything the document does.

**Several entries of one catalogue device in one document**, variants a person keeps on purpose, each keep their own
definition: where another device of the document carries the same catalogue device with a definition that serves a
build otherwise, the copy is carried under a name of its own, `placed`, and is built and synced as a device of its
own. A device kept on a configuration's own codes is given the next free place name the same way.

**The device's own layout in device mode, where the entry carries one**, [`Entry.layouts`](#libraryentry), is laid as a start the
person reviews: the layout arranged on the document's model, or else the nearest the entry holds, `layoutFor`, each
key where the model has that key for a device's own map and that press, `recipe.setKey`, and its screen where the
model has one, `recipe.setScreen`; everything else is the model's default, and what was not taken is [`Copied.laid`](#librarycopied).
The note then also holds the fingerprint of the device as laid, [`RecipeCopiedFrom.asCopied`](config.md#recipecopiedfrom). An entry carrying no
layout leaves the model's default, as a device added any other way.

Refused as `addDevice` refuses a device, with its reasons: a name another device has, a device past the model's
count, a model no family builds for. Refused too for an entry that does not check, naming its first problem.

Uses [`Recipe`](config.md#recipe), [`library.Entry`](#libraryentry), [`library.Copied`](#librarycopied).

### `library.Laid`

```ts
interface Laid {
  readonly from: string;
  readonly keysLeft: readonly LayoutKey[];
  readonly screenLeft: boolean;
  readonly kept?: readonly ('keys' | 'screen')[];
}
```

**What of an entry's layout was laid on a document's device**: the model the layout was arranged on, the document's
own or the nearest the entry holds, the keys of it the document's model did not take, each left to the model's
default, and whether its screen was left to the default too, as on a model with no screen. A start the person
reviews: nothing of it is refused.

`kept`, on a replacement alone: what the document arranged for the device itself and kept instead of the entry's,
its own keys, its screen or both, [`replace`](#libraryreplace). Nothing of the entry's layout is laid where the document's is kept, so
`keysLeft` holds no key the document kept. Absent where the whole layout was laid.

Uses [`library.LayoutKey`](#librarylayoutkey).

### `library.Put`

```ts
interface Put {
  readonly entry: Entry;
  readonly document: Recipe;
}
```

What putting a document's device on the shelf gives: the entry, and the document whose device now notes it.

Uses [`library.Entry`](#libraryentry), [`Recipe`](config.md#recipe).

### `library.putOnShelf`

```ts
function putOnShelf(
  document: Recipe,
  device: DeviceId,
  options: PutOptions = {},
): Put
```

**Put a document's device on the shelf**, as a new entry or, given `options.entry`, as a new version of that entry:
the device's content as the document states it, [`EntryDevice`](#libraryentrydevice), with the protocol definitions its codes are written
in, and its version the fingerprint of that content. **Any device of any document**, whoever made the document and
wherever its codes came from: the origin of each code goes onto the shelf as the document states it.

A new entry gets an id of its own, the device's name in the document or `options.name`, and the manufacturer and
model its definition's record states or `options.manufacturer` and `options.model`; a device kept on a
configuration's own codes states neither, its record naming the configuration instead, so both are empty unless
given. A new version keeps the entry's id, name, manufacturer, model, what it was made from and its layouts, but for
what `options` states. **The document's device then notes the entry and the version**, since it now equals it.

**The device's own layout in device mode goes with it**, [`Entry.layouts`](#libraryentry), under the document's model: the keys the
document chose otherwise for the device's own commands and for nothing, and its screen where the document states
one, [`Layout`](#librarylayout). A new version keeps the layouts of the other models and replaces this model's, an empty one where the
document leaves the device's map to the model's default. A device whose map the document leaves to the default goes
on a new entry, or on a version of an entry with no layout, with none, so the entry says nothing about its keys.

Nothing is refused for being on the shelf already: whether a device's content equals an entry's is [`onShelf`](#libraryonshelf)'s
answer, an offer an application makes before asking. Refused, `ChangeRefused`, for a device the document does not
hold and for one carrying no definition, which has nothing to put on a shelf until a definition is fetched for it.

Uses [`Recipe`](config.md#recipe), [`recipe.DeviceId`](config-recipe.md#recipedeviceid), [`library.PutOptions`](#libraryputoptions), [`library.Put`](#libraryput).

### `library.PutOptions`

```ts
interface PutOptions {
  readonly entry?: Entry;
  readonly name?: string;
  readonly manufacturer?: string;
  readonly model?: string;
}
```

What [`putOnShelf`](#libraryputonshelf) is given beyond the device: the entry it is a new version of, where it is one, and the name,
manufacturer and model the entry is given, where the person states them.

Uses [`library.Entry`](#libraryentry).

## Comparing

### `library.behind`

```ts
function behind(documents: readonly Recipe[], shelf: readonly Entry[]): BehindDevice[]
```

**Which devices in which documents hold a copy of an earlier version of the entry they note**, over the documents
and the shelf an application holds, in the documents' order and each document's device order. A device noting an
entry the shelf no longer holds is not listed: deleting an entry changes no document, and there is nothing newer.

Uses [`Recipe`](config.md#recipe), [`library.Entry`](#libraryentry), [`library.BehindDevice`](#librarybehinddevice).

### `library.BehindDevice`

```ts
interface BehindDevice {
  readonly document: number;
  readonly documentId?: string;
  readonly device: DeviceId;
  readonly entry: string;
  readonly outcome: 'behind' | 'changed-on-both-sides';
}
```

One device of one document that holds a copy of an earlier version of the entry it notes: the document by its place
in the list given and its id where it has one, the device by its id, the entry's id, and whether the device was
also changed in the document since, `changed-on-both-sides`, or not, [`behind`](#librarybehind).

Uses [`recipe.DeviceId`](config-recipe.md#recipedeviceid).

### `library.compare`

```ts
function compare(
  document: Recipe,
  device: DeviceId,
  entry: Entry,
): Comparison
```

**Hold a document's device against an entry**, [`Comparison`](#librarycomparison): equal, behind, changed here, changed on both sides,
or different, with what differs. Judged by content and by the note the device carries, [`RecipeDevice.copiedFrom`](config.md#recipedevice):
a device follows the entry it notes and no other, so a device copied from an entry that was duplicated is not behind
when the duplicate changes. **Where the entry carries a layout**, the device's own keys and screen are held against
what copying the entry onto this document lays, [`copyOnto`](#librarycopyonto), and whether the device changed since its copy against
the fingerprint the note took of it then, [`RecipeCopiedFrom.asCopied`](config.md#recipecopiedfrom). Refused, `ChangeRefused`, for a device the
document does not hold.

Uses [`Recipe`](config.md#recipe), [`recipe.DeviceId`](config-recipe.md#recipedeviceid), [`library.Entry`](#libraryentry), [`library.Comparison`](#librarycomparison).

### `library.Comparison`

```ts
interface Comparison {
  readonly outcome:
    | 'equal'
    | 'behind'
    | 'changed-here'
    | 'changed-on-both-sides'
    | 'different';
  readonly differences: readonly Difference[];
}
```

**A document's device held against an entry.**

* `equal`: the device's content is the entry's, and where the entry carries a layout of the device's own map, its
  keys and screen are what copying the entry onto this document lays.
* [`behind`](#librarybehind): the device notes this entry, is as it was copied, and the entry has moved on, so the person may take the
  newer version. A change of the entry's layout on another model that lays nothing else on this one is no move, and
  neither is a change of its layout where taking it, [`replace`](#libraryreplace), keeps the arrangement the document made.
* `changed-here`: the device notes this entry, the entry is as it was, and the device was changed in the document;
  or the device differs from the entry in the arrangement of its own map alone, which the document made and taking
  the entry keeps.
* `changed-on-both-sides`: the device notes this entry, and both moved on since the copy.
* `different`: the device notes another entry or none, and its content is not this entry's.

`differences` names what differs, by command where a command is what differs, empty where the two are equal.

Uses [`library.Difference`](#librarydifference).

### `library.deviceVersion`

```ts
function deviceVersion(document: Recipe, device: DeviceId): string | undefined
```

**The version a device of a document would have as an entry of the shelf**: the fingerprint of its content, as an
entry's version is written, with no layout, or undefined for a device carrying no definition, which has no content
to hold against another. Two devices of the same version are the same device, whatever they are named and wherever
each was placed in its document, so an application, or an import into another document, recognises the same device
arriving from elsewhere as the shelf does, [`onShelf`](#libraryonshelf).

Uses [`Recipe`](config.md#recipe), [`recipe.DeviceId`](config-recipe.md#recipedeviceid).

### `library.Difference`

```ts
type Difference =
  | {
    readonly part: 'command';
    readonly command: string;
    readonly change:
      | 'only-in-document'
      | 'only-on-the-shelf'
      | 'code'
      | 'origin'
      | 'sending'
      | 'taken-away';
  }
  | {
    readonly part:
      | 'catalogue-device'
      | 'record'
      | 'source'
      | 'release'
      | 'timing'
      | 'power'
      | 'inputs'
      | 'states'
      | 'channelTuning'
      | 'protocols'
      | 'layout';
  };
```

**One thing that differs between a device and an entry**, said from the document's side: a command the document's
device has and the entry does not, `only-in-document`, or the other way round, `only-on-the-shelf`; a command both
have whose code differs, whose code came from somewhere else, whose sending differs, or that one of them takes away;
or a part of the device that is no command: which catalogue device it is, its record, where its definition came from
and at which release, its timing, power, inputs, states and channel tuning, the protocol definitions its codes are
written in where the codes agree and the definitions do not, and the device's own keys and screen in device mode,
`layout`, where the entry carries a layout and the document's differ from what copying it would lay.

### `library.NotOnShelf`

```ts
interface NotOnShelf {
  readonly device: DeviceId;
  readonly nearest?: {
    readonly entry: string;
    readonly differences: readonly Difference[];
  };
}
```

One device of a document with no entry of equal content on the shelf, and the entry nearest to it where one is near:
its id and what differs, [`Difference`](#librarydifference).

Uses [`recipe.DeviceId`](config-recipe.md#recipedeviceid), [`library.Difference`](#librarydifference).

### `library.notOnShelf` (value)

```ts
function notOnShelf(document: Recipe, shelf: readonly Entry[]): NotOnShelf[]
```

**Each device of a document that has no entry of equal content on the shelf**, in the document's order, with the
entry nearest to it where one is near. An entry is near where the device notes it, where it is the same catalogue
device, or where at least half of the device's codes are among the entry's; the nearest of those is the one with
the fewest differences, then by name and id. A device carrying no definition is listed with none near, since it has
no content to hold against an entry.

Uses [`Recipe`](config.md#recipe), [`library.Entry`](#libraryentry), [`library.NotOnShelf`](#librarynotonshelf).

### `library.onShelf`

```ts
function onShelf(
  document: Recipe,
  device: DeviceId,
  shelf: readonly Entry[],
): string[]
```

**The entries whose content equals a document's device**, by their ids in the shelf's order: what an application
offers as already on the shelf, whether or not the device notes one of them, so the same device arriving in
somebody else's document is recognised. Empty for a device carrying no definition. An offer, never a block.

Uses [`Recipe`](config.md#recipe), [`recipe.DeviceId`](config-recipe.md#recipedeviceid), [`library.Entry`](#libraryentry).

## From a catalogue

### `library.AtSource` (type)

```ts
interface AtSource {
  readonly outcome:
    | 'same'
    | 'different'
    | 'not-from-a-catalogue';
  readonly differences: readonly Difference[];
  readonly carried?: CarriedDevice;
  readonly release?: string;
}
```

What the source an entry came from holds now: the outcome, what taking it would change, the device fetched, and the
release it was fetched at where the source states one.

Uses [`library.Difference`](#librarydifference), [`CarriedDevice`](config.md#carrieddevice).

### `library.atSource`

```ts
async function atSource(entry: Entry, sources: readonly DeviceSource[]): Promise<AtSource>
```

**What the source an entry came from holds now**, [`AtSource`](#libraryatsource-type): `not-from-a-catalogue` for an entry whose definition
names no source, one kept on a configuration's own codes or one made of learned commands; otherwise the catalogue device the entry is, fetched again
from the source among `sources` its definition names, and `same` where its record and commands are the entry's,
whatever release it was fetched at, or `different`, with what taking it would change, [`Difference`](#librarydifference), and the device
fetched, for [`takeFromSource`](#librarytakefromsource). Refused as [`fetchDevice`](config.md#fetchdevice) refuses, for a source not among those given, and by the
source's own refusal where it does not answer.

Uses [`library.Entry`](#libraryentry), [`DeviceSource`](config.md#devicesource), [`library.AtSource`](#libraryatsource-type).

### `library.fromCatalogue`

```ts
function fromCatalogue(carried: CarriedDevice, options: { readonly name?: string } = {}): Entry
```

**One of a catalogue's devices as an entry**, as a source fetched it, [`CarriedDevice`](config.md#carrieddevice), the archive's record converted
as a document's device carries it: its record and its codeset's commands, the source it came from and the release it
was fetched at where the source states one, so the entry says which catalogue device of which release it is, and the
protocol definitions its codes are written in. Every code's origin is that source, [`codeOrigins`](#librarycodeorigins), which for the
archive and Logitech's service is stated and unverified. The name is `options.name`, or the record's model; the
manufacturer and model are the record's. Refused, as a [`RecipeError`](config.md#recipeerror), for what is no device with a definition.

Uses [`CarriedDevice`](config.md#carrieddevice), [`library.Entry`](#libraryentry).

### `library.takeFromSource`

```ts
function takeFromSource(entry: Entry, carried: CarriedDevice): Entry
```

**A new version of an entry from the catalogue device it is, as fetched again**: the definition, its source and its
release replaced by what was fetched, the protocol definitions following its codes, and everything a person stated
over the definition kept, so each code a person's command holds, learned, typed or of any other origin, stays on top
of the catalogue's. The entry's id, name, manufacturer, model and what it was made from stay. Refused, as a
[`RecipeError`](config.md#recipeerror), for an entry that does not check and for a device of another catalogue device, which is another
device and replaces this one in a document through [`replace`](#libraryreplace).

Uses [`library.Entry`](#libraryentry), [`CarriedDevice`](config.md#carrieddevice).

## Replacing a device by an entry

### `library.replace`

```ts
function replace(
  document: Recipe,
  device: DeviceId,
  entry: Entry,
): Replacement
```

**Replace a document's device by any entry of the shelf**: a newer version of the entry it notes, another variant,
the original a variant was made from, a device freshly fetched from a catalogue. The device keeps its place in the
document: its id and its name there, its device key, the keys and screen of its own map, whether it stays on between
activities and whether its input is sent every time, and everything activities, sequences and favourites say of it,
all of which name its commands and inputs by name and so are matched by name. What describes the device itself is
the entry's, [`EntryDevice`](#libraryentrydevice), and the device then notes the entry and its version. The protocol definitions follow, the
entry's added and those no device names any more taken out.

**The arrangement the document made stays.** Where the document states keys of the device's own map, one of its
commands or nothing, those keys stay, and where it states the device's screen, the screen stays: each names a command
by name, so it is matched against the entry's, and a command the entry has not is among `lacks`. **The entry's layout
is laid only where the document stated none**, [`Entry.layouts`](#libraryentry), its keys where the document states no key of the
device's own and its screen where it states no screen, as [`copyOnto`](#librarycopyonto) lays them, a start the person reviews; what was
kept instead is [`Laid.kept`](#librarylaid). A key the document gives another device's command stays whatever is laid, being the
document's. An entry carrying no layout leaves the keys and screen as the document has them.

**What the entry cannot serve** is `lacks`: every problem the ordinary check finds in the changed document that it did
not find before, a command a key, a screen entry or a step sends that the entry lacks, an input an activity puts the
device on that it does not have, each at its place. Nothing is dropped: each stays in the document as the person
left it, and the check lists it until they choose again. [`replacing`](#libraryreplacing) gives the same list without the document, to
show before anything changes.

Refused, `ChangeRefused`, for a device the document does not hold and an entry that does not check. An entry of a
catalogue device another device of the document carries with another definition is carried under a name of its own,
as [`copyOnto`](#librarycopyonto) carries it.

Uses [`Recipe`](config.md#recipe), [`recipe.DeviceId`](config-recipe.md#recipedeviceid), [`library.Entry`](#libraryentry), [`library.Replacement`](#libraryreplacement).

### `library.Replacement`

```ts
interface Replacement {
  readonly document: Recipe;
  readonly lacks: readonly Problem[];
  readonly laid?: Laid;
}
```

What replacing a device by an entry gives: the changed document, what the entry cannot serve in it, and where the
entry carries a layout of the device's own map, what of it was laid, [`Laid`](#librarylaid).

Uses [`Recipe`](config.md#recipe), [`recipe.Problem`](config-recipe.md#recipeproblem), [`library.Laid`](#librarylaid).

### `library.replacing`

```ts
function replacing(
  document: Recipe,
  device: DeviceId,
  entry: Entry,
): Problem[]
```

**What replacing a document's device by an entry would leave unserved**, [`Replacement.lacks`](#libraryreplacement), with nothing changed:
the dry answer an application shows before the person chooses.

Uses [`Recipe`](config.md#recipe), [`recipe.DeviceId`](config-recipe.md#recipedeviceid), [`library.Entry`](#libraryentry), [`recipe.Problem`](config-recipe.md#recipeproblem).

## The entry

### `library.check`

```ts
function check(entry: unknown): EntryProblem[]
```

**The problems of an entry, every one, as a list**, empty where it is a valid entry: as a document's check lists a
document's, each in plain words. What is checked: the members of an entry and nothing else; an id, a name and a
version that are texts, the name not empty, a manufacturer and a model that are texts; the device as the document's
own reader reads a device, so an entry holds nothing a document could not; a definition carried; every keycode
naming a protocol definition the entry carries or one our rhythm table rebuilds, as a code of Logitech's service is;
each layout a model's name over keys and a screen of the device's
own commands, [`Layout`](#librarylayout); the version being the fingerprint of the content; and what it was made from, an entry and a
version. Where each code came from is not judged, since it limits nothing, and whether a model has a layout's keys
is not judged either, since a layout is a start a model takes what it can of.

Uses [`library.EntryProblem`](#libraryentryproblem).

### `library.Entry`

```ts
interface Entry {
  readonly id: string;
  readonly name: string;
  readonly manufacturer: string;
  readonly model: string;
  readonly version: string;
  readonly device: EntryDevice;
  readonly protocols: readonly Readonly<Record<string, unknown>>[];
  readonly madeFrom?: RecipeCopiedFrom;
  readonly layouts?: Readonly<Record<string, Layout>>;
}
```

**One entry of a person's device library.**

* `id`, the entry's own, made when the entry is made and kept through every version.
* `name`, what the person calls the entry; `manufacturer` and `model`, as they read, each possibly empty where
  nothing states one, as for a device kept on a configuration's own codes.
* `version`, the fingerprint of `device` and `protocols`, which [`check`](#librarycheck) holds to the content.
* `device`, the device itself, [`EntryDevice`](#libraryentrydevice), and `protocols`, the protocol definitions its codes are written in, as
  the archive's protocol files hold them.
* `madeFrom`, for a duplicate: the entry and version it was made from, as information only. It follows nothing.
* `layouts`, the device's own layout in device mode, [`Layout`](#librarylayout), per model it was arranged on, by Logitech's name for
  the model: content, so a change of it is a new version. Absent where no document put a layout on the shelf, and
  then the entry says nothing about the device's keys and screen.

Uses [`library.EntryDevice`](#libraryentrydevice), [`RecipeCopiedFrom`](config.md#recipecopiedfrom), [`library.Layout`](#librarylayout).

### `library.EntryDevice`

```ts
interface EntryDevice {
  readonly device: string;
  readonly definition: RecipeDefinition;
  readonly timing?: NonNullable<RecipeDevice['timing']>;
  readonly power?: NonNullable<RecipeDevice['power']>;
  readonly inputs?: NonNullable<RecipeDevice['inputs']>;
  readonly states?: NonNullable<RecipeDevice['states']>;
  readonly channelTuning?: NonNullable<RecipeDevice['channelTuning']>;
  readonly commands?: NonNullable<RecipeDevice['commands']>;
}
```

**What an entry holds of a device**: the members of a document's device that describe the device itself, as the
document states them. `device` is the catalogue device it is, `<manufacturer>/<file>`; `definition` its record and
commands with where they came from, always present on the shelf; the rest a person's own statements over the
definition, each as [`RecipeDevice`](config.md#recipedevice) describes it.

Uses [`RecipeDefinition`](config-types.md#recipedefinition), [`RecipeDevice`](config.md#recipedevice).

### `library.EntryProblem`

```ts
interface EntryProblem {
  readonly where: string;
  readonly message: string;
}
```

One problem [`check`](#librarycheck) finds in an entry: where, in plain words, and what is wrong there.

### `library.Layout`

```ts
interface Layout {
  readonly keys?: readonly LayoutKey[];
  readonly screen?: readonly LayoutScreenEntry[];
}
```

**A device's own layout in device mode on one model**, as a document of that model states it: the keys a person chose
otherwise, and the screen stated whole. A member left out is the model's default, so an empty layout is the default
map of the device on that model, which an entry keeps where a person gave it back.

Uses [`library.LayoutKey`](#librarylayoutkey), [`library.LayoutScreenEntry`](#librarylayoutscreenentry).

### `library.LayoutKey`

```ts
interface LayoutKey {
  readonly key: string;
  readonly press?: RecipePress;
  readonly action: { readonly command: string } | { readonly nothing: true };
}
```

**One key of a device's own map as an entry keeps it**: the key by Logitech's word for it, as `recipe.setKey` takes
one, its press where it is not the short one, and what it does, one of the device's own commands by its name or
nothing. A key a document gives another device's command is the document's, not the device's, and is not kept.

Uses [`RecipePress`](config.md#recipepress).

### `library.LayoutScreenEntry`

```ts
interface LayoutScreenEntry {
  readonly command: string;
  readonly label?: string;
  readonly icon?: string;
  readonly blank?: true;
  readonly circle?: string | false;
}
```

One entry of a device's own screen as an entry keeps it: one of the device's commands, with what it shows.

### `library.open`

```ts
function open(json: unknown): Entry
```

**An entry out of parsed JSON**, as an application reads one off its own file: checked, [`check`](#librarycheck), and refused as a
[`RecipeError`](config.md#recipeerror) naming the first problem where it has one; a copy, sharing nothing with the value given.

Uses [`library.Entry`](#libraryentry).

## The shelf as a source of a search

### `library.shelfSource`

```ts
function shelfSource(entries: readonly Entry[]): DeviceSource
```

**The shelf as a source [`findDevices`](config.md#finddevices) asks beside the catalogue's**, over the entries an application hands in; it
reads no file. `find` fits what was typed against each entry's manufacturer, and its model and the name the person
gave it, with the same forgiveness of typing errors as the catalogue's, `matchOf`, and the kind of device its record
states; **it needs no manufacturer**, so a search naming only a model or a name finds the person's own devices while
the archive over the network, which is laid out by manufacturer, says it cannot. Each result names the shelf as its
source and the entry by its id, with the entry's name. `fetch` gives the entry's definition as a catalogue device, for a caller that
adds it as one; [`copyOnto`](#librarycopyonto) is the route that carries the whole entry and its note, and the one to take.

Uses [`library.Entry`](#libraryentry), [`DeviceSource`](config.md#devicesource).

### `library.SOURCE_NAME`

```ts
const SOURCE_NAME = 'library'
```

The name results of the shelf carry as their origin, [`FoundDevice.source`](config.md#founddevice).

## Variants of an entry

### `library.duplicate`

```ts
function duplicate(entry: Entry, name: string): Entry
```

**A new entry made from an entry**: the same content and so the same version, an id of its own and `name`, noting
the entry and the version it was made from as information only. From then on the two change apart, and a document's
device follows the one it notes and no other. Refused, as a [`RecipeError`](config.md#recipeerror), for an entry that does not check and for
a name that is not a text.

Uses [`library.Entry`](#libraryentry).

### `library.rename`

```ts
function rename(entry: Entry, name: string): Entry
```

**An entry under another name**: the name is the person's and no part of the content, so the version stays and every
document holding a copy of the entry is as it was. Refused, as a [`RecipeError`](config.md#recipeerror), for an entry that does not check and
for a name that is not a text.

Uses [`library.Entry`](#libraryentry).
