/**
 * Locating the binaries the tests need.
 *
 * The mirror of `tests/lab.py`, with the same contract: firmware and config binaries are not
 * in this repository, so a test that needs one looks for a local copy and skips cleanly when
 * there is none. `HARMONY_LAB` points at the private working directory; failing that, a `lab`
 * directory alongside the repository is used when one exists.
 *
 * The image names are deliberately the same strings as the Python side uses, because the whole
 * point of the golden vector cross-check is that both suites read the same file and say the
 * same thing about it. A name that exists on one side only cannot be cross-checked at all.
 */
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  checkoutAtSampleRelease,
  completeSample,
  DEVICE_CATALOG_STEP,
  deviceCatalogCache,
  givenDeviceCatalog,
  SAMPLE_LIST,
  SAMPLE_NOTE,
} from './devicecatalog.ts';
import {
  cachedImagePath,
  FIRMWARE_STEP,
  firmwareFileFound,
  givenImagePath,
  isArchivedFile,
  isArchivedImage,
} from './firmwarearchive.ts';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const REPO_ROOT = normalize(join(HERE, '..', '..', '..'));

function defaultLab(): string | undefined {
  const sibling = normalize(join(REPO_ROOT, '..', 'lab'));
  return existsSync(sibling) ? sibling : undefined;
}

export const LAB: string | undefined = process.env['HARMONY_LAB'] || defaultLab();

/**
 * Logical name to filename, as named in `docs/checksums.md`.
 *
 * Kept in step with `IMAGES` in `tests/lab.py`; `packages/lab/test/parity.test.ts` fails if the
 * two drift apart, which is cheaper than discovering a missing golden vector months later.
 */
