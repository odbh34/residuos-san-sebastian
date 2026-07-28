import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Notification } from '../domain/notification.entity';
import { VehicleLocationsService } from '../../vehicle-locations/application/vehicle-locations.service';

export interface RouteStatusChangedPayload {
  routeId: string;
  routeName: string;
  status: string;
}

@Injectable()
@WebSocketGateway({
  namespace: '/notifications',
  cors: { origin: '*', credentials: true },
})
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(NotificationsGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly vehicleLocationsService: VehicleLocationsService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ??
        (client.handshake.query?.token as string | undefined);

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token);
      const userId = payload.sub as string;
      const role = payload.role as string;

      client.data.userId = userId;
      client.data.role = role;
      client.join(`user:${userId}`);

      if (role === 'admin') {
        client.join('role:admin');
      }

      this.logger.log(
        `Cliente conectado: user=${userId}, role=${role}, socket=${client.id}`,
      );
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.data?.userId;
    if (userId) {
      this.logger.log(
        `Cliente desconectado: user=${userId}, socket=${client.id}`,
      );
    }
  }

  sendNotification(userId: string, notification: Notification) {
    this.server.to(`user:${userId}`).emit('notification:new', notification);
  }

  emitAlert(payload: {
    type: string;
    routeId: string;
    message: string;
    data?: Record<string, unknown>;
  }) {
    this.server.to('role:admin').emit('alert:new', payload);
    this.logger.log(
      `Alerta emitida: type=${payload.type}, routeId=${payload.routeId}, message=${payload.message}`,
    );
  }

  emitRouteStatusChanged(
    payload: RouteStatusChangedPayload,
    operatorId?: string,
  ) {
    this.server.to('role:admin').emit('route:status-changed', payload);
    this.server
      .to(`vehicle:${payload.routeId}`)
      .emit('route:status-changed', payload);
    if (operatorId) {
      this.server
        .to(`user:${operatorId}`)
        .emit('route:status-changed', payload);
    }
    this.logger.log(
      `route:status-changed emitido: ruta=${payload.routeId}, estado=${payload.status}${operatorId ? `, operador=${operatorId}` : ''}`,
    );
  }

  @SubscribeMessage('join:vehicle')
  handleJoinVehicle(
    @ConnectedSocket() client: Socket,
    @MessageBody() routeId: string,
  ) {
    client.join(`vehicle:${routeId}`);
    this.logger.log(`Cliente ${client.id} suscrito a vehicle:${routeId}`);
  }

  @SubscribeMessage('leave:vehicle')
  handleLeaveVehicle(
    @ConnectedSocket() client: Socket,
    @MessageBody() routeId: string,
  ) {
    client.leave(`vehicle:${routeId}`);
    this.logger.log(`Cliente ${client.id} desuscripto de vehicle:${routeId}`);
  }

  @SubscribeMessage('vehicle:location')
  async handleVehicleLocation(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: { routeId: string; latitude: number; longitude: number },
  ) {
    if (client.data.role !== 'operator') {
      this.logger.warn(
        `Intento de enviar ubicación por usuario no operador: ${client.data.userId}`,
      );
      return;
    }

    try {
      const location = await this.vehicleLocationsService.create({
        routeId: data.routeId,
        latitude: data.latitude,
        longitude: data.longitude,
      });

      const payload = {
        routeId: data.routeId,
        latitude: data.latitude,
        longitude: data.longitude,
        createdAt: location.createdAt,
      };

      this.server
        .to(`vehicle:${data.routeId}`)
        .emit('vehicle:location-updated', payload);
      this.server.to('role:admin').emit('vehicle:location-updated', payload);

      this.logger.debug(
        `Ubicación recibida: ruta=${data.routeId}, lat=${data.latitude}, lng=${data.longitude}`,
      );
    } catch (error) {
      this.logger.error(`Error al procesar ubicación: ${error}`);
    }
  }

  emitVehicleLocationUpdate(payload: {
    routeId: string;
    latitude: number;
    longitude: number;
    createdAt: Date;
  }) {
    this.server
      .to(`vehicle:${payload.routeId}`)
      .emit('vehicle:location-updated', payload);
  }
}
