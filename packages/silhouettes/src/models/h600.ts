/**
 * The Harmony 600, skin 71, architecture 14.
 *
 * **Generated from a traced drawing and then read by a person.** The geometry comes from a hand trace of
 * Logitech's own documentation, which lives in the lab, run through `bin/extract.ts`: every path here is
 * that drawing's, moved into this package's coordinates and nothing else. What no extractor produced is
 * the half that matters, which key each shape is, what it is called, what is printed beside it and which
 * scan code it sends.
 *
 * Why the drawing rather than a photograph, which is what the first version measured: a key on this
 * remote is four cubic segments with no straight side, and the best rounded rectangle through one sits a
 * whole unit out on a key nine units tall. The photograph also disagrees with the drawing about the
 * proportion, 0.267 wide against 0.248, since a photograph carries the lens and the drawing does not.
 *
 * Three things in here are **ours** and not the document's, and each says so where it sits: the printed
 * words, re typeset in one readable face because that is what the interface asked for; the colour on the
 * four teletext keys, which a line drawing has no way to show and without which those four keys are
 * indistinguishable; and the regions a rocker's halves cover, which the drawing implies by where the
 * pivot is rather than stating.
 *
 * The Logitech logo and wordmark are in the drawing and are left out. `bin/extract.ts` reports them as
 * marks belonging to no key, which is how they were found rather than assumed.
 */
import { segment, traced } from '../shapes.ts';
import { CASE_HEIGHT } from '../types.ts';
import type { Key, Model, Region, Rocker } from '../types.ts';

const REGIONS: readonly Region[] = [
    // The chrome rim Logitech draws just inside the case edge, which is the bright bevel around a real
    // Harmony 600. A stroke and not a recess: it is a line on the case, not a sunken area.
    { id: 'case-rim', form: 'seam', path: 'M 123.823 991.633 C 123.823 991.633 109.341 991.736 106.297 991.127 C 100.208 989.911 75.289 984.795 54.811 949.516 C 1.863 858.336 19.231 677.415 21.039 611.313 C 22.696 550.488 12.73 453.165 7.746 368.609 C 2.772 284.063 14.95 100.969 17.713 59.609 C 20.488 18.241 35.982 16.423 43.184 13.986 C 50.379 11.562 77.51 7.298 124.013 7.298 C 170.514 7.298 197.644 11.562 204.839 13.986 C 212.034 16.423 227.538 18.241 230.301 59.609 C 233.073 100.969 245.251 284.063 240.268 368.609 C 235.284 453.165 225.317 550.488 226.984 611.313 C 228.783 677.415 246.15 858.336 193.213 949.516 C 172.725 984.795 147.441 989.911 141.352 991.127 C 138.308 991.736 123.823 991.633 123.823 991.633' },
    // The recessed black panel around the screen. Four keys flank it and three sit below it, and all
    // seven overlap its edge, which is what the product does.
    { id: 'screen-bezel', form: 'recess', path: 'M 124.013 336.984 C 124.013 336.984 195.975 335.157 203.18 335.157 C 210.374 335.157 213.691 329.077 213.691 321.171 L 213.691 217.758 C 213.691 217.758 213.139 188.558 212.034 172.744 C 210.928 156.933 207.05 152.669 198.196 151.46 C 189.335 150.244 159.993 149.026 124.013 149.026 C 88.03 149.026 58.679 150.244 49.827 151.46 C 40.966 152.669 37.095 156.933 35.982 172.744 C 34.877 188.558 34.323 217.758 34.323 217.758 L 34.323 321.171 C 34.323 329.077 37.649 335.157 44.844 335.157 C 52.038 335.157 124.013 336.984 124.013 336.984' },
    // The glass itself. Its raster is stated separately, in `screen`, because a config's pixels have
    // to land inside this rectangle.
    { id: 'screen-glass', form: 'recess', path: 'M 176.773 298.539 L 71.253 298.539 L 71.253 176.521 L 176.773 176.521 Z M 176.773 298.539' },
    // A rounded panel at the top right, in Logitech's drawing and **not in the photograph**, which is
    // smooth silver there. So it is drawn because the document draws it, and it is deliberately a
    // region rather than a key: nothing establishes that it is one, and a drawing that offers a
    // button nobody can press is worse than one that shows a panel.
    { id: 'top-right-panel', form: 'seam', path: 'M 199.115 50.072 C 199.115 52.751 197.129 54.943 194.692 54.943 L 186.572 54.943 C 184.135 54.943 182.14 52.751 182.14 50.072 L 182.14 39.534 C 182.14 36.853 184.135 34.661 186.572 34.661 L 194.692 34.661 C 197.129 34.661 199.115 36.853 199.115 39.534 Z M 199.115 50.072' },
];

/**
 * The mouldings.
 *
 * `Play` is **not** one, which took looking at the drawing to see: it is a single tall outline with a
 * smaller `Pause` key inset in its lower half, so it is an ordinary key with another key drawn on top
 * of it rather than a moulding split in two.
 *
 * A rocker is one physical part with a pivot, and the drawing states one outline for it. So the halves
 * are not shapes: each is the region it covers, the moulding's own outline is clipped to it, and the two
 * together tile the moulding exactly. `Vol` and `Ch` are printed on the pivot rather than on either end,
 * so they belong to the moulding.
 *
 * The direction pad is the same idea with four segments, and its `OK` is a separate key drawn inside it.
 * `rocker-play` is a moulding whose lower part carries an inset `Pause` key, which is what the drawing
 * shows and which is why `Play` is the moulding and not half of it.
 */
