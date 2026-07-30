import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FcmToken } from '../domain/fcm-token.entity';
import type { IFcmTokenRepository } from '../domain/fcm-token.repository.interface';

@Injectable()
export class FcmTokenRepository implements IFcmTokenRepository {
  constructor(
    @InjectRepository(FcmToken)
    private readonly repo: Repository<FcmToken>,
  ) {}

  findByUserId(userId: string): Promise<FcmToken[]> {
    return this.repo.find({ where: { userId } });
  }

  findByToken(token: string): Promise<FcmToken | null> {
    return this.repo.findOneBy({ token });
  }

  create(data: Partial<FcmToken>): Promise<FcmToken> {
    return this.repo.save(data);
  }

  async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }

  async deleteByUserId(userId: string): Promise<void> {
    await this.repo.delete({ userId });
  }
}
