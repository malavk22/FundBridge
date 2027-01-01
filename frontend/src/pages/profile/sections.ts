// The tabs of the startup edit page, in the order of docs/08-pages.md. The address is /app/profile/edit/<id>.
export const sections = [
  { id: 'basics', label: 'Basics', intro: 'What investors see first. Keep it short and factual.' },
  {
    id: 'team',
    label: 'Team',
    intro: 'Who is building this. Founders are shown with their experience.',
  },
  { id: 'product', label: 'Product', intro: 'The problem, your answer to it, and how you earn.' },
  { id: 'market', label: 'Market', intro: 'How big the market is, and who else is in it.' },
  {
    id: 'traction',
    label: 'Traction',
    intro: 'Monthly numbers investors use to judge growth.',
  },
] as const;

export type SectionId = (typeof sections)[number]['id'];

export const sectionPath = (id: SectionId) => `/app/profile/edit/${id}`;
