/**
 * **When two measured durations of an infrared code are the same duration**: within `AGREE_SHARE` of the shorter, or
 * within `AGREE_US` where the share gives less. An infrared command is a lamp blinking in a precise rhythm, and a
 * remote that learns measures how long the lamp is lit and dark in turn; two hearings of one code never come out to the
 * microsecond, so a comparison needs a room, and this is the one room this project uses.
 *
 * **Two questions take it, and they are one question.** A learn keeps a code only once two presses agree, decision 61,
 * `capturesAgree` in `@freeharmony-sdk/usb`; and the codec takes the part of a learned code a held key repeats from the
 * last two frames of one capture once they agree, `codeOfCapture` in `@freeharmony-sdk/config`. Both ask whether two
 * hearings of the same flashes and pauses are the same flashes and pauses, at the receiver's own resolution, so a
 * second room for the second would be a second answer to the first.
 *
 * @privateRemarks
 * **It is here and not in either package because both need it**, and the codec and the USB package do not depend on
 * each other, as `sameBytes` in `bytes.ts`. The two constants lived in `packages/usb`'s `learncapture.ts` first, which
 * re-exports them under the same names, so the USB package's surface is unchanged. Nothing here knows a remote.
 */

/**
 * **How far two captures' durations may differ and still agree**, as a share of the shorter of the two: 15%.
 *
 * @privateRemarks
 * Measured on the bench Harmony 650 on 0.2: nine whole captures of the LG TV's Mute differed pairwise by at most 32
 * microseconds in any one flash or pause, 6.0% of the shorter; six of the KPN box's Mute by at most 6, 1.9%; two of the
 * Denon's Mute by at most 5. Two different codes with first frames of the same length differed far more: the LG TV's
 * VolumeUp and ChannelPrev from its Mute by 1128 microseconds in a pause, 564 against 1692, and the KPN box's
 * ChannelUp from its Mute in three places, by up to 320 microseconds, 330 against 650 in a pause, 97% of the shorter.
 * Fifteen percent is more than twice the widest spread of one code and well under the narrowest difference between
 * two. `packages/usb/test/write/learncapture.test.ts` holds it against those captures.
 */
export const AGREE_SHARE = 0.15;

/**
 * **The least two durations may differ and still agree**, in microseconds, where the share gives less: 100.
 *
 * @privateRemarks
 * The receiver measures a flash from its first edge to its last, so where it catches the first edge a cycle late a
 * flash reads one carrier cycle short, 26 microseconds at 38 kHz; on the shortest durations measured, about 310 at the
 * KPN box's 56 kHz, 15% is 47, under two cycles. A hundred microseconds leaves room for that, and is under the
 * narrowest difference measured between two different codes, 320.
 */
export const AGREE_US = 100;

/**
 * **Whether two measured durations agree**, in microseconds: they differ by no more than `AGREE_SHARE` of the shorter,
 * or by no more than `AGREE_US` where that share is less.
 */
export function durationsAgree(one: number, other: number): boolean {

  const room = Math.max(AGREE_SHARE * Math.min(one, other), AGREE_US);

  return Math.abs(one - other) <= room;

}
