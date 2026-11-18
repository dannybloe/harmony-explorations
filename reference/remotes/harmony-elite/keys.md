# Harmony Elite: keys

**The Elite's keys are not drawn yet**: its face has not been read off a unit, so no drawing exists and no key
is listed below[^unchecked].

## Every key on the drawing

<!-- generated:keys -->
No drawing of this model exists yet, so no key is listed here: the row for `harmony-elite` in `REMOTES` names none. A drawing added to `packages/silhouettes` fills this block.

Generated from `REMOTES` in `packages/silhouettes/bin/remotes.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## What the image names for its screens

**Six key names in the image are on no key of a Touch.** The image's kernel reads 33 key bits: the Touch's 27
keypad keys, then six more, which the drawing library names `HomeControl1` to `4`, `HomeControlPlus` and
`HomeControlMinus`; no key of a Touch and no screen a Touch runs names them[^t-touch-keys]. The Hops factory button
test lays them out, in 35 keys by name: the Touch's 27, these six, and Home and Favorites[^t-touch-keys]. The Hops
screens are the ones the image loads for skins 111 and 112, the Elite and the 950[^t-touch-keys]; whether those
screens use the six is not checked[^unchecked].

> This said the firmware names six keys the Touch does not have<!--superseded--> and that only the Hops screens and
> their factory button test use them<!--superseded-->, which reads more than the firmware shows: what it shows is
> that no Touch key and no Touch screen names them and that the Hops factory test lays them out. How the Touch's keys are numbered and named is [the Touch's
keys](../harmony-touch/keys.md#the-key-numbers).

A remote paired with a hub hands its presses to the hub as requests, [the remote and the
hub](../../architectures/harmony-touch/remote-and-hub.md#how-a-remote-drives-its-hub)[^t-remote-hub].

## Not checked

* Whether the Elite's face carries exactly the 35 keys of that test, and where each sits[^unchecked].
* Whether Home and Favorites are zones of a touch sensor on the Elite, as they are on the Touch[^unchecked].
* A long press per key, and which keys repeat[^unchecked].

[^t-touch-keys]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_keys.py)
[^t-remote-hub]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_remote_and_hub.py)
[^unchecked]: Not checked.
