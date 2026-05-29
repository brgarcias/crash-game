import type { DomainEvent } from "./domain-event.interface";

export class CashoutRequestedEvent implements DomainEvent {
  readonly eventName = "cashout.requested";
  readonly occurredAt = new Date();

  constructor(
    public readonly roundId: string,
    public readonly betId: string,
    public readonly playerId: string,
    public readonly payoutCents: bigint | null,
  ) {}
}
