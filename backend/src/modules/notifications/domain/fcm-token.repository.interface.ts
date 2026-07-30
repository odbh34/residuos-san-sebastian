import { FcmToken } from './fcm-token.entity';

export const FCM_TOKEN_REPOSITORY = 'FCM_TOKEN_REPOSITORY';

export interface IFcmTokenRepository {
  findByUserId(userId: string): Promise<FcmToken[]>;
  findByToken(token: string): Promise<FcmToken | null>;
  create(data: Partial<FcmToken>): Promise<FcmToken>;
  delete(id: string): Promise<void>;
  deleteByUserId(userId: string): Promise<void>;
}
