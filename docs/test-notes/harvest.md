# The harvest: which Logitech compile answers what

Every configuration Logitech's service compiled for this project to a setup we chose, indexed by the infrared
family and by the feature it holds, with the model it was compiled for and where it is filed. A compile is
Logitech's output, so its bytes stay in the lab; this file carries names and numbers only, so that nothing
gathered is findable only there. How the calls that made them go is
[the calls, in order](../../reference/logitech/data-model/calls.md); which account records they were made on
is [the test accounts](accounts.md), and this file names no record.

A compile is named by its fixture name where it has one, the name `tests/lab.py` and `packages/lab` register
it under, and otherwise by its path under the lab's `work/`. **Models**: the Harmony One is skin 54, the 600 is
71, the 650 is 72, the 700 is 66, the 300 is 79 and the 350 is 104.

## Where the compiles are filed

| folder | made by | what each holds |
|---|---|---|
| `work/harvest/<label>/` | `packages/remote/bin/harvest.ts`, devices put on an empty record, compiled and taken off again | `compile-NNN.zip` and its two files, `manifest.json` naming every device by its catalogue id with the compile's check, and every reply under `replies/` |
| `work/harvest/lists/` | `packages/remote/bin/harvest-list.ts` | the device list of the family harvest, one catalogue device per family the composer could not write, 548 devices over 641 families, largest family first |
| `work/setups/<label>/` | `packages/remote/bin/build-setup.ts`, a setup put on a record and left there | `compile.zip` and its two files, `compile-check.json` with the devices and activities counted, and every reply |
| `work/myharmony/compiled*/` | the lab's first client, before the repository's | the calibration compiles and the phase 7 pair |
| `reads/20260824-protocols/`, `reads/20260824T2015Z-protocols-2/`, `reads/20260824T2100Z-protocols-3/` | the same | the three protocol compiles, each beside `catalogue-commands.json`, the commands of its devices as the catalogue states them |
| `work/myharmony/responses/20261002-power-hold*/` | the same | the power hold compiles, each beside the devices added and the compile's replies |

A harvest compile's file inside its folder is always `compile-NNN-Result.EzHex` and a setup's
`compile-Result.EzHex`, so a registered compile is a copy under its own name; the copies were matched to these
folders by their digests.

## The route, one pair of devices per model

The same two catalogue devices, the Denon AVR-X4800H and the LG OLED65G26LA, with no activity, so that the
models' compiles can be laid side by side.

| model | compile | holds |
|---|---|---|
| Harmony One | `harvest_one_two_devices`, `work/harvest/first-run/compile-001` | the two devices, counted |
| Harmony 650 | `harvest_650_two_devices`, `work/harvest/check-650/compile-001` | the two devices, counted |
| Harmony 700 | `work/harvest/check-700/compile-001` | the two devices, counted; a first attempt never left `Compiling` and is in the manifest's `stuck` list |
| Harmony 600 | `work/harvest/check-600-logitest/compile-001` | not the pair: the record's own two devices under the names MyHarmony gave them, `Denon AV Receiver` and `LG TV`, and one activity; it has no manifest. `work/harvest/check-600/` holds an add and a removal of the pair with no compile, and the 600's identity read before MyHarmony was used |
| Harmony 300 | `work/harvest/check-300/compile-001` | the two devices, by name |
| Harmony 350 | `work/harvest/check-350/compile-001` and `compile-002`, `work/harvest/check-350-retry/compile-001` | the pair hung and was split, so the first folder holds the Denon alone and the LG alone; the retry compiled the pair together, and its folder also holds the 350's configuration read off it after a sync from MyHarmony |
| Harmony 350 | `work/harvest/check-350-eight/compile-001` | eight devices of any type, four televisions among them, by name: the 350's most per compile |

A 300 or 350 compile is checked by device names alone, since the container reader did not count their devices
when these were made. `work/harvest/check-650-after-refusal/compile-001` is the Harmony 650 with the Denon
alone, compiled after the family harvest's refusals, and `work/harvest/check-one-after-refusal/` is the One's
record refusing the Denon at the same point, with no compile.

## By infrared family

### The family harvest, on the Harmony One

