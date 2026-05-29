import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  type IWalletRepository,
  WALLET_REPOSITORY,
} from "@/domain/repositories/wallet.repository.interface";
import { RabbitMQPublisher } from "@/infrastructure/messaging/rabbitmq/rabbitmq.publisher";

export interface DebitWalletCommand {
  playerId: string;
  amountCents: bigint;
  betId: string;
  roundId: string;
}

@Injectable()
export class DebitWalletUseCase {
  private readonly logger = new Logger(DebitWalletUseCase.name);

  constructor(
    @Inject(WALLET_REPOSITORY) private readonly walletRepo: IWalletRepository,
    private readonly publisher: RabbitMQPublisher,
  ) {}

  async execute(cmd: DebitWalletCommand): Promise<void> {
    const wallet = await this.walletRepo.findByPlayerId(cmd.playerId);

    if (!wallet) {
      this.logger.warn(
        `Wallet not found for player ${cmd.playerId} — bet ${cmd.betId}`,
      );
      await this.publisher.publish("wallet.debit.failed", {
        betId: cmd.betId,
        roundId: cmd.roundId,
        reason: "wallet_not_found",
      });
      return;
    }

    try {
      wallet.debit(cmd.amountCents);
      await this.walletRepo.save(wallet);

      await this.publisher.publish("wallet.debit.success", {
        betId: cmd.betId,
        roundId: cmd.roundId,
        playerId: cmd.playerId,
        amountCents: cmd.amountCents.toString(),
      });

      this.logger.log(
        `Debited ${cmd.amountCents} cents from player ${cmd.playerId} — bet ${cmd.betId}`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "debit_failed";
      this.logger.warn(`Debit failed for player ${cmd.playerId}: ${message}`);

      await this.publisher.publish("wallet.debit.failed", {
        betId: cmd.betId,
        roundId: cmd.roundId,
        reason: message,
      });
    }
  }
}
