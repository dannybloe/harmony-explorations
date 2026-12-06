/**
 * Logitech's routing in a Harmony 300 or 350 device's map, and the two facts about
 * the container the device composer copies besides, 4.1.2 and 4.1.4: each rule `families/harmony-300-350/keys.ts`
 * states, held on every Logitech file of the family the lab holds, with the count both ways.
 *
 * **Why these are rules to copy and not choices to ask about.** The track composes what Logitech's service compiles
 * and compares the two, so wherever the service chooses, its choice is copied. The service states two of them
 * itself: its mode maps of the test setup's eight devices, read from the live service into the lab's
 * `work/myharmony/responses/20261031-h350-setup_GetDeviceModeButtonMaps-all.json`, carry an override on each key a
 * device's map borrows, `TvInput` to the TV mode (the device on the TV key's short press) and `VolumeUp`,
 * `VolumeDown` and `VolumeMute` to the receiver. A person cannot make these overrides in MyHarmony's editor, which
 * offers a device's own commands once one is removed, so they are the service's defaults. The rest is what the
 * compiles hold.
 *
 * **What was found, rule by rule**, the counts in the tests below:
 *
 * * **Input** sends the TV mode device's input command on every device map, its own included, where that device
 *   has `InputNext`, `Input` or `Source`; where it has none, as the plasma on the TV key of three compiles, no map
 *   binds Input. Every compile of the family agrees, `INPUT_KEY`. "The first television" fits the same files, since
 *   on every one the TV key holds the first television; the service's override names the mode, so the mode is
 *   the rule.
 * * **Volume and mute** are a device's own on a television or a receiver and otherwise routed per model,
 *   `volumeSource` over `VOLUME_ROUTING_BY_SKIN`: on the Harmony 350 the account's first receiver's, else its first
 *   television's, and on the Harmony 300 the TV key's device's, whatever receiver the account holds. Counted over
 *   eleven compiles, the seven above, the test setup's first compile, the Harmony 300's DVD recorder compile and the
 *   Harmony 350 record's two after the Philips joined: 46 of 53 devices whole. **Where the two rules part** is a device
 *   that is neither on an account holding a receiver: on the four Harmony 350 compiles with the Denon, 18 of 18 send
 *   its volume, and on the one Harmony 300 compile with the Denon both recorders send the LG's on the TV key, 2 of 2,
 *   where the receiver rule would name the Denon. Where an account holds no receiver the two rules name the same
 *   device on every compile read. The seven that do not agree whole: the KPN's mute on the four compiles of the test
 *   setup's record, a QNAP and a Marantz that keep their own on compiles made for earlier owners, and the Harmony
 *   300's KPN, whose map binds no volume at all. The KPN's map has no mute in the test setup's compile, and the
 *   service gives it no mute override, so it is not borrowed there; that map binds so few keys because the account's
 *   mode map for it is the one the setup builder saved, mute among the hard buttons it left unassigned,
 *   `noscreenfromnothing.test.ts`, and the same catalogue KPN on an account where nothing saved its map borrows the
 *   receiver's mute, as `volumeSource` says.
 *   **What the service says about it**: the overrides are the product's per model and set when a device is added.
 *   On the Harmony 300 record the recorders' volume keys are overridden to the TV key's mode naming no device, and
 *   saving its activity again, saving a second activity naming the Denon as its volume device and removing that
 *   activity changed none of them, the lab's `work/setups/h300-volume-writes/`; on the Harmony 350 record every
 *   device that is not a television names the Denon though its one activity now names no volume device, the lab's
 *   `work/setups/h350-volume-reads/`. This said the account's first receiver on every model<!--superseded--> until
 *   those reads, a rule the Harmony 300's DVD recorder compile alone breaks, which is why it held on every compile
 *   it was first stated over.
 * * **The fifth favourite key** holds a television's Home, else Internet: 4 of 5 televisions with either, on the
 *   Harmony 350; the Philips of the bench 350's first configuration binds nothing there. No other type binds it.
 * * **Teletext** is stored with a send list nothing calls, for 11 of 11 devices with the command on the Harmony 350
 *   compiles; the service's maps put it on a `Teletext` key the Harmony 350 does not have. The European Harmony 300
 *   has that key, scan 11, and binds the device's own Teletext there, 3 of 3 devices with one, `SKIN_HARD_KEYS`.
 * * **Scan 16**, the 350's DVR key and the 300's List, binds a device's own DVR, 4 of 4 devices with one, or its List
 *   where it has no DVR, 2 of 3; another owner's LG television binds nothing there, `NO_SCREEN_HARD_KEYS`.
 * * **The ten digit copies** are stored for some device types and not others, 25 of 25 devices of the six
 *   current compiles agreeing, `DIGIT_COPIES_BY_TYPE`; the Harmony 300's first configuration, from a 2011 generation
 *   of the compiler, is left out of the per type counts, as its one block records are of another shape.
 * * **Two silent writes per device**, `07 FFFF` and a write of its power variable, one of 0 and one of 1, which
 *   nothing calls: 27 of 27 devices over the seven files, and no other list opens with the flag, `POWER_RESETS`.
 *   Found by taking a device out of Logitech's compile and composing it back, 4.1.3, `noscreenremove.test.ts`:
 *   the two were the only lists of Logitech's the composer did not make.
 * * **The start up select**, entry 1's list ending in a select of the TV mode device's map: 7 of 7, 4.1.2.
 * * **The metadata archive**, 4.1.4: `Index` the position and `DeviceId` strictly ascending, 7 of 7, and the list
 *   alphabetical on the two Harmony 300 files only, which corrects `reference/architectures/harmony-300-350/memory.md`.
 *   Nothing is known to read either number: the 1.4 firmware's section seeker never asks for raw slot 13 and the
 *   image holds no ZIP signature or field name, and MyHarmony and Harmony Desktop never read a configuration back
 *   from this family, the lab's `work/setups/h350-test/metadata-reading.md`.
 *
 * **Which device is which** on the other owners' and the bench's earlier compiles is not stated by the files: each
 * was identified by finding the catalogue codeset whose command names are the metadata archive's for it, which the
 * test checks again, `IDENTIFIED`; the type then comes from the catalogue. Two identifications are near rather than
 * exact, by the count of names that differ, and both are of a type every candidate shares.
 *
 * **Sources checked first**: MyHarmony's decompiled volume screen, `VolumeSetupUserControlModel`, which reads the
 * service's maps and offers a volume device per mode but holds no default; the service's mode maps above; the
 * reference's `harmony-300-350/memory.md` and the 350's `keys.md`; the lab's `chapter4-reading.md`.
 * **Which architectures**: arch 16 alone, the Harmony 350 and, where stated, the Harmony 300.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { IR_ARCHIVE_SAMPLE, LAB, load, needing, skipUnless, skipWithoutIrArchiveSample, skipWithoutLab } from '@freeharmony-sdk/lab';

import {
  catalogueDevice,
  catalogueCommands,
  type Container,
  devices,
  irGroups,
  metadataArchive,
  parse,
  archiveAt,
} from '../../../src/node.ts';
import {
  type AccountDevice,
  catalogueDevicePlan,
  composeIrGroup,
  DIGIT_COPIES_BY_TYPE,
  volumeSource,
} from '../../../src/build.ts';
import { bytes, stateVariables, taggedList } from '../../../src/internal.ts';
import {
  DEVICE_KEYS,
  FAVOURITE_FIVE,
  INPUT_KEY,
  NO_SCREEN_HARD_KEYS,
  POWER_RESETS,
  SKIN_HARD_KEYS,
  START_UP_SELECT_ENTRY,
  VOLUME_SCANS,
} from '../../../src/families/harmony-300-350/keys.ts';
import { SILENT_WRITE } from '../../../src/container/actions.ts';
import { withoutStartUpSelect, withStartUpSelect } from '../../../src/families/harmony-300-350/devices.ts';
import { IDENTIFIED, onceWithoutLeadIn, recordKey } from './noscreenparts.ts';

const needs = needing(skipWithoutLab(), skipWithoutIrArchiveSample());

/**
 * One deflated or stored entry of a ZIP by name, through its central directory: the other owner's Harmony 350
 * configuration arrived as the archive Logitech's client keeps, and the codec reads no ZIP of that kind, so this
 * test reads its one entry itself rather than reach into another package.
 */
