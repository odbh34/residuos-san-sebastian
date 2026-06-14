import { Notification } from './notification.entity';

export const NOTIFICATION_REPOSITORY = 'NOTIFICATION_REPOSITORY';

export interface INotificationRepository {
  findAllByUserId(userId: string): Promise<Notification[]>;
  findById(id: string): Promise<Notification | null>;
  findByRelatedId(relatedId: string): Promise<Notification[]>;
  create(data: Partial<Notification>): Promise<Notification>;
  markAsRead(id: string): Promise<Notification>;
  delete(id: string): Promise<void>;
  countUnreadByUserId(userId: string): Promise<number>;
}
