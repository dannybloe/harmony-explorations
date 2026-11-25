/**
 * The generated SVG, and the contract it makes with whatever draws it.
 *
 * Two of these carry real weight. The checked in file has to be what the generator produces, so a hand
 * edit fails the suite instead of surviving as a second source. And no shape may carry a colour that
 * is not one of the documented defaults, because a colour baked into a shape is the one part the
 * interface cannot reach.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { DETAIL, LAYERS, MODELS, toSvg } from '../src/index.ts';
import { DEFAULTS, elementId } from '../src/svg.ts';
import { proves } from '@freeharmony-sdk/testkit/proof';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const drawn = Object.entries(MODELS);

test('the checked in drawing is what the generator produces', () => {
  for (const [id, model] of drawn) {
    const path = join(REPO, 'reference', 'silhouettes', `${id}.svg`);
    const onDisk = readFileSync(path, 'utf8');
    assert.equal(onDisk, toSvg(model),
      `${id}.svg differs from the generator: run make silhouettes rather than editing it`);
    assert.match(onDisk, /GENERATED FILE\. Do not edit\./);
  }
});

test('every drawing on one page clips to its own regions, because a reference resolves to the first id', () => {
  // Every drawing, at every detail level, is one document here, which is what the bench preview and an
  // interface showing two remotes both are. A url(#id) in a drawing must name an id that drawing defines,
  // and no id a reference can reach may be defined by two drawings. The control: with the model's id
  // dropped from the clip ids this fails at once, the Harmony 300's two printings defining one case clip.
  const definedBy = new Map<string, string>();
  let references = 0;
  for (const [id, model] of drawn) {
    const svg = toSvg(model);
    const defined = new Set([...svg.matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1]!));
    for (const ref of svg.matchAll(/url\(#([^)]+)\)/g)) {
      references += 1;
      assert.ok(defined.has(ref[1]!), `${id} refers to ${ref[1]} and does not define it`);
    }
    for (const clip of defined) {
      assert.equal(definedBy.get(clip), undefined, `${clip} is defined by ${definedBy.get(clip)} and ${id}`);
      definedBy.set(clip, id);
    }
  }
  assert.ok(references > 0, 'no drawing refers to a clip region, so this test reads nothing');
});

test('every colour in the file is a documented default', () => {
  const allowed = new Set<string>(Object.values(DEFAULTS).filter((v) => v.startsWith('#')));
  for (const [id, model] of drawn) {
    const svg = toSvg(model);
    for (const m of svg.matchAll(/#[0-9a-fA-F]{3,8}/g)) {
      const colour = m[0]!;
      // A key may state the colour of its own marking where that colour is the button's identity, and
      // the teletext keys are the only case. Those colours are on the key, so they are checked against
      // the model rather than against the palette.
      const fromAKey = model.keys.some((k) => k.accent === colour);
      assert.ok(allowed.has(colour) || fromAKey,
        `${id}: ${colour} is neither a default nor a key's stated accent`);
    }
  }
});

test('every fill and stroke can be replaced from outside', () => {
  for (const [id, model] of drawn) {
    const svg = toSvg(model);
    /**
     * Each colour appears twice by design: as the fallback inside `var()` and as a presentation
     * attribute, which is what a renderer with no support for custom properties falls back to.
     *
     * **The fallback is the half this test was missing**, and the comment above claimed it while the
     * body only checked for `var(`. The defaults were declared in a `.silhouette` rule instead, on the
     * drawing's own root, which beats anything a host sets on an ancestor: so `--key-fill` on a wrapper
     * did nothing and the same property on a key group worked. Per key colouring is the case that gets
     * exercised, so the gap survived. Two claims now, and the second is what makes the title true: no
     * rule may declare a custom property, and every `var()` has to carry its default.
     */
    for (const m of svg.matchAll(/<style>([\s\S]*?)<\/style>/g)) {
      const block = m[1]!;
      assert.doesNotMatch(block, /^\s*--[a-z-]+\s*:/m,
        `${id}: a custom property is declared, so an override from an ancestor loses`);
      assert.doesNotMatch(block, /\{[^}]*--[a-z-]+\s*:/,
        `${id}: a custom property is declared inside a rule`);
      for (const line of block.split('\n')) {
        const decl = line.match(/(?:^|[\s{])(fill|stroke|font-family):\s*([^;]+);/);
        if (decl === null) continue;
        const value = decl[2]!.trim();
        if (value === 'none') continue;
        assert.ok(value.startsWith('var('),
          `${id}: ${decl[1]} is ${value}, which the interface cannot override`);
        assert.match(value, /^var\(--[a-z-]+,\s*\S/,
          `${id}: ${decl[1]} reads ${value} with no default, so the file cannot stand alone`);
      }
    }
  }
});

