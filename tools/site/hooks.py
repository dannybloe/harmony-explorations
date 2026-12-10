"""MkDocs hooks for the reference website.

The site is built from `reference/` alone (`docs_dir: reference` in `mkdocs.yml`), but the reference
links out of that folder on purpose: to the test that pins a fact,
`packages/usb/test/transport/settings.test.ts`, to the code that decides it, or to another file of the
repository. Every such link is written as a relative path from the page, so it works in an editor and on
GitHub. On the site those paths point at nothing, since only `reference/` is published, so this module
does five things:

1. **It rewrites links that leave `reference/`** before MkDocs validates them. A link to a file in this
   repository goes to that file on GitHub, a folder as `tree` and a file as `blob`, with its anchor. A
   link inside `reference/` is left alone, so MkDocs's own validation still checks it, file and anchor,
   which is the part `--strict` relies on. A link written inside a code span or a code block is text, not
   a link, and is left as it is.
2. **It keeps some of `reference/` off the site**, the pages listed under `extra.off_site` in
   `mkdocs.yml`: the detail of Logitech's software, services, catalogue and data model, which belongs in
   the repository and not in a reference a reader browses. Each is dropped from the build, and every link
   to one goes to the file on GitHub instead, so nothing breaks.
3. **It names a remote's drawing for every page of that remote**, so the theme override in
   `tools/site/overrides/partials/toc.html` can show it above the page's contents in the right hand
   column, at most 380 pixels tall. A page under `remotes/harmony-650/` gets `silhouettes/h650.svg`,
   `harmony-one` and `harmony-touch` take `one.svg` and `touch.svg`, and a model with no drawing, such as
   the Harmony 885, gets none because the file does not exist. The drawing is derived from the folder
   name rather than listed, so a model that gains a drawing shows it without an edit here.
4. **It turns the left hand menu into a switcher on a remote's or an architecture's pages**: a list to
   pick another remote, which lands on the same page of that remote, and below it only the current
   remote's pages. `tools/site/overrides/partials/nav.html` draws it on wide screens; on a phone the
   full menu stays, since it is the only navigation there.
5. **It pins the search worker** that Material's offline plugin would otherwise load unversioned.

**What it reports.** A link this module cannot place is a warning on the `mkdocs` logger, which is what
`--strict` counts, so it fails the strict build exactly like a broken link MkDocs found itself: a link to
a file that does not exist in the repository, and a link that leaves the repository (`../lab`, which the
reference must never name).

Nothing here is specific to a page's content, and it carries no list of files: what is published is
`reference/` less `extra.off_site`, and the navigation is `mkdocs.yml`'s.
"""

from __future__ import annotations

import logging
import posixpath
import re
from pathlib import Path

# Nothing here imports MkDocs: the hooks receive its objects as arguments and only read them. That keeps
# the module importable by `tests/project/test_site.py`, which runs in the ordinary suite, where MkDocs is
# not installed. A hook that ever needs a class of MkDocs's imports it inside the function, not here.

# Under `mkdocs`, so MkDocs's own warning counter sees it and `--strict` fails on it.
log = logging.getLogger("mkdocs.hooks.site")

# Where a link that leaves `reference/` goes. The site is built from `main`, so a link names the file as
# it is there. The repository's address is `repo_url` in `mkdocs.yml`; the branch is set here because
# MkDocs has no setting for it outside `edit_uri`.
BRANCH = "main"

FENCE = re.compile(r"^\s{0,3}(`{3,}|~{3,})")

# An inline link's target, `](target)` or `](target "title")`, and a reference definition,
# `[label]: target`. A footnote definition, `[^note]: ...`, is not a link and is skipped by the `^`.
# Code spans are matched first so a link written inside backticks is left as the text it is.
INLINE = re.compile(
    r"(?P<code>(?P<ticks>`+).*?(?P=ticks))"
    r"|(?P<open>\]\(\s*)(?P<target><[^>]*>|[^)\s]+)(?P<rest>(?:\s+\"[^\"]*\")?\s*\))"
)
DEFINITION = re.compile(r"^(?P<open>\s{0,3}\[(?!\^)[^\]]+\]:\s*)(?P<target>\S+)(?P<rest>.*)$")

