# Todo: FreeHarmony

**Kept for reference only.** [todo.md](../todo.md) holds the FHSDK's work, the libraries, the reference and the tools
an application builds on, and nothing of the application itself. What belongs to FreeHarmony is here, so it stays in
sight; a new FreeHarmony todo is written when the FHSDK is far enough, and these items move into it or into
FreeHarmony's own tracker on GitHub, decided then. An item that turned out to be the FHSDK's own moved to a chapter of
[todo.md](../todo.md), and one the FHSDK already does was dropped.

---

## 1. The app

- [ ] 1.1 The interface
- [ ] 1.2 A Harmony 300 or 350 shown by its own printing: the keys send the same codes on every printing, but the European Harmony 300 prints its favourites 1, 3 beside TV Input and 2, Teletext, 4 below, so a favourite is placed by the key the user sees, from the drawing `h300eu`
- [ ] 1.3 FreeHarmony's imports moved to the packages' explicit public surfaces and `@freeharmony-sdk/lab` out of its product dependencies; the library half is done, and this half waits for the pass that opens the FHSDK up to it again
- [ ] 1.4 Every action of the application is a named command with data in and a result out, and the interface's own buttons call those commands, so a second caller needs nothing extra; asked for on 28 November 2026, before the interface is built
  - [ ] 1.4.1 An assistant (a language model) as that second caller, talking to FreeHarmony and never to the FHSDK directly, since FreeHarmony holds what the FHSDK does not: the person's setups, the shelf, the remote on the cable, its backup, what is unsaved and what is behind
  - [ ] 1.4.2 The commands run with the interface following along, so the person sees a device appear or an activity change as it happens, and equally with no interface action at all: the assistant sets a whole setup up and the person opens the document afterwards and finds the activities as discussed
  - [ ] 1.4.3 The assistant can read what the person sees (what is open, what is selected, what the check says) and can point at a field as well as change it
  - [ ] 1.4.4 Writing to a remote, deleting a setup and overwriting a backup stay actions a person confirms; the assistant prepares them and stops there
  - [ ] 1.4.5 Two ways in over the one command list: a chat panel inside FreeHarmony on the person's own model or key, and FreeHarmony as a local server an outside assistant connects to, switched on by the person; optional, and the application works the same without either
- [ ] 1.5 Subscreens in the interface one level deep: a device's or an activity's screen may hold subscreens, and a subscreen holds commands only; the SDK builds a subscreen inside another and a document holding one stays valid, shown as it is and not offered for making (decided 28 November 2026)
- [ ] 1.6 A sync's `differs` ending handled: the person is told the remote no longer holds what its record says and offered a backup first (`holdsWhatItsRecordSays`, then the adoption) or to write anyway (`whenTheRemoteDiffers: 'write'`), where the SDK no longer takes a backup during a sync; and every switch over a sync's event kinds has a branch for a kind it does not know, since the SDK adds kinds
- [ ] 1.7 A learn screen built on the SDK's `learnOneCode` from `@freeharmony-sdk/usb/write`: its events shown as they come (listening and press now, each report, one outcome), a stop, the capture turned into a device's command with `codeOfCapture` and read back with `captureNumbers`; the bench's learn page is the model, and learning on a person's own remote waits for a decision that lets a learn take its identity from the adoption record
- [ ] 1.8 A command's tuning in the interface, per command of a device: how many times a press sends it, how long one press holds it, how long a held key waits before it repeats and how fast it then repeats, and its lead in, set through the SDK's `recipe.setDeviceCommand` on the document's `RecipeSending` fields, so a person fits a held volume key to their own receiver (R89)
