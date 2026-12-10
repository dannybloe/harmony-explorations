# Harmony 555: keys

**The Harmony 555 has the [Harmony 525's](../harmony-525/keys.md) face with two keys more**, 52 in all. The
two pills below Exit and Menu, which print Mute and Prev on the 525, print Sound and Picture on the
555;[^x-forum-table] and Mute and Prev are each a small round key of their own, on the case below the ends of the
volume and channel band, either side of Glow and above the number pad.[^x-manual][^x-forum-table] Two more
differences in the printing: `* clear` and `# enter` are printed on the face of their keys where the 525 prints
the second word below the key, and the four colour keys carry a bar with round ends where the 525 carries a
dot.[^x-manual][^x-forum-table]

The drawing, [`reference/silhouettes/h555.svg`](../../silhouettes/h555.svg), is generated from
`packages/silhouettes/src/models/h555.ts`. It takes every shape of the 525's drawing, because the line drawing of
the face in the 555's manual is the same drawing as the 525's, shape for shape, with the two round keys added; the
two round keys are the manual's own.[^x-manual] Its words and symbols are read off a photograph, as the 525's
are.[^x-forum-table]

**The sources disagree in three places**, and the drawing follows the photograph on the printing and the manual on
the shapes:

* The manual's drawing prints a crossed out speaker and a return arrow on the two pills where the photograph shows
  Sound and Picture.[^x-manual][^x-forum-table]
* The manual's drawing prints Menu and Info over Exit and Guide, where the photograph shows the 525's Guide and
  Info over Exit and Menu.[^x-manual][^x-forum-table]
* The photograph puts the two round keys five to six units further in from the case edge than the manual's
  drawing does, on a case 260 units wide, and about a fifth larger across, while its number pad lands on the
  drawing's to within three units.[^x-manual][^x-forum-table]

**No key carries a scan code**, nor the Harmony 525's four soft key candidates: those are read in the 525's
firmware, and the 555 runs an application of its own and has two keys the 525 does not, so its keypad matrix is
not taken to be the 525's.[^unchecked] Sound and Picture have no known code.[^unchecked]

## Every key on the drawing

<!-- generated:keys -->
52 keys on the drawing `h555`, 46 on the keypad and 6 that the screen speaks for. None carries a scan code.

| key | kind | name from | scan code | code known from | screen zone | printed on or beside it |
|---|---|---|---|---|---|---|
| `Activities` | keypad | printed | not measured |  |  | Activities |
| `AllOff` | keypad | printed | not measured |  |  |  |
| `Blue` | keypad | printed | not measured |  |  |  |
| `ChannelDown` | keypad | printed | not measured |  |  |  |
| `ChannelUp` | keypad | printed | not measured |  |  |  |
| `Devices` | keypad | printed | not measured |  |  | Devices |
| `DirectionDown` | keypad | printed | not measured |  |  |  |
| `DirectionLeft` | keypad | printed | not measured |  |  |  |
| `DirectionRight` | keypad | printed | not measured |  |  |  |
| `DirectionUp` | keypad | printed | not measured |  |  |  |
| `Exit` | keypad | printed | not measured |  |  | Exit |
| `FastForward` | keypad | printed | not measured |  |  | Fwd |
| `Glow` | keypad | printed | not measured |  |  | Glow |
| `Green` | keypad | printed | not measured |  |  |  |
| `Guide` | keypad | printed | not measured |  |  | Guide |
| `Hash` | keypad | printed | not measured |  |  | #, enter |
| `Help` | keypad | printed | not measured |  |  | Help |
| `Info` | keypad | printed | not measured |  |  | Info |
| `Menu` | keypad | printed | not measured |  |  | Menu |
| `Number0` | keypad | printed | not measured |  |  | 0 |
| `Number1` | keypad | printed | not measured |  |  | 1 |
| `Number2` | keypad | printed | not measured |  |  | 2, abc |
| `Number3` | keypad | printed | not measured |  |  | 3, def |
| `Number4` | keypad | printed | not measured |  |  | 4, ghi |
| `Number5` | keypad | printed | not measured |  |  | 5, jkl |
| `Number6` | keypad | printed | not measured |  |  | 6, mno |
| `Number7` | keypad | printed | not measured |  |  | 7, pqrs |
| `Number8` | keypad | printed | not measured |  |  | 8, tuv |
| `Number9` | keypad | printed | not measured |  |  | 9, wxyz |
| `Pause` | keypad | printed | not measured |  |  | Pause |
| `Picture` | keypad | printed | not measured |  |  | Picture |
| `Play` | keypad | printed | not measured |  |  | Play |
| `PrevChannel` | keypad | printed | not measured |  |  | Prev |
| `Record` | keypad | printed | not measured |  |  | Rec |
| `Red` | keypad | printed | not measured |  |  |  |
| `Rewind` | keypad | printed | not measured |  |  | Rew |
| `Select` | keypad | printed | not measured |  |  | OK |
| `SkipBack` | keypad | printed | not measured |  |  | Replay |
| `SkipForward` | keypad | printed | not measured |  |  | Skip |
| `Sound` | keypad | printed | not measured |  |  | Sound |
| `Star` | keypad | printed | not measured |  |  | *, clear |
| `Stop` | keypad | printed | not measured |  |  | Stop |
| `VolumeDown` | keypad | printed | not measured |  |  |  |
| `VolumeMute` | keypad | printed | not measured |  |  | Mute |
| `VolumeUp` | keypad | printed | not measured |  |  |  |
| `Yellow` | keypad | printed | not measured |  |  |  |
| `ScreenNext` | screen | printed | not measured |  |  |  |
| `ScreenPrev` | screen | printed | not measured |  |  |  |
| `SoftLowerLeft` | screen | printed | not measured |  | 3 |  |
| `SoftLowerRight` | screen | printed | not measured |  | 4 |  |
| `SoftUpperLeft` | screen | printed | not measured |  | 1 |  |
| `SoftUpperRight` | screen | printed | not measured |  | 2 |  |

Generated from `packages/silhouettes/src/models/h555.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## Not checked

* Which of the manual's drawing and the photograph has the round keys' place and size right.[^unchecked]
* Any scan code, measured on a 555, and the keypad matrix in the 555's own firmware.[^unchecked]

[^x-forum-table]: Stated by a third party. [The comparison table](https://www.harmony-remote-forum.de/harmony_compare.php)
[^x-manual]: Stated by Logitech, in the manual. [The Harmony 555 user manual](https://www.manualslib.com/manual/753770/Logitech-Harmony-555.html)
[^unchecked]: Not checked.
