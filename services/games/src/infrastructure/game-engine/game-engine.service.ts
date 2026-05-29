import { type IOutboxRepository, OUTBOX_REPOSITORY } from "@crash/outbox";
import type { OnModuleInit } from "@nestjs/common";
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from "@nestjs/common";
import { v4 as uuidv4 } from "uuid";
import { BetStatus } from "@/domain/bet/bet-status.enum";
import {
  type IRoundRepository,
  ROUND_REPOSITORY,
} from "@/domain/repositories/round.repository.interface";
import { Round } from "@/domain/round/round.aggregate";
import { RoundStatus } from "@/domain/round/round-status.enum";
import { ProvablyFair } from "@/domain/shared/provably-fair";
import { GameGateway } from "@/presentation/gateways/game.gateway";

const BETTING_DURATION_MS = Number.parseInt(
  process.env.BETTING_PHASE_DURATION_MS ?? "10000",
  10,
);

const CRASH_PAUSE_MS = Number.parseInt(
  process.env.CRASH_PAUSE_DURATION_MS ?? "5000",
  10,
);

const MULTIPLIER_TICK_MS = 100;

@Injectable()
export class GameEngineService implements OnModuleInit {
  private readonly logger = new Logger(GameEngineService.name);

  private currentMultiplier = 1;

  private isRoundRunning = false;

  private isStartingRound = false;

  private readonly emittedCashouts = new Set<string>();

  constructor(
    @Inject(ROUND_REPOSITORY)
    private readonly roundRepo: IRoundRepository,

    private readonly gateway: GameGateway,

    @Inject(OUTBOX_REPOSITORY)
    private readonly outboxRepository: IOutboxRepository,
  ) {}

  async onModuleInit(): Promise<void> {
    setTimeout(() => {
      void this.startNewRound();
    }, 2000);
  }

  getCurrentMultiplier(): number {
    return this.currentMultiplier;
  }

  validateCashOutAllowed(crashPoint: number): void {
    if (this.currentMultiplier >= crashPoint) {
      throw new BadRequestException("Round already crashed");
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async startNewRound(): Promise<void> {
    if (this.isStartingRound) {
      this.logger.warn("Round start already in progress");

      return;
    }

    this.isStartingRound = true;

    try {
      this.emittedCashouts.clear();

      this.currentMultiplier = 1;

      const serverSeed = ProvablyFair.generateServerSeed();

      const publicSeed = ProvablyFair.generatePublicSeed();

      const crashPoint = ProvablyFair.computeCrashPoint(serverSeed, publicSeed);

      const round = Round.create({
        id: uuidv4(),
        serverSeed,
        publicSeed,
        crashPoint,
      });

      await this.roundRepo.save(round);

      const bettingEndsAt = new Date(Date.now() + BETTING_DURATION_MS);

      this.logger.log(
        `Betting phase started — round ${round.id}, crash at ${crashPoint}x`,
      );

      this.gateway.emitBettingPhase({
        roundId: round.id,
        publicSeed,
        bettingEndsAt: bettingEndsAt.toISOString(),
      });

      setTimeout(() => {
        void this.waitPendingBetsAndStart(round.id, crashPoint);
      }, BETTING_DURATION_MS);
    } catch (error) {
      this.logger.error("Failed to start new round", error);
    } finally {
      this.isStartingRound = false;
    }
  }

  private async waitPendingBetsAndStart(
    roundId: string,
    crashPoint: number,
  ): Promise<void> {
    const MAX_WAIT_MS = 5000;

    const POLL_INTERVAL_MS = 100;

    const startedAt = Date.now();

    while (true) {
      const round = await this.roundRepo.findById(roundId);

      if (!round) {
        return;
      }

      if (round.status !== RoundStatus.BETTING) {
        this.logger.warn(`Round ${roundId} is no longer in BETTING status`);

        return;
      }

      const hasPendingBets = round.hasPendingBets();

      if (!hasPendingBets) {
        this.logger.log(
          `All bets confirmed for round ${roundId}, starting game`,
        );

        await this.runRound(roundId, crashPoint);

        return;
      }

      const elapsed = Date.now() - startedAt;

      if (elapsed >= MAX_WAIT_MS) {
        this.logger.warn(
          `Pending bets timeout for round ${roundId}. Starting anyway.`,
        );

        await this.runRound(roundId, crashPoint);

        return;
      }

      this.logger.debug(
        `Waiting pending bets (${round.getPendingBetsCount()}) before starting round ${roundId}`,
      );

      this.gateway.emitWaitingConfirmations({
        roundId,
        pendingBets: round.getPendingBetsCount(),
      });

      await this.sleep(POLL_INTERVAL_MS);
    }
  }

  private async runRound(roundId: string, crashPoint: number): Promise<void> {
    const round = await this.roundRepo.findById(roundId);

    if (!round) {
      return;
    }

    const activeBets = round.getActiveBets();

    if (activeBets.length === 0) {
      this.logger.warn(`Round ${roundId} cancelled: no active bets`);

      round.cancel();

      await this.roundRepo.save(round);

      setTimeout(() => {
        void this.startNewRound();
      }, 1000);

      return;
    }

    round.start();

    await this.roundRepo.save(round);

    this.currentMultiplier = 1;

    const startTime = Date.now();

    this.isRoundRunning = true;

    this.logger.log(`Round ${roundId} running — crash at ${crashPoint}x`);

    this.gateway.emitRoundStarted({
      roundId,
    });

    while (this.isRoundRunning) {
      this.currentMultiplier =
        Math.floor(Math.E ** (0.00006 * (Date.now() - startTime)) * 100) / 100;

      const updatedRound = await this.roundRepo.findById(roundId);

      if (!updatedRound) {
        this.logger.warn(`Round ${roundId} not found during execution`);

        this.isRoundRunning = false;

        return;
      }

      this.emitRecentCashouts(updatedRound);

      this.gateway.emitMultiplierTick({
        multiplier: this.currentMultiplier,
      });

      if (this.currentMultiplier >= crashPoint) {
        this.isRoundRunning = false;

        await this.crashRound(roundId);

        return;
      }

      await this.sleep(MULTIPLIER_TICK_MS);
    }
  }

  private async crashRound(roundId: string): Promise<void> {
    const round = await this.roundRepo.findById(roundId);

    if (!round) {
      return;
    }

    if (round.status !== RoundStatus.RUNNING) {
      this.logger.warn(`Attempted to crash non-running round ${roundId}`);

      return;
    }

    const finalMultiplier = round.crashPoint;

    this.currentMultiplier = finalMultiplier;

    round.crash();

    await this.roundRepo.save(round);

    const events = round.pullEvents();

    await this.outboxRepository.saveEvents(events);

    this.logger.log(`Round ${roundId} crashed at ${finalMultiplier}x`);

    this.gateway.emitCrash({
      roundId,
      crashMultiplier: finalMultiplier,
      publicSeed: round.publicSeed,
    });

    setTimeout(() => {
      void this.startNewRound();
    }, CRASH_PAUSE_MS);
  }

  private emitRecentCashouts(round: Round): void {
    const cashedOutBets = round.bets.filter(
      (bet) =>
        bet.status === BetStatus.CASHED_OUT &&
        !this.emittedCashouts.has(bet.id),
    );

    for (const bet of cashedOutBets) {
      this.emittedCashouts.add(bet.id);

      this.gateway.emitCashOut({
        betId: bet.id,
        playerId: bet.playerId,
        playerName: bet.playerName,
        cashOutMultiplier: bet.cashOutMultiplier!,
        payoutCents: bet.payoutCents?.toString(),
      });
    }
  }
}
