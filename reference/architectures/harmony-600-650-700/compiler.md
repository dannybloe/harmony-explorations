# What Logitech's compiler writes for the Harmony 600, 650 and 700

A Harmony 600, 650 or 700 does nothing useful until a configuration is written to it, and nobody writes
that configuration by hand. A person describes their devices and activities in Logitech's software, and
Logitech's service **compiles** the description into the file the remote runs. This page says what that
compiler puts into the file for these models, the Harmony 665 among them where it is named: not how the bytes are laid out, which is
[the configuration format](../../config-format/README.md), but what the compiler chooses to write.

Two kinds of thing come out of it:

* **The remote's own plumbing**, the same on every configuration of a model but for a handful of
  settings: the lists that answer the battery, the USB cable, the screen light and the keys, the
  firmware's own status screens, and the timers. A person sets none of it.
* **What follows from the setup**: for each device a set of pages listing its commands, a list of the
  devices to choose from, a menu of the activities, and for each activity a "Starting" screen, a working
  screen of commands and a map of what every key does while it runs, plus the variables that remember
  which device is on and on which input.

In short, and each of these is worked out further down:

* **Every page is the four buttons around the display.** A device's commands, the device list and the
  activity menu are all pages whose labels sit beside those four buttons, with a page counter at the top
  when there is more than one page.
* **The activity menu shows two activities a page**, each across both buttons of a row.
* **An activity's keys come from two of its devices**: the volume keys from the one that takes the
  volume, every other key from the one that changes channels or plays, each running that device's own
  command for the key.
* **Starting an activity shows "Starting" and its name**, switches the devices on and to their inputs,
  and ends on the activity's working screen.
* **A device's commands wait for the delay between devices** only inside an activity's start, All Off
  and Help, never when the device is used on its own.

Logitech's compiler runs on their service, so every rule here is read off its output, in Logitech's compiles
read: thirteen compiles of the 600, 650 and 700 for the earlier rules, and twenty two to twenty four for the later,
two of the Harmony 600, thirteen of the Harmony 650 and seven of the Harmony 700. Where the SDK rebuilds a part, the
function that does it is named, since it is the rule in executable form; the rebuild equals every compile the rule
was read on, byte for byte.

## The firmware's own wiring on arch 14

**The plumbing every configuration carries**: the lists, timers and key bindings that connect the
firmware to a configuration. The SDK builds it with `buildWiring` in
`packages/config/src/families/harmony-600-650-700/wiring.ts` from a description `describeWiring` reads, byte for byte
on the thirteen compiles and on six later Harmony 650 compiles, and with the tree the lists
call on 22 compiles and on one compile with no activity. Read off the configuration rather than built are the frame, which piece each table entry names, each
piece's length and each table's entry count, and the skin. `checkWiring` compares a configuration's
wiring with its own rebuild. Skins 66, 71, 72 and 73; the European 650 and 700 are not read, and no
compile shows a Harmony 700 with the Remote Assistant off.

| structure | generated | the description's |
|---|---|---|
| base slot 2 | `16384, 0x1E0000, 0x200000` | nothing |
| base slot 4 | code `k` to mode `N + k`, `k` 0 to 29, fallback `N`, `N` the firmware's screen count | nothing |
| base slot 15 | nine groups, the model's values | nothing |
| base slot 12 | the firmware's timers, their durations but one, kind 1 | the glow time; a device's timer whole and its index |
| base slot 8's leading list | eleven instructions, the firmware's screens | the quiet list's index |
| base slot 9 entries 0 to 4 | tags, flags 1, order, every binding's opcode | the shared lists' indices; each activity key's entry, or empty; the activity count, the entry count less six |
| the leftover entry | its four bindings and three lists, two bindings and two lists without Help | the lists, maps, `S`, `F` and Delay Fixing mode they name, and its own index, which `start` selects |
| base slot 10's front | the lists up to the clock's hour list, in order, and so their indices | what they call |
| the shared lists | `boot`, `events`, `everyKey`, `elevenKeys`, `quiet`, the timers' lists | their indices and what they call |
| the tree they call | every list below, but the three carried | their indices, the low battery flag, the tour's mark, Off's mode, the tour's first screen where shown, and on the 700 the Assistant's variable and a location map |
| settings | | glow time, tilt sensor, Remote Assistant, the Harmony 700's boot step `3F F715`, the tour shown, the restore of saved delays, Help |

**The firmware's screens** are the first modes of base slot 6, and their count is the event map's `N`,
fourteen or nineteen:

```
600, 650   0 add an Activity here   1 add Activities   2 USB Connected   3 Low Battery   4 blank
           5 Insert batteries   6 Unable to charge   7 Update Successful   8 Upgrade Successful
           9 blank   10 Ready to learn   11 Command Received   12 blank   13 Terminate Entry     N = 14
700        0 to 3 the four cycling frames, then the 600's list with Please charge your remote
           after Low Battery                                                                 N = 19
```

**The leading list**, the entry points the firmware queues by index:

```
0 enter Terminate Entry      1 call start          2 call startUsb       3 call startTour
4 call startUpgraded         5 enter blank 9/14    6 call quiet          7 enter Ready to learn
8 call learned               9 enter blank 12/17   10 call quiet
start         [call boot, call reset, 1F FF00|leftover, call start.last]; without the restore of saved
              delays [call boot, 1F FF00|leftover, call start.last]
startUsb      [call boot, enter USB Connected]
startTour     [call boot, call the tour list]
startUpgraded [call boot, enter Upgrade Successful]
learned       [enter Command Received, 1F EB00|USB return timer]
boot          [3F F00A, 3F F632, (3F F715), 1F FE01, 1F FEFE, 1F FEFD, 1F FEFC, 1F FE02, call events]
quiet         [(700: call), call everyKey, call the Assistant's gate | 72 location map, (3F F101)]
events, everyKey, elevenKeys   [1F FB01, call]
```

