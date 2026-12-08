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

**The first report after the USB layer starts goes unanswered**, and on the 600's and 650's 0.2, the 650's 0.4, the
665's 0.5 and the 700's 2.8 the layer starts as the remote starts up and again after a stay on a host has ended, by a path two
flags gate whose meaning is not read; asking again is answered,
[the transport page](../../usb-protocol/transport.md#the-first-report-after-the-usb-layer-starts)[^t-first-report].
The 700's 2.5 is not read for it[^unchecked].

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

**The reading is the number the remote judges itself by**, on the builds read, 0.2, 0.4, 0.5 and 2.8: the battery
level the configuration's Low Battery screens follow comes out of the same routine, so a reading can be set against
the thresholds directly, Low Battery at or below 2200 mV on the 600, 650 and 665 and 2475 mV on the 700 on 2.8, and
the firmware's own cut off below that, [the battery](firmware.md#the-battery)[^t-battery]. The 700's 2.5 is not
read[^unchecked]. Logitech's client checks no battery level
before a sync[^r-client-battery].

## Write standing

<!-- generated:write-rails -->
| path | open on this architecture | list |
|---|---|---|
| erase and write a configuration block | yes | `ARCHITECTURES_WITH_A_WRITE_TARGET` |
| drop the cached region descriptors, `WRITE_MISC` 0x02 | yes | `ARCHITECTURES_WITH_AN_INVALIDATE_TARGET` |
| restart, the escape's 0x02 | yes | `ARCHITECTURES_WITH_A_RESET_TARGET` |
| write a byte of data memory, `WRITE_MISC` 0x07 | no | `ARCHITECTURES_WITH_A_RAM_WRITE_TARGET` |
| append to the settings store | yes, on builds 0.2, 0.4, 0.5, 2.8 | `ARCHITECTURES_WITH_A_SETTINGS_WRITE_TARGET`, `SETTINGS_WRITE_READ_ON` |
| open a learn session, `0x70` and `0x80` | yes, on builds 0.2, 2.5, 2.8, 0.5, 0.4 | `ARCHITECTURES_WITH_A_LEARN_TARGET`, `LEARN_READ_ON` |
| ask safe mode to install the staged firmware | yes, at most 89088 bytes; from a running application on builds 2.5, 2.8, 0.5 | `ARCHITECTURES_WITH_A_REINSTALL_TARGET`, `INSTALL_COPY_LIMIT`, `STATUS_BYTE_READ_ON_APPLICATION` |

Every row also needs `HARMONY_ENABLE_WRITES=1`, its own named door where it has one, and the unit check on the identity block. Which **unit** may be written is not in this table and cannot be: an architecture names a kind of remote, and the unit check compares the identity block read off the remote with a record of a permitted unit kept outside this repository.

Generated from `packages/usb/src/rails.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**Builds**: the configuration writer refuses a commit on a build whose cache drop and restart have not
been read: 0.2 on the 600, 0.2 and 0.4 on the 650, 2.5 and 2.8 on the 700 and 0.5 on the 665, `packages/remote/src/writeconfig.ts`[^s282][^s299].
The Harmony 665's 0.5 has both, read in its image as the 2.8 drop and the 2.5 and 2.8 restart at moved
addresses[^t-cache-drop][^t-status-byte]. So does the Harmony 650's 0.4 package, at its own addresses, which is
why the writer names it; a Harmony 650 on 0.4 has been written, each erase measured on both sides to stay inside
its block[^t-cache-drop][^t-status-byte][^t-install-650]. This said no remote on 0.4 had been written<!--superseded-->
until one was. The Harmony 700's 2.5
has both as well, its drop the 0.2 builds' at its own addresses; no 700 on 2.5 has been
written[^t-cache-drop][^t-status-byte].

**What a write does here that it does not do on the Harmony One**: the cache drop arms the next erase, and
an erase at exactly `0x030000` then may update setting `0x80` in the settings store, which on both
remotes read would write nothing[^s282]. And the remote does not execute its configuration in place: a
650's first write, an erase and a write with no restart sent, left it on the bus[^s281].

## Not checked

* `bcdDevice` as the bus reports it on the 650 and 700[^unchecked].
* Learning a code on a unit on the Harmony 700's 2.5, the one build the rail names that no learn has run on,
  [below](#learning-a-code)[^unchecked]. This listed the Harmony 650's 0.4 too<!--superseded--> until a 650 on 0.4
  learned a code[^t-install-650].
* The settings write sent to a 650 or a 665: read in their builds' firmware and not sent to either, since neither
  held a saved delay to clear. The settings read was sent to a Harmony 650 on 0.4 and a Harmony 665 on 0.5, each store
  holding no delay[^t-install-650][^t-install-runs]; both were sent to a Harmony 600 on 0.2, where two saved
  delays were cleared, and to a Harmony 700 on 2.8, where one was, each store read back as
  predicted[^t-install-runs][^r-700-settings-clear][^unchecked]. This listed the settings read as not sent to a
  650 or a 665<!--superseded--> until it was.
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
| `0x14 0xB3 hi lo value` | write it, appending a record to the two 1 KiB blocks from internal `0x01EC00` | [^s304], [^t-arch14-write] |
| `0x14 0xB1 hi lo byte` | write a byte anywhere in data memory, twelve bits of address, at parse time and unchecked | [^s304] |
| `0x13 0xB0 hi lo` | read a byte of data memory | [^s304] |
| `0x12 0xB9 byte` | write the byte to data memory `0x200` | [^s304] |
| `0x11 0xBD` | program `0xFFFE` into internal `0x01F6C0` when that word's bit 0 is set | [^s304] |
| `0x14 0x34 opcode hi lo` | push the action instruction `opcode` with operand `hi lo` onto the forty slot action queue, at parse time, through the push the configuration's own instructions take; on the 600 and 650 0.2, the 650 0.4 and the 700 2.5 and 2.8; read and never sent | [^s326] |

**The settings write is the same on every build read but the Harmony 700's 2.5.** On the Harmony 650's 0.4, the
Harmony 665's 0.5 and the Harmony 700's 2.8 the version handler, the switch that parses the request, the executor,
the reply and the store's whole manager, from the append through the copy, the erase and the format to the keyed save
and the purge, are the 0.2 builds' instructions with only data addresses and call targets moved. Two things differ,
and neither touches a write: the gate takes a third range of command states, and the table picker loads the bounds
of eight slots a table where 0.2 loads six. On each of those builds one instruction compares the command state with
`0xB3`, and the store's write has the same nine callers, so no flag, restart or second store hangs off the
path[^t-arch14-write]. The 2.5 build's command layer is not read for it[^unchecked].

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
and **only into the delay slots the rail names for the remote's build**: the first five of each of a 0.2
build's two tables, settings `0x00` to `0x13` and `0x18` to `0x2B`, and all eight of each of a 0.4, 0.5 or
2.8 build's, `0x00` to `0x3F`, on those four builds alone. A 0.2 build's sixth slots, a setting past a
build's tables and every other build, the Harmony 700's 2.5 among them, it refuses[^t-store-shape][^t-arch14-write].

The Harmony One's handler reads no payload. **The transport's allow list passes `0x10` bare and the
settings read `0x13 0xB2`, and nothing else in the family**, because keying on the high nibble had let
`0xB3`, `0xB1` and `0xBD` through as reads[^s304]. Most of the other states are unread[^unchecked].

### `WRITE_MISC` selector `0x0A` starts an entry of the configuration

**Logitech's template for the Harmony 700 opens its write with this request**, carrying entry point 5,
start update, and waits for its acknowledgement before the next step,
[the write in order](../../usb-protocol/commands.md#logitechs-write-for-the-harmony-700-and-the-harmony-510)[^r-client-write-66-68].
Logitech's firmware template for the same remotes opens each region's write with entry point 9, start upgrade,
[below](#logitechs-firmware-install-in-order)[^r-client-firmware-66].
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
[the escape](../../usb-protocol/commands.md#0xe0-is-an-escape-with-a-sub-command-byte). **The interpreter runs
in the remote's main loop alone**, on the Harmony 650's 0.2 build. Of the loops the main loop hands over to, the
one the remote stays in while it answers the host is a learn session's, entered only while the command state is
5, [learning a code](#learning-a-code); so a remote left at `0x0B` stays in the main loop, its configuration
running[^t-learn]. This said that build has a mode of the Harmony One's USB mode's shape[^s99], whose way out a remote
left at `0x0B` might never take<!--superseded-->, until that mode was read to be the learn session's. The 0.4, 0.5,
2.5 and 2.8 builds are not checked for it[^unchecked]. Whether the interpreter runs at all on a remote whose
configuration failed validation is not read, and none of this is measured on a unit[^unchecked].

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

### Logitech's firmware install, in order

**Logitech's client installs a firmware package one region at a time, and sends each region the whole of skin
66's firmware template**, the one template the Harmony 600, 650, 665 and 700 share; which regions a package
holds, and the one check the client makes against the remote, are
[the firmware page](firmware.md#how-logitechs-client-installs-a-package)[^r-client-firmware-66]. For one region,
each request waiting for the answer the template checks:

| step | request | answer checked |
|---|---|---|
| 1, reset the USB side | the escape's `0x01`, `E0 01` | none |
| 2, start upgrade | `WRITE_MISC` selector `0x0A`, entry point 9, `A3 0A 09` | `F0 A0` |
| 3, status byte to 0 | `WRITE_MISC` selector 6, `A3 06 00 00`; then `B2 06 00` | `F0 A0`; `C2 06 00` |
| 4, erase | `ERASE_FLASH` per 64 KiB block, from the block holding the region's address while below its address plus the region's length | a first byte of high nibble `F`, then `D0` |
| 5, write | per chunk of 400 data packets, the last chunk the rest: `WRITE_FLASH` with the address and the chunk's size, the data packets, the done packet `F1 30` | a first byte of high nibble `F`, then `30` |
| 6, status byte to 2 | `A3 06 00 02`; then `B2 06 00` | `F0 A0`; `C2 06 02` |
| 7, restart, only for a region marked for one | the escape's `0x02`, `E0 02`, then up to 30 seconds for the remote to leave the bus, after which it is identified again | none |

So a package of the two regions Logitech's packages hold goes out as steps 1 to 6 for region 3 at
`0x020000`, one block erased, and then steps 1 to 7 for region 2 at `0x000000`, two blocks erased for the 0.4
and 2.8 applications, 75392 and 76672 bytes, [the builds](firmware.md#builds)[^r-client-firmware-66][^s30][^s297]. **What it leaves out**: there is no cache drop
and no read back of the flash written, and nothing reaches the user configuration at `0x030000`, which the
template names and neither package read writes[^r-client-firmware-66]. With 63 byte packets a chunk is
25200 bytes, eight times the 3150 this library's configuration writer sends; the remote's buffer holds one
packet either way,
[the data path](../../usb-protocol/commands.md#write_flashs-data-path)[^r-client-firmware-66][^s175].

**What the remote makes of steps 1 and 2.** In the application the escape's `0x01` clears the command state
and is not a reset, and entry point 9 starts the leading list's entry 9, which in every compile read enters a
blank screen, [the leading list](compiler.md#the-firmwares-own-wiring-on-arch-14)[^r-learn-escape][^r-band-b0][^s286].
In the Harmony 700's 2.3 safe mode image selector `0x0A` starts nothing,
[the firmware page](firmware.md#how-logitechs-client-installs-a-package), and so it does in the 600's and 650's
0.2 and the 665's 0.5; in all four the escape's `0x01` clears the command state and `0x02` and `0x03` restart,
[safe mode](firmware.md#what-safe-mode-answers-on-usb)[^t-status-byte]. This said the 600's, 650's and 665's
safe mode images, and the escape in any of them, were not read<!--superseded--> until they were.

**This library's install leaves out steps 1 and 2 and keeps the rest**: the status byte to 0, the erase, the write
with a read back of the region and of the blocks on either side, the status byte to 2 with its read back, and the
restart. Step 1 clears a command state that a remote answering every request is not left in, and step 2 runs
whatever the running configuration holds at its leading list's entry 9, a blank screen in Logitech's compiles and
whatever a configuration of another origin put there; in safe mode, where an install most often starts, step 2
starts nothing at all. An install without either went through on a Harmony 600 and 650 from safe mode and on a
Harmony 665 and 700 from their application, each read back out of the processor
afterwards[^r-install-without-start][^t-install-runs].

### Learning a code

A remote learns a code by listening to the original remote through its own infrared receiver and handing the
host what it heard, as times. What follows is the session as the firmware runs it, read in the Harmony 650's 0.2
build, whose learning code is the Harmony 600's 0.2 byte for byte[^r-learn-same-600]. **The Harmony 650's 0.4, the
Harmony 665's 0.5 and the Harmony 700's 2.5 and 2.8 run the same session**: the same instructions with their data
moved, [below](#the-same-session-on-every-build-read)[^t-learn]. What was measured on a unit says so in its footnote,
and every measurement in this section is the Harmony 650's on 0.2; a learn on the 600, the 665 and the 700 is each
model's features page.

**The receiver listens only while a session is open.** `0x70` sets the command state to 5, the learning state,
and the remote's main loop, seeing it, hands over to a loop of the session's own. That loop drives a port pin low,
waits a hundred rounds of a timed wait, then arms the capture, and from then on runs the capture and serves the host;
the configuration's interpreter does not run in it. It disarms the capture and lets the pin go as it leaves, which
it does once the command state is 0 again, or at once by the ways out below[^t-learn]. What the pin drives and how
long a round of the wait lasts are not read[^unchecked]. On a Harmony 650 on 0.2 no session's first report came
sooner than 1.17 seconds after `0x70` was written, in twelve learns[^r-650-learn-first]. Anything heard outside a
session is dropped[^r-learn-armed].
This said the receiver listens for as long as the remote is on the cable<!--superseded-->, armed as USB mode is
entered, until the loop that arms it was read to be entered on the learning state.

**A session, step by step**:

1. The host sends `0x70`, bare. The remote sets command state 5, empties both report buffers, sets the report
   sequence to 0 and answers nothing[^t-learn].
2. Somebody presses a key of the original remote at the receiver. The remote sends reports of its own accord,
   each as soon as a buffer holds anything and the endpoint is free, so the host keeps reading and asks for
   nothing[^t-learn][^s98].
3. The host sends `0x80`. The remote moves to state 6, then to 7 while it answers `0xF0 0x70` once, and to 0,
   idle, once that answer has gone, with its error byte set. A buffer still filling when `0x80` arrived is never
   sent[^t-learn].

**A report** is `0x90`, then a byte whose high nibble is the sequence, from 0 and up by one per report, and whose
low nibble counts how often the remote found no free buffer, then big endian words, with the payload length in
the report's last byte: two more than twice the words. Each time no buffer is free the word in hand is lost and so
is the next one, so words are lost in pairs and the low nibble says it happened[^t-learn].

**The words** count a timer that runs at a quarter of the instruction clock, so at the 4 MIPS the Harmony 700's
carrier arithmetic shows, [the carrier](../../infrared/sending.md#the-carrier), a word is a number of
microseconds[^t-learn]. That the 0.2 build's core runs at that speed is not read in its own image; measured on a
Harmony 650 on 0.2, the words of an LG code came back in microseconds, its opening flash 8990 and the flash after a
bit 565, where the code states 9000 and 560[^r-650-learn].

* **The first flash the receiver hears after the session opened gives three words**, measured edge by
  edge: from its first edge to its second, read as one cycle of the carrier; from its first edge to its last; and
  how many edges followed the first. **Measured, the first word is shorter than a cycle and not steady**: a Harmony
  650 on 0.2 reported 9, 13 or 14 where the flash's span over its edges gives 26.2 at 38 kHz, in five
  learns[^r-650-learn]. A flash of a single edge gives a fixed value twice and then 1[^t-learn].
* **Every later flash gives two words**: as it starts, the time since the start of the flash before it; as it
  ends, its own length from its first edge to its last[^t-learn].
* **A flash ends when no edge has come for a set time**: four times a byte the firmware reads at `0x01F480` when it
  starts, which is 60 microseconds where that byte reads `0xFF`. What memory that address names is not
  read[^t-learn][^unchecked].
* **A time past sixteen bits is spelt in pieces**: for every 65536 microseconds the pair `0x8000`, `0x0000` twice,
  and then the rest as one word, so the time since the flash before is the sum of the run of words with the zero
  words left out. While nothing is heard after a flash the remote spells each turn of its timer this way at once,
  so the quiet after a code still sends reports, about one every 65 milliseconds[^t-learn]. Before the first flash
  nothing comes: on a Harmony 650 on 0.2 every session's first report opened on the three words, however long the
  press took[^r-650-learn-first].

**The three opening words come at the start of every session**, measured and read. The flag saying they were sent
is cleared as the session's own loop is entered, which every session does[^t-learn]. The reading had taken that loop
for USB mode, entered once per stay on the cable, and so predicted that a second session in one stay would open on a
flash's two words<!--superseded-->. A Harmony 650 on 0.2 refuted it: two sessions in one stay, the remote not taken
off the cable between them, each opened on the three words, and the second learned an LG code
whole[^r-650-learn-twice]. The flag's reading was right and the loop's was wrong.

**Logitech's client brackets a session with the restart command**: entry point 7, start learn, before `0x70`,
and entry point 8, stop learn, after the stop has been answered, each waiting for `0xF0 0xA0`,
[the restart command](#write_misc-selector-0x0a-starts-an-entry-of-the-configuration)[^r-client-learn-66]. Both are
among the five entry points the arm acts on, and each starts an entry of the configuration's leading list, which in
Logitech's compiles of skins 66, 71, 72 and 73 and in this project's builds holds at 7 the entry into the "Ready to
learn" screen and at 8 a call of the list that enters "Command Received" and starts the timer that returns to "USB
Connected" three seconds later, [the leading list](compiler.md#the-firmwares-own-wiring-on-arch-14)[^t-learn]. On
the Harmony 600 and 650, leaving "USB Connected" and coming back to it run its leave and enter handlers, which write
its three key exit's variable 0 and 1, [its lists](compiler.md#the-firmwares-own-screens-built-whole)[^s357].

* **Neither touches the session, as far as read.** Start learn is served in the main loop, where the interpreter
  runs. Nothing on its path writes the top level mode, which only the main loop writes; the command state, but for
  the arm's own `0x0B` and the answer's return to 0; the restart flag, which only the escape sets; or the flag of the
  opening words, which only the session's loop clears as it is entered. The capture is armed and disarmed by that
  loop alone, and its pin is driven elsewhere only by a `READ_MISC` path and an averaging analogue read. So start learn
  does not prepare the receiver: `0x70` does, after its wait[^t-learn].
* **Stop learn goes after `0xF0 0x70` has been read, and not before.** Sent while the session's loop still runs, its
  arm would leave the command state at `0x0B` in a loop where the interpreter never runs and which leaves only at 0,
  so no answer would come and the remote would stay there until the cable or the escape's `0x01` cleared it. The
  remote clears the command state in the call that hands the endpoint `0xF0 0x70`, and the loop tests it as that call
  returns, where a host's next request comes a USB frame after the answer at the soonest[^t-learn].
* **Read in the Harmony 650's 0.2 build.** The Harmony 600's 0.2 holds the same bytes over every routine named here
  but three call targets in a neighbour of the queue that the path does not take; on the 0.4, 0.5, 2.5 and 2.8 builds the
  session's loop, which never runs the interpreter and leaves only at state 0, and the routine that clears the state
  after an answer are the same instructions, [below](#the-same-session-on-every-build-read)[^t-learn]; the path from
  the arm through the interpreter to the leading list is not followed on them beyond the arm, which is the same on all
  six[^r-restart-arm][^unchecked].

**The ways out of a session**, as far as read:

* **`0x80`**, the ordinary end, answered once with `0xF0 0x70`[^t-learn].
* **Any other command, a read included**: the session ends at once, with no answer and the error byte set, and the
  command is not carried out[^t-learn].
* **The escape, `0xE0` and one byte, is looked at before the state is**: its `0x01` clears the command state with
  no answer, and its `0x02` and `0x03` restart the remote, [the escape](../../usb-protocol/commands.md#0xe0-is-an-escape-with-a-sub-command-byte)[^r-learn-escape].
* **Leaving the session's loop**: when port B's bit 1 reads low, or the USB module is suspended while a flag is
  set, the loop clears the command state and leaves; otherwise it leaves only once the command state is 0, so a
  session left open keeps the remote in it. Which of these a pulled cable takes is not
  read[^r-usb-exit][^unchecked].
* **No timer of the remote's own ends a session.** Outside the command layer only the start and the session loop's
  ways out on port B or a suspend clear the command state; a write to it through an indirect address is not ruled out by that
  search[^r-learn-escape][^unchecked].
* **A `0x80` after the session has ended** is not a command of the idle state, so it is dropped with no answer, and
  a host waiting for `0xF0 0x70` waits in vain[^t-learn].

**What a session writes is data memory alone**, and the port pin its loop drives: the command state, the two
buffers and their toggle, the sequence and the error byte. Nothing in it writes flash or the settings store, and nothing in it draws on the
screen, as far as read[^r-learn-writes]. What the error byte changes later is not read[^unchecked].

**What a host must never send in a session** is anything but `0x80`, which ends the session with no answer and
loses the command; and it must keep reading, or the buffers fill and words are lost in pairs[^t-learn].

#### The same session on every build read

**The session is one program on every build read**, located in each by the shape of its instructions and walked beside
the 0.2 build's, every data address paired one to one: the capture sits at the same addresses on every build, from
`0x09010` to `0x094A4`, and the rest has moved with the build. The session's loop, the hundred rounds of its wait, the
threshold's address, the capture timer's setting, the report and the stop's answer are the same; on the 2.5 and 2.8
builds the routine that hands a report to the endpoint clears the bytes past the payload in another order and sends
the same 64 bytes[^t-learn].

| build | `0x70`'s handler | state 5 chain | stop's executor | session's loop | report arm | command state |
|---|---|---|---|---|---|---|
| 600 and 650 0.2 | `0x0C21C` | `0x0C538` | `0x0CA62` | `0x150EC` | `0x154DC` | `0x1C1` |
| 700 2.5 | `0x0C21C` | `0x0C538` | `0x0CA64` | `0x153EE` | `0x157DE` | `0x1C1` |
| 700 2.8 | `0x0C2B2` | `0x0C5D4` | `0x0CB20` | `0x1638C` | `0x16E56` | `0xEC9` |
| 650 0.4 and 665 0.5 | `0x0C2B2` | `0x0C5D4` | `0x0CB1E` | `0x1613A` | `0x16C04` | `0xEC9` |

**Logitech's client**, [as it drives a session](../../usb-protocol/commands.md#a-learn-session-as-myharmony-drives-it),
reads the words the same way with two differences from the firmware's own measure: it takes the first flash as its
last edge less its second, one carrier cycle shorter than every later flash is measured, and it takes the flash
before off every word that starts one, so across the pieces of a long pause it takes it off more than
once[^r-client-learn-66][^t-learn].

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
[^r-usb-exit]: Read in the firmware. The Harmony 650's 0.2 build: the top level mode loop dispatches on `0x740` at `0x150DA`, and the main loop sets mode 1 at `0x1508C` whenever the command state at `0x1C1` is 5. Mode 1, from `0x150EC`, tests port B's bit 1, then the flag `0x6E3` and the USB module's suspend bit; when the pin reads low, or the flag is set and the module suspended, it calls `0x0BC22`, which clears the command state, and leaves at `0x15152`, and otherwise, at `0x1515A`, it leaves only when `0x1C1` is zero and goes round again. This said mode 1 had the shape of the Harmony One's USB mode, until the write that selects it was read.
[^s99]: Read in the firmware. [Section 99](../../../docs/findings.md#s99)
[^r-client-remotes]: Stated by Logitech, in their client. MyHarmony's driver configuration resource, its list of remotes: the entry of model 66 on product id `0xC122` names skins 66, 69, 71, 72, 73, 74 and 75 and one set of templates, identifying, connectivity, firmware upgrade, learning and user configuration.
[^r-client-write-66-68]: Stated by Logitech, in their client. MyHarmony's driver resources, the user configuration template of skin 66, model 66 and architecture 14: each step a command builder with the bytes it sends and the one acknowledgement packet it checks, the start update request answered by a packet whose second byte is `0xA0`.
[^r-type-nibble]: Read in the firmware. The Harmony 650's 0.2 build: `0x0F35C` clears `0xD36` and, after an empty switch on the stored type, tests it and branches to `0x0F3CA` when it is zero, which by this reading is always; the skipped instructions from `0x0F374` take three bytes off the action queue and call `0x16024`, `0x11CFC`, `0x0E4D4` and `0x14778`, and no jump or call lands inside them. The band's callee on the other five builds, at the addresses of the base slot 8 footnote, opens with the same clear, the same empty switch and the same test and branch.
[^t-harmony-665]: Measured on a unit. [The test](../../../tests/harmony_600_650_700/test_harmony_665.py)
[^t-cache-drop]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_harmony_700_cache_drop.py)
[^t-status-byte]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_harmony_700_status_byte.py)
[^t-store-shape]: Read in the firmware. [The test](../../../packages/usb/test/transport/settings.test.ts)
[^t-arch14-write]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_arch14_write_target.py)
[^s98]: Read in the firmware. [Section 98](../../../docs/findings.md#s98)
[^r-learn-same-600]: Read in the firmware. The Harmony 650's 0.2 build against the Harmony 600's 0.2, compared byte for byte over the capture code from `0x09010` to `0x094A4`, the command layer from `0x0BC00` to `0x0D2A0`, the USB mode loop from `0x150DA` to `0x15170`, the report arm from `0x154DC` to `0x15600` and the USB service from `0x15740` to `0x15910`: no byte differs.
[^r-learn-armed]: Read in the firmware. The Harmony 650's 0.2 build: the top level mode loop's mode 1, which the main loop selects at `0x1508C` while the command state is 5, calls `0x090EC` once as it enters, which clears the capture's state and its flags and enables `CCP2` as a capture through `0x0904C`, then runs the capture's step at `0x09108` on every pass, and `0x09266` disables the capture as it leaves at `0x15164`. The one routine that appends a word to a report buffer, `0x0926E`, returns at once unless the command state at `0x1C1` is 5.
[^r-learn-escape]: Read in the firmware. The Harmony 650's 0.2 build: the escape's chain at `0x0BCD6`, before the state gate, clears the command state for `0x01` at `0x0BCEC` and sets the restart flag `0x1FF` for `0x02` and `0x03` at `0x0BCFC`. Every direct write to `0x1C1` lies in the command layer from `0x0BC22` to `0x0D272`, and `0x0BC22`, which clears it, is called from the start at `0x14E64` and from mode 1's way out at `0x15152`.
[^r-learn-writes]: Read in the firmware. The Harmony 650's 0.2 build: `0x70`'s handler, the `0x80` chain, the executor at `0x0CA62` and the capture code from `0x09010` to `0x094A4` call no routine but the append, the arm, the response builder, the multiply at `0x19960` and, at start, the byte read at `0x1945A`; none of them writes program memory or the external flash.
[^r-client-learn-66]: Stated by Logitech, in their client. MyHarmony's driver: the learn template of skin 66, `0x70` waiting for two reports and `0x80` reading until `0xF0 0x70`, each wrapped in the restart command's start and stop learn entry points; and its teach parser, which takes the first three words of the first report as a first period, a span and an edge count, the carrier period being the span less the first period over the count less one and the first flash the span less the first period, and which takes the flash before off every later word that opens a flash.
[^r-650-learn]: Measured on a unit. A Harmony 650 on 0.2 learning an LG code at 38 kHz three times: the opening words (14, 8966, 342), (13, 8991, 343) and (13, 8990, 343), and in two more first words of 13 and 9; the whole captures read back as the numbers the infrared monitor heard from the same press.
[^r-650-learn-twice]: Measured on a unit. A Harmony 650 on 0.2, two learns of the LG TV's Mute from a Harmony One with no replug between them: the first opened on (6, 527, 21), a bit's flash caught after the code began, the second on (13, 8964, 342) and read back as `20DF906F`.
[^r-650-learn-first]: Measured on a unit. A Harmony 650 on 0.2, twelve learns: the first report of each session was read between 1170 and 10818 milliseconds after `0x70` was written, the time a person took to press counted in, and each opened on a flash's words, never on the pieces of a quiet time.
[^s357]: Measured in configurations. [Section 357](../../../docs/findings.md#s357)
[^t-learn]: Read in the firmware. [The test](../../../packages/usb/test/write/learn.test.ts)
[^t-first-report]: Read in the firmware. [The test](../../../packages/usb/test/file-protocol/filepipe.test.ts)
[^r-700-settings-clear]: Measured on a unit. A Harmony 700 on 2.8 with a power on delay saved through its delay fixing menu: the settings store read, four records of `0xFF` appended by the write for the slot, the store read back equal to the store predicted from the write on every byte, the remote's own lookup answering `0xFF` for the four settings, and a fresh read showing no saved delay.
[^t-battery]: Read in the firmware. [The test](../../../packages/remote/test/read/battery.test.ts)
[^r-client-battery]: Stated by Logitech, in their client. MyHarmony's decompiled source holds no battery code, only interface strings; the classic client's battery reader sends this read for the Harmony One alone, throws on every other architecture, and nothing in its source calls it.
[^s175]: Read in the firmware. [Section 175](../../../docs/findings.md#s175)
[^s30]: Read in the firmware. [Section 30](../../../docs/findings.md#s30)
[^s297]: Measured on a unit. [Section 297](../../../docs/findings.md#s297)
[^r-client-firmware-66]: Stated by Logitech, in their client. MyHarmony's driver: skin 66's firmware upgrade template, model 66 and architecture 14, nine command builders in order, reset USB `E0 01` with no answer, start config `A3 0A 09` checking `F0 A0`, the status byte written 0 and read back, the erase walking the block list `32,65536;1,14548992;128,1024` from the region's address to its address plus the file's length, the write in chunks of 400 packets of the report length less one with a done packet `F1 30`, the status byte written 2 and read back, and the restart `E0 02` conditioned on the order element's restart flag with a 30000 millisecond timeout and a wait for the reboot; no magic header for any region. Its script runner, which builds every command builder of the template for each order element of the package in turn, cuts a repeat's last chunk to what is left, and on a wait for reboot inserts the identify template once the remote has left the bus.
[^r-install-without-start]: Read in the firmware. The arm of `WRITE_MISC` selector `0x0A` and the escape's `0x01` as cited above; which steps this library's install sends is `HarmonyRemote.stageFirmware` and `requestFirmwareReinstall` in `packages/usb/src/remote.ts`.
[^t-install-runs]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/install-600-665-runs.test.ts)
[^t-install-650]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/install-650-runs.test.ts)
