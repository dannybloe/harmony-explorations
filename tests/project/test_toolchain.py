#!/usr/bin/env python3
"""Rules about the toolchain itself, which is the one part of this repository nothing else checks.

Every other test here asserts something about a remote. These assert something about the checking:
that no source directory has fallen outside the project that is supposed to typecheck it, that
pyright is pointed at the Python and away from the TypeScript, and that the library's modules all
import.

A `tsconfig.json` that lists `src` and `test` and not `bin` leaves the scripts behind `make coverage`,
`make reading` and the rest typechecked by nothing at all, and an editor gives them default compiler
options. Nothing fails. A file no project claims does not announce itself, which is exactly the shape
a test is for.
"""
import ast
import glob
import importlib.util
import io
import json
import os
import re
import subprocess
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# The library, so the import test below can reach it when this file is run on its own. Every other
# test here gets it from `import lab`, and this one has no reason to touch the lab.
sys.path.insert(0, os.path.join(ROOT, 'src'))

#: Directories of TypeScript in a package, all of which a `tsconfig.json` must include when present. `bin` is here
#: for the reason in the module docstring, and `web` is not: it is a browser page, served as it is, and
#: `packages/bench` deliberately has no DOM types so that a server file cannot reference `window` and typecheck.
#: `experiments` because a package's experiments live there, beside its scripts, never in a library's `src`, and
#: every package that has one includes it. `examples` because the API guide on the website shows the examples of
#: `packages/remote/examples`, which a test runs, so they have to typecheck like any other code.
SOURCE_DIRECTORIES = ('src', 'test', 'bin', 'experiments', 'examples')


def read_repo_file(relative):
    """A repository file as text. One copy, because three static rules here read source the same way."""
    with open(os.path.join(ROOT, relative), encoding='utf-8') as handle:
        return handle.read()


def read_jsonc(path):
    """A tsconfig with its comments stripped. Only whole line comments, which is all these use."""
    with open(path, encoding='utf-8') as fh:
        body = ''.join('' if line.lstrip().startswith('//') else line for line in fh)
    return json.loads(body)


class TypeScriptProjects(unittest.TestCase):
    def packages(self):
        base = os.path.join(ROOT, 'packages')
        for name in sorted(os.listdir(base)):
            config = os.path.join(base, name, 'tsconfig.json')
            if os.path.isfile(config):
                yield name, os.path.join(base, name), read_jsonc(config)

    def test_every_directory_of_typescript_is_inside_its_own_project(self):
        """The bug this file exists for: a directory of scripts that no tsconfig includes."""
        found = 0
        for name, path, config in self.packages():
            globs = config.get('include', [])
            for directory in SOURCE_DIRECTORIES:
                if not os.path.isdir(os.path.join(path, directory)):
                    continue
                found += 1
                with self.subTest(package=name, directory=directory):
                    # Or a project of its own inside the directory, which is how a package's tests are kept
                    # when they use the test kit that is built on the package: one project holding both
                    # would form a reference cycle.
                    own = os.path.join(path, directory, 'tsconfig.json')
                    if os.path.isfile(own):
                        self.assertIn('**/*.ts', read_jsonc(own).get('include', []))
                        continue
                    self.assertIn(f'{directory}/**/*.ts', globs,
                                  f'packages/{name}/{directory} is outside its own tsconfig, so it '
                                  f'is typechecked by nothing and an editor gives it defaults')
        # A guard on the guard: if the packages ever move, this test must fail rather than pass by
        # having found nothing to check. Exact, not a floor: the number is decided by the workspace
        # layout and moves only when a package or a directory is added, and then it moves in the diff
        # rather than being absorbed.
        self.assertEqual(found, 31, 'source directories claimed by a tsconfig')

    def test_the_root_project_references_every_package(self):
        """`make ts` builds the root, so a package missing from it is a package nobody compiles.

        And a directory with a project of its own, which is how a package's tests that use the test kit are
        kept, is referenced too, or nothing builds it.
        """
        root = read_jsonc(os.path.join(ROOT, 'tsconfig.json'))
        referenced = {os.path.normpath(r['path']) for r in root.get('references', [])}
        expected = set()
        for name, path, _ in self.packages():
            expected.add(os.path.join('packages', name))
            for directory in SOURCE_DIRECTORIES:
                if os.path.isfile(os.path.join(path, directory, 'tsconfig.json')):
                    expected.add(os.path.join('packages', name, directory))
        self.assertEqual(referenced, expected)


class TheEverydayRunHasACeiling(unittest.TestCase):
    """The everyday TypeScript run fails a test of its tier that took longer than a ceiling.

    The suite's time grew one test at a time, most of them building whole configurations from a setup, and nothing
    said so, since a slow test passes. The ceiling is `packages/lab/src/ceiling.ts`, a reporter of Node's test runner,
    so it holds only while the run carries it: this fails when the root script loses it, or loses the spec reporter
    beside it, which is the one a person reads. Which tests it measures, and its controls, are
    `packages/lab/test/ceiling.test.ts`.
    """

    def test_the_root_test_script_runs_the_ceiling_beside_the_spec_reporter(self):
        script = json.loads(read_repo_file('package.json'))['scripts']['test']
        self.assertEqual(re.findall(r'--test-reporter=(\S+)', script), ['spec', './packages/lab/src/ceiling.ts'])
        self.assertEqual(re.findall(r'--test-reporter-destination=(\S+)', script), ['stdout', 'stdout'])
        self.assertTrue(os.path.isfile(os.path.join(ROOT, 'packages', 'lab', 'src', 'ceiling.ts')))

    def test_both_tiers_run_the_root_script_and_only_the_slow_one_sets_the_switch(self):
        """The ceiling reads the switch to know the slow tier, whose tests are slow by decision and not measured."""
        makefile = read_repo_file('Makefile')
        self.assertRegex(makefile, r'\nts-test:\n\t@\$\(PNPM\) test\n')
        self.assertRegex(makefile, r'\nts-test-all:\n\t@HARMONY_SLOW_TESTS=1 \$\(PNPM\) test\n')


#: TypeScript files whose name carries a todo step, each with why it stays. A name by step tells a reader
#: nothing without the todo file, so files are named by subject; this one is listed with its reason.
NAMED_BY_STEP = {
    'packages/bench/test/harmony-300-350/final53.test.ts': 'the two final bench tests of the Harmony 300 and 350, named like the recorded plans they hold, `irtests/done/350-5-3-final.json` and `irtests/done/300-5-3-final.json`',
}


def step_numbers(name):
    """The numbers in a file name that are no model and no architecture, which is what a todo step looks like.

    A Harmony's model is three digits, `keys300`, `h885base`, and an architecture follows `arch`, `arch10`;
    a step is one or two digits, `touch82`, `final53`, or a dotted pair, `8.6-setup`, each part of which is
    one or two digits. The recorded run inputs that keep a step in their name, the JSON under
    `packages/remote/touch-*` and `packages/bench/irtests`, are not TypeScript and are not read here.
    """
    stem = re.sub(r'(\.(test|node|d))?\.ts$', '', name)
    found = []
    for match in re.finditer(r'\d+', stem):
        if len(match.group()) == 3 or stem[:match.start()].endswith('arch'):
            continue
        found.append(match.group())
    return found


class FilesAreNamedBySubject(unittest.TestCase):
    """Names by subject, never by todo step: the `architecture` skill."""

    def test_no_typescript_file_is_named_by_a_todo_step_but_those_listed(self):
        found = {}
        base = os.path.join(ROOT, 'packages')
        for package in sorted(os.listdir(base)):
            for directory in SOURCE_DIRECTORIES:
                top = os.path.join(base, package, directory)
                for folder, subfolders, files in os.walk(top):
                    subfolders[:] = [s for s in subfolders if s != 'node_modules']
                    for name in files:
                        if name.endswith('.ts') and step_numbers(name):
                            found[os.path.relpath(os.path.join(folder, name), ROOT)] = step_numbers(name)
        self.assertEqual(sorted(found), sorted(NAMED_BY_STEP))

    def test_the_control_a_step_is_found_and_a_model_or_an_architecture_is_not(self):
        for name in ('touch82.test.ts', 'final53.test.ts', '8.6-setup.ts', 'step4.ts'):
            with self.subTest(name=name):
                self.assertTrue(step_numbers(name), name)
        for name in ('keys300.test.ts', 'h885base.test.ts', 'eventff300.test.ts', 'arch10.test.ts',
                     'arch8devicelist.test.ts', 'h880pro.ts', 'touch-device-runs.test.ts', 'index.ts'):
            with self.subTest(name=name):
                self.assertEqual(step_numbers(name), [], name)


TODO_NAME = re.compile(
    r'todo\.md|todo-(compile|prepare|process|secure|later|touch|reference|freeharmony|fh|loose|harmony)[a-z0-9-]*')
"""A todo file named: the root one, or a track's, by the prefixes every track file has carried, and a bench remote's
generated checklist, named after the model's key. Written with an escaped dot and a parenthesis after the dash, so this
file's own source matches nothing."""

CODE_THAT_NAMES_NO_TODO = (':(glob)packages/**', ':(glob)src/**', ':(glob)tests/**', ':(glob)tools/**', 'Makefile',
                           ':(glob).githooks/**')
