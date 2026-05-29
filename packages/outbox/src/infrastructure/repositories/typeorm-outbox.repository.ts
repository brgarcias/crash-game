import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import { type IOutboxRepository } from "../../domain/outbox.repository.interface";

import { type OutboxEvent } from "../../domain/outbox-event.interface";

import { OutboxOrmEntity } from "../entities/outbox.orm-entity";
import { EventSerializer } from "../serializers/event.serializer";

@Injectable()
export class TypeOrmOutboxRepository implements IOutboxRepository {
  constructor(
    @InjectRepository(OutboxOrmEntity)
    private readonly repository: Repository<OutboxOrmEntity>,
  ) {}

  async saveEvents(events: OutboxEvent[]): Promise<void> {
    if (events.length === 0) {
      return;
    }

    const entities = events.map((event) =>
      this.repository.create({
        eventName: event.eventName,
        payload: EventSerializer.serialize(event),
        processed: false,
      }),
    );

    await this.repository.save(entities);
  }

  async getUnprocessedEvents(limit = 100): Promise<OutboxOrmEntity[]> {
    return this.repository.find({
      where: {
        processed: false,
      },
      take: limit,
      order: {
        createdAt: "ASC",
      },
    });
  }

  async markAsProcessed(id: string): Promise<void> {
    await this.repository.update(id, {
      processed: true,
      processedAt: new Date(),
    });
  }
}
