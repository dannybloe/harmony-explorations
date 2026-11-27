/**
 * **Every configuration Logitech's software built that the lab holds, taken over, built and held beside the original
 * by behaviour**: the measurement decision 51 asks for, whether a remote does the same with our build of the document a
 * takeover makes as it did with Logitech's compile.
 *
 *   node packages/config/bin/takeovercensus.ts                           every model, `make takeover-census`
 *   node packages/config/bin/takeovercensus.ts --model 'Harmony 650'     one model
 *   node packages/config/bin/takeovercensus.ts --limit 3                 the first three configurations of each model
 *   node packages/config/bin/takeovercensus.ts --detail                  and a line per configuration
 *   node packages/config/bin/takeovercensus.ts --report <file>           and the same lines into a file outside the
 *                                                                        repository, as they are printed
 *
 * **The population**, printed first in the same words: every image of the lab's registered image table, `IMAGES` in
 * `packages/lab`, whose file is present and parses as a container, each container once by the SHA-256 of the container
 * itself, cookie through end marker, so a configuration read as a file and inside a region read is one; of those, the
 * containers whose architecture record states a model of the first release a family builds from a document, the
 * Harmony One, 600, 650, 665, 700, 300 and 350, by its skin; and of those, the ones Logitech's software built, which is
 * every one but **ours**, told apart two ways and each counted: a container carrying our record, `ourRecord`, and a
 * container registered here as a build of ours or an edit of one, `OUR_BUILDS`, since every build of ours the lab
 * holds was written before the record existed. A container that holds no device has nothing to take over, a remote's
 * safe mode container and a remote as it left the factory, and is counted and left out. The Harmony Touch is a document
 * family whose remote holds no compile, so it has nothing here to take over. **The lab gains images, so these totals
 * move**: a sentence quoting one quotes this script's output of a stated moment, with the population in words.
 *
 * **Each configuration is taken over twice**, `beginTakeover` and `finishTakeover` for the model its record states:
 *
 * * **(a) nothing chosen**, every device kept on the codes the remote stored;
 * * **(b) a catalogue device chosen** for every device the archive can name one for: the code set that holds most of
 *   the numbers the device sends, `identifyCodeset` over the checkout's code index, read once for the whole run, where
 *   it holds at least half of them, and a device of the archive whose record names that code set. Its fit, `choiceFit`,
 *   is counted. **Where code sets tie**, the first by its name is taken and the first device naming it, and the choice
 *   is counted as made on a tie: the numbers the remote stored do not tell those code sets apart, so the model chosen
 *   is one of a range, and may not be the one a person had, which a person choosing in an application settles. Without
 *   the checkout this run is left out and said to be.
 *
 * **Then the document is checked, built and taken over again.** What `recipe.check` lists is counted by class, a
 * message with its names taken out. Where it lists something, the document is adjusted the way the round trip tests
 * adjust one, each adjustment counted: a name the build cannot draw or that two devices share is replaced by a short
 * one, a device the build cannot switch is taken out, and the activities' screens are left to the build where the
 * check lists an activity's screen; and our record is left out where the check says the model's family reads none of
 * its firmware builds for one. A document that still does not build is counted by the build's
 * refusal, its class the same way.
 * A name only too wide for its place is no longer among what the check lists: the build cuts it short with `..`,
 * decision 54, and every name a build cut is counted by whose it is and where, from the build's own report.
 *
 * **What is held side by side**, `behaviourOf` and `deviceModeOf` in `takeoverbehaviour.ts`, the reading
 * `takeoverkept.test.ts` holds its four compiles by: per activity what its start switches on, off and to which input,
 * what each key sends, what its extra start and end steps send, and what each screen entry sends; per activity key the
 * activity it starts; per device in device
 * mode what each key and each screen entry sends, and on a Harmony 300 or 350 what each favourite key holding a channel
 * sends, its digit codes in order, counted apart from the keys; and per device its delays as the configuration states
 * them, `TakeoverDevice.timing`, member by member, `compareDelays`. How many times a press sends a code is compared with
 * the code, among what codes received alike still differ in. A code is compared as the runs its record holds word for word; where
 * two differ, they are asked again as the durations they send and as the number they spell, so a difference says how
 * far apart the two are. **Two codes that send the same durations send the same thing**, so they count as equal, and
 * how many were stored in other words is counted beside the equal ones. **Two codes a receiver reads as one count as
 * equal too**, `receivedAlike`: one family read with one number, each flash and pause of the first frame within
 * `RECEIVER_TOLERANCE` of the other's and the carriers likewise, whatever else differs, how many frames a press sends or
 * the run a held key repeats among it, which is counted with them by what still differs; and the strict count, every
 * code the same, is printed beside the equal one. Two codes of one number that are not received alike stay a
 * difference, `the same number, other durations`. Each class of difference is counted with one example, a model and an
 * activity or device name.
 *
 * **A screen the build cannot show is left to it**, which is an adjustment like the others: the build then lays out the
 * activity's screen itself, so its entries are counted as they come out, and differ where they differ.
 *
 * Read only: it parses, builds in memory and compares, writes nothing into the repository or the lab, and goes near no
 * remote and no service. Needs the lab; the archive checkout for (b).
 */
