# Harmony 600 test notes

The bench Harmony 600: what was done to it, what was read off it, and how the work on the model used it.
What it showed about the model is in `reference/remotes/harmony-600/` and about the architecture in
`reference/architectures/harmony-600-650-700/`; this file keeps what is one unit's, and what the model
folder said about the bench before plan 009 step 3.1 moved it here.

## Its place in the work

* **The first architecture 14 remote read whole.** The 600 was the model architecture 14 was read on
  first: its firmware was the first of the architecture read whole off a remote, section 23, and its
  button map is the measured one the 650 and 700 carry over.
* **The 600's 0.2 image is the reference image for the architecture's bench work**, `CLAUDE.md` key
  facts: `600-0.2-code-base0x9000-COMPLETE.bin` in the lab's `firmware/derived/` was read off this remote
  and verifies over all 70336 bytes, where earlier work used the Harmony 700's 2.8 package as a stand in,
  section 23. The four 600 images in the lab and their checksums are `docs/checksums.md`; the `0xFF` page
  holds this unit's identity block, so its checksum is not listed.
* **The 600's panel is the one this project confirmed as monochrome by looking**, on the bench unit,
  which `reference/capabilities.md` recorded as "seen at the bench" until plan 009's step 3.4; section 387
  measured what a colour becomes on it, and Logitech's service states it monochrome,
  `tests/logitech/test_product_capabilities.py`.
* **A write target since 29 September 2026**, `CLAUDE.md` "Never write to a remote"; it runs build 0.2,
  and the architecture's README carried both in a "bench unit" column until plan 009 step 3.1 moved them
  here.
* **No clock on its screen**, seen on the bench unit on 4 October 2026, which is the observation
  `reference/how-a-harmony-works.md` states for the Harmony 600, 650 and 700. A clock on this unit is
  checked by reading memory over USB, never by looking.

## The calibration configuration

The 600's scan codes were named from `calibration_h600`, compiled through the calibration account, and
Logitech's capability answer for a skin 71 product was asked through an account entry too; both are
[accounts.md](accounts.md).

## Firmware: the version list

MyHarmony's own version list, `VersionDbDefaults2.xml`, filed in the lab's `firmware/packages/versiondb/`
for `todo-secure-logitech.md` 4.1, names 0.3 for skin 71 and no entry for skin 73; the image it names
answers 404, as every image on that list does. The model folder said "no other version of the 600's
firmware is known here"<!--superseded--> until 15 October 2026, while the version list had been filed
with 0.3 in it. No archive section or test holds the list.

**The unit is a European one**: its configuration carries skin 73, the Harmony 600 EMEA, in base slot 1,
section 131, and a Harmony One configuration read here carries 59, the One EMEA. Both remotes are Dutch
units. This sat in the configuration
format's header records page until plan 009's step 4.1.

## What has been sent to this unit

| command | what was done |
|---|---|
| `GET_VERSION`, `READ_FLASH` external and both internal pages | read only, sections 23, 24 and 88 |
| `READ_MISC` selector 7, live data memory | the state variables from `0xE10`, the clock ticking, and the panel's identity byte at `0x384`, section 387; the flash id at `0x686`, section 110. The model folder said "the configuration's journal variables read zero, so it was not loaded"<!--superseded--> until section 387 found those five variables to be of another kind |
| `ERASE_FLASH` and `WRITE_FLASH`, configuration blocks | after a full backup of both internal pages and the whole external flash, a block written back unchanged, section 302; then a delay changed and put back with the whole write sequence, section 303; then configurations built by this project, up to eleven 64 KiB blocks at a time, each read back byte for byte, sections 387, 389 and 390 |
| the cache drop, `WRITE_MISC` selector `0x02`, and the restart | sent as part of that write sequence, section 303 |
| the settings read, `0x13 0xB2` | its reply measured, section 304; used again before predicting a configuration's timing, sections 387 and 391 |
| the settings write, `0x14 0xB3` | sent once, the only arch 14 unit to receive it: the KPN box's saved power on delay cleared, section 305 |
| the battery voltage, `READ_MISC` selector `0x0C` | sent once, 2635 mV, in the battery section below |
| the reinstall, the staging write | never sent |

## Runs of this project's configurations

* **The six device run**, section 390: the configuration was built by this project's code with the
  library's device limit raised for that one build; the library still refuses a sixth device for a 600.
* **The screen light**: 20 s was noted at the bench for the screen going dark under a configuration of
  this project's, sections 387, 389 and 391.
* **"Turning system off"**: not seen on any run of a file stating 73. With the six device file built for skin 71 it
  was seen once briefly after a boot, with All Off not reported on, section 392; on 5 December 2026 the same file
  showed it briefly on All Off and not on leaving the cable, twice, one of them straight after a restart, below.
* **The saved delay that won**, section 303: the KPN box's power on delay raised from 15 tenths to 45 in
  the configuration, written as two blocks and read back identical, was not heard, because the remote's
  settings store already held a saved value for that delay and the configuration copies a saved value
  over its own at start. That saved value was cleared over USB in section 305.
* **The saved delays on this unit** when the runs were made: the PS3's inter device delay at 15 tenths,
  still in the store after this project's configuration writes, sections 387 and 391.
* **The Devices key**: the model folder's predecessors claimed a Devices key on the 600 for a day; there
  is none, `reference/how-a-harmony-works.md`.
