"""
Locating the binaries the tests need.

Firmware and config binaries are not in this repository: they are proprietary, and the
archived packages they came from also contain a third party's account details. So tests
that need them look for a local copy and skip cleanly when there is none.

Set HARMONY_LAB to the private working directory. If it is unset, a `lab` directory
alongside the repository is used when one exists:

    export HARMONY_LAB=/path/to/lab
    make test

Files are located by name anywhere beneath that directory, so the corpus can be arranged
however suits it. See docs/checksums.md for what the names refer to.
"""
import glob
import hashlib
import json
import os
import sys
import unittest

_HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(_HERE, '..', 'src'))


def _default_lab():
    sibling = os.path.normpath(os.path.join(_HERE, '..', '..', 'lab'))
    return sibling if os.path.isdir(sibling) else None


LAB = os.environ.get('HARMONY_LAB') or _default_lab()

# The bench's records and documents this repository holds, read with no lab: a name of the table
# beginning with this folder is its path from the repository's root, as in `packages/lab`.
_REPO = os.path.normpath(os.path.join(_HERE, '..'))
BENCH_FOLDER = 'bench'

# Logical name -> filename, as named in docs/checksums.md.
IMAGES = {
    'one34_code': 'one-3.4-code-base0x20000.bin',
    # The 525's whole internal program flash, read over USB: the bootloader at
    # 0x0000 and the application from 0x1000. It loads at 0x0000, so no base has to be guessed,
    # and it is the only arch 9 firmware this project has.
    'h525_code': '20260808-harmony-525-internal-0x0000.bin',
    # The first arch 8 firmware this project has ever held, two images of one build differing in
    # two bytes: the skin, 0x0F for the 880 and 0x11 for the 885. Contributed
    # through harmony-decompiler discussion 17, dumped with `concordance -b -f`, which works on
    # arch 8 precisely where it fails on arch 12 and 14. They load at 0x010000.
    'arch8_code_880': 'H880-firmware.bin',
    'arch8_code_885': 'H885-firmware.bin',
    # What `concordance --dump-safemode` returns on arch 8, and **it is not safe mode**: both
    # images declare software type 3, which Logitech's own firmware package calls Boot mode,
    # where arch 12 and arch 14 safe mode declares 4. So these are bootloaders. They carry the
    # reset vector the application images lack, load at 0x000000, and hand both interrupt
    # vectors to the application at 0x010400 and 0x010800. Named for what they hold rather than
    # for the flag that produced them.
    'arch8_boot_880': 'H880-safemode.bin',
    'arch8_boot_885': 'H885-safemode.bin',
    # The 64 KiB below the staged application, read over USB. Named "the safe mode
    # application" in checksums.md on the strength of its `HG` header, and a remote stranded in safe
    # mode confirms the label by reporting five accessor values that are inside this image and
    # inside no other.
    'h525_safemode_firmware': '20260808-harmony-525-flash-800000.bin',
    # The 525's whole external firmware region, read over USB: the staged
    # application from 0x810000 and the arch 9 safe mode container at +0x8000, which is cut out of
    # it.
    'h525_external_firmware': '20260808-harmony-525-flash-810000.bin',
    # The second internal program page of the three bench remotes, whole, as read over USB and
    # verified against each unit's backup. `0xFF` in the protocol's addressing, and the page that
    # holds the per unit blocks Logitech's client names: a serial, key timing, unit, keypad, display
    # and power settings, a battery calibration and a manufacturing identifier, at 0xF400 and every
    # 0x40 after it. They turn out to hold almost nothing.
    'one_page_ff': 'one-internal-ff-full.bin',
    'one_spare_page_ff': 'one2-internal-ff-full.bin',
    'h600_page_ff': '600-internal-ff-full.bin',
    # The bench Harmony 650's, matching its own backup. It is what tells that unit from the
    # Harmony 600, which shares its product id and architecture.
    'h650_page_ff': '20260927T0840Z-h650-internal-ff-region.bin',
    # The same staged application, read again while the remote was stranded in
    # safe mode. Kept alongside rather than replacing anything, because its whole value is the
    # comparison: it is byte identical to the other two copies, which is how we know entering safe
    # mode erased internal program flash and left external flash alone.
    'h525_staged_firmware': '20260811-harmony-525-flash-810000-safemode.bin',
    'one34_region2': 'one-3.4-Region_2-decoded.bin',
    'one_safemode': 'one-safemode-gspm-base0x2000-raw64k.bin',
    'h700_code': '700-2.8-Region_2-code-base0x9000.bin',
    'h700_gspm': '700-2.8-Region_3-gspm-base0x20000.bin',
    'h600_code': '600-0.2-code-base0x9000-TRUNCATED64k.bin',
    # The same image, complete, read off the remote across both internal pages. Kept alongside the
    # truncated one rather than replacing it: the agreement between the two is the evidence.
    'h600_code_complete': '600-0.2-code-base0x9000-COMPLETE.bin',
    # The Harmony One's 0xFE internal page, read off the spare remote: the bootloader and the
    # image at +0x1000, which no package in the corpus contains because arch 12 runs its
    # application from external NOR. The 0xFF page is deliberately absent from this table, since
    # it holds that unit's identity block.
    'one_internal_fe': 'one-3.4-internal-page-fe.bin',
    # The 600's 0xFE page: bootloader, the safe mode image at +0x1000 that nothing had read before,
    # and the application firmware from +0x9000. Its 0xFF page is absent for the same reason as the
    # Ones': it holds the identity block.
    'h600_internal_fe': '600-0.2-internal-page-fe.bin',
    # The 600's safe mode config, read off its external flash at 0x020000. That address had only
    # ever been established from the 700's update package, so this is the arch 14 layout confirmed
    # on the model it is claimed for. 8192 bytes as read; the container is the first 7115.
    'h600_safemode_gspm': '600-0.2-safemode-gspm-base0x20000.bin',
    # The Harmony 650 update package, the third and last published Harmony firmware. It sat in
    # arch 14, so arch 14 has three published firmware images and three safe mode configs where
    # arch 12 has one of each, and a fourth image in the bench Harmony 650's own 0.2 below.
    'h650_code': '650-0.4-Region_2-code-base0x9000.bin',
    'h650_safemode_gspm': '650-0.4-Region_3-gspm-base0x20000.bin',
    # The bench Harmony 650's own application, read off the remote across both
    # internal pages. Version 0.2 where the published package is 0.4, and its header checksum verifies
    # over all 70336 bytes. Most of it sits at the same address as the Harmony 600's 0.2, and a part
    # near the top 12 and 240 bytes lower.
    'h650_bench_code': '650-0.2-code-base0x9000-bench.bin',
    # The Harmony 300 and Harmony 350 firmware, fetched from Logitech's own software update
    # service. **The fourth published Harmony firmware and the
    # first that did not come from a third party repair site**: the service serves it under
    # skin 104 and its own manifest names skins 78, 79 and 104.
    # **It is the Harmony 350's application and not the Harmony 300's**, which is a near copy of it,
    # `tests/harmony_300_350/test_harmony_300_350_images.py`.
    # A plain PIC18 image executing at 0x9000, like every arch 14 one, which is why the file name
    # follows their convention.
    'h350_code': '350-1.4-Region_2-code-base0x9000.bin',
    # The same firmware as the vendor serves it, ZIP and all, so a test can start from the
    # artefact rather than from a file this project produced out of it. Its Description.xml is
    # what states the checksum seed and algorithm derived from config trailers.
    'h350_package': 'skin104-harmony350-production-1.4.0.0',
    # The bench Harmony 350's own bootloader and safe mode image, read off it as the files
    # `/fw/bootloader` and `/fw/safemode`, read only, into the lab's
    # `reads/20261027T1929Z-h350-fw/`. Neither is in Logitech's package, which carries the application
    # alone, so these are what answered how a 350 of this family is recovered,
    # `tests/harmony_300_350/test_harmony_350_boot.py`. They load at 0x000000 and 0x001000. The safe mode file is the
    # image less its last eight bytes, because the remote states an internal image's size as its
    # header's length field.
    #
    # **These four names are paths under the lab, not bare file names**, because the lab now holds
    # three folders each with a `fw_bootloader.bin` or `fw_safemode.bin` of its own and a lookup by
    # bare name returns whichever the walk reaches first. `_find` resolves a name with a slash from
    # the lab's root. The Harmony 300's three images and the Harmony 350's application, each as the
    # unit serves it, were read into `reads/20261031T-h300-fw/` and
    # `reads/20261031T-h350-fw-first/` (a second identical read of each sits beside them), and are what
    # `tests/harmony_300_350/test_harmony_300_350_images.py` compares. `h350_unit_code` is the package image less
    # its last eight bytes, byte for byte, which is what shows the package is what a 350 runs.
    # The firmware package Logitech's update service serves the Harmony Touch, both channels, and the
    # Touch's identity file read with a setup on it, which
    # `tests/harmony_touch/test_harmony_touch_image.py` holds against the image. The identity file
    # carries the unit's serial, so only named fields are read out of it.
    'touch_package_production': 'firmware/packages/sus/skin99-touch-production-4.15.330.hfw2',
    'touch_package_preview': 'firmware/packages/sus/skin99-touch-preview-4.15.250.hfw2',
    'touch_sysinfo': 'reads/20261102T0854Z-touch-usercfg/sysinfo.txt',
    # One sync of the bench Touch recorded through the lab's inspectable copy of Harmony Desktop,
    # `packages/usb/test/touch/touch-recording-decoder.test.ts` reads it; named here to keep the two tables identical.
    'touch_sync_recording': 'reads/20261102T1350Z-touch-sync-harmony-desktop/bridge.log',
    # The full setup's sync and the reverse sync after it, read by `packages/usb/test/touch/touch-recording-decoder.test.ts`.
    'touch_full_sync_recording': 'reads/20261102T1520Z-touch-sync-full-setup/bridge.log',
    'touch_reverse_sync_recording': 'reads/20261102T1524Z-touch-reverse-sync/bridge.log',
    # The first request sent the bench Touch, `getconfighash`, read by `packages/remote/test/touch/touch-confighash.test.ts`;
    # then the first sync answered by this project and the recovery after it, read by
    # `packages/remote/test/touch/touch-answer-rule-runs.test.ts`. Named here to keep the two tables identical.
    'touch_confighash_read': 'reads/20261105T0930Z-touch-confighash/answer.txt',
    # The first read of the bench Touch's power source, read by `packages/usb/test/touch/touch-power-read.test.ts`.
    'touch_power_source_read': 'reads/20261114T2049Z-touch-powerstate/powerstate.bin',
    'touch_first_sync_confighash_before': 'reads/20261105T1051Z-touch-confighash/answer.txt',
    'touch_first_sync_handover_list': 'reads/20261105T1051Z-touch-sync-unchanged/003-request-list-answer.txt',
    'touch_first_sync_handover_answers': 'reads/20261105T1051Z-touch-sync-unchanged/004-answers-request.txt',
    'touch_first_sync_list': 'reads/20261105T1051Z-touch-sync-unchanged/009-request-list-answer.txt',
    'touch_first_sync_answers': 'reads/20261105T1051Z-touch-sync-unchanged/010-answers-request.txt',
    'touch_first_sync_answers_reply': 'reads/20261105T1051Z-touch-sync-unchanged/010-answers-answer.txt',
    'touch_first_sync_favourites_list': 'reads/20261105T1051Z-touch-sync-unchanged/012-request-list-answer.txt',
    'touch_recovery_confighash_running': 'reads/20261105T1052Z-touch-confighash/answer.txt',
    'touch_recovery_abort': 'reads/20261105T1054Z-touch-recover-abort/answer.txt',
    'touch_recovery_confighash_after': 'reads/20261105T1054Z-touch-confighash/answer.txt',
    'touch_recovery_reboot': 'reads/20261105T1054Z-touch-recover-reboot/answer.txt',
    # The second sync answered by this project, which the remote committed, and the config
    # hash before and after it, read by `packages/remote/test/touch/touch-answer-rule-runs.test.ts`. Named here to keep the two
    # tables identical.
    'touch_second_sync_confighash_before': 'reads/20261105T1217Z-touch-confighash/answer.txt',
    'touch_second_sync_confighash_after': 'reads/20261105T1218Z-touch-confighash/answer.txt',
    'touch_second_sync_handover_list': 'reads/20261105T1218Z-touch-sync-unchanged/003-request-list-answer.txt',
    'touch_second_sync_handover_answers': 'reads/20261105T1218Z-touch-sync-unchanged/004-answers-request.txt',
    'touch_second_sync_handover_reply': 'reads/20261105T1218Z-touch-sync-unchanged/004-answers-answer.txt',
    'touch_second_sync_list_1': 'reads/20261105T1218Z-touch-sync-unchanged/006-request-list-answer.txt',
    'touch_second_sync_answers_1': 'reads/20261105T1218Z-touch-sync-unchanged/007-answers-request.txt',
    'touch_second_sync_reply_1': 'reads/20261105T1218Z-touch-sync-unchanged/007-answers-answer.txt',
    'touch_second_sync_list_2': 'reads/20261105T1218Z-touch-sync-unchanged/008-request-list-answer.txt',
    'touch_second_sync_list_3': 'reads/20261105T1218Z-touch-sync-unchanged/009-request-list-answer.txt',
    'touch_second_sync_answers_3': 'reads/20261105T1218Z-touch-sync-unchanged/010-answers-request.txt',
    'touch_second_sync_reply_3': 'reads/20261105T1218Z-touch-sync-unchanged/010-answers-answer.txt',
    'touch_second_sync_list_4': 'reads/20261105T1218Z-touch-sync-unchanged/011-request-list-answer.txt',
    'touch_second_sync_answers_4': 'reads/20261105T1218Z-touch-sync-unchanged/012-answers-request.txt',
    'touch_second_sync_reply_4': 'reads/20261105T1218Z-touch-sync-unchanged/012-answers-answer.txt',
    'touch_second_sync_list_5': 'reads/20261105T1218Z-touch-sync-unchanged/013-request-list-answer.txt',
    'touch_second_sync_answers_5': 'reads/20261105T1218Z-touch-sync-unchanged/014-answers-request.txt',
    'touch_second_sync_reply_5': 'reads/20261105T1218Z-touch-sync-unchanged/014-answers-answer.txt',
    'touch_second_sync_list_6': 'reads/20261105T1218Z-touch-sync-unchanged/015-request-list-answer.txt',
    'touch_second_sync_list_7': 'reads/20261105T1218Z-touch-sync-unchanged/016-request-list-answer.txt',
    'touch_second_sync_answers_7': 'reads/20261105T1218Z-touch-sync-unchanged/017-answers-request.txt',
    'touch_second_sync_reply_7': 'reads/20261105T1218Z-touch-sync-unchanged/017-answers-answer.txt',
    'touch_second_sync_list_8': 'reads/20261105T1218Z-touch-sync-unchanged/018-request-list-answer.txt',
    'touch_second_sync_answers_8': 'reads/20261105T1218Z-touch-sync-unchanged/019-answers-request.txt',
    'touch_second_sync_reply_8': 'reads/20261105T1218Z-touch-sync-unchanged/019-answers-answer.txt',
    # The first set answered with 200, the remote's own six documents under tags of ours, the set,
    # the config hash after it and the third `--unchanged` run, read by `packages/remote/test/touch/touch-answer-rule-runs.test.ts`.
    # Named here to keep the two tables identical.
    'touch_own_set': 'work/touch-firmware/sets/6.8-own-documents/set.json',
    'touch_own_set_confighash_after': 'reads/20261105T1418Z-touch-confighash/answer.txt',
    'touch_own_set_sync_handover_list': 'reads/20261105T1418Z-touch-sync-set/003-request-list-answer.txt',
    'touch_own_set_sync_handover_answers': 'reads/20261105T1418Z-touch-sync-set/004-answers-request.txt',
    'touch_own_set_sync_handover_reply': 'reads/20261105T1418Z-touch-sync-set/004-answers-answer.txt',
    'touch_own_set_sync_list_1': 'reads/20261105T1418Z-touch-sync-set/006-request-list-answer.txt',
    'touch_own_set_sync_answers_1': 'reads/20261105T1418Z-touch-sync-set/007-answers-request.txt',
    'touch_own_set_sync_reply_1': 'reads/20261105T1418Z-touch-sync-set/007-answers-answer.txt',
    'touch_own_set_sync_announcement_1': 'reads/20261105T1418Z-touch-sync-set/007-answers-announcement-answer.txt',
    'touch_own_set_sync_list_2': 'reads/20261105T1418Z-touch-sync-set/008-request-list-answer.txt',
    'touch_own_set_sync_list_3': 'reads/20261105T1418Z-touch-sync-set/009-request-list-answer.txt',
    'touch_own_set_sync_answers_3': 'reads/20261105T1418Z-touch-sync-set/010-answers-request.txt',
    'touch_own_set_sync_reply_3': 'reads/20261105T1418Z-touch-sync-set/010-answers-answer.txt',
    'touch_own_set_sync_list_4': 'reads/20261105T1418Z-touch-sync-set/011-request-list-answer.txt',
    'touch_own_set_sync_answers_4': 'reads/20261105T1418Z-touch-sync-set/012-answers-request.txt',
    'touch_own_set_sync_reply_4': 'reads/20261105T1418Z-touch-sync-set/012-answers-answer.txt',
    'touch_own_set_sync_list_5': 'reads/20261105T1418Z-touch-sync-set/013-request-list-answer.txt',
    'touch_own_set_sync_answers_5': 'reads/20261105T1418Z-touch-sync-set/014-answers-request.txt',
    'touch_own_set_sync_reply_5': 'reads/20261105T1418Z-touch-sync-set/014-answers-answer.txt',
    'touch_own_set_sync_list_6': 'reads/20261105T1418Z-touch-sync-set/015-request-list-answer.txt',
    'touch_own_set_sync_list_7': 'reads/20261105T1418Z-touch-sync-set/016-request-list-answer.txt',
    'touch_own_set_sync_answers_7': 'reads/20261105T1418Z-touch-sync-set/017-answers-request.txt',
    'touch_own_set_sync_reply_7': 'reads/20261105T1418Z-touch-sync-set/017-answers-answer.txt',
    'touch_own_set_sync_list_8': 'reads/20261105T1418Z-touch-sync-set/018-request-list-answer.txt',
    'touch_own_set_sync_answers_8': 'reads/20261105T1418Z-touch-sync-set/019-answers-request.txt',
    'touch_own_set_sync_reply_8': 'reads/20261105T1418Z-touch-sync-set/019-answers-answer.txt',
    'touch_own_set_unchanged_handover_list': 'reads/20261105T1419Z-touch-sync-unchanged/003-request-list-answer.txt',
    'touch_own_set_unchanged_handover_answers': 'reads/20261105T1419Z-touch-sync-unchanged/004-answers-request.txt',
    'touch_own_set_unchanged_list_1': 'reads/20261105T1419Z-touch-sync-unchanged/006-request-list-answer.txt',
    'touch_own_set_unchanged_answers_1': 'reads/20261105T1419Z-touch-sync-unchanged/007-answers-request.txt',
    'touch_own_set_unchanged_list_2': 'reads/20261105T1419Z-touch-sync-unchanged/008-request-list-answer.txt',
    'touch_own_set_unchanged_list_3': 'reads/20261105T1419Z-touch-sync-unchanged/009-request-list-answer.txt',
    'touch_own_set_unchanged_answers_3': 'reads/20261105T1419Z-touch-sync-unchanged/010-answers-request.txt',
    'touch_own_set_unchanged_list_4': 'reads/20261105T1419Z-touch-sync-unchanged/011-request-list-answer.txt',
    'touch_own_set_unchanged_answers_4': 'reads/20261105T1419Z-touch-sync-unchanged/012-answers-request.txt',
    'touch_own_set_unchanged_list_5': 'reads/20261105T1419Z-touch-sync-unchanged/013-request-list-answer.txt',
    'touch_own_set_unchanged_answers_5': 'reads/20261105T1419Z-touch-sync-unchanged/014-answers-request.txt',
    'touch_own_set_unchanged_list_6': 'reads/20261105T1419Z-touch-sync-unchanged/015-request-list-answer.txt',
    'touch_own_set_unchanged_list_7': 'reads/20261105T1419Z-touch-sync-unchanged/016-request-list-answer.txt',
    'touch_own_set_unchanged_answers_7': 'reads/20261105T1419Z-touch-sync-unchanged/017-answers-request.txt',
    'touch_own_set_unchanged_list_8': 'reads/20261105T1419Z-touch-sync-unchanged/018-request-list-answer.txt',
    'touch_own_set_unchanged_answers_8': 'reads/20261105T1419Z-touch-sync-unchanged/019-answers-request.txt',
    # The first changes, four syncs each changing one value of one document and putting it back, the config
    # hash around each, the closing `--unchanged` run and the three bench runs that timed the delay, read by
    # `packages/remote/test/touch/touch-answer-rule-runs.test.ts`. Named here to keep the two tables identical.
    'touch_changed_set_delay': 'work/touch-firmware/sets/6.9-delay/set.json',
    'touch_changed_set_delay_back': 'work/touch-firmware/sets/6.9-delay-back/set.json',
    'touch_changed_set_label': 'work/touch-firmware/sets/6.9-label/set.json',
    'touch_changed_set_label_back': 'work/touch-firmware/sets/6.9-label-back/set.json',
    'touch_changed_confighash_1_before': 'reads/20261105T1457Z-touch-confighash/answer.txt',
    'touch_changed_confighash_1_after': 'reads/20261105T1458Z-touch-confighash/answer.txt',
    'touch_changed_confighash_2_before': 'reads/20261105T1502Z-touch-confighash/answer.txt',
    'touch_changed_confighash_2_after': 'reads/20261105T1502Z-touch-confighash-2/answer.txt',
    'touch_changed_confighash_3_before': 'reads/20261105T1504Z-touch-confighash/answer.txt',
    'touch_changed_confighash_3_after': 'reads/20261105T1505Z-touch-confighash/answer.txt',
    'touch_changed_confighash_4_before': 'reads/20261105T1505Z-touch-confighash-2/answer.txt',
    'touch_changed_confighash_4_after': 'reads/20261105T1506Z-touch-confighash/answer.txt',
    'touch_changed_ir_before': 'bench/records/20261105T145423Z-ir-test-harmony-touch-the-test-sequence-s-delay.json',
    'touch_changed_ir_delay': 'bench/records/20261105T150025Z-ir-test-harmony-touch-the-test-sequence-s-delay.json',
    'touch_changed_ir_back': 'bench/records/20261105T150311Z-ir-test-harmony-touch-the-test-sequence-s-delay.json',
    # The two infrared monitor runs of the bench checks that measured the Touch's keys, the calibration of the full
    # bench test's engine model, packages/bench/test/touch71.test.ts.
    'touch_monitor_ir_checks': 'bench/records/20261103T070731Z-ir-test-harmony-touch-off-held-device-mode-left-by-home-and-a-long-press.json',
    'touch_monitor_ir_home': 'bench/records/20261103T072815Z-ir-test-harmony-touch-the-home-button-leaves-device-mode.json',
    # The Touch's first full bench test: the ten complete runs and the monitor's log that holds
    # them and the live retest of the three presses they missed, packages/bench/test/touch71-runs.test.ts.
    'touch_7_1_starts': 'bench/records/20261106T092337Z-ir-test-harmony-touch-7-1-every-activity-started-from-off-and-off.json',
    'touch_7_1_switches': 'bench/records/20261106T092617Z-ir-test-harmony-touch-7-1-switching-between-activities.json',
    'touch_7_1_favourites': 'bench/records/20261106T092913Z-ir-test-harmony-touch-7-1-the-favourite-channels-and-their-logos.json',
    'touch_7_1_watch_tv_keys': 'bench/records/20261106T093034Z-ir-test-harmony-touch-7-1-the-keys-in-watch-tv.json',
    'touch_7_1_blu_ray_keys': 'bench/records/20261106T093236Z-ir-test-harmony-touch-7-1-the-keys-in-watch-a-blu-ray.json',
    'touch_7_1_music_keys': 'bench/records/20261106T093422Z-ir-test-harmony-touch-7-1-the-keys-in-listen-to-music.json',
    'touch_7_1_switch_box_keys': 'bench/records/20261106T093610Z-ir-test-harmony-touch-7-1-the-keys-in-switch-box.json',
    'touch_7_1_game_keys': 'bench/records/20261106T093742Z-ir-test-harmony-touch-7-1-the-keys-in-play-a-game.json',
    'touch_7_1_device_mode_1': 'bench/records/20261106T093952Z-ir-test-harmony-touch-7-1-device-mode-1-of-2-lg-tv-denon-av-receiver-blu-ray.json',
    'touch_7_1_device_mode_2': 'bench/records/20261106T094316Z-ir-test-harmony-touch-7-1-device-mode-2-of-2-plex-kpn-xbox.json',
    'touch_7_1_monitor': 'bench/records/20261105T1728Z-ir-monitor.jsonl',
    'touch_changed_sync_1_outcome': 'reads/20261105T1457Z-touch-sync-set/outcome.json',
    'touch_changed_sync_1_handover_list': 'reads/20261105T1457Z-touch-sync-set/003-request-list-answer.txt',
    'touch_changed_sync_1_handover_answers': 'reads/20261105T1457Z-touch-sync-set/004-answers-request.txt',
    'touch_changed_sync_1_list_1': 'reads/20261105T1457Z-touch-sync-set/006-request-list-answer.txt',
    'touch_changed_sync_1_answers_1': 'reads/20261105T1457Z-touch-sync-set/007-answers-request.txt',
    'touch_changed_sync_1_list_2': 'reads/20261105T1457Z-touch-sync-set/008-request-list-answer.txt',
    'touch_changed_sync_1_list_3': 'reads/20261105T1457Z-touch-sync-set/009-request-list-answer.txt',
    'touch_changed_sync_1_answers_3': 'reads/20261105T1457Z-touch-sync-set/010-answers-request.txt',
    'touch_changed_sync_1_list_4': 'reads/20261105T1457Z-touch-sync-set/011-request-list-answer.txt',
    'touch_changed_sync_1_answers_4': 'reads/20261105T1457Z-touch-sync-set/012-answers-request.txt',
    'touch_changed_sync_1_list_5': 'reads/20261105T1457Z-touch-sync-set/013-request-list-answer.txt',
    'touch_changed_sync_1_answers_5': 'reads/20261105T1457Z-touch-sync-set/014-answers-request.txt',
    'touch_changed_sync_1_list_6': 'reads/20261105T1457Z-touch-sync-set/015-request-list-answer.txt',
    'touch_changed_sync_1_list_7': 'reads/20261105T1457Z-touch-sync-set/016-request-list-answer.txt',
    'touch_changed_sync_1_answers_7': 'reads/20261105T1457Z-touch-sync-set/017-answers-request.txt',
    'touch_changed_sync_1_list_8': 'reads/20261105T1457Z-touch-sync-set/018-request-list-answer.txt',
    'touch_changed_sync_1_answers_8': 'reads/20261105T1457Z-touch-sync-set/019-answers-request.txt',
    'touch_changed_sync_1_reply_1': 'reads/20261105T1457Z-touch-sync-set/007-answers-answer.txt',
    'touch_changed_sync_2_outcome': 'reads/20261105T1502Z-touch-sync-set/outcome.json',
    'touch_changed_sync_2_handover_list': 'reads/20261105T1502Z-touch-sync-set/003-request-list-answer.txt',
    'touch_changed_sync_2_handover_answers': 'reads/20261105T1502Z-touch-sync-set/004-answers-request.txt',
    'touch_changed_sync_2_list_1': 'reads/20261105T1502Z-touch-sync-set/006-request-list-answer.txt',
    'touch_changed_sync_2_answers_1': 'reads/20261105T1502Z-touch-sync-set/007-answers-request.txt',
    'touch_changed_sync_2_list_2': 'reads/20261105T1502Z-touch-sync-set/008-request-list-answer.txt',
    'touch_changed_sync_2_list_3': 'reads/20261105T1502Z-touch-sync-set/009-request-list-answer.txt',
    'touch_changed_sync_2_answers_3': 'reads/20261105T1502Z-touch-sync-set/010-answers-request.txt',
    'touch_changed_sync_2_list_4': 'reads/20261105T1502Z-touch-sync-set/011-request-list-answer.txt',
    'touch_changed_sync_2_answers_4': 'reads/20261105T1502Z-touch-sync-set/012-answers-request.txt',
    'touch_changed_sync_2_list_5': 'reads/20261105T1502Z-touch-sync-set/013-request-list-answer.txt',
    'touch_changed_sync_2_answers_5': 'reads/20261105T1502Z-touch-sync-set/014-answers-request.txt',
    'touch_changed_sync_2_list_6': 'reads/20261105T1502Z-touch-sync-set/015-request-list-answer.txt',
    'touch_changed_sync_2_list_7': 'reads/20261105T1502Z-touch-sync-set/016-request-list-answer.txt',
    'touch_changed_sync_2_answers_7': 'reads/20261105T1502Z-touch-sync-set/017-answers-request.txt',
    'touch_changed_sync_2_list_8': 'reads/20261105T1502Z-touch-sync-set/018-request-list-answer.txt',
    'touch_changed_sync_2_answers_8': 'reads/20261105T1502Z-touch-sync-set/019-answers-request.txt',
    'touch_changed_sync_2_reply_1': 'reads/20261105T1502Z-touch-sync-set/007-answers-answer.txt',
    'touch_changed_sync_3_outcome': 'reads/20261105T1504Z-touch-sync-set/outcome.json',
    'touch_changed_sync_3_handover_list': 'reads/20261105T1504Z-touch-sync-set/003-request-list-answer.txt',
    'touch_changed_sync_3_handover_answers': 'reads/20261105T1504Z-touch-sync-set/004-answers-request.txt',
    'touch_changed_sync_3_list_1': 'reads/20261105T1504Z-touch-sync-set/006-request-list-answer.txt',
    'touch_changed_sync_3_answers_1': 'reads/20261105T1504Z-touch-sync-set/007-answers-request.txt',
    'touch_changed_sync_3_list_2': 'reads/20261105T1504Z-touch-sync-set/008-request-list-answer.txt',
    'touch_changed_sync_3_list_3': 'reads/20261105T1504Z-touch-sync-set/009-request-list-answer.txt',
    'touch_changed_sync_3_answers_3': 'reads/20261105T1504Z-touch-sync-set/010-answers-request.txt',
    'touch_changed_sync_3_list_4': 'reads/20261105T1504Z-touch-sync-set/011-request-list-answer.txt',
    'touch_changed_sync_3_answers_4': 'reads/20261105T1504Z-touch-sync-set/012-answers-request.txt',
    'touch_changed_sync_3_list_5': 'reads/20261105T1504Z-touch-sync-set/013-request-list-answer.txt',
    'touch_changed_sync_3_answers_5': 'reads/20261105T1504Z-touch-sync-set/014-answers-request.txt',
    'touch_changed_sync_3_list_6': 'reads/20261105T1504Z-touch-sync-set/015-request-list-answer.txt',
    'touch_changed_sync_3_list_7': 'reads/20261105T1504Z-touch-sync-set/016-request-list-answer.txt',
    'touch_changed_sync_3_answers_7': 'reads/20261105T1504Z-touch-sync-set/017-answers-request.txt',
    'touch_changed_sync_3_list_8': 'reads/20261105T1504Z-touch-sync-set/018-request-list-answer.txt',
    'touch_changed_sync_3_answers_8': 'reads/20261105T1504Z-touch-sync-set/019-answers-request.txt',
    'touch_changed_sync_3_reply_1': 'reads/20261105T1504Z-touch-sync-set/007-answers-answer.txt',
    'touch_changed_sync_4_outcome': 'reads/20261105T1505Z-touch-sync-set/outcome.json',
    'touch_changed_sync_4_handover_list': 'reads/20261105T1505Z-touch-sync-set/003-request-list-answer.txt',
    'touch_changed_sync_4_handover_answers': 'reads/20261105T1505Z-touch-sync-set/004-answers-request.txt',
    'touch_changed_sync_4_list_1': 'reads/20261105T1505Z-touch-sync-set/006-request-list-answer.txt',
    'touch_changed_sync_4_answers_1': 'reads/20261105T1505Z-touch-sync-set/007-answers-request.txt',
    'touch_changed_sync_4_list_2': 'reads/20261105T1505Z-touch-sync-set/008-request-list-answer.txt',
    'touch_changed_sync_4_list_3': 'reads/20261105T1505Z-touch-sync-set/009-request-list-answer.txt',
    'touch_changed_sync_4_answers_3': 'reads/20261105T1505Z-touch-sync-set/010-answers-request.txt',
    'touch_changed_sync_4_list_4': 'reads/20261105T1505Z-touch-sync-set/011-request-list-answer.txt',
    'touch_changed_sync_4_answers_4': 'reads/20261105T1505Z-touch-sync-set/012-answers-request.txt',
    'touch_changed_sync_4_list_5': 'reads/20261105T1505Z-touch-sync-set/013-request-list-answer.txt',
    'touch_changed_sync_4_answers_5': 'reads/20261105T1505Z-touch-sync-set/014-answers-request.txt',
    'touch_changed_sync_4_list_6': 'reads/20261105T1505Z-touch-sync-set/015-request-list-answer.txt',
    'touch_changed_sync_4_list_7': 'reads/20261105T1505Z-touch-sync-set/016-request-list-answer.txt',
    'touch_changed_sync_4_answers_7': 'reads/20261105T1505Z-touch-sync-set/017-answers-request.txt',
    'touch_changed_sync_4_list_8': 'reads/20261105T1505Z-touch-sync-set/018-request-list-answer.txt',
    'touch_changed_sync_4_answers_8': 'reads/20261105T1505Z-touch-sync-set/019-answers-request.txt',
    'touch_changed_sync_4_reply_1': 'reads/20261105T1505Z-touch-sync-set/007-answers-answer.txt',
    'touch_changed_unchanged_outcome': 'reads/20261105T1506Z-touch-sync-unchanged/outcome.json',
    'touch_changed_unchanged_handover_list': 'reads/20261105T1506Z-touch-sync-unchanged/003-request-list-answer.txt',
    'touch_changed_unchanged_handover_answers': 'reads/20261105T1506Z-touch-sync-unchanged/004-answers-request.txt',
    'touch_changed_unchanged_list_1': 'reads/20261105T1506Z-touch-sync-unchanged/006-request-list-answer.txt',
    'touch_changed_unchanged_answers_1': 'reads/20261105T1506Z-touch-sync-unchanged/007-answers-request.txt',
    'touch_changed_unchanged_list_2': 'reads/20261105T1506Z-touch-sync-unchanged/008-request-list-answer.txt',
    'touch_changed_unchanged_list_3': 'reads/20261105T1506Z-touch-sync-unchanged/009-request-list-answer.txt',
    'touch_changed_unchanged_answers_3': 'reads/20261105T1506Z-touch-sync-unchanged/010-answers-request.txt',
    'touch_changed_unchanged_list_4': 'reads/20261105T1506Z-touch-sync-unchanged/011-request-list-answer.txt',
    'touch_changed_unchanged_answers_4': 'reads/20261105T1506Z-touch-sync-unchanged/012-answers-request.txt',
    'touch_changed_unchanged_list_5': 'reads/20261105T1506Z-touch-sync-unchanged/013-request-list-answer.txt',
    'touch_changed_unchanged_answers_5': 'reads/20261105T1506Z-touch-sync-unchanged/014-answers-request.txt',
    'touch_changed_unchanged_list_6': 'reads/20261105T1506Z-touch-sync-unchanged/015-request-list-answer.txt',
    'touch_changed_unchanged_list_7': 'reads/20261105T1506Z-touch-sync-unchanged/016-request-list-answer.txt',
    'touch_changed_unchanged_answers_7': 'reads/20261105T1506Z-touch-sync-unchanged/017-answers-request.txt',
    'touch_changed_unchanged_list_8': 'reads/20261105T1506Z-touch-sync-unchanged/018-request-list-answer.txt',
    'touch_changed_unchanged_answers_8': 'reads/20261105T1506Z-touch-sync-unchanged/019-answers-request.txt',
    # The first device composed by us: the two sets, the three config hash reads, the two syncs that delivered the
    # sets, the closing `--unchanged` run, the bench run and the monitor log, read by
    # packages/bench/test/touch81-runs.test.ts. Named here to keep the two tables identical.
    'touch_device_set': 'work/touch-firmware/sets/8.1-device/set.json',
    'touch_device_set_back': 'work/touch-firmware/sets/8.1-device-back/set.json',
    'touch_device_confighash_before': 'reads/20261106T1151Z-touch-confighash/answer.txt',
    'touch_device_confighash_after': 'reads/20261106T1154Z-touch-confighash/answer.txt',
    'touch_device_confighash_back': 'reads/20261106T1201Z-touch-confighash/answer.txt',
    'touch_device_sync_1_outcome': 'reads/20261106T1153Z-touch-sync-set/outcome.json',
    'touch_device_sync_1_handover_list': 'reads/20261106T1153Z-touch-sync-set/003-request-list-answer.txt',
    'touch_device_sync_1_handover_answers': 'reads/20261106T1153Z-touch-sync-set/004-answers-request.txt',
    'touch_device_sync_1_list_1': 'reads/20261106T1153Z-touch-sync-set/006-request-list-answer.txt',
    'touch_device_sync_1_list_2': 'reads/20261106T1153Z-touch-sync-set/008-request-list-answer.txt',
    'touch_device_sync_1_list_3': 'reads/20261106T1153Z-touch-sync-set/009-request-list-answer.txt',
    'touch_device_sync_1_list_4': 'reads/20261106T1153Z-touch-sync-set/011-request-list-answer.txt',
    'touch_device_sync_1_list_5': 'reads/20261106T1153Z-touch-sync-set/012-request-list-answer.txt',
    'touch_device_sync_1_list_6': 'reads/20261106T1153Z-touch-sync-set/014-request-list-answer.txt',
    'touch_device_sync_1_list_7': 'reads/20261106T1153Z-touch-sync-set/016-request-list-answer.txt',
    'touch_device_sync_1_list_8': 'reads/20261106T1153Z-touch-sync-set/017-request-list-answer.txt',
    'touch_device_sync_1_list_9': 'reads/20261106T1153Z-touch-sync-set/019-request-list-answer.txt',
    'touch_device_sync_1_answers_1': 'reads/20261106T1153Z-touch-sync-set/007-answers-request.txt',
    'touch_device_sync_1_answers_3': 'reads/20261106T1153Z-touch-sync-set/010-answers-request.txt',
    'touch_device_sync_1_answers_5': 'reads/20261106T1153Z-touch-sync-set/013-answers-request.txt',
    'touch_device_sync_1_answers_6': 'reads/20261106T1153Z-touch-sync-set/015-answers-request.txt',
    'touch_device_sync_1_answers_8': 'reads/20261106T1153Z-touch-sync-set/018-answers-request.txt',
    'touch_device_sync_1_answers_9': 'reads/20261106T1153Z-touch-sync-set/020-answers-request.txt',
    'touch_device_sync_1_reply_1': 'reads/20261106T1153Z-touch-sync-set/007-answers-answer.txt',
    'touch_device_sync_2_outcome': 'reads/20261106T1201Z-touch-sync-set/outcome.json',
    'touch_device_sync_2_handover_list': 'reads/20261106T1201Z-touch-sync-set/003-request-list-answer.txt',
    'touch_device_sync_2_handover_answers': 'reads/20261106T1201Z-touch-sync-set/004-answers-request.txt',
    'touch_device_sync_2_list_1': 'reads/20261106T1201Z-touch-sync-set/006-request-list-answer.txt',
    'touch_device_sync_2_list_2': 'reads/20261106T1201Z-touch-sync-set/008-request-list-answer.txt',
    'touch_device_sync_2_list_3': 'reads/20261106T1201Z-touch-sync-set/009-request-list-answer.txt',
    'touch_device_sync_2_list_4': 'reads/20261106T1201Z-touch-sync-set/011-request-list-answer.txt',
    'touch_device_sync_2_list_5': 'reads/20261106T1201Z-touch-sync-set/012-request-list-answer.txt',
    'touch_device_sync_2_list_6': 'reads/20261106T1201Z-touch-sync-set/014-request-list-answer.txt',
    'touch_device_sync_2_list_7': 'reads/20261106T1201Z-touch-sync-set/016-request-list-answer.txt',
    'touch_device_sync_2_list_8': 'reads/20261106T1201Z-touch-sync-set/017-request-list-answer.txt',
    'touch_device_sync_2_list_9': 'reads/20261106T1201Z-touch-sync-set/019-request-list-answer.txt',
    'touch_device_sync_2_answers_1': 'reads/20261106T1201Z-touch-sync-set/007-answers-request.txt',
    'touch_device_sync_2_answers_3': 'reads/20261106T1201Z-touch-sync-set/010-answers-request.txt',
    'touch_device_sync_2_answers_5': 'reads/20261106T1201Z-touch-sync-set/013-answers-request.txt',
    'touch_device_sync_2_answers_6': 'reads/20261106T1201Z-touch-sync-set/015-answers-request.txt',
    'touch_device_sync_2_answers_8': 'reads/20261106T1201Z-touch-sync-set/018-answers-request.txt',
    'touch_device_sync_2_answers_9': 'reads/20261106T1201Z-touch-sync-set/020-answers-request.txt',
    'touch_device_sync_2_reply_1': 'reads/20261106T1201Z-touch-sync-set/007-answers-answer.txt',
    'touch_device_unchanged_outcome': 'reads/20261106T1208Z-touch-sync-unchanged/outcome.json',
    'touch_device_unchanged_handover_list': 'reads/20261106T1208Z-touch-sync-unchanged/003-request-list-answer.txt',
    'touch_device_unchanged_handover_answers': 'reads/20261106T1208Z-touch-sync-unchanged/004-answers-request.txt',
    'touch_device_unchanged_list_1': 'reads/20261106T1208Z-touch-sync-unchanged/006-request-list-answer.txt',
    'touch_device_unchanged_list_2': 'reads/20261106T1208Z-touch-sync-unchanged/008-request-list-answer.txt',
    'touch_device_unchanged_list_3': 'reads/20261106T1208Z-touch-sync-unchanged/009-request-list-answer.txt',
    'touch_device_unchanged_list_4': 'reads/20261106T1208Z-touch-sync-unchanged/011-request-list-answer.txt',
    'touch_device_unchanged_list_5': 'reads/20261106T1208Z-touch-sync-unchanged/013-request-list-answer.txt',
    'touch_device_unchanged_list_6': 'reads/20261106T1208Z-touch-sync-unchanged/015-request-list-answer.txt',
    'touch_device_unchanged_list_7': 'reads/20261106T1208Z-touch-sync-unchanged/016-request-list-answer.txt',
    'touch_device_unchanged_list_8': 'reads/20261106T1208Z-touch-sync-unchanged/018-request-list-answer.txt',
    'touch_device_unchanged_answers_1': 'reads/20261106T1208Z-touch-sync-unchanged/007-answers-request.txt',
    'touch_device_unchanged_answers_3': 'reads/20261106T1208Z-touch-sync-unchanged/010-answers-request.txt',
    'touch_device_unchanged_answers_4': 'reads/20261106T1208Z-touch-sync-unchanged/012-answers-request.txt',
    'touch_device_unchanged_answers_5': 'reads/20261106T1208Z-touch-sync-unchanged/014-answers-request.txt',
    'touch_device_unchanged_answers_7': 'reads/20261106T1208Z-touch-sync-unchanged/017-answers-request.txt',
    'touch_device_unchanged_answers_8': 'reads/20261106T1208Z-touch-sync-unchanged/019-answers-request.txt',
    'touch_8_1_run': 'bench/records/20261106T115546Z-ir-test-harmony-touch-8-1-test-projector-in-device-mode.json',
    'touch_8_1_monitor': 'bench/records/20261106T1155Z-ir-monitor.jsonl',
    # The first activity composed by us: the two sets, the three config hash reads, the two syncs that delivered the
    # sets, the closing `--unchanged` run, the bench run and the monitor log, read by
    # packages/bench/test/touch82-runs.test.ts. Named here to keep the two tables identical.
    'touch_activity_set': 'work/touch-firmware/sets/8.2-activity/set.json',
    'touch_activity_set_back': 'work/touch-firmware/sets/8.2-activity-back/set.json',
    'touch_activity_confighash_before': 'reads/20261106T1239Z-touch-confighash/answer.txt',
    'touch_activity_confighash_after': 'reads/20261106T1240Z-touch-confighash/answer.txt',
    'touch_activity_confighash_back': 'reads/20261106T1253Z-touch-confighash/answer.txt',
    'touch_activity_sync_1_outcome': 'reads/20261106T1239Z-touch-sync-set/outcome.json',
    'touch_activity_sync_1_handover_list': 'reads/20261106T1239Z-touch-sync-set/003-request-list-answer.txt',
    'touch_activity_sync_1_handover_answers': 'reads/20261106T1239Z-touch-sync-set/004-answers-request.txt',
    'touch_activity_sync_1_list_1': 'reads/20261106T1239Z-touch-sync-set/006-request-list-answer.txt',
    'touch_activity_sync_1_list_2': 'reads/20261106T1239Z-touch-sync-set/008-request-list-answer.txt',
    'touch_activity_sync_1_list_3': 'reads/20261106T1239Z-touch-sync-set/009-request-list-answer.txt',
    'touch_activity_sync_1_list_4': 'reads/20261106T1239Z-touch-sync-set/011-request-list-answer.txt',
    'touch_activity_sync_1_list_5': 'reads/20261106T1239Z-touch-sync-set/013-request-list-answer.txt',
    'touch_activity_sync_1_list_6': 'reads/20261106T1239Z-touch-sync-set/015-request-list-answer.txt',
    'touch_activity_sync_1_list_7': 'reads/20261106T1239Z-touch-sync-set/016-request-list-answer.txt',
    'touch_activity_sync_1_list_8': 'reads/20261106T1239Z-touch-sync-set/018-request-list-answer.txt',
    'touch_activity_sync_1_answers_1': 'reads/20261106T1239Z-touch-sync-set/007-answers-request.txt',
    'touch_activity_sync_1_answers_3': 'reads/20261106T1239Z-touch-sync-set/010-answers-request.txt',
    'touch_activity_sync_1_answers_4': 'reads/20261106T1239Z-touch-sync-set/012-answers-request.txt',
    'touch_activity_sync_1_answers_5': 'reads/20261106T1239Z-touch-sync-set/014-answers-request.txt',
    'touch_activity_sync_1_answers_7': 'reads/20261106T1239Z-touch-sync-set/017-answers-request.txt',
    'touch_activity_sync_1_answers_8': 'reads/20261106T1239Z-touch-sync-set/019-answers-request.txt',
    'touch_activity_sync_1_reply_1': 'reads/20261106T1239Z-touch-sync-set/007-answers-answer.txt',
    'touch_activity_sync_2_outcome': 'reads/20261106T1253Z-touch-sync-set/outcome.json',
    'touch_activity_sync_2_handover_list': 'reads/20261106T1253Z-touch-sync-set/003-request-list-answer.txt',
    'touch_activity_sync_2_handover_answers': 'reads/20261106T1253Z-touch-sync-set/004-answers-request.txt',
    'touch_activity_sync_2_list_1': 'reads/20261106T1253Z-touch-sync-set/006-request-list-answer.txt',
    'touch_activity_sync_2_list_2': 'reads/20261106T1253Z-touch-sync-set/008-request-list-answer.txt',
    'touch_activity_sync_2_list_3': 'reads/20261106T1253Z-touch-sync-set/009-request-list-answer.txt',
    'touch_activity_sync_2_list_4': 'reads/20261106T1253Z-touch-sync-set/011-request-list-answer.txt',
    'touch_activity_sync_2_list_5': 'reads/20261106T1253Z-touch-sync-set/013-request-list-answer.txt',
    'touch_activity_sync_2_list_6': 'reads/20261106T1253Z-touch-sync-set/015-request-list-answer.txt',
    'touch_activity_sync_2_list_7': 'reads/20261106T1253Z-touch-sync-set/016-request-list-answer.txt',
    'touch_activity_sync_2_list_8': 'reads/20261106T1253Z-touch-sync-set/018-request-list-answer.txt',
    'touch_activity_sync_2_answers_1': 'reads/20261106T1253Z-touch-sync-set/007-answers-request.txt',
    'touch_activity_sync_2_answers_3': 'reads/20261106T1253Z-touch-sync-set/010-answers-request.txt',
    'touch_activity_sync_2_answers_4': 'reads/20261106T1253Z-touch-sync-set/012-answers-request.txt',
    'touch_activity_sync_2_answers_5': 'reads/20261106T1253Z-touch-sync-set/014-answers-request.txt',
    'touch_activity_sync_2_answers_7': 'reads/20261106T1253Z-touch-sync-set/017-answers-request.txt',
    'touch_activity_sync_2_answers_8': 'reads/20261106T1253Z-touch-sync-set/019-answers-request.txt',
    'touch_activity_sync_2_reply_1': 'reads/20261106T1253Z-touch-sync-set/007-answers-answer.txt',
    'touch_activity_unchanged_outcome': 'reads/20261106T1255Z-touch-sync-unchanged/outcome.json',
    'touch_activity_unchanged_handover_list': 'reads/20261106T1255Z-touch-sync-unchanged/003-request-list-answer.txt',
    'touch_activity_unchanged_handover_answers': 'reads/20261106T1255Z-touch-sync-unchanged/004-answers-request.txt',
    'touch_activity_unchanged_list_1': 'reads/20261106T1255Z-touch-sync-unchanged/006-request-list-answer.txt',
    'touch_activity_unchanged_list_2': 'reads/20261106T1255Z-touch-sync-unchanged/008-request-list-answer.txt',
    'touch_activity_unchanged_list_3': 'reads/20261106T1255Z-touch-sync-unchanged/009-request-list-answer.txt',
    'touch_activity_unchanged_list_4': 'reads/20261106T1255Z-touch-sync-unchanged/011-request-list-answer.txt',
    'touch_activity_unchanged_list_5': 'reads/20261106T1255Z-touch-sync-unchanged/013-request-list-answer.txt',
    'touch_activity_unchanged_list_6': 'reads/20261106T1255Z-touch-sync-unchanged/015-request-list-answer.txt',
    'touch_activity_unchanged_list_7': 'reads/20261106T1255Z-touch-sync-unchanged/016-request-list-answer.txt',
    'touch_activity_unchanged_list_8': 'reads/20261106T1255Z-touch-sync-unchanged/018-request-list-answer.txt',
    'touch_activity_unchanged_answers_1': 'reads/20261106T1255Z-touch-sync-unchanged/007-answers-request.txt',
    'touch_activity_unchanged_answers_3': 'reads/20261106T1255Z-touch-sync-unchanged/010-answers-request.txt',
    'touch_activity_unchanged_answers_4': 'reads/20261106T1255Z-touch-sync-unchanged/012-answers-request.txt',
    'touch_activity_unchanged_answers_5': 'reads/20261106T1255Z-touch-sync-unchanged/014-answers-request.txt',
    'touch_activity_unchanged_answers_7': 'reads/20261106T1255Z-touch-sync-unchanged/017-answers-request.txt',
    'touch_activity_unchanged_answers_8': 'reads/20261106T1255Z-touch-sync-unchanged/019-answers-request.txt',
    'touch_8_2_run': 'bench/records/20261106T124813Z-ir-test-harmony-touch-8-2-test-cinema-an-activity-of-ours.json',
    'touch_8_2_monitor': 'bench/records/20261106T1237Z-ir-monitor.jsonl',
    # The favourites composed by us: the two sets, the three config hash reads, the two syncs that delivered
    # the sets, the closing `--unchanged` run, the bench run and the monitor log, and the full bench test's favourites test run
    # again after the put back, read by packages/bench/test/touch83-runs.test.ts. Named here to keep the two tables
    # identical.
    'touch_favourites_set': 'work/touch-firmware/sets/8.3-favourites/set.json',
    'touch_favourites_set_back': 'work/touch-firmware/sets/8.3-favourites-back/set.json',
    'touch_favourites_confighash_before': 'reads/20261106T1330Z-touch-confighash/answer.txt',
    'touch_favourites_confighash_after': 'reads/20261106T1331Z-touch-confighash/answer.txt',
    'touch_favourites_confighash_back': 'reads/20261106T1340Z-touch-confighash/answer.txt',
    'touch_favourites_sync_1_outcome': 'reads/20261106T1330Z-touch-sync-set/outcome.json',
    'touch_favourites_sync_1_handover_list': 'reads/20261106T1330Z-touch-sync-set/003-request-list-answer.txt',
    'touch_favourites_sync_1_handover_answers': 'reads/20261106T1330Z-touch-sync-set/004-answers-request.txt',
    'touch_favourites_sync_1_list_1': 'reads/20261106T1330Z-touch-sync-set/006-request-list-answer.txt',
    'touch_favourites_sync_1_list_2': 'reads/20261106T1330Z-touch-sync-set/008-request-list-answer.txt',
    'touch_favourites_sync_1_list_3': 'reads/20261106T1330Z-touch-sync-set/009-request-list-answer.txt',
    'touch_favourites_sync_1_list_4': 'reads/20261106T1330Z-touch-sync-set/011-request-list-answer.txt',
    'touch_favourites_sync_1_list_5': 'reads/20261106T1330Z-touch-sync-set/013-request-list-answer.txt',
    'touch_favourites_sync_1_list_6': 'reads/20261106T1330Z-touch-sync-set/015-request-list-answer.txt',
    'touch_favourites_sync_1_list_7': 'reads/20261106T1330Z-touch-sync-set/016-request-list-answer.txt',
    'touch_favourites_sync_1_list_8': 'reads/20261106T1330Z-touch-sync-set/018-request-list-answer.txt',
    'touch_favourites_sync_1_answers_1': 'reads/20261106T1330Z-touch-sync-set/007-answers-request.txt',
    'touch_favourites_sync_1_answers_3': 'reads/20261106T1330Z-touch-sync-set/010-answers-request.txt',
    'touch_favourites_sync_1_answers_4': 'reads/20261106T1330Z-touch-sync-set/012-answers-request.txt',
    'touch_favourites_sync_1_answers_5': 'reads/20261106T1330Z-touch-sync-set/014-answers-request.txt',
    'touch_favourites_sync_1_answers_7': 'reads/20261106T1330Z-touch-sync-set/017-answers-request.txt',
    'touch_favourites_sync_1_answers_8': 'reads/20261106T1330Z-touch-sync-set/019-answers-request.txt',
    'touch_favourites_sync_1_reply_3': 'reads/20261106T1330Z-touch-sync-set/010-answers-answer.txt',
    'touch_favourites_sync_1_reply_7': 'reads/20261106T1330Z-touch-sync-set/017-answers-answer.txt',
    'touch_favourites_sync_2_outcome': 'reads/20261106T1339Z-touch-sync-set/outcome.json',
    'touch_favourites_sync_2_handover_list': 'reads/20261106T1339Z-touch-sync-set/003-request-list-answer.txt',
    'touch_favourites_sync_2_handover_answers': 'reads/20261106T1339Z-touch-sync-set/004-answers-request.txt',
    'touch_favourites_sync_2_list_1': 'reads/20261106T1339Z-touch-sync-set/006-request-list-answer.txt',
    'touch_favourites_sync_2_list_2': 'reads/20261106T1339Z-touch-sync-set/008-request-list-answer.txt',
    'touch_favourites_sync_2_list_3': 'reads/20261106T1339Z-touch-sync-set/009-request-list-answer.txt',
    'touch_favourites_sync_2_list_4': 'reads/20261106T1339Z-touch-sync-set/011-request-list-answer.txt',
    'touch_favourites_sync_2_list_5': 'reads/20261106T1339Z-touch-sync-set/013-request-list-answer.txt',
    'touch_favourites_sync_2_list_6': 'reads/20261106T1339Z-touch-sync-set/015-request-list-answer.txt',
    'touch_favourites_sync_2_list_7': 'reads/20261106T1339Z-touch-sync-set/016-request-list-answer.txt',
    'touch_favourites_sync_2_list_8': 'reads/20261106T1339Z-touch-sync-set/018-request-list-answer.txt',
    'touch_favourites_sync_2_answers_1': 'reads/20261106T1339Z-touch-sync-set/007-answers-request.txt',
    'touch_favourites_sync_2_answers_3': 'reads/20261106T1339Z-touch-sync-set/010-answers-request.txt',
    'touch_favourites_sync_2_answers_4': 'reads/20261106T1339Z-touch-sync-set/012-answers-request.txt',
    'touch_favourites_sync_2_answers_5': 'reads/20261106T1339Z-touch-sync-set/014-answers-request.txt',
    'touch_favourites_sync_2_answers_7': 'reads/20261106T1339Z-touch-sync-set/017-answers-request.txt',
    'touch_favourites_sync_2_answers_8': 'reads/20261106T1339Z-touch-sync-set/019-answers-request.txt',
    'touch_favourites_sync_2_reply_3': 'reads/20261106T1339Z-touch-sync-set/010-answers-answer.txt',
    'touch_favourites_sync_2_reply_7': 'reads/20261106T1339Z-touch-sync-set/017-answers-answer.txt',
    'touch_favourites_unchanged_outcome': 'reads/20261106T1341Z-touch-sync-unchanged/outcome.json',
    'touch_favourites_unchanged_handover_list': 'reads/20261106T1341Z-touch-sync-unchanged/003-request-list-answer.txt',
    'touch_favourites_unchanged_handover_answers': 'reads/20261106T1341Z-touch-sync-unchanged/004-answers-request.txt',
    'touch_favourites_unchanged_list_1': 'reads/20261106T1341Z-touch-sync-unchanged/006-request-list-answer.txt',
    'touch_favourites_unchanged_list_2': 'reads/20261106T1341Z-touch-sync-unchanged/008-request-list-answer.txt',
    'touch_favourites_unchanged_list_3': 'reads/20261106T1341Z-touch-sync-unchanged/009-request-list-answer.txt',
    'touch_favourites_unchanged_list_4': 'reads/20261106T1341Z-touch-sync-unchanged/011-request-list-answer.txt',
    'touch_favourites_unchanged_list_5': 'reads/20261106T1341Z-touch-sync-unchanged/013-request-list-answer.txt',
    'touch_favourites_unchanged_list_6': 'reads/20261106T1341Z-touch-sync-unchanged/015-request-list-answer.txt',
    'touch_favourites_unchanged_list_7': 'reads/20261106T1341Z-touch-sync-unchanged/016-request-list-answer.txt',
    'touch_favourites_unchanged_list_8': 'reads/20261106T1341Z-touch-sync-unchanged/018-request-list-answer.txt',
    'touch_favourites_unchanged_answers_1': 'reads/20261106T1341Z-touch-sync-unchanged/007-answers-request.txt',
    'touch_favourites_unchanged_answers_3': 'reads/20261106T1341Z-touch-sync-unchanged/010-answers-request.txt',
    'touch_favourites_unchanged_answers_4': 'reads/20261106T1341Z-touch-sync-unchanged/012-answers-request.txt',
    'touch_favourites_unchanged_answers_5': 'reads/20261106T1341Z-touch-sync-unchanged/014-answers-request.txt',
    'touch_favourites_unchanged_answers_7': 'reads/20261106T1341Z-touch-sync-unchanged/017-answers-request.txt',
    'touch_favourites_unchanged_answers_8': 'reads/20261106T1341Z-touch-sync-unchanged/019-answers-request.txt',
    'touch_8_3_run': 'bench/records/20261106T133357Z-ir-test-harmony-touch-8-3-favourites-of-ours-and-a-logo-of-ours.json',
    'touch_8_3_monitor': 'bench/records/20261106T1328Z-ir-monitor.jsonl',
    'touch_8_3_favourites_rerun': 'bench/records/20261106T134514Z-ir-test-harmony-touch-7-1-the-favourite-channels-and-their-logos.json',
    'touch_8_3_favourites_rerun_start_1': 'bench/records/20261106T134420Z-ir-test-harmony-touch-7-1-the-favourite-channels-and-their-logos.json',
    'touch_8_3_favourites_rerun_start_2': 'bench/records/20261106T134453Z-ir-test-harmony-touch-7-1-the-favourite-channels-and-their-logos.json',
    # The settings composed by us: the two sets, the three config hash reads, the two syncs that delivered
    # the sets with the reply to their kept write, and the closing `--unchanged` run, read by
    # packages/remote/test/touch84-runs.test.ts. The Context description is not a fixture: it holds the account's
    # values. Named here to keep the two tables identical.
    'touch_settings_set': 'work/touch-firmware/sets/8.4-settings/set.json',
    'touch_settings_set_back': 'work/touch-firmware/sets/8.4-settings-back/set.json',
    'touch_settings_confighash_before': 'reads/20261106T1412Z-touch-confighash/answer.txt',
    'touch_settings_confighash_after': 'reads/20261106T1413Z-touch-confighash/answer.txt',
    'touch_settings_confighash_back': 'reads/20261106T1416Z-touch-confighash/answer.txt',
    'touch_settings_sync_1_outcome': 'reads/20261106T1412Z-touch-sync-set/outcome.json',
    'touch_settings_sync_1_handover_list': 'reads/20261106T1412Z-touch-sync-set/003-request-list-answer.txt',
    'touch_settings_sync_1_handover_answers': 'reads/20261106T1412Z-touch-sync-set/004-answers-request.txt',
    'touch_settings_sync_1_list_1': 'reads/20261106T1412Z-touch-sync-set/006-request-list-answer.txt',
    'touch_settings_sync_1_list_2': 'reads/20261106T1412Z-touch-sync-set/008-request-list-answer.txt',
    'touch_settings_sync_1_list_3': 'reads/20261106T1412Z-touch-sync-set/009-request-list-answer.txt',
    'touch_settings_sync_1_list_4': 'reads/20261106T1412Z-touch-sync-set/011-request-list-answer.txt',
    'touch_settings_sync_1_list_5': 'reads/20261106T1412Z-touch-sync-set/013-request-list-answer.txt',
    'touch_settings_sync_1_list_6': 'reads/20261106T1412Z-touch-sync-set/015-request-list-answer.txt',
    'touch_settings_sync_1_list_7': 'reads/20261106T1412Z-touch-sync-set/016-request-list-answer.txt',
    'touch_settings_sync_1_list_8': 'reads/20261106T1412Z-touch-sync-set/018-request-list-answer.txt',
    'touch_settings_sync_1_answers_1': 'reads/20261106T1412Z-touch-sync-set/007-answers-request.txt',
    'touch_settings_sync_1_answers_3': 'reads/20261106T1412Z-touch-sync-set/010-answers-request.txt',
    'touch_settings_sync_1_answers_4': 'reads/20261106T1412Z-touch-sync-set/012-answers-request.txt',
    'touch_settings_sync_1_answers_5': 'reads/20261106T1412Z-touch-sync-set/014-answers-request.txt',
    'touch_settings_sync_1_answers_7': 'reads/20261106T1412Z-touch-sync-set/017-answers-request.txt',
    'touch_settings_sync_1_answers_8': 'reads/20261106T1412Z-touch-sync-set/019-answers-request.txt',
    'touch_settings_sync_1_reply_1': 'reads/20261106T1412Z-touch-sync-set/007-answers-answer.txt',
    'touch_settings_sync_2_outcome': 'reads/20261106T1415Z-touch-sync-set/outcome.json',
    'touch_settings_sync_2_handover_list': 'reads/20261106T1415Z-touch-sync-set/003-request-list-answer.txt',
    'touch_settings_sync_2_handover_answers': 'reads/20261106T1415Z-touch-sync-set/004-answers-request.txt',
    'touch_settings_sync_2_list_1': 'reads/20261106T1415Z-touch-sync-set/006-request-list-answer.txt',
    'touch_settings_sync_2_list_2': 'reads/20261106T1415Z-touch-sync-set/008-request-list-answer.txt',
    'touch_settings_sync_2_list_3': 'reads/20261106T1415Z-touch-sync-set/009-request-list-answer.txt',
    'touch_settings_sync_2_list_4': 'reads/20261106T1415Z-touch-sync-set/011-request-list-answer.txt',
    'touch_settings_sync_2_list_5': 'reads/20261106T1415Z-touch-sync-set/013-request-list-answer.txt',
    'touch_settings_sync_2_list_6': 'reads/20261106T1415Z-touch-sync-set/015-request-list-answer.txt',
    'touch_settings_sync_2_list_7': 'reads/20261106T1415Z-touch-sync-set/016-request-list-answer.txt',
    'touch_settings_sync_2_list_8': 'reads/20261106T1415Z-touch-sync-set/018-request-list-answer.txt',
    'touch_settings_sync_2_answers_1': 'reads/20261106T1415Z-touch-sync-set/007-answers-request.txt',
    'touch_settings_sync_2_answers_3': 'reads/20261106T1415Z-touch-sync-set/010-answers-request.txt',
    'touch_settings_sync_2_answers_4': 'reads/20261106T1415Z-touch-sync-set/012-answers-request.txt',
    'touch_settings_sync_2_answers_5': 'reads/20261106T1415Z-touch-sync-set/014-answers-request.txt',
    'touch_settings_sync_2_answers_7': 'reads/20261106T1415Z-touch-sync-set/017-answers-request.txt',
    'touch_settings_sync_2_answers_8': 'reads/20261106T1415Z-touch-sync-set/019-answers-request.txt',
    'touch_settings_sync_2_reply_1': 'reads/20261106T1415Z-touch-sync-set/007-answers-answer.txt',
    'touch_settings_unchanged_outcome': 'reads/20261106T1418Z-touch-sync-unchanged/outcome.json',
    'touch_settings_unchanged_handover_list': 'reads/20261106T1418Z-touch-sync-unchanged/003-request-list-answer.txt',
    'touch_settings_unchanged_handover_answers': 'reads/20261106T1418Z-touch-sync-unchanged/004-answers-request.txt',
    'touch_settings_unchanged_list_1': 'reads/20261106T1418Z-touch-sync-unchanged/006-request-list-answer.txt',
    'touch_settings_unchanged_list_2': 'reads/20261106T1418Z-touch-sync-unchanged/008-request-list-answer.txt',
    'touch_settings_unchanged_list_3': 'reads/20261106T1418Z-touch-sync-unchanged/009-request-list-answer.txt',
    'touch_settings_unchanged_list_4': 'reads/20261106T1418Z-touch-sync-unchanged/011-request-list-answer.txt',
    'touch_settings_unchanged_list_5': 'reads/20261106T1418Z-touch-sync-unchanged/013-request-list-answer.txt',
    'touch_settings_unchanged_list_6': 'reads/20261106T1418Z-touch-sync-unchanged/015-request-list-answer.txt',
    'touch_settings_unchanged_list_7': 'reads/20261106T1418Z-touch-sync-unchanged/016-request-list-answer.txt',
    'touch_settings_unchanged_list_8': 'reads/20261106T1418Z-touch-sync-unchanged/018-request-list-answer.txt',
    'touch_settings_unchanged_answers_1': 'reads/20261106T1418Z-touch-sync-unchanged/007-answers-request.txt',
    'touch_settings_unchanged_answers_3': 'reads/20261106T1418Z-touch-sync-unchanged/010-answers-request.txt',
    'touch_settings_unchanged_answers_4': 'reads/20261106T1418Z-touch-sync-unchanged/012-answers-request.txt',
    'touch_settings_unchanged_answers_5': 'reads/20261106T1418Z-touch-sync-unchanged/014-answers-request.txt',
    'touch_settings_unchanged_answers_7': 'reads/20261106T1418Z-touch-sync-unchanged/017-answers-request.txt',
    'touch_settings_unchanged_answers_8': 'reads/20261106T1418Z-touch-sync-unchanged/019-answers-request.txt',
    # The first removal: the two sets, the five config hash reads, the first try that stopped on a
    # USB read timeout with what it kept, the two committed syncs with the reply to their kept write, the closing
    # `--unchanged` run, the bench run and the monitor log, read by packages/bench/test/touch85-runs.test.ts.
    # Named here to keep the two tables identical.
    'touch_removal_set': 'work/touch-firmware/sets/8.5-removal/set.json',
    'touch_removal_set_back': 'work/touch-firmware/sets/8.5-removal-back/set.json',
    'touch_removal_confighash_before': 'reads/20261106T1452Z-touch-confighash/answer.txt',
    'touch_removal_confighash_stopped_1': 'reads/20261106T1454Z-touch-confighash/answer.txt',
    'touch_removal_confighash_stopped_2': 'reads/20261106T1455Z-touch-confighash/answer.txt',
    'touch_removal_confighash_after': 'reads/20261106T1456Z-touch-confighash/answer.txt',
    'touch_removal_confighash_back': 'reads/20261106T1501Z-touch-confighash/answer.txt',
    'touch_removal_stopped_outcome': 'reads/20261106T1453Z-touch-sync-set/outcome.json',
    'touch_removal_stopped_log': 'reads/20261106T1453Z-touch-sync-set/log.txt',
    'touch_removal_stopped_handover_list': 'reads/20261106T1453Z-touch-sync-set/003-request-list-answer.txt',
    'touch_removal_stopped_handover_answers': 'reads/20261106T1453Z-touch-sync-set/004-answers-request.txt',
    'touch_removal_stopped_sync_answer': 'reads/20261106T1453Z-touch-sync-set/005-sync-answer.txt',
    'touch_removal_stopped_list_1': 'reads/20261106T1453Z-touch-sync-set/006-request-list-answer.txt',
    'touch_removal_stopped_answers_1': 'reads/20261106T1453Z-touch-sync-set/007-answers-request.txt',
    'touch_removal_sync_1_outcome': 'reads/20261106T1456Z-touch-sync-set/outcome.json',
    'touch_removal_sync_1_handover_list': 'reads/20261106T1456Z-touch-sync-set/003-request-list-answer.txt',
    'touch_removal_sync_1_handover_answers': 'reads/20261106T1456Z-touch-sync-set/004-answers-request.txt',
    'touch_removal_sync_1_list_1': 'reads/20261106T1456Z-touch-sync-set/006-request-list-answer.txt',
    'touch_removal_sync_1_list_2': 'reads/20261106T1456Z-touch-sync-set/008-request-list-answer.txt',
    'touch_removal_sync_1_list_3': 'reads/20261106T1456Z-touch-sync-set/009-request-list-answer.txt',
    'touch_removal_sync_1_list_4': 'reads/20261106T1456Z-touch-sync-set/011-request-list-answer.txt',
    'touch_removal_sync_1_list_5': 'reads/20261106T1456Z-touch-sync-set/013-request-list-answer.txt',
    'touch_removal_sync_1_list_6': 'reads/20261106T1456Z-touch-sync-set/015-request-list-answer.txt',
    'touch_removal_sync_1_list_7': 'reads/20261106T1456Z-touch-sync-set/016-request-list-answer.txt',
    'touch_removal_sync_1_list_8': 'reads/20261106T1456Z-touch-sync-set/018-request-list-answer.txt',
    'touch_removal_sync_1_answers_1': 'reads/20261106T1456Z-touch-sync-set/007-answers-request.txt',
    'touch_removal_sync_1_answers_3': 'reads/20261106T1456Z-touch-sync-set/010-answers-request.txt',
    'touch_removal_sync_1_answers_4': 'reads/20261106T1456Z-touch-sync-set/012-answers-request.txt',
    'touch_removal_sync_1_answers_5': 'reads/20261106T1456Z-touch-sync-set/014-answers-request.txt',
    'touch_removal_sync_1_answers_7': 'reads/20261106T1456Z-touch-sync-set/017-answers-request.txt',
    'touch_removal_sync_1_answers_8': 'reads/20261106T1456Z-touch-sync-set/019-answers-request.txt',
    'touch_removal_sync_1_reply_1': 'reads/20261106T1456Z-touch-sync-set/007-answers-answer.txt',
    'touch_removal_sync_2_outcome': 'reads/20261106T1501Z-touch-sync-set/outcome.json',
    'touch_removal_sync_2_handover_list': 'reads/20261106T1501Z-touch-sync-set/003-request-list-answer.txt',
    'touch_removal_sync_2_handover_answers': 'reads/20261106T1501Z-touch-sync-set/004-answers-request.txt',
    'touch_removal_sync_2_list_1': 'reads/20261106T1501Z-touch-sync-set/006-request-list-answer.txt',
    'touch_removal_sync_2_list_2': 'reads/20261106T1501Z-touch-sync-set/008-request-list-answer.txt',
    'touch_removal_sync_2_list_3': 'reads/20261106T1501Z-touch-sync-set/009-request-list-answer.txt',
    'touch_removal_sync_2_list_4': 'reads/20261106T1501Z-touch-sync-set/011-request-list-answer.txt',
    'touch_removal_sync_2_list_5': 'reads/20261106T1501Z-touch-sync-set/013-request-list-answer.txt',
    'touch_removal_sync_2_list_6': 'reads/20261106T1501Z-touch-sync-set/015-request-list-answer.txt',
    'touch_removal_sync_2_list_7': 'reads/20261106T1501Z-touch-sync-set/016-request-list-answer.txt',
    'touch_removal_sync_2_list_8': 'reads/20261106T1501Z-touch-sync-set/018-request-list-answer.txt',
    'touch_removal_sync_2_answers_1': 'reads/20261106T1501Z-touch-sync-set/007-answers-request.txt',
    'touch_removal_sync_2_answers_3': 'reads/20261106T1501Z-touch-sync-set/010-answers-request.txt',
    'touch_removal_sync_2_answers_4': 'reads/20261106T1501Z-touch-sync-set/012-answers-request.txt',
    'touch_removal_sync_2_answers_5': 'reads/20261106T1501Z-touch-sync-set/014-answers-request.txt',
    'touch_removal_sync_2_answers_7': 'reads/20261106T1501Z-touch-sync-set/017-answers-request.txt',
    'touch_removal_sync_2_answers_8': 'reads/20261106T1501Z-touch-sync-set/019-answers-request.txt',
    'touch_removal_sync_2_reply_1': 'reads/20261106T1501Z-touch-sync-set/007-answers-answer.txt',
    'touch_removal_unchanged_outcome': 'reads/20261106T1503Z-touch-sync-unchanged/outcome.json',
    'touch_removal_unchanged_handover_list': 'reads/20261106T1503Z-touch-sync-unchanged/003-request-list-answer.txt',
    'touch_removal_unchanged_handover_answers': 'reads/20261106T1503Z-touch-sync-unchanged/004-answers-request.txt',
    'touch_removal_unchanged_list_1': 'reads/20261106T1503Z-touch-sync-unchanged/006-request-list-answer.txt',
    'touch_removal_unchanged_list_2': 'reads/20261106T1503Z-touch-sync-unchanged/008-request-list-answer.txt',
    'touch_removal_unchanged_list_3': 'reads/20261106T1503Z-touch-sync-unchanged/009-request-list-answer.txt',
    'touch_removal_unchanged_list_4': 'reads/20261106T1503Z-touch-sync-unchanged/011-request-list-answer.txt',
    'touch_removal_unchanged_list_5': 'reads/20261106T1503Z-touch-sync-unchanged/013-request-list-answer.txt',
    'touch_removal_unchanged_list_6': 'reads/20261106T1503Z-touch-sync-unchanged/015-request-list-answer.txt',
    'touch_removal_unchanged_list_7': 'reads/20261106T1503Z-touch-sync-unchanged/016-request-list-answer.txt',
    'touch_removal_unchanged_list_8': 'reads/20261106T1503Z-touch-sync-unchanged/018-request-list-answer.txt',
    'touch_removal_unchanged_answers_1': 'reads/20261106T1503Z-touch-sync-unchanged/007-answers-request.txt',
    'touch_removal_unchanged_answers_3': 'reads/20261106T1503Z-touch-sync-unchanged/010-answers-request.txt',
    'touch_removal_unchanged_answers_4': 'reads/20261106T1503Z-touch-sync-unchanged/012-answers-request.txt',
    'touch_removal_unchanged_answers_5': 'reads/20261106T1503Z-touch-sync-unchanged/014-answers-request.txt',
    'touch_removal_unchanged_answers_7': 'reads/20261106T1503Z-touch-sync-unchanged/017-answers-request.txt',
    'touch_removal_unchanged_answers_8': 'reads/20261106T1503Z-touch-sync-unchanged/019-answers-request.txt',
    'touch_8_5_run': 'bench/records/20261106T145719Z-ir-test-harmony-touch-8-5-listen-to-music-and-the-denon-av-receiver-taken-out.json',
    'touch_8_5_monitor': 'bench/records/20261106T1444Z-ir-monitor.jsonl',
    # The whole test setup composed onto the recorded set: the two sets, the three config hash reads, the two committed syncs
    # with the reply to their kept write, the closing `--unchanged` run, the ten full bench test runs with the three
    # superseded attempts, and the monitor log, read by packages/bench/test/touch86-runs.test.ts.
    # Named here to keep the two tables identical.
    'touch_setup_set': 'work/touch-firmware/sets/8.6-setup/set.json',
    'touch_setup_set_back': 'work/touch-firmware/sets/8.6-setup-back/set.json',
    'touch_setup_confighash_before': 'reads/20261107T0904Z-touch-confighash/answer.txt',
    'touch_setup_confighash_after': 'reads/20261107T0905Z-touch-confighash/answer.txt',
    'touch_setup_confighash_back': 'reads/20261107T0933Z-touch-confighash/answer.txt',
    'touch_setup_sync_1_outcome': 'reads/20261107T0904Z-touch-sync-set/outcome.json',
    'touch_setup_sync_1_handover_list': 'reads/20261107T0904Z-touch-sync-set/003-request-list-answer.txt',
    'touch_setup_sync_1_handover_answers': 'reads/20261107T0904Z-touch-sync-set/004-answers-request.txt',
    'touch_setup_sync_1_list_1': 'reads/20261107T0904Z-touch-sync-set/006-request-list-answer.txt',
    'touch_setup_sync_1_list_2': 'reads/20261107T0904Z-touch-sync-set/008-request-list-answer.txt',
    'touch_setup_sync_1_list_3': 'reads/20261107T0904Z-touch-sync-set/009-request-list-answer.txt',
    'touch_setup_sync_1_list_4': 'reads/20261107T0904Z-touch-sync-set/011-request-list-answer.txt',
    'touch_setup_sync_1_list_5': 'reads/20261107T0904Z-touch-sync-set/013-request-list-answer.txt',
    'touch_setup_sync_1_list_6': 'reads/20261107T0904Z-touch-sync-set/015-request-list-answer.txt',
    'touch_setup_sync_1_list_7': 'reads/20261107T0904Z-touch-sync-set/016-request-list-answer.txt',
    'touch_setup_sync_1_list_8': 'reads/20261107T0904Z-touch-sync-set/018-request-list-answer.txt',
    'touch_setup_sync_1_answers_1': 'reads/20261107T0904Z-touch-sync-set/007-answers-request.txt',
    'touch_setup_sync_1_answers_3': 'reads/20261107T0904Z-touch-sync-set/010-answers-request.txt',
    'touch_setup_sync_1_answers_4': 'reads/20261107T0904Z-touch-sync-set/012-answers-request.txt',
    'touch_setup_sync_1_answers_5': 'reads/20261107T0904Z-touch-sync-set/014-answers-request.txt',
    'touch_setup_sync_1_answers_7': 'reads/20261107T0904Z-touch-sync-set/017-answers-request.txt',
    'touch_setup_sync_1_answers_8': 'reads/20261107T0904Z-touch-sync-set/019-answers-request.txt',
    'touch_setup_sync_1_reply_1': 'reads/20261107T0904Z-touch-sync-set/007-answers-answer.txt',
    'touch_setup_sync_2_outcome': 'reads/20261107T0932Z-touch-sync-set/outcome.json',
    'touch_setup_sync_2_handover_list': 'reads/20261107T0932Z-touch-sync-set/003-request-list-answer.txt',
    'touch_setup_sync_2_handover_answers': 'reads/20261107T0932Z-touch-sync-set/004-answers-request.txt',
    'touch_setup_sync_2_list_1': 'reads/20261107T0932Z-touch-sync-set/006-request-list-answer.txt',
    'touch_setup_sync_2_list_2': 'reads/20261107T0932Z-touch-sync-set/008-request-list-answer.txt',
    'touch_setup_sync_2_list_3': 'reads/20261107T0932Z-touch-sync-set/009-request-list-answer.txt',
    'touch_setup_sync_2_list_4': 'reads/20261107T0932Z-touch-sync-set/011-request-list-answer.txt',
    'touch_setup_sync_2_list_5': 'reads/20261107T0932Z-touch-sync-set/013-request-list-answer.txt',
    'touch_setup_sync_2_list_6': 'reads/20261107T0932Z-touch-sync-set/015-request-list-answer.txt',
    'touch_setup_sync_2_list_7': 'reads/20261107T0932Z-touch-sync-set/016-request-list-answer.txt',
    'touch_setup_sync_2_list_8': 'reads/20261107T0932Z-touch-sync-set/018-request-list-answer.txt',
    'touch_setup_sync_2_answers_1': 'reads/20261107T0932Z-touch-sync-set/007-answers-request.txt',
    'touch_setup_sync_2_answers_3': 'reads/20261107T0932Z-touch-sync-set/010-answers-request.txt',
    'touch_setup_sync_2_answers_4': 'reads/20261107T0932Z-touch-sync-set/012-answers-request.txt',
    'touch_setup_sync_2_answers_5': 'reads/20261107T0932Z-touch-sync-set/014-answers-request.txt',
    'touch_setup_sync_2_answers_7': 'reads/20261107T0932Z-touch-sync-set/017-answers-request.txt',
    'touch_setup_sync_2_answers_8': 'reads/20261107T0932Z-touch-sync-set/019-answers-request.txt',
    'touch_setup_sync_2_reply_1': 'reads/20261107T0932Z-touch-sync-set/007-answers-answer.txt',
    'touch_setup_unchanged_outcome': 'reads/20261107T0934Z-touch-sync-unchanged/outcome.json',
    'touch_setup_unchanged_handover_list': 'reads/20261107T0934Z-touch-sync-unchanged/003-request-list-answer.txt',
    'touch_setup_unchanged_handover_answers': 'reads/20261107T0934Z-touch-sync-unchanged/004-answers-request.txt',
    'touch_setup_unchanged_list_1': 'reads/20261107T0934Z-touch-sync-unchanged/006-request-list-answer.txt',
    'touch_setup_unchanged_list_2': 'reads/20261107T0934Z-touch-sync-unchanged/008-request-list-answer.txt',
    'touch_setup_unchanged_list_3': 'reads/20261107T0934Z-touch-sync-unchanged/009-request-list-answer.txt',
    'touch_setup_unchanged_list_4': 'reads/20261107T0934Z-touch-sync-unchanged/011-request-list-answer.txt',
    'touch_setup_unchanged_list_5': 'reads/20261107T0934Z-touch-sync-unchanged/013-request-list-answer.txt',
    'touch_setup_unchanged_list_6': 'reads/20261107T0934Z-touch-sync-unchanged/015-request-list-answer.txt',
    'touch_setup_unchanged_list_7': 'reads/20261107T0934Z-touch-sync-unchanged/016-request-list-answer.txt',
    'touch_setup_unchanged_list_8': 'reads/20261107T0934Z-touch-sync-unchanged/018-request-list-answer.txt',
    'touch_setup_unchanged_answers_1': 'reads/20261107T0934Z-touch-sync-unchanged/007-answers-request.txt',
    'touch_setup_unchanged_answers_3': 'reads/20261107T0934Z-touch-sync-unchanged/010-answers-request.txt',
    'touch_setup_unchanged_answers_4': 'reads/20261107T0934Z-touch-sync-unchanged/012-answers-request.txt',
    'touch_setup_unchanged_answers_5': 'reads/20261107T0934Z-touch-sync-unchanged/014-answers-request.txt',
    'touch_setup_unchanged_answers_7': 'reads/20261107T0934Z-touch-sync-unchanged/017-answers-request.txt',
    'touch_setup_unchanged_answers_8': 'reads/20261107T0934Z-touch-sync-unchanged/019-answers-request.txt',
    'touch_8_6_starts': 'bench/records/20261107T091013Z-ir-test-harmony-touch-7-1-every-activity-started-from-off-and-off.json',
    'touch_8_6_switches': 'bench/records/20261107T091226Z-ir-test-harmony-touch-7-1-switching-between-activities.json',
    'touch_8_6_favourites': 'bench/records/20261107T091458Z-ir-test-harmony-touch-7-1-the-favourite-channels-and-their-logos.json',
    'touch_8_6_watch_tv_keys': 'bench/records/20261107T091550Z-ir-test-harmony-touch-7-1-the-keys-in-watch-tv.json',
    'touch_8_6_blu_ray_keys': 'bench/records/20261107T091724Z-ir-test-harmony-touch-7-1-the-keys-in-watch-a-blu-ray.json',
    'touch_8_6_music_keys': 'bench/records/20261107T091930Z-ir-test-harmony-touch-7-1-the-keys-in-listen-to-music.json',
    'touch_8_6_switch_box_keys': 'bench/records/20261107T092039Z-ir-test-harmony-touch-7-1-the-keys-in-switch-box.json',
    'touch_8_6_game_keys': 'bench/records/20261107T092211Z-ir-test-harmony-touch-7-1-the-keys-in-play-a-game.json',
    'touch_8_6_device_mode_1': 'bench/records/20261107T092336Z-ir-test-harmony-touch-7-1-device-mode-1-of-2-lg-tv-denon-av-receiver-blu-ray.json',
    'touch_8_6_device_mode_2': 'bench/records/20261107T092705Z-ir-test-harmony-touch-7-1-device-mode-2-of-2-plex-kpn-xbox.json',
    'touch_8_6_favourites_superseded': 'bench/records/20261107T091413Z-ir-test-harmony-touch-7-1-the-favourite-channels-and-their-logos.json',
    'touch_8_6_music_keys_superseded_1': 'bench/records/20261107T091912Z-ir-test-harmony-touch-7-1-the-keys-in-listen-to-music.json',
    'touch_8_6_music_keys_superseded_2': 'bench/records/20261107T091922Z-ir-test-harmony-touch-7-1-the-keys-in-listen-to-music.json',
    'touch_8_6_monitor': 'bench/records/20261107T0904Z-ir-monitor.jsonl',
    # The whole test setup built from nothing: the set, its put back and the account's description; packages/lab names why.
    'touch_nothing_set': 'work/touch-firmware/sets/9.1-nothing/set.json',
    'touch_nothing_set_back': 'work/touch-firmware/sets/9.1-nothing-back/set.json',
    'touch_nothing_account': 'work/touch-firmware/descriptions/9.1-account.json',
    # The empty configuration: the two sets, the four config hash reads, the two committed
    # syncs with the replies to their kept write and to the line up's write, the closing `--unchanged` run, the
    # photograph of the favourites page and the monitor log, read by packages/bench/test/touch92-runs.test.ts.
    # Named here to keep the two tables identical.
    'touch_empty_set': 'work/touch-firmware/sets/9.2-empty/set.json',
    'touch_empty_set_back': 'work/touch-firmware/sets/9.2-empty-back/set.json',
    'touch_empty_confighash_before': 'reads/20261107T1124Z-touch-confighash/answer.txt',
    'touch_empty_confighash_after': 'reads/20261107T1125Z-touch-confighash/answer.txt',
    'touch_empty_confighash_restarted': 'reads/20261107T1135Z-touch-confighash/answer.txt',
    'touch_empty_confighash_back': 'reads/20261107T1136Z-touch-confighash/answer.txt',
    'touch_empty_sync_1_outcome': 'reads/20261107T1125Z-touch-sync-set/outcome.json',
    'touch_empty_sync_1_handover_list': 'reads/20261107T1125Z-touch-sync-set/003-request-list-answer.txt',
    'touch_empty_sync_1_handover_answers': 'reads/20261107T1125Z-touch-sync-set/004-answers-request.txt',
    'touch_empty_sync_1_list_1': 'reads/20261107T1125Z-touch-sync-set/006-request-list-answer.txt',
    'touch_empty_sync_1_list_2': 'reads/20261107T1125Z-touch-sync-set/008-request-list-answer.txt',
    'touch_empty_sync_1_list_3': 'reads/20261107T1125Z-touch-sync-set/009-request-list-answer.txt',
    'touch_empty_sync_1_list_4': 'reads/20261107T1125Z-touch-sync-set/011-request-list-answer.txt',
    'touch_empty_sync_1_answers_1': 'reads/20261107T1125Z-touch-sync-set/007-answers-request.txt',
    'touch_empty_sync_1_answers_3': 'reads/20261107T1125Z-touch-sync-set/010-answers-request.txt',
    'touch_empty_sync_1_answers_4': 'reads/20261107T1125Z-touch-sync-set/012-answers-request.txt',
    'touch_empty_sync_1_reply_1': 'reads/20261107T1125Z-touch-sync-set/007-answers-answer.txt',
    'touch_empty_sync_2_outcome': 'reads/20261107T1135Z-touch-sync-set/outcome.json',
    'touch_empty_sync_2_handover_list': 'reads/20261107T1135Z-touch-sync-set/003-request-list-answer.txt',
    'touch_empty_sync_2_handover_answers': 'reads/20261107T1135Z-touch-sync-set/004-answers-request.txt',
    'touch_empty_sync_2_list_1': 'reads/20261107T1135Z-touch-sync-set/006-request-list-answer.txt',
    'touch_empty_sync_2_list_2': 'reads/20261107T1135Z-touch-sync-set/008-request-list-answer.txt',
    'touch_empty_sync_2_list_3': 'reads/20261107T1135Z-touch-sync-set/009-request-list-answer.txt',
    'touch_empty_sync_2_list_4': 'reads/20261107T1135Z-touch-sync-set/011-request-list-answer.txt',
    'touch_empty_sync_2_list_5': 'reads/20261107T1135Z-touch-sync-set/013-request-list-answer.txt',
    'touch_empty_sync_2_list_6': 'reads/20261107T1135Z-touch-sync-set/015-request-list-answer.txt',
    'touch_empty_sync_2_list_7': 'reads/20261107T1135Z-touch-sync-set/016-request-list-answer.txt',
    'touch_empty_sync_2_list_8': 'reads/20261107T1135Z-touch-sync-set/018-request-list-answer.txt',
    'touch_empty_sync_2_answers_1': 'reads/20261107T1135Z-touch-sync-set/007-answers-request.txt',
    'touch_empty_sync_2_answers_3': 'reads/20261107T1135Z-touch-sync-set/010-answers-request.txt',
    'touch_empty_sync_2_answers_4': 'reads/20261107T1135Z-touch-sync-set/012-answers-request.txt',
    'touch_empty_sync_2_answers_5': 'reads/20261107T1135Z-touch-sync-set/014-answers-request.txt',
    'touch_empty_sync_2_answers_7': 'reads/20261107T1135Z-touch-sync-set/017-answers-request.txt',
    'touch_empty_sync_2_answers_8': 'reads/20261107T1135Z-touch-sync-set/019-answers-request.txt',
    'touch_empty_sync_2_reply_1': 'reads/20261107T1135Z-touch-sync-set/007-answers-answer.txt',
    'touch_empty_sync_2_reply_5': 'reads/20261107T1135Z-touch-sync-set/014-answers-answer.txt',
    'touch_empty_unchanged_outcome': 'reads/20261107T1138Z-touch-sync-unchanged/outcome.json',
    'touch_empty_unchanged_handover_list': 'reads/20261107T1138Z-touch-sync-unchanged/003-request-list-answer.txt',
    'touch_empty_unchanged_handover_answers': 'reads/20261107T1138Z-touch-sync-unchanged/004-answers-request.txt',
    'touch_empty_unchanged_list_1': 'reads/20261107T1138Z-touch-sync-unchanged/006-request-list-answer.txt',
    'touch_empty_unchanged_list_2': 'reads/20261107T1138Z-touch-sync-unchanged/008-request-list-answer.txt',
    'touch_empty_unchanged_list_3': 'reads/20261107T1138Z-touch-sync-unchanged/009-request-list-answer.txt',
    'touch_empty_unchanged_list_4': 'reads/20261107T1138Z-touch-sync-unchanged/011-request-list-answer.txt',
    'touch_empty_unchanged_list_5': 'reads/20261107T1138Z-touch-sync-unchanged/013-request-list-answer.txt',
    'touch_empty_unchanged_list_6': 'reads/20261107T1138Z-touch-sync-unchanged/015-request-list-answer.txt',
    'touch_empty_unchanged_list_7': 'reads/20261107T1138Z-touch-sync-unchanged/016-request-list-answer.txt',
    'touch_empty_unchanged_list_8': 'reads/20261107T1138Z-touch-sync-unchanged/018-request-list-answer.txt',
    'touch_empty_unchanged_answers_1': 'reads/20261107T1138Z-touch-sync-unchanged/007-answers-request.txt',
    'touch_empty_unchanged_answers_3': 'reads/20261107T1138Z-touch-sync-unchanged/010-answers-request.txt',
    'touch_empty_unchanged_answers_4': 'reads/20261107T1138Z-touch-sync-unchanged/012-answers-request.txt',
    'touch_empty_unchanged_answers_5': 'reads/20261107T1138Z-touch-sync-unchanged/014-answers-request.txt',
    'touch_empty_unchanged_answers_7': 'reads/20261107T1138Z-touch-sync-unchanged/017-answers-request.txt',
    'touch_empty_unchanged_answers_8': 'reads/20261107T1138Z-touch-sync-unchanged/019-answers-request.txt',
    'touch_9_2_favourites_photo': 'bench/records/20261107T1130Z-touch-9.2-empty-favourites-photo.png',
    'touch_9_2_monitor': 'bench/records/20261107T1124Z-ir-monitor.jsonl',
    # The set built from nothing delivered to the bench Touch: the three config hash reads, the two committed
    # syncs with the replies to their kept write and to the forward run's picture write, the closing `--unchanged`
    # run, the one bench test with its two attempts started again, the monitor log and the two photographs, read by
    # packages/bench/test/touch94-runs.test.ts. Named here to keep the two tables identical.
    'touch_nothing_confighash_before': 'reads/20261107T1316Z-touch-confighash/answer.txt',
    'touch_nothing_confighash_after': 'reads/20261107T1317Z-touch-confighash/answer.txt',
    'touch_nothing_confighash_back': 'reads/20261107T1333Z-touch-confighash/answer.txt',
    'touch_nothing_sync_1_outcome': 'reads/20261107T1317Z-touch-sync-set/outcome.json',
    'touch_nothing_sync_1_handover_list': 'reads/20261107T1317Z-touch-sync-set/003-request-list-answer.txt',
    'touch_nothing_sync_1_handover_answers': 'reads/20261107T1317Z-touch-sync-set/004-answers-request.txt',
    'touch_nothing_sync_1_list_1': 'reads/20261107T1317Z-touch-sync-set/006-request-list-answer.txt',
    'touch_nothing_sync_1_list_2': 'reads/20261107T1317Z-touch-sync-set/008-request-list-answer.txt',
    'touch_nothing_sync_1_list_3': 'reads/20261107T1317Z-touch-sync-set/009-request-list-answer.txt',
    'touch_nothing_sync_1_list_4': 'reads/20261107T1317Z-touch-sync-set/011-request-list-answer.txt',
    'touch_nothing_sync_1_list_5': 'reads/20261107T1317Z-touch-sync-set/013-request-list-answer.txt',
    'touch_nothing_sync_1_list_6': 'reads/20261107T1317Z-touch-sync-set/015-request-list-answer.txt',
    'touch_nothing_sync_1_list_7': 'reads/20261107T1317Z-touch-sync-set/016-request-list-answer.txt',
    'touch_nothing_sync_1_list_8': 'reads/20261107T1317Z-touch-sync-set/018-request-list-answer.txt',
    'touch_nothing_sync_1_answers_1': 'reads/20261107T1317Z-touch-sync-set/007-answers-request.txt',
    'touch_nothing_sync_1_answers_3': 'reads/20261107T1317Z-touch-sync-set/010-answers-request.txt',
    'touch_nothing_sync_1_answers_4': 'reads/20261107T1317Z-touch-sync-set/012-answers-request.txt',
    'touch_nothing_sync_1_answers_5': 'reads/20261107T1317Z-touch-sync-set/014-answers-request.txt',
    'touch_nothing_sync_1_answers_7': 'reads/20261107T1317Z-touch-sync-set/017-answers-request.txt',
    'touch_nothing_sync_1_answers_8': 'reads/20261107T1317Z-touch-sync-set/019-answers-request.txt',
    'touch_nothing_sync_1_reply_1': 'reads/20261107T1317Z-touch-sync-set/007-answers-answer.txt',
    'touch_nothing_sync_1_reply_7': 'reads/20261107T1317Z-touch-sync-set/017-answers-answer.txt',
    'touch_nothing_sync_2_outcome': 'reads/20261107T1332Z-touch-sync-set/outcome.json',
    'touch_nothing_sync_2_handover_list': 'reads/20261107T1332Z-touch-sync-set/003-request-list-answer.txt',
    'touch_nothing_sync_2_handover_answers': 'reads/20261107T1332Z-touch-sync-set/004-answers-request.txt',
    'touch_nothing_sync_2_list_1': 'reads/20261107T1332Z-touch-sync-set/006-request-list-answer.txt',
    'touch_nothing_sync_2_list_2': 'reads/20261107T1332Z-touch-sync-set/008-request-list-answer.txt',
    'touch_nothing_sync_2_list_3': 'reads/20261107T1332Z-touch-sync-set/009-request-list-answer.txt',
    'touch_nothing_sync_2_list_4': 'reads/20261107T1332Z-touch-sync-set/011-request-list-answer.txt',
    'touch_nothing_sync_2_list_5': 'reads/20261107T1332Z-touch-sync-set/013-request-list-answer.txt',
    'touch_nothing_sync_2_list_6': 'reads/20261107T1332Z-touch-sync-set/015-request-list-answer.txt',
    'touch_nothing_sync_2_list_7': 'reads/20261107T1332Z-touch-sync-set/016-request-list-answer.txt',
    'touch_nothing_sync_2_list_8': 'reads/20261107T1332Z-touch-sync-set/018-request-list-answer.txt',
    'touch_nothing_sync_2_answers_1': 'reads/20261107T1332Z-touch-sync-set/007-answers-request.txt',
    'touch_nothing_sync_2_answers_3': 'reads/20261107T1332Z-touch-sync-set/010-answers-request.txt',
    'touch_nothing_sync_2_answers_4': 'reads/20261107T1332Z-touch-sync-set/012-answers-request.txt',
    'touch_nothing_sync_2_answers_5': 'reads/20261107T1332Z-touch-sync-set/014-answers-request.txt',
    'touch_nothing_sync_2_answers_7': 'reads/20261107T1332Z-touch-sync-set/017-answers-request.txt',
    'touch_nothing_sync_2_answers_8': 'reads/20261107T1332Z-touch-sync-set/019-answers-request.txt',
    'touch_nothing_sync_2_reply_1': 'reads/20261107T1332Z-touch-sync-set/007-answers-answer.txt',
    'touch_nothing_unchanged_outcome': 'reads/20261107T1336Z-touch-sync-unchanged/outcome.json',
    'touch_nothing_unchanged_handover_list': 'reads/20261107T1336Z-touch-sync-unchanged/003-request-list-answer.txt',
    'touch_nothing_unchanged_handover_answers': 'reads/20261107T1336Z-touch-sync-unchanged/004-answers-request.txt',
    'touch_nothing_unchanged_list_1': 'reads/20261107T1336Z-touch-sync-unchanged/006-request-list-answer.txt',
    'touch_nothing_unchanged_list_2': 'reads/20261107T1336Z-touch-sync-unchanged/008-request-list-answer.txt',
    'touch_nothing_unchanged_list_3': 'reads/20261107T1336Z-touch-sync-unchanged/009-request-list-answer.txt',
    'touch_nothing_unchanged_list_4': 'reads/20261107T1336Z-touch-sync-unchanged/011-request-list-answer.txt',
    'touch_nothing_unchanged_list_5': 'reads/20261107T1336Z-touch-sync-unchanged/013-request-list-answer.txt',
    'touch_nothing_unchanged_list_6': 'reads/20261107T1336Z-touch-sync-unchanged/015-request-list-answer.txt',
    'touch_nothing_unchanged_list_7': 'reads/20261107T1336Z-touch-sync-unchanged/016-request-list-answer.txt',
    'touch_nothing_unchanged_list_8': 'reads/20261107T1336Z-touch-sync-unchanged/018-request-list-answer.txt',
    'touch_nothing_unchanged_answers_1': 'reads/20261107T1336Z-touch-sync-unchanged/007-answers-request.txt',
    'touch_nothing_unchanged_answers_3': 'reads/20261107T1336Z-touch-sync-unchanged/010-answers-request.txt',
    'touch_nothing_unchanged_answers_4': 'reads/20261107T1336Z-touch-sync-unchanged/012-answers-request.txt',
    'touch_nothing_unchanged_answers_5': 'reads/20261107T1336Z-touch-sync-unchanged/014-answers-request.txt',
    'touch_nothing_unchanged_answers_7': 'reads/20261107T1336Z-touch-sync-unchanged/017-answers-request.txt',
    'touch_nothing_unchanged_answers_8': 'reads/20261107T1336Z-touch-sync-unchanged/019-answers-request.txt',
    'touch_9_4_starts': 'bench/records/20261107T132641Z-ir-test-harmony-touch-7-1-every-activity-started-from-off-and-off.json',
    'touch_9_4_starts_superseded_1': 'bench/records/20261107T132514Z-ir-test-harmony-touch-7-1-every-activity-started-from-off-and-off.json',
    'touch_9_4_starts_superseded_2': 'bench/records/20261107T132537Z-ir-test-harmony-touch-7-1-every-activity-started-from-off-and-off.json',
    'touch_9_4_monitor': 'bench/records/20261107T1316Z-ir-monitor.jsonl',
    'touch_9_4_activities_photo': 'bench/records/20261107T1330Z-touch-9.4-activities-photo.png',
    'touch_9_4_powering_off_photo': 'bench/records/20261107T1330Z-touch-9.4-powering-off-photo.png',
    # The test setup's recipe synced to the bench Touch through `syncDocument`: the document, the set kept, the two
    # journals, the three config hash reads and the committed sync, read by
    # packages/remote/test/touch/touch-document-sync-runs.test.ts. Named here to keep the two tables identical.
    'touch_document_sync_document': 'work/sync-skeleton/touch-skeleton.json',
    'touch_document_sync_set': 'work/sync-skeleton/touch-skeleton.json.built-set.json',
    'touch_document_sync_dry_run_journal': 'work/sync-skeleton/touch-skeleton.json.sync-2026-11-14T191354694Z.log',
    'touch_document_sync_journal': 'work/sync-skeleton/touch-skeleton.json.sync-2026-11-14T195223111Z.log',
    'touch_document_sync_confighash_first': 'reads/20261114T1914Z-touch-confighash/answer.txt',
    'touch_document_sync_confighash_before': 'reads/20261114T1952Z-touch-confighash/answer.txt',
    'touch_document_sync_confighash_after': 'reads/20261114T1953Z-touch-confighash/answer.txt',
    'touch_document_sync_outcome': 'reads/20261114T1952Z-touch-sync-document/outcome.json',
    'touch_document_sync_handover_list': 'reads/20261114T1952Z-touch-sync-document/003-request-list-answer.txt',
    'touch_document_sync_handover_answers': 'reads/20261114T1952Z-touch-sync-document/004-answers-request.txt',
    'touch_document_sync_list_1': 'reads/20261114T1952Z-touch-sync-document/006-request-list-answer.txt',
    'touch_document_sync_list_2': 'reads/20261114T1952Z-touch-sync-document/008-request-list-answer.txt',
    'touch_document_sync_list_3': 'reads/20261114T1952Z-touch-sync-document/009-request-list-answer.txt',
    'touch_document_sync_list_4': 'reads/20261114T1952Z-touch-sync-document/011-request-list-answer.txt',
    'touch_document_sync_list_5': 'reads/20261114T1952Z-touch-sync-document/013-request-list-answer.txt',
    'touch_document_sync_list_6': 'reads/20261114T1952Z-touch-sync-document/015-request-list-answer.txt',
    'touch_document_sync_list_7': 'reads/20261114T1952Z-touch-sync-document/016-request-list-answer.txt',
    'touch_document_sync_list_8': 'reads/20261114T1952Z-touch-sync-document/018-request-list-answer.txt',
    'touch_document_sync_answers_1': 'reads/20261114T1952Z-touch-sync-document/007-answers-request.txt',
    'touch_document_sync_answers_3': 'reads/20261114T1952Z-touch-sync-document/010-answers-request.txt',
    'touch_document_sync_answers_4': 'reads/20261114T1952Z-touch-sync-document/012-answers-request.txt',
    'touch_document_sync_answers_5': 'reads/20261114T1952Z-touch-sync-document/014-answers-request.txt',
    'touch_document_sync_answers_7': 'reads/20261114T1952Z-touch-sync-document/017-answers-request.txt',
    'touch_document_sync_answers_8': 'reads/20261114T1952Z-touch-sync-document/019-answers-request.txt',
    'touch_document_sync_reply_1': 'reads/20261114T1952Z-touch-sync-document/007-answers-answer.txt',
    'touch_document_sync_reply_7': 'reads/20261114T1952Z-touch-sync-document/017-answers-answer.txt',
    # A stated device state and a device's input sent on every start, on the bench Touch, both ways.
    'touch_always_send_off_document': 'work/always-send-touch/touch-on-a-change.json',
    'touch_always_send_off_set': 'work/always-send-touch/touch-on-a-change.json.built-set.json',
    'touch_always_send_off_run': 'bench/records/20261128T084624Z-ir-test-harmony-touch-a-switch-that-keeps-the-tv-s-input-setting-off.json',
    'touch_always_send_on_document': 'work/always-send-touch/touch-always-send.json',
    'touch_always_send_on_set': 'work/always-send-touch/touch-always-send.json.built-set.json',
    'touch_always_send_on_run': 'bench/records/20261128T084918Z-ir-test-harmony-touch-a-switch-that-keeps-the-tv-s-input-setting-on.json',
    # Favourite channels, an activity's own icon and a sequence at a start, on the bench Touch, and the favourites put to none.
    'touch_features_document': 'work/features-touch/touch-features.json',
    'touch_features_set': 'work/features-touch/touch-features.json.built-set.json',
    'touch_features_run': 'bench/records/20261128T163231Z-ir-test-harmony-touch-favourites-an-activity-icon-and-a-sequence-at-a-start.json',
    'touch_features_no_favourites_document': 'work/features-touch/touch-features-no-favourites.json',
    'touch_features_no_favourites_set': 'work/features-touch/touch-features-no-favourites.json.built-set.json',
    # The six stored documents read back off the bench Touch: the set the last sync delivered, whose documents the six
    # are compared with, a config hash read between the stopped run and its resumption, and every exchange of the eight
    # runs, one per document, the activity list's stopped run and its two resumptions among them, numbered as the run
    # kept them, with the document each finished run decoded. Read by
    # `packages/remote/test/touch/touch-read-back-runs.test.ts`.
    'touch_read_back_set': 'work/touch-read-back/delivered-set.json',
    'touch_read_back_confighash_between': 'reads/20261127T0946Z-touch-confighash/answer.txt',
    'touch_read_back_settings_1_answer': 'reads/20261127T0943Z-touch-read-back-Settings/001-confighash-answer.txt',
    'touch_read_back_settings_1_request': 'reads/20261127T0943Z-touch-read-back-Settings/001-confighash-request.txt',
    'touch_read_back_settings_2_answer': 'reads/20261127T0943Z-touch-read-back-Settings/002-provisioning-answer.txt',
    'touch_read_back_settings_2_request': 'reads/20261127T0943Z-touch-read-back-Settings/002-provisioning-request.txt',
    'touch_read_back_settings_3_answer': 'reads/20261127T0943Z-touch-read-back-Settings/003-request-list-before-answer.txt',
    'touch_read_back_settings_3_request': 'reads/20261127T0943Z-touch-read-back-Settings/003-request-list-before-request.txt',
    'touch_read_back_settings_4_answer': 'reads/20261127T0943Z-touch-read-back-Settings/004-put-answer.txt',
    'touch_read_back_settings_4_request': 'reads/20261127T0943Z-touch-read-back-Settings/004-put-request.txt',
    'touch_read_back_settings_5_answer': 'reads/20261127T0943Z-touch-read-back-Settings/005-request-list-answer.txt',
    'touch_read_back_settings_5_request': 'reads/20261127T0943Z-touch-read-back-Settings/005-request-list-request.txt',
    'touch_read_back_settings_6_announcement': 'reads/20261127T0943Z-touch-read-back-Settings/006-clearing-answer-announcement-answer.txt',
    'touch_read_back_settings_6_answer': 'reads/20261127T0943Z-touch-read-back-Settings/006-clearing-answer-answer.txt',
    'touch_read_back_settings_6_request': 'reads/20261127T0943Z-touch-read-back-Settings/006-clearing-answer-request.txt',
    'touch_read_back_settings_7_answer': 'reads/20261127T0943Z-touch-read-back-Settings/007-confighash-after-answer.txt',
    'touch_read_back_settings_7_request': 'reads/20261127T0943Z-touch-read-back-Settings/007-confighash-after-request.txt',
    'touch_read_back_settings_document': 'reads/20261127T0943Z-touch-read-back-Settings/document.json',
    'touch_read_back_settings_handed_over': 'reads/20261127T0943Z-touch-read-back-Settings/handed-over.txt',
    'touch_read_back_context_1_answer': 'reads/20261127T0946Z-touch-read-back-Context/001-confighash-answer.txt',
    'touch_read_back_context_1_request': 'reads/20261127T0946Z-touch-read-back-Context/001-confighash-request.txt',
    'touch_read_back_context_2_answer': 'reads/20261127T0946Z-touch-read-back-Context/002-provisioning-answer.txt',
    'touch_read_back_context_2_request': 'reads/20261127T0946Z-touch-read-back-Context/002-provisioning-request.txt',
    'touch_read_back_context_3_answer': 'reads/20261127T0946Z-touch-read-back-Context/003-request-list-before-answer.txt',
    'touch_read_back_context_3_request': 'reads/20261127T0946Z-touch-read-back-Context/003-request-list-before-request.txt',
    'touch_read_back_context_4_answer': 'reads/20261127T0946Z-touch-read-back-Context/004-put-answer.txt',
    'touch_read_back_context_4_request': 'reads/20261127T0946Z-touch-read-back-Context/004-put-request.txt',
    'touch_read_back_context_5_answer': 'reads/20261127T0946Z-touch-read-back-Context/005-request-list-answer.txt',
    'touch_read_back_context_5_request': 'reads/20261127T0946Z-touch-read-back-Context/005-request-list-request.txt',
    'touch_read_back_context_6_announcement': 'reads/20261127T0946Z-touch-read-back-Context/006-clearing-answer-announcement-answer.txt',
    'touch_read_back_context_6_answer': 'reads/20261127T0946Z-touch-read-back-Context/006-clearing-answer-answer.txt',
    'touch_read_back_context_6_request': 'reads/20261127T0946Z-touch-read-back-Context/006-clearing-answer-request.txt',
    'touch_read_back_context_7_answer': 'reads/20261127T0946Z-touch-read-back-Context/007-confighash-after-answer.txt',
    'touch_read_back_context_7_request': 'reads/20261127T0946Z-touch-read-back-Context/007-confighash-after-request.txt',
    'touch_read_back_context_document': 'reads/20261127T0946Z-touch-read-back-Context/document.json',
    'touch_read_back_context_handed_over': 'reads/20261127T0946Z-touch-read-back-Context/handed-over.txt',
    'touch_read_back_activities_stopped_1_answer': 'reads/20261127T0946Z-touch-read-back-ActivityList/001-confighash-answer.txt',
    'touch_read_back_activities_stopped_1_request': 'reads/20261127T0946Z-touch-read-back-ActivityList/001-confighash-request.txt',
    'touch_read_back_activities_stopped_2_answer': 'reads/20261127T0946Z-touch-read-back-ActivityList/002-provisioning-answer.txt',
    'touch_read_back_activities_stopped_2_request': 'reads/20261127T0946Z-touch-read-back-ActivityList/002-provisioning-request.txt',
    'touch_read_back_activities_stopped_3_answer': 'reads/20261127T0946Z-touch-read-back-ActivityList/003-request-list-before-answer.txt',
    'touch_read_back_activities_stopped_3_request': 'reads/20261127T0946Z-touch-read-back-ActivityList/003-request-list-before-request.txt',
    'touch_read_back_activities_stopped_4_answer': 'reads/20261127T0946Z-touch-read-back-ActivityList/004-put-answer.txt',
    'touch_read_back_activities_stopped_4_request': 'reads/20261127T0946Z-touch-read-back-ActivityList/004-put-request.txt',
    'touch_read_back_activities_resumed_1_1_answer': 'reads/20261127T0948Z-touch-read-back-ActivityList/001-confighash-answer.txt',
    'touch_read_back_activities_resumed_1_1_request': 'reads/20261127T0948Z-touch-read-back-ActivityList/001-confighash-request.txt',
    'touch_read_back_activities_resumed_1_2_answer': 'reads/20261127T0948Z-touch-read-back-ActivityList/002-provisioning-answer.txt',
    'touch_read_back_activities_resumed_1_2_request': 'reads/20261127T0948Z-touch-read-back-ActivityList/002-provisioning-request.txt',
    'touch_read_back_activities_resumed_2_1_answer': 'reads/20261127T0949Z-touch-read-back-ActivityList/001-confighash-answer.txt',
    'touch_read_back_activities_resumed_2_1_request': 'reads/20261127T0949Z-touch-read-back-ActivityList/001-confighash-request.txt',
    'touch_read_back_activities_resumed_2_2_answer': 'reads/20261127T0949Z-touch-read-back-ActivityList/002-provisioning-answer.txt',
    'touch_read_back_activities_resumed_2_2_request': 'reads/20261127T0949Z-touch-read-back-ActivityList/002-provisioning-request.txt',
    'touch_read_back_activities_resumed_2_3_answer': 'reads/20261127T0949Z-touch-read-back-ActivityList/003-request-list-answer.txt',
    'touch_read_back_activities_resumed_2_3_request': 'reads/20261127T0949Z-touch-read-back-ActivityList/003-request-list-request.txt',
    'touch_read_back_activities_resumed_2_4_announcement': 'reads/20261127T0949Z-touch-read-back-ActivityList/004-clearing-answer-announcement-answer.txt',
    'touch_read_back_activities_resumed_2_4_answer': 'reads/20261127T0949Z-touch-read-back-ActivityList/004-clearing-answer-answer.txt',
    'touch_read_back_activities_resumed_2_4_request': 'reads/20261127T0949Z-touch-read-back-ActivityList/004-clearing-answer-request.txt',
    'touch_read_back_activities_resumed_2_5_answer': 'reads/20261127T0949Z-touch-read-back-ActivityList/005-confighash-after-answer.txt',
    'touch_read_back_activities_resumed_2_5_request': 'reads/20261127T0949Z-touch-read-back-ActivityList/005-confighash-after-request.txt',
    'touch_read_back_activities_resumed_2_document': 'reads/20261127T0949Z-touch-read-back-ActivityList/document.json',
    'touch_read_back_activities_resumed_2_handed_over': 'reads/20261127T0949Z-touch-read-back-ActivityList/handed-over.txt',
    'touch_read_back_devices_1_answer': 'reads/20261127T0949Z-touch-read-back-DeviceList/001-confighash-answer.txt',
    'touch_read_back_devices_1_request': 'reads/20261127T0949Z-touch-read-back-DeviceList/001-confighash-request.txt',
    'touch_read_back_devices_2_answer': 'reads/20261127T0949Z-touch-read-back-DeviceList/002-provisioning-answer.txt',
    'touch_read_back_devices_2_request': 'reads/20261127T0949Z-touch-read-back-DeviceList/002-provisioning-request.txt',
    'touch_read_back_devices_3_answer': 'reads/20261127T0949Z-touch-read-back-DeviceList/003-request-list-before-answer.txt',
    'touch_read_back_devices_3_request': 'reads/20261127T0949Z-touch-read-back-DeviceList/003-request-list-before-request.txt',
    'touch_read_back_devices_4_answer': 'reads/20261127T0949Z-touch-read-back-DeviceList/004-put-answer.txt',
    'touch_read_back_devices_4_request': 'reads/20261127T0949Z-touch-read-back-DeviceList/004-put-request.txt',
    'touch_read_back_devices_5_answer': 'reads/20261127T0949Z-touch-read-back-DeviceList/005-request-list-answer.txt',
    'touch_read_back_devices_5_request': 'reads/20261127T0949Z-touch-read-back-DeviceList/005-request-list-request.txt',
    'touch_read_back_devices_6_announcement': 'reads/20261127T0949Z-touch-read-back-DeviceList/006-clearing-answer-announcement-answer.txt',
    'touch_read_back_devices_6_answer': 'reads/20261127T0949Z-touch-read-back-DeviceList/006-clearing-answer-answer.txt',
    'touch_read_back_devices_6_request': 'reads/20261127T0949Z-touch-read-back-DeviceList/006-clearing-answer-request.txt',
    'touch_read_back_devices_7_answer': 'reads/20261127T0949Z-touch-read-back-DeviceList/007-confighash-after-answer.txt',
    'touch_read_back_devices_7_request': 'reads/20261127T0949Z-touch-read-back-DeviceList/007-confighash-after-request.txt',
    'touch_read_back_devices_document': 'reads/20261127T0949Z-touch-read-back-DeviceList/document.json',
    'touch_read_back_devices_handed_over': 'reads/20261127T0949Z-touch-read-back-DeviceList/handed-over.txt',
    'touch_read_back_maps_1_answer': 'reads/20261127T0949Z-touch-read-back-MapList/001-confighash-answer.txt',
    'touch_read_back_maps_1_request': 'reads/20261127T0949Z-touch-read-back-MapList/001-confighash-request.txt',
    'touch_read_back_maps_2_answer': 'reads/20261127T0949Z-touch-read-back-MapList/002-provisioning-answer.txt',
    'touch_read_back_maps_2_request': 'reads/20261127T0949Z-touch-read-back-MapList/002-provisioning-request.txt',
    'touch_read_back_maps_3_answer': 'reads/20261127T0949Z-touch-read-back-MapList/003-request-list-before-answer.txt',
    'touch_read_back_maps_3_request': 'reads/20261127T0949Z-touch-read-back-MapList/003-request-list-before-request.txt',
    'touch_read_back_maps_4_answer': 'reads/20261127T0949Z-touch-read-back-MapList/004-put-answer.txt',
    'touch_read_back_maps_4_request': 'reads/20261127T0949Z-touch-read-back-MapList/004-put-request.txt',
    'touch_read_back_maps_5_answer': 'reads/20261127T0949Z-touch-read-back-MapList/005-request-list-answer.txt',
    'touch_read_back_maps_5_request': 'reads/20261127T0949Z-touch-read-back-MapList/005-request-list-request.txt',
    'touch_read_back_maps_6_announcement': 'reads/20261127T0949Z-touch-read-back-MapList/006-clearing-answer-announcement-answer.txt',
    'touch_read_back_maps_6_answer': 'reads/20261127T0949Z-touch-read-back-MapList/006-clearing-answer-answer.txt',
    'touch_read_back_maps_6_request': 'reads/20261127T0949Z-touch-read-back-MapList/006-clearing-answer-request.txt',
    'touch_read_back_maps_7_answer': 'reads/20261127T0949Z-touch-read-back-MapList/007-confighash-after-answer.txt',
    'touch_read_back_maps_7_request': 'reads/20261127T0949Z-touch-read-back-MapList/007-confighash-after-request.txt',
    'touch_read_back_maps_document': 'reads/20261127T0949Z-touch-read-back-MapList/document.json',
    'touch_read_back_maps_handed_over': 'reads/20261127T0949Z-touch-read-back-MapList/handed-over.txt',
    'touch_read_back_protocols_1_answer': 'reads/20261127T0949Z-touch-read-back-ProtocolList/001-confighash-answer.txt',
    'touch_read_back_protocols_1_request': 'reads/20261127T0949Z-touch-read-back-ProtocolList/001-confighash-request.txt',
    'touch_read_back_protocols_2_answer': 'reads/20261127T0949Z-touch-read-back-ProtocolList/002-provisioning-answer.txt',
    'touch_read_back_protocols_2_request': 'reads/20261127T0949Z-touch-read-back-ProtocolList/002-provisioning-request.txt',
    'touch_read_back_protocols_3_answer': 'reads/20261127T0949Z-touch-read-back-ProtocolList/003-request-list-before-answer.txt',
    'touch_read_back_protocols_3_request': 'reads/20261127T0949Z-touch-read-back-ProtocolList/003-request-list-before-request.txt',
    'touch_read_back_protocols_4_answer': 'reads/20261127T0949Z-touch-read-back-ProtocolList/004-put-answer.txt',
    'touch_read_back_protocols_4_request': 'reads/20261127T0949Z-touch-read-back-ProtocolList/004-put-request.txt',
    'touch_read_back_protocols_5_answer': 'reads/20261127T0949Z-touch-read-back-ProtocolList/005-request-list-answer.txt',
    'touch_read_back_protocols_5_request': 'reads/20261127T0949Z-touch-read-back-ProtocolList/005-request-list-request.txt',
    'touch_read_back_protocols_6_announcement': 'reads/20261127T0949Z-touch-read-back-ProtocolList/006-clearing-answer-announcement-answer.txt',
    'touch_read_back_protocols_6_answer': 'reads/20261127T0949Z-touch-read-back-ProtocolList/006-clearing-answer-answer.txt',
    'touch_read_back_protocols_6_request': 'reads/20261127T0949Z-touch-read-back-ProtocolList/006-clearing-answer-request.txt',
    'touch_read_back_protocols_7_answer': 'reads/20261127T0949Z-touch-read-back-ProtocolList/007-confighash-after-answer.txt',
    'touch_read_back_protocols_7_request': 'reads/20261127T0949Z-touch-read-back-ProtocolList/007-confighash-after-request.txt',
    'touch_read_back_protocols_document': 'reads/20261127T0949Z-touch-read-back-ProtocolList/document.json',
    'touch_read_back_protocols_handed_over': 'reads/20261127T0949Z-touch-read-back-ProtocolList/handed-over.txt',
    # The three favourites documents read back off the bench Touch, one run each, every exchange numbered as the run
    # kept it, with the document each run decoded; the put back set that last delivered them, whose favourites the three
    # are compared with; and the three request lists of the adoption's own sync that asked for them. Read by
    # `packages/remote/test/touch/touch-favourites-read-back-runs.test.ts`.
    'touch_read_back_favourites_set': 'work/no-favourites-touch/back/set.json',
    'touch_read_back_favourites_asked_1': 'reads/20261127T1040Z-touch-adopt/009-request-list-answer.txt',
    'touch_read_back_favourites_asked_2': 'reads/20261127T1040Z-touch-adopt/011-request-list-answer.txt',
    'touch_read_back_favourites_asked_3': 'reads/20261127T1040Z-touch-adopt/013-request-list-answer.txt',
    'touch_read_back_user_favourites_1_answer': 'reads/20261127T1341Z-touch-read-back-user-favourites/001-confighash-answer.txt',
    'touch_read_back_user_favourites_1_request': 'reads/20261127T1341Z-touch-read-back-user-favourites/001-confighash-request.txt',
    'touch_read_back_user_favourites_2_answer': 'reads/20261127T1341Z-touch-read-back-user-favourites/002-provisioning-answer.txt',
    'touch_read_back_user_favourites_2_request': 'reads/20261127T1341Z-touch-read-back-user-favourites/002-provisioning-request.txt',
    'touch_read_back_user_favourites_3_answer': 'reads/20261127T1341Z-touch-read-back-user-favourites/003-request-list-before-answer.txt',
    'touch_read_back_user_favourites_3_request': 'reads/20261127T1341Z-touch-read-back-user-favourites/003-request-list-before-request.txt',
    'touch_read_back_user_favourites_4_answer': 'reads/20261127T1341Z-touch-read-back-user-favourites/004-put-answer.txt',
    'touch_read_back_user_favourites_4_request': 'reads/20261127T1341Z-touch-read-back-user-favourites/004-put-request.txt',
    'touch_read_back_user_favourites_5_answer': 'reads/20261127T1341Z-touch-read-back-user-favourites/005-request-list-answer.txt',
    'touch_read_back_user_favourites_5_request': 'reads/20261127T1341Z-touch-read-back-user-favourites/005-request-list-request.txt',
    'touch_read_back_user_favourites_6_announcement': 'reads/20261127T1341Z-touch-read-back-user-favourites/006-clearing-answer-announcement-answer.txt',
    'touch_read_back_user_favourites_6_answer': 'reads/20261127T1341Z-touch-read-back-user-favourites/006-clearing-answer-answer.txt',
    'touch_read_back_user_favourites_6_request': 'reads/20261127T1341Z-touch-read-back-user-favourites/006-clearing-answer-request.txt',
    'touch_read_back_user_favourites_7_answer': 'reads/20261127T1341Z-touch-read-back-user-favourites/007-confighash-after-answer.txt',
    'touch_read_back_user_favourites_7_request': 'reads/20261127T1341Z-touch-read-back-user-favourites/007-confighash-after-request.txt',
    'touch_read_back_user_favourites_document': 'reads/20261127T1341Z-touch-read-back-user-favourites/document.json',
    'touch_read_back_user_favourites_handed_over': 'reads/20261127T1341Z-touch-read-back-user-favourites/handed-over.txt',
    'touch_read_back_device_favourites_1_answer': 'reads/20261127T1341Z-touch-read-back-device-favourites/001-confighash-answer.txt',
    'touch_read_back_device_favourites_1_request': 'reads/20261127T1341Z-touch-read-back-device-favourites/001-confighash-request.txt',
    'touch_read_back_device_favourites_2_answer': 'reads/20261127T1341Z-touch-read-back-device-favourites/002-provisioning-answer.txt',
    'touch_read_back_device_favourites_2_request': 'reads/20261127T1341Z-touch-read-back-device-favourites/002-provisioning-request.txt',
    'touch_read_back_device_favourites_3_answer': 'reads/20261127T1341Z-touch-read-back-device-favourites/003-request-list-before-answer.txt',
    'touch_read_back_device_favourites_3_request': 'reads/20261127T1341Z-touch-read-back-device-favourites/003-request-list-before-request.txt',
    'touch_read_back_device_favourites_4_answer': 'reads/20261127T1341Z-touch-read-back-device-favourites/004-put-answer.txt',
    'touch_read_back_device_favourites_4_request': 'reads/20261127T1341Z-touch-read-back-device-favourites/004-put-request.txt',
    'touch_read_back_device_favourites_5_answer': 'reads/20261127T1341Z-touch-read-back-device-favourites/005-request-list-answer.txt',
    'touch_read_back_device_favourites_5_request': 'reads/20261127T1341Z-touch-read-back-device-favourites/005-request-list-request.txt',
    'touch_read_back_device_favourites_6_announcement': 'reads/20261127T1341Z-touch-read-back-device-favourites/006-clearing-answer-announcement-answer.txt',
    'touch_read_back_device_favourites_6_answer': 'reads/20261127T1341Z-touch-read-back-device-favourites/006-clearing-answer-answer.txt',
    'touch_read_back_device_favourites_6_request': 'reads/20261127T1341Z-touch-read-back-device-favourites/006-clearing-answer-request.txt',
    'touch_read_back_device_favourites_7_answer': 'reads/20261127T1341Z-touch-read-back-device-favourites/007-confighash-after-answer.txt',
    'touch_read_back_device_favourites_7_request': 'reads/20261127T1341Z-touch-read-back-device-favourites/007-confighash-after-request.txt',
    'touch_read_back_device_favourites_document': 'reads/20261127T1341Z-touch-read-back-device-favourites/document.json',
    'touch_read_back_device_favourites_handed_over': 'reads/20261127T1341Z-touch-read-back-device-favourites/handed-over.txt',
    'touch_read_back_line_up_1_answer': 'reads/20261127T1341Z-touch-read-back-line-up/001-confighash-answer.txt',
    'touch_read_back_line_up_1_request': 'reads/20261127T1341Z-touch-read-back-line-up/001-confighash-request.txt',
    'touch_read_back_line_up_2_answer': 'reads/20261127T1341Z-touch-read-back-line-up/002-provisioning-answer.txt',
    'touch_read_back_line_up_2_request': 'reads/20261127T1341Z-touch-read-back-line-up/002-provisioning-request.txt',
    'touch_read_back_line_up_3_answer': 'reads/20261127T1341Z-touch-read-back-line-up/003-request-list-before-answer.txt',
    'touch_read_back_line_up_3_request': 'reads/20261127T1341Z-touch-read-back-line-up/003-request-list-before-request.txt',
    'touch_read_back_line_up_4_answer': 'reads/20261127T1341Z-touch-read-back-line-up/004-put-answer.txt',
    'touch_read_back_line_up_4_request': 'reads/20261127T1341Z-touch-read-back-line-up/004-put-request.txt',
    'touch_read_back_line_up_5_answer': 'reads/20261127T1341Z-touch-read-back-line-up/005-request-list-answer.txt',
    'touch_read_back_line_up_5_request': 'reads/20261127T1341Z-touch-read-back-line-up/005-request-list-request.txt',
    'touch_read_back_line_up_6_announcement': 'reads/20261127T1341Z-touch-read-back-line-up/006-clearing-answer-announcement-answer.txt',
    'touch_read_back_line_up_6_answer': 'reads/20261127T1341Z-touch-read-back-line-up/006-clearing-answer-answer.txt',
    'touch_read_back_line_up_6_request': 'reads/20261127T1341Z-touch-read-back-line-up/006-clearing-answer-request.txt',
    'touch_read_back_line_up_7_answer': 'reads/20261127T1341Z-touch-read-back-line-up/007-confighash-after-answer.txt',
    'touch_read_back_line_up_7_request': 'reads/20261127T1341Z-touch-read-back-line-up/007-confighash-after-request.txt',
    'touch_read_back_line_up_document': 'reads/20261127T1341Z-touch-read-back-line-up/document.json',
    'touch_read_back_line_up_handed_over': 'reads/20261127T1341Z-touch-read-back-line-up/handed-over.txt',
    'hub_package_production': 'firmware/packages/sus/skin97-ultimatehub-production-4.15.600.hfw2',
    'h350_bootloader': 'reads/20261027T1929Z-h350-fw/fw_bootloader.bin',
    'h350_safemode': 'reads/20261027T1929Z-h350-fw/fw_safemode.bin',
    'h350_unit_code': 'reads/20261031T-h350-fw-first/fw_normalmode.bin',
    'h300_code': 'reads/20261031T-h300-fw/fw_normalmode.bin',
    'h300_bootloader': 'reads/20261031T-h300-fw/fw_bootloader.bin',
    'h300_safemode': 'reads/20261031T-h300-fw/fw_safemode.bin',
    'one_hfw': 'harmony_one_firmware_3_4.hfw',
    'h700_hfw': 'harmony_700_firmware_2_8.hfw',
    'h650_hfw': 'harmony_650_firmware_0_4.hfw',
    # Config dumps out of the corpus. The two public sample sets are mirrored from
    # harmony-decompiler; the rest are dumps of specific remotes, so their file names are
    # whatever the contributor's concordance run produced.
    'h525_config': 'config.EZHex',
    # The bench 525's own config, read over USB.
    'h525_config_2': '20260808T1645Z-harmony-525-config.bin',
    # One 64 KiB **erase block** of the bench 525, flash 0x820000 to 0x830000, read over USB.
    # Deliberately a region rather than a config: the configuration is 51195
    # bytes and does not fill a block, so `rehearse-block.ts` had nothing to compare a whole block
    # against. Its first 51195 bytes are byte for byte identical to h525_config_2 above, read
    # earlier by a different code path, and the 14341 bytes past the configuration are all
    # 0xFF. Not in CONTAINERS: it is not a container, it is a block that happens to start with one.
    'h525_region_820000': '20260906T0917Z-h525-region-820000-region.bin',
    # The other four blocks of the same region, read the same day so the whole of the 525's configuration
    # region is in hand rather than the one block a rehearsal had already needed. **Two of them are not
    # blank**: the current configuration ends at 0x82C7FA and yet 7630 bytes sit at the start of 0x830000
    # and 1780 at the start of 0x840000, which is what the Harmony One's region shows too: the space past
    # a config is not blank. Flash is erased only where a write needs the room, so a shorter
    # configuration leaves the tail of a longer one behind. The top two blocks are 0xFF throughout and
    # byte identical to each other.
    #
    # None of the four parses as a container, because each begins in the middle of one, so unlike
    # h525_region_820000 above they need no place in the parseable or golden populations.
    'h525_region_830000': '20260906T1100Z-h525-region-830000-region.bin',
    'h525_region_840000': '20260906T1100Z-h525-region-840000-region.bin',
    'h525_region_850000': '20260906T1100Z-h525-region-850000-region.bin',
    'h525_region_860000': '20260906T1100Z-h525-region-860000-region.bin',
    # The Harmony 650's first configuration block, the arch 14 write target's rehearsal dump. It starts
    # with a configuration of 907660 bytes, so no container ends inside it, and it equals the whole
    # external flash read of the same morning at 0x030000.
    'h650_region_030000': '20260927T0906Z-h650-region-030000-region.bin',
    # The Harmony 650's whole configuration region, fourteen blocks from 0x030000, the compare base
    # for write-config.ts on that unit.
    'h650_config_region': '20260927T1022Z-h650-config-region.bin',
    # The same region after the delay write, the Denon's power on delay at 90 tenths. Differs from
    # the one above in exactly the delay byte and the trailer checksum; the compare base for the revert.
    'h650_delay90_region': '20260927T1110Z-h650-delay90-region.bin',
    # The same region after the next write, the composed LG television. The compare
    # base for the next write.
    'h650_lg_region': '20260928T0705Z-h650-lg-region.bin',
    # And after the write that skipped the introduction tour. The compare base after that.
    'h650_notour_region': '20260928T0752Z-h650-notour-region.bin',
    # The same content read before the activity write, reaching 0x120000: the one above byte for byte and the
    # block at 0x110000 erased. The compare base for that write.
    'h650_pre144_region': '20260928T1242Z-h650-pre-1-4-4-region.bin',
    # After that write, the composed activity LG kijken: the written file byte for byte and the
    # rest of the block at 0x110000 erased, where the read ends. The compare base after that.
    'h650_post144_region': '20260928T1306Z-h650-post-1-4-4-region.bin',
    # After timer 1, the screen light, went from 8 to 20 seconds: two bytes, read after a battery pull.
    'h650_glow20_region': '20260928T1318Z-h650-glow20-region.bin',
    # And after it went to 10 seconds: the same two bytes. The compare base after that.
    'h650_glow10_region': '20260928T1449Z-h650-glow10-region.bin',
    # After the write of LG kijken's own device list.
    'h650_devicelist_region': '20260929T1032Z-h650-devicelist-region.bin',
    # The 650 as it stood before the one byte write of a test device, with six devices: the compare base
    # for that write and the configuration its long press version was composed against.
    'h650_plasma_base': '20261002T1408Z-h650-pre-plasma-region-region.bin',
    # The 650 after that one byte write: the compare base for the seventh device, the first on a
    # new device list page.
    'h650_seventh_base': '20261003T1404Z-h650-pre-seventh-region-region.bin',
    # The 650 after the seventh device: the compare base for the combined bench file.
    'h650_combined_base': '20261004T0554Z-h650-pre-combined-region.bin',
    'h650_combined2_base': '20261006T1447Z-h650-pre-combined-2-region-region.bin',
    'h650_two_devices_base': '20261006T1504Z-h650-pre-two-devices-region.bin',
    'h650_full_plasma_base': '20261006T1529Z-h650-pre-full-plasma-region.bin',
    'h650_full_plasma2_base': '20261006T1554Z-h650-pre-full-plasma-2-region.bin',
    'h650_combined3_base': '20261007T0535Z-h650-pre-combined-3-region.bin',
    'h650_kpn_gap_base': '20261007T0601Z-h650-pre-kpn-gap-region.bin',
    'h650_denon_gap_base': '20261007T0610Z-h650-pre-denon-gap-region.bin',
    # The delay between devices on the bench: the file written for the third run, and
    # the three runs in order.
    'h650_denon_gap_config': 'bench/documents/bench-3-5/h650-denon-gap-2s.bin',
    # The 650's region before the clock check, container `h650_denon_gap_config`.
    'h650_clock_base': '20261008T0633Z-h650-clock-base-region.bin',
    # The starting setup, Logitech's compile synced by MyHarmony and read off the 650: the region and
    # its configuration, the compare base for every later write to the 650.
    'h650_start_base': '20261008T0721Z-h650-start-region.bin',
    'h650_start_config': '20261008T0722Z-h650-start-config.bin',
    # The bench 650's region after the seventh device's write, the compare base for the write that
    # composes picking the running activity again.
    'h650_bench_2_3_base': '20261008T0930Z-h650-bench-2-3-region.bin',
    # The bench 650's region after that write, the compare base for the passthrough device's.
    'h650_bench_3_9_base': '20261008T0951Z-h650-bench-3-9-region.bin',
    # The starting setup with the Denon kept on and Muziek Custom, synced by MyHarmony.
    'h650_options_base': '20261008T1237Z-h650-options-region.bin',
    'h650_options_config': '20261008T1238Z-h650-options-config.bin',
    'h650_bench_4_2_base': '20261008T1507Z-h650-bench-4-2-region.bin',
    'h650_sequence_config': '20261009T0742Z-h650-sequence-config.bin',
    'h650_favourites_config': '20261009T0850Z-h650-favourites-config.bin',
    'h650_favourites_base': '20261009T0847Z-h650-favourites-synced-region.bin',
    'h650_milestone_5_1_base': '20261009T1006Z-h650-milestone-5-1-before-region.bin',
    'h650_test_config': '20261009T1123Z-h650-test-config.bin',
    'h650_5_2_5_base': '20261009T1259Z-h650-5-2-5-before-region.bin',
    'h650_6_2_13_base': '20261009T1400Z-h650-6-2-13-before-region.bin',
    'h650_7_1_base': '20261009T1416Z-h650-7-1-before-region.bin',
    'h650_7_1_stopped': '20261009T1418Z-h650-7-1-stopped-region.bin',
    'h650_7_1_probe': '20261009T1429Z-h650-7-1-probe-region.bin',
    'h650_7_5_base': '20261010T0710Z-h650-7-5-base-region.bin',
    'h650_10_5_base': '20261011T0953Z-h650-10-5-base-region.bin',
    'h650_9_1_2_base': '20261011T1018Z-h650-9-1-2-base-region.bin',
    'h650_stuck_9_1_2': '20261011T1046Z-h650-stuck-9-1-2-region.bin',
    'h650_freeze_a_base': '20261011T1057Z-h650-freeze-a-base-region.bin',
    'h650_9_1_2_fixed_base': '20261011T1154Z-h650-9-1-2-fixed-base-region.bin',
    'h650_bright_base': '20261011T1236Z-h650-bright-base-region.bin',
    'h650_8_2_base': '20261011T1312Z-h650-8-2-base-region.bin',
    'h650_8_2_6_base': '20261011T1454Z-h650-8-2-6-base-region.bin',
    'h650_empty_base': '20261012T1701Z-h650-empty-base-region.bin',
    'h650_empty_blended_base': '20261012T1714Z-h650-empty-blended-base-region.bin',
    'h650_11_2_3_base': '20261013T0521Z-h650-11-2-3-base-region.bin',
    'h650_11_2_4_base': '20261013T0605Z-h650-11-2-4-base-region.bin',
    'h650_11_2_4_look_base': '20261013T0637Z-h650-11-2-4-look-base-region.bin',
    'h650_assistant_on': '20261205T1416Z-h650-assistant-on-region.bin',
    'h650_chapter7_base': '20261205T1740Z-h650-chapter7-base-region.bin',
    'h700_before_empty': '20261013T1617Z-h700-before-empty-region.bin',
    'h700_empty_on': '20261014T0610Z-h700-empty-on-region.bin',
    'h700_before_setup': '20261014T1108Z-h700-before-setup-region.bin',
    'h700_six_on': '20261014T1202Z-h700-six-on-region.bin',
    'h700_seven_on': '20261014T1322Z-h700-seven-on-region.bin',
    'h700_bright_on': '20261014T1333Z-h700-bright-on-region.bin',
    'h600_before_empty': '20261014T1421Z-h600-before-empty-region.bin',
    'h600_empty_on': '20261014T1504Z-h600-empty-on-region.bin',
    'h600_markoff_on': '20261014T1523Z-h600-markoff-on-region.bin',
    'h600_grey2_on': '20261014T1541Z-h600-grey2-on-region.bin',
    'h600_blended_on': '20261014T1706Z-h600-blended-on-region.bin',
    'h600_setup5_on': '20261015T0558Z-h600-setup5-on-region.bin',
    'h600_setup6_on': '20261015T0640Z-h600-setup6-on-region.bin',
    'h600_tuned_on': '20261205T1320Z-h600-tuned-on-region-region.bin',
    'h600_model71_on': '20261205T1340Z-h600-model71-on-region.bin',
    'h650_8_2_6_after': '20261012T0603Z-h650-8-2-6-after-region.bin',
    'h650_8_2_6_control': '20261012T0635Z-h650-8-2-6-control-region.bin',
    'h650_test_config_clean': '20261009T1203Z-h650-test-config-clean.bin',
    # Logitech's compile of the same record once TV kijken held steps added as MyHarmony saves them: a pause of 3
    # seconds and the KPN box's 7 at its start, the box's 3 at its end.
    'h650_steps_config': '20261123T0754Z-h650-steps-config.bin',
    # Logitech's compile of a Harmony One record once its TV kijken held the same steps.
    'one_steps_config': '20261123T1000Z-one-steps-config.bin',
    # Logitech's compile of the Harmony 300's test record once a DVD recorder of device type 34 joined its three devices.
    'h300_dvdr_config': '20261127T1905Z-h300-dvdr-config.bin',
    # Logitech's compile of the Harmony 350's test record once the Philips 55POS9002 joined it with a Watch TV putting it
    # on an input that holds a key; the compile holds no activity.
    'h350_stepped_config': '20261127T2126Z-h350-stepped-config.bin',
    # Logitech's compile of the same record once Watch TV was saved again with the Philips in the display and the
    # channel changing role; it holds Watch TV and the held and stepped input.
    'h350_held_input_config': '20261127T2153Z-h350-held-input-config.bin',
    'h650_milestone_5_1_config': '20261009T1007Z-h650-milestone-5-1-config.bin',
    'h650_assistant_off_config': '20261009T0930Z-h650-assistant-off-config.bin',
    'h650_tilt_off_config': '20261009T0950Z-h650-tilt-off-config.bin',
    'h650_gap_ir_all5': 'bench/records/20261007T054551Z-ir-test-harmony-650-help-does-nothing-and-the-gap-between-devices.json',
    'h650_gap_ir_kpn20': 'bench/records/20261007T060756Z-ir-test-harmony-650-the-kpn-box-s-delay-between-devices-at-2-s.json',
    'h650_gap_ir_denon20': 'bench/records/20261007T061443Z-ir-test-harmony-650-the-denon-s-delay-between-devices-at-2-s.json',
    # A device's input sent on every start, on the bench Harmony 650, both ways: the two documents and their runs.
    'h650_always_send_document': 'bench/documents/always-send-650/h650-always-send.json',
    'h650_always_send_plain_document': 'bench/documents/always-send-650/h650-plain.json',
    'h650_always_send_run': 'bench/records/20261128T083615Z-ir-test-harmony-650-a-device-s-input-sent-on-every-start.json',
    'h650_always_send_plain_run': 'bench/records/20261128T084152Z-ir-test-harmony-650-the-same-two-presses-with-the-setting-off.json',
    # An activity's Help, subscreens and three tuned commands, on the bench Harmony 650: the two documents, the three
    # runs and the tuned run's monitor log; Logitech's compile of the test setup taken over, its run and its log.
    'h650_help_document': 'bench/documents/help-650/h650-help.json',
    'h650_help_run': 'bench/records/20261128T160426Z-ir-test-harmony-650-help-in-an-activity.json',
    'h650_subscreens_document': 'bench/documents/subscreens-650/h650-subscreens-tuned.json',
    'h650_subscreens_run': 'bench/records/20261128T162008Z-ir-test-harmony-650-subscreens.json',
    'h650_tuned_run': 'bench/records/20261128T162403Z-ir-test-harmony-650-three-commands-tuned.json',
    'h650_tuned_monitor_log': 'bench/records/20261128T1619Z-ir-monitor.jsonl',
    'h650_takeover_document': 'bench/documents/takeover-650/h650-takeover.json',
    'h650_takeover_run': 'bench/records/20261127T124702Z-ir-test-harmony-650-logitech-s-compile-of-the-test-setup-taken-over.json',
    'h650_takeover_monitor_log': 'bench/records/20261127T1129Z-ir-monitor.jsonl',
    # A subscreen's way back on the key under the screen, on the bench Harmony 650: the document and the run.
    'h650_way_back_document': 'bench/documents/subscreen-way-back-650/h650-way-back.json',
    'h650_way_back_run': 'bench/records/20261128T174821Z-ir-test-harmony-650-a-subscreen-s-way-back-on-the-key-under-the-screen.json',
    # An activity's start and end steps, keys chosen, a repeat count, an activity switched off, a device and an activity
    # removed and two delays stated, on the bench Harmony 650: the five documents, their runs and three monitor logs.
    'h650_sequence_step_document': 'bench/documents/sequence-step-650/h650-sequence-step.json',
    'h650_sequence_step_run': 'bench/records/20261130T130907Z-ir-test-harmony-650-an-activity-s-start-and-end-run-a-sequence.json',
    'h650_sequence_pause_first_document': 'bench/documents/sequence-pause-first-650/h650-sequence-pause-first.json',
    'h650_sequence_pause_first_run': 'bench/records/20261130T132900Z-ir-test-harmony-650-a-start-s-sequence-that-opens-with-a-pause.json',
    'h650_combined_document': 'bench/documents/combined-650/h650-combined.json',
    'h650_combined_run': 'bench/records/20261130T133830Z-ir-test-harmony-650-keys-chosen-steps-at-a-start-and-an-end-a-repeat-count-and-an-activity-switched-off.json',
    'h650_combined_monitor_log': 'bench/records/20261130T1336Z-ir-monitor.jsonl',
    'h650_repeat_count_document': 'bench/documents/repeat-count-650/h650-repeat-count.json',
    'h650_repeat_count_run': 'bench/records/20261130T134911Z-ir-test-harmony-650-a-device-s-repeat-count-of-5.json',
    'h650_repeat_count_monitor_log': 'bench/records/20261130T1343Z-ir-monitor.jsonl',
    'h650_removals_document': 'bench/documents/removals-650/h650-removals.json',
    'h650_removals_run': 'bench/records/20261130T141218Z-ir-test-harmony-650-a-device-and-an-activity-removed-and-two-delays-stated.json',
    'h650_removals_monitor_log': 'bench/records/20261130T1408Z-ir-monitor.jsonl',
    # The same session's three runs on the spare Harmony One: the test setup the documents were made from, the sequence
    # step's document, run and log, the combined document, run and log, and the removals run and log.
    'one_spare_test_document': 'bench/documents/fast-sync-one/one-test.json',
    'one_spare_sequence_step_document': 'bench/documents/sequence-step-one/one-sequence-step.json',
    'one_spare_sequence_step_run': 'bench/records/20261130T142328Z-ir-test-spare-harmony-one-an-activity-s-start-and-end-run-a-sequence.json',
    'one_spare_sequence_step_monitor_log': 'bench/records/20261130T1420Z-ir-monitor.jsonl',
    'one_spare_combined_document': 'bench/documents/combined-one/one-combined.json',
    'one_spare_combined_run': 'bench/records/20261130T142851Z-ir-test-spare-harmony-one-keys-chosen-steps-at-a-start-and-an-end-a-repeat-count-and-an-activity-switched-off.json',
    'one_spare_combined_monitor_log': 'bench/records/20261130T1424Z-ir-monitor.jsonl',
    'one_spare_removals_run': 'bench/records/20261130T143549Z-ir-test-spare-harmony-one-a-device-and-an-activity-removed-and-a-power-on-delay-stated.json',
    'one_spare_removals_monitor_log': 'bench/records/20261130T1432Z-ir-monitor.jsonl',
    # The removals setup with a delay after an input change, a delay between commands, a key given a sequence and a
    # device key given nothing: the document, the bench run and the monitor's log it was filed from.
    'h650_three_runs_document': 'bench/documents/three-runs-650/h650-three-runs.json',
    'h650_three_runs_run': 'bench/records/20261201T080812Z-ir-test-harmony-650-a-delay-after-an-input-change-a-delay-between-commands-a-key-given-a-sequence-and-a-device-key-given-nothing.json',
    'h650_three_runs_monitor_log': 'bench/records/20261130T1853Z-ir-monitor.jsonl',
    # A code the 650 learned off the KPN box's own remote, given to the KPN's Channel Up and sent by the unit.
    'h650_learned_document': 'bench/documents/learned-650/h650-learned.json',
    'h650_learned_channel_up_document': 'bench/documents/learned-650/h650-learned-channel-up.json',
    'h650_learn_kpn_channel_up_run': 'bench/records/20261201T122219Z-h650-learn-run.json',
    'h650_learned_channel_up_run': 'bench/records/20261201T123841Z-ir-test-harmony-650-the-kpn-s-channel-up-learned-off-its-own-remote.json',
    'h650_learned_channel_up_monitor_log': 'bench/records/20261201T1232Z-ir-monitor.jsonl',
    # The same learned Channel Up on its usual keys by the KPN's role.
    'h650_learned_key_document': 'bench/documents/learned-650/h650-learned-key.json',
    'h650_learned_key_run': 'bench/records/20261201T140258Z-ir-test-harmony-650-a-learned-channel-up-on-its-usual-keys-by-the-kpn-s-role.json',
    'h650_learned_key_monitor_log': 'bench/records/20261201T1356Z-ir-monitor.jsonl',
    # The KPN's learned Channel Up given its held run, on the Harmony 650 and the Harmony 300, held down and pressed
    # briefly: each unit's document, the one bench run of both and the monitor's log.
    'h650_learned_held_document': 'bench/documents/learned-650/h650-learned-held.json',
    'h300_learned_held_document': 'bench/documents/learned-300/h300-learned-held.json',
    'learned_held_run': 'bench/records/20261204T092055Z-ir-test-harmony-650-and-300-a-learned-channel-up-held-down.json',
    'learned_held_monitor_log': 'bench/records/20261204T0657Z-ir-monitor.jsonl',
    # A device made of codes the Harmony 650 learned, Old TV, sent from its device mode; its log is the held run's.
    'h650_learned_device_document': 'bench/documents/learned-650/h650-learned-device.json',
    'h650_learned_device_run': 'bench/records/20261204T093451Z-ir-test-harmony-650-a-device-made-of-learned-codes.json',
    'h650_learned_device_monitor_log': 'bench/records/20261204T0657Z-ir-monitor.jsonl',
    # The first learn on each of four more models, the KPN box's Channel Up off its own remote: the run of the bench
    # Harmony 600, the Harmony 700, the Harmony 665 and the spare Harmony One.
    'h600_learn_kpn_channel_up_run': 'bench/records/20261201T161528Z-h600-learn-run.json',
    'h700_learn_kpn_channel_up_run': 'bench/records/20261201T162012Z-h700-learn-run.json',
    'h665_learn_kpn_channel_up_run': 'bench/records/20261201T162246Z-h665-learn-run.json',
    'one_spare_learn_kpn_channel_up_run': 'bench/records/20261201T162709Z-one_spare-learn-run.json',
    # And the first learn on the Harmony 300 and on the Harmony 350, over the file protocol, the same key off the same
    # remote.
    'h300_learn_kpn_channel_up_run': 'bench/records/20261201T164724Z-h300-learn-run.json',
    'h350_learn_kpn_channel_up_run': 'bench/records/20261201T165016Z-h350-learn-run.json',
    # The code the Harmony 300 learned there, given to the KPN's Channel Up and sent by the unit, and the KPN box's own
    # remote as the same receiver heard it during the Harmony 650's learn test of that key.
    'h300_learned_channel_up_document': 'bench/documents/learned-300/h300-learned-channel-up.json',
    'h300_learned_channel_up_run': 'bench/records/20261203T131808Z-ir-test-harmony-300-the-kpn-s-channel-up-learned-off-its-own-remote.json',
    'h300_learned_channel_up_monitor_log': 'bench/records/20261203T1048Z-ir-monitor.jsonl',
    # The code the Harmony 350 learned there, the same change on its held key setup; its log is the 300's.
    'h350_learned_channel_up_document': 'bench/documents/learned-350/h350-learned-channel-up.json',
    'h350_learned_channel_up_run': 'bench/records/20261203T133818Z-ir-test-harmony-350-the-kpn-s-channel-up-learned-off-its-own-remote.json',
    'h350_learned_channel_up_monitor_log': 'bench/records/20261203T1048Z-ir-monitor.jsonl',
    # The code the Harmony 600, 665 and 700 and the spare Harmony One each learned there, given to the KPN's Channel Up,
    # the documents before, and the one bench run of all four; its log is the 300's.
    'h600_learned_channel_up_document': 'bench/documents/learned-600/h600-learned-channel-up.json',
    'h665_learned_channel_up_document': 'bench/documents/learned-665/h665-learned-channel-up.json',
    'h700_learned_channel_up_document': 'bench/documents/learned-700/h700-learned-channel-up.json',
    'one_spare_learned_channel_up_document': 'bench/documents/learned-one/one-learned-channel-up.json',
    'h600_activity_keys_document': 'bench/documents/activity-keys-600/h600-activity-keys.json',
    'h665_activity_keys_document': 'bench/documents/activity-keys-665/h665-activity-keys.json',
    'h700_activity_keys_document': 'bench/documents/activity-keys-700/h700-activity-keys.json',
    'one_spare_removals_document': 'bench/documents/removals-one/one-removals.json',
    'learned_channel_up_four_units_run': 'bench/records/20261203T143534Z-ir-test-the-600-665-700-and-spare-one-the-kpn-s-channel-up-each-learned-off-its-own-remote.json',
    'learned_channel_up_four_units_monitor_log': 'bench/records/20261203T1048Z-ir-monitor.jsonl',
    'kpn_channel_up_original_run': 'bench/records/20261201T122206Z-ir-test-harmony-650-learning-the-kpn-s-channel-up.json',
    'kpn_channel_up_original_monitor_log': 'bench/records/20261201T1108Z-ir-monitor.jsonl',
    # The bench Harmony 700 as it arrived, in safe mode.
    'h700_internal_fe': '20260929T1243Z-h700-internal-fe-region.bin',
    'h700_internal_ff': '20260929T1243Z-h700-internal-ff-region.bin',
    'h700_staging_region': '20260929T1323Z-h700-staging-region.bin',
    'h700_after_hd_internal_fe': '20260929T1315Z-h700-after-hd-internal-fe-region.bin',
    'h700_after_hd_internal_ff': '20260929T1315Z-h700-after-hd-internal-ff-region.bin',
    'h700_repaired_internal_fe': '20260929T1345Z-h700-repaired-internal-fe-region.bin',
    'h700_repaired_internal_ff': '20260929T1345Z-h700-repaired-internal-ff-region.bin',
    # Either side of a Harmony Desktop sync with the remote running 2.5.
    'h700_prehd_internal_fe': '20260929T1422Z-h700-prehd-internal-fe-region.bin',
    'h700_prehd_internal_ff': '20260929T1422Z-h700-prehd-internal-ff-region.bin',
    'h700_prehd_staging_region': '20260929T1422Z-h700-prehd-staging-region.bin',
    'h700_posthd_internal_fe': '20260929T1426Z-h700-posthd-internal-fe-region.bin',
    'h700_posthd_internal_ff': '20260929T1426Z-h700-posthd-internal-ff-region.bin',
    'h700_posthd_staging_region': '20260929T1426Z-h700-posthd-staging-region.bin',
    # The staging region blank after the first stage run stopped past its erase, and the unit after
    # the second staged and installed 2.8.
    'h700_after_failed_stage_region': '20260929T1538Z-h700-after-failed-stage-region.bin',
    'h700_28_internal_fe': '20260929T1541Z-h700-28-internal-fe-region.bin',
    'h700_28_internal_ff': '20260929T1541Z-h700-28-internal-ff-region.bin',
    'h700_28_staging_region': '20260929T1541Z-h700-28-staging-region.bin',
    # Its configuration region read on 2.8, from 0x030000: the compare base for the 700's first block
    # written back unchanged, excluded from the corpus like the 650's regions.
    'h700_28_config_region': '20260929T1541Z-h700-28-config-region-region.bin',
    # The Harmony 600's configuration region from 0x030000 to the 0x200000 ceiling, read before
    # anything was written to it, and the compare base for its first block rehearsal. Its container
    # is `h600_config` exactly, which is why it is out of the corpus.
    'h600_config_region': '20261001T0900Z-h600-config-region-region.bin',
    # The Harmony 600's first block rehearsal: the whole external flash before, the rehearsal's own
    # output for block 0x030000, and the two reads after it in a new session, the region and the 192 KiB
    # below it.
    'h600_external_region': '20261001T0859Z-h600-external-region.bin',
    'h600_internal_fe_region': '20261001T0857Z-h600-internal-fe-region.bin',
    'h600_internal_ff_region': '20261001T0857Z-h600-internal-ff-region.bin',
    'h600_rehearsal_log': '20261001T0908Z-h600-block-030000-rehearsal-run.log',
    'h600_after_rehearsal_region': '20261001T0910Z-h600-after-rehearsal-config-region-region.bin',
    'h600_after_rehearsal_low': '20261001T0910Z-h600-after-rehearsal-low-region.bin',
    # After the KPN box's power on delay was raised from 15 to 45 tenths: two bytes moved.
    'h600_kpn45_region': '20261001T0948Z-h600-kpn45-config-region-region.bin',
    # The region after it was put back, the same SHA-256 as before the first write, and the two write
    # journals, copied out of `work/plan-L6/`.
    'h600_kpn15_restored_region': '20261001T1027Z-h600-kpn15-restored-config-region-region.bin',
    'h600_kpn45_write_log': '20261001T0945Z-h600-kpn45-write-run.log',
    'h600_kpn15_restore_write_log': '20261001T1024Z-h600-kpn15-restore-write-run.log',
    # The state variable bank over USB: after the raise, after a battery pull, after the revert.
    'h600_ram_after_kpn45': '20261001T1030Z-h600-ram-e00-after-kpn45.txt',
    'h600_ram_after_battery_pull': '20261001T1045Z-h600-ram-e00-after-battery-pull.txt',
    'h600_ram_after_restore': '20261001T1100Z-h600-ram-e00-after-restore.txt',
    # The bench test before and after the raise, and the monitor logs each run's frames are in.
    # The bench 350's device keys pressed.
    'h350_device_keys_ir': '20261030T112024Z-ir-test-harmony-350-which-device-each-device-key-selects.json',
    # Every key of the bench 350 pressed in the TV's and the receiver's modes.
    'h350_keys_ir': '20261030T142422Z-ir-test-harmony-350-every-key-in-the-tv-s-and-the-receiver-s-modes.json',
    # Logitech's compile of the test setup on the bench 350, run twice; the first run's
    # stored verdicts are not the result, packages/lab says why.
    'h350_logitech_setup_ir': 'bench/records/20261031T111033Z-ir-test-harmony-350-logitech-s-compile-of-the-test-setup.json',
    'h350_logitech_setup_ir_2': 'bench/records/20261031T112340Z-ir-test-harmony-350-logitech-s-compile-of-the-test-setup.json',
    # Every key of the bench 300 pressed, then every key in two modes; the second run's four failed steps are
    # the test's US wording on a European unit, packages/lab says why.
    'h300_every_key_ir': 'bench/records/20261031T125339Z-ir-test-harmony-300-every-key-sends-something.json',
    'h300_keys_ir': 'bench/records/20261031T131916Z-ir-test-harmony-300-every-key-in-the-tv-s-and-the-kpn-s-modes.json',
    # Logitech's compile of the Harmony 350's test setup with firmware event 0xFF bound, on the
    # bench 300: the first run of the 20 steps, its first two steps redone, and the monitor log the third group 6 send
    # was heard in live. packages/lab says which steps each holds.
    'h300_event_ff_ir': 'bench/records/20261101T083956Z-ir-test-harmony-300-logitech-s-compile-of-the-harmony-350-s-test-setup.json',
    'h300_event_ff_ir_redo': 'bench/records/20261101T085419Z-ir-test-harmony-300-logitech-s-compile-of-the-harmony-350-s-test-setup.json',
    'h300_event_ff_monitor': 'bench/records/20261031T1211Z-ir-monitor.jsonl',
    # The same file on the bench 350, a two step check: the entry is harmless where the build never raises 0xFF.
    'h350_event_ff_ir': 'bench/records/20261101T090605Z-ir-test-harmony-350-logitech-s-compile-with-event-0xff-bound.json',
    # The empty configuration built from nothing on the bench 350, and the monitor's log.
    'h350_empty_ir': 'bench/records/20261101T124100Z-ir-test-harmony-350-the-empty-configuration-built-from-nothing.json',
    'h350_empty_monitor': 'bench/records/20261031T1211Z-ir-monitor.jsonl',
    # The final build from nothing on the bench 350 and the bench 300.
    'h350_final_ir': 'bench/records/20261102T063358Z-ir-test-harmony-350-the-final-test-setup-with-event-0xff-bound.json',
    'h300_final_ir': 'bench/records/20261102T064721Z-ir-test-harmony-300-the-final-test-setup-with-event-0xff-bound.json',
    # An input that holds a key and steps, on the bench Harmony 300: the document and the run.
    'h300_held_input_document': 'bench/documents/held-input-300/h300-held-input.json',
    'h300_held_input_run': 'bench/records/20261128T090523Z-ir-test-harmony-300-an-input-that-holds-a-key-and-steps.json',
    # A held key's wait and pace tuned in a document, on the bench Harmony 350: the document, the run and the monitor's log.
    'h350_held_key_document': 'bench/documents/held-key-350/h350-held-key.json',
    'h350_held_key_run': 'bench/records/20261128T181143Z-ir-test-harmony-350-a-held-key-s-wait-and-pace.json',
    'h350_held_key_monitor_log': 'bench/records/20261128T1809Z-ir-monitor.jsonl',
    # The bench 350's TV power on delay at 3 s and at 10 s; the first file is named for 10 s and holds the 3 s
    # run, packages/lab says why.
    'h350_delay_ir_3s': '20261030T094935Z-ir-test-harmony-350-the-tv-s-power-on-delay-at-10-s.json',
    'h350_delay_ir_10s': '20261030T095433Z-ir-test-harmony-350-the-tv-s-power-on-delay-at-10-s.json',
    'h600_delay_ir_before': 'bench/records/20261001T093603Z-ir-test-harmony-600-the-kpn-box-s-power-on-delay.json',
    'h600_delay_ir_after': 'bench/records/20261001T100643Z-ir-test-harmony-600-the-kpn-box-s-power-on-delay.json',
    'h600_delay_ir_monitor_before': 'bench/records/20261001T0934Z-ir-monitor.jsonl',
    'h600_delay_ir_monitor_after': 'bench/records/20261001T0940Z-ir-monitor.jsonl',
    # The settings store read over USB: the first run, which refused the first reply on a
    # status byte this library had misread, and the run after the correction, 41 of 41 agreeing.
    'h600_settings_read_refused': '20261001T1300Z-h600-settings-read.txt',
    'h600_settings_read': '20261001T1310Z-h600-settings-read.txt',
    # The store's two blocks before and after the KPN box's saved delay was cleared over USB, and the
    # write's journal. The two names above sort after these and were read before them: their
    # stamps are labels, not the time of the read.
    'h600_settings_before_clear': 'bench/records/20261001T1306Z-h600-settings-before.bin',
    'h600_settings_after_clear': 'bench/records/20261001T1306Z-h600-settings-after.bin',
    'h600_settings_clear_journal': '20261001T1306Z-h600-settings-journal.txt',
    # After the battery pull that followed the clear: the bench test, the variable bank and the store.
    # Its frames are in the monitor log of the second run on the KPN box's saved delay.
    'h600_delay_ir_cleared': '20261001T134324Z-ir-test-harmony-600-the-kpn-box-s-power-on-delay.json',
    'h600_ram_after_clear': '20261001T1400Z-h600-ram-e00-after-clear.txt',
    'h600_settings_read_after_start': '20261001T1401Z-h600-settings-read-after-start.txt',
    # The configuration's delay raised to 45 again with nothing saved over it, heard, and put back.
    'h600_kpn45_second_write_log': '20261001T1420Z-h600-kpn45-second-write-run.log',
    'h600_delay_ir_kpn45_heard': '20261001T140541Z-ir-test-harmony-600-the-kpn-box-s-power-on-delay.json',
    'h600_ram_after_kpn45_second': '20261001T1440Z-h600-ram-e00-after-kpn45-second.txt',
    'h600_kpn15_second_restore_log': '20261001T1442Z-h600-kpn15-second-restore-write-run.log',
    # The Harmony 650 programmed through MyHarmony with the same Panasonic television as the 600, its whole
    # configuration read over USB, and that account record's power settings for every device on it:
    # the television's PowerOn and PowerOff held for 1000 ms and no other device's held.
    'h650_panasonic_config': '20261001T1434Z-h650-panasonic-config.bin',
    'h650_panasonic_account_features': '20261001-h650-account-power-features.json',
    # And the catalogue's own features for that model, copied the way MyHarmony's add device flow does.
    'h650_panasonic_catalogue_features': 'CopyFeaturesFromGlobalDevice_219481.json',
    # And that catalogue entry's own timing record, read off the service the same day.
    'h650_panasonic_catalogue_device': 'GlobalDeviceManager_GetGlobalDevices.json',
    # Logitech's own compiles of the first test account's Harmony 700 and Harmony 650 records with five
    # catalogue devices added for the purpose, each holding a power press for a stated time.
    'h700_power_hold_compile': '20261002-h700-power-hold-compile.EzHex',
    'h650_power_hold_compile': '20261002-h650-power-hold-compile.EzHex',
    # Two more rounds of the same: five families on the 700 and 650 records, then three devices
    # in the Panasonic television's own family on the 700, each round's devices removed again.
    'h700_power_hold_compile_2': '20261002-h700-power-hold-2-compile.EzHex',
    'h650_power_hold_compile_2': '20261002-h650-power-hold-2-compile.EzHex',
    'h700_power_hold_compile_3': '20261002-h700-power-hold-3-compile.EzHex',
    # A fourth: three devices on the 700, each chosen so that one reading of the held frame count stood
    # alone.
    'h700_power_hold_compile_4': '20261002-h700-power-hold-4-compile.EzHex',
    # The Panasonic television's original remote, power taps and holds, as the bench infrared monitor heard
    # them, cut out of its running log so the window cannot grow.
    'panasonic_original_remote_power': 'bench/records/20261002T1148Z-panasonic-original-remote-power.jsonl',
    # A bench run timing how long the Panasonic's Power must be held to switch it on, from its own remote
    # and from the Harmony 650, and that run's slice of the monitor log.
    'panasonic_power_threshold_run': 'bench/records/20261002T115945Z-ir-test-panasonic-television-how-long-must-power-be-held-and-what-the-harmony-650-sends.json',
    'panasonic_power_threshold_frames': 'bench/records/20261002T1159Z-panasonic-power-threshold.jsonl',
    # The same region read after block 0x030000 was written back unchanged.
    'h700_after_rehearsal_region': '20260929T1923Z-h700-after-rehearsal-config-region-region.bin',
    # And the rehearsal's own output for that write, which is the only record that it erased.
    'h700_rehearsal_log': '20260929T1922Z-h700-block-030000-rehearsal-run.log',
    # The same region after the 700's first real configuration write, the Denon's power on delay from
    # 60 to 90 tenths: two bytes differ from the read above. The compare base for putting it back.
    'h700_delay90_region': '20261001T0758Z-h700-delay90-region.bin',
    # The 700's Denon power on delay write: the writer's own output for the raise to 90
    # tenths, for the revert's first attempt that stopped on a read after its first erase, and for
    # the rerun that completed it; the region read after the revert, byte for byte the read before
    # the raise; and the three infrared test runs, before, after and restored.
    'h700_delay90_write_log': '20261001T0756Z-h700-delay90-write-run.log',
    'h700_delay60_stopped_log': '20261001T0810Z-h700-delay60-restore-stopped-run.log',
    'h700_delay60_write_log': '20261001T0811Z-h700-delay60-restore-write-run.log',
    'h700_delay60_restored_region': '20261001T0813Z-h700-delay60-restored-region.bin',
    'h700_delay_ir_before': '20261001T073229Z-ir-test-harmony-700-the-denon-s-power-on-delay.json',
    'h700_delay_ir_after': '20261001T080353Z-ir-test-harmony-700-the-denon-s-power-on-delay.json',
    'h700_delay_ir_restored': '20261001T081524Z-ir-test-harmony-700-the-denon-s-power-on-delay.json',
    # The bench's monitor log of that day, every frame with the receiver's own durations and gaps.
    'h700_delay_ir_monitor': '20261001T0625Z-ir-monitor.jsonl',
    'h650_internal_fe': '20260927T0840Z-h650-internal-fe-region.bin',
    # Three snapshots of the 650's state variables, 108 bytes from data 0xE10 plus the stored sum:
    # at rest, after an activity was started off the cable, and after a bare restart.
    'h650_ram_activity_restart': '20260927T1150Z-h650-ram-activity-restart.bin',
    # The 650's data memory 0x000..0xDFF before and after a third bare restart.
    'h650_ram_across_restart': '20260927T1210Z-h650-ram-across-restart.bin',
    # The 650's data memory bank 0xE00..0xEFF before and after a fourth bare restart, at rest, 512
    # bytes.
    'h650_bank_e_across_restart': '20260927T1320Z-h650-bankE-across-restart.bin',
    # The arch 9 safe mode container, cut out of the 525's firmware region at flash 0x818000.
    # Deliberately not in CONTAINERS: it is the sample the corpus wide claims are re-derived
    # against, and two of them are still open, base slot 1's extent and the log area's range.
    'h525_safemode_ahcm': '20260808-harmony-525-safemode-ahcm.bin',
    'arch8_config_a': 'Update.EZHex',
    'arch8_config_b': 'Update-1.EZHex',
    'arch8_config_c': 'Update-2.EZHex',
    'arch8_config_d': 'Update-3.EZHex',
    # Two of the eleven configs a contributor posted. Deliberately in IMAGES and not in CONTAINERS:
    # adding them there would move every coverage figure in one commit. They **are** in USER_CONFIGS,
    # because the reading of them is examined: they supply four of the five counterexamples a sweep
    # over the user configs finds, including the 55 scan codes the 885
    # binds where every skin 15 config binds 53.
    # The 885 is the case that breaks the tie, since 0x0F reads as 15 under either rule and 0x11
    # does not. The 890 is arch 10, a fourth format version and 23 pointer slots.
    'arch8_config_885': 'H885-LivingRoom.EZHex',
    # The 880 config the contributor wrote a full description sheet for, harmony-decompiler issue 18
    # and this dump's own META.md: four devices, four activities, and the custom buttons of each with
    # their page breaks. It is the **first labelled sample on arch 8**, so it is what the inventory
    # reader is checked against rather than another unlabelled file.
    'arch8_config_880': 'H880-Bedroom.EZHex',
    'h890_config': 'H890-Bedroom-1.EZHex',
    # The Harmony 895, arch 10, contributed as issue 34 and the **first arch 10
    # sample whose contents its owner stated**: six devices and five activities, named in the issue.
    # That makes it the calibration case for the arch 10 slot mapping. Read 2 of five, the consensus:
    # reads 2, 4 and 5 are byte identical where 1 and 3 differ, which is the arch 10 read's duplicated
    # chunks mitigated by reading five times.
    'h895_config': 'H895-Read-2.EZHex',
    # A second read of the same remote. Its container is byte identical and the file
    # is 594 bytes shorter, all of it trailing slack past the trailer, so this is what a **stable**
    # arch 10 read looks like and it is the control for the pair below.
    'h890_config_rescan': 'H890-Bedroom-1-New.EZHex',
    # The second 890, and it is here for being **inconsistent with itself**: its header declares an
    # end 864 bytes before its own end marker, and its trailer checksum does not recompute under any
    # extent tried. It is what makes the base check one that can fail rather than a circular one.
    'h890_config_2': 'H890-Bedroom-2.EZHex',
    # A second read of **that** remote, and the pair is the finding: this one puts the end marker 108
    # bytes past the declared end where the first put it 864, and recomputes a different checksum,
    # while both declare the same header, the same 23 pointers and the same clock record byte for
    # byte. So it is one config read twice, and what separates the reads is **whole 54 byte chunks
    # duplicated**, 16 in the first and 2 in this one, with nothing lost. Remove them and this file
    # verifies. So no rail on a writer rests on the first read's 864 bytes.
    'h890_config_2_rescan': 'H890-Bedroom-2-New.EZHex',
    # Three more reads of the same remote, contributed after the duplicated chunk reading was made,
    # which is what makes them the out of sample test of it: 11, 13 and 17 chunks over the
    # config where the prediction was a whole number and nothing else. All three are damaged, none
    # verifies, and all three repair to the same 396225 bytes the other two do. The file extension is
    # the contributor's own typo and is left as sent, because a name that has to be corrected to be
    # found is a name that does not match the issue it came from.
    'h890_config_2_redump_1': 'H890-Bedroom-2-Redump-1.EZHez',
    'h890_config_2_redump_2': 'H890-Bedroom-2-Redump-2.EZHez',
    'h890_config_2_redump_3': 'H890-Bedroom-2-Redump-3.EZHez',
    'one_config': 'harmony-one-programmed-config.EZHex',
    'one_config_unprogrammed': 'harmony-one-config.EZHex',
    'h600_config': 'harmony-600-programmed-config.EZHex',
    # Two configs of the same Harmony 700, posted together by their owner. The only controlled
    # pair in the corpus: same remote, one documented change between them.
    'h700_config': 'harmony700.EZHex',
    'h700_config_2': 'harmony700-2.EZHex',
    # Two Harmony 650 configurations posted by two other owners as harmony-decompiler issues 36 and 8,
    # read for the activity key map calibration only.
    'h650_issue36_config': 'H650-Config.EZHex',
    'h650_issue8_config': 'Harmony_650.EZHex',
    # The first harvest compile on a test account's Harmony One and Harmony 650 records, two devices
    # and no activity, under names of their own.
    'harvest_one_two_devices': 'harvest-one-two-devices.EzHex',
    'harvest_650_two_devices': 'harvest-650-two-devices.EzHex',
    # The three harvest compiles of `work/harvest/families-one`, infrared families on a test account's
    # Harmony One record, copied under names of their own as the two above were. **All five harvest
    # files are bare `GSPM` containers with no EzHex header**, whatever the extension says: the service
    # names its ZIP member `Result.EzHex` and the harvest writes it byte for byte. So they sit in
    # `test_ezfile.py`'s `BARE_CONTAINERS_NAMED_EZHEX`, which a test there checks against the bytes.
    'harvest_one_families_1': 'harvest-one-families-1.EzHex',
    'harvest_one_families_2': 'harvest-one-families-2.EzHex',
    'harvest_one_families_3': 'harvest-one-families-3.EzHex',
    # Two remotes given by a friend, now ours: a Harmony One with a dead display as it came and after
    # our legacy setup was synced onto it, and a Harmony 525 as it came.
    'one_friend_asfound_config': 'one-friend-asfound-config.bin',
    'one_friend_legacy_sync_config': 'one-friend-legacy-sync-config.bin',
    'h525_friend_asfound_config': 'h525-friend-asfound-config.bin',
    # A Harmony 515 received from a contributor, as it came, read only.
    'h515_onyiaic_asfound_config': 'h515-onyiaic-asfound-config.bin',
    # The same unit's two stored firmware images, 64 KiB each from 0x810000 and 0x800000, and the two
    # images a contributor posted for a Harmony 515 as harmony-decompiler issue 35. The two pairs are
    # byte identical, which `tests/harmony_5xx/test_harmony_515.py` asserts.
    'h515_application_firmware': '20261103T1517Z-h515-fw-application-region.bin',
    'h515_safemode_firmware': '20261103T1517Z-h515-fw-safemode-region.bin',
    'h515_contributed_application': 'H515-Firmware.bin',
    'h515_contributed_safemode': 'H515-Safemode.bin',
    # The same unit's configuration region, 0x820000 to 0x870000, read twice and identical.
    'h515_region': '20261113T0925Z-h515-region-region.bin',
    'h515_region_2': '20261113T0925Z-h515-region-2-region.bin',
    # A Harmony 555, second hand, as it came, read only.
    'h555_asfound_config': 'h555-asfound-config.bin',
    # The same unit's two stored firmware images, 64 KiB each from 0x810000 and 0x800000, and the two
    # images a contributor posted for a Harmony 555 as harmony-decompiler issue 42: the applications byte
    # identical, the safe mode images two builds, which `tests/harmony_5xx/test_harmony_555.py` asserts.
    'h555_application_firmware': '20261119T0608Z-h555-application-firmware-region.bin',
    'h555_safemode_firmware': '20261119T0608Z-h555-safemode-firmware-region.bin',
    'h555_contributed_application': 'H555-Firmware.bin',
    'h555_contributed_safemode': 'H555-Safemode.bin',
    # The same unit's configuration region, 0x820000 to 0x870000, read twice and identical.
    'h555_region': '20261119T0608Z-h555-region-region.bin',
    'h555_region_2': '20261119T0608Z-h555-region-2-region.bin',
    # A Harmony 665, our own remote, as it was when it reached the bench: the first unit of that model,
    # read only. `dumps/danny/harmony-665-asfound/`.
    'h665_asfound_config': 'h665-asfound-config.bin',
    # The same unit's whole external flash, 0x000000 to 0x200000, read twice and identical: the
    # configuration at 0x030000 and erased after it, the status screen library at 0x020000. Its first
    # 48 bytes copy the identity block's, so a test reads these two and prints nothing of them.
    # `tests/harmony_600_650_700/test_harmony_665.py`.
    'h665_flash': '20261125T1537Z-h665-flash-region.bin',
    'h665_flash_2': '20261125T1539Z-h665-flash-2-region.bin',
    # The same unit's two pages of the processor's own flash, 0xFE0000 to 0x1000000, each read twice
    # and identical, and the application 0.5 cut out of them from program 0x9000 at the length its own
    # header states, its checksum verifying. Page 0xFF holds the identity block at +0xF400, so a test
    # reads it and prints nothing of it. `tests/harmony_600_650_700/test_harmony_665.py`.
    'h665_internal_fe': '20261125T1624Z-h665-internal-fe-1-region.bin',
    'h665_internal_fe_2': '20261125T1624Z-h665-internal-fe-2-region.bin',
    'h665_internal_ff': '20261125T1624Z-h665-internal-ff-1-region.bin',
    'h665_internal_ff_2': '20261125T1624Z-h665-internal-ff-2-region.bin',
    'h665_code': '665-0.5-code-base0x9000.bin',
    # The same unit's configuration region, 0x030000 to the top of the flash, read twice and
    # identical, and equal to the whole flash read from 0x030000: the compare base a write to the unit
    # is checked against and restores from.
    'h665_config_region': '20261125T1819Z-h665-config-region-region.bin',
    'h665_config_region_2': '20261125T1820Z-h665-config-region-2-region.bin',
    # The same region read twice again while the unit held our combined bench document, the compare
    # base for putting its own configuration back. Filed under these names, without the read's stamp,
    # so they could be named before the read.
    'h665_combined_on': 'h665-combined-on-region.bin',
    'h665_combined_on_2': 'h665-combined-on-2-region.bin',
    # The spare Harmony One either side of a sync. The change was decided and
    # written down before it was made, which no other pair here can say, and the second half was
    # compiled by the live service rather than found.
    'one_spare_before_sync': 'one-spare-before-sync-config.bin',
    'one_spare_after_sync': 'one-spare-after-sync-config.bin',
    # A third state of that same unit: our real Classic era configuration,
    # imported into a MyHarmony account and synced onto it by Logitech's own software. The richest
    # known answer sample here, since the account behind it can be queried for every name a reader
    # extracts. Five devices and seven activities. Out of the corpus wide lists.
    'one_spare_myharmony': 'one-spare-myharmony-config.bin',
    # A fourth state of that same unit, read because the write rehearsal refused:
    # the remote held a configuration none of the three above matches, six devices and 475 codes
    # against the newest one's five and 418, so something was added and synced onto it after that
    # and nothing dumped it afterwards. Named because the rehearsal takes its dumps by name.
    # Out of the corpus wide lists, like the three above it.
    'one_spare_20260830': '20260830T1430Z-harmony-one-spare-config.bin',
    # The same unit read again after the first write this project ever performed: one
    # 64 KiB block of its own configuration erased and put back unchanged. Byte
    # identical to one_spare_20260830, which is why it is kept and why it is excluded from the
    # parseable population.
    'one_spare_after_first_write': '20260830T1618Z-harmony-one-spare-after-first-write-config.bin',
    # The same unit again, read after the first write that **changed** something:
    # two power on delay operands raised, in one 64 KiB block, checksum neutral because both sit at
    # the same word parity. It is one_spare_20260830 plus exactly those two bytes, so it is excluded
    # from the parseable population for the same reason the row above is.
    'one_spare_20260901_delay': '20260901T0555Z-one-spare-20260831-delay-config.bin',
    # And the state after the second changing write: the receiver's power
    # on delay raised from six seconds to ten, which is the change that could be seen. Excluded from
    # the parseable population like the two rows above it.
    'one_spare_20260901_denon': '20260901T0645Z-one-spare-denon-delay-config.bin',
    # The same unit read as a region rather than a container, from the config base to the end of the
    # block the container ends inside, so that a write which moves the trailer checksum has known
    # good content for that block. Leading bytes identical to one_spare_20260830, tail erased.
    'one_spare_20260901_region': '20260901T084229Z-one-spare-region-0x40000-0x1e0000.bin',
    # The first configuration this project's own codec produced and put on a remote:
    # one_spare_20260830 with one power on delay raised, so two bytes differ, the operand and the
    # trailer checksum, and they land in different erase blocks.
    'one_spare_written_by_us': '20260901T0851Z-one-spare-written-by-us-config.bin',
    # The same state read as a region, so the revert has known good content for both blocks it
    # touches. Leading bytes identical to one_spare_written_by_us, tail identical to the earlier
    # region read.
    'one_spare_written_region': '20260901T091517Z-one-spare-written-region-0x40000-0x1e0000.bin',
    'one_spare_plus_lg_region': '20260903T092929Z-one-spare-plus-lg-region-0x40000-0x1e0000.bin',
    'one_spare_mixed_region': '20260903T104804Z-one-spare-mixed-region-0x40000-0x1e0000.bin',
    # The same state once the last block went in, read as the compare base for the first write to
    # use the whole eight step sequence. Its first 1668291 bytes are the second
    # candidate byte for byte and the rest is the previous read unchanged.
    'one_spare_plus_lg2_region': '20260903T172120Z-one-spare-plus-lg2-region-0x40000-0x1e0000.bin',
    # And after the first write to use the whole eight step sequence: the region
    # above with exactly two bytes different, which tests/usb_protocol/test_write_sequence.py asserts.
    'one_spare_denon65_region': '20260903T174116Z-one-spare-denon65-region-0x40000-0x1e0000.bin',
    # And after the revert: identical to one_spare_plus_lg2_region over the whole
    # region, which tests/usb_protocol/test_write_sequence.py asserts rather than states.
    'one_spare_reverted_region': '20260903T175608Z-one-spare-reverted-region-0x40000-0x1e0000.bin',
    # The region after the first activity write: the known good content for the
    # next erase, since the remote no longer matches the reverted region.
    'one_spare_lg_activity_region': '20260907T1042Z-one-spare-lg-activity-region.bin',
    # And after the second activity write: the compare base for the third.
    'one_spare_narrow_base': '20260908T1323Z-one-spare-narrow-base-region.bin',
    # And after the third activity write, which is also what proved a post write
    # read unnecessary: the previous region plus the container equals it exactly.
    'one_spare_probe_base': '20260908T1347Z-one-spare-probe-base-region.bin',
    'one_spare_retarget_base': '20260908T1513Z-one-spare-retarget-base-region.bin',
    'one_spare_paired_base': '20260908T1532Z-one-spare-paired-base-region.bin',
    'one_spare_screen_base': '20260924T1430Z-one-spare-screen-base-region-region.bin',
    'one_spare_poweroff_base': '20260924T1514Z-one-spare-poweroff-base-region-region.bin',
    'one_spare_page4_base': '20260929T0533Z-one-spare-page4-base-region-region.bin',
    'one_spare_track_start': '20261015T1122Z-one-spare-track-start-region.bin',
    'one_spare_look_base': '20261016T1030Z-one-spare-look-base-region.bin',
    'one_spare_look_written': '20261016T1104Z-one-spare-look-written-region.bin',
    'one_spare_glow_written': '20261016T1131Z-one-spare-glow-written-region.bin',
    'one_spare_arrows_written': '20261016T1200Z-one-spare-arrows-written-region.bin',
    'one_spare_bottom_written': '20261017T0858Z-one-spare-bottom-written-region.bin',
    'one_spare_light60_written': '20261017T0944Z-one-spare-light60-written-region.bin',
    'one_spare_noassistant_written': '20261017T1106Z-one-spare-noassistant-written-region.bin',
    'one_spare_tourfree_base': '20261023T0704Z-one-spare-tourfree-base-region.bin',
    'one_spare_tourfree_written': '20261023T0909Z-one-spare-tourfree-written-region.bin',
    'one_spare_pictures_written': '20261023T0947Z-one-spare-pictures-written-region.bin',
    'one_spare_options_written': '20261023T1319Z-one-spare-options-written-region.bin',
    'one_spare_lists_written': '20261023T1358Z-one-spare-lists-written-region.bin',
    'one_spare_devlistfix_written': '20261023T1441Z-one-spare-devlistfix-written-region.bin',
    'one_spare_pictures2_written': '20261023T1503Z-one-spare-pictures2-written-region.bin',
    'one_spare_empty_written': '20261024T0822Z-one-spare-empty-written-region.bin',
    # What the spare held before a document was first synced to it: the compare base.
    'one_spare_sync_base': '20261114T1507Z-one-spare-sync-base-region.bin',
    # And after it: the test setup with four keys chosen in a document, written by `syncDocument`.
    'one_spare_sync_written': '20261114T1512Z-one-spare-sync-written-region.bin',
    # The document that sync wrote, the bench run on it and the monitor's log of that session.
    'one_key_choices_document': 'bench/documents/sync-skeleton/one-skeleton.json',
    'one_key_choices_run': 'bench/records/20261114T151545Z-ir-test-spare-harmony-one-four-keys-chosen-in-a-document.json',
    'one_key_choices_monitor': 'bench/records/20261114T1513Z-ir-monitor.jsonl',
    # Subscreens and an activity's own icon on the spare Harmony One: the document and the run.
    'one_subscreens_icon_document': 'bench/documents/subscreens-one-spare/one-subscreens-icon.json',
    'one_subscreens_icon_run': 'bench/records/20261128T180440Z-ir-test-harmony-one-subscreens-and-an-activity-s-own-icon.json',
    # Two configs Logitech compiled to a specification we wrote, and the corpus's only
    # **known answer** samples: three devices and two activities chosen by us, on a throwaway account,
    # then compiled by the live service and downloaded without a byte reaching a remote.
    # Deliberately not in CONTAINERS: that population is what every corpus wide total is computed from,
    # so growing it is its own step, and these two are synthetic and are two states of one
    # specification. The lab directory's META.md has the full argument.
    'calibration_one': 'calibration-one-spare.bin',
    'calibration_h600': 'calibration-h600.bin',
    # The third: the same account and the same Harmony One as `calibration_one` with
    # three favourite channels added and nothing else, so the pair is a before and after over one
    # logical change. The first config anywhere to populate base slot 16.
    'calibration_favchannels': 'calibration-favchannels.bin',
    # The fourth, and the first from the **second** test account: our spare Harmony
    # One with five favourite channels, two of them written with a leading zero. Those two do not use
    # base slot 16 at all, they send one digit code each in order, which is what this sample settled.
    # Six devices, one of them referenced by no activity, which shows the generator does not drop
    # such a device.
    'calibration_favzero': 'calibration-favzero.bin',
    # The fifth, and the largest: fifteen devices chosen so that every protocol family in Logitech's
    # catalogue that the corpus could not settle appears in it, compiled by their own generator.
    # Eighteen of the rhythm table's entries are measured off it. Filed under a name of its own: the
    # service hands it back as `Result.EzHex`, and eight files in this lab carry that name, so a
    # lookup by it resolves to whichever the walk reaches first, which is the trap SERVICE_RESPONSES
    # below is addressed by path to avoid. It is also not an EZHex: no XML header at all, just the
    # bare container, which is what the download is. Read by the TypeScript side only, like the
    # command list below.
    'compiled_protocols': 'compiled-20260824-protocols-gspm.bin',
    # The second of them. Its catalogue capture is filed **beside it** rather than at the working
    # directory path the capture script writes to, so that a second capture cannot overwrite the
    # first sample's.
    'compiled_protocols_2': 'compiled-20260824b-protocols-gspm.bin',
    'compiled_protocols_3': 'compiled-20260824c-protocols-gspm.bin',
    # The phase 7 pair: the calibration account's Harmony One compiled without and
    # with the LG 42LM3400, nothing else changed between the two. Read by the TypeScript side, where
    # the composer under comparison lives.
    'phase7_before': 'phase7-before-gspm.bin',
    'phase7_after': 'phase7-after-gspm.bin',
    # A Harmony 350, read off the remote with concordance, since this project's own
    # transport does not reach the file based family at all: its config is a named file rather than a
    # flash address, `reference/architectures/README.md`. **Architecture 16, and the first container
    # here from it.**
    # It parses with every framing check passing, which is what shows the header word is the pointer
    # count.
    #
    # **Deliberately outside CONTAINERS, ALL_CONTAINERS and USER_CONFIGS**, on the precedent the
    # calibration pair set: those populations are what every corpus wide total is computed from, and
    # admitting a sixth architecture would move sixteen marked numbers across five documents. Whether
    # to admit it is a decision, not a side effect of filing a dump. It is also somebody else's
    # configuration, built by the previous owner, so it stays in the lab like any
    # contributed dump.
    'h350_config': 'harmony-350-config.bin',
    # The programmed Harmony 350, read off the remote by this project rather than by concordance:
    # four devices, one activity and five favourite channels chosen before the read.
    # Its pair with the configuration the remote arrived with is what named the number sender.
    'h350_programmed_config': 'harmony-350-programmed-config.bin',
    # The same remote with the Playstation 3 removed and nothing else changed: a one
    # device differential, which named raw slot 6 and settled the device to group mapping.
    'h350_three_devices_config': 'harmony-350-three-devices-config.bin',
    # A second hand Harmony 300 read as it arrived: the second model on arch 16, and
    # Logitech separates the two skins in the places that count. Its configuration is a previous
    # owner's, so its device names are a stranger's.
    'h300_config': 'harmony-300-config.bin',
    # The same Harmony 300 with four devices put on it: the second before and after pair on arch 16,
    # and what shows raw slot 8 is not a per model field.
    'h300_programmed_config': 'harmony-300-programmed-config.bin',
    # A Harmony 350 configuration another owner posted as harmony-decompiler issue 37: the only one here
    # with a second device on a device key, where its long press was read. A ZIP holding the bare container as
    # `Result.EzHex`, a name other lab files share, so the ZIP is the fixture and a reader unpacks it.
    # Neither parser takes the ZIP, so it sits outside every population without being listed.
    'h350_issue37_config': 'H350-Config.EZHex',
    # The account's own command list: a name and a stated code per command.
    # Read by the TypeScript side, where the frame decoder lives; named here so the two tables agree.
    'account_commands': 'GetCommands_mine.json',
    # Not an image and not a config: Harmony Desktop's whole hosted client, mirrored from Logitech's
    # content network and unauthenticated. It is here because the service API surface
    # documented in `reference/logitech/service.md` is extracted from it, and a claim about that surface has to
    # be recomputable rather than transcribed. Logitech's expression, so it stays in the lab: what
    # travels is the list of operation names, which is functional fact. `software/desktop-webapp`.
    'desktop_webapp_main': 'en.desktop-app-main.js',
    # MyHarmony decompiled to C#, three files of the sync flow. **The reference client**: its code and
    # the firmware are both read before anything is derived, and this is the client half. Named here
    # because claims are made about what this code does, and a claim about a source that nobody can
    # recompute is a transcription. Logitech's expression, so it stays
    # in the lab and nothing of it is quoted: what travels is which operation is called and on what
    # condition, which is functional fact. `work/myharmony/src`.
    'myharmony_sync_model': 'RemoteSyncUserControlModel.cs',
    'myharmony_update_manager': 'RemoteUpdateManager.cs',
    'myharmony_ds_controller': 'DSController.cs',
    # The client's templates for writing a configuration to the Harmony 300 and the Harmony 350, skins 78
    # and 104. What travels is the order of the commands and their conditions.
    'myharmony_write_h300': 'Logitech.Harmony.Web.Driver.Resources.Templates.SKIN78.userconfiguration.xml',
    'myharmony_write_h350': 'Logitech.Harmony.Web.Driver.Resources.Templates.SKIN104.userconfiguration.xml',
    # The same client's firmware template for the Harmony 350 and the converter that names the firmware
    # type a remote reports, read for recovering a remote of this family. What travels is the order of the
    # commands and which number means safe mode.
    'myharmony_firmware_h350': 'Logitech.Harmony.Web.Driver.Resources.Templates.SKIN104.firmwareupgrade.xml',
    'myharmony_firmware_type': 'FirmwareTypeConverter.cs',
    # Not an image and not a config: the wire log of Logitech's own classic client reading a Harmony
    # One, captured by running the client rebuilt from its own decompiled source against
    # a local stand-in for its discontinued server. Read by the TypeScript side, where the command
    # encoder lives; named here so the two tables agree. `software/classic/reports/run.log`.
    'classic_read_capture': 'run.log',
    # The classic client's three single byte memory services, decompiled: RAM, on chip EEPROM and
    # internal program memory. Claims are made about what this code does, and a claim about a source
    # nobody can recompute is a transcription. Logitech's expression, so it stays in the lab
    # and nothing of it is quoted: what travels is which bound each asserts and what it does after a
    # write, which is functional fact. `software/classic/src/hidcommands/.../services/core/memory`.
    'classic_ram_service': 'RamHidService.java',
    'classic_eeprom_service': 'EepromHidService.java',
    'classic_program_service': 'ProgramHidService.java',
    # Five more of the same client's HID services: the shared base every one of them
    # sends through, the flash service holding the write transfer, the system service with the
    # identity block erase, the state variable service and the diagnostic service the liveness ping
    # goes to. Their code stays in the lab; what travels is functional fact.
    'classic_hid_base': 'AbstractHidService.java',
    'classic_flash_service': 'FlashHIDService.java',
    'classic_system_service': 'SystemHidService.java',
    'classic_state_service': 'StateVariableHidService.java',
    'classic_diagnostic_service': 'DiagnosticHidService.java',
    # The update service. This fixture is for the half other than its write transfer, the region address
    # and size table, which is the source end of the closure in
    # packages/usb/test/transport/classic-capture.test.ts.
    'classic_update_service': 'UpdateHidService.java',
    # The same client's constants for arch 8, `Protocol8`, for one closure only: the bootloader unlock
    # it writes before rewriting the bottom 64 KiB, and the staging address, against the values the
    # Harmony 880 and 885 bootloaders test. tests/harmony_880_885/test_harmony_885_bootloader.py. Its code stays in the
    # lab; what travels is two numbers, which are functional fact.
    'classic_protocol8': 'Protocol8.java',
    # Two flash regions off the spare Harmony One, read by Logitech's own client rather than by
    # anything here. The user config region is the first independent check this
    # project has ever had on packages/remote/src/read.ts; the embedded one has no counterpart.
    'vendor_region_user_config': 'vendor-region4-user-config.bin',
    'vendor_region_embedded_config': 'vendor-region3-embedded-config.bin',
    # The two bench Harmony 885s: each unit's configuration read twice
    # from 0x020000 by its own stated length, and its flash from 0x020000 to 0x1D0000 read twice, the
    # configuration's first bytes and the remains of earlier configurations after it. Then unit A's clock,
    # data memory 0x108 to 0x10F over READ_MISC selector 7, two reads seconds apart, as text.
    # tests/harmony_880_885/test_harmony_885_bench_reads.py. Out of the parseable population, below.
    'h885_a_config': '20261105T0847Z-h885-a-config-config.bin',
    'h885_a_config_2': '20261105T0847Z-h885-a-config-2-config.bin',
    'h885_a_region': '20261105T0848Z-h885-a-region-region.bin',
    'h885_a_region_2': '20261105T0849Z-h885-a-region-2-region.bin',
    'h885_a_clock_ram': '20261105T0851Z-h885-a-clock-ram.txt',
    'h885_b_config': '20261105T0855Z-h885-b-config-config.bin',
    'h885_b_config_2': '20261105T0855Z-h885-b-config-2-config.bin',
    'h885_b_region': '20261105T0914Z-h885-b-region-region.bin',
    'h885_b_region_2': '20261105T0915Z-h885-b-region-2-region.bin',
    # Unit A's whole flash, 0x000000 to 0x1FE000, read twice before its first write,
    # and its configuration read once after that write. tests/harmony_880_885/test_harmony_885_flash_backup.py.
    # Out of the parseable population, below.
    'h885_a_flash': '20261107T0939Z-h885-a-flash-region.bin',
    'h885_a_flash_2': '20261107T1023Z-h885-a-flash-2-region.bin',
    'h885_a_after_block_config': '20261107T1024Z-h885-a-after-block-config.bin',
    # The same for unit B, its block 0x0D0000.
    'h885_b_flash': '20261107T1041Z-h885-b-flash-region.bin',
    'h885_b_flash_2': '20261107T1045Z-h885-b-flash-2-region.bin',
    'h885_b_after_block_config': '20261107T1047Z-h885-b-after-block-config.bin',
    # Unit B after its first whole configuration write: the stamped file as written, the configuration read back, the
    # region read once, and data memory 0x100 to 0x10F read after the restart, as text.
    'h885_b_written_1_4': 'bench/documents/legacy-remotes/writes/1.4-b/h885-b-own.bin',
    'h885_b_after_1_4_config': '20261107T1111Z-h885-b-after-1-4-config.bin',
    'h885_b_after_1_4_region': '20261107T111248Z-h885-b-after-1.4-region-region-0x20000-0x1d0000.bin',
    'h885_b_clock_after_1_4': '20261107T1110Z-h885-b-clock-after-1-4.txt',
    # The first catalogue device composed onto unit A's configuration, the Sony
    # DAV-C540 as "Sony HT", by compose-device.ts and stamped by it, in the lab's work folder.
    # packages/config/test/families/harmony-880-885/sidekeysdevice.test.ts composes it again; test_harmony_885_start_check.py checks it.
    'h885_composed_2_1': 'bench/documents/legacy-remotes/writes/2.1/h885-a-plus-sony-ht.bin',
    # The same device composed again, its power step opening with its delay
    # between devices and sent at a quantity of 1, by compose-device.ts and stamped, in writes/2.3/.
    'h885_composed_2_3': 'bench/documents/legacy-remotes/writes/2.3/h885-a-plus-sony-ht-2-3.bin',
    # Unit B after the first composed device was written: the composed configuration as written, and read back.
    'h885_b_written_2_1': 'bench/documents/legacy-remotes/writes/2.1/h885-a-plus-sony-ht-to-write.bin',
    'h885_b_after_2_1_config': '20261107T1505Z-h885-b-after-2-1-config.bin',
    # B's region read before the recomposed device's write, the compare base for every write to B from then on.
    'h885_b_after_2_1_region': '20261107T154934Z-h885-b-after-2.1-region-region-0x20000-0x1d0000.bin',
    # Unit B after the recomposed device was written: the composed file as written, read back, and the clock after.
    'h885_b_written_2_3': 'bench/documents/legacy-remotes/writes/2.3/h885-a-plus-sony-ht-2-3-to-write.bin',
    'h885_b_after_2_3_config': '20261107T1555Z-h885-b-after-2-3-config-config.bin',
    'h885_b_clock_after_2_3': '20261107T1552Z-h885-b-clock-after-2-3.txt',
    # The keypad watched on both bench Harmony 885s, for which key sends which scan code: watch-keys.ts polling data
    # memory 0x295 (the key held) and 0x3A1 (the last key pressed) while keys were pressed by hand, as
    # text. Unit A before its key contacts were cleaned, A opened and pressed freely, A's run through
    # every key in a set order, and B's check of sixteen keys. tests/harmony_880_885/test_harmony_885_keys.py.
    'h885_a_keys_before_cleaning': '20261105T1000Z-h885-a-keys-before-cleaning.txt',
    'h885_a_keys_free_press': '20261105T1100Z-h885-a-keys-opened-free-press.txt',
    'h885_a_keys_map': '20261105T1130Z-h885-a-keys-map.txt',
    'h885_b_keys_check': '20261105T1145Z-h885-b-keys-check.txt',
    # Unit B's colour keys left to right and the transport block's top right key and the one below it,
    # asked by position because the colour keys carry no text.
    'h885_b_keys_by_position': '20261105T1300Z-h885-b-keys-by-position.txt',
    # A contributed Harmony 880 Pro's keys, read with the key page by the contributor. A path, since the bare
    # name is a generic one. tests/harmony_880_885/test_harmony_880pro_keys.py.
    'h880pro_contributed_keys': 'dumps/max schnindler/keydump.txt',
    # The first bench Harmony 785, unit A: its configuration read once and its whole flash read twice, identical.
    # tests/harmony_880_885/test_harmony_785_first_read.py.
    'h785_a_config': '20261110T1611Z-h785-a-config.bin',
    'h785_a_flash': '20261110T1613Z-h785-a-flash-region.bin',
    'h785_a_flash_2': '20261110T1614Z-h785-a-flash-2-region.bin',
    # The second bench Harmony 785, unit B: its configuration once and its whole flash twice, identical.
    'h785_b_config': '20261113T0836Z-h785-b-config.bin',
    'h785_b_flash': '20261113T0837Z-h785-b-flash-region.bin',
    'h785_b_flash_2': '20261113T0840Z-h785-b-flash-2-region.bin',
    # The bench Harmony 880, the project's own, on its first contact: its configuration as found, copied to
    # dumps/danny/harmony-880-asfound/, and its whole flash read twice and identical. Read only. The flash
    # carries the unit's identity block at 0x000110, so a test reads these and prints nothing of that page.
    # tests/harmony_880_885/test_harmony_880.py.
    'h880_asfound_config': 'h880-asfound-config.bin',
    'h880_flash': '20261128T1542Z-h880-flash-region.bin',
    'h880_flash_2': '20261128T1544Z-h880-flash-2-region.bin',
    # The bootloader a contributor read off a second Harmony 880 with concordance, harmony-decompiler issue 41,
    # which the bench 880's matches outside the identity page as arch8_boot_880 does.
    'h880_contributed_spare_bootloader': 'H880-Spare-4-Safemode.bin',
    # The same unit's keys pressed with the key page, its log as the page wrote it: 52 keys asked by name and
    # Glow in the free pressing. tests/harmony_880_885/test_harmony_880_pressed_keys.py.
    'h880_keys_keypage': 'bench/records/20261128T1710Z-h880-keys-keypage.txt',
    # Learns on the bench Harmony 650, each a session's reports as filed by the learn page: nine whole captures of
    # the LG TV's Mute, six of the KPN box's Mute and two of the Denon's, and the broken ones, a fading frame of each,
    # one caught part way, a single flash and two repeat frames alone, with two other codes whose first frames are as
    # long, the LG TV's VolumeUp and the KPN box's ChannelUp. packages/usb/test/write/learncapture.test.ts.
    'h650_learn_lg_mute_1': 'bench/records/20261130T180139Z-h650-learn.json',
    'h650_learn_lg_mute_2': 'reads/20261130T180800Z-h650-learn.json',
    'h650_learn_lg_mute_3': 'reads/20261201T064007Z-h650-learn.json',
    'h650_learn_lg_mute_4': 'reads/20261201T064031Z-h650-learn.json',
    'h650_learn_lg_mute_5': 'reads/20261201T064205Z-h650-learn.json',
    'h650_learn_lg_mute_6': 'bench/records/20261201T064213Z-h650-learn.json',
    'h650_learn_lg_mute_7': 'bench/records/20261201T064225Z-h650-learn.json',
    'h650_learn_lg_mute_8': 'reads/20261201T064232Z-h650-learn.json',
    'h650_learn_lg_mute_9': 'reads/20261201T064237Z-h650-learn.json',
    'h650_learn_kpn_mute_1': 'bench/records/20261201T064057Z-h650-learn.json',
    'h650_learn_kpn_mute_2': 'bench/records/20261201T073937Z-h650-learn.json',
    'h650_learn_kpn_mute_3': 'reads/20261201T073944Z-h650-learn.json',
    'h650_learn_kpn_mute_4': 'reads/20261201T074002Z-h650-learn.json',
    'h650_learn_kpn_mute_5': 'reads/20261201T074006Z-h650-learn.json',
    'h650_learn_kpn_mute_6': 'reads/20261201T074014Z-h650-learn.json',
    'h650_learn_denon_mute_1': 'bench/records/20261130T180217Z-h650-learn.json',
    'h650_learn_denon_mute_2': 'bench/records/20261130T180240Z-h650-learn.json',
    'h650_learn_lg_mute_fading': 'bench/records/20261130T180021Z-h650-learn.json',
    'h650_learn_denon_mute_fading': 'bench/records/20261201T064048Z-h650-learn.json',
    'h650_learn_lg_mute_part': 'bench/records/20261130T180751Z-h650-learn.json',
    'h650_learn_lg_mute_one_flash': 'bench/records/20261201T064019Z-h650-learn.json',
    'h650_learn_lg_mute_repeat_alone': 'bench/records/20261130T170101Z-h650-learn.json',
    'h650_learn_lg_volumeup_repeat_alone': 'bench/records/20261130T180049Z-h650-learn.json',
    'h650_learn_lg_volumeup': 'bench/records/20261130T170135Z-h650-learn.json',
    'h650_learn_kpn_channelup': 'bench/records/20261130T180311Z-h650-learn.json',
    # Two more learns, for what a held key repeats, codeOfCapture: the bench Harmony 650's Denon Mute whose middle
    # frame came back broken, frames of 99, 45, 13 and 99 flashes and pauses, and the Harmony Touch's KPN Channel Up
    # stopped in a flash, seven frames, the last unfinished. packages/config/test/recipe/learning.test.ts.
    'h650_learn_denon_mute_broken_middle': 'bench/records/20261201T094210Z-h650-learn-3.json',
    'touch_learn_kpn_channel_up_cut': 'bench/records/20261203T165741Z-touch-learn-4.json',
    # Every learning unit's learn of the KPN box's Channel Up once the session was brought in line with Logitech's
    # client: each unit's run, the Harmony 700's eight in order, the Harmony 300's attempt that went unanswered, and
    # the two records of the bench test. packages/bench/test/learning/myharmony-learns-runs.test.ts.
    'touch_myharmony_learn_run': 'bench/records/20261204T084655Z-touch-learn-run.json',
    'h300_myharmony_learn_run': 'bench/records/20261204T084914Z-h300-learn-run.json',
    'h300_myharmony_learn_unanswered_journal': 'bench/records/20261204T084859Z-h300-learn-journal.txt',
    'h350_myharmony_learn_run': 'bench/records/20261204T085139Z-h350-learn-run.json',
    'h600_myharmony_learn_run': 'bench/records/20261204T085250Z-h600-learn-run.json',
    'h650_myharmony_learn_run': 'bench/records/20261204T085356Z-h650-learn-run.json',
    'h665_myharmony_learn_run': 'bench/records/20261204T085433Z-h665-learn-run.json',
    'one_spare_myharmony_learn_run': 'bench/records/20261204T085824Z-one_spare-learn-run.json',
    'h700_myharmony_learn_run_1': 'bench/records/20261204T085510Z-h700-learn-run.json',
    'h700_myharmony_learn_run_2': 'bench/records/20261204T085605Z-h700-learn-run.json',
    'h700_myharmony_learn_run_3': 'bench/records/20261204T085958Z-h700-learn-run.json',
    'h700_myharmony_learn_run_4': 'bench/records/20261204T090047Z-h700-learn-run.json',
    'h700_myharmony_learn_run_5': 'bench/records/20261204T090105Z-h700-learn-run.json',
    'h700_myharmony_learn_run_6': 'bench/records/20261204T090318Z-h700-learn-run.json',
    'h700_myharmony_learn_run_7': 'bench/records/20261204T090434Z-h700-learn-run.json',
    'h700_myharmony_learn_run_8': 'bench/records/20261204T090455Z-h700-learn-run.json',
    'myharmony_learns_test_run': 'bench/records/20261204T084649Z-ir-test-every-learning-remote-learning-the-kpn-s-channel-up-the-learn-as-myharmony-drives-it.json',
    'myharmony_learns_test_run_again': 'bench/records/20261204T085942Z-ir-test-every-learning-remote-learning-the-kpn-s-channel-up-the-learn-as-myharmony-drives-it.json',
    # The bench Harmony Touch synced in Dutch through its adoption record: the document stating the language nl, the
    # set its build kept, the two journals, the record the sync went through, and the run's folder.
    # Read by `packages/remote/test/touch/touch-language-runs.test.ts`.
    'touch_language_document': 'work/learned-touch/touch-dutch.json',
    'touch_language_set': 'work/learned-touch/touch-dutch.json.built-set.json',
    'touch_language_dry_run_journal': 'work/learned-touch/touch-dutch.json.sync-2026-12-04T092649721Z.log',
    'touch_language_journal': 'work/learned-touch/touch-dutch.json.sync-2026-12-04T092657097Z.log',
    'touch_language_record_before': 'adopted/touch.json.2026-12-04T092723906Z.before',
    'touch_language_sync_outcome': 'reads/20261204T0926Z-touch-sync-document/outcome.json',
    'touch_language_sync_handover_list': 'reads/20261204T0926Z-touch-sync-document/003-request-list-answer.txt',
    'touch_language_sync_handover_answers': 'reads/20261204T0926Z-touch-sync-document/004-answers-request.txt',
    'touch_language_sync_list_1': 'reads/20261204T0926Z-touch-sync-document/006-request-list-answer.txt',
    'touch_language_sync_list_2': 'reads/20261204T0926Z-touch-sync-document/008-request-list-answer.txt',
    'touch_language_sync_list_3': 'reads/20261204T0926Z-touch-sync-document/009-request-list-answer.txt',
    'touch_language_sync_list_4': 'reads/20261204T0926Z-touch-sync-document/011-request-list-answer.txt',
    'touch_language_sync_list_5': 'reads/20261204T0926Z-touch-sync-document/013-request-list-answer.txt',
    'touch_language_sync_list_6': 'reads/20261204T0926Z-touch-sync-document/015-request-list-answer.txt',
    'touch_language_sync_list_7': 'reads/20261204T0926Z-touch-sync-document/016-request-list-answer.txt',
    'touch_language_sync_list_8': 'reads/20261204T0926Z-touch-sync-document/018-request-list-answer.txt',
    'touch_language_sync_answers_1': 'reads/20261204T0926Z-touch-sync-document/007-answers-request.txt',
    'touch_language_sync_answers_3': 'reads/20261204T0926Z-touch-sync-document/010-answers-request.txt',
    'touch_language_sync_answers_4': 'reads/20261204T0926Z-touch-sync-document/012-answers-request.txt',
    'touch_language_sync_answers_5': 'reads/20261204T0926Z-touch-sync-document/014-answers-request.txt',
    'touch_language_sync_answers_7': 'reads/20261204T0926Z-touch-sync-document/017-answers-request.txt',
    'touch_language_sync_answers_8': 'reads/20261204T0926Z-touch-sync-document/019-answers-request.txt',
    'touch_language_sync_reply_1': 'reads/20261204T0926Z-touch-sync-document/007-answers-answer.txt',
    # The KPN's learned Channel Up given its held run on the Harmony 665 and the Harmony Touch, held down and pressed
    # briefly: the 665's document with its build beside it; the Touch's learn whose kept capture the code was made of, its
    # document, the set its build kept, the commit's journal, the first request list and write of answers of its sync and
    # the run's outcome; and the one bench run of both with the monitor's log. Read by
    # `packages/bench/test/learning/learned-held-runs.test.ts` and `learned-held-touch-runs.test.ts` beside it.
    'h665_learned_held_document': 'bench/documents/learned-665/h665-learned-held.json',
    'touch_learn_kpn_channel_up_run': 'bench/records/20261203T165741Z-touch-learn-run.json',
    'touch_learned_held_document': 'work/learned-touch/touch-learned-held.json',
    'touch_learned_held_set': 'work/learned-touch/touch-learned-held.json.built-set.json',
    'touch_learned_held_journal': 'work/learned-touch/touch-learned-held.json.sync-2026-12-04T103306339Z.log',
    'touch_learned_held_sync_outcome': 'reads/20261204T1033Z-touch-sync-document/outcome.json',
    'touch_learned_held_sync_list_1': 'reads/20261204T1033Z-touch-sync-document/006-request-list-answer.txt',
    'touch_learned_held_sync_answers_1': 'reads/20261204T1033Z-touch-sync-document/007-answers-request.txt',
    'learned_held_665_touch_run': 'bench/records/20261204T103222Z-ir-test-harmony-665-and-touch-a-learned-channel-up-held-down.json',
    'learned_held_665_touch_monitor_log': 'bench/records/20261204T0942Z-ir-monitor.jsonl',
    # Commands tuned in a document, on the bench Harmony 600, 665 and 700, the spare Harmony One and the Harmony 300: the
    # KPN box's Info sent as a count of three (the Philips television's on the 300), the Denon's held Volume Up waiting
    # 600 ms and repeating every 200 ms, Kodi's Play held a second (the Denon's Mute on the One) and the Plasma's input
    # sent on every start, each document with its build beside it, and the bench runs on each; and the spare Harmony One
    # built with every activity's Help, its document and run. One monitor's log holds every frame of all of them. Read by
    # `packages/bench/test/harmony-600-650-700/tuned-commands-600-665-700-runs.test.ts`,
    # `packages/bench/test/harmony-300-350/tuned-commands-300-runs.test.ts`,
    # `packages/bench/test/harmony-one/one-tuned-commands-runs.test.ts` and `one-activity-help-runs.test.ts` beside it.
    'h600_tuned_document': 'bench/documents/tuned-bench/h600-tuned.json',
    'h665_tuned_document': 'bench/documents/tuned-bench/h665-tuned.json',
    'h700_tuned_document': 'bench/documents/tuned-bench/h700-tuned.json',
    'h300_tuned_document': 'bench/documents/tuned-bench/h300-tuned.json',
    'one_spare_tuned_document': 'bench/documents/tuned-bench/one-tuned.json',
    'one_spare_help_document': 'bench/documents/help-one/one-test-help.json',
    'h600_tuned_run': 'bench/records/20261205T131128Z-ir-test-harmony-600-three-commands-tuned-and-the-plasma-s-input-sent-again.json',
    'h600_tuned_device_mode_run': 'bench/records/20261205T131645Z-ir-test-harmony-600-the-kpn-box-s-info-and-the-denon-s-held-volume-up-tuned-in-device-mode.json',
    'h665_tuned_run': 'bench/records/20261205T134803Z-ir-test-harmony-665-three-commands-tuned-and-the-plasma-s-input-sent-again.json',
    'h700_tuned_run': 'bench/records/20261205T135520Z-ir-test-harmony-700-three-commands-tuned-and-the-plasma-s-input-sent-again.json',
    'h300_tuned_run': 'bench/records/20261205T143039Z-ir-test-harmony-300-two-commands-tuned.json',
    'h300_tuned_denon_key_run': 'bench/records/20261205T143738Z-ir-test-harmony-300-the-denon-s-held-volume-up-tuned-on-its-device-key.json',
    'one_spare_tuned_run': 'bench/records/20261205T144452Z-ir-test-harmony-one-three-commands-tuned-and-the-plasma-s-input-sent-again.json',
    'one_spare_help_run': 'bench/records/20261205T145229Z-ir-test-harmony-one-help-in-an-activity.json',
    'tuned_and_help_monitor_log': 'bench/records/20261204T1218Z-ir-monitor.jsonl',
    # The bench session of the Harmony 650, 350, Touch and 700 after the tuned commands: the 650's Panasonic television
    # with Power Off pointed at its long press version, the compile as written with its committed write's journal and the
    # run; the Remote Assistant's build and the run that read its variable over USB, the reads not filed; the 650's tuned
    # setup with a lead in, counts from a key, a sequence and a screen entry and a hold, its document and run; the 350's
    # KPN Channel Down at a count of five, its document and run; the Touch's Blu-ray Power Off held two seconds and the
    # LG TV's favourites again, then the remote's own favourites put back, each document with its set, journal and the
    # files of its sync, and the three runs; and the Harmony 700's saved delay cleared, the store before and after and the
    # journal. A build a sync made is found beside its document and is not named here. Every frame is in
    # `tuned_and_help_monitor_log`. Read by `packages/bench/test/harmony-600-650-700/power-off-long-press-runs.test.ts`,
    # `assistant-variable-runs.test.ts` and `lead-in-and-counts-runs.test.ts` beside it,
    # `packages/bench/test/harmony-300-350/count-350-runs.test.ts`, `packages/bench/test/harmony-touch/touch-hold-and-favourites-runs.test.ts`,
    # `packages/config/test/families/harmony-600-650-700/assistant.test.ts` and `packages/usb/test/transport/settings.test.ts`.
    'h650_power_off_long_press_compile': 'bench/documents/chapter7-bench/h650-panasonic-power-off-long-press.bin',
    'h650_power_off_long_press_journal': 'bench/documents/chapter7-bench/h650-panasonic-power-off-long-press.bin.write-2026-12-05T174149962Z.log',
    'h650_power_off_long_press_run': 'bench/records/20261205T174841Z-ir-test-harmony-650-power-off-in-device-mode-pointed-at-the-long-press-version.json',
    'h650_assistant_offline_build': 'bench/documents/chapter7-bench/h650-assistant.offline.bin',
    'h650_assistant_variable_run': 'bench/records/20261205T175536Z-ir-test-harmony-650-the-remote-assistant-s-variable-after-turn-off-assistant.json',
    'h650_lead_in_document': 'bench/documents/chapter7-bench/h650-chapter7-tuned.json',
    'h650_lead_in_run': 'bench/records/20261205T180816Z-ir-test-harmony-650-a-lead-in-a-count-from-a-key-a-sequence-and-a-screen-entry-and-the-plasma-s-mute-held.json',
    'h350_count_document': 'bench/documents/chapter7-bench/h350-chapter7-count.json',
    'h350_count_run': 'bench/records/20261205T181233Z-ir-test-harmony-350-the-kpn-s-channel-down-sent-five-times-a-press.json',
    'touch_hold_document': 'work/chapter7-bench/touch-chapter7.json',
    'touch_hold_set': 'work/chapter7-bench/touch-chapter7.json.built-set.json',
    'touch_hold_journal': 'work/chapter7-bench/touch-chapter7.json.sync-2026-12-05T181410909Z.log',
    'touch_hold_sync_outcome': 'reads/20261205T1814Z-touch-sync-document/outcome.json',
    'touch_hold_sync_list_1': 'reads/20261205T1814Z-touch-sync-document/006-request-list-answer.txt',
    'touch_hold_sync_answers_1': 'reads/20261205T1814Z-touch-sync-document/007-answers-request.txt',
    'touch_hold_sync_favourites_user': 'reads/20261205T1814Z-touch-sync-document/010-answers-request.txt',
    'touch_hold_sync_favourites_device': 'reads/20261205T1814Z-touch-sync-document/012-answers-request.txt',
    'touch_hold_sync_favourites_service': 'reads/20261205T1814Z-touch-sync-document/014-answers-request.txt',
    'touch_hold_run': 'bench/records/20261205T181531Z-ir-test-harmony-touch-the-blu-ray-s-power-off-held-two-seconds.json',
    'touch_favourites_names_run': 'bench/records/20261205T181831Z-ir-test-harmony-touch-the-favourites-names-in-the-edit-list-and-07-tapped.json',
    'touch_favourites_back_document': 'work/chapter7-bench/touch-favourites-back.json',
    'touch_favourites_back_set': 'work/chapter7-bench/touch-favourites-back.json.built-set.json',
    'touch_favourites_back_journal': 'work/chapter7-bench/touch-favourites-back.json.sync-2026-12-05T182454727Z.log',
    'touch_favourites_back_sync_outcome': 'reads/20261205T1824Z-touch-sync-document/outcome.json',
    'touch_favourites_back_sync_list_1': 'reads/20261205T1824Z-touch-sync-document/006-request-list-answer.txt',
    'touch_favourites_back_sync_answers_1': 'reads/20261205T1824Z-touch-sync-document/007-answers-request.txt',
    'touch_favourites_back_sync_favourites_user': 'reads/20261205T1824Z-touch-sync-document/010-answers-request.txt',
    'touch_favourites_back_sync_favourites_device': 'reads/20261205T1824Z-touch-sync-document/012-answers-request.txt',
    'touch_favourites_back_sync_favourites_service': 'reads/20261205T1824Z-touch-sync-document/014-answers-request.txt',
    'touch_favourites_back_run': 'bench/records/20261205T182603Z-ir-test-harmony-touch-its-own-favourites-put-back.json',
    'h700_settings_before_clear': 'bench/records/20261205T1830Z-h700-settings-before.bin',
    'h700_settings_after_clear': 'bench/records/20261205T1830Z-h700-settings-after.bin',
    'h700_settings_clear_journal': 'bench/records/20261205T1830Z-h700-settings-journal.txt',
    # The bench session of the Harmony 600 and 700 on the screen's lights, the tilt sensor and the Remote Assistant: four
    # documents, A with the tilt sensor off and B with it on for each model, the Assistant on in all four and the 700's glow
    # time 40. Each build a sync wrote and its journals are found beside its document and are not named here; the reads
    # were taken by hand and are filed nowhere. Read by
    # `packages/bench/test/harmony-600-650-700/lights-tilt-assistant-600-700-runs.test.ts` and
    # `packages/config/test/families/harmony-600-650-700/assistant.test.ts`.
    'h600_tilt_off_document': 'bench/documents/chapter9-bench/h600-chapter9-a.json',
    'h600_tilt_on_document': 'bench/documents/chapter9-bench/h600-chapter9-b.json',
    'h700_tilt_off_document': 'bench/documents/chapter9-bench/h700-chapter9-a.json',
    'h700_tilt_on_document': 'bench/documents/chapter9-bench/h700-chapter9-b.json',
    # A dry run of a sync through each unit's adoption record, the syncs that reported the battery from a unit: the
    # Harmony 600, 650, 665 and 700 and the spare Harmony One, each journal beside the document the unit last took. Read
    # by `packages/bench/test/harmony-600-650-700/battery-runs.test.ts`.
    'h600_battery_dry_run_journal': 'bench/documents/chapter9-bench/h600-chapter9-b.json.sync-2026-12-07T115252299Z.log',
    'h700_battery_dry_run_journal': 'bench/documents/chapter9-bench/h700-chapter9-b.json.sync-2026-12-07T120459664Z.log',
    'h650_battery_dry_run_journal': 'bench/documents/chapter7-bench/h650-chapter7-tuned.json.sync-2026-12-07T121307614Z.log',
    'h665_battery_dry_run_journal': 'bench/documents/tuned-bench/h665-tuned.json.sync-2026-12-07T121638386Z.log',
    'one_spare_battery_dry_run_journal': 'bench/documents/help-one/one-test-help.json.sync-2026-12-07T121806763Z.log',
    # The bench Harmony 700 taken from 2.8 to Logitech's 2.5 and back, and its configuration written after. Read by
    # `packages/bench/test/harmony-600-650-700/install-700-runs.test.ts`.
    'h700_install_to_25_journal': 'bench/documents/h700-install-run/step1-28-to-25-journal.txt',
    'h700_install_to_28_journal': 'bench/documents/h700-install-run/step2-25-to-28-journal.txt',
    'h700_install_configuration_journal': 'bench/documents/chapter9-bench/h700-chapter9-b.json.sync-2026-12-08T141937916Z.log',
    # The reset run on the same unit after it.
    'h700_reset_journal': 'bench/documents/h700-install-run/reset-journal.txt',
    # Then the 2.8 dumped off it and a repair from safe mode through its record.
    'h700_dump_28': 'work/h700-install-run/dump-28.bin',
    # A staging region as an install found it, firmware and so kept in the lab rather than under bench/.
    'h700_install_step2_staging': 'work/h700-install-run/step2-staging-region-as-found.bin',
    'h700_repair_journal': 'bench/documents/h700-install-run/repair-journal.txt',
    # The bench Harmony 665 on 0.5: dump, install, repair and reset.
    'h665_dump_05': 'work/h665-install-run/dump-05.bin',
    # A staging region as an install found it, firmware and so kept in the lab rather than under bench/.
    'h665_install_staging': 'work/h665-install-run/staging-region-as-found.bin',
    'h665_install_journal': 'bench/documents/h665-install-run/install-journal.txt',
    'h665_repair_journal': 'bench/documents/h665-install-run/repair-journal.txt',
    'h665_reset_journal': 'bench/documents/h665-install-run/reset-journal.txt',
    # The bench Harmony 600 on 0.2, from safe mode: install, repair and reset.
    'h600_install_journal': 'bench/documents/h600-install-run/install-journal.txt',
    # A staging region as an install found it, firmware and so kept in the lab rather than under bench/.
    'h600_install_staging': 'work/h600-install-run/staging-region-as-found.bin',
    'h600_repair_journal': 'bench/documents/h600-install-run/repair-journal.txt',
    'h600_reset_journal': 'bench/documents/h600-install-run/reset-journal.txt',
    # The bench Harmony 650 taken from 0.2 to 0.4 in safe mode, and its configuration written after.
    'h650_install_04_journal': 'bench/documents/h650-install-run/install-02-to-04-journal.txt',
    'h650_install_configuration_journal': 'bench/documents/h650-install-run/configuration-journal.log',
    # Then the 0.4 dumped off it and the repair from its staged copy.
    'h650_dump_04': 'work/h650-install-run/dump-04.bin',
    # A staging region as an install found it, firmware and so kept in the lab rather than under bench/.
    'h650_install_staging': 'work/h650-install-run/staging-region-as-found.bin',
    'h650_embedded_before_04': 'work/h650-install-run/embedded-before-04.bin',
    'h650_repair_journal': 'bench/documents/h650-install-run/repair-journal.txt',
    'h650_reset_journal': 'bench/documents/h650-install-run/reset-journal.txt',
    # A learn on the Harmony 650 on 0.4 and its saved delays read before it.
    'h650_learn_04_run': 'bench/documents/h650-learn-04/20261208T191145Z-h650-learn-run.json',
    'h650_learn_04_journal': 'bench/documents/h650-learn-04/learn-journal.txt',
    'h650_settings_04_read': 'bench/documents/h650-learn-04/settings-read.txt',
    # The spare Harmony One's install over the copy it keeps, and the repair from safe mode through its record.
    'one_spare_install_journal': 'bench/documents/one-install-run/install-journal.txt',
    # A staging region as an install found it, firmware and so kept in the lab rather than under bench/.
    'one_spare_install_staging': 'work/one-install-run/staging-region-as-found.bin',
    'one_spare_repair_journal': 'bench/documents/one-install-run/repair-journal.txt',
    # Then a reset of the spare, its 3.4 and the empty document.
    'one_spare_reset_journal': 'bench/documents/one-install-run/reset-journal.txt',
    # The bench Harmony 300's empty document synced through its record.
    'h300_empty_document': 'bench/documents/h300-empty/h300-empty.json',
    'h300_empty_journal': 'bench/documents/h300-empty/h300-empty.json.sync-2026-12-08T194509703Z.log',
    'h300_safe_mode_dry_run_journal': 'bench/documents/h300-empty/h300-empty.json.sync-2026-12-08T194839441Z.log',
    # A bench session of nine tests on the Harmony 600, three documents each synced through the adoption record: A with
    # keys chosen, steps at a start and an end, a pass through device, a stated screen with subscreens, delays and a repeat
    # count stated and an activity switched off; B with a device and an activity removed, that activity on again and the
    # delays and the count back to the definitions'; C with a device made of three codes the unit learned. Each document,
    # its build read beside it, its committed journal and the dry runs read, the runs the tests read, the three learns
    # and the monitor's log of the learned device's run; the other runs' frames are in `tuned_and_help_monitor_log`. Read
    # by the `session-600-*-runs.test.ts` files in `packages/bench/test/harmony-600-650-700/`.
    'h600_session_a_document': 'bench/documents/bench-600-session/h600-session-a.json',
    'h600_session_b_document': 'bench/documents/bench-600-session/h600-session-b.json',
    'h600_session_c_document': 'bench/documents/bench-600-session/h600-session-c.json',
    'h600_session_a_dry_run_journal': 'bench/documents/bench-600-session/h600-session-a.json.sync-2026-12-07T125504531Z.log',
    'h600_session_a_journal': 'bench/documents/bench-600-session/h600-session-a.json.sync-2026-12-07T125542932Z.log',
    'h600_session_b_dry_run_journal': 'bench/documents/bench-600-session/h600-session-b.json.sync-2026-12-07T140804100Z.log',
    'h600_session_b_journal': 'bench/documents/bench-600-session/h600-session-b.json.sync-2026-12-07T140835159Z.log',
    'h600_session_b_delay_changed_journal': 'bench/documents/bench-600-session/h600-session-b.json.sync-2026-12-07T143158185Z.log',
    'h600_session_b_delay_default_journal': 'bench/documents/bench-600-session/h600-session-b.json.sync-2026-12-07T143350172Z.log',
    'h600_session_c_journal': 'bench/documents/bench-600-session/h600-session-c.json.sync-2026-12-07T143932485Z.log',
    'h600_session_keys_run': 'bench/records/20261207T131451Z-ir-test-harmony-600-keys-chosen-steps-at-a-start-and-an-end-and-a-repeat-count.json',
    'h600_session_pass_through_run': 'bench/records/20261207T131737Z-ir-test-harmony-600-a-pass-through-device-in-an-activity.json',
    'h600_session_screens_run': 'bench/records/20261207T131845Z-ir-test-harmony-600-a-device-s-screen-stated-subscreens-and-their-way-back.json',
    'h600_session_wait_stated_run': 'bench/records/20261207T132406Z-ir-test-harmony-600-a-device-s-wait-after-a-start-stated.json',
    'h600_session_wait_stated_again_run': 'bench/records/20261207T135554Z-ir-test-harmony-600-a-device-s-wait-after-a-start-stated.json',
    'h600_session_removals_run': 'bench/records/20261207T141329Z-ir-test-harmony-600-a-device-and-an-activity-removed-an-activity-switched-on-again-and-a-count-and-delays-back-to-their-defaults.json',
    'h600_session_wait_default_run': 'bench/records/20261207T142503Z-ir-test-harmony-600-a-device-s-wait-after-a-start-back-to-its-default.json',
    'h600_session_delay_fixing_run': 'bench/records/20261207T142915Z-ir-test-harmony-600-a-delay-changed-with-help-held.json',
    'h600_session_learns_run': 'bench/records/20261207T143541Z-ir-test-harmony-600-learning-three-mutes-as-learn-steps.json',
    'h600_session_learn_kpn_mute_run': 'bench/records/20261207T143600Z-h600-learn-run.json',
    'h600_session_learn_lg_mute_run': 'bench/records/20261207T143700Z-h600-learn-run.json',
    'h600_session_learn_denon_mute_run': 'bench/records/20261207T143745Z-h600-learn-run.json',
    'h600_session_learned_device_run': 'bench/records/20261207T144406Z-ir-test-harmony-600-a-device-made-of-codes-it-learned.json',
    'h600_session_learned_monitor_log': 'bench/records/20261207T1434Z-ir-monitor.jsonl',
}

