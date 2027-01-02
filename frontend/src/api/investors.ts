import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch, jsonBody } from '../lib/api';
import type { PublicOrg } from './orgs';

export type InvestorType =
  | 'ANGEL'
  | 'ANGEL_NETWORK'
  | 'VC_FUND'
  | 'CVC'
  | 'FAMILY_OFFICE'
  | 'CSR_FUND'
  | 'GOVT_SCHEME'
  | 'DEBT_LENDER'
  | 'INCUBATOR';

// The investor profile as the API returns it. Only the fields that screens use are typed here,
// the others pass through untouched when the profile is saved again (PUT replaces all of it).
export type InvestorSections = Record<
  'basics' | 'thesis' | 'ticket' | 'portfolio' | 'process',
  number
>;

// A preference is a sector, stage or city (refId) or an instrument or business model (value)
export type PreferenceKind =
  'SECTOR' | 'AVOID_SECTOR' | 'STAGE' | 'LOCATION' | 'INSTRUMENT' | 'BUSINESS_TYPE';
export type Preference = { kind: PreferenceKind; refId: string | null; value: string | null };

export type InvestorProfile = {
  id: string;
  investorType: InvestorType;
  yearsInvesting: number | null;
  thesis: string | null;
  preferences: Preference[];
  // how full each section is (0 to 1), only for the own team
  sections?: InvestorSections;
  completenessPct?: number;
  [field: string]: unknown;
};

// The fields PUT /investors/:id takes. It replaces the whole profile, so a tab sends all of them.
export const investorFields = [
  'investorType',
  'sebiRegNumber',
  'aifCategory',
  'isAccredited',
  'yearsInvesting',
  'thesis',
  'mustHaves',
  'ticketMinPaise',
  'ticketMaxPaise',
  'typicalChequePaise',
  'yearlyBudgetBand',
  'dealsPerYear',
  'openToInvest',
  'leadsRounds',
  'boardSeat',
  'followOnPolicy',
  'decisionProcess',
  'typicalTimelineDays',
  'docsUsuallyNeeded',
  'typicalTerms',
  'expertise',
] as const;

// What a tab saved, on top of everything else as it was saved before
export function profileBody(saved: InvestorProfile | null, changes: Record<string, unknown>) {
  const body: Record<string, unknown> = {};
  for (const field of investorFields) {
    if (saved && saved[field] !== undefined) body[field] = saved[field];
  }
  return { ...body, ...changes } as Record<string, unknown> & { investorType: InvestorType };
}

export type InvestorAnswer = { org: PublicOrg; profile: InvestorProfile | null };

const key = (orgId: string) => ['investor', orgId];

export const useInvestor = (orgId: string | undefined) =>
  useQuery({
    queryKey: key(orgId ?? ''),
    queryFn: () => apiFetch<InvestorAnswer>(`/investors/${orgId}`),
    enabled: Boolean(orgId),
  });

export function useSaveInvestorProfile(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown> & { investorType: InvestorType }) =>
      apiFetch<InvestorProfile>(`/investors/${orgId}`, jsonBody('PUT', body)),
    // The answer is the saved profile with its new score and ticks, so it is shown at once
    // instead of reading the profile again. A read that is still running could be older, so it is stopped.
    onSuccess: async (profile) => {
      await queryClient.cancelQueries({ queryKey: key(orgId) });
      queryClient.setQueryData<InvestorAnswer>(
        key(orgId),
        (answer) => answer && { ...answer, profile },
      );
    },
  });
}

// The server takes either refId or value in a row, and refuses the other one even when it is null
const toPreferenceRow = ({ kind, refId, value }: Preference) =>
  refId ? { kind, refId } : { kind, value };

// PUT replaces all the preference rows of the investor
export function useSavePreferences(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (preferences: Preference[]) =>
      apiFetch(
        `/investors/${orgId}/preferences`,
        jsonBody('PUT', { preferences: preferences.map(toPreferenceRow) }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(orgId) }),
  });
}
