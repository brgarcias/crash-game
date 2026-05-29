import { Module, type DynamicModule, type Type } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ScheduleModule } from "@nestjs/schedule";
import { OutboxOrmEntity } from "../infrastructure/entities/outbox.orm-entity";
import { TypeOrmOutboxRepository } from "../infrastructure/repositories/typeorm-outbox.repository";
import { OutboxProcessor } from "../infrastructure/processors/outbox.processor";
import { OUTBOX_REPOSITORY } from "../domain/outbox.repository.interface";
import { MESSAGE_PUBLISHER } from "../domain/message-publisher.interface";

@Module({})
export class OutboxModule {
  static forRoot(PublisherClass: Type<any>): DynamicModule {
    return {
      module: OutboxModule,
      imports: [
        ScheduleModule.forRoot(),
        TypeOrmModule.forFeature([OutboxOrmEntity]),
      ],
      providers: [
        OutboxProcessor,
        PublisherClass,
        {
          provide: OUTBOX_REPOSITORY,
          useClass: TypeOrmOutboxRepository,
        },
        {
          provide: MESSAGE_PUBLISHER,
          useExisting: PublisherClass,
        },
      ],
      exports: [OUTBOX_REPOSITORY, TypeOrmModule, PublisherClass],
    };
  }
}
