---
name: gathering-logitech
description: "Everything needed before working on the gathering track, compiling and filing what only Logitech's service knows: why it races a possible shutdown of Logitech's service, what is in scope, when an item counts as done, and how the work is done. Use before any gathering item, before compiling anything through Logitech's service for that track, and in every agent brief for it."
---

# Gathering what only Logitech's service knows

**This skill holds the rules of the track and says where the facts are.** It repeats none of them,
because two copies of a fact are two copies until one of them moves.

## 1. Read these first

1. `todo/todo-logitech.md`, its chapter "Gathering": the track's items, which one the task is, and what
   is already recorded on it.
2. The `myharmony-service` skill: the accounts, the rails for writes, and the traps already met. **Load
   it before anything that talks to the service.** The harvest itself is `packages/remote/bin/harvest.ts`;
   its header holds the rails and the usage.
3. Per model, its reference folder in `reference/remotes/`, where every model has its ten pages: what
   Logitech's service states about a model is its `features.md`, read rather than guessed. What the
   service is and what it answers is `reference/logitech/service.md`, and what our test accounts hold is
   what `GetMyHousehold` answers for each, read rather than remembered.

## 2. Why this track, and what it is not

Logitech's service still compiles configurations and can be withdrawn without notice. The device
database is archived and safe; how their compiler turns it into bytes on a remote is only learned by
comparing their compiles with the database, and that needs the service. So this track **gathers**: it
compiles and files. **Working out the rules from the files is the work of the chapter "Processing"** in
the same list, and does not belong here: a gathering item that starts explaining a file is spending time
the race does not have.

**Scope**: the bench models that get a compile, the Harmony One, 600, 650, 700, 300 and 350. The 525 is
discontinued and the Touch gets no configuration file. Infrared families
are compiled on the Harmony One, which holds 15 devices per configuration: compiled for the One and for
the 650, the same two devices gave nearly all of the One's infrared records unchanged in the 650's file.

## 3. When an item is done

**Only when its file is checked to hold what it was compiled for**: the family's records are in it, the
setting's two compiles differ, every device and activity of a setup is present. Each item in the list
names its check. Finding a gap during processing may be too late to compile again, so the check is part
of the item, not of the processing that follows.

## 4. Where things go

* **A compiled file stays in the lab**, with a manifest naming every device that went into it. It is
  Logitech's output, so it never enters this repository.

## 5. How the work is done

* **Every compile writes to the test account** and needs a go-ahead, once for the track and
  again for any kind of write the `myharmony-service` skill does not already have a door for.
* **One compile at a time, with a pause between**, watching for refusals; stop and report the first one.
* **An account entry is a real remote's entry.** The harvest got the spare Harmony One blocked by
  Logitech's service, after about 42 devices went on and off the entry carrying its serial; Logitech
  lifted the block. Before any write, read the
  `myharmony-service` skill's rules on it: whose serial the entry carries, the volume per entry, and that
  a refusal with `ErrorCode` 5 means stop. Which entry carries which serial is read off the entry and
  compared with the lab's `units/`, as that skill says.
* **Never touch the real records**: not the Harmony 650's record with its owner's devices, not the
  spare Harmony One's protected record. Use only disposable records; the protected ones are refused by
  number, `PROTECTED_RECORDS` in the repository's client and `PROTECTED` in the lab's `cleanup.py`.
* **No tests after a document or plan edit.** Tests only when code changed, and then the one that
  covers it.
* In conversation: plain English, the remote named beside any architecture number, no times or
  durations, and one concrete next step at the end.