"""Everything that is code or a test: every package whole, the Python library, its tests, the tools, the Makefile and
the hooks. Documents (`docs/`, `reference/`, the skills, `CLAUDE.md`, the todos themselves) may name a todo."""

NAMES_A_TODO_WITH_A_REASON = {}
"""The files of code that may name a todo, with how many lines do. Exact, so a mention added anywhere fails, and one
taken out of a listed file fails until its count comes down; the list is a debt that only goes down."""


def lines_naming_a_todo(text):
    """The lines of a text that name a todo file, as the guard counts them."""
    return [line for line in text.split('\n') if TODO_NAME.search(line)]


class CodeAndTestsNameNoTodo(unittest.TestCase):
    """Code and tests never name a todo, since a todo is renumbered, archived and removed and a comment that cites
    one breaks then. A comment says what the code does and why in its own words, and points, where the evidence is
    outside the code, at `reference/`.

    The census reads what git tracks, so a scratch file or a dependency's folder is not counted."""

    def test_no_code_or_test_names_a_todo_but_the_files_listed(self):
        listed = subprocess.run(['git', 'grep', '-c', '-E', TODO_NAME.pattern, '--', *CODE_THAT_NAMES_NO_TODO],
                                cwd=ROOT, capture_output=True, text=True)
        # git grep answers 1 when nothing matches, which is a census of nothing and not a failure of the command.
        self.assertIn(listed.returncode, (0, 1), listed.stderr)
        found = {}
        for row in listed.stdout.splitlines():
            path, count = row.rsplit(':', 1)
            found[path] = int(count)
        self.assertEqual(found, NAMES_A_TODO_WITH_A_REASON,
                         'a todo named in code or a test: say it in the comment\'s own words, or point at the '
                         'reference, a decision or a requirement')

    def test_the_control_a_track_file_and_the_root_file_are_found_and_neighbours_are_not(self):
        # Joined from two halves, so the lines are found when the test runs and this file's own source is not.
        todo = 'todo'
        named = (f'see {todo}-compile-650.md 10.6', f'the 350 track, {todo}-compile-350 1.8', f'`{todo}.md` 7.3.9',
                 f'{todo}-touch 6.3', f'{todo}-prepare-885.md 2.6', f'the checklist, {todo}-harmony-650.md')
        for line in named:
            with self.subTest(line=line):
                self.assertEqual(lines_naming_a_todo(line), [line])
        for line in ('a todo item is temporary', 'node --test reports todo 0', 'the todos are documents',
                     "TODO_NAME's own pattern, todo\\.md", 'decision 33, requirement R42'):
            with self.subTest(line=line):
                self.assertEqual(lines_naming_a_todo(line), [])


class PyrightConfiguration(unittest.TestCase):
    """The configuration, not pyright: `make pyright` runs the tool and skips without it."""

    def setUp(self):
        self.config = read_jsonc(os.path.join(ROOT, 'pyrightconfig.json'))

    def test_it_checks_the_python_and_ignores_the_typescript_workspace(self):
        self.assertEqual(sorted(self.config['include']), ['bin', 'src', 'tests', 'tools'])
        self.assertIn('packages', self.config['exclude'])

    def test_the_sys_path_directories_are_on_its_search_path(self):
        """The tools and the tests import each other after adding their own directory to sys.path.

        Pyright cannot see that, so without `extraPaths` it reports six unresolved imports that all
        resolve at runtime. Those are the ones a real missing import would hide behind.
        """
        for directory in ('src', 'tools', 'tests'):
            self.assertIn(directory, self.config['extraPaths'])

    def test_every_rule_it_silences_says_what_it_costs(self):
        """A rule turned off with no reason is a rule somebody turns back on and then ignores.

        The convention is a comment above each `"none"` naming the count it produced, so the next
        person deciding does not have to measure again. This checks the comment exists, which is the
        mechanical half; whether the number is still right is a matter for whoever raises the level.
        """
        with open(os.path.join(ROOT, 'pyrightconfig.json'), encoding='utf-8') as fh:
            lines = [line.strip() for line in fh]
        silenced = [n for n, line in enumerate(lines) if re.match(r'"report\w+": "none",?$', line)]
        # Exact: four rules are silenced, and a fifth appearing is a decision somebody has to make
        # rather than a number this test should absorb.
        self.assertEqual(len(silenced), 4, 'the silenced rules moved, so check this still fits')
        for at in silenced:
            with self.subTest(rule=lines[at]):
                above = ' '.join(lines[max(0, at - 6):at])
                self.assertRegex(above, r'//.*\d', 'no comment above it naming what it costs')


#: Which package provides each language server binary a `.lsp.json` may name. Written out rather than
#: read off `node_modules`, so this test says something in a fresh clone that has never installed.
SERVER_PACKAGES = {
    'typescript-language-server': 'typescript-language-server',
    'pyright-langserver': 'pyright',
}


class LanguageServers(unittest.TestCase):
    """Both servers must be the workspace's own pinned copies rather than the machine's.

    A server on `PATH` is whatever version that machine happens to hold, and for pyright that
    decides which diagnostics exist at all: an upgrade can turn `make pyright` from zero errors into
    a dozen with no line of code changed. So each `.lsp.json` names a path inside `node_modules` and
    the package behind it is pinned exactly, and this is what stops the two halves of that drifting
    apart, a plugin left pointing at a dependency somebody removed.
    """

    def configurations(self):
        base = os.path.join(ROOT, '.claude', 'skills')
        for name in sorted(os.listdir(base)):
            path = os.path.join(base, name, '.lsp.json')
            if os.path.isfile(path):
                with open(path, encoding='utf-8') as fh:
                    yield name, json.load(fh)

    def test_each_server_runs_the_workspace_copy_and_not_the_machine_one(self):
        found = 0
        for plugin, servers in self.configurations():
            for server, spec in servers.items():
                found += 1
                with self.subTest(plugin=plugin, server=server):
                    command = spec['command']
                    prefix = '${CLAUDE_PROJECT_DIR}/node_modules/.bin/'
                    self.assertTrue(command.startswith(prefix), f'{command} is not the pinned copy')
                    self.assertIn(command[len(prefix):], SERVER_PACKAGES)
                    self.assertEqual(spec['workspaceFolder'], '${CLAUDE_PROJECT_DIR}')
        self.assertEqual(found, 2, 'expected the TypeScript and the pyright server, and no others')

    def test_the_package_behind_each_server_is_pinned_exactly(self):
        with open(os.path.join(ROOT, 'package.json'), encoding='utf-8') as fh:
            pinned = json.load(fh)['devDependencies']
        for _, servers in self.configurations():
            for spec in servers.values():
                package = SERVER_PACKAGES[spec['command'].rsplit('/', 1)[1]]
                with self.subTest(package=package):
                    self.assertIn(package, pinned, 'a server points at a dependency nobody installs')
                    self.assertRegex(pinned[package], r'^\d+\.\d+\.\d+$', 'not an exact version')


class TheLibraryImports(unittest.TestCase):
    def test_every_module_under_harmony_imports(self):
        """Every submodule imports, which is what an `__all__` would only appear to state.

        `src/harmony/__init__.py` carries no `__all__`: one would only affect `from harmony import *`,
        which nothing does. Importing each module is the check.
        """
        import importlib
        base = os.path.join(ROOT, 'src', 'harmony')
        names = sorted(f[:-3] for f in os.listdir(base)
                       if f.endswith('.py') and not f.startswith('__'))
        names += ['pic18.' + f[:-3] for f in sorted(os.listdir(os.path.join(base, 'pic18')))
                  if f.endswith('.py') and not f.startswith('__')]
        self.assertEqual(len(names), 11, 'the modules under src/harmony, pic18 included')
        for name in names:
            with self.subTest(module=name):
                self.assertIsNotNone(importlib.import_module('harmony.' + name))


class TheRunnerSeesEveryTest(unittest.TestCase):
    """A `unittest.main()` that is not the last thing in its file hides everything below it.

    `unittest.main()` collects from the module's globals at the moment it runs, so a class defined
    after the call does not exist yet and is never collected. `make test` uses discovery and is
    unaffected, which is why it goes unnoticed: the trap is for a person verifying a change the
    way each file's own `__main__` block invites, and such a file runs part of its tests and prints
    OK.
    """

    def _test_files(self):
        return sorted(glob.glob(os.path.join(ROOT, 'tests', '**', 'test_*.py'), recursive=True))

    def test_a_main_block_is_the_last_thing_in_its_file(self):
        files = self._test_files()
        # The population, so a glob that stops matching fails here rather than passing quietly.
        # Exact, since a test file is added deliberately and rarely, unlike a test function.
        self.assertEqual(len(files), 37, 'the Python test files')
        with_block = 0
        for path in files:
            with open(path, encoding='utf-8') as handle:
                lines = handle.read().splitlines()
            at = [i for i, line in enumerate(lines) if line.startswith('if __name__')]
            if not at:
                continue          # one file has none, `test_silhouettes.py`, which is also fine
            with_block += 1
            hidden = [line.split('(')[0] for line in lines[at[0] + 1:]
                      if line.startswith('class ') or line.startswith('def ')]
            self.assertEqual(hidden, [],
                             '%s calls unittest.main() at line %d and defines %d thing(s) below '
                             'it, which running the file directly will not see: %s'
                             % (os.path.basename(path), at[0] + 1, len(hidden), ', '.join(hidden)))
        # And the check has teeth only if most files actually carry a block. Exact: all but one do,
        # and the one that does not is named in the comment above rather than left to a tolerance.
        self.assertEqual(with_block, 36,
                         'files carrying a __main__ block, of %d' % len(files))


