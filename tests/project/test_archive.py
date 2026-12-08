"""
The archive stays an archive: `docs/findings.md` and `docs/decisions.md`, decision 25 and plan 009.

Three claims, each with its own test, and each was shown failing on a planted violation before it was
relied on:

1. **The archive is frozen.** Its text with the anchor lines removed and every link target blanked has
   the digest it had before the anchors were added. `tools/archive_digest.py` holds the normalisation,
   so what counts as "the same text" is defined once, next to the script that is allowed to change the
   archive. A reworded sentence, a deleted paragraph or an edited number moves the digest; an anchor or a
   corrected link target does not, which is the whole of what plan 009 permits.
   If the archive is edited on purpose some day (a recorded correction in place, say), the new digest
   is pinned here in the same commit and the commit says why.
2. **Every `## N.` heading, 1 to 436, has exactly one anchor line directly above it** and nothing else
   in the file carries an anchor, so a footnote's `#sN` always lands. And each of decisions 1 to 29
   carries its `dN` anchor. The count 436 is the number of sections the archive holds; a new section
   raises it here when it is written.
3. **Every relative link resolves**, to an existing file and, where the link names a fragment, to an
   anchor or heading of that file. Links inside fenced code are examples and are not read.
"""
import importlib.util
import os
import re
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))

# The normalisation lives with the script. Loaded by path because tools/ is not a package.
_spec = importlib.util.spec_from_file_location(
    "archive_digest", os.path.join(ROOT, "tools", "archive_digest.py"))
archive_digest = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(archive_digest)
_spec = importlib.util.spec_from_file_location(
    "reference_guards", os.path.join(ROOT, "tools", "reference_guards.py"))
reference_guards = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(reference_guards)

