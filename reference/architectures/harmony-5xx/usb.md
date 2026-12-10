# Harmony 5xx: USB

A remote of this platform talks to a computer the way the Harmony One and the Harmony 600, 650 and 700 do:
it shows up as a vendor specific HID device and answers short commands, read this, erase that, write
this. The commands are the same family and fewer of them are implemented, and two things a host can do on
the later remotes are missing here, reading the processor's working memory and restarting the remote.

The command protocol is [the USB protocol reference](../../usb-protocol/README.md) and the rails are
`packages/usb/src/rails.ts`. This file states what holds on this architecture, measured on a Harmony 525,
with the Harmony 515's identity beside it where a bullet names that model;
the other models are not checked.[^unchecked]

## Identity

<!-- generated:usb-identity -->
| field | value | from |
|---|---|---|
| USB product id | 0xC111 | `PROFILES` in `packages/remote/src/read.ts` |
| flash top bytes accepted | 0x80 to 0x87, so external flash is 0x800000 to 0x880000 | `ARCH9_FLASH_TOP_MIN` and `ARCH9_FLASH_TOP_MAX` in `packages/usb/src/protocol.ts` |
| the other windows | 0x00 internal-program-memory below 0x8000, 0x20 eeprom below 0x0100, 0x30 arch9-tag-30 below 0x0008, 0x40 data-memory below 0x0800 | `ARCH9_WINDOWS` in `packages/usb/src/protocol.ts` |
| escape sub commands dispatched | none read | `ESCAPE_SUB_COMMANDS` in `packages/usb/src/protocol.ts` |

Generated from `packages/remote` and `packages/usb` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

* **`bcdDevice` is `0x0916`**: the protocol number 9 and the skin 22 as plain hex, where the Harmony One
  and the Harmony 600, 650 and 700 carry BCD of `1000 + skin`. So that rule is the later generation's, and
  [the transport](../../usb-protocol/transport.md) has both forms.[^s76][^s195] **A Harmony 515 enumerates
  `0x0943`**, skin 67 by the same rule, which a configuration read off it states as well.[^t-harmony-515] **A
  Harmony 555 enumerates `0x0930`**, skin 48, and its configuration states 48 too.[^t-harmony-555]
* **The version block is seven fields**, and the reply byte's low nibble says so: `27 30 25 12 ff 90 16 09`
  is firmware 3.0, board 2.5, flash `FF:12`, architecture 9 with software type 0, skin 22 and a platform
  byte of `0x09`. A host that expects twelve fields refuses a correct answer twice.[^s76] A Harmony 515's
  fields, without the reply byte, are `34 10 12 ff 90 43 09`: firmware 3.4, board 1.0, the same flash, skin
  67 and the same platform byte. Its product string is `Harmony Remote 0-3.4.0`.[^t-harmony-515] A Harmony
  555's are `30 30 12 ff 90 30 09`: firmware 3.0, board 3.0, the same flash, skin 48 and the same platform byte,
  with the 525's product string, `Harmony Remote 0-3.0.0`.[^t-harmony-555]
* **In safe mode** the block is `20 25 12 ff 94 16 00`, firmware 2.0, software type 4 and a platform byte
  of zero; the product string becomes `Harmony Safe Mode!`; and the HID report descriptor differs in one
  input flag. The product id and `bcdDevice` do not change, so enumeration cannot tell the two
  apart.[^s118]
* **The unit identity is in EEPROM**, protocol address `0x200010`, not at the Harmony One's internal
  `0xFF` `+0xF400`, which this architecture refuses as an address; `IDENTITY_ADDRESS` in
  `packages/usb`.[^s268]

## Commands

Seven in the application's dispatch, decoded from its chain:[^s267]

| byte | command |
|---|---|
| `0x10` | `GET_VERSION` |
| `0x30` | `WRITE_FLASH` |
| `0x50` | `READ_FLASH` |
| `0x70` | `START_IRCAP`, the learn capture; `0x80` stops it[^s123] |
| `0xA0` | `WRITE_MISC` |
| `0xB0` | `READ_MISC` |
| `0xD0` | `ERASE_FLASH` |

