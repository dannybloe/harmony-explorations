# Harmony Touch: favourites, settings and pictures

Besides its activities, devices, button maps and infrared protocols, a Harmony Touch receives four more
kinds of thing when it syncs: a **Context** document about its account, a **Settings** document with its
own settings, **three documents its favourite channels are spread over**, and **pictures**, a background
and the channel logos. This page says what the remote does with each. The order they arrive in and how they
are addressed on the cable is [usb.md](usb.md); the documents are Logitech's own data model,
[the data model](../../logitech/data-model/model.md).

What a person holding the remote meets of it is on the model's pages,
[features.md](../../remotes/harmony-touch/features.md) and [display.md](../../remotes/harmony-touch/display.md).

## Favourite channels

**A favourite is a station.** The remote shows the favourites in the order of one list, in the user's
favourites document; the channel number it sends, a channel's name and its own picture are in a second
document, about the device that tunes; and the provider's whole line up, in a third, fills in whatever the
second leaves out.

**In Logitech's documents read, the favourites belong to one activity and one device**: the activity the
account marks as the default for tuning, and the device that activity changes channels with. The firmware
allows more than one: it keeps favourites for every activity marked that way whose roles include changing
channels or controlling a Roku, a Sonos or a speaker, and for a speaker device in device mode; when no such
activity is running, its favourites screen shows those of the first activity of type 1 it finds, with no
stated order among several. Type 1 is `WatchTV` in Logitech's `ActivityType`, counted from `NotSpecified` at
0, and the tuning default in Logitech's documents read was of that type.

**Pressing a favourite sends its channel number as digit presses to that device.** If its activity is not
running, the remote starts it first and sends the number at the end of the start, the way an activity's
own default channel is sent. How the digits go out is set per device on the account, by its channel tuning
settings. Two settings are known:

| the device's channel tuning | what the remote sends for channel 7 | for channel 123 |
|---|---|---|
| the number, then OK | 7, OK | 1, 2, 3, OK |
| three digits, padded with zeros | 0, 0, 7 | 1, 2, 3 |

The two rows are what Logitech's documents held and what the remote's code does with them. **On a Touch the
second row sends exactly that**: a favourite tapped sends its channel as three digit presses to the tuning
device and nothing before or after them, the digits about half a second apart start to start; and one tapped
with no activity running starts the tuning activity and sends its digits after the start's last code. Other
channel tuning settings are not known.

**On the remote**, up to 50 favourites can be held: the add screen refuses a fifty first with a warning, read
in the screens. Reordering them changes only the user's favourites document, and changing a channel changes
the device's as well; each goes up to the account at the next sync, to an address of its own:
`content://1.0/user/` and the document's `id` for the user's, `content://1.0/device/` and its `id` for a
device's, not the address a sync asks for it at. What such a change looks like on the cable is not known.

**Favourites composed by another program are shown and sent as the remote's own.** A user's favourites
document delivered with 200 under a new tag, holding the remote's favourites in another order and a channel of
the line up added first the way the remote's add screen adds an offered one, its station alone appended to the
user's list with no dial position, is committed, and the favourites screen shows them in the document's order.
The added channel's tile shows the number the line up gives its station, and a tap on it with no activity
running starts the tuning activity and sends that number padded by the device's channel tuning; the others send
their own numbers. The remote's own document, delivered back the same way under its old tag, restores the old
order. A tuning device's document or a line up composed by another program is not known.

## Settings

**A sync's Settings document holds eleven named rows**, each a list of values with a default, and the
remote reads nine of them. The firmware also knows `HapticFlag` and `HapticEffect`, vibration, which no
Settings of Logitech's read carried, and the table lists them too:

| setting | what it does on the remote | with no value on the account |
|---|---|---|
| `BackgroundImage` | the background picture, one of nine built into the remote or one of the user's own | a built in picture |
| `UserImages` | the user's own backgrounds, each fetched with a small twin for the picker; the row allows five, a count the remote does not read | none |
| `TwelveHourClock` | the clock in the status bar, 12 hour or 24 hour, and the set time screen | 12 hour |
| `ScreenBrightness` | the screen's backlight, which holds a value to 10 to 100; the fade before the screen sleeps reads the value unheld, so below 4 the fade never ends and the remote never sleeps on battery | 85 |
| `ScreenTimeout` | seconds before the screen goes to sleep, which it does not do on USB power; a value is not clamped, so 0 is a sleep timer due at once after every wake, and the lock screen uses half of it | 10 |
| `ScreenLockFlag` | the lock screen, shown when the screen fades out | off |
| `EditLock` | locks the Remote, Devices and Activities menus and the gesture editor, and not its own switch | off |
| `KeyBrightness` | the keys' backlight; a value from the account is taken from 5 to 100 and turns the light off below 5, where the remote's own slider starts at 10 | 35 |
| `AccelFlag` | whether the motion sensor reports, on hardware that has one | on |
| `HapticFlag` | vibration, offered only on hardware that reports a vibration motor; in no Settings of Logitech's read | on |
| `HapticEffect` | the vibration's effect; in no Settings of Logitech's read | `"13"` |
| `IsWiFiEnabled`, `TimeZoneFlag` | nothing: neither name occurs anywhere in the remote's software, searched with its exact case | |

The defaults are the firmware's. Three settings the firmware knows are in no Settings of Logitech's read:
`HapticFlag` and `HapticEffect`, vibration, offered only on hardware that reports a vibration motor, and
`ActivityPressDuration`, which no screen asks for. **A change made on the remote can only edit a row the
account already has**: for a setting missing from the account's document, nothing stores what is chosen on the
remote, and the firmware's default is what it reads again. Whether the remote shows a vibration or motion
setting is not known.

**What Logitech's service writes for an account is not the firmware's defaults on every row.** Its Settings
states a value on five rows, each the same as the row's own `DefaultValue`: the clock in 24 hour form, the lock
screen on, the edit lock off, the keys' light at 35 and the motion sensor on; and it states the screen's
brightness and its timeout with no value and no default, so the remote takes the firmware's 85 and 10 seconds
for those. Two of the five differ from the firmware's own, the clock and the lock screen, so a remote on such
an account shows a 24 hour clock and the lock screen. Whether the service writes the same for every account
and region is not known.