test('an element id is the name in kebab case', () => {
  // `k-screenupperleft` was what a plain lowercase gave, and it is unreadable in a stylesheet.
  assert.equal(elementId('VolumeMute'), 'k-volume-mute');
  assert.equal(elementId('ScreenUpperLeft'), 'k-screen-upper-left');
  assert.equal(elementId('Number4'), 'k-number4');
  // Two adjacent capitals: the single rule gave `k-watch-amovie`.
  assert.equal(elementId('WatchAMovie'), 'k-watch-a-movie');
  assert.equal(elementId('Help'), 'k-help');
  for (const [id, model] of drawn) {
    const ids = model.keys.map((k) => elementId(k.name));
    assert.equal(new Set(ids).size, ids.length, `${id}: two keys share an element id`);
    for (const one of ids) assert.match(one, /^k-[a-z0-9-]+$/);
  }
});

test('a key is addressable by name, kind, provenance and code', () => {
  proves(43, ['harmony-touch']);
  for (const [id, model] of drawn) {
    const svg = toSvg(model);
    for (const key of model.keys) {
      assert.match(svg, new RegExp(`data-name="${key.name}"`), `${id}: ${key.name} is not addressable`);
    }
    // The two halves of one moulding are separate groups, which is what lets the interface light up
    // ChannelUp without ChannelDown. Asserted because it is the requirement, not a side effect.
    for (const rocker of model.rockers ?? []) {
      for (const name of rocker.keys) {
        assert.match(svg, new RegExp(`<g class="key-group" id="${elementId(name)}"`),
          `${id}: ${name} has no group of its own`);
      }
    }
    assert.match(svg, /data-kind="keypad"/);
    assert.match(svg, /data-src="(catalogue|printed)"/);
  }
});

test('every layer is present and named', () => {
  for (const [id, model] of drawn) {
    const svg = toSvg(model);
    for (const layer of LAYERS) {
      if (layer === 'screen' && model.screen === undefined) continue;
      assert.match(svg, new RegExp(`class="layer-${layer}"`), `${id}: no ${layer} layer`);
    }
  }
});

