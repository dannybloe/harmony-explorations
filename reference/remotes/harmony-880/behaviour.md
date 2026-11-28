# Harmony 880: behaviour

How a Harmony 880 behaves for the person holding it. What activities and device mode are, on every Harmony, is
[how a Harmony works](../../how-a-harmony-works.md).

**Nothing about the 880's behaviour has been watched on a unit.** It runs the Harmony 885's application, the
same 64 KiB but for the skin, so what the 885's [behaviour page](../harmony-885/behaviour.md) reads in the
firmware holds for it by the build: device mode, the silence before the codes that switch a device, a held key,
the built in configuration it runs when its own fails the check at start, and the three keys that restart
it.[^t-harmony-880][^t-885-start] **The three keys are Power, OK and 0 on an 880 too**, scan codes 2, 33 and 32,
by the codes its keys raised on a unit, [keys.md](keys.md).[^t-880-keys-u][^t-885-end]

## Not checked

* Everything a unit would show: the screens on start, on the cable and with low batteries, the help, the timers,
  and whether the three keys held restart it as read.[^unchecked]

[^t-harmony-880]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_880.py)
[^t-880-keys-u]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_880_pressed_keys.py)
[^t-885-start]: Read in the firmware. [The test](../../../tests/harmony_880_885/test_harmony_885_start_check.py)
[^t-885-end]: Read in the firmware. [The test](../../../tests/harmony_880_885/test_harmony_885_write_end.py)
[^unchecked]: Not checked.
