import { Inject, Injectable } from "@nestjs/common";
import {
  type IRoundRepository,
  ROUND_REPOSITORY,
} from "@/domain/repositories/round.repository.interface";
import { Round } from "@/domain/round/round.aggregate";

@Injectable()
export class GetRoundHistoryQuery {
  constructor(
    @Inject(ROUND_REPOSITORY) private readonly roundRepo: IRoundRepository,
  ) {}

  async execute(limit = 20, offset = 0): Promise<Round[]> {
    return this.roundRepo.findHistory(limit, offset);
  }
}
