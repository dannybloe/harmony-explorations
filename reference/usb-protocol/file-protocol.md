# The file protocol

The Harmony 300, the Harmony 350 and the Harmony Touch do not let a computer read their memory by address.
They speak a different protocol over the same kind of USB link: a computer **opens a file by its name**,
gets a handle, reads or writes through it, and closes it. Logitech's own client specifies this protocol in
full, per model, and that specification is the source of most of this page. The read path, open, read and
close, has been driven on a Harmony Touch, a Harmony 350 and a Harmony 300, and Logitech's client was
recorded writing to a Harmony Touch; everything else here is what Logitech's client sends and not something
a remote has been seen to do[^s198][^s200][^s262][^s264][^t-touch-sync].

What each family does with the protocol is on its own pages: [the Harmony 300 and 350](../architectures/harmony-300-350/usb.md),
where the library's transport rails are argued, and [the Harmony Touch generation](../architectures/harmony-touch/usb.md),
with its write check and its provisioning.

## Which remotes speak it

Logitech's client chooses the protocol from the architecture number: 9, 12 and 14, the Harmony 525, One,
600, 650 and 700, take [the command protocol](commands.md), and every other number takes this one[^s197].
Of the twenty three skins the mirrored client specifies, nineteen take this protocol and four the other,
skins 50, 54, 66 and 68; no skin takes both[^s198].

**The identity read is three commands and none of them writes**: open `/sys/sysinfo` for reading, read,
close. It returns the same identity a command protocol remote gives in its
[version block](version-block.md), five of the fields under Logitech's own names matching `readVersion`'s,
so the safest possible first contact with one of these remotes needs no write at all[^s198][^s200].

## The packet

Every request begins with the same four bytes, in all nineteen of the client's directories[^s198]:

| offset | field | value |
|---|---|---|
| 0 | service id | `0xFF`, in 1629 of 1629 packets |
| 1 | command id | below |
| 2 | sequence number | `0x00` in every template; the reply echoes it |
| 3 | parameter count | how many parameters follow |
| 4.. | parameters | each a string, a byte, a `u16` or a `u32`, tagged per parameter |

**The two directions encode their parameters differently.** A request's string parameter is `0x80`, the
characters and a NUL, as Logitech's own parameter encoder writes it[^s200]. A reply's parameters are length
prefixed, which is why Logitech's templates read an open's handle at offset 5 and its size at offset
7[^s200b]. Sent to a Harmony Touch, a bare NUL terminated string draws a refusal and a plain length prefix
draws no reply at all[^s198b].

**A reply repeats the service and command ids at offsets 0 and 1 and the sequence number at offset 2, and
`0xFF` at offset 2 is the error marker**: every command in every template checks that byte is not
`0xFF`[^s198]. A refusal from a Harmony Touch is `ff 01 ff 01 01 0b`, and it comes before the path is
looked up: a file, a directory and a path that does not exist draw the same six bytes[^s198b].

**A malformed packet silences the session**: on a Harmony Touch every command after it in the same session
draws nothing, so each attempt needs a fresh handle. Four well formed opens in one session all answer, so
it is the malformed packet and not the number of attempts[^s198b].

## The commands

| id | name | parameters |
|---|---|---|
| `0x00` | ping | none, or one byte `0x00`, which the client's comment says simulates a USB reset |
| `0x01` | open | path string, mode string `R` or `W`, and for `W` a `u32` size |
| `0x03` | write | handle, `u16` packet count, then that many data packets, then a done packet `0x7E` |
| `0x04` | read | handle, packet count |
| `0x05` | flush, meaning commit | handle, a flag the comment calls "do not validate the region" |
| `0x06` | device control on an open file | handle, subcommand |
| `0x07` | close | handle |
| `0x08` | request and response with no file, which the comments call an HBus command | packet count |
| `0xFF` | device control with no file | `0x66` resets the file system, `0x00` reboots |