export const IMAGES: Readonly<Record<string, string>> = {
  one34_code: 'one-3.4-code-base0x20000.bin',
  // The 525's whole internal program flash, read over USB: the bootloader at
  // 0x0000 and the application from 0x1000. The only arch 9 firmware this project has, and a
  // PIC18F4550, so a listing needs `--part 4550`.
  h525_code: '20260808-harmony-525-internal-0x0000.bin',
  // The first arch 8 firmware this project has ever held, two images of one build differing in
  // two bytes: the skin, 0x0F for the 880 and 0x11 for the 885. Contributed
  // through harmony-decompiler discussion 17, dumped with `concordance -b -f`, which works on
  // arch 8 precisely where it fails on arch 12 and 14. They load at 0x010000.
  arch8_code_880: 'H880-firmware.bin',
  arch8_code_885: 'H885-firmware.bin',
  // What `concordance --dump-safemode` returns on arch 8, and **it is not safe mode**: both images
  // declare software type 3, which Logitech's own firmware package calls Boot mode, where arch 12 and
  // arch 14 safe mode declares 4. So these are bootloaders. They carry the reset vector the
  // application images lack, load at 0x000000, and hand both interrupt vectors to the application at
  // 0x010400 and 0x010800. Named for what they hold rather than for the flag that
  // produced them, which is the third time a file called "safe" here has held something else.
  arch8_boot_880: 'H880-safemode.bin',
  arch8_boot_885: 'H885-safemode.bin',
  // The 64 KiB below the staged application, read over USB. The safe mode application: its `HG`
  // header says so, and a remote stranded in safe mode reported five accessor values that are inside
  // this image and inside no other.
  h525_safemode_firmware: '20260808-harmony-525-flash-800000.bin',
  // The 525's whole external firmware region, read over USB: the staged application
  // from 0x810000 and the arch 9 safe mode container at +0x8000.
  h525_external_firmware: '20260808-harmony-525-flash-810000.bin',
  // The second internal program page of the three bench remotes, whole, read over USB and verified
  // against each unit's backup. It holds the per unit blocks Logitech's client names, which turn out
  // to hold almost nothing.
  one_page_ff: 'one-internal-ff-full.bin',
  one_spare_page_ff: 'one2-internal-ff-full.bin',
  h600_page_ff: '600-internal-ff-full.bin',
  // The bench Harmony 650's.
  h650_page_ff: '20260927T0840Z-h650-internal-ff-region.bin',
  // The same staged application, read again while the remote was stranded in safe
  // mode. Kept alongside rather than replacing anything, because its whole value is the comparison:
  // it is byte identical to the other two copies, which is how we know entering safe mode erased
  // internal program flash and left external flash alone.
  h525_staged_firmware: '20260811-harmony-525-flash-810000-safemode.bin',
  one34_region2: 'one-3.4-Region_2-decoded.bin',
  one_safemode: 'one-safemode-gspm-base0x2000-raw64k.bin',
  h700_code: '700-2.8-Region_2-code-base0x9000.bin',
  h700_gspm: '700-2.8-Region_3-gspm-base0x20000.bin',
  h600_code: '600-0.2-code-base0x9000-TRUNCATED64k.bin',
  // The same image, complete, read off the remote across both internal pages. Kept alongside the
  // truncated one rather than replacing it: the agreement between the two is the evidence.
  h600_code_complete: '600-0.2-code-base0x9000-COMPLETE.bin',
  // The Harmony One's 0xFE internal page. The 0xFF page is deliberately absent: it holds that
  // unit's identity block.
  one_internal_fe: 'one-3.4-internal-page-fe.bin',
  // The 600's 0xFE page. Its 0xFF page is absent: it holds the identity block.
  h600_internal_fe: '600-0.2-internal-page-fe.bin',
  // The 600's safe mode config, read off external flash at 0x020000, which had only ever been
  // established from the 700's package. 8192 bytes as read; the container is the first 7115.
  h600_safemode_gspm: '600-0.2-safemode-gspm-base0x20000.bin',
  // The Harmony 650 package, the third and last published Harmony firmware. Recorded as arch 15
  // until it was opened; it is arch 14, so arch 14 has three code images and three safe mode
  // configs where arch 12 has one of each.
  h650_code: '650-0.4-Region_2-code-base0x9000.bin',
  h650_safemode_gspm: '650-0.4-Region_3-gspm-base0x20000.bin',
  // The bench Harmony 650's own application, 0.2 where the package is 0.4, read off the remote across
  // both internal pages.
  h650_bench_code: '650-0.2-code-base0x9000-bench.bin',
  // The Harmony 300 and Harmony 350 firmware, fetched from Logitech's own software update service
  // **The fourth published Harmony firmware and the first that did
  // not come from a third party repair site**: the service serves it under skin 104 and its own
  // manifest names skins 78, 79 and 104.
  // **It is the Harmony 350's application and not the Harmony 300's**, which is a near copy of it,
  // `tests/harmony_300_350/test_harmony_300_350_images.py`. A plain PIC18 image
  // executing at 0x9000 like every arch 14 one, which is why its file name follows theirs.
  h350_code: '350-1.4-Region_2-code-base0x9000.bin',
  // The same firmware as the vendor serves it, ZIP and all, so a test can start from the artefact
  // rather than from a file this project produced out of it.
  h350_package: 'skin104-harmony350-production-1.4.0.0',
  // The bench Harmony 350's own bootloader and safe mode image, read off it as files on 27 October
  // 2026, read only, into the lab's `reads/20261027T1929Z-h350-fw/`. Python reads them,
  // `tests/harmony_300_350/test_harmony_350_boot.py`; they are named here to keep the two fixture tables identical.
  // The safe mode file is the image less its last eight bytes, which is how the remote serves it.
  //
  // **Paths under the lab, not bare names**, since three folders now hold a `fw_bootloader.bin` or a
  // `fw_safemode.bin` and a bare name finds whichever the walk ranks first; `findAll` resolves a name
  // with a slash from the lab's root. The rest are the Harmony 300's three images and the Harmony
  // 350's application as each unit serves it, read on 31 October 2026, which
  // `tests/harmony_300_350/test_harmony_300_350_images.py` compares.
  // The Harmony Touch's update package on both of the service's channels, the hubs' production
  // package beside them, and the bench Touch's identity file read with a setup on it. Python reads
  // them, `tests/harmony_touch/test_harmony_touch_image.py`; named here to keep the two fixture tables identical.
  // The identity file carries the unit's serial, so a reader takes named fields out of it only.
  touch_package_production: 'firmware/packages/sus/skin99-touch-production-4.15.330.hfw2',
  touch_package_preview: 'firmware/packages/sus/skin99-touch-preview-4.15.250.hfw2',
  touch_sysinfo: 'reads/20261102T0854Z-touch-usercfg/sysinfo.txt',
  // One sync of the bench Touch recorded through the lab's inspectable copy of Harmony Desktop, every
  // web request and every USB call through the page's prompt bridge, a trial before the complete recording
  // below, read by `packages/usb/test/touch/touch-recording-decoder.test.ts`. It holds the test account's data and the unit's serial.
  touch_sync_recording: 'reads/20261102T1350Z-touch-sync-harmony-desktop/bridge.log',
  // The sync after the bench Touch's setup was filled to touch every feature, one complete sync, and the copy's log
  // after it, holding one reverse sync: the remote's changed settings uploaded to the account. Both read by
  // `packages/usb/test/touch/touch-recording-decoder.test.ts`, and both hold the test account's data and the serial.
  touch_full_sync_recording: 'reads/20261102T1520Z-touch-sync-full-setup/bridge.log',
  touch_reverse_sync_recording: 'reads/20261102T1524Z-touch-reverse-sync/bridge.log',
  // The first request this project sent the bench Touch, through the request rail:
  // `harmony.engine?getconfighash`'s answer, the stored documents' entity tags joined, read by
  // `packages/remote/test/touch/touch-confighash.test.ts`. The tags identify the test account's documents.
  touch_confighash_read: 'reads/20261105T0930Z-touch-confighash/answer.txt',
  // The first read of the bench Touch's power source, `/tde/powerstate`, through the read only route: the file's
  // bytes as they came, read by `packages/usb/test/touch/touch-power-read.test.ts`.
  touch_power_source_read: 'reads/20261114T2049Z-touch-powerstate/powerstate.bin',
  // The first sync answered by this project, `--unchanged`, so 304 for every document, and the recovery after its
  // refusal, read by `packages/remote/test/touch/touch-answer-rule-runs.test.ts`. The run's folder keeps every request and
  // answer; these are the ones the test reads: the config hash before, the hand over's list and our answer to
  // it, the sync's first list, our answers and the reply, and the favourites list that stopped it; then the
  // hash while the sync was marked running, the abort, the hash after it and the restart. The tags identify
  // the test account's documents, and the hand over carries its Settings document.
  touch_first_sync_confighash_before: 'reads/20261105T1051Z-touch-confighash/answer.txt',
  touch_first_sync_handover_list: 'reads/20261105T1051Z-touch-sync-unchanged/003-request-list-answer.txt',
  touch_first_sync_handover_answers: 'reads/20261105T1051Z-touch-sync-unchanged/004-answers-request.txt',
  touch_first_sync_list: 'reads/20261105T1051Z-touch-sync-unchanged/009-request-list-answer.txt',
  touch_first_sync_answers: 'reads/20261105T1051Z-touch-sync-unchanged/010-answers-request.txt',
  touch_first_sync_answers_reply: 'reads/20261105T1051Z-touch-sync-unchanged/010-answers-answer.txt',
  touch_first_sync_favourites_list: 'reads/20261105T1051Z-touch-sync-unchanged/012-request-list-answer.txt',
  touch_recovery_confighash_running: 'reads/20261105T1052Z-touch-confighash/answer.txt',
  touch_recovery_abort: 'reads/20261105T1054Z-touch-recover-abort/answer.txt',
  touch_recovery_confighash_after: 'reads/20261105T1054Z-touch-confighash/answer.txt',
  touch_recovery_reboot: 'reads/20261105T1054Z-touch-recover-reboot/answer.txt',
  // The second sync answered by this project, `--unchanged` again, which the remote committed,
  // and the config hash read before and after it, read by `packages/remote/test/touch/touch-answer-rule-runs.test.ts`. Every
  // request list the remote handed out, every write of our answers and the remote's reply to each. The tags
  // identify the test account's documents, and the favourites and pictures carry its household's addresses.
  touch_second_sync_confighash_before: 'reads/20261105T1217Z-touch-confighash/answer.txt',
  touch_second_sync_confighash_after: 'reads/20261105T1218Z-touch-confighash/answer.txt',
  touch_second_sync_handover_list: 'reads/20261105T1218Z-touch-sync-unchanged/003-request-list-answer.txt',
  touch_second_sync_handover_answers: 'reads/20261105T1218Z-touch-sync-unchanged/004-answers-request.txt',
  touch_second_sync_handover_reply: 'reads/20261105T1218Z-touch-sync-unchanged/004-answers-answer.txt',
  touch_second_sync_list_1: 'reads/20261105T1218Z-touch-sync-unchanged/006-request-list-answer.txt',
  touch_second_sync_answers_1: 'reads/20261105T1218Z-touch-sync-unchanged/007-answers-request.txt',
  touch_second_sync_reply_1: 'reads/20261105T1218Z-touch-sync-unchanged/007-answers-answer.txt',
  touch_second_sync_list_2: 'reads/20261105T1218Z-touch-sync-unchanged/008-request-list-answer.txt',
  touch_second_sync_list_3: 'reads/20261105T1218Z-touch-sync-unchanged/009-request-list-answer.txt',
  touch_second_sync_answers_3: 'reads/20261105T1218Z-touch-sync-unchanged/010-answers-request.txt',
  touch_second_sync_reply_3: 'reads/20261105T1218Z-touch-sync-unchanged/010-answers-answer.txt',
  touch_second_sync_list_4: 'reads/20261105T1218Z-touch-sync-unchanged/011-request-list-answer.txt',
  touch_second_sync_answers_4: 'reads/20261105T1218Z-touch-sync-unchanged/012-answers-request.txt',
  touch_second_sync_reply_4: 'reads/20261105T1218Z-touch-sync-unchanged/012-answers-answer.txt',
  touch_second_sync_list_5: 'reads/20261105T1218Z-touch-sync-unchanged/013-request-list-answer.txt',
  touch_second_sync_answers_5: 'reads/20261105T1218Z-touch-sync-unchanged/014-answers-request.txt',
  touch_second_sync_reply_5: 'reads/20261105T1218Z-touch-sync-unchanged/014-answers-answer.txt',
  touch_second_sync_list_6: 'reads/20261105T1218Z-touch-sync-unchanged/015-request-list-answer.txt',
  touch_second_sync_list_7: 'reads/20261105T1218Z-touch-sync-unchanged/016-request-list-answer.txt',
  touch_second_sync_answers_7: 'reads/20261105T1218Z-touch-sync-unchanged/017-answers-request.txt',
  touch_second_sync_reply_7: 'reads/20261105T1218Z-touch-sync-unchanged/017-answers-answer.txt',
  touch_second_sync_list_8: 'reads/20261105T1218Z-touch-sync-unchanged/018-request-list-answer.txt',
  touch_second_sync_answers_8: 'reads/20261105T1218Z-touch-sync-unchanged/019-answers-request.txt',
  touch_second_sync_reply_8: 'reads/20261105T1218Z-touch-sync-unchanged/019-answers-answer.txt',
  // The first set answered with 200: the remote's own six documents answered under tags of ours, the set
  // itself, the config hash read after it and the third `--unchanged` run after that, read by
  // `packages/usb/test/touch/touch-own-set-sync.test.ts`. The read before the sync was overwritten by the read after it,
  // which is why only the after read is here. The tags identify the test account's documents, the set holds them
  // whole, and the favourites and pictures carry its household's addresses.
  touch_own_set: 'work/touch-firmware/sets/6.8-own-documents/set.json',
  touch_own_set_confighash_after: 'reads/20261105T1418Z-touch-confighash/answer.txt',
  touch_own_set_sync_handover_list: 'reads/20261105T1418Z-touch-sync-set/003-request-list-answer.txt',
  touch_own_set_sync_handover_answers: 'reads/20261105T1418Z-touch-sync-set/004-answers-request.txt',
  touch_own_set_sync_handover_reply: 'reads/20261105T1418Z-touch-sync-set/004-answers-answer.txt',
  touch_own_set_sync_list_1: 'reads/20261105T1418Z-touch-sync-set/006-request-list-answer.txt',
  touch_own_set_sync_answers_1: 'reads/20261105T1418Z-touch-sync-set/007-answers-request.txt',
  touch_own_set_sync_reply_1: 'reads/20261105T1418Z-touch-sync-set/007-answers-answer.txt',
  touch_own_set_sync_announcement_1: 'reads/20261105T1418Z-touch-sync-set/007-answers-announcement-answer.txt',
  touch_own_set_sync_list_2: 'reads/20261105T1418Z-touch-sync-set/008-request-list-answer.txt',
  touch_own_set_sync_list_3: 'reads/20261105T1418Z-touch-sync-set/009-request-list-answer.txt',
  touch_own_set_sync_answers_3: 'reads/20261105T1418Z-touch-sync-set/010-answers-request.txt',
  touch_own_set_sync_reply_3: 'reads/20261105T1418Z-touch-sync-set/010-answers-answer.txt',
  touch_own_set_sync_list_4: 'reads/20261105T1418Z-touch-sync-set/011-request-list-answer.txt',
  touch_own_set_sync_answers_4: 'reads/20261105T1418Z-touch-sync-set/012-answers-request.txt',
  touch_own_set_sync_reply_4: 'reads/20261105T1418Z-touch-sync-set/012-answers-answer.txt',
  touch_own_set_sync_list_5: 'reads/20261105T1418Z-touch-sync-set/013-request-list-answer.txt',
  touch_own_set_sync_answers_5: 'reads/20261105T1418Z-touch-sync-set/014-answers-request.txt',
  touch_own_set_sync_reply_5: 'reads/20261105T1418Z-touch-sync-set/014-answers-answer.txt',
  touch_own_set_sync_list_6: 'reads/20261105T1418Z-touch-sync-set/015-request-list-answer.txt',
  touch_own_set_sync_list_7: 'reads/20261105T1418Z-touch-sync-set/016-request-list-answer.txt',
  touch_own_set_sync_answers_7: 'reads/20261105T1418Z-touch-sync-set/017-answers-request.txt',
  touch_own_set_sync_reply_7: 'reads/20261105T1418Z-touch-sync-set/017-answers-answer.txt',
  touch_own_set_sync_list_8: 'reads/20261105T1418Z-touch-sync-set/018-request-list-answer.txt',
  touch_own_set_sync_answers_8: 'reads/20261105T1418Z-touch-sync-set/019-answers-request.txt',
  touch_own_set_sync_reply_8: 'reads/20261105T1418Z-touch-sync-set/019-answers-answer.txt',
  touch_own_set_unchanged_handover_list: 'reads/20261105T1419Z-touch-sync-unchanged/003-request-list-answer.txt',
  touch_own_set_unchanged_handover_answers: 'reads/20261105T1419Z-touch-sync-unchanged/004-answers-request.txt',
  touch_own_set_unchanged_list_1: 'reads/20261105T1419Z-touch-sync-unchanged/006-request-list-answer.txt',
  touch_own_set_unchanged_answers_1: 'reads/20261105T1419Z-touch-sync-unchanged/007-answers-request.txt',
  touch_own_set_unchanged_list_2: 'reads/20261105T1419Z-touch-sync-unchanged/008-request-list-answer.txt',
  touch_own_set_unchanged_list_3: 'reads/20261105T1419Z-touch-sync-unchanged/009-request-list-answer.txt',
  touch_own_set_unchanged_answers_3: 'reads/20261105T1419Z-touch-sync-unchanged/010-answers-request.txt',
  touch_own_set_unchanged_list_4: 'reads/20261105T1419Z-touch-sync-unchanged/011-request-list-answer.txt',
  touch_own_set_unchanged_answers_4: 'reads/20261105T1419Z-touch-sync-unchanged/012-answers-request.txt',
  touch_own_set_unchanged_list_5: 'reads/20261105T1419Z-touch-sync-unchanged/013-request-list-answer.txt',
  touch_own_set_unchanged_answers_5: 'reads/20261105T1419Z-touch-sync-unchanged/014-answers-request.txt',
  touch_own_set_unchanged_list_6: 'reads/20261105T1419Z-touch-sync-unchanged/015-request-list-answer.txt',
  touch_own_set_unchanged_list_7: 'reads/20261105T1419Z-touch-sync-unchanged/016-request-list-answer.txt',
  touch_own_set_unchanged_answers_7: 'reads/20261105T1419Z-touch-sync-unchanged/017-answers-request.txt',
  touch_own_set_unchanged_list_8: 'reads/20261105T1419Z-touch-sync-unchanged/018-request-list-answer.txt',
  touch_own_set_unchanged_answers_8: 'reads/20261105T1419Z-touch-sync-unchanged/019-answers-request.txt',
  // The first changes, four syncs: each set the one before with one value of one document changed and only
  // that document retagged, a sequence's delay 1 s to 3 s and back and an activity's name changed and back, the
  // config hash read before and after each, the closing `--unchanged` run, and the three bench runs that timed the
  // delay on the infrared monitor, read by `packages/usb/test/touch/touch-changed-set-sync.test.ts`. The tags identify
  // the test account's documents, the sets hold them whole, and the favourites and pictures carry its household's
  // addresses. Two earlier bench attempts of the same test recorded no press of the button and are not here.
  touch_changed_set_delay: 'work/touch-firmware/sets/6.9-delay/set.json',
  touch_changed_set_delay_back: 'work/touch-firmware/sets/6.9-delay-back/set.json',
  touch_changed_set_label: 'work/touch-firmware/sets/6.9-label/set.json',
  touch_changed_set_label_back: 'work/touch-firmware/sets/6.9-label-back/set.json',
  touch_changed_confighash_1_before: 'reads/20261105T1457Z-touch-confighash/answer.txt',
  touch_changed_confighash_1_after: 'reads/20261105T1458Z-touch-confighash/answer.txt',
  touch_changed_confighash_2_before: 'reads/20261105T1502Z-touch-confighash/answer.txt',
  touch_changed_confighash_2_after: 'reads/20261105T1502Z-touch-confighash-2/answer.txt',
  touch_changed_confighash_3_before: 'reads/20261105T1504Z-touch-confighash/answer.txt',
  touch_changed_confighash_3_after: 'reads/20261105T1505Z-touch-confighash/answer.txt',
  touch_changed_confighash_4_before: 'reads/20261105T1505Z-touch-confighash-2/answer.txt',
  touch_changed_confighash_4_after: 'reads/20261105T1506Z-touch-confighash/answer.txt',
  touch_changed_ir_before: 'bench/records/20261105T145423Z-ir-test-harmony-touch-the-test-sequence-s-delay.json',
  touch_changed_ir_delay: 'bench/records/20261105T150025Z-ir-test-harmony-touch-the-test-sequence-s-delay.json',
  touch_changed_ir_back: 'bench/records/20261105T150311Z-ir-test-harmony-touch-the-test-sequence-s-delay.json',
  // The two infrared monitor runs of the bench checks that measured the Touch's keys, read again by
  // `packages/bench/test/touch71.test.ts` as the calibration of the full bench test's engine model and of the
  // monitor's Touch names.
  touch_monitor_ir_checks: 'bench/records/20261103T070731Z-ir-test-harmony-touch-off-held-device-mode-left-by-home-and-a-long-press.json',
  touch_monitor_ir_home: 'bench/records/20261103T072815Z-ir-test-harmony-touch-the-home-button-leaves-device-mode.json',
  // The Touch's first full bench test: the ten complete runs, one per test, and the monitor's log
  // that holds them and the live retest of the three presses the runs missed, `packages/bench/test/touch71-runs.test.ts`.
  // Two abandoned starts of the same tests in `reads/` are not named here, since each reached one step.
  touch_7_1_starts: 'bench/records/20261106T092337Z-ir-test-harmony-touch-7-1-every-activity-started-from-off-and-off.json',
  touch_7_1_switches: 'bench/records/20261106T092617Z-ir-test-harmony-touch-7-1-switching-between-activities.json',
  touch_7_1_favourites: 'bench/records/20261106T092913Z-ir-test-harmony-touch-7-1-the-favourite-channels-and-their-logos.json',
  touch_7_1_watch_tv_keys: 'bench/records/20261106T093034Z-ir-test-harmony-touch-7-1-the-keys-in-watch-tv.json',
  touch_7_1_blu_ray_keys: 'bench/records/20261106T093236Z-ir-test-harmony-touch-7-1-the-keys-in-watch-a-blu-ray.json',
  touch_7_1_music_keys: 'bench/records/20261106T093422Z-ir-test-harmony-touch-7-1-the-keys-in-listen-to-music.json',
  touch_7_1_switch_box_keys: 'bench/records/20261106T093610Z-ir-test-harmony-touch-7-1-the-keys-in-switch-box.json',
  touch_7_1_game_keys: 'bench/records/20261106T093742Z-ir-test-harmony-touch-7-1-the-keys-in-play-a-game.json',
  touch_7_1_device_mode_1: 'bench/records/20261106T093952Z-ir-test-harmony-touch-7-1-device-mode-1-of-2-lg-tv-denon-av-receiver-blu-ray.json',
  touch_7_1_device_mode_2: 'bench/records/20261106T094316Z-ir-test-harmony-touch-7-1-device-mode-2-of-2-plex-kpn-xbox.json',
  touch_7_1_monitor: 'bench/records/20261105T1728Z-ir-monitor.jsonl',
  touch_changed_sync_1_outcome: 'reads/20261105T1457Z-touch-sync-set/outcome.json',
  touch_changed_sync_1_handover_list: 'reads/20261105T1457Z-touch-sync-set/003-request-list-answer.txt',
  touch_changed_sync_1_handover_answers: 'reads/20261105T1457Z-touch-sync-set/004-answers-request.txt',
  touch_changed_sync_1_list_1: 'reads/20261105T1457Z-touch-sync-set/006-request-list-answer.txt',
  touch_changed_sync_1_answers_1: 'reads/20261105T1457Z-touch-sync-set/007-answers-request.txt',
  touch_changed_sync_1_list_2: 'reads/20261105T1457Z-touch-sync-set/008-request-list-answer.txt',
  touch_changed_sync_1_list_3: 'reads/20261105T1457Z-touch-sync-set/009-request-list-answer.txt',
  touch_changed_sync_1_answers_3: 'reads/20261105T1457Z-touch-sync-set/010-answers-request.txt',
  touch_changed_sync_1_list_4: 'reads/20261105T1457Z-touch-sync-set/011-request-list-answer.txt',
  touch_changed_sync_1_answers_4: 'reads/20261105T1457Z-touch-sync-set/012-answers-request.txt',
  touch_changed_sync_1_list_5: 'reads/20261105T1457Z-touch-sync-set/013-request-list-answer.txt',
  touch_changed_sync_1_answers_5: 'reads/20261105T1457Z-touch-sync-set/014-answers-request.txt',
  touch_changed_sync_1_list_6: 'reads/20261105T1457Z-touch-sync-set/015-request-list-answer.txt',
  touch_changed_sync_1_list_7: 'reads/20261105T1457Z-touch-sync-set/016-request-list-answer.txt',
  touch_changed_sync_1_answers_7: 'reads/20261105T1457Z-touch-sync-set/017-answers-request.txt',
  touch_changed_sync_1_list_8: 'reads/20261105T1457Z-touch-sync-set/018-request-list-answer.txt',
  touch_changed_sync_1_answers_8: 'reads/20261105T1457Z-touch-sync-set/019-answers-request.txt',
  touch_changed_sync_1_reply_1: 'reads/20261105T1457Z-touch-sync-set/007-answers-answer.txt',
  touch_changed_sync_2_outcome: 'reads/20261105T1502Z-touch-sync-set/outcome.json',
  touch_changed_sync_2_handover_list: 'reads/20261105T1502Z-touch-sync-set/003-request-list-answer.txt',
  touch_changed_sync_2_handover_answers: 'reads/20261105T1502Z-touch-sync-set/004-answers-request.txt',
  touch_changed_sync_2_list_1: 'reads/20261105T1502Z-touch-sync-set/006-request-list-answer.txt',
  touch_changed_sync_2_answers_1: 'reads/20261105T1502Z-touch-sync-set/007-answers-request.txt',
  touch_changed_sync_2_list_2: 'reads/20261105T1502Z-touch-sync-set/008-request-list-answer.txt',
  touch_changed_sync_2_list_3: 'reads/20261105T1502Z-touch-sync-set/009-request-list-answer.txt',
  touch_changed_sync_2_answers_3: 'reads/20261105T1502Z-touch-sync-set/010-answers-request.txt',
  touch_changed_sync_2_list_4: 'reads/20261105T1502Z-touch-sync-set/011-request-list-answer.txt',
  touch_changed_sync_2_answers_4: 'reads/20261105T1502Z-touch-sync-set/012-answers-request.txt',
  touch_changed_sync_2_list_5: 'reads/20261105T1502Z-touch-sync-set/013-request-list-answer.txt',
  touch_changed_sync_2_answers_5: 'reads/20261105T1502Z-touch-sync-set/014-answers-request.txt',
  touch_changed_sync_2_list_6: 'reads/20261105T1502Z-touch-sync-set/015-request-list-answer.txt',
  touch_changed_sync_2_list_7: 'reads/20261105T1502Z-touch-sync-set/016-request-list-answer.txt',
  touch_changed_sync_2_answers_7: 'reads/20261105T1502Z-touch-sync-set/017-answers-request.txt',
  touch_changed_sync_2_list_8: 'reads/20261105T1502Z-touch-sync-set/018-request-list-answer.txt',
  touch_changed_sync_2_answers_8: 'reads/20261105T1502Z-touch-sync-set/019-answers-request.txt',
  touch_changed_sync_2_reply_1: 'reads/20261105T1502Z-touch-sync-set/007-answers-answer.txt',
  touch_changed_sync_3_outcome: 'reads/20261105T1504Z-touch-sync-set/outcome.json',
  touch_changed_sync_3_handover_list: 'reads/20261105T1504Z-touch-sync-set/003-request-list-answer.txt',
  touch_changed_sync_3_handover_answers: 'reads/20261105T1504Z-touch-sync-set/004-answers-request.txt',
  touch_changed_sync_3_list_1: 'reads/20261105T1504Z-touch-sync-set/006-request-list-answer.txt',
  touch_changed_sync_3_answers_1: 'reads/20261105T1504Z-touch-sync-set/007-answers-request.txt',
  touch_changed_sync_3_list_2: 'reads/20261105T1504Z-touch-sync-set/008-request-list-answer.txt',
  touch_changed_sync_3_list_3: 'reads/20261105T1504Z-touch-sync-set/009-request-list-answer.txt',
  touch_changed_sync_3_answers_3: 'reads/20261105T1504Z-touch-sync-set/010-answers-request.txt',
  touch_changed_sync_3_list_4: 'reads/20261105T1504Z-touch-sync-set/011-request-list-answer.txt',
  touch_changed_sync_3_answers_4: 'reads/20261105T1504Z-touch-sync-set/012-answers-request.txt',
  touch_changed_sync_3_list_5: 'reads/20261105T1504Z-touch-sync-set/013-request-list-answer.txt',
  touch_changed_sync_3_answers_5: 'reads/20261105T1504Z-touch-sync-set/014-answers-request.txt',
  touch_changed_sync_3_list_6: 'reads/20261105T1504Z-touch-sync-set/015-request-list-answer.txt',
  touch_changed_sync_3_list_7: 'reads/20261105T1504Z-touch-sync-set/016-request-list-answer.txt',
  touch_changed_sync_3_answers_7: 'reads/20261105T1504Z-touch-sync-set/017-answers-request.txt',
  touch_changed_sync_3_list_8: 'reads/20261105T1504Z-touch-sync-set/018-request-list-answer.txt',
  touch_changed_sync_3_answers_8: 'reads/20261105T1504Z-touch-sync-set/019-answers-request.txt',
  touch_changed_sync_3_reply_1: 'reads/20261105T1504Z-touch-sync-set/007-answers-answer.txt',
  touch_changed_sync_4_outcome: 'reads/20261105T1505Z-touch-sync-set/outcome.json',
  touch_changed_sync_4_handover_list: 'reads/20261105T1505Z-touch-sync-set/003-request-list-answer.txt',
  touch_changed_sync_4_handover_answers: 'reads/20261105T1505Z-touch-sync-set/004-answers-request.txt',
  touch_changed_sync_4_list_1: 'reads/20261105T1505Z-touch-sync-set/006-request-list-answer.txt',
  touch_changed_sync_4_answers_1: 'reads/20261105T1505Z-touch-sync-set/007-answers-request.txt',
  touch_changed_sync_4_list_2: 'reads/20261105T1505Z-touch-sync-set/008-request-list-answer.txt',
  touch_changed_sync_4_list_3: 'reads/20261105T1505Z-touch-sync-set/009-request-list-answer.txt',
  touch_changed_sync_4_answers_3: 'reads/20261105T1505Z-touch-sync-set/010-answers-request.txt',
  touch_changed_sync_4_list_4: 'reads/20261105T1505Z-touch-sync-set/011-request-list-answer.txt',
  touch_changed_sync_4_answers_4: 'reads/20261105T1505Z-touch-sync-set/012-answers-request.txt',
  touch_changed_sync_4_list_5: 'reads/20261105T1505Z-touch-sync-set/013-request-list-answer.txt',
  touch_changed_sync_4_answers_5: 'reads/20261105T1505Z-touch-sync-set/014-answers-request.txt',
  touch_changed_sync_4_list_6: 'reads/20261105T1505Z-touch-sync-set/015-request-list-answer.txt',
  touch_changed_sync_4_list_7: 'reads/20261105T1505Z-touch-sync-set/016-request-list-answer.txt',
  touch_changed_sync_4_answers_7: 'reads/20261105T1505Z-touch-sync-set/017-answers-request.txt',
  touch_changed_sync_4_list_8: 'reads/20261105T1505Z-touch-sync-set/018-request-list-answer.txt',
  touch_changed_sync_4_answers_8: 'reads/20261105T1505Z-touch-sync-set/019-answers-request.txt',
  touch_changed_sync_4_reply_1: 'reads/20261105T1505Z-touch-sync-set/007-answers-answer.txt',
  touch_changed_unchanged_outcome: 'reads/20261105T1506Z-touch-sync-unchanged/outcome.json',
  touch_changed_unchanged_handover_list: 'reads/20261105T1506Z-touch-sync-unchanged/003-request-list-answer.txt',
  touch_changed_unchanged_handover_answers: 'reads/20261105T1506Z-touch-sync-unchanged/004-answers-request.txt',
  touch_changed_unchanged_list_1: 'reads/20261105T1506Z-touch-sync-unchanged/006-request-list-answer.txt',
  touch_changed_unchanged_answers_1: 'reads/20261105T1506Z-touch-sync-unchanged/007-answers-request.txt',
  touch_changed_unchanged_list_2: 'reads/20261105T1506Z-touch-sync-unchanged/008-request-list-answer.txt',
  touch_changed_unchanged_list_3: 'reads/20261105T1506Z-touch-sync-unchanged/009-request-list-answer.txt',
  touch_changed_unchanged_answers_3: 'reads/20261105T1506Z-touch-sync-unchanged/010-answers-request.txt',
  touch_changed_unchanged_list_4: 'reads/20261105T1506Z-touch-sync-unchanged/011-request-list-answer.txt',
  touch_changed_unchanged_answers_4: 'reads/20261105T1506Z-touch-sync-unchanged/012-answers-request.txt',
  touch_changed_unchanged_list_5: 'reads/20261105T1506Z-touch-sync-unchanged/013-request-list-answer.txt',
  touch_changed_unchanged_answers_5: 'reads/20261105T1506Z-touch-sync-unchanged/014-answers-request.txt',
  touch_changed_unchanged_list_6: 'reads/20261105T1506Z-touch-sync-unchanged/015-request-list-answer.txt',
  touch_changed_unchanged_list_7: 'reads/20261105T1506Z-touch-sync-unchanged/016-request-list-answer.txt',
  touch_changed_unchanged_answers_7: 'reads/20261105T1506Z-touch-sync-unchanged/017-answers-request.txt',
  touch_changed_unchanged_list_8: 'reads/20261105T1506Z-touch-sync-unchanged/018-request-list-answer.txt',
  touch_changed_unchanged_answers_8: 'reads/20261105T1506Z-touch-sync-unchanged/019-answers-request.txt',
  // The first device composed by us: the set with Test Projector added to the three documents and the set that takes
  // it out again, the config hash read before the first sync, after it and after the put back, the two syncs that
  // delivered the sets, the closing `--unchanged` run, the bench run of the device in device mode and the monitor log
  // holding it and the Power entry tapped after it, read by `packages/bench/test/touch81-runs.test.ts`. The tags
  // identify the test account's documents and the sets hold them whole. The two set runs handed out nine request
  // lists where every earlier run handed out eight, so their files are numbered apart from the four changed sets' runs.
  touch_device_set: 'work/touch-firmware/sets/8.1-device/set.json',
  touch_device_set_back: 'work/touch-firmware/sets/8.1-device-back/set.json',
  touch_device_confighash_before: 'reads/20261106T1151Z-touch-confighash/answer.txt',
  touch_device_confighash_after: 'reads/20261106T1154Z-touch-confighash/answer.txt',
  touch_device_confighash_back: 'reads/20261106T1201Z-touch-confighash/answer.txt',
  touch_device_sync_1_outcome: 'reads/20261106T1153Z-touch-sync-set/outcome.json',
  touch_device_sync_1_handover_list: 'reads/20261106T1153Z-touch-sync-set/003-request-list-answer.txt',
  touch_device_sync_1_handover_answers: 'reads/20261106T1153Z-touch-sync-set/004-answers-request.txt',
  touch_device_sync_1_list_1: 'reads/20261106T1153Z-touch-sync-set/006-request-list-answer.txt',
  touch_device_sync_1_list_2: 'reads/20261106T1153Z-touch-sync-set/008-request-list-answer.txt',
  touch_device_sync_1_list_3: 'reads/20261106T1153Z-touch-sync-set/009-request-list-answer.txt',
  touch_device_sync_1_list_4: 'reads/20261106T1153Z-touch-sync-set/011-request-list-answer.txt',
  touch_device_sync_1_list_5: 'reads/20261106T1153Z-touch-sync-set/012-request-list-answer.txt',
  touch_device_sync_1_list_6: 'reads/20261106T1153Z-touch-sync-set/014-request-list-answer.txt',
  touch_device_sync_1_list_7: 'reads/20261106T1153Z-touch-sync-set/016-request-list-answer.txt',
  touch_device_sync_1_list_8: 'reads/20261106T1153Z-touch-sync-set/017-request-list-answer.txt',
  touch_device_sync_1_list_9: 'reads/20261106T1153Z-touch-sync-set/019-request-list-answer.txt',
  touch_device_sync_1_answers_1: 'reads/20261106T1153Z-touch-sync-set/007-answers-request.txt',
  touch_device_sync_1_answers_3: 'reads/20261106T1153Z-touch-sync-set/010-answers-request.txt',
  touch_device_sync_1_answers_5: 'reads/20261106T1153Z-touch-sync-set/013-answers-request.txt',
  touch_device_sync_1_answers_6: 'reads/20261106T1153Z-touch-sync-set/015-answers-request.txt',
  touch_device_sync_1_answers_8: 'reads/20261106T1153Z-touch-sync-set/018-answers-request.txt',
  touch_device_sync_1_answers_9: 'reads/20261106T1153Z-touch-sync-set/020-answers-request.txt',
  touch_device_sync_1_reply_1: 'reads/20261106T1153Z-touch-sync-set/007-answers-answer.txt',
  touch_device_sync_2_outcome: 'reads/20261106T1201Z-touch-sync-set/outcome.json',
  touch_device_sync_2_handover_list: 'reads/20261106T1201Z-touch-sync-set/003-request-list-answer.txt',
  touch_device_sync_2_handover_answers: 'reads/20261106T1201Z-touch-sync-set/004-answers-request.txt',
  touch_device_sync_2_list_1: 'reads/20261106T1201Z-touch-sync-set/006-request-list-answer.txt',
  touch_device_sync_2_list_2: 'reads/20261106T1201Z-touch-sync-set/008-request-list-answer.txt',
  touch_device_sync_2_list_3: 'reads/20261106T1201Z-touch-sync-set/009-request-list-answer.txt',
  touch_device_sync_2_list_4: 'reads/20261106T1201Z-touch-sync-set/011-request-list-answer.txt',
  touch_device_sync_2_list_5: 'reads/20261106T1201Z-touch-sync-set/012-request-list-answer.txt',
  touch_device_sync_2_list_6: 'reads/20261106T1201Z-touch-sync-set/014-request-list-answer.txt',
  touch_device_sync_2_list_7: 'reads/20261106T1201Z-touch-sync-set/016-request-list-answer.txt',
  touch_device_sync_2_list_8: 'reads/20261106T1201Z-touch-sync-set/017-request-list-answer.txt',
  touch_device_sync_2_list_9: 'reads/20261106T1201Z-touch-sync-set/019-request-list-answer.txt',
  touch_device_sync_2_answers_1: 'reads/20261106T1201Z-touch-sync-set/007-answers-request.txt',
  touch_device_sync_2_answers_3: 'reads/20261106T1201Z-touch-sync-set/010-answers-request.txt',
  touch_device_sync_2_answers_5: 'reads/20261106T1201Z-touch-sync-set/013-answers-request.txt',
  touch_device_sync_2_answers_6: 'reads/20261106T1201Z-touch-sync-set/015-answers-request.txt',
  touch_device_sync_2_answers_8: 'reads/20261106T1201Z-touch-sync-set/018-answers-request.txt',
  touch_device_sync_2_answers_9: 'reads/20261106T1201Z-touch-sync-set/020-answers-request.txt',
  touch_device_sync_2_reply_1: 'reads/20261106T1201Z-touch-sync-set/007-answers-answer.txt',
  touch_device_unchanged_outcome: 'reads/20261106T1208Z-touch-sync-unchanged/outcome.json',
  touch_device_unchanged_handover_list: 'reads/20261106T1208Z-touch-sync-unchanged/003-request-list-answer.txt',
  touch_device_unchanged_handover_answers: 'reads/20261106T1208Z-touch-sync-unchanged/004-answers-request.txt',
  touch_device_unchanged_list_1: 'reads/20261106T1208Z-touch-sync-unchanged/006-request-list-answer.txt',
  touch_device_unchanged_list_2: 'reads/20261106T1208Z-touch-sync-unchanged/008-request-list-answer.txt',
  touch_device_unchanged_list_3: 'reads/20261106T1208Z-touch-sync-unchanged/009-request-list-answer.txt',
  touch_device_unchanged_list_4: 'reads/20261106T1208Z-touch-sync-unchanged/011-request-list-answer.txt',
  touch_device_unchanged_list_5: 'reads/20261106T1208Z-touch-sync-unchanged/013-request-list-answer.txt',
  touch_device_unchanged_list_6: 'reads/20261106T1208Z-touch-sync-unchanged/015-request-list-answer.txt',
  touch_device_unchanged_list_7: 'reads/20261106T1208Z-touch-sync-unchanged/016-request-list-answer.txt',
  touch_device_unchanged_list_8: 'reads/20261106T1208Z-touch-sync-unchanged/018-request-list-answer.txt',
  touch_device_unchanged_answers_1: 'reads/20261106T1208Z-touch-sync-unchanged/007-answers-request.txt',
  touch_device_unchanged_answers_3: 'reads/20261106T1208Z-touch-sync-unchanged/010-answers-request.txt',
  touch_device_unchanged_answers_4: 'reads/20261106T1208Z-touch-sync-unchanged/012-answers-request.txt',
  touch_device_unchanged_answers_5: 'reads/20261106T1208Z-touch-sync-unchanged/014-answers-request.txt',
  touch_device_unchanged_answers_7: 'reads/20261106T1208Z-touch-sync-unchanged/017-answers-request.txt',
  touch_device_unchanged_answers_8: 'reads/20261106T1208Z-touch-sync-unchanged/019-answers-request.txt',
  touch_8_1_run: 'bench/records/20261106T115546Z-ir-test-harmony-touch-8-1-test-projector-in-device-mode.json',
  touch_8_1_monitor: 'bench/records/20261106T1155Z-ir-monitor.jsonl',
  // The first activity composed by us: the set with Test Cinema added to the activity list and the map list and the
  // set that takes it out again, the config hash read before the first sync, after it and after the put back, the two
  // syncs that delivered the sets, the closing `--unchanged` run, the bench run of the activity and the monitor log
  // holding it, read by `packages/bench/test/touch82-runs.test.ts`. Every run of these handed out eight request
  // lists, as every run before the device's sets did, so the files are numbered as the device's closing run's.
  touch_activity_set: 'work/touch-firmware/sets/8.2-activity/set.json',
  touch_activity_set_back: 'work/touch-firmware/sets/8.2-activity-back/set.json',
  touch_activity_confighash_before: 'reads/20261106T1239Z-touch-confighash/answer.txt',
  touch_activity_confighash_after: 'reads/20261106T1240Z-touch-confighash/answer.txt',
  touch_activity_confighash_back: 'reads/20261106T1253Z-touch-confighash/answer.txt',
  touch_activity_sync_1_outcome: 'reads/20261106T1239Z-touch-sync-set/outcome.json',
  touch_activity_sync_1_handover_list: 'reads/20261106T1239Z-touch-sync-set/003-request-list-answer.txt',
  touch_activity_sync_1_handover_answers: 'reads/20261106T1239Z-touch-sync-set/004-answers-request.txt',
  touch_activity_sync_1_list_1: 'reads/20261106T1239Z-touch-sync-set/006-request-list-answer.txt',
  touch_activity_sync_1_list_2: 'reads/20261106T1239Z-touch-sync-set/008-request-list-answer.txt',
  touch_activity_sync_1_list_3: 'reads/20261106T1239Z-touch-sync-set/009-request-list-answer.txt',
  touch_activity_sync_1_list_4: 'reads/20261106T1239Z-touch-sync-set/011-request-list-answer.txt',
  touch_activity_sync_1_list_5: 'reads/20261106T1239Z-touch-sync-set/013-request-list-answer.txt',
  touch_activity_sync_1_list_6: 'reads/20261106T1239Z-touch-sync-set/015-request-list-answer.txt',
  touch_activity_sync_1_list_7: 'reads/20261106T1239Z-touch-sync-set/016-request-list-answer.txt',
  touch_activity_sync_1_list_8: 'reads/20261106T1239Z-touch-sync-set/018-request-list-answer.txt',
  touch_activity_sync_1_answers_1: 'reads/20261106T1239Z-touch-sync-set/007-answers-request.txt',
  touch_activity_sync_1_answers_3: 'reads/20261106T1239Z-touch-sync-set/010-answers-request.txt',
  touch_activity_sync_1_answers_4: 'reads/20261106T1239Z-touch-sync-set/012-answers-request.txt',
  touch_activity_sync_1_answers_5: 'reads/20261106T1239Z-touch-sync-set/014-answers-request.txt',
  touch_activity_sync_1_answers_7: 'reads/20261106T1239Z-touch-sync-set/017-answers-request.txt',
  touch_activity_sync_1_answers_8: 'reads/20261106T1239Z-touch-sync-set/019-answers-request.txt',
  touch_activity_sync_1_reply_1: 'reads/20261106T1239Z-touch-sync-set/007-answers-answer.txt',
  touch_activity_sync_2_outcome: 'reads/20261106T1253Z-touch-sync-set/outcome.json',
  touch_activity_sync_2_handover_list: 'reads/20261106T1253Z-touch-sync-set/003-request-list-answer.txt',
  touch_activity_sync_2_handover_answers: 'reads/20261106T1253Z-touch-sync-set/004-answers-request.txt',
  touch_activity_sync_2_list_1: 'reads/20261106T1253Z-touch-sync-set/006-request-list-answer.txt',
  touch_activity_sync_2_list_2: 'reads/20261106T1253Z-touch-sync-set/008-request-list-answer.txt',
  touch_activity_sync_2_list_3: 'reads/20261106T1253Z-touch-sync-set/009-request-list-answer.txt',
  touch_activity_sync_2_list_4: 'reads/20261106T1253Z-touch-sync-set/011-request-list-answer.txt',
  touch_activity_sync_2_list_5: 'reads/20261106T1253Z-touch-sync-set/013-request-list-answer.txt',
  touch_activity_sync_2_list_6: 'reads/20261106T1253Z-touch-sync-set/015-request-list-answer.txt',
  touch_activity_sync_2_list_7: 'reads/20261106T1253Z-touch-sync-set/016-request-list-answer.txt',
  touch_activity_sync_2_list_8: 'reads/20261106T1253Z-touch-sync-set/018-request-list-answer.txt',
  touch_activity_sync_2_answers_1: 'reads/20261106T1253Z-touch-sync-set/007-answers-request.txt',
  touch_activity_sync_2_answers_3: 'reads/20261106T1253Z-touch-sync-set/010-answers-request.txt',
  touch_activity_sync_2_answers_4: 'reads/20261106T1253Z-touch-sync-set/012-answers-request.txt',
  touch_activity_sync_2_answers_5: 'reads/20261106T1253Z-touch-sync-set/014-answers-request.txt',
  touch_activity_sync_2_answers_7: 'reads/20261106T1253Z-touch-sync-set/017-answers-request.txt',
  touch_activity_sync_2_answers_8: 'reads/20261106T1253Z-touch-sync-set/019-answers-request.txt',
  touch_activity_sync_2_reply_1: 'reads/20261106T1253Z-touch-sync-set/007-answers-answer.txt',
  touch_activity_unchanged_outcome: 'reads/20261106T1255Z-touch-sync-unchanged/outcome.json',
  touch_activity_unchanged_handover_list: 'reads/20261106T1255Z-touch-sync-unchanged/003-request-list-answer.txt',
  touch_activity_unchanged_handover_answers: 'reads/20261106T1255Z-touch-sync-unchanged/004-answers-request.txt',
  touch_activity_unchanged_list_1: 'reads/20261106T1255Z-touch-sync-unchanged/006-request-list-answer.txt',
  touch_activity_unchanged_list_2: 'reads/20261106T1255Z-touch-sync-unchanged/008-request-list-answer.txt',
  touch_activity_unchanged_list_3: 'reads/20261106T1255Z-touch-sync-unchanged/009-request-list-answer.txt',
  touch_activity_unchanged_list_4: 'reads/20261106T1255Z-touch-sync-unchanged/011-request-list-answer.txt',
  touch_activity_unchanged_list_5: 'reads/20261106T1255Z-touch-sync-unchanged/013-request-list-answer.txt',
  touch_activity_unchanged_list_6: 'reads/20261106T1255Z-touch-sync-unchanged/015-request-list-answer.txt',
  touch_activity_unchanged_list_7: 'reads/20261106T1255Z-touch-sync-unchanged/016-request-list-answer.txt',
  touch_activity_unchanged_list_8: 'reads/20261106T1255Z-touch-sync-unchanged/018-request-list-answer.txt',
  touch_activity_unchanged_answers_1: 'reads/20261106T1255Z-touch-sync-unchanged/007-answers-request.txt',
  touch_activity_unchanged_answers_3: 'reads/20261106T1255Z-touch-sync-unchanged/010-answers-request.txt',
  touch_activity_unchanged_answers_4: 'reads/20261106T1255Z-touch-sync-unchanged/012-answers-request.txt',
  touch_activity_unchanged_answers_5: 'reads/20261106T1255Z-touch-sync-unchanged/014-answers-request.txt',
  touch_activity_unchanged_answers_7: 'reads/20261106T1255Z-touch-sync-unchanged/017-answers-request.txt',
  touch_activity_unchanged_answers_8: 'reads/20261106T1255Z-touch-sync-unchanged/019-answers-request.txt',
  touch_8_2_run: 'bench/records/20261106T124813Z-ir-test-harmony-touch-8-2-test-cinema-an-activity-of-ours.json',
  touch_8_2_monitor: 'bench/records/20261106T1237Z-ir-monitor.jsonl',
  // The favourites composed by us: the set with the user's favourites document of ours and a logo of ours
  // and the set that puts both back, the config hash read before the first sync, after it and after the put back,
  // the two syncs that delivered the sets with the replies to their two writes of content, the closing
  // `--unchanged` run, the bench run and the monitor log holding it, and the full bench test's favourites test run again after the
  // put back with the two shorter runs of it just before, read by `packages/bench/test/touch83-runs.test.ts`. Every
  // run of these handed out eight request lists, so the files are numbered as the activity's.
  touch_favourites_set: 'work/touch-firmware/sets/8.3-favourites/set.json',
  touch_favourites_set_back: 'work/touch-firmware/sets/8.3-favourites-back/set.json',
  touch_favourites_confighash_before: 'reads/20261106T1330Z-touch-confighash/answer.txt',
  touch_favourites_confighash_after: 'reads/20261106T1331Z-touch-confighash/answer.txt',
  touch_favourites_confighash_back: 'reads/20261106T1340Z-touch-confighash/answer.txt',
  touch_favourites_sync_1_outcome: 'reads/20261106T1330Z-touch-sync-set/outcome.json',
  touch_favourites_sync_1_handover_list: 'reads/20261106T1330Z-touch-sync-set/003-request-list-answer.txt',
  touch_favourites_sync_1_handover_answers: 'reads/20261106T1330Z-touch-sync-set/004-answers-request.txt',
  touch_favourites_sync_1_list_1: 'reads/20261106T1330Z-touch-sync-set/006-request-list-answer.txt',
  touch_favourites_sync_1_list_2: 'reads/20261106T1330Z-touch-sync-set/008-request-list-answer.txt',
  touch_favourites_sync_1_list_3: 'reads/20261106T1330Z-touch-sync-set/009-request-list-answer.txt',
  touch_favourites_sync_1_list_4: 'reads/20261106T1330Z-touch-sync-set/011-request-list-answer.txt',
  touch_favourites_sync_1_list_5: 'reads/20261106T1330Z-touch-sync-set/013-request-list-answer.txt',
  touch_favourites_sync_1_list_6: 'reads/20261106T1330Z-touch-sync-set/015-request-list-answer.txt',
  touch_favourites_sync_1_list_7: 'reads/20261106T1330Z-touch-sync-set/016-request-list-answer.txt',
  touch_favourites_sync_1_list_8: 'reads/20261106T1330Z-touch-sync-set/018-request-list-answer.txt',
  touch_favourites_sync_1_answers_1: 'reads/20261106T1330Z-touch-sync-set/007-answers-request.txt',
  touch_favourites_sync_1_answers_3: 'reads/20261106T1330Z-touch-sync-set/010-answers-request.txt',
  touch_favourites_sync_1_answers_4: 'reads/20261106T1330Z-touch-sync-set/012-answers-request.txt',
  touch_favourites_sync_1_answers_5: 'reads/20261106T1330Z-touch-sync-set/014-answers-request.txt',
  touch_favourites_sync_1_answers_7: 'reads/20261106T1330Z-touch-sync-set/017-answers-request.txt',
  touch_favourites_sync_1_answers_8: 'reads/20261106T1330Z-touch-sync-set/019-answers-request.txt',
  touch_favourites_sync_1_reply_3: 'reads/20261106T1330Z-touch-sync-set/010-answers-answer.txt',
  touch_favourites_sync_1_reply_7: 'reads/20261106T1330Z-touch-sync-set/017-answers-answer.txt',
  touch_favourites_sync_2_outcome: 'reads/20261106T1339Z-touch-sync-set/outcome.json',
  touch_favourites_sync_2_handover_list: 'reads/20261106T1339Z-touch-sync-set/003-request-list-answer.txt',
  touch_favourites_sync_2_handover_answers: 'reads/20261106T1339Z-touch-sync-set/004-answers-request.txt',
  touch_favourites_sync_2_list_1: 'reads/20261106T1339Z-touch-sync-set/006-request-list-answer.txt',
  touch_favourites_sync_2_list_2: 'reads/20261106T1339Z-touch-sync-set/008-request-list-answer.txt',
  touch_favourites_sync_2_list_3: 'reads/20261106T1339Z-touch-sync-set/009-request-list-answer.txt',
  touch_favourites_sync_2_list_4: 'reads/20261106T1339Z-touch-sync-set/011-request-list-answer.txt',
  touch_favourites_sync_2_list_5: 'reads/20261106T1339Z-touch-sync-set/013-request-list-answer.txt',
  touch_favourites_sync_2_list_6: 'reads/20261106T1339Z-touch-sync-set/015-request-list-answer.txt',
  touch_favourites_sync_2_list_7: 'reads/20261106T1339Z-touch-sync-set/016-request-list-answer.txt',
  touch_favourites_sync_2_list_8: 'reads/20261106T1339Z-touch-sync-set/018-request-list-answer.txt',
  touch_favourites_sync_2_answers_1: 'reads/20261106T1339Z-touch-sync-set/007-answers-request.txt',
  touch_favourites_sync_2_answers_3: 'reads/20261106T1339Z-touch-sync-set/010-answers-request.txt',
  touch_favourites_sync_2_answers_4: 'reads/20261106T1339Z-touch-sync-set/012-answers-request.txt',
  touch_favourites_sync_2_answers_5: 'reads/20261106T1339Z-touch-sync-set/014-answers-request.txt',
  touch_favourites_sync_2_answers_7: 'reads/20261106T1339Z-touch-sync-set/017-answers-request.txt',
  touch_favourites_sync_2_answers_8: 'reads/20261106T1339Z-touch-sync-set/019-answers-request.txt',
  touch_favourites_sync_2_reply_3: 'reads/20261106T1339Z-touch-sync-set/010-answers-answer.txt',
  touch_favourites_sync_2_reply_7: 'reads/20261106T1339Z-touch-sync-set/017-answers-answer.txt',
  touch_favourites_unchanged_outcome: 'reads/20261106T1341Z-touch-sync-unchanged/outcome.json',
  touch_favourites_unchanged_handover_list: 'reads/20261106T1341Z-touch-sync-unchanged/003-request-list-answer.txt',
  touch_favourites_unchanged_handover_answers: 'reads/20261106T1341Z-touch-sync-unchanged/004-answers-request.txt',
  touch_favourites_unchanged_list_1: 'reads/20261106T1341Z-touch-sync-unchanged/006-request-list-answer.txt',
  touch_favourites_unchanged_list_2: 'reads/20261106T1341Z-touch-sync-unchanged/008-request-list-answer.txt',
  touch_favourites_unchanged_list_3: 'reads/20261106T1341Z-touch-sync-unchanged/009-request-list-answer.txt',
  touch_favourites_unchanged_list_4: 'reads/20261106T1341Z-touch-sync-unchanged/011-request-list-answer.txt',
  touch_favourites_unchanged_list_5: 'reads/20261106T1341Z-touch-sync-unchanged/013-request-list-answer.txt',
  touch_favourites_unchanged_list_6: 'reads/20261106T1341Z-touch-sync-unchanged/015-request-list-answer.txt',
  touch_favourites_unchanged_list_7: 'reads/20261106T1341Z-touch-sync-unchanged/016-request-list-answer.txt',
  touch_favourites_unchanged_list_8: 'reads/20261106T1341Z-touch-sync-unchanged/018-request-list-answer.txt',
  touch_favourites_unchanged_answers_1: 'reads/20261106T1341Z-touch-sync-unchanged/007-answers-request.txt',
  touch_favourites_unchanged_answers_3: 'reads/20261106T1341Z-touch-sync-unchanged/010-answers-request.txt',
  touch_favourites_unchanged_answers_4: 'reads/20261106T1341Z-touch-sync-unchanged/012-answers-request.txt',
  touch_favourites_unchanged_answers_5: 'reads/20261106T1341Z-touch-sync-unchanged/014-answers-request.txt',
  touch_favourites_unchanged_answers_7: 'reads/20261106T1341Z-touch-sync-unchanged/017-answers-request.txt',
  touch_favourites_unchanged_answers_8: 'reads/20261106T1341Z-touch-sync-unchanged/019-answers-request.txt',
  touch_8_3_run: 'bench/records/20261106T133357Z-ir-test-harmony-touch-8-3-favourites-of-ours-and-a-logo-of-ours.json',
  touch_8_3_monitor: 'bench/records/20261106T1328Z-ir-monitor.jsonl',
  touch_8_3_favourites_rerun: 'bench/records/20261106T134514Z-ir-test-harmony-touch-7-1-the-favourite-channels-and-their-logos.json',
  touch_8_3_favourites_rerun_start_1: 'bench/records/20261106T134420Z-ir-test-harmony-touch-7-1-the-favourite-channels-and-their-logos.json',
  touch_8_3_favourites_rerun_start_2: 'bench/records/20261106T134453Z-ir-test-harmony-touch-7-1-the-favourite-channels-and-their-logos.json',
  // The settings composed by us: the set with a Settings of ours (screen brightness 20, timeout 30 seconds)
  // and a Context composed from a description and the set that puts both back, the config hash read before the first
  // sync, after it and after the put back, the two syncs that delivered the sets with the reply to their kept write,
  // and the closing `--unchanged` run, read by `packages/remote/test/touch84-runs.test.ts`. Every run of these handed
  // out eight request lists, so the files are numbered as the favourites'. The Context description itself stays out of this
  // table: it holds the account's values.
  touch_settings_set: 'work/touch-firmware/sets/8.4-settings/set.json',
  touch_settings_set_back: 'work/touch-firmware/sets/8.4-settings-back/set.json',
  touch_settings_confighash_before: 'reads/20261106T1412Z-touch-confighash/answer.txt',
  touch_settings_confighash_after: 'reads/20261106T1413Z-touch-confighash/answer.txt',
  touch_settings_confighash_back: 'reads/20261106T1416Z-touch-confighash/answer.txt',
  touch_settings_sync_1_outcome: 'reads/20261106T1412Z-touch-sync-set/outcome.json',
  touch_settings_sync_1_handover_list: 'reads/20261106T1412Z-touch-sync-set/003-request-list-answer.txt',
  touch_settings_sync_1_handover_answers: 'reads/20261106T1412Z-touch-sync-set/004-answers-request.txt',
  touch_settings_sync_1_list_1: 'reads/20261106T1412Z-touch-sync-set/006-request-list-answer.txt',
  touch_settings_sync_1_list_2: 'reads/20261106T1412Z-touch-sync-set/008-request-list-answer.txt',
  touch_settings_sync_1_list_3: 'reads/20261106T1412Z-touch-sync-set/009-request-list-answer.txt',
  touch_settings_sync_1_list_4: 'reads/20261106T1412Z-touch-sync-set/011-request-list-answer.txt',
  touch_settings_sync_1_list_5: 'reads/20261106T1412Z-touch-sync-set/013-request-list-answer.txt',
  touch_settings_sync_1_list_6: 'reads/20261106T1412Z-touch-sync-set/015-request-list-answer.txt',
  touch_settings_sync_1_list_7: 'reads/20261106T1412Z-touch-sync-set/016-request-list-answer.txt',
  touch_settings_sync_1_list_8: 'reads/20261106T1412Z-touch-sync-set/018-request-list-answer.txt',
  touch_settings_sync_1_answers_1: 'reads/20261106T1412Z-touch-sync-set/007-answers-request.txt',
  touch_settings_sync_1_answers_3: 'reads/20261106T1412Z-touch-sync-set/010-answers-request.txt',
  touch_settings_sync_1_answers_4: 'reads/20261106T1412Z-touch-sync-set/012-answers-request.txt',
  touch_settings_sync_1_answers_5: 'reads/20261106T1412Z-touch-sync-set/014-answers-request.txt',
  touch_settings_sync_1_answers_7: 'reads/20261106T1412Z-touch-sync-set/017-answers-request.txt',
  touch_settings_sync_1_answers_8: 'reads/20261106T1412Z-touch-sync-set/019-answers-request.txt',
  touch_settings_sync_1_reply_1: 'reads/20261106T1412Z-touch-sync-set/007-answers-answer.txt',
  touch_settings_sync_2_outcome: 'reads/20261106T1415Z-touch-sync-set/outcome.json',
  touch_settings_sync_2_handover_list: 'reads/20261106T1415Z-touch-sync-set/003-request-list-answer.txt',
  touch_settings_sync_2_handover_answers: 'reads/20261106T1415Z-touch-sync-set/004-answers-request.txt',
  touch_settings_sync_2_list_1: 'reads/20261106T1415Z-touch-sync-set/006-request-list-answer.txt',
  touch_settings_sync_2_list_2: 'reads/20261106T1415Z-touch-sync-set/008-request-list-answer.txt',
  touch_settings_sync_2_list_3: 'reads/20261106T1415Z-touch-sync-set/009-request-list-answer.txt',
  touch_settings_sync_2_list_4: 'reads/20261106T1415Z-touch-sync-set/011-request-list-answer.txt',
  touch_settings_sync_2_list_5: 'reads/20261106T1415Z-touch-sync-set/013-request-list-answer.txt',
  touch_settings_sync_2_list_6: 'reads/20261106T1415Z-touch-sync-set/015-request-list-answer.txt',
  touch_settings_sync_2_list_7: 'reads/20261106T1415Z-touch-sync-set/016-request-list-answer.txt',
  touch_settings_sync_2_list_8: 'reads/20261106T1415Z-touch-sync-set/018-request-list-answer.txt',
  touch_settings_sync_2_answers_1: 'reads/20261106T1415Z-touch-sync-set/007-answers-request.txt',
  touch_settings_sync_2_answers_3: 'reads/20261106T1415Z-touch-sync-set/010-answers-request.txt',
  touch_settings_sync_2_answers_4: 'reads/20261106T1415Z-touch-sync-set/012-answers-request.txt',
  touch_settings_sync_2_answers_5: 'reads/20261106T1415Z-touch-sync-set/014-answers-request.txt',
  touch_settings_sync_2_answers_7: 'reads/20261106T1415Z-touch-sync-set/017-answers-request.txt',
  touch_settings_sync_2_answers_8: 'reads/20261106T1415Z-touch-sync-set/019-answers-request.txt',
  touch_settings_sync_2_reply_1: 'reads/20261106T1415Z-touch-sync-set/007-answers-answer.txt',
  touch_settings_unchanged_outcome: 'reads/20261106T1418Z-touch-sync-unchanged/outcome.json',
  touch_settings_unchanged_handover_list: 'reads/20261106T1418Z-touch-sync-unchanged/003-request-list-answer.txt',
  touch_settings_unchanged_handover_answers: 'reads/20261106T1418Z-touch-sync-unchanged/004-answers-request.txt',
  touch_settings_unchanged_list_1: 'reads/20261106T1418Z-touch-sync-unchanged/006-request-list-answer.txt',
  touch_settings_unchanged_list_2: 'reads/20261106T1418Z-touch-sync-unchanged/008-request-list-answer.txt',
  touch_settings_unchanged_list_3: 'reads/20261106T1418Z-touch-sync-unchanged/009-request-list-answer.txt',
  touch_settings_unchanged_list_4: 'reads/20261106T1418Z-touch-sync-unchanged/011-request-list-answer.txt',
  touch_settings_unchanged_list_5: 'reads/20261106T1418Z-touch-sync-unchanged/013-request-list-answer.txt',
  touch_settings_unchanged_list_6: 'reads/20261106T1418Z-touch-sync-unchanged/015-request-list-answer.txt',
  touch_settings_unchanged_list_7: 'reads/20261106T1418Z-touch-sync-unchanged/016-request-list-answer.txt',
  touch_settings_unchanged_list_8: 'reads/20261106T1418Z-touch-sync-unchanged/018-request-list-answer.txt',
  touch_settings_unchanged_answers_1: 'reads/20261106T1418Z-touch-sync-unchanged/007-answers-request.txt',
  touch_settings_unchanged_answers_3: 'reads/20261106T1418Z-touch-sync-unchanged/010-answers-request.txt',
  touch_settings_unchanged_answers_4: 'reads/20261106T1418Z-touch-sync-unchanged/012-answers-request.txt',
  touch_settings_unchanged_answers_5: 'reads/20261106T1418Z-touch-sync-unchanged/014-answers-request.txt',
  touch_settings_unchanged_answers_7: 'reads/20261106T1418Z-touch-sync-unchanged/017-answers-request.txt',
  touch_settings_unchanged_answers_8: 'reads/20261106T1418Z-touch-sync-unchanged/019-answers-request.txt',
  // The first removal: Listen to Music and the Denon AV Receiver taken out of the set the bench
  // Touch held and the set that puts both back; the config hash read before the first try, twice after it, after the
  // committed removal and after the put back; the first try, which stopped on a USB read timeout while the answers to
  // its first request list were being written, with what it kept; the two committed syncs with the reply to their kept
  // write; the closing `--unchanged` run; the bench run and the monitor log. Read by
  // `packages/bench/test/touch85-runs.test.ts`, the sets also by `packages/remote/test-archive/touch/touch-removal-set.test.ts` and
  // `packages/bench/test/touch85.test.ts`. Every committed run of these handed out eight request lists, numbered as the settings'.
  touch_removal_set: 'work/touch-firmware/sets/8.5-removal/set.json',
  touch_removal_set_back: 'work/touch-firmware/sets/8.5-removal-back/set.json',
  touch_removal_confighash_before: 'reads/20261106T1452Z-touch-confighash/answer.txt',
  touch_removal_confighash_stopped_1: 'reads/20261106T1454Z-touch-confighash/answer.txt',
  touch_removal_confighash_stopped_2: 'reads/20261106T1455Z-touch-confighash/answer.txt',
  touch_removal_confighash_after: 'reads/20261106T1456Z-touch-confighash/answer.txt',
  touch_removal_confighash_back: 'reads/20261106T1501Z-touch-confighash/answer.txt',
  touch_removal_stopped_outcome: 'reads/20261106T1453Z-touch-sync-set/outcome.json',
  touch_removal_stopped_log: 'reads/20261106T1453Z-touch-sync-set/log.txt',
  touch_removal_stopped_handover_list: 'reads/20261106T1453Z-touch-sync-set/003-request-list-answer.txt',
  touch_removal_stopped_handover_answers: 'reads/20261106T1453Z-touch-sync-set/004-answers-request.txt',
  touch_removal_stopped_sync_answer: 'reads/20261106T1453Z-touch-sync-set/005-sync-answer.txt',
  touch_removal_stopped_list_1: 'reads/20261106T1453Z-touch-sync-set/006-request-list-answer.txt',
  touch_removal_stopped_answers_1: 'reads/20261106T1453Z-touch-sync-set/007-answers-request.txt',
  touch_removal_sync_1_outcome: 'reads/20261106T1456Z-touch-sync-set/outcome.json',
  touch_removal_sync_1_handover_list: 'reads/20261106T1456Z-touch-sync-set/003-request-list-answer.txt',
  touch_removal_sync_1_handover_answers: 'reads/20261106T1456Z-touch-sync-set/004-answers-request.txt',
  touch_removal_sync_1_list_1: 'reads/20261106T1456Z-touch-sync-set/006-request-list-answer.txt',
  touch_removal_sync_1_list_2: 'reads/20261106T1456Z-touch-sync-set/008-request-list-answer.txt',
  touch_removal_sync_1_list_3: 'reads/20261106T1456Z-touch-sync-set/009-request-list-answer.txt',
  touch_removal_sync_1_list_4: 'reads/20261106T1456Z-touch-sync-set/011-request-list-answer.txt',
  touch_removal_sync_1_list_5: 'reads/20261106T1456Z-touch-sync-set/013-request-list-answer.txt',
  touch_removal_sync_1_list_6: 'reads/20261106T1456Z-touch-sync-set/015-request-list-answer.txt',
  touch_removal_sync_1_list_7: 'reads/20261106T1456Z-touch-sync-set/016-request-list-answer.txt',
  touch_removal_sync_1_list_8: 'reads/20261106T1456Z-touch-sync-set/018-request-list-answer.txt',
  touch_removal_sync_1_answers_1: 'reads/20261106T1456Z-touch-sync-set/007-answers-request.txt',
  touch_removal_sync_1_answers_3: 'reads/20261106T1456Z-touch-sync-set/010-answers-request.txt',
  touch_removal_sync_1_answers_4: 'reads/20261106T1456Z-touch-sync-set/012-answers-request.txt',
  touch_removal_sync_1_answers_5: 'reads/20261106T1456Z-touch-sync-set/014-answers-request.txt',
  touch_removal_sync_1_answers_7: 'reads/20261106T1456Z-touch-sync-set/017-answers-request.txt',
  touch_removal_sync_1_answers_8: 'reads/20261106T1456Z-touch-sync-set/019-answers-request.txt',
  touch_removal_sync_1_reply_1: 'reads/20261106T1456Z-touch-sync-set/007-answers-answer.txt',
  touch_removal_sync_2_outcome: 'reads/20261106T1501Z-touch-sync-set/outcome.json',
  touch_removal_sync_2_handover_list: 'reads/20261106T1501Z-touch-sync-set/003-request-list-answer.txt',
  touch_removal_sync_2_handover_answers: 'reads/20261106T1501Z-touch-sync-set/004-answers-request.txt',
  touch_removal_sync_2_list_1: 'reads/20261106T1501Z-touch-sync-set/006-request-list-answer.txt',
  touch_removal_sync_2_list_2: 'reads/20261106T1501Z-touch-sync-set/008-request-list-answer.txt',
  touch_removal_sync_2_list_3: 'reads/20261106T1501Z-touch-sync-set/009-request-list-answer.txt',
  touch_removal_sync_2_list_4: 'reads/20261106T1501Z-touch-sync-set/011-request-list-answer.txt',
  touch_removal_sync_2_list_5: 'reads/20261106T1501Z-touch-sync-set/013-request-list-answer.txt',
  touch_removal_sync_2_list_6: 'reads/20261106T1501Z-touch-sync-set/015-request-list-answer.txt',
  touch_removal_sync_2_list_7: 'reads/20261106T1501Z-touch-sync-set/016-request-list-answer.txt',
  touch_removal_sync_2_list_8: 'reads/20261106T1501Z-touch-sync-set/018-request-list-answer.txt',
  touch_removal_sync_2_answers_1: 'reads/20261106T1501Z-touch-sync-set/007-answers-request.txt',
  touch_removal_sync_2_answers_3: 'reads/20261106T1501Z-touch-sync-set/010-answers-request.txt',
  touch_removal_sync_2_answers_4: 'reads/20261106T1501Z-touch-sync-set/012-answers-request.txt',
  touch_removal_sync_2_answers_5: 'reads/20261106T1501Z-touch-sync-set/014-answers-request.txt',
  touch_removal_sync_2_answers_7: 'reads/20261106T1501Z-touch-sync-set/017-answers-request.txt',
  touch_removal_sync_2_answers_8: 'reads/20261106T1501Z-touch-sync-set/019-answers-request.txt',
  touch_removal_sync_2_reply_1: 'reads/20261106T1501Z-touch-sync-set/007-answers-answer.txt',
  touch_removal_unchanged_outcome: 'reads/20261106T1503Z-touch-sync-unchanged/outcome.json',
  touch_removal_unchanged_handover_list: 'reads/20261106T1503Z-touch-sync-unchanged/003-request-list-answer.txt',
  touch_removal_unchanged_handover_answers: 'reads/20261106T1503Z-touch-sync-unchanged/004-answers-request.txt',
  touch_removal_unchanged_list_1: 'reads/20261106T1503Z-touch-sync-unchanged/006-request-list-answer.txt',
  touch_removal_unchanged_list_2: 'reads/20261106T1503Z-touch-sync-unchanged/008-request-list-answer.txt',
  touch_removal_unchanged_list_3: 'reads/20261106T1503Z-touch-sync-unchanged/009-request-list-answer.txt',
  touch_removal_unchanged_list_4: 'reads/20261106T1503Z-touch-sync-unchanged/011-request-list-answer.txt',
  touch_removal_unchanged_list_5: 'reads/20261106T1503Z-touch-sync-unchanged/013-request-list-answer.txt',
  touch_removal_unchanged_list_6: 'reads/20261106T1503Z-touch-sync-unchanged/015-request-list-answer.txt',
  touch_removal_unchanged_list_7: 'reads/20261106T1503Z-touch-sync-unchanged/016-request-list-answer.txt',
  touch_removal_unchanged_list_8: 'reads/20261106T1503Z-touch-sync-unchanged/018-request-list-answer.txt',
  touch_removal_unchanged_answers_1: 'reads/20261106T1503Z-touch-sync-unchanged/007-answers-request.txt',
  touch_removal_unchanged_answers_3: 'reads/20261106T1503Z-touch-sync-unchanged/010-answers-request.txt',
  touch_removal_unchanged_answers_4: 'reads/20261106T1503Z-touch-sync-unchanged/012-answers-request.txt',
  touch_removal_unchanged_answers_5: 'reads/20261106T1503Z-touch-sync-unchanged/014-answers-request.txt',
  touch_removal_unchanged_answers_7: 'reads/20261106T1503Z-touch-sync-unchanged/017-answers-request.txt',
  touch_removal_unchanged_answers_8: 'reads/20261106T1503Z-touch-sync-unchanged/019-answers-request.txt',
  touch_8_5_run: 'bench/records/20261106T145719Z-ir-test-harmony-touch-8-5-listen-to-music-and-the-denon-av-receiver-taken-out.json',
  touch_8_5_monitor: 'bench/records/20261106T1444Z-ir-monitor.jsonl',
  // The whole test setup composed onto the recorded set: every device and activity of the set the bench Touch held composed
  // by us from a description, and the set that puts the remote's own back; the config hash read before the setup,
  // after it and after the put back; the two committed syncs with the reply to their kept write; the closing
  // `--unchanged` run; the ten full bench tests, `touch-7-1-*.json`, run on the setup, the last attempt of each, and the three attempts that
  // were started again and are superseded by the next attempt of the same test; and the monitor log. Read by
  // `packages/bench/test/touch86-runs.test.ts`, the sets also by `packages/remote/test-archive/touch/touch-setup-set.test.ts` and
  // `packages/bench/test/touch86.test.ts`. Every committed run of these handed out eight request lists, numbered as the removal's.
  touch_setup_set: 'work/touch-firmware/sets/8.6-setup/set.json',
  touch_setup_set_back: 'work/touch-firmware/sets/8.6-setup-back/set.json',
  touch_setup_confighash_before: 'reads/20261107T0904Z-touch-confighash/answer.txt',
  touch_setup_confighash_after: 'reads/20261107T0905Z-touch-confighash/answer.txt',
  touch_setup_confighash_back: 'reads/20261107T0933Z-touch-confighash/answer.txt',
  touch_setup_sync_1_outcome: 'reads/20261107T0904Z-touch-sync-set/outcome.json',
  touch_setup_sync_1_handover_list: 'reads/20261107T0904Z-touch-sync-set/003-request-list-answer.txt',
  touch_setup_sync_1_handover_answers: 'reads/20261107T0904Z-touch-sync-set/004-answers-request.txt',
  touch_setup_sync_1_list_1: 'reads/20261107T0904Z-touch-sync-set/006-request-list-answer.txt',
  touch_setup_sync_1_list_2: 'reads/20261107T0904Z-touch-sync-set/008-request-list-answer.txt',
  touch_setup_sync_1_list_3: 'reads/20261107T0904Z-touch-sync-set/009-request-list-answer.txt',
  touch_setup_sync_1_list_4: 'reads/20261107T0904Z-touch-sync-set/011-request-list-answer.txt',
  touch_setup_sync_1_list_5: 'reads/20261107T0904Z-touch-sync-set/013-request-list-answer.txt',
  touch_setup_sync_1_list_6: 'reads/20261107T0904Z-touch-sync-set/015-request-list-answer.txt',
  touch_setup_sync_1_list_7: 'reads/20261107T0904Z-touch-sync-set/016-request-list-answer.txt',
  touch_setup_sync_1_list_8: 'reads/20261107T0904Z-touch-sync-set/018-request-list-answer.txt',
  touch_setup_sync_1_answers_1: 'reads/20261107T0904Z-touch-sync-set/007-answers-request.txt',
  touch_setup_sync_1_answers_3: 'reads/20261107T0904Z-touch-sync-set/010-answers-request.txt',
  touch_setup_sync_1_answers_4: 'reads/20261107T0904Z-touch-sync-set/012-answers-request.txt',
  touch_setup_sync_1_answers_5: 'reads/20261107T0904Z-touch-sync-set/014-answers-request.txt',
  touch_setup_sync_1_answers_7: 'reads/20261107T0904Z-touch-sync-set/017-answers-request.txt',
  touch_setup_sync_1_answers_8: 'reads/20261107T0904Z-touch-sync-set/019-answers-request.txt',
  touch_setup_sync_1_reply_1: 'reads/20261107T0904Z-touch-sync-set/007-answers-answer.txt',
  touch_setup_sync_2_outcome: 'reads/20261107T0932Z-touch-sync-set/outcome.json',
  touch_setup_sync_2_handover_list: 'reads/20261107T0932Z-touch-sync-set/003-request-list-answer.txt',
  touch_setup_sync_2_handover_answers: 'reads/20261107T0932Z-touch-sync-set/004-answers-request.txt',
  touch_setup_sync_2_list_1: 'reads/20261107T0932Z-touch-sync-set/006-request-list-answer.txt',
  touch_setup_sync_2_list_2: 'reads/20261107T0932Z-touch-sync-set/008-request-list-answer.txt',
  touch_setup_sync_2_list_3: 'reads/20261107T0932Z-touch-sync-set/009-request-list-answer.txt',
  touch_setup_sync_2_list_4: 'reads/20261107T0932Z-touch-sync-set/011-request-list-answer.txt',
  touch_setup_sync_2_list_5: 'reads/20261107T0932Z-touch-sync-set/013-request-list-answer.txt',
  touch_setup_sync_2_list_6: 'reads/20261107T0932Z-touch-sync-set/015-request-list-answer.txt',
  touch_setup_sync_2_list_7: 'reads/20261107T0932Z-touch-sync-set/016-request-list-answer.txt',
  touch_setup_sync_2_list_8: 'reads/20261107T0932Z-touch-sync-set/018-request-list-answer.txt',
  touch_setup_sync_2_answers_1: 'reads/20261107T0932Z-touch-sync-set/007-answers-request.txt',
  touch_setup_sync_2_answers_3: 'reads/20261107T0932Z-touch-sync-set/010-answers-request.txt',
  touch_setup_sync_2_answers_4: 'reads/20261107T0932Z-touch-sync-set/012-answers-request.txt',
  touch_setup_sync_2_answers_5: 'reads/20261107T0932Z-touch-sync-set/014-answers-request.txt',
  touch_setup_sync_2_answers_7: 'reads/20261107T0932Z-touch-sync-set/017-answers-request.txt',
  touch_setup_sync_2_answers_8: 'reads/20261107T0932Z-touch-sync-set/019-answers-request.txt',
  touch_setup_sync_2_reply_1: 'reads/20261107T0932Z-touch-sync-set/007-answers-answer.txt',
  touch_setup_unchanged_outcome: 'reads/20261107T0934Z-touch-sync-unchanged/outcome.json',
  touch_setup_unchanged_handover_list: 'reads/20261107T0934Z-touch-sync-unchanged/003-request-list-answer.txt',
  touch_setup_unchanged_handover_answers: 'reads/20261107T0934Z-touch-sync-unchanged/004-answers-request.txt',
  touch_setup_unchanged_list_1: 'reads/20261107T0934Z-touch-sync-unchanged/006-request-list-answer.txt',
  touch_setup_unchanged_list_2: 'reads/20261107T0934Z-touch-sync-unchanged/008-request-list-answer.txt',
  touch_setup_unchanged_list_3: 'reads/20261107T0934Z-touch-sync-unchanged/009-request-list-answer.txt',
  touch_setup_unchanged_list_4: 'reads/20261107T0934Z-touch-sync-unchanged/011-request-list-answer.txt',
  touch_setup_unchanged_list_5: 'reads/20261107T0934Z-touch-sync-unchanged/013-request-list-answer.txt',
  touch_setup_unchanged_list_6: 'reads/20261107T0934Z-touch-sync-unchanged/015-request-list-answer.txt',
  touch_setup_unchanged_list_7: 'reads/20261107T0934Z-touch-sync-unchanged/016-request-list-answer.txt',
  touch_setup_unchanged_list_8: 'reads/20261107T0934Z-touch-sync-unchanged/018-request-list-answer.txt',
  touch_setup_unchanged_answers_1: 'reads/20261107T0934Z-touch-sync-unchanged/007-answers-request.txt',
  touch_setup_unchanged_answers_3: 'reads/20261107T0934Z-touch-sync-unchanged/010-answers-request.txt',
  touch_setup_unchanged_answers_4: 'reads/20261107T0934Z-touch-sync-unchanged/012-answers-request.txt',
  touch_setup_unchanged_answers_5: 'reads/20261107T0934Z-touch-sync-unchanged/014-answers-request.txt',
  touch_setup_unchanged_answers_7: 'reads/20261107T0934Z-touch-sync-unchanged/017-answers-request.txt',
  touch_setup_unchanged_answers_8: 'reads/20261107T0934Z-touch-sync-unchanged/019-answers-request.txt',
  touch_8_6_starts: 'bench/records/20261107T091013Z-ir-test-harmony-touch-7-1-every-activity-started-from-off-and-off.json',
  touch_8_6_switches: 'bench/records/20261107T091226Z-ir-test-harmony-touch-7-1-switching-between-activities.json',
  touch_8_6_favourites: 'bench/records/20261107T091458Z-ir-test-harmony-touch-7-1-the-favourite-channels-and-their-logos.json',
  touch_8_6_watch_tv_keys: 'bench/records/20261107T091550Z-ir-test-harmony-touch-7-1-the-keys-in-watch-tv.json',
  touch_8_6_blu_ray_keys: 'bench/records/20261107T091724Z-ir-test-harmony-touch-7-1-the-keys-in-watch-a-blu-ray.json',
  touch_8_6_music_keys: 'bench/records/20261107T091930Z-ir-test-harmony-touch-7-1-the-keys-in-listen-to-music.json',
  touch_8_6_switch_box_keys: 'bench/records/20261107T092039Z-ir-test-harmony-touch-7-1-the-keys-in-switch-box.json',
  touch_8_6_game_keys: 'bench/records/20261107T092211Z-ir-test-harmony-touch-7-1-the-keys-in-play-a-game.json',
  touch_8_6_device_mode_1: 'bench/records/20261107T092336Z-ir-test-harmony-touch-7-1-device-mode-1-of-2-lg-tv-denon-av-receiver-blu-ray.json',
  touch_8_6_device_mode_2: 'bench/records/20261107T092705Z-ir-test-harmony-touch-7-1-device-mode-2-of-2-plex-kpn-xbox.json',
  touch_8_6_favourites_superseded: 'bench/records/20261107T091413Z-ir-test-harmony-touch-7-1-the-favourite-channels-and-their-logos.json',
  touch_8_6_music_keys_superseded_1: 'bench/records/20261107T091912Z-ir-test-harmony-touch-7-1-the-keys-in-listen-to-music.json',
  touch_8_6_music_keys_superseded_2: 'bench/records/20261107T091922Z-ir-test-harmony-touch-7-1-the-keys-in-listen-to-music.json',
  touch_8_6_monitor: 'bench/records/20261107T0904Z-ir-monitor.jsonl',
  // The whole test setup built from nothing: every document built from `packages/remote/setups/touch-test.json`,
  // the archive of the catalogue and our rhythm table, with no Logitech document as input; the set that puts back what
  // the bench Touch holds, the composed setup's put back; and the description of the account the set takes Context's seven fields, the
  // favourites address and the six addresses from, which holds the household's values and is never printed. Read by
  // `packages/remote/test/touch/touch-nothing-set.test.ts` and `packages/bench/test/touch91.test.ts`.
  touch_nothing_set: 'work/touch-firmware/sets/9.1-nothing/set.json',
  touch_nothing_set_back: 'work/touch-firmware/sets/9.1-nothing-back/set.json',
  touch_nothing_account: 'work/touch-firmware/descriptions/9.1-account.json',
  // The empty configuration: no device and no activity, built from what the bench Touch held,
  // and its put back, the six with the three favourites documents and eight logos the empty set's commit was read to
  // drop; the config hash read before, after the empty set, after the person restarted the remote, and after the put
  // back; the two committed syncs, the empty one of four request lists, the put back of eight, with the reply to their
  // kept write and to the put back's two chunk write of the line up; the closing `--unchanged` run; the person's
  // photograph of the favourites page on the empty set, a photo of the remote that a test may name and no document
  // embeds; and the monitor log. Read by `packages/bench/test/touch92-runs.test.ts`, the sets also by
  // `packages/remote/test-archive/touch/touch-empty-set.test.ts`.
  touch_empty_set: 'work/touch-firmware/sets/9.2-empty/set.json',
  touch_empty_set_back: 'work/touch-firmware/sets/9.2-empty-back/set.json',
  touch_empty_confighash_before: 'reads/20261107T1124Z-touch-confighash/answer.txt',
  touch_empty_confighash_after: 'reads/20261107T1125Z-touch-confighash/answer.txt',
  touch_empty_confighash_restarted: 'reads/20261107T1135Z-touch-confighash/answer.txt',
  touch_empty_confighash_back: 'reads/20261107T1136Z-touch-confighash/answer.txt',
  touch_empty_sync_1_outcome: 'reads/20261107T1125Z-touch-sync-set/outcome.json',
  touch_empty_sync_1_handover_list: 'reads/20261107T1125Z-touch-sync-set/003-request-list-answer.txt',
  touch_empty_sync_1_handover_answers: 'reads/20261107T1125Z-touch-sync-set/004-answers-request.txt',
  touch_empty_sync_1_list_1: 'reads/20261107T1125Z-touch-sync-set/006-request-list-answer.txt',
  touch_empty_sync_1_list_2: 'reads/20261107T1125Z-touch-sync-set/008-request-list-answer.txt',
  touch_empty_sync_1_list_3: 'reads/20261107T1125Z-touch-sync-set/009-request-list-answer.txt',
  touch_empty_sync_1_list_4: 'reads/20261107T1125Z-touch-sync-set/011-request-list-answer.txt',
  touch_empty_sync_1_answers_1: 'reads/20261107T1125Z-touch-sync-set/007-answers-request.txt',
  touch_empty_sync_1_answers_3: 'reads/20261107T1125Z-touch-sync-set/010-answers-request.txt',
  touch_empty_sync_1_answers_4: 'reads/20261107T1125Z-touch-sync-set/012-answers-request.txt',
  touch_empty_sync_1_reply_1: 'reads/20261107T1125Z-touch-sync-set/007-answers-answer.txt',
  touch_empty_sync_2_outcome: 'reads/20261107T1135Z-touch-sync-set/outcome.json',
  touch_empty_sync_2_handover_list: 'reads/20261107T1135Z-touch-sync-set/003-request-list-answer.txt',
  touch_empty_sync_2_handover_answers: 'reads/20261107T1135Z-touch-sync-set/004-answers-request.txt',
  touch_empty_sync_2_list_1: 'reads/20261107T1135Z-touch-sync-set/006-request-list-answer.txt',
  touch_empty_sync_2_list_2: 'reads/20261107T1135Z-touch-sync-set/008-request-list-answer.txt',
  touch_empty_sync_2_list_3: 'reads/20261107T1135Z-touch-sync-set/009-request-list-answer.txt',
  touch_empty_sync_2_list_4: 'reads/20261107T1135Z-touch-sync-set/011-request-list-answer.txt',
  touch_empty_sync_2_list_5: 'reads/20261107T1135Z-touch-sync-set/013-request-list-answer.txt',
  touch_empty_sync_2_list_6: 'reads/20261107T1135Z-touch-sync-set/015-request-list-answer.txt',
  touch_empty_sync_2_list_7: 'reads/20261107T1135Z-touch-sync-set/016-request-list-answer.txt',
  touch_empty_sync_2_list_8: 'reads/20261107T1135Z-touch-sync-set/018-request-list-answer.txt',
  touch_empty_sync_2_answers_1: 'reads/20261107T1135Z-touch-sync-set/007-answers-request.txt',
  touch_empty_sync_2_answers_3: 'reads/20261107T1135Z-touch-sync-set/010-answers-request.txt',
  touch_empty_sync_2_answers_4: 'reads/20261107T1135Z-touch-sync-set/012-answers-request.txt',
  touch_empty_sync_2_answers_5: 'reads/20261107T1135Z-touch-sync-set/014-answers-request.txt',
  touch_empty_sync_2_answers_7: 'reads/20261107T1135Z-touch-sync-set/017-answers-request.txt',
  touch_empty_sync_2_answers_8: 'reads/20261107T1135Z-touch-sync-set/019-answers-request.txt',
  touch_empty_sync_2_reply_1: 'reads/20261107T1135Z-touch-sync-set/007-answers-answer.txt',
  touch_empty_sync_2_reply_5: 'reads/20261107T1135Z-touch-sync-set/014-answers-answer.txt',
  touch_empty_unchanged_outcome: 'reads/20261107T1138Z-touch-sync-unchanged/outcome.json',
  touch_empty_unchanged_handover_list: 'reads/20261107T1138Z-touch-sync-unchanged/003-request-list-answer.txt',
  touch_empty_unchanged_handover_answers: 'reads/20261107T1138Z-touch-sync-unchanged/004-answers-request.txt',
  touch_empty_unchanged_list_1: 'reads/20261107T1138Z-touch-sync-unchanged/006-request-list-answer.txt',
  touch_empty_unchanged_list_2: 'reads/20261107T1138Z-touch-sync-unchanged/008-request-list-answer.txt',
  touch_empty_unchanged_list_3: 'reads/20261107T1138Z-touch-sync-unchanged/009-request-list-answer.txt',
  touch_empty_unchanged_list_4: 'reads/20261107T1138Z-touch-sync-unchanged/011-request-list-answer.txt',
  touch_empty_unchanged_list_5: 'reads/20261107T1138Z-touch-sync-unchanged/013-request-list-answer.txt',
  touch_empty_unchanged_list_6: 'reads/20261107T1138Z-touch-sync-unchanged/015-request-list-answer.txt',
  touch_empty_unchanged_list_7: 'reads/20261107T1138Z-touch-sync-unchanged/016-request-list-answer.txt',
  touch_empty_unchanged_list_8: 'reads/20261107T1138Z-touch-sync-unchanged/018-request-list-answer.txt',
  touch_empty_unchanged_answers_1: 'reads/20261107T1138Z-touch-sync-unchanged/007-answers-request.txt',
  touch_empty_unchanged_answers_3: 'reads/20261107T1138Z-touch-sync-unchanged/010-answers-request.txt',
  touch_empty_unchanged_answers_4: 'reads/20261107T1138Z-touch-sync-unchanged/012-answers-request.txt',
  touch_empty_unchanged_answers_5: 'reads/20261107T1138Z-touch-sync-unchanged/014-answers-request.txt',
  touch_empty_unchanged_answers_7: 'reads/20261107T1138Z-touch-sync-unchanged/017-answers-request.txt',
  touch_empty_unchanged_answers_8: 'reads/20261107T1138Z-touch-sync-unchanged/019-answers-request.txt',
  touch_9_2_favourites_photo: 'bench/records/20261107T1130Z-touch-9.2-empty-favourites-photo.png',
  touch_9_2_monitor: 'bench/records/20261107T1124Z-ir-monitor.jsonl',
  // The set built from nothing delivered to the bench Touch: the config hash read before, after
  // `9.1-nothing` and after its put back; the two committed syncs of eight request lists each, with the reply to their
  // kept write and, for the forward run, to the write of our background and its twin; the closing `--unchanged` run; the
  // one full bench test run on it, the first of the ten, with its two attempts started again; the monitor log; and the person's two
  // photographs, the activity list and the "Powering off" screen, photos of the remote that a test may name and no
  // document embeds. Read by `packages/bench/test/touch94-runs.test.ts`.
  touch_nothing_confighash_before: 'reads/20261107T1316Z-touch-confighash/answer.txt',
  touch_nothing_confighash_after: 'reads/20261107T1317Z-touch-confighash/answer.txt',
  touch_nothing_confighash_back: 'reads/20261107T1333Z-touch-confighash/answer.txt',
  touch_nothing_sync_1_outcome: 'reads/20261107T1317Z-touch-sync-set/outcome.json',
  touch_nothing_sync_1_handover_list: 'reads/20261107T1317Z-touch-sync-set/003-request-list-answer.txt',
  touch_nothing_sync_1_handover_answers: 'reads/20261107T1317Z-touch-sync-set/004-answers-request.txt',
  touch_nothing_sync_1_list_1: 'reads/20261107T1317Z-touch-sync-set/006-request-list-answer.txt',
  touch_nothing_sync_1_list_2: 'reads/20261107T1317Z-touch-sync-set/008-request-list-answer.txt',
  touch_nothing_sync_1_list_3: 'reads/20261107T1317Z-touch-sync-set/009-request-list-answer.txt',
  touch_nothing_sync_1_list_4: 'reads/20261107T1317Z-touch-sync-set/011-request-list-answer.txt',
  touch_nothing_sync_1_list_5: 'reads/20261107T1317Z-touch-sync-set/013-request-list-answer.txt',
  touch_nothing_sync_1_list_6: 'reads/20261107T1317Z-touch-sync-set/015-request-list-answer.txt',
  touch_nothing_sync_1_list_7: 'reads/20261107T1317Z-touch-sync-set/016-request-list-answer.txt',
  touch_nothing_sync_1_list_8: 'reads/20261107T1317Z-touch-sync-set/018-request-list-answer.txt',
  touch_nothing_sync_1_answers_1: 'reads/20261107T1317Z-touch-sync-set/007-answers-request.txt',
  touch_nothing_sync_1_answers_3: 'reads/20261107T1317Z-touch-sync-set/010-answers-request.txt',
  touch_nothing_sync_1_answers_4: 'reads/20261107T1317Z-touch-sync-set/012-answers-request.txt',
  touch_nothing_sync_1_answers_5: 'reads/20261107T1317Z-touch-sync-set/014-answers-request.txt',
  touch_nothing_sync_1_answers_7: 'reads/20261107T1317Z-touch-sync-set/017-answers-request.txt',
  touch_nothing_sync_1_answers_8: 'reads/20261107T1317Z-touch-sync-set/019-answers-request.txt',
  touch_nothing_sync_1_reply_1: 'reads/20261107T1317Z-touch-sync-set/007-answers-answer.txt',
  touch_nothing_sync_1_reply_7: 'reads/20261107T1317Z-touch-sync-set/017-answers-answer.txt',
  touch_nothing_sync_2_outcome: 'reads/20261107T1332Z-touch-sync-set/outcome.json',
  touch_nothing_sync_2_handover_list: 'reads/20261107T1332Z-touch-sync-set/003-request-list-answer.txt',
  touch_nothing_sync_2_handover_answers: 'reads/20261107T1332Z-touch-sync-set/004-answers-request.txt',
  touch_nothing_sync_2_list_1: 'reads/20261107T1332Z-touch-sync-set/006-request-list-answer.txt',
  touch_nothing_sync_2_list_2: 'reads/20261107T1332Z-touch-sync-set/008-request-list-answer.txt',
  touch_nothing_sync_2_list_3: 'reads/20261107T1332Z-touch-sync-set/009-request-list-answer.txt',
  touch_nothing_sync_2_list_4: 'reads/20261107T1332Z-touch-sync-set/011-request-list-answer.txt',
  touch_nothing_sync_2_list_5: 'reads/20261107T1332Z-touch-sync-set/013-request-list-answer.txt',
  touch_nothing_sync_2_list_6: 'reads/20261107T1332Z-touch-sync-set/015-request-list-answer.txt',
  touch_nothing_sync_2_list_7: 'reads/20261107T1332Z-touch-sync-set/016-request-list-answer.txt',
  touch_nothing_sync_2_list_8: 'reads/20261107T1332Z-touch-sync-set/018-request-list-answer.txt',
  touch_nothing_sync_2_answers_1: 'reads/20261107T1332Z-touch-sync-set/007-answers-request.txt',
  touch_nothing_sync_2_answers_3: 'reads/20261107T1332Z-touch-sync-set/010-answers-request.txt',
  touch_nothing_sync_2_answers_4: 'reads/20261107T1332Z-touch-sync-set/012-answers-request.txt',
  touch_nothing_sync_2_answers_5: 'reads/20261107T1332Z-touch-sync-set/014-answers-request.txt',
  touch_nothing_sync_2_answers_7: 'reads/20261107T1332Z-touch-sync-set/017-answers-request.txt',
  touch_nothing_sync_2_answers_8: 'reads/20261107T1332Z-touch-sync-set/019-answers-request.txt',
  touch_nothing_sync_2_reply_1: 'reads/20261107T1332Z-touch-sync-set/007-answers-answer.txt',
  touch_nothing_unchanged_outcome: 'reads/20261107T1336Z-touch-sync-unchanged/outcome.json',
  touch_nothing_unchanged_handover_list: 'reads/20261107T1336Z-touch-sync-unchanged/003-request-list-answer.txt',
  touch_nothing_unchanged_handover_answers: 'reads/20261107T1336Z-touch-sync-unchanged/004-answers-request.txt',
  touch_nothing_unchanged_list_1: 'reads/20261107T1336Z-touch-sync-unchanged/006-request-list-answer.txt',
  touch_nothing_unchanged_list_2: 'reads/20261107T1336Z-touch-sync-unchanged/008-request-list-answer.txt',
  touch_nothing_unchanged_list_3: 'reads/20261107T1336Z-touch-sync-unchanged/009-request-list-answer.txt',
  touch_nothing_unchanged_list_4: 'reads/20261107T1336Z-touch-sync-unchanged/011-request-list-answer.txt',
  touch_nothing_unchanged_list_5: 'reads/20261107T1336Z-touch-sync-unchanged/013-request-list-answer.txt',
  touch_nothing_unchanged_list_6: 'reads/20261107T1336Z-touch-sync-unchanged/015-request-list-answer.txt',
  touch_nothing_unchanged_list_7: 'reads/20261107T1336Z-touch-sync-unchanged/016-request-list-answer.txt',
  touch_nothing_unchanged_list_8: 'reads/20261107T1336Z-touch-sync-unchanged/018-request-list-answer.txt',
  touch_nothing_unchanged_answers_1: 'reads/20261107T1336Z-touch-sync-unchanged/007-answers-request.txt',
  touch_nothing_unchanged_answers_3: 'reads/20261107T1336Z-touch-sync-unchanged/010-answers-request.txt',
  touch_nothing_unchanged_answers_4: 'reads/20261107T1336Z-touch-sync-unchanged/012-answers-request.txt',
  touch_nothing_unchanged_answers_5: 'reads/20261107T1336Z-touch-sync-unchanged/014-answers-request.txt',
  touch_nothing_unchanged_answers_7: 'reads/20261107T1336Z-touch-sync-unchanged/017-answers-request.txt',
  touch_nothing_unchanged_answers_8: 'reads/20261107T1336Z-touch-sync-unchanged/019-answers-request.txt',
  touch_9_4_starts: 'bench/records/20261107T132641Z-ir-test-harmony-touch-7-1-every-activity-started-from-off-and-off.json',
  touch_9_4_starts_superseded_1: 'bench/records/20261107T132514Z-ir-test-harmony-touch-7-1-every-activity-started-from-off-and-off.json',
  touch_9_4_starts_superseded_2: 'bench/records/20261107T132537Z-ir-test-harmony-touch-7-1-every-activity-started-from-off-and-off.json',
  touch_9_4_monitor: 'bench/records/20261107T1316Z-ir-monitor.jsonl',
  touch_9_4_activities_photo: 'bench/records/20261107T1330Z-touch-9.4-activities-photo.png',
  touch_9_4_powering_off_photo: 'bench/records/20261107T1330Z-touch-9.4-powering-off-photo.png',
  // The test setup's recipe synced to the bench Touch through `syncDocument`, the function an application calls: the
  // lab's copy of the recipe, the set its build kept beside it and the journals of the dry run and the commit; the
  // config hash read twice before and once after; and the committed sync of eight request lists with the reply to its
  // kept write and to its picture list's write. Read by `packages/remote/test/touch/touch-document-sync-runs.test.ts`.
  touch_document_sync_document: 'work/sync-skeleton/touch-skeleton.json',
  touch_document_sync_set: 'work/sync-skeleton/touch-skeleton.json.built-set.json',
  touch_document_sync_dry_run_journal: 'work/sync-skeleton/touch-skeleton.json.sync-2026-11-14T191354694Z.log',
  touch_document_sync_journal: 'work/sync-skeleton/touch-skeleton.json.sync-2026-11-14T195223111Z.log',
  touch_document_sync_confighash_first: 'reads/20261114T1914Z-touch-confighash/answer.txt',
  touch_document_sync_confighash_before: 'reads/20261114T1952Z-touch-confighash/answer.txt',
  touch_document_sync_confighash_after: 'reads/20261114T1953Z-touch-confighash/answer.txt',
  touch_document_sync_outcome: 'reads/20261114T1952Z-touch-sync-document/outcome.json',
  touch_document_sync_handover_list: 'reads/20261114T1952Z-touch-sync-document/003-request-list-answer.txt',
  touch_document_sync_handover_answers: 'reads/20261114T1952Z-touch-sync-document/004-answers-request.txt',
  touch_document_sync_list_1: 'reads/20261114T1952Z-touch-sync-document/006-request-list-answer.txt',
  touch_document_sync_list_2: 'reads/20261114T1952Z-touch-sync-document/008-request-list-answer.txt',
  touch_document_sync_list_3: 'reads/20261114T1952Z-touch-sync-document/009-request-list-answer.txt',
  touch_document_sync_list_4: 'reads/20261114T1952Z-touch-sync-document/011-request-list-answer.txt',
  touch_document_sync_list_5: 'reads/20261114T1952Z-touch-sync-document/013-request-list-answer.txt',
  touch_document_sync_list_6: 'reads/20261114T1952Z-touch-sync-document/015-request-list-answer.txt',
  touch_document_sync_list_7: 'reads/20261114T1952Z-touch-sync-document/016-request-list-answer.txt',
  touch_document_sync_list_8: 'reads/20261114T1952Z-touch-sync-document/018-request-list-answer.txt',
  touch_document_sync_answers_1: 'reads/20261114T1952Z-touch-sync-document/007-answers-request.txt',
  touch_document_sync_answers_3: 'reads/20261114T1952Z-touch-sync-document/010-answers-request.txt',
  touch_document_sync_answers_4: 'reads/20261114T1952Z-touch-sync-document/012-answers-request.txt',
  touch_document_sync_answers_5: 'reads/20261114T1952Z-touch-sync-document/014-answers-request.txt',
  touch_document_sync_answers_7: 'reads/20261114T1952Z-touch-sync-document/017-answers-request.txt',
  touch_document_sync_answers_8: 'reads/20261114T1952Z-touch-sync-document/019-answers-request.txt',
  touch_document_sync_reply_1: 'reads/20261114T1952Z-touch-sync-document/007-answers-answer.txt',
  touch_document_sync_reply_7: 'reads/20261114T1952Z-touch-sync-document/017-answers-answer.txt',
  // A device state stated in a document and a device's input sent on every start, on the bench Touch, both ways: the
  // two documents, the set each build kept beside it and the bench run on each. Read by
  // `packages/bench/test/harmony-touch/touch-always-send-runs.test.ts`.
  touch_always_send_off_document: 'work/always-send-touch/touch-on-a-change.json',
  touch_always_send_off_set: 'work/always-send-touch/touch-on-a-change.json.built-set.json',
  touch_always_send_off_run: 'bench/records/20261128T084624Z-ir-test-harmony-touch-a-switch-that-keeps-the-tv-s-input-setting-off.json',
  touch_always_send_on_document: 'work/always-send-touch/touch-always-send.json',
  touch_always_send_on_set: 'work/always-send-touch/touch-always-send.json.built-set.json',
  touch_always_send_on_run: 'bench/records/20261128T084918Z-ir-test-harmony-touch-a-switch-that-keeps-the-tv-s-input-setting-on.json',
  // Favourite channels stated in a document, an activity's own icon and a step running a sequence at an activity's
  // start, on the bench Touch: the document with three favourites, the set its build kept beside it and the bench run on
  // it; then the same document with the favourites stated as none and its set. Read by
  // `packages/bench/test/harmony-touch/touch-features-runs.test.ts`.
  touch_features_document: 'work/features-touch/touch-features.json',
  touch_features_set: 'work/features-touch/touch-features.json.built-set.json',
  touch_features_run: 'bench/records/20261128T163231Z-ir-test-harmony-touch-favourites-an-activity-icon-and-a-sequence-at-a-start.json',
  touch_features_no_favourites_document: 'work/features-touch/touch-features-no-favourites.json',
  touch_features_no_favourites_set: 'work/features-touch/touch-features-no-favourites.json.built-set.json',
  // The six stored documents read back off the bench Touch: the set the last sync delivered, whose documents the six
  // are compared with, a config hash read between the stopped run and its resumption, and every exchange of the eight
  // runs, one per document, the activity list's stopped run and its two resumptions among them, numbered as the run
  // kept them, with the document each finished run decoded. Read by
  // `packages/remote/test/touch/touch-read-back-runs.test.ts`.
  touch_read_back_set: 'work/touch-read-back/delivered-set.json',
  touch_read_back_confighash_between: 'reads/20261127T0946Z-touch-confighash/answer.txt',
  touch_read_back_settings_1_answer: 'reads/20261127T0943Z-touch-read-back-Settings/001-confighash-answer.txt',
  touch_read_back_settings_1_request: 'reads/20261127T0943Z-touch-read-back-Settings/001-confighash-request.txt',
  touch_read_back_settings_2_answer: 'reads/20261127T0943Z-touch-read-back-Settings/002-provisioning-answer.txt',
  touch_read_back_settings_2_request: 'reads/20261127T0943Z-touch-read-back-Settings/002-provisioning-request.txt',
  touch_read_back_settings_3_answer: 'reads/20261127T0943Z-touch-read-back-Settings/003-request-list-before-answer.txt',
  touch_read_back_settings_3_request: 'reads/20261127T0943Z-touch-read-back-Settings/003-request-list-before-request.txt',
  touch_read_back_settings_4_answer: 'reads/20261127T0943Z-touch-read-back-Settings/004-put-answer.txt',
  touch_read_back_settings_4_request: 'reads/20261127T0943Z-touch-read-back-Settings/004-put-request.txt',
  touch_read_back_settings_5_answer: 'reads/20261127T0943Z-touch-read-back-Settings/005-request-list-answer.txt',
  touch_read_back_settings_5_request: 'reads/20261127T0943Z-touch-read-back-Settings/005-request-list-request.txt',
  touch_read_back_settings_6_announcement: 'reads/20261127T0943Z-touch-read-back-Settings/006-clearing-answer-announcement-answer.txt',
  touch_read_back_settings_6_answer: 'reads/20261127T0943Z-touch-read-back-Settings/006-clearing-answer-answer.txt',
  touch_read_back_settings_6_request: 'reads/20261127T0943Z-touch-read-back-Settings/006-clearing-answer-request.txt',
  touch_read_back_settings_7_answer: 'reads/20261127T0943Z-touch-read-back-Settings/007-confighash-after-answer.txt',
  touch_read_back_settings_7_request: 'reads/20261127T0943Z-touch-read-back-Settings/007-confighash-after-request.txt',
  touch_read_back_settings_document: 'reads/20261127T0943Z-touch-read-back-Settings/document.json',
  touch_read_back_settings_handed_over: 'reads/20261127T0943Z-touch-read-back-Settings/handed-over.txt',
  touch_read_back_context_1_answer: 'reads/20261127T0946Z-touch-read-back-Context/001-confighash-answer.txt',
  touch_read_back_context_1_request: 'reads/20261127T0946Z-touch-read-back-Context/001-confighash-request.txt',
  touch_read_back_context_2_answer: 'reads/20261127T0946Z-touch-read-back-Context/002-provisioning-answer.txt',
  touch_read_back_context_2_request: 'reads/20261127T0946Z-touch-read-back-Context/002-provisioning-request.txt',
  touch_read_back_context_3_answer: 'reads/20261127T0946Z-touch-read-back-Context/003-request-list-before-answer.txt',
  touch_read_back_context_3_request: 'reads/20261127T0946Z-touch-read-back-Context/003-request-list-before-request.txt',
  touch_read_back_context_4_answer: 'reads/20261127T0946Z-touch-read-back-Context/004-put-answer.txt',
  touch_read_back_context_4_request: 'reads/20261127T0946Z-touch-read-back-Context/004-put-request.txt',
  touch_read_back_context_5_answer: 'reads/20261127T0946Z-touch-read-back-Context/005-request-list-answer.txt',
  touch_read_back_context_5_request: 'reads/20261127T0946Z-touch-read-back-Context/005-request-list-request.txt',
  touch_read_back_context_6_announcement: 'reads/20261127T0946Z-touch-read-back-Context/006-clearing-answer-announcement-answer.txt',
  touch_read_back_context_6_answer: 'reads/20261127T0946Z-touch-read-back-Context/006-clearing-answer-answer.txt',
  touch_read_back_context_6_request: 'reads/20261127T0946Z-touch-read-back-Context/006-clearing-answer-request.txt',
  touch_read_back_context_7_answer: 'reads/20261127T0946Z-touch-read-back-Context/007-confighash-after-answer.txt',
  touch_read_back_context_7_request: 'reads/20261127T0946Z-touch-read-back-Context/007-confighash-after-request.txt',
  touch_read_back_context_document: 'reads/20261127T0946Z-touch-read-back-Context/document.json',
  touch_read_back_context_handed_over: 'reads/20261127T0946Z-touch-read-back-Context/handed-over.txt',
  touch_read_back_activities_stopped_1_answer: 'reads/20261127T0946Z-touch-read-back-ActivityList/001-confighash-answer.txt',
  touch_read_back_activities_stopped_1_request: 'reads/20261127T0946Z-touch-read-back-ActivityList/001-confighash-request.txt',
  touch_read_back_activities_stopped_2_answer: 'reads/20261127T0946Z-touch-read-back-ActivityList/002-provisioning-answer.txt',
  touch_read_back_activities_stopped_2_request: 'reads/20261127T0946Z-touch-read-back-ActivityList/002-provisioning-request.txt',
  touch_read_back_activities_stopped_3_answer: 'reads/20261127T0946Z-touch-read-back-ActivityList/003-request-list-before-answer.txt',
  touch_read_back_activities_stopped_3_request: 'reads/20261127T0946Z-touch-read-back-ActivityList/003-request-list-before-request.txt',
  touch_read_back_activities_stopped_4_answer: 'reads/20261127T0946Z-touch-read-back-ActivityList/004-put-answer.txt',
  touch_read_back_activities_stopped_4_request: 'reads/20261127T0946Z-touch-read-back-ActivityList/004-put-request.txt',
  touch_read_back_activities_resumed_1_1_answer: 'reads/20261127T0948Z-touch-read-back-ActivityList/001-confighash-answer.txt',
  touch_read_back_activities_resumed_1_1_request: 'reads/20261127T0948Z-touch-read-back-ActivityList/001-confighash-request.txt',
  touch_read_back_activities_resumed_1_2_answer: 'reads/20261127T0948Z-touch-read-back-ActivityList/002-provisioning-answer.txt',
  touch_read_back_activities_resumed_1_2_request: 'reads/20261127T0948Z-touch-read-back-ActivityList/002-provisioning-request.txt',
  touch_read_back_activities_resumed_2_1_answer: 'reads/20261127T0949Z-touch-read-back-ActivityList/001-confighash-answer.txt',
  touch_read_back_activities_resumed_2_1_request: 'reads/20261127T0949Z-touch-read-back-ActivityList/001-confighash-request.txt',
  touch_read_back_activities_resumed_2_2_answer: 'reads/20261127T0949Z-touch-read-back-ActivityList/002-provisioning-answer.txt',
  touch_read_back_activities_resumed_2_2_request: 'reads/20261127T0949Z-touch-read-back-ActivityList/002-provisioning-request.txt',
  touch_read_back_activities_resumed_2_3_answer: 'reads/20261127T0949Z-touch-read-back-ActivityList/003-request-list-answer.txt',
  touch_read_back_activities_resumed_2_3_request: 'reads/20261127T0949Z-touch-read-back-ActivityList/003-request-list-request.txt',
  touch_read_back_activities_resumed_2_4_announcement: 'reads/20261127T0949Z-touch-read-back-ActivityList/004-clearing-answer-announcement-answer.txt',
  touch_read_back_activities_resumed_2_4_answer: 'reads/20261127T0949Z-touch-read-back-ActivityList/004-clearing-answer-answer.txt',
  touch_read_back_activities_resumed_2_4_request: 'reads/20261127T0949Z-touch-read-back-ActivityList/004-clearing-answer-request.txt',
  touch_read_back_activities_resumed_2_5_answer: 'reads/20261127T0949Z-touch-read-back-ActivityList/005-confighash-after-answer.txt',
  touch_read_back_activities_resumed_2_5_request: 'reads/20261127T0949Z-touch-read-back-ActivityList/005-confighash-after-request.txt',
  touch_read_back_activities_resumed_2_document: 'reads/20261127T0949Z-touch-read-back-ActivityList/document.json',
  touch_read_back_activities_resumed_2_handed_over: 'reads/20261127T0949Z-touch-read-back-ActivityList/handed-over.txt',
  touch_read_back_devices_1_answer: 'reads/20261127T0949Z-touch-read-back-DeviceList/001-confighash-answer.txt',
  touch_read_back_devices_1_request: 'reads/20261127T0949Z-touch-read-back-DeviceList/001-confighash-request.txt',
  touch_read_back_devices_2_answer: 'reads/20261127T0949Z-touch-read-back-DeviceList/002-provisioning-answer.txt',
  touch_read_back_devices_2_request: 'reads/20261127T0949Z-touch-read-back-DeviceList/002-provisioning-request.txt',
  touch_read_back_devices_3_answer: 'reads/20261127T0949Z-touch-read-back-DeviceList/003-request-list-before-answer.txt',
  touch_read_back_devices_3_request: 'reads/20261127T0949Z-touch-read-back-DeviceList/003-request-list-before-request.txt',
  touch_read_back_devices_4_answer: 'reads/20261127T0949Z-touch-read-back-DeviceList/004-put-answer.txt',
  touch_read_back_devices_4_request: 'reads/20261127T0949Z-touch-read-back-DeviceList/004-put-request.txt',
  touch_read_back_devices_5_answer: 'reads/20261127T0949Z-touch-read-back-DeviceList/005-request-list-answer.txt',
  touch_read_back_devices_5_request: 'reads/20261127T0949Z-touch-read-back-DeviceList/005-request-list-request.txt',
  touch_read_back_devices_6_announcement: 'reads/20261127T0949Z-touch-read-back-DeviceList/006-clearing-answer-announcement-answer.txt',
  touch_read_back_devices_6_answer: 'reads/20261127T0949Z-touch-read-back-DeviceList/006-clearing-answer-answer.txt',
  touch_read_back_devices_6_request: 'reads/20261127T0949Z-touch-read-back-DeviceList/006-clearing-answer-request.txt',
  touch_read_back_devices_7_answer: 'reads/20261127T0949Z-touch-read-back-DeviceList/007-confighash-after-answer.txt',
  touch_read_back_devices_7_request: 'reads/20261127T0949Z-touch-read-back-DeviceList/007-confighash-after-request.txt',
  touch_read_back_devices_document: 'reads/20261127T0949Z-touch-read-back-DeviceList/document.json',
  touch_read_back_devices_handed_over: 'reads/20261127T0949Z-touch-read-back-DeviceList/handed-over.txt',
  touch_read_back_maps_1_answer: 'reads/20261127T0949Z-touch-read-back-MapList/001-confighash-answer.txt',
  touch_read_back_maps_1_request: 'reads/20261127T0949Z-touch-read-back-MapList/001-confighash-request.txt',
  touch_read_back_maps_2_answer: 'reads/20261127T0949Z-touch-read-back-MapList/002-provisioning-answer.txt',
  touch_read_back_maps_2_request: 'reads/20261127T0949Z-touch-read-back-MapList/002-provisioning-request.txt',
  touch_read_back_maps_3_answer: 'reads/20261127T0949Z-touch-read-back-MapList/003-request-list-before-answer.txt',
  touch_read_back_maps_3_request: 'reads/20261127T0949Z-touch-read-back-MapList/003-request-list-before-request.txt',
  touch_read_back_maps_4_answer: 'reads/20261127T0949Z-touch-read-back-MapList/004-put-answer.txt',
  touch_read_back_maps_4_request: 'reads/20261127T0949Z-touch-read-back-MapList/004-put-request.txt',
  touch_read_back_maps_5_answer: 'reads/20261127T0949Z-touch-read-back-MapList/005-request-list-answer.txt',
  touch_read_back_maps_5_request: 'reads/20261127T0949Z-touch-read-back-MapList/005-request-list-request.txt',
  touch_read_back_maps_6_announcement: 'reads/20261127T0949Z-touch-read-back-MapList/006-clearing-answer-announcement-answer.txt',
  touch_read_back_maps_6_answer: 'reads/20261127T0949Z-touch-read-back-MapList/006-clearing-answer-answer.txt',
  touch_read_back_maps_6_request: 'reads/20261127T0949Z-touch-read-back-MapList/006-clearing-answer-request.txt',
  touch_read_back_maps_7_answer: 'reads/20261127T0949Z-touch-read-back-MapList/007-confighash-after-answer.txt',
  touch_read_back_maps_7_request: 'reads/20261127T0949Z-touch-read-back-MapList/007-confighash-after-request.txt',
  touch_read_back_maps_document: 'reads/20261127T0949Z-touch-read-back-MapList/document.json',
  touch_read_back_maps_handed_over: 'reads/20261127T0949Z-touch-read-back-MapList/handed-over.txt',
  touch_read_back_protocols_1_answer: 'reads/20261127T0949Z-touch-read-back-ProtocolList/001-confighash-answer.txt',
  touch_read_back_protocols_1_request: 'reads/20261127T0949Z-touch-read-back-ProtocolList/001-confighash-request.txt',
  touch_read_back_protocols_2_answer: 'reads/20261127T0949Z-touch-read-back-ProtocolList/002-provisioning-answer.txt',
  touch_read_back_protocols_2_request: 'reads/20261127T0949Z-touch-read-back-ProtocolList/002-provisioning-request.txt',
  touch_read_back_protocols_3_answer: 'reads/20261127T0949Z-touch-read-back-ProtocolList/003-request-list-before-answer.txt',
  touch_read_back_protocols_3_request: 'reads/20261127T0949Z-touch-read-back-ProtocolList/003-request-list-before-request.txt',
  touch_read_back_protocols_4_answer: 'reads/20261127T0949Z-touch-read-back-ProtocolList/004-put-answer.txt',
  touch_read_back_protocols_4_request: 'reads/20261127T0949Z-touch-read-back-ProtocolList/004-put-request.txt',
  touch_read_back_protocols_5_answer: 'reads/20261127T0949Z-touch-read-back-ProtocolList/005-request-list-answer.txt',
  touch_read_back_protocols_5_request: 'reads/20261127T0949Z-touch-read-back-ProtocolList/005-request-list-request.txt',
  touch_read_back_protocols_6_announcement: 'reads/20261127T0949Z-touch-read-back-ProtocolList/006-clearing-answer-announcement-answer.txt',
  touch_read_back_protocols_6_answer: 'reads/20261127T0949Z-touch-read-back-ProtocolList/006-clearing-answer-answer.txt',
  touch_read_back_protocols_6_request: 'reads/20261127T0949Z-touch-read-back-ProtocolList/006-clearing-answer-request.txt',
  touch_read_back_protocols_7_answer: 'reads/20261127T0949Z-touch-read-back-ProtocolList/007-confighash-after-answer.txt',
  touch_read_back_protocols_7_request: 'reads/20261127T0949Z-touch-read-back-ProtocolList/007-confighash-after-request.txt',
  touch_read_back_protocols_document: 'reads/20261127T0949Z-touch-read-back-ProtocolList/document.json',
  touch_read_back_protocols_handed_over: 'reads/20261127T0949Z-touch-read-back-ProtocolList/handed-over.txt',
  // The three favourites documents read back off the bench Touch, one run each, every exchange numbered as the run
  // kept it, with the document each run decoded; the put back set that last delivered them, whose favourites the three
  // are compared with; and the three request lists of the adoption's own sync that asked for them. Read by
  // `packages/remote/test/touch/touch-favourites-read-back-runs.test.ts`.
  touch_read_back_favourites_set: 'work/no-favourites-touch/back/set.json',
  touch_read_back_favourites_asked_1: 'reads/20261127T1040Z-touch-adopt/009-request-list-answer.txt',
  touch_read_back_favourites_asked_2: 'reads/20261127T1040Z-touch-adopt/011-request-list-answer.txt',
  touch_read_back_favourites_asked_3: 'reads/20261127T1040Z-touch-adopt/013-request-list-answer.txt',
  touch_read_back_user_favourites_1_answer: 'reads/20261127T1341Z-touch-read-back-user-favourites/001-confighash-answer.txt',
  touch_read_back_user_favourites_1_request: 'reads/20261127T1341Z-touch-read-back-user-favourites/001-confighash-request.txt',
  touch_read_back_user_favourites_2_answer: 'reads/20261127T1341Z-touch-read-back-user-favourites/002-provisioning-answer.txt',
  touch_read_back_user_favourites_2_request: 'reads/20261127T1341Z-touch-read-back-user-favourites/002-provisioning-request.txt',
  touch_read_back_user_favourites_3_answer: 'reads/20261127T1341Z-touch-read-back-user-favourites/003-request-list-before-answer.txt',
  touch_read_back_user_favourites_3_request: 'reads/20261127T1341Z-touch-read-back-user-favourites/003-request-list-before-request.txt',
  touch_read_back_user_favourites_4_answer: 'reads/20261127T1341Z-touch-read-back-user-favourites/004-put-answer.txt',
  touch_read_back_user_favourites_4_request: 'reads/20261127T1341Z-touch-read-back-user-favourites/004-put-request.txt',
  touch_read_back_user_favourites_5_answer: 'reads/20261127T1341Z-touch-read-back-user-favourites/005-request-list-answer.txt',
  touch_read_back_user_favourites_5_request: 'reads/20261127T1341Z-touch-read-back-user-favourites/005-request-list-request.txt',
  touch_read_back_user_favourites_6_announcement: 'reads/20261127T1341Z-touch-read-back-user-favourites/006-clearing-answer-announcement-answer.txt',
  touch_read_back_user_favourites_6_answer: 'reads/20261127T1341Z-touch-read-back-user-favourites/006-clearing-answer-answer.txt',
  touch_read_back_user_favourites_6_request: 'reads/20261127T1341Z-touch-read-back-user-favourites/006-clearing-answer-request.txt',
  touch_read_back_user_favourites_7_answer: 'reads/20261127T1341Z-touch-read-back-user-favourites/007-confighash-after-answer.txt',
  touch_read_back_user_favourites_7_request: 'reads/20261127T1341Z-touch-read-back-user-favourites/007-confighash-after-request.txt',
  touch_read_back_user_favourites_document: 'reads/20261127T1341Z-touch-read-back-user-favourites/document.json',
  touch_read_back_user_favourites_handed_over: 'reads/20261127T1341Z-touch-read-back-user-favourites/handed-over.txt',
  touch_read_back_device_favourites_1_answer: 'reads/20261127T1341Z-touch-read-back-device-favourites/001-confighash-answer.txt',
  touch_read_back_device_favourites_1_request: 'reads/20261127T1341Z-touch-read-back-device-favourites/001-confighash-request.txt',
  touch_read_back_device_favourites_2_answer: 'reads/20261127T1341Z-touch-read-back-device-favourites/002-provisioning-answer.txt',
  touch_read_back_device_favourites_2_request: 'reads/20261127T1341Z-touch-read-back-device-favourites/002-provisioning-request.txt',
  touch_read_back_device_favourites_3_answer: 'reads/20261127T1341Z-touch-read-back-device-favourites/003-request-list-before-answer.txt',
  touch_read_back_device_favourites_3_request: 'reads/20261127T1341Z-touch-read-back-device-favourites/003-request-list-before-request.txt',
  touch_read_back_device_favourites_4_answer: 'reads/20261127T1341Z-touch-read-back-device-favourites/004-put-answer.txt',
  touch_read_back_device_favourites_4_request: 'reads/20261127T1341Z-touch-read-back-device-favourites/004-put-request.txt',
  touch_read_back_device_favourites_5_answer: 'reads/20261127T1341Z-touch-read-back-device-favourites/005-request-list-answer.txt',
  touch_read_back_device_favourites_5_request: 'reads/20261127T1341Z-touch-read-back-device-favourites/005-request-list-request.txt',
  touch_read_back_device_favourites_6_announcement: 'reads/20261127T1341Z-touch-read-back-device-favourites/006-clearing-answer-announcement-answer.txt',
  touch_read_back_device_favourites_6_answer: 'reads/20261127T1341Z-touch-read-back-device-favourites/006-clearing-answer-answer.txt',
  touch_read_back_device_favourites_6_request: 'reads/20261127T1341Z-touch-read-back-device-favourites/006-clearing-answer-request.txt',
  touch_read_back_device_favourites_7_answer: 'reads/20261127T1341Z-touch-read-back-device-favourites/007-confighash-after-answer.txt',
  touch_read_back_device_favourites_7_request: 'reads/20261127T1341Z-touch-read-back-device-favourites/007-confighash-after-request.txt',
  touch_read_back_device_favourites_document: 'reads/20261127T1341Z-touch-read-back-device-favourites/document.json',
  touch_read_back_device_favourites_handed_over: 'reads/20261127T1341Z-touch-read-back-device-favourites/handed-over.txt',
  touch_read_back_line_up_1_answer: 'reads/20261127T1341Z-touch-read-back-line-up/001-confighash-answer.txt',
  touch_read_back_line_up_1_request: 'reads/20261127T1341Z-touch-read-back-line-up/001-confighash-request.txt',
  touch_read_back_line_up_2_answer: 'reads/20261127T1341Z-touch-read-back-line-up/002-provisioning-answer.txt',
  touch_read_back_line_up_2_request: 'reads/20261127T1341Z-touch-read-back-line-up/002-provisioning-request.txt',
  touch_read_back_line_up_3_answer: 'reads/20261127T1341Z-touch-read-back-line-up/003-request-list-before-answer.txt',
  touch_read_back_line_up_3_request: 'reads/20261127T1341Z-touch-read-back-line-up/003-request-list-before-request.txt',
  touch_read_back_line_up_4_answer: 'reads/20261127T1341Z-touch-read-back-line-up/004-put-answer.txt',
  touch_read_back_line_up_4_request: 'reads/20261127T1341Z-touch-read-back-line-up/004-put-request.txt',
  touch_read_back_line_up_5_answer: 'reads/20261127T1341Z-touch-read-back-line-up/005-request-list-answer.txt',
  touch_read_back_line_up_5_request: 'reads/20261127T1341Z-touch-read-back-line-up/005-request-list-request.txt',
  touch_read_back_line_up_6_announcement: 'reads/20261127T1341Z-touch-read-back-line-up/006-clearing-answer-announcement-answer.txt',
  touch_read_back_line_up_6_answer: 'reads/20261127T1341Z-touch-read-back-line-up/006-clearing-answer-answer.txt',
  touch_read_back_line_up_6_request: 'reads/20261127T1341Z-touch-read-back-line-up/006-clearing-answer-request.txt',
  touch_read_back_line_up_7_answer: 'reads/20261127T1341Z-touch-read-back-line-up/007-confighash-after-answer.txt',
  touch_read_back_line_up_7_request: 'reads/20261127T1341Z-touch-read-back-line-up/007-confighash-after-request.txt',
  touch_read_back_line_up_document: 'reads/20261127T1341Z-touch-read-back-line-up/document.json',
  touch_read_back_line_up_handed_over: 'reads/20261127T1341Z-touch-read-back-line-up/handed-over.txt',
  hub_package_production: 'firmware/packages/sus/skin97-ultimatehub-production-4.15.600.hfw2',
  h350_bootloader: 'reads/20261027T1929Z-h350-fw/fw_bootloader.bin',
  h350_safemode: 'reads/20261027T1929Z-h350-fw/fw_safemode.bin',
  h350_unit_code: 'reads/20261031T-h350-fw-first/fw_normalmode.bin',
  h300_code: 'reads/20261031T-h300-fw/fw_normalmode.bin',
  h300_bootloader: 'reads/20261031T-h300-fw/fw_bootloader.bin',
  h300_safemode: 'reads/20261031T-h300-fw/fw_safemode.bin',
  one_hfw: 'harmony_one_firmware_3_4.hfw',
  h700_hfw: 'harmony_700_firmware_2_8.hfw',
  h650_hfw: 'harmony_650_firmware_0_4.hfw',
  h525_config: 'config.EZHex',
  // The bench 525's own config, read over USB on 8 August 2026. The corpus's second arch 9 sample
  // and the first not published by a stranger, which is where the two sample standard starts.
  h525_config_2: '20260808T1645Z-harmony-525-config.bin',
  // One 64 KiB **erase block** of the bench 525, flash 0x820000 to 0x830000, read on 6 September
  // 2026. A region and not a config: the configuration is 51195 bytes, which does not fill a
  // block, so the rehearsal had nothing to compare a whole block against. Its first 51195 bytes
  // are identical to `h525_config_2` read a month earlier by a different code path, and the rest
  // is 0xFF.
  h525_region_820000: '20260906T0917Z-h525-region-820000-region.bin',
  // The other four blocks of that region, read the same day, so the whole of the 525's
  // configuration region is in hand rather than the one block the rehearsal needed. **Two are not
  // blank**: the configuration ends at flash 0x82C7FA and 7630 bytes sit at the start of 0x830000
  // with 1780 at the start of 0x840000, the space past a config not being blank, as on the Harmony
  // One. Flash is erased only where a write needs the room, so a shorter configuration
  // leaves the tail of a longer one behind it. The top two are 0xFF throughout and identical.
  //
  // None of the four parses, each beginning in the middle of a container rather than at one, so
  // they are absent from the parseable and golden populations where the block above is in both.
  h525_region_830000: '20260906T1100Z-h525-region-830000-region.bin',
  h525_region_840000: '20260906T1100Z-h525-region-840000-region.bin',
  h525_region_850000: '20260906T1100Z-h525-region-850000-region.bin',
  h525_region_860000: '20260906T1100Z-h525-region-860000-region.bin',
  // The Harmony 650's first configuration block: the write target's rehearsal dump for the Harmony
  // 600, 650 and 700. It begins with the configuration, which is 907660 bytes and so does not
  // end inside it, and it equals the whole external flash read of the same morning at `0x030000`.
  h650_region_030000: '20260927T0906Z-h650-region-030000-region.bin',
  h650_config_region: '20260927T1022Z-h650-config-region.bin',
  // The same region after the delay write, the Denon's power on delay at 90 tenths, which differs
  // from `h650_config_region` in exactly the delay byte and the trailer checksum. The compare base
  // for the revert.
  h650_delay90_region: '20260927T1110Z-h650-delay90-region.bin',
  // The same region after the next write, the composed LG television, byte for byte the
  // file written, block 0x040000 and the erased tail unchanged. The compare base for the next write.
  h650_lg_region: '20260928T0705Z-h650-lg-region.bin',
  // And after the write that skipped the introduction tour: `h650_lg_region` with list 660's
  // second instruction and the trailer checksum changed, three bytes. The compare base after that.
  h650_notour_region: '20260928T0752Z-h650-notour-region.bin',
  // The same content read again before the activity write, reaching 0x120000 since that write ends inside the block
  // at 0x110000: `h650_notour_region` byte for byte, and that block erased. The compare base for it.
  h650_pre144_region: '20260928T1242Z-h650-pre-1-4-4-region.bin',
  // After that write, the composed activity LG kijken: the written file byte for byte and the rest
  // of the block at 0x110000 erased, which is where the read ends. The compare base after that.
  h650_post144_region: '20260928T1306Z-h650-post-1-4-4-region.bin',
  // After timer 1, the screen light, went from 8 to 20 seconds: `h650_post144_region` in the duration
  // and the trailer checksum, two bytes. Read after a battery pull cleared a black screen.
  h650_glow20_region: '20260928T1318Z-h650-glow20-region.bin',
  // And after it went to 10 seconds: `h650_glow20_region` in the same two bytes. The compare base after
  // that, and what the 650 holds once the screen light timeout was measured.
  h650_glow10_region: '20260928T1449Z-h650-glow10-region.bin',
  // After the write of LG kijken's own device list: the written file byte for byte and the
  // rest of the block at 0x110000 erased. The compare base after that.
  h650_devicelist_region: '20260929T1032Z-h650-devicelist-region.bin',
  // The 650 before a test device with held power steps was written: `h650_panasonic_config`
  // byte for byte and erased flash after it, seventeen blocks from 0x030000. The compare base for it.
  h650_plasma_base: '20261002T1408Z-h650-pre-plasma-region-region.bin',
  // The 650 after that device's one byte write, seventeen blocks from 0x030000: the compare base for
  // the seventh device, the first on a new device list page.
  h650_seventh_base: '20261003T1404Z-h650-pre-seventh-region-region.bin',
  // The 650 after the seventh device, read back identical to that write: the compare base for the
  // combined bench file.
  h650_combined_base: '20261004T0554Z-h650-pre-combined-region.bin',
  h650_combined2_base: '20261006T1447Z-h650-pre-combined-2-region-region.bin',
  h650_two_devices_base: '20261006T1504Z-h650-pre-two-devices-region.bin',
  h650_full_plasma_base: '20261006T1529Z-h650-pre-full-plasma-region.bin',
  h650_full_plasma2_base: '20261006T1554Z-h650-pre-full-plasma-2-region.bin',
  h650_combined3_base: '20261007T0535Z-h650-pre-combined-3-region.bin',
  h650_kpn_gap_base: '20261007T0601Z-h650-pre-kpn-gap-region.bin',
  h650_denon_gap_base: '20261007T0610Z-h650-pre-denon-gap-region.bin',
  // The delay between devices on the bench. The two region reads above hold the
  // configuration the 650 ran the first and second bench runs on, every InterDeviceDelay at 5 and then
  // the KPN box's at 20; this is the file written for the third, the Denon's at 20 and the KPN box's
  // back at 5, which nothing read back off the remote afterwards. Then the three runs, in that order.
  h650_denon_gap_config: 'bench/documents/bench-3-5/h650-denon-gap-2s.bin',
  // The 650's region before the clock check, its container byte for byte
  // `h650_denon_gap_config`: the write puts the same configuration back with only the stamps changed.
  h650_clock_base: '20261008T0633Z-h650-clock-base-region.bin',
  // The starting setup, seven devices and four activities of the test setup, compiled by Logitech
  // and synced to the 650 by MyHarmony, then read off it: the region and the configuration at its start.
  // The compare base for every later write to the 650.
  h650_start_base: '20261008T0721Z-h650-start-region.bin',
  h650_start_config: '20261008T0722Z-h650-start-config.bin',
  // The bench 650's region holding the Sony DAV-C540 written as the seventh device, read as the compare
  // base for the write that composes picking the running activity again.
  h650_bench_2_3_base: '20261008T0930Z-h650-bench-2-3-region.bin',
  // The bench 650's region after that write, the compare base for the passthrough device's.
  h650_bench_3_9_base: '20261008T0951Z-h650-bench-3-9-region.bin',
  // The starting setup with the Denon kept on between activities and Muziek saved as Custom, synced
  // by MyHarmony and read off the bench 650 for what the two options change: the region and the container.
  h650_options_base: '20261008T1237Z-h650-options-region.bin',
  h650_options_config: '20261008T1238Z-h650-options-config.bin',
  // The 650 holding an emptied Listen to Music key, read before the first composed sequence's write.
  h650_bench_4_2_base: '20261008T1507Z-h650-bench-4-2-region.bin',
  // Logitech's compile of the options setup with one sequence on Red in TV kijken.
  h650_sequence_config: '20261009T0742Z-h650-sequence-config.bin',
  // Logitech's compile with four favourites on the KPN box and four on the LG, and the
  // remote after a sync with a second activity whose channels the LG changes.
  h650_favourites_config: '20261009T0850Z-h650-favourites-config.bin',
  h650_favourites_base: '20261009T0847Z-h650-favourites-synced-region.bin',
  // The same setup compiled with MyHarmony's Remote Assistant set off.
  h650_assistant_off_config: '20261009T0930Z-h650-assistant-off-config.bin',
  // And with the tilt sensor off as well.
  h650_tilt_off_config: '20261009T0950Z-h650-tilt-off-config.bin',
  // The region read before the write of our whole test setup, its compare base and restore point.
  h650_milestone_5_1_base: '20261009T1006Z-h650-milestone-5-1-before-region.bin',
  // Logitech's compile of the whole test setup, the other half of the comparison with ours.
  h650_test_config: '20261009T1123Z-h650-test-config.bin',
  // The same compiled again once the account matched the setup: the first composed sequence off TV kijken's Red.
  // The region read before the write of Logitech's clean compile, its compare base.
  h650_5_2_5_base: '20261009T1259Z-h650-5-2-5-before-region.bin',
  // The region read before the test setup's second write, the screen lit 20 seconds, its compare base and
  // restore point.
  h650_6_2_13_base: '20261009T1400Z-h650-6-2-13-before-region.bin',
  // The region read before the first probe of what the 650 demands at minimum: the second write's file as the
  // 650 holds it.
  h650_7_1_base: '20261009T1416Z-h650-7-1-before-region.bin',
  // The region after that first probe stopped at its read back: the status library at 0x30000, unrelocated.
  h650_7_1_stopped: '20261009T1418Z-h650-7-1-stopped-region.bin',
  // The region with the probe on it, the status screen library linked for 0x30000, as the remote held it.
  h650_7_1_probe: '20261009T1429Z-h650-7-1-probe-region.bin',
  // The region read before the write of the test setup with every screen this project builds, its compare
  // base and restore point.
  h650_7_5_base: '20261010T0710Z-h650-7-5-base-region.bin',
  // The region read before the write of a file with its pictures and glyph sets placed our way, its compare
  // base and restore point.
  h650_10_5_base: '20261011T0953Z-h650-10-5-base-region.bin',
  h650_9_1_2_base: '20261011T1018Z-h650-9-1-2-base-region.bin',
  h650_stuck_9_1_2: '20261011T1046Z-h650-stuck-9-1-2-region.bin',
  h650_freeze_a_base: '20261011T1057Z-h650-freeze-a-base-region.bin',
  h650_9_1_2_fixed_base: '20261011T1154Z-h650-9-1-2-fixed-base-region.bin',
  h650_bright_base: '20261011T1236Z-h650-bright-base-region.bin',
  h650_8_2_base: '20261011T1312Z-h650-8-2-base-region.bin',
  h650_8_2_6_base: '20261011T1454Z-h650-8-2-6-base-region.bin',
  h650_empty_base: '20261012T1701Z-h650-empty-base-region.bin',
  h650_empty_blended_base: '20261012T1714Z-h650-empty-blended-base-region.bin',
  h650_11_2_3_base: '20261013T0521Z-h650-11-2-3-base-region.bin',
  h650_11_2_4_base: '20261013T0605Z-h650-11-2-4-base-region.bin',
  h650_11_2_4_look_base: '20261013T0637Z-h650-11-2-4-look-base-region.bin',
  h650_assistant_on: '20261205T1416Z-h650-assistant-on-region.bin',
  // The bench Harmony 650 holding the one bit letters control, read before the Panasonic's Power Off compile was written.
  h650_chapter7_base: '20261205T1740Z-h650-chapter7-base-region.bin',
  // The bench Harmony 700's region before its empty configuration was written.
  h700_before_empty: '20261013T1617Z-h700-before-empty-region.bin',
  // The same with the empty configuration on it: the compare base for putting the original back.
  h700_empty_on: '20261014T0610Z-h700-empty-on-region.bin',
  h700_before_setup: '20261014T1108Z-h700-before-setup-region.bin',
  h700_six_on: '20261014T1202Z-h700-six-on-region.bin',
  h700_seven_on: '20261014T1322Z-h700-seven-on-region.bin',
  h700_bright_on: '20261014T1333Z-h700-bright-on-region.bin',
  h600_before_empty: '20261014T1421Z-h600-before-empty-region.bin',
  h600_empty_on: '20261014T1504Z-h600-empty-on-region.bin',
  h600_markoff_on: '20261014T1523Z-h600-markoff-on-region.bin',
  h600_grey2_on: '20261014T1541Z-h600-grey2-on-region.bin',
  h600_blended_on: '20261014T1706Z-h600-blended-on-region.bin',
  h600_setup5_on: '20261015T0558Z-h600-setup5-on-region.bin',
  h600_setup6_on: '20261015T0640Z-h600-setup6-on-region.bin',
  h600_tuned_on: '20261205T1320Z-h600-tuned-on-region-region.bin',
  h600_model71_on: '20261205T1340Z-h600-model71-on-region.bin',
  h650_8_2_6_after: '20261012T0603Z-h650-8-2-6-after-region.bin',
  h650_8_2_6_control: '20261012T0635Z-h650-8-2-6-control-region.bin',
  h650_test_config_clean: '20261009T1203Z-h650-test-config-clean.bin',
  // Logitech's compile of the same record once TV kijken held steps added as MyHarmony saves them, 23 November 2026:
  // a pause of 3 seconds and the KPN box's 7 at its start, the box's 3 at its end. `h650_test_config_clean` is the
  // record compiled before them, `work/setups/20261123-h650-activity-steps/` holds the save and the compile.
  h650_steps_config: '20261123T0754Z-h650-steps-config.bin',
  // Logitech's compile of a Harmony One record on the second test account once its TV kijken held the same steps, 23
  // November 2026: a pause of 3 seconds and the KPN box's 7 at its start, the box's 3 at its end.
  // `work/setups/20261123-one-activity-steps-account2/` holds the save and the compile.
  one_steps_config: '20261123T1000Z-one-steps-config.bin',
  // Logitech's compile of the Harmony 300's test record once a DVD recorder, the catalogue's Panasonic DMR-E100H of
  // device type 34, joined its three devices, 27 November 2026: the first compile of a device of that type on the Harmony
  // 300 and 350. `work/setups/h300-dvdr/` holds the setup's replies and the compile.
  h300_dvdr_config: '20261127T1905Z-h300-dvdr-config.bin',
  // Logitech's compile of the Harmony 350's test record once a television and its activity left it and the catalogue's
  // Philips 55POS9002 joined, with a Watch TV of a display role alone putting it on Satellite, an input that holds a key,
  // 27 November 2026. The compile holds no activity at all: nothing on Watch TV and no flag, so it shows no such input.
  // `work/setups/h350-stepped/` holds the removal and the setup's replies, and its `1-display-only/` the compile.
  h350_stepped_config: '20261127T2126Z-h350-stepped-config.bin',
  // Logitech's compile of the same record once that Watch TV was taken off and saved again with the Philips in the
  // display and the channel changing role on Satellite, 27 November 2026: it holds Watch TV and the input, Source, a
  // pause, DirectionUp held for two seconds, DirectionDown and OK. `work/setups/h350-stepped/` holds the second removal,
  // the save's replies and the compile.
  h350_held_input_config: '20261127T2153Z-h350-held-input-config.bin',
  // Our file of the whole test setup as written to the 650: the starting compile with the rest of the test setup composed on.
  h650_milestone_5_1_config: '20261009T1007Z-h650-milestone-5-1-config.bin',
  h650_gap_ir_all5: 'bench/records/20261007T054551Z-ir-test-harmony-650-help-does-nothing-and-the-gap-between-devices.json',
  h650_gap_ir_kpn20: 'bench/records/20261007T060756Z-ir-test-harmony-650-the-kpn-box-s-delay-between-devices-at-2-s.json',
  h650_gap_ir_denon20: 'bench/records/20261007T061443Z-ir-test-harmony-650-the-denon-s-delay-between-devices-at-2-s.json',
  // A device's input sent on every start, on the bench Harmony 650, both ways: the test setup with the setting on for
  // the Plasma and the plain test setup, each synced through the adoption record, and the bench run on each. The two
  // builds are read beside the documents, by their path in the lab, since a build is a container and stays out of
  // every corpus population. Read by `packages/bench/test/harmony-600-650-700/always-send-input-runs.test.ts`.
  h650_always_send_document: 'bench/documents/always-send-650/h650-always-send.json',
  h650_always_send_plain_document: 'bench/documents/always-send-650/h650-plain.json',
  h650_always_send_run: 'bench/records/20261128T083615Z-ir-test-harmony-650-a-device-s-input-sent-on-every-start.json',
  h650_always_send_plain_run: 'bench/records/20261128T084152Z-ir-test-harmony-650-the-same-two-presses-with-the-setting-off.json',
  // An activity's Help, subscreens and three tuned commands, on the bench Harmony 650: the test setup built with every
  // activity's Help, and the test setup with subscreens on the Denon's screen and on TV kijken and three commands tuned,
  // each synced through the adoption record, and the bench run on each; the tuned commands' run with the monitor's log of
  // the session, which keeps every frame with the silence before it where a run keeps a press's first frame and a count.
  // Logitech's compile of the test setup taken over, with its run and that session's log, for Info sent untuned. The
  // builds are read beside the documents, by their path in the lab. Read by the runs tests in
  // `packages/bench/test/harmony-600-650-700/`.
  h650_help_document: 'bench/documents/help-650/h650-help.json',
  h650_help_run: 'bench/records/20261128T160426Z-ir-test-harmony-650-help-in-an-activity.json',
  h650_subscreens_document: 'bench/documents/subscreens-650/h650-subscreens-tuned.json',
  h650_subscreens_run: 'bench/records/20261128T162008Z-ir-test-harmony-650-subscreens.json',
  h650_tuned_run: 'bench/records/20261128T162403Z-ir-test-harmony-650-three-commands-tuned.json',
  h650_tuned_monitor_log: 'bench/records/20261128T1619Z-ir-monitor.jsonl',
  h650_takeover_document: 'bench/documents/takeover-650/h650-takeover.json',
  h650_takeover_run: 'bench/records/20261127T124702Z-ir-test-harmony-650-logitech-s-compile-of-the-test-setup-taken-over.json',
  h650_takeover_monitor_log: 'bench/records/20261127T1129Z-ir-monitor.jsonl',
  // A subscreen's way back on the key under the screen, on the bench Harmony 650: the test setup with the subscreens of
  // the earlier run built again with the way back there, synced through the adoption record, and the bench run on it.
  // The build is read beside the document. Read by `packages/bench/test/harmony-600-650-700/subscreen-way-back-runs.test.ts`.
  h650_way_back_document: 'bench/documents/subscreen-way-back-650/h650-way-back.json',
  h650_way_back_run: 'bench/records/20261128T174821Z-ir-test-harmony-650-a-subscreen-s-way-back-on-the-key-under-the-screen.json',
  // An activity's start and end steps, keys chosen, a repeat count, an activity switched off, a device and an activity
  // removed and two delays stated, on the bench Harmony 650: five documents, each synced through the adoption record,
  // and the bench run on each; three runs with the monitor's log of their session, for the frames of a press and the
  // steps that sent nothing. The builds are read beside the documents, by their path in the lab. Read by the runs tests
  // in `packages/bench/test/harmony-600-650-700/`.
  h650_sequence_step_document: 'bench/documents/sequence-step-650/h650-sequence-step.json',
  h650_sequence_step_run: 'bench/records/20261130T130907Z-ir-test-harmony-650-an-activity-s-start-and-end-run-a-sequence.json',
  h650_sequence_pause_first_document: 'bench/documents/sequence-pause-first-650/h650-sequence-pause-first.json',
  h650_sequence_pause_first_run: 'bench/records/20261130T132900Z-ir-test-harmony-650-a-start-s-sequence-that-opens-with-a-pause.json',
  h650_combined_document: 'bench/documents/combined-650/h650-combined.json',
  h650_combined_run: 'bench/records/20261130T133830Z-ir-test-harmony-650-keys-chosen-steps-at-a-start-and-an-end-a-repeat-count-and-an-activity-switched-off.json',
  h650_combined_monitor_log: 'bench/records/20261130T1336Z-ir-monitor.jsonl',
  h650_repeat_count_document: 'bench/documents/repeat-count-650/h650-repeat-count.json',
  h650_repeat_count_run: 'bench/records/20261130T134911Z-ir-test-harmony-650-a-device-s-repeat-count-of-5.json',
  h650_repeat_count_monitor_log: 'bench/records/20261130T1343Z-ir-monitor.jsonl',
  h650_removals_document: 'bench/documents/removals-650/h650-removals.json',
  h650_removals_run: 'bench/records/20261130T141218Z-ir-test-harmony-650-a-device-and-an-activity-removed-and-two-delays-stated.json',
  h650_removals_monitor_log: 'bench/records/20261130T1408Z-ir-monitor.jsonl',
  // The same session's three runs on the spare Harmony One: the test setup the three documents were made from, with its
  // build beside it; an activity's start and end running a sequence, its document, the run and the monitor's log of the
  // session, which also holds a first try stopped in its preamble; keys chosen, steps at a start and an end, a repeat
  // count and an activity switched off, its document, the run and the log; and the removals run and its log, whose
  // document is `one_spare_removals_document` and which started the switched off activity again. The builds and the sync journals
  // are read beside the documents. Read by `packages/bench/test/harmony-one/one-combined-runs.test.ts`.
  one_spare_test_document: 'bench/documents/fast-sync-one/one-test.json',
  one_spare_sequence_step_document: 'bench/documents/sequence-step-one/one-sequence-step.json',
  one_spare_sequence_step_run: 'bench/records/20261130T142328Z-ir-test-spare-harmony-one-an-activity-s-start-and-end-run-a-sequence.json',
  one_spare_sequence_step_monitor_log: 'bench/records/20261130T1420Z-ir-monitor.jsonl',
  one_spare_combined_document: 'bench/documents/combined-one/one-combined.json',
  one_spare_combined_run: 'bench/records/20261130T142851Z-ir-test-spare-harmony-one-keys-chosen-steps-at-a-start-and-an-end-a-repeat-count-and-an-activity-switched-off.json',
  one_spare_combined_monitor_log: 'bench/records/20261130T1424Z-ir-monitor.jsonl',
  one_spare_removals_run: 'bench/records/20261130T143549Z-ir-test-spare-harmony-one-a-device-and-an-activity-removed-and-a-power-on-delay-stated.json',
  one_spare_removals_monitor_log: 'bench/records/20261130T1432Z-ir-monitor.jsonl',
  // The removals setup with a delay after an input change, a delay between commands, a key given a sequence and a device
  // key given nothing: the document, the bench run and the monitor's log it was filed from, which holds the learns before
  // it in the same session. The build is read beside the document. Read by
  // `packages/bench/test/harmony-600-650-700/keys-and-delays-runs.test.ts`.
  h650_three_runs_document: 'bench/documents/three-runs-650/h650-three-runs.json',
  h650_three_runs_run: 'bench/records/20261201T080812Z-ir-test-harmony-650-a-delay-after-an-input-change-a-delay-between-commands-a-key-given-a-sequence-and-a-device-key-given-nothing.json',
  h650_three_runs_monitor_log: 'bench/records/20261130T1853Z-ir-monitor.jsonl',
  // A code the 650 learned off the KPN box's own remote, given to the KPN's Channel Up and sent by the unit: the document
  // the unit held before and its build beside it, the document with the learned code, the learn that kept the code, the
  // bench run and the monitor's log. Read by `packages/bench/test/harmony-600-650-700/learned-channel-up-runs.test.ts`.
  h650_learned_document: 'bench/documents/learned-650/h650-learned.json',
  h650_learned_channel_up_document: 'bench/documents/learned-650/h650-learned-channel-up.json',
  h650_learn_kpn_channel_up_run: 'bench/records/20261201T122219Z-h650-learn-run.json',
  h650_learned_channel_up_run: 'bench/records/20261201T123841Z-ir-test-harmony-650-the-kpn-s-channel-up-learned-off-its-own-remote.json',
  h650_learned_channel_up_monitor_log: 'bench/records/20261201T1232Z-ir-monitor.jsonl',
  // The same learned Channel Up on its usual keys by the KPN's role, TV kijken's Channel Up and Skip and the KPN's Skip
  // in device mode: the document, the bench run and the monitor's log it was filed from. Read by
  // `packages/bench/test/harmony-600-650-700/learned-key-runs.test.ts`.
  h650_learned_key_document: 'bench/documents/learned-650/h650-learned-key.json',
  h650_learned_key_run: 'bench/records/20261201T140258Z-ir-test-harmony-650-a-learned-channel-up-on-its-usual-keys-by-the-kpn-s-role.json',
  h650_learned_key_monitor_log: 'bench/records/20261201T1356Z-ir-monitor.jsonl',
  // The KPN's learned Channel Up given its held run, on the Harmony 650 and the Harmony 300, held down and pressed
  // briefly: each unit's document and its build beside it, the one bench run of both and the monitor's log. Read by
  // `packages/bench/test/learning/learned-held-runs.test.ts`.
  h650_learned_held_document: 'bench/documents/learned-650/h650-learned-held.json',
  h300_learned_held_document: 'bench/documents/learned-300/h300-learned-held.json',
  learned_held_run: 'bench/records/20261204T092055Z-ir-test-harmony-650-and-300-a-learned-channel-up-held-down.json',
  learned_held_monitor_log: 'bench/records/20261204T0657Z-ir-monitor.jsonl',
  // A device made of codes the Harmony 650 learned, Old TV, sent from its device mode: the document and its build beside
  // it, the bench run and the monitor's log, the same file as the held run's. Read by
  // `packages/bench/test/harmony-600-650-700/learned-device-runs.test.ts`.
  h650_learned_device_document: 'bench/documents/learned-650/h650-learned-device.json',
  h650_learned_device_run: 'bench/records/20261204T093451Z-ir-test-harmony-650-a-device-made-of-learned-codes.json',
  h650_learned_device_monitor_log: 'bench/records/20261204T0657Z-ir-monitor.jsonl',
  // The first learn on each of four more models, the KPN box's Channel Up off its own remote: the run of the bench
  // Harmony 600, the Harmony 700, the Harmony 665 and the spare Harmony One, each naming its session files beside it.
  // Read by `packages/bench/test/learning/first-learns-runs.test.ts`.
  h600_learn_kpn_channel_up_run: 'bench/records/20261201T161528Z-h600-learn-run.json',
  h700_learn_kpn_channel_up_run: 'bench/records/20261201T162012Z-h700-learn-run.json',
  h665_learn_kpn_channel_up_run: 'bench/records/20261201T162246Z-h665-learn-run.json',
  one_spare_learn_kpn_channel_up_run: 'bench/records/20261201T162709Z-one_spare-learn-run.json',
  // And the first learn on the Harmony 300 and on the Harmony 350, over the file protocol, the same key off the same
  // remote: each run, naming its two session files and its journal beside it. Read by the same test.
  h300_learn_kpn_channel_up_run: 'bench/records/20261201T164724Z-h300-learn-run.json',
  h350_learn_kpn_channel_up_run: 'bench/records/20261201T165016Z-h350-learn-run.json',
  // The code the Harmony 300 learned there, given to the KPN's Channel Up and sent by the unit: the document with the
  // learned code and its build beside it, the bench run and the monitor's log; the document before is
  // `h300_held_input_document`. And the KPN box's own remote as the same receiver heard it, during the Harmony 650's
  // learn test of that key: the test's run and the monitor's log. Read by
  // `packages/bench/test/harmony-300-350/learned-channel-up-runs.test.ts`.
  h300_learned_channel_up_document: 'bench/documents/learned-300/h300-learned-channel-up.json',
  h300_learned_channel_up_run: 'bench/records/20261203T131808Z-ir-test-harmony-300-the-kpn-s-channel-up-learned-off-its-own-remote.json',
  h300_learned_channel_up_monitor_log: 'bench/records/20261203T1048Z-ir-monitor.jsonl',
  // The code the Harmony 350 learned there, the same change on its held key setup: the document with the learned code
  // and its build beside it, the bench run and the monitor's log, the same file as the 300's, whose session it shares;
  // the document before is `h350_held_key_document`. Read by the same test.
  h350_learned_channel_up_document: 'bench/documents/learned-350/h350-learned-channel-up.json',
  h350_learned_channel_up_run: 'bench/records/20261203T133818Z-ir-test-harmony-350-the-kpn-s-channel-up-learned-off-its-own-remote.json',
  h350_learned_channel_up_monitor_log: 'bench/records/20261203T1048Z-ir-monitor.jsonl',
  // The code the Harmony 600, 665 and 700 and the spare Harmony One each learned there, given to the KPN's ChannelUp
  // of each unit's setup: each document with its build beside it, the documents before with theirs, and the one bench
  // run of all four with the monitor's log, the same file as the 300's, whose session it shares. Read by
  // `packages/bench/test/harmony-600-650-700/learned-channel-up-600-665-700-runs.test.ts` and
  // `packages/bench/test/harmony-one/one-learned-channel-up-runs.test.ts`.
  h600_learned_channel_up_document: 'bench/documents/learned-600/h600-learned-channel-up.json',
  h665_learned_channel_up_document: 'bench/documents/learned-665/h665-learned-channel-up.json',
  h700_learned_channel_up_document: 'bench/documents/learned-700/h700-learned-channel-up.json',
  one_spare_learned_channel_up_document: 'bench/documents/learned-one/one-learned-channel-up.json',
  h600_activity_keys_document: 'bench/documents/activity-keys-600/h600-activity-keys.json',
  h665_activity_keys_document: 'bench/documents/activity-keys-665/h665-activity-keys.json',
  h700_activity_keys_document: 'bench/documents/activity-keys-700/h700-activity-keys.json',
  one_spare_removals_document: 'bench/documents/removals-one/one-removals.json',
  learned_channel_up_four_units_run: 'bench/records/20261203T143534Z-ir-test-the-600-665-700-and-spare-one-the-kpn-s-channel-up-each-learned-off-its-own-remote.json',
  learned_channel_up_four_units_monitor_log: 'bench/records/20261203T1048Z-ir-monitor.jsonl',
  kpn_channel_up_original_run: 'bench/records/20261201T122206Z-ir-test-harmony-650-learning-the-kpn-s-channel-up.json',
  kpn_channel_up_original_monitor_log: 'bench/records/20261201T1108Z-ir-monitor.jsonl',
  // The bench Harmony 700 as it arrived, in safe mode: both internal program memory pages,
  // whose application at 0x9000 fails its checksum with the 1 KiB page at 0x10000 erased, and the
  // external flash below its configuration, whose staged application at 0x000000 verifies. The same two
  // pages read again after a Harmony Desktop sync are byte identical, so that sync wrote no application
  // into the processor. External flash was first read after it, so what it wrote there is not known.
  h700_internal_fe: '20260929T1243Z-h700-internal-fe-region.bin',
  h700_internal_ff: '20260929T1243Z-h700-internal-ff-region.bin',
  h700_staging_region: '20260929T1323Z-h700-staging-region.bin',
  h700_after_hd_internal_fe: '20260929T1315Z-h700-after-hd-internal-fe-region.bin',
  h700_after_hd_internal_ff: '20260929T1315Z-h700-after-hd-internal-ff-region.bin',
  // And after `reinstall-firmware.ts` asked it to install its own staged image: the page at 0x10000
  // restored and nothing else changed.
  h700_repaired_internal_fe: '20260929T1345Z-h700-repaired-internal-fe-region.bin',
  h700_repaired_internal_ff: '20260929T1345Z-h700-repaired-internal-ff-region.bin',
  // Either side of a Harmony Desktop sync with the remote running 2.5: the firmware and
  // the staging chip untouched, and two records appended to the settings store in page 0xFF.
  h700_prehd_internal_fe: '20260929T1422Z-h700-prehd-internal-fe-region.bin',
  h700_prehd_internal_ff: '20260929T1422Z-h700-prehd-internal-ff-region.bin',
  h700_prehd_staging_region: '20260929T1422Z-h700-prehd-staging-region.bin',
  h700_posthd_internal_fe: '20260929T1426Z-h700-posthd-internal-fe-region.bin',
  h700_posthd_internal_ff: '20260929T1426Z-h700-posthd-internal-ff-region.bin',
  h700_posthd_staging_region: '20260929T1426Z-h700-posthd-staging-region.bin',
  // The staging region blank after a stage run stopped past its erase, then the unit
  // after 2.8 was staged and installed, its application the 2.8 image and nothing else changed.
  h700_after_failed_stage_region: '20260929T1538Z-h700-after-failed-stage-region.bin',
  h700_28_internal_fe: '20260929T1541Z-h700-28-internal-fe-region.bin',
  h700_28_internal_ff: '20260929T1541Z-h700-28-internal-ff-region.bin',
  h700_28_staging_region: '20260929T1541Z-h700-28-staging-region.bin',
  // Its configuration region read on 2.8, from 0x030000: the compare base for the 700's first block
  // written back unchanged, excluded from the corpus like the 650's regions.
  h700_28_config_region: '20260929T1541Z-h700-28-config-region-region.bin',
  // The Harmony 600's configuration region from 0x030000 to the 0x200000 ceiling, read before
  // anything was written to it, and the compare base for its first block rehearsal. Its container
  // is `h600_config` exactly, which is why it is out of the corpus.
  h600_config_region: '20261001T0900Z-h600-config-region-region.bin',
  // The whole external flash before, the rehearsal's own output for block 0x030000,
  // and the two reads after it in a new session, the region and the 192 KiB below it.
  h600_external_region: '20261001T0859Z-h600-external-region.bin',
  h600_internal_fe_region: '20261001T0857Z-h600-internal-fe-region.bin',
  h600_internal_ff_region: '20261001T0857Z-h600-internal-ff-region.bin',
  h600_rehearsal_log: '20261001T0908Z-h600-block-030000-rehearsal-run.log',
  h600_after_rehearsal_region: '20261001T0910Z-h600-after-rehearsal-config-region-region.bin',
  h600_after_rehearsal_low: '20261001T0910Z-h600-after-rehearsal-low-region.bin',
  // After the KPN box's power on delay was raised from 15 to 45 tenths: two bytes moved.
  h600_kpn45_region: '20261001T0948Z-h600-kpn45-config-region-region.bin',
  // The region after it was put back, the same SHA-256 as before the first write, and the two write
  // journals, copied out of `work/plan-L6/`.
  h600_kpn15_restored_region: '20261001T1027Z-h600-kpn15-restored-config-region-region.bin',
  h600_kpn45_write_log: '20261001T0945Z-h600-kpn45-write-run.log',
  h600_kpn15_restore_write_log: '20261001T1024Z-h600-kpn15-restore-write-run.log',
  // The state variable bank over USB: after the raise, after a battery pull, after the revert.
  h600_ram_after_kpn45: '20261001T1030Z-h600-ram-e00-after-kpn45.txt',
  h600_ram_after_battery_pull: '20261001T1045Z-h600-ram-e00-after-battery-pull.txt',
  h600_ram_after_restore: '20261001T1100Z-h600-ram-e00-after-restore.txt',
  // The bench test before and after the raise, and the monitor logs each run's frames are in.
  // The bench Harmony 350's TV power on delay heard at 3 s and at 10 s. **The first
  // file is named for 10 s and holds the 3 s run**: the remote held `work/350-delay/after.bin` while the
  // 10 s test was started, so its own verdict on the gap failed and the gap it measured is the 3 s one.
  // The bench 350's device keys pressed, AVR/Game then Volume Up and TV/Media then Volume Up.
  h350_device_keys_ir: '20261030T112024Z-ir-test-harmony-350-which-device-each-device-key-selects.json',
  // Every key of the bench 350 pressed in the TV's and the receiver's modes, on
  // `work/350-delay/before.bin`; the favourite that sends and the arrow pair are read out of it.
  h350_keys_ir: '20261030T142422Z-ir-test-harmony-350-every-key-in-the-tv-s-and-the-receiver-s-modes.json',
  // Logitech's compile of the test setup on the bench 350, run twice. **The first run's
  // stored verdicts are not the result**: the bench server was started before `BENCH_CONFIGS` named that
  // compile, so no frame was matched against it and seven steps failed. The second ran after a restart and
  // its stored verdicts pass; `packages/bench/test/harmony-300-350/setup350.test.ts` matches both runs' pulses again and
  // judges each step afresh. A run of the same name between the two reached only step 1 and is not named.
  h350_logitech_setup_ir: 'bench/records/20261031T111033Z-ir-test-harmony-350-logitech-s-compile-of-the-test-setup.json',
  h350_logitech_setup_ir_2: 'bench/records/20261031T112340Z-ir-test-harmony-350-logitech-s-compile-of-the-test-setup.json',
  // Every key of the bench Harmony 300 pressed on `work/300-every-key/every-key.bin`, its
  // own configuration with every key the TV's map left unbound sending Info. Then every key
  // pressed in the TV's and the KPN box's modes on its own configuration, `h300_programmed_config`. **Four
  // stored verdicts of the second fail on the test's wording, not on the remote**: the steps named the US
  // printing and the unit is the European one, so the colour keys and the favourites were pressed in
  // another order. `packages/bench/test/harmony-300-350/keys300.test.ts` matches both runs' pulses again against the file each
  // unit held and holds every step to the presses the European printing implies.
  h300_every_key_ir: 'bench/records/20261031T125339Z-ir-test-harmony-300-every-key-sends-something.json',
  h300_keys_ir: 'bench/records/20261031T131916Z-ir-test-harmony-300-every-key-in-the-tv-s-and-the-kpn-s-modes.json',
  // Logitech's compile of the Harmony 350's test setup with firmware event 0xFF bound in key map
  // 0 (`work/300-event-ff/h350-compile-event-ff.bin`), on the bench Harmony 300. `h300_event_ff_ir` is the first run
  // of the 20 steps: groups 5 and 7 sent, while the long presses of the TV and DVD keys did not take, so the remote
  // stayed in the LG's and the Denon's modes. `h300_event_ff_ir_redo` is the first two steps done again, the TV's long press
  // taking and group 4 sending. `h300_event_ff_monitor` is the bench monitor's log; the last Denon Volume Up and the
  // Switch's Input 1, group 6, at 08:57:25 to 08:57:35 UTC on 1 November 2026, are step 6 done live. **The monitor
  // log also holds three pulse fragments that match every code**: a test reads only frames of more than 20 pulses.
  // `packages/bench/test/harmony-300-350/eventff300.test.ts` matches the pulses again against the patched file.
  h300_event_ff_ir: 'bench/records/20261101T083956Z-ir-test-harmony-300-logitech-s-compile-of-the-harmony-350-s-test-setup.json',
  h300_event_ff_ir_redo: 'bench/records/20261101T085419Z-ir-test-harmony-300-logitech-s-compile-of-the-harmony-350-s-test-setup.json',
  h300_event_ff_monitor: 'bench/records/20261031T1211Z-ir-monitor.jsonl',
  // The same file on the bench Harmony 350, a two step check (`packages/bench/irtests/done/350-event-ff-check.json`): the
  // entry is harmless on a build that never raises 0xFF. Read by `packages/bench/test/harmony-300-350/eventff300.test.ts`.
  h350_event_ff_ir: 'bench/records/20261101T090605Z-ir-test-harmony-350-logitech-s-compile-with-event-0xff-bound.json',
  // The empty configuration built from nothing (`work/setups/h350-empty/empty-350.bin`) on the
  // bench Harmony 350, its seven steps pressed (`packages/bench/irtests/done/350-5-1-5-empty.json`), and the monitor's
  // log covering the same window. Read by `packages/config/test/families/harmony-300-350/noscreenemptyunit.test.ts`.
  h350_empty_ir: 'bench/records/20261101T124100Z-ir-test-harmony-350-the-empty-configuration-built-from-nothing.json',
  h350_empty_monitor: 'bench/records/20261031T1211Z-ir-monitor.jsonl',
  // The final build from nothing (`work/setups/h350-test/from-nothing-5.4.bin`, event 0xFF bound)
  // on the bench Harmony 350 and then on the bench Harmony 300, the same fifteen steps worded for each printing. Read by
  // `packages/config/test/families/harmony-300-350/noscreenfinalunits.test.ts`.
  h350_final_ir: 'bench/records/20261102T063358Z-ir-test-harmony-350-the-final-test-setup-with-event-0xff-bound.json',
  h300_final_ir: 'bench/records/20261102T064721Z-ir-test-harmony-300-the-final-test-setup-with-event-0xff-bound.json',
  // An input that holds a key and steps, on the bench Harmony 300: the test setup with a Philips television whose
  // Satellite input is Source, a pause, Up held, Down and OK, synced through the adoption record, and the bench run.
  // Its build is read beside the document, by its path in the lab. Read by
  // `packages/bench/test/harmony-300-350/heldinput300.test.ts`.
  h300_held_input_document: 'bench/documents/held-input-300/h300-held-input.json',
  h300_held_input_run: 'bench/records/20261128T090523Z-ir-test-harmony-300-an-input-that-holds-a-key-and-steps.json',
  // A held key's wait and pace tuned in a document, on the bench Harmony 350: the test setup with the Denon's VolumeUp
  // waiting 600 ms before it repeats and then repeating every 200 ms, synced through the adoption record, the bench
  // run on it and the monitor's log of that session. Its build is read beside the document. Read by
  // `packages/bench/test/harmony-300-350/heldkey350.test.ts`.
  h350_held_key_document: 'bench/documents/held-key-350/h350-held-key.json',
  h350_held_key_run: 'bench/records/20261128T181143Z-ir-test-harmony-350-a-held-key-s-wait-and-pace.json',
  h350_held_key_monitor_log: 'bench/records/20261128T1809Z-ir-monitor.jsonl',
  h350_delay_ir_3s: '20261030T094935Z-ir-test-harmony-350-the-tv-s-power-on-delay-at-10-s.json',
  h350_delay_ir_10s: '20261030T095433Z-ir-test-harmony-350-the-tv-s-power-on-delay-at-10-s.json',
  h600_delay_ir_before: 'bench/records/20261001T093603Z-ir-test-harmony-600-the-kpn-box-s-power-on-delay.json',
  h600_delay_ir_after: 'bench/records/20261001T100643Z-ir-test-harmony-600-the-kpn-box-s-power-on-delay.json',
  h600_delay_ir_monitor_before: 'bench/records/20261001T0934Z-ir-monitor.jsonl',
  h600_delay_ir_monitor_after: 'bench/records/20261001T0940Z-ir-monitor.jsonl',
  // The settings store read over USB: the first run, which refused the first reply on a
  // status byte this library had misread, and the run after the correction, 41 of 41 agreeing.
  h600_settings_read_refused: '20261001T1300Z-h600-settings-read.txt',
  h600_settings_read: '20261001T1310Z-h600-settings-read.txt',
  // The store's two blocks before and after the KPN box's saved delay was cleared over USB, and the
  // write's journal. The two names above sort after these and were read before them: their
  // stamps are labels, not the time of the read.
  h600_settings_before_clear: 'bench/records/20261001T1306Z-h600-settings-before.bin',
  h600_settings_after_clear: 'bench/records/20261001T1306Z-h600-settings-after.bin',
  h600_settings_clear_journal: '20261001T1306Z-h600-settings-journal.txt',
  // After the battery pull that followed the clear: the bench test, the variable bank and the store.
  // Its frames are in the monitor log of the second run that heard the saved delay override the
  // configuration's, still being appended to.
  h600_delay_ir_cleared: '20261001T134324Z-ir-test-harmony-600-the-kpn-box-s-power-on-delay.json',
  h600_ram_after_clear: '20261001T1400Z-h600-ram-e00-after-clear.txt',
  h600_settings_read_after_start: '20261001T1401Z-h600-settings-read-after-start.txt',
  // The configuration's delay raised to 45 again with nothing saved over it, heard, and put back.
  h600_kpn45_second_write_log: '20261001T1420Z-h600-kpn45-second-write-run.log',
  h600_delay_ir_kpn45_heard: '20261001T140541Z-ir-test-harmony-600-the-kpn-box-s-power-on-delay.json',
  h600_ram_after_kpn45_second: '20261001T1440Z-h600-ram-e00-after-kpn45-second.txt',
  h600_kpn15_second_restore_log: '20261001T1442Z-h600-kpn15-second-restore-write-run.log',
  // The Harmony 650 programmed through MyHarmony with the same Panasonic television as the 600, its whole
  // configuration read over USB, and that account record's power settings for every device on it:
  // the television's PowerOn and PowerOff held for 1000 ms and no other device's held.
  h650_panasonic_config: '20261001T1434Z-h650-panasonic-config.bin',
  h650_panasonic_account_features: '20261001-h650-account-power-features.json',
  // And the catalogue's own features for that model, copied the way MyHarmony's add device flow does.
  h650_panasonic_catalogue_features: 'CopyFeaturesFromGlobalDevice_219481.json',
  // And that catalogue entry's own timing record, read off the service the same day.
  h650_panasonic_catalogue_device: 'GlobalDeviceManager_GetGlobalDevices.json',
  // Logitech's own compiles of the first test account's Harmony 700 and Harmony 650 records with five
  // catalogue devices added for the purpose, each holding a power press for a stated time.
  h700_power_hold_compile: '20261002-h700-power-hold-compile.EzHex',
  h650_power_hold_compile: '20261002-h650-power-hold-compile.EzHex',
  // Two more rounds of the same: five families on the 700 and 650 records, then three devices
  // in the Panasonic television's own family on the 700, each round's devices removed again.
  h700_power_hold_compile_2: '20261002-h700-power-hold-2-compile.EzHex',
  h650_power_hold_compile_2: '20261002-h650-power-hold-2-compile.EzHex',
  h700_power_hold_compile_3: '20261002-h700-power-hold-3-compile.EzHex',
  // A fourth: three devices on the 700, each chosen so that each reading of the frame count predicted,
  // on one device, a count the other two did not.
  h700_power_hold_compile_4: '20261002-h700-power-hold-4-compile.EzHex',
  // The Panasonic television's original remote, power taps and holds, as the bench infrared monitor heard
  // them, cut out of its running log so the window cannot grow.
  panasonic_original_remote_power: 'bench/records/20261002T1148Z-panasonic-original-remote-power.jsonl',
  // A bench run timing how long the Panasonic's Power must be held to switch it on, from its own remote
  // and from the Harmony 650, and that run's slice of the monitor log.
  panasonic_power_threshold_run: 'bench/records/20261002T115945Z-ir-test-panasonic-television-how-long-must-power-be-held-and-what-the-harmony-650-sends.json',
  panasonic_power_threshold_frames: 'bench/records/20261002T1159Z-panasonic-power-threshold.jsonl',
  // The same region read after block 0x030000 was written back unchanged.
  h700_after_rehearsal_region: '20260929T1923Z-h700-after-rehearsal-config-region-region.bin',
  // And the rehearsal's own output for that write, which is the only record that it erased.
  h700_rehearsal_log: '20260929T1922Z-h700-block-030000-rehearsal-run.log',
  // The same region after the 700's first real configuration write, the Denon's power on delay from
  // 60 to 90 tenths: two bytes differ from the read above. The compare base for putting it back.
  h700_delay90_region: '20261001T0758Z-h700-delay90-region.bin',
  // The 700's Denon power on delay write: the writer's own output for the raise to 90
  // tenths, for the revert's first attempt that stopped on a read after its first erase, and for
  // the rerun that completed it; the region read after the revert, byte for byte the read before
  // the raise; and the three infrared test runs, before, after and restored.
  h700_delay90_write_log: '20261001T0756Z-h700-delay90-write-run.log',
  h700_delay60_stopped_log: '20261001T0810Z-h700-delay60-restore-stopped-run.log',
  h700_delay60_write_log: '20261001T0811Z-h700-delay60-restore-write-run.log',
  h700_delay60_restored_region: '20261001T0813Z-h700-delay60-restored-region.bin',
  h700_delay_ir_before: '20261001T073229Z-ir-test-harmony-700-the-denon-s-power-on-delay.json',
  h700_delay_ir_after: '20261001T080353Z-ir-test-harmony-700-the-denon-s-power-on-delay.json',
  h700_delay_ir_restored: '20261001T081524Z-ir-test-harmony-700-the-denon-s-power-on-delay.json',
  // The bench's monitor log of that day, every frame with the receiver's own durations and gaps.
  h700_delay_ir_monitor: '20261001T0625Z-ir-monitor.jsonl',
  // The 650's internal page 0xFE, whose safe mode image carries the same install routine.
  h650_internal_fe: '20260927T0840Z-h650-internal-fe-region.bin',
  // Three snapshots of the 650's state variables across an activity and a bare restart.
  h650_ram_activity_restart: '20260927T1150Z-h650-ram-activity-restart.bin',
  // The 650's data memory 0x000..0xDFF before and after a third bare restart.
  h650_ram_across_restart: '20260927T1210Z-h650-ram-across-restart.bin',
  // The 650's data memory bank 0xE00..0xEFF before and after a fourth bare restart, at rest.
  h650_bank_e_across_restart: '20260927T1320Z-h650-bankE-across-restart.bin',
  // The arch 9 safe mode container, cut out of the 525's own firmware region at flash 0x818000. It
  // is kept out of the corpus because it contradicted six corpus claims; five of them have since been
  // read, so what is left is base slot 1's extent and the log area's range, both recorded rather than
  // asserted. It is the only container
  // whose font sets do not start at code 1, which is what made that field readable at all.
  h525_safemode_ahcm: '20260808-harmony-525-safemode-ahcm.bin',
  arch8_config_a: 'Update.EZHex',
  arch8_config_b: 'Update-1.EZHex',
  arch8_config_c: 'Update-2.EZHex',
  arch8_config_d: 'Update-3.EZHex',
  // Two of the eleven configs kkong42 posted on 10 August 2026. Deliberately in IMAGES and not in
  // CONTAINERS: they are here as headers to check a skin against, and adding them to the corpus
  // would move every coverage figure in one commit with the reading of them unexamined. The 885 is
  // the case that breaks the tie, since 0x0F reads as 15 under either rule and 0x11 does not. The
  // 890 is arch 10, a fourth format version and 23 pointer slots.
  arch8_config_885: 'H885-LivingRoom.EZHex',
  // The 880 config with a written description behind it, issue 18: four devices, four activities and
  // the custom buttons of each. The first labelled arch 8 sample, so it is the one the inventory
  // reader is checked against.
  arch8_config_880: 'H880-Bedroom.EZHex',
  h890_config: 'H890-Bedroom-1.EZHex',
  // The Harmony 895, arch 10, contributed as issue 34 on 25 August 2026 and the **first arch 10
  // sample whose contents its owner stated**: six devices and five activities, named in the issue.
  // That makes it the calibration case the slot mapping search never had: it shows the Harmony 890
  // and 895's layout is not the base layout with insertions. Read 2 of five, the consensus: reads 2, 4
  // and 5 are byte identical where 1 and 3 differ, which is an arch 10 read's duplicated 54 byte chunks
  // being mitigated by reading five times.
  h895_config: 'H895-Read-2.EZHex',
  // A second read of the same remote, ten hours later. Its container is byte identical and the file is
  // 594 bytes shorter, all of it trailing slack past the trailer, so this is what a **stable** arch 10
  // read looks like and it is the control for the pair below.
  h890_config_rescan: 'H890-Bedroom-1-New.EZHex',
  // The second 890, here for being **inconsistent with itself**: its header declares an end 864 bytes
  // before its own end marker, and its trailer checksum does not recompute under any extent tried. It
  // is what turned the circular base check into one that can fail.
  h890_config_2: 'H890-Bedroom-2.EZHex',
  // A second read of **that** remote, and the pair is the finding: this one puts the end marker 108
  // bytes past the declared end where the first put it 864, and recomputes a different checksum, while
  // both declare the same header, the same 23 pointers and the same clock record byte for byte. So it
  // is one config read twice, and what separates the reads is **whole 54 byte chunks duplicated**, 16
  // in the first and 2 in this one, with nothing lost. Remove them and this file verifies.
  h890_config_2_rescan: 'H890-Bedroom-2-New.EZHex',
  // Three more reads of the same remote, contributed after the duplicated chunks were described,
  // which is what makes them an out of sample test: 11, 13 and 17 chunks over the config where the
  // prediction was a whole number and nothing else. All three are damaged and all three repair to the
  // same 396225 bytes. The extension is the contributor's own typo, left as sent.
  h890_config_2_redump_1: 'H890-Bedroom-2-Redump-1.EZHez',
  h890_config_2_redump_2: 'H890-Bedroom-2-Redump-2.EZHez',
  h890_config_2_redump_3: 'H890-Bedroom-2-Redump-3.EZHez',
  one_config: 'harmony-one-programmed-config.EZHex',
  one_config_unprogrammed: 'harmony-one-config.EZHex',
  h600_config: 'harmony-600-programmed-config.EZHex',
  h700_config: 'harmony700.EZHex',
  h700_config_2: 'harmony700-2.EZHex',
  // Two Harmony 650 configurations posted by two other owners as harmony-decompiler issues 36 and 8,
  // read for the key calibration of an activity's key map only: activities set up by people
  // outside this project, on the model the bench compiles for.
  h650_issue36_config: 'H650-Config.EZHex',
  h650_issue8_config: 'Harmony_650.EZHex',
  // The first harvest compile, the Denon AVR-X4800H and the LG OLED65G26LA on a test account's Harmony
  // One record, and the same two devices on its Harmony 650 record, with no activity.
  // Copies of `work/harvest/first-run` and `check-650`'s `compile-001-Result.EzHex` under a name of
  // their own, since every harvest compile carries that name.
  harvest_one_two_devices: 'harvest-one-two-devices.EzHex',
  harvest_650_two_devices: 'harvest-650-two-devices.EzHex',
  // The three harvest compiles of `work/harvest/families-one`, infrared families on a test account's
  // Harmony One record, seven catalogue devices among them, copied under names of their
  // own as the first one was. Registered to show that a Harmony One device's power on delay is the catalogue's.
  harvest_one_families_1: 'harvest-one-families-1.EzHex',
  harvest_one_families_2: 'harvest-one-families-2.EzHex',
  harvest_one_families_3: 'harvest-one-families-3.EzHex',
  // Two remotes given by a friend and now ours: a Harmony One with a dead display as it came and after
  // a legacy setup was synced onto it, and a Harmony 525 as it came.
  // `dumps/danny/harmony-one-friend/` and `harmony-525-friend/`.
  one_friend_asfound_config: 'one-friend-asfound-config.bin',
  one_friend_legacy_sync_config: 'one-friend-legacy-sync-config.bin',
  h525_friend_asfound_config: 'h525-friend-asfound-config.bin',
  // A Harmony 515 received from onyiaic, as it came, 3 November 2026: the first unit of that model on
  // the bench, read only. `dumps/danny/harmony-515-onyiaic/`.
  h515_onyiaic_asfound_config: 'h515-onyiaic-asfound-config.bin',
  // The same unit's two stored firmware images, 64 KiB each from 0x810000 and 0x800000, and the two
  // images kkong42 posted for a Harmony 515 as harmony-decompiler issue 35, byte identical to them.
  h515_application_firmware: '20261103T1517Z-h515-fw-application-region.bin',
  h515_safemode_firmware: '20261103T1517Z-h515-fw-safemode-region.bin',
  h515_contributed_application: 'H515-Firmware.bin',
  h515_contributed_safemode: 'H515-Safemode.bin',
  // The same unit's configuration region, 0x820000 to 0x870000, read twice and identical, 13 November 2026.
  h515_region: '20261113T0925Z-h515-region-region.bin',
  h515_region_2: '20261113T0925Z-h515-region-2-region.bin',
  // A Harmony 555, second hand, as it came, 19 November 2026: the first unit of that model on the bench, read
  // only. `dumps/danny/harmony-555-asfound/`.
  h555_asfound_config: 'h555-asfound-config.bin',
  // The same unit's two stored firmware images, 64 KiB each from 0x810000 and 0x800000, and the two images kkong42
  // posted for a Harmony 555 as harmony-decompiler issue 42: the applications byte identical, the safe mode images
  // two builds. `tests/harmony_5xx/test_harmony_555.py`.
  h555_application_firmware: '20261119T0608Z-h555-application-firmware-region.bin',
  h555_safemode_firmware: '20261119T0608Z-h555-safemode-firmware-region.bin',
  h555_contributed_application: 'H555-Firmware.bin',
  h555_contributed_safemode: 'H555-Safemode.bin',
  // The same unit's configuration region, 0x820000 to 0x870000, read twice and identical, 19 November 2026.
  h555_region: '20261119T0608Z-h555-region-region.bin',
  h555_region_2: '20261119T0608Z-h555-region-2-region.bin',
  // A Harmony 665, our own remote, as it was when it reached the bench: the first unit of that model, read only.
  // `dumps/danny/harmony-665-asfound/`.
  h665_asfound_config: 'h665-asfound-config.bin',
  // The same unit's whole external flash, 0x000000 to 0x200000, read twice and identical: the configuration at
  // 0x030000 and erased after it, the status screen library at 0x020000. Its first 48 bytes copy the identity
  // block's, so a test reads these two and prints nothing of them. `tests/harmony_600_650_700/test_harmony_665.py`.
  h665_flash: '20261125T1537Z-h665-flash-region.bin',
  h665_flash_2: '20261125T1539Z-h665-flash-2-region.bin',
  // The same unit's two pages of the processor's own flash, 0xFE0000 to 0x1000000, each read twice and identical,
  // and the application 0.5 cut out of them from program 0x9000 at the length its own header states, its checksum
  // verifying. Page 0xFF holds the identity block at +0xF400, so a test reads it and prints nothing of it.
  // `tests/harmony_600_650_700/test_harmony_665.py`.
  h665_internal_fe: '20261125T1624Z-h665-internal-fe-1-region.bin',
  h665_internal_fe_2: '20261125T1624Z-h665-internal-fe-2-region.bin',
  h665_internal_ff: '20261125T1624Z-h665-internal-ff-1-region.bin',
  h665_internal_ff_2: '20261125T1624Z-h665-internal-ff-2-region.bin',
  h665_code: '665-0.5-code-base0x9000.bin',
  // The same unit's configuration region, 0x030000 to the top of the flash, read twice and identical, and equal to the
  // whole flash read from 0x030000: the compare base a write to the unit is checked against and restores from.
  h665_config_region: '20261125T1819Z-h665-config-region-region.bin',
  h665_config_region_2: '20261125T1820Z-h665-config-region-2-region.bin',
  // The same region read twice again while the unit held our combined bench document, the compare base for putting its
  // own configuration back. Filed under these names, without the read's stamp, so they could be named before the read.
  h665_combined_on: 'h665-combined-on-region.bin',
  h665_combined_on_2: 'h665-combined-on-2-region.bin',
  // The spare Harmony One either side of a sync: a pair compiled to order by Logitech's service.
  one_spare_before_sync: 'one-spare-before-sync-config.bin',
  one_spare_after_sync: 'one-spare-after-sync-config.bin',
  // A third state of that same unit: a real Classic era configuration of ours,
  // imported into a MyHarmony account and synced onto it by Logitech's own software. **The richest
  // known answer sample here**, because the account behind it is one we hold credentials for, so
  // every device and activity name a reader extracts can be checked against what Logitech says the
  // account holds. Five devices and seven activities against the other three samples' three and two.
  // Out of the corpus wide lists like them.
  one_spare_myharmony: 'one-spare-myharmony-config.bin',
  // A fourth state of that same unit, read on 30 August 2026 **because the write rehearsal refused**:
  // the remote held a configuration none of the three above matches, six devices and 475 codes
  // against the newest one's five and 418, so something was added and synced onto it after 23 August
  // and nothing dumped it afterwards. Named here rather than left as an anonymous read because the
  // write rehearsal takes its dumps by name and this is the one it would put back. **That script is
  // deliberately not named here**: `packages/lab` is an instrument a blind reviewer may be handed,
  // where `packages/usb` is withheld whole, so a comment in this file pointing at the write path
  // widens what a reviewer sees. `TheWriteReviewWithholdListIsComplete` caught the first wording.
  one_spare_20260830: '20260830T1430Z-harmony-one-spare-config.bin',
  // The same unit read again **after** the first write this project ever performed: one
  // 64 KiB block of its own configuration erased and put back unchanged. It is byte
  // identical to `one_spare_20260830` and that identity is the whole point of keeping it, which is
  // also why it is excluded from the parseable population: counting it would count one configuration
  // twice. The verification read failed twice before it succeeded, which is unexplained.
  one_spare_after_first_write: '20260830T1618Z-harmony-one-spare-after-first-write-config.bin',
  // The same unit again, read on 1 September 2026 **after the first write that changed something**:
  // two power on delay operands raised, in one 64 KiB block, checksum neutral because both sit at
  // the same word parity. It differs from `one_spare_20260830` in exactly those two bytes and in
  // nothing else, which is what the read back established, so it is that configuration plus a known
  // edit rather than a new sample and it is excluded from the parseable population for the same
  // reason the row above is. It is named because the write rehearsal takes its dumps by name and,
  // the device having been changed, this is now the only image its byte compare can match.
  one_spare_20260901_delay: '20260901T0555Z-one-spare-20260831-delay-config.bin',
  // And the state after the **second** changing write, an hour later: the receiver's power on delay
  // raised from six seconds to ten, which is the change the bench could see, since the delay is per
  // device. Registered
  // for the same reason as the row above, which is the reason itself: after a write the remote
  // matches no dump, so the compare in front of the next write refuses until a fresh read exists, and
  // that includes the write that puts the original bytes back. Excluded from the parseable population
  // like the other two, being `one_spare_20260830` plus three known bytes.
  one_spare_20260901_denon: '20260901T0645Z-one-spare-denon-delay-config.bin',
  // The same unit read as a **region** rather than as a container, 1 September 2026, after the
  // revert put it back to `one_spare_20260830`. It runs from the config base to the end of the block
  // the container ends inside, `0x040000` to `0x1E0000`, and that extra 38036 bytes is the whole
  // point: an edit moves the trailer checksum, the checksum is in that last block, and a write
  // refuses a block its known good content does not cover. Its leading 1665900 bytes are byte
  // identical to `one_spare_20260830` and the rest reads as erased flash, which is the control that
  // makes it a second independent read rather than a new claim. Excluded from the parseable
  // population for the same reason the reads above are.
  one_spare_20260901_region: '20260901T084229Z-one-spare-region-0x40000-0x1e0000.bin',
  // **The first configuration this project's own codec produced and put on a remote.** It is
  // `one_spare_20260830` with one device's power on delay raised from six
  // seconds to ten, through `setPowerOnDelay` and `applyEdits`, so it differs in two bytes: the
  // operand, and the trailer checksum a megabyte further on that `applyEdits` restamped. Those two
  // land in different 64 KiB blocks, which is the measurement behind a same length edit costing two
  // erases. Read back off the remote afterwards and byte identical to the file that was sent.
  // Excluded from the parseable population like the other states of this unit.
  one_spare_written_by_us: '20260901T0851Z-one-spare-written-by-us-config.bin',
  // The same state read as a region, so the revert has known good content for both blocks. Its
  // leading bytes are `one_spare_written_by_us` exactly and its tail is unchanged from
  // `one_spare_20260901_region`, which together say the write reached those two bytes and nothing
  // else in 1703936. **This is the fourth region or container of one unit registered in a row**, and
  // that is a wart recorded rather than solved: a write invalidates the dump the next
  // one compares against, so the compare that makes a write recoverable is also what makes it one
  // way until a fresh read exists.
  one_spare_written_region: '20260901T091517Z-one-spare-written-region-0x40000-0x1e0000.bin',
  // The spare as the first write that added a device left it: the first candidate of the seventh
  // device composed onto a third page, byte for byte over its 1668321 bytes, then zero fill. The compare
  // base for the second write, which carries readable labels and a stamp.
  one_spare_plus_lg_region: '20260903T092929Z-one-spare-plus-lg-region-0x40000-0x1e0000.bin',
  // The state the second device write left the spare in: 24 of its 25 blocks hold
  // the second candidate and 0x70000 is erased flash. Read because the previous dump had stopped
  // being the unit's content, which is what the writer's compare refused on.
  one_spare_mixed_region: '20260903T104804Z-one-spare-mixed-region-0x40000-0x1e0000.bin',
  // The state the second device write left the spare in once it was finished: the
  // mixed region above with 0x70000 filled in, so its first 1668291 bytes are the second candidate
  // byte for byte. Read as the compare base for the first write to use the whole eight step
  // sequence, since the dump a write compares against is invalidated by that write.
  one_spare_plus_lg2_region: '20260903T172120Z-one-spare-plus-lg2-region-0x40000-0x1e0000.bin',
  // And the same unit after the first write to use the whole eight step sequence:
  // one power on delay raised, so it is the region above with two bytes different, the operand
  // and the trailer checksum, in two different erase blocks.
  one_spare_denon65_region: '20260903T174116Z-one-spare-denon65-region-0x40000-0x1e0000.bin',
  // And after the revert that was also the control separating the sequence's two steps: **byte for byte identical to
  // `one_spare_plus_lg2_region` over all 1703936 bytes**, which is why it is here rather than
  // being left out as a duplicate. The identity is the claim, and it is asserted.
  one_spare_reverted_region: '20260903T175608Z-one-spare-reverted-region-0x40000-0x1e0000.bin',
  // The region as it stands after the first activity write, read because that
  // write invalidated every dump a later one compares against: the remote no longer matches
  // `one_spare_reverted_region`, so this is the known good content for the next erase. Its
  // configuration is the one whose state table header is refused, its `wide` too small for the state
  // variables above it, so it is deliberately
  // **not** a sample of anything: it is the only artefact here holding a container this project
  // built and the remote will not run.
  one_spare_lg_activity_region: '20260907T1042Z-one-spare-lg-activity-region.bin',
  // And after the second activity write, read as the compare base for the third.
  // The configuration on it is the one whose power variable sits **above** `narrow`,
  // so like the entry above it holds a container this project built and the remote runs without
  // starting the device. Not a sample of anything: it is a known good baseline for an erase.
  one_spare_narrow_base: '20260908T1323Z-one-spare-narrow-base-region.bin',
  // And after the third activity write. **It is also the proof that a read like
  // this is unnecessary**: the previous region with the container overlaid equals this
  // read on all 1703936 bytes, so a write's compare base can be constructed rather than read.
  one_spare_probe_base: '20260908T1347Z-one-spare-probe-base-region.bin',
  one_spare_retarget_base: '20260908T1513Z-one-spare-retarget-base-region.bin',
  one_spare_paired_base: '20260908T1532Z-one-spare-paired-base-region.bin',
  // After the paired write, read as the compare base for the working screen write. It
  // equals `one_spare_paired_base` with the paired container laid over it, all 1703936 bytes.
  one_spare_screen_base: '20260924T1430Z-one-spare-screen-base-region-region.bin',
  // After the working screen write, the compare base for the power off write. It equals
  // `one_spare_screen_base` with that write's container laid over it, all 1703936 bytes.
  one_spare_poweroff_base: '20260924T1514Z-one-spare-poweroff-base-region-region.bin',
  // After the power off write and everything since, read as the compare base for the four page
  // activity menu write.
  one_spare_page4_base: '20260929T0533Z-one-spare-page4-base-region-region.bin',
  one_spare_track_start: '20261015T1122Z-one-spare-track-start-region.bin',
  // The same unit unchanged, read 28 blocks long because the configuration with our look outgrew the read above.
  one_spare_look_base: '20261016T1030Z-one-spare-look-base-region.bin',
  // The spare after the configuration with our look was written: the compare base for the next.
  one_spare_look_written: '20261016T1104Z-one-spare-look-written-region.bin',
  // The spare after the light timer test: the same configuration with timers 2 and 7 raised.
  one_spare_glow_written: '20261016T1131Z-one-spare-glow-written-region.bin',
  // The spare after the page key light write.
  one_spare_arrows_written: '20261016T1200Z-one-spare-arrows-written-region.bin',
  one_spare_bottom_written: '20261017T0858Z-one-spare-bottom-written-region.bin',
  one_spare_light60_written: '20261017T0944Z-one-spare-light60-written-region.bin',
  // The spare at 20 s without the Remote Assistant at start: the compare base for the write that
  // gave a composed device page's rows their click.
  one_spare_noassistant_written: '20261017T1106Z-one-spare-noassistant-written-region.bin',
  one_spare_tourfree_base: '20261023T0704Z-one-spare-tourfree-base-region.bin',
  one_spare_tourfree_written: '20261023T0909Z-one-spare-tourfree-written-region.bin',
  one_spare_pictures_written: '20261023T0947Z-one-spare-pictures-written-region.bin',
  one_spare_options_written: '20261023T1319Z-one-spare-options-written-region.bin',
  one_spare_lists_written: '20261023T1358Z-one-spare-lists-written-region.bin',
  one_spare_devlistfix_written: '20261023T1441Z-one-spare-devlistfix-written-region.bin',
  one_spare_pictures2_written: '20261023T1503Z-one-spare-pictures2-written-region.bin',
  one_spare_empty_written: '20261024T0822Z-one-spare-empty-written-region.bin',
  // What the spare held before a document was first synced to it, read on 14 November 2026: the compare base.
  one_spare_sync_base: '20261114T1507Z-one-spare-sync-base-region.bin',
  // And after it: the test setup with four keys chosen in a document, written by `syncDocument`.
  one_spare_sync_written: '20261114T1512Z-one-spare-sync-written-region.bin',
  // The document that sync wrote, the bench run on it and the monitor's log of that session.
  one_key_choices_document: 'bench/documents/sync-skeleton/one-skeleton.json',
  one_key_choices_run: 'bench/records/20261114T151545Z-ir-test-spare-harmony-one-four-keys-chosen-in-a-document.json',
  one_key_choices_monitor: 'bench/records/20261114T1513Z-ir-monitor.jsonl',
  // Subscreens on a device's screen and an activity's, and an activity's own icon, on the spare Harmony One: the test
  // setup with the Denon's screen and TV kijken's given subscreens and Muziek its own icon, synced through the adoption
  // record, and the bench run on it. The build is read beside the document. Read by
  // `packages/bench/test/harmony-one/one-subscreens-icon-runs.test.ts`.
  one_subscreens_icon_document: 'bench/documents/subscreens-one-spare/one-subscreens-icon.json',
  one_subscreens_icon_run: 'bench/records/20261128T180440Z-ir-test-harmony-one-subscreens-and-an-activity-s-own-icon.json',
  // Two configs Logitech compiled to a specification we wrote: the corpus's only
  // known answer samples. Not in the corpus wide lists, on purpose; see tests/lab.py.
  calibration_one: 'calibration-one-spare.bin',
  calibration_h600: 'calibration-h600.bin',
  // The third: the same account and the same Harmony One as `calibration_one`, with
  // three favourite channels added and nothing else. **The first config anywhere to populate base
  // slot 16**, which was read out of firmware and which no found config exercises.
  calibration_favchannels: 'calibration-favchannels.bin',
  // The fourth, and the first from the **second** test account: the spare Harmony
  // One with five favourite channels, two of them written with a leading zero. Those two do not use
  // base slot 16 at all, they send one digit code each in order, which is what this sample settled.
  // Six devices, one of them referenced by no activity, which refutes the note that the generator
  // drops such a device.
  calibration_favzero: 'calibration-favzero.bin',
  // The fifth, and the largest: fifteen appliances chosen so that every protocol family
  // in Logitech's catalogue that the corpus could not settle appears in it, compiled by their own
  // generator. It is what eighteen of the rhythm table's entries are measured off.
  // **Named for what it is.** Their service hands it back as `Result.EzHex`, and eight files in this
  // lab carry that name, so a lookup by it resolves to whichever the walk reaches first. It is also not
  // an EZHex: there is no XML header on it at all, just the bare container, which is what the download
  // is. Under an EZHex extension it would join the population of EZHex files whose signed header is
  // checked and fail four of those checks.
  compiled_protocols: 'compiled-20260824-protocols-gspm.bin',
  // **The second of these**, made the same way and for the same reason:
  // ten more appliances chosen so that Logitech's compiler emits the families the first one did not
  // reach. It sits beside a `catalogue-commands.json` of its own, which is the fix for what went wrong
  // between the two: the first sample's catalogue capture lived at one mutable path in the working
  // directory and the second capture overwrote it. A measurement's two inputs are filed together now.
  compiled_protocols_2: 'compiled-20260824b-protocols-gspm.bin',
  // The third, an hour later: the four appliances the second sitting had no room for, plus the
  // Microsoft one whose account name the rebuilt capture of the first could not recover.
  compiled_protocols_3: 'compiled-20260824c-protocols-gspm.bin',
  // The phase 7 pair: the calibration account's Harmony One compiled without and
  // with the LG 42LM3400, ten minutes apart, nothing else changed between the two. The known
  // answer for `docs/adding-a-device.md` phase 7: what Logitech's generator adds for the same
  // television `composeDevice` adds, compared in `packages/config/test/compose/compose.test.ts`. Not in the
  // corpus wide lists, like every compiled-to-order sample.
  // The Harmony 350, arch 16, read with concordance since this library's transport does not reach
  // the file based family. Named here so the golden comparison can load it; it is
  // deliberately outside every corpus wide population.
  h350_config: 'harmony-350-config.bin',
  // The **programmed** Harmony 350, read off the remote by this library rather than by concordance.
  // Four devices, one activity and five favourite channels were put on it through
  // Logitech's service, so it is a known answer sample of the same kind as the two compiled ones:
  // what is on the remote was chosen before the file was read. Its pair with the factory
  // configuration is what named the number sender, since only one slot goes from a count of zero to
  // a count of one. Outside every corpus wide population, like its factory twin.
  h350_programmed_config: 'harmony-350-programmed-config.bin',
  // The same remote again with the **Playstation 3 removed and nothing else changed**.
  // A one device differential, where the pair before it moved the device count and the favourites
  // together: this is what named raw slot 6 as one entry per device and settled which infrared group
  // each device owns, since exactly one group empties. Outside every corpus wide population.
  h350_three_devices_config: 'harmony-350-three-devices-config.bin',
  // A second hand **Harmony 300** read as it arrived. The second model on arch 16, where
  // everything before it rested on one remote, and Logitech separates the two skins in the places
  // that count: four devices against eight and no long press against long press. Nobody here
  // programmed it, so its configuration is a previous owner's and its device names are a stranger's.
  // Outside every corpus wide population, like the three Harmony 350 containers.
  h300_config: 'harmony-300-config.bin',
  // The same Harmony 300 after four devices were put on it through MyHarmony. It is
  // the second remote whose before and after this project holds, and what it settles is what the
  // as-found configuration alone could not: raw slot 8 holds twice the device count here too, so an
  // as-found configuration where it does not reflects the **compiler's** age rather than the model,
  // its one outlier having been built in 2011. Its own number sender is the other half: four favourite
  // channels, 1, 2, 3 and 666, were entered on this remote before the read and the file states those
  // four, so it is a known answer sample. Outside every corpus wide population, like the
  // four before it.
  h300_programmed_config: 'harmony-300-programmed-config.bin',
  // A Harmony 350 configuration another owner posted as harmony-decompiler issue 37: the only
  // configuration here that gives a device key a second device, which is where
  // the stored form of a device key's long press was read. The file is a ZIP (LZMA) holding Description.xml and the
  // bare container as `Result.EzHex`, a name eight lab files share, so the fixture is the ZIP and a reader
  // takes the container out of it. Neither parser takes the ZIP, so it stays outside every parseable and
  // corpus wide population without being listed, like the bench 350's.
  h350_issue37_config: 'H350-Config.EZHex',
  phase7_before: 'phase7-before-gspm.bin',
  phase7_after: 'phase7-after-gspm.bin',
  // The account's own command list: a name and a stated code per command,
  // for the three devices of the calibration account. Not an image and not a config. It is here so
  // that naming base slot 16's records is a test rather than a paragraph: the digit tables of a number
  // sender are matched against these names through a decoded infrared frame, which needs both a
  // container reader and a frame decoder, and only TypeScript has the second.
  account_commands: 'GetCommands_mine.json',
  // Not an image and not a config: Harmony Desktop's whole hosted client, mirrored on 9 August 2026.
  // The service API surface in `reference/logitech/service.md` is extracted from it by
  // `tests/logitech/test_host_client.py`. Nothing in TypeScript reads it, and it is here because the two
  // tables are asserted equal: a fixture on one side only is the drift this parity test exists for,
  // and it caught exactly that on the day this entry was added.
  desktop_webapp_main: 'en.desktop-app-main.js',
  // MyHarmony decompiled to C#, three files of the sync flow. The reference client: its
  // code and the firmware are both read before anything is derived. That MyHarmony compiles no
  // configuration for a Harmony Touch, and that a Touch fetches its own, are claims about what this
  // code does, and `tests/logitech/test_host_client.py` recomputes them, so they are named here
  // only to keep the two fixture tables identical, which is what the parity test is for.
  myharmony_sync_model: 'RemoteSyncUserControlModel.cs',
  myharmony_update_manager: 'RemoteUpdateManager.cs',
  myharmony_ds_controller: 'DSController.cs',
  myharmony_write_h300: 'Logitech.Harmony.Web.Driver.Resources.Templates.SKIN78.userconfiguration.xml',
  myharmony_write_h350: 'Logitech.Harmony.Web.Driver.Resources.Templates.SKIN104.userconfiguration.xml',
  myharmony_firmware_h350: 'Logitech.Harmony.Web.Driver.Resources.Templates.SKIN104.firmwareupgrade.xml',
  myharmony_firmware_type: 'FirmwareTypeConverter.cs',
  // Not an image and not a config: the wire log of Logitech's own classic client reading a Harmony
  // One, captured on 7 August 2026 by running the client rebuilt from its own decompiled source
  // against a local stand-in for its discontinued server. 69572 lines, of which 69344 are packets.
  // It is the only capture here of a remote being driven by an implementation that is not ours, so
  // it is the one place our command encoder can be checked against an independent one rather than
  // against itself. `software/classic/reports/run.log`.
  classic_read_capture: 'run.log',
  // The classic client's three single byte memory services, decompiled. That the client verifies
  // every byte it writes, within bounds sixteen times tighter than our rail, is a claim about
  // what this code does, so the claim has to be recomputable from the source rather than transcribed.
  // Logitech's expression, so it stays in the lab and nothing of it is quoted: what travels is which
  // bound is asserted and what happens after a write, which is functional fact. Python reads them;
  // they are named here only to keep the two fixture tables identical.
  classic_ram_service: 'RamHidService.java',
  classic_eeprom_service: 'EepromHidService.java',
  classic_program_service: 'ProgramHidService.java',
  // Five more of the same client's HID services: the shared base that all of them send
  // through, the flash service that carries the write transfer, the system service with the identity
  // block erase, the state variable service, and the diagnostic service the liveness ping goes to.
  // Same rule as above: their code stays in the lab, and what travels is functional fact.
  classic_hid_base: 'AbstractHidService.java',
  classic_flash_service: 'FlashHIDService.java',
  classic_system_service: 'SystemHidService.java',
  classic_state_service: 'StateVariableHidService.java',
  classic_diagnostic_service: 'DiagnosticHidService.java',
  // The update service. Its write transfer is checked against the wire capture above; what this
  // fixture is for is the other half, the region address and size table, which
  // is the source end of the closure in `packages/usb/test/transport/classic-capture.test.ts`.
  classic_update_service: 'UpdateHidService.java',
  // The same client's constants for arch 8, `Protocol8`, for one closure: the bootloader unlock it
  // writes before rewriting the bottom 64 KiB, and the staging address, against the values the Harmony
  // 880 and 885 bootloaders test, `tests/harmony_880_885/test_harmony_885_bootloader.py`. Two numbers travel, nothing else.
  classic_protocol8: 'Protocol8.java',
  // Two flash regions off the spare Harmony One, read by **Logitech's own client** rather than by
  // anything here. The user config region is the first independent check this project
  // has ever had on `packages/remote/src/read.ts`: its leading bytes and our own dump of the same
  // unit agree exactly. The embedded one has no counterpart in the lab at all.
  vendor_region_user_config: 'vendor-region4-user-config.bin',
  vendor_region_embedded_config: 'vendor-region3-embedded-config.bin',
  // The two bench Harmony 885s: each unit's configuration read twice from
  // 0x020000 by its own stated length, and its flash from 0x020000 to 0x1D0000 read twice, the configuration's
  // first bytes and the remains of earlier configurations after it. Then unit A's clock, data memory 0x108 to
  // 0x10F over READ_MISC selector 7, two reads seconds apart, as text. `tests/harmony_880_885/test_harmony_885_bench_reads.py`.
  // Out of the parseable population, `PARSEABLE_EXCLUDED`.
  h885_a_config: '20261105T0847Z-h885-a-config-config.bin',
  h885_a_config_2: '20261105T0847Z-h885-a-config-2-config.bin',
  h885_a_region: '20261105T0848Z-h885-a-region-region.bin',
  h885_a_region_2: '20261105T0849Z-h885-a-region-2-region.bin',
  h885_a_clock_ram: '20261105T0851Z-h885-a-clock-ram.txt',
  h885_b_config: '20261105T0855Z-h885-b-config-config.bin',
  h885_b_config_2: '20261105T0855Z-h885-b-config-2-config.bin',
  h885_b_region: '20261105T0914Z-h885-b-region-region.bin',
  h885_b_region_2: '20261105T0915Z-h885-b-region-2-region.bin',
  // Unit A's whole flash, 0x000000 to 0x1FE000, read twice before its first write, and
  // its configuration read once after that write, one block of remains at 0x0C0000 written back unchanged.
  // The second flash read met two sequence breaks and filed nothing until the unit was restarted by hand.
  // `tests/harmony_880_885/test_harmony_885_flash_backup.py`. Out of the parseable population, `PARSEABLE_EXCLUDED`.
  h885_a_flash: '20261107T0939Z-h885-a-flash-region.bin',
  h885_a_flash_2: '20261107T1023Z-h885-a-flash-2-region.bin',
  h885_a_after_block_config: '20261107T1024Z-h885-a-after-block-config.bin',
  // The same for unit B: its whole flash twice, the second after two sequence breaks
  // and a hand restart, and its configuration read after `0x0D0000` was written back unchanged.
  h885_b_flash: '20261107T1041Z-h885-b-flash-region.bin',
  h885_b_flash_2: '20261107T1045Z-h885-b-flash-2-region.bin',
  h885_b_after_block_config: '20261107T1047Z-h885-b-after-block-config.bin',
  // Unit B after its first whole configuration write, its own configuration written back with a fresh stamp and restarted:
  // the stamped file as written (the lab's work folder, with the writer's journals beside it), the
  // configuration read back, the region read once (a second read met a sequence break), and data memory
  // 0x100 to 0x10F read once after the restart, as text.
  h885_b_written_1_4: 'bench/documents/legacy-remotes/writes/1.4-b/h885-b-own.bin',
  h885_b_after_1_4_config: '20261107T1111Z-h885-b-after-1-4-config.bin',
  h885_b_after_1_4_region: '20261107T111248Z-h885-b-after-1.4-region-region-0x20000-0x1d0000.bin',
  h885_b_clock_after_1_4: '20261107T1110Z-h885-b-clock-after-1-4.txt',
  // Unit B after the first composed device was written: unit A's configuration with the Sony HT composed onto it, as the
  // writer stamped and wrote it (the lab's work folder, journals beside it), and read back once.
  h885_b_written_2_1: 'bench/documents/legacy-remotes/writes/2.1/h885-a-plus-sony-ht-to-write.bin',
  h885_b_after_2_1_config: '20261107T1505Z-h885-b-after-2-1-config.bin',
  // B's region read before the recomposed device's write, the compare base for every write to B from then on.
  h885_b_after_2_1_region: '20261107T154934Z-h885-b-after-2.1-region-region-0x20000-0x1d0000.bin',
  // Unit B after the recomposed device was written: the composed file as the writer stamped and wrote it
  // (writes/2.3/, journals beside it), read back once, and data memory 0x100 to 0x10F read once after the restart,
  // as text.
  h885_b_written_2_3: 'bench/documents/legacy-remotes/writes/2.3/h885-a-plus-sony-ht-2-3-to-write.bin',
  h885_b_after_2_3_config: '20261107T1555Z-h885-b-after-2-3-config-config.bin',
  h885_b_clock_after_2_3: '20261107T1552Z-h885-b-clock-after-2-3.txt',
  // The first catalogue device composed onto unit A's configuration, the Sony DAV-C540 as
  // `Sony HT`, by `compose-device.ts` and stamped by it, in the lab's work folder. The file written is a copy of
  // it, since the writer stamps over its input. `packages/config/test/families/harmony-880-885/sidekeysdevice.test.ts` composes it again.
  h885_composed_2_1: 'bench/documents/legacy-remotes/writes/2.1/h885-a-plus-sony-ht.bin',
  // The same device composed again, its power step now opening with its delay
  // between devices and sent at a quantity of 1, by `compose-device.ts` and stamped by it, in the lab's work folder
  // `writes/2.3/` with a copy to write beside it. `sidekeysdevice.test.ts` composes it again.
  h885_composed_2_3: 'bench/documents/legacy-remotes/writes/2.3/h885-a-plus-sony-ht-2-3.bin',
  // The keypad watched on both bench Harmony 885s, for which key sends which scan code: `watch-keys.ts` polling
  // data memory `0x295` (the key held) and `0x3A1` (the last key pressed) while keys were pressed by hand, as text.
  // Unit A before its key contacts were cleaned, A opened and pressed freely, A's run through every key in a set
  // order, and B's check of sixteen keys. `tests/harmony_880_885/test_harmony_885_keys.py`.
  h885_a_keys_before_cleaning: '20261105T1000Z-h885-a-keys-before-cleaning.txt',
  h885_a_keys_free_press: '20261105T1100Z-h885-a-keys-opened-free-press.txt',
  h885_a_keys_map: '20261105T1130Z-h885-a-keys-map.txt',
  h885_b_keys_check: '20261105T1145Z-h885-b-keys-check.txt',
  // Unit B's colour keys left to right and the transport block's top right key and the one below it, asked by
  // position because the colour keys carry no text.
  h885_b_keys_by_position: '20261105T1300Z-h885-b-keys-by-position.txt',
  // A contributed Harmony 880 Pro's keys, read with the key page by the contributor: each key asked by name and
  // confirmed in a second pass. A path, since the bare name is a generic one. `tests/harmony_880_885/test_harmony_880pro_keys.py`.
  h880pro_contributed_keys: 'dumps/max schnindler/keydump.txt',
  // The first bench Harmony 785, unit A, on its first contact: its configuration read once, and its whole flash,
  // 0x000000 to 0x1FE000, read twice and identical. Read only; the 785 is not a write target.
  // `tests/harmony_880_885/test_harmony_785_first_read.py`.
  h785_a_config: '20261110T1611Z-h785-a-config.bin',
  h785_a_flash: '20261110T1613Z-h785-a-flash-region.bin',
  h785_a_flash_2: '20261110T1614Z-h785-a-flash-2-region.bin',
  // The second bench Harmony 785, unit B, the same reads: its configuration once and its whole flash twice, identical.
  // A first attempt at the second flash read stopped after its retries and filed nothing.
  h785_b_config: '20261113T0836Z-h785-b-config.bin',
  h785_b_flash: '20261113T0837Z-h785-b-flash-region.bin',
  h785_b_flash_2: '20261113T0840Z-h785-b-flash-2-region.bin',
  // The bench Harmony 880, the project's own, on its first contact: its configuration as found, copied to
  // `dumps/danny/harmony-880-asfound/`, and its whole flash, 0x000000 to 0x1FE000, read twice and identical. Read only.
  // The flash carries the unit's identity block at 0x000110, so a test reads these and prints nothing of that page.
  // `tests/harmony_880_885/test_harmony_880.py`.
  h880_asfound_config: 'h880-asfound-config.bin',
  h880_flash: '20261128T1542Z-h880-flash-region.bin',
  h880_flash_2: '20261128T1544Z-h880-flash-2-region.bin',
  // The bootloader a contributor read off a second Harmony 880 with concordance, harmony-decompiler issue 41, which
  // the bench 880's matches outside the identity page as `arch8_boot_880` does.
  h880_contributed_spare_bootloader: 'H880-Spare-4-Safemode.bin',
  // The same unit's keys pressed with the key page, its log as the page wrote it: 52 keys asked by name and Glow in
  // the free pressing. `tests/harmony_880_885/test_harmony_880_pressed_keys.py`.
  h880_keys_keypage: 'bench/records/20261128T1710Z-h880-keys-keypage.txt',
  // Learns on the bench Harmony 650, each a session's reports as filed by the learn page: nine whole captures of the LG
  // TV's Mute, six of the KPN box's Mute and two of the Denon's, and the broken ones, a fading frame of each, one caught
  // part way, a single flash and two repeat frames alone, with two other codes whose first frames are as long, the LG
  // TV's VolumeUp and the KPN box's ChannelUp. `packages/usb/test/write/learncapture.test.ts`.
  h650_learn_lg_mute_1: 'bench/records/20261130T180139Z-h650-learn.json',
  h650_learn_lg_mute_2: 'reads/20261130T180800Z-h650-learn.json',
  h650_learn_lg_mute_3: 'reads/20261201T064007Z-h650-learn.json',
  h650_learn_lg_mute_4: 'reads/20261201T064031Z-h650-learn.json',
  h650_learn_lg_mute_5: 'reads/20261201T064205Z-h650-learn.json',
  h650_learn_lg_mute_6: 'bench/records/20261201T064213Z-h650-learn.json',
  h650_learn_lg_mute_7: 'bench/records/20261201T064225Z-h650-learn.json',
  h650_learn_lg_mute_8: 'reads/20261201T064232Z-h650-learn.json',
  h650_learn_lg_mute_9: 'reads/20261201T064237Z-h650-learn.json',
  h650_learn_kpn_mute_1: 'bench/records/20261201T064057Z-h650-learn.json',
  h650_learn_kpn_mute_2: 'bench/records/20261201T073937Z-h650-learn.json',
  h650_learn_kpn_mute_3: 'reads/20261201T073944Z-h650-learn.json',
  h650_learn_kpn_mute_4: 'reads/20261201T074002Z-h650-learn.json',
  h650_learn_kpn_mute_5: 'reads/20261201T074006Z-h650-learn.json',
  h650_learn_kpn_mute_6: 'reads/20261201T074014Z-h650-learn.json',
  h650_learn_denon_mute_1: 'bench/records/20261130T180217Z-h650-learn.json',
  h650_learn_denon_mute_2: 'bench/records/20261130T180240Z-h650-learn.json',
  h650_learn_lg_mute_fading: 'bench/records/20261130T180021Z-h650-learn.json',
  h650_learn_denon_mute_fading: 'bench/records/20261201T064048Z-h650-learn.json',
  h650_learn_lg_mute_part: 'bench/records/20261130T180751Z-h650-learn.json',
  h650_learn_lg_mute_one_flash: 'bench/records/20261201T064019Z-h650-learn.json',
  h650_learn_lg_mute_repeat_alone: 'bench/records/20261130T170101Z-h650-learn.json',
  h650_learn_lg_volumeup_repeat_alone: 'bench/records/20261130T180049Z-h650-learn.json',
  h650_learn_lg_volumeup: 'bench/records/20261130T170135Z-h650-learn.json',
  h650_learn_kpn_channelup: 'bench/records/20261130T180311Z-h650-learn.json',
  // Two more learns, for what a held key repeats, `codeOfCapture`: the bench Harmony 650's Denon Mute whose middle frame
  // came back broken, frames of 99, 45, 13 and 99 flashes and pauses, and the Harmony Touch's KPN Channel Up stopped in
  // a flash, seven frames, the last unfinished. `packages/config/test/recipe/learning.test.ts`.
  h650_learn_denon_mute_broken_middle: 'bench/records/20261201T094210Z-h650-learn-3.json',
  touch_learn_kpn_channel_up_cut: 'bench/records/20261203T165741Z-touch-learn-4.json',
  // Every learning unit's learn of the KPN box's Channel Up once the session was brought in line with Logitech's
  // client: each unit's run, the Harmony 700's eight in order, the Harmony 300's attempt that went unanswered, and the
  // two records of the bench test. Read by `packages/bench/test/learning/myharmony-learns-runs.test.ts`.
  touch_myharmony_learn_run: 'bench/records/20261204T084655Z-touch-learn-run.json',
  h300_myharmony_learn_run: 'bench/records/20261204T084914Z-h300-learn-run.json',
  h300_myharmony_learn_unanswered_journal: 'bench/records/20261204T084859Z-h300-learn-journal.txt',
  h350_myharmony_learn_run: 'bench/records/20261204T085139Z-h350-learn-run.json',
  h600_myharmony_learn_run: 'bench/records/20261204T085250Z-h600-learn-run.json',
  h650_myharmony_learn_run: 'bench/records/20261204T085356Z-h650-learn-run.json',
  h665_myharmony_learn_run: 'bench/records/20261204T085433Z-h665-learn-run.json',
  one_spare_myharmony_learn_run: 'bench/records/20261204T085824Z-one_spare-learn-run.json',
  h700_myharmony_learn_run_1: 'bench/records/20261204T085510Z-h700-learn-run.json',
  h700_myharmony_learn_run_2: 'bench/records/20261204T085605Z-h700-learn-run.json',
  h700_myharmony_learn_run_3: 'bench/records/20261204T085958Z-h700-learn-run.json',
  h700_myharmony_learn_run_4: 'bench/records/20261204T090047Z-h700-learn-run.json',
  h700_myharmony_learn_run_5: 'bench/records/20261204T090105Z-h700-learn-run.json',
  h700_myharmony_learn_run_6: 'bench/records/20261204T090318Z-h700-learn-run.json',
  h700_myharmony_learn_run_7: 'bench/records/20261204T090434Z-h700-learn-run.json',
  h700_myharmony_learn_run_8: 'bench/records/20261204T090455Z-h700-learn-run.json',
  myharmony_learns_test_run: 'bench/records/20261204T084649Z-ir-test-every-learning-remote-learning-the-kpn-s-channel-up-the-learn-as-myharmony-drives-it.json',
  myharmony_learns_test_run_again: 'bench/records/20261204T085942Z-ir-test-every-learning-remote-learning-the-kpn-s-channel-up-the-learn-as-myharmony-drives-it.json',
  // The bench Harmony Touch synced in Dutch through its adoption record: the document stating the language nl, the set
  // its build kept, the dry run's and the commit's journals, the record the sync went through, and the run's folder.
  // Read by `packages/remote/test/touch/touch-language-runs.test.ts`.
  touch_language_document: 'work/learned-touch/touch-dutch.json',
  touch_language_set: 'work/learned-touch/touch-dutch.json.built-set.json',
  touch_language_dry_run_journal: 'work/learned-touch/touch-dutch.json.sync-2026-12-04T092649721Z.log',
  touch_language_journal: 'work/learned-touch/touch-dutch.json.sync-2026-12-04T092657097Z.log',
  touch_language_record_before: 'adopted/touch.json.2026-12-04T092723906Z.before',
  touch_language_sync_outcome: 'reads/20261204T0926Z-touch-sync-document/outcome.json',
  touch_language_sync_handover_list: 'reads/20261204T0926Z-touch-sync-document/003-request-list-answer.txt',
  touch_language_sync_handover_answers: 'reads/20261204T0926Z-touch-sync-document/004-answers-request.txt',
  touch_language_sync_list_1: 'reads/20261204T0926Z-touch-sync-document/006-request-list-answer.txt',
  touch_language_sync_list_2: 'reads/20261204T0926Z-touch-sync-document/008-request-list-answer.txt',
  touch_language_sync_list_3: 'reads/20261204T0926Z-touch-sync-document/009-request-list-answer.txt',
  touch_language_sync_list_4: 'reads/20261204T0926Z-touch-sync-document/011-request-list-answer.txt',
  touch_language_sync_list_5: 'reads/20261204T0926Z-touch-sync-document/013-request-list-answer.txt',
  touch_language_sync_list_6: 'reads/20261204T0926Z-touch-sync-document/015-request-list-answer.txt',
  touch_language_sync_list_7: 'reads/20261204T0926Z-touch-sync-document/016-request-list-answer.txt',
  touch_language_sync_list_8: 'reads/20261204T0926Z-touch-sync-document/018-request-list-answer.txt',
  touch_language_sync_answers_1: 'reads/20261204T0926Z-touch-sync-document/007-answers-request.txt',
  touch_language_sync_answers_3: 'reads/20261204T0926Z-touch-sync-document/010-answers-request.txt',
  touch_language_sync_answers_4: 'reads/20261204T0926Z-touch-sync-document/012-answers-request.txt',
  touch_language_sync_answers_5: 'reads/20261204T0926Z-touch-sync-document/014-answers-request.txt',
  touch_language_sync_answers_7: 'reads/20261204T0926Z-touch-sync-document/017-answers-request.txt',
  touch_language_sync_answers_8: 'reads/20261204T0926Z-touch-sync-document/019-answers-request.txt',
  touch_language_sync_reply_1: 'reads/20261204T0926Z-touch-sync-document/007-answers-answer.txt',
  // The KPN's learned Channel Up given its held run on the Harmony 665 and the Harmony Touch, held down and pressed
  // briefly: the 665's document with its build beside it; the Touch's learn whose kept capture the code was made of, its
  // document, the set its build kept, the commit's journal, the first request list and write of answers of its sync and
  // the run's outcome; and the one bench run of both with the monitor's log. Read by
  // `packages/bench/test/learning/learned-held-runs.test.ts` and `learned-held-touch-runs.test.ts` beside it.
  h665_learned_held_document: 'bench/documents/learned-665/h665-learned-held.json',
  touch_learn_kpn_channel_up_run: 'bench/records/20261203T165741Z-touch-learn-run.json',
  touch_learned_held_document: 'work/learned-touch/touch-learned-held.json',
  touch_learned_held_set: 'work/learned-touch/touch-learned-held.json.built-set.json',
  touch_learned_held_journal: 'work/learned-touch/touch-learned-held.json.sync-2026-12-04T103306339Z.log',
  touch_learned_held_sync_outcome: 'reads/20261204T1033Z-touch-sync-document/outcome.json',
  touch_learned_held_sync_list_1: 'reads/20261204T1033Z-touch-sync-document/006-request-list-answer.txt',
  touch_learned_held_sync_answers_1: 'reads/20261204T1033Z-touch-sync-document/007-answers-request.txt',
  learned_held_665_touch_run: 'bench/records/20261204T103222Z-ir-test-harmony-665-and-touch-a-learned-channel-up-held-down.json',
  learned_held_665_touch_monitor_log: 'bench/records/20261204T0942Z-ir-monitor.jsonl',
  // Commands tuned in a document, on the bench Harmony 600, 665 and 700, the spare Harmony One and the Harmony 300: the
  // KPN box's Info sent as a count of three (the Philips television's on the 300), the Denon's held Volume Up waiting
  // 600 ms and repeating every 200 ms, Kodi's Play held a second (the Denon's Mute on the One) and the Plasma's input
  // sent on every start, each document with its build beside it, and the bench runs on each; and the spare Harmony One
  // built with every activity's Help, its document and run. One monitor's log holds every frame of all of them. Read by
  // `packages/bench/test/harmony-600-650-700/tuned-commands-600-665-700-runs.test.ts`,
  // `packages/bench/test/harmony-300-350/tuned-commands-300-runs.test.ts`,
  // `packages/bench/test/harmony-one/one-tuned-commands-runs.test.ts` and `one-activity-help-runs.test.ts` beside it.
  h600_tuned_document: 'bench/documents/tuned-bench/h600-tuned.json',
  h665_tuned_document: 'bench/documents/tuned-bench/h665-tuned.json',
  h700_tuned_document: 'bench/documents/tuned-bench/h700-tuned.json',
  h300_tuned_document: 'bench/documents/tuned-bench/h300-tuned.json',
  one_spare_tuned_document: 'bench/documents/tuned-bench/one-tuned.json',
  one_spare_help_document: 'bench/documents/help-one/one-test-help.json',
  h600_tuned_run: 'bench/records/20261205T131128Z-ir-test-harmony-600-three-commands-tuned-and-the-plasma-s-input-sent-again.json',
  h600_tuned_device_mode_run: 'bench/records/20261205T131645Z-ir-test-harmony-600-the-kpn-box-s-info-and-the-denon-s-held-volume-up-tuned-in-device-mode.json',
  h665_tuned_run: 'bench/records/20261205T134803Z-ir-test-harmony-665-three-commands-tuned-and-the-plasma-s-input-sent-again.json',
  h700_tuned_run: 'bench/records/20261205T135520Z-ir-test-harmony-700-three-commands-tuned-and-the-plasma-s-input-sent-again.json',
  h300_tuned_run: 'bench/records/20261205T143039Z-ir-test-harmony-300-two-commands-tuned.json',
  h300_tuned_denon_key_run: 'bench/records/20261205T143738Z-ir-test-harmony-300-the-denon-s-held-volume-up-tuned-on-its-device-key.json',
  one_spare_tuned_run: 'bench/records/20261205T144452Z-ir-test-harmony-one-three-commands-tuned-and-the-plasma-s-input-sent-again.json',
  one_spare_help_run: 'bench/records/20261205T145229Z-ir-test-harmony-one-help-in-an-activity.json',
  tuned_and_help_monitor_log: 'bench/records/20261204T1218Z-ir-monitor.jsonl',
  // The bench session of the Harmony 650, 350, Touch and 700 after the tuned commands: the 650's Panasonic television
  // with Power Off pointed at its long press version, the compile as written with its committed write's journal and the
  // run; the Remote Assistant's build and the run that read its variable over USB, the reads not filed; the 650's tuned
  // setup with a lead in, counts from a key, a sequence and a screen entry and a hold, its document and run; the 350's
  // KPN Channel Down at a count of five, its document and run; the Touch's Blu-ray Power Off held two seconds and the
  // LG TV's favourites again, then the remote's own favourites put back, each document with its set, journal and the
  // files of its sync, and the three runs; and the Harmony 700's saved delay cleared, the store before and after and the
  // journal. A build a sync made is found beside its document and is not named here. Every frame is in
  // `tuned_and_help_monitor_log`. Read by `packages/bench/test/harmony-600-650-700/power-off-long-press-runs.test.ts`,
  // `assistant-variable-runs.test.ts` and `lead-in-and-counts-runs.test.ts` beside it,
  // `packages/bench/test/harmony-300-350/count-350-runs.test.ts`, `packages/bench/test/harmony-touch/touch-hold-and-favourites-runs.test.ts`,
  // `packages/config/test/families/harmony-600-650-700/assistant.test.ts` and `packages/usb/test/transport/settings.test.ts`.
  h650_power_off_long_press_compile: 'bench/documents/chapter7-bench/h650-panasonic-power-off-long-press.bin',
  h650_power_off_long_press_journal: 'bench/documents/chapter7-bench/h650-panasonic-power-off-long-press.bin.write-2026-12-05T174149962Z.log',
  h650_power_off_long_press_run: 'bench/records/20261205T174841Z-ir-test-harmony-650-power-off-in-device-mode-pointed-at-the-long-press-version.json',
  h650_assistant_offline_build: 'bench/documents/chapter7-bench/h650-assistant.offline.bin',
  h650_assistant_variable_run: 'bench/records/20261205T175536Z-ir-test-harmony-650-the-remote-assistant-s-variable-after-turn-off-assistant.json',
  h650_lead_in_document: 'bench/documents/chapter7-bench/h650-chapter7-tuned.json',
  h650_lead_in_run: 'bench/records/20261205T180816Z-ir-test-harmony-650-a-lead-in-a-count-from-a-key-a-sequence-and-a-screen-entry-and-the-plasma-s-mute-held.json',
  h350_count_document: 'bench/documents/chapter7-bench/h350-chapter7-count.json',
  h350_count_run: 'bench/records/20261205T181233Z-ir-test-harmony-350-the-kpn-s-channel-down-sent-five-times-a-press.json',
  touch_hold_document: 'work/chapter7-bench/touch-chapter7.json',
  touch_hold_set: 'work/chapter7-bench/touch-chapter7.json.built-set.json',
  touch_hold_journal: 'work/chapter7-bench/touch-chapter7.json.sync-2026-12-05T181410909Z.log',
  touch_hold_sync_outcome: 'reads/20261205T1814Z-touch-sync-document/outcome.json',
  touch_hold_sync_list_1: 'reads/20261205T1814Z-touch-sync-document/006-request-list-answer.txt',
  touch_hold_sync_answers_1: 'reads/20261205T1814Z-touch-sync-document/007-answers-request.txt',
  touch_hold_sync_favourites_user: 'reads/20261205T1814Z-touch-sync-document/010-answers-request.txt',
  touch_hold_sync_favourites_device: 'reads/20261205T1814Z-touch-sync-document/012-answers-request.txt',
  touch_hold_sync_favourites_service: 'reads/20261205T1814Z-touch-sync-document/014-answers-request.txt',
  touch_hold_run: 'bench/records/20261205T181531Z-ir-test-harmony-touch-the-blu-ray-s-power-off-held-two-seconds.json',
  touch_favourites_names_run: 'bench/records/20261205T181831Z-ir-test-harmony-touch-the-favourites-names-in-the-edit-list-and-07-tapped.json',
  touch_favourites_back_document: 'work/chapter7-bench/touch-favourites-back.json',
  touch_favourites_back_set: 'work/chapter7-bench/touch-favourites-back.json.built-set.json',
  touch_favourites_back_journal: 'work/chapter7-bench/touch-favourites-back.json.sync-2026-12-05T182454727Z.log',
  touch_favourites_back_sync_outcome: 'reads/20261205T1824Z-touch-sync-document/outcome.json',
  touch_favourites_back_sync_list_1: 'reads/20261205T1824Z-touch-sync-document/006-request-list-answer.txt',
  touch_favourites_back_sync_answers_1: 'reads/20261205T1824Z-touch-sync-document/007-answers-request.txt',
  touch_favourites_back_sync_favourites_user: 'reads/20261205T1824Z-touch-sync-document/010-answers-request.txt',
  touch_favourites_back_sync_favourites_device: 'reads/20261205T1824Z-touch-sync-document/012-answers-request.txt',
  touch_favourites_back_sync_favourites_service: 'reads/20261205T1824Z-touch-sync-document/014-answers-request.txt',
  touch_favourites_back_run: 'bench/records/20261205T182603Z-ir-test-harmony-touch-its-own-favourites-put-back.json',
  h700_settings_before_clear: 'bench/records/20261205T1830Z-h700-settings-before.bin',
  h700_settings_after_clear: 'bench/records/20261205T1830Z-h700-settings-after.bin',
  h700_settings_clear_journal: 'bench/records/20261205T1830Z-h700-settings-journal.txt',
  // The bench session of the Harmony 600 and 700 on the screen's lights, the tilt sensor and the Remote Assistant: four
  // documents, A with the tilt sensor off and B with it on for each model, the Assistant on in all four and the 700's glow
  // time 40. Each build a sync wrote and its journals are found beside its document and are not named here; the reads
  // were taken by hand and are filed nowhere. Read by
  // `packages/bench/test/harmony-600-650-700/lights-tilt-assistant-600-700-runs.test.ts` and
  // `packages/config/test/families/harmony-600-650-700/assistant.test.ts`.
  h600_tilt_off_document: 'bench/documents/chapter9-bench/h600-chapter9-a.json',
  h600_tilt_on_document: 'bench/documents/chapter9-bench/h600-chapter9-b.json',
  h700_tilt_off_document: 'bench/documents/chapter9-bench/h700-chapter9-a.json',
  h700_tilt_on_document: 'bench/documents/chapter9-bench/h700-chapter9-b.json',
  // A dry run of a sync through each unit's adoption record, the syncs that reported the battery from a unit: the
  // Harmony 600, 650, 665 and 700 and the spare Harmony One, each journal beside the document the unit last took. Read
  // by `packages/bench/test/harmony-600-650-700/battery-runs.test.ts`.
  h600_battery_dry_run_journal: 'bench/documents/chapter9-bench/h600-chapter9-b.json.sync-2026-12-07T115252299Z.log',
  h700_battery_dry_run_journal: 'bench/documents/chapter9-bench/h700-chapter9-b.json.sync-2026-12-07T120459664Z.log',
  h650_battery_dry_run_journal: 'bench/documents/chapter7-bench/h650-chapter7-tuned.json.sync-2026-12-07T121307614Z.log',
  h665_battery_dry_run_journal: 'bench/documents/tuned-bench/h665-tuned.json.sync-2026-12-07T121638386Z.log',
  one_spare_battery_dry_run_journal: 'bench/documents/help-one/one-test-help.json.sync-2026-12-07T121806763Z.log',
  // The bench Harmony 700 taken from 2.8 to Logitech's 2.5 by the bench's reinstall script, back to 2.8 by
  // `installFirmware` with its read back out of the processor, and its configuration written through its record after.
  // Read by `packages/bench/test/harmony-600-650-700/install-700-runs.test.ts`.
  h700_install_to_25_journal: 'bench/documents/h700-install-run/step1-28-to-25-journal.txt',
  h700_install_to_28_journal: 'bench/documents/h700-install-run/step2-25-to-28-journal.txt',
  h700_install_configuration_journal: 'bench/documents/chapter9-bench/h700-chapter9-b.json.sync-2026-12-08T141937916Z.log',
  // The reset run on the same unit after it: the 2.8 file, the empty document through the record, the saved delays.
  h700_reset_journal: 'bench/documents/h700-install-run/reset-journal.txt',
  // Then the 2.8 dumped off it, read only, and a repair from safe mode through its adoption record by `repairRemote`, the
  // copy it keeps put back and the configuration kept.
  h700_dump_28: 'work/h700-install-run/dump-28.bin',
  // A staging region as an install found it, firmware and so kept in the lab rather than under bench/.
  h700_install_step2_staging: 'work/h700-install-run/step2-staging-region-as-found.bin',
  h700_repair_journal: 'bench/documents/h700-install-run/repair-journal.txt',
  // The bench Harmony 665 on its 0.5: the firmware dumped, its own file installed from the application, which left the
  // staging region holding a copy, a repair from safe mode through its record and a reset from the application. Read by
  // `packages/bench/test/harmony-600-650-700/install-600-665-runs.test.ts`.
  h665_dump_05: 'work/h665-install-run/dump-05.bin',
  // A staging region as an install found it, firmware and so kept in the lab rather than under bench/.
  h665_install_staging: 'work/h665-install-run/staging-region-as-found.bin',
  h665_install_journal: 'bench/documents/h665-install-run/install-journal.txt',
  h665_repair_journal: 'bench/documents/h665-install-run/repair-journal.txt',
  h665_reset_journal: 'bench/documents/h665-install-run/reset-journal.txt',
  // The bench Harmony 600 on its 0.2, each run from safe mode: its own file installed, a repair through its record and
  // a reset that cleared the two delays it had saved. Read by the same file.
  h600_install_journal: 'bench/documents/h600-install-run/install-journal.txt',
  // A staging region as an install found it, firmware and so kept in the lab rather than under bench/.
  h600_install_staging: 'work/h600-install-run/staging-region-as-found.bin',
  h600_repair_journal: 'bench/documents/h600-install-run/repair-journal.txt',
  h600_reset_journal: 'bench/documents/h600-install-run/reset-journal.txt',
  // The bench Harmony 650 taken from 0.2 to 0.4 in safe mode by `installFirmware`, and its configuration written through
  // its record on 0.4. Read by `packages/bench/test/harmony-600-650-700/install-650-runs.test.ts`.
  h650_install_04_journal: 'bench/documents/h650-install-run/install-02-to-04-journal.txt',
  h650_install_configuration_journal: 'bench/documents/h650-install-run/configuration-journal.log',
  // Then the 0.4 dumped off it, read only, and safe mode asked to put back the 0.4 it kept staged, the repair.
  h650_dump_04: 'work/h650-install-run/dump-04.bin',
  // A staging region as an install found it, firmware and so kept in the lab rather than under bench/.
  h650_install_staging: 'work/h650-install-run/staging-region-as-found.bin',
  h650_embedded_before_04: 'work/h650-install-run/embedded-before-04.bin',
  h650_repair_journal: 'bench/documents/h650-install-run/repair-journal.txt',
  h650_reset_journal: 'bench/documents/h650-install-run/reset-journal.txt',
  // A learn on the Harmony 650 on 0.4, three presses of which the last two agreed, and its saved delays read before it.
  // Read by `packages/bench/test/harmony-600-650-700/install-650-runs.test.ts`.
  h650_learn_04_run: 'bench/documents/h650-learn-04/20261208T191145Z-h650-learn-run.json',
  h650_learn_04_journal: 'bench/documents/h650-learn-04/learn-journal.txt',
  h650_settings_04_read: 'bench/documents/h650-learn-04/settings-read.txt',
  // The spare Harmony One's application installed from Logitech's 3.4 over the copy it keeps, by `installFirmware`, and
  // then a repair from safe mode through its adoption record by `repairRemote`, the copy put back and the configuration
  // kept. Read by `packages/bench/test/harmony-one/one-install-runs.test.ts`.
  one_spare_install_journal: 'bench/documents/one-install-run/install-journal.txt',
  // A staging region as an install found it, firmware and so kept in the lab rather than under bench/.
  one_spare_install_staging: 'work/one-install-run/staging-region-as-found.bin',
  one_spare_repair_journal: 'bench/documents/one-install-run/repair-journal.txt',
  // Then a reset of the spare: its 3.4 installed and the model's empty document written through its record.
  one_spare_reset_journal: 'bench/documents/one-install-run/reset-journal.txt',
  // The bench Harmony 300's empty document, the model's from `recipe.create`, synced through its record. Read by
  // `packages/bench/test/harmony-300-350/empty-300-runs.test.ts`.
  h300_empty_document: 'bench/documents/h300-empty/h300-empty.json',
  h300_empty_journal: 'bench/documents/h300-empty/h300-empty.json.sync-2026-12-08T194509703Z.log',
  // Then the same sync's dry run with the unit in safe mode, refused by the skin it states there.
  h300_safe_mode_dry_run_journal: 'bench/documents/h300-empty/h300-empty.json.sync-2026-12-08T194839441Z.log',
  // A bench session of nine tests on the Harmony 600, three documents each synced through the adoption record: A with
  // keys chosen, steps at a start and an end, a pass through device, a stated screen with subscreens, delays and a repeat
  // count stated and an activity switched off; B with a device and an activity removed, that activity on again and the
  // delays and the count back to the definitions'; C with a device made of three codes the unit learned. Each document,
  // its build read beside it, its committed journal and the dry runs read, the runs the tests read, the three learns
  // and the monitor's log of the learned device's run; the other runs' frames are in `tuned_and_help_monitor_log`. Read
  // by the `session-600-*-runs.test.ts` files in `packages/bench/test/harmony-600-650-700/`.
  h600_session_a_document: 'bench/documents/bench-600-session/h600-session-a.json',
  h600_session_b_document: 'bench/documents/bench-600-session/h600-session-b.json',
  h600_session_c_document: 'bench/documents/bench-600-session/h600-session-c.json',
  h600_session_a_dry_run_journal: 'bench/documents/bench-600-session/h600-session-a.json.sync-2026-12-07T125504531Z.log',
  h600_session_a_journal: 'bench/documents/bench-600-session/h600-session-a.json.sync-2026-12-07T125542932Z.log',
  h600_session_b_dry_run_journal: 'bench/documents/bench-600-session/h600-session-b.json.sync-2026-12-07T140804100Z.log',
  h600_session_b_journal: 'bench/documents/bench-600-session/h600-session-b.json.sync-2026-12-07T140835159Z.log',
  h600_session_b_delay_changed_journal: 'bench/documents/bench-600-session/h600-session-b.json.sync-2026-12-07T143158185Z.log',
  h600_session_b_delay_default_journal: 'bench/documents/bench-600-session/h600-session-b.json.sync-2026-12-07T143350172Z.log',
  h600_session_c_journal: 'bench/documents/bench-600-session/h600-session-c.json.sync-2026-12-07T143932485Z.log',
  h600_session_keys_run: 'bench/records/20261207T131451Z-ir-test-harmony-600-keys-chosen-steps-at-a-start-and-an-end-and-a-repeat-count.json',
  h600_session_pass_through_run: 'bench/records/20261207T131737Z-ir-test-harmony-600-a-pass-through-device-in-an-activity.json',
  h600_session_screens_run: 'bench/records/20261207T131845Z-ir-test-harmony-600-a-device-s-screen-stated-subscreens-and-their-way-back.json',
  h600_session_wait_stated_run: 'bench/records/20261207T132406Z-ir-test-harmony-600-a-device-s-wait-after-a-start-stated.json',
  h600_session_wait_stated_again_run: 'bench/records/20261207T135554Z-ir-test-harmony-600-a-device-s-wait-after-a-start-stated.json',
  h600_session_removals_run: 'bench/records/20261207T141329Z-ir-test-harmony-600-a-device-and-an-activity-removed-an-activity-switched-on-again-and-a-count-and-delays-back-to-their-defaults.json',
  h600_session_wait_default_run: 'bench/records/20261207T142503Z-ir-test-harmony-600-a-device-s-wait-after-a-start-back-to-its-default.json',
  h600_session_delay_fixing_run: 'bench/records/20261207T142915Z-ir-test-harmony-600-a-delay-changed-with-help-held.json',
  h600_session_learns_run: 'bench/records/20261207T143541Z-ir-test-harmony-600-learning-three-mutes-as-learn-steps.json',
  h600_session_learn_kpn_mute_run: 'bench/records/20261207T143600Z-h600-learn-run.json',
  h600_session_learn_lg_mute_run: 'bench/records/20261207T143700Z-h600-learn-run.json',
  h600_session_learn_denon_mute_run: 'bench/records/20261207T143745Z-h600-learn-run.json',
  h600_session_learned_device_run: 'bench/records/20261207T144406Z-ir-test-harmony-600-a-device-made-of-codes-it-learned.json',
  h600_session_learned_monitor_log: 'bench/records/20261207T1434Z-ir-monitor.jsonl',
};

