# Harmony 665: behaviour

How a Harmony 665 behaves for the person holding it. What activities and device mode are, on every
Harmony, is [how a Harmony works](../../how-a-harmony-works.md).

## After a firmware install, a repair or a reset

* **An install from the application and a repair from safe mode**, entered by hand, each end with the remote back
  in its application on 0.5, the firmware read out of the processor that image byte for byte, and the configuration
  still as its record says; **a reset** ends on the empty configuration's screens, seen at the unit[^t-install-600-665].
* **Once the screen did not go dark.** Off the cable, with a configuration whose light goes off after 10 seconds and
  whose glow time is 20, the screen stayed lit before an install, and went dark again as it should after the install's
  restart, the configuration unchanged. No cause is known[^r-665-lit].

## Not checked

* Everything a unit would show: the screens on start, on the cable and with low batteries, the help, the
  timers, and how device mode is entered and left.[^unchecked]
* What follows a write, a sync or a restart, beyond the firmware steps above.[^unchecked]
* Why the screen stayed lit, above; the remote's memory was not read while it did.[^unchecked]

[^unchecked]: Not checked.
[^t-install-600-665]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/install-600-665-runs.test.ts)
[^r-665-lit]: Measured on a unit. A Harmony 665 holding a build whose document states a glow time of 20 seconds, with the light off at 10 seconds and the glow time at 20 in the build's firmware timers: off the cable the screen stayed lit, seen at the unit; after an install's restart it went dark again, the configuration found as its record says.