Stated by Logitech[^s198]. This library sends a Harmony Touch `0x00`, `0x01`, `0x04` and `0x07` to read its
identity file[^s200], and `0x03` only into `/sys/hlapi`, through the request rail of [the Touch's usb
page](../remotes/harmony-touch/usb.md#what-this-library-does-with-a-touch), byte for byte as Logitech's client wrote
the same requests[^t-touch-session]. This said it had sent only the four, and only
for reading<!--superseded-->, until that rail answered its first sync. **Logitech's client was recorded syncing a Harmony Touch with `0x00`, `0x01`,
`0x03`, `0x04`, `0x07` and the file system reset `0xFF 0x66`, and no `0x08`**[^t-touch-sync]: mostly opens,
writes, reads and closes on one path, `/sys/hlapi`, with the identity file read and a write to `/sys/time` tried,
[the Touch generation's usb page](../architectures/harmony-touch/usb.md#provisioning-instead-of-a-compile).

## Reading a file

An **open** reply carries the handle as one byte at offset 5 and the file's size as a **big endian `u32`**
at offset 7. A **read** reply's data packets carry a sequence number at offset 0, a size at offset 1 and
payload from offset 2, and the transfer ends on a packet whose first byte is `0xFE`[^s198].

**On a Harmony Touch the data packets' numbers run upwards across the session**, not from nothing for each read:
one long answer's packets were numbered from `0x87` on, so its 120th data packet carried `0xFE` and data with it,
and the read went on past it to the size the open stated. **So `0xFE` ends a read only once the stated size has
arrived**; a reader that stops on the first packet opening with it ends a long answer short. No answer of the syncs
answered before was long enough to reach that number, which is why it had not shown[^t-touch-session][^t-touch-read-back-runs].
Whether the Harmony 300 and 350 number their packets the same way is not checked[^unchecked].

**The size in the open reply is the only statement of where a file ends.** A data packet's own size field is
the transfer unit: the final packet declares a full payload and pads it with NUL rather than declaring
itself short, so a reader that trusts the packets returns more bytes than the file has. On a Harmony Touch,
one file stating 83 bytes returned 124 and one stating 234 returned 248, the real content ending exactly at
the stated size each time. So a read is cut to that size, and a read that falls **short** of it is left
short, since that is a fact about the transfer[^s201].

**A path may be answered rather than stored.** `/rf/deviceinfo` returns the word `Response`, a comma and a
JSON object, where `/sys/sysinfo` returns lines of a name and a value. Both arrive through the same open,
read and close, so the shape is per path and a reader must not generalise from one file to
another[^s201].

## The paths

Read out of the client's templates[^s198]:

| path | what it is |
|---|---|
| `/sys/sysinfo` | the identity: architecture, skin, firmware version, hardware version, firmware type, GUID, serial number |
| `/rf/deviceinfo` | the paired radio devices |
| `/ir/ir_cap` | an infrared learn session, read as a file |
| `/sys/hlapi` | the hub API, driven by command `0x08` |
| `/sys/factoryreset`, `/sys/reboot`, `/sys/time` | what their names say |
| `/tde/enable` | the debug mode toggle |
| `/cfg/log`, `/cfg/properties` | the log and the properties file |
| `/sys/wifi/connect`, `/sys/wifi/networks` | wireless, plus `/rf/hot/1/...` variants for a paired hub |
| `/fw/normalmode`, `/fw/otaupdate` | a firmware image, named by the package manifest rather than the template |

**A user configuration's path is not in the template**: it is `%%file.path%%`, supplied by the package
manifest, whose `PATH` attribute is what the open sends and whose `OPERATIONTYPE` names the template to
use[^s198]. On the Harmony 300 and 350 it is `/cfg/usercfg`[^s262].

**On this protocol a path can be an action.** On a Harmony Touch `/sys/factoryreset` and `/sys/reboot` both
open for reading, so a mode of `R` says what the handle will be used for and nothing about what the path
does[^s200]; read in the remote's own program, those two act on a write and run nothing when opened,
[the Touch's names](../architectures/harmony-touch/api/names.md#the-names-that-act-on-a-write-and-on-an-open)[^t-touch-api-names]. That is why `packages/usb` opens only the paths on its `INERT_PATHS` list and, on a Harmony Touch, the remote's
power source, [the Touch's usb.md](../remotes/harmony-touch/usb.md#what-this-library-does-with-a-touch), and any other
path needs the named door `HARMONY_FILE_PATH_EXPERIMENT=1`; the code is `packages/usb/src/filepipe.ts`.

## Writing a file, checked by the remote

Logitech's client writes a file this way: reset the file system, open `W` with the size, write in chunks,
then command `0x06` subcommand `0x01` with five parameters, a type string, a `u16` seed, a `u32` offset, a
`u32` length and an expected value string. The remote answers one character at offset 7, and the commit
runs only when it is `m`[^s198].

Those five are the same five fields, under the same names, that a firmware package's manifest states. Where
the manifest says `XOR` with seed `0x4321`, on the Harmony 300 and 350 package, it is the configuration
container's own trailer checksum, reached by a route that shares no bytes with the one that found it; on the
Harmony Touch generation the type is `MD5`. So the check is one shape across both and **the algorithm is a
field rather than a constant**[^s196][^s198]. Nothing in this reference has sent a write, a commit or a
device control to a remote. `packages/usb` implements them for the Harmony 300 and 350's `/cfg/usercfg`
alone, behind a rail of its own, [their USB page](../architectures/harmony-300-350/usb.md#what-this-library-does-with-these-models).

**For the Harmony 300 and the Harmony 350 the client's sequence is seven commands**, the same for both
models: the file system reset, open `W` with the file's size, the write in chunks of at most 50 data packets
under one sequence counter that runs 0 to 63 and wraps, the check, the commit **only** on `m`, the close, and
the reboot `0xFF 0x00` **only** when the package's manifest asks for it. A failure reruns the whole sequence
once from the reset. The client sends the package's file as it ships and computes no checksum of its
own.[^t-write-route] **None of it has been sent to a remote.**

**What a remote does with these steps has been read in one firmware, the Harmony 300 and 350's 1.4
build**, and three of them do less than their names suggest: the file system reset only closes whatever
file is open, the check uses none of the type, seed, offset and length and, for `/cfg/usercfg`, compares
the checksum word stored in the file with the expected value, and the flush reads no flag. The open for writing does more, since it erases the file
before it answers. The detail is [their USB page](../architectures/harmony-300-350/usb.md#what-the-firmware-does-with-a-write)[^t-harmony-350-file-write].
The same reading also places the bytes the templates check: the reply to the reset carries no parameter,
the check's character is byte 7 and a write chunk ending in the done packet answers `0xFE`, as the client
expects[^t-harmony-350-file-write]. What the Harmony Touch generation's firmware does with these steps is
not read[^unchecked]; how a configuration reaches a Touch instead, by its own sync or a document put, is
[answering a sync](../architectures/harmony-touch/answering-a-sync.md).

Logitech's template for writing a Harmony Touch's configuration carries the read of the same file commented
out, under a header calling it "for testing only", so its client writes a configuration to that generation
and does not read one back, by choice rather than by capability,
[the Touch generation's usb page](../architectures/harmony-touch/usb.md)[^s198].

## Learning a code

**A learn session on this protocol is one file, `/ir/ir_cap`, opened for reading.** Logitech's client holds one
template for it for the Harmony 300, the Harmony 350 and the Harmony Touch alike, four requests[^r-client-learn-file]:

1. open `/ir/ir_cap` with mode `R`, waiting up to 40 seconds for the handle;
2. a read of that handle, waiting as long as it takes, in practice for the person to press a key, for eleven
   packets;
3. device control `0x06` on the handle with the subcommand `0x06`, which the template calls a request for the end
   of the file, read until a packet opening `0xF0 0x70`, waiting up to 30 seconds;
4. close, waiting up to 30 seconds.

Each answer is checked, the open's for a size of 0 and the read's first packet as the read's reply, and **an answer
that fails its check ends the learn with nothing more sent**. **A request that is not answered in time does not**: the
learn's own error handler takes the timeout, cancels, and the rest of the template is still sent, so after a read
whose packets never came the device control and the close follow, and after a device control left unanswered the
close. Only an open left unanswered sends nothing more, since every later request needs the handle its answer
gives. A person cancelling ends the request being waited for and the rest follows: during the read the device control
and the close, during the device control the close at once. Nothing is retried within a learn; the learn screen
starts another learn of its own accord after an error, [learning infrared](commands.md#a-learn-session-as-myharmony-drives-it)[^r-client-learn-file].
This said a request that timed out ended the learn with nothing more sent<!--superseded-->, until the learn's error
handler was read: the timeout comes back from the USB library as an error that handler catches, where a failed check
throws out of the loop that runs the template.

**What comes back is the command protocol's learn reports**, [learning infrared](commands.md#learning-infrared):
the client drops the read's first packet, its reply, and hands every other packet of the read and the device
control to the same parser it uses for the Harmony One, 600, 650, 665 and 700[^r-client-learn-file]. On the
Harmony 300 and 350 the name is the one file of their table stored as a stream, neither in flash nor made up on
request[^t-harmony-350-file-table]; on a Harmony Touch it is a name of its native program that learns an infrared
code, [the Touch's names](../architectures/harmony-touch/api/names.md)[^t-touch-api-names].

**On the Harmony 300 and 350 the firmware runs the command protocol's session behind that file**, in both models'
builds of application 1.4[^t-filelearn]:

* **the open starts nothing**; the **first read of the handle starts the session**, once the read's reply has gone;
* the reports are the command protocol's `0x90` learn reports from the same capture, and **their sequence runs on
  from the protocol's own counter**: the first carries the high nibble of the read reply's sequence byte plus one,
  `0x80` taking its place past `0xBF`, so a reply carrying `0x80` starts them at 9, and the missed count starts at 0;
  on a Harmony 300 and a Harmony 350 on 1.4.0 the learn reports started at 9, as the read's reply gave it, in both
  sessions of a learn on each, and counted from 0 they are out of sequence from the first[^t-first-learns];
* device control `0x06` with `0x06` on the handle answers `0xF0 0x70`, the command protocol's stop answer, and
  ends the session; on any other file the same request answers the read terminator;
* while the session runs the four output pins a send switches are held low, and it ends too when the bus suspends.
  Nothing on its path writes the screen, the configuration or the settings.

Logitech's client never needed the first report's sequence, since its parser takes whatever the first report
carries and refuses a missed count other than 0[^r-client-learn-file]. **On a Harmony Touch the remote's own program answers the read**:
it captures first and then sends the whole code at once in the same reports, the first with sequence 0 and empty
ones after the code up to sequence 10, [the Touch's names](../architectures/harmony-touch/api/names.md#irir_cap-which-learns-a-code)[^r-touch-learn-link].
What ends its capture and what the device control does there are not read[^unchecked].

**The sender exists, and the guard lets it through on a route of its own.** `fileLearnDialect` in
`packages/usb/src/filelearn.ts` gives the session's four requests and tells their answers apart, with the client's
checks and waits, the same for the Harmony 300, the 350 and the Touch, and `runLearnSession` runs it as it runs the
command protocol's session: it stops after ten reports and a second, sends nothing more after a failed check, and
sends the rest after a wait that runs out[^t-filelearn][^t-touch-learn-client]. **Where it departs from the client**: it
refuses a first report after the read that is not the read's reply as it comes, where the client checks it once the
eleven packets are in; and in place of Logitech's analysis service it keeps a code once two presses agree. This said
only the Touch's sender kept the client's checks and waits<!--superseded-->, until the 300 and 350's took them too. The open is not on `INERT_PATHS`,
since reading the name starts something, and the device control is not on the read allow list,
`FILE_READ_ONLY_COMMANDS` in `packages/usb/src/filepipe.ts`, so on their own the transport `openFileBasedRemote`
returns refuses both. A learn passes by a route of the guard's own, as the Harmony Touch's test switch has one:
`assertFileLearnAllowed` in `packages/usb/src/rails.ts` judges each of the four requests, the open of the one name
with mode `R`, the read and the one device control on the handle the open answered, and the close, byte for byte, and
passes them only with `HARMONY_LEARN=1` on top of `HARMONY_ENABLE_WRITES=1`, on an architecture of its own list,
`ARCHITECTURES_WITH_A_FILE_LEARN_TARGET`, which names 16, on build 1.4.0 as the identity file states it, and for a
remote whose `/sys/guid` matches the unit record the caller names. The learn authorises each request after the rail
has passed it, and the guard's learn route takes only the four's shapes, so the open and the device control reach a
remote by that route alone; the read and the close are reads, which the guard passes as it passes any[^t-filelearn][^d61]. **A Harmony 300 and a Harmony 350
learn this way**, each with a learning receiver,
[the 300's learning](../remotes/harmony-300/features.md#learning) and
[the 350's](../remotes/harmony-350/features.md#learning). This paragraph said the remote is sent
nothing<!--superseded--> until the route was built. **On a Harmony Touch the sender is the same**:
`touchLearnDialect` beside it is that dialect, recording the first report's sequence as 0,
[the Touch's learning](../remotes/harmony-touch/usb.md#learning-a-code)[^t-touch-learn-client]. A rail of its own,
`assertTouchLearnAllowed`, lets the same four requests through on architecture 17, skin 99 and build 4.15.330, for the
unit record the caller names by the identity file's serial, behind the same two switches[^t-touch-learn-client]. This
paragraph said the name's handler had to be read first<!--superseded-->, until the plan became to
put a Touch only in the states Logitech's client puts it in, with a run on a unit as the check, and that no rail let a
learn through to a Touch<!--superseded-->, until that rail was applied.

## Not checked

* The commit, both device controls and the request and response command, on any remote[^unchecked]. A write
  has been seen only as Logitech's client sends it to a Harmony Touch, where its data packets carry a size at
  offset 1 and the payload from offset 2[^t-touch-sync].
* What the `0x0b` at the end of a refusal means[^unchecked].
* On the Harmony 300 and 350: whether a configuration package's file includes the four byte end marker,
  and what its manifest states for the check and the reboot[^unchecked]. Every step's effect on a unit,
  since the firmware reading is one build's code[^unchecked].
* **Skin 96.** It declares model id 66 and architecture 14, which is the Harmony 700, and specifies a file
  protocol operation identical to the Harmony Touch's. It is absent from Logitech's own live product table
  of 97 skins, and the client's own rule would pick the command protocol for that architecture. Whether the
  rule and the template disagree or the skin never shipped is not known, and **nothing about the Harmony
  600 or 700 follows from it**: both speak the command protocol, measured on units[^s198][^s19][^s295][^unchecked].

[^s198]: Stated by Logitech, in their client. [Section 198](../../docs/findings.md#s198)
[^s200]: Measured on a unit. [Section 200](../../docs/findings.md#s200)
[^s262]: Measured on a unit. [Section 262](../../docs/findings.md#s262)
[^s264]: Measured on a unit. [Section 264](../../docs/findings.md#s264)
[^s197]: Stated by Logitech, in their client. [Section 197](../../docs/findings.md#s197)
[^s200b]: Stated by Logitech, in their client. [Section 200](../../docs/findings.md#s200)
[^s198b]: Measured on a unit. [Section 198](../../docs/findings.md#s198)
[^s201]: Measured on a unit. [Section 201](../../docs/findings.md#s201)
[^s196]: Stated by Logitech. [Section 196](../../docs/findings.md#s196)
[^unchecked]: Not checked.
[^t-touch-sync]: Measured on a unit. [The test](../../packages/usb/test/touch/touch-recording-decoder.test.ts)
[^t-touch-session]: Measured on a unit. [The test](../../packages/usb/test/touch/touchsession.test.ts)
[^t-touch-read-back-runs]: Measured on a unit. [The test](../../packages/remote/test/touch/touch-read-back-runs.test.ts)
[^s19]: Measured on a unit. [Section 19](../../docs/findings.md#s19)
[^s295]: Measured on a unit. [Section 295](../../docs/findings.md#s295)
[^t-write-route]: Stated by Logitech, in their client. [The test](../../tests/logitech/test_file_family_write_route.py)
[^t-harmony-350-file-write]: Read in the firmware. [The test](../../tests/harmony_300_350/test_harmony_350_file_write.py)
[^t-touch-api-names]: Read in the firmware. [The test](../../tests/harmony_touch/test_harmony_touch_api_names.py)
[^r-client-learn-file]: Stated by Logitech, in their client. MyHarmony's driver resources, the learn templates of skins 78, the Harmony 300, 104, the Harmony 350, and 99, the Harmony Touch, the same four command builders in each but for the model in their description: the open of `/ir/ir_cap` with `R` and a 40 second timeout, a read of the handle waiting for eleven packets, device control `0x06` with the parameter `06` read until `F070`, and the close, waited for 30 seconds each as the device control is; and its learn action, which for this protocol drops the first packet of the first read, parses the rest as the command protocol's reports and pauses a second after them; and the code that runs a template's commands, where a failed check throws out of the loop and nothing more is sent, while a command's timeout comes back from the USB library as an error the learn's own handler catches, cancelling and letting the rest of the template run; a cancel ends the command waited for and the rest of the template runs.
[^t-harmony-350-file-table]: Read in the firmware. [The test](../../tests/harmony_300_350/test_harmony_350_firmware.py)
[^t-filelearn]: Read in the firmware. [The test](../../packages/usb/test/write/filelearn.test.ts)
[^t-first-learns]: Measured on a unit. [The test](../../packages/bench/test/learning/first-learns-runs.test.ts)
[^r-touch-learn-link]: Read in the firmware. The Harmony Touch's native program, build 4.15.330, `/ir/ir_cap`'s read handler at `0x18350`.
[^t-touch-learn-client]: Stated by Logitech, in their client. [The test](../../packages/usb/test/write/touchlearn.test.ts)
[^d61]: Chosen by this project. [Decision 61](../../docs/decisions.md#d61)
