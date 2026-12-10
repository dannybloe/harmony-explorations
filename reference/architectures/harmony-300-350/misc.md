# Harmony 300 and 350: miscellaneous

**The rule for this file** is the model folders' rule: a note goes here only when it fits none of the
other files, and a kind of note that recurs gets a file of its own.

## Why an architecture folder for two screenless models

The two run applications that are one program but for one routine, [firmware.md](firmware.md#the-two-models-images-compared), both named by one package, one file table and so one memory map, one
product id and protocol, one container format and slot map, and one
moulding, [README.md](README.md). That is the pattern of the Harmony 600, 650 and 700, and
stating it twice would be two copies of one derivation.

## A configuration is linked for its address

Every configuration of this architecture read relinks to an address 64 KiB higher and back byte for
byte, which is the same property the other architectures' configurations have.

## A configuration names its devices

Raw slot 13 holds a metadata archive naming the devices and their commands and stating the log area's
record layout, [the metadata archive](../../config-format/container.md#the-metadata-archive), with
[the container's slots for this family](../../config-format/container.md#the-harmony-300-and-350s-slots).
Its compiler's class path says `binarizer.pepsi`, Pepsi being the name Logitech's client gives skin 78. It can be
written byte for byte from the devices' names and their command names and two numbers no file determines, each
device's `DeviceId` and the ZIP's time, [the metadata archive](../../config-format/container.md#the-metadata-archive).
