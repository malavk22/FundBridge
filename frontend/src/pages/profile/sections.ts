import type { ScoreSection } from '../../api/startups';

// The tabs of the startup edit page, in the order of docs/08-pages.md. The address is /app/profile/edit/<id>.
// score: the part of the completeness score this tab fills. Achievements, risks and privacy are not scored.
export const sections = [
  {
    id: 'basics',
    label: 'Basics',
    score: 'basics',
    intro: 'What investors see first. Keep it short and factual.',
  },
  {
    id: 'team',
    label: 'Team',
    score: 'team',
    intro: 'Who is building this. Founders are shown with their experience.',
  },
  {
    id: 'product',
    label: 'Product',
    score: 'product',
    intro: 'The problem, your answer to it, and how you earn. Shown to the same people as Basics.',
  },
  {
    id: 'market',
    label: 'Market',
    score: 'market',
    intro: 'How big the market is, and who else is in it. Shown to the same people as Basics.',
  },
  {
    id: 'traction',
    label: 'Traction',
    score: 'traction',
    intro: 'Monthly numbers investors use to judge growth. Add at least 3 months to count.',
  },
  {
    id: 'financials',
    label: 'Financials',
    score: 'financials',
    intro: 'Yearly figures and money raised before. Only people you are connected with see this.',
  },
  {
    id: 'achievements',
    label: 'Achievements',
    score: null,
    intro: 'Awards, grants, pilots and patents. Shown to the same people as Basics.',
  },
  {
    id: 'risks',
    label: 'Risks',
    score: null,
    intro: 'Legal cases, licences and key risks, stated plainly. Only connected people see this.',
  },
  {
    id: 'privacy',
    label: 'Privacy',
    score: null,
    intro: 'Choose who can see each part of your profile.',
  },
] as const satisfies readonly {
  id: string;
  label: string;
  score: ScoreSection | null;
  intro: string;
}[];

export type SectionId = (typeof sections)[number]['id'];

export const sectionPath = (id: SectionId) => `/app/profile/edit/${id}`;
