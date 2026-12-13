"""The Python side of the firmware folders: `tests/lab.py` reads an image from the folder a run is given,
FIRMWARE_PATH, or from the cache `make firmware` fills, only when its SHA-256 is the one
`packages/lab/firmware-archive.json` records, and a skip names both ways to supply it.

The TypeScript side, and the fetch step itself, are `packages/lab/test/firmwarearchive.test.ts`.
"""
import os
import shutil
import tempfile
import unittest
from unittest import mock

import lab


class TheFirmwareCache(unittest.TestCase):

    def setUp(self):
        self.cache = tempfile.mkdtemp(prefix='harmony-firmware-cache-')
        self.addCleanup(shutil.rmtree, self.cache, True)
        patcher = mock.patch.dict(os.environ, {'FIRMWARE_CACHE_PATH': self.cache})
        patcher.start()
        os.environ.pop('FIRMWARE_PATH', None)
        self.addCleanup(patcher.stop)

    def _no_lab(self):
        """No lab for the length of a `with`: LAB nowhere and the walk's memory empty."""
        nowhere = os.path.join(self.cache, 'no-lab-here')
        return mock.patch.multiple(lab, LAB=nowhere, _cache={})

    def test_a_copy_whose_checksum_is_wrong_is_not_read(self):
        given = os.path.join(self.cache, 'given')
        os.makedirs(given)
        for folder in (self.cache, given):
            with open(os.path.join(folder, 'one34_code.bin'), 'wb') as fh:
                fh.write(b'not the firmware')
        with self._no_lab(), mock.patch.dict(os.environ, {'FIRMWARE_PATH': given}):
            self.assertIsNone(lab.path('one34_code'))

    def test_a_skip_names_the_step_for_an_image_archive_org_holds(self):
        with self._no_lab():
            with self.assertRaises(unittest.SkipTest) as caught:
                lab.require('one34_code')
            self.assertIn('for one34_code, FIRMWARE_PATH names a folder holding it, or `make firmware`',
                          str(caught.exception))
            # And not for one it does not hold.
            with self.assertRaises(unittest.SkipTest) as caught:
                lab.require('h525_config')
            self.assertNotIn('make firmware', str(caught.exception))

    def test_without_the_lab_the_verified_copy_is_read(self):
        # The lab's own copy placed in the cache stands for one the step fetched: the same bytes.
        source = lab.path('one34_code')
        if source is None:
            raise unittest.SkipTest('no lab copy of one34_code to stand for a fetched one')
        target = os.path.join(self.cache, 'one34_code.bin')
        shutil.copyfile(source, target)
        with self._no_lab():
            self.assertEqual(lab.path('one34_code'), target)
            with open(source, 'rb') as fh:
                self.assertEqual(lab.load('one34_code'), fh.read())

    def test_a_folder_given_answers_before_the_cache(self):
        source = lab.path('one34_code')
        if source is None:
            raise unittest.SkipTest('no copy of one34_code to stand for one in a given folder')
        given = os.path.join(self.cache, 'given')
        os.makedirs(given)
        for folder in (self.cache, given):
            shutil.copyfile(source, os.path.join(folder, 'one34_code.bin'))
        with self._no_lab(), mock.patch.dict(os.environ, {'FIRMWARE_PATH': given}):
            self.assertEqual(lab.path('one34_code'), os.path.join(given, 'one34_code.bin'))


if __name__ == '__main__':
    unittest.main()
