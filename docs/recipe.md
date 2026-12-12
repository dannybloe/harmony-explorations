# The recipe

**Status: preliminary.** Written 12 October 2026 for `todo-compile-650.md` 10.7.4. The format a
configuration of ours is built from: what FreeHarmony is to produce from what a user configures, and
what the codec's `assembleSetup` reads. Its code is `packages/config/src/recipe/recipe.ts`, whose
`readRecipe` checks a recipe's shape and `recipeTarget` its model; the setup files in
`packages/remote/setups/` are recipes and are read as such by `packages/config/test/recipe/recipe.test.ts`.

Preliminary because one model has been built from it, the Harmony 650, and because it still needs a
donor: a Logitech compile every part comes from that no generator builds yet, which is an input of the
assembly and not of the recipe, since it goes at 11.1.1.

## What it holds and what it does not

**A recipe states a wish; the model's definition says whether it can be granted.** It names its model
and nothing of what the model can do: how many devices it holds, its screen and which family builds for
it are in `packages/base/src/models.ts`, documented per model in `reference/remotes/`. A recipe for a
model no family serves is refused when its target is looked up, and so is a device past the model's
count when the devices are composed.

Everything else a configuration depends on is in it: the devices, the activities, each activity's
working screen, every choice of ours, `FourSlotChoices` for a Harmony 600, 650 or 700 with the
family's defaults for what it does not state, and the remote's own settings. What stays fixed for now, and why, is on
that type.

