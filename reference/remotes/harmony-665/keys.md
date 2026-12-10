# Harmony 665: keys

**The Harmony 665 has the [Harmony 700's](../harmony-700/keys.md) face** apart from the logo, and the 700's face is
the Harmony 600's key for key. The logo's artwork is in no drawing, so the drawing,
[`reference/silhouettes/h665.svg`](../../silhouettes/h665.svg), is generated from
`packages/silhouettes/src/models/h665.ts`, which takes every shape and scan code of the 700's model by reference and
changes only the printed model number.

## Where the scan codes come from

Every scan code on the drawing is **the Harmony 600's**, decoded from Logitech's compiles for it, and is carried over
on the strength of the shared face. What holds on the 665 itself: its mode 0 lists the 600's 162 key events in the
600's order, the Harmony 650's list byte for byte, so it has the same 54 scans. **Each key reports its column on the
cable**, the quarter of a scan code a remote on its cable gives up: every one of the 54 sits in the column it sits in
on the 600, 14, 14, 13 and 13 across the four, which is the census of the 54 codes its own compile binds, and each of
the 41 codes on the drawing sits in the column its key reports. A column is not a code, so the codes themselves are
still the 600's.

## Every key on the drawing

<!-- generated:keys -->
54 keys on the drawing `h665`, 42 on the keypad and 12 that the screen speaks for. 41 carry a scan code: 36 named through Logitech's button maps for a configuration compiled to a known setup; 4 decided by the devices' own maps, since every activity gives both keys of a pair one command; 1 bound by every activity Logitech compiles to that activity's own help.

| key | kind | name from | scan code | screen zone | printed on or beside it |
|---|---|---|---|---|---|
| `Menu` | keypad | catalogue | 10 (0x0A) |  | Menu |
| `Exit` | keypad | catalogue | 12 (0x0C) |  | Exit |
| `Red` | keypad | catalogue | 13 (0x0D) |  |  |
| `VolumeUp` | keypad | catalogue | 14 (0x0E) |  |  |
| `VolumeDown` | keypad | catalogue | 15 (0x0F) |  |  |
| `VolumeMute` | keypad | catalogue | 16 (0x10) |  |  |
| `Number4` | keypad | catalogue | 17 (0x11) |  | 4, ghi |
| `Number7` | keypad | catalogue | 18 (0x12) |  | 7, pqrs |
| `NumberPlus` | keypad | catalogue | 19 (0x13) |  | clear |
| `Number0` | keypad | catalogue | 20 (0x14) |  | 0 |
| `SkipBack` | keypad | catalogue | 21 (0x15) |  | Replay |
| `Rewind` | keypad | catalogue | 22 (0x16) |  |  |
| `Record` | keypad | catalogue | 23 (0x17) |  |  |
| `Number1` | keypad | catalogue | 24 (0x18) |  | 1 |
| `UpArrow` | keypad | catalogue | 26 (0x1A) |  |  |
| `DownArrow` | keypad | catalogue | 27 (0x1B) |  |  |
| `Yellow` | keypad | catalogue | 28 (0x1C) |  |  |
| `Blue` | keypad | catalogue | 29 (0x1D) |  |  |
| `FastForward` | keypad | catalogue | 30 (0x1E) |  |  |
| `ChannelUp` | keypad | catalogue | 31 (0x1F) |  |  |
| `ChannelDown` | keypad | catalogue | 32 (0x20) |  |  |
| `Guide` | keypad | catalogue | 33 (0x21) |  | Guide |
| `Info` | keypad | catalogue | 36 (0x24) |  | Info |
| `Number6` | keypad | catalogue | 37 (0x25) |  | 6, mno |
| `SkipForward` | keypad | catalogue | 38 (0x26) |  | Skip |
| `Number3` | keypad | catalogue | 39 (0x27) |  | 3, def |
| `Stop` | keypad | catalogue | 40 (0x28) |  |  |
| `DirectionRight` | keypad | catalogue | 41 (0x29) |  |  |
| `DirectionDown` | keypad | catalogue | 42 (0x2A) |  |  |
| `PrevChannel` | keypad | catalogue | 43 (0x2B) |  |  |
| `Play` | keypad | catalogue | 44 (0x2C) |  |  |
| `Number9` | keypad | catalogue | 45 (0x2D) |  | 9, wxyz |
| `Pause` | keypad | catalogue | 46 (0x2E) |  |  |
| `Number2` | keypad | catalogue | 47 (0x2F) |  | 2, abc |
| `Number5` | keypad | catalogue | 48 (0x30) |  | 5, jkl |
| `Green` | keypad | catalogue | 49 (0x31) |  |  |
| `DirectionUp` | keypad | catalogue | 50 (0x32) |  |  |
| `Select` | keypad | catalogue | 51 (0x33) |  | OK |
| `DirectionLeft` | keypad | catalogue | 52 (0x34) |  |  |
| `Number8` | keypad | catalogue | 53 (0x35) |  | 8, tuv |
| `AllOff` | keypad | printed | not measured |  | All Off |
| `Enter` | keypad | printed | not measured |  | E, enter |
| `Help` | screen | printed | 3 (0x03) |  | Help |
| `ListenToMusic` | screen | printed | not measured |  | Listen to Music |
| `MoreActivities` | screen | printed | not measured |  | More Activities |
| `ScreenLowerLeft` | screen | printed | not measured | 3 |  |
| `ScreenLowerRight` | screen | printed | not measured | 4 |  |
| `ScreenNext` | screen | printed | not measured |  |  |
| `ScreenPrev` | screen | printed | not measured |  |  |
| `ScreenSelect` | screen | printed | not measured | 5 |  |
| `ScreenUpperLeft` | screen | printed | not measured | 1 |  |
| `ScreenUpperRight` | screen | printed | not measured | 2 |  |
| `WatchAMovie` | screen | printed | not measured |  | Watch a Movie |
| `WatchTV` | screen | printed | not measured |  | Watch TV |

Generated from `packages/silhouettes/src/models/h665.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## Not known

* The 665's own button map beyond the column: every scan code above is the 600's.
* The keys the 600's drawing does not yet carry, [the 700's keys](../harmony-700/keys.md), on this model.
