# Harmony Touch: answering a sync in place of Logitech's server

A Harmony Touch does not take a compiled configuration from a computer. It asks for its own documents and
pictures, one at a time, and something on the other end of the cable answers; with Logitech's software that
something is Logitech's own client, which fetches each answer from Logitech's service and hands it back,
[usb.md](usb.md). This page is what the remote checks of those answers, and so what a program other than
Logitech's has to produce to answer a sync itself.

**Everything here is read in the remote's firmware, production build 4.15.330, and seen in syncs of Logitech's
client and in syncs answered by another program on a Touch**; the preview build's engine is not read for this
page. Where a rule is what the firmware does with an answer and has not been seen on a remote, or has only been
seen to hold for Logitech's own answers, the page says so. Which check a function makes first is the decompiled
reading of the engine.

## A sync, end to end

A sync is a conversation the remote leads: the host starts it, then keeps asking the remote what it wants and
handing back the answers, until the remote says it is done. Every step is one request line written into
`/sys/hlapi` and its answer read back, [which request names act](#which-request-names-act). In order:

1. **Read the provisioning**, `setup.account?getprovisioninfo`: the account and remote numbers the remote builds
   its documents' addresses from, and the provisioning mode, 0 on a Touch synced by Logitech's client; the SDK's
   answerer goes no further on any mode but 0 or 1, the two a Touch synced through a computer runs in,
   [setup](api/setup.md#setupaccount).
2. **Take the remote's own changes first**, `setup.syncRemoteChanges`, then read its request list and answer it
   until it asks for `proxy://Finished`. Each change is the whole document changed on the remote's screens, as a
   `put` with no tag; the host keeps it and answers it 200 with a tag, and with nothing changed the first list
   holds the finish alone. **Skipping this step loses those changes**, since the next step empties the queue that
   holds them.
3. **Start the sync**, `setup.sync`: the remote queues the six configuration documents, each with the tag of the
   copy it holds.
4. **Read the request list, `proxy.request?read`, and write the answers, `proxy.response?write`, again and
   again**: the six first, then the favourites documents one list at a time when the remote has a favourites
   activity, then the pictures it wants in one list. A list can be empty between them, so an empty list means
   nothing; keep reading. Each write of answers is announced first by its length,
   [below](#what-the-remote-checks-of-an-answer).
5. **The remote commits by itself.** Once its screens have the content and the pictures they asked for, they
   commit the set, and only then does `proxy://Finished` appear on a list; answer it 200 and stop. `proxy://Abort`
   instead means the set was refused and the remote kept the one before,
   [how a sync aborts](#how-a-sync-aborts-and-how-an-answerer-learns-of-it).
6. **Confirm**, `harmony.engine?getconfighash`: the tags of four of the six as the remote now holds them,
   [which request names act](#which-request-names-act).

**Logitech's client also writes the time into `/sys/time`**, which the remote refuses, and a sync answered without
that write is committed; so is one without the client's file resets. A committed sync goes through four to nine
request lists: eight in most, nine with a device added or taken out, the extra one an empty list between the user's
favourites and the device's, and four with an empty configuration. **The screens take part only while the remote
is powered over USB**, so on any other power source nothing commits; a host can read the source before it starts
and refuse, [how a sync aborts](#how-a-sync-aborts-and-how-an-answerer-learns-of-it).

## The remote cannot tell one answerer from another

The remote names no server, asks for no certificate of whoever answers, and checks no signature on a
document. The addresses it asks by are logical, `harmony://...`, and whoever answers resolves them; its own
certificate travels the other way, inside the request that pairs it to an account, for the service to judge.
**On the Harmony Touch a further check is switched off as well**: its host name is `juniper`, and on that name
the engine's default verifier accepts every command asked of it, so none of the commands on this page meets a
token, a policy or a scope. A command may still carry checks of its own before that one, such as whether the
remote is provisioned or a sync is already running, and the hubs, which run the same engine under other host
names, take the verifier's other branches, which are not described here. So another program can answer every
request a sync makes, and the remote takes the answers as it takes Logitech's.

**What binds the remote to an account is nothing more than two numbers it carries itself**, the account and
remote numbers it builds into the addresses of its own documents. An answerer reads those off the remote and
echoes them, and may put anything behind them. The remote's own safety rests on the service it talks to, not
on anything it verifies; the SDK writes to a Touch only through a rail of its own,
[the Touch's usb.md](../../remotes/harmony-touch/usb.md#what-this-library-does-with-a-touch).

## What the remote checks of an answer

It does not check a document's contents, and it does check the envelope around it.

**The address is matched exactly.** An answer is paired to the request that asked for it by its address,
character for character; an answer for an address the remote did not ask for finds no pending request, runs
nothing and is dropped. So an answerer cannot push a document the remote did not ask for, and an answer whose
address has been rewritten, an absolute web address for a logical one, is ignored. The order of the answers does
not matter, and all of a list may arrive in one write or in several; the configuration is reloaded on whichever
answer is the last one still outstanding. Every answer Logitech's client writes names an address the remote asked
for.

**The status is read as text, and only some values pass.** For one of the six core documents a status of
200 or 304 is taken and anything from 400 up aborts the whole sync; a favourites document aborts the same
way but for one allowed 404, on the user's own favourites; a picture's failure is logged and never aborts. An
answer for a document or a favourites document with no status makes the remote's handler raise an error before
the answer is looked at: the write is answered 500, nothing aborts and the request stays outstanding; a picture
with no status is not saved and aborts nothing. Every answer of Logitech's client read carries a status of 200.

**A 200 needs an entity tag.** For any of the six a 200 must carry a non empty tag, the one exception being
an activity list that holds no activities, which is how the firmware expects a fresh account to look; a
favourites document needs a tag on every answer, a 304 and a 404 included, **or the whole sync aborts**, since
the write handler aborts the sync over a failed answer to anything but a picture; and a picture without one is
not saved and aborts nothing. The tag is otherwise opaque: stored as given and sent back as given. Logitech's tags
are shaped like the identifiers it uses elsewhere: in two syncs down, 25 tags of five groups of hexadecimal digits
joined by dashes, 33 to 36 characters long, none a random identifier of the common version 4 form. The remote takes
tags of another form as well, [the entity tag an answerer sends](#the-entity-tag-an-answerer-sends).

**A long answer is announced first.** An answer longer than one write is announced by a `Content-Length`
line before the write that carries it, and the remote's local listener gathers the following writes until it
holds at least that many bytes before it acts on them; the announcement belongs to the write of an answer
and to no other request. Logitech's client announces every answer write, short ones included, and the largest
single answer write it was seen to send carried 571560 bytes.

**The number announced falls short of what the remote counts.** The listener counts the line from the
request's name on, and takes the announcement's text wherever it sits in a line. Logitech's client announces
the length of the `responses` argument alone, as written, which is the line less its name, `&sessionId=`, the
session id and `&responses=`: 101 to 104 characters short over the twelve announcements of three syncs read. The
client writes a long line in chunks of 31000 characters and the remote hands each chunk to the listener as it
arrives, read in its native program, so for a line of more than one chunk the listener holds the announced number
**one chunk early when the last chunk is no longer than that shortfall**, and acts on a line whose `responses`
stops short, which the engine answers as JSON it cannot decode; the last chunk then arrives as a line of its own.
In the syncs of Logitech's read, four writes went in more than one chunk and the shortest last chunk was 2276
characters, so none met it. An answerer that announces a number the listener can count to, or never ends a line in
so short a chunk, avoids it. The whole line's length is that number: the listener answers each chunk with a request
for more while it holds fewer characters than announced and acts once it holds at least as many, so it acts exactly
as the last chunk arrives, whatever that chunk's length. **The SDK's answerer announces the whole line's length**,
where Logitech's client announces the `responses` argument. A Touch acts on such writes shorter than one chunk, and
on a write of 571577 characters in 19 chunks with a last chunk of 13577 it acts once, on the whole write, its reply
naming the write. A write whose last chunk is no longer than the shortfall has not been sent with either number.

**The write that completes the six is answered late.** The remote acknowledges each chunk of a write of answers at
once, in under half a second, but holds back its reply to the last chunk of the write that carries the last of the
six configuration documents until it has stored the set and reloaded it: 4.6, 7.6 and 4.8 seconds in three syncs of
Logitech's client, the last of them on a write of one chunk, while the last chunk of every other write came back in
under half that time. So the wait follows the reload and not the write's size, and a host has to wait for that reply
far longer than for any other. **A reply that names the write is the one that counts**: the remote's listener
answers a chunk it is still gathering with a request for more, above, and its reply to a write it acted on carries
status 200 and names the write in its `mime`, `vnd.logitech.proxy/vnd.logitech.response?write`, as every reply to a
write of answers does in a committed sync.

## What the remote does not check, and why an answerer still has to be careful

The remote does not check that a document holds what the reader of it needs. A document that is valid but
missing a field the reader requires is saved, and the failure comes later, when the engine reads the new set
and the reader raises an error inside it. So an answerer carries the reader's requirements itself, the way a
writer for the older remotes refuses an impossible sequence rather than warning about it. What each document must
hold is the "what a writer must carry" section of its own page,
[devices and infrared](devices-and-infrared.md#what-a-writer-must-carry) and
[activities and buttons](activities-and-buttons.md#what-a-writer-must-carry); at the least, each of the four
documents the engine reads must hold its top level array, which may be empty, and the settings document its
own. **So must three lists inside them**: each device's `DeviceFeatures`, each button map's `Buttons` and each
sequence's `Actions`, which the reader walks without testing them first, where it does test the lists it can meet
as null, such as an activity's roles or a map's sequences. A null in one of the three probably stops the reader as
a missing one does, which is inferred from those tests rather than read in the decoder.

**So must every entry's type name, `__type`, wherever the reader tells entries apart by it.** The reader finds
out what an entry is by searching its type name for a kind's name, and on these entries it searches without
testing first that there is one: a device's features, the actions a feature carries, an activity's roles and
its start and end steps, a button map, its buttons and every step of every sequence in it. An entry there
without a type name, or with one that is null, true or false, an object or an array, makes the reader raise,
and so does an entry that is not an object at all, since the name is read off it. Which of a feature's action
lists are read depends on the feature's own kind, and a state's values are read only for two kinds of action set,
so a list the reader never reaches does not matter. **A number is searched as its digits and does not raise**,
and **an unknown name raises nowhere**: it is logged, or the map or button is kept under an empty name, or the role
is stored as it stands. A button's three actions are the exception that tests first: an action without a type
name, or with `false`, is passed over and gives the button nothing for that press. **The protocol list does not
need one**: a protocol's type is compared for equality with three names, and anything else, a missing one
included, is logged. In Logitech's documents every entry on those paths carries its type name, and the protocols
are the only entries carrying one that the reader does not search.

**And so must every other field the reader leans on without a test**, which is most of them: the load
computes with some, lowers or searches others as text, keys tables by more, and walks lists inside entries.
Each of these makes it raise, with the same end as a missing list:

* **an entry that is not an object** on a list the reader walks without telling entries apart: a device, an
  activity, a device's command, an input, a map's sequence, a protocol's segment, a segment's encoding and
  each pulse or space of one; a protocol or a state value only when it is null, a number or a boolean, since a
  string or an array there reads as an empty entry;
* **a value that is not a number** where the reader computes with it or sorts by it: a device's `DeviceType`
  and `Transport`, a command's `TransportType`, an activity's `ActivityGroup`, a delay step's `Duration` on an
  activity and in a sequence, the three orders a list is sorted by (`ActionOrder`, a sequence step's `Order`,
  an input's `InputOrder`), and an IR protocol's `CarrierFrequency`, a code segment's `TotalLength`, an
  encoding's `BitType` and a pulse's `Value`. Lua's arithmetic would take a string of digits, but a sort
  never does;
* **a value that is neither a string nor a number** where the reader treats it as text: a command's `Name`
  and `Raw` (null passes for `Raw`), a device's `Manufacturer`, its `Model` when set (null counts as set), the
  `CommandName` of a command step, a key's command or a sequence's command step and a feature action's
  `IRCommandName` when set, an activity map's `ButtonMapIdentifier`, an IR protocol's `Name` and each
  segment's name that differs from it;
* **a field the reader keys a table by, absent**: an input's `InputName` and `InputOrder`, a state value's
  `StateValueName` when its actions are read, a device, activity or root map's `ButtonMapIdentifier`, and a
  key's or screen entry's name (`ButtonKey`, `MenuItem.IndexInMenu`) when the button ends up with an action;
  and a screen entry's `MenuItem` and an IR segment's `Payload`, which it reads through;
* **a list that is not one**: an IR protocol's `IRSegments` and `CodeSegments` and a payload's `Encodings`
  always; a device's `Commands`, each list of pulses and a home control action's `Targets` when set;
* an activity's `Alternatives`, when it is text, that decodes to a number, a boolean or null; and a device
  the remote's start takes for a Wii, by its transports and its Bluetooth protocol's name, with no power
  state.

A protocol of any type but `IrProtocol` is read for its id and name alone and raises on nothing else. **The
start's compatibility pass**, which walks the channel changing activity's roles with no test, runs only when a
favourites file of a name that firmware older than 3.4 wrote is still present; no sync of this build writes one,
and a committed sync from the account replaces the stored folder with the documents it answered, so a set
delivered by a sync never meets it.

**The remote's screens read the same documents, and some of their raises cost the whole remote.** The screens are
a program of their own and catch a raise in a tap, a key, a timer, a drawing and each turn of their main loop, so
most of their raises cost one screen or one key. Four cost more:

* **their program ends at every start**, before anything is drawn, on a background setting whose value is not
  text, a settings row that is not an object or states no list of values, the user's pictures stated as text, a
  language in the Context that is not a language and a country joined by a hyphen, an account id in the Context
  that is set and not text, which the screens join into the address of every document they read, a channel
  line up with no list of channels, a channel that is not an object or a ranked channel with no station or a
  station id that is not text, and a favourites document that is a number or `true`;
* **the error screen at every start, whose one way on is a factory reset**, on an activity whose list place
  `ActivityOrder` is not a number, whose `Name` is not text, whose picture `ImageKey` is set and not text or
  names a picture with no text `BaseImageUri`, a television or channel changing activity with no list of
  roles, a channel changing activity with no id, a device with no id, and favourites whose entries are not
  objects or whose stations, numbers, names or pictures are not text; and on an account with no activity on
  the home list, where device mode is the first screen, a device whose `ParentDeviceModel` is not text or a
  device's screen entry whose index is not a number;
* **a sync that is never committed**, the screens raising after the engine has loaded the new set and before
  they send the commit, on pictures of the user's or their addresses that are not text, a household address
  that is not text, an activity picture address that is not text, and a device's favourites without their
  services or dial positions;
* **the screens deaf to the engine until the remote restarts**, a raise inside a notification from the
  engine, after which the screens never read that connection again, so no sync, activity, key or firmware
  notification reaches them and a later sync waits on them. The notifications that read a document are an
  activity finishing starting, whose pages the screens build inside it, an activity starting, the help
  screen's replies and a sync's end. The values: a Context `SetupSession` that cannot be read into; an
  activity with no list of roles, a role whose device id is not text or whose input is a number or `true`; a
  device id that is not text or that holds `(`, `)`, `[` or `%`, which the screens search with as a pattern; a
  Bluetooth device whose model is not text, and a Bluetooth device other than a Bluetooth keyboard whose model
  is none of the seven the screens have a connecting picture for; on an activity's map, a screen entry whose index
  is not a number, a screen entry of the command page whose press cannot be read into or states no type name, a hard
  key with no name, and with sequences in the map a press without a type name; a number pad entry whose command
  name reads as a number with no key on the pad; a hard key on the root map whose name is not text; and on the
  map of an activity whose start screen is the gesture pad, sequences that are not a list or one without an
  id, a gesture's action without a type name or of a kind the pad does not name, a gesture with no held form
  holding a long press, and a play and pause with no device of the activity's main role with a map. That a
  later sync then waits rather than aborts is inferred.

**Every place of those four is refused by the SDK's check before a sync**, and so are a device's `Name`, a screen
entry's `TextOnRemote` and a sequence's `Name` that are not text, which fail only the screen that shows them and
are refused because the SDK composes them. A place reached only in hub mode, which a Touch synced through a
computer is not, is not refused. The many other places the screens raise on cost one screen, one key or a timer,
and are **not refused, by choice**.

**The SDK's check refuses a picture unless it has the form of every picture Logitech's service gives a Touch**: a
PNG that decodes, eight bits a channel, truecolour with alpha, not interlaced, and no larger than the box its
address asks for, a logo's `maxX` by `maxY`, a background 240 by 320 and its twin 60 by 80. What the native decoder
does with another form is not known.

**It refuses two settings where the remote would never sleep properly on battery**: a screen brightness whose
backlight step is 0, a level below 4, since the fade before the screen sleeps counts down from that step and never
ends, and a screen timeout below one second, which is a sleep timer due at once after every wake. Each is read as
the screens read it, the first value of the first row of that name as a number. Every other value outside the
remote's own sliders costs one screen at most, and is left to the program composing the document; a remote's own
Settings, as a sync of Logitech's delivers it, passes, and so does the same document with the brightness at 20 and
the timeout at 30 seconds.

**A role naming a device the device list does not hold is refused only where it would raise**: in an activity where
any role states a number for `NextDevicePowerOnDelay`, since the engine's start reads the delay by the missing
device's id after the test that passed the device over, and raises. Anywhere else such a role costs nothing, the
engine and the screens both passing it over, and the check reports it and lets it through; so does a button that
starts an activity the list does not hold, which costs that one key, the engine answering its start 567, activity
not found. A set with an activity and a device of the remote's own taken out, with every role, key, entry and
protocol that named them, passes with neither,
[taking out](activities-and-buttons.md#taking-out-an-activity-and-a-device).

**A document has to arrive as the object itself, not as a string holding one, and nothing on arrival checks
which it is.** The remote stores a document as the JSON encoding of its `resource`, so an object is stored as
that object and a string of JSON as a JSON string; the engine reads that string back as text, finds none of
the document's arrays, and its reader raises an error inside the load. An activity list sent as a string and
without a tag fails sooner, inside the handling of the answer, and that write is answered with a server
error, not an abort. A picture is base64, decoded without a check, and its type chooses the file's extension,
`image/png` giving a PNG; the type of a document is not read, since the kind is taken from the address instead.
Logitech's client hands every document over as a JSON object and every picture as a PNG with `image/png`.

## How a sync aborts, and how an answerer learns of it

The remote's reply to a write does not say whether its answers were taken: an answer it refuses, by its
status or because handling it fails, is answered 200 like any other. Two replies do differ: a write that is not
valid JSON is answered 598, and one that makes the handler raise an error, an answer with no status among them,
is answered 500 and aborts nothing.

**A refusal reaches the answerer in two steps, through the remote's screens.** The engine empties its queue
of requests, the remote's own changes still waiting to go up included, and announces a failed sync, status
553, to the screens; it leaves the set it was gathering where it is and does not reload the engine. The screens,
on that announcement and while they hold a sync as running, ask the engine to abort with code 553 and a message
naming a failure in the engine; that deletes the half gathered set, reloads the engine from the old
configuration, and only then queues `proxy://Abort`, carrying the firmware version, that code and that message.
On success the screens ask for the finish, and `proxy://Finished` is queued. A request list can be empty straight
after a refusal, and also between the core documents and the favourites and before the finish, so an empty list
tells an answerer nothing; it keeps reading until `proxy://Abort` or `proxy://Finished` arrives. Whether the
screens send the abort on a remote, and how soon, has not been seen.

**The screens take part only while the remote is powered over USB.** The three things they do in a sync,
answering the hand over's outcome, following the sync, and asking for the content that ends in the commit,
each return at once while the remote is on any power source but the one named `usb`, `usb_charge` included,
and a change of power source during a sync fails it. So on any other source the commit is never sent, nothing
commits, and an answerer reads empty lists until it gives up. **No request on the channel a sync uses names the
source**: the engine names no power source, its provisioning answer holds none, and the identity file is built
once when the remote starts. **The factory test name `/tde/powerstate` does**, backed by the power controller's
`powersource` file, the file the screens watch, and opening it for reading is a plain read that changes nothing,
[the names](api/names.md#tdepowerstate-the-power-source-a-plain-read). So a host can read the source over the
cable before a sync and refuse on any but `usb`, before anything that acts is sent. What a person sees is the
screen: on `usb` the remote shows its USB screen, and in the dock or on a mains adapter its Charging screen,
[display](../../remotes/harmony-touch/display.md#charging-and-the-battery). A Touch on `usb` answers that name and a
line feed, [the names](api/names.md#tdepowerstate-the-power-source-a-plain-read); which source a given computer port
gives is not known.

The commit happens before the answerer sees `proxy://Finished`: the remote's own screens decide the fetching is
done and the engine swaps the new set in, and only then is `proxy://Finished` queued, so the answer to it changes
nothing and an answerer can only stop, or abort, before that point. An answerer's own way to abort is to ask the
remote to, which deletes the half written set, reloads the old one and queues `proxy://Abort` with the answerer's
own code and message.

**What a Touch does with a sync answered by another program**, seen on the remote:

* **A set gathered from answers of 304 is committed.** With nothing handed up, the six documents, the three
  favourites documents and the pictures each answered 304, the last list holds `proxy://Finished`; answered 200, the
  remote has committed, starts normally and keeps its favourites.
* **The six answered 200 are stored and committed, and their tags become the remote's.** Afterwards `getconfighash`
  answers with the four new tags it covers, and the next sync asks for all six, the button map list and the
  settings included, with exactly the new tags, at the same addresses.
* **One document delivered with 200 among five answered 304 is stored, the other five are kept, and the change
  reaches what the remote does**: the next sync asks with the new tag for that document and the old tags for the
  other five; a sequence's delay changed in the button map list changes the pause the remote sends, and an
  activity's name changed in the activity list changes the name it shows,
  [activities and buttons](activities-and-buttons.md#sequences) and
  [the model's display](../../remotes/harmony-touch/display.md#what-the-screen-shows).
* **Several documents delivered with 200 beside others answered 304 are stored and committed together**: the device,
  button map and protocol lists with a device added or taken out, [a device not from Logitech](devices-and-infrared.md#a-device-of-ours); the activity and button map lists with an activity added or taken
  out, [an activity not from Logitech](activities-and-buttons.md#an-activity-of-ours); the four lists with an activity and a
  device of the remote's own taken out, [taking out](activities-and-buttons.md#taking-out-an-activity-and-a-device);
  and the four lists composed whole from a description of the set, [a whole setup](activities-and-buttons.md#a-whole-setup-of-ours). In each case the documents answered 304 are kept.
* **A favourites document and a picture delivered with 200 among answers of 304 are stored and committed**; the
  configuration hash stays as it was, since neither is among its four documents, and the next sync asks for the
  picture with its new tag, [favourites and settings](favourites-and-settings.md#favourite-channels).
* **All six written from nothing, and pictures, are stored and committed together**, and the remote then starts and
  ends every activity as the set states, [built from nothing](devices-and-infrared.md#built-from-nothing). The
  remote's backgrounds not named by the new set are carried across, and a background delivered in one sync is asked
  for with its tag in later syncs, so it is answered 304 and not sent again.
* **The empty configuration is stored, committed and started**: with the four lists empty and the context and
  settings answered 304, the remote hands out four request lists, not eight, the six, an empty one, the settings'
  user background and its small twin, and the finish, and **asks for no favourites document**. The configuration hash
  is the empty set's, and still the empty set's after a restart, so the remote starts on it with its configuration task
  alive. What its screens show is [the smallest set of documents](#the-smallest-set-of-documents). Putting a set with
  activities back, the three favourites documents are each asked for without a tag in a list of their own and
  delivered with 200, and every picture is asked for with the tag the remote holds it with.
* **A sync stopped before its commit by the cable leaves the committed set as it was.** Stopped by a USB read timeout
  inside its first write of answers, after which the remote leaves the bus, enumerates again and restarts, the
  configuration hash answers 200 with the tags of the set before, so no sync is marked running and nothing of the new
  set is stored; the same set sent again is committed. What made the read time out and the remote restart is not
  known. What a stop leaves is [recovery](firmware.md#a-sync-that-stops-halfway).

## The smallest set of documents

All six core documents are asked for in every sync down, and a status from 400 up on any of them aborts, so none can
be left out; one the remote already holds can be answered 304 against the tag it sent. A fresh, empty account is the
smallest working set: an activity list with an empty array, which is the one case that needs no tag, a device list, a
button map list, a protocol list and a settings list each with their own empty array, and a context naming at least
the provisioned account, which is the Context and Settings pair of
[favourites and settings](favourites-and-settings.md#settings). With no favourites and no pictures the remote asks for
nothing after the six and goes straight to finished. **With the four lists empty and the remote's own context and
settings**, a Touch commits the set and starts on it: its favourites page shows its own screen for no favourites, no
activity page is shown, after a restart its home page is an empty device page, and its settings menu looks as it
always does. The screens put up a "no activity" notice whenever the remote leaves USB power after a sync with no
activity listed, and their screen for no favourites has a sentence of its own,
[features](../../remotes/harmony-touch/features.md#an-empty-configuration). What the empty device page and its menu
look like in detail is not known.

**What a commit keeps besides the six** is what the sync gathered: the commit renames the set gathered for the sync
over the stored one, so a favourites document is kept only when the screens ask for it and a 304 copies it, and **a
set with no activity makes them ask for none**, so by the reading every favourites document the remote held is
dropped at its commit. **Pictures are carried by any picture request**: before the screens ask for a picture they copy
every stored one into the gathered set, and with no picture asked they copy none. After the empty set, which asks for
two pictures, the next sync asks for every stored picture with the tag the remote holds it with, so all are carried;
and a background delivered in one sync is asked for by the tag it was delivered under several syncs on, after
committed sets that do not name it and that each ask for other pictures. **The drop of the favourites documents has
not been seen**: a favourites document is asked for without a tag whether the remote holds it or not, so a put back
after a set with no favourites activity has to deliver them with 200.

## The entity tag an answerer sends

A tag is whatever text the answerer chooses, and deriving it from the document, a digest of the document as
it would be sent, turns "not changed" into a comparison rather than a record kept somewhere. A 304 may be answered
only to a request that carried a tag equal to the current one.

**A request without a tag has two causes, and an answerer cannot tell them apart.** Either the remote holds no
file for the document, and a 304 then copies nothing, which fails and leaves the document missing from the new
set; or a change made on the remote's own screens erased the tag of a file it keeps. The second is how every change
on the remote is stored: the screens hand the engine the whole changed document with no tag, and the engine saves
the file under an index entry with no tag and queues the document to go up to the account at the next hand over;
the queue is kept in a file, so it survives a restart, and an abort empties it. The tag the remote sends is read
from that index entry, and only when the file exists, so both causes send none. On a Touch, after settings are
changed on the remote, the next sync asks for Settings, and no other document, without a tag; its hand over hands up
Settings and nothing else, with no tag, and once that is answered with a tag and committed, the next sync asks for
Settings with exactly that tag and for the other five with the tags they were delivered with. So a 304 to a request
without a tag stays refused for a document; for a picture, whose failure aborts nothing and whose held copy the
screens carry into the new set before they ask, a 404 is the answer that costs nothing.

**The favourites documents are the exception: a Touch synced through a computer asks for every one of them
without a tag, whatever it holds.** The six configuration documents are the engine's to ask for, and it tags
them from the committed set. The user's, each device's and the provider line up's favourites are the screens'
to ask for, after the six are in: the screens take a favourites document's tag only after reading its file,
and while a sync runs they read files from the set being gathered, which on a Touch synced through a computer
holds no favourites document yet, since only a hub's sync copies them in first. The file read fails and the tag
is never read. On a Touch the user's, the tuning device's and the line up's documents are each asked for without a
tag at addresses Logitech's sync answered with 200 and a tag, and answered 304 with a new tag, the sync commits and
the remote still shows its favourites; and a user's favourites document delivered with 200 and a tag, committed and
shown, is still asked for without a tag in the syncs after, so the remote does not send a favourites document's tag
even when both its file and its index entry exist.

**So an untagged favourites request says nothing about what the remote holds, and 304 is the answer that keeps
whatever it holds**: on a 304 the remote copies its own committed document and its own stored tag into the new set
and stores nothing of the answer, though the answer must still carry a tag; one it does not hold stays missing, which
is what a 404 would leave. A 200 with a document replaces what it holds, a 404 to the user's favourites drops them at
the commit, and a 404 to a device document or a line up aborts. **The pictures, whose tag the screens take straight
from the committed index, come tagged once the remote holds them**: on a Touch every picture is asked for with
exactly the tag it was delivered with, in the order of the sync that delivered them, where that sync, on a remote
holding none, asked for every one untagged.

The tag is echoed on a 304 of a favourites document or a picture where the remote sent one, and a tag is sent with
every answer to a favourites document and every 200 of a picture. A remote that later returns to Logitech's service
sends these tags to it: MyHarmony forwards the remote's tag as `If-None-Match` on a fetch and as `If-Match` on an
upload, by Logitech's client. How the service treats a tag it did not issue is not known. A remote that holds no file
for a document sends no tag for it, so deleting the stored documents before returning to Logitech's service takes the
tags out of the question, [recovery](firmware.md#recovery).

## The direct resource put, and why a whole configuration should still go by the sync

There is a second way bytes reach the remote. A program can push a document straight onto the remote with
one engine command, a resource put, which the remote saves into its store and, for a configuration document,
reloads the engine for; because the default verifier passes every command on this host name, the command
passes with no token, and nothing checks the document's signature, size or contents. **It is available and it is
not the route for a whole configuration.** A put writes straight into the live store with no atomic swap, reloads
the engine once for every document rather than once for the set, and is copied into an outgoing queue that reaches
the account at the next sync; so a run of puts that leaves the set inconsistent between writes can strand the
engine on a failed load. The sync is the remote's own designed path and does none of those three things: it gathers
the new set aside and swaps it in whole. So the sync is the route for a configuration, and the direct put is for
placing or replacing a single document live, such as a settings change. Both write a configuration and never
firmware.

## Which request names act

Every step of a sync is a session on one file, `/sys/hlapi`: opened for writing with a size, one request
line written, closed, then opened for reading and the answer read. **On this protocol a request line is itself an
action, the way a path can be**, so naming the file is not enough to bound what a program may do: the request names
below act, and a program that answers a sync needs none of them but the reads and the answer writes.

| request | what it does | who needs it in a sync |
|---|---|---|
| read the provisioning information | a read: the account and remote numbers, the mode | the answerer, first |
| hand the remote's own changes up | acts: hands up what changed on the remote, or discards it when the remote is stale, and copies the set aside | the answerer, before a sync down, so a change waiting on the remote is not discarded by the next step |
| sync from the account | acts: empties the set aside and the queue, discarding any change still waiting on the remote, then queues the six | the answerer |
| read the next request list | a read in effect, though it marks what it hands over as pending | the answerer, repeatedly |
| write the answers | writes the answers into the set the remote commits | the answerer |
| the resource put | writes a document outside a sync and queues it for upload, the direct route above | never, for a sync |
| provision to an account | acts: empties the queue, the remote's own changes still waiting to go up included, and ties the remote to the account given; on a Touch it erases no stored document, [setup](api/setup.md#setupaccountprovision) | never |
| mark the configuration changed, or delete the resources | act: mark the set stale, or delete it | never |
| the firmware paths | firmware, never written | never |
| the two paths that act on a write, `/sys/factoryreset` and `/sys/reboot` | a factory reset and a reboot; opening either runs nothing, [the names](api/names.md#the-names-that-act-on-a-write-and-on-an-open) | never |

A Touch synced by Logitech's client reports its provisioning mode as 0. **Whether an answer was committed can be
asked of the remote**: `harmony.engine?getconfighash` answers at once with the entity tags of the stored activity,
device and protocol lists and the context, which a host compares with the tags it sent; it leaves out the button map
list and the settings, and is refused while a sync runs, [the engine](api/engine.md#harmonyenginegetconfighash). On a
Touch it answers 202 with the message "sync in progress" mid sync; after a commit it answers with the committed tags,
a document delivered with 200 showing its new tag and one answered 304 its old one, and a favourites document or a
picture changing none; after a sync stopped before its commit it answers the tags of the set before; and after a
restart it answers the same as before it. The tag the remote sends for each document in the next sync's request list,
read out of the committed set, is the other evidence. A committed document itself can be handed back by a resource put
that names its address and carries no document, which on a Touch hands back each of the six configuration documents
equal in content to what the sync before delivered, [proxy](api/proxy.md#can-a-stored-document-be-read-back). Whether
these are enough to know a whole configuration arrived is not known.

## Not known

* What the remote does with documents composed whole that describe no set Logitech's service built, and with a
  tuning device's favourites document or a line up composed by another program; the reading says, the remote has not
  been seen.
* Whether the outgoing queue actually carries a direct put through to the account, inferred from the queue's
  role rather than seen.
* What a configuration the reader raises on does on a remote: the firmware reading is
  [recovery](firmware.md#a-configuration-that-fails-to-load), and none of it has been tried.
* The places the remote's screens raise on whose cost is one screen, one key or a timer: read, and not refused
  by the SDK's check, by choice. A button's press without a type name, which the engine passes over, is one
  of them on a device's map, failing its command list. That the screens stop hearing the engine after a raise
  in a notification, and that a sync then waits rather than aborts, are inferred from the screens' socket
  handling and not seen on a remote.
* What the engine does at a key press with the values it stores at the load, an action's delay or a device's
  repeats among them, and whether a raise there ends its task.
* How the remote's JSON decoders compare with a strict one on text only one of them accepts, which decides an
  activity's `Alternatives`.
* A screen that names a built in picture, which the screens fetch from no address: which names those are is
  not listed, so every named activity picture is taken to need its address.
* What a remote's empty device page and its menu look like in detail, and whether a commit of a set with no
  activity drops the favourites documents.
* Whether the screens turn a refused answer into the abort on a remote, and how soon `proxy://Abort` follows.
* Whether a write of answers whose last chunk is no longer than the announcement's shortfall is acted on one
  chunk early on a remote.
* How Logitech's service answers a tag it did not issue, when a remote returns to it.
* Which power source a computer's port gives a remote, and so on which ports a sync can commit; the remote's own
  answer to `/tde/powerstate` on each port would say so.
* What the engine reload of the read back route of [proxy](api/proxy.md#can-a-stored-document-be-read-back)
  does between its put and the request list.
