import { Injectable, Logger, type OnModuleInit } from "@nestjs/common";
import { type Channel, type ChannelModel, connect } from "amqplib";
import { CreditWalletUseCase } from "@/application/use-cases/credit-wallet.use-case";
import { DebitWalletUseCase } from "@/application/use-cases/debit-wallet.use-case";

@Injectable()
export class RabbitMQConsumer implements OnModuleInit {
  private readonly logger = new Logger(RabbitMQConsumer.name);
  private connection!: ChannelModel;
  private channel!: Channel;
  private readonly exchange = "crash-game";

  constructor(
    private readonly debitWallet: DebitWalletUseCase,
    private readonly creditWallet: CreditWalletUseCase,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.connect();
    await this.subscribe();
  }

  private async connect(): Promise<void> {
    const url = process.env.RABBITMQ_URL ?? "amqp://admin:admin@localhost:5672";
    let retries = 10;
    while (retries > 0) {
      try {
        this.connection = await connect(url);
        this.channel = await this.connection.createChannel();
        await this.channel.assertExchange(this.exchange, "topic", {
          durable: true,
        });
        this.logger.log("Wallets: connected to RabbitMQ (consumer)");
        return;
      } catch {
        retries--;
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }

  private async subscribe(): Promise<void> {
    const queue = await this.channel.assertQueue("wallets.game-events", {
      durable: true,
    });
    await this.channel.bindQueue(queue.queue, this.exchange, "bet.placed");
    await this.channel.bindQueue(
      queue.queue,
      this.exchange,
      "cashout.requested",
    );
    await this.channel.bindQueue(queue.queue, this.exchange, "round.crashed");

    this.channel.consume(queue.queue, async (msg) => {
      if (!msg) return;
      try {
        const payload = JSON.parse(msg.content.toString());
        const key = msg.fields.routingKey;

        if (key === "bet.placed") {
          await this.debitWallet.execute({
            playerId: payload.playerId,
            amountCents: BigInt(payload.amountCents),
            betId: payload.betId,
            roundId: payload.roundId,
          });
        } else if (key === "cashout.requested") {
          await this.creditWallet.execute({
            playerId: payload.playerId,
            amountCents: BigInt(payload.payoutCents),
            reason: `cashout bet ${payload.betId}`,
          });
        }
        // round.crashed: losers already had funds deducted at bet placement

        this.channel.ack(msg);
      } catch (err) {
        this.logger.error("Error processing wallet event", err);
        this.channel.nack(msg, false, false);
      }
    });
  }
}
