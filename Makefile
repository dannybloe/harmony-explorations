# Development tasks. Nothing here needs anything beyond a Python 3 install.
#
# Tests that need firmware images look for HARMONY_LAB and skip cleanly without it,
# because the binaries are not in this repository. See docs/checksums.md. A firmware file or
# image archive.org holds is read from the folder FIRMWARE_PATH names, else from the cache
# `make firmware` fills outside the tracked tree, and its test skips when neither holds it.
#
#   export HARMONY_LAB=/path/to/lab
#
# A `lab` directory alongside the repository is picked up automatically, so in the usual
# checkout no environment variable is needed.

PYTHON  ?= python3
# Run independent targets concurrently, which is what makes `make all` bearable. Measured on 23
# August 2026, on this machine, with everything passing at both settings:
#
#   serial   about 5:50   (350s of CPU work at one core)
#   -j4            1:44
#   -j8            1:45
#
# So -j4 is not a guess and -j8 buys nothing: the floor is the Python suite itself, 105s and single
# threaded, and `all` runs it three times over (test, test-nolab, test-partial) plus the TypeScript
# suite. -j4 reaches that floor, so the only way lower is splitting the suite, which is not worth a
# dependency. Raise it with `make -j8 all` if the mix ever changes; the variable is overridable.
#
# **Two things to know when it fails.** This is Apple's GNU Make 3.81, which has no `--output-sync`,
# so concurrent targets interleave their output and a failure is hard to read: make still names the
# target in `*** [target] Error`, so re-run that one alone. And the one hazard here is `lint`, whose
# `compileall` writes the same `.pyc` files the three suites are importing. Two clean runs is evidence
# and not proof, so a weird import error under -j is worth trying serially before believing it.
MAKEFLAGS += -j4

PNPM    ?= pnpm
SRC     := src
TESTS   := tests
GHIDRA  ?= /opt/homebrew/Cellar/ghidra/12.1.2/libexec
JAVA_21 ?= /opt/homebrew/opt/openjdk@21

export PYTHONPATH := $(SRC):$(TESTS)

.PHONY: help firmware device-catalog inputs site site-offline test test-project test-rails test-archive test-nolab test-partial test-verbose lint pyright prose corpus lab-check lab-progress ghidra ts ts-test ts-test-all ts-typecheck audit hooks golden golden-write bench probe remotes watch-keys watch-columns coverage emit reading growth text render page activities devices alphabets oxanium-alphabet silhouettes key-reader remote-reference remote-reference-write api-reference api-reference-write sdk-diagrams sdk-diagrams-write all full release-pack release-check clean protocols segmentlengths prontocheck composecensus infrared-census takeover-census catalogue catalogue-raw archive-sample archive-measure emitcheck myharmony-model model-pdf model-diagram model-activity model-cluster matrix matrix-page matrix-check

BENCH_PORT ?= 8731
MATRIX_PORT ?= 8770

