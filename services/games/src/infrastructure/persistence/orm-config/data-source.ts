import { DataSource } from "typeorm";
import { BetOrmEntity } from "../typeorm/entities/bet.orm-entity";
import { RoundOrmEntity } from "../typeorm/entities/round.orm-entity";

export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  entities: [RoundOrmEntity, BetOrmEntity],
  synchronize: true, // auto-create tables on startup (safe for dev/challenge)
  logging: false,
  ssl: false,
});
