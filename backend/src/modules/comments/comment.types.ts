export interface CommentUserDto {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface CommentDto {
  id: string;
  taskId: string;
  userId: string;
  content: string;
  isEdited: boolean;
  createdAt: Date;
  updatedAt: Date;
  user: CommentUserDto;
}

export interface CreateCommentDto {
  content: string;
}

export interface UpdateCommentDto {
  content: string;
}

export interface ListCommentsQuery {
  page?: number;
  limit?: number;
}