import { createHash } from 'node:crypto';
import { appendFileSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { IMAGES, IR_ARCHIVE, LAB, load } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';
import { MODELS_BY_SKIN } from '@freeharmony-sdk/base/models';

import { payloadOf } from '../src/container/ezhex.ts';
import { parse, type Container } from '../src/container/gspm.ts';
import { ourRecord, OurRecordError } from '../src/container/ourrecord.ts';
import { identifyCodeset } from '../src/catalogue/catalogue.ts';
import { codeIndex } from '../src/catalogue/catalogue.node.ts';
import { archiveSourceAt } from '../src/catalogue/search.node.ts';
import { fetchDevice, type CarriedDevice } from '../src/catalogue/search.ts';
import { devices } from '../src/inventory/inventory.ts';
import { chooseByModel, modelName } from '../src/families/registry.ts';
import { buildFromRecipe } from '../src/families/fromrecipe.ts';
import type { Recipe, RecipeModel } from '../src/recipe/recipe.ts';
import { beginTakeover, choiceFit, type Takeover } from '../src/recipe/takeover.ts';
import { finishTakeover, type TakeoverDeviceChoice } from '../src/recipe/takenover.ts';
import * as recipe from '../src/recipe/toolkit.ts';
import '../src/support/resources.node.ts';
import {
  alikeButCodes,
  asDurations,
  asNumber,
  behaviourOf,
  deviceModeOf,
  exactly,
  type Behaviour,
  type CodeOf,
  type DeviceMode,
  RECEIVER_TOLERANCE,
  type Renames,
} from './takeoverbehaviour.ts';

const cli = commandLine({
  usage: 'usage: node packages/config/bin/takeovercensus.ts [--model <name>] [--limit <n>] [--detail] [--report <file>]',
  values: ['model', 'limit', 'report'],
  flags: ['detail'],
});

if (LAB === undefined) fail('no lab found; set HARMONY_LAB');

const onlyModel = cli.value('model');
const limitText = cli.value('limit');
const limit = limitText === undefined ? undefined : Number(limitText);
if (limit !== undefined && !(Number.isInteger(limit) && limit > 0)) fail(`--limit takes a whole number from 1, not ${limitText}`);

// The report file, refused inside the repository, since this script writes nothing there.
const REPOSITORY = resolve(fileURLToPath(new URL('../../..', import.meta.url)));
const reportPath = cli.value('report') === undefined ? undefined : resolve(cli.value('report')!);
if (reportPath !== undefined && !relative(REPOSITORY, reportPath).startsWith('..')) {
  fail(`the report goes outside the repository, and ${reportPath} is inside it`);
}
if (reportPath !== undefined) writeFileSync(reportPath, '');

/** A line of output, to the terminal and to the report where one was asked for. */
function say(line = ''): void {
  console.log(line);
  if (reportPath !== undefined) appendFileSync(reportPath, `${line}\n`);
}

/** The models of the first release whose families build from a document and whose remotes hold a compile. */
const RELEASE_MODELS = ['Harmony One', 'Harmony 600', 'Harmony 650', 'Harmony 665', 'Harmony 700', 'Harmony 300', 'Harmony 350'];

/**
 * **The lab's images that are builds of ours, or edits of ours to a compile of Logitech's**, with why, read off their
 * entries in `IMAGES`. Every one predates our record, so none carries one. A region read off a bench unit holds
 * whatever was last written to it, so a read after a write of ours is ours, and a read before the first write, or after
 * Logitech's software synced the unit, is Logitech's.
 */
const OUR_BUILDS: Readonly<Record<string, string>> = {
  // The bench Harmony 650 after writes of ours, from the first changed delay on.
  h650_delay90_region: 'a delay of ours written',
  h650_lg_region: 'a composed television',
  h650_notour_region: 'the tour skipped by an edit',
  h650_pre144_region: 'the read above again',
  h650_post144_region: 'a composed activity',
  h650_glow20_region: 'a timer edited',
  h650_glow10_region: 'a timer edited',
  h650_devicelist_region: 'a device list of ours',
  h650_seventh_base: 'a one byte write of ours',
  h650_combined_base: 'a seventh device of ours',
  h650_combined2_base: 'a bench file of ours',
  h650_two_devices_base: 'a bench file of ours',
  h650_full_plasma_base: 'a bench file of ours',
  h650_full_plasma2_base: 'a bench file of ours',
  h650_combined3_base: 'a bench file of ours',
  h650_kpn_gap_base: 'a bench file of ours',
  h650_denon_gap_base: 'a bench file of ours',
  h650_denon_gap_config: 'the file written for a bench run',
  h650_clock_base: 'that file restamped',
  h650_bench_2_3_base: 'a device written by us',
  h650_bench_3_9_base: 'a write of ours',
  h650_bench_4_2_base: 'a key emptied by us',
  h650_milestone_5_1_config: 'our file of the test setup',
  h650_5_2_5_base: 'our test setup as the remote held it',
  h650_6_2_13_base: 'our test setup as the remote held it',
  h650_7_1_base: 'our second write',
  h650_7_1_stopped: 'a probe of ours',
  h650_7_1_probe: 'a probe of ours',
  h650_7_5_base: 'our test setup as the remote held it',
  h650_10_5_base: 'our test setup as the remote held it',
  h650_9_1_2_base: 'a build of ours',
  h650_stuck_9_1_2: 'a build of ours',
  h650_freeze_a_base: 'a build of ours',
  h650_9_1_2_fixed_base: 'a build of ours',
  h650_bright_base: 'a build of ours',
  h650_8_2_base: 'a build of ours',
  h650_8_2_6_base: 'a build of ours',
  h650_8_2_6_after: 'a build of ours',
  h650_8_2_6_control: 'a build of ours',
  h650_empty_base: 'a build of ours',
  h650_empty_blended_base: 'a build of ours',
  h650_11_2_3_base: 'a build of ours',
  h650_11_2_4_base: 'a build of ours',
  h650_11_2_4_look_base: 'a build of ours',
  // The bench Harmony 700 and 600 after writes of ours.
  h700_delay90_region: 'a delay of ours written',
  h700_empty_on: 'our empty configuration',
  h700_before_setup: 'the original put back by our writer, restamped',
  h700_six_on: 'a build of ours',
  h700_seven_on: 'a build of ours',
  h700_bright_on: 'a build of ours',
  h600_kpn45_region: 'a delay of ours written',
  h600_empty_on: 'our empty configuration',
  h600_markoff_on: 'a build of ours',
  h600_grey2_on: 'a build of ours',
  h600_blended_on: 'a build of ours',
  h600_setup5_on: 'a build of ours',
  h600_setup6_on: 'a build of ours',
  // The spare Harmony One after writes of ours, from the first changed delay on.
  one_spare_20260901_delay: 'a delay of ours written',
  one_spare_20260901_denon: 'a delay of ours written',
  one_spare_20260901_region: 'the original put back by our writer',
  one_spare_written_by_us: 'an edit of ours',
  one_spare_written_region: 'an edit of ours',
  one_spare_plus_lg_region: 'a device of ours',
  one_spare_mixed_region: 'a device of ours',
  one_spare_plus_lg2_region: 'a device of ours',
  one_spare_denon65_region: 'a delay of ours written',
  one_spare_reverted_region: 'a revert of ours',
  one_spare_lg_activity_region: 'an activity of ours',
  one_spare_narrow_base: 'an activity of ours',
  one_spare_probe_base: 'an activity of ours',
  one_spare_retarget_base: 'a write of ours',
  one_spare_paired_base: 'a write of ours',
  one_spare_screen_base: 'a screen of ours',
  one_spare_poweroff_base: 'a write of ours',
  one_spare_page4_base: 'a write of ours',
  one_spare_track_start: 'a build of ours',
  one_spare_look_base: 'a build of ours',
  one_spare_look_written: 'a build of ours',
  one_spare_glow_written: 'a build of ours',
  one_spare_arrows_written: 'a build of ours',
  one_spare_bottom_written: 'a build of ours',
  one_spare_light60_written: 'a build of ours',
  one_spare_noassistant_written: 'a build of ours',
  one_spare_tourfree_base: 'a build of ours',
  one_spare_tourfree_written: 'a build of ours',
  one_spare_pictures_written: 'a build of ours',
  one_spare_options_written: 'a build of ours',
  one_spare_lists_written: 'a build of ours',
  one_spare_devlistfix_written: 'a build of ours',
  one_spare_pictures2_written: 'a build of ours',
  one_spare_empty_written: 'a build of ours',
  one_spare_sync_base: 'a build of ours',
  one_spare_sync_written: 'a document of ours synced',
};

/** When every build of the run is stamped, so two runs build the same bytes. */
const BUILT_AT = '2026-11-23T09:00:00';

// ---------------------------------------------------------------------------------------------------
// The population
// ---------------------------------------------------------------------------------------------------

/** One configuration of the population: its first image name, its model and the container. */
interface Member {
  readonly name: string;
  readonly model: RecipeModel;
  /** The model's name with its region left out, which the totals are kept by. */
  readonly group: string;
  readonly c: Container;
}

/** The model a skin names, by Logitech's name, or undefined where no family serves it. */
function modelOfSkin(skin: number | undefined): RecipeModel | undefined {

  if (skin === undefined) return undefined;

  const record = MODELS_BY_SKIN[skin];
  const name = record === undefined ? undefined : modelName(record);

  try {
    // A model the table holds no record of, the Harmony 300 and 350, is named by the registry's own list.
    const chosen = name === undefined ? chooseByModel({ name: skin === 79 ? 'Harmony 300' : 'Harmony 350', skin }) : chooseByModel({ name, skin });
    return { name: name ?? (skin === 79 ? 'Harmony 300' : 'Harmony 350'), skin: chosen.skin };
  } catch {
    return undefined;
  }

}

const byContainer = new Map<string, { names: string[]; c: Container }>();
let present = 0;
let parsed = 0;

for (const name of Object.keys(IMAGES)) {

  const bytes = load(name);
  if (bytes === undefined) continue;
  present += 1;

  let c: Container;
  try {
    c = parse(payloadOf(bytes));
  } catch {
    continue;
  }
  parsed += 1;

  const sha = createHash('sha256').update(c.blob).digest('hex');
  const seen = byContainer.get(sha);
  if (seen === undefined) byContainer.set(sha, { names: [name], c });
  else seen.names.push(name);

}

let onRelease = 0;
let withRecord = 0;
let registered = 0;
let noDevice = 0;
const population: Member[] = [];

for (const { names, c } of byContainer.values()) {

  const skin = c.versionWord === undefined ? undefined : c.versionWord & 0xff;
  const model = modelOfSkin(skin);
  const group = model?.name.replace(/ EMEA$/, '');
  if (model === undefined || group === undefined || !RELEASE_MODELS.includes(group)) continue;
  onRelease += 1;

  let record: ReturnType<typeof ourRecord>;
  try {
    record = ourRecord(c);
  } catch (error) {
    if (!(error instanceof OurRecordError)) throw error;
    record = undefined;
  }

  if (record !== undefined) {
    withRecord += 1;
    continue;
  }

  // A container is ours where every name it is held under is registered as ours: a compile of Logitech's the lab also
  // holds in a region read is still Logitech's.
  if (names.every((one) => OUR_BUILDS[one] !== undefined)) {
    registered += 1;
    continue;
  }

  if (devices(c).length === 0) {
    noDevice += 1;
    continue;
  }

  if (onlyModel !== undefined && group !== onlyModel) continue;

  population.push({
    name: names.find((one) => OUR_BUILDS[one] === undefined)!,
    model,
    group,
    c,
  });

}

say(`images in the lab's image table: ${Object.keys(IMAGES).length}; present: ${present}; parse as a container: ${parsed}; `
  + `distinct containers by the SHA-256 of the container: ${byContainer.size}`);
say(`  of the release's models built from a document (${RELEASE_MODELS.join(', ')}): ${onRelease}`);
say(`  carrying our record: ${withRecord}; registered as a build or an edit of ours: ${registered}; `
  + `holding no device: ${noDevice}`);
say(`  built by Logitech's software and holding a device: ${onRelease - withRecord - registered - noDevice}`);
say('  the Harmony Touch is a document family whose remote holds no compile, so it has none here to take over');

const groups = RELEASE_MODELS.filter((one) => onlyModel === undefined || one === onlyModel);
for (const group of groups) {
  const members = population.filter((one) => one.group === group);
  say(`  ${group}: ${members.length}${limit !== undefined && members.length > limit ? `, the first ${limit} measured` : ''}`);
}
say();

// ---------------------------------------------------------------------------------------------------
// One configuration taken over, built and compared
// ---------------------------------------------------------------------------------------------------

/**
 * A refusal's message as a class: the names of the setup's devices and activities, the model's name, a command named
 * after a device's name, a list of names and every number taken out, so two refusals of one kind count once.
 */
function classOf(message: string, names: readonly string[]): string {

  let out = message;

  for (const name of [...names].sort((a, b) => b.length - a.length)) {
    if (name.length > 0) out = out.split(name).join('<name>');
  }

  return out
    .replace(/Harmony (One|\d{3})( EMEA)?/g, '<model>')
    .replace(/<name>'s [A-Za-z0-9]+/g, '<name>\'s <command>')
    .replace(/<name>(, <name>)+/g, '<names>')
    .replace(/\d+/g, '<n>')
    .replace(/\s+/g, ' ')
    .trim();

}

/** A count of each class, with the first example met. */
class Tally {

  readonly counts = new Map<string, { count: number; example: string }>();

  add(kind: string, example: string, by = 1): void {
    const one = this.counts.get(kind);
    if (one === undefined) this.counts.set(kind, { count: by, example });
    else one.count += by;
  }

  print(indent: string): void {
    const ranked = [...this.counts].sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]));
    for (const [kind, one] of ranked) say(`${indent}${String(one.count).padStart(5)}  ${kind}   (e.g. ${one.example})`);
  }

}