const ROCKERS: readonly Rocker[] = [
  {
    id: 'rocker-pad',
    keys: ['DirectionUp', 'DirectionRight', 'DirectionDown', 'DirectionLeft'],
    path: 'M 123.823 592.54 C 112.612 592.54 106.981 587.95 106.588 578.518 C 106.24 570.124 102.539 561.148 93.191 561.148 C 81.51 561.148 75.589 554.423 75.589 541.159 C 75.589 527.976 81.51 521.297 93.191 521.297 C 102.539 521.297 106.24 512.258 106.588 503.807 C 106.971 494.497 112.77 489.785 123.823 489.785 C 134.879 489.785 140.678 494.497 141.062 503.807 C 141.407 512.258 145.107 521.297 154.458 521.297 C 165.811 521.297 172.061 528.353 172.061 541.159 C 172.061 553.86 165.653 561.148 154.458 561.148 C 145.107 561.148 141.407 570.124 141.062 578.518 C 140.668 587.95 135.028 592.54 123.823 592.54',
  },
  {
    id: 'rocker-volume',
    keys: ['VolumeUp', 'VolumeDown'],
    labels: [{ text: 'Vol', place: 'on', x: 50.4, y: 545, size: 'small' }],
    path: 'M 45.227 590.106 L 45.208 590.106 C 40.151 590.106 34.987 583.83 34.987 577.655 L 34.987 507.498 C 34.987 495.171 39.345 493.437 44.067 493.428 C 44.46 493.399 47.326 493.147 50.83 493.147 C 53.94 493.147 56.581 493.334 58.698 493.728 C 61.377 494.224 63.411 495.555 64.751 497.682 C 67.037 501.325 67.363 507.388 65.754 516.23 C 63.204 530.216 63.204 555.706 65.744 567.669 C 68.958 582.799 64.665 587.154 61.818 588.401 C 57.959 590.106 49.676 590.106 45.227 590.106',
  },
  {
    id: 'rocker-channel',
    keys: ['ChannelUp', 'ChannelDown'],
    labels: [{ text: 'Ch', place: 'on', x: 197.6, y: 545, size: 'small' }],
    path: 'M 202.805 590.106 L 202.796 590.106 C 198.038 590.106 190.066 590.106 186.196 588.401 C 183.358 587.154 179.068 582.799 182.279 567.669 C 184.819 555.706 184.819 530.216 182.272 516.23 C 180.661 507.388 180.987 501.315 183.275 497.682 C 184.613 495.555 186.646 494.224 189.316 493.728 C 191.433 493.334 194.083 493.147 197.184 493.147 C 200.697 493.147 203.563 493.399 203.959 493.428 C 208.679 493.437 213.026 495.171 213.026 507.498 L 213.026 577.655 C 213.026 583.83 207.873 590.106 202.805 590.106',
  },
  {
    id: 'rocker-page',
    keys: ['UpArrow', 'DownArrow'],
    path: 'M 124.013 434.092 C 105.895 434.092 104.938 423.703 104.631 420.283 C 104.357 417.352 104.441 409.146 104.528 399.647 C 104.573 394.277 104.631 388.732 104.631 383.365 C 104.631 366.858 113.024 365.537 124.013 365.537 C 134.757 365.537 142.983 366.858 142.983 383.365 C 142.983 388.732 143.038 394.277 143.086 399.647 C 143.17 409.146 143.244 417.352 142.983 420.283 C 142.393 426.71 139.704 434.092 124.013 434.092',
  },
];

/**
 * The keys.
 *
 * `scan` is present on 52 keys and stated nowhere else, with `scanFrom` naming the source behind
 * each. 36 were decoded from the calibration configuration and named by Logitech's button maps for it.
 * **The four arrow keys are two pairs**: the drawing says which is
 * `DirectionUp` and which is `UpArrow`, and no decoding says which scan is which, because both send one
 * command in every activity of both calibration configs. The devices' own maps decide them:
 * they state `DirectionUp` and `DirectionDown` and no arrows, and each device's own record binds 50 and
 * 42 and leaves 26 and 27 unbound, so 26 is `UpArrow`, 27 `DownArrow`, 50 `DirectionUp` and 42
 * `DirectionDown`, the pairing the four slot family's activity key rules use. **Help is scan 3**: every
 * activity of the Harmony 600, 650 and 700 that Logitech compiles binds its release there and no device
 * map binds it, and the firmware gives scan 3 a repeat timer of its own.
 *
 * **Ten more were seen in runs on configurations of ours**, on a bench Harmony 650, 665 or 700, which share this
 * face and its key table, and each code is the only one not already another key's that, in the build the run used,
 * reaches what the remote did. The four corners beside the screen are 8, 2, 9 and 34, top left, top right, bottom
 * left and bottom right: on the 665, from Devices, the KPN box's page sent Guide, Info, Menu and Exit from the corners
 * its document put them in, and every device page of that build binds the four corners to four different codes. The
 * centre key below the screen is 25: it opened the device list from a running activity on the 650 and the 665. Watch
 * TV is 5, Watch a Movie 1 and Listen to Music 7, each starting the activity its build puts on it on the 650 (and
 * Watch a Movie on the 700), where the only other scans that start one are the corners of the activity menu. All Off
 * is 6, switching every device off on the 650. More Activities is 4: on the 700's empty configuration it showed "add
 * Activities", which only scan 4's list enters. `reference/remotes/harmony-600/keys.md` names each run and step.
 *
 * **Enter is 54 by its column**: the bench Harmony 665 reported column 2 for it, and of the fourteen codes of that
 * column 54 is the one no other key has, All Off taking 6. Logitech's compiler binds a device's `NumberEnter` there.
 *
 * **Two keys carry no scan**, the arrows below the screen: they are 11 and 35, the two codes left, both in the column
 * the 665 reported for each, but which turns the page forward is what base slot 9 entry 1's `0F FFA0` and `0F FFA1`
 * do, not read.
 *
 * `marks` are the document's own symbols, at the document's own places. A key with marks has no `icon`,
 * and the only keys that have one are the four teletext keys, where the mark is a colour a line drawing
 * cannot express.
 */
