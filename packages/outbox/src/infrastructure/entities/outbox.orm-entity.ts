import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from "typeorm";

@Entity("outbox_events")
export class OutboxOrmEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column()
  @Index()
  eventName!: string;

  @Column({
    type: "jsonb",
  })
  payload!: Record<string, unknown>;

  @Column({
    default: false,
  })
  @Index()
  processed!: boolean;

  @CreateDateColumn({
    name: "created_at",
    type: "timestamptz",
  })
  createdAt!: Date;

  @Column({
    name: "processed_at",
    type: "timestamptz",
    nullable: true,
  })
  processedAt!: Date | null;
}
