import { Logger } from '@nestjs/common';
import {
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
} from 'typeorm';
import { UserEntity } from '../entities/user.entity.js';

/**
 * Entity subscriber demo — TypeORM emits lifecycle events for every entity
 * (or one specific entity via `listenTo`). Registered globally through
 * `subscribers: [...]` in the data-source options.
 */
@EventSubscriber()
export class AuditSubscriber implements EntitySubscriberInterface<UserEntity> {
  private readonly logger = new Logger(AuditSubscriber.name);

  listenTo() {
    return UserEntity;
  }

  afterInsert(event: InsertEvent<UserEntity>): void {
    this.logger.log(`user inserted: ${event.entity?.email ?? event.entityId}`);
  }

  afterUpdate(event: UpdateEvent<UserEntity>): void {
    this.logger.log(`user updated: ${event.entity?.email ?? event.entity?.id}`);
  }
}
