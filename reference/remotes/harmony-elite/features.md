# Harmony Elite: features

What a Harmony Elite can be set up to do, as far as Logitech says. No configuration of this model has been read,
so its limits are Logitech's word.

## The capability fields

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 111 | no record | no record | no record | no record | no record | yes |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

`MODELS_BY_SKIN` has no record for skin 111, so every column but the last says so[^unchecked]. The last is
`SKINS_WITH_A_LONG_PRESS` in the same file, a list copied from Logitech's product records; no test holds skin 111's
place on it, so whether Logitech's record for the Elite declares a long press is not checked[^unchecked].

## What Logitech states

| | value | evidence |
|---|---|---|
| devices | up to 15 | [^t-touch-products] |
| favourite channels | up to 50 | [^t-touch-products] |
| enabled | **no**: the product table's record for skin 111 is not enabled, where the Harmony 950's, skin 112, is | [^t-touch-products] |

What a record that is not enabled means for a remote that takes its setup from its hub is not
checked[^unchecked]; for a remote that is set up on its own, it is what keeps a model out of Logitech's setup
flow, [the configuration service](../../logitech/service.md#which-remotes-the-service-serves).

## Its setup is its hub's

A remote provisioned from a hub holds the hub's setup and the hub's account, so what it can be given is what its
hub holds, [the remote and the hub](../../architectures/harmony-touch/remote-and-hub.md#taking-its-setup-from-the-hub)[^t-remote-hub].
The documents of a setup on this generation are [the platform's pages](../../architectures/harmony-touch/README.md#the-documents-a-sync-delivers-and-where-each-is-described),
read on the Touch; that a hub's documents are the same kind is the hub's own reading,
[provisioning](../../architectures/harmony-touch/hub/provisioning.md#the-configuration-the-hub-serves)[^t-hub-provisioning].

## Not checked

* Anything set up on a unit, and learning[^unchecked].
* What a remote enforces of these limits, as against Logitech's software[^unchecked].

[^t-touch-products]: Stated by Logitech, by their service. [The test](../../../tests/logitech/test_host_client.py)
[^t-remote-hub]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_remote_and_hub.py)
[^t-hub-provisioning]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^unchecked]: Not checked.
