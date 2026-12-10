# Logitech's world

A Harmony remote never worked alone. A person described their devices and activities in Logitech's
software on a computer; Logitech's service turned that description into a configuration, the file the
remote runs; and the software wrote the file to the remote over USB. The devices came from Logitech's
catalogue, which knew the infrared codes of each one, and new firmware came from a separate update
service.

That side is the half of a Harmony nobody holds in their hand, and it is the half that can disappear.
**What is still alive**: the configuration service still answers, compiles and serves its catalogue; the
update service still serves firmware; and the older software's service, which the oldest remotes depended
on, is gone, its remotes keeping whatever configuration they last received, as Logitech's
[discontinuation notice](https://members.harmonyremote.com/EasyZapper/Help/FAQShowById.asp?FaqId=1220)
says.

* [The product line](product-line.md): which models Logitech sold, under which names, and which its
  software stopped serving.

The detail of that side is kept in the repository and not on the website: [Logitech's
clients](clients.md), from the classic desktop software to MyHarmony and Harmony Desktop, and the user
manuals; [what the classic client sends to a remote](classic-client.md) and [what it tells a person when its work goes
wrong](classic-client-failures.md); what MyHarmony [tells a person when its work goes
wrong](myharmony-failures.md) and [asks when a remote is set up, with the limits it
accepts](myharmony-setup.md); [the configuration
service](service.md) and [the software update service](update-service.md); [the device
catalogue](device-catalogue.md); [the data model](data-model/model.md) of what the service stores; and [the
calls, in order](data-model/calls.md) that put a setup on it and compile it.

**These pages say what Logitech's software does and what its service answers.** Where a statement about a
remote rests on Logitech's word alone, in a manual, a client or the catalogue, with neither the firmware nor
a remote to confirm it, the sentence says so, and the firmware wins wherever the two disagree.
