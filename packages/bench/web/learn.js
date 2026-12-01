// The learn page. Everything it shows comes from the server's view of the learn, packages/bench/src/learnbench.ts,
// which keeps the SDK's events as the latest of each kind and the outcome; this page only arranges them. It asks
// for the view once a second, and twice a second while a learn runs, which is a fetch of a few hundred bytes.

import { $, api, clear, el, row } from './dom.js';
import { outcomeLine, progressLine, stateLine } from './learnwords.js';

const ms = (value) => `${(value / 1000).toFixed(1)} s`;

let polling;
let running = false;
/** A start the server refused, kept on screen until the next start. */
let notice = '';

function showCable(view) {
  const list = clear($('attached'));
  if (view.attached.length === 0) list.append(el('li', 'no Harmony on the cable'));
  for (const one of view.attached) {
    const name = one.model ?? one.product ?? 'a Harmony';
    list.append(el('li', `${name}, product 0x${one.productId.toString(16)}`));
  }
}

function showControls(view) {
  const disabled = $('disabled');
  disabled.hidden = view.enabled;
  disabled.textContent = view.disabled ?? '';

  const pick = /** @type {HTMLSelectElement} */ ($('unit'));
  if (pick.options.length === 0) {
    for (const one of view.units) {
      const option = el('option', `${one.unit}, the bench ${one.model}`);
      option.value = one.unit;
      pick.append(option);
    }
  }

  /** @type {HTMLButtonElement} */ ($('start')).disabled = !view.enabled || view.running;
  /** @type {HTMLButtonElement} */ ($('stop')).disabled = !view.running;

  // While a learn runs: which press it asks for, and the phase or what the person must do, which are the lines that
  // matter at the bench.
  const state = $('state');
  if (view.running) {
    $('press').textContent = view.press?.message ?? '';
    // While the session waits: wait, and only once the learn says so, press now; the words are learnwords.js's.
    state.textContent = stateLine(view);
    $('compared').textContent = view.compared ?? '';
    $('progress').textContent = progressLine(view);
  } else {
    $('press').textContent = '';
    state.textContent = notice;
    $('compared').textContent = '';
    $('progress').textContent = '';
  }
}

function showOutcome(view) {
  const outcome = view.outcome;
  $('outcome').hidden = outcome === undefined || view.running;
  if (outcome === undefined) return;

  $('outcome-message').textContent = outcomeLine(outcome);

  const table = clear($('outcome-table'));
  const line = (name, value) => row(table, [el('th', name), el('td', value, 'mono')]);

  if (outcome.agreed !== undefined) {
    line('presses', `${outcome.agreed[0]} and ${outcome.agreed[1]} agree, press ${outcome.kept} kept`);
  } else if (outcome.presses !== undefined) {
    line('presses', `${outcome.presses} heard as codes in ${outcome.sessions} learns`);
  }

  if (outcome.capture !== undefined) {
    line('carrier', `${outcome.capture.carrierHz} Hz`);
    line('flashes', outcome.capture.flashes);
    line('length', `${(outcome.capture.totalUs / 1000).toFixed(1)} ms from the first flash to the last`);
    line('reads as', outcome.captureNumbers.length === 0 ? 'no number the codec reads' : outcome.captureNumbers.join(', '));
  }

  if (outcome.disconnect !== undefined) {
    const lost = outcome.disconnect;
    const since = lost.sinceLastReportMs === undefined ? 'no report before it' : `${ms(lost.sinceLastReportMs)} after the last report`;
    line('lost', `${ms(lost.atMs)} into the session, while ${lost.during}, on a ${lost.operation}; ${since}`);
  }

  if (outcome.stopLearn !== undefined) {
    line('learn screen', `stop learn ${outcome.stopLearn}: the remote may still show Ready to learn until it is unplugged`);
  }

  // Beside the kept code, the press as the infrared monitor heard it during the same session.
  if (outcome.result === 'agreed' || outcome.monitor !== undefined) {
    const heard = outcome.monitor;
    line('monitor heard', heard === undefined
      ? 'nothing during the session'
      : `${heard.number ?? 'no number'}${heard.bits === undefined ? '' : `, ${heard.bits} bits`}`
        + `${heard.names.length === 0 ? '' : `: ${heard.names.join(', ')}`}`);
  }

  if (outcome.agrees !== undefined) {
    line('same number', outcome.agrees ? 'yes: the capture reads as the number the monitor heard' : 'no: they differ');
  }

  $('outcome-files').textContent = [outcome.record, outcome.journal].filter((one) => one !== undefined).join('  ');
}

async function refresh() {
  try {
    const view = await api('/api/learn');
    running = view.running;
    showCable(view);
    showControls(view);
    showOutcome(view);
  } catch (error) {
    $('state').textContent = `The bench did not answer: ${error.message}`;
  }
  clearTimeout(polling);
  polling = setTimeout(refresh, running ? 500 : 1000);
}

$('start').addEventListener('click', async () => {
  /** @type {HTMLButtonElement} */ ($('start')).disabled = true;
  notice = '';
  try {
    await api('/api/learn/start', { unit: /** @type {HTMLSelectElement} */ ($('unit')).value });
  } catch (error) {
    notice = error.message;
  }
  await refresh();
});

$('stop').addEventListener('click', async () => {
  await api('/api/learn/stop', {});
  await refresh();
});

void refresh();
