# Harmony One: behaviour

What the remote does in use, as a person holding it sees it. The operating concept, activities and
device mode, is [how a Harmony works](../../how-a-harmony-works.md), and this page does not restate it;
it says how the One does it: how device mode is entered and left, the click and the wait before a command
touched on the screen, what happens on the USB cable and after a configuration is written, and where its
clock comes from.

## Device mode, in and out

| | how |
|---|---|
| in | **"Devices"**, the touch key below the screen on the right, which the activity menu labels; Logitech's manual calls it the Device button, "When you press the Device button, the Harmony One's screen displays a list of your devices" |
| on a device | "the Harmony One controls only that device", in the manual's words: every key and the screen, through the device's own screen record |
| out | the key below the screen on the left, which the device list labels "Activities"; the right one is **not enabled** there, Logitech's compiles giving it no touch rectangle on 29 of 29 device list pages |

**Which word the way back carries depends on the screen**: the device list writes "Activities"; a device
page and Options write "Activities", or "Current Activity" while an activity runs. That is read from
Logitech's compiles and not watched on a remote.

## Screen commands click and wait, and a held touch repeats

A command touched on the screen seems to go out a moment later than the same command on a key, and that is
in the configuration rather than in the touch:

* **Most screen commands wait before the code starts.** A screen command usually sends a one block copy
  of the code that opens with **the device's delay between devices**, half a second or a second, where a
  key sends the ordinary record, which opens with about 50 ms. On one of Logitech's compiles 148 of 241
  screen commands do this and 23 of 377 key commands. Whether Logitech meant it for aiming is not something
  a file can say.
* **Every screen command plays a click first**, the button sound, 582 Hz for about 26 ms, and no key
  command does: 241 of 241 screen sends and none of 377 key sends on that compile, and the same on three
  more of Logitech's compiles. Every row of Logitech's device pages opens with the click, 3545 of 3545 over
  nineteen compiles. With the button sound off the click is skipped.
* **The click is Logitech's convention and not a requirement**: screen sends written without it still go
  out, but a touched row then makes no sound at all, which reads as a touch that did not register.
* **Holding a command on the screen repeats it, as holding a key does**: the touch code sets the same hold
  flag.
* **Inferred from the firmware and not confirmed on a remote**: that a touch is posted while the finger is
  down, how long it settles, and that sliding onto another item gives a release and a new press. Whether a
  long press on the screen would take as long as on a key is not established,
  [how a Harmony works](../../how-a-harmony-works.md).

None of this applies to the Harmony 600, 650 and 700: no touch panel, no click, and their wait between
devices is a separate step.

## Activities and sends

* Every send is paired with a `0x7C` naming the same device. A bare send goes out from a key press and
  sends **nothing** from an activity's transition.
* An activity's power on delay holds back only that device's next command.
* **So an activity's inputs go out in the order its devices are ready, not in the order the configuration lists
  them.** A start whose configuration queues LG TV's input before Denon's sent Denon's first, about 7 s ahead,
  since LG TV's power on delay is 10 s and Denon's 2 s; the times of every code agreed with the queued waits to
  within half a second. Logitech's compiles queue the inputs in power on order and go out the same way. A
  device still gets its input only after its own delay.
* **An oversized sequence can hang the remote for good**, three times out of three, the battery coming out
  each time; [features.md](features.md#sequences).
* What Logitech's compiler wires into every configuration, the lists, timers and value maps that connect
  the firmware's events to the screens, is [the platform's compiler page](../../architectures/harmony-one/compiler.md).

## On the cable

* **The remote keeps running in USB mode**: the clock ticks and Timer 1 runs; the keypad handler and the
  light sampler stop. The configuration runs in place, so it is in use on the cable, the opposite of the
  Harmony 600.
* The screen says "USB Connected": the configuration's own screen, which its lists enter on the firmware's cable
  event `0x26`.