* **The tilt sensor and the Remote Assistant**: the tilt sensor off and on, and the Assistant's variable read over USB
  after Turn off Assistant and All Off, on 6 December 2026, below.

## Adopted and written through its record

On 19 November 2026, the fourth unit written through the adoption door of decision 47, after the spare Harmony One,
the Harmony 650 and the Harmony 700, on build 0.2. Its identity matched the lab's `units/h600.txt`. It held a
configuration of ours.

| step | outcome |
|---|---|
| adoption, `adopt-remote.ts --unit h600` | the whole configuration region read twice and identical; the record kept in the lab as `adopted/h600.json` |
| the document | the test setup, the repository's reference `h600-five.json` copied into the lab's `work/adoption-600/` |
| the first dry run | refused before anything was opened: `syncDocument for an attached Harmony 600 EMEA is in the contract and not built yet`. The gate in front of a sync asked by the name the document gives its model, and the reference names the European printing, skin 73; fixed in the same session, the gate asking by the model's own name, with a test over every printing |
| the second dry run | refused at identify, before anything was written: the document is for skin 73 and **the remote reports skin 71**, the Harmony 600 and not the European printing, although the configurations Logitech's service compiled for this unit state 73. The lab's copy of the document was set to the Harmony 600, skin 71 |
| the third dry run | a configuration of 699395 bytes for skin 71 with our record in it; 11 blocks to write, every block compared with the record's copy first and matching |
| the committed sync | all 11 blocks written, the whole configuration read back byte for byte, the remote restarted; the record returned by the sync kept in place of the first, the first beside it |
| the configuration built | our record in it reads back as the document the sync used, as `recipe.open` gives it, checked on the built file |
| a dry run through the returned record | the region matches the returned record byte for byte; a sync at a new moment would write 3 blocks |
| on the remote | the test setup's activities there and a device answering, by the word of the person at the bench |

**That the remote reports 71 while its compiles state 73** is what this unit shows and no more: which skin a
European 600 reports, and why Logitech's service compiled 73 for this one, are not checked.

## The activity keys a person chose

The repository's reference `h600-five` at skin 71, with two activities moved between the activity keys by the toolkit,
`recipe.setActivity` with an `activityKey`: Kodi kijken put on Watch TV and TV kijken on Listen to Music. The document is
the lab's `work/activity-keys-600/h600-activity-keys.json`, synced through the adoption record:

    node packages/remote/bin/write-config.ts --document ../lab/work/activity-keys-600/h600-activity-keys.json --adopted h600
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --document ../lab/work/activity-keys-600/h600-activity-keys.json --adopted h600 --commit

| step | outcome |
|---|---|
| dry run | a configuration of 692985 bytes for skin 71; 9 blocks to write, each read off the remote first and equal to the record's copy |
| the committed sync | the cache drop, the 9 blocks erased, written and read back; the whole configuration read back byte for byte identical; the restart sent |
| Watch TV, off the cable | the LG's power on, Kodi's power, the LG's HDMI 3 after its power on delay (Kodi kijken) |
| Listen to Music | the KPN box's power, the Denon's power on, the LG's HDMI 1 at once, Kodi's power off, the Denon's CBL/SAT (TV kijken) |

The infrared test `600-activity-keys`, run `20261126T124311Z-ir-test-harmony-600-activities-on-the-activity-keys-a-person-chose.json` in the lab's `reads/`, judged 7 of 7. **Each key started the
activity the document put on it**: Watch TV Kodi kijken and Listen to Music TV kijken, where the test setup's types put
TV kijken and nothing, since its five devices leave Muziek out, on them. The build and the journals are beside the document.

## The battery read, 29 November 2026

`packages/usb/bin/read-battery.ts` read 2635 mV where a multimeter on the cells gave 2.69 V. A measurement taken once,
no cause stated for the 55 mV between them.

## The first learn, the KPN's Channel Up, 1 December 2026

The 600 joined the learn units after its 0.2 build was read to run the 650's learn session byte for byte, decision 61.
The bench test `packages/bench/irtests/done/600-learn-kpn-channel-up.json`, "Harmony 600 learning the KPN's Channel
Up", one learn step, the KPN box's own remote held close to the 600; run
`reads/20261201T161508Z-ir-test-harmony-600-learning-the-kpn-s-channel-up.json`, learn run
`reads/20261201T161528Z-h600-learn-run.json` with its three session files and journal.

| session | heard | the capture |
|---|---|---|
| 1 | 69 learn reports | 56667 Hz, 137 flashes and pauses, four frames |
| 2 | 30 learn reports | 56478 Hz, 33 flashes and pauses, one frame |
| 3 | 72 learn reports | 56291 Hz, 137 flashes and pauses, four frames |

Press 2 against press 1 differed, the page asked for one more, and presses 1 and 3 agree; press 1 is kept. Against the
650's kept capture of the same key, `reads/20261201T122219Z-h650-learn-run.json`, it agrees by `capturesAgree`: 137
flashes and pauses each, the first frames within 3 microseconds of each other, the carriers 0.7% apart. At the bench
the key had to be held longer than on the 650, as reported there; how long each press was held is not recorded.

## Enumeration, read only

### Listed by the libraries

