import type { DomainEvent } from "./domain-event.interface";

export class RoundCrashedEvent implements DomainEvent {
  eventName = "round.crashed";
  occurredAt = new Date();

  constructor(
    public readonly roundId: string,
    public readonly crashMultiplier: number,
    public readonly loserBetIds: string[],
  ) {}
}
