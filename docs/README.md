# Where things are, and the commands

Moved out of `CLAUDE.md` on 7 October 2026, word for word, so that it is read when it is needed
rather than carried into every session. Where the text says "this file" it means `CLAUDE.md`,
and the rules it argues are stated briefly there.

## Where things go

```README.md                       front page, written for somebody looking for a replacement for
                                Logitech's software rather than for a contributor: what the problem
                                is, what FreeHarmony will be, where the work stands in plain words,
                                and links out for the detail. No architecture numbers, no licence
                                argument, no call for dumps, per decision 10 in archive/decisions.md
archive/status.md                  where the work stands: what reads, what the corpus holds per
                                architecture, the headline findings, what is still open, and what
                                moved most recently. A snapshot, not the plan. The last three
                                sections moved out of this file on 29 August 2026, because carrying
                                them here cost about 12600 tokens in every session to restate
                                claims that live in archive/findings.md with a test each
todo.md                         THE sequence, and the only place it lives, of the FHSDK's work only: a
                                chapter of the bench remotes, then the abilities, as markdown
                                checkboxes, sub-items indented, one line each. Either
                                of us adds, ticks or removes an item. It replaced docs/roadmap.md
                                on 6 September 2026, which was doing four jobs and carried 1121 of
                                its 2404 lines as three separate accounts of what to do next
todo/                           a checklist per bench remote, todo-<model key>.md, sixteen: the
                                requirements possible on that remote by subject, a box each, ticked
                                where a test proves it, generated between its markers by make
                                requirements-write; the header and the part for the remote's own
                                work below the list are written by hand and kept. Beside them the
                                file of abilities too long for a few lines (todo-logitech.md; the
                                help's, todo-help.md, is done and in archive/todo/), todo-loose-ends.md, and todo-fh.md, the
                                FreeHarmony items kept for reference. archive/todo/ holds the finished
                                tracks under the names they always had, so a mention such as
                                "archive/todo/todo-compile-650 3.9" still finds it, each with one
                                line in its header saying where its open items went.
archive/decisions.md               the numbered decisions, plus what this project is and its
                                context. **The numbers are cited from here, from findings.md and
                                from code comments, so they never change**; a decision that turns
                                out wrong is corrected in place
docs/remote-requirements.md     what the FHSDK must be able to do for an application, R1 onwards,
                                numbers never reused: the introduction, one table of where each
                                bench remote stands, proven, open, unknown and impossible, and the
                                requirements by subject. A met is proven by a test, which says so
                                with a call of `proves`; open, unknown and impossible are written
                                in packages/base/src/requirements.ts. Generated but for its
                                introduction, decision 33; make requirements checks it, make
                                requirements-write rewrites it
docs/remote-requirements-evidence.md
                                generated whole beside it: every status on every bench model with
                                what it rests on, the proving tests by file and title and the
                                bench records for a met, the reason for the rest
docs/release-notes.md           generated whole beside them: for each model a release covers, what
                                is not there yet, by subject, each line the requirement and why it
                                is open, then what is not known to be possible; the models are
                                RELEASE_MODELS in packages/config/bin/requirements.ts
docs/plans/                     one worked out plan per planning session, NNN-slug.md, each opening
                                with a status line of open, done or superseded. The number is the
                                order it was written and the date lives inside the document, since
                                a date in a filename is wrong the moment a plan is revised.
                                001 is the first proposal, 002 the retired roadmap, kept for the
                                reasoning behind every step taken, and 003 the live plan for
                                chapter 1
archive/findings.md                authoritative technical reference, narrative
reference/config-format/        the config format spec, structured, for tools to track, one file per
                                subject; its README ends with the per base slot summary that used to
                                sit in this file
reference/glossary.md           the vocabulary: which terms are Logitech's, which are standard
archive/glossary.md                this project's own words: the corpus, the tooling and the process
reference/usb-protocol/         the USB protocol spec: transport, commands, the version block, the
                                bootloader and the file based protocol
reference/infrared/             how a code becomes light: frames, families, sending
reference/logitech/             Logitech's world. clients.md is their software as a source: the rule,
                                and the ledger of what is believed on its word alone, all of it
                                unconfirmed. Beside it the classic client on the wire, the
                                configuration service, the update service and the device catalogue
reference/logitech/data-model/  everything about the vendor platform, one subject in one folder since
                                30 August 2026. It was split across docs/ and reference/ before that,
                                which is how half of it went stale without the other half noticing:
                                the listing named types the reading never explained. Danny decided
                                the location; the argument for the old split, read it through versus
                                look one thing up in it, is real and was overruled deliberately
  model.md                      THE reading: what an account holds, every field name, what an
                                activity does, and the vocabularies. **Consult it before naming a
                                field or designing anything about devices, activities or remotes**,
                                here and in FreeHarmony. Decision 14 in archive/decisions.md is why it is
                                here rather than in the lab, and section 218 is the evidence
  model.json                    the schema as data, for a tool to read: 1352 types, 470 service
                                contracts, 366 references, 1291 enum values. Schema only and
                                asserted to be, so no reply, account or identifier is in it
  operations.json               the other half: every operation the platform declares, 298 over 19
                                services, with parameters, reply types, and which entity each one
                                can hand back. Section 219
  entities.md                   every service contract by area with **every field**, 470 of them,
                                marked as its own or inherited. Generated. It gave a field count
                                per contract until 30 August 2026, which made it an index rather
                                than a reference and is why nothing here could answer "what is
                                AbstractActivityAction"
  core-model.mmd                the model drawn: the entities an account actually holds, as a
                                Mermaid diagram. **Generated** by tools/myharmony_model.py and never
                                edited by hand. It draws the **measured** cardinality where the
                                schema cannot state it, one remote per account record, which is
                                section 218's correction
  core-model.pdf                the same cluster laid out by graphviz, `make model-diagram`. A build
                                product, gitignored
  activity-model.pdf            the second drawing, `make model-activity`: what an activity does,
                                its roles and its three kinds of action. It exists because the core
                                diagram names those two types and cannot draw them, neither being a
                                core entity. Also a build product
  model.pdf                     model.md typeset, `make model-pdf`. Also a build product
docs/predictions/harmony-525.md
                                predictions about a Harmony 525, its identity before it was first
                                connected and its clock before that was read, each scored beside it
docs/predictions/harmony-650-learning.md
                                predictions about the Harmony 650 learning a code, written before the
                                first learn: what each capture of the spare Harmony One's presses and of
                                four original remotes should hold, beside what the One's file states
docs/recipe.md                  the recipe a configuration of ours is built from, preliminary:
                                its fields, what it holds and what the model's definition holds
                                instead, and each field against FreeHarmony's data model with the
                                gaps FreeHarmony would fill to produce one
reference/config-format/relocation.md
                                what a length change would move, counted: the stated addresses, the
                                implied positions and the three restamped fields. The survey behind
                                edit.ts's refusal to change a length, and since section 172 also the
                                spec of relocate.ts, the separate entry point that performs it
archive/plans/003-how-an-activity-is-built.md
                                the plan itself, status open, which chapter 1 of the sequence worked out;
                                two files carry the number 003, this plan and its anatomy beside it
archive/plans/003-how-an-activity-is-built-anatomy.md
                                the anatomy of an activity, written from the factory Harmony One's
                                single activity and then scored against a second and third specimen.
                                Its load bearing claim is that an activity **sets a device's state
                                variables** rather than listing codes, so 443 sends in the corpus
                                are reached through a transition against 12 written inline. The spec of the
                                composer chapter 1.2 asks for
docs/adding-a-device.md         THE checklist for one goal: pick an appliance out of Logitech's
                                catalogue, put it on a Harmony One, press the button and have the
                                appliance respond. Nine phases, each ending in a check that can
                                fail, and the document tracks which are ticked. The write and the
                                button press are behind a gate Danny opened on 25 August 2026
archive/lab-excavation.md          the method for step 9: the seventeen things worth finding in the lab as
                                greppable tags, the register's schema, and the loop per square. Its
                                load bearing rule is that **a catalogue is not a claim and only a
                                claim needs a test**, taken by Danny on 28 August 2026, because
                                demanding a test per row is what keeps the site unexcavated
reference/how-a-harmony-works.md
                                the operating concept: activities, device mode, the Devices key, what
                                the keypad and the screen each do. Read before designing anything about
                                behaviour, since every other document here is about bytes
archive/review-before-first-write.md
                                the brief for an independent review of the write path, one of whose
                                four jobs is **blind**: a re-derivation from the firmware by a
                                reviewer that has not seen ours. **It carries a withhold list and
                                that list is the operative part**, enforced by
                                TheWriteReviewWithholdListIsComplete, so a new document quoting the
                                transfer fails a test rather than quietly widening what a reviewer
                                may see
docs/predictions/number-sender.md
                                predictions written down before base slot 16 was read, then scored
docs/predictions/harmony-350-programmed.md
                                eight predictions about a Harmony 350 written before Danny programmed
                                it and it was read, then scored in the same document. Five right or
                                partly so, and the two most useful were wrong: a real configuration is
                                **smaller** than the factory one, and the exact record cover holds on
                                a programmed remote rather than breaking
docs/predictions/harmony-350-keys.md
                                what every key of the bench Harmony 350 should send in its TV's and
                                its receiver's mode, written before the keys were pressed with the
                                Flirc listening, archive/todo/todo-compile-350 2.2
docs/predictions/sequence-delay.md
                                the same for how a sequence states its delays. **Scored on
                                29 August 2026 and its headline prediction was wrong**: the pause is
                                an opcode inline in the action list rather than something that
                                compiles away, and the unit is tenths of a second. Neither document
                                was named in this map until then, which is how one of them sat
                                unscored for six days after the measurement
docs/predictions/power-hold.md
                                how Logitech's compiler turns a catalogue power press held for a
                                stated time into copies of the code, six compiles in four rounds on the test
                                account's Harmony 650 and 700 records, each predicted before it ran
                                and scored after, for todo L9. The last one is what settled the rule
archive/plans/001-generating-configs.md                    the earlier proposal, superseded, kept for its arguments
archive/plans/010-emulator-design.md the emulator harness, deferred, not built
src/harmony/                    the research library, see below
tools/                          thin command line wrappers, no logic of their own
tools/ghidra/                   headless script plus extracted branch target seeds
tests/                          one regression test per documented finding, in folders by subject since
                                archive/todo/todo-sequence.md 7.3.12: firmware/, config_format/, usb_protocol/, logitech/, one
                                per family of models (harmony_300_350/ and the rest) and project/, with
                                lab.py, reference_keys.py and proves.py at the top; proves.py is the
                                line a test carries to say which requirement it proves, the Python
                                half of packages/testkit's `./proof`
docs/checksums.md               provenance, load addresses, public sample checksums
archive/superseded.md              claims a finding killed, which no document may restate
archive/test-notes/                this project's own units, accounts and configurations, kept out of
                                the reference
docs/predictions/               predictions written down before a measurement, then scored
reference/remotes/README.md     every model: a generated index of every skin with its record from
                                `packages/base/src/models.ts`, where each column comes from and what
                                it is worth, the skins without a record, and the long press list.
                                With reference/logitech/product-line.md (the models Logitech retired
                                in 2025, and its catalogue) and reference/architectures/README.md
                                (which model sits on which architecture, platforms, product ids) it
                                replaced reference/models.md and reference/capabilities.md in plan
                                009's step 3.4
reference/remotes/              the per remote technical reference, one folder per model and ten
                                files each: hardware, keys, display, features, behaviour, memory,
                                firmware, usb and misc beside a README. Every fact carries its source
                                and a standing, and what nobody has checked says **not checked** in
                                so many words. Started with the Harmony 650 after a session assumed
                                the Harmony 600, 650 and 700 show a clock, which none of them does.
                                Facts that live in code are **generated** blocks, between
                                `<!-- generated:name -->` markers, by packages/silhouettes/bin/remotes.ts;
                                `make remote-reference` fails on drift. "How the reference is
                                kept" below holds the convention
reference/architectures/        what one architecture's models share, stated once and linked from
                                each model folder: harmony-600-650-700/ for arch 14, harmony-one/
                                for arch 12, harmony-5xx/ for arch 9, harmony-300-350/ for arch 16,
                                harmony-880-885/ for arch 8, harmony-890-895/ for arch 10 and
                                harmony-touch/ for the Touch's family, whose number is disputed, with
                                harmony-touch/api/ documenting its interface as an API. The
                                last three were built by plan 009's step 3.5 from contributed
                                configurations, images and Logitech's own material, the 880 and 890
                                having model folders beside them, reference/remotes/harmony-885/ and
                                harmony-890/, and the 720 one of its own, harmony-720/, since
                                archive/todo/todo-prepare-885.md 2.5.3. Its README compares the execution models, and
                                each folder's memory.md carries the architecture's memory layout,
                                since plan 009's step 3.2; a model's own rows are in its model
                                folder's memory.md and what is one unit's is in archive/test-notes/
reference/silhouettes/          the front face of a model, one SVG per model, **generated** from
                                packages/silhouettes/src/models/<id>.ts and never edited by hand.
                                The geometry is traced from Logitech's own documentation, by hand,
                                which Danny decided on 21 August 2026 against a recorded objection.
                                `.claude/skills/draw-remote/SKILL.md` is the method and holds both
                                the objection and the measurement that outweighed it. A key whose
                                scan code is measured carries it as data-scan and the rest carry
                                none rather than a guess
reference/sdk/                  the SDK's own section of the website: an opening page, a guide of
                                worked examples, the documents' shapes, and api/, the API reference.
                                **Generated** by packages/lab/bin/api-reference.ts (`make
                                api-reference-write`): every page under api/ but its introduction,
                                and in the pages written by hand the blocks between example and
                                shape markers. Exempt by name from two of the reference's guards,
                                tools/reference_guards.py says which and why. Its diagrams/ folder
                                holds the overview page's four drawings, each a DOT source and the
                                SVG graphviz draws from it, **generated** by
                                packages/lab/bin/sdk-diagrams.ts (`make sdk-diagrams-write`)
reference/key-reader/           a browser page that reads which key is pressed on a Harmony, through
                                WebHID, read only, archive/todo/todo-prepare-885.md 2.6. **Generated** by
                                packages/keyreader/bin/build.ts (`make key-reader`) and never edited
                                by hand; the website copies the folder as it is, at /key-reader/
archive/lab-register.md            the lab, artefact by artefact: what each thing is, how deep anybody
                                has been, and which of the excavation's seventeen want list tags it
                                might answer. **A catalogue and not a set of claims**, so it carries
                                no tests of its own, per the rule in archive/lab-excavation.md. Two
                                things about its frame are tested, that every path it names exists
                                and that every artefact in the lab has a row, which is the check the
                                directory level one could not make
docs/concordance-notes.md       the two concordance defects, with patches
archive/two-repositories.md        the argument for the two repositories, moved out of `CLAUDE.md` word for
                                word so that it is read when needed: where the line between library and
                                product runs, the measurements behind it and the licence reasoning
bin/setup-ghidra.sh             build or refresh the Ghidra project
bin/lab-register-hook.py        prints the lab register's rows for a path at the moment that path is
                                opened, and interrupts the first touch of each directory so it cannot
                                be scrolled past. The structural fix for a rule written down three
                                times and broken eight, section 213. Fails open by design
bin/open-reasons.py             prints why each open requirement of a remote is open; the commit hook runs
                                it for a remote whose test notes a commit touches, since a tick is a
                                test's and cannot go stale while the hand written reason beside an open
                                requirement can. Never fails a commit
bin/finding-gate-hook.py       the same shape for the `finding` skill: interrupts once per session
                                when archive/findings.md gains a section, and points at the two
                                reviewers. Added 6 September 2026 because the gate covers the claim
                                a session knows it is making and not the sentences beside it, which
                                is how section 271 landed a wrong one. Fails open by design
bin/test-output-hook.py        refuses a test run whose output is piped or redirected to a file,
                                every time, since the band above the prompt reads the tool's own
                                output file and shows no progress otherwise. Added 8 November 2026
                                after a written rule against the pipe was worked around with a
                                redirect three runs in a row. Fails open by design
bin/full-run-hook.py           refuses a whole test suite, `make all` and its like, unless the command
                                states `HARMONY_FULL_RUN=1`, which a session does only when the whole
                                suite or a push was asked for. Added 23 November 2026 after the rule
                                that a change is checked by its touched tests was written down six
                                times and lost each time. Fails open by design
bin/check-publishable.py        refuses to let anything unpublishable into this public repository: it
                                checks the staged content, not only the names, so a firmware image, a
                                config dump or a stranger's account details renamed to something
                                innocuous or added with `git add -f` is still caught. Run by hand or by
                                the commit hook, and the Makefile calls it
bin/check-partial-lab.py        runs the suite against a deliberately incomplete lab holding one sample
                                and fails on any test that passed with a skipped subtest, the case
                                `make test-nolab` cannot see, since a loop that skips half its samples
                                keeps its claim and reports a pass. `make test-partial` calls it
pyrightconfig.json              what pyright checks and, at length, what it deliberately does not
mkdocs.yml                      the reference website, archive/todo/todo-reference.md 7.1: built from reference/
                                alone, the navigation of plan 009 section 1, every link check at
                                warning level and strict unless SITE_STRICT=false. The built site/
                                is never committed
tools/site/                     what that build needs: hooks.py publishes archive/findings.md one page
                                per section under archive/ and sends every other link that leaves
                                reference/ to the file on GitHub; requirements.txt pins MkDocs,
                                Material and all they pull in, by hash, with the check of each
.claude/skills/harmony-remote/   a plugin with hooks, tracked in git: a band above the prompt saying whether a
                                Harmony remote is on USB and ready and how far a configuration write to
                                it has got. It holds no skill file
.agents/skills/                 the project skills, as relative symlinks into .claude/skills/, so a
                                second agent runs the same rituals rather than a copy of them. Not
                                every skill is: this said "all eleven" until `archive/todo/todo-sequence.md` 7.3.9, and the
                                per remote skills were missing from it until they were linked
                                too, so the directory's own listing is the list; `harmony-remote`
                                under `.claude/skills/` is a plugin with hooks and no skill, so
                                it is not linked. `py-lsp` and `ts-lsp` are there too, as real
                                tracked directories rather than symlinks, which this said they
                                deliberately were not until 29 August 2026. They are a hand
                                maintained second copy of files that point into node_modules, so
                                they are the shape this repository refuses everywhere else and the
                                reason given for excluding them was sound
.codex/hooks.json               the publication check, the lab register hook and the finding gate,
                                wired into Codex's pre-tool hooks. The git hook cannot see a tool
                                call, so the first is the same guard at the other end; the second
                                is the eight occurrence rule made mechanical and the third is the
                                passenger rule; tests/project/test_toolchain.py fails if either agent's
                                file loses any of them
samples/                        empty by policy
```

The TypeScript workspace, per `archive/plans/002-the-roadmap.md` step 4:

