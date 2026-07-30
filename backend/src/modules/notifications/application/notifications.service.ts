import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  NOTIFICATION_REPOSITORY,
  INotificationRepository,
} from '../domain/notification.repository.interface';
import { Notification, NotificationType } from '../domain/notification.entity';
import { NotificationsGateway } from '../infrastructure/notifications.gateway';
import { FcmService } from './fcm.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly notificationRepository: INotificationRepository,
    private readonly gateway: NotificationsGateway,
    private readonly fcmService: FcmService,
  ) {}

  findAllByUserId(userId: string): Promise<Notification[]> {
    return this.notificationRepository.findAllByUserId(userId);
  }

  async markAsRead(id: string): Promise<Notification> {
    return this.notificationRepository.markAsRead(id);
  }

  async delete(id: string): Promise<void> {
    return this.notificationRepository.delete(id);
  }

  async countUnread(userId: string): Promise<number> {
    return this.notificationRepository.countUnreadByUserId(userId);
  }

  private async createAndSend(data: Partial<Notification>) {
    const notification = await this.notificationRepository.create(data);
    this.gateway.sendNotification(data.userId, notification);
  }

  @OnEvent('route.created')
  async handleRouteCreated(payload: {
    routeId: string;
    routeName: string;
    operatorId: string;
  }) {
    await this.createAndSend({
      userId: payload.operatorId,
      title: 'Nueva ruta asignada',
      body: `Te han asignado la ruta: ${payload.routeName}`,
      type: NotificationType.ROUTE_ASSIGNED,
      relatedId: payload.routeId,
    });
    this.logger.log(
      `Notificación enviada al operador ${payload.operatorId} por ruta ${payload.routeId}`,
    );
  }

  @OnEvent('route.assigned')
  async handleRouteAssigned(payload: {
    routeId: string;
    routeName: string;
    operatorId: string;
    assignedBy: string;
  }) {
    await this.createAndSend({
      userId: payload.operatorId,
      title: 'Nueva ruta asignada',
      body: `Te han asignado la ruta: ${payload.routeName}`,
      type: NotificationType.ROUTE_ASSIGNED,
      relatedId: payload.routeId,
    });
    this.gateway.emitRouteStatusChanged(
      {
        routeId: payload.routeId,
        routeName: payload.routeName,
        status: 'assigned',
      },
      payload.operatorId,
    );
    this.logger.log(
      `Ruta ${payload.routeId} asignada al operador ${payload.operatorId}`,
    );
  }

  @OnEvent('route.unassigned')
  async handleRouteUnassigned(payload: {
    routeId: string;
    routeName: string;
    operatorId: string;
    unassignedBy: string;
  }) {
    await this.createAndSend({
      userId: payload.operatorId,
      title: 'Ruta desasignada',
      body: `La ruta "${payload.routeName}" ha sido desasignada de tus rutas.`,
      type: NotificationType.ROUTE_UNASSIGNED,
      relatedId: payload.routeId,
    });
    this.gateway.emitRouteStatusChanged(
      {
        routeId: payload.routeId,
        routeName: payload.routeName,
        status: 'unassigned',
      },
      payload.operatorId,
    );
    this.logger.log(
      `Ruta ${payload.routeId} desasignada del operador ${payload.operatorId}`,
    );
  }

  @OnEvent('route.started')
  async handleRouteStarted(payload: {
    routeId: string;
    routeName: string;
    operatorId: string;
    operatorName: string;
  }) {
    await this.createAndSend({
      userId: payload.operatorId,
      title: 'Ruta iniciada',
      body: `La ruta "${payload.routeName}" está en progreso. ¡A trabajar!`,
      type: NotificationType.ROUTE_STARTED,
      relatedId: payload.routeId,
    });
    this.gateway.emitRouteStatusChanged(
      {
        routeId: payload.routeId,
        routeName: payload.routeName,
        status: 'in_progress',
      },
      payload.operatorId,
    );
    this.logger.log(
      `Notificación de inicio enviada al operador ${payload.operatorId}`,
    );
  }

  @OnEvent('route.completed')
  async handleRouteCompleted(payload: {
    routeId: string;
    routeName: string;
    operatorId: string;
  }) {
    await this.createAndSend({
      userId: payload.operatorId,
      title: 'Ruta completada',
      body: `La ruta "${payload.routeName}" se ha completado con éxito.`,
      type: NotificationType.ROUTE_COMPLETED,
      relatedId: payload.routeId,
    });
    this.gateway.emitRouteStatusChanged(
      {
        routeId: payload.routeId,
        routeName: payload.routeName,
        status: 'completed',
      },
      payload.operatorId,
    );
    this.logger.log(
      `Notificación de finalización enviada al operador ${payload.operatorId}`,
    );
  }

  @OnEvent('vehicle.location.updated')
  async handleVehicleLocationUpdated(payload: {
    routeId: string;
    latitude: number;
    longitude: number;
    createdAt: Date;
  }) {
    this.gateway.emitVehicleLocationUpdate(payload);
  }

  @OnEvent('alert.deviation')
  handleDeviationAlert(payload: {
    routeId: string;
    latitude: number;
    longitude: number;
    deviationMeters: number;
    timestamp: Date;
  }) {
    this.gateway.emitAlert({
      type: 'deviation',
      routeId: payload.routeId,
      message: `El vehículo se desvió ${payload.deviationMeters}m de la ruta planificada`,
      data: { ...payload },
    });
  }

  @OnEvent('alert.delay')
  handleDelayAlert(payload: {
    routeId: string;
    elapsedMinutes: number;
    timestamp: Date;
  }) {
    this.gateway.emitAlert({
      type: 'delay',
      routeId: payload.routeId,
      message: `La ruta lleva ${payload.elapsedMinutes} minutos, superando el tiempo estimado`,
      data: { ...payload },
    });
  }

  @OnEvent('report.status.changed')
  async handleReportStatusChanged(payload: {
    reportId: string;
    citizenId: string;
    oldStatus: string;
    newStatus: string;
    changedBy?: string;
  }) {
    const labels: Record<string, string> = {
      pendiente: 'Pendiente',
      en_proceso: 'En Proceso',
      resuelto: 'Resuelto',
    };
    const label = labels[payload.newStatus] ?? payload.newStatus;
    await this.createAndSend({
      userId: payload.citizenId,
      title: 'Estado de tu reporte actualizado',
      body: `Tu reporte ha cambiado a: ${label}`,
      type: NotificationType.REPORT_STATUS_CHANGED,
      relatedId: payload.reportId,
    });
    this.logger.log(
      `Notificación de cambio de estado enviada al ciudadano ${payload.citizenId} para el reporte ${payload.reportId}`,
    );
  }

  @OnEvent('zone.schedule.changed')
  async handleZoneScheduleChanged(payload: {
    zoneId: string;
    zoneNumber: number;
    zoneName: string;
    collectionDays: string;
    collectionTime: string;
    shift: string;
  }) {
    const topic = `zona_${payload.zoneNumber}_schedule`;
    const daysLabel = payload.collectionDays === 'LUN_WED_FRI' ? 'Lunes, Miércoles, Viernes'
      : payload.collectionDays === 'TUE_THU_SAT' ? 'Martes, Jueves, Sábado'
      : payload.collectionDays;

    const shiftLabel = payload.shift === 'morning' ? 'Mañana'
      : payload.shift === 'afternoon' ? 'Tarde'
      : payload.shift;

    await this.fcmService.sendToTopic(topic, {
      title: 'Cambio de horario en tu zona',
      body: `La zona ${payload.zoneName} ahora recolecta los ${daysLabel} en el turno ${shiftLabel} a las ${payload.collectionTime}`,
      data: {
        type: 'schedule_changed',
        zoneId: payload.zoneId,
        collectionDays: payload.collectionDays,
        collectionTime: payload.collectionTime,
        shift: payload.shift,
      },
    });

    this.logger.log(
      `Notificación de cambio de horario enviada al topic ${topic} para zona ${payload.zoneId}`,
    );
  }

  @OnEvent('route.schedule.changed')
  async handleRouteScheduleChanged(payload: {
    routeId: string;
    routeName: string;
    zoneId: string;
    zoneNumber: number;
    zoneName: string;
    newTime: string;
    newDate: string;
    oldTime: string;
    oldDate: string;
    operatorId: string | null;
  }) {
    const topic = `zona_${payload.zoneNumber}_schedule`;

    await this.fcmService.sendToTopic(topic, {
      title: 'Cambio de horario en tu ruta',
      body: `La ruta "${payload.routeName}" de tu zona ha cambiado su horario. Ahora pasará a las ${payload.newTime} (antes era ${payload.oldTime})`,
      data: {
        type: 'schedule_changed',
        routeId: payload.routeId,
        zoneId: payload.zoneId,
        newTime: payload.newTime,
        oldTime: payload.oldTime,
      },
    });

    this.logger.log(
      `Notificación de cambio de horario de ruta enviada al topic ${topic} para ruta ${payload.routeId}`,
    );

    if (payload.operatorId) {
      const timeLabel = payload.newDate
        ? `${payload.newDate} ${payload.newTime}`
        : payload.newTime;
      await this.createAndSend({
        userId: payload.operatorId,
        title: 'Ruta reprogramada',
        body: `La ruta "${payload.routeName}" ha sido reprogramada para ${timeLabel}`,
        type: NotificationType.SCHEDULE_CHANGED,
        relatedId: payload.routeId,
      });
    }
  }
}