**The text a person types may be written in any language written in Latin letters**, decision 49: a device's name,
an activity's, a screen entry's label and a sequence's name take accents and the other letters of those languages.
Where a model draws the text, the Harmony One, 600, 650 and 700, it is drawn in our letters, which hold printable
ASCII and 190 characters beyond it, `LETTERS_BEYOND_ASCII`, [the font table](../reference/config-format/screens.md#what-a-glyph-code-means-and-how-the-text-is-recovered):
every letter of Latin-1 and the 85 of Latin Extended-A our typeface holds, so a letter of Esperanto, Maltese or Welsh
that it lacks is listed by `check` and refused by the build, naming the letter. A build spells only the letters of
the texts its screens draw, `drawnLetters`, and at most 32 beyond ASCII: the devices' names, the names of the
activities that take part, the labels of a device's own pages (an entry's label or its command's name, or the
commands the catalogue's layout puts there where the document states no screen), and the labels and sequence names
of an activity's screen. A text no screen draws takes no code, so the description, a command no page shows and an
activity switched off can hold any number of letters. Where the drawn texts hold more than 32 the document is listed
and refused naming them, and so is one holding two drawn letters every font of the model's configuration draws
alike, E with a circumflex and with a caron on the Harmony 600, 650 and 700. The Harmony 300 and 350 draw no text and keep a name in their name tree
as written, and the Harmony Touch keeps it in its documents. The remote's fixed words are not the person's text: they
stay English, from the family's language file.

## The fields

JSON, one object. Every field below is checked by `readRecipe`, and a field not listed is refused, so a
misspelling is an error rather than a default.

| field | what it is |
|---|---|
| `version` | optional, the format's version, a whole number from 1; absent is 1, and one this does not read is refused. **Version 2**, decision 43, is one shape for every model: it adds the fields marked version 2 below and changes the meaning of none, so a document of version 1 reads and builds as before, but for a sequence: **a sequence is written by its commands and in no other form**, decision 51, one of the activity's own `sequences`, which is of version 2, so a document of version 1 states none. A field of version 2 in a document of version 1 is refused, as the reader of version 1 refused it. `recipe.create` and `recipe.open` write version 2 |
| `about` | optional prose, for a person |
| `id` | version 2, optional, the document's own id, decision 52: made by `recipe.create`, and so by a takeover, kept through every change, a new one for a document moved to another model and the target's for a copy into a document; `open` gives none to a document without one. No build reads it but into our record |
| `model.name` | Logitech's name, `Harmony 650`: "Harmony" and the model table's name |
| `model.skin` | optional, the skin; it has to agree with the name, and a name two skins share would need it (none does today) |
| `devices[]` | in the order the configuration numbers them |
| `devices[].id` | optional, the device's id in this document, which the toolkit gives it and addresses it by, `recipe/toolkit.ts`; kept through a rename, one id on two devices refused, and not read by any builder |
| `devices[].name` | what the remote calls the device, as its screens draw it |
| `devices[].device` | its catalogue entry, `<manufacturer>/<file>` in the archive of decision 15; a second definition of one catalogue device in the document is carried under the entry with a number after `#`, `LG/OLED65G26LA#2`, its record's codeset numbered alike, decision 58 |
| `devices[].poweredOnBetweenActivities` | optional, MyHarmony's keep this device on when switching activities. A takeover states it for a device some start switches on, no start switches off and a start leaves as it is, `keptOnBetween` |
| `devices[].key` | optional, the Harmony 300 and 350's device key: `place` as the family counts it, from 0, and `press`, `short` or `long`, short unless given; plan 014. A takeover states it, read off the device's infrared group, `Family.deviceKeyOf`, and reads the map the key selects as the device's own keys, `Family.deviceOwnKeys`; what a build would give each key cannot be asked for on that family, so a key is stated where the build would lay another command by name, `devices[].keys`, and a code kept is named by the command the family's map lays on its key, so the build lays it there again |
| `devices[].keys` | optional, **the device's own map, device mode's, whole**: every key the model has for it, each `key`, Logitech's word for the key (`VolumeMute`, `Info`, `Number0`), the name every model's drawing carries as `data-name` in `reference/silhouettes/`, `press`, `short`, `held` or, in version 2, `double`, short unless given, and `action`, one of `{device, command}`, `{sequence}` and `{nothing: true}`; one key and press stated twice is refused. **A key keeps what it was given until the person changes it**: `recipe.addDevice` writes the whole map worked out by the family's rules when the device is added, a build reads only the map, so a key not listed sends nothing, and a command taken away leaves its key at `{nothing: true}`; `recipe.resetKeys` works a map out again, and `setKey` with `'default'` does it for one press. The build of a compiled family turns the map into what its composers must change of the layout they make, `keysOverLayout`, so its bytes for a map as worked out are those of the layout. **A key is never named by its scan code**: a scan is a number inside one family's firmware, Mute is 9 on a Harmony One and another number on a Harmony 650, and a Harmony Touch has none, so a document moved between models would point at other keys; the family that builds for the model turns the word into its scan, `Family.recipeKeys`, and `recipe.keyNames` answers every key of a document's model, with the presses each has and whether a choice on it is built. A document written before this named its keys by `scan`, and is refused as a field no recipe has. **Built on the Harmony One**, for a short press sending a command or nothing, on the 37 keypad keys its maps bind, scan 13 named `Enter` by the family where the drawing gives that key no scan, **and on the Harmony 600, 650 and 700**, on the 41 keypad keys of the family's table, `families/harmony-600-650-700/recipekeys.ts`, **and on the Harmony 300 and 350**, a device's key alone, the activity having no map of its own, on the keys of the printing the model's skin states, `families/harmony-300-350/recipekeys.ts`: the 350's 48 heard keys and its DVR key, scan 16 by configurations, and the European Harmony 300's 44, so `Favorite5` is a 350 word, `Teletext` a 300 word and scan 2 is `Favorite5` on one and `Favorite3` on the other; a command of another device of the document runs that device's own send list for it, as a Logitech compile's television runs its receiver's volume, and a key a favourite channel of the same device is on is refused; every other compiled model's build refuses a recipe that states a key, and a held press, a double press and a sequence are refused everywhere, rather than building a file whose key does something else. A takeover states a key where a build would give another, and a key the remote leaves doing nothing as `{nothing: true}` where a build would bind it, `withDeviceKeys`; on the Harmony 300 and 350, where what a build gives a key cannot be asked, each key of the remote's map is held against the command the build lays there by name and stated where it differs, a key sending another device's code and the volume keys always, `withDeviceKeysStated` |
| `devices[].definition` | optional, the device carried: `record`, the archive's device file as it is, and `commands`, its codeset's commands as `name` and `keycode`; served before any archive, so a recipe that carries every device builds with none. `packages/config/bin/carry-codes.ts` fills it; plan 014. In version 2 also `source`, where the definition came from, the name of the source it was fetched from, `archive` for the infrared archive of Logitech's database, the origin of every code of the definition, information that limits nothing (decisions 11 and 58); `addDevice` and `refreshDevice` write it, and **absent means not known**, as in a document saved before it existed, never guessed. No build needs it, so no build refuses it. In version 2 also `release`, the release of the catalogue it was fetched at where the source states one, decision 58; no build reads it either |
| `devices[].timing` | version 2, optional, a person's timing in the catalogue's own member names, `DeviceTiming` in `catalogue/driving.ts`: `interKeyDelay`, `interDeviceDelay`, `holdInterDeviceDelay`, `powerOnDelay`, `inputDelay`, `connectedAppPowerOnDelay` in milliseconds, `pressMinRepeats` and `minRepeats`, and `isInterKeyDelayOptimized`; each delay and repeat count a whole number from 0, the flag true or false; each member given stands over the catalogue's, and it is kept apart from `definition` so a definition fetched again replaces nothing a person chose. R16 and R17: a compiled family's build reads the members it keeps a place for, `Family.buildsTiming`, the Harmony One's the power on delay (100 to 25500 ms), the delay between commands and the input delay (0 to 25500 ms) and `pressMinRepeats` (from 1), the Harmony 600, 650 and 700's those with the power on delay from 0 to 45000 ms and the delay between devices (0 to 2000 ms), and the Harmony 300 and 350's the power on delay, the delay between commands and `pressMinRepeats`, the delay between commands 100 ms on a device an activity puts on an input by its own codes; a delay is stored in tenths of a second, so one that is not a whole number of tenths, one past the range and an input delay below the key delay are listed by `check` and refused by the build in the same words, and so is a delay a device with no power to switch keeps no place for, `TimingRange.withoutPower`: the power on delay on the Harmony One, 300 and 350, where nothing runs such a device's on list, and the delay between commands on every compiled family where none of the codes its inputs or states send waits it; a member a model's family keeps no place for is not built. A takeover states the delays the compile holds where they differ from what the build would give, the repeat count not, and never one the check would refuse: a member whose statement the build of the whole document refuses is left unstated, `timingHeldToBuild`, `packages/config/test/families/devicetiming.test.ts` |
| `devices[].power` | version 2, optional, the catalogue's power members, `DevicePower`, `type` and the step lists `on`, `off`, `toggle` and `onReset`, each given standing over the catalogue's, and `alwaysOn`, a device never switched off; kept on between activities stays `poweredOnBetweenActivities`. An empty step list is kept, since it says the device is switched by nothing where leaving it out keeps the catalogue's. **A device with no power**, `type: 'none'` or none stated, is built with no power variable and no power steps, as Logitech's compiles hold a device no activity switches on or off: on the Harmony One no variable but its input's, on the 600, 650 and 700 its delays kept, and refused on the Harmony 300 and 350, where a device without power steps is not measured; a takeover states it for a device no start switches. **The Harmony One's and the Harmony 600, 650 and 700's builds read every member but `alwaysOn`**, R14, each standing over the catalogue's, `powerOver`, so a stated type, on, off or toggle switches the device as stated: a takeover states the type and steps the configuration switches a chosen catalogue device with wherever they differ from the catalogue's, `power-not-stated` where it cannot. Where the steps are stated, each power command's pad and an activity's entry naming it send the command alone, as Logitech's compiles do, and not the whole action, `padPower`; where they are not, a pad runs the catalogue's action only where that action is the pad's command alone, so the PowerToggle pad of a player switched off by Play and then PowerToggle toggles, `commandList`. Every other build refuses them as not built |
| `devices[].channelTuning` | version 2, optional, how a channel number is entered, in the catalogue's shape, `DeviceChannelTuning`: `fixedDigits` from 1 and the step lists `start`, `finish`, `greaterTen` and `greaterHundred`, member by member as `timing` is: a member stated stands over the catalogue's and a member left out keeps the catalogue's, an empty list kept for the reason `power` gives |
| `devices[].inputs` | version 2, optional, R15, a person's inputs in the catalogue's shape, `DeviceInputs`: `type`, `list`, each `{ name, commands, ports? }` with `commands` the steps that reach the input, and the step lists `next`, `previous`, `start` and `finish`, plus `canSkip`; member by member as `timing` is, `list` stated whole, an empty list for a device with no input to choose, and one name twice refused. An activity's `input` is held to the list the person's and the definition's give together. **The Harmony One's and the Harmony 600, 650 and 700's builds read it**, over the catalogue's, `inputsOver`, and refuse a shape no compile shows as the catalogue's would be; an empty list builds the device with no input variable, the catalogue's ways of moving between inputs unread, `inputPlan`. A takeover states the inputs a chosen catalogue device is moved by wherever the catalogue's plan moves it otherwise than the configuration does, an empty list where the configuration keeps no variable for it, each input named by the catalogue input reached by the same steps, with the states it sets where the catalogue lacks one or moves it otherwise, `devices[].states`, and `inputs-not-stated` where it cannot, a connected app's wait among them. Every other build refuses it as not built |
| `devices[].states` | version 2, optional, R15, decision 55, the states a device keeps, which an input or a step sets, such as which picture source a television is on, by state name, each in the catalogue's shape, `DeviceState`: `values`, at least one, each `{ name, select? }` with a name given once and `select` the ways that reach it, each `{ setType, steps }`, set type 1 sent on every write and 2 only where the device is not on the value already; the step lists `next`, `previous`, `start` and `finish`; and `valueDelay` in milliseconds. **Each state is stated whole** and stands in place of the definition's state of that name, no value merged, `statesOver`; a state not named is the definition's. Kept apart from `definition`, so a definition fetched again replaces none of it. **The Harmony One's and the Harmony 600, 650 and 700's builds read it** with the inputs, the input plan composing the states they set, `inputPlan`, and refusing a shape no compile shows as for the catalogue's; every other build refuses it as not built, the Harmony Touch's among them, whose documents carry the definition's states. `check` lists a step of an input or a state that sets a value no state of the device offers, `unknown-state`, where the document states the device's inputs or states. A takeover states a state whole where the chosen catalogue device lacks one the configuration moves through or moves it otherwise, its values by the catalogue's names where it declares as many and by their numbers otherwise, and nothing where the catalogue agrees |
| `...steps[]` of power and tuning | the catalogue's steps as the codec reads them, `DriveStep`: `{kind: 'send', command, holdMs?}`, `{kind: 'hold', command}`, `{kind: 'wait', ms}` or `{kind: 'state', state, value}`, a command always by its name |
| `devices[].screen[]` | version 2, optional, the device's screen list in device mode, stated whole, an empty list for none: each `{ device, command, label?, icon?, blank?, circle? }`, where `device` may be any device of the document, as device mode sends to any, and the last three are an entry's look, the row `...screen[]` look below; absent is what the family derives. Built on the Harmony Touch, and on the Harmony One and the Harmony 600, 650 and 700 for the device's own commands, `Family.buildsDeviceScreens`: the entries in their order on the device's pages, each drawn under its `label` or the command's name, in place of the catalogue's layout, while its keys keep theirs; an entry sending another device's command is built on the Touch alone and refused as not built elsewhere, R35, and so is the whole screen on the Harmony 300 and 350. An activity's screen entry naming one of the device's commands runs the device's own entry for it, under the label stated here. A takeover states the screen where a build would give another, `withDeviceScreen` |
| `devices[].subscreens[]` | version 2, optional, R36, the device's subscreens: each `{ name, screen, colour? }`, a name of its own among them, which the entry opening it draws, and its entries in order as `devices[].screen[]` states them, a command of the device. An entry `{ subscreen }` on the device's screen or on another of its subscreens opens one by its name; one naming a subscreen the device lacks, two of one name and a name with nothing in it are refused by the reader. **Each subscreen is opened by exactly one entry** reached from the device's screen, so it has one way back: one nothing opens, one opened twice and one opened only from within itself are listed by the check and refused by the build, `subscreenRefusals`. Built on the Harmony 600, 650, 665 and 700, `Family.buildsSubscreens`, as Logitech's favourites page is compiled: a screen of its own, entered from its entry, titled with the subscreen's own name, its entries four to a page as on any page, with the device's keys; **and left from the key under the screen**, where the device's own pages say "Back", which on every page of the subscreen draws `<` and the name of the screen it goes back to, "< Denon" where that is the device's screen and "< Inputs" where it is the subscreen Inputs, decided at the 650 bench on 28 November 2026. The white patch behind that word is the bar every page draws while the word fits it and is widened up to two pixels a side where it does not, short of the sending mark. A name too wide for the title or the bottom line is cut short with `..` and reported among the build's cut names, as `subscreen-title` or `subscreen-way-back`. Built on the Harmony One as Logitech's favourites page on the One is compiled: a screen of its own entered from a touch of its entry and left from the left key below the screen, which draws `<` and the name of the screen above with no space between them, "<Denon" and "<Inputs", for the room on that key's line, decided at the One bench on 28 November 2026, cut short with `..` after the mark where wider than the 72 pixels a pad's line holds, titled with the subscreen's own name and cut and reported as on the other models, with the device's keys and "Devices" still on the right key. Refused as not built on the Harmony Touch, R36, and with the screen on the Harmony 300 and 350. **Each subscreen is drawn in a colour of its own on the Harmony 600, 650, 665 and 700**, `Family.buildsSubscreenColours`: `colour`, written `#rrggbb`, where the document states one, and where it states none a shade of the screen it opens from, a step in brightness alone so it reads apart to an eye that tells no red from green: each channel times 0.6, and lighter instead, each channel 0.3 of the way to white, where the screen above is already so dark that darker would hardly show, `subscreenShade`. On the default colours the Denon's red rgb(181 32 57) gives Inputs rgb(107 20 33) and Tuner inside it rgb(66 12 16); the shades follow the state colours a document chooses, and a colour stated stays as stated. A colour that is no `#rrggbb` is refused by the reader, one too light for the white text the screens draw on it, under 4.5 to 1, is listed by the check and refused by the build in the same words, and a colour stated on the Harmony One, whose screens all draw one black fill under the pad, is refused as not built, R36. Each colour costs the configuration a whole screen picture, its corner patch, a corner program and the letters blended for it, about 53000 bytes, which three subscreen colours on the test setup measured at 159788 |
| `devices[].commands` | version 2, optional, a person's changes to single commands, by command name, never an empty name nor `__proto__`: `code`, `{ keycode, source? }` in the catalogue's notation, `source` where the code came from as a learned code states it, or a code held as pulses, `RecipeLearnedCode`: `learned`, the first run, and `periodNs`, the carrier's period in nanoseconds, a whole number from 1, and optionally `held`, the run repeated while a key is held, `release`, the run sent when it is let go, `toggled`, a second group of the same three runs a toggling code alternates with, and `source`, where the code came from, `configuration` for one a takeover kept from the configuration a remote stored, decisions 11 and 58. Every run one flat list of whole numbers, microseconds, a flash and a pause in turn starting with a flash, `[9000, 4500, 560, 560]`: a run that starts with a pause starts with 0, `[0, 50000, 9000, 4500]`, and two durations of one kind side by side, which a stored record can hold, have a 0 between them, `[560, 560, 0, 560]` a flash and two pauses; a 0 anywhere else, a run of no duration, and a negative, a fraction or anything but a number are refused, each with its place. Kept as stored and never joined. Built, each run its own block, on the Harmony One and the Harmony 600, 650 and 700 for any command, `Family.buildsLearnedCodes`; on the Harmony 300 and 350 only for a command a key binds, since their build stores only the commands its keys bind, a device kept on its own codes included, which a takeover names by the key each code sits on, `TakeoverKey.command`, the Input key of the device on the TV key by the input command the family lays there, and a code two keys send under each key's command, the one code twice; and on the Harmony Touch as the first run's raw text alone, decision 51. And `sending`, `copies` in the first block from 1, `holdMs`, `heldDelayMs`, `heldPaceMs` and `leadInMs` in milliseconds from 0; each value is built by the model's family where it states it, `Family.buildsSending`, all five on the Harmony One and the Harmony 600, 650 and 700, the count alone on the Harmony 300 and 350, and refused as not built elsewhere. Or `removed: true`, alone, R19: a command of the definition taken away, the definition left as it came, so a definition fetched again keeps it taken away; the device's commands, the keys a reset works out and its default screen among them, are the definition's without it, `removedCommands`, and a key that sent it does nothing. Built on the Harmony One and the Harmony 600, 650 and 700, `Family.buildsRemovedCommands`; refused as not built elsewhere. Upper bounds on copies and paces are the family's to set when it builds them |
| `devices[].copiedFrom` | version 2, optional, decision 58: the entry of a person's device library the device was copied from, `entry` its id and `version` the fingerprint of its content when copied, and `asCopied`, where the entry carried a layout of the device's own map, the fingerprint of the device as the copy laid it, absent where a replacement kept the arrangement the document made for the device's own map; written by `library.copyOnto`, `library.putOnShelf` and `library.replace`; read by no build and left out of our record's checksum, so it changes no byte a remote receives |
| `protocols` | optional, the protocol definitions the carried commands are written in, as the archive's protocol files hold them |
| `activities[]` | in the order the activity menu lists them |
| `activities[].keys` | optional, the same for the activity's map, whole: `recipe.addActivity` writes it worked out from the devices it is made with and their roles, and a device joining it later, or a role moving, changes no key until the person resets them. Not written on the Harmony 300 and 350, whose activity binds no key |
| `activities[].id` | optional, the activity's id in this document, as a device's |
| `activities[].name` | as the menu draws it |
| `activities[].type` | MyHarmony's type: `WatchTV`, `WatchDvd`, `ListenToMusic`, `Custom`; which activity key a type takes is a choice, `activityKeys` |
| `activities[].devices[]` | each device it uses: `device` by name, `input` by the catalogue's name for it, and `roles`, what it does in the activity, `Display`, `Volume`, `ChannelChanging`, `PlayMovie`, `PlayMedia`, `PlayGame`; no role is a pass through device. **A role is never required**, decision 44: it is the shortcut the activity's default key map is derived from, and an activity with a role no device has is still an activity. A takeover lists a device the activity's keys or screen alone send to, with no part to play, only where the device has no power to switch, as Logitech's compile lists it among the activity's devices, so its keys and the sequences sending to it are stated; a device with power is left out, since the build would switch it on |
| `activities[].screen[]` | optional, the working screen's items in order: `{ device, command }`, a command by the label the device's own screen draws it under, in version 2 with a `label` of its own, its look, the row `...screen[]` look, and the device one of the document's; or, in version 2, `{ sequence }`, one of the activity's own `sequences` by its name. A sequence item states its name and nothing else: its steps are the sequence's own, and an item stating steps where it sits is refused as a field no recipe has, in any version, decision 51. **Built on the Harmony One and the Harmony 600, 650 and 700 as the document names it**: each entry runs the command's own list and is drawn under its `label`, or the label the device's own screen states for the command, or the command's name, `activityEntryLabel`, whether or not the device's own screen shows the command, and where that screen draws one label for two commands the entry still runs the one named; the label of its own is read by those builds and the Touch's, `Family.buildsActivityScreenLabels`, and refused as not built on the Harmony 300 and 350, R34. On the 600, 650 and 700 a label an activity's corner cannot draw on two lines is refused, since it never cuts one |
| `activities[].subscreens[]` | version 2, optional, R36, the activity's subscreens, stated as a device's are, `devices[].subscreens[]`, each entry as `activities[].screen[]` states one: a command of any of the activity's devices or one of its sequences. Built on the Harmony 600, 650, 665 and 700 as a device's are, each in a colour of its own, a shade of the working screen's where none is stated, with the working screen's keys, the key under the screen going back to the activity's screen under "< " and its name, where the working screen says "Devices", rather than to the devices as on Logitech's favourites page; on the Harmony One as a device's are there, with the working screen's keys and "Devices" still on the right key below the screen, where the activity is built in our look, and refused where its screens are Logitech's own |
| `...screen[]` look | version 2, decision 53, on a command entry of a device's screen or an activity's: what it shows and what stands behind it, two separate things. **What it shows** is one of a text, `label` (or, left out, the label `activityEntryLabel` gives), an icon, `icon`, by its name in Material Design Icons as an activity's icon is named (decision 49), or nothing, `blank: true`; a text and an icon together, or either beside `blank`, is refused by `setScreen` and listed by the check as `invalid`, and an icon outside the set as `unknown-icon`. **What stands behind it** is `circle`: a colour key's name, `red`, `green`, `yellow` or `blue`, which the family shades as its screens draw that key, a colour written `#rrggbb`, or `false` for none. **Left out, each is its default**, `screenEntryLook`: a colour key (a command named `Red`, `Green`, `Yellow` or `Blue`, without regard to case) is its circle with its word on it, a symbol key (`Triangle`, `Circle`, `Cross`, `Square`) its symbol, `SCREEN_SYMBOL_KEYS`, with no word and no circle, every other entry its text. Built on the Harmony One, `Family.buildsScreenIcons` and `buildsScreenCircles`: an icon and a circle drawn into the pad's picture, a word on a circle in whichever of the pad's light ink and `OneChoices.darkInk` contrasts more with the circle (`inkOn`); on the Harmony 600, 650 and 700, which draw text only, and on the Harmony Touch, whose build does not draw either yet, an icon, `blank` or a circle other than `false` is listed by the check and refused by the build as not built, R34 and R35, and a default they cannot draw is not stated, so they draw the text. A takeover of a Harmony One states what Logitech's pictures show where a build would draw otherwise: a colour area and a symbol its reader recognises (`padlooks.ts`) as these members, `circle: false` on a colour key Logitech draws as a plain word, and a picture it does not recognise as a text |
| `activities[].opensOn` | version 2, optional, the screen the activity opens on, by the word the model's family names it by |
| `activities[].favourites` | version 2, optional, whether this activity shows the favourite channels of the device it changes channels with, decision 46; at most one activity says true, and the mark shows nothing while the activity has no device with the `ChannelChanging` role |
| `activities[].icon` | version 2, optional, the activity's own icon by its name in Material Design Icons, `television-play`, which wins over the icon of its type, decision 49; held to the icon set by the check where the set was supplied. Drawn by the Harmony One's build on the activity's menu row and its start up screen where its type's icon goes, at that icon's size, and by the Harmony Touch's into a picture of the activity's own, 70 by 70 with a twin of 45 by 45, the size of the remote's own, which its activity list names and a sync delivers, `ourActivityPicture`. **A model with no place for one ignores it**, decision 49, so a document stays valid across models: the Harmony 650, whose screen draws no activity icon, and the Harmony 300 and 350, which have no screen, build as if none were stated, and the check says so once, as a note, `showsNoActivityIcon`. The Harmony 600, 665 and 700, of whose screens no page says whether they could show one, refuse it as not built, R27 |
| `activities[].powerOrder[]` | version 2, optional, the order the activity switches its devices on in, by name, each of its devices once |
| `activities[].start[]`, `end[]` | version 2, optional, extra steps when the activity starts and ends: `{ device, command }`, the device one of the activity's, `{ pause }` in whole tenths of a second from 1, `{ sequence }`, one of the activity's own `sequences`, or `{ device, channel }`, a channel tuned through one of the activity's devices, its digits as text so a leading zero survives (a step of the activity's own, never of a sequence); none is said by leaving the field out, and an empty list is refused. **A step running a sequence** is built on the Harmony One and the Harmony 600, 650, 665 and 700 as a call of a copy of the sequence's list, the action queue's limit checked through the call, and a takeover gives it back as a step running the sequence; on the Touch, whose activity holds no step that runs a sequence, as the sequence's commands and pauses in the step's place, read back as those; not built on the Harmony 300 and 350, which hold no sequences and build no extra steps, R30 |
| `activities[].enabled` | version 2, optional, R92: `false` switches the activity off, and on is said by leaving the field out, so `true` is refused. **A switched off activity is left out of every build and sync**, as if removed, and keeps its id, so switched on again it is the activity it was; the build's result and the sync's outcome name each one left out, below. Read by every build, decision 44. **An activity with no device is left out the same way**, on every model, its `devices` an empty list: no device, no activity, decision 44 |
| `activities[].attention[]` | version 2, optional, R93: the activity's mark of **needing attention**, one reason or more, never an empty list. Each `{ happened, device?, keys?, message }`: `happened` is `device-removed` or `marked`; `device` the device removed, by the name it had, for a removal and for no other, never following a rename since a device of that name later is another; `keys`, where the model's maps are built, every press of the activity whose answer the removal changed, each `{ key, press, was, now }`, what it did and what it does, a key's action each, an empty list where none changed and no list where the keys are not known; and `message`, an English sentence an application may show or word itself from the rest. A mark changes no build, so every build reads it by passing it over, decision 44 |
| `activities[].sequences[]` | version 2, optional, the activity's named sequences: `id`, given by the toolkit, `s` and a number, `name`, once within the activity, and `steps`, each `{ device, command }`, the device one of the activity's, or `{ pause }` in whole tenths from 1, at least one sending a command; **a step names its command and never a scan code**, so a document moved to another model means the same commands. In version 2 a key's `{ sequence }` names one of the activity's sequences, and a device's key runs none, a device having no sequences |
| `choices` | optional, the family's choices over its defaults, the look among them (letters, inks, colours, icons): `FourSlotChoices` for the Harmony 600, 650 and 700, `OneChoices` for the Harmony One, none for the Harmony 300, 350 and Touch; the family refuses one it does not make. **Never the remote's own settings**, which are `settings` on every model: the Harmony One's screen light, Assistant at start and tour (`screenLightSeconds`, `startupAssistant`, `welcomeTour`) and the Harmony 600, 650 and 700's glow time, tilt sensor and Remote Assistant (`settings.glowTime`, `settings.tiltSensor`, `settings.remoteAssistant`) stated here are refused as choices the family does not make, by the build and by `check` in the same words, both asking the reader the build reads the choices by, `Family.choicesRefusal`. A reference recipe states every choice and every setting, `unstatedChoices` answering empty, so a default changed later cannot change it; plan 014 |
| `favourites[]` | optional, favourite channels per device: `device` by name, a device of the recipe, at most once, and `channels`, in the order of the remote's favourite keys. **An empty `channels` states that the device has none**, which is not the same as the device left out: a Harmony Touch is given favourites documents holding none for the one, and keeps its own for the other; every compiled family builds the two alike |
| `...favourites[].channels[]` | each a channel number **as text**, digits with at most one dot or dash between them, so a leading zero survives: `"07"` is a channel of its own. Logitech's service holds a channel as text, `reference/logitech/service.md`, "Button maps". **A channel with a name** is written `{ channel, name }`, version 2, the name a person gave it, which a remote with no screen keeps in the document alone; a channel without one stays its text. One shape for every model, R45: a device, the channel it tunes, a name and an order |
| `settings` | version 2, optional, the remote's own settings by the names its family gives them, never an empty name nor `__proto__`, each a text, a number or true or false: a Harmony Touch's seven, below; a Harmony One's `GlowTime`, the seconds its screen stays lit, 1 to 65535, `startupAssistant` and `welcomeTour`, true or false, `screenSensitivity`, 0 to 5, the touch panel's sensitivity the start sends, 1 to 5 Options' Very Low to Very High and 0, the default, none sent, so the panel keeps what it holds as on every compile of Logitech's, a level stated being sent at every start after the sounds, as the picker's own `3F F5vv`, and read back by a takeover, `TwelveHourClock`, true or false, Logitech's name for the same choice on a Harmony Touch, true unless stated: false builds the clock as Logitech's European compiles hold it, the strip along the top drawing "00:" to "23:", the Hour picker offering "00" to "23" on four pages, a minute picked setting the clock and going back to Options, and no Time of Day picker, on a build from a document; a setup composed onto one of Logitech's compiles keeps that compile's clock; and `screenSounds`, true or false, whether it starts with its screen's sounds on, true unless stated: off, the start list closes the firmware's sound gate and writes the button sound variable as Options' row for off does, so the remote starts silent and the row offers to turn them on, on a build from a document and on a setup composed onto Logitech's compile alike; a Harmony 600, 650 or 700's `GlowTime`, 0 to 65535, `TiltSensor` and `RemoteAssistant`, true or false. A Harmony 300, 350, 880 or 885 has none its build reads. **A takeover reads a Harmony One's back** off its configuration, `Takeover.settings` through `Family.readSettings`, and states each where it differs from what a build gives it with nothing stated; a value the document's build does not write yet, the Assistant at start switched on or the tour kept on Logitech's compiles, is left unstated and reported, `setting-not-stated`. What a running Harmony One holds of its sounds, its panel's level and the Assistant at its next start, which a person changes on the remote and the remote keeps until the next start, is read off its data memory by `readOneLiveSettings` on `@freeharmony-sdk/remote`, answered by the same names |
| `highestIds` | version 2, optional, the highest number the toolkit has given an id of each kind, `device`, `activity` and `sequence`, so an id is never given twice, each a whole number from 0; it counts only ids of the toolkit's form, `d`, `a` or `s` and a number, so an id of that form numbered past it is refused and an id written otherwise is not judged. No build reads it, since it changes no byte a remote receives |