#: Test functions whose whole body is a loop that loads its samples inside a `subTest`, with no
#: `lab.require` up front, counted per file. **Empty, and it should stay that way.** It was frozen at
#: 55 across eight files for the length of one commit, on the reasoning that converting them all was
#: a decision about the whole suite; measuring the conversion is what changed that, since every one
#: of the 55 turned out to be the same edit, `lab.require` with the names the loop already iterates
#: over. The dict survives as the place to record a deliberate exception with its reason, rather than
#: as a backlog. Either direction fails, so an exception has to be written down here to pass.
SAMPLE_LOOPS_WITHOUT_A_STATED_POPULATION = {}


def _lab_calls(node, attributes):
    """Every `lab.<attribute>(...)` call anywhere inside `node`."""
    return [n for n in ast.walk(node)
            if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute)
            and n.func.attr in attributes
            and isinstance(n.func.value, ast.Name) and n.func.value.id == 'lab']


def _is_subtest(node):
    return isinstance(node, ast.With) and any(
        isinstance(item.context_expr, ast.Call)
        and isinstance(item.context_expr.func, ast.Attribute)
        and item.context_expr.func.attr == 'subTest' for item in node.items)


class ASampleLoopStatesItsPopulation(unittest.TestCase):
    """A test whose samples are loaded inside a `subTest` shrinks silently on a partial lab.

    `subTest` catches a `SkipTest` and lets the loop finish, so a missing sample skips that one
    iteration and the test as a whole reports as a pass. The claim in its title then covers whatever
    happened to be present. `make test-nolab` cannot see this by construction: it looks for
    failures, and a test that skips every iteration and asserts nothing passes.

    With a lab holding one image of three, such a test reports OK having read that one, and a
    negative over the other architectures reports OK having asserted nothing at all.

    The cure is `lab.require(*NAMES)` at the top of the function, which skips the whole test, naming
    what its own loop iterates over. Every test of that shape carries it, which is why the frozen
    dict above is empty.

    An `if <sample> is None` arm after `lab.load` is dead: `lab.load` raises `SkipTest` and never
    returns `None`, and an unreachable guard is worse than none, because it reads as protection.

    **This is the cheap half and not the whole check.** A static rule cannot see a loop whose loading
    happens inside a helper, which is how `TestTheLogArea.test_every_container_declares_one` passed
    both this and its own review. `make test-partial` is the other half: it runs the suite against a
    lab holding one sample and fails on any test that reports successful with a subtest skipped, no
    matter what shape it has. Keep both, because the runtime one needs a real lab and this one does
    not.
    """

    def _offenders(self):
        counted = {}
        scanned = 0
        for path in sorted(glob.glob(os.path.join(ROOT, 'tests', '**', 'test_*.py'), recursive=True)):
            with open(path, encoding='utf-8') as handle:
                tree = ast.parse(handle.read())
            for function in [n for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)]:
                if not function.name.startswith('test'):
                    continue
                scanned += 1
                if _lab_calls(function, ('require',)):
                    continue                      # the population is stated, which is the cure
                body = [s for s in function.body
                        if not (isinstance(s, ast.Expr) and isinstance(s.value, ast.Constant))]
                # The loop has to be the last statement, with nothing above it that asserts or
                # loads, so a local import or a literal of expected values may sit there. Demanding
                # the loop be the *only* statement missed seven tests of exactly this shape, which
                # `make test-partial` then found at runtime.
                if not body or not isinstance(body[-1], ast.For):
                    continue
                if not all(isinstance(s, (ast.Import, ast.ImportFrom, ast.Assign, ast.AnnAssign))
                           for s in body[:-1]):
                    continue
                subtests = [n for n in ast.walk(body[-1]) if _is_subtest(n)]
                if subtests and any(_lab_calls(n, ('load', 'path')) for n in subtests):
                    counted.setdefault(os.path.basename(path), []).append(function.name)
        return counted, scanned

    def test_every_sample_loop_states_its_population_up_front(self):
        counted, scanned = self._offenders()
        # A guard on the guard: if the glob or the AST walk stops matching, fail here rather than
        # reporting a clean tree, which is the failure mode this whole class is about.
        #
        # **Deliberately a bound and not the count**, the one exception to exact counts: the
        # population is every test function in the repository, 586 of them, and it grows with any
        # unrelated commit that adds a test. An exact number here would be updated
        # mechanically every few days, and a number nobody reads while changing it has stopped
        # being a measurement. The two neighbouring populations, test files and TypeScript test
        # files, are exact because adding one of those is a deliberate act.
        self.assertGreater(scanned, 500, 'only %d test functions scanned' % scanned)
        self.assertEqual(
            {name: len(found) for name, found in counted.items()},
            SAMPLE_LOOPS_WITHOUT_A_STATED_POPULATION,
            'these tests load a sample inside a subTest with no lab.require up front, so on a '
            'partial lab each shrinks its own claim to whatever is present and still reports a '
            'pass: %s. Guard each one with lab.require(*NAMES), naming what its loop iterates '
            'over, or record a deliberate exception in the dict above with its reason.'
            % '; '.join('%s: %s' % (name, ', '.join(sorted(found)))
                        for name, found in sorted(counted.items())))


#: TypeScript tests allowed to skip a missing sample inside a loop, with the reason. Both ask which
#: **unit** is attached by matching a live read against whatever dumps are present, so a dump that is
#: absent genuinely means "not identifiable by this one" rather than a claim quietly shrinking, and
#: both callers handle the undefined they end up with.
TYPESCRIPT_LOOPS_ALLOWED_TO_SKIP_A_SAMPLE = {
    'packages/remote/test/read/derived-state.test.ts': 1,
    'packages/usb/test/transport/hardware.test.ts': 1,
    # `parseable()` enumerates every name in `IMAGES` and keeps the ones that parse, which is the
    # one loop here whose population is deliberately "whatever the lab holds": it exists to state
    # properties over a wider set than the thirteen pinned samples. What the rule protects against
    # is a claim shrinking in silence, and every caller asserts the count up front instead, so a
    # lab missing a sample fails on that number rather than checking less.
    'packages/config/test/container/gspm.test.ts': 1,
    # The same shape and the same reason: the loop asks how many containers declare a method for
    # sending a number, over whatever the lab holds, and the three answers it splits them into are
    # each asserted exactly and their sum is asserted too. So a missing sample moves one of four
    # numbers and fails, rather than shrinking the claim.
    'packages/config/test/container/numbersender.test.ts': 1,
}


#: The TypeScript files a test scanner is meant to cover, as git lists them: every `.ts` under
#: `packages/<name>/test/` at any depth, since each package's tests are in folders by subject (one
#: directory level once), so helpers such as `tagfive.ts` count as well
#: as the `*.test.ts` files, because the scanners read what the glob reads. This is written as a
#: regular expression over git's own listing and not as a second glob, so the two enumerations
#: share no code and a glob that silently matched too little disagrees with it.
TYPESCRIPT_TEST_PATH = re.compile(r'^packages/[^/]+/test/(?:[^/]+/)*[^/]+\.ts$')


def git_listed_typescript_tests(testcase):
    """The set of TypeScript test paths git knows of, relative to the repository root, or a skip.

    It catches a pattern that silently matches nothing, or too little, and so passes vacuously,
    without a literal count every new test file has to bump by hand: a comparison against git's
    listing moves by itself, and a file the scanner misses is named in the failure.

    The listing is tracked files plus untracked files that are not ignored, which is what a developer
    has on disk before the first commit of a new test, so adding a file does not fail this until it
    is committed. A tracked file deleted from the working tree is subtracted, since the scanner can
    no longer see it either. Where git or its metadata is absent, as in an exported tree, there is
    nothing independent to compare against, so the test skips with that reason and never passes.
    """
    if not os.path.exists(os.path.join(ROOT, '.git')):
        testcase.skipTest('no .git here (an exported tree?), so there is no independent listing of the test files')

    def listing(*arguments):
        try:
            done = subprocess.run(['git', 'ls-files', '-z', *arguments], cwd=ROOT, capture_output=True, check=True)
        except (OSError, subprocess.CalledProcessError) as error:
            # Raised rather than `testcase.skipTest`, which the type checker does not know never returns.
            raise unittest.SkipTest('git ls-files is unavailable (%s), so there is no independent listing' % error) from error
        return {name for name in done.stdout.decode('utf-8').split('\0') if name}

    present = listing('--cached', '--others', '--exclude-standard') - listing('--deleted')
    return {name for name in present if TYPESCRIPT_TEST_PATH.match(name)}


