/**
 * The One family's activity start, the Harmony One: the start up screen entered first and
 * every timer cancelled, as all 60 real enter lists open, then the activity's writes, the list every
 * activity calls to say one is running, and last a deferred call to a list that enters the working screen
 * once what is queued ahead of it has gone. `ONE_START` is what the shared activity composer asks for the
 * shape, `Family.activityStart`, so `shared/activities.ts` does not build it inline
 * behind a test of a trait, `startSequence`.
 *
 * **Ours is not the corpus's in two ways.** Every real deferred list calls `{1F:FB02, 7F:...}`, a test of firmware
 * variable 9, the battery level: at 2 or below it runs a list that can enter Low Battery; otherwise, on a compile that
 * keeps the Remote Assistant, it calls the charger and key light list below and then the assistant's ladder on its
 * variable, and on one that does not, a test of firmware variable 13, the charger, entering the charger screens or the
 * working screen. Ours enters the working screen directly. And every real enter list and leave list ends with a call of
 * the charger and key light list, `{1F:FB01, 7F:...}`, which tests variable 13 and sets the key lights; ours leaves it
 * out. So the composed activity skips the Remote Assistant's question, the low battery and charger screens at its
 * start, and that setting of the key lights. Read on `one_spare_myharmony`, which keeps the assistant, and
 * `one_config`, which does not, `reference/architectures/harmony-one/compiler.md`, "An activity's extra steps".
 *
 * **An activity's extra steps** are placed by `ONE_START.steps`, where Logitech's compile of a Harmony One holding
 * them puts them, `reference/architectures/harmony-one/compiler.md`, "An activity's extra steps". Nothing with steps
 * has been written to a unit, so what the remote does with them is not checked.
 */
import { DEFERRED } from '../../container/actions.ts';
import type { ActivityStart, ListBody } from '../family.ts';
import type { Container } from '../../container/gspm.ts';
import { ENTER_MODE, MAP_VALUE_OPCODE } from '../../inventory/inventory.ts';
import { ACTION_LIST_INDEX_OPCODE } from '../../container/sections.ts';
import { ScreenRecordError } from '../../compose/screenrecords.ts';
import { ComposeError } from '../../shared/core.ts';
import { oneValueMapRoles } from './caseprograms.ts';
import { ONE_OPENING_SCREENS } from './recipemaps.ts';

/** `0x07` band `0xFB`: cancel every running timer, the second instruction of every enter list that
 *  enters a start up screen on the Harmony One. */
const CANCEL_TIMERS = { opcode: 0x07, operand: 0xfffb } as const;

/** The default of `ONE_OPENING_SCREENS`, the working screen, which the start enters with no instruction of its own. */
const WORKING_SCREEN_WORD: (typeof ONE_OPENING_SCREENS)[number] = 'Commands';

/** The device list's word in `ONE_OPENING_SCREENS`. */
const DEVICE_LIST_WORD: (typeof ONE_OPENING_SCREENS)[number] = 'Devices';

/**
 * **The instruction that shows the screen an activity opens on, where it is not its working screen**, for
 * `ONE_START.lists` to put in the list its start's deferred call runs, or undefined for the working screen, which the
 * start enters by its mode:
 *
 * * "Devices", the activity's own device list: `0x72` on the record that holds every activity's device list, keyed by
 *   the activity counter, which the start has written by the time its deferred call runs. That is the instruction
 *   every one of Logitech's nineteen compiles queues to open the running activity's device list, the case of its
 *   "devices route", `reference/architectures/harmony-one/compiler.md`, "The screen program table and the value maps",
 *   so the list reached is the activity's own, which `withOneActivityDeviceList` puts under that record's case after the
 *   activity is composed.
 *
 * Refuses a word that is none of `ONE_OPENING_SCREENS`, and a configuration whose value maps do not read as the One's.
 * No compile of Logitech's opens an activity on any screen but its working screen, through the Remote Assistant's
 * branch; this enters another with the instruction those compiles enter it with.
 */
