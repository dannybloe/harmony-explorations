/**
 * Our frame decoder against Logitech's own, on recorded answers.
 *
 * **This is the only external opinion this project has ever had about a stored code.** Section 133's
 * decoder could be checked against the command catalogue of the one account that generated two
 * configurations, and against nothing else. `AnalyzeInfrared` decodes a rhythm too, it is a different
 * implementation written by the people who wrote the generator, and it answers for any record.
 *
 * The answers are captured in the lab, `work/myharmony/analyzed/`, by `make analyze`. They are a
 * fixture on purpose: the service is one announcement away from being withdrawn, and a recorded reply
 * outlives it. So this test asks the network for nothing.
 *
 * Four claims, and three of them are about the records our own decoder declines.
 *
 * **Our side of every comparison is the decoder run now, never the column recorded beside theirs.** A
 * recorded answer carries what our decoder said on the day Logitech was asked, `ours`, and a test that
 * held that column against theirs compared two columns of one file and ran nothing: it would pass
 * whatever `irframe.ts` did. So `saysToday` reads the record a row names out of its configuration and
 * decodes it, and each test below holds that reading against Logitech's answer. The last test says
 * where today's reading and the recorded column differ, by name and by count.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { LAB, skipWithoutLab } from '@freeharmony-sdk/lab';
import { parse } from '../../src/container/gspm.ts';
import { IR_CLASS_STREAM, irBlockWords, irClass, irHeaderPointers } from '../../src/infrared/ir.ts';
import { pulsesOfWords } from '../../src/infrared/irda.ts';
import { frameKey, framesOfPulses, fromFirstMark } from '../../src/infrared/irframe.ts';
import { imagePath } from '@freeharmony-sdk/lab';

interface Row {
  config: string;
  record: string;
  ours: string;
  kind: string;
  sent: string;
  status: number;
  theirs?: string;
}

/** Every recorded answer. Throws rather than skips on a lab that has the directory and no files. */
function answers(): Row[] {
  const dir = join(LAB ?? '', 'work', 'myharmony', 'analyzed');
  const files = readdirSync(dir).filter((one) => one.endsWith('.json'));
  if (files.length === 0) throw new Error(`no recorded answers in ${dir}; run make analyze`);
  return files.flatMap((one) =>
    (JSON.parse(readFileSync(join(dir, one), 'utf8')) as { rows: Row[] }).rows);
}

const value = (stated: string | undefined): bigint | undefined => {
  const hex = stated?.match(/\(0x([0-9A-Fa-f]+)\)/)?.[1];
  return hex === undefined ? undefined : BigInt(`0x${hex}`);
};

/** The configurations the answers name, parsed once: fifteen of them, and 347 rows ask about them. */
const parsed = new Map<string, ReturnType<typeof parse>>();

/**
 * What our decoder says today about the record a row names: one frame's key, bits and value as
 * `14:1a2b`, `ambiguous` where two readings fit, and `no reading` where none does.
 *
 * It fails rather than skips on a row whose configuration is not in the lab, whose record is not a
 * stream record or holds no block, so finding every row is itself a claim: the answers are about
 * real records of real containers.
 */
function saysToday(row: Row): string {

  let c = parsed.get(row.config);

  if (c === undefined) {
    const path = imagePath(row.config);

    assert.notEqual(path, undefined, `${row.config} is not in the lab`);
    c = parse(new Uint8Array(readFileSync(path!)));
    parsed.set(row.config, c);
  }

  const record = Number.parseInt(row.record, 16);

  assert.equal(irClass(c, record), IR_CLASS_STREAM, `${row.config} ${row.record}`);

  const first = irHeaderPointers(c, record)[0];
  const words = first === undefined ? undefined : irBlockWords(c, first);

  assert.notEqual(words, undefined, `${row.config} ${row.record} has no block`);

  const readings = framesOfPulses(fromFirstMark(pulsesOfWords(words!)));

  if (readings.length === 1) return frameKey(readings[0]!);

  return readings.length === 2 ? 'ambiguous' : 'no reading';

}

/** The value of a frame key as a number, the part after the bit count. */
const numberOf = (key: string): bigint => BigInt(`0x${key.split(':')[1]}`);

