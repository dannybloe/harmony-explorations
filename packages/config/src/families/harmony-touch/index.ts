/**
 * The Harmony Touch's configuration: the documents it stores, a typed view of them, and what the remote
 * would refuse or ignore in them. And a model of what its engine sends for a press, read from those documents,
 * `engine.ts`, plan 013 decision 7.
 *
 * Exported from the codec's barrel as one namespace, `harmonyTouch`, which kept it apart from the Harmony One's
 * family while that family's folder was called `touch`, until plan 013 renamed it, `families/harmony-one/` now,
 * and moved this folder into `families/` too. And the Touch as
 * a document family, `family.ts`, plan 013 decision 1, which the registry chooses by model.
 */
export * from './documents.ts';
export * from './read.ts';
export * from './check.ts';
export * from './definition.ts';
export * from './learned.ts';
export * from './compose.ts';
export * from './favourites.ts';
export * from './activitypicture.ts';
export * from './settings.ts';
export * from './remove.ts';
export * from './setup.ts';
export * from './archivedevice.ts';
export * from './fromnothing.ts';
export * from './hold.ts';
export * from './defaultmaps.ts';
export * from './recipemaps.ts';
export * from './empty.ts';
export * from './engine.ts';
export * from './packet.ts';
export * from './family.ts';
