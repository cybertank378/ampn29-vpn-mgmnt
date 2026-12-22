import type {
  AuthLogRecord,
  AuthLogResponseDTO,
} from "@/modules/auth-logs/domain/dto/AuthLogDTO";

export function toAuthLogResponseDTO(
  record: AuthLogRecord,
): AuthLogResponseDTO {
  const reply = record.reply ?? "Unknown";
  return {
    id: record.id.toString(),
    username: record.username,
    reply,
    isAccepted: reply === "Access-Accept",
    calledStationId: record.calledStationId,
    callingStationId: record.callingStationId,
    authDate: record.authDate.toISOString(),
  };
}