help:
	@echo "test         run the Python test suite (needs a lab directory for image-backed tests)"
	@echo "test-verbose same, one line per test"
	@echo "lint         byte-compile everything, catching syntax errors"
	@echo "pyright      the Python type checks, at the level pyrightconfig.json argues for"
	@echo "prose        check documents for em-dashes and en-dashes"
	@echo "corpus      inventory the dumps in the lab directory"
	@echo "ghidra       build or refresh the Ghidra project (needs a lab directory)"
	@echo "firmware     fetch the firmware files and images the tests read from archive.org into the cache, checksum checked; FIRMWARE_PATH names a folder instead"
	@echo "device-catalog  fetch the sample of the infrared catalogue the tests read from GitHub into the cache, checksum checked; DEVICE_CATALOG_PATH names a checkout instead"
	@echo "inputs       what all and full do first: use what FIRMWARE_PATH and DEVICE_CATALOG_PATH name, else fetch what the caches lack, else stop with an error"
	@echo "ts           typecheck and test the TypeScript packages"
	@echo "audit        check the npm dependency tree for known vulnerabilities"
	@echo "hooks        install the pre-commit hook (per clone, so run it once after cloning)"
	@echo "golden       compare the golden vectors; golden-write regenerates them"
	@echo "remotes      list attached remotes, enumeration only, opens nothing"
	@echo "bench        start the bench instrument on 127.0.0.1:$(BENCH_PORT)"
	@echo "matrix       the release matrix page on 127.0.0.1:$(MATRIX_PORT), where its boxes and releases can be changed"
	@echo "matrix-page  write matrix/index.html, the release matrix read only, to open from disk with no server"
	@echo "matrix-check what the SDK does with each setup line of the matrix, per model, against the matrix; slow"
	@echo "probe        structural report about an attached remote, publishable; PROBE_ARGS=--file X"
	@echo "watch-keys   poll the keypad scanner's RAM on an attached remote, read only"
	@echo "watch-columns report the matrix column of every key pressed, read only"
	@echo "coverage     byte accounting per sample; COVERAGE_ARGS=--detail for owners and gaps"
	@echo "emit         how much of each sample the emitter can put back; EMIT_ARGS=--detail"
	@echo "growth       what a length change would move, per sample; GROWTH_ARGS=--detail"
	@echo "reading      the step 6 depth number; READING_ARGS=--detail for one line a sample"
	@echo "text         how much on screen text reads back as characters; TEXT_ARGS=--detail"
	@echo "render       draw a config's screens as PNG; RENDER_ARGS=--config X --page N"
	@echo "silhouettes  regenerate the remote face drawings; SILHOUETTE_ARGS=--preview"
	@echo "key-reader   rebuild the browser page that reads a remote's keys, reference/key-reader/"
	@echo "remote-reference  check the generated blocks of reference/remotes and reference/architectures"
	@echo "remote-reference-write  rewrite those blocks from the code"
	@echo "api-reference  check the website's SDK pages, reference/sdk/, against the packages' sources and examples"
	@echo "api-reference-write  regenerate the API pages and the example and shape blocks of the SDK pages"
	@echo "sdk-diagrams  check the SDK overview's drawings, reference/sdk/diagrams/, against the sources; -write redraws (needs dot)"
	@echo "site         build the reference website into site/, strict; SITE_STRICT=false builds past a warning"
	@echo "site-offline the same website for browsing from disk: open site/index.html, no server needed"
	@echo "page         drive the bench page in Chrome, which is what checks the page itself"
	@echo "activities   which activity each key starts, and which label is its name"
	@echo "catalogue    what Logitech's device catalogue says about our own configs' devices"
	@echo "catalogue-raw  update the infrared archive and its raw capture, and derive what the archive drops"
	@echo "archive-sample  check the cached sample of the infrared archive, which the tests read, against its list"
	@echo "archive-measure  run the measurements over the whole infrared archive, which the tests do not"
	@echo "prontocheck  our waveforms against the archive's renderings of two million commands"
	@echo "composecensus  which archive commands the catalogue composer writes, and why it refuses the rest"
	@echo "infrared-census  the lab's infrared records counted: how each reads, comes back written again, and what it holds"
	@echo "takeover-census  every Logitech compile the lab holds taken over, built and held beside the original by behaviour"
	@echo "devices      which devices a config drives, and what each one is called"
	@echo "alphabets    regenerate the glyph shape table; ALPHABETS_ARGS=--write"
	@echo "oxanium-alphabet  check our letters' alphabet against the font; OXANIUM_ALPHABET_ARGS=--write"
	@echo "test-nolab   the suite against a nonexistent lab: it must skip, not assert"
	@echo "test-partial the suite against a lab holding one sample: no test may pass partially"
	@echo "test-project the repository's own rules alone: documents, links, the toolchain"
	@echo "release-pack  compile the shipped packages and pack them into release/tarballs; RELEASE_ARGS=--dry-run lists without packing. Publishes nothing"
	@echo "release-check  install those tarballs offline into a throwaway project and load every subpath they export"
	@echo "test-archive the archived tests of one off bench builders, packages/remote/test-archive; in neither all nor full"
	@echo "test-rails   the fourteen Python files that hold the write rails' numbers and build lists in packages/ to the firmware and to Logitech's client"
	@echo "all          the everyday run: the checks, the repository's rules and the TypeScript tests"
	@echo "full         all, and the Python suite with its two lab checks: after the research tooling or the lab changes, and before a release"

test:
	@$(PYTHON) -m unittest discover -s $(TESTS)
	@if [ -z "$$HARMONY_LAB" ] && [ ! -d ../lab ]; then \
	  echo; echo "note: no lab directory found, so image-backed tests were skipped."; \
	  echo "      set HARMONY_LAB, or put one alongside the repository."; fi

# The repository's own rules alone: what a document, a link, a generated file and the toolchain must hold.
# This is the part of the Python suite the everyday run keeps, since it is what a change to the libraries
# or to a document can break. `-t` keeps the tests' own imports resolving as the whole suite's do.
test-project:
	@$(PYTHON) -m unittest discover -s $(TESTS)/project -t $(TESTS)

# The Python tests that read a TypeScript source of the SDK and hold a number or a list in it that decides what is
# written to a remote to the firmware or to Logitech's client: the write rails, the command protocol, the write
# commands and the paths never opened on a file based remote in `packages/usb`; the firmware builds whose cache
# drop, restart, status byte and inputs sent every time are read, in `packages/remote/src/writeconfig.ts` and
# `packages/config/src/compose/inputs.ts`; the builds the codec writes our record for, in
# `packages/config/src/families`; and the action queue size the codec's queue rail counts against. They are the
# only tie between those numbers and their source, so they stay in the everyday run although the rest of the
# Python suite left it. One discovery per file keeps the tests' own imports resolving.
RAILS_TESTS = test_harmony_525_flash.py test_harmony_525_region.py test_arch14_write_target.py \
              test_host_client.py test_concordance_notes.py test_findings.py test_client_templates.py \
              test_usb_firmware.py test_harmony_touch_api_names.py test_harmony_700_status_byte.py \
              test_harmony_700_cache_drop.py test_base_slot_0_unread.py test_transition_walker.py \
              test_status_screens.py
