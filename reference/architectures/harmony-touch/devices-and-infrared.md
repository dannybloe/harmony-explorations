# Harmony Touch: devices and infrared

What a Harmony Touch does with its devices: what it is told about each one, how a command it holds becomes
the blinking of its infrared lamp, and what a writer has to carry through. What a device and device mode are
for the person holding a remote is [how a Harmony works](../../how-a-harmony-works.md); how activities and
button maps lead to a command is [activities and button maps](activities-and-buttons.md); how infrared works
on every Harmony, the code families and how often a press sends a code, is [infrared](../../infrared/README.md).

**The scope is one firmware build and the documents Logitech's service hands a Touch.** Everything read in the
firmware is read in the Touch's production image 4.15.330, in the decompiled engine, the remote's own program.
What is stated of the documents is what the documents of one account held: seven infrared devices using five
code families. Nothing here is checked on another build or another model.

**The engine runs on the image's Lua 5.1 interpreter, not on its LuaJIT.** The image carries both, and the
start up script starts the engine through its launcher, which on the remote runs it with the Lua 5.1.4
interpreter; LuaJIT 2.0.0 beta 10 is what the screens' launcher runs. The engine's files are compiled for Lua
5.1, which LuaJIT does not load, and its bit library is the one built into the engine's own native library.

## Built at the moment of sending

An infrared command is a lamp blinking in a precise rhythm, and on the older Harmonys that rhythm is worked
out by Logitech's compiler and stored in the configuration as a list of durations, ready to play,
[infrared records](../../config-format/infrared-records.md). **A Touch is given no command as durations.** It
is given each command as Logitech's catalogue writes it, a code family's name and a number, and the family's
definition beside it, and **it works out the durations itself each time a command is sent**, in its own
program, before handing them to the part that drives the lamp.

