/**
 * Put a configuration **we produced** onto a permitted remote, and verify it came back.
 *
 *   node packages/remote/bin/write-config.ts --config <file> --dump one_spare_20260901_region
 *   HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 ... --commit
 *   ... --commit --no-restart      a control: every step but the last
 *   ... --commit --no-invalidate   a control: every step but the first
 *   ... --commit --drop-only      the isolating control: the drop and nothing else
 *   ... --commit --restart-only   the restart and nothing else
 *   ... --as-is                   write the file's own stamp, for putting a compile back unchanged
 *   ... --document <file> --dump <lab region read> [--commit]   sync a document, as an application does
 *   ... --document <file> --adopted <unit> [--fast] [--commit]   the same through the unit's adoption record
 *   ... --document <file> --adopted <unit> --fast --when-differs write [--commit]   a remote that differs, written
 *   ... --document <file> --adopted <unit> [--fast] --force [--commit]   a remote that differs, backed up afresh and written
 *   ... --document <file> --adopted <unit> --no-backup [--commit]   nothing compared, every block written
 *   ... --document <file> --no-record <unit> [--keep-record] [--commit]   with no record of the remote
 *
 * **`--document` is the sync an application calls, on the bench**: the document is a recipe as the toolkit keeps
 * one; it is checked, built and written by `syncDocument` on `@freeharmony-sdk/remote/write`, which hands the configuration
 * to the same `writeConfiguration` the rest of this script calls. The events a screen would show are printed
 * beside the account; the journal goes beside the document, and so does the configuration built, kept before the
 * remote is opened. A run after one that stopped past its erase builds at the moment that run built at, read from
 * its journal, since the remote then holds a part of that build and the write recognises only its own bytes. The
 * controls are the configuration write's and are refused with a document.
 *
 * **`--fast` is the sync an application makes through an adoption record**, `SyncRequest.checks`: the remote's
 * identity read in place of every block, and where it differs the sync stops with nothing written. Without it a sync
 * through the record runs the full sequence, as the bench always has; it is refused without `--adopted`, since a unit
 * of the list is written with the full sequence only. **`--when-differs write`** is the choice an application makes
 * for a remote that differs from its record, `SyncRequest.whenTheRemoteDiffers`: written all the same, with no backup
 * taken; `stop`, the default, ends the sync there. It goes with `--fast`, since the full sequence refuses whatever it
 * is told.
 *
 * **`--force`** is `SyncRequest.force`: a remote that differs from its record, after a sync from Logitech's software
 * for instance, is read again as an adoption reads it, that read becomes the record's backup, and the sync goes on
 * through it, with or without `--fast`; the record stored before goes beside the new one as `.before`. **`--no-backup`**
 * is `SyncRequest.noBackup`: nothing is compared before the erase and no backup is read, every block of the new
 * configuration is written and read back. Each goes with `--adopted`, and neither with `--when-differs`, nor the two
 * together; `--no-backup` takes no `--fast` either, since it compares nothing.
 *
 * **`--no-record <unit>`** is the sync an application makes to a remote it never took in, `UnrecordedKeeper`: the remote
 * is checked to be of the document's model and on a firmware build whose write end was read, every block of the new
 * configuration is written as Logitech's software writes a remote newly attached, and no record, region read or unit
 * list is used. The library writes any remote of
 * the model that way; **the bench names which of its units it means**, and the identity block read off the remote is
 * held to that unit's record in the lab before the library is handed the remote, `openTheBenchUnit`, so the everyday
 * Harmony One, which has no record, and any unit but the one named are refused with nothing sent but reads.
 * **`--keep-record`** reads the whole region before the first erase, so the sync hands back a record of what the remote
 * holds once written, which is kept as the lab's `adopted/<unit>.json`, the one it replaces beside it as `.before`.
 * Without it the lab's record of that unit, where there is one, no longer says what the remote holds after a write.
 *
 * **Every write stamps the configuration at the moment of writing**: the build
 * timestamp and the clock records, since a restart puts the remote's clock back to that stamp
 * on the Harmony One and the Harmony 650 alike. The stamped file is saved over `--config` before the first erase, so
 * the lab holds what went onto the remote, and a rerun after a run that stopped past its erase writes that saved file
 * unchanged rather than stamping again, `stoppedAfterErase`. `--as-is` writes the file as it is, which is what a
 * compile written back unchanged as a compare base needs, and `--drop-only` and `--restart-only` imply it, since both
 * compare the remote against the file and write nothing.
 *
 * **The units are chosen by the architecture read off the remote** the way `rehearse-block.ts`
 * chooses, each with its own unit record and its own list of dumps: the spare Harmony One on arch 12,
 * and the Harmony 600, 650 and 700 on arch 14, where the three enumerate alike, so the dump names
 * which unit is expected and the identity block has to match its record. The Harmony 525 is not
 * here, since nothing has composed a configuration for it. **A unit also states the firmware builds
 * its cache drop and restart were read in**, and a commit on any other build is refused. The 700's
 * 2.8 is read: its drop is the 0.2 builds' at other addresses plus a second flag, and its restart is
 * the 700's own. The version string is not a build: the 600 and the 650 both report 0.2 and differ
 * in 1395 bytes, and 0.2 is listed for both only because every routine involved is identical in the two.
 *
 * **The two bench Harmony 885s**, units A and B, both permitted, on
 * arch 8, which every arch 8 model reports alike, so again the dump names the unit and the identity block
 * has to match its record. **Their write end is not the others'**, `reference/architectures/
 * harmony-880-885/usb.md` "How a write ends": the cache drop, `WRITE_MISC` selector 2, before the first
 * erase, and the restart `E1 02`, which gets no reply. This script sends exactly those two and never a
 * status step, on any architecture, so the two steps of the other Harmonys' sequence that hang or
 * overwrite an 885, selector `0x0A` and the update status set to 2, are not in it to leave out.
 *
 * **This is the step `rehearse-block.ts` was the rehearsal for.** That script writes a unit's own
 * dump back, so its correct outcome is known in advance and a difference is a failure. This one
 * writes bytes that have never been on a remote, which is the whole difficulty: what makes it safe
 * is that every block it touches is compared against known good content first, so a failure halfway
 * leaves something to restore from.
 *
 * The two share `writeBlock`, one copy of the erase and write sequence, because two copies of it
 * would be two copies until one of them moved. What this adds is which blocks, and what goes in
 * them.
 *
 * **It writes only the blocks that differ.** A container is over a megabyte and a same length edit
 * changes a handful of bytes, so writing all of it would be twenty six erase cycles to change two.
 * A one byte edit lands in two blocks rather than one, since the trailer checksum moves with it and
 * lives at the far end.
 *
 * **The dump must be a region and not a container**, which is why `read-region.ts` exists. A
 * container stops at its declared end, part way through the block the checksum sits in, and this
 * refuses a block its dump does not cover: the bytes past the container's end are still bytes the
 * erase destroys and the write has to put back.
 *
 * Read only without `--commit`, and `--commit` needs both doors, `HARMONY_ENABLE_WRITES=1` and
 * `HARMONY_FIRST_WRITE=1`. Every rail `rehearse-block.ts` passes is passed here too: the unit is
 * identified off its own identity block, the architecture comes off the device, and the erase is
 * measured against both neighbours.
 *
 * **The sequence is the library's**, `writeConfiguration` in `src/writeconfig.ts`, on
 * `@freeharmony-sdk/remote/write`, so an application writes a remote through the same function this script calls. What
 * stays here is the bench's: the command line, the lab's names for the units and their region reads, reading
 * the two files, finding a stopped run's journal, opening the one remote attached, the journal file, the signal
 * handler and printing. Every line the library reports is printed and appended to the journal as before.
 */
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { LAB, imagePath, unitIdentity, unitIdentityPath } from '@freeharmony-sdk/lab';
import { HarmonyRemote, RailError, RemoteError, listHarmony, openHarmony } from '@freeharmony-sdk/usb';
import { BlockWriteError, failureLine } from '@freeharmony-sdk/usb/write';
import { localTimestamp, recipe } from '@freeharmony-sdk/config/node';
import {
  ADOPTED_CONFIG_WRITE_MODELS,
  CONFIG_WRITE_UNITS,
  ConfigWriteRefusal,
  SYNC_STATES,
  syncDocument,
  writeConfiguration,
  type ConfigWriteUnit,
  type ConfigWriteUnitLabel,
  type RemoteKeeper,
} from '../src/write.ts';
import { readAdoptionRecord, type AdoptionRecord } from '../src/adopt.ts';
import { stoppedAfterErase } from '../src/stamp.ts';
import { SWITCHED_OFF } from '../src/sync.ts';
import { openTheBenchUnit } from '../experiments/benchunit.ts';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';

