# Harmony 650: keys

**The Harmony 650 has the Harmony 600's face**, key for key, as far as Logitech's manual shows: the 600,
650 and 700 share one layout and one form factor, and the only difference on the face is the model number
at the bottom. That rests on the 650's manual, which draws the same keys with the same printed words on its
page 2; no case has been compared. Its drawing,
[`reference/silhouettes/h650.svg`](../../silhouettes/h650.svg), is the Harmony 600's with the 650's
nameplate. Whether the 650's case differs in colour or finish is not known.

## The two populations

A key is either on the **keypad** or one **the screen speaks for**, and on this architecture the two
share no scan code, [the architecture's README](../../architectures/harmony-600-650-700/README.md#keys).
The screen keys are the four flanking the display and the three below it:

| screen key | scan | what it does |
|---|---|---|
| upper left of the display | 8 | the item drawn beside it |
| upper right | 2 | the same |
| lower left | 9 | the same |
| lower right | 34 | the same |
| centre key below the display | 25 | "Devices" on an activity's screens, "Activity" or "Activities" on a device list, "Exit" in mode 0 |
| left and right arrows below the display | **not known** | turn the page of a list |

The 650's manual: "The arrow buttons help you move through each page of options, while the side buttons
allow you to choose an option. The center button lets you switch between Activities and devices, or
return to the devices list."

## Every key on the drawing

The drawing's own list, generated. A scan code appears only where the drawing names it, with a note on
where it came from: most from a Logitech compile for the **Harmony 600** of a known setup, where each was
decoded from the code it sends, the four up and down keys from the devices' own maps of that
configuration, and Help from every activity Logitech compiles for this architecture, the 650's among
them. On the 650 the 600's codes are carried over on the strength of the shared face; the 650's own
button map is **not** known. What does hold on the 650 is that its mode 0 lists every scan from 1 to 54,
so it has the same 54 codes.

<!-- generated:keys -->
54 keys on the drawing `h650`, 42 on the keypad and 12 that the screen speaks for. 41 carry a scan code: 36 named through Logitech's button maps for a configuration compiled to a known setup; 4 decided by the devices' own maps, since every activity gives both keys of a pair one command; 1 bound by every activity Logitech compiles to that activity's own help.

| key | kind | name from | scan code | code known from | screen zone | printed on or beside it |
|---|---|---|---|---|---|---|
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
| `AllOff` | keypad | printed | not measured |  |  | All Off |
| `Enter` | keypad | printed | not measured |  |  | E, enter |
| `Help` | screen | printed | 3 (0x03) | every activity's Help |  | Help |
| `ListenToMusic` | screen | printed | not measured |  |  | Listen to Music |
| `MoreActivities` | screen | printed | not measured |  |  | More Activities |
| `ScreenLowerLeft` | screen | printed | not measured |  | 3 |  |
| `ScreenLowerRight` | screen | printed | not measured |  | 4 |  |
| `ScreenNext` | screen | printed | not measured |  |  |  |
| `ScreenPrev` | screen | printed | not measured |  |  |  |
| `ScreenSelect` | screen | printed | not measured |  | 5 |  |
| `ScreenUpperLeft` | screen | printed | not measured |  | 1 |  |
| `ScreenUpperRight` | screen | printed | not measured |  | 2 |  |
| `WatchAMovie` | screen | printed | not measured |  |  | Watch a Movie |
| `WatchTV` | screen | printed | not measured |  |  | Watch TV |

Generated from `packages/silhouettes/src/models/h650.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## What the drawing does not yet carry

These scan codes are known and not yet on the drawing.

| key | the scan code |
|---|---|
| the four screen corners and the centre key | 8, 2, 9, 34 and 25, above |
| Watch TV, Watch a Movie, Listen to Music | 5, 1 and 7, read from thirteen Logitech compiles including two of the 650's; Listen to Music by elimination |
| More Activities | 4, **not confirmed on the 650**. On the Harmony 700, which has this face, pressing More Activities ran what the activity menu binds to scan 4; on a 650 the press did nothing on a file binding scan 4 back to the menu, as that file predicts |

The drawing calls the activity keys and Help `screen` keys, which is a statement about the drawing's
layers. In the configuration they are hard keys bound by the always installed key map, not keys the
screen speaks for.

**Which activity each activity key starts** is chosen in MyHarmony's "Customize Activity Buttons" screen,
a list of the activities per key with no empty choice, and saved as a button map of its own rather than
as part of an activity: an activity's type does not move it. So with three activities or more
all three keys hold one, and Listen to Music is empty only where there are two, over fifteen compiles of
this architecture.

## What pressing a key raises

A press, a repeat and a release, and no long press; Help waits five times longer than any other key
before its repeat. Both were read in the 650's own 0.2 build and are stated for the architecture, with
the scope of that reading, in [the architecture's README](../../architectures/harmony-600-650-700/README.md#keys).
MyHarmony's client offers a long press activity per activity key, which belongs to later models.

## Keys on the firmware's own screens

The placeholders and "USB Connected" bind the keypad in a way of their own, the same on all three
models: [the architecture's misc.md](../../architectures/harmony-600-650-700/misc.md). On the 650's
drawing the keys "USB Connected" waits for, scans 11, 12 and 51, are an unnamed key, Exit and OK.

## Keys with no code at all

* **All Off** has no known scan code. It sends the activity's off sequence, per the manual. In the
  device mode of a Panasonic television whose power commands Logitech's compile bound to screen keys
  only, the keypad's power key did nothing on a 650; that key is **probably All Off**, the only key on
  the drawing it can mean, which is inferred and not seen.
* **No Devices key.** Device mode is the centre key below the display, under the word "Devices"; see
  [behaviour.md](behaviour.md).

## Not known

* The 650's own button map: every scan code on the drawing is the 600's, carried over.
* The scan codes of the two arrows below the display, All Off, Enter and More Activities.
* The repeat timer's unit, and whether repeat fires once or keeps firing.
