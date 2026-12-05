import { expect, test } from 'claude-code/testing'

import { bandColour, bar, bounce, BOUNCE, isWholeRun, configOf, modelName, testCounts, testLabel, testLine, TESTS, todoLine, todoProgress, usbStates, usbRemotes, bandRows, productOfUnit, fileWriteUnit, UNDER, writeLine, writeProgress, fileWriteLine } from './register'

const usb650 = '+-o Harmony Remote  <class IOUSBHostDevice>\n  "idProduct" = 49442\n  "idVendor" = 1133\n'
const hid650 = '+-o IOHIDInterface\n  "Product" = "Harmony Remote 0-0.2.0"\n  "VendorID" = 1133\n  "ProductID" = 49442\n'
const mouse = '+-o Mouse\n  "idProduct" = 49213\n  "idVendor" = 1133\n'

test('a Harmony 650 on USB with its HID interface up reads as ready', () => {
  expect(usbStates(usb650 + mouse, hid650)).toEqual(['Harmony 600/650/700 on USB, ready'])
})

test('on the bus without the HID interface reads as not answering, and a mouse is not a remote', () => {
  expect(usbStates(usb650, '')).toEqual(['Harmony 600/650/700 on USB, not answering yet'])
  expect(usbStates(mouse, '')).toEqual(['no remote on USB'])
})

const usb885 = '+-o Harmony Remote 0-4.4.2  <class IOUSBHostDevice>\n  "idProduct" = 49424\n  "bcdDevice" = 2065\n  "idVendor" = 1133\n'
const hid885 = '+-o IOHIDInterface\n  "Product" = "Harmony Remote 0-4.4.2"\n  "VendorID" = 1133\n  "ProductID" = 49424\n'

test('a remote on the 880 platform is named by the skin in its bcdDevice, not by its product id', () => {
  expect(usbStates(usb885, hid885)).toEqual(['Harmony 885 on USB, ready'])
  expect(modelName(0xc110, 0x080f)).toBe('Harmony 880')
  // A skin nobody has listed still names the family rather than a bare product id.
  expect(modelName(0xc110, 0x0899)).toBe('Harmony 880/885')
  expect(modelName(0xc121, 0)).toBe('Harmony One')
})

test('a remote on the 525 platform is named by the skin in its bcdDevice, not by its product id', () => {
  // Both values as each remote reported them on the bench.
  expect(modelName(0xc111, 0x0916)).toBe('Harmony 525')
  expect(modelName(0xc111, 0x0943)).toBe('Harmony 515')
  expect(modelName(0xc111, 0x0999)).toBe('Harmony 5xx')
})

test('a remote on the 600 platform is named by the skin in its bcdDevice, read as BCD of 1000 plus the skin', () => {
  // 0x1071 and 0x1075 as the bench 600 and 665 reported them; a listing with no bcdDevice names the family.
  expect(modelName(0xc122, 0x1071)).toBe('Harmony 600')
  expect(modelName(0xc122, 0x1075)).toBe('Harmony 665')
  expect(modelName(0xc122, 0x1099)).toBe('Harmony 600/650/700')
  expect(modelName(0xc122, Number.NaN)).toBe('Harmony 600/650/700')
})

test('the hub is named by its product id, and the Touch generation by the skin in decimal digits', () => {
  // 0x1106 and 0x1099 as the hub and the Touch reported them on the bench; the Elite and the 950 as the rule gives.
  expect(modelName(0xc129, 0x1106)).toBe('Harmony Hub')
  expect(modelName(0xc12b, 0x1099)).toBe('Harmony Touch')
  expect(modelName(0xc12b, 0x1111)).toBe('Harmony Elite')
  expect(modelName(0xc12b, 0x1112)).toBe('Harmony 950')
  expect(modelName(0xc12b, 0x1199)).toBe('Harmony Touch family, skin 199')
})

const journal = [
  '# write-config.ts --config x.bin --dump h650_base --commit',
  'unit identity 7ad856f5..., which matches the recorded h650',
  '716166 byte(s) differ from h650_base, in 14 block(s): 0x30000, 0x60000',
  'erasing 0x30000', 'erased, and the block reads back as all ones',
  'erasing 0x60000', 'erased, and the block reads back as all ones',
].join('\n')

