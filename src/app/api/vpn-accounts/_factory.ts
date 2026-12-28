import { VpnAccountService } from "@/modules/vpn-accounts/application/services/VpnAccountService";
import { CreateVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/CreateVpnAccountUseCase";
import { DeleteVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/DeleteVpnAccountUseCase";
import { GetVpnAccountByIdUseCase } from "@/modules/vpn-accounts/application/usecases/GetVpnAccountByIdUseCase";
import { ImportVpnAccountsUseCase } from "@/modules/vpn-accounts/application/usecases/ImportVpnAccountsUseCase";
import { PaginateVpnAccountsUseCase } from "@/modules/vpn-accounts/application/usecases/PaginateVpnAccountsUseCase";
import { PreviewVpnAccountImportUseCase } from "@/modules/vpn-accounts/application/usecases/PreviewVpnAccountImportUseCase";
import { RestoreVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/RestoreVpnAccountUseCase";
import { UnblockVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/UnblockVpnAccountUseCase";
import { UpdateVpnAccountUseCase } from "@/modules/vpn-accounts/application/usecases/UpdateVpnAccountUseCase";
import { VpnAccountController } from "@/modules/vpn-accounts/infrastructure/http/VpnAccountController";
import { VpnAccountImportController } from "@/modules/vpn-accounts/infrastructure/http/VpnAccountImportController";
import { PrismaVpnAccountRepository } from "@/modules/vpn-accounts/infrastructure/repo/PrismaVpnAccountRepository";
import { ExcelJsVpnAccountAdapter } from "@/modules/vpn-accounts/infrastructure/spreadsheet/ExcelJsVpnAccountAdapter";
import { PrismaVpnGroupRepository } from "@/modules/vpn-groups/infrastructure/repo/PrismaVpnGroupRepository";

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
    unblockUseCase: new UnblockVpnAccountUseCase(repository),
  });

  return new VpnAccountController(service);
}

export function createVpnAccountImportController(): VpnAccountImportController {
  const spreadsheet = new ExcelJsVpnAccountAdapter();
  const accountRepository = new PrismaVpnAccountRepository();
  const groupRepository = new PrismaVpnGroupRepository();

  return new VpnAccountImportController(
    spreadsheet,
    groupRepository,
    new PreviewVpnAccountImportUseCase(
      spreadsheet,
      accountRepository,
      groupRepository,
    ),
    new ImportVpnAccountsUseCase(
      spreadsheet,
      accountRepository,
      groupRepository,
    ),
  );
}
