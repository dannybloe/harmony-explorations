# When MyHarmony's work goes wrong

MyHarmony is the browser plugin client that set up every remote this reference describes after the
classic client, [Logitech's clients](clients.md). This page lists what it tells a person when a sync, a read
off the remote, a firmware update, the connection to the remote or a call to the service fails, and what
it does next, in this project's words, with nothing of Logitech's wording. Where the three families of
remote differ it says so: the remotes it compiles a configuration for and writes over USB, the Harmony 300
and 350, which it reaches as files, and the Harmony Touch, which it provisions.

**It is a catalogue of what one host did, not a statement about what a remote does.** Where the firmware
has been read it is the authority[^d9]. Everything here is read in the decompiled client and was never
run, so a sentence that says what happens is a reading of the code, and one marked "probably" is a guess
about it. The same jobs in the classic client are [when the classic client's work goes
wrong](classic-client-failures.md), and the section at the end says where the two agree.

## Which build this is

**The build read is MyHarmony 19.1**, the version its assemblies carry[^r-build].

## What starts a sync

**A sync starts by itself.** Whenever the attached remote becomes ready and every condition below holds,
the sync screen starts it without a press of a button[^r-autostart]:

* the remote is the one the account expects, judged by its skin; a different remote gets a notice that
  the wrong remote is attached[^r-autostart]
* the remote is connected and no download for it is already running[^r-autostart]
* the service has not marked the remote as blocked. When the client first sees a remote it asks the
  service for the remote's standing, and a remote marked as banished or locked is dropped as the active
  remote and a blocked notice is raised[^r-blocked]; the screen that notice leads to was not
  read[^unchecked]
* nobody is signed in on the person's behalf, as support staff can be[^r-autostart]

**A remote whose skin the client does not support is ignored** when it is plugged in, with no
message[^r-blocked].

## A sync, step by step

The order the client follows, and what a failure at each step means for the person[^r-sync]:

| step | what a failure there does |
|---|---|
| open the remote over USB and identify it | the person is asked to unplug the cable, plug it in again and retry |
| find the remote's record on the account by its serial, or add the remote to the account | the service's refusal is turned into one of its messages, below |
| check for firmware and compile the configuration, the two at once | see the two rows after this |
| the compile, asked about every three seconds for up to ten minutes | a compile the service reports as failed gets a screen of its own with a link to a help article; a timeout, a transport error or a cancel goes to the general error page |
| the firmware check | see [a firmware update](#a-firmware-update) |
| write the firmware first, if any is needed, then the configuration | the remote error popup, below |
| report the sync to the service as successful | |
| ask the service for the product's capabilities again | |

**The write waits for both halves**: the configuration goes to the remote only when the firmware check
and the compile have both come back[^r-sync].

**The route is chosen per product, from the capabilities the service declares for it**, as
[the service](service.md#compiling) describes: a product that declares provisioning, the Harmony Touch,
is provisioned and never compiled, and every other product is compiled, with the remote's language named
in the compile where the product declares a language capability[^r-route]. The Harmony 300 and 350
declare none, [the Harmony 300's features](../remotes/harmony-300/features.md) and [the Harmony 350's
features](../remotes/harmony-350/features.md), so on the client's reading their compile names no
language.

**A product with a screen is asked for a language before its first sync**: when the account record holds
no remote language yet, and the product has a colour screen, a screen with text rows, or the Touch's
certificate capability, the sync screen opens a language choice first[^r-language].

### How a sync recovers

**A failed sync is never resumed.** Nothing records how far it got; the next sync starts from the top, and
since a sync starts by itself, it starts again as soon as the right remote is ready once more[^r-autostart].

* **The cable comes out.** The remote's status becomes unplugged and the running job fails with a
  disconnection error, which is the one remote error shown as a dialog of its own[^r-recover]. There is no
  pause and no wait for the remote to return.
* **A step of the job fails with the remote still there.** The driver repeats a whole job script only
  where the script for that skin allows it[^r-repeat]:

  | family | identifying the remote | writing the configuration | a firmware update | learning a code |
  |---|---|---|---|---|
  | the Harmony One | once | once | once | once |
  | the Harmony 600, 650 and 700 | once | once | once | once |
  | the Harmony 300 and 350 | twice | twice | twice | once |
  | the Harmony Touch | twice | twice | twice | once |

  The Harmony 510 and 515 are identified up to three times and their other jobs run once[^r-repeat].
* **Every command waits 20 seconds by default**; a script can set its own time, and the restart at the end
  of a configuration write is given 60 seconds on the Harmony One and 45 on the Harmony 600, 650 and
  700[^r-timeouts].
* **On the Harmony 600, 650 and 700 a timeout at the very end of the configuration write counts as a
  success.** When the write has reported all of its progress and the error is the operation timing out,
  the client completes the sync as if nothing had gone wrong[^r-molson]. This is probably the restart going
  unanswered, which the client expects. No other family has this exception.
* **On the Harmony Touch an answer of 202 is waited out**, which the remote gives while a sync is in
  progress, [the sync flag](../architectures/harmony-touch/firmware.md). The client waits 15 seconds and
  sends the same request again, up to four times, for the request that starts a sync, the request that
  saves the provisioning record and the replies it posts back during provisioning; after the fourth retry
  the answer is passed on as it came[^r-202].

### What the person is told

**A failure on the remote's side ends in one popup**, built from the driver's error: a short description,
sometimes a second line, and a link to a help article. The errors fall into five groups[^r-remote-errors]:

| group | what the person is told |
|---|---|
| communication, which most errors belong to | the client cannot talk to the remote: disconnect it, wait a moment, reconnect it, and make sure the older Harmony software is not running |
| computer configuration | the computer's setup is not supported |
| browser | the browser is not supported, use a supported one |
| infrared | the command was not received correctly, try again |
| everything else | the client cannot go on, see help |

On the remotes that do not provision, a communication error enables the cancel button and disables the
next one, so the person can only back out[^r-remote-errors]. A cancel by the person ends the job with its own
error, not a failure message[^r-remote-errors].

**A failure on the service's side becomes a numbered application error.** A refusal the service states as
a fault carries a number, which the client looks up in a table of about forty messages, among them that
the remote is disabled, that its serial is invalid, that it is not compatible with this account, the
refusal [registering a remote](service.md#registering-a-remote) meets for a record that already has one,
that it is not supported, that the account has no devices, that the remote cannot be authenticated, and
that the servers cannot be reached[^r-service-errors]. A fault number the table does not hold, and every
failure that is not a fault at all, becomes a server communication error that names which service failed:
the configuration service, the update service or the content service[^r-service-errors]. Anything not caught on
the way goes to one global error page[^r-sync].

## A firmware update

**Firmware is decided beside the compile and written before the configuration.** With the update service
in use, firmware is written only when the remote's version is lower than the one offered or the remote is
in safe mode; with the older version list instead, any difference triggers an update[^r-firmware]. The
firmware goes first, then the configuration, in one job the person sees as one sync[^r-sync]. What the
update service offers is [the update service](update-service.md).

**On the Harmony Touch each piece of content is downloaded separately**, the firmware, the basic
settings, the favourites and the content of an upgrade, and a failed download of any of them ends in an
application error numbered for that piece[^r-touch-content].

**There is no recovery job in the sync.** A remote in safe mode is taken through the same firmware step,
which is the one case where a remote that is not behind is updated anyway[^r-firmware]; the Harmony 650 and
665 are the exception, since the client offers their skins no firmware at all,
[the version list](update-service.md#myharmonys-own-version-list). The hidden recovery
tool is a separate screen, [the recovery tool that names
it](update-service.md#the-recovery-tool-that-names-it).

## Teaching infrared codes

**The person points the original remote at the Harmony and presses the named button**; on the Harmony
One and the Harmony 600, 650 and 700 the capture has no practical time limit and runs until it is cancelled
or a signal arrives[^r-timeouts].

| what came in | what the person is told |
|---|---|
| the original remote held too close, no carrier or a damaged start of the signal, or an incomplete signal | the command was not received correctly, try again |
| nothing at all | no command was detected; the person may try again |

The driver tells the first three apart, and the person is shown the same message for all of
them[^r-remote-errors].

**Every command asked for is either taught or skipped, and skipping is limited.** After two skipped
commands the person is warned that the device may not work or may not be added, and asked whether to
go on teaching; skipping all of them means the device is not added, and the person is offered to start
the teaching again[^r-teach]. Which commands are asked for, and why the person
cannot skip the first ones, is [a device its catalogue does not find](clients.md#a-device-its-catalogue-does-not-find).

## Where it agrees with the classic client

Set beside [when the classic client's work goes wrong](classic-client-failures.md):

* **Both check before they write and write the configuration only after.** The classic client compares
  the file's intended remote with the remote; MyHarmony waits for the firmware check and the compile and
  identifies the remote by its skin[^r-sync].
* **Both take a remote in safe mode through the ordinary firmware step rather than a recovery job.** The
  classic client upgrades firmware as a job of its own; MyHarmony folds it into the sync, before the
  configuration[^r-firmware].
* **They repeat a failed write differently.** The classic client tries a region twice more;
  MyHarmony repeats a whole script only on the skins whose script allows it, which leaves the Harmony One
  and the Harmony 600, 650 and 700 with a single try[^r-repeat].
* **They part on a pulled cable.** The classic client pauses for up to 70 seconds and resumes the step;
  MyHarmony fails the job, and the next sync starts from the beginning by itself[^r-recover].
* **Both end in advice about the connection**: the classic client's one summary line points at the cable,
  MyHarmony's communication popup asks for the remote to be reconnected and the older software
  closed[^r-remote-errors].
* **In both the host judges a capture only by what it could not read**: the classic client by a window on
  its duration, MyHarmony by the driver's three infrared errors[^r-teach].

## What it does not cover here

The hubs have error codes of their own, about pairing and the home network, and they are not listed
here[^r-service-errors]. The screens of signing in and of managing an account were not
read[^unchecked].

[^d9]: Chosen by this project. [Decision 9](../../docs/decisions.md#d9)
[^r-build]: Stated by Logitech, in their client. The assembly version, 19.1.0.0, in the assembly information of its core, of its sync task and of its desktop services library.
[^r-autostart]: Stated by Logitech, in their client. The sync screen's model, `RemoteSyncUserControlModel`: its readiness test, which requires a ready status, no download running, a connection, no impersonation, the expected skin, no block and no hub failure, and its status setter, which starts the sync when that test passes; the wrong remote test in `GlobalState`.
[^r-blocked]: Stated by Logitech, in their client. The remote communicator's handling of a newly initialised unit, `RemoteCommunicator`, which asks the service for the remote's global status, clears the active unit and raises a blocked event for the banished and locked states, and skips a skin it does not support.
[^r-sync]: Stated by Logitech, in their client. The update manager, `RemoteUpdateManager`, from its activation by serial through the joined firmware and compile results to the completed sync and its report to the service; the compile retriever, `WebCompiledConfigurationRetriever`, with its three second poll and ten minute limit and its outcomes; the sync screen's handling of a compile error, with its help link, and of an unhandled error, which raises the global error task.
[^r-route]: Stated by Logitech, in their client. The sync screen's choice between provisioning and a compile from the product's capabilities, provisioning and certificate activation against the language capability, and the compile called with the remote's language or with a placeholder.
[^r-language]: Stated by Logitech, in their client. The ready to sync screen's navigation, which opens the language picker when the account record has no remote language, and the product test it uses in `GlobalState`: a certificate capability, a colour screen, or a first display with text rows, and no home control mapping.
[^r-recover]: Stated by Logitech, in their client. The update manager's unplugged status, the driver's disconnection error, and the error code helper's rule that only that error is shown as a dialog of its own.
[^r-repeat]: Stated by Logitech, in their client. The driver's task runner, `RemoteOperationTask`, which repeats a script after an error while its try count is below the script's limit, and the embedded per skin scripts, whose limit is the `maxtryonerror` attribute, absent and so one try on the scripts of the Harmony One and the Harmony 600, 650 and 700, two on the identify, configuration and firmware scripts of the Harmony 300, 350 and Touch, and three on the identify script of the Harmony 510 and 515.
[^r-timeouts]: Stated by Logitech, in their client. The driver's command class with its default of 20 seconds, and the embedded per skin scripts with the times they set, among them the restart step of the configuration script and a capture time on the learning script of ten million milliseconds.
[^r-molson]: Stated by Logitech, in their client. The update manager's handler for a finished remote operation, which treats an operation timeout at full progress during the configuration write on that family as a completed sync.
[^r-202]: Stated by Logitech, in their client. The remote communicator's test for a 202 answer, `Is202Error`, its wait of 15 seconds and its limit of four retries, applied to the sync request, the save of the provisioning record and the posted replies.
[^r-remote-errors]: Stated by Logitech, in their client. The remote communicator's error lookup, `GetRemoteError`, the desktop services library's map from a driver error to a message group, the remote communicator's message strings per group, and the sync view's handling of a communication error on a product that does not provision.
[^r-service-errors]: Stated by Logitech, in their client. The data access library's exception helper, `ExceptionHelper`, which turns a service fault into an application error through the common library's fault number map, `HPErrorToWebErrorMap`, and any other failure into a server communication error naming the service; the core controls library's message resolver and its message tables, the hub table among them.
[^r-firmware]: Stated by Logitech, in their client. The update manager's firmware decision, by the update service's version comparison or the version list, with safe mode forcing an update, and its order of the firmware before the configuration.
[^r-touch-content]: Stated by Logitech, in their client. The sync view's handling of a failed content download on a provisioning product, with an application error per kind of content, and the content types of the provisioning proxy, `HttpProxy`.
[^r-teach]: Stated by Logitech, in their client. The teaching task's message strings and models, `TeachIrUserControlModel` and `LearnIrUserControlModel`, the driver's infrared error descriptions, and the remote communicator's message group for a command that was not detected.
[^unchecked]: Not checked.
