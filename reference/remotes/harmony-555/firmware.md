# Harmony 555: firmware

The program a Harmony 555 runs. How the images are laid out and installed is the platform's, in
[the architecture's firmware page](../../architectures/harmony-5xx/firmware.md).

| image | version | what is known |
|---|---|---|
| application | 3.0 | **not the Harmony 525's 3.0**, though its descriptor names the same `Harmony Remote 0-3.0.0`: it states skin 48 and differs from the 525's image in thousands of bytes. The same image has been read off two remotes of this model. It carries a safe mode container at `0x8000` whose model record names skin 41, the Harmony 550, [the header records](../../config-format/header-records.md)[^t-harmony-555] |
| safe mode image | 2.5 and 2.6 | stored at `0x800000`; its descriptor names `Harmony Remote 4-2.5.0` on one remote and `4-2.6.0` on another, both with skin 48, so the application does not fix the safe mode build[^t-harmony-555] |

**3.0 is also the newest firmware the forum table knows for skin 48**, in the generated table in
[the README](README.md).[^x-forum-table]

## Not checked

* Anything inside either image beyond its USB descriptor, the container and the restart command's arm, which
  its stored application holds as the Harmony 525's does,
  [the platform's usb page](../../architectures/harmony-5xx/usb.md#write_misc-selector-0x0a-queues-an-entry-of-the-configuration)[^r-restart-arm].[^unchecked]
* Whether safe mode on this model destroys the application as it does on the Harmony 525; it is not to be
  entered to find out.[^unchecked]

[^t-harmony-555]: Measured on a unit. [The test](../../../tests/harmony_5xx/test_harmony_555.py)
[^x-forum-table]: Stated by a third party. [The comparison table](https://www.harmony-remote-forum.de/harmony_compare.php)
[^unchecked]: Not checked.
[^r-restart-arm]: Read in the firmware. The application stored in its flash: `WRITE_MISC` selector `0x0A`'s arm, setting the command state to `0x0B` and queueing `3F` with `0xC0` ORed with the type and the entry point and then `07 FFF5`, and the move to state `0x0C` for `07 FFF5`, the same instructions as in the Harmony 525's application 3.0.