On 20 November 2026 the unit was plugged in and listed by the libraries' own listing, `listHarmony`, which opens
nothing and sends nothing. It was on the list of remotes the libraries open, with product id `0xC122` and release
word `0x1071`; `skinId` read that as skin 71 and the answer about that skin named it a Harmony 600.
`packages/remote/test/write/sync-adopted.test.ts` walks the same values.

### Confirmed against the bench remote

The Harmony 600 was plugged into a Mac and enumerated read only, with `ioreg`. No command was
sent to it and no protocol code was involved: this is what the operating system learns at
enumeration and nothing more.

That matters more than an extra sample usually would, because the 600's firmware dump is
truncated before its descriptor block, so everything in this section was previously read from
a remote nobody here owns. It is now measured on the arch 14 remote that will actually be
tested against.

Every field agrees, including `iManufacturer 1, iProduct 2, iSerialNumber 0`, one
configuration, full speed, `bMaxPacketSize0 8`, class and subclass and protocol all as the
images have them, one HID interface with **two** endpoints, 64 byte input and output reports
and a 1 ms report interval.

The endpoint descriptors were read separately, with pyusb, because `ioreg` does not report
them. Also enumeration only: libusb caches a device's descriptors when it enumerates, so
these come out of that cache without an open handle and without a transfer reaching the
remote.

```
046D:C122  bcdDevice 0x1071, so skin 71
  configuration 1: bmAttributes 0xC0, 100 mA
    interface 0 alt 0: class 3, subclass 0, protocol 0
      endpoint 0x81: number 1 in  interrupt 64 bytes every 1 ms
      endpoint 0x02: number 2 out interrupt 64 bytes every 1 ms
```

That is the image's `07 05 81 03 40 00 01` and `07 05 02 03 40 00 01`, field for field,
including the asymmetry: **IN on endpoint 1, OUT on endpoint 2, measured.** With
`bmAttributes 0xC0` and 100 mA from the configuration descriptor as well. Nothing in this
section now rests on the 700 image alone. `tools/usbprobe.py` repeats it.

Two results are worth stating separately.

**`bcdDevice` came back `0x1071`, which was the prediction, and the 600 is skin 71.** The
reading of the field was derived from two images and then predicted a third value before it
was measured.

**The 33 byte report descriptor is byte for byte the 700's**, `81 06` included. So the input
item flag difference described below really does track the architecture rather than the
individual model or firmware version: the live arch 14 remote matches the other arch 14
image, not the arch 12 one. The measured bytes are pinned in `tests/usb_protocol/test_usbdesc.py`, which
turns the measurement into a regression test.

## Measured against two bench remotes

Everything above was derived from firmware images. This section is what a host actually observed on
the wire, from `packages/usb`, on **both architectures**:

| | Harmony 600 | Harmony One |
|---|---|---|
| Unit | programmed | the **spare, unprogrammed** one |
| Architecture | 14 | 12 |
| Identified as | `0x046D:0xC122`, `bcdDevice 0x1071` | `0x046D:0xC121`, `bcdDevice 0x1054` |
| Skin, firmware | 71, 0.2 | 54, 3.4 |
| Config at | `0x030000` | `0x040000` |

Read only throughout: `GET_VERSION`, `READ_MISC` and `READ_FLASH`, no writes of any kind by any path.

Which Harmony One is on the bench was determined from the data rather than from the label: 256 bytes
read at `0x040000` are identical to the unprogrammed unit's dump and differ from the programmed one's
at offset 4, which is `end_addr` and therefore the config length.
#### A second prediction, for the Harmony 600, before reading it

Everything above is one remote and one architecture, so it predicts the other. Arch 14 differs where
it matters most: the application runs from **internal** flash with an exec base of `0x9000`, where
arch 12 runs from external NOR. So if the paging is the same, the 600's own firmware is inside this
window and readable.

| Predicted | Why it is worth writing down |
|---|---|
| `0xFE` maps from program address zero, with the three PIC18 vectors | the paging is a property of the command, not of the model |
| an identity block at `0xFF` `+0xF400` holding the three GUIDs `concordance -i` reports for that unit | same offset as the One, which the arch 12 result alone cannot establish |
| `0xFE` `+0x9000` onward is the 600's application firmware | arch 14's exec base, already established from its image |

The third one carries a check worth more than the other two together. The lab holds a dump of the
600's firmware made by other software months ago, `600-0.2-code-base0x9000-TRUNCATED64k.bin`, which
covers program `0x09000` to `0x19000`. **65536 bytes have to match byte for byte.**

And if they do, the 4800 bytes concordance never returned, program `0x19000` to `0x1A2C0`, come back
with them. That is one of the open items at the end of this document, and it would be closed not by
trusting this read path but by 65536 bytes of it agreeing with an answer obtained without it.

Reads needed: 462 through `0xFE` and 674 through `0xFF`, at 62 bytes each.

#### The 600, measured, and the firmware that came with it

All three held.

| Predicted | Measured |
|---|---|
| `0xFE` maps from program zero, PIC18 vectors | `84 ef 07 f0` at `0x0000`, `00 ef 4a f0` at `0x0008` |
| identity block at `0xFF` `+0xF400`, three GUIDs from `concordance -i` | all three present, at `+0x00`, `+0x10`, `+0x20` |
| `0xFE` `+0x9000` is the application firmware | a `48 47` image header, exactly there |

So the paging is a property of the command rather than of the model, and **the identity block sits
at the same offset on both architectures**, which one remote could not have established. One
difference worth recording rather than explaining: the One's second and third GUIDs match in mixed
endian byte order and the 600's in big endian.

