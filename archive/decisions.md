# Decisions, and what this project is

> **Archive.** Not kept up to date and never an instruction. What holds now is the code, the reference and `CLAUDE.md`.

**The numbered decisions are load bearing and are cited by number** from `CLAUDE.md`, from
`archive/findings.md` and from comments in the code. **The numbers never change.** A decision that turns
out to be wrong is corrected in place with the reason, the way every other claim here is.

*Moved out of `archive/plans/002-the-roadmap.md` on 6 September 2026, when that document was retired. It was doing four
jobs at once, and 1121 of its 2404 lines were three separate accounts of what to do next. `todo.md` is
the sequence now, `docs/plans/` holds the worked out plans, and this file holds the part that outlives
both.*

## What this project is

Three things, and the third one is easy to lose sight of.

**The API.** `packages/usb` against the hardware: connect, identify, read, and one day write behind
the flag. `packages/codec` against the format: take a config apart, and eventually put one back
together. That pair is what FreeHarmony imports, and it is the reason the libraries stay here rather
than moving to the product: they are the specification in executable form.

**The evidence that the API is right.** The documents, the corpus, the golden vectors and one
regression test per documented finding. Analysis here is AI-produced and published as such, so a
claim that is not executable is only an assertion.

**A bench instrument that drives the API.** Rough on purpose, and not a product. It exists because
an API nobody has used interactively is an API nobody knows is usable, and because step 6 cannot be
done without one: polling a running remote's RAM while a human presses every key is not a script you
run once, it is a screen with values moving on it. The first write to the spare remote wants a
finger on a button too, not a test runner.

FreeHarmony is the product built on top: the polished interface, the packaging, and whatever it
grows into. Nothing in this repository waits for it.


## Context

`archive/plans/001-generating-configs.md` is the first proposal, out of the harmony-decompiler
discussion. It treats the
user-facing tool as Phase 6, last, because it was written as an argument for how to reverse
engineer the format. The actual goal here is the opposite way round: a local,
cross-platform, fully self-contained application that reads a Harmony config off a remote,
edits devices and activities, learns new IR codes and writes the result back. The reverse
engineering is the cost of that application, not the deliverable.

This plan re-sequences the work so that every stage produces something usable, and so that the
format questions get answered in the order the application needs them. It also records eight
decisions taken in the planning session, because several of them are one-way doors.

Scope for now is deliberately narrow: the Harmony One (arch 12) and the Harmony 600 (arch 14),
both of which are on the desk. The Harmony 700 2.8 image was the arch 14 reference while
the 600 dump was truncated; the 600's own image is complete now, read off the remote, so the 700
image is a second sample rather than a stand in. Other models are iterated on later.


## Decisions taken

1. <a id="d1"></a>**Licence stays MIT.** libconcord and harmony-decompiler are both GPLv3, so their code cannot
   be copied or ported into this repository without relicensing it, which cannot be undone.
   Running concordance as a separate program has no licensing consequence at all, and protocol
   facts (command bytes, length nibble mappings) are not copyrightable expression.
2. <a id="d2"></a>**The USB protocol is derived clean-room from the firmware**, which is also what the project
   doctrine already demands: the firmware is the spec. `concordance/specs/protocol.txt` serves as
   corroboration of facts, and concordance itself stays in use as a cross-check oracle and as the
   tool that produces corpus dumps. There are technical reasons beyond the licence: concordance
   has two documented defects on these two architectures, `--dump-firmware` was silently wrong
   for years, and arch 14 IR learning is listed upstream as "believed working" rather than
   confirmed.
3. <a id="d3"></a>**TypeScript owns the config codec, Python stays reverse engineering only.** The app-relevant
   Python code is 461 lines today (`ezfile.py` 168, `gspm.py` 180, `firmware.py` 113) and will be
   five times larger in six months, so this is the cheapest moment to move it. The PIC18 tooling
   (`isa.py`, `disasm.py`, `trace.py`, `loadaddr.py`, 694 lines) and the eventual emulator are
   research tools the app never calls. The repository doctrine "never a second opcode table"
   applies equally to config codecs: there will be exactly one, in TypeScript.
