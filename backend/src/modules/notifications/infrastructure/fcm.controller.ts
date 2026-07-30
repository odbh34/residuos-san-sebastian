import { Controller, Post, Delete, Body, UseGuards, Request } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Inject } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { FCM_TOKEN_REPOSITORY } from '../domain/fcm-token.repository.interface';
import type { IFcmTokenRepository } from '../domain/fcm-token.repository.interface';
import { FcmService } from '../application/fcm.service';
import { IsNotEmpty, IsString } from 'class-validator';

class RegisterTokenDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsString()
  platform?: string;
}

class UnregisterTokenDto {
  @IsString()
  @IsNotEmpty()
  token: string;
}

@ApiTags('fcm')
@Controller('fcm')
export class FcmController {
  constructor(
    @Inject(FCM_TOKEN_REPOSITORY)
    private readonly fcmTokenRepo: IFcmTokenRepository,
    private readonly fcmService: FcmService,
  ) {}

  @Post('register')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Registrar token FCM del dispositivo' })
  async register(@Body() dto: RegisterTokenDto, @Request() req) {
    const userId = req.user.sub ?? req.user.id ?? req.user.userId;
    const existing = await this.fcmTokenRepo.findByToken(dto.token);
    if (existing) {
      if (existing.userId !== userId) {
        existing.userId = userId;
        await this.fcmTokenRepo.create({ ...existing });
      }
      return { ok: true };
    }
    await this.fcmTokenRepo.create({
      userId,
      token: dto.token,
      platform: dto.platform ?? 'android',
    });
    return { ok: true };
  }

  @Delete('unregister')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar token FCM del dispositivo' })
  async unregister(@Body() dto: UnregisterTokenDto) {
    const existing = await this.fcmTokenRepo.findByToken(dto.token);
    if (existing) {
      await this.fcmTokenRepo.delete(existing.id);
    }
    return { ok: true };
  }
}
