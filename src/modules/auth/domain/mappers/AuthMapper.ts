import type {
  AuthUserPublicDTO,
  AuthUserRecord,
} from "@/modules/auth/domain/dto/AuthDTO";
import type { AuthUserEntity } from "@/modules/auth/domain/entities/AuthUserEntity";

export function toAuthUserPublicDTO(
  source: AuthUserRecord | AuthUserEntity,
): AuthUserPublicDTO {
  return {
    id: source.id,
    username: source.username,
    email: source.email,
    fullName: source.fullName,
    role: source.role,
    classroomId: source.classroomId,
  };
}

export function toAuthContextPayload(source: AuthUserRecord | AuthUserEntity) {
  return {
    userId: source.id,
    username: source.username,
    email: source.email,
    fullName: source.fullName,
    role: source.role,
    classroomId: source.classroomId,
  };
}