const KEYS: readonly Key[] = [
  { name: 'DirectionUp', src: 'catalogue', kind: 'keypad', shape: segment('M 123.825 541.163 L 75.589 489.785 L 172.061 489.785 Z'), angle: 0, marks: ['M 129.474 512.052 L 119.365 512.052 L 124.274 504.164 Z M 129.474 512.052'], scan: 50, scanFrom: 323 },
  { name: 'DirectionRight', src: 'catalogue', kind: 'keypad', shape: segment('M 123.825 541.163 L 172.061 489.785 L 172.061 592.54 Z'), angle: 0, marks: ['M 152.34 547.481 L 152.34 536.379 L 159.506 541.766 Z M 152.34 547.481'], scan: 41, scanFrom: 133 },
  { name: 'DirectionDown', src: 'catalogue', kind: 'keypad', shape: segment('M 123.825 541.163 L 172.061 592.54 L 75.589 592.54 Z'), angle: 0, marks: ['M 124.564 579.679 L 119.356 571.801 L 129.483 571.801 Z M 124.564 579.679'], scan: 42, scanFrom: 323 },
  { name: 'DirectionLeft', src: 'catalogue', kind: 'keypad', shape: segment('M 123.825 541.163 L 75.589 592.54 L 75.589 489.785 Z'), angle: 0, marks: ['M 95.918 547.49 L 88.75 542.094 L 95.918 536.379 Z M 95.918 547.49'], scan: 52, scanFrom: 133 },
  { name: 'Play', src: 'catalogue', kind: 'keypad', shape: traced('M 124.958 739.916 L 122.879 739.916 C 116.677 739.916 103.758 739.916 102.99 723.88 L 102.99 655.054 C 103.758 639.015 116.667 639.015 122.879 639.015 L 124.958 639.015 C 131.159 639.015 144.079 639.015 144.846 655.054 L 144.846 723.88 C 144.069 739.916 131.159 739.916 124.958 739.916'), angle: 0, marks: ['M 118.063 661.572 L 118.063 675.458 L 130.924 668.309 Z M 118.063 661.572'], scan: 44, scanFrom: 133 },
  { name: 'VolumeUp', src: 'catalogue', kind: 'keypad', shape: segment('M 34.987 493.147 L 65.754 493.147 L 65.754 541.627 L 34.987 541.627 Z'), angle: 0, marks: ['M 48.393 508.258 L 45.789 508.258 L 45.789 512.014 L 48.393 512.014 L 51.691 515.601 L 51.691 504.716 Z M 48.393 508.258', 'M 53.621 508.397 L 56.384 506.112 L 55.72 505.138 L 52.957 507.424', 'M 52.957 513.261 L 55.72 515.546 L 56.384 514.573 L 53.621 512.285', 'M 53.012 510.947 L 56.88 510.947 L 56.88 509.728 L 53.012 509.728'], scan: 14, scanFrom: 133 },
  { name: 'VolumeDown', src: 'catalogue', kind: 'keypad', shape: segment('M 34.987 541.627 L 65.754 541.627 L 65.754 590.106 L 34.987 590.106 Z'), angle: 0, marks: ['M 49.846 571.069 L 47.242 571.069 L 47.242 574.818 L 49.846 574.818 L 53.144 578.405 L 53.144 567.52 Z M 49.846 571.069'], scan: 15, scanFrom: 133 },
  { name: 'ChannelUp', src: 'catalogue', kind: 'keypad', shape: segment('M 182.272 493.147 L 213.026 493.147 L 213.026 541.627 L 182.272 541.627 Z'), angle: 0, marks: ['M 194.647 517.355 L 194.647 512.913 L 190.563 512.913 L 190.563 509.841 L 194.647 509.841 L 194.647 505.383 L 197.364 505.383 L 197.364 509.841 L 201.458 509.841 L 201.458 512.913 L 197.364 512.913 L 197.364 517.355 Z M 194.647 517.355'], scan: 31, scanFrom: 133 },
  { name: 'ChannelDown', src: 'catalogue', kind: 'keypad', shape: segment('M 182.272 541.627 L 213.026 541.627 L 213.026 590.106 L 182.272 590.106 Z'), angle: 0, marks: ['M 200.923 571.108 L 191.826 571.108 L 191.826 573.945 L 200.923 573.945 Z M 200.923 571.108'], scan: 32, scanFrom: 133 },
  { name: 'UpArrow', src: 'catalogue', kind: 'keypad', shape: segment('M 104.528 365.537 L 143.086 365.537 L 143.086 399.814 L 104.528 399.814 Z'), angle: 0, marks: ['M 115.694 385.229 C 115.694 385.229 119.993 380.929 123.823 380.929 C 127.656 380.929 131.956 385.229 131.956 385.229 L 132.62 384.497 L 123.823 374.54 L 115.027 384.497 Z M 115.694 385.229'], scan: 26, scanFrom: 323 },
  { name: 'DownArrow', src: 'catalogue', kind: 'keypad', shape: segment('M 104.528 399.814 L 143.086 399.814 L 143.086 434.092 L 104.528 434.092 Z'), angle: 0, marks: ['M 115.694 412.769 C 115.694 412.769 119.993 417.069 123.823 417.069 C 127.656 417.069 131.956 412.769 131.956 412.769 L 132.62 413.501 L 123.823 423.458 L 115.027 413.501 Z M 115.694 412.769'], scan: 27, scanFrom: 323 },
  { name: 'Pause', src: 'catalogue', kind: 'keypad', shape: traced('M 124.106 735.851 C 109.631 735.851 107.319 730.165 106.832 725.884 C 106.588 723.748 106.662 717.781 106.736 710.867 C 106.784 706.97 106.832 702.934 106.832 699.037 C 106.832 687.082 114.317 686.137 124.106 686.137 C 133.999 686.137 141.006 687.062 141.006 699.037 C 141.006 702.934 141.052 706.97 141.1 710.867 C 141.174 717.781 141.239 723.748 140.997 725.884 C 140.472 730.52 138.073 735.851 124.106 735.851'), angle: 0, marks: ['M 122.495 722.016 L 119.842 722.016 L 119.842 711.402 L 122.495 711.402 Z M 122.495 722.016', 'M 125.154 722.016 L 127.807 722.016 L 127.807 711.402 L 125.154 711.402 Z M 125.154 722.016'], scan: 46, scanFrom: 133 },
  { name: 'Menu', src: 'catalogue', kind: 'keypad', shape: traced('M 51.616 387.898 C 38.661 387.898 25.265 387.898 25.265 376.187 C 25.265 364.479 38.661 364.479 51.616 364.479 C 64.571 364.479 77.968 364.479 77.968 376.187 C 77.968 387.898 64.571 387.898 51.616 387.898'), angle: 0, labels: [{ text: 'Menu', place: 'on' }], scan: 10, scanFrom: 133 },
  { name: 'Info', src: 'catalogue', kind: 'keypad', shape: traced('M 196.397 387.898 C 183.442 387.898 170.046 387.898 170.046 376.187 C 170.046 364.479 183.442 364.479 196.397 364.479 C 209.355 364.479 222.749 364.479 222.749 376.187 C 222.749 387.898 209.355 387.898 196.397 387.898'), angle: 0, labels: [{ text: 'Info', place: 'on' }], scan: 36, scanFrom: 133 },
  { name: 'Guide', src: 'catalogue', kind: 'keypad', shape: traced('M 190.263 428.677 C 177.689 428.677 164.696 428.677 164.696 416.94 C 164.696 405.201 177.689 405.201 190.263 405.201 C 202.825 405.201 215.818 405.201 215.818 416.94 C 215.818 428.677 202.825 428.677 190.263 428.677'), angle: 0, labels: [{ text: 'Guide', place: 'on' }], scan: 33, scanFrom: 133 },
  { name: 'Exit', src: 'catalogue', kind: 'keypad', shape: traced('M 57.763 428.677 C 45.199 428.677 32.205 428.677 32.205 416.94 C 32.205 405.201 45.199 405.201 57.763 405.201 C 70.325 405.201 83.318 405.201 83.318 416.94 C 83.318 428.677 70.325 428.677 57.763 428.677'), angle: 0, labels: [{ text: 'Exit', place: 'on' }], scan: 12, scanFrom: 133 },
  { name: 'SkipBack', src: 'catalogue', kind: 'keypad', shape: traced('M 60.713 700.994 C 41.031 700.994 35.354 700.516 35.354 689.573 C 35.354 678.678 41.453 678.163 60.713 678.163 C 78.747 678.163 86.071 678.594 86.071 689.573 C 86.071 700.994 78.119 700.994 60.713 700.994'), angle: 0, marks: ['M 65.902 686.333 L 65.902 694.586 L 60.59 690.343 Z M 65.902 686.333', 'M 61.247 686.333 L 61.247 694.586 L 55.935 690.343 Z M 61.247 686.333', 'M 55.175 686.333 L 56.281 686.333 L 56.281 694.586 L 55.175 694.586 Z M 55.175 686.333'], labels: [{ text: 'Replay', place: 'below', size: 'small' }], scan: 21, scanFrom: 133 },
  { name: 'SkipForward', src: 'catalogue', kind: 'keypad', shape: traced('M 187.311 700.994 C 169.895 700.994 161.952 700.994 161.952 689.573 C 161.952 678.594 169.269 678.163 187.311 678.163 C 206.571 678.163 212.66 678.678 212.66 689.573 C 212.66 700.516 206.983 700.994 187.311 700.994'), angle: 0, marks: ['M 181.747 686.333 L 181.747 694.586 L 187.059 690.343 Z M 181.747 686.333', 'M 186.402 686.333 L 186.402 694.586 L 191.714 690.343 Z M 186.402 686.333', 'M 192.472 686.333 L 191.368 686.333 L 191.368 694.586 L 192.472 694.586 Z M 192.472 686.333'], labels: [{ text: 'Skip', place: 'below', size: 'small' }], scan: 38, scanFrom: 133 },
  { name: 'ScreenSelect', src: 'printed', kind: 'screen', shape: traced('M 124.013 347.963 C 112.629 347.963 100.873 347.963 100.873 336.234 C 100.873 324.506 112.629 324.506 124.013 324.506 C 135.385 324.506 147.151 324.506 147.151 336.234 C 147.151 347.963 135.385 347.963 124.013 347.963'), angle: 0, marks: ['M 128.416 337.593 C 125.999 337.836 122.025 337.836 119.6 337.593 L 112.602 336.862 C 110.175 336.61 110.175 336.169 112.593 335.869 L 119.61 335.025 C 122.025 334.725 125.989 334.725 128.416 335.025 L 135.421 335.869 C 137.848 336.169 137.848 336.61 135.421 336.862 Z M 128.416 337.593'], zone: 5, scan: 25, scanFrom: 't-600-family-runs-u' },
  { name: 'Stop', src: 'catalogue', kind: 'keypad', shape: traced('M 181.953 741.557 C 166.449 741.557 159.367 741.557 159.367 730.127 C 159.367 719.148 165.888 718.709 181.953 718.709 C 199.115 718.709 204.539 719.232 204.539 730.127 C 204.539 741.07 199.489 741.557 181.953 741.557'), angle: 0, marks: ['M 177.972 734.916 L 185.39 734.916 L 185.39 726.765 L 177.972 726.765 Z M 177.972 734.916'], scan: 40, scanFrom: 133 },
  { name: 'Record', src: 'catalogue', kind: 'keypad', shape: traced('M 66.063 741.557 C 48.535 741.557 43.477 741.07 43.477 730.127 C 43.477 719.232 48.899 718.709 66.063 718.709 C 82.128 718.709 88.647 719.148 88.647 730.127 C 88.647 741.557 81.574 741.557 66.063 741.557'), angle: 0, marks: ['M 70.034 730.839 C 70.034 728.321 68.169 726.278 65.883 726.278 C 63.588 726.278 61.725 728.321 61.725 730.839 C 61.725 733.36 63.588 735.403 65.883 735.403 C 68.169 735.403 70.034 733.36 70.034 730.839'], scan: 23, scanFrom: 133 },
  { name: 'FastForward', src: 'catalogue', kind: 'keypad', shape: traced('M 179.881 661.292 C 164.173 661.292 157.794 660.853 157.794 649.874 C 157.794 638.892 164.173 638.454 179.881 638.454 C 196.652 638.454 201.961 638.969 201.961 649.874 C 201.961 660.805 197.016 661.292 179.881 661.292'), angle: 0, marks: ['M 175.377 645.291 L 175.377 655.08 L 181.689 650.042 Z M 175.377 645.291', 'M 181.569 645.291 L 181.569 655.08 L 187.881 650.042 Z M 181.569 645.291'], scan: 30, scanFrom: 133 },
  { name: 'Rewind', src: 'catalogue', kind: 'keypad', shape: traced('M 68.142 661.292 C 50.998 661.292 46.062 660.805 46.062 649.874 C 46.062 638.969 51.364 638.454 68.142 638.454 C 83.85 638.454 90.222 638.892 90.222 649.874 C 90.222 660.853 83.85 661.292 68.142 661.292'), angle: 0, marks: ['M 72.272 645.291 L 72.272 655.08 L 65.967 650.042 Z M 72.272 645.291', 'M 66.08 645.291 L 66.08 655.08 L 59.775 650.042 Z M 66.08 645.291'], scan: 22, scanFrom: 133 },
  { name: 'Select', src: 'catalogue', kind: 'keypad', shape: traced('M 124.013 557.28 C 112.235 557.28 108.518 556.558 108.518 541.401 C 108.518 526.29 112.499 525.513 124.013 525.513 C 135.488 525.513 139.508 526.815 139.508 541.401 C 139.508 556.052 135.721 557.28 124.013 557.28'), angle: 0, labels: [{ text: 'OK', place: 'on', size: 'small' }], scan: 51, scanFrom: 133 },
  { name: 'WatchAMovie', src: 'printed', kind: 'screen', shape: traced('M 156.669 88.987 C 145.297 88.987 133.529 88.987 133.529 78.766 C 133.529 68.545 145.297 68.545 156.669 68.545 C 168.051 68.545 179.816 68.545 179.816 78.766 C 179.816 88.987 168.051 88.987 156.669 88.987'), angle: 0, marks: ['M 153.352 83.179 L 162.391 83.179 L 162.391 79.685 L 153.352 79.685 Z M 151.76 84.397 L 151.76 77.857 L 163.497 77.857 L 163.497 84.397 Z M 151.76 84.397', 'M 153.465 72.536 L 153.717 72.639 L 154.168 74.26 L 153.072 73.838 Z M 160.763 75.327 L 161.895 75.759 L 162.401 77.399 L 161.23 76.948 Z M 156.885 75.291 L 155.77 74.869 L 155.319 73.248 L 156.434 73.68 Z M 158.036 74.289 L 159.161 74.711 L 159.619 76.339 L 158.494 75.91 Z M 152.772 70.991 L 151.666 74.589 L 163.348 79.047 L 163.525 78.466 L 164.454 75.44 Z M 152.772 70.991'], labels: [{ text: 'Watch a Movie', place: 'below', size: 'small' }], scan: 1, scanFrom: 't-600-family-runs-u' },
  { name: 'WatchTV', src: 'printed', kind: 'screen', shape: traced('M 91.345 88.987 C 79.972 88.987 68.207 88.987 68.207 78.766 C 68.207 68.545 79.972 68.545 91.345 68.545 C 102.729 68.545 114.485 68.545 114.485 78.766 C 114.485 88.987 102.729 88.987 91.345 88.987'), angle: 0, marks: ['M 85.987 81.1 L 95.467 81.1 L 95.467 74.814 L 85.987 74.814 Z M 83.992 73.596 L 97.462 73.596 L 97.462 82.316 L 83.992 82.316 Z M 83.992 73.596', 'M 91.683 84.697 L 89.21 84.697 L 89.21 81.661 L 91.683 81.661 Z M 91.683 84.697', 'M 92.798 85.306 L 88.095 85.306 L 88.095 83.788 L 92.798 83.788 Z M 92.798 85.306'], labels: [{ text: 'Watch TV', place: 'below', size: 'small' }], scan: 5, scanFrom: 't-600-family-runs-u' },
  { name: 'MoreActivities', src: 'printed', kind: 'screen', shape: traced('M 188.042 123.049 C 176.67 123.049 164.902 123.049 164.902 112.828 C 164.902 102.616 176.67 102.616 188.042 102.616 C 199.424 102.616 211.189 102.616 211.189 112.828 C 211.189 123.049 199.424 123.049 188.042 123.049'), angle: 0, marks: ['M 186.289 105.839 L 185.831 106.365 L 189.251 109.962 L 191.901 109.511 L 190.776 111.993 L 192.436 114.485 L 189.277 113.362 L 186.553 116.576 L 186.853 112.49 L 183.478 111.142 L 186.486 109.859 L 186.946 105.933 L 186.289 105.839 L 185.831 106.365 L 186.289 105.839 L 185.634 105.746 L 185.27 108.808 L 179.694 111.18 L 185.447 113.485 L 184.922 120.651 L 189.671 115.039 L 195.93 117.26 L 192.323 111.844 L 194.244 107.638 L 189.699 108.405 L 185.802 104.312 L 185.634 105.746 Z M 186.289 105.839'], labels: [{ text: 'More Activities', place: 'below', size: 'small' }], scan: 4, scanFrom: 't-600-family-runs-u' },
  { name: 'ListenToMusic', src: 'printed', kind: 'screen', shape: traced('M 59.972 123.049 C 48.599 123.049 36.834 123.049 36.834 112.828 C 36.834 102.616 48.599 102.616 59.972 102.616 C 71.356 102.616 83.112 102.616 83.112 112.828 C 83.112 123.049 71.356 123.049 59.972 123.049'), angle: 0, marks: ['M 55.916 107.206 L 64.497 107.206 L 64.497 116.483 L 63.111 116.631 L 63.111 110.7 L 57.302 110.7 L 57.302 115.264 L 55.916 115.574 Z M 55.916 107.206', 'M 57.331 115.526 C 57.331 114.468 56.3 113.614 55.026 113.614 C 53.763 113.614 52.731 114.468 52.731 115.526 C 52.731 116.583 53.763 117.437 55.026 117.437 C 56.3 117.437 57.331 116.583 57.331 115.526', 'M 64.497 116.483 C 64.497 115.423 63.466 114.571 62.192 114.571 C 60.928 114.571 59.897 115.423 59.897 116.483 C 59.897 117.54 60.928 118.391 62.192 118.391 C 63.466 118.391 64.497 117.54 64.497 116.483'], labels: [{ text: 'Listen to Music', place: 'below', size: 'small' }], scan: 7, scanFrom: 't-600-family-runs-u' },
  { name: 'ScreenPrev', src: 'printed', kind: 'screen', shape: traced('M 68.919 346.606 C 59.027 346.606 48.806 346.606 48.806 335.963 C 48.806 325.322 59.027 325.322 68.919 325.322 C 78.812 325.322 89.033 325.322 89.033 335.963 C 89.033 346.606 78.812 346.606 68.919 346.606'), angle: 0, marks: ['M 63.665 336.675 L 72.526 340.018 L 72.526 333.329 Z M 63.665 336.675'] },
  { name: 'ScreenNext', src: 'printed', kind: 'screen', shape: traced('M 179.104 346.606 C 169.212 346.606 158.993 346.606 158.993 335.963 C 158.993 325.322 169.212 325.322 179.104 325.322 C 188.987 325.322 199.218 325.322 199.218 335.963 C 199.218 346.606 188.987 346.606 179.104 346.606'), angle: 0, marks: ['M 184.351 336.675 L 175.497 340.018 L 175.497 333.329 Z M 184.351 336.675'] },
  { name: 'Number0', src: 'catalogue', kind: 'keypad', shape: traced('M 124.013 911.528 C 110.475 911.528 106.185 910.984 106.185 899.772 C 106.185 888.587 110.765 888.014 124.013 888.014 C 136.368 888.014 141.829 888.494 141.829 899.772 C 141.829 911.07 136.687 911.528 124.013 911.528'), angle: 0, labels: [{ text: '0', place: 'on' }], scan: 20, scanFrom: 133 },
  { name: 'Number6', src: 'catalogue', kind: 'keypad', shape: traced('M 177.521 829.606 C 164.847 829.606 159.703 829.155 159.703 817.857 C 159.703 806.579 165.166 806.101 177.521 806.101 C 190.769 806.101 195.349 806.672 195.349 817.857 C 195.349 829.071 191.069 829.606 177.521 829.606'), angle: 0, labels: [{ text: '6', place: 'on' }, { text: 'mno', place: 'below', size: 'small' }], scan: 37, scanFrom: 133 },
  { name: 'Number9', src: 'catalogue', kind: 'keypad', shape: traced('M 177.531 870.965 C 164.847 870.965 159.703 870.514 159.703 859.219 C 159.703 847.938 165.166 847.461 177.531 847.461 C 190.769 847.461 195.349 848.031 195.349 859.219 C 195.349 870.431 191.069 870.965 177.531 870.965'), angle: 0, labels: [{ text: '9', place: 'on' }, { text: 'wxyz', place: 'below', size: 'small' }], scan: 45, scanFrom: 133 },
  { name: 'Number5', src: 'catalogue', kind: 'keypad', shape: traced('M 124.013 830.422 C 110.475 830.422 106.185 829.887 106.185 818.663 C 106.185 807.488 110.765 806.917 124.013 806.917 C 136.368 806.917 141.829 807.394 141.829 818.663 C 141.829 829.971 136.687 830.422 124.013 830.422'), angle: 0, labels: [{ text: '5', place: 'on' }, { text: 'jkl', place: 'below', size: 'small' }], scan: 48, scanFrom: 133 },
  { name: 'Number3', src: 'catalogue', kind: 'keypad', shape: traced('M 177.68 789.221 C 165.005 789.221 159.863 788.772 159.863 777.465 C 159.863 766.193 165.324 765.716 177.68 765.716 C 190.927 765.716 195.508 766.28 195.508 777.465 C 195.508 788.676 191.227 789.221 177.68 789.221'), angle: 0, labels: [{ text: '3', place: 'on' }, { text: 'def', place: 'below', size: 'small' }], scan: 39, scanFrom: 133 },
  { name: 'Number4', src: 'catalogue', kind: 'keypad', shape: traced('M 70.492 829.606 C 56.957 829.606 52.674 829.071 52.674 817.857 C 52.674 806.672 57.257 806.101 70.492 806.101 C 82.85 806.101 88.311 806.579 88.311 817.857 C 88.311 829.155 83.167 829.606 70.492 829.606'), angle: 0, labels: [{ text: '4', place: 'on' }, { text: 'ghi', place: 'below', size: 'small' }], scan: 17, scanFrom: 133 },
  { name: 'Number7', src: 'catalogue', kind: 'keypad', shape: traced('M 70.492 870.965 C 56.957 870.965 52.674 870.431 52.674 859.219 C 52.674 848.031 57.247 847.461 70.492 847.461 C 82.85 847.461 88.311 847.938 88.311 859.219 C 88.311 870.514 83.167 870.965 70.492 870.965'), angle: 0, labels: [{ text: '7', place: 'on' }, { text: 'pqrs', place: 'below', size: 'small' }], scan: 18, scanFrom: 133 },
  { name: 'Number1', src: 'catalogue', kind: 'keypad', shape: traced('M 70.334 789.221 C 56.796 789.221 52.516 788.676 52.516 777.465 C 52.516 766.28 57.096 765.716 70.334 765.716 C 82.69 765.716 88.15 766.193 88.15 777.465 C 88.15 788.772 83.009 789.221 70.334 789.221'), angle: 0, labels: [{ text: '1', place: 'on' }], scan: 24, scanFrom: 133 },
  { name: 'Number2', src: 'catalogue', kind: 'keypad', shape: traced('M 124.013 789.868 C 110.475 789.868 106.194 789.333 106.194 778.119 C 106.194 766.934 110.765 766.363 124.013 766.363 C 136.368 766.363 141.829 766.841 141.829 778.119 C 141.829 789.417 136.687 789.868 124.013 789.868'), angle: 0, labels: [{ text: '2', place: 'on' }, { text: 'abc', place: 'below', size: 'small' }], scan: 47, scanFrom: 133 },
  { name: 'Number8', src: 'catalogue', kind: 'keypad', shape: traced('M 124.013 872.184 C 110.475 872.184 106.194 871.649 106.194 860.435 C 106.194 849.25 110.765 848.679 124.013 848.679 C 136.368 848.679 141.829 849.156 141.829 860.435 C 141.829 871.733 136.687 872.184 124.013 872.184'), angle: 0, labels: [{ text: '8', place: 'on' }, { text: 'tuv', place: 'below', size: 'small' }], scan: 53, scanFrom: 133 },
  { name: 'Help', src: 'printed', kind: 'screen', shape: traced('M 124.013 121.979 C 114.072 121.979 103.796 121.979 103.796 111.76 C 103.796 101.539 114.072 101.539 124.013 101.539 C 133.941 101.539 144.218 101.539 144.218 111.76 C 144.218 121.979 133.941 121.979 124.013 121.979'), angle: 0, labels: [{ text: 'Help', place: 'on' }], scan: 3, scanFrom: 333 },
  { name: 'PrevChannel', src: 'catalogue', kind: 'keypad', shape: traced('M 161.859 618.304 C 150.129 618.304 145.371 617.872 145.371 606.884 C 145.371 595.931 150.429 595.473 161.859 595.473 C 174.101 595.473 178.337 596.018 178.337 606.884 C 178.337 617.788 174.375 618.304 161.859 618.304'), angle: 0, marks: ['M 166.084 604.016 L 161.343 604.016 L 161.343 602.255 L 154.916 604.728 L 161.343 607.193 L 161.343 605.601 L 166.084 605.601 C 168.715 605.601 168.763 609.563 166.084 609.563 L 155.009 609.563 L 155.009 611.313 L 166.084 611.313 C 170.655 611.313 170.233 604.016 166.084 604.016'], scan: 43, scanFrom: 133 },
  { name: 'VolumeMute', src: 'catalogue', kind: 'keypad', shape: traced('M 86.165 618.304 C 73.641 618.304 69.677 617.788 69.677 606.884 C 69.677 596.018 73.922 595.473 86.165 595.473 C 97.594 595.473 102.643 595.931 102.643 606.884 C 102.643 617.872 97.885 618.304 86.165 618.304'), angle: 0, marks: ['M 87.731 608.419 L 85.613 610.378 L 87.731 612.673 Z M 87.731 608.419', 'M 87.731 601.788 L 84.424 605.337 L 81.829 605.337 L 81.829 609.085 L 82.709 609.085 L 87.731 604.457 Z M 87.731 601.788', 'M 91.544 602.133 L 81.21 611.661 L 81.922 612.599 L 92.254 603.061 Z M 91.544 602.133'], scan: 16, scanFrom: 133 },
  { name: 'ScreenLowerLeft', src: 'printed', kind: 'screen', shape: traced('M 35.512 279.679 C 25.471 279.679 25.471 269.806 25.471 261.084 C 25.471 252.374 25.471 242.488 35.512 242.488 C 45.566 242.488 45.566 252.374 45.566 261.084 C 45.566 269.806 45.566 279.679 35.512 279.679'), angle: 0, marks: ['M 36.421 255.323 C 36.769 257.75 36.769 261.712 36.421 264.139 C 36.076 266.557 35.467 266.557 35.064 264.139 C 34.651 261.712 34.651 257.75 35.064 255.323 C 35.467 252.906 36.076 252.906 36.421 255.323'], zone: 3, scan: 9, scanFrom: 't-600-family-runs-u' },
  { name: 'ScreenUpperLeft', src: 'printed', kind: 'screen', shape: traced('M 35.512 233.15 C 25.471 233.15 25.471 223.267 25.471 214.554 C 25.471 205.842 25.471 195.959 35.512 195.959 C 45.566 195.959 45.566 205.842 45.566 214.554 C 45.566 223.267 45.566 233.15 35.512 233.15'), angle: 0, marks: ['M 35.87 210.918 C 36.215 213.345 36.215 217.307 35.87 219.734 C 35.522 222.152 34.913 222.152 34.51 219.734 C 34.097 217.307 34.097 213.345 34.51 210.918 C 34.913 208.504 35.522 208.504 35.87 210.918'], zone: 1, scan: 8, scanFrom: 't-600-family-runs-u' },
  { name: 'ScreenLowerRight', src: 'printed', kind: 'screen', shape: traced('M 212.501 279.679 C 202.46 279.679 202.46 269.806 202.46 261.084 C 202.46 252.374 202.46 242.488 212.501 242.488 C 222.545 242.488 222.545 252.374 222.545 261.084 C 222.545 269.806 222.545 279.679 212.501 279.679'), angle: 0, marks: ['M 211.592 255.323 C 211.247 257.75 211.247 261.712 211.592 264.139 C 211.94 266.557 212.556 266.557 212.959 264.139 C 213.362 261.712 213.362 257.75 212.959 255.323 C 212.556 252.906 211.94 252.906 211.592 255.323'], zone: 4, scan: 34, scanFrom: 't-600-family-runs-u' },
  { name: 'ScreenUpperRight', src: 'printed', kind: 'screen', shape: traced('M 212.501 233.15 C 202.46 233.15 202.46 223.267 202.46 214.554 C 202.46 205.832 202.46 195.959 212.501 195.959 C 222.545 195.959 222.545 205.832 222.545 214.554 C 222.545 223.267 222.545 233.15 212.501 233.15'), angle: 0, marks: ['M 212.146 210.918 C 211.799 213.345 211.799 217.307 212.146 219.734 C 212.492 222.152 213.11 222.152 213.513 219.734 C 213.916 217.307 213.916 213.345 213.513 210.918 C 213.11 208.504 212.492 208.504 212.146 210.918'], zone: 2, scan: 2, scanFrom: 't-600-family-runs-u' },
  { name: 'NumberPlus', src: 'catalogue', kind: 'keypad', shape: traced('M 78.428 909.44 C 68.329 909.44 65.135 908.811 65.135 895.679 C 65.135 882.582 68.545 881.915 78.428 881.915 C 88.282 881.915 91.731 883.04 91.731 895.679 C 91.731 908.315 88.282 909.44 78.428 909.44'), angle: 0, marks: ['M 80.488 899.688 L 80.488 897.017 L 78.035 897.017 L 78.035 895.173 L 80.488 895.173 L 80.488 892.511 L 82.119 892.511 L 82.119 895.173 L 84.572 895.173 L 84.572 897.017 L 82.119 897.017 L 82.119 899.688 Z M 80.488 899.688', 'M 76.394 896.194 C 76.394 894.957 75.485 893.954 74.37 893.954 C 73.248 893.954 72.339 894.957 72.339 896.194 C 72.339 897.42 73.248 898.422 74.37 898.422 C 75.485 898.422 76.394 897.42 76.394 896.194'], labels: [{ text: 'clear', place: 'below', size: 'small' }], scan: 19, scanFrom: 133 },
  { name: 'Enter', src: 'printed', kind: 'keypad', shape: traced('M 169.586 909.44 C 159.741 909.44 156.295 908.315 156.295 895.679 C 156.295 883.04 159.741 881.915 169.586 881.915 C 179.471 881.915 182.888 882.582 182.888 895.679 C 182.888 908.811 179.694 909.44 169.586 909.44'), angle: 0, labels: [{ text: 'E', place: 'on' }, { text: 'enter', place: 'below', size: 'small' }], scan: 54, scanFrom: 't-665-columns-u' },
  { name: 'Blue', src: 'catalogue', kind: 'keypad', shape: traced('M 192.858 468.108 C 184.754 468.108 176.37 468.108 176.37 459.311 C 176.37 450.515 184.754 450.515 192.858 450.515 C 200.961 450.515 209.336 450.515 209.336 459.311 C 209.336 468.108 200.961 468.108 192.858 468.108'), angle: 0, icon: 'bar', accent: '#3b6fd4', scan: 29, scanFrom: 133 },
  { name: 'Yellow', src: 'catalogue', kind: 'keypad', shape: traced('M 147.741 468.108 C 139.637 468.108 131.253 468.108 131.253 459.311 C 131.253 450.515 139.637 450.515 147.741 450.515 C 155.844 450.515 164.219 450.515 164.219 459.311 C 164.219 468.108 155.844 468.108 147.741 468.108'), angle: 0, icon: 'bar', accent: '#d9c22b', scan: 28, scanFrom: 133 },
  { name: 'Green', src: 'catalogue', kind: 'keypad', shape: traced('M 100.283 468.108 C 92.179 468.108 83.795 468.108 83.795 459.311 C 83.795 450.515 92.179 450.515 100.283 450.515 C 108.386 450.515 116.761 450.515 116.761 459.311 C 116.761 468.108 108.386 468.108 100.283 468.108'), angle: 0, icon: 'bar', accent: '#2f9e44', scan: 49, scanFrom: 133 },
  { name: 'Red', src: 'catalogue', kind: 'keypad', shape: traced('M 55.158 468.108 C 47.055 468.108 38.68 468.108 38.68 459.311 C 38.68 450.515 47.055 450.515 55.158 450.515 C 63.262 450.515 71.646 450.515 71.646 459.311 C 71.646 468.108 63.262 468.108 55.158 468.108'), angle: 0, icon: 'bar', accent: '#d23c3c', scan: 13, scanFrom: 133 },
  { name: 'AllOff', src: 'printed', kind: 'keypad', shape: traced('M 52.309 55.993 C 48.712 55.993 45.779 52.77 45.779 48.818 L 45.779 42.419 C 45.779 38.465 48.712 35.244 52.309 35.244 L 58.127 35.244 C 61.734 35.244 64.665 38.465 64.665 42.419 L 64.665 48.818 C 64.665 52.77 61.734 55.993 58.127 55.993 Z M 52.309 55.993'), angle: 0, marks: ['M 56.367 41.52 L 56.367 42.793 C 57.94 43.338 59.082 44.93 59.082 46.832 C 59.082 49.182 57.35 51.093 55.214 51.093 C 53.077 51.093 51.336 49.182 51.336 46.832 C 51.336 44.93 52.487 43.338 54.062 42.793 L 54.062 41.52 C 51.87 42.1 50.23 44.254 50.23 46.832 C 50.23 49.856 52.47 52.312 55.214 52.312 C 57.959 52.312 60.197 49.856 60.197 46.832 C 60.197 44.254 58.559 42.1 56.367 41.52', 'M 55.758 39.421 L 54.672 39.421 L 54.672 45.659 L 55.758 45.659 Z M 55.758 39.421'], labels: [{ text: 'All Off', place: 'below', size: 'small' }], scan: 6, scanFrom: 't-600-family-runs-u' },
];

