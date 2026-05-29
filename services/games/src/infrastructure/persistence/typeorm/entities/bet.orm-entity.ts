import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  RelationId,
} from "typeorm";
import { RoundOrmEntity } from "./round.orm-entity";

@Entity("bets")
export class BetOrmEntity {
  @PrimaryColumn("uuid")
  id!: string;

  @RelationId((bet: BetOrmEntity) => bet.round)
  roundId!: string;

  @Column({ name: "player_id", type: "varchar", length: 100 })
  playerId!: string;

  @Column({ name: "player_name", type: "varchar", length: 100 })
  playerName!: string;

  @Column({ name: "amount_cents", type: "bigint" })
  amountCents!: string;

  @Column({ type: "varchar", length: 20 })
  status!: string;

  @Column({
    name: "cash_out_multiplier",
    type: "numeric",
    precision: 10,
    scale: 2,
    nullable: true,
  })
  cashOutMultiplier!: string | null;

  @Column({ name: "payout_cents", type: "bigint", nullable: true })
  payoutCents!: string | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @ManyToOne("RoundOrmEntity", "bets", {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "round_id" })
  round!: RoundOrmEntity;
}
