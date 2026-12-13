/**
 * **How many state variables the Harmony 600, 650, 665 and 700's build of a document will use**, counted before
 * anything is assembled, so the toolkit's check and the build refuse a setup past what the remote can name in the same
 * words, `variableCountRefusals`, one of `FOUR_SLOT_REFUSAL_STEPS`.
 *
 * **Why the variables and not a number of devices.** The firmware's infrared queue tells sixteen devices apart,
 * `FOUR_SLOT_DEVICES_AT_MOST`, but a state write names its variable in seven bits, so a configuration holds at most 128,
 * `STATE_WRITE_LIMIT`, and on these remotes each device costs eight to twelve of them: its power, its inputs, its two
 * delays, its two defaults and Help's counters. So the variables run out first, at a number of devices that depends on
 * which devices they are, and only a count can say where.
 *
 * **Counted by the build's own steps, not by a table beside them**, in the order the assembly takes them,
 * `assembleSetup`:
 *
 * * the empty configuration the build starts from, `buildEmptyFourSlotConfiguration`, with the document's choices;
 * * every device composed onto it by the shared catalogue composer, from the request the build makes,
 *   `catalogueDeviceRequestOf`, so its power, inputs and delays are the composer's own;
 * * Help's counters, `fourSlotHelpCounterVariables`, over the questions the help will ask: each activity's, read off the
 *   writes its start will make, `activityFromRoles`, by the help's own reader, `describeStartWrites` and
 *   `helpQuestionsOf`, and Off's, read off All Off as the devices left it, `describeOffHelp`;
 * * the delay fixing, `fourSlotDelayFixingVariables`, and the Remote Assistant's one variable where the wiring holds
 *   none for it.
 *
 * Composing the devices takes a quarter of a second each, so it runs only where a cheaper bound says the count could
 * pass the limit: the devices planned by the composer's own planner, `catalogueDevicePlan`, and every device asked about
 * in Help. `test/families/harmony-600-650-700/devicelimit.test.ts` holds the count to the build's on the reference
 * setups and at the edge.
 *
 * **Counted for the build with every option as it comes**, Help and the delay fixing included; a build that leaves them
 * out uses fewer and is refused here all the same.
 */
import { parse, type Container } from '../../container/gspm.ts';
import { stateTable } from '../../container/sections.ts';
import { devices as configurationDevices, deviceVariables } from '../../inventory/inventory.ts';
import { STATE_WRITE_BASE } from '../../container/actions.ts';
import { deviceNumbers, type BuildRefusal, type Recipe } from '../../recipe/recipe.ts';
import { catalogueDevicePlan, composeCatalogueDevices, type ComposedCatalogueDevice } from '../../compose/composecatalogue.ts';
import { activityFromRoles, type ActivityDevice } from '../../compose/activityroles.ts';
import type { CatalogueSource } from '../../catalogue/catalogue.ts';
import { ArchiveError } from '../../catalogue/archive.ts';
import { describeStartWrites } from '../../shared/activityhelp.ts';
import { catalogueDeviceRequestOf } from '../../shared/setup.ts';
import { ComposeError, nameOfLabel, STATE_WRITE_LIMIT } from '../../shared/core.ts';
import { JUDGED_AT } from '../../shared/screenrefusals.ts';
import { laidOutAs } from '../../shared/printing.ts';
import { takeApart } from '../../assembly/frame.ts';
import { buildEmptyFourSlotConfiguration } from './empty.ts';
import { HARD_KEYS } from './devicemode.ts';
import { FOUR_SLOT_LANGUAGES } from './words.ts';
import { drawnLetters } from '../../shared/drawntexts.ts';
import { OUR_FOUR_SLOT_CHOICES } from './choices.ts';
import { fourSlotRecipeChoices } from './settings.ts';
import { FOUR_SLOT_LAID_OUT_SKINS } from './skins.ts';
import { describeWiring } from './wiring.ts';
import { fourSlotHelpCounterVariables } from './fixoffer.ts';
import { fourSlotDelayFixingVariables } from './delayfixing.ts';
import { describeOffHelp, helpQuestionsOf } from './help.ts';

/** The two delays every composed device carries, `composeDelays` in `sends.ts`: its power on and its inter device. */
const DELAY_VARIABLES = 2;

