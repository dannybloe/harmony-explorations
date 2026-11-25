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

## Not checked

* The panel's size and colour depth, its backlight, and whether the raster is the architecture's on this model,
  measured by a picture of its own.[^unchecked]
* What the screen shows: the ordinary screen, the status screens and whether it shows a clock.[^unchecked]

[^unchecked]: Not checked.
