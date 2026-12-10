# Harmony 885: features

What a Harmony 885 can be set up to do: how many devices it holds, how it learns a code it does not know,
and what Logitech's service still does for it.

## Capabilities

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 17 | 15 | 16 | yes | yes | no | no |
| 39 | 15 | 16 | yes | yes | yes | no |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**At most 15 devices** is both the community comparison table's figure and Logitech's own: its live
service states 15 for the Harmony 880, and the two sources agree on it.[^s131] No configuration read holds
that many, so the limit is stated and not demonstrated.[^s136b]

## Favourite channels

**The firmware sends a favourite channel as digits**, through the same number sender the Harmony One and the
Harmony 600, 650 and 700 have, [state](../../config-format/state.md#base-slot-16-the-number-sender).[^t-885-number-sender]
None of the contributed Harmony 880, 885 and 880 Pro configurations holds a favourite channel; a Harmony 720
configuration on the same firmware, compiled by Logitech, holds one number sender and twenty four lists that
hand it a number, which read as its favourite channels and are an example a writer has.[^t-885-number-sender-corpus]
**Of two Harmony 885 configurations read off units, one holds two number senders and forty three such
lists**, in the 720's shape, and the other none, so an 885 carries favourite channels when its account has
them, and that configuration is a second example; that its keys reach those lists is inferred and not
checked.[^t-885-unit-config][^unchecked] This said no Harmony 880 or 885 configuration read holds a favourite
channel<!--superseded--> until one was read off a unit.[^t-885-unit-config]

## Learning a code

**A code the remote learns from an original remote is not stored as it was learned.** The Harmony 880's
manual describes the remote uploading the signal over its cable to Logitech's web site, which looks for a
matching pattern in its database: a match is converted to a compact form, and a miss is stored in its
original format. So the choice of encoding was made on Logitech's server and not on the remote.[^s42] Where
the sensor is, is in [hardware.md](hardware.md).

**Its application 4.4 carries the session the Harmony 650 learns through**, `0x70`, reports opening `0x90` and a
sequence, and `0xF0 0x70` for the stop, [learning a code](../../architectures/harmony-880-885/usb.md#learning-a-code).[^r-arch8-learn]
Where a report states its length, and so whether the 650's reader takes them, is not read, and no learn has been
sent to an 885.[^unchecked]

## Logitech's service

**Logitech's live service has skins 15 and 17 switched off**: its product table carries an enabled flag,
true for eighteen skins, and neither of these is among them. It also checks a remote's serial number and
refuses one it does not know, which it did for a Harmony 880.[^s136] So the service compiles no
configuration for this model from here.

## Not checked

* Anything a person sets up on a unit: activities, sequences, favourite channels.[^unchecked]

[^s131]: Stated by Logitech, by their service. [Section 131](../../../archive/findings.md#s131)
[^s136b]: Measured in configurations. [Section 136](../../../archive/findings.md#s136)
[^s42]: Stated by Logitech, in the manual. [Section 42](../../../archive/findings.md#s42)
[^s136]: Stated by Logitech, by their service. [Section 136](../../../archive/findings.md#s136)
[^unchecked]: Not checked.
[^t-885-number-sender]: Read in the firmware. [The test](../../../tests/harmony_880_885/test_harmony_885_number_sender.py)
[^t-885-number-sender-corpus]: Measured in configurations. [The test](../../../tests/harmony_880_885/test_harmony_885_number_sender.py)
[^t-885-unit-config]: Measured in configurations. [The test](../../../tests/harmony_880_885/test_harmony_885_bench_reads.py)
[^r-arch8-learn]: Read in the firmware. Application 4.4: `0x70` sets the command state to 5 at `0x158CA`, each report opens with `0x90` and the sequence at `0x10B40`, and state 7 answers `0xF0 0x70` at `0x15E6C`.
