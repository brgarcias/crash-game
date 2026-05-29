import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  type IRoundRepository,
  ROUND_REPOSITORY,
} from "@/domain/repositories/round.repository.interface";
import { ProvablyFair } from "@/domain/shared/provably-fair";

export interface VerifyRoundResult {
  roundId: string;
  serverSeed: string;
  publicSeed: string;
  crashPoint: number;
  verified: boolean;
  hashChain: string;
}

@Injectable()
export class VerifyRoundQuery {
  constructor(
    @Inject(ROUND_REPOSITORY) private readonly roundRepo: IRoundRepository,
  ) {}

  async execute(roundId: string): Promise<VerifyRoundResult> {
    const round = await this.roundRepo.findById(roundId);
    if (!round) throw new NotFoundException("Round not found");

    const verified = ProvablyFair.verifyRound(
      round.serverSeed,
      round.publicSeed,
      round.crashPoint,
    );
    const hashChain = ProvablyFair.computeHashChain(round.serverSeed);

    return {
      roundId: round.id,
      serverSeed: round.serverSeed,
      publicSeed: round.publicSeed,
      crashPoint: round.crashPoint,
      verified,
      hashChain,
    };
  }
}
