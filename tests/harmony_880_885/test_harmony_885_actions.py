"""
The codec's reading of a device's power transitions on the Harmony 880 and 885's configurations.

The name tree that says which state variable is a device's `Power` is read in
`packages/config/src/inventory/inventory.ts` and nowhere in Python, so the probe below runs the codec under node
over the sixteen distinct arch 8 containers of `CALIBRATION` in `test_harmony_885_start_check.py`. What it finds
is asserted exactly: 80 transitions from 1 to 0, each a send list of the power code then the delay, 80 from 0 to
1 that call that list and add the power on delay, and one of those whose delay is spelled out as four steps. The
probe also returns the queue model's peaks, which `test_harmony_885_queue.py` reads from the same run.

What the 885's action interpreter does is recorded in `reference/config-format/actions.md` and is not asserted
here.
"""
import collections
import json
import os
import shutil
import subprocess
import tempfile
import unittest

import lab  # noqa: F401, puts `src` on the path
from harmony import ezfile
from .test_harmony_885_start_check import CALIBRATION, by_name


#: Run under node: the codec's own reading of which variables are a device's `Power`, and their
#: transitions with the lists they call. Paths of the payloads follow the codec's directory.
NODE_PROBE = r'''
import { readFileSync } from 'node:fs';
const [codecDir, ...paths] = process.argv.slice(1);
const { parse } = await import(codecDir + '/container/gspm.ts');
const { worstQueueRun, overflowingLists, undecidedLists } = await import(codecDir + '/container/queue.ts');
const { stateVariables } = await import(codecDir + '/inventory/inventory.ts');
const out = [];
for (const path of paths) {
  const c = parse(new Uint8Array(readFileSync(path)));
  const lists = c.actionLists();
  const power = [];
  for (const v of stateVariables(c)) {
    if (!/Power$/.test(v.label)) continue;
    for (const t of v.record?.values ?? []) {
      const body = t.opcode === 0x7f ? (lists[t.operand] ?? []) : [];
      const nested = body.filter((x) => x.opcode === 0x7f).map((x) => (lists[x.operand] ?? []).map((y) => y.opcode));
      power.push({ from: t.from, to: t.to, opcode: t.opcode, body: body.map((x) => [x.opcode, x.operand]), nested });
    }
  }
  out.push({ peak: worstQueueRun(c)?.peak ?? null, over: overflowingLists(c).length,
             undecided: undecidedLists(c).length, power });
}
console.log(JSON.stringify(out));
'''


def codec_probe():
    """The node probe's answer per container, or a skip when node or a configuration is missing.

    Shared with `tests/harmony_880_885/test_harmony_885_queue.py`, which reads the peaks from the same run.
    """
    if shutil.which('node') is None:
        raise unittest.SkipTest('no node on this machine, so the codec cannot be run')
    blobs = by_name(*CALIBRATION)
    codec = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'packages', 'config', 'src')
    with tempfile.TemporaryDirectory() as directory:
        paths = []
        for name, blob in zip(CALIBRATION, blobs):
            path = os.path.join(directory, name + '.payload')
            with open(path, 'wb') as handle:
                handle.write(ezfile.parse_ezhex(blob, name).payload)
            paths.append(path)
        run = subprocess.run(['node', '--input-type=module', '-e', NODE_PROBE, os.path.abspath(codec), *paths],
                             capture_output=True, text=True, check=True)
    return dict(zip(CALIBRATION, json.loads(run.stdout)))


class TheCorpus(unittest.TestCase):

    def test_power_transitions_send_the_code_then_the_delay(self):
        probe = codec_probe()
        shapes = collections.Counter()
        spelled = []
        for name, answer in probe.items():
            for t in answer['power']:
                body = tuple(op for op, _ in t['body'])
                nested = tuple(tuple(n) for n in t['nested'])
                shapes[(t['from'], t['to'], t['opcode'], body, nested)] += 1
                if body.count(0x7C) > 1:
                    spelled.append((name, [operand for op, operand in t['body'] if op == 0x7C]))
        self.assertEqual(shapes, {
            (1, 0, 0x7F, (0x7D, 0x7C), ()): 80,
            (0, 1, 0x7F, (0x7F, 0x7C), ((0x7D, 0x7C),)): 79,
            (0, 1, 0x7F, (0x7F, 0x7C, 0x7C, 0x7C, 0x7C), ((0x7D, 0x7C),)): 1,
        })
        self.assertEqual(spelled, [('H880-Pro.EZHex', [0x0364, 0x0364, 0x0364, 0x0314])])
        self.assertEqual(sum(v & 0xFF for v in spelled[0][1]), 320)


if __name__ == '__main__':
    unittest.main()