**Which build reads a field of version 2 is one table, and no build leaves one out without a word.**
`VERSION_TWO` in `recipe/recipe.ts` states, per field and per part of a field, the requirement it waits on and which
kind of family's build reads it, `readBy`: `compiled` for the families that build one container, `document` for the
Harmony Touch's. The reader takes its fields of version 2 from it, and the guard, `refuseUnbuiltFields`, walks it for
the kind of family the route builds for: every route to a build, `buildFromRecipe`, each family's `fromRecipe`, the
composers of a setup and the Harmony Touch's builder, refuses a document stating a field that kind does not read as a
function not built, naming the field and the requirement; `highestIds` is the one passed over. **No compiled
family's build reads a field of version 2 yet but the remote's settings and a device's timing, power, inputs and states**, which are read by family rather than by
kind: by the build of a model whose family states its settings, the Harmony One's and the Harmony 600, 650 and 700's
as well as the Touch's, and by no build of the Harmony 300, 350, 880 and 885, whose families state none; **and a
device's power members but `alwaysOn`, its inputs and its states**, R14 and R15, again by family, `buildsStatedPower` and
`buildsStatedInputs`, the states with the inputs: by the Harmony One's and the Harmony 600, 650 and 700's builds and no other;
**and a device's timing, member by member**, R16 and R17, `Family.buildsTiming`, by the build of every compiled family a
release builds for the members it keeps a place for, `devices[].timing` above, each other member named by itself as not
built.
**The Harmony Touch's reads most of them**: the settings, a device's
delays and repeat count in the members its documents carry (`interKeyDelay`, `interDeviceDelay`, `powerOnDelay`,
`inputDelay`, `pressMinRepeats`), its being always on, its channel tuning and its screen, an activity's opening
screen, its hold on the favourites, its power order, its sequences, the steps at its start and end, one running a sequence
laid out as the sequence's commands and pauses, a screen entry's label and sequence, and a double press on an activity's key. It does not read a device's other four timing members
(`holdInterDeviceDelay`, `connectedAppPowerOnDelay` and `isInterKeyDelayOptimized`, R16, and the second repeat count,
`minRepeats`, R17), a power member other than `alwaysOn`, R14, a device's own commands and a command taken away, R19 and R89, a device's
inputs and states, R15, nor a double press in a device's own map, R40. **Every build reads two of them**, an activity's `enabled` and its `attention`, decision 44: the one
build and every route take a switched off activity out before any family sees the document, `recipeToBuild`, and a mark
changes nothing built, so neither stops a build of either kind. **A definition's `source` is passed over by every
build**, as `highestIds` is: it says where the definition came from and changes no byte a remote receives. The toolkit's `check` lists each field the document's model does not read
as an error; its changes write every field whatever the model's build reads, and follow each through a rename and a
removal, below.

