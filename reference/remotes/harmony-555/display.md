# Harmony 555: display

A monochrome screen; its raster is the architecture's, 96 by 64 pixels, read in configurations of the
platform.[^unchecked] The drawing gives it the Harmony 525's glass, since the face is the 525's line drawing,
[keys.md](keys.md).

## The panel

<!-- generated:display -->
| field | value | from |
|---|---|---|
| raster | 96 by 64 pixels | `SCREEN_SIZES` in `packages/config/src/screens/render.ts`, measured from the configurations' full screen pictures |
| raster on the drawing | 96 by 64 | `h555.ts`, which must agree with the row above |
| panel | monochrome | `packages/base/src/models.ts` |
| touch | no | `packages/base/src/models.ts`, and `touch` on the drawing's screen is no |

Generated from `packages/config`, `packages/usb` and the drawing by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## Not checked

* The panel's size and its backlight, and whether the raster is the architecture's on this model, measured
  by a picture of its own.[^unchecked]

[^unchecked]: Not checked.
