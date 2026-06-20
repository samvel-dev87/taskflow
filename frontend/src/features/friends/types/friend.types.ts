export interface PublicUserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface Friend {
  userId: string;
  friendsSince: string;
  user: PublicUserProfile;
}

export interface FriendRequest {
  id: string;
  senderId: string;
  receiverId: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  createdAt: string;
  sender: PublicUserProfile;
  receiver: PublicUserProfile;
}

export interface FriendRequestsResponse {
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
}

export interface FriendSuggestion {
  user: PublicUserProfile;
  sharedWorkspaceCount: number;
}
