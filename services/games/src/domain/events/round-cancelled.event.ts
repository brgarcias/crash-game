import type { DomainEvent } from "./domain-event.interface";

export class RoundCancelledEvent implements DomainEvent {
  readonly eventName = "round.cancelled";
  readonly occurredAt = new Date();

  constructor(
    public readonly roundId: string,
    public readonly cancelledBetIds: string[],
  ) {}
}
