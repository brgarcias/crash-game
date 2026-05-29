import { type OutboxEvent } from "./outbox-event.interface";
import { OutboxOrmEntity } from "../infrastructure/entities/outbox.orm-entity";

export const OUTBOX_REPOSITORY = Symbol("OUTBOX_REPOSITORY");

export interface IOutboxRepository {
  saveEvents(events: OutboxEvent[]): Promise<void>;
  getUnprocessedEvents(limit?: number): Promise<OutboxOrmEntity[]>;
  markAsProcessed(id: string): Promise<void>;
}