function zipEntry(bytes: Uint8Array, wanted: string): Uint8Array {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  assert.ok(end >= 0, 'a ZIP end record');
  let at = view.getUint32(end + 16, true);
  for (let k = 0; k < view.getUint16(end + 10, true); k += 1) {
    const nameLength = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
    if (name === wanted) {
      const local = view.getUint32(at + 42, true);
      const dataAt = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = bytes.subarray(dataAt, dataAt + view.getUint32(at + 20, true));
      return view.getUint16(at + 10, true) === 0 ? data.slice() : new Uint8Array(inflateRawSync(data));
    }
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  throw new Error(`no ${wanted} in the ZIP`);
}

/** Every Logitech file of the family the lab holds, by a short name. */
function compiles(): Record<string, Container> {
  const lab = (path: string) => {
    const full = join(LAB!, path);
    assert.ok(existsSync(full), path);
    return new Uint8Array(readFileSync(full));
  };
  const named = (name: string) => {
    const one = load(name);
    assert.ok(one !== undefined, name);
    return one;
  };
  const issue37 = zipEntry(named('h350_issue37_config'), 'Result.EzHex');
  return {
    setup: parse(lab('work/setups/h350-test/compile-Result.EzHex')),
    issue37: parse(issue37),
    programmed: parse(named('h350_programmed_config')),
    three: parse(named('h350_three_devices_config')),
    factory: parse(named('h350_config')),
    h300programmed: parse(named('h300_programmed_config')),
    h300: parse(named('h300_config')),
  };
}


interface Device {
  readonly name: string;
  readonly label: string;
  readonly group: number | undefined;
  readonly type: number | undefined;
  readonly commands: readonly string[];
}

/**
 * A file's devices in the archive's order, the account's: name, group, catalogue type, command names. Identified by
 * the file's own entry of `IDENTIFIED`, or another's where the file holds the same devices, `ids`.
 */
function accountOf(file: string, c: Container, ids = file): Device[] {
  const groups = new Map(devices(c).filter((one) => one.name !== undefined).map((one) => [one.name!, one.group]));
  return metadataArchive(c)!.devices.map((one) => {
    const label = one.name.replaceAll(' ', '_');
    const found = IDENTIFIED[ids]![one.name];
    const type = found === undefined ? undefined : catalogueDevice(IR_ARCHIVE_SAMPLE!, found[0], found[1]).deviceType;
    return { name: one.name, label, group: groups.get(label), type, commands: one.commands.map((command) => command.name) };
  });
}

/** The infrared groups a map's binding of `tag` sends from, every list it calls written out; empty if unbound. */
function groupsSent(c: Container, map: number, tag: number): number[] {
  const entry = taggedList(c, c.pointerArray(6)![map]!)!.entries.find((one) => one.tag === tag);
  if (entry === undefined) return [];
  const out = new Set<number>();
  const walk = (list: number, depth: number) => {
    const at = c.blobOffsetOf(c.pointerArray(7)![list]!)!;
    for (let k = 0; k < bytes.u8(c.blob, at); k += 1) {
      const operand = bytes.u16(c.blob, at + 1 + 3 * k);
      const opcode = bytes.u8(c.blob, at + 3 + 3 * k);
      if (opcode === 0x7d) out.add(operand >> 8);
      if (opcode === 0x7f && depth < 6) walk(operand, depth + 1);
    }
  };
  walk(entry.operand, 0);
  return [...out];
}

const PRESS = 0x80;

/**
 * The map a device's key selects: a short press device by its key's release on the Harmony 350 and its press on
 * the Harmony 300, which selects on the press, a long press device by the held event; the select is the list's
 * `1F FFnn`. `mapOfGroup` in `devices.ts` reads the Harmony 350's alone, which is all its composer is held on.
 */
function mapOf(c: Container, group: number): number {
  const key = DEVICE_KEYS[group % DEVICE_KEYS.length]!;
  const events = group < DEVICE_KEYS.length ? [0x40, 0x80] : [0xc0];
  for (const event of events) {
    const entry = taggedList(c, c.pointerArray(6)![0]!)!.entries.find((one) => one.tag === (event | key.scan));
    if (entry === undefined) continue;
    const at = c.blobOffsetOf(c.pointerArray(7)![entry.operand]!)!;
    for (let k = 0; k < bytes.u8(c.blob, at); k += 1) {
      const operand = bytes.u16(c.blob, at + 1 + 3 * k);
      if (bytes.u8(c.blob, at + 3 + 3 * k) === 0x1f && operand >> 8 === 0xff) return operand & 0xff;
    }
  }
  throw new Error(`group ${group} selects no map`);
}

test('every device of the family\'s compiles is the catalogue entry its command names identify, to the count of names that differ',
  needs, () => {
    const differing: Record<string, number> = {};
    for (const [file, c] of Object.entries(compiles())) {
      for (const one of metadataArchive(c)!.devices) {
        const found = IDENTIFIED[file]![one.name];
        if (found === undefined) continue;
        const entry = catalogueDevice(IR_ARCHIVE_SAMPLE!, found[0], found[1]);
        const theirs = new Set(catalogueCommands(IR_ARCHIVE_SAMPLE!, entry.codeset!).map((command) => command.name));
        const ours = new Set(one.commands.map((command) => command.name));
        differing[`${file} ${one.name}`] = [...theirs].filter((name) => !ours.has(name)).length + [...ours].filter((name) => !theirs.has(name)).length;
        assert.equal(differing[`${file} ${one.name}`], found[2], `${file} ${one.name}`);
      }
    }
    assert.equal(Object.keys(differing).length, 25);
  });

test('the service\'s mode maps of the test setup route Input to the TV mode and volume to the receiver on exactly the devices volumeSource names',
  needing(skipWithoutLab()), () => {
    const path = join(LAB!, 'work/myharmony/responses/20261031-h350-setup_GetDeviceModeButtonMaps-all.json');
    assert.ok(existsSync(path));
    type Button = { ButtonKey: string; ButtonAssignment: null | { OverriddenButtonMapType: number; OverriddenDeviceId: null | { Value: number } } };
    const reply = JSON.parse(readFileSync(path, 'utf8')) as {
      GetDeviceModeButtonMapsResult: { Key: { Value: number }; Value: { ButtonMapType: number; Buttons: Button[] } }[];
    };
    // The account's ids, in the setup's order, which the archive's `DeviceId` is, 8 of 8.
    const setup = JSON.parse(readFileSync(new URL('../../../../remote/setups/h350-test.json', import.meta.url), 'utf8')) as { devices: { name: string }[] };
    const ids = [83962903, 83962904, 83962905, 83962906, 83962907, 83962908, 83962909, 83962910];
    const nameOf = new Map(ids.map((id, k) => [id, setup.devices[k]!.name]));
    // Each device's type the catalogue's, and the LG on the TV key's short press, as the compile has it.
    const types: AccountDevice[] = setup.devices.map((one) => ({
      name: one.name,
      deviceType: catalogueDevice(IR_ARCHIVE_SAMPLE!, ...IDENTIFIED['setup']![one.name]!.slice(0, 2) as [string, string]).deviceType,
      tvKey: one.name === 'LG TV',
    }));
    const overrides: Record<string, string> = {};
    for (const one of reply.GetDeviceModeButtonMapsResult) {
      const name = nameOf.get(one.Key.Value)!;
      const of = (key: string) => {
        const assignment = one.Value.Buttons.find((button) => button.ButtonKey === key)?.ButtonAssignment;
        if (assignment === undefined || assignment === null) return '-';
        if (assignment.OverriddenButtonMapType === 0) return 'own';
        return `mode ${assignment.OverriddenButtonMapType}${assignment.OverriddenDeviceId === null ? '' : ` ${nameOf.get(assignment.OverriddenDeviceId.Value)}`}`;
      };
      overrides[name] = `${one.Value.ButtonMapType}: input ${of('TvInput')}, up ${of('VolumeUp')}, down ${of('VolumeDown')}, mute ${of('VolumeMute')}`;
      // What volumeSource says for the Harmony 350, skin 104: the device's own, or the receiver, which the service
      // names by device.
      const source = volumeSource(
        types.find((device) => device.name === name)!,
        types,
        104,
      );
      const up = of('VolumeUp');
      assert.ok(source === name ? up === 'own' || up === `mode 1 ${name}` : up === `mode 1 ${source}`, name);
    }
    // The map type is the device key, 1 the TV key; the LG is the TV mode's device, so its Input is its own.
    assert.deepEqual(overrides, {
      'LG TV': '1: input own, up own, down own, mute own',
      Plasma: '2: input mode 1, up own, down own, mute own',
      Denon: '4: input mode 1, up mode 1 Denon, down mode 1 Denon, mute mode 1 Denon',
      KPN: '3: input mode 1, up mode 1 Denon, down mode 1 Denon, mute -',
      Kodi: '2: input mode 1, up mode 1 Denon, down mode 1 Denon, mute mode 1 Denon',
      Switch: '4: input mode 1, up mode 1 Denon, down mode 1 Denon, mute mode 1 Denon',
      'Sony HT': '3: input mode 1, up mode 1 Denon, down mode 1 Denon, mute mode 1 Denon',
      Knoll: '1: input mode 1, up mode 1 Denon, down mode 1 Denon, mute mode 1 Denon',
    });
  });

test('on every compile of the family Input sends the TV mode device\'s input command on every device map, or on none where it has none',
  needs, () => {
    const seen: Record<string, string> = {};
    for (const [file, c] of Object.entries(compiles())) {
      const account = accountOf(file, c);
      const tv = account.find((one) => one.group === 0)!;
      const command = INPUT_KEY.prefer.find((name) => tv.commands.includes(name));
      const maps = account.filter((one) => one.group !== undefined).map((one) => mapOf(c, one.group!));
      const binding = maps.map((map) => groupsSent(c, map, PRESS | INPUT_KEY.scan).join(','));
      // Every map's Input sends the group 0 device, or no map binds Input.
      const bound = binding.filter((one) => one === '0').length;
      assert.equal(bound + binding.filter((one) => one === '').length, maps.length, file);
      seen[file] = `${command ?? 'none'} ${bound}/${maps.length}`;
      assert.equal(bound, command === undefined ? 0 : maps.length, file);
    }
    assert.deepEqual(seen, {
      setup: 'InputNext 8/8', issue37: 'Input 5/5', programmed: 'none 0/3', three: 'none 0/2', factory: 'Source 3/3',
      h300programmed: 'none 0/4', h300: 'InputNext 2/2',
    });
  });

/**
 * Every Logitech compile of the family the lab holds whose devices are identified, for the volume routing, with the
 * `IDENTIFIED` entry each is read by: the seven above but the Harmony 300's first configuration, whose two devices are
 * in no catalogue sample here, so no type; the test setup's first compile, without its favourites; the Harmony 300
 * record's compile once its DVD recorder joined; and the Harmony 350 record's two once the Philips joined. That first
 * configuration agrees all the same: its set top box sends the volume of the television on the TV key, the only
 * other device, which both rules name.
 */
function volumeCompiles(): [string, Container, string][] {

  const all = compiles();
  const named = (name: string) => {
    const one = load(name);
    assert.ok(one !== undefined, name);
    return parse(one);
  };
  const first = join(LAB!, 'work/setups/h350-test/first-compile/compile-Result.EzHex');
  assert.ok(existsSync(first), first);

  return [
    ...Object.entries(all).filter(([file]) => file !== 'h300').map(([file, c]): [string, Container, string] => [file, c, file]),
    ['setup first', parse(new Uint8Array(readFileSync(first))), 'setup'],
    ['dvdr', named('h300_dvdr_config'), 'dvdr'],
    ['stepped', named('h350_stepped_config'), 'stepped'],
    ['held input', named('h350_held_input_config'), 'stepped'],
  ];

}

test('volume and mute go where volumeSource says, each model by its own routing, on 46 of the 53 devices of ten compiles of the family, and where the receiver and the TV key part, 18 of 18 Harmony 350 devices send the receiver\'s and 2 of 2 Harmony 300 devices the TV key\'s',
  needing(skipWithoutLab(), skipWithoutIrArchiveSample(), skipUnless('h300_dvdr_config', 'h350_stepped_config', 'h350_held_input_config')), () => {

    const verdicts: Record<string, string> = {};
    const counts: Record<string, string> = {};
    const parting: Record<string, string> = {};

    for (const [file, c, ids] of volumeCompiles()) {

      // The model by the compile's own skin, which is what the routing is asked by.
      const skin = (c.versionWord ?? 0) & 0xff;
      const account = accountOf(file, c, ids);
      const typed: AccountDevice[] = account
        .filter((one) => one.type !== undefined)
        .map((one) => ({ name: one.name, deviceType: one.type!, tvKey: one.group === 0 }));
      const receiver = typed.some((one) => one.deviceType === 5);
      let agree = 0;
      let total = 0;

      for (const one of account) {
        if (one.group === undefined || one.type === undefined) continue;

        const map = mapOf(c, one.group);
        const source = volumeSource(typed.find((device) => device.name === one.name)!, typed, skin);
        const sourceGroup = account.find((device) => device.name === source)!.group;
        const sent = VOLUME_SCANS.map((scan) => groupsSent(c, map, PRESS | scan).join(','));
        const verdict = sent.every((groups) => groups === String(sourceGroup)) ? 'yes' : `no ${sent.join(' ')}`;
        verdicts[`${file} ${one.name}`] = verdict;
        total += 1;
        if (verdict === 'yes') agree += 1;

        // Where the two rules name different devices: a device that is neither on an account with a receiver. What
        // its volume up sends there, by whose group it is.
        if (receiver && one.type !== 1 && one.type !== 5) {
          const up = groupsSent(c, map, PRESS | VOLUME_SCANS[0]!);
          const whose = account.find((device) => up.length === 1 && device.group === up[0]);
          parting[`${file} ${one.name}`] = `${skin} ${whose?.type === 5 ? 'receiver' : whose?.group === 0 ? 'TV key' : 'other'}`;
        }
      }

      counts[file] = `${skin} ${agree}/${total}`;

    }

    // Per compile, its skin and how many of its devices send volume and mute where volumeSource says, all three keys.
    assert.deepEqual(counts, {
      setup: '104 7/8', issue37: '104 4/5', programmed: '104 3/3', three: '104 2/2', factory: '104 2/3',
      h300programmed: '79 3/4', 'setup first': '104 7/8', dvdr: '79 4/4', stepped: '104 7/8', 'held input': '104 7/8',
    });

    // The seven that do not agree whole: the KPN's mute unbound on the test setup's record, four compiles; the QNAP
    // and the Marantz keeping their own; and the Harmony 300's KPN binding no volume at all, for a reason not read.
    assert.deepEqual(Object.fromEntries(Object.entries(verdicts).filter(([, verdict]) => verdict !== 'yes')), {
      'setup KPN': 'no 2 2 ',
      'issue37 Qnap Media Player': 'no 5 5 5',
      'factory Radio': 'no 3 3 3',
      'h300programmed KPN': 'no   ',
      'setup first KPN': 'no 2 2 ',
      'stepped KPN': 'no 2 2 ',
      'held input KPN': 'no 2 2 ',
    });

    // Where the rules part, each model takes its own: the Harmony 350's to the receiver, the Harmony 300's to the TV key.
    const tally = Object.values(parting).reduce<Record<string, number>>((into, one) => {
      into[one] = (into[one] ?? 0) + 1;
      return into;
    }, {});
    assert.deepEqual(tally, { '104 receiver': 18, '79 TV key': 2 });

  });

/** What the service's mode maps say each device's volume up, volume down and mute send: `own`, a device's name, or `-` unbound. */
function serviceVolume(folder: string): { account: AccountDevice[]; routed: Record<string, string> } {

  const read = (name: string) => {
    const path = join(LAB!, folder, name);
    assert.ok(existsSync(path), path);
    return JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, '')) as Record<string, unknown>;
  };
  type Assignment = null | { OverriddenButtonMapType: number; OverriddenDeviceId: null | { Value: number } };
  const listed = read('0001-GetDevicesInAccount.bin')['GetDevicesInAccountResult'] as {
    Id: { Value: number };
    Name: string;
    DeviceType: number;
  }[];
  const modes = read('0005-GetUserModeMappings.bin')['GetUserModeMappingsResult'] as {
    Mode: number;
    ShortPressActionDeviceId: null | { Value: number };
  }[];
  const maps = read('0004-GetDeviceModeButtonMaps.bin')['GetDeviceModeButtonMapsResult'] as {
    Key: { Value: number };
    Value: { Buttons: { ButtonKey: string; ButtonAssignment: Assignment }[] };
  }[];

  const nameOf = new Map(listed.map((one) => [one.Id.Value, one.Name]));
  // Mode 1 is the TV key; the device on its short press is the one an override to mode 1 naming no device sends.
  const tvKey = modes.find((one) => one.Mode === 1)?.ShortPressActionDeviceId?.Value;
  const account = listed.map((one) => ({ name: one.Name, deviceType: one.DeviceType, tvKey: one.Id.Value === tvKey }));

  const routed: Record<string, string> = {};
  for (const map of maps) {
    const name = nameOf.get(map.Key.Value)!;
    const of = (key: string) => {
      const assignment = map.Value.Buttons.find((button) => button.ButtonKey === key)?.ButtonAssignment;
      if (assignment === undefined || assignment === null) return '-';
      if (assignment.OverriddenButtonMapType === 0) return 'own';
      const to = assignment.OverriddenDeviceId === null ? nameOf.get(tvKey!)! : nameOf.get(assignment.OverriddenDeviceId.Value)!;
      return to === name ? 'own' : to;
    };
    routed[name] = ['VolumeUp', 'VolumeDown', 'VolumeMute'].map(of).join(', ');
  }

  return { account, routed };

}