/** The totals of one run, a model's or all. */
interface Totals {
  configurations: number;
  finished: number;
  cleanAsTaken: number;
  built: number;
  activities: number;
  activitiesEqual: number;
  keys: number;
  keysEqual: number;
  entries: number;
  entriesEqual: number;
  starts: number;
  startsEqual: number;
  steps: number;
  stepsEqual: number;
  /** The activity keys either side puts an activity on, and those starting the same activity on both. */
  activityKeys: number;
  activityKeysEqual: number;
  deviceKeys: number;
  deviceKeysEqual: number;
  deviceEntries: number;
  deviceEntriesEqual: number;
  /** The favourite keys holding a channel, on a remote whose family reads them off a device's map, and those equal. */
  favourites: number;
  favouritesEqual: number;
  /**
   * A device's delays, `TakeoverDevice.timing`, each member either side states, by device of the document, and those
   * equal; `delayMembers` the same by member and outcome.
   */
  delays: number;
  delaysEqual: number;
  delayMembers: Tally;
  chosen: number;
  /**
   * Of `chosen`, those whose code set another code set ties with, holding as many of the device's numbers: the numbers
   * the remote stored do not tell the two apart, so the code set is the first by its name and the device the first
   * naming it, and what differs between the tied code sets is what the remote never sent.
   */
  chosenOnTie: number;
  choosable: number;
  /** Configurations for which the archive named no device at all, so (b) did not run. */
  unchosen: number;
  refused: Tally;
  listed: Tally;
  adjusted: Tally;
  /** The names the build cut short with `..`, decision 54, by whose name and the place it was cut in. */
  cut: Tally;
  differences: Tally;
  /** What counted as equal although its record was stored in other words, the same durations sent. */
  reworded: Tally;
  /** What counted as equal as codes received alike, `receivedAlike`, by kind and what still differs. */
  received: Tally;
  /**
   * What counted as equal although its label reads otherwise, the same characters drawn and its lines broken at other
   * places, `sameWords`, by what.
   */
  rebroken: Tally;
  /** Activities equal with no code counted equal only within a receiver's tolerance. */
  activitiesStrict: number;
  uncompared: Tally;
}