_cache = {}


def _find(filename):
    """First match for `filename` anywhere under LAB, or None.

    A name holding a slash is a path from the lab's root and is not searched for, since two reads of
    one kind of file can share a bare name.
    """
    if filename in _cache:
        return _cache[filename]
    found = None
    # A name under the bench folder is a file of this repository, `bench/` at its root, and the lab is
    # not asked: the bench's records and documents a test reads are committed, checked for serials and
    # account details by value first, `packages/lab/src/index.ts` says what the folder holds.
    if filename.startswith(BENCH_FOLDER + '/'):
        held = os.path.join(_REPO, *filename.split('/'))
        found = held if os.path.isfile(held) else None
    elif '/' in filename:
        if LAB and os.path.isfile(os.path.join(LAB, filename)):
            found = os.path.join(LAB, filename)
    elif LAB and os.path.isdir(LAB):
        for root, dirs, files in os.walk(LAB):
            dirs[:] = [d for d in dirs if not d.startswith('.')]
            if filename in files:
                found = os.path.join(root, filename)
                break
    _cache[filename] = found
    return found


# Every config container in the corpus, in the order the coverage report prints them. One list,
# because the same nineteen are walked by the Python tests, by
# `packages/config/test/container/coverage.test.ts` and by `tools/facts.py`, and a corpus total is only
# comparable between them if they agree on what the corpus is.
#
# **The Harmony One sync pair is in, as two containers.** Two dumps of one remote do not count one
# unit twice: a corpus wide total measures what a reader can read and not how many remotes exist, so
# the unit is the container; and the two dumps are genuinely different files, since Logitech's own
# software wrote a config between them. The two containers found inside the arch 12 (Harmony One)
# firmware images are in too.
# Fixtures that parse as a container but must not join a corpus wide population, because the
# container they parse to is **already in it under another name**.
#
# `vendor_region_user_config` is the whole user config region of the spare Harmony One as Logitech's
# own client read it, and `gspm.parse` trims to the declared end, so it parses to a body of exactly
# 1232237 bytes: byte for byte the same container as `one_spare_before_sync`. That identity is the
# **point** of keeping the file, and it is precisely why counting it would be wrong: admitting it
# would move `parseable_containers` and `odd_body_verifying` by one config counted twice.
#
# **The embedded config beside it is excluded too.** Its counterpart is `one_safemode`, cut out of a
# firmware image and living outside `dumps/`. Their bodies are identical, all 8902 bytes, and the
# golden vectors differ only in where the container sits in its file, 0 against 8192.
#
# That makes it a duplicate for counting purposes and **evidence of its own**: one copy came out of the
# programmed Harmony One's firmware image and the other off the spare unit through Logitech's client, so
# the two agreeing confirms both that our cut was made in the right place and that the embedded config is
# the same on two units.
PARSEABLE_EXCLUDED = ('vendor_region_user_config', 'vendor_region_embedded_config',
                      'one_spare_after_first_write', 'one_spare_20260901_delay',
                      'one_spare_20260901_denon', 'one_spare_20260901_region',
                      'one_spare_written_by_us', 'one_spare_written_region',
                      'one_spare_plus_lg_region', 'one_spare_mixed_region',
                      'one_spare_plus_lg2_region', 'one_spare_denon65_region',
                      'one_spare_reverted_region', 'one_spare_lg_activity_region',
                      'one_spare_narrow_base', 'one_spare_probe_base',
                      'one_spare_retarget_base', 'one_spare_paired_base', 'one_spare_screen_base',
                      'one_spare_poweroff_base', 'one_spare_page4_base', 'one_spare_track_start',
                      'one_spare_look_base', 'one_spare_look_written',
                      'one_spare_glow_written', 'one_spare_arrows_written',
                      'one_spare_bottom_written', 'one_spare_light60_written',
                      'one_spare_noassistant_written', 'one_spare_tourfree_base', 'one_spare_tourfree_written', 'one_spare_pictures_written', 'one_spare_options_written', 'one_spare_lists_written', 'one_spare_devlistfix_written', 'one_spare_pictures2_written', 'one_spare_empty_written', 'one_spare_sync_base', 'one_spare_sync_written',
                      # The erase block of the Harmony 525. It parses,
                      # because it starts with the container `h525_config_2` already counts, byte
                      # for byte for all 51195 of it. Counting it again would inflate every corpus
                      # wide total by one configuration that does not exist, which is precisely
                      # what this list is for.
                      'h525_region_820000',
                      # The Harmony 650's configuration region, write-config.ts's compare base.
                      # Excluded for a different reason from the rest: its container is
                      # counted nowhere else, and that is the point. Whether the 650's configuration
                      # joins the corpus is a decision of its own, since every corpus wide total
                      # would move, and a compare base is not the place to take it.
                      'h650_config_region',
                      # And that region after the delay write, for the same reason.
                      'h650_delay90_region',
                      # And after the composed LG television's write.
                      'h650_lg_region',
                      # And after the write that skipped the introduction tour.
                      'h650_notour_region',
                      # And the same read before the composed activity's write, one block longer.
                      'h650_pre144_region',
                      # And after the composed activity's write.
                      'h650_post144_region',
                      # And after the screen light timer went to 20 seconds.
                      'h650_glow20_region',
                      # And after it went to 10 seconds.
                      'h650_glow10_region',
                      # And after LG kijken got its own device list.
                      'h650_devicelist_region',
                      # The Harmony 700's configuration region on 2.8, for the same reason.
                      'h700_28_config_region',
                      # The Harmony 600's region before its first write, whose container is
                      # `h600_config` exactly.
                      'h600_config_region',
                      # And after its first block was written back unchanged.
                      'h600_after_rehearsal_region',
                      # External flash of the 600 from 0x000000, whole and its first 192 KiB: the
                      # container they parse to is the safe mode one at 0x020000.
                      'h600_external_region', 'h600_after_rehearsal_low',
                      # And after the KPN box's power on delay was raised to 45 tenths.
                      'h600_kpn45_region',
                      # And after it was put back.
                      'h600_kpn15_restored_region',
                      # And after the 700's first block was written back unchanged.
                      'h700_after_rehearsal_region',
                      # And after its Denon's power on delay was raised to 90 tenths.
                      'h700_delay90_region',
                      # And after it was put back.
                      'h700_delay60_restored_region',
                      # The Harmony 650's configuration after the Panasonic television was added
                      # through MyHarmony, out of the corpus for the reason
                      # `h650_config_region` is: whether the 650 joins it is a decision of its own.
                      'h650_panasonic_config',
                      # Two compiles of account records carrying test devices that were removed
                      # straight afterwards, so no remote ever held either.
                      'h700_power_hold_compile', 'h650_power_hold_compile',
                      'h700_power_hold_compile_2', 'h650_power_hold_compile_2', 'h700_power_hold_compile_3',
                      'h700_power_hold_compile_4',
                      # The 650's region before the one byte write of a test device.
                      'h650_plasma_base',
                      # The 650's region after that one byte write.
                      'h650_seventh_base',
                      # The 650's region after the seventh device.
                      'h650_combined_base',
                      'h650_combined2_base',
                      'h650_two_devices_base',
                      'h650_full_plasma_base',
                      'h650_full_plasma2_base',
                      'h650_combined3_base',
                      'h650_kpn_gap_base',
                      'h650_denon_gap_base',
                      # The file written for the third bench run on the delay between devices.
                      'h650_denon_gap_config',
                      # The region before the clock check.
                      'h650_clock_base',
                      # The starting setup's compile as the 650 holds it, and its region.
                      'h650_start_base', 'h650_start_config', 'h650_bench_2_3_base', 'h650_bench_3_9_base',
                      'h650_options_base', 'h650_options_config', 'h650_bench_4_2_base', 'h650_sequence_config',
                      'h650_favourites_config', 'h650_favourites_base', 'h650_assistant_off_config',
                      'h650_tilt_off_config', 'h650_milestone_5_1_base', 'h650_test_config',
                      'h650_milestone_5_1_config', 'h650_test_config_clean', 'h650_steps_config', 'one_steps_config', 'h300_dvdr_config', 'h350_stepped_config', 'h350_held_input_config', 'h650_5_2_5_base',
                      'h650_6_2_13_base', 'h650_7_1_base', 'h650_7_1_stopped',
                      'h650_7_1_probe', 'h650_7_5_base', 'h650_10_5_base', 'h650_9_1_2_base', 'h650_stuck_9_1_2', 'h650_freeze_a_base', 'h650_9_1_2_fixed_base', 'h650_bright_base', 'h650_8_2_base', 'h650_8_2_6_base', 'h650_8_2_6_after', 'h650_8_2_6_control', 'h650_empty_base', 'h650_empty_blended_base', 'h650_11_2_3_base', 'h650_11_2_4_base', 'h650_11_2_4_look_base', 'h650_assistant_on', 'h650_chapter7_base', 'h700_before_empty', 'h700_empty_on', 'h700_before_setup', 'h700_six_on', 'h700_seven_on', 'h700_bright_on', 'h600_before_empty', 'h600_empty_on', 'h600_markoff_on', 'h600_grey2_on', 'h600_blended_on', 'h600_setup5_on', 'h600_setup6_on', 'h600_tuned_on', 'h600_model71_on',
                      # The Harmony 650's Panasonic compile with Power Off pointed at its long press version,
                      # `h650_panasonic_config` plus two known bytes and the write's stamp, and the Remote
                      # Assistant's build of the test setup, a build of ours.
                      'h650_power_off_long_press_compile', 'h650_assistant_offline_build',
                      # External flash of the bench Harmony 700 from 0x000000, kept for the staged
                      # application; its container at 0x020000 is byte for byte `h700_gspm`.
                      'h700_staging_region',
                      # The same range either side of a Harmony Desktop sync, byte for byte.
                      'h700_prehd_staging_region', 'h700_posthd_staging_region',
                      # The blank and the 2.8 staged region, same container.
                      'h700_after_failed_stage_region', 'h700_28_staging_region',
                      # Two contributed Harmony 650 configurations, out of the corpus for the reason
                      # `h650_config_region` is.
                      'h650_issue36_config', 'h650_issue8_config',
                      # Two harvest compiles no remote ever held, the reason above.
                      'harvest_one_two_devices', 'harvest_650_two_devices',
                      'harvest_one_families_1', 'harvest_one_families_2', 'harvest_one_families_3',
                      # The friend's Harmony One and Harmony 525, out of the corpus wide totals
                      # until joining them is decided.
                      'one_friend_asfound_config', 'one_friend_legacy_sync_config',
                      'h525_friend_asfound_config',
                      # The contributed Harmony 515, out for the same reason, and the two copies of
                      # its application image, whose safe mode container at 0x8000 parses.
                      'h515_onyiaic_asfound_config',
                      'h515_application_firmware', 'h515_contributed_application',
                      # Its configuration region, which holds the as found configuration again.
                      'h515_region', 'h515_region_2',
                      # The bench Harmony 555, out for the same reason: its configuration, the two
                      # copies of its application image, whose safe mode container at 0x8000 parses,
                      # and its configuration region, which holds the configuration again.
                      'h555_asfound_config', 'h555_application_firmware',
                      'h555_contributed_application', 'h555_region', 'h555_region_2',
                      # The bench Harmony 665, out for the same reason: its configuration, and its
                      # whole flash, which holds the configuration again and the status screen library.
                      'h665_asfound_config', 'h665_flash', 'h665_flash_2',
                      'h665_config_region', 'h665_config_region_2',
                      'h665_combined_on', 'h665_combined_on_2',
                      # The two bench Harmony 885s' configurations and regions, out of the corpus
                      # wide totals: each unit's is counted nowhere yet, and whether a bench
                      # configuration joins the corpus is a decision of its own, as for the 650's.
                      'h885_a_config', 'h885_a_config_2', 'h885_a_region', 'h885_a_region_2',
                      'h885_b_config', 'h885_b_config_2', 'h885_b_region', 'h885_b_region_2',
                      # Unit A's whole flash, holding its configuration at 0x020000, and the
                      # configuration read after the first block write, identical to h885_a_config.
                      'h885_a_flash', 'h885_a_flash_2', 'h885_a_after_block_config',
                      'h885_b_flash', 'h885_b_flash_2', 'h885_b_after_block_config',
                      'h885_b_written_1_4', 'h885_b_after_1_4_config', 'h885_b_after_1_4_region',
                      # A composition of ours onto unit A's configuration, the first catalogue device:
                      # not a configuration any remote was compiled to, so counted in no total.
                      'h885_composed_2_1', 'h885_b_written_2_1', 'h885_b_after_2_1_config',
                      'h885_b_after_2_1_region', 'h885_composed_2_3',
                      'h885_b_written_2_3', 'h885_b_after_2_3_config',
                      # The first bench Harmony 785's configuration and its whole flash, counted nowhere.
                      'h785_a_config', 'h785_a_flash', 'h785_a_flash_2',
                      'h785_b_config', 'h785_b_flash', 'h785_b_flash_2',
                      # The bench Harmony 880's configuration and its whole flash, counted nowhere.
                      'h880_asfound_config', 'h880_flash', 'h880_flash_2')