**What is refused as empty**: a name or a text with nothing in it, a field that is an object stating no member
(`timing: {}`, a command entry `{}`), a sequence or an extra step list with no step, and a learned code with no
pulse. An empty list is kept where it says something, a device screen of none and a power or tuning step list of
none. `recipe.open` reads what it opens again as version 2, so a document of version 1 stating what version 2
refuses, a key running a sequence its activity does not name, is refused there rather than opened once and refused
on the next load.

## A Harmony Touch's document

**A Harmony Touch is built from a document of version 2 like every other model**, decision 43: `buildFromRecipe`
chooses its family by the model and builds the six documents a sync delivers, with the account's Context, from the
document alone. What its document states:

* `model.name` `Harmony Touch`; `choices` refused, since its family makes no choice; a device key refused, since a
  Touch has none;
* `favourites[]`, those of the device the activity marked to show them changes channels with, each `{ channel, name? }`,
  built into the three favourites documents below; those of a device no activity shows are a note and built into none;
* every device and activity, every sequence included, with the toolkit's id, `d`, `a` or `s` and a number, which the
  documents number by, and each device's definition carried or found in the archive given;
* `settings`, **any of the seven rows a Settings of ours writes, or none**, by the names
  `families/harmony-touch/settings.ts` gives them: a row not stated takes the family's default, `TOUCH_SETTING_DEFAULTS`,
  the value Logitech's service writes for an account where it states one and the firmware's own where it states none,
  `packages/config/test/families/harmony-touch/touch-setting-defaults.test.ts`. The vibration, its effect, the activity
  press duration and the two background rows are rows the remote has that a document states nothing of yet, not built,
  R47 and R42; any other name is a setting a Touch does not have;
* a device's `timing` in the five members its documents carry, `power.alwaysOn`, `channelTuning` and `screen`; an
  activity's `opensOn`, `favourites`, `icon`, drawn into a picture of its own, `powerOrder`, `start` and `end`, a step
  running a sequence laid out as the sequence's commands and pauses, `sequences`; and
  the keys of both maps short or held, and an activity's pressed twice, where the place has that press; everything else its family derives, the
  keys by `TOUCH_MAPS` in `families/maps.ts` and the favourites on the activity the document marks while it has a
  device changing channels, and on none otherwise, `favouritesShownBy`, decision 46.

**The control port is not stated and is always 0**, the remote's own lamp. **A document still carrying the Touch's
own block, `touch`, is the earlier form and is refused by `readRecipe`**, naming the converter,
`harmonyTouch.describeTouchDocument` on the codec's `./build`, which writes it in this shape. The earlier form's own
reader and its route to the six documents are kept for the converter and for the bench runs built from it,
`families/harmony-touch/earlierform.ts`, offered as `earlierTouchSetupFile` on `./internal` and on no entry an
application builds on. `packages/config/test/references/touch-test.json` is the bench test setup in this shape; the
six documents it builds differ from the earlier form's in the control port of five devices, four buttons and the order
of each map's buttons, `packages/remote/test/touch/touch-version-two-set.test.ts`.

**Favourite channels are built for the Harmony 300, 350 and Touch**, `Family.buildsFavourites`. Their build composes
each device's channels onto its map, one channel to a favourite key, `composeNoScreenFavourites`: the 350's five keys,
and the European Harmony 300's four, the keys printed 1 to 4, `FAVOURITE_SCANS`; a name is kept in the document and
drawn nowhere, since neither has a screen. What the build refuses, `check` lists in the same words before anything is
composed, `noScreenFavouritesRefusals`: more channels than the printing has keys for, a channel with a dot or a dash, of
0 or past 65535, a device the document does not hold, a device whose catalogue entry lacks a digit, a television whose
own map lays its Home or Internet on the 350's fifth favourite key while a fifth channel goes there, and favourites on a
second device, since every compile read holds one number sender record. **A takeover reads them back** off a
configuration of either, `Family.deviceFavourites`, a channel spelled digit by digit such as `07` among them, and
states them through `setFavourites`. **The Harmony Touch's build writes them into the three documents the remote
asks for them in**, `favouritesOfDocument`: the user's, holding the order; the tuning device's, each channel a dial
position added by hand with its number and name and no picture, so its tile shows its number,
`reference/architectures/harmony-touch/favourites-and-settings.md`; all under **the provider's service whose line up
the remote holds**, `TouchAccount.lineUpService`, so the remote is asked for its own line up, a sync answers it 304 and
its add screen still offers the provider's channels, or, where the account states none, under a service of ours,
`OUR_FAVOURITES_SERVICE`, with an empty line up of ours; at the addresses of the account's household and tuning
profile, so an account naming no household is refused. The account an adoption record's documents state names the
service where the record read its line up back, and a sync through a record whose remote holds no favourites document
now, its last set having had no favourites activity, carries the record's line up with them, answered 200. **A device
stated with an empty list** builds the user's and the device's documents holding none, the remote then showing no
favourite and offering to add one; **a device stated with no list** builds none of them, so the remote keeps its own,
answered 304, as before. What its build refuses, `check` lists in the same words, `touchFavouritesRefusals`: more
than 50 and a channel stated twice; and as a note, never a refusal, two channels that send the same digits on the
device, `07` and `7` where its tuning pads to three, naming both, `touchDigitsSent`. `syncDocument` delivers the three when the remote asks for them, and the gate before a
sync refuses a set holding one at an address the remote does not ask for, or two favourites with one number or one
station, `refusalsBeforeASync`. The build of the Harmony One, 600, 650 and 700 refuses a recipe that states any, since none of them writes a favourite channel and a
configuration built without them would be missing what its recipe asked for; `check` lists them for those
models as the build refuses them, from the same rule, `Family.buildRefusals`.
`packages/remote/bin/build-setup.ts --stage favourites` gives them to Logitech's service instead, saved
on a test account's record so a compile of theirs holds them, for the Harmony One, 600, 650 and 700. **That
script refuses the Harmony 300 and 350**, which keep their favourites on another map that only
`UpdateDeviceModeButtonMaps` writes, and the favourites on the 350's test setup were typed into MyHarmony's
own screen, `todo-compile-350.md` 3.2, `reference/logitech/service.md`, "Button maps".

