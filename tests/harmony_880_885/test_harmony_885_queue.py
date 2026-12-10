"""
The codec's action queue model on the Harmony 880 and 885's configurations.

`worstQueueRun`, `overflowingLists` and `undecidedLists` in `packages/config/src/container/queue.ts`, run under
node through the probe in `test_harmony_885_actions.py`, over the sixteen distinct arch 8 containers of
`CALIBRATION`: every one peaks at 13 instructions, none overflows the forty the queue holds, and the model decides
every list. The forty is the firmware's, `reference/config-format/actions.md`.
"""
import unittest

import lab  # noqa: F401, puts `src` on the path
from .test_harmony_885_actions import codec_probe
from .test_harmony_885_start_check import CALIBRATION


class TheCorpus(unittest.TestCase):
    def test_every_one_of_the_sixteen_peaks_at_13(self):
        probe = codec_probe()
        self.assertEqual({name: (a['peak'], a['over'], a['undecided']) for name, a in probe.items()},
                         {name: (13, 0, 0) for name in CALIBRATION})


if __name__ == '__main__':
    unittest.main()
