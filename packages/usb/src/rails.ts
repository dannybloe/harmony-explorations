/**
 * The write rails, in the library rather than in the user interface.
 *
 * That placement is the whole point. A rail enforced by a dialog box is enforced until somebody
 * writes a script; a rail enforced here is enforced for every caller. `CLAUDE.md` states these as
 * absolute, and the reason they are absolute rather than cautious is that the devices are
 * irreplaceable and the service that made them can be withdrawn without notice: there is no
 * dependable way back from a bad write, only a dump taken beforehand. (This said "Logitech's
 * recovery servers are gone", which is wrong and `CLAUDE.md` corrects it: the MyHarmony service
 * answered on 7 August 2026 and compiled a config. The classic service is the one that is gone.
 * The rail does not change, because the half that carries it is that a remote is irreplaceable.)
 *
 * Nothing in this module talks to a device. It answers one question, "is this write allowed", and
 * the answer is no unless every condition is met.
 */

import {
  ESCAPE_END_SESSION,
  ESCAPE_RESET,
  ESCAPE_SUB_COMMANDS,
  MISC_RESTART,
  REPORT_SIZE,
  RESTART_START_LEARN,
  RESTART_STOP_LEARN,
  SOFTWARE_TYPE_SAFE_MODE,
  START_IRCAP,
  STOP_IRCAP,
  WRITE_MISC,
  readVersion,
} from './protocol.ts';
import { compareIntendedVersion } from './compatible.ts';
import { sameUnit, unitIdentityFromSerial } from './identity.ts';
import { checkFirmwareImage } from './firmware.ts';
import { delaySettingsOf, delayTablesOf, predictStoreAfter } from './settings.ts';
import { TRAILER_CHECKSUM_OFFSET, trailerChecksum } from './trailer.ts';
import type { SettingWrite } from './settings.ts';
import type { Compatibility, StatedVersion } from './compatible.ts';

/**
 * A change to a remote refused by one of the checks every write passes: a switch not set, a remote that is not
 * on the list of remotes that may be written nor the unit of the adoption record a write was given, or
 * an address, a length or a file outside what may be written. Each
 * check runs before the command it judges is sent, so that command did nothing; but a write is many commands, and
 * a refusal part way through (of a later block, or of the restart) leaves what was already written in place. Read
 * the remote back before doing anything else when one is thrown after a write began.
 */
export class RailError extends Error {}

/**
 * The base of the user config region, per architecture. A write outside it is refused here.
 *
 * These are not guesses: they are where each architecture's user config is stored, and the
 * firmware itself reads the container from there.
 *
 * **This floor is what keeps a mistyped address away from the safe mode image, and on arch 14 it is
 * the only thing that does.** The Harmony One's firmware has an interlock of its own, section 175: a
 * write below `0x020000`, where safe mode lives at `0x002000`, needs a bit that is set at boot and on
 * every main loop pass, and only an ERASE_FLASH below `0x020000` clears it. So a stray low write there
 * does nothing. **Do not read that as cover.** Arch 14 has no such bit in either write executor, the
 * ordering that would let a low write slip through the Harmony One's interlock is unread, and section
 * 175 records two confident readings of this same bit that were both wrong. Losing safe mode is what
 * section 118 measured turning a recoverable remote into a stranded one, so the floor refuses rather
 * than reasons.
 */
export const CONFIG_REGION_BASE: Readonly<Record<number, number>> = {
  // **Arch 8 (Harmony 880 and 885): the user configuration at `0x020000`**, added when arch 8 became a
  // flash block target under decision 30. The application's own start check reads its
  // configuration from here, `reference/architectures/harmony-880-885/memory.md`, and both bench 885s
  // were read from here, the `TPTP` cookie at this address. **This floor matters more here than on any
  // other architecture**, because the firmware's own floor is `0x010000` and nothing above it: the
  // running application sits in the 64 KiB directly below this address, in the same flash part, and an
  // erase or a write there is carried out with no condition, `usb.md` "Erasing flash" and "Writing
  // flash". So this row is the only thing between a mistyped address and the code the remote runs.
  8: 0x020000,
  9: 0x820000, // Harmony 525
  12: 0x040000, // Harmony One
  14: 0x030000, // Harmony 600 and 700
  // **The arch 9 row landed on 5 September 2026, section 267.** This carried no entry and said the
  // erase block size "is the other half and is unmeasured. Both land together or neither does."<!--superseded-->
  // The block size is read now, out of the 525's own application image: its external flash driver
  // sends the SPI opcode `0xD8`, a 64 KiB block erase, and nothing masks the address, so the
  // granularity is the part's. All three tables gained a row in the same commit, which is what that
  // sentence asked for.
  //
  // **A Harmony 525 keeps its configuration at `0x820000`** with the application firmware at
  // `0x810000` and the safe mode image at `0x800000` directly below it, `reference/architectures/harmony-5xx/memory.md`.
  // Those neighbours are the reason the arch 9 rail matters more than arch 12's rather than the
  // same: section 267 read the erase and write handlers and **the firmware bounds them to the flash
  // part and nowhere finer**, so every one of the eight blocks is reachable, including both firmware
  // images. Arch 12 (Harmony One) has section 192's classifier ceiling and section 175's bit doing
  // some of this work in the remote; arch 9 (Harmony 525) has nothing there, and this table is the
  // only thing in the way.
  //
  // **Three constants were still not a write target**, and that held for exactly one day. This said
  // `ARCHITECTURES_WITH_A_WRITE_TARGET` "is `[12]` and this commit does not change
  // it"<!--superseded-->, on the ground that what these rows buy is a refusal naming the missing
  // demonstration rather than a missing number. Section 269 performed the demonstration on 6
  // September 2026 and the list was `[9, 12]`, and `[9, 12, 14]` since section 281. The distinction the wording was drawing is still the
  // right one and is easier to see now that both halves have happened: the rows say where a write
  // would be bounded, the list says whether anything may write, and the rows did not move when the
  // permission did.
  //
  // **The erase granularity is measured on the part since that run**, which is what the rows above
  // could only predict: the blocks either side of `0x820000` were read before the erase and again
  // after it and are byte identical, so a 64 KiB request is a 64 KiB erase on this chip.
};

/**
 * Architectures that have a write target at all.
 *
 * Nine remotes are on the bench: a programmed Harmony One, a Harmony 600, a spare Harmony One, a
 * Harmony 525, since 27 August 2026 a Harmony Touch, a Harmony 350 and a Harmony 300, none of which
 * this library can even open, since 27 September 2026 a Harmony 650, and since 29 September 2026 a
 * Harmony 700. **Three units may be
 * written to**: the spare Harmony One, which is arch 12, and the Harmony 525, which is arch 9, by
 * the decision of 5 September 2026, and the Harmony 650, which is arch 14, by the decision of 27
 * September. **Five since 29 September 2026**: the Harmony 600 and the Harmony 700, both arch 14, by
 * the decision of that day. The everyday Harmony One is excluded by name. This said "the 600
 * because it is the only arch 14 remote in existence here"<!--superseded--> and that "arch 14 has no
 * write target"<!--superseded--> until the 650 arrived, which was exactly the condition it named for
 * reopening: a second arch 14 remote.
 *
 * **This list says nothing about which arch 14 unit is on the cable**, and that is the part to read
 * twice. The 600 and the 650 report the same product id and architecture, so this list cannot tell
 * them apart; `assertUnitIsPermitted` can, from the identity block read off the unit, and a
 * permission naming one unit's record refuses every other. So the unit check is the rail that
 * carries each exclusion, on arch 12 separating the spare from the everyday One and on arch 14 a
 * write meant for one unit from the other two. Section 281.
 *
 * **Arch 9 was added on 6 September 2026, on a decision of that day, for the block rehearsal.** It had been
 * permitted since 5 September and refused by this list, which is the distinction the module rests
 * on: permission is not capability, and section 267 supplying every constant a write needs did not
 * change the answer either. What changed is that the demonstration was authorised, and it is the
 * same shape as arch 12's first write, section 222: one erase block of the remote's own bytes,
 * written back unchanged, against a region dump read off that unit and compared byte for byte first.
 *
 * **Two things this list used to gate that it deliberately no longer does, because adding arch 9
 * would have opened them unasked.** Both are now refused by a check of their own rather than by this
 * list being short, so the widening does not travel:
 *
 * * the **reset escape**, `0x02`, which reboots the remote. `assertResetAllowed` checks
 *   `ESCAPE_SUB_COMMANDS` at runtime, and arch 9 has no row there because nothing has read its
 *   escape dispatcher. That check had been removed as unreachable, which it was while this list was
 *   `[12]`; it is reachable now, which is exactly why it is back.
 * * the **RAM write**, `WRITE_MISC` selector `0x07`, which goes through
 *   `ARCHITECTURES_WITH_A_RAM_WRITE_TARGET` instead. Arch 9's selector 7 executor is unread.
 *
 * So an architecture arriving on this list gets the flash block path and nothing else, and each
 * further path is a decision with its own evidence rather than a side effect of this line.
 */
export const ARCHITECTURES_WITH_A_WRITE_TARGET: readonly number[] = [8, 9, 12, 14];
//
// **Arch 8 (Harmony 880 and 885) joined under decision 30**, which permits the two bench 885s, unit A
// first. The same shape as arch 9's arrival: it buys the flash block path and nothing else. The reboot,
// the invalidate and the RAM write keep their lists, which did not hold 8 until the whole configuration
// write was read for it, so `rehearse-block.ts` was the one way in until then. **Which unit is on the cable is still the unit
// check's**, since every arch 8 model reports one product id: the 880, 885, 880 Pro, 720 and 785 alike.
// Two hazards this platform adds and the tables above hold: the firmware bounds an erase and a write from
// `0x010000` up by nothing, and it runs from the same flash part as its configuration.
//
// **The write end joined later, under the same decision, through the lists of its own paths**: arch 8 is on
// the reset list and the invalidate list below, each for the one command its own comment names, so
// `write-config.ts` can end a write the 885's way. Selector `0x0A` has no sender in this package at all,
// the update status byte is written only behind the reinstall and staging rails, which hold no arch 8
// row, and the RAM write list does not move, so the three steps that hang or overwrite an 885 stay
// unreachable whatever this list says. `rails.test.ts` asserts each refusal with every door open.
//
// **Arch 14 joined on 27 September 2026, for the Harmony 650**, section 281. The decision: a
// second hand Harmony 650 arrived, arch 14 like the 600, and may be reprogrammed freely. The 600 was
// excluded by name until the decision of 29 September 2026 admitted it and the Harmony 700, and it is
// **the identity check** that holds each unit's line, not this list, since both remotes are arch 14
// and both enumerate as `0xC122`: a permission names one unit's record, and the 600's identity block
// differs from the 650's, compared off both units' own internal page reads. What this admits is the flash block path and nothing else,
// the same shape as arch 9's arrival: the reboot and the invalidate have lists of their own below,
// and arch 14 was on neither, because arch 14 dispatching an escape is not the same as anybody having
// sent one to it. It joined both in section 282, each on its own reading of the 650's build.

/**
 * Architectures a config writer may **restart**, the escape's `0x02`, which is not the write list.
 *
 * Split out on 27 September 2026, section 281, and the reason is the one section 269 recorded for the
 * RAM write: arch 14 (Harmony 600, 650 and 700) dispatches the reset escape, `ESCAPE_SUB_COMMANDS`
 * has its row, so the only thing between a Harmony 650 joining the write list and a reboot command
 * nobody has sent to that architecture was the list it joined. Arch 12 (Harmony One) has had it sent,
 * section 247. Arch 9 (Harmony 525) has no escape row and `assertResetAllowed` refuses it on that
 * ground as well.
 *
 * **Arch 14 joined on 27 September 2026, section 282**, by decision, once the path had been read
 * on the Harmony 650's own build rather than only on the Harmony 700's, section 97: the escape's
 * `0x02` sets one flag, the main loop turns it into mode 3, and mode 3 waits and executes `RESET`,
 * with nothing on the way that writes program memory. The 600's bytes are identical. The unit check
 * kept a restart off the 600 until 29 September 2026, when the 600 and the Harmony 700 were admitted;
 * both have been restarted after a configuration write since, sections 301 and 303. This said the unit
 * check "is what keeps a restart off it" until 9 October 2026.
 */
//
// **Arch 8 (Harmony 880 and 885) joined under decision 30**, for the last step of
// a configuration write on the two bench 885s and nothing else. The source is the 885's application 4.4,
// read before anything was sent, `tests/harmony_880_885/test_harmony_885_write_end.py`: the parser takes the escape before
// the command switch, `0x02` sets the flag the main loop turns into mode 3, and mode 3 waits 500 ticks and
// executes `RESET`, with no reply and nothing on the way that writes flash. The processor comes back
// through the bootloader, which keeps the update status byte across a `RESET` instruction, so **a restart
// is an application install whenever that byte is 2 or 6**; nothing this package can send to arch 8 sets
// it, which is the reinstall and staging rails' refusal, and the reason `write-config.ts` sends no status
// step there. Unit B joins on the same reading; that it is the unit on the cable stays the unit check's.
export const ARCHITECTURES_WITH_A_RESET_TARGET: readonly number[] = [8, 12, 14];

/**
 * Architectures a config writer may send the **invalidate** to, `WRITE_MISC` selector `0x02`, which
 * is not the write list either.
 *
 * Split out on 27 September 2026, section 281, for arch 14's sake: the invalidate took write
 * permission and nothing else, so a Harmony 650 on the write list would have been handed a command
 * whose arch 14 executor nobody has read. **The list keeps exactly what was permitted before**, arch
 * 12 (Harmony One), where it has been sent and its effect measured, sections 247 to 251, and arch 9
 * (Harmony 525), which was reachable through the write list since section 269 and has not been sent
 * one. Narrowing arch 9 is a separate decision and this commit does not take it.
 *
 * **Arch 14 joined on 27 September 2026, section 282**, by decision, after its executor was read
 * on the Harmony 650's own build: four five byte records in data memory cleared, the verdict and the
 * container select bits cleared, and a flag set that the **next** `ERASE_FLASH` consumes. That last
 * part is the difference from arch 12 and it is not this command's effect but the erase's: the first
 * erase after a drop consumes the flag wherever it is, and if that erase is at `0x030000` it may
 * update one setting in the remote's settings store in internal program memory at `0x1EC00`, which on
 * both units read here would write nothing. The drop itself writes nothing persistent.
 */
//
// **Arch 8 (Harmony 880 and 885) joined under decision 30**, as the first step of a
// configuration write on the two bench 885s. Read in the 885's application 4.4 before it was sent,
// `tests/harmony_880_885/test_harmony_885_write_end.py`: selector `0x02` walks two cached region records at `0x163BE` and
// clears bits 2 and 3 of data `0x086`, which moves every lookup to the built in configuration until the
// next start, so the remote stops reading the region being rewritten; it answers `F0 A0`. Logitech's
// classic client sends it for a configuration on this architecture as well, stated by Logitech, in their
// client. **The parser takes five bytes whatever the length nibble**, the selector and four more, and
// `invalidateRequest` states the selector alone in a zero padded report, so the four are zeros, which
// selector 2 does not read. **Selector `0x0A`, the other Harmonys' step 2, does not exist here** and gets
// no reply; nothing in this package builds it, so this list does not reach it.
export const ARCHITECTURES_WITH_AN_INVALIDATE_TARGET: readonly number[] = [8, 9, 12, 14];

/**
 * Architectures whose data memory may be written, which is not the same list and is deliberately
 * narrower.
 *
 * `WRITE_MISC` selector `0x07` writes a byte into the data memory of a running remote. Its executor
 * has been read on arch 12 (Harmony One) and on **no other architecture**, so a RAM write elsewhere
 * is a command whose effect nobody here can state. That was covered by
 * `ARCHITECTURES_WITH_A_WRITE_TARGET` being `[12]` until 6 September 2026, when arch 9 (Harmony 525)
 * joined it for the flash rehearsal and would have taken the RAM path with it.
 *
 * **The bound above it is the other reason.** `SFR_PAGE_START` is `0xF40`, which is the PIC18F67J50
 * and 87J50 figure that arch 12 and arch 14 are; the PIC18F4550 that arch 9 is puts its registers at
 * `0xF60`, and arch 9's data memory is 2048 bytes, so an address between `0x800` and `0xF40` is
 * neither memory nor a register on that part and this rail would pass it. The lower bound is the
 * conservative one for the page, and it is not the whole story on a part with less RAM.
 */
export const ARCHITECTURES_WITH_A_RAM_WRITE_TARGET: readonly number[] = [12];

/**
 * The highest address a write or an erase may reach, per architecture.
 *
 * **Not the same as the top of the config region, and that is the point.** Arch 12's config region
 * is nominally `0x040000` to `0x400000`, which is the range the log area's own writer enforces,
 * section 47. But Logitech's client declares the remote's stored application firmware at
 * `0x3D0000`, inside that range, so the last 192 KiB of the nominal region is not spare at all.
 * A writer that trusted the nominal top would erase the firmware.
 *
 * **Measured on 9 August 2026, on a Harmony One, and it was right.** This was adopted from the
 * vendor client as an unconfirmed number, on the argument that it only makes the rail refuse more,
 * with a note to confirm it before anything relied on it. Reading the remote's own flash at
 * `0x3D0000` returns an image header with the `48 47` magic and version `0x34`, byte identical to
 * the 3.4 package's application phase and to the running copy at `0x020000`. So the top 192 KiB of
 * the nominal config region holds the firmware, on the actual device, and **on both Harmony Ones**:
 * the programmed one has had nothing but reads from this project, so this is a property of the
 * model rather than something a vendor sync left behind. `docs/findings.md` section 88.
 *
 * That read had never happened before because this library refused the address: arch 14's bound had
 * been applied to arch 12 as well. Worth remembering as a shape: a wrong refusal hides whatever it
 * refuses, and the thing it was hiding here is the reason this constant exists.
 */
export const WRITABLE_CEILING: Readonly<Record<number, number>> = {
  // **The staging region is the ceiling on arch 8 (Harmony 880 and 885)**, not the top of the part.
  // From `0x1D0000` sits the source the bootloader copies over the application when the install status
  // says so, and from `0x1E0000` the log area base slot 2 declares, then from `0x1FE000` devices that are
  // not flash at all, `reference/architectures/harmony-880-885/memory.md` "The address space". The
  // firmware bounds none of it, so stopping here is this table's decision: the configuration region is
  // `0x020000` to `0x1D0000`, 27 blocks, and the largest configuration of either bench unit takes ten.
  8: 0x1d0000,
  // **The log area is the ceiling on arch 9 (Harmony 525)**, not the top of the part. The
  // configuration starts at `0x820000` and `reference/architectures/harmony-5xx/memory.md` puts the log area at
  // `0x870000`, so this stops one block below it. The part itself ends at `0x880000` and the
  // contributor's own "384 KiB" figure counts that whole span; taking the larger number would put
  // the log inside the writable range for no gain, since no configuration here comes near it.
  9: 0x870000,
  12: 0x3d0000,
  // **The top of the part on arch 14 (Harmony 600, 650 and 700)**, added on 27 September 2026 for
  // the Harmony 650, section 281. The external flash is 2 MiB and the firmware's own address
  // classifier refuses a top byte of `0x20` or more, section 192, asserted on four arch 14 images:
  // the Harmony 600's, the Harmony 700's and both of the Harmony 650's. Nothing is known to live above the
  // configuration on this architecture, where the log area's writer does not exist, so the ceiling
  // is the part's end rather than something below it. Below the region sit the safe mode
  // configuration at `0x020000` and, on the Harmony 600, the stored application at `0x000000`, which
  // `CONFIG_REGION_BASE` keeps out of reach.
  14: 0x200000,
};

