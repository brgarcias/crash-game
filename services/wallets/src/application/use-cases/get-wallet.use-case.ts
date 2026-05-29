import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  type IWalletRepository,
  WALLET_REPOSITORY,
} from "@/domain/repositories/wallet.repository.interface";
import { Wallet } from "@/domain/wallet/wallet.aggregate";

@Injectable()
export class GetWalletUseCase {
  constructor(
    @Inject(WALLET_REPOSITORY) private readonly walletRepo: IWalletRepository,
  ) {}

  async execute(playerId: string): Promise<Wallet> {
    const wallet = await this.walletRepo.findByPlayerId(playerId);
    if (!wallet) throw new NotFoundException("Wallet not found");
    return wallet;
  }
}