test('a detail level leaves out what it says it leaves out', () => {
  for (const [id, model] of drawn) {
    const thumb = toSvg(model, { layers: DETAIL.thumbnail });
    assert.doesNotMatch(thumb, /class="layer-text"/, `${id}: a thumbnail still carries text`);
    assert.doesNotMatch(thumb, /class="layer-icons"/, `${id}: a thumbnail still carries symbols`);
    assert.match(thumb, /class="layer-keys"/);
    /**
     * And what it leaves out was really there, counted per element rather than as a share of the file.
     *
     * This was a byte ratio, stated per model, and it was a fossil: it read 0.751 on the Harmony 525
     * the day it was measured and 0.733 a day later, because stating a mark's size and adding the
     * letter groups under the digits grew the text layer. Nothing was wrong either time, so the number
     * only ever recorded when it was last restamped.
     *
     * A count of elements is the claim that was wanted. It moves when a key gains or loses a marking,
     * which is a real change and shows up in the diff, and it fails on the bug this drawing has already
     * had twice: regenerating a model from an extraction and silently dropping every symbol.
     */
    const PRINTING: Readonly<Record<string, { text: number; marks: number; keys: number }>> = {
      // The 350's 44 plus Power, the second line of TV Input, A to D, Replay, Skip, Record and Stop; the
      // symbols are the same parts, so the marks are the 350's 41.
      h300: { text: 54, marks: 41, keys: 55 },
      // The European printing: the 350's 44 plus Power, the second line of TV Input, Replay, Skip, Record,
      // Stop and the word Teletext, less one favourite number: the Teletext key prints none and the key
      // printing 3 is the 350's favourite 5, so no favourite prints 5. The 350's 41 symbols and the teletext
      // glyph's two parts.
      h300eu: { text: 50, marks: 43, keys: 55 },
      h350: { text: 44, marks: 41, keys: 55 },
      // The 525's printing less the words Mute and Prev, which become the mute and back symbols, two parts each.
      h515: { text: 42, marks: 40, keys: 50 },
      h525: { text: 44, marks: 36, keys: 50 },
      // The 525's 44 with Sound and Picture where it prints Mute and Prev, and Mute and Prev again beside the
      // two round keys: 46. The marks are the 525's 36, a bar on each colour key in place of a dot, one part each.
      h555: { text: 46, marks: 36, keys: 52 },
      h600: { text: 37, marks: 56, keys: 54 },
      // The 600's printing with only the nameplate's number changed.
      h650: { text: 37, marks: 56, keys: 54 },
      h700: { text: 37, marks: 56, keys: 54 },
      // The 700's printing, so the 600's, with only the nameplate's number changed.
      h665: { text: 37, marks: 56, keys: 54 },
      // Off, Activities, Help, Glow, Device, Media, Mute, Prev, OK, the Menu row's four, the eight transport
      // words, the 21 numerals, letter groups and words of the digits, Vol, Ch and the nameplate. The marks:
      // the power ring's two parts, eight dots beside the screen, the two paging arrows at four parts each,
      // two plus and two minus marks, four colour dots, four pad triangles, the transport block's 15 parts,
      // and Clear's plus and 0's space mark.
      h885: { text: 45, marks: 47, keys: 55 },
      // The 885's printing with another nameplate, so the same 45 words; the 885's marks less its four colour
      // dots and plus the two chevrons, one stroke each.
      h880: { text: 45, marks: 45, keys: 53 },
      // The 885's 45 words with SOUND and PICTURE on the band's end keys where the 885 prints MUTE and PREV,
      // and MUTE and PREV again on the band's foot: 47. Its marks are the 885's less the four colour dots and
      // plus the two triangles, one part each. The 890 Pro's printing differs in the nameplate alone.
      h880pro: { text: 47, marks: 45, keys: 55 },
      h890pro: { text: 47, marks: 45, keys: 55 },
      // Activities, Devices, Help, the nameplate, Guide, Info, Exit, Menu, OK, Vol., Ch., Mute, Prev, the eight
      // transport words, and the digits' 22: ten numerals, eight letter groups, * and clear, # and enter. The
      // marks: the power ring's two parts, six slots beside the screen, the two paging arrows at four parts
      // each, two chevrons, two plus and two minus marks, four pad triangles, the transport block's 15 parts
      // and 0's space mark.
      h720: { text: 43, marks: 42, keys: 49 },
      // The 720's 43 words with its own nameplate, and the 720's 42 marks and a coloured face on each of the four
      // colour keys, one part each.
      h785: { text: 43, marks: 46, keys: 53 },
      one: { text: 34, marks: 32, keys: 44 },
      // Off, Exit, Menu, OK, Vol, Ch, DVR, Guide, Info and the Logitech nameplate; eleven symbols drawn
      // in 17 parts, rewind, fast forward, pause, mute and back being two each.
      touch: { text: 10, marks: 17, keys: 29 },
    };
    const want = PRINTING[id]!;
    const count = (svg: string, re: RegExp): number => (svg.match(re) ?? []).length;
    const full = toSvg(model);
    assert.equal(count(full, /<text/g), want.text, `${id}: printed words`);
    assert.equal(count(full, /class="mark /g), want.marks, `${id}: symbols`);
    assert.equal(count(thumb, /<text/g), 0, `${id}: a thumbnail still prints`);
    assert.equal(count(thumb, /class="mark /g), 0, `${id}: a thumbnail still carries a symbol`);
    // The keys themselves survive, which is what separates a thumbnail from an outline.
    assert.equal(count(thumb, /class="key-group"/g), want.keys, `${id}: a thumbnail lost keys`);

    const outline = toSvg(model, { layers: DETAIL.outline });
    assert.doesNotMatch(outline, /class="layer-keys"/, `${id}: an outline still carries keys`);
    assert.match(outline, /class="body"/);
    assert.equal(count(outline, /class="key-group"/g), 0, `${id}: an outline still carries keys`);
  }
});

test('a stroke stays a stroke at any size', () => {
  for (const [id, model] of drawn) {
    const svg = toSvg(model);
    // Without this a one unit line on a drawing a thousand units tall is a grey haze at thumbnail
    // size, which is exactly where a thumbnail lives.
    assert.match(svg, /vector-effect: non-scaling-stroke/, `${id}: strokes will vanish when scaled down`);
  }
});

test('one stroke width for every key, rocker and seam', () => {
  for (const [id, model] of drawn) {
    const svg = toSvg(model);
    const widths = new Set<string>();
    for (const m of svg.matchAll(/class="(key|key-segment|rocker|seam)[^"]*"[^>]*stroke-width="([\d.]+)"/g)) {
      widths.add(m[2]!);
    }
    // A rocker at one width with a seam inside it at another reads as two kinds of edge on the same
    // moulding, and the difference shows most when zoomed out.
    assert.equal(widths.size, 1, `${id}: key strokes come in ${widths.size} widths: ${[...widths]}`);
  }
});

test('the rotation is on the group, so the lettering turns with the key', () => {
  for (const [, model] of drawn) {
    for (const key of model.keys) {
      if (key.angle === 0) continue;
      const svg = toSvg(model);
      assert.match(svg, new RegExp(`data-name="${key.name}"[^>]*transform="rotate\\(`));
    }
  }
});
