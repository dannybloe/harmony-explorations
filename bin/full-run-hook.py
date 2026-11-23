#!/usr/bin/env python3
"""Refuse a whole test suite unless the person working here asked for one.

**What it protects.** A whole suite takes many minutes and holds up everything else while it runs. The
rule is that a change is checked by the test files it touches, and that the whole suite runs once at the
end of a stretch of work, before a push or when it is asked for. That rule was written down six times as
a note for a session to remember, and each time a later instruction, a summary or an agent's brief
brought the whole suite back before every commit. A rule a session has to remember is a rule momentum
breaks, so it is enforced at the moment the command is sent.

    bin/full-run-hook.py --hook        driven by a PreToolUse hook on Bash, payload on stdin
    bin/full-run-hook.py '<command>'   the same check, by hand, against a command line

**What counts as a whole suite**: make's targets that run one, `all`, `full`, `test`, `ts-test`,
`ts-test-all`, `test-nolab`, `test-partial`, a package manager's test script, and unittest's discovery.
A run of named test files, `node --test <file>` or `python3 -m unittest <module>`, is not one, and
neither is a check that runs no suite, `make facts`, `make prose`, `make lint`, `make test-project`.

**The door**: a command that states `HARMONY_FULL_RUN=1` is let through. A session states it only when
the person working here has asked for the whole suite or for a push, in so many words; an agent never
states it. Quoted strings and heredoc bodies are dropped before a suite is looked for, so a commit
message that mentions `make all` is not a run.

**It refuses every time**, as the test output hook beside it does, since there is a right form to use
instead: the touched test files by name.

**It fails open.** Anything it cannot parse or anything that raises returns 0: a broken hook must not
stop a session from working.
"""

from __future__ import annotations

import json
import re
import sys

#: Exit code a PreToolUse hook uses to refuse the tool call, the same constant as the hooks beside it.
HOOK_INTERRUPT = 2

#: A whole suite: make's targets that run one, a package manager's test script, unittest's discovery.
FULL_RUN = re.compile(
    r'\bmake(\s+-\S+)*(\s+[\w-]+)*?\s+(all|full|test|ts-test|ts-test-all|test-nolab|test-partial)(?![\w-])'
    r'|\bpnpm(\s+\S+)*?\s+test\b'
    r'|-m\s+unittest\s+discover\b')

#: The door, stated in the command itself.
DOOR = re.compile(r'\bHARMONY_FULL_RUN=1\b')

#: A heredoc's opening, which starts a body that is text.
HEREDOC = re.compile(r"<<-?\s*(['\"]?)([A-Za-z_][A-Za-z0-9_]*)\1")

REFUSAL = """This command runs a whole test suite, which nobody asked for.

A change is checked by the test files it touches, run by name: `node --test <file> ...` or
`python3 -m unittest <module>`, with `npx tsc --build` and, after a document, `make facts prose`.
The whole suite runs once at the end of a stretch of work.

Only when the person working here has asked for the whole suite or for a push, in so many words, run
the same command with HARMONY_FULL_RUN=1 in front. An agent never does."""


def without_text(command: str) -> str:
    """The command with heredoc bodies and quoted strings removed, leaving only what the shell runs."""
    kept: list[str] = []
    closing: list[str] = []
    for line in command.split('\n'):
        if closing:
            if line.strip() == closing[0]:
                closing.pop(0)
            continue
        kept.append(line)
        closing.extend(match.group(2) for match in HEREDOC.finditer(line))
    text = '\n'.join(kept)
    text = re.sub(r"'[^']*'", "''", text)
    text = re.sub(r'"(?:\\.|[^"\\])*"', '""', text)
    return text


def is_unasked_full_run(command: str) -> bool:
    """Whether the command runs a whole suite without stating the door."""
    text = without_text(command)
    return bool(FULL_RUN.search(text)) and not DOOR.search(text)


def run_as_hook() -> int:
    payload = json.load(sys.stdin)
    if payload.get('tool_name', 'Bash') != 'Bash':
        return 0
    command = (payload.get('tool_input') or {}).get('command')
    if not isinstance(command, str) or not is_unasked_full_run(command):
        return 0
    print(REFUSAL, file=sys.stderr)
    return HOOK_INTERRUPT


def main(argv: list[str]) -> int:
    if '--hook' in argv:
        try:
            return run_as_hook()
        except Exception:  # noqa: BLE001 - a broken hook must never stop a session
            return 0
    if not argv:
        print(__doc__.strip().splitlines()[0])
        return 0
    print('refused: a whole suite nobody asked for' if is_unasked_full_run(' '.join(argv)) else 'allowed')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