CONTAINERS = (
    'h700_config', 'h700_config_2', 'h600_config', 'h525_config', 'h525_config_2', 'one_config',
    'one_config_unprogrammed', 'arch8_config_a', 'arch8_config_b', 'arch8_config_c',
    'arch8_config_d', 'h600_safemode_gspm', 'h700_gspm', 'h650_safemode_gspm',
    # In the corpus deliberately, and it is the one member that breaks two corpus wide habits:
    # its font sets start at code 32 and declare four different counts. Excluding it would leave
    # the corpus agreeing with itself, which is exactly the condition that hides a font set's first
    # glyph code.
    'h525_safemode_ahcm',
    # Two states of one Harmony One, either side of a sync through Logitech's service.
    'one_spare_before_sync', 'one_spare_after_sync',
    # The two containers inside the arch 12 (Harmony One) 3.4 image: the safe mode container at flash
    # 0x002000, and the config region.
    'one_safemode', 'one34_region2',
)

# Every **user** config: what a remote was actually programmed with, so no safe mode container and
# nothing from arch 10 (Harmony 890), where every reader is gated because the slot mapping is not
# established. Like `CONTAINERS` this includes the two Harmony One sync-pair dumps, because
# a claim of the form "this holds in every config" is about configs and not about units, and it is
# not a corpus wide total that double counting could distort.
#
# **One list, so that test classes do not each carry their own literal.** A population nobody
# compares is a population that drifts, which `TheCorpusWidePopulationsAgree` says of the container
# lists and of this one against its TypeScript mirror.
USER_CONFIGS = (
    'h700_config', 'h700_config_2', 'h600_config', 'h525_config', 'h525_config_2', 'one_config',
    'one_config_unprogrammed', 'one_spare_before_sync', 'one_spare_after_sync',
    'arch8_config_a', 'arch8_config_b', 'arch8_config_c', 'arch8_config_d',
    'arch8_config_880', 'arch8_config_885',
)