# Taken over the archive as it was before any anchor was added or any link target corrected.
FINDINGS_DIGEST = "c4bc62336900cb13eee50b2c375c7a11ca399e67ad9183a44830b8799aa74fc7"
# Repinned for one recorded correction in place: decision 9's last sentence put its rule, its argument and
# its ledger in `reference/logitech/clients.md`, which holds none of the three since plan 009, and now says
# where each is. The digest before it was d6d9727e.
# Repinned again for decision 10's reversal, recorded at the end of its own entry: dumps are invited on the
# front page again. The digest before it was 39af6d8e.
# Repinned for decision 26, a new entry rather than an edit: the Harmony 300 and 350 may be written. The
# digest before it was d5796991.
# Repinned for decisions 27 and 28, two new entries: the 350's application on the bench 300, and the 300 and
# 350 one remote for configurations. The digest before them was 031fe5d6.
# Repinned for decision 29, a new entry: the bench Harmony Touch may be written. The digest before it was
# 16c5c09c.
# Repinned for a note added to decision 15: putting a protocol definition on the user's own Touch is local
# use, not sharing, and FreeHarmony writes the definition itself. The digest before it was 66ddbcb4.
# Repinned for a recorded correction in place of decision 29: the Touch's `/sys/factoryreset` and
# `/sys/reboot` act on a write, not when opened, and the vibration test names act on an open, read from the
# native program's name table. The digest before it was 1e1cdff4.
# Repinned for decision 30, a new entry: the two bench Harmony 885s may be written, A first. The digest
# before it was 5c191c6b.
# Repinned for a paragraph added in place under decision 29: the recovery requests on
# the Touch's request rail behind a flag of their own. The digest before it was 5eb71fc4.
# Repinned for decisions 31 and 32, two new entries: the libraries' structure as a rule with tests,
# decision 31, and our own builds held as references by recipe and fingerprint, plan 014, corrected in place the
# day it was taken. 31 had been added without repinning, so this check failed from the commit that added it until
# this repin. The digest before them was 3a59f41f.
# Repinned for decision 33, a new entry: code and tests never name a todo, and open work points at a
# numbered requirement. The digest before it was ca39582a.
# Repinned for a paragraph added in place under decision 33: a met is proven by a test that names its requirement.
# The digest before it was f7ed1e96.
# Repinned for decision 34, a new entry: the two bench Harmony 785s may be written. The digest before it was
# 85c762a7.
# Repinned for decision 35, a new entry: the bench Harmony 515 may be written. The digest before it was
# 2aba24a1.
# Repinned for decision 36, a new entry: a Harmony Elite set on the bench, read only. The digest before it was
# 07ef7f39.
# Repinned for decisions 37 to 41, new entries, plan 017: the application's document as plain data, the contracts
# first, numbered versions, the hub and the Elite as bench remotes, and the catalogue a device at a time; and for one
# sentence added to decision 4, saying that decision 39 sets when the path dependency ends. The digest before it was
# b271ef0f.
# Repinned for decision 42, a new entry: no test reads the infrared archive's checkout, tests read a sample of it in
# the lab, and a measurement over the whole archive is not a test. The digest before it was d67bf1ce.
# Repinned for decision 43, a new entry, plan 018: a document has one shape for every remote and the toolkit is
# the same for every model, default maps are derived by rule, and a person's change is never replaced by the
# catalogue. The digest before it was 5504e207.
# Repinned for decision 44, a new entry: an activity is never invalid and no role is required, a change that may
# leave one otherwise than a person wants marks it as needing attention, and an activity can be switched off. The
# digest before it was 12da54b7.
# Repinned for a paragraph added in place under decision 44, and its "not decided here" reworded to say it was
# decided below: no device, no activity, an activity with no device left out of a build and a sync on every model as
# a switched off one is. The digest before it was 7af40829.
# Repinned for decision 45, a new entry, and a sentence added in place under decision 39 that it adjusts: a release
# is the packed packages attached to a GitHub release under the prefix @freeharmony-sdk, two packages are renamed
# before it, no released package depends on the lab, and a local override to the folder next door is for
# development only. The digest before it was 162a5edf.
# Repinned for decision 46, a new entry: favourites belong to the device whose codes tune them, an activity shows
# those of the device it changes channels with, and nothing moves them to another activity. The digest before it was
# eebede5e.
# Repinned for decisions 47 and 48, two new entries: a user's own remote is written through an adoption record the
# application holds, beside the bench list, and every configuration we build carries a record of ours that never
# identifies a unit. The digest before it was 88a6f4aa.
# Repinned for a sentence added in place under decision 47: a Harmony Touch is adopted by a sync that changes
# nothing, the set it hands up being the backup. The digest before it was 38576e77.
# Repinned for a correction in place under decision 47: a unit on the bench list is adopted only to test the door,
# where it said a unit on the list is not adopted. The digest before it was a3e5e745.
# Repinned for a correction in place under decision 47: a Harmony Touch's backup is each of the six documents by
# address and tag with a body only for what it handed up, since a document answered unchanged never crosses the
# cable. The digest before it was 83ff486b.
# Repinned for decision 49, a new entry: what plan 019 left open about the document, the Touch's favourites and one
# dark background colour, an icon by name, a command's own values, a language from the FHSDK's files and the adoption
# record as the record per remote. The digest before it was 99b29e83.
# Repinned for decision 50, a new entry: a setup made with Logitech's software taken over with the person choosing
# each device, a Touch's stored documents read back after the first release, and the archive over the network read at
# its newest release. The digest before it was 5e8748c4.
# Repinned for decision 52, a new entry, and its correction in place under decision 48: our record names the document
# it was built from by an id and a checksum with each device's catalogue entry and each activity's type, and the
# document stays on the person's computer. The digest before it was e1c32501.
# Repinned for decision 53, a new entry: a screen entry states what it shows, a text, an icon or nothing, and what
# stands behind it, a colour circle or nothing, as two separate things. The digest before it was 3659aeb5.
# Repinned for decision 54, a new entry: a device or activity name too wide for its place is cut short with two
# dots rather than refused, the document keeping the whole name. The digest before it was 39b6bfc5.
# Repinned for decision 55, a new entry: a device's states may be stated in the document, whole, where the catalogue
# entry states none or states them otherwise, and a takeover states them so a rebuild sends only on a change where
# Logitech's compile does. The digest before it was 4c4eaf72.
# Repinned for decision 56, a new entry: the Harmony 665 joins the first release and the bench models as a model of
# its own in the family of the 600, 650 and 700, and the bench unit may be written. The digest before it was 2f720b24.
# Repinned for decisions 57 and 58, two new entries, 57 having been added without a repin: a Harmony Touch's backup
# holds everything it stores and its file transfer may be tried for its pictures; and a person's device library is a
# shelf of copies, every code saying where it came from without that limiting anything, with corrections in place under
# decisions 11 and 15, whose gate on sharing by origin it overturns. The digest before them was af5807cf.
# Repinned for an addition and a correction in place under decision 49: favourites stated as an empty list are
# delivered as none and the provider's line up is kept, and a model with no place for an activity's icon builds as if
# none were stated, with a note, where it was refused. The digest before it was 580c0524.
# Repinned for decision 59, a new entry: the bench Harmony 880 may be written to, nothing written and no rail naming
# the unit, the 885s' order before a first write. The digest before it was 955a0c0e.
# Repinned for decision 60, a new entry: a delay changed on the remote's own delay fixing menu wins there, a sync reads
# it back for the application to offer, and each device of a document carries a number that stays with it. The digest
# before it was 42fdb375.
# Repinned for decision 61, a new entry: learning a code is a path of its own behind a switch of its own, with the
# paragraphs it gained as learning reached every unit, why two agreeing presses stay against Logitech's client, and a
# held key repeating the capture's last frame. The digest before it was e80f4e4a.
# Repinned for decision 47 amended: the backup is the adoption's own call and a sync never takes one, and a read
# only call says whether a remote still holds what its record says. The digest before it was a247852e.
# Repinned for decision 62, a new entry: firmware on the Harmony One through its stored copy, other versions through
# safe mode, and a person's own remote through its adoption record. The digest before it was e14dda28.
DECISIONS_DIGEST = "b16a13b0d0ab3a7f92e8b4955ac75755ed950f16e28c4d240f543a13db769f9a"

