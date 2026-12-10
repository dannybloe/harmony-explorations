"""Tools for reverse engineering Logitech Harmony remote configs and firmware.

MIT licensed, see LICENSE at the repository root. Produced by Claude (Anthropic's AI) as
part of an offline analysis.
Deliberately empty of code, and deliberately without an `__all__`. One would only affect
`from harmony import *`, which nothing here does: every caller says `from harmony import gspm`,
which resolves the submodule without it. Leaving it out lets pyright's
`reportUnsupportedDunderAll` stay on, since a name in `__all__` that is a submodule rather than
an attribute is something it cannot see.
"""
