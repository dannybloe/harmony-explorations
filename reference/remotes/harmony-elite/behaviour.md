# Harmony Elite: behaviour

How a Harmony Elite behaves for the person holding it. What activities and device mode are, on every Harmony,
is [how a Harmony works](../../how-a-harmony-works.md).

**It drives its hub.** A remote of this generation that is paired with a hub sends the hub the requests it would
otherwise run itself, so a key press or an activity becomes a request the hub carries out; it asks the hub for
the time, takes its configuration and its firmware through the hub, and can still send infrared from a blaster
of its own, [the remote and the hub](../../architectures/harmony-touch/remote-and-hub.md#how-a-remote-drives-its-hub)[^t-remote-hub].
That is read in the engine of the remotes' image, whose descriptor names skin 111 and whose production build the
Elite reports, not on a running Elite[^t-remote-hub][^t-touch-package][^r-elite-sysinfo].

**It takes its setup from its hub.** A unit reported mode 4, a remote provisioned from a hub, and held a stored
configuration[^r-elite-reads]; what that mode means, a remote that asked its hub for the hub's setup and adopted
it, is [the provisioning modes](../../architectures/harmony-touch/hub/provisioning.md#being-provisioned-and-the-modes)[^t-hub-provisioning][^t-remote-hub].

**The Touch's behaviour is not assumed.** How a Touch enters device mode, its menu and its key combinations were
read in the screens a Touch runs, and the Elite runs another set, [display.md](display.md)[^t-touch-keys].

## Not checked

* How device mode is entered and left, the screens on start, on the cable and with a low battery, the help and
  the timers[^unchecked].
* Whether a paired Elite sends any infrared from its own blaster, and when[^unchecked].

[^t-remote-hub]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_remote_and_hub.py)
[^r-elite-reads]: Measured on a unit. The two reads its request channel carries for this model: the provisioning information, which stated mode 4, and the tags of its stored configuration, which named a stored set.
[^t-hub-provisioning]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^t-touch-keys]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_keys.py)
[^t-touch-package]: Stated by Logitech. [The test](../../../tests/harmony_touch/test_harmony_touch_image.py)
[^r-elite-sysinfo]: Measured on a unit. Its identity file `/sys/sysinfo`, read over the cable with one open, one read and one close of the file protocol.
[^unchecked]: Not checked.
