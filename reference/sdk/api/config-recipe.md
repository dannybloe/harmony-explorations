# `recipe` on `@freeharmony-sdk/config`

<!-- introduction -->
The document toolkit, imported as `recipe` from the config package's main entry: creating and opening a document,
adding, changing and removing its devices and activities, asking what every key and screen does, and checking it. Every
change returns a new document with a list of its effects, and refuses with `recipe.ChangeRefused` what it will not do.
[The guide](../guide.md) shows it at work, and [the documents](../documents.md) the shapes it takes and gives.
<!-- /introduction -->

<!-- Generated from the source comments by `make api-reference-write`: change the source, not this page, apart from the introduction above. -->

## A document to start from

### `recipe.create`

```ts
function create(model: RecipeModel): Recipe
```

A fresh document for a model: no device, no activity, an id of its own, [`Recipe.id`](config.md#recipe), and valid as it stands. Refused
as a [`RecipeError`](config.md#recipeerror) for a model that names no remote, so a document is never started that nothing could build, and
as a [`ModelMismatchError`](config.md#modelmismatcherror) for a name and a skin of two different models. Not built yet: a model no family builds
for, which [`capabilitiesOf`](config.md#capabilitiesof) shows by leaving out its `properties.family`. The model to give it for a remote on the
cable, or for a skin it reported, is `capabilitiesOf(skin).recipeModel`.

**It is also the reset's document**: a remote emptied is written this document as it stands, every choice and
setting its family's default, and it builds with no archive, since it names no device. A Harmony Touch's is built
with the account its adoption record holds.

Uses [`RecipeModel`](config.md#recipemodel), [`Recipe`](config.md#recipe).

### `recipe.open`

```ts
function open(json: unknown): Recipe
```

A document out of parsed JSON or out of a recipe written by hand: its shape checked as [`readRecipe`](config.md#readrecipe) checks it, an
id given to every device, activity and sequence that has none, in the document's own order and past the highest
any id of that kind has carried, and the version stated. A document that already went through here comes back
equal, so opening is safe to do on every load; and it is a copy, sharing nothing with the value given.

Uses [`Recipe`](config.md#recipe).

## Addresses

What a change gives back, what a check lists, and the refusal

### `recipe.ActivityId`

```ts
type ActivityId = string;
```

An activity's id in its document.

### `recipe.Change`

```ts
interface Change {
  readonly document: Recipe;
  readonly effects: readonly Effect[];
}
```

A change's result: the new document, and everything else the change touched to keep it consistent.

Uses [`Recipe`](config.md#recipe), [`recipe.Effect`](#recipeeffect).

### `recipe.ChangeRefused`

```ts
class ChangeRefused extends RecipeError {
  readonly reason: RefusalReason;
  readonly place: Place;
  constructor(reason: RefusalReason, place: Place, message: string);
}
```

A change that cannot be made, [`RefusalReason`](#reciperefusalreason). The document is as it was, since nothing changes in place.

Uses [`RecipeError`](config.md#recipeerror), [`recipe.RefusalReason`](#reciperefusalreason), [`recipe.Place`](#recipeplace).

### `recipe.DeviceId`

```ts
type DeviceId = string;
```

A device's id in its document: given by [`addDevice`](#recipeadddevice) or [`open`](#recipeopen), kept through every rename and move.

### `recipe.Effect`

```ts
interface Effect {
  readonly place: Place;
  readonly effect: 'removed' | 'changed' | 'missing';
  readonly message: string;
}
```

One thing a change did beyond what was asked, in words a person reads and at a place an application can show.
`missing` is a place the change left as it was and that now names a command its device does not have, as a
definition fetched again can leave a key, [`refreshDevice`](#reciperefreshdevice): the choice stays the person's, and [`check`](#recipecheck) lists it until
they choose again.

Uses [`recipe.Place`](#recipeplace).

### `recipe.KeyPlace`

```ts
interface KeyPlace {
  readonly owner: Owner;
  readonly key: string;
  readonly press?: RecipePress;
}
```

One key of an owner. [`key`](#recipekey) is Logitech's word for the key, `VolumeMute`, `Info`, `Number0`: the name the model's
drawing carries as `data-name`, so an application reads it off the key a person clicked, and the same key on every
model that has it. Which words a document's model takes is [`keyNames`](#recipekeynames)'s answer; the number a family's firmware
knows the key by is the family's and never the document's, [`RecipeKey`](config.md#recipekey). `press` tells a key's second command, sent
when it is held, from its first, and in the document's version 2 its double press; absent is the short press,
[`RecipePress`](config.md#recipepress).

Uses [`recipe.Owner`](#recipeowner), [`RecipePress`](config.md#recipepress).

### `recipe.Owner`

```ts
type Owner = { readonly activity: ActivityId } | { readonly device: DeviceId };
```

What has keys and a screen of its own: an activity, or a device in device mode. The two are separate maps of the
same keypad, authored separately, [`reference/how-a-harmony-works.md`](../../how-a-harmony-works.md), so a key or a screen is always some owner's.

Uses [`recipe.ActivityId`](#recipeactivityid), [`recipe.DeviceId`](#recipedeviceid).

### `recipe.Place`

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

Where in a document something is: what a problem concerns, what a change touched, what uses a device. An
application turns one into the screen and the field to show.

Uses [`recipe.DeviceId`](#recipedeviceid), [`recipe.ActivityId`](#recipeactivityid), [`ActivityRoleName`](config.md#activityrolename), [`recipe.Owner`](#recipeowner), [`RecipePress`](config.md#recipepress), [`recipe.SequenceId`](#recipesequenceid).

### `recipe.Problem`

```ts
interface Problem {
  readonly severity: 'error' | 'note';
  readonly code: ProblemCode;
  readonly place: Place;
  readonly message: string;
}
```

One problem of a document. An `error` is something a build or a sync refuses on; a `note` is worth showing
and stops nothing. `place` is what it concerns, `message` an English sentence naming it.

Uses [`recipe.ProblemCode`](#recipeproblemcode), [`recipe.Place`](#recipeplace).

### `recipe.PROBLEM_CODES`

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

The codes a problem carries, which is what an application acts on; the sentence beside it is for a person. The
list grows with the libraries, and a new code arrives with a new version, never silently.

### `recipe.ProblemCode`

```ts
type ProblemCode = typeof PROBLEM_CODES[number];
```

What kind of problem a check found, one of [`PROBLEM_CODES`](#recipeproblem_codes).

Uses [`recipe.PROBLEM_CODES`](#recipeproblem_codes).

### `recipe.RefusalReason`

```ts
type RefusalReason = 'unknown' | 'over-limit' | 'invalid' | 'not-on-this-model';
```

Why a change is refused: `unknown`, it names something the document does not hold; `over-limit`, it would put more
on the model than the model takes; `invalid`, what it was given makes no sense, or would leave the document naming
what is gone; `not-on-this-model`, the model does not have the thing at all, as its family's places or its
capabilities say: a held press on a Harmony One, a gesture in a device's own map, a screen on a remote without one.

**What a change answers at once, and what waits for the check.** One rule for every change of the toolkit, and it
turns on what the choice is about:

1. **Whether the choice makes sense in the document is answered at once**, [`ChangeRefused`](#recipechangerefused), and the document stays
   as it was: `unknown` for a device, a command or a sequence the document does not hold, `invalid` for what makes
   no sense on any model, an activity of a type no activity has, a hold beside a held key's pace, a name given
   twice, and `over-limit` for more than the model takes.
2. **Whether the remote has the place the choice is for is answered at once.** A place is a part of the remote
   itself: a key and each of its presses, a device key, an activity key, the screen, the screens an activity opens
   on, a setting of the remote, its language, its favourite channels. Where the model has no such place the change
   is refused as **not on this model**, [`ChangeRefused`](#recipechangerefused) with `not-on-this-model`: a held press on a Harmony One, a
   gesture in a device's own map, a screen on a remote without one. Where the model has the place and the build
   for it is not written yet, the change answers **not built**, [`NotBuiltError`](config.md#notbuilterror).
   So a choice about a part of the remote never enters a document unjudged.
3. **What the choice says about a device, a command or an activity is written, whatever the model.** How a device
   is switched and timed, its inputs and states, a command's code and how it is sent, a command taken away, an
   activity's power order, its extra steps, its sequences, its mark on the favourite channels, the entries of a
   screen, what each shows and the subscreens they open: these are the document's own and the same on every model,
   so the change writes them, a person's choice is kept while the build for their model catches up, and a document
   moved to another model keeps them. Whether the model's build reads the field yet is [`check`](#recipecheck)'s to list, as
   `not-built`, and the build refuses it as not built too, [`NotBuiltError`](config.md#notbuilterror). **One
   thing of this kind is refused at the change**: a value of how one command is sent that is outside the range the
   model's build takes for it, `invalid`, with the range in the sentence, `recipe.setDeviceCommand`.
4. **[`check`](#recipecheck) lists what only shows in the whole document or needs a device's definition**: an activity with no
   device, two things under one name, a name the screen cannot draw, a command its device does not have, a hold
   shorter than one press of the code, a sequence too long for the remote. And it lists everything 1 to 3 would
   have answered, with the same codes, for a document that came from somewhere else: opened from a file, moved from
   another model, taken over from a remote, copied from a person's library.

**Two answers an application acts on differently: not on this model, and not built yet.** What a
model cannot do it never offers on that model. What is not built yet it may offer later: a change says so with
[`NotBuiltError`](config.md#notbuilterror) and the check with the code `not-built`, each with a sentence an application may show a person.

**Two exceptions to the rule, each kept for a reason.** A choice the document has no field for cannot be written,
so it answers not built from the change though it is not about a place of the remote: the look, a favourite
channel's icon, and a label of its own for a sequence on a screen. And a setting of the remote on a model whose
family states no settings, the Harmony 300 and 350 and the Harmony 880 and 885, is written as given where rule 2
would answer at once: nothing states which settings those remotes have, so there is nothing to hold the name to, and
a document moved from another model keeps its settings on the way. [`check`](#recipecheck) lists such a setting as not built.

### `recipe.SequenceId`

```ts
type SequenceId = string;
```

A sequence's id in its document.

## Changes

### `recipe.activities`

```ts
function activities(document: Recipe): ActivitySummary[]
```

The activities, in the order of the activity menu, each with whether it is switched on, why a build and a sync
leave it out where they do, switched off or using no device, and why it needs attention, where it
does: an activity left out is listed, since it is still the document's.

Uses [`Recipe`](config.md#recipe), [`recipe.ActivitySummary`](#recipeactivitysummary).

### `recipe.addActivity`

```ts
function addActivity(document: Recipe, activity: NewActivity): Change
```

Add an activity, last in the activity menu, under an id no activity has carried: its devices by id, each with
its roles and the input it is switched to, or none. Refused over the model's activity count, under a name another
activity has, with a device the document does not hold or names twice, and with a role no activity has. An input is
not judged here: whether a device has it is the check's to say, so an activity can be put together before every
choice is made.

**Its whole map is written with it**: every key the model has for an activity's map, with the command its rules
put there from the devices it is made with and their roles, or with nothing, as [`resetKeys`](#reciperesetkeys) writes it. A device given
to it later moves no key; a person resets its keys for the rules' answer then. None on a model whose activities bind
no key, the Harmony 300 and 350, or whose family works out none.

Not built yet: a model no family builds for, which [`capabilitiesOf`](config.md#capabilitiesof) shows by leaving out its `properties.family`.

Uses [`Recipe`](config.md#recipe), [`recipe.NewActivity`](#recipenewactivity), [`recipe.Change`](#recipechange).

### `recipe.addDevice`

```ts
function addDevice(document: Recipe, device: NewDevice): Change
```

Add a device with its definition, last in the device list, under an id no device of the document has carried.
The definition is carried in the document, with the protocol definitions its commands are written in, so the setup
builds and stays editable when no source of devices answers any more. **Where the definition came from is kept with
it**, the source the device was fetched from, [`RecipeDefinition.source`](config-types.md#recipedefinition), so a definition taken from Logitech's data
says so for as long as the document holds it. Refused over the model's device count, under a name another device
has, since the remote lists devices by name and so does the recipe underneath, and for a device given without the
source it came from.

**Commands given with the device**, [`NewDevice.commands`](#recipenewdevice), are the document's own, each with its code, as
[`setDeviceCommand`](#recipesetdevicecommand) adds one: how a device made of learned commands, [`learnedDevice`](#recipelearneddevice), brings every command it has.

**A second definition of a catalogue device the document already carries**, fetched at another release or from
another source and serving a build otherwise, is carried under a number of its own, [`RecipeDevice.device`](config.md#recipedevice), so each
device is built with its own; the same definition is carried under the same name.

**On a model whose devices sit on device keys**, the Harmony 300 and 350, the device is put on the first one free,
[`RecipeDevice.key`](config.md#recipedevice): each key's short press in the order of their places, then each key's long press, as
`capabilitiesOf(model).properties.deviceKeys` lists them, so a document made device by device builds as it grows;
[`setDevice`](#recipesetdevice) moves it. Refused over the limit where every press of every device key holds a device.

**Its whole map in device mode is written with it**: every key the model has for a device's own map, with the
command the model's rules put there or with nothing, as [`resetKeys`](#reciperesetkeys) writes it, so each key keeps that until a person
changes it. Worked out over the document's other devices too, since on a Harmony 300 or 350 a device's volume and
Input keys send another device's command; refused as the rules refuse, on those two a document whose build stops.
None on a model whose family works out no key.

Not built yet: a model no family builds for, which [`capabilitiesOf`](config.md#capabilitiesof) shows by leaving out its `properties.family`.

Uses [`Recipe`](config.md#recipe), [`recipe.NewDevice`](#recipenewdevice), [`recipe.Change`](#recipechange).

### `recipe.addSequence`

```ts
function addSequence(document: Recipe, activity: ActivityId, sequence: NewSequence): Change
```

Add a sequence to an activity, last among its sequences, under an id no sequence has carried: its name, once
within the activity, and its steps, each a command of a device of the document or a pause in tenths of a second, at
least one sending a command. It sends nothing until a key, a screen entry or an extra step of the same
activity runs it, by its id.

Uses [`Recipe`](config.md#recipe), [`recipe.ActivityId`](#recipeactivityid), [`recipe.NewSequence`](#recipenewsequence), [`recipe.Change`](#recipechange).

### `recipe.addSubscreen`

```ts
function addSubscreen(document: Recipe, owner: Owner, subscreen: NewSubscreen, from?: string): Change
```

**Add a subscreen to a device's or an activity's screen**: a screen of entries of the person's choosing, opened by an
entry drawn under its name, whose first entry goes back to the screen it was opened from. The entry opening it goes
last on the owner's screen, or on the subscreen `from` names, and can be moved, [`moveEntry`](#recipemoveentry). A subscreen may open
another.

Refused: on a model with no screen, `not-on-this-model`; a name with nothing in it, or one another of the owner's
subscreens has; and, where the opening entry would go on the owner's own screen, a screen the owner does not state,
since its model lays that one out and the entry would have no place on it: state it first, [`setScreen`](#recipesetscreen). **This writes
the document**: whether the model's build makes a subscreen is what [`check`](#recipecheck) lists, the Harmony One's and the Harmony
600, 650, 665 and 700's builds alone making one.

Not built yet: a label of a sequence's own on one of its entries, which the document has no field for, as for
[`setScreen`](#recipesetscreen).

Uses [`Recipe`](config.md#recipe), [`recipe.Owner`](#recipeowner), [`recipe.NewSubscreen`](#recipenewsubscreen), [`recipe.Change`](#recipechange).

### `recipe.check`

```ts
function check(document: Recipe, sources?: CheckSources): Problem[]
```

Every problem of a document as a list, without building it. Empty is a document a build takes; a build and a
sync refuse while the list holds an error, and say the same problems. Each problem is a sentence a person reads,
with the place it concerns.

**Held to the model's places**, the ones [`keyNames`](#recipekeynames) lists and the build binds by: a key's choice on a
word that is no key of the model, on a key the owner's map does not bind, with a press the key does not have, or on
a key the model's build takes no choice on; a held press or a double press where the model's build takes none,
`keyFormsBuilt`, and a sequence on a key where it takes none, `keySequencesBuilt`; and a choice the model's family
refuses, [`FamilyMaps.refusedChoice`](config-types.md#familymaps).

**Held to each device's commands**, where the document says which it has: its carried definition, or `sources`'
archive for a device carrying none, and the commands the document adds. A key's choice, a screen entry of any owner,
a step of a sequence or at a start or an end, a step of a device's power or channel tuning, and a tuning of one
command, each naming a command its device does not have, is a problem at its place. Where nothing says which
commands a device has, nothing is said of them: the device's own note says it carries no definition.

**Held to each device's states**, where the document states its inputs or states: a step of an input or of a state
that sets a value no state of the device offers, the person's states standing whole over the definition's, is
`unknown-state` at the device, `unknownStateSteps`.

**Held to the model's capabilities** as the changes are: a key word another model has and this one lacks, an opening
screen the model does not have, and a device key on a model without device keys, each not on this model. A field of
version 2 the model's build does not read is listed naming the model, since the build of another reads it.

**Held to what the model's build refuses that only the person can settle**, by the rules the build refuses by,
[`Family.buildRefusals`](config-types.md#family), in the build's words: favourite channels a family writes none of, a screen entry of a command
its device's own screen does not show, a screen entry's label its activity's screen cannot draw or its device's own
screen draws for another command too, a device key that leaves a long press alone, favourite channels more than the
keypad has keys for and Watch TV with no device to end in, each where the family's build refuses it; and, over the
limit, a sequence a key or a screen entry runs that pauses longer than one pause waits or is too large for the
remote's action queue, `sequenceRefusals`, at the sequence or its step. Beside them the
family's notes, which stop nothing: a label not judged
for want of the fonts to draw it in, and a Harmony Touch showing no favourite channels though an activity changes
channels.

**Held to our record**, where the build carries one, [`CheckSources.record`](#recipechecksources): a document whose record
would pass [`OUR_RECORD_MAX_BYTES`](config.md#our_record_max_bytes) is over the limit, and a record on a model none of whose firmware builds is read for
one, the Harmony 665, is not built, as the build refuses both.

**Held to the room the remote has**, where the caller gives the sources to build with, [`CheckSources.build`](#recipechecksources), and the
document passes everything else: the check builds it once, and a configuration larger than the region its remote's
write may fill is over the limit, naming the size built and the room there is, as the build refuses it,
`outgrownRoom`. Without those sources nothing is built and the size is not judged.

**Two codes for what the model does not take, and an application acts on them differently.** What the model cannot
do at all is `not-on-this-model`: a key it lacks, a press a key does not have, a language it shows no words in. What
its build does not do yet is `not-built`, always an error: a field the build does
not read, a key's choice or a setting the build does not write, favourite channels on a model whose build writes
none, an activity of a type the build does not make. **A problem about one command of a device is at the command**,
[`Place`](#recipeplace) of the kind `command`: a value of how it is sent, its code, its being taken away.

Not built yet: a model no family builds for, which [`capabilitiesOf`](config.md#capabilitiesof) shows by leaving out its `properties.family`.

Uses [`Recipe`](config.md#recipe), [`recipe.CheckSources`](#recipechecksources), [`recipe.Problem`](#recipeproblem).

### `recipe.clearAttention`

```ts
function clearAttention(document: Recipe, activity: ActivityId): Change
```

**Clear an activity's mark of needing attention**: every reason at once, the one call an
application makes once a person has seen why. When it does so is the application's business; nothing here clears a
mark of its own accord, since only a person can say the activity is now as they want it. An activity with no mark is
left as it is.

Uses [`Recipe`](config.md#recipe), [`recipe.ActivityId`](#recipeactivityid), [`recipe.Change`](#recipechange).

### `recipe.commands`

```ts
function commands(document: Recipe, device: DeviceId): CommandSummary[]
```

A device's commands, by name, in its definition's own order, then any the document's own commands of the device
name that the definition does not, in the order they are stated. A command is changed where the document states a
code for it, of either kind, and learned where that code is learned pulses, [`RecipeDevice.commands`](config.md#recipedevice); how it is
sent is no change of its code. **A command taken away is listed, `removed`**, so it can be offered back; no key,
screen or step offers it while it is. Refused, as a [`RecipeError`](config.md#recipeerror), for a device that carries no definition: its
commands are in a catalogue and not in the document, and an empty list would say it has none.

Uses [`Recipe`](config.md#recipe), [`recipe.DeviceId`](#recipedeviceid), [`recipe.CommandSummary`](#recipecommandsummary).

### `recipe.devices`

```ts
function devices(document: Recipe): DeviceSummary[]
```

The devices, in the order the remote lists them.

Uses [`Recipe`](config.md#recipe), [`recipe.DeviceSummary`](#recipedevicesummary).

### `recipe.EntryPlace`

```ts
interface EntryPlace {
  readonly subscreen?: string;
  readonly item: number;
}
```

Where an entry of an owner's screen or of one of its subscreens is: the subscreen by its name, left out for the
owner's own screen, and the entry's position on it, counted from 0.

### `recipe.favourites`

```ts
function favourites(document: Recipe, device: DeviceId): Favourite[]
```

**A device's favourite channels, in order**, as the document states them, [`Recipe.favourites`](config.md#recipe): each channel's number
as text and its name where it has one. Empty where the document states none for the device. What the document holds,
on every model, whether or not its build writes them, which [`check`](#recipecheck) lists.

Uses [`Recipe`](config.md#recipe), [`recipe.DeviceId`](#recipedeviceid), [`recipe.Favourite`](#recipefavourite).

### `recipe.inputs`

```ts
function inputs(document: Recipe, device: DeviceId): string[]
```

The inputs a device can be switched to, by the names an activity chooses one by, in order: **the person's list where
the document states one**, [`RecipeDevice.inputs`](config.md#recipedevice), and the definition's otherwise; none for a device whose inputs state
no list, which is one that can only step through its inputs. Refused as [`commands`](#recipecommands) is for a device that carries no
definition, unless the document states its list of inputs, which is then the whole answer.

Uses [`Recipe`](config.md#recipe), [`recipe.DeviceId`](#recipedeviceid).

### `recipe.key`

```ts
function key(document: Recipe, place: KeyPlace, sources?: QuestionSources): KeyAnswer
```

**What one key of an owner does**, before anything is built: every press the model has for it, each with what
it does and whether that is the default, how a command is sent or a sequence's steps; or, with `press` given, that
press alone. Read off the same maps the build binds by, `resolvedOf`. Where the owner's map does not bind the key, it
answers no press and why; a key the model has no place of is refused, as [`ChangeRefused`](#recipechangerefused) naming the key.

Refused as [`commands`](#recipecommands) refuses where a device carries no definition and no archive is given.

**On the Harmony 300 and 350 the answer is read off a build of the document**, the route a write takes, since a
device's own map there takes keys of other devices, its Input the device on the TV key's and its volume the
receiver's, which no map of one device's commands can say. So a document the build refuses is refused here too, as
a [`RecipeError`](config.md#recipeerror) carrying the build's sentence, which [`check`](#recipecheck) lists where it can be fixed. The power key, which
switches the device's power, and a favourite key holding a channel answer no press, with why.

Not built yet, [`NotBuiltError`](config.md#notbuilterror): a model whose family has no key maps yet and states no places; and a model no family
builds for, which [`capabilitiesOf`](config.md#capabilitiesof) shows by leaving out its `properties.family`.

Uses [`Recipe`](config.md#recipe), [`recipe.KeyPlace`](#recipekeyplace), [`recipe.QuestionSources`](#recipequestionsources), [`recipe.KeyAnswer`](#recipekeyanswer).

### `recipe.keyNames`

```ts
function keyNames(document: Recipe): KeyPlaceSummary[]
```

**Every key of a document's model as data**: each place its family's maps name, keypad keys, number pad places,
gestures and touch keys, in the family's order, with where it is, the presses it has on this model, whose map binds
it, and whether a person's choice on it is built and why not, [`KeyPlaceSummary`](#recipekeyplacesummary). The places [`check`](#recipecheck) holds a
document's choices to and [`keys`](#recipekeys) answers by, [`FamilyMaps.places`](config-types.md#familymaps), so an application drawing the remote shows what the
build binds.

**On the Harmony 300 and 350**, whose family carries no maps, the places are the ones its builder states,
[`RecipeKeyBuilder.places`](config-types.md#recipekeybuilder): every key of the printing a device's own map binds, a short press each, and the four
device keys and Watch TV, which the remote binds outside every map, with `built` false and why.

Not built yet, [`NotBuiltError`](config.md#notbuilterror): a model whose family has no key maps yet and states no places, rather than an empty
list that would say the model has no keys, the Harmony 300's US printing among them; and a model no family builds
for, which [`capabilitiesOf`](config.md#capabilitiesof) shows by leaving out its `properties.family`.

A word here is the name the model's drawing carries for the key, `data-name`, so an application colours and finds
the key on the drawing by it. [`setKey`](#recipesetkey) takes a choice on exactly the places listed here as built, for the presses
listed and the kind of owner whose map binds it.

Uses [`Recipe`](config.md#recipe), [`recipe.KeyPlaceSummary`](#recipekeyplacesummary).

### `recipe.keys`

```ts
function keys(document: Recipe, owner: Owner, sources?: QuestionSources): KeyAnswer[]
```

**What every key of an owner does**, the default ones included: every place the owner's map can bind, bound or
not, in the model's order, each with every press the model has for it; the whole map as the remote will have it,
which is what an application shows on its drawing of the keypad. A place the owner's map cannot bind is not listed,
[`keyNames`](#recipekeynames) lists it with why; asked for alone, [`key`](#recipekey) answers it with why. Not built yet, and refused, as [`key`](#recipekey) is.

**A device's own map and an activity's are separate**, [`reference/how-a-harmony-works.md`](../../how-a-harmony-works.md): a choice in a device's map,
device mode's, changes that device's answer and no activity's, and the other way round.

**A choice naming a device the document does not hold stops this owner's answer**, as a [`RecipeError`](config.md#recipeerror) naming the key
and the device, since a press of a device that is not there has no id and no settings to answer; [`check`](#recipecheck) lists the
same choice as `unknown-device`. Only that owner stops: [`key`](#recipekey) still answers the owner's other keys one at a time, and
its screen and every other owner answer. A screen entry naming such a device never reaches a question, since the
reader refuses the document.

Uses [`Recipe`](config.md#recipe), [`recipe.Owner`](#recipeowner), [`recipe.QuestionSources`](#recipequestionsources), [`recipe.KeyAnswer`](#recipekeyanswer).

### `recipe.markAttention`

```ts
function markAttention(document: Recipe, activity: ActivityId, message: string): Change
```

**Mark an activity as needing attention by hand**: an application may have reasons of its own, a
person's note, a device it knows to be faulty. The reason is added to whatever the activity's mark already holds, as
`marked` with the sentence given, without the space around it, and no device or key, and the activity is still built
and synced as it is. Refused as `invalid` for a sentence with nothing in it.

Uses [`Recipe`](config.md#recipe), [`recipe.ActivityId`](#recipeactivityid), [`recipe.Change`](#recipechange).

### `recipe.move`

```ts
function move(document: Recipe, what: Movable, to: number): Change
```

Put a device, an activity or an activity's device at another position, counted from 0.

Uses [`Recipe`](config.md#recipe), [`recipe.Movable`](#recipemovable), [`recipe.Change`](#recipechange).

### `recipe.moveEntry`

```ts
function moveEntry(document: Recipe, owner: Owner, from: EntryPlace, to: EntryPlace): Change
```

**Move an entry** of an owner's screen or of one of its subscreens to another position, on the same list or on another
of the owner's, so a person reorders a screen, reorders where the subscreens are opened from, and moves a command from
one subscreen to another. `to.item` counts on the list the entry goes to, as it stands without the entry.

Refused: a place the owner has no entry at, or no list to put one on; and a move after which a subscreen would have
no way back, an entry opening a subscreen moved onto that subscreen or one it opens, in the words [`check`](#recipecheck) says it in.

Uses [`Recipe`](config.md#recipe), [`recipe.Owner`](#recipeowner), [`recipe.EntryPlace`](#recipeentryplace), [`recipe.Change`](#recipechange).

### `recipe.NewSubscreen`

```ts
interface NewSubscreen {
  readonly name: string;
  readonly screen?: readonly ScreenItem[];
  /** Its own background colour, `#rrggbb`, `RecipeSubscreen.colour`; left out, the family derives one. */
  readonly colour?: string;
}
```

A subscreen as [`addSubscreen`](#recipeaddsubscreen) takes it: its name, which the entry opening it draws, and its entries in order, as
[`setScreen`](#recipesetscreen) takes a screen's; none given is a subscreen with no entries yet.

Uses [`recipe.ScreenItem`](#recipescreenitem).

### `recipe.refreshDevice`

```ts
function refreshDevice(document: Recipe, device: DeviceId, carried: CarriedDevice): Change
```

**Fetch a device's definition again**: replaces the definition the document carries for the device, and
nothing else. Its name, its keys and screen, its timing, power and channel tuning, its own commands, and every
choice that names it stay as they are, also a stated value equal to what the new definition states: a person's
choice is theirs, and stays theirs when the catalogue later changes its mind. The protocol definitions follow the
new commands, the old ones going where no device is written in them any more.

**Every choice that names a command the new definition lacks** is reported as an effect, `missing`, at its place: a
key, a screen entry, a step of a sequence or at a start or end, a step of the device's power or tuning, and a tuning
of a command it no longer has. Each stays in the document, and [`check`](#recipecheck) lists it until a person chooses again.
Nothing refreshes on its own. Refused for a definition of another catalogue entry, which is another device and is
added as one.

**The source is written again**, from the device given, since the definition the document carries is that source's
now. A person's inputs and the commands they took away stay, as every other choice does: a command taken away that
the new definition has stays taken away, and one it lacks is reported `missing`, as is every activity switched to an
input the device's inputs no longer have.

Uses [`Recipe`](config.md#recipe), [`recipe.DeviceId`](#recipedeviceid), [`CarriedDevice`](config.md#carrieddevice), [`recipe.Change`](#recipechange).

### `recipe.remove`

```ts
function remove(document: Recipe, what: Removable, sources?: QuestionSources): Change
```

Remove a device, an activity, or a sequence, and settle everything that used it, each as an effect,
the places [`uses`](#recipeuses) lists. Every removal keeps the highest id given, so the id is not given again.

* **A device** leaves the activities that used it, which stay, with their other devices or with none, and their
  power orders; each role it had in an activity that no other device of the activity has is an effect at that role,
  naming the activity and the role, since what followed the role (an activity's volume keys following its volume
  device, on a family whose keys do) has no device left to follow; a key that sent one of its commands stays in its
  map doing nothing, until a person gives it something else; an entry of any screen that showed one goes; a step at a start or an end that sent to it
  goes; a sequence loses the steps that sent to it, and goes with its last step that sends a command, as then does
  every entry and step that ran it, every key that ran it doing nothing; and its favourite channels go with it. The protocol definitions its commands
  were written in go too, unless a device that stays is written in them; one the document held for no device of its
  own is left alone. **Last, every activity that used it is marked as needing attention**, with
  every press of its keys whose answer the removal changed and what each did and does, read off the maps before and
  after with `sources` as the questions read them: none where no key changed, and no list where the keys cannot be
  known, a model whose maps are not built yet or a device whose commands cannot be read. The activity is kept, built
  and synced: it is never invalid. **An activity the removal leaves with no device** is kept as well, and a build
  and a sync leave it out from then on, an effect at the activity after its mark.
* **An activity** goes with its sequences; nothing else names an activity, and its one effect beyond itself is the
  hold on the favourite channels, where it held them: they are then held by no activity, reported at the document.
* **A sequence** goes from its activity, and every key that ran it does nothing, every screen entry and extra step
  that ran it goes.

Uses [`Recipe`](config.md#recipe), [`recipe.Removable`](#reciperemovable), [`recipe.QuestionSources`](#recipequestionsources), [`recipe.Change`](#recipechange).

### `recipe.removeSubscreen`

```ts
function removeSubscreen(document: Recipe, owner: Owner, subscreen: string): Change
```

**Take a subscreen away**, with its entries, the entry that opened it, an effect, and every subscreen opened from it
alone, which nothing would reach any more, each an effect of its own. The owner's screen stays as stated, short of the
entry that opened it.

Uses [`Recipe`](config.md#recipe), [`recipe.Owner`](#recipeowner), [`recipe.Change`](#recipechange).

### `recipe.resetKeys`

```ts
function resetKeys(document: Recipe, owner: Owner, sources?: QuestionSources): Change
```

**Work an owner's keys out again**, a device's own map or an activity's, and write the whole map into the document:
every key the model has for that owner, with the command the model's rules put there or with nothing, as [`addDevice`](#recipeadddevice)
and [`addActivity`](#recipeaddactivity) write it. The one step that moves keys to what the rules give now: a command taken away, a
catalogue entry changed and a device joining an activity move no key by themselves. Every press it changes is an
effect at that key, saying what it did and does.

`sources` serves a device the document carries no definition of. Refused where the rules refuse, a device whose
commands cannot be read. Not built yet: a model whose family works out no key, which [`keyNames`](#recipekeynames) answers as not built.

Uses [`Recipe`](config.md#recipe), [`recipe.Owner`](#recipeowner), [`recipe.QuestionSources`](#recipequestionsources), [`recipe.Change`](#recipechange).

### `recipe.SavedDelayFound`

```ts
interface SavedDelayFound {
  readonly key: number;
  readonly delay: SavedDelayKind;
  readonly savedMs: number;
  readonly device?: { readonly id?: DeviceId; readonly name: string };
  readonly documentMs?: number;
  readonly fate:
    | 'kept'
    | 'swept'
    | 'left';
}
```

**A delay a remote saved for itself**, found by a sync that read the remote's own store before writing, as
[`SyncOutcome.savedDelays`](remote-write.md#syncoutcome) reports it on the Harmony 600, 650, 665 and 700: the key the remote saved it under, which
of the device's two delays, and its value in milliseconds, set on the remote with Help held.

**Which device it is**, where the document holds one the key names: a device of ours by its number, or, after a
takeover, a device kept from the remote's earlier configuration by the identifier that configuration gave it.
`documentMs` is then what the configuration built from the document states for it. **What becomes of it** at the
remote's next start: `kept`, the new configuration reads it back and it wins over the document's; `swept`, no device
of the new configuration reads it and the configuration's start sweeps the store, so the remote erases it, a
takeover's device whose earlier identifier named it among them; `left`, no device reads it and the configuration
sweeps nothing, so it stays saved on the remote, read by nothing, until a later configuration reads its key, which
then uses it again, or sweeps it. The configuration built from a document with no device and no activity sweeps
nothing. [`takeSavedDelays`](#recipetakesaveddelays) takes the value into the document.

A switch over `fate` keeps a branch for a value it does not know: `left` was added after the first two.

Uses [`recipe.SavedDelayKind`](#recipesaveddelaykind), [`recipe.DeviceId`](#recipedeviceid).

### `recipe.SavedDelayKind`

```ts
type SavedDelayKind = 'power on' | 'inter device';
```

Which of a device's two delays a remote saved: the wait after switching it on, or the pause between devices.

### `recipe.screen`

```ts
function screen(document: Recipe, owner: Owner, sources?: QuestionSources): ScreenAnswer
```

**What an owner's screen shows**: its entries in order, the family's default list or the one the document
states whole, each entry marked accordingly. Not built yet, and refused, as [`key`](#recipekey) is.

**On a model with no screen**, the Harmony 300 and 350, it answers not on this model, [`ChangeRefused`](#recipechangerefused) with
`not-on-this-model` at the owner, as a change of the screen does: a remote without a screen has none to show, which
is not the same as a question nobody has built yet, and an application offers no screen on such a model.

Uses [`Recipe`](config.md#recipe), [`recipe.Owner`](#recipeowner), [`recipe.QuestionSources`](#recipequestionsources), [`recipe.ScreenAnswer`](#recipescreenanswer).

### `recipe.sequences`

```ts
function sequences(document: Recipe): SequenceSummary[]
```

The sequences, each with the activity it belongs to, in the document's order: the activities' in the menu's
order and each activity's in its own. A step names its device by id.

Uses [`Recipe`](config.md#recipe), [`recipe.SequenceSummary`](#recipesequencesummary).

### `recipe.setActivity`

```ts
function setActivity(document: Recipe, activity: ActivityId, changes: ActivityChanges, sources?: QuestionSources): Change
```

Change an activity, member by member: its name, its kind, its devices with their roles and inputs, whole and in
the order given; the screen it opens on; whether it shows the favourite channels, true
taking the mark off the activity that had it, which is reported; the order it switches its devices on and off in; and its extra steps at its start and its end, each list whole, a sequence of its own by id. `'default'`, or
an empty list of steps, gives a member back.

**Its devices changed, what names them follows**: a power order loses a device no longer used and puts one newly
used last; a step of its sequences, or at its start or end, that sends to a device no longer used stays as it is, as
a step to a device the activity does not use is written by any change, and [`check`](#recipecheck) lists it where the model's family
refuses it, `stepsOutsideTheActivity`; and each role a device had that
no device of the activity has afterwards is an effect at that role, naming the activity and the role, as a removal of
the device reports it. **Its keys stay as the document states them**: a device joining moves no key, and a key
sending to a device that left stays, as a step does, until a person changes it or resets the activity's keys,
[`resetKeys`](#reciperesetkeys); a press whose answer the change made otherwise is still an effect at that key, read off the maps with
`sources`, which a change of the devices alone no longer makes. **No mark is set**: the person making the change is
looking at the activity.
**Whether it is switched on**: false keeps it out of every build and sync, true switches it on again, the same
activity under the same id, refused as over the limit where the model takes no more activities that take part.
**Its devices all dropped**, it is kept and takes no part: a build and a sync leave it out, which is an
effect at the activity; given a device again, it takes part again, refused as over the limit as switching on is.
Taking out of the build the activity that shows the favourite channels, either way, is an effect at it, saying that
no activity shows them while it is out: nothing gives them to another.
**Its devices or roles changed so that none of it changes channels**, while it shows the favourite channels, it
shows none, as a removal of that device leaves it: its mark goes, and an opening on the screen of the favourites gives
way to its default screen, each an effect at the activity, unless the change states the mark or the opening screen
itself.
**Its activity key**, the key that starts it, by its place counted from 0 or none: put on a key another activity holds,
that one is taken off it and put on none, and every other activity whose key the change made otherwise is an effect
at that activity, saying the key it is started by now or that it is on none. Refused as not on this model where the
model has no activity keys, and as over its keys for a place past them.
**This writes the document**: whether the model's build reads a stated member is what [`check`](#recipecheck) lists.

Not built yet: its activity key, on a model whose family puts no activity on a key a document states; the screen
it opens on, for a model whose family does not name its screens yet; and, for a model no family builds for, which [`capabilitiesOf`](config.md#capabilitiesof) shows by leaving out its
`properties.family`, a screen to open on and a change that makes the activity take part again.

Uses [`Recipe`](config.md#recipe), [`recipe.ActivityId`](#recipeactivityid), [`recipe.ActivityChanges`](#recipeactivitychanges), [`recipe.QuestionSources`](#recipequestionsources), [`recipe.Change`](#recipechange).

### `recipe.setDevice`

```ts
function setDevice(document: Recipe, device: DeviceId, changes: DeviceChanges): Change
```

Change a device, member by member: its name, which follows the device everywhere the document names it, since
underneath the recipe names a device by its name, and that is the toolkit keeping the whole consistent and not an
effect to report; whether it stays on between activities, whether its input is sent every time, and its device key;
and its power, timing, inputs, states and channel tuning, each a person's member standing over the catalogue's, a
state whole, [`DeviceChanges`](#recipedevicechanges). **This
writes the document**: whether the model's build reads a stated timing, power, inputs, states or tuning is what
[`check`](#recipecheck) lists, so a person's choice is kept while the build for their model catches up.

**Its inputs** are kept apart from its definition, so a definition fetched again replaces none of them. A step of
them names a command of the device, as a step of its power does. Every activity the change leaves switching the
device to an input it no longer has is an effect, `missing`, at that activity's device, and [`check`](#recipecheck) lists it until a
person chooses again.

**A device key** is refused at the change where the model has no such key: on a model without device keys, and on
the Harmony 300 and 350 at a place or a press their keys do not have, `not-on-this-model`, as
`capabilitiesOf(model).properties.deviceKeys` lists them; a place that is no whole number of zero or more is
`invalid` on any model.

Not built yet: a device key, for a model no family builds for, which [`capabilitiesOf`](config.md#capabilitiesof) shows by leaving out its
`properties.family`.

Uses [`Recipe`](config.md#recipe), [`recipe.DeviceId`](#recipedeviceid), [`recipe.DeviceChanges`](#recipedevicechanges), [`recipe.Change`](#recipechange).

### `recipe.setDeviceCommand`

```ts
function setDeviceCommand(
  document: Recipe,
  device: DeviceId,
  command: string,
  change: CommandChange | 'original' | 'removed',
  sources?: QuestionSources,
): Change
```

Change one command of a device, in the document's own commands of it, [`RecipeDevice.commands`](config.md#recipedevice): a code
of its own, replacing the definition's or adding a command the definition lacks; how that one command is sent, member
by member; `'original'` to drop both and send the definition's code as the definition sends it; and `'removed'` to
take a command away. **This writes the document**: whether the model's build reads a stated code, tuning or a command
taken away is what [`check`](#recipecheck) lists, as not built. **Two things about a tuning are
refused here**, `invalid` at the command, since no later step could make them right: a hold beside a held key's
wait or pace, which exclude each other on every model, [`RecipeSending`](config.md#recipesending); and a value outside the range the model's
build takes for it, with the range in the sentence, asked of the model's family for each value its build takes,
`sendingRange`. What the code itself decides inside that range, a hold shorter than one press of it, is [`check`](#recipecheck)'s,
which has the device's definition to judge it by.

**A command of the device's definition taken away** is marked in the document, [`RecipeCommand.removed`](config.md#recipecommand), and the
definition is left as it came, so fetching it again keeps it taken away. Everything that sent it is settled as a
removal of the device settles what sent the device's commands, each an effect at its place: a key that sent it
stays in its map doing nothing, never given the next command the rules prefer; a screen entry is taken off; a step of a sequence goes, and a sequence left with no step that sends
goes with every key, entry and step that ran it; a step at an activity's start or end is taken out; and a step of the
person's power, channel tuning or inputs is taken out of its list. A code or a tuning the document gave the
command goes with it. A list of the definition's own power, channel tuning or inputs that still sends it, where the
person states none over it, is an effect, `missing`, and [`check`](#recipecheck) lists it, since the definition is left as it came
and nothing takes that step out. Last, every press of the device's own map and of each activity that uses the device whose
default answer changes, since a command taken away is offered by no default, read off the maps with `sources` as the
questions read them, each an effect at its key; none where the model's maps are not built or a device's commands
cannot be read. `'original'` gives it back, and so does a code of its own, which it is then sent with.

**A command the document added**, a code of its own the definition has no command for, such as a learned one, is
settled the same way, each use an effect, and then goes from the document's own commands whole: there is no
definition to mark it against, so nothing is left to give back, and adding it again takes its code.

Refused: a tuning of a command the device does not have or that is taken away, where its definition says which it
has; `'original'` of a command the document added, which has no original; and `'removed'` of a command the device
neither defines nor is given, which includes every command of a device carrying no definition but those the document
added.

Uses [`Recipe`](config.md#recipe), [`recipe.DeviceId`](#recipedeviceid), [`recipe.CommandChange`](#recipecommandchange), [`recipe.QuestionSources`](#recipequestionsources), [`recipe.Change`](#recipechange).

### `recipe.setFavourites`

```ts
function setFavourites(document: Recipe, device: DeviceId, favourites: readonly Favourite[]): Change
```

**A device's favourite channels, whole and in order**, [`Recipe.favourites`](config.md#recipe): the order is the remote's favourite keys',
an empty list states that the device has none, which a Harmony Touch is then given rather than left keeping its own,
[`RecipeFavourites`](config.md#recipefavourites), and a device that had none stated gains its place after the devices that have some. Each channel is its number **as text**, so `07` keeps its zero, digits with at most one dot or dash between
them. **What is given is always a [`Favourite`](#recipefavourite)**, `{ channel: '07' }`, or `{ channel: '07', name: 'News' }` where a
person named it; a bare text is refused. How the document keeps a channel without a name, as its text alone, is the
document's own form, [`RecipeFavourites`](config.md#recipefavourites), and nothing a caller writes.

Refused where it is asked: a channel that is no channel number written as text, or an empty name, `invalid`; more
channels than the model holds where the capability API states how many, [`capabilitiesOf`](config.md#capabilitiesof)'s [`favourites`](#recipefavourites), which it
does not for the Harmony 300 and 350, `over-limit`; and an icon on a model with no screen
to show one, `not-on-this-model`. **What the model's build cannot send is the check's to list**, as the build refuses
it, [`Family.buildRefusals`](config-types.md#family): on the Harmony 300 and 350 a dot, a channel of 0 or past 65535, a device with no command
for a digit, more channels than the printing has keys for, and favourites on a second device; on the Harmony Touch a
channel stated twice, and, as a note, the favourites of a device no activity shows, `touchFavouritesRefusals`.

Not built yet, [`NotBuiltError`](config.md#notbuilterror): every model whose build writes no favourite channel, every model but the Harmony
300 and 350 and the Harmony Touch, `buildsFavourites`; a model no family builds for; and an icon on a model with a
screen, which the document has no field for yet.

Uses [`Recipe`](config.md#recipe), [`recipe.DeviceId`](#recipedeviceid), [`recipe.Favourite`](#recipefavourite), [`recipe.Change`](#recipechange).

### `recipe.setKey`

```ts
function setKey(document: Recipe, key: KeyPlace, action: KeyAction | 'default', sources?: QuestionSources): Change
```

Say what a key does, in an activity, or for a device in device mode, for each press the key has on the
model: `short`, absent, the first command; `held`, the long press; `double`, a gesture pressed twice. What it
does: a command of any device of the document, a sequence of the activity's own by its id, or nothing; `'default'`
writes what the family works out for that press now, as [`resetKeys`](#reciperesetkeys) does for the whole map, with `sources` serving a
device the document carries no definition of, and takes the press out, which does nothing, on a model whose family
works out no key. The key keeps its place among the owner's keys. Judged by the model's places, the ones [`keyNames`](#recipekeynames)
lists and the build binds by:

* **not on this model**, [`ChangeRefused`](#recipechangerefused) `not-on-this-model`: a press the key does not have, a held press on a Harmony
  One; a key only the other kind of owner binds, a gesture in a device's own map; and a choice the model's family
  refuses, [`FamilyMaps.refusedChoice`](config-types.md#familymaps), such as a command a Harmony Touch's number pad draws on no key;
* **unknown**: a word that is no key of the model, a key the remote binds outside every map, with the reason, and a
  device, a command or a sequence the document does not hold, or a sequence of another activity;
* **invalid**: a sequence on a device's own map, since a device has no sequences.

Not built yet, [`NotBuiltError`](config.md#notbuilterror): a choice on a key [`keyNames`](#recipekeynames) lists as not built; every choice on a model whose
family has no key maps yet, where [`keyNames`](#recipekeynames) answers not built yet as well, but a short press on a key the family's
build names, in a map its build binds a choice in: a device's own alone on a Harmony 300 or 350, whose activity has
no map, so a key's word there is one of either printing's and the build holds it to the configuration's; and every
choice on a model no family builds for, which [`capabilitiesOf`](config.md#capabilitiesof) shows by leaving out its
`properties.family`.

Giving a press back is judged by none of these, so a document that holds a choice can always be put right; it is
refused only where what the family works out cannot be read, as the questions are, a device carrying no definition
with no archive given, or on a Harmony 300 or 350 a document whose build stops. A press stated as the family works it
out is never refused as the family's choice beyond its places, since it is the family's own. **This writes the
document**: whether the model's build takes a held press or a sequence on a key is what [`check`](#recipecheck) lists.

Uses [`Recipe`](config.md#recipe), [`recipe.KeyPlace`](#recipekeyplace), [`recipe.KeyAction`](#recipekeyaction), [`recipe.QuestionSources`](#recipequestionsources), [`recipe.Change`](#recipechange).

### `recipe.setLanguage`

```ts
function setLanguage(document: Recipe, language: string | 'default'): Change
```

**The language of the remote's fixed words**, [`Recipe.language`](config.md#recipe), those that are no name a person gave: a code of two
lower case letters, or `'default'`, which drops the choice and leaves English, `DEFAULT_LANGUAGE`. Refused as
invalid for a value that is no such code, and for a language the model's capabilities do not list,
[`ModelProperties.languages`](config.md#modelproperties), the same list [`check`](#recipecheck) holds a document to: as not built where a compiled family draws
the remote's words and has no file for it yet, a [`NotBuiltError`](config.md#notbuilterror) naming the language, and as not on this model
otherwise, `unlistedLanguageCode`. Giving the choice back is judged by neither, so a document holding a language its
model does not take can always be put right.

Not built yet: a model no family builds for, which [`capabilitiesOf`](config.md#capabilitiesof) shows by leaving out its `properties.family`.

Uses [`Recipe`](config.md#recipe), [`recipe.Change`](#recipechange).

### `recipe.setLook`

```ts
function setLook(document: Recipe, choices: Readonly<Record<string, unknown>> | 'default'): Change
```

**Not built yet**: the look of the screens, the choices of the model's family over its defaults, only the ones given
changed, and `'default'` dropping every choice. It throws [`NotBuiltError`](config.md#notbuilterror) when called.

Uses [`Recipe`](config.md#recipe), [`recipe.Change`](#recipechange).

### `recipe.setScreen`

```ts
function setScreen(document: Recipe, owner: Owner, items: readonly ScreenItem[] | 'default'): Change
```

Say what an owner's screen shows, the list whole and in order; `'default'` gives it back to what the
family derives. An entry is a device's command, any device of the document as device mode sends to any, with a
label of its own or the command's, or an icon or nothing in its place, and a colour circle behind it or none, decision
53; or, on an activity's screen, one of its own sequences by its id. An empty list is
a screen a person emptied, which is not the default.

Refused: a screen on a model that has none, `not-on-this-model`; a sequence on a device's screen, since a device has
none; a device, a command or a sequence the document does not hold. **This writes the document**: whether the
model's build reads a stated screen is what [`check`](#recipecheck) lists.

**An entry may open one of the owner's subscreens**, `{ subscreen }` by its name, [`addSubscreen`](#recipeaddsubscreen): refused as unknown
where the owner has none of that name. Whether the model's build makes one is what [`check`](#recipecheck) lists, as for the rest.

Not built yet: a label of a sequence's own, which the document has no field for, on every model; and every screen but
the default, for a model no family builds for, which [`capabilitiesOf`](config.md#capabilitiesof) shows by leaving out its `properties.family`.

Uses [`Recipe`](config.md#recipe), [`recipe.Owner`](#recipeowner), [`recipe.ScreenItem`](#recipescreenitem), [`recipe.Change`](#recipechange).

### `recipe.setSequence`

```ts
function setSequence(document: Recipe, sequence: SequenceId, changes: Partial<NewSequence>): Change
```

Change a sequence's name or its steps. A new name follows it everywhere its activity runs it, a key, a screen
entry and an extra step; the steps are given whole, as [`addSequence`](#recipeaddsequence) takes them.

Uses [`Recipe`](config.md#recipe), [`recipe.SequenceId`](#recipesequenceid), [`recipe.NewSequence`](#recipenewsequence), [`recipe.Change`](#recipechange).

### `recipe.setSetting`

```ts
function setSetting(document: Recipe, setting: string, value: number | boolean | string | 'default'): Change
```

One of the remote's own settings by its name, [`Recipe.settings`](config.md#recipe): a text, a number or true or false; `'default'`
drops the choice and leaves the family's default, which [`settings`](#recipesettings) answers. **Judged by the model's family where it
states its settings**, [`FamilySettings`](config-types.md#familysettings), by the one judgement [`check`](#recipecheck) and every build that reads settings take too,
`settingVerdict` in [`families/settings.ts`](../../../packages/config/src/families/settings.ts):

* **invalid**: a value the build refuses for the row, outside its range or of another kind, in the build's words;
* **not on this model**: any other name, a setting the model does not have.

The Harmony Touch's, the Harmony One's and the Harmony 600, 650, 665 and 700's families state theirs. **Where the family
states none**, the Harmony 300 and 350's and the Harmony 880 and 885's, whose builds read no setting from a document,
the name and the value are written as given and not judged: a change writes the document whether or not the model's
build reads the field, and [`check`](#recipecheck) lists the field as one the build does not read. Giving a setting back is judged by
none of these, so a document that holds a setting can always be put right.

Not built yet, [`NotBuiltError`](config.md#notbuilterror): a setting the remote has that the build does not write yet, such as a Harmony
Touch's vibration, `HapticFlag` (a name the remote does not know, `Vibration` among them, is not on this model); a
value of a setting the build does not write yet, such as a Harmony One's Remote Assistant at start; and every
setting but the default, for a model no family builds for, which [`capabilitiesOf`](config.md#capabilitiesof) shows by leaving out its
`properties.family`.

Uses [`Recipe`](config.md#recipe), [`recipe.Change`](#recipechange).

### `recipe.setSubscreen`

```ts
function setSubscreen(
  document: Recipe,
  owner: Owner,
  subscreen: string,
  changes: { readonly name?: string; readonly screen?: readonly ScreenItem[]; readonly colour?: string | null },
): Change
```

**Rename a subscreen, say its entries or its colour**, the entries whole and in order as [`setScreen`](#recipesetscreen) takes a screen's.
A new name follows it to the entry that opens it, which draws it. A colour is written `#rrggbb`, and `null` takes the
subscreen's own colour away, so its family derives one again. Refused: a subscreen the owner does not have, a name with
nothing in it or one another of its subscreens has, and a colour that is no `#rrggbb`. Whether the model's build draws
the colour, and whether white text reads on it, is what [`check`](#recipecheck) lists.

Not built yet: a label of a sequence's own on one of its entries, which the document has no field for, as for
[`setScreen`](#recipesetscreen).

Uses [`Recipe`](config.md#recipe), [`recipe.Owner`](#recipeowner), [`recipe.ScreenItem`](#recipescreenitem), [`recipe.Change`](#recipechange).

### `recipe.settings`

```ts
function settings(document: Recipe): RemoteSettingAnswer[]
```

**The remote's own settings as the remote will have them**, before anything is built: every setting the model's
build writes from a document, in the order it writes them, each with its value, whether that is the default, the
default, the kind of value it takes, and how an interface shows it, a label, the unit its value counts in and what
the reference leaves open, [`RemoteSettingAnswer`](#reciperemotesettinganswer). Read off the model's family, [`FamilySettings`](config-types.md#familysettings), the table its build
writes by, so what an application is shown is what is built.

**Only the settings the build writes are listed.** A setting the document states that the model does not have, or
that the build does not write yet, is not answered here; [`check`](#recipecheck) lists it, as [`setSetting`](#recipesetsetting) refuses it. A value the
build does not write yet, a Harmony One's Remote Assistant at start switched on, is answered as stated, and [`check`](#recipecheck)
lists it too.

**Which models answer, and what**:

* the Harmony Touch nine: its seven rows, `TwelveHourClock`, `ScreenBrightness`, `ScreenTimeout`, `ScreenLockFlag`,
  `EditLock`, `KeyBrightness` and `AccelFlag`, then its background colour, `BackgroundColour`, and the least contrast
  with white that colour must give, `BackgroundContrast`, the model's while the document states none;
* the Harmony One six: `GlowTime`, how long the screen stays lit, `startupAssistant`, `activityAssistant`,
  `screenSounds`, `screenSensitivity` and `TwelveHourClock`;
* the Harmony 600, 650, 665 and 700 the same three, their family's and MyHarmony's: `GlowTime`, `TiltSensor` and
  `RemoteAssistant`.

The keys are those documents carry, Logitech's name where Logitech has one and the family's own where it does not,
which is why one model's keys are not written alike; the `label` is what a person reads.

Not built yet, [`NotBuiltError`](config.md#notbuilterror): a model whose build reads no setting from a document, the Harmony 300 and 350, whose
settings are not checked, so an empty list would say what is not known, and the Harmony 880 and 885, whose build from
a document is not built; and a model no family builds for, which [`capabilitiesOf`](config.md#capabilitiesof) shows by leaving out its
`properties.family`.
Every answer is the caller's own, so changing one changes no other and not the document.

Uses [`Recipe`](config.md#recipe), [`recipe.RemoteSettingAnswer`](#reciperemotesettinganswer).

### `recipe.takeSavedDelays`

```ts
function takeSavedDelays(document: Recipe, found: readonly SavedDelayFound[]): Change
```

**The delays a remote saved, taken into the document**: each found delay that names a device of the document by its
id becomes that device's own power on delay or delay between devices, [`setDevice`](#recipesetdevice) with the member in its timing, so
the next configuration built states what the remote had saved and nothing is lost when the remote sweeps a value no
device reads back. A found delay that names no device, or a device the document no longer holds, is left out, since
there is no device to give it to.

Uses [`Recipe`](config.md#recipe), [`recipe.SavedDelayFound`](#recipesaveddelayfound), [`recipe.Change`](#recipechange).

### `recipe.unfilled`

```ts
function unfilled(document: Recipe): Place[]
```

What is not yet filled in: the places of the problems [`check`](#recipecheck) codes `unfinished`.

Uses [`Recipe`](config.md#recipe), [`recipe.Place`](#recipeplace).

### `recipe.uses`

```ts
function uses(document: Recipe, what: Removable, sources?: QuestionSources): Place[]
```

**Everything that names a device or a sequence**: what removing it would touch, the same places, in the same order,
that [`remove`](#reciperemove) reports as effects, since both take one walk. For a device, every key's choice, screen entry, part in
an activity, role of an activity that no other device of it has, place in a power order, step of a sequence of either
form, extra step at a start or an end and its favourites; and where a sequence goes with the device, everything that
runs that sequence. A role is not a mention of the device's name, but a removal leaves it with no device, so it is
listed where the removal reports it; and last, the attention mark of every activity that used the device,
its keys read off the resolved maps with `sources` as the questions read them, then every activity the removal
leaves with no device, which a build and a sync leave out from then on. For a
sequence, every key, screen entry and extra step of its activity that runs it.
For an activity, the document where it shows the favourite channels, which its removal leaves shown by none, and
nothing otherwise, since nothing names an activity. For a device, also the mark and the opening screen of the
activity that shows its favourites, which go with it.

Uses [`Recipe`](config.md#recipe), [`recipe.Removable`](#reciperemovable), [`recipe.QuestionSources`](#recipequestionsources), [`recipe.Place`](#recipeplace).

## What a person chooses

### `recipe.ActivityChanges`

```ts
interface ActivityChanges {
  /** Its name. */
  readonly name?: string;
  /** Its type, one of `ACTIVITY_TYPES`; a word outside the list is refused by the change, `invalid`. */
  readonly type?: string;
  /** The devices and their roles, in the order the activity lists them. */
  readonly devices?: readonly ActivityDeviceChoice[];
  /** Its own icon, by its name in Material Design Icons, over its type's; `'none'` gives the type's back. */
  readonly icon?: string | 'none';
  /** Extra steps at its start and its end, each list whole; `'default'` is none. */
  readonly start?: readonly ActivityStep[] | 'default';
  readonly end?: readonly ActivityStep[] | 'default';
  /**
   * Which activity key starts it, by the key's place counted from 0 in the order the model's capabilities list its
   * activity keys, `ModelProperties.activityKeys`; `'none'` puts it on none, and `'default'` gives back the key of its
   * type. An activity on the key given before is taken off it, `RecipeActivity.activityKey`.
   */
  readonly activityKey?: number | 'none' | 'default';
  /** The screen it opens on, by the word the model's family names it by; `'default'` is the family's. */
  readonly opensOn?: string | 'default';
  /**
   * Whether it shows the favourite channels of the device it changes channels with: true takes the mark off whichever
   * activity had it, since one activity shows them; false and `'default'` leave it showing none.
   */
  readonly favourites?: boolean | 'default';
  /** The order it switches its devices on and off in, every device of the activity once; `'default'` is the family's. */
  readonly powerOrder?: readonly DeviceId[] | 'default';
  /**
   * Whether it is switched on: false keeps it in the document and out of every build and sync, which
   * say they left it out; true switches it on again, the same activity under the same id.
   */
  readonly enabled?: boolean;
}
```

What a person changes about an activity; a member left out is left as it is.

Uses [`recipe.ActivityDeviceChoice`](#recipeactivitydevicechoice), [`recipe.ActivityStep`](#recipeactivitystep), [`recipe.DeviceId`](#recipedeviceid).

### `recipe.ActivityDeviceChoice`

```ts
interface ActivityDeviceChoice {
  readonly device: DeviceId;
  readonly input?: string;
  readonly roles: readonly ActivityRoleName[];
}
```

One device's part in an activity: the input it is switched to, or none to leave it alone, and its roles.

Uses [`recipe.DeviceId`](#recipedeviceid), [`ActivityRoleName`](config.md#activityrolename).

### `recipe.ActivityStep`

```ts
type ActivityStep =
  | { readonly device: DeviceId; readonly command: string }
  | { readonly pause: number }
  | { readonly sequence: SequenceId }
  | { readonly device: DeviceId; readonly channel: string };
```

One step of an activity's start or end beyond what its devices need anyway: a command of one of the activity's
devices, a pause in tenths of a second, one of the activity's own sequences, or a channel tuned through one of its
devices, its digits as text so a leading zero survives, [`RecipeChannelStep`](config.md#recipechannelstep).

Uses [`recipe.DeviceId`](#recipedeviceid), [`recipe.SequenceId`](#recipesequenceid).

### `recipe.codeOfCapture`

```ts
function codeOfCapture(capture: LearnedCapture): RecipeLearnedCode
```

**A capture as the code a device's command holds**: the durations as captured, a flash of no length made one carrier
cycle, the carrier as its period in nanoseconds, `floor(1e9 / hertz)` as every record stores it, and the source
[`CODE_LEARNED`](config.md#code_learned).

* **Where the capture's last two whole frames are alike**: `held` is the last frame and the pause in
  front of it, and `learned` is the capture up to the end of that frame and then that same pause, so a key held down
  repeats the original remote's last frame at the rhythm the original sent it. A capture that stopped in a flash,
  `cutInAFlash`, has its unfinished last frame left out of both.
* **Otherwise** `learned` is the whole capture and the closing pause [`LEARNED_CLOSING_PAUSE_US`](config.md#learned_closing_pause_us), and there is no
  held run, so a held key sends it once.

Never a release: what a key sends as it comes up is not in a capture of one press.

Throws [`RecipeError`](config.md#recipeerror) for a carrier that is not a positive number of hertz up to a gigahertz, for a capture that holds
no flash or does not end on one, and for a duration that is not a whole number of microseconds from 0, each naming
what is wrong; a capture from a learn session is none of these.

Uses [`recipe.LearnedCapture`](#recipelearnedcapture), [`RecipeLearnedCode`](config.md#recipelearnedcode).

### `recipe.CommandChange`

```ts
interface CommandChange {
  readonly code?: CommandCode | 'original';
  readonly sending?: MemberChanges<RecipeSending> | 'default';
}
```

A person's change to one command of a device: a code of its own, `'original'` to drop it and send the
definition's code again, and how that one command is sent, member by member as a device's timing is: how many
times a press sends the code, how long a press holds it, how long a held key waits and how fast it then repeats,
and the silence before the code, [`RecipeSending`](config.md#recipesending), which says which values go together and how far each goes.

Uses [`recipe.CommandCode`](#recipecommandcode), [`recipe.MemberChanges`](#recipememberchanges), [`RecipeSending`](config.md#recipesending).

### `recipe.CommandCode`

```ts
type CommandCode = RecipeCommandCode;
```

A code for a device's command: the catalogue's own notation, or pulses learned from the device's
original remote, which the definition then marks as learned. The document holds it as [`RecipeCommandCode`](config.md#recipecommandcode), in
[`RecipeDevice.commands`](config.md#recipedevice), so this is that type.

Uses [`RecipeCommandCode`](config.md#recipecommandcode).

### `recipe.commandsToTeach`

```ts
function commandsToTeach(
  power: LearnedPower,
  inputs?: LearnedInputs,
): string[]
```

**The commands the client asks a person to teach first**, which it does not let the person skip, in its order: the
power commands for the way the device is switched, then the inputs' commands for the way they are changed. The client
asks for more after these, from a list its service supplies for the kind of device; that list is not held here, so an
application chooses what else a person teaches and what it is called.

Uses [`recipe.LearnedPower`](#recipelearnedpower), [`recipe.LearnedInputs`](#recipelearnedinputs).

### `recipe.DeviceChanges`

```ts
interface DeviceChanges {
  /** Its name. Every reference to the device follows, since references are by id. */
  readonly name?: string;
  /** Kept on when an activity that does not use it starts. */
  readonly keptOnBetweenActivities?: boolean;
  /** How it is powered, the catalogue's members and `alwaysOn`, a device never switched off. */
  readonly power?: MemberChanges<RecipeDevicePower> | 'default';
  /**
   * Which inputs it has and how it changes them, in the catalogue's own member names, `DeviceInputs`: `list`, each
   * input by the name an activity chooses it by with the steps that reach it, stated whole; and `next`, `previous`,
   * `start`, `finish`, `type` and `canSkip`. Each step names a command of the device.
   */
  readonly inputs?: MemberChanges<DeviceInputs> | 'default';
  /**
   * The states it keeps, which an input or a step sets, by state name, each in the catalogue's own shape,
   * `DeviceState`, and **each stated whole**: a state given stands in place of the definition's state of that name,
   * `'default'` on one gives the definition's back, and `'default'` for the whole gives every one back. Each step names
   * a command of the device.
   */
  readonly states?: MemberChanges<Readonly<Record<string, DeviceState>>> | 'default';
  /**
   * Its input sent every time an activity puts it on one, whatever the remote remembers of where it is; false gives back
   * the remote's way of sending it only where it believes the device is elsewhere. An input that cannot be sent so, one
   * reached by stepping or by holding a key or its only input, is listed by `check`.
   */
  readonly alwaysSendInput?: boolean;
  /** The delays and the repeat counts, in the catalogue's own member names, `DeviceTiming`. */
  readonly timing?: MemberChanges<DeviceTiming> | 'default';
  /** How a channel number is entered, its steps naming the device's commands by name. */
  readonly channelTuning?: MemberChanges<DeviceChannelTuning> | 'default';
  /** The device key it goes on, on a model with a key per device. */
  readonly deviceKey?: RecipeDeviceKey | 'none';
}
```

What a person changes about a device; a member left out is left as it is. Each of power, inputs, timing and
channel tuning has the shape the catalogue states the same thing in, since a person's choice stands over the
catalogue's statement, **member by member**: a member given is the person's, `'default'` on a member gives that one
back, and `'default'` for the whole gives every one back. The document keeps only what a person chose,
so a definition fetched again replaces none of it, [`refreshDevice`](#reciperefreshdevice).

Uses [`recipe.MemberChanges`](#recipememberchanges), [`RecipeDevicePower`](config.md#recipedevicepower), [`DeviceInputs`](config.md#deviceinputs), [`DeviceState`](config.md#devicestate), [`DeviceTiming`](config.md#devicetiming), [`DeviceChannelTuning`](config.md#devicechanneltuning), [`RecipeDeviceKey`](config.md#recipedevicekey).

### `recipe.Favourite`

```ts
interface Favourite {
  readonly channel: string;
  readonly name?: string;
  /**
   * By the name of an icon the document carries. Not built yet, since the document has no field for it; not on this
   * model on a remote with no screen.
   */
  readonly icon?: string;
}
```

A favourite channel: the number as text, since a leading zero is a channel of its own, and the name a person gave it,
which a remote with no screen keeps in the document alone.

### `recipe.KeyAction`

```ts
type KeyAction =
  | { readonly device: DeviceId; readonly command: string }
  | { readonly sequence: SequenceId }
  | { readonly nothing: true };
```

What a key does: a command of any device, a sequence, or nothing at all.

Uses [`recipe.DeviceId`](#recipedeviceid), [`recipe.SequenceId`](#recipesequenceid).

### `recipe.LEARNED_POWER_ON_DELAY_MS`

```ts
const LEARNED_POWER_ON_DELAY_MS = 3500
```

**The power on delay the client gives a device a person teaches**, in milliseconds: 3500, written on the device's
power where no definition states one.

### `recipe.LearnedCapture`

```ts
interface LearnedCapture {
  /** The carrier, in hertz. */
  readonly carrierHz: number;
  /** Flash, pause, flash and so on, starting and ending with a flash, each a whole number of microseconds. */
  readonly durations: readonly number[];
  /**
   * True where the learn stopped while a flash was under way, so the capture's last frame is unfinished: `codeOfCapture`
   * leaves it out of what a held key repeats. Absent is false.
   */
  readonly cutInAFlash?: boolean;
}
```

**What [`codeOfCapture`](#recipecodeofcapture) takes**: the carrier in hertz, every flash and pause the receiver measured, in microseconds,
from the first flash to the last, and whether the learn stopped in a flash. `@freeharmony-sdk/usb`'s [`LearnCapture`](usb-types.md#learncapture)
is one.

### `recipe.LearnedDevice` (type)

```ts
interface LearnedDevice {
  readonly name: string;
  readonly manufacturer: string;
  readonly model: string;
  /**
   * Logitech's numeric device type, as the client resolves it from the kind of device a person chooses and the questions
   * it asks of that kind: 1 a television, 2 a VCR, 4 a DVD player, 5 a stereo receiver, and the rest as the catalogue
   * numbers them, `CatalogueDevice.deviceType`.
   */
  readonly type: number;
  readonly power: LearnedPower;
  /** Absent for a device with no inputs to change, and only given for a kind of device the client asks inputs of. */
  readonly inputs?: LearnedInputs;
  /** Every command by its name, each the code a learn caught, its source `learned`. */
  readonly commands: Readonly<Record<string, RecipeLearnedCode>>;
}
```

**A device made of learned commands, as a person describes it**: what the remote calls it, its maker and model as the
person gives them, its kind as Logitech's numeric device type, how it is switched and how its inputs are changed, and
its commands, each name with the code a learn caught, `recipe.codeOfCapture`. Every command the client asks for first,
[`commandsToTeach`](#recipecommandstoteach), is among them.

Uses [`recipe.LearnedPower`](#recipelearnedpower), [`recipe.LearnedInputs`](#recipelearnedinputs), [`RecipeLearnedCode`](config.md#recipelearnedcode).

### `recipe.learnedDevice`

```ts
function learnedDevice(device: LearnedDevice): NewDevice
```

**A device made of learned commands, as `recipe.addDevice` takes it**: its definition, a record of the maker, model,
kind, power, inputs and delays and no command of a codeset, its source `learned`, and its commands, each a code of the
document's own. The module's header says what the record holds and why. `recipe.addDevice` refuses it where any device
is refused: over the model's device count or under a name another device has.

Throws [`RecipeError`](config.md#recipeerror), naming what is wrong, for a maker, model or command name that is empty, a type that is not a
whole number from 1, a way of switching or of changing inputs the client does not offer, inputs for a kind of device
the client asks none of or with no name, an empty name or one given twice, a command the client asks for first that
has no code, and a code that is not held as pulses with the source `learned`, since a device of learned commands holds
nothing else and a source is never guessed.

Uses [`recipe.LearnedDevice`](#recipelearneddevice-type), [`recipe.NewDevice`](#recipenewdevice).

### `recipe.LearnedInputs`

```ts
interface LearnedInputs {
  readonly way:
    | 'discrete'
    | 'stepped';
  readonly names: readonly string[];
}
```

**How a learned device's inputs are changed**, as the client asks it, with the inputs' names in the order the person
gives them: `discrete`, a button of the original remote reaches each input; `stepped`, one button steps from each input
to the next. The client's third answer, an on screen menu, is not offered here, the module's header says why.

### `recipe.LearnedPower`

```ts
type LearnedPower =
  | 'toggle'
  | 'discrete'
  | 'none';
```

**How a learned device is switched on and off**, as the client asks it: `toggle`, one button of the original remote
switches it both ways; `discrete`, one button switches it on and another off; `none`, the remote does not switch it,
the client's answer "The remote doesn't turn the device on or off".

### `recipe.MemberChanges`

```ts
type MemberChanges<T> = { readonly [K in keyof T]?: T[K] | 'default' };
```

A person's change to a record stated member by member: each member given a value of its own, or `'default'` to drop
the person's value for that member and keep the catalogue's; a member left out is left as it is.

### `recipe.Movable`

```ts
type Movable =
  | { readonly device: DeviceId }
  | { readonly activity: ActivityId }
  | { readonly activity: ActivityId; readonly device: DeviceId };
```

What [`move`](#recipemove) puts at another position: a device in the device list, an activity in the activity menu, or a
device within one activity's list.

Uses [`recipe.DeviceId`](#recipedeviceid), [`recipe.ActivityId`](#recipeactivityid).

### `recipe.NewActivity`

```ts
interface NewActivity {
  readonly name: string;
  /**
   * What kind of activity it is, one of `ACTIVITY_TYPES`, Logitech's list, the same for every model: `WatchTV`,
   * `ListenToMusic`, `Custom` for an activity that is none of the others. A word outside the list is refused by the
   * change, `invalid`.
   */
  readonly type: string;
  readonly devices: readonly ActivityDeviceChoice[];
}
```

An activity as it is added: its name, its type, and its devices with their roles.

Uses [`recipe.ActivityDeviceChoice`](#recipeactivitydevicechoice).

### `recipe.NewDevice`

```ts
interface NewDevice {
  readonly name: string;
  readonly device: CarriedDevice;
  /**
   * Commands the document adds to the device as it is added, each by its name with a code of its own, as
   * `setDeviceCommand` would add them one by one: a device made of learned commands brings every command this way, since
   * its definition holds none. Absent for a device whose commands are all its definition's.
   */
  readonly commands?: Readonly<Record<string, CommandCode>>;
}
```

A device as it is added: what the remote calls it and the definition a search fetched for it, or one built
from learned commands, [`learnedDevice`](#recipelearneddevice).

Uses [`CarriedDevice`](config.md#carrieddevice), [`recipe.CommandCode`](#recipecommandcode).

### `recipe.NewSequence`

```ts
interface NewSequence {
  readonly name: string;
  readonly steps: readonly SequenceStep[];
}
```

A sequence as it is added: its name and its steps. **A sequence is its activity's**: it is added to one
activity, its steps send to devices of the document, and a key, a screen entry or an extra step of the same activity
runs it, by its id. A step to a device the activity does not use is listed by [`check`](#recipecheck) where the model's family
refuses it, `stepsOutsideTheActivity`.

Uses [`recipe.SequenceStep`](#recipesequencestep).

### `recipe.Removable`

```ts
type Removable = { readonly device: DeviceId } | { readonly activity: ActivityId } | { readonly sequence: SequenceId };
```

What [`remove`](#reciperemove) takes away.

Uses [`recipe.DeviceId`](#recipedeviceid), [`recipe.ActivityId`](#recipeactivityid), [`recipe.SequenceId`](#recipesequenceid).

### `recipe.ScreenItem`

```ts
type ScreenItem =
  | {
    readonly label?: string;
    readonly icon?: string;
    readonly blank?: true;
    readonly circle?: string | false;
    readonly device: DeviceId;
    readonly command: string;
  }
  | { readonly label?: string; readonly sequence: SequenceId }
  | { readonly subscreen: string }
  /**
   * On an activity's screen or one of its subscreens, a channel tuned through a device, its digits as text, drawn under
   * `label` or the channel itself, `RecipeChannelEntry`.
   */
  | { readonly label?: string; readonly device: DeviceId; readonly channel: string };
```

One item of an owner's screen, in the order a person put them; the toolkit pages them by the model's screen. A label
left out is the command's or the sequence's own. An item with `subscreen` opens one of the owner's subscreens by its
name, [`addSubscreen`](#recipeaddsubscreen), whose first entry goes back to the screen the item sits on.

**A command's item shows a text, an icon or nothing, and a circle may stand behind it**, as
[`RecipeScreenCommand`](config.md#recipescreencommand) states them: `label` the text, `icon` an icon by its name in Material Design Icons, `blank`
nothing, one of the three; `circle` a colour key's colour by its name or a `#rrggbb`, and `false` for none. Each left
out is its default, [`screenEntryLook`](config.md#screenentrylook).

Uses [`recipe.DeviceId`](#recipedeviceid), [`recipe.SequenceId`](#recipesequenceid).

### `recipe.SequenceStep`

```ts
type SequenceStep = { readonly device: DeviceId; readonly command: string } | { readonly pause: number };
```

One step of a sequence: a device's command by its name, or a pause in tenths of a second.

Uses [`recipe.DeviceId`](#recipedeviceid).

## What a question answers

### `recipe.ActivitySummary`

```ts
interface ActivitySummary {
  readonly id: ActivityId;
  readonly name: string;
  readonly type: string;
  readonly devices: readonly ActivityDeviceChoice[];
  /** False where a person switched it off: a build and a sync leave it out, and say so. */
  readonly enabled: boolean;
  /**
   * **Why a build and a sync leave it out**, absent where it takes part: `switched-off`, as `enabled` says,
   * or `no-device`, since it uses none. The same answer a build gives in `Built.leftOut`, asked without building, so an
   * application can show it beside the activity before a sync.
   */
  readonly leftOut?: LeftOutReason;
  /**
   * Why it needs attention, each reason as the document records it, `Attention`; empty where it needs none. An
   * activity needing attention is still built and synced: it is never invalid.
   */
  readonly attention: readonly Attention[];
}
```

An activity as a list shows it.

Uses [`recipe.ActivityId`](#recipeactivityid), [`recipe.ActivityDeviceChoice`](#recipeactivitydevicechoice), [`LeftOutReason`](config.md#leftoutreason), [`recipe.Attention`](#recipeattention).

### `recipe.Attention`

```ts
type Attention = RecipeAttention;
```

One reason an activity needs attention, as the document records it, [`RecipeAttention`](config-types.md#recipeattention): what
happened, `device-removed` or `marked`; the device by the name it had, since one removed has no id left; every press
of the activity whose answer the removal changed, with what it did and does, where the keys are known; and a sentence
in English. **Data an application words itself**: the sentence is there for one that does not.

Uses [`RecipeAttention`](config-types.md#recipeattention).

### `recipe.AttentionKey`

```ts
type AttentionKey = RecipeAttentionKey;
```

One press of an activity's key whose answer a change made otherwise, [`RecipeAttentionKey`](config-types.md#recipeattentionkey): the key, the press, what it
did, `was`, and what it does, `now`, each a device's command by the device's name, a sequence by its name, or nothing.
By name and not by id, as the record it is: the device it sent to may be gone.

Uses [`RecipeAttentionKey`](config-types.md#recipeattentionkey).

### `recipe.CheckSources`

```ts
interface CheckSources extends QuestionSources {
  readonly record?: boolean;
  /**
   * The sources to build the document with, as `buildFromRecipe` takes them. Given, and where nothing else is listed as
   * an error, the check builds the document once to judge its size, and lists a configuration its remote has no room
   * for over the limit, in the words the build refuses it with, `outgrownRoom`. Left out, the check builds nothing and
   * the size is not judged, since only a build says how large a configuration is: a build takes seconds where the
   * rest of the check takes a fraction of one.
   */
  readonly build?: BuildSources;
}
```

What the check is given beside the document: the question's sources, and whether the build it stands for carries
our record, as [`BuildSources.record`](config.md#buildsources) says it, true where not given. So a check judges the document by
the same build it is about to be handed to: a record too large to carry, and a record on a model none of whose
firmware builds is read for one, are said only where the build would write a record.

Uses [`recipe.QuestionSources`](#recipequestionsources), [`BuildSources`](config.md#buildsources).

### `recipe.CommandSummary`

```ts
interface CommandSummary {
  readonly name: string;
  readonly changed: boolean;
  readonly learned: boolean;
  readonly removed: boolean;
}
```

One command of a device: its name, whether a person changed its code or learned it, and whether a person took it
away. A command taken away is still listed, so an application can offer it back, [`setDeviceCommand`](#recipesetdevicecommand) with
`'original'`; nothing else in the document offers or sends it.

### `recipe.CommandTuningAnswer`

```ts
interface CommandTuningAnswer {
  readonly copies?: SettingAnswer<number>;
  readonly holdMs?: SettingAnswer<number>;
  readonly heldDelayMs?: SettingAnswer<number>;
  readonly heldPaceMs?: SettingAnswer<number>;
  readonly leadInMs?: SettingAnswer<number>;
}
```

How one command is sent where a person tuned it, `RecipeDevice.commands[name].sending`: how many times a press sends
the code, how long one press holds it, how long a held key waits before it repeats, how fast it then repeats, and
the silence before the first block, each the person's. **Only what the
document states is answered**: what a command does untuned is in its code, which only a build turns into blocks, so
a member not stated is left out rather than given a value no build has made.

Uses [`recipe.SettingAnswer`](#recipesettinganswer).

### `recipe.DeviceSettingsAnswer`

```ts
interface DeviceSettingsAnswer {
  readonly pressMinRepeats: SettingAnswer<number>;
  readonly interKeyDelay: SettingAnswer<number>;
  readonly interDeviceDelay: SettingAnswer<number>;
  readonly powerOnDelay?: SettingAnswer<number>;
  readonly inputDelay: SettingAnswer<number>;
}
```

How a device's commands are sent, member by member in the catalogue's own terms, [`DeviceTiming`](config.md#devicetiming) in
[`catalogue/driving.ts`](../../../packages/config/src/catalogue/driving.ts): how many times one press sends the code, the pause after a command before the next one to
the same device and before one to another device, the wait after the device is switched on, and the wait after an
input is changed, each in milliseconds. A member a person states in [`RecipeDevice.timing`](config.md#recipedevice) is theirs and stands over
the catalogue's; every other is the catalogue's.

**Why these five and not every member of [`DeviceTiming`](config.md#devicetiming).** They are the members a device's settings carry on every
family whose build sends by them, the Harmony Touch's device record among them, `TIMING_READ_BY_DOCUMENTS` in [`recipe.ts`](../../../packages/config/src/recipe/recipe.ts). The other four
are left out rather than answered: which of the two repeat counts wins, `pressMinRepeats` or `minRepeats`, is not
read; and the delay while a key is held, the connected app's delay and the optimisation flag are sent by no build of
ours, so an answer would show a setting with no effect. **The wait after power on is absent** where neither the
catalogue nor the document states one, 8184 of the catalogue's records, since what a remote then waits is its
family's and not knowable from the two.

Uses [`recipe.SettingAnswer`](#recipesettinganswer).

### `recipe.DeviceSummary`

```ts
interface DeviceSummary {
  readonly id: DeviceId;
  readonly name: string;
  /**
   * Its catalogue entry, `<manufacturer>/<file>`, as the catalogue names it: a second definition of one catalogue device
   * carried under a number of its own, `RecipeDevice.device`, is that catalogue device here.
   */
  readonly entry: string;
  readonly manufacturer?: string;
  readonly model?: string;
  readonly type?: string;
  /**
   * Whether the device is made of commands learned off its original remote, its definition's source `learned`,
   * `learnedDevice`, or any of its commands was learned off its original remote; a code a takeover kept from a
   * configuration is not one, `CODE_FROM_A_CONFIGURATION`, though it too is held as pulses. For a device made of
   * learned commands, `manufacturer` and `model` are the ones the person gave, since its entry, `learned/<n>`, is a
   * place name.
   */
  readonly learned: boolean;
  /**
   * Where its definition came from, as the document records it, `RecipeDefinition.source`: the name of the source it
   * was fetched from, `archive` for `archiveSourceAt`'s results, Logitech's own device definitions. Information that
   * limits nothing. Absent where the document does not say: a device carrying no definition, or one carried before the
   * document recorded where definitions came from.
   */
  readonly source?: string;
}
```

A device as a list shows it.

Uses [`recipe.DeviceId`](#recipedeviceid).

### `recipe.KeyAnswer`

```ts
interface KeyAnswer {
  readonly owner: Owner;
  readonly key: string;
  readonly surface: KeySurface;
  readonly presses: readonly PressAnswer[];
  readonly why?: string;
}
```

One key of an owner as the remote will have it, before anything is built: the owner, the key and where it is,
one entry per press the model has for that key, and, where a person cannot choose what it does, why.

**A key the owner's map does not bind has no presses**: the configuration binds it outside every map, or the model's
maps bind it for the other kind of owner only, so nothing here can say what it does, and `why` says which. A key the
owner's map binds and whose choice is not built has its presses as the build gives them, and `why` as well. **So has
none a key the owner's map binds to something no press states**, a Harmony 300's or 350's power key, which switches
the device's power, and a favourite key there holding a channel: `why` says what it does.

**Not answered: whether a key repeats while held.** Repeating is a property of the command's code, its held part, and
not of the key, [`reference/how-a-harmony-works.md`](../../how-a-harmony-works.md), and how a code's held part is sent is decided when a build
writes it; nothing in the document or the catalogue's statement of a device says it.

Uses [`recipe.Owner`](#recipeowner), [`recipe.KeySurface`](#recipekeysurface), [`recipe.PressAnswer`](#recipepressanswer).

### `recipe.KeyBinder`

```ts
type KeyBinder = MapBinder;
```

Whose map can bind a key, [`MapBinder`](config-types.md#mapbinder): a device's own, an activity's, both, or `remote`, neither, where the
configuration binds the key outside every map and a person's choice there is not built.

Uses [`MapBinder`](config-types.md#mapbinder).

### `recipe.KeyPlaceSummary`

```ts
interface KeyPlaceSummary {
  readonly key: string;
  readonly surface: KeySurface;
  readonly presses: readonly RecipePress[];
  readonly boundBy: KeyBinder;
  readonly built: boolean;
  readonly why?: string;
}
```

One key of a document's model as [`keyNames`](#recipekeynames) answers it: Logitech's word for it, where it is, the presses it has
on this model, the short press first, whose map binds it, whether a person's choice on it is built, and why not
where it is not. The places are the model's family's, [`FamilyMaps.places`](config-types.md#familymaps), the ones its build binds by.

Uses [`recipe.KeySurface`](#recipekeysurface), [`RecipePress`](config.md#recipepress), [`recipe.KeyBinder`](#recipekeybinder).

### `recipe.KeySurface`

```ts
type KeySurface = MapSurface;
```

Where a key is on the remote, the maps' word for it, [`MapSurface`](config-types.md#mapsurface): the keypad, the number pad a screen draws, a
gesture on a touch surface, or a touch key beside a screen.

Uses [`MapSurface`](config-types.md#mapsurface).

### `recipe.PressAnswer`

```ts
type PressAnswer =
  | PressCommon & { readonly action: { readonly device: DeviceId; readonly command: string }; readonly sending: SendingAnswer }
  | PressCommon & { readonly action: { readonly sequence: string }; readonly sequence: SequenceAnswer }
  | PressCommon & { readonly action: { readonly nothing: true } };
```

One press of a key and what it does: a device's command, with how it is sent; one of the activity's sequences,
by its name, with its steps; or nothing, where the place is unbound or a person chose nothing.

Uses [`PressCommon`](config-types.md#presscommon), [`recipe.DeviceId`](#recipedeviceid), [`recipe.SendingAnswer`](#recipesendinganswer), [`recipe.SequenceAnswer`](#recipesequenceanswer).

### `recipe.QuestionSources`

```ts
interface QuestionSources {
  readonly archive?: CatalogueSource;
}
```

What the questions about keys and screens are given beside the document: an archive serving the definitions of
the devices the document carries none of. A definition the document carries is served first, `carriedCatalogue`, so a
document that carries every device's definition needs nothing here.

Uses [`CatalogueSource`](config.md#cataloguesource).

### `recipe.RemoteSettingAnswer`

```ts
interface RemoteSettingAnswer {
  readonly name: string;
  /** Absent for a colour the document does not state: the build then draws what it draws on its own. */
  readonly value?: boolean | number | string;
  readonly isDefault: boolean;
  /** Absent for a colour, which has no default that is a colour. */
  readonly default?: boolean | number;
  readonly takes: SettingKind;
  readonly label: string;
  readonly unit: SettingUnit;
  /** Absent where the reference states the setting's unit and meaning whole. */
  readonly notKnown?: string;
}
```

One of the remote's own settings as the remote will have it, before anything is built: its name as the family
gives it, its value, whether that is the default, what the default is, and the kind of value it takes, the choices of
a yes or no setting or the range of a number.

**How an interface shows it**, as the model's family states it: `label`, a short name in plain English, `unit`, what
the value counts in or what each value means, and `notKnown`, where the reference leaves part of the setting open, a
sentence saying what, so an application decides whether a person sees it rather than being told a guess. The `name`
is the key a document states the setting by and is not meant to be shown.

**The value is the document's where it states one**, as what the family takes it to mean, true or false or a number,
also where it is written as text; a value the family's build refuses is answered as the document states it, and
[`check`](#recipecheck) lists it. **A value equal to the default is still the person's**, `isDefault` false, since the document
states it and it stays when the family's default changes; [`setSetting`](#recipesetsetting) with `'default'` gives it back.

Uses [`recipe.SettingKind`](#recipesettingkind), [`recipe.SettingUnit`](#recipesettingunit).

### `recipe.ScreenAnswer`

```ts
interface ScreenAnswer {
  readonly owner: Owner;
  readonly items: readonly ScreenEntryAnswer[];
  readonly isDefault: boolean;
}
```

An owner's screen: its entries in order, each marked default or the person's, and whether the list as a whole
is the default. A person states a screen whole, so every entry has the list's mark; the list's own mark is what tells
a screen a person emptied from one the family leaves empty.

Uses [`recipe.Owner`](#recipeowner), [`recipe.ScreenEntryAnswer`](#recipescreenentryanswer).

### `recipe.ScreenEntryAnswer`

```ts
type ScreenEntryAnswer =
  /**
   * A device's command, labelled with its own name where no label is given, with what it shows and what stands behind
   * it where the document states them.
   */
  | {
    readonly device: DeviceId;
    readonly command: string;
    readonly label?: string;
    readonly icon?: string;
    readonly blank?: true;
    readonly circle?: string | false;
    readonly isDefault: boolean;
  }
  /** One of the activity's sequences, by its name, with its id where it has one. */
  | { readonly sequence: string; readonly id?: SequenceId; readonly label?: string; readonly isDefault: boolean }
  /** An entry the remote acts on itself and that sends nothing, such as one opening the number pad, by the family's name for it. */
  | { readonly label: string; readonly client: string; readonly isDefault: boolean }
  /** An entry opening one of the owner's subscreens, by the subscreen's name, which is the label it draws. */
  | { readonly subscreen: string; readonly label: string; readonly isDefault: boolean }
  /** A channel tuned through a device, with the label it draws where it states one, `RecipeChannelEntry`. */
  | { readonly device: DeviceId; readonly channel: string; readonly label?: string; readonly isDefault: boolean };
```

An entry of an owner's screen, in order, as the remote will have it.

Uses [`recipe.DeviceId`](#recipedeviceid), [`recipe.SequenceId`](#recipesequenceid).

### `recipe.SendingAnswer`

```ts
interface SendingAnswer {
  readonly settings: DeviceSettingsAnswer;
  readonly command?: CommandTuningAnswer;
}
```

How a press's command is sent: the target device's settings, and beside them the tuning of that one command
where the document states one. The settings are the device's and stored on it alone, so two keys that send one
device's commands answer the same settings, and a change to them changes both.

Uses [`recipe.DeviceSettingsAnswer`](#recipedevicesettingsanswer), [`recipe.CommandTuningAnswer`](#recipecommandtuninganswer).

### `recipe.SequenceAnswer`

```ts
interface SequenceAnswer {
  readonly id?: SequenceId;
  readonly name: string;
  readonly steps: readonly SequenceStepAnswer[];
}
```

A sequence a press runs: its name in its activity, the id the document gives it where it has one (a document written
by hand may give none), and its steps in order.

Uses [`recipe.SequenceId`](#recipesequenceid), [`recipe.SequenceStepAnswer`](#recipesequencestepanswer).

### `recipe.SequenceStepAnswer`

```ts
type SequenceStepAnswer = SequenceStep;
```

One step of a sequence as a question answers it: a device's command, or a pause in tenths of a second.

Uses [`recipe.SequenceStep`](#recipesequencestep).

### `recipe.SequenceSummary`

```ts
interface SequenceSummary {
  readonly id: SequenceId;
  readonly activity: ActivityId;
  readonly name: string;
  readonly steps: readonly SequenceStep[];
}
```

A sequence as a list shows it, with the activity it belongs to.

Uses [`recipe.SequenceId`](#recipesequenceid), [`recipe.ActivityId`](#recipeactivityid), [`recipe.SequenceStep`](#recipesequencestep).

### `recipe.SettingAnswer`

```ts
interface SettingAnswer<T> {
  readonly value: T;
  readonly isDefault: boolean;
}
```

One setting a command is sent with: its value, and whether that is the default, the catalogue's statement of
the device, or the person's, the document's own.

**What the document says, not what a build honours.** A value the document states is answered as the person's on
every model, also where the model's build does not read that field yet and refuses a document stating it, as every
build of a Harmony One does a stated delay between devices. Whether this model's build
reads a stated field is what [`check`](#recipecheck) lists, a problem at the device saying the field is not built; an application
shows both, the person's value here and the problem there.

### `recipe.SettingKind`

```ts
type SettingKind =
  | { readonly kind: 'yes or no'; readonly choices: readonly [true, false] }
  | { readonly kind: 'whole number'; readonly min: number; readonly max: number }
  | { readonly kind: 'number'; readonly min: number; readonly max: number }
  | { readonly kind: 'colour' };
```

The kind of value a setting takes: yes or no, the two choices, a whole number from `min` to `max`, both ends
taken, any number in that range, or a colour. A document may state a yes or no row as true or false and a number
row as a number; how the family's build reads other forms of the same value, text among them, is the family's
`refusedValue`.

### `recipe.SettingUnit`

```ts
type SettingUnit =
  | { readonly kind: 'seconds' }
  | { readonly kind: 'percent' }
  | { readonly kind: 'on or off' }
  | { readonly kind: 'named values'; readonly names: readonly { readonly value: boolean | number; readonly name: string }[] }
  | { readonly kind: 'colour' }
  | { readonly kind: 'contrast ratio' };
```

**What a setting's value counts in, or what each value means**, so an interface can show "20 seconds" where the
kind of value alone, a whole number from 0 to 65535, says nothing a person can use:

* `seconds`: a time, the number of seconds;
* `percent`: a share of the most the remote gives, 100 the most and a lower value scaled in proportion;
* `on or off`: true is on, false is off, and the setting's label says what is switched;
* `named values`: each value the setting takes with the name a person knows it by, where on and off would not say
  which is which, a clock of 12 or 24 hours, or where a number stands for a level;
* `colour`: a colour written `#rrggbb`;
* `contrast ratio`: how much lighter one colour is than another, the first number of "4.5 to 1".

Kept apart from [`SettingKind`](#recipesettingkind), which is what the change and the build judge a value by: the unit is what the value
means to a person, and two settings of one kind, a glow time in seconds and a sensitivity level, mean different
things.
