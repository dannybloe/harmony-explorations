# harmony-explorations

Logitech's Harmony remotes were among the best universal remotes ever made. You told Logitech's software
which equipment you had and what you wanted to watch or listen to, and the remote did the rest: it
switched everything on, picked the right inputs and sent each button to the device that needed it.

The remote does all of that by itself, but changing what is on it has always gone through Logitech.
Logitech stopped making Harmony remotes a couple of years ago and has been closing down the services
behind them since. [The original desktop software stopped working in May 2025](https://support.myharmony.com/en-nl/download), and the MyHarmony service that still
programs the newer models could go the same way at any moment. When it does, a remote keeps doing what it
did the day it was last synced, and nobody can add a device or change an activity on it again.

This project sets out to learn everything there is to know about these remotes, so that they can be
programmed without any Logitech service at all: what the configuration file on the remote holds, what the
firmware does with it, how a computer talks to the remote over USB and how the infrared codes are built.
What we learn goes into [FreeHarmony](https://github.com/dannybloe/FreeHarmony), a program for your own
computer that reads the configuration off your remote, lets you change your devices and activities and
writes it back. No account and no server, so nothing that can be switched off. It is early days and there
is nothing to install yet.

## The reference

Everything we have found out is collected in
[How a Harmony works](https://dannybloe.github.io/harmony-explorations/): what the remotes do, each model
in depth, and the configuration file, the USB protocol and the infrared codes. Each fact says how we know
it, whether it was read in the firmware, measured on a remote or taken from Logitech.

It is a work in progress and some of it will turn out to be wrong. Much of the analysis was done with the
help of an AI, which is why every conclusion is backed by a test that fails when it stops being true, and
why mistakes are corrected in the open rather than quietly.

## Where we are

These remotes are on the bench: the Harmony One, 300, 350, 515, 525, 555, 600, 650, 665, 700, 785, 880, 885 and Touch,
and a Harmony Elite with its Harmony Hub.

* On the Harmony One, 600, 650 and 700 we can read the configuration and account for every byte of it, and
  each of them has run a configuration we built ourselves from scratch, without copying anything from a
  Logitech file.
  The Harmony 665 runs on the same platform as the 600, 650 and 700, with a firmware version of its own, 0.5;
  we have read its configuration and its memory, it has run a configuration we built ourselves, written through the
  record taken of its configuration, and its own configuration has been put back.
* The Harmony 525 can be read completely, and we have written its own configuration back to it. Logitech
  no longer builds configurations for this model at all. The Harmony 515 and 555 run on the same platform, each
  with firmware of its own; we have read their configurations and firmware and written neither yet.
* The Harmony 300 and 350 use a different protocol, and we can read and write them both. We account for
  every byte of their configuration, and one configuration we built from scratch runs on both: the two are
  one remote as far as a configuration is concerned, once one small addition keeps the 300 from hanging.
* The Harmony Touch uses that protocol too, but it takes no configuration file. During a sync it asks the
  computer for a handful of documents, its devices, activities, buttons, infrared codes and settings, and
  puts its configuration together itself. We answer those requests in Logitech's place, and a complete
  setup we built from scratch, devices, activities, codes and a background picture, nothing copied from a
  Logitech document, has run on it and sent the right codes.
* The Harmony 885 we read completely and have written configurations to, its own and one with a device we
  added. The Harmony 880 runs the 885's firmware with its own model number and has its own startup program
  underneath; we have read it completely, every key included, and written nothing to it yet. The 890 and 895
  we know from configurations other people sent in.
* The Harmony 785 runs on the 885's platform with the Harmony 720's firmware. We have read two of them
  completely and written nothing yet: the last steps of a write have to be checked in their firmware first.
* The Harmony Elite and the Harmony Hub belong to the Touch's generation: the hub holds the setup and sends
  the codes, and the remote shows what its hub holds. We have read the hub's firmware and know from it how a
  hub is reached over the home network without Logitech's service. Of the two on the bench we have read only
  who they are and what version they run, and we write to neither of them.

## Sending us your configuration

Every configuration helps, whatever the model. Each one shows how Logitech's software set up a remote
with devices and activities we have never configured ourselves, and that is exactly what we learn from.

Read the configuration off your remote with concordance, as described under backing up below. Then open an
issue telling us which model you have and what is set up on it, and we will arrange a private way to send
the file. Please don't attach it to the issue: this repository is public and a configuration can't be
published here. A configuration holds the devices and activities you set up, and no account details.

Issues are also welcome when something in the reference doesn't match what your own remote does.

## A remote in a drawer

If you have a Harmony lying around that is not on the bench list above, and you would like to help this
project, we would be glad to have it. A remote on the bench lets us check what a configuration only
suggests: we can read it, measure what it sends and, in time, write a configuration of our own to it. Please
get in touch by email before sending anything, so we can tell you whether it is a model we still need; the
address is on the maintainer's [GitHub profile](https://github.com/dannybloe).

## Backing up your own remote

If you own a Harmony, back up its configuration now, whatever happens to this project: a remote that
loses it can't be given a new one. [concordance](https://github.com/jaymzh/concordance) is an existing
command line tool that reads it off:

```sh
concordance -c my-remote-config.EZHex     # the configuration
concordance -f my-remote-firmware.bin     # the firmware, on older models only
```

The firmware read works on the older models, such as the Harmony 880, 885 and the 520 and 525 family.
On a Harmony One, 600, 650 or 700 it returns no usable firmware because of two entries in concordance's
own list of remotes, so there the configuration is what to keep,
[docs/concordance-notes.md](docs/concordance-notes.md).

Use lower case flags only. `-c` reads the configuration and `-C` writes one to the remote, `-f` reads the
firmware and `-F` overwrites it. A missed shift key is the difference between a backup and a reflash, and
a filename without any flag lets concordance decide for itself, which for a configuration means writing
it.

## Licence

MIT, see [LICENSE](LICENSE). Logitech and Harmony are trademarks of Logitech International S.A., used
here only to say which hardware this is about. This project is not affiliated with Logitech.