The firmware read follows from the third row. 1136 reads of 62 bytes, five seconds, program `0x09000`
to `0x1A2C0` across both pages. Against the truncated dump made by other software months earlier:

```
0xFE page vs dump    28670 bytes compared, 28670 identical, 0 differ
0xFF page vs dump    36864 bytes compared, 36864 identical, 0 differ
unreachable          2 bytes, program 0x0FFFE and 0x0FFFF, the offset clamp
```

**65534 of 65536, no differences**, and the 4800 bytes concordance never returned arrive with them.
The image's own header checksum then verifies over all 70336 bytes, where the truncated file verifies
at no candidate length. `archive/findings.md` section 23.

The two unreachable bytes are a protocol fact worth stating on its own: the firmware clamps the read
offset at `0xFFC0` and a 62 byte read from there ends at `0xFFFD`, so **the last two bytes of each
page cannot be read** by this path. They came from the truncated dump instead, and they are inside
the checksum that verifies.

## The bench 600's memory, as read

What the Harmony 600's memory map recorded about this one unit, kept here when the map's architecture
and model rows moved to `reference/architectures/harmony-600-650-700/memory.md` and
`reference/remotes/harmony-600/memory.md`. Read only throughout: both internal pages whole, and the
configuration region.

* **The configuration** read off the unit from `0x030000` is byte identical to the unit's own `.EZHex`,
  738149 of 738149 bytes.
* **The identity block's three printed values**, the `0xEE` serial field and the two GUIDs, all match
  `concordance -i` for this unit, in order at `+0x00`, `+0x10` and `+0x20`, section 22. Its fourth field
  is erased, so 48 bytes of the 64 are written, section 23.
* **The settings store** held 121 bytes of its 2048: 59 records in the first block and the second block
  erased. Two saved delays were live when section 303 read it, the KPN box's power on delay at 10 tenths
  and the PS3's inter device delay at 15; section 305 cleared the first over USB.
* **The external flash is 2 MiB on this unit**, section 88's measurement: `0x130000` is erased and
  differs from `0x030000`, which is the calibration case and rules out a 1 MiB part that would wrap;
  `0x1F0000` answers; `0x230000` is refused.
* **The read at `0x020000`** was 8192 bytes: the 7115 byte safe mode configuration and 1077 erased
  bytes after it, section 24.
* **`concordance --dump-firmware`** returned the first 64 KiB of the stored application at external
  `0x000000` and nothing past it, section 23.
* **Data memory on this unit** was read live only from section 387 on. The map said "The 600 was not
  measured" for the 0.2 build's data memory until then, which was true when written.


## A learned code sent by the 600: the KPN's Channel Up as it learned it, 3 December 2026

The unit's activity keys setup, `work/activity-keys-600/h600-activity-keys.json`, with one change made through the toolkit (`setDeviceCommand`): the KPN's
ChannelUp given `codeOfCapture` of the capture kept by its first learn, `reads/20261201T161528Z-h600-learn-run.json`, where the KPN definition's ChannelUp
is the Toshiba 32 bit code 20FF00FF at about 38 kHz. The lab's `work/learned-600/h600-learned-channel-up.json`, built to 786305 bytes, written through the
adoption record with `write-config.ts --adopted`: a clean dry run, every block matching the record, then the commit,
12 blocks, the whole configuration read back identical, restarted. Device mode's Channel Up falls to the KPN's
ChannelUp by default.

Bench test `packages/bench/irtests/done/learned-channel-up-four.json`, "The 600, 665, 700 and spare One, the KPN's
Channel Up each learned off its own remote", run `reads/20261203T143534Z-ir-test-the-600-665-700-and-spare-one-the-kpn-s-channel-up-each-learned-off-its-own-remote.json`, steps 1 and 2 and its step at the box.

| step | heard |
|---|---|
| Devices, KPN, Channel Up three times, at the Flirc | three presses of four frames, first frames of 35 flashes and pauses within 45, 18 and 39 microseconds of the box's own remote's first frame; one pause between two repeats is 186 ms where the box's own remote leaves 86, as the 600's own capture holds it; the last repeat of the second press reached the Flirc as 27 flashes and pauses, differing from the original from its first flash, which the run record took for a press of its own |
| Channel Down | the KPN definition's ChannelDown, named by the monitor, verdict held |
| at the KPN box, Channel Up | the box went up a channel, as reported at the bench; the Flirc, out of the 600's line, caught five short frames of 15, 17, 19, 5 and 3 flashes and pauses and one of 67, which the document's codes name as the KPN's Pause, 20FF609F, late in the step; none of them the learned code |

**Settled**: a code the 600 learned, built into a device through the toolkit and written to it, is sent with the original
remote's shape and the KPN box obeys it. Before this write the key sent a 38 kHz code the box ignores, so the channel
change is the learned code's. Held by `packages/bench/test/harmony-600-650-700/learned-channel-up-600-665-700-runs.test.ts`.

This section first gave the box step as four short frames and one of 67 named by nothing; the run test reads five short
frames and the 67 as the KPN's Pause. The unit holds this configuration.

## The learn as MyHarmony drives it, the KPN's Channel Up, 4 December 2026

