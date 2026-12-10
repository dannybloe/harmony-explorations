# Harmony 600, 650 and 700: miscellaneous

**The rule for this file** is the model folders' rule: a note goes here only when it fits none of the
other files, and a kind of note that recurs gets a file of its own.

## Names

* Logitech's client calls the platform **Molson** and lists it on the **Mocha** transport with the
  5xx models, a transport map and not an architecture map.
* The configuration container is the Harmony One's, `GSPM` and `PTYY`, at format 1.4 with 20 pointer
  slots where the One's is 1.6 with 22; a section on this architecture transfers to the One by base
  slot index, [the container](../../config-format/container.md#one-table-four-architectures).

## The firmware's own screens

Every configuration of these models carries a few screens the firmware itself needs, such as "USB
Connected" and the low battery warning, at the front of base slot 6: **fourteen on the Harmony 600, 650
and 665**, "USB Connected", Low Battery, Insert batteries, Unable to charge, Update Successful and Upgrade
Successful, Ready to learn, Command Received, Terminate Entry, the two "add an Activity" placeholders and
three blanks, screens without text, [two of them the sync screen](compiler.md#the-firmwares-own-wiring-on-arch-14), and **nineteen on the Harmony 700**, whose four charging frames and "Please charge your
remote" come on top. The firmware never enters one by number: the configuration's own lists
do, so what a person sees of them is the configuration's wiring, read on the 600's and 650's 0.2
builds.

Their keys, in 21 of Logitech's compiles of the 600, 650 and 700 read:

* **The placeholders**, "Use the Harmony setup software to add an Activity on this button" and "... to add
  Activities", swallow every key event of scans 1 to 54 but the press of scan 25, the centre key below the
  display, which goes back. On the 600 and 650 mode 0's is the table after the end marker.
* **Low Battery** runs the wiring's low battery exit on the press of scan 25; the other battery screens
  swallow every key event.
* **"USB Connected" is left by the presses of scans 11, 12 and 51 in turn**, while every other key event,
  those keys' own releases and repeats included, starts the count again. How a person completes it
  is not known.

## What Logitech's compiler does on these models

Read from Logitech's compiles, the compiler being on Logitech's service. The long form is
[compiler.md](compiler.md).

* **A device's own pages**: every hard key takes the first of a short list of command names the device
  has; the screen opens with the power commands and a fixed short list, then every command no key holds,
  sorted, case folded; each label in the largest of six text sizes that fits on one line or two. Twenty
  catalogue devices' pages in Logitech's compiles follow these rules exactly.
* **The activity menu's order is not chosen by the person setting it up.** Logitech's client, MyHarmony, offers
  its reorder screen only to remotes with capability `ActivityReorder`, which every remote with a screen carries
  except the Harmony 600, 650, 665 and 700. What the compiler's order follows is not known.
* **A start up title's line break**: on one line up to 126 pixels on the Harmony 650, 116 on the 600 and
  123 on the 700 as far as their compiles show, broken from 130, 130 and 163.
* **A configuration with no activity**, in Logitech's compile of one for a Harmony 650: More Activities
  on the activity menu opens "add Activities".
