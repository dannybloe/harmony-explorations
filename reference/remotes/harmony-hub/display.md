# Harmony Hub: display

**The hub's firmware drives no screen**: its one hardware program drives no panel, and the screens a person sees
are drawn by a paired remote, with a program the hub has not[^t-hub-hardware][^t-remote-hub]. What the hub shows instead is **one coloured status light**, moved through a small set of
states, idle, no configuration, pairing, downloading, on USB power and the rest, by what happens to it, [the
hub's hardware](../../architectures/harmony-touch/hub/hardware.md#the-status-light-and-the-system-commands)[^t-hub-hardware].

## The panel

<!-- generated:display -->
| field | value | from |
|---|---|---|
| raster | none: its firmware drives no keys and no screen | `REMOTES` in `packages/silhouettes/bin/remotes.ts` |
| raster on the drawing | nothing to draw | `REMOTES` in `packages/silhouettes/bin/remotes.ts` |
| panel | none | `REMOTES` in `packages/silhouettes/bin/remotes.ts` |
| touch | none | `REMOTES` in `packages/silhouettes/bin/remotes.ts` |

Generated from `REMOTES` in `packages/silhouettes/bin/remotes.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## Not checked

* The light's colours per state, on a unit[^unchecked].

[^t-remote-hub]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_remote_and_hub.py)
[^t-hub-hardware]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^unchecked]: Not checked.
