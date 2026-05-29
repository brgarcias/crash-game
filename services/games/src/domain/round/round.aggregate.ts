import { Bet } from "../bet/bet.entity";
import { BetStatus } from "../bet/bet-status.enum";
import type { DomainEvent } from "../events/domain-event.interface";
import { RoundCancelledEvent } from "../events/round-cancelled.event";
import { RoundCrashedEvent } from "../events/round-crashed.event";
import { RoundStatus } from "./round-status.enum";

export class Round {
  readonly id: string;
  readonly serverSeed: string;
  readonly publicSeed: string;
  readonly crashPoint: number;
  private readonly _bets: Map<string, Bet>;
  private _status: RoundStatus;
  private _startedAt: Date | null;
  private _crashedAt: Date | null;
  private _events: DomainEvent[] = [];

  private constructor(params: {
    id: string;
    serverSeed: string;
    publicSeed: string;
    crashPoint: number;
    status: RoundStatus;
    bets: Bet[];
    startedAt: Date | null;
    crashedAt: Date | null;
  }) {
    this.id = params.id;
    this.serverSeed = params.serverSeed;
    this.publicSeed = params.publicSeed;
    this.crashPoint = params.crashPoint;
    this._status = params.status;
    this._bets = new Map(params.bets.map((b) => [b.id, b]));
    this._startedAt = params.startedAt;
    this._crashedAt = params.crashedAt;
  }

  static create(params: {
    id: string;
    serverSeed: string;
    publicSeed: string;
    crashPoint: number;
  }): Round {
    if (params.crashPoint < 1) {
      throw new Error("Crash point must be >= 1");
    }
    return new Round({
      ...params,
      status: RoundStatus.BETTING,
      bets: [],
      startedAt: null,
      crashedAt: null,
    });
  }

  static reconstitute(params: {
    id: string;
    serverSeed: string;
    publicSeed: string;
    crashPoint: number;
    status: RoundStatus;
    bets: Bet[];
    startedAt: Date | null;
    crashedAt: Date | null;
  }): Round {
    return new Round(params);
  }

  placeBet(bet: Bet): void {
    if (this._status !== RoundStatus.BETTING) {
      throw new Error("Cannot place bet: round is not in betting phase");
    }
    const existingBet = [...this._bets.values()].find(
      (b) => b.playerId === bet.playerId && b.status !== BetStatus.CANCELLED,
    );
    if (existingBet) {
      throw new Error("Player already has an active bet in this round");
    }
    this._bets.set(bet.id, bet);
  }

  start(): void {
    if (this._status !== RoundStatus.BETTING) {
      throw new Error("Cannot start round: not in betting phase");
    }

    const activeBets = [...this._bets.values()].filter((bet) => bet.isActive);

    if (activeBets.length === 0) {
      throw new Error("Cannot start round without active bets");
    }

    this._status = RoundStatus.RUNNING;
    this._startedAt = new Date();
  }

  cancel(): void {
    if (this._status !== RoundStatus.BETTING) {
      throw new Error("Cannot cancel round: not in betting phase");
    }

    this._status = RoundStatus.CANCELLED;

    const cancelledBetIds: string[] = [];

    for (const bet of this._bets.values()) {
      if (bet.isPending || bet.isActive) {
        bet.cancel();

        cancelledBetIds.push(bet.id);
      }
    }

    this._events.push(new RoundCancelledEvent(this.id, cancelledBetIds));
  }

  cashOutBet(betId: string, currentMultiplier: number): Bet {
    if (this._status !== RoundStatus.RUNNING) {
      throw new Error("Cannot cash out: round is not running");
    }
    const bet = this._bets.get(betId);
    if (!bet) throw new Error("Bet not found");
    bet.cashOut(currentMultiplier);
    return bet;
  }

  crash(): void {
    if (this._status !== RoundStatus.RUNNING) {
      throw new Error("Cannot crash: round is not running");
    }
    this._status = RoundStatus.CRASHED;
    this._crashedAt = new Date();

    const loserIds: string[] = [];
    for (const bet of this._bets.values()) {
      if (bet.isActive) {
        bet.lose();
        loserIds.push(bet.id);
      }
    }

    this._events.push(
      new RoundCrashedEvent(this.id, this.crashPoint, loserIds),
    );
  }

  getBet(betId: string): Bet | undefined {
    return this._bets.get(betId);
  }

  getBetByPlayerId(playerId: string): Bet | undefined {
    return [...this._bets.values()].find((b) => b.playerId === playerId);
  }

  get status(): RoundStatus {
    return this._status;
  }
  get bets(): Bet[] {
    return [...this._bets.values()];
  }
  get startedAt(): Date | null {
    return this._startedAt;
  }
  get crashedAt(): Date | null {
    return this._crashedAt;
  }
  get isBetting(): boolean {
    return this._status === RoundStatus.BETTING;
  }
  get isRunning(): boolean {
    return this._status === RoundStatus.RUNNING;
  }
  get isCrashed(): boolean {
    return this._status === RoundStatus.CRASHED;
  }

  getActiveBets(): Bet[] {
    return this.bets.filter((bet) => bet.isActive);
  }

  getCancelledBets(): Bet[] {
    return this.bets.filter((bet) => bet.status === BetStatus.CANCELLED);
  }

  getCashOutBets(): Bet[] {
    return this.bets.filter((bet) => bet.status === BetStatus.CASHED_OUT);
  }

  pullEvents(): DomainEvent[] {
    const roundEvents = [...this._events];
    this._events = [];
    const betEvents = [...this._bets.values()].flatMap((b) => b.pullEvents());
    return [...roundEvents, ...betEvents];
  }

  hasPendingBets(): boolean {
    return this.bets.some((bet) => bet.isPending);
  }

  getPendingBetsCount(): number {
    return this.bets.filter((bet) => bet.isPending).length;
  }
}
