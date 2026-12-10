# Harmony 885: keys

A Harmony 885 has 55 keys and an 880 53. Each key sits at a crossing of the keypad's wiring, and the
firmware turns that crossing into a number, its scan code, which is what a configuration binds a command
to. This page says how the numbers are laid out, which key raises which number, and what a press, a hold
and a release raise. Every key of an 885 was pressed on a unit and its number read off the remote, below,
and every key of an 880 on a unit of its own, [the 880's keys](../harmony-880/keys.md).

## Every key on the drawings

**The two models have two faces, and each has a drawing of its own**, generated from
`packages/silhouettes/src/models/`. The 880's takes every shape from the 885's and states only what differs,
because the case and every other key are one moulding on both photographs, and is shown on
[the 880's keys](../harmony-880/keys.md):

* [`reference/silhouettes/h885.svg`](../../silhouettes/h885.svg), the Harmony 885, skin 17, from `h885.ts`.

**At the bottom of the band an 880 has two keys where an 885 has its four colour keys**, the left printed
with an up chevron and the right with a down chevron, and above the screen it prints `HARMONY TECHNOLOGY`
where the 885 prints its model name.[^t-printing-880]

### Harmony 885, skin 17

<!-- generated:keys -->
55 keys on the drawing `h885`, 47 on the keypad and 8 that the screen speaks for. 55 carry a scan code: 55 read off the remote's own memory while each key was pressed, on one unit for every key and on a second for sixteen of them.

| key | kind | name from | scan code | code known from | screen zone | printed on or beside it |
|---|---|---|---|---|---|---|
| `Activities` | keypad | printed | 1 (0x01) | read off the remote's memory |  | ACTIVITIES |
| `AllOff` | keypad | printed | 2 (0x02) | read off the remote's memory |  | OFF |
| `Help` | keypad | printed | 3 (0x03) | read off the remote's memory |  | HELP |
| `Device` | keypad | printed | 10 (0x0A) | read off the remote's memory |  | DEVICE |
| `VolumeMute` | keypad | printed | 11 (0x0B) | read off the remote's memory |  | MUTE |
| `ScreenPrev` | keypad | printed | 12 (0x0C) | read off the remote's memory |  |  |
| `VolumeUp` | keypad | printed | 13 (0x0D) | read off the remote's memory |  |  |
| `DirectionLeft` | keypad | printed | 14 (0x0E) | read off the remote's memory |  |  |
| `VolumeDown` | keypad | printed | 15 (0x0F) | read off the remote's memory |  |  |
| `DirectionUp` | keypad | printed | 16 (0x10) | read off the remote's memory |  |  |
| `Menu` | keypad | printed | 17 (0x11) | read off the remote's memory |  | MENU |
| `Exit` | keypad | printed | 18 (0x12) | read off the remote's memory |  | EXIT |
| `Green` | keypad | printed | 19 (0x13) | read off the remote's memory |  |  |
| `Red` | keypad | printed | 20 (0x14) | read off the remote's memory |  |  |
| `Stop` | keypad | printed | 21 (0x15) | read off the remote's memory |  | STOP |
| `Record` | keypad | printed | 22 (0x16) | read off the remote's memory |  | REC |
| `Rewind` | keypad | printed | 23 (0x17) | read off the remote's memory |  | REW |
| `SkipBack` | keypad | printed | 24 (0x18) | read off the remote's memory |  | REPLAY |
| `Number1` | keypad | printed | 25 (0x19) | read off the remote's memory |  | 1 |
| `Number4` | keypad | printed | 26 (0x1A) | read off the remote's memory |  | 4, ghi |
| `Number8` | keypad | printed | 27 (0x1B) | read off the remote's memory |  | 8, tuv |
| `Number7` | keypad | printed | 29 (0x1D) | read off the remote's memory |  | 7, pqrs |
| `Clear` | keypad | printed | 31 (0x1F) | read off the remote's memory |  | CLEAR |
| `Number0` | keypad | printed | 32 (0x20) | read off the remote's memory |  | 0 |
| `Select` | keypad | printed | 33 (0x21) | read off the remote's memory |  | OK |
| `DirectionDown` | keypad | printed | 34 (0x22) | read off the remote's memory |  |  |
| `DirectionRight` | keypad | printed | 35 (0x23) | read off the remote's memory |  |  |
| `ChannelDown` | keypad | printed | 36 (0x24) | read off the remote's memory |  |  |
| `ChannelUp` | keypad | printed | 37 (0x25) | read off the remote's memory |  |  |
| `Media` | keypad | printed | 38 (0x26) | read off the remote's memory |  | MEDIA |
| `PrevChannel` | keypad | printed | 40 (0x28) | read off the remote's memory |  | PREV |
| `Glow` | keypad | printed | 41 (0x29) | read off the remote's memory |  | GLOW |
| `ScreenNext` | keypad | printed | 43 (0x2B) | read off the remote's memory |  |  |
| `Guide` | keypad | printed | 50 (0x32) | read off the remote's memory |  | GUIDE |
| `Info` | keypad | printed | 51 (0x33) | read off the remote's memory |  | INFO |
| `Blue` | keypad | printed | 52 (0x34) | read off the remote's memory |  |  |
| `SkipForward` | keypad | printed | 53 (0x35) | read off the remote's memory |  | SKIP |
| `FastForward` | keypad | printed | 54 (0x36) | read off the remote's memory |  | FWD |
| `Pause` | keypad | printed | 55 (0x37) | read off the remote's memory |  | PAUSE |
| `Play` | keypad | printed | 56 (0x38) | read off the remote's memory |  | PLAY |
| `Number2` | keypad | printed | 57 (0x39) | read off the remote's memory |  | 2, abc |
| `Number3` | keypad | printed | 58 (0x3A) | read off the remote's memory |  | 3, def |
| `Number6` | keypad | printed | 59 (0x3B) | read off the remote's memory |  | 6, mno |
| `Yellow` | keypad | printed | 60 (0x3C) | read off the remote's memory |  |  |
| `Number5` | keypad | printed | 61 (0x3D) | read off the remote's memory |  | 5, jkl |
| `Number9` | keypad | printed | 62 (0x3E) | read off the remote's memory |  | 9, wxyz |
| `Enter` | keypad | printed | 63 (0x3F) | read off the remote's memory |  | E, ENTER |
| `ScreenLeft1` | screen | printed | 5 (0x05) | read off the remote's memory | 1 |  |
| `ScreenLeft2` | screen | printed | 6 (0x06) | read off the remote's memory | 3 |  |
| `ScreenLeft3` | screen | printed | 7 (0x07) | read off the remote's memory | 5 |  |
| `ScreenLeft4` | screen | printed | 8 (0x08) | read off the remote's memory | 7 |  |
| `ScreenRight4` | screen | printed | 44 (0x2C) | read off the remote's memory | 8 |  |
| `ScreenRight1` | screen | printed | 45 (0x2D) | read off the remote's memory | 2 |  |
| `ScreenRight2` | screen | printed | 46 (0x2E) | read off the remote's memory | 4 |  |
| `ScreenRight3` | screen | printed | 48 (0x30) | read off the remote's memory | 6 |  |

Generated from `packages/silhouettes/src/models/h885.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

### Harmony 880, skin 15

**The Harmony 880 has a folder of its own**, since a unit of it was read: its face, the 885's with two chevron
keys where the 885 has its four colour keys, its drawing and the number every key raised on that unit are
[the 880's keys](../harmony-880/keys.md). Every key the two faces share raised the same number on both models,
and the chevrons raise 20 and 52, the numbers of the 885's Red and Blue.[^t-880-keys-u] This page carried the
880's drawing, 29 of its keys with the number Logitech's compiles for skin 15 put their command on, and the two
chevrons between 20 and 52, until then; the unit agrees with all 29 and decides the chevrons.[^t-880-keys-c][^t-880-keys-u]

### Harmony 880 Pro, skin 39

**The 880 Pro is the 885's face with six keys printed otherwise**, drawn in `h880pro.ts` from the 885's shapes,
because the case and every key fall on the 885's drawing when it is laid over the 880 Pro's photograph:

* [`reference/silhouettes/h880pro.svg`](../../silhouettes/h880pro.svg), the Harmony 880 Pro, skin 39.

**The two keys at the ends of the band print `SOUND` and `PICTURE`**, where the 885 prints `MUTE` and `PREV`, and
the four keys at the bottom of the band, the 885's colour keys, print `MUTE`, a down triangle, an up triangle
and `PREV`, left to right. The nameplate reads `HARMONY 880 PRO`.[^t-printing-880pro] Logitech's manual for
the 880 Pro names the right key PICTURE in its legend.[^t-printing-880pro] This said the manual's own picture of
the remote and the photograph print `PIC`<!--superseded-->, until somebody who knows the remote corrected that
reading of a low resolution photograph: the key prints `PICTURE`, as the 890 Pro's photograph shows
legibly, and the word is drawn where that one is read.[^t-printing-880pro] The band keeps all five of the 885's parting lines, so the four keys at
its foot are four keys and not two.[^t-printing-880pro]

**Its key table holds exactly the 885's 55 press codes**, in its one configuration.[^t-880pro-keys] In that
configuration 24 commands are named on a code, 23 of them on the code the same key raises on an 885, and Mute is
named on 20, the 885's Red, which is the key the 880 Pro prints `MUTE`.[^t-880-keys-c] One configuration was not
enough to put a code on the drawing.

**Every key but Glow raises the code of the 885 key in its place**, read on an 880 Pro unit: 54 keys, each
asked for by name and confirmed in a second pass.[^t-880pro-keys-u] So a key raises the code of where it
sits, whatever it is printed with: `SOUND` and `PICTURE` raise the 885's `MUTE` and `PREV` codes, 11 and 40, and
the four keys at the foot of the band raise the codes of the 885's colour keys, `MUTE` on 20 as the
configuration had it.[^t-880pro-keys-u] Glow's code was not read: the key page never asks for Glow,
since pressing it while an 885's keys were read dropped the connection.[^unchecked] This said no key carries a code<!--superseded--> until that
reading.

<!-- generated:keys-h880pro -->
55 keys on the drawing `h880pro`, 47 on the keypad and 8 that the screen speaks for. 54 carry a scan code: 54 read by the key page on a contributor's unit, each key asked by name and confirmed in a second pass.

| key | kind | name from | scan code | code known from | screen zone | printed on or beside it |
|---|---|---|---|---|---|---|
| `Activities` | keypad | printed | 1 (0x01) | read by the key page on an 880 Pro |  | ACTIVITIES |
| `AllOff` | keypad | printed | 2 (0x02) | read by the key page on an 880 Pro |  | OFF |
| `Help` | keypad | printed | 3 (0x03) | read by the key page on an 880 Pro |  | HELP |
| `Device` | keypad | printed | 10 (0x0A) | read by the key page on an 880 Pro |  | DEVICE |
| `Sound` | keypad | printed | 11 (0x0B) | read by the key page on an 880 Pro |  | SOUND |
| `ScreenPrev` | keypad | printed | 12 (0x0C) | read by the key page on an 880 Pro |  |  |
| `VolumeUp` | keypad | printed | 13 (0x0D) | read by the key page on an 880 Pro |  |  |
| `DirectionLeft` | keypad | printed | 14 (0x0E) | read by the key page on an 880 Pro |  |  |
| `VolumeDown` | keypad | printed | 15 (0x0F) | read by the key page on an 880 Pro |  |  |
| `DirectionUp` | keypad | printed | 16 (0x10) | read by the key page on an 880 Pro |  |  |
| `Menu` | keypad | printed | 17 (0x11) | read by the key page on an 880 Pro |  | MENU |
| `Exit` | keypad | printed | 18 (0x12) | read by the key page on an 880 Pro |  | EXIT |
| `DownArrow` | keypad | printed | 19 (0x13) | read by the key page on an 880 Pro |  |  |
| `VolumeMute` | keypad | printed | 20 (0x14) | read by the key page on an 880 Pro |  | MUTE |
| `Stop` | keypad | printed | 21 (0x15) | read by the key page on an 880 Pro |  | STOP |
| `Record` | keypad | printed | 22 (0x16) | read by the key page on an 880 Pro |  | REC |
| `Rewind` | keypad | printed | 23 (0x17) | read by the key page on an 880 Pro |  | REW |
| `SkipBack` | keypad | printed | 24 (0x18) | read by the key page on an 880 Pro |  | REPLAY |
| `Number1` | keypad | printed | 25 (0x19) | read by the key page on an 880 Pro |  | 1 |
| `Number4` | keypad | printed | 26 (0x1A) | read by the key page on an 880 Pro |  | 4, ghi |
| `Number8` | keypad | printed | 27 (0x1B) | read by the key page on an 880 Pro |  | 8, tuv |
| `Number7` | keypad | printed | 29 (0x1D) | read by the key page on an 880 Pro |  | 7, pqrs |
| `Clear` | keypad | printed | 31 (0x1F) | read by the key page on an 880 Pro |  | CLEAR |
| `Number0` | keypad | printed | 32 (0x20) | read by the key page on an 880 Pro |  | 0 |
| `Select` | keypad | printed | 33 (0x21) | read by the key page on an 880 Pro |  | OK |
| `DirectionDown` | keypad | printed | 34 (0x22) | read by the key page on an 880 Pro |  |  |
| `DirectionRight` | keypad | printed | 35 (0x23) | read by the key page on an 880 Pro |  |  |
| `ChannelDown` | keypad | printed | 36 (0x24) | read by the key page on an 880 Pro |  |  |
| `ChannelUp` | keypad | printed | 37 (0x25) | read by the key page on an 880 Pro |  |  |
| `Media` | keypad | printed | 38 (0x26) | read by the key page on an 880 Pro |  | MEDIA |
| `Picture` | keypad | printed | 40 (0x28) | read by the key page on an 880 Pro |  | PICTURE |
| `ScreenNext` | keypad | printed | 43 (0x2B) | read by the key page on an 880 Pro |  |  |
| `Guide` | keypad | printed | 50 (0x32) | read by the key page on an 880 Pro |  | GUIDE |
| `Info` | keypad | printed | 51 (0x33) | read by the key page on an 880 Pro |  | INFO |
| `PrevChannel` | keypad | printed | 52 (0x34) | read by the key page on an 880 Pro |  | PREV |
| `SkipForward` | keypad | printed | 53 (0x35) | read by the key page on an 880 Pro |  | SKIP |
| `FastForward` | keypad | printed | 54 (0x36) | read by the key page on an 880 Pro |  | FWD |
| `Pause` | keypad | printed | 55 (0x37) | read by the key page on an 880 Pro |  | PAUSE |
| `Play` | keypad | printed | 56 (0x38) | read by the key page on an 880 Pro |  | PLAY |
| `Number2` | keypad | printed | 57 (0x39) | read by the key page on an 880 Pro |  | 2, abc |
| `Number3` | keypad | printed | 58 (0x3A) | read by the key page on an 880 Pro |  | 3, def |
| `Number6` | keypad | printed | 59 (0x3B) | read by the key page on an 880 Pro |  | 6, mno |
| `UpArrow` | keypad | printed | 60 (0x3C) | read by the key page on an 880 Pro |  |  |
| `Number5` | keypad | printed | 61 (0x3D) | read by the key page on an 880 Pro |  | 5, jkl |
| `Number9` | keypad | printed | 62 (0x3E) | read by the key page on an 880 Pro |  | 9, wxyz |
| `Enter` | keypad | printed | 63 (0x3F) | read by the key page on an 880 Pro |  | E, ENTER |
| `Glow` | keypad | printed | not measured |  |  | GLOW |
| `ScreenLeft1` | screen | printed | 5 (0x05) | read by the key page on an 880 Pro | 1 |  |
| `ScreenLeft2` | screen | printed | 6 (0x06) | read by the key page on an 880 Pro | 3 |  |
| `ScreenLeft3` | screen | printed | 7 (0x07) | read by the key page on an 880 Pro | 5 |  |
| `ScreenLeft4` | screen | printed | 8 (0x08) | read by the key page on an 880 Pro | 7 |  |
| `ScreenRight4` | screen | printed | 44 (0x2C) | read by the key page on an 880 Pro | 8 |  |
| `ScreenRight1` | screen | printed | 45 (0x2D) | read by the key page on an 880 Pro | 2 |  |
| `ScreenRight2` | screen | printed | 46 (0x2E) | read by the key page on an 880 Pro | 4 |  |
| `ScreenRight3` | screen | printed | 48 (0x30) | read by the key page on an 880 Pro | 6 |  |

Generated from `packages/silhouettes/src/models/h880pro.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## Which key raises which code

**Every key was pressed on a unit and the number it raised read off the remote over the cable**: all 55 on
one Harmony 885, and 16 of them again on a second, which raised the same number for each.[^t-885-keys-u]
**The nine numbers no key raised are exactly the nine the configuration's key table leaves empty**, so the
keys pressed and the key table, one read from the remote's working memory and the other from its flash,
agree on every position of the lattice.[^t-885-keys-u] Each key is named by the order the keys were
pressed in, a key asked for at each point, so a swap between two neighbours pressed out of order would not
show; the second unit agrees on every key it was asked for.[^t-885-keys-u] The names are short forms of what
each key carries; the exact printed text of each key is not recorded here.[^unchecked]

| key | scan code | pressed on |
|---|---|---|
| Activities | 1 | two units |
| Power | 2 | one unit |
| Help | 3 | two units |
| the first key left of the screen, from the top | 5 | one unit |
| the second key left of the screen | 6 | one unit |
| the third key left of the screen | 7 | one unit |
| the fourth key left of the screen, from the top | 8 | two units |
| Device | 10 | one unit |
| Mute | 11 | one unit |
| the arrow left, below the screen | 12 | one unit |
| Vol + | 13 | one unit |
| left on the d-pad | 14 | one unit |
| Vol - | 15 | one unit |
| up on the d-pad | 16 | one unit |
| Menu | 17 | one unit |
| Exit | 18 | two units |
| Green | 19 | one unit |
| Red | 20 | one unit |
| Stop | 21 | one unit |
| Rec | 22 | one unit |
| Rew | 23 | one unit |
| Replay | 24 | one unit |
| 1 | 25 | one unit |
| 4 | 26 | one unit |
| 8 | 27 | one unit |
| 7 | 29 | one unit |
| Clear | 31 | one unit |
| 0 | 32 | two units |
| OK | 33 | two units |
| down on the d-pad | 34 | one unit |
| right on the d-pad | 35 | two units |
| Ch - | 36 | one unit |
| Ch + | 37 | one unit |
| Media | 38 | one unit |
| Prev | 40 | one unit |
| Glow | 41 | one unit |
| the arrow right, below the screen | 43 | one unit |
| the fourth key right of the screen, from the top | 44 | one unit |
| the first key right of the screen, from the top | 45 | two units |
| the second key right of the screen | 46 | one unit |
| the third key right of the screen | 48 | one unit |
| Guide | 50 | two units |
| Info | 51 | two units |
| Blue | 52 | two units |
| Skip | 53 | two units |
| Fwd | 54 | two units |
| Pause | 55 | one unit, and on the other as a pair with Play |
| Play | 56 | one unit, and on the other as a pair with Pause |
| 2 | 57 | one unit |
| 3 | 58 | one unit |
| 6 | 59 | one unit |
| Yellow | 60 | one unit |
| 5 | 61 | one unit |
| 9 | 62 | one unit |
| Enter | 63 | two units |

## A press, a hold and a release

**A key raises a press when it registers, a hold once when it has stayed down for the hold delay, and a
release only when it is let go before that delay.** So on this platform a release means a short press
ended and a hold means held: the hold does not repeat while the key stays down, and a key let go after it
raises nothing more. That differs from the press, release and repeat the Harmony 600, 650 and 700
enumerate, [key codes](../../config-format/modes-and-keys.md#key-codes-and-scan-codes).[^t-885-keys] The
event is ORed onto the scan code only as it is raised and put on the action queue; the scan code itself is
kept bare.[^t-885-keys]

**The hold delay is ten of the firmware's time units times a value that is 75 after every start**, and one
action instruction sets that value; how long a unit lasts was not read, so the delay in seconds is not
known.[^t-885-keys][^unchecked] Configurations bind presses only[^s17], so in every configuration read the hold
and the release reach no binding; whether the firmware would honour a binding of either is not
checked.[^unchecked]

Read in the 885's application. The 880's and the 880 Pro's carry the same routines byte for byte, and the
Harmony 720's press handler is the same routine built with other addresses; its scanner and its hold timer
were not compared.[^t-885-keys][^unchecked]

## Watching a key on the cable

**The remote keeps the key held at data memory `0x295`, 0 when none is, and the last key pressed at
`0x3A1`, which no instruction clears**; the Harmony 720's build keeps the held key at `0x296` instead,
[the platform's data memory](../../architectures/harmony-880-885/memory.md#data-memory).[^t-885-keys] **The
remote scans its keys while it is on the cable**, showing its USB screen, so both bytes can be read with
`READ_MISC` selector 7 while somebody presses keys, [USB](usb.md#what-reads-off-it). Mute held for 3.85
seconds kept its number in `0x295` the whole time and cleared on release, and one press too short to be
seen in `0x295` still showed in `0x3A1`. Neither byte ever held an event type.[^t-885-keys-u]

## The lattice

**The keypad is 4 inputs by 16 lines**, and the firmware computes a key's scan code as
`(line - 1) * 4 + input`, with the input running 1 to 4 and the line 1 to 16, so the codes run 1 to 64.
A line of zero means no key. The same routine is in both application images and both bootloaders, and in
no image of another architecture, so the arithmetic is this architecture's and not to be carried to
another.[^s144]

**Every configuration agrees**: each code any of six configurations binds with a press falls in 1 to 64,
all four inputs are occupied in every one, and nothing binds 64, so line 16 input 4 has no key on either
model. Counted by input, an 885 configuration's press codes split 14, 14, 14 and 13.[^s144b]

## Which positions hold a key

| model | positions | empty scan codes |
|---|---|---|
| Harmony 885 | 55 | 4, 9, 28, 30, 39, 42, 47, 49 and 64 |
| Harmony 880 | 53 | the 885's nine, and 19 and 60 |

**The key table states the hardware, and it matches a survey of both circuit boards exactly**, as sets:
the table after the pointer table lists every scan code the firmware can produce rather than what one
configuration happens to bind, and the 880's two missing codes are exactly the two colour buttons the
survey names as the 885's alone.[^s177] How a person meets the colour keys is in [README.md](README.md).

**A code is a position, not a legend.** The 880 and the 885 already differ over two positions of one
lattice, so the same code on another model of this platform can be a differently printed key.[^s177]

## The keys beside the screen

**Eight keys sit in two columns beside the screen, and their labels in four rows**, at pixel rows 42,
74, 106 and 138 with a line pitch of 14. The left column is 5, 6, 7 and 8 and the right column 45, 46,
48 and 44, top to bottom: one configuration's activity menu names all eight keys of one page, and draws
four of the names at x 3 and four at x 70 to 97.[^s128] Pressed on a unit in that order, the eight keys
raise those numbers.[^t-885-keys-u] Those are the keys the screen speaks for, and on
this architecture they share exactly one scan code with the keypad's bindings, where every other
architecture measured shares none.[^s128]

## The keys held at power on

**Scan codes 2 and 33 keep the remote in its bootloader**: if either is down when the bootloader scans the
keypad at power on, it stays resident on the cable instead of starting the application, in both the 880's
and the 885's bootloader,
[the architecture's firmware page](../../architectures/harmony-880-885/firmware.md#what-the-bootloader-does-at-power-on).[^t-885-boot]
Those are Power and OK: the application raised 2 and 33 for them on a unit, and the bootloader numbers
its keys with the same arithmetic.[^t-885-keys-u][^s144] Whether holding one at power on works as read is not
checked.[^unchecked]

**Scan codes 2, 33 and 32 held together restart the remote**, tested at every key scan by the application
and by both bootloaders, each with a further condition on inputs whose meaning differs between them; the
restart is the processor's `RESET` instruction, so a staged install asked for before it still runs,
[the architecture's firmware page](../../architectures/harmony-880-885/firmware.md#restarting).[^t-885-end][^t-885-boot]
Scan code 32 is 0, so the three are Power, OK and 0, by the same route.[^t-885-keys-u][^s144] Whether
holding them restarts the
remote as read is not checked.[^unchecked]

## Not checked

* The exact printed text of each key, and how long the hold delay lasts in seconds.[^unchecked]
* The Harmony 785's keys and where it keeps the key held.[^unchecked]
* The 880 Pro's Glow key's code, and the 880 Pro's keys on a second unit.[^unchecked]

[^s144]: Read in the firmware. [Section 144](../../../archive/findings.md#s144)
[^s144b]: Measured in configurations. [Section 144](../../../archive/findings.md#s144)
[^s177]: Measured in configurations. [Section 177](../../../archive/findings.md#s177)
[^s128]: Measured in configurations. [Section 128](../../../archive/findings.md#s128)
[^unchecked]: Not checked.
[^t-885-boot]: Read in the firmware. [The test](../../../tests/harmony_880_885/test_harmony_885_bootloader.py)
[^t-885-end]: Read in the firmware. [The test](../../../tests/harmony_880_885/test_harmony_885_write_end.py)
[^t-885-keys]: Read in the firmware. [The test](../../../tests/harmony_880_885/test_harmony_885_keys.py)
[^t-885-keys-u]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_885_keys.py)
[^s17]: Measured in configurations. [Section 17](../../../archive/findings.md#s17)
[^t-printing-880]: Stated by Logitech, in the manual. [The test](../../../tests/firmware/test_silhouettes.py)
[^t-880-keys-c]: Measured in configurations. [The test](../../../tests/harmony_880_885/test_harmony_880_keys.py)
[^t-880-keys-u]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_880_pressed_keys.py)
[^t-printing-880pro]: Stated by Logitech, in the manual. [The test](../../../tests/firmware/test_silhouettes.py)
[^t-880pro-keys]: Measured in configurations. [The test](../../../tests/firmware/test_silhouettes.py)
[^t-880pro-keys-u]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_880pro_keys.py)