The bench test `packages/bench/irtests/done/every-remote-learns-channel-up.json`, "Every learning remote learning the
KPN's Channel Up, the learn as MyHarmony drives it", one learn step per learning unit, the KPN box's own remote
held close each time, after the learn session was brought in line with Logitech's client: its waits, the stop and
the close after a wait that runs out, a cancel moving on to the rest, and the file and Touch readers taking the
first report's own sequence. Record `reads/20261204T084649Z-ir-test-every-learning-remote-learning-the-kpn-s-channel-up-the-learn-as-myharmony-drives-it.json`.

This unit's learn, `reads/20261204T085250Z-h600-learn-run.json` with its two session files and journal, firmware 0.2,
skin 71: two presses, 72 learn reports each, 137 flashes and pauses in four frames at 56291 Hz each, agree, and press 1
is kept. Against the 650's kept capture of the same key, `reads/20261201T122219Z-h650-learn-run.json`, it agrees by
`capturesAgree`, the first frames within 1 microsecond. A learn writes no configuration, so the unit holds the one it held. Held by `packages/bench/test/learning/myharmony-learns-runs.test.ts`.

## The firmware read off the unit, 5 December 2026

`packages/remote/bin/read-firmware.ts --label h600`, through `readFirmware`: 70336 bytes from internal program memory at
`0x9000`, version 0.2 by its header and by the remote, checksum verified, in 2.3 s, filed as
`reads/20261205T1307Z-h600-firmware.bin` with its description. Byte for byte `firmware/derived/600-0.2-code-base0x9000-COMPLETE.bin`.
All reads.

## The Off screen with model number 71, again, 5 December 2026

`work/h600-from-nothing/setup6-71-600-blended.bin`, the six device file built for model number 71, written through
`--config` against a region read taken just before, `reads/20261205T1320Z-h600-tuned-on-region-region.bin` (11 blocks,
read back whole and identical, restarted). Bench test `packages/bench/irtests/done/600-off-model-71.json`, "Harmony 600,
the Off screen with model 71", run `reads/20261205T133208Z-ir-test-harmony-600-the-off-screen-with-model-71.json`.

* **Leaving the cable**: no "Turning system off", the activity list right. The first unplug after the write was not
  watched, so the remote was plugged in again and watched as it left. Then, to watch the moment section 392's sighting
  came at, a fresh region read, `reads/20261205T1340Z-h600-model71-on-region.bin`, and the restart alone, `--restart-only`
  against it: unplugged after the restart, no "Turning system off" either.
* **Watch TV**: the LG's, the KPN box's and the Denon's power, the Denon's CBL/SAT and the LG's HDMI 1, as predicted.
* **All Off**: the three power codes, and "Turning system off" showed briefly.

**Settled on this unit**: with 71 the Off screen shows on All Off and not on leaving the cable; with 73 it showed on
neither. Section 392's single sighting "after a boot" was not reproduced after a restart. How the remote reads the
number is not known. The unit held this file, which its adoption record did not know, until the writes of the last
section.


## Three commands tuned and the Plasma's input sent again, 5 December 2026

The six device setup of the bench with the KPN box's Info at `copies: 3`, the Denon's Volume Up at `heldDelayMs: 600`
and `heldPaceMs: 200`, Kodi's Play at `holdMs: 1000`, and the Plasma's input sent on every start, the lab's
`work/tuned-bench/h600-tuned.json`, synced through the adoption record with `--fast`. The document is the one before with
those four alone, and the build differs from the build before in three infrared records and the Plasma's input state.
Two bench tests, `packages/bench/irtests/done/600-tuned-and-always-send.json` and, because the first test's activity keys
were written from the 650's setup and reached Kodi and the LG TV, untuned, `600-tuned-in-device-mode.json` with the same
commands pressed in the KPN box's and the Denon's device mode. Runs `reads/20261205T131128Z-ir-test-harmony-600-three-commands-tuned-and-the-plasma-s-input-sent-again.json`
and `reads/20261205T131645Z-ir-test-harmony-600-the-kpn-box-s-info-and-the-denon-s-held-volume-up-tuned-in-device-mode.json`,
every frame in the monitor's log `reads/20261204T1218Z-ir-monitor.jsonl`.

| command | the build | heard |
|---|---|---|
| Info at a count of 3 | the frame and three repeat frames, where the build before stores the frame and one | four frames, 106.8, 214.7 and 322.5 ms after the first |
| the Denon's Volume Up held | a first block of 600 ms and a held block of 200, where the build before waits 398.4 and paces 132.8 | the first repeat 596.9 ms after the press, then every 198.9 ms by the receiver, 200.1 by the host |
| Kodi's Play held a second on one press | ten frames, the fewest that last the second; nine would be 970.8 ms | ten frames, the tenth 973.4 ms after the first |
| Watch a Movie pressed again while Film kijken runs | the Plasma's HDMI 2 sent again, then the Denon's Media Player | those two, once |

**The control**: Kodi's Info and the LG TV's Volume Up, untuned, sent their first block and then the held block at the
code's own pace, as before. **Settled on this unit**: every tuned value as the document states it, and R95 met on the
600. The unit was written again afterwards for the Off screen run with model number 71, so it no longer holds this file. Held by
`packages/bench/test/harmony-600-650-700/tuned-commands-600-665-700-runs.test.ts`.

## The tilt sensor off and on, and the Remote Assistant, 6 December 2026