# Set in on_config.
_root: Path = Path()
_docs: Path = Path()
_github: str = ""
# Pages of `reference/` kept off the site, relative to docs_dir: a file, or a folder ending in `/`.
_off_site: tuple[str, ...] = ()


def off_site(docs_relative: str) -> bool:
    """Whether a file of `reference/`, named relative to it, is kept off the site."""
    return any(docs_relative == entry or (entry.endswith("/") and docs_relative.startswith(entry))
               for entry in _off_site)


def configure(root: Path, docs: Path, repo_url: str) -> None:
    """Set where the repository and the site's sources are; `on_config` for MkDocs, directly for a test."""
    global _root, _docs, _github
    _root = root.resolve()
    _docs = docs.resolve()
    _github = (repo_url or "").rstrip("/")
    if not _github:
        raise ValueError("mkdocs.yml needs repo_url: links that leave reference/ are rewritten to it")


#: The search worker shim Material's offline plugin loads from a CDN in a build for browsing from disk.
#: The plugin names it without a version, which this repository never allows, so it is pinned here to
#: an exact release at least two weeks old when chosen, the rule in tools/site/requirements.txt.
IFRAME_WORKER = "https://unpkg.com/iframe-worker@1.0.4/shim"


def on_config(config):
    global _off_site
    configure(Path(config.config_file_path).parent, Path(config.docs_dir), config.repo_url)
    _off_site = tuple((config.extra or {}).get("off_site", ()))
    # Hooks run after the theme's plugins, so the offline plugin has already added its unpinned shim.
    polyfills = (config.extra or {}).get("polyfills")
    if polyfills:
        config.extra["polyfills"] = [IFRAME_WORKER if "iframe-worker" in url else url for url in polyfills]
    return config


def on_files(files, config):
    # Removed here rather than excluded in `mkdocs.yml`, so the one list under `extra.off_site` both keeps
    # a page off the site and tells `_rewrite` to send links to it to GitHub.
    for kept_off in [f for f in files if off_site(f.src_uri)]:
        files.remove(kept_off)
    return files


# ---------------------------------------------------------------------------------------------------
# Links that leave reference/.


def _rewrite(target: str, page_uri: str) -> str:
    """The target a link should have on the site, or the target unchanged.

    `page_uri` is the page's place on the site, relative to docs_dir, which is also where in `reference/`
    the link was written, so a relative target is read from there."""
    bracketed = target.startswith("<") and target.endswith(">")
    raw = target[1:-1] if bracketed else target
    if not raw or re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:", raw) or raw.startswith("/"):
        return target  # a URL, mailto:, or an absolute path, none of them this module's business
    path, _, fragment = raw.partition("#")
    if not path:
        return target  # a bare `#anchor` on the same page, which MkDocs validates

    resolved = Path(posixpath.normpath(((_docs / page_uri).parent / path).as_posix()))

    if resolved.is_relative_to(_docs):
        if not off_site(resolved.relative_to(_docs).as_posix()):
            return target  # inside the site: MkDocs validates it, file and anchor
        # Kept off the site, so the page is not built; the file on GitHub is what is left to link to.
        relative = resolved.relative_to(_root).as_posix()
        return f"{_github}/blob/{BRANCH}/{relative}" + (f"#{fragment}" if fragment else "")

    if not resolved.is_relative_to(_root):
        log.warning("%s: a link leaves the repository, %s", page_uri, raw)
        return target

    relative = resolved.relative_to(_root).as_posix()
    if not resolved.exists():
        log.warning("%s: a link names %s, which does not exist in the repository", page_uri, relative)
    # GitHub's address for a folder says `tree` and for a file `blob`.
    kind = "tree" if resolved.is_dir() else "blob"
    return f"{_github}/{kind}/{BRANCH}/{relative}" + (f"#{fragment}" if fragment else "")


def _rewrite_markdown(markdown: str, page_uri: str) -> str:
    """The page's Markdown with every link target passed through `_rewrite`, code left as written."""
    out = []
    fence: str | None = None
    for line in markdown.split("\n"):
        match = FENCE.match(line)
        if match:
            marker = match.group(1)
            if fence is None:
                fence = marker
            elif marker[0] == fence[0] and len(marker) >= len(fence):
                fence = None
            out.append(line)
            continue
        if fence is not None:
            out.append(line)
            continue

        definition = DEFINITION.match(line)
        if definition:
            target = _rewrite(definition.group("target"), page_uri)
            out.append(definition.group("open") + target + definition.group("rest"))
            continue

        def inline(m: re.Match[str]) -> str:
            if m.group("code"):
                return m.group(0)
            return m.group("open") + _rewrite(m.group("target"), page_uri) + m.group("rest")

        out.append(INLINE.sub(inline, line))
    return "\n".join(out)