class ATypeScriptSampleLoopStatesItsPopulation(unittest.TestCase):
    """The TypeScript half of `ASampleLoopStatesItsPopulation`, where the defect is sharper.

    `const data = load(name); if (data === undefined) continue;` inside a loop is the same defect:
    a lab missing one sample checks the rest and reports a pass. Worse, in a test guarded with
    `skipWithoutLab()`, which exists precisely so that a **present but incomplete** lab fails
    loudly rather than skipping, per its own docstring in `packages/lab`, the guard says "fail if a
    sample is missing" and the body says "carry on", and the body wins.

    `require_` is the fix, documented for exactly this. With one config removed from the lab,
    tests of that shape pass on evidence they do not have.

    A test with no guard at all is an ordinary claim about named samples and gets `skipUnless`
    instead, which skips. Both are correct; which one applies is decided by whether the claim is
    about the corpus.

    This is a text rule rather than an AST one because the two lines are adjacent by construction,
    and because a Python test can read TypeScript without adding a parser dependency to this side.
    It cannot see a loop that loads through a helper, such as one function serving seven callers;
    removing a sample and looking finds that.
    """

    PATTERN = re.compile(r'^\s*const (\w+) = load\(')

    def _offenders(self):
        counted, scanned = {}, []
        for path in sorted(glob.glob(os.path.join(ROOT, 'packages', '*', 'test', '**', '*.ts'), recursive=True)):
            relative = os.path.relpath(path, ROOT)
            with open(path, encoding='utf-8') as handle:
                lines = handle.read().splitlines()
            scanned.append(relative)
            for at, line in enumerate(lines[:-1]):
                match = self.PATTERN.match(line)
                if not match:
                    continue
                guard = r'if \(%s === undefined\) (continue|return);' % match.group(1)
                if re.match(guard, lines[at + 1].strip()):
                    counted.setdefault(relative, []).append(at + 1)
        return counted, scanned

    def test_no_test_skips_a_missing_sample_inside_a_loop(self):
        counted, scanned = self._offenders()
        # What this asserts is that the scan read exactly the TypeScript test files git lists, as sets
        # so that a difference names the files. That guards against a glob that matches nothing or
        # too little and so reports every file clean, without a floor, and without a number that
        # moves with unrelated work.
        expected = git_listed_typescript_tests(self)
        self.assertEqual(
            sorted(scanned), sorted(expected),
            'the scan and git disagree about which TypeScript test files exist. Only in the scan: %s. '
            'Only in git: %s.' % (sorted(set(scanned) - expected), sorted(expected - set(scanned))))
        self.assertEqual(
            {name: len(lines) for name, lines in counted.items()},
            TYPESCRIPT_LOOPS_ALLOWED_TO_SKIP_A_SAMPLE,
            'these load a sample and skip the iteration when it is absent, so an incomplete lab '
            'shrinks the claim and still reports a pass: %s. Use require_(name) and let the test '
            'fail, or skipUnless(...) on the test if the claim is about named samples rather than '
            'the corpus; a deliberate exception goes in the dict above with its reason.'
            % '; '.join('%s:%s' % (name, ','.join(str(n) for n in lines))
                        for name, lines in sorted(counted.items())))


#: Every numeric lower bound left in the TypeScript tests, with the reason it is a bound rather than
#: a measurement. A bound is right for three things and wrong for everything else.
#:
#: The three: a claim about **one item** in a loop, where the count genuinely differs per item and
#: "at least one" is the whole claim; a **physical band**, where the point is that the value is in
#: range rather than what it is; and a **consequence** stated beside an exact assertion of the same
#: expression, which is a sentence about what the number means. Anything aggregated over the corpus
#: belongs in the fourth group and gets `assert.equal`.
#:
#: Adding an entry here is a deliberate act with a reason attached, in the same spirit as
#: `HARMONY_ODD_READ_EXPERIMENT` being a named door rather than a source edit.
TYPESCRIPT_BOUNDS_WITH_A_REASON = {
    # Not corpus totals: the waits of a learn session kept to Logitech's client's, on a fake clock that moves in steps
    # of a second or more per poll, so a wait is known only to the step; each is a band with an upper bound beside it,
    # or a control that the wait was kept rather than cut short.
    ('packages/usb/test/write/learn.test.ts', 'entry.now()', '>=', 20000): 'a wait on a stepped fake clock, a band',
    ('packages/usb/test/write/learn.test.ts', 'press.sentAt[2]!', '>=', 10000000): 'a wait on a stepped fake clock, a band',
    ('packages/usb/test/write/learn.test.ts', 'between', '>=', 20000): 'a wait on a stepped fake clock, a band',
    ('packages/usb/test/write/touchlearn.test.ts', "await secondsAfterStop(keeps, 'stop')", '>=', 30):
        'a control that a wait was kept, on a stepped fake clock',
    ('packages/usb/test/write/touchlearn.test.ts', "await secondsAfterStop(touchLearnDialect(), 'start')", '>=', 30):
        'a control that a wait was kept, on a stepped fake clock',
    # Not a corpus total: the wait before "press now", 150 ms in the test's own learn, timed on the wall clock, which a
    # timer guarantees from below only; 140 leaves the clock's rounding.
    ('packages/usb/test/write/learnrail.test.ts', 'press.at - wait.at', '>=', 140):
        'a physical interval, bounded below by the timer',
    # Not a corpus total: a wall clock interval, which a timer only guarantees from below, and the least
    # gap between requests to Logitech's service, which was decided as a floor ("at least").
    ('packages/remote/test/service/harvest.test.ts', '(sent[at] as number) - (sent[at - 1] as number)', '>=', 195):
        'a physical interval, bounded below by the timer',
    ('packages/remote/test/service/harvest.test.ts', 'MINIMUM_GAP_MS', '>=', 10000): 'a decided floor, at least ten seconds',
    # Not a corpus total: a guard that a walk of the source tree found the sources at all, before the test asserts
    # that none of them names the lab; the count is the repository's size and moves with every new module.
    ('packages/config/test/families/harmony-300-350/noscreenattribution.test.ts', 'files.length', '>', 100):
        'a guard that the source walk found files, not a measured population',
    # Not corpus totals either: the same guard on a walk of the test sources, and the check that the population
    # the walk's first assertion ranges over is not empty; both are the repository's size and move with every test.
    ('packages/lab/test/irarchivesample.test.ts', 'tests.length', '>', 100):
        'a guard that the source walk found files, not a measured population',
    ('packages/lab/test/irarchivesample.test.ts', 'naming(tests, SAMPLE).length', '>', 40):
        'a guard that tests do read the sample, which grows with every such test',
    # Not a total at all: a clock. Sixteen steps of five milliseconds each, eight blocks compared and eight written,
    # cannot take less, and how much more they take is the machine's.
    ('packages/remote/test/write/sync-contract.test.ts', 'performance.now() - started', '>=', 80):
        'elapsed time, which has a least value and no exact one',
    # Per item: the claim is that the thing is not empty, and its size is a property of the config.
    ('packages/bench/test/instrument/bench.test.ts', 'activity.devices.length', '>=', 1): 'per activity',
    ('packages/bench/test/instrument/bench.test.ts', 'key.sends', '>=', 1): 'per key',
    ('packages/bench/test/instrument/bench.test.ts', 'branching.variants.length', '>', 1): 'per page',
    ('packages/bench/test/instrument/bench.test.ts', 'variant.conditions.length', '>=', 1): 'per variant',
    ('packages/bench/test/instrument/page.test.ts', 'keys', '>', 1): 'per page the picker landed on',
    ('packages/config/test/inventory/inventory.test.ts', '(one.name as string).trim().length', '>=', 2):
        'per device: a name, not its length',
    ('packages/config/test/inventory/inventory.test.ts', 'one.devices.length', '>=', 1): 'per config',
    ('packages/config/test/inventory/inventory.test.ts', 'key.codes.length', '>=', 1): 'per binding',
    # Per record, and a physical band rather than a total: an infrared carrier is tens of kilohertz,
    # so the pair of bounds is the claim. The count of records is asserted exactly beside it, and the
    # one out of band case in the corpus is asserted as a negative.
    ('packages/config/test/container/arch10.test.ts', 'hertz !== undefined && hertz', '>', 25000):
        'per record: an infrared carrier band, with the record count exact beside it',
    ('packages/config/test/screens/render.test.ts', 'variants.length', '>=', 1): 'per page',
    ('packages/config/test/screens/render.test.ts', 'variants.length', '>', 1): 'per branching page',
    ('packages/config/test/screens/render.test.ts', 'choice.arms', '>', 1): 'per switch',
    ('packages/config/test/edit/growth.test.ts', 'one.holders.length', '>', 1):
        'per shared address: what makes it shared, beside an exact count of them',
    ('packages/remote/test/read/capabilities.test.ts', '(activityCount(c) ?? 0)', '>=', 1): 'per config',
    ('packages/usb/test/transport/hardware.test.ts', 'new Set(timer).size', '>', 1): 'per remote, live',
    ('packages/usb/test/transport/hardware.test.ts', 'varied.size', '>', 1): 'per remote, live',
    ('packages/base/test/models.test.ts', 'm.architecture', '>=', 2): 'per model',
    ('packages/silhouettes/test/models.test.ts', 'rocker.keys.length', '>=', 2): 'per rocker',
    # A physical band, where being in range is the claim and the value is hardware's business.
    ('packages/bench/test/instrument/bench.test.ts', 'period', '>', 20): 'a repeat interval a finger can feel',
    ('packages/config/test/container/actions.test.ts', 'frequency', '>', 200): 'audible, which is the finding',
    ('packages/config/test/infrared/ir.test.ts', '(hertz as number)', '>=', 30_000): 'an infrared carrier',
    ('packages/config/test/infrared/irframe.test.ts', 'largestBit < 2000 && smallestGap', '>', 2000):
        'a bit cell against a frame gap',
    ('packages/config/test/screens/screen.test.ts', 'code', '>=', 32): 'a printable character',
    ('packages/config/test/inventory/touch.test.ts', '(common[3]?.[1] as number)', '>', 220):
        'a panel row below a 220 pixel display, which is section 125',
    # A consequence, next to an exact assertion of the same expression.
    ('packages/config/test/container/actions.test.ts', 'top', '>', 31): 'beside assert.equal(top, 69)',
    ('packages/config/test/inventory/touch.test.ts', 'failures(shift)', '>', 20): 'beside SHIFT_FAILURES',
    # And one rule about prose, where the length is a floor on effort rather than a measurement.
    ('packages/config/test/edit/edit.test.ts', 'rule.why.length', '>', 40): 'a sentence, not a word',
    ('packages/silhouettes/test/models.test.ts', 'want.why.length', '>', 40):
        'a sentence, not a word',
}