/**
 * The flash erase block size, per architecture.
 *
 * `ERASE_FLASH` carries an address and no count, so the caller cannot scope an erase and the
 * hardware decides how much goes. Logitech's client picks a block table from the flash chip's
 * JEDEC manufacturer and device id, and for every chip it lists against arch 12 the region above
 * `0x010000` is uniform 64 KiB blocks, so an erase anywhere in the config region takes 64 KiB
 * with it. The boot block area below `0x010000` is finer and **its shape is per chip**, section
 * 221: eight 8 KiB blocks on the part both bench Harmony Ones report, `16K, 8K, 8K, 32K` on one of
 * the others. Either way it is outside the config region and therefore outside anything this
 * module permits.
 *
 * **The row for the bench part is identified since 30 August 2026**, section 221, which is the
 * confirmation the paragraph below asks for rather than only proposes: the remotes report `1F:C8`,
 * that is Atmel `AT49BV322A` in the client's own constants, and walking its table from zero puts
 * `0x040000` on a boundary in a 64 KiB block. `tests/logitech/test_host_client.py` asserts this constant
 * against that walk.
 *
 * **Provenance is not the same as `WRITABLE_CEILING`'s, and this said it was.** That one was adopted
 * from the client and then **measured on two Harmony Ones**, section 88. This one is still the
 * client's word alone: `reference/remotes/harmony-one/hardware.md` carries the table, and the firmware argument sometimes offered
 * for it establishes a 64 KiB **addressing window** rather than the chip's erase sector, which are
 * different quantities. The direction is still safe, since a rail built on a block size only ever
 * refuses more addresses than a smaller true block would require. What it did **not** protect was
 * `rehearse-block.ts`, which reads back and restores exactly one block: if the true block were
 * larger the erase would reach past what it rewrites, and a run that only ever looked at the block
 * it wrote would report success. **That script measures it now**, since 30 August 2026: it reads
 * the block either side before the erase and again after it and refuses if either moved, so the
 * first run ever performed turns this constant from the client's word into a measurement on the
 * unit in front of it. **It was measured on 30 August 2026 and it is 64 KiB**, section 222: the
 * rehearsal erased `0x040000` on the spare Harmony One with the blocks either side read before and
 * after, and both are byte identical. So this constant is no longer client sourced for arch 12. The
 * client's table and section 221's row for the part agree with the measurement, which is a closure
 * between a vendor table and a remote rather than a second opinion about one of them. Every other
 * architecture in this table, if one is ever added, is back to the client's word.
 *
 * **That last sentence held for one architecture's worth of time**, section 267: arch 9 (Harmony
 * 525) was added on 5 September 2026 off its own **firmware** and off concordance's chip table,
 * which are two sources and neither is the client's. The rule to carry is that a row states its
 * source, which the comments inside the table now do.
 */
export const ERASE_BLOCK_SIZE: Readonly<Record<number, number>> = {
  // **Arch 8 (Harmony 880 and 885): 64 KiB, from two outside sources and not yet from the part.** The
  // firmware holds no sector table, it sends the part's sector erase at the host's address unchanged,
  // so the size is whatever sector of the part holds the address. Which of its two known parts a unit
  // carries is not known, since the application reports both as `01:49`. Above `0x010000` both sources
  // agree for both parts: Logitech's classic client gives thirty one 64 KiB sectors to `0x200000` and
  // concordance gives 64 KiB above its finer boot sectors, `memory.md` "The flash part"; the client's
  // walk over every block of the region, for both parts, is `tests/logitech/test_host_client.py`. A third, weaker
  // closure: the bootloader's own install erases once at `0x010000` and then writes 64 KiB, which works
  // only if that sector is at least that large. **The first rehearsal measured it from one side**,
  // on unit A, `tests/harmony_880_885/test_harmony_885_flash_backup.py`: an erase at `0x0C0000`
  // cleared the block's bytes from that address on and left `0x0BFFFF` and `0x0D0000` intact, so the
  // sector there is aligned and no larger than 64 KiB. Not smaller than 64 KiB is still the two sources'
  // word: the block held nothing in its upper half, so 32 KiB is not excluded. A smaller sector could not
  // pass silently, since `writeBlock` reads every write back.
  8: 0x10000,
  // **Arch 9 (Harmony 525) has two independent sources**, section 267. The firmware is the first:
  // the external flash driver at `0x07576` sends `0xD8`, which is a 64 KiB block
  // erase. **Nothing rounds the address down to a boundary**: the classifier has already taken the
  // window tag off it and `0x03500` copies the three bytes that remain straight into the address
  // the part is handed, so the block is whatever the part does with that opcode and an unaligned
  // erase is the part's business rather than the firmware's. The closure is that the command's
  // accepted window tags, `0x80` to `0x87`, are exactly eight of these blocks and the part is
  // 512 KiB.
  //
  // concordance is the second and it never reads that opcode: it looks the sector table up from the
  // JEDEC identity the remote reports, and `0xFF:0x12` gives a 25F040 of 512 KiB whose boundaries
  // run `0x010000` to `0x080000` a block apart. Eight uniform 64 KiB sectors, stated rather than
  // derived. So this row is better supported than the client's word and still weaker than arch 12's
  // below, which was measured by erasing a block on a remote and reading its neighbours.
  //
  // **An erase block belongs to a part and not to an architecture**, which concordance's shape makes
  // plain and this table's shape hides. Each architecture here happens to have one part; section 221
  // is the case where that stopped being true, three parts against arch 12 (Harmony One).
  9: 0x10000,
  12: 0x10000,
  // **Arch 14 (Harmony 600, 650 and 700) reads off its own firmware, four images**, section 281.
  // The eraser sends `0xD8`, the 64 KiB block erase of the EON F16 part these remotes report as
  // `15:1C`. The routine starts at `0x1745C` in both the Harmony 600's and the Harmony 650's 0.2,
  // which are two builds of one program and carry it at the same address, and loads the opcode at
  // `0x17462`; in the Harmony 650's 0.4 package the load is at `0x18B9E` and in the Harmony 700's 2.8
  // at `0x18DC6`, whose routine starts at `0x18DC0`. The part also has a 4 KiB sector erase, `0x20`,
  // which none of the four sends. **Measured on the part since the first write on the Harmony 650**,
  // section 281: the blocks either side of `0x030000` were identical before and after the erase.
  14: 0x10000,
};

/**
 * The build flag. Off unless the environment says otherwise, and it is read once, here.
 *
 * Writes are off unless the switch is set, so that nothing writes a remote by accident. An
 * environment variable rather than a compile time constant because it has to be provable from the
 * outside: you can check what a shipped build will do without reading it.
 */
export const WRITES_ENABLED: boolean = process.env['HARMONY_ENABLE_WRITES'] === '1';

/**
 * Everything that has to be true before a write is even considered.
 *
 * Deliberately not defaulted. A caller that has not thought about whether there is a verified
 * backup of this exact unit's flash cannot construct one of these by accident, and the booleans that remain
 * are facts about the world that no code here can check for itself.
 *
 * **One of them stopped being a boolean on 30 August 2026**, section 225. `intendedVersionMatches`
 * asked the caller whether the config's `INTENDEDVERSION` matches the connected remote, over six
 * fields, and the answer every caller gave was `true`. So the rail whose whole job is refusing a
 * config built for a different remote was a comment. It takes the two **inputs** now, what the
 * config states and what the remote reported, and performs the comparison itself, which is the only
 * shape a caller cannot get wrong by being optimistic.
 */
export interface WritePermission {
  /** The architecture of the connected remote, as the remote itself reports it. */
  readonly architecture: number;
  /** Length in bytes of the config being written, which bounds the region. */
  readonly configLength: number;
  /** A verified backup of this exact unit's original flash exists, kept by the caller. */
  readonly originalDumpVerified: boolean;
  /**
   * What the config's wrapper states about the remote it was built for, exactly as it states it.
   *
   * The six fields are protocol, skin, flash, board, `SOFTWARETYPE` and `ARCHITECTURE`, section 87,
   * and `compareIntendedVersion` is what compares them. An absent or empty field matches anything,
   * per the format's own rule, so `{}` is legal and means the config claimed nothing: a container
   * read off a remote has no wrapper and therefore no claim. A field this library cannot compare is
   * a refusal rather than something skipped.
   *
   * **This was a boolean until 30 August 2026** and the note attached to it was about the six
   * fields being four in an earlier reading. That was the right worry about the wrong thing: the
   * risk was never that a caller would compare the wrong number of fields, it was that no caller
   * compared any of them. Section 225.
   */
  readonly intendedVersion: StatedVersion;
  /**
   * The remote's own `GET_VERSION` reply, as it came off the wire.
   *
   * Both halves of the compatibility check come from here: the fields the config is compared
   * against, and the architecture, which is cross checked against `architecture` above rather than
   * taken on the caller's word. A caller that read a version block from one remote and an
   * architecture from somewhere else is refused.
   */
  readonly versionBlock: Uint8Array;
  /**
   * The identity block read off the connected remote, as `readUnitIdentity` returned it.
   *
   * **This was `targetIsTheSpareRemote`, a boolean, until 30 August 2026**, section 226. Two Harmony
   * Ones enumerate identically, so section 188 recorded the question as one the library could not
   * answer, and every caller answered it `true`. It can be answered: the unit's own program memory
   * holds a 64 byte identity block whose two GUIDs are what Logitech's own service takes as a
   * serial. The decision was to identify a unit the way the vendor does rather than to invent a
   * fingerprint, which was this project's own earlier proposal.
   */
  readonly identityBlock: Uint8Array;
  /**
   * The identity of the unit that **may** be written to, from wherever the caller keeps it.
   *
   * Not a table in this library, deliberately: a unit identifier is that unit's hardware identity, so this
   * project's scripts keep it with their records of its own remotes and an application with its user's data, in
   * the adoption record it took of a user's own remote, decision 47. Either the whole block or the 32 byte
   * discriminator, since a stored copy is the shorter one.
   */
  readonly permittedUnit: Uint8Array;
}

function assertPermissionIsUsable(p: WritePermission): void {
  if (!WRITES_ENABLED) {
    throw new RailError(
      'writing is disabled: this build is read only (set HARMONY_ENABLE_WRITES=1 knowing why)',
    );
  }
  if (!ARCHITECTURES_WITH_A_WRITE_TARGET.includes(p.architecture)) {
    throw new RailError(
      `architecture ${p.architecture} has no write target on the bench, so writing to it is refused`,
    );
  }
  assertUnitIsPermitted(p);
  if (!p.originalDumpVerified) {
    throw new RailError('no verified original dump of this unit: refusing to write');
  }
  assertConfigIsForThisRemote(p);
}

/**
 * Throws unless the config was built for the remote that sent this version block.
 *
 * Split out from `assertPermissionIsUsable` because it is the one condition in there with a
 * derivation behind it rather than a boolean to read, and because a caller wanting to show the
 * comparison before deciding anything needs it on its own. `compareIntendedVersion` is where the
 * per field mapping lives and section 225 is the evidence for it.
 *
 * Two refusals, and the second is the cheap one worth having: a version block that is not an
 * identity at all, and an architecture that disagrees with the number the caller passed.
 */