const cli = commandLine({
  usage: [
    'usage: node packages/remote/bin/write-config.ts --config <file> --dump <lab region read>',
    '       HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 ... --commit',
    "       ... --commit --no-restart      a control: every step but the last",
    "       ... --commit --no-invalidate   a control: every step but the first",
    "       ... --commit --drop-only       an isolating control: the drop and nothing else",
    '       ... --commit --restart-only    the restart and nothing else',
    "       ... --as-is                    write the file's own stamp, for putting a compile back unchanged",
    '       ... --document <file> --dump <lab region read> [--commit]   sync a document, as an application does',
    '       ... --document <file> --adopted <unit> [--commit]   the same through the unit\'s adoption record',
    '       ... --document <file> --adopted <unit> --fast [--commit]   the same with the checks an application makes',
    '       ... --document <file> --adopted <unit> --fast --when-differs <stop|write> [--commit]   what a remote that differs from its record gets',
    '       ... --document <file> --adopted <unit> [--fast] --force [--commit]   a remote that differs read again as its new backup, then synced',
    '       ... --document <file> --adopted <unit> --no-backup [--commit]   nothing compared and no backup read: every block written and read back',
    '       ... --document <file> --no-record <unit> [--commit]   with no record of the remote: its model and firmware checked, every block of the configuration written, as Logitech\'s software does',
    '       ... --document <file> --no-record <unit> --keep-record [--commit]   the same with the whole region read first, and the record of what it holds after kept',
    '       ... --document <file> ... --keep-saved <file>   the delays the remote saved itself, as the sync reports them, taken into a copy of the document',
  ].join('\n'),
  values: ['config', 'document', 'dump', 'adopted', 'when-differs', 'no-record', 'keep-saved'],
  flags: ['commit', 'no-restart', 'no-invalidate', 'drop-only', 'restart-only', 'as-is', 'fast', 'force', 'no-backup', 'keep-record'],
});

/**
 * The lab images this may be written against, which are the spare Harmony One's own reads.
 *
 * The same allow list `rehearse-block.ts` carries and for the same reason, which is worth stating
 * rather than cross referencing: nothing this script can see distinguishes two Harmony Ones, so
 * naming a **programmed** unit's dump would compare it against its own content, match, and erase the
 * remote this project must never write to. The list narrows which slip is possible; the unit itself
 * is identified by `assertUnitIsPermitted` from its identity block.
 *
 * Only region reads are here, unlike that script's list. A container stops part way through its last
 * block and this needs whole blocks.
 */