test-rails:
	@for one in $(RAILS_TESTS); do $(PYTHON) -m unittest discover -s $(TESTS) -p $$one || exit 1; done

test-verbose:
	@$(PYTHON) -m unittest discover -s $(TESTS) -v

# A fresh clone with no lab must skip cleanly, and this is what makes that enforced instead of
# asserted. CLAUDE.md has claimed it was enforced since 8 August 2026 and nothing ran it: one test
# slipped through and trelowney found it on 10 August 2026 by doing exactly this. The shape it
# catches is a corpus wide assertion after a `subTest` loop, because a skip inside `subTest` skips
# that sample and lets the loop finish, so the aggregate then runs against zero.
#
# `NO_COLOR=1` on the diagnostic line is load bearing, not cosmetic. Python 3.14's unittest colours
# its summary even through a pipe and puts the reset sequence between `FAIL` and `: test`, so a grep
# for `FAIL: test` matches nothing and the failure list comes back empty while the target correctly
# exits 1. That has now cost time twice in one day, once here and once at a shell prompt.
#
# No firmware folder and the cache pointed nowhere as well, so this is a fresh clone whatever `make firmware` or
# the shell left here; the same for the infrared catalogue and `make device-catalog`.
NO_FIRMWARE := FIRMWARE_PATH= FIRMWARE_CACHE_PATH=$(CURDIR)/.nofirmware-does-not-exist \
  DEVICE_CATALOG_PATH= DEVICE_CATALOG_CACHE_PATH=$(CURDIR)/.nocatalogue-does-not-exist
test-nolab:
	@HARMONY_LAB=$(CURDIR)/.nolab-does-not-exist $(NO_FIRMWARE) \
	  $(PYTHON) -m unittest discover -s $(TESTS) \
	  > /dev/null 2>&1 && echo "skips cleanly with no lab" || \
	  { echo "FAILED with no lab: something asserts rather than skipping"; \
	    NO_COLOR=1 HARMONY_LAB=$(CURDIR)/.nolab-does-not-exist $(NO_FIRMWARE) \
	      $(PYTHON) -m unittest discover -s $(TESTS) 2>&1 | grep -E '^(FAIL|ERROR): test' ; exit 1; }
	@HARMONY_LAB=$(CURDIR)/.nolab-does-not-exist $(NO_FIRMWARE) $(PNPM) test \
	  > /dev/null 2>&1 && echo "TypeScript skips cleanly with no lab" || \
	  { echo "FAILED with no lab on the TypeScript side: run it yourself to see which"; exit 1; }

# The case between a full lab and no lab, which neither `test` nor `test-nolab` can see. A skip
# inside `subTest` skips that sample and lets the loop finish, so a test with half its samples
# present asserts over half of them and still reports a pass, with its title unchanged. There is no
# failure for `test-nolab` to find, because passing is the bug. Measured on 13 August 2026: 43 tests
# behaved this way against a lab holding one sample. The firmware folders are switched off as for
# test-nolab, so the one sample is all there is.
test-partial:
	@$(NO_FIRMWARE) $(PYTHON) bin/check-partial-lab.py

# `bin` is here because it was not, until 13 August 2026: `check-publishable.py` runs in the
# pre-commit hook and was byte compiled by nothing, which is the same shape as the tsconfig bug
# `tests/project/test_toolchain.py` exists for, one language across. `pyrightconfig.json` already included it.
lint:
	@$(PYTHON) -m compileall -q $(SRC) $(TESTS) tools bin && echo "compiles clean"

# The Python half of what `ts-typecheck` does for the TypeScript half, at the level
# `pyrightconfig.json` argues for: type checking off, and the rules that catch what a compiler
# catches on individually. It is the same tool the editor's language server runs, so a finding in one
# is a finding in the other, and it exists as a target because a check only an editor performs is a
# check a script never fails.
#
# The workspace's own copy first, because pyright's version decides which diagnostics exist: an
# upgrade can turn this from zero errors to a dozen with no line of code changed, so the number is
# only meaningful against a pinned one. `PATH` second, for anyone who has it globally and no
# `pnpm install`. Neither is a skip and not a failure, since this repository's floor is a Python 3
# install and nothing else.
PYRIGHT ?= $(if $(wildcard node_modules/.bin/pyright),node_modules/.bin/pyright,$(shell command -v pyright 2>/dev/null))

pyright:
	@if [ -z "$(PYRIGHT)" ]; then \
	  echo "no pyright installed, so the Python type checks were skipped"; \
	else \
	  $(PYRIGHT) --outputjson | $(PYTHON) -c "import json,sys; s=json.load(sys.stdin)['summary']; \
	    print('pyright:', s['errorCount'], 'error(s) in', s['filesAnalyzed'], 'files'); \
	    sys.exit(1 if s['errorCount'] else 0)"; \
	fi

