/**
 * The One family's activity start, the Harmony One, section 279: the start up screen entered first and
 * every timer cancelled, as all 60 real enter lists open, then the activity's writes, the list every
 * activity calls to say one is running, and last a deferred call to a list that enters the working screen
 * once what is queued ahead of it has gone. `ONE_START` is what the shared activity composer asks for the
 * shape, `Family.activityStart`, so `shared/activities.ts` does not build it inline
 * behind a test of a trait, `startSequence`.
 *
 * **Ours is not the corpus's in two ways**, section 279: every real deferred list calls `{1F:FB02, 7F:...}`,
 * the Remote Assistant's branch, where ours enters the working screen directly, and every real enter list
 * ends with a further call into that branch, which ours leaves out. So the composed activity skips the Remote
 * Assistant's question.
 *
 * **An activity's extra steps** are placed by `ONE_START.steps`, where Logitech's compile of a Harmony One holding
 * them puts them, `reference/architectures/harmony-one/compiler.md`, "An activity's extra steps". Nothing with steps
 * has been written to a unit, so what the remote does with them is not checked.
 *
 * It was also the start a configuration no family serves got, `activityStartOf` in the registry, from before
 * plan 007 until plan 013 decision 2, which refuses such a configuration.
 */
import { DEFERRED } from '../../container/actions.ts';
import type { ActivityStart, ListBody } from '../family.ts';
import type { Container } from '../../container/gspm.ts';
import { ENTER_MODE } from '../../inventory/inventory.ts';
import { ACTION_LIST_INDEX_OPCODE } from '../../container/sections.ts';
import { ComposeError } from '../../shared/core.ts';

/** `0x07` band `0xFB`: cancel every running timer, the second instruction of every enter list that
 *  enters a start up screen on the Harmony One, section 279. */
const CANCEL_TIMERS = { opcode: 0x07, operand: 0xfffb } as const;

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
    // After the select list, `first + 1`: the list entering the working screen, then the deferred call to it.
    // The corpus shape is a two slot list of the `0xD0` instruction and a `0x7F`, 73 of 73 over thirteen
    // Harmony One configurations, one per activity called from its enter list, so the payload is a call and
    // not the `0x7E` itself.
    const showList = first + 2;
    const deferList = first + 3;
    const enter: ListBody = [
      [screen.startupMode, ENTER_MODE], [CANCEL_TIMERS.operand, CANCEL_TIMERS.opcode], ...writes,
      [screen.activeList as number, ACTION_LIST_INDEX_OPCODE], [deferList, ACTION_LIST_INDEX_OPCODE],
    ];
    return {
      enter,
      after: [
        [[screen.workingMode, ENTER_MODE]],
        [[DEFERRED.operand, DEFERRED.opcode], [showList, ACTION_LIST_INDEX_OPCODE]],
      ],
    };
  },
  // No tag 5 list of its own: the Harmony One keeps section 273's default, the enter list. A first look, which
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
    // closes with a call into the Remote Assistant's branch, which ours leaves out as the enter list above leaves out its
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
