# When the classic client's work goes wrong

The classic client is the desktop program the oldest remotes were set up with, [Logitech's
clients](clients.md). Most of what a person read in it came from the setup web site it showed inside its
own window, and that site is gone with the service behind it. What the program says on its own account
is about the three jobs it does locally, a sync, a firmware upgrade and teaching infrared codes, and
about the connection check it runs before any of them. This page lists those failures and what the
program does next, in this project's words, with nothing of Logitech's wording.

**It is a catalogue of what one host did, not a statement about what a remote does.** Where the firmware
has been read it is the authority[^d9]; the wire level of the same program is [on the
wire](classic-client.md). Everything here is read in the decompiled program and was never run, so a
sentence that says what happens is a reading of the code, and one marked "probably" is a guess about it.

## Which build this is

**The last build is version 7.9.0, build 143, inside a macOS application numbered 8.0**, which wants
macOS 10.14 or later; its English text carries a 2019 copyright[^r-build]. So "8.0" names the package and
not a generation of the client: inside it is the 7.x program, under its own version
number[^r-build].

## What starts a job

**The setup site hands the program a file, and the file decides the job**: a configuration starts a sync,
a firmware package starts an upgrade, and a list of commands to teach starts a learning session[^r-jobs].

* **No remote attached**: the job is held and the person is asked to plug the remote in or press a button
  to wake it; the job starts by itself when a remote appears[^r-jobs].
* **A job already running on that remote**: the person is told the program is talking to the remote,
  that this can take up to five minutes, and to wait[^r-jobs].
* **While a job runs** the program keeps the computer from going to sleep, and asks for confirmation
  before it quits[^r-jobs].

## A sync, step by step

The order the program follows, and what a failure at each step means for the person[^r-sync]:

| step | what a failure there does |
|---|---|
| check that the remote offers what a sync needs | the person is told the remote lacks it and to contact support; nothing is sent |
| read the remote's version | the remote counts as not connected |
| compare the file's intended remote with the remote, [which remote a file is for](../config-format/ezhex.md#which-remote-a-file-is-for) | a warning that the configuration may not be meant for this remote, and the sync stops before anything is written |
| a harmless request to wake a sleeping remote | |
| read the remote's state variables | |
| wait three seconds, for the service's sake | |
| send the service a description of the remote | if the service reports a failure the sync stops, the person is told the information was not sent, and no result is reported back |
| estimate the time, in minutes, from the size and a figure per architecture | |
| write each configuration region, the last one listed first | see below |
| read back and compare | see below |
| restart the remote and wait for it to return | the person is told the remote did not come back in time, or is not connected |
| write the state variables back, then set the remote's clock from the computer's | |
| report the outcome to the service, a success flag and the text of the first error | |

**The service can steer two of these**: it can switch the read back off, and it can ask for the
description alone, which turns the job into a check that the remote and the service can reach each
other[^r-sync].

**The restart is architecture by architecture.** It is sent to the Harmony 880, 885 and 785 and the
older platforms, to the Harmony One and to the Harmony 600, 650 and 700, and not to the Harmony 525[^r-restart].

### How a sync recovers

* **The cable comes out, or the remote disappears.** The job pauses and a window says the connection is
  lost, asks for the remote to be connected, and to unplug and replug it if it has not come back within
  60 seconds, showing whether it is trying, connected or failed. The job itself waits up to 70 seconds;
  if the remote returns, the step that was interrupted runs again, and if the person cancels or the time
  runs out the job ends. A remote that drops off the bus during a restart the program asked for does not
  count as a disappearance[^r-disconnect].
* **A transfer fails with the remote still there.** Writing a region is tried twice more, and the person
  sees a count of upload attempts; on the remotes it drives over USB the region step has no
  checksum of its own. Every other step is not retried and the error ends the job[^r-disconnect].
* **The read back differs.** On the remotes it drives over USB the read back covers the first
  256 bytes of the user configuration only, each read tried three times, and no other region is read
  back[^r-verify]. A mismatch is read again once. If it still differs, the restart, the state variables and
  the clock are skipped; as the code reads, no error is recorded for it, so the outcome reported to the
  service probably carries success[^r-verify].
* **Every failure ends in one summary line** that names the step that failed and the reason, followed by
  advice to check the cable and contact customer service if it happens again[^r-sync].

## A firmware upgrade

**A firmware package is an ordered list of records**, each one an image for a region (the bootloader,
safe mode, the application, the embedded or the user configuration, and a few others), a single value
written into a named memory, a block written at an address, or a restart[^r-upgrade]. The steps are the
sync's opening checks, the same comparison against the remote the package was made for with its own
warning, then a download of every file the service names, each checked against a checksum and tried up
to three times, and then the records in order, with a restart after any record marked for one and a
finishing call after the last region[^r-upgrade]. A record with no data is reported and skipped, and the
upgrade then counts as incomplete[^r-upgrade].

**The person is asked for fresh batteries before it starts and told not to unplug the remote, take out
the batteries or close the program while it runs**, and warned that the progress bar can stand still for
up to a minute[^r-messages]. A pulled cable is handled as in a sync[^r-disconnect].