/**
 * **Measured on Logitech's service around three writes**, the Harmony 300 record holding the LG on the TV key, the
 * Denon, the KPN video recorder and the Panasonic DVD recorder: read before, after its Watch TV was saved again
 * unchanged, after a Watch DVD naming the Denon as its volume device was saved, and after that was removed, the lab's
 * `work/setups/h300-volume-writes/`, whose `README.md` holds the steps and whose `replies/` the writes' answers. Beside
 * it the Harmony 350 record's read, `work/setups/h350-volume-reads/20261128/`, its one Watch TV naming no volume
 * device. Each map's overrides against `volumeSource` for the record's model, the types the service's own device list
 * states.
 */
test('the service\'s mode maps send the Harmony 300 record\'s recorders\' volume to the TV key whatever its activities, and the Harmony 350 record\'s to the receiver, as volumeSource says for each model',
  needing(skipWithoutLab()), () => {

    const h300 = ['0-before', '1-after-resave', '2-after-denon-volume', '3-after-remove']
      .map((step) => serviceVolume(`work/setups/h300-volume-writes/${step}`));
    const h350 = serviceVolume('work/setups/h350-volume-reads/20261128');

    // The four reads of the Harmony 300 record agree, so none of the three writes moved an override.
    for (const one of h300) assert.deepEqual(one.routed, h300[0]!.routed);
    assert.deepEqual(h300[0]!.routed, {
      'LG TV': 'own, own, own',
      'Denon AV Receiver': 'own, own, own',
      'KPN DVR': 'LG TV, LG TV, LG TV',
      'Panasonic DVDR': 'LG TV, LG TV, LG TV',
    });
    assert.deepEqual(h350.routed, {
      'LG TV': 'own, own, own',
      Plasma: 'own, own, own',
      Denon: 'own, own, own',
      KPN: 'Denon, Denon, -',
      Kodi: 'Denon, Denon, Denon',
      Switch: 'Denon, Denon, Denon',
      'Sony HT': 'Denon, Denon, Denon',
      'Philips TV': 'own, own, own',
    });

    // Every bound key sends where volumeSource says, the Harmony 300 record's by skin 79 and the 350's by skin 104.
    let held = 0;
    for (const [read, skin] of [[h300[0]!, 79], [h350, 104]] as const) {
      for (const device of read.account) {
        const source = volumeSource(device, read.account, skin);
        const expected = source === device.name ? 'own' : source;
        for (const key of read.routed[device.name]!.split(', ').filter((one) => one !== '-')) {
          assert.equal(key, expected, `${device.name} skin ${skin}`);
          held += 1;
        }
      }
    }
    assert.equal(held, 4 * 3 + 8 * 3 - 1);

  });

