# Harmony 555: memory

Where a Harmony 555 keeps its program and its configuration is its platform's, and is stated once in
[the architecture's memory page](../../architectures/harmony-5xx/memory.md). The application and the safe
mode image read off a unit at the platform's two addresses, `0x810000` and `0x800000`, and its
configuration at `0x820000`, in the five 64 KiB blocks up to `0x870000`.[^t-harmony-555]

* **A configuration states the model**: its architecture record reads `09 09 30 0d`.[^t-harmony-555-c]

## Not checked

* The memory map beyond those reads, the EEPROM, the processor's own flash and the unit identity's
  place.[^unchecked]

[^t-harmony-555]: Measured on a unit. [The test](../../../tests/harmony_5xx/test_harmony_555.py)
[^t-harmony-555-c]: Measured in configurations. [The test](../../../tests/harmony_5xx/test_harmony_555.py)
[^unchecked]: Not checked.
