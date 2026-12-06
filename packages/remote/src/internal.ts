/**
 * `@freeharmony-sdk/remote/internal`: the parts of the Harmony Touch's answerer that this repository's own tests hold a
 * kept run against, and nothing an application builds on.
 *
 * **What is here.** The answer rule, `answerOf`, which says what the answerer gives one request of a sync: 200 with
 * the set's document, 304 against a tag, a kept favourites copy, or a refusal. The line a write of answers goes out
 * as, `answersLine`. And the two readers of a request list an adoption uses, `favouritesAskedIn` and
 * `picturesAskedIn`. A bench run of a sync leaves its request lists and its writes of answers in the lab, and a test
 * that holds those files against fixed figures alone can never fail; held against these functions, it fails on the
 * run the code would now answer or write differently, which is a run a unit took and committed.
 *
 * **Why a subpath of its own and not `./write`.** `./write` is what an application writes a remote through, and every
 * name on it is on the API reference's page for it; these are the answerer's inner steps, which an application never
 * calls, since `answerTouchSync` and `syncDocument` run them. The bench package's tests need them as much as this
 * package's own, and a test reaches another package only through an exported subpath, so they are offered here, as
 * the bench, the probe and the drawings offer theirs under `./internal`. The reference's index names it among what
 * it leaves out.
 *
 * Nothing here sends anything: each is a function of a request, a set or a list of answers.
 */

// The answer rule and the line a write of answers is sent as.
export { answerOf, answersLine } from './touchsync.ts';
export type { PreparedSet, RemoteRequest, WrittenAnswer } from './touchsync.ts';

// What a request list asks for, as an adoption reads it: the favourites documents, and the pictures with their tags.
export { favouritesAskedIn, picturesAskedIn } from './touchsync.ts';
