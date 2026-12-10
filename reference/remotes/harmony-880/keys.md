# Harmony 880: keys

A Harmony 880 has 53 keys. Each sits at a crossing of the keypad's wiring, and the firmware turns that crossing
into a number, its scan code, which is what a configuration binds a command to. **Every key was pressed on a unit
and the number it raised read off the remote**, below. How the numbers are laid out on the lattice, and what a
press, a hold and a release raise, is the 885's [keys page](../harmony-885/keys.md), since the 880 runs the same
application build.[^t-880-keys-u][^t-885-keys]

## Every key on the drawing

**The face is the Harmony 885's with two keys where the 885 has its four colour keys**, at the bottom of the band:
the left printed with an up chevron and the right with a down chevron. Each covers what are two colour keys on an
885, and the band has no parting line where the 885 parts red from green and yellow from blue. Above the screen it
prints `HARMONY TECHNOLOGY` where the 885 prints its model name.[^t-printing-880]

* [`reference/silhouettes/h880.svg`](../../silhouettes/h880.svg), from `packages/silhouettes/src/models/h880.ts`,
  which takes every other shape from the 885's drawing.

<!-- generated:keys -->
53 keys on the drawing `h880`, 45 on the keypad and 8 that the screen speaks for. 53 carry a scan code: 53 read by the key page on a unit, each key asked by name, and Glow in its free pressing.

| key | kind | name from | scan code | code known from | screen zone | printed on or beside it |
|---|---|---|---|---|---|---|
| `Activities` | keypad | printed | 1 (0x01) | read by the key page on a remote |  | ACTIVITIES |
| `AllOff` | keypad | printed | 2 (0x02) | read by the key page on a remote |  | OFF |
| `Help` | keypad | printed | 3 (0x03) | read by the key page on a remote |  | HELP |
| `Device` | keypad | printed | 10 (0x0A) | read by the key page on a remote |  | DEVICE |
| `VolumeMute` | keypad | printed | 11 (0x0B) | read by the key page on a remote |  | MUTE |
| `ScreenPrev` | keypad | printed | 12 (0x0C) | read by the key page on a remote |  |  |
| `VolumeUp` | keypad | printed | 13 (0x0D) | read by the key page on a remote |  |  |
| `DirectionLeft` | keypad | printed | 14 (0x0E) | read by the key page on a remote |  |  |
| `VolumeDown` | keypad | printed | 15 (0x0F) | read by the key page on a remote |  |  |
| `DirectionUp` | keypad | printed | 16 (0x10) | read by the key page on a remote |  |  |
| `Menu` | keypad | printed | 17 (0x11) | read by the key page on a remote |  | MENU |
| `Exit` | keypad | printed | 18 (0x12) | read by the key page on a remote |  | EXIT |
| `UpArrow` | keypad | printed | 20 (0x14) | read by the key page on a remote |  |  |
| `Stop` | keypad | printed | 21 (0x15) | read by the key page on a remote |  | STOP |
| `Record` | keypad | printed | 22 (0x16) | read by the key page on a remote |  | REC |
| `Rewind` | keypad | printed | 23 (0x17) | read by the key page on a remote |  | REW |
| `SkipBack` | keypad | printed | 24 (0x18) | read by the key page on a remote |  | REPLAY |
| `Number1` | keypad | printed | 25 (0x19) | read by the key page on a remote |  | 1 |
| `Number4` | keypad | printed | 26 (0x1A) | read by the key page on a remote |  | 4, ghi |
| `Number8` | keypad | printed | 27 (0x1B) | read by the key page on a remote |  | 8, tuv |
| `Number7` | keypad | printed | 29 (0x1D) | read by the key page on a remote |  | 7, pqrs |
| `Clear` | keypad | printed | 31 (0x1F) | read by the key page on a remote |  | CLEAR |
| `Number0` | keypad | printed | 32 (0x20) | read by the key page on a remote |  | 0 |
| `Select` | keypad | printed | 33 (0x21) | read by the key page on a remote |  | OK |
| `DirectionDown` | keypad | printed | 34 (0x22) | read by the key page on a remote |  |  |
| `DirectionRight` | keypad | printed | 35 (0x23) | read by the key page on a remote |  |  |
| `ChannelDown` | keypad | printed | 36 (0x24) | read by the key page on a remote |  |  |
| `ChannelUp` | keypad | printed | 37 (0x25) | read by the key page on a remote |  |  |
| `Media` | keypad | printed | 38 (0x26) | read by the key page on a remote |  | MEDIA |
| `PrevChannel` | keypad | printed | 40 (0x28) | read by the key page on a remote |  | PREV |
| `Glow` | keypad | printed | 41 (0x29) | read by the key page on a remote |  | GLOW |
| `ScreenNext` | keypad | printed | 43 (0x2B) | read by the key page on a remote |  |  |
| `Guide` | keypad | printed | 50 (0x32) | read by the key page on a remote |  | GUIDE |
| `Info` | keypad | printed | 51 (0x33) | read by the key page on a remote |  | INFO |
| `DownArrow` | keypad | printed | 52 (0x34) | read by the key page on a remote |  |  |
| `SkipForward` | keypad | printed | 53 (0x35) | read by the key page on a remote |  | SKIP |
| `FastForward` | keypad | printed | 54 (0x36) | read by the key page on a remote |  | FWD |
| `Pause` | keypad | printed | 55 (0x37) | read by the key page on a remote |  | PAUSE |
| `Play` | keypad | printed | 56 (0x38) | read by the key page on a remote |  | PLAY |
| `Number2` | keypad | printed | 57 (0x39) | read by the key page on a remote |  | 2, abc |
| `Number3` | keypad | printed | 58 (0x3A) | read by the key page on a remote |  | 3, def |
| `Number6` | keypad | printed | 59 (0x3B) | read by the key page on a remote |  | 6, mno |
| `Number5` | keypad | printed | 61 (0x3D) | read by the key page on a remote |  | 5, jkl |
| `Number9` | keypad | printed | 62 (0x3E) | read by the key page on a remote |  | 9, wxyz |
| `Enter` | keypad | printed | 63 (0x3F) | read by the key page on a remote |  | E, ENTER |
| `ScreenLeft1` | screen | printed | 5 (0x05) | read by the key page on a remote | 1 |  |
| `ScreenLeft2` | screen | printed | 6 (0x06) | read by the key page on a remote | 3 |  |
| `ScreenLeft3` | screen | printed | 7 (0x07) | read by the key page on a remote | 5 |  |
| `ScreenLeft4` | screen | printed | 8 (0x08) | read by the key page on a remote | 7 |  |
| `ScreenRight4` | screen | printed | 44 (0x2C) | read by the key page on a remote | 8 |  |
| `ScreenRight1` | screen | printed | 45 (0x2D) | read by the key page on a remote | 2 |  |
| `ScreenRight2` | screen | printed | 46 (0x2E) | read by the key page on a remote | 4 |  |
| `ScreenRight3` | screen | printed | 48 (0x30) | read by the key page on a remote | 6 |  |