class ABoundOnACorpusTotalIsExact(unittest.TestCase):
    """A floor under a corpus wide total is a fossil of the measurement that was true when it was written.

    A floor written tight against a total goes loose as the total grows, and one written below a
    total already known is loose from birth; either way it stops guarding the value.

    What a floor cannot do is notice a total moving **up**, which is how a double counted sample or a
    reader that stopped deduplicating gets in, and it cannot tell 54 from 227 in a control whose
    magnitude is the evidence.

    The rule is a text scan, like its two neighbours above, so it needs no TypeScript parser on this
    side. A ratio such as `stored > 20 * swappedWins` is not a numeric bound and the pattern
    deliberately does not match it: the right hand side is a measurement, not a literal.
    """

    #: `assert.ok(<expression> >= <number>)`, where the number ends the comparison. `,` closes the
    #: argument, `)` closes the call, `&` continues a compound condition.
    PATTERN = re.compile(r'assert\.ok\((.+?)\s*(>=|>)\s*([0-9][0-9_]*)\s*[,)&]')

    #: One site the scan has to find, so that a pattern which stopped matching fails here rather than
    #: reporting that every file is clean. `top > 31` is deliberate and documented above.
    CONTROL = ('packages/config/test/container/actions.test.ts', 'top', '>', 31)

    def _bounds(self):
        found, scanned = {}, []
        for path in sorted(glob.glob(os.path.join(ROOT, 'packages', '*', 'test', '**', '*.ts'), recursive=True)):
            relative = os.path.relpath(path, ROOT)
            scanned.append(relative)
            with open(path, encoding='utf-8') as handle:
                for number, line in enumerate(handle.read().splitlines(), 1):
                    match = self.PATTERN.search(line)
                    if not match:
                        continue
                    value = int(match.group(3).replace('_', ''))
                    if value == 0:
                        continue  # `> 0` is "not empty", which is a claim and not a tolerance
                    site = (relative, ' '.join(match.group(1).split()), match.group(2), value)
                    found.setdefault(site, []).append(number)
        return found, scanned

    def test_the_pattern_still_matches_a_known_bound(self):
        found, scanned = self._bounds()
        # The scan has to have read exactly the TypeScript test files git lists, compared as sets so
        # that a difference names the files, which guards against a glob that matches too little and
        # so finds no bounds at all, without a floor and without a count to bump by hand. Its sibling
        # above makes the same comparison.
        expected = git_listed_typescript_tests(self)
        self.assertEqual(
            sorted(scanned), sorted(expected),
            'the scan and git disagree about which TypeScript test files exist. Only in the scan: %s. '
            'Only in git: %s.' % (sorted(set(scanned) - expected), sorted(expected - set(scanned))))
        self.assertIn(self.CONTROL, found, 'the pattern matches nothing it should match')

    def test_every_remaining_bound_says_why_it_is_not_a_measurement(self):
        found, _ = self._bounds()
        unexplained = sorted(site for site in found if site not in TYPESCRIPT_BOUNDS_WITH_A_REASON)
        self.assertEqual(
            unexplained, [],
            'these assert a lower bound where the value can be measured, so a total that falls short '
            'of the truth and a total that grows past it both pass: %s. Measure it and use '
            'assert.equal, or add the site to TYPESCRIPT_BOUNDS_WITH_A_REASON above with the reason '
            'it is genuinely a bound.'
            % '; '.join('%s: %s %s %d at line %s'
                        % (site[0], site[1], site[2], site[3], ','.join(str(n) for n in found[site]))
                        for site in unexplained))

    def test_no_reason_is_recorded_for_a_bound_that_has_gone(self):
        """The other direction: an entry left behind after its assertion became exact reads as though
        the exception were still needed, and the next person adds one beside it."""
        found, _ = self._bounds()
        stale = sorted(site for site in TYPESCRIPT_BOUNDS_WITH_A_REASON if site not in found)
        self.assertEqual(stale, [], 'these no longer exist and their reasons should go with them')

    def test_every_reason_is_a_reason(self):
        """Two words at least, which is a shape and not a length: a bound whose reason is `''` or `'x'`
        is an exception nobody has to justify, and that is how an allow-list turns into a bypass."""
        for site, why in TYPESCRIPT_BOUNDS_WITH_A_REASON.items():
            self.assertGreaterEqual(len(why.split()), 2, 'no reason recorded for %s' % (site,))


#: The Python half of `TYPESCRIPT_BOUNDS_WITH_A_REASON`, on the same three grounds, plus one this
#: side has and the other does not: a **churning population**, where the exact number would be
#: rewritten by unrelated work often enough that nobody would read it while changing it.
PYTHON_BOUNDS_WITH_A_REASON = {
    # A physical band.
    ('tests/config_format/test_gspm.py', 'gap', '>', 20000):
        'a forward jump of many kilobytes against an off by one',
    # Per item in a loop, where "not one" or "not empty" is the whole claim.
    ('tests/config_format/test_ezfile.py', 'len(checkable)', '>=', 1): 'something long enough to search for',
    ('tests/config_format/test_ezfile.py', 'len(widths)', '>', 1): 'per body: one chunk would say nothing',
    ('tests/config_format/test_gspm.py', 'len(deltas)', '>', 1): 'more than one delta is the exception itself',
    ('tests/project/test_toolchain.py', 'len(why.split())', '>=', 2):
        'two words, a shape rather than a length, so an empty reason cannot pass',
    # A churning population, argued at the site.
    ('tests/project/test_toolchain.py', 'scanned', '>', 500):
        'every test function in the repository, which grows with unrelated work',
}


