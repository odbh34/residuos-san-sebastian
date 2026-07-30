import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ROUTE_REPOSITORY } from '../../routes/domain/route.repository.interface';
import type { IRouteRepository } from '../../routes/domain/route.repository.interface';
import { ROUTE_STOP_REPOSITORY } from '../../route-stops/domain/route-stop.repository.interface';
import type { IRouteStopRepository } from '../../route-stops/domain/route-stop.repository.interface';
import { NOTIFICATION_PREFERENCE_REPOSITORY } from '../domain/notification-preference.repository.interface';
import type { INotificationPreferenceRepository } from '../domain/notification-preference.repository.interface';
import { FCM_TOKEN_REPOSITORY } from '../domain/fcm-token.repository.interface';
import type { IFcmTokenRepository } from '../domain/fcm-token.repository.interface';
import { FcmService } from './fcm.service';

const HAVERSINE_FACTOR = 1_000; // km -> m
const EARTH_RADIUS_KM = 6_371;

@Injectable()
export class ProximityService {
  private readonly logger = new Logger(ProximityService.name);
  private readonly debounceMap = new Map<string, number>();

  constructor(
    @Inject(ROUTE_REPOSITORY)
    private readonly routeRepo: IRouteRepository,
    @Inject(ROUTE_STOP_REPOSITORY)
    private readonly stopRepo: IRouteStopRepository,
    @Inject(NOTIFICATION_PREFERENCE_REPOSITORY)
    private readonly prefsRepo: INotificationPreferenceRepository,
    @Inject(FCM_TOKEN_REPOSITORY)
    private readonly fcmTokenRepo: IFcmTokenRepository,
    private readonly fcmService: FcmService,
  ) {}

  @OnEvent('vehicle.location.updated')
  async handleLocationUpdated(payload: {
    routeId: string;
    latitude: number;
    longitude: number;
    createdAt: Date;
  }): Promise<void> {
    const route = await this.routeRepo.findById(payload.routeId);
    if (!route) return;
    await this.checkProximity(payload.routeId, payload.latitude, payload.longitude, route.name);
  }

  private async checkProximity(
    routeId: string,
    vehicleLat: number,
    vehicleLng: number,
    routeName: string,
  ): Promise<void> {
    const stops = await this.stopRepo.findByRoute(routeId);
    if (stops.length === 0) return;

    for (const stop of stops) {
      const distMeters = this._haversine(
        vehicleLat,
        vehicleLng,
        stop.latitude,
        stop.longitude,
      );

      const interested = await this.prefsRepo.findByStopId(stop.id);
      for (const pref of interested) {
        const configuredDist = pref.stopDistances[stop.id] ?? 500;
        if (distMeters > configuredDist) continue;

        const debounceKey = `${pref.userId}:${stop.id}`;
        const now = Date.now();
        const lastSent = this.debounceMap.get(debounceKey) ?? 0;
        if (now - lastSent < 60_000) continue;
        this.debounceMap.set(debounceKey, now);

        const tokens = await this.fcmTokenRepo.findByUserId(pref.userId);
        for (const t of tokens) {
          await this.fcmService.sendToDevice(t.token, {
            title: 'Camión cerca de tu zona',
            body: `El camión de la ruta "${routeName}" está a menos de ${configuredDist}m de la parada "${stop.label ?? `Parada ${stop.order}`}"`,
            data: {
              type: 'vehicle_approaching',
              routeId,
              stopId: stop.id,
              distance: String(Math.round(distMeters)),
            },
          });
        }
      }
    }
  }

  private _haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const dLat = this._toRad(lat2 - lat1);
    const dLng = this._toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(this._toRad(lat1)) *
        Math.cos(this._toRad(lat2)) *
        Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return EARTH_RADIUS_KM * c * HAVERSINE_FACTOR;
  }

  private _toRad(deg: number): number {
    return (deg * Math.PI) / 180;
  }
}