Two documents in the lab's `work/chapter9-bench/`, made from `work/tuned-bench/h600-tuned.json` with only `settings`
changed: `h600-chapter9-a.json`, the Remote Assistant on, the tilt sensor off, the glow time 20 as before, and
`h600-chapter9-b.json`, the same with the tilt sensor on. Every read below is a memory read over USB,
`packages/usb/bin/read-ram.ts --product 0xc122`, a read only; the clock is 7 bytes from `0xE10`, seconds first. The
firmware readings the runs tested, and every prediction read out of the built files, are the folder's `README.md`.

1. **Document A synced through the adoption record**, `--fast --when-differs write`, since the unit held the Off screen
   run with model number 71, which its record did not know: 13 blocks, each read back as written, restarted. Journals
   `h600-chapter9-a.json.sync-2026-12-06T181934408Z.log` (dry run) and `...T182040996Z.log` (commit).
2. **"Harmony 600, picked up with the tilt sensor off"**, `packages/bench/irtests/done/600-tilt-off.json`. `0xE17`,
   variable 7, read straight after the restart, the remote not moved: `01`. Off the cable, laid flat, Exit; with the
   screen dark, picked up twice: it stayed dark both times. On the cable: `0xE17` = `00`.
3. **"Harmony 600, the Remote Assistant's variable after Turn off Assistant"**,
   `packages/bench/irtests/done/600-assistant-variable.json`. `0xE4B`, variable 59, = `00`, clock `1c 19 13 05 00 0b 1a`.
   Off the cable: Listen to Music started TV kijken and showed the Assistant screen. Exit was pressed on the Assistant
   screen the first time; Listen to Music pressed again showed the Assistant screen again; Turn off Assistant then
   showed TV kijken's own screen. On the cable: `0xE4B` = `01`, clock `0c 1e 13 05 00 0b 1a`, run on, so no restart.
   Off the cable, All Off: no Assistant screen. On the cable: `0xE4B` = `01`, clock `22 1f 13 05 00 0b 1a`.
4. **Document B synced** with `--fast`, the record current: 13 blocks read back, restarted. Journals
   `h600-chapter9-b.json.sync-2026-12-06T183341599Z.log` and `...T183415225Z.log`.
5. **"Harmony 600, picked up with the tilt sensor on"**, `packages/bench/irtests/done/600-tilt-on.json`. `0xE17` = `01`
   after the restart. Off the cable, laid flat, Exit; picked up with the screen dark, twice: screen and keypad lit both
   times. On the cable: `0xE17` = `01`.

**Exit on the Assistant screen did not write the variable**, which was seen, not read: the Assistant showed again on the
next start. In the build written, `h600-chapter9-a.json.built.bin`, five lists write variable 59, each `[59 := 1, ...]`
and each bound to the lower left key, Turn off Assistant, of one Assistant screen. Each screen's own list binds the key
under the screen, whose bottom bar word is Exit, to entering the activity's own screen and writes nothing; the keypad's
Exit key is bound on no Assistant screen and falls through to the activity's own map, which sends a device's code. Which
of the two keys named Exit was pressed was not recorded; neither writes the variable.

The infrared monitor ran throughout, `reads/20261204T1218Z-ir-monitor.jsonl`, the session's entries from
2026-12-06T18; the bench kept no run file per step for these tests. Read against step 3 afterwards, it holds more than the account
above: TV kijken's start at 18:29:18 (LG TV, KPN and Denon power on, the Denon's input, the LG TV's HDMI 1 at 18:29:29);
then at 18:29:43 the LG TV's and the Denon's power off and the KPN's toggle, the three power codes All Off sends; a
second full start at 18:29:47; and the LG TV's HDMI 1 alone at 18:29:58, and the LG TV's HDMI 1 with the Denon's input
at 18:30:10 to 18:30:11. What was pressed for the power codes between the two starts, and for the two later input
codes, was not recorded, so the order of the presses in step 3 is not settled by the log; the reads of the variable
are.

**Settled on this unit**: on 0.2 the firmware arms the tilt switch at a start, the arm surviving to the first read with
the remote not moved; with the setting off the arm was used up, by the reading on the first edge, and the remote never
woke on a pick up, and with it on a pick up lit the screen and the keypad and re-armed it, every time. The Remote Assistant behaves as on the
Harmony 650: 0 before a start, 1 after Turn off Assistant, still 1 after All Off with no Assistant shown. The Help
check of the second light was not run on the 600. **The unit holds document B's build**, the Assistant on, the tilt
sensor on, the glow time 20, its record current. Held by
`packages/bench/test/harmony-600-650-700/lights-tilt-assistant-600-700-runs.test.ts`, which holds the builds and the
journals; the reads and what was seen are in no file and are this section's alone.

## The battery reported by a sync, 7 December 2026

A dry run of document B through the adoption record, `write-config.ts --document
../lab/work/chapter9-bench/h600-chapter9-b.json --adopted h600 --fast` without `--commit`, the unit on the cable holding
that document's build. It read the identity, the version, the battery and the configuration's header and wrote nothing.
**The battery answered 2631 mV, judged fine**: low at or below 2200 mV by the curve the configuration holds, cut off
below 1900 mV on 0.2; the multimeter had shown 2.69 V on the same cells before, when the read answered 2635. The build of
the run differed from what the remote holds in 12 bytes over 3 blocks, the build made at a new moment, so a commit
would have written those 3 blocks; the part of the last block past the configuration was read off the remote to
compare, as the fast path does. The journal is beside the
document, the lab's `h600_battery_dry_run_journal`, held by
`packages/bench/test/harmony-600-650-700/battery-runs.test.ts`. The unit still holds document B's build.

