# Harmony One: USB

What a computer can ask a Harmony One over its cable, and what this library lets it do. The command
protocol itself is [the USB protocol reference](../../usb-protocol/README.md), and the rails are
`packages/usb/src/rails.ts`; this page states what holds on this architecture and links there for the
rest. How the remote presents itself on the bus, its product id and version block, is the model's,
[harmony-one/usb.md](../../remotes/harmony-one/usb.md).

## Identity

<!-- generated:usb-identity -->
| field | value | from |
|---|---|---|
| USB product id | 0xC121 | `PROFILES` in `packages/remote/src/read.ts` |
| first refused flash top byte | 0x40, so external flash ends at 0x400000 | `FLASH_TOP_BYTE_BOUND` in `packages/usb/src/protocol.ts` |
| escape sub commands dispatched | 0x01, 0x02, 0x03 | `ESCAPE_SUB_COMMANDS` in `packages/usb/src/protocol.ts` |

Generated from `packages/remote` and `packages/usb` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## Commands, as this architecture answers them

* **Reads**: `GET_VERSION`, and `READ_FLASH` over the external flash and both internal pages. An odd count
  of internal bytes never terminates and hangs the remote, so `packages/usb` refuses one
  everywhere[^s94][^s96].
* **The internal offset bound is `0xFFF8`** in this firmware, where the Harmony 600 and 700's is `0xFFC0`;
  `packages/usb` applies `0xFFC0` to both, which is stricter here and so safe[^s175].
* **Live data memory**: `READ_MISC` selector 7 answers, and the remote is running its configuration while
  it does, so the clock ticks and the light band, its saved state and its cached level agree with each
  other through base slot 15[^s111]. The battery is selector `0x0C`[^s212].
* **The escape** dispatches `0x01`, which ends a session, and `0x02` and `0x03`, which restart; it has no
  `0x05`[^s97].