const SPARE_DUMPS = new Set([
  'one_spare_20260901_region',
  // The state after the first config this codec wrote, so the revert has something to compare
  // against. Every write adds one of these, an open wart.
  'one_spare_written_region',
  // After the first write that added a device, for the second one.
  'one_spare_plus_lg_region',
  // Mid write: 24 blocks of the second candidate and one erased.
  'one_spare_mixed_region',
  // And that state finished, the compare base for the first write to use the whole eight step
  // sequence.
  'one_spare_plus_lg2_region',
  // And after that write, which is the compare base for whatever comes next.
  'one_spare_denon65_region',
  // And after the revert. Identical to `one_spare_plus_lg2_region`, so either name
  // is a valid compare base for whatever comes next.
  'one_spare_reverted_region',
  // And after the first activity write, read with the unit's
  // identity checked by `assertUnitIsPermitted` before it was filed. It is the compare base for the
  // write that corrects that configuration's base slot 13 header, and it is the reason this list has
  // to be added to by hand: the previous entry stopped describing the remote the moment that write
  // landed, and a stale compare base is exactly what this rail exists to refuse.
  'one_spare_lg_activity_region',
  // And after the second activity write, which is the compare base for the write that
  // moves the power variable below `narrow`.
  'one_spare_narrow_base',
  'one_spare_probe_base',
  // The region behind the retargeted transition probe, read after the enter-mode write.
  'one_spare_retarget_base',
  // The region behind the paired-send probe, read after the retarget write.
  'one_spare_paired_base',
  'one_spare_screen_base',
  'one_spare_poweroff_base',
  'one_spare_page4_base',
  // MyHarmony's sync of the spare with two test activities composed onto it, read before
  // the first write of a configuration composed for the One: the compare base for that write.
  'one_spare_track_start',
  // The same unit unchanged and read further, because the configuration with our look outgrew it.
  'one_spare_look_base',
  // The spare with that configuration on it, the base for the next write.
  'one_spare_look_written',
  // The spare after the light timer test, the base for the page key light write.
  'one_spare_glow_written',
  // The spare with its page keys lit, the base for the write binding the keys below a device page.
  'one_spare_arrows_written',
  // The spare with the keys below a device page bound, the base for the write raising the screen light to 60 s.
  'one_spare_bottom_written',
  // The spare with the screen lit 60 s, the base for the write at 20 s without the Remote Assistant at start.
  'one_spare_light60_written',
  // The spare at 20 s without the Remote Assistant at start, the base for the write giving composed rows their click.
  'one_spare_noassistant_written',
  // The spare with composed rows clicking, read before the write without the tour.
  'one_spare_tourfree_base',
  'one_spare_tourfree_written',
  'one_spare_pictures_written',
  'one_spare_options_written',
  'one_spare_lists_written',
  'one_spare_devlistfix_written',
  'one_spare_pictures2_written',
  'one_spare_empty_written',
  // Before the first sync of a document, `--document`: what the spare held then.
  'one_spare_sync_base',
  // And after that sync, the compare base for whatever comes next.
  'one_spare_sync_written',
]);

/**
 * The Harmony 650's own region reads. Same rule as the spare's list: region reads only,
 * each one the unit's content at the moment it was read, so every write adds the next one.
 */
const H650_DUMPS = new Set([
  'h650_config_region',
  // After the write of the Denon's power on delay at 90 tenths: the compare base for the revert.
  'h650_delay90_region',
  // After the write of the composed LG television: the compare base for the next one.
  'h650_lg_region',
  // After the write that skipped the introduction tour: the compare base after that.
  'h650_notour_region',
  // Read again before the composed activity's write, one block longer, since that write reaches the block at 0x110000.
  'h650_pre144_region',
  // After the composed activity's write, LG kijken: the file written, byte for byte, and the
  // rest of its last block erased. The compare base after that.
  'h650_post144_region',
  // After timer 1, the screen light, went from 8 to 20 seconds: two bytes, read after a battery pull.
  'h650_glow20_region',
  // And after it went to 10: the same two bytes again. The compare base after that.
  'h650_glow10_region',
  // After LG kijken's own device list, written in two runs. The compare base after that.
  'h650_devicelist_region',
  // Before the test device with held power steps: the Panasonic configuration as MyHarmony
  // left it. The compare base for that write.
  'h650_plasma_base',
  // After that device's one byte write: the compare base for the seventh device, the one that opens a new device list
  // page.
  'h650_seventh_base',
  // After the seventh device, read back identical to that write: the compare base for the combined
  // bench file, the device and activity features composed for the 650 in one configuration.
  'h650_combined_base',
  'h650_combined2_base',
  'h650_two_devices_base',
  'h650_full_plasma_base',
  'h650_full_plasma2_base',
  'h650_combined3_base',
  'h650_kpn_gap_base',
  'h650_denon_gap_base',
  'h650_clock_base',
  'h650_start_base',
  'h650_bench_2_3_base',
  'h650_bench_3_9_base',
  'h650_options_base',
  'h650_bench_4_2_base',
  'h650_favourites_base',
  'h650_milestone_5_1_base',
  'h650_5_2_5_base',
  'h650_6_2_13_base',
  'h650_7_1_base',
  'h650_7_1_stopped',
  'h650_7_1_probe',
  'h650_7_5_base',
  'h650_10_5_base',
  'h650_9_1_2_base',
  'h650_stuck_9_1_2',
  'h650_freeze_a_base',
  'h650_9_1_2_fixed_base',
  'h650_bright_base',
  'h650_8_2_base',
  'h650_8_2_6_base',
  'h650_8_2_6_after',
  'h650_8_2_6_control',
  'h650_empty_base',
  'h650_empty_blended_base',
  // Before the test setup built from nothing was written: the compare base for that write.
  'h650_11_2_3_base',
  // Before the same setup with its letters smoothed: the compare base for that write.
  'h650_11_2_4_base',
  // With the smoothed setup on it, before the start up icon and the corner mark were moved: that write's base.
  'h650_11_2_4_look_base',
  // With the test setup built with the Remote Assistant on, after its run: the compare base for the
  // control of the Remote Assistant screen without blended letters.
  'h650_assistant_on',
  // Holding the one bit letters control file: the compare base for the Panasonic's Power Off pointed at its long press.
  'h650_chapter7_base',
]);

/**
 * The Harmony 600's and the Harmony 700's region reads, both units permitted to be written. An empty
 * list keeps a unit from being written before the lab holds bytes to restore it from. The 600's first
 * is the read after its first block was written back unchanged.
 */