test('a television\'s fifth favourite key holds its Home, else its Internet, on 4 of the 5 Harmony 350 televisions with either, and no other device binds it',
  needs, () => {
    const seen: Record<string, string> = {};
    for (const [file, c] of Object.entries(compiles())) {
      // A skin whose keypad has no such key states no scan, the Harmony 300's, whose televisions store the command
      // uncalled instead, `noscreenstored.test.ts`.
      const five = FAVOURITE_FIVE[(c.versionWord ?? 0) & 0xff];
      if (five?.scan === undefined) continue;
      const scan = five.scan;
      const numberSent = new Set<number>();
      for (const one of accountOf(file, c)) {
        if (one.group === undefined) continue;
        const map = mapOf(c, one.group);
        const entries = taggedList(c, c.pointerArray(6)![map]!)!.entries;
        const entry = entries.find((e) => e.tag === (PRESS | scan));
        // The favourites' device's map binds the first favourite key, scan 8, as well; on any other map the key holds
        // the device's own command.
        const channels = entries.some((e) => e.tag === (PRESS | 8));
        const expected = one.type === 1 ? five.prefer.find((name) => one.commands.includes(name)) : undefined;
        const state = entry === undefined ? 'none' : channels ? 'channel' : groupsSent(c, map, PRESS | scan).join(',') === String(one.group) ? 'own' : 'other';
        if (state === 'channel') numberSent.add(one.group);
        seen[`${file} ${one.name}`] = `${expected ?? '-'} ${state}`;
      }
      assert.ok(numberSent.size <= 1);
    }
    assert.deepEqual(seen, {
      'setup LG TV': 'Home own', 'setup Plasma': 'Internet own', 'setup Denon': '- none', 'setup KPN': '- channel',
      'setup Kodi': '- none', 'setup Switch': '- none', 'setup Sony HT': '- none', 'setup Knoll': '- none',
      'issue37 LG TV': 'Home channel', 'issue37 Humax DVR': '- none', 'issue37 LG DVD': '- none',
      'issue37 Qnap Media Player': '- none', 'issue37 Thomson SAT': '- none',
      'programmed PS': '- none', 'programmed KPN': '- channel', 'programmed TV': 'Internet own',
      'three KPN': '- channel', 'three TV': 'Internet own',
      'factory TV': 'Home none', 'factory Radio': '- none', 'factory Delta': '- none',
    });
  });

