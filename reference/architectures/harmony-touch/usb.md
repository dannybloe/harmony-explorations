# Harmony Touch: the platform on the cable

A remote of this generation is talked to over USB by **opening a named file**, reading or writing through a
handle and closing it, rather than by asking for bytes at an address, by Logitech's client. Its configuration
does not travel that way as a file at all: the remote fetches what it needs through the computer, which only
carries the requests, by Logitech's client. The protocol itself is [the file protocol](../../usb-protocol/file-protocol.md);
this page is what this generation does with it. What the SDK does with a Touch, and the files it reads, is
[the Touch's usb.md](../../remotes/harmony-touch/usb.md).

## Two protocols, chosen by the architecture number

Logitech's client picks a protocol from the architecture number: 9, 12 and 14 are its "legacy" list and take
the command protocol of the Harmony 525, One, 600, 650 and 700, and every other number takes the file
protocol. Its templates divide the same way: 19 of their 23 skins take the file protocol and none takes both.
So 17 and 18, the two numbers this generation is given, get the same answer, which is why nothing in the
client depends on which of the two a Touch is, [README.md](README.md).

The Harmony 300 and 350 speak the file protocol too, and that is where its transport's rails are described,
[their usb.md](../harmony-300-350/usb.md). What differs on this generation is below.

## A write is checked by the remote, with `MD5`

A write through the file protocol ends with the host handing the remote five checksum parameters, a type, a
seed, an offset, a length and an expected value, and the commit runs only if the remote answers that the
file matches, by Logitech's client. **On this generation the type is `MD5`, with seed 0**, in Logitech's
templates for the Touch's package and the Ultimate Hub's; on the Harmony 300 and 350 it is an XOR of 16 bit
words with seed `0x4321`. What a remote answers to a write is not known.

## Provisioning instead of a compile

**Logitech's service does not compile a configuration for a Touch, and MyHarmony never asks it to.** The
client chooses a sync route from the capabilities the product declares, by Logitech's client:

| the product declares | the route | what happens |
|---|---|---|
| `SupportsCertificateActivation` or `SupportsProvisioning` | provisioning | the configuration is marked not required and the remote is provisioned |
| `LocaleEnabled` | compile | the service compiles, the client downloads the file and writes it |

A Harmony Touch declares `SupportsCertificateActivation` and not `LocaleEnabled`; a Harmony One and a
Harmony 600 declare the reverse. Harmony Desktop agrees from its own side: of the skins it supports, it
compiles for every one but 99, 102 and 112, the Touch, the Ultimate One and the 950.

**On the provisioning route the remote is the client and the computer is its network**, and the whole proxy
conversation goes through **one file on the remote, `/sys/hlapi`**: the computer opens it for writing, writes
one request, closes it, opens it for reading and reads the answer. No request and response command `0x08` is
sent, the addresses the remote asks for are logical, and a get carries no body. A request is a line of text
naming an area and a command, `vnd.logitech.setup/vnd.logitech.sync` for example, with its arguments URL
encoded after it; an accepted request is answered with the word `Response`, a comma and JSON, and a long
request is announced first by a `Content-Length` line. The seven skin 99 templates in Harmony Desktop's client
that name `/sys/hlapi` use only open, write, read and close.

**A sync goes two ways, and the two are separate conversations.** Changes made on the remote go up, when the
client asks for them; the account comes down. Both are as a Harmony Touch does them with Harmony Desktop.

**Up, the remote's own changes**, as with Logitech's client handing over changed settings; answered by a host
other than Logitech's, the remote hands up its whole Settings document with no tag in the same way,
[answering a sync](answering-a-sync.md#a-sync-end-to-end):

1. the computer asks the remote to sync its own changes, then asks it for work, a proxy read naming a
   session
2. the remote answers with one `put` request: the logical address of its settings and **the whole settings
   document**, URL encoded, with no entity tag, even when only a few settings changed, such as the screen and
   button brightness and the background
3. the computer sends that document to Logitech's service, the same as parsed JSON, and writes the service's
   answer back to the remote, again the same document, with its status, type and entity tag
4. asked for work again, the remote asks for `proxy://Finished`, which is acknowledged; and when the
   computer asks a second time for the remote's changes, the remote has none and asks for
   `proxy://Finished` only

With nothing changed on the remote, the first list holds only `proxy://Finished`. **The client asks for the
remote's changes only when the account has no sync pending**, among its other conditions, by Logitech's client:
with edits waiting on the account, it goes straight to the sync down, and a sync down after edits on the
account sends no request for the remote's changes. **Changes then waiting on the remote never reach the
account**: the sync request empties the queue that would carry them up, read in the firmware,
[setup](api/setup.md#setupsync), and not seen on a remote.

**Down, the account**, on an account without favourites or pictures and on one with both:

1. the computer reads the remote's provisioning information, then tries two writes the remote refuses, one
   of them its clock
2. it tells the remote to sync and asks for work; the remote answers with six web requests, each the verb
   `get` and a **logical** address in Logitech's own scheme, `harmony://...`, with an entity tag on all six,
   or on all but the settings; the settings go untagged when a setting was changed on the remote, which saves
   them without a tag, [favourites and settings](favourites-and-settings.md#settings-field-by-field)
3. the computer performs them against Logitech's service and writes all six answers back in one request,
   each the document with its status, type and entity tag
4. with favourite channels on the account, the remote then hands over an empty list, and after it asks for
   one content address at a time: one `content://1.0/user;...`, one `content://1.0/device;...` and one
   `content://1.0/service/<id>`
5. then for its pictures, in one list: the user's own, a background and its small twin, by **absolute**
   `https` address on Logitech's user image store, and the channel logos by the logical scheme,
   `content-image://1.0/station/...`, or `content-image://1.0/image/...` for a logo the user uploaded; each
   answered as a PNG, `image/png`, in base64
6. it asks again, and the loop ends when the remote asks for `proxy://Finished`, which is acknowledged

Without favourites or pictures, steps 4 and 5 are absent and the remote asks for `proxy://Finished`
straight after the six.

The write to the clock, in a sync down, is the time and a time zone into `/sys/time`, and **the remote
refuses it** with the error marker; the hand over of changes writes nothing to it. The clock can be set on
the remote's own screen, [the Touch's memory](../../remotes/harmony-touch/memory.md#what-the-remote-keeps-outside-its-documents);
whether a computer sets it some other way is not known.

**The remote's configuration is documents of Logitech's service**: the account's activity, device, button map
and protocol lists, the remote's context and settings, and, with favourites, the user's, device's and
service's content documents, [favourites and settings](favourites-and-settings.md), each as parsed JSON the
same as the service answered the computer, and every picture byte for byte the one fetched. They are
Logitech's own data model, [the data model](../../logitech/data-model/model.md). **So the host holds no
compiled configuration for a Touch**, and no amount of asking the service differently produces a file, by
Logitech's client.

**What a host other than Logitech's server would have to answer, and what the remote checks of each answer, is
[answering a sync](answering-a-sync.md).** Every name the remote answers on the cable and every request its
engine takes through `/sys/hlapi` is [the API](api/README.md).

**Reading a configuration back as a file is switched off in Logitech's own template.** The template that
writes a Touch's user configuration carries the read of the same file commented out, under a header calling
it "for testing only", and a Touch has no file at the Harmony 300 and 350's configuration path. A stored
document can be read back through `/sys/hlapi` instead,
[proxy](api/proxy.md#can-a-stored-document-be-read-back).

## Not known

* Whether the other products of the generation declare the same capabilities as the Touch.
* What the request and response command `0x08` is for; a sync does not use it.
* What a remote asks for when the account holds a Sonos, Roku, speaker or home control device.
* What a remote hands up for a change other than a setting, a favourite's order or a command.
* Whether MyHarmony, or another product of the generation, syncs the same way.