test('a running write shows its block count, and one that died shows where it stopped', () => {
  const w = writeProgress(journal)
  expect(writeLine(w, true)).toBe('Writing to h650: [█░░░░░░░░░░░░░░░░░░░] 7%')
  expect(writeLine(w, false)).toBe('Write to h650 STOPPED after 2 of 14 blocks, rerun it')
})

test('a finished write reads as done, and a dry run shows nothing', () => {
  const done = writeProgress(journal + '\nthe whole configuration reads back byte for byte identical to the file.\nthe restart is sent.')
  expect(writeLine(done, false)).toBe('Write to h650 done, verified, restarted')
  expect(writeLine(writeProgress(journal + '\ndry run: nothing was written.'), false)).toBe(undefined)
})

test('the configuration is found from the writer command line, relative to its working directory or not', () => {
  const run = 'node packages/remote/bin/write-config.ts --config ../lab/work/x/650.bin --dump h650_base --commit'
  expect(configOf(run, '/bench/harmony-explorations')).toBe('/bench/harmony-explorations/../lab/work/x/650.bin')
  expect(configOf(run.replace('../lab', '/bench/lab'), '/elsewhere')).toBe('/bench/lab/work/x/650.bin')
  expect(configOf('node packages/remote/bin/write-config.ts --help', '/bench')).toBe(undefined)
  // A document synced through an adoption record is followed by the same journal, beside the document.
  const sync = 'node packages/remote/bin/write-config.ts --document ../lab/work/a/665.json --adopted h665 --commit'
  expect(configOf(sync, '/bench/harmony-explorations')).toBe('/bench/harmony-explorations/../lab/work/a/665.json')
})

test('a sync through an adoption record names the model it found, and shows its blocks', () => {
  const sync = [
    'sync: the remote on the cable is the adopted Harmony 665',
    '368557 byte(s) differ from the adoption record\'s copy of what the remote holds, in 6 block(s): 0x30000, 0x40000',
    'erasing 0x30000',
  ].join('\n')
  expect(writeLine(writeProgress(sync), true)).toBe('Writing to Harmony 665: [░░░░░░░░░░░░░░░░░░░░] 0%')
})

test('the band is blue on a light theme and the theme orange on a dark or automatic one', () => {
  expect(bandColour('light')).toBe('#1f5fbf')
  expect(bandColour('light-daltonized')).toBe('#1f5fbf')
  expect(bandColour('dark')).toBe('claude')
  expect(bandColour('auto')).toBe('claude')
})

test('a run counts Python progress characters and Node result lines, and its failures once each', () => {
  const output = [
    '> node --test',
    '✔ a passing test (1.2ms)',
    '✖ a failing suite (3ms)',
    '  ✖ the failing test in it (1ms)',
    '﹣ a skipped test # SKIP',
    '..F..s.E',
    '----------------------------------------------------------------------',
    'Ran 8 tests in 0.1s',
    'FAILED (failures=1, errors=1)',
    '✖ failing tests:',
    '✖ a failing suite (3ms)',
  ].join('\n')
  expect(testCounts(output)).toEqual({ done: 4 + 8, failed: 1 + 2 })
})

test('a word that starts with a progress character is not progress', () => {
  expect(testCounts('ERROR: test_x\nFAIL: test_y\nsee .mcp.json\n...\n')).toEqual({ done: 3, failed: 0 })
})

test('a running suite shows a bar against the last run, and never claims done while it runs', () => {
  expect(bar(0.5, 10)).toBe('█████░░░░░')
  expect(testLine({ done: 20, failed: 0 }, 100, true)).toBe('Tests running: [████░░░░░░░░░░░░░░░░] 20%')
  expect(testLine({ done: 120, failed: 2 }, 100, true)).toBe('Tests running: [████████████████████] 99%, 2 FAILED')
  expect(testLine({ done: 7, failed: 0 }, undefined, true)).toBe(`Tests running: [${BOUNCE}] 7 done`)
  expect(testLine({ done: 7, failed: 0 }, undefined, false)).toBe('Tests done')
  expect(testLine({ done: 7, failed: 1 }, undefined, false)).toBe('Tests done, 1 FAILED')
})