```packages/config/                 TS: the one config codec, container through compiler. Reading and
                                writing a container, the byte accounting behind M2, the emitter that
                                reads it back, same length edits with their refusals, the screen's
                                text, the renderer, and the infrared frame decoder and encoder.
                                Outside the families the source is grouped by what a module is
                                for, archive/todo/todo-sequence.md 7.3.8, with the four entries left at the top:
                                src/container/, the container and its sections, read and
                                encoded (gspm with clock and slots, ezhex, sections, tables,
                                valuemap, actions, queue, memo, modezero, ourrecord, emit,
                                coverage, summary, metadata, firmwarepackage, Logitech's
                                firmware package read into its regions for an install, and
                                anonymise with anonymisetext and knownvalues, a file made
                                anonymous before it joins the repository and the search for
                                known values left in it, run by bin/anonymise.ts);
                                src/inventory/, what a configuration is for, as an application
                                reads it (inventory, which re-exports its parts statevariables,
                                instructions, compilerorder, activities, devices, keys and power,
                                with common unexported; cornerlayout, touch, language);
                                src/infrared/, pulses, frames and protocols (ir, irframe, irda,
                                protocols, pronto, stated, segmentlengths); src/catalogue/,
                                Logitech's device catalogue and infrared archive with their
                                *.node.ts readers (archive with archiveblock and its unexported
                                archiveschema, catalogue, catalogueraw, driving);
                                src/screens/, the remote's screens read and drawn (screen, font,
                                text, alphabets, oxaniumalphabet, render, png, screencategories);
                                src/drawing/, our letters, pictures and icons (raster, typeface,
                                lettering, blending, fonttable, glyphborrow, icons, pictures);
                                src/edit/, a configuration changed in place (edit, relocate,
                                growth); src/compose/, the composers outside a family (compose,
                                composecatalogue with donorinfrared and cataloguecodes,
                                devicepower, inputs, alwayssend, sequence, activityroles,
                                devicemode, screenrecords, screenparts); src/assembly/, a
                                container built from nothing (frame, placer, assemble,
                                statetables, firmwaresections, ourrecord, wiringparts,
                                attribution); and
                                src/support/, what everything leans on (bytes, deflate, zip,
                                the one reader of a ZIP archive and a writer of plain ones, the
                                resources and their Node supplier, and copy.ts, the one copy of
                                a document's value the changes hand back). ./internal carries the
                                modules of container, inventory, infrared, catalogue, screens,
                                edit and support, ./build those of drawing, compose and assembly.
                                A module split by subject re-exports its parts whole, so its
                                importers keep their path; a part only the others read is not
                                re-exported, so the entries carry exactly the names they did.
                                The composers are laid out by plan 007: src/shared/ holds what
                                every remote's configuration is built from (devices, activities,
                                infrared, power, spelling text, menus, and the printing a
                                regional twin is laid out as), src/families/<name>/
                                what differs per kind of remote, each folder named after its
                                remotes as reference/architectures/ names them
                                (harmony-600-650-700, harmony-one; harmony-300-350, a device,
                                its favourite channels and the one activity; harmony-880-885;
                                harmony-touch), and src/families/registry.ts
                                is the one place that chooses a family. Beside it
                                src/families/capabilities.ts, `capabilitiesOf` on the main entry:
                                a bench model's properties from the model table and its family,
                                and its status on every requirement, decision 33. Plan 013 gives a family
                                one of two kinds: compiled, src/families/family.ts, which builds
                                a container, and document, src/families/document.ts, which builds
                                the documents a Harmony Touch is given, src/families/harmony-touch/family.ts.
                                The registry chooses by model, familyOfModel, or by the
                                architecture a container states, familyOf, and a configuration
                                no family serves is refused by the four questions a shared
                                composer asks rather than given the Harmony One's shapes. A
                                shared module asks its family's traits rather than testing an
                                architecture and reaches a family only through the registry,
                                no family imports another, and compose.ts is the entry that
                                re-exports both. Every choice
                                of ours a family makes, with its default, is in that family's
                                choices.ts, and the remote's own settings a document states, with
                                their defaults and the build's judgement of each value, in its
                                settings.ts: harmony-one/settings.ts, harmony-600-650-700/settings.ts
                                and harmony-touch/settings.ts, over the shared interface and the one
                                judgement in src/families/settings.ts. The remote's own words a
                                build draws, those no person gave, are a language: the Harmony One's
                                and the 600, 650 and 700's families each hold their shape in words.ts
                                and their English in english.ts, the one language so far, decision 49.
                                src/recipe/ reads the recipe a build starts from,
                                docs/recipe.md, and holds the document toolkit's contract,
                                toolkit.ts, the namespace `recipe` on the main entry: the changes,
                                the questions and the check an application works a setup through,
                                decision 37, with the device search's contract beside it in
                                src/catalogue/search.ts. Of the toolkit a fresh and an opened
                                document, a device and an activity added, changed, moved and
                                removed, a key's choice, the key named by Logitech's word for it
                                and never by a scan, which the Harmony One's build takes up and
                                every other model's refuses, the lists, a device's commands and
                                inputs, what uses something and the check are built, and the
                                questions about keys and screens, keyNames, keys, key and screen,
                                for the Harmony One and the Harmony Touch from the maps their
                                builds bind by, docs/recipe.md "Asking a document what its keys
                                do"; every other
                                function refuses by name, `NotBuiltError`
                                in src/support/contract.ts, with the requirement it waits on,
                                decision 38. The search over the sources handed in, the fetch,
                                the archive on disk as a source, src/catalogue/search.node.ts,
                                and the archive over the network a device at a time, through a
                                fetch and a cache the application gives, src/catalogue/network.ts,
                                are built. src/recipe/record.ts makes our record's content of a
                                document, its id, its checksum and each device's catalogue device
                                and activity's type, and matches a record read against a document
                                kept, decision 52; src/container/ourrecord.ts encodes and reads it.
                                src/recipe/changes.ts holds what the toolkit and the library
                                share of a change, its refusal and how one is finished.
                                src/recipe/library.ts is a person's own device library, the
                                namespace `library` on the main entry, decision 58: an entry is a
                                whole device definition, copied onto a document and never pointed
                                at, its version a fingerprint of its content; its check, the copy
                                both ways, the comparison, which documents are behind, duplicating,
                                renaming, replacing a document's device by any entry, a catalogue
                                device as an entry and refreshed from its source, and the shelf as a
                                source of the search.
                                src/recipe/learning.ts turns a capture of a learn, the carrier and
                                the flashes and pauses a remote's receiver heard, into the code a
                                device's command holds, kept as captured with a closing pause, R55;
                                `codeOfCapture` in the toolkit.
                                src/recipe/learneddevice.ts makes a device the catalogue does not
                                know from its maker, model, type and learned codes, with the power
                                and input commands Logitech's client names, its definition's source
                                `learned`, R11; `learnedDevice` and `commandsToTeach` in the toolkit.
                                Our letters are drawn from the typeface in fonts/
                                (Oxanium, with its OFL.txt) by src/drawing/typeface.ts on src/drawing/raster.ts, the
                                one rasteriser for outlines, with opentype.js reading the font;
                                src/drawing/icons.ts draws icons of Material Design Icons (@mdi/font) on
                                the same rasteriser, for the pictures of 9.1.2.2.
                                src/families/harmony-touch/ reads a Harmony Touch's configuration, which
                                is Logitech's documents rather than a container: a view over the
                                documents a sync delivers, never a copy, and a check of what the
                                remote would refuse or ignore, tested in test/families/harmony-touch/touch-reader.test.ts
                                and test/families/harmony-touch/touch-check.test.ts. Its settings.ts composes a Touch's
                                Settings as a change of the rows the remote holds and its Context
                                from a description of the seven fields a Touch reads, archive/todo/todo-touch.md
                                8.4, tested in test/families/harmony-touch/touch-settings.test.ts. Its remove.ts takes
                                devices and activities of the remote's own out of the documents
                                with everything that names them, archive/todo/todo-touch.md 8.5, tested in
                                test/families/harmony-touch/touch-removal.test.ts. Its setup.ts composes a whole setup,
                                every device and activity, from a description onto a set with the
                                four lists emptied, carrying each device's catalogue record, and
                                describes a set as such a description, archive/todo/todo-touch.md 8.6, with
                                the ordered form of a map, composeButtons, in compose.ts; tested in
                                test/families/harmony-touch/touch-setup.test.ts. Its empty.ts builds the empty
                                configuration, no device and no activity, and says what a commit
                                of it keeps of the favourites and the pictures, archive/todo/todo-touch.md 9.2,
                                tested in test/families/harmony-touch/touch-empty.test.ts. Its fromnothing.ts and
                                archivedevice.ts write every document and a background picture
                                from a setup file, the archive of the catalogue, our rhythm table
                                and a description of the account, with no Logitech document as
                                input, archive/todo/todo-touch.md 9.1. Two routes reach them, decision 43:
                                buildTouchDocuments, what buildFromRecipe and the family's build call,
                                reads a document of version 2 through recipemaps.ts; earlierform.ts
                                reads a setup file of the earlier form, with the Touch's own block,
                                and is the route the converter, the bench runs built from that form
                                and packages/remote's touchnothingset.ts and touchattribution.ts take,
                                offered only as earlierTouchSetupFile on ./internal. The earlier
                                form's route is tested in test/families/harmony-touch/touch-fromnothing.test.ts
                                on packages/remote/setups/touch-test.json; the earlier form's copy
                                beside it, touch-test-earlier-form.json, is what touch-resolve.test.ts
                                converts and what toolkitkeys.test.ts, onerecipekeys.test.ts and
                                fromrecipe.test.ts read, and test/references/touch-test.json is the
                                converter's output.
                                Its hold.ts writes a document's hold on a command as the Duration
                                of each step of the device's own lists that sends it, and refuses
                                one a key, an entry, a sequence, an activity's step or a channel's
                                digits also send, R89; tested in
                                test/families/harmony-touch/touch-command-hold.test.ts.
                                Its engine.ts models what the remote's engine sends for a press,
                                and when, from the documents, archive/todo/todo-touch.md 7.1, moved from
                                packages/bench in archive/todo/todo-sequence.md 7.3.1 as knowledge about the remote; the
                                receiver's cut of a frame is handed to it, and packages/bench's
                                tests calibrate and hold it. The folder is not
                                touch.ts, which is the Harmony One's touch screen.
                                Four entries, plan 013 decisions 5 and 6, archive/todo/todo-sequence.md 7.3.5 and 7.3.6:
                                @freeharmony-sdk/config, src/index.ts, is what an application reads, names,
                                edits, starts a build with, checks before a write and learns codes
                                with, in explicit names that test/package/surface.test.ts holds to a list,
                                the Harmony Touch as the namespace harmonyTouch over
                                src/families/harmony-touch/view.ts; @freeharmony-sdk/config/build,
                                src/build.ts, the composers and builders each module whole, off the
                                main entry by plan 007, with the Touch's folder whole under the same
                                namespace name; @freeharmony-sdk/config/internal, src/internal.ts, the
                                format's parts below the application's view each module whole, for
                                this repository's scripts, tests and libraries. These three load in a
                                renderer, since nothing they reach imports a Node module or names a
                                Node global, test/package/mainentry.test.ts; @freeharmony-sdk/config/node, src/node.ts,
                                carries the main entry whole and adds the disk, the files named
                                *.node.ts, so a Node caller of ./build or ./internal imports it too: the
                                archive's readers by path beside the parsers they feed, archiveAt,
                                the CatalogueSource a builder is handed in place of a path, and
                                resources.node.ts, which supplies what src/support/resources.ts asks the
                                loader for, the fonts, the icon list, a PNG's deflate and SHA-256.
                                Inflating is our own, beside deflate.ts, test/support/inflate.test.ts.
                                Reading asks for none of them: our letters' alphabet is generated
                                data, src/screens/oxaniumalphabet.ts, held to the font by
                                test/screens/oxaniumalphabet.test.ts, and test/package/mainentryreads.test.ts
                                reads every family through the main entry with nothing supplied
packages/testkit/               TS: what the tests of several packages share, archive/todo/todo-sequence.md 7.3.6, never a
                                product's dependency, only a dev dependency: `./touch-recording`, a
                                recorded Touch sync read out of the lab by name with the readers of
                                a run of the answerer, over packages/usb's decoder;
                                `./fake-touch-remote`, the pretend Touch the request session's and
                                the answerer's tests drive, with `PretendTouchEngine`, the engine's
                                store and queue a read back reaches; `./surface`, the names an entry
                                exports read off its source, for each package's
                                surface.test.ts. Both moved out of packages/usb/test, which
                                exported them through its package.json. `./fake-learner`, a pretend
                                Harmony 650 learning a code, which can leave the bus at the start,
                                while reading or at the stop, for the learn tests of packages/usb
                                and the learn page's of packages/bench. `./fake-bus`, a pretend USB
                                bus a resolve hook puts in place of node-hid, for the tests that
                                list or open remotes in packages/usb and packages/remote.
                                `./build-cache`, `builtOnce`, a build made once and kept under
                                node_modules/.cache for the tests that only look at what a build
                                gave, keyed by the document, the build's options and a hash of the
                                code that builds, test/build-cache.test.ts; the codec's tests ask
                                it through packages/config/test/references/built.ts, and
                                HARMONY_NO_BUILD_CACHE=1 makes every ask build. And
                                `./proof`, `proves`,
                                the line inside a test that says which requirement it proves for
                                which bench models and where it was shown on a unit, decision 33;
                                it checks its own arguments and nothing else, and
                                packages/config/bin/requirements.ts reads the calls off the sources
packages/lab/                   TS: finds the private lab directory, mirrors tests/lab.py. A
                                firmware file or image archive.org holds is read from the folder
                                FIRMWARE_PATH names, else from a cache outside the tracked tree,
                                src/firmwarearchive.ts: `make firmware`, bin/fetch-firmware.ts,
                                fetches the firmware files into
                                node_modules/.cache/freeharmony-sdk/firmware (or
                                FIRMWARE_CACHE_PATH) and cuts the images out of them; both folders
                                are flat, `<name>.zip` and `<image>.bin` by the names
                                firmware-archive.json here records, and every copy is refused unless
                                its SHA-256 is the one recorded there, which tests/lab.py reads too
                                and docs/checksums.md states. A test skips naming both ways to
                                supply what is missing. `firmwareFilePath` and
                                `skipUnlessFirmwareFile` do the same for the firmware files. Also
                                finds the **public** infrared archive checkout DEVICE_CATALOG_PATH
                                names, which is a separate locator on purpose: the rules about
                                what may be copied out of each are opposite. The checkout is for
                                scripts and for the measurements over the whole archive,
                                `*.measure.ts` beside the tests, `make archive-measure`, and its
                                `raw/` folder holds the raw capture; **tests read a sample of
                                it**, `IR_ARCHIVE_SAMPLE`, a fixed copy of the files they need
                                whose list and checksums are ir-archive-sample.sha256 here, kept in
                                a cache src/devicecatalog.ts fills from GitHub, `make
                                device-catalog`. And `BENCH`, the bench's records and documents
                                this repository holds in bench/, which a name of the table
                                beginning `bench/` and `filePath` read with no lab. And src/cli.ts, `@freeharmony-sdk/lab/cli`, the one reader of a
                                script's command line, archive/todo/todo-sequence.md 7.3.7: every script under
                                packages/<name>/bin reads its options through it, so each answers
                                --help with its usage and exits 0 before doing anything, and an
                                option is read as the 68 hand written readers it replaced read it
                                (the first occurrence wins, an unknown option is ignored, no
                                --name=value). test/cli.test.ts holds the shapes, and
                                test/scripts.test.ts that no script reads process.argv itself.
                                And bin/release-pack.ts and bin/release-check.ts, `make release-pack` and
                                `make release-check`: the tarballs of the shipped packages made on this
                                machine, and the check that an application installs and loads them.
                                tsconfig.release.json here and in each shipped package is the compile they run.
                                And bin/api-reference.ts, `make api-reference` and `make
                                api-reference-write`: the SDK's section of the website,
                                reference/sdk/, a page per public entry of the five shipped
                                packages generated from their sources with the installed
                                TypeScript compiler, and the example and shape blocks of its
                                pages written by hand; test/api-reference.test.ts is the check,
                                beside the pre-commit hook's step 6 and the site workflow's job.
                                And bin/sdk-diagrams.ts, `make sdk-diagrams` and `make
                                sdk-diagrams-write`: the overview page's drawings, what each says
                                read off the packages' sources and laid out by graphviz;
                                test/sdk-diagrams.test.ts holds each DOT source to the sources,
                                each SVG to its DOT source by the digest it records, and the image
                                texts it fills into reference/sdk/overview.md to the same data.
                                And src/tiers.ts, the two tiers of the suite: `slow()`, and each
                                family's compiles once, whole and with a pair, so a per compile
                                test walks `sampled(family)`, the pair on a step and the whole
                                list under HARMONY_SLOW_TESTS=1. tests/project/test_toolchain.py's
                                TheCorpusWidePopulationsAgree holds the lists and refuses a copy.
                                And src/ceiling.ts, `@freeharmony-sdk/lab/ceiling`, a reporter the
                                root test script runs beside the spec reporter: the everyday tier
                                fails, naming each test, when one test took longer than its
                                ceiling; test_toolchain.py's TheEverydayRunHasACeiling keeps it in
                                the script.
                                Its tests are a project of their own, test/tsconfig.json, since one
                                says which requirement it proves through packages/testkit, which is
                                built on this package
packages/base/                  TS: what every other package needs and nothing native, plan 013
                                decision 4: the table that turns a reported skin into a model and
                                its hardware capabilities, src/models.ts; the container's trailer
                                checksum, src/trailer.ts; and where each model keeps the key being
                                pressed, src/keys.ts, shared with the key reader page; and the one
                                byte comparison, src/bytes.ts, `sameBytes`, since archive/todo/todo-sequence.md 7.3.7, which
                                the codec re-exports and packages/usb's guards use; the room two
                                measured durations of an infrared code agree within,
                                src/agreement.ts, `durationsAgree`, which a learn's two presses in
                                packages/usb and a learned code's repeating frames in the codec
                                are both held to; and the FHSDK's
                                requirements with every bench model's status and its evidence,
                                src/requirements.ts, decision 33, held by test/requirements.test.ts
                                and read by the codec's `capabilitiesOf`; a met there is derived
                                from src/proofs.ts, every proof the tests carry, generated from the
                                test sources by make requirements-write and never edited, which the
                                requirements module imports and nothing else does. Imports
                                nothing outside Node's own and reads no disk, test/base.test.ts.
                                The codec depends on it rather than on packages/usb. Its main entry
                                names the modules' exports explicitly, test/surface.test.ts,
                                and each module is its own subpath. Its tests are a project of their own,
                                test/tsconfig.json, for the reason packages/usb's are
packages/usb/                   TS: the command protocol and the write rails, read path measured.
                                Also the **second** protocol, for the file based family openHarmony
                                refuses. Its main entry, src/index.ts, is what an application finds,
                                opens and reads a remote with and checks a configuration against,
                                in explicit names held to a list by test/package/surface.test.ts, todo.md
                                7.3.6. **The rails are not on it** but for `RailError`, the refusal
                                a caller meets: they are `@freeharmony-sdk/usb/rails`, src/rails.ts whole.
                                The erase and write sequence has **one** implementation,
                                `writeBlock`, and a caller in this workspace reaches it through the
                                `@freeharmony-sdk/usb/write` subpath, which carries the three rails a block
                                writer asserts, so that a third write caller is a decision visible
                                in a diff. The file write for the Harmony 300 and 350 is on it too,
                                `writeFileConfig` and, since `archive/todo/todo-sequence.md` 7.3.10, the whole run an
                                application calls, `writeFileFamilyConfiguration`, with
                                bin/write-file-config.ts its script. Learning a code is on it as
                                well: src/learn.ts reads a learn session's reports into a capture
                                and runs the session, which ends as `disconnected`, with the moment
                                and what passed before, when its channel fails, and sends nothing
                                after, over the bytes of the command protocol or, from
                                src/filelearn.ts, those of the file protocol, the Harmony 300
                                and 350's; src/learncapture.ts says what a capture holds, its first
                                frame, whether it is a code and whether two agree; src/learnrun.ts
                                is a learn on a unit the library names, `LEARN_UNITS`, or on a
                                person's own Harmony 600, 650, 665 or 700 through its adoption
                                record, `ADOPTED_LEARN_MODELS`, as an application calls it, a code from two presses that agree,
                                `learnAgreedCode`, or one session alone, `learnOneCode`, with
                                events and an outcome in the shape a sync's have and a stop. The
                                session's requests pass the transport only after
                                `assertLearnAllowed`, behind HARMONY_LEARN=1, decision 61. Filing a
                                learn in the lab is the bench's, packages/bench/src/learnfile.ts.
                                src/savedsettings.ts reads what a Harmony 600, 650, 665 or 700
                                saved of its own settings, `readSavedSettings` on the main entry,
                                read only, of any remote of the platform or of the unit an
                                adoption record's identity names.
                                `./internal` is the protocol and the transport's parts
                                each module whole, for this repository's scripts and tests;
                                `./touchsession` the Touch's request session, for the reason
                                `write` is a subpath; `./touchrecording` the decoder of a recorded
                                Touch sync, a library since 7.3.6 because scripts run it too;
                                `./protocol` and `./readwindow` two modules that import nothing, for
                                the key reader page and `@freeharmony-sdk/remote/read`. No entry carries a
                                request builder that writes or the authorisation of a report,
                                test/write/rails.test.ts over every entry. Its src/models.ts,
                                src/trailer.ts and src/keys.ts are re-exports of packages/base, kept
                                as the subpaths FreeHarmony's `@freeharmony-sdk/usb/models` reaches until its
                                half of 7.3.6. Its tests are a project of their own,
                                test/tsconfig.json, since they use packages/testkit, which is built
                                on this package
packages/remote/                TS: read a config off a remote and file it, read a **stated range**
                                and file that, **and put one back**:
                                since section 237 it also holds the config writer, which is here
                                rather than in packages/usb because it needs the container parser
                                to check the one field the remote itself checks. Since `todo.md`
                                7.3.10 its sequence is a library function, `writeConfiguration` in
                                `src/writeconfig.ts`, with what each model's write end needs in
                                `CONFIG_WRITE_MODELS` and the units it may write in
                                `CONFIG_WRITE_UNITS`, refused before anything opens when a label is
                                not among them; bin/write-config.ts keeps the command line, each
                                unit's region reads and the journal, and with `--document`
                                syncs a document through `syncDocument`, the bench's front of
                                the sync an application calls. It is the write
                                path's first caller outside that package, which is why the blind
                                review's withhold list gained a row for it. It also holds the
                                contract of the sync an application calls, `syncDocument` and a
                                pretend remote in `src/sync.ts`, one function for every model that
                                reports as events: the pretend remote, R80, and a sync to one are
                                built, the document checked and built for real and only the cable
                                pretended, through the same stages an attached sync goes through,
                                so its events and outcomes are the real path's,
                                `test/write/pretend-against-attached.test.ts`; `pretendReader`
                                hands `readConfig` a reader over what it holds, and for a
                                Harmony One a read of its data memory as it holds it right after
                                a start, which `readOneLiveSettings` in `src/livesettings.ts`
                                reads a running One's settings through, `pretendFileReader`
                                a pretend Harmony 300 or 350's files, and `readHeld` in
                                `src/held.ts` reads what any remote holds, on the cable or
                                pretend, `test/read/held.test.ts`; and so is a sync
                                to an attached Harmony One, 600, 650
                                or 700, which hands the built configuration to
                                `writeConfiguration` with the keeper's records of the unit and
                                turns its steps into events, adding nothing to the write path, and
                                a sync to an attached Harmony Touch, which makes the set its
                                documents are delivered as at the keeper's addresses, `touchSetOf`
                                in `src/touchsync.ts`, hands it to `answerTouchSync` and turns its
                                lines into events, again adding nothing; the keeper is a union by
                                the kind of family, `CompiledKeeper` or `DocumentKeeper`, or a
                                user's own remote's adoption record, `AdoptedKeeper`, decision 47,
                                which `writeConfiguration` takes in place of a bench unit's label
                                and compares, before erasing, with the configuration the remote
                                holds and every block the write erases;
                                the record is made by `adoptRemote` and `adoptFileBasedRemote` in
                                `src/adoption.ts`, offered on their own read subpath `./adopt`,
                                `src/adopt.ts`, off the main entry since they need the transport, and
                                for a Harmony Touch by `adoptTouch`, `src/adopttouch.ts`, a sync that
                                changes nothing and so on `./write`, whose record a sync takes as
                                `AdoptedDocumentKeeper` and compares by the tags the remote reports
                                and by what it hands up; `adoptionAnswer` says before trying whether
                                a remote is adopted and written and why not;
                                `learnCode`, `src/learn.ts`, on `./write` beside the sync, learns
                                a code from two agreeing presses on a unit of the library's learn
                                list, opened by its model and every session behind the learn rail of
                                packages/usb, decision 61, or on a pretend remote by a route of its
                                own that opens and sends nothing;
                                `listAttached` and `remoteModel`, `src/attached.ts`, also on
                                `./adopt`, say what is attached, which opener takes it and the model
                                a document for it is made for, opening nothing; a
                                sync to an attached remote of any other model refuses by name; and the
                                Harmony Touch's answerer, `src/touchsync.ts`, which drives a sync
                                down through the request session, for the same kind of reason: it
                                calls the codec's reader and check of a Touch's documents itself
                                before anything is sent, and packages/usb cannot import the codec.
                                Beside it `src/touchreadback.ts`, `readBackTouchDocument` on
                                `./write`: one stored document of a Touch read back by a resource
                                put that names it and carries none, decision 51, with the checks
                                before the put, the clearing answer after it and the recovery a stop
                                after it names; its rail is the read back tier in packages/usb.
                                `src/sync.ts` keeps the contract and `syncDocument` and re-exports
                                its parts, each a subject: `src/syncway.ts`, the one table of the
                                three ways a model is written and the keeper each takes;
                                `src/syncstages.ts`, the stages every sync goes through;
                                `src/syncrecord.ts`, the judgement of an adoption record;
                                `src/syncpretend.ts`, the pretend remote; `src/syncattached.ts`,
                                the syncs to a remote on the cable. `src/writeconfig.ts` reads as
                                the write's phases in order. `./internal`, `src/internal.ts`, offers
                                the Touch answerer's rule and the line a write of answers is sent
                                as to this repository's tests, off every entry an application uses.
                                The Touch's experiments, the set builders of its numbered bench
                                steps, live in `experiments/` beside the scripts in `bin/` that run
                                them and outside `src/`, since `archive/todo/todo-sequence.md` 7.3.1 and plan 013
                                decision 7: no library imports them and the barrel exports none.
                                They are `experiments/touchownset.ts`, which builds a set of a Touch's own
                                documents for it to deliver, `archive/todo/todo-touch.md` 6.8, and
                                `experiments/touchchangedset.ts`, which changes one value of such a set,
                                `archive/todo/todo-touch.md` 6.9, and `experiments/touchfavouritesset.ts`, which builds a
                                set's favourites documents and pictures of ours and their put back
                                from what the remote holds, `archive/todo/todo-touch.md` 8.3, and
                                `experiments/touchsettingsset.ts`, which builds a set with a Settings and a
                                Context of ours and its put back, `archive/todo/todo-touch.md` 8.4, and
                                `experiments/touchremovalset.ts`, which builds a set with devices and
                                activities of the remote's own taken out and its put back,
                                `archive/todo/todo-touch.md` 8.5, and `experiments/touchsetupset.ts`, which builds a set
                                with the whole setup composed from a description, compares it with
                                Logitech's documents field by field and builds its put back,
                                `archive/todo/todo-touch.md` 8.6, tested in `test-archive/touch/touch-setup-set.test.ts`, and
                                `experiments/touchemptyset.ts`, which builds the empty configuration and its
                                put back with the favourites documents and logos the remote held,
                                `archive/todo/todo-touch.md` 9.2, tested in `test-archive/touch/touch-empty-set.test.ts`, and
                                `experiments/touchnothingset.ts`, which builds the set from nothing, its put
                                back and its comparison with 8.6's set field by field and command by
                                command, `archive/todo/todo-touch.md` 9.1, tested in `test/touch/touch-nothing-set.test.ts`,
                                and `experiments/touchattribution.ts`, which credits every field of such a set
                                to the generator that wrote it by running each step of the build again,
                                `archive/todo/todo-touch.md` 9.3, tested in `test/touch/touch-attribution.test.ts`, with
                                the 9.4 run rehearsed on the fake remote in
                                `test/touch/touch-nothing-run.test.ts`; the setup file it is built from is
                                `setups/touch-test.json`; the
                                descriptions such a set is built from are in `touch-devices/`,
                                `touch-activities/`, `touch-favourites/`, `touch-settings/`,
                                `touch-removals/` and `touch-setups/`,
                                and a Context description, which holds the account's values, only
                                ever in the lab. The main entry is reading a configuration off a remote,
                                test/package/surface.test.ts; `./read` the reader module whole, which loads
                                without the transport; `./write` the configuration write and the
                                Touch's sync, `writeConfiguration` and `answerTouchSync`, as functions
                                an application calls, `archive/todo/todo-sequence.md` 7.3.10, test/package/write-surface.test.ts;
                                `./file` filing a read in the lab corpus; and `./logitech`,
                                `src/logitech.ts`, Logitech's service as a source of devices for
                                `findDevices`, reads only through the session of `src/myharmony.ts`
                                with the person's own sign in, R82,
                                test/service/logitech-source.test.ts
packages/remote/examples/       TS: the guide's worked examples, small programs an application could
                                be: create a document, add a device, change keys, screens and
                                activities, ask what every key does, check, build, sync to the
                                pretend remote and read a remote. The website's guide,
                                reference/sdk/guide.md, shows each as its file, and
                                test/package/examples.test.ts runs each in a process of its own,
                                with no lab and no remote. Here because this package's dependencies
                                already reach config, usb and base, every package an example
                                imports; none uses silhouettes, which would close a cycle
packages/remote/test-archive/ TS: the tests of nine one off set builders for finished Harmony Touch bench
                                experiments, kept and typechecked with the package but in neither
                                `make all` nor `make full`; `make test-archive` runs them, and its
                                README.md says what each was
packages/bench/                 TS: the bench instrument, a server plus three pages in web/. The
                                second, ir.html, is the infrared monitor: what a Flirc USB receiver
                                hears, named against the bench remotes' configurations, plus
                                recordings and a test runner whose step lists live in irtests/ and
                                whose runs are filed in the lab. It only listens; never `sendir`.
                                The third, learn.html, starts and stops a learn on the bench
                                Harmony 650 through the SDK's `learnAgreedCode`, src/learnbench.ts,
                                asks for each press, shows the kept code beside the press the
                                remote heard as the monitor heard it, and files each session, with
                                every frame the monitor heard while it ran, and the run as the
                                learn script does,
                                src/learnfile.ts; its route is the one on this server that reaches
                                a command which is not a read, and only in a bench started with
                                the learn rail's two switches, test/instrument/server.test.ts.
                                A step of a bench test may state a `learn`, and ir.html then
                                starts and stops that learn through the same route, in the learn
                                page's words, web/learnwords.js, and keeps it on the step in the
                                run file, src/irsession.ts.
                                For a Harmony Touch, the codec's `families/harmony-touch/engine.ts` models
                                what its engine sends and when, and `src/touchbench.ts` times it as
                                the monitor hears it, `BenchTouchEngine`, and derives `archive/todo/todo-touch.md`
                                7.1's bench tests from the documents the remote holds; the plans of
                                the later bench tests, 8.1 to 9.1, are in `experiments/`, beside the
                                scripts in `bin/` that write them, since `archive/todo/todo-sequence.md` 7.3.1; the monitor
                                names a Touch's codes from those documents, `BENCH_TOUCH_SETS`.
                                The main entry is what starts the instrument, test/package/surface.test.ts;
                                `./internal` its modules whole
packages/probe/                 TS: the contribution probe, a report with shape and no contents.
                                The main entry is the probe and its report, test/surface.test.ts;
                                `./internal` the two modules whole
packages/silhouettes/           TS: each model's front face as a measured geometry table and the SVG
                                generated from it, reference/silhouettes/. The main entry is the
                                models, the key lookups and the drawing, test/surface.test.ts, and
                                `keyAt`, src/hittest.ts, the key a point of the drawing lies on, the
                                last drawn that paints it, as a browser's click would answer;
                                `./internal` the shapes and path transforms a table is written with.
                                test/recipekeys.test.ts holds the words a family offers a recipe for
                                its keys to the drawing's words for the same scans, on this side
                                because the codec does not depend on this package
packages/keyreader/             TS: the key reader page's sources, built into reference/key-reader/.
                                Its own package rather than a page of packages/bench, which is a
                                local server instrument, or of packages/usb, whose tsconfig would
                                then need the DOM: it is the one code of this repository that runs
                                in a stranger's browser against their own remote. src/link.ts holds
                                the one function that sends and its refusals; the page loads three
                                modules that import nothing, protocol.ts of packages/usb and keys.ts
                                and models.ts of packages/base, through subpaths, and never a barrel. src/session.ts is
                                the learning and key test modes and the log, src/face.ts the drawing
                                on the page, src/visit.ts the work kept per remote across a lost
                                connection; the drawings of reference/silhouettes/ are inlined at
                                build time by bin/drawings.ts, which reads packages/silhouettes, since
                                the page fetches nothing. Every published script is named for its
                                content, page.<stamp>.js, so a browser cannot run one build's script
                                against another's page. Its tests read the published JavaScript,
                                not the sources; test/pretend.ts is the pretend 885 they share
```