On the remote the timeout is a slider from 1 to 30 seconds and the screen and key brightness are sliders from
10 to 100 each, with a warning past 95 that a brighter screen and keys drain the battery faster; a setting of
100 is the display backlight's step 26 and the key light's step 42. What the settings screens offer is
[the model's display page](../../remotes/harmony-touch/display.md#the-panel).

The document's own fields: `RemoteName` is the model name on the About screen, the firmware's own when
empty; `UserImageBucketUri` is where the user's backgrounds are fetched from.

**A Settings delivered in a sync acts at the sync's end, with no restart, for most rows.** When a sync is
committed the screens empty their copy of the documents, show the sync complete screen and then set the screen's
and the keys' backlight, the timeout, the clock's form and the background from the new Settings; the lock screen
and the edit lock are read each time they are needed. Vibration and the motion sensor are set only when the remote
starts and when they are changed on its own screens, so a sync's value for either acts at the next start. On a
Touch, a Settings composed by another program with the screen brightness at 20 and the timeout at 30 seconds,
delivered with 200 under a new tag, is committed, and before any restart the screen is dimmed and, off the cable,
dims about 30 seconds after a touch; the remote's own Settings delivered back brings its brightness and timeout
back. The moment within the sync's end at which the backlight changes rests on the reading.

**Two values cost more than one screen**. A screen brightness below 4: the backlight holds the level to 10 to
100, but the fade before the screen sleeps counts down from the level's backlight step, one step every 50 ms, and
stops only when the count reaches 0, so a level whose step is 0 starts the count at 0, passes it, and the remote
never finishes fading and never sleeps on battery; a touch cancels the fade and the next timeout starts it again.
A timeout of 0: the value times 1000 goes to the sleep timer with nothing holding it, and a timer is due at the
clock plus its interval, so the screen fades and the remote sleeps right after every wake; what a person sees
then is inferred.

## Context

**Six of Context's 21 fields act on a Touch**, and a seventh goes into its usage report:

| field | what it does |
|---|---|
| `AccountId-` | the account number in the address of every document the remote hands up |
| `HouseholdUserProfileUri` | the address of the user's favourites document; without it the remote asks for no favourites at all |
| `Language` | the language of the screens, the part before the `-` |
| `Email` | shown as the user name on the account screen, in place of the provisioning user name |
| `InstallerId` | set means an installer's remote: the activity tutorial is not offered, and the usage report says professional |
| `SetupSession` | its `Type` 0 marks the setup complete; its `SetupType` `"321"` hides the activity tutorial |
| `CountryCode` | the country in the usage report |

**Eight are read by nothing**: `GlobalRemoteUri`, `HouseholdId-`, `KeyboardLocale`, `RemoteJid`,
`CustomerId` and `HouseholdDeviceProfileUri` occur nowhere in the remote's software, and no code reads the
document's `ConfigVersion` or `Mode`, which rests on the decompiled engine: the screens' own `ConfigVersion` is a
counter of theirs, not this field. **The other six are read only by code for a hub, for a network client or for
pairing**: `AccountUri` addresses a hub's home control document, `Locale` feeds a hub's sunrise and sunset and the
time zone screen of a Touch tethered to a hub, `DataConsent` and `LatestSLAAcceptedDate` are echoed to a network
client, and `Name` and `LatestSLAAccepted` are read by the pairing and firmware check code. Whether any of that runs
on a Touch synced over USB is not known.

Five of the 21 are not in Logitech's data model as this reference holds it: `CustomerId`, `DataConsent`, `Email`,
`LatestSLAAccepted` and `LatestSLAAcceptedDate`. The Context Logitech's client writes to a Touch carries 21 names,
each of the 16 of the `RemoteContext` entity among them and these five beside them, and arrives the same in every
sync of Logitech's read.

**A Context composed by another program is stored and reported.** One built from a description of the seven fields
above, each as the remote held it, and the other fourteen carried, so equal in content and key order to the remote's
own, delivered with 200 under a new tag, is committed; the remote's configuration hash, which joins Context's tag,
carries the new tag afterwards, and its own Context delivered back under its old tag restores the old hash. **A
Context of the seven fields alone is taken**: one with only the seven above, each the account's own value, and none
of the other fourteen, delivered with 200 in a set built from nothing, is committed, the hash carrying its tag, and
every activity of that set starts and ends afterwards. What the account screen shows, and whether the activity
tutorial is offered, with that Context are not known, and neither is what a Context whose seven values differ from
the remote's does.

### What `Language` holds

**One of thirteen values, as Logitech's client writes them**: `en-US`, `da-DK`, `de-DE`, `es-ES`, `fi-FI`, `fr-FR`,
`it-IT`, `nb-NO`, `nl-NL`, `pl-PL`, `pt-PT`, `ru-RU` and `sv-SE`, one for each language the screens have words in,
each the language and the country the client pairs with it. The client offers these thirteen as the remote's language,
keeps the one chosen as the account's remote language, and sends it to the remote in `setup.setlanguage` before every
sync. It asks for one before a sync while the account holds none, and English is `en-US` in its list, by Logitech's
client. **The country is the client's pairing**: the screens read only the part before the hyphen, and the account's
own country goes in `CountryCode`; choosing a language changes neither `CountryCode` nor `Locale` nor
`KeyboardLocale`, by Logitech's client. The screens take the part before the last hyphen and load the file of words of
that name, so any country after a language they have words in gives the same screens. That Logitech's service copies
the account's remote language into `Language` is not in the client and is not known.

## Pictures

**Every picture is fetched again at every sync but the channel logos from the line up**, and in Logitech's syncs
read those too. Such a logo is skipped while an expiry stored with it has not passed, and the expiry comes from a
`cache-Control` field on the answer, which no answer of Logitech's read carries; so a logo is given no expiry and is
fetched every time. The background, its twin and an uploaded channel logo have no such rule; each is asked for with
the entity tag the remote holds. Before the pictures are asked for, every picture already held is carried into the new
set, so one that fails to arrive keeps its old copy. **That carrying takes every stored PNG, whatever names it**, so a
picture at an address no favourite names any more is carried into every later set for good. With no picture asked
for, none is carried; a set with no activity still asks for the settings' user backgrounds, and across one a Touch
keeps every picture it holds, [answering a sync](answering-a-sync.md#the-smallest-set-of-documents). **Pictures the
remote holds are asked for with their tags**, exactly the tags they were delivered with, where the sync that delivered
them asked for every one untagged; answered 304, the remote keeps them and commits the set.

**A picture delivered with 200 at the address of one the remote holds replaces it.** A logo drawn by another program,
a 54 by 54 PNG, delivered under a new tag at the address of a station logo the remote holds, is stored, drawn on the
favourite tile that names the station, and asked for with that new tag in the next sync; the remote's own picture,
delivered back the same way, is asked for with its old tag in the sync after.

**A user background at an address of another program's is asked for, stored and drawn.** A Settings naming such a
background in `UserImages` and `BackgroundImage` and such an address, which nothing serves, in `UserImageBucketUri`,
makes the screens ask for the picture and its twin at that address, without a tag, since the remote holds neither;
delivered with 200, both are stored and drawn as the background, and the remote's other backgrounds are carried beside
them, asked for again with their old tags once the remote's own Settings is back. Whether such a background is in the
picker, and the remote's own out of it, is not known.

**A drawn picture is kept by its file's path.** The screens keep decoded pictures in one cache of 6 MiB keyed by the
picture file's path, which drops the least recently used when it is full and which nothing else empties. So a
picture replaced at the same path can be drawn from its old decoding until it is pushed out or the screens restart; a
picture replaced on a Touch shows the new drawing at once, and an old drawing kept has not been seen.

**What is asked for, in order**:

1. each of the user's backgrounds in `UserImages`, and its twin, from `UserImageBucketUri`
2. for each favourite in the order shown: the channel's own uploaded picture when it has one; otherwise
   the station's logo, unless the channel was added by hand, which then has no picture
3. the logo of each popular channel in the line up, which the remote offers when a favourite is added on
   it; at most 25, a cap read in the screens

**The favourites the order follows are the ones answered earlier in the same sync**: with a user's document of new
order delivered with 200, the added channel's logo is asked for first of the logos, where with the old document it
comes among the popular channels'.

In Logitech's sync that carried pictures, the background was 240 by 320 with a 60 by 80 twin, a station logo 54 by
54 and an uploaded logo 54 by 44, all PNG; the remote asks for logos at 54 by 54. A background appears in the remote's
picker only once its small twin is stored, read in the screens.

## The documents

The rest of this page is the documents field by field, for whoever reads or builds them.

### Where each is kept

Everything lands in `/data/resources/` on the remote, beside the six configuration documents, with an
entry in `index.json` holding its entity tag, its type and its expiry; during a sync it goes to `/data/tmp/`
first. **A picture answered without an entity tag is not saved, and a favourites document answered without
one aborts the whole sync**: the write handler aborts the sync over a failed answer to anything but a picture.

| what | the address the remote asks for | the file it is kept as |
|---|---|---|
| Context | `harmony://Remote/<remote>/Context` | `Context.json` |
| Settings | `harmony://Account/<account>/Remote/<remote>/Settings` | `Settings.json` |
| the user's favourites | `content://1.0/user;` and Context's `HouseholdUserProfileUri` | `ContentUser.json` |
| a device's favourites | `content://1.0/device;` and the device's `DeviceProfileUri` | `CD_` and the device's `ContentProfileKey` |
| the provider's line up | `content://1.0/service/` and the service id | `CS_` and the service id |
| a user background | `UserImageBucketUri` and the name in `UserImages`, and the same with `_small` before `.png` | the file name |
| a station logo | `content-image://1.0/station/<station>/image;maxX=54;maxY=54;type=png` | the station id and `.png` |
| an uploaded channel logo | `content-image://1.0/image/<image>;maxX=54;maxY=54` | the image's name |

The addresses of the three favourites documents a Touch asks for are these, built from the documents named; the
file names are the remote's code.

### Which favourites documents are asked for

The user's document is asked for when there is a favourites activity or a speaker and Context names the
household user profile; a device's document for the favourites device of each favourites activity and for
each speaker, device types 19 and 33; a line up for each favourites activity's service, which is the first
key under the device's `ContentProfileKey` in the user's document, skipping an antenna only service, named
in braces, and the Roku, Sonos and Heos ones. In Logitech's documents read, that made the tuning device's
document the only device document asked for, though every device carries a profile address. **With no activity
none is asked for**, and a commit keeps only what its sync asked for, so by the reading such a set drops every
favourites document the remote held, [answering a sync](answering-a-sync.md#the-smallest-set-of-documents).
**The same holds with activities and none of them a favourites activity**: with the one favourites activity
left out, another activity still changing channels with the same device, the remote asks for no favourites
document, and after the commit offers no favourites anywhere; a later set that holds the three documents is
asked for each and shows them again. Whether the stored documents themselves are deleted is not known.

**On a Touch synced through a computer all three kinds are asked for without an entity tag, every time**: the
remote's screens ask for them, read each document's file before its tag, and during a sync read files from the
set being gathered, where no favourites document is yet. So an untagged favourites request says nothing about
what the remote holds, and an answer of 304 makes it keep its own copy, [answering a
sync](answering-a-sync.md#the-entity-tag-an-answerer-sends). On a Touch, a favourites document answered 304 with a
new tag leaves the remote showing its favourites after the commit, and a user's favourites document delivered with
200 and a tag, committed and shown, is still asked for without a tag in the syncs after.

### The user's favourites document

| field | what the remote does with it |
|---|---|
| `id` | the address the document is handed up to, `content://1.0/user/<id>` |
| `preferences.<ContentProfileKey>.<service>.stations` | **the favourites, in the order shown**; each station is its `id` alone |
| `location` | not known; its `postalCode` occurs nowhere in the remote's software |
| `user_profile_uri` | nothing, it occurs nowhere in the remote's software; it equals Context's `HouseholdUserProfileUri` |

In Logitech's documents read: one device key, one service, and the stations in exactly the order of the device
document's dial positions; no dial position in the user's document. The rest is the remote's code.

**An empty list of stations is no favourite, and the line up is still asked for.** The screens take a missing list of
stations or of dial positions as an empty one, and a favourites screen whose list is empty shows that there are no
favourite channels, with an entry in its menu to add one; the service is still the first key under the device's
profile key, so the line up of that service is still asked for and offered when one is added. This is read in the
screens and not seen on a remote.

### A device's favourites document

| field | what the remote does with it |
|---|---|
| `id` | the address the document is handed up to, `content://1.0/device/<id>`, a different id from the user document's |
| `services.<service>.dialPositions` | one per favourite: |
| `station` | which station it is |
| `number` | **the channel number that is sent**, as text of digits |
| `name` | the name, before the line up's short name; on no tile, and not in the list favourites are reordered and removed in either, below |
| `image` | an uploaded logo, shown in place of the station's |
| `added` | true for a channel added by hand: its number, name and picture come from here alone and it gets no station logo |
| `device_profile_uri` | nothing, it occurs nowhere in the remote's software |

For a channel from the line up the dial number equals the line up's number for that station; a channel
added by hand is in no channel of the line up. What is left out of a dial position is filled from the line up:
the number, the short name, and the station's logo.

**A channel with no picture shows its number in the picture's place.** Each tile on the favourites screen is drawn
from the dial position its station finds: the channel's own uploaded picture, or else the station's logo, and where
the remote holds neither, the dial number in a large face where the picture would be. Under every tile the number
again, small. The name is drawn on no tile. So a channel added by hand with no `image`, which asks for no picture, is
a tile showing its number twice: on a Touch a channel added by hand as 7 with the name News shows 7 twice, large and
small, and no name, and a tap from no activity starts the favourites activity and then sends the number padded to the
three digits the device's tuning states, 0, 0 and 7. **Nor does the list favourites are reordered and removed in show
the name**: with the name News in the device's favourites document, that list shows the rows by their numbers, 7, 123
and 07, and 07 tapped from no activity sends 0, 0 and 7. Which field that list draws a channel added by hand from is
not read in the firmware.

**Two dial positions with one station, or two with one number, are read as one.** For a channel added by hand the
details shown and sent are those of the first dial position naming its station; the add screen refuses a number a
favourite already has, moving that favourite to the end instead; and removing or changing a favourite removes the
first dial position with its number. So a writer refuses a set holding either before a sync, since the remote would
show, send or remove another favourite than the one meant.

### The provider's line up

`channels` is the line up, each a `number` and a `station` with an `id`, a `shortName` and, on some, a
`fullName`; a `popularRank` marks a popular channel. The remote reads those: the number and short name to
fill in a favourite, the station id to match it and to name its logo, and the full name and rank for the
popular channels offered when a favourite is added. The document's `operatorName`, `msoId` and `lineupId`
occur nowhere in the remote's software; whether it reads its `name`, `serviceType` or `location`, a station's
`attributes` or a channel's `popular` flag is not known. In Logitech's documents read no two channels share a
number, and a station can be on more than one.

### How a favourite becomes key presses

Read in the remote's engine as decompiled; the engine ships compiled, so only the names it uses are matched
against the image:

1. A tap on a favourite asks the engine to change channel to its dial number, or to start the favourites
   activity with that channel when it is not running; then the channel is sent once the start's commands
   have gone.
2. The engine picks the device the request names; otherwise the running activity's first role device in
   this order: Roku, Sonos, app, speaker, then **channel changing**; and when the device that names is not
   found, the activity's default device.
3. For an infrared device, a number holding anything but digits, `-` and `.` is refused. Then the device's
   `ChannelTuningFeature` shapes it: its `StartActions`; the number, padded with leading zeros to
   `FixedDigits` (none when it is null), with `GreaterTenActions` before a two digit number of 10 or more
   and `GreaterHundredActions` before a number of three or more digits of 100 or more; its `FinishActions`.
4. Each digit is the device's command named after the digit, sent with the device's inter key delay. A
   number holding `-` or `.`, or a device with no channel tuning feature, is sent character by character
   without the padding. An action whose command the device lacks, an empty name included, sends nothing.

In Logitech's documents read, on the tuning device, for the two choices in the table above:

| the choice | `FixedDigits` | start, greater than ten, greater than hundred | finish |
|---|---|---|---|
| the number, then OK | null | none | one press of `OK` |
| three digits | 3 | one press each, with an empty command name | one press, with an empty command name |

### Settings, field by field

`Settings` holds four fields, `DefaultImageBucketUri`, `RemoteName`, `Settings` and `UserImageBucketUri`,
and each row is `Name`, `SettingId`, `Values`, `DefaultValue`, `MinCount` and `MaxCount`, exactly
Logitech's `RemoteSettings` and `RemoteSetting`, in the same eleven rows in the same order in every Settings of
Logitech's read. The remote reads only `Name`, the first of `Values` (every value of `UserImages`) and, for a yes
or no setting, `DefaultValue`: `SettingId`, `MinCount` and `MaxCount` occur nowhere in its software.

**How a value is read**:

* a yes or no setting (`TwelveHourClock`, `AccelFlag`, `ScreenLockFlag`, `EditLock`, `HapticFlag`) is its
  first value, or with none the row's `DefaultValue`, as `"true"` or not
* a number (`ScreenBrightness`, `ScreenTimeout`, `KeyBrightness`, `ActivityPressDuration`) is its first
  value; **the row's `DefaultValue` is never consulted**
* when that leaves nothing, or the row is missing, the firmware's default in the table above; except that
  `HapticEffect` is made text first, so a row present with no value gives the text `nil` and not `"13"`

So the two rows of Logitech's Settings with no value and a null default, `ScreenBrightness` and `ScreenTimeout`,
take 85 and 10. The backlight is set to the screen level scaled to 26 steps, and the keys' light to the key level
scaled to 42, each rounded down.

**How a value is written**: a change on the remote replaces the row's first value and hands the whole document
up when the value changed or the screen asks for it; it adds no row. Four settings screens ask: the brightness
screen when its slider ends away from where it opened, since the slider writes each value in place as it moves,
the edit lock and motion sensor screens when their switch changed, and the set time screen after any touch of the
clock or its 12 hour switch, the time alone included. The hand over is [usb.md](usb.md). A Settings document saved
that way carries no entity tag, so the next sync asks for Settings untagged and gets the whole document; in a full
sync of Logitech's after settings were changed on the remote, Settings was the one document asked for without a
tag, and the answer to the hand over carried a tag.

**A background** is drawn from `/data/resources/` when its name is in `UserImages` and from the nine built
in pictures otherwise. A chosen background that is neither is fetched from `DefaultImageBucketUri` with its twin,
and then looked for among the built in pictures, which would not find it; read in the screens, not seen on a
remote.

### The expiry rule

The expiry stored with a document or picture is the remote's clock when the answer arrived plus the
`max-age` of the answer's `cache-Control` field, and there is none without the field. Only three kinds of picture
consult it: a station logo and a popular channel's logo, which are not asked for while it lies ahead, and a Sonos
or Heos favourite's picture, which is asked for regardless. None of the 19 documents and pictures Logitech's client
wrote to the remote in a full sync carried the field.

## Not known

* Anything on this page beyond what is stated as seen on a Touch's screen or heard from its lamp: what the
  remote does is its code.
* Channel tuning settings other than the two above.
* What a change of favourites made on the remote looks like when it is handed up.
* Whether the code that reads Context's other six fields runs on a Touch synced over USB: the hub,
  network client, pairing, discovery and firmware check code, which decides whether `AccountUri`,
  `Locale`, `DataConsent`, `LatestSLAAcceptedDate`, `Name` and `LatestSLAAccepted` act.
* Whether a Touch reports a vibration motor or a motion sensor.
* Whether Logitech's other client, MyHarmony, sends `cache-Control`, which would let a logo expire.
* More than one favourites activity, a speaker, a Sonos, Roku or Heos device, and an antenna only service.
* The other products that run the same firmware image, where the screens differ by skin.

## Where this is in the firmware

All in the screens of firmware 4.15.330:

* **A channel's tile**: `newChannelImage` in `opt/luadraws/juniper/style.lua`, which takes the dial position from
  `getFavoriteDialPositionDetails` in `opt/luadraws/appscommon/harmony.lua`, draws a label of the dial number where
  the picture's path resolves to nothing, and adds the small number label under the tile on the favourites screen.
* **An empty list of favourites**: `getStations` and `getContentDeviceDialPositions` in
  `opt/luadraws/appscommon/favoritesmanager.lua` give an empty table for a service holding no list, and the
  favourites screen of `opt/luadraws/juniper/favoritechannel.lua`, for a list of length 0, shows
  `noFavoritesScreen` with an `add` entry in its menu; `updateInfoFromContentUser` takes the first service key
  under the profile key whatever its list holds.
* **Two dial positions read as one**: `getFavoriteDialPositionDetails` in `opt/luadraws/appscommon/harmony.lua`
  returns at the first added dial position with the station; `findDuplicate` and `removeEntryInDialPosition` in
  `opt/luadraws/juniper/favoritechannel.lua` compare the number and act on the first match.