Generated from `packages/silhouettes/src/models/h880.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## Which key raises which code

**All 53 keys raised a number on one unit, read with the key page**: 52 asked for by name, and Glow, which the
page never asks for, in its free pressing, where it raised 41, a number no named key raised.[^t-880-keys-u] No
second pass confirmed them; a key pressed in place of the one asked would show only against the sources below,
and none disagrees.

* **Every key the 880 shares with the 885 raised the number the same key raises on an 885**, 51 keys.[^t-880-keys-u]
* **The two chevron keys raise 20 and 52, the up chevron on the left 20 and the down chevron on the right 52.**
  Those are the numbers of the 885's Red and Blue, the outer two of the four colour keys whose place the
  chevrons take, so on this platform a key raises the number of its place, as the
  [880 Pro](../harmony-885/keys.md#harmony-880-pro-skin-39) shows as well.[^t-880-keys-u]
* **The 53 numbers are exactly the press codes of the configuration's key table**, read off the same unit but
  written by Logitech's service, so the eleven numbers no key raised, 4, 9, 19, 28, 30, 39, 42, 47, 49, 60 and 64,
  are the eleven the table leaves empty: the 885's nine and the two of its colour keys the 880 lacks.[^t-880-keys-u][^s177]

**What the configurations had said is borne out.** Logitech's compiles for skin 15, from two contributors, name 29
keys on a code by the command they put there, and each of the 29 raised that code on the unit. The same compiles
put a device's previous command on 20 and its next on 52, which are the up and the down chevron.[^t-880-keys-c][^t-880-keys-u]
A contributor's legend of an 880's circuit board names 20 the down arrow and 56 the up arrow; the unit raised 56
for Play.[^t-880-keys-u]

## The keys held at power on

**Power and OK keep the remote in its bootloader, and Power, OK and 0 held together restart it**: the 880's
bootloader and the application read scan codes 2 and 33 at power on and 2, 33 and 32 at a key scan,
[the architecture's firmware page](../../architectures/harmony-880-885/firmware.md#what-the-bootloader-does-at-power-on),
and on an 880 those are the numbers Power, OK and 0 raised.[^t-885-boot][^t-885-end][^t-880-keys-u] Whether
holding them works as read is not checked.[^unchecked]

## Not checked

* The keys on a second 880, and a confirming pass on this one.[^unchecked]
* The exact printed text of each key beyond the drawing, and how long the hold delay lasts in seconds.[^unchecked]

[^t-880-keys-u]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_880_pressed_keys.py)
[^t-880-keys-c]: Measured in configurations. [The test](../../../tests/harmony_880_885/test_harmony_880_keys.py)
[^t-885-keys]: Read in the firmware. [The test](../../../tests/harmony_880_885/test_harmony_885_keys.py)
[^t-printing-880]: Stated by Logitech, in the manual. [The test](../../../tests/firmware/test_silhouettes.py)
[^s177]: Measured in configurations. [Section 177](../../../archive/findings.md#s177)
[^t-885-boot]: Read in the firmware. [The test](../../../tests/harmony_880_885/test_harmony_885_bootloader.py)
[^t-885-end]: Read in the firmware. [The test](../../../tests/harmony_880_885/test_harmony_885_write_end.py)
[^unchecked]: Not checked.
