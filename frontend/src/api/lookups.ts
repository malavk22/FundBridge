import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';

// The fixed lists the forms pick from (GET /lookups/*). The server caches them for an hour, and so do we.
export type Sector = { id: string; name: string; parentId: string | null };
export type Stage = { id: string; code: string; label: string; sortOrder: number };
export type Location = { id: string; state: string; city: string };

function useLookup<T>(name: string) {
  return useQuery({
    queryKey: ['lookups', name],
    queryFn: () => apiFetch<T[]>(`/lookups/${name}`),
    staleTime: 60 * 60 * 1000,
  });
}

export const useSectors = () => useLookup<Sector>('sectors');
export const useStages = () => useLookup<Stage>('stages');
export const useLocations = () => useLookup<Location>('locations');
