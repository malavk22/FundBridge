import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { apiFetch, jsonBody } from '../lib/api';
import type { PublicOrg } from './orgs';

// The basics section of a startup profile (PUT replaces all of it: a field that is left out is cleared)
export type StartupBasics = {
  legalName: string;
  entityType: string | null;
  // The registration numbers: only the own team gets these
  cinOrLlpin?: string | null;
  gstin?: string | null;
  dpiitNumber?: string | null;
  udyamNumber?: string | null;
  foundedYear: number | null;
  tagline: string | null;
  description: string | null;
  sectorId: string | null;
  subSectorId: string | null;
  businessType: string | null;
  stageId: string | null;
  locationId: string | null;
  teamSize: number | null;
  website: string | null;
  demoVideoUrl: string | null;
};

export type StartupProduct = {
  problem: string | null;
  solution: string | null;
  uniqueValue: string | null;
  revenueModel: string | null;
  pricing: string | null;
  targetCustomer: string | null;
  gtmPlan: string | null;
  trl: number | null;
};

// Market sizes are paise strings
export type StartupMarket = {
  tamPaise: string | null;
  samPaise: string | null;
  somPaise: string | null;
  marketSources: string | null;
  competitors: string | null;
};

export type Visibility = 'PUBLIC' | 'VERIFIED_INVESTORS' | 'CONNECTIONS_ONLY';
export type VisibilitySettings = {
  basics: Visibility;
  team: Visibility;
  traction: Visibility;
  financials: Visibility;
};

export type StartupProfile = {
  id: string;
  basics: StartupBasics | null;
  product: StartupProduct | null;
  market: StartupMarket | null;
  // The sections this viewer may not see (empty for the own team)
  locked?: (keyof VisibilitySettings)[];
  // Only the own team gets these
  completenessPct?: number;
  visibility?: VisibilitySettings;
  // How full each section is, from 0 to 1. Only the sections that count in the score.
  sections?: SectionShares;
};

export type ScoreSection =
  'basics' | 'team' | 'product' | 'market' | 'traction' | 'financials' | 'round';
export type SectionShares = Record<ScoreSection, number>;

// profile is null until the basics are saved for the first time
export type StartupAnswer = { org: PublicOrg; profile: StartupProfile | null };

const key = (orgId: string) => ['startup', orgId];

export const useStartup = (orgId: string | undefined) =>
  useQuery({
    queryKey: key(orgId ?? ''),
    queryFn: () => apiFetch<StartupAnswer>(`/startups/${orgId}`),
    enabled: Boolean(orgId),
  });

// PUT replaces one section and the server recalculates the completeness, so the profile is read again
function useSaveSection<T>(orgId: string, section: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: T) => apiFetch(`/startups/${orgId}/${section}`, jsonBody('PUT', body)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(orgId) }),
  });
}

export const useSaveStartupBasics = (orgId: string) =>
  useSaveSection<Partial<StartupBasics> & { legalName: string }>(orgId, 'basics');
export const useSaveStartupProduct = (orgId: string) =>
  useSaveSection<Partial<StartupProduct>>(orgId, 'product');
export const useSaveStartupMarket = (orgId: string) =>
  useSaveSection<Partial<StartupMarket>>(orgId, 'market');

// Changes one setting. The server wants all four together, so the others are sent as they are now.
// The scope makes quick changes wait for each other, so a second one never sends an old first one.
export function useSaveStartupPrivacy(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    scope: { id: `privacy-${orgId}` },
    mutationFn: (change: Partial<VisibilitySettings>) => {
      const saved = queryClient.getQueryData<StartupAnswer>(key(orgId))?.profile?.visibility;
      const now = { ...saved, ...change };
      const body = {
        privacyBasics: now.basics,
        privacyTeam: now.team,
        privacyTraction: now.traction,
        privacyFinancials: 'CONNECTIONS_ONLY', // cannot be opened up
      };
      return apiFetch(`/startups/${orgId}/privacy`, jsonBody('PUT', body));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(orgId) }),
  });
}

// The lists of a startup (founders, metrics ...): GET, POST, PATCH /:id and DELETE /:id
export type ListPath =
  | 'founders'
  | 'metrics'
  | 'financials'
  | 'prior-funding'
  | 'achievements'
  | 'ip'
  | 'risks'
  | 'portfolio'
  | 'exits';

// The same list code serves a startup's lists and an investor's portfolio and exits
export type ListOwner = 'startups' | 'investors';

const listKey = (orgId: string, path: ListPath) => ['startup', orgId, path];

// Starts a list request early, so it runs at the same time as the profile request
export function prefetchProfileList(
  queryClient: QueryClient,
  orgId: string,
  path: ListPath,
  owner: ListOwner = 'startups',
) {
  return queryClient.prefetchQuery({
    queryKey: listKey(orgId, path),
    queryFn: () => apiFetch<unknown[]>(`/${owner}/${orgId}/${path}`),
  });
}

export const useProfileList = <T>(orgId: string, path: ListPath, owner: ListOwner = 'startups') =>
  useQuery({
    queryKey: listKey(orgId, path),
    queryFn: () => apiFetch<T[]>(`/${owner}/${orgId}/${path}`),
    // an answer from prefetchProfileList is used, not asked for again
    staleTime: 10_000,
  });

// The lists count in the completeness, so the profile is read again after a change
export function useListChange(orgId: string, path: ListPath, owner: ListOwner = 'startups') {
  const queryClient = useQueryClient();
  // An investor's exits belong to portfolio items, so all of the lists are read again
  const lists = owner === 'investors' ? ['startup', orgId] : listKey(orgId, path);
  const profile = owner === 'investors' ? ['investor', orgId] : key(orgId);
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: lists }),
      queryClient.invalidateQueries({ queryKey: profile, exact: true }),
    ]);
  const base = `/${owner}/${orgId}/${path}`;
  return {
    create: useMutation({
      mutationFn: (body: object) => apiFetch(base, jsonBody('POST', body)),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: (args: { id: string; body: object }) =>
        apiFetch(`${base}/${args.id}`, jsonBody('PATCH', args.body)),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => apiFetch(`${base}/${id}`, { method: 'DELETE' }),
      onSuccess: refresh,
    }),
  };
}

export type Founder = {
  id: string;
  fullName: string;
  roleTitle: string;
  isFullTime: boolean;
  yearsExperience: number | null;
  domainYears: number | null;
  education: { degree: string; institution: string; year: number }[] | null;
  pastRoles: { company: string; title: string }[] | null;
  pastStartupsCount: number;
  pastExitsCount: number;
  linkedinUrl: string | null;
  equityPct: number | null;
  sortOrder: number;
};

// One month of numbers. Money is a paise string, and the month comes as "2026-07-01".
export type MetricSnapshot = {
  id: string;
  month: string;
  mrrPaise: string | null;
  customers: number | null;
  activeUsers: number | null;
  burnPaise: string | null;
};
