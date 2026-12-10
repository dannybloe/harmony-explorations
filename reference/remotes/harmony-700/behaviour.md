# Harmony 700: behaviour

What the remote does in use, as a person holding it sees it. The operating concept, activities and
device mode, is [how a Harmony works](../../how-a-harmony-works.md), and this page does not restate it.
Most of what is known of this platform in use is on the Harmony 650's
[behaviour.md](../harmony-650/behaviour.md); a row here is the 700's own.

## Device mode, in and out

The same as the Harmony 600's: there is no Devices key. **The centre key below the display**, under the
word "Devices", opens the device list, and the centre key again returns to activities: "select devices by
pressing the center button below Devices", Logitech's manual, page 6, and "press the center button to return to
Activities", page 9. The 700 plays no click: its architecture has no tone instruction.

## Starting, switching and ending activities

* An activity key, or More Activities and a side key, starts an activity; All Off switches off the devices
  of the current activity, per Logitech's manual, pages 5 and 7.
* **A power on delay takes effect**: in an activity, raising one device's power on delay by three seconds in
  the configuration moves that device's next command by three seconds on the air, and putting it back moves
  it back.
* **A 700 sends what its configuration says**: with six devices and then seven, every frame an infrared
  receiver could decode was the device and command the file sends at that step, and channels still go to
  the set top box after a visit to another device's pages.
* **With no device in the configuration** it sends nothing; "USB Connected" shows on the cable, Devices and
  Activities lead to each other, each empty activity key shows "add an Activity on this button" and Exit
  returns, and the screen goes dark about 20 seconds after the last key and wakes on a key.
* **More Activities with no activity** shows "add Activities" when the activity menu binds it to a list
  entering that screen, as Logitech's one compile with no activity does on the Harmony 650, and does nothing
  when it maps back to the running activity.

## After a write, a sync or a firmware install

* A configuration block written back unchanged leaves the remote on the bus with no restart.
* A whole write with the cache drop and the restart: the change is live after the restart.
* On the 2.8 build the cache drop sets **one more flag** than on the 0.2 builds, which makes a restart after it
  reload every state variable from the configuration even when the configuration validates.
* **A Harmony Desktop sync on a running 700 writes no firmware**: both internal pages and the staging region read
  identical before and after, and two records are appended to the settings store.
* A Harmony Desktop sync with the remote in safe mode rewrites the configuration and writes no application into the
  processor.
* **Asked to install, the 700 installs its own firmware**: with the update status byte set to 2 and a restart, the
  safe mode image copies the application staged in external flash and runs it; [firmware.md](firmware.md).
* After a power on, the application clears the update status byte; after the escape's own restart it leaves it.
* **An install leaves the configuration and changes the application**: the screen shows "Upgrading" and then
  "Upgrade successful", the remote comes back reporting the version installed, the firmware read out of the
  processor is that image byte for byte, and the configuration it held before is still there and runs.

## The Off screen

With activities in the configuration, All Off reaches "Turning system off" through a list that enters it
only while a mark variable is 1; on Logitech's compiles that mark starts at 0 and is set to 1 only by the
welcome tour's start list. On a 700, with the mark starting at 0, All Off shows no Off screen and the mark
reads 0 over USB; started at 1, the mark reads 1 after the write's restart and All Off shows "Turning system
off" for a moment before the menu. Probably the 2.8 build does not queue the tour's start where the Harmony
650's 0.2 does; that is inferred from what the remote shows and not read in either image.

With no activity in the configuration, the Off screen showed on All Off and on leaving the cable with its
mark at 0, which is **unexplained**; with activities it shows none on leaving the cable, and why is not
known.

## A remote stuck in safe mode

A 700 can show the safe mode screen at every start because its application no longer verifies, as when one
1 KiB page of the application has been erased. Logitech's MyHarmony and Harmony Desktop do not repair it;
asking the remote to reinstall its staged copy does, [firmware.md](firmware.md).

## Waking when picked up

A 700 on 2.8 wakes when picked up where its configuration has the tilt sensor on, as Logitech's manual says it
does, and stays dark where it has it off, [hardware.md](hardware.md#a-sensor-for-being-picked-up).

## Not known

* What the remote does while it charges beyond the screens: [display.md](display.md) and
  [hardware.md](hardware.md) carry when the charging screens show, and that charging is switched on is read
  in the firmware and not measured on the cells.
* The IR status indicator and the introduction tour on a 700; the Remote Assistant is in
  [features.md](features.md#settings).
* Advanced help's screens on a 700.