SECTIONS = 436
DECISIONS = 62


def anchor_problems(findings, decisions):
    """Everything wrong with the anchors, as a list of readable lines (empty when all is well)."""
    problems = []
    lines = findings.split("\n")
    headings = [(i, int(m.group(1))) for i, l in enumerate(lines)
                for m in [re.match(r'## (\d+)\. ', l)] if m]
    if [n for _, n in headings] != list(range(1, SECTIONS + 1)):
        problems.append("headings are not exactly sections 1 to %d in order" % SECTIONS)
    for i, n in headings:
        if i == 0 or lines[i - 1] != '<a id="s%d"></a>' % n:
            problems.append("section %d has no anchor directly above its heading" % n)
    # Exactly one: the anchor lines in the file are one per heading and each names its own heading.
    anchors = re.findall(r'<a id="s(\d+)"></a>', findings)
    if sorted(map(int, anchors)) != list(range(1, SECTIONS + 1)):
        problems.append("section anchors are not each of 1 to %d exactly once" % SECTIONS)
    items = re.findall(r'^(\d+)\. <a id="d(\d+)"></a>\*\*', decisions, re.M)
    if [(int(a), int(b)) for a, b in items] != [(n, n) for n in range(1, DECISIONS + 1)]:
        problems.append("decisions 1 to %d do not each start with their own anchor" % DECISIONS)
    if len(re.findall(r'<a id="d\d+"></a>', decisions)) != DECISIONS:
        problems.append("a decision anchor appears other than once per decision")
    return problems


def link_problems(path, text):
    """Relative links of one archive file that do not resolve.

    The resolver is `tools/reference_guards.py`'s, the one that also checks every other document's
    links (`tests/project/test_reference.py`), so the two link checks cannot come to disagree about what an
    anchor is. Links inside fenced code are examples and are not read.
    """
    return ["%s:%d: %s %s" % (os.path.basename(path), n, target, reason)
            for n, target, reason in reference_guards.broken_links(path, text)]


class ArchiveTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.findings = archive_digest.read(archive_digest.FINDINGS)
        cls.decisions = archive_digest.read(archive_digest.DECISIONS)

    def test_the_archive_text_is_frozen_apart_from_anchors_and_link_targets(self):
        self.assertEqual(archive_digest.digest(self.findings), FINDINGS_DIGEST,
                         "docs/findings.md changed beyond anchors and link targets")
        self.assertEqual(archive_digest.digest(self.decisions), DECISIONS_DIGEST,
                         "docs/decisions.md changed beyond anchors and link targets")

    def test_every_section_has_one_anchor_directly_above_its_heading(self):
        self.assertEqual(anchor_problems(self.findings, self.decisions), [])

    def test_every_relative_link_in_the_archive_resolves(self):
        problems = (link_problems(archive_digest.FINDINGS, self.findings)
                    + link_problems(archive_digest.DECISIONS, self.decisions))
        self.assertEqual(problems, [])


if __name__ == "__main__":
    unittest.main()
