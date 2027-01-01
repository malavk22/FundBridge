import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch, jsonBody } from '../lib/api';

// The basics section of a startup profile (PUT replaces all of it: a field that is left out is cleared)
export type StartupBasics = {
  legalName: string;
  entityType: string | null;
  cinOrLlpin: string | null;
  gstin: string | null;
  dpiitNumber: string | null;
  udyamNumber: string | null;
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

export type StartupProfile = {
  id: string;
  basics: StartupBasics | null;
  // Only the own team gets these
  completenessPct?: number;
};

// profile is null until the basics are saved for the first time
export type StartupAnswer = { profile: StartupProfile | null };

const key = (orgId: string) => ['startup', orgId];

export const useStartup = (orgId: string | undefined) =>
  useQuery({
    queryKey: key(orgId ?? ''),
    queryFn: () => apiFetch<StartupAnswer>(`/startups/${orgId}`),
    enabled: Boolean(orgId),
  });

export function useSaveStartupBasics(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (basics: Partial<StartupBasics> & { legalName: string }) =>
      apiFetch(`/startups/${orgId}/basics`, jsonBody('PUT', basics)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(orgId) }),
  });
}
