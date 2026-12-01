// The words a learn is shown in, for the two pages that show one: the learn page, learn.js, and a learn step of a
// bench test on the infrared monitor's page, ir.js. One copy, so the two pages say the same thing at the same moment
// of a learn. Everything here reads the server's view of the learn, packages/bench/src/learnbench.ts, and decides
// nothing about it. The words hold for a remote with a screen and for the Harmony 300 and 350, which have none.

/** The phase a learn reported, in the words the page says it. */
export const PHASES = {
  identify: 'Opening the remote and checking which unit it is',
  'start-learn': 'Getting the remote ready to learn',
  waiting: 'Wait: do not press yet',
  listening: 'Heard something: listening a moment longer',
  stopping: 'Stopping',
  'stop-learn': 'Ending the learn on the remote',
};

/** Each result in a short headline; the outcome's own sentence follows it. */
export const RESULTS = {
  agreed: 'Kept',
  'no-agreement': 'No two presses agree',
  'learn-screen-left': 'The remote did not end the learn',
  stopped: 'Stopped',
  'stop-unanswered': 'The stop went unanswered',
  'start-unanswered': 'The remote did not get ready to learn',
  disconnected: 'Disconnected',
  'dry-run': 'Checked only',
  refused: 'Refused',
  failed: 'Failed',
  error: 'Failed',
};

const seconds = (value) => `${(value / 1000).toFixed(1)} s`;

/** The large line while a learn runs: wait, and only once the learn says so, press now; otherwise its phase. */
export function stateLine(view) {
  const pressNow = view.phase === 'waiting' && view.attention?.attention === 'press-now';
  return pressNow ? 'Press the key now' : PHASES[view.phase] ?? 'Starting';
}

/** The small line while a learn runs: the session, the presses heard as codes, the reports, and what to do. */
export function progressLine(view) {
  const reports = view.reports === 0
    ? 'no report yet'
    : `${view.reports} reports, the last at ${seconds(view.lastReportAtMs)} into the session`;
  const session = view.session === undefined ? '' : `session ${view.session}, `;
  const line = `${view.unit}: ${session}${view.heardAsCodes} heard as codes, ${reports}`;
  return view.attention !== undefined && view.phase === 'waiting' ? `${line}. ${view.attention.message}` : line;
}

/** An outcome's headline and sentence, in one line. */
export function outcomeLine(outcome) {
  return [RESULTS[outcome.result] ?? outcome.result, outcome.message]
    .filter((part) => part !== undefined)
    .join('. ');
}