/** The variables Help's counters can add at most: the prompts' bit and a pair for each of the two kinds. */
const COUNTER_FIXED_AT_MOST = 1 + 2 * 2;

/**
 * **The state variables a build of `recipe` will use**, or undefined where it cannot be counted here: a document of no
 * device, which builds the empty configuration, a device the catalogue does not give, or choices the build refuses,
 * each refused by its own step. `atLeast` where the devices alone pass the limit, so the composer stopped before the
 * rest could be counted. Below the limit the answer is the cheap bound, which can be larger than the build's count,
 * unless `exact` asks for the count itself.
 */
export function fourSlotVariableCount(
  recipe: Recipe,
  skin: number,
  catalogue: CatalogueSource | undefined,
  options: { readonly exact?: boolean } = {},
): { readonly count: number; readonly atLeast: boolean } | undefined {

  const { exact = false } = options;

  if (catalogue === undefined || recipe.devices.length === 0) return undefined;

  let donor: Container;
  try {
    const choices = fourSlotRecipeChoices(recipe, OUR_FOUR_SLOT_CHOICES, 'the count of the state variables');
    donor = emptyDonor({
      skin: laidOutAs(skin, FOUR_SLOT_LAID_OUT_SKINS),
      builtAt: JUDGED_AT,
      choices: { ...choices, blendLetters: false },
      // The letters beyond ASCII the screens draw, as the build's donor spells them, so a device page's label is
      // composed here as it is there.
      letters: drawnLetters(recipe, { catalogue, hardKeys: HARD_KEYS, words: FOUR_SLOT_LANGUAGES }),
    });
  } catch {
    // The empty configuration is the build's own first step, so whatever stops it here, choices the build refuses or
    // more letters than the seven bit codes hold, the build stops on in its own words, and the step owning that
    // judgement lists it: the count has nothing to say of a document its build cannot start.
    return undefined;
  }

  const base = (stateTable(donor)?.count ?? 0) + assistantVariables(donor, recipe);
  const numbers = deviceNumbers(recipe);
  let requests: ReturnType<typeof catalogueDeviceRequestOf>[];
  try {
    requests = recipe.devices.map((one, k) => catalogueDeviceRequestOf(one, numbers[k] as number));
  } catch {
    // A device whose commands cannot be sent as stated is refused by the step that owns that judgement, in its own
    // words, so the check lists it once; the count has nothing to say of a device the build cannot make.
    return undefined;
  }

  const later = fourSlotDelayFixingVariables(recipe.devices.length);

  // The bound: each device as the composer plans it, and every device asked about in Help, its power and its input.
  let planned = 0;
  let asked = 0;
  try {
    for (const request of requests) {
      const plan = catalogueDevicePlan(donor, catalogue, request);
      const power = plan.device.noPower === true ? 0 : 1;
      const input = plan.plan?.input === undefined ? 0 : 1;
      planned += power + (plan.plan?.states.length ?? 0) + input + DELAY_VARIABLES;
      asked += power + input;
    }
  } catch (error) {
    // A device the catalogue does not give, or does not compose, is the build's own refusal to make, not this count's.
    if (error instanceof ComposeError || error instanceof ArchiveError) return undefined;
    throw error;
  }
  const bound = base + planned + later + COUNTER_FIXED_AT_MOST + 2 * asked;
  if (!exact && bound <= STATE_WRITE_LIMIT) return { count: bound, atLeast: false };

  // Near the limit, counted exactly by the build's own steps.
  let composed: { readonly bytes: Uint8Array; readonly devices: readonly ComposedCatalogueDevice[] };
  try {
    composed = composeCatalogueDevices(donor, catalogue, requests, {});
  } catch (error) {
    // The devices alone reach a variable the writes cannot name: the composer's own refusal, by its message.
    if (error instanceof ComposeError && /128|seven bits|write opcode/.test(error.message)) {
      return { count: base + planned + later, atLeast: true };
    }
    // A device the catalogue does not give, or does not compose, is the build's own refusal to make, not this count's.
    if (error instanceof ComposeError || error instanceof ArchiveError) return undefined;
    throw error;
  }
  const c = parse(composed.bytes);
  const devices = stateTable(c)?.count ?? 0;

  const count = devices + later + counterVariables(c, recipe, composed.devices) + assistantVariables(donor, recipe);

  return { count, atLeast: false };

}

