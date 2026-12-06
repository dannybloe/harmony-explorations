/**
 * A pretend USB bus: what stands in for `node-hid` in a test that lists or opens remotes, the USB package's
 * `choosing-a-remote.test.ts` and the remote package's test of `listAttached`.
 *
 * The transport loads `node-hid` only at the moment it lists or opens a remote, by a dynamic import, and that is the
 * one seam the choice of a remote has: a test registers a resolve hook that answers the name `node-hid` with this
 * module, so `listHarmony`, `openHarmony` and `openFileBasedRemote` run whole, over a list of devices a test wrote,
 * and the native module is never loaded and no device on the real bus is listed or opened. `FAKE_BUS` is the address
 * the hook answers with, the one this module was loaded from, so the hook and the test's own import are one module and
 * see one `bus`.
 *
 * It has the two members of `node-hid` the transport uses, `devices` and `HID`, and a record of what was asked of
 * it, `bus`, which the test imports from this same file, so both see one object.
 *
 * In the test kit since a second package's tests list remotes over it: a test helper two packages share lives here,
 * and a test reaches another package's files by no relative path.
 */

/** The address of this module, which a test's resolve hook answers the name `node-hid` with. */
export const FAKE_BUS = import.meta.url;

/** One device as `node-hid` lists it, with the serial number it also reports and the transport must not carry on. */
export interface FakeDevice {
  readonly vendorId: number;
  readonly productId: number;
  readonly path?: string | undefined;
  readonly product?: string | undefined;
  readonly manufacturer?: string | undefined;
  readonly release?: number | undefined;
  readonly serialNumber?: string | undefined;
}

/** What is attached, and everything the transport did with the bus since `resetBus`. */
export const bus: {
  attached: FakeDevice[];
  /** How many times the bus was listed. */
  listed: number;
  /** The path of every device opened, in order. */
  opened: string[];
  /** Every report that reached an opened device, as the numbers `node-hid` was handed. */
  written: number[][];
  /** How many opened devices were closed. */
  closed: number;
} = {
  attached: [],
  listed: 0,
  opened: [],
  written: [],
  closed: 0,
};

/** Attach exactly these devices and forget what was asked before. */
export function resetBus(attached: readonly FakeDevice[]): void {

  bus.attached = [...attached];
  bus.listed = 0;
  bus.opened = [];
  bus.written = [];
  bus.closed = 0;

}

/** `node-hid`'s enumeration: every attached device, whatever it is. */
export function devices(): FakeDevice[] {

  bus.listed += 1;

  return bus.attached;

}

/** `node-hid`'s opened device: it records what it is handed and never answers. */
export class HID {

  constructor(path: string) {
    bus.opened.push(path);
  }

  write(data: number[] | Uint8Array): number {

    bus.written.push([...data]);

    return data.length;

  }

  readTimeout(): number[] {
    return [];
  }

  close(): void {
    bus.closed += 1;
  }

}