# Every container a per container claim is made over. It differs from `CONTAINERS` by exactly two
# names: the arch 8 (Harmony 880 and 885) configs are
# containers and are outside the corpus wide totals, because adding them there moves every coverage
# figure and that is its own step with its own reading to check.
#
# **The two languages have to agree about what the corpus is**, which is what
# `TheCorpusWidePopulationsAgree` checks, one boundary further out: each side's own totals stay self
# consistent, so no other test would see a difference. `CONTAINERS` is the nineteen the TypeScript
# lists hold and the check is an equality rather than a containment.
#
# What stays out of both, and why, so that "every container" is a statement and not a shrug. Arch 10
# (Harmony 890): every reader is gated, because the slot mapping is not established. The calibration
# pair: they are synthetic and deliberately outside every corpus wide figure. Firmware images:
# `gspm.parse` is permissive enough to accept several of them, which is why this is a list rather than
# a filter.
ALL_CONTAINERS = CONTAINERS + ('arch8_config_880', 'arch8_config_885')

# The one container whose fonts do not follow the generator's conventions. Named here rather than
# spelled out in each test, so a claim that has to exclude it says why.
ASCII_FONTS = 'h525_safemode_ahcm'


#: Where the captured replies from Logitech's live service sit, relative to the lab root.
#:
#: **Addressed by path and not through `IMAGES`**, unlike everything else here, and for a measured
#: reason: `_find` walks the lab for a bare filename and takes the first hit, and four of these
#: filenames exist four times over, once per account the measurement used. Those captures are from
#: different accounts and say different things, so the first hit is the wrong answer three times in
#: four and the walk order is the file system's business rather than ours. One directory, named.
SERVICE_RESPONSES = ('work', 'myharmony', 'responses')