There is no `apps/` here. The application is FreeHarmony, and the workspace globs say so.

**A source file's own header is where its reading lives, not this map.** Until 29 August 2026 the
block above carried about seven thousand characters describing individual modules: what `irframe.ts`
cuts a train on, which two conventions `frameSegments` tries, why `protocols.ts` is generated and a
hand edit to it dies at the next `--write`. Every one of those was already in that file's own
docstring, in more detail and beside the code it describes, so the map was a second copy of a
derivation, which is the state this file's oldest rule forbids. It was cut rather than moved.

So the map says what a package is and the file says what it does. When a module's reading changes,
the docstring is the one place to change; when a package's **purpose** changes, this is.

**Both halves have a language server, and neither is installed on the machine.**
`.claude/skills/ts-lsp/` and `.claude/skills/py-lsp/` are plugin shaped directories whose `.lsp.json`
names `${CLAUDE_PROJECT_DIR}/node_modules/.bin/typescript-language-server` and the same for
`pyright-langserver` outright, so nothing depends on `PATH`. That is why both servers are **exact
devDependencies of the workspace**, `typescript-language-server` at 5.3.0 and `pyright` at 1.1.411:
the path points into `node_modules`, so the lock file decides the version. Seven packages between
them, four of which are Microsoft's LSP protocol libraries, one an optional macOS file watcher, and
no install script to approve. `tests/project/test_toolchain.py` is what keeps the two halves together, since
a plugin pointing at a dependency somebody removed fails silently.

**Pinning pyright matters more than pinning the other one**, and that is the reason to spend a
dependency on it: pyright's version decides which diagnostics exist, so an upgrade can turn
`make pyright` from zero errors into a dozen with no line of code changed. `make pyright` therefore
prefers the workspace copy, falls back to `PATH`, and skips with a note when there is neither, because
a Python 3 install is still this repository's floor.

**The explicit path was read off a running process rather than reasoned about**, and the first version
of this paragraph had it wrong: it said a plugin's bare command resolves through the project's own
`node_modules/.bin`, which the evidence does not show. What the evidence shows is a server for another
repository on this machine running from that repository's own `node_modules/.bin`, which is exactly
where its `.lsp.json` points. Two mechanisms that produce the same process listing, and only one of
them is what is configured here. `enabledPlugins` in `.claude/settings.json` is empty as a result: an
official `typescript-lsp` or `pyright-lsp` alongside these would start a second server from `PATH`, at
whatever version the machine holds.

Two things make an editor and a script agree, which is the only reason either is worth configuring. The
language server uses the workspace's own pinned TypeScript, so it and `make ts` are the same compiler;
and **`make pyright` runs exactly what `pyrightconfig.json` says**, so a Python check does not exist
only in an editor.

**Pyright's level is an argument, and it is written out in `pyrightconfig.json` rather than here.** The
short version: type checking is off and about a dozen rules that catch what a compiler catches are on
individually, because at pyright's own `basic` mode this code reports 512 errors of which some 500 are
one shape, an inferred `X | None` subscripted by a caller a test has already guarded. Each rule turned
off carries the count it costs and why, so nobody has to re-measure to decide whether to turn it back
on. Two things were genuinely wrong when it first ran and both are fixed: a vestigial `__all__` in
`src/harmony/__init__.py` and a module level loop in `readloop.py` that left its variable bound and
`del`ed it. **Raising it is a project, not a commit.**

**A file no tsconfig claims is not typechecked, and it does not announce that.** `packages/config`
included `src` and `test` and not `bin`, alone among the packages with a `bin`, so the nine scripts
behind `make coverage`, `make reading`, `make text` and the rest were checked by nothing and a
language server gave them default options. Fixed on 12 August 2026, and it typechecks clean, so
nothing was hiding in there. When adding a directory of TypeScript, add it to the project in the same
commit.