* **Reads work across the windows** of [memory.md](memory.md): internal flash, EEPROM and the serial
  flash answer content.[^s119b] The data memory window answers zeros whatever it holds.[^s137]
* **The first exchange after connecting can go unanswered**, and a single retry covers it; no reset is
  needed.[^s76]
* **`ERASE_FLASH` is a general flash erase whose window the address chooses**: an address with top byte
  `0x00` erases the running firmware's own internal program flash, one in the EEPROM window does nothing
  and reports success, and one in the serial flash window erases a 64 KiB block of the part. **The
  firmware bounds that last arm by the part and nowhere finer**, so all eight blocks are reachable, both
  firmware images among them. On the Harmony One the remote refuses part of that range itself; here
  nothing in the remote does, [firmware.md](firmware.md).[^s267]

### `READ_MISC`, and why there is no live memory read

On the Harmony One and the Harmony 600, 650 and 700, `READ_MISC` selector 7 reads a byte of the running
remote's data memory, which is how a host watches the keypad or the clock. **On this platform the
executor serves selector 1 and nothing else.** It emits the reply code `0xC2`, echoes the selector,
clears its two result bytes, and only then tests the selector; every selector but 1 skips the body and
sends the two bytes it has just cleared.[^s90]

Selector 1 returns a parameter by index. The reply is `C2`, the selector, the **high** byte and then the
low byte. Below index `0x1A0` the parameter is one byte fetched through `INDF0` and the high byte is
always zero; at `0x1A0` and above it is two bytes, with a real high half.[^s90]

**A decoder that takes the first byte after the selector as the value reads zero for every byte sized
parameter**, since that byte is the high half. Selectors 0, 1, 2, 4, 5, 6, 7, 8 and 12 all answer zero
read that way, which says nothing about selector 1.[^s90b] **What selector 1 answers on a running remote,
decoded high byte first, has not been read**; a third party has reported index 0 moving with the clock
and the first seven words decoding to a date and time.[^unchecked]

So the data memory read and the battery reading the later remotes serve do not exist here, and with the
data memory window answering zeros too, no read path to this platform's working memory is known. Whether
selector 1's index reaches anything beyond its parameters is not checked.[^unchecked]

### `WRITE_MISC` selector `0x0A` queues an entry of the configuration

