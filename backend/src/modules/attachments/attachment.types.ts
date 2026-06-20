export interface AttachmentUserDto {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface AttachmentDto {
  id: string;
  taskId: string;
  uploadedById: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  publicId: string | null;
  createdAt: Date;
  uploadedBy: AttachmentUserDto;
}

export interface ListAttachmentsQuery {
  page?: number;
  limit?: number;
}