const H600_DUMPS = new Set<string>([
  // Read straight after block 0x030000 was put back unchanged: the configuration region to
  // the 0x200000 ceiling, identical to the read before that rehearsal. The compare base for the
  // 600's first configuration write.
  'h600_after_rehearsal_region',
  // After the 600's first real write, the KPN box's power on delay raised from 15 to 45 tenths: the
  // two bytes the file changed and nothing else. The compare base for putting it back.
  'h600_kpn45_region',
  // Before the empty configuration: the region to the 0x200000 ceiling.
  'h600_before_empty',
  // With our empty configuration on it, before the same file with the Off screen's mark at 0.
  'h600_empty_on',
  // With the mark at 0 on it, before the empty configuration in grey 2.
  'h600_markoff_on',
  // With the empty configuration in grey 2 on it, before its letters blended.
  'h600_grey2_on',
  // With the empty configuration in grey 2 and blended letters on it, before the five device setup.
  'h600_blended_on',
  // With the five device setup on it, after its bench run.
  'h600_setup5_on',
  // With the six device file on it, the Switch the sixth, after its bench run.
  'h600_setup6_on',
  // With the tuned test setup of the tuned code run on it, synced through its adoption record, before the
  // six device file built for model number 71 was written again for the Off screen.
  'h600_tuned_on',
  // With that file for model number 71 on it, after its Off screen run: the compare base for the restart
  // alone and for putting the tuned setup back.
  'h600_model71_on',
]);
const H700_DUMPS = new Set<string>([
  // Read straight after block 0x030000 was put back unchanged: the 2.8 configuration, the
  // whole region to 0x150000, identical to the read before that rehearsal. The compare base for the
  // 700's first configuration write.
  'h700_after_rehearsal_region',
  // After the 700's first real write, the Denon's power on delay raised from 60 to 90 tenths: the two
  // bytes the file changed and nothing else. The compare base for putting it back.
  'h700_delay90_region',
  // Before the empty configuration built from nothing.
  'h700_before_empty',
  // With the empty configuration on it: the compare base for putting the original back.
  'h700_empty_on',
  'h700_before_setup',
  'h700_six_on',
  'h700_seven_on',
  'h700_bright_on',
]);

/**
 * The Harmony 665's region reads: its configuration region from `0x030000`, the compare base a write
 * needs and the bytes it would restore from. The whole flash reads start at `0x000000`, so they are not one.
 * `h665_combined_on` is the region while the unit held our combined bench document, the compare base for putting the
 * unit's own configuration back.
 */
const H665_DUMPS = new Set<string>(['h665_config_region', 'h665_combined_on']);

/**
 * The two bench Harmony 885s' region reads, arch 8. The same rule as every list
 * above: region reads only, each the unit's content when it was read, so a write adds the next one.
 *
 * **The first entries are the reads `rehearse-block.ts` compares against**, each taken twice and
 * identical, from the configuration's base at `0x020000` to the staging region at `0x1D0000`, so every
 * block a configuration can occupy is covered and none past the ceiling is. Unit A's are still its content
 * after the rehearsal that wrote block `0x0C0000` back unchanged, `tests/harmony_880_885/test_harmony_885_flash_backup.py`; unit
 * B's are from before anything was written to it. A write that lands makes them stale, which the block
 * compare refuses rather than trusts, and the read after it is what goes in next.
 */
const H885_A_DUMPS = new Set<string>([
  'h885_a_region',
  'h885_a_region_2',
]);
const H885_B_DUMPS = new Set<string>([
  'h885_b_region',
  'h885_b_region_2',
  // B's region after the first configuration write to it put its own configuration back restamped: its content
  // from then on, differing from the two above in that write's 17 stamp bytes. Read once; a second read met a
  // sequence break, and the one read is checked against the written file and the region before it instead,
  // `tests/harmony_880_885/test_harmony_885_first_config_write.py`. The writes to B after that one compared against this, until the read below.
  'h885_b_after_1_4_region',
  // B's region after unit A's configuration with the Sony HT was written onto it: the file written in its
  // first 572238 bytes, and the region above everywhere outside the nine sectors that write erased. Read once,
  // no window retried, before the next write to B; every write to B since compares against this.
  'h885_b_after_2_1_region',
]);

/**
 * The region reads of each unit this may write. **The units themselves are the library's**, `CONFIG_WRITE_UNITS`
 * in `src/writeconfig.ts`, each label with its name and model, and the library refuses any other label; this
 * table only says which lab reads are each unit's own content. It is typed by the library's labels, so the
 * compiler refuses a table that leaves one out or adds one, and the two cannot differ. The library chooses among
 * the units by the architecture the remote reports and the region read `--dump` names, never by an argument, for
 * the reason `rehearse-block.ts` gives, and the identity block read off the remote refuses any other unit, since
 * the 600 and the 650 enumerate identically and so do two Harmony Ones. What each model's write end needs is
 * `CONFIG_WRITE_MODELS` beside it, in the library, which holds the sequence.
 *
 * **Several units per architecture**, the Harmony 600 and the Harmony 700 beside the 650, and the two
 * bench Harmony 885s.
 */
const REGIONS: Readonly<Record<ConfigWriteUnitLabel, ReadonlySet<string>>> = {
  h885_a: H885_A_DUMPS,
  h885_b: H885_B_DUMPS,
  one_spare: SPARE_DUMPS,
  h650: H650_DUMPS,
  h600: H600_DUMPS,
  h700: H700_DUMPS,
  h665: H665_DUMPS,
};
const UNITS: readonly ConfigWriteUnit[] = Object.entries(REGIONS).map(([label, regions]) => ({ label, regions }));
const ALL_DUMPS = new Set(UNITS.flatMap((unit) => [...unit.regions]));

/**
 * Every line this prints, appended to a file as it is printed.
 *
 * **Because a killed run's account of itself can be lost, and that is worse than the kill**: a write
 * once killed on a log that had stopped moving left 22 blocks in the flash the log did not mention.
 * The remote cannot erase its own configuration region, so those blocks were this script's own work
 * and nothing recorded it.
 * `appendFileSync` is the whole point: the line reaches the file before the next one is composed, so
 * a `SIGTERM` cannot take away the record of what has already been sent to the flash. One file per
 * run, beside the config, and a journal that cannot be opened is a refusal rather than a warning,
 * because a write whose account can be lost is the state this exists to end.
 */
