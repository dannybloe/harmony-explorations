/**
 * **An activity's name on a working screen the Harmony One's composer copies off a Logitech compile**, cut short with
 * `..` where the screen's title or the activity's menu row cannot hold it whole, and reported, as a screen the family
 * builds cuts and reports it.
 *
 * The composer copies a working screen where the configuration already holds activities of Logitech's, and draws the
 * activity's name twice: as the screen's title and as its row on the activity menu. Both are drawn in Logitech's
 * letters, which hold only the glyphs their own texts drew, so the cut is measured in the font each place will draw
 * it in, the one it prefers where that spells it and otherwise the nearest in height that does. Before the cut, a name
 * too wide was drawn whole in both places, over the edge of the title's place and past a row's line.
 *
 * On `one_spare_20260830`, a Logitech compile of the spare Harmony One with seven activities. The names are made up.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { require_, skipUnless } from '@freeharmony-sdk/lab';
import { activityNames, parse, type Container } from '../../../src/index.ts';
import {
  composeActivity,
  composeActivityMenuRow,
  composeActivityScreen,
  nextActivityValue,
} from '../../../src/build.ts';
import {
  ACTIVITY_STATE_NAME,
  firmwareStateVariableMax,
  stateVariables,
} from '../../../src/inventory/statevariables.ts';
import { collectingCutNames, type NotedCut } from '../../../src/shared/cutnames.ts';
import '../../../src/support/resources.node.ts';

/** A variable an activity may write: past the firmware's own and not the activity counter. */
function aDeviceVariable(c: Container): number {

  const counter = stateVariables(c).find((one) => one.label.startsWith(ACTIVITY_STATE_NAME));
  const found = stateVariables(c)
    .find((one) => one.index > firmwareStateVariableMax(c.architecture) && one.index !== counter?.index);

  assert.ok(found !== undefined, 'the container has no variable an activity could write');

  return found.index;

}

/**
 * The activity `label` composed onto `c` the way the copying path is used: its screen, the activity, and its menu
 * row given the name as the screen draws it. What the screen drew, the names the build noted, and the activities'
 * names as a reader finds them afterwards.
 */
function composed(c: Container, label: string): {
  readonly drawnName: string | undefined;
  readonly cut: readonly NotedCut[];
  readonly names: readonly (string | undefined)[];
} {

  const run = collectingCutNames(() => {

    const screen = composeActivityScreen(
      c,
      nextActivityValue(c),
      label,
      [{ label: 'Power', list: 0 }],
    );
    const middle = parse(screen.bytes);
    const built = composeActivity(middle, {
      label,
      targets: [{ variable: aDeviceVariable(middle), value: 1 }],
      keys: [{ scan: 20, list: 0 }],
      screen: {
        startupMode: screen.startupMode,
        workingMode: screen.mode,
        activeList: screen.activeList,
        activity: screen.activity,
      },
    });
    const rowOptions = screen.drawnName === undefined ? {} : { drawnName: screen.drawnName };
    const row = composeActivityMenuRow(
      parse(built.bytes),
      built.label,
      built.set,
      rowOptions,
    );

    return { drawnName: screen.drawnName, after: parse(row.bytes) };

  });

  return {
    drawnName: run.result.drawnName,
    cut: run.cut,
    names: activityNames(run.result.after).map((one) => one.name),
  };

}

test('an activity\'s name too wide for a working screen copied off a Logitech compile is cut short with two dots on its title and its menu row alike, and reported at both',
     skipUnless('one_spare_20260830'), () => {

  const c = parse(require_('one_spare_20260830'));
  const label = 'Watch the television in the room';
  const out = composed(c, label);

  // The longest start that fits the title's 120 pixels and a menu row's line of 101, in the fonts Logitech's compile
  // draws them in; the menu row is what limits it here.
  assert.equal(out.drawnName, 'Watch the televi..');
  assert.deepEqual(out.cut, [
    {
      owner: 'activity',
      name: label,
      place: 'working-screen-title',
      drawn: ['Watch the televi..'],
    },
    {
      owner: 'activity',
      name: label,
      place: 'activity-menu-row',
      drawn: ['Watch the televi..'],
    },
  ]);

  // Its screen and its row agree on the text, so a reader names the activity by it.
  assert.equal(out.names.at(-1), 'Watch the televi..');

});

test('an activity\'s name that fits a working screen copied off a Logitech compile is drawn whole and nothing is reported',
     skipUnless('one_spare_20260830'), () => {

  const c = parse(require_('one_spare_20260830'));
  const out = composed(c, 'Film');

  assert.equal(out.drawnName, 'Film');
  assert.deepEqual(out.cut, []);
  assert.equal(out.names.at(-1), 'Film');

});