# Published documents must not contain em-dashes or en-dashes. The check is written with
# escapes so this Makefile does not itself contain the characters it looks for.
# House convention: no em-dashes and no en-dashes in anything published here. `node_modules` is excluded
# because it holds other people's documents, and until playwright arrived nothing in there had one.
prose:
	@fail=0; for f in $$(find . -name '*.md' -not -path './.git/*' -not -path './node_modules/*' -not -path './.claude/worktrees/*'); do \
	  n=$$($(PYTHON) -c "import sys;d=open(sys.argv[1]).read();print(sum(d.count(c) for c in '—–'))" $$f); \
	  if [ "$$n" != "0" ]; then echo "$$f: $$n"; fail=1; fi; done; \
	  if [ $$fail = 0 ]; then echo "prose clean"; else exit 1; fi

corpus:
	@$(PYTHON) tools/corpus.py

# What the lab register already says about a path. Run it on the directory you are about to open,
# before the first file in it is read: section 209 is the sixth time a session derived something the
# lab had already written down, and it is the first time the check is one command rather than a grep
# through a 58 row table. `make lab-check PATH=software/classic/src/hidcommands`
lab-check:
	@$(PYTHON) tools/lab_register.py $(PATH_ARG)

# Where the excavation stands, per want list tag, recomputed from the register. The plan document
# names this rather than carrying the counts, because a number in prose with nothing recomputing it
# is what put 58 in CLAUDE.md where the register holds 44.
lab-progress:
	@$(PYTHON) tools/lab_register.py --progress

# The firmware files and images archive.org holds, for a run that is given no FIRMWARE_PATH: each file fetched into
# node_modules/.cache/freeharmony-sdk/firmware (or FIRMWARE_CACHE_PATH), refused unless its SHA-256 is the
# one packages/lab/firmware-archive.json records, and the images cut out of it and checked the same way.
# The only step that reaches the network for the tests; a test itself never does. FIRMWARE_ARGS=--file <name>
# fetches one.
firmware:
	@node packages/lab/bin/fetch-firmware.ts $(FIRMWARE_ARGS)

# The sample of the infrared catalogue the tests read, for a run that is given no DEVICE_CATALOG_PATH: every file
# packages/lab/ir-archive-sample.sha256 lists, fetched from the release's tag on GitHub into
# node_modules/.cache/freeharmony-sdk/device-catalog (or DEVICE_CATALOG_CACHE_PATH), refused unless its SHA-256 is
# the listed one. DEVICE_CATALOG_ARGS=--cache <folder> fills another folder.
device-catalog:
	@node packages/lab/bin/fetch-device-catalog.ts $(DEVICE_CATALOG_ARGS)

# What a whole run needs from outside, made present before `all` and `full` start a test: the folder FIRMWARE_PATH
# names, else the cache, filled from archive.org first where it lacks anything the record names; and the checkout
# DEVICE_CATALOG_PATH names, else the catalogue's sample in its cache, filled from GitHub first where it is not
# whole. Only a fetch that fails stops the run, with an error naming the variable. test-nolab and test-partial never
# run it: a fresh clone with nothing fetched is what they measure.
inputs:
	@node packages/lab/bin/ensure-inputs.ts

ghidra:
	@JAVA_HOME=$(JAVA_21) GHIDRA_HOME=$(GHIDRA) ./bin/setup-ghidra.sh

# The TypeScript side. The test runner is Node's own, so the whole dependency tree is the
# compiler plus its type definitions: nothing else is installed and nothing else can go stale.
# Node's type stripping runs the sources directly, so `ts-test` does not need `ts-typecheck`
# first; they check different things and both are wanted.
ts: ts-typecheck ts-test-all

ts-typecheck:
	@$(PNPM) run typecheck && echo "typechecks clean"

# The everyday tier. The root `test` script runs packages/lab/src/ceiling.ts beside the spec reporter, which fails
# the run naming each test of this tier that took longer than its ceiling; in the slow tier it measures nothing.
ts-test:
	@$(PNPM) test

# The slow tier too: the 30 tests that compose the whole corpus again and compare it with Logitech's,
# measured on 8 November 2026 at half of all the time the tests took, and the censuses over a family's
# whole list of compiles. `slow()` in packages/lab skips them unless HARMONY_SLOW_TESTS=1, and the same
# switch makes `sampled()` walk every compile of a family where a step walks two. Run before a push, and
# by `make all`; a step runs `make ts-test`.
ts-test-all:
	@HARMONY_SLOW_TESTS=1 $(PNPM) test

# The archive: tests of one off set builders for Harmony Touch bench experiments that are done. They are kept
# and typechecked (the corpus project includes the folder) and are in neither `all` nor `full`, because no
# application leans on what they test. Run on demand; see packages/remote/test-archive/README.md.
test-archive:
	@HARMONY_SLOW_TESTS=1 node --test 'packages/remote/test-archive/**/*.test.ts'

audit:
	@$(PNPM) audit

# Golden vectors: what the Python parser says about each sample, for the TypeScript port to
# match. They live in the lab directory, because a vector maps somebody's actual configuration.
golden:
	@$(PYTHON) tools/golden.py

golden-write:
	@$(PYTHON) tools/golden.py --write

