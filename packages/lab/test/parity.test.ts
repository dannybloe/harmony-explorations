/**
 * The two fixture tables must name the same files under the same logical names.
 *
 * There are two of them because there are two suites, and the port is only provably equivalent
 * if both read the same bytes. A name present on one side only produces a golden vector nobody
 * checks, which looks exactly like a passing test.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { IMAGES, PARSEABLE_EXCLUDED } from '../src/index.ts';

const REPO_ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..', '..');

function pythonImages(): Record<string, string> {
  const source = readFileSync(join(REPO_ROOT, 'tests', 'lab.py'), 'utf8');
  const block = /^IMAGES = \{$(.*?)^\}$/ms.exec(source);
  assert.ok(block, 'tests/lab.py has no IMAGES table in the expected shape');
  const out: Record<string, string> = {};
  for (const m of block[1]!.matchAll(/^\s*'([a-z0-9_]+)':\s*'([^']+)',/gm)) {
    out[m[1]!] = m[2]!;
  }
  return out;
}

test('the TypeScript and Python fixture tables agree', () => {
  assert.deepEqual(IMAGES, pythonImages());
});

test('the Python table was actually parsed, rather than read as empty', () => {
  // Without this, a change to lab.py's formatting would turn the check above into a comparison
  // of two empty objects, and it would pass.
  //
  // Exact, and the number is the point: the floor that stood here was 18, which was the size of the
  // table when it was written. The table is 58 entries now, so the guard had been satisfied by 31% of
  // it for weeks, and a regex that lost two thirds of the lines would have passed.
  //
  // 62 since the Harmony 895 was registered, section 177, 63 since the Harmony 350's config, section
  // 194, 65 since its firmware and the package it came in, section 196, and 68 since three files of
  // MyHarmony's own source, sections 202 and 203. 69 since the classic client's own wire log,
  // section 210, which is the first fixture here that is a capture rather than a file off a device,
  // 72 since the classic client's three single byte memory services, section 211, and 77 since
  // five more of the same client's HID services, section 213. 78 since the update service,
  // section 214, whose region table is the source end of a closure against the wire log above. 80
  // since two regions Logitech's own client read off a Harmony One, section 215.
  // This is a **pure text** check on lab.py, so it runs with no lab at all and is what
  // `make test-nolab` caught, four times now, when the count was left behind by a registration.
  // 81 since `one_spare_20260830`, the fourth state of the spare Harmony One, read on 30 August 2026.
  // 82 since the read taken after the first write, section 222.
  // 90 since the fourth region read of the spare Harmony One, section 246.
  // 91 since the read taken after the write of section 247.
  // 92 since the read taken after the revert of section 248.
  // 93 since the programmed Harmony 350, section 262.
  // 94 since the one device differential, section 263.
  // 95 since the Harmony 300, section 264.
  // 97 since the Harmony 525's erase block, section 268: the first **region** read of a remote other
  // than the spare Harmony One, and the first added because a configuration read was the wrong
  // shape rather than out of date.
  // 101 since the other four blocks of that region, section 270, which completes it: five blocks
  // from `0x820000` to `0x870000`, of which two hold the tail of an earlier configuration and two
  // are erased throughout.
  // 106 since the spare Harmony One's region has been read again before each activity write,
  // sections 276 and 277 and the round after them: a write invalidates the dump the next write
  // compares against, so each one needs its own base and each base is a fixture.
  // 107 since the compare base for the working screen write, section 279.
  // 108 since the compare base for the power off write, section 280.
  // 109 since the Harmony 650's config block, the compare base for its first write, section 281.
  // 110 since the bench Harmony 650's own firmware, which is not the published package's, section 281.
  // 111 since that unit's identity page, which is what keeps the Harmony 600 out, section 281.
  // 112 since that unit's whole configuration region, write-config.ts's compare base, section 282.
  // 113 since that region again after its delay write, the compare base for the revert.
  // 114 since the 650's state variable snapshots across a bare restart, section 283.
  // 115 since its data memory dumps across a third restart.
  // 116 since the variables' own bank across a fourth.
  // 117 since the configuration region after its composed device, section 285.
  // 118 since that region after the introduction tour was skipped, section 286.
  // 120 since the reads either side of 1.4.4's composed activity, section 291.
  // 121 since the region after the screen light timer went to 20 seconds, section 292, 122 at 10.
  // 123 since the spare Harmony One's region before its four page activity menu, section 293.
  // 124 since the 650's region after LG kijken's own device list, section 294.
  // 129 since the Harmony 700's internal pages twice and its staging region, section 295, and 132
  // with its pages after the repair and the 650's page 0xFE beside them.
  // 137 with the five reads either side of section 296's sync, 141 with section 297's four, and 142 with the staging read before that sync, 143 with the 700's configuration region on 2.8, 144 with that region after section 300's write, 145 with that write's output.
  // 154 with section 301's nine: the region after the delay write and after its revert, the three
  // write journals, the three infrared runs and the bench's monitor log. 155 with the Harmony 600's
  // configuration region before its first write, and 159 with section 302's external flash read,
  // rehearsal output and the two reads after it, and 161 with its two internal page reads, and 162 with its region after the KPN delay write,
  // and 172 with that region put back, the two write journals, three memory reads and two bench runs
  // with their monitor logs, section 303.
  // 174 with the two settings store reads over USB, section 304, and 177 with the store before and
  // after the KPN slot was cleared and that write's journal, section 305, and 180 with the bench test,
  // the variable bank and the store read after the start that followed it, and 184 with the 45 written
  // again, heard and put back, and 186 with the Harmony 650's configuration after the same television
  // was added to it and that account record's power settings, and 187 with the catalogue's own,
  // and 188 with that catalogue entry's timing record, and 189 with the archive's raw features capture, and 191 with section 306's two compiles, and 192 with the original remote's power presses, and 194 with the power threshold run, and 197 with section 307's three compiles, and 198 with section 308's one, and 199 with the Harmony 650's region before section 309's test device, and 200 with its region after it.
  // 212 with section 335's third bench configuration and its three bench runs.
  // 214 with two contributed Harmony 650 configurations, section 323.
  // 216 with the first harvest compile on the Harmony One and the Harmony 650, section 337.
  // 217 with the 650's region before the clock check.
  // 219 with the starting setup's region and configuration.
  // 220 with the bench 650's region after its first write, the base for the next write.
  // 221 with the region after that write, the base for the one after it.
  // 223 with the options setup's region and configuration.
  // 224 with the region read before a write.
  // 225 with Logitech's sequence compile, section 343.
  // 227 with the favourites compile and the region read after its sync, section 344.
  // 228 with the Remote Assistant off compile, section 345.
  // 229 with the tilt sensor off compile, section 346.
  // 230 with the region read before a write.
  // 231 with Logitech's compile of the whole test setup, 5.2.
  // 232 with our first file as written, 233 with Logitech's clean compile of the test setup, 234 with the region before a write, 235 before the next, 236 before 7.1, 237 after its stopped probe, 238 with the probe, 239 before 7.5.
  // 242 with the friend's Harmony One, two reads, and Harmony 525, 243 with the region before a write, 244 before the next, 245 with a file stuck on it, 246 before the freeze's variant A, 247 before the fixed one, 248 before its bright test colours, 249 before another, 250 before another, 251 after it, 252 with the one bit control on it, 253 before the empty configuration, 254 before its blended letters, 255 before the setup built from nothing, 256 before the next, 257 before its two cosmetic changes, 258 with the Harmony 700's region before its empty configuration, 259 with it on, 260 before the test setup, 261 with its six devices on, 262 with its seven, 263 with them in bright colours, 264 with the Harmony 600's region before its empty configuration, 265 with it on, 266 with the mark at 0, 267 in grey 2, 268 with its letters blended, 269 with the five device setup on, 270 with the six device file on, 271 with the spare Harmony One at the start of the Harmony One compile track, 274 with the three harvest compiles for the One.
  // 291 with the client's two write templates for the Harmony 300 and 350, 293 with
  // the 350's firmware upgrade template and the client's firmware type converter.
  // 295 with the bench 350's own bootloader and safe mode image, read off it as files, 1.4's open half.
  // 297 with the bench 350's two power on delay runs on the receiver, 1.8.
  // 298 with the Harmony 350 configuration of harmony-decompiler issue 37, the long press, 2.4.
  // 299 with the bench 350's device key run, 2.3.
  // 300 with the bench 350's every key run, 2.2.2.
  // 302 with the bench 350's two runs on Logitech's compile of the test setup.
  // 304 with the bench 300's two key runs.
  // 308 with the Harmony 300's three firmware images and the Harmony 350's application, each read off its
  // unit, which `tests/harmony_300_350/test_harmony_300_350_images.py` compares.
  // 311 with the three files of the bench 300's run on the compile with event 0xFF bound,
  // and 312 with the bench 350's check of the same file, and 314 with the empty configuration's run and its monitor log,
  // and 316 with the final build's runs on the bench 350 and 300.
  // 320 with the Harmony Touch's two update packages, the hubs' production package and the bench Touch's
  // identity file, which `tests/harmony_touch/test_harmony_touch_image.py` reads.
  // 321 with the recording of a Touch sync through Harmony Desktop, `packages/usb/test/touch/touch-recording-decoder.test.ts`,
  // the first trial, and 323 with the full setup's sync and the reverse sync after it.
  // 324 with the Harmony 515 from onyiaic as it came, and 328 with its two firmware images and the two
  // kkong42 posted for the model, and 329 with the classic client's arch 8 constants, which
  // `tests/harmony_880_885/test_harmony_885_bootloader.py` closes the bootloader unlock against.
  // 338 with the two bench Harmony 885s' configurations and regions, each read twice, and unit A's clock.
  // 342 with the four keypad watches of the two bench Harmony 885s, and 343 with
  // unit B's colour and transport keys asked by position.
  // 355 with the Touch's first `getconfighash` read, which had been registered on the
  // TypeScript side alone, and the eleven files of the first bench sync answered by this project and its recovery.
  // 380 with the 25 files of the second bench sync, the one the remote committed, and the config hash around it.
  // 422 with the 42 files of 6.8: the set of the remote's own documents with tags of ours, the sync that
  // delivered it with 200, the config hash after it and the third `--unchanged` run.
  // 526 with the 104 files of 6.9: the four sets that each change one value and put it back, the eight config
  // hash reads around their syncs, the four syncs and the closing `--unchanged` run, and the three bench runs that
  // timed the sequence's delay.
  // 528 with the two infrared monitor runs of the Touch's 3.2 bench checks, which 7.1's engine model is calibrated on.
  // 539 with 7.1's ten bench runs and the monitor log holding them and the live retest of its three missed presses.
  // 601 with the 62 files of 8.1: the device set and its put back, the three config hash reads, the two syncs of
  // nine request lists each, the closing `--unchanged` run, the bench run and the monitor log.
  // 661 with the 60 files of 8.2: the activity set and its put back, the three config hash reads, the two syncs of
  // eight request lists each, the closing `--unchanged` run, the bench run and the monitor log.
  // 726 with the 65 files of 8.3: the favourites set and its put back, the three config hash reads, the two syncs of
  // eight request lists each with the replies to their two writes of content, the closing `--unchanged` run, the
  // bench run, the monitor log, and the 7.1 favourites test run again after the put back with its two shorter starts.
  // 784 with the 58 files of 8.4: the settings set and its put back, the three config hash reads, the two syncs of
  // eight request lists each with the reply to their kept write, and the closing `--unchanged` run.
  // 853 with the 69 files of 8.5: the removal set and its put back, the five config hash reads, the first try that
  // stopped with the seven files it kept, the two committed syncs of eight request lists each with the reply to their
  // kept write, the closing `--unchanged` run, the bench run and the monitor log.
  // 925 with the 72 files of 8.6: the setup set and its put back, the three config hash reads, the two committed syncs
  // of eight request lists each with the reply to their kept write, the closing `--unchanged` run, the ten 7.1 bench
  // runs on the setup with the three attempts started again, and the monitor log.
  // 928 with the 3 files of 9.1: the set built from nothing, its put back, and the account's description.
  // 983 with the 55 files of 9.2: the empty set and its put back, the four config hash reads, the empty sync of four
  // request lists and the put back of eight, each with the reply to its kept write and the put back's to its line up,
  // the closing `--unchanged` run, the photograph of the favourites page and the monitor log.
  // 1046 with the 63 files of 9.4: the three config hash reads, the two committed syncs of eight request lists each
  // with the reply to their kept write and the forward run's to its picture write, the closing `--unchanged` run, the
  // one 7.1 bench test on the set with its two attempts started again, the monitor log and the two photographs.
  // 1059 with the Harmony 885 track's 13, merged from its branch: unit A's whole flash twice and its
  // configuration after the first block write, unit B's three of 1.8, its four of 1.4, 2.1's composed file and
  // B's two of 2.1. 1060 with 2.3's composed file, 1061 with B's region before 2.3's write, 1064 with 2.3's file as written, read back and the clock, 1067 with the first Harmony 785's configuration and whole flash twice, 1070 with the second's, 1072 with the
  // Harmony 515's configuration region read twice, 1073 with a contributed Harmony 880 Pro's key dump, 1075 with the
  // spare Harmony One's region before a document was first synced to it and after, 1078 with that document, the
  // bench run on it and the monitor's log, 1079 with the bench Touch's power source as first read.
  // 1105 with the 26 files of the test setup's recipe synced to the bench Touch through `syncDocument`: the document,
  // the set its build kept, the journals of the dry run and the commit, the three config hash reads, and the committed
  // sync of eight request lists with the replies to its kept write and its picture list's write. 1112 with the bench
  // Harmony 555's seven: its configuration, its region read twice, its two firmware images and the two kkong42 posted.
  // 1114 with Logitech's compiles of a Harmony 650's and a Harmony One's record once an activity held start and end
  // steps. 1117 with the bench Harmony 665's three: its configuration and its whole flash read twice. 1122 with its
  // two internal pages read twice each and the application 0.5 cut out of them. 1124 with its configuration region
  // read twice, the compare base for a write. 1126 with that region read twice again under our combined bench
  // document, the compare base for putting its own configuration back. 1238 with the 112 files of the six stored
  // documents read back off the bench Touch: the set the last sync delivered, a config hash read between runs, and
  // every exchange of the eight runs with the document each finished run decoded. 1293 with the 55 of the three
  // favourites documents read back off it: the put back set that last delivered them, the three request lists of the
  // adoption's sync that asked for them, and every exchange of the three runs with the document each decoded. 1294 with
  // Logitech's compile of the Harmony 300's record once a DVD recorder joined it. 1295 with the Harmony 350's record once
  // a television whose input holds a key joined it. 1296 with the same record once its activity was saved again with
  // that television changing channels as well. 1308 with three bench runs' documents and run files: a device's input
  // sent on every start on the Harmony 650 and the Touch, both ways, the Touch's two sets, and a held input on the 300.
  // 1313 with the bench Harmony 880's five: its configuration, its whole flash read twice, its keys read with the key
  // page, and the bootloader a contributor read off a second 880, which its own is compared with.
  // 1322 with three bench runs on the Harmony 650, an activity's Help, subscreens and three tuned commands: their two
  // documents, the three runs and the monitor's log of the tuned run, and the taken over compile's document, run and log.
  // 1329 with two bench runs: the Touch's favourites, icon and sequence at a start, its two documents and their sets and
  // the run, and the Harmony 650's subscreen way back, its document and run.
  // 1331 with the spare Harmony One's subscreens and own icon run, its document and run. 1334 with the Harmony 350's
  // held key run, its document, run and the monitor's log. 1347 with five bench runs on the Harmony 650, an activity's
  // start and end steps, keys chosen, a repeat count, an activity switched off and a device and an activity removed:
  // their five documents and five runs, and the monitor's log of three of them. 1372 with 25 learns on the Harmony 650,
  // the whole captures, the broken ones and two other codes that a learn's agreement is held to. 1377 with a learned
  // code sent by the Harmony 650: the two documents, the learn, the bench run and the monitor's log. 1380 with that
  // learned code on its usual keys by the KPN's role: the document, the bench run and the monitor's log. 1383 with the
  // 650's run of a delay after an input change, a delay between commands, a key given a sequence and a device key given
  // nothing: the document, the bench run and the monitor's log. 1387 with the first learn on the Harmony 600, 700 and
  // 665 and the spare Harmony One, the four runs. 1389 with the first learn on the Harmony 300 and the 350, their two
  // runs. 1394 with the code the 300 learned sent by the unit: its document, the bench run and the monitor's log, and
  // the KPN box's own remote heard during the 650's learn test, that test's run and the monitor's log. 1397 with the
  // same on the Harmony 350: its document, the bench run and the monitor's log. 1407 with the same on the Harmony 600,
  // 665 and 700 and the spare Harmony One: the four documents, the four before them, and the one run and its log.
  // 1409 with two learns a held key's repeat is taken from: the Harmony 650's Denon Mute with a broken middle frame and
  // the Harmony Touch's KPN Channel Up stopped in a flash. 1427 with every learning unit's learn of the KPN's Channel
  // Up once the session followed Logitech's client: nine runs that kept a code, six of the Harmony 700's that did not,
  // the Harmony 300's unanswered attempt and the bench test's two records. 1450 with the Harmony Touch synced in Dutch:
  // its document, the set kept, the two journals, the record the sync went through and eighteen files of the run. 1457
  // with the learned Channel Up held down on the Harmony 650 and 300 and a device of learned codes on the 650: three
  // documents, two bench runs and the monitor's log under two names. 1467 with the same held down on the Harmony 665
  // and the Harmony Touch: the 665's document, the Touch's learn, document, kept set, journal and three files of its
  // sync, and the one bench run of both with the monitor's log. 1470 with three bench region reads, the Harmony 600
  // under the tuned setup and under the six device file for model number 71, and the Harmony 650 under its Remote
  // Assistant setup, each the compare base a ready made file was written against. 1485 with commands tuned on the
  // Harmony 600, 665 and 700, the spare Harmony One and the Harmony 300, and the One's activity Help: six documents,
  // eight bench runs and the one monitor's log of them all. 1486 with the Harmony 650's region under the one bit letters
  // control, the compare base of its Power Off compile. 1519 with the bench session after it on the Harmony 650, 350,
  // Touch and 700: the 650's Power Off compile, its journal and run, the Remote Assistant's build and run, and the
  // tuned setup's document and run; the 350's document and run; the Touch's two documents, each with its set, journal
  // and the files of its sync, and three runs; and the 700's settings store before and after a clear, with its journal.
  // 1523 with the Harmony 600 and 700's session on the lights, the tilt sensor and the Remote Assistant: four documents.
  // 1524 with the Harmony 600's dry run that reported its battery, its journal, and 1528 with the same dry run's
  // journal on the Harmony 650, 665 and 700 and the spare Harmony One. 1552 with the Harmony 600's session of nine bench
  // tests: its three documents, seven of the session's journals, thirteen runs, three of them learns, and the
  // monitor's log of the learned device's run. 1588 with the spare Harmony One's three runs of what a document states:
  // the test setup they were made from, two documents, three runs and the monitor's log of each.
  assert.equal(Object.keys(pythonImages()).length, 1588, 'every fixture tests/lab.py names');
});

test('the two sides exclude the same fixtures from the parseable population', () => {
  // A second pair of lists that nobody compares is the defect section 141 was written for, and this
  // one decides two corpus wide totals, so it gets the same equality check as IMAGES rather than a
  // comment asking people to keep them in step. Section 215.
  const source = readFileSync(join(REPO_ROOT, 'tests', 'lab.py'), 'utf8');
  const block = /^PARSEABLE_EXCLUDED = \((.*?)\)$/ms.exec(source);
  assert.ok(block, 'tests/lab.py has no PARSEABLE_EXCLUDED tuple in the expected shape');
  // **Comments are stripped before the names are read out, and that is not tidiness.** The first
  // version pulled quoted tokens straight out of the tuple, and an apostrophe in a comment inside it
  // silently re-paired every quote after it: `525's` opened a string that closed on the next real
  // name, so the last entry vanished and the two lists "disagreed" about a name both of them had.
  // That cost a confusing failure on 6 September 2026. A parser reading a language it does not
  // understand has to at least remove the parts of it that are prose.
  const withoutComments = block[1]!.replaceAll(/#[^\n]*/g, '');
  const names = [...withoutComments.matchAll(/'([^']+)'/g)].map((m) => m[1]!);
  assert.deepEqual([...PARSEABLE_EXCLUDED].sort(), names.sort());
  // Eight since 1 September 2026. Three are byte for byte duplicates of a container already counted;
  // two are the reads taken after the writes that **changed** something, each that same container
  // plus two or three known operand bytes; the sixth is that container again read as a flash region
  // rather than as a container, which a write needs because an edit moves the trailer checksum into
  // a block a container stops part way through. Counting any of them would count one configuration
  // twice for every total that does not depend on those bytes, which is all of them. One state of a
  // remote per write is what the write path's compare demands, so this list grows with the writes
  // and that is by design rather than accumulation. The seventh is the first container the codec
  // itself produced, which differs from the pre write read in the one delay it was asked to change
  // and in the checksum that follows from it. The ninth, 3 September 2026, is the remote as the first
  // write that added a device left it, read as a region: section 241's candidate byte for byte, a
  // configuration this project composed rather than one Logitech compiled, so it is not a corpus
  // member either, section 242.
  // The tenth is that same state finished, read again because the write before it invalidated
  // the dump, which is the wart section 237 records rather than solves.
  // The eleventh is that same unit after the write of section 247, which is that container plus
  // one delay operand and the checksum that follows from it.
  // The twelfth is the revert of section 248, which is byte for byte the ninth again.
  // The fourteenth is the Harmony 525's erase block, section 268, and it is the first entry here
  // that is not a Harmony One at all. It is also the first added because a configuration read was
  // the wrong **shape** rather than out of date: a rehearsal compares a whole 64 KiB block and that
  // remote's configuration is 51195 bytes, so a region read was the only way to cover one. Its
  // first 51195 bytes are `h525_config_2` exactly.
  // The fifteenth is the spare Harmony One's region read after the first activity write, section
  // 276, and it is the only entry here holding a container this project **built**. It is excluded
  // for the usual reason, that its configuration would be counted twice, and for one of its own: the
  // remote will not run it, since its base slot 13 header declares more variables than it sizes
  // storage for, so counting it would put a configuration in the corpus that no remote executes.
  // The sixteenth, seventeenth and eighteenth are the same shape as the fifteenth: the region read
  // before each later activity write, excluded because each one's configuration is already counted
  // under the read it was built from.
  // The nineteenth is the compare base for the working screen write, section 279, the same shape.
  // The twentieth is the compare base for the power off write, section 280, the same shape again.
  // **The twenty second is the first of a different kind**, the Harmony 650's configuration region,
  // section 282: its container is counted nowhere, and it is excluded so that registering a compare
  // base does not quietly add a configuration to every corpus wide total. Whether the 650 joins the
  // corpus is a decision of its own.
  // 23 with that region again after its delay write, the same kind, and 24 with it after its composed device's
  // composed device, section 285, and 25 with it after the tour skip, section 286, 27 with the reads
  // either side of 1.4.4, section 291, and 28 and 29 with the 20 and 10 second screen timers. 30 is
  // the spare's compare base for its four page activity menu write, section 293, the first shape.
  // 31 with the 650's region after section 294, and 32 with the Harmony 700's external flash, kept for
  // its staged application, whose container is `h700_gspm`'s, section 295, and 33 with the same range
  // after section 296's sync, and 35 with the blank and the 2.8 staged regions of section 297, and 36 with the staging
  // read before section 296's sync, and 37 with the Harmony 700's configuration region on 2.8, and 38
  // with that region after section 300's write, and 40 with the two after section 301's delay write
  // and its revert, and 41 with the Harmony 600's region before its first write, whose container is
  // `h600_config`, and 42 with that region after section 302's write, and 44 with the 600's two
  // external flash reads from 0x000000, whose container is the safe mode one, and 45 and 46 with its
  // region after the KPN delay write and after it was put back, section 303, and 47 with the Harmony
  // 650's configuration after the Panasonic television was added to it, section 305, the 650's kind.
  // 49 with section 306's two compiles, whose test devices no remote ever held, and 52 with 307's three, and 53 with 308's one, and 54 with the 650's region before section 309's test
  // device, whose container is `h650_panasonic_config`, and 55 with the region after that write.
  // 64 with the file written for section 335's third bench run, the bench configuration plus one delay.
  // 66 with two contributed Harmony 650 configurations, whose model is not yet in the corpus.
  // 68 with those two harvest compiles, whose devices no remote ever held.
  // 69 with that region, whose container is `h650_denon_gap_config`.
  // 71 with the starting setup's configuration and its region.
  // 72 with the bench 650's region after its first write.
  // 73 with the region after 3.9's write.
  // 75 with the options setup's region and configuration.
  // 76 with the region read before 4.2's write.
  // 77 with Logitech's sequence compile.
  // 79 with the favourites compile and region.
  // 80 with the Remote Assistant off compile.
  // 81 with the tilt sensor off compile.
  // 82 with the region read before 5.1's write.
  // 83 with Logitech's compile of the whole test setup.
  // 84 with our first file as written, 85 with Logitech's clean compile of the test setup, 86 with the region before a write, 87 before the next, 88 before a probe, 89 after its stopped probe, 90 with the probe, 91 before another. 94 with the friend's Harmony One's two reads and Harmony 525, out of the totals until joining is decided. 95 before a write, 96 before the next, 97 with it stuck, 98 before variant A, 99 before the fixed one, 100 before its bright build, 101 before another, 102 before another, 103 after it, 104 with the one bit control on it. 105 with the region before the empty configuration, 106 before its blended letters, 107 before another, 108 before the next, 109 before its two cosmetic changes, 110 with the Harmony 700's region before its empty configuration, 111 with it on, 112 before the test setup, 113 with its six devices on, 114 with its seven, 115 with them in bright colours, 116 with the Harmony 600's region before its empty configuration, 117 with it on, 118 with the mark at 0, 119 in grey 2, 120 with its letters blended, 121 with the five device setup on, 122 with the six device file on, 123 with the spare Harmony One at the start of the Harmony One compile track, 126 with the three harvest compiles for the One, section 306's reason. 142 with the Harmony 515 from onyiaic, out of the totals like the friend's remotes, and 144 with the two copies of its application image.
  // 152 with the two bench Harmony 885s' configurations and regions, whose remote's bench configurations are
  // not in the corpus. 155 with unit A's whole flash, read twice, and its configuration after the first block
  // write 158 with unit B's. 161 with B's
  // configuration as the first whole write put it, read back and in its region. 162 with the first composed file, unit A's
  // configuration plus one catalogue device, whose container is counted under `h885_a_config`.
  // 164 with B's configuration as the first composed file wrote it and read it back. 165 with the next composed file, 166 with B's region before its write, 168 with that file as written and read back, 171 with the first Harmony 785's configuration and whole flash twice, 174 with the second's, 176 with the
  // Harmony 515's configuration region read twice, 178 with the spare Harmony One's region before a document was
  // first synced to it and after. 183 with the bench Harmony 555's configuration, its region read twice and the two
  // copies of its application image, out of the totals like the 515's. 185 with Logitech's compiles of a 650's and a
  // One's record once an activity held start and end steps. 188 with the bench Harmony 665's configuration and its
  // whole flash twice, out of the totals like the 555's. 190 with its configuration region read twice. 192 with that
  // region read twice again under our combined bench document. 193 with Logitech's compile of the Harmony 300's record
  // once a DVD recorder joined it, kept out like the two compiles of activity steps. 194 with the Harmony 350's record
  // once a television whose input holds a key joined it, kept out the same way. 195 with the same record once its
  // activity was saved again with that television changing channels as well. 198 with the bench Harmony 880's
  // configuration and its whole flash read twice, out of the totals like the 785s'. 201 with those three bench region
  // reads of the Harmony 600 and 650, each a container already counted plus a build of ours. 202 with the 650's read
  // under the one bit letters control. 204 with the 650's Panasonic compile with Power Off pointed at its long press
  // version, a container already counted plus a known edit, and the Remote Assistant's build, a build of ours.
  assert.equal(names.length, 204,'each one a container already counted, that container plus a known '
    + 'edit, or a compare base whose remote is not yet in the corpus');
});
