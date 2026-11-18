# Harmony Elite: display

**The image draws the Elite's screens with a set of its own, the Hops screens**, which it loads for skins 111 and
112 and for no other skin; a Touch runs another set[^t-touch-keys]. So what the Touch's screens show and when,
[the Touch's display](../harmony-touch/display.md), is not assumed here. The screen itself has not been read off a
unit[^unchecked].

## The panel

<!-- generated:display -->
| field | value | from |
|---|---|---|
| raster | 240 by 320 pixels | `SCREEN_SIZES` in `packages/config/src/screens/render.ts`, read in the firmware for the Harmony Touch, whose image this model runs; this model's own panel is not checked |
| raster on the drawing | no drawing of this model exists yet | `REMOTES` in `packages/silhouettes/bin/remotes.ts` |
| panel | no record | `packages/base/src/models.ts` |
| touch | no record | `packages/base/src/models.ts` |

Generated from `packages/config`, `packages/usb` and the model folders' rows by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

The raster above is the platform's row, read for the Touch; whether the Elite's panel has the same size is not
checked[^unchecked].

## What a hub paired remote's screens show

A remote that took its setup from a hub draws, besides the activity and device screens, smart home screens for
lights, blinds and the like, filled from the hub's automation document and from live requests to the hub; a
standalone remote shows none of them, [the remote and the
hub](../../architectures/harmony-touch/remote-and-hub.md#the-smart-home-screens-and-the-capability-model)[^t-remote-hub].
Those screens were read in the set a Touch runs; whether the Hops screens draw the same is not
checked[^unchecked].

## Not checked

* The panel's size, its touch sensor and its backlight[^unchecked].
* What the Hops screens show, page by page[^unchecked].

[^t-touch-keys]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_keys.py)
[^t-remote-hub]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_remote_and_hub.py)
[^unchecked]: Not checked.
