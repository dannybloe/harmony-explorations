# Harmony One: display

A 2.2 inch colour touch screen, 176 pixels wide and 220 tall. It shows activities, devices and their
commands as rows and blocks a finger touches, a page counter, the battery, an infrared indicator and **a
clock**. The two strips beside it turn the page, and the two keys below it are labelled by it. Everything it
shows, apart from one screen, comes out of the configuration and not out of the firmware.

## The panel

<!-- generated:display -->
| field | value | from |
|---|---|---|
| raster | 176 by 220 pixels | `SCREEN_SIZES` in `packages/config/src/screens/render.ts`, measured from the configurations' full screen pictures |
| raster on the drawing | 176 by 220 | `one.ts`, which must agree with the row above |
| panel | colour | `packages/base/src/models.ts` |
| touch | yes | `packages/base/src/models.ts`, and `touch` on the drawing's screen is yes |

Generated from `packages/config`, `packages/usb` and the drawing by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

| | value |
|---|---|
| size | 2.2 inch diagonal, "LCD Size" in Logitech's manual |
| resolution | "220 x 176 (QCIF+)" in Logitech's manual; a full screen picture in a configuration is 176 wide and 220 tall |
| colour | "64,000 Color" in Logitech's manual |
| touch | capacitive, "Touch Screen Technology" in Logitech's manual. The configuration agrees on its own: base slot 17 is a touch hit map on this platform alone |
| pixel format in the configuration | two bytes a pixel, RGB565, high byte first; a raw picture is 5 plus two bytes a pixel, [the screens reference](../../config-format/screens.md) |

## What a person sees

* **The activity menu**, "My Activities", three rows a page, with "Options" and "Devices" above the two
  keys below the screen. Each row is the row picture, the activity's icon and its name left aligned;
  "Options" and "Devices" are drawn before the rows on the first page and after them on every later page; a
  row touched clicks, starts the activity and leaves device mode. The same layout is on all eighteen English
  compiles of Logitech's read, holding none to eight activities.
* **The device list**, three rows a page, reached from "Devices", with "Activities" below it. Each row is the
  row picture, the device's icon and its name left aligned in one to three lines. With no activity running it
  lists every device in one order; **while an activity runs** it lists the devices that activity's start
  switches on first, in that order, and then the rest in the order of the list shown with nothing running.
  **With no device at all** the list would be one page of "Devices" and "Activities" with no row, inferred
  and not seen.
* **A page counter** on a list of several pages: "2 pages" at the top and "1/", "2/" on each page; the arrows
  beside the screen "illuminate only if there are multiple pages", in Logitech's manual's words. **The
  configuration decides that, not the firmware**: a screen's entry list switches the pair of lights on and its
  leaving list switches it off, on every screen of several pages in the nineteen compiles of Logitech's read.
* **A device page** shows that device's commands as pads, and labels the two keys below it "Activities", or
  "Current Activity" while an activity runs, and "Devices", in the configuration's language.
* **An activity shows two screens**: a start up screen, "Keep the remote pointed at your system", titled
  "Starting" and the activity's name, and then a working screen, often with a Remote Assistant screen
  between them. The working screen shows the activity's commands six to a page, "Devices" on the right key
  below the screen and "Favorites" on the left where the activity has favourite channels; a command on it may
  be a sequence of commands and pauses.
* **Status icons**: an infrared indicator that "flashes whenever an IR command is being sent" and a battery
  indicator, in Logitech's manual; [the strip along the top](#the-clock-and-the-strip-along-the-top).
* **Options**: the remote's own menu, two pages of rows, "Turn Remote Assistant" On or Off, "Tutorial" and
  "Date and Time", then "Turn Screen Sounds Off" or On and "Screen Sensitivity", the bottom left key reading
  "Activities" or "Current Activity". Screen sensitivity offers five levels, Very Low to Very High, and
  confirms the one picked. Date and Time walks through pickers: Year, Month, Day, Hour, Minute and Time of
  Day, AM or PM; the Month picker leads to a Day picker of the month's 28, 30 or 31 days. A picker is up to
  six buttons, two to a row, except Year's three full width buttons and Screen Sensitivity's Medium alone in
  the middle row, with "Back" on the bottom left key, and on a screen of several pages its page and the count
  at the top, "1/5 pages".
  A slideshow of the owner's pictures is shown while the remote sits in its charging station, by Logitech's
  manual, which also starts it from Options, "Start Slideshow"; no compile read holds that row, and none
  holds a person's pictures.
