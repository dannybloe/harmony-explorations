"""
The website's hook, `tools/site/hooks.py`.

The site itself is checked by `make site`, whose strict build fails on any link it cannot resolve, and
that needs MkDocs, which the ordinary suite does not have. What can be held here without it is the part
of the hook a strict build would not notice going wrong, because a wrong answer from it is still a valid
link, and the reports a strict build depends on:

1. **A link out of `reference/` goes to the file on GitHub**, a folder as `tree`, a file as `blob`, with
   its anchor. A link to `archive/findings.md` is one of these like any other.
2. **A link inside `reference/` is left exactly as written**, so MkDocs validates it, and so is a link
   inside a code span or a code block.
3. **A page kept off the site** by `extra.off_site` is left out of the build, and a link to it goes to
   the file on GitHub, while a page beside it that stays on the site is untouched.
4. **A link into the repository that names a missing file, or one that leaves the repository, is
   reported** on the `mkdocs` logger, where `--strict` counts it.
"""
import importlib.util
import logging
import os
import unittest
from pathlib import Path

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = Path(HERE).parent.parent

# Loaded by path because tools/ is not a package.
_spec = importlib.util.spec_from_file_location("site_hooks", ROOT / "tools" / "site" / "hooks.py")
hooks = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(hooks)

GITHUB = "https://github.com/dannybloe/harmony-explorations"


def configured():
    """The hook pointed at this checkout, as `on_config` would for `mkdocs.yml`."""
    hooks.configure(ROOT, ROOT / "reference", GITHUB)


class OffSite:
    """`extra.off_site` set for the length of a test, and put back after it."""

    def __init__(self, *entries):
        self.entries = entries

    def __enter__(self):
        self.saved = hooks._off_site
        hooks._off_site = self.entries

    def __exit__(self, *_):
        hooks._off_site = self.saved


class Rewrite(unittest.TestCase):
    def setUp(self):
        configured()

    def rewrite(self, target, page="remotes/harmony-650/keys.md"):
        return hooks._rewrite(target, page)

    def test_other_files_go_to_github(self):
        self.assertEqual(self.rewrite("../../../archive/findings.md#s424"),
                         GITHUB + "/blob/main/archive/findings.md#s424")
        self.assertEqual(self.rewrite("../../../packages/usb/src/rails.ts"),
                         GITHUB + "/blob/main/packages/usb/src/rails.ts")
        self.assertEqual(self.rewrite("../../../packages/usb"), GITHUB + "/tree/main/packages/usb")

    def test_links_inside_the_reference_are_untouched(self):
        for target in ("../harmony-600/keys.md", "../../glossary.md#remote", "#a-heading",
                       "https://example.org/x", "mailto:x@example.org"):
            self.assertEqual(self.rewrite(target), target)

    def test_missing_files_and_the_outside_are_reported(self):
        with self.assertLogs("mkdocs.hooks.site", logging.WARNING):
            self.rewrite("../../../packages/no-such-file.ts")
        with self.assertLogs("mkdocs.hooks.site", logging.WARNING):
            self.rewrite("../../../../lab/units")

    def test_pages_kept_off_the_site_go_to_github(self):
        """The detail of Logitech's side stays in the repository, and a link to it opens the file on
        GitHub rather than breaking. A page that stays on the site beside it is untouched, so this cannot
        pass by sending everything away."""
        with OffSite("logitech/service.md", "logitech/data-model/"):
            self.assertEqual(self.rewrite("../../logitech/service.md#accounts"),
                             GITHUB + "/blob/main/reference/logitech/service.md#accounts")
            self.assertEqual(self.rewrite("../../logitech/data-model/model.md"),
                             GITHUB + "/blob/main/reference/logitech/data-model/model.md")
            self.assertEqual(self.rewrite("../../logitech/product-line.md"), "../../logitech/product-line.md")

    def test_markdown_rewrite_leaves_code_alone(self):
        text = ("See [s](../archive/findings.md#s3) and `[s](../archive/findings.md#s3)`.\n"
                "```\n[s](../archive/findings.md#s3)\n```\n"
                "[ref]: ../archive/decisions.md#d1\n"
                "[^s3]: Read in the firmware. [Section 3](../archive/findings.md#s3)\n")
        out = hooks._rewrite_markdown(text, "glossary.md").split("\n")
        self.assertEqual(out[0], "See [s](" + GITHUB + "/blob/main/archive/findings.md#s3) and "
                                 "`[s](../archive/findings.md#s3)`.")
        self.assertEqual(out[2], "[s](../archive/findings.md#s3)")
        self.assertEqual(out[4], "[ref]: " + GITHUB + "/blob/main/archive/decisions.md#d1")
        self.assertEqual(out[5], "[^s3]: Read in the firmware. [Section 3](" + GITHUB
                         + "/blob/main/archive/findings.md#s3)")


class Files(unittest.TestCase):
    def test_pages_kept_off_the_site_leave_the_build(self):
        """`on_files` removes exactly the listed pages, a folder entry taking everything under it."""

        class File:
            def __init__(self, src_uri):
                self.src_uri = src_uri

        files = [File(uri) for uri in ("logitech/service.md", "logitech/data-model/model.md",
                                       "logitech/product-line.md", "glossary.md")]
        with OffSite("logitech/service.md", "logitech/data-model/"):
            kept = hooks.on_files(files, None)
        self.assertEqual([f.src_uri for f in kept], ["logitech/product-line.md", "glossary.md"])


if __name__ == "__main__":
    unittest.main()
