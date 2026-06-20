import { comparePassword, hashPassword } from "@common/utils/hash.util";
import { uploadToCloudinary } from "@config/cloudinary";
import { BadRequestError, ForbiddenError, NotFoundError } from "@common/errors";
import * as authRepository from "@modules/auth/auth.repository";
import * as workspaceRepository from "@modules/workspaces/workspace.repository";
import * as userRepository from "./user.repository";
import type {
  ChangePasswordDto,
  PublicUserProfileDto,
  UpdateProfileDto,
  UserProfileDto,
  WorkspaceUserProfileDto,
} from "./user.types";

function toUserProfileDto(user: userRepository.UserProfileRecord): UserProfileDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    isEmailVerified: user.isEmailVerified,
    createdAt: user.createdAt,
    hasPassword: !!user.password,
  };
}

function toPublicProfile(user: {
  id: string;
  name: string;
  avatarUrl: string | null;
}): PublicUserProfileDto {
  return {
    id: user.id,
    name: user.name,
    avatarUrl: user.avatarUrl,
  };
}

export async function getMyProfile(userId: string): Promise<UserProfileDto> {
  const user = await userRepository.findProfileById(userId);
  if (!user) throw new NotFoundError("User not found");
  return toUserProfileDto(user);
}

export async function updateMyProfile(userId: string, dto: UpdateProfileDto): Promise<UserProfileDto> {
  if (!dto.name) {
    throw new BadRequestError("No profile fields to update");
  }

  const user = await userRepository.updateProfile(userId, { name: dto.name });
  return toUserProfileDto(user);
}

export async function uploadMyAvatar(
  userId: string,
  file: Express.Multer.File,
): Promise<UserProfileDto> {
  if (!file) {
    throw new BadRequestError("No file uploaded");
  }

  const uploadResult = await uploadToCloudinary(
    file.buffer,
    file.originalname,
    "taskflow/avatars",
    file.mimetype,
  );
  const user = await userRepository.updateProfile(userId, { avatarUrl: uploadResult.fileUrl });
  return toUserProfileDto(user);
}

export async function changeMyPassword(userId: string, dto: ChangePasswordDto): Promise<void> {
  const user = await authRepository.findFullUserById(userId);
  if (!user) throw new NotFoundError("User not found");

  if (!user.password) {
    throw new BadRequestError("This account uses Google sign-in. Password cannot be changed here.");
  }

  const isValid = await comparePassword(dto.currentPassword, user.password);
  if (!isValid) {
    throw new BadRequestError("Current password is incorrect");
  }

  const hashedPassword = await hashPassword(dto.newPassword);
  await userRepository.updatePassword(userId, hashedPassword);
  await authRepository.deleteAllUserRefreshTokens(userId);
}

export async function getPublicProfile(
  actorId: string,
  targetUserId: string,
): Promise<PublicUserProfileDto> {
  if (actorId === targetUserId) {
    const user = await userRepository.findProfileById(targetUserId);
    if (!user) throw new NotFoundError("User not found");
    return toPublicProfile(user);
  }

  const sharesWorkspace = await userRepository.usersShareWorkspace(actorId, targetUserId);
  if (!sharesWorkspace) {
    throw new ForbiddenError("You do not have access to this profile");
  }

  const user = await userRepository.findProfileById(targetUserId);
  if (!user) throw new NotFoundError("User not found");
  return toPublicProfile(user);
}

export async function listWorkspaceProfiles(
  workspaceId: string,
  actorId: string,
): Promise<WorkspaceUserProfileDto[]> {
  const membership = await workspaceRepository.findMembership(workspaceId, actorId);
  if (!membership) {
    throw new ForbiddenError("You are not a member of this workspace");
  }

  const users = await userRepository.listWorkspaceUserProfiles(workspaceId);
  return users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
  }));
}
