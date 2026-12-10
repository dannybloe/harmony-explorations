# Harmony 665: the bench unit

What this project has done to its Harmony 665, in order. What the model is and how it behaves is the
reference's, [the model's folder](../../reference/remotes/harmony-665/README.md) and
[the architecture of the Harmony 600, 650 and 700](../../reference/architectures/harmony-600-650-700/README.md);
this file is our unit only.

## The unit

A Harmony 665, our own remote and not a second hand one, the first of that model on the bench. It is a permitted
write target since decision 56; one block of its own configuration was written back unchanged, then configurations of
ours written whole, its own configuration as found put back, and since then learned codes and tuned commands synced through
its record, below. **It holds the tuned test setup now, and its adoption record is the one the last sync returned**, the
last section. Its application 0.5 is read, below, and its cache
drop and restart are the builds' already written on, so the configuration writer names the Harmony 665 on 0.5 and the
unit as `h665`, and the block rehearsal names it too, both comparing against its configuration region read, below.
Its identity record is `h665` in the lab's `units/`, and the two GUIDs live only in `units/h665.txt`.

## Prediction, written before the first read

In its own file, [the 665's predictions](../../docs/predictions/harmony-665.md), committed before anything opened the
remote, with the outcomes beside them. Enumeration had already shown product id `0xC122`, the platform's,
`bcdDevice` `0x1075` and the product string `Harmony Remote 0-0.5.0`, so skin 75 and an application 0.5.

## Listed by the libraries

The unit was found on the cable by the libraries' own listing, `listHarmony`, which opens nothing and sends nothing,
each time a sync or the adoption below began, rather than in a listing run of its own. Before the predictions it had enumerated with product id `0xC122`, the Harmony 600's, 650's and 700's too, and release word
`0x1075`. On 26 November 2026 `adopt-remote.ts` listed it, read skin 75 out of that word with `skinId` and asked the
answer about that skin whether it is adopted before anything was opened, and the record it kept names a Harmony 665,
skin 75. Each `write-config.ts` run then listed it again, and the sync's first step, identify, compared the skin out of
the release word with the document's, a Harmony 665, skin 75, before the remote was opened; every journal of those
runs, beside the documents in the lab's `work/h665-sync/` and `work/adoption-665/`, passes that step. Only skin 75 is
a Harmony 665, so the listing named it. `packages/remote/test/write/sync-adopted.test.ts` walks the same values.

## The first session, 25 November 2026

Read only throughout: enumeration, `GET_VERSION`, the identity block and `READ_FLASH`.

    node packages/usb/bin/read-identity.ts --product 0xc122 --record h665
    node packages/remote/bin/read-config.ts --label h665-asfound --product 0xc122
    node packages/remote/bin/read-region.ts --label h665-flash --address 0x0 --count 0x200000 --anywhere --product 0xc122
    node packages/remote/bin/read-region.ts --label h665-flash-2 --address 0x0 --count 0x200000 --anywhere --product 0xc122

| what | outcome |
|---|---|
| the version block | `05 14 1C 15 E0 4B 0C 05 00 00 05 05`: firmware 0.5, **hardware 1.4** (not predicted; the bench 600 reports 1.1 and the 650 1.2), flash `15:1C` as on the other three models, architecture 14 in the application, skin 75, platform `0x0C`, and fields 7, 10 and 11 repeating the firmware as on the 600. Every predicted field held |
| the identity block | a per unit value, recorded in the lab as `units/h665.txt` |
| a configuration read | 958031 bytes in one pass with no window retried, filed as `20261125T1536Z-h665-asfound-config.bin` in the lab's `reads/`. Every container check passes; format 1.4, twenty pointers, architecture 14 and version word `0x0D4B`, skin 75, in base slot 1, built 2021-02-24 by its own stamp |
| the whole external flash | `0x000000` to `0x200000`, read twice, 2097152 bytes each, the two identical and neither retrying a window. The configuration sits at `0x030000` byte for byte and everything after it is erased, so no earlier configuration lies behind it |
| below `0x020000` | erased but for 66 bytes: the first 48 bytes are a copy of the identity block's first 48, as on the bench 650, and the other 19 sit between `0x180` and `0x337`, at the places the 650's sit but for its two at `0x2C0` and `0x2C2`. No stored application, unlike the 600, and no staged image, unlike the 700 |
| `0x020000` | the status screen library, 7115 bytes, with the section table of the 600's and the 650's byte for byte; it states skin 75, its own, where theirs state 71 and 72, and was built 2017-02-02 where theirs were built 2009-09-19. It differs from the 650's in 55 bytes and from the 600's in 90 |

**What nobody predicted**: the application is 0.5, a build of the platform no image in the lab is of, where
Logitech's service names 0.2 for skin 75. The status screen library's stamp is the only date the reads carry
for it.

**The reads as filed.** The configuration is copied to `dumps/danny/harmony-665-asfound/` with a META.md and
registered as `h665_asfound_config`; the two whole flash reads as `h665_flash` and `h665_flash_2`. All three are
outside the corpus wide totals, as the 555's are. **The two flash reads carry the unit's identity** in their
first 48 bytes, so nothing reads them out. `tests/harmony_600_650_700/test_harmony_665.py` pins what they show.

**Not read in this session.** The processor's own flash, which holds the application, the safe mode image, the
bootloader and the settings store, read in the next section; no key has been pressed for a scan code.

**The face**, by a person comparing the two: the Harmony 700's apart from the logo. So the drawing,
`packages/silhouettes/src/models/h665.ts`, takes the 700's by reference with only the printed model number changed,
and carries the 600's scan codes as the 700's does. `PROFILES` in `packages/remote/src/read.ts` labelled product id
`0xC122` "Harmony 600 or 700", which the read scripts printed for this remote too; it names all four models of the
product id since.

## The processor's own flash, read the same day

Read only, after the first session: both 64 KiB pages the internal read window reaches, twice each, through
`read-region.ts` at `0xFE0000` and `0xFF0000`, filed in the lab's `reads/` as `20261125T1624Z-h665-internal-fe-1`
and `-2`, `ff-1` and `-2`, and registered as `h665_internal_fe`, `h665_internal_fe_2`, `h665_internal_ff` and
`h665_internal_ff_2`. The two reads of each page are identical, and each holds all 65536 bytes.

| what | outcome |
|---|---|
| the application | cut from program `0x9000` at the length its header states, as the 600's was: 75968 bytes, 0.5, entry `0x1B85E`, its own checksum verifying, the descriptor inside it stating `0x1075` and `Harmony Remote 0-0.5.0`. Filed as `firmware/derived/665-0.5-code-base0x9000.bin` and registered as `h665_code`; its SHA-256 is in `docs/checksums.md` |
| the safe mode image | 0.5 too, 26688 bytes at `0xFE` `+0x1000`, its checksum verifying |
| page `0xFF` | the identity block at `+0xF400`, the lab's record, compared without printing; the settings store at `+0xEC00` with seven records, setting `0x80` three times and `0x20` to `0x23` once each, its second block erased; those four are the first slot of the 0.5 build's inter device table, a saved inter device delay of 5 tenths for one device, `packages/usb/test/transport/settings.test.ts` |
| the 19 bytes past the identity copy in external flash | each equal to the byte at the same distance past the identity block in page `0xFF`; the page holds three more there, at `+0xF6C0`, `+0xF6C2` and `+0xF6C3`, that the external copy leaves erased |

**What a write needs, read in the image**: the cache drop is 2.8's at 2.8's address, setting the 0.4 package's
reload flag as well; the restart is 2.5's and 2.8's; the update status byte's handler is theirs; and the section
seeker is never called for raw slot 0 or 1. So the record list names 0.5 for skin 75 and the status byte list names
0.5, and the configuration writer's list of models names the Harmony 665 on 0.5. The reference holds the facts, `reference/remotes/harmony-665/firmware.md`; the tests that hold the image
are `tests/harmony_600_650_700/test_harmony_665.py`, `test_harmony_700_cache_drop.py`,
`test_harmony_700_status_byte.py`, `test_arch14_write_target.py` and `tests/firmware/test_base_slot_0_unread.py`.

**0.5 is closest to the Harmony 650's 0.4 package**, about 97 in 100 instructions alike by shape, and its settings
store routines are the Harmony 700's 2.8's.

## On the configuration writer's lists, nothing written

With the 0.5 build read, the Harmony 665 joined the writer's list of models on 0.5, `CONFIG_WRITE_MODELS`, and the
bench unit its list of units as `h665`, `CONFIG_WRITE_UNITS`; `write-config.ts` and `rehearse-block.ts` name the
unit as well, and both check the identity block read off the remote against `units/h665.txt` before anything is
erased. It is not among the models written through an adoption record, decision 47, since no whole write has been
shown on a 665. A sync of a 665's document is built from then on, since the sync takes its models from the same
list.

Both scripts compare against a region read from the configuration's base, `0x030000`; the whole flash reads start
at `0x000000` and are not one.

## Its configuration region read, and the first block written back unchanged

The configuration region was read twice to the top of the part, as the 600's was:

    node packages/remote/bin/read-region.ts --label h665-config-region --address 0x30000 --count 0x1d0000 --product 0xc122

and again as `h665-config-region-2`. The two reads were identical, and both equal to `h665_flash` from `0x030000`, so
nothing on the unit changed between the sessions. They are `h665_config_region` and `h665_config_region_2`, and
the first is the unit's compare base in both scripts.

Then the order every unit has taken, the first write to a Harmony 665:

    node packages/usb/bin/rehearse-block.ts --dump h665_config_region --block 0x030000
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/usb/bin/rehearse-block.ts --dump h665_config_region --block 0x030000 --commit

| step | outcome |
|---|---|
| identity | the identity block matched the record `h665` |
| the block before | `0x030000` to `0x040000` equal to the compare base byte for byte, so the write changes nothing |
| neighbours | `0x020000` and `0x040000` read as a baseline, and equal again after the erase: the erase stayed inside its block |
| erase | the block read back as all ones |
| write | 21 transfers, 3150 bytes each and 2536 for the last, 1084 reports |
| read back | byte for byte identical to the compare base |

No cache drop and no restart are sent by the rehearsal. The journal is the lab's
`reads/20261125-h665-first-block-write.log`. A whole configuration through `write-config.ts` is next.

## The test setup written and heard, 26 November 2026

The first configuration of ours on a Harmony 665: the Harmony 650's test setup with only the model changed, the
repository's reference `h665-test`, seven devices and five activities built from nothing with our record inside. It
went through `syncDocument`, the function an application calls, from the lab's `work/h665-sync/`:

    node packages/remote/bin/write-config.ts --document ../lab/work/h665-sync/h665-test.json --dump h665_config_region
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --document ../lab/work/h665-sync/h665-test.json --dump h665_config_region --commit

| step | outcome |
|---|---|
| identity | matched the record `h665` |
| the build | 852179 bytes, its trailer checksum recomputing; 14 blocks differing from the compare base |
| backup check | every one of the 14 blocks read off the remote first and equal to `h665_config_region`, so what the erase destroyed was known |
| the write | the cache drop sent before the first erase, then 14 blocks erased, written and read back, each erase inside its own block; the whole configuration read back byte for byte identical to the build |
| the restart | sent, the first cache drop and restart a 665 received; the remote left the bus and came back on its own |
| on the remote | the test setup's activities there, by the word of the person at the bench |

The journals of the dry run and the write are beside the document in the lab, and so is the file written,
`h665-test.json.built.bin`. **It is the reference's build**: `h665-test` built from the document as the toolkit opens it,
as the sync built it, and stamped as the write stamped it, `2026-11-26T07:26:12`, is that file byte for byte,
`packages/config/test/recipe/references.test.ts`. Built from the file as read, without the toolkit opening it, the
record of the document differs and with it the trailer, in 63 bytes.

**Heard on the infrared monitor**, `packages/bench/irtests/done/665-test-setup.json`, the run filed as the lab's
`reads/20261126T071421Z-ir-test-harmony-665-the-test-setup.json`: ten steps from everything off, four of the five
activities started, TV kijken, Muziek and Film kijken by their activity keys and Plasma kijken from the third page of
the activity menu, the last three each switched to from the one before, volume and channels in TV kijken and on the Denon's device page,
the Radio sequence and All Off. This said every activity started; Kodi kijken, the one holding the pass through Switch,
was not. **Every
code the test listed was heard, from the device it names**, and nothing else was sent. The monitor's verdicts are
17 of 26, and the nine others are the test's and the monitor's, not the remote's:

* **Five codes the monitor cannot name.** The Denon's power on (number 2278) and off (2178), heard where the test
  expected them in TV kijken, Muziek, Film kijken and Plasma kijken; the monitor knows both as the Denon's but holds no
  command name for either. And the Sony's three frames of one code in Muziek (number 966), which it guesses as
  Function and names no further.
* **Four expectations written in another order than the remote sends.** TV kijken sent the Denon's CBL/SAT before
  the LG's HDMI 1; Film kijken sent the Plasma's HDMI 2 and the Denon's Media Player before the Sony's power;
  Plasma kijken sent the Plasma's HDMI 1 first, then the Denon's and Kodi's power. The test's order was taken from the
  predictions for the Harmony 700 and 650 and was not checked against the built file.

The Radio sequence's second code came 2.23 s after the first, for a pause of 20 tenths.

## Adopted and written through its record, 26 November 2026

The fourth unit of the platform written through the adoption door of decision 47, after the Harmony 650, 600 and 700,
on 0.5. Before it the Harmony 665 joined the door's models, `ADOPTABLE_MODELS` and `ADOPTED_CONFIG_WRITE_MODELS`, on
the whole write above.

    node packages/remote/bin/adopt-remote.ts --unit h665
    node packages/remote/bin/write-config.ts --document ../lab/work/adoption-665/h665-test.json --adopted h665
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --document ../lab/work/adoption-665/h665-test.json --adopted h665 --commit

| step | outcome |
|---|---|
| adoption | the identity matched `units/h665.txt`; the whole configuration region read twice and identical, the record kept in the lab as `adopted/h665.json` |
| the document | the test setup again, the repository's reference `h665-test` copied into the lab's `work/adoption-665/` |
| dry run | 852179 bytes built with our record in it; 6 bytes differing from the record's copy, in 2 blocks, `0x030000` and `0x060000`, the build's moment and our record; every block compared with the record's copy first and matching |
| the committed sync | both blocks erased, written and read back, each erase inside its own block; the whole configuration read back byte for byte; the cache drop and the restart sent; the record returned by the sync kept in place of the first, the first beside it as `.before` |

## The empty configuration, 26 November 2026

The repository's reference `h665-empty`, the empty Harmony 650 with the 665's own skin and our record, no device and no
activity, synced through the adoption record from the lab's `work/adoption-665/`:

    node packages/remote/bin/write-config.ts --document ../lab/work/adoption-665/h665-empty.json --adopted h665
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --document ../lab/work/adoption-665/h665-empty.json --adopted h665 --commit

The first dry run got no answer to the version request with the remote enumerated; a key pressed on the remote cleared
it, and the second ran whole.

| step | outcome |
|---|---|
| dry run | 380222 bytes built; 6 blocks differing from the record's copy, `0x030000` to `0x080000`, each compared with it first and matching |
| the committed sync | the 6 blocks erased, written and read back, each erase inside its own block; the whole configuration read back byte for byte; the cache drop and the restart sent; the record moved on |
| on the remote | off the cable, no activity and no device in its lists, by the word of the person at the bench |

## The combined bench document, 26 November 2026

One document for three abilities, written through the adoption record from the lab's `work/adoption-665/`: the
repository's reference `h665-test` with Film kijken keeping the Denon on for its volume and stating no input for it,
and the KPN box's device screen stated as eight entries on two pages, Guide labelled Gids, Info, Menu and Exit, then
Record, Stop, Play and Pause. The Switch keeps the device mode the catalogue gives it.

    node packages/remote/bin/write-config.ts --document ../lab/work/adoption-665/h665-combined.json --adopted h665
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --document ../lab/work/adoption-665/h665-combined.json --adopted h665 --commit

| step | outcome |
|---|---|
| dry run | 852209 bytes built; 14 blocks differing from the record's copy, `0x030000` to `0x100000`, each compared with it first and matching |
| the committed sync | the 14 blocks erased, written and read back, each erase inside its own block; the whole configuration read back byte for byte; the cache drop and the restart sent; the record moved on |

**Heard on the infrared monitor**, `packages/bench/irtests/done/665-combined.json`, the run filed as the lab's
`reads/20261126T100049Z-ir-test-harmony-665-an-input-left-alone-a-stated-device-screen-and-a-whole-device-mode.json`,
from everything off after the restart. 31 of 32 verdicts held, and every code heard came from the device the test
names:

* **An input left alone.** Watch TV set the Denon's CBL/SAT; Watch a Movie then sent the Plasma's power on, Kodi's
  power, the LG's power off and the Plasma's HDMI 2, and **nothing to the Denon**, which stayed on with its input as
  TV kijken left it. Volume Up in Film kijken went to the Denon.
* **A stated device screen.** From Devices, the KPN box's two pages sent Guide, Info, Menu and Exit, then Record,
  Stop, Play and Pause, the eight in the order pressed, each from the corner the document put it in.
* **A whole device mode.** The Switch's two pages sent Power On, Power Off, Input1 and Input2, then Input3, Input
  Next and Input Prev; its keys 1, 2 and 3 sent Input1, Input2 and Input3; Volume Up, Channel Up, Play, OK and Menu,
  bound to nothing on the Switch, sent nothing.
* **All Off** sent the Plasma's power off, the Denon's power off, the KPN box's power and Kodi's power.

**The one failed verdict is the test's order**, not the remote's: the test expected the Plasma's HDMI 2 before the
LG's power off, and the remote sent the LG's power off at 31.1 s and the Plasma's HDMI 2 at 35.1 s. The Plasma waits
out its power on delay before its input, and the remote switches the other devices off meanwhile. The test file was
corrected after the run and says so in its description.

**The configuration region read twice under it**, after the run, from `0x030000` to the top of the part:

    node packages/remote/bin/read-region.ts --label h665-combined-on --address 0x30000 --count 0x1d0000 --product 0xc122

and again as `h665-combined-on-2`, then renamed in the lab's `reads/` to names without the read's stamp, the names
they were registered under before the read, `h665_combined_on` and `h665_combined_on_2`. The two are identical; they begin with the built file of the sync,
`h665-combined.json.built.bin`, byte for byte, and past its end they hold what `h665_config_region` holds there. The
first is the compare base for putting the unit's own configuration back, below. Both have golden vectors.

## The keypad pressed, 26 November 2026

Read only. Every one of the 54 buttons pressed in turn while the host watched the keypad's column port, the way the
600's census was taken, since a remote on its cable runs no keypad handler and so gives up a key's column and not its
scan code:

    node packages/usb/bin/watch-columns.ts --product 0xc122

The log is the lab's `reads/20261126T1112Z-h665-watch-columns.log`, ended with Ctrl-C and so with no closing line.
It holds 59 presses for the 54 buttons, in the order of the 600's census: Menu once as a check first, the four colour
keys left out in their place and pressed at the end, and the two page keys pressed again at the end after one of
their presses in place read two columns at once. **Every button reported the column it has on the 600**, 14, 14, 13
and 13 across the four columns; that is the census of the 54 scan codes, 1 to 54, that Logitech's compile read off
the same unit binds; and each of the 41 codes the 665's drawing carries, the 600's, sits in the column its key
reported here. `tests/harmony_600_650_700/test_keypad.py` holds the table and all three. A column is a quarter of a
code, so the 13 keys the drawing leaves without a code stay without one.

Before it, `watch-keys.ts --address 0x396,0x398` watched two variables of the 0.5 build that might hold a pressed
key, its log `reads/20261126T1105Z-h665-watch-keys.log`: both rested, 0 and 6, and stayed there when Menu was pressed.
That is what a remote on the cable gives, since it runs no keypad handler there, so the run says nothing about whether
either address holds a pressed key, and neither is written anywhere as the 665's. An earlier run of the column watcher,
`reads/20261126T1110Z-h665-watch-columns.log`, stopped before any press, because it read data memory before the
version that says which byte of the reply carries the value; the script reads the version first since.

## Its own configuration put back, 26 November 2026

The unit's configuration as found, `h665_asfound_config` byte for byte, copied to the lab's
`work/adoption-665/h665-asfound-restore.bin`, written back over the combined bench document with its own stamp and
against the region read under that document, not through the adoption record:

    node packages/remote/bin/write-config.ts --config ../lab/work/adoption-665/h665-asfound-restore.bin --as-is --dump h665_combined_on
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --config ../lab/work/adoption-665/h665-asfound-restore.bin --as-is --dump h665_combined_on --commit

| step | outcome |
|---|---|
| the file | 958031 bytes, its trailer checksum recomputing |
| dry run | 14 blocks differing from `h665_combined_on`, `0x030000` to `0x100000`, each read off the remote first and equal to it |
| the committed write | the cache drop, then the 14 blocks erased, written and read back, each erase inside its own block; the whole configuration read back byte for byte identical to the file; the restart sent |
| on the remote | the original setup back, by the word of the person at the bench |

The journals are beside the file, the dry run's and the commit's. **The whole region is the one found**: the file
written over `h665_combined_on`, with the region past the file's end left as it was, is `h665_config_region` byte for
byte, so everything from `0x030000` to the top of the part is what it was before the first write to the unit.

**The adoption record no longer matches the remote.** The lab's `adopted/h665.json` was moved on by the combined
sync and states that document's region, `h665_combined_on` byte for byte, and this write went around it: its copy
differs from what the remote holds in the 14 blocks this write changed. The unit was adopted again, `adopt-remote.ts --unit h665 --force`, before the
next write through the door, in the section after the next.

## The activity keys a person chose, 26 November 2026

The repository's reference `h665-test`, with two activities moved between the activity keys by the toolkit,
`recipe.setActivity` with an `activityKey`: Muziek put on Watch TV and TV kijken on Listen to Music. The document is
the lab's `work/activity-keys-665/h665-activity-keys.json`, synced through the adoption record:

    node packages/remote/bin/write-config.ts --document ../lab/work/activity-keys-665/h665-activity-keys.json --adopted h665
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --document ../lab/work/activity-keys-665/h665-activity-keys.json --adopted h665 --commit

| step | outcome |
|---|---|
| adoption again | `adopt-remote.ts --unit h665 --force`, since its own configuration had been put back around the record; the region read twice and identical, the record replaced |
| dry run | a configuration of 852179 bytes for skin 75; 14 blocks to write, each read off the remote first and equal to the record's copy |
| the committed sync | the cache drop, the 14 blocks erased, written and read back; the whole configuration read back byte for byte identical; the restart sent |
| Watch TV, off the cable | Kodi's power, the Sony's power, then three frames of one code the monitor does not name, the Sony's Function (Muziek) |
| Listen to Music | the LG's power on, the KPN box's power, the Denon's power on and its CBL/SAT, Kodi's and the Sony's power off, the LG's HDMI 1 after its power on delay (TV kijken) |

The infrared test `665-activity-keys`, run `20261126T125549Z-ir-test-harmony-665-activities-on-the-activity-keys-a-person-chose.json` in the lab's `reads/`, judged 7 of 7. **Each key started the
activity the document put on it**: Watch TV Muziek and Listen to Music TV kijken, where the test setup's types put
TV kijken and Muziek on them. The build and the journals are beside the document.

## The first learn, the KPN's Channel Up, 1 December 2026

The 665 joined the learn units after its 0.5 build was read to run the 650's learn session at the 650's 0.4 addresses,
decision 61; its manual says nothing of learning, so this run was also the check that it has a learning receiver. The
bench test `packages/bench/irtests/done/665-learn-kpn-channel-up.json`, "Harmony 665 learning the KPN's Channel Up", one
learn step, the KPN box's own remote held close to the 665; run
`reads/20261201T162227Z-ir-test-harmony-665-learning-the-kpn-s-channel-up.json`, learn run
`reads/20261201T162246Z-h665-learn-run.json` with its two session files and journal. The unit reported firmware 0.5,
skin 75. Its first Start learning got no reply to the version request or its resend, and the second ran; where the cause of a first request unanswered now lives is `reference/usb-protocol/transport.md`, "The first report after the USB layer starts".

| session | heard | the capture |
|---|---|---|
| 1 | 97 learn reports | 56291 Hz, 205 flashes and pauses, six frames |
| 2 | 72 learn reports | 56291 Hz, 137 flashes and pauses, four frames |

**It has the receiver**: both presses were heard and agree on their first frame, and press 2, the shorter, is kept.
Against the 650's kept capture of the same key, `reads/20261201T122219Z-h650-learn-run.json`, it agrees by
`capturesAgree`: 137 flashes and pauses each, the first frames within 1 microsecond, the same carrier.


## A learned code sent by the 665: the KPN's Channel Up as it learned it, 3 December 2026

The unit's activity keys setup, `work/activity-keys-665/h665-activity-keys.json`, with one change made through the toolkit (`setDeviceCommand`): the KPN's
ChannelUp given `codeOfCapture` of the capture kept by its first learn, `reads/20261201T162246Z-h665-learn-run.json`, where the KPN definition's ChannelUp
is the Toshiba 32 bit code 20FF00FF at about 38 kHz. The lab's `work/learned-665/h665-learned-channel-up.json`, built to 999540 bytes, written through the
adoption record with `write-config.ts --adopted`: a clean dry run, every block matching the record, then the commit,
16 blocks, the whole configuration read back identical, restarted. Device mode's Channel Up falls to the KPN's
ChannelUp by default.

Bench test `packages/bench/irtests/done/learned-channel-up-four.json`, "The 600, 665, 700 and spare One, the KPN's
Channel Up each learned off its own remote", run `reads/20261203T143534Z-ir-test-the-600-665-700-and-spare-one-the-kpn-s-channel-up-each-learned-off-its-own-remote.json`, steps 3 and 4 and its step at the box.

| step | heard |
|---|---|
| Devices, KPN, Channel Up three times, at the Flirc | three presses of first frames of 35 flashes and pauses, within 158, 19 and 18 microseconds of the box's own remote's first frame, each with three repeats |
| Channel Down | the KPN definition's ChannelDown, named by the monitor, verdict held |
| at the KPN box, Channel Up | the box went up a channel, as reported at the bench |

**Settled**: a code the 665 learned, built into a device through the toolkit and written to it, is sent with the original
remote's shape and the KPN box obeys it. Before this write the key sent a 38 kHz code the box ignores, so the channel
change is the learned code's. The unit holds this configuration.

## The learn as MyHarmony drives it, the KPN's Channel Up, 4 December 2026

The bench test `packages/bench/irtests/done/every-remote-learns-channel-up.json`, "Every learning remote learning the
KPN's Channel Up, the learn as MyHarmony drives it", one learn step per learning unit, the KPN box's own remote
held close each time, after the learn session was brought in line with Logitech's client: its waits, the stop and
the close after a wait that runs out, a cancel moving on to the rest, and the file and Touch readers taking the
first report's own sequence. Record `reads/20261204T084649Z-ir-test-every-learning-remote-learning-the-kpn-s-channel-up-the-learn-as-myharmony-drives-it.json`.

This unit's learn, `reads/20261204T085433Z-h665-learn-run.json` with its two session files and journal, firmware 0.5,
skin 75: two presses, 54 and 58 learn reports, 103 flashes and pauses in three frames at 56291 Hz each, agree, and
press 1 is kept. Against the 650's kept capture of the same key, `reads/20261201T122219Z-h650-learn-run.json`, it agrees
by `capturesAgree`, the first frames within 4 microseconds. A learn writes no configuration, so the unit holds the one it held. Held by `packages/bench/test/learning/myharmony-learns-runs.test.ts`.

## A learned Channel Up held down, 4 December 2026

The lab's `work/learned-665/h665-learned-held.json` is the learned Channel Up document, `h665-learned-channel-up.json`,
with the KPN's ChannelUp made again by `codeOfCapture` from the same kept capture,
`reads/20261201T162246Z-h665-learn-run.json`, so that it carries the held run of decision 61: the capture's last frame,
33 flashes and pauses, and the pause before it, 85379 microseconds, a repeat every 100.1 ms; the first part is the
capture as heard, four frames, closing on that pause. Synced through the adoption record on the fast route: a clean
dry run, then the commit, 999616 bytes stamped 2026-12-04T10:44:13, 14 blocks erased and written, every block read
back as written, restarted. The unit holds this configuration.

Bench test `packages/bench/irtests/done/learned-channel-up-held-665-touch.json`, "Harmony 665 and Touch, a learned
Channel Up held down", the 665's half first, pointed at the Flirc; run
`reads/20261204T103222Z-ir-test-harmony-665-and-touch-a-learned-channel-up-held-down.json`, frames in
`reads/20261204T0942Z-ir-monitor.jsonl`. The steps name no expectation, so the run judged nothing; its record lists
each step as one press.

| step | heard, by the receiver |
|---|---|
| Devices, KPN, Channel Up held about two seconds | 25 frames over 2410 ms, every silence 85 or 86 ms, each frame starting 99.2 to 100.3 ms after the one before; all 25 named as the learned record by the build |
| Channel Up once, briefly | 5 frames over 413 ms, the same silences, all 5 named |

Counted by the receiver's own silences: the hold is the log's frames 1 to 25, the first of the log, and the brief
press frames 26 to 30, after a silence of 3.3 seconds. **The first frame of each press has 35 flashes and pauses and
every frame after it 33**, which is the code as built and not the receiver breaking frames: the record's first block
holds the box's own remote's first frame of 35 and three repeats of 33, and its held block the last of them, so the
hold is the four frames and then the held frame 21 times, and every frame was named whole.

**Settled**: the 665 on 0.5 plays a learned code's held block again and again while the key is held, at the held
part's rhythm, as the 650 on 0.2 and the 300 on 1.4.0 do. With the code before, which had no held block, every press
of the same key in the run of 3 December was four frames. **Measured against the prediction**: the hold as predicted,
25 frames; the brief press 5 frames, the four and one repeat, where the 650 and the 300 sent two and two were
predicted from them. No file records how long the key was down, so why is not known. Held by
`packages/bench/test/learning/learned-held-runs.test.ts`, which also builds the document again to the bytes the sync
wrote and finds exactly one infrared record changed, the KPN's ChannelUp, now with a held block.


## Three commands tuned and the Plasma's input sent again, 5 December 2026

The test setup with the KPN box's Info at `copies: 3`, the Denon's Volume Up at `heldDelayMs: 600` and `heldPaceMs: 200`,
Kodi's Play at `holdMs: 1000`, and the Plasma's input sent on every start, the lab's `work/tuned-bench/h665-tuned.json`,
synced through the adoption record with `--fast`. The document is the one before with those four alone, and the build
differs from the build before in three infrared records and the Plasma's input state. Bench test
`packages/bench/irtests/done/665-tuned-and-always-send.json`, its keys in device mode for the tuned commands, run
`reads/20261205T134803Z-ir-test-harmony-665-three-commands-tuned-and-the-plasma-s-input-sent-again.json`, every frame in the monitor's log `reads/20261204T1218Z-ir-monitor.jsonl`.

| command | the build | heard |
|---|---|---|
| Info at a count of 3 | the frame and three repeat frames, where the build before stores the frame and one | four frames, 107.8, 216.7 and 324.5 ms after the first |
| the Denon's Volume Up held | a first block of 600 ms and a held block of 200, where the build before waits 398.4 and paces 132.8 | the first repeat 595.9 ms after the press, then every 198.9 ms by the receiver, 199.8 by the host |
| Kodi's Play held a second on one press | ten frames, the fewest that last the second; nine would be 970.8 ms | ten frames, the tenth 971.4 ms after the first |
| Watch a Movie pressed again while Film kijken runs | the Plasma's HDMI 2 sent again, then the Denon's Media Player | those two, twice, the step having pressed it twice |

**Not as the walk of the build predicts**: at Watch a Movie from off this unit sent the Plasma's HDMI 2 before the Denon's
Media Player, where the walk is sure of the reverse; the 700 did the same and the 600, coming from Kodi kijken, sent
the reverse. The Plasma's input came 6200 ms after its own power on and the Denon's
5056 ms after its own. No cause is known; the test holds that step as a set and pins the
order in a test of its own. **Settled on this unit**: every tuned value as the document states it, and R95 met on the
665. The unit holds this configuration. Held by
`packages/bench/test/harmony-600-650-700/tuned-commands-600-665-700-runs.test.ts`.

## The battery reported by a sync, 7 December 2026

A dry run through the adoption record, `write-config.ts --document ../lab/work/tuned-bench/h665-tuned.json --adopted h665 --fast` without
`--commit`, the unit on the cable holding that document's build. It read the identity, the version, the battery and
the configuration's header and wrote nothing. **The battery answered 3088 mV, judged fine**: low at or below 2200 mV by
the curve the configuration holds, cut off below 1900 mV on 0.5; the first battery read sent to this unit; no meter was put on its cells. The journal is beside the document, the
lab's `h665_battery_dry_run_journal`, held by `packages/bench/test/harmony-600-650-700/battery-runs.test.ts`. Nothing changed on the remote.

## Safe mode by keys

Play held while the batteries went in put the unit into safe mode, and a restart with no key held brought it back
to its application, tried by hand on 8 December 2026 on all four bench units of this platform, the Harmony 600,
650, 665 and 700. OK held while the batteries went in, tried by hand after it on 8 December 2026, did the same on all four.


## Firmware dumped, installed, repaired and reset, 8 December 2026

Every step of chapter 12 on the unit's 0.5, the version the libraries support on a Harmony 665, each with its dry run
first. The lab's `work/h665-install-run/` holds the journals.

* **The dump**, `read-firmware.ts --label h665-dump-05`, read only: 75968 bytes, 0.5 by its header and by the remote,
  the checksum verifying, the same image as the supported `harmony-665-0.5-35c1687e.zip`.
* **The install**, from the application, `install-firmware.ts --unit h665 --file harmony-665-0.5-35c1687e.zip --commit`:
  the staging region held no image that verifies, as on a 665 as it comes, and was kept; the 0.5 staged and read back
  identical, the status byte set and the remote restarted; **the firmware read back out of the processor 0.5, 75968
  bytes, byte for byte**, outcome `installed`. `check-record.ts --adopted h665` then answered that the remote holds what
  its record says. The unit now keeps a staged copy.
* **The repair**, in safe mode entered by hand, Play held while the batteries went in: `reset-remote.ts --unit h665
  --repair`, the staged copy read as 0.5, the version the record states, the remote held to its record before and after,
  the firmware read back 0.5 byte for byte, outcome `repaired`, configuration kept. The first dry run got no answer to
  its first command, the usual first report after a start, and a second answered.
* **The reset**, from the application, `reset-remote.ts --unit h665 --firmware harmony-665-0.5-35c1687e.zip --commit`:
  the 0.5 installed again and read back byte for byte, the model's empty document written through the record, and the
  store read, holding no delay. Outcome `reset`; the screen showed the empty configuration afterwards, seen at the bench.

**The screen stayed lit before the run.** Off the cable, with the tuned test setup's build on it, whose document states
a glow time of 20 seconds and whose build carries the five firmware timers with the light off at 10 s and the glow time
at 20 s, the screen did not go dark, seen at the bench. After the install's restart it went dark again, with the
configuration unchanged by the record's check. No cause is known; the memory was not read while it stayed lit.

**The unit holds 0.5, staged and running, and the empty configuration, its record current.** Held by
`packages/bench/test/harmony-600-650-700/install-600-665-runs.test.ts`.
