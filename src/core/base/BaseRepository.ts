import type {
  PaginatedResult,
  PaginationQuery,
} from "@/core/base/PaginationDTO";

export interface BaseRepository<
  TEntity,
  TId = string | number,
  TCreateInput = Partial<TEntity>,
  TUpdateInput = Partial<TEntity>,
> {
  findById(id: TId): Promise<TEntity | null>;
  findPaginated(query: PaginationQuery): Promise<PaginatedResult<TEntity>>;
  create(data: TCreateInput): Promise<TEntity>;
  update(id: TId, data: TUpdateInput): Promise<TEntity>;
  delete(id: TId): Promise<void>;
}
