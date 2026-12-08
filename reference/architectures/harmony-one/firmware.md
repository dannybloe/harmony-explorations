# Harmony One firmware

The Harmony One runs one program, the application, and keeps four smaller ones beside it: a bootloader
that decides at power on what to start, a safe mode that can repair the remote, an image for its
programmable logic, and a library that programs the external flash. Of the five, Logitech's package
carries only the application, together with the configuration safe mode shows[^s3]. This page says where each lives, how the package that carries the
application is laid out, and what safe mode can and cannot do. Where each sits in memory is
[memory.md](memory.md).

## The images

| image | version | where it is stored | where it runs |
|---|---|---|---|
| application | 3.4 | external `0x020000` to `0x02EA92`, 60050 bytes, and a stored copy at `0x3D0000` | in place at `0x020000`, entry point `0x02EA38`[^s3][^s1]; `0x020000` to `0x02002F` is data, the header and a `DEADDEAD` fill, which a disassembler must be told, since `48 47` decodes as a valid instruction[^s10] |
| safe mode | 3.4[^s23] | internal `0xFE` `+0x1000` | internal flash[^s189] |
| bootloader | none, it has no header | internal `0xFE` `+0x0000` | internal flash, from the reset vector[^s189] |
| programmable logic image | 1.6[^s23] | internal `0xFF` `+0x0000` | not known[^s206] |
| external flash programmer | 3.4[^s23] | internal `0xFF` `+0xE000` | internal flash, called by the application and by safe mode[^s191] |

