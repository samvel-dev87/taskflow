export interface UpdateProfileDto {
  name?: string;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export interface UserProfileDto {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  isEmailVerified: boolean;
  createdAt: Date;
  hasPassword: boolean;
}

export interface PublicUserProfileDto {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface WorkspaceUserProfileDto extends PublicUserProfileDto {
  email: string;
}
