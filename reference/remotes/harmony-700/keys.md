# Harmony 700: keys

**The Harmony 700 has the Harmony 600's face**, key for key: the 600, 650 and 700 share one layout and
one form factor, and the only difference on the face is the model number at the bottom. The 700's manual
draws the same keys under "The buttons on your Harmony 700", page 5. So its drawing,
[`reference/silhouettes/h700.svg`](../../silhouettes/h700.svg), is generated from
`packages/silhouettes/src/models/h700.ts`, which takes every shape and scan code from the 600's model by
reference and changes only the nameplate.

## Where the scan codes come from

Every scan code on the drawing is **the Harmony 600's**, decoded from Logitech's compiles for it, and is carried
over on the strength of the shared face; the 700's own button map is **not** known. What holds on the 700 itself:
its mode 0 lists the 600's 162 key events in the 600's order, so it has the same 54 scans; and the keypad scanner in
the 2.8 image is a 14 by 4 matrix and returns `(row - 1) * 4 + column` with the row counted from one.

The screen keys, 8, 2, 9 and 34 for the corners and 25 for the centre key, are read from Logitech's compiles, the
700's among them; the Harmony 650's [keys.md](../harmony-650/keys.md) has the table. The activity keys, scans 5, 1
and 7, are one entry each in a key map that is always installed, read from Logitech's compiles including four of the
700's.

## Every key on the drawing

<!-- generated:keys -->
54 keys on the drawing `h700`, 42 on the keypad and 12 that the screen speaks for. 52 carry a scan code: 36 named through Logitech's button maps for a configuration compiled to a known setup; 10 seen on a bench Harmony 650, 665 or 700 pressing the key in a run on a configuration of ours, its code the only one not already another key's that, in that build, reaches what the remote did; 4 decided by the devices' own maps, since every activity gives both keys of a pair one command; 1 bound by every activity Logitech compiles to that activity's own help; 1 the one code left in the column the bench Harmony 665 reported for the key, every other code of that column being another key's.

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

Generated from `packages/silhouettes/src/models/h700.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## The keys seen in runs

The same as the 600's, [keys.md](../harmony-600/keys.md#the-keys-seen-in-runs): the four screen corners, the centre
key below the screen, the activity keys, More Activities and All Off carry codes seen in runs on configurations of
ours on the bench 650, 665 and 700, and Enter its code by its column on the 665. The two arrows below the screen are
scans 11 and 35, which is which not read. One difference: on the 700 the activity key with no activity enters **mode
4**, the "add an Activity" placeholder, where the 600 and 650 enter mode 0.

**More Activities on the 700 is scan 4**: on a configuration whose activity menu binds the press of scan 4 back to
the running activity, with none running, the key does nothing, and once scan 4 calls that screen's list instead it
shows "add Activities", from the Activities and the Devices screen alike, "Harmony 700, More Activities on the empty
configuration". On the 700 the centre key opened the device list and Watch a Movie sent Film kijken's inputs again
while it ran, "Harmony 700, three commands tuned and the Plasma's input sent again", steps 5 to 7. The activity keys,
scans 5, 1 and 7, read alike in seven of Logitech's 700 compiles.

## Not known

* The 700's own button map: every scan code above is the 600's.
* Which of scans 11 and 35 is the left arrow below the display and which the right.
* The key handler on the 2.8 build beyond the scanner.