**The version block carries the versions of five images**, in fields 7 to 11, and Logitech's client
numbers them by region: 0 the bootloader, 1 safe mode, 2 normal mode, 3 the embedded configuration at
`0x002000`, 4 the user configuration at `0x040000`, 5 the programmable logic and 11 the flash programmer
library[^s212]. The table of regions with their addresses is in [memory.md](memory.md#how-logitechs-client-names-the-regions).

**Every image but the bootloader opens with the same header**: a `u16` checksum, the size less eight, the
version in BCD, the magic `48 47` at offset 8, and a `GOTO` to the entry point. The checksum XORs the even
bytes into one seed and the odd bytes into another, `0x21` and `0x43`, over the image from offset 4 to its
end, so an image can be checked without anything to compare it with[^s4].

**The size is three bytes, offsets 4 to 6**, which is how the safe mode image that installs an application
reads it, so the byte at offset 6 is the size's top byte and never a family byte. On seven application
images, of the Harmony One, 350, 600, 650 and 700, those three bytes plus eight are the length whose checksum
verifies; the byte is 1 on the six over 64 KiB, the Harmony 350's among them, and 0 on the One's 60050 and on
the Harmony 600, 650 and 700's safe mode images[^s295].

## Logitech's package, and where its parts load

Logitech's 3.4 package carries the application in one region file, `Region_2.EZUpgrade`, whose data
decodes to 68952 bytes in two parts[^s3]:

| bytes of the decoded region | length | loads at |
|---|---|---|
| `0x00000` to `0x022C6` | 8902 | external `0x002000`, the safe mode configuration |
| `0x022C6` to `0x10D58` | 60050 | external `0x3D0000`, the stored copy, which safe mode then copies to `0x020000` |

The file states the split itself, as two phases typed `Configuration_Static` and `Firmware_Main`, and
the safe mode configuration's own header marks the same boundary[^s87]. The Harmony 600, 650 and 700's
packages keep the two parts in separate files instead[^s3]. **Logitech's client writes the application part
to the stored copy and never to `0x020000`**: its firmware sequence for this skin writes the `Firmware_Main`
phase as region 2 at `0x3D0000` and the `Configuration_Static` phase as region 3 at `0x002000`, sets the status
byte to 2 and restarts the remote, and safe mode does the rest, [below](#installing-an-application)[^r-one-install-client].
This table said the application part loads at external `0x020000`<!--superseded-->, which is where it runs and
not where a package writes it, until the client's sequence and safe mode's install were read.

**The application a remote runs is the package's, byte for byte**, both the copy at `0x020000` and the
stored copy at `0x3D0000`[^s88].

## Saving the firmware as a file

**The application to save is the copy in external flash at `0x020000`**, which the ordinary flash read
reaches. Cut at the length its own header states, 60050 bytes at 3.4, it ends at `0x02EA92`, below the
configuration at `0x040000`, so a saved copy holds nothing of the remote's setup, and it verifies
whole[^s4][^s88][^t-firmware-read]. The stored copy at `0x3D0000` is byte for byte the same[^s88], [memory](memory.md). The
safe mode image, the flash programmer and the programmable logic image are images of their own in the
processor's own flash, table above, and not part of the application[^s189].

## Safe mode, the bootloader and recovery

* **Safe mode copies nothing over the application**, unlike the Harmony 525's, so entering it destroys
  nothing and a plain power cycle boots normally again[^s189][^s190].
* **In safe mode only the software type in the version block changes**, to 4, and the remote enumerates
  with the same product id, so enumeration cannot tell the two apart[^s190].
* **Safe mode carries six of the application's seven commands**, the same bytes and the same states,
  without `0x70` START_IRCAP, and both flash commands reach the external flash programmer, so it could
  rewrite a configuration with no protocol beyond what the application speaks[^s191][^s192]. It does not
  call the library for that: it carries its own byte identical copy of the programmer's routines, 601
  bytes at `0x009CCA` matching the library from `0x01E018`[^s191].
* **Safe mode reads the keypad itself**, fifteen port reads from `0x004D8C` on, `PORTB`, `PORTA` bit 4,
  `PORTF` and `PORTG`, the ports of the One's key matrix; that is what a running mode needs, and it says
  nothing about what enters safe mode[^s118].
* **The bootloader is a USB flash programmer** that enumerates as a Microchip device and writes internal
  flash only. At start it scans the keypad and compares two codes, `0x0E` and `0x1E`, the keys "0" and Play
  by [the key table](../../remotes/harmony-one/keys.md); the second runs
  the safe mode image without validating it[^s189][^r-one-boot-keys]. Otherwise it checks only that the image at `0x1000`
  carries the `48 47` magic, so it validates that an image is present and not that it is intact[^s87].
* **The application cannot erase its own configuration.** Its only route to the external eraser is the
  USB `ERASE_FLASH` handler, which takes the address from the request, so an erased block of the
  configuration is always a host's doing. Programming, which the firmware does unasked, only clears
  bits[^s243].

### What runs at a start

Read in the 3.4 bootloader and safe mode, internal page `0xFE`[^r-one-boot-keys][^r-one-safe-start]. **Off, Play
and OK held have been done to a remote, and so has a start with the status byte at 2 after the escape's restart**,
which kept the byte and installed; "0" held has not[^s190][^r-one-safe-keys][^t-one-install-runs][^unchecked]. This
said none of it but Off held had been done<!--superseded--> until Play, OK and the install were. The key names are [the key table](../../remotes/harmony-one/keys.md)'s:
all three images scan the keypad with one computation, so a key has the same code in each and in a
configuration[^r-one-boot-keys].

| step | what happens | evidence |
|---|---|---|
| the bootloader | scans once, where the digit 5 held only makes it wait a little longer; checks that the bus decoder's identity byte at external `0x020024`, [memory.md](memory.md#external-flash-4-mib-parallel-nor), is neither 0 nor `0xFF`, and when it is scans again: "0" keeps the bootloader, as the USB programmer; Play runs safe mode without checking it; anything else runs safe mode where its `48 47` mark stands and keeps the programmer where it does not. It never runs the application | [^r-one-boot-keys] |
| safe mode, first | keeps the status byte only after a restart by the `RESET` instruction and clears it after any other, a power on among them, as the Harmony 600, 650 and 700's safe mode does | [^r-one-safe-start] |
| a status byte of 2 or 6 | installs, [below](#installing-an-application), then clears it | [^r-one-safe-install] |
| the programmable logic | compares the decoder's identity byte at external `0x020024` with the version byte of the logic's image at internal `0x010007`, and tests that the logic echoes two values written to it; where it does not, safe mode stays | [^r-one-safe-start] |
| a key held | codes `0x25`, `0x1C` and `0x1E`: safe mode stays. `0x1C` is OK and `0x1E` Play, both measured to enter safe mode; `0x25` is on no key the table names, and Off is the third key measured to, so `0x25` is inferred to be Off | [^r-one-safe-start], [^s190], [^r-one-safe-keys] |
| otherwise | checks the application at external `0x020000` against the checksum in its header, seeds `0x21` and `0x43`, and runs it at `0x02000A` when it matches; when it does not, safe mode stays | [^r-one-safe-start] |

**Safe mode is left by software or by a start with no key held.** Staying, it serves USB until a host sends
the escape with sub command 2 or 3, and then restarts the processor with `RESET`, which runs the bootloader and
safe mode again with the status byte kept. A battery pull with no key held does the same with the status byte
cleared, which is the power cycle that was measured to boot normally[^r-one-safe-start][^s190][^r-one-safe-keys].

**In safe mode the configuration can be read and written, and the restart a configuration write ends with
runs**: its `READ_FLASH`, `WRITE_FLASH` and `ERASE_FLASH` reach the external flash through its own copy of the
programmer, `WRITE_MISC` selector 2 is answered and clears two flag bits, and the escape's
2 or 3 restarts it, [above](#safe-mode-the-bootloader-and-recovery)[^s191][^r-one-safe-start]. **A read and the
restart have been performed on a remote**: a Harmony One in safe mode was held to its adoption record, which reads
the configuration's header, stamp, checksum and the record kept in it, and then restarted by the escape with the
status byte at 2; a write of the configuration in safe mode has not been[^t-one-install-runs][^unchecked]. This said
none of it had been performed<!--superseded--> until the repair ran.

**The application, safe mode and the bootloader each hold a three key restart**, codes `0x25`, `0x1C` and `0x0E`
held together, so Off, OK and "0" by the table and the inference above. Only the application's is called, from
its keypad routine; the bootloader's and safe mode's have no caller[^r-one-three-keys]. None of it has been
tried[^unchecked].

### Installing an application

**Safe mode installs from the stored copy at `0x3D0000`**, when it starts with the status byte at 2: it marks
the byte 4, erases the 64 KiB sectors at external `0x020000` and `0x030000`, copies 128 KiB from `0x3D0000` to
`0x020000`, and clears the byte. **The 128 KiB are the whole of `0x3D0000` to `0x3F0000`**, read across both 64 KiB
pages, so whatever stands at `0x3E0000` lands at `0x030000`, between the application and the
configuration[^r-one-safe-install]. **It does not check the stored copy first**: a bad copy leaves a bad application, and
the check of the same start then keeps the remote in safe mode, still on the cable[^r-one-safe-install].

**An install cut off by a power loss does not run again by itself.** The status byte is a byte of data memory,
`0x100`, which a power loss loses, and safe mode clears it at any start that was not the `RESET`
instruction[^r-one-status-byte][^r-one-safe-start]. So such a remote comes up in safe mode, its application
failing the check, and a host sets the byte to 2 and restarts it again; the stored copy is never erased by an
install, so it is still there to copy[^r-one-safe-install]. 4 is treated as 2, and 7 as 6, only across a `RESET`;
which restart would leave a 4 behind is not read[^unchecked]. This said 4 is treated as 2 "so an install cut off by a
power loss runs again at the next start"<!--superseded--> until the byte was read to be data memory.

**A status byte of 6 copies the application onto itself after erasing it**: 6, and 7 treated as 6, takes
`0x020000` as the source, and the source is erased before the copy starts, so by the image it leaves an erased
application and a remote that stays in safe mode. It has not been done to a remote[^r-one-safe-install][^unchecked].

**So a host installs an application in three steps**: write the image to the stored copy at `0x3D0000`, set
the status byte to 2 with `WRITE_MISC` selector 6, and restart. That is Logitech's own sequence for this skin,
which also writes the safe mode configuration at `0x002000`[^r-one-install-client]. The stored copy
can be read like any other flash, and its header states its version, so which application a remote would
reinstall is readable[^s4][^s88]. **This library takes the route on the Harmony One since decision 62**: the
staging write reaches the stored copy's own 128 KiB, `0x3D0000` to `0x3F0000`, and nothing else above the
configuration's ceiling of `0x3D0000`, watching the blocks on both sides; the status byte is only ever set to 0 or
2, and the RAM write refuses its address; the install is asked of 3.4 running its application and of safe
mode[^d62][^t-one-install]. The application read back from `0x020000` afterwards is what shows the install, since
safe mode's copy checks nothing; a stored copy that does not verify is not copied from, [memory.md](memory.md).

**All three steps work from the running application as from safe mode**, on 3.4:

* **The status byte.** The application's `WRITE_MISC` selector 6 is the same store as safe mode's: the packet's
  third byte must be 0 and its fourth is stored into data memory `0x100`, the byte safe mode's install reads, so
  `A3 06 00 02` sets 2 in either mode. `READ_MISC` selector 6 with an index of 0 answers the byte in either
  mode[^r-one-status-byte]. **Neither mode tests the value**: 6 and 7 are stored as readily as 2, and a packet whose
  third byte is not 0 stores nothing and is acknowledged all the same, so only a read back shows what the byte
  holds[^r-one-status-byte]. Selector 7 writes any byte of data memory, `0x100` among them, [usb.md](usb.md).
* **The stored copy's place.** Read, erase and write take `0x3D0000` to `0x3F0000` in both modes: the one
  classifier in each image sends every top byte below `0x40` to the external flash with no ceiling below the top of the part, and the
  bit that guards a write is tested only below `0x020000`[^r-one-copy-place][^s192]. An erase is one sector erase
  command at the address, through a window of one 64 KiB page; the part's sectors there are 64 KiB by Logitech's
  table for it, which the measured erases of a configuration's blocks agree with, [memory.md](memory.md#external-flash-4-mib-parallel-nor).
  So an erase at `0x3E0000` stops at `0x3F0000`. **An erase at `0x3F0000` is accepted too**, in both modes, and
  takes the block above the stored copy[^r-one-copy-place].
* **The restart.** The application's escape 2 or 3 sets a flag that its main loop turns into a short wait and
  `RESET`, and nothing on that path writes the status byte; the bootloader that runs next writes neither the byte
  nor the `RCON` bit that tells a `RESET` apart, so safe mode starts with the byte kept and
  installs[^r-one-restart][^r-one-safe-start].

**Logitech's client never asks for safe mode.** It writes firmware to a remote running its application when the
remote's version is behind, and to a remote it finds in safe mode whatever its version, through the one template,
which has no test of the mode[^r-one-install-client][^r-one-client-mode]. The 3.4 package itself states that it is
for the application and for safe mode, and not for the bootloader or a test mode[^r-one-package-types]. **Their
configuration write for this skin sets the byte to 2 before its restart as well**,
[the command reference](../../usb-protocol/commands.md#a-configuration-write-in-order), so by the image a restart
after one of their configuration writes is an install from the stored copy too; that has not been watched on a
remote[^r-one-client-mode][^unchecked].

**Their install for this skin sends three requests this library's does not.** Its template opens with
`WRITE_MISC` selector `0x0A`, entry point 9, which the Harmony One ignores along with the whole
selector[^s97]; it drops the cached region descriptors before the erase, `A0 02`, which the configuration write
sends because a One runs its configuration in place out of the flash being erased, and the stored copy at
`0x3D0000` is not run from; and after many of its requests it sends `B2 00`, a read its template comments as a
way around a fault of one Mac host between two requests that are answered alike[^r-one-install-client]. This
library's install sends none of the three, and its 3.4 went over the stored copy and was installed from it, read
back out of the processor byte for byte, and repaired from safe mode, on a Mac host[^t-one-install-runs].

### Which screen the 3.4 firmware draws

A screen held in a Harmony One's configuration is shown because the configuration's own instructions ask
for it. The firmware itself picks a screen out of a configuration by number exactly once, for one status
message; the other status messages it raises on its own come from a small status library or from its own
code[^s408]. The detail,
for anyone writing a configuration, counts over the 78 screens at the head of every compiled configuration's
mode table:

**Which of the 78 the 3.4 firmware draws by number**: one. A mode becomes current only from an `0x7E` operand, the
mode stack (a mode that was current) or base slot 4, and base slot 4 is walked only for status code 9, "LCD Module
Failed", after the licence check passed and while the configuration's verdict stands, so its key 9 (mode 19 in
every compile) is the one screen the firmware takes from a configuration; codes 0, 26 and 27 are drawn from the
status container at `0x002000` when it verifies and by the firmware itself otherwise, 25 is unreachable as read,
and no caller raises the other 25. Of the head the configuration's own instructions enter modes 0, 1 and 9 (Low
Battery, USB Connected, the charging problem) and no instruction the readers locate enters modes 2 to 8; on the
sixteen compiles of skin 54 all 38 others are entered by the configuration, 30 from a key or touch, two Remote
Assistant screens from the start and six blank screens by timers. Above the head one device list per compile is
named by no enter at all. Harmony One 3.4 only; computed jumps, `FSR` writes and a computed `0x7E` not excluded[^s408].

## The command handlers

What each command of [the command table](../../usb-protocol/commands.md#the-command-table) runs in the 3.4
application. A handler sets the state variable and parses its arguments, and the main loop does the work
later[^s19][^t-usb-firmware].

| command | name | state | handler |
|---|---|---|---|
| `0x10` | GET_VERSION | 1 | `0x264B4` |
| `0x30` | WRITE_FLASH | 2 | `0x264C2` |
| `0x50` | READ_FLASH | 4 | `0x2650C` |
| `0x70` | START_IRCAP | 5 | `0x26556` |
| `0xD0` | ERASE_FLASH | 8 | `0x2657A` |
| `0xA0` | WRITE_MISC | 9 | `0x26626` |
| `0xB0` | READ_MISC | 10 | `0x2671E` |

**There is no `0x05` case**, the escape's internal continuation the Harmony 600, 650 and 700 dispatch. The
state variable is at `0x284`, and while a flash write is in progress the dispatch goes to a two entry chain
accepting `0x40` and `0xF0`, at `0x26752`[^s19][^t-usb-firmware].

## A state write's walk

**The 3.4 application walks a variable's transitions as the Harmony 600 and 650's 0.2 builds do**, instruction for
instruction with its data moved, [state.md](../../config-format/state.md#which-transitions-a-write-fires): every
transition tested in record order and every match fired, `-2` and `-3` on `from` and on `to` alike, a lead byte with
bit 7 ending the walk, each match appended to the action queue of forty instructions, an all zero instruction
dropped, and what one instruction appended run next. The walker is at `0x2A37A` and the setter at `0x2A598`, called
from the dispatcher's arm at `0x24F86`, which copies the silent flag `0xE24` for it and clears the flag when it
returns; the append is at `0x24CD6`, its limit test at `0x24B00`, the ring `0xE29` to `0xEA0`, and the main loop's
pop at `0x24DCC` and rotation at `0x24E08`. It has no skip for a count of `0xFFFFFF`, as 0.2 has none, and its
setter toggles no port pin around the walk as the arch 14 setter does[^t-transition-walk].

## The configuration's constants

What the firmware does with two things a configuration states as numbers: the `0x3F` instructions of band `0xC0`
and the groups of the parameter block, base slot 15. The format of both is the configuration format's,
[the action language](../../config-format/actions.md) and [state](../../config-format/state.md#base-slot-15-the-parameter-block).

**Where the configuration starts is never a literal in the application**: no `0x002000` or `0x040000`
reaches `TBLPTRU` anywhere in the 3.4 image, so the base arrives in a variable, and a search for the
constant finds nothing to follow[^s118].

### The `0x3F` band `0xC0`

Confirmed on two configurations and two images, 106 uses each. The operand carries three
fields, `{ bit 0; bits 1 to 3; bits 4 to 8 }`, and the third is a five bit selector, so selectors 0 to 15 arrive
with high byte `0xC0` and 16 to 31 with `0xC1`. The handler accepts fifteen values and drops the other seventeen,
and the configurations use exactly the fifteen[^s102]:

| selector | what it does | uses per configuration |
|---|---|---|
| 17 | sets the **display's light level**: bits 1 to 3 choose one of eight states, bit 0 fades rather than snapping. States 2 to 5 take a level from base slot 15 group 1 and a pair of device levels from group 9, state 6 chooses the state from the measured band, states 0 and 1 turn it off[^s103] | 68 |
| 0 to 12 | sets channel `selector` of the I2C device at address `0x60` to the two bit value the byte table past base slot 15 group 9 states, for bits 1 to 3 being nonzero[^s106] | 36 |
| 16 | enables that device, `LATC` bit 5, set when bits 1 to 3 are nonzero[^s106] | 2 |
| 13 to 15, 18 to 31 | nothing: the handler falls to its exit | 0 |

64 of the 68 are selector 17 state 6 without a fade. **The band's uses are identical in both configurations**, one
of which has five devices and eight activities where the other has one and one, so nothing here varies with what
the remote is set up to control. **They are the compiler's fixed initialisation of the device at `0x60`**, one pass
setting each channel off and one setting each on, and the firmware itself never enables that device: it only
switches it off at shutdown. So a configuration that omits them leaves the device disabled[^s106]. What the device
is, is on [the Harmony One's hardware page](../../remotes/harmony-one/hardware.md); the base slot 15 groups are
[below](#base-slot-15s-groups).

### The `0x3F` band `0xF0`: what the remote keeps of the settings set on it

The band's handler switches on the operand's high nibble and stores the low byte, the value, in a variable of the
firmware's own data memory; six nibbles reach it and the rest do nothing[^r-one-band-f0]:

| nibble | where the value goes | at start | what reads it |
|---|---|---|---|
| 0 | a byte at `0xE10` | 75 | the routine that posts a press of the input whose code it keeps at `0x2FB` starts a countdown of ten times the value after the press |
| 1 | a byte at `0xF0D`, then a routine that sets a mode of another device on the remote's bus, at bus address `0x15` | | not followed further |
| 2 | nothing: the case returns | | |
| 3 | **the sound gate** at `0xE12`: the tone generator plays nothing while it is 0[^s74] | 1 | `0x75` |
| 4 | a byte at `0xE11` | 75 | the routine that posts a press of the input whose code it keeps at `0x202`, which the touch panel's start clears, starts a countdown of ten times the value after the press |
| 5 | **the screen's sensitivity**: the value becomes bits 8 to 11 of a sixteen bit word the firmware sends to the device behind the touch panel, kept low byte first at `0x209` and `0x20A`, the word's other twelve bits kept[^r-one-sensitivity-word] | the word the device answers with at start, `0x0081` where it does not answer, which holds 0 there, Medium's value | the device |

The starting values of nibbles 0, 3 and 4 are written by one routine of the start, and the device's word is
read by another; nibbles 0, 3, 4 and 5 have no writer but those and the band. **Nothing in the image copies any of
them to flash, and nothing reads them back from it**, so a value a configuration or a person sets lasts until the
next start[^r-one-band-f0]. Which input each countdown serves and what
either ends in is not read[^unchecked]. The screen's sensitivity is the device's own register: the firmware reads
it at start, keeps the last level sent at `0x21B` until the next start and reads that copy nowhere but in the
send, and whether the device keeps a level across the loss of power is not read[^unchecked].

**A level sent from the start list reaches a word read off the device.** The start reads the device's word at
`0x28AD8`, and the executor that runs queued instructions one a turn is called from one place only, `0x28B32`, later
in the same routine[^s238], so every instruction of a configuration's start, base slot 8's leading list and the lists
it calls, runs after the word is read: a `3F F5vv` there sends the level with the device's own other twelve bits, as the
picker's does[^r-one-sensitivity-word]. No compile of Logitech's sends one at start.

**What Logitech's compiles do with the band**, two of them read whole[^r-one-band-f0-compiles]: the start list
sets nibble 0 to 100 and ends with a call of a list that sets the sound gate to 1 and writes 0 into the
configuration's button sound variable; the two lists of Options' sounds row set the gate to 0 or 1 and write the
variable to match; the five lists of the sensitivity picker each send one level, `0x08`, `0x0C`, `0x00`, `0x04` and
`0x07` from Very Low to Very High, and enter that level's confirmation, so the configuration keeps no record of the
level picked; nibble 1 is set to 0 or 1 in nine lists, four of them after a test of firmware variable 13;
and nibble 2 is written three times, which does nothing on this image. Nothing sets nibble 4.

### Base slot 15's groups

From the routines that read them. Every default is a literal in the firmware, used when a group's length does
not match, [state](../../config-format/state.md#the-firmware-demands-the-lengths)[^s44][^s103]:

| group | what it is | the Harmony One's values | default |
|---|---|---|---|
| 0 | the display light fade's per step delay | 44 | 50 |
| 1 | entries 2 to 5 are four display light levels, 0 to 27; entries 0 and 1 are read and discarded | 38, 38, 20, 20, 26, 26 | 9, 16, 24, 27 |
| 4 | three threshold pairs, two apart, turning the four sample sum of analogue channel 1 into a band 0 to 3 with hysteresis | 96, 98, 308, 310, 768, 770 | none |
| 5, 6 | two measurement to level curves over analogue channel 0, eight levels, chosen by the charger input on `PORTB` bit 1: group 6 when it is clear | 3000 to 4051, and 3000 to 4170 | none |
| 7 | a timeout in seconds, handed to the one second scheduler | 0 | 10 |
| 9 | four pairs at four bytes a band, both halves sent to the I2C device at address `0x60` as its registers 2/3 and 4/5; band 3's pair is past the declared entries | 16, 16, 64, 64, 128, 128, then 255, 255 | 64 |

A level above 27 is **silently refused** by the setter, which a writer has to respect: 27 is the number of
distinct `CVREF` voltages the part can produce, and the ladder that maps a level to one is in the
firmware[^s103].

**Groups 5 and 6 are battery millivolts.** The value walked against them is
`mean * A + ((mean * B) >> 16)` where the mean is eight samples of analogue channel 0 and `A` and `B` are two
`u16` in the remote's own internal page `0xFF`, giving 4.284 mV a converter count, and the firmware compares
the result against the literal 3400[^s105]. The same routine answers the hardware feature read's battery detail, so
a reading over USB is in the curve's unit[^t-battery]. The level, state variable 9, is the curve walked pair by pair
from level 0: a reading at or below a pair's first value stops there, between its two values it goes up one only where
the level is already above, and above the second it goes on, eight pairs at most. Logitech's compiles enter Low
Battery where `2 >= variable 9`, so with their curve Low Battery shows at or below 3674 mV,
[the compiler page](compiler.md)[^t-battery]. **The level only moves one way at a time**: after the walk the firmware
keeps the level it had wherever the answer is lower and the charger is present, or higher and the charger is absent,
so off the charger the level never rises and on it never falls, and level 2 is left above 3704 mV on the charger
alone. With the charger absent and a flag at `0x119` set it keeps the level without measuring at all[^r-one-battery-clamp]. The 3400 comparison is made only where the charger input reads absent;
below it the main loop's sleep takes a path of its own that waits for the charger and only then restarts the remote,
which is what the flag is for[^t-battery]. The thirteen two bit fields are channels of the I2C device at
`0x60`, whose part is not identified: thirteen channels of three states, two eight bit level registers, an
enable pin and no readback[^s106], [the hardware page](../../remotes/harmony-one/hardware.md).

## Not checked

* **A restore of a configuration through safe mode**, a write of it while the remote is in safe mode. The code
  for it is read, and a read of the configuration in safe mode has been performed, [above](#what-runs-at-a-start);
  the write has not[^unchecked].
* **The bootloader entered by "0"** on a remote[^unchecked]. This listed an install through safe mode, asked for
  from the application or from safe mode<!--superseded-->, until both ran, [installing an
  application](#installing-an-application)[^t-one-install-runs].
* **What the screen safe mode draws during an install shows**, and the routines safe mode runs where the
  programmable logic's version differs from its image[^unchecked].
* **What the programmable logic does**, and when its image is loaded into it[^unchecked].
* **Any firmware but 3.4** on this architecture[^unchecked].

[^s3]: Read in the firmware. [Section 3](../../../docs/findings.md#s3)
[^s1]: Read in the firmware. [Section 1](../../../docs/findings.md#s1)
[^s10]: Read in the firmware. [Section 10](../../../docs/findings.md#s10)
[^s23]: Measured on a unit. [Section 23](../../../docs/findings.md#s23)
[^s189]: Read in the firmware. [Section 189](../../../docs/findings.md#s189)
[^s206]: Measured on a unit. [Section 206](../../../docs/findings.md#s206)
[^s191]: Read in the firmware. [Section 191](../../../docs/findings.md#s191)
[^s212]: Stated by Logitech, in their client. [Section 212](../../../docs/findings.md#s212)
[^s4]: Read in the firmware. [Section 4](../../../docs/findings.md#s4)
[^s87]: Read in the firmware. [Section 87](../../../docs/findings.md#s87)
[^s88]: Measured on a unit. [Section 88](../../../docs/findings.md#s88)
[^d62]: Chosen by this project. [Decision 62](../../../docs/decisions.md#d62)
[^t-one-install]: Read in the firmware. [The test](../../../packages/remote/test/write/firmware-install-one.test.ts)
[^t-firmware-read]: Measured on a unit. [The test](../../../packages/remote/test/read/firmware.test.ts)
[^s190]: Measured on a unit. [Section 190](../../../docs/findings.md#s190)
[^r-one-safe-keys]: Measured on a unit. Play held while the battery went in put a Harmony One into safe mode, and so did OK, and a restart with no key held brought it back to its application.
[^s192]: Read in the firmware. [Section 192](../../../docs/findings.md#s192)
[^s243]: Read in the firmware. [Section 243](../../../docs/findings.md#s243)
[^s408]: Read in the firmware. [Section 408](../../../docs/findings.md#s408)
[^s19]: Read in the firmware. [Section 19](../../../docs/findings.md#s19)
[^t-usb-firmware]: Read in the firmware. [The test](../../../tests/usb_protocol/test_usb_firmware.py)
[^t-transition-walk]: Read in the firmware. [The test](../../../tests/firmware/test_transition_walker.py)
[^unchecked]: Not checked.
[^s106]: Read in the firmware. [Section 106](../../../docs/findings.md#s106)
[^s44]: Read in the firmware. [Section 44](../../../docs/findings.md#s44)
[^s105]: Read in the firmware. [Section 105](../../../docs/findings.md#s105)
[^s102]: Measured in configurations. [Section 102](../../../docs/findings.md#s102)
[^s103]: Read in the firmware. [Section 103](../../../docs/findings.md#s103)
[^s295]: Read in the firmware. [Section 295](../../../docs/findings.md#s295)
[^s118]: Read in the firmware. [Section 118](../../../docs/findings.md#s118)
[^r-one-band-f0]: Read in the firmware. The Harmony One's 3.4 image: the band handler at `0x24EE2`, an `XORLW` chain on the nibble at `0xEB8` storing the value at `0xEB9`, nibble 0 to `0xE10` at `0x24F00`, 1 to `0xF0D` and `0x233EE` at `0x24F06`, 2 a `RETURN` at `0x24F22`, 3 to `0xE12` at `0x24F14`, 4 to `0xE11` at `0x24F0E` and 5 to `0x21B` and `0x25FD0` at `0x24F1A`; the starting values at `0x24BCA`, called from the start's sequence at `0x28A0E`; `0xE10` read at `0x2BF44` and `0xE11` at `0x25F60`, each multiplied by ten into a countdown after the press is posted; `0x25FD0` putting `0x21B` into the low nibble of `0x20A` and sending `0x209` and `0x20A` with `0x60` through `0x25926`; `0x26038`, called from the start's sequence, asking the device for its word into `0x209` and `0x20A` through `0x23262` and `0x2B90A`, `0x0081` where it does not answer. Every reference to the six variables in the image is one of these.
[^r-one-band-f0-compiles]: Measured in configurations. Two Harmony One compiles of Logitech's for two different sets of devices, every action list read for a `0x3F` instruction of band `0xF0`: base slot 8's leading list calls the start list, which holds `3F F064` and ends with a call of `[write the button sound variable 0, 3F F301]`; Options' sounds row's two lists `[75 0FCA, 3F F300, variable := 1, 07 FFF7]` and `[75 0FCA, 3F F301, variable := 0, 07 FFF7]`; ten lists `[75 0FCA, 3F F5vv, 7E confirmation]`, two for each of the five levels; nibble 1 with 0 or 1 in nine lists on each, four of them after `71 000D`; `3F F200` twice and `3F F201` once on each, two of the three after `71 0010`.
[^s74]: Read in the firmware. [Section 74](../../../docs/findings.md#s74)
[^r-one-sensitivity-word]: Read in the firmware. The Harmony One's 3.4 image: `0x25FD0` keeps `0x209` whole and the high nibble of `0x20A`, and puts `0x21B` into the low nibble of `0x20A`; `0x26038`, called at `0x28AD8`, writes the device's two bytes to `0x209` and `0x20A`, or `0x81` and 0 at `0x260D4` where it does not answer; the executor at `0x24DCC` has one caller, `0x28B32`, later in the same routine.
[^s238]: Read in the firmware. [Section 238](../../../docs/findings.md#s238)
[^t-battery]: Read in the firmware. [The test](../../../packages/remote/test/read/battery.test.ts)
[^r-one-battery-clamp]: Read in the firmware. The Harmony One's 3.4 image: the level routine at `0x23882` returns the level at `0x111` without measuring where `PORTB` bit 1 is set and `0x119` is not 0 (`0x23882` to `0x2388E`); after its walk, `0x2391A` to `0x23936` put the level at `0x111` back in place of the walk's answer where the bit is clear and the answer is lower, and where the bit is set and the answer is higher. The bit reads clear while charging, section 105.
[^r-one-boot-keys]: Read in the firmware. The Harmony One's 3.4 bootloader, internal page `0xFE` `+0x0000`: the loop at `0x002C` scans at `0x0046` through `0x08D8`, where code `0x19` only adds a delay, checks the logic at `0x006E` through `0x00D8` (external `0x020024` neither 0 nor `0xFF`), and scans again at `0x0078`: `0x0E` keeps the programmer, `0x1E` is `GOTO 0x100A` at `0x009E`, and otherwise the mark test at `0x01FE` leads to `GOTO 0x100A` at `0x00A8` or the programmer at `0x00C4`. Its scan at `0x08D8` finds the row by a binary search over the drive masks and the column by the lowest return bit, code `8 * (row - 1) + column`, with the same literals and register operations as safe mode's at `0xA558` and the application's at `0x2BD5C`; the application stores the code at `0x2BED2` and raises `0x80` with it at `0x2BF34`, so it is the configuration's key code.
[^r-one-safe-start]: Read in the firmware. The Harmony One's 3.4 safe mode, internal page `0xFE` from `+0x1000`: the start at `0x6328` calls `0xB100`, which clears the status byte through `0xB1D2` unless `RCON` bit 4 shows a `RESET` instruction (`0xBFFE`); the install at `0x6802` from `0x63A2`; the logic checks at `0x6780` and `0x58BE`; the scan at `0x63F6` and the switch at `0x6400`, codes `0x25`, `0x1C` and `0x1E` staying at `0x6460`; the application check at `0x6746` and the jump to `0x02000A` at `0x6418`. Staying, the loop at `0x6718` serves USB until the flag `0x66A`, set by the escape's 2 or 3 at `0x7D9E`, and then executes `RESET` at `0x6742`. `WRITE_MISC`'s switch at `0x7F5C`: 6 stores the status byte at `0x7F90`, 2 clears the cache flags at `0x7F7A`; `READ_MISC` 6 reads it at `0x855C`. The application's start at `0x2C85C` clears the byte unless the start was a `RESET`, tested at `0x2E92A`.
[^r-one-safe-install]: Read in the firmware. The Harmony One's 3.4 safe mode: `0x6802` reads the status byte through `0xB1C6`, treats 4 as 2 and 7 as 6 and returns on any other value, stores 4 or 7, erases external `0x020000` and `0x030000` through `0xB6AC` and the programmer's sector erase at `0x9D6A`, copies `0x10000` words to `0x020000` from `0x3D0000` for 2 and from `0x020000` for 6, reading through `0xA968` and programming through `0xA8BC`, and stores 0 at `0x69BA`. No checksum of the source is computed before the erase.
[^r-one-three-keys]: Read in the firmware. The Harmony One's 3.4 images: the application's restart test at `0x2BD10`, called from its keypad routine at `0x2BE70`; the bootloader's at `0x0890`, ending in `RESET` at `0x08D4`, and safe mode's at `0xA510`, ending in `RESET` at `0xA554`, each with no call or jump to it in its image. Each tests codes `0x25`, `0x1C` and `0x0E` held together. A computed jump was not excluded.
[^r-one-install-client]: Stated by Logitech, in their client. MyHarmony's firmware upgrade template for skin 54, which maps region 2, normal mode, to `0x3D0000` and region 3, the embedded configuration, to `0x002000`, and sends `WRITE_MISC` selector 6 with 0, the cache drop, the erase and the writes, `WRITE_MISC` selector 6 with 2, a read of the status byte, and the escape's restart; and the client's map from a package phase's type to a region, `Firmware_Main` to 2 and `Configuration_Static` to 3.
[^r-one-status-byte]: Read in the firmware. The Harmony One's 3.4 application: `WRITE_MISC`'s chain at `0x2666C` sends 6 to `0x266CC`, which moves the packet's third byte to `0x102` and its fourth to `0x103` and calls `0x2CA4C`, five instructions storing `0x103` into data memory `0x100` when `0x102` is 0; its only callers are that arm and the start's clear at `0x2C878`, and its store at `0x2CA52` is the only direct write to `0x100` in the image. `READ_MISC`'s chain at `0x26D0C` sends 6 to `0x26D3E`, which answers `0x100` through `0x2CA40` when the index byte is 0 and 0 otherwise. Safe mode, internal page `0xFE`: the arm at `0x7F90` takes the same two bytes into the same two variables and calls `0xB1D2`, the same five instructions; `0xB1C6`, the same as `0x2CA40`, is what the install at `0x6806` and `READ_MISC` 6 at `0x855C` read. No arm tests the value.
[^r-one-copy-place]: Read in the firmware. The Harmony One's 3.4 application: the classifier at `0x2637A`, called by the write, read and erase handlers at `0x26504`, `0x2654E` and `0x265A4`, admits a top byte of `0xFE` or `0xFF` as internal and any other below `0x40` as external, with no other bound; the erase at `0x265CE` sets the page register at external `0x020025` to the top byte less three, forces the top byte to `0x13` and calls the library's erase gate at `0x01E00E` through `0x2DECA`, which sends one sector erase command, and tests `0x020000` only to clear the low write bit at `0x26612`; the write at `0x268A4` tests that bit only below `0x020000`. Safe mode, internal page `0xFE`: the classifier at `0x7CAC` with the same `0x40`, the erase at `0x7ED2` and the write at `0x814E` with the same page register and window and no other test.
[^r-one-restart]: Read in the firmware. The Harmony One's 3.4 application: the escape at `0x2642E` sets `0x32C` for 2 or 3 at `0x2646C`; the main loop at `0x28C30` makes that mode 3, which at `0x28D2A` sets a timeout through `0x2CCAC`, ticks it with `0x2CB86` until it expires, calls `0x2CB80` and executes `RESET` at `0x28D4C`, none of them a writer of `0x100`. The bootloader, internal page `0xFE` from `+0x0000`: no write of data memory `0x100` decodes in it, its initialised data table at `0x002A` is empty, and it touches `RCON` only at bit 7, at `0x0B06`. Safe mode's start at `0x6328` runs before its own data initialisation, and its one clearing loop, at `0xB0E8`, is given only the USB registers from `0xF4D` and the byte `0x65C`. A write through a computed `FSR` was not excluded.
[^r-one-client-mode]: Stated by Logitech, in their client. MyHarmony's update manager, `IsFirmwareUpgradeRequired`, which updates a remote in safe mode whatever its version and otherwise one whose version is behind, and asks for no change of mode; the firmware upgrade template for skin 54, none of whose steps tests the mode; and the user configuration template for skin 54, which writes the status byte 0 before its erase and 2 after its writes, reads each back, and ends with the escape's restart where the file asks for one.
[^r-one-package-types]: Stated by Logitech. The 3.4 package's `Region_2.EZUpgrade`, whose intended versions name architecture 12, skin 54 and flash `0x1F:0xC8` with software type 0 and, again, with software type 4, and whose list of versions it is not for names architecture 12 with software types 3 and 1.
[^t-one-install-runs]: Measured on a unit. [The test](../../../packages/bench/test/harmony-one/one-install-runs.test.ts)
[^s97]: Read in the firmware. [Section 97](../../../docs/findings.md#s97)