class APythonBoundOnACorpusTotalIsExact(unittest.TestCase):
    """`ABoundOnACorpusTotalIsExact` for the other language.

    A floor here is loose in its own ways: a floor of 100 under key binding counts running from 103 to
    883, or a floor that sits exactly on the smallest member of a per sample loop, which is the shape
    that reads as tolerance and has none: tight on one sample and loose on its neighbour.

    The one ground this side needs and the other does not is a **churning population**. Two of the
    floors here count files or functions that exist rather than samples in a list, and an exact number
    over "every test function in the repository" would be rewritten by any commit that adds a test.
    A number nobody reads while changing it has stopped being a measurement, so the bound stays and
    the argument is written at the site. Its neighbours, the test files and the TypeScript test files,
    are exact because adding one of those is deliberate.

    A comment is skipped, which is insurance rather than a measurement: see the falsifier below, which
    says what actually makes a quoted floor invisible and what it cost to find out.
    """

    PATTERN = re.compile(r'self\.assert(Greater)(Equal)?\(\s*(.+?),\s*([0-9][0-9_]*)\s*[,)]')

    #: One site the scan has to find, so a pattern that stops matching fails here rather than
    #: reporting a clean tree.
    CONTROL = ('tests/config_format/test_gspm.py', 'gap', '>', 20000)

    def _bounds(self):
        found, scanned = {}, []
        for path in sorted(glob.glob(os.path.join(ROOT, 'tests', '**', 'test_*.py'), recursive=True)):
            relative = os.path.relpath(path, ROOT)
            scanned.append(relative)
            with open(path, encoding='utf-8') as handle:
                for number, line in enumerate(handle.read().splitlines(), 1):
                    if line.strip().startswith('#'):
                        continue
                    match = self.PATTERN.search(line)
                    if not match:
                        continue
                    value = int(match.group(4).replace('_', ''))
                    if value == 0:
                        continue  # `> 0` is "not empty", a claim rather than a tolerance
                    site = (relative, ' '.join(match.group(3).split()),
                            '>=' if match.group(2) else '>', value)
                    found.setdefault(site, []).append(number)
        return found, scanned

    def test_the_pattern_still_matches_a_known_bound(self):
        found, scanned = self._bounds()
        self.assertEqual(len(scanned), 37, 'Python test files, which moves when one is added')
        self.assertIn(self.CONTROL, found, 'the pattern matches nothing it should match')

    def test_every_remaining_bound_says_why_it_is_not_a_measurement(self):
        found, _ = self._bounds()
        unexplained = sorted(site for site in found if site not in PYTHON_BOUNDS_WITH_A_REASON)
        self.assertEqual(
            unexplained, [],
            'these assert a lower bound where the value can be measured, so a total short of the '
            'truth and a total past it both pass: %s. Measure it and use assertEqual, or add the '
            'site to PYTHON_BOUNDS_WITH_A_REASON above with the reason it is genuinely a bound.'
            % '; '.join('%s: %s %s %d at line %s'
                        % (site[0], site[1], site[2], site[3], ','.join(str(n) for n in found[site]))
                        for site in unexplained))

    def test_no_reason_is_recorded_for_a_bound_that_has_gone(self):
        found, _ = self._bounds()
        stale = sorted(site for site in PYTHON_BOUNDS_WITH_A_REASON if site not in found)
        self.assertEqual(stale, [], 'these no longer exist and their reasons should go with them')

    def test_every_reason_is_a_reason(self):
        for site, why in PYTHON_BOUNDS_WITH_A_REASON.items():
            self.assertGreaterEqual(len(why.split()), 2, 'no reason recorded for %s' % (site,))

    def test_a_comment_quoting_a_floor_is_not_read_as_one(self):
        """The scan's own falsifier, and it is narrower than the first version of it claimed.

        `test_gspm.py` explains a floor it removed by quoting it, `assertGreater(total, 10000)`, and a
        looser scan does report that as a live offender: this whole sweep began by finding it that way.
        What makes it invisible here is **two** things, and the first version of this test credited only
        the comment skip. The pattern is anchored on `self.assert`, so a quote written without the
        receiver never matches whatever the scan does with comments. The skip is what covers a comment
        that quotes the whole call, which nothing does today, so it is insurance rather than a
        measurement and this test says so instead of pretending otherwise.
        """
        with open(os.path.join(ROOT, 'tests', 'config_format', 'test_gspm.py'), encoding='utf-8') as handle:
            lines = handle.read().splitlines()
        quotes = [n for n, line in enumerate(lines, 1)
                  if line.strip().startswith('#') and 'assertGreater(total, 10000)' in line]
        self.assertEqual(len(quotes), 1, 'the comment that quotes a removed floor has moved')
        found, _ = self._bounds()
        self.assertEqual([site for site in found if site[0] == 'tests/config_format/test_gspm.py'
                          and site[3] == 10000], [], 'the quoted floor was read as a live one')
        # And the receiverless form is why, demonstrated rather than asserted about the comment. The
        # two calls are assembled rather than written out, for the same reason the em-dash check must
        # not contain an em-dash: a test that spells the pattern it scans for becomes an offender in
        # its own report, which this one did on the first attempt.
        call = 'assert' + 'Greater(total, 10000)'
        self.assertIsNone(self.PATTERN.search(call))
        self.assertIsNotNone(self.PATTERN.search('self.' + call))


class TheTwoExpectationTablesNameTheSameContainers(unittest.TestCase):
    """`EXPECTED` in `tests/config_format/test_gspm.py` and in `packages/config/test/container/gspm.test.ts`, which nothing compared.

    Both tables list containers with their cookie, base address, format version, pointer count and
    marker, and both are the population every container framing claim in their file is asserted over.
    Unwatched, they drift, and a pair of floors hides it: 5 distinct base addresses on one side
    against 4 on the other, from the same reader on the same corpus. **When two lists disagree, the
    assertion that was letting them is the thing to look for.** So this asserts equality.

    Static, like its neighbours, so it runs in a fresh clone with nothing installed.
    """

    def _table(self, relative, declaration, end):
        source = read_repo_file(relative)
        self.assertIn(declaration, source, '%s no longer declares %s' % (relative, declaration))
        body = source[source.index(declaration) + len(declaration):]
        self.assertIn(end, body, '%s: no end to the %s table' % (relative, declaration))
        body = body[:body.index(end)]
        # A key is a name at the start of a line, quoted on the Python side and bare on the other.
        return set(re.findall(r"^\s+'?([a-z0-9_]+)'?:", body, re.M))

    def test_both_tables_name_the_same_seventeen(self):
        python = self._table('tests/config_format/test_gspm.py', 'EXPECTED = {', '\n}')
        typescript = self._table('packages/config/test/container/gspm.test.ts', 'const EXPECTED', '\n};')
        self.assertEqual(len(python), 17, 'the Python framing table')
        self.assertEqual(len(typescript), 17, 'and the TypeScript one')
        self.assertEqual(sorted(python), sorted(typescript),
                         'the two framing populations have drifted apart again')

    def test_the_typescript_side_still_draws_the_user_config_line(self):
        """The widening's real cost, pinned: six of the seventeen are not somebody's configuration, and
        a claim about "every config" means the other eleven. Left implicit, the safe mode containers
        silently join the population that three tests in that file are about."""
        source = read_repo_file('packages/config/test/container/gspm.test.ts')
        self.assertIn('const NOT_A_USER_CONFIG', source, 'the line is no longer drawn by name')
        body = source[source.index('const NOT_A_USER_CONFIG'):]
        body = body[:body.index('];')]
        excluded = sorted(set(re.findall(r"'([a-z0-9_]+)'", body)))
        self.assertEqual(excluded, ['h525_safemode_ahcm', 'h600_safemode_gspm', 'h650_safemode_gspm',
                                    'h700_gspm', 'one34_region2', 'one_safemode'],
                         'the non user containers')


class TheTwoFlashBaseAnchorsTakeTheSameInputs(unittest.TestCase):
    """`recover_flash_base` and `recoverFlashBase` are one derivation in two languages.

    They agreed on every container and disagreed about their own inputs: the Python side took an
    `end_addr` it never read, for as long as the anchor has existed. That is a vestige of the
    reading the anchor replaced, `base = end_addr - offset_of_end_marker`, and it is worse than
    dead code because the signature said the declared end is an input to the base, which is
    exactly the circularity the docstring spends four paragraphs refuting.

    Static, so it runs in a fresh clone. It cannot see the two answering differently, which is what
    `packages/config/test/container/gspm.test.ts` and `test_gspm.py` do against the corpus; what it can see is
    the interface drifting, which is the state that precedes them answering differently.
    """

    def _source(self, relative):
        path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', relative)
        with open(path, encoding='utf-8') as fh:
            return fh.read()

    def test_neither_side_takes_the_declared_end(self):
        python = self._source('src/harmony/gspm.py')
        found = re.search(r'def recover_flash_base\(([^)]*)\)', python)
        self.assertIsNotNone(found, 'the Python anchor is no longer called recover_flash_base')
        arguments = [a.split(':')[0].strip() for a in found.group(1).split(',')]
        self.assertEqual(arguments, ['blob', 'addresses'])

        typescript = self._source('packages/config/src/container/clock.ts')
        found = re.search(r'export function recoverFlashBase\(([^)]*)\)', typescript)
        self.assertIsNotNone(found, 'the TypeScript anchor is no longer called recoverFlashBase')
        arguments = [a.split(':')[0].strip() for a in found.group(1).split(',')]
        self.assertEqual(arguments, ['blob', 'addresses'])


class TheTwoParameterGroupTablesAgree(unittest.TestCase):
    """Base slot 15's demanded group lengths now exist in both languages, so they are compared.

    TypeScript owns the codec and the whole write path, so the rail whose failure is **silent**, a
    group whose length differs being replaced by compiled in defaults with no error anywhere, has to
    be checked there and not only in the language that never writes.

    That makes one derivation, two copies, and two copies must not drift. So the copies are compared
    entry for entry, statically, which runs in a fresh clone with nothing installed.
    """

    def _source(self, relative):
        path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', relative)
        with open(path, encoding='utf-8') as fh:
            return fh.read()

    def _typescript_table(self):
        body = self._source('packages/config/src/container/tables.ts')
        start = body.index('export const PARAMETER_GROUP_COUNTS')
        stop = body.index(']);', start)
        table = {}
        for arch, entries in re.findall(r'\[(\d+),\s*new Map\(\[(.*?)\]\)\]', body[start:stop], re.S):
            table[int(arch)] = {int(k): int(v)
                                for k, v in re.findall(r'\[(\d+),\s*(\d+)\]', entries)}
        return table

    def test_the_two_tables_are_the_same_table(self):
        from harmony import gspm
        self.assertEqual(self._typescript_table(), gspm.PARAMETER_GROUP_COUNTS)

    def test_the_comparison_can_fail(self):
        """The control: a parse that returns nothing would make the test above vacuous."""
        table = self._typescript_table()
        self.assertEqual(sorted(table), [8, 12, 14], 'all three architectures parsed out of the TypeScript')
        # Twenty three, arch 8's row read in the Harmony 885's firmware.
        self.assertEqual(sum(len(v) for v in table.values()), 23,
                         'twenty three demanded lengths, seven for arch 14 and eight each for arch 12 and 8')

    def test_the_check_exists_on_the_side_that_writes(self):
        """The reason for the port. A table with no checker beside it closes nothing."""
        body = self._source('packages/config/src/container/tables.ts')
        self.assertIn('export function parameterGroupLengthsMatch', body)