* **While a host erases and writes, the remote draws nothing of its own, and no command a host sends makes it draw.**
  In application 3.4 the handlers of the flash write, the erase, the read and `WRITE_MISC` reach no display write,
  following every call but computed jumps; `WRITE_MISC` 1 stores a state variable through the plain store `0x2A6A2`,
  which runs no transition and no list (`0x2668E` to `0x266A6`). So through a write the screen keeps what the
  configuration drew last, on the cable USB Connected. Whether the screen and its light stay on through a whole write
  is not seen.
* **The notice under "USB Connected" reads "Unplug only when the app says so."** The remote cannot tell when a write
  ends, so the screen sends the person to the program writing it.
* USB mode is left on the cable's removal when the command state is 0.
* After a session in which an odd count read hung it, the remote can stay in USB mode off the cable until the
  battery comes out; after a session with no hang it leaves USB mode normally.
* An odd count read of internal memory hangs the remote, and it restarts by itself in about 3 seconds with
  its configuration intact.
* **The first command after the remote has started goes unanswered, and asking again clears it**; see below.

### The first command after a start

A Harmony One meets the first command sent to it after it has started with silence: no reply to a version
request, or a flash read that returns nothing. Asking again answers in full, and the failure is silence and
never a wrong answer. **The cause is in its USB layer**: the first report after that layer starts is
taken and not answered, and on this model the layer starts once, as the remote starts up, so the command
that meets the silence is the first since a power on, a battery change, the restart that ends a write or the
restart after a hang, however long ago that was. Time spent idle on the cable is not the cause. How, and the
same on the other models, is
[the transport page](../../usb-protocol/transport.md#the-first-report-after-the-usb-layer-starts).

## After a write

* **After the full write sequence the remote restarts itself**, off the bus and back in about 13 seconds, on
  its ordinary screen, not asking for a sync. The restart is the write's, because the One runs its
  configuration out of the flash an erase clears.
* **After a write's restart it shows the Remote Assistant, and after it a "Welcome!" screen**, while a state
  variable of the configuration stands at its starting value 0, which Logitech's compiles give it; started at
  3 it goes straight to its ordinary screen.
* A write without the cache drop leaves the remote keeping a verdict earned against other bytes; with a
  failed validation the status screen **latches until a power cycle**, a latch this model has and the 600,
  650, 700 and 525 do not.
* The re-check of the configuration runs on the cable's removal and not while it is in.
* After an incomplete write the screen says "USB CONNECTED" on the cable and "Go to Website to update
  settings" off it.
* Safe mode does not stick: a plain power cycle boots normally.
* **An install over the stored copy, from the application, and a repair from safe mode** each end with the
  remote back in its application on 3.4, the application read back from external `0x020000` that image byte
  for byte, and the configuration still as it was; **a reset** ends on the empty configuration's screens.

The write sequence itself is [the command reference](../../usb-protocol/commands.md) and
[the platform's USB page](../../architectures/harmony-one/usb.md).

## The clock

The clock is the first seven state variables, seeded from the configuration's clock records; where
they sit in memory is [the platform's memory page](../../architectures/harmony-one/memory.md#data-memory).
A remote whose battery was taken out read its configuration's stamp plus its uptime, and once seeded
the clock ticks at real rate on the cable. It is reseeded on a cold boot, and a warm start keeps the
running clock: the checksum that decides at a start whether to seed the variables covers the 109 bytes from
state variable 18 up, `0x11A`, and not the clock, so a clock written over the cable is kept by a warm start
as the running one is. The day of the month counts from 0 and the weekday from Sunday. What the
screen shows of it is [display.md](display.md#the-clock-and-the-strip-along-the-top).

**The SDK sets the clock over the cable**, `setClock`: the seven bytes written into data memory, the second
first at 0 so the remote's own tick cannot carry into the others, and read back. A byte written that way runs no
transition, so the strip along the top shows the new time from the next minute. Not yet seen on a remote.

## Not known

* The touch timing above: how long a touch settles, and what sliding onto another item gives.
* Why an oversized sequence hangs the remote.
* Whether the restart after a write is warm or cold, and so whether it reseeds the clock.