const zero = (): Totals => ({
  configurations: 0,
  finished: 0,
  cleanAsTaken: 0,
  built: 0,
  activities: 0,
  activitiesEqual: 0,
  keys: 0,
  keysEqual: 0,
  entries: 0,
  entriesEqual: 0,
  starts: 0,
  startsEqual: 0,
  steps: 0,
  stepsEqual: 0,
  activityKeys: 0,
  activityKeysEqual: 0,
  deviceKeys: 0,
  deviceKeysEqual: 0,
  deviceEntries: 0,
  deviceEntriesEqual: 0,
  favourites: 0,
  favouritesEqual: 0,
  delays: 0,
  delaysEqual: 0,
  delayMembers: new Tally(),
  chosen: 0,
  chosenOnTie: 0,
  choosable: 0,
  unchosen: 0,
  refused: new Tally(),
  listed: new Tally(),
  adjusted: new Tally(),
  cut: new Tally(),
  differences: new Tally(),
  reworded: new Tally(),
  received: new Tally(),
  rebroken: new Tally(),
  activitiesStrict: 0,
  uncompared: new Tally(),
});

/** Every name a takeover holds, which a refusal's message is stripped of. */
function namesOf(takeover: Takeover, document?: Recipe): string[] {
  return [
    ...takeover.devices.flatMap((one) => (one.name === undefined ? [] : [one.name])),
    ...takeover.activities.flatMap((one) => (one.name === undefined ? [] : [one.name])),
    ...(document?.devices.map((one) => one.name) ?? []),
    ...(document?.activities.map((one) => one.name) ?? []),
  ];
}

/** The three ways a code is asked, the strictest first. */
const LEVELS: readonly (readonly [string, CodeOf])[] = [
  ['the same code', exactly],
  ['the same durations in other words', asDurations],
  ['the same number, other durations', asNumber],
];

/** Why one compared thing differs, from how far apart its two sides are at each level of `LEVELS`. */
function howFar(sides: readonly (readonly [string | undefined, string | undefined])[]): string {

  const [before] = sides[0]!;
  const [, after] = sides[0]!;

  if (after === undefined) return 'missing after the build';
  if (before === undefined) return 'added by the build';

  for (const [at, [label]] of LEVELS.entries()) {
    const [one, two] = sides[at]!;
    // A number level that two codes reach by spelling none agrees on nothing.
    if (one === two && !(at === 2 && one?.includes('"code":"(none)"'))) {
      if (at !== 2) return at === 0 ? 'equal' : label;
      // The same number: received as one where the codes are the same family within a receiver's tolerance, with what
      // they still differ in; a real difference otherwise.
      const alike = alikeButCodes(before, after);
      return alike === undefined ? label : `${RECEIVED}: ${alike.join(', ') || 'nothing a receiver reads'}`;
    }
  }

  return 'sends otherwise';

}

/**
 * The outcome of `howFar` for two codes of one family sending one number within `RECEIVER_TOLERANCE`, `receivedAlike`,
 * followed by what they still differ in. Counted equal, and counted beside the strict count.
 */
const RECEIVED = 'received alike';

/** The outcome of `howFar` for two codes stored in other words that send the same durations. */
const REWORDED = LEVELS[1]![0];

/**
 * Whether an outcome of `howFar` is the same behaviour, the same code or the same durations in other words; the latter
 * counted into `totals.reworded` under `kind`.
 */
function sameBehaviour(outcome: string, kind: string, example: string, totals: Totals): boolean {

  if (outcome === REWORDED) totals.reworded.add(kind, example);
  if (outcome.startsWith(RECEIVED)) totals.received.add(`${kind}: ${outcome.slice(RECEIVED.length + 2)}`, example);

  return outcome === 'equal' || outcome === REWORDED || outcome.startsWith(RECEIVED);

}

/** Whether an outcome of `howFar` is equal only within a receiver's tolerance, which the strict count leaves out. */
const onlyReceived = (outcome: string): boolean => outcome.startsWith(RECEIVED);

// A code with no number, as the number level writes it, so two such codes never agree there.
const NO_NUMBER: CodeOf = (code) => code.number ?? '(none)';
const LEVEL_CODES: readonly CodeOf[] = [exactly, asDurations, NO_NUMBER];

/** The behaviour of both sides at each level of `LEVELS`. */
interface Sides {
  readonly before: readonly Behaviour[];
  readonly after: readonly Behaviour[];
  readonly modesBefore: readonly Map<string, DeviceMode>[];
  readonly modesAfter: readonly Map<string, DeviceMode>[];
}

/**
 * Hold one configuration's two takeovers side by side and count into `totals`: per activity, its start, keys, steps and
 * screen entries; per device in device mode, its keys and screen entries.
 */
