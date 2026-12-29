import { useQuery } from '@tanstack/react-query';

type HealthResponse = {
  data: { status: 'ok' | 'degraded'; services: Record<string, 'up' | 'down'> };
};

// The API answers 503 with the same JSON body when a service is down, so we do not treat it as an error.
async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch('/api/v1/health');
  return response.json();
}

export function useHealth() {
  return useQuery({ queryKey: ['health'], queryFn: fetchHealth });
}