/** The last empty configuration built here, by its options: a check asks again and again of one document as it changes. */
let lastDonor: { readonly key: string; readonly donor: Container } | undefined;

/** `buildEmptyFourSlotConfiguration` for `options`, the one built last where they are the same. */
function emptyDonor(options: Parameters<typeof buildEmptyFourSlotConfiguration>[0]): Container {

  const key = JSON.stringify(options);
  if (lastDonor?.key !== key) lastDonor = { key, donor: parse(buildEmptyFourSlotConfiguration(options).bytes) };

  return lastDonor.donor;

}

/** The Remote Assistant's variable, where the settings switch it on and the wiring holds none for it already. */
function assistantVariables(donor: Container, recipe: Recipe): number {

  const on = fourSlotRecipeChoices(recipe, OUR_FOUR_SLOT_CHOICES, 'the count of the state variables').settings.remoteAssistant;

  return on && describeWiring(takeApart(donor)).variables['assistantSeen'] === undefined ? 1 : 0;

}

/**
 * The variables Help's counters add, over the questions the help will ask: each activity's, from the writes its start
 * will make on `c`, the devices composed, and Off's, from All Off as those devices left it.
 */
function counterVariables(c: Container, recipe: Recipe, composed: readonly ComposedCatalogueDevice[]): number {

  const names = new Map(recipe.devices.map((one) => [nameOfLabel(one.name), one.name]));
  const byName = new Map(recipe.devices.map((one, k) => [one.name, composed[k] as ComposedCatalogueDevice]));
  const variables = deviceVariables(c);

  const asked = recipe.activities.flatMap((activity) => {

    // The devices as the build lists them for the start, each with the input the document puts it on.
    const listed = activity.devices.map((one): ActivityDevice => {

      const device = byName.get(one.device);
      if (device === undefined) throw new ComposeError(`no device of the document is called ${one.device}`);
      const group = device.device.group;
      const values = device.inputs?.input === undefined ? undefined : [...device.inputs.input.values.keys()];
      const variable = variables.find((each) => each.device === nameOfLabel(one.device) && each.property === 'Input')?.index;
      const value = one.input === undefined ? -1 : values?.indexOf(one.input) ?? -1;

      return one.input === undefined || variable === undefined || value < 0
        ? { group, roles: one.roles }
        : { group, roles: one.roles, input: { variable, value } };

    });
    const writes = activityFromRoles(c, listed).targets.map((one) => ({
      opcode: STATE_WRITE_BASE + one.variable,
      operand: one.value,
    }));

    // The activity's value on the counter is not yet given; the questions read its devices alone.
    const helped = { value: 0, devices: activity.devices };

    return helpQuestionsOf(describeStartWrites(c, writes), helped, names).map((question) => ({
      device: question.device,
      kind: question.input === undefined ? 'power' as const : 'input' as const,
    }));

  });
  const off = describeOffHelp(c).map((part) => ({ device: names.get(part.device) ?? part.device, kind: 'power' as const }));

  // As the assembly asks, `fourSlotCountedQuestions`: no counter where the help asks nothing or Off asks nothing.
  return asked.length === 0 || off.length === 0
    ? 0
    : fourSlotHelpCounterVariables(recipe.devices.map((one) => one.name), [...asked, ...off]);

}

/**
 * **A setup whose build would put a state variable past what a write can name**, refused before anything is assembled,
 * one of `FOUR_SLOT_REFUSAL_STEPS`: listed by the check and thrown by the build in these words.
 */
export function variableCountRefusals(recipe: Recipe, skin: number, catalogue: CatalogueSource | undefined): BuildRefusal[] {

  const counted = fourSlotVariableCount(recipe, skin, catalogue);
  if (counted === undefined || counted.count <= STATE_WRITE_LIMIT) return [];

  return [{
    owner: 'document',
    code: 'over-limit',
    message: `a ${recipe.model.name} holds ${STATE_WRITE_LIMIT} state variables, and a build of these `
      + `${recipe.devices.length} devices and ${recipe.activities.length} activities needs `
      + `${counted.atLeast ? `more than ${STATE_WRITE_LIMIT}` : counted.count}`,
  }];

}
