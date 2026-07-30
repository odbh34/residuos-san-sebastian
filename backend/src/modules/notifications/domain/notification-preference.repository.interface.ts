import { NotificationPreference } from './notification-preference.entity';

export const NOTIFICATION_PREFERENCE_REPOSITORY = 'NOTIFICATION_PREFERENCE_REPOSITORY';

export interface INotificationPreferenceRepository {
  findByUserId(userId: string): Promise<NotificationPreference | null>;
  upsert(data: Partial<NotificationPreference>): Promise<NotificationPreference>;
  findByStopId(stopId: string): Promise<NotificationPreference[]>;
}