/**
 * Fixtures that parse as a container but must not join a corpus wide population, because the
 * container they parse to is **already in it under another name**. Mirrors
 * `PARSEABLE_EXCLUDED` in `tests/lab.py`, and `parity.test.ts` compares the two.
 *
 * `vendor_region_user_config` is the whole user config region of the spare Harmony One as Logitech's
 * own client read it, and `parse` trims to the declared end, so it yields exactly the same 1232237
 * byte container as `one_spare_before_sync`. That identity is the **point** of keeping the file, and
 * it is exactly why counting it would be wrong: it moved two corpus totals by one each, and both
 * moves were one config counted twice.
 *
 * **The embedded config beside it is excluded too, and this said the opposite for an hour.** Its
 * counterpart is `one_safemode`, cut out of a firmware image, which a first search missed by looking
 * only under the dumps directory at small files. The bodies are identical, all 8902 bytes, and the
 * golden vectors differ only in where the container sits in its file.
 */
export const PARSEABLE_EXCLUDED: readonly string[] =
  ['vendor_region_user_config', 'vendor_region_embedded_config', 'one_spare_after_first_write',
    'one_spare_20260901_delay', 'one_spare_20260901_denon', 'one_spare_20260901_region',
    'one_spare_written_by_us', 'one_spare_written_region', 'one_spare_plus_lg_region',
    'one_spare_mixed_region', 'one_spare_plus_lg2_region', 'one_spare_denon65_region',
    'one_spare_reverted_region', 'one_spare_lg_activity_region', 'one_spare_narrow_base', 'one_spare_probe_base',
    'one_spare_retarget_base', 'one_spare_paired_base', 'one_spare_screen_base',
    'one_spare_poweroff_base', 'one_spare_page4_base', 'one_spare_track_start', 'one_spare_look_base',
    'one_spare_look_written', 'one_spare_glow_written', 'one_spare_arrows_written', 'one_spare_bottom_written',
    'one_spare_light60_written', 'one_spare_noassistant_written', 'one_spare_tourfree_base', 'one_spare_tourfree_written', 'one_spare_pictures_written', 'one_spare_options_written', 'one_spare_lists_written', 'one_spare_devlistfix_written', 'one_spare_pictures2_written', 'one_spare_empty_written', 'one_spare_sync_base', 'one_spare_sync_written',
    // The Harmony 525's erase block, added 6 September 2026, and it is the first entry here that is
    // not a Harmony One's. It parses because its first 51195 bytes are `h525_config_2` exactly, so
    // counting it would add a configuration that does not exist. Same reason as
    // `vendor_region_user_config` above and the same shape: a region whose container is already
    // counted under the read it came from.
    'h525_region_820000',
    // The Harmony 650's configuration region, excluded for a different reason: its
    // container is counted nowhere, and whether the 650's configuration joins the corpus is a
    // decision of its own rather than a side effect of registering a compare base.
    'h650_config_region',
    // And that region after the delay write, for the same reason.
    'h650_delay90_region',
    // And after the composed LG television's write, for the same reason.
    'h650_lg_region',
    // And after the write that skipped the introduction tour, for the same reason.
    'h650_notour_region',
    // And the same read again before the composed activity's write, one block longer, for the same reason.
    'h650_pre144_region',
    // And after the composed activity's write, for the same reason.
    'h650_post144_region',
    // And after the screen light timer went to 20 seconds, for the same reason.
    'h650_glow20_region',
    // And after it went to 10 seconds, for the same reason.
    'h650_glow10_region',
    // And after LG kijken got its own device list.
    'h650_devicelist_region',
    // The Harmony 700's configuration region on 2.8, for the same reason.
    'h700_28_config_region',
    // The Harmony 600's region before its first write, whose container is `h600_config` exactly.
    'h600_config_region',
    // And after its first block was written back unchanged.
    'h600_after_rehearsal_region',
    // External flash of the 600 from 0x000000, whole and its first 192 KiB: the container they parse
    // to is the safe mode one at 0x020000.
    'h600_external_region',
    'h600_after_rehearsal_low',
    // And after the KPN box's power on delay was raised to 45 tenths.
    'h600_kpn45_region',
    // And after it was put back.
    'h600_kpn15_restored_region',
    // And after its first block was written back unchanged.
    'h700_after_rehearsal_region',
    // And after its Denon's power on delay was raised to 90 tenths.
    'h700_delay90_region',
    // And after it was put back.
    'h700_delay60_restored_region',
    // The Harmony 650's configuration after the Panasonic television was added through MyHarmony,
    // out of the corpus for the reason
    // `h650_config_region` is: whether the 650 joins it is a decision of its own.
    'h650_panasonic_config',
    // Two compiles of account records carrying test devices that were removed straight afterwards, so no
    // remote ever held either.
    'h700_power_hold_compile', 'h650_power_hold_compile',
    'h700_power_hold_compile_2', 'h650_power_hold_compile_2', 'h700_power_hold_compile_3',
    'h700_power_hold_compile_4',
    // The 650's region before the held power test device, whose container is `h650_panasonic_config`.
    'h650_plasma_base',
    // The 650's region after that device's one byte write, a container already counted plus that edit.
    'h650_seventh_base',
    // The 650's region after the seventh device, whose container is that write's file.
    'h650_combined_base',
    'h650_combined2_base',
    'h650_two_devices_base',
    'h650_full_plasma_base',
    'h650_full_plasma2_base',
    'h650_combined3_base',
    'h650_kpn_gap_base',
    'h650_denon_gap_base',
    // The file written for the third bench run of the delay between devices, a container already counted plus one
    // variable's value and the stamps a write restamps.
    'h650_denon_gap_config',
    // The region before the clock check, whose container is `h650_denon_gap_config`.
    'h650_clock_base',
    // Logitech's compile of the starting setup as the 650 holds it, and the region around it; the 650
    // is not yet in the corpus.
    'h650_start_base', 'h650_start_config', 'h650_bench_2_3_base', 'h650_bench_3_9_base',
    'h650_options_base', 'h650_options_config', 'h650_bench_4_2_base', 'h650_sequence_config',
    'h650_favourites_config', 'h650_favourites_base', 'h650_assistant_off_config',
    'h650_tilt_off_config', 'h650_milestone_5_1_base', 'h650_test_config',
    'h650_milestone_5_1_config', 'h650_test_config_clean', 'h650_steps_config', 'one_steps_config', 'h300_dvdr_config', 'h350_stepped_config', 'h350_held_input_config', 'h650_5_2_5_base',
    'h650_6_2_13_base', 'h650_7_1_base', 'h650_7_1_stopped',
    'h650_7_1_probe', 'h650_7_5_base', 'h650_10_5_base', 'h650_9_1_2_base', 'h650_stuck_9_1_2', 'h650_freeze_a_base', 'h650_9_1_2_fixed_base', 'h650_bright_base', 'h650_8_2_base', 'h650_8_2_6_base', 'h650_8_2_6_after', 'h650_8_2_6_control', 'h650_empty_base', 'h650_empty_blended_base', 'h650_11_2_3_base', 'h650_11_2_4_base', 'h650_11_2_4_look_base', 'h650_assistant_on', 'h650_chapter7_base', 'h700_before_empty', 'h700_empty_on', 'h700_before_setup', 'h700_six_on', 'h700_seven_on', 'h700_bright_on', 'h600_before_empty', 'h600_empty_on', 'h600_markoff_on', 'h600_grey2_on', 'h600_blended_on', 'h600_setup5_on', 'h600_setup6_on', 'h600_tuned_on', 'h600_model71_on',
    // The Harmony 650's Panasonic compile with Power Off pointed at its long press version, `h650_panasonic_config`
    // plus two known bytes and the write's stamp, and the Remote Assistant's build of the test setup, a build of ours.
    'h650_power_off_long_press_compile', 'h650_assistant_offline_build',
    // External flash of the bench Harmony 700 from 0x000000, kept for the staged application at its
    // start. The container at 0x020000 is byte for byte `h700_gspm`, the embedded config the 2.8
    // package carries as its region 3, so counting it would count that one twice.
    'h700_staging_region',
    // The same range either side of a Harmony Desktop sync, byte for byte the read above.
    'h700_prehd_staging_region', 'h700_posthd_staging_region',
    // The blank staging region and the 2.8 staged one, whose container at 0x020000 is
    // `h700_gspm`'s like the others.
    'h700_after_failed_stage_region', 'h700_28_staging_region',
    // Two contributed Harmony 650 configurations, out of the corpus for the reason `h650_config_region`
    // is: whether the 650 joins it is a decision of its own, not a side effect of a calibration.
    'h650_issue36_config', 'h650_issue8_config',
    // Two harvest compiles of test devices removed straight afterwards, so no remote ever held either,
    // the reason the power hold compiles are here.
    'harvest_one_two_devices', 'harvest_650_two_devices',
    'harvest_one_families_1', 'harvest_one_families_2', 'harvest_one_families_3',
    // The friend's Harmony One and Harmony 525, out of the corpus wide totals until joining is decided,
    // as for the contributed Harmony 650s: adding them moves every total, which is a step of its own.
    'one_friend_asfound_config', 'one_friend_legacy_sync_config', 'h525_friend_asfound_config',
    // The Harmony 515 from onyiaic, out for the same reason, and the two copies of its application
    // image, whose safe mode container at 0x8000 parses.
    'h515_onyiaic_asfound_config', 'h515_application_firmware', 'h515_contributed_application',
    // Its configuration region, which holds the as found configuration again.
    'h515_region', 'h515_region_2',
    // The bench Harmony 555, out for the same reason: its configuration, the two copies of its application image,
    // whose safe mode container at 0x8000 parses, and its configuration region, which holds the configuration again.
    'h555_asfound_config', 'h555_application_firmware', 'h555_contributed_application', 'h555_region', 'h555_region_2',
    // The bench Harmony 665, out for the same reason: its configuration, and its whole flash, which holds the
    // configuration again and the status screen library.
    'h665_asfound_config', 'h665_flash', 'h665_flash_2', 'h665_config_region', 'h665_config_region_2',
    'h665_combined_on', 'h665_combined_on_2',
    // The two bench Harmony 885s' configurations and regions, out of the corpus wide totals: each unit's is
    // counted nowhere yet, and whether a bench configuration joins the corpus is a decision of its own.
    'h885_a_config', 'h885_a_config_2', 'h885_a_region', 'h885_a_region_2',
    'h885_b_config', 'h885_b_config_2', 'h885_b_region', 'h885_b_region_2',
    // Unit A's whole flash, which holds its configuration at 0x020000, and the configuration read after the
    // first block write, byte identical to `h885_a_config`: each would count that configuration again.
    'h885_a_flash', 'h885_a_flash_2', 'h885_a_after_block_config',
    'h885_b_flash', 'h885_b_flash_2', 'h885_b_after_block_config',
    // Unit B's configuration as its first whole write left it, read back and in its region: each is h885_b_config restamped.
    'h885_b_written_1_4', 'h885_b_after_1_4_config', 'h885_b_after_1_4_region',
    // A composition of ours onto unit A's configuration, the first catalogue device: not a configuration any remote
    // was compiled to, so it is counted in no corpus total.
    'h885_composed_2_1',
    // The first composed configuration as written to B and read back: h885_composed_2_1 restamped.
    'h885_b_written_2_1', 'h885_b_after_2_1_config', 'h885_b_after_2_1_region',
    // The recomposed device's configuration as written to B and read back: h885_composed_2_3 restamped.
    'h885_b_written_2_3', 'h885_b_after_2_3_config',
    // The recomposed device onto unit A's configuration, counted nowhere for the first composition's reason.
    'h885_composed_2_3',
    // The first bench Harmony 785's configuration and its whole flash, which holds that configuration again: a bench
    // configuration joins no corpus total, as the 885s' do not.
    'h785_a_config', 'h785_a_flash', 'h785_a_flash_2', 'h785_b_config', 'h785_b_flash', 'h785_b_flash_2',
    // The bench Harmony 880's configuration and its whole flash, which holds that configuration again, counted nowhere
    // as the 785s' are not.
    'h880_asfound_config', 'h880_flash', 'h880_flash_2'];

