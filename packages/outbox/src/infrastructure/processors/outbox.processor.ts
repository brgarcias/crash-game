import { Injectable, Logger, Inject } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";

import {
  type IOutboxRepository,
  OUTBOX_REPOSITORY,
} from "../../domain/outbox.repository.interface";
import {
  MESSAGE_PUBLISHER,
  type IMessagePublisher,
} from "../../domain/message-publisher.interface";

@Injectable()
export class OutboxProcessor {
  private readonly logger = new Logger(OutboxProcessor.name);

  constructor(
    @Inject(OUTBOX_REPOSITORY)
    private readonly outboxRepository: IOutboxRepository,

    @Inject(MESSAGE_PUBLISHER)
    private readonly publisher: IMessagePublisher,
  ) {}

  @Cron(CronExpression.EVERY_SECOND)
  async process(): Promise<void> {
    const events = await this.outboxRepository.getUnprocessedEvents();

    for (const event of events) {
      try {
        await this.publisher.publish(event.eventName, event.payload);

        await this.outboxRepository.markAsProcessed(event.id);

        this.logger.debug(`Processed outbox event ${event.id}`);
      } catch (error) {
        this.logger.error(`Failed processing outbox event ${event.id}`, error);
      }
    }
  }
}
