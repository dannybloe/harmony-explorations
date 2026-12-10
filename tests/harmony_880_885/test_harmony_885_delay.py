"""
The codec's `CurrentActivityState` on the Harmony 880 and 885's configurations, against the device lead.

On this platform a device's inter device delay is the opening silence of its infrared codes, the longest lead
of its codes without a held block. Which state variable is `CurrentActivityState` is read through the codec,
`packages/config/src/inventory/inventory.ts`, run under node over the sixteen distinct arch 8 containers of
`CALIBRATION` in `test_harmony_885_start_check.py`; the records are read here from raw bytes, the firmware's way.
Every code a power transition or an activity start sends carries its device's lead: 407 from transitions and
31 from the variable's starts, counted over copies. If the codec named another variable, the starts would not
close on that count.

Where the delay lives on this platform is recorded in `reference/config-format/state.md` and
`reference/infrared/sending.md` and is not asserted here.
"""
import collections
import json
import os
import shutil
import subprocess
import tempfile
import unittest

import lab  # noqa: F401, puts `src` on the path
from harmony import ezfile, gspm
from .test_harmony_885_start_check import CALIBRATION, USER_BASE, by_name


def u16(b, o):
    return b[o] | b[o + 1] << 8


def u24(b, o):
    return b[o] | b[o + 1] << 8 | b[o + 2] << 16


def block_words(p, address):
    """A class 1 block's words up to and excluding its zero word."""
    o, out = address - USER_BASE, []
    while u16(p, o):
        out.append(u16(p, o))
        o += 2
    return out


def records(p):
    """(group, index, record pointer, group spare byte, group count) the firmware's way: raw bytes, no codec."""
    slot5 = u24(p, 0x0B + 4 * 5 + 1) - USER_BASE
    for g in range(p[slot5]):
        group = u24(p, slot5 + 1 + 3 * g) - USER_BASE
        for i in range(u16(p, group + 1)):
            yield g, i, u24(p, group + 3 + 3 * i), p[group], u16(p, group + 1)


#: Run under node: the index of the variable the codec's name tree calls `CurrentActivityState`, per container.
NODE_PROBE = r'''
import { readFileSync } from 'node:fs';
const [codecDir, ...paths] = process.argv.slice(1);
const { parse } = await import(codecDir + '/container/gspm.ts');
const { stateVariables } = await import(codecDir + '/inventory/inventory.ts');
const out = [];
for (const path of paths) {
  const c = parse(new Uint8Array(readFileSync(path)));
  out.push(stateVariables(c).filter((v) => /(^|_)CurrentActivityState(_\d+)?$/.test(String(v.label))).map((v) => v.index));
}
console.log(JSON.stringify(out));
'''


def payloads():
    return [(name, ezfile.parse_ezhex(blob, name).payload) for name, blob in zip(CALIBRATION, by_name(*CALIBRATION))]


def activity_variables():
    if shutil.which('node') is None:
        raise unittest.SkipTest('no node on this machine, so the codec cannot be run')
    codec = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'packages', 'config', 'src')
    with tempfile.TemporaryDirectory() as directory:
        paths = []
        for name, p in payloads():
            path = os.path.join(directory, name + '.payload')
            with open(path, 'wb') as handle:
                handle.write(p)
            paths.append(path)
        run = subprocess.run(['node', '--input-type=module', '-e', NODE_PROBE, os.path.abspath(codec), *paths],
                             capture_output=True, text=True, check=True)
    return dict(zip(CALIBRATION, json.loads(run.stdout)))


def leading(words):
    """The silence before the first mark, in microseconds, the words that spell it, and whether a mark opens."""
    total, spelled = 0, []
    for w in words:
        if w & 0x8000:
            return total, tuple(spelled), not spelled
        total += w & 0x7FFF
        spelled.append(w & 0x7FFF)
    return total, tuple(spelled), False


def record_table(p):
    """(group, index) -> (has a held block, lead us, spelling, opens with a mark)."""
    out = {}
    for g, i, pointer, _, _ in records(p):
        s = u24(p, pointer - USER_BASE + 1) - USER_BASE
        slots = [u24(p, s + 0x0C + 3 * j) for j in range(3)]
        lead, spelled, mark = leading(block_words(p, slots[0]))
        out[(g, i)] = (slots[1] != 0, lead, spelled, mark)
    return out


def device_leads(table):
    leads = collections.defaultdict(int)
    for (g, _), (held, lead, _, _) in table.items():
        if not held:
            leads[g] = max(leads[g], lead)
    return leads


def sends(lists, start, seen):
    """Every (group, index) a list sends, following `0x7F` calls."""
    if start in seen or start >= len(lists):
        return
    seen.add(start)
    for ins in lists[start]:
        if ins.opcode == 0x7D:
            yield ins.operand >> 8, ins.operand & 0xFF
        elif ins.opcode == 0x7F:
            yield from sends(lists, ins.operand, seen)


class TheLead(unittest.TestCase):

    def test_what_a_transition_or_an_activity_start_sends_carries_the_device_lead(self):
        activity = activity_variables()
        found = collections.Counter()
        for name, p in payloads():
            c = gspm.parse(p)
            lists = c.action_lists()
            table = record_table(p)
            leads = device_leads(table)
            (variable,) = activity[name]
            reached = collections.defaultdict(set)
            for record in c.state_records() or []:
                for v in record.values:
                    if v[7] == 0x7F:
                        reached['transition'] |= set(sends(lists, int.from_bytes(v[5:7], 'little'), set()))
                    elif v[7] == 0x7D:
                        operand = int.from_bytes(v[5:7], 'little')
                        reached['transition'].add((operand >> 8, operand & 0xFF))
            for k, li in enumerate(lists):
                if any(ins.opcode == 0x80 + variable for ins in li):
                    reached['start'] |= set(sends(lists, k, set()))
            for kind, rs in reached.items():
                for g, i in rs:
                    held, lead, _, _ = table[(g, i)]
                    found[(kind, held, lead == leads[g])] += 1
        self.assertEqual(dict(found), {('transition', False, True): 407, ('start', False, True): 31})


if __name__ == '__main__':
    unittest.main()
