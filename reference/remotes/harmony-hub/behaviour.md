# Harmony Hub: behaviour

How a Harmony Hub behaves. Nobody holds a hub: what activities and device mode are, on every Harmony, is [how a
Harmony works](../../how-a-harmony-works.md), and on a set they are the paired remote's to show and the hub's to
carry out, [the remote and the hub](../../architectures/harmony-touch/remote-and-hub.md)[^t-remote-hub].

**What it does on its own**, each read in its image and described on the hub's pages: it answers on the home
network as soon as it has an address, before it belongs to anyone, [the network](../../architectures/harmony-touch/hub/network.md#what-listens)[^t-hub-network];
it shows its state on its status light, [display.md](display.md)[^t-hub-hardware]; and it updates its own
firmware, [provisioning](../../architectures/harmony-touch/hub/provisioning.md#updating-its-own-firmware)[^t-hub-provisioning].

## Not checked

* Any of it on a unit, and what it does when it loses its network or its remote[^unchecked].

[^t-remote-hub]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_remote_and_hub.py)
[^t-hub-network]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^t-hub-hardware]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^t-hub-provisioning]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^unchecked]: Not checked.
