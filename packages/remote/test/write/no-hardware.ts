/**
 * What keeps a stand in run that commits away from the cable, for the runners that set the write flags,
 * `sync-attached-run.ts`, `sync-adopted-run.ts`, `sync-attached-file-run.ts`, `adopt-touch-run.ts`,
 * `firmware-install-run.ts` and `clear-delays-run.ts`.
 *
 * **Two halves.** The child's environment is built from the parent's with every `HARMONY_*` key dropped first and the
 * flags its path needs set after, `standInEnvironment`: the two write flags of a write into flash, the two of a file
 * put on a Harmony 300 or 350, `FILE_FLAGS`, or the two request flags of a Touch's answered sync, `TOUCH_FLAGS`, or the three of a firmware install, `FIRMWARE_FLAGS`, or the two of a settings write, `SETTINGS_FLAGS`. So no other switch a shell happened to export, the other path's
 * flag, the Touch's recovery flag or an experiment's door, reaches a process that commits. And the child refuses to load `node-hid`,
 * `refuseTheCable`: the transport loads it only when it lists or opens a remote, `listHarmony` and `openHarmony`
 * among them, so with it refused nothing in the child can reach a device, whatever a keeper does. Each attempt is
 * counted, and a child that saw one fails loudly at its end, even where the sync caught the error and reported it as
 * an outcome.
 *
 * Run as a program, it registers the refusal and then asks for `node-hid` itself, which is the control the test of
 * the runners uses: the refusal has to bite, and the native module must not load. Loading it would not touch a
 * device either; nothing here lists or opens one.
 */
import { registerHooks } from 'node:module';

/** The two flags a committed write into flash needs, and nothing else of the switches. */
export const WRITE_FLAGS: Readonly<Record<string, string>> = {
  HARMONY_ENABLE_WRITES: '1',
  HARMONY_FIRST_WRITE: '1',
};

/** The two flags a file put on a Harmony 300 or 350 needs, and nothing else of the switches. */
export const FILE_FLAGS: Readonly<Record<string, string>> = {
  HARMONY_ENABLE_WRITES: '1',
  HARMONY_FILE_WRITE: '1',
};

/** The three flags a firmware install needs, staging and the reinstall each behind its own, and nothing else. */
export const FIRMWARE_FLAGS: Readonly<Record<string, string>> = {
  HARMONY_ENABLE_WRITES: '1',
  HARMONY_FIRMWARE_STAGE: '1',
  HARMONY_FIRMWARE_REINSTALL: '1',
};

/** The two flags a settings write needs, and nothing else of the switches. */
export const SETTINGS_FLAGS: Readonly<Record<string, string>> = {
  HARMONY_ENABLE_WRITES: '1',
  HARMONY_SETTINGS_WRITE: '1',
};

/** The two flags a Touch's answered sync needs, and nothing else of the switches: never its recovery flag. */
export const TOUCH_FLAGS: Readonly<Record<string, string>> = {
  HARMONY_ENABLE_WRITES: '1',
  HARMONY_TOUCH_REQUESTS: '1',
};

/**
 * The environment of a child that commits against a stand in: the parent's, with every `HARMONY_*` key replaced by
 * the flags given, the two write flags when none are. `HARMONY_LAB` is kept: it says where the lab is, not what may be
 * written, and a child without it cannot find the lab its parent found and so did not skip for.
 */
export function standInEnvironment(flags: Readonly<Record<string, string>> = WRITE_FLAGS): NodeJS.ProcessEnv {

  const kept = Object.entries(process.env).filter((entry) => !entry[0].startsWith('HARMONY_') || entry[0] === 'HARMONY_LAB');

  return {
    ...Object.fromEntries(kept),
    ...flags,
  };

}

/** The words a refused load of the native module throws, which the test of the runners looks for. */
export const CABLE_REFUSED = 'a stand in run asked for node-hid, which only reaching a remote on the cable loads';

/**
 * Refuse `node-hid` in this process from now on, and return how many times it was asked for. Call it before anything
 * runs; the transport imports the module only when it lists or opens a remote, so nothing has loaded it yet.
 */
export function refuseTheCable(): () => number {

  let asked = 0;

  registerHooks({
    resolve: (specifier, context, nextResolve) => {
      if (specifier === 'node-hid' || specifier.startsWith('node-hid/')) {
        asked += 1;
        throw new Error(CABLE_REFUSED);
      }
      return nextResolve(specifier, context);
    },
  });

  return () => asked;

}

/** End a child loudly if anything in it asked for the cable, whatever the runs reported. */
export function failIfTheCableWasAsked(asked: () => number): void {
  if (asked() > 0) {
    process.stderr.write(`${CABLE_REFUSED}, ${asked()} time(s); a stand in run must never reach the cable\n`);
    process.exit(1);
  }
}

async function main(): Promise<void> {

  const asked = refuseTheCable();

  // Named through a constant: the module is the transport's dependency and not this package's, so the compiler has no
  // types for it here, and the refusal answers the name before anything resolves it.
  const native: string = 'node-hid';
  let loaded = false;
  try {
    await import(native);
    loaded = true;
  } catch {
    // Refused, as it should be.
  }

  process.stdout.write(JSON.stringify({ loaded, asked: asked() }));

}

if (import.meta.main) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
    process.exit(1);
  });
}