test('the population of recorded answers, per verdict recorded for our decoder, with how many of each it reads today and how many Logitech named',
  skipWithoutLab(), () => {
  // Exact and split by verdict, because each row of this table is a different claim and a total would
  // let one of them go to zero unnoticed. `reads` is the decoder run now over the record each row
  // names: one frame and no second. The verdict a row is filed under is the fixture's, the one our
  // decoder gave on the day Logitech was asked, which is why two of the four read nothing today
  // where their names say otherwise; the last test holds those two changes by name.
  const per = new Map<string, { asked: number; reads: number; named: number }>();
  const configs = new Set<string>();
  for (const row of answers()) {
    configs.add(row.config);
    const one = per.get(row.kind) ?? { asked: 0, reads: 0, named: 0 };
    const said = saysToday(row);

    one.asked += 1;
    if (said !== 'no reading' && said !== 'ambiguous') one.reads += 1;
    if (row.theirs !== undefined) one.named += 1;
    per.set(row.kind, one);
  }
  assert.equal(configs.size, 15, 'every container in the lab with an infrared table');
  assert.deepEqual(Object.fromEntries([...per].sort()), {
    // The codes we read: they read all of them too.
    'one reading': { asked: 180, reads: 180, named: 180 },
    // Biphase, which our frame decoder refuses. They name every one.
    'both conventions': { asked: 48, reads: 0, named: 48 },
    // The ones a merge says we should never have read, and since the merge we do not. They name none.
    'one reading, none once merged': { asked: 36, reads: 0, named: 0 },
    // And the ones neither of us reads, bar four.
    'no reading': { asked: 83, reads: 0, named: 4 },
  });
});

test('where both decoders produce a number they agree, 177 of 180', skipWithoutLab(), () => {
  // **The check section 133 could never run.** Two implementations, no shared code, on the same bytes.
  let agreed = 0;
  const differed: string[] = [];
  for (const row of answers()) {
    if (row.kind !== 'one reading') continue;
    const theirs = value(row.theirs);
    assert.notEqual(theirs, undefined, `${row.config} ${row.record} was not named`);
    // Ours is the decoder's reading of the record now, not the column recorded beside theirs.
    const said = saysToday(row);
    const ours = numberOf(said);
    // On the number, never on the spelling: they pad to whole nibbles and we do not, so a Sony frame
    // comes back as `070` against our `70`. Comparing the text counted that as a disagreement.
    if (ours === theirs) agreed += 1;
    else differed.push(`${row.config} ${row.record} ours ${said} theirs ${row.theirs}`);
  }
  assert.equal(agreed, 177);
  assert.equal(differed.length, 3, differed.join('; '));
});

test('the three that differ are ours with four more bits, not ours being wrong',
  skipWithoutLab(), () => {
  // **The difference is by design and this is what says so.** Our decoder is deliberately protocol
  // agnostic: it reports every bit the rhythm carries and does not know which of them a family treats
  // as payload. Theirs names the family, so it drops what that family says is not the value.
  //
  // The relationship is exact in all three: our value is theirs shifted left by four, so we read four
  // bit cells past the end of the protocol's own field. A checksum or a fixed tail would look like
  // this. It is stated as a shift rather than as "close enough", because a shift can fail.
  let differing = 0;
  for (const row of answers()) {
    if (row.kind !== 'one reading') continue;
    const theirs = value(row.theirs)!;
    const said = saysToday(row);
    const ours = numberOf(said);
    if (ours === theirs) continue;
    differing += 1;
    assert.match(row.theirs!, /Makita 10 Bit/, `${row.config} ${row.record}`);
    assert.equal(ours >> 4n, theirs, `${row.config} ${row.record}`);
    // And the bit count agrees with the shift, which is the half that makes it a reading rather than
    // an arithmetic coincidence: fourteen cells read, ten in the family's name.
    assert.equal(said.split(':')[0], '14');
  }
  // Counted, so the loop above cannot pass by meeting none: a decoder that came to agree on all 180
  // would leave nothing to check here and say so.
  assert.equal(differing, 3);
});

