import { Injectable } from "@nestjs/common";
import { DataSource, Repository } from "typeorm";
import type { IWalletRepository } from "@/domain/repositories/wallet.repository.interface";
import { Wallet } from "@/domain/wallet/wallet.aggregate";
import { WalletOrmEntity } from "../entities/wallet.orm-entity";

@Injectable()
export class WalletTypeOrmRepository implements IWalletRepository {
  private readonly repo: Repository<WalletOrmEntity>;

  constructor(readonly dataSource: DataSource) {
    this.repo = dataSource.getRepository(WalletOrmEntity);
  }

  async save(wallet: Wallet): Promise<void> {
    const orm = new WalletOrmEntity();
    orm.id = wallet.id;
    orm.playerId = wallet.playerId;
    orm.balanceCents = wallet.balanceCents.toString();
    await this.repo.save(orm);
  }

  async findByPlayerId(playerId: string): Promise<Wallet | null> {
    const orm = await this.repo.findOne({ where: { playerId } });
    return orm ? this.toDomain(orm) : null;
  }

  async findById(id: string): Promise<Wallet | null> {
    const orm = await this.repo.findOne({ where: { id } });
    return orm ? this.toDomain(orm) : null;
  }

  private toDomain(orm: WalletOrmEntity): Wallet {
    return Wallet.reconstitute({
      id: orm.id,
      playerId: orm.playerId,
      balanceCents: BigInt(orm.balanceCents),
    });
  }
}
