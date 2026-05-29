import "reflect-metadata";
import { OutboxModule, OutboxOrmEntity } from "@crash/outbox";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CreateWalletUseCase } from "./application/use-cases/create-wallet.use-case";
import { CreditWalletUseCase } from "./application/use-cases/credit-wallet.use-case";
import { DebitWalletUseCase } from "./application/use-cases/debit-wallet.use-case";
import { GetWalletUseCase } from "./application/use-cases/get-wallet.use-case";
import { WALLET_REPOSITORY } from "./domain/repositories/wallet.repository.interface";
import { RabbitMQConsumer } from "./infrastructure/messaging/rabbitmq/rabbitmq.consumer";
import { RabbitMQPublisher } from "./infrastructure/messaging/rabbitmq/rabbitmq.publisher";
import { WalletOrmEntity } from "./infrastructure/persistence/typeorm/entities/wallet.orm-entity";
import { WalletTypeOrmRepository } from "./infrastructure/persistence/typeorm/repositories/wallet.typeorm-repository";
import { WalletsController } from "./presentation/controllers/wallets.controller";

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: "postgres",
      url: process.env.DATABASE_URL,
      entities: [WalletOrmEntity, OutboxOrmEntity],
      synchronize: true,
      logging: false,
    }),
    TypeOrmModule.forFeature([WalletOrmEntity, OutboxOrmEntity]),
    OutboxModule.forRoot(RabbitMQPublisher),
  ],
  controllers: [WalletsController],
  providers: [
    RabbitMQPublisher,
    RabbitMQConsumer,
    CreateWalletUseCase,
    GetWalletUseCase,
    DebitWalletUseCase,
    CreditWalletUseCase,
    { provide: WALLET_REPOSITORY, useClass: WalletTypeOrmRepository },
  ],
  exports: [RabbitMQPublisher],
})
export class AppModule {}
