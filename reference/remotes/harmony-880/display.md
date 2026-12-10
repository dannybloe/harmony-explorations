# Harmony 880: display

A colour screen, 128 pixels wide and 160 tall, the raster of the Harmony 880 and 885's platform. What the 880
and 885 share about it, the pictures and the typeface, the device list beside the eight keys and how a page is
laid out, is the 885's [display page](../harmony-885/display.md).

## The panel

<!-- generated:display -->
| field | value | from |
|---|---|---|
| raster | 128 by 160 pixels | `SCREEN_SIZES` in `packages/config/src/screens/render.ts`, measured from the configurations' full screen pictures |
| raster on the drawing | 128 by 160 | `h880.ts`, which must agree with the row above |
| panel | colour | `packages/base/src/models.ts` |
| touch | no | `packages/base/src/models.ts`, and `touch` on the drawing's screen is no |

Generated from `packages/config`, `packages/usb` and the drawing by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

| | value |
|---|---|
| resolution | 128 by 160, the largest picture any screen program draws[^s129] |

**Eight keys beside the screen, four on each side**, as on the 885: pressed on a unit, they raise the numbers the
885's raise, 5 to 8 on the left and 45, 46, 48 and 44 on the right, top to bottom, [keys.md](keys.md).[^t-880-keys-u]

## Not checked

* The panel's size, its colour depth as the panel shows it, its backlight, and anything a unit's screen
  showed.[^unchecked]

[^s129]: Measured in configurations. [Section 129](../../../archive/findings.md#s129)
[^t-880-keys-u]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_880_pressed_keys.py)
[^unchecked]: Not checked.