function compare(sides: Sides, totals: Totals, where: string): void {

  const [before, after] = [sides.before[0]!, sides.after[0]!];
  const pairs = <T>(read: (one: Behaviour) => T) => LEVEL_CODES.map((_, at) => [read(sides.before[at]!), read(sides.after[at]!)] as const);

  for (const one of before.uncompared) totals.uncompared.add(`${one.why}`, `${where}: ${one.where}`);

  for (const [activity, words] of before.keys) {

    let equal = true;
    let strict = true;
    const count = (kind: string, outcome: string, example: string) => {
      if (onlyReceived(outcome)) strict = false;
      if (sameBehaviour(outcome, kind, `${where}, ${example}`, totals)) return true;
      equal = false;
      totals.differences.add(`${kind}: ${outcome}`, `${where}, ${example}`);
      return false;
    };

    totals.activities += 1;

    if (!after.keys.has(activity)) {
      totals.differences.add('activity: missing after the build', `${where}, ${activity}`);
      continue;
    }

    // Its start: what it switches on, off and to which input.
    totals.starts += 1;
    const start = pairs((one) => one.starts.get(activity));
    // Where the same devices are switched and put on the same inputs by other codes, as far apart as those codes are.
    const startOutcome = start[0]![0] === start[0]![1] ? 'equal' : startDifference(start[0]![0], start[0]![1]) || howFar(start);
    if (count('start', startOutcome, activity)) totals.startsEqual += 1;

    // Its keys, every key either side binds.
    const words2 = new Set([...words.keys(), ...(after.keys.get(activity)?.keys() ?? [])]);
    for (const word of words2) {
      totals.keys += 1;
      const outcome = howFar(pairs((one) => one.keys.get(activity)?.get(word)));
      if (count('key', outcome, `${activity} ${word}`)) totals.keysEqual += 1;
    }

    // Its extra steps.
    totals.steps += 1;
    const steps = pairs((one) => one.steps.get(activity));
    if (count('start and end steps', howFar(steps), activity)) totals.stepsEqual += 1;

    // Its screen, entry by entry in order.
    const screenOf = (one: Behaviour) => {
      const text = one.screens.get(activity);
      return text === undefined ? undefined : (JSON.parse(text) as [string, string | null][]);
    };
    const screens = LEVEL_CODES.map((_, at) => [screenOf(sides.before[at]!), screenOf(sides.after[at]!)] as const);
    const [left, right] = screens[0]!;
    if (left !== undefined || right !== undefined) {

      // Each entry of the original found among the build's, by its label and what it sends, and failing that by its
      // label alone, then by what it sends alone; each entry of the build matched once. An entry of the original sending
      // a code of a device the document does not hold is in `uncompared` already.
      const taken = new Set<number>();
      const find = (test: (entry: readonly [string, string | null]) => boolean) => {
        const at = (right ?? []).findIndex((entry, index) => !taken.has(index) && test(entry));
        if (at >= 0) taken.add(at);
        return at;
      };
      const order: number[] = [];

      for (const [index, entry] of (left ?? []).entries()) {

        if (entry[1] === null) continue;
        totals.entries += 1;

        const [label, sends] = entry;
        const exact = find((one) => one[0] === label && one[1] === sends);
        if (exact >= 0) {
          order.push(exact);
          totals.entriesEqual += 1;
          continue;
        }

        // The same characters drawn, its lines broken at other places, sending the same.
        const words = find((one) => sameWords(one[0]) === sameWords(label) && one[1] === sends);
        if (words >= 0) {
          order.push(words);
          totals.entriesEqual += 1;
          totals.rebroken.add('screen entry', `${where}, ${activity} ${label}`);
          continue;
        }

        const byLabel = find((one) => one[0] === label);
        const bySends = byLabel >= 0 ? -1 : find((one) => one[1] === sends);
        const at = byLabel >= 0 ? byLabel : bySends;
        const outcome = at < 0
          ? 'missing after the build'
          : byLabel < 0
            ? 'labelled otherwise'
            : howFar(LEVEL_CODES.map((_, level) => [
              JSON.stringify(screens[level]![0]![index]),
              JSON.stringify(screens[level]![1]![at]),
            ] as const));
        if (at >= 0) order.push(at);
        if (count('screen entry', outcome, `${activity} ${label}`)) totals.entriesEqual += 1;

      }

      for (const [index, entry] of (right ?? []).entries()) {
        if (taken.has(index)) continue;
        totals.entries += 1;
        count('screen entry', 'added by the build', `${activity} ${entry[0]}`);
      }

      if (order.some((at, index) => index > 0 && at < order[index - 1]!)) {
        totals.differences.add('screen: its entries in another order', `${where}, ${activity}`);
      }

    }

    if (equal) totals.activitiesEqual += 1;
    if (equal && strict) totals.activitiesStrict += 1;

  }

  // The activity keys, each by the activity it starts, a key either side puts an activity on.
  for (const key of new Set([...before.activityKeys.keys(), ...after.activityKeys.keys()])) {
    totals.activityKeys += 1;
    const [was, is] = [before.activityKeys.get(key), after.activityKeys.get(key)];
    if (was === is) totals.activityKeysEqual += 1;
    else totals.differences.add(`activity key: ${was === undefined ? 'put on by the build' : is === undefined ? 'left empty by the build' : 'another activity'}`, `${where}, ${key}`);
  }

  // Device mode, device by device.
  const [modes, modesAfter] = [sides.modesBefore[0]!, sides.modesAfter[0]!];
  for (const [device, mode] of modes) {

    const again = modesAfter.get(device);
    const tags = new Set([...mode.keys.keys(), ...(again?.keys.keys() ?? [])]);

    for (const tag of tags) {
      totals.deviceKeys += 1;
      const outcome = howFar(LEVEL_CODES.map((_, at) => [
        sides.modesBefore[at]!.get(device)?.keys.get(tag),
        sides.modesAfter[at]!.get(device)?.keys.get(tag),
      ] as const));
      const example = `${where}, ${device} scan ${tag & 0x3f}`;
      if (sameBehaviour(outcome, 'device mode key', example, totals)) totals.deviceKeysEqual += 1;
      else totals.differences.add(`device mode key: ${outcome}`, example);
    }

    // The favourite keys holding a channel, each by what a press sends, the channel's digit codes in order.
    const favouriteTags = new Set([...mode.favourites.keys(), ...(again?.favourites.keys() ?? [])]);
    for (const tag of favouriteTags) {
      totals.favourites += 1;
      const outcome = howFar(LEVEL_CODES.map((_, at) => [
        sides.modesBefore[at]!.get(device)?.favourites.get(tag),
        sides.modesAfter[at]!.get(device)?.favourites.get(tag),
      ] as const));
      const example = `${where}, ${device} favourite scan ${tag & 0x3f}`;
      if (sameBehaviour(outcome, 'favourite key', example, totals)) totals.favouritesEqual += 1;
      else totals.differences.add(`favourite key: ${outcome}`, example);
    }

    // Each entry by the characters its label draws, `sameWords`, so a label whose lines break elsewhere is one entry.
    const labels = new Set([...mode.screen.map((one) => sameWords(one[0])), ...(again?.screen.map((one) => sameWords(one[0])) ?? [])]);
    for (const words of labels) {
      totals.deviceEntries += 1;
      const entryOf = (modes: Map<string, DeviceMode>) => modes.get(device)?.screen.find((one) => sameWords(one[0]) === words);
      const outcome = howFar(LEVEL_CODES.map((_, at) => [
        entryOf(sides.modesBefore[at]!)?.[1],
        entryOf(sides.modesAfter[at]!)?.[1],
      ] as const));
      const label = entryOf(modes)?.[0] ?? entryOf(modesAfter)![0];
      const example = `${where}, ${device} ${label}`;
      if (sameBehaviour(outcome, 'device screen entry', example, totals)) {
        totals.deviceEntriesEqual += 1;
        const drawn = entryOf(modesAfter)?.[0];
        if (drawn !== undefined && entryOf(modes) !== undefined && drawn !== label) totals.rebroken.add('device screen entry', example);
      } else {
        totals.differences.add(`device screen entry: ${outcome}`, example);
      }
    }

  }

}