## Asking a document what its keys do

The toolkit, `recipe` on the codec's main entry (`packages/config/src/recipe/toolkit.ts`), answers four questions about
keys and screens before anything is built, R77, decision 43. They read the same maps a build binds by, `resolveMaps`
over the model's family's maps in `packages/config/src/families/maps.ts`, so what an application shows is what is built.

| question | answers |
|---|---|
| `keyNames(document)` | every key of the model as data, in its family's order: Logitech's word, where it is (keypad, pad, gesture or touch key), the presses it has on this model, whose map binds it (a device's, an activity's, both, or `remote`, neither), whether a person's choice on it is built, and why not |
| `keys(document, owner, sources?)` | every key the owner's map can bind, bound or not, in the model's order |
| `key(document, { owner, key, press? }, sources?)` | the same for one key, or one press of it; a word that is no key of the model is refused |
| `screen(document, owner, sources?)` | the owner's screen list in order, each entry marked default or the person's, and whether the list is the family's or stated whole |

**A key's answer** holds the owner, the key, its `surface` (keypad, pad, gesture or touch key), one entry per press
the model has for it, and `why` where a person cannot choose what it does. A key the owner's map does not bind, a key
the remote binds outside every map or a gesture in a device's own map, answers no press and says why; a press asked
for that the key does not have answers none and says "not on this model". Each press has:

* `press`, short, held or double, and `label`, the label a number pad draws on it, where the family gives one;
* `action`: a device's command, the device by its id; one of the activity's sequences by its name; or nothing;
* `isDefault`: true where the document states what the family works out for the press now, false where it states
  otherwise, or leaves the press out where the family would bind it, which then does nothing. The document is what a
  key does; the mark only says whether a reset would change it; `setKey` with `'default'` writes what is worked out;
* for a command, `sending`, how it is sent, below; for a sequence, `sequence`, its id where it has one, its name and
  its steps, each a device's command or a pause in tenths of a second.

**A screen's entries** are a device's command, the device by its id, with a `label` where one is stated; one of the
activity's sequences by its name; an entry opening one of the owner's subscreens, `{ subscreen, label }`, the label its
name; or an entry the remote acts on itself and that sends nothing, such as one opening
the number pad, `{ label, client }`, `client` being the family's name for that action. A person states a screen whole,
so every entry carries the list's mark.

**How a command is sent** is the target device's settings, each `{ value, isDefault }`: how many times one press sends
the code, the pause before the next command to the same device and to another device, the wait after power on and the
wait after an input change, in the catalogue's own names, `DeviceTiming`. The default is the catalogue's statement of
the device and the person's is `devices[].timing`. The wait after power on is left out where neither states one. Where
the document tunes that one command, `devices[].commands[name].sending`, the tuning is shown beside the settings as the
person's. Four of the catalogue's nine timing members are not answered: which of its two repeat counts wins is not
read, and no build sends by the other three. **Whether a key repeats while held is not answered**: it is a property of
the command's code, decided when a build writes it. Every answer is the caller's own object, so changing one changes
no other answer and not the document.

**The questions answer the document, not what a build honours.** A timing or a command's tuning the document states is
answered as the person's on every model, also where the model's build does not read that field yet: every build of a
Harmony One refuses a document stating the delay between devices. Whether this model's build reads a stated field is what `check` lists,
an error at the device saying the field is not built, so an application shows the person's value and that problem
side by side.

**A device's own map and an activity's are separate.** A key changed in a device's map, device mode's, changes that
device's answer and no activity's: an activity's map is its own, worked out from its devices' default maps when it is made.

**When an answer stops.**

* **A device carrying no definition, with no archive given**: every owner's answers stop, not only those using the
  device, since the maps are resolved for the whole document at once, with the error `commands` gives, "Television
  carries no definition, so its commands are not in the document". A carried definition, which `addDevice` puts in
  the document, or an archive in `sources.archive` that holds the device makes them answer.
* **A key choice naming a device the document does not hold**: `keys` for that owner, and `key` for that key, stop
  with an error naming the key and the device. The owner's other keys asked one at a time, its screen and every other
  owner answer, and `check` lists the choice.

**Answered for the Harmony One and the Harmony Touch**, the two models whose families state their maps. Every other
model answers not built, naming the model and R77. `check` holds a document's key choices to the same places: a word
that is no key of the model, a key the owner's map does not bind, and a press the key does not have are each a problem
with its place, coded as `setKey` refuses the same place: a key only the other kind of owner binds is not on this model,
a key the remote binds itself unknown. `packages/config/test/recipe/toolkitkeys.test.ts` holds all of it on the two reference documents.

## Changing a document

The toolkit's changes are the only way an application changes a document, and **they are the same calls for every
model**, decision 43. Each returns a new document of its own, checked as `readRecipe` checks one and sharing no object
with the document given or with anything passed in, and `effects`, everything else the change touched, each with its
place and a sentence. A change refuses with `ChangeRefused` and one of four reasons: `unknown`, something the document
does not hold; `over-limit`, more than the model takes; `invalid`, what was given makes no sense or would leave the
document naming what is gone; and **`not-on-this-model`**, what the model does not have, from its family's places and
its capabilities. What nobody has written yet is a different answer, `NotBuiltError`, naming the requirement it waits on.
A model no family serves yet, a Harmony 525, 515 or 785, answers not built from every call that needs its family:
`create`, `addDevice`, `addActivity`, `setKey`, `setScreen`, `setSetting` but for `'default'`, the questions about keys,
screens and settings, and `check`. What a
caller passes is held to its shape, so `null` or a list where a record belongs, and an owner naming both a device and
an activity, are refused as `invalid` rather than thrown as a `TypeError`; and a refusal the reader gives names the
device, activity or sequence by its name, never by its position.

**A change writes the document whether or not the model's build reads that field yet**, so a person's choice is kept
while the build catches up; `check` lists what the model's build does not read, as an error at its place.

