import { Inject, Injectable } from "@nestjs/common";
import {
  type IRoundRepository,
  ROUND_REPOSITORY,
} from "@/domain/repositories/round.repository.interface";
import { Round } from "@/domain/round/round.aggregate";

@Injectable()
export class GetCurrentRoundQuery {
  constructor(
    @Inject(ROUND_REPOSITORY) private readonly roundRepo: IRoundRepository,
  ) {}

  async execute(): Promise<Round | null> {
    return this.roundRepo.findCurrent();
  }
}