**The codec port is complete**, and base slot 16 was the last **reader** gap. Every reader
`src/harmony/gspm.py` has now exists in `packages/config` too. **A reader was the wrong unit to count
in, which an audit found on 29 August 2026**: this said the port was complete while base slot 15's
demanded group lengths and the check over them existed only in Python. That is not a reader, it is a
**rail**, and it is the one whose failure is silent, since a group of the wrong length is replaced by
compiled in defaults with no error anywhere. So the only checker for it sat in the language that
never writes, while TypeScript owns the codec and the whole write path. It is ported now,
`parameterGroupLengthsMatch` in `packages/config/src/container/tables.ts`, and the two copies of the table are
compared entry for entry by `TheTwoParameterGroupTablesAgree` so they cannot drift. When judging this
claim again, count the rails and not the readers. The number sender was left out on the
grounds that its count is zero in every config, which was true of every config that had been
**found**; section 154 made one, so it is ported, claimed by the accounting, rebuilt by the emitter
and compared between the two implementations by a golden vector. **The reverse is deliberately not
true**, section 139: the Python
side reads infrared durations and does not decode them into a bit frame, because for a day it did and
the two decoders disagreed about 37 records of one arch 8 (Harmony 880) config. A reader that exists
twice is the state this file's oldest rule forbids, so the direction to add one is towards
`packages/config` and the direction to remove one is away from Python. `packages/config/src/container/coverage.ts` is the M2 progress number and
`make coverage` prints it; the current figures are in `archive/status.md`.

**This paragraph used to end "it stops there and another reader will not move it", and that was<!--superseded-->
wrong twice over.** It read 26.3% of a Harmony 700 against 98.1% today, and seven readers have
moved it since: sections 53, 54, 55, 61, 63, 64 and 65. The two extents it called deliberately
unclaimed are both read now, base slot 5's record by section 61 and the mode entry by section 52,
which found that the pointer does not land on the entry at all and that the "255 entries" was a
misread tail rather than a saturating count. The lesson worth keeping is the one that still holds:
**both were found by the overlap detector rather than by reading the code**, which is what the byte
accounting is for.

**The write rails live in `packages/usb/src/rails.ts` and on the transport, and both halves are load bearing**, section 188. `rails.ts` guards `HarmonyRemote`'s methods; it cannot guard a caller who builds a report itself, and the barrel star exports the generic encoder, the command numbers, the address encoder and a public `Transport.write`. That bypass was demonstrated with writing **disabled**, for an address outside the config region and for an unaligned one, and it is **the same hole as 13 August 2026**: that round hid the four named request builders and left the generic encoder, so the fix addressed the instance rather than the class, and the test written to catch it matches on a name shape that `encodeRequest` slips through. So `openHarmony` returns a **guarded** transport: an allow list of the three commands that only read, so an unclassified command is refused rather than sent, and a per report, byte exact, single use authorisation that `HarmonyRemote` issues after the rail has passed. A fake transport is deliberately unguarded, so tests keep raw access.

**And it was the same hole a third time, section 224, closed on 30 August 2026.** The guard was right and the **permission** was public: `authoriseReport` was a method on the very transport `openHarmony` hands back, so `t.authoriseReport(r); await t.write(r)` erased firmware at `0x3D0000` with writing disabled. It lives in `packages/usb/src/authorise.ts` now, keyed by transport, and the barrel does not re-export it. **The lesson is about the shape of the check and not about this bug**: three fixes in a row asserted a predicate over **exported names**, and twice what reached hardware was not an exported name at all. A rail on an object's surface needs an assertion that **enumerates that surface**, which `rails.test.ts` now does for the guarded transport: exactly `close`, `read` and `write`, and a fourth property is a hole until proven otherwise. **The three facts in a `WritePermission` are still caller assertions** the library cannot check, and `rehearse-block.ts` hardcodes two of them, which is open. A rail
enforced by a user interface is enforced until somebody writes a script. `WRITES_ENABLED` is off
unless `HARMONY_ENABLE_WRITES=1`, and the tests are refusals: with the flag off every write path
refuses with everything else in order, and with the flag on in a subprocess each remaining
condition still refuses by itself. `node-hid` is installed and its build script is
approved in `pnpm-workspace.yaml`, with the reason recorded there; pnpm blocks such scripts by
default and that default is right, so **any further approval is a decision to take on its own, not a side
effect of a commit.**

**Enumerating is not opening.** `listHarmony` and `packages/usb/bin/list-remotes.ts` ask the
operating system what is attached; `openHarmony` claims an irreplaceable device. Anything that only
needs to know whether a remote is plugged in uses the first. **That separation is what caught section
193** before any harm was done: a Harmony Touch and a Harmony 350 were identified from enumeration
alone, and both turned out to be inside the range that gates opening one.

**A Harmony in the range is not a Harmony this library speaks to**, sections 193 and 207, and there
are **two** such families rather than one. The **tunnelled** family is the second and is the further
below; the **file based**
family keeps its config in a named file rather than at a flash address, so **no read path here reaches
one**: no way to ask for an address over USB, no RAM, no config. **The config does have an address**, section 199: the remote's own file table gives `/cfg/usercfg` external flash `0x020000` for 256 KiB on a Harmony 350, so it is the host that lacks it rather than the storage. This used to end "no address, no firmware, no RAM"<!--superseded-->
and the firmware third is now false, section 196: Logitech's own update service serves the Harmony 300
and Harmony 350 firmware to an anonymous request, it is an ordinary PIC18 image at `0x9000`, and it
reads with no new code. So the claim is about the **protocol** and has to say so; the storage being
addressed by filename and the processor being a PIC18 were never in tension.

