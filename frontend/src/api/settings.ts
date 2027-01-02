import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch, jsonBody } from '../lib/api';

// The calls of the settings page about your own account. The team calls are in orgs.ts.

export type Session = {
  id: string;
  userAgent: string | null;
  ip: string | null;
  lastActiveAt: string;
  current: boolean;
};

export const updateName = (fullName: string) => apiFetch('/me', jsonBody('PATCH', { fullName }));

export const changePassword = (currentPassword: string, newPassword: string) =>
  apiFetch('/auth/change-password', jsonBody('POST', { currentPassword, newPassword }));

export const startTotp = () =>
  apiFetch<{ otpauthUrl: string }>('/auth/totp/setup', { method: 'POST' });

export const enableTotp = (password: string, code: string) =>
  apiFetch<{ backupCodes: string[] }>('/auth/totp/enable', jsonBody('POST', { password, code }));

export const disableTotp = (password: string, code: string) =>
  apiFetch('/auth/totp/disable', jsonBody('POST', { password, code }));

export const sessionsKey = ['sessions'];

export const useSessions = () =>
  useQuery({ queryKey: sessionsKey, queryFn: () => apiFetch<Session[]>('/auth/sessions') });

// Signs out one device, or all the others when no id is given
export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string | null) =>
      id
        ? apiFetch(`/auth/sessions/${id}`, { method: 'DELETE' })
        : apiFetch('/auth/logout-others', { method: 'POST' }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: sessionsKey }),
  });
}