const cache = new Map<string, string[]>();

/**
 * The scratch directory `CLAUDE.md` documents, which is where a working copy of a curated file ends
 * up. A path under it loses to any other match for the same name.
 */
const SCRATCH = 'work';

/**
 * How a match ranks when a name resolves to more than one file: scratch last, then shallowest, then
 * alphabetically so the answer does not depend on the order the filesystem hands entries back.
 *
 * **`find` used to take the first match in traversal order and say nothing.** Two names in the lab
 * resolve twice today, `h600_code_complete` to `firmware/derived/` and to `work/`, and
 * `desktop_webapp_main` to its own directory and to a mirror seven levels down, and in both cases the
 * traversal order handed back the copy. The bytes are identical in both pairs, measured, so nothing
 * was wrong and nothing would have said so if a `work/` copy were edited: `docs/checksums.md`
 * claims provenance for a file that was not the one read.
 */
function rank(path: string): [number, number, string] {
  const relative = LAB === undefined ? path : path.slice(LAB.length + 1);
  const scratch = relative.split(sep)[0] === SCRATCH ? 1 : 0;
  return [scratch, relative.split(sep).length, relative];
}

/**
 * Every file under LAB by its name, from one walk of the whole lab per process.
 *
 * **The walk used to run once per name**, a `statSync` on every entry each time, and the lab holds
 * about 28000 entries, so each new name cost about 0.4 seconds whatever the file was. A test file
 * declaring twenty names in `skipUnless` paid eight seconds before its first assertion, and every test
 * file pays it again in its own process. Measured on 23 October 2026. The rules are the walk's as
 * before: dot entries skipped, symlinks followed, a dangling one passed over, only a regular file
 * matching, so a name finds exactly the paths the per name walk found, and `findAll` still sorts them.
 *
 * **A linked folder is followed only when it stays inside the lab, and no folder twice.** A scratch
 * checkout in the lab, `work/review-382-prose/head`, links its `node_modules` to this repository's, and
 * when `@freeharmony-sdk/usb` and `@freeharmony-sdk/testkit` came to depend on each other those links
 * became a loop: the walk followed `usb/node_modules/@freeharmony-sdk/testkit/node_modules/@freeharmony-sdk/usb/...` for
 * as long as the paths could grow. Every test file that named a lab image hung in it, nine of them for
 * over an hour of a full run with nothing printed, and two agents saw a bare lab lookup never finish.
 * Nothing outside the lab is a lab image, so a folder whose real path leaves the lab is not walked, and
 * the real paths walked are remembered so a loop inside the lab ends too. A linked **file** is still
 * followed wherever it points, as before.
 */