`work/harvest/families-one/`, one record, compiled three times before the service refused further adds; the
incident is [the blocked serial](accounts.md#the-blocked-serial).

| family | device | compile |
|---|---|---|
| `GoVideoO1 32 Bit` | Samsung Samsung Test Device 3 | `harvest_one_families_1`; its check failed, the name not found in the file, and a first attempt is in `stuck` |
| `Philips 13 Bit`, `Philips Hurd 16 Bit LongToggle` | Philips 70FA930/00S | `harvest_one_families_2` |
| `GoVideo 32 Bit`, `GoVideo 32 Bit 2` | Samsung LNR408DX | `harvest_one_families_2` |
| `Microsoft 30 Bit` | Gemini TestQuhd | `harvest_one_families_3` |
| `Sony 20 Bit` | Sony RDR-GXD500 | `harvest_one_families_3` |
| `Pioneer 32 Bit Dual` | Pioneer VSX-90TXV | `harvest_one_families_3` |
| `LG 32 Bit` | Rosen Aviation 0602-2XX-8 | `harvest_one_families_3` |

**Not compiled**: the Kogan KASBR21DETA, for `Toshiba 32 Bit`, broke the compile on its own and is the
manifest's one `failed` device. Ten devices did not resolve to exactly one search match and were left out,
each for its family: `Galaxis 16 Bit Quad Toggle`, `Philips 65 Bit`, `Saitek 11 Bit`, `Telsey 18 Bit`,
`RCA LF 24 Bit`, `Samsung 26 Bit`, `Thule 13 Bit Toggle`, `Roku IP`, `Sonos IP`, and `LifesizeIconA 17 Bit
Toggle`, `LifesizeIconB 17 Bit Toggle` and `HP 36 Bit Quad` on one device. Every other family of the list
has no compile.

### The protocol compiles, on the Harmony One

The three compiles of `reads/2026082*-protocols*/`, sections 160 to 163, each fifteen or ten devices on one
record. The families are the ones `catalogue-commands.json` beside each compile names for its devices. Five
devices are in all three and carry no family of their own here: Sony Playstation 3 (`Logitech 24 Bit`),
Motorola vip 1853 (`Kreatel IP 22 Bit`), Plex Player and LG OLED65G26LA (`Toshiba 32 Bit`) and Denon
AVR-X4800H (`Sharp 15 Bit 2`, `Sharp 48 Bit 2`).

| family | device | compile |
|---|---|---|
| `Memorex 32 Bit` | Toshiba 20VL44G2 | `20260824-protocols` |
| `Microsoft 30 Bit` | Microsoft MS-1039 | `20260824-protocols`, `-protocols-3` |
| `JVC 16 Bit`, `Panasonic 16 Bit`, `Sharp 48 Bit`, `Sony 15 Bit` | JVC A-X5 | `20260824-protocols` |
| `Pioneer 32 Bit`, `Pioneer 32 Bit 2`, `Pioneer 32 Bit Dual` | Pioneer CLD50 | `20260824-protocols` |
| `PioneerO1 32 Bit`, `PioneerO1 32 Bit Dual` | Pioneer DV-37 | `20260824-protocols` |
| `MemorexV2 32 Bit`, `MemorexV2 32 Bit Dual` | Pioneer CLD-V880 | `20260824-protocols` |
| `Sony 12 Bit`, `Sony 20 Bit` | Sony CMT-ED2 | `20260824-protocols` |
| `Magnavox 13 Bit` | Samsung CB-5322A | `20260824-protocols` |
| `JerroldO1 16 Bit` | Motorola X4S2000 | `20260824-protocols` |
| `Sharp 15 Bit` | Denon AVR-A1 | `-protocols-2` |
| `Samsung 16 and 20 Bit` | Samsung BD-D5100 | `-protocols-2` |
| `Thomson 12 Bit Toggle` | Thomson 14MG115 | `-protocols-2` |
| `Galaxis 16 Bit Quad Toggle` | Microsoft VIP2250 | `-protocols-2` |
| `Philips Hurd 16 Bit LongToggle` | Yamaha DVD-S501 | `-protocols-2` |
| `RCAV1 LF 24 Bit` | Thomson 32FA3103W | `-protocols-2` |
| `Philips RC5 13 Bit Toggle` | Samsung CT8685 | `-protocols-2` |
| `Samsung 38 Bit` | Samsung BDC8000 | `-protocols-2` |
| `Short 11 Bit 2` | Thomson 21MS56F | `-protocols-2` |
| `MitsubishiO1 Dual 8 16 Bit` | Samsung CX-348ZME | `-protocols-2` |
| `Philips RECS80 11 Bit` | Thomson 25DT66H | `-protocols-3` |
| `Videocrypt 11 Bit Toggle` | Thomson 28DG57H | `-protocols-3` |
| `PanasonicV2 48 Bit` | Yamaha DSP-A592 | `-protocols-3` |
| `Saitek 11 Bit` | Nintendo Wii | `-protocols-3` |

`20260824-protocols` also holds a Denon AVR-28, `Sharp 15 Bit 2` and `Sharp 48 Bit 2` again.

### The power hold compiles, on the Harmony 650 and 700

`work/myharmony/responses/20261002-power-hold*/`, sections 306 to 308. The families are those of each device's
code set in the copy of Logitech's device database, found by the device id `adddevice-*.txt` records, not read
off the compile.

| family | device | model | folder |
|---|---|---|---|
| `PanasonicV2 48 Bit` | Panasonic TX-29AK40F | 650 | `20261002-power-hold` |
| `Toshiba 32 Bit` | Knoll HDP-1100 | 650 | `20261002-power-hold` |
| `PanasonicV2 48 Bit` | Panasonic TX-P42GT30E | 700 | `20261002-power-hold` |
| `JVC 16 Bit` | JVC DLA-HD10KU | 700 | `20261002-power-hold` |
| `Magnavox 13 Bit` | Barco 6300 | 700 | `20261002-power-hold` |
| `Memorex 32 Bit` | Dell 2300MP | 650 | `-power-hold-2` |
| `Technics 22 Bit` | Panasonic TX-28A1U | 650 | `-power-hold-2` |
| `Pioneer 32 Bit`, `Pioneer 32 Bit Dual` | Pioneer DEH-P47DH | 700 | `-power-hold-2` |
| `Philips RECS80 11 Bit` | Mivar 14 M3 TVD | 700 | `-power-hold-2` |
| `Thomson 12 Bit Toggle` | Thomson DSI-4400 | 700 | `-power-hold-2` |
| `PanasonicV2 48 Bit` | Panasonic TH-42PA30, Panasonic CS-29FJ20S, Quasar SP2717T | 700 | `-power-hold-3` |
| `PanasonicV2 48 Bit` | Panasonic TX-D37LT84F | 700 | `-power-hold-4` |
| `Sony 12 Bit`, `Sony 15 Bit`, `Toshiba 32 Bit` | Sony KE-50MR1E | 700 | `-power-hold-4` |
| `Philips RECS80 11 Bit` | Thomson 25DT60H | 700 | `-power-hold-4` |

### The setup compiles

The setups of `work/setups/` are built for a feature, so their families repeat: the families below are those of
the code set the copy of Logitech's device database holds under each device's model name, the last
`GetDevicesInAccount` reply of the folder naming the devices, not read off the compile.

* **The Harmony 650's seven devices**, in every `h650-*` folder that holds a compile and in
  `20261123-h650-activity-steps`: LG
  OLED65G26LA, KPN TV6000COK, Plex Player and Ligawo 3090063 (`Toshiba 32 Bit`), Panasonic TX-P42GT30E
  (`PanasonicV2 48 Bit`), Denon AVR-X4800H (`Sharp 15 Bit 2`, `Sharp 48 Bit 2`) and Sony DAV-C540 (`Sony 12
  Bit`, `Sony 15 Bit`, `Sony 20 Bit`).
* **The Harmony 350's**, `h350-stepped` and `h350-test`: the same seven, with a Philips 55POS9002 (`Philips
  Hurd 16 Bit LongToggle`, `Philips RC5 13 Bit Toggle`) in the first and a Knoll HDP-1100 (`Toshiba 32 Bit`)
  in the second.
* **The Harmony 300's**, `h300-dvdr`: LG OLED65G26LA and KPN TV6000COK (`Toshiba 32
  Bit`), Denon AVR-X4800H and a Panasonic DMR-E100H (`PanasonicV2 48 Bit`).
* **The Harmony One's steps setup**, `20261123-one-activity-steps-account2`: the ten devices of
  `-protocols-3` above. Its Nintendo Wii has no code set under that model name in the copy, where the protocol
  compile's catalogue names `Saitek 11 Bit`, so two entries share the name and which one the setup holds is
  not settled here.
* `touch-full` is a save with no compile, below.

So the setup compiles add no family the protocol and family compiles lack; what they add is the same
families under other devices and other models.

## By feature

Each row names the compile that holds the feature and, where there is one, the compile of the same record just
before the change, which is its control. The
Harmony 650's setup compiles are all of one record holding the seven devices of `packages/remote/setups/h650-start.json`,
and from the start their Kodi kijken holds the HDMI switch in a pass through role and no other.

| feature | model | compile | the compile before it | written up |
|---|---|---|---|---|
| devices with no activity | One, 650, 700, 300, 350 | the route compiles above | none | section 337 |
| a known setup, three devices and two activities | One, 600 | `calibration_one`, `calibration_h600` | none | section 132 |
| one device added, nothing else changed | One | `phase7_after` | `phase7_before` | section 174 |
| favourite channels, plain | One | `calibration_favchannels` | `calibration_one` | section 154 |
| favourite channels, a leading zero | One | `calibration_favzero` | none | section 156 |
| favourite channels over two pages, on two devices | 650 | `h650_favourites_config` | `h650_sequence_config` | section 344 |
| favourite channels saved on a device's own map | 350 | `work/setups/h350-test/`, two compiles, both after the save | none | [button maps](../../reference/logitech/service.md#button-maps): accepted and compiled into nothing |
| a sequence on its own, on a key | 650 | `h650_sequence_config` | `h650_options_config` | section 343 |
| a sequence in the whole test setup | 650 | `h650_test_config_clean` | `h650_test_config` | section 349 |
| steps at an activity's start and end | 650 | `h650_steps_config` | `h650_test_config_clean` | `packages/config` tests that read it |
| the same steps | One | `one_steps_config` | none | the same |
| keep a device on between activities, an activity saved as Custom | 650 | `h650_options_config`, synced by MyHarmony and read off the remote | `h650_start_config` | section 340 |
| Remote Assistant off | 650 | `h650_assistant_off_config` | `h650_favourites_config` | section 345 |
| tilt sensor off | 650 | `h650_tilt_off_config` | `h650_assistant_off_config` | section 346 |
| the whole test setup | 650 | `h650_test_config` | none | section 349 |
| the stored power on order, after one activity saved again unchanged | 650 | `work/setups/h650-power-order/3-after-resave/` | `work/setups/h650-power-order/1-as-it-is/` | [compiling](../../reference/logitech/service.md#compiling) |
| a power press held for a stated time | 650, 700 | `h650_power_hold_compile`, `h650_power_hold_compile_2`, `h700_power_hold_compile` to `h700_power_hold_compile_4` | none | sections 306 to 308 |
| a device of type 34, a DVD recorder | 300 | `h300_dvdr_config` | none | [the 300's records](accounts.md#the-harmony-300s-and-350s-records-on-selector-1) |
| an input held and stepped, the television on a display role alone | 350 | `h350_stepped_config` | none | the same: it holds no activity |
| the same input, the television also changing channels | 350 | `h350_held_input_config` | `h350_stepped_config` | the same |
| the 350's most devices, eight, and one activity | 350 | the same two compiles, `compile-Result.EzHex` being the one the build from nothing is compared with | none | their compile check counts no activity, as for every compile of this family |

**Not registered under a name**: `work/setups/h650-test-2/` and `h650-test-3/` are two compiles of the 650's
test setup between `h650_test_config` and `h650_test_config_clean`; `h650-test/` and `h650-test-4/` are the
compiles filed with those two, matched by when each was filed and not by their bytes, all four counting seven
devices and five activities. And `work/setups/h650-start/` holds the
starting setup's compile that the service dropped, `ErrorCode` 3 from `DeEncrypt` after 55 polls, with no file;
the starting setup was then synced by MyHarmony and read off the remote as `h650_start_config`.
`work/setups/h650-options/` and `work/setups/touch-full/` are saves with no compile. The One's steps compile's
check names five devices and three activities missing: it was run with the 650's test setup's names against
the One's record, which holds ten devices of its own, so it says nothing about the file.

## Not checked

* Whether every compile in the lab is listed here: the folders above were walked, and a compile filed elsewhere
  by hand would not be.