/**
 * How many one block copies of a device's ten digits a compile stores in the device's infrared group. A digit's one
 * block copy is a record of one block opening on a mark with no held block that sends the catalogue digit's code, the
 * digits composed from the catalogue entry the device is identified as. A record a digit key sends opens on a silence
 * or has a held block, so it is not counted.
 */
function digitCopiesOf(file: string, c: Container, one: Device): number {

  const found = IDENTIFIED[file]![one.name]!;
  const plan = catalogueDevicePlan(c, archiveAt(IR_ARCHIVE_SAMPLE!), { manufacturer: found[0], model: found[1], label: 'X', full: true });
  const digits = Array.from({ length: 10 }, (_, d) => String(d)).filter((d) => plan.wanted.includes(d));
  const scratch = digits.length === 0 ? undefined : parse(composeIrGroup(c, digits.map((d) => plan.device.commands[plan.wanted.indexOf(d)]!)).bytes);
  const codes = new Set(scratch === undefined ? [] : irGroups(scratch)!.at(-1)!.addresses.map((address) => onceWithoutLeadIn(scratch, address).code));

  return irGroups(c)![one.group!]!.addresses
    .map((address) => onceWithoutLeadIn(c, address))
    .filter((shape) => !shape.held && shape.opening === 0 && codes.has(shape.code))
    .length;

}

