export interface PaginationMeta {
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
}

export interface PaginationQuery {
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
}

export interface PaginatedResult<T> {
  readonly items: readonly T[];
  readonly meta: PaginationMeta;
}

export function buildPaginationMeta(
  page: number,
  limit: number,
  total: number,
): PaginationMeta {
  const safeLimit = limit > 0 ? limit : 20;
  const totalPages = total === 0 ? 0 : Math.ceil(total / safeLimit);
  return { page, limit: safeLimit, total, totalPages };
}