| change | what it does |
|---|---|
| `addDevice(document, { name, device, commands? })` | a device with its carried definition and protocols, last, under the next device id; the definition keeps the device's `source`, and a device without one is refused as `invalid`, since a definition of unknown origin is the one thing the field rules out. `commands`, by name, are codes the document adds to the device as it is added, as `setDeviceCommand` would one by one |
| `learnedDevice({ name, manufacturer, model, type, power, inputs?, commands })` | R11: a device the catalogue does not know, as `addDevice` takes it, made of codes learned off its original remote, `codeOfCapture`, each with the source `learned`. Its definition has the source `learned`, the entry `learned/<n>`, numbered past the document's other learned devices, no command of a codeset, and a record of the maker, model and `type`, Logitech's numeric device type, the power `toggle` (`Power Toggle`), `discrete` (`Power On`, `Power Off`) or `none`, and for a kind Logitech's client asks inputs of, inputs `discrete` (`Input` and each input's name, type 1) or `stepped` (`InputNext`, type 2); the power on delay 3500 ms and every other delay 0. The names and the delay are MyHarmony's; `commandsToTeach(power, inputs?)` lists the commands it asks for first. Refused, as a `RecipeError`, for a command it asks for first left out, a code not learned or of another source, inputs for a kind it asks none of, and an empty maker, model or name. Our record states a learned device's `type`, and a takeover of a build of ours gives it back as a learned device kept on the remote's codes, `TakeoverDevice.learned` |
| `refreshDevice(document, device, carried)` | replaces that device's carried definition, its `source` the new one's, and nothing else: its name, keys, screen, timing, power, tuning, inputs, own commands, commands taken away and every choice naming it stay, a stated value equal to the new definition's included; every choice naming a command the new definition lacks is an effect, `missing`, and `check` lists it, as are a command taken away that it no longer has and an input an activity chooses that it no longer lists. A definition of another catalogue entry is refused |
| `setDevice(document, device, changes)` | its name, which follows it everywhere the document names it; kept on between activities, true or false; its device key, on the Harmony 300 and 350 alone and not on this model elsewhere, R39; and `timing`, `power`, `channelTuning` and `inputs`, R15, **member by member**: a member given stands over the catalogue's, `'default'` on a member drops that one, `'default'` for the whole drops all; and `states`, by state name, each state given whole, decision 55, `'default'` on one giving the definition's back. A step of power, channel tuning, an input or a state the change writes names a command the device has, or is refused as unknown; an input an activity chooses that the device no longer lists is an effect, `missing`, at that activity's device, and `check` lists it. A refresh of the definition replaces none of it |
| `setDeviceCommand(document, device, command, change)` | `{ code, sending }`: a code of its own, `'original'` to drop it, and how that one command is sent, R89, member by member (`copies`, `holdMs`, `heldDelayMs`, `heldPaceMs`, `leadInMs`); `'original'` drops both; `'removed'`, R19, takes away a command of the definition, with a mark in `commands` that leaves the definition as it came, and a command the document added, a learned one say, which goes from `commands` whole, since there is no definition to mark it against. **Taking a command away settles what sent it, as `remove` settles a device's commands**, the same for both, each an effect: a key choosing it stays in its map doing nothing, an entry and a step sending it go, a sequence loses the step and goes with its last command step, with every key, entry and step that ran it, a step sending it in the person's power, tuning, inputs or states goes, each state staying whole, and a code or tuning of its own goes, for a command the document added the command itself; the definition's own steps stay as they came, so a list of its power, tuning or inputs that still sends the command, where the person states none over it, is an effect, `missing`, and `check` lists it, `unknown-command`, until the person states that list or gives the command back; a build refuses the mark as it stands; then every press of the device's own map and of the activities using the device whose answer changed, as `setActivity` reports them. No mark of attention is set. A command of the definition taken away is unknown to `setKey`, `setScreen` and the steps until `'original'` gives it back, or a code of its own does; one the document added is added again by its code |
| `addActivity`, `setActivity(document, activity, changes)` | its name, kind and devices; `opensOn`, held to the words the model's family names, `FamilyMaps.openingScreens`, not on this model for another word or on a model without a screen, and not built where the family names none yet, the Harmony One's among them, R91; `favourites` (true takes the hold off the activity that had it, reported), `powerOrder` by device ids, and `start` and `end` whole, each step a command or a channel of one of its devices, a pause, or one of its own sequences by id; `'default'` or an empty list gives a member back. Its devices or their roles changed, the power order follows, each role no device of it has afterwards is an effect at that role, as a removal reports it, and its keys stay as the document states them, so no press changes, `resetKeys` working them out for the new devices; **no mark is set**, since the person changing the activity is looking at it, decision 44. A step still sending to a device it stops using refuses, naming the step. `enabled`, R92, switches it off with `false` and on again with `true`, refused as over the limit where the model takes no more activities that take part, switched on and using a device; every device dropped keeps the activity, says as an effect at it that a build and a sync now leave it out, decision 44, and giving it a device again is refused over the limit as switching on is; switching off the activity that shows the favourite channels is an effect at it, saying no activity shows them while it is off, since nothing gives them to another, decision 46. Its `icon` by name, `'none'` giving its type's back, which the build of the Harmony One and the Touch draws, that of the Harmony 650, 300 and 350 leaves out with a note, and every other refuses as not built, R27; its activity key answers not built, R29 |
| `markAttention(document, activity, message)`, `clearAttention(document, activity)` | R93: a reason added by hand, `marked`, with the sentence given, without the space around it, and no device or key, refused as `invalid` for a sentence with nothing in it; and every reason taken away at once, the one call an application makes once a person has seen why. Nothing clears a mark of its own accord |
| `addSequence(document, activity, sequence)`, `setSequence(document, sequence, changes)` | **a sequence is its activity's**: added to one, its steps a command of one of that activity's devices or a pause, at least one a command; a new name follows to the keys, entries and steps that run it |
| `setKey(document, { owner, key, press }, action)` | every press the model's places give the owner's map: short, held where the key has a long press, double on a gesture; a device's command, one of the activity's sequences by id, or nothing; `'default'` gives the press back. A press the key lacks, a key only the other kind of owner binds, and a choice the family refuses, `FamilyMaps.refusedChoice`, such as a command a Harmony Touch's number pad draws on no key, are not on this model, and so is a key another model has and this one lacks, a gesture on a Harmony One; a word no model has as a key, and a key the remote binds itself, are unknown, the second with its reason. On a model whose family has no maps, a key is judged by the words its builder takes, `Family.recipeKeys`, and an owner it builds no key for answers not built: on the Harmony 300 and 350 a device's key is written and an activity's is not built, R31; where the family takes no key at all, not built |
| `setScreen(document, owner, items)` | the list whole: `{ device, command, label? }`, and on an activity's screen `{ sequence }` by id, and on either `{ subscreen }` by the name of one of the owner's subscreens; an empty list is a person's empty screen; `'default'` gives it back. A screen on a model without one is not on this model; a sequence's own label answers not built, R34 |
| `addSubscreen(document, owner, { name, screen? }, from?)`, `setSubscreen(document, owner, subscreen, { name?, screen? })`, `removeSubscreen(document, owner, subscreen)` | R36: a subscreen added with its entries, the entry opening it last on the owner's screen or on the subscreen `from` names, refused where the owner's screen is the model's own layout, so state it first; renamed, the entry opening it following, or its entries said whole; taken away with the entry opening it and every subscreen opened from it alone, each an effect. A name with nothing in it or one the owner already has is refused, and so is a model with no screen |
| `moveEntry(document, owner, from, to)` | R36: an entry of the owner's screen or of one of its subscreens, `{ subscreen?, item }` counted from 0, moved to another place on the same list or another, so a screen is reordered and a command moved from one subscreen to another; refused where it would leave a subscreen with no way back, in the words the check uses |
| `setSetting(document, name, value)` | one row of `settings`; `'default'` drops it and the family's default stands. Judged by the model's family where it states its settings, `FamilySettings` in `families/settings.ts`, by the one judgement the check and every build take too, `settingVerdict`: a value the build refuses for the row is `invalid`, in the build's words; a row the remote has and the build does not write yet answers not built with its requirement, a Harmony Touch's vibration R47, and so does a value of a row it writes but not yet that value, an Assistant switched on R50; any other name is not on this model. Where the family states none, the Harmony 300, 350, 880 and 885's, the name and the value are written unjudged and `check` lists the field as one the build does not read |
| `remove(document, { device \| activity \| sequence })` | settles everything that named it, each an effect, the same places `uses` lists, in order: a device leaves its activities and power orders, each role it had in an activity that no other device of the activity has is an effect at that role (`{ kind: 'role', activity, role }`, the role by the document's word, `Volume`), keys sending its commands go back to their defaults, entries and extra steps sending to it go, a sequence loses its steps and goes with its last command step, and with it every key, entry and step that ran it; an activity goes with its sequences, and where it showed the favourite channels an effect at the document says no activity shows them now; a device the activity showing the favourites changes channels with takes its favourites and that activity's mark with it, and the activity opens on its default screen where it opened on them, each an effect at the activity, decision 46; a sequence goes with every key, entry and step that ran it. **Last, every activity that used a removed device is marked as needing attention**, `device-removed`, an effect at `{ kind: 'attention', activity }` |
| `move(document, what, to)` | a device, an activity, or a device within an activity |

`setFavourites(document, device, favourites)` states a device's favourite channels whole and in order, each
`{ channel, name? }`, an empty list stating that the device has none, which a Harmony Touch is given as documents holding
none: built for the Harmony 300, 350 and Touch, `Family.buildsFavourites`, and
not built on every other model, R45; more channels than the model holds is `over-limit` where `capabilitiesOf` states
how many, which it does not for the Harmony 300 and 350, and an icon is not on this model on a remote with no screen and
not built elsewhere, R46. What the build cannot send is the check's to list, more channels than the printing has keys
for among it. A channel's name changes no byte a remote receives, so no build waits on it, `VERSION_TWO`. `favourites(document, device)` answers what the document states, on every model.
`setLook` answers not built.

**The device questions show what these changes wrote.** `devices(document)` answers each device's definition
`source` where the document states one and nothing where it does not; `commands(document, device)` answers
every command of the carried definition and of the person, a command taken away marked `removed` and still listed so a
person can give it back; and `inputs(document, device)` answers the names of the person's input list where one is
stated and the definition's otherwise, refusing only a device with neither.

**An activity is never invalid, and removing a device marks every activity that used it**, decision 44, R93. The
activity is kept and marked with every press of its keys whose answer the removal changed, what it did and what it does
now: a key that sent the device's command and sends nothing, a default that followed the device's role to another
device, a sequence that went with the device's last step. The keys are read off the model's maps before and after the
removal, resolved as the questions resolve them, so they are named on the models whose families state maps, the Harmony
One and the Harmony Touch; **where a model's keys are not built yet the mark is set with no keys**, and its message says
so, R77. An activity whose keys are known and none changed is marked all the same, its keys an empty list, the Touch's
pass through switch the example. The activity is still built and synced as it is: the mark is a note to a person and
not a problem, and `check` lists nothing for it. **It is stored because it cannot be worked out afterwards**: the
document after the removal no longer says what the keys did. A change of the activity itself through `setActivity`
sets no mark and reports the presses it changed as effects. A rename follows into a key's `now`, a device that is there,
and never into the mark's `device` or a key's `was`, a device that is gone; the message stays as written.
`activities(document)` answers each activity's `enabled`, `leftOut` where a build and a sync leave it out
(`switched-off` or `no-device`), and `attention`. Logitech's client, by its code, deletes the
activities a removed device is used in; this toolkit does not. **No device, no activity**, decision 44: an
activity that uses no device is kept in the document and left out of every build and sync, on every model, as a
switched off one is, with the reason `no-device`; one both switched off and with no device is named `switched-off`.
`check` notes it, code `unfinished`, and lists no error. A change that leaves an activity with no device, `setActivity`
dropping its last device or `remove` of that device, says so as an effect at the activity, and where it showed the
favourite channels, that no activity shows them while it is out. **A model's limit on activities counts those that take part**,
switched on and using a device, in `check`, `addActivity` and `setActivity` alike, as the build gives the remote only
those: an activity added with no device is taken past the limit, and giving it a device there is refused.
`packages/config/test/recipe/toolkitattention.test.ts` holds the switch, the activity with no device and the mark.

**The remote's own settings are asked with `settings(document)`**, R47: every setting the model's build writes, in the
order it writes them, each `{ name, value, isDefault, default, takes }`, `takes` the choices of a yes or no setting or
the range of a whole number, the value the document's where it states one and read as what it means, `"30"` as 30, and
a value equal to the default still the person's. A setting the document states that the build does not write is not
answered; `check` lists it. **Three models' families answer**: the Harmony Touch its seven; the Harmony One `GlowTime`,
`startupAssistant` and `welcomeTour`; the Harmony 600, 650 and 700 MyHarmony's three, `GlowTime`, `TiltSensor` and
`RemoteAssistant`. A model whose build reads no setting from a document answers not built, R47: the Harmony 300 and
350, whose settings are not checked, so an empty answer would say what is not known, and the Harmony 880 and 885,
whose build from a document is not built. **Some values are not built though the setting is**: the One's tour switched
on, R47, an Assistant switched on on the One or the 600, 650 and 700, R50, since a configuration of ours holds
neither; the change, the check and the build each answer not built with the requirement. The change, the check and
the build agree on every setting of a Harmony Touch, a Harmony One and a Harmony 650,
`packages/config/test/recipe/toolkitsettings.test.ts`.

**The names.** A setting is named as Logitech names it where Logitech has a name: the Harmony Touch's by the rows of its
Settings document, the Harmony 600, 650 and 700's by MyHarmony. **The Harmony One's screen light is `GlowTime` too**,
since it is the same setting, the seconds a timer of the configuration keeps the screen lit, findings sections 292 and
400; each family keeps its own range. Logitech offers the One no setting, so its Assistant at start and its tour keep
the family's own names; neither is the same thing as the 600's `RemoteAssistant`, whose off leaves the Assistant out
everywhere. **The kind of help is no setting**: a build of ours gives every activity Smart help, questions about the
devices the activity uses, the kind every compile of the 600, 650 and 700 holds,
`reference/architectures/harmony-600-650-700/compiler.md`, "An activity's Help". **A Harmony Touch's `ScreenTimeout` is not the screen light**: it puts the whole remote to sleep, off USB
power only, and its lock screen takes half of it.

**Ids are never given twice.** The document records the highest number given of each kind, `highestIds`, and every
change counts from it and records it, a removal included, so the device added after the last one was removed takes the
next number, and nothing keyed by the old id, a Harmony Touch's favourites among them, passes to it. `open` gives an id
to everything without one past the highest, a sequence included, and records it where the document records that kind.

**`check(document, sources?)`** lists, beside what it always did, a key's choice on a place or a press the owner's map
cannot bind, a choice the family refuses, a held press, a double press or a sequence on a key where the model's build
takes none, a sequence on a device's own key (`invalid`, which `readRecipe` refuses and a document that reached the
check without it may hold) and one its activity does not hold (`unknown-sequence`), each key's choice coded first as
`setKey` refuses the same choice, the place before the action and the family's own refusal last, a setting as
`setSetting` judges it, the not built one said as `not-on-this-model` with its requirement, an opening screen the model does not have, a device key on a model without device keys, and every key,
screen entry, step of a sequence or at a start or end, step of a device's power or channel tuning, and command tuning
that names a command its device does not have, from the device's carried definition, or
from `sources.archive` for a device carrying none. Where neither says which commands a device has, nothing is said of
them and the device is listed as a note, `no-definition`, one it cannot judge, which the build refuses without an
archive. A step of an input or of a state that sets a value no state of its device offers, the document's states
standing whole over the definition's, is listed at the device, `unknown-state`, where the document states the device's
inputs or states, decision 55. A field of version 2 the model's build does not read is listed naming the model, since another model's build
may read it. **Choices the family refuses** are listed as one error on the document, `invalid`, in the build's words,
asked of the reader the build reads them by, `Family.choicesRefusal`: on the Harmony One and the Harmony 600, 650 and
700 a choice the family does not make, a remote's setting stated among the choices included, and an icon it cannot
draw. While the choices are refused, the names and the build's own refusals below are not judged, since the build
refuses on the choices before it reaches either. **A name the build cannot take whatever it draws** is listed as an
error, `invalid`, on every model whose family compiles a configuration, the Harmony 300 and 350 included: a device's
name holding an underscore, the separator of a state variable's name, or a control character, and an activity's name
holding a control character, `deviceNameRefusal` and `activityNameRefusal`. **A name the build would refuse to draw** is listed as an error, `name-not-drawable`, asked of the model's
family by its builders' own judgement, `Family.nameRefusal`: on the Harmony One a device's name on a device list's row
and an activity's on its start up title, on the Harmony 600, 650 and 700 a device's as its row on a device list and an
activity's as its activity menu row's label and on its start up screen. **What is refused is a letter, never a
width**, decision 54: on all four a name holding a character our faces do not draw is refused, naming it,
`undrawnCharactersRefusal`, and so is one a font of the configuration cannot spell, while a name too wide for a place
is cut short there by the build, the longest start of it that fits with `..` after it, and reported, `Built.cutNames`. The build of either family judges every name the same way before anything is composed,
`drawnNameRefusal`, so it refuses in the words the check lists. Judging a name draws it, so through the main
entry with no fonts supplied the check judges none and says so once, a note, `names-not-judged`. Every other place a family draws a name is not judged yet, and a family stating no
judgement, the Harmony 300 and 350's and the Harmony Touch's, whose builds were not seen to refuse a name, says
nothing. **What the build refuses that only the person can settle** is listed as an error at its place, in the
build's words, asked of the model's family by the rules its build refuses by, `Family.buildRefusals`, of the document
the build reads: favourite channels on the Harmony One, 600, 650 and 700, whose builds write none
(`not-on-this-model`); on the Harmony One, 600, 650 and 700 a document whose drawn texts, `drawnTexts`, hold more
than 32 letters beyond ASCII, which no configuration has codes for, named on the document, while no name or label is
judged against a configuration
(`not-on-this-model`); on the same four a label of a device's own page holding a character our faces do not draw, and
on the Harmony One one a pad cannot draw, of more lines than a pad holds or with a leading, trailing or double space,
at the entry of its stated screen or, where it states none, at the command whose name the page draws,
`devicePageLabelRefusals` (`not-on-this-model`), while a word too wide for its place is cut short with `..` on all four
and not refused; on the Harmony 600, 650 and 700 an activity's screen entry whose label an activity's corner
cannot draw on two lines, which it never cuts short, on the Harmony One one whose label a pad cannot draw, and on all
four one whose label or sequence name holds a character our faces do not draw, judged whatever else the document holds
(`not-on-this-model`); on the Harmony Touch an activity opening on favourites it does not
show (`invalid`), which a removal of the device it changed channels with settles itself, a favourite channel stated
twice for one device (`invalid`) and more than 50 (`over-limit`), and as notes the favourites of a device no activity
shows and two favourites sending the same digits on their device; and on the Harmony 300 and 350 a device with no device key, a place that is none, two devices
on one press of one key, a device on a long press with no device on the short press of its key, and Watch TV with no
device or two changing channels (`invalid`), and favourite channels more than the printing's keypad has keys for, a
channel the remote cannot send, a device without every digit, a television's fifth favourite key taken, or favourites on
a second device (`not-on-this-model`), and favourite channels on a device the document does not hold (`invalid`), each
at the device's favourites and a channel's refusal at that channel. A removal that leaves the last two is not settled by the removal: which
device goes where is the person's, so the check lists it and the build refuses it until they choose.

