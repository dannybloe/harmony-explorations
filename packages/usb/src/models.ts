/**
 * The model table, in `packages/base/src/models.ts`.
 *
 * Kept as a subpath for compatibility: FreeHarmony imports `@freeharmony-sdk/usb/models` in its window, and its
 * `test/boundary.test.ts` checks that this subpath resolves to this file. Off this package's main entry; the
 * subpath stays only until FreeHarmony's imports have moved to the base. This is a re-export, not a
 * copy, so the table still exists once. New code imports `@freeharmony-sdk/base/models`.
 */
export * from '@freeharmony-sdk/base/models';
