import "reflect-metadata";

import { OutboxModule, OutboxOrmEntity } from "@crash/outbox";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { GetCurrentRoundQuery } from "./application/queries/get-current-round.query";
import { GetMyBetsQuery } from "./application/queries/get-my-bets.query";
import { GetRoundHistoryQuery } from "./application/queries/get-round-history.query";
import { VerifyRoundQuery } from "./application/queries/verify-round.query";
import { CashOutUseCase } from "./application/use-cases/cash-out.use-case";
import { PlaceBetUseCase } from "./application/use-cases/place-bet.use-case";
import { BET_REPOSITORY } from "./domain/repositories/bet.repository.interface";
import { ROUND_REPOSITORY } from "./domain/repositories/round.repository.interface";
import { GameEngineService } from "./infrastructure/game-engine/game-engine.service";
import { RabbitMQConsumer } from "./infrastructure/messaging/rabbitmq/rabbitmq.consumer";
import { RabbitMQPublisher } from "./infrastructure/messaging/rabbitmq/rabbitmq.publisher";
import { BetOrmEntity } from "./infrastructure/persistence/typeorm/entities/bet.orm-entity";
import { RoundOrmEntity } from "./infrastructure/persistence/typeorm/entities/round.orm-entity";
import { BetTypeOrmRepository } from "./infrastructure/persistence/typeorm/repositories/bet.typeorm-repository";
import { RoundTypeOrmRepository } from "./infrastructure/persistence/typeorm/repositories/round.typeorm-repository";
import { GamesController } from "./presentation/controllers/games.controller";
import { GameGateway } from "./presentation/gateways/game.gateway";

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: "postgres",
      url: process.env.DATABASE_URL,
      entities: [RoundOrmEntity, BetOrmEntity, OutboxOrmEntity],
      synchronize: true,
      logging: false,
    }),

    TypeOrmModule.forFeature([RoundOrmEntity, BetOrmEntity, OutboxOrmEntity]),

    OutboxModule.forRoot(RabbitMQPublisher),
  ],

  controllers: [GamesController],

  providers: [
    // Gateway
    GameGateway,

    // Messaging
    RabbitMQPublisher,
    RabbitMQConsumer,

    // Engine
    GameEngineService,

    // Use Cases
    PlaceBetUseCase,
    CashOutUseCase,

    // Queries
    GetCurrentRoundQuery,
    GetRoundHistoryQuery,
    GetMyBetsQuery,
    VerifyRoundQuery,

    // Repositories
    {
      provide: ROUND_REPOSITORY,
      useClass: RoundTypeOrmRepository,
    },
    {
      provide: BET_REPOSITORY,
      useClass: BetTypeOrmRepository,
    },
  ],

  exports: [RabbitMQPublisher],
})
export class AppModule {}
