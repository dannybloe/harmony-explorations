# Harmony One: keys

The One has a keypad below its screen and a touch screen that speaks for itself, plus four touch keys
around the screen that belong to neither cleanly: one strip at each side of the screen turns the page, and
the two keys below it do what the screen above them says. Its drawing,
[`reference/silhouettes/one.svg`](../../silhouettes/one.svg), is generated from
`packages/silhouettes/src/models/one.ts`: the shapes are traced from Logitech's own documentation and the
words read off a photograph.

## Every key on the drawing

<!-- generated:keys -->
44 keys on the drawing `one`, 40 on the keypad, 4 on the touch panel and 0 that the screen speaks for. 42 carry a scan code: 32 named through Logitech's button maps for a configuration compiled to a known setup; 4 decided by the devices' own maps, since every activity gives both keys of a pair one command; 4 seen on the spare remote pressing the key in a run on a configuration of ours, its code the only one that, in that build, reaches what the remote did; 2 from the touch hit map, which holds one rectangle for each of these codes on every page.

| key | kind | name from | scan code | code known from | screen zone | printed on or beside it |
|---|---|---|---|---|---|---|
| `Number4` | keypad | catalogue | 1 (0x01) | Logitech's button maps |  | 4, ghi |
| `Exit` | keypad | catalogue | 2 (0x02) | Logitech's button maps |  | Exit |
| `VolumeUp` | keypad | catalogue | 3 (0x03) | Logitech's button maps |  |  |
| `VolumeDown` | keypad | catalogue | 4 (0x04) | Logitech's button maps |  |  |
| `Rewind` | keypad | catalogue | 5 (0x05) | Logitech's button maps |  |  |
| `SkipBack` | keypad | catalogue | 6 (0x06) | Logitech's button maps |  | Replay |
| `Record` | keypad | catalogue | 7 (0x07) | Logitech's button maps |  |  |
| `Number1` | keypad | catalogue | 8 (0x08) | Logitech's button maps |  | 1 |
| `VolumeMute` | keypad | catalogue | 9 (0x09) | Logitech's button maps |  |  |
| `Info` | keypad | catalogue | 10 (0x0A) | Logitech's button maps |  | Info |
| `DirectionLeft` | keypad | catalogue | 11 (0x0B) | Logitech's button maps |  |  |
| `NumberPlus` | keypad | catalogue | 12 (0x0C) | Logitech's button maps |  | clear |
| `Enter` | keypad | printed | 13 (0x0D) | seen in a run on a test build |  | E, enter |
| `Number0` | keypad | catalogue | 14 (0x0E) | Logitech's button maps |  | 0 |
| `Number9` | keypad | catalogue | 15 (0x0F) | Logitech's button maps |  | 9, wxyz |
| `Number8` | keypad | catalogue | 16 (0x10) | Logitech's button maps |  | 8, tuv |
| `Number6` | keypad | catalogue | 17 (0x11) | Logitech's button maps |  | 6, mno |
| `Guide` | keypad | catalogue | 18 (0x12) | Logitech's button maps |  | Guide |
| `ChannelUp` | keypad | catalogue | 19 (0x13) | Logitech's button maps |  |  |
| `ChannelDown` | keypad | catalogue | 20 (0x14) | Logitech's button maps |  |  |
| `FastForward` | keypad | catalogue | 21 (0x15) | Logitech's button maps |  |  |
| `SkipForward` | keypad | catalogue | 22 (0x16) | Logitech's button maps |  | Skip |
| `Stop` | keypad | catalogue | 23 (0x17) | Logitech's button maps |  |  |
| `Number3` | keypad | catalogue | 24 (0x18) | Logitech's button maps |  | 3, def |
| `Number5` | keypad | catalogue | 25 (0x19) | Logitech's button maps |  | 5, jkl |
| `DownArrow` | keypad | catalogue | 26 (0x1A) | the devices' own maps |  |  |
| `DirectionUp` | keypad | catalogue | 27 (0x1B) | the devices' own maps |  |  |
| `Select` | keypad | catalogue | 28 (0x1C) | Logitech's button maps |  | OK |
| `DirectionDown` | keypad | catalogue | 29 (0x1D) | the devices' own maps |  |  |
| `Play` | keypad | catalogue | 30 (0x1E) | Logitech's button maps |  |  |
| `Pause` | keypad | catalogue | 31 (0x1F) | Logitech's button maps |  |  |
| `Number2` | keypad | catalogue | 32 (0x20) | Logitech's button maps |  | 2, abc |
| `DirectionRight` | keypad | catalogue | 33 (0x21) | Logitech's button maps |  |  |
| `Activities` | keypad | printed | 34 (0x22) | seen in a run on a test build |  | Activities |
| `PrevChannel` | keypad | catalogue | 35 (0x23) | Logitech's button maps |  |  |
| `UpArrow` | keypad | catalogue | 36 (0x24) | the devices' own maps |  |  |
| `Off` | keypad | printed | 37 (0x25) | seen in a run on a test build |  | Off |
| `Help` | keypad | printed | 38 (0x26) | seen in a run on a test build |  | Help |
| `Number7` | keypad | catalogue | 39 (0x27) | Logitech's button maps |  | 7, pqrs |
| `Menu` | keypad | catalogue | 40 (0x28) | Logitech's button maps |  | Menu |
| `ScreenPrev` | touch | printed | 46 (0x2E) | the touch hit map |  |  |
| `ScreenNext` | touch | printed | 47 (0x2F) | the touch hit map |  |  |
| `SoftLeft` | touch | printed | not measured |  | 1 |  |
| `SoftRight` | touch | printed | not measured |  | 2 |  |

