import { type IOutboxRepository, OUTBOX_REPOSITORY } from "@crash/outbox";
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
} from "@nestjs/common";
import { v4 as uuidv4 } from "uuid";
import { Bet } from "@/domain/bet/bet.entity";
import {
  type IRoundRepository,
  ROUND_REPOSITORY,
} from "@/domain/repositories/round.repository.interface";
import { RoundStatus } from "@/domain/round/round-status.enum";

export interface PlaceBetCommand {
  playerId: string;
  playerName: string;
  amountCents: bigint;
}

export interface PlaceBetResult {
  betId: string;
  roundId: string;
  amountCents: bigint;
  status: string;
}

@Injectable()
export class PlaceBetUseCase {
  constructor(
    @Inject(ROUND_REPOSITORY) private readonly roundRepo: IRoundRepository,

    @Inject(OUTBOX_REPOSITORY)
    private readonly outboxRepository: IOutboxRepository,
  ) {}

  async execute(cmd: PlaceBetCommand): Promise<PlaceBetResult> {
    const round = await this.roundRepo.findCurrent();
    if (round?.status !== RoundStatus.BETTING) {
      throw new BadRequestException("No active betting phase");
    }

    const existingBet = round.getBetByPlayerId(cmd.playerId);
    if (existingBet) {
      throw new ConflictException("Player already has a bet in this round");
    }

    const bet = Bet.create({
      id: uuidv4(),
      roundId: round.id,
      playerId: cmd.playerId,
      playerName: cmd.playerName,
      amountCents: cmd.amountCents,
    });

    round.placeBet(bet);

    const events = round.pullEvents();

    // Publish bet.placed event — Wallet Service will debit the balance
    await this.roundRepo.save(round);
    await this.outboxRepository.saveEvents(events);

    return {
      betId: bet.id,
      roundId: round.id,
      amountCents: bet.amountCents,
      status: bet.status,
    };
  }
}