**What starts an entry**, as far as read. The firmware starts entry 1, `start`, itself at start up, read on
the Harmony 600's and 650's 0.2 builds. The restart command, `WRITE_MISC` selector `0x0A`, starts the
entry its entry point numbers, through the `0x3F` band `0xB0`, and acts for entry points 5, 7, 8, 9 and 10
only, read on all six builds these models run,
[their usb page](usb.md#write_misc-selector-0x0a-starts-an-entry-of-the-configuration).
Logitech's client numbers eleven entry points from terminate to stop upgrade, and its write template gives
2 and 5 the names before a configuration update and start update, [the classic client](../../logitech/classic-client.md#learning-a-code-as-harmony-desktop-states-it-for-the-harmony-one).
That the firmware's numbers are the client's, so that the five are start update, start learn, stop learn,
start upgrade and stop upgrade, is an inference; the client's own learn session using 7 and 8 fits
it. What starts entries 0, 2, 3, 4 and 6 is not read.

**Entry 5's mode draws the sync screen.** The mode it enters, 9 on the Harmony 600 and 650 and 14 on the
Harmony 700, draws one picture and no text, the USB symbol between two curved arrows, and the mode entry 9
enters, 12 or 17, draws the same picture; both have the empty key map, binding no
key. A Harmony 650 shows that screen while Logitech's software writes to it,
[its display](../../remotes/harmony-650/display.md#what-the-screen-shows); that it gets there through entry 5
is an inference from the Harmony 700's write template, which asks for entry 5 at the start of a write,
[the write in order](../../usb-protocol/commands.md#logitechs-write-for-the-harmony-700-and-the-harmony-510).
**Blank** in the two lists above means a screen of one picture and no text: modes 4, 9 and 12 on the 600 and
650 and modes 9, 14 and 17 on the 700 draw no text.

**Base slot 9's fixed entries** bind, entry 0 events `0x1A` to `0x1D` and entry 4 events `0x18` and
`0x19` to `events`; entry 2 the press of scans 1 to 5, 7 to 9, 11, 34 and 35 to `elevenKeys`, every other
scan to `everyKey` and, with the tilt sensor on only, event `0x17` to `[call everyKey, 3F F101]`; entry 3
every press to `everyKey`, and on the Harmony 700 `0x1E` to `07 FFFB`. Entry 1 is per model and
holds the activity keys, [below](#arch-14s-entry-1-and-an-activitys-key-map). Stored in
`compilerTagOrder`'s slot order (`tagSlotOrder`) with the ties `0x17` before `0x9E`, `0x1E` before `0x97`,
`0x86` before `0x2D`, and `0xA3` before `0x81` on the Harmony 600 and 650 but `0x81` before `0xA3` on the
Harmony 700.

**The front of base slot 10**, list 0 onward: on the Harmony 700 the USB screen's leave handler; the Low
Battery screen's Exit `[07 FFFC, v:=0]`; `start`, `startUsb`, `startTour`, `startUpgraded`, `learned`;
entry 1's own lists in its stored order, an empty activity key's `[07 FFFD, 7E add an Activity]` among
them; with the tilt sensor on, entry 2's `0x17` list. Then the clock's hour list.

**The firmware's timers**, in order, a device's timer at its carried index among them: light off, 10 s,
`[1F E900, 3F F101]` or `1F E900` alone with the tilt sensor off; on the Harmony 700 four of 2 s cycling
frames 1, 2, 3, 0; the screen light, the glow time; the tick, 2 s; the screen light again, 10 s; USB
return, 3 s, entering USB Connected. A device's timer writes `<label>_OnlinePower_2`, 10 of 13.

**What the light lists do is read in the firmware**: `1F E9xy` sets the screen's light or a second
light, and `3F F101` arms the tilt switch, whose firing is event `0x17`,
[the actions page](../../config-format/actions.md#on-arch-14-0x1f-band-0xe9-sets-the-screens-light-and-a-second-light);
so the tick fades the screen out once no code is going out; both are read on the Harmony 700's 2.8 and the
Harmony 600's 0.2 builds. The level events, `0x10` on a fall, `0x0F` on a rise,
then `0x18` to `0x1D`, `0x0D` or `0x0E` for the new level, are read on the Harmony 700's 2.8 build, and `0x10`
and `0x0F` on the Harmony 600's 0.2, [the firmware's variables](../../config-format/state.md#variables-7-to-17-belong-to-the-firmware-too),
and the charger's and the host's on 2.8. **Not known**: what `3F F00A`, `3F F632`, `3F F715`,
`0F FFA0` and `0F FFA1` do; which the other events are; what orders the timer table; what decides the boot
step.

**The tree the generated lists call**, measured on 23 compiles, every shape the same on every compile of
a model and the Harmony 600's the 650's. Most lists are a pair, 28 of the 40 on a Harmony 600 or
650, `[1F FB0k, call T]` and `T = [71 form|v, then, else]`; `v` is one of the firmware's own
variables 9, 14, 15, 16 and 17, the same number on every compile, or the configuration's low battery flag
`b`, tour mark `t` or, on the Harmony 700, the Assistant's variable `a`. One armed is form `0x00`, two
armed `0x80`; `0x01` and `0x04` are other operations. Within the tree's conditional lists, 40 on a
Harmony 600 or 650 and 78 on a Harmony 700, a list is shared by its callers or repeated per call site as
each compile has it, and the split is per model; elsewhere in the wiring sharing is the rule, `everyKey`
alone being called from over a hundred sites. Shared are `stopLights`, five callers on all 23, and
`tour`, two where the Assistant is on; on the Harmony 700 also `everyKey.on`, two, and
`entry1.0x27.shared` and `entry1.0x24.shared`, four each. Repeated are `lightOn` and `lightOnAgain` on all
23; on the Harmony 700 also `cycle0` and `entry1.0x23.second`, and six comparisons of one body. Each list
has one name, so a shared list is one name several templates call and a repeated body is several names.
Timers by their table index, `1F EB00|k` start and `1F EA00|k` read as stop:

```
start.last          k1  T 0x00|16  [07 FFFD, enter USB Connected]
entry1.0x27.last    k1  T 0x00|9   07 FFF6
entry1.0x10.first   k2  T 0x00|9   [07 FFFD, enter Low Battery, call everyKey]        600, 650
entry1.0x10.second  k1  T 0x00|9   [07 FFFD, enter blank 4, call everyKey]            600, 650
entry1.0x30.first   k0  T 0x00|b   07 FFFD
events              k1  T 0x80|14  1F E803, (k1 T 0x80|16 1F E803, (k2 T 0x80|9 1F E800, 1F E804))
elevenKeys          k1  T 0x80|14  1F E90C, (k1 T 0x80|16 1F E90C, (k2 T 0x80|9 again, on))
everyKey            k1  T 0x80|16  lit, (k2 T 0x80|9 again, on)                        600, 650
                    k1  T 0x80|14  on, (k1 T 0x80|16 lit, (k2 T 0x80|9 again, on))     700
  stopLights        [1F EA00|light on, 1F EA00|light again, 1F EA00|light off]
  lit               [call stopLights, 1F E90C, 1F E918]; elevenKeys's arms have no 1F E918
  again, on         lit then 1F EB00|light again, 1F EB00|light on
lightTick           k0  T 0x80|17  [1F E903, 1F EB00|light off], 1F EB00|tick
idleEnter.first     k1  T 0x00|t   enter Off
idleEnter.second    k1  T 0x01|16  [3F D000, call the Assistant's gate | 72 location map]
tour                [t := 1, call quiet] skipped, [t := 1, enter the tour's first screen] shown
```

On the Harmony 700 the battery events run deeper trees of the same pairs over variables 9, 14 and `b`,
entering Low Battery and "Please charge your remote", and its USB leave handler's second call is
`k0 T 0x00|a, 72 map`; `families/harmony-600-650-700/wiring.ts` holds each. Scan 4's front list with no
activity at all, base slot 9's entry count less six being 0, is `[marker := 0, 07 FFFD, enter add
Activities]`, on the one Harmony 650 compile with no activity; no Harmony 600 or 700 compile without
an activity has been read. Nor has a compile whose activities leave all three activity keys
empty, which a root button map saved with the keys left out gives, so what the compiler binds scan 4 to
then is not known.

**Three lists the wiring calls are the entries to other parts of the product**, setup dependent, and
carried rather than built:

| list | what it is | on |
|---|---|---|
| `start.reset` | `[07 FFF3, a call per saved delay, 07 FFF2]`, each call four lists reading one delay back from the settings store | 23 of 23 |
| `assistantGate` | four lists, the Remote Assistant's branch on its variable and the tour's mark, [above](#the-welcome-tour-and-the-remote-assistant) | 20 with the Assistant on |
| `allOff` | entry 1's binding of scan 6, read as All Off's, eight lists of Help's that may offer a "Fix it now" wizard, every other path selecting the idle entry | 23 of 23 |

None of the three is off in any Logitech compile, and MyHarmony's client offers only the Assistant
among them as a setting; what a configuration without each looks like is described in
`WiringSettings` in `families/harmony-600-650-700/wiring.ts`, and is not the compiler's. Scan 6 is read as All Off
from that list, and All Off is scan 6 on a bench Harmony 650 in a run on a build of ours, [the Harmony 600's
keys](../../remotes/harmony-600/keys.md#the-keys-seen-in-runs). A configuration the SDK builds holds its own `allOff` when it makes All
Off's offer, [All Off's offer, built](#all-offs-offer-built).

## The device list and device mode pages on arch 14

**A device's own pages, the device lists and the activity menu are one kind of screen**: a page labels
the four buttons around the display, and pressing one of them does what its label says. Read first in
four configurations of real setups, one Harmony 650, one Harmony 600 and two Harmony 700.

**A device list row is two instructions**, where the Harmony One's is three with a beep in
front:

```
u8 2
u16 mode;   u8 0x7E        enter the device's mode
u16 1;      u8 0x80 + v    write 1 into the marker variable v, one per configuration
```

**A page labels the four buttons around the display** and binds only their scans, filled in this
order:

| order | scan | corner | label |
|---|---|---|---|
| 1 | 8 | top left | starts at x 3, y 40 |
| 2 | 2 | top right | ends at x 125, y 40 |
| 3 | 9 | bottom left | starts at x 3, y 90 |
| 4 | 34 | bottom right | ends at x 125, y 90 |

The y is a one line label's in any font. A two line label starts at 25 or 75, its second line one font
height below in the same font, which is 40 or 90 in the usual label fonts and 35 to 39 in smaller ones.
Every one of the 184 device list and device mode pages binds a prefix of that order, 414 of 414 right hand
labels on their corner pages end at 125 and 448 of 448 left hand ones start at 3, and every page holds four
but the last of its mode and one page of each 700's receiver mode. **A page stores its entries in another
order**, 9, 8, 34, 2 with an unbound scan left out, 184 of 184. **Every row list is bound once**: 300 of
300, none shared between two buttons or between a page and its copy.

### A corner page's chrome

**A corner page carries its own chrome**, with no call to a shared program:

```
op 2    0, 0, background       one picture for a page of one item or none, another for more, 173 of 173
op 17   queue 0x73 operand 1       173 of 184, absent on the 11 two row list pages
op 3    the top bar
op 16   title font;    op 4 or 5 at (0, 2), the title
op 16   counter font;  three texts at y 2: n / m, on a mode of several pages only, at x 0x6A, 0x71, 0x76
                       for two to nine pages, 98 of 98; 0x63, 0x6A, 0x6F on a two row list page
op 16   label font;    the labels
op 3    the bottom bar
op 16;  op 4 or 5      the bottom bar's word: Back on a device mode, Activity or Activities on a list
op 0
```

A mode of ten pages or more draws the counter further left, `0x63` and then `0x5C` from page 10. A mode's
block is its own tagged list, then per page its program and a **six** byte page record, `u24 list; u24
program`, since these models' pages carry no lead byte, then the entry.

**A device list's paging is its counter and nothing else**: no counter on 7 of 7 one page corner
lists, all of them the Harmony 600's, `n/m` on 135 of 135 pages of the 59 multi page lists, and a corner
list's record list `0x72` under tag `0x99` and `0x73` under tag `0x2D` at one page and at several, 53 of
53, so no page turn binding changes with the page count. A corner page holding one item draws the device
mode pages' one item background, 7 of 7, and every two row page after the first its list's first page's
picture, 30 of 30. A page added to a full list holds the new item in its first place, and a list of one
page gains the counter right after its title.

**A device mode page's chrome**, on the 83 device modes and 639 pages of the thirteen compiles; the SDK builds it
with `deviceModeChrome`:

| what | rule | agree |
|---|---|---|
| background | `OP_IMAGE` at 0, 0: the look's single picture for a page of one item or none, its crossed one for more | 639 of 639 |
| look | by skin and content key: 72 and 66 the colour look of 2026, 66 that of 2021 and 2023, 71 and 73 the monochrome; the one whose five pictures the configuration holds; 69, 74 and 75 not read | 13 of 13 |
| queued program | `0x11 lo hi 0x73`, base slot 11's first program no base slot 14 case names that opens with a one byte switch on variable 17, the sending flag; it draws the look's corner patch | 639 of 639 |
| bars | `DRAW_IMAGE_AT 0,0,0,0,128,16` the top bar after the queue; `DRAW_IMAGE_AT 0,0,0,0,128,128` the bottom bar before the word | 639 of 639 |
| bottom word | font 1, the first set of the title's size; "Back" at `floor((128 - width) / 2)` = 49, y 114; drawn inline once per configuration, every other page `TEXT_AT` pointing at that copy | 639 of 639 |

**The corner program**, which draws the sending mark, is one shape on every Harmony 600, 650 and 700 compile,
70 of 70 on 24, three runs back to back:

```
+0x00  12 11 01 00 u24 case0  01 01 03 u24 range   switch on variable 17: case 0, range 1 to 3
+0x0D  11 FA FF 07 00                              the tail: queue 0x07 0xFFFA, end
+0x12  02 72 70 u24 patch  14 u24 tail             case 0: the state's 12 by 10 patch at 114, 112
+0x1C  02 72 70 u24 mark   14 u24 tail             range: the mark at 114, 112
```

What `0x07 0xFFFA` does is not read.

**Which corner program a mode queues follows what is running**, in the Harmony 650's thirteen
compiles read. Three programs, differing in the patch they draw:

| program's patch | queued by | modes over the thirteen |
|---|---|---|
| grey | every device mode, every device list but the two row one, the idle device list | 87, 53 and 13 |
| red | the activity menu and every screen of an activity | 13 and 58 |
| plain | every other screen: Help's, the Remote Assistant's, the delay settings, the setup prompts | 2828 |
| none | the two row device list, from neither its key map nor its pages | 13, one per compile |

A page's own program queues its mode's corner program again, so the program is named on every page and not
only in the mode's key map.

**Logitech's background pictures do not follow those states.** Three of the five designed backgrounds are
shared across them: the idle device list draws the device pages' crossed picture and their one item picture,
and the activity menu's page of one row draws the same picture as an activity's page of one command. Of the
934 pages drawing a background, the 813 device pages are on the grey look and the 67 activity pages on the
red, while the 54 idle pages are split, 25 grey and 29 red, so nothing in Logitech's pictures marks the idle
state.

### What a compiled catalogue device puts where

**On twenty devices Logitech compiled from its catalogue**, in seven of the thirteen configurations, plus
one held out; the rules are read off the output and the SDK's `devicemode.ts` is their executable form:

| what | rule | agree |
|---|---|---|
| hard keys | each of 41 scans takes the first name of its preference list the device has, else nothing; `HARD_KEYS`, fitted | 546 of 546 |
| screen, first | `PowerToggle PowerOn PowerOff Teletext List Home Eject Subtitle Aspect Timer Return NextDisc PreviousDisc Triangle Circle Square Cross`, those the device has, whether or not a key holds them | 474 of 476 items, both rows |
| screen, rest | every command no key holds, sorted lower cased with `-` removed, then lower cased; stable | |
| label size | the first of six sizes, heights 15, 14 wide, 14, 13, 11, 10, where it is at most 59 on one line, 58 if it could split, or split with both parts at most 59; else the smallest, each part cut to a prefix plus `..` | 470 of 474 labels |
| label split | at spaces as a word wrap within 58; with no space, after `-` not followed by `-`, or lower case then upper case or digit unless that is followed by `-`; never at `/`; two lines at most; where no size holds it, the smallest, split at the first space or boundary | |
| label place | one line at y 40 or 90, two from 25 or 75 one font height apart; left from x 3, right each line ending at 125 | |
| counter | size 14, y 2: total ending at 125, `/` (5 px) before it, page before that, digits 7 px; none on one page | 128 of 128 |
| title | size 14, x 0, y 2; whole if at most `125 - 14 * digits(total) - 8`, else the longest prefix plus `..` that is | 125 of 128 |

The key lists and several pairs of the leading list are fitted to this population or ordered by choice,
and the title limit is a fit of two measured limits, so neither is confirmed beyond it. The `J` and the colon
have a code and a width in the character map, and every drawn code of the thirteen compiles resolves; whether `#`
has one is not known.

**Several devices added in one compile**, read on five of Logitech's compiles that each added two or three
catalogue devices to a Harmony 650 or 700 configuration, fourteen devices in all:

* The added devices' identifiers are consecutive, each one past the one before, and in the order of their
  rows on the device lists, 5 compiles of 5.
* A device mode's power key sends the plain command, never the records the device's power transition sends,
  0 of 13 devices. **So does a device whose power on sends a second command after it**: the command's own
  screen entry and an activity's entry naming it send the command alone, on two devices of three Harmony 700
  compiles, two of them one remote's: a video recorder switched on by its power toggle and then its TV/VCR
  command, and a television by its power on and then its TV command.
* Of the eleven devices whose catalogue entry gives an input plan, five got an input variable and six did
  not. Whether one was given matches whether the catalogue's power on resets input states on ten of the
  eleven; the eleventh got an `InputType` state of nine values, which its power on resets, and no input
  variable. What decides it is not read.

### A device mode's key map

**A device mode's own list binds every key**: 47 entries on all 21 device modes of the four
configurations, the four corner scans bound to nothing, one `0x72` and one `0x73`, and every other key an
action list or nothing, 547 of 547 bound keys sending that device's command. On the thirteen
compiles' 83 device modes the SDK's `deviceModeKeyMap` builds it:

| what | rule | agree |
|---|---|---|
| key map tags | presses of the 41 `HARD_KEYS` scans, the four corners and scan 25 (`0x99`), and `0x2D`: 47 | 83 of 83 |
| key map order | `compilerTagOrder`: the case hash masked to 16 slots doubled while over three quarters full, 64 here; `0x2D` before `0xA4`, the one shared slot | 83 of 83 |
| fixed entries | `0x99` `0x72` on `(record << 8) \| counter`, the record the activity menu names, one of two with the same keys and byte identical targets; `0x2D` `0x73` the queued program; corners nothing; the rest `0x7F` or nothing | 83 of 83 |

The slot order holds on all 6921 mode and page lists of two tags or more in the thirteen. The order
inside a shared slot is insertion order and not the tag's, `0xC3` and `0x87` being stored both ways, so
only the device mode's measured pair is answered. Which of the two records is named follows no
index, lower on seven compiles and higher on the six power hold ones, so it is read off the activity
menu.

### The two row list

**One device list per configuration is laid out in two rows instead of four corners**: a device per row
bound to both of that row's scans, 2 and 8 or 9 and 34, each binding running a row list of its own, its
label at y 35 or 79 and `x = floor((128 - width) / 2)`, 21 of 21. Its pages all draw one picture, the
corner lists' crossed one on the 650 and 700s and one of its own on the 600, and carry no queued
`0x73`. Its counter sits at `0x63`, `0x6A`, `0x6F`, ending at 118.

**Nothing enters it**, on the thirteen compiles: no `0x7E` anywhere in the container names its
mode, counted as the bytes `lo hi 0x7E` over the whole file, 0 on every compile against at least one for
every corner list and every row menu, 232 lists; no event map value is it; no page or program is shared
with another mode; and no configuration instruction is a run time builder, `0x7B` or an opcode `0x1F` to
`0x3E` with operand high byte `0xF7`. The firmware's mode switch has four direct callers and takes its
number only from an `0x7E` operand, the event map's value or fallback, or the mode stack, on all five
application builds of these models; a host can also queue an `0x7E` through command state `0x34` or write
the mode bytes through `0xB1`, neither a route for a person. Its mode number differs per compile,
from 166 to 337, and its record list is `0x72` under tag `0x99`, the corner lists' centre key
operand. So a page in it is not visible on a remote; the corner lists, four to a page, are the
device lists a person reaches, along with the Help key's "Select device" picker, whose rows run `0x7E`
directly and which is not counted as a corner list.

### Menu pages, built

**Every page of every menu, built from its number, its menu's page count, its fonts and its labels**, on
the 79 menus and 164 pages of the thirteen compiles: 40 activity device lists of 75 pages, 13 idle ones of
24, 13 two row lists of 43 and 13 activity menus of 22. The SDK's `fourSlotMenuChrome` builds a kind's chrome:

| what | rule | agree |
|---|---|---|
| kind | the idle device list is the corner list the activity menu's `0x99` entry reaches: `0x72` on `(record << 8) \| counter`, and that record's case for the counter's starting value queues `0x7E` on it; every other corner list is an activity's own; a list whose first page is two row is the two row list | the route lands on a corner list on 13 of 13 compiles; the kind of the other 66 menus follows from it |
| background | corner lists: a device mode page's single picture on a page holding one device, its crossed one for more; two row list: the look's `rows` picture on every page, which is the crossed one on both colour looks and one of its own on the monochrome look; activity menu: `activitiesSingle` for one activity, `activitiesFull` for two | 164 of 164 |
| queued program | corner lists: the device mode pages' corner program; two row list: none; activity menu: the corner program drawing the look's `activitiesPatch`, base slot 11's second such program on the colour looks and the first on the monochrome, which is the device pages' own there | 164 of 164 |
| bars | as on a device mode page, the top bar after the queue, the bottom bar after the labels | 164 of 164 |
| title | "Devices" on every device list, "Activities" on the activity menu, at 0, 2 in the font the page selects | 164 of 164 |
| counter | only where the menu has two pages or more; `n`, `/`, `m` at x `0x6A`, `0x71`, `0x76`, or `0x63`, `0x6A`, `0x6F` on the two row list, y 2 | 164 of 164 |
| labels | corner lists: the corner places above; rows: centred, y 35 and 79; one line on every row page; as many places as the page's own list binds | 164 of 164 |
| bottom word | "Activities" on the idle list, "Activity" on an activity's own list and on the two row list, "Devices" on the activity menu; the first font of the title's size that spells it, as on a device mode page, centred, y 114 | 164 of 164 |
| font selects | one only where the font changes | 164 of 164 |
| texts by reference | every text a menu page draws by reference points at the lowest addressed inline copy of the same glyph codes in the configuration, and every text drawn inline is that copy | 164 of 164 |
| page record | six bytes, `u24 list; u24 program` | 164 of 164 |

The fonts are read off the configuration and not built. Not known: a two line label on a row, a
tenth page, and the European skins 69 and 74 and skin 75, whose look is not read.

## The activity menu

**The activity menu lists the activities two to a page**, each across both buttons of a row, and it is
found by its record, not its rows: it is the one mode whose own key map maps the centre key's press,
`0x99`, through `0x72` on a record keyed by the activity counter and binds scan 4's press, `0x84`. That is
the menu its activity rows find on 23 of 23 Harmony 600, 650 and 700 compiles with an activity, and it
finds the menu on the one compile with none, in its mode 101. In the SDK, `fourSlotActivityMenu`; the rows' rule is
`activityMenuByRows`.

**It is the two row layout**, on the four configurations: each activity on both buttons of one row, 13 of
13, its label centred at y 35 or 79, 13 of 13, and each binding and each copy's binding running a row list
of its own, 52 of 52:

```
u8 2
u16 0xFF00 | entry;  u8 0x1F       select the activity's base slot 9 entry
u16 0;               u8 0x80 + v   write 0 into the device mode marker, the device rows' v, 4 of 4
```

**The menu marker `v` is one variable per configuration and every row of both kinds writes it**, on
27 configurations of a Harmony One, 600, 650 or 700 read: 2256 lists of a device row's shape write it 1 and 282 of an activity row's shape write it
0, none anything else, and its record is `first` 0, max 3, no transition and no name, 27 of 27. No action
list reads it, 0 of 27. Rows are not its only writers: outside them it is written 0 once on each of the
27, and 1 a further 2 to 9 times on each Harmony One configuration. Its index differs per configuration,
fifteen distinct over the 27. `menuMarkerOf`; `menuMarkerVariable` in `statetables.ts` is
the record. **The write outside the rows is base slot 9 entry 1's**: its scan 4 press binding calls a list
whose first instruction writes the marker 0, on 24 of 24 Harmony 600, 650 and 700 compiles, the rows
agreeing on every one. So a configuration with no row still names its marker.
`fourSlotMenuMarkerWriter`; the Harmony One is not read for it.

**Its paging is its counter and nothing else**, on the thirteen compiles: no counter on 6 of 6
one page menus, `n/m` on 16 of 16 pages of the 7 multi page ones at x `0x6A`, `0x71`, `0x76`, **the
corner lists' positions and not a two row device list's**, in the font the device mode pages draw their
counters in, 7 menus of 7, and the record list `0x72` under tags `0x99` and `0x84` and `0x73` under tag
`0x2D` at one page and at several, 13 of 13. A menu of one page gains the counter right after its title
when it grows.

**Its pictures differ from the device list's**: a page of one activity holds it on scans 8
and 2, label centred at y 35, and draws **the picture the activities' working screens draw on a page of one
command or none**, 4 of 4, which is neither its menu's first page picture nor any device list page's; a
full page draws a picture of the menu's own that no page outside the menu draws, 4 menus of 4, and a full
page after the first draws the first page's picture, 5 of 5. So a page growing from one activity to two
takes the full page's picture.

**Its order is not the person's to choose on these models**: MyHarmony offers its reorder screen only to
a remote carrying the `ActivityReorder` capability, and the Harmony 600, 650 and 700 do not.

## An activity's start and its screens

**Pressing an activity shows a "Starting" screen with its name, switches its devices on and to their
inputs, and ends on its working screen**, a page of commands shaped like a device's page. The parts:

### The enter list

**Every activity's enter list opens with its own start up screen**, then writes 1 into the variable
every command's delay step tests, and ends by writing 0 into it, 13 of 13. So the delay between
devices acts inside an activity's start, and also in All Off and in Help, which raise the same
variable; a device's own command pressed in device mode reaches no list raising it, [below](#the-delay-step-before-every-command).

**The enter list in full**, 13 of 13:

```
u16 startup;         u8 0x7E       the activity's own start up screen
u16 1;               u8 0x80 + S   the start variable
...                                the devices' writes
u16 activity;        u8 0x80 + c   the activity counter
u16 1;               u8 0x80 + F   a flag, one variable per configuration
u16 deferred;        u8 0x7F       [3F D000, 7E working] on one Harmony 600 compile, 3 of 3; the other
                                   10 call a list testing one variable, entering a Remote Assistant
                                   screen, then the working screen
u16 0;               u8 0x80 + S
```

The devices' writes are power on, then the inputs in the order the devices were switched on, then power
off: 40 of 40 activities, 72 input writes. A device with no power variable can have its input written too,
1 case. A device MyHarmony keeps on between activities is left out of the power off writes, [below](#a-device-kept-on-between-activities).

**`S` and `F` are stated by the Off key map**, 13 of 13, the Harmony 700 pair counted twice: base
slot 9's `idle` entry, the key map the remote installs when no activity runs, whose enter list maps
`CurrentLocation` through base slot 14, brackets both its lists with them:

```
tag 1:  [0x7F, 0x72 on CurrentLocation, S:=1, F:=0, 0x7F, 0x72 on CurrentLocation, S:=0]
tag 5:  [S:=1, F:=0, 0x7F or 0x72 on CurrentLocation, 0x72 on CurrentLocation, S:=0]
```

26 lists of 26: tag 1 in that shape 13 of 13, tag 5 opening with `0x7F` on 12 and with `0x72` on one
Harmony 600 compile. Every activity's enter list raises the same `S` and `F`, 40 of 40, and every command
prelude tests that `S`, 6100 of 6100. Both are records `first` 0, max 1, no transition and no name, 13 of
13; 51 other unnamed variables on the thirteen hold the same record, so the record alone does not single
either out. Their indices are the configuration's own: `S` from 46 to 59 and `F` from 28 to 44.
`startSequenceOf` in `families/harmony-600-650-700/start.ts` reads them; `startSequenceVariables` in
`families/harmony-600-650-700/statetables.ts` is the record.

### The start up screen

**A start up screen** is a mode of one page with an empty list, `00 00`, and 54 bindings to nothing, 13 of
13; its program is `[02 picture, 10 02, the title, three fixed lines from y 82, 00]`, the fixed lines the
same across a configuration's activities, 4 of 4. The title is "Starting" and the name, **broken
greedily at 126 pixels** onto y 5 and 19, each line centred at `floor((128 - width) / 2)`. 126 is
the Harmony 650's, and its compiles do not tell it from a limit of 127 to 130. On the Harmony 600 and 700
the compiles bracket the limit only between 116 and 130 and between 123 and 163, so 126 is applied there
by assumption. Font 2 holds only the letters the texts drawn in it use, the
start up titles and the status and battery messages.

### The working screen

**A working screen** is a four corner device mode page whose queued `0x73` has operand 2 on the 650 and 700
and 1, as a device page's, on the 600s, with "Devices" at 40, 114 where a device page has "Back", 27 pages
of 27, the device pages' title and label fonts, and a picture of its own for a page of one command or none
and another for more, 4 of 4. Its record is two entries: scan 25 as `0x72` on the first of the two records
for the key under Devices below, then a `0x73`, 13 of 13.

**Its commands are its devices' own screen items**: on the ten compiles that are not customised by hand,
every working screen item, 64 per copy and 23 distinct, is an item of one device's own screen pages, the
same list under the same label, so a command is named by its device and label (`activityScreenRows`).
Which commands, and in which order, is the platform's soft button list and an input. They fill four
corners a page in the order given, and a label is broken onto two lines as a device page's: kept whole
within 58 pixels, else greedily at spaces within 58, any threshold from 55 to 58 placing all 2038 measured
corner labels, at y 25 and 40 (75 and 90 in the bottom row), each line placed on its own.
**A name with no space is split at its first word boundary, as a device page splits it**: the LG TV's
catalogue name `SmartMenu` is drawn `Smart` over `Menu` on the working screens of 11 compiles of the
Harmony 650 and 700, in the font and at the places its device page draws it, and of the 151 working screen
items of the 21 compiles of the three models that run a list a device page shows, 150 carry the lines that
page draws. No compile of a Harmony 600 draws `SmartMenu` on a working screen, so
on the 600 this rests on the 650's and 700's compiles. The count of 2038 labels above reads each label back with
its two lines joined by a space, so it does not tell a name split at a word boundary from one broken at a space.

No corner label line in the page's label font is wider than 59 pixels, and the one 60 pixel word is drawn
in another font.

### A page that opens another: the favourites page

**An activity that shows favourite channels has a page of them behind an entry of its working screen**, the
one construct in Logitech's compiles of a screen entry opening a page of its own with a way back. On a
Harmony 650, three such pages in two configurations Logitech compiled, of one setup and of the same with a
second activity showing favourites, each a mode of two pages whose own list equals its activity's working screen's,
its first page binding scan 8 to `0x7E` that working screen's mode, the working screen's first page binding scan 8 to
`0x7E` the favourites page's mode, and every other corner a list writing the favourite's index and calling the one
shared list:

| what | as compiled |
|---|---|
| the opening entry | "Favorite Channels", in the working screen's first corner, bound straight to `0x7E` the favourites page's mode, with no list in between |
| the page's mode | a mode of its own whose own list is the working screen's, `0x99` `0x72` and `0x2D` `0x73`, so the centre key still says "Devices" and every other key falls through to the activity's map as on the working screen |
| the way back | "Commands", in the first corner of the page's first page, bound straight to `0x7E` the working screen's mode |
| what else the page holds | the favourites, three beside "Commands" on its first page and up to four on each page after it, paged with its own counter, the activity's name as the title on every page |

**Plain enters both ways, no push and pop**, which holds no state on the remote,
[entering a mode](../../config-format/modes-and-keys.md#entering-a-mode). So going back opens the working
screen on its first page, whichever page of it the entry sat on, and the way back is on the favourites page's
first page alone. The hard keys do on the page what they do on the working screen, the activity's map
answering them, so the Exit key sends what the activity binds it to and does not go back. **Nothing in a
compile puts such a page under a device's own page**, and no compile opens a page from a page. The Harmony 600
and 700 compiles hold no favourites page to compare, so this is known on the Harmony 650 alone.

**A subscreen, a page of a person's own commands a document states, is built by the SDK as this page is compiled**, on a
device's own page, on an activity's working screen and inside another subscreen, **but for its way back**. That is not
a corner but the key under the screen, which a device's page draws "Back" over and a working screen "Devices": a
subscreen's own key map is the map of the screen it hangs under with that key, tag `0x99`, bound straight to `0x7E` the
screen above, and its bottom line draws `<` and that screen's name, "< Amplifier", over the bar's white patch. So every
corner holds one of its own entries, four to a page as on any page, and the way back is on every page of it, titled
with its own name. **The key is bound so on 1778 screens of Logitech's 22 compiles for the Harmony
600, 650 and 700**: every Help screen, 1405, straight back to its activity's working screen under "Exit Help",
[an activity's Help](#an-activitys-help), and the remote's own screens under "Back", 286, "Exit", 65, and "Center
Button", 22. Of the other modes of those compiles that bind the key, 935 map it through a base slot 14 record,
`0x72`, the device pages', working screens' and device lists' "Back" and "Devices" among them, 2948 run a list and
289 bind something else or nothing. The white patch is part of the bottom bar, a picture of fixed width, 96 pixels at
its foot and narrower on its rounded top rows, with the word drawn over it as text; a way back wider than the 88
pixels the patch holds on the word's line is drawn over the same bar widened up to two pixels a side, as far as its
foot reaches before the sending mark at x 114, and one wider still is cut short with `..`.

**A subscreen is drawn in a colour of its own** in the SDK's build, and in no compile of Logitech's: it is given one
more look of the kind each state of the SDK's build has, a whole screen of one colour, the 12 by 10 corner patch in that colour and a
corner program drawing the patch or the sending mark, its pages queuing that program and its key map running it under
tag `0x2D`, [the corner program](#a-corner-pages-chrome). The colour is the document's where it states one, and
otherwise a shade of the screen above in brightness alone, each channel times 0.6, or 0.3 of the way to white where
the screen above is so dark that darker would hardly show, as on a dark grey. A
look costs a picture of 32773 bytes, a patch of 245, a base slot 11 entry, which has to stay below 256, and the
letters blended for its colour. With no colour stated for any subscreen a Harmony 650 shows the default colours, each
subscreen darker than the screen it hangs under, as that rule predicts. A colour a document states showed on the
Harmony 600, a subscreen stated orange as reddish or orange and one stated blue as blue,
[its display](../../remotes/harmony-600/display.md); on the 650 it is not checked, and the 665 and 700 are not known to
show a subscreen in its own colour.

On a Harmony 650 a subscreen runs as the reading above has it: opening one, paging through it and going back send
nothing, a command on it sends its code once, and the Exit key on a subscreen of a device's page sends what the
device's own map binds it to. **The way back on the key under the screen** shows the screen above and sends nothing,
on both pages of a device's subscreen, on one inside it and on an activity's. On a Harmony 600 on 0.2 the same holds:
a device's subscreens, one inside another, and an activity's each send their codes, and paging, opening a subscreen
and each way back send nothing. One level inside another is shown and no deeper; the Harmony 665 and 700 build the
same and are not known to have run it.

### The records keyed by the activity counter

**Four base slot 14 records are keyed by the activity counter**, on 4 of 4:

| record | keys | an activity's case | the idle value's |
|---|---|---|---|
| working screen, 1 | activities and idle | enter the screen its start sequence ends on, 13 of 13 | queue a further record |
| the key under Devices, 2 with the same cases | activities and idle | enter its own device list, "Activity" at the bottom | enter the one saying "Activities" |
| keypad map, 1 | activities only | `0x1F` with `0xFF00 | entry`, its own, 13 of 13 | none |

**Their key sets follow from the counter**: values 0 to its maximum, the idle value its `first`,
the activities the rest; on the thirteen the counter is `activityStateVariables`' record exactly,
the idle value at the maximum, and each of the four is stored in `compilerCaseOrder`, the key under Devices
having two records on every compile. Every key there is below 16, where that order is ascending, so this
pins nothing beyond ascending. Which record is which is read off what its cases do, the SDK's
`activityKeyedRecords`.

**The keypad map record exists exactly where an activity does**: it is in every Harmony 600, 650 and 700
compile holding an activity, and Logitech's one compile with no activity has none. It is named once per file, by the case 0 program of a record of one case, and nothing found maps
through that record, so what runs the keypad map record is not known. Starting an activity
installs its keypad map without it, since the activity menu's row and the activity key both select the set
themselves.

Every device list's scan 25 evaluates a record keyed by `CurrentLocation` whose one case, for 0, queues the
working screen record: the 17 those records enter and one more per configuration, 21 of 21.

### An activity's two screens and its cases, built

On the 40 activities, 63 working pages and 186 cases of the thirteen compiles; the SDK's `activityScreenChrome`
builds them:

| what | rule | agree |
|---|---|---|
| start up record | presses of scans 1 to 54 bound to nothing, in `compilerTagOrder`; one page, list `00 00`; page record six bytes | 40 of 40 |
| start up program | `02 0,0 picture` by content per look, `10 02`, the title lines, the three fixed lines, `00` | 40 of 40 |
| start up title | "Starting" and the name, broken as above, y 5 and 19, each `floor((128 - width) / 2)`; the name is the working screen's title on every page | 40 of 40 |
| fixed lines | "Please keep the", "remote pointed at", "your system", centred, y 82, 96, 110 | 40 of 40 |
| start up texts | by reference to the lowest addressed inline copy of the same glyph codes, or that copy | 163 of 163 |
| start up font | font 2, read off the configuration's start up screens, not built | 40 of 40 |
| working background | `activitiesSingle` for one command or none, the look's `workingSeveral` for more | 21 and 42 pages |
| working queued program | the activity menu's corner program | 63 of 63 |
| working chrome | a device mode page's bars; "Devices" in the bottom word font, centred, 40, 114, by reference to its one inline copy or that copy | 63 of 63 |
| working record | `0x99` `0x72` on the activity menu's `(record << 8) \| counter`, then `0x2D` `0x73` on the queued program, in `compilerTagOrder` | 40 of 40 |
| case shape | `11 u16 operand u8 opcode 00`, five bytes, in all four records but the working record's idle case | 186 of 186 |
| case operands | working: the mode the start sequence ends on, 40 of 40; Devices idle: the list the activity menu's route reaches, 26 of 26; Devices activity: one activity device list, the same in both records, no other activity's, 40 of 40, which one read; keypad map: read, `activityKeyedRecords` | as stated |

Not confirmed beyond these compiles: the fixed lines' wording in any language but English, and their
places for a start up font that is not 14 high.

### An activity's own device list

**An activity's own device list is the idle one reordered**, 13 of 13: the idle list's record
entries, page count, rows per page, backgrounds, title and counter, with the activity's devices first in
the order its enter list writes their power variables 1, then the rest in the idle list's order, and
"Activity" at 39, 114 where the idle list has "Activities" at 35, 114, both in font 1. A device with no
power variable stands in the enter list's power group as `00 0000`, 3 of 13. Each label is the idle list's
instructions for that device moved to its new corner, x 3 or ending at 125 on a column change and 50
pixels on a row change, 63 of 63. Each row runs a list of its own, byte identical to the idle list's row
list for that device, 63 of 63.

**Built** by the SDK's `activityDeviceList`, which equals every activity list of the 23 compiles with an
activity, 78 of 82 lists, 149 pages and 515 rows, the other four being one French Harmony 650 compile's,
which is not read; on the Harmony 650, 53 of 57. The counts are per configuration; the 22 hold 13
distinct sets of devices:

| part | built as | standing |
|---|---|---|
| rows | every idle list device, the activity's first in its enter list's power order, then the rest in the idle list's order, four to a page in `FOUR_SLOT_ITEMS` order | the rest's order read: it is the two row list's on 23 of 23 and ascending device identifier on 17 of 20, and neither builds it |
| row lists | `[7E mode, marker := 1]`, one per row on the page and another on its pool copy | 515 of 515 rows bind different lists on the page and the copy |
| record | `0x99` `0x72` on `(record << 8) \| CurrentLocation`, the one record whose single case, for 0, maps the counter through the working screen record; `0x2D` `0x73` on the device pages' corner program; `compilerTagOrder` | every device list and the activity menu's `0x84`, 151 of 151 on 23 compiles |
| pages | `menuPageParts` for an activity device list, "Activity" at 39, 114 in the first font of the title's size spelling it | 149 of 149, texts compared by place and glyph codes |
| text form | every text by reference to its lowest inline copy where one exists, inline otherwise | 22 of 22 configurations |
| labels | each device's font and glyph lines as the idle list draws it | read: letters and fonts unbuilt |

Composed again from the idle list, the 78 lists draw the compiler's raster on 149 pages of 149.
Not known: the order of the devices an activity does not switch on; and a label's font, where a candidate
rule, the list's main label font unless a line would be wider than 59 pixels in it or it lacks a glyph,
fits 143 of 143 labels and was fitted on them, so it is a guess beyond them.

### An activity's extra steps

**An activity can be given extra steps at its start and at its end**: a pause, or a command of one of its
devices. Where they sit was read on a Harmony 650 compile made for it, an activity pausing three seconds and sending
a command at its start and sending one at its end, its enter, input, leave and resume lists read instruction by
instruction beside a compile of the same setup made before the steps were added. A Harmony 600 and a Harmony 700
configuration, each set up by its owner in Logitech's software, hold steps too, three activities between them, read
as commands and a pause at the start and commands at the end. On the 650 compile:

* **the start's steps are appended to the activity's input list**, after the input writes, so the enter
  list runs them before the unused devices are switched off, and the resume list, tag 5, which calls the
  same input list, runs them too;
* **a pause is one `0x7C` per device of the activity**, its operand `(group << 8) | tenths`, with nothing
  sent before it, as a sequence's pause is; the three were in the order the activity lists its devices,
  where its enter list switched them on in another;
* **a command is a call of a send list of the key's shape**, the delay prelude, the `0x7D` and the
  device's `0x7C` quantity, sending the one block copy of the command's record, the recording without its
  leading gap. The compile reused a send list and a copy it already held;
* **the end's steps go in the leave list's bracket**, `S := 1`, the call, `S := 0`, where an activity
  without them has the null leave handler or the bare pair.

```
enter   [7E startup, S:=1, call power on, call inputs, call power off, c:=activity, F:=1, call deferred, S:=0]
inputs  [input writes..., 7C (g << 8) | t for each device of the activity, 7F send list]
leave   [S:=1, 7F send list, S:=0]
resume  [S:=1, call inputs, F:=1, call working, S:=0]
```

**Built** by the SDK's `FOUR_SLOT_START.steps`, which keeps the enter list's writes inline as every
build of the SDK does, so the steps go in a list of their own: the enter list calls it straight after the
input writes and before the power off writes, the resume list straight after the same input writes, and
the leave list is the bracket above. A pause is a wait per device in the order the enter list switches
them on; a command is the send list a sequence's step gets, with a one block copy of its own. Built from
the document a takeover makes of that compile, the two records the steps send are the compile's byte for byte; the
lists differ in number and in where the steps sit, and the pauses' order with them.

**Two limits are refused before anything is built**: a pause over 255 tenths, the `0x7C` operand's byte,
and steps that would hold more than 40 instructions in the action queue at once, each pause costing one
per device; for an activity of three devices, ten pauses at the start reach 38 of the 40.

**After the input writes is not after the input codes**, on a Harmony 650: an input write states where a device is
to end up and its code goes out later, while a step's command is a send of its own. With a start's step running a
sequence of one command, a pause of 2.0 seconds and a second command, the first command goes out before both
devices' input codes, one input code between the step's two commands and the other after them, the pause between the
two commands kept, 2015 ms of silence before the second. An end's command goes out before the codes that switch the
devices off. With a pause of 5.0 seconds as the sequence's first step, both input codes go out before its first
command, 3141 ms of silence between the two commands. What times an input's code is not read. Each step's command goes
out once, the pauses kept and the end's command first, and so do a pause and a command as a start's steps of their own,
the command the start's last, and a command as an end's. On a Harmony 600 on 0.2 a start's step and an end's step each
send their commands too, the end's before the power offs.

**Each device keeps its own order, while how the devices interleave differs.** In the same starts of one bench
document, on a Harmony 600 on 0.2, a 650 on 0.4, a 665 on 0.5 and a 700 on 2.8, every device's codes went out in the
order stated for it, while the devices interleaved differently: TV kijken's steps for the KPN box, its 7 and the
channel 12, fell between the LG TV's menu codes on the 600, in both runs of that start, and after the LG TV's OK on the
other three; in Plasma kijken started from Film kijken, the Plasma's second AV fell inside the step's sequence on the
600, its 2.0 s pause coming out at 4.4 s, and before it on the other three, the pause at 2.3 s. What decides the
interleaving is not read, so a bench test checks such a step's order per device, `order: "per device"` in
`packages/bench/src/irsession.ts`.

**Beyond what Logitech's software offers**: their screen gives the end commands
only, and no step running a sequence. A pause after the end's command is a wait per device inside the leave list's
bracket after the call. A step running one of the activity's own sequences is a call of a copy of the sequence's
list, made as a key's copy is; the queue's model before the build follows the call into the copy, and the start
then holds the copy's instructions under its own remaining ones. A takeover reads such a step as a run of the commands and
pauses the sequence runs, a call of a list that runs more than one code or a pause, since the configuration does not
name the sequence: the copy is the step's own, and the label a screen entry draws for the same sequence sits on
another copy. A sequence of one command and no pause is told from a step sending that command by
the list the step calls: the copy holds a call of the command's send list and no send of its own, where a command
step calls the send list itself. The Harmony One places the same steps its own way,
[its compiler](../harmony-one/compiler.md#an-activitys-extra-steps).

Not known: the Harmony 600's and 700's lists instruction by instruction, since their steps were read through the
reader alone, with no configuration of the same setup without the steps to hold them against.

## The idle device list, the activity menu and Off, built whole

**Their whole records**, built by the SDK's `screenrecords.ts`, on 22 compiles, 2 Harmony 600, 7 Harmony 700 and 13
Harmony 650, byte for byte, 41, 43 and 22 pages; one French Harmony 650 compile is not read.

| part | built as |
|---|---|
| which mode is Off | the first `0x7E` reached depth first from the list the Off key map's enter list calls first, `idleEnter.first`, 22 of 22. The mode "Do you want to turn off your system now?" is not Off: entered by Help lists, a wide own list, both its calls `[07 FFF5, 1F FF00 \| idle entry]`, 22 of 22 |
| own list | idle list: `0x99` `0x72`, `0x2D` `0x73`; activity menu: `0x99` `0x72`, scan 4's press `0x72`, `0x2D` `0x73`; both narrow; Off: the 54 keypad presses bound to nothing in `compilerTagOrder` |
| entry, page record | the mode entry of kind 0; six byte page records, `u24 list; u24 program` |
| page list | each button's press calling that button's list, in `FOUR_SLOT_STORED_ORDER`; a device row one corner, an activity row two buttons, scans 8 and 2 or 9 and 34; `00 00` on Off |
| copy | the same bindings calling each button's other list, in place, paired by rank in mode page order |
| row lists | device `[7E mode, marker := 1]`, activity `[1F FF00 \| entry, marker := 0]`, one per button on the page and one on the copy; 286 and 312 lists |
| programs | `menuPageParts` for the menus; Off `fixedLineScreenParts` with "Turning system off", font and picture as a start up screen's |
| text form | by reference to an inline copy outside the three records where one exists, else inline once and by reference after |
| menu order | the description's, since no owner of these models chooses one |

**Read, not built**: the mode numbers, the rows' labels (font and glyph codes), each button's base slot 10
lists, the marker variable, the fonts, the own lists' operands, the pictures by content, and the addresses
of the texts drawn by reference outside the three records, which the pass over every text
generates. Every other byte of the three records, 17326 over the 22, is built. Not known: any wording but English,
and any architecture but this one.

## The firmware's own screens, built whole

**The screens the firmware shows on its own**, "USB Connected", the battery and learning screens and the
"add an Activity" placeholders, built by the SDK's `firmwarescreens.ts` on 22 compiles: 2 Harmony 600 and 13
Harmony 650 with modes 0 to 13, 7 Harmony 700 with modes 0 to 18, byte for byte. Every one is
one page, laid out in mode order, own list, program, page record, entry; its page list and copy are `00
00`. 5435 bytes on a Harmony 600 or 650 and 8864 on a 700, lists included.

| own key map | screens | bindings, all in `keyMapEntries`' hash order |
|---|---|---|
| placeholder | the two "add an Activity" screens | every key event swallowed, `00 00 00`, but scan 25's press, `07 FFFC`; mode 0's is the table after the end marker on the 600 and 650 |
| battery | blank, Insert batteries, Unable to charge, the 700's four frames and "Please charge your remote" | tag `0x06`, the enter handler, writing 1 to `lowBattery`, the wiring's low battery flag; every key event swallowed |
| low battery | Low Battery | the battery map, and scan 25's press calling `lowBatteryExit`, wiring front list 0, or 1 on the 700 |
| usb | USB Connected | tag `0x06` and every key event but the three presses calling `key`, those keys' releases and repeats included; tag `0x07` calling `cleared`, on the 700 the wiring's front list `usbLeave`, whose first call is `cleared`; the presses of scans 11, 12 and 51 calling step 1, 2 and 3 |
| none | Update and Upgrade Successful, the learning screens and the blanks after them | none: `00 00` |

The lists "USB Connected" runs, `u` its variable, one per configuration: `key [07 FFFF, u := 1]`, `cleared
[07 FFFF, u := 0]`, step k `[1F FB0k, 7F test k]`, test k `[71 8000|u, 7F advance k or 07 FFFC on k = 3, 7F
key]`, advance k `[07 FFFF, u := k + 1]`. So the presses of scans 11, 12 and 51 step `u` and the third pops
the mode, while every other key event, the three keys' own releases included, resets it. How a
person completes the sequence is not known, and what `07 FFFF` does is not read.

| screen | lines, font, y | x |
|---|---|---|
| add an Activity on this button | body: "Use the Harmony" 30, "setup software to" 45, "add an Activity on" 60, "this button." 75; then the bottom line, the bar and "Exit" | 0 |
| add Activities | body: the first two lines of the above, "add Activities." 60; the bottom line | 0 |
| USB Connected | large: 96 | centred |
| Low Battery | large: 5; the bottom line | centred |
| Please charge your remote, 700 | large: "Please charge your" 5, "remote" 19 | centred |
| Insert batteries | body: 61 | centred |
| Unable to charge | body: "Unable to charge" 61, "batteries" 76 | centred |
| Update Successful | body: 61 | centred |
| Upgrade Successful | body: "Upgrade" 61, "Successful" 76 | centred |
| Ready to learn | body: "Ready to learn" 46, "command from" 61, "other remote." 76 | centred |
| Command Received | body: "Command" 61, "Received" 76 | centred |
| Terminate Entry | body: 61 | centred |

Each program is the background picture at `0, 0`, its lines with a font selected only where another is in
effect, the bottom line where it has one, and the end. Centred is `floor((128 - width) / 2)`. A text is
inline the first time these screens draw it in mode order and by reference after; no text is drawn by
reference to a copy outside them.

**Read, not built**: the wiring's description, the body and large fonts, each screen's background and bar
picture off its own address fields, and "USB Connected"'s variable and list indices; every other byte, 136493 over
21 compiles, is built. The French Harmony 650 compile is not read, and neither is any wording but English.

## Every text, generated

**Every text a configuration draws**, built by the SDK's `screentexts.ts` on 22 compiles, byte for byte: each text's glyph
codes spelled from its word in its font, its place by its screen kind's rule, and its form, for every text
in the configuration.

| what | rule | agree |
|---|---|---|
| form | the first text in address order to draw a run of glyph codes draws it inline, opcode 5; every later one is opcode 4 pointing at that copy's codes, its start plus 3. Matched on the codes alone, whatever font the copy is drawn in, and on whole runs: a run equal to the tail of an earlier one is drawn inline | 63992 of 63992 draws on 24 compiles, the French one and the one with no activity included |
| corner page title | 0, 2 | |
| page counter | `n`, `/`, `m` chained so that `m` ends at 125, y 2; on the two row list at `TWO_ROW_COUNTER_X`, ending at 118. Decided by the screen kind; on the built pages the same split as the page program holding an opcode 17 or none | |
| corner label | from x 3, or ending at 125; one line at y 40 or 90; two lines at 25 and `25 + h`, or 75 and `75 + h`, `h` the font's height | |
| row label, two row list and activity menu | centred, y 35 and 79 | 143 and 78 draws |
| bottom word | centred, y 114 | |
| start up and Off heading | broken greedily at 126 pixels onto y 5 and 19, each line centred, as [a start up screen's](#the-start-up-screen) | |
| fixed lines | centred, y 82, 96, 110 | |
| firmware screens | the templates above | |

Every place row holds on the 22 byte for byte, 16070 draws on screens built here: firmware 542, fixed line
403, corner page 14325, two row list 528, activity menu 272.

**Not built by that pass**: help, the Remote Assistant and the delay screens, which builders of their own draw, the one text programs no page draws,
which the two delay countdowns reach, the welcome tour and the thirty status screens, 44300 draws over the
22. Their texts keep their glyph codes and places as read; their form is generated, since a reference may
cross between a built and a left out screen either way.

**Read, not built**: each text's word through the character map, and its font; a label's lines, by the
rule of a compiled device's page above. A text whose codes the character map does not resolve keeps its
codes and is still placed and given its form, 3 on built screens of the 22. A glyph code of
128 or more is not read. A built text's place is read to find its role and placed again from the role: given the
roles, the rules regenerate every place, form and address, 205792 bytes over the 22. The container the description
navigates still holds the opcodes, codes and reference addresses, and is the second input. A configuration whose
wiring or menus are not read is not built; any wording but English is not read.

**The letters themselves are Logitech's artwork.** A configuration the SDK builds draws its own; the firmware facts
a shared glyph relies on are on [the Harmony 650's display page](../../remotes/harmony-650/display.md).

## The welcome tour and the Remote Assistant

**The welcome tour is ten screens, and in Logitech's skipped form no instruction anywhere enters any of
them**, 19 of the 22. Its start list, the wiring's `tour`, `[mark := 1, 7F quiet]` in that form, is
called by `startTour` and, with the Remote Assistant on, by the Assistant's gate `[71 8000|mark, 7F tour,
7E assistant screen]`; the mark is also read by `[71 mark, 7E Off]`, which `idleEnter.first`
calls. Leaving the start list out as well needs those three lists changed and the mark
variable dropped from base slot 13.

**The Remote Assistant is a branch on one variable**, and MyHarmony's `RemoteAssistant` setting switches
it. With it on, every start of an activity ends on a screen titled "Remote Assistant" instead of the
activity's own: "If any devices are not setup correctly, press "Help" now.", with "Turn off Assistant" on the lower
left key and "Exit" under the screen. Picking the running activity again shows it again. After All Off, and when the
remote wakes with nothing running, a second screen says "If any devices are still On press "Help" now.". Neither
screen binds Help, so Help there is the Help of what is running. "Exit" goes on to the activity's own screen, or to
the activity menu after All Off; "Turn off Assistant" does the same and writes 1 into the variable, which stops both
screens, until the remote starts again and seeds its variables afresh. On a Harmony 650 on 0.2 holding the SDK's
build with the Assistant on, the variable, read over USB at data memory `0xE10` plus its number, is 0 after the
write, 1 after "Turn off Assistant" and still 1 after All Off, which shows the activity menu and no Assistant, a
further start and All Off showing none either, and 0 again after the batteries come out, the Assistant's screen back.
A Harmony 600 on 0.2 and a Harmony 700 on 2.8 do the same, the variable read at `0xE4B` and `0x91A`, its number plus
`0xE10` and `0x900`: 0 after the write before any start, the Assistant's screen after a start, 1 after "Turn off
Assistant", and still 1 after All Off with no Assistant shown; the clock read beside the variable runs on between the
reads, so plugging the remote in does not restart it. On the 600 the first start's Assistant screen left with Exit
shows again when the activity is picked again, as the build has it, since only the lower left key's lists write the
variable. Whether taking the batteries out resets it on the 600 and 700 is not known.

On the 21 compiles of Logitech's with it on, Harmony 600 skin 71, Harmony 650 skin 72, Harmony 665 skin 75 and
Harmony 700 skin 66, 69 activities, it is stored the same way:

* **one variable**, unnamed, starting at 0, highest value 1, no transition; on the Harmony 700 it is the variable the
  wiring's leaving of USB tests, on 7 of 7;
* **the gate**, the wiring's `assistantGate`, four lists: `[1F FB00, 7F t1]`, `t1 = [71 80|a, 7F g2, 72 location]`,
  `g2 = [1F FB00, 7F t2]` and `t2 = [71 80|mark, 7F tour, 7E Off screen]`, so while the variable is 0 and the tour
  has run it enters the Off screen, and otherwise it maps the location as the off form does at once;
* **per activity two lists**, `[1F FB00, 7F branch]` and `branch = [71 80|a, 7E Assistant screen, 7E working]`,
  called by the deferred list's second instruction, `[3F D000, 7F outer]`, and by tag 5's second to last;
* **per activity a screen**, one page, its own list binding the key under the screen, `0x99`, to entering the working
  screen and its page binding the lower left key, `0x89`, to `[a := 1, 7E working]`;
* **the Off screen**, `0x99` mapping the location and `0x89` running `[a := 1, 72 location]`;
* **one copy of each screen's turning off list that nothing names**, six on a setup of five activities, which a
  configuration the SDK builds leaves out.

**Where it is off**, on 4 compiles, Harmony 600 skin 73, two compiles of one Harmony 650 setup and a Harmony
650 setup compiled in French, 17 activities: every deferred list is `[3F D000, 7E working]`, tag 5 ends
entering the working screen itself, and the quiet list, the idle resume and the idle entry's second step map the
location directly; none of the lists or screens above exists. One setup compiled with the setting off and on shows
what it changes: **the setting costs 26 lists, 6 screens and 1 variable** on that pair. The named variables are 79
in both, since the Assistant's variable has no name; the totals are 113 and 112.

**Built**: a configuration the SDK builds with `RemoteAssistant` on holds the Assistant in this form on the Harmony
600, 650, 665 and 700, without the copies nothing names, so a setup of five activities on a Harmony 650 costs 20
lists, in Logitech's words drawn in the SDK's look; one of no device holds the off form, since the screens speak of
devices that are on and are drawn in the device list's fonts. It runs on a Harmony 650 on 0.2, a Harmony 600 on 0.2
and a Harmony 700 on 2.8, above; on a 665 it is not known.

**The "Starting Activity" screen is not switched by anything read.** Every activity's enter list opens with its start
up screen on every compile, with the Assistant on or off, and MyHarmony offers these models
three remote settings, the screen light, the tilt sensor and the Remote Assistant, and none for it.

## The delay step before every command

**Every command list opens with a `0x7F` call**, 422, 188 and 372 on one Harmony 650, 600 and 700
configuration each: `0x1F` loading 1, then a list testing a variable against it with `0x71` and, while it
matches, calling a list of the device's own that is one `0x72` on that device's `InterDeviceDelay` variable
through a base slot 14 table. The variable is 52, 46 and 59, and every list writing it sets it to 1 and
back to 0 inside itself, 31, 27 and 50.

**Both operands are constants around the start variable**, over the thirteen compiles, 6100 send lists of
6100 opening with the prelude: `load` is `0xFB01` on all of them, and `condition` is `0x0000 | S`, equality
and one arm, `S` being the variable every activity's enter list sets to 1 as its second step, after the
start up screen, and to 0 as its last, 40 activities of 40, one `S` per configuration.
`SEND_PRELUDE_LOAD` and `sendPreludeCondition`.

**Those writers are, and are only**, each reached by one tagged list entry: an activity's handler
lists, tag 1 (its start), tag 2 (left) and tag 5 (selected again); the Off key map's tags 1 and 5, which is
All Off, whose `0x72` queueing the all off list sits between raising the variable and lowering it; and a
mode's enter handler, tag 6, on 16 of the 69 screens drawing "Exit Help" on the 650 and on every
"Attempting to fix" screen. A leave list, tag 2, is the bare pair and sends nothing, unless the activity has
an end step, [above](#an-activitys-extra-steps). No device mode record,
page key, call, transition or queued instruction names one. So the delay between devices applies in an
activity's start, in All Off and in Help, which a Help key pressed in device mode reaches through the Off
key map, and not to a device's own command pressed in device mode:

| writers of the start variable | a Harmony 650 | a Harmony 600 | another 600 | a Harmony 700 | another 650 |
|---|---|---|---|---|---|
| activity, tags 1, 2 and 5 | 3, 3, 3 | 3, 3, 3 | 2, 2, 2 | 5, 5, 5 | 6, 4, 6 |
| the Off key map, tags 1 and 5 | 2 | 2 | 2 | 2 | 2 |
| Help question, tag 6 | 16 | 12 | 12 | 27 | 22 |
| "Attempting to fix", tag 6 | 4 | 4 | 3 | 6 | 5 |

**Each table case is read**: 21 cases, 0 to 20 tenths, each a screen program queueing `0x67` with
`(group << 8) | value` for the device's own group, so tables differ per device in that byte only, stored in
the order 0 to 15, 17, 16, 19, 18, 20. `load` and `condition` are private to each command, `delay` shared
by the device, 1598 of 1598.

**What the queued entry does, on a Harmony 650**: the value holds back the device's **own**
command by a tenth of a second per unit, 15 units lengthening the silence before that device by 1.506 s in a
start and 1.505 s in All Off, while the same change to the device sent before it left the start's silence at
0.620 s. The wait begins once the device sent before it has gone, so it does not count down alongside the
other devices' waits as a per device quantity would.

**And it is read in the Harmony 650's 0.2 build**: the entry waits in the queue as a send of
its device does, and starts only when no entry ahead of it names that device, so after the device's earlier
codes and the quantities beside them. Once started it counts down a tenth per tick, and **while it runs the
remote gives out no code of any device**; when it ends, the device's first queued code goes before any other.
So the delay between devices is a silence in front of that device's next code which every device keeps, and it
does hold back a device queued after it. The Harmony 600's 0.2 holds the same code; on the 650's 0.4, the 665's
0.5 and the 700's 2.8 it is not read. In the SDK, `sendPreludes` and `interDeviceDelayCases`; `composeDevice` emits
all of it on these models.

**A delay saved on the remote** is read back over the configuration's own at every start, by the restore
list `start.reset` above.

## Arch 14's entry 1 and an activity's key map

**On these models the prefix and the left over entry are generated**, entries 0 to 4 and the leftover
entry's bindings, order and lists, 13 of 13; [the firmware's own wiring](#the-firmwares-own-wiring-on-arch-14)
above has them.

**Entry 1 holds the activity keys** (Harmony 600, 650 and 700). It is a prefix entry nothing
selects, and its press entries for the three activity keys are one of two four byte forms in all 13
Logitech compiles measured:

| key | scan | press entry |
|---|---|---|
| Watch TV | 5 | `80+scan`, `FF00 + n`, `1F`: select entry `n`, an activity's key map |
| Watch a Movie | 1 | the same |
| Listen to Music | 7 | the same, or `80+scan`, `p`, `7F`: call list `p` = `[07 FFFD, 7E m]`, push the mode and enter the "add an Activity" mode `m` (mode 0 on the 600 and 650, mode 4 on the 700) |

Both forms are the same length, so putting an activity on a key or emptying one is a same length edit, in the SDK
`setActivityKey` and `clearActivityKey` in `packages/config/src/families/harmony-600-650-700/activitykeys.ts`, and
`composeActivity`'s `activityKey`. **Emptying needs list `p` to exist already**: Logitech compiles it only
while some key is empty, 6 of the 13, which are two setups, and adding it is a length change.
**Appending the list first works**: with `[07 FFFD, 7E m]` appended and the key then emptied, a Harmony 650 whose
compile had all three keys taken opens the "add an Activity" screen from that key. The Harmony One is not compared.

**Which activity a key gets is not its type alone**: an activity saved again as `Custom`, its group
read back as 0, kept the Listen to Music key in Logitech's compile, and an activity `Custom` from the start
held none. Over fifteen compiles a key is empty exactly where the activities number two, Listen to Music
each time. MyHarmony assigns the three keys in a button map of their own, its "Customize Activity Buttons"
screen, which offers no empty choice.

### A device kept on between activities

**A device kept on between activities**, MyHarmony's per device power setting
(`IsPoweredOnBetweenActivities`), has its write of 0 left out of the start of every activity that
does not use it, and nothing else changes: it is still switched on by the activities that use it and still
in the All Off list. Read on one device in one compile pair on the Harmony 650. The SDK's `keepDeviceOn`
applies it to the activities a configuration holds, and `activityPowerTargets`'s `keepOn` to an activity
composed after; applied to the compile without the setting, the starts equal the compile with it.

### An activity's key map

**An activity's key map is built from two roles** (Harmony 600, 650 and 700), in the 40
activities of the 13 Logitech compiles read:

| keys | press entry runs |
|---|---|
| VolumeUp, VolumeDown, Mute (scans 14, 15, 16) | the **volume** device's own device mode list for that scan |
| every other scan | the **control** device's own device mode list for that scan: the channel changing device, else the one that plays |
| UpArrow, DownArrow (26, 27), unbound in the control device's own map | its DirectionUp, DirectionDown lists (50, 42); right on 5 distinct activities and wrong on 4 in the 13 compiles, and right on all 3 it fires on in two contributed Harmony 650 configurations |
| ChannelUp, ChannelDown (31, 32), where its own map runs the DirectionUp and DirectionDown lists there | its SkipForward, SkipBack lists (38, 21); fires on one activity, a disc player's, and agrees with Logitech's stated map there |
| Exit (12), where the control device's own screen has an item labelled `Exit` | that item's list; the same one activity |

The **same base slot 10 list** as the device's own map, never a copy: 1254 of the 1328 activity key
bindings, and none of the other 74 runs a list with the same codes. The result is Logitech's set key for
key on 20 of the 40 activities, about 14 distinct; the other 20 are nine copies of one activity, four keys
each, and 11 activities of three configurations customised by hand. On two Harmony 650 configurations set
up by other owners it is Logitech's on 4 of 6 activities and 223 of 226 keys, the three others on the one
activity each that a user may have edited. A display device that neither changes channels nor plays
contributes no key. Scans 26 and 27 are `UpArrow` and `DownArrow` and 50 and 42 the pad's, decided from the
device maps, [the 600's keys](../../remotes/harmony-600/keys.md). In the SDK, `activityKeysFromRoles` in
`packages/config/src/compose/activityroles.ts`. **Help, scan 3, is the one key the roles do not give**: every
activity's map binds its release to the activity's own "Attempting to fix the problem" mode and its repeat
to `[07 FFFD, 7E <Delay Fixing>]`, 40 of 40, and on the later compiles one activity with nothing to send
unasked enters its first question instead, [an activity's Help](#an-activitys-help), while no device mode binds scan 3 at all, 0 of 83, so Help
is the running activity's own binding and not a device's.

**A pass through device**, one in an activity that MyHarmony gives no role, an HDMI switch the picture only
passes through, is switched on in the activity's start and set to its input, and bound no key and no screen
item. Read on one Logitech compile with the role stated, a Harmony 650's; a Harmony 700 configuration its owner
published has the same shape with the role inferred. Nothing in a configuration states the role: a
display device with no key and no screen item looks the same. In the SDK, `activityFromRoles` in
`packages/config/src/compose/activityroles.ts`.

## An activity's Help

**What it is for a person.** Something did not come on with the activity. Help, pressed and let go, shows
"Attempting to fix the problem..." while it sends again the activity's power and input commands, then asks
"Did that fix the problem?". No goes through the activity's devices one question at a time, "Is the TV
on?", "Is the amplifier set to the CBL/SAT input?": No sends that command again and asks "Now is the TV on?",
whose No sends it once more and asks the first question again; Yes to "Now is" asks "Did that fix the
problem?" again, and its No goes on to the next question. Yes to a first question goes on to the next one,
and Yes to "Did that fix the problem?", the last question's Yes and the key under the screen, "Exit Help",
go back to the activity's screen.

**How it is stored**, on all 78 activities of 22 compiles for the Harmony 600, 650 and 700:

| part | what it is |
|---|---|
| Help's release, tag `0x43` | in the activity's key map, `0x7E` the attempt; Help's repeat, tag `0xC3`, is the delay fixing of [the key map](#an-activitys-key-map), not this |
| the attempt, 70 of 78 | a screen of the [start up layout](#the-start-up-screen) binding nothing, its enter handler, tag 6, `[S := 1, call send..., S := 0, call [3F D000, 7E did that fix]]`, the start variable `S` raised so each command waits for its device's delay as in a start, [above](#the-delay-step-before-every-command) |
| no attempt, 8 of 78 | one activity of one setup, compiled eight times, whose every command would be undone by sending it again: Help's release enters the first question |
| a question, four screens | asked, asked after one resend ("Now is"), asked again, and "Did that fix the problem?"; each binds the key under the screen, tag `0x99`, and Help's press, tag `0x83`, `0x7E` the working screen, and `0x2D` the corner program |
| the question's enter handler | `[S := 1, call send, S := 0]`, or the bracket with nothing in it where a resend would undo the command |
| No, tag `0x89`, lower left | `[call send, 7E next]`: the next of the question's screens, from "Did that fix" the next question |
| Yes, tag `0xA2`, lower right | the counters below, then `7E` the next question, or "Did that fix" from "Now is" |
| a screen asking nothing, 11 of 342 | "Ensure the media player is on.", OK alone on the lower right key, for a device with no power command or an input that sends nothing |

**What is sent** goes through lists of Help's own, the same codes as the activity's start but each with the
device's ordinary wait, where the start's input lists carry the input's, and a device's wait after an input
stays where the start has one, a `0x7C` between the calls. **A command a resend would undo is never
sent unasked**: a power whose on and off send the same code, and an input reached by stepping through a list,
are left out of the attempt and their question's enter handler, and are sent only on No, 74 of the 342
questions.

**Which questions, in which order**: every device the start switches on, those whose power toggles first,
then those with a power on of their own, each in the start's order; a device with no power command, which
the start marks with a null instruction, "Ensure ... is on."; then every input the start sets, in its
order, one question per state the input reaches where the catalogue reaches it through states of the
device's own, "Is the TV Screen set to HDMI3?". The activity's start and its state table predict the
help on 76 of 78 activities, codes and order; the other two are one input of three commands, each a step
down a menu, whose No sends the last alone where the one other input of several commands sends them all,
and nothing in the configuration tells the two apart. In the SDK, `describeActivityHelp`, read against
`fourSlotActivityHelp`.

**Only the activity's own devices are asked about**, on all 78, which is the help Logitech's
manuals call **Smart**, questions "about the devices that are on during a specific Activity", where **Full**
asks "about all the devices in your account"; the choice is the Harmony One's and the Harmony 525's
setting in Logitech's older software, [the Harmony One user guide](https://secure.logitech.com/assets/44645/13/harmonyone-user-guide.pdf)
and [the Harmony 525 user manual](https://www.manualslib.com/manual/454951/Logitech-Harmony-525.html). The manuals of the Harmony
600, 650 and 700 do not name the two, [the Harmony 650 user manual](https://www.logitech.com/assets/44635/3/harmony650-user-guide.pdf), MyHarmony's settings for them are the glow time,
the tilt sensor and the Remote Assistant, and no compile of these models holds a Full help to
read: none of 82 different configurations of these models, Logitech's compiles and configurations read off
remotes alike, asks in an activity's help about a device the activity's start does not use, the three that ask one
more question than a count of one per input being one setup compiled three times whose input reaches two states,
both questions about a television the activity uses; and MyHarmony's decompiled client names no setting for the kind
of help under any spelling of Smart, Full, help type or help mode, nor do its remote settings classes. **A build of ours makes Smart help
alone**, on every remote; Full help is offered on none.

**Yes counts, per device, the commands that needed sending again**, on every question of every help, an
activity's and Off's, 464 of 464 on Logitech's 23 compiles for these models: Yes to the first
question lowers the device's counter when it is above 0; Yes on either screen asked after a resend raises it
while below its top and, at the top, writes the device's number into the first empty place of a pair of
variables and puts the counter back to 0. A power question counts on the device's
`InterDeviceDelayFlagCounter`, top 3, and its number goes into the power pair; an input question counts on its
`PowerOnDelayFlagCounter`, top 5, and goes into the input pair. A device's number there runs from 1 to the count
of devices. With both places of its pair taken, a counter stays at its top and tries again at its next Yes. The
pairs are read by All Off's offer, [Off's Help](#offs-help).

### An activity's Help, built

**Every activity of a configuration the SDK builds from a document gets its Help**, on the Harmony 600, 650, 665 and
700, whose builds are one family's: composed as Logitech's compiler composes it, from the activity's start,
and read back by the reader above as the same shape. Where it differs, by choice:

* **One question per input, in the document's words**, "Is the TV set to the HDMI 1 input?", where
  Logitech's compiler asks one per state of the catalogue's, in the catalogue's words. Its No sends every
  part of the input in order, and entering it sends the parts a second send would not undo.
* **The commands are the start's own lists**, so each waits as long as in the start; Logitech's help sends
  through lists of its own with the device's ordinary wait.
* **Yes counts as Logitech's does**, on the same variables with the same tops, a device numbered by its place
  in the document from 1, and All Off offers to fix what it counted, [Off's Help, built](#offs-help-built). A
  build with the offer left out, `fixOffer` false, counts nothing.
* **No "Ensure" screen**: a device the start switches on with no power command, and an input that sends
  nothing, are not asked about. An activity with nothing to ask gets no help, Help's release unbound.

**Drawn in the SDK's look**: the attempt is a start up screen with its own title; a question draws the activity
state's background, corner program and top bar, the question in the start up font broken at 126 pixels
and centred, its lowest line at y 47, "No" and "Yes" on the lower corners in the label font, and "Exit
Help" on the bottom line.

**It runs on a Harmony 650 as read**: in an activity whose start switches on two devices by codes of their own and a
third by a toggle, and sets two inputs, Help sends the two powers and the two inputs, the first No enters the
toggling device's question and sends nothing, its No sends the toggle, and each later question sends its power on as
it is entered, every code the one the help's lists name for that answer; in an activity whose every command toggles
or steps, Help asks at once and sends nothing. The Harmony 600, 665 and 700 build the same help; whether it runs on
them is not known.

**What it costs**: a Harmony 650 setup of five activities asking 21 questions grows by 24451 bytes
of 852179, with 92 screens and 92 lists; no state variable is added, and the attempt's action list peaks at
9 of the queue's 40.

## Off's Help

**What it is for a person.** The system was switched off and something stayed on. Help, pressed and let go
while no activity runs, shows "Attempting to fix the problem..." while it sends again the off of every device
All Off switches off, then asks "Did that fix the problem?". No goes through those devices one question at a
time, "Is the TV off?", and the rest is an activity's help: No sends the off again and asks "Now is the TV
off?", Yes goes on. Every way out, Yes to "Did that fix the problem?", the last question's Yes, the key under
the screen and Help's press, goes to the activity menu.

**How it is stored**, on all 22 compiles for the Harmony 600, 650 and 700, 131 questions, and the same on
the one compile of a setup with devices and no activity, two devices on a Harmony 650, whose way out enters the
activity menu, the screen it opens on:

| part | what it is |
|---|---|
| Help's release, tag `0x43` | in the idle entry, `0x72` on `(record << 8) \| CurrentLocation`, a record of one case, the location's starting value, whose program queues `0x7E` the attempt |
| the attempt, 22 of 22 | as an activity's, sending the offs a resend would not undo |
| a question, four screens | as an activity's, "Is the TV off?" and "Now is the TV off?"; the key under the screen, tag `0x99`, Help's press, tag `0x83`, and the last Yes map the location through the activity menu's record, `0x72` on `(record << 8) \| CurrentLocation`, where an activity's enter its working screen |
| Yes | the counters of [an activity's Help](#an-activitys-help), on the same variables |

**Which questions, in which order**: every device All Off's lists switch off with a command, read from the
writes of 0 to a power variable that its list, its record cases and its calls reach, two calls deep; those
whose off and on send the same code first, then the rest, each in All Off's order. A device whose off has a
long press version is asked as one that toggles, since sending it again would hold the device in the other
state. All Off's lists and the state table predict the help on 21 of the 22, codes and order; the other is a
Barco projector whose off has a long press version, which Logitech's help sends unasked in the attempt and asks
after last, and nothing in the configuration tells it from the long press versions that are asked
first. In the SDK, `describeOffHelp`, read against `fourSlotOffHelp`.

**All Off offers "Fix it now" for a device whose counter reached its top**, on all 23 compiles, 290 offers,
one per device and kind. What a person sees: All Off pressed while an activity runs shows, before
anything is switched off, a screen of the device's own, "PS3 does not seem to turn on correctly in activities."
or "... to switch inputs correctly in activities.", with "Fix it now" and "Exit".

| part | what it is |
|---|---|
| All Off, scan 6 in entry 1 | while the flag the starts raise is 1, the prompts' step, otherwise the idle entry at once |
| the prompts' step | while a variable of its own, max 1, is 0, the input step, otherwise the idle entry |
| the input step, then the power step | while the pair's first place is not 0, `0x72` on it through a record of its own, a case per device number, each `[07 FFFD, 7E offer]`; otherwise the next step, after the power step the idle entry |
| an offer screen | entering it raises the device's `FixingTriggered` variable of its kind, max 100; "Fix it now", tag `0xA2`, the guided fixing; Exit, tag `0x99`, "Do you want to turn off your system now?" the first time and "If you don't want these prompts..." once the variable is above 1; All Off, tag `0x86`, pops the interpreter stack and goes to the idle entry; Help's press and the activity keys pop it |
| "Do you want to turn off..." | No pops back to the offer, Yes drops the stack and goes to the idle entry |
| "If you don't want these prompts..." | Back pops back, Yes sets the prompts' variable to 1 and says "You will no longer be prompted...", whose OK asks to turn off; Exit asks to turn off |
| when the guided fixing ends | the pair moves up, the second place into the first and 0 into the second |

**"Fix it now" saves one delay of the device's**, on all 290 offers: the guided fixing's screens, "To begin,
turn PS3 off by pressing the side button below.", "Now turn on your PS3 and count the number of seconds till you
hear sound", the seconds set with "-" and "+", reach exactly one map through a delay's save record, the
device's own inter device delay for a power offer and its power on delay for an input offer, and write to the
settings store nothing else. So it ends where the delay fixing menu's screen for that delay ends,
the [delay step](#the-delay-step-before-every-command)'s delay saved on the remote. None of these variables is
handled by the firmware; incrementing and decrementing a variable are the `0x1F` band's own.

**On a Harmony 650 the SDK's build of the offer, [below](#all-offs-offer-built), runs**: All Off pressed while an
activity runs offers to fix a delay, and a device's delay between devices saved through it reads 1.0 s on the remote
where the document gave 0.5 s. On the other models it is not known.

### Off's Help, built

**A configuration the SDK builds from a document gets Off's Help**, on the Harmony 600, 650, 665 and 700, whenever
its All Off switches off a device with a command, with activities or none, as Logitech's compile of devices and no
activity has it: composed from All Off's lists as described above, after every activity's help, and read back by
the reader as the same shape. Its screens take the two bars and the start up picture and font every screen
of the SDK's draws, which need no activity, so a configuration of devices alone draws them as one with activities does,
and its way out enters the activity menu there too. The questions are in the
document's words, "Is the TV off?". Help's release is bound in the idle entry by the wiring, which names
the record it maps the location through, so the wiring's own check holds it. On a Harmony 650 setup of seven devices
it asks after them in the order and the words Logitech's compile of the same setup asks them.

* **Yes counts**, as in an activity's help the SDK builds, and All Off makes the offer below.
* **Drawn in the SDK's look**: as an activity's help, on the background, corner program and top bar of the state
  with no activity running. **Each screen takes that background's address from the configuration as it stands
  when the screen is drawn**, as the delay fixing menu's screens and All Off's offer's do: a screen appended puts its
  page lists in below the pictures, so an address read before the screens went in names bytes that hold no picture by
  the end, and a screen drawn with it shows no background.

**What it costs**: 16253 bytes on a Harmony 650 or Harmony 700 setup of seven devices, seven questions and an
attempt, 30 screens and 30 lists and one record, most of it the font its words are smoothed into over the idle
state's colour, which no other screen drew in before; 2850 on the Harmony 600's five devices, whose letters are not
smoothed into a colour; 16354 on the Harmony 650 setup with its activities left out. No state variable is
added, and its lists peak at 9 of the queue's 40, below the 15 the deepest list of the configuration
reaches. **On a Harmony 650** with everything off, Off's Help and its pages draw cleanly; what its answers send
there, and whether it runs on the other models, is not known.

### All Off's offer, built

**A configuration the SDK builds from a document with activities and the delay fixing menu offers "Fix it now"**, on the
Harmony 600, 650, 665 and 700, laid out as Logitech's compiler lays it out above and read back by the same reader:
the counters, the pairs, All Off's list and its steps, an offer screen per device and kind, and the three screens
they share. Where it differs, by choice:

* **"Fix it now" opens the delay fixing menu's screen of that device's delay**, the inter device delay for a power
  offer and the power on delay for an input offer, with the delay copied into the working value as the menu's own
  choice does, after moving the pair up. Logitech's guided fixing has screens of its own that end saving the same
  delay; the SDK's saves it through the menu's Done, and the menu's way back leads out of it.
* **The words are the SDK's**: "The TV did not always come on in an activity.", "... always switch inputs in an
  activity.", "Fix it now" and "Exit"; "Switch the system off now?" with No and Yes; "Stop offering to fix delays at
  All Off?" with Back, Stop and Exit; "All Off will not offer to fix delays again." with OK. Drawn in the menu's look,
  under the title "Delay Fixing".
* **A device is numbered in the pairs by its place in the document**, from 1, since a document's device numbers may
  run past what a one byte variable holds.
* **Every variable is one byte**, as Logitech's are.

The build is a setting of the document, `fixOffer`, on unless stated, and needs the delay fixing menu: without
the menu, or with activities none, there is nothing to open and nothing is built.

**What it costs** a Harmony 650 setup of seven devices, five inputs and 28 questions: 6715 bytes of 992533, 267
lists, two records, 15 screens and 29 state variables, all one byte, which take the state storage from 106 bytes to
135 of the 192 a 0.2 build allows, where Logitech's compile of the same seven devices takes 140. All Off's list peaks
at 5 of the queue's 40, as on Logitech's compiles, a counting Yes at 4 where Logitech's peak at 10, and "Fix it now"
at no more than 10. The offer on a Harmony 650 is above.

## Help held: the delay fixing menu

**What it is for a person.** A device needs longer to wake than the configuration gives it, so a command
sent after its power on is lost. Help held, until its repeat fires, opens "Delay Fixing: You are in an
advanced delay fixing mode. Do you want to continue?"; No and the key under the screen go back where Help was
held. Yes shows "Select device", one row per device, paged as a device list. A device opens its own screen,
"Set to default", "Change Delay" and "Back"; "Change Delay" offers "Power On Delay" and "Inter-device Delay",
and each opens "Set the Power On delay for PS3.", with "-", "+" and "Done". "Set to default" puts both of
the device's delays back to the configuration's defaults and says "Delay settings for PS3 are now set to
default."

**How it is stored**, read in one Harmony 650 compile of five devices, every screen and list Help's repeat in the
idle entry reaches walked:

| part | what it is |
|---|---|
| Help's repeat, tag `0xC3` | in the idle entry a list `[07 FFFD, 7E confirm]`, pushing where it came from on the interpreter stack; an activity's key map binds the same tag, [above](#an-activitys-key-map) |
| leaving | No and the key under the screen on the confirmation and the picker `07 FFFC`, pop and go back; the keys a delay screen does not use `07 FFF5`, pop and drop |
| five screens a device | its own, the choice of delay, the two delay screens, and "now set to default" |
| a delay screen | entering copies the delay's variable into a working variable; "-" and "+" change the working variable through the accumulator, loading 10 and 450; Done copies it back into the delay's variable, maps that through the delay's record of 451 cases and enters the choice |
| the save | a delay's record of 451 cases, case v running `[7A key, 6C v]`, `v \| 0x8000` for an inter device delay; "Set to default" copies both `Default` variables over the delays and runs both records |

**How "-" and "+" step and stop**, the same shape on four compiles, a Harmony 600's, two Harmony 650s' and a
Harmony 700's. Each is a load and a guarded call: the power on screen's "-" loads 10 and calls
on only past a comparison of the working variable with it, `0x70` form 3, and "+" loads 450 and calls on past
form 2; the inter device screen's load 0 and 20 with `1F FB` and compare with `0x71`. The call rounds the working
variable down to the step, a temporary holding it while `0x6E` takes the remainder and `0x70` form 7 subtracts it,
and then adds the step with `0x79`, 10 or 5, or subtracts it, `0x79 FFF6` or `FFFB`, the "-" side again only where
the rounded value is not already the bound: "-" is `[7A 000A, call]` or `[1F FB00, call]`, "+" `[7A 01C2, call]` or
`[1F FB14, call]`, the calls `[0x70 or 0x71 compare, call]`, the rounding `[1F EF w, 1F ED t, 1F EF w, 6E step, call
[70 07 t, 00], 7A 0000, 1F EF t, 1F ED w]` and the step `[1F EF w, 79 step, 1F ED w]`. So the power on delay steps by 10 between 10 and 450 and the inter
device delay by 5 between 0 and 20, a value off the step being rounded first. That the comparison reads the loaded
value on its left is inferred from both screens stepping inside their bounds that way and not the other, and is not
read.
**What bounds the save does not rest on it**: Done maps the working value through the delay's record, whose cases
are 0 to 450 and 0 to 20, each saving its own constant, so no other value can reach the store, and a working value
outside the cases saves nothing.

**The one write it makes is the save, and it is bounded on every build the models run**: `0x6C`
writes its value under the accumulator's key into the remote's settings store, into the slot holding that key
or else the first free one of its table, and writes nothing where the table has none free, six slots a table
on the 0.2 builds and eight on 0.4, 0.5 and 2.8, [the memory page](memory.md#the-settings-store). In the
menu it runs once per Done and twice per "Set to default", on a key a person presses, and every route found
to a save is a key press on a screen: every list that maps a delay through a save record, walked up its callers in
that compile, is reached from a key press, 25 under Yes or OK, 15 under the key under the screen and 10 under the page
keys, and from no handler entry and neither of the start lists 1 and 2; 35 lists on those walks have no caller the
walk finds, and it follows them no further. Each save appends up to four two byte records to the
store's 1 KiB block, 510 records after its header. **When the block fills**, the save goes through the store's
write and the caller that retries it, the same instruction for instruction on the 0.2, 0.4, 0.5 and 2.8 builds but
for RAM banks and the table bounds: the append that fills the block copies the latest value of every setting into
the other block, and where no free record is left even then, both blocks are erased and a fresh header and the one
record written, every other setting lost. The settings a store can hold, the two delay tables and
setting `0x80`, are far fewer than a block's records, so a copy always leaves room; every erase on these paths
stays inside the store's two blocks. How many erases the part's internal flash bears is the
datasheet's and is not known here.

**A saved delay wins over a later sync**: the store is internal flash a configuration write does not
touch, so a delay changed on the remote stays saved across every sync, and a configuration that restores it,
`start.reset` [above](#the-firmwares-own-wiring-on-arch-14), copies it over its own value at each start. A
document whose delay differs from the saved one then states a delay the remote does not use; only a read of
the store over USB tells the two apart. A configuration that does not restore it runs its own value, and the
saved one stays in the store until a restore's sweep erases it.

**A configuration with no restore erases nothing.** The sweep, `07 FFF2`, is an instruction of the configuration's
restore and runs only where a list holds it: on the 0.2 builds the routine that erases a slot is called from the sweep
alone, and the sweep is reached from the action list interpreter's `0x07` arm alone, so the firmware erases no saved
delay at a start of its own. The configuration built from a document with no device and no activity
is the family's empty configuration, which carries no restore and holds no `07 FFF3` or `07 FFF2`, and every delay
the remote saved stays in the store across its starts, read by nothing: on a Harmony 650 on 0.2 a saved power on delay
and a saved delay between devices stay saved across two writes of it and their restarts. A later configuration whose
restore reads its key uses it again, and one whose restore does not sweeps it. On 0.4, 0.5 and 2.8 the callers of the
slot erase are not read.

**"Set to default" does not clear a saved delay**: it saves the configuration's two defaults under the device's
key, as Done saves a value, so the slot stays taken and the saved default goes on winning at every start, over the
delays a later configuration states as well. Seen on a Harmony 600 on 0.2, a 650 on 0.4, a 665 on 0.5 and a 700 on
2.8: after Set to default for the Plasma, device 2, the store held its power on delay at 50 tenths and its delay
between devices at 20, the document's own values, and the KPN box, device 4, whose delay screen "Fix it now" had
opened and Back had left, its delay between devices at 5, its document's value; whether that slot was saved in the
same sitting is not known, since the store was not filed before it. Nothing a person presses on the remote frees a
slot.
What empties one, per build:

| route | 0.2, the Harmony 600 and 650 | 0.4, 0.5 and 2.8, the Harmony 650, 665 and 700 |
|---|---|---|
| a host over USB, four settings written `0xFF`, the slot's key and value, as the firmware's own erase writes them | read, and a host may send it behind its own rail, into the first five slots of each table; it clears a saved delay on a Harmony 600, [usb.md](usb.md#0x10-with-a-payload-is-a-second-command-family-arch-14-only) | read on 0.4, 0.5 and 2.8 as well, the same path as 0.2's with its data moved, and a host may send it into all eight slots of each table; it clears a saved delay on a Harmony 650 on 0.4, a 665 on 0.5 and a 700 on 2.8, each slot reading back empty on the store's bytes and through the remote's own lookup, [usb.md](usb.md#0x10-with-a-payload-is-a-second-command-family-arch-14-only) |
| a configuration whose restore reads the key no longer, swept at its first start | read, `07 FFF2` | not read |
| a configuration with no restore, the empty one | never: nothing erases a slot but the sweep | not read |

The second route costs a second configuration: a restore without the key sweeps every value saved for it at every
start, so the menu's saves for that device last only until the next one, and a configuration that reads the key again
has to follow.

### The save records and the restore, built

**A configuration the SDK builds from a document saves and restores every device's two delays** on the Harmony 600, 650, 665 and
700, composed as Logitech's compiler composes them and read back by the readers that read Logitech's: on the 22
compiles and the one of two devices and no activity, every delay a device carries, 290 of 290, has a save record and is
read back by the restore under the key its identifier gives. Per device, two default variables holding
the delays the document states and a save record per delay, of 451 and 21 cases each calling `[7A key, 6C v]`; one
temporary; and the restore, a chain of four lists per delay, the devices in the order of their numbers, which the start
calls between the boot list and the idle entry. **The key is the device's number in its document**: the SDK makes the
identifier its first identifier plus the number, so the last five digits are the number, device 1 saves under key 1
and no device under key 0, and a removed device's saved delay passes to no other device.

**What the restore does on a remote**: at every start it reads each device's saved delays into the delay variables, a
value saved through the menu winning over the document's, and erases every slot it did not read, so a value saved under
a key no device of the configuration holds, a Logitech setup's among them, is gone after the first start. On a
remote with nothing saved it reads nothing back and the configuration's own delays hold.

**What it costs**: a Harmony 650 setup of seven devices grows by 3361 lists, 14 records and 15 variables, 14
named and the temporary, and the restore peaks at 18 of the queue's 40, as Logitech's compile of the same seven devices
does.

### The menu, built

**Help held opens the delay fixing menu on a configuration the SDK builds** as on Logitech's, walked by the same reader from
Help's repeat in the idle entry to the save record each delay screen's Done saves through: on the 23 compiles, 145
devices, each delay screen saves through the record of its own delay, "-" and "+" stop at 10 and 450 in steps of 10 and
at 0 and 20 in steps of 5, and every activity's key map binds Help's repeat to the same confirmation; on a setup the
SDK builds the same, a device a corner of the picker in the order of their numbers. What is
built: the idle entry and every activity's key map binding Help's repeat to one list that pushes the current mode and
enters the confirmation; the confirmation and the picker; five screens a device, its own screen with "Set to default"
and "Change Delay", the choice of delay, the two delay screens and the screen "Set to default" ends on; two working
values, one a delay kind, shared by every device; and two base slot 11 programs drawing a working value, a case per
value, which the delay screens queue. Every key the screens do not use is bound as Logitech's are: Help's
release and the activity keys pop the interpreter stack and drop the slot, Help's repeat does nothing, All Off leaves
for the idle entry.

**Where it differs, by choice**: "Set to default" copies a default back through the accumulator where Logitech's
compiler copies it through the byte register, since a power on delay may be up to 450 tenths and nothing read shows
the byte register holds more than a byte; the screens draw the SDK's words in its look, over the idle state's background and
corner program; the activity key maps share one list for Help's repeat where Logitech's compiler gives each its own;
and the lists two screens' keys share are one list each. **What it costs** a Harmony 650 setup of seven devices on top
of the saves: 137
lists, 25 shared and 16 a device, two variables, 37 screens and two base slot 11 programs, 32007 bytes, about half of
it the font its words are smoothed into over the idle state's colour; the deepest
list a key of the menu reaches is a delay screen's "-", at 10 of the queue's 40, as on Logitech's
compile.

**On a Harmony 650**: a power on delay changed in the menu with Help held, four steps of "-" from the document's
10.0 s, shortens the time between that device's power on and the next command of the activity from 11.0 s to 7.0 s,
the same 7.0 s after the batteries are taken out and put back in, and a read then finds the device's power on delay
saved on the remote as 6.0 s where the document gives 10.0 s, which the remote keeps using. The four steps of one
second are the 4.0 s the gap and the saved value both moved by. **On a Harmony 600 on 0.2** a power on delay lowered
from 5.0 s to 3.0 s with Help held brings a device's input from 6.64 s after its power on to 5.44 s, the same after the
batteries are taken out and put back, and 6.65 s again after "Set to default", which saves the two defaults; no key of
the menu sends anything. In another bench document the same two steps on the Plasma's power on delay bring its next
code from 6.2 s after its power on to 4.2 s on a Harmony 650 on 0.4, a 665 on 0.5 and a 700 on 2.8, the same after the
batteries are taken out and put back, and 6.2 s again after "Set to default"; on a 600 on 0.2, the Denon's Info going
out between, from 8.45 s to 6.05 s and back to 8.38 s. **Each "-" took 1.0 s off on the 600, 665 and 700 when it was
run again**: two "-" from the document's 5.0 s left the store holding the Plasma's power on delay at 3.0 s on all three,
read over USB, and its next code came 6.2 s after its power on before and 4.2 s after on the 665 and 700, 8.4 s and
6.1 s on the 600. On the 650 on 0.4 the same two "-" left the store holding 4.0 s, and the next code came 6.2 s and
5.2 s after the power on; what made it one step where the first run on the same unit gave two is not known.

**Opened from All Off too**: a configuration the SDK builds opens a device's delay screen of this menu from All Off's "Fix
it now", where Logitech's compiles open a guided fixing of their own that saves the same delay, [All Off's offer,
built](#all-offs-offer-built).

## The screen sections by category, arch 14

**Screen bytes** are the bytes the byte accounting gives base slots 6, 7 and 11, the picture bank and base
slot 17's two bytes on these models (`SCREEN_OWNERS`). Base slot 14 is excluded. Each is in exactly one
**unit**, the thing a generator emits whole, and each unit is one of three categories:

| category | means | units on a Harmony 650 |
|---|---|---|
| fixed | emitted for every setup, content independent of it | the 44 head modes of the mode table (7 binding a keypad, 37 binding nothing), the 10 tour modes, Off, 15 of the 19 pictures, the glyphs those and the dynamic programs draw where their count agrees across compiles, the font set holding only such glyphs, base slot 17's two bytes |
| dynamic | draws state the remote holds at run time, by switching on a state variable | the 5 base slot 11 entries no value map names (three icons switching on state variable 17, the sending flag, and the two delay countdowns) and the 4 pictures only they draw |
| setup | exists, repeats or holds content because of the devices, activities and names | device modes, device lists, start up screens, help, Remote Assistant, the activity menu and working screens, every case program (keyed by a device's delay or the running activity, or refused by the census), glyphs only setup screens draw and the few whose count varies, the other font set headers, the three tables whose lengths count modes, programs or fonts |

**Fixed means the same look**: addresses, glyph codes, font indices, the operands of instructions that
index a numbered table, which variable a state write writes, and the number of a switched state variable
above 17 are placement and abstracted away. On the Harmony 650, 40 of the 55 fixed modes are also byte
identical once relocated and 15 have to be re-encoded with the configuration's own numbers.

On four Harmony 650 compiles the screen bytes run from 628447 to 681067: fixed 471328 or 471329, dynamic
13391 on each, and the setup's 143727 to 196348. Fixed is per model and per service generation: 53 of
the 55 fixed modes and all 19 pictures recur on the 2026 Harmony 700 compiles, none of the modes and 2 of
the pictures on the Harmony 600's. In the SDK, `screenUnits`, `attributeScreens` and `screenCategoryTotals`.

**The Harmony 650's pictures**, nineteen across its 13 compiles, 18 or 19 in each, every one byte identical
wherever held; `HARMONY_650_PICTURES` names each by its content key.

| kind | pictures | bytes |
|---|---|---|
| simple enough to state as a rule, built by `buildPictures` | the plain background (fill `0x2945`, 128 by 128), the top bar (16 rows, one colour each), the bottom bar (16 rows from row 112, inset 22, 20, 19, 18, 17, 17, then 16, end pixels in their own colour on rows 113 to 119), three corner patches (fills `0x2945` 12 by 12, `0xB944` and `0x4A49` 12 by 10) | 41066 |
| designed artwork | device page crossed and of one item, activity menu of two and of one, working screen crossed, start up picture, corner mark, and the four firmware screen pictures of USB Connected, Low Battery, the battery blank screen and the upgrade and learn blank screens | 327891 where all are held |
| drawn only by the delay screens Help opens | the black delay picker with a dotted cross and the black delay screen with a dotted line | 65546 |

The six rule pictures are also Logitech's bytes on the five Harmony 700 compiles of 2026; the top bar and
the red patch on all seven Harmony 700 compiles, and the top bar on both Harmony 600 compiles.

## A device's inputs, and the state tables built

How the compiler wires a device's power, its on and off sends and its three delays, is
[sending](../../infrared/sending.md#how-the-compiler-wires-a-devices-power).

**A device's inputs**, in the thirteen compiles read, and the same on the Harmony One but for
the send, which is two instructions there, [its compiler page](../harmony-one/compiler.md). Two
layers of one byte variables, each a record with `first` 0 and `second` the number of values less one:

| variable | values | transitions |
|---|---|---|
| `<label>_Input_<n>` | the catalogue's `inputs.list`, numbered by Logitech's `InputOrder` | one per value from `-2` (0xFFFE), or, where the inputs step with `next`, one per ordered pair of distinct values |
| `<label>_<state>_<n>` | one of the catalogue's `states`, its values in order | a value with a `select` gets one transition, from `-2` for `setType` 1 and `-3` (0xFFFD) for `setType` 2; a state with `next` gets one per ordered pair |

The catalogue's fields named here are Logitech's.

* A transition `i` to `j` of a stepping variable runs the one step body `(j - i) mod n` times, so it steps
  forward and wraps: 128 of 128 stepping transitions.
* A transition's instruction: the null instruction (opcode 0, operand 0) for an input with no commands, 6;
  an inline state write `0x80 | variable` for an input whose only step writes one state, 103; otherwise
  `0x7F` to a list, 340 inputs and every one of the 243 state transitions. A body that is one send runs the
  send list itself; a longer one is a list of `0x7F` send list calls, bare `0x7C` waits and state
  writes.
* A send's `0x7C` quantity: an input's own sends and its `next` wait the input delay in tenths, or the key
  delay where the input delay is 0; a state's sends wait the key delay. **The remote waits it after
  the send and before that device's next code, and nothing else waits for it**, read in the Harmony 650's 0.2
  build, [actions](../../config-format/actions.md#0x7c-is-a-per-device-delay-in-tenths-of-a-second):
  an input delay holds back the device's next code after its input, never the input itself, and an activity's
  start that sends a device nothing after its input never shows that device's input delay. A start chooses an
  input by writing the input variable, whose transition runs the list carrying the quantity, so the wait is
  queued on every start that changes the input; a stepping input's steps each wait it before the next step.
  Two quantities in a row for one device add up on that build, a state's send and a `0x7C` the state's
  definition gives after it among them.
* A write Logitech's catalogue marks as recording rather than setting (`DevActionType` 1) is a call
  to a two instruction list, `[0x07 0xFFFF, 0x80 | variable]`.
* One input that steps gives a variable of one value and no transitions; one input that does not step
  gives none. A state no input writes, directly or through another state, is not compiled. **A device
  with no power whose one input sends nothing** gives a variable of one value and no transitions too: the
  Chromecast of two Harmony 600 compiles, and a media player of a Harmony One compile; a device with no power and
  no input gives none.
* **The catalogue's `power.onReset`** becomes one list per state, `[0x07 0xFFFF, 0x80 | variable value]`,
  called from the power variable's `0 to 1` list after the power on delay, in the catalogue's order
  (on [the Harmony One](../harmony-one/compiler.md#state-tables-and-a-devices-inputs) the same shape): 13 of 13 lists on
  the eight device instances that compose, and a fourteenth on a device that does not compose has the same
  place and flag. The value is the named value's index, told apart from "always the first value" by
  one catalogue entry only; where the catalogue names a value the variable does not declare, twice, the
  compile writes 0, **unexplained**: one of the two is a state of one value and the other names index 0 of
  another state. Without it a `-3` variable keeps its value across a power cycle and a second start
  asking for the same value sends nothing.
* An activity's enter list writes power on, then the inputs in the order the devices were switched on,
  then power off, then the counter: 40 of 40 activities, 72 input writes.
* **Unexplained**: four `-3` transitions whose only step is a `Select` press are absent from one
  television's compile, a Panasonic TH-42PA30; a Panasonic TX-P42GT30E of one Harmony 700 compile holds
  `InputType` and no `Input`.

In the SDK, `inputPlan`, `composeDeviceInputs`, `activityStartTargets` and `deviceStateMachines` in
`packages/config/src/compose/inputs.ts`.

**The state tables, built from a description**. The SDK's `buildStateTables` in
`packages/config/src/assembly/statetables.ts`, with the four slot family's facts of
`packages/config/src/families/harmony-600-650-700/statetables.ts`, rebuilds all thirteen compiles' base slots 0, 13
and 14 byte for byte. What it generates rather than carries:

| what | value on these models |
|---|---|
| records 7 to 17, `first / max` | `0/2, 0/3, 5/7, 0/7, 0/32, 0/1, 0/32, 1/1, 0/3, 0/1, 0/3`, no transitions |
| the clock's transitions | minute, day, month: `{-2 to 0, 0x1F 0xF2nn}` incrementing hour, month, year; hour: `{-2 to 0, 0x7F list}`, the list `[0x1F 0xF203, 0x1F 0xF204]` incrementing day and weekday, its index the configuration's |
| index `narrow` | `first` 0, max 65277, no transitions, unnamed, stored straight after record 17; purpose **not read** on these models ([on the Harmony One](../harmony-one/compiler.md#state-tables-and-a-devices-inputs) it is the clock pickers' variable) |
| a variable's width | one byte for a maximum up to 100, two from 254; **between is not pinned** |
| a device's eight delay variables | `PowerOnDelay` and `InterDeviceDelay` max 65277, their `Default` copies max 254, all two bytes; `PowerOnDelayFlagCounter` 0/5, `InterDeviceDelayFlagCounter` 0/3, both `FixingTriggered` 0/100, one byte; 83 of 83 devices, `deviceDelayVariables` |
| `CurrentActivityState_0` and `CurrentLocation` | the activity count for both value and max, and 0/0, `activityStateVariables` |
| the start variable and the flag | 0/1 each, unnamed, no transitions, `startSequenceVariables`; their indices are the description's |
| the menu marker | 0/3, unnamed, no transitions, `menuMarkerVariable`; its index is the description's |

Carried: which variables there are, their stems, values, maxima and transitions in stored order, and the
order of their indices within each width, which no hash of their names fits. **A value can exceed
its maximum**: `DefaultPowerOnDelay` holds 65535 under 254 for one device of one Harmony 650 compile, so
"at most `second`" does not hold for every compile. The constants are this architecture's: on the Harmony 880 and 885 records 7 to 12
and 15 to 17 hold the same values while 13 and 14 hold `1/1, 0/1`, the Harmony 525 differs from record 8 on,
and on both, as on [the Harmony One](../harmony-one/compiler.md#state-tables-and-a-devices-inputs), the `0/65277` variable at index `narrow` is the only two byte one
while one byte maxima reach 121, inside the gap not pinned here.

Read with the SDK's `stateTable` and `stateRecords` in `packages/config`.

## Where this is in the firmware

* **The leading list's band**: on the Harmony 650's 0.2 build the `0x3F` ladder's lowest band at `0x0EE36` takes the
  operand's low byte as the index and calls `0x0F35C`, which starts that entry of base slot 8's leading list through
  the lookup at `0x0F32C`; selector `0x0A`'s arm at `0x0C3AC` queues that instruction with the entry point as its low
  byte.
* **The delay between devices in the queue**: on the Harmony 650's 0.2 build the `0x7C` arm at `0x11DA0` and the
  send's at `0x11D7E` call the worker at `0x11D58`, which pushes the two bytes and compares nothing; the `0x67` arm at
  `0x11DC6` marks its entry kind 5. The scan at `0x11EA2`, asked with mode 3, answers whether any entry ahead names the
  device. The picker at `0x12030` gives a send out, kind 0 to 2, and starts a kind 5 entry as kind 3, each only where
  the scan answers no; a started kind 3 sets bit 1 of `0x3DC`, at `0x12858`, and the service routine returns before
  picking while that bit is set, at `0x126D4`. The tick at `0x122B6`, run from `0x126CA` once in a hundred passes of
  the timer routine at `0x18A62`, takes one from a quantity, kind 4, only where the scan answers no, and from a kind 3
  without asking; at 1 it retires either, and a kind 3 then clears that bit and names its device in `0x3B2` with bit 6
  of `0x3DC`, which the picker's first pass, from `0x12044`, reads to give that device's first send out. The Harmony
  600's 0.2 holds the same bytes from `0x11C1C` to `0x12900` but one call target.
* **The one save, `0x6C`**: the action list interpreter's arm for `0x6C` calls the keyed write, the only call of it in
  each image: on the Harmony 600's and 650's 0.2 at `0xEC92` calling `0xE03A`, the Harmony 650's 0.4 at `0xF070`
  calling `0x105DA`, the Harmony 665's 0.5 at `0xF286` calling `0x107F0` and the Harmony 700's 2.8 at `0xF082`
  calling `0x11B92`. The keyed write, the table picker and the store's append they call are the same instruction for
  instruction in the four builds but for their RAM banks and the table bounds.
* **A full store**: the call tree under the keyed write, 22 routines from `0xE03A` on the Harmony 600's and 650's 0.2
  builds through the table picker, the lookup, the write's caller `0xDD16` with its retry and its erase of both
  blocks, the append `0xDB60`, the copy `0xD442`, the fresh header `0xD804` and the flash primitives, is the same
  instruction by instruction as the trees under `0x105DA` on the Harmony 650's 0.4, `0x107F0` on the Harmony 665's 0.5
  and `0x11B92` on the Harmony 700's 2.8, RAM addresses aside, differing only in bank selects, banked addresses loaded
  as literals and the table picker's bounds.
* **The sweep's callers**: on the Harmony 650's and the Harmony 600's 0.2 builds, the same at these addresses, the
  slot erase at `0xDE70` and the marked slot test at `0xDF3A` are called from the sweep at `0xE28C` alone, twice each,
  once per table; the sweep is called from `0xF300` alone, the arm of the action list interpreter's opcode `0x07` for
  an operand of `0xF2`, beside `0xE24E`, the clearing of the marks, for `0xF3`. This rests on a whole image
  disassembly's calls and branches; a computed jump would not show there.

## Where this is in Logitech's compiles and client

* **The sync screen's picture**: in one Logitech compile per model, each mode drawn from the configuration's own
  screen program, modes 9 and 12 on the Harmony 650 and on the Harmony 600 draw the USB symbol between two curved
  arrows and no text, the arrows orange on the 650 and grey on the 600; modes 14 and 17 on the Harmony 700 the same
  picture with orange arrows and no text. Mode 4 of the 650 and of the 600 and mode 9 of the 700 each draw one picture
  and no text.
* **The write template's entry points**: MyHarmony's driver resources, the user configuration template of skin 66,
  the Harmony 700's, whose two restart commands carry entry points 2 and 5 and are commented as the pre config update
  and the USB host's start update.
