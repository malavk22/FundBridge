import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch, jsonBody } from '../lib/api';

export type UsageCategory = 'PRODUCT' | 'HIRING' | 'MARKETING' | 'OPERATIONS' | 'CAPEX' | 'OTHER';
export type UsageItem = { category: UsageCategory; pct: number };

// A funding round as the API returns it. Money is a paise string, closeDate is "2027-03-31".
export type Round = {
  id: string;
  status: 'DRAFT' | 'OPEN' | 'CLOSED';
  amountPaise: string;
  instrument: string;
  preMoneyPaise: string | null;
  minTicketPaise: string;
  closeDate: string | null;
  milestones: string | null;
  exitRoute: string | null;
  openedAt: string | null;
  closedAt: string | null;
  fundUsage: UsageItem[];
};

const key = (orgId: string) => ['rounds', orgId];

// Newest first. The own team also gets its drafts.
export const useRounds = (orgId: string) =>
  useQuery({
    queryKey: key(orgId),
    queryFn: () => apiFetch<Round[]>(`/startups/${orgId}/rounds`),
    enabled: Boolean(orgId),
  });

// Every change answers with the whole round, so the list is updated from the answer
function useRoundChange<T>(orgId: string, send: (input: T) => Promise<Round>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: async (round) => {
      await queryClient.cancelQueries({ queryKey: key(orgId) });
      queryClient.setQueryData<Round[]>(key(orgId), (rounds = []) =>
        rounds.some((row) => row.id === round.id)
          ? rounds.map((row) => (row.id === round.id ? round : row))
          : [round, ...rounds],
      );
      // A round counts in the completeness of the profile
      void queryClient.invalidateQueries({ queryKey: ['startup', orgId], exact: true });
    },
  });
}

// id null: a new draft
export const useSaveRound = (orgId: string) =>
  useRoundChange(orgId, ({ id, body }: { id: string | null; body: object }) =>
    id
      ? apiFetch<Round>(`/rounds/${id}`, jsonBody('PATCH', body))
      : apiFetch<Round>('/rounds', jsonBody('POST', body)),
  );

export const useSaveFundUsage = (orgId: string) =>
  useRoundChange(orgId, ({ id, items }: { id: string; items: UsageItem[] }) =>
    apiFetch<Round>(`/rounds/${id}/fund-usage`, jsonBody('PUT', { items })),
  );

export const useMoveRound = (orgId: string) =>
  useRoundChange(orgId, ({ id, move }: { id: string; move: 'open' | 'close' }) =>
    apiFetch<Round>(`/rounds/${id}/${move}`, { method: 'POST' }),
  );
