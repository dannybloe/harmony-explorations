# Harmony Touch: hardware

What is inside, as far as anything here can say. The hardware facts are what its firmware image installs and
configures, the fields its identity file states, and Logitech's manual; nothing here comes from opening one.

| | value |
|---|---|
| processor | TI's DA850, an ARM926EJ-S part of the DaVinci family: the board code the image's kernel carries for the Touch's codename is DA850 code, and the kernel names that core |
| memory | the image's boot loader tells the kernel to use **64 MiB**, and the remote's identity file states `ram_size 64MB` |
| other parts | an MSP430 microcontroller, a chip Logitech's driver calls CC2544, and a ClearPad touch controller, named by the files and drivers the image programs them with |
| keys | **the MSP430 reports the 27 keys** to the kernel, one bit each, read by the kernel's MSP430 driver; Home and Favorites are zones of the ClearPad touch sensor, [keys.md](keys.md#the-key-numbers) |
| on the board's I2C bus | the kernel declares a TPS6507x power controller at address `0x48`, the ClearPad at `0x20`, the MSP430 at `0x34`, an LIS3DH accelerometer at `0x19`, a DRV2605 haptic driver at `0x5A` and an STC3115 fuel gauge at `0x70`. **A declaration is what the board may carry**: the screens offer the tilt and vibration settings only when the drawing library reports the part |
| display | an ILI9340 or ILI9341 class controller, by the names the kernel registers and logs it under, on a 240 by 320 panel |
| backlights | the display's through an AP3156 backlight driver, the keys' through an LED of the TPS6507x, both set by the screens |
| power sources | the power controller's driver names five: `battery`, `cradle` (the dock), `wall_adapter`, `usb` and `usb_charge`; what the screens do on each is [display.md](display.md#charging-and-the-battery) |
| link | `link_hw usb`, `link_type hid`, `link_packet_length 64`, the 64 byte report size every Harmony here uses |
| `feature` | `Infrared`, and nothing else |
| radio | `/rf/deviceinfo` answers with an identity for Logitech's 2.4 GHz link and a list of paired devices. The identity values are a unit's and never appear here |
| cell | "an internal, lithium-ion rechargeable battery that is non-replaceable", Logitech's manual, "End-of-life Battery Disposal Instructions" |
| charging | a charging dock with a mains adapter; "a full charge takes about 2 hours. A charge lasts about 3 days"; the remote "turns on automatically" when picked up from the dock, Logitech's manual, "Charging your Remote" and the setup guide |
| waking | **any change of power source wakes the screen**, so lifting the remote from its dock does, which is the manual's "turns on automatically" |
| USB | a micro USB port, which also powers the remote while it updates; through the dock the remote is not detected by a computer, Logitech's manual, "Know your product" and the troubleshooting section |
| infrared | an IR window, used for learning from another remote, Logitech's manual, "Know your product" |

**The identity file's `feature` and the radio file do not contradict each other**: one names the model's
infrared link and the other a 2.4 GHz identity, and the remote read had nothing paired to it.

## Not known

* Which DA850 variant, the memory fitted, the flash size, and which display module is fitted.
* What the MSP430, the CC2544 and the TPS6507x do beyond what is named on this page, and whether the
  accelerometer and the haptic driver the board declares are fitted.
* What pairs with the 2.4 GHz radio.
* Infrared range, carrier limits and the number of transmitters: the manual states none.
* Size and weight.