**There is no recovery job.** A remote in safe mode is taken through the same upgrade, and the only
difference the program makes is to leave out the announcement that an upgrade starts when the remote
reports safe mode[^r-upgrade]. How a stuck remote is actually recovered is the firmware's,
[safe mode on the Harmony 600, 650 and 700](../architectures/harmony-600-650-700/firmware.md#safe-mode).

## Teaching infrared codes

**For each command on the service's list the person points the original remote at the Harmony from a
few centimetres and presses the named button**, and the program waits up to five minutes for a
capture[^r-learn].

| what came in | what the person is told |
|---|---|
| a signal shorter than 10 milliseconds | hold the button longer and try again |
| a signal longer than one second | hold it for a shorter time and try again |
| nothing | no signal was seen: change the distance and check the original remote's batteries |
| a usable signal | the key was detected, and after a pause of a second and a half it is sent to the service |
| the service wants a second press | press the same button again to confirm |

**The service decides whether a capture is good**, as [Logitech's clients](clients.md) describes; the
duration window above is the only judgement the program makes itself[^r-learn]. If the remote will not
start a capture more than four times in a row the session is abandoned with the cable advice; if sending
a capture fails the person is told and the next command follows; a skipped command is sent as an empty
capture[^r-learn]. A remote that cannot learn is reported as not being the right remote for the
account[^r-learn].

## Before any job: the connection check

**When the program starts it checks the network**: it fetches a page within ten seconds and, the first
time, downloads a small file with its checksum and compares the two, which catches a proxy that alters
downloads. It tells a proxy that wants a login apart from the service's maintenance page[^r-netcheck].

On a failure it walks the person through a short series of pages. It asks whether other web sites open,
with three answers: they do, they do and the computer is on a company network, or they do not. The first
leads to advice about security software and a retry, the second to a form for the proxy's address, port
and an optional user name and password with a retry, and the third to advice to contact the network
administrator or the internet provider and to quit[^r-netcheck]. The only limit the program checks itself
in that form is that the port is a number from 0 to 65535[^r-netcheck].

**It also insists on updating itself first**: declining the check for a newer version of the program
closes it[^r-netcheck].

## The service it talked to

**One host, over HTTPS**, with an address per role: the sign in page, ending a session, support, a name
server, the connection check, the start and the end of a sync, the start and the end of a learning
session, and the list of updates to the program itself[^r-service]. The paths sit in the same web application
as the discontinuation notice, and that service is switched off, so none of them answers[^x-notice]. None of these calls is the service MyHarmony uses, [the configuration
service](service.md).

## What it does not hold

**No limit on what a person may set up**: no name length, no character set, no count of devices or
activities, no sequence length and no delay range, since all of that was the site's[^r-limits]. Its model
tables are the ones [the remotes index](../remotes/README.md#where-the-skin-numbers-come-from) already
takes its skin numbers from[^r-build].

[^d9]: Chosen by this project. [Decision 9](../../docs/decisions.md#d9)
[^x-notice]: Stated by Logitech. [The discontinuation notice](https://members.harmonyremote.com/EasyZapper/Help/FAQShowById.asp?FaqId=1220)
[^r-build]: Stated by Logitech, in their client. The client's properties file and the manifest of its main jar give the version and the build, the application bundle's own property list gives 8.0 and the minimum system, and the English string bundle of its skin gives the copyright year. Its device and remote property files are the ones the remotes index takes its skin numbers from, unchanged.
[^r-jobs]: Stated by Logitech, in their client. The operation manager of the client's common library (`AbstractOperationManager`, the pending operation and the busy check), the operation base class's handling of a remote that leaves, the stand by detector it holds while a job runs, and the main window's quit confirmation.
[^r-sync]: Stated by Logitech, in their client. The sync job of the client's common library, `UpdateOperation`, its stages in the order its main method calls them, and the shared stages in its base class; the advice wording is in the generic skin's string bundle.
[^r-restart]: Stated by Logitech, in their client. The USB update service's test for whether a sync ends in a hard reset, which is true for an architecture below 9 and for 12 and 14.
[^r-disconnect]: Stated by Logitech, in their client. The operation base class's pause of up to 70 seconds and its retry rule, the reconnect dialog's 60 second figure, the region write's limit of two retries, and the USB update service's answer that it needs no checksum step.
[^r-verify]: Stated by Logitech, in their client. The USB update service's verify method, which reads back the first 256 bytes of the user configuration region with three attempts and returns nothing for any other region, and the sync job's verify stage, which repeats a failed verify once and records no stage error when the repeat fails.
[^r-upgrade]: Stated by Logitech, in their client. The firmware upgrade job of the client's common library, `UpgradeOperation`, the record types of a firmware package, the downloader's limit of three tries, and the USB update service's start of an update, which skips its announcement for the three firmware regions when the remote reports safe mode.
[^r-messages]: Stated by Logitech, in their client. The generic skin's English string bundle, its instructions for an upgrade.
[^r-learn]: Stated by Logitech, in their client. The learning job of the client's common library, `LearningOperation`: its capture timeout of five minutes, its limits of 10 milliseconds and one second, its four failed starts, its pause of a second and a half and its reaction to the service's answer, and the check that the remote offers a learning service.
[^r-netcheck]: Stated by Logitech, in their client. The client's network checker with its ten second timeout and its download compared by checksum, the five guided pages of the network check in the generic skin with their scripts, and the update prompt of the client's splash window.
[^r-service]: Stated by Logitech, in their client. The client's web properties file, which names the host, the protocol and one path per role.
[^r-limits]: Stated by Logitech, in their client. A search of the decompiled client for length checks, maximum constants and limited text fields, which finds none about a setup; its only bounds are its own packet sizes, the proxy port and the capture window.
