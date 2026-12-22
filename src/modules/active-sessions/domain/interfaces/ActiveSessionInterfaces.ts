import type {
  ActiveSessionFilter,
  ActiveSessionRecord,
} from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";

export interface ActiveSessionRepositoryInterface {
  findPaginated(filter: ActiveSessionFilter): Promise<{
    readonly items: readonly ActiveSessionRecord[];
    readonly total: number;
  }>;
  findById(radAcctId: bigint): Promise<ActiveSessionRecord | null>;
  countActive(): Promise<number>;
  forceClose(radAcctId: bigint, now: Date): Promise<ActiveSessionRecord | null>;
}
