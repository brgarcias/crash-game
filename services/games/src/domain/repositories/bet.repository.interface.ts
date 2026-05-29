import { Bet } from "../bet/bet.entity";

export interface IBetRepository {
  save(bet: Bet): Promise<void>;
  findByPlayerId(
    playerId: string,
    limit: number,
    offset: number,
  ): Promise<Bet[]>;
  findByRoundId(roundId: string): Promise<Bet[]>;
}

export const BET_REPOSITORY = Symbol("BET_REPOSITORY");