let byName: Map<string, string[]> | undefined;

function labIndex(): Map<string, string[]> {
  if (byName !== undefined) return byName;
  byName = new Map();
  if (LAB && existsSync(LAB)) {
    const root = realpathSync(LAB);
    const inside = (real: string): boolean => real === root || real.startsWith(root + sep);
    const walked = new Set<string>([root]);
    // Each folder with its real path: a plain folder's is its parent's joined with its name, so only a
    // linked one costs a `realpathSync`.
    const queue: [string, string][] = [[LAB, root]];
    while (queue.length) {
      const [dir, dirReal] = queue.shift() as [string, string];
      let entries: string[];
      try {
        entries = readdirSync(dir);
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (entry.startsWith('.')) continue;
        const full = join(dir, entry);
        // **One guarded stat, not two.** A `statSync` outside the `try` lets a dangling symlink
        // carrying a lab image's name throw `ENOENT` out of `imagePath`, which makes `skipUnless`
        // throw instead of returning a skip and takes the whole test file with it. A dangling
        // symlink is not worth failing a run over.
        let entryStat;
        try {
          entryStat = statSync(full);
        } catch {
          continue;
        }
        if (entryStat.isFile()) {
          const same = byName.get(entry);
          if (same === undefined) byName.set(entry, [full]);
          else same.push(full);
        } else if (entryStat.isDirectory()) {
          // A plain folder is inside the lab by construction; only a linked one needs its real path.
          let real = join(dirReal, entry);
          try {
            if (lstatSync(full).isSymbolicLink()) real = realpathSync(full);
          } catch {
            continue;
          }
          if (!inside(real) || walked.has(real)) continue;
          walked.add(real);
          queue.push([full, real]);
        }
      }
    }
  }
  return byName;
}