* **The Year picker offers the year the configuration was built and the year either side**, on all nineteen
  compiles of Logitech's read. The European compiles' Hour picker counts 24 hours, "00" to "23" on four pages,
  a minute picked sets the clock and goes back to Options, and they have no Time of Day picker.
* **A picker frames one of its buttons** in one colour; which button is framed is the value of one state
  variable, and what that is to a person is not known.
* **The firmware's own screens**: Low Battery says "The battery level is low!" with "OK", USB Connected "USB
  Connected", the update and learning screens "Update Successful", "Upgrade Success", "Update in progress",
  "Learning..." and "Firmware upgrade in progress", and the charging problem screen "Charging problem.",
  "Contact customer support:", "http://supportinfo." and "harmonyremote.com". "USB Connected" is what the
  cable brings up.
* **Status screens** for a configuration the remote rejects: thirty, each titled "System Message: N", N the
  status code, over one to four lines of Logitech's words for it, such as "Go to Website" and "to update
  settings" for 0 and "Configuration" and "Corrupted" for 26; for 16 the one line "Battery Trickle\Charge",
  backslash and all; code 9's says "System Message: 9" over "LCD Module" and "Failed". They are held in a
  container of their own at external `0x002000`. A failed validation **latches** the screen until a power
  cycle on this model and on no other read; [behaviour.md](behaviour.md#after-a-write).
* **The welcome tour** is eleven screens, each a picture, a few lines of text at the left and "Exit" at the
  bottom right: "Welcome!", the arrows, what activities are, "Watch TV", selecting it, the display, another
  activity, the Help button, Help asking questions, the Off button and "It's that easy!". The arrows turn the
  page, and the Activities, Help and Off keys and the touch areas go on where a screen asks for them.
  Options' Tutorial row starts it.
* **The Remote Assistant at start** is five screens titled "PowerOff:" under "Remote Assistant:": "Welcome to
  your remote.", "Ensure all your devices are off" (twice), "Do you want to hide the Remote Assistant?" and
  "To hide the remote assistant, use the software to update the display settings for your remote.", with "OK"
  or "Yes" and "No" below. Starting the remote past it leaves them in the configuration, which holds a path
  back through Options' "Turn Remote Assistant On", not seen on a remote.
* **A configuration may leave the tour and the assistant out.** Options then has one page of three rows,
  Date and Time, Screen Sounds and Screen Sensitivity, with no page counter, and the remote starts on its
  ordinary screen; a One runs such a configuration, a form no compile of Logitech's holds. **The page keys'
  lights follow the screen's entering list, not its page count**, so a one page Options entering as the two
  page one does shows the page keys lit with nothing to turn to.
* **Help pressed with nothing on** runs the power off help, every screen titled "PowerOff": "Attemping to fix
  the problem..." (Logitech's spelling) while it sends some devices' power off again, then "Did that fix the
  problem? If not, the remote will ask you questions to help correct the problem.", and on No one question per
  device, "Is the TV off?", whose No sends that device's power off again and asks "Now is the TV off?", until
  Yes. With no device to turn off it shows "Nothing to do". Where every device's power is a toggle, one code
  for on and off, it sends nothing while attempting and goes straight to the first device's question after
  three seconds, without "Did that fix the problem?". Every question is answered through the keys below the
  screen, "Yes" the left and "No" the right.
* **Help pressed in an activity** runs the same screens titled with the activity's name: while attempting it
  sends some of the activity's commands again, and then asks per device whether it is on and set to its input,
  "Is the TV on?" and "Is the TV set to the HDMI 1 input?" with the device's and the input's own names, each No
  sending that command again; every way out returns to the activity's own screen.
  [The compiler page](../../architectures/harmony-one/compiler.md#an-activitys-help) has the rules.
* **Safe mode** lists five images, each with a checksum and a version; [firmware.md](firmware.md).

## The clock and the strip along the top

**The One shows the time**: small, the day and the time, such as `Sun 3:42`. The manual: "You can change the
date and time that appears on the Harmony One's screen", from Options. The Harmony 600, 650 and 700 show
none, [the 650's display page](../harmony-650/display.md). Where the time comes from is
[behaviour.md](behaviour.md#the-clock).

**The strip along the top is four screen programs of the configuration's own**: the battery gauge, one
of eight pictures by the firmware's gauge, at the top right; a second gauge on a second firmware variable,
probably showing charging, by what it draws, and not confirmed; the sending mark, the infrared indicator; and
the clock, the day, the hour and its colon, and the minutes. On all seventeen of Logitech's compiles of skin 54
read the hour is on a twelve hour clock; on both compiles of the European skin 59 on a twenty four hour clock.
The strip draws no AM or PM.

## Where a touch lands: the hit map

* **The screen grid** is three 50 pixel blocks at a 54 pixel pitch, one or two per row, never three.
  In pixels the blocks sit at rows 33 to 83, 87 to 137 and 141 to 191, and a bar runs from 191 to 253,
  past the bottom of the 220 pixel picture, so the panel's touch area reaches below what is drawn.
  Codes 48 to 53 are the up to six blocks on the screen, 43 and 44 the two places below it, and 46 and 47
  the two strips at its sides. **Which code lands where is per page**, in the order the configuration stores
  the rectangles: one activity page has the bar on 48 and 49 and the blocks on 50 to 52, and the next has the
  blocks on 48 to 50 and the bar on 51 and 52.
* **The two strips at the sides turn the page** and lie outside the drawn area, at panel `x` 765 and 3556
  against a display spanning 1257 to 3556. No page binds them, so paging is a default the firmware
  supplies.
* **The two keys below the display** are the rectangles at panel `y` 271, and which of them a page
  enables is the difference between the two list menus, in Logitech's compiles read:

  | | a device list page | an activity menu page |
  |---|---|---|
  | rows | 3 | up to 3 |
  | left key, `x` 1257, width 1395 | on 29 of 29 pages | on 6 of 6 |
  | right key, `x` 2406, width 1150 | on none of the 29 | on 6 of 6 |
  | what they bind | opcode `0x72`, all 29 | enter a mode, all 12 |

  A key with no rectangle is not enabled, which is what the right key is in device mode. The left key is
  labelled "Activities" there and "Options" in an activity, with "Devices" on the right.
* **An activity menu's rows** are 2600 panel units wide and 807 tall, start at the panel's left edge of
  1257 and step down by 872, on 11 of 11 rows.
* **Base slot 17** holds the screen's touch rectangles: up to eight items and the two side strips per page,
  the page chosen by the mode page's lead byte, and the hit test returns the first rectangle that
  matches.
* The geometry is fixed for the model: two remotes' configurations share every hit record and every
  rectangle size.
* **Panel to pixel, vertically**, `panel_y = 4356 - (872/54) * pixel_y`: 872 panel units is one list row
  and 54 pixels one text row, so the scale is their ratio and only the offset is fitted, with 233 of 235
  paired rows within five pixels. **Horizontally**, `panel_x = 1257 + ((3556 - 1257) / 176) * pixel_x`
  takes the display to span the gap between the inner edges of the two side strips; that is an assumption,
  since almost every rectangle is full width and barely constrains it, and no activity name depends on it.
  `packages/config/src/inventory/touch.ts` is the executable form.
* **A rectangle follows from what the screen draws** where it is a button or a key: a 50 pixel button
  picture on the grid has a rectangle of its own place and column, and a word drawn below the screen on the
  right half has the right key's rectangle. Rectangles drawn around text or pictures follow no such rule. How
  Logitech numbers the hit pages and their codes is
  [the modes and keys reference](../../config-format/modes-and-keys.md) and the platform's
  [compiler page](../../architectures/harmony-one/compiler.md).

## Which screens the firmware shows by itself

**One.** The 3.4 firmware takes a screen from the configuration by number only for status code 9, "LCD Module
Failed", after its display test fails at start; every other screen that is shown is shown because the
configuration's own lists enter it. The long form, and which screens nothing enters, is
[the platform's firmware page](../../architectures/harmony-one/firmware.md#which-screen-the-34-firmware-draws).
What Logitech's compiler puts on every configuration whatever the setup, 78 screens, is
[the platform's compiler page](../../architectures/harmony-one/compiler.md).

## How the screen is drawn

* **A page is drawn over what the screen held**: the firmware clears the whole screen at start up and on
  three of its own screens, and the routine that draws a page clears nothing before it, so a pixel a page
  leaves undrawn shows the screen before, and every screen has to draw its whole background. Read from the
  firmware's direct calls; not seen on a remote.
* **A screen can be filled with one instruction**, a rectangle in one colour,
  [the screen language](../../config-format/screens.md#filling-a-rectangle). Logitech uses it for the
  welcome tour's black background and for the frames round a picker's button.
* **The screens' background is black**: one whole screen picture, every pixel black, which Logitech's
  compiles store three or four times over. Of the seven blank screens the timers enter, six show three
  photographs of blurred lights instead, two screens each, and the seventh the charging screen's picture:
  they are the slideshow, the charging screen for five seconds and then each photograph for one, round
  and round while the remote charges, and a second ring of the same photographs nothing enters. The
  sizes, counts and timers are [the platform's compiler page](../../architectures/harmony-one/compiler.md#pictures).
* **The gauges leave pixels undrawn**: each gauge picture is 20 by 11, drawn at x 153 and y 4, and every one
  but level 0 of the battery gauge, a grey question mark, leaves its top row and left column undrawn, so what
  shows there is what was behind it; level 3 also leaves its bottom row and most of the right end of its body
  and tip undrawn. On all nineteen of Logitech's compiles read.
* **So does the charging problem's cross**, 87 by 62: it draws only a roughly round blob and leaves 4028 of
  its 5394 pixels undrawn, everything outside the circle, so the screen behind shows round it.

## Letters and pads

* **A letter is a stored picture, copied as it is.** The configuration carries its font sets, each glyph in
  its own colours, and the remote draws text by copying those pixels; it mixes nothing with what lies behind,
  so a smoothed letter is smoothed against one background colour chosen in advance.
* **Five faces**, at 11, 14 and 16 pixels and at 15 in two weights, each set in its own ink, over a shadow of
  its own on all but one; the button labels carry a dark shadow one pixel down and right.
* **How many font sets**: Logitech's compiles carry 16 to 18. The font select instruction takes its index as
  one byte and nothing in its handler bounds it, and a set past the eighteenth draws: a configuration
  carrying 31 shows its screens in sets 21 to 28 on a remote.
* **Which sets an English compile of skin 54 holds**: sixteen on every one, in the same faces and colours,
  and two more the setup brings, [the platform's compiler page](../../architectures/harmony-one/compiler.md#the-font-sets-logitechs-compiles-hold).
* **A pad** is a box 81 pixels wide and 50 tall at one of six places, two per row. On a device page a
  label's lines sit 20 pixels into the pad, or at 15 and 26, or 9, 20 and 31, in a 14 pixel set, which leaves
  a one line label's capitals 2 pixels below the middle; activity screens place them alike.
* **Logitech's pad colours**: a device page's pads are orange brown gradients averaging `#ae6a37`, an
  activity's a blue one averaging `#2b98ba`.
* **The colour keys**: two of Logitech's compiles draw a glossy circle over the pad labelled Red, Green,
  Yellow or Blue on one activity page; everywhere else the word sits on the ordinary pad.
* **The symbol keys**: one of Logitech's compiles draws a games console's triangle, circle, cross and square
  on an activity page each as a light grey glossy disc with the symbol on it in a colour of its own and no
  word; no device page draws a disc or a symbol.
* **An activity's working screen draws its title in the activity menu's title font**, not a device
  page's.
* **A device's name too wide for its page's title is cut short with `..`**: the title starts at x 6 on row 4,
  the widest drawn is 120 pixels and the narrowest start one letter longer than a cut title 123, so every
  title ends left of the sending mark the strip along the top draws at x 128.
* **A start up screen's title is one line**, "Starting" and the activity's name, joined by a blank of the
  title font's own rather than the space, a pixel wider than the space. A text is stored once and every
  later copy of the same codes points at it, on this model as on the 600 family.

## Not known

* The panel part and the touch controller.
* The horizontal scale of the panel to pixel transform.
* Whether the date on screen, not only the time, matches the configuration's stamp.
* What the slideshow and the infrared indicator look like on a remote.
* Whether the One runs a configuration that leaves out the screens nothing enters.
