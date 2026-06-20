import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { invitationApi } from "../api/invitation.api";
import type { CreateInvitationPayload } from "../api/invitation.api";

export function useWorkspaceInvitations(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ["workspaces", workspaceId, "invitations"],
    queryFn: () => invitationApi.list(workspaceId!),
    enabled: !!workspaceId,
  });
}

export function useSendInvitation(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateInvitationPayload) => invitationApi.create(workspaceId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId, "invitations"] });
    },
  });
}

export function useCancelInvitation(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) => invitationApi.cancel(workspaceId, invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId, "invitations"] });
    },
  });
}

export function useResendInvitation(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) => invitationApi.resend(workspaceId, invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspaces", workspaceId, "invitations"] });
    },
  });
}

export function useInvitationPreview(token: string) {
  return useQuery({
    queryKey: ["invitations", "preview", token],
    queryFn: () => invitationApi.preview(token),
    enabled: !!token,
    retry: false,
  });
}

export function useAcceptInvitation() {
  return useMutation({
    mutationFn: (token: string) => invitationApi.accept(token),
  });
}

export function useAcceptInvitationById() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) => invitationApi.acceptById(invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitations", "mine"] });
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });
}

export function useMyInvitations() {
  return useQuery({
    queryKey: ["invitations", "mine"],
    queryFn: () => invitationApi.listMine(),
  });
}

export function usePendingInvitationsByEmail(email: string | undefined) {
  return useQuery({
    queryKey: ["invitations", "pending-by-email", email],
    queryFn: () => invitationApi.pendingByEmail(email!),
    enabled: !!email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
    staleTime: 30_000,
  });
}
