export interface OutboxEvent {
  eventName: string;
  occurredAt: Date;
}
