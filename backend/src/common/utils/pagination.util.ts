export interface PaginationQuery {
  page: number;
  limit: number;
  skip: number;
}

export interface SortQuery {
  sortBy: string;
  sortOrder: "asc" | "desc";
}

export function parsePagination(
  rawPage?: unknown,
  rawLimit?: unknown,
  defaultLimit = 20,
  maxLimit = 100,
): PaginationQuery {
  const page = Math.max(1, parseInt(String(rawPage ?? "1"), 10) || 1);
  const limit = Math.min(
    maxLimit,
    Math.max(1, parseInt(String(rawLimit ?? String(defaultLimit)), 10) || defaultLimit),
  );
  return { page, limit, skip: (page - 1) * limit };
}

export function parseSort(
  rawSortBy?: unknown,
  rawSortOrder?: unknown,
  allowedFields: string[] = ["createdAt"],
  defaultField = "createdAt",
): SortQuery {
  const sortBy =
    allowedFields.includes(String(rawSortBy ?? "")) ? String(rawSortBy) : defaultField;
  const sortOrder = rawSortOrder === "asc" ? "asc" : "desc";
  return { sortBy, sortOrder };
}
