# Harmony 600: behaviour

What the remote does in use, as a person holding it sees it. The operating concept, activities and
device mode, is [how a Harmony works](../../how-a-harmony-works.md), and this page does not restate it;
it says how the 600 does it. Much of what is seen on this architecture is seen on the Harmony 650,
whose [behaviour.md](../harmony-650/behaviour.md) carries it; a row here is the 600's own.

The 600 plays no click on a key or a screen key: its architecture has no tone instruction.

## Device mode, in and out

The manual describes each step, on the pages named.

| | how |
|---|---|
| in | **the centre key below the display**, under the word "Devices". There is no Devices key: the manual's button table lists every key and none is called Devices. The manual: "you select devices by pressing the center button below Devices", pages 5 and 6 |
| choosing a device | a list of devices, chosen with the arrows and the side keys, four to a page, page 9 |
| a device's page | that device's commands on the screen and its own keypad map, page 9; the keypad map is the device's own screen record |
| out | the centre key again, which then reads "Activity": "press the center button to return to Activities", page 9 |

The manual: "In some cases, you may want to control a device individually. You can use the device
feature of the Harmony 600 to control devices one-by-one."

## Starting, switching and ending activities

* An activity key starts its activity, or More Activities and a side key, and the remote "will take care
  of powering on the needed devices, and powering off the ones not needed", page 7 of the manual. All Off
  "turns off all the devices in the current Activity", page 5.
* A changed variable fires every transition that matches it, and a fired write fires its own: the routine
  that walks the transitions and both setters are byte for byte the 650's in the 600's 0.2 image.
* **A configuration runs as its file states.** Every infrared frame is the device and command the file
  sends at that step, volume to an amplifier and channels to a set top box also after a visit to another
  device's pages; and the delays the file states hold, every gap between a device's power and its next
  command at least that device's power on delay.
* **A key pressed while an activity starts from everything off sends nothing, then or later**: the keys are
  not held, and the first that sends comes some two seconds after the last device's wait has run out: about
  2.3 s after the delay between commands of the device whose input was sent last, with that delay at 0.1 s
  and at 1.5 s, and about 2.4 s after an amplifier's wait after an input change of 4.0 s. **Pressed while the
  activity already runs and its key is pressed again**, which sends the inputs and the start's steps again
  and no power code, the keys pressed meanwhile are sent, back to back, about 0.21 s apart, as soon as the
  remote can. A Harmony 650 on 0.2 drops the keys of a start the same way. This is seen on a remote and not
  read in the firmware; why the two cases differ is not known.
* **"Turning system off"**, the Off screen, shows briefly on All Off when the configuration states model
  number 71, the number the remote reports, and not on leaving the cable, also not when the cable is pulled
  straight after a restart. With a configuration stating 73 it shows neither on leaving the cable nor on All
  Off, whether the mark it waits for is at 1 or at 0, and that includes one differing from the 71
  configuration in that byte, its build time and its checksum alone. So the model number the configuration
  states decides it; how the remote reads the number is not known, since the 0.2 build's section seeker is
  never asked for it.

## Help

Help resends what the running activity needs and asks "Did that fix the problem?"; held for five seconds
it opens advanced help, where the delay between devices is changed on the remote, pages 8 and 22 of the
manual.

**A delay saved on the remote wins over the configuration's at every start.** The configuration copies a
value saved for a device over its own at start, so a power on delay raised in the configuration is not
heard while the remote holds a saved value for that device. The copy is the configuration's own program,
so a configuration that does not carry it runs its own delays: one with a delay between devices of 0.5 s
ran that delay while the remote held a saved inter device delay of 1.5 s, and no gap took the saved value.
The store itself is [features.md](features.md) and [memory.md](memory.md).

## After a write, a restart or a rejected configuration

* A configuration block written back unchanged leaves the remote on the bus with no restart, since this
  architecture does not run its configuration in place.
* A whole write with the cache drop and the restart lands, and the remote runs it after the restart.
* The write's restart seeds the state variables from the file: a variable read over USB afterwards holds
  the value the configuration starts it at.
* On the cable the configuration's state variables are **live**: the clock in variables 0 to 6 ticks
  between two reads, and a variable reads the value its configuration starts it at, from `0xE10` on build
  0.2.
* A configuration that fails validation does **not** latch the status screen until the batteries come out,
  as a Harmony One's does: the 600 has the same poll, flag and validator and arms without consulting the
  verdict, so a failed validation re-arms. This is read in the firmware, with the resting state of a
  connected 600 measured; a failing configuration is not seen on a 600.
* The trailer checksum is checked only while bit 0 of setting `0x80` in the settings store is set, and it is
  clear on a 600 as read, so the 600 accepts a configuration on its three markers alone; "Configuration
  Corrupted" can then come only from the configuration.
* **An install and a repair**, each from safe mode entered by hand, end with the remote back in its
  application on 0.2, the firmware in the processor that image byte for byte, and the configuration still as
  its record says. **A reset** ends on the empty configuration's screens, with the delays the remote had
  saved cleared, [the architecture's reset](../../architectures/harmony-600-650-700/firmware.md#what-a-reset-does).

## On the cable

**A connected 600 does not scan its keypad**: on USB the keypad handler never runs, so the variable that holds the
key being pressed never changes, and a host polling the remote's memory cannot see which key is pressed. With every
row line parked low and the column port waiting for a change, a press shows only as its **column**, one of four, on
the processor's port, never as the key; this holds for each of the 54 keys. Naming the key over USB would need a
write into the remote's memory to drive the rows, which the SDK refuses on this platform. The rest of the
application does run on the cable, the list above.

## Not known

* The infrared status indicator, and the introduction tour after a sync, on a 600; both are seen on the 650.
* Advanced help's screens on a 600, and which of its actions saves a delay.
* What the 600 shows after a configuration fails validation.
* Why "Turning system off" shows with one model number and not with the other, and why with 71 it
  shows on All Off and not on leaving the cable.
* Whether the remote counts devices at all; it runs six.
* Whether a connected Harmony 650, 665 or 700 leaves its keypad unscanned as the 600 does.