let journalPath: string | undefined;

function say(line: string): void {
  process.stdout.write(line);
  if (journalPath !== undefined) appendFileSync(journalPath, line);
}

/**
 * A line that says why a run stopped, or what to do about it, printed to standard error and appended to the journal
 * as `say`'s lines are. It went to the screen alone until the journal of a run stopped by a flash read out of
 * sequence was read afterwards and the error that stopped it was not in it: the journal is the account a person
 * reads after the terminal is gone, so the line that ends it belongs there most of all.
 */
function sayError(line: string): void {
  process.stderr.write(line);
  if (journalPath !== undefined) appendFileSync(journalPath, line);
}

/** True from the moment the first erase is sent until the last block has been verified. */
let pastTheErase = false;

async function main(): Promise<void> {
  process.on('SIGINT', () => {
    sayError(`\n${failureLine('interrupted', pastTheErase)}\n`);
    process.exit(130);
  });

  if (cli.value('document') !== undefined) {
    await syncTheDocument(cli.value('document') as string);
    return;
  }
  if (cli.value('adopted') !== undefined) fail('--adopted syncs a document, so it goes with --document');
  if (cli.flag('fast')) fail('--fast is a sync through an adoption record, so it goes with --document and --adopted');
  if (cli.value('when-differs') !== undefined) fail('--when-differs is a sync through an adoption record, so it goes with --document and --adopted');
  if (cli.flag('force')) fail('--force is a sync through an adoption record, so it goes with --document and --adopted');
  if (cli.flag('no-backup')) fail('--no-backup is a sync through an adoption record, so it goes with --document and --adopted');
  if (cli.value('no-record') !== undefined) fail('--no-record syncs a document, so it goes with --document');
  if (cli.flag('keep-record')) fail('--keep-record is a sync with no record, so it goes with --document and --no-record');
  const configPath = cli.value('config') ?? fail('--config is the container to put on the remote');
  journalPath = `${configPath}.write-${new Date().toISOString().replace(/[:.]/g, '')}.log`;
  appendFileSync(journalPath, `# ${cli.argv.slice(1).join(' ')}\n`);
  const dumpName = cli.value('dump')
    ?? fail("--dump names the lab region read holding this unit's current content");
  const commit = cli.flag('commit');
  // **A control, and it exists because a write with both commands proves two things at once.**
  // The invalidate and the restart go in together, so the screen coming back clean could be
  // either. No write clears the flag a status screen needs to be gone, so neither command was suppressing
  // anything and the state the remote was already in was doing the work. This flag stays because a
  // run without the restart is still worth being able to perform deliberately.
  // It only ever **skips** a command, so it needs no rail of its own.
  const restart = !cli.flag('no-restart');
  // **The control for what the invalidate is for.** It looks as if the invalidate keeps the sync screen
  // away, and the firmware says that no write clears the flag a status screen needs to be gone, so a write
  // without the invalidate should be just as quiet, and should leave the remote holding a verdict
  // it earned against different bytes. This omits the invalidate and nothing else.
  //
  // **It is a control and not an option**, and the difference matters: leaving the invalidate out
  // is what both working implementations do not do, so an ordinary write sends it.
  const invalidate = !cli.flag('no-invalidate');

  // **The isolating control for what the invalidate is for, and it writes no flash at
  // all.** The mechanism was argued from the firmware and then measured twice with
  // opposite outcomes: a run whose verdict had been dropped came back from a cable transition with
  // its clock reseeded, so the remote had restarted, and a run whose verdict stood came back with
  // its clock still running. One run each side with the **write** present in only one of them, so
  // the drop and the write are both candidate causes and nothing separates them.
  //
  // This sends the drop and stops. The precondition is measured rather than asserted: the whole
  // container is read off the remote and compared with the file first, so a run that proceeds has
  // established what the remote holds. Nothing is erased, so there is no dump to restore from and
  // none is needed.
  //
  // **It presents the full write permission for something that precedes no erase**, which
  // `assertInvalidateAllowed`'s own docstring calls a decision to take in a commit that says so.
  // The drop touches three records in data memory and no flash gate,
  // so what the permission is protecting here is the **unit**, and that is exactly the check
  // worth keeping.
  const dropOnly = cli.flag('drop-only');
  if (dropOnly && !invalidate) {
    fail('--drop-only and --no-invalidate ask for opposite things: the first sends only the drop '
      + 'and the second sends everything but');
  }
  // **The restart alone**, the other half of sending the two commands once each on the
  // Harmony 650 before any write depends on them. Same precondition as `--drop-only`: the remote
  // holds the file, read whole and compared, and nothing is erased.
  const restartOnly = cli.flag('restart-only');
  if (restartOnly && (dropOnly || !restart)) {
    fail('--restart-only sends the restart and nothing else, so it cannot be combined with '
      + '--drop-only or --no-restart');
  }

  if (!ALL_DUMPS.has(dumpName)) {
    fail(`${dumpName} is not one of a permitted unit's own region reads `
      + `(${[...ALL_DUMPS].join(', ')}). Refusing: the byte compare below can only identify the `
      + 'unit if the dump belongs to the unit that may be written to.');
  }
  const dumpPath = imagePath(dumpName);
  if (dumpPath === undefined) fail(`no lab image called ${dumpName}`);
  const dump = new Uint8Array(readFileSync(dumpPath));
  const wanted = new Uint8Array(readFileSync(configPath));

  // Which stamp: the file's own, the one a stopped run saved, or the moment of writing, which the library
  // applies before every other check so that they all run on the bytes that will be written.
  const asIs = cli.flag('as-is') || dropOnly || restartOnly;
  const previous = readdirSync(dirname(configPath))
    .filter((name) => name.startsWith(`${basename(configPath)}.write-`) && name.endsWith('.log'))
    .map((name) => join(dirname(configPath), name))
    .filter((path) => path !== journalPath)
    .sort()
    .at(-1);
  const resuming = previous !== undefined && stoppedAfterErase(readFileSync(previous, 'utf8'));

  await writeConfiguration({
    config: { name: configPath, bytes: wanted },
    region: { name: dumpName, bytes: dump },
    units: UNITS,
    records: { text: unitIdentity, where: unitIdentityPath },
    stamp: asIs ? { kind: 'as-is' }
      : resuming ? { kind: 'resume', journal: basename(previous!) }
        : { kind: 'now', at: new Date() },
    commit,
    invalidate,
    restart,
    ...(dropOnly ? { only: 'drop' as const } : restartOnly ? { only: 'restart' as const } : {}),
    // Exactly one remote attached, since this writes and refuses to guess, opened through the guarded
    // transport `openHarmony` returns. The library calls this once every check that needs no remote has
    // passed, the point at which this script opened it before the sequence moved into the library.
    open: async () => {
      const attached = await listHarmony();
      if (attached.length === 0) fail('no remote is attached');
      if (attached.length > 1) {
        fail(`${attached.length} remotes are attached; this writes, so it refuses to guess`);
      }
      const productId = (attached[0] as { productId: number }).productId;
      return { remote: new HarmonyRemote(await openHarmony({ productId })), productId };
    },
    // Saved over `--config` before the first command that changes the remote, so the lab holds what went
    // onto it and a rerun after a run that stopped past its erase finds it, `stoppedAfterErase`.
    saveStamped: (bytes) => writeFileSync(configPath, bytes),
    say: (line) => say(`${line}\n`),
    onPastTheErase: (value) => { pastTheErase = value; },
    warn: (line) => { sayError(`${line}\n`); },
  });
}