**The definitions it works from are Logitech's own catalogue definitions, unchanged**: each family a Touch
is given is, field for field, the definition Logitech's catalogue states for that family, under the
catalogue's own protocol id. So a Touch sends what the catalogue says, with no compiled step in between, from
the same definitions older remotes were compiled from, with the differences listed under [against a compiled
configuration](#against-a-compiled-configuration).

## The two documents

A Touch's devices arrive as two of the documents a sync hands it, [the platform on the cable](usb.md):

* **`DeviceList`**, one entry per device: the device record, its features (power, inputs, channel tuning and
  states of its own) and its commands. Every device record states the same fields, 56 of them.
* **`ProtocolList`**, one definition per code family the devices use, an `IrProtocol` each in Logitech's
  documents read. Every command names one of them by id and every one of them is named by a command, so the
  list holds the families in use and nothing else.

Both are Logitech's own data model, [the entity listing](../../logitech/data-model/entities.md#devicelist).
**Logitech's service hands both out**: the client fetches each with one request on the account, and what it
gets is, as parsed JSON, the document the remote receives.

## From a key press to the lamp

1. **The command is found by name**, without regard to case: each device's commands are kept by their name in
   lower case, so of two commands whose names differ only in case the later one wins, on any device that is
   not both a network and an infrared device. Which button leads to which command is
   [activities and button maps](activities-and-buttons.md#how-a-key-press-becomes-a-command).
2. **The transport is chosen per command**, by its `TransportType`: Bluetooth, a keyboard, a network
   device, or else infrared. In Logitech's documents read every command was infrared, none was learned and
   none carried a raw code.
3. **The family is looked up** by the command's protocol id, and **a command whose family or device is
   missing sends nothing**.
4. **The engine builds one packet of durations** from the command's code and the family's definition, the
   start, repeat and finish sequences each in full, below.
5. **The packet goes to a native program** with the device's control port. A press starts the code, a held
   key sends the same request again with no packet, and a release switches it off. How that program plays
   the three sequences, and what keeps a held code repeating, are not known.

**So a key's code runs from the press to the release, and a fired code is started and switched off at
once.** A key the screens send as a press and a release asks the native program for the code on the press and
switches it off on the release, so what a tap sends follows how long the finger was down; a key with a long
press bound, let go before the long press time, and every command a list sends, an activity's start and end
and a sequence among them, are fired: started and switched off in one go, which leaves the native program the
repeat count beside the sequences, below. How many frames the native program sends between a start and a
switch off that comes before the repeat count is out, and while a key stays down after it, is not known. On a
Touch a tap sends 3 to 5 frames where the device's count is 3, which this reading fits and does not explain.

**How many times a press repeats the code travels as a number beside the sequences** rather than as copies
of them: the device's `PressMinRepeats`, or 3 when that is null or negative. A compiled configuration states
the same count by holding that many copies in a record's first block,
[sending](../../infrared/sending.md#how-many-times-a-press-sends-a-code). **The family's own count is never
used on a Touch**: a definition's `PressMinimumRepeats` and `HoldMinimumRepeats` are stored and nothing reads
them, and neither is the device's `HoldMinRepeats`. Where Logitech's compiler writes a code at its family's
count, a Touch therefore sends it at the device's, and whether the two ever differ for a device a Touch is
given is not known.

## How a code becomes durations

**A command's code is written in the catalogue's notation**, `G:<family>:(<A>)(<B>)(<C>):<n>`, three groups
of items, [how the catalogue writes a code](../../infrared/families.md#how-the-catalogue-writes-a-code). In
Logitech's documents read every code had that form, with the family named exactly as its definition and
`<n>` 3. What a Touch reads of it:

* **only the three bracketed groups**, which are the start, the repeat and the finish sequence. The `G:`, the
  family name and the trailing number are never read. What they mean is not known.
* **each item names a segment of the definition.** An item whose second character is `x` is a segment id,
  its first character, and a value, the digits after the `x`; any other item is a segment id on its own, the
  word. **So the `0x` in front of a code is not a hexadecimal prefix**: it is segment `0` and a separator, and
  the one digit the catalogue's notation puts before every value names the segment the value is sent in.
* **a segment's id comes from its name**: the segment named exactly like the family is `0`, a segment whose
  name holds `KeyCode` is what follows that word, `Repeat` for `... KeyCodeRepeat`, and any other is the text
  after the family's name and a space.

**The structure is taken from each command, never from the family**: a definition states its own default
sequence in a field also called `KeyCode`, a list of segment references each naming a segment by
`SegmentName`, and no file on a Touch names `SegmentName`. In Logitech's documents read the two always
agreed, per group as many items, a value where the definition names an encoded segment and a word where it
names a code segment.

**A segment becomes durations** in one of two ways:

* **An encoded segment**, one that carries the bits of a value: its header's durations, one cell per bit,
  its trailer's durations, and then a silence that pads the whole to the segment's `TotalLength` when that is
  longer.
  * **The value's digits**: with `EncodingType` 0 or 1 each hexadecimal digit is four bits, padded with zeros
    on the left to the segment's `NumberOfBits` or cut from the left when longer. With 2 or 3 each digit is
    one symbol choosing one of the definition's cells, padded and never cut. The engine does not tell 0 from
    1: a biphase family's meaning is entirely in its two cells.
  * **A toggle bit**: when the segment states `ToggleBit`, that bit, counted from the left of the padded
    value, is replaced by a value the remote keeps per device and per family, which starts at 0 and flips
    on every send. Whatever the code states at that place is ignored. Of the five families in Logitech's
    documents read only one states a toggle bit, inside its frame.
* **A code segment**, literal durations: its `Atoms`, padded to `TotalLength` when that is longer. Its
  `Header`, `Trailer` and `Payload` are never read, which loses nothing, since every code segment in
  Logitech's catalogue, 155 of them, carries its header and trailer inside its atoms and none has a payload.

**A duration is a 16 bit word**: 15 bits of microseconds and the top bit set while the lamp flickers. A
duration over 32767 is written as words of 32767, as many as fit, and one word for the rest, and one under 30
is raised to 30. Two durations of the same kind in a row, a cell ending in a silence and the next opening on
one, stay two words.

**The carrier**, how fast the lamp flickers, goes into the packet as a period in nanoseconds, **rounded to
the nearest nanosecond**, where a compiled configuration truncates it. The period goes through the engine's
bit library, whose conversion of a number adds 2<sup>52</sup> + 2<sup>51</sup> in floating point and keeps
the low word, and that rounds, an exact half to the even neighbour as an IEEE addition does. **That is
inferred from the decoded conversion routine and not measured on the lamp**: the routine is recognised by its
constant and by the shape of the addition it calls. What the native program does with the period after that
is not known.

## The packet

Big endian throughout:

| offset | bytes | holds |
|---|---|---|
| 0 | 1 | 1 for a code, 255 for a learned raw code |
| 1 | 4 | the carrier period in nanoseconds |
| 5 | 1 | the constant 50 |
| 6 | 2 | the silence before the code, the device's `InterDeviceDelay` in milliseconds; 0 for a raw code |
| 8 | 1 | how many times a press repeats the code, the device's `PressMinRepeats`, 3 when null or negative; 0 for a raw code |
| 9 | 1 | 0 |
| 10, 12, 14 | 2 each | where the start, the repeat and the finish sequence begin, 0 for a group that is empty |
| 16 | | each sequence: its number of duration words, then the words |

**A learned raw code**, a `Raw` text starting `F`, has no start and no finish, only a repeat sequence at 16.
The text is `F` and the carrier in hexadecimal hertz, then `P` and `S` values in hexadecimal microseconds, the
lamp's on and off times, with any dashes ignored. No command in Logitech's documents read carried one. In more
detail:

* **The remote keeps a `Raw` only when it starts with `F`**, and sends a command's key code instead whenever
  its `KeyCode` is a text that is not empty, so a raw command states `KeyCode` null or empty.
* **It reads tokens of an optional `P` or `S` and hexadecimal digits**, the letters upper case only and the
  digits either case, so any other character only separates two tokens. The first token has to hold `F` and
  the carrier; its period is rounded like a family's, above. Every later token has to start with `P`, the lamp
  flickering, or `S`, dark; the engine tests for `P` alone. Each value becomes duration words like any other.
* **A token that breaks the pattern stops the reading where it stands**, and the packet is sent with its
  sequence's word count still 0. What the native program then plays is not known.

So any spelling of that grammar reads the same; how Logitech's own learning code spells one is a
convention of theirs and not something the remote requires.

**A raw code is one run and nothing else**, the repeat sequence alone. So a code of several runs, as another
Harmony's record holds one with a run repeated while the key is held, a run sent when it is let go, or a second
group a toggling code alternates with, has no place in a raw code but for one run, and what that run should be
is a choice: a raw text cannot state the held run apart. Held, a Touch plays that one run again and again,
whole, the silence it ends on the pause between,
[what a learned key sends while it is held](../../infrared/sending.md#what-a-learned-key-sends-while-it-is-held).
Whether the device answers such a code sent as its first run alone as it did to the remote the code came from is
not known.

**The packet goes to the native program as `/ir/ir_send`**, with the device's `ControlPort` as the ports it
goes out on and a key latency; a held key sends `/ir/ir_send` again with no packet, and a release sends it
switched off. The native program names the period, the silence and the repeat count in its own messages, as
`period_ns`, `presilence` and `min_repeat`, and one of those messages reports the silence updated for the
repeat count. **What the constant 50, the byte after the repeat count and the ports do, and how the start, the
repeat and the finish are played, are not known.**

## Against a compiled configuration

**The rhythms are the same numbers**, since both come from the same definitions: Logitech's compiler built
the older remotes' records from the catalogue, [families](../../infrared/families.md), and a Touch sends the
definition itself. Two things differ in how the numbers reach the lamp:

| | a compiled configuration | a Touch |
|---|---|---|
| the carrier period | truncated, 26315 nanoseconds for 38 kHz | rounded, 26316 for 38 kHz |
| how often a press repeats | copies in the first block, at the family's count where it states one | a number beside the sequences, the device's count always |

Of the five families in Logitech's documents read, rounding and truncating give different periods for the two
at 38 kHz and the same for the other three.

## Delays a device states

All in milliseconds, read against the engine's own millisecond clock:

* **`InterKeyDelay`** is the wait after a command before the next one **to the same device**, when commands
  are sent as a list, as an activity's start and end and a sequence are. **A single key press neither waits
  for it nor starts it.** A state that carries a delay of its own, an input's `InputDelay`, replaces it for
  that command when longer.
* **`InterDeviceDelay`** is the silence a device needs after another device's last command before its own
  first, and it is also the packet's silence field.
* **`PowerOnDelay`**, on the power feature, goes on the device's last power on command, so it holds back that
  device's next command only. How an activity's start schedules around it is
  [starting, switching and stopping](activities-and-buttons.md#starting-switching-and-stopping).
* **`ConnectedAppPowerOnDelay`** replaces the power on delay when an activity selects an input marked
  `IsOnline`.
* **`Duration`** on an action is how long the code is held, in milliseconds: the engine starts the code,
  keeps it going until the time has passed, and stops it. What a held power code does on a Touch, the lamp and
  the wait after it, is under
  [starting, switching and stopping](activities-and-buttons.md#starting-switching-and-stopping).
  **It is read on a step of a device's own lists and nowhere else**: a press step of any list of the input,
  power, channel tuning and state features, the power on, off, toggle and reset lists, an input's list, a
  state value's list, the channel tuning's lists for a number past ten and past a hundred, and each feature's
  start, finish, next and previous lists and a state's reset list. An activity's own start and end steps, a
  sequence's steps and a key's or screen entry's command carry no `Duration` the engine reads, a command in
  the device's command list has no field for one, and the digits of a channel are sent as the device's stored
  commands, so a command held for a time is held only where one of the device's own lists sends it. **So a
  document's hold on a command belongs there**: the `Duration` of every press step of the device's own lists
  that sends the command, over a hold the catalogue's step states; and a writer refuses it where a key, a
  screen entry, a sequence, an activity's own step or a channel's digits also send the command, since the hold
  is the command's and would not be sent there.

The power feature's flags: **`IsPowerAlwaysOn`** suppresses the power off only, the power on is still sent;
a device whose `PowerTypeId` is 0 or 3 is powered by hand and gets neither; `PowerTypeId` 1 makes power two
discrete states and 2 one state that steps. **`IsScartCableSupported`**: while an activity starts, as long as
a command for such a device is waiting, devices without the flag are held back.

## A device of ours

**A device composed by a program other than Logitech's, with a definition written from the [rhythm
table](../../infrared/families.md), is listed and sent like one of Logitech's.** A device added to the device,
map and protocol lists a Touch holds and delivered in a sync, with its commands in the Sony 12 bit family and
its definition listed under a protocol id that is not the catalogue's, is stored and committed with the three
lists and shown in the remote's device list. Every one of its commands is sent when its key or its screen entry
is pressed, a command bound only to the device's screen included: each as the 12 bit frame the definition
describes, the command of the key's name to that device and nothing else, at least three frames a press for a
press repeat count of 3. Taken out again by a later sync, the device is gone and the rest of the set is as
before. So the engine builds its packet from a definition not Logitech's exactly as from theirs, at least for a
definition of the same fields and shape as one of theirs: that one had the fields and shape of Logitech's Sony
20 bit definition.

**The SDK's identifiers are nine digits from 900000000.** A device, a map and a protocol definition each carry
an id the others name it by. Logitech's device and activity ids in the documents a Touch holds are eight digits
and the protocol ids are the catalogue's, below a thousand, so an id of nine digits from 900000000 lies outside
both by a factor of ten and below 2<sup>31</sup>. A Touch takes a device, a definition and an activity under
such ids, the activity's map named `16417Activity` and the id, [an activity not from Logitech](activities-and-buttons.md#an-activity-of-ours). That is a margin and not a guarantee, so a writer still
refuses an id the documents already hold, a device id whose digits contain another device's or sit inside one,
and an activity id already an activity's or a device's.

What the screens draw for such a device is [the model's display](../../remotes/harmony-touch/display.md#what-the-screen-shows).
Devices under such ids with the catalogue's power, input and channel features run inside activities, [below](#the-catalogues-and-the-persons),
and definitions not Logitech's for five families play inside every activity of a set, [built from nothing](#built-from-nothing).

## The catalogue's and the person's

**A device a person sets up is two kinds of thing**: what the catalogue brings when the person picks a maker and
model, and what the person chooses. A writer composes the second and carries the first. **The person's**: the
device's name, its maker and model, its control port, its press repeat count, its inter key and inter device delays,
its power on delay, whether it is kept on between activities and always on, its input delay, and its own map.
**The catalogue's**, carried unchanged but for the device's id where a feature names it: every other field of the
device record, its features (inputs, power, channel tuning) with their steps, its commands with their codes, and
the definitions those commands name, under the catalogue's own protocol ids. Composed so from a description of a set
Logitech's service built, every device field equals theirs, or equals it but for the id. Devices composed this way
under ids not Logitech's send every code of the set on a Touch, inside their activities and in device mode.

**Two carried fields are the account's and not the catalogue's**: `DeviceProfileUri` and `ContentProfileKey`, the
address and the key of the device's favourites documents, which the remote keeps apart from the six. In Logitech's
documents the key is the device's own id; under another id it no longer is. The screens' favourites reader takes
the pair by the device's id and reads the key and the address from the device, so a writer carries the pair on the
tuning device and the favourites are still found: with the pair carried on a television under another id, a Touch
tunes every favourite channel as before. What a pair that does not match the remote's favourites documents does is
not known.

## Built from nothing

**A set whose every device record and every definition is written by a program, with no Logitech document as
input, is stored and sends every device's codes as it states them.** Each device record written from its
catalogue entry and every definition from the [table of code families](../../infrared/families.md), under protocol
ids not Logitech's, delivered with the other four documents in a sync, is committed, and starting every activity
from off and ending it sends every expected code, each pause in its band against the set's own definitions:
Toshiba 32 Bit, Sharp 15 Bit 2, Sharp 48 Bit 2, Sony 20 Bit and Microsoft 30 Bit, and no other code.

**The families played on a Touch**: from Logitech's definitions, the five of the documents above, in every
activity and in device mode, [starting, switching and stopping](activities-and-buttons.md#starting-switching-and-stopping);
from definitions not Logitech's, Sony 12 Bit in device mode, [above](#a-device-of-ours), and the same five,
Toshiba 32 Bit, Sharp 15 Bit 2, Sharp 48 Bit 2, Sony 20 Bit and Microsoft 30 Bit, inside activities. No other family
has been played on a Touch; what the rest of the table would send is worked out from the engine,
[below](#every-family-of-the-rhythm-table).

**What a definition has to state for a whole transmission.** The engine sends an encoded segment as its header,
its cells, its trailer and then a silence up to the segment's `TotalLength`, and nothing else between one segment
and the next, [how a code becomes durations](#how-a-code-becomes-durations). So a definition written from a
family's rhythm has to carry what follows each frame, the trailer and the length it is padded to, besides the lead
in, the cells and the carrier; without them one frame follows the last with no gap. The rhythm table states a
family's frame, and the trailer and the gap only in its timings of one repetition and of the first transmission,
and states no toggle bit and no finish sequence, so a definition written from it carries neither.

**What these definitions leave out against Logitech's for the same families** changes nothing the engine does, field
by field, but one that could show on a remote: the Microsoft 30 Bit toggle bit, which Logitech's definition states
and the rhythm table's does not, so every press of a key sends the code as first stated. Whether a console tells two
presses from a hold without it is not known. The other codes of each family, beyond the ones played, are worked out
from the definitions and have not been heard.

## Every family of the rhythm table

**Of the 681 families of the [rhythm table](../../infrared/families.md), the SDK writes 577 into a definition a
Touch reads, and every code tried through each sends the durations the table states for that family, but where the
engine's own spelling of a duration changes one and on three codes the table's renderer declines.** This is worked
out from the engine's reading and not heard on a remote: each definition and a set of codes into it are read the way
the engine reads them, segment by segment, header, cells, trailer and pad, each duration as the engine's words, and
held against the table's own renderer over the family's first transmission and its held repetition. The codes are
chosen so every cell goes out at every place, with alternating and fixed pseudo random values besides, each value at
its segment's width. A press is read as the start sequence followed by the repeat sequence as many times as the
family's first transmission repeats it; how the native program plays the three sequences is not known.

**What the engine changes**, from a definition written from the table and from Logitech's alike:

* **A duration under 30 microseconds goes out as 30**, a zero included, and the rest of one over 32767 is raised the
  same way. Eight families state such a mark in a definition written at their name's widths, and the Touch sends it
  longer than the table states; Logitech's definitions of those eight state the same short marks, so the Touch sends
  the same from either.
* **A frame longer than its padded length goes out whole with no pad.** Three families meet it on one code each,
  where the table's renderer declines the value.
* **The carrier period is rounded where the table's is truncated**, so on 396 rows the period a Touch takes from the
  carrier a definition written from the table states is a nanosecond longer than the row's.

**No row has a toggle bit or a release, and so no definition written from the table has either**: a toggling
family's code goes out the same on every press, where from Logitech's definition the toggle bit flips, [built from
nothing](#built-from-nothing).

**The 104 rows not written are each a gap of the rhythm table, never of the Touch's description**:

| why | rows | which |
|---|---|---|
| the family's name states no width for its values, or one that is not a whole number of cells | 96 | all of them stated rows; each is written at a width a caller states, and sends the table's durations then, but for the engine's spelling |
| the row was measured as a frame with nothing after it, so no trailer and no gap | 5 | Kreatel IP 22 Bit, MitsubishiO1 Dual 8 16 Bit, Roku 32 Bit 1, Panasonic 16 Bit, Sharp 48 Bit |
| the row is a whole record of a shape the writer has no segment spelling for | 3 | Galaxis 16 Bit Quad Toggle, Philips Hurd 16 Bit LongToggle, Samsung 38 Bit |

Logitech's own definition of every one of the 104 families is written in the same description, and read the way the
engine reads it, it makes a packet for every catalogue code of 103 of them and for all but 27 codes of the
104th, `Galaxis 16 Bit Quad Toggle`, whose 27 carry a second `0x` inside a value that the engine cannot read as
digits. Between them the 104 hold 8964 distinct codes of the catalogue, against 143161 for the families written.

**The reading is calibrated on Logitech's own definitions.** Read the same way and played at the compiler's repeat
count, Logitech's definitions of the 29 measured rows written send those rows' blocks, which were measured off
configurations Logitech's compiler built, on 89448 of the 93504 catalogue codes of those families; 418 name other
segments than the family's default and 4 do not read, and the 3634 that differ are all of `MemorexO1 32 Bit`, whose
row was measured with another gap after the frame than Logitech's definition pads to.

**Which shapes a Touch has played, and which not.** Of the [six shapes of frame](../../infrared/frames.md#six-shapes-of-frame),
the families played from definitions written from the table, [above](#built-from-nothing), are pulse distance, pulse
width and biphase, each in one rhythm. No family of a cell table, 220 rows, nor of several rhythms in one press, 52
rows across the shapes, has been played from such a definition, and no definition is written for the quaternary, long
toggle and sections shapes; 146 rows written at their name's widths are of a shape no played family has.

## What a writer must carry

**The remote's own screens change `DeviceList` and send it back whole**: the delay screens and their reset,
the port assignment screen, and a device's setup state, each by changing the document in place and saving
all of it. So every field a writer puts in a device list can come back, the fields nothing reads among them,
and a writer that drops one has changed what Logitech's service holds. **A device list changed by another
program and delivered in a sync is stored, committed and used**, one with a device appended and the same list
with it taken out again, [above](#a-device-of-ours).

**Required**, in that a document without the field stops the engine: a device's `DeviceType`, `Manufacturer`
and `Transport`; a command's `TransportType` and its `Raw` key, which may be null but has to be there; and,
when infrared is sent, the device's `PressMinRepeats` and `InterDeviceDelay`. A command whose `KeyCode` key is
missing, rather than null, cannot be sent. `ControlPort` is taken as it stands, so a missing one is not the
engine's default.

**`ControlPort` 0 means the remote's own lamp**, any other value a hub or its blasters, in the screens'
reading; the values Logitech's schema names are Remote, HubInternal, HubBlaster1 and HubBlaster2,
[the entity listing](../../logitech/data-model/entities.md#controlport). What a Touch with no hub does with a
nonzero port is not known.

**Read by nothing on the remote**, as no file of its engine, its screens or its native programs names them:

| where | fields |
|---|---|
| a command | `CommandTypeId`, `IsLearned`, `FunctionGroupId`, `DateTaught` |
| a device | `DefaultPressMinRepeats`, `HoldInterKeyDelay`, `HoldInterDeviceDelay`, `IsInterKeyDelayOptimized`, `DeviceOrder`, `GroupName`, `PrivateAddType`, `DongleIndex`, `Characterization`, `CopiedDeviceSource`, `DeviceSearchType`, `DeviceClassification`, `AppLaunchConfigs`, `PictureId`, `RegionalCharset`, `DecodedEdid`, `EncodedEdid`, `ActivityIds`, `GlobalLanguageVersionId-` |
| a device feature | `CanSkipInputs`, `IsAutoSwitch`, `PortTypes`, `ValueDelay`, `IsConfirmed`, `PowerOnResetInputName` |
| a protocol | `IsPadded`, `IsFullSequence`, `SendingType`, `HoldDelay`, `RelatedProtocols`, `IsPublic`, `NumberOfLinkedLanguage`, and its `KeyCode` field's segment references |

**Stored and never used**: a protocol's `PressMinimumRepeats` and `HoldMinimumRepeats`, a device's
`HoldMinRepeats`. **Read by the screens alone**: `DefaultInterKeyDelay`, `DefaultInterDeviceDelay`,
`DefaultInputDelay` and `DefaultPowerOnDelay`, which the delay screens reset to, and
`ParentDeviceManufacturer`, `ParentDeviceModel` and `IsMultiCode`. **A protocol's `ControlSection` is read**,
for a network device's commands.

## Not known

* What the native program does with the packet: the constant 50, the byte after the repeat count, the ports,
  how the start, repeat and finish sequences are played, and how the silence is adjusted for the repeat
  count.
* What the native program does with the carrier period after the engine has rounded it.
* What `G:` and the trailing number of a code mean; a Touch ignores both.
* What learned raw codes, Bluetooth, keyboard and network devices, a finish sequence and encoding types 2 and 3
  do on a remote; they are read in the engine and occur in no document of Logitech's read.
* Whether a device's repeat count and its family's ever differ for a device a Touch is given, which decides
  whether a Touch and a compiled configuration send such a code a different number of times.
* What a nonzero control port does on a Touch with no hub.
* What a definition not Logitech's of a shape no Logitech definition the remote holds has does on a remote, and
  any of a cell table or of several rhythms in one press, which [every family of the rhythm
  table](#every-family-of-the-rhythm-table) works out from the engine only.
* Any other firmware build, and the other remotes of the generation.

## Where this is in the firmware

All in the engine of firmware 4.15.330, under `opt/luaworks/tasks/harmonyengine/`:

* **A press, a hold, a release and a fire**: `sendCommand` in `model/device.lua`, whose `press` calls `startIr`
  in `core/irmanager.lua` with the key latency, whose `hold` sends the heartbeat and whose `release` calls
  `cancelIr`, and whose `fire` calls `fireIr`, a start and a cancel together, or with a duration a start, a
  heartbeat every 100 ms until the duration has passed, and a cancel. `processButtonCommand` in
  `apihandler/activity.lua` takes the verb, `press`, `fire` or `release`, from the screens; `buttonPress` there
  fires a button with a long press action that is released before its long press time; and `fireCommandsList`
  there sends one command a button press names with the screens' verb and every command of a list, more than
  one command or a sequence, with `fire`.
* **Where `Duration` is read**: `getActionItems` in `loader/userconfigreader.lua` reads `Duration` into an
  action's parameters on an `IRPressAction` only, and is called for an input's actions, the power on, off,
  toggle and power on reset actions, the channel tuning's greater than ten and greater than hundred actions, a
  state value's actions, a state's reset actions, and every feature's start, finish, next and previous actions;
  `getActivityAction` makes a `CommandActivityAction` a press with no duration, `getSequenceActions` a
  `ButtonCommandAction` the same, and `getCommandsAndToggleBytes` reads no duration on a command. `SendCommand`
  in `model/action.lua` copies the action's `Duration` onto the command it sends; `getChangeChannelCommands` in
  `model/state.lua` sends each digit of a channel as the device's stored command, which carries none.
