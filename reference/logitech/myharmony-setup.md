# What MyHarmony asks, and what it accepts

MyHarmony, [Logitech's clients](clients.md), walked a person through every change to a remote as a
series of screens. This page lists those screens in the order the client shows them, for a first setup,
for adding a device and for adding an activity, says what each one lets a person choose or skip, and then
lists the limits the client itself puts on what a person types. It is in this project's words, with nothing
of Logitech's wording.

**It is a catalogue of what one host asked, not a statement about what a remote can hold.** The client's
limits are its own choices, and a limit the remote itself sets belongs to that model's pages, [the
remotes index](../remotes/README.md). Everything here is read in the decompiled client and
its workflow manifests and was never run; a step marked "probably" is a guess about code that was not
read in full. The calls the same screens end in are [the calls, in order](data-model/calls.md). What the
client tells a person when a job fails is [when MyHarmony's work goes wrong](myharmony-failures.md).

**How the order is known.** Each part of the client is a task with a manifest, a state machine that names
one view per screen and the condition that moves from each view to the next, and the guided first setup
is the same manifests followed through their guided conditions[^r-manifests]. The screens' own models say
what each step asks and when it lets a person go on.

## A first setup

**Signing in leads to a short welcome, an overview of the setup, and then the devices, the activities and
a sync, in that order**[^r-first-setup]:

1. **Sign in**, or create an account, with its email verification and licence agreement screens.
2. **Welcome**, and on the products that need it a page of product information and the Wi-Fi and pairing
   screens of a hub.
3. **The setup overview.**
4. **Copy or start new.** The person is asked whether this remote replaces an older Harmony, and offered
   to copy the devices and activities from that remote's account, or to set up from new[^r-first-setup].
5. **Devices**, one after another, as [adding a device](#adding-a-device) below, each ending in the
   question whether to add another.
6. **Activities**, as [adding an activity](#adding-an-activity) below, unless the product holds none, in
   which case the setup goes from the devices straight to the sync[^r-first-setup]. A Harmony 300 is such a
   product, [the Harmony 300](../remotes/harmony-300/README.md).
7. **A summary of the activities.**
8. **A language for the remote**, asked once before the first sync on a product with a screen,
   [when MyHarmony's work goes wrong](myharmony-failures.md#a-sync-step-by-step).
9. **The sync**, which starts by itself when the remote is ready.

**The guided screens offer a way back and a way to save and sign out**, the second after a confirmation
that tells the person how close the setup is to finished[^r-first-setup]. The
screens of signing in were not read beyond the manifest[^unchecked].

## Adding a device

1. **The maker and the model number**, typed into two boxes, with an example for each and a note that
   the order of devices does not matter but the exact model number does. The maker's box completes from a
   list of makers[^r-add-device].
2. **When the catalogue finds no exact match**, the person is shown what was typed and a short list of
   devices the catalogue thinks were meant, and chooses one of them, insists the typed one is right, or
   types it again[^r-add-device].
3. **When the catalogue holds several versions of the device**, the person is asked whether the remote
   that came with it is at hand. With it, a few of its commands are taught so the version can be told
   apart; without it, the most common version is used and the person is told so[^r-add-device].
4. **When the catalogue does not hold the device at all**, the person describes it and teaches it, as
   [a device its catalogue does not find](clients.md#a-device-its-catalogue-does-not-find) sets out. A
   person who has no original remote for such a device is told it cannot be added and when to try
   again[^r-add-device].
5. **The device is added**, and the person sees how many devices the remote now controls and is asked
   whether to add another. At the product's maximum the person is told the limit is reached and can only
   go on[^r-add-device].

**A device's settings are their own screens afterwards**: its name, its inputs, how it is switched on and
off, its delays, how often a command is repeated, whether it stays on between activities, and whether its
power commands are right[^r-manifests].

## Adding an activity

1. **The kind of activity**, from a list, with the activities already made shown beside it[^r-activity].
2. **Its name**, filled in from the kind, which the person may change, and on a product that takes
   pictures an icon[^r-activity]. A second activity of a kind already made is given a number after its
   name until the name is free[^r-limits].
3. **The devices that take part**, with the ones the client recommends already chosen. The person may
   add or remove any, but must keep at least one, and must keep a device that can do what the kind needs:
   a playback device for a film, a device that changes channels for television, a music device for music,
   a game console for a game, and so on[^r-activity].
4. **One question per role**: which of the chosen devices shows the picture, which controls the volume,
   which changes channels, which plays, each with the client's recommendation already chosen[^r-activity].
5. **The inputs.** The person is asked to note down the inputs each device uses, and then, device by
   device, which input it should be set to when the activity starts, with an answer for a device that is
   not set to any input and one for an input missing from the list. For a device that steps through its
   inputs, the person ticks the inputs in use and says whether the device skips the unused
   ones[^r-activity].
6. **A confirmation** that lists the setup, and the devices not used, which will not be switched on.
   Changing the device that changes channels warns that every favourite channel will be deleted, and
   changing an activity warns that its button assignments go back to the defaults[^r-activity].

**The steps that do not apply are skipped**: the manifest moves past the roles, the inputs or both
straight to the confirmation, probably when no chosen device has one to ask about[^r-manifests]. A cancel
at any step asks for a confirmation and saves nothing[^r-activity].

## The limits it enforces itself

**Every limit below is the client's**, set on the box a person types in or checked before the next button
is enabled; none is read from the remote or the service unless the row says so.

| what | the client's limit |
|---|---|
| a device's name | 1 to 30 characters, not already a device's name, ignoring case and surrounding spaces, and not an activity's name. Twelve characters are refused: the comma, `$`, `<`, the backtick, both round brackets, the backslash, the colon, both quote marks, `>` and the underscore[^r-device-name] |
| an activity's name | 1 to 30 characters, not starting with the digit 0, not already an activity's name, ignoring case and surrounding spaces, and not a device's name. An underscore cannot be typed, and one that is pasted is removed[^r-limits] |
| an activity's icon | a JPEG or a PNG under 2 MiB, on the products that declare activity icons[^r-limits] |
| the name of a taught command | up to 20 characters, typing filtered by key[^r-key-filter] |
| a sequence's name | up to 20 characters, the same filter, not empty, not the name of another sequence, and holding at least one letter or symbol, so a name of digits alone is refused[^r-key-filter] |
| a label on the screen | up to 20 characters, not empty, not a single digit, and not the label of another button on the same screen[^r-labels] |
| a favourite channel | a number of up to 9 characters, digits with a dot or a dash allowed only near the start, and a label of up to 8 characters that no other favourite has[^r-channels] |
| the name of an input added by hand | up to 20 characters, letters, digits and spaces only[^r-key-filter] |
| a maker, while typing | up to 50 characters[^r-add-device] |
| a picture for the screen, on the products that take one | at least 240 by 320 pixels and under 5 MB[^r-pictures] |
| devices on a remote | the product's maximum as the service states it, the max devices column of [the remotes index](../remotes/README.md#every-model-with-a-record)[^r-counts] |
| activities on a remote | the product's maximum when the service states one; it states one for the Harmony 350 only, which is one, [an activity limit](../remotes/README.md#an-activity-limit), so for every other product the client sets no count[^r-counts] |
| favourite channels | the product's maximum as the service states it[^r-counts] |

**The device name check is narrower than its message.** The message tells the person to use only
letters, digits, spaces and hyphens, and the check refuses only the twelve characters in the table, so an
accented letter, a full stop or an ampersand passes[^r-device-name].

**The key filter is by key and not by character.** It lets through the letter and digit keys, the space
bar, the keypad's operators and a few punctuation keys, and the digit keys with shift held as well, so
what reaches the box depends on the keyboard layout[^r-key-filter]. It acts on key presses, so a pasted
name is probably not filtered at all.

[^r-manifests]: Stated by Logitech, in their client. The workflow manifests, one `WFM.taskconfig.xml` per task package: the add device task's views, among them the device settings, delay, command repeat, leave on and power command views, and the activity task's views with the conditions that skip the roles and the inputs; the workflow library that loads them, `WFMTaskConfig`.
[^r-first-setup]: Stated by Logitech, in their client. The sign in task's manifest, its views from the sign in through the welcome, product information and setup overview views and its guided conditions to the add device, activity and sync tasks; the add device manifest's first view, which offers to copy settings or start a new setup, and its question whether to add more devices, with separate conditions for a product with activities and one without; the save and sign out confirmation of that question's strings.
[^r-add-device]: Stated by Logitech, in their client. The add device task's model search control, `ModelSearchUserControl`, with its maker box limited to 50 characters while typing; the strings and models of its views for a typing mistake, for several versions of a device, for whether the original remote is at hand, for a device that cannot be added, and for the device added, with its message at the maximum.
[^r-activity]: Stated by Logitech, in their client. The activity task's views and their strings in order: the type selector, the name view, the device selector with its rule that at least one device and a device of the needed kind stay chosen, the role selector with one string set per role, the inputs introduction, the input selection, the active input view and the settings confirmation with its warnings; the cancel confirmation each view shares.
[^r-limits]: Stated by Logitech, in their client. The activity name view's model, `ChangeActivityNameViewModel`: its name check, its removal of an underscore, its numbering of a repeated name, its picture types and its size limit of 2097152 bytes behind the activity icon capability; the name box's maximum length of 30 in the view's layout.
[^r-device-name]: Stated by Logitech, in their client. The rename view's model, `RenameDeviceNameViewModel`, whose name check refuses a name holding any of twelve characters stored as a static array in the add device assembly, read in its intermediate code; the name box's maximum length of 30 in the view's layout; the message of the rename strings.
[^r-key-filter]: Stated by Logitech, in their client. The common library's key filter, `TextValidator`, which lets through the letter keys, the digit keys with or without shift, the keypad's digits and operators, the space bar, and the dot, minus and slash keys, with shift the minus, slash, plus and colon keys; its callers in the teach command and sequence views, the sequence view's name checks and its limit of 20, and the missing input views, which use the letter and digit filter alone; the maximum lengths of 20 in those views' layouts.
[^r-labels]: Stated by Logitech, in their client. The screen button customisation model, `InlineLCDButtonCustomizationViewModel`, with its checks for a duplicate label, a label of one digit and an empty label, and the maximum length of 20 in the customisation views' layouts.
[^r-channels]: Stated by Logitech, in their client. The favourite channel control of the common controls library, `EditFavChannelControl`, whose label length defaults to 8 and is set by no view; the channel number pattern of the favourite channel views and their number box of 9 characters; the add favourite channel model's check that no other favourite has the label.
[^r-pictures]: Stated by Logitech, in their client. The remote settings task's strings for choosing a picture, which state the minimum size and the file limit.
[^r-counts]: Stated by Logitech, in their client. The product fields the client compares a count with, the most devices, activities and favourite channels of a product, in `GlobalState`, the activity summary and dashboard models and the favourite channel models.
[^unchecked]: Not checked.