/**
 * **The bench's records and documents this repository holds**, `bench/` at its root, which a test reads with no lab:
 * `records/`, what a bench run recorded (the instrument's run records, the infrared monitor's logs, a learn's record,
 * a settings store read before and after, a photo of a screen, a key page), and `documents/`, one folder per piece of
 * bench work with the documents written for it, the files built from them and the journals of the writes made with
 * them. Nothing in it carries a serial, an account's details or a person's name; each file was checked for those by
 * value before it was added.
 *
 * A name of the table whose file is here is its path from this repository's root, `bench/...`, and is never looked
 * for in the lab.
 */
export const BENCH_FOLDER = 'bench';

/** The bench folder's absolute path. */
export const BENCH = join(REPO_ROOT, BENCH_FOLDER);

/** A file of the bench folder by its path in it, `records/<file>` or `documents/<folder>/<file>`. */
export function benchFile(path: string): string {
  return join(BENCH, ...path.split('/'));
}

/** Every match for `filename` anywhere under LAB, best first. */
function findAll(filename: string): string[] {
  const cached = cache.get(filename);
  if (cached !== undefined) return cached;
  // A name under the bench folder is a file of this repository, and the lab is not asked.
  if (filename.startsWith(`${BENCH_FOLDER}/`)) {
    const held = join(REPO_ROOT, ...filename.split('/'));
    const hit = existsSync(held) ? [held] : [];
    cache.set(filename, hit);
    return hit;
  }
  // A name with a slash is a path from the lab's root and is not searched for.
  if (filename.includes('/')) {
    const direct = LAB !== undefined ? join(LAB, filename) : undefined;
    const hit = direct !== undefined && existsSync(direct) ? [direct] : [];
    cache.set(filename, hit);
    return hit;
  }
  const found = [...(labIndex().get(filename) ?? [])];
  found.sort((a, b) => {
    const [as, ad, ap] = rank(a);
    const [bs, bd, bp] = rank(b);
    return as - bs || ad - bd || ap.localeCompare(bp);
  });
  cache.set(filename, found);
  return found;
}

