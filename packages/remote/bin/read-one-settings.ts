/**
 * Read what a running Harmony One holds of its own settings off it, and say each beside what its configuration starts
 * it with.
 *
 *   node packages/remote/bin/read-one-settings.ts
 *
 * Read only: it reads the configuration the remote holds, as `read-config.ts` does but filing nothing, then one byte of
 * data memory per setting through `readOneLiveSettings`, which refuses a remote that is not a Harmony One and a build
 * whose addresses nobody read before it reads any. The clock is printed as the seven numbers the remote keeps.
 */
import { listHarmony, HarmonyRemote, openHarmony } from '@freeharmony-sdk/usb';
import { parse } from '@freeharmony-sdk/config/node';
import { oneConfigurationSettings } from '@freeharmony-sdk/config/build';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';

import { profileFor, readConfig, readOneLiveSettings } from '../src/index.ts';

commandLine({
  usage: 'usage: node packages/remote/bin/read-one-settings.ts',
  values: [],
});

const attached = await listHarmony();
if (attached.length !== 1) fail(`${attached.length} remotes attached; attach the one Harmony One to read`);

const found = attached[0] as { productId: number };
const profile = profileFor(found.productId);
process.stdout.write(`${profile.model}, architecture ${profile.architecture}\n`);

const remote = new HarmonyRemote(await openHarmony({ productId: found.productId }), {
  architecture: profile.architecture,
  timeoutMs: 2000,
});
try {

  const read = await readConfig(remote, profile);
  const held = parse(read.bytes);
  const live = await readOneLiveSettings(remote, held);
  const started = oneConfigurationSettings(held);

  process.stdout.write(
    `  firmware ${live.firmware}\n`
      + `  screen sounds: ${live.screenSounds ? 'on' : 'off'}, the start sets ${String(started['screenSounds'])}\n`
      + `  touch panel: level ${String(live.screenSensitivity)}, word 0x${live.panelWord.toString(16).padStart(4, '0')},`
      + ` last sent 0x${live.levelSent.toString(16)}, the start sends level ${String(started['screenSensitivity'])}\n`
      + `  Assistant at the next start: ${live.startupAssistant === undefined ? 'none held' : String(live.startupAssistant)}\n`
      + `  clock: ${live.clock.join(' ')}\n`,
  );

} finally {
  await remote.close();
}
