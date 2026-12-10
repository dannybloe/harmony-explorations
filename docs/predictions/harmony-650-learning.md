# Predictions: the Harmony 650 learning a code

Written on 30 November 2026, before any learn was run on a unit, for the bench test
`packages/bench/irtests/done/650-learn.json`. Nothing here has been measured; every number below is either read off a
file or predicted from the reading in `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code".

## The question

Does the learn session read in the 0.2 build do on the bench Harmony 650 what the reading says, and does the
capture it returns describe the code the sender sent? A learn is the command protocol's `0x70`, the reports the
remote sends while its receiver listens, and `0x80`; `packages/bench/bin/learn-code.ts` runs one and files it. Each
press is seen three ways: what the sender's file states, what the Flirc hears, and what the 650 captured.

## How the run goes

Every learn is started at the bench, from the bench's learn page, `/learn.html`, on a bench started with the learn
rail's two switches, `HARMONY_ENABLE_WRITES=1 HARMONY_LEARN=1 make bench`, with the infrared monitor listening beside
it. The 650 is the only remote on the cable. Before every learn it is taken off the cable and put back, after the
sender is on the right page, because the carrier is reported only for the first flash its receiver hears in a stay
on the cable; then **Start learning** is pressed, and the key once the page says "Listening: press the key now". The
page shows the capture beside the frame the monitor heard in the same session and whether the two read as the same
number, and files both in the lab's `reads/`. **The first run is three learns**, the spare One's LG TV Mute, the
original LG remote's Mute and one with nothing pressed, which waits out the session's 30 seconds; the other learns
below follow once those three have come back. The sender is the spare Harmony One holding its test setup, lab
`work/fast-sync-one/one-test.json`, then the original remotes of four of its devices as the control.

This section said each learn was started from the chat by the coordinating session, with the learn script, once
the 650 was back on the cable. That was how the two learns of the earlier attempt ran, `archive/test-notes/harmony-650.md`,
"Learning a code", and the first of them showed why the bench needs its own start: the remote left the bus during
the session and the script stopped with nothing filed.

## What the sender's file states

Read off `one-test.json.built.bin` in the lab with the codec's own readers: each record's carrier, how many times
one press sends the code (`irSendsPerPress`, the copies of the held block that end the first block) and the first
block's flashes and pauses. Every first block opens with a silence of 50 ms, which no receiver hears.

| device | key | code | carrier | sends per press | flashes in a press | pause between frames |
|---|---|---|---|---|---|---|
| LG TV | Mute | `Toshiba 32 Bit` `0x20DF906F` | 38001 Hz | 1, a frame and one repeat frame | 36 | 40222 |
| LG TV | Volume Up, held | `Toshiba 32 Bit` `0x20DF40BF` | 38001 Hz | 1, then a repeat frame each 108 ms while held | 36, then 2 per repeat | 40222, then 96077 |
| Plasma | Mute | `PanasonicV2 48 Bit` `0x400401004C4D` | 36401 Hz | 3 | 150 | 74800 |
| Denon | Mute | `Sharp 48 Bit 2` `0x2A4C0284E86E` | 38001 Hz | 3 | 150 | 73611 |
| KPN | Mute | `Toshiba 32 Bit` `0x20FF30CF` | 38001 Hz | 1, a frame and one repeat frame | 36 | 39112 |
| Kodi | Mute | `Toshiba 32 Bit` `0x77E1A019` | 38001 Hz | 1, a frame and one repeat frame | 36 | 41332 |
| Switch | 1 | `Toshiba 32 Bit` `0x807F40BF` | 38001 Hz | 1, a frame and one repeat frame | 36 | 40222 |
| Sony HT | Mute | `Sony 15 Bit` `0x140A` | 40000 Hz | 3 | 48 | 22200 |

Durations are microseconds, and a family is named as Logitech's catalogue names it. The One's keys in device mode were read through the document toolkit's own questions
on the same setup: Mute on each device sends that device's Mute, the Switch's 1 its 1.

## The predictions

1. **A short press of the One is captured whole.** The session listens for a second after the first report, which
   is longer than any first block above, so each capture holds the flashes the table gives, `2 x flashes - 1`
   durations, and is not cut in a flash.
2. **The carrier comes back within a few hertz of the file's**: about 38000, 36400 and 40000 Hz. The period is
   measured over the whole first flash, a header of 2400 us or longer on every code here, so it averages over
   ninety cycles or more.
3. **Each flash comes back about one carrier cycle shorter than the file states, and each pause one cycle longer**:
   about 26 us at 38 kHz, 27 at 36.4 kHz and 25 at 40 kHz. The receiver measures a flash from its first edge to
   its last, and the last cycle's lit part is not counted.
4. **The codec reads the same number out of the capture as out of the file.** `codeOfCapture` keeps the capture
   as it came, and the frame reader `codeReadings` reads its first frame; for the four `Toshiba 32 Bit` codes that
   is the number in the table, as the test of `codeOfCapture` shows on a constructed capture. What it reads out of
   the other three families' captures is not predicted.
5. **The held Volume Up is captured as the first block and then repeat frames**, 9000, 2250 and 560 every 108 ms,
   until the stop about a second after the first report; the last repeat may be cut, which the capture states.
6. **The learn with nothing pressed ends with nothing heard**, after the five seconds `--wait 5` gives, and the
   remote is stopped all the same: the session's record says "nothing heard" and holds no learn report.
7. **The steps marked "nothing should be heard" send nothing**: neither the One's page change nor the 650's
   replug and learn put a frame on the Flirc, which has to be on firmware 4.10.7 or later for the Denon's codes.
8. **A second learn without a replug is refused**, the carrier words being spent; the run does not ask for it,
   and a capture refused for that reason is a missed replug and not a finding.

**The control, the original remotes.** Each short press reads as the catalogue's number for that device's
command where the remote sends the code the catalogue states: LG Mute `0x20DF906F`, LG Volume Up `0x20DF40BF`,
Panasonic Mute `0x400401004C4D`, Panasonic Volume Up `0x400401000405`, Denon Mute `0x2A4C0284E86E`, Denon
Volume Up `0x2A4C0280E86A`, KPN Mute `0x20FF30CF`, KPN Channel Up `0x20FF00FF`. How many frames an original
remote sends on a short press, and how it repeats while held, is not predicted: that is what the control is for.

## What would falsify the reading

* **Every duration and the carrier off by one factor**, the carrier's ratio to the file's and the durations'
  ratio agreeing: the 0.2 build's Timer3 does not count microseconds. Its clock source is read in the 700's 2.8 and
  not in the 0.2 image, so this is the most likely way for the units to be wrong, and the two ratios come from
  different words, the calibration and the flashes.
* **A capture refused as not opening on the carrier's three words right after a replug**: the flag that arms
  calibration is cleared somewhere else than at USB mode entry, or the receiver heard something before the press.
* **The stop unanswered while the session plainly ran**: the stop is not taken in the learning state.
* **Reports missing or words missed** on a short press: the endpoint is not drained fast enough at this polling,
  which the capture refuses rather than mends.
* **The remote staying in USB mode after it is taken off the cable following a session**: the session's state
  survives the stop on this unit.

## Scored

Not yet run.
