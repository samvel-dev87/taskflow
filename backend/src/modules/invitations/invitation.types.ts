import type { Role } from "@prisma/client";

export interface CreateInvitationDto {
  email: string;
  role?: Role;
}

export interface AcceptInvitationDto {
  token: string;
}

export interface InvitationPreviewDto {
  email: string;
  role: Role;
  workspace: {
    id: string;
    name: string;
    slug: string;
  };
  invitedBy: {
    name: string;
  };
  expiresAt: Date;
  isExpired: boolean;
  isAccepted: boolean;
}

export interface WorkspaceInvitationDto {
  id: string;
  email: string;
  role: Role;
  expiresAt: Date;
  createdAt: Date;
  invitedBy: {
    id: string;
    name: string;
    email: string;
  };
}

export interface AcceptInvitationResultDto {
  workspace: {
    id: string;
    name: string;
    slug: string;
  };
  role: Role;
}

export interface MyInvitationDto {
  id: string;
  role: Role;
  expiresAt: Date;
  createdAt: Date;
  workspace: {
    id: string;
    name: string;
    slug: string;
  };
  invitedBy: {
    name: string;
  };
}

export interface PendingInvitationHintDto {
  id: string;
  role: Role;
  workspaceName: string;
  invitedByName: string;
}