**The restart command acts on this platform too, in a shape of its own.** `WRITE_MISC` serves the selectors
`0x01`, `0x02`, `0x05`, `0x08`, `0x09` and `0x0A`, and the arm for `0x0A` sets the command state to `0x0B` and
queues two action list instructions: opcode `0x3F` with the entry point as the operand's low byte and
`0xC0 | (configuration type & 0x0F)` as its high byte, then opcode `0x07` with operand `0xFFF5`. It acts on
**every** entry point, where the Harmony 600, 650 and 700 act on five[^r-arch9-restart-arm]. The first
instruction starts the leading list's entry that number names, and for a configuration type of 2 or 3 re-validates
the stored configurations first and starts nothing if neither passes,
[the action language](../../config-format/actions.md#arch-9s-0x3f-band-0xc0-starts-an-entry-and-can-re-validate-the-configuration-first)[^t-arch9-band].
The second moves the command state from `0x0B` to `0x0C`, and state `0x0C`, like `WRITE_MISC`'s own state 9,
answers `0xF0 0xA0`; state `0x0B` is passed over without an answer. So, as on the Harmony 600, 650 and 700, the
answer comes only after the remote's interpreter has run both instructions[^r-arch9-restart-ack]. After a passing
check the first instruction takes the next one off the queue and puts it back only when it is `07 FFF5`, the
second instruction of this same command[^t-arch9-band].

Read in the Harmony 525's application 3.0, and found with the same instructions in the application the Harmony 515
stores, its 3.4, and in the one the Harmony 555 stores[^r-arch9-restart-arm]. Logitech's template for the Harmony
510 sends two of these before a write, entry point 2 with configuration type 2 and entry point 5 with type 0,
[the write in order](../../usb-protocol/commands.md#logitechs-write-for-the-harmony-700-and-the-harmony-510): by
this reading the first re-validates and starts entry 2, the second starts entry 5. What entries 2 and 5 of an
arch 9 configuration's leading list do is not read, and none of it is measured on a unit[^unchecked].

### Learning a code

**A learn on this platform is the Harmony 650's session, as far as its bytes go**[^r-arch9-learn]:

* `0x70` opens it with no answer and clears the report sequence, so the first report carries 0;
* the reports are the 650's, `0x90`, the sequence in the high nibble and the missed count in the low one, the words
  and the length, from a report builder that is the 650's with small differences;
* `0x80` stops it, and the stop is answered `0xF0 0x70`.

**Logitech's client sends the 650's four requests to a Harmony 510**: start learn, `0x70`, `0x80` and stop learn,
the restart command at entry points 7 and 8[^r-client-learn-510]. On this platform that command starts whatever entry
7 or 8 of the configuration's leading list holds, [above](#write_misc-selector-0x0a-queues-an-entry-of-the-configuration),
and what those entries do in a configuration is not read[^unchecked]. Read in the Harmony 525's application 3.0, found
the same in the Harmony 555's and with its data moved in the Harmony 515's 3.4. **The capture behind the reports is
close to the 650's and not the same instructions**, so whether its words mean what the 650's do is not read; a learn
on a unit is the check[^unchecked].

## Write standing

<!-- generated:write-rails -->
| path | open on this architecture | list |
|---|---|---|
| erase and write a configuration block | yes | `ARCHITECTURES_WITH_A_WRITE_TARGET` |
| drop the cached region descriptors, `WRITE_MISC` 0x02 | yes | `ARCHITECTURES_WITH_AN_INVALIDATE_TARGET` |
| restart, the escape's 0x02 | no | `ARCHITECTURES_WITH_A_RESET_TARGET` |
| write a byte of data memory, `WRITE_MISC` 0x07 | no | `ARCHITECTURES_WITH_A_RAM_WRITE_TARGET` |
| append to the settings store | no | `ARCHITECTURES_WITH_A_SETTINGS_WRITE_TARGET`, `SETTINGS_WRITE_READ_ON` |
| open a learn session, `0x70` and `0x80` | no | `ARCHITECTURES_WITH_A_LEARN_TARGET`, `LEARN_READ_ON` |
| ask safe mode to install the staged firmware | no | `ARCHITECTURES_WITH_A_REINSTALL_TARGET`, `INSTALL_COPY_LIMIT`, `STATUS_BYTE_READ_ON_APPLICATION` |

Every row also needs `HARMONY_ENABLE_WRITES=1`, its own named door where it has one, and the unit check on the identity block. Which **unit** may be written is not in this table and cannot be: an architecture names a kind of remote, and the unit check compares the identity block read off the remote with a record of a permitted unit kept outside this repository.

Generated from `packages/usb/src/rails.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**Why this library's rail is the whole protection here**: the configuration begins at `0x820000`, the
stored application sits in the block below it at `0x810000`, the safe mode image below that, and the
firmware refuses none of them.[^s267] So `assertEraseAllowed` requires a block aligned address and a whole
block between `CONFIG_REGION_BASE` and `WRITABLE_CEILING`, and the ceiling stops below the log area at
`0x870000` rather than at the part's end,[^s47] `packages/usb/src/rails.ts`.

**What a write does here that it does not do on the Harmony One**: nothing restarts, since the
configuration is not executed in place, and nothing needs re-checking, since this platform re-validates
only when asked.[^s253][^s269] A configuration of a 525 fits inside one 64 KiB block with its trailer
checksum, so reading a written block back covers the whole configuration.[^s269]

**What is refused on this architecture and why**: the restart, because the escape dispatcher has not been
read; the data memory write, because its executor has not been read and the part's register page sits
where the bound would pass an address that is neither memory nor a register;[^s269b] the settings
store and the firmware reinstall, which are read on the Harmony 600, 650 and 700 only.[^s295]

## Not checked

* `WRITE_MISC`'s selectors other than `0x0A`, and the escape, on this image, beyond what the dispatch shows.[^unchecked]
* What selector 1 of `READ_MISC` answers, decoded correctly, on a running remote.[^unchecked]
* Erasing and writing any block of the configuration region but `0x820000`.[^unchecked]
* Every model of this architecture but the Harmony 525, beyond the Harmony 515's and 555's identity.[^unchecked]

[^unchecked]: Not checked.
[^s76]: Measured on a unit. [Section 76](../../../archive/findings.md#s76)
[^t-harmony-515]: Measured on a unit. [The test](../../../tests/harmony_5xx/test_harmony_515.py)
[^t-harmony-555]: Measured on a unit. [The test](../../../tests/harmony_5xx/test_harmony_555.py)
[^s195]: Measured on a unit. [Section 195](../../../archive/findings.md#s195)
[^s118]: Measured on a unit. [Section 118](../../../archive/findings.md#s118)
[^s268]: Measured on a unit. [Section 268](../../../archive/findings.md#s268)
[^s267]: Read in the firmware. [Section 267](../../../archive/findings.md#s267)
[^s123]: Read in the firmware. [Section 123](../../../archive/findings.md#s123)
[^s119b]: Measured on a unit. [Section 119](../../../archive/findings.md#s119)
[^s137]: Measured on a unit. [Section 137](../../../archive/findings.md#s137)
[^s90]: Read in the firmware. [Section 90](../../../archive/findings.md#s90)
[^s90b]: Measured on a unit. [Section 90](../../../archive/findings.md#s90)
[^s47]: Measured in configurations. [Section 47](../../../archive/findings.md#s47)
[^s253]: Read in the firmware. [Section 253](../../../archive/findings.md#s253)
[^s269]: Measured on a unit. [Section 269](../../../archive/findings.md#s269)
[^s269b]: Read in the firmware. [Section 269](../../../archive/findings.md#s269)
[^s295]: Read in the firmware. [Section 295](../../../archive/findings.md#s295)
[^r-arch9-restart-arm]: Read in the firmware. The Harmony 525's application 3.0, the image read out of its processor at base `0x0000`: `WRITE_MISC` at `0x02FB4` sets command state 9 in `0x278` and reads its five bytes, its selector chain from `0x02FD8` sends `0x0A` to `0x0304A`, `0x09` to `0x03022`, `0x08` to `0x0301C`, `0x05` to `0x03018`, `0x02` to `0x03012` and `0x01` to `0x02FF4`, and the arm at `0x0304A` sets `0x278` to `0x0B`, stages the entry point, the type's low nibble ORed with `0xC0` and `0x3F` and queues them through `0x01ACE`, then stages `0xF5`, `0xFF` and `0x07` and queues those, with no comparison of the entry point. The application stored in the 525's own flash holds the arm and the move of the footnote below byte for byte at image offsets `0x1000` below these addresses, the one the Harmony 555 stores holds both at the same offsets, and the Harmony 515's stored 3.4 holds the same instructions at image offset `0x2038` with its command state at `0x277`.
[^r-arch9-restart-ack]: Read in the firmware. The Harmony 525's application 3.0: the `0x07` ladder from `0x02346` sends operand low byte `0xF5` to `0x023DA`, which calls `0x034CC`, setting `0x278` to `0x0C` when it holds `0x0B`; the command state handler at `0x031F8` returns at once for states 2 and `0x0B`, and its chain from `0x0320C` sends states 9 and `0x0C` to `0x03406`, which sends `0xF0` through `0x03530` and then `0xA0`. The Harmony 515's stored 3.4 has the same move at image offset `0x24B8`, its `0xF5` arm at `0x13C6` and the same handler head at `0x21E4`.
[^t-arch9-band]: Read in the firmware. [The test](../../../packages/config/test/container/actions.test.ts)
[^r-client-learn-510]: Stated by Logitech, in their client. MyHarmony's learn template of skin 68, the Harmony 510: the restart command at entry point 7 with configuration type 0, `0x70` read for two packets, `0x80` read until `F070`, and the restart command at entry point 8, the four requests of its Harmony 650 template.
[^r-arch9-learn]: Read in the firmware. The Harmony 525's application 3.0: `0x70` at `0x02F56`, the report's `0x90` and sequence at `0x061C0`, the stop's answer at `0x033F6`; found the same in the Harmony 555's stored application and with its data moved in the Harmony 515's 3.4.
