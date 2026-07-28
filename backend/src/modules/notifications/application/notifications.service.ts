import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  NOTIFICATION_REPOSITORY,
  INotificationRepository,
} from '../domain/notification.repository.interface';
import { Notification, NotificationType } from '../domain/notification.entity';
import { NotificationsGateway } from '../infrastructure/notifications.gateway';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly notificationRepository: INotificationRepository,
    private readonly gateway: NotificationsGateway,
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
}
