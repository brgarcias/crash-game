import { Round } from "../round/round.aggregate";

export interface IRoundRepository {
  save(round: Round): Promise<void>;
  findById(id: string): Promise<Round | null>;
  findCurrent(): Promise<Round | null>;
  findHistory(limit: number, offset: number): Promise<Round[]>;
}

export const ROUND_REPOSITORY = Symbol("ROUND_REPOSITORY");
