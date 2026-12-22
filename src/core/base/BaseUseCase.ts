import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";

export abstract class BaseUseCase<TInput, TOutput> {
  public abstract execute(input: TInput): Promise<Result<TOutput, AppError>>;
}
