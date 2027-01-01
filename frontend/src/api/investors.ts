import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch, jsonBody } from '../lib/api';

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
export type InvestorProfile = {
  id: string;
  investorType: InvestorType;
  yearsInvesting: number | null;
  thesis: string | null;
  preferences: unknown[];
  completenessPct?: number;
  [field: string]: unknown;
};

export type InvestorAnswer = { profile: InvestorProfile | null };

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
      apiFetch(`/investors/${orgId}`, jsonBody('PUT', body)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(orgId) }),
  });
}