/**
 * `--document`: sync a document to the one remote attached, through `syncDocument`, the function an application
 * calls. The bench's part is the same as for a configuration: the lab's names for the units and their region
 * reads, the unit records, the journal file and printing. Ends the process with 1 unless the sync ended written,
 * as a dry run or with nothing to write.
 */
async function syncTheDocument(documentPath: string): Promise<void> {
  for (const flag of ['no-restart', 'no-invalidate', 'drop-only', 'restart-only', 'as-is'] as const) {
    if (cli.flag(flag)) fail(`--${flag} is a control of the configuration write and is not offered with --document`);
  }
  if (cli.value('config') !== undefined) fail('--config and --document are two ways to say what is written; give one');

  // Through an adoption record, the door an application writes a user's own remote by: the record replaces the
  // region read and the unit list, and the sync compares the remote against the record itself.
  const adoptedUnit = cli.value('adopted');

  if (adoptedUnit !== undefined && cli.value('dump') !== undefined) {
    fail('--dump and --adopted are two ways to say what the remote holds now; give one');
  }

  // **The checks a sync through the record makes**: the full sequence on the bench unless asked, the fast one an
  // application makes with `--fast`, `SyncRequest.checks`. A unit of the list is written with the full sequence only.
  if (cli.flag('fast') && adoptedUnit === undefined) {
    fail('--fast is a sync through an adoption record, so it goes with --adopted');
  }

  // **What a remote that differs from its record gets**, `SyncRequest.whenTheRemoteDiffers`: the sync stops there unless
  // asked to write it all the same. Only the fast path meets one, since the full sequence refuses whatever it is told.
  const whenDiffers = cli.value('when-differs');
  if (whenDiffers !== undefined && whenDiffers !== 'stop' && whenDiffers !== 'write') {
    fail(`--when-differs takes stop or write, not ${whenDiffers}`);
  }
  if (whenDiffers !== undefined && !cli.flag('fast')) {
    fail('--when-differs is what the fast path does with a remote that differs from its record, so it goes with --fast');
  }

  // **The two options a sync through the record takes**, `SyncRequest.force` and `SyncRequest.noBackup`. Each says what
  // a remote that differs gets, so neither goes with `--when-differs`, and `--no-backup` compares nothing, so it takes
  // neither `--force` nor `--fast`, which would have nothing to act on.
  const force = cli.flag('force');
  const noBackup = cli.flag('no-backup');
  if ((force || noBackup) && adoptedUnit === undefined) {
    fail(`--${force ? 'force' : 'no-backup'} is a sync through an adoption record, so it goes with --adopted`);
  }
  if ((force || noBackup) && whenDiffers !== undefined) {
    fail(`--${force ? 'force' : 'no-backup'} and --when-differs each say what a remote that differs from its record gets; give one`);
  }
  if (noBackup && (force || cli.flag('fast'))) {
    fail(`--no-backup compares nothing, so --${force ? 'force' : 'fast'} would have nothing to act on; give one`);
  }

  // **With no record**, `UnrecordedKeeper`: the bench unit named is the one the identity check holds the remote to, and
  // nothing a record, a region read or the list's records give is used. The options of a record do not go with it.
  const unrecordedUnit = cli.value('no-record');
  const keepRecord = cli.flag('keep-record');

  if (unrecordedUnit !== undefined) {
    if (adoptedUnit !== undefined || cli.value('dump') !== undefined) {
      fail('--no-record writes with no record of the remote, so it takes neither --dump nor --adopted');
    }
    for (const flag of ['fast', 'force', 'no-backup'] as const) {
      if (cli.flag(flag)) fail(`--${flag} is a sync through an adoption record and is not offered with --no-record`);
    }
    if (whenDiffers !== undefined) fail('--when-differs is a sync through an adoption record and is not offered with --no-record');
    const known = Object.hasOwn(CONFIG_WRITE_UNITS, unrecordedUnit)
      ? CONFIG_WRITE_UNITS[unrecordedUnit as keyof typeof CONFIG_WRITE_UNITS]
      : undefined;
    if (known === undefined || !(ADOPTED_CONFIG_WRITE_MODELS as readonly string[]).includes(known.model)) {
      const units = Object.entries(CONFIG_WRITE_UNITS)
        .filter((entry) => (ADOPTED_CONFIG_WRITE_MODELS as readonly string[]).includes(entry[1].model))
        .map((entry) => entry[0]);
      fail(`--no-record names the bench unit expected on the cable, one of ${units.join(', ')}`);
    }
  } else if (keepRecord) {
    fail('--keep-record is a sync with no record, so it goes with --no-record');
  }

  const recordPath = adoptedUnit === undefined ? undefined : join(LAB ?? '<no lab>', 'adopted', `${adoptedUnit}.json`);

  if (recordPath !== undefined && !existsSync(recordPath)) {
    fail(`no adoption record ${recordPath}; adopt the unit first with adopt-remote.ts --unit ${adoptedUnit}`);
  }

  const dumpName = adoptedUnit !== undefined || unrecordedUnit !== undefined ? undefined : cli.value('dump')
    ?? fail("--dump names the lab region read holding this unit's current content");
  if (dumpName !== undefined && !ALL_DUMPS.has(dumpName)) {
    fail(`${dumpName} is not one of a permitted unit's own region reads (${[...ALL_DUMPS].join(', ')})`);
  }
  const dumpPath = dumpName === undefined ? undefined : imagePath(dumpName);
  if (dumpName !== undefined && dumpPath === undefined) fail(`no lab image called ${dumpName}`);

  // A run that stopped past its erase left a part of its build on the remote: this one builds at that moment.
  // Only runs that erased count: a dry run, or a committed run refused before its first erase, changed nothing on
  // the remote, so its journal says nothing about what the remote holds. Taking the last journal of any kind hid a
  // stopped write's moment behind a dry run made to look at that write, and then behind the refusal that followed.
  const journals = readdirSync(dirname(documentPath))
    .filter((name) => name.startsWith(`${basename(documentPath)}.sync-`) && name.endsWith('.log'))
    .map((name) => join(dirname(documentPath), name))
    .filter((path) => /^erasing /m.test(readFileSync(path, 'utf8')))
    .sort();
  const previous = journals.at(-1) === undefined ? undefined : readFileSync(journals.at(-1) as string, 'utf8');
  const resumed = previous !== undefined && stoppedAfterErase(previous)
    ? /stamped (\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)$/m.exec(previous)?.[1] : undefined;
  const builtAt = resumed ?? localTimestamp(new Date());

  journalPath = `${documentPath}.sync-${new Date().toISOString().replace(/[:.]/g, '')}.log`;
  appendFileSync(journalPath, `# ${cli.argv.slice(1).join(' ')}\n`);
  if (resumed !== undefined) say(`${basename(journals.at(-1) as string)} erased flash and never read the configuration back, so this is its rerun, built at ${resumed} as that run was\n`);

  const document = recipe.open(JSON.parse(readFileSync(documentPath, 'utf8')));
  const attached = await listHarmony();
  if (attached.length === 0) fail('no remote is attached');
  if (attached.length > 1) fail(`${attached.length} remotes are attached; this writes, so it refuses to guess`);

  // Beside the document, before the remote is opened, so the lab holds what went onto it.
  const keep = (bytes: Uint8Array): void => writeFileSync(`${documentPath}.built.bin`, bytes);

  /**
   * The record to keep from now on in place of the one stored; nothing where they are the same. The one it replaces
   * goes beside it with the moment where `history` asks, after a write: the records between differ from it in the
   * moment of a build alone.
   */
  const storeRecord = (record: AdoptionRecord, history = false): boolean => {
    const text = `${JSON.stringify(record, null, 2)}\n`;
    if (recordPath === undefined || readFileSync(recordPath, 'utf8') === text) return false;
    if (history) copyFileSync(recordPath, `${recordPath}.${new Date().toISOString().replace(/[:.]/g, '')}.before`);
    writeFileSync(recordPath, text);
    return true;
  };

  /** Whether `record` holds the backup the stored record holds. */
  const sameBackup = (record: AdoptionRecord): boolean => {
    const stored = JSON.parse(readFileSync(recordPath as string, 'utf8')) as { readonly backup?: unknown };
    return JSON.stringify(stored.backup) === JSON.stringify(record.backup);
  };

  const found = attached[0] as (typeof attached)[number];

  const keeper: RemoteKeeper = unrecordedUnit !== undefined
    ? {
      kind: 'unrecorded',
      keep,
      ...(keepRecord ? { record: true } : {}),
      // The remote opened as the sync opens it, then held to the bench unit named by its identity block before the
      // library is handed it: the everyday Harmony One, which has no record, and any other unit end here.
      open: () => openTheBenchUnit({
        label: unrecordedUnit,
        recorded: unitIdentity(unrecordedUnit),
        where: unitIdentityPath(unrecordedUnit),
        open: async () => ({
          remote: new HarmonyRemote(await openHarmony({
            productId: found.productId,
            ...(found.path === undefined ? {} : { path: found.path }),
          })),
          productId: found.productId,
        }),
      }),
    }
    : recordPath !== undefined
    ? {
      kind: 'adopted',
      // Read back through the checks a sync makes itself, so a damaged record is refused before anything opens.
      record: readAdoptionRecord(JSON.parse(readFileSync(recordPath, 'utf8'))),
      // The record is stored with what was built, before the remote is opened, as an application stores it: it states
      // the moment of this build, which is what finishes the write if this run does not live to see its outcome.
      keep: (bytes, record) => {
        keep(bytes);
        // A forced sync hands over the record with a fresh backup: the one it replaces goes beside it, since its backup
        // is kept nowhere else.
        storeRecord(record, !sameBackup(record));
      },
    }
    : {
      kind: 'compiled',
      units: UNITS,
      records: { text: unitIdentity, where: unitIdentityPath },
      region: { name: dumpName as string, bytes: new Uint8Array(readFileSync(dumpPath as string)) },
      keep,
    };

  const outcome = await syncDocument({
    document,
    remote: {
      kind: 'attached',
      found,
      keeper,
    },
    // Every activity's help is built by default on every model that has it, `BuildSources.activityHelp`, the Harmony One
    // among them, so the script states nothing about it.
    sources: { builtAt },
    commit: cli.flag('commit'),
    checks: cli.flag('fast') ? 'fast' : 'full',
    ...(whenDiffers === undefined ? {} : { whenTheRemoteDiffers: whenDiffers }),
    ...(force ? { force } : {}),
    ...(noBackup ? { noBackup } : {}),
    // What a screen would show, printed beside the account and marked, and kept out of the journal, which is
    // the account's alone.
    onEvent: (event) => {
      if (event.kind === 'phase') process.stdout.write(`  [event] phase ${event.phase}\n`);
      else if (event.kind === 'progress') process.stdout.write(`  [event] ${event.phase} ${event.done} of ${event.total}\n`);
      else if (event.kind === 'attention') process.stdout.write(`  [event] ${event.attention}: ${event.message}\n`);
      else process.stdout.write(`  [event] ended ${event.outcome.result}, the remote ${event.outcome.remote}\n`);
    },
    journal: (line) => say(`${line}\n`),
  });

  // The record to keep from now on replaces the one stored, as an application stores `outcome.record` in place of
  // what it holds, whatever the outcome: after a write it states what the remote holds, and after a write that began
  // and is not whole, the moment of its build. A dry run returns the record unchanged, so nothing is stored for it.
  if (outcome.record !== undefined && cli.flag('commit') && storeRecord(outcome.record, outcome.result === 'written')) {
    say(`the adoption record after this run is kept in ${recordPath}\n`);
  }

  // With no record: the record the sync handed back, where it was asked for one, kept as the unit's in the lab, the one
  // it replaces beside it; and where none was asked for, a written remote no longer holds what that record says.
  if (unrecordedUnit !== undefined && LAB !== undefined) {
    const unitRecord = join(LAB, 'adopted', `${unrecordedUnit}.json`);
    if (outcome.record !== undefined && cli.flag('commit')) {
      if (existsSync(unitRecord)) copyFileSync(unitRecord, `${unitRecord}.${new Date().toISOString().replace(/[:.]/g, '')}.before`);
      mkdirSync(dirname(unitRecord), { recursive: true });
      writeFileSync(unitRecord, `${JSON.stringify(outcome.record, null, 2)}\n`);
      say(`the adoption record of what the remote now holds is kept in ${unitRecord}\n`);
    } else if (outcome.result === 'written' && existsSync(unitRecord)) {
      say(`${unitRecord} no longer says what the remote holds: a sync through it needs --force, or the unit adopted again\n`);
    }
  }

  // Keeping what the remote saved itself, as an application offers it: the delays the sync reported, taken into a copy
  // of the document with the toolkit's own call, so the next sync of that copy finds nothing to report.
  const keepSavedPath = cli.value('keep-saved');
  if (keepSavedPath !== undefined) {
    const report = outcome.savedDelays;
    if (report === undefined || 'notRead' in report) {
      say(`keep saved: nothing read${report === undefined ? '' : `, ${report.notRead}`}, so no copy was written\n`);
    } else if (report.found.length === 0) {
      say('keep saved: the remote saved nothing that differs from the document, so no copy was written\n');
    } else {
      const kept = recipe.takeSavedDelays(document, report.found);
      writeFileSync(keepSavedPath, `${JSON.stringify(kept.document, null, 1)}\n`);
      say(`keep saved: ${report.found.length} saved delay(s) taken into ${keepSavedPath}\n`);
    }
  }

  if (!['written', 'dry-run', 'nothing-to-write'].includes(outcome.result)) {
    sayError(`${outcome.result}${outcome.phase === undefined ? '' : ` in ${outcome.phase}`}: ${outcome.message ?? ''}\n`);
    // The library names the state the remote was left in and no command; the bench's way back is worded here from it.
    const step = benchStep(outcome.message ?? '');
    if (step !== undefined) {
      // Before the state's own way back, since an erase that reached a neighbouring block is also a write left
      // unfinished, and running again is the one thing it must not get.
      sayError(`${step}\n`);
    } else if (outcome.state === 'write-unfinished' || outcome.state === 'read-back-failed') {
      sayError('Do not unplug the remote and do not take its batteries out: run this command again with the '
        + 'same arguments, which builds the document at this run\'s moment, read from its journal, and finishes the '
        + 'blocks it left.\n');
    } else if (outcome.state !== undefined) {
      sayError(`the remote is left ${outcome.state}: ${SYNC_STATES[outcome.state].holds}; ${SYNC_STATES[outcome.state].next}\n`);
    } else if (outcome.message === SWITCHED_OFF) {
      sayError('--commit needs HARMONY_ENABLE_WRITES=1 and HARMONY_FIRST_WRITE=1\n');
    }
    process.exit(1);
  }
}

