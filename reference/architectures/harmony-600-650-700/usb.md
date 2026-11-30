# Harmony 600, 650 and 700: USB

A computer talks to these remotes over USB in short reports of 64 bytes: it asks for the version, reads
and writes flash, and reads a few things the running remote holds. The command protocol is
[the USB protocol reference](../../usb-protocol/README.md) and the rails that refuse writes are
`packages/usb/src/rails.ts`. This file states what holds for all three models and links there for the
rest.

## Identity

<!-- generated:usb-identity -->
| field | value | from |
|---|---|---|
| USB product id | 0xC122 | `PROFILES` in `packages/remote/src/read.ts` |
| first refused flash top byte | 0x20, so external flash ends at 0x200000 | `FLASH_TOP_BYTE_BOUND` in `packages/usb/src/protocol.ts` |
| escape sub commands dispatched | 0x01, 0x02, 0x03, 0x05 | `ESCAPE_SUB_COMMANDS` in `packages/usb/src/protocol.ts` |

Generated from `packages/remote` and `packages/usb` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

* **One product id for three models**, measured on all three, and a fourth, the Harmony 665, enumerates with it
  too[^t-harmony-665]. Nothing on the bus separates them but the skin in the version block and `bcdDevice` and,
  per remote, the identity block[^s281][^s295].
* `bcdDevice` is BCD of 1000 plus the skin, measured on a 600 as `0x1071`,
  [the transport](../../usb-protocol/transport.md)[^s302]. The 650's 0.2 build carries `0x1072` in its
  device descriptor[^s392]; on the 650's bus and on the 700 it is not checked[^unchecked]. A Harmony 665 reports
  `0x1075` on the bus, skin 75, with the product string `Harmony Remote 0-0.5.0`[^t-harmony-665].
* The model number in the version reply is the build's own constant: 71 in the 600's 0.2 and 72 in the
  650's[^s392].