/** Best match for `filename` anywhere under LAB, or undefined. */
function find(filename: string): string | undefined {
  return findAll(filename)[0];
}

/**
 * A file by its path, for a test or a script that names one rather than a name of the table: a path under the bench
 * folder, `bench/...`, from this repository's root, any other from the lab's. Undefined where it is not there, so the
 * caller decides between a skip and a failure.
 */
export function filePath(path: string): string | undefined {

  if (!path.includes('/')) throw new Error(`${path} is no path; a name of the table goes through imagePath`);

  return find(path);

}

/**
 * Absolute path to a named image, or undefined when it is not available.
 *
 * A firmware image archive.org holds comes from the folder a run is given, `FIRMWARE_PATH`, first, and from the
 * cache `make firmware` fills last, each copy used only when its SHA-256 is the one this repository records,
 * `firmwarearchive.ts`. The walk of the lab between the two is the lookup every other name still has.
 */
export function imagePath(name: keyof typeof IMAGES | string): string | undefined {

  const filename = IMAGES[name];

  if (filename === undefined) throw new Error(`no image named ${name}`);

  return givenImagePath(name) ?? find(filename) ?? cachedImagePath(name);

}

/**
 * Every path a named image resolves to, best first, so a test can see an ambiguity `imagePath`
 * resolves silently. Exported for that reason and for no other. The given folder's copy, or the
 * cache's where nothing else has one, is listed as `imagePath` takes it.
 */
