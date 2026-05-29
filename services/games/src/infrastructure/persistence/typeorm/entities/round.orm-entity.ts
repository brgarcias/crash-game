import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryColumn,
} from "typeorm";
import { BetOrmEntity } from "./bet.orm-entity";

@Entity("rounds")
export class RoundOrmEntity {
  @PrimaryColumn("uuid")
  id!: string;

  @Column({ name: "server_seed", type: "text" })
  serverSeed!: string;

  @Column({ name: "public_seed", type: "text" })
  publicSeed!: string;

  @Column({ name: "crash_point", type: "numeric", precision: 10, scale: 2 })
  crashPoint!: string;

  @Column({ type: "varchar", length: 20 })
  status!: string;

  @Column({ name: "started_at", type: "timestamptz", nullable: true })
  startedAt!: Date | null;

  @Column({ name: "crashed_at", type: "timestamptz", nullable: true })
  crashedAt!: Date | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @OneToMany("BetOrmEntity", "round", {
    cascade: true,
    eager: false,
  })
  bets!: BetOrmEntity[];
}
