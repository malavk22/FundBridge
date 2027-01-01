import type { SectionInfo } from '../profile/SectionCard';

// The tabs of the investor edit page. The address is /app/profile/edit/<id>.
// score: the part of the completeness score the tab fills. Exits are not in the score.
export const investorSections = [
  {
    id: 'basics',
    label: 'Basics',
    short: 'Basics',
    score: 'basics',
    intro: 'Who you are as an investor. Founders see this first.',
  },
  {
    id: 'thesis',
    label: 'Thesis and preferences',
    short: 'Thesis',
    score: 'thesis',
    intro: 'What you look for, and the sectors, stages and places you prefer.',
  },
  {
    id: 'ticket',
    label: 'Ticket and capacity',
    short: 'Ticket',
    score: 'ticket',
    intro: 'How much you write per deal, and how many deals you do.',
  },
  {
    id: 'portfolio',
    label: 'Portfolio',
    short: 'Portfolio',
    score: 'portfolio',
    intro: 'Companies you have invested in. A private one is hidden from others.',
  },
  {
    id: 'exits',
    label: 'Exits',
    short: 'Exits',
    score: null,
    intro: 'Returns from portfolio companies that were sold or listed.',
  },
  {
    id: 'process',
    label: 'Process',
    short: 'Process',
    score: 'process',
    intro: 'How you decide and what founders can expect.',
  },
] as const;

// short: the word in the narrow list on the left, label: the title of the tab
export type InvestorSectionId = (typeof investorSections)[number]['id'];

export const investorPath = (id: InvestorSectionId) => `/app/profile/edit/${id}`;

// The words for the "Only X is left" line, in the order of the tabs
export const scoreNames = {
  basics: 'Basics',
  thesis: 'Thesis and preferences',
  ticket: 'Ticket and capacity',
  portfolio: 'Portfolio',
  process: 'Process',
};

export function infoOf(id: InvestorSectionId): SectionInfo {
  const index = investorSections.findIndex((section) => section.id === id);
  const { label, intro } = investorSections[index];
  return { index: index + 1, total: investorSections.length, label, intro };
}