export function imagePaths(name: keyof typeof IMAGES | string): string[] {

  const filename = IMAGES[name];

  if (filename === undefined) throw new Error(`no image named ${name}`);

  // The given folder's copy is the only answer where there is one, as `imagePath` takes it before anything else.
  const given = givenImagePath(name);

  if (given !== undefined) return [given];

  const inLab = findAll(filename);
  const cached = inLab.length === 0 ? cachedImagePath(name) : undefined;

  return cached === undefined ? inLab : [cached];

}

/** What a skip or a refusal adds for images the fetch step can supply, so the reader knows which step that is. */
function fetchHint(names: readonly string[]): string {

  const fetchable = names.filter((name) => isArchivedImage(name));

  return fetchable.length === 0 ? '' : `; for ${fetchable.join(', ')}, ${FIRMWARE_STEP}`;

}

/** Bytes of a named image, or undefined when it is not available. */
export function load(name: keyof typeof IMAGES | string): Uint8Array | undefined {
  const path = imagePath(name);
  return path === undefined ? undefined : new Uint8Array(readFileSync(path));
}

/**
 * Bytes of a named image, or throw. For use inside a test already guarded by `skipUnless`.
 */
export function require_(name: keyof typeof IMAGES | string): Uint8Array {
  const data = load(name);
  if (data === undefined) {
    throw new Error(
      `no ${IMAGES[name]} found; set HARMONY_LAB (searched: ${LAB ?? 'nothing, HARMONY_LAB unset'})${fetchHint([name])}`,
    );
  }
  return data;
}

/**
 * A golden vector: what the Python parser says about a sample, for this side to match.
 *
 * Generated by `tools/golden.py --write` and kept in the lab directory rather than in the
 * repository, because a vector states section addresses and sizes for somebody's actual
 * configuration and **this project would be the one publishing it**, on behalf of a contributor who
 * sent a dump and was not asked. Publishing a checksum is fine; publishing that map for them is not.
 *
 * **The line is consent, not the data**, which is why this agrees with `packages/probe`, whose
 * `SectionReport` publishes per slot addresses and lengths deliberately. That is the same shape of
 * information and the opposite situation: the probe runs on a contributor's own machine, on their
 * own remote, and produces a file they decide whether to send. `report.ts` says the same.
 */
export function goldenVector(name: string): Record<string, unknown> | undefined {
  if (!LAB) return undefined;
  const path = join(LAB, 'golden', `${name}.json`);
  if (!existsSync(path)) return undefined;
  return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
}

/** Like `skipUnless`, but for a test that needs the golden vector as well as the image. */
export function skipUnlessGolden(name: string): { skip: string | false } {
  const image = skipUnless(name);
  if (image.skip !== false) return image;
  if (goldenVector(name) === undefined) {
    return { skip: `no golden vector for ${name}: run tools/golden.py --write` };
  }
  return { skip: false };
}

/**
 * A `{ skip }` option for `node:test`, so a missing image reads as skipped and not as passed.
 *
 * `node:test` has no equivalent of unittest's SkipTest exception, so the skip has to be decided
 * before the test body runs. That is the reason this returns an options object rather than
 * throwing: a test that silently passes because its fixture is absent is worse than no test.
 */
export function skipUnless(...names: string[]): { skip: string | false } {
  const missing = names.filter((n) => imagePath(n) === undefined);
  if (missing.length === 0) return { skip: false };
  return { skip: `lab image not available: ${missing.map((n) => IMAGES[n]).join(', ')}${fetchHint(missing)}` };
}

/**
 * The path of a firmware file, `<name>.zip` as `packFirmware` names it: from the folder a run is
 * given, `FIRMWARE_PATH`, then from the cache `make firmware` fills, a copy used only when its
 * SHA-256 is the one this repository records. Undefined when neither holds it. Never from the lab:
 * what a run needs from outside is handed to it.
 */
export function firmwareFilePath(name: string): string | undefined {
  return firmwareFileFound(name);
}

/** A `{ skip }` option for a test that reads firmware files by name, as `skipUnless` is for images. */
export function skipUnlessFirmwareFile(...names: string[]): { skip: string | false } {

  const missing = names.filter((name) => firmwareFilePath(name) === undefined);

  if (missing.length === 0) return { skip: false };

  const fetchable = missing.filter((name) => isArchivedFile(name));
  const hint = fetchable.length === 0 ? '' : `; for ${fetchable.join(', ')}, ${FIRMWARE_STEP}`;

  return { skip: `firmware file not available: ${missing.map((name) => `${name}.zip`).join(', ')}${hint}` };

}

/**
 * A `{ skip }` option for a test whose claim is about the corpus as a whole.
 *
 * Such a test should **fail** rather than skip when the lab is there and a sample is missing,
 * because a partial corpus cannot support a claim about spread and a silent pass would hide that.
 * It should still skip when there is no lab at all, which is the ordinary state of a fresh clone.
 * Conflating the two made ten tests fail in a checkout with no lab while `CLAUDE.md` promised a
 * clean skip, so the distinction is the whole point of this being separate from `skipUnless`.
 */
export function skipWithoutLab(): { skip: string | false } {
  if (LAB !== undefined && existsSync(LAB)) return { skip: false };
  return { skip: 'no lab directory; set HARMONY_LAB or put one alongside the repository' };
}

/**
 * Where the lab keeps a unit identity, one file per remote, named after the unit.
 *
 * **Deliberately not in `IMAGES`.** That registry is the corpus, and `PARSEABLE` is discovered from
 * it, so registering a 64 byte identity block there would put it in the parseable population and
 * move about seven corpus wide totals for a file that is not a config. A unit identity is a different
 * kind of thing and gets a different door.
 */
const UNITS_DIRECTORY = 'units';

/**
 * The recorded identity of a named unit, as hex text, or undefined when the lab has no record.
 *
 * **Why the lab and not this repository**: a unit identity is that remote's hardware identity, the
 * two GUIDs Logitech's own service takes as a serial, and this repository is public. FreeHarmony
 * will keep the same value with the user's own data, which is the same arrangement with a different
 * owner, so the stored form is deliberately the plain hex `unitIdentityText` produces rather than
 * anything this package invents.
 *
 * Undefined rather than throwing, like `load`, so a caller decides whether a missing record is a skip
 * or a refusal. Every write path here treats it as a refusal: without a record there is nothing to
 * compare the connected remote against, and that is exactly when a write must not proceed.
 */
export function unitIdentity(label: string): string | undefined {
  if (LAB === undefined) return undefined;
  const path = join(LAB, UNITS_DIRECTORY, `${label}.txt`);
  if (!existsSync(path)) return undefined;
  // Comments and blank lines are allowed, so the file can say which remote it is and when it was
  // read without a second file to hold that. The first content line is the identity.
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (trimmed !== '' && !trimmed.startsWith('#')) return trimmed;
  }
  return undefined;
}

/** Absolute path of a unit identity file, for a script that has to tell the operator where to put it. */
export function unitIdentityPath(label: string): string {
  return join(LAB ?? '<no lab>', UNITS_DIRECTORY, `${label}.txt`);
}

/**
 * The infrared catalogue, Logitech's device database as a third party publishes it on GitHub, which is a **different
 * kind of thing from the lab** and has its own locators.
 *
 * A run is handed a checkout of it, `DEVICE_CATALOG_PATH`, or does without: this repository knows no place for one.
 * The checkout is for the scripts that work over the whole catalogue and for the measurements over it, the
 * `*.measure.ts` files, which are bound to a release and skip without it. A test reads the sample instead, below.
 *
 * What may cross into this repository from it is durations and names, through our own converter, and never a file of
 * its own.
 */
export const IR_ARCHIVE: string | undefined = givenDeviceCatalog();

/**
 * A path inside the checkout, or undefined when there is no checkout.
 *
 * Undefined rather than throwing, matching `imagePath`, so the caller decides between a skip and a
 * refusal. `bin/protocols.ts` refuses, because the archive is what names a measured rhythm and a
 * table regenerated without it would silently carry the analyser's names again.
 */
export function irArchivePath(...parts: string[]): string | undefined {
  if (IR_ARCHIVE === undefined) return undefined;
  const path = join(IR_ARCHIVE, ...parts);
  return existsSync(path) ? path : undefined;
}

/** The `node:test` skip option for a measurement that needs the checkout. */
export function skipWithoutIrArchive(): { skip: string | false } {
  if (IR_ARCHIVE !== undefined && existsSync(IR_ARCHIVE)) return { skip: false };
  return { skip: 'no checkout of the infrared catalogue; DEVICE_CATALOG_PATH names one' };
}

/**
 * The release of the archive that is checked out: the date its own manifest states it was generated on, or undefined
 * where there is no archive or no manifest to read.
 *
 * **Why a test needs it.** The archive is a third party's living repository, and a pull moves the checkout to a
 * newer release with more devices in it. A test of our readers holds at any release. A measurement over the whole
 * archive, how many of its codes a table reproduces, how many commands name no definition, is a statement about one
 * release, and held against whatever is checked out it failed the day the archive grew: eleven tests, on the pull
 * from the release of 2 September 2026 to that of 10 November. Such a test names its release, below.
 */
export function irArchiveRelease(): string | undefined {
  const manifest = irArchivePath('manifest.json');
  if (manifest === undefined) return undefined;
  try {
    const generated = (JSON.parse(readFileSync(manifest, 'utf8')) as { generated?: unknown }).generated;
    return typeof generated === 'string' ? generated : undefined;
  } catch {
    return undefined;
  }
}

/** The release most of this repository's measurements over the whole archive were taken at. */
export const IR_ARCHIVE_MEASURED_RELEASE = '2026-11-10';

/**
 * The `node:test` skip option for a test that states a measurement over the whole archive: it runs when the checkout
 * is the release the measurement was taken at and is skipped, saying so, at any other, since its numbers are that
 * release's and say nothing about another. Skipped, never passed: a measurement that was not made is not a green
 * test. Moving a measurement to a newer release is a step of its own: measure again, repin, and name the new release.
 */
export function skipUnlessIrArchiveRelease(release: string = IR_ARCHIVE_MEASURED_RELEASE): { skip: string | false } {
  const without = skipWithoutIrArchive();
  if (without.skip !== false) return without;
  const checkedOut = irArchiveRelease();
  if (checkedOut === release) return { skip: false };
  return {
    skip: `measured over the infrared archive's release of ${release}; the checkout is `
      + `${checkedOut ?? 'a release that states no date'}, so this measurement is not made here`,
  };
}

/**
 * The catalogue's raw capture, `device_features_raw.jsonl.gz`, which its publisher releases beside the archive: in
 * the folder `raw/` of the checkout `DEVICE_CATALOG_PATH` names, with its `SHA256SUMS` and what `make catalogue-raw`
 * derives from it. Undefined without a checkout or without the capture in it, and the tests and measurements that
 * read it skip: five gigabytes unpacked is never fetched for a test.
 */
export const DEVICE_CATALOG_RAW: string | undefined = (() => {
  if (IR_ARCHIVE === undefined) return undefined;
  const path = join(IR_ARCHIVE, 'raw', 'device_features_raw.jsonl.gz');
  return existsSync(path) ? path : undefined;
})();

/** The `node:test` skip option for a test or a measurement that reads the raw capture. */
export function skipWithoutDeviceCatalogRaw(): { skip: string | false } {
  if (DEVICE_CATALOG_RAW !== undefined) return { skip: false };
  return { skip: 'no raw capture of the infrared catalogue; DEVICE_CATALOG_PATH names a checkout holding it in raw/' };
}

/**
 * The sample of the infrared archive, which is **what a test reads, never a whole release**.
 *
 * The archive is a third party's living repository: a new release moves it, and it is not ours to hold a test
 * against. So the files of it that tests need, some ninety devices and their codesets, a few manufacturers'
 * indexes and the protocol definitions, are a fixed sample in the archive's own layout. A reader takes the sample's
 * path where it would take a checkout's and cannot tell the two apart, but that the sample holds only what is listed;
 * a test that reaches for a file outside it fails on that file's name, which is the cue to list it.
 *
 * **What this repository holds is the list**, `ir-archive-sample.sha256` beside this package's manifest: every path of
 * the sample with its SHA-256, checksums being what may be published, since the files are Logitech's. The files
 * come from outside, `devicecatalog.ts`: the checkout `DEVICE_CATALOG_PATH` names where it is at the sample's release,
 * else the cache `make device-catalog` fills from GitHub, which the check before `make all` fills as well. Undefined
 * when neither holds it, and a test that reads it skips.
 */
export const IR_ARCHIVE_SAMPLE: string | undefined = (() => {
  const given = givenDeviceCatalog();
  const atRelease = given === undefined ? undefined : checkoutAtSampleRelease(given);
  return atRelease ?? completeSample(deviceCatalogCache());
})();

/** The list of the sample's files, each with its SHA-256: the one part of the sample this repository holds. */
export const IR_ARCHIVE_SAMPLE_LIST = SAMPLE_LIST;

/** The one file in the sample's cache that is ours: which release, against which list, and the release's authors. */
export const IR_ARCHIVE_SAMPLE_NOTE = SAMPLE_NOTE;

// The sample's list and the check of a folder against it, offered here by name like everything else of the package.
export { formatSampleList, isSamplePath, parseSampleList, sampleFaults, sha256OfFile, type SampleEntry } from './irarchivesample.ts';
export {
  checkoutAtSampleRelease,
  completeSample,
  deviceCatalogCache,
  DEVICE_CATALOG_RELEASE,
  deviceCatalogUrl,
  sampleListDigest,
} from './devicecatalog.ts';
export { firmwareCache } from './firmwarearchive.ts';
export { ensureInputs, INPUT_VARIABLES } from './inputs.ts';

/** The `node:test` skip option for a test that reads the archive's sample, mirroring `skipWithoutLab`. */
export function skipWithoutIrArchiveSample(): { skip: string | false } {
  if (IR_ARCHIVE_SAMPLE !== undefined) return { skip: false };
  return { skip: `no sample of the infrared catalogue; ${DEVICE_CATALOG_STEP}` };
}

/**
 * Both skip reasons at once, so a test needing the lab **and** the archive skips when either is absent.
 *
 * **Spreading the option objects does not work, and this exists because that was tried.**
 * `{ ...skipWithoutIrArchive(), ...skipUnless('x') }` keeps the second object's `skip`, so such a test
 * runs its body with no archive whenever the lab is present. Measured on 31 August 2026 by pointing
 * the archive's variable at a directory that does not exist: three tests failed where they should have
 * skipped. That is the control `make test-nolab` performs for the lab and cannot perform for the
 * archive, so the guard has to be right by construction rather than by a check nobody runs.
 *
 * It lives here rather than in the one test file that first needed it, because a second copy of a guard
 * is the state this repository's oldest rule forbids and the next file to need two reasons would write
 * one.
 */
export function needing(...options: readonly { skip: string | false }[]): { skip: string | false } {
  const reason = options.map((one) => one.skip).find((one) => one !== false);
  return { skip: reason ?? false };
}

// The two tiers, `slow` and the families a test walks sampled on a step and whole in the slow tier, live
// in their own module; they are offered here by name like everything else of the package.
export {
  ARCH14_FAMILY, ARCH14_22_FAMILY, ARCH8_FAMILY, type Family, FILE_BASED_FAMILY, H650_FAMILY,
  LATER_650_FAMILY, ONE_FAMILY, ONE_SKIN_54_FAMILY, sampled, slow, SLOW_TESTS,
} from './tiers.ts';

/**
 * Make a new folder for one read off a remote, `<lab>/reads/<YYYYMMDDTHHMM>Z-<name>`, and return its path.
 *
 * **It never hands back a folder that already exists.** The stamp is to the minute, which is the form every
 * read folder in the lab already has, so two reads of the same kind in one minute got the same name, and the
 * scripts made it with `recursive: true` and wrote into it: on 5 November 2026 the Touch's `getconfighash`
 * read after the sync of the Touch's own six documents overwrote the read taken before it, a minute earlier by the clock
 * but in the same minute by the stamp. So the folder is made without `recursive`, which fails when it
 * exists, and a taken name gets `-2`, `-3` and on, in the order the reads were made.
 */
export function newReadFolder(lab: string, name: string, now: Date = new Date()): string {
  const stamp = `${now.toISOString().replace(/[-:]/g, '').slice(0, 13)}Z-${name}`;
  mkdirSync(join(lab, 'reads'), { recursive: true });
  for (let n = 1; ; n += 1) {
    const folder = join(lab, 'reads', n === 1 ? stamp : `${stamp}-${n}`);
    try {
      mkdirSync(folder);
      return folder;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
  }
}

/**
 * **The variables of the lab's credentials file for Logitech's service**, `work/myharmony/credentials.env`, as a
 * record a bench script lays under the process's own environment and hands to the service client, which reads its
 * two keys from what it is given and from no file. Parsed and never sourced, so nothing lands in a process listing,
 * and no value is printed here. Empty where there is no lab or no such file.
 */
export function serviceCredentialsEnv(lab: string | undefined = LAB): Record<string, string> {
  const found: Record<string, string> = {};
  if (lab === undefined) return found;
  const file = join(lab, 'work', 'myharmony', 'credentials.env');
  if (!existsSync(file)) return found;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    const at = trimmed.indexOf('=');
    if (at > 0) found[trimmed.slice(0, at).trim()] = trimmed.slice(at + 1).trim().replace(/^["']|["']$/g, '');
  }
  return found;
}
