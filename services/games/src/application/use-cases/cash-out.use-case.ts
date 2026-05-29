import { type IOutboxRepository, OUTBOX_REPOSITORY } from "@crash/outbox";
import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  type IRoundRepository,
  ROUND_REPOSITORY,
} from "@/domain/repositories/round.repository.interface";
import { RoundStatus } from "@/domain/round/round-status.enum";
import { GameEngineService } from "@/infrastructure/game-engine/game-engine.service";

export interface CashOutCommand {
  playerId: string;
}

export interface CashOutResult {
  betId: string;
  playerId: string;
  payoutCents: bigint;
  cashOutMultiplier: number;
}

@Injectable()
export class CashOutUseCase {
  constructor(
    @Inject(ROUND_REPOSITORY)
    private readonly roundRepo: IRoundRepository,

    private readonly gameEngine: GameEngineService,

    @Inject(OUTBOX_REPOSITORY)
    private readonly outboxRepository: IOutboxRepository,
  ) {}

  async execute(cmd: CashOutCommand): Promise<CashOutResult> {
    const round = await this.roundRepo.findCurrent();

    if (round?.status !== RoundStatus.RUNNING) {
      throw new BadRequestException("No active round to cash out from");
    }

    const bet = round.getBetByPlayerId(cmd.playerId);

    if (!bet) {
      throw new NotFoundException(
        "No active bet found for player in current round",
      );
    }

    if (!bet.isActive) {
      throw new BadRequestException(`Bet is already ${bet.status}`);
    }

    const currentMultiplier = this.gameEngine.getCurrentMultiplier();

    round.cashOutBet(bet.id, currentMultiplier);

    await this.roundRepo.save(round);

    const events = round.pullEvents();

    await this.outboxRepository.saveEvents(events);

    return {
      betId: bet.id,
      playerId: cmd.playerId,
      payoutCents: bet.payoutCents!,
      cashOutMultiplier: bet.cashOutMultiplier!,
    };
  }
}
