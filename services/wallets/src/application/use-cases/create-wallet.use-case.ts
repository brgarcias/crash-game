import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { v4 as uuidv4 } from "uuid";
import {
  type IWalletRepository,
  WALLET_REPOSITORY,
} from "@/domain/repositories/wallet.repository.interface";
import { Wallet } from "@/domain/wallet/wallet.aggregate";

export interface CreateWalletResult {
  walletId: string;
  playerId: string;
  balanceCents: bigint;
}

@Injectable()
export class CreateWalletUseCase {
  private readonly initialBalance: bigint;

  constructor(
    @Inject(WALLET_REPOSITORY) private readonly walletRepo: IWalletRepository,
  ) {
    this.initialBalance = BigInt(process.env.INITIAL_BALANCE_CENTS ?? "10000");
  }

  async execute(playerId: string): Promise<CreateWalletResult> {
    const existing = await this.walletRepo.findByPlayerId(playerId);
    if (existing) {
      throw new ConflictException("Wallet already exists for this player");
    }

    const wallet = Wallet.create({
      id: uuidv4(),
      playerId,
      initialBalanceCents: this.initialBalance,
    });

    await this.walletRepo.save(wallet);

    return {
      walletId: wallet.id,
      playerId: wallet.playerId,
      balanceCents: wallet.balanceCents,
    };
  }
}