/**
 * **Each device's delays held side by side**, `TakeoverDevice.timing` of the original and of the build taken over again,
 * by the document's name for the device, every member either side states: equal, or a difference classed by the member
 * and how, a value on one side only or another value, with the two values in the example. A device the build's takeover
 * does not find by that name is not compared.
 */
function compareDelays(
  before: Takeover,
  after: Takeover,
  renames: Renames,
  kept: ReadonlySet<string>,
  totals: Totals,
  where: string,
): void {

  const built = new Map(after.devices.flatMap((one) => (one.name === undefined ? [] : [[one.name, one] as const])));

  for (const device of before.devices) {

    const name = device.name === undefined ? undefined : renames.names?.[device.name] ?? device.name;
    if (name === undefined || !kept.has(name)) continue;
    const again = built.get(name);
    if (again === undefined) continue;

    const one = device.timing ?? {};
    const two = again.timing ?? {};
    const members = new Set([...Object.keys(one), ...Object.keys(two)]) as Set<keyof typeof one>;

    for (const member of members) {

      totals.delays += 1;
      const left = one[member];
      const right = two[member];
      const ms = (value: number | undefined) => (value === undefined ? 'none' : `${value} ms`);
      const example = `${where}, ${name}: ${ms(left)} against ${ms(right)}`;

      if (left === right) {
        totals.delaysEqual += 1;
        totals.delayMembers.add(`${member}: equal`, example);
        continue;
      }

      const how = right === undefined ? 'missing after the build' : left === undefined ? 'added by the build' : 'another value';
      totals.delayMembers.add(`${member}: ${how}`, example);
      totals.differences.add(`device delay ${member}: ${how}`, example);

    }

  }

}

/**
 * **A label as the characters a screen draws**, its spaces taken out: a reader joins a label's lines with a space, so a
 * break between two lines and a space inside one read alike, and a build laying a name out in our letters breaks it at
 * other places than Logitech's compiler in theirs, `ModeMulti` and `ChStereo` against `ModeMulti Ch` and `Stereo`. Two
 * labels of the same characters are the same words on the screen, counted equal and counted apart, `Totals.rebroken`.
 */
const sameWords = (label: string): string => label.replaceAll(' ', '');

/** One input of a start as `behaviourOf` writes it: the device, the input's place and the codes reaching it sends. */
type StartInput = readonly [string, number, readonly unknown[]];

/** A start as `behaviourOf` writes it. */
interface StartRead {
  readonly on: readonly string[];
  readonly off: readonly string[];
  readonly inputs: readonly StartInput[];
}

/**
 * What differs between two starts, as a class: the devices switched, the inputs they are put on, and an input one side
 * reaches by sending something and the other by sending nothing. Empty where they differ in the codes sent alone.
 */
function startDifference(before: string | undefined, after: string | undefined): string {

  if (after === undefined) return 'missing after the build';
  if (before === undefined) return 'added by the build';

  const [one, two] = [JSON.parse(before) as StartRead, JSON.parse(after) as StartRead];
  const parts = [];
  if (JSON.stringify(one.on) !== JSON.stringify(two.on)) {
    const sameSet = JSON.stringify([...one.on].sort()) === JSON.stringify([...two.on].sort());
    parts.push(sameSet ? 'switches on in another order' : 'switches on other devices');
  }
  if (JSON.stringify(one.off) !== JSON.stringify(two.off)) parts.push('switches off other devices');

  // The inputs by device and place, and then by whether reaching each sends anything; inputs differing in their codes
  // alone are no class here, and are held as codes by the caller.
  const places = (inputs: readonly StartInput[]) => JSON.stringify(inputs.map((input) => input.slice(0, 2)));
  const silent = (inputs: readonly StartInput[]) => JSON.stringify(inputs.map((input) => input[2].length === 0));

  if (places(one.inputs) !== places(two.inputs)) parts.push('puts devices on other inputs');
  else if (silent(one.inputs) !== silent(two.inputs)) parts.push('sends to put a device on an input where the other sends nothing');

  return parts.join(', ');

}

// ---------------------------------------------------------------------------------------------------
// The catalogue, for (b)
// ---------------------------------------------------------------------------------------------------

/** The code index and, by code set, one device of the archive whose record names it; read once. */
interface Archive {
  readonly index: Map<string, string[]>;
  readonly deviceOf: Map<string, string>;
  readonly source: ReturnType<typeof archiveSourceAt>;
}

let archive: Archive | undefined;

/** The archive checkout read for (b), or undefined without one. */
async function archiveOnce(): Promise<Archive | undefined> {

  if (archive !== undefined || IR_ARCHIVE === undefined) return archive;

  const started = Date.now();
  const index = codeIndex(IR_ARCHIVE);
  const deviceOf = await codeSetDevices(IR_ARCHIVE);
  say(`the archive checkout read for (b): ${index.size} numbers indexed and ${deviceOf.size} code sets named by a device, `
    + `in ${((Date.now() - started) / 1000).toFixed(0)} s`);
  say();

  archive = { index, deviceOf, source: archiveSourceAt(IR_ARCHIVE) };
  return archive;

}

/**
 * For each code set, one device of the archive whose record names it, its entry `<manufacturer>/<file>`, the first in
 * the manufacturers' and files' order. A device's record states its code set first, so each file's first bytes are
 * read and not the whole.
 */
async function codeSetDevices(root: string): Promise<Map<string, string>> {

  const { openSync, readSync, closeSync, readdirSync } = await import('node:fs');
  const { join } = await import('node:path');

  const out = new Map<string, string>();
  const head = Buffer.alloc(200);

  for (const maker of readdirSync(join(root, 'devices')).sort()) {
    let files: string[];
    try {
      files = readdirSync(join(root, 'devices', maker)).sort();
    } catch {
      continue;
    }
    for (const file of files) {
      if (file === 'index.json' || !file.endsWith('.json')) continue;
      const handle = openSync(join(root, 'devices', maker, file), 'r');
      const read = readSync(handle, head, 0, head.length, 0);
      closeSync(handle);
      const found = /"codeset":\s*"([^"]*)"/.exec(head.toString('utf8', 0, read));
      if (found !== null && !out.has(found[1]!)) out.set(found[1]!, `${maker}/${file.slice(0, -'.json'.length)}`);
    }
  }

  return out;

}

/** The numbers a code key stands for in the index: each half of a code two families read as two numbers. */
function indexKeys(number: string): string[] {
  return number.split('|').map((half) => half.split(':').at(-1)!);
}