test('a label is the program name and its arguments', () => {
  expect(testLabel('/opt/homebrew/bin/python3 -m unittest discover -s tests')).toBe('python3 -m unittest discover -s tests')
  expect(testLabel('make all')).toBe('make all')
})

test('with no total the block bounces end to end and back, always its own size', () => {
  expect(bounce(0, 10, 4)).toBe('████░░░░░░')
  expect(bounce(6, 10, 4)).toBe('░░░░░░████')
  expect(bounce(7, 10, 4)).toBe('░░░░░████░')
  expect(bounce(12, 10, 4)).toBe('████░░░░░░')
  for (let frame = 0; frame < 30; frame += 1) expect(bounce(frame).length).toBe(20)
})

test('only a whole run leaves a total behind, never a filtered or a cut short one', () => {
  const node = '✔ a (1ms)\n✔ b (1ms)\n✖ c (1ms)\nℹ tests 3\nℹ fail 1\n'
  expect(isWholeRun(node, testCounts(node).done)).toBe(true)
  // Through `tail -2`: the statement is there and the results are not.
  const tail = 'ℹ tests 3\nℹ fail 1\n'
  expect(isWholeRun(tail, testCounts(tail).done)).toBe(false)
  // Through `grep` for failures: one result against a stated three.
  const grep = '✖ c (1ms)\nℹ tests 3\n'
  expect(isWholeRun(grep, testCounts(grep).done)).toBe(false)
  expect(isWholeRun('✔ a (1ms)\n', 1)).toBe(false)
  const python = '....s.\n------\nRan 6 tests in 0.1s\n\nOK\n'
  expect(isWholeRun(python, testCounts(python).done)).toBe(true)
})

const fileRun = [
  'Harmony 350, unit record h350: writing 35591 bytes to /cfg/usercfg, checksum 0xe5ad, in 12 chunks of 575 data packets',
  'the remote states architecture 0x10, skin 0x68, firmware 1.4.0, and serves /cfg/usercfg as 35587 bytes',
  'file system reset: answered',
  'opening /cfg/usercfg for writing: the remote erases its configuration before it answers',
  'opened: handle 5',
  'chunk 1 of 12: 50 packets, 3100 of 35591 bytes, answered 0xb4',
  'chunk 2 of 12: 50 packets, 6200 of 35591 bytes, answered 0xa7',
  'chunk 3 of 12: 50 packets, 9300 of 35591 bytes, answered 0x9a',
].join('\n')

test('the 350 writer shows a bar by chunk, and where it stopped says whether anything was erased', () => {
  expect(fileWriteLine(fileRun, true)).toBe('Writing to the Harmony 350: [█████░░░░░░░░░░░░░░░] 25%')
  expect(fileWriteLine(fileRun, false))
    .toBe('Write to the Harmony 350 STOPPED after chunk 3 of 12: its configuration is erased until a write completes')
  const refused = fileRun.split('\n').slice(0, 2).join('\n') + '\nrefused: the remote holds a configuration that is neither'
  expect(fileWriteLine(refused, false)).toBe('Write to the Harmony 350 did not start, nothing was erased')
  expect(fileWriteLine(fileRun + '\nchunk 12 of 12: 25 packets', true)).toBe('Writing to the Harmony 350: [████████████████████] checking and reading back')
  expect(fileWriteLine(fileRun + '\nverified: 35587 bytes read back identical', false)).toBe('Write to the Harmony 350 done, verified, restarted')
  expect(fileWriteLine('Harmony 350, unit record h350: writing\nread only: nothing was sent', false)).toBe(undefined)
})

const usbTouch = '+-o Harmony Remote  <class IOUSBHostDevice>\n  "idProduct" = 49451\n  "bcdDevice" = 4249\n  "idVendor" = 1133\n'
const hidTouch = '+-o IOHIDInterface\n  "Product" = "Harmony Remote"\n  "VendorID" = 1133\n  "ProductID" = 49451\n'