#: The second account's captures, which sit in their own directory rather than in the one above.
#:
#: The probe derives the directory from the account selector precisely so one account's replies
#: cannot be written over another's, so a reply from the second account is reached by naming the
#: account and not by hoping a suffixed filename was used.
SERVICE_RESPONSES_ACCOUNT2 = ('work', 'myharmony', 'responses-account2')

#: Which directory each account selector's replies land in, so a caller says `account=2` rather
#: than knowing the layout.
SERVICE_RESPONSE_DIRS = {1: SERVICE_RESPONSES, 2: SERVICE_RESPONSES_ACCOUNT2}

#: The service's per model answers, one product capability call per bench model asked through one
#: account entry of each, filed as `harmony-<model>-<Operation>.json`. A directory of its own for the
#: reason the two above have one: the model is in the filename and nowhere else, so the file is reached
#: by naming the model and the operation, never by a walk. `tests/logitech/test_product_capabilities.py` reads it.
SERVICE_RESPONSES_PER_MODEL = ('work', 'myharmony', 'responses-per-model')

#: Logitech's own per skin protocol templates, inside the mirrored desktop client.
#:
#: **Addressed by path for the same measured reason as the replies above**, and more sharply:
#: `identifyremote.xml` exists in fourteen of the twenty three skin directories and says something
#: different in each, so a bare filename walk returns whichever the file system offers first. The
#: build identifier in the middle of the path moves when Logitech publishes, so it is discovered
#: rather than named.
CLIENT_TEMPLATES = ('software', 'desktop-webapp', 'mirror')
_TEMPLATE_TAIL = ('opt', 'desktop-app-scripts', 'libs', 'ds', 'templates')


