export type ProofClaim = { id: string; section: string; figures: string[] };

const norm = (s: string): string => s.replace(/\*\*/g, '').replace(/\s+/g, ' ');

/** Returns the text of the markdown section whose heading contains `needle`, up to the next heading of equal or higher level. */
function sectionText(md: string, needle: string): string | null {
  const lines = md.split(/\r?\n/);
  const isHeading = (l: string) => /^#{1,6}\s/.test(l);
  const level = (l: string) => /^(#+)/.exec(l)![1]!.length;
  const lowerNeedle = needle.toLowerCase();
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    // Case-study headings may be bold paragraphs rather than markdown headings.
    const isCaseTitle = /^\*\*[^*]+\*\*/.test(line);
    if ((isHeading(line) || isCaseTitle) && norm(line).toLowerCase().includes(lowerNeedle)) {
      start = i;
      break;
    }
  }
  if (start < 0) return null;
  const startLine = lines[start]!;
  const startIsHeading = isHeading(startLine);
  const out: string[] = [startLine];
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i]!;
    if (startIsHeading && isHeading(l) && level(l) <= level(startLine)) break;
    if (!startIsHeading && (isHeading(l) || /^\*\*[^*]+\*\*/.test(l))) break;
    out.push(l);
  }
  return norm(out.join('\n'));
}

export function verifyProofClaims(claims: ProofClaim[], sourceMarkdown: string): { ok: boolean; failures: string[] } {
  const failures: string[] = [];
  for (const c of claims) {
    const text = sectionText(sourceMarkdown, c.section);
    if (text === null) {
      failures.push(`${c.id}: section "${c.section}" not found in source`);
      continue;
    }
    for (const f of c.figures) {
      if (!text.includes(norm(f))) failures.push(`${c.id}: "${f}" not found in section "${c.section}"`);
    }
  }
  return { ok: failures.length === 0, failures };
}

/** Figures the source explicitly bars from public copy (language school has no dollar figure; other cases are not on the page). */
const FORBIDDEN = ['$12k', '$9k', '26%', '38%', '22%', '$2,500/month'];
export function findForbiddenProofTerms(text: string): string[] {
  return FORBIDDEN.filter((t) => text.includes(t));
}
