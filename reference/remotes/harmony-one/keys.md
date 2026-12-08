# Harmony One: keys

The One has a keypad below its screen and a touch screen that speaks for itself, plus four touch keys
around the screen that belong to neither cleanly: one strip at each side of the screen turns the page, and
the two keys below it do what the screen above them says. Its drawing,
[`reference/silhouettes/one.svg`](../../silhouettes/one.svg), is generated from
`packages/silhouettes/src/models/one.ts`: the shapes are traced from Logitech's own documentation and the
words read off a photograph.

## Every key on the drawing

<!-- generated:keys -->
44 keys on the drawing `one`, 40 on the keypad, 4 on the touch panel and 0 that the screen speaks for. 38 carry a scan code: 32 named through Logitech's button maps for a configuration compiled to a known setup[^s133]; 4 decided by the devices' own maps, since every activity gives both keys of a pair one command[^s398]; 2 from the touch hit map, which holds one rectangle for each of these codes on every page[^s125].

| key | kind | name from | scan code | screen zone | printed on or beside it |
|---|---|---|---|---|---|
| `Number4` | keypad | catalogue | 1 (0x01)[^s133] |  | 4, ghi |
| `Exit` | keypad | catalogue | 2 (0x02)[^s133] |  | Exit |
| `VolumeUp` | keypad | catalogue | 3 (0x03)[^s133] |  |  |
| `VolumeDown` | keypad | catalogue | 4 (0x04)[^s133] |  |  |
| `Rewind` | keypad | catalogue | 5 (0x05)[^s133] |  |  |
| `SkipBack` | keypad | catalogue | 6 (0x06)[^s133] |  | Replay |
| `Record` | keypad | catalogue | 7 (0x07)[^s133] |  |  |
| `Number1` | keypad | catalogue | 8 (0x08)[^s133] |  | 1 |
| `VolumeMute` | keypad | catalogue | 9 (0x09)[^s133] |  |  |
| `Info` | keypad | catalogue | 10 (0x0A)[^s133] |  | Info |
| `DirectionLeft` | keypad | catalogue | 11 (0x0B)[^s133] |  |  |
| `NumberPlus` | keypad | catalogue | 12 (0x0C)[^s133] |  | clear |
| `Number0` | keypad | catalogue | 14 (0x0E)[^s133] |  | 0 |
| `Number9` | keypad | catalogue | 15 (0x0F)[^s133] |  | 9, wxyz |
| `Number8` | keypad | catalogue | 16 (0x10)[^s133] |  | 8, tuv |
| `Number6` | keypad | catalogue | 17 (0x11)[^s133] |  | 6, mno |
| `Guide` | keypad | catalogue | 18 (0x12)[^s133] |  | Guide |
| `ChannelUp` | keypad | catalogue | 19 (0x13)[^s133] |  |  |
| `ChannelDown` | keypad | catalogue | 20 (0x14)[^s133] |  |  |
| `FastForward` | keypad | catalogue | 21 (0x15)[^s133] |  |  |
| `SkipForward` | keypad | catalogue | 22 (0x16)[^s133] |  | Skip |
| `Stop` | keypad | catalogue | 23 (0x17)[^s133] |  |  |
| `Number3` | keypad | catalogue | 24 (0x18)[^s133] |  | 3, def |
| `Number5` | keypad | catalogue | 25 (0x19)[^s133] |  | 5, jkl |
| `DownArrow` | keypad | catalogue | 26 (0x1A)[^s398] |  |  |
| `DirectionUp` | keypad | catalogue | 27 (0x1B)[^s398] |  |  |
| `Select` | keypad | catalogue | 28 (0x1C)[^s133] |  | OK |
| `DirectionDown` | keypad | catalogue | 29 (0x1D)[^s398] |  |  |
| `Play` | keypad | catalogue | 30 (0x1E)[^s133] |  |  |
| `Pause` | keypad | catalogue | 31 (0x1F)[^s133] |  |  |
| `Number2` | keypad | catalogue | 32 (0x20)[^s133] |  | 2, abc |
| `DirectionRight` | keypad | catalogue | 33 (0x21)[^s133] |  |  |
| `PrevChannel` | keypad | catalogue | 35 (0x23)[^s133] |  |  |
| `UpArrow` | keypad | catalogue | 36 (0x24)[^s398] |  |  |
| `Number7` | keypad | catalogue | 39 (0x27)[^s133] |  | 7, pqrs |
| `Menu` | keypad | catalogue | 40 (0x28)[^s133] |  | Menu |
| `Activities` | keypad | printed | not measured |  | Activities |
| `Enter` | keypad | printed | not measured |  | E, enter |
| `Help` | keypad | printed | not measured |  | Help |
| `Off` | keypad | printed | not measured |  | Off |
| `ScreenPrev` | touch | printed | 46 (0x2E)[^s125] |  |  |
| `ScreenNext` | touch | printed | 47 (0x2F)[^s125] |  |  |
| `SoftLeft` | touch | printed | not measured | 1 |  |
| `SoftRight` | touch | printed | not measured | 2 |  |