# Asking the operating system what is attached. Opens nothing, so it is safe to run at any time
# and is the right first move when a remote is plugged in.
remotes:
	@node packages/usb/bin/list-remotes.ts

# The contribution probe: a publishable structural report about an attached remote. Opens the
# device, so it is deliberate, unlike `remotes`. Pass a file instead to run it without hardware.
probe:
	@node packages/probe/bin/probe.ts $(PROBE_ARGS)

# Byte accounting: what fraction of each config the codec can attribute to a structure. The
# progress measure for M2, since an emitter can only rebuild what a reader can attribute.
coverage:
	@node packages/config/bin/coverage.ts $(COVERAGE_ARGS)

emit:
	@node packages/config/bin/emit.ts $(EMIT_ARGS)

growth:
	@node packages/config/bin/growth.ts $(GROWTH_ARGS)

reading:
	@node packages/config/bin/reading.ts $(READING_ARGS)

text:
	@node packages/config/bin/text.ts $(TEXT_ARGS)

# Ask Logitech's own analyser what a code in the corpus is and compare it with what we read. Not part
# of `all` and never will be: it needs a network and somebody's credentials, and the whole point of it
# is a second opinion from outside this repository. Read only in both directions, and it refuses to
# start without the two environment variables rather than reporting a page of access denials.
analyze:
	@node packages/config/bin/analyze.ts $(ANALYZE_ARGS)

# What rhythm each protocol family uses, measured off the corpus against the family names Logitech's own
# analyser gave it, and the generated table that lets a code stated as a name and a number be emitted.
# Needs a lab because it reads the analyser reports, needs no network. PROTOCOLS_ARGS=--detail, or
# --write to regenerate packages/config/src/infrared/protocols.ts.
# The recovered MyHarmony model, drawn. Both outputs are generated from
# reference/logitech/data-model/model.json and never hand edited, so `myharmony-model` checks they still agree
# and MYHARMONY_ARGS=--write regenerates them. No lab and no network: the model is in the repository.
myharmony-model:
	@$(PYTHON) tools/myharmony_model.py $(MYHARMONY_ARGS)

# The same document as a PDF, for reading in something other than a terminal. Draws its own entity
# diagram, since neither pandoc nor a Mermaid renderer is installed here and adding one would be a
# dependency decision. Graphviz lays the diagram out and Chrome sets the document; both are system
# tools rather than npm dependencies. The PDF is a build product and is not committed, being fully
# derived from two files that are.
model-pdf:
	@$(PYTHON) tools/model_pdf.py $(MODEL_PDF_ARGS)

# The entity diagram on its own, beside the .mmd it mirrors. This is the one to open when the
# question is what the model looks like rather than what it says. Needs `dot`, `brew install
# graphviz`; graphviz writes the PDF itself and sizes the sheet to the graph, so nothing is paged.
model-diagram:
	@$(PYTHON) tools/model_pdf.py --diagram $(MODEL_PDF_ARGS)

# The second drawing: what an activity does. The core diagram names `AbstractActivityAction` and
# `AbstractActivityRole` in the `Activity` box and cannot draw them, because neither is a core
# entity; that hole is what prompted the completeness pass of 30 August 2026.
# CLUSTER names a row of `CLUSTERS` in the tool: core, activity, buttons, catalogue.
model-activity:
	@$(PYTHON) tools/model_pdf.py --cluster activity $(MODEL_PDF_ARGS)

model-cluster:
	@$(PYTHON) tools/model_pdf.py --cluster $(CLUSTER) $(MODEL_PDF_ARGS)

protocols:
	@node packages/config/bin/protocols.ts $(PROTOCOLS_ARGS)

# Every family's segment lengths as Logitech's definitions state them, which is what a held power press
# is counted against, section 308. Reads the public archive checkout only, no lab and no network, so the
# same archive always gives the same file. SEGMENTLENGTHS_ARGS=--write regenerates
# packages/config/src/infrared/segmentlengths.ts.
segmentlengths:
	@node packages/config/bin/segmentlengths.ts $(SEGMENTLENGTHS_ARGS)

# The strongest check our infrared encoder gets, section 230: build the waveform for every command in
# Logitech's own catalogue and compare it against the one the archive's renderer produced, both sections. Two
# million commands in about forty seconds, no network and no lab, and it needs the public archive
# checkout. Not in `make all`, since a fresh clone has no archive and the number is a research one
# rather than a regression: PRONTOCHECK_ARGS=--codesets 400 for a sample, --only '<family>' --detail
# for one family's disagreements in full.
prontocheck:
	@node packages/config/bin/prontocheck.ts $(PRONTOCHECK_ARGS)

# Which of the archive's two million commands the catalogue composer writes and why it refuses the rest.
# The aim is that it refuses nothing, since every refused command is one a device added from the
# catalogue cannot send, R10; it still refuses some today. A command is judged
# per device since section 348, because a family stating no repeat count composes at the device's own.
# Needs the archive checkout, no lab and no network; about forty seconds, so not in `make all`.
composecensus:
	@node packages/config/bin/composecensus.ts

