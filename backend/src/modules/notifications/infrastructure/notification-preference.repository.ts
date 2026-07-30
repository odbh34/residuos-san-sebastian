import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationPreference } from '../domain/notification-preference.entity';
import type { INotificationPreferenceRepository } from '../domain/notification-preference.repository.interface';

@Injectable()
export class NotificationPreferenceRepository implements INotificationPreferenceRepository {
  constructor(
    @InjectRepository(NotificationPreference)
    private readonly repo: Repository<NotificationPreference>,
  ) {}

  findByUserId(userId: string): Promise<NotificationPreference | null> {
    return this.repo.findOneBy({ userId });
  }

  async upsert(data: Partial<NotificationPreference>): Promise<NotificationPreference> {
    const existing = data.userId
      ? await this.repo.findOneBy({ userId: data.userId })
      : null;
    if (existing) {
      Object.assign(existing, data);
      return this.repo.save(existing);
    }
    return this.repo.save(data);
  }

  findByStopId(stopId: string): Promise<NotificationPreference[]> {
    return this.repo
      .createQueryBuilder('np')
      .where(':stopId = ANY(np.selectedStops)', { stopId })
      .getMany();
  }
}
