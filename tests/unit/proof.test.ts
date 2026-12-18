import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findForbiddenProofTerms, verifyProofClaims } from '../../src/lib/proof';

// The source is private and gitignored (see CLAUDE.md), so it is absent in CI and on fresh clones. The checks that
// need it are skipped there and run for real wherever the file exists.
const SOURCE_PATH = 'positioning/proof-points.md';
const hasSource = fs.existsSync(SOURCE_PATH);
const src = hasSource ? fs.readFileSync(SOURCE_PATH, 'utf8') : '';
const itWithSource = it.skipIf(!hasSource);

describe('proof claims against the private source', () => {
  itWithSource('every figure appears in its own source section', () => {
    const r = verifyProofClaims(
      [
        {
          id: 'school',
          section: 'Flagship: Language school automation',
          figures: ['~15–20 daily billing & support inquiries', '10+ hours/week', '18+ months', '12+ months'],
        },
        { id: 'video', section: 'AI video tagging at scale', figures: ['60,000', '13 structured tags', '15 days', 'unattended'] },
        { id: 'creds', section: 'Platform trust signals', figures: ['Top Rated Plus', '100% Job Success Score'] },
      ],
      src,
    );
    expect(r.failures).toEqual([]);
    expect(r.ok).toBe(true);
  });
  itWithSource('fails when a figure is not in that section (no cross-section borrowing)', () => {
    const r = verifyProofClaims([{ id: 'x', section: 'AI video tagging at scale', figures: ['10+ hours/week'] }], src);
    expect(r.ok).toBe(false);
    expect(r.failures[0]).toContain('x');
  });
  itWithSource('fails for an unknown section', () => {
    expect(verifyProofClaims([{ id: 'x', section: 'Nope', figures: ['a'] }], src).ok).toBe(false);
  });
  it('flags figures the source forbids for the language school', () => {
    expect(findForbiddenProofTerms('saved $12k and revenue up 26%')).toEqual(expect.arrayContaining(['$12k', '26%']));
    expect(findForbiddenProofTerms('sales up 38%')).toContain('38%');
    expect(findForbiddenProofTerms('I automated 15 inquiries a day')).toEqual([]);
  });
});

import { COPY } from '../../src/content/copy';
import { COPY_FIGURES, PROOF_CLAIMS } from '../../src/content/proof';

describe('published proof content', () => {
  itWithSource('app proof claims verify against the private source', () => {
    expect(verifyProofClaims(PROOF_CLAIMS, src)).toEqual({ ok: true, failures: [] });
  });
  it('each card carries its figures verbatim and nothing the source forbids', () => {
    for (const card of COPY.work.cards) {
      const text = card.paragraphs.join(' ');
      for (const f of COPY_FIGURES[card.id] ?? []) expect(text).toContain(f);
      expect(findForbiddenProofTerms(text)).toEqual([]);
    }
  });
  it('keeps system age and retainer length distinct', () => {
    const t = COPY.work.cards[0].paragraphs.join(' ');
    expect(t).toMatch(/running for 18\+ months/);
    expect(t).toMatch(/retainer for 12\+ months/);
  });
  it('contains no em dash or emoji anywhere in the copy', () => {
    const all = JSON.stringify(COPY);
    expect(all).not.toMatch(/—/);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});
