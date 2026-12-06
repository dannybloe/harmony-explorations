/**
 * How a build of a Harmony 300 document made now differs from the file a bench unit was given before the codec routed
 * each model's volume its own way.
 *
 * **Why the two differ.** Until Logitech's service was measured around an activity's saves, the codec sent the volume
 * and mute of every device that is neither a television nor a receiver to the account's first receiver, on both
 * models. The service routes them so on the Harmony 350 only; on the Harmony 300 it overrides them to the device on
 * the TV key, whatever receiver the account holds, and the codec follows it now, `VOLUME_ROUTING_BY_SKIN` in
 * `packages/config/src/families/harmony-300-350/keys.ts`, `reference/architectures/harmony-300-350/memory.md`. A
 * Harmony 300 bench document holding the Denon therefore builds now with those devices' volume keys bound to the LG's
 * lists, where the file the unit was given binds the Denon's. The lists themselves are in both files, so nothing else
 * moves: not the length, not a record, not a list.
 *
 * So a test that held such a document's build to the unit's file byte for byte holds it now to that file but for
 * these entries, each named by the infrared group its lists send from in either file: the receiver's in the file the
 * unit was given and the TV key's, group 0, in the build now. None of the bench runs these serve pressed
 * a volume key of such a device, so what they heard does not depend on the entries.
 */
import { bytes, taggedList } from '@freeharmony-sdk/config/internal';
import type { Container } from '@freeharmony-sdk/config/node';

/** The volume keys' tags, a press of volume up, volume down and mute, scans 49, 52 and 15. */
const VOLUME_TAGS = ['b1', 'b4', '8f'] as const;

/** The infrared groups a list sends from, every list it calls written out. */
function groupsSent(c: Container, list: number): number[] {

  const out = new Set<number>();
  const walk = (index: number, depth: number) => {
    const at = c.blobOffsetOf(c.pointerArray(7)![index]!)!;
    for (let k = 0; k < bytes.u8(c.blob, at); k += 1) {
      const operand = bytes.u16(c.blob, at + 1 + 3 * k);
      const opcode = bytes.u8(c.blob, at + 3 + 3 * k);
      if (opcode === 0x7d) out.add(operand >> 8);
      if (opcode === 0x7f && depth < 6) walk(operand, depth + 1);
    }
  };
  walk(list, 0);

  return [...out];

}

/**
 * Every key map entry two files bind otherwise, map by map, as `tag then>now`: the entry's tag in hexadecimal and the
 * infrared groups its lists send from in each file, `-` where the build now binds the tag not at all. Sorted, so a
 * test compares it with `volumeRerouted`.
 */
export function keyMapDifferences(now: Container, then: Container): string[] {

  const out: string[] = [];
  const maps = then.pointerArray(6)!;

  for (let map = 0; map < maps.length; map += 1) {
    const mine = new Map(taggedList(now, now.pointerArray(6)![map]!)!.entries.map((one) => [one.tag, one]));
    for (const entry of taggedList(then, maps[map]!)!.entries) {
      const other = mine.get(entry.tag);
      if (other !== undefined && other.operand === entry.operand && other.opcode === entry.opcode) continue;

      const sent = other === undefined ? '-' : groupsSent(now, other.operand).join(',');
      out.push(`${entry.tag.toString(16)} ${groupsSent(then, entry.operand).join(',')}>${sent}`);
    }
  }

  return out.sort();

}

/**
 * The entries `keyMapDifferences` gives where `devices` devices' volume keys moved from the receiver's group to the TV
 * key's, group 0, and `mutes` of them bind a mute, every device when not given.
 */
export function volumeRerouted(
  receiverGroup: number,
  devices: number,
  mutes = devices,
): string[] {

  const moved = (tag: string, count: number) => Array<string>(count).fill(`${tag} ${receiverGroup}>0`);

  return [
    ...moved(VOLUME_TAGS[0], devices),
    ...moved(VOLUME_TAGS[1], devices),
    ...moved(VOLUME_TAGS[2], mutes),
  ].sort();

}

/** How many bytes two blobs of one length differ in, which the rerouted entries' operands bound from above. */
export function bytesApart(now: Container, then: Container): number {

  let apart = 0;
  for (let at = 0; at < now.blob.length; at += 1) if (now.blob[at] !== then.blob[at]) apart += 1;

  return apart;

}