**A build says no in three ways an application tells apart, on every model**, from `buildFromRecipe`: `ComposeError`,
the build refuses the document, a name too long to draw among it; `NotBuiltError`, what the document asks for is not
built yet, naming its requirement, a field of version 2 the family does not read, a key chosen where the family builds
none, R31 and R32, a held press, a double press or a sequence on a key, R38, R40 and R37, and a model whose family
builds nothing from a recipe yet, the Harmony 880 and 885, R4; and `RecipeError`, a source the caller must give is
missing, an account for a Harmony Touch or an archive for a device the document carries no definition of. A recipe that
is not one, and a model no family serves, are `RecipeError` too, before any build begins.

`packages/config/test/recipe/toolkitchanges.test.ts` holds every change on a Harmony One and a Harmony Touch reference
document, each with its control.

## Syncing a recipe, and trying it with nothing attached

An application hands a whole recipe to `syncDocument` on `@freeharmony-sdk/remote/write`, R79, which checks it, builds it,
writes it with the model's own write path and tells what it does as events: the phase it is in, how far along, what
a person must do or leave, and how it ended. Its header in `packages/remote/src/sync.ts` is the contract; the order of
the phases per kind of remote is on `SyncPhase`, and every way a sync ends, each result with what it leaves the remote
as, per kind of remote, is `SYNC_ENDINGS`, which `SyncOutcome`'s types are derived from.

**A pretend remote takes the place of the cable**, R80, so every screen of a sync and a read can be built and tried
with no remote attached. It goes through the same stages as a remote on the cable, so its events, their order, its
outcomes and their words are the real path's, which `packages/remote/test/write/pretend-against-attached.test.ts`
holds for a Harmony One and a Harmony Touch. A worked example, for a Harmony One:

```ts
import { recipe } from '@freeharmony-sdk/config';
import { readConfig } from '@freeharmony-sdk/remote';
import { pretendReader, pretendRemote, syncDocument } from '@freeharmony-sdk/remote/write';

const document = recipe.create({ name: 'Harmony One', skin: 54 });
// Fifty milliseconds a step, so a progress bar can be watched; the next sync fails part way through its write.
const remote = pretendRemote({ model: document.model, stepMs: 50, failIn: 'write' });

const sync = (): ReturnType<typeof syncDocument> => syncDocument({
  document, remote, commit: true,
  sources: { builtAt: '2026-11-15T09:00:00' },
  onEvent: (event) => console.log(event),   // a screen draws the latest event of each kind
  journal: (line) => console.log(line),     // required: the record of what was done
});

await sync();   // { result: 'failed', remote: 'needs-recovery', phase: 'write', state: 'write-unfinished', message: 'the write stopped part way: ...' }
await sync();   // { result: 'written', remote: 'new-configuration' }: the same sync again finishes the blocks it left

// The read of a configuration, as off a remote on the cable: the same progress, checks and failures.
const { reader, profile } = pretendReader(remote);
const read = await readConfig(reader, profile, { onProgress: ({ done, total }) => console.log(done, total) });
```

The first sync reports `identify`, `check`, `build`, `backup` with eight steps of progress, the warning to leave the
remote on its cable, `write` with four steps, and ends failed; the second compares and writes the four blocks left.
`failIn` names one failure for the next sync or read: `identify`, `check`, `build`, `backup`, `hand-over`, `write`,
`neighbour` (an erase that reaches the block beside its own), `verify`, `restart` or `read`, each ending as the real
path ends a failure there.

**A failed outcome says where and what is owed, as data.** `phase` names the phase the failure happened in and the
message is worded for it, so a read back that did not come back as written never reads as a write that stopped part
way. Where the remote is left needing something, `state` names one of `SYNC_STATES`, a closed list that says for each
what is true of the remote, whether it may be unplugged and what puts it right: `write-unfinished`,
`neighbour-erased`, `read-back-failed`, `restart-owed` and `restart-withheld` for a configuration written into flash,
`stopped-in-hand-over` and `stopped-after-hand-over` for a Harmony Touch. `neighbour-erased` is the one where the
same sync must not be run again: an erase reached the block beside the one being written, and putting that block back
is not built yet, so the remote is sent nothing more. No message names a command, script, path or
switch of this repository: a rail that refuses for a switch not set is reported in words of its own, its own words
kept in the journal, and the bench's scripts word their commands from the state. A pretend Harmony Touch also takes
`powerSource`, which refuses a sync on anything but `usb` as the remote's own check does, and `aborts`, the remote's
own abort.

**What a remote holds is read by one function whatever the model**, `readHeld` on `@freeharmony-sdk/remote/write`,
of a remote found on the cable, `{ kind: 'attached', found }`, or a pretend one: a Harmony One, 600, 650 or 700's
configuration out of flash and a Harmony 300 or 350's file come back as the same thing, the container whole, with the
model the remote says it is and our record where it carries one. It sends reads only. A Harmony Touch is refused by
name, `DocumentsNotReadError`: its documents are given back by no read, and what it holds is known from the syncs
that delivered it, which its adoption record keeps. Underneath, `pretendReader` serves `readConfig` for a model whose
configuration is in flash and `pretendFileReader` gives a pretend Harmony 300 or 350's files, which `adoptFiles`
adopts it through.