Generated from `packages/silhouettes/src/models/one.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## What pressing or holding does

* **Held, a key repeats its command**, by repeating the code's held block; on a held volume key the
  repeat is too fast to land on a chosen level.
* **A held touch repeats like a held key**; [behaviour.md](behaviour.md).
* **No long press**: Logitech's service declares none for this model.
* **A key does what its map binds it to, in an activity's map and in a device's own.** An activity's key
  bound to another command of a device of the activity sends that command; a key of a device's own map bound
  to another device's command sends that other device's command; and a key bound to the entry that matches a
  key and runs nothing, `00 00 00`, sends nothing, in an activity's map and in a device's own. The entry is
  [modes and keys](../../config-format/modes-and-keys.md)'s.
* **Off held while the battery goes in enters safe mode**, announced in about five seconds;
  [firmware.md](firmware.md). Off is scan code 37, `0x25`, seen in a run (above), which agrees with the
  firmware: safe mode stays at power on for three codes only, 37, 28 and 30, and 28 is OK and 30 Play in the
  table above, both of which enter it too. In the 3.4 safe mode, internal page `0xFE` from `+0x1000`, the
  switch at `0x6400` after the scan at `0x63F6` keeps safe mode for codes `0x25`, `0x1C` and `0x1E` and goes
  on to the application check for any other, and its scan computes the same code as the application's.

## The two keys below the screen, and the page strips

**The two keys below the screen are labelled by the screen**: "Options" and "Devices" on the activity menu,
"Activities" and nothing on the device list, "Activities" (or "Current Activity" while an activity runs) and
"Devices" on a device page. Logitech's manual calls them the function buttons, "dynamic and select different
functions on the remote or the Activity".

**The strips at each side of the screen turn the page**, and a screen of one page leaves both dead while a
screen of several pages leaves them live.

## Where the scan codes come from

A key is known to the configuration by a **scan code**, a number the keypad reports; the name a person
reads on the key is not in the configuration at all.

41 keys carry a scan code, and the table above notes each with where it came from.

**32 are named against a scan from a calibration configuration** Logitech's service compiled to a known
setup: the code each scan sends was decoded and looked up in the named commands and button maps the same
service states for that setup. Three rules made that decidable, none of them visible in the data: a
scan's command is per activity while its key is not, so a vote is scoped to one activity's map; only an
activity's button map may name an activity's keys; and the assignment is one to one across every
activity, since a key has one scan. **Logitech's maps name 36 buttons**, those 32 plus the four
arrow keys below, with none left over in either direction.

**The four arrow keys are decided by the devices' own maps.** Scans 27 and 36 are `DirectionUp` and
`UpArrow`, and 26 and 29 are `DirectionDown` and `DownArrow`, and every activity gives both members of a
pair the same command, so no activity tells them apart. The calibration setup's three devices
state `DirectionUp` and `DirectionDown` and no arrows, and their own records bind 27 and 29 and leave 36
and 26 unbound, so 27 is `DirectionUp`, 29 `DirectionDown`, 36 `UpArrow` and 26 `DownArrow`, as
the device maps decided the Harmony 600's.

**The two page strips beside the screen are 46 and 47**, from the touch hit map, the only route to a code
for a touch on the panel.

**Off, Activities, Help and Enter are seen on the spare Harmony One**, in runs on configurations of ours, and each code is
the only one that, in the build the run used, reaches what the remote did. Off is 37: pressed in Film kijken
it sent every power off, and only a press of 37 selects the entry that runs All Off. Activities is 34: the key
brought up the activity menu before each activity was started from a running one, and 34 is the only keypad
scan that reaches the menu. Help is 38: pressed in TV kijken and in Film kijken it sent each activity's help
attempt, and only a press of 38 enters a help screen.

Enter is 13: pressed in TV kijken, whose build binds scan 13 alone to the Denon's ModeMusic and no other key of
that activity sends it, it sent the Denon's ModeMusic.

## How many keys

* 44 on the drawing, 40 keypad keys and 4 touch keys, from `one.ts`, which nothing cross checks.
* 40 matrix keys, beside four touch areas on the panel: two flanking the screen and two below it.

The two agree: 44 in all, 40 of them matrix keys. A count over USB gives nothing on this model, because the
keypad shares one sense line, [hardware.md](hardware.md).

## The key table

The configuration's key table holds 52 press codes, scans 1 to 40, 43 to 53 and 55, and this platform
records presses only, where the Harmony 600, 650 and 700 record press, release and repeat. **That 1 to 40
are the matrix keys, 43 to 53 the touch panel and 55 not a key is a prediction, not tested.**

## The touch codes

| codes | what they are |
|---|---|
| 46 and 47 | the strips at each side of the display, the page arrows; no mode page binds them, 778 of 778 over four of Logitech's compiles |
| 48 to 53 | up to six blocks on the screen; which code is which row is **per page**, so a row is recognised by its place and never by its code |
| 43 and 44 | the two touch keys below the screen |
| 45 | never in the hit map |

Screen keys and keypad keys share no scan code, in four of four of Logitech's compiles read. Where a touch
lands on the screen is [display.md](display.md#where-a-touch-lands-the-hit-map).

## Not known

* The arrow pairs beyond the calibration setup's three devices.
* The physical key matrix, which no read over USB can reach on this model.
* That holding "0" at power on gives the bootloader's key code `0x0E`, read in the firmware: the bootloader
  scans with the application's computation, so the table above names it, and the key has not been held.
* What a held key, a key around the screen, a key bound to a sequence, and an activity's key bound to a
  device outside the activity do when rebound as above.