# The infrared records of every configuration the lab's image table holds, counted: how each reads, whether it comes
# back whole written again, and what it holds beyond one run. The one source of the lab wide totals the documents
# quote, each with its moment, since the lab gains images. Needs the lab, no network, not in `make all`.
infrared-census:
	@node packages/config/bin/infraredcensus.ts $(INFRARED_CENSUS_ARGS)

# Every configuration Logitech's software built that the lab holds, on the release's models built from a document,
# taken over, built and held beside the original by behaviour, decision 51: what each activity's start switches, what
# each key, step and screen entry sends, and each device's keys and screen in device mode. Counts by class what does
# not build and every difference. Needs the lab, and the archive checkout for the run with catalogue devices chosen;
# no network, a build per configuration, so not in `make all`. TAKEOVER_CENSUS_ARGS=--model 'Harmony 650' --limit 2.
takeover-census:
	@node packages/config/bin/takeovercensus.ts $(TAKEOVER_CENSUS_ARGS)

# What Logitech's device catalogue says about the devices our own configurations drive, section 229:
# identify every corpus device group from the numbers it sends, then name every button send out of that
# device's own codeset. Also compares the archive's command names against the keys the drawings in
# `packages/silhouettes` name for the calibration configurations, which name keys rather than commands, so the output there is a taxonomy of differences. Needs the
# archive checkout and the lab, no network. Not in `make all`: it is a thirty second full pass over
# 54118 files, and the claims it produced are pinned by `packages/config/test/catalogue/catalogue.test.ts`.
catalogue:
	@node packages/config/bin/catalogue.ts $(CATALOGUE_ARGS)

# Keep the infrared archive and its raw capture current and derive what the archive drops: pull the
# archive checkout DEVICE_CATALOG_PATH names, fetch a newer raw release from GitHub when its SHA256SUMS differ from
# the ones held in the checkout's `raw/` folder, and in one pass over the 5.5 GB capture write a seekable copy, an
# index of every device and the side file of fields the archive drops into `raw/derived/`. The derivation
# runs only when those files are absent or stale. Needs the network and the checkout; not in
# `make all`. CATALOGUE_RAW_ARGS=--force rebuilds, --no-pull leaves the checkout alone, --offline both.
catalogue-raw:
	@node packages/config/bin/catalogue-raw.ts $(CATALOGUE_RAW_ARGS)

# The tests read a sample of the infrared archive, the few hundred files they need, held to the list of paths
# and checksums in `packages/lab/ir-archive-sample.sha256` and kept in a cache `make device-catalog` fills.
# This checks the cached copy against that list. ARCHIVE_SAMPLE_ARGS=--take copies what the list names out of
# the checkout DEVICE_CATALOG_PATH names, a new line in the list included, and refuses a checkout at another
# release than the list was pinned at; `--take --repin` moves the whole sample to the checkout's release, after
# which the tests that hold its contents are run again. The checkout only to take; no network.
archive-sample:
	@node packages/config/bin/archive-sample.ts $(ARCHIVE_SAMPLE_ARGS)

# The measurements over the whole archive: how many of its codes a table reproduces, how many commands
# name no definition, the raw capture against every device. They are statements about one release of the
# archive, so each is bound to the release it was taken at and skipped at any other, and they stand in
# `*.measure.ts` files beside the tests, which the suite's pattern does not match. Run on request, the
# slow ones included; needs the archive checkout DEVICE_CATALOG_PATH names, minutes of a full pass, never in
# `make all`.
archive-measure:
	@HARMONY_SLOW_TESTS=1 node --test 'packages/*/test/**/*.measure.ts'

# Build a code from a protocol name and a number out of Logitech's catalogue and ask their own analyser to
# read it back, which is the closed loop the infrared side of this project wanted: `analyze` sends a
# rhythm the corpus holds and takes their reading, this manufactures one and checks it. Needs a network and
# somebody's credentials, so never part of `all`. Read only in both directions.
emitcheck:
	@node packages/config/bin/emitcheck.ts $(EMITCHECK_ARGS)

# Drive the bench page in a real browser. Not part of `all`, and not part of `ts`, for the same reason
# the hardware tests are gated: it launches Chrome, and a suite that is slow stops being run. It skips
# cleanly where there is no Chrome, since no browser is downloaded on purpose.
page:
	@HARMONY_PAGE_TESTS=1 node --test --experimental-strip-types packages/bench/test/instrument/page.test.ts

# Draw a config's screens as PNG files, into the private lab rather than into the repository, because a
# rendered screen is a picture of somebody's own equipment. Not part of `all`: it writes files.
# The remote face drawings. `reference/silhouettes/*.svg` is generated output, so this is what changes
# them; editing the SVG by hand fails the suite. SILHOUETTE_ARGS=--preview also writes an overlay page
# into the lab, the drawing over the photograph it was measured from, which is the check that decides
# whether a drawing is right. Every test in the package can pass on a key in the wrong place.
silhouettes:
	@node packages/silhouettes/bin/generate.ts $(SILHOUETTE_ARGS)