test('two remotes on the cable get a line each, in the order the bus lists them', () => {
  expect(usbStates(usb885 + mouse + usbTouch, hid885 + hidTouch))
    .toEqual(['Harmony 885 on USB, ready', 'Harmony Touch on USB, ready'])
  // Only the Touch's interface up: the 885 is on the bus and not answering yet.
  expect(usbStates(usb885 + usbTouch, hidTouch))
    .toEqual(['Harmony 885 on USB, not answering yet', 'Harmony Touch on USB, ready'])
})

test('two remotes sharing a product id are each ready only as far as their interfaces are up', () => {
  expect(usbStates(usb885 + usb885, hid885)).toEqual(['Harmony 885 on USB, ready', 'Harmony 885 on USB, not answering yet'])
  expect(usbStates(usb885 + usb885, hid885 + hid885)).toEqual(['Harmony 885 on USB, ready', 'Harmony 885 on USB, ready'])
})

test('a write goes under the remote its unit names, and one whose remote left the cable goes last', () => {
  const remotes = usbRemotes(usb885 + usbTouch + usb650, hid885 + hidTouch + hid650)
  const w = writeLine(writeProgress(journal), true)!
  expect(bandRows(remotes, [{ product: productOfUnit('h650'), text: w }])).toEqual([
    'Harmony 885 on USB, ready', 'Harmony Touch on USB, ready', 'Harmony 600/650/700 on USB, ready', UNDER + w,
  ])
  const stopped = writeLine(writeProgress(journal), false)!
  expect(bandRows(usbRemotes(usb885, hid885), [{ product: productOfUnit('h650'), text: stopped }]))
    .toEqual(['Harmony 885 on USB, ready', stopped])
  expect(bandRows([], [])).toEqual(['no remote on USB'])
})

test('every unit record label in use names its remote, and the 350 writer names its unit', () => {
  expect(productOfUnit('h885_a')).toBe(0xc110)
  expect(productOfUnit('one_spare')).toBe(0xc121)
  expect(productOfUnit('h525_friend')).toBe(0xc111)
  expect(productOfUnit('h665')).toBe(0xc122)
  expect(productOfUnit('touch')).toBe(0xc12b)
  expect(productOfUnit('somebody_else')).toBe(undefined)
  expect(fileWriteUnit(fileRun)).toBe('h350')
})

test('todo progress counts ticked checkboxes at any depth against all of them', () => {
  const text = [
    '# Todo', '', '- [x] 1. Done', '  - [x] 1.1 Done too', '  - [ ] 1.2 Open', '- [X] 2. Ticked in capitals',
    '- [ ] 3. Open', '* [x] 4. Another bullet', 'A line about [x] that is no item', '- a plain item',
  ].join('\n')
  expect(todoProgress(text)).toEqual({ done: 4, total: 6 })
  expect(todoLine(todoProgress(text))).toBe('Todo: 4/6 (66%)')
})

test('a todo with nothing in it shows no line, and a finished one shows 100%', () => {
  expect(todoLine(todoProgress(''))).toBe(null)
  expect(todoLine({ done: 3, total: 3 })).toBe('Todo: 3/3 (100%)')
})

test('a test run is found by its runner, and a server with a flag that starts with --test is not one', () => {
  // pgrep reads the pattern as an extended regular expression, which JavaScript reads the same way here.
  const isRun = (args: string): boolean => new RegExp(TESTS).test(args)
  expect(isRun('node --experimental-strip-types --test packages/usb/test/a.test.ts')).toBe(true)
  expect(isRun('/usr/local/bin/node --test')).toBe(true)
  expect(isRun('make test-nolab')).toBe(true)
  expect(isRun('python3 -m unittest tests.project.test_reference')).toBe(true)
  expect(isRun('node node_modules/ts-node/dist/bin.js server/server.ts --mode production --testhooks --offset 2')).toBe(false)
  expect(isRun('make bench')).toBe(false)
})
