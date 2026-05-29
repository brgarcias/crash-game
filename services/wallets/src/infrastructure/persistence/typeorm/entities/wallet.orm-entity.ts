import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("wallets")
export class WalletOrmEntity {
  @PrimaryColumn("uuid")
  id!: string;

  @Column({ name: "player_id", type: "varchar", length: 100, unique: true })
  playerId!: string;

  @Column({ name: "balance_cents", type: "bigint" })
  balanceCents!: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