def template_path(skin, name):
    """Absolute path to one protocol template, or None when the lab has not got it.

    `skin` is the number Logitech's directory name carries, so 54 for a Harmony One and 99 for a
    Harmony Touch. The build directory between the mirror root and `opt` is globbed, because it is
    a publication identifier and pinning it would break on the next mirror.
    """
    if not LAB:
        return None
    root = os.path.join(LAB, *CLIENT_TEMPLATES)
    if not os.path.isdir(root):
        return None
    for build in sorted(os.listdir(root)):
        for version in sorted(glob.glob(os.path.join(root, build, '*', '*'))):
            p = os.path.join(version, *_TEMPLATE_TAIL, 'SKIN%d' % skin, name)
            if os.path.isfile(p):
                return p
    return None


def template(skin, name):
    """One protocol template as text, or raise SkipTest when the lab has not got it."""
    p = template_path(skin, name)
    if not p:
        raise unittest.SkipTest(
            'no SKIN%d/%s in the mirrored client (searched: %s)'
            % (skin, name, LAB or 'nothing, HARMONY_LAB unset'))
    with open(p, encoding='utf-8-sig') as fh:
        return fh.read()


def template_skins():
    """Every skin directory the mirrored client carries, as integers, or an empty tuple."""
    p = template_path(54, 'identifyremote.xml')
    if not p:
        return ()
    base = os.path.dirname(os.path.dirname(p))
    return tuple(sorted(int(d[4:]) for d in os.listdir(base)
                        if d.startswith('SKIN') and d[4:].isdigit()))


