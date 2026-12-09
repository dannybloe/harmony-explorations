# `@freeharmony-sdk/base/models`

<!-- introduction -->
The table of models alone, for a page that loads one module at a time. Every name is the same as on
[the base package's main entry](base.md), where it is described.
<!-- /introduction -->

<!-- Generated from the source comments by `make api-reference-write`: change the source, not this page, apart from the introduction above. -->

* `architectureHasTouch`: documented on [`@freeharmony-sdk/base`](base.md#architecturehastouch).
* `FirmwareAgainstNewest`: documented on [`@freeharmony-sdk/base`](base.md#firmwareagainstnewest-type).
* `firmwareAgainstNewest`: documented on [`@freeharmony-sdk/base`](base.md#firmwareagainstnewest).
* `hasLongPress`: documented on [`@freeharmony-sdk/base`](base.md#haslongpress).
* `Model`: documented on [`@freeharmony-sdk/base`](base.md#model).
* `modelForSkin`: documented on [`@freeharmony-sdk/base`](base.md#modelforskin).
* `MODELS_BY_SKIN`: documented on [`@freeharmony-sdk/base`](base.md#models_by_skin).
* `MODELS_WITHOUT_A_SKIN`: documented on [`@freeharmony-sdk/base`](base.md#models_without_a_skin).
* `MotionSensor`: documented on [`@freeharmony-sdk/base`](base.md#motionsensor).
* `NEWEST_FIRMWARE_BY_SKIN`: documented on [`@freeharmony-sdk/base`](base.md#newest_firmware_by_skin).
* `OUT_OF_TRANSPORT_REACH`: documented on [`@freeharmony-sdk/base`](base.md#out_of_transport_reach).
* `Panel`: documented on [`@freeharmony-sdk/base`](base.md#panel).

### `regionalTwin`

```ts
function regionalTwin(skin: number): number | undefined
```

**The other printing of the same remote**: the skin of the model this skin's record names as its alias, where the two
records name each other and one name is the other's with Logitech's regional word, " EMEA", added. 59 for 54, the
Harmony One, and 54 for 59; 73 and 71 for the Harmony 600, 74 and 72 for the 650, 69 and 66 for the 700. Undefined for
every other skin.

* `SKINS_WITH_A_LONG_PRESS`: documented on [`@freeharmony-sdk/base`](base.md#skins_with_a_long_press).
* `SKINS_WITHOUT_A_MODEL_RECORD`: documented on [`@freeharmony-sdk/base`](base.md#skins_without_a_model_record).

## The bench models

* `BENCH_MODELS`: documented on [`@freeharmony-sdk/base`](base.md#bench_models).
* `BenchModel`: documented on [`@freeharmony-sdk/base`](base.md#benchmodel-type).
* `benchModel`: documented on [`@freeharmony-sdk/base`](base.md#benchmodel).
* `BenchModelKey`: documented on [`@freeharmony-sdk/base`](base.md#benchmodelkey).
