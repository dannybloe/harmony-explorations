# Harmony 665: display

A colour screen with no touch, between the four keys that flank it and above the three below it, as on the
Harmony 700, [keys.md](keys.md). Its raster is the architecture's, read in configurations of the platform; that
this model's panel is the same is not measured.[^unchecked]

## The panel

<!-- generated:display -->
| field | value | from |
|---|---|---|
| raster | 128 by 128 pixels | `SCREEN_SIZES` in `packages/config/src/screens/render.ts`, measured from the configurations' full screen pictures |
| raster on the drawing | 128 by 128 | `h665.ts`, which must agree with the row above |
| panel | colour | `packages/base/src/models.ts` |
| touch | no | `packages/base/src/models.ts`, and `touch` on the drawing's screen is no |

Generated from `packages/config`, `packages/usb` and the drawing by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## What its configuration draws

**Logitech's configuration for a 665 holds the Harmony 650's tables in the four places read**, in the one compile of
a 665 here, the configuration a unit held; the state variables' addresses are not read:[^t-harmony-665-compile]

* the firmware's own fourteen screens at the front of the screens, as on the 650, and **none of the Harmony 700's
  charging frames**, nor its "Please charge your remote";
* the 650's mode 0, the screen an empty activity key opens, whose key list is the 650's byte for byte; its text is
  not read, since the compile is in Dutch;
* the 650's wiring, the event map, the timers, the start up lists and the parameter block, byte for byte;
* the 650's colour look of 2026 on its device pages, menus and activity screens, all eleven of its pictures.

So a configuration built for a 665 takes the 650's tables with skin 75 in its model record, and an empty one is the
empty 650's but for that byte and the checksum.[^t-harmony-665-compile] What the remote then shows has not been
seen.[^unchecked]

## Not checked

* The panel's size and colour depth, its backlight, and whether the raster is the architecture's on this model,
  measured by a picture of its own.[^unchecked]
* What the screen shows: the ordinary screen, the status screens and whether it shows a clock.[^unchecked]

[^t-harmony-665-compile]: Measured in configurations. [The test](../../../packages/config/test/families/harmony-600-650-700/harmony665.test.ts)
[^unchecked]: Not checked.
