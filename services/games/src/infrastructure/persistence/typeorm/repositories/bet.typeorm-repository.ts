import { Injectable } from "@nestjs/common";
import { DataSource, Repository } from "typeorm";
import { Bet } from "@/domain/bet/bet.entity";
import { BetStatus } from "@/domain/bet/bet-status.enum";
import type { IBetRepository } from "@/domain/repositories/bet.repository.interface";
import { BetOrmEntity } from "../entities/bet.orm-entity";

@Injectable()
export class BetTypeOrmRepository implements IBetRepository {
  private readonly repo: Repository<BetOrmEntity>;

  constructor(readonly dataSource: DataSource) {
    this.repo = dataSource.getRepository(BetOrmEntity);
  }

  async save(bet: Bet): Promise<void> {
    await this.repo.save(this.toOrm(bet));
  }

  async findByPlayerId(
    playerId: string,
    limit: number,
    offset: number,
  ): Promise<Bet[]> {
    const orms = await this.repo.find({
      where: { playerId },
      order: { createdAt: "DESC" },
      take: limit,
      skip: offset,
    });
    return orms.map((o) => this.toDomain(o));
  }

  async findByRoundId(roundId: string): Promise<Bet[]> {
    const orms = await this.repo.find({
      where: { roundId },
      order: { createdAt: "ASC" },
    });
    return orms.map((o) => this.toDomain(o));
  }

  private toOrm(bet: Bet): BetOrmEntity {
    const orm = new BetOrmEntity();
    orm.id = bet.id;
    orm.roundId = bet.roundId;
    orm.playerId = bet.playerId;
    orm.playerName = bet.playerName;
    orm.amountCents = bet.amountCents.toString();
    orm.status = bet.status;
    orm.cashOutMultiplier =
      bet.cashOutMultiplier !== null ? bet.cashOutMultiplier.toFixed(2) : null;
    orm.payoutCents =
      bet.payoutCents !== null ? bet.payoutCents.toString() : null;
    return orm;
  }

  private toDomain(orm: BetOrmEntity): Bet {
    return Bet.reconstitute({
      id: orm.id,
      roundId: orm.roundId,
      playerId: orm.playerId,
      playerName: orm.playerName,
      amountCents: BigInt(orm.amountCents),
      status: orm.status as BetStatus,
      cashOutMultiplier:
        orm.cashOutMultiplier !== null
          ? parseFloat(orm.cashOutMultiplier)
          : null,
      payoutCents: orm.payoutCents !== null ? BigInt(orm.payoutCents) : null,
    });
  }
}
