import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  type IWalletRepository,
  WALLET_REPOSITORY,
} from "@/domain/repositories/wallet.repository.interface";

export interface CreditWalletCommand {
  playerId: string;
  amountCents: bigint;
  reason: string;
}

@Injectable()
export class CreditWalletUseCase {
  private readonly logger = new Logger(CreditWalletUseCase.name);

  constructor(
    @Inject(WALLET_REPOSITORY) private readonly walletRepo: IWalletRepository,
  ) {}

  async execute(cmd: CreditWalletCommand): Promise<void> {
    const wallet = await this.walletRepo.findByPlayerId(cmd.playerId);
    if (!wallet) {
      this.logger.error(
        `Cannot credit — wallet not found for player ${cmd.playerId}`,
      );
      return;
    }

    wallet.credit(cmd.amountCents);
    await this.walletRepo.save(wallet);

    this.logger.log(
      `Credited ${cmd.amountCents} cents to player ${cmd.playerId} — ${cmd.reason}`,
    );
  }
}
