/**
 * The trailer checksum, in `packages/base/src/trailer.ts`.
 *
 * A re-export, not a copy, so the derivation still exists once. Two readers remain: the
 * `@freeharmony-sdk/usb/trailer` subpath, kept for compatibility until FreeHarmony's imports have moved, and
 * `rails.ts` and `filewrite.ts`, which import it from here so that the move left the rails' own text untouched.
 * New code imports `@freeharmony-sdk/base/trailer`.
 */
export * from '@freeharmony-sdk/base/trailer';
