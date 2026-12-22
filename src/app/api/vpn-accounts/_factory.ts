import { VpnAccountService } from "@/modules/vpn-accounts/application/services/VpnAccountService";
import { CreateVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/CreateVpnAccountUseCase";
import { DeleteVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/DeleteVpnAccountUseCase";
import { GetVpnAccountByIdUseCase } from "@/modules/vpn-accounts/application/usecases/GetVpnAccountByIdUseCase";
import { PaginateVpnAccountsUseCase } from "@/modules/vpn-accounts/application/usecases/PaginateVpnAccountsUseCase";
import { RestoreVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/RestoreVpnAccountUseCase";
import { UpdateVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/UpdateVpnAccountUseCase";
import { VpnAccountController } from "@/modules/vpn-accounts/infrastructure/http/VpnAccountController";
import { PrismaVpnAccountRepository } from "@/modules/vpn-accounts/infrastructure/repo/PrismaVpnAccountRepository";

export function createVpnAccountController(): VpnAccountController {
  const repository = new PrismaVpnAccountRepository();
  const service = new VpnAccountService({
    repository,
    createUseCase: new CreateVpnAccountUseCase(repository),
    paginateUseCase: new PaginateVpnAccountsUseCase(repository),
    getByIdUseCase: new GetVpnAccountByIdUseCase(repository),
    updateUseCase: new UpdateVpnAccountUseCase(repository),
    deleteUseCase: new DeleteVpnAccountUseCase(repository),
    restoreUseCase: new RestoreVpnAccountUseCase(repository),
  });

  return new VpnAccountController(service);
}
