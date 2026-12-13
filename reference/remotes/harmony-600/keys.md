# Harmony 600: keys

The 600 has 54 keys. Most sit on the **keypad** and do what the running activity, or the device chosen in
device mode, says they do. The rest are keys **the screen speaks for**: the four beside the screen, the
three below it and the activity keys, whose meaning is whatever the current screen draws next to them.
The manual's button page names every key with the words printed on the remote, "The buttons on your
Harmony 600" on page 5.

**The 600's drawing is also the Harmony 650's and 700's.** The three share one face, one layout and one
form factor, [the architecture's README](../../architectures/harmony-600-650-700/README.md), so the 650
and 700 drawings take every shape and every scan code from this one and change only the nameplate.
[`reference/silhouettes/h600.svg`](../../silhouettes/h600.svg) is generated from
`packages/silhouettes/src/models/h600.ts`, traced from Logitech's own documentation of this model.

## Every key on the drawing

<!-- generated:keys -->
54 keys on the drawing `h600`, 42 on the keypad and 12 that the screen speaks for. 52 carry a scan code: 36 named through Logitech's button maps for a configuration compiled to a known setup; 10 seen on a bench Harmony 650, 665 or 700 pressing the key in a run on a configuration of ours, its code the only one not already another key's that, in that build, reaches what the remote did; 4 decided by the devices' own maps, since every activity gives both keys of a pair one command; 1 bound by every activity Logitech compiles to that activity's own help; 1 the one code left in the column the bench Harmony 665 reported for the key, every other code of that column being another key's.

| key | kind | name from | scan code | code known from | screen zone | printed on or beside it |
|---|---|---|---|---|---|---|
| `AllOff` | keypad | printed | 6 (0x06) | seen in a run on a build of ours |  | All Off |
| `Menu` | keypad | catalogue | 10 (0x0A) | Logitech's button maps |  | Menu |
| `Exit` | keypad | catalogue | 12 (0x0C) | Logitech's button maps |  | Exit |
| `Red` | keypad | catalogue | 13 (0x0D) | Logitech's button maps |  |  |
| `VolumeUp` | keypad | catalogue | 14 (0x0E) | Logitech's button maps |  |  |
| `VolumeDown` | keypad | catalogue | 15 (0x0F) | Logitech's button maps |  |  |
| `VolumeMute` | keypad | catalogue | 16 (0x10) | Logitech's button maps |  |  |
| `Number4` | keypad | catalogue | 17 (0x11) | Logitech's button maps |  | 4, ghi |
| `Number7` | keypad | catalogue | 18 (0x12) | Logitech's button maps |  | 7, pqrs |
| `NumberPlus` | keypad | catalogue | 19 (0x13) | Logitech's button maps |  | clear |
| `Number0` | keypad | catalogue | 20 (0x14) | Logitech's button maps |  | 0 |
| `SkipBack` | keypad | catalogue | 21 (0x15) | Logitech's button maps |  | Replay |
| `Rewind` | keypad | catalogue | 22 (0x16) | Logitech's button maps |  |  |
| `Record` | keypad | catalogue | 23 (0x17) | Logitech's button maps |  |  |
| `Number1` | keypad | catalogue | 24 (0x18) | Logitech's button maps |  | 1 |
| `UpArrow` | keypad | catalogue | 26 (0x1A) | the devices' own maps |  |  |
| `DownArrow` | keypad | catalogue | 27 (0x1B) | the devices' own maps |  |  |
| `Yellow` | keypad | catalogue | 28 (0x1C) | Logitech's button maps |  |  |
| `Blue` | keypad | catalogue | 29 (0x1D) | Logitech's button maps |  |  |
| `FastForward` | keypad | catalogue | 30 (0x1E) | Logitech's button maps |  |  |
| `ChannelUp` | keypad | catalogue | 31 (0x1F) | Logitech's button maps |  |  |
| `ChannelDown` | keypad | catalogue | 32 (0x20) | Logitech's button maps |  |  |
| `Guide` | keypad | catalogue | 33 (0x21) | Logitech's button maps |  | Guide |
| `Info` | keypad | catalogue | 36 (0x24) | Logitech's button maps |  | Info |
| `Number6` | keypad | catalogue | 37 (0x25) | Logitech's button maps |  | 6, mno |
| `SkipForward` | keypad | catalogue | 38 (0x26) | Logitech's button maps |  | Skip |
| `Number3` | keypad | catalogue | 39 (0x27) | Logitech's button maps |  | 3, def |
| `Stop` | keypad | catalogue | 40 (0x28) | Logitech's button maps |  |  |
| `DirectionRight` | keypad | catalogue | 41 (0x29) | Logitech's button maps |  |  |
| `DirectionDown` | keypad | catalogue | 42 (0x2A) | the devices' own maps |  |  |
| `PrevChannel` | keypad | catalogue | 43 (0x2B) | Logitech's button maps |  |  |
| `Play` | keypad | catalogue | 44 (0x2C) | Logitech's button maps |  |  |
| `Number9` | keypad | catalogue | 45 (0x2D) | Logitech's button maps |  | 9, wxyz |
| `Pause` | keypad | catalogue | 46 (0x2E) | Logitech's button maps |  |  |
| `Number2` | keypad | catalogue | 47 (0x2F) | Logitech's button maps |  | 2, abc |
| `Number5` | keypad | catalogue | 48 (0x30) | Logitech's button maps |  | 5, jkl |
| `Green` | keypad | catalogue | 49 (0x31) | Logitech's button maps |  |  |
| `DirectionUp` | keypad | catalogue | 50 (0x32) | the devices' own maps |  |  |
| `Select` | keypad | catalogue | 51 (0x33) | Logitech's button maps |  | OK |
| `DirectionLeft` | keypad | catalogue | 52 (0x34) | Logitech's button maps |  |  |
| `Number8` | keypad | catalogue | 53 (0x35) | Logitech's button maps |  | 8, tuv |
| `Enter` | keypad | printed | 54 (0x36) | the last code of its column on the 665 |  | E, enter |
| `WatchAMovie` | screen | printed | 1 (0x01) | seen in a run on a build of ours |  | Watch a Movie |
| `ScreenUpperRight` | screen | printed | 2 (0x02) | seen in a run on a build of ours | 2 |  |
| `Help` | screen | printed | 3 (0x03) | every activity's Help |  | Help |
| `MoreActivities` | screen | printed | 4 (0x04) | seen in a run on a build of ours |  | More Activities |
| `WatchTV` | screen | printed | 5 (0x05) | seen in a run on a build of ours |  | Watch TV |
| `ListenToMusic` | screen | printed | 7 (0x07) | seen in a run on a build of ours |  | Listen to Music |
| `ScreenUpperLeft` | screen | printed | 8 (0x08) | seen in a run on a build of ours | 1 |  |
| `ScreenLowerLeft` | screen | printed | 9 (0x09) | seen in a run on a build of ours | 3 |  |
| `ScreenSelect` | screen | printed | 25 (0x19) | seen in a run on a build of ours | 5 |  |
| `ScreenLowerRight` | screen | printed | 34 (0x22) | seen in a run on a build of ours | 4 |  |
| `ScreenNext` | screen | printed | not measured |  |  |  |
| `ScreenPrev` | screen | printed | not measured |  |  |  |

Generated from `packages/silhouettes/src/models/h600.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## Where the scan codes come from

A scan code is the number the remote gives a key internally; a configuration binds commands to scan codes.
36 of the scan codes on the drawing are named through a configuration Logitech's service compiled for this
model: the code each key sends, looked up in that service's named commands and button maps for the same
configuration. Logitech's maps name 40 buttons, those 36 and the four up and down keys, with none left over
in either direction.

**The four up and down keys are decided by the devices' own maps.** Every activity gives the two up keys
one command and the two down keys another, so no activity tells them apart. The devices' own maps
state `DirectionUp` and `DirectionDown` and no arrows, and each device's own record binds 50 and 42 and
leaves 26 and 27 unbound, so 26 is `UpArrow`, 27 `DownArrow`, 50 `DirectionUp` and 42
`DirectionDown`.

**Help is scan 3**: every activity Logitech compiles for this architecture binds Help's release there, to
that activity's own help, and no device's map binds it.

**Ten more are seen in runs** on configurations of ours, and Enter follows from its column, below.

So the 650, 665 and 700 carry the 600's numbers.

**There are 54**, and three things agree: the key table's split of a key code into an event and a scan;
the keys of a 600, which fall into the four columns of the keypad matrix as 14, 14, 13 and 13; and the
drawing. The keypad scanner is a matrix of 14 rows by 4 columns, read in the Harmony 700's 2.8 image, and it
returns `(row - 1) * 4 + column` with the row counted from one, so the codes run from 1 to 56.

## The two populations

A key is either on the **keypad**, bound by the activity and device maps, or one **the screen speaks
for**. On this architecture the two share no scan code. The manual: "The arrow buttons below the
screen allow you to move through various options on the remote screen. The center button below the
remote screen and the side buttons beside the screen let you choose those options."

**The labels of the side keys sit in two rows**, at pixel rows 35 and 79 with a line pitch of 14: the
top row belongs to keys 8 and 2, left then right, and the bottom row to 9 and 34. Which side is
which comes from behaviour, since every label whose activity is known is drawn centred: the help screens draw
"No" at x 5 and "Yes" at x 97, and scan 9's action list differs from one help screen to the next while
scan 34's is identical on all of them, which is what a retry and a finish look like. This holds over
the configurations of this architecture, so the Harmony 650 and 700, which share the face, place their
labels the same way.

## The keys seen in runs

The keys beside and below the screen, the activity keys and All Off carry codes seen on a bench Harmony 650, 665
or 700, which share this face and its key table, each pressed in a run on a configuration of ours. Each code is the
only one not already another key's that, in the build the run used, reaches what the remote did, and each sits in
the column the Harmony 665 reported for its key, [its keys](../harmony-665/keys.md).

| key | scan | seen in |
|---|---|---|
| the four beside the screen, top left, top right, bottom left, bottom right | 8, 2, 9, 34 | "Harmony 665, an input left alone, a stated device screen and a whole device mode", step 5: from Devices, the KPN box's page sent Guide, Info, Menu and Exit from the corners its document put them in, top left first. Every device page of that build binds its corners to four different codes |
| the centre key below the screen | 25 | "Harmony 650, Logitech's compile of the test setup taken over", step 4: the device list opened from TV kijken, and the Denon's Volume Up came from its device mode; the 665's run above, step 5, and "Harmony 700, three commands tuned and the Plasma's input sent again", steps 6 and 7, alike |
| Watch TV | 5 | the 650's run above, step 2: TV kijken started, the activity its build puts on scan 5 |
| Watch a Movie | 1 | the 650's run above, step 5, from TV kijken; and the 700's run above, step 5, Film kijken's inputs sent again while it ran |
| Listen to Music | 7 | the 650's run above, step 7: Muziek started |
| All Off | 6 | the 650's run above, step 6: every device Film kijken had switched on, switched off |
| More Activities | 4 | "Harmony 700, More Activities on the empty configuration", steps 1 and 2: "add Activities" showed from the Activities and the Devices screen, which in that build only scan 4's list enters |

The activity keys start an activity from the activity menu too, where a corner key can start the same one; the
corners being other keys, the activity key's own code is the only one left.

**Enter is 54 by its column.** The bench Harmony 665 reported column 2 for the key printed E, and of the fourteen
codes of that column 54 is the one no other key carries, All Off taking 6. Logitech's compiler binds a device's
`NumberEnter` there. No run has pressed it.

**Two keys carry no code**, the arrows below the screen. They are 11 and 35, the two codes left, each in the column
the 665 reported for it, but which turns the page forward is what base slot 9 entry 1's `0F FFA0` and `0F FFA1` do,
not read.

The drawing calls the activity keys and Help `screen` keys, which is a statement about the drawing's
layers; in the configuration they are hard keys bound by the key map that is always installed.

## What pressing a key raises

Three events per key, press, release and repeat: the event in the top two bits of a key code and the
scan code in the low six. The firmware's own reading of them, and that it tells no long press from
a short one, is read on the Harmony 650's 0.2 build; the 600's 0.2 build is the same program in
another build, [firmware.md](firmware.md), and its key handler is **not read** separately.

**Mode 0**, the screen an activity key with no activity opens, binds every scan code from 1 to 54 and
swallows all but the centre key, which returns.

## Not known

* Which of scans 11 and 35 is the left arrow below the screen and which the right.
* The key handler on the 600's own 0.2 build.
* The keypad matrix on a 600's board, which has not been opened.
* Whether a skin 73 remote's keypad differs in its printing. The 600's and 700's safe mode configurations
  differ in 83 bytes, almost all in the key table, and why is not known.
