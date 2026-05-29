import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { type Channel, type ChannelModel, connect } from "amqplib";

@Injectable()
export class RabbitMQPublisher implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMQPublisher.name);
  private connection!: ChannelModel;
  private channel!: Channel;
  private readonly exchange = "crash-game";

  async onModuleInit(): Promise<void> {
    await this.connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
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
        this.logger.log("Connected to RabbitMQ (publisher)");
        return;
      } catch {
        retries--;
        this.logger.warn(`RabbitMQ not ready, retrying... (${retries} left)`);
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
    throw new Error("Failed to connect to RabbitMQ after retries");
  }

  async publish(routingKey: string, payload: unknown): Promise<void> {
    const content = Buffer.from(
      JSON.stringify(payload, (_, value) =>
        typeof value === "bigint" ? value.toString() : value,
      ),
    );

    this.channel.publish(this.exchange, routingKey, content, {
      persistent: true,
    });

    this.logger.debug(`Published: ${routingKey}`);
  }
}