def on_page_markdown(markdown: str, page, config, files) -> str:
    # Runs before MkDocs converts the page, and so before it validates the links, which is the point:
    # a link this rewrote is checked in its rewritten form.
    return _rewrite_markdown(markdown, page.file.src_uri)

#: A page of one remote: `remotes/<folder>/<page>.md`, the folder named `harmony-<model>`.
REMOTE_PAGE = re.compile(r"^remotes/harmony-([a-z0-9]+)/[^/]+\.md$")


def drawing_for(src_uri: str, docs_dir: str) -> str | None:
    """The site path of the drawing for a remote's page, or None when the page is not a remote's or the
    model has no drawing. `harmony-650` is `h650.svg`, while `harmony-one` and `harmony-touch` keep their
    word, `one.svg` and `touch.svg`, which is how `packages/silhouettes` names its models."""
    match = REMOTE_PAGE.match(src_uri)
    if not match:
        return None
    model = match.group(1)
    name = ("h%s" % model if model.isdigit() else model) + ".svg"
    path = "silhouettes/" + name
    return path if (Path(docs_dir) / path).is_file() else None


#: The sections whose members are all the same kind of thing with the same pages, where the left hand
#: menu becomes a switcher: pick a remote, or an architecture, and see only its pages. The text is what
#: the switcher shows on the section's own landing page, where nothing is picked yet.
SWITCHED = {"remotes/": "Choose a remote", "architectures/": "Choose an architecture"}


def _first_page(section):
    """The first page in a navigation section, its index page when it has one."""
    for child in section.children:
        if child.is_page:
            return child
    return None


def switcher_for(page) -> dict | None:
    """What the left hand switcher shows for a page of one remote or one architecture, or None.

    A page qualifies when it sits in a group section, `Harmony 650`, inside a top section whose pages
    live under one of `SWITCHED`. The switcher lists every group of that top section, each pointing at
    **the page of the same name** in that group, so moving from the 650's `features.md` to the One's
    lands on the One's `features.md`; a group without that page, such as the Touch's architecture which
    has three files, falls back to its first page. Below it come the current group's own pages. On the
    section's own landing page nothing is picked yet: the list opens on a prompt and each member goes to
    its overview.
    """
    prefix = next((p for p in SWITCHED if page.file.src_uri.startswith(p)), None)
    if prefix is None or page.parent is None:
        return None
    if page.file.src_uri == prefix + "README.md":
        # The section's landing page: the same list, nothing picked yet, each member at its overview.
        choices = [{"title": m.title, "url": _first_page(m).url, "current": False}
                   for m in page.parent.children if m.is_section and _first_page(m) is not None]
        return {"label": page.parent.title, "prompt": SWITCHED[prefix], "choices": choices, "pages": []}
    group = page.parent
    top = group.parent
    if top is None:
        return None
    name = posixpath.basename(page.file.src_uri)
    choices = []
    for member in top.children:
        if not member.is_section:
            continue
        same = next((c for c in member.children
                     if c.is_page and posixpath.basename(c.file.src_uri) == name), None)
        target = same or _first_page(member)
        if target is not None:
            choices.append({"title": member.title, "url": target.url, "current": member is group})
    pages = [{"title": "Overview" if c.file.src_uri.endswith("README.md") else c.title,
              "url": c.url, "current": c is page}
             for c in group.children if c.is_page]
    return {"label": top.title, "prompt": None, "choices": choices, "pages": pages}


def on_page_context(context, page, config, nav):
    drawing = drawing_for(page.file.src_uri, config["docs_dir"])
    if drawing:
        context["harmony_drawing"] = drawing
        context["harmony_drawing_alt"] = "The face of the " + (page.parent.title if page.parent else "remote")
    context["harmony_switcher"] = switcher_for(page)
    return context