export const H600: Model = {
  id: 'h600',
  label: 'Harmony 600',
  skins: [71, 73],
  architecture: 14,
  width: 248.016,
  height: CASE_HEIGHT,
  case: 'M 124.013 1000 C 100.405 1000 80.049 990.707 63.494 972.373 C 40.469 946.873 24.665 904.108 16.524 845.288 C 10.06 798.626 10.379 755.001 10.502 738.568 C 10.509 736.799 10.518 735.326 10.518 734.185 C 10.518 723.477 11.279 701.986 12.159 677.115 C 13.61 636.336 15.418 585.581 14.399 563.959 C 13.929 554.085 12.6 536.885 10.905 515.115 C 6.566 459.114 0 374.485 0 309.002 C 0 220.933 8.207 92.611 13.854 42.961 C 15.082 32.189 22.689 15.111 33.798 11.036 C 45.453 6.772 80.253 0 124.013 0 C 167.77 0 202.561 6.772 214.226 11.036 C 225.327 15.111 232.941 32.189 234.159 42.961 C 239.809 92.611 248.016 220.933 248.016 309.002 C 248.016 374.485 241.457 459.114 237.112 515.115 C 235.416 536.885 234.085 554.085 233.627 563.959 C 232.605 585.581 234.404 636.336 235.855 677.115 C 236.735 701.986 237.505 723.477 237.505 734.185 C 237.505 735.326 237.505 736.808 237.524 738.578 C 237.634 755.001 237.953 798.626 231.5 845.288 C 223.358 904.118 207.556 946.873 184.529 972.373 C 167.976 990.707 147.618 1000 124.013 1000',
  regions: REGIONS,
  rockers: ROCKERS,
  // The glass rectangle, and the raster arch 14 draws into it.
  screen: { x: 71.253, y: 176.521, w: 105.52, h: 122.018, pixels: { width: 128, height: 128 }, touch: false },
  keys: KEYS,
  nameplate: { text: 'Harmony 600', place: 'on', x: 124, y: 940, size: 'small' },
};
