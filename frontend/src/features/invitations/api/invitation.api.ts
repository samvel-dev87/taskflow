import { apiClient } from "@api/axios";
import type { ApiSuccessResponse } from "@api/types";
import type { WorkspaceRole } from "../types/workspace.types";

export interface WorkspaceInvitation {
  id: string;
  email: string;
  role: WorkspaceRole;
  expiresAt: string;
  createdAt: string;
  invitedBy: {
    id: string;
    name: string;
    email: string;
  };
}

export interface InvitationPreview {
  email: string;
  role: WorkspaceRole;
  workspace: {
    id: string;
    name: string;
    slug: string;
  };
  invitedBy: {
    name: string;
  };
  expiresAt: string;
  isExpired: boolean;
  isAccepted: boolean;
}

export interface AcceptInvitationResult {
  workspace: {
    id: string;
    name: string;
    slug: string;
  };
  role: WorkspaceRole;
}

export interface MyInvitation {
  id: string;
  role: WorkspaceRole;
  expiresAt: string;
  createdAt: string;
  workspace: {
    id: string;
    name: string;
    slug: string;
  };
  invitedBy: {
    name: string;
  };
}

export interface PendingInvitationHint {
  id: string;
  role: WorkspaceRole;
  workspaceName: string;
  invitedByName: string;
}

export interface CreateInvitationPayload {
  email: string;
  role?: WorkspaceRole;
}

export const invitationApi = {
  create(workspaceId: string, payload: CreateInvitationPayload): Promise<WorkspaceInvitation> {
    return apiClient
      .post<ApiSuccessResponse<{ invitation: WorkspaceInvitation }>>(
        `/workspaces/${workspaceId}/invitations`,
        payload,
      )
      .then((r) => r.data.data.invitation);
  },

  list(workspaceId: string): Promise<WorkspaceInvitation[]> {
    return apiClient
      .get<ApiSuccessResponse<{ invitations: WorkspaceInvitation[] }>>(
        `/workspaces/${workspaceId}/invitations`,
      )
      .then((r) => r.data.data.invitations);
  },

  cancel(workspaceId: string, invitationId: string): Promise<void> {
    return apiClient
      .delete(`/workspaces/${workspaceId}/invitations/${invitationId}`)
      .then(() => undefined);
  },

  resend(workspaceId: string, invitationId: string): Promise<WorkspaceInvitation> {
    return apiClient
      .post<ApiSuccessResponse<{ invitation: WorkspaceInvitation }>>(
        `/workspaces/${workspaceId}/invitations/${invitationId}/resend`,
      )
      .then((r) => r.data.data.invitation);
  },

  preview(token: string): Promise<InvitationPreview> {
    return apiClient
      .get<ApiSuccessResponse<{ invitation: InvitationPreview }>>("/invitations/preview", {
        params: { token },
      })
      .then((r) => r.data.data.invitation);
  },

  accept(token: string): Promise<AcceptInvitationResult> {
    return apiClient
      .post<ApiSuccessResponse<AcceptInvitationResult>>("/invitations/accept", { token })
      .then((r) => r.data.data);
  },

  acceptById(invitationId: string): Promise<AcceptInvitationResult> {
    return apiClient
      .post<ApiSuccessResponse<AcceptInvitationResult>>(`/invitations/${invitationId}/accept`)
      .then((r) => r.data.data);
  },

  listMine(): Promise<MyInvitation[]> {
    return apiClient
      .get<ApiSuccessResponse<{ invitations: MyInvitation[] }>>("/invitations/mine")
      .then((r) => r.data.data.invitations);
  },

  pendingByEmail(email: string): Promise<PendingInvitationHint[]> {
    return apiClient
      .get<ApiSuccessResponse<{ invitations: PendingInvitationHint[] }>>("/invitations/pending-by-email", {
        params: { email },
      })
      .then((r) => r.data.data.invitations);
  },
};