Generated from `packages/silhouettes/src/models/one.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## What pressing or holding does

* **Held, a key repeats its command**, by repeating the code's held block[^s127]; on a held volume key the
  repeat is too fast to land on a chosen level[^s127b].
* **A held touch repeats like a held key**[^s337], which corrects an earlier reading that it did
  not[^s127]; [behaviour.md](behaviour.md).
* **No long press**: Logitech's service declares none for this model[^t-long-press].
* **A key does what its map binds it to, in an activity's map and in a device's own.** Bound to another
  command of a device of the activity, an activity's key sent that command; bound to another device's command, a
  key of a device's own map sent that other device's command; and bound to the entry that matches a key and runs
  nothing, `00 00 00`, a key sent nothing, in an activity's map and in a device's own. That is four keys, in one
  activity's map and two devices' own, each pressed short; one key beside them in each of the three maps was
  heard sending what it did before[^t-one-key-choices]. The entry is
  [modes and keys](../../config-format/modes-and-keys.md)'s. A held key, a key around the screen, a key bound to
  a sequence and an activity's key bound to a device outside the activity were not part of that[^unchecked].
* **Off held while the battery goes in enters safe mode**, announced in about five seconds[^s190];
  [firmware.md](firmware.md). **So Off is inferred to be scan code 37**, `0x25`: safe mode stays at power
  on for three codes only, 37, 28 and 30, and 28 is OK and 30 Play in the table above, both measured to enter it
  too[^r-one-off-code][^r-one-safe-keys]. The
  inference rests on the measurement and the reading together; no key press was decoded to 37, and the
  table above leaves Off without a code for that reason.

## The two keys below the screen, and the page strips

**The two keys below the screen are labelled by the screen**: "Options" and "Devices" on the activity menu,
"Activities" and nothing on the device list, "Activities" (or "Current Activity" while an activity runs) and
"Devices" on a device page[^s275][^s401]. Logitech's manual calls them the function buttons, "dynamic and
select different functions on the remote or the Activity"[^x-one-manual].

**The strips at each side of the screen turn the page**, and a screen of one page leaves both dead while a
screen of several pages leaves them live[^s275][^s293].

## Where the scan codes come from

A key is known to the configuration by a **scan code**, a number the keypad reports; the name a person
reads on the key is not in the configuration at all.

38 keys carry a scan code, and the table above footnotes each with where it came from.

**32 are named against a scan from a calibration configuration** Logitech's service compiled to a known
setup: the code each scan sends was decoded and looked up in the named commands and button maps the same
service states for that setup. Three rules made that decidable, none of them visible in the data: a
scan's command is per activity while its key is not, so a vote is scoped to one activity's map; only an
activity's button map may name an activity's keys; and the assignment is one to one across every
activity, since a key has one scan[^s133]. **Logitech's maps name 36 buttons**, those 32 plus the four
arrow keys below, with none left over in either direction[^s145].

**The four arrow keys are decided by the devices' own maps.** Scans 27 and 36 are `DirectionUp` and
`UpArrow`, and 26 and 29 are `DirectionDown` and `DownArrow`, and every activity gives both members of a
pair the same command, so no activity tells them apart[^s133]. The calibration setup's three devices
state `DirectionUp` and `DirectionDown` and no arrows, and their own records bind 27 and 29 and leave 36
and 26 unbound, so 27 is `DirectionUp`, 29 `DirectionDown`, 36 `UpArrow` and 26 `DownArrow`[^s398], as
the device maps decided the Harmony 600's[^s323].

**The two page strips beside the screen are 46 and 47**, from the touch hit map, the only route to a code
for a touch on the panel[^s125].

Off, Activities, Help and Enter carry no scan because no configuration read binds them[^s133].

## How many keys

| count | source |
|---|---|
| 44 on the drawing: 40 keypad keys and 4 touch keys | `one.ts`, which nothing cross checks |
| 40 matrix keys, beside four touch areas on the panel: two flanking the screen and two below it | [^s48][^s125] |

The two agree: 44 in all, 40 of them matrix keys. Both archive sections counted otherwise before they were
corrected in place, the first 42 and the second 44 "besides the panel"[^s48][^s125]. A count over USB
gives nothing on this model, because the keypad shares one sense line, [hardware.md](hardware.md).

## The key table

The configuration's key table holds 52 press codes, scans 1 to 40, 43 to 53 and 55, and this platform
records presses only, where the Harmony 600, 650 and 700 record press, release and repeat[^s17][^s48b].
**That 1 to 40 are the matrix keys, 43 to 53 the touch panel and 55 not a key is a prediction nobody has
tested**[^s48b].

## The touch codes

| codes | what they are |
|---|---|
| 46 and 47 | the strips at each side of the display, the page arrows; no mode page binds them, 778 of 778 over four configurations[^s125][^s275] |
| 48 to 53 | up to six blocks on the screen; which code is which row is **per page**, so a row is recognised by its place and never by its code[^s125][^s275] |
| 43 and 44 | the two touch keys below the screen[^s125] |
| 45 | never in the hit map[^s45] |

Screen keys and keypad keys share no scan code, four of four configurations[^s128]. Where a touch lands
on the screen is [display.md](display.md#where-a-touch-lands-the-hit-map).

## Not checked

* The arrow pairs beyond the calibration setup's three devices[^unchecked].
* The physical key matrix, which no read over USB can reach on this model[^unchecked].
* That holding "0" and Play at power on gives the bootloader's two key codes, `0x0E` and `0x1E`, read in the firmware[^s189]: the bootloader scans with the application's computation, so the table above names them, and no key was held to try it[^r-one-off-code][^unchecked].

[^s127]: Read in the firmware. [Section 127](../../../docs/findings.md#s127)
[^s127b]: Measured on a unit. [Section 127](../../../docs/findings.md#s127)
[^s337]: Read in the firmware. [Section 337](../../../docs/findings.md#s337)
[^t-long-press]: Stated by Logitech, by their service. [The test](../../../packages/base/test/models.test.ts)
[^t-one-key-choices]: Measured on a unit. [The test](../../../packages/bench/test/harmony-one/one-key-choices-runs.test.ts)
[^s190]: Measured on a unit. [Section 190](../../../docs/findings.md#s190)
[^r-one-safe-keys]: Measured on a unit. Play held while the battery went in put a Harmony One into safe mode, and so did OK.
[^s275]: Measured in configurations. [Section 275](../../../docs/findings.md#s275)
[^s401]: Measured in configurations. [Section 401](../../../docs/findings.md#s401)
[^x-one-manual]: Stated by Logitech, in the manual. [The Harmony One user guide](https://secure.logitech.com/assets/44645/13/harmonyone-user-guide.pdf)
[^s293]: Measured in configurations. [Section 293](../../../docs/findings.md#s293)
[^s133]: Stated by Logitech, by their service. [Section 133](../../../docs/findings.md#s133)
[^s145]: Stated by Logitech, by their service. [Section 145](../../../docs/findings.md#s145)
[^s323]: Stated by Logitech, by their service. [Section 323](../../../docs/findings.md#s323)
[^s398]: Measured in configurations. [Section 398](../../../docs/findings.md#s398)
[^s48]: Measured on a unit. [Section 48](../../../docs/findings.md#s48)
[^s125]: Measured in configurations. [Section 125](../../../docs/findings.md#s125)
[^s17]: Measured in configurations. [Section 17](../../../docs/findings.md#s17)
[^s48b]: Measured in configurations. [Section 48](../../../docs/findings.md#s48)
[^s45]: Measured in configurations. [Section 45](../../../docs/findings.md#s45)
[^s128]: Measured in configurations. [Section 128](../../../docs/findings.md#s128)
[^unchecked]: Not checked.
[^s189]: Read in the firmware. [Section 189](../../../docs/findings.md#s189)
[^r-one-off-code]: Read in the firmware. The Harmony One's 3.4 safe mode, internal page `0xFE` from `+0x1000`: the switch at `0x6400` after the scan at `0x63F6` keeps safe mode for codes `0x25`, `0x1C` and `0x1E` and goes on to the application check for any other; its scan computes the same code as the application's, which raises it as the key code.
