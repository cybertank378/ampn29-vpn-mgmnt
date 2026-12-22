import type { PaginationQuery } from "@/core/base/PaginationDTO";

export function parsePaginationQuery(
  searchParams: URLSearchParams,
  defaultLimit = 20,
  maxLimit = 100,
): PaginationQuery {
  const rawPage = Number(searchParams.get("page") ?? "1");
  const rawLimit = Number(searchParams.get("limit") ?? String(defaultLimit));
  const search = searchParams.get("search")?.trim() || undefined;

  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isInteger(rawLimit) && rawLimit > 0
      ? Math.min(rawLimit, maxLimit)
      : defaultLimit;

  return { page, limit, search };
}