/** A catalogue device chosen for every device of the takeover the archive names one for, and the fit of each. */
async function catalogueChoices(takeover: Takeover, totals: Totals): Promise<TakeoverDeviceChoice[]> {

  const read = await archiveOnce();
  if (read === undefined) return [];

  const out: TakeoverDeviceChoice[] = [];

  for (const device of takeover.devices) {

    if (device.numbers.length === 0) continue;
    totals.choosable += 1;

    const found = identifyCodeset(read.index, device.numbers.flatMap(indexKeys));
    if (found === undefined || 2 * found.hits < found.of) continue;

    const entry = read.deviceOf.get(found.codeset);
    if (entry === undefined) continue;

    const [manufacturer, model] = entry.split('/') as [string, string];
    const chosen: CarriedDevice = await fetchDevice([read.source], {
      source: 'archive',
      entry,
      manufacturer,
      model,
      match: 1,
    });

    const fit = choiceFit(device, chosen);
    if (fit === 'not-checked' || 2 * fit.held < fit.of) continue;

    totals.chosen += 1;
    if (found.runnerUp === found.hits) totals.chosenOnTie += 1;
    out.push({ device: device.index, chosen });

  }

  return out;

}

// ---------------------------------------------------------------------------------------------------
// The run
// ---------------------------------------------------------------------------------------------------

/** The short name a device or an activity is given where the build cannot draw its own, by its place. */
const shortName = (kind: 'device' | 'activity', at: number) => `${kind === 'device' ? 'D' : 'A'}${at + 1}`;

/** One configuration taken over with `choices`, built, taken over again and compared, counted into `totals`. */
function measure(member: Member, takeover: Takeover, choices: readonly TakeoverDeviceChoice[], totals: Totals): void {

  const where = `${member.group} ${member.name}`;
  totals.configurations += 1;

  const renames: { names: Record<string, string>; activityNames: Record<string, string> } = { names: {}, activityNames: {} };
  let screensToBuild = false;
  const removed: string[] = [];
  // Our record is left out where the check says the model's family reads none of its firmware builds for it, since the
  // build refuses it there; what the census compares is behaviour, which the record does not change.
  let recordLeftOut = false;

  // The document, adjusted until the check lists nothing or nothing more can be adjusted.
  let document: Recipe | undefined;
  for (let round = 0; round < 4; round += 1) {

    try {
      document = finishTakeover(takeover, {
        model: member.model,
        devices: takeover.devices.map((device) => ({
          ...choices.find((one) => one.device === device.index),
          device: device.index,
          ...(device.name !== undefined && renames.names[device.name] !== undefined ? { name: renames.names[device.name] } : {}),
        })),
        activities: takeover.activities.flatMap((one) => {
          const name = one.name === undefined ? undefined : renames.activityNames[one.name];
          return name === undefined ? [] : [{ activity: one.index, name }];
        }),
      }).document;
    } catch (error) {
      totals.refused.add(`the takeover refused: ${classOf(String((error as Error).message), namesOf(takeover))}`, where);
      return;
    }

    if (round === 0) totals.finished += 1;

    if (screensToBuild) {
      document = recipe.open({ ...document, activities: document.activities.map((one) => ({ ...one, screen: undefined })) });
    }
    for (const name of removed) {
      const id: recipe.DeviceId | undefined = document.devices.find((one) => one.name === name)?.id;
      if (id !== undefined) document = recipe.remove(document, { device: id }).document;
    }

    // A check that throws is counted as a refusal of its own, since it is a fault of the check and not of the document.
    let problems: recipe.Problem[];
    try {
      problems = recipe.check(document, { record: !recordLeftOut }).filter((one) => one.severity === 'error');
    } catch (error) {
      totals.refused.add(`the check threw: ${(error as Error).constructor.name}: ${classOf((error as Error).message, namesOf(takeover, document))}`, where);
      return;
    }
    if (round === 0 && problems.length === 0) totals.cleanAsTaken += 1;
    if (problems.length === 0) break;

    // What the check lists as taken over, each class once per configuration.
    if (round === 0) {
      const kinds = new Set(problems.map((one) => `${one.code}: ${classOf(one.message, namesOf(takeover, document))}`));
      for (const kind of kinds) totals.listed.add(kind, where);
    }

    let adjusted = false;
    for (const problem of problems) {

      const place = problem.place;
      if ((problem.code === 'name-not-drawable' || problem.code === 'name-taken') && place.kind === 'device') {
        const name = document.devices.find((one) => one.id === place.device)?.name;
        const remote = Object.entries(renames.names).find(([, now]) => now === name)?.[0] ?? name;
        const at = takeover.devices.findIndex((one) => one.name === remote);
        if (remote !== undefined && at >= 0 && renames.names[remote] === undefined) {
          renames.names[remote] = shortName('device', at);
          totals.adjusted.add('a device given a short name', where);
          adjusted = true;
        }
      } else if ((problem.code === 'name-not-drawable' || problem.code === 'name-taken') && place.kind === 'activity') {
        const name = document.activities.find((one) => one.id === place.activity)?.name;
        const at = takeover.activities.findIndex((one) => one.name === name);
        if (name !== undefined && at >= 0 && renames.activityNames[name] === undefined) {
          renames.activityNames[name] = shortName('activity', at);
          totals.adjusted.add('an activity given a short name', where);
          adjusted = true;
        }
      } else if (place.kind === 'device' && /cannot be switched/.test(problem.message)) {
        const name = document.devices.find((one) => one.id === place.device)?.name;
        if (name !== undefined && !removed.includes(name)) {
          removed.push(name);
          totals.adjusted.add('a device the build cannot switch taken out', where);
          adjusted = true;
        }
      } else if (!recordLeftOut && problem.code === 'not-on-this-model' && /^the build carries our record/.test(problem.message)) {
        recordLeftOut = true;
        totals.adjusted.add('our record left out, the model\'s family reading none of its firmware builds for one', where);
        adjusted = true;
      } else if (!screensToBuild && /screen/.test(problem.message) && place.kind === 'activity') {
        screensToBuild = true;
        totals.adjusted.add('the activities\' screens left to the build', where);
        adjusted = true;
      }

    }

    if (!adjusted) {
      const kinds = new Set(problems.map((one) => `the check: ${one.code}: ${classOf(one.message, namesOf(takeover, document))}`));
      for (const kind of kinds) totals.refused.add(kind, where);
      return;
    }

  }

  let bytes: Uint8Array;
  try {
    const built = buildFromRecipe(document, { builtAt: BUILT_AT, record: !recordLeftOut });
    if (built.kind !== 'configuration') throw new Error(`a build of ${built.kind}`);
    bytes = built.bytes;
    for (const one of built.cutNames) totals.cut.add(`${one.owner} name: ${one.place}`, where);
  } catch (error) {
    totals.refused.add(`the build: ${(error as Error).constructor.name}: ${classOf((error as Error).message, namesOf(takeover, document))}`, where);
    return;
  }

  totals.built += 1;

  const c = parse(bytes);
  const again = beginTakeover(c);
  const kept = new Set(document!.devices.map((one) => one.name));
  const names: Renames = renames;

  compare({
    before: LEVEL_CODES.map((codeOf) => behaviourOf(takeover, names, kept, codeOf)),
    after: LEVEL_CODES.map((codeOf) => behaviourOf(again, {}, kept, codeOf)),
    modesBefore: LEVEL_CODES.map((codeOf) => deviceModeOf(member.c, takeover, names, kept, codeOf)),
    modesAfter: LEVEL_CODES.map((codeOf) => deviceModeOf(c, again, {}, kept, codeOf)),
  }, totals, where);
  compareDelays(takeover, again, names, kept, totals, where);

}

