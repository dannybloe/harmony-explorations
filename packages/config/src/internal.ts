/**
 * `@freeharmony-sdk/config/internal`: the format's parts below the application's view, each module whole. For
 * this repository's scripts, tests and the libraries built on the codec, `@freeharmony-sdk/remote` and
 * `@freeharmony-sdk/probe` among them: the container's pointers, slots and markers, every section's reader, the screen
 * language, the infrared records, the byte accounting and the emitter that reads a container back. The main
 * entry, `index.ts`, is the designed surface and this is not; a name added to one of these modules is here
 * without a second list. The composers are `./build`.
 *
 * It loads anywhere, as the main entry does, `test/package/mainentry.test.ts`.
 */

// Byte helpers, one namespace.
export * as bytes from './support/bytes.ts';
// The container: its header, pointers, base slots and clock, Logitech's EzHex file, and the trailer checksum.
export * from './container/gspm.ts';
export * from './container/ezhex.ts';
export * from './container/firmwarepackage.ts';
// A file made anonymous before it joins the repository, and the check for known values left in it.
export * from './container/anonymise.ts';
export * from './container/anonymisetext.ts';
export * from './container/knownvalues.ts';
export * from './edit/growth.ts';
export * from './edit/relocate.ts';
// The sections: value maps, state tables, modes, the tagged lists, the tables, and the action lists.
export * from './container/valuemap.ts';
export * from './container/sections.ts';
export * from './container/tables.ts';
export * from './container/actions.ts';
export * from './container/queue.ts';
export * from './container/modezero.ts';
// Our record: encoded, found and read back in base slot 0, after the name tree.
export * from './container/ourrecord.ts';
// What a configuration holds, read whole: devices, activities, keys, delays and the state variables.
export * from './inventory/inventory.ts';
export * from './container/summary.ts';
export * from './inventory/language.ts';
export * from './container/metadata.ts';
export * from './support/deflate.ts';
export * from './support/zip.ts';
// The screen language, the fonts and the text, and the Harmony One's touch panel.
export * from './screens/screen.ts';
export * from './screens/font.ts';
export * from './screens/alphabets.ts';
export * from './screens/text.ts';
export * from './screens/render.ts';
export * from './screens/png.ts';
export * from './inventory/touch.ts';
// Infrared: the records, the frame decoder and encoder, IrDA, our rhythm table and the stated codes.
export * from './infrared/ir.ts';
export * from './infrared/irframe.ts';
export * from './infrared/irda.ts';
export * from './infrared/protocols.ts';
export * from './infrared/stated.ts';
export * from './infrared/pronto.ts';
// Logitech's protocol archive and device catalogue, parsed from what a caller hands over, and the raw capture
// behind the catalogue.
export * from './catalogue/archive.ts';
export * from './catalogue/catalogue.ts';
export * from './catalogue/driving.ts';
export * from './catalogue/catalogueraw.ts';
// The catalogue a recipe carries, its devices' definitions served before any archive.
export * from './catalogue/carried.ts';
export * from './catalogue/network.ts';
export * from './catalogue/search.ts';
// The byte accounting behind M2, what the screen bytes are, the emitter, and in place edits.
export * from './container/coverage.ts';
export * from './screens/screencategories.ts';
export * from './container/emit.ts';
export * from './edit/edit.ts';
// A device's power keys in device mode pointed at the long press version its configuration holds.
export * from './edit/longpress.ts';
// What the codec asks its loader for.
export * from './support/resources.ts';
// A Harmony Touch's setup file of the earlier form, one namespace: read and built for the converter and
// for the tests that rebuild what was sent to a remote from one, and on no entry an application imports.
export * as earlierTouchSetupFile from './families/harmony-touch/earlierform.ts';