export function oneOpeningInstruction(
  c: Container,
  opensOn: string | undefined,
): { readonly operand: number; readonly opcode: number } | undefined {

  if (opensOn === undefined || opensOn === WORKING_SCREEN_WORD) return undefined;
  if (opensOn !== DEVICE_LIST_WORD) {
    throw new ComposeError(`an activity of a Harmony One opens on ${ONE_OPENING_SCREENS.join(', ')}, and not on ${opensOn}`);
  }

  let roles;
  try {
    roles = oneValueMapRoles(c);
  } catch (error) {
    if (error instanceof ScreenRecordError) throw new ComposeError(`the value maps do not read as the One's catalogue: ${error.message}`);
    throw error;
  }

  const devices = roles.records.get('devices');
  if (devices === undefined) throw new ComposeError('no value map holds the activities\' device lists');

  return { operand: (devices << 8) | roles.counter, opcode: MAP_VALUE_OPCODE };

}

export const ONE_START: ActivityStart = {
  checkScreen(_c: Container, screen, at): void {
    // A screen built rather than copied states the keypad map it selects, and it has to be this activity's.
    if (screen.set !== undefined && screen.set !== at.set) {
      throw new ComposeError(`the screen selects keypad map ${screen.set}, and this activity's is ${at.set}`);
    }
    for (const [what, index] of [['the active list', screen.activeList]] as const) {
      if (index === undefined || !Number.isInteger(index) || index < 0 || index >= at.lists) {
        throw new ComposeError(`${what} names list ${index} of ${at.lists} that exist`);
      }
    }
  },
  lists(screen, first, writes) {
    // After the select list, `first + 1`: the list entering the screen the activity opens on, then the deferred call
    // to it. The corpus shape is a two slot list of the `0xD0` instruction and a `0x7F`, 73 of 73 over thirteen
    // Harmony One configurations, one per activity called from its enter list, so the payload is a call and
    // not the `0x7E` itself.
    const showList = first + 2;
    const deferList = first + 3;
    const enter: ListBody = [
      [screen.startupMode, ENTER_MODE], [CANCEL_TIMERS.operand, CANCEL_TIMERS.opcode], ...writes,
      [screen.activeList as number, ACTION_LIST_INDEX_OPCODE], [deferList, ACTION_LIST_INDEX_OPCODE],
    ];
    // The working screen, or the screen the activity's screen composer says it opens on instead, `openingOf`.
    const opening = screen.opening ?? { operand: screen.workingMode, opcode: ENTER_MODE };
    return {
      enter,
      after: [
        [[opening.operand, opening.opcode]],
        [[DEFERRED.operand, DEFERRED.opcode], [showList, ACTION_LIST_INDEX_OPCODE]],
      ],
    };
  },
  // No tag 5 list of its own: the Harmony One keeps the default, the enter list. A first look, which
  // is not a test, finds its own tag 5 lists follow the four slot rule once the lists they call are compared by
  // content rather than by number; until that is a test this family states none.
  steps: {
    // After the devices are switched on and put on their inputs, before the unused ones are switched off: where
    // Logitech's compile of a Harmony One appends them, to the list of the start's input writes, as its compile of a
    // Harmony 650 does. Picking the activity again runs the enter list whole here, so the steps run again with it,
    // where Logitech's own tag 5 list calls the input list and runs them there.
    start(writes, steps) {
      return [...writes.switchingOn, ...steps, ...writes.switchingOff];
    },
    // The cancel of every timer every leave list of Logitech's Harmony One compiles opens with, then the steps. Theirs
    // closes with a call of the charger and key light list, which ours leaves out as the enter list above leaves out its
    // own; an activity of ours with no end step keeps the null leave handler.
    end(_screen, steps) {
      return [[CANCEL_TIMERS.operand, CANCEL_TIMERS.opcode], ...steps];
    },
    // After the switch offs the enter list writes the counter, calls the active list and the deferred call, `lists`
    // above.
    afterStartSteps(switchingOff) {
      return switchingOff + 3;
    },
  },
};