/** One set of totals, in the words the documents quote them in. */
function report(totals: Totals, indent: string): void {

  const line = (text: string) => say(`${indent}${text}`);
  const of = (part: number, whole: number) => `${part} of ${whole}`;

  line(`configurations: ${totals.configurations}; taken over: ${totals.finished}; checked clean as taken over: `
    + `${totals.cleanAsTaken}; built: ${totals.built}`);
  if (totals.choosable > 0) {
    line(`devices with a number: ${totals.choosable}; a catalogue device chosen: ${totals.chosen}, of them on a code set `
      + `another holds as many of its numbers as: ${totals.chosenOnTie}; configurations with none chosen, so not run: `
      + `${totals.unchosen}`);
  }
  line(`of those built: activities equal ${of(totals.activitiesEqual, totals.activities)}; starts equal `
    + `${of(totals.startsEqual, totals.starts)}; keys equal ${of(totals.keysEqual, totals.keys)}; screen entries equal `
    + `${of(totals.entriesEqual, totals.entries)}; start and end steps equal ${of(totals.stepsEqual, totals.steps)}; `
    + `activity keys equal ${of(totals.activityKeysEqual, totals.activityKeys)}`);
  line(`  device mode: keys equal ${of(totals.deviceKeysEqual, totals.deviceKeys)}; screen entries equal `
    + `${of(totals.deviceEntriesEqual, totals.deviceEntries)}; favourite keys equal ${of(totals.favouritesEqual, totals.favourites)}`);
  line(`  device delays, each member either side states: equal ${of(totals.delaysEqual, totals.delays)}`);
  // The strict counts beside them: equal less what is equal only as codes received alike, by the kind counted.
  if (totals.received.counts.size > 0) {
    const alike = (kind: string) => [...totals.received.counts].reduce((sum, [key, one]) => sum + (key.startsWith(`${kind}: `) ? one.count : 0), 0);
    line(`  strictly, every code the same: activities ${of(totals.activitiesStrict, totals.activities)}; keys `
      + `${of(totals.keysEqual - alike('key'), totals.keys)}; screen entries ${of(totals.entriesEqual - alike('screen entry'), totals.entries)}; `
      + `start and end steps ${of(totals.stepsEqual - alike('start and end steps'), totals.steps)}; device mode keys `
      + `${of(totals.deviceKeysEqual - alike('device mode key'), totals.deviceKeys)}; device mode screen entries `
      + `${of(totals.deviceEntriesEqual - alike('device screen entry'), totals.deviceEntries)}; favourite keys `
      + `${of(totals.favouritesEqual - alike('favourite key'), totals.favourites)}`);
  }

  const section = (title: string, tally: Tally) => {
    if (tally.counts.size === 0) return;
    line(title);
    tally.print(`${indent}  `);
  };

  section('not built, by why:', totals.refused);
  section('what the check listed as taken over, by class (configurations):', totals.listed);
  section('adjusted before the build, by what (times):', totals.adjusted);
  section('cut short with two dots by the build, by whose name and where (times):', totals.cut);
  section('counted equal, the same durations stored in other words, by what:', totals.reworded);
  section('counted equal, the same characters drawn with the lines broken at other places, by what:', totals.rebroken);
  section(`counted equal, received alike: one family and number, each duration of the first frame within ${RECEIVER_TOLERANCE.duration * 100}% and the carrier within ${RECEIVER_TOLERANCE.carrier * 100}%, by what and what still differs:`, totals.received);
  section('device delays, by member and outcome:', totals.delayMembers);
  section('differences, by class:', totals.differences);
  section('not compared on the original, by why:', totals.uncompared);

}

/** `from` added into `into`, every count and every class. */
function merge(into: Totals, from: Totals): void {

  for (const [key, value] of Object.entries(from) as [keyof Totals, Totals[keyof Totals]][]) {
    if (typeof value === 'number') (into[key] as number) += value;
    else for (const [kind, one] of value.counts) (into[key] as Tally).add(kind, one.example, one.count);
  }

}

const started = Date.now();
const runs = { a: zero(), b: zero() };

for (const group of groups) {

  const members = population.filter((one) => one.group === group).slice(0, limit);
  const own = { a: zero(), b: zero() };

  for (const member of members) {

    const at = Date.now();
    const takeover = beginTakeover(member.c);
    const line: string[] = [];

    for (const run of ['a', 'b'] as const) {
      const one = zero();
      const choices = run === 'a' ? [] : await catalogueChoices(takeover, one);
      if (run === 'b' && choices.length === 0) {
        own.b.choosable += one.choosable;
        own.b.unchosen += 1;
        continue;
      }
      measure(member, takeover, choices, one);
      merge(own[run], one);
      line.push(`(${run}) ${one.built === 1 ? `keys ${one.keysEqual}/${one.keys}, entries ${one.entriesEqual}/${one.entries}, `
        + `starts ${one.startsEqual}/${one.starts}, activity keys ${one.activityKeysEqual}/${one.activityKeys}, `
        + `device keys ${one.deviceKeysEqual}/${one.deviceKeys}, favourite keys `
        + `${one.favouritesEqual}/${one.favourites}` : 'not built'}`);
    }

    if (cli.flag('detail')) say(`  ${member.name}: ${line.join('; ')}; ${((Date.now() - at) / 1000).toFixed(1)} s`);

  }

  say(`${group}, (a) every device on its own codes:`);
  report(own.a, '  ');
  say(`${group}, (b) a catalogue device chosen where the archive names one:`);
  report(own.b, '  ');
  say();

  merge(runs.a, own.a);
  merge(runs.b, own.b);

}

if (groups.length > 1) {
  say('every model, (a) every device on its own codes:');
  report(runs.a, '  ');
  say('every model, (b) a catalogue device chosen where the archive names one:');
  report(runs.b, '  ');
  say();
}

say(`taken ${((Date.now() - started) / 1000).toFixed(0)} s, the archive's reading included`);
