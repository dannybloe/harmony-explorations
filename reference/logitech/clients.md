# Logitech's clients

A person set up a Harmony with a program on their computer, and Logitech made three of them over the
remotes' life: the **classic client**, the Harmony Remote Software the oldest remotes were set up with,
whose service is now closed, as Logitech's
[discontinuation notice](https://members.harmonyremote.com/EasyZapper/Help/FAQShowById.asp?FaqId=1220) says; **MyHarmony**, which carried the later remotes on, among them the
Harmony One, 600, 650, 700, 300 and 350, as the notice and MyHarmony's
[firmware version list](https://files.myharmony.com/Assets/Firmware/VersionDbDefaults2.xml) show; and **Harmony Desktop**, a later
application that still programs a Harmony 700. Each remote also came with a **user manual**. All
four are Logitech's own statements about the product, and each is good for something different.

**MyHarmony and Harmony Desktop split by computer, not by generation.** MyHarmony is a 32 bit application
for Windows and for macOS up to 10.14; from macOS 10.15 on it no longer starts. Harmony Desktop is the 64 bit
application Logitech made for macOS 10.15 and later, and it does not run on anything older, as Logitech's page
[Harmony and macOS](https://support.myharmony.com/harmony-and-macos) says. That page lists the remotes it supports as the Harmony 200, 300, 350, 600, 650, 665, 700, Touch,
Ultimate One and 950, and sends the hub based remotes to the mobile application. **The page
leaves out the Harmony One and the application does not**: its own list of supported skins holds the
Harmony One's skin 54. Both sign in to the same account.

| source | what it is | what it is good for |
|---|---|---|
| the classic client | a Java desktop application, not obfuscated | what is sent to a remote, packet by packet, and what Logitech believed about each architecture's memory, [on the wire](classic-client.md) |
| MyHarmony | a Silverlight application in a Chromium shell, probably fetched from Logitech's servers when it runs | which call to make to the service, in which order and with which arguments; its generated service proxy is [the data model](data-model/model.md) |
| Harmony Desktop | a native shell around a hosted web application | the per model packet templates of the file based remotes, and the calls it declares to the service |
| the user manuals | documentation written for owners | what a feature was for, and what the remote does from the point of view of somebody holding it |

**None of them is the authority on what a remote does; the firmware is.** A client says what one host
sent and believed, so a fact about a remote resting on a client alone says so, and where the firmware has
been read and the two disagree, the firmware wins. One client is wrong about
an architecture's own container layout, [the classic client](classic-client.md).

## The classic client

**It is the software that drove these remotes for a decade, and it executes rather than builds.** It
carries no container cookie anywhere and models no activity and no codeset: a configuration reaches it
from the service as finished bytes, and every class named for a device is transport or an
exception. What it does to a remote is [its own page](classic-client.md), and what it
tells a person when a sync, an upgrade or a learning session fails, and what it does next, is
[when its work goes wrong](classic-client-failures.md).

**It has three transports, chosen from the product id**: one for the remotes this reference reads over
USB, and two more for platforms that speak something else. Its tables of platforms and skins are
[the architectures](../architectures/README.md#platforms-and-product-ids) and
[the remotes index](../remotes/README.md#where-the-skin-numbers-come-from).

**A learned code is measured on the host and judged on the server.** The client measures the carrier
from the remote's own cycle count, adds adjacent durations of one kind together rather than appending
them, and accepts a capture only by a window on its duration; whether a capture is usable comes back from
the server, and nothing on the host classifies it. The service that does it is
[the analysis service](service.md#the-analysis-service).

**Teaching is driven by the server in both eras.** The classic client fetches a list of commands to
teach by name, walks it, captures each and uploads it, with an empty capture for a command the person
skipped, and teaches a single power toggle when the list is empty. It uploads a capture as XML: a
carrier frequency and a sequence of pulses and spaces in microseconds, where Harmony Desktop sends
the one string [the analysis service](service.md#the-analysis-service) takes. Both probably merge two
intervals of the same kind into one.

## MyHarmony

**MyHarmony keeps no protocol of its own.** Its USB layer carries no command byte: every operation is a
string name, resolved against an XML script per skin and operation, probably with a packet writer and
interpreter per platform family that assemble packets from that script. The scripts ship inside the
client, and one is fetched from Logitech's template service only when the client's list of models asks for
a newer version than the one it carries, or when it carries none. The driver's script manager,
`RomTemplateManager`, loads a script embedded in the driver under its skin and operation unless the model
list, `DesktopServiceConfig.xml`, embedded beside the scripts, names a higher version, and queues a download
from the template service for a script it cannot load. It probably models no physical keypad either: no
row, column or scan code is in what was read of it, and its button mapping utilities are the on screen
keyboard's. Buttons are named entities that come from the server, and the firmware resolves the name.

**Its sync chooses a route from the product's declared capabilities.** A product declaring
`LocaleEnabled`, a Harmony One or a Harmony 600, is compiled; a product declaring provisioning support, a
Harmony Touch, is provisioned and never compiled. The calls are
[the service](service.md#compiling).

**It holds the shape of its guided setup**: a workflow manifest per task, for signing in, managing an
account, the dashboard, adding a device, setting up an activity and syncing a remote among them, each a
state machine with one view per screen and the conditions that move between them. They are the only
surviving statement of what Logitech asked its users, in what order, per device and per activity. What
they ask, and the limits the client puts on what a person types, is [what MyHarmony asks, and what it
accepts](myharmony-setup.md); what it tells a person when a sync, a firmware update or a learning session
fails, and what it does next, is [when MyHarmony's work goes wrong](myharmony-failures.md).

### A device its catalogue does not find

**Where a search finds no device, MyHarmony has the person describe it and teach it.** It asks the person to
be sure of the maker and the model, then which kind of device it is, which it turns into Logitech's numeric
device type; then how the original remote switches it, one button for on and off, two buttons, or not at all;
then, for a kind it asks inputs of, how the remote changes them, a button per input, one button stepping
through them, or an on screen menu. The kinds it asks inputs of are the televisions,
projectors and monitors, the combinations with a DVD player or a VCR, the receivers, amplifiers and mini
systems, and the audio and video switch; every other kind it gives none.

**It names the first commands to teach itself, and the person cannot skip them**: `Power Toggle`, or
`Power On` and `Power Off`, with a space, for the way the device is switched; `Input` and the input's name,
with none, for each input a button of its own reaches; `InputNext` for inputs stepped through; and
`ShowInputMenu`, `NextInput`, `PreviousInput` and `SelectInput` for an input menu. The device's power and inputs
name those commands, and its power on delay is 3500 milliseconds. What else to teach comes
from the service, per kind of device, after those. It sends the device as one added with no match, with its kind, maker and model, and each
taught command with its learned raw code.

## Harmony Desktop

**Its native half is a transport and knows nothing else**: a HID channel with a read and a write, a
command object holding outgoing packets, an expected packet count and a timeout, and a device record of
vendor id, product id, version, report lengths and skin. No command name, no opcode and no configuration
structure is in it.

**The protocol is data, served per model.** The hosted application builds each command out of XML
attributes, and the packet layout for a model is one file per operation per skin, twenty three skins in
all, served from Logitech's content network and listed in the client's own cache manifest. Two
things in it are this reference's only source: the **per skin protocol templates** of the file based
remotes, [the file protocol](../usb-protocol/file-protocol.md), and the **encoder** for a file request's
parameters, and a Harmony Touch answers both.

**It reads differently from MyHarmony where the two overlap, and MyHarmony describes these remotes.**
Everything Harmony Desktop can do MyHarmony can do as well, so a reading taken off Harmony Desktop
describes the later generation it was written for. Where the two disagree, MyHarmony's reading is the one
that holds for the Harmony One, 600, 650 and 700.

## The user manuals

**A manual is weak on mechanism and strong on intent**, the opposite of the firmware: it does not say what
a packet looks like, it says what the system was for. The most telling is the Harmony 880's, on
how a learned code was turned into a stored one, [Infrared](../infrared/README.md).

The manuals describe the product as a person meets it, and [how a Harmony works](../how-a-harmony-works.md)
quotes them. The models they cover are [the product line](product-line.md).

## Not known

* Which further commands the service asks MyHarmony to teach for a device its catalogue does not hold, per kind
  of device.
