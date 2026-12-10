# How a Harmony works

A reference to the Logitech Harmony remotes: what they do for the person holding one, what each model
is, and how their configuration files, their USB protocol and their infrared codes work. It is for whoever
builds for these remotes.

Each page says what is true now, plainly, and for which models: a statement holds for the models and
firmware builds it names and no wider. Where something rests only on what Logitech's software or manual says,
the sentence says so; a guess or an inference is written as one; and each page ends with what is not known.
The pages hold no history of how a fact was found. Where two sources disagree, both are written down;
[the Harmony 650's device limit](remotes/harmony-650/features.md) is such a case, its manual saying five and two
of Logitech's tables eight.

The pages start plain and grow technical the further in you go. The first two sections are for anyone
who owns a Harmony; the formats are for whoever wants to read or write the files themselves.

## Contents

**[How a Harmony works](how-a-harmony-works.md)**: activities, device mode, and what the remote does
when you press a key. Start here.

**[Remotes](remotes/README.md)**: one entry per model, the Harmony 300, 350, 515, 525, 555, 600, 650, 665, 700,
720, 785, 880, 885, 890, One, Touch and Elite, and the Harmony Hub, each with its keys, its screen, what it can
hold, how it behaves, its memory, its firmware and how it talks over USB, and its drawing where one exists.

**[Architectures](architectures/README.md)**: what several models share because they run the same
firmware on the same kind of hardware, stated once:
[the 600, 650, 665 and 700](architectures/harmony-600-650-700/README.md),
[the One](architectures/harmony-one/README.md),
[the 525, 515 and 555](architectures/harmony-5xx/README.md),
[the 300 and 350](architectures/harmony-300-350/README.md),
[the 880, 885 and 785](architectures/harmony-880-885/README.md),
[the 890 and 895](architectures/harmony-890-895/README.md) and
[the Touch](architectures/harmony-touch/README.md).

**The formats**:

* [The configuration file](config-format/README.md): what a remote stores, section by section, from
  the container to the screens.
* [Talking to a Harmony over USB](usb-protocol/README.md): the commands a remote answers, its identity
  and how a configuration is read and written.
* [Infrared](infrared/README.md): how a command becomes light, the code families and how a remote sends
  them.

**[Logitech's world](logitech/README.md)**: a short overview of the side of a Harmony that lived at
Logitech, and the models they sold.

**[Glossary](glossary.md)**: every term these pages use, and whether it is Logitech's word, a standard
one or one coined here.

**[The SDK](sdk/README.md)**: the libraries for building an application that sets up a Harmony, with a
guide of worked examples, the shapes of the documents it takes and gives, and a reference of every name it
offers.