test('on every compile of the family, ten one block digit copies are stored for a device exactly where its catalogue type says, DIGIT_COPIES_BY_TYPE',
  needs, () => {
    const byType: Record<number, string[]> = {};
    const counts: Record<string, number> = {};
    for (const [file, c] of Object.entries(compiles())) {
      if (file === 'h300') continue;
      for (const one of accountOf(file, c)) {
        if (one.group === undefined || one.type === undefined) continue;
        const count = digitCopiesOf(file, c, one);
        counts[`${file} ${one.name}`] = count;
        assert.equal(count === 10, DIGIT_COPIES_BY_TYPE.get(one.type), `${file} ${one.name} ${one.type} ${count}`);
        (byType[one.type] ??= []).push(`${file} ${one.name}`);
      }
    }
    // Every device is 10 or 0, nothing between, and the types are covered by this many devices each.
    assert.deepEqual(Object.entries(counts).filter(([, count]) => count !== 0 && count !== 10), []);
    assert.deepEqual(Object.fromEntries(Object.entries(byType).map(([type, names]) => [type, names.length])),
      { 1: 7, 2: 1, 4: 2, 5: 1, 7: 1, 16: 1, 18: 6, 21: 1, 22: 1, 23: 1, 30: 1, 35: 2 });
  });

/**
 * **Type 34, a DVD recorder, read off the one compile that holds one**: Logitech's service compiled the Harmony 300's
 * test record once the catalogue's Panasonic DMR-E100H, which the service's own device list names a `DVDRecorder` of
 * type 34, joined its LG television, KPN video recorder and Denon receiver. Counted as the compiles above are counted,
 * and kept apart from them so that the other rules of this file stay stated over the compiles they were read on.
 */
