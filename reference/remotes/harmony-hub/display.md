# Harmony Hub: display

**A hub has no screen**; the screens a person sees are drawn by a paired remote, with a program the hub has
not[^t-remote-hub]. What the hub shows instead is **one coloured status light**, moved through a small set of
states, idle, no configuration, pairing, downloading, on USB power and the rest, by what happens to it, [the
hub's hardware](../../architectures/harmony-touch/hub/hardware.md#the-status-light-and-the-system-commands)[^t-hub-hardware].

## The panel

<!-- generated:display -->
| field | value | from |
|---|---|---|
| raster | none: a hub has no screen; the row for its architecture is its remotes' | `REMOTES` in `packages/silhouettes/bin/remotes.ts` |
| raster on the drawing | no drawing of this model exists yet | `REMOTES` in `packages/silhouettes/bin/remotes.ts` |
| panel | no record | `packages/base/src/models.ts` |
| touch | no record | `packages/base/src/models.ts` |

Generated from `packages/config`, `packages/usb` and the model folders' rows by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## Not checked

* The light's colours per state, on a unit[^unchecked].

[^t-remote-hub]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_remote_and_hub.py)
[^t-hub-hardware]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^unchecked]: Not checked.