# A release made on this machine, publishing nothing: the shipped packages compiled to JavaScript with declarations,
# each staged as the folder its tarball is made from and packed into release/tarballs, which git ignores. It prints
# every tarball with its size and SHA-256 and the files it holds, so what would leave the machine can be read first.
# RELEASE_ARGS=--dry-run prints the same lists and packs nothing. How a version is published is not decided here.
release-pack:
	@node packages/lab/bin/release-pack.ts $(RELEASE_ARGS)

# Installs the tarballs of `release-pack` offline into a project under the temporary folder, with the overrides a
# consumer writes, loads every subpath they export under plain Node and type checks an import of each, and refuses a
# file in a tarball that is a test, a fixture, a script, a map or anything under var. It makes the tarballs first, so
# it never checks the ones of an earlier run. RELEASE_CHECK_ARGS=--keep leaves the project in place.
release-check: release-pack
	@node packages/lab/bin/release-check.ts $(RELEASE_CHECK_ARGS)

# The key reader, a browser page that reads which key is pressed on a Harmony through WebHID, read only.
# `reference/key-reader/` is generated output, built from packages/keyreader and three modules of
# packages/usb, so this is what changes it; a hand edit or a source changed without this fails
# packages/keyreader/test/build.test.ts. To try it against a remote, serve the folder on this machine,
# `python3 -m http.server 8765 --bind 127.0.0.1 --directory reference`, and open
# http://127.0.0.1:8765/key-reader/ in Chrome or Edge: WebHID needs a secure page, and localhost is one.
key-reader:
	@node packages/keyreader/bin/build.ts

# The per remote reference, reference/remotes/ and reference/architectures/. Hand written documents
# with generated blocks inside markers, filled from models.ts, the drawings, the screen sizes and the
# write rails; `remote-reference` checks them and fails naming each block that differs, the write
# target rewrites them. Not `remotes`, which already lists the remotes attached to this machine. The
# check also runs in `make ts`, packages/silhouettes/test/remotes.test.ts.
remote-reference:
	@node packages/silhouettes/bin/remotes.ts

remote-reference-write:
	@node packages/silhouettes/bin/remotes.ts --write

# The SDK's section of the website, `reference/sdk/`: a page per public entry of the five packages, generated from
# their sources with the installed TypeScript compiler, each name's signature or shape and its doc comment as the
# source writes it; and in the guide and the documents page, written by hand, the example programs as their files
# and the documents' shapes as their types. The check fails naming each page that differs, and runs in `make ts` too,
# packages/lab/test/api-reference.test.ts, in the pre-commit hook, and in the site's workflow before a deploy.
# No lab, no network, no remote.
api-reference:
	@node packages/lab/bin/api-reference.ts

api-reference-write:
	@node packages/lab/bin/api-reference.ts --write

# The four drawings of the SDK's overview page, `reference/sdk/diagrams/`: what each says is read off the packages'
# sources and graphviz lays it out, the `draw-a-diagram` skill. Each is a DOT source this writes and the SVG `dot`
# draws from it. The check holds the DOT source to the sources and the SVG to its DOT source by the digest it records,
# since graphviz does not promise the same SVG across versions, and runs in `make ts` too,
# packages/lab/test/sdk-diagrams.test.ts. Writing needs `dot`, `brew install graphviz`, and draws again only the SVG
# whose source changed. It also fills each image's text on reference/sdk/overview.md from the same data.
# No lab, no network, no remote.
sdk-diagrams:
	@node packages/lab/bin/sdk-diagrams.ts

sdk-diagrams-write:
	@node packages/lab/bin/sdk-diagrams.ts --write

# The reference website: MkDocs with the Material theme builds `reference/` into `site/`, which is ignored
# and never committed; `mkdocs.yml` and `tools/site/hooks.py` say what is built and how the links that
# leave `reference/` are handled.
#
# **Strict unless told otherwise.** `make site` fails on any broken link, broken anchor, page left out of
# the navigation or page the navigation names that is missing. For a page still being worked
# on, `make site SITE_STRICT=false` builds the site anyway and prints the same warnings.
#
# **The environment lives outside the repository**, under `~/.cache`, and that is not a matter of taste:
# `tools/facts.py` and `tests/project/test_toolchain.py` walk every `.py`, `.md` and `.txt` file in the checkout
# that git does not report as untracked, and an ignored virtual environment is not reported, so one in
# here would put a few thousand files of other people's code into both sweeps. It is made once, from
# `tools/site/requirements.txt` with every hash checked and wheels only, and remade whenever that file
# changes. Python 3.12 because Material needs 3.11 or newer and watchdog has no macOS wheel for 3.14;
# override with SITE_PYTHON. NO_MKDOCS_2_WARNING silences a banner Material prints on every run about
# MkDocs 2.0, which this build excludes by its pins; the requirements file says why.
SITE_PYTHON ?= python3.12
SITE_VENV   ?= $(HOME)/.cache/harmony-explorations/site-venv
SITE_STRICT ?= true