test('the DVD recorder of a Harmony 300 compile stores ten one block digit copies, so type 34 is a type Logitech stores them for',
  needs, () => {
    const file = 'dvdr';
    const data = load('h300_dvdr_config');
    assert.ok(data !== undefined, 'h300_dvdr_config');

    const c = parse(data);
    const counts: Record<string, string> = {};

    for (const one of accountOf(file, c)) {
      const count = digitCopiesOf(file, c, one);
      counts[one.name] = `${one.type} ${count}`;
      assert.equal(count === 10, DIGIT_COPIES_BY_TYPE.get(one.type!), `${one.name} ${one.type} ${count}`);
    }

    assert.deepEqual(counts, {
      'LG TV': '1 10',
      'Denon AV Receiver': '5 0',
      'KPN DVR': '18 10',
      'Panasonic DVDR': '34 10',
    });
  });

test('Teletext is stored with a send list nothing calls for every device with the command on a Harmony 350 compile, and bound to a key on the Harmony 300',
  needs, () => {
    const seen: Record<string, string> = {};
    for (const [file, c] of Object.entries(compiles())) {
      if (file === 'h300') continue;
      const lists = c.pointerArray(7)!;
      const called = new Set<number>();
      for (let k = 0; k + 2 < c.blob.length; k += 1) if (c.blob[k + 2] === 0x7f) called.add(bytes.u16(c.blob, k));
      for (const one of accountOf(file, c)) {
        if (one.group === undefined || !one.commands.includes('Teletext')) continue;
        // Records of the group whose every send list is uncalled and that are not a one block copy: what is stored
        // and bound to no key.
        const idle = irGroups(c)![one.group]!.addresses.filter((address, record) => {
          const shape = onceWithoutLeadIn(c, address);
          if (!shape.held && shape.opening === 0) return false;
          const senders = lists.flatMap((list, index) => {
            const at = c.blobOffsetOf(list)!;
            return bytes.u8(c.blob, at) === 3 && bytes.u16(c.blob, at + 4) === ((one.group! << 8) | record) ? [index] : [];
          });
          return senders.length > 0 && senders.every((index) => !called.has(index));
        });
        // The catalogue's Teletext as the composer builds it, looked for among them by what it sends.
        const found = IDENTIFIED[file]![one.name];
        let teletext = '?';
        if (found !== undefined) {
          const plan = catalogueDevicePlan(c, archiveAt(IR_ARCHIVE_SAMPLE!), { manufacturer: found[0], model: found[1], label: 'X', full: true });
          const scratch = parse(composeIrGroup(c, [plan.device.commands[plan.wanted.indexOf('Teletext')]!]).bytes);
          const key = recordKey(scratch, irGroups(scratch)!.at(-1)!.addresses[0]!);
          teletext = idle.some((address) => recordKey(c, address) === key) ? 'idle' : 'not idle';
        }
        seen[`${file} ${one.name}`] = `${idle.length} ${teletext}`;
      }
    }
    // On the Harmony 350 the Teletext is idle on all eleven devices with one, the only idle record but on two
    // televisions; on the Harmony 300, which has the key, the plasma binds it, and the KPN's map does not.
    assert.deepEqual(seen, {
      'setup Plasma': '1 idle', 'setup KPN': '1 idle',
      'issue37 LG TV': '3 idle', 'issue37 Humax DVR': '1 idle', 'issue37 Qnap Media Player': '1 idle',
      'programmed KPN': '1 idle', 'programmed TV': '1 idle', 'three KPN': '1 idle', 'three TV': '1 idle',
      'factory TV': '2 idle', 'factory Delta': '1 idle',
      'h300programmed KPN': '0 not idle', 'h300programmed Panasonic TV': '1 not idle',
    });
  });

test('the European Harmony 300\'s Teletext key binds the device\'s own Teletext on 3 of 3 devices with one, and scan 16 its DVR on 4 of 4 and else its List on 2 of 3',
  needs, () => {
    const seen: Record<string, string> = {};
    for (const [file, c] of Object.entries(compiles())) {
      const skin = (c.versionWord ?? 0) & 0xff;
      const keys = [
        ...(SKIN_HARD_KEYS[skin] ?? []),
        NO_SCREEN_HARD_KEYS.find((one) => one.scan === 16)!,
      ];
      for (const one of accountOf(file, c)) {
        if (one.group === undefined) continue;
        const map = mapOf(c, one.group);
        for (const key of keys) {
          const has = key.prefer.find((name) => one.commands.includes(name));
          const sent = groupsSent(c, map, PRESS | key.scan).join(',');
          const state = sent === '' ? 'none' : sent === String(one.group) ? 'own' : `group ${sent}`;
          // Every device with one of the commands, and every binding of the key: a device with neither and the key
          // unbound agrees and is not listed.
          if (has === undefined && state === 'none') continue;
          seen[`${file} ${one.name} ${key.scan}`] = `${has ?? '-'} ${state}`;
        }
      }
    }
    // Scan 11 is asked of the European Harmony 300 alone, skin 79, where it is the Teletext key; on the Harmony 350 it
    // is a favourite key. All three devices of its two compiles with a Teletext bind their own there; none has only a
    // TextTv, which the build takes second for a catalogue device naming the same code so. Scan 16: the four KPN boxes
    // with a DVR and two of the three devices with a List and no DVR bind their own, a television and a set top box;
    // another owner's LG television binds nothing there, and a Humax recorder with neither command binds a code of its
    // own there, neither explained by the files.
    assert.deepEqual(seen, {
      'setup KPN 16': 'DVR own', 'programmed KPN 16': 'DVR own', 'three KPN 16': 'DVR own', 'h300programmed KPN 16': 'DVR own',
      'factory TV 16': 'List own', 'h300 Sagem ITAD-83 SD 16': 'List own', 'issue37 LG TV 16': 'List none',
      'issue37 Humax DVR 16': '- own',
      'h300programmed KPN 11': 'Teletext own', 'h300programmed Panasonic TV 11': 'Teletext own',
      'h300 Panasonic TX-29PS11P 11': 'Teletext own',
    });
  });

