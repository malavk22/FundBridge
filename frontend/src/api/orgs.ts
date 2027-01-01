import { useMutation, useQuery } from '@tanstack/react-query';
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
export type InvitePreview = { orgName: string; permission: 'OWNER' | 'EDITOR' | 'VIEWER' };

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
