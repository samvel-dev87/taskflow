export interface BoardColumnDto {
  id: string;
  projectId: string;
  name: string;
  color: string;
  position: number;
  isDone: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateBoardColumnDto {
  name: string;
  color?: string;
}

export interface UpdateBoardColumnDto {
  name?: string;
  color?: string;
}

export interface DeleteBoardColumnDto {
  moveToColumnId?: string;
}

export interface ReorderBoardColumnsDto {
  columnIds: string[];
}