class TheCorpusWidePopulationsAgree(unittest.TestCase):
    """Four lists in `packages/config/test` name the containers a corpus wide claim is made over.

    Uncompared, they disagree without any test seeing it: one list short of one sample makes "every
    container in the corpus" mean two different things in two files, and each file's own totals stay
    self consistent.

    Static on purpose. It runs in a fresh clone with nothing installed, and the same shape of check
    is why `ASampleLoopStatesItsPopulation` exists in this file rather than in the suite it guards.
    """

    # file -> the declaration whose quoted names are that file's population.
    POPULATIONS = {
        'packages/config/test/container/coverage.test.ts': 'const ACCOUNTED',
        'packages/config/test/container/emit.test.ts': 'const REBUILT',
        'packages/config/test/edit/edit.test.ts': 'const ALL_CONTAINERS',
        'packages/config/test/container/sections.test.ts': 'const MODE_PROGRAM_CONTAINERS',
        'packages/config/test/edit/growth.test.ts': 'const SURVEYED',
    }

    def _names(self, relative, declaration):
        source = read_repo_file(relative)
        self.assertIn(declaration, source, '%s no longer declares %s' % (relative, declaration))
        body = source[source.index(declaration):]
        body = body[:body.index('];')]
        return sorted(set(re.findall(r"'([a-z0-9_]+)'", body)))

    #: The known answer samples, which must appear in none of those lists. Three were compiled by
    #: Logitech to a specification we wrote and one is a real setup imported through an account we
    #: hold credentials for, so all four were **authored** rather than found, and a corpus wide total
    #: measures what a reader can read across configs that were found. Their own byte
    #: accounting and round trip are asserted in `calibration.test.ts` instead, which is where the
    #: gap this list creates gets closed.
    KNOWN_ANSWER = ('calibration_one', 'calibration_h600', 'calibration_favchannels',
                    'one_spare_myharmony', 'calibration_favzero')

    def test_no_corpus_wide_list_holds_a_known_answer_sample(self):
        """Widening one of those lists to include an authored sample has to be deliberate.

        The lists are checked against each other above, so adding a name to all five keeps them
        agreeing and silently changes what every corpus wide total means. This is the check that
        makes that a conversation rather than a passing test suite.
        """
        for relative, declaration in self.POPULATIONS.items():
            names = self._names(relative, declaration)
            for sample in self.KNOWN_ANSWER:
                self.assertNotIn(
                    sample, names,
                    '%s names the authored sample %s, so its corpus wide totals no longer measure '
                    'found configs. If that is intended, say so here and sweep every marked number.'
                    % (relative, sample))

    def test_every_list_names_the_same_containers(self):
        found = {relative: self._names(relative, declaration)
                 for relative, declaration in self.POPULATIONS.items()}
        for names in found.values():
            self.assertEqual(len(names), 19, 'the corpus is nineteen containers')
        first = next(iter(found.values()))
        for relative, names in found.items():
            self.assertEqual(names, first,
                             '%s names a different population: missing %s, extra %s'
                             % (relative, sorted(set(first) - set(names)),
                                sorted(set(names) - set(first))))

    def test_the_python_populations_nest_and_each_exclusion_is_named(self):
        """Three lists, and which is a subset of which.

        `ALL_CONTAINERS` is every container a per container claim is made over. `CONTAINERS` is the
        narrower population a corpus wide **total** is computed from, and `USER_CONFIGS` is every user
        config. Both are subsets, and this asserts exactly what each leaves out, so that widening one
        without deciding about the other has to fail here rather than pass quietly.

        **The TypeScript lists are checked for equality** with `CONTAINERS`, nineteen containers.
        Whether two dumps of one remote count twice in a total is a decision about the corpus rather
        than a defect, and a containment check would let two answers coexist. Equality is what makes
        them one definition.
        """
        import lab
        allc = set(lab.ALL_CONTAINERS)
        self.assertEqual(len(allc), len(lab.ALL_CONTAINERS), 'no duplicates')
        self.assertEqual(len(allc), 21)
        self.assertLess(set(lab.CONTAINERS), allc)
        # Two names, and both are configs whose coverage figures have never been computed. Widening
        # the totals to them is its own step, with its own reading to check.
        self.assertEqual(sorted(allc - set(lab.CONTAINERS)),
                         ['arch8_config_880', 'arch8_config_885'])
        # The user configs are containers too, bar none: a config read off a remote is a container.
        self.assertLess(set(lab.USER_CONFIGS), allc)
        for relative, declaration in self.POPULATIONS.items():
            names = self._names(relative, declaration)
            self.assertEqual(names, sorted(lab.CONTAINERS),
                             '%s names a different corpus: missing %s, extra %s'
                             % (relative, sorted(set(lab.CONTAINERS) - set(names)),
                                sorted(set(names) - set(lab.CONTAINERS))))

    def test_the_button_map_population_is_every_user_config(self):
        """`inventory.test.ts`'s `INVENTORY` table is the user configs, and no other list.

        The button map tests in that file need every user config. Rather than write a fourth literal,
        they derive it from the `INVENTORY` table the file already carries, which is exactly the move
        that needs checking: the table is a per sample claim about variables, activities and devices,
        and nothing else says it is also the whole user config population. If somebody adds a sample
        to one and not the other, those tests' totals are computed over a different corpus than they
        claim.
        """
        import lab
        names = self._names('packages/config/test/inventory/inventory.test.ts',
                            'const INVENTORY: readonly [string, number, number, number, number][]')
        self.assertEqual(names, sorted(lab.USER_CONFIGS),
                         'missing %s, extra %s'
                         % (sorted(set(lab.USER_CONFIGS) - set(names)),
                            sorted(set(names) - set(lab.USER_CONFIGS))))
        # And the derivation is still a derivation rather than a literal that drifted back in.
        source = read_repo_file('packages/config/test/inventory/inventory.test.ts')
        self.assertIn('const USER_CONFIGS = INVENTORY.map(([name]) => name);', source,
                      'the button map tests stopped deriving their population from the table')

    #: The families of compiles in `packages/lab/src/tiers.ts`, each with its count. A test walks a family's
    #: pair on a step and its whole list in the slow tier, so these are the populations every per family
    #: claim is made over. They stand in for hand written copies in the test files, which nothing
    #: compares.
    FAMILIES = {
        'ONE_FAMILY': 19,
        'ONE_SKIN_54_FAMILY': 16,
        'ARCH14_FAMILY': 13,
        'LATER_650_FAMILY': 8,
        'ARCH14_22_FAMILY': 22,
        'H650_FAMILY': 13,
        'FILE_BASED_FAMILY': 5,
        'ARCH8_FAMILY': 8,
    }

    def _family(self, constant):
        """A family's `full` and `pair` names, read out of `packages/lab/src/tiers.ts` statically."""
        source = read_repo_file('packages/lab/src/tiers.ts')
        declaration = 'export const %s: Family = {' % constant
        self.assertIn(declaration, source, 'packages/lab no longer declares %s' % constant)
        body = source[source.index(declaration):]
        body = body[:body.index('\n};')]

        def names(field):
            part = body[body.index('%s: [' % field):]
            return re.findall(r"'([a-z0-9_]+)'", part[:part.index(']')])
        return names('full'), names('pair')

    def test_the_family_lists_are_every_family_the_module_declares(self):
        """No family is declared in the module and left out of the counts above, so none goes unchecked."""
        source = read_repo_file('packages/lab/src/tiers.ts')
        declared = re.findall(r'^export const ([A-Z0-9_]+): Family = \{', source, re.M)
        self.assertEqual(sorted(declared), sorted(self.FAMILIES))

    def test_each_family_list_holds_its_count_and_its_pair_inside_it(self):
        import lab
        for constant, count in self.FAMILIES.items():
            full, pair = self._family(constant)
            self.assertEqual(len(full), count, '%s holds %d names, not %d' % (constant, len(full), count))
            self.assertEqual(len(set(full)), len(full), '%s names a compile twice' % constant)
            self.assertEqual(len(set(pair)), 2, '%s: a pair is two different compiles' % constant)
            self.assertLessEqual(set(pair), set(full), '%s: its pair is outside its list' % constant)
            self.assertLessEqual(set(full), set(lab.IMAGES),
                                 '%s names a fixture the lab does not register' % constant)

    def test_the_family_lists_nest_and_hold_the_user_configs_of_their_models(self):
        """Which family is inside which, and the user configs of each model inside its family.

        The second half is this class's comparison one boundary further in: the corpus lists above and the
        family lists are populations of the same files, so a user config of a family's model that its list
        leaves out would make a claim about every compile of the family skip one the corpus counts.
        """
        import lab
        full = {constant: set(self._family(constant)[0]) for constant in self.FAMILIES}
        self.assertLess(full['ONE_SKIN_54_FAMILY'], full['ONE_FAMILY'])
        self.assertEqual(sorted(full['ONE_FAMILY'] - full['ONE_SKIN_54_FAMILY']),
                         ['one_config', 'one_config_unprogrammed', 'one_friend_asfound_config'],
                         'the three outside skin 54: the European pair and the Dutch one')
        self.assertLess(full['ARCH14_FAMILY'], full['ARCH14_22_FAMILY'])
        self.assertEqual(full['ARCH14_22_FAMILY'] - full['ARCH14_FAMILY'],
                         full['LATER_650_FAMILY'] | {'h650_issue36_config'})
        self.assertLess(full['H650_FAMILY'], full['ARCH14_22_FAMILY'])
        self.assertEqual(sorted(full['H650_FAMILY']),
                         sorted(n for n in full['ARCH14_22_FAMILY'] if n.startswith('h650_')))
        users = set(lab.USER_CONFIGS)
        # `one_spare_before_sync` is the container `one_config_unprogrammed` holds, read twice, so the One's
        # list names the one and not the other.
        self.assertEqual(sorted(users & full['ONE_FAMILY']),
                         ['one_config', 'one_config_unprogrammed', 'one_spare_after_sync'])
        self.assertEqual(sorted(u for u in users if u.startswith('one_')),
                         ['one_config', 'one_config_unprogrammed', 'one_spare_after_sync', 'one_spare_before_sync'])
        self.assertEqual(sorted(u for u in users if u[:5] in ('h600_', 'h650_', 'h700_')),
                         sorted(users & full['ARCH14_FAMILY']))
        self.assertEqual(sorted(u for u in users if u.startswith('arch8_')), sorted(users & full['ARCH8_FAMILY']))

    def test_no_test_file_writes_a_family_list_out_again(self):
        """The drift the module was made against: a family's whole list written out again in a test file.

        A list holding exactly a family's names is a copy, and a copy nobody compares is how one list held
        eighteen names for as long as a sample had existed. A narrower list, a family less the compiles one
        claim leaves out, is a different population and is allowed; it says why beside it.
        """
        families = {constant: frozenset(self._family(constant)[0]) for constant in self.FAMILIES}
        copies = []
        scanned = set()
        for path in sorted(glob.glob(os.path.join(ROOT, 'packages', '*', 'test', '**', '*.ts'), recursive=True)):
            relative = os.path.relpath(path, ROOT)
            scanned.add(relative)
            source = read_repo_file(relative)
            for literal in re.findall(r'\[([^\[\]]*)\]', source):
                # Every quoted string of the literal, so a list that holds a family and a path besides is a
                # different list and is not counted as a copy.
                names = frozenset(re.findall(r"'([^'\n]*)'", literal))
                copies.extend('%s: %s' % (relative, constant)
                              for constant, family in families.items() if names == family)
        self.assertEqual(scanned, git_listed_typescript_tests(self), 'the scan read every TypeScript test file')
        self.assertEqual(copies, [], 'these test files write a family\'s list out again; import it from '
                                     '@freeharmony-sdk/lab instead: %s' % '; '.join(copies))

    def test_the_control_a_family_list_written_out_again_is_found(self):
        """The scan above, fed one test file's text with a family's list written into it, finds the copy."""
        full, _ = self._family('H650_FAMILY')
        literal = 'const H650 = [%s] as const;' % ', '.join("'%s'" % n for n in reversed(full))
        names = [frozenset(re.findall(r"'([^'\n]*)'", one)) for one in re.findall(r'\[([^\[\]]*)\]', literal)]
        self.assertIn(frozenset(full), names)

    def test_the_user_config_population_is_the_same_in_both_languages(self):
        """`lab.USER_CONFIGS` and the fifteen `irframe.test.ts` asserts over.

        The four lists above are containers, which includes the safe mode ones. The user configs are
        a second population, and there are two copies of it for the same reason there are several of
        the first: the frame closure lives in TypeScript because the frame decoder does, and every
        other claim about a user config is asserted from Python. So they have to be compared, and
        this is the check that says so rather than a paragraph claiming they mirror each other.

        The TypeScript side is `CONTAINERS` minus the two calibration configs, which are synthetic
        and deliberately outside every corpus wide total. Comparing the derived list rather than the
        expression is the point: if somebody adds a name to one side only, the sets differ here.
        """
        import lab
        ts = set(self._names('packages/config/test/infrared/irframe.test.ts', 'const CONTAINERS'))
        ts -= {'calibration_one', 'calibration_h600'}
        self.assertEqual(sorted(ts), sorted(lab.USER_CONFIGS),
                         'missing %s, extra %s'
                         % (sorted(set(lab.USER_CONFIGS) - ts), sorted(ts - set(lab.USER_CONFIGS))))
        self.assertEqual(len(lab.USER_CONFIGS), 15, 'fifteen user configs')


