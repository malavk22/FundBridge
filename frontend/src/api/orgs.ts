import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch, jsonBody } from '../lib/api';

export type PublicOrg = {
  id: string;
  kind: 'STARTUP' | 'INVESTOR';
  name: string;
  slug: string;
  website: string | null;
  city: string | null;
  state: string | null;
};

export type Permission = 'OWNER' | 'EDITOR' | 'VIEWER';

export type NewOrg = { name: string; website?: string; city?: string; state?: string };

export const useOrg = (orgId: string | undefined) =>
  useQuery({
    queryKey: ['org', orgId],
    queryFn: () => apiFetch<PublicOrg>(`/orgs/${orgId}`),
    enabled: Boolean(orgId),
  });

// The kind of the organisation comes from the account, never from the body
export const useCreateOrg = () =>
  useMutation({ mutationFn: (org: NewOrg) => apiFetch<PublicOrg>('/orgs', jsonBody('POST', org)) });

// Needs no login: the invite page shows this before the person has logged in
export type InvitePreview = { orgName: string; permission: Permission };

export const useInvitePreview = (token: string) =>
  useQuery({
    queryKey: ['invite-preview', token],
    queryFn: () => apiFetch<InvitePreview>(`/invites/${token}/preview`),
    retry: false,
  });

export const useAcceptInvite = () =>
  useMutation({
    mutationFn: (token: string) => apiFetch(`/invites/${token}/accept`, { method: 'POST' }),
  });

// The team of an organisation, for the settings page
export type Member = {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  permission: Permission;
  joinedAt: string;
};
export type Invite = { id: string; email: string; permission: Permission; expiresAt: string };

export const useMembers = (orgId: string) =>
  useQuery({
    queryKey: ['members', orgId],
    queryFn: () => apiFetch<Member[]>(`/orgs/${orgId}/members`),
  });

// Only an owner may ask for the open invites
export const useInvites = (orgId: string, isOwner: boolean) =>
  useQuery({
    queryKey: ['invites', orgId],
    queryFn: () => apiFetch<Invite[]>(`/orgs/${orgId}/invites`),
    enabled: isOwner,
  });

// Each change reads the list again afterwards
function useTeamChange<Input>(
  list: 'members' | 'invites',
  orgId: string,
  send: (input: Input) => Promise<unknown>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSettled: () => queryClient.invalidateQueries({ queryKey: [list, orgId] }),
  });
}

export const useChangePermission = (orgId: string) =>
  useTeamChange('members', orgId, ({ id, permission }: { id: string; permission: Permission }) =>
    apiFetch(`/orgs/${orgId}/members/${id}`, jsonBody('PATCH', { permission })),
  );

export const useRemoveMember = (orgId: string) =>
  useTeamChange('members', orgId, (id: string) =>
    apiFetch(`/orgs/${orgId}/members/${id}`, { method: 'DELETE' }),
  );

export const useSendInvite = (orgId: string) =>
  useTeamChange('invites', orgId, (invite: { email: string; permission: Permission }) =>
    apiFetch(`/orgs/${orgId}/invites`, jsonBody('POST', invite)),
  );

export const useCancelInvite = (orgId: string) =>
  useTeamChange('invites', orgId, (id: string) =>
    apiFetch(`/orgs/${orgId}/invites/${id}`, { method: 'DELETE' }),
  );
