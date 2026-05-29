import { Inject, Injectable, Logger, type OnModuleInit } from "@nestjs/common";
import { type Channel, type ChannelModel, connect } from "amqplib";
import {
  type IRoundRepository,
  ROUND_REPOSITORY,
} from "@/domain/repositories/round.repository.interface";
import { GameGateway } from "@/presentation/gateways/game.gateway";

@Injectable()
export class RabbitMQConsumer implements OnModuleInit {
  private readonly logger = new Logger(RabbitMQConsumer.name);
  private connection!: ChannelModel;
  private channel!: Channel;
  private readonly exchange = "crash-game";

  constructor(
    @Inject(ROUND_REPOSITORY) private readonly roundRepo: IRoundRepository,
    private readonly gateway: GameGateway,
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
        this.logger.log("Connected to RabbitMQ (consumer)");
        return;
      } catch {
        retries--;
        this.logger.warn(`RabbitMQ not ready, retrying... (${retries} left)`);
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }

  private async subscribe(): Promise<void> {
    const queue = await this.channel.assertQueue("games.wallet-events", {
      durable: true,
    });

    await this.channel.bindQueue(
      queue.queue,
      this.exchange,
      "wallet.debit.success",
    );
    await this.channel.bindQueue(
      queue.queue,
      this.exchange,
      "wallet.debit.failed",
    );

    this.channel.consume(queue.queue, async (msg) => {
      if (!msg) return;
      try {
        const payload = JSON.parse(msg.content.toString());
        const routingKey = msg.fields.routingKey;

        this.logger.log(`Received message: ${routingKey}`);

        if (routingKey === "wallet.debit.success") {
          await this.handleDebitSuccess(payload);
        } else if (routingKey === "wallet.debit.failed") {
          await this.handleDebitFailed(payload);
        }

        this.channel.ack(msg);
      } catch (err) {
        this.logger.error("Error processing message", err);
        this.channel.nack(msg, false, false);
      }
    });
  }

  private async handleDebitSuccess(payload: {
    betId: string;
    roundId: string;
  }): Promise<void> {
    this.logger.log(
      `handleDebitSuccess: betId=${payload.betId} roundId=${payload.roundId}`,
    );
    const round = await this.roundRepo.findById(payload.roundId);
    this.logger.log(
      `Round found: ${!!round}, bet found: ${!!round?.getBet(payload.betId)}`,
    );
    if (!round) return;

    const bet = round.getBet(payload.betId);
    if (!bet?.isPending) return;

    bet.activate();
    await this.roundRepo.save(round);

    this.gateway.emitBetConfirmed({
      betId: bet.id,
      playerId: bet.playerId,
      playerName: bet.playerName,
      amountCents: bet.amountCents.toString(),
      status: bet.status,
    });
  }

  private async handleDebitFailed(payload: {
    betId: string;
    roundId: string;
  }): Promise<void> {
    const round = await this.roundRepo.findById(payload.roundId);
    if (!round) return;

    const bet = round.getBet(payload.betId);
    if (!bet) return;

    bet.cancel();
    await this.roundRepo.save(round);
    this.logger.warn(`Bet ${payload.betId} cancelled — wallet debit failed`);
  }
}