class CodexAndClaudeCodeShareOneWorkingBrief(unittest.TestCase):
    """Codex falls back to CLAUDE.md instead of carrying a second full brief.

    Codex checks AGENTS.md before its configured fallback names. Its absence is therefore part of
    the setup rather than tidiness: recreating it would shadow CLAUDE.md and let the two agents
    receive different instructions again. The size setting matters too, because the working brief
    is larger than Codex's default project document limit.
    """

    def test_codex_uses_claude_md_and_no_agents_md_can_shadow_it(self):
        self.assertFalse(os.path.lexists(os.path.join(ROOT, 'AGENTS.md')),
                         'AGENTS.md shadows the shared CLAUDE.md brief')
        config = read_repo_file('.codex/config.toml')
        settings = [line.strip() for line in config.splitlines()
                    if line.strip() and not line.lstrip().startswith('#')]
        self.assertEqual(settings, [
            'project_doc_fallback_filenames = ["CLAUDE.md"]',
            'project_doc_max_bytes = 262144',
        ])

    def test_codex_can_read_the_whole_shared_brief(self):
        config = read_repo_file('.codex/config.toml')
        match = re.search(r'^project_doc_max_bytes\s*=\s*(\d+)\s*$', config, re.MULTILINE)
        self.assertIsNotNone(match, 'Codex project document size is not configured')
        limit = int(match.group(1))
        size = os.path.getsize(os.path.join(ROOT, 'CLAUDE.md'))
        self.assertLessEqual(size, limit,
                             'CLAUDE.md is larger than Codex is configured to read')


class TheTestOutputHookKeepsTheBandFed(unittest.TestCase):
    """A test run's output reaches the file the band above the prompt reads, or the command is refused.

    The harmony-remote mod follows a test run by reading the output file of the shell that started it,
    and a pipe or a redirect to a file blinds the bar. So `bin/test-output-hook.py` refuses the command,
    every time, and these tests hold what it refuses and what it lets through. The allowed cases
    include shapes that only look alike, a grep over a saved file and a pgrep naming the runners in a
    quoted pattern.
    """

    HOOK = os.path.join(ROOT, 'bin', 'test-output-hook.py')

    def _run(self, command):
        payload = {'tool_name': 'Bash', 'tool_input': {'command': command}}
        done = subprocess.run([sys.executable, self.HOOK, '--hook'],
                              input=json.dumps(payload), capture_output=True, text=True, cwd=ROOT)
        return done.returncode, done.stderr

    def test_a_test_run_piped_or_redirected_is_refused_naming_the_band(self):
        for command in (
            'node --test packages/config/test/a.test.ts 2>&1 | tail -8',
            'node --test x.test.ts | grep -E "pass"',
            '(NO_COLOR=1 make test > $CLAUDE_JOB_DIR/tmp/py3.txt 2>&1; echo "exit $?" >> x)',
            '(NO_COLOR=1 make ts-test > $CLAUDE_JOB_DIR/tmp/ts3.txt 2>&1; echo done)',
            'make ts-test &> out.txt',
            'python3 -m unittest tests.test_x > /dev/null',
            'pnpm test >> log.txt',
            '(make test; make ts-test) > file',
            'NO_COLOR=1 python3 -m unittest tests.project.test_reference |& tail -2',
        ):
            with self.subTest(command=command):
                code, err = self._run(command)
                self.assertEqual(code, 2, 'a hidden test run has to be refused, not reminded about')
                self.assertIn('band above the prompt', err)
                self.assertIn('run_in_background', err)

    def test_a_bare_run_and_commands_that_only_look_alike_go_through(self):
        for command in (
            'NO_COLOR=1 make test',
            'NO_COLOR=1 make test; NO_COLOR=1 make ts-test',
            'python3 -m unittest tests.test_x 2>&1',
            'node --test a.test.ts 2> err.txt',
            'make test || echo failed',
            'echo {} | python3 -m unittest tests.test_a',
            'make prose 2>&1 | tail -1',
            'make tests > x',
            'git commit -m "run make test | tail to see"',
            'grep -E "pass|fail" $CLAUDE_JOB_DIR/tmp/ts3.txt',
            'pgrep -fl "unittest discover|pnpm test|node --test" | head -3',
            "git commit -q -F - <<'EOF'\nnode --test x | tail\nEOF\ngit log -1",
        ):
            with self.subTest(command=command):
                code, _ = self._run(command)
                self.assertEqual(code, 0)

    def test_it_fails_open_on_a_payload_it_cannot_read(self):
        done = subprocess.run([sys.executable, self.HOOK, '--hook'], input='not json',
                              capture_output=True, text=True, cwd=ROOT)
        self.assertEqual(done.returncode, 0, 'a broken hook must not stop a session')

    def test_the_settings_put_it_in_front_of_the_shell(self):
        with open(os.path.join(ROOT, '.claude', 'settings.json'), encoding='utf-8') as handle:
            data = json.load(handle)
        matchers = [entry['matcher'] for entry in data['hooks']['PreToolUse']
                    if any('test-output-hook.py' in h['command'] for h in entry['hooks'])]
        self.assertEqual(matchers, ['Bash'])


if __name__ == '__main__':
    unittest.main()