test('on every compile of the family each device\'s power variable has two silent writes, of 0 and of 1, which nothing calls, and no other list opens with the silent flag',
  needs, () => {
    const seen: Record<string, [number, number, number]> = {};
    let devicesSeen = 0;
    for (const [file, c] of Object.entries(compiles())) {
      const lists = c.pointerArray(7)!;
      const called = new Set<number>();
      for (let k = 0; k + 2 < c.blob.length; k += 1) if (c.blob[k + 2] === 0x7f) called.add(bytes.u16(c.blob, k));
      const body = (index: number) => {
        const at = c.blobOffsetOf(lists[index]!)!;
        return Array.from({ length: bytes.u8(c.blob, at) }, (_, k) => [bytes.u16(c.blob, at + 1 + 3 * k), bytes.u8(c.blob, at + 3 + 3 * k)] as const);
      };
      const silent = lists.map((_, index) => index).filter((index) => {
        const first = body(index)[0];
        return first?.[0] === SILENT_WRITE.operand && first[1] === SILENT_WRITE.opcode;
      });
      const powers = stateVariables(c).filter((one) => one.name.endsWith('_Power_2'));
      devicesSeen += powers.length;
      // Per device, the values its silent writes set, each list the flag and one write of the variable.
      const values = powers.map((one) => silent.filter((index) => {
        const list = body(index);
        return list.length === 2 && list[1]![1] === 0x80 + one.index;
      }).map((index) => body(index)[1]![0]).sort().join(','));
      assert.deepEqual([...new Set(values)], [POWER_RESETS.join(',')], file);
      seen[file] = [powers.length, silent.length, silent.filter((index) => called.has(index)).length];
    }
    // Devices, lists opening with the flag, and how many of those anything calls: twice the devices, and none.
    assert.deepEqual(seen, {
      setup: [8, 16, 0], issue37: [5, 10, 0], programmed: [3, 6, 0], three: [2, 4, 0], factory: [3, 6, 0],
      h300programmed: [4, 8, 0], h300: [2, 4, 0],
    });
    assert.equal(devicesSeen, 27);
  });

test('on every compile of the family the start up\'s entry 1 ends selecting the map of the device on the TV key\'s short press',
  needs, () => {
    let agree = 0;
    for (const c of Object.values(compiles())) {
      const startUp = c.blobOffsetOf(c.sections[5]!.address)!;
      const entry = { operand: bytes.u16(c.blob, startUp + 1 + 3 * START_UP_SELECT_ENTRY), opcode: bytes.u8(c.blob, startUp + 3 + 3 * START_UP_SELECT_ENTRY) };
      assert.equal(entry.opcode, 0x7f);
      const at = c.blobOffsetOf(c.pointerArray(7)![entry.operand]!)!;
      const count = bytes.u8(c.blob, at);
      const last = { operand: bytes.u16(c.blob, at + 1 + 3 * (count - 1)), opcode: bytes.u8(c.blob, at + 3 + 3 * (count - 1)) };
      assert.equal(last.opcode, 0x1f);
      assert.equal(last.operand, 0xff00 | mapOf(c, 0));
      // The control: entries 2 to 4 hold the same list without it.
      for (const other of [2, 3, 4]) {
        const call = bytes.u16(c.blob, startUp + 1 + 3 * other);
        const otherAt = c.blobOffsetOf(c.pointerArray(7)![call]!)!;
        assert.equal(bytes.u8(c.blob, otherAt), count - 1);
      }
      agree += 1;
    }
    assert.equal(agree, 7);
  });

// What the composer writes for a device on the TV key's short press, held as a closure on
// Logitech's own files, since every one has a device there and none can be composed onto without taking out a device
// the activity names: the select taken out and put back for the same map is Logitech's file byte for byte. The
// control is a select of another map, which must differ from Logitech's file in exactly the select's low byte.
test('taking the start up\'s select out and putting it back for the TV mode device\'s map gives Logitech\'s file byte for byte, on all seven',
  needs, () => {
    let same = 0;
    for (const [file, c] of Object.entries(compiles())) {
      const without = withoutStartUpSelect(c);
      assert.equal(without.blob.length, c.blob.length - 3, file);
      const back = withStartUpSelect(without, mapOf(c, 0));
      assert.deepEqual(back.blob, c.blob, file);
      const other = withStartUpSelect(without, mapOf(c, 0) + 1);
      const differing = [...other.blob].flatMap((value, k) => (value === c.blob[k] ? [] : [k]));
      // The select's map byte, and the trailer's two checksum bytes.
      assert.equal(differing.length <= 3 && differing.length >= 2, true, `${file} ${differing.length}`);
      same += 1;
    }
    assert.equal(same, 7);
  });

test('in all seven Logitech files of the family the metadata archive\'s Index is the position and DeviceId ascends strictly, and its names are alphabetical on the two Harmony 300 files alone',
  needs, () => {
    const alphabetical: Record<string, boolean> = {};
    let named = 0;
    for (const [file, c] of Object.entries(compiles())) {
      const listed = metadataArchive(c)!.devices;
      listed.forEach((one, k) => assert.equal(one.index, k, `${file} ${one.name}`));
      const ids = listed.map((one) => Number(one.deviceId));
      assert.ok(ids.every((id, k) => Number.isSafeInteger(id) && (k === 0 || id > ids[k - 1]!)), file);
      const names = listed.map((one) => one.name);
      alphabetical[file] = names.every((name, k) => k === 0 || names[k - 1]!.localeCompare(name) < 0);
      named += listed.length;
    }
    assert.equal(named, 29);
    assert.deepEqual(alphabetical, {
      setup: false, issue37: false, programmed: false, three: false, factory: false, h300programmed: true, h300: true,
    });
  });