test('every code we refuse for being biphase, they name, and it is one family',
  skipWithoutLab(), () => {
  // **A capability gap rather than a defect, and section 134 confirmed from outside.** A biphase code
  // encodes a bit in a transition, so both of our conventions fit it and `irFrame` refuses rather than
  // guessing. Logitech names all 48 of them, and names them one thing: `Microsoft 30 Bit`, which is
  // RC6. Section 134 read those records as RC6 mode 6 out of the bytes alone, so this is that
  // identification arriving by a route with nothing in common.
  const families = new Set<string>();
  let counted = 0;
  for (const row of answers()) {
    if (row.kind !== 'both conventions') continue;
    // Refused today as on the day they were asked, by the decoder run on the record: it gives no
    // frame for one of them. On that day it refused them as fitting both conventions; requiring a
    // constant non carrying half since made that no reading at all, the last test's first named change.
    assert.equal(saysToday(row), 'no reading', `${row.config} ${row.record}`);
    assert.notEqual(row.theirs, undefined, `${row.config} ${row.record}`);
    families.add(row.theirs!.split(':')[1] ?? '?');
    counted += 1;
  }
  assert.equal(counted, 48);
  assert.deepEqual([...families], ['Microsoft 30 Bit']);
});

test('the readings a merge takes away are refused by their decoder too', skipWithoutLab(), () => {
  // **The settled case, and the merge has been made since 24 August 2026**, section 164. The fixture's
  // `ours` column is what our decoder said before it, a frame; it reads nothing there now, which is the
  // whole point of the change and is allowed by name in the test below. The internal argument that the
  // merged answer is right is that 45 different commands read as one value, and a remote cannot send
  // the same code for 45 buttons.
  //
  // This is the external half: their decoder produces nothing for a single one of the 36 asked about,
  // in any of the three forms tried by hand, merged and cut, merged whole, and the raw words. And it
  // is not that they cannot do this shape of code, since the test above has them naming 48 biphase
  // ones.
  let refused = 0;
  const values = new Set<string>();
  for (const row of answers()) {
    if (row.kind !== 'one reading, none once merged') continue;
    // Our half, run now: the decoder with the merge reads nothing in any of them.
    assert.equal(saysToday(row), 'no reading', `${row.config} ${row.record} reads again`);
    assert.equal(row.theirs, undefined, `${row.config} ${row.record} was named after all`);
    values.add(row.ours);
    refused += 1;
  }
  assert.equal(refused, 36);
  // All one value in the recorded column, what the decoder said of them before the merge, which is
  // the internal falsifier: these are different commands. This one is the fixture's record of a
  // decoder that no longer exists, so it is the one figure here no function of today's produces.
  assert.deepEqual([...values], ['8:ef']);
});

test('the decoder still says today what it said when the answers were recorded',
  skipWithoutLab(), () => {
  // **This is what makes the fixture a regression test rather than a report.** Every row names a
  // record and what our decoder said about it. Reading those records now has to give the same answer,
  // so a change to `irframe.ts` that moves any of 347 codes fails here, against an oracle that is not
  // ours and cannot be quietly updated to match.
  const configs = new Set<string>();
  let checked = 0;
  let moved = 0;
  let merged = 0;
  for (const row of answers()) {
    configs.add(row.config);
    const said = saysToday(row);
    // **One transition is expected and it is named**, section 163. The fixture's `ours` column is a
    // snapshot of what this decoder said on the day Logitech was asked, and requiring a constant non
    // carrying half took the biphase records from reading under **both** conventions to reading under
    // none. That is a deliberate change with a measured cost, so it is allowed here by name and by
    // count rather than by regenerating the column, which would let the next change through unnoticed.
    if (said === 'no reading' && row.ours === 'ambiguous') {
      moved += 1;
    } else if (said === 'no reading' && row.kind === 'one reading, none once merged') {
      // **The second named transition, and this one the column predicted**, section 164. These rows were
      // recorded as reading one way unmerged and nothing merged, which is what the merge made true. Keyed
      // on the recorded kind rather than on the value, so a record that stops reading for some other
      // reason still fails above.
      merged += 1;
    } else {
      assert.equal(said, row.ours, `${row.config} ${row.record} reads differently now`);
    }
    checked += 1;
  }
  assert.equal(checked, 347);
  // Exactly the population section 153 counted, and every one of them a biphase code that
  // `biphaseFrames` reads. Any other record moving fails above.
  assert.equal(moved, 48, 'the biphase records that stopped being ambiguous');
  // And exactly the population the test above counts, which is what says the merge took nothing else.
  assert.equal(merged, 36, 'the records whose reading the merge takes away');
  // And the records asked about are real records of real containers, which the loop above proves by
  // having found every one of them. The count is stated so a fixture shrinking is a failure.
  assert.equal(configs.size, 15);
});