* The version block's twelve bytes: firmware, hardware, flash id, architecture in field 4's high nibble,
  skin and platform, [the version block](../../usb-protocol/version-block.md#get_versions-twelve-bytes)[^s57].
* Safe mode answers as software type 4, the application as 0[^s87].

## Commands

The same seven commands as every image, [the command table](../../usb-protocol/commands.md#the-command-table),
with handler addresses given for the 600's 0.2 and the 700's 2.8; the restart command's, below, are given
for the 650's 0.2 and the 700's 2.8. Two additions are this architecture's alone:

* **`0x10` with a payload is a second command family**, [below](#0x10-with-a-payload-is-a-second-command-family-arch-14-only):
  its first payload byte selects a state, `0xB2` reads a setting, `0xB3` writes the settings store, `0xB1`
  any byte of data memory and `0xBD` a word of program memory[^s304]. **Only `0x10` bare and `0x13 0xB2`
  pass the read only allow list**; the write is behind its own rail, `assertSettingsWriteAllowed`, and has
  been sent to a Harmony 600 only[^s305].
* The escape dispatches a sub command `0x05` that the Harmony One's does not, `ESCAPE_SUB_COMMANDS`.

**`WRITE_MISC` selector `0x0A`, the restart command, acts here**, where the Harmony One ignores it: it starts
an entry of the configuration, and Logitech's template for the Harmony 700 sends it at the start of a write,
[below](#write_misc-selector-0x0a-starts-an-entry-of-the-configuration).

**Live data memory reads**, `READ_MISC` selector 7, work on this architecture, measured on a 650[^s283],
and the state variables read on the cable are live on all three: on a 600 its delays, its running clock
and the Off screen's mark[^s303][^s387], and on a 700 its clock[^s386]. An earlier reading that a 600 on
the cable had not loaded its configuration read five journal variables, another kind[^s110], and is not
a reason to distrust such a read[^s387].

**The battery voltage can be read over USB**, `READ_MISC` selector `0x0C` detail 1: two bytes, high byte
first, in millivolts, measured under load and so a little below what a meter shows on the cells[^s340].
The firmware implements it on the 600 and 700 images and on the 650's build[^s212][^s340b]; it has been
sent to a 600, a 650 and a 700 and each answered, two of three below a multimeter on the same cells and the 700
above one read with the cells out of the remote[^r-battery-meter]. Logitech's client offers the
reading for the Harmony One alone, so on these three models it is not a product feature[^s212b]. Detail 0
is one byte from a fixed data memory address; any other detail answers whatever the previous command left
behind, which is why `packages/usb` refuses it[^s212].

## Write standing

<!-- generated:write-rails -->
| path | open on this architecture | list |
|---|---|---|
| erase and write a configuration block | yes | `ARCHITECTURES_WITH_A_WRITE_TARGET` |
| drop the cached region descriptors, `WRITE_MISC` 0x02 | yes | `ARCHITECTURES_WITH_AN_INVALIDATE_TARGET` |
| restart, the escape's 0x02 | yes | `ARCHITECTURES_WITH_A_RESET_TARGET` |
| write a byte of data memory, `WRITE_MISC` 0x07 | no | `ARCHITECTURES_WITH_A_RAM_WRITE_TARGET` |
| append to the settings store | yes, on builds 0.2 | `ARCHITECTURES_WITH_A_SETTINGS_WRITE_TARGET`, `SETTINGS_WRITE_READ_ON` |
| ask safe mode to install the staged firmware | yes, at most 89088 bytes; from a running application on builds 2.5, 2.8, 0.5 | `ARCHITECTURES_WITH_A_REINSTALL_TARGET`, `REINSTALL_MAX_IMAGE`, `STATUS_BYTE_READ_ON_APPLICATION` |

Every row also needs `HARMONY_ENABLE_WRITES=1`, its own named door where it has one, and the unit check on the identity block. Which **unit** may be written is not in this table and cannot be: an architecture names a kind of remote, and the unit check compares the identity block read off the remote with a record of a permitted unit kept outside this repository.

Generated from `packages/usb/src/rails.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**Builds**: the configuration writer refuses a commit on a build whose cache drop and restart have not
been read: 0.2 on the 600, 0.2 and 0.4 on the 650, 2.5 and 2.8 on the 700 and 0.5 on the 665, `packages/remote/src/writeconfig.ts`[^s282][^s299].
The Harmony 665's 0.5 has both, read in its image as the 2.8 drop and the 2.5 and 2.8 restart at moved
addresses[^t-cache-drop][^t-status-byte]. So does the Harmony 650's 0.4 package, at its own addresses, which is
why the writer names it; no remote on 0.4 has been written[^t-cache-drop][^t-status-byte]. The Harmony 700's 2.5
has both as well, its drop the 0.2 builds' at its own addresses; no 700 on 2.5 has been
written[^t-cache-drop][^t-status-byte].

**What a write does here that it does not do on the Harmony One**: the cache drop arms the next erase, and
an erase at exactly `0x030000` then may update setting `0x80` in the settings store, which on both
remotes read would write nothing[^s282]. And the remote does not execute its configuration in place: a
650's first write, an erase and a write with no restart sent, left it on the bus[^s281].

## Not checked

* `bcdDevice` as the bus reports it on the 650 and 700[^unchecked].
* Learning a code on a unit, and the session on the 650's 0.4, the 665's 0.5 and the 700's 2.5, [below](#learning-a-code)[^unchecked].
* The settings read and write on the 650 and 700[^unchecked].
* The data memory, program memory and action queue members of the `0x1N` family, read and never
  sent[^unchecked].
* `WRITE_MISC` selector `0x0A` on a remote. What is measured is the screen of a Harmony 650 changing to the
  sync screen while Logitech's software writes to it, [its display](../../remotes/harmony-650/display.md#what-the-screen-shows);
  that this request on its own causes the change, and when its answer comes, are read in all six builds and not
  measured on a unit, [below](#write_misc-selector-0x0a-starts-an-entry-of-the-configuration)[^unchecked].

### `0x10` with a payload is a second command family, arch 14 only

**`GET_VERSION` is the bare `0x10`.** On the Harmony 600, 650 and 700 a nonzero length nibble turns it
into something else: the first payload byte becomes the command state when it lies in `0x10` to `0x35`
or `0xA0` to `0xC5`, and on the 700's 2.8 also `0xD0` to `0xD6`. Twenty of those states have an argument
parser and 54 an executor[^s304]. Read so far:

| request | what it does | evidence |
|---|---|---|
| `0x13 0xB2 hi lo` | read setting `lo` of the settings store, the latest record winning | [^s304] |
| `0x14 0xB3 hi lo value` | write it, appending a record to the two 1 KiB blocks from internal `0x01EC00` | [^s304] |
| `0x14 0xB1 hi lo byte` | write a byte anywhere in data memory, twelve bits of address, at parse time and unchecked | [^s304] |
| `0x13 0xB0 hi lo` | read a byte of data memory | [^s304] |
| `0x12 0xB9 byte` | write the byte to data memory `0x200` | [^s304] |
| `0x11 0xBD` | program `0xFFFE` into internal `0x01F6C0` when that word's bit 0 is set | [^s304] |
| `0x14 0x34 opcode hi lo` | push the action instruction `opcode` with operand `hi lo` onto the forty slot action queue, at parse time, through the push the configuration's own instructions take; on the 600 and 650 0.2, the 650 0.4 and the 700 2.5 and 2.8; read and never sent | [^s326] |

`hi` must be 0 for `0xB2` and `0xB3`: both store routines refuse a setting of `0xFF` or more[^s304]. A
settings read answers seven bytes, `0xF0 0x11 0xB2 0x01 0x01 0x01 value`, **measured on a Harmony 600**
with all 41 delay settings agreeing with a whole read of its store; the fourth byte is 4 for a command
that clears the firmware's flag, and `0xF0 0x0E` answers a byte outside the ranges[^s304b]. **Which settings
hold the saved delays is the firmware build's**, [the settings store](memory.md#the-settings-store): a host
reads the two tables in the shape of the build the remote's version block states, six slots a table on the
0.2 builds and eight on 0.4, 0.5 and 2.8, and refuses a build whose tables are not read, the Harmony 700's
2.5 among them[^t-store-shape]. **A settings
write answers `0xF0 0x11 0xB3 0x01 0x01 0x01 0x00` on success**, measured on a Harmony 600 with four
writes[^s305b]; a failure answers 4 in the fourth byte and the append's code in the seventh, 5 for a
setting of `0xFF` or more, 6 for no active block, 7 for a read back mismatch, and 4 for a full store only
after the firmware has copied it, then erased and formatted both blocks, and still found no room. A write
carrying the value the setting holds writes nothing and answers success, and so does a write onto the
block's last record, which the firmware follows with a copy and an erase[^s305]. It reaches a remote only
through `HarmonyRemote.writeSettings`, behind `HARMONY_ENABLE_WRITES=1` and `HARMONY_SETTINGS_WRITE=1`,
and **only into the first five slots of each of a 0.2 build's two tables**, settings `0x00` to `0x13` and
`0x18` to `0x2B`, on the 0.2 builds alone: narrower than the tables, whose sixth slots and whose other
builds' slots it refuses[^t-store-shape].

The Harmony One's handler reads no payload. **The transport's allow list passes `0x10` bare and the
settings read `0x13 0xB2`, and nothing else in the family**, because keying on the high nibble had let
`0xB3`, `0xB1` and `0xBD` through as reads[^s304]. Most of the other states are unread[^unchecked].

### `WRITE_MISC` selector `0x0A` starts an entry of the configuration

**Logitech's template for the Harmony 700 opens its write with this request**, carrying entry point 5,
start update, and waits for its acknowledgement before the next step,
[the write in order](../../usb-protocol/commands.md#logitechs-write-for-the-harmony-700-and-the-harmony-510)[^r-client-write-66-68].
On a Harmony 650 the screen changes to the sync screen while Logitech's software writes,
[its display](../../remotes/harmony-650/display.md#what-the-screen-shows); that the change comes from this
request is an inference, since this request on its own is not measured on a unit[^unchecked]. The client does
send a 650 the same request: its list of remotes gives skins 66, 69 and 71 to 75, the Harmony 600, 650, 665 and
700 alike, the one set of templates of skin 66[^r-client-remotes]. This said the client carries no template for the Harmony 600 or 650<!--superseded-->,
true of the files it holds, which are named by the skin 66 they share, and not of what it sends. Which entry points it acts on, and the two action list
instructions it queues for them, are
[the command reference](../../usb-protocol/commands.md#write_misc-selector-0x0a-is-the-restart-command).
What follows is the rest, read on every build these models run: the Harmony 600's and 650's 0.2, the
Harmony 700's 2.5 and 2.8, the Harmony 650's 0.4 and the Harmony 665's 0.5, the arm the same instructions on all
six[^r-restart-arm][^r-restart-ack].

**The first instruction starts an entry of the leading list.** `0x3F` with an operand high byte from `0xB0`
to `0xCF` is the lowest of that opcode's bands on this architecture,
[the bands](../../config-format/actions.md#what-the-bands-are), and it looks up base slot 8: it takes the
operand's low byte, the entry point, as an index into the configuration's leading list and starts that one
instruction, and an index at or past the list's count starts nothing[^r-band-b0][^s286]. So entry point 5
starts the leading list's entry 5, which in every Logitech compile read, skins 66, 71, 72 and 73, enters the
mode that draws the sync screen; the European 650 and 700, skins 74 and 69, are not read,
[the leading list](compiler.md#the-firmwares-own-wiring-on-arch-14)[^unchecked].

**The answer waits for the second instruction.** The request leaves the command state at `0x0B`, which the
main loop passes over without answering. `0x07` with operand low byte `0xF4`, the second instruction, moves
the command state from `0x0B` to `0x0C`, and state `0x0C` goes to `WRITE_MISC`'s own executor, the one state 9
goes to, which answers `0xF0 0xA0`, on all six builds[^r-restart-arm][^r-restart-ack]. So the acknowledgement
comes only after the remote's interpreter has run both instructions it queues. Whether the entry the first
one starts has run by then is not read[^unchecked].

**A remote whose configuration is not running.** If the interpreter does not run the two instructions, the
command state stays at `0x0B` and no answer comes, by the reading above. The escape's `0x01` clears the
command state and its `0x02` restarts the remote,
[the escape](../../usb-protocol/commands.md#0xe0-is-an-escape-with-a-sub-command-byte). The Harmony 650's
0.2 build has a mode of the Harmony One's USB mode's shape, with its two ways out: one clears the command
state and leaves, the other leaves only while the command state is zero[^r-usb-exit][^s99]. Which of the two a pulled cable takes
is not read, on the Harmony One either, so whether a remote left at `0x0B` stays in USB mode is not
known[^unchecked]. Whether the interpreter runs at all on a remote whose configuration failed validation is
not read, and none of this is measured on a unit[^unchecked].

**As far as read, what it changes is the command state and the mode.** The request itself writes no flash, drops
no cached region descriptor and leaves the update status byte alone; it sets the command state and queues two
instructions, the first of which, in every compile read, enters the sync screen's mode, leaving the one before through that mode's leave
handler, which on the Harmony 700 is the USB screen's,
[the leading list](compiler.md#the-firmwares-own-wiring-on-arch-14)[^r-restart-arm][^r-type-nibble]. Whether the
erase, the flash write or the cache drop consult the mode the remote is in is not read[^unchecked]; what is read
that could hold up a write is the command state left at `0x0B` without an answer, above.

**The configuration type changes nothing on any of the six builds, by one reading.** The band's
handler keeps the operand high byte's low nibble, the configuration type, and passes it to a routine that
clears a flag and tests it at once, so the branch that flag guards, which holds the state variable
seeder's call at `0x0F390` among others, is never taken from there and the type has no effect[^r-type-nibble].
The six builds hold the same routine, so it is one reading six times over and not settled by a unit[^unchecked].
The Harmony 525's platform is different on exactly this point: there a type of 2 or 3 makes the remote re-check
its configurations before it starts the entry,
[its usb page](../harmony-5xx/usb.md#write_misc-selector-0x0a-queues-an-entry-of-the-configuration).

### Learning a code

A remote learns a code by listening to the original remote through its own infrared receiver and handing the
host what it heard, as times. What follows is the session as the firmware runs it, read in the Harmony 650's 0.2
build, whose learning code is the Harmony 600's 0.2 byte for byte[^r-learn-same-600]. The Harmony 650's 0.4, the
Harmony 665's 0.5 and the Harmony 700's 2.5 are not checked, and the Harmony 700's 2.8 only as far as
[the command reference](../../usb-protocol/commands.md#learning-infrared) states it[^unchecked]. Nothing here is
measured on a unit[^unchecked].

**The receiver listens for as long as the remote is on the cable.** Entering USB mode arms the capture and
leaving it disarms it. `0x70` does not start the receiver; it opens the two report buffers, and what the receiver
hears reaches the host only while the command state is 5, the learning state. Anything heard outside a session is
dropped[^r-learn-armed].

**A session, step by step**:

1. The host sends `0x70`, bare. The remote sets command state 5, empties both report buffers, sets the report
   sequence to 0 and answers nothing[^r-learn-bracket].
2. Somebody presses a key of the original remote at the receiver. The remote sends reports of its own accord,
   each as soon as a buffer holds anything and the endpoint is free, so the host keeps reading and asks for
   nothing[^r-learn-bracket][^s98].
3. The host sends `0x80`. The remote moves to state 6, then to 7 while it answers `0xF0 0x70` once, and to 0,
   idle, once that answer has gone, with its error byte set. A buffer still filling when `0x80` arrived is never
   sent[^r-learn-bracket].

**A report** is `0x90`, then a byte whose high nibble is the sequence, from 0 and up by one per report, and whose
low nibble counts how often the remote found no free buffer, then big endian words, with the payload length in
the report's last byte: two more than twice the words. Each time no buffer is free the word in hand is lost and so
is the next one, so words are lost in pairs and the low nibble says it happened[^r-learn-report].

**The words** count a timer that runs at a quarter of the instruction clock, so at the 4 MIPS the Harmony 700's
carrier arithmetic shows, [the carrier](../../infrared/sending.md#the-carrier), a word is a number of
microseconds[^r-learn-units]. That the 0.2 build's core runs at that speed is not read in its own
image[^unchecked].

* **The first flash the receiver hears after the remote entered USB mode gives three words**, measured edge by
  edge: from its first edge to its second, one cycle of the carrier; from its first edge to its last; and how many
  edges followed the first. A flash of a single edge gives a fixed value twice and then 1[^r-learn-calibration].
* **Every later flash gives two words**: as it starts, the time since the start of the flash before it; as it
  ends, its own length from its first edge to its last[^r-learn-words].
* **A flash ends when no edge has come for a set time**: four times a byte the firmware reads at `0x01F480` when it
  starts, which is 60 microseconds where that byte reads `0xFF`. What memory that address names is not
  read[^r-learn-threshold][^unchecked].
* **A time past sixteen bits is spelt in pieces**: for every 65536 microseconds the pair `0x8000`, `0x0000` twice,
  and then the rest as one word, so the time since the flash before is the sum of the run of words with the zero
  words left out. While nothing is heard the remote spells each turn of its timer this way at once, so a quiet
  session still sends reports, about one every 65 milliseconds[^r-learn-spill].

**The three opening words come once per stay on the cable.** The flag that says they were sent is cleared only
when the remote enters USB mode. So a session opens on them only when its key press is the first infrared the
receiver hears after the cable went in; a code heard before the session, a stray press or another remote, used
them up and was dropped, and a second session in the same stay opens on a flash's two words, with no carrier
measured. Nothing a host sends in a session clears the flag[^r-learn-calibration]. Whether the restart command's
start learn entry, which Logitech's client sends first, makes the remote enter USB mode again is not
read[^unchecked].

**The ways out of a session**, as far as read:

* **`0x80`**, the ordinary end, answered once with `0xF0 0x70`[^r-learn-bracket].
* **Any other command, a read included**: the session ends at once, with no answer and the error byte set, and the
  command is not carried out[^r-learn-bracket].
* **The escape, `0xE0` and one byte, is looked at before the state is**: its `0x01` clears the command state with
  no answer, and its `0x02` and `0x03` restart the remote, [the escape](../../usb-protocol/commands.md#0xe0-is-an-escape-with-a-sub-command-byte)[^r-learn-escape].
* **Leaving USB mode**: one way out of the USB mode loop, taken when port B's bit 1 reads low, clears the command
  state first; the other, which follows the USB module's suspend bit, leaves only when the command state is 0, so a
  session left open keeps the remote in USB mode on that path. Which of the two a pulled cable takes is not
  read[^r-usb-exit][^unchecked].
* **No timer of the remote's own ends a session.** Outside the command layer only the start and the leaving of USB
  mode clear the command state; a write to it through an indirect address is not ruled out by that
  search[^r-learn-escape][^unchecked].
* **A `0x80` after the session has ended** is not a command of the idle state, so it is dropped with no answer, and
  a host waiting for `0xF0 0x70` waits in vain[^r-learn-bracket].

**What a session writes is data memory alone**: the command state, the two buffers and their toggle, the
sequence and the error byte. Nothing in it writes flash or the settings store, and nothing in it draws on the
screen, as far as read[^r-learn-writes]. What the error byte changes later is not read[^unchecked].

**What a host must never send in a session** is anything but `0x80`, which ends the session with no answer and
loses the command; and it must keep reading, or the buffers fill and words are lost in pairs[^r-learn-bracket][^r-learn-report].

**Logitech's client**, [as it drives a session](../../usb-protocol/commands.md#a-learn-session-as-myharmony-drives-it),
reads the words the same way with two differences from the firmware's own measure: it takes the first flash as its
last edge less its second, one carrier cycle shorter than every later flash is measured, and it takes the flash
before off every word that starts one, so across the pieces of a long pause it takes it off more than
once[^r-client-learn-66][^r-learn-spill].

[^s281]: Measured on a unit. [Section 281](../../../docs/findings.md#s281)
[^s295]: Measured on a unit. [Section 295](../../../docs/findings.md#s295)
[^s302]: Measured on a unit. [Section 302](../../../docs/findings.md#s302)
[^s392]: Read in the firmware. [Section 392](../../../docs/findings.md#s392)
[^unchecked]: Not checked.
[^s57]: Read in the firmware. [Section 57](../../../docs/findings.md#s57)
[^s87]: Read in the firmware. [Section 87](../../../docs/findings.md#s87)
[^s304]: Read in the firmware. [Section 304](../../../docs/findings.md#s304)
[^s305]: Read in the firmware. [Section 305](../../../docs/findings.md#s305)
[^s283]: Measured on a unit. [Section 283](../../../docs/findings.md#s283)
[^s303]: Measured on a unit. [Section 303](../../../docs/findings.md#s303)
[^s387]: Measured on a unit. [Section 387](../../../docs/findings.md#s387)
[^s386]: Measured on a unit. [Section 386](../../../docs/findings.md#s386)
[^s110]: Measured on a unit. [Section 110](../../../docs/findings.md#s110)
[^r-battery-meter]: Measured on a unit. `READ_MISC` selector `0x0C` detail 1 against a multimeter on the same cells, one read each: the Harmony 600 2635 mV against 2.69 V, the Harmony 650 2860 mV against 2.92 V, and the Harmony 700 2682 mV on two reads against 2.55 V measured with the cells out of the remote. The first two read 55 and 60 mV below the meter, as a reading under load would; the 700 read 132 mV above, from a meter reading taken in other conditions, and the difference was not looked into.
[^s340]: Measured on a unit. [Section 340](../../../docs/findings.md#s340)
[^s212]: Read in the firmware. [Section 212](../../../docs/findings.md#s212)
[^s340b]: Read in the firmware. [Section 340](../../../docs/findings.md#s340)
[^s212b]: Stated by Logitech, in their client. [Section 212](../../../docs/findings.md#s212)
[^s282]: Read in the firmware. [Section 282](../../../docs/findings.md#s282)
[^s299]: Read in the firmware. [Section 299](../../../docs/findings.md#s299)
[^s326]: Read in the firmware. [Section 326](../../../docs/findings.md#s326)
[^s304b]: Measured on a unit. [Section 304](../../../docs/findings.md#s304)
[^s305b]: Measured on a unit. [Section 305](../../../docs/findings.md#s305)
[^s286]: Read in the firmware. [Section 286](../../../docs/findings.md#s286)
[^r-band-b0]: Read in the firmware. The Harmony 650's 0.2 build: the `0x3F` ladder sends an operand high byte below `0xD0`, tested at `0x0EDC8`, to its lowest band at `0x0EE36`, which takes one from `0xB0`, stores its low nibble and the operand's low byte, and calls `0x0F35C`, which starts that entry through the base slot 8 lookup at `0x0F32C`, bounded by the list's count. The same band and callee are at `0x0EE36` and `0x0F35C` on the Harmony 600's 0.2, `0x0EE48` and `0x0F36E` on the Harmony 700's 2.5, `0x0F226` and `0x0F7A0` on the Harmony 650's 0.4, `0x0F43C` and `0x0F9B6` on the Harmony 665's 0.5 and `0x0F238` and `0x0F7B2` on the Harmony 700's 2.8, each callee reaching its lookup, `0x0F32C`, `0x0F33E`, `0x0F770`, `0x0F986` and `0x0F782`.
[^r-restart-arm]: Read in the firmware. The Harmony 650's 0.2 build: `WRITE_MISC`'s parse at `0x0C2CE` sets command state 9, and selector `0x0A`'s arm at `0x0C3AC`, for the five entry points it acts on, sets the command state at `0x1C1` to `0x0B` and queues the two instructions through `0x0E650`. The arm is the same instructions at `0x0C3AC` on the Harmony 600's 0.2 and the Harmony 700's 2.5, state `0x1C1`, and at `0x0C448` on the Harmony 650's 0.4, the Harmony 665's 0.5 and the Harmony 700's 2.8, state `0xEC9`.
[^r-restart-ack]: Read in the firmware. The Harmony 650's 0.2 build: the main loop sends states 2 and `0x0B` to a bare return at `0x0D170`, its state chain from `0x0C684` sends state `0x0C` to state 9's executor at `0x0CAB0`, which answers `0xF0 0xA0`, and the `0x07` ladder's arm for low byte `0xF4` at `0x0F2E2` calls `0x0D268`, which moves state `0x0B` to `0x0C`; on the Harmony 700's 2.8 that arm is at `0x0F738` and calls `0x0D404`, the same move, the main loop sends states 2 and `0x0B` to a bare return at `0x0D30C`, and its state chain from `0x0C720` sends states 9 and `0x0C` to `0x0CB6E`, which sends `0xF0` and `0xA0`. On every build the state chain sends 9 and `0x0C` to the one executor that answers `0xF0` then `0xA0`, and exactly one routine moves `0x0B` to `0x0C`, called after a comparison with `0xF4`: the chain from `0x0C682` (`0x0C71E` on the 0.4, 0.5 and 2.8 builds), the executor at `0x0CAB0` on the 600's and 650's 0.2, `0x0CAB2` on the 700's 2.5, `0x0CB6C` on the 650's 0.4 and 665's 0.5 and `0x0CB6E` on the 700's 2.8, and the move at `0x0D268`, `0x0D27A`, `0x0D3F2`, `0x0D3F2` and `0x0D404` in the same order, the 600's 0.2 with the 650's.
[^r-usb-exit]: Read in the firmware. The Harmony 650's 0.2 build: the top level mode loop dispatches on `0x740` at `0x150DA`, and its mode 1, from `0x150EC`, has the shape of the Harmony One's USB mode: it tests a port pin, a flag and the USB module's suspend bit, and one branch calls `0x0BC22`, which clears the command state at `0x1C1`, then leaves at `0x15152`, while the other, at `0x1515A`, leaves only when `0x1C1` is zero and otherwise goes round again.
[^s99]: Read in the firmware. [Section 99](../../../docs/findings.md#s99)
[^r-client-remotes]: Stated by Logitech, in their client. MyHarmony's driver configuration resource, its list of remotes: the entry of model 66 on product id `0xC122` names skins 66, 69, 71, 72, 73, 74 and 75 and one set of templates, identifying, connectivity, firmware upgrade, learning and user configuration.
[^r-client-write-66-68]: Stated by Logitech, in their client. MyHarmony's driver resources, the user configuration template of skin 66, model 66 and architecture 14: each step a command builder with the bytes it sends and the one acknowledgement packet it checks, the start update request answered by a packet whose second byte is `0xA0`.
[^r-type-nibble]: Read in the firmware. The Harmony 650's 0.2 build: `0x0F35C` clears `0xD36` and, after an empty switch on the stored type, tests it and branches to `0x0F3CA` when it is zero, which by this reading is always; the skipped instructions from `0x0F374` take three bytes off the action queue and call `0x16024`, `0x11CFC`, `0x0E4D4` and `0x14778`, and no jump or call lands inside them. The band's callee on the other five builds, at the addresses of the base slot 8 footnote, opens with the same clear, the same empty switch and the same test and branch.
[^t-harmony-665]: Measured on a unit. [The test](../../../tests/harmony_600_650_700/test_harmony_665.py)
[^t-cache-drop]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_harmony_700_cache_drop.py)
[^t-status-byte]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_harmony_700_status_byte.py)
[^t-store-shape]: Read in the firmware. [The test](../../../packages/usb/test/transport/settings.test.ts)
[^s98]: Read in the firmware. [Section 98](../../../docs/findings.md#s98)
[^r-learn-same-600]: Read in the firmware. The Harmony 650's 0.2 build against the Harmony 600's 0.2, compared byte for byte over the capture code from `0x09010` to `0x094A4`, the command layer from `0x0BC00` to `0x0D2A0`, the USB mode loop from `0x150DA` to `0x15170`, the report arm from `0x154DC` to `0x15600` and the USB service from `0x15740` to `0x15910`: no byte differs.
[^r-learn-armed]: Read in the firmware. The Harmony 650's 0.2 build: the top level mode loop's mode 1 calls `0x090EC` once as it enters, which clears the capture's state and its flags and enables `CCP2` as a capture through `0x0904C`, then runs the capture's step at `0x09108` on every pass, and `0x09266` disables the capture as it leaves at `0x15164`. The one routine that appends a word to a report buffer, `0x0926E`, returns at once unless the command state at `0x1C1` is 5.
[^r-learn-bracket]: Read in the firmware. The Harmony 650's 0.2 build: the command entry at `0x0BC74` takes the escape first, at `0x0BCC2`, and then gates on the command state at `0x0BD16`, sending state 5 to the chain at `0x0C538`, which accepts `0x80` alone and sets state 6, and every state but 0, 2 and 5 to `0x0C552`, which clears the state and sets the error byte `0x1CD` for any command not recognised, and clears the sequence `0x1CC` on every command. `0x70`'s handler at `0x0C21C` sets state 5, clears `0x600`, `0x601`, `0x642` and `0x643` and sets the toggle `0x684`. The USB service at `0x15794` hands the endpoint a report buffer through `0x154DC` while the state is 5 and otherwise runs the executor chain from `0x0C65C`, whose states 6 and 7 go to `0x0CA62`, which sets 7 and answers `0xF0 0x70`; once that answer is taken the routine at `0x0D1E8` clears the state and sets the error byte for state 7. `0x154DC` hands over only a buffer whose status is 1, one being filled, and runs only in state 5.
[^r-learn-report]: Read in the firmware. The Harmony 650's 0.2 build: the append at `0x0926E` opens a buffer with status 1, `0x90` and the sequence from `0x1CC`, which it then advances by `0x10`, appends each word high byte first and keeps the payload length at `+1`, closing a buffer at `0x3D`; finding neither buffer free, at `0x093E8`, it sets `0x0C3`, so that the next word is dropped too at `0x0927A`, and adds one to the low nibble of `0x1CC` unless it is already 15. The arm at `0x1552E` zero fills the report past the payload and puts the length in its last byte.
[^r-learn-units]: Read in the firmware. The Harmony 650's 0.2 build: the start up at `0x1A024` writes `0xEC` to `T3CON` and then sets bit 3 and clears bit 6, leaving `0xAC`: Timer3 on the instruction clock with a prescale of four, and the capture and compare clock source bits naming Timer3 for `CCP2`; the capture code at `0x09086` and `0x0946E` subtracts the capture register from `TMR3` directly, and a timer overflow is spelt as two words of `0x8000`, 65536 counts.
[^r-learn-calibration]: Read in the firmware. The Harmony 650's 0.2 build: the capture interrupt at `0x09400` takes the first edge of a flash into `0x0C7`, and while `0x0C6` is clear it polls the capture flag itself, counting edges in `0x0BE` and keeping the first edge after the first in `0x0C9`; at the flash's end, `0x091C2`, it pushes `0x0C9` less `0x0C7`, the capture register less `0x0C7`, and the count, or `0x0CB` twice and 1 where the count is zero, and sets `0x0C6`. `0x0C6` is cleared at one place, `0x090F4`, in the routine mode 1 calls as it enters.
[^r-learn-words]: Read in the firmware. The Harmony 650's 0.2 build: once `0x0C6` is set, a flash's first edge sets `0x0C4` and the step at `0x09108` adds its capture to the 24 bit count `0x0C0` to `0x0C2`, which the end of the flash before set to minus that flash's first edge through the multiply at `0x19960`, and pushes its low sixteen bits; at the flash's end, `0x09242`, it pushes `0x0C0` and `0x0C1` plus the capture register, the last edge less the first.
[^r-learn-threshold]: Read in the firmware. The Harmony 650's 0.2 build: the start up calls `0x090C2`, which reads a byte at `0x01F480` through `0x1945A`, takes 15 where it reads `0xFF`, and stores four times it in `0x0CB`; the end of a flash is the time since the last edge passing `0x0CB`, compared at `0x0905E` and in the interrupt at `0x09486`.
[^r-learn-spill]: Read in the firmware. The Harmony 650's 0.2 build: a timer overflow adds one to `0x0C2`, and at `0x09010` and `0x09138` each count above zero is pushed as `0x8000`, `0x0000`, `0x8000`, `0x0000` before the low sixteen bits; `0x09010` runs on every pass while no flash is under way.
[^r-learn-escape]: Read in the firmware. The Harmony 650's 0.2 build: the escape's chain at `0x0BCD6`, before the state gate, clears the command state for `0x01` at `0x0BCEC` and sets the restart flag `0x1FF` for `0x02` and `0x03` at `0x0BCFC`. Every direct write to `0x1C1` lies in the command layer from `0x0BC22` to `0x0D272`, and `0x0BC22`, which clears it, is called from the start at `0x14E64` and from mode 1's way out at `0x15152`.
[^r-learn-writes]: Read in the firmware. The Harmony 650's 0.2 build: `0x70`'s handler, the `0x80` chain, the executor at `0x0CA62` and the capture code from `0x09010` to `0x094A4` call no routine but the append, the arm, the response builder, the multiply at `0x19960` and, at start, the byte read at `0x1945A`; none of them writes program memory or the external flash.
[^r-client-learn-66]: Stated by Logitech, in their client. MyHarmony's driver: the learn template of skin 66, `0x70` waiting for two reports and `0x80` reading until `0xF0 0x70`, each wrapped in the restart command's start and stop learn entry points; and its teach parser, which takes the first three words of the first report as a first period, a span and an edge count, the carrier period being the span less the first period over the count less one and the first flash the span less the first period, and which takes the flash before off every later word that opens a flash.