**An activity left out is said, not silently missing**, R92, decision 44. `buildFromRecipe` answers `leftOut`, each
activity it left out by id, name and `reason`, `switched-off` or `no-device`, in the document's order, on every model,
and a sync says the same once in its journal right after the build, one line per reason, `left out, switched off:
activity Watch a Film (a2)` and `left out, with no device: activity Watch a Film (a2)`, and on every outcome after the
build, `SyncOutcome.leftOut`, present only where one was left out, on the attached paths and the pretend remote alike.
**A name cut short is said too**, decision 54: `buildFromRecipe` answers `cutNames`, each device's or activity's name
a place on the remote's screen draws cut short with `..`, by owner, id, the whole name, the place (`device-list-row`,
`device-page-title`, `help-question`, `activity-menu-row`, `start-up-screen`, `working-screen-title`) and the lines it
draws, empty where every name is drawn whole, and a sync says the same on every outcome after the build,
`SyncOutcome.cutNames`, present only where a name was cut, and in its journal, one line per name and place: `cut short,
device Television (d1) at its device-list-row: Televis..`. On the Harmony 600, 650 and 700 an activity's name is one text on its
start up screen, its working screen's title and its menu row, cut where any of them cuts it, and on the Harmony One one
text on its start up screen, its working screen's title and its menu row likewise, since a reader names an activity by
the text its screens agree on; a device's name is cut in each place by itself, since its name tree keeps it whole.
The document keeps the whole name, and so does our record in the configuration.
**A delay the remote saved for itself is reported before it is lost or overrules the document**, R8, R16, R44,
decision 60. On the Harmony 600, 650, 665 and 700 Help held opens the delay fixing menu, which saves a device's
changed delay in the remote's own store under the key its number gives; the configuration reads every saved value back
at start, so it wins over the document's, and sweeps every value no device reads back. A sync reads that store before
it writes anything, a read of each setting of the two tables in the shape of the build the remote runs, and reports on
every outcome after the remote was identified, `SyncOutcome.savedDelays`: each saved delay that differs from the
document's, by the document's device and delay, `kept` where the new configuration reads it back and `swept` where it
does not, a value under a key no device of the document holds among them, and in a sentence that says the remote
erases it at its next start; `left` where the new configuration has no restore and so erases nothing, as the one built
from a document with no device and no activity, in a sentence that says it stays saved; on a build whose store's shape nobody read, `notRead` with the reason. After a takeover a
device keeps the identifier the remote's earlier configuration gave it, `TakenOver.formerIdentifiers`, which an
application hands to the sync, `SyncRequest.formerIdentifiers`, so a value saved under it is named by the document's
device; no such identifier is built into a configuration of ours. `recipe.takeSavedDelays(document, found)` takes the
found values into the document in one call, as the devices' own `timing`. Clearing a saved value is not offered: it is
a write to the settings store, which has its own rail and is permitted on the 0.2, 0.4, 0.5 and 2.8 builds, and "Set to default"
in the menu does not clear one either, since it saves the device's defaults, which then win as any saved value does. The pretend remote
holds saved delays too, `PretendOptions.savedDelays`, and sweeps them as the remote does when a sync restarts it.
On a Harmony Touch the favourite channels go to no other activity when the one showing them is left out, decision
46: no activity is marked, the set builds and passes the checks a sync makes before sending. A set with no activity at
all made the remote ask for no favourites document, `reference/architectures/harmony-touch/answering-a-sync.md`, "The
empty configuration is stored, committed and started"; whether a set with activities and none showing the favourites
does the same is not checked on a remote, and a put back after either should carry the favourites documents. The other activities keep their ids, and so does the one switched off, so switching it on again builds it
under the id it had. `packages/remote/test/write/touch-toolkit-path.test.ts` takes one through a pretend Touch.

**Every configuration a build gives carries a record of ours naming the document it was built from**, R3, decision
52, which changed decision 48: the document itself stays on the person's computer. On a compiled family
`buildFromRecipe` writes the record into base slot 0 after Logitech's name tree, where no firmware build read reaches,
[the header records](../reference/config-format/header-records.md#our-record-after-the-tree). It holds the FHSDK's
version, the document's `id` and a checksum, the SHA-256 of the document's JSON in one canonical form, its members sorted
by name, so the same document gives the same checksum whatever order its members were written in; and per device in the
document's order its name and the catalogue device it states, the entry with the manufacturer and the model where the
definition states them, none for a device kept on the codes a remote stored; and per activity its name and its type.
No command, code, key, sequence or setting. The build answers it back as `Built.record`, read off the bytes it built.
`ourRecord(parse(bytes))` on the main entry reads it out of any configuration, undefined where it carries none,
Logitech's and every build from before the record among them, and a record of another version as
`{ kind: 'another-version' }`, read no further; and `readConfig` in `@freeharmony-sdk/remote` answers it on every read
as `ConfigRead.record`, with `recordUnreadable` beside it when a record marked as ours is damaged, rather than reading
that as none. **`matchRecord(record, document)`** says what a document an application keeps is to the record:
`same-document`, `changed-since` where the id is the same and the checksum is not, or `another-document`.
`BuildSources.record: false` leaves it out, and the check takes the same switch, `CheckSources.record`. Two refusals
come with it, in the build and in `recipe.check` alike: a document whose record would pass 8 KiB,
`OUR_RECORD_MAX_BYTES`, which only very many devices and activities with very long names reach, is over the limit, and
a record on a model none of whose firmware builds is read for one is not built yet, R3, which no model a family builds
meets today. The record is padded to a multiple of 16 bytes, so one document built at
two moments still differs in the one erase block its stamps are in. A Harmony Touch's documents carry none: its form
has no place the libraries may write one to, and its documents already carry tags of ours. The record never says which
remote holds a configuration, decision 47.

**A configuration its remote has no room for is refused.** `buildFromRecipe` judges the size of what it built, our
record included, against the region the remote's configuration write may fill, and refuses one larger with a
`ComposeError` naming the size built and the room there is: "the document builds to 1954729 bytes for the Harmony 650,
which has room for 1900544 bytes of configuration", for the Harmony 650's test setup with twenty four subscreen colours
built with our record left out. The room is the frame's, `configurationRoom`, from where the
configuration is written to the write rail's ceiling, held to the rail's own tables by
`packages/config/test/assembly/frame.test.ts`: 3735552 bytes on the Harmony One and 1900544 on the Harmony 600, 650,
665 and 700. **The check judges it only where it is asked to build**, `CheckSources.build`, the sources a build takes:
given, and where nothing else is an error, it builds the document once and lists the same words as `over-limit`, since
only a build says how large a configuration is and a build takes seconds. Left out, the size is not judged. Nothing
counts colours or subscreens: a subscreen's colour on the Harmony 600, 650, 665 and 700 is what reaches the room, about
53000 bytes each. The Harmony 300 and 350 keep their
configuration as a file, whose room the write rail does not bound, so none is judged there.

**A takeover of a configuration carrying a record offers its choices.** `beginTakeover` gives each device the record
names with a catalogue device `TakeoverDevice.catalogue`, a `FoundDevice` that `fetchDevice` fetches from the
application's sources, and each activity the record names its `TakeoverActivity.type`, matched by name; the person may
still choose otherwise. What the record does not name comes back as from any configuration a takeover reads: on the
Harmony 650 and One test setups the keys, screens and activities as the build wrote them, and not the document's
`about`, its choices or its settings, a build of the document taken over giving the family's defaults for those. A
device kept on between activities comes back where a start leaves it as it is. The document taken over is a new one, with an id of its own. A configuration whose record is damaged, of another version or absent
offers nothing. `packages/config/test/recipe/takeover.test.ts` takes the Harmony 650 and One test setups over with only
the record's choices.

## Against FreeHarmony's data model

Checked against FreeHarmony's `src/shared/content.ts` and `remote.ts` as they stood on 12 October 2026.
A **gap** is something FreeHarmony would have to hold before it can produce a recipe from what a user
configures; a **difference** is the same thing said another way, which a converter maps.

| recipe | FreeHarmony | |
|---|---|---|
| `model` | `StoredRemote.model`, a `RemoteModel` | the same shape, chosen to be |
| `devices[]` order | `DeviceUse.slot` | difference: a recipe has no numbering of its own, its order is the configuration's |
| `devices[].name` | `DeviceUse.label` | same |
| `devices[].device` | `DeviceUse.definition`, an id in the library | **gap**: a recipe names the catalogue entry, and a library definition does not say which entry it came from unless its provenance does (decision 11) |
| `poweredOnBetweenActivities` | none | **gap** |
| `activities[].name` | `Activity.name` | same |
| `activities[].type` | `Activity.kind` | difference: `WatchTV` `watch-tv`, `WatchDvd` `watch-a-film`, `ListenToMusic` `listen-to-music`, `Custom` `other`; FreeHarmony's `play-a-game` has no type here yet and is refused by the assembly |
| `activities[].devices[]` | `Activity.roles`, one `ActivityRole` per role | difference: a recipe lists a device with its roles, FreeHarmony a role with its device; roles map `Display` `picture`, `Volume` `sound`, `ChannelChanging` `channels`, `PlayMovie` `film`, `PlayMedia` `media`, `PlayGame` `game` |
| a device with no role | none | **gap**: a pass through device, an HDMI switch, has no role in FreeHarmony to be listed by |
| `input` | `ActivityRole.input` | same, by the name the catalogue gives it |
| none | `ActivityRole.powerOnOrder`, `powerOffOrder`, `delayAfterMs` | the compiler's to decide here; a recipe does not state them yet |
| `screen[]` command items | screen `ButtonBinding`s with `inActivity` | difference: a recipe names a command by its label on the device's own screen, FreeHarmony by its position in the definition, `Step.command` |
| `sequences[]` and `screen[]` sequence items | `Activity.sequences` and a binding's `runsSequence` | same: a sequence once on the activity, with entries and keys naming it |
| `sequences[].steps[]`, a device and a command | `SequenceItem.step`, a device and a command | difference: a command by its name against its position in the definition, as for a screen's command items |
| `sequences[].steps[].pause` in tenths | `SequenceItem.waitMs` | difference: tenths against milliseconds, which FreeHarmony already holds to multiples of 100 |
| none | keypad `ButtonBinding`s | an activity's keypad comes from its roles, section 323, and a device's from its catalogue entry; a recipe states neither yet |
| none | `Activity.opensOn` | the Harmony 650 has one start screen; a choice when a family has more |
| `favourites[]` | none | **gap**: FreeHarmony holds no favourite channel, by its own decision that a sequence expresses one |
| `choices` | none | **gap**: the look; `RemoteContent.language` is the start of it, and the words are a choice once a configuration is built rather than patched |
| `settings` | none | **gap**: the remote's own settings, which FreeHarmony asks of the toolkit, `settings` and `setSetting` |

So FreeHarmony can produce a recipe once it holds three things it does not: the catalogue entry behind a
device, the keep on flag, and a pass through device in an activity; plus the choices, which have no
editor there yet. The differences are a converter's.