def template_names(skin):
    """Every template file name for one skin, or an empty tuple when the lab has not got it."""
    p = template_path(54, 'identifyremote.xml')
    if not p:
        return ()
    base = os.path.join(os.path.dirname(os.path.dirname(p)), 'SKIN%d' % skin)
    if not os.path.isdir(base):
        return ()
    return tuple(sorted(f for f in os.listdir(base) if f.endswith('.xml')))


def require_templates(*pairs):
    """Skip up front unless every (skin, name) pair is present, mirroring `require`."""
    missing = ['SKIN%d/%s' % pair for pair in pairs if not template_path(*pair)]
    if missing:
        raise unittest.SkipTest('the mirrored client is missing %s' % ', '.join(missing))


# The firmware images archive.org holds come from a folder a run is given, FIRMWARE_PATH, or from the
# cache `make firmware` fills outside the tracked tree, both flat, each image as `<name>.bin`. The record is
# the JSON file `packages/lab/src/firmwarearchive.ts` reads too, so both suites hold a copy to the same
# SHA-256 and cannot drift apart.
_FIRMWARE_ARCHIVE_RECORD = os.path.join(_HERE, '..', 'packages', 'lab', 'firmware-archive.json')
FIRMWARE_STEP = 'FIRMWARE_PATH names a folder holding it, or `make firmware` fetches it from archive.org'

