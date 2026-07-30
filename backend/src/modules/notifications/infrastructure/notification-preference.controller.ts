import {
  Controller,
  Get,
  Put,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Inject } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { NOTIFICATION_PREFERENCE_REPOSITORY } from '../domain/notification-preference.repository.interface';
import type { INotificationPreferenceRepository } from '../domain/notification-preference.repository.interface';
import { FCM_TOKEN_REPOSITORY } from '../domain/fcm-token.repository.interface';
import type { IFcmTokenRepository } from '../domain/fcm-token.repository.interface';
import { USER_REPOSITORY } from '../../users/domain/user.repository.interface';
import type { IUserRepository } from '../../users/domain/user.repository.interface';
import { FcmService } from '../application/fcm.service';
import { IsBoolean, IsObject, IsOptional, IsArray } from 'class-validator';

class UpdatePreferencesDto {
  @IsArray()
  @IsOptional()
  selectedStops?: string[];

  @IsObject()
  @IsOptional()
  stopDistances?: Record<string, number>;

  @IsBoolean()
  @IsOptional()
  scheduleChangeEnabled?: boolean;
}

@ApiTags('notification-preferences')
@Controller('notification-preferences')
export class NotificationPreferenceController {
  constructor(
    @Inject(NOTIFICATION_PREFERENCE_REPOSITORY)
    private readonly prefsRepo: INotificationPreferenceRepository,
    @Inject(FCM_TOKEN_REPOSITORY)
    private readonly fcmTokenRepo: IFcmTokenRepository,
    @Inject(USER_REPOSITORY)
    private readonly userRepo: IUserRepository,
    private readonly fcmService: FcmService,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener preferencias de notificaciones' })
  async find(@Request() req) {
    const userId = req.user.sub ?? req.user.id ?? req.user.userId;
    const prefs = await this.prefsRepo.findByUserId(userId);
    return prefs ?? {
      userId,
      selectedStops: [],
      stopDistances: {},
      scheduleChangeEnabled: true,
    };
  }

  @Put()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar preferencias de notificaciones' })
  async update(@Body() dto: UpdatePreferencesDto, @Request() req) {
    const userId = req.user.sub ?? req.user.id ?? req.user.userId;
    const current = await this.prefsRepo.findByUserId(userId);
    const tokens = await this.fcmTokenRepo.findByUserId(userId);

    if (dto.selectedStops && current) {
      const oldStops = current.selectedStops;
      const newStops = dto.selectedStops;
      const added = newStops.filter((s) => !oldStops.includes(s));
      const removed = oldStops.filter((s) => !newStops.includes(s));
      for (const stopId of added) {
        await this.fcmService.subscribeToTopic(tokens.map((t) => t.token), `stop_${stopId}`);
      }
      for (const stopId of removed) {
        await this.fcmService.unsubscribeFromTopic(tokens.map((t) => t.token), `stop_${stopId}`);
      }
    } else if (dto.selectedStops && !current) {
      for (const stopId of dto.selectedStops) {
        await this.fcmService.subscribeToTopic(tokens.map((t) => t.token), `stop_${stopId}`);
      }
    }

    if (dto.scheduleChangeEnabled !== undefined && tokens.length > 0) {
      const user = await this.userRepo.findById(userId);
      if (user?.zone) {
        const zoneNumber = user.zone.replace(/\D/g, '');
        const topic = `zona_${zoneNumber}_schedule`;
        if (dto.scheduleChangeEnabled) {
          await this.fcmService.subscribeToTopic(tokens.map((t) => t.token), topic);
        } else {
          await this.fcmService.unsubscribeFromTopic(tokens.map((t) => t.token), topic);
        }
      }
    }

    const prefs = await this.prefsRepo.upsert({ userId, ...dto });
    return prefs;
  }
}
