import { BaseEntity } from "@/core/base/BaseEntity";
import { err, ok, type Result } from "@/core/base/Result";
import { ForbiddenError } from "@/core/errors/AppError";
import type { AuthUserRecord } from "@/modules/auth/domain/dto/AuthDTO";

export class AuthUserEntity extends BaseEntity<AuthUserRecord, number> {
  private constructor(record: AuthUserRecord) {
    super(record.id, record);
  }

  public static fromRecord(record: AuthUserRecord): AuthUserEntity {
    return new AuthUserEntity(record);
  }

  public get username(): string {
    return this.props.username;
  }

  public get email(): string | null {
    return this.props.email;
  }

  public get fullName(): string {
    return this.props.fullName;
  }

  public get passwordHash(): string {
    return this.props.passwordHash;
  }

  public get role(): AuthUserRecord["role"] {
    return this.props.role;
  }

  public get classroomId(): number | null {
    return this.props.classroomId;
  }

  public get isActive(): boolean {
    return this.props.isActive;
  }

  public assertCanLogin(): Result<true, ForbiddenError> {
    if (!this.props.isActive) {
      return err(new ForbiddenError("Akun Anda sedang dinonaktifkan"));
    }
    return ok(true);
  }
}
