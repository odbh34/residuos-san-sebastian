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

      this.logger.log(`Cliente conectado: user=${userId}, role=${role}, socket=${client.id}`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.data?.userId;
    if (userId) {
      this.logger.log(`Cliente desconectado: user=${userId}, socket=${client.id}`);
    }
  }

  sendNotification(userId: string, notification: Notification) {
    this.server.to(`user:${userId}`).emit('notification:new', notification);
  }

  emitRouteStatusChanged(payload: RouteStatusChangedPayload, operatorId?: string) {
    this.server.to('role:admin').emit('route:status-changed', payload);
    this.server.to(`vehicle:${payload.routeId}`).emit('route:status-changed', payload);
    if (operatorId) {
      this.server.to(`user:${operatorId}`).emit('route:status-changed', payload);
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

  emitVehicleLocationUpdate(payload: { routeId: string; latitude: number; longitude: number; createdAt: Date }) {
    this.server.to(`vehicle:${payload.routeId}`).emit('vehicle:location-updated', payload);
  }
}
