import { err, ok, type Result } from "@/core/base/Result";
import {
  type AppError,
  DomainError,
  NotFoundError,
} from "@/core/errors/AppError";
import type {
  CreateVpnGroupDTO,
  UpdateVpnGroupDTO,
  VpnGroupResponseDTO,
} from "@/modules/vpn-groups/domain/dto/VpnGroupDTO";
import { VpnGroupEntity } from "@/modules/vpn-groups/domain/entities/VpnGroupEntity";
import type { VpnGroupRepositoryInterface } from "@/modules/vpn-groups/domain/interfaces/VpnGroupInterfaces";
import { toVpnGroupResponseDTO } from "@/modules/vpn-groups/domain/mappers/VpnGroupMapper";

export class VpnGroupService {
  private readonly repository: VpnGroupRepositoryInterface;

  constructor(repository: VpnGroupRepositoryInterface) {
    this.repository = repository;
  }

  public async list(): Promise<
    Result<readonly VpnGroupResponseDTO[], AppError>
  > {
    const rows = await this.repository.list();
    return ok(rows.map(toVpnGroupResponseDTO));
  }

  public async getById(
    id: number,
  ): Promise<Result<VpnGroupResponseDTO, AppError>> {
    const row = await this.repository.findById(id);
    if (!row) {
      return err(new NotFoundError("Grup VPN tidak ditemukan"));
    }
    return ok(toVpnGroupResponseDTO(row));
  }

  public async create(
    input: CreateVpnGroupDTO,
  ): Promise<Result<VpnGroupResponseDTO, AppError>> {
    const valid = VpnGroupEntity.validateCreate(input);
    if (valid.isErr) {
      return err(valid.error);
    }

    const existing = await this.repository.findByName(valid.value.name);
    if (existing) {
      return err(
        new DomainError(`Grup VPN '${valid.value.name}' sudah terdaftar`),
      );
    }

    const created = await this.repository.create(valid.value);
    return ok(toVpnGroupResponseDTO(created));
  }

  public async update(
    id: number,
    input: UpdateVpnGroupDTO,
  ): Promise<Result<VpnGroupResponseDTO, AppError>> {
    const current = await this.repository.findById(id);
    if (!current) {
      return err(new NotFoundError("Grup VPN tidak ditemukan"));
    }

    const valid = VpnGroupEntity.validateCreate({
      name: input.name ?? current.name,
      description:
        input.description === undefined
          ? current.description
          : input.description,
      defaultMaxSessions:
        input.defaultMaxSessions ?? current.defaultMaxSessions,
    });
    if (valid.isErr) {
      return err(valid.error);
    }

    const updated = await this.repository.update(id, valid.value);
    return ok(toVpnGroupResponseDTO(updated));
  }

  public async remove(
    id: number,
  ): Promise<Result<{ readonly deleted: true }, AppError>> {
    const current = await this.repository.findById(id);
    if (!current) {
      return err(new NotFoundError("Grup VPN tidak ditemukan"));
    }
    await this.repository.delete(id);
    return ok({ deleted: true });
  }
}
