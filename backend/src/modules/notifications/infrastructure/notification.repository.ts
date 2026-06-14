import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from '../domain/notification.entity';
import type { INotificationRepository } from '../domain/notification.repository.interface';

@Injectable()
export class NotificationRepository implements INotificationRepository {
  constructor(
    @InjectRepository(Notification)
    private readonly repo: Repository<Notification>,
  ) {}

  findAllByUserId(userId: string): Promise<Notification[]> {
    return this.repo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  findById(id: string): Promise<Notification | null> {
    return this.repo.findOneBy({ id });
  }

  findByRelatedId(relatedId: string): Promise<Notification[]> {
    return this.repo.find({
      where: { relatedId },
      order: { createdAt: 'DESC' },
    });
  }

  create(data: Partial<Notification>): Promise<Notification> {
    return this.repo.save(data);
  }

  async markAsRead(id: string): Promise<Notification> {
    await this.repo.update(id, { isRead: true });
    return this.repo.findOneByOrFail({ id });
  }

  async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }

  countUnreadByUserId(userId: string): Promise<number> {
    return this.repo.count({
      where: { userId, isRead: false },
    });
  }
}