**And the protocol third is answered too now, section 198, so the refusal stands on a different
footing.** Logitech specifies that family's protocol whole, per skin, in the mirrored client:
service `0xFF`, nine commands, open a path and get a handle, and a big endian size in the reply. The
split is exact and disjoint, nineteen skins in the file family against four in the one this project
reads, and those four are architectures 12 (Harmony One), 14 (Harmony 600 and 700) and 9 (Harmony
510, being the Harmony 525's architecture) plus one skin declaring none. **Reading a Harmony Touch's
identity is four commands and none of them writes**, ping, open `/sys/sysinfo` for reading, read, close,
and it returns the same seven identity fields the version block carries. So `openHarmony`'s refusal is
now a choice about what has been built rather than a statement that nothing could be, and **that is
the honest wording to keep**: nothing here has sent one of these packets, no implementation exists, and
the family's own transfer, commit and device control commands are writes and belong behind
`WRITES_ENABLED`. Client sourced under decision 2, and its skin 96 contradiction is deliberately
unresolved.

**The file based family reads now, and what it showed has homes of its own.** The protocol as Logitech
specifies it and as a remote answers it is `reference/usb-protocol/file-protocol.md`; how a Harmony Touch
speaks it, its refusal bytes, its silenced session, the `0x80` string encoding and the paths that are
actions are `reference/remotes/harmony-touch/usb.md` and `reference/architectures/harmony-touch/`, with
provisioning in place of a compile in the latter's `usb.md`; what was tried on the bench unit, the six
configuration spellings among it, is `archive/test-notes/harmony-touch.md`. Sections 198 and 200 to 202. **The
rail that came out of it stays here because it is about this library**: a path on this protocol can be an
action, so `INERT_PATHS` is an allow list and `HARMONY_FILE_PATH_EXPERIMENT=1` the named door, and a rail
derived from what a command is can be defeated by what an operand names.

Its five product ids sit **inside** `0xC110` to `0xC14F`, so `isHarmony`
excludes them explicitly and `isFileBasedRemote` reports them, which is section 189's second predicate
applied to the opposite case, since here the devices really are Harmonys.

**There is a third such family and it was claimable until section 207**, `isTunnelledRemote`: the
Harmony 890 platform and the two beside it, plus the Harmony 1000 family one step out. This file said
`0xC112` to `0xC115` was "deliberately still claimable"<!--superseded--> on the ground that excluding
it "would make a Harmony 890 unopenable and arch 10 is an architecture this project reads", and that
concordance's `ZWAVE` label was upstream's word that nothing here could check. **Both halves were
wrong.** Logitech's own classic client hands those product ids to a different unit factory, which
wraps the USB channel in a datagram protocol and registers named services on it rather than sending
command reports; concordance's class for the same range opens with a command named for initiating a
TCP channel. So a Harmony 890 was never openable here, its configs arrived as files through
concordance, and reading a config is not the same capability as speaking to a remote.

The rule is unchanged and it is what produced both answers: exclude where we provably have no
protocol, as with the file based family, and not where we might have one and cannot verify the reason
to refuse. What changed is that two independent sources can now verify it. **The instructive part is
that a correct rule was applied to an unexamined premise**, one sentence long, and no amount of care
about the rule would have caught it.

**A remote in recovery is not a Harmony by vendor id, and enumeration reported it as nothing at all
until section 189.** Both bench bootloaders present `04D8:000B`, Microchip's vendor with no strings,
where a booted Harmony One is `046D:C121` naming itself, so the recovery state has a signature and
`listMicrochipBootloaders` is the question. It is **deliberately a second predicate rather than a
wider `isHarmony`**: that one gates `openHarmony`, and a bootloader speaks a different protocol
entirely, so widening it would let this library open a device and send it commands it cannot answer.
A test asserts the two are disjoint across the whole Harmony product range. The name says Microchip
and not Harmony because the identity is a stock one, so a hit means a device in that state and not a
model. What it is for is telling "the remote went into recovery" from "nothing is plugged in", which
is the difference between a bench measurement and a shrug. `packages/usb/test/transport/hardware.test.ts` is
the only test that touches USB, and it skips rather than passes when nothing is attached. Every test
in it is gated on `HARMONY_HARDWARE_TESTS=1`, so a routine `make ts` asks nothing of the bus: its two
enumeration tests only look, and the rest open the device and send read commands. Each test
asks for **its own model** by product id, so a Harmony One and a Harmony 600 can be attached at once
and one session covers both architectures. Exactly one of that model, though: two Harmony Ones
enumerate identically and `openHarmony` refuses an ambiguous selector rather than guessing.

**The test runner is Node's own, not `vitest`.** Node 24 strips the types and runs a `.ts` test
file directly, so the dependency tree is `typescript` plus `@types/node` and nothing else, where
`vitest` brings 71 packages including a CSS toolchain. Two consequences that are enforced rather
than remembered: `erasableSyntaxOnly` is on, so no enums, namespaces or parameter properties, and
`node:test` cannot skip from inside a test, so `packages/lab` hands back a skip option
(`skipUnless`) that the test declares up front.

**Every npm dependency is pinned to an exact version. No `^`, no `~`, ever**, in any
`package.json` in the workspace, and that includes transitive additions. FreeHarmony inherits the
rule rather than being bound by this file. A range means the bytes that get installed are decided by whoever
published last, not by whoever reviewed the change; a lock file narrows that window but does not
close it, since any `pnpm add` or lock refresh silently moves the range. Pinning makes a
dependency update a diff someone has to approve. `pnpm-lock.yaml` is committed as well, so the
transitive tree is pinned too.

Never add a dependency without checking what it pulls in: `make audit` is the floor, not the
check. `vitest` was rejected on exactly this basis, and `node-hid` was accepted after looking
(two dependencies, `node-addon-api` and `pkg-prebuilds`).

**`playwright` is a dev dependency of `packages/bench` and its browser download is not approved**,
which is the arrangement to keep: the npm side is two packages, `playwright` and `playwright-core`, and
`pnpm-workspace.yaml` deliberately does not allow its install script, so nothing is fetched at install
time. `packages/bench/test/instrument/page.test.ts` drives the Chrome that is already on the machine and skips
where there is none. Approving the download would be a separate decision, and the test does not need
it.

The library:

```
harmony/pic18/isa.py       THE opcode table and decoder. Single source of truth.
harmony/pic18/disasm.py    text formatting, SFR names, bank and ADSHR tracking
harmony/pic18/trace.py     find every access to a data address, and every call to a routine
harmony/pic18/chains.py    decode an XORLW switch chain, whose literals are not its cases
harmony/pic18/loadaddr.py  determine the base address of an unknown image
harmony/firmware.py        image header, checksum, size recovery from truncated dumps
harmony/gspm.py            the config container
harmony/ezfile.py          .hfw / EZUp / EZHex readers, and the Data.xml scrubber
harmony/usbdesc.py         find and decode the USB descriptor block in an image
```

**Never add a second opcode table.** Everything decodes through `isa.py`. The reason is in
its docstring: two tools once carried diverging copies and both produced readable but wrong
listings. If a mnemonic is missing, add it there and assert its encoding in
`tests/firmware/test_isa.py`.

**The rule is about derivations and not only about that table**, and it was broken inside the
TypeScript codec on 10 August 2026 without anything failing: `emit.ts` and `edit.ts` each derived
base slot 3's day of week, with a different spelling of the same epoch and a different parser for the
same string, both correct. **Two right copies is the state that precedes two diverging ones**, and no
test can see it, so it is caught by looking. A field's encoder lives next to its decoder, once:
`clockRecordFields` beside `clockRecord` in `packages/config/src/container/clock.ts`, with a test that walks the
corpus asserting they invert.

**When two copies are found already disagreeing, the disagreement is the finding, and it gets measured
before either copy is touched.** This was got wrong on 13 August 2026 and calling it unacceptable was right:
two infrared frame decoders differed on 100 records of one config, and the losing one was
deleted on the strength of its **provenance**, that only the other had ever been checked against a
catalogue outside the code. The measurement came afterwards, prompted by a question, and it happened to agree.
That is luck and not method: had it gone the other way, the correct decoder and the evidence against the
broken one would have gone in one commit. A disagreement between two independent implementations is the
most informative signal this repository produces, which is what the golden vectors exist to manufacture,
so destroying half of it is the one response that cannot be right. The order is: reproduce the
disagreement on the same inputs, find an **external** answer, say which copy was wrong **and why**, and
only then remove one. The why is not optional either, because it is what stops the same mistake being
written again: the decoder that was removed measured the wrong half of a mark and space pair and dropped
the last bit of every pulse width code, and `irframe.ts` had that lesson in its own docstring.

**Never delete a test unless the thing it tests has left the repository.** A rule taken on 13 August
2026, and it is narrower than it sounds on purpose: a test whose claim has been refuted is rewritten to
state what is true, a test whose title overclaims is renamed, a test that cannot fail is given a body
that can, and a test whose subject moved to the other language moves with it. What none of those is, is
deletion. The only case that justifies removing one outright is that the code it exercises is gone, and
then the commit says which code and why it went.

Two things this rules out that had looked reasonable. **A test that reduces to algebra is not therefore
worthless**, it is a test with the wrong body: `without the seed nothing matches, which is what pins
0x4321` was dropped on 13 August 2026 because its assertion reduced to `SEED != 0`, and the right answer
was to solve the seed out of one container and assert it equals `0x4321`, which is a measurement and can
fail. And **a test does not go away because its implementation is about to**: measure first, per the rule
above, because the test is often the only thing that can tell you which of two implementations to keep.

When something new is confirmed, four things happen together:

1. the **structured fact** goes in `reference/config-format/README.md`, which is what other tools consume
2. the **reasoning and evidence** goes in `archive/findings.md`, which is why it is believed
3. a **regression test** goes in `tests/`, which is what stops it silently rotting
4. **everything that summarised the old answer gets swept**, which is what stops the rest of the
   documents drifting away from it

Step 3 is not optional. The analysis here is AI-produced and published as such, so a claim
that is not executable is only an assertion.

**Step 4 was added on 8 August 2026 after an audit found eleven places where the documents
contradicted the code.** `archive/findings.md` had not drifted at all, because every section in it
carries step 3; the documents that summarise it had, because a summary is a copy of a fact with no
test. So the copies are executable now, and `make facts` is the check:

* a number quoted in prose carries a marker naming the fact it states,
  `22846<!--fact:screen_programs-->`, invisible when rendered. `tools/facts.py` recomputes it from
  the corpus, `make facts-write` updates every copy, and `--list` shows what is available.
* a claim that a finding kills goes into `archive/superseded.md` **in the same commit**, and the
  check then refuses that wording anywhere outside a correction. Quoting a dead claim in order to
  refute it is what `<!--superseded-->` on the line is for.
* **the phrase half reads the source too**, `.ts` and `.py`, since section 139. It walked `*.md` alone,
  so a comment restating a dead reading was unguarded, which is the half that matters more: a stale
  document misleads a reader and a stale comment misleads whoever edits the reader beside it. Twenty
  hits the day it was switched on, two of them written that morning by the commit that superseded them.
  **In source only the explicit token counts**, because every JSDoc line opens with `*` and the checker
  reads that as a markdown bullet, so allowing the structural forms there passes anything in
  `packages/`.

It runs in `make all` and in the pre-commit hook, so a document that contradicts the code cannot be
committed. The numeric half needs a lab and skips cleanly without one; the phrase half is pure text
and always runs, because a fresh clone with no lab still has to be protected by it.

## How the reference is kept

`reference/README.md` is the website's front page and talks to a reader; this is the part of the
convention only a writer needs. Moved here from that page, which talked about folders a reader of the
website never sees.

**Every model folder holds the same ten files**, `README.md`, `hardware.md`, `keys.md`, `display.md`,
`features.md`, `behaviour.md`, `memory.md`, `firmware.md`, `usb.md` and `misc.md`, including a model where a
file says little, because a missing file reads as "nothing known" and an empty section that says "not
checked" reads as what it is. `packages/silhouettes/test/remotes.test.ts` fails when a folder holds anything
else.

**What several models share goes in the architecture folder once**, above all the memory map and the
firmware, and the model folders link to it and state only how they differ. An architecture folder is named
for the models it covers rather than for its number, since the number is this project's handle and means
nothing on the desk; its README says which number it is. The Harmony Touch's number is disputed, so its
folder is named for the generation and says why.

**A remote's drawing is shown on the website beside every page of that remote**, above the contents in the
right hand column and at most 380 pixels tall, by `tools/site/hooks.py` and the one theme override in
`tools/site/overrides/`. So a page does not embed the drawing itself; `keys.md` links the file.

**The footnote labels**, the only forms there are, plan 009 section 4:

| label | where the argument is | the definition links to |
|---|---|---|
| `[^s424]` | section 424 of the findings archive, `archive/findings.md` | that section |
| `[^s424b]` | the same section, backing a fact of a second kind on the same page | that section |
| `[^d25]` | a choice this project made, decision 25 in `archive/decisions.md` | that decision |
| `[^t-name]` | established after the findings archive froze, argued in the header of the test that holds it | that test file |
| `[^x-name]` | a public outside source with no archive section, such as a repair shop's procedure | its public address |
| `[^unchecked]` | nowhere: nobody has established it | nothing |

A label may be used several times on a page and is defined once, in order of first use. One footnote names
one section, so a fact resting on two carries two footnotes. A definition reads, on a model page:

```
[^s136]: Stated by Logitech, by their service. [Section 136](../../../archive/findings.md#s136)
```

The evidence words that open a definition are listed for readers on `reference/README.md`; `x` labels
take "Stated by a third party", `d` labels "Chosen by this project" and `[^unchecked]` "Not checked".

**Generated blocks.** Some facts already live in code, and those are generated into the documents rather
than typed: the skin table and capability fields of `packages/base/src/models.ts`, the key list and measured
scan codes of the drawing in `packages/silhouettes`, the screen raster in `packages/config/src/screens/render.ts`,
the product id in `packages/remote/src/read.ts`, and the memory constants and write lists in
`packages/usb/src/rails.ts`, `protocol.ts` and `settings.ts`. A generated block sits between two markers:

```
<!-- generated:keys -->
... owned by the generator ...
<!-- /generated -->
```

Text outside the markers is hand written and never touched. `packages/silhouettes/bin/remotes.ts` is the
generator; it keeps the list of model and architecture folders and which block goes in which file.
`make remote-reference` checks every block against the code and `make remote-reference-write` rewrites
them; the check also runs in `packages/silhouettes/test/remotes.test.ts`. To change a generated fact,
change the code it comes from and run the write target. The names are `remote-reference` rather than
`remotes` because `make remotes` already lists the remotes attached to this machine.

## Commands

The project skills carry the rituals that are easy to half-perform, and three of them exist
because the guidance was too long to keep in this file. Among them (this said "eleven" until
`archive/todo/todo-sequence.md` 7.3.9, with more than that in `.claude/skills/`, which is the list):

* **`trace-section`**, the method for labelling a config section by finding the firmware code
  that consumes its pointer, with the pitfalls that have already cost time here.
* **`draw-a-diagram`**, the rule that a generated picture is laid out by graphviz and never by a
  layout engine of ours, with the two failures of 30 August 2026 that produced it: a line drawn
  through the midpoint between its ends runs through any box that sits between them, and the fix for
  that reported itself complete while a check still found four crossings. It also holds the port
  trick, which is what puts a relation line on the attribute that defines it.
* **`draw-remote`**, how a model's front face is traced from Logitech's own documentation into
  `packages/silhouettes`, carrying the objection Danny overruled on 21 August 2026 and the
  measurement that outweighed it. It had no entry here while this list claimed to name ten, which is
  a partial list wearing a complete one's label.
* **`finding`**, the verification gate plus the four places a confirmed fact must land, the
  convention for correcting an earlier claim in place, and since 29 August 2026 the three rules
  about the shape of an assertion that used to sit under "Verification standard" here.
  **Since 6 September 2026 it also carries two reviewers**, run on the whole diff before the commit:
  one re-measures blind without our answer, the other audits every figure's granularity and every
  comparative word against the corpus. The second is the one that earns its keep, because the gate
  covers the claim a session knows it is making and the errors ride alongside it.
  `bin/finding-gate-hook.py` is what makes the skill fire without being remembered.
* **`probe-remote`**, how to measure a connected remote read only: the rails, which enumeration
  commands actually work on this machine, and where a hardware number has to land. **It also holds the
  gate in front of an experiment**: before sending a packet to learn a format rather than to check one,
  check Logitech's own client and the firmware, and write down which. Added 28 August 2026 after six
  rounds of hardware guessed a framing that sat in one function of the mirrored client, section 200.
  The failure mode is momentum rather than ignorance, so the trigger is the **act** of experimenting
  and not the subject being worked on.
* **`onboarding-a-remote`**, everything that happens when a remote joins the bench, in order: the
  prediction committed before the read, enumeration without opening, the identity recorded into the lab, the
  reads per family with their commands, every read filed and registered, the test notes, the tests, the
  public reference, the code tables and the drawing a person supplies, the per remote skill and checklist,
  and what is a decision rather than onboarding. Derived from how the earlier remotes were added, each step
  naming the remotes it was established on.
* **`code-navigation`**, ask the language index rather than grepping for a symbol, with the two
  pitfalls that make it worse than grep when they are not known: the IDE does not index Python and
  answers anyway, from the directory, and the reply's `resolvedSymbol` is what says so.
* **`code-style`**, how new TypeScript is laid out where no tool decides it: blank lines as paragraphs,
  where a long line breaks, destructuring and the options object. It holds for new and edited statements
  and for every file under a package's `examples/`, and existing code is never reflowed to match it.
* **`how-a-harmony-works`**, the operating concept of the product, and the rule that a corpus
  measurement cannot answer a question about behaviour. Read before designing anything.
* **`status-report`**, how to say where the work stands: short, plain, one concrete example
  with real numbers, where that puts us in `todo.md`, and one next step so that "doe maar" is a
  complete answer. It carries a good example and a bad one, because the bad one is what gets written by
  default.
* **`writing-a-config`**, every rail a config writer must respect and the evidence behind each,
  which is what the table under "Rails a writer will have to respect" points at. Invoke it before
  changing any byte of a container, not after: each rail is a way to produce a file the remote
  accepts and mishandles, and one of them hung a Harmony One three times out of three, each time
needing the batteries out.
* **`code-for-a-family`**, plan 007's family split kept at the moment build code is written: four
  questions before writing (which family a fact is about, where it goes, whether shared code asks its
  family or tests the remote, whether the other family's half is stated) and a check over the diff for a
  new architecture test or an import across families. Written on 15 October 2026 after two such slips in
  one stretch of the Harmony One's track, both caught by reading along rather than by the code.
* **`architecture`**, where code goes and what each package may reach, plan 013 and decision 31: the
  packages bottom up and their dependency direction, the two kinds of family chosen by model, the
  codec's folders, a codec core that loads anywhere and reads with no resource, explicit public
  surfaces with the write paths on write subpaths, the test kit and the lab kept out of what a product
  loads, one reader for every script, experiments beside their scripts, names by subject, and where a
  new model goes, with the test that holds each rule. Load it before adding a package, a module, a
  public name, a subpath, a dependency, a script or an experiment. Written in `archive/todo/todo-sequence.md` 7.3.9 with the
  checks it names: `packages/lab/test/dependencies.test.ts` holds the dependencies between packages,
  what a library's `src` loads and reaches, the test kit and the lab; `packages/config/test/package/generic.test.ts`
  every family's folder; `packages/base/test/bytes.test.ts` the one byte comparison; and
  `tests/project/test_toolchain.py` the `experiments` folders and names by subject.
* **`recovering-a-remote`**, what a restore consists of per architecture: safe mode, the
  bootloader, the flash programmer, the EEPROM latch and the write protect interlock. Invoke it
  before planning a write and before entering safe mode on any model, since on a Harmony 525 that is
  a one way door.
* **`myharmony-service`**, how to talk to Logitech's live services, both of them: the configuration
  service and the **software update service** that serves firmware, plus the hidden recovery screen in
  each client that is how the second one was found. The instrument in the lab, the two
  accounts and what each holds, the named doors in front of every write, and the traps already met,
  starting with the read that is secretly a compile. Written on 27 August 2026 after a session had to
  be reminded of all of it.

`probe-remote` also holds what a bench session does to a remote, measured, which moved out of "Never
write to a remote" on 29 August 2026: the odd read hazard's mechanism, the three-of-three control
showing a clean session strands nothing, the reset a hang ends in, and the parked stranding with its
three dead leads.

```
make test          run the suite; image-backed tests need a lab directory, and the firmware images
                   archive.org holds a folder named by FIRMWARE_PATH or `make firmware`
make test-nolab    the suite against a nonexistent lab: it must skip, never assert
make test-partial  the suite against a lab holding one sample: no test may report a pass having
                   skipped some of its own samples. The half test-nolab cannot see, since there it
                   is passing that is the bug
make test-verbose  one line per test
make lint          byte-compile everything
make pyright       the Python type checks, at the level pyrightconfig.json argues for. Skips with a
                   note where pyright is absent, since a Python 3 install is still the floor here
make prose         check documents for em-dashes and en-dashes
make facts         check the documents against the code; facts-write fixes the numbers
make corpus        inventory the dumps, and flag the undescribed ones
make lab-check     what the lab register already says about a path, PATH_ARG=<lab path>. Run it on
                   the directory about to be opened, not on the topic: **eight** digs have
                   re-derived something the lab held, and the last two happened in the session that
                   fixed the sixth, each having checked the paths it meant to open and then followed
                   a name into one it had not, sections 209 and 213
make lab-progress  where the lab excavation stands, per want list tag of `archive/lab-excavation.md`,
                   recomputed from the register, so that no document has to carry a count of it
make ghidra        build or refresh the Ghidra project
make firmware      fetch the firmware files and images archive.org holds into a cache outside the
                   tracked tree, each checked against the SHA-256 packages/lab/firmware-archive.json
                   records, for a run given no FIRMWARE_PATH; FIRMWARE_ARGS=--file <name> fetches one
make device-catalog  fetch the sample of the infrared catalogue the tests read from GitHub into a cache
                   outside the tracked tree, each file checked against the SHA-256
                   packages/lab/ir-archive-sample.sha256 lists, for a run given no DEVICE_CATALOG_PATH
make inputs        what all and full do before any test: use the folder FIRMWARE_PATH names and the
                   checkout DEVICE_CATALOG_PATH names, else fetch into each cache what it lacks, else stop
                   with an error naming the variable, so a whole run never passes by skipping;
                   packages/lab/src/inputs.ts lists the inputs. test-nolab and test-partial skip it,
                   since a fresh clone with nothing fetched is what they measure
make ts            typecheck and test the TypeScript packages, the slow tier included
make ts-test       the TypeScript tests without the slow tier, `slow()` in packages/lab, and each family's
                   per compile tests on its pair, `sampled()`: what a step runs
make ts-test-all   all of them, the slow tier's corpus wide compositions and family censuses included,
                   and every compile of each family: before a push
make ts-typecheck  the TypeScript typecheck of every package alone, which `make ts` runs before the
                   tests; the test runner strips types and does not check them, so both are wanted
make audit         check the npm dependency tree for known vulnerabilities
make release-pack  compile base, usb, codec, corpus and silhouettes to JavaScript with declarations, stage each
                   as the folder its tarball is made from (compiled code, the codec's fonts, the licence, a
                   manifest generated at this moment) and pack them into release/tarballs, which git ignores.
                   Prints each tarball with size, SHA-256 and files. Publishes nothing: every committed
                   package.json stays private. RELEASE_ARGS=--dry-run lists and packs nothing
make release-check install those tarballs offline into a throwaway project, load every subpath, type check an
                   import of each, and refuse a test, fixture, script, map or var file in a tarball. In
                   `make full`, not in `make all`. Covers everything but the native HID binding
make hooks         install .githooks/pre-commit, once per clone
make golden        compare the golden vectors; golden-write regenerates them. Since section 139
                   they carry the infrared header reading, which is what caught the two codecs
                   disagreeing about 328 block pointers with every test on both sides passing
make coverage      byte accounting per sample, the M2 progress number; COVERAGE_ARGS=--detail
make emit          how much of each sample the emitter puts back, and whether it round trips
make growth        what a length change would move, per sample: addresses stated, positions implied,
                   and the cost of making room in three places. GROWTH_ARGS=--detail
make reading       the step 6 depth number, meaning against placement; READING_ARGS=--detail
make text          how much on screen text reads back as characters; TEXT_ARGS=--detail
make emitcheck     build a code from a name and a number out of Logitech's catalogue and ask their own
                   analyser to read it back, which is the closed loop for writing infrared. Needs the
                   network and their credentials, never in `make all`. EMITCHECK_ARGS=--limit 40, and
                   `--only <family>` plus `--per-family N`, because without a filter the budget goes on
                   families settled weeks ago in whatever order the census happened to walk them
make myharmony-model
                   check the drawn model against reference/logitech/data-model/model.json, the diagram and the
                   entity listing both. MYHARMONY_ARGS=--write regenerates them. No lab, no network
make model-pdf     reference/logitech/data-model/model.md as a PDF, diagram drawn in, for reading outside a
                   terminal. Graphviz lays the diagram out, Chrome sets the document. A build
                   product, gitignored
make model-diagram the entity diagram alone as a one page PDF beside the .mmd, laid out by
                   graphviz, which sizes the sheet to the graph so nothing is paged or cut. Every
                   relation line leaves the **attribute that defines it** rather than the box, which
                   is what graphviz calls a port. Also a build product. **This needs `dot`**,
                   `brew install graphviz`, and there is deliberately no fallback layout: the tool
                   drew its own until 30 August 2026, and a hand written layout engine kept beside a
                   real one is two copies of the same derivation with the unwatched copy rotting
make model-cluster one cluster of the data model drawn as a PDF the way `make model-pdf` draws the
                   whole, CLUSTER=core|activity|buttons|catalogue, a row of `CLUSTERS` in the tool;
                   `make model-activity` is the activity cluster alone
make catalogue     what Logitech's device catalogue says about the devices our own configs drive:
                   which device each group is, and the command name behind every button. Needs the
                   archive checkout and the lab, no network, and deliberately not in `make all`, since
                   it is a ten second full pass over 54610 files. CATALOGUE_ARGS=--detail
make catalogue-raw pull the archive checkout DEVICE_CATALOG_PATH names, fetch its newest raw release when
                   the SHA256SUMS in its raw/ folder differ, and derive from the 5.5 GB capture a seekable
                   copy, an index and a side file of the fields the archive drops, into raw/derived/. About four minutes when it derives.
                   **Never print a raw line or a whole device**: one line is up to 35000 tokens.
                   Not in `make all`. CATALOGUE_RAW_ARGS=--force, --no-pull, --offline
make archive-sample  check the cached sample of the infrared archive, the files the tests read in place
                   of the checkout, against its list of paths and checksums.
                   ARCHIVE_SAMPLE_ARGS=--take copies what the list names out of the checkout and refuses
                   a checkout at another release; --take --repin moves the sample to that release.
                   Needs the lab, and the checkout only to take
make archive-measure  the measurements over the whole archive, the `*.measure.ts` files beside the
                   tests, each bound to the release it was taken at. Needs the checkout and the lab,
                   minutes of a full pass, never in `make all` and never run by the tests
make protocols     what rhythm each protocol family uses, measured off the corpus against the family
                   names Logitech's analyser gave it, and the table that turns a code stated as a name
                   and a number into pulses. --write regenerates it. Needs a lab, no network
make prontocheck   our own waveforms against the ones the archive's renderer produced for every command in
                   their catalogue, both sections of a Pronto string, sections 230 to 232. Two million commands
                   in about forty seconds, needs the public archive checkout and no network and no lab,
                   and it is the strongest check the infrared encoder gets: everything else that judges
                   it is 3017 corpus codes or 35 measured families. PRONTOCHECK_ARGS=--codesets 400 for
                   a sample, --only '<family>' --detail to see one family's disagreements in full. Not
                   in `make all`, since a fresh clone has no archive
make composecensus which of the archive's commands the catalogue composer writes and why it refuses the
                   rest, by family and by reason, beside the verdict of the rhythm table alone. The
                   composer's own test over the archive, todo-logitech chapter P2, judged per
                   device since section 348. Needs the archive checkout, no lab and no network, about
                   forty seconds. Not in `make all`. Run as `node packages/config/bin/composecensus.ts
                   --families` it also lists, family by family, the commands whose code the family's
                   name cannot read and how many of them write, section 359. It prints the two classes
                   of section 361 too, a family spelt otherwise than its definition and a code the
                   family's whole table block does not take, and how many of each write now
make infrared-census  the infrared records of the lab's configurations counted, each container once by the
                   SHA-256 of its payload: how each record reads, whether it comes back whole written again and
                   joined, what a kept code holds beyond one run, and the takeover's devices with few numbers.
                   The one source of the lab wide totals the documents quote, each quoted with its moment, since
                   the lab gains images; no test asserts one. Needs the lab, no network, a minute or so. Not in
                   `make all`. INFRARED_CENSUS_ARGS=--detail for each total per architecture
make takeover-census  every configuration Logitech's software built that the lab holds, on the release's models
                   built from a document, taken over, built and held beside the original by behaviour,
                   decision 51: per activity what its start switches, what each key, step and screen entry
                   sends, and per device in device mode each key and screen entry. Twice, every device on
                   its own codes and a catalogue device chosen where the archive checkout names one. Counts
                   what does not build by class and every class of difference with an example. The
                   comparison is `bin/takeoverbehaviour.ts`, shared with `takeoverkept.test.ts`. Needs the
                   lab, the checkout for the second run, no network; a build per configuration and run,
                   so many minutes. Not in `make all`. TAKEOVER_CENSUS_ARGS=--model 'Harmony 650' --limit 2
                   for a quick look, --detail for a line per configuration, --report <file> outside the
                   repository for a copy of the output
make analyze       ask Logitech's own analyser what a code in the corpus is and compare it with ours,
                   which is the only second opinion available on `irframe.ts` for a code no calibration
                   account generated. Needs MYHARMONY_EMAIL and MYHARMONY_PASSWORD, or the lab's
                   work/myharmony/credentials.env, and refuses without them. Never in `make all`. ANALYZE_ARGS=--config h600_config --limit 25
make render        draw a config's screens as PNG files, into the lab and never into the repository.
                   RENDER_ARGS=--config one_config --page 45, or --sheet for every page, or
                   --undrawn to paint the pixels nothing reached. The check that fails differently
                   from every other one here, since a reader test cannot see a label half a row out
make activities    which activity each key starts and which drawn label is its name, per model
make devices       which devices a config drives, what each is called and which route named it
make alphabets     regenerate the glyph shape table from the hand read seeds; ALPHABETS_ARGS=--write
make oxanium-alphabet
                   check src/screens/oxaniumalphabet.ts, our own letters' alphabet computed from Oxanium and
                   written as data so the main entry reads a configuration with no font supplied, a
                   fix to archive/todo/todo-sequence.md 7.3.5; OXANIUM_ALPHABET_ARGS=--write regenerates it. No lab
make remotes       list attached remotes, enumeration only, opens nothing. Four buckets, and the
                   three extra ones exist because each was once invisible or once wrongly claimed. A
                   device in a Microchip bootloader is reported separately, which is what a Harmony
                   in recovery looks like, since filtering on Logitech's vendor id alone made that
                   state indistinguishable from an empty bus. The **file based** family is reported
                   separately the other way round: those are Harmonys, they are inside the product
                   range, and this library cannot drive them, so openHarmony refuses them while this
                   still says they are there, section 193. And the **tunnelled** family is the same
                   shape found the same way, section 207: the Harmony 890 platform and the two beside
                   it carry a datagram protocol over USB rather than this command set, so they are
                   reported and refused, where they used to be claimed as openable
make remote-reference
                   check the generated blocks in reference/remotes/ and reference/architectures/
                   against the code they come from, naming the file and block that drifted.
                   remote-reference-write rewrites them. Not called `remotes`, which is taken by
                   the line above. No lab, no network
make api-reference
                   check the SDK's pages, reference/sdk/, against what the five packages' sources and
                   the guide's examples generate, naming each page that differs;
                   api-reference-write rewrites them. No lab, no network, no remote
make sdk-diagrams  check the SDK overview's drawings, reference/sdk/diagrams/, against the packages'
                   sources; sdk-diagrams-write writes the DOT sources and draws again each SVG whose
                   source changed, which needs graphviz. No lab, no network, no remote
make requirements  read every test's proofs and check what they and the statuses written in
                   packages/base/src/requirements.ts generate: packages/base/src/proofs.ts,
                   docs/remote-requirements.md but its introduction, docs/remote-requirements-evidence.md,
                   docs/release-notes.md and the fourteen bench checklists in todo/; requirements-write rewrites them. No lab,
                   no network, no remote
make page          drive the bench page in the Chrome already installed, which is what checks the
                   page rather than the routes. Gated on HARMONY_PAGE_TESTS=1 and skips with no
                   Chrome, because playwright's browser download is deliberately not approved
make bench         start the bench instrument on 127.0.0.1:8731, Ctrl-C to stop. It also inspects a
                   config the lab already holds, with no remote attached: devices, activities, and
                   what each button sends including the repeat interval of a held key, plus the
                   **drawn screen** of any page beside the keys that page binds, `GET /api/screen`,
                   made out of the bytes per request rather than read off disk. **`/ir.html` is
                   the infrared monitor**, which starts the Flirc's own listener when the page
                   opens: a test written in packages/bench/irtests is performed at the bench, step
                   by step, and its run lands in the lab's reads/ for a session to compare against
                   what the configuration says it sends. Firmware 4.9.7 of the Flirc dropped the
                   long Denon codes without a trace and 4.10.7 reports them, so check its version
                   before blaming a remote for a silent step. **A bench test step can learn a
                   code** on the bench Harmony 650, its `learn` naming the unit, the sender, the
                   command and the number the Flirc should hear: the step shows Start learning on
                   `/ir.html` and its run file holds the learn beside the step's frames, decision
                   61. **`/learn.html` learns a code** outside a test. Both learn only in a bench
                   started with the learn rail's two switches:
                   `HARMONY_ENABLE_WRITES=1 HARMONY_LEARN=1 make bench`. Started without them the
                   pages say so and offer no learn. A code is kept once two presses agree, so the
                   page asks for the key at least twice, each time after a wait; no replug is
                   needed between learns
make probe         structural report about an attached remote; PROBE_ARGS=--file <config>
make watch-columns report the keypad column of every key pressed on an attached remote, read only and
                   long running, so not in `make all`; WATCH_ARGS=--product 0xc122. A remote on USB
                   does not run its keypad scan, so the column is the quarter of the key code that
                   cable gives, `packages/usb/bin/watch-columns.ts`
make site          build the reference website into site/, strict: any broken link, anchor or page
                   missing from the navigation fails it. SITE_STRICT=false prints the same warnings
                   and builds anyway, for as long as archive/todo/todo-reference.md chapters 3 and 4 run. Its
                   environment is made once under ~/.cache, never inside the checkout
make site-offline  the same site with every link an explicit .html file and the search index inlined,
                   so site/index.html opens in a browser straight from disk with no server
make all           the everyday run: inputs first, then the checks, the repository's rules (tests/project),
                   test-rails and the TypeScript tests
make test-rails    the nine Python files that read a source of packages/usb and hold a number in it to the
                   firmware or to Logitech's client: the write rails, the protocol, the write commands, the
                   paths never opened
make full          inputs, all, and the whole Python suite with test-nolab and test-partial: after a change to the
                   research tooling or the lab, and before a release
```

```
tools/ezextract.py     <file> [--list] [--out DIR] [--split] [--metadata]
tools/gspm_parse.py    <file> [--json]
tools/ir_extract.py    <file> [--json] [--pulses]   the infrared database, grouped
tools/screen_dump.py   <file> [--json] [--all]      the screen language programs, disassembled
tools/pic18_disasm.py  <file> <base> <addr> <count> [--part 4550]
tools/pic18_trace.py   <file> <base> <addr> [<addr> ...]
tools/pic18_xref.py    <file> <base> <code_addr> [<code_addr> ...]
tools/corpus.py        [lab_directory] [--json]
tools/lab_register.py  <lab path>   which register rows bear on a path, ancestors and descendants
tools/golden.py        [--write]   golden vectors for the Python/TypeScript comparison
tools/facts.py         [--write] [--list]   the document checks behind `make facts`
tools/reference_guards.py [--counts] [--pin]   the five guards of reference/ (no bench, no person,
                       no copy of Logitech's database, footnotes well formed, links resolve), their
                       counts per folder, and --pin to shrink the list tests/project/test_reference.py holds
tools/archive_digest.py [--write]   print the digest of the freeze of `archive/findings.md` and `archive/decisions.md`,
                       and with `--write` add the allowed anchors and correct the link targets of moved
                       files: the one script allowed to touch them. The digest removes the anchors and
                       blanks every link target, so what is left is the archive's wording
tools/_bootstrap.py    imported by the wrappers above, not run: puts `src/` on the path so they work
                       without installation
tools/usbdesc.py       <file> <base> [--raw] [--json]
tools/usbprobe.py      [--json]   reads a CONNECTED remote, enumeration only, needs pyusb
node packages/usb/bin/list-remotes.ts    the same question over HID, also enumeration only
node packages/config/bin/build-recipe.ts --setup <recipe.json> --out <file or folder> --built-at <time> [--archive <checkout> | --no-archive] [--account <file>]
                       build a configuration from a recipe alone, `buildFromRecipe`, for whichever
                       remote the recipe names: a file for a compiled family, or for a Harmony Touch a
                       folder of its six documents and its pictures. The archive is needed only for a
                       device the recipe does not carry. Opens no remote; sending is the write scripts'
                       work, behind their rails. It is how a test setup is built for a bench run.
node packages/config/bin/carry-codes.ts --setup <recipe.json> --out <recipe.json> [--archive <checkout>]
                       copy every device's definition and the protocol definitions its commands use out
                       of the infrared archive into the recipe, so a build of that copy needs no
                       archive. Opens no remote.
node packages/config/bin/compare-setup.ts --a <config> --b <config> [--records] [--menu-order]
                       two configurations of the same setup compared by what a person sees and hears:
                       every key and screen item in every activity, device mode and the idle state,
                       the differences grouped by kind. Record level differences are counted and only
                       listed with `--records`. It is how our build is held against Logitech's compile
                       of the same setup.
node packages/config/bin/compose-device.ts --in <config> --out <file> --manufacturer <m> --model <m> --label <name> --commands <list>
                       put a device out of Logitech's catalogue into a configuration, screen page and
                       all, and print every check to read before the result goes near a remote, the
                       number of erase blocks it would cost included. It is the checklist's phase 9 in
                       one command, `docs/adding-a-device.md`. Writes a file and nothing else.
node packages/config/bin/compose-activity.ts --in <config> --out <file> --label <name> --targets <list> [--keys <list> | --roles <list>]
                       the same job for an activity: keypad map, state transitions and menu row, from
                       keys or from roles the way Logitech's compiler builds one, with every check
                       printed. It refuses to write an activity without both halves, what the remote
                       runs and what starts it. Writes a file and nothing else.
node packages/config/bin/compose-no-screen-setup.ts --donor <config> --setup <recipe.json> --out <file> [--take-out <names>]
node packages/config/bin/compose-no-screen-setup.ts --from-nothing --setup <recipe.json> --keys <keys> --out <file>
                       a whole setup composed as a Harmony 300 or 350 configuration, onto a donor with
                       some of its devices taken out, or from nothing. Writes a file for the write
                       scripts to install.
node packages/config/bin/empty-no-screen.ts --out <file> [--skin 104] [--built-at <time>]
                       the Harmony 300 or 350 configuration with no device and no activity, built from
                       nothing: no Logitech file, no setup, no archive.
node packages/config/bin/empty-one.ts --out <file> [--built-at <time>] [--setup <recipe.json>] [--screens <directory>]
                       the empty Harmony One built from nothing and written to a file, with its screens
                       drawn to look at before it goes near a remote; with `--setup` a setup composed
                       onto it.
node packages/config/bin/rebase.ts --in <config> --base 0x30000 --out <file>
                       link a container for another flash address, `rebase` in `relocate.ts`: prints how
                       many fields moved and any that name flash outside the new base, and refuses a
                       result that does not parse there. Writes a file and nothing else.
node packages/config/bin/set-delay.ts --in <config> --group 0 --tenths 100 --out <file>
                       write a container with one device's power on delay changed, in every copy a key
                       reaches, for the write path to install. The smallest end to end exercise of
                       the editor: no length change, trailer checksum recomputed by `applyEdits`.
node packages/config/bin/set-timer.ts --in <config> --timer 1 --seconds 20 --out <file>
                       the same shape for one timer's duration, which is where a Harmony 600, 650 or
                       700's `GlowTime`, the screen light, lands. A duration the firmware would clamp
                       is refused rather than written.
node packages/config/bin/skip-tour.ts --in <config> --out <file>
                       write a container whose ten screen introduction tour is skipped, which a Harmony
                       650 otherwise opens after every write and needs pressed through.
node packages/<name>/bin/<script>.ts --help   any script's usage, printed before it does anything
node packages/usb/bin/read-burst-probe.ts [--count 16384] [--stall-after N] [--stall-ms MS]
                       the positive control for a dropped chunk, section 223: read one window report
                       by report and optionally hold the process up in the middle, which makes the
                       host's USB library discard the oldest of its own queue. Reach for it before
                       calling an intermittent read failure unexplained, since the loss count is
                       predictable from the transfer rate and a queue depth of 31. All reads, and it
                       deliberately leaves the pipe dirty, so a failing run poisons the next one.
node packages/usb/bin/read-version-repeat.ts --label <unit> [--wait-for-plug] [--attempts 10] [--interval 2000]
                       the bare version request asked a fixed number of times at a fixed interval on
                       one connection, then again on a new one, every send, write duration and reply
                       journalled with its moment into the lab's reads/. With --wait-for-plug it is
                       started with the remote off the cable and counts from the moment it appears.
                       For telling a remote that stays silent for a while after its USB layer starts
                       from silence that follows the connection, transport.md. Its logic is
                       packages/usb/experiments/versionrepeat.ts. Opens the device, reads only.
node packages/usb/bin/read-window.ts --address 0x... [--count 16] [--compare 0x...]
                       read one window of external flash and print it, and optionally read a
                       second and say whether they are identical. For a question about a
                       specific address, which read-config.ts cannot answer. Opens the device.
node packages/usb/bin/read-identity.ts [--product 0xc121]
                       print a connected remote's version block: firmware, hardware, flash id,
                       architecture, **software type**, skin and platform, then the raw block with
                       the unidentified bytes labelled as such. One `GET_VERSION` and nothing else.
                       The field worth the trip is the software type, 0 running normally and 4 in
                       safe mode, since section 87 derived its safe mode column from the images
                       rather than from a remote. Opens the device.
node packages/usb/bin/read-ram.ts --address 0x... [--count 64] [--summary]
                       the same for data memory. Reach for this before believing a watcher's
                       silence: watch-keys reports changes, so it cannot tell a variable that
                       never moves from an address the remote does not serve, and on arch 9 it
                       is the second. --summary counts nonzero bytes, which is the question a
                       positive control asks. Opens the device.
node packages/usb/bin/read-battery.ts
                       ask a connected remote for its battery voltage, `READ_MISC` selector
                       `0x0C` detail 1, and print it in millivolts, high byte first. It also
                       reads detail 0 and the data memory byte it is built from, as an agreement
                       check. Refused on arch 9, whose executor answers only selector 1. First
                       sent to a Harmony 650, section 340. Opens the device.
node packages/usb/bin/watch-columns.ts --product 0xc122
                       report the keypad column of every key pressed on a connected remote, which is
                       what a remote on USB gives of a key press, `make watch-columns`. Reads only.
                       Opens the device.
node packages/usb/bin/read-file-identity.ts [--product 0xc12b] [--raw] [--record <label>]
                       read the identity of a remote in the **file based** family: open
                       `/sys/sysinfo` for reading, read it, close it. A different door from
                       `openHarmony`, which still refuses this family, with its own allow list of
                       four commands. **It reads on a Harmony Touch**,
                       fourteen fields including the architecture the remote itself states, sections
                       200 and 201. That paragraph said the open was refused for as long as the
                       framing was guessed. `--record h350` or `h300` also reads `/sys/guid` and
                       writes its two GUIDs to the lab's `units/<label>.txt`, the record the file
                       write path compares against; `/sys/guid` is the same identity block the
                       command family keeps in program memory. `--record touch` records a Harmony
                       Touch, which refuses `/sys/guid`: a digest of its identity file's
                       `serial_number`, `unitIdentityFromSerial`, refusing the empty serial a unit
                       with no manufacturing record states, `tests/harmony_touch/test_harmony_touch_serial.py`.
                       Reads only. Opens the device.
node packages/usb/bin/write-file-config.ts --unit h350 --config <file> --backup <file> [--commit] [--no-reboot]
                       write a configuration to a Harmony 350 or 300 through the file protocol,
                       `archive/todo/todo-compile-350.md` 1.6. Without `--commit` it reads the identity file,
                       `/sys/guid` and the configuration and says what a commit would do; a refusal
                       there is the one a commit would meet. `--commit` needs HARMONY_ENABLE_WRITES=1
                       **and** HARMONY_FILE_WRITE=1, and runs `writeFileConfig`, by way of
                       `writeFileFamilyConfiguration` since `archive/todo/todo-sequence.md` 7.3.10: the file system
                       reset, the open for writing (which erases the configuration before it is
                       answered), the chunks, the check, the flush, the close, a read back compared
                       byte for byte, and the reboot. A file read off a remote has its end marker put
                       back. Every line is journalled beside `--config`. Run on a bench Harmony 350 and 300,
                       `archive/test-notes/harmony-350.md`.
node packages/remote/bin/file-family-sync.ts --unit h350 --backup <file> --document <file> [--commit]
node packages/remote/bin/file-family-sync.ts --adopted <unit> --document <file> [--commit]
                       sync a document to a Harmony 350 or 300 through `syncDocument`, the function an
                       application calls: the recipe checked and built, and the file put on the remote
                       by `writeFileFamilyConfiguration`, the same run as `write-file-config.ts`. A
                       script of its own because the USB package may not reach `remote`. The unit is
                       one of `FILE_FAMILY_UNITS` with the lab's copy of what it holds, or the unit's
                       adoption record, which is replaced by the record a written sync returns.
                       Without `--commit` a dry run that reads only; `--commit` needs
                       HARMONY_ENABLE_WRITES=1 **and** HARMONY_FILE_WRITE=1. The document has to be in
                       the lab; the journal and the built configuration go beside it. Run on a bench Harmony
                       350 and 300, `archive/test-notes/harmony-350.md`.
node packages/usb/bin/touch-request.ts --request provisioning|confighash [--commit]
                       ask a Harmony Touch one of the two reads its request channel carries,
                       `archive/todo/todo-touch.md` 6.4. Without `--commit` it opens nothing and prints the reports
                       a commit would send. `--commit` needs HARMONY_ENABLE_WRITES=1 **and**
                       HARMONY_TOUCH_REQUESTS=1, since even a read is a write into `/sys/hlapi`, and the
                       lab's `units/touch.txt`; it opens a session through `touchsession.ts`, whose rail
                       is `assertTouchRequestAllowed` and whose route on the transport decodes the
                       request name off the bytes it sends, and keeps the answer in the lab's `reads/`.
                       Run on the bench Harmony Touch, `archive/test-notes/harmony-touch.md`.
node packages/usb/bin/touch-recover.ts --step abort|delete|reboot [--backup <lab folder>] [--commit]
                       send a Harmony Touch one step of the request rail's recovery tier, by hand,
                       after a write has gone wrong, decision 29: the abort of a sync, the delete of
                       every stored document, or the restart. One step per run, in that order, and
                       never chained: the restart answers 202 while a sync is marked running, and the
                       abort's answer never comes on a remote whose configuration task has ended.
                       Without `--commit` it opens nothing and prints the line, what the step does and
                       the reports. `--commit` needs HARMONY_ENABLE_WRITES=1, HARMONY_TOUCH_REQUESTS=1
                       **and** HARMONY_TOUCH_RECOVERY=1 and the lab's `units/touch.txt`; `delete`
                       also needs `--backup`, a lab folder holding a file, checked before anything
                       else. Keeps the answer in the lab's `reads/`. Run on the bench Harmony Touch, to recover a
                       sync by abort and restart, `archive/test-notes/harmony-touch.md`.
node packages/remote/bin/touch-read-back.ts [--clear] --document <name or address> [--commit]
                       read one stored document back off the bench Harmony Touch, decision 51, through
                       `readBackTouchDocument` in `src/touchreadback.ts`: a resource put that names one
                       of the six documents the lab's `adopted/touch.json` holds, with the tag it holds,
                       and carries no document, the document taken from the next request list and the
                       put cleared, the rail `touchReadBackOfLine` and the transport holding the line
                       until it is whole. `--clear` sends the clearing answer alone, the recovery a
                       read back that stopped after its put names. Without `--commit` it opens nothing
                       and prints the document, the steps and the flags, never the line or a tag.
                       `--commit` needs HARMONY_ENABLE_WRITES=1 **and** HARMONY_TOUCH_REQUESTS=1 and the
                       lab's `units/touch.txt`, and keeps every exchange and the document in the lab's
                       `reads/`. Run on the bench Harmony Touch, `archive/test-notes/harmony-touch.md`.
node packages/remote/bin/touch-file-transfer.ts --step state|on|index|file|off [--file <name>] [--commit]
                       one step of a staged try of the bench Harmony Touch's file transfer, decision 57,
                       the one request that returns a file's contents, for the stored pictures no other
                       route hands back: the test switch read (`state`), written 1 (`on`) and 0 (`off`),
                       the resources folder's index (`index`) and one file of it (`file`), through
                       `runTouchFileTransferStep` in `src/touchfiletransfer.ts` and the rails
                       `TOUCH_SWITCH_PATH` and `TOUCH_FILE_TRANSFER_REQUESTS`. One step per run, in that
                       order, never chained; the switch lasts across a restart, so a run that stops
                       with it on is ended by `--step off`, which fails loudly unless the switch reads
                       0. Without `--commit` it opens nothing. `--commit` of every step but `state`
                       needs HARMONY_ENABLE_WRITES=1, HARMONY_TOUCH_REQUESTS=1 **and**
                       HARMONY_TOUCH_FILE_TRANSFER=1 and the lab's `units/touch.txt`; it keeps every
                       exchange (the request, the answer's bytes as they arrived, the decoded text) in
                       the lab's `reads/` and prints lengths, the status and a picture's signature and
                       size, never a file's content. Run on the bench Harmony Touch, no picture came back,
                       `archive/test-notes/harmony-touch.md`.
node packages/remote/bin/check-record.ts --adopted <unit>
                       ask the one remote attached whether it still holds what the lab's adoption
                       record `adopted/<unit>.json` says, through `holdsWhatItsRecordSays`, the call
                       an application makes before a sync (decision 47 as amended). Reads only: flash
                       and files through the read routes; a Harmony Touch through its read tier's two
                       requests, which need HARMONY_ENABLE_WRITES=1 **and** HARMONY_TOUCH_REQUESTS=1.
                       Prints what it read and the answer, holds, differs, not-the-unit or unfinished.
node packages/remote/bin/touch-sync.ts --unchanged | --set <lab folder> [--commit]
node packages/remote/bin/touch-sync.ts --document <lab file> --account <lab file> [--archive <checkout>] [--commit]
                       drive a Harmony Touch's sync down end to end through the answerer,
                       `archive/todo/todo-touch.md` 6.6: the provisioning read, the remote's own changes handed
                       up and kept in the lab first, the sync, and every request list answered until
                       `proxy://Finished` or `proxy://Abort`. `--unchanged` answers every document
                       304 against the tag the remote sends and refuses one it sends none for;
                       `--set` answers from a lab folder's `set.json`, after the codec's reader and
                       check pass the whole set. Without `--commit` it opens nothing and prints the
                       plan and the gate's verdict. `--commit` needs HARMONY_ENABLE_WRITES=1 **and**
                       HARMONY_TOUCH_REQUESTS=1 and the lab's `units/touch.txt`, refuses with
                       HARMONY_TOUCH_RECOVERY set, and keeps every request and answer in the lab's
                       `reads/`; the run is `answerTouchSync` in `src/touchsync.ts` since `todo.md`
                       7.3.10. A refusal after the remote was acted on names `touch-recover.ts
                       --step abort`. One line per step starting `sync:`, the forms in its header.
                       With a set, a document the hand over hands up that the set also holds stops the
                       run before the sync request, since the set would revert it, and so does a
                       favourites document handed up to its own address, `content://1.0/user/` or
                       `content://1.0/device/`, when the set holds that kind, `favouritesClash`; every
                       picture a set holds must pass the codec's `pictureRefusals`. `--unchanged`
                       has run twelve times on the bench Touch, 6.7, 6.8, 6.9, 8.1, 8.2, 8.3, 8.4, 8.5,
                       8.6, 9.2 and 9.4; `--set` twenty two times, 6.8, the four sets of 6.9, the two each of 8.1,
                       8.2, 8.3, 8.4, 8.5, 8.6, 9.2 and 9.4, each committed, and 8.5's first try, which stopped on a USB read
                       timeout inside its first write of answers and left the remote on the set before,
                       `packages/usb/test/touch/touch-own-set-sync.test.ts`,
                       `touch-changed-set-sync.test.ts`, `packages/bench/test/harmony-touch/touch-device-runs.test.ts`,
                       `touch-activity-runs.test.ts`, `touch-favourites-runs.test.ts`,
                       `packages/remote/test/touch/touch-settings-runs.test.ts`,
                       `packages/bench/test/harmony-touch/touch-removal-runs.test.ts`, `touch-setup-runs.test.ts`,
                       `touch-empty-runs.test.ts` and `touch-from-nothing-runs.test.ts`.
                       `--document` syncs a recipe in the lab through `syncDocument`, the sync an
                       application calls, as `write-config.ts --document` does for the Harmony One: built
                       with the account's description from the lab, made into a set at its addresses,
                       the journal and the set built kept beside the document, the run in `reads/`;
                       without `--commit` it opens the Touch for two reads, its identity file and its
                       power source, and refuses on any source but `usb`, as a commit does. Run once on
                       the bench Touch and committed,
                       `packages/remote/test/touch/touch-document-sync-runs.test.ts`.
node packages/bench/bin/touch-tests.ts [--write]
                       derive `archive/todo/todo-touch.md` 7.1's bench tests for the Harmony Touch from the set
                       the bench unit holds and the recorded favourites, through the engine model
                       `packages/config/src/families/harmony-touch/engine.ts`, and print them, or with `--write` write
                       `irtests/touch-7-1-*.json`; `test/harmony-touch/touch-full-bench-predicted.test.ts` holds the files equal to
                       what this gives, and `test/harmony-touch/touch-full-bench-runs.test.ts` the ten runs of them at the
                       bench. Reads the lab only. Opens nothing, sends nothing. The same ten files are
                       `archive/todo/todo-touch.md` 8.6's bench test, `experiments/touchsetuptest.ts`: `test/harmony-touch/touch-setup-predicted.test.ts` holds
                       that the whole setup composed from `packages/remote/touch-setups/8.6-test-setup.json`
                       derives them file for file, with a control, and `test/harmony-touch/touch-setup-runs.test.ts` the
                       ten runs of them on the remote holding that setup, 418 of 418, with the three
                       attempts started again. They are `archive/todo/todo-touch.md` 9.1's bench test as well,
                       `experiments/touchfromnothingtest.ts`: `test/harmony-touch/touch-from-nothing-predicted.test.ts` holds that the set built from nothing
                       derives them file for file, and `test/harmony-touch/touch-from-nothing-runs.test.ts` the run of test 1
                       on the remote holding that set in 9.4, 38 of 38, with two attempts started again.
node packages/bench/bin/touch-device-tests.ts [--write]
                       derive `archive/todo/todo-touch.md` 8.1's bench test, a device of ours in device mode, from
                       the lab's `8.1-device` set and the recorded favourites through the same engine
                       model, the plan in `experiments/touchdevicetest.ts`, and print it, or with `--write` write
                       `irtests/touch-8-1-device-mode.json`, kept in `irtests/done/` after its run; `test/harmony-touch/touch-device-predicted.test.ts` holds the file
                       equal to what this gives, and `test/harmony-touch/touch-device-runs.test.ts` its run at the bench.
                       Reads the lab only. Opens nothing, sends nothing.
node packages/bench/bin/touch-activity-tests.ts [--write]
                       derive `archive/todo/todo-touch.md` 8.2's bench test, an activity of ours started, used,
                       switched and stopped, from the lab's `8.1-device-back` set with the activity of
                       `packages/remote/touch-activities/test-cinema.json` added and the recorded
                       favourites, through the same engine model, the plan in `experiments/touchactivitytest.ts`, and print
                       it, or with `--write` write `irtests/touch-8-2-activity.json`, kept in `irtests/done/` after its run;
                       `test/harmony-touch/touch-activity-predicted.test.ts` holds the file equal to what this gives, and
                       `test/harmony-touch/touch-activity-runs.test.ts` its run at the bench. Reads the lab only. Opens
                       nothing, sends nothing.
node packages/bench/bin/touch-favourites-tests.ts [--write]
                       derive `archive/todo/todo-touch.md` 8.3's bench test, every favourite tapped in the order the
                       favourites screen is to show them, from the lab's `8.2-activity-back` set with the
                       favourites of `packages/remote/touch-favourites/8.3-favourites.json` composed onto
                       the recorded favourites documents, through the same engine model, the plan in
                       `experiments/touchfavouritestest.ts`, and print it, or with `--write` write
                       `irtests/touch-8-3-favourites.json`, kept in `irtests/done/` after its run; `test/harmony-touch/touch-favourites-predicted.test.ts` holds the file equal
                       to what this gives, and `test/harmony-touch/touch-favourites-runs.test.ts` its run at the bench. Reads
                       the lab only. Opens nothing, sends nothing.
node packages/bench/bin/touch-removal-tests.ts [--write]
                       derive `archive/todo/todo-touch.md` 8.5's bench test, the activities that lost a device taken
                       out started, used, switched and ended without a code of it, from the lab's
                       `8.5-removal` set and the recorded favourites, through the same engine model, the
                       plan in `experiments/touchremovaltest.ts`, and print it, or with `--write` write
                       `irtests/touch-8-5-removal.json`, kept in `irtests/done/` after its run; `test/harmony-touch/touch-removal-predicted.test.ts` holds the file equal to
                       what this gives, with a control on the set before, and `test/harmony-touch/touch-removal-runs.test.ts`
                       its run at the bench. Reads the lab only. Opens nothing, sends nothing.
node packages/remote/bin/touch-own-set.ts --build <lab folder> --requests <list> [--handed-up <answers>]
node packages/remote/bin/touch-own-set.ts --check <set folder> [--hash <answer>] [--list <list>]
                       build the set `archive/todo/todo-touch.md` 6.8 delivers to a Harmony Touch, its own six
                       documents with tags of ours, `experiments/touchownset.ts`: from the recorded full sync,
                       a document a hand over of ours wrote back replacing its copy, each only when the
                       tag the remote last asked with equals its source's. `--check` reads the set back
                       through the gate and the reader, against its sources, and sizes its write of
                       answers; `--hash` and `--list` compare a kept `getconfighash` answer or request
                       list with the set's tags. Reads and writes the lab only; prints counts and
                       `equal` or `not equal`, never a tag. Opens nothing.
node packages/remote/bin/touch-changed-set.ts --build <lab folder> --from <set folder> --document <name> \
  --pointer <JSON Pointer> --was <value> --to <value>
node packages/remote/bin/touch-changed-set.ts --check <set folder> [--same-as <set>] [--written <answers>] \
  [--hash <answer>] [--list <list>]
                       build a set with one value of one document changed, `archive/todo/todo-touch.md` 6.9,
                       `experiments/touchchangedset.ts`: a copy of a set the remote holds, the value checked
                       against `--was` first, that document alone under a new tag so the answerer
                       answers the other five 304, and no tag the chain of sets has stated before; a
                       put back is the same change the other way. `--check` holds it to exactly the one
                       value and the one tag against its source, answers a remote holding the source
                       (one 200, five 304) and sizes the write; `--same-as` compares content with
                       another set, `--written` a run's kept write of answers. Reads and writes the lab
                       only; prints counts, pointers and the change's own values, never a tag. Opens
                       nothing.
node packages/remote/bin/touch-device-set.ts --build <lab folder> --from <set folder> --device <description>
node packages/remote/bin/touch-device-set.ts --build <lab folder> --from <set folder> --remove <device id>
node packages/remote/bin/touch-device-set.ts --build <lab folder> --from <set folder> --activity <description>
node packages/remote/bin/touch-device-set.ts --build <lab folder> --from <set folder> --remove-activity <id>
node packages/remote/bin/touch-device-set.ts --build <lab folder> --from <set folder> --favourites <description>
node packages/remote/bin/touch-device-set.ts --build <lab folder> --from <favourites set folder> --favourites-back
node packages/remote/bin/touch-device-set.ts --build <lab folder> --from <set folder> --settings <description> \
  --context <lab description>
node packages/remote/bin/touch-device-set.ts --build <lab folder> --from <settings set folder> --settings-back
node packages/remote/bin/touch-device-set.ts --describe-context <set folder> --out <new lab file>
node packages/remote/bin/touch-device-set.ts --build <lab folder> --from <set folder> --removal <description>
node packages/remote/bin/touch-device-set.ts --build <lab folder> --from <removal set folder> --removal-back
node packages/remote/bin/touch-device-set.ts --build <lab folder> --from <set folder> --setup <description>
node packages/remote/bin/touch-device-set.ts --build <lab folder> --from <setup set folder> --setup-back
node packages/remote/bin/touch-device-set.ts --describe-setup <set folder> --out <new description file>
node packages/remote/bin/touch-device-set.ts --build <lab folder> --from <set folder> --empty
node packages/remote/bin/touch-device-set.ts --build <lab folder> --from <empty set folder> --empty-back
node packages/remote/bin/touch-device-set.ts --check <set folder> [--same-as <set>] [--written <answers>] \
  [--hash <answer>] [--list <list>]
                       build a set with a device of ours added, or taken out again, `archive/todo/todo-touch.md`
                       8.1, or with an activity of ours, 8.2: the device composed from a description such as
                       `packages/remote/touch-devices/test-projector.json` by the codec's
                       `composeTouchDeviceOfRow` and added by `withTouchDevice`, or taken out by
                       `withoutTouchDevice`, and only DeviceList, MapList and ProtocolList retagged,
                       `changeDocuments` in `experiments/touchchangedset.ts`. `--check` holds each of the
                       three to one entry added or taken out against its source, reads the device back
                       as the engine finds it and answers a remote holding the source (three 200,
                       three 304); the other options are `touch-changed-set.ts`'s. Reads and writes the
                       lab only; prints counts and the device's own names and numbers, never a tag.
                       Opens nothing. `--activity` composes an activity from a description in
                       `packages/remote/touch-activities/`, such as `test-cinema.json`, by the codec's
                       `composeTouchActivity`, adds it by `withTouchActivity` and retags ActivityList
                       and MapList alone; `--remove-activity` takes it out by `withoutTouchActivity`;
                       `--check` then reads the activity back (place, type, devices in power order with
                       inputs, steps, keys and entries) and answers a remote holding the source with
                       two 200 and four 304, `packages/bench/test/harmony-touch/touch-activity-runs.test.ts` holding both
                       sets' runs. `--favourites` composes favourites described by channel number in
                       `packages/remote/touch-favourites/`, such as `8.3-favourites.json`, by the codec's
                       `composeTouchFavourites` against what the remote holds, and delivers the
                       favourites documents it changes and the logos of ours drawn by `drawTouchLogo`
                       beside the source's six, which keep their content and tags, `withContent` in
                       `experiments/touchfavouritesset.ts`; `--favourites-back` is its exact inverse, what the
                       remote held at those addresses, tags and all, `putBackContent`. `--check` then
                       reads the favourites and each picture back and answers a remote holding the
                       source, and `--list` compares a kept picture request list with the set's content,
                       `packages/bench/test/harmony-touch/touch-favourites-runs.test.ts` holding both sets' runs. `--settings`
                       changes the rows a description in `packages/remote/touch-settings/` names, such as
                       `8.4-settings.json`, by the codec's `composeTouchSettings`, and rebuilds Context
                       from a description of its seven read fields by `composeTouchContext`, both under
                       new tags beside the other four, `withSettingsAndContext` in
                       `experiments/touchsettingsset.ts`; `--settings-back` is its exact inverse,
                       `putBackSettingsAndContext`. `--describe-context` writes a set's Context as a
                       description into a new lab file and prints none of it, since it holds the
                       account's values. `--check` then lists the settings rows changed and holds
                       Context to the description, `packages/remote/test/touch/touch-settings-runs.test.ts` holding
                       both sets' runs. `--removal` takes devices and activities of the remote's own out
                       by the names a description in `packages/remote/touch-removals/` gives, such as
                       `8.5-removal.json`, by the codec's `removalOfNames` and `withoutTouchEntries`, and
                       retags only the documents whose content changed, `withRemoval` in
                       `experiments/touchremovalset.ts`; `--removal-back` is its exact inverse,
                       `putBackRemoval`. `--check` then prints the structural diff entry by entry,
                       `removalChanges`, `packages/remote/test-archive/touch/touch-removal-set.test.ts` holding the
                       sets and `packages/bench/test/harmony-touch/touch-removal-runs.test.ts` both sets' runs. `--setup`
                       composes a whole setup from a description in `packages/remote/touch-setups/`, such
                       as `8.6-test-setup.json`, by the codec's `composeTouchSetup` onto the source with
                       the four lists emptied, each device's record carried from the source as its
                       catalogue, and delivers the four under new tags, `withSetup` in
                       `experiments/touchsetupset.ts`; `--setup-back` is its exact inverse, `putBackSetup`.
                       `--describe-setup` writes a set's setup as a description, names and numbers and no
                       code, address or value of the account. `--check` then prints the comparison with
                       the source's documents field by field, `compareSetup`, NOT OK on any difference no
                       row explains, `packages/remote/test-archive/touch/touch-setup-set.test.ts` holding the sets and
                       `packages/bench/test/harmony-touch/touch-setup-runs.test.ts` both sets' runs. `--empty` builds the
                       empty configuration, the source's six with the four lists emptied by the codec's
                       `emptyTouchDocuments` and delivered under new tags, `withEmpty` in
                       `experiments/touchemptyset.ts`; `--empty-back` its put back, the six as the set before it
                       states them and the favourites documents and logos the remote held, since by the
                       reading the empty set's commit drops the favourites, `emptyBackOf`. `--check` of
                       either prints what the commit keeps, `keptAtTheCommit`, and the content a `--list`
                       asks for, `packages/remote/test-archive/touch/touch-empty-set.test.ts` holding the sets and
                       `packages/bench/test/harmony-touch/touch-empty-runs.test.ts` both sets' runs. `--written` judges a
                       file that answers any of the six, the run's `007-answers-request.txt`, and names
                       and passes over one that answers none of them, the favourites, pictures and
                       finish answers. *Corrected:* this said `--written` reported NOT OK on each file
                       that holds none of the six, which it did until it was changed to pass them over.
node packages/remote/bin/touch-nothing-set.ts --build <new lab folder> --setup <file> --account <lab file> | --build <new lab folder> --back <set> --from <set> | --describe-account <set> --out <new lab file> | --check <set> [options]
                       build a Harmony Touch set from a setup file with no Logitech document as input,
                       `archive/todo/todo-touch.md` 9.1: `--build --setup` writes the six documents and our background
                       and its twin from `packages/remote/setups/touch-test.json`, the archive of the
                       catalogue and the lab's description of the account, each under a digest of its
                       content, `withNothing` in `experiments/touchnothingset.ts`; `--build --back` the put back,
                       `putBackNothing`; `--describe-account` writes the account's values into a new lab
                       file and prints none of them. `--check` reads a set as `touch-sync.ts` will and,
                       with `--against`, compares it with that set field by field, `compareNothing`, and
                       command by command, `waveformClosure`, NOT OK on anything no row explains; with
                       `--held`, the answers and the size of the write for a remote holding that set.
                       `--attribute`, `archive/todo/todo-touch.md` 9.3, credits every field to the generator that
                       wrote it, `attributeNothingSet` in `experiments/touchattribution.ts`, NOT OK on a field no
                       generator reproduces. `--hash`, `--list` and `--written` judge a run's kept files,
                       `archive/todo/todo-touch.md` 9.4: a `getconfighash` answer against the set's four tags, a request
                       list against the set's tags, and a kept write of answers against the set's
                       content, a write that answers none of the set's passed over by name. Opens
                       nothing; prints counts, names and verdicts, never a tag, an address or a value of
                       a document. `packages/remote/test/touch/touch-nothing-set.test.ts`,
                       `touch-attribution.test.ts` and `touch-nothing-run.test.ts` hold it, and
                       `packages/bench/test/harmony-touch/touch-from-nothing-runs.test.ts` the 9.4 runs.
node packages/usb/bin/read-file.ts --file <path> [--product 0xc12b] [--device <path>]
                       the general form of the above: read any path on `INERT_PATHS` and print it as
                       bytes and, where it is printable, as text. Deliberately does not parse, since
                       one file on a Harmony Touch is lines of a name and a value and another is JSON
                       behind a `Response,` prefix, so a reader that assumed either would mangle the
                       other. A path off that list needs `HARMONY_FILE_PATH_EXPERIMENT=1`, because on
                       this protocol a path can be an action. **What it prints may identify a unit**,
                       so the output stays on a terminal. Opens the device.
node packages/usb/bin/read-settings.ts [--product 0xc122] [--unit <label>] [--compare <lab page ff dump>]
                       reads what a Harmony 600, 650, 665 or 700 saved of its own settings through
                       `readSavedSettings`, the function an application calls: every saved delay
                       per device key in the tables of the build the remote runs, whether it checks
                       its configuration's checksum at start, every other setting the store holds and
                       how full it is. The store is read whole in one read of internal memory; a
                       build whose tables are not read and a remote in safe mode are refused first.
                       --unit holds the read to the unit's identity in the lab's units/, as an
                       adoption record's identity holds an application's; --compare compares every
                       setting with a lab dump of the same unit's internal page `0xFF`. All reads;
                       opens the device.
node packages/remote/bin/clear-saved-delays.ts --unit <label> | --adopted <label> [--commit]
                       empties every delay a Harmony 600, 650, 665 or 700 saved for itself, the
                       reset's step before its configuration, through `clearSavedDelays`: a bench unit by its label, or a
                       unit through its adoption record as a person's own remote; a dry run without
                       --commit lists them. Each run gets a folder in the lab's reads/ with its
                       journal and, before the first write, the store as found. A write path behind
                       HARMONY_ENABLE_WRITES=1 and HARMONY_SETTINGS_WRITE=1; opens the device.
node packages/remote/bin/set-clock.ts --unit <label> | --adopted <label> [--at <YYYY-MM-DDTHH:MM:SS>] [--commit]
                       sets a Harmony One's or a Harmony 600, 650, 665 or 700's clock to this computer's
                       time, or the time --at names, through `setClock`, seven bytes of data memory, and
                       reads it back: a bench unit by its label, or a unit through its adoption record. A
                       dry run without --commit reads the clock and says what it would write. Each run gets a folder
                       in the lab's reads/ with its journal. A write path behind
                       HARMONY_ENABLE_WRITES=1, and behind the rail's list of architectures a data memory
                       write may reach; opens the device.
node packages/remote/bin/install-firmware.ts --unit <label> | --adopted <label> [--file <firmware.zip>] [--commit]
                       installs a firmware file on a Harmony One, 600, 650, 665 or 700 through
                       `installFirmware`, a bench unit by its label or a unit through its adoption
                       record as a person's own remote, of a model and build
                       `ADOPTED_FIRMWARE_MODELS` names; only the firmware the libraries support on the remote's
                       model, or without --file brings one in safe mode back
                       from the image it holds staged; a dry run without --commit. Each run gets a
                       folder in the lab's reads/ with its journal and, before any erase, the staging
                       region as found. A write path behind HARMONY_ENABLE_WRITES=1,
                       FIRMWARE_PATH_STAGE=1 and FIRMWARE_PATH_REINSTALL=1; opens the device.
                       Ctrl-C asks the install to stop, honoured before anything changes the remote.
node packages/remote/bin/pack-lab-firmware.ts [--write]
                       fills the lab's firmware/files/ with every distinct firmware the lab holds for
                       the models the FHSDK supports, each the firmware file `packFirmware` writes:
                       one ZIP of the image and its description, named by its fingerprint. Says what
                       it would write without --write, never writes a file twice. Opens no remote.
node packages/remote/bin/reset-remote.ts --unit <label> [--firmware <firmware.zip>] [--document <file>] [--repair] [--by-record] [--commit]
                       resets a bench Harmony 600, 650, 665 or 700 through `resetRemote`: the
                       firmware file installed where one is given, every saved delay cleared, and the
                       model's empty document or the one given written through the unit's adoption
                       record on the fast route, in that order; a dry run without --commit. Each run
                       gets a folder in the lab's reads/ with its journal, the configuration built and
                       the staging region and settings store as found. A write path behind
                       HARMONY_ENABLE_WRITES=1, HARMONY_FIRST_WRITE=1 and HARMONY_SETTINGS_WRITE=1,
                       and with --firmware FIRMWARE_PATH_STAGE=1 and FIRMWARE_PATH_REINSTALL=1;
                       opens the device. A bench Harmony 300 or 350, --unit h300 or h350, is reset by
                       the configuration step alone, through the file write behind
                       HARMONY_ENABLE_WRITES=1 and HARMONY_FILE_WRITE=1, and refuses --firmware and
                       --repair. Ctrl-C asks the run to stop where the library honours a stop. With
                       --by-record the firmware and saved delays steps go through the unit's adoption
                       record too, as a person's own remote's reset or repair does.
node packages/remote/bin/read-config.ts --label <name> [--product 0xc121]
                       reads the whole config off a remote and files it in the lab.
                       Opens the device, unlike the two above, so reach for it deliberately.
node packages/remote/bin/read-firmware.ts --label <name> [--compare <lab file> [--at 0x9000]] [--product <id>]
                       reads the application firmware a Harmony One, 600, 650, 665 or 700 runs off it
                       through `readFirmware`, refused unless its checksum verifies, and files it in
                       the lab's reads/ with a description beside it; with --compare, says whether an
                       earlier lab file of the same image holds the same bytes from --at. Where each
                       model keeps it is each architecture's firmware.md. All reads; opens the device.
node packages/remote/bin/read-one-settings.ts
                       reads what a running Harmony One holds of its own settings, the screen's
                       sounds, the touch panel's level, the Assistant at the next start and the
                       clock, one byte of data memory each through `readOneLiveSettings`, after the
                       configuration it holds, and prints each beside what that configuration's start
                       sets. Refuses another model and a build other than 3.4 before reading any
                       data memory. Files nothing. All reads; opens the device.
node packages/remote/bin/read-region.ts --label <name> --address 0x820000 [--count 0x10000]
                       reads a **stated range** of flash and files it in the lab, which is the only
                       way to obtain a whole erase block. All reads. The two come apart on the
                       Harmony 525, whose configuration is 51195 bytes against a 64 KiB block, so a
                       config read covers no block and the rehearsal has nothing to compare against;
                       on a Harmony One the configuration is 1.6 MB and a config read happened to be
                       a region read too. **A region is more sensitive than a config, not less**,
                       section 215: past the end of the current configuration sit the remains of a
                       previous one, so it never leaves the lab. Refuses a range outside the config
                       region unless `--anywhere`, which is about what the artefact gets filed as
                       rather than about what is safe to read. Opens the device.
node packages/remote/bin/adopt-remote.ts --unit <bench unit label> [--force]
                       adopts the one remote attached through the door an application writes a
                       user's own remote by, decision 47: its identity and its whole configuration
                       region read twice, and the record kept in the lab's `adopted/`. Refuses any
                       remote that is not the bench unit named, so the door is tried on bench units
                       only. All reads. `write-config.ts --document <file> --adopted <unit>` then
                       syncs through that record and keeps the record each sync returns; with
                       `--force` a remote that differs from the record, as one synced from Logitech's
                       software does, is read again as an adoption reads it, that read becomes the
                       record's backup and the sync goes on, `SyncRequest.force`; with `--no-backup`
                       nothing is compared and no backup read, and every block of the configuration
                       is written and read back, `SyncRequest.noBackup`. A Harmony
                       300 or 350 is adopted through the file protocol's read only door, its identity
                       file, `/sys/guid` and its configuration file read twice, and synced through by
                       `file-family-sync.ts --adopted`. Opens the device.
node packages/remote/bin/harvest.ts --record <id> --model <skin> --label <name> --device <make>/<file>.json
                       todo-logitech's harvest (chapter G2): catalogue devices onto an empty remote record of a
                       test account, a Logitech compile, the file and every reply into the lab's
                       `work/harvest/<label>/`, the devices removed again. Never touches a remote. Without
                       `--commit` it only reads; with it, three account writes, each behind the lab
                       client's own door. Load the `gathering-logitech` skill first.
node packages/remote/bin/build-setup.ts --setup <file> --record <id> --model <skin> --label <name> --stage devices|activities|options|favourites|steps|compile [--commit]
                       the counterpart of `harvest.ts`: put a setup on a remote record of a test account
                       and have Logitech compile it, leaving the setup in place, for a compile used as
                       a compare base. One stage per run, so each kind of account write is looked at
                       before the next; the stages `remove` and `resave` change what is there. Never
                       touches a remote. Without `--commit` it only reads. Load the `gathering-logitech`
                       and `myharmony-service` skills first.
node packages/remote/bin/harvest-list.ts [--second 20] [--out <lab path>]
                       the device list for a family harvest: for every infrared family the composer
                       cannot write, a catalogue device whose codes hold it, chosen greedily, so a
                       Logitech compile of those devices shows how their compiler lays each family
                       out. Reads the archive and writes a list; no network, no remote.
node packages/usb/bin/write-settings.ts --unit <label> --table 'power on' --key 0x0edc [--commit]
                       empty one saved delay slot in the settings store of a Harmony 600, 650, 665 or
                       700 over USB, so the configuration's own value for that delay applies again
                       at the next start. Without `--commit` it reads only and files the store in
                       the lab as the backup a write needs; `--commit` needs HARMONY_ENABLE_WRITES=1
                       **and** HARMONY_SETTINGS_WRITE=1, sends four settings writes, reads the store
                       back and compares it byte for byte with the one it predicted; a difference
                       exits 2. The only script behind that rail.
node packages/probe/bin/probe.ts [--product 0xc122] [--file <config>]
                       the contribution probe: a few kilobytes of JSON describing a config's
                       shape and nothing of its contents, meant to be published. Opens the
                       device unless --file is given.
node packages/usb/bin/session-end-control.ts [--from-charger]
                       one round of the session-end control: a plain read, close the handle, then
                       it walks the operator through pulling the cable and plugging back in and
                       says which outcome it saw. Enumeration after a replug is the machine
                       readable proxy, since a stuck remote does not come back on the bus.
                       Opens the device once, for the read. One round per run, on purpose.
HARMONY_ODD_READ_EXPERIMENT=1 node packages/usb/bin/idle-flags-after-hang.ts
                       hangs the remote on purpose and then reads what the runaway left in its
                       data memory: the four idle flags, two controls below the write pointer,
                       and 48 bytes against the page 0xFF image. All reads. Unrun; section 99
                       holds its three predictions. Take the batteries out afterwards.
node packages/usb/bin/rehearse-block.ts --dump <image> --block 0x040000 [--commit]
                       the write rehearsal, M4: read one 64 KiB erase block off a remote, compare it
                       with the lab dump, and print what a write would send. **Five units**: the spare
                       Harmony One, the Harmony 525 since 6 September 2026, the Harmony 650 since
                       27 September, section 281, and the Harmony 600 and the Harmony 700 since 29
                       September, each with a registered dump and one block written back, sections 300 and 302. The dump names the unit and the
                       identity read off the remote has to match it, since three arch 14 units
                       enumerate alike. **All of them may be written**, which
                       said "only the first may be written"<!--superseded--> for the few hours before
                       the 525's demonstration ran.
                       A 525 run needs two things first, both reads: a region read covering a whole
                       block, and that filename plus the unit's identity registered in the lab. Only
                       block `0x820000` is registered, so no other 525 block can be rehearsed until a
                       region read covers it. **Without `--commit` it
                       writes nothing**, and that half is worth running on its own, because the
                       compare is what turns `originalDumpVerified` from a caller's assertion into a
                       measurement for the range about to be written. `--commit` needs
                       HARMONY_ENABLE_WRITES=1 **and** HARMONY_FIRST_WRITE=1, erases the block, writes
                       the dump's own bytes back, and reads them back to compare, so a success changes
                       nothing on the remote. It also reads the block **either side** before the erase
                       and again after it, because `ERASE_FLASH` carries no count and the 64 KiB block
                       size was Logitech's client's word: without that, a larger sector would destroy
                       a neighbouring block and the run would report success. **Run with `--commit` on
                       30 August 2026 and it succeeded**, which is this project's first write: the
                       erase stayed inside its block on both sides, so the block size is measured now
                       rather than believed, and the whole configuration reads back identical.
                       **Run on the Harmony 525 on 6 September 2026 and it succeeded there too**,
                       section 269, so the block size is measured on both parts. That neighbour check
                       earns more on arch 9 than on arch 12, because the block one step below the
                       configuration is the running application firmware and nothing in that remote
                       refuses an erase of it. Sections 175, 221, 222, 267 and 269, plus the job 3
                       review in archive/review-before-first-write.md
node packages/usb/bin/reinstall-firmware.ts --unit <label> [--commit]
                       ask a Harmony 700 stuck in safe mode to reinstall the application already
                       staged in its own external flash, section 295; it also takes the Harmony 600
                       and 650, where the routine is only partly read. Without
                       `--commit` it reads only: the unit against the lab record, the software type,
                       the staged image's checksum and which pages of the installed one differ.
                       `--commit` needs HARMONY_ENABLE_WRITES=1 **and** FIRMWARE_PATH_REINSTALL=1,
                       sets the update status byte to 2 and restarts, and the remote does the copy.
                       Without `--image` it sends no firmware and writes no flash from the host, and it
                       was run so once, on the Harmony 700 that arrived in safe mode, which came back
                       running its application.
                       With `--image <file> --backup <lab region read>` it first **stages** that image,
                       decision 18 and section 297, needing FIRMWARE_PATH_STAGE=1 as well: the backup
                       must equal the remote's staging region, or the region be erased and the backup
                       hold a verifying image, before anything is erased. Run twice so: the first stopped
                       past its erase and installed nothing, the second took the bench 700 to 2.8.
node packages/bench/bin/learn-code.ts --unit h650 [--wait <seconds>] [--commit] [--once]
                       learn an infrared code through the Harmony 650 of the bench from two
                       presses that agree and file each session in the lab's reads/, the
                       reports as they came with each one's moment, the capture or the
                       disconnect, a record of the run naming its sessions and which two
                       agreed, and the journal; it prints which press it asks for, wait and
                       press. `--once` runs one session alone. Without `--commit` it reads
                       only: the version, the unit against the lab record, and what a learn
                       would send. `--commit` needs HARMONY_ENABLE_WRITES=1 **and**
                       HARMONY_LEARN=1, and sends each session's requests, start learn,
                       `0x70`, `0x80` and stop learn, which change the remote's state and
                       write only its data memory, decision 61. A learn step of a bench test
                       on `/ir.html` of `make bench` and the learn page file alike, and a
                       learn step is how a learn is run at the bench now.
HARMONY_ENABLE_WRITES=1 node packages/usb/bin/end-session-experiment.ts
                       THE ONLY SCRIPT HERE THAT SENDS A COMMAND WHICH IS NOT A READ, one
                       `0xE0 0x01`, which zeroes one variable and touches no storage. Refuses
                       to start without the flag. Unrun; section 99 holds its prediction and
                       names the control that comes first. **Logitech's own client sends exactly
                       those two bytes as the first command of every session**, before it even
                       identifies the remote, and then reads four megabytes off a Harmony One
                       successfully, section 210. That is one observation on one unit and a
                       command's effect depends on the state it arrives in, so it does not make
                       the experiment safe; what it changes is that this is the vendor's opening
                       move rather than a command nobody has been seen to use.
```

`pic18_trace.py` is the highest-value one: the entire IR chain came out of pointing it at three
variables. It sees banked accesses and `MOVFF`; indirect access through FSR is invisible to it,
so a variable written only via `INDF` will look like it has no writers. Search for the FSR setup
instead.

`loadaddr.find_base` is what to reach for on a model nobody has examined yet. Check the margin
over the runner-up before trusting its answer.

## Tests and the lab

The tooling finds `../lab` automatically, so no environment variable is needed in a normal
checkout; `HARMONY_LAB` overrides it. Tests skip cleanly when no lab is present, and **`make test-nolab`
is what enforces that, in `make full`**. It used to say "enforced rather than assumed" on the strength of
having been run by hand once, and nothing ran it afterwards: on 10 August 2026 trelowney pointed
`HARMONY_LAB` at a directory that does not exist and found one Python test and one TypeScript test that
had slipped through. **A claim of enforcement with no check behind it is the failure this file warns
about everywhere else**, so the check exists now. The cause is the same
on both sides. A skip raised inside `subTest`, or a per sample `skipUnless`, skips that sample and
lets the loop finish, so a corpus wide total afterwards is asserted against zero. Guard such a test
up front with `lab.require(...)` in Python or `skipUnless(...)` in TypeScript, listing the samples once
so the guard and the loop cannot drift apart. The TypeScript `skipWithoutLab()`
deliberately skips only when there is **no lab at all**, because a lab that is present and missing
a sample should still fail loudly.

**That intent was defeated in every test that carried it, and finding out cost nothing but removing one
sample.** 52 of the 57 TypeScript sites sat inside `skipWithoutLab()` tests and then wrote
`const data = load(name); if (data === undefined) continue;`, so the guard said "fail on an incomplete
lab" and the body carried on. `require_` in `packages/lab` is the fix and it **already existed, unused,
with a docstring saying exactly this**. Measured with one config removed: `packages/config` went from 17
failures to 53, so 36 tests had been passing on evidence they did not have. So the rule is per claim,
not per file: a claim about the corpus takes `skipWithoutLab()` **and** `require_`, and a claim about
named samples takes `skipUnless(...)`, which skips. Two tests are allowed the old shape and named in
`TYPESCRIPT_LOOPS_ALLOWED_TO_SKIP_A_SAMPLE`, because they ask which **unit** is attached by matching
against whatever dumps are present.

**`make test-nolab` cannot catch the case in between, by construction, and `make test-partial` is
that half**, added on 13 August 2026 in `make all` and since 15 November 2026 in `make full`: it runs the suite against a lab holding **one**
sample and fails on any test that reports successful with one of its own subtests skipped. `test-nolab`
looks for a **failure**, and here passing is the bug, so no amount of running it would have found this.
The number it found was **43 tests**, which is the measurement to quote rather than the shape: a test
whose samples are half present asserts over half of them, keeps the claim in its own title, and
reports a pass. All 43 now call `lab.require` and the count is zero.
`ASampleLoopStatesItsPopulation` in `tests/project/test_toolchain.py` is the static half and is the cheaper
one, since it names an offender in a fresh clone with nothing installed and nothing run. **Keep both**:
a static rule cannot see a loop that loads through a helper, which is how one test checked one
container of fifteen and passed the static guard, and the runtime one needs a real lab.
**34 dead `if <sample> is None` arms went with it**, because `lab.load` raises `SkipTest` and never
returns `None`, so every one of them was unreachable; an unreachable guard is worse than none, since it
reads as protection. Four looked identical and were **not** dead, the ones testing `lab.load(...)`
inline, where the call in the condition is what raises.
