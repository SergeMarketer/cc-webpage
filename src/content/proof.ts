import type { ProofClaim } from '../lib/proof';

/** Each claim names the section of positioning/proof-points.md that must contain the source figures. */
export const PROOF_CLAIMS: ProofClaim[] = [
  {
    id: 'language-school',
    section: 'Flagship: Language school automation',
    figures: ['~15–20 daily billing & support inquiries', '10+ hours/week', '18+ months', '12+ months'],
  },
  {
    id: 'product-videos',
    section: 'AI video tagging at scale',
    figures: ['60,000', '13 structured tags', '15 days', 'unattended', 'new uploads picked up automatically'],
  },
  { id: 'credentials', section: 'Platform trust signals', figures: ['Top Rated Plus', '100% Job Success Score'] },
  { id: 'amazon', section: 'Background: marketing first', figures: ['Own Amazon business (home goods, 3 years)'] },
  { id: 'method', section: 'Methodology differentiator', figures: ['Map the highest-friction point first'] },
];

/** The figures as they must appear in the published card text (units and qualifiers preserved). */
export const COPY_FIGURES: Record<string, string[]> = {
  'language-school': ['~15–20', '10+ hours/week', '18+ months', '12+ months'],
  'product-videos': ['60,000', '13 structured tags', '15 days'],
};
