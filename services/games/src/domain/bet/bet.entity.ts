import { BetPlacedEvent } from "../events/bet-placed.event";
import { CashoutRequestedEvent } from "../events/cashout-requested.event";
import type { DomainEvent } from "../events/domain-event.interface";
import { BetStatus } from "./bet-status.enum";

export class Bet {
  readonly id: string;
  readonly roundId: string;
  readonly playerId: string;
  readonly playerName: string;
  readonly amountCents: bigint;
  private _status: BetStatus;
  private _cashOutMultiplier: number | null;
  private _payoutCents: bigint | null;
  private _events: DomainEvent[] = [];

  private constructor(params: {
    id: string;
    roundId: string;
    playerId: string;
    playerName: string;
    amountCents: bigint;
    status: BetStatus;
    cashOutMultiplier: number | null;
    payoutCents: bigint | null;
  }) {
    this.id = params.id;
    this.roundId = params.roundId;
    this.playerId = params.playerId;
    this.playerName = params.playerName;
    this.amountCents = params.amountCents;
    this._status = params.status;
    this._cashOutMultiplier = params.cashOutMultiplier;
    this._payoutCents = params.payoutCents;
  }

  static create(params: {
    id: string;
    roundId: string;
    playerId: string;
    playerName: string;
    amountCents: bigint;
  }): Bet {
    const MIN_BET = 100n; // $1.00
    const MAX_BET = 100000n; // $1,000.00

    if (params.amountCents < MIN_BET) {
      throw new Error(
        `Minimum bet is $1.00 (100 cents), got ${params.amountCents}`,
      );
    }
    if (params.amountCents > MAX_BET) {
      throw new Error(
        `Maximum bet is $1,000.00 (100000 cents), got ${params.amountCents}`,
      );
    }

    const bet = new Bet({
      ...params,
      status: BetStatus.PENDING,
      cashOutMultiplier: null,
      payoutCents: null,
    });

    bet._events.push(
      new BetPlacedEvent(
        params.roundId,
        params.id,
        params.playerId,
        params.playerName,
        params.amountCents,
      ),
    );

    return bet;
  }

  static reconstitute(params: {
    id: string;
    roundId: string;
    playerId: string;
    playerName: string;
    amountCents: bigint;
    status: BetStatus;
    cashOutMultiplier: number | null;
    payoutCents: bigint | null;
  }): Bet {
    return new Bet(params);
  }

  activate(): void {
    if (this._status !== BetStatus.PENDING) {
      throw new Error(`Cannot activate bet in status ${this._status}`);
    }
    this._status = BetStatus.ACTIVE;
  }

  cancel(): void {
    if (
      this._status !== BetStatus.PENDING &&
      this._status !== BetStatus.ACTIVE
    ) {
      throw new Error(`Cannot cancel bet in status ${this._status}`);
    }
    this._status = BetStatus.CANCELLED;

    this._events.push(
      new CashoutRequestedEvent(
        this.roundId,
        this.id,
        this.playerId,
        this._payoutCents,
      ),
    );
  }

  cashOut(multiplier: number): void {
    if (this._status !== BetStatus.ACTIVE) {
      throw new Error(`Cannot cash out bet in status ${this._status}`);
    }
    if (multiplier < 1) {
      throw new Error("Cash out multiplier must be >= 1");
    }

    this._cashOutMultiplier = multiplier;
    // Use integer math: payout = floor(amountCents * multiplier * 100) / 100
    // Actually: payout = floor(amountCents * multiplier) in cents
    // multiplier has 2 decimal places, so multiply by 100 for precision then divide
    const multiplierInt = BigInt(Math.floor(multiplier * 100));
    this._payoutCents = (this.amountCents * multiplierInt) / 100n;
    this._status = BetStatus.CASHED_OUT;

    this._events.push(
      new CashoutRequestedEvent(
        this.roundId,
        this.id,
        this.playerId,
        this._payoutCents,
      ),
    );
  }

  lose(): void {
    if (this._status !== BetStatus.ACTIVE) {
      throw new Error(`Cannot mark bet as lost in status ${this._status}`);
    }
    this._status = BetStatus.LOST;
  }

  get status(): BetStatus {
    return this._status;
  }
  get cashOutMultiplier(): number | null {
    return this._cashOutMultiplier;
  }
  get payoutCents(): bigint | null {
    return this._payoutCents;
  }
  get isPending(): boolean {
    return this._status === BetStatus.PENDING;
  }
  get isActive(): boolean {
    return this._status === BetStatus.ACTIVE;
  }
  get isCashedOut(): boolean {
    return this._status === BetStatus.CASHED_OUT;
  }
  get isLost(): boolean {
    return this._status === BetStatus.LOST;
  }

  pullEvents(): DomainEvent[] {
    const events = [...this._events];
    this._events = [];
    return events;
  }
}
