# Harmony 555: display

A monochrome screen; its raster is the architecture's, 96 by 64 pixels, read in configurations of the
platform.[^unchecked]

## The panel

<!-- generated:display -->
| field | value | from |
|---|---|---|
| raster | 96 by 64 pixels | `SCREEN_SIZES` in `packages/config/src/screens/render.ts`, measured from the configurations' full screen pictures |
| raster on the drawing | no drawing of this model exists yet | `REMOTES` in `packages/silhouettes/bin/remotes.ts` |
| panel | monochrome | `packages/base/src/models.ts` |
| touch | no | `packages/base/src/models.ts` |

Generated from `packages/config`, `packages/usb` and the model folders' rows by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## Not checked

* The panel's size and its backlight, and whether the raster is the architecture's on this model, measured
  by a picture of its own.[^unchecked]

[^unchecked]: Not checked.
