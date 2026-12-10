# Plan 019: what a setup holds that the recipe does not

**Status: done.** Proposals 1, 2, 3 and 6 are built, as `todo.md` 4.5.1 to 4.5.4; proposals 4, 5 and 7 to 10
were decided on 22 November 2026, [decision 49](../decisions.md#d49), some otherwise than recommended here, and
what they leave to build is in `todo.md` 5.5, 7.5.1, 7.6 to 7.9, 9.6 and 9.7. Written 18 November 2026 for `todo.md` 4.5. [Decision 37](../decisions.md#d37) makes the recipe
the document an application holds for one remote and says what follows: "The recipe has to hold everything that
belongs to a setup, since whatever it lacks an application will keep in a model of its own, and the translation this
decision removes comes back." This plan goes through what a person can set on a Harmony One and on a Harmony Touch,
the two models of [plan 017](017-contracts-first.md)'s skeleton, and says for each where it lives in the recipe or
that it does not. It decides nothing that decision 37 does not already decide; the choices are open questions with a
recommendation.

## How it was gone through

The sources, in this order: what each model offers a person, `reference/remotes/harmony-one/features.md`,
`display.md` and `reference/remotes/harmony-touch/features.md`, `reference/how-a-harmony-works.md`; the recipe's types,
`packages/config/src/recipe/recipe.ts`, and their description field by field, `docs/recipe.md`; the toolkit,
`packages/config/src/recipe/toolkit.ts`, called on the reference documents of both models to see which changes are
taken and which answer not built; the two families' choices and settings, `families/harmony-one/choices.ts` and
`families/harmony-touch/settings.ts`; and what a build and a sync take beside the document, `BuildSources` in
`families/fromrecipe.ts` and the keepers in `packages/remote/src/sync.ts`.

"In the recipe" below means a field the reader takes and the toolkit's changes follow. Whether a model's build reads
the field is a separate question, answered per field by `VERSION_TWO` and `recipe.check`, and is not this plan's: a
field a build does not read yet is still the document's, and an application keeps nothing of its own for it.

## What a person sets, and where it lives

| what a person sets | Harmony One | Harmony Touch | where in the recipe |
|---|---|---|---|
| **Devices** | | | |
| which devices, in which order | yes | yes | `devices[]`, its order; `addDevice`, `move`, `remove` |
| a device's name | yes | yes | `devices[].name` |
| its catalogue entry and the definition fetched | yes | yes | `devices[].device`, `definition`, `protocols` |
| **where that definition came from**: the archive, Logitech's service, learned | yes | yes | **nowhere**: `addDevice` takes a `CarriedDevice` with its `source` and keeps `entry` and `definition` alone |
| kept on between activities | yes | yes | `devices[].poweredOnBetweenActivities` |
| how it is powered, always on, a power code held | yes | yes | `devices[].power` |
| its delays and repeat count | yes | yes | `devices[].timing` |
| **which inputs it has and how it changes them**, directly, through a menu, by cycling | yes | yes | **nowhere**: `setDevice` with `inputs` answers not built, R15; the inputs are the definition's |
| how a channel number is entered | yes | yes | `devices[].channelTuning` |
| a command's own code, fixed or learned, and how it is sent | yes | yes | `devices[].commands` |
| **a command of the definition taken away** | yes | yes | **nowhere**: `setDeviceCommand` with `removed` answers not built for a definition's command, R19 |
| what a key does in device mode | yes | yes | `devices[].keys` |
| a device's screen in device mode, its order and labels | yes | yes | `devices[].screen` |
| **a device's icon** on the One's device list | by type | no | `choices.deviceIcons`, one per device type and not per device; whether a person chooses one per device is not checked |
| **Activities** | | | |
| which activities, in the menu's order | yes | yes | `activities[]`, its order; `addActivity`, `move`, `remove` |
| name and type | yes | yes | `activities[].name`, `type` |
| its devices, each one's input and roles, in order | yes | yes | `activities[].devices` |
| the order it switches its devices on and off in | yes | yes | `activities[].powerOrder` |
| extra steps at its start and end: a command, a pause, a sequence, a channel | yes | yes | `activities[].start`, `end` |
| **a step's command held for a set time**, the step's duration | no | yes | **nowhere**: an activity's command step has no duration; a device's power and tuning steps have `holdMs` |
| what each key does, held and pressed twice included | yes | yes | `activities[].keys` |
| what its screen shows, with labels | yes | yes | `activities[].screen` |
| its sequences | yes | yes | `activities[].sequences` |
| the screen it opens on | no | yes | `activities[].opensOn` |
| whether it holds the favourite channels | yes | yes | `activities[].favourites` |
| switched off, and needing attention | ours | ours | `activities[].enabled`, `attention`, decision 44 |
| **its icon** | by type | not checked | **nowhere per activity**: `setActivity` with `icon` answers not built, R27; the One's look picks an icon per type, `choices.activityIcons` |
| **a key or a screen entry that starts another activity** | no | yes | **nowhere**: a key's action is a command, a sequence or nothing |
| **a hidden activity**, by a negative position | no | yes | **nowhere** |
| **the kind of help and the advanced help's delay fixing**, R44 and R51 | yes | not checked | **nowhere** |
| **Favourite channels** | | | |
| the channels per device, in order, as text | yes | yes | `favourites[]` on the One, whose build refuses them; **on the Touch nowhere**: its build refuses a document that states any, its favourites documents staying the remote's |
| **a favourite's name and picture** | yes | yes | **nowhere** |
| **Look and the remote's own settings** | | | |
| the look: letters, colours, icons | yes | no | `choices`, the family's; `setLook` answers not built, R42 |
| **a background or pictures of the person's own** | not checked | yes | **nowhere**: the Touch's `BackgroundImage` and `UserImages` rows answer not built, R42 |
| the screen light, the start assistant and the tour | yes | no | `choices.screenLightSeconds`, `startupAssistant`, `welcomeTour`: in the recipe, but in `choices` and not in `settings`, so `settings` and `setSetting` answer not built on a One |
| **screen sounds, screen sensitivity and the clock's form** on the One's Options | yes | no | **nowhere**; set on the remote, R47 |
| the clock's form, brightness, timeout, lock screen, edit lock, key light, motion sensor | no | yes | `settings`, the seven rows the Touch's family writes |
| **vibration, its effect, the activity press duration** | no | yes | the `settings` field could hold them, but `setSetting` answers not built for these three names, R47 |
| **the language of the screens** | English only | yes | **not in the recipe**: the One's builders write English; a Touch build takes the language from the account's `Context`, `BuildSources.account`, read off the remote |

**Outside the recipe today: thirteen of the 39 rows**, those whose last column says nowhere or not in the recipe. Two
more are in the recipe but not where the one shape puts them, the One's settings in `choices` and the Touch's three
setting rows the toolkit refuses, and one is not checked, a device's own icon. The ones an application would meet
first:

1. **The Touch's favourite channels**, with their names and pictures. A person adds, removes and orders them, and a
   Touch build refuses a document that states them; today they stay on the remote and in Logitech's account.
2. **A device's inputs**, which every activity with a device on an input depends on.
3. **Where a device's definition came from.** [Decision 11](../decisions.md#d11) asks every definition to carry its
   provenance, "a field that cannot be added in hindsight", and the toolkit drops it on the way in.
4. **Pictures of the person's own**: a background, a favourite's logo, an activity's icon. Nothing in the recipe holds
   a picture.
5. **The One's remote settings live in `choices`**, so an application asks `settings` on a Touch and reads `choices`
   on a One for the same kind of thing, against [decision 43](../decisions.md#d43)'s one shape.

## What an application keeps that is not the setup

Decision 37 places it around the document, not inside it: "which unit it is and where its backup lies". What the code
asks for today, and where it sits:

| what | why an application keeps it | where the code takes it |
|---|---|---|
| which unit the remote is: the identity block's two GUIDs, or the Touch's serial | every write is to that unit alone, R6 and R63 | `CompiledKeeper.records`, `DocumentKeeper.permittedUnit` |
| the backup, a whole read of the configuration region | a write is refused unless the remote holds exactly it, and it is what R59 puts back | `CompiledKeeper.region` |
| what was last written, the configuration or the Touch's set | so whatever happens during a write the caller holds what the remote was given; R8 compares with it | `keep` on both keepers |
| **the moment the last build was made at** | a sync run again after one that failed part way has to be given the same moment, or the write cannot recognise a block it left unfinished | `BuildSources.builtAt` |
| the Touch's account: its context, the favourites address | its documents carry these identifiers, and a Touch build refuses without them | `BuildSources.account`, read off the remote, never in a recipe |
| the addresses the Touch asks its documents at | the answerer answers at them | `DocumentKeeper.addresses` |
| the folder a Touch sync keeps its run in | the run's journal of content | `DocumentKeeper.folder` |
| the user's Logitech credentials, where they import | the import is theirs and optional, decision 11 | the service client's caller |

The device catalogue's local cache is the FHSDK's, [decision 41](../decisions.md#d41), and not an application's.
Nothing in the FHSDK states the shape of the record an application keeps per remote: each item above is a separate
argument of a separate call.

## Which models this was checked for

The Harmony One and the Harmony Touch, as above. **The others, from the code alone and not gone through as above**:
the Harmony 600, 650 and 700's family keeps the remote's settings, `GlowTime`, `TiltSensor` and `RemoteAssistant`, in
`choices.settings` and the activity keys per activity type in `choices.activityKeys`, the same placement as the One's;
the Harmony 300 and 350 state their device keys in `devices[].key`, and the 350's build reads `favourites[]`. The
Harmony 885, 785, 525, 515, Elite and Hub are not checked.

## Proposed changes

None is decided here. Each is an open question with a recommendation.

1. **Keep a definition's source in the document.** Recommendation: a field on `RecipeDefinition` saying where it came
   from, written by `addDevice` and `refreshDevice` from the `CarriedDevice` they are given, since decision 11 already
   asks for it and a document saved without it cannot get it back.
2. **A device's inputs as a person states them**, R15. Recommendation: a version 2 field beside `timing`, member by
   member over the definition's, so a definition fetched again replaces nothing a person chose, as decision 43 says
   for timing.
3. **A definition's command taken away**, R19. Recommendation: a mark in `devices[].commands` for that command, rather
   than editing the carried definition, for the same reason.
4. **The Touch's favourite channels in the document.** Open whether the document or the remote's own favourites
   documents are the record, since a Touch edits its favourites on the remote and sends them back. Recommendation: the
   document, with a name and a picture per channel, so an application keeps none, and a sync that reads them back,
   which [todo 2.5.3](../../todo.md) asks about, brings a remote's changes into it.
5. **Pictures.** Open whether the bytes sit in the document or beside it named by it. Recommendation: beside it, named
   by the document and kept with it, since a document goes through an undo history and across processes, where a
   picture of hundreds of kilobytes in every copy costs what plain data was chosen to avoid.
6. **The One's, and the 600, 650 and 700's, remote settings in `settings`.** Recommendation: move them out of
   `choices`, so `settings` and `setSetting` answer on every model with a build, and `choices` keeps the look alone.
7. **An activity's own icon**, R27, and **the kind of help**, R51. Recommendation: a field each when the build of a
   model reads them, not before, since neither has a family that builds it.
8. **The Touch's beyond Logitech items**: a step held for a set time, a key that starts an activity, a hidden
   activity. Recommendation: none until a requirement asks for them; they are written down so the list is complete.
9. **The language.** Open: the builders write English only, and a Touch takes its language from the account.
   Recommendation: leave it with the account until another language is built.
10. **A record per remote around the document.** Open whether the FHSDK states its shape: the unit's identity, the
    backup, what was last written, the moment it was built at, and on a Touch the account and its addresses.
    Recommendation: a type in the FHSDK and nothing stored by it, so FreeHarmony keeps one value per remote beside the
    document instead of eight loose ones, and a field the write path comes to need arrives as a change of that type.

## Found on the way

Not part of this audit, and recorded where the work is:

* A removal can leave a document its build refuses while the check lists nothing: on the Harmony 350 four of nine
  removals on its reference, and on the Harmony Touch the removal of its television, which leaves Watch TV opening on
  favourites another activity now holds. And favourite channels stated in a Harmony One's or a Touch's document pass
  the check and stop the build. `todo.md` 4.3.1 and the written status of R76 and R78.
* `docs/recipe.md` and the comment on `RecipeFavourites` say every build refuses a recipe stating favourite channels;
  the Harmony 350's build reads them, and its reference states five.
