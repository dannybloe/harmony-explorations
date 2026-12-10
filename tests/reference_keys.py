"""
The generated keys block of a model's keys page, read back as rows.

**Why the Python side reads Markdown at all.** The scan code of each key is the drawing's data, in
`packages/silhouettes/src/models/`, and `make remote-reference` writes it into
`reference/remotes/<model>/keys.md` between `<!-- generated:keys -->` markers, failing the TypeScript
suite when the page and the drawing differ. A Python test cannot import the drawing, so it reads that
block, which is as good as reading the data for exactly that reason. This is the one reader of the
block, so a change to its shape is made here once.

A row is `| key | kind | name from | scan code | code known from | screen zone | printed |`. A scan cell
reads `26 (0x1A)`, the code and its hexadecimal spelling, or `one of ...` or `not measured`; the cell after
it says in a few words how the code is known, `SCAN_SOURCE_NAMES` in the drawings' types.
"""
import os
import re

_HERE = os.path.dirname(os.path.abspath(__file__))
REMOTES = os.path.normpath(os.path.join(_HERE, '..', 'reference', 'remotes'))

_BLOCK = '<!-- generated:%s -->\n(.*?)<!-- /generated -->'
_ROW = re.compile(r'^\| `([A-Za-z0-9]+)` \| (\w+) \| (\w+) \| ([^|]*) \| ([^|]*) \|', re.M)
_SCAN = re.compile(r'^(\d+) \(0x[0-9A-F]{2}\)$')


def generated_keys(folder, block='keys'):
    """
    {name: (kind, name from, scan or None, how the code is known or None)} for one model folder's keys page.

    `block` names the generated block: `keys` for the folder's drawing, and `keys-<drawing>` for a drawing of
    another printing of the same model, the Harmony 300's European one being `keys-h300eu`.
    """
    with open(os.path.join(REMOTES, folder, 'keys.md'), encoding='utf-8') as handle:
        found = re.search(_BLOCK % re.escape(block), handle.read(), re.S)
    if found is None:
        raise ValueError('%s/keys.md has no generated block %s' % (folder, block))
    block = found
    keys = {}
    for name, kind, source, cell, known_from in _ROW.findall(block.group(1)):
        scan = _SCAN.match(cell.strip())
        keys[name] = (kind, source, int(scan.group(1)) if scan else None, known_from.strip() if scan else None)
    if not keys:
        raise ValueError('%s/keys.md: the generated block holds no row this reader understands' % folder)
    return keys
