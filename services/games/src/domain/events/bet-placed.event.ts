import type { DomainEvent } from "./domain-event.interface";

export class BetPlacedEvent implements DomainEvent {
  eventName = "bet.placed";
  occurredAt = new Date();

  constructor(
    public readonly roundId: string,
    public readonly betId: string,
    public readonly playerId: string,
    public readonly playerName: string,
    public readonly amountCents: bigint,
  ) {}
}