* **`WRITE_MISC`** services eight selectors, four of which do nothing here. `0x02` drops the cached
  region descriptors and writes no flash; `0x0A`, the learn and restart command of other models, does
  nothing[^s97][^s246]. `0x06` stores the update status byte at data memory `0x100`, whatever its value,
  when the byte before the value is 0, and `READ_MISC` `0x06` answers it, in the application as in safe mode,
  [the firmware page](firmware.md#installing-an-application)[^r-one-status-byte].
* **The flash commands reach the stored copy of the application**, `0x3D0000` to `0x3F0000`, and the block
  above it, in the application as in safe mode: the firmware's only bound is the top of the part. The rails
  stop a write at `0x3D0000`, [memory.md](memory.md)[^r-one-copy-place].
* **A write** is an announce, unanswered data packets and an acknowledged end, in transfers of 3150
  bytes[^s175][^s245]. The remote restarts itself afterwards, because it runs its configuration out of the
  flash an erase clears[^s247][^s251].
* **Logitech's classic client reading a Harmony One**, captured on the wire, sends what this project's
  encoder sends, 1312 of 1312 requests, and verifies every byte it writes[^s210][^s211].
* **A read failure of the form "expected 0xbf, got 0x14"** is the host dropping queued reports, not the
  remote[^s223].
* **The first report after the remote starts goes unanswered**, and here the USB layer starts only as the
  remote starts up, so the first command after a power on or a restart meets silence however long after it
  comes; asking again is answered,
  [the transport page](../../usb-protocol/transport.md#the-first-report-after-the-usb-layer-starts)[^t-first-report].

## Write standing

<!-- generated:write-rails -->
| path | open on this architecture | list |
|---|---|---|
| erase and write a configuration block | yes | `ARCHITECTURES_WITH_A_WRITE_TARGET` |
| drop the cached region descriptors, `WRITE_MISC` 0x02 | yes | `ARCHITECTURES_WITH_AN_INVALIDATE_TARGET` |
| restart, the escape's 0x02 | yes | `ARCHITECTURES_WITH_A_RESET_TARGET` |
| write a byte of data memory, `WRITE_MISC` 0x07 | yes | `ARCHITECTURES_WITH_A_RAM_WRITE_TARGET` |
| append to the settings store | no | `ARCHITECTURES_WITH_A_SETTINGS_WRITE_TARGET`, `SETTINGS_WRITE_READ_ON` |
| open a learn session, `0x70` and `0x80` | yes, on builds 3.4 | `ARCHITECTURES_WITH_A_LEARN_TARGET`, `LEARN_READ_ON` |
| ask safe mode to install the staged firmware | yes, at most 131072 bytes; from a running application on builds 3.4 | `ARCHITECTURES_WITH_A_REINSTALL_TARGET`, `INSTALL_COPY_LIMIT`, `STATUS_BYTE_READ_ON_APPLICATION` |

Every row also needs `HARMONY_ENABLE_WRITES=1`, its own named door where it has one, and the unit check on the identity block. Which **unit** may be written is not in this table and cannot be: an architecture names a kind of remote, and the unit check compares the identity block read off the remote with a record of a permitted unit kept outside this repository.

Generated from `packages/usb/src/rails.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

A configuration write, the drop and the restart have each been sent to a Harmony One[^s222][^s247][^s251].

## Learning a code

**The Harmony One's 3.4 runs the learn session the Harmony 600, 650, 665 and 700 run**, read in its image: the same
capture, instruction for instruction with its data moved, the same bracket of `0x70` and `0x80`, the same session
loop that the configuration does not run in, and the same reports, so a host reads it exactly as
[the 600, 650 and 700's usb page](../harmony-600-650-700/usb.md#learning-a-code) describes[^t-learn]. A word is a
microsecond, its timer set as theirs at the One's 4 MIPS, [hardware](../../remotes/harmony-one/hardware.md). What
differs is the remote's own half:

* **The restart command is answered and does nothing.** Start learn and stop learn, `A3 0A 07 00` and `A3 0A 08 00`,
  are answered `0xF0 0xA0` at once and bring up no screen, where the 600, 650 and 700 show "Ready to learn" and
  "Command Received"; Logitech's client sends them anyway, and a two byte `0xB2 0x00` after stop learn, which nothing
  in the firmware read needs[^t-learn][^s97]. This said before stop learn<!--superseded-->, until the code that builds
  the client's list of requests was read.
* **The session loop drives another pin and leaves by another one**: port B's bit 6 low while it runs, where those
  models drive port G's bit 3, and it leaves when port A's bit 4 reads high or the USB module is suspended, where
  they leave on port B's bit 1 reading low. What either pin is wired to is not read[^t-learn][^unchecked].

| | `0x70`'s handler | state 5 chain | stop's executor | session's loop | capture | command state |
|---|---|---|---|---|---|---|
| One 3.4 | `0x26556` | `0x267CA` | `0x26C78` | `0x28CAC` | `0x2B430` to `0x2B818` | `0x284` |

Whether the One's screen changes while a session is open is not checked[^unchecked]. A One on 3.4 learns through
this library, [the One's features page](../../remotes/harmony-one/features.md#learning).

## Not checked

* What the firmware serves for an internal read whose offset lies between `0xFFC0` and its own bound
  of `0xFFF8`, since `packages/usb` never sends one[^unchecked].
* Whether a byte of data memory has ever been written to a Harmony One through `WRITE_MISC` selector
  `0x07`, the one open path no archive section records as sent[^unchecked].
* What a Harmony One's screen shows while a session is open[^unchecked].

[^s94]: Read in the firmware. [Section 94](../../../docs/findings.md#s94)
[^s96]: Read in the firmware. [Section 96](../../../docs/findings.md#s96)
[^s175]: Read in the firmware. [Section 175](../../../docs/findings.md#s175)
[^s111]: Measured on a unit. [Section 111](../../../docs/findings.md#s111)
[^s212]: Read in the firmware. [Section 212](../../../docs/findings.md#s212)
[^s97]: Read in the firmware. [Section 97](../../../docs/findings.md#s97)
[^s246]: Read in the firmware. [Section 246](../../../docs/findings.md#s246)
[^s245]: Read in the firmware. [Section 245](../../../docs/findings.md#s245)
[^s247]: Measured on a unit. [Section 247](../../../docs/findings.md#s247)
[^s251]: Measured on a unit. [Section 251](../../../docs/findings.md#s251)
[^s210]: Measured on a unit. [Section 210](../../../docs/findings.md#s210)
[^s211]: Measured on a unit. [Section 211](../../../docs/findings.md#s211)
[^s223]: Measured on a unit. [Section 223](../../../docs/findings.md#s223)
[^s222]: Measured on a unit. [Section 222](../../../docs/findings.md#s222)
[^unchecked]: Not checked.
[^t-learn]: Read in the firmware. [The test](../../../packages/usb/test/write/learn.test.ts)
[^r-one-status-byte]: Read in the firmware. The Harmony One's 3.4 application: `WRITE_MISC` 6 at `0x266CC` stores the packet's fourth byte into data memory `0x100` through `0x2CA4C` when its third is 0, and `READ_MISC` 6 at `0x26D3E` answers it through `0x2CA40`; safe mode, internal page `0xFE`, does the same at `0x7F90` through `0xB1D2` and at `0x855C` through `0xB1C6`. Neither tests the value.
[^r-one-copy-place]: Read in the firmware. The Harmony One's 3.4 application and safe mode: the classifiers at `0x2637A` and `0x7CAC` send every top byte below `0x40` to the external flash, and the erase and write handlers after them test nothing else above `0x020000`.
[^t-first-report]: Read in the firmware. [The test](../../../packages/usb/test/file-protocol/filepipe.test.ts)