## A bench session of nine tests, 7 December 2026

Three documents in the lab's `work/bench-600-session/`, made by its `make-docs.ts` with the toolkit from
`work/chapter9-bench/h600-chapter9-b.json`, each synced through the adoption record with `--fast`, a dry run and then
the commit; what each changes and every prediction read out of its build are the folder's `README.md` and the
`.inspect.txt` beside each document. The infrared monitor ran throughout, `reads/20261204T1218Z-ir-monitor.jsonl`, and
the bench kept a run file per test in `reads/`, named by its start. The nine bench tests are in
`packages/bench/irtests/done/`, those whose names start `600-` and that this section names.

### Session A: keys, steps, a pass through device, subscreens and stated waits

**Synced**: 15 blocks, each read back as written, restarted; journals
`h600-session-a.json.sync-2026-12-07T125504531Z.log` (dry run) and `...T125542932Z.log` (commit).

1. **"Harmony 600, keys chosen, steps at a start and an end, and a repeat count"**,
   `20261207T131451Z-...`. Every press a code of the build. TV kijken's Channel Up sent the Denon's Mute, its Channel
   Down nothing, twice, its Guide the LG TV's Mute twice; Listen to Music ran the KPN's 1 and 2 of the start's step and
   All Off the KPN's 0 first, the end's step; Film kijken's start sent the Plasma's Aspect after its input and its end
   the Plasma's Mute and 3D before the power offs; the Plasma's codes went in the five frames its repeat count states,
   its power codes in seven; in the KPN's device mode Volume Up sent the Denon's VolumeUp, Channel Down nothing, and
   Channel Up the KPN's own learned code, four frames. Not as predicted, each the order or the spacing of codes the
   predictions had not read out of the build: All Off sent the Denon's power off before the LG TV's; and a step's pause
   came out longer than the 2.0 s it states, with another device's code inside it: the KPN's 1 and 2 4.5 s apart
   with the Denon's input between them, the Plasma's Mute and 3D the same, 4.5 s, with the Denon's power off between.
2. **"Harmony 600, a pass through device in an activity"**, `20261207T131737Z-...`. Kodi kijken, five devices, the
   Denon on its Media Player input with no role: Watch TV switched the Denon on and to that input, Volume Up sent the
   LG TV's VolumeUp and Play the Kodi's Play; Listen to Music from there sent no LG TV and no Denon power code, switched
   the Kodi off and ran the KPN's 1 and 2.