4. <a id="d4"></a>**Spec and libraries together, product apart.** *Revised. This decision originally read
   "monorepo" and put the application here as well.* The documents, the research tooling, the
   TypeScript libraries and the tests stay in one repository, because a codec in a second one drifts
   away from `reference/config-format/README.md`, and the rule that a confirmed fact must land as a regression
   test only bites while the code sits next to the documents. The **application** is a separate
   repository, [FreeHarmony](https://github.com/dannybloe/FreeHarmony), GPLv3, consuming these
   libraries. The line runs between library and product, not between documents and code. See "The two
   repositories" in `CLAUDE.md`.

   **Its licence is GPLv3 and that is a reversal**, decided on 12 August 2026 while FreeHarmony was
   still a placeholder with a single author. The Affero variant was chosen here for its network
   clause and dropped for two better reasons: that clause fires when a program is **offered to users
   over a network**, which a desktop application is not and a network client never becomes, and Affero
   is a one way door with concordance and harmony-decompiler, whose GPLv3 code can come here while
   nothing of ours could ever go back. If a shared server is ever built, the clause belongs to that
   server. Note what the argument deliberately does **not** rest on: whether the application itself
   ever uses the network, which is a product question and is open. `CLAUDE.md` carries both.

   **How it consumes them was decided on 12 August 2026 and it is not a git dependency.** *This
   decision said "as a pinned git dependency" until that was tried and failed twice: a git install of
   this repository resolves no `@harmony/*` package, and Node refuses to strip types for any file
   inside `node_modules`, so `exports` pointing at `src/index.ts` cannot work for a consumer on any
   version.* The endpoint is **published packages**, on the answer to the only question that
   changes anything: somebody who does not have this repository has to be able to build the
   application. Until the API stops moving, FreeHarmony declares a **path dependency on the sibling
   checkout**, which is measured working today where the git route cannot work at all. **When that ends is set by
   [decision 39](#d39)**: at the first numbered release, directly after the contracts and their skeleton. What publishing
   needs, an `exports` map and possibly a build, waits on a FreeHarmony decision: a bundler compiles
   these sources itself and wants no `dist`, an unbundled Electron main process wants one.

   **A hand maintained copy of the codec in FreeHarmony is refused**, by the rule this repository is
   built on rather than by preference: two copies of a derivation stay two copies until one moves, it
   has happened here twice, and both times a test could see both copies. Across a repository boundary
   nothing can. A **generated** vendor copy with a check against a commit is acceptable if
   distribution ever demands it.
5. <a id="d5"></a>**Hardware in the loop first, emulator deferred.** The emulator remains the right tool for
   activity semantics, but it is the largest single build in the plan and the app would sit
   behind it for months. The cheap substitutes are a byte-identical round trip, a read back and
   diff after every write, IR cross learning between the two remotes, and live RAM polling over
   USB. **The last of those is weaker than it reads and it is per architecture**, sections 110 and
   111: on arch 14 the config loader's own variables read zero on a connected 600, so RAM polling sees
   hardware state and not a config being interpreted; on arch 12 a connected Harmony One has read its
   base slot 15 and is executing, so some derived state is there to see. Even on arch 12 the remote is
   in USB mode, so its interface cannot be driven and its analogue sampler is stopped, which is not
   what activity semantics would need. The decision stands on the first three.
6. <a id="d6"></a>**Safety rails are absolute.** Firmware is never written. **Five units may be written to** since
   29 September 2026, the last paragraph below, and **three** before that from 27 September 2026, the
   third; it was **two**, the spare Harmony One and the Harmony
   525, from Danny's decision of 5 September 2026, which replaced "the spare Harmony One is the only
   write target"<!--superseded-->. His everyday Harmony One and the Harmony 600 stay refused, the 600
   then because it was "the only arch 14 remote here"<!--superseded-->. **The 525 became a write
   target on 6 September 2026**, when the demonstration was authorised and performed, section 269.
   Before that it was "permitted and the rail still refuses it"<!--superseded-->, because permission
   is not capability, which had itself replaced arch 9 having "no `CONFIG_REGION_BASE` entry and no
   `ERASE_BLOCK_SIZE`"<!--superseded-->: section 267 supplied all three constants off the 525's own
   firmware, leaving the refusal resting on the absence of a demonstration rather than of a number.
   **Adding it to the list opened two further paths and the suite refused them**, which is the lesson
   worth more than the permission: the reset escape and the RAM write have lists of their own now, so
   a demonstration buys the path it demonstrated and nothing beside it. **The reason to be
   careful got stronger rather than weaker**: its application firmware sits one 64 KiB step below its
   configuration and the safe mode image below that, and the firmware bounds an erase to the flash
   part and nowhere finer, so both images are inside what the remote will accept. Details below.
   **A third unit since 27 September 2026, the Harmony 650**, Danny's decision the day a second hand
   one arrived for the purpose, and the demonstration was performed the same day, section 281. That is
   the condition this decision named for arch 14, a second arch 14 remote, so the 600's exclusion now
   rests on its identity rather than on its being alone: the two report one product id and one
   architecture, and the unit check on the identity block read off the unit is the rail that tells them
   apart. The 650 brought the
   block write and nothing else: the reset escape and the invalidate gained lists of their own rather
   than travelling with it, and arch 14 joined both later the same day, section 282, each on its own
   reading of the 650's firmware and one send.
   **The Harmony 600 and the Harmony 700 since 29 September 2026**, Danny's decision: the work had
   reached the point where writing to the 600 had to be faced, and a Harmony 700 unit was on its way
   to the bench. The everyday Harmony One is the one unit still excluded. Nothing about the rails changed:
   three arch 14 units enumerate alike, so the dump names which unit is expected and the identity
   block read off the remote has to match that unit's record, and the config writer refuses a commit
   on a firmware build whose cache drop and restart nobody has read. The 700's build was one until
   section 299 read its 2.8's drop, which is the 0.2 drop relocated plus one flag.
   Each unit takes the order the others took: identity and region into the lab, one block back
   unchanged, then a real write.
7. <a id="d7"></a>**Heads down on our own derivation.** The findings in harmony-decompiler discussion #1 are
   treated as hypotheses to test, not as facts to adopt. The original format designer
   (`glenharris`) is active there and is a privileged source, but asking is held in reserve for
   when we are genuinely stuck.
8. <a id="d8"></a>**Version 1 of the app is read only.** Detect the remote, read the config, show the container
   and the labelled sections, export IR codes. The write rails, the erase scoping and the request
   encoders are written and sit behind a flag that is off in release builds. The `WRITE_FLASH` data
   path was read on 25 August 2026, section 175, so the packets are known and `writeFlash` sends
   them, behind the flag and behind a second named door for the first write. What is still unsettled
   is **the silicon half of pacing**: whether the USB peripheral can accept a second report before
   the first is serviced, which is the endpoint's buffer descriptor and its ownership bit, and which
   nothing here has read. The **firmware** half was answered by reading the same day, and the two
   halves must not be collapsed, which is what `archive/superseded.md` records and what this
   paragraph did by saying "one thing rather than two"<!--superseded--> until 29 August 2026. Erase
   before program is closed on both bench architectures since sections 186 and 191, and it was moot
   anyway for a caller that erases first.
9. <a id="d9"></a>**Logitech's own client is read alongside the firmware, not as a fallback.** *Taken 9 August 2026
   as a fallback, and reordered by Danny on 28 August 2026.* Before deriving anything about how a
   remote is driven, what a packet looks like or which call to make, **look in their code and in the
   image**. Neither is junior: the firmware is as important as the client and often more, and what
   the client offers is that it is cheap and legible, so it is the fastest way to find out whether an
   answer exists at all. The old wording made it a fallback
   admitted only "where the firmware genuinely cannot settle something"<!--superseded-->, which put
   the expensive work first by default; the measured cost of that ordering is sections 197, 200 and
   202. The client to read is **MyHarmony**, decompiled to C# in the lab, and not Harmony Desktop's
   web application.
   **The firmware is still the preferred evidence and still wins a disagreement**, because it says
   what the remote does where the client only says what one host believed, and where neither firmware
   nor hardware can answer the fact is marked as client-sourced wherever it appears. Where a lead
   comes from and what confirms it are two questions, and the old rule collapsed them. What travels is
   the mechanism: addresses, command numbers, field widths, the order of operations. What does not
   travel is expression: names, comments, code, structure. Everything here is implemented our own
   way from a description of the behaviour, never by transcribing theirs. The reason the balance
   moved is that discarding facts nobody can recover another way means remotes that stay
   unrepairable, and that cost is real where an unqualified clean room claim is a comfort. The
   basis is the interoperability exception in the Software Directive and article 45m of the Dutch
   Auteurswet, which permits obtaining the information and does not permit republishing the code,
   which is why the decompiled source stays in the private lab. **A licence change is not the
   lever**: copying unlicensed proprietary code infringes whatever licence the result carries, so
   MIT is not the obstacle and moving to GPL would not create a permission. The rule and the legal
   argument are this decision. **The ledger of what is believed on the client's word alone is the
   reference's footnotes**: every such fact carries the evidence words "Stated by Logitech, in their
   client", per the footnote convention in `reference/README.md`, and `reference/logitech/clients.md`
   says what each client is. Until plan 009 this sentence put the rule, the argument and the ledger
   in `reference/logitech/clients.md`, which no longer holds any of the three.

10. <a id="d10"></a>**The application comes before a wider corpus.** *Taken 12 August 2026, and it reverses the
   posture the front page had carried.* No general call for dumps goes out, and the eight unseen models
   and the arch 10 firmware stop being wanted things. The reasoning is the shape of the cost rather than
   the value: broadening the corpus answers questions about hardware nobody here owns, each answer costs
   a firmware read or a bench session, and none of it is on the path to an application that works on the
   four remotes already here. The realistic alternative was several more months of analysis and still no
   FreeHarmony. **What replaces it**: the two people already contributing, who have both offered, are
   asked for a specific measurement when a specific question needs one, which is how sections 90, 101,
   122 and 123 were settled anyway. The contribution probe of step 8 stays built and stays unadvertised.
   **What this does not license** is loosening any rail, since the write target is still one spare
   Harmony One, or quietly narrowing a claim to the bench: a reading that only holds on arch 12 and arch
   14 still says so.
   **Reversed on 25 October 2026**: configuration dumps are invited again, on the front page. The cost
   argument held while there was no application; the Harmony One, 600, 650 and 700 now each run a
   configuration built entirely here, so every file is worth having, of any model. A file is
   never attached to an issue, since this repository cannot publish one: the issue names the model and
   the transfer is arranged privately. The probe of step 8 stays unadvertised.

11. <a id="d11"></a>**Offline is the floor, Logitech's live service is an optional import, and every definition carries
   its provenance.** *Taken 12 August 2026, and it is the first decision here about the
   product rather than about the format.* Three parts, in the order they constrain each other. *Corrected in place on
   28 November 2026 by [decision 58](#d58)*: the title said that provenance decides what may be
   shared<!--superseded-->, and the last paragraph below says what stands of that.

   **FreeHarmony works with no server and, ideally, with no network at all.** Not a preference: it is
   the entire reason the project exists, since Logitech's software needed a server for everything and
   then the server went. So nothing may become a runtime dependency on anything remote. No account is
   ever required, and a build with the network unplugged reads a remote, shows a config and edits it.

   **While Logitech's service is alive, taking its device data is worth doing, optionally and by the
   user's own hand.** Section 56 measured it answering and section 58 watched it compile a config for a
   device chosen that day, so the data is reachable **now** and will not be one day. The user decides,
   supplies their own credentials if it needs them, and sees what is fetched; the application must work
   identically for somebody who never touches it. What arrives is converted into **our** device
   definition format and stored locally, which is what makes it survive the service.

   **There are two routes to that data and the cheap one already exists.** Reading it out of a config
   Logitech compiled needs no new protocol work at all: base slot 5 is fully read on four
   architectures, so a synced remote can be read and its infrared records converted with today's code.
   The expensive route is a direct client against `svcs.myharmony.com`.

   **The reconnaissance on that second route is done, the same day, and it changes the picture.** This
   decision said nobody here had looked at what the service serves, which was true for an hour. It is
   mapped now, offline, out of the client already mirrored in the lab and with no request made to
   Logitech: fourteen services, 78 operations, JSON over HTTP rather than SOAP, and **the device
   database is its own call**, `deviceManager.SearchGlobalDevices` with `GetCommands` beside it and a
   REST form of the search on another service. So the expensive route is real rather than hypothetical.
   `reference/logitech/service.md` has the map and `tests/test_host_client.py` recomputes it.

   **One operation on that list is worth more to this repository than to the application**:
   `downloadManager.RemoteConfigurationInJson`, a configuration described in JSON by the people who
   wrote the format, for a remote whose bytes we already read to the last one. A vendor authored second
   view of the same object would confirm `reference/config-format/README.md` or name the field that is wrong, which
   is a stronger check than anything available here.

   **The requests were made on 13 August 2026, with authorisation and a throwaway account,
   and the route works end to end.** Section 132. What the paragraph above listed as unknown is
   measured now, and four things follow for this decision.

   The database needs **a plain Logitech login and nothing else**: no registered remote, no Harmony
   account record. That is what makes the import worth building, because the user it is for is the
   second hand buyer, and Harmony Desktop refuses to register a Harmony 525 at all. The chain is
   `SearchGlobalDevices` then `GetGlobalLanguageCommands`; `GetCommands` is a dead end that reads the
   caller's own devices.

   **The cost this decision was afraid of is not there, and section 152 is why.** It read: the expensive
   route acquired a cost nobody had priced, an infrared encoder, because Logitech stores a protocol name
   and a frame value and not pulses, so converting a catalogue device into our format means implementing
   the protocol families, of which six devices gave nine. What that missed is that **a stored record
   states its own timings**. Five durations read off any code of the same appliance rebuild a frame
   exactly, on 3502 of 3502 records in the corpus, and 52 of 58 device groups use one set of timings for
   every code they carry. So a command fetched from the catalogue is written using the timings a config
   already holds, and the nine families are nine names rather than nine encoders.

   **What is genuinely unpriced is everything after the frame.** A block repeats the frame and then goes
   quiet, and that tail is 140 distinct shapes across the corpus, with a per family rule for 29<!--fact:protocol_tails--> of the
   rhythm table's 37<!--fact:protocol_measured--> measured entries since section 171, plus 33<!--fact:protocol_tails_stated--> derived from Logitech's own
   statement of it since section 228, and none for the remaining 541, so it is emitted where there is a
   rule and copied
   from a record of the same appliance rather than computed. That is a smaller job and a different one:
   it needs a record to copy from, which means the catalogue import wants a configuration beside it
   rather than standing alone. **The cheap route** still reads base slot 5 out of a compiled config and
   needs neither, so it stays the first version, but no longer because the other one is expensive.

   `downloadManager.RemoteConfigurationInJson` **was called, and it is less than this decision hoped.**
   Discovery does not advertise the service; the URL comes back from a compile. What it returns is a ZIP
   holding a bare `GSPM` container and a manifest, so the vendor authored second view is the manifest
   rather than a described configuration. The manifest does corroborate the trailer checksum, seed and
   algorithm, from its author.

   **And the compile itself is the useful surprise.** It runs server side with the remote unplugged and
   hands back a file, so this project can have Logitech compile a configuration **to its own
   specification** and never write to hardware. Two of those exist, one per bench architecture, and they
   are the corpus's first known answer samples: three devices and two activities chosen in advance,
   read back correctly by four readers that had only ever been checked against configs found in the
   wild. `packages/codec/test/calibration.test.ts`.

   What is still unknown, and smaller than what was: which member of a regional skin pair a compile
   produces, section 131, and whether the protocol timings are reachable, since the endpoint that would
   plausibly carry them returns 502 on an account with content. The **value still decays**, so a
   measurement that is worth having is worth making now.

   **A community database is a direction now rather than an idea, and it has one rule that stands**: a
   definition carries its **provenance**, and it has to be a field in the definition from the first version,
   because retrofitting it means auditing a database whose origins nobody kept.

   *Corrected in place on 28 November 2026 by [decision 58](#d58).* This paragraph went on to say that only a
   definition learned from hardware may be shared<!--superseded-->, and that anything derived from Logitech's data
   stays on the machine that fetched it<!--superseded-->, on the copyright reasoning that keeps configurations out of
   this repository. That gate is lifted: the provenance is kept per code, as information, and limits nothing a person
   does with a device of their own library, on any of their remotes. What this repository publishes is unchanged and
   still ruled by that reasoning.

12. <a id="d12"></a>**The lab is an archaeology site, and its knowledge is not knowledge until it is in this
   repository.** *Taken 28 August 2026, by Danny, after the fourth time a session discovered that
   something it was working out had already been established in the lab and written down there.*

   **The failure is structural, not carelessness.** Every rule this project has for keeping facts
   straight operates on the repository: `make facts` recomputes marked numbers and refuses dead
   phrasings, `archive/superseded.md` kills old wording, a finding needs a regression test, and
   the four places rule makes a fact land in all of them or none. The lab is **deliberately outside
   all of it**, because it holds unlicensed firmware, contributors' configs and Logitech's own
   client code, and that is the right decision for what may be published. The consequence is that a
   fact recorded only in a lab `META.md` is invisible to every check here, and no amount of care
   inside the repository can see it.

   Section 197 is the case that forced this. Logitech's own per model protocol specification was
   mirrored on 9 August 2026 and **read**: the lab notes beside it carry the architecture map, the
   vendor's codenames and the Harmony One's entire infrared learn session, which is section 91's
   open question. None of it crossed into a finding, a structured fact, a test or a line of code
   for nineteen days. The same notes file also stated, thirty lines above that description, that
   those files had not been fetched at all. One file, two paragraphs, contradicting each other,
   with nothing able to notice.

   **So the site gets excavated once, as a grid, and every find gets registered.** Not searched for
   what is wanted this week, which is exactly how a folder nobody had a reason to open stays shut:
   walked exhaustively, square by square, with each find recorded whether or not it is useful now.
   An artefact whose value is not yet apparent is the one most worth cataloguing, because the
   session that needs it will not know to go looking.

   **The register is the deliverable and it lives here, not there.** Names, provenance, what an
   artefact is, what has been extracted from it and what has not: our own text about what exists,
   so it is publishable, where the artefacts themselves never are. A find with no register row is
   the state this decision exists to forbid.

   **Afterwards it is per arrival.** Anything new in the lab gets its row in the session that puts
   it there, the same way a confirmed fact gets its four places.

13. <a id="d13"></a>**`archive/findings.md` stays one file.** Splitting it is the obvious idea at 27175 lines and it was
   measured and rejected on 8 August 2026, so do not re-derive this. It **costs no tokens**, because
   it is never loaded whole, only grepped and read in ranges; the per-session cost was `CLAUDE.md`
   and that has been cut. **No cutting line is better than another**: 140 references run between
   sections and both an era split and a subject split push about 40% of them across a file boundary,
   so the correction chains that give the document its value do not survive either. And it is **the
   one document that has never drifted**, because every section in it carries a regression test,
   where the eleven contradictions the audit found were all in summaries. What would reopen it is
   size alone, at roughly 8060 bytes a section over 209 sections: if it outgrows rendering, split by era, keep section
   numbers global, and keep the index at `archive/findings.md` so the 159 references that name that
   path stay correct.
14. <a id="d14"></a>**The vendor's data model moves into this repository whole.** *Taken by Danny on 30 August 2026,
   overruling a narrower reading of decision 9 that this assistant had raised.* The platform's schema,
   what an account holds and what every field is called, is recovered in `reference/logitech/data-model/model.json`
   with `reference/logitech/data-model/model.md` as its reading, and **it is to be consulted before naming a field or
   designing anything about devices, activities or remotes**, in this repository and in FreeHarmony
   both. The concern raised was decision 9's boundary, that Logitech's code stays in the lab. It does:
   what crosses is a **schema**, names of types and fields and the references between them, which is
   the same class of thing as a command byte or a length nibble, and decision 1 already records that
   such facts are not copyrightable expression. No source, no comment and no structure of theirs
   travels, the extractor stays in the lab, and `TheModelCarriesSchemaAndNoInstances` asserts that no
   instance, account or identifier came with it. The argument for moving it rather than citing it from
   the lab is decision 12's, in one sentence: a fact recorded only in the lab is invisible to every
   check this project has, and this one is too useful to leave there. Section 218.

15. <a id="d15"></a>**A third party's archive of Logitech's device database is a source, on the same footing as the
   live service.** *Taken by Danny on 31 August 2026, after Eric Schewe wrote to say he had archived
   it and concordance pointed him here.* It is checked out as a sibling,
   `../logitech-harmony-ir-archive`, and it holds 276236 devices from 7889 manufacturers, 257720 of
   them with codes, and **Logitech's own protocol definitions for 685 families, verbatim**, down to
   the internal type marker their software stamps on them. The keycode strings are character for
   character what `GetGlobalLanguageCommands` returns on the live service.

   **It was tested before it was believed, per decision 7.** We hold measured rhythms for 37 families,
   35 of them read off Logitech's own compiler by having their service build configurations to our
   specification, so this project could check the archive rather than admire it. **33 of 33 fully
   comparable families agree on every field compared**: carrier, lead mark and gap, both bit
   durations, the unit pulse and the frame length. Two more agree on carrier where our shape is a quad
   or long toggle form the comparison does not model. The three that disagree are **ours**, and they
   are exactly the three we fitted to the corpus instead of measuring off the compiler.

   **What crosses into this repository is durations and names in our own schema, through our own
   converter.** Not his JSON, not his 13.3 million rendered waveforms, and not the 685 definition
   files. Decision 1 is the basis and it already covers our existing 37: protocol facts are not
   copyrightable expression. The **selection and arrangement** of a database is a different thing from
   a duration, so bulk vendoring is refused and is also unnecessary, since the archive is a sibling
   checkout that anybody can clone.

   **His own position is worth recording**, since it is the reason this needed a decision at all: he
   releases his conversions and schema under CC0 and says outright that the underlying codes and
   definitions originate with Logitech and that he makes no representation about their copyright
   status. So the archive does not launder anything, and our position rests on decision 1 rather than
   on his licence.

   **Every entry taken from it enters marked, and this is the load bearing part.** Our corpus cannot
   verify the other 648 families: it holds 3017 infrared codes and every one belongs to the 37 we
   already have. So a converted entry arrives as **stated by Logitech and unverified**, with its
   exact and spread counts at zero, beside the 35 we can stand behind, and any family that matters is
   upgraded to measured later by the route that produced those 35. The check that **is** free is our
   conversion against his own rendered waveforms, which tests our reading of his format rather than
   the definition's truth, over millions of commands instead of 37 families.

   **It interacts with decision 11, and the provenance field is what remains of that interaction.** A definition
   out of this archive says so from the first version rather than being audited in later, per code since
   [decision 58](#d58).

   *Corrected in place on 28 November 2026 by [decision 58](#d58).* This paragraph was a refusal: it said that only a
   device definition learned from hardware may ever be shared<!--superseded-->, that an archive sourced definition is
   therefore usable locally and never uploadable to a community database<!--superseded-->, and that without it the
   archive would contaminate the shareable pool. That refusal is overturned. Where a code came from is information
   and limits nothing a person does with a device of their own library. What crosses into this repository, the
   paragraphs above, is unchanged.

   **Added on 3 November 2026: putting a definition on the user's own remote is local use, not sharing.**
   A Harmony Touch takes Logitech's protocol definitions as they are, inside the documents of a sync, and
   they equal the archive's word for word,
   [devices and infrared](../reference/architectures/harmony-touch/devices-and-infrared.md). Delivering one to
   a user's own Touch is the local use this decision allows, not an upload to a shared pool. The route is
   chosen with it: FreeHarmony writes the definition itself, in the shape the Touch reads, from the durations
   and names in this project's own schema, rather than passing the archive's files through, so no copy of
   them sits in either repository. That writer is needed regardless of the archive: a device that exists
   neither in the archive nor at Logitech is made from codes learned off its own remote and labels the user
   types, either as a definition built from the learned rhythm or as a learned raw code, which the Touch's
   engine also reads. todo-touch 5.3.

16. <a id="d16"></a>**Every step asks the architecture question, and a step that answers it for one architecture says
   so.** *Taken by Danny on 6 September 2026, prompted by section 274.* A step of `todo.md` is not
   finished when it works on one remote. It is finished when the other architectures have been
   **asked about**, and the answer may perfectly well be "not checked" or "no image exists": what is
   forbidden is a claim whose scope is one architecture and whose wording is all of them.

   **The measurement behind it.** Section 138 read the firmware routine that gives every state
   variable its starting value, on the Harmony One, and stated the result as a fact about Harmonys.
   Danny asked whether the other images had been checked. They had not. Checking them took an
   afternoon, found the mechanism to be the same on all three, and found the Harmony 525 doing it
   with a **different guard**, seeding the configuration's variables while leaving the firmware's own
   thirteen alone where the other two seed everything or nothing. That difference had been invisible
   for as long as nobody asked, and nothing in this project's rules would ever have surfaced it,
   because every rule here is about whether a claim is **true** and this one was about how **wide**
   it is.

   Three things follow, and the third is the one with teeth.

   * **A finding states its scope in its own words.** Not "the firmware does X" but "arch 12 does X
     and the others are unchecked". The `finding` skill's gate asks for two independent samples and
     names two architectures as the example, so the standard already exists; what was missing is that
     it is asked at every step rather than only when a finding is being written up.
   * **A step may close with the question answered "no".** Reading the other images is often cheap
     and sometimes impossible, and "arch 14 has no second remote so this cannot be tried" is a
     complete answer. An unasked question is not.
   * **Where a difference is found, it is per architecture data and not a branch.** This repository
     already does that everywhere it matters, `CONFIG_REGION_BASE`, `ERASE_BLOCK_SIZE`,
     `ARCHITECTURES_WITH_A_WRITE_TARGET`, and the reason is decision 4's: a table can be compared
     against the corpus and an `if` cannot.

   **What this does not license is fanning out over every architecture by reflex.** Six of them exist
   here and two have hardware. The question is cheap; answering it may not be, and a step whose whole
   value is on arch 12 is allowed to say so and move on.

Scope is the Harmony One (arch 12) and the Harmony 600 (arch 14), the remotes on the bench, with
the 700 2.8 image as the arch 14 reference. **Arch 9 is a target**: the Harmony 525 arrived on 8
August 2026, its config and its firmware are in the lab, and `docs/memory-map-525.md` records what
was predicted before it was connected against what it measured. **It will not get a known answer sample**,
sections 135 and 136: the live service accepts a skin 22 remote record and names it a Harmony 525, so
Harmony Desktop's refusal to see one is the client's, but the compile is accepted and then ends in a bare
`status='Error'`. **The reason is confirmed and it is a policy field**, section 145: a stated per product
`IsEnabled` flag, false for skin 22, whose true set is exactly the client's own supported list, 19 skins
of 120 with no exception in either direction. The earlier reading added "minus the two hubs"<!--superseded-->,
which was an artefact of comparing 27 records against 19 skins rather than skins against skins. **And no other model can be
tried**, because `ValidateRemote` refuses a synthetic serial, so registering a remote nobody here owns is
not possible: an 880 or an 890 needs the hardware, and the contributed dumps carry no serial. Other models are iterated on later.

**Arch 8 has firmware now and is still not a target**, sections 113, 114 and 116: two application
images of one build, an 880 and an 885, contributed on 10 August 2026, plus **two bootloaders**, plus
eleven configs and an arch 8 safe mode container found inside the application firmware itself. The
bootloaders carry the reset vector and hand both interrupt vectors to the application, so arch 8 is
the only architecture here whose whole program flash is accounted for. It stays a control for container claims, and what the
images bought is a **counterexample supply**: they broke the skin rule, they gave `GET_VERSION` field 6
its fourth value, and they showed that "whatever in the lab table parses as a container" is not a
corpus. Reach for them when a claim holds on every architecture here, because a claim that nothing can
contradict is the failure mode this file warns about throughout.

**Arch 10 has a known answer now and still nothing reads it**, sections 115, 117 and 178. A Harmony
895 arrived on 26 August 2026 with its contents stated by its owner, six devices, which is the
calibration case the slot mapping search never had. It **refutes** the insertion model, though **not for the reason section 178 gave**, sections 181
and 182: that argument needed the Harmony 895's base slot 5 to hold six entries because its owner
states six devices, and the 895 turns out to have **no infrared records at all**, so the premise fails.
The real reason is that arch 10 carries **nineteen** base slots and four insertions rather than twenty
and three, because **base slot 0 is absent**: raw slot 0 holds the architecture record, `0a 0a` plus
the skin, so **an arch 10 config does state its architecture and it is 10**, skin 19 for a Harmony 890
and 23 for a Harmony 895. Seven base slots are anchored by content, base 1 to raw 0, 3 to 4, 5 to 6,
7 to 10, 17 to 20 and 18 and 19 to the trailing NULLs, and **the mapping is determined since section 183**
and corrected in section 184: fifteen base slots are present, five are absent and eight raw slots are
not base slots at all, per the paragraph below. The anchor that closed it is base slot 10's **packing closure**, that consecutive table entries
sit `1 + 3 * count` apart with the addresses coming from the table and the counts from the lists: on both
arch 10 containers exactly one slot scores like arch 8's, raw 12, with the same four breaks, where every
other array scores near zero. That forced base slot 9 onto raw 11, twelve tagged lists and 323 bindings
against the Harmony 880's twelve and 322, and left base slot 8 nowhere to go. **Section 182's own
arithmetic was wrong about five slots** and the lesson is the instrument: it assumed a shape for the
difference, insertions only, and one free parameter against seven constraints looked conclusive and was
not. **The mapping is adopted since section 184**, on Danny's call of 26 August 2026, and the two objections
it waited on were both settled: `SLOT_MAPS` is a table per architecture now, so a base slot can be
**absent**, with the four insertion architectures still derived from `INSERTED_SLOTS` so their alignment
is stated once. `archSlot` **throws** for an absent base slot rather than returning a number, which is
the section 178 rail relocated rather than removed, since a number would hand a reader the neighbouring
section. `INSERTED_SLOTS` still gets no arch 10 entry and never will.

**Switching it on corrected the mapping it adopted, and the four rows placed by order were the risk in
exactly the way section 183 named**: base slots 4 and 6 confirmed on content, base slots **13 and 14
refuted and absent**. So the standing figures are **fifteen** base slots present, **five** absent, 0, 2,
8, 13 and 14, and **eight** raw slots that are not base slots. Base slot 13's refutation is the strong
one, because section 130 gives it the best closure in the container: its first seven records hold the
build timestamp's own fields, and no run of pointers in either payload has targets carrying those seven
values, at any field offset and either width, where an arch 8 container hits exactly once. **The lesson
is section 183's own sentence turned around**: a slot with only one home under a monotone mapping is not
thereby a slot that is there, and the argument that placed four rows equally permitted the two absences.
What separated 4 and 6 from 13 and 14 was reading the bytes.

**What it bought**: the screens, the button bindings, the mode pages, the action lists with arch 8's
exact packing signature of four breaks, and the **drawn text**, 5634 of 5634 glyphs on the Harmony 890
and 6486 of 6490 on the Harmony 895, which name the same four activities and four appliances as the
arch 8 Harmony 880 from the same household. **What it did not buy is the device names and the activity
count**, and that is structural rather than pending: both routes need base slot 0's name tree, which
arch 10 has no slot for, or base slot 13's transitions, which is the slot just refuted.

**The byte accounting sits at 99.3% and 97.2% with zero overlaps**, where the corpus is at 100%. Section
185 read the biggest remaining family, 18 runs of 111 bytes and 21, and they were **mode page screen
programs** blocked by one table entry: screen opcode 22 is the one opcode whose operand width is per
architecture and arch 10 had none, so 49 and 34 programs were abandoned unread along with a fifth of the
drawn text. **The instrument is the thing to carry from it, not the width**: measured off the coverage
percentage, width 2 gives the Harmony 895 a clean 100.00% and is wrong, because a program read short
overruns and claims what follows, 308344 bytes of overlap. Measured per program, asking whether a decode
lands exactly on the run's own end, width 3 gets 49 of 49 and 34 of 34 and the others get 0 and 1. A
percentage is a sum, and a sum cannot be falsified by one term being wrong in the generous direction.
What is left is runs with no family, the largest a single 7187 bytes on the Harmony 895, plus the eight
raw slots that are no base slot, of which three are the same size on both containers and therefore
fixed structures.

**The unprompted confirmation is the best evidence the mapping is right**, and nothing was looking for
it: with the clock routed through the map, three of one contributor's configurations, two remotes and
two architectures, were built inside fifteen minutes of one afternoon, the Harmony 880 at 21:25:34 and
the two Harmony 890 reads at 21:37:44 and 21:40:26. The arch 8 date was already believed and the arch 10
ones come out of a slot the arch 8 map does not use. What does read on arch 10 without any mapping at
all is everything the header
or the marker locates rather than a pointer slot: the framing, the checksum, the base anchor, the
key table, which is how section 177 matched a hand probed circuit board without any mapping at all,
and since sections 179, 180 and 181 the **picture bank**, the **font sets** and the **infrared
records**. Those two were section
178's own prediction and it paid off the same day: the bank is found from the trailer's position alone,
so a Harmony 890 and a Harmony 895 now state their display, **128 by 160**, the same as a Harmony 885,
with the same ten distinct picture sizes where a Harmony 600 and a Harmony One share none of them; and
their eight font sets are found by requiring every pointer to decode into a glyph that tiles exactly,
which names 213 of 237 glyph shapes against the arch 8 alphabet and **0** against the Harmony One's.
A Harmony 890's whole
infrared database reads, 300 codes with every duration block decoding, and a Harmony 895 turns out to
have **none**, which is proven rather than unfound. **The common mechanism is the thing to reach for,
not the four results**: a structure that refuses to decode when misread can be located by trying every
offset, so it needs no pointer slot, and a record is the cleanest case because it **states its own
address**. The shape filter around a hit is not optional: an ascending pointer table crosses the self
pointer line dozens of times, which is the misaligned ascending table pitfall again, and 198 such hits
in the Harmony 895 look exactly like a result. It is also
**not** progress towards the mapping, and the alphabet was not the words either, since a string's address
comes out of a screen program: that stood until the mapping was switched on and it is dead now, per the
paragraph above. Section 179's own next step was **wrong** and
measuring it cost nothing: the font table is not at the bank's lower edge, it is 1918 to 48385 bytes
below it.
The earlier state of this entry, and the two Harmony 890 samples it describes: two Harmony 890
configs, format 1.7, 23 pointer slots, both based at flash `0x030000`. The container framing
verifies and **the slot mapping is not a relabelling of the twenty**, which is stronger than the
"unknown" this said for a day: all 1330 placements of three insertions were scored against
seventeen readers and the best reaches 34 of 47 where arch 8, 9 and 14 each score 47 uniquely, with
five readers satisfied by no mapping at all. So every reader stays gated, and **adding an entry to
`INSERTED_SLOTS` to ungate them is the one thing not to do**: a guessed mapping turns twenty
refusals into twenty plausible wrong answers. Two things the samples do say: the clock record is raw
slot 4's target, so arch 10 inserts a slot below base slot 3, and no `0xFEED` frame validates
anywhere in either payload, so an 890 is not known to name its devices and activities at all.

**The container's base address is anchored on the clock record, not on the end marker**, section
117, and that correction is the instructive one in this file. The old
`base = end_addr - offset_of_end_marker` was right on 23 of 24 containers and 864 bytes wrong on the
second 890, and it was **circular**: `end_addr_points_at_end_marker` tested the assumption the base
had just been computed from, so no input could fail it. A wrong base does not error, it reads the
neighbouring bytes. The anchor is one candidate per pointer, filtered by `0x1000` alignment, and
exactly one survives on 26 of the 27 containers here. `packages/probe` had a second copy of the old
reading, which is the two-diverging-derivations state this file warns about below, and it now calls
the codec's.

**The 27th is where the anchor refuses, and that is the behaviour to keep**, section 122: a second
read of the same 890 has its clock record 54 bytes off its pointer, so no candidate is aligned and
none survives. The fallback then returns an unaligned base and the circular check pronounces the file
consistent. So the refusal is the finding and the fallback is the warning, and **why that file is
damaged is now read**: an arch 10 read duplicates whole 54 byte chunks, 16 in the first read of that
remote and 2 in the second, which is what section 117 measured as a generator error.

17. <a id="d17"></a>**One screen builder per kind of menu, never one that branches.** *Taken by Danny on 7 September
   2026, prompted by section 275.* The composer that adds a row to the **device** list and the one
   that adds a row to the **activity** menu are separate functions and stay separate, even where they
   share a step.

   **What prompted it.** The activity menu row was going to reuse the device list's page builder, on
   the strength of the two menus drawing their rows on one grid. They do, and everything around the
   rows differs: a device list page carries three rows and a rectangle for the **left** of the two
   buttons below the display, and an activity menu
   page carries up to three rows and **two** fixed bottom keys and binds no flip at all. So the
   builder refused every real configuration, correctly, and the fix on offer was a parameter saying
   which menu was being built.

   **Why the parameter is the wrong answer.** Two reasons, and Danny gave the second.

   * A function that branches on which menu it is building is two functions sharing a body, which is
     the shape this project's oldest rule is about: a change made for one caller is made in code the
     other one runs, and no test can see that it was not meant to apply.
   * **The two are expected to diverge further, not converge.** The layout is likely to differ per
     model as well as per menu, and once the application owns how a list is constructed there is no
     reason a page must be three rows of a fixed shape at all: an activity menu of six entries, or a
     page of tap areas the user laid out, is a direction the product may want. None of that is a work
     item and none of it is planned. It is the reason not to build a single builder that would have
     to be taken apart first.

   What they may share is a **step**, named and called from both, and section 275's composer does:
   the hit page composition, the pool copy and the label spelling are the same job in both menus.
   Sharing a step is not the same as sharing a builder.

    *Moved here from `CLAUDE.md` on 29 August 2026, where thirteen thousand characters
    of it sat in every session to argue a question that arises once a year. It is the plan
    of record that holds decisions, and this is one.*


18. <a id="d18"></a>**Logitech's own unmodified firmware may be put back on every supported model whose install route is
   read, and never without the configuration being written after it.** *Taken by Danny on 29 September 2026,
   prompted by sections 295 and 297, for arch 14 alone; widened on 8 December 2026, below.* It is the one
   exception to "firmware is never written", and it is narrow on purpose: an image Logitech built,
   unmodified and verifying, written into the external flash region an arch 14 remote installs an
   application from, `0x000000` to `0x020000`, for the remote's own safe mode image to copy in. Nothing
   here writes the processor's flash, and nothing modifies an image.

   **What prompted it.** The bench Harmony 700 was running 2.5, Logitech's services offered it no
   update, and the build this project has read most is 2.8. The install route was already read and
   exercised, section 295. **This said "the way back is the same route with the backup the rail
   demands"<!--superseded--> and both halves were wrong**, found by section 297's reviewer: the rail
   demands no backup, the script does, and from 2.8 in application mode the rail refuses, since that
   build's status byte handler, `0x1AB96`, was unread. Section 298 reads it, the same code as 2.5's,
   so the way back is the same route now, with the 2.5 image cut to its 71552 bytes out of the unit's
   first staging read and a fresh read of the region as the backup.

   **What it does not change.** Generating configuration files is still the route to everything, and
   this does not make firmware modification a route to anything. The rail is `assertStagingAllowed`,
   behind `HARMONY_FIRMWARE_STAGE` as well as `HARMONY_ENABLE_WRITES`, and `reinstall-firmware.ts`
   takes a backup of the region that must match the remote before it erases anything. That the image
   is Logitech's and unmodified is the operator's to hold to: the rail checks that it verifies, and a
   checksum whose seed and algorithm are public does not show where an image came from. **The rail
   admits any arch 14 unit**, the 600 and the 650 on safe mode status byte handlers nobody has read,
   which is section 295's width carried over and not a reading.

   **Widened on 8 December 2026.** *It said "on an arch 14 remote for it to install, and on nothing
   else"<!--superseded-->, and a firmware install was built for three models on that wording without the limit being
   questioned, the 665 on the same platform left out.* Every model FreeHarmony supports is to get what its hardware
   allows, so the limit is now the install route rather than the platform:

   * **Which firmware.** Logitech's own, unmodified, verifying by its own checksum: dumped off a remote, taken from
     the copy a remote keeps of what it installs, or cut out of a package of Logitech's. Logitech's packages and
     update service are not needed: the firmware the libraries support is the list of what they were built and
     tested against, each by its fingerprint, and the files themselves stay outside both repositories, on the
     person's machine or in a public archive the person chose.
   * **Which models.** Every supported model once its install route is read and demonstrated on a bench unit; the
     600, 650, 665 and 700 first, whose route is the one above, then the One, 300, 350 and Touch as theirs are read.
     Adding a model is still one list per path: a model's install is its own rail entry, never a side effect of
     another model's.
   * **One version per model.** Each model has one firmware version the libraries fully support, its writes, its
     learning, its settings, its install, repair and reset tested on a unit running it: the 700's 2.8, the 650's 0.4,
     and the only version held for the others. Any other version is only read, backed up, dumped and left, so the
     code carries no branch per version beyond what leaving it needs.
   * **Never firmware alone.** A remote's configuration may not fit another firmware, so an install is always
     followed by a configuration written: the person's own, read in before, or the model's reset recipe, an empty
     configuration the libraries keep per model. That, with the remote's saved settings cleared where it keeps any,
     is this project's reset. A repair, the remote putting back its own stored copy, keeps its configuration
     only where the copy is the version that configuration ran on, decision 62; this said it always did, since the
     version is the one that configuration ran on<!--superseded-->, until a stored copy was seen to be whatever was
     last installed, which need not be what runs.

   What still holds unchanged: nothing writes the processor's flash or modifies an image, and generating
   configuration files remains the route to everything. Whether a version the libraries have never seen may be
   installed over while it runs, on the strength of finding the install's handlers in its own dump, was left as a
   decision of its own; decision 62 takes it, no.

19. <a id="d19"></a>**The letters our configurations draw come from Oxanium.** *Taken by the project owner on 10 October
   2026, closing the first half of `todo-compile-650.md` 8.2.* A Logitech configuration's fonts hold only
   the letters its own names use, so a composer spelling a new name borrowed letters it could not always
   find: section 364 measured the font of the smallest Harmony 650 compile having no K, and no font
   spelling "Eject". Copying Logitech's letter shapes into a configuration we build would also be the
   copy the finish line excludes. Oxanium is a typeface by the Oxanium Project Authors, published through
   Google Fonts, kept in this repository's `packages/codec/fonts/Oxanium/` with its `OFL.txt`, the seven
   static weights. It was kept in the lab's `fonts/Oxanium/`<!--superseded--> until 12 October 2026, when the
   project owner decided that a source a build depends on lives in the repository, plan 007.

   **The licence.** SIL Open Font License 1.1, and the copyright line names no Reserved Font Name. It
   may be used, rendered, embedded and bundled with software under any licence, MIT here and GPLv3 in
   FreeHarmony alike, on two conditions that bite: the licence text travels with any copy of the font
   or of a version derived from it, and the font is never sold on its own. Neither touches this project,
   which sells nothing; its purpose is keeping working remotes out of landfill. So the font file, or
   letters rendered from it, may enter this repository and FreeHarmony with `OFL.txt` beside them.

   **What it costs.** A remote programmed by us draws text in a different typeface from Logitech's,
   which is the intended consequence rather than a defect; a bench test describes screens by their words
   and positions, never by their letter shapes. How the letters are rendered at the remote's sizes is left
   open on purpose: which of its weights, which size and which letter spacing each of the remote's fonts
   gets is chosen when the font table is built, and tuned per use after that. That, and
   the eleven designed pictures of `todo-compile-650.md` 9.1.2, are separate and still open.

20. <a id="d20"></a>**Our screens are one colour per state, and our letters are white with a black shadow.** *Taken by
   the project owner on 10 October 2026, for `todo-compile-650.md` 9.1.2 and 8.2; both become a user's
   setting later, a colour or a picture for a background.* Device mode is `rgb(184 32 55)`, an activity's
   screens `rgb(18 37 200)`, and while nothing runs and no device is chosen, the activity menu and the
   idle device list, `rgb(1 136 53)`. This replaced, the same day, an earlier choice of the average colour
   of each Logitech picture, which would have kept Logitech's sharing of one picture across two states.
   What it took is section 366: the idle state needs a battery program of its own, since the corner the
   battery icon sits in is patched in the background's colour. The letters are white with a one pixel
   black shadow, the shape every two colour glyph of Logitech's has, except on the bars: **the top and
   bottom bars are plain white**, their shapes kept, and the titles, the page counter and the bottom
   words on them stay dark and unshadowed as Logitech draws them, since white there would not show.
   Decided the same day, after a preview; this item said the bars were open until then.

21. <a id="d21"></a>**The friend's Harmony One and Harmony 525 are the project owner's own, and write targets.** *Taken
   by the project owner on 11 October 2026.* A Harmony One with a dead display and a Harmony 525, given by
   a friend, are his to do with as he wants, and so are their serials: Logitech's service may be shown
   either, and either may be registered, synced or blocked, with nobody else's hardware at stake. Both
   are permitted write targets, the sixth and seventh, beside the spare Harmony One, the Harmony 525, 650,
   600 and 700; his everyday Harmony One stays excluded. **Permitted is not capable**, as for the 525 in
   section 269: neither is in `write-config.ts`'s targets yet, and each takes the order every unit here
   has, its identity and a whole region read into the lab first, then one block written back unchanged,
   then a real write. Their identities are `units/one_friend.txt` and `units/h525_friend.txt`. What it
   opens: a Logitech compile for the friend's One, whose serial the service still accepts, can be
   written to the spare Harmony One, whose serial it blocks, since both report firmware 3.4 and skin 54
   and a configuration carries no serial; and todo-secure-logitech 2.2.3's slower harvest has a serial
   whose loss costs nothing.

22. <a id="d22"></a>**Our letters are blended into the colour under them, the labels in SemiBold and the regular faces in
   Regular.** *Taken by the project owner on 11 October 2026, after the bench run of the one bit letters and
   a preview of both, for `todo-compile-650.md` 8.2.6.* Decision 20's white letters over a black shadow
   stand, and the dark words on the bars; what changes is the edge. In one bit, Oxanium at the remote's
   sizes is ragged, and Logitech's letters only look smooth because they were drawn for the size. So every
   letter is drawn from its grey coverage, mixed into the colour it is drawn on with a soft shadow, and each
   background gets its own copy of a font, section 370. The weights were chosen on the same preview: the six
   label faces one step heavier than the Medium first tried, SemiBold, and the three regular faces of the
   start up, Off and Help screens Regular rather than ExtraLight. All remain tunable under decision 19.

23. <a id="d23"></a>**A configuration of ours states the model number the remote reports.** *Taken on 15 October 2026, on
   the recommendation in `todo-compile-600.md` 1.4.1, after the consequences were laid out.* Base slot 1
   carries a model number, the skin, and Logitech's compile of the bench Harmony 600 states 73, the European
   600, where the remote's own firmware reports 71. A file of ours states what the remote's version block
   reports, so the bench 600 gets 71. Why: an application that writes a remote reads that number off the
   remote and needs nothing else, where copying Logitech's choice would need the rule by which their service
   picks one of a regional pair, and that rule is not known, section 131; and with 71 the 600 showed
   "Turning system off" where no run with 73 reported it, section 392, one sighting that does not prove the
   number is the cause. Nothing else changes: every table here treats both numbers of a pair alike, and
   the builder takes either. A file of Logitech's written back as it is keeps its own number. Our own data
   on a remote, `todo.md` 3.8 (3.6 until 24 October 2026), sits beside this byte and does not replace it.

24. <a id="d24"></a>**The Harmony One gets our own letters and pictures too, its button boxes included.** *Taken by the
   project owner on 15 October 2026, for `todo-compile-one.md` 1.2.* Decisions 19, 20 and 22 were taken for
   the Harmony 650's screens and carried to the 600 and 700; this carries the letters and the pictures to
   the One, and says outright that the boxes drawn behind a touchable command, a device page's pads and a
   menu's row backgrounds, are pictures of ours as well. Why it came up: a
   Logitech configuration holds only the glyphs its own screens draw, and composing the test setup onto
   Logitech's two device compile for the One met a row font missing 24 of the 62 letters and digits, and no
   Harmony One configuration in the lab draws a `Z` in that font at all, so Logitech's letters cannot spell
   what a composer is asked to write. Topping them up from other compiles was the alternative and was not
   taken: it is work the finish line throws away, and it still cannot spell every name. What it costs: the
   container frame for the One's 22 slots and the One's fonts, `todo-compile-one.md` 6.1 and 5.2, come
   before the first file on the spare. The One's colours are not decided by this.

25. <a id="d25"></a>**The reference and the code are the product, and `archive/findings.md` is an archive.** *Taken by the
   project owner on 18 October 2026, when `todo.md` 3.6 put plan 005 straight after the Harmony One's track;
   started and refined on 24 October 2026, `todo-reference.md`.* This project delivers three things: how a
   Harmony works, written as a reference a stranger can read, in `reference/`; the libraries that read,
   change and write configurations and talk to a remote; and the tests that hold the two together.
   **Everything known about a Harmony is reference knowledge**, whether Logitech stated it or this project
   derived it, what Logitech's compiler writes into a file included. **`docs/` holds only the project's
   bookkeeping**: status, decisions, plans, the findings archive, notes on our own units, accounts and lab,
   the lab method, and the internal lookup lists. Our own design choices (letters, colours, the empty
   configuration) are decisions of this project and stay in `docs/`, since they will become FreeHarmony's
   parameters. **The reference never describes our bench**: no unit, account, dump, lab read, test setup or
   todo item, and no person's name; it states the kind of evidence instead, as a named footnote,
   `[^s424]`, saying whether a fact was read in the firmware, measured on a unit, measured in configurations,
   stated by Logitech, stated by a third party, chosen by this project or not checked (the form is plan 009's), and linking to the findings section that holds the argument. **One home
   per fact**: a second place links; what the code holds is generated into the text and tested against it.
   **Written in layers**: each subject opens in plain words and grows more technical further down, so one
   text serves a reader who wants to understand a Harmony and one who wants to build a configuration. The
   reference is published as a website, built from `reference/` on every push and never committed.
   `archive/findings.md` is frozen where it is: nothing new is added; its headings get short fixed anchors and
   its links to moved files are corrected, its content otherwise unchanged. Why: knowledge had spread over
   the journal, `reference/config-format/README.md`, `reference/remotes/`, the status page, `CLAUDE.md` and the skills,
   so finding the current answer meant reading several of them, and a summary in one drifted from another.
   This changes decision 13: `findings.md` is not split, and it is no longer where a finding is written.
   Plan 005 named the knowledge folder `docs/spec/`; it is `reference/` since 24 October 2026, which also
   moves the internal lookup lists out of `reference/` into `docs/`. The steps are `todo-reference.md`.

26. <a id="d26"></a>**The bench Harmony 300 and Harmony 350 may be written to.** *Taken on 27 October 2026,
   as `todo-compile-350.md` 1.1 asks.* Both units are permitted write targets, and the 350 goes first, by
   that track's order. Nothing wrote to either when this was taken: the file protocol's write path did not
   exist in the library, and it got a rail of its own before any write is sent, `todo-compile-350.md` 1.6
   (`assertFileWriteAllowed`, `HARMONY_FILE_WRITE=1`, `/cfg/usercfg` only), after the
   client's and the firmware's write routes are read and recovery is understood, 1.2 to 1.4. `openHarmony`
   keeps refusing the file based family; the write route for it is the file protocol, never the command
   protocol. The Harmony Touch is not covered by this and stays unwritten.

27. <a id="d27"></a>**The Harmony 350's application may be installed on the bench Harmony 300, and the 300's own put
   back.** *Taken on 1 November 2026, `todo-compile-300.md` 4.3.* The second exception to "firmware is never
   written", after decision 18, and as narrow: an application image Logitech built, unmodified and
   verifying, written to `/fw/normalmode` on the bench Harmony 300 alone, for its own safe mode to install,
   and nothing else. Two images qualify, the Harmony 350's as read off the bench 350 (equal to Logitech's
   package for skin 104) and the 300's own as read off the bench 300 before anything is written, which is
   the way back. Bootloader and safe mode are never written.

   **What prompted it.** Logitech's compile for the Harmony 350 hung the 300 at the first send from an
   infrared group above 3, while the two applications are one program linked twice that differ in one
   instruction on that path, and the two boards carry the same parts and traces under one part number.
   Whether the 350's build on the 300's board sends from groups 4 to 7 separates a firmware difference from
   a hardware one, which reading cannot.

   **Why the risk is accepted.** The staged image is written to the external medium, the resident
   application stays until safe mode installs a verifying image, and the 300's bootloader and safe mode are
   untouched. Both boards also carry the processor's in circuit programming pads, so a unit whose program
   no longer starts can still be programmed directly, which nothing here has done.

   **What it does not change.** Generating configuration files is still the route to everything, and this
   does not make firmware modification a route to anything. The rail is a door of its own, never the
   configuration write's, and it lives in `packages/usb/src/rails.ts`.

28. <a id="d28"></a>**The Harmony 300 and the Harmony 350 are one remote for configurations.** *Taken on 1 November 2026,
   `todo-compile-300.md` 4.4.* The two run one program linked twice on one board, and the one difference a
   configuration meets, the firmware event a send from an infrared group above 3 raises on the 300, is met
   by one entry in the configuration: bind event 0xFF to a list that ends in the acknowledgement, as event
   0x30's does. With it the bench 300 sent from all eight groups, long press included. So the reference
   describes the two as one, with that entry as what brings a 300 level with a 350; the code builds one
   family with the entry for a 300; and the 300's own track folds into the 350's, keeping only the check of
   our build against Logitech's 300 compile. Decision 27 was not exercised: no firmware was written.

29. <a id="d29"></a>**The bench Harmony Touch may be written to.** *Taken on 2 November 2026, `todo-touch.md` 4.3.*
   The bench Touch is a permitted write target. Nothing in this project wrote to it when this was taken;
   Logitech's own client had synced it several times, which is a write by their client, recorded in
   `archive/test-notes/harmony-touch.md`. **Permission is not a write path**: the library has none for a
   Touch, `openHarmony` keeps refusing it, and a write gets a rail of its own before anything is sent, on
   the file protocol and never on the command protocol: a flag of its own, the unit checked against a
   record in the lab's `units/`, and an allow list of the paths a write may open, `/sys/hlapi` first.
   `INERT_PATHS` and `HARMONY_FILE_PATH_EXPERIMENT=1` are unchanged, since they guard reads, and a path that
   acts is never on a write list: `/sys/factoryreset` and `/sys/reboot` act on a write, and the vibration
   test names `/tde/haptic/diagnostic` and `/tde/haptic/calibrate` act on an open for reading. This said "a
   path that acts when opened, `/sys/factoryreset` and `/sys/reboot`"<!--superseded--> until the native
   program's name table was read. Firmware is never written.

   **The route is answering a sync**, `todo-touch.md` 4.2: the remote asks for its documents and pictures
   through `/sys/hlapi` and something other than Logitech's server answers, or the direct file route of 4.1
   if one exists. Both are a configuration, never firmware.

   **Why the risk is accepted.** What a sync puts on a Touch is replaceable: Logitech's client resyncs it
   from the account, and a factory reset through Logitech's recovery tool reinstalls the whole firmware
   over the network, which was done to this unit before any read. Both depend on Logitech's service staying
   up. The known good content is in the lab, the recorded syncs, so the first write follows the order every
   unit has taken: the identity read, which is done; Logitech's own recorded documents handed back
   unchanged; then a real write.

   **The recovery requests were added to the request rail behind a flag of their own on 5 November 2026**,
   `todo-touch.md` 6.3.1: `proxy.abort`, `setup.sync?deleteresources` and `setup.firmware?reboot`, as
   `TOUCH_RECOVERY_REQUESTS` behind `HARMONY_TOUCH_RECOVERY=1` on top of the two request flags, for use by
   hand through `packages/usb/bin/touch-recover.ts`. Why: without them the rail could leave a remote in a
   state nothing it sends could clear, a sync of ours stopped halfway or a committed set the remote's reader
   raises on, and the only way back was the remote's own factory reset and Logitech's client to provision it
   again, which depends on Logitech's service. A flag of its own because the three are for a person after a
   write has gone wrong and no sync needs them, so a defect in an answerer cannot reach them. Every other
   firmware and sync verb, `proxy.finished` and the resource put stay refused.

30. <a id="d30"></a>**The two bench Harmony 885s may be written to, unit A first.** *Taken on 5 November 2026,
   `todo-prepare-885.md` 5.1, once chapters 1 to 4 were done.* Both `h885_a` and `h885_b` are permitted write
   targets; the first block written back unchanged goes to A, which read whole four times without a window
   retried, and B follows. Nothing was written to either when this was taken. **Permission is not a write
   path**: arch 8 is not in `ARCHITECTURES_WITH_A_WRITE_TARGET`, `write-config.ts` has no target for it, and
   the erase tables have no row, so adding arch 8 is a step of its own with its own demonstration, as section
   269 requires: one list per path, and a flash demonstration buys nothing else. The configuration write goes
   to the user configuration at `0x020000` only; firmware, the bootloader below `0x010000`, the staging source
   at `0x1D0000` and the log area stay unwritten, and so does the escape, the invalidate and the RAM write
   until each is read and demonstrated on its own.

   **Why the risk is accepted.** The application checks a configuration at every start and falls back to the
   built in one when it fails, with no latch, `reference/architectures/harmony-880-885/firmware.md`; the
   bootloader refuses an erase or a write below `0x010000` without its unlock and keeps the way back
   (`recovering-a-remote`, its 880 and 885 section); and each unit's whole configuration region is in the lab,
   read twice and identical (`tests/test_harmony_885_bench_reads.py`). The hazard a configuration itself can
   carry is the log append, which writes flash wherever base slot 2 says above `0x010000`, so a writer keeps
   base slot 2 at the values every configuration states and emits the append only on purpose,
   `tests/test_harmony_885_log_area.py`. The first write follows the order every unit has taken: the identity
   read, which is done; one block of A's own configuration written back unchanged; then a real write.

31. <a id="d31"></a>**The libraries are a base an application builds on, and their structure is a rule with tests.**
   *Taken in plan 013, `archive/plans/013-the-libraries-as-a-base.md`, on 7 November 2026, and recorded on 8 November
   2026, `todo.md` 7.3.9, once its steps but the FreeHarmony half of 7.3.6 were built.* The packages here are the
   specification in executable form (decision 4) and what FreeHarmony is built on, so their structure is held as
   firmly as a fact about a remote. The choices of plan 013 that are built:

   * **Two kinds of family, chosen in one registry by model**: a compiled family builds the container a remote is
     written with, a document family the documents a remote assembles itself, and a model no family serves is refused
     rather than given the Harmony One's shapes (plan 013 decisions 1 and 2, `todo.md` 7.3.3). The families' folders
     are named after their remotes, as `reference/architectures/` names them, so "touch" no longer names a family
     (7.3.2, 7.3.8).
   * **A base package below everything**, `packages/base`, the model table, the trailer checksum, the key codes and the
     one byte comparison, so the codec no longer depends on the USB package and its native module (decision 4 of the
     plan, 7.3.4 and 7.3.7).
   * **The codec's core loads anywhere and reads with no resource**: what uses Node sits in `*.node.ts` files behind
     `@harmony/codec/node`, and reading a configuration through the main entry asks its host for nothing (decision 5
     of the plan, 7.3.5).
   * **Explicit public surfaces**: each package's main entry is a list of names held by its surface test, everything
     else under a named subpath; test helpers in `@harmony/testkit`, which no product imports; `@harmony/lab` a test,
     bench and script dependency (decision 6 of the plan, 7.3.6, its library half).
   * **The write paths as library functions on write subpaths**, never on a main entry, with the units each may write
     held by the library and the journal required, the rails unchanged (7.3.10).
   * **Experiments beside their scripts**, never in a library's `src`; one reader for every script's command line,
     whose `--help` runs nothing; files named by subject rather than by todo step; and the codec's modules grouped
     into folders by what each is for, a large file split by re-exporting its parts (decisions 3 and 7 of the plan,
     7.3.1, 7.3.7 and 7.3.8).

   **The rules are the `architecture` skill**, `.claude/skills/architecture/SKILL.md`, which lists the packages and
   their dependency direction, says where a new model goes, and names the test that holds each rule and the few no
   test holds. 7.3.9 wrote the missing checks where a rule could be stated as a pattern, each with a control: the
   dependencies between packages held to a table with no cycle, what a library's `src` loads declared for run time,
   no relative import across packages, the test kit and the lab kept out of what a product loads, every module of a
   library's `src` reached from an entry or listed, no family importing another, one byte comparison, `experiments`
   typechecked, and names by subject. `code-for-a-family` stays a skill of its own, for the moment build code is
   written, and points to the new one for the families' kinds, the registry and the folders.

   **Why.** Five groups of remotes were added by the tracks that needed them, and three reviews from three angles
   found the same faults without seeing each other's work: one word for two remotes, the codec standing on the
   transport, a codec that could not load in a renderer, surfaces that made every helper public, test helpers and
   numbered experiments in library code, small helpers copied many times. None of them failed a test, so the rules
   are written where a session meets them and held by tests where a pattern can state them.

   **What it does not change.** No behaviour, no format reading and no rail: a step that would change an output is not
   a restructuring step. The write rails stay in `packages/usb/src/rails.ts` and on the transport, and `CLAUDE.md`
   "Never write to a remote" is unchanged. The FreeHarmony half of 7.3.6, its imports moved and `@harmony/lab` out of
   its product dependencies, waits for the pass that opens it up again, `todo.md` 7.3.

32. <a id="d32"></a>**Our own builds are held as references by their recipes and fingerprints, with the few codes
   their devices send; Logitech's compiles are not held at all.** *Taken on 9 November 2026, in the conversation that
   asked for one build from a recipe, plan 014, `todo.md` 7.3.11; corrected the same day, before anything was held
   under it, from committing the builds themselves.* The tests of what this repository delivers, compiling and
   syncing, must run on a checkout with no lab, so each reference is a recipe in `packages/codec/test/references/`,
   carrying its devices' codes, and in `references.json` the stamp it is built with and the SHA-256 of its build.

   **Why a fingerprint and not the file.** The first version of this decision committed the builds, which would have
   been about 5.4 MB for the first eleven, with another copy each time a change to the build moved one; five such
   changes came between the bench runs and the first references. A fingerprint loses nothing: a reference is fully
   determined by its recipe and the code at a commit, both in git, so the bytes it stood for are rebuilt there, and
   `packages/codec/bin/reference.ts --diff` does it and names the parts of the configuration that differ.

   **What stays out, and why it is not a matter of scrubbing.** The rule against committing a configuration was
   always about copyright: a compile of Logitech's is their generated data, and a configuration carries no account
   data in the first place, `samples/README.md`. So a compile of theirs, and a build composed onto one, stays in the
   lab. A recipe's carried codes are the archive's, a few devices' worth, no more than learning them off a remote
   would give, which the person judged acceptable for the tests; a Harmony Touch reference uses an invented account,
   John Doe's, never a real one's identifiers.

33. <a id="d33"></a>**Code and tests never name a todo; a comment says what it means in its own words, and open work
   points at a requirement.** *Taken on 10 November 2026, in the conversation that restructured `todo.md` around the
   FHSDK, the libraries, reference and tools an application builds on.* A todo is temporary: an item is ticked, a
   track file is archived or removed, a chapter is renumbered. A comment that cites one breaks when that happens,
   and when this was decided code and tests named a todo 1575 times in 610 files, which is what kept a track file
   from being renamed or removed at all.

   **The rule, for every comment, docstring and test header.** A comment is self-contained: it says what the code
   does and why, in its own words, and the tests confirm it. A mention that only records history ("moved in step
   X", "added for item Y") is not written, since git holds it. A reason that lived in a todo is written out in the
   comment. A pointer is kept only where the evidence is outside the code and no test of the code can show it:

   * **a fact about the remote's own behaviour**, read in its firmware or measured on a unit, points at its home in
     `reference/`, so a reader can check it and nobody simplifies it away;
   * **a decision**, by its number, above all on the write rails, so a refusal reads as deliberate;
   * **work still open** points at its requirement, below, by number. The code says what it does today, and a
     refusal says it at run time.

   Documents are not code and keep naming todos where that is their job: plans, the frozen archive, `CLAUDE.md`,
   the skills and the todos themselves.

   **The requirements are the permanent home of open work.** What the FHSDK must be able to do for an application
   is a list of requirements, each with a number `R1`, `R2`, ... that is never renumbered or reused; a requirement
   dropped stays, marked withdrawn. Each bench model has a status per requirement: met, open, impossible on this
   model (with its evidence), or unknown, which counts as open. **Met** means in the FHSDK, tested, and, for
   anything that touches a remote, shown working on a bench unit of that model; a build that passes every test and
   never ran on the remote is open. The requirements and the statuses are data in the FHSDK, which a capability API
   returns per model with the model's properties (its limits, screen, favourites and keys, from its family), and the
   table in `docs/remote-requirements.md` is generated from that data with a test that the two agree. An application
   offers a feature where it is met and has the other statuses for a developer.

   **A met is proven by a test, refined the same day.** A met typed beside the test that showed it was a link nothing
   kept true when the test changed, so a test names the requirement it proves, `proves` in `@harmony/testkit/proof`
   and `tests/proves.py`, and a model's met is derived from those proofs, with a bench record where the requirement
   shows on a remote; only open, unknown and impossible are written by hand. What an application reads is generated
   from the proofs, `packages/base/src/proofs.ts`, and so is a checklist per bench remote under `todo/`, listing only
   what is possible on it.

   **Held by** a guard test over the code and the tests, with the mentions that remain as a debt list that only
   goes down, once the sweep that removes them has run; until then this decision and `CLAUDE.md` are the rule for
   everything new.

34. <a id="d34"></a>**The two bench Harmony 785s may be written to.** *Taken on 13 November 2026, after both had been
   read whole on first contact.* Both `h785_a` and `h785_b` are permitted write targets. Nothing was written to
   either when this was taken. **Permission is not a write path**, as decision 30 says for the 885: no write
   path names a 785 yet, and each opens as its own step with its own demonstration, one block written back
   unchanged before a real write, as every unit has taken.

   **What has to be read before the first write**, because the 885's write rests on builds the 785s do not run.
   The 785s run the Harmony 720's application 4.5, where the 885's write end, its cache drop and its restart, and
   the staged install status were read in application 4.4, and the configuration writer refuses a commit on any
   other build. And their bootloaders differ from each other and from the 885's: unit A's is a 4.4 build no
   image here held before it was read, unit B's the 720's 4.2 with the skin set to 45, where the 885's
   refusal of an erase or a write below `0x010000` without its unlock was read in its 4.0. So the start check
   with its fall back to the built in configuration, the write end and the install status are read in
   application 4.5, and the refusal below the application in both bootloaders, before anything is erased.

   **Why the risk is accepted.** The platform is the 885's, on which two units have taken whole configurations;
   the 720's start check has already been compared with the 885's, `reference/architectures/harmony-880-885/
   firmware.md`; and each unit's whole flash is in the lab, read twice and identical,
   `tests/harmony_880_885/test_harmony_785_first_read.py`. Base slot 2 is kept as every configuration states it
   and the log append is emitted only on purpose, for the reason decision 30 gives.

35. <a id="d35"></a>**The bench Harmony 515 may be written to.** *Taken on 13 November 2026, with the 785s'
   decision.* `h515` is a permitted write target; nothing was written to it when this was taken. **Permission is not
   a write path**, decisions 30 and 34: no write path names a 515 yet, and each opens as its own step, one block of
   its configuration region written back unchanged before a real write, as the Harmony 525's first write was.

   **What has to be read before the first write.** The 515 runs on the Harmony 525's platform with an application
   of its own, 3.4, where the 525's one write was made under 3.0. The platform's hazards are the 525's, all of them
   in the `harmony-525` skill: an erase bounded only by the flash part, with the application one 64 KiB block below
   the configuration and the safe mode image below that, and safe mode destroying the application. So the block
   rehearsal's addresses and the 525's write rails are checked against the 515's own memory before they are
   applied, and safe mode is never entered.

   **Why the risk is accepted.** The unit's configuration region is in the lab, read twice and identical, together
   with both of its stored firmware images, `tests/harmony_5xx/test_harmony_515.py`; and the 525's block write on
   the same platform came back byte for byte.

36. <a id="d36"></a>**A Harmony Elite set, its remote and its hub, is on the bench, to be read in full; nothing
   may be written to either.** *Taken on 13 November 2026, after each had been identified on first contact.* The set
   arrived second hand, in an unknown state, and is not yet linked to an account of ours. The units are `elite`, the
   remote, skin 111, and `hub`, skin 106, recorded in the lab's `units/` from the serial each states, since neither
   answers to `/sys/guid`.

   **What reading in full means on this generation.** It has no command that reads memory; its firmware is
   Logitech's published image, held in the lab. What it stores is reached through its request channel, `/sys/hlapi`,
   where a request is a write of a request line even when the engine's answer changes nothing. So the remote's
   channel opens for **the two reads the Touch's carries and nothing else**, `TOUCH_READ_ONLY_SKINS` in
   `packages/usb/src/rails.ts`, a list of its own beside the Touch's, so the sync and the recovery requests stay
   refused to it whatever the flags. It runs the Touch's image byte for byte, so the names and what the two reads do
   are the ones read for the Touch, and the rail holds it to that build.

   **The hub's channel stays closed until its own image is read.** Its USB program is a different build, read only
   as far as its name table, `docs/predictions/harmony-hub.md`: `/sys/hlapi` is registered there, and what the hub's
   engine answers on it, in the mode a hub runs in, is not read. A remote in the mode this one reports takes its
   stored documents from its hub, so the setup itself is read off the hub once that is.

   **Why no write.** None was asked for. A write opens as a decision of its own, as every unit's has.

37. <a id="d37"></a>**The application's document is plain data of the FHSDK, with functions beside it; no
   classes.** *Taken on 14 November 2026, [plan 017](plans/017-contracts-first.md).* The document an application
   holds for one remote is the recipe, the same value `buildFromRecipe` takes, so an application builds no model of
   its own and translates nothing when it writes. What it gets beside the types is a toolkit of functions: ones that
   change a document and return a new one, keeping the whole consistent, so that removing a device also takes it out
   of every activity, key and sequence that used it; ones that answer what a document holds; and a check that returns
   every problem as a list an application can show at the field it concerns, without building. An application needs
   no knowledge of how a recipe is laid out.

   **Why data and functions rather than objects with methods.** The document goes to disk, crosses the boundary
   between an application's two processes, and sits in an undo history, and plain data does all three as it is,
   where an object loses its methods on the way and has to be taken apart and put together at each crossing. An
   interface that redraws when it is handed a new value needs nothing more than a function that returns one. An
   object with methods that each return a new object would serve too; it was weighed and not chosen.

   **What follows from it.** The recipe has to hold everything that belongs to a setup, since whatever it lacks an
   application will keep in a model of its own, and the translation this decision removes comes back. What an
   application keeps about a remote that is not the setup, which unit it is and where its backup lies, sits around
   the document and not inside it.

38. <a id="d38"></a>**The FHSDK's contracts come first, and FreeHarmony is built against them while the inside is
   filled in.** *Taken on 14 November 2026, [plan 017](plans/017-contracts-first.md), and it reverses an
   arrangement of 8 November 2026*, under which FreeHarmony stayed apart until the libraries were a complete base and
   was then to be opened up in one pass. The outside of the FHSDK for everything an application does, the document
   toolkit, finding a device, a sync that reports what it is doing, is written down as types and functions and held
   by the surface tests of [decision 31](#d31) before every remote has every ability. **A contract is proven by a
   walking skeleton that really works**, one path from finding a device to a remote running the setup, on two
   remotes, one of each kind of family: the spare Harmony One and the Harmony Touch. A contract shown on one kind
   alone may not fit the other. A pretend remote lets an application run a read and a sync, with their progress and
   their failures, with nothing attached.

   **Why the reversal is safe now.** The reason for keeping FreeHarmony apart was that it stood on ground that
   moved. A fixed outside with a test on it, a skeleton that shows it works and a version number on every release,
   [decision 39](#d39), take that reason away. An ability a model does not have yet is already an answer: the
   capability API says per model what is proven, an application offers that and gains the rest as it lands.

   **The one condition.** FreeHarmony reaches the main entries and the named subpaths and nothing inside them.

   **The everyday Harmony One takes no part.** Everything is tried on the spare, which may be wiped and rebuilt as
   the work needs; nothing in this changes which units may be written.

39. <a id="d39"></a>**The FHSDK is released in numbered versions, and FreeHarmony takes it through its
   `package.json`, never as the folder next door.** *Taken on 14 November 2026, [plan
   017](plans/017-contracts-first.md); it replaces the `link:` dependency [decision 4](#d4) and "The two
   repositories" describe, from the first release on.* While FreeHarmony reads the sibling folder, every commit
   here is in the application at once, a half finished change included, and two tracks that move at the same time
   are in each other's way. With versions FreeHarmony stays on one until it chooses the next, the FHSDK moves
   freely, and a change of a contract shows in the number. Something FreeHarmony needs that the FHSDK lacks, or the
   other way round, is an ordinary change to the outside. Requirement R75 states the ability; this moves its work to
   directly after the skeleton. How a version is published is that work's first question. *Adjusted on 16 November 2026 by
   [decision 45](#d45):* "never as the folder next door" holds for what FreeHarmony commits. A local override to the
   folder while developing is allowed, as long as it is not committed.

40. <a id="d40"></a>**The Harmony Hub and the Harmony Elite are supported as every bench remote is, and the FHSDK
   drives a hub a little.** *Taken on 14 November 2026, [plan 017](plans/017-contracts-first.md).* Each gets a row
   in the requirements and a checklist, the Elite as a remote and the hub as one too: it is sold on its own, and for
   these lists it is a remote without keys that has more, reached over the network, joining a Wi-Fi network,
   changing hands and knowing the smart home devices it found. Those are requirements of their own, R84 to R88. **They
   are a hub's alone**: on every bench model that is not a hub this project does none of them, and each stands there
   as impossible by this decision, the FHSDK reaching such a remote over its cable and by its keys.

   **Driving, in a small part.** Every other remote is set up by the FHSDK and tried by its keys. A hub has none, so
   the FHSDK also asks it to start and stop an activity, to send one command of a device, and for the activity that
   is on. Without that a setup on a hub cannot be tried, and with it a bench test runs against the infrared monitor
   with no hand on a key. Driving lamps, locks and thermostats live is a controller, another product than a
   configuration tool, and is left out.

   **What this does not open.** [Decision 36](#d36) stands: nothing is written to the bench set. Writing a setup,
   setting the Wi-Fi network, taking a hub over and sending it a command are each a request that is not a read, and
   each opens behind a rail and a decision of its own, in the order every unit has taken.

41. <a id="d41"></a>**The FHSDK asks the catalogue and Logitech's service, not the application, and the catalogue
   reaches a user a device at a time.** *Taken on 14 November 2026, [plan 017](plans/017-contracts-first.md).* An
   application asks for a device by manufacturer and model and is handed candidates; it never sees an infrared
   code. The archive of [decision 15](#d15) is read over the network from its own index, one device at a time, and
   kept in a local cache; the whole archive on disk stays as the other source, for whoever wants all of it. A
   document carries the definitions of its devices, which a recipe can since plan 014, so a setup stays editable
   when neither the archive nor Logitech's service answers. Each definition keeps saying where it came from,
   [decision 11](#d11). Logitech's service stays what it was: optional, with the user's own credentials, the user
   seeing what is fetched.

   **A user's documents are the user's.** The FHSDK and an application create, read, change and delete them and do
   nothing else with them. What this repository publishes is ruled elsewhere and is a different matter.

42. <a id="d42"></a>**No test reads the infrared archive's checkout. Tests read a sample of it in the lab, and a
   measurement over the whole archive is not a test.** *Taken on 14 November 2026.* The archive of
   [decision 15](#d15) is a third party's living repository: a pull moves the checkout to a newer release, and
   eleven tests that held one release's totals failed on such a pull. A test that needs a file of the archive
   takes it from a copy of ours instead, taken once and kept as it was copied: the devices, codesets,
   manufacturers' indexes and protocol definitions the tests use, in the archive's own layout, in the lab, since
   the files are Logitech's and decision 15 lets none of them into this repository. What this repository holds is
   the list, every path with the SHA-256 it was copied at, `packages/lab/ir-archive-sample.sha256`, and a test
   holds the lab's copy to it. A test that needs one more file gets it by a line in the list and
   `make archive-sample ARCHIVE_SAMPLE_ARGS=--take`; the sample moves to a newer release only on purpose, whole.

   **A count over the whole archive is a measurement**, a statement about one release of somebody else's
   repository and not about this project's code: how many of its codes a table reproduces, how many commands name
   no definition. Those stand in `*.measure.ts` files beside the tests, are run by `make archive-measure` and
   never by the suite, and name the release they were taken at where their numbers move with it. Where a test
   searched the whole archive for an example, the search is done once, when the sample is taken, and the example
   is listed. The checkout stays what the scripts over the whole archive read, and what an application's own
   source of the catalogue is, [decision 41](#d41).

43. <a id="d43"></a>**A document has one shape for every remote, and the toolkit is the same for every model.**
   *Taken on 15 November 2026, [plan 018](plans/018-one-document-shape.md).* A document holds no block that only
   one family reads: devices, activities, keys, screens, sequences and settings are the same fields on every
   model, and adding a device or changing what a key does is the same call whatever remote the document is for.
   What a model does not have is answered by name as not on this model, and what nobody has built yet as not
   built; neither is a refusal, a word kept for a rail or a check that says no. Whether every corner can be made
   the same is not promised, and where one cannot, the difference is a named answer and never a second shape.

   **Default maps are derived by rule, per family, and a person reviews them.** What a new device's keys and
   screen do comes from one derivation that the build and the questions share, so an application can show the
   whole map, bound or not, before anything is built. A rule is scored against Logitech's choices once, as a check
   on the rule, and does not have to equal them.

   **A person's change is the document's, and the catalogue never replaces it.** A device's timing and, where a
   model can carry it, the sending of one command are stored beside the catalogue's definition and never inside
   it, so fetching a definition again leaves them as they were. Everything about one key can be asked: what each
   press does, whether that is the default, and the settings its command is sent with.

44. <a id="d44"></a>**An activity is never invalid, and no role is required. Removing a device marks every activity
   that used it as needing attention, and an activity can be switched off.** *Taken on 15 November 2026.* Roles stay
   in the document as the shortcut an activity's default key map is derived from, and as what a remote's own files
   carry; nothing refuses an activity for a role nobody has.

   **Needs attention.** Removing a device from the document may leave an activity that used it in a state the person
   does not want, so every activity that used it is kept and marked, with the reason stated in keys: every press of
   the activity whose answer the removal changed, what it did and what it does now. It is still built and synced,
   since a mark is a note to a person and not a fault. **The mark is stored in the document because it cannot be
   worked out from it**: after the removal the document no longer holds the device, so nothing in it says what the
   keys did before, and a mark derived from the document would vanish at the moment it is needed. An application
   clears it with one call, at a moment of its own choosing; nothing clears it of its own accord, since only a person
   can say the activity is now as they want it.

   **A change a person makes to an activity itself sets no mark.** Dropping a device from an activity, or changing its
   roles, is done by someone looking at that activity, so the change reports the presses it made otherwise as its
   effects instead.

   **Switched off.** An activity can be switched off on purpose: a stored field, on when absent. A switched off
   activity is left out of every build and sync, as if removed, and keeps its id, so switching it on again gives the
   same activity; the build's result and the sync's outcome say which were left out. **The switch is not derived**
   from anything else in the document, an activity with no device or a mark among them: a person's choice to leave an
   activity out and a state the FHSDK might judge unusable are two things, and taking one for the other would drop an
   activity the person still wants. A model's limit on activities is the remote's, so it counts the activities
   switched on.

   **Logitech's client does otherwise, and this project does not follow it.** Stated by Logitech, in their client and
   not measured: by its code, MyHarmony deletes the activities a removed device is used in,
   `DeleteActivitesForThisDevice` in its dashboard's device view. Here the activity and everything else the person
   built into it stay, and the person decides.

   **Not decided when this was taken**: an activity that cannot work at all, such as one that uses no device. It was
   looked at separately, and decided below. Measured when this was taken, as a record and not a decision: the Harmony
   One, 600, 650 and 700 built one, and the Harmony Touch and the Harmony 350 refused it.

   **No device, no activity.** *Added on 16 November 2026.* An activity that uses no device takes no part in a build or
   a sync, exactly as a switched off one, on every model: it stays in the document, is left out before any family
   builds, and the build's result, the sync's journal and its outcome name it with the reason, `no-device` beside
   `switched-off`, the latter named where both hold. It is not an error and the document is not refused, since an
   activity is never invalid; the check notes it. A model's limit counts only the activities that take part, switched
   on and using a device, and a change that leaves an activity with no device says so. The switch above stays a stored
   choice and is not set by this: giving the activity a device again makes it take part, with nothing else to undo. The
   Harmony Touch's and the Harmony 350's own refusals are no longer met on the way from a document to a build.

45. <a id="d45"></a>**A release is the packed packages attached to a GitHub release, under the prefix
   `@freeharmony-sdk`, with `codec` named `config` and `corpus` named `remote`, and no released package depends on
   the lab.** *Taken on 16 November 2026; it answers the question [decision 39](#d39) left, how a version is
   published.* Three routes were compared. The public npm registry gives a name and a version, and a version
   published there can never be taken back and the name is claimed for good. GitHub Packages gives the same and asks
   everyone who installs for a token, even to read. The packed files attached to a GitHub release need no token, can
   be withdrawn, and carry one version for every package, so that is the route for now; npm may follow later, which
   is why the prefix is chosen now as one that can still be registered then. **The prefix says SDK**, as
   `@aws-sdk` does: the libraries are MIT and the application is GPLv3, and a name that says which of the two a
   package is keeps them apart for a reader too. **Two packages are renamed before anything is released**, folders
   and import names together, since afterwards a name is in every import of an application: `codec` becomes
   `config`, because what an application takes from it is creating, changing, questioning, checking and building a
   configuration, and `corpus` becomes `remote`, because it is what reads a remote and syncs to one, where corpus
   was this project's word for the configurations in the lab. **No released package depends on the lab locator**:
   an application has no lab, so what a released package needs it is given by its caller. **While developing, an
   application may point at the folder next door or at the packed files built locally**; what it commits names a
   released version. The first version is 0.1.0, a number that says the outside may still change.

46. <a id="d46"></a>**Favourites belong to the device whose codes tune them, and nothing moves them to another
   device.** *Taken on 18 November 2026.* A favourite sends a device's own commands, so it is that device's: an
   activity shows the favourites of the device it changes channels with, and holds none of its own. **Removing that
   device removes its favourites**, on every model, the Harmony Touch included, and the change says so. **Switching off
   or removing the activity that showed them moves nothing**: no rule hands the favourites to another activity, since
   another activity changes channels with another device and the same numbers would then go to a device nobody chose;
   the person chooses again, and the change says that no activity shows them now. This replaces the rule the toolkit
   had, which moved the Harmony Touch's favourites to the first activity left with a channel changing device; that rule
   was this project's own and never measured against Logitech's software. The Touch's own documents mark the one
   activity whose channel changing device tunes them, `IsTuningDefault`, so on that model the mark follows the
   document's device and is dropped with it. The aim behind it is one model of a setup for every remote, which each
   model's capabilities narrow, rather than a model per family.

   **Not decided here**: favourites that are more than channels. The application is expected to make favourites more
   generic than a channel number; when that is designed, it is a decision of its own.

47. <a id="d47"></a>**A user's own remote is written through an adoption record the application holds, beside the
   bench units' list, which does not widen.** *Taken on 18 November 2026.* A remote the application has never seen is
   **adopted** first: the FHSDK reads which unit it is, the identity block's two GUIDs on a remote that has one and the
   serial on a Harmony Touch, then its whole configuration twice, and refuses unless the two reads are identical. What
   it returns is the **adoption record**: the model, the unit's identity and the whole backup. The application keeps
   it with the user's data, as it keeps the serial, and the FHSDK stores nothing. **A Harmony Touch is adopted by a
   sync that changes nothing**, added on 19 November 2026: its documents cannot be read off it for a backup, so the
   adoption runs the sync that answers what the remote asks with what it hands up, and the backup is the set it handed
   up. That sync is a write, the documents going back unchanged under a tag of ours, and it is the route the bench
   Touch was put back by. *Corrected on 19 November 2026*, when it was built: a Touch hands up only the documents
   changed on its own screens and every other document it asks for is answered unchanged, so its body never crosses
   the cable. The backup is each of the six documents by address and tag, with a body only for what was handed up,
   and a document it holds no body of cannot be put back from it. *Corrected again on 27 November 2026*, under
   [decision 51](#d51): once the read back of one stored document was measured on a unit, the adoption reads each of
   the six it did not have in hand back after that sync, so the backup holds a body of each; a read back that stops
   after its put leaves the record saying which document is still queued, a sync through it refuses, and the adoption
   is taken up.

   **A sync to a user's remote takes that record in place of a label of the library's list**, and every rail of a write
   stays as it is. On top of them the write refuses unless the unit on the cable is the record's unit, by the same
   comparison the bench units take; unless the remote still holds what the record says it was left holding, the backup
   or what the last sync of that record wrote, or else a new backup is taken first; unless the model is one whose
   write path a demonstration was performed on, the Harmony One, 600, 650, 700, Touch, 300 and 350, the Harmony 885
   waiting for a build from a document; and unless the remote's firmware build is one whose write end was read. **A
   build nobody has read is refused before anything is opened to write**, and the FHSDK says so up front, so a user on
   such a build is told why their remote cannot be written; the list of builds grows by reading, never by assuming.

   **The switches stay**, `HARMONY_ENABLE_WRITES=1` with the write path's own: the application turns them on
   deliberately, for example when its user allows writing, and without them the libraries stay read only. **The bench
   units keep their own list**, by the label of their records in the lab, and nothing about adoption adds to it: the
   adoption record is a second door beside the list, and a unit on the list is adopted only to test the door.
   *Corrected on 19 November 2026*: this said a unit on the list is not adopted, which contradicted testing the door
   on bench units only; the bench script that adopts refuses any unit that is not on the list, so the door is tried
   on nothing else.

   **Amended on 4 December 2026: the backup is its own call and the sync never takes one.** Three calls, each on its
   own: the adoption, which reads the whole backup, at onboarding and whenever the person asks for a backup; a read
   only call that says whether the remote still holds what the record says, from the few bytes the fast sync already
   compares, so the application can tell whether a new backup is worth making; and the sync, which writes and takes no
   backup of its own. **The application decides what to do with that answer**, for example to offer the person a
   backup first; so a sync may write a remote that differs from its record when the application asks it to. This
   replaces the clause above that a sync through a record refuses unless the remote still holds what the record says
   "or else a new backup is taken first"; every other clause stands, the unit check against the record's identity
   above all. The ground: an application keeps a backup from the onboarding and knows whether it has one, so making
   one inside every sync that meets a changed remote is a choice the person should make, not the library.

   **The everyday Harmony One stays excluded while the libraries are developed.** It is a user's own remote and the
   adoption door would take it; this project tests that door on the bench units only, and changing that is a decision
   of its own.

   **Not decided here**: a record of ours inside the configuration, [decision 48](#d48). It says who built a
   configuration and from which document, never which unit holds it, since the same file can sit on two remotes; the
   unit is told by the remote's own identity alone, as section 226 chose.

48. <a id="d48"></a>**Every configuration we build carries a record of ours, which the remote never reads and
   which never identifies a unit.** *Taken on 18 November 2026.* It is written where the firmware never looks, in
   base slot 0 kept apart from Logitech's name tree on the compiled families, and on a family whose configuration has
   no such place, where that family's own form allows one; a family with no place carries none and says so. **It
   holds**: that the configuration is ours, the record's own version, the version of the FHSDK that built it, and the
   document it was built from, whole,<!--superseded--> so that our own build read back off a remote is that document
   again rather than a reconstruction from its bytes (R3).<!--superseded--> *Corrected on 23 November 2026* by [decision 52](#d52): the
   document stays with the application and is not carried; the record names it by its id and a checksum, and states
   per device its name and catalogue device and per activity its name and type, for a takeover to start from. A
   configuration without one reads as having none.

   **It is written only where it is shown safe**: on a firmware build whose section seeker was read and found never to
   reach base slot 0, or the family's equivalent. A build not yet read gets no record rather than an unchecked one.
   **It is never a rail**: which unit is on the cable is the remote's identity, decision 47, and whether a remote still
   holds what was written is a comparison of its bytes; the record answers only who built the configuration and from
   what.

49. <a id="d49"></a>**What plan 019 left open about the document, decided.** *Taken on 22 November 2026*, on
   [plan 019](plans/019-whats-outside-the-recipe.md)'s proposals 4, 5 and 7 to 10.

   * **A Harmony Touch's favourite channels are stated in the document**, each with its name and its picture, so an
     application keeps none of its own, and a sync that leaves and later restores the activity showing them has them
     to give back. A sync that reads a remote's own changes to them into the document is not built. *Added when the
     build was written:* each channel goes to the remote as a channel added by hand, its number and name under a
     service of ours, and with no picture until a channel's picture is built, so its tile shows its number. A channel
     stated twice for one device is refused, since the remote's screens find a favourite by its number and its
     station and act on the first; so are more than the 50 the remote holds, and an account naming no household,
     for which the remote asks for none of the three documents. The favourites of a device no activity shows are a
     note and go nowhere. *Added with the follow ups, 28 November 2026:* **an empty list is stated, and is not the same as
     none**: a device stated with an empty list gives the remote favourites documents holding none, so favourites a
     person took away are gone from the remote too, where a device stated with no list leaves the remote its own,
     answered 304; the compiled families build the two alike. **The provider's line up is kept**: the channels are
     filed under the service of the line up the remote holds, where the account knows it, so the remote is asked for its
     own line up, answered 304, and its add screen keeps offering the provider's channels; a line up of ours, empty,
     goes only where the remote holds none, and after a set with no favourites activity, whose commit keeps no
     favourites document, the line up an adoption read back goes with the channels. **Two channels that send the same
     digits**, `07` and `7` on a device whose tuning pads to three, are a note of the check naming both, never a
     refusal.
   * **A picture of the person's own sits inside the document, as base64**, when pictures are built: a picture for
     these screens is small, and a document complete in one file needs no second thing handed over at a sync and no
     refusal for a picture that is missing. **No picture of a person's own is built now**, on any model.
   * **An activity may state an icon by its name in Material Design Icons**, which wins over the icon of its type.
     The Harmony One draws it where it draws the type's; the Harmony Touch's build draws it into the activity's own
     picture; a model that shows no icon ignores the field, so a document stays valid across models. *Added when the
     builds were written:* the Touch's picture is drawn at the 70 by 70 of the remote's own activity pictures with a
     twin of 45 by 45, its glyph in the screens' green and the twin's in white, named by the first 32 hexadecimal digits
     of its bytes' digest under a store of ours, as our background is. **A model with no place for an icon ignores it**,
     as the first sentence says: the Harmony 650, whose screen draws no activity icon, and the Harmony 300 and 350, which
     have no screen, build as if none were stated, and the check says once, as a note, that the model shows no activity
     icon. A model whose reference does not say whether it could show one, the Harmony 600, 665 and 700, refuses a
     document stating one as not built.

     > This said a model whose build draws no icon still refuses a document stating one as not built, and that ignoring
     > it there is not built<!--superseded-->, which kept a document stating an icon from building on the models the
     > first sentence says ignore it, until the follow ups of 28 November 2026 made those builds read it as nothing.
   * **A Harmony Touch's background is one colour the person chooses, and no picture.** Its screens draw their text in
     fixed colours and darken nothing behind it, [the Touch's display](../reference/remotes/harmony-touch/display.md),
     so the colour has to carry white text: the model's capabilities state that, a function answers whether a colour
     does, and the check refuses a colour that does not. The build draws a picture of that colour and delivers it as
     the background. The Harmony One keeps its free choice of text and background colours, both being ours. The
     Harmony Elite is not decided, nothing of its screens being held.
   * **The kind of help, Smart or Full, is decided with the building of an activity's help**, `todo.md` 7.5, since no
     build makes an activity's help yet.
   * **A command's own parameters live on the command in the document**: how many times a press sends it, how long
     one press holds it, how long a held key waits before it repeats and how fast it then repeats (R89). A person's
     value wins over the catalogue's and holds wherever the command is sent. The Harmony Touch's hold time on a step
     is how its build carries the second out, and is no field of its own. *Added when the compiled families' leftovers
     were built, 28 November 2026:* **a hold is the least the remote sends and less than one frame more**, its frames
     counted at the length the code plays and not the length its definition states, which Logitech's compiler uses
     for the catalogue's held power steps and which the builds keep for those; **a count on a code sent once and then
     followed by short repeat frames is that many repeat frames**, as Logitech's compiles write a device's count on
     such a code; and **a lead in is refused for the one command where it cannot be sent**, a command a sequence or an
     activity's steps send on the Harmony 600, 650, 665 and 700, which send it there as a copy with no silence in
     front, and built wherever else a family builds one. *Added when the Harmony Touch's engine was read for it, 28
     November 2026:* **on a Harmony Touch none of a command's values has a form**: its engine holds a code for a time
     only on a step of a device's own lists, never where a key, a screen entry, a sequence or an activity's own steps
     send it, so a command's hold, which holds wherever the command is sent, is refused as not built there, as are the
     count, the device's alone, a held key's wait and pace, the remote's own program's, and the lead in, the device's
     silence before every code.
   * **A key that starts another activity and a hidden activity are not built**, on the Harmony Touch or elsewhere,
     until a requirement asks for them.
   * **The document states a language, and every fixed word a build writes comes from a language file.** The
     document holds a language code and starts on English. The FHSDK holds a file per language per family, a label's
     name to its text, English the first and for now the only one, and the builds of the compiled families take their
     words from it and state none themselves. A model's capabilities list its languages, and the check refuses a document stating a language
     not on its model's list. A label a listed language's file lacks is built in English and reported, so a
     translation half done still builds. A language comes only from a file in the FHSDK: an application hands a
     build none of its own, and a new translation arrives as a contribution to the repository. **Only languages written in Latin letters**, on every model: the Harmony Touch's
     firmware words its own screens and holds Russian among its thirteen, and that one is not offered. On a Touch the
     code chooses the firmware's language through the account description. Logitech's translations are theirs and
     are not copied into a file of ours. *Added when the language was handed down to the builders, 28 November 2026:*
     the report is the build's `untranslated`, each word once by its family, language and key; a family lists the
     languages it has a file for, so a file entered is a language listed; and the Harmony One's words a reader finds a
     screen by stay English for now, beside their readers, `todo.md` 9.7.6.1.
   * **The adoption record of decision 47 is the record an application keeps per remote, and it gains two things**: the
     moment the last build that erased was made at, so a write that stopped part way is run again from the document
     and the record alone, and on a Harmony Touch the account's description, taken once at the adoption, since every
     Touch build needs it. An application then keeps the document and the record and nothing else of ours. The folder
     a Touch sync keeps its run in stays the application's choice, and a person's Logitech credentials are never in a
     record. No second type is stated beside the record.
50. <a id="d50"></a>**A setup made with Logitech's software is taken over with the person choosing each device, and the archive over the network is read at its newest release.** *Taken on 22 November 2026*, for requirements R83 and R81.

   * **The person chooses each device, one by one.** A configuration states a device's name and its codes as
     numbers, and neither its make and model nor a command's name. Finding the device from its codes needs the whole
     archive on disk, which an application reading the archive over the network does not hold. So a takeover hands
     the application what is still open: which devices are to be chosen, which activities there are, and each name it
     could not read, for the person to give.
   * **Each choice is checked against the remote**: how many of the codes the remote sends for the device are in the
     code set of the device chosen, said as a count, so a wrong choice shows before anything is built from it.
   * **A device that is not found keeps its codes as they are.** The person gives it a name and, where wanted, its
     kind, and each of its commands is named after the key or the screen label it sits on. A takeover is so always
     completed, and no device is left out for not being in the archive.
   * **A Harmony Touch's stored documents are read back before the first release**, `todo.md` 14.2.3. This said
     after the first release<!--superseded--> until decision 51 widened the release to every model built so far
     and held each to a backup before anything is done to it, which a Touch cannot give without that read. The
     one route that hands a stored document over changes its tag and reloads the remote's engine, was never run on a
     unit and is refused by the request rail; opening it is a decision of its own, decision 51.
   * **The archive over the network is read at the newest release the publisher lists**, which the FHSDK gives an
     application as a list, newest first. Where the newest gives trouble, the application offers the person an
     earlier one from that list. The measurements over the whole archive stay at the release they were made at,
     decision 42, and bind no application to it.
   * **A search by the model alone over the network is a download the person sees.** *Added on 28 November 2026, for R9.*
     The archive offers no list of models across manufacturers, so that search needs every manufacturer's model list
     of the release read, thousands of small files. They are never fetched behind a search: the source answers whether
     they are in the application's cache and how large they are, and fetches them only when asked, a few at a time
     through the application's own fetch, reporting how many of how many and their bytes, stoppable and taken up
     where it stopped. Until they are all there a search by the model alone says what is missing and what the
     download is; once they are, it is answered as from a folder.

51. <a id="d51"></a>**The first release covers every model built so far, each with the core loop on a person's own remote, and what was left open about a takeover is decided.** *Taken on 23 November 2026*, for the release held back in `todo.md` 3.2 and requirements R6, R42, R66 and R83.

   * **The models are the Harmony One, 300, 350, 600, 650, 700 and Touch.** For each the core loop works on a
     person's own remote before anything is released: what the remote holds is backed up, a setup is taken over or
     started fresh, edited, built and written. Everything else a model lacks is listed for that model as not yet
     there, and the release does not wait for it.
   * **Nothing is done to a remote before what it holds is backed up, on every model.** A Harmony Touch gives its
     stored documents back by one route alone: a resource put that names a document and carries none, after which
     the remote hands that document up. So that request is opened on the Touch's request rail, behind the Touch's
     two switches and a check of what the request carries, since the same request with a document is a write. It
     is run first on the bench unit, one document at a time, each compared with what the bench holds for that unit.
     Pictures come back by no route, so a backup of a Touch holds none.
   * **A device of a takeover keeps what the chosen device does not know.** The person chooses a make and model;
     every code the remote sends that the chosen device holds is taken from it, and every code it does not hold
     stays as pulses in the document, a command named after the key or the screen label it sits on. A device that
     is not found is the same rule with nothing matched. A code is held as pulses, the form a learned code has, and
     never as one family's stored bytes, so a setup moves to another model with it.
   * **A choice that could not be checked is said so.** Where the remote's codes for a device spell no number,
     the check answers that it could not look, apart from a count, and the takeover says per device how many codes
     came from the chosen device and how many stayed as the remote had them.
   * **A takeover is scored by behaviour.** A configuration Logitech's software built is taken over, the document
     built, and the two held together: per activity what its start switches and what each key and screen entry
     sends. It runs over every such configuration held, on every model of the release.
   * **Where Logitech's compiler puts a step of an activity's start and end is read from a compile made for it**,
     on a test account, for a Harmony One and for one of the 600, 650 and 700, since no configuration held shows
     one.
   * **A sequence is written by its commands and in no other form.** The reference setups are written so and their
     fingerprints recorded again, the built configurations shown equal byte for byte outside our record, and the
     form by key scans leaves the document.
   * **The contrast a Harmony Touch's background must give white text is a value of the document**, optional, at
     least 1; left out it is the model's, which the capabilities state. *Added when it was built, 28 November 2026:*
     it is `BackgroundContrast` among the document's settings, a number from 1 to 21, 21 being white on black and
     the most any colour gives, a bound of ours; it is written into no document of the remote's. A contrast the
     colour stated beside it does not give is refused on both, each in the colour's words, since the two are one
     judgement.
   * **A write does not ask a Harmony 600, 650 or 700 for its sync screen.** The request is one more command on
     the write path, for a picture, and what a remote does that never answers it is not read. An application shows
     what a read and a write are doing instead, so every model reports a count where it has one: the 300 and 350
     per piece of their file, the Touch per document.

52. <a id="d52"></a>**Our record names the document it was built from and does not carry it, and a document has an id of its own.** *Taken on 23 November 2026*, changing [decision 48](#d48), for requirement R3.

   * **The document stays on the person's computer.** The record names it by its id and by a checksum, the SHA-256 of
     the document as it was built over its JSON written in one canonical form, its members sorted by name, so the same
     document gives the same checksum whatever order it was written in. The note of the library entry a device was
     copied from is left out of it, [decision 58](#d58). An application that reads a remote holds each
     document it keeps against the record and is told whether it is the same document, the same document changed since,
     or another. Where the document is gone, that is the person's to settle: the remote is taken over again.
   * **Beside the id and the checksum, what a takeover needs to start from, and nothing else**: per device, in the
     document's order, its name and the catalogue device the document states, its entry with the manufacturer and the
     model where the document states them, and none for a device kept on the codes a remote stored; per activity its
     name and its type. No command, code, key, sequence or setting. A takeover of a configuration carrying a record
     offers these as its choices, so a person does not look every device up again, and may still choose otherwise.
   * **The record keeps its place and its rules**: base slot 0 after the name tree, written only on a firmware build
     where that place is shown safe, retired by an edit in place, padded to 16 bytes and held by a CRC-32. It never
     identifies a unit and is never a rail, decision 47. Its own version is 2, and a record of another version is
     answered as such and read no further; no code reads the earlier shape, since nothing was released with it. Its
     size limit is 8 KiB, which fifteen devices and two dozen activities with long names fit, and a document whose
     record would pass it is refused by the build and said by the check, as before. The Harmony Touch's documents carry
     none, as decision 48 said for a family with no place.
   * **A document's id is made when a document is made**, by `recipe.create` and so by a takeover, and kept through every
     change. A document moved to another model is a new document with an id of its own; a copy into a document keeps
     the target's. Opening a document written by hand gives it none, since an id made on opening would be another each
     time and two builds of one file would then differ. The id is a field of the document's version 2 that no build
     reads but into the record.

53. <a id="d53"></a>**A screen entry states what it shows and what stands behind it, as two separate things.** *Taken on
    24 November 2026*, for requirement R35.

   * **What it shows is a text, an icon or nothing**, one of the three and never a text with an icon, since an entry
     on a Harmony One's screen has no room for both. An icon is named as [decision 49](#d49) names one, so any icon of
     the set the FHSDK draws from may stand on an entry.
   * **What stands behind it is a colour circle or nothing.** The two are independent: an entry may have either, both
     or neither. Where a circle stands behind a text or an icon, the build chooses the ink that reads on that colour,
     and a person does not state it.
   * **The defaults**: a colour key is its circle with its word on it, since a colour alone does not tell everyone
     which key it is; a symbol key, the triangle, circle, cross and square, is its symbol with no word and no circle,
     the symbol being what stands in place of a text.
   * **A takeover states what Logitech's screen shows**: a colour area and a symbol of theirs it recognises become
     these two members, and a picture it does not recognise becomes a text.
   * **The Harmony 600, 650 and 700 show a text only.** An icon or a circle stated for an entry on one of them is not
     built there and the check says so. The Harmony One builds both; the Harmony Touch's own screens are its
     documents' matter and are not changed by this.

54. <a id="d54"></a>**A device or activity name too wide for its place on a screen is cut short with `..`, not refused.**
    *Taken on 25 November 2026*, for a takeover of names Logitech's compiles draw and our letters do not fit, and for
    any name a person types.

   * **Where a name does not fit even the smallest size a place may go down to, the build draws the longest start of it
     that fits with `..` after it**, as a device's own page already cuts a label too wide for its corner. A name that
     fits, whole, on two lines or a size down, is drawn as before.
   * **The document keeps the whole name.** The cut is the build's and is never written back; a build reports each name
     it cut and where, so an application can tell the person and offer a shorter one.
   * **Two dots and not the ellipsis character**: in every face of ours `..` is narrower than the ellipsis, by 2 to 5
     pixels, so it leaves more of the name; it is ASCII, so it takes none of the 32 letters beyond ASCII a configuration
     may spell; and Logitech's letters, which a build onto their compile draws in, have no ellipsis.
   * **This holds on every model whose screen we draw a name on**, the Harmony One, 600, 650 and 700. A name holding a
     letter our faces lack is still refused, since cutting cannot settle that.

55. <a id="d55"></a>**A device's states may be stated in the document, whole, where the catalogue entry states none or
    states them otherwise.** *Taken on 25 November 2026*, for requirement R15 and for a takeover of a compile whose
    device moves through a state its catalogue entry lacks.

   * **A state is something a device keeps and an input or a step sets**, such as which picture source a television
     is on. The document's `devices[].states` names each state with its values, and per value the steps that reach it;
     per state the steps around a change and whether a value is sent every time or only when the device is not on it
     already. Its shape is the catalogue's, so a state copied from an entry and a state a person writes read alike.
   * **A state stated in the document is stated whole** and stands in place of the entry's state of that name; there
     is no merge of values between the two. A state the document does not name is the entry's, as before.
   * **The build reads the document's states where it reads the entry's**, next to the inputs a document already
     states over the entry's, and the check holds every input and step that sets a state against the states the
     device then has, so a value no state offers is said.
   * **A takeover states a device's states where its chosen entry lacks one the compile moves through, or reaches it
     otherwise**, so the rebuild drives the device as Logitech's compile did, sending only on a change where theirs
     does. Where the entry agrees, nothing is stated.
   * **This goes further than Logitech's software allows**, which gives a person no way to state a device's states;
     what a configuration does with a state is the remote's to run, so the document may say it. Where a model does
     not build a state, the check says so as it does for any part of a document a model does not build. A field of
     the document's version 2.

56. <a id="d56"></a>**The Harmony 665 joins the first release and the bench models, and the bench unit may be written.**
    *Taken on 25 November 2026*, changing [decision 51](#d51): a Harmony 665 came to the bench and was read whole, and
    it is the Harmony 700's platform with the 700's face.

   * **The first release covers the Harmony 665 as well**, with the same core loop as every other model of decision
     51, and the release waits for it.
   * **It joins the bench models**, so its requirements are listed and proved as the 600's, 650's and 700's are.
   * **It is built as a model of its own in the family of the Harmony 600, 650 and 700**, by its skin, 75. Where it
     differs from the 700, which it is closest to, the difference lives in that family and is never a test of which
     remote it is, plan 007.
   * **The bench Harmony 665 is a permitted write target**, in the order every unit has taken: its identity and its
     whole flash read twice and identical, which is done, then one block written back unchanged, then a real write.
     Every write stays behind the write switches and the unit check against its record, and each needs a person's
     say. Its application is 0.5, a build whose cache drop and restart nobody has read, so the configuration writer
     refuses a commit on it until they are read in an image of 0.5 read off the unit, read only.

57. <a id="d57"></a>**A Harmony Touch's backup holds everything it stores, and the bench Touch's file transfer may be
    tried for its pictures.** *Taken on 27 November 2026*, after the six documents and the three favourites documents
    had each been read back off the bench unit and a firmware reading showed that a stored picture is handed back
    by that route as its file's path, never its bytes.

   * **The aim is a backup with nothing left out**: the six documents, the favourites documents and the pictures.
   * **The bench Harmony Touch may be sent its own file transfer's read**, the one request in its firmware that
     returns a file's contents, which answers only while the remote's test switch is on. The switch is one file the
     remote creates on a write of `1` to its name `/tde/enable` and removes on any other write; a read of the name
     says which. The try is staged, each step read before the next: the read of the switch, the write of `1`, the
     picture index fetched, one small picture fetched twice and held to be a valid image, the write of `0`, the read
     again.
   * **Two openings in the rail, for the bench unit only and behind a switch of their own on top of the two request
     switches**: the name `/tde/enable`, for a read and a write of exactly `1` or `0`, and the file transfer's `get`,
     held to the remote's resources folder. **Its `put` is never sent**, and no other name behind the test switch.
     The write of `0` is built and tested before the write of `1` is sent.
   * **A run that stops with the switch on is ended by the write of `0`**, since the switch lasts across a restart.
     What the switch changes besides, read in the firmware: crash log upload off, usage events marked, four screen
     key combinations that answer, and a login service whose program this build does not hold.
   * *Decided the same day, after the try*: the file transfer cuts a file at its first zero byte, so no picture
     comes back and the route is not offered to an application. **A Touch's backup without the bytes of its pictures
     is accepted**, on one condition: at the adoption FreeHarmony tells the person that the pictures the remote holds
     are not in the backup, names what is and is not kept, and asks whether that is acceptable before it adopts. So
     the FHSDK states, as data an application can show, what a model's backup does not hold before an adoption, and
     an adoption's record lists the pictures the remote asked for by address and tag.

58. <a id="d58"></a>**A person's device library is a shelf of copies: a document carries each device whole and notes the
    entry and version it was copied from, and every code says where it came from without that limiting anything.**
    *Taken on 28 November 2026*, for requirements R9, R10, R11, R82 and R96, changing [decision 11](#d11) and
    [decision 15](#d15), and superseding the library FreeHarmony had, in which a document referred to a definition
    in the library by its id.

   **What was decided, on 28 November 2026, one by one:**

   * **Copies, and a document complete on its own.** A shelf entry is a device definition: its record, its commands
     and codes, its driving rules, and where each part came from. Adding a device to a setup copies the entry into the
     document, which stays complete on its own, [decision 41](#d41): nothing in a document is resolved through the
     library when it is built or synced.
   * **The note of entry and version.** Changing a shelf entry changes no document. A document's device notes which
     shelf entry it was copied from and which version of that entry.
   * **Which setups are behind.** From that note an application shows which setups hold a device copied from an
     earlier version of an entry, and the person chooses per setup whether to take the newer one.
   * **Any device of any document can be put on the shelf, wherever the document or the device came from**: one of
     the person's own setups, a document another person handed over, a setup taken over from a second hand remote. It
     goes on as a new entry or as a new version of the entry it came from. A device is recognised as already on the
     shelf by its content, not only by its note, so the same device arriving in somebody else's document is not
     shelved twice; where it differs from an entry, the person sees what differs and chooses to keep theirs, take the
     other as a new version, or keep both.
   * **Recognising equal content is an offer, never a block.** Two devices of one make and model can differ in
     practice, one needing a learned code the other does not, so a person may hold several entries of one model on
     purpose. Every entry has a name the person chooses, apart from its manufacturer and model, and can be renamed. An
     entry can be duplicated into a new entry with an id and a name of its own, which notes the entry it was made
     from as information only and changes independently from then on. An entry of content equal to another may be
     added when the person asks for it. A document's device follows the entry it notes and no other: it is behind
     when that entry changes, not when the entry that one was duplicated from does.
   * **A device in a document can be replaced by any shelf entry**, not only by a newer version of the entry it
     notes: another variant, the original a variant was made from, a device freshly fetched from a catalogue. The
     device keeps its place in the document: its name there, the activities and roles that use it, its inputs, key
     assignments, favourites, sequences and settings, matched by command and input name. What the new entry cannot
     serve, a command a key or a step sends, an input an activity selects, is reported before anything changes and
     never dropped silently, and the result is a document the ordinary check judges. Afterwards the device notes the
     new entry.
   * **An entry fetched from a catalogue notes which catalogue device and which release it came from.** The FHSDK
     answers whether the source now holds a different one, and taking it makes a new version of the entry in which
     codes of another origin, learned or typed, stay on top. Deleting an entry is the application's and changes no
     document.
   * **The origin is kept per code, not per device**, and is written when the code enters the library: from the
     archive, from Logitech's service, taken over from a configuration, learned from hardware, typed by hand. **It is
     information only and limits nothing**: once a device is on the shelf the person does with it what they want, on
     any of their remotes. Nothing in the FHSDK, no function, no check and no wording, judges what may be shared.
   * **This overturns [decision 15](#d15)'s sentence that a definition taken from the archive may not be shared, and
     [decision 11](#d11)'s wording where it made sharing depend on origin.** Both are corrected in place and point
     here. What this repository publishes is a separate matter and is unchanged: Logitech's files do not enter it,
     decisions 15 and 42.
   * **The application keeps the shelf's files.** The FHSDK defines the shape of an entry and the functions over it,
     and touches no disk.

   **The design that follows**, the libraries' own, which a later step may change with a stated reason:

   * **An entry's version is a fingerprint of its content**, the SHA-256 of its canonical JSON, written as
     [decision 52](#d52) writes a document's checksum, and not a counter, so two shelves agree on a version without a
     clock. Its id, its name, its manufacturer and model and the entry it was made from are not its content, so a
     rename makes no new version and a duplicate starts at its original's version.
   * **An entry has an id of its own** that survives its versions. The note on a document's device is that id and a
     version, and no build reads it: it changes no byte a remote receives, and since the follow up below not our
     record's checksum either.
   * **What is the entry's and what is the document's.** The entry holds what describes the device: the catalogue
     device it is, its definition with its source and release, the protocol definitions its codes are written in, its
     timing, power, inputs, states and channel tuning, and the commands a person changed. The document keeps what
     describes the device's place in one setup: its name there, its device key, whether it stays on between activities
     and whether its input is sent every time, and everything activities, sequences and favourites say of it. The keys
     and screen of its own map were the document's alone until the follow up below made them travel as a start.
   * **The origin of a code is stored where the code is**: the definition's source for every code of the definition,
     and a source on each code a person's command holds, a learned one as before and a keycode as well. A code whose
     origin was never recorded says so and is never guessed, decision 11.
   * **The release a catalogue definition was fetched at is a field of the definition**, written by the archive over
     the network; the archive read from a folder states none.
   * **A device fetched from Logitech's service carries its driving as the archive's copy of it does.** *Added on 28
     November 2026.* Its features and the catalogue row of the version they name are read, reads only, and written into
     the definition's record by the one projection of the service's answers onto the archive's record that the raw
     capture is aligned with, never by a second reading. What the replies do not hold is said per device and the
     device is still fetched. The repeat count of a press, which no read states, is taken as the service resolves it
     for a device put on an account, the row's `MinRepeats` up to 3 and 3 where it states more or none, measured to
     hold on all but 21 of the catalogue's devices; where the service today states a value otherwise than the archive
     was captured with, the definition holds the service's.
   * **No code reads an earlier shape of an entry**, since nothing is published yet.

   **Agreed on 28 November 2026, after the first build of the library**, each decided by the person and each a case the
   first build did not serve:

   * **Two entries of one catalogue device in one setup.** A person keeps several entries of one make and model on
     purpose, and uses two of them in one setup, a second set that needs a code the first does not. Each keeps its own
     definition and is built and synced as a device of its own. *The design that follows*: a build asks for a device's
     definition by the catalogue device's name and for its commands by its codeset, so the second definition is carried
     under a name of its own, the catalogue device with a number after a `#`, `LG/OLED65G26LA#2`, its codeset numbered
     alike, which copying from the library and adding a device both write, as copying already wrote a free place name
     for a device kept on a configuration's codes. No document gains a field. The number is read off wherever the
     catalogue device is meant: an entry's content and its fingerprint, the device list an application is shown, our
     record and fetching a definition again. A document stating two different definitions under one name, written by
     hand, is listed by the check and refused by the build, since both devices would otherwise be served one of them. The
     Harmony Touch looked a device's record up by make and model and so could not hold two devices of one model at
     all; it now takes the record written for the device under its own id.
   * **A device's own key layout travels with the entry, as a start.** A person who arranged a receiver's own keys and
     screen in device mode in one remote's setup and puts it on the shelf gets that arrangement again when copying it
     into another setup, where that remote has those keys and a screen, and the model's default for the rest; the
     person reviews it, and nothing is refused for it. The layout is content: changing it makes a new version, and a
     comparison names it as a difference of its own, apart from the codes. *The design that follows*: an entry keeps
     the layout per model it was arranged on, by Logitech's name for the model, as the document states it: the keys the
     device's own map gives one of its commands or nothing, and its screen where the document states one. A key giving
     another device's command is the document's and does not travel, and no activity's key does, since a device's map
     says nothing about activities. A copy takes the layout of its own model, else the nearest the entry holds, one of
     the same family first and then the one with most keys the model has, and lays each key and the screen as the
     toolkit's own changes take them, so the family says what a model's places are. An entry with no layout says
     nothing about the keys and behaves as before: the default on a copy, the document's own keys kept by a
     replacement, its version unchanged. Since the version covers every model's layout, the note on a document's device
     also takes the fingerprint of the device as the copy laid it, so a change to another model's layout that lays
     nothing else here does not make the document behind.
   * **The note is not a change to what a remote holds.** A person who shelves a device from a setup already synced
     gives it a note; reading the remote back must not then call the setup changed since, since nothing the remote does
     changed. Wherever a document is held against what a remote holds or was last synced with, the note is left out, so
     shelving, renaming an entry or taking the same content under another note never shows as a change of the setup.
     *The design that follows*: that comparison is derived in one place, the checksum our record states,
     [decision 52](#d52), which the build writes and the application's match against a remote's record and a sync's
     compare of what it built with what the remote holds both rest on; the note is left out there and nothing else of
     the document is. A Harmony Touch's documents carry no record and no build reads the note, so its documents were
     already the same with a note as without.
   * **A replacement keeps the arrangement the person made in the setup.** *Decided on 28 November 2026*: a device
     replaced by another entry keeps its place in the document, its key assignments among them, and since the entry's
     layout travels with it, a replacement had come to overwrite the setup's arrangement of that device with the
     entry's. Where the document states the device's own keys or its screen, those stay, matched by command name
     against the new entry, and what the new entry cannot serve is reported as before; the entry's layout is laid only
     where the document stated none. Copying an entry onto a document is unchanged, since a new device has no
     arrangement. *The design that follows*: the keys and the screen are judged apart, so a document stating keys and
     no screen keeps its keys and takes the entry's screen, and what was kept is reported beside what was laid. A
     device whose own map is as a copy of the entry it notes laid it holds that entry's layout and no arrangement of the
     setup's, so a newer version of that same entry lays its newer layout there, which is what keeps such a device
     behind when only the layout moved; another entry keeps the same keys. A device that kept the setup's arrangement
     notes its content alone, as for an entry with no layout, and differs from the entry in its layout as changed here
     and never as behind, since taking the entry again would keep it.

59. <a id="d59"></a>**The bench Harmony 880 may be written to.** *Taken on 28 November 2026, when the unit arrived.*
   `h880`, a Harmony 880 given to the project and its own, is a permitted write target; nothing was written to it
   when this was taken. **Permission is not a write path**, decisions 30 and 34: no rail names the unit yet, and each
   path opens as its own step. The order before the first write is the 885s': the unit's whole flash in the lab twice
   and identical, which is done; one block of remains written back unchanged; then a real write, to the user
   configuration at `0x020000` only. Firmware, the bootloader below `0x010000`, the staging source at `0x1D0000` and
   the log area stay unwritten, as on the 885s.

   **What has to be read before the first write.** The 880 runs the 885's application 4.4 with its own skin, so the
   application's half of the 885's write end holds for it, `reference/remotes/harmony-880/firmware.md`. Its bootloader
   is a build of its own and not the 885s', so what a write's end passes through there, the start after the restart,
   the staged install status and the refusal below `0x010000`, is checked in the 880's build before the 885's
   procedure is carried over.

   **Why the risk is accepted.** The application checks a configuration at every start and falls back to the built in
   one when it fails, with no latch, `reference/architectures/harmony-880-885/firmware.md`; the unit's whole flash,
   from the bootloader to the end of the log area, is in the lab, read twice and identical,
   `tests/harmony_880_885/test_harmony_880.py`; and the same application on a Harmony 885 has taken whole
   configurations written this way.

60. <a id="d60"></a>**A delay changed on the remote wins there, and a sync reads it back for the application to offer.**
   *Taken on 28 November 2026, at the bench.* On the Harmony 600, 650, 665 and 700 a delay a person changes through
   the remote's own delay fixing menu, Help held, **wins on the remote from then on**, as on a setup of Logitech's: a
   configuration of ours restores the saved delays at every start, as Logitech's compiles do,
   `reference/architectures/harmony-600-650-700/compiler.md`, "Help held: the delay fixing menu". So that the document
   is not silently wrong, **a sync reads the saved delays back** from the remote's settings store and gives the
   application each one that differs from the document, by device and delay; the application offers to take it into
   the document, and nothing takes one in without its say. The case: a receiver's power on delay is 1.5 s in the
   document, the person sets 6 s on the remote, the remote waits 6 s at every start, and the next sync tells the
   application that the receiver's power on delay was set to 6 s on the remote, so the document can say so.

   **What it needs of the document.** The remote keys a saved delay by a number of the device's, so each device of a
   document carries a number that stays with it and is never given to another device of that document: the number of
   its toolkit id, which decision 43 never gives twice, `deviceNumbers`. A device's place in the list would hand a
   removed device's saved delay to the device after it.

   **What it leaves open.** Clearing a saved delay is a write to the settings store, which has its own rail on the 0.2
   builds only and is not widened by this decision; a saved value under a key no device of the document holds is
   reported as such and left in the store.

61. <a id="d61"></a>**Learning a code is a path of its own, the command protocol's session, behind a switch of its own.**
   *Taken on 30 November 2026, when the session was built; its rail is a proposal until it is applied.* A Harmony 600,
   650, 665 or 700 learns a code through the command protocol's `0x70` and `0x80`, the reports its receiver fills in
   between, `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code". The library sends exactly those
   two requests, bare, and nothing else while a session is open, since any other command ends the session unanswered.
   **Logitech's restart entry points 7 and 8 are sent around it, as its client sends them**: `A3 0A 07 00`, start
   learn, before `0x70`, its one answer `F0 A0` checked, and `A3 0A 08 00`, stop learn, once the stop's `F0 70` has
   been read, never inside a session, whose loop never runs the configuration and would not answer it. Read in the
   650's 0.2 build, they start the leading list's entries for the "Ready to learn" screen and for "Command Received"
   with its timer back to the USB screen, and touch nothing of the session, the receiver or the remote's mode;
   the architecture's `usb.md`, "Logitech's client brackets a session with the restart command". This said they were
   not sent, a restart command whose effect on the session was not read, until that reading; `learnEntries: false`
   leaves them out.

   **The rail is the learn's own**, `assertLearnAllowed` beside the others in `packages/usb/src/rails.ts`: both
   `HARMONY_ENABLE_WRITES=1` and `HARMONY_LEARN=1`, the unit check on the identity block, a list of its own of the
   architectures and builds the session was read in, and the four reports byte for byte, start learn, `0x70`, `0x80`
   and stop learn, below; this said the 0.2 builds of the Harmony 600 and 650 only and two reports, until the
   widenings were applied. **`0x70` and `0x80` do not join the transport's list of reads**: that list lets a report
   through for every caller, and a session is not a read. A learn is permitted on the units `LEARN_UNITS` names, the
   bench Harmony 650, the unit it was read for, and since 1 December 2026 the bench Harmony 600, whose 0.2 build runs
   the session byte for byte as the 650's, the bench Harmony 700 on 2.5 or 2.8 and the bench Harmony 665 on 0.5, which
   run it with their data moved, the 650's own 0.4 with them, and the spare Harmony One on 3.4, whose capture is the 0.2 builds'
   instruction for instruction; this said the 650 alone. **On the file family the same session runs behind
   `/ir/ir_cap`** and has a rail of its own, `assertFileLearnAllowed` in `rails.ts`, behind the same two switches:
   architecture 16, build 1.4.0, `/sys/guid` against the unit record, and four requests byte for byte, the open of
   `/ir/ir_cap` for reading, one read of its handle, device control 6 with 6 on it and its close; the file write door
   opens nothing there. The bench Harmony 300 and 350 are learn units too, `LEARN_UNITS` naming their protocol, so a
   learn run opens them through `openFileBasedRemote`, reads and judges their identity file and `/sys/guid` once, and
   runs each session behind `/ir/ir_cap`. **Permission is not capability**, decisions 30 and 34: the
   650's 0.4, the 665's 0.5 and the 700's 2.5 and 2.8 run the same session, read on 1 December 2026 after this was
   written, `packages/usb/test/write/learn.test.ts`, and stay refused until the rail names them; this said they were
   not read for the session.

   **Why a switch of its own, though a session writes no flash.** It moves the remote into a state no other path
   enters, in which a command lost to the session is a command the caller believes was carried out, and it writes data
   memory; neither is covered by a rail that exists. The flash and settings rails buy nothing here, and nothing here
   buys them.

   **A learn is two presses that agree**, `learnAgreedCode` in `packages/usb/src/learnrun.ts`, decided at the bench on
   1 December 2026 after the learns of that day. Each press is a session of its own, start learn, `0x70`, `0x80` and
   stop learn as above, judged by the same rail; the remote is read and judged once, before the first. A press heard
   as a code is compared with every one before it, and the code is kept as soon as two agree. A press the remote did
   not hear, a capture of a lone flash or a repeat frame alone, which holds no code, `notACode`, and a capture the
   decoder refuses do not count, and the person is asked to press again. Two captures agree on their first frames, the
   flashes and pauses up to the first pause over 20 ms: as many of them, each within 15% of the shorter or 100
   microseconds, whichever is larger, and the carriers within 2%, `packages/usb/src/learncapture.ts`, chosen from the
   bench Harmony 650's learns, where every pair of one code fell within 6.0% and 32 microseconds and two other codes
   of the same length differed by 320 microseconds or more. The carriers' share said 1%, from the 650's learns, until a
   learn on the Harmony 300 on 3 December 2026 brought back two whole presses of one code 565 Hz apart, 1.0%, and asked
   for two presses more. Of two that agree the shorter whole capture is kept, since
   what follows the first frame is the repeats of a held key and was never compared. A learn gives up after four
   presses heard as codes with no two agreeing, or eight sessions, and keeps nothing; a stop ends it at any point. Each
   session tells the person to wait as it opens and to press three seconds after `0x70`, since on the bench six of
   eight presses within about two seconds of Start were not heard. `learnOneCode` stays, one session alone, for
   measuring a single press. This said a learn was one session and its capture the code<!--superseded--> until those
   learns showed a capture of one press can be broken in ways that still read as a code. **It stays ours, against Logitech's client**, decided on 3 December 2026 when the learn was
   set beside MyHarmony's: their client takes one press and has Logitech's analysis service judge it, starting a new
   learn after a failure with no limit, and compares no two presses; with no service called, two presses that agree
   are what judges a capture here. The rest of the session follows their client, and each place it does not is listed
   with its reason in the lab's `work/takeover-650/learn-as-myharmony.md`, two of them because their way would strand a
   remote by the firmware reading.

   **A capture is kept as captured**, `codeOfCapture` in `packages/config/src/recipe/learning.ts`, R55: every flash and
   pause as the receiver measured it, a closing pause of this project's choosing after the last flash where the code
   has no held run, the carrier as every record states it, and the source `learned`. Recognising a capture as a known
   kind and keeping it compactly is R56 and a step of its own. This said the closing pause came after every capture
   until a held run was taken from one, below.

   **What stays open.** The rail was written as a patch and not applied, applying it being the step that lets a
   session reach a remote, taken separately; it was applied on 30 November 2026 by the coordinating session after
   reading it, with its tests. The first run on the unit was `packages/bench/irtests/done/650-learn.json`,
   with its predictions in `docs/predictions/harmony-650-learning.md`. Whether the 0.2 build's receiver counts
   microseconds, which its own image does not state, is what that run settles first.

   **Which page learns.** A learn at the bench is a step of a bench test on the infrared monitor's page, `/ir.html`
   of `make bench`: a step states its learn, the unit, the sender and the command in words and the number the
   receiver should hear, `LearnStep` in `packages/bench/src/irsession.ts`, and the run file holds each learn's result,
   its files, the kept session and the code's numbers beside the receiver's frames of the same step. Each session's
   record lists every frame the receiver heard while it ran and pairs the session with the press its first report
   falls in or follows, `pressHeardBy` in `packages/bench/src/learnbench.ts`, since the remote misses presses and those
   it missed came first. The page starts a learn through the learn page's own route, so a learn from either page meets
   the same switches, the same unit check and the same rail. The learn page, `/learn.html`, stays for a learn outside a
   test. Until learn steps, decided at the bench on 1 December 2026, a learn ran on the learn page while the monitor
   recorded the receiver on its own page, two pages and two files put together by hand, and each session was paired
   with the receiver's first frame after "press now", a press the remote missed whenever one came first; the numbers
   agreed in every run so far only because each learn pressed one key. The learn test is
   `packages/bench/irtests/done/650-learn-steps.json`.
   **The widening for start learn and stop learn was a patch as well**: it lets those two reports through byte for
   byte, the rest of the report zero, on the same builds and units. It was applied on 30 November 2026 by the
   coordinating session after reading it, with its tests.

   **A held key repeats the capture's last frame**, decided on 3 December 2026 on a survey of every capture the bench
   had filed. Until then a learned code had a first run alone, so a learned key held down on a Harmony One, 600, 650,
   700, 300 or 350 sends the press once and nothing more, by the firmware reading of a record with no held block,
   `reference/config-format/infrared-records.md`, "Once, held and tail"; a Volume or Channel key learned so does not
   ramp. **The rule is ours, since Logitech's client offers none to copy**: in MyHarmony a learned code goes to
   Logitech's analysis service, whose answer is a catalogue code, and the first, held and release parts then come from
   that code's family definition; a code the service does not recognise is kept as one run, and the Harmony Touch's
   documents hold such a raw code as one repeat sequence. So `codeOfCapture` takes it from the capture, following the
   shape of a definition whose repetition is one frame, which every remote heard on the bench sends, an opening frame
   or none and then one frame again at a fixed period; a code repeating a frame and its complement, as
   `Sharp 15 Bit` does, ends in two unlike frames and gets none. It cuts the capture into frames at a pause longer than the codec's frame
   reader ends a frame on, `segmentGapUs`, leaves the last frame out where the learn stopped in a flash, and where the
   last two whole frames are alike, as many flashes and pauses each within 15% of the shorter or 100 microseconds, the
   room two presses of a learn are held to, `durationsAgree` in `@freeharmony-sdk/base`, the held run is the last whole
   frame followed by the pause in front of it, and the first run is the capture up to that frame's end closing on that
   same pause in place of the chosen 50 ms, so the first repeat follows at the original remote's rhythm. Otherwise the
   code is as before, with no held run. **Never a release run**: a capture of one press cannot show what a key sends as
   it comes up. Over the 64 captures filed, on eight learning remotes, the held run is taken on 50 and declined on 14:
   taken on 35 of the KPN box's 38, two of them stopped in a flash, on 6 of the Denon's 8, on 8 of the 17 of the LG
   code, which a Harmony One sent, and on the Plasma's one; declined on the LG code's frame and one repeat frame, which
   cannot show which of the two repeats, on a broken or fading frame, and on a lone frame, flash or fragment. Where it
   is taken, its period, frame and pause, equals the repeat the code's definition in Logitech's catalogue states within
   0.1% on the KPN box's and the LG code's, 100015 to 100095 microseconds against 100000 and 107862 to 107888 against
   107865, and Logitech's compiled record of the Denon's within 0.6%. The survey written for the choice counted 49,
   with the Harmony Touch's capture that stopped in a flash among those declined, before its unfinished frame was left
   out. **Not measured**: what a held learned key sends on any unit, and whether a device obeys a held run built so;
   the Harmony 665's 0.5 record player is not read; the Harmony Touch builds a learned code from its first run alone
   and ignores a held run, and what it sends for a held key is not checked. The documents the bench units were sent
   before this hold no held run. `packages/config/test/recipe/learning.test.ts` holds the rule on the filed captures
   and `packages/config/test/families/learned-held.test.ts` the held block in the Harmony 650's, the One's and the
   350's builds.

62. <a id="d62"></a>**Firmware on the Harmony One, other versions through safe mode, and a person's own remote through its
   adoption record.** *Taken on 8 December 2026, after the Harmony One's, 300's and 350's repair modes were read and
   safe mode by keys was tried on the Harmony One and on the 600, 650, 665 and 700.* Three parts:

   * **The Harmony One's install route opens, as narrow as decision 18 asks.** Its route is read,
     `reference/architectures/harmony-one/firmware.md`, "Installing an application": the image written over the
     stored copy at external `0x3D0000`, read back and compared, then the update status byte set to 2 and a restart,
     after which safe mode copies 128 KiB from there over the application. The rail admits a write there and nowhere
     else, the stored copy's own 128 KiB from `0x3D0000` to `0x3F0000`, and the status byte at 2 alone: at 6 the same
     safe mode erases the application, and nothing of ours may send it. **Safe mode copies without checking**, so the
     image is checked before the first erase and the written copy read back and compared before the byte is set; a
     copy that does not verify is never left with the byte set. Tried first on the spare Harmony One, putting back
     the 3.4 it runs. The Harmony 300 and 350, whose route is a file written to the remote, are a step of their own.
   * **A version not on the list goes through safe mode.** The install's commands are sent from a running
     application only on builds whose handling of them is read; any other build is installed over from safe mode,
     which a person enters by holding Play or OK while the batteries go in, and which the rail already admits on
     every unit. Finding the handlers by a pattern in the remote's own dump is not built. Asked for because entering
     and leaving safe mode by hand is quick and certain on every model that has it.
   * **A person's own remote gets firmware, repair and reset through its adoption record**, decision 47's door: the
     remote matches its record, the record holds a whole backup, and the model and build are ones a bench run of
     that path has passed on. **A repair keeps the configuration where the copy put back is the version the record
     states the remote ran**; otherwise, or where the model keeps no copy and the repair is an install from a
     firmware file, a configuration is written after it as decision 18 asks. Which version a configuration was made
     for cannot be read off a remote, and a remote whose application is broken runs only its safe mode, so the record
     is the only witness; a remote with no record gets the configuration step. **Adopting a remote that is in safe
     mode**, the case of a person whose firmware is broken, is answered by its firmware and was never done, so it is
     tried on a bench unit before the door takes it.