site: $(SITE_VENV)/.installed
	@SITE_STRICT=$(SITE_STRICT) NO_MKDOCS_2_WARNING=1 $(SITE_VENV)/bin/mkdocs build

# The same site with every link an explicit .html file and the search index inlined, so site/index.html
# opens in a browser straight from disk. Material's offline plugin does both; it is off for `make site`
# and the live build, whose addresses keep their directory form.
site-offline: $(SITE_VENV)/.installed
	@SITE_OFFLINE=true SITE_STRICT=$(SITE_STRICT) NO_MKDOCS_2_WARNING=1 $(SITE_VENV)/bin/mkdocs build

$(SITE_VENV)/.installed: tools/site/requirements.txt
	@rm -rf $(SITE_VENV)
	@$(SITE_PYTHON) -m venv $(SITE_VENV)
	@$(SITE_VENV)/bin/pip install --quiet --disable-pip-version-check --require-hashes --only-binary :all: -r tools/site/requirements.txt
	@touch $@

render:
	@node packages/config/bin/render.ts $(RENDER_ARGS)

# Which activity a key starts and which drawn label is its name, per container and per architecture.
activities:
	@node packages/config/bin/activities.ts $(ACTIVITIES_ARGS)

devices:
	@node packages/config/bin/devices.ts $(DEVICES_ARGS)

# The glyph shape table behind `text`, regenerated from the hand read seeds in the same script.
# Not part of `all`: it needs a lab, and the check it would run there is a test already.
alphabets:
	@node packages/config/bin/alphabets.ts $(ALPHABETS_ARGS)

# Our own letters' alphabet as generated data, src/screens/oxaniumalphabet.ts, so a configuration is read with no
# font supplied. Rerun with --write after a change to the faces, the weights or how a form is read; the
# check it runs is a test already, test/screens/oxaniumalphabet.test.ts, so it is not part of `all`. No lab.
oxanium-alphabet:
	@node packages/config/bin/oxaniumalphabet.ts $(OXANIUM_ALPHABET_ARGS)

# The button mapping experiment: poll the keypad scanner's own variable over USB while a human
# presses every key. Read only, and long running like `bench`, so it is not part of `all`.
watch-keys:
	@node packages/usb/bin/watch-keys.ts $(WATCH_ARGS)

# The column half of that experiment, which is the half a remote in sync mode will give up.
watch-columns:
	@node packages/usb/bin/watch-columns.ts $(WATCH_ARGS)

# The bench instrument. Not part of `all`: it is a long running server, not a check.
#
# It binds to 127.0.0.1 only. That is a concession this project makes for a bench tool and refuses
# for the product; FreeHarmony gets a content security policy instead. See archive/decisions.md.
bench:
	@node packages/bench/bin/bench.ts --port $(BENCH_PORT)

# The release matrix, matrix/: what each remote has to show working before a release, read from
# matrix/matrix.json. `matrix` serves the page on 127.0.0.1 only and writes a change made on it back to
# that file; it is a long running server, not a check, so it is in neither `all` nor `full`. Plain
# Node, no dependency. `matrix-page` writes matrix/index.html, the same view read only in one file.
# The tests are `node --test matrix/test/lib.test.mjs matrix/test/serve.test.mjs`.
matrix:
	@node matrix/serve.mjs --port $(MATRIX_PORT)

matrix-page:
	@node matrix/build.mjs

# The work list held to the code: per setup line of matrix/matrix.json and per release model, what the
# SDK does when an application states that line, and where the matrix says otherwise. Opens no remote.
# It makes real builds, about fifty per model with a screen, so a run takes minutes.
matrix-check:
	@NODE_OPTIONS=--max-old-space-size=4096 node packages/config/bin/matrix-check.ts

# Git does not commit .git/hooks, so the hook lives in .githooks and this points git at it.
# Per clone, which is why the same checks are also reachable from `make` targets: a fresh
# checkout that never runs this is unprotected, and nobody notices until it matters.
hooks:
	@git config core.hooksPath .githooks
	@echo "core.hooksPath set to .githooks; pre-commit checks are live in this clone"

# The everyday run holds what a change to the libraries can break: the checks, the repository's rules and
# the TypeScript tests. The rest of the Python suite tests the research tooling or states a fact about a
# remote against a lab file, measured on 15 November 2026 at about five minutes run alone and eleven beside
# the TypeScript tests, and none of it runs a function an application calls. It is `full`'s.
# `inputs` runs alone before anything else, so that no test starts without what it reads from outside and passes by
# skipping; the rest then runs concurrently in a make of its own.
all: inputs
	@$(MAKE) lint pyright prose test-project test-rails ts audit

# Everything: after a change to `src/harmony`, `tools` or the lab, and before a release. `release-check` is here and
# not in `all` because it compiles every shipped package and installs them, which a change to a test never needs.
full: inputs
	@$(MAKE) all test test-nolab test-partial release-check

clean:
	@find . -name '__pycache__' -type d -prune -exec rm -rf {} + 2>/dev/null; true
	@find . -name '*.pyc' -delete
	@echo "cleaned"
