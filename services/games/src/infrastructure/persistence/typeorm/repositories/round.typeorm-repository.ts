import { Injectable } from "@nestjs/common";
import { DataSource, Repository } from "typeorm";
import { Bet } from "@/domain/bet/bet.entity";
import { BetStatus } from "@/domain/bet/bet-status.enum";
import type { IRoundRepository } from "@/domain/repositories/round.repository.interface";
import { Round } from "@/domain/round/round.aggregate";
import { RoundStatus } from "@/domain/round/round-status.enum";
import { BetOrmEntity } from "../entities/bet.orm-entity";
import { RoundOrmEntity } from "../entities/round.orm-entity";

@Injectable()
export class RoundTypeOrmRepository implements IRoundRepository {
  private readonly repo: Repository<RoundOrmEntity>;

  constructor(readonly dataSource: DataSource) {
    this.repo = dataSource.getRepository(RoundOrmEntity);
  }

  async save(round: Round): Promise<void> {
    const orm = this.toOrm(round);
    await this.repo.save(orm, {
      reload: false,
    });
  }

  async findById(id: string): Promise<Round | null> {
    const orm = await this.repo.findOne({ where: { id }, relations: ["bets"] });
    return orm ? this.toDomain(orm) : null;
  }

  async findCurrent(): Promise<Round | null> {
    const orm = await this.repo.findOne({
      where: [{ status: RoundStatus.BETTING }, { status: RoundStatus.RUNNING }],
      order: { createdAt: "DESC" },
      relations: ["bets"],
    });
    return orm ? this.toDomain(orm) : null;
  }

  async findHistory(limit: number, offset: number): Promise<Round[]> {
    const orms = await this.repo.find({
      where: { status: RoundStatus.CRASHED },
      order: { createdAt: "DESC" },
      take: limit,
      skip: offset,
      relations: ["bets"],
    });
    return orms.map((o) => this.toDomain(o));
  }

  private toOrm(round: Round): RoundOrmEntity {
    const orm = new RoundOrmEntity();

    orm.id = round.id;
    orm.serverSeed = round.serverSeed;
    orm.publicSeed = round.publicSeed;
    orm.crashPoint = round.crashPoint.toFixed(2);
    orm.status = round.status;
    orm.startedAt = round.startedAt;
    orm.crashedAt = round.crashedAt;

    orm.bets = (round.bets ?? []).map((bet) => {
      const betOrm = this.betToOrm(bet);

      betOrm.round = orm;

      return betOrm;
    });

    return orm;
  }

  private betToOrm(bet: Bet): BetOrmEntity {
    const orm = new BetOrmEntity();
    orm.id = bet.id;
    orm.roundId = bet.roundId;
    orm.playerId = bet.playerId;
    orm.playerName = bet.playerName;
    orm.amountCents = bet.amountCents.toString();
    orm.status = bet.status;
    orm.cashOutMultiplier =
      bet.cashOutMultiplier === null ? null : bet.cashOutMultiplier.toFixed(2);
    orm.payoutCents =
      bet.payoutCents === null ? null : bet.payoutCents.toString();
    return orm;
  }

  private toDomain(orm: RoundOrmEntity): Round {
    const bets = (orm.bets ?? []).map((b) =>
      Bet.reconstitute({
        id: b.id,
        roundId: b.roundId,
        playerId: b.playerId,
        playerName: b.playerName,
        amountCents: BigInt(b.amountCents),
        status: b.status as BetStatus,
        cashOutMultiplier:
          b.cashOutMultiplier === null
            ? null
            : Number.parseFloat(b.cashOutMultiplier),
        payoutCents: b.payoutCents === null ? null : BigInt(b.payoutCents),
      }),
    );

    return Round.reconstitute({
      id: orm.id,
      serverSeed: orm.serverSeed,
      publicSeed: orm.publicSeed,
      crashPoint: Number.parseFloat(orm.crashPoint),
      status: orm.status as RoundStatus,
      bets,
      startedAt: orm.startedAt,
      crashedAt: orm.crashedAt,
    });
  }
}