/**
 * The step a person at the bench takes after a refusal or a failure whose words, being the library's, name no step
 * only that person can take. Matched on the library's own constants rather than on its prose, so a reworded message
 * cannot silently drop the instruction.
 */
function benchStep(message: string): string | undefined {
  if (message.includes(BlockWriteError.NEIGHBOUR_ERASED)) {
    return 'Do not run this command again: stop and read docs/adding-a-device.md phase 8 before touching this unit again.';
  }
  if (message.includes(ConfigWriteRefusal.BUILD_NOT_READ)) return "Read the cache drop and the restart in that build's image first.";
  if (message.includes(ConfigWriteRefusal.BACKUP_NOT_CURRENT)) return 'Take a fresh region read of this unit and write against that.';
  if (message.includes(ConfigWriteRefusal.BACKUP_TOO_SHORT)) return 'Read a region of this unit that covers it and write against that.';
  return undefined;
}

main().catch((error: unknown) => {
  const known = error instanceof ConfigWriteRefusal || error instanceof RailError || error instanceof RemoteError
    || error instanceof BlockWriteError;
  const message = known ? error.message : String(error);
  const step = benchStep(message);
  // An erase that reached a neighbouring block is past the erase too, and `failureLine`'s way back from there, running
  // the same command again, is what it must not get, so its own step replaces that advice rather than following it.
  const lost = message.includes(BlockWriteError.NEIGHBOUR_ERASED);
  sayError(`${lost ? message : failureLine(message, pastTheErase)}${step === undefined ? '' : `\n${step}`}\n`);
  process.exit(1);
});