export function assertConfigIsForThisRemote(
  p: Pick<WritePermission, 'architecture' | 'intendedVersion' | 'versionBlock'>,
): Compatibility {
  let reading;
  try {
    reading = readVersion(p.versionBlock);
  } catch (error: unknown) {
    throw new RailError(
      `the remote's version block is not an identity, so nothing can be compared against it: ${
        error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (reading.architecture !== p.architecture) {
    throw new RailError(
      `the version block says architecture ${reading.architecture} and the permission says ` +
        `${p.architecture}: refusing to write on two readings of the same remote that disagree`,
    );
  }
  let comparison;
  try {
    comparison = compareIntendedVersion(p.intendedVersion, reading);
  } catch (error: unknown) {
    throw new RailError(
      `the config states a version field this library cannot compare, so a match would mean ` +
        `nothing: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (!comparison.compatible) {
    const detail = comparison.fields
      .filter((f) => f.verdict === 'mismatch')
      .map((f) => `${f.field}: config says ${f.stated}, remote says ${f.reported}`)
      .join('; ');
    throw new RailError(
      `the config's INTENDEDVERSION does not match the connected remote (${detail})`,
    );
  }
  return comparison;
}

/**
 * Throws unless the remote on the cable is the one that may be written to: a unit of a write path's own list, by
 * the record its caller keeps, or a user's own remote, by the identity its adoption record holds, decision 47. The
 * comparison is the same for both, and nothing here tells them apart.
 *
 * A byte comparison of what the unit reports against what the caller has recorded, section 226,
 * which replaces the boolean `targetIsTheSpareRemote`. Three refusals and the third is the one worth
 * having:
 *
 * * the two identities differ, so this is a different unit
 * * either is the wrong length to be an identity at all
 * * **either carries no per unit value**, its GUID fields being uniform filler. That is the trap
 *   this whole path is about: the field named the serial is `0xEE` on every remote read here, so a
 *   comparison of the obvious field matches every unit against every other and reports a confident
 *   yes. `identifiesAUnit` refuses instead, and a refusal that says "this cannot be told" is the
 *   only honest answer there.
 */
export function assertUnitIsPermitted(
  p: Pick<WritePermission, 'identityBlock' | 'permittedUnit'>,
): void {
  let same;
  try {
    same = sameUnit(p.identityBlock, p.permittedUnit);
  } catch (error: unknown) {
    throw new RailError(
      `the connected unit cannot be identified, so it is not a permitted write target: ${
        error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (!same) {
    throw new RailError(
      'the remote on the cable is not the unit this write is permitted for: its identity block '
        + 'differs from the recorded one. Two Harmony Ones enumerate identically, which is why this '
        + 'is checked against the unit and not against the model',
    );
  }
}

/** The half-open range a write may touch, for the architecture in `p`. */
export function writableRange(p: WritePermission): { start: number; end: number } {
  return writableRangeFrom(
    p.architecture,
    CONFIG_REGION_BASE[p.architecture],
    WRITABLE_CEILING[p.architecture],
    p.configLength,
  );
}

/**
 * The rule inside `writableRange`, apart from the two table lookups.
 *
 * **Exported so the ceiling hole can be tested at all**, the same reason `eraseBoundsFor` is. Until
 * section 281 arch 14 (Harmony 600, 650 and 700) was the architecture with a region and no ceiling,
 * which is the case the refusal below exists for; it has both now, and so does every other
 * architecture with a region, so no call through the tables reaches the branch. Taking the two
 * values as arguments keeps the rule testable without a table holding a hole on purpose.
 */
export function writableRangeFrom(
  architecture: number,
  start: number | undefined,
  ceiling: number | undefined,
  configLength: number,
): { start: number; end: number } {
  const p = { architecture, configLength };
  if (start === undefined) {
    throw new RailError(`no config region recorded for architecture ${p.architecture}`);
  }
  if (!Number.isInteger(p.configLength) || p.configLength <= 0) {
    throw new RailError(`implausible config length ${p.configLength}`);
  }
  const end = start + p.configLength;
  // **A hole in the table is a refusal, not "no ceiling".** This read `ceiling !== undefined &&`,
  // so an architecture with a config region and no recorded ceiling got an unbounded write, while
  // `assertEraseAllowed` reads the identical hole as a refusal. Two rails, one table, opposite
  // readings, and section 88's stated rule is that a table with a hole refuses. It was unreachable
  // then because `ARCHITECTURES_WITH_A_WRITE_TARGET` was `[12]` and arch 12 (Harmony One) had both
  // entries; adding arch 14 when a second unit arrived would have silently given its writes no upper
  // bound while its erases still refused. Section 139. That is what happened in section 281, and arch
  // 14 gained its ceiling in the same commit, so the branch is reached through `writableRangeFrom`.
  if (ceiling === undefined) {
    throw new RailError(
      `no writable ceiling recorded for architecture ${p.architecture}: refusing to write`,
    );
  }
  if (end > ceiling) {
    throw new RailError(
      `a config of ${p.configLength} bytes at 0x${start.toString(16)} ends at ` +
        `0x${end.toString(16)}, past the writable ceiling 0x${ceiling.toString(16)}`,
    );
  }
  return { start, end };
}

/**
 * Throws unless `count` bytes at `address` may be written. Never returns false: a refusal has a
 * reason, and a boolean loses it at exactly the moment somebody needs to know why.
 */
export function assertFlashWriteAllowed(
  p: WritePermission,
  address: number,
  count: number,
): void {
  assertPermissionIsUsable(p);
  const { start, end } = writableRange(p);
  if (count <= 0) throw new RailError(`a write of ${count} bytes is not a write`);
  if (address < start || address + count > end) {
    throw new RailError(
      `write of ${count} bytes at 0x${address.toString(16)} leaves the config region ` +
        `0x${start.toString(16)}..0x${end.toString(16)}`,
    );
  }
}

/**
 * The erase block size and the ceiling for an architecture, or a refusal naming which is missing.
 *
 * **Exported so the refusal can be tested at all.** Inside `assertEraseAllowed` it sat after
 * `assertPermissionIsUsable`, which already refuses every architecture outside
 * `ARCHITECTURES_WITH_A_WRITE_TARGET`, and that list was `[12]`, which has both entries. So the
 * branch was unreachable through any caller, and the rail nobody can trigger is the rail nobody has
 * tested: `rails.test.ts` checked the table's shape instead, which is the same defect one level up.
 * The lookup is the thing with a rule in it, so it is a function with a test rather than four lines
 * behind a gate. Section 139.
 */
export function eraseBoundsFor(architecture: number): { block: number; ceiling: number } {
  const block = ERASE_BLOCK_SIZE[architecture];
  const ceiling = WRITABLE_CEILING[architecture];
  if (block === undefined || ceiling === undefined) {
    throw new RailError(
      `no erase block size recorded for architecture ${architecture}: refusing to erase`,
    );
  }
  return { block, ceiling };
}

/**
 * Throws unless the flash may be erased at `address`.
 *
 * `ERASE_FLASH` takes an address and **no count**, so the erase granularity is the hardware's
 * sector size and the caller cannot scope it. Scoping therefore has to come from refusing
 * addresses.
 *
 * **This used to say "an erase near the top of the config region may well reach past it, and
 * nothing here can tell", and now something can.** The block size is known, `ERASE_BLOCK_SIZE`,
 * so the whole block an erase destroys is computable and the rail can require that all of it is
 * permitted. Two conditions, both refusals:
 *
 * * the address is a block boundary, because an unaligned address does not erase what the caller
 *   named. Logitech's own client walks its block table from zero and starts erasing at the first
 *   boundary **at or after** the address, so the block containing an unaligned address is left
 *   alone: the caller gets neither what it asked for nor an error.
 * * the whole block lies inside the region, up to `WRITABLE_CEILING` rather than up to the end of
 *   the config, since the bytes above a short config are still region and erasing them is not the
 *   failure worth guarding against. Erasing the stored firmware is.
 *
 * An architecture with no recorded block size is refused outright rather than falling back to the
 * old address-only check, which would be the weaker rail wearing the stronger one's name.
 */
export function assertEraseAllowed(p: WritePermission, address: number): void {
  assertPermissionIsUsable(p);
  const { start } = writableRange(p);
  const { block, ceiling } = eraseBoundsFor(p.architecture);
  if (address % block !== 0) {
    throw new RailError(
      `erase at 0x${address.toString(16)} is not on a 0x${block.toString(16)} block boundary`,
    );
  }
  if (address < start || address + block > ceiling) {
    throw new RailError(
      `erasing 0x${block.toString(16)} bytes at 0x${address.toString(16)} leaves the writable ` +
        `region 0x${start.toString(16)}..0x${ceiling.toString(16)}`,
    );
  }
}

/**
 * Throws unless a byte may be written into the data memory of a running remote.
 *
 * `WRITE_MISC` selector `0x07` is volatile: nothing survives a power cycle, so it cannot brick
 * anything. It is still a write to a live device, and it sits behind the same flag for that
 * reason and no other. Note what it does not need: a dump, or a matching INTENDEDVERSION, neither
 * of which means anything for RAM. It does still need the flag and the permitted unit, because the
 * point of a read only build is that it does not write.
 */
export function assertRamWriteAllowed(
  // `architecture` is optional here where `WritePermission` makes it required, and deliberately: a
  // rail is a runtime boundary and JavaScript crosses it, so a guard the type says is unreachable is
  // the shape `CLAUDE.md` warns about, an unreachable guard reading as protection. Widening the
  // parameter is what makes the check reachable and the test able to state it.
  p: {
    readonly architecture?: number | undefined;
    readonly identityBlock: Uint8Array;
    readonly permittedUnit: Uint8Array;
  },
  dataAddress: number,
): void {
  if (!WRITES_ENABLED) {
    throw new RailError('writing is disabled: this build is read only');
  }
  // The unit check, RAM included, and it is a comparison rather than a boolean since section 226.
  // Nothing survives a power cycle here, so this is not about bricking a remote; it is that a read
  // only build must not disturb a variable on somebody's working unit either.
  assertUnitIsPermitted(p);
  // An architecture check, like every other write rail here. It had none, so a caller passing
  // `targetIsTheSpareRemote` reached `WRITE_MISC` on a Harmony 600 or a Harmony 525, whose selector 7
  // executors nobody has read. Section 139.
  //
  // **The list was `ARCHITECTURES_WITH_A_WRITE_TARGET` until 6 September 2026**, on the stated
  // ground that it "is the same list flash uses and the reason is the same"<!--superseded-->. The
  // reason is the same and the list is not: arch 9 joined the flash list that day for the block
  // rehearsal, and its selector 7 executor is still unread, so sharing one list would have opened a
  // RAM write on the strength of a flash demonstration. One list per path, and each path's list
  // moves when that path's own evidence does.
  if (p.architecture === undefined
      || !ARCHITECTURES_WITH_A_RAM_WRITE_TARGET.includes(p.architecture)) {
    throw new RailError(
      `architecture ${p.architecture ?? 'unknown'} has no RAM write target; only `
        + `${ARCHITECTURES_WITH_A_RAM_WRITE_TARGET.join(', ')} has one, and being allowed to write `
        + 'flash there is a different question with different evidence behind it',
    );
  }
  // The status byte safe mode installs from is not a variable to set: at 6 the Harmony One's safe mode erases its
  // application and copies nothing back, and only the status write, with its 0 and 2, may change it. Decision 62.
  if (dataAddress === UPDATE_STATUS_DATA_ADDRESS && ARCHITECTURES_WITH_A_REINSTALL_TARGET.includes(p.architecture)) {
    throw new RailError(
      `data address 0x${dataAddress.toString(16)} is the update status byte safe mode installs from, `
        + 'and at 6 the Harmony One\'s erases its application: only the status write may change it',
    );
  }
  if (!Number.isInteger(dataAddress) || dataAddress < 0 || dataAddress >= SFR_PAGE_START) {
    // **The reason this bound exists is that "volatile" is an assumption about the address, not about
    // the command.** `writeRam`'s own comment called the write volatile and therefore harmless, and
    // the request carries a sixteen bit data address: on this MCU family bank 15 from `0xF40` up is
    // the special function registers, and Microchip's own `p18f87j50.inc` puts `EECON1` at `0xFA6`,
    // `EECON2` at `0xFA7`, `TABLAT` at `0xFF5` and `TBLPTR` at `0xFF6` to `0xFF8`. Those are the self
    // programming path: a sequence of single byte writes is what a flash write on a PIC18 is made of.
    //
    // Whether the firmware's own handler bounds the address is **unread**, and that is exactly why the
    // rail does not depend on the answer. Below the SFR page a write can only disturb a variable, and
    // a hang resets the device, section 100. Above it, nobody here can say what it can do.
    throw new RailError(
      `data address 0x${Number(dataAddress).toString(16)} is not below the SFR page at ` +
        `0x${SFR_PAGE_START.toString(16)}: bank 15 holds EECON1, EECON2, TABLAT and TBLPTR, which ` +
        `are the self programming path, so a write there is not volatile`,
    );
  }
}

/**
 * Where the special function registers start on the PIC18F67J50 and 87J50, the parts arch 12 and
 * arch 14 are.
 *
 * The same constant as `SFR_PAGE_START` in `src/harmony/pic18/isa.py`, and the same provenance,
 * Microchip's own `p18f87j50.inc`. It is 0xF60 on the PIC18F4550 that arch 9 is, which does not matter
 * here because arch 9 has no **RAM** write target. That used to read "because arch 9 has no write
 * target"<!--superseded-->, which stopped being true on 6 September 2026 when the flash rehearsal was
 * authorised, and is why the RAM path has a list of its own: the lower of the two pages is the safe
 * one to bound against either way, and a test says so rather than leaving it to be re-derived.
 */
export const SFR_PAGE_START = 0xf40;

/**
 * Architectures the session end escape, `0xE0 0x01`, may be sent to: the two it was sent to before arch 8's
 * escape was read.
 *
 * **Split out when arch 8 got its write end, decision 30**, on the rule section 281 set for the reboot and the
 * invalidate: one list per path. Until then the session end rail admitted any architecture with an
 * `ESCAPE_SUB_COMMANDS` row, which was arch 12 (Harmony One) and arch 14 (Harmony 600, 650 and 700), both
 * sent it. The write end gave arch 8 (Harmony 880 and 885) a row so that the restart could pass its dispatch check,
 * and the row is a true statement of what the firmware dispatches, `0x01` included; without this list the
 * same row would have opened the session end on an 885 as a side effect, which is exactly the widening
 * section 269 caught twice. So the list keeps what was reachable before, and arch 8 joining it is a
 * decision of its own. Nothing about the command itself argues against it: on arch 8 it clears the
 * command state and replies nothing, `tests/harmony_880_885/test_harmony_885_write_end.py`.
 */
export const ARCHITECTURES_WITH_A_SESSION_END_TARGET: readonly number[] = [12, 14];

/**
 * Throws unless the session-end escape may be sent to this remote.
 *
 * `0xE0 0x01` clears the command state variable and nothing else, `docs/findings.md` sections 97 and
 * 99. It touches no storage, volatile or otherwise, so it cannot corrupt anything: the worst it can
 * do is abandon a command that was in progress, and abandoning commands is what closing a handle
 * already does. It is here rather than on the read path anyway, because it changes a device's state
 * and the point of a read only build is that it does not.
 *
 * **Why it exists at all.** A remote whose command state is left nonzero cannot take the
 * unconditional path out of USB mode when its cable goes, so it sits there until its batteries come
 * out. That was seen twice on the bench on 9 August 2026. This command clears exactly that gate.
 *
 * **What this rail deliberately does not decide.** Whether FreeHarmony may send it at the end of
 * every read only session is a judgment call and is not settled by this function existing: the
 * conditions below keep it to the spare remote and to an architecture whose escape has actually been
 * read, which is enough for the experiment and not enough for a product. Widening the permitted unit
 * beyond the bench spare is the decision, and it belongs in a commit that says so.
 *
 * Arch 9 is refused because nobody has read its escape. A read profile is not a write profile,
 * which is the same rule `ARCHITECTURES_WITH_A_WRITE_TARGET` states for flash.
 */
export function assertSessionEndAllowed(
  p: Pick<WritePermission, 'architecture' | 'identityBlock' | 'permittedUnit'>,
  subCommand: number,
): void {
  if (!WRITES_ENABLED) {
    throw new RailError(
      'writing is disabled: this build is read only (set HARMONY_ENABLE_WRITES=1 knowing why)',
    );
  }
  if (subCommand !== ESCAPE_END_SESSION) {
    throw new RailError(
      `escape sub-command 0x${subCommand.toString(16)} is not the session end: 0x02 and 0x03 ` +
        'reboot the remote, and 0x02 goes through assertResetAllowed rather than this rail',
    );
  }
  const known = ESCAPE_SUB_COMMANDS[p.architecture];
  if (known === undefined) {
    throw new RailError(
      `architecture ${p.architecture} has no escape read from its firmware, so sending one is refused`,
    );
  }
  if (!known.includes(subCommand)) {
    throw new RailError(
      `architecture ${p.architecture} does not dispatch escape sub-command 0x${subCommand.toString(16)}`,
    );
  }
  // After the dispatch checks, so that arch 9 (Harmony 525) is still refused for its unread escape and
  // the list refuses only what is read and not chosen, arch 8 (Harmony 880 and 885) since its write end, decision 30.
  if (!ARCHITECTURES_WITH_A_SESSION_END_TARGET.includes(p.architecture)) {
    throw new RailError(
      `architecture ${p.architecture} dispatches the session end but is not on its list: its escape was `
        + 'read for the restart a configuration write ends with, and that buys no other escape',
    );
  }
  // Same comparison as every other rail, section 226: the unit on the cable against the one the
  // caller recorded, rather than a boolean the caller sets.
  assertUnitIsPermitted(p);
}

/**
 * Throws unless the cached region descriptors may be dropped: `WRITE_MISC` selector `0x02`.
 *
 * **Step 2 of a working config write**, section 245, and the reason it is gated at all is that it
 * changes a running device's state rather than that it endangers storage. Section 246 read the
 * executor before this was ever sent: on arch 12 it clears three five byte records in **data
 * memory** and a two byte entry each in a second table, reaches no flash gate at all, and so leaves
 * nothing behind that a power cycle would not.
 *
 * It takes the **full** write permission rather than the lighter one the session end takes, and that
 * is deliberate: its only purpose is to precede an erase, so a caller holding it already has a
 * verified dump and a config that matches the remote, and requiring them here means the sequence
 * cannot be half authorised. A caller that wants to drop caches for some other reason is a decision
 * to take in a commit that says so.
 */
export function assertInvalidateAllowed(p: WritePermission): void {
  assertPermissionIsUsable(p);
  // **Dormant since section 282**, when arch 14 joined and this list became equal to the write list,
  // so every architecture that gets past the line above is on it. It is kept because it wakes the
  // moment the write list grows without it, which is exactly the arrival it exists for; the test
  // pinning both lists is what says they are equal today.
  if (!ARCHITECTURES_WITH_AN_INVALIDATE_TARGET.includes(p.architecture)) {
    throw new RailError(
      `architecture ${p.architecture} may be written a block and not sent the invalidate: its `
        + '`WRITE_MISC` selector 2 executor is unread, and a flash demonstration buys no other path. '
        + 'Section 281.',
    );
  }
}

/**
 * Throws unless the remote may be restarted: the escape with sub-command `0x02`.
 *
 * **Step 7 of a working config write**, section 245. concordance sends exactly this and then waits
 * for the remote to come back on the bus, which is the battery pull that has been performed by hand
 * after every write on this bench. The firmware side was read long before, section 97: `0x02` sets a
 * flag whose single reader drives the top level mode to 3, and mode 3 waits and then executes the
 * PIC18 `RESET` instruction. So it is a deliberate reboot rather than a watchdog or a jump.
 *
 * **The handle dies with it**, so a caller must treat the transport as gone afterwards and must not
 * wait for a reply: nothing acknowledges a command that ends in a reset.
 *
 * Full write permission again, for the same reason as the invalidate: this is the last step of a
 * sequence, not a facility. Sending a reboot to a remote that this process has no business writing
 * to is exactly what the unit check exists to prevent, and `assertSessionEndAllowed` keeps the
 * lighter gate because `0x01` writes nothing and changes one variable.
 *
 * **It re-checks that the architecture dispatches the escape, and that check was absent for a
 * fortnight because it was genuinely unreachable.** This said it "deliberately does not re-check
 * that the architecture dispatches the escape"<!--superseded--> until 6 September 2026, on a sound
 * argument: the shared gate refuses every architecture outside
 * `ARCHITECTURES_WITH_A_WRITE_TARGET`, that list was `[12]`, arch 12 dispatches `0x02`, and an
 * unreachable guard is worse than none because it reads as protection. The claim lived in a test
 * instead, comparing the two tables.
 *
 * **Adding arch 9 to that list made it reachable in the same commit**, and the test caught it, which
 * is what the test was for. Arch 9 has no `ESCAPE_SUB_COMMANDS` row at all, because nothing has read
 * its escape dispatcher, so without this the rehearsal's widening would have handed the config
 * writer a reboot nobody has traced, on a remote nobody has written to. The reasoning that removed
 * the check was right about the code and its premise expired, which is the shape worth remembering:
 * a guard justified by another table's contents needs re-deriving whenever that table moves.
 *
 * The test stays as well, since the two claims differ: this refuses at runtime, and the test says
 * the tables have not drifted. **Since section 281 a second check follows it**, the reset list, which
 * refuses an architecture whose escape is traced and which nobody has decided to reboot. It refused
 * arch 14 (Harmony 600, 650 and 700) until section 282 added it, and is dormant since. The dispatch
 * check runs first so that it stays reachable, arch 9 being the case it refuses and the list never
 * getting a say. The session end rail keeps its own copy because it takes the lighter
 * permission and always could be reached with any architecture.
 */
export function assertResetAllowed(p: WritePermission): void {
  assertPermissionIsUsable(p);
  // The dispatch check first and the list second, so that each had an architecture it was the one to
  // refuse: arch 9 (Harmony 525) fails the first, and arch 14 (Harmony 600, 650 and 700) passed it and
  // failed the second until section 282. The other order made the first unreachable, since the list
  // was `[12]` then and arch 12 dispatches, which is the state the docstring above warns about.
  // **The second is dormant since section 282**, when arch 14 joined the reset list: every write
  // target that dispatches the escape is on it. It wakes when one arrives that is not.
  const dispatched = ESCAPE_SUB_COMMANDS[p.architecture];
  if (dispatched === undefined || !dispatched.includes(ESCAPE_RESET)) {
    throw new RailError(
      `architecture ${p.architecture} has no reset escape read from its firmware, so restarting it `
        + 'is refused: the reboot would be a command nobody here has traced. Section 97 is what was '
        + 'read for arch 12, and the equivalent for this architecture is unread.',
    );
  }
  if (!ARCHITECTURES_WITH_A_RESET_TARGET.includes(p.architecture)) {
    throw new RailError(
      `architecture ${p.architecture} may be written a block and not restarted over USB: its escape `
        + 'is traced but nothing here has sent it the reboot, and a flash demonstration buys no other '
        + 'path. Section 281.',
    );
  }
}

/**
 * Architectures on which the remote may be asked to **reinstall its own staged firmware**: the
 * firmware update status byte set to 2 and a restart. Section 295.
 *
 * **A list of its own, like every other path here.** Nothing is written to flash by this: the remote's
 * safe mode image does the erase and the copy itself, from the image already sitting in its external
 * flash, which is what it does at the end of every firmware install Logitech's software performs. It
 * is still the most consequential thing this package can ask of a remote, since the application image
 * is erased before the copy starts, so it gets a named door and a check of the staged image on top of
 * the ordinary rails.
 *
 * `14` because the install routine was read on the Harmony 700's 2.3 safe mode image and the
 * trigger in Logitech's template for skin 66. **`12` by decision 62**: the Harmony One's safe mode
 * installs from the stored copy at external `0x3D0000`, its whole 128 KiB copied over the application
 * at `0x020000` when it starts with the status byte at 2, read in its 3.4 safe mode, with the status
 * byte's handler and the restart read in its 3.4 application, `reference/architectures/harmony-one/firmware.md`,
 * "Installing an application". Arch 9 (Harmony 525) is a different mechanism entirely, an EEPROM byte
 * its bootloader reads, section 119, and entering its safe mode destroys the application.
 */
export const ARCHITECTURES_WITH_A_REINSTALL_TARGET: readonly number[] = [14, 12];

/**
 * The largest image the arch 14 safe mode image will copy: it clamps the header's size to `0x15C00`,
 * so the copy ends at internal `0x1EC00`, below the settings store and the identity block.
 */
export const REINSTALL_MAX_IMAGE = 0x15c00;

/**
 * **The most an install copies, per architecture**, the length a staged image may have and the length read back
 * before an install is asked for: on the Harmony 600, 650, 665 and 700 `REINSTALL_MAX_IMAGE`, the clamp their safe
 * mode puts on the header's size; on the Harmony One 128 KiB, which its safe mode copies whole whatever the header
 * states, from `0x3D0000` to `0x3F0000` over `0x020000` to `0x040000`. An architecture with no entry has no install a
 * host may start, whatever the other lists say.
 */
export const INSTALL_COPY_LIMIT: Readonly<Record<number, number>> = {
  12: 0x20000,
  14: REINSTALL_MAX_IMAGE,
};

/** The copy limit of `architecture`, or a refusal naming it. */
export function installCopyLimit(architecture: number): number {

  const limit = INSTALL_COPY_LIMIT[architecture];

  if (limit === undefined) {
    throw new RailError(`architecture ${architecture} has no install copy limit read from its firmware`);
  }

  return limit;

}

/**
 * The named door, beside `HARMONY_ENABLE_WRITES` rather than instead of it.
 */
export const FIRMWARE_REINSTALL: boolean = process.env['HARMONY_FIRMWARE_REINSTALL'] === '1';

/**
 * Throws unless the remote on the cable may be told to reinstall the image staged in its external
 * flash. Section 295.
 *
 * Every condition is judged here, on facts read off the remote rather than asserted by a caller, which
 * is the lesson of sections 224 and 225: `requestFirmwareReinstall` reads the identity block, the
 * version block and the staged image itself and hands them in, and this computes the staged image's
 * checksum itself. What a caller still chooses is `permittedUnit`, the record the unit is compared
 * with, which is why `reinstall-firmware.ts` names the units it will take.
 *
 * * **Safe mode, or an application build whose status byte handler is read.** The install routine
 *   was read in the safe mode image, section 295, and the byte's handler on the Harmony 700's 2.5
 *   and 2.8 applications, sections 297 and 298; `assertStatusByteReadOn` is the check, keyed by the
 *   build's version string per architecture and not by unit, so a 600 or 650 reporting either number
 *   would pass on a reading made on the 700's builds.
 * * **The staged image must verify, and fit.** The remote erases its application before it copies,
 *   and it copies whatever length the staged header states up to its clamp. A staged image that does
 *   not verify would be copied faithfully and then refused by the checksum test at the next start,
 *   which is the state the remote is presumably already in, minus the application.
 * * **The restart must be traced.** The reinstall happens at start up, so the same escape the config
 *   writer ends with has to be one this architecture dispatches. That was read on the 0.2 application
 *   builds, section 282, and this sends it to whatever is running. The 700's 2.5 and 2.8
 *   applications' escape handlers are read too, sections 298 and 97, and no safe mode image's is; it
 *   restarted the one Harmony 700 it was sent to, each time.
 * * **The architecture list is wider than the reading.** The routine was read on the Harmony 700's 2.3
 *   safe mode image; the 600's and 650's 0.2 images carry its status normalisation and are otherwise
 *   unread there, and `[14]` admits them. Section 295 says so.
 */
export function assertReinstallAllowed(
  p: Pick<WritePermission, 'architecture' | 'identityBlock' | 'permittedUnit'>,
  remote: { readonly softwareType: number; readonly firmware?: string; readonly staged: Uint8Array },
): void {
  if (!WRITES_ENABLED) {
    throw new RailError(
      'writing is disabled: this build is read only (set HARMONY_ENABLE_WRITES=1 knowing why)',
    );
  }
  if (!FIRMWARE_REINSTALL) {
    throw new RailError(
      'a firmware reinstall needs HARMONY_FIRMWARE_REINSTALL=1 as well as HARMONY_ENABLE_WRITES=1: '
        + 'the remote erases its application before it copies the staged image over it',
    );
  }
  assertUnitIsPermitted(p);
  if (!ARCHITECTURES_WITH_A_REINSTALL_TARGET.includes(p.architecture)) {
    throw new RailError(
      `architecture ${p.architecture} has no reinstall target: the install routine was read on `
        + `architecture ${ARCHITECTURES_WITH_A_REINSTALL_TARGET.join(', ')} only`,
    );
  }
  const dispatched = ESCAPE_SUB_COMMANDS[p.architecture];
  if (dispatched === undefined || !dispatched.includes(ESCAPE_RESET)) {
    throw new RailError(`architecture ${p.architecture} has no reset escape read from its firmware`);
  }
  assertStatusByteReadOn(p.architecture, remote);
  const limit = installCopyLimit(p.architecture);
  const staged = checkFirmwareImage(remote.staged);
  if (!staged.verifies) {
    throw new RailError(
      'the image staged in external flash does not verify, so the remote would erase its application '
        + 'and copy in an image its own start up check then refuses',
    );
  }
  if (staged.size > limit) {
    throw new RailError(
      `the staged image is ${staged.size} bytes and the safe mode image copies at most `
        + `${limit}, so it would install a truncated application`,
    );
  }
}

/**
 * The application builds whose own `WRITE_MISC` selector 6 handler has been read, per architecture,
 * so that the update status byte may be set while the remote runs normally rather than in safe mode.
 * Section 297: on the Harmony 700's 2.5 the arm at `0x0C364` hands the packet's sixteen bit address
 * to `0x19868`, which stores its low byte into data memory `0x100` when its high byte is 0, so
 * `A3 06 00 02` sets the same byte the safe mode image reads. Logitech's template for skin 66 sends
 * that sequence to a remote in either mode.
 *
 * **2.8 since section 298**: the same chain at `0x0C3AA`, the same arm at `0x0C400` and the same five
 * instructions at `0x1AB96`, and in both builds that store is the only direct write to `0x100`. Both
 * builds' restart is read as well, 2.8's in section 97 and 2.5's in section 298, which is what a
 * reinstall sends after the status byte.
 *
 * **0.5**, the Harmony 665's application cut out of the bench unit's own flash: the chain and the arm at 2.8's
 * addresses, the five instructions at `0x1AA14`, called from the arm and from the start up clearing alone, and the
 * restart read beside them, `tests/harmony_600_650_700/test_harmony_700_status_byte.py`. Its safe mode image is a
 * 0.5 build of its own and is not read, which the safe mode branch below already admits for every unit.
 *
 * **The Harmony One's 3.4**, decision 62: `WRITE_MISC` selector 6 stores the packet's fourth byte into data memory
 * `0x100` when its third is 0, the one direct write of that byte in the image, and the escape's restart writes
 * nothing of it on its way to `RESET`; its safe mode stores the byte the same way,
 * `reference/architectures/harmony-one/firmware.md`, "Installing an application".
 */
export const STATUS_BYTE_READ_ON_APPLICATION: Readonly<Record<number, readonly string[]>> = {
  12: ['3.4'],
  14: ['2.5', '2.8', '0.5'],
};

/**
 * Throws unless the status byte's handler has been read in the mode and build the remote is in:
 * safe mode, or an application build on the list above.
 *
 * **Safe mode passes for any unit of the architecture**, and section 295 read the handler on the
 * Harmony 700's 2.3 safe mode image only, so the 600 and the 650 are admitted on an unread one. That
 * is the width section 295 already recorded for the reinstall, carried here and not narrowed.
 */
function assertStatusByteReadOn(
  architecture: number,
  remote: { readonly softwareType: number; readonly firmware?: string },
): void {
  if (remote.softwareType === SOFTWARE_TYPE_SAFE_MODE) return;
  const builds = STATUS_BYTE_READ_ON_APPLICATION[architecture] ?? [];
  if (remote.softwareType === 0 && remote.firmware !== undefined && builds.includes(remote.firmware)) return;
  throw new RailError(
    `the remote reports software type ${remote.softwareType} and firmware ${remote.firmware ?? 'unknown'}: `
      + 'the status byte handler was read in the safe mode image and in the application builds '
      + `${builds.join(', ') || 'none'} only`,
  );
}

/**
 * Where a remote stages an application image before installing it. Arch 14: external flash from
 * `0x000000`, Logitech's region 2 for skin 66, up to the embedded configuration at `0x020000`, their
 * region 3. Two 64 KiB erase blocks, and the copy limit fits inside them.
 *
 * **Arch 12 (Harmony One), decision 62**: the stored copy's own 128 KiB, `0x3D0000` to `0x3F0000`, the
 * two 64 KiB sectors its safe mode copies from, and nowhere else: below it is the configuration region,
 * whose ceiling is this region's start, and above it the part's top sector, which an erase is accepted
 * at too and which nothing here reaches.
 */
export const STAGING_REGION: Readonly<Record<number, { readonly start: number; readonly end: number }>> = {
  12: { start: 0x3d0000, end: 0x3f0000 },
  14: { start: 0x000000, end: 0x020000 },
};

/**
 * **Data memory `0x100`, the update status byte**, on the architectures whose safe mode installs when it
 * reads 2 there. On the Harmony One it also takes 6, which erases the application and copies nothing
 * over it, so no write path may put anything there but the status write's own 0 and 2: the RAM write
 * refuses the address, `assertRamWriteAllowed`. Decision 62.
 */
export const UPDATE_STATUS_DATA_ADDRESS = 0x100;

/**
 * The named door for writing a firmware image into the staging region. Beside `WRITES_ENABLED` and
 * `HARMONY_FIRMWARE_REINSTALL`, not instead of them.
 */
export const FIRMWARE_STAGE: boolean = process.env['HARMONY_FIRMWARE_STAGE'] === '1';

/**
 * Throws unless `image` may be written into the staging region of the remote on the cable. Section
 * 297, and **the one place this project writes flash outside a configuration region**, by the
 * decision of 29 September 2026, decision 18.
 *
 * * **The staging region and nothing else**, erased whole and in 64 KiB blocks, so neither the embedded
 *   configuration at `0x020000` nor anything in the processor is reachable from here. The processor's
 *   own flash is written by the remote's safe mode image, at start up, and only from what is staged.
 * * **Only an image that verifies**, by the same check the safe mode image makes after its copy, and
 *   within its copy limit. An image that did not verify would be copied and then refused at start up,
 *   leaving safe mode running with the application erased, which the reinstall can still repair from
 *   a good staged image but not from this one.
 * * **The status byte first**: staging sets it to 0 before the erase, as Logitech's template does, so
 *   a restart during the write installs nothing. That byte's handler has to be read in the mode the
 *   remote is in, which is `assertStatusByteReadOn`.
 *
 * **What this does not check**, since the documents say more than the code does: that the image is
 * Logitech's and unmodified, which a verifying checksum does not show, the seed and the algorithm
 * being public; and that the region matches a lab backup, which is `reinstall-firmware.ts`'s check and
 * not this function's. Both are the operator's, recorded in section 297. So this rail cannot tell
 * Logitech's image from a changed one: the fingerprint check is the install's, `installFirmware`.
 */
export function assertStagingAllowed(
  p: Pick<WritePermission, 'architecture' | 'identityBlock' | 'permittedUnit'>,
  remote: { readonly softwareType: number; readonly firmware?: string },
  image: Uint8Array,
): void {
  if (!WRITES_ENABLED) {
    throw new RailError(
      'writing is disabled: this build is read only (set HARMONY_ENABLE_WRITES=1 knowing why)',
    );
  }
  if (!FIRMWARE_STAGE) {
    throw new RailError(
      'staging a firmware image needs HARMONY_FIRMWARE_STAGE=1 as well as HARMONY_ENABLE_WRITES=1: '
        + 'it erases the staged copy the reinstall repairs a remote from',
    );
  }
  assertUnitIsPermitted(p);
  const region = STAGING_REGION[p.architecture];
  if (region === undefined) {
    throw new RailError(`architecture ${p.architecture} has no staging region read from its firmware`);
  }
  assertStatusByteReadOn(p.architecture, remote);
  const limit = installCopyLimit(p.architecture);
  const check = checkFirmwareImage(image);
  if (!check.verifies || check.size !== image.length) {
    throw new RailError(
      'the image to stage does not verify at its own stated length, so the remote would refuse it '
        + 'after copying it in',
    );
  }
  if (check.size > limit || check.size > region.end - region.start) {
    throw new RailError(
      `the image is ${check.size} bytes and the safe mode image copies at most ${limit}`,
    );
  }
}

/**
 * The one door through the odd count refusal, for an experiment that needs the hang itself.
 *
 * `readInternalMemory` refuses an odd count because such a read never terminates and the response
 * sender has no bound, sections 94 and 96. That refusal stays. But twice now an experiment has
 * needed the hang as its subject rather than as an accident, and both times the refusal was
 * bypassed by editing `remote.ts` and editing it back afterwards. **That is worse than a named
 * door**: a safety rail modified under time pressure, twice, with nothing in the tests to say it
 * happened.
 *
 * So this is the door, and it is shaped like the write flag: off unless the environment says
 * otherwise, and it says what it will do rather than what it permits. A caller that reaches for it
 * has to have set `HARMONY_ODD_READ_EXPERIMENT=1`, which is not something anybody sets by accident.
 *
 * **It will hang the remote.** Every hang so far has cleared itself in about three seconds at a new
 * device path, and the config read back identical afterwards, but the loop scribbles at least 2247
 * bytes of flash content over data memory on its way, so a remote is not the same afterwards until
 * its batteries come out.
 */
export const ODD_READ_EXPERIMENT: boolean = process.env['HARMONY_ODD_READ_EXPERIMENT'] === '1';

export function assertDeliberateHangAllowed(count: number): void {
  if (!ODD_READ_EXPERIMENT) {
    throw new RailError(
      'a deliberate hang needs HARMONY_ODD_READ_EXPERIMENT=1: this read never terminates and ' +
        'writes flash content over the remote\'s data memory, sections 94 and 96',
    );
  }
  if (count % 2 === 0) {
    throw new RailError(
      `a count of ${count} is even, so it terminates: this entry point is for the hang itself, ` +
        'and an even count belongs on the ordinary read path',
    );
  }
}

/**
 * The firmware is never written, by any path but one.
 *
 * The exception is `assertStagingAllowed`: an image Logitech built, verified, written into the
 * staging region of an arch 14 remote for its own safe mode image to install, decision 18. Nothing
 * here writes the processor's flash, and nothing modifies an image.
 *
 * There is no permission object that makes this return, which is why it takes none. It exists so
 * that a caller reaching for a firmware write finds a refusal with a reason attached rather than
 * an absence, and so that the rule is greppable.
 */
export function assertFirmwareWriteRefused(): never {
  throw new RailError(
    'firmware is never written by this project: the route to everything here is generating ' +
      'config files, and a bad firmware write has no recovery path',
  );
}

/**
 * The named door for the first write this project has ever performed.
 *
 * `WRITES_ENABLED` is the build flag and every condition in `WritePermission` still applies; this
 * is a second, single purpose door in front of the **rehearsal**, and it exists for the same reason
 * `ODD_READ_EXPERIMENT` does. That reason is recorded there and is worth repeating: the odd read
 * refusal was twice bypassed by editing `remote.ts` and editing it back, and a rail edited under
 * time pressure with nothing in the tests to say so is worse than a door that announces itself.
 *
 * A first write is exactly the situation that invites such an edit. The recovery route it depends
 * on is unproven, which is the whole reason the rehearsal writes bytes a remote already holds, so
 * the operator has to say out loud that this is the run where that is understood.
 *
 * It is deliberately not per architecture and not per address: those are `assertFlashWriteAllowed`'s
 * job, and a door that duplicated them would be a second copy of a rail, which is the state this
 * repository's oldest rule forbids.
 */
export const FIRST_WRITE: boolean = process.env['HARMONY_FIRST_WRITE'] === '1';

export function assertFirstWriteAllowed(): void {
  if (!WRITES_ENABLED) {
    throw new RailError(
      'writing is disabled: this build is read only (set HARMONY_ENABLE_WRITES=1 knowing why)',
    );
  }
  if (!FIRST_WRITE) {
    throw new RailError(
      'the write rehearsal needs HARMONY_FIRST_WRITE=1 as well as HARMONY_ENABLE_WRITES=1: this ' +
        'is the first write this project has performed, on an irreplaceable unit, and the restore ' +
        'route it relies on has never been exercised',
    );
  }
}

/**
 * The architectures whose settings store may be written over USB, section 304. Its own list, like the
 * reset escape's and the RAM write's, because a flash demonstration buys nothing here: the store is
 * internal program memory, two 1 KiB blocks from `0x01EC00`, which no other rail covers and no
 * `WRITE_FLASH` reaches.
 */
export const ARCHITECTURES_WITH_A_SETTINGS_WRITE_TARGET: readonly number[] = [14];

/**
 * The firmware builds whose settings write is read, per architecture. The 0.2 builds of the Harmony 600 and 650
 * are byte identical over the whole path, sections 304 and 305, and the write was sent to a Harmony 600. On the
 * Harmony 650's 0.4, the Harmony 665's 0.5 and the Harmony 700's 2.8 the version handler, the parser, the
 * executor, the reply and the store's whole manager are the 0.2 instructions with only data addresses and call
 * targets moved, but for the gate's third range and the table picker's bounds; one instruction compares the
 * command state with `0xB3` and the store's write has the same callers, so nothing else runs on a write there,
 * `reference/architectures/harmony-600-650-700/usb.md`. The Harmony 700's 2.5 is not read, so it is refused.
 * `SETTINGS_WRITE_SLOTS` names the same builds, and its test holds the two lists equal.
 */
export const SETTINGS_WRITE_READ_ON: Readonly<Record<number, readonly string[]>> = {
  14: ['0.2', '0.4', '0.5', '2.8'],
};

/**
 * How many slots of each of its two delay tables a settings write may name on a build, counted from each table's
 * first; the tables themselves are the build's, `delayTablesOf`. The 0.2 builds keep the first five of their
 * six, the slots section 303 read the meaning of, as this rail has since section 305. 0.4, 0.5 and 2.8 take all
 * eight of theirs, the bounds their table picker loads and their keyed save walks, which is the reading the 0.2
 * builds' sixth slot also stands on: widening 0.2 to six is a decision about this table alone.
 */
export const SETTINGS_WRITE_SLOTS: Readonly<Record<number, Readonly<Record<string, number>>>> = {
  14: { '0.2': 5, '0.4': 8, '0.5': 8, '2.8': 8 },
};

/** The named door, beside `HARMONY_ENABLE_WRITES` rather than instead of it. */
export const SETTINGS_WRITE_DOOR: boolean = process.env['HARMONY_SETTINGS_WRITE'] === '1';

/**
 * Throws unless `writes` may be appended to the settings store of the remote on the cable. Sections 304
 * and 305.
 *
 * Every condition is judged on facts `HarmonyRemote.writeSettings` reads off the remote, the lesson of
 * sections 224 and 225; what a caller chooses is the unit record and the writes.
 *
 * * **The store's address is the firmware's choice and not the host's.** A `0xB3` request carries a
 *   setting and a value and nothing else, and the append programs them at the store's next free record,
 *   so no request can name another address. What a request can do that this refuses is start the copy
 *   between the store's blocks, which erases a block of internal program memory two blocks below the
 *   identity block, or the erase of both blocks behind a full store, which loses every saved setting: `predictStoreAfter` refuses any write that would fill the block, and any store not
 *   in the shape every unit here is in.
 * * **Only the delay settings of the build's own tables**, the slots `SETTINGS_WRITE_SLOTS` names: on 0.2
 *   `0x00` to `0x13` and `0x18` to `0x2B`, on 0.4, 0.5 and 2.8 `0x00` to `0x3F`. The same setting number names
 *   a different slot on another build, which is why the set is the build's. The rest of the 255 are unread, and
 *   setting `0x80` is among them.
 * * **At most eight writes**, two slots' worth, so a run is short enough to read back whole.
 */
export function assertSettingsWriteAllowed(
  p: Pick<WritePermission, 'architecture' | 'identityBlock' | 'permittedUnit'>,
  remote: { readonly firmware?: string; readonly store: Uint8Array },
  writes: readonly SettingWrite[],
): void {
  if (!WRITES_ENABLED) {
    throw new RailError(
      'writing is disabled: this build is read only (set HARMONY_ENABLE_WRITES=1 knowing why)',
    );
  }
  if (!SETTINGS_WRITE_DOOR) {
    throw new RailError(
      'a settings write needs HARMONY_SETTINGS_WRITE=1 as well as HARMONY_ENABLE_WRITES=1: it '
        + 'programs the remote\'s own internal program memory, which no other rail covers',
    );
  }
  assertUnitIsPermitted(p);
  if (!ARCHITECTURES_WITH_A_SETTINGS_WRITE_TARGET.includes(p.architecture)) {
    throw new RailError(`architecture ${p.architecture} has no settings store this may write`);
  }
  const builds = SETTINGS_WRITE_READ_ON[p.architecture] ?? [];
  if (remote.firmware === undefined || !builds.includes(remote.firmware)) {
    throw new RailError(
      `the remote runs firmware ${remote.firmware ?? 'unknown'}, and the settings write is read on `
        + `${builds.join(', ') || 'no build'} only`,
    );
  }
  // A name an object carries from its prototype is not a build.
  const slotsOn = SETTINGS_WRITE_SLOTS[p.architecture] ?? {};
  const slots = Object.hasOwn(slotsOn, remote.firmware) ? slotsOn[remote.firmware] : undefined;
  if (slots === undefined) {
    throw new RailError(`no slots are named for a settings write on firmware ${remote.firmware}`);
  }
  const permitted = delaySettingsOf(delayTablesOf(p.architecture, remote.firmware), slots);
  if (writes.length === 0 || writes.length > 8) {
    throw new RailError(`a settings write takes one to eight records, and this is ${writes.length}`);
  }
  for (const { setting, value } of writes) {
    if (!permitted.includes(setting)) {
      throw new RailError(
        `setting 0x${setting.toString(16)} is not a delay setting a write may name on firmware `
          + `${remote.firmware}, and the others are unread`,
      );
    }
    if (!Number.isInteger(value) || value < 0 || value > 0xff) {
      throw new RailError(`a setting holds one byte, and ${value} is not one`);
    }
  }
  try {
    predictStoreAfter(remote.store, writes);
  } catch (error: unknown) {
    throw new RailError(`refusing the settings write: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// ---------------------------------------------------------------------------------------------------
// Learning a code: the session's two requests and the two that bracket it, on the builds read. Decision 61.
// ---------------------------------------------------------------------------------------------------

/**
 * The architectures a learn session may be opened on. Its own list, like the settings write's, because
 * neither a flash demonstration nor any other path buys it: a session writes no flash and no settings,
 * only data memory, and it moves the remote into a state in which any command but the stop ends the
 * session and is lost, `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code". Arch 12, the
 * Harmony One, runs the same session, `reference/architectures/harmony-one/usb.md`, "Learning a code".
 */
export const ARCHITECTURES_WITH_A_LEARN_TARGET: readonly number[] = [14, 12];

/**
 * The firmware builds a learn session may be opened on, per architecture: the 0.2 builds of the Harmony 600
 * and 650, byte identical over the capture, the command layer, the USB mode loop and the report arm,
 * and the Harmony 700's 2.5 and 2.8, the Harmony 665's 0.5 and the Harmony 650's 0.4, the same instructions
 * with their data moved, `learn.test.ts`. Every other build is refused.
 */
export const LEARN_READ_ON: Readonly<Record<number, readonly string[]>> = {
  14: ['0.2', '2.5', '2.8', '0.5', '0.4'],
  // The Harmony One's 3.4, whose capture is the 0.2 builds' instruction for instruction, `learn.test.ts`.
  12: ['3.4'],
};

/** The named door, beside `HARMONY_ENABLE_WRITES` rather than instead of it. */
export const LEARN_DOOR: boolean = process.env['HARMONY_LEARN'] === '1';

/**
 * The only four reports a learn sends, byte for byte, the rest of each report zero: `0x70` and `0x80`,
 * bare, and around them the restart command's start learn and stop learn, `A3 0A 07 00` and
 * `A3 0A 08 00`, as Logitech's client sends them, decision 61. Kept as bytes rather than as command
 * numbers, so a payload, a length nibble, another entry point, another configuration type or a stray
 * byte past the command is refused as surely as another command is.
 *
 * **Why the two entry points and no other.** On the 0.2 builds the restart command's arm acts for entry
 * points 5, 7, 8, 9 and 10 and starts that entry of the configuration's leading list; 7 enters "Ready to
 * learn" and 8 enters "Command Received" with the timer back to "USB Connected", in every build of ours
 * and every Logitech compile read, and nothing on that path writes the top level mode, the command state
 * but for the arm's own, the restart flag, the flag of the opening words or the capture,
 * `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code". The other three start
 * entries no learn needs, and selector `0x0A` gets no reply at all on the Harmony 880 and 885, which
 * `ARCHITECTURES_WITH_A_LEARN_TARGET` keeps out. **Stop learn's order is the session's to keep**: the
 * session's own loop never runs the configuration, so stop learn sent inside a session would never be
 * answered; `runLearnSession` sends it only after the stop's answer, and this rail judges bytes, not order.
 */
const LEARN_REPORTS: readonly (readonly number[])[] = [
  [START_IRCAP],
  [STOP_IRCAP],
  [WRITE_MISC | 3, MISC_RESTART, RESTART_START_LEARN, 0x00],
  [WRITE_MISC | 3, MISC_RESTART, RESTART_STOP_LEARN, 0x00],
].map((bytes) => {

  const report = new Array<number>(REPORT_SIZE).fill(0);
  bytes.forEach((byte, at) => {
    report[at] = byte;
  });

  return report;

});

/**
 * Throws unless `report` may be sent to the remote on the cable as part of a learn session.
 *
 * Every condition is judged on facts `HarmonyRemote.learnCode` reads off the remote, as the settings
 * write's are: the architecture and the build off the version block, the unit off its identity block.
 * What a caller chooses is the unit record and nothing else; the report is the session's own.
 *
 * * **Four reports and no others.** The session is `0x70`, the reports the remote sends, and `0x80`,
 *   between start learn and stop learn; anything else sent while the session is open ends it
 *   unanswered, so this refuses every report but those four exactly, and none of them joins the
 *   transport's list of reads, which would let them through for every caller.
 * * **The skin is the unit check's to judge and not this rail's.** The 600 and the 650 on 0.2 are byte
 *   identical over everything a session runs, so the build is what is read; which of them is on the
 *   cable is the identity block's answer.
 */
export function assertLearnAllowed(
  p: Pick<WritePermission, 'architecture' | 'identityBlock' | 'permittedUnit'>,
  remote: { readonly firmware?: string },
  report: Uint8Array,
): void {
  if (!WRITES_ENABLED) {
    throw new RailError(
      'writing is disabled: this build is read only (set HARMONY_ENABLE_WRITES=1 knowing why)',
    );
  }
  if (!LEARN_DOOR) {
    throw new RailError(
      'a learn session needs HARMONY_LEARN=1 as well as HARMONY_ENABLE_WRITES=1: it moves the remote '
        + 'into a state no other path enters, in which any command but the stop is lost',
    );
  }
  assertUnitIsPermitted(p);
  if (!ARCHITECTURES_WITH_A_LEARN_TARGET.includes(p.architecture)) {
    throw new RailError(`architecture ${p.architecture} has no learn session this may open`);
  }
  const builds = LEARN_READ_ON[p.architecture] ?? [];
  if (remote.firmware === undefined || !builds.includes(remote.firmware)) {
    throw new RailError(
      `the remote runs firmware ${remote.firmware ?? 'unknown'}, and the learn session is read on `
        + `${builds.join(', ') || 'no build'} only`,
    );
  }
  const exact = LEARN_REPORTS.some((allowed) => report.length === allowed.length
    && allowed.every((byte, at) => report[at] === byte));
  if (!exact) {
    throw new RailError(
      `a learn sends a3 0a 07 00, 0x70 and 0x80, bare, and a3 0a 08 00, and nothing else; this report opens `
        + `0x${(report[0] ?? 0).toString(16).padStart(2, '0')}`,
    );
  }
}

// ---------------------------------------------------------------------------------------------------
// Learning a code over the file protocol: the Harmony 300 and 350, the same session behind /ir/ir_cap.
// ---------------------------------------------------------------------------------------------------

/**
 * The architectures a learn over the file protocol may be opened on: 16, the Harmony 300 and 350. Its own list beside
 * `ARCHITECTURES_WITH_A_LEARN_TARGET`, since the two protocols' requests share no byte, and beside the file write's,
 * since a learn opens a file for reading and writes none, `reference/usb-protocol/file-protocol.md`, "Learning a code".
 */
export const ARCHITECTURES_WITH_A_FILE_LEARN_TARGET: readonly number[] = [16];

/**
 * The builds whose session behind `/ir/ir_cap` is read, as the identity file states them in `fw_ver`: application 1.4,
 * the Harmony 350's and the Harmony 300's build of it, `packages/usb/test/write/filelearn.test.ts`.
 */
export const FILE_LEARN_READ_ON: readonly string[] = ['1.4.0'];

/** The one file a learn opens, the capture stream. */
export const FILE_LEARN_PATH = '/ir/ir_cap';

/**
 * The four reports of a learn over the file protocol on `handle`, byte for byte and the rest of each report zero: the
 * open of `/ir/ir_cap` for reading, one read of the handle asking for no packets, device control `0x06` with `0x06`
 * on it, and its close. The open alone before a handle is known. Written out as bytes rather than built by the file
 * protocol's encoder, which lives on the other side of the guard, so that the rail and the sender are two readings.
 */
export function fileLearnReports(handle: number | undefined): number[][] {

  const path = [...new TextEncoder().encode(FILE_LEARN_PATH)];
  const open = [0xff, 0x01, 0x00, 0x02, 0x80, ...path, 0x00, 0x80, 0x52, 0x00];
  const onHandle = handle === undefined
    ? []
    : [
      [0xff, 0x04, 0x00, 0x02, 0x01, handle, 0x01, 0x00],
      [0xff, 0x06, 0x00, 0x02, 0x01, handle, 0x01, 0x06],
      [0xff, 0x07, 0x00, 0x01, 0x01, handle],
    ];

  return [open, ...onHandle].map((bytes) => {
    const report = new Array<number>(REPORT_SIZE).fill(0);
    bytes.forEach((byte, at) => {
      report[at] = byte;
    });
    return report;
  });

}

/** What `assertFileLearnAllowed` judges a learn on, each read off the remote before the session. */
export interface FileLearnPermission {
  /** `/sys/sysinfo` as read off the remote and parsed. */
  readonly sysinfo: ReadonlyMap<string, string>;
  /** `/sys/guid` as read off the remote. */
  readonly guid: Uint8Array;
  /** The unit this learn is meant for, from the lab's `units/<label>.txt`, never from the remote. */
  readonly permittedUnit: Uint8Array;
}

/**
 * Throws unless `report` may be sent to the file based remote these facts were read off as part of a learn, on the
 * handle the open answered, `handle`, undefined before it has.
 *
 * * **Both switches**, `HARMONY_ENABLE_WRITES` and `HARMONY_LEARN`, the command protocol's learn door: the hazard is
 *   the same session.
 * * **Architecture 16 and a build read**, off the identity file.
 * * **The unit**, `/sys/guid` against the record, as the file write checks it.
 * * **The four reports and no others**, `fileLearnReports`.
 */
export function assertFileLearnAllowed(
  p: FileLearnPermission,
  report: Uint8Array,
  handle: number | undefined,
): void {
  if (!WRITES_ENABLED) {
    throw new RailError(
      'writing is disabled: this build is read only (set HARMONY_ENABLE_WRITES=1 knowing why)',
    );
  }
  if (!LEARN_DOOR) {
    throw new RailError(
      'a learn session needs HARMONY_LEARN=1 as well as HARMONY_ENABLE_WRITES=1: it moves the remote '
        + 'into a state no other path enters',
    );
  }
  const stated = p.sysinfo.get('arch');
  const architecture = stated === undefined ? Number.NaN : Number.parseInt(stated, 16);
  if (!ARCHITECTURES_WITH_A_FILE_LEARN_TARGET.includes(architecture)) {
    throw new RailError(`the remote states architecture ${stated ?? 'nothing'}, which has no file learn this may open`);
  }
  const build = p.sysinfo.get('fw_ver');
  if (build === undefined || !FILE_LEARN_READ_ON.includes(build)) {
    throw new RailError(
      `the remote runs firmware ${build ?? 'unknown'}, and the learn behind ${FILE_LEARN_PATH} is read on `
        + `${FILE_LEARN_READ_ON.join(', ')} only`,
    );
  }
  assertUnitIsPermitted({ identityBlock: p.guid, permittedUnit: p.permittedUnit });
  const exact = fileLearnReports(handle).some((allowed) => report.length === allowed.length
    && allowed.every((byte, at) => report[at] === byte));
  if (!exact) {
    throw new RailError(
      `a learn over the file protocol opens ${FILE_LEARN_PATH} for reading, reads its handle once, ends it with `
        + 'device control 6 and closes it, and sends nothing else',
    );
  }
}

// ---------------------------------------------------------------------------------------------------
// Learning a code on the Harmony Touch: the same four requests behind /ir/ir_cap, as Logitech's client sends them.
// ---------------------------------------------------------------------------------------------------

/**
 * The architecture a Harmony Touch's learn may be opened on, as the remote states it in its identity file: 17, the
 * firmware's number, shared with the hubs, where Logitech's templates say 18,
 * `reference/architectures/harmony-touch/README.md`. Its own list beside the file learn's, since the remote, its
 * program and the check of the unit differ, though the four requests are the same bytes: one list per path.
 */
export const ARCHITECTURES_WITH_A_TOUCH_LEARN_TARGET: readonly number[] = [17];

/**
 * The skins a Harmony Touch's learn may be sent to: 99, the Touch's. A Harmony Elite, skin 111, runs the same image
 * and is not on it, since decision 36 permits it reads only, as the request channel's read only list has it.
 */
export const TOUCH_LEARN_SKINS: readonly number[] = [99];

/**
 * The builds a Harmony Touch's learn may be sent on, as the identity file states them in `fw_ver`: 4.15.330, the
 * production build whose `/ir/ir_cap` the reference reads and every recorded sync ran on,
 * `reference/architectures/harmony-touch/api/names.md`. A list of its own beside the request channel's, which holds
 * the same build today, so that a build added there for a request does not open a learn.
 */
export const TOUCH_LEARN_READ_ON: readonly string[] = ['4.15.330'];

/** What `assertTouchLearnAllowed` judges a Touch's learn on, read off the remote before the session. */
export interface TouchLearnPermission {
  /** `/sys/sysinfo` as read off the remote and parsed, one field per name. A Touch refuses `/sys/guid`. */
  readonly sysinfo: ReadonlyMap<string, string>;
  /** The unit this learn is meant for, the lab's `units/touch.txt`, never from the remote. */
  readonly permittedUnit: Uint8Array;
}

/**
 * Throws unless `report` may be sent to the Harmony Touch these facts were read off as part of a learn, on the handle
 * the open answered, `handle`, undefined before it has.
 *
 * * **Both switches**, `HARMONY_ENABLE_WRITES` and `HARMONY_LEARN`, as for every learn, the build flag first.
 * * **Architecture 17, skin 99 and the Touch's product id**, off the identity file: a Harmony Elite is refused here.
 * * **Build 4.15.330**, `TOUCH_LEARN_READ_ON`.
 * * **The unit by its serial**, `assertTouchUnit`, as the request channel compares it: the identity file's
 *   `serial_number` through `touchUnitIdentity` against the record, and a packet length of 64. A Touch refuses
 *   `/sys/guid`, so the serial is the one thing on the cable that tells two apart.
 * * **The four reports and no others**, `fileLearnReports`: the Harmony 300 and 350's bytes, which are the Touch's,
 *   since Logitech's client sends a Touch the same four, `reference/remotes/harmony-touch/usb.md`, "Learning a code".
 *
 * What it does not judge is when each report goes: the order, the waits and where a learn gives up are the
 * dialect's, `touchLearnDialect`, which follows Logitech's client.
 */
export function assertTouchLearnAllowed(
  p: TouchLearnPermission,
  report: Uint8Array,
  handle: number | undefined,
): void {
  if (!WRITES_ENABLED) {
    throw new RailError(
      'writing is disabled: this build is read only (set HARMONY_ENABLE_WRITES=1 knowing why)',
    );
  }
  if (!LEARN_DOOR) {
    throw new RailError(
      'a learn session needs HARMONY_LEARN=1 as well as HARMONY_ENABLE_WRITES=1: it moves the remote '
        + 'into a state no other path enters',
    );
  }
  const number = (field: string): number => Number.parseInt(p.sysinfo.get(field) ?? '', 16);
  if (!ARCHITECTURES_WITH_A_TOUCH_LEARN_TARGET.includes(number('arch'))
    || !TOUCH_LEARN_SKINS.includes(number('skin'))
    || number('usb_product_id') !== TOUCH_PRODUCT_ID) {
    throw new RailError(
      `the remote states architecture ${p.sysinfo.get('arch') ?? 'nothing'}, skin ${p.sysinfo.get('skin') ?? 'nothing'} `
        + `and product ${p.sysinfo.get('usb_product_id') ?? 'nothing'}, and a Touch's learn is sent to a Harmony `
        + 'Touch alone: architecture 0x11, skin 0x63, product 0xc12b',
    );
  }
  const build = p.sysinfo.get('fw_ver');
  if (build === undefined || !TOUCH_LEARN_READ_ON.includes(build)) {
    throw new RailError(
      `the remote runs firmware ${build ?? 'unknown'}, and a Touch's learn behind ${FILE_LEARN_PATH} is sent on `
        + `${TOUCH_LEARN_READ_ON.join(', ')} only`,
    );
  }
  // The packet length and the unit, as the request channel judges them; its own build check holds the same build.
  assertTouchUnit(p);
  const exact = fileLearnReports(handle).some((allowed) => report.length === allowed.length
    && allowed.every((byte, at) => report[at] === byte));
  if (!exact) {
    throw new RailError(
      `a Touch's learn opens ${FILE_LEARN_PATH} for reading, reads its handle once, ends it with device control 6 `
        + 'and closes it, and sends nothing else',
    );
  }
}

// ---------------------------------------------------------------------------------------------------
// The file based family's write path: the Harmony 300 and the Harmony 350, under decision 26.
// ---------------------------------------------------------------------------------------------------

/**
 * The named door for writing a configuration to a remote of the file based family, beside
 * `HARMONY_ENABLE_WRITES` rather than instead of it.
 *
 * **Its own door, and not the flash write's**, because nothing about the command protocol's rails
 * reaches this family: there is no address to bound, no erase to align and no block to compare. What
 * the firmware does instead is erase the whole configuration the moment a host opens it for writing,
 * before it answers the open, `tests/harmony_300_350/test_harmony_350_file_write.py`. So a run with both flags set
 * has destroyed the remote's configuration by its second command, and the operator has to have said
 * out loud that this is understood.
 *
 * Both bench units of the family may be written, decision 26, and the unit check below is what says
 * which one is on the cable.
 */
export const FILE_WRITE_DOOR: boolean = process.env['HARMONY_FILE_WRITE'] === '1';

/**
 * The architectures whose file write path is read: arch 16, the Harmony 300 and the Harmony 350, as
 * their identity file states it (`arch 0x10`). One firmware build, 1.4, read in
 * `tests/harmony_300_350/test_harmony_350_file_write.py`; the Harmony Touch generation speaks the same protocol and its
 * firmware is not read, so it is not here and its own `arch` refuses.
 */
export const ARCHITECTURES_WITH_A_FILE_WRITE_TARGET: readonly number[] = [16];

/**
 * The paths the file write path will open for writing, **an allow list of one**.
 *
 * The firmware refuses no writable row of its file table: fourteen rows allow writing, among them
 * `/fw/bootloader` and `/fw/safemode` in the processor's own program flash, and an open for writing
 * erases what it opens, `reference/architectures/harmony-300-350/usb.md`. So the bound is this list
 * and nothing in the remote. Checked here, before anything is sent, and again on the bytes of the
 * open request by `guardFileProtocol`, since a rail on a function is not a rail on the transport.
 */
export const FILE_WRITE_PATHS: readonly string[] = ['/cfg/usercfg'];

/**
 * Where `/cfg/usercfg` sits on the external flash, which is also the base the container is linked
 * for: its `end_addr` field is `0x020000` plus the offset of its end marker. The firmware's file table
 * row 5, `reference/architectures/harmony-300-350/memory.md`.
 */
export const FILE_FAMILY_CONFIG_BASE = 0x020000;

/**
 * The most a configuration may hold: `/cfg/usercfg`'s own size in the firmware's file table, 256 KiB.
 *
 * **Not the 384 KiB the open erases, and the difference is the log.** The open for writing erases six
 * 64 KiB blocks from `0x020000`, the file's 256 KiB and the 128 KiB after it, which on a 512 KiB flash
 * part is `/cfg/log`. The write itself is unbounded in the firmware: it programs each packet at a
 * running address and never compares it with the file's size. So a writer bounded by the erase would be
 * allowed to write a configuration into the log's place, which the firmware places there at start from
 * the flash part's identity. The file's own size is the bound that keeps a write inside the file.
 */
export const FILE_FAMILY_CONFIG_MAX = 0x040000;

/**
 * The report length the file write path is built for, which is what fixes a data packet's payload at
 * 62 bytes. The identity file states it as `link_packet_length`, and the write refuses a remote that
 * states anything else rather than sending packets sized for a length it does not use.
 */
export const FILE_FAMILY_PACKET_LENGTH = 64;

const FILE_FAMILY_MAGIC = 'GSPM';
const FILE_FAMILY_HEADER_MARKER = 'LWJL';
const FILE_FAMILY_END_MARKER = 'PTYY';
/** `0x0B + 4 * 15`: fifteen pointer slots, and the firmware's validator hardcodes it, section 259. */
const FILE_FAMILY_HEADER_MARKER_OFFSET = 0x47;

function asciiAt(bytes: Uint8Array, at: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(at, at + length));
}

/** What `assertFileFamilyContainer` read off a container it accepted. */
export interface FileFamilyContainer {
  /** The checksum word stored ahead of the end marker, which is what the remote's check compares. */
  readonly storedChecksum: number;
  /** The container's `end_addr` field, the flash address of its end marker. */
  readonly endAddr: number;
  /** How many bytes a read of `/cfg/usercfg` returns once this is written: the end marker is not served. */
  readonly readLength: number;
}

/**
 * Throws unless `container` is a whole configuration for the Harmony 300 and 350 family, in the form a
 * remote of that family validates at start.
 *
 * Every check is one the firmware makes, `tests/harmony_300_350/test_harmony_350_file_write.py`, and so a container
 * failing any of them is one the remote would leave unused with no configuration to fall back on:
 *
 * * `GSPM` at its start and `LWJL` at `0x47`, which the check command and the boot validator both
 *   test. `LWJL` at `0x47` also says fifteen pointer slots, which is this family's count and no other's,
 *   so a Harmony One or Harmony 600 container, which share the cookie, is refused here.
 * * `end_addr` at offset 4 naming exactly the end marker's place above `0x020000`, since the boot
 *   validator looks for the marker there and the read size is computed from it.
 * * **`PTYY` as the last four bytes.** A read of `/cfg/usercfg` comes back four bytes short of a
 *   container and the boot validator demands the marker, so a container taken from a read has to have
 *   it put back. The first plan for this path said to take the marker off, and the firmware reading
 *   says the opposite; the firmware wins, decision 2.
 * * the stored trailer checksum recomputing, since the boot validator recomputes it whenever setting
 *   `0x80` asks for it, which an absent setting does.
 * * a length no greater than the file's own size, `FILE_FAMILY_CONFIG_MAX`, because the firmware
 *   bounds nothing.
 */
export function assertFileFamilyContainer(container: Uint8Array): FileFamilyContainer {
  const length = container.length;
  const minimum = FILE_FAMILY_HEADER_MARKER_OFFSET + 4 + TRAILER_CHECKSUM_OFFSET;
  if (length < minimum) {
    throw new RailError(`a configuration of ${length} bytes is too short to hold this family's header`);
  }
  if (length > FILE_FAMILY_CONFIG_MAX) {
    throw new RailError(
      `a configuration of ${length} bytes is longer than /cfg/usercfg's ${FILE_FAMILY_CONFIG_MAX}: the `
        + 'firmware does not bound a write, so the bytes past the file would land in the log',
    );
  }
  if (asciiAt(container, 0, 4) !== FILE_FAMILY_MAGIC) {
    throw new RailError(`the file does not start with ${FILE_FAMILY_MAGIC}, so it is not a configuration`);
  }
  if (asciiAt(container, FILE_FAMILY_HEADER_MARKER_OFFSET, 4) !== FILE_FAMILY_HEADER_MARKER) {
    throw new RailError(
      `no ${FILE_FAMILY_HEADER_MARKER} at 0x${FILE_FAMILY_HEADER_MARKER_OFFSET.toString(16)}: this is not `
        + 'a fifteen slot container, which is the only kind the Harmony 300 and 350 firmware accepts',
    );
  }
  if (asciiAt(container, length - 4, 4) !== FILE_FAMILY_END_MARKER) {
    throw new RailError(
      `the file does not end in ${FILE_FAMILY_END_MARKER}. A read of /cfg/usercfg comes back four bytes `
        + 'short of a container, and the remote\'s start up check demands the marker, so it has to be '
        + 'put back before a write',
    );
  }
  const view = new DataView(container.buffer, container.byteOffset, container.byteLength);
  const endAddr = view.getUint32(4, true);
  const expectedEnd = FILE_FAMILY_CONFIG_BASE + length - 4;
  if (endAddr !== expectedEnd) {
    throw new RailError(
      `end_addr says 0x${endAddr.toString(16)} and the end marker is at 0x${expectedEnd.toString(16)}: `
        + 'the remote looks for the marker where end_addr says, so it would refuse this file',
    );
  }
  const storedChecksum = view.getUint16(length - TRAILER_CHECKSUM_OFFSET, true);
  const recomputed = trailerChecksum(container);
  if (storedChecksum !== recomputed) {
    throw new RailError(
      `the stored trailer checksum is 0x${storedChecksum.toString(16)} and the bytes recompute to `
        + `0x${recomputed.toString(16)}: the remote would refuse this configuration at start`,
    );
  }
  return { storedChecksum, endAddr, readLength: length - 4 };
}

/**
 * Everything the file write path needs judged before it sends its first command.
 *
 * The same lesson as `WritePermission`, sections 224 and 225: the facts about the remote are read off
 * the remote by `writeFileConfig` itself and handed in here, and what a caller chooses is only what it
 * has to: the path, the bytes and the unit record they are meant for.
 */
export interface FileWritePermission {
  /** The path to open for writing. Anything but `/cfg/usercfg` is refused. */
  readonly path: string;
  /** `/sys/sysinfo` as read off the remote and parsed, one field per name. */
  readonly sysinfo: ReadonlyMap<string, string>;
  /** `/sys/guid` as read off the remote: the same 64 byte identity block the command family keeps in program memory. */
  readonly guid: Uint8Array;
  /** The unit this write is meant for, from the lab's `units/<label>.txt`, never from the remote. */
  readonly permittedUnit: Uint8Array;
  /** The whole container to write, its end marker included. */
  readonly container: Uint8Array;
}

/**
 * Throws unless the remote these facts were read off may be given this container at this path,
 * **leaving the two flags aside**. A dry run asks this; `assertFileWriteAllowed` asks it and the flags.
 *
 * * **the path is on `FILE_WRITE_PATHS`**, the allow list of one.
 * * **the remote states architecture 16** in its identity file, the one whose write path is read.
 * * **it states a packet length of 64**, which the data packets are sized for.
 * * **`/sys/guid` names the unit the permission is for.** That file holds the same 64 byte identity
 *   block a Harmony One keeps in program memory, sixteen `0xEE` and then two GUIDs, and the identity
 *   file's `guid` field is its hex, so `sameUnit` compares it exactly as it compares the others and
 *   refuses a block whose GUIDs are filler. The Harmony 300 and 350 report the same product id, so
 *   this is the only thing on the cable that tells the two bench units apart.
 * * **the container is one this family's firmware accepts**, `assertFileFamilyContainer`.
 */
export function assertFileWriteTarget(p: FileWritePermission): FileFamilyContainer {
  if (!FILE_WRITE_PATHS.includes(p.path)) {
    throw new RailError(
      `refusing to write ${p.path}: the file write path opens ${FILE_WRITE_PATHS.join(', ')} and nothing `
        + 'else. The firmware refuses no writable row of its table, /fw/bootloader and /fw/safemode '
        + 'among them, and opening one for writing erases it',
    );
  }
  const stated = p.sysinfo.get('arch');
  const architecture = stated === undefined ? Number.NaN : Number.parseInt(stated, 16);
  if (!ARCHITECTURES_WITH_A_FILE_WRITE_TARGET.includes(architecture)) {
    throw new RailError(
      `the remote states architecture ${stated ?? 'nothing'}, and the file write path is read for `
        + `architecture ${ARCHITECTURES_WITH_A_FILE_WRITE_TARGET.join(', ')} only (the Harmony 300 and 350)`,
    );
  }
  const packet = Number.parseInt(p.sysinfo.get('link_packet_length') ?? '', 10);
  if (packet !== FILE_FAMILY_PACKET_LENGTH) {
    throw new RailError(
      `the remote states a packet length of ${p.sysinfo.get('link_packet_length') ?? 'nothing'}, and `
        + `the write path sizes its data packets for ${FILE_FAMILY_PACKET_LENGTH}`,
    );
  }
  assertUnitIsPermitted({ identityBlock: p.guid, permittedUnit: p.permittedUnit });
  return assertFileFamilyContainer(p.container);
}

/**
 * Throws unless a configuration may be written to the file based remote these facts were read off.
 *
 * The two flags first, `HARMONY_ENABLE_WRITES` and `HARMONY_FILE_WRITE`, so that a shipped build's
 * refusal names the build flag and not a detail, and then `assertFileWriteTarget`. It is called by
 * `writeFileConfig` after it has read the identity file, `/sys/guid` and the current configuration
 * itself, and only then are reports authorised for the guard, one at a time.
 */
export function assertFileWriteAllowed(p: FileWritePermission): FileFamilyContainer {
  assertFileWriteSwitchedOn();
  return assertFileWriteTarget(p);
}

/**
 * Throws unless both of the file write's flags are set, `HARMONY_ENABLE_WRITES` and `HARMONY_FILE_WRITE`: the first
 * half of `assertFileWriteAllowed`, which asks it again, on its own so that a caller can ask it before it opens a
 * remote, as the sync of a document asks it before it keeps anything or opens the remote. Asking it early moves
 * nothing: the write still asks the whole rail where it always did.
 */
export function assertFileWriteSwitchedOn(): void {
  if (!WRITES_ENABLED) {
    throw new RailError(
      'writing is disabled: this build is read only (set HARMONY_ENABLE_WRITES=1 knowing why)',
    );
  }
  if (!FILE_WRITE_DOOR) {
    throw new RailError(
      'a file write needs HARMONY_FILE_WRITE=1 as well as HARMONY_ENABLE_WRITES=1: opening '
        + '/cfg/usercfg for writing erases the configuration before the remote even answers',
    );
  }
}

// ---------------------------------------------------------------------------------------------------
// The Harmony Touch's request channel, `/sys/hlapi`, under decision 29.
// ---------------------------------------------------------------------------------------------------

/**
 * The named door for writing request lines into a Harmony Touch's `/sys/hlapi`, beside
 * `HARMONY_ENABLE_WRITES` rather than instead of it.
 *
 * **Its own door, and not the file write's**, because what it opens is a different hazard. The Harmony
 * 300 and 350's door erases a configuration; this one hands a line of text to the remote's software, and
 * on this protocol **a request line is itself an action, the way a path can be**,
 * `reference/architectures/harmony-touch/answering-a-sync.md` "Which request names act": among the 120
 * requests the engine registers are a provisioning to another account, the deletion of every stored
 * document, a restart and a firmware install. So every request passes it, the reads included: even a
 * read is a write into `/sys/hlapi`, and the read tier below is a statement about what the engine does
 * with the line, not about the cable.
 *
 * Decision 29 permits writing the bench Touch, and the unit check in `assertTouchRequestTarget` is what
 * says that Touch is the one on the cable.
 */
export const TOUCH_REQUEST_DOOR: boolean = process.env['HARMONY_TOUCH_REQUESTS'] === '1';

/**
 * The one path the request channel opens, for writing a line and then for reading its answer. Every step
 * of a recorded sync is a session on it, `packages/usb/test/touch/touch-recording-decoder.test.ts`, and nothing else is
 * opened for writing by this rail or let through for it by the transport, whatever the flags.
 */
export const TOUCH_REQUEST_PATH = '/sys/hlapi';

/**
 * The requests that read: the engine answers them without changing what the remote stores or queues.
 * Each is the exact name the request line opens with, compared byte for byte: the engine lowers a name's
 * case and falls back from an unregistered verb to the bare name, `api/README.md` "How a name finds its
 * handler", so a looser comparison would let a variant reach a handler this list does not name.
 *
 * * **the provisioning information**, `setup.account` given the verb `getprovisioninfo`: the account and
 *   remote numbers and the mode. Logitech's client sent it in both recorded syncs down, in this spelling,
 *   `touch-recording-decoder.test.ts`; read in the firmware as a read, `api/setup.md`.
 * * **`harmony.engine?getconfighash`**: the entity tags of the stored activity, device and protocol lists
 *   and the context, `api/engine.md`. **Never sent by anybody**: Logitech's client does not use it, so
 *   this spelling is the long form the dispatcher's rule makes of it, the area and command after the
 *   last dot on each side of the slash, `api/README.md`, the form every request Logitech's client sends
 *   takes. Its answer is refused while a sync runs.
 */
export const TOUCH_READ_REQUESTS: readonly string[] = [
  'vnd.logitech.setup/vnd.logitech.account?getprovisioninfo',
  'vnd.logitech.harmony/vnd.logitech.harmony.engine?getconfighash',
];

/**
 * The requests a sync makes, each of which changes something on the remote, so they are a tier of their
 * own. All four are in the recorded syncs in this exact spelling,
 * `touch-recording-decoder.test.ts`, and `answering-a-sync.md`'s table says what each does:
 *
 * * **hand the remote's own changes up**, `setup.syncremotechanges`: copies the set aside and queues
 *   what changed on the remote, so that the next step does not discard it
 * * **sync from the account**, `setup.sync` with no verb: empties the set aside and the queue and queues
 *   the six documents. With a verb it is a different request, `?deleteresources` among them, and the
 *   exact comparison is what keeps those out
 * * **read the next request list**, `proxy.request` read: a read in effect, though it marks what it
 *   hands over as pending
 * * **write the answers**, `proxy.response` write: the answers go into the set the remote commits
 *
 * **What this rail does not protect against: what the answers say.** Nothing here reads the `responses`
 * argument of an answer write. The remote saves a document that is valid JSON whatever it holds, and one that
 * lacks a list the engine's reader walks, or an entry's type name it searches, makes the reader raise when
 * the engine tries the gathered set, which ends the task that loads the configuration,
 * `reference/architectures/harmony-touch/firmware.md`
 * "A configuration that fails to load". **The protection is upstream of the rail**: the answerer refuses a
 * set the codec's reader and check reject before any of it is written, since this rail reads no answer and
 * cannot clear what a bad set leaves, `syncTouch` in `packages/remote/src/touchsync.ts`. **The way back
 * when that protection fails is the recovery tier below**, `TOUCH_RECOVERY_REQUESTS`, behind a flag of its
 * own: a sync of ours stopped halfway, after `setup.sync` and before the commit, is cleared by the abort or a
 * restart, and a committed set the reader raises on by the delete and a restart, none of which is on this
 * list.
 */
export const TOUCH_SYNC_REQUESTS: readonly string[] = [
  'vnd.logitech.setup/vnd.logitech.syncRemoteChanges',
  'vnd.logitech.setup/vnd.logitech.sync',
  'vnd.logitech.proxy/vnd.logitech.request?read',
  'vnd.logitech.proxy/vnd.logitech.response?write',
];

/**
 * The named door for the recovery tier, `TOUCH_RECOVERY_REQUESTS`, on top of `HARMONY_ENABLE_WRITES` and
 * `HARMONY_TOUCH_REQUESTS` and never instead of them. Decided on 5 November 2026, `docs/decisions.md`
 * decision 29. **A door of its own because these three are for a person at the bench after a write has gone
 * wrong**, not for a sync, and each changes the remote in a way no request of a sync does, one of them by
 * deleting every stored document. A session driving a sync has no reason to hold this flag, so a defect in
 * an answerer cannot reach the three.
 */
export const TOUCH_RECOVERY_DOOR: boolean = process.env['HARMONY_TOUCH_RECOVERY'] === '1';

/**
 * The requests that bring a stuck Touch back, a third tier behind `TOUCH_RECOVERY_DOOR`. **Before this tier
 * the rail could leave a remote in a state nothing it sends could clear**, and the only way back was the
 * remote's own factory reset and Logitech's client to provision it again,
 * `reference/architectures/harmony-touch/firmware.md` "Recovery". Each is the long form the session sends,
 * the area and the command after the last dot on each side of the slash, `api/README.md` "How a name finds
 * its handler", compared byte for byte as the other tiers are. Logitech's client sends none of the three, so
 * no recording holds their spelling; the remote's own screens send the abort.
 *
 * **What each answers is part of this rail's contract**, read in the production build 4.15.330; the abort and
 * the restart were each sent once to the bench unit, recovering a sync that had stopped, and the delete never,
 * `docs/test-notes/harmony-touch.md`:
 *
 * * **the abort**, `proxy.abort`, `api/proxy.md`: clears the sync flags and the set being gathered, empties
 *   the queue, reloads the stored configuration and answers 200. **On a remote whose configuration task has
 *   ended its answer never comes**: the flags are cleared before the reload it then waits on, so a timeout
 *   on the abort is that state and not a failure of the abort
 * * **the delete**, `setup.sync?deleteresources`, `api/setup.md`: deletes every stored document and picture
 *   and returns no reply of its own, so its answer carries no status, as `setup.sync?end`'s does,
 *   `api/setup.md`; 501 when the remote is not provisioned. Nothing on the remote keeps a copy, so what a
 *   person keeps is the backup taken before
 * * **the restart**, `setup.firmware?reboot`, `api/setup.md`: answers 200 and restarts the remote two seconds
 *   later, without the task that loads the configuration, so it reaches a remote whose task has ended. **It
 *   answers 202 and restarts nothing while a sync is marked running**
 *
 * **So the order is abort, then delete if the stored set itself is what fails, then restart**, each a request
 * of its own, since the abort's answer may never come and the restart is refused until the abort has cleared
 * the flag. `packages/usb/bin/touch-recover.ts` runs one step per invocation and does not chain them: a person
 * reads each answer before sending the next.
 *
 * **What stays refused with this door open**: every other `setup.firmware?` verb, the firmware update and the
 * package install among them; every other `setup.sync?` verb, `?begin` among them; `proxy.finished`, which
 * commits whatever set was gathered without loading it first, so one sent after a failed reload commits the
 * set it failed on; and `proxy.resource?put` carrying a document, which writes content straight into the store:
 * the one shape of it this rail sends, a put that names a stored document and carries none, is a tier of its own,
 * `TOUCH_READ_BACK_REQUESTS`, behind the two request flags and never this one. **What still needs the remote's own factory reset**: a remote whose system does not
 * start, which nothing over USB reaches, and one whose provisioning is gone, which only
 * `setup.account?provision` would restore and which no tier carries.
 */
export const TOUCH_RECOVERY_REQUESTS: readonly string[] = [
  'vnd.logitech.proxy/vnd.logitech.abort',
  'vnd.logitech.setup/vnd.logitech.sync?deleteresources',
  'vnd.logitech.setup/vnd.logitech.firmware?reboot',
];

/**
 * **The read back tier**: the one request that gives a stored document back, a list of its own and never added to
 * another. It is `proxy.resource?put`, and **only in the read back shape** `touchReadBackOfLine` holds the whole
 * line to: one entry naming one stored document's address and the tag the remote holds it under, and no document.
 * The same name with a document writes that document straight into the live store and reloads the engine, which is
 * why the line is judged whole, by the rail before anything is sent and by the transport on the bytes.
 *
 * **What the request does on a Touch**, read in the production build 4.15.330, `api/proxy.md` "Can a stored
 * document be read back" and "proxy.resource?put": it queues a `put` of that address, persisted so it survives a
 * restart; writes no document, since the store writes a file only when it is given one; replaces the document's
 * index entry with the tag the entry carries, which is why the rail refuses an entry without one and the session
 * sends the tag held; reloads that document from the unchanged store when it is a `harmony://` one; and resets the
 * store's sync state, which is why the session refuses unless `getconfighash` answers 200 first. The next request
 * list hands the document over as stored, and an answer of 200 for its address through the answer write clears the
 * queued put without touching any document. **Nothing of it has been sent to a remote.**
 *
 * It needs no flag of its own: it opens behind the two request flags, for the unit the session is for. A Harmony
 * Elite's channel refuses it with every tier but the reads.
 *
 * @privateRemarks
 * Decision 51 opens this tier; decision 36 keeps a Harmony Elite's channel to the reads.
 */
export const TOUCH_READ_BACK_REQUESTS: readonly string[] = [
  'vnd.logitech.proxy/vnd.logitech.resource?put',
];

/** The one name of the read back tier. */
export const TOUCH_READ_BACK = 'vnd.logitech.proxy/vnd.logitech.resource?put';

/**
 * **The addresses a read back may name**: the remote's own configuration documents, in the form its sync asks for
 * them, and the three kinds of favourites document, in the form its screens ask for them. Each is what the engine's
 * `getResourceName` turns into a stored document's name; any address outside these is taken by the engine as a
 * picture's, and a put of one would replace a picture's index entry, so it is refused.
 *
 * The six carry the account and the remote numbers the remote states in its provisioning read, which the session
 * compares; the rail holds the form. A device's favourites address has to carry the device's id after a `/` and
 * before a `-`, which is how the engine finds the device's profile key without a `deviceId`, and the rail refuses a
 * `deviceId`. The addresses are `reference/architectures/harmony-touch/favourites-and-settings.md` "Where each is
 * kept"; the six's exact spelling, the map list's query included, is what every recorded sync asked by.
 */
export const TOUCH_READ_BACK_ADDRESSES: readonly { readonly document: string; readonly form: RegExp }[] = [
  { document: 'ActivityList', form: /^harmony:\/\/Account\/[0-9]{1,12}\/ActivityList$/ },
  { document: 'DeviceList', form: /^harmony:\/\/Account\/[0-9]{1,12}\/DeviceList$/ },
  { document: 'MapList', form: /^harmony:\/\/Account\/[0-9]{1,12}\/MapList\?excludeFunctionMaps=true$/ },
  { document: 'Context', form: /^harmony:\/\/Remote\/[0-9]{1,12}\/Context$/ },
  { document: 'Settings', form: /^harmony:\/\/Account\/[0-9]{1,12}\/Remote\/[0-9]{1,12}\/Settings$/ },
  { document: 'ProtocolList', form: /^harmony:\/\/Account\/[0-9]{1,12}\/ProtocolList$/ },
  { document: 'user favourites', form: /^content:\/\/1\.0\/user;[A-Za-z0-9./=+_-]{1,200}$/ },
  { document: 'device favourites', form: /^content:\/\/1\.0\/device;[A-Za-z0-9./=+_-]{1,200}$/ },
  { document: 'line up', form: /^content:\/\/1\.0\/service\/[A-Za-z0-9-]{1,64}$/ },
];

/**
 * The form of a tag a read back may carry: what every tag a Touch was handed has been, Logitech's five groups of
 * hexadecimal digits and this project's version 8 identifiers alike, `answering-a-sync.md` "The entity tag an
 * answerer sends". Narrower than what the remote would store, so a tag with a quote or a space is refused rather
 * than encoded.
 */
export const TOUCH_READ_BACK_TAG = /^[A-Za-z0-9-]{1,64}$/;

/** What a read back line names, once `touchReadBackOfLine` has judged it. */
export interface TouchReadBackEntry {
  /** The stored document's address. */
  readonly uri: string;
  /** The tag the entry carries, which the remote's index entry for that document takes. */
  readonly etag: string;
  /** Which document the address names, one of `TOUCH_READ_BACK_ADDRESSES`. */
  readonly document: string;
}

/** The names an entry of a read back must not carry, each with what it would do. */
const READ_BACK_FORBIDDEN: readonly (readonly [string, string])[] = [
  ['resource', 'a document, which the remote would save into its live store: that is a write, not a read back'],
  ['deviceId', 'a deviceId, which the remote folds into the queued put and a read back never needs'],
  ['parameters', 'parameters, which the remote keeps on the queued put and a read back never needs'],
  ['resourceName', 'a resourceName, which names a stored file directly'],
  ['hetag', 'a hub tag, which only a hub\'s branch reads'],
  ['forceUpdate', 'forceUpdate, which only a hub\'s branch reads'],
];

/** The text a read back line opens with: the name and its one argument's name. */
const READ_BACK_PREFIX = `${TOUCH_READ_BACK}&requests=`;

/** The characters `encodeURIComponent` writes, and so the only ones a read back's argument holds. */
const URI_COMPONENT = /^[A-Za-z0-9\-_.!~*'()%]*$/;

const isPlainObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

/**
 * The document an address names, one of `TOUCH_READ_BACK_ADDRESSES`, or undefined.
 *
 * A device's favourites address also has to give the engine the device's id: the engine takes the digits after the
 * first `/` that is followed by digits and a `-`, and an empty run of digits there would name no device.
 */
export function touchReadBackDocumentOf(uri: string): string | undefined {
  const match = TOUCH_READ_BACK_ADDRESSES.find((a) => a.form.test(uri));
  if (match === undefined) return undefined;
  if (match.document === 'device favourites') {
    const id = /\/([0-9]*)-/.exec(uri);
    if (id === null || (id[1] as string).length === 0) return undefined;
  }
  return match.document;
}

/**
 * The read back line for one stored document: the name and one argument, `requests`, holding
 * `{"requests":[{"uri":...,"etag":...}]}` as `encodeURIComponent` writes it, the encoding every answer write
 * of the sync tier carries its `responses` in. Judged by `touchReadBackOfLine` before it is returned, so a line this
 * gives is a line the rail takes.
 */
export function touchReadBackLine(uri: string, etag: string): string {
  const line = READ_BACK_PREFIX + encodeURIComponent(JSON.stringify({ requests: [{ uri, etag }] }));
  touchReadBackOfLine(line);
  return line;
}

/**
 * **The read back shape, held on the whole line**, or a refusal naming why. Exactly
 * `vnd.logitech.proxy/vnd.logitech.resource?put&requests=` and the URL encoded JSON
 * `{"requests":[{"uri":<address>,"etag":<tag>}]}`, written in the one spelling `touchReadBackLine` writes it and
 * nothing else. Refused:
 *
 * * **any other argument, or `requests` twice**: the engine keeps the last of two arguments of one name, and reads
 *   nothing but `requests`, so the rail carries nothing else. The argument's characters are `encodeURIComponent`'s,
 *   which holds no `&`, so one argument is all a line in this shape can hold
 * * **a spelling other than `encodeURIComponent`'s**: a `+`, which the remote's decoder may read as a space, a
 *   lower case escape, or a character left unescaped
 * * **text that is not JSON, JSON that is not an object holding `requests`, or a list of any length but one**: one
 *   document per request, so a refusal or a failure is about one document
 * * **an entry carrying `resource`, `deviceId`, `parameters`, `resourceName`, `hetag` or `forceUpdate`**, each by
 *   name, and an entry with any field but `uri` and `etag`
 * * **an address outside `TOUCH_READ_BACK_ADDRESSES`**, which the engine would take as a picture's
 * * **an entry without a tag, an empty one or one outside `TOUCH_READ_BACK_TAG`**: the document's index entry takes
 *   the tag the entry carries, so one without would erase the tag the remote holds
 */
export function touchReadBackOfLine(line: string): TouchReadBackEntry {
  const refuse = (why: string): never => {
    throw new RailError(`refusing the read back: ${why}`);
  };

  if (!line.startsWith(READ_BACK_PREFIX)) {
    refuse('its line is the name, then one argument, requests, and nothing else');
  }

  const value = line.slice(READ_BACK_PREFIX.length);

  if (!URI_COMPONENT.test(value)) {
    refuse('its argument is written as encodeURIComponent writes it, which holds no "&", "=" or "+"');
  }

  let text = '';
  try {
    text = decodeURIComponent(value);
  } catch {
    refuse('its argument does not decode');
  }
  if (encodeURIComponent(text) !== value) {
    refuse('its argument is not in the one spelling encodeURIComponent gives it');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    refuse('its argument is not JSON');
  }
  if (!isPlainObject(parsed) || Object.keys(parsed).join(',') !== 'requests' || !Array.isArray(parsed['requests'])) {
    refuse('its argument is an object holding requests and nothing else');
  }

  const requests = (parsed as { requests: unknown[] }).requests;

  if (requests.length !== 1) {
    refuse(`it names ${requests.length} entries, and a read back names one document`);
  }

  const entry = requests[0];

  if (!isPlainObject(entry)) refuse('its entry is not an object');

  const fields = entry as Record<string, unknown>;

  for (const [name, why] of READ_BACK_FORBIDDEN) {
    if (name in fields) refuse(`its entry carries ${why}`);
  }

  const { uri, etag } = fields;

  if (typeof etag !== 'string' || etag.length === 0) {
    refuse('its entry carries no tag, and the remote would store the document\'s index entry without one');
  }
  if (Object.keys(fields).join(',') !== 'uri,etag') {
    refuse('its entry carries uri and etag, in that order, and nothing else');
  }
  if (typeof uri !== 'string') refuse('its address is not text');
  if (!TOUCH_READ_BACK_TAG.test(etag as string)) {
    refuse('its tag is not letters, digits and dashes, of at most 64');
  }

  const document = touchReadBackDocumentOf(uri as string);

  if (document === undefined) {
    refuse(
      'its address is not one of the remote\'s own configuration documents or favourites documents in the form '
        + 'the remote asks for them, and any other address the remote would take as a picture\'s',
    );
  }
  if (JSON.stringify({ requests: [{ uri, etag }] }) !== text) {
    refuse('its argument is not in the one spelling the read back line is written in');
  }

  return {
    uri: uri as string,
    etag: etag as string,
    document: document as string,
  };

}

/**
 * The named door for the file transfer, on top of `HARMONY_ENABLE_WRITES` and `HARMONY_TOUCH_REQUESTS` and never
 * instead of them: the request tier `TOUCH_FILE_TRANSFER_REQUESTS` and the write to the test switch
 * `TOUCH_SWITCH_PATH`. **A door of its own because the switch is a persistent state of the remote**, kept in a file
 * that survives a restart, and because the one request it opens returns the contents of a file where every other
 * request here returns a status. A session driving a sync has no reason to hold this flag.
 *
 * Read once when this module loads, like the other doors, so a test that needs it runs a process of its own.
 *
 * @privateRemarks
 * Decision 57.
 */
export const TOUCH_FILE_TRANSFER_DOOR: boolean = process.env['HARMONY_TOUCH_FILE_TRANSFER'] === '1';

/**
 * **The test switch**, a name of a Harmony Touch's native program: a write whose first byte is the character `1`
 * creates a file, any other write removes it, and the file's existence is the whole gate of the file transfer
 * request below. A read of the name answers whether the file exists.
 *
 * **Why the name is not on `NEVER_OPENED_PATHS`.** That list holds the names whose open or write does something a
 * session of this project never wants: a restart, a reset, firmware, a motor test. This one's write does one thing,
 * switches the test mode on or off, and the way back is the same handler: **the write of `0` has to be possible
 * whenever the write of `1` is**, since the switch lasts across a restart and a run that stops with it on is ended
 * by the write of `0`. So it is opened for writing by the one route below, behind all three flags, for the two
 * values and no other byte, and for reading by the read only route like the power source.
 *
 * What the switch changes besides the gate, read in the firmware: crash log upload off, usage events marked, four
 * key combinations on the screens that answer, and a login service whose program the build does not hold.
 *
 * @privateRemarks
 * Decision 57. The lab's firmware notes hold the reading of the two handlers.
 */
export const TOUCH_SWITCH_PATH = '/tde/enable';

/** The two values the switch is written: `1` switches the test mode on, `0` off, and no other byte is sent. */
export const TOUCH_SWITCH_VALUES: readonly string[] = ['1', '0'];

/**
 * **The file transfer's one request, a tier of its own**: the engine's `get` of `connect.jsonfiletransfer`, in the
 * long spelling. It returns a file's contents as the answer and changes nothing on the remote; it answers only
 * while the test switch is on, and 594 while it is off.
 *
 * **Why the long spelling and not the short one.** The cable's connector treats a name with a slash differently
 * from one without: the short spelling's answer is run through a converter that takes text that does not start
 * with `{` apart at its `;` and `:` into key and value pairs, which would mangle a picture's bytes, while the
 * long spelling's answer is the raw string inside the answer's JSON. So the short spelling is refused.
 *
 * **Why `get` alone.** The same name with the verb `put` writes any text that decodes as JSON to any file the
 * engine can write, and is never sent, by this tier or any other.
 *
 * Needs `TOUCH_FILE_TRANSFER_DOOR`. A Harmony Elite's channel refuses it, as it refuses every tier but the reads.
 *
 * @privateRemarks
 * Decision 57.
 */
export const TOUCH_FILE_TRANSFER_REQUESTS: readonly string[] = [
  'vnd.logitech.connect/vnd.logitech.jsonfiletransfer?get',
];

/** The one name of the file transfer tier. */
export const TOUCH_FILE_TRANSFER = 'vnd.logitech.connect/vnd.logitech.jsonfiletransfer?get';

/** The folder the file transfer may be asked of, the remote's resources folder, its `path` argument. */
export const TOUCH_FILE_TRANSFER_FOLDER = 'resources';

/**
 * The file names a file transfer may ask for: letters, digits, underscore, dash and dot, starting with a letter,
 * digit or underscore, at most 128. **No `/`, no `%` and no dot at the start**: the remote's decoder URL decodes a
 * value, so an escaped `/` or `..` would reach the engine as one, and the engine refuses only a name that starts
 * with `/` and checks nothing else, so the folder it reads from is held here and not there. A name outside the form
 * is refused whatever it is, which may refuse a picture whose name holds another character: that is a widening to
 * decide, not a hole to close.
 */
export const TOUCH_FILE_TRANSFER_FILE = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/;

/** What `touchFileTransferOfLine` decoded. */
export interface TouchFileTransferEntry {
  /** The file asked for, in the resources folder. */
  readonly file: string;
}

const FILE_TRANSFER_PREFIX = `${TOUCH_FILE_TRANSFER}&path=${TOUCH_FILE_TRANSFER_FOLDER}&file=`;

/**
 * The file transfer line for one file of the resources folder, judged by `touchFileTransferOfLine` before it is
 * returned, so a line this gives is a line the rail takes.
 */
export function touchFileTransferLine(file: string): string {
  const line = FILE_TRANSFER_PREFIX + file;
  touchFileTransferOfLine(line);
  return line;
}

/**
 * **The file transfer shape, held on the whole line**, or a refusal naming why. Exactly
 * `vnd.logitech.connect/vnd.logitech.jsonfiletransfer?get&path=resources&file=<name>`, in that spelling and that
 * order. Refused:
 *
 * * **the short spelling, another verb (`put` above all) or a case variant**: the name is compared whole, and a
 *   line that does not open with the long `get` is not this tier's
 * * **any argument besides `path` and `file`, either twice, or either out of order**: the engine keeps the last of
 *   two of a name, and `content` is what makes a `put` write
 * * **a `path` that is not `resources`**: the engine does not check it, so any folder the engine can open would
 *   answer, and `..` in it reaches outside the data folder
 * * **a `file` outside `TOUCH_FILE_TRANSFER_FILE`**: one starting with `/` (the engine's own refusal), holding a
 *   `..`, a path separator or an escape
 * * **`Content-Length:` anywhere**, which the remote takes as an announcement wherever it sits in a line
 */
export function touchFileTransferOfLine(line: string): TouchFileTransferEntry {
  const refuse = (why: string): never => {
    throw new RailError(`refusing the file transfer: ${why}`);
  };

  if (line.includes(TOUCH_ANNOUNCEMENT_TEXT)) {
    refuse('the remote takes "Content-Length:" as an announcement wherever it sits in a line');
  }
  if (!line.startsWith(`${TOUCH_FILE_TRANSFER}&`)) {
    refuse('its name is the long spelling of the get, vnd.logitech.connect/vnd.logitech.jsonfiletransfer?get, and nothing else');
  }
  if (!line.startsWith(`${TOUCH_FILE_TRANSFER}&path=`)) {
    refuse('its first argument is path, and the line carries path and file and nothing else');
  }
  if (!line.startsWith(`${TOUCH_FILE_TRANSFER}&path=${TOUCH_FILE_TRANSFER_FOLDER}&file=`)) {
    refuse(`its path is ${TOUCH_FILE_TRANSFER_FOLDER}, the remote's resources folder, and file follows it`);
  }

  const file = line.slice(FILE_TRANSFER_PREFIX.length);

  if (file.includes('&') || file.includes('=')) {
    refuse('it carries an argument besides path and file');
  }
  if (!TOUCH_FILE_TRANSFER_FILE.test(file)) {
    refuse('its file is letters, digits, underscore, dash and dot, not starting with a dot, and holds no path separator or escape');
  }
  if (file.includes('..')) refuse('its file holds ".."');

  return { file };
}

/** The request that carries answers, which the session announces with its length first. */
export const TOUCH_ANSWER_WRITE = 'vnd.logitech.proxy/vnd.logitech.response?write';

/**
 * The announcement that precedes a write of answers: `Content-Length: ` and a number, the whole line and
 * nothing after it. The remote's listener gathers the writes that follow until it holds that many bytes,
 * `answering-a-sync.md` "A long answer is announced first", and Logitech's client announced every answer
 * write, short ones included, with the length of its `responses` argument. It names no request, so it is
 * not on either list a caller chooses from: the session writes it itself, with the whole line's length
 * unless asked for the client's number, `TouchAnnouncement` and `announcementFor` in `touchsession.ts`.
 */
export const TOUCH_ANNOUNCEMENT = /^Content-Length: [1-9][0-9]{0,8}$/;

/**
 * The text the remote's cable listener takes as an announcement **wherever it sits in a line**: it matches
 * `Content-Length: ` and digits against the whole line it is handed, `halhttpserverconnector.lua`
 * `clientConnection`, before it looks at what the line names. No request may carry it, in its first packet
 * or any later one; arguments are URL encoded, so no line of Logitech's client carries the literal.
 */
export const TOUCH_ANNOUNCEMENT_TEXT = 'Content-Length:';

/**
 * Where a line's arguments stand after `rest`, the text that follows the request's name, judged on the
 * characters seen so far: `pending` while nothing but `&` has followed the name, `refused` when the first
 * other character is `=`, `started` otherwise.
 *
 * **Why a leading `=` is refused.** The engine's cable listener splits a line into a command, the name's
 * characters, and the rest after any run of `&`; when that rest starts with `=` it cuts the command at its
 * `?` and moves the verb into the arguments, `halhttpserverconnector.lua` `processUri`. So
 * `...request?read&=x` runs the bare name `proxy.request` and not the name the rail checked, and a name with
 * no `?` makes the listener's own match fail. For the six names on the lists the bare names are the same read
 * or sync or, for the provisioning read, the provisioning read again, so nothing worse was reachable; it is
 * refused because it is a way for the request the engine runs to differ from the name the rail checked.
 */
export function touchArgumentsAfter(rest: string): 'pending' | 'started' | 'refused' {
  const after = rest.replace(/^&+/, '');
  if (after.length === 0) return 'pending';
  return after.startsWith('=') ? 'refused' : 'started';
}

/** Which list a request line's name is on. */
export type TouchRequestTier =
  | 'read'
  | 'sync'
  | 'read back'
  | 'recovery'
  | 'file transfer'
  | 'announcement';

/** The tier of a name on one of the four lists, or undefined: the one place the lists are consulted. */
function tierOfName(name: string): Exclude<TouchRequestTier, 'announcement'> | undefined {
  if (TOUCH_READ_REQUESTS.includes(name)) return 'read';
  if (TOUCH_SYNC_REQUESTS.includes(name)) return 'sync';
  if (TOUCH_READ_BACK_REQUESTS.includes(name)) return 'read back';
  if (TOUCH_RECOVERY_REQUESTS.includes(name)) return 'recovery';
  if (TOUCH_FILE_TRANSFER_REQUESTS.includes(name)) return 'file transfer';
  return undefined;
}

/** What `touchRequestOfLineStart` decoded off the first data packet of a request line. */
export interface TouchRequestStart {
  /** The name, every byte up to the first `&` or to the end of the line. */
  readonly name: string;
  readonly tier: TouchRequestTier;
  /**
   * Whether the line has to end with this packet. True when the name ran to the packet's end with no
   * `&` after it, since a packet that followed would carry the rest of the **name**: a short first packet
   * holding `vnd.logitech.setup/vnd.logitech.sync` and a second holding `?deleteresources` is one line,
   * and it is the request that deletes every stored document.
   */
  readonly endsHere: boolean;
}

/** Printable text and the space, which is every byte any recorded request line holds. */
function printable(bytes: Uint8Array): boolean {
  return bytes.every((b) => b >= 0x20 && b <= 0x7e);
}

/**
 * The request a line opens with, decoded off the bytes of its **first data packet**, or undefined when
 * that packet does not name one this rail allows. The transport's guard calls this on the payload it is
 * about to send, as `requestedPath` decodes a path, so the name is never taken from a caller.
 *
 * Refused, by returning undefined:
 *
 * * a byte outside printable text, since a line feed would end the line where the remote reads it and
 *   start a second request that nothing here has decoded. Every recorded line is printable, arguments
 *   URL encoded
 * * a name that is not exactly one on `TOUCH_READ_REQUESTS`, `TOUCH_SYNC_REQUESTS`, `TOUCH_READ_BACK_REQUESTS` or
 *   `TOUCH_RECOVERY_REQUESTS`, byte for byte. A name of the read back tier passes here on its name alone: the
 *   guard holds every packet of that line back until the line is whole and judges it with `touchRequestOfLine`,
 *   so none of it reaches the remote before the read back shape is checked
 * * **a name on `TOUCH_RECOVERY_REQUESTS` while `HARMONY_TOUCH_RECOVERY` is unset**: the transport holds the
 *   recovery door on the bytes as `assertTouchRequestAllowed` holds it on the line, so a caller that goes
 *   around the rail with the two request flags set still cannot send one
 * * a first packet that ends before the name does: one with no `&` that is full, since the name may run
 *   on into the next packet and cannot be known from this one. A name that fits and has no `&` marks
 *   `endsHere`, and the guard refuses any data packet after it
 * * `Content-Length:` anywhere in a request's packet, `TOUCH_ANNOUNCEMENT_TEXT`, and arguments that start
 *   with `=`, `touchArgumentsAfter`. The guard carries both into the packets after the first,
 *   `carryTouchLine` in `filepipe.ts`, since either can be split across a packet boundary
 */
export function touchRequestOfLineStart(payload: Uint8Array): TouchRequestStart | undefined {
  if (payload.length === 0 || !printable(payload)) return undefined;
  const text = String.fromCharCode(...payload);
  if (TOUCH_ANNOUNCEMENT.test(text)) return { name: 'Content-Length', tier: 'announcement', endsHere: true };
  if (text.includes(TOUCH_ANNOUNCEMENT_TEXT)) return undefined;
  const amp = text.indexOf('&');
  const name = amp < 0 ? text : text.slice(0, amp);
  const tier = tierOfName(name);
  if (tier === undefined) return undefined;
  if (tier === 'recovery' && !TOUCH_RECOVERY_DOOR) return undefined;
  if (tier === 'file transfer' && !TOUCH_FILE_TRANSFER_DOOR) return undefined;
  if (touchArgumentsAfter(text.slice(name.length)) === 'refused') return undefined;
  return { name, tier, endsHere: amp < 0 };
}

/**
 * The request a whole line makes, judged on the whole line, or a refusal naming why.
 *
 * The session asks this before it sends anything, and the guard asks `touchRequestOfLineStart` again on
 * the first packet as it goes out; the two are one rule seen from two places, the whole line here and
 * the packet there. What only the whole line shows:
 *
 * * **no `Content-Length:` anywhere in a request.** The remote's listener takes that text as an
 *   announcement wherever it sits in a line, reading the engine's cable listener, and a request carrying
 *   it would make the remote gather the writes that follow into one answer. Arguments are URL encoded,
 *   so a line of Logitech's client never carries the literal
 * * **no arguments starting with `=`**, `touchArgumentsAfter`
 * * **no announcement from a caller**: the session writes those itself
 * * **a read back in its one shape**, `touchReadBackOfLine`: the read back's name is the resource put's, which
 *   with a document is a write, so the whole line is held to one entry naming one stored document and no document
 *
 * The guard holds the first two on the bytes too, in the first packet and, carried, in every later one,
 * `carryTouchLine` in `filepipe.ts`, and the last on the whole line before any of its packets goes out.
 */
export function touchRequestOfLine(line: string): TouchRequestStart {
  const bytes = Uint8Array.from(line, (c) => c.charCodeAt(0));
  if (line.length === 0 || [...line].some((c) => c.charCodeAt(0) > 0xff) || !printable(bytes)) {
    throw new RailError('a request line is printable text and nothing else, so one line is one request');
  }
  if (TOUCH_ANNOUNCEMENT.test(line)) {
    throw new RailError('an announcement is written by the session itself, with the length of the line it announces');
  }
  if (line.includes(TOUCH_ANNOUNCEMENT_TEXT)) {
    throw new RailError(
      'refusing a request that carries "Content-Length:": the remote reads that as an announcement '
        + 'wherever it sits in a line and would gather the next writes into one answer',
    );
  }
  const amp = line.indexOf('&');
  const name = amp < 0 ? line : line.slice(0, amp);
  if (touchArgumentsAfter(line.slice(name.length)) === 'refused') {
    throw new RailError(
      'refusing a request whose arguments start with "=": the remote then cuts the verb off the name and '
        + 'runs a request other than the one the rail checked',
    );
  }
  const tier = tierOfName(name);
  // The read back's name is the resource put's, so its whole line is held to the read back shape here.
  if (tier === 'read back') touchReadBackOfLine(line);
  // The file transfer's name is judged whole as well: the same name with a put, a folder or a file the remote
  // would act on is another request.
  if (tier === 'file transfer') touchFileTransferOfLine(line);
  if (tier !== undefined) return { name, tier, endsHere: amp < 0 };
  throw new RailError(
    `refusing the request ${JSON.stringify(name.slice(0, 80))}: the Touch's request channel carries the `
      + 'provisioning read, getconfighash, the four requests of a sync, the read back of one stored document and, '
      + 'behind a flag of their own, the abort, the delete of the stored documents and the restart, behind another '
      + 'the get of one file of the resources folder, and nothing '
      + 'else. A request line is an action on this remote: the resource get, the commit of a sync, a provisioning, '
      + 'marking the configuration changed and every other firmware request are among the names it refuses',
  );
}

/**
 * The Harmony Touch's identity file, as the request channel needs it: arch 17, as the remote states it
 * itself, the firmware's number shared with the hubs (`reference/architectures/harmony-touch/README.md`,
 * where Logitech's templates say 18), skin 99, the Touch's, and its product id. The skin is what makes
 * it a Touch and not a hub or another remote of the generation, whose skins differ.
 */
export const TOUCH_REQUEST_ARCHITECTURES: readonly number[] = [17];
export const TOUCH_REQUEST_SKINS: readonly number[] = [99];

/**
 * The remotes of the Touch's generation whose request channel carries **the read tier and nothing else**, a list
 * of its own because it is a path of its own: decision 36 put a Harmony Elite on the bench to be read in full and
 * permitted no write to it. Skin 111, the remote Logitech sold as the Harmony Elite, which runs the Touch's image
 * byte for byte, so the names and what the two reads do are the ones read for the Touch, and the build check
 * below holds it to the same build. A sync request or a recovery request to it is refused, whatever the flags.
 * The Harmony Hub is not on it: its request channel's answers are not read in its own image.
 */
export const TOUCH_READ_ONLY_SKINS: readonly number[] = [111];
export const TOUCH_PRODUCT_ID = 0xc12b;

/**
 * The firmware builds whose request names and their effects are read: the production build 4.15.330,
 * the one `api/` reads and the one every recorded sync ran on. A remote on another build is refused, as
 * the config writer refuses a build whose cache drop nobody has read: what a name does is a fact about a
 * build.
 */
export const TOUCH_REQUEST_READ_ON: readonly string[] = ['4.15.330'];

/**
 * The unit the identity file names: its `serial_number` line, which the remote's native program fills
 * from the unit's manufacturing record, `unitIdentityFromSerial`. A refusal when it carries nothing that
 * tells one unit from another.
 */
export function touchUnitIdentity(sysinfo: ReadonlyMap<string, string>): Uint8Array {
  const serial = sysinfo.get('serial_number');
  if (serial === undefined) {
    throw new RailError('the identity file states no serial_number, so it cannot say which Touch this is');
  }
  try {
    return unitIdentityFromSerial(serial);
  } catch (error: unknown) {
    throw new RailError(`the connected unit cannot be identified: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Everything the request channel needs judged before a line is written.
 *
 * The same lesson as `FileWritePermission`: the identity file is read off the remote by the session
 * itself and handed in here, and what a caller chooses is only the path, the line and the unit record.
 */
export interface TouchRequestPermission {
  /** The path to open for writing. Anything but `/sys/hlapi` is refused. */
  readonly path: string;
  /** The whole request line. */
  readonly line: string;
  /** `/sys/sysinfo` as read off the remote in this session and parsed, one field per name. */
  readonly sysinfo: ReadonlyMap<string, string>;
  /** The unit the session is meant for, the lab's `units/touch.txt`, never from the remote. */
  readonly permittedUnit: Uint8Array;
}

/**
 * Throws unless the remote whose identity file this is, is the Touch a session is meant for. Asked when a
 * session opens, so a wrong remote is refused before any request is built, and again inside
 * `assertTouchRequestTarget` for every request, **against the identity file read when the session opened**:
 * the unit is read off the cable once per session, not once per request.
 *
 * **Why once per session is the check and not a gap.** The transport a session runs on is one HID device
 * opened by its path, `openFileBasedRemote`, and a remote unplugged and another plugged in is a new device
 * that handle does not reach: the writes fail rather than go to the newcomer. Reading the identity file
 * again before every request would put reports between the operations of a sync that Logitech's client
 * never sent and the recordings do not hold, `touchsession.test.ts` comparing the session with them report
 * by report, and it would buy nothing the bound handle does not already give. So the second check
 * re-checks the record against the identity file the session holds, and not the cable.
 *
 * * **the remote states architecture 17, skin 99 and the Touch's product id** in its identity file
 * * **it runs a build whose names are read**, `TOUCH_REQUEST_READ_ON`
 * * **it states a packet length of 64**, which the data packets are sized for
 * * **its serial names the unit the session is for**, `sameUnit` over the two discriminators. A Touch
 *   refuses `/sys/guid`, so the serial is the only thing on the cable that tells two Touches apart
 */
export function assertTouchUnit(p: Pick<TouchRequestPermission, 'sysinfo' | 'permittedUnit'>): void {
  const number = (field: string): number => Number.parseInt(p.sysinfo.get(field) ?? '', 16);
  const skin = number('skin');
  if (!TOUCH_REQUEST_ARCHITECTURES.includes(number('arch'))
    || !(TOUCH_REQUEST_SKINS.includes(skin) || TOUCH_READ_ONLY_SKINS.includes(skin))
    || number('usb_product_id') !== TOUCH_PRODUCT_ID) {
    throw new RailError(
      `the remote states architecture ${p.sysinfo.get('arch') ?? 'nothing'}, skin ${p.sysinfo.get('skin') ?? 'nothing'} `
        + `and product ${p.sysinfo.get('usb_product_id') ?? 'nothing'}, and the request channel is read for a `
        + 'Harmony Touch, skin 0x63, and its reads for a Harmony Elite, skin 0x6f: architecture 0x11, product 0xc12b',
    );
  }
  const build = p.sysinfo.get('fw_ver');
  if (build === undefined || !TOUCH_REQUEST_READ_ON.includes(build)) {
    throw new RailError(
      `the remote runs firmware ${build ?? 'unknown'}, and the request names and what they do are read on `
        + `${TOUCH_REQUEST_READ_ON.join(', ')} only`,
    );
  }
  if (Number.parseInt(p.sysinfo.get('link_packet_length') ?? '', 10) !== 64) {
    throw new RailError(
      `the remote states a packet length of ${p.sysinfo.get('link_packet_length') ?? 'nothing'}, and the `
        + 'request channel sizes its data packets for 64',
    );
  }
  assertUnitIsPermitted({ identityBlock: touchUnitIdentity(p.sysinfo), permittedUnit: p.permittedUnit });
}

/**
 * Throws unless this line may be written to the Touch these facts were read off, **leaving the two flags
 * aside**. A dry run asks this; `assertTouchRequestAllowed` asks it and the flags.
 *
 * * **the path is `/sys/hlapi`**, and no other: `/sys/factoryreset`, `/sys/reboot`, the firmware names
 *   and the names that act when opened are refused here and, whatever the flags, by the transport
 * * **the remote is the Touch the session is for**, `assertTouchUnit`
 * * **the line is a request on the allow list**, `touchRequestOfLine`
 */
export function assertTouchRequestTarget(p: TouchRequestPermission): TouchRequestStart {
  if (p.path !== TOUCH_REQUEST_PATH) {
    throw new RailError(
      `refusing to open ${p.path}: the request channel opens ${TOUCH_REQUEST_PATH} and nothing else. On a `
        + 'Touch /sys/factoryreset and /sys/reboot act on a write, /fw/otaupdate takes firmware, and '
        + '/tde/haptic/diagnostic and /tde/haptic/calibrate act on an open',
    );
  }
  assertTouchUnit(p);
  const start = touchRequestOfLine(p.line);
  // A remote on the read only list takes the reads and the announcement a read's line may carry, and nothing
  // a sync or a recovery sends.
  const skin = Number.parseInt(p.sysinfo.get('skin') ?? '', 16);
  if (TOUCH_READ_ONLY_SKINS.includes(skin) && start.tier !== 'read' && start.tier !== 'announcement') {
    throw new RailError(
      `refusing ${start.name} to skin ${p.sysinfo.get('skin')}: a Harmony Elite's request channel carries the `
        + 'two reads and nothing else, decision 36',
    );
  }
  return start;
}

/**
 * Throws unless this line may be written to the Touch these facts were read off.
 *
 * The two flags first, `HARMONY_ENABLE_WRITES` and `HARMONY_TOUCH_REQUESTS`, so a shipped build's refusal
 * names the build flag, then `assertTouchRequestTarget`, and then, for a request of the recovery tier,
 * `HARMONY_TOUCH_RECOVERY`. The session calls it before every request, with the identity file it read when
 * it opened, and only then authorises the reports one at a time.
 */
export function assertTouchRequestAllowed(p: TouchRequestPermission): TouchRequestStart {
  if (!WRITES_ENABLED) {
    throw new RailError(
      'writing is disabled: this build is read only (set HARMONY_ENABLE_WRITES=1 knowing why)',
    );
  }
  if (!TOUCH_REQUEST_DOOR) {
    throw new RailError(
      'a request to a Harmony Touch needs HARMONY_TOUCH_REQUESTS=1 as well as HARMONY_ENABLE_WRITES=1: '
        + 'a request line is an action on that remote, the reads included as far as the cable is concerned',
    );
  }
  const start = assertTouchRequestTarget(p);
  if (start.tier === 'recovery' && !TOUCH_RECOVERY_DOOR) {
    throw new RailError(
      `the request ${start.name} needs HARMONY_TOUCH_RECOVERY=1 as well as the two request flags: it is a `
        + 'recovery step for a person at the bench, the abort, the delete of every stored document or the '
        + 'restart, and no sync sends it',
    );
  }
  if (start.tier === 'file transfer' && !TOUCH_FILE_TRANSFER_DOOR) {
    throw new RailError(
      `the request ${start.name} needs HARMONY_TOUCH_FILE_TRANSFER=1 as well as the two request flags: it `
        + 'returns the contents of a file and answers only while the remote\'s test switch is on, and no sync '
        + 'sends it',
    );
  }
  return start;
}

/**
 * Everything a write of the test switch needs judged before it goes out: the value, `1` or `0` and no other
 * byte, and the unit, which is the Touch the session is for and not a Harmony Elite, whose channel carries the
 * reads alone.
 */
export interface TouchSwitchPermission {
  /** The text to write: exactly `1` or `0`. */
  readonly value: string;
  /** `/sys/sysinfo` as read off the remote in this session and parsed. */
  readonly sysinfo: ReadonlyMap<string, string>;
  /** The unit the session is meant for, the lab's `units/touch.txt`. */
  readonly permittedUnit: Uint8Array;
}

/**
 * Throws unless this write of the test switch may go to the Touch these facts were read off, **leaving the flags
 * aside**: the value is `1` or `0`, the remote is the Touch the session is for, and it is not on the read only
 * list. A dry run asks this; `assertTouchSwitchWriteAllowed` asks it and the flags.
 */
export function assertTouchSwitchTarget(p: TouchSwitchPermission): void {
  if (!TOUCH_SWITCH_VALUES.includes(p.value)) {
    throw new RailError(
      `refusing to write ${JSON.stringify(p.value)} to ${TOUCH_SWITCH_PATH}: the switch is written the character 1 `
        + 'to turn it on and 0 to turn it off, and no other byte',
    );
  }
  assertTouchUnit(p);
  const skin = Number.parseInt(p.sysinfo.get('skin') ?? '', 16);
  if (!TOUCH_REQUEST_SKINS.includes(skin)) {
    throw new RailError(
      `refusing to write ${TOUCH_SWITCH_PATH} to skin ${p.sysinfo.get('skin') ?? 'nothing'}: a Harmony Elite's `
        + 'channel carries the two reads and nothing else, decision 36',
    );
  }
}

/**
 * Throws unless this write of the test switch may go out: all three flags, `HARMONY_ENABLE_WRITES`,
 * `HARMONY_TOUCH_REQUESTS` and `HARMONY_TOUCH_FILE_TRANSFER`, then `assertTouchSwitchTarget`. **The write of `0`
 * is held to exactly the same flags as the write of `1`**, so a run that can switch the test mode on can always
 * switch it off.
 */
export function assertTouchSwitchWriteAllowed(p: TouchSwitchPermission): void {
  if (!WRITES_ENABLED) {
    throw new RailError(
      'writing is disabled: this build is read only (set HARMONY_ENABLE_WRITES=1 knowing why)',
    );
  }
  if (!TOUCH_REQUEST_DOOR) {
    throw new RailError(
      `writing ${TOUCH_SWITCH_PATH} to a Harmony Touch needs HARMONY_TOUCH_REQUESTS=1 as well as HARMONY_ENABLE_WRITES=1`,
    );
  }
  if (!TOUCH_FILE_TRANSFER_DOOR) {
    throw new RailError(
      `writing ${TOUCH_SWITCH_PATH} needs HARMONY_TOUCH_FILE_TRANSFER=1 as well as the two request flags: the `
        + 'switch is a persistent state of the remote, on until it is written 0',
    );
  }
  assertTouchSwitchTarget(p);
}
