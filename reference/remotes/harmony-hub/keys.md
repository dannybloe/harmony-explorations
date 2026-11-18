# Harmony Hub: keys

**A hub has no keys of its own**: its one hardware program drives its radios, its infrared and a status light,
and no keypad[^t-hub-hardware]. The keys that make it act are a paired remote's, which hands each press to the
hub as a request, [the remote and the
hub](../../architectures/harmony-touch/remote-and-hub.md#how-a-remote-drives-its-hub)[^t-remote-hub], and the
commands an application on the home network sends, [the hub's network](../../architectures/harmony-touch/hub/network.md)[^t-hub-network].

## Every key on the drawing

<!-- generated:keys -->
No drawing of this model exists yet, so no key is listed here: the row for `harmony-hub` in `REMOTES` names none. A drawing added to `packages/silhouettes` fills this block.

Generated from `REMOTES` in `packages/silhouettes/bin/remotes.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## Not checked

* Whether the case carries a button of any kind, such as a reset[^unchecked].

[^t-hub-hardware]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^t-remote-hub]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_remote_and_hub.py)
[^t-hub-network]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^unchecked]: Not checked.
