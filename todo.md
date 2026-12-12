# What is open

The work list for the remotes and for what the SDK offers an application is **the matrix**: `make matrix` shows it,
with the statistics per release. This page holds only what the matrix does not. A line that is done is removed.

## Waiting on a decision

- **Firmware install on the Harmony 300 and 350.** The route is known; it is a new way of writing to a remote, so
  it waits for a yes. Their repair and the firmware half of their reset depend on it.
- **Firmware install on the Harmony Touch.** Whether it is wanted at all.
- **What repair means on the Harmony Touch.** It keeps no copy of its firmware to put back; what it has is a way out
  of a stuck sync.
- **Whether an application may send that way out to a person's own Touch.** Today only a bench script does.
- **A Touch that is not linked to an account**, after its own factory reset or bought that way: it can be neither
  taken nor written, and nothing in the application says so.
- **Install on the Harmony 600 and 650 from the running remote.** Today only from safe mode, entered by hand.
  Admitting it takes a yes and one install on each.
- **Firmware files on archive.org.** An upload, so it needs a yes.
- **The lines of the matrix themselves**: what each means, whether it is at the right level, and which release it
  belongs to.

## Open work the matrix does not hold

- **The first numbered release of the SDK**, so FreeHarmony takes it by version and not as the folder next door.
- **Five things a configuration can state that the SDK takes and then does nothing with**, found by
  `make matrix-check`: on the Harmony 300 and 350, a device kept on between activities, an input sent every time,
  the order of an activity's devices and a favourite channel's name; on the Harmony Touch, an input sent every time.
  Each should be refused by name or built.
- **What the SDK answers about a model and the code does not back**: no long press for the Harmony 300, whose
  device buttons take one.
- **How long a build takes.** A Harmony 650, 665 or 700 test setup builds in about 11 seconds and a Harmony One's in
  about 9, which a person waits for. Known and not done: the device and menu screens of the Harmony 600, 650, 665
  and 700 still read their look off the configuration per screen (about 2 seconds a build); placing several screens
  in one pass (the shifting is about 2 seconds a build); the Harmony One, whose time is in drawing and in building
  its own look; and a check with build sources that builds the whole document and throws the result away, so that
  check then build is two builds.
- **A build is slower after a takeover.** In a process whose first work is taking a remote's configuration over,
  every later build takes about an eighth longer and every later takeover nearly twice as long, for as long as the
  process lives. Measured on the Harmony 650's test setup; the cause is not looked for. An application that takes a
  remote over and then builds is on that path.
- **A takeover loses pages a person made.** Taking over a configuration the SDK built itself, an activity's screen
  comes back without the entry that opens a page of the person's own, a device's own pages are gone, and what the
  takeover says it left out mentions neither. Found on the Harmony 650.
- **A takeover keeps a key it says it left out.** A Harmony One document whose activity has a key sending to a device
  the activity does not use: the takeover reports the key left out, and the finished document still holds it as
  stated. Which of the two is meant is not settled.
- **A document holds its whole key map.** Today a document states only the keys a person changed, and every build
  works out the rest again from the catalogue, so a key can move without the person doing anything: when a command
  is taken away, when a catalogue entry changes. Decided: the default layout is worked out once, when a device is
  added and when an activity is made, and written into the document whole, every key with its command or with none;
  the build only reads the document. A device added to an activity later changes none of its keys; an application
  can offer to work the keys out again as a step the person takes. Reference setups must build the same bytes.
- **Gathering what only Logitech's service knows**, while it still answers: [todo-logitech.md](todo/todo-logitech.md).
- **A person's own pictures inside a configuration**, a favourite's logo first.
- **Loose ends**: [todo-loose-ends.md](todo/todo-loose-ends.md).
- **The change to this way of working**: [the plan](docs/plans/020-simplify.md).

## Not doing

- **The Harmony Hub and the Harmony Elite.** Others have already done that work in the open; it is not picked up
  here.
- **The remotes outside the release**, the Harmony 525, 515, 555, 785, 880 and 885: parked. They would become
  columns of the matrix if they are taken up.

FreeHarmony's own list is [todo-fh.md](todo/todo-fh.md).
