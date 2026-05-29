import { Inject, Injectable } from "@nestjs/common";
import { Bet } from "@/domain/bet/bet.entity";
import {
  BET_REPOSITORY,
  type IBetRepository,
} from "@/domain/repositories/bet.repository.interface";

@Injectable()
export class GetMyBetsQuery {
  constructor(
    @Inject(BET_REPOSITORY) private readonly betRepo: IBetRepository,
  ) {}

  async execute(playerId: string, limit = 20, offset = 0): Promise<Bet[]> {
    return this.betRepo.findByPlayerId(playerId, limit, offset);
  }
}
