import type { UserRole } from "@/generated/prisma/enums";

export interface AuthContext {
  readonly userId: number;
  readonly username: string;
  readonly email: string | null;
  readonly fullName: string;
  readonly role: UserRole;
  readonly classroomId: number | null;
}
