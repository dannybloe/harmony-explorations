# Test notes

> **Archive.** Not kept up to date and never an instruction. What holds now is the code, the reference and `CLAUDE.md`.

This project's own units, accounts and configurations, kept apart from the reference, which describes a
Harmony and never our bench.

* [Harmony 300](harmony-300.md)
* [Harmony 350](harmony-350.md)
* [Harmony 515](harmony-515.md)
* [Harmony 525](harmony-525.md)
* [Harmony 555](harmony-555.md)
* [Harmony 600](harmony-600.md)
* [Harmony 650](harmony-650.md)
* [Harmony 665](harmony-665.md)
* [Harmony 700](harmony-700.md)
* [Harmony 785](harmony-785.md)
* [Harmony 880](harmony-880.md)
* [Harmony 885](harmony-885.md)
* [Harmony Elite](harmony-elite.md), the remote and its hub
* [Harmony One](harmony-one.md)
* [Harmony Touch](harmony-touch.md)
* [The corpus](corpus.md): which configurations the work was measured on
* [Test accounts](accounts.md): the Logitech accounts and what each gave
* [The harvest](harvest.md): every compile Logitech made to a setup of ours, by infrared family and by feature

## The units

**Twenty one units are on the bench**, and this list is the hardware, not the model families. This said twenty until a Harmony 880 joined it, nineteen until a Harmony 665 joined it, eighteen until a Harmony 555 arrived, sixteen remotes until a Harmony Elite set, a remote and its hub, arrived, fourteen until two Harmony 785s arrived, thirteen until a Harmony 515 arrived, eleven until two Harmony 885s arrived, and nine
until plan 009 step 6.1, two units short: the friend's Harmony One and Harmony 525 of decision 21 had not
reached it, and before that it said seven, the same count `CLAUDE.md` had corrected for itself.

| unit | may it be written | what has been written, in one line | notes |
|---|---|---|---|
| the everyday Harmony One | **never**, the one exclusion that matters | nothing | [harmony-one.md](harmony-one.md) |
| the spare Harmony One | yes, the first write target | the first unit written, section 222: a block back unchanged, delays, a device, the whole write sequence, and the configurations of the One's track since | [harmony-one.md](harmony-one.md) |
| the friend's Harmony One, dead display | yes, decision 21; not yet among `write-config.ts`'s targets | nothing | no notes yet |
| a Harmony 525 | yes, since 5 September 2026 | one block written back unchanged, section 269, and no edit | [harmony-525.md](harmony-525.md) |
| the friend's Harmony 525 | yes, decision 21; not yet among `write-config.ts`'s targets | nothing | no notes yet |
| two Harmony 785s | yes, since 13 November 2026, decision 34; no write path names a 785 yet | nothing; read only, each unit's identity, configuration and whole flash | [harmony-785.md](harmony-785.md) |
| a Harmony 880, given to the project | yes, since 28 November 2026, decision 59; no write path names it yet | nothing; read only, its identity, configuration, whole flash twice and every key | [harmony-880.md](harmony-880.md) |
| a Harmony Elite set, the remote and its Harmony Hub, second hand | no, decision 36: read in full, nothing written | nothing; the identity of each, and the remote's two request channel reads | [harmony-elite.md](harmony-elite.md) |
| a Harmony 515, second hand | yes, since 13 November 2026, decision 35; no write path names a 515 yet | nothing; read only | [harmony-515.md](harmony-515.md) |
| a Harmony 555, second hand | no: no decision permits writing it | nothing; read only, its identity, configuration, configuration region twice and both firmware images | [harmony-555.md](harmony-555.md) |
| a Harmony 600 | yes, since 29 September 2026 | a block back unchanged, section 302, then configurations; its saved delay cleared over USB once, section 305 | [harmony-600.md](harmony-600.md) |
| a Harmony 650, second hand | yes, since 27 September 2026, and it may be reprogrammed as the work needs | the first arch 14 write, section 281, then configurations | [harmony-650.md](harmony-650.md) |
| a Harmony 665, our own | yes, since 25 November 2026, decision 56, and through its adoption record | one block back unchanged, then configurations of ours, the last three through its adoption record, then its own configuration as found put back, adopted again, then learned codes and tuned commands synced through the record | [harmony-665.md](harmony-665.md) |
| a Harmony 700 | yes, since 29 September 2026 | repaired out of safe mode by a reinstall request, section 295; firmware staged from 2.5 to 2.8, section 297; then configurations, sections 300 onwards | [harmony-700.md](harmony-700.md) |
| two Harmony 885s | yes, since 5 November 2026, decision 30, unit A first; arch 8 a flash block target since `todo-compile-885.md` 1.2, unit A and since 1.8 unit B | on unit A, its whole flash backed up and one block of remains written back unchanged, the first arch 8 write; nothing on B | [harmony-885.md](harmony-885.md) |
| a Harmony Touch | yes, since 2 November 2026, decision 29, through its request rail, `assertTouchRequestAllowed`; `openHarmony` refuses the file based family | syncs answered by this project since `todo-touch.md` 6.7, documents, a device, an activity, favourites and a Settings of ours among them, an activity and a device of Logitech's taken out, a whole setup composed by us, the empty configuration and a configuration built from nothing, each put back | [harmony-touch.md](harmony-touch.md) |
| a Harmony 350 | yes, since 27 October 2026, decision 26; written through the file protocol's railed path, `assertFileWriteAllowed` | its own configuration back, then configurations of ours, through its adoption record since, and a learn, section 262 and its notes | [harmony-350.md](harmony-350.md) |
| a Harmony 300 | yes, since 27 October 2026, decision 26; written through the file protocol's railed path, `assertFileWriteAllowed` | its own configuration back, then a configuration built as a 300 through its adoption record, section 264 and its notes | [harmony-300.md](harmony-300.md) |

The rule and the rails are `CLAUDE.md`'s "Never write to a remote", and which unit is on the cable is read
off its identity block, never asserted by the caller.

**The Touch, the 350 and the 300 are the file based family**, and until decision 26 none was a target for the config work:
`openHarmony` refuses them by product id rather than by accident, section 193. What they have bought is the
reading of the descriptor field that names a model, section 195, the route to their firmware, section 196,
and their whole protocol as Logitech specifies it, section 198. `packages/usb/src/filepipe.ts` read a Harmony
Touch's `/sys/sysinfo` on the bench, sections 200 and 201: ping, open, read and close, none of which writes,
so `openHarmony`'s refusal is about what has been built for the configuration path rather than about what
is reachable at all.

**The Harmony 700 is the one that gets mistaken for hardware it was not**, because it is the best mapped arch
14 image and is quoted constantly. A unit has been on the bench since 29 September 2026; until 9 October
2026 this page said there had never been one.
