export type Result<T, E> = OkResult<T, E> | ErrResult<T, E>;

export class OkResult<T, E> {
  public readonly isOk = true;
  public readonly isErr = false;
  public readonly value: T;

  constructor(value: T) {
    this.value = value;
  }

  public map<U>(fn: (value: T) => U): Result<U, E> {
    return ok(fn(this.value));
  }

  public unwrapOr(_fallback: T): T {
    return this.value;
  }
}

export class ErrResult<T, E> {
  public readonly isOk = false;
  public readonly isErr = true;
  public readonly error: E;

  constructor(error: E) {
    this.error = error;
  }

  public map<U>(_fn: (value: T) => U): Result<U, E> {
    return err(this.error);
  }

  public unwrapOr(fallback: T): T {
    return fallback;
  }
}

export function ok<T, E = never>(value: T): Result<T, E> {
  return new OkResult<T, E>(value);
}

export function err<T = never, E = unknown>(error: E): Result<T, E> {
  return new ErrResult<T, E>(error);
}