with open(_FIRMWARE_ARCHIVE_RECORD, encoding='utf-8') as _record:
    FIRMWARE_ARCHIVE_IMAGES = {entry['image']: entry for entry in json.load(_record)['images']}


def firmware_cache():
    """The cache `make firmware` fills: FIRMWARE_CACHE_PATH, else the workspace's node_modules."""
    return os.environ.get('FIRMWARE_CACHE_PATH') or os.path.normpath(
        os.path.join(_HERE, '..', 'node_modules', '.cache', 'freeharmony-sdk', 'firmware'))


def _cached_image(name, folder=None):
    """A folder's copy of a firmware image, the cache's where none is named, only when its SHA-256 is
    the recorded one, else None.

    Hashed on every look rather than trusted once written, so a copy changed afterwards, however it
    changed, is never read; a file under 80 KiB costs nothing to hash.
    """
    entry = FIRMWARE_ARCHIVE_IMAGES.get(name)
    if entry is None:
        return None
    p = os.path.join(folder or firmware_cache(), name + '.bin')
    if not os.path.isfile(p):
        return None
    with open(p, 'rb') as fh:
        return p if hashlib.sha256(fh.read()).hexdigest() == entry['sha256'] else None


def _fetch_hint(names):
    """What a skip adds for images the fetch step can supply, so the reader knows which step that is."""
    fetchable = [n for n in names if n in FIRMWARE_ARCHIVE_IMAGES]
    if not fetchable:
        return ''
    return '; for %s, %s' % (', '.join(fetchable), FIRMWARE_STEP)


def path(name):
    """Absolute path to a named image, or None when it is not available.

    A firmware image archive.org holds comes from the folder a run is given, FIRMWARE_PATH, first
    and the cache last, each copy verified; the walk of the lab between them is the lookup every other
    name still has.
    """
    given = os.environ.get('FIRMWARE_PATH')
    return (given and _cached_image(name, given)) or _find(IMAGES[name]) or _cached_image(name)


def response_path(filename, account=1):
    """Absolute path to a captured service reply, or None when the lab has not got it."""
    if not LAB:
        return None
    p = os.path.join(LAB, *SERVICE_RESPONSE_DIRS[account], filename)
    return p if os.path.isfile(p) else None


def response(filename, account=1):
    """One captured service reply, parsed, or raise SkipTest when the lab has not got it.

    The replies carry a byte order mark, which `json.loads` refuses by name, so the encoding is
    stated here once rather than in every caller.
    """
    p = response_path(filename, account)
    if not p:
        raise unittest.SkipTest(
            'no %s captured for account %d; set HARMONY_LAB (searched: %s)'
            % (filename, account, LAB or 'nothing, HARMONY_LAB unset'))
    with open(p, encoding='utf-8-sig') as fh:
        return json.load(fh)


def model_response_path(model, operation):
    """Absolute path to one per model service answer, or None when the lab has not got it.

    `model` is the name the file carries, `one`, `600`, `650`, `700`, `300` or `350`, and `operation`
    the service operation, `GetProductCapabilities2` say.
    """
    if not LAB:
        return None
    p = os.path.join(LAB, *SERVICE_RESPONSES_PER_MODEL, 'harmony-%s-%s.json' % (model, operation))
    return p if os.path.isfile(p) else None


def model_response(model, operation):
    """One per model service answer, parsed, or raise SkipTest when the lab has not got it.

    The same byte order mark tolerance as `response`, since these were filed by the same probe.
    """
    p = model_response_path(model, operation)
    if not p:
        raise unittest.SkipTest(
            'no %s answer for the Harmony %s; set HARMONY_LAB (searched: %s)'
            % (operation, model, LAB or 'nothing, HARMONY_LAB unset'))
    with open(p, encoding='utf-8-sig') as fh:
        return json.load(fh)


def require_model_responses(operation, *models):
    """Skip the whole test unless every named model's answer is present, per `require`'s argument."""
    missing = [m for m in models if not model_response_path(m, operation)]
    if missing:
        raise unittest.SkipTest(
            'no %s answer for %s; set HARMONY_LAB (searched: %s)'
            % (operation, ', '.join(missing), LAB or 'nothing, HARMONY_LAB unset'))


def require_responses(*filenames, account=1):
    """Skip the whole test unless every named reply is present, per `require`'s own argument."""
    missing = [f for f in filenames if not response_path(f, account)]
    if missing:
        raise unittest.SkipTest(
            'no %s captured for account %d; set HARMONY_LAB (searched: %s)'
            % (', '.join(missing), account, LAB or 'nothing, HARMONY_LAB unset'))


def load(name):
    """Bytes of a named image, or raise SkipTest when it is not available."""
    p = path(name)
    if not p:
        raise unittest.SkipTest(
            'no %s found; set HARMONY_LAB (searched: %s)%s'
            % (IMAGES[name], LAB or 'nothing, HARMONY_LAB unset', _fetch_hint([name])))
    with open(p, 'rb') as fh:
        return fh.read()


def require(*names):
    """Skip the whole test unless every named image is present.

    Call this before a loop that ends in a corpus wide assertion. `load` raises SkipTest, but
    **inside `subTest` unittest skips only that subtest and carries on**, so a loop of subTests
    finishes having loaded nothing and the total afterwards is asserted against zero. That is not
    a clean skip, it is a failure, and it made nine tests fail in a checkout with no lab while the
    documents promised otherwise.

    Also the right call when a test hands a path to something that opens it itself, since `path`
    answers None rather than skipping.
    """
    absent = [name for name in names if not path(name)]
    if absent:
        raise unittest.SkipTest(
            'no %s found; set HARMONY_LAB (searched: %s)%s'
            % (', '.join(IMAGES[name] for name in absent), LAB or 'nothing, HARMONY_LAB unset',
               _fetch_hint(absent)))