3. **"Harmony 600, a device's screen stated, subscreens and their way back"**, `20261207T131845Z-...`. The Denon's
   screen and its subscreens Inputs, Tuner inside Inputs, and Sound, and TV kijken's Extra: Mute, Input Tuner, Mode
   Stereo, Exit (the Denon's Back) and Mode Movie each sent its code; paging, opening a subscreen and each way back sent
   nothing. What each screen showed was seen at the bench and is in no file.
4. **"Harmony 600, a device's wait after a start, stated"**, the LG TV's delay between commands stated at 1.5 s, the
   Denon's after an input change at 4.0 s. Four runs. `20261207T132212Z-...` heard nothing and was left. In
   `20261207T132406Z-...`, Guide pressed from about eight seconds into the start, ten times, sent nothing at all; Volume
   Up pressed once a second from Listen to Music's press, ten times, sent its first Denon VolumeUp 3.00 s after the
   KPN's 2. `20261207T133220Z-...` heard the start and no Mute and was left. In `20261207T135554Z-...`, Guide pressed
   once a second from the press, fifteen times, sent the LG TV's Mute twice, the first 3.79 s after the LG TV's
   InputHdmi1 ended, and Volume Up, ten times, sent two Denon VolumeUps, the first 2.94 s after the KPN's 2. How many
   presses fell where was not recorded.

### Session B: removals, defaults and the delay menu

**Synced**: 14 blocks, read back, restarted; no saved delay before it; journals `h600-session-b.json.sync-2026-12-07T140804100Z.log`
and `...T140835159Z.log`.

5. **"Harmony 600, a device and an activity removed, an activity switched on again, and a count and delays back to
   their defaults"**, `20261207T141329Z-...`. No Kodi code anywhere and Play in Film kijken sent nothing; Watch TV,
   with Kodi kijken removed, sent nothing; Plasma kijken, switched on again, started with the Plasma's power on, the
   KPN's toggle and the Plasma's HDMI 1 5.0 s after the KPN's; the Plasma's codes went in three frames, the Denon's power
   on 0.61 s after the Plasma's, the Plasma's input 6.6 s after its power on; the Plasma's Menu three frames. At both
   All Offs the Plasma's power off was heard in seven frames by the monitor's log. **Corrected**: this said two frames
   at the first, not settled; the run file counts two because the next step, Watch TV, was marked started inside the
   code, and the log holds the other five in that step, each a repeat of the same press. All Off from Plasma kijken also
   sent the KPN's toggle, which the run filed under the next step, marked started 138 ms before it was heard.
6. **"Harmony 600, a device's wait after a start, back to its default"**. `20261207T142503Z-...`, from everything off:
   Guide once a second from the press, the first LG TV Mute 2.38 s after the InputHdmi1 ended, against 3.79 s in
   session A, 1.41 s sooner where the two delays differ by 1.4 s; two of the presses sent. Two runs before it:
   `20261207T142038Z-...`, ended 20 s in, before any Mute; and `20261207T142242Z-...`, where Listen to Music was pressed
   while TV kijken still ran: the remote sent the LG TV's and the Denon's inputs and the KPN's 1 and 2 again and no power
   code, and the LG TV's Mutes began 0.5 s after the KPN's 1, before its 2, back to back at 0.21 s for the presses made
   during it, then at the pace pressed.
7. **"Harmony 600, a delay changed with Help held"**, `20261207T142915Z-...`. The Plasma's power on delay lowered from
   5.0 s to 3.0 s with Help held: its input came 5.44 s after its power on where it had come 6.64 s, the same after the
   batteries were taken out and put back, and 6.65 s again after Set to default; at 3.0 s the input waited behind the
   Denon's input, sent first. The dry run between, journal `...T143158185Z.log`, read the saved delay, power on 3.0 s
   for the Plasma, and reported it against the document's 5.0 s; the dry run after Set to default, `...T143350172Z.log`,
   read the Plasma's power on delay saved at 5.0 s and its delay between devices at 0.5 s, the two defaults, as the
   reference says Set to default does, and reported nothing differing. No key of the menu sent anything.

### Session C: a device of codes the 600 learned

8. **"Harmony 600 learning three Mutes as learn steps"**, `20261207T143541Z-...`, the bench started with
   `HARMONY_ENABLE_WRITES=1 HARMONY_LEARN=1`, the 600 on the cable: the KPN box's own remote's Mute, the LG TV's Mute
   sent by the spare Harmony One, and the Denon's own remote's Mute, each learned in two sessions that agreed. The learn
   records are `reads/20261207T143600Z-h600-learn-run.json`, `...T143700Z-...` and `...T143745Z-...`, each with its two
   sessions and a journal. `make-docs.ts --learned` made document C of them, and A and B again unchanged.
   **Synced**: 14 blocks, read back, restarted; journals `h600-session-c.json.sync-2026-12-07T143903058Z.log` and
   `...T143932485Z.log`.
9. **"Harmony 600, a device made of codes it learned"**, `20261207T144406Z-...`. Old TV, made by `recipe.learnedDevice`
   of the three: in its device mode Mute sent the LG TV's Mute, Volume Up the Denon's Mute, the screen's Power Toggle
   the KPN's Mute, each the code the 600 learned, and Channel Up nothing; the KPN's Channel Up after it sent its own.

**Settled on this unit**: every code the nine tests heard was one the builds store, at the key or entry the document
gives it. **Measured and not explained**: from everything off, a key pressed while a start runs sent nothing, and the
first key that did came 2.3 to 2.4 s after the last device's stated wait had run out, in both sessions; pressed while
the activity already ran, the keys pressed during the repeated start were sent after it; a step's pause measured from
one code to the next came out longer than stated where another device's code fell inside it. **The unit holds document
C's build**, its record current, and the Plasma's two delays saved at their defaults.

## Safe mode by keys

Play held while the batteries went in put the unit into safe mode, and a restart with no key held brought it back
to its application, tried by hand on 8 December 2026 on all four bench units of this platform, the Harmony 600,
650, 665 and 700. OK held while the batteries went in, tried by hand after it on 8 December 2026, did the same on all four.


## Firmware installed, repaired and reset from safe mode, 8 December 2026

Every step of chapter 12 on the unit's 0.2, the version the libraries support on a Harmony 600, each from safe mode,
entered by hand with Play held while the batteries went in, since the install rail does not admit 0.2 from its application, though its status byte handler is read; each with its
dry run first. The lab's `work/h600-install-run/` holds the journals.

* **The install**, `install-firmware.ts --unit h600 --file harmony-600-0.2-8cf8422a.zip --commit`: the staged copy, a
  0.2 that verifies, kept; the 0.2 staged and read back identical, the status byte set and the remote restarted into
  its application; **the firmware read back out of the processor 0.2, 70336 bytes, byte for byte**, outcome `installed`.
  `check-record.ts --adopted h600` then answered that the remote holds what its record says.
* **The repair**, `reset-remote.ts --unit h600 --repair --commit`: the staged copy read as 0.2, the version the record
  states, the remote held to its record before and after, the firmware read back 0.2 byte for byte, outcome `repaired`,
  configuration kept. The first dry run got no answer to its first command, and a second answered.
* **The reset**, `reset-remote.ts --unit h600 --firmware harmony-600-0.2-8cf8422a.zip --commit`, from safe mode: the
  remote held to its record and the empty document built before the install, the 0.2 installed and read back byte for
  byte, the model's empty document written through the record, and **the store holding two saved delays**, a power on
  delay of 5 s and a delay between devices of 0.5 s, both of slot 0 and key 2; the store kept, the two cleared in one
  run of 8 writes read back as predicted, and the store then holding no delay. Outcome `reset`; the screen showed the
  empty configuration afterwards, seen at the bench.

**The unit holds 0.2 and the empty configuration, its record current, and no saved delay.** Held by
`packages/bench/test/harmony-600-650-700/install-600-665-runs.test.ts`.
