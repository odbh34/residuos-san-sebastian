import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  ROUTE_STOP_REPOSITORY,
  IRouteStopRepository,
} from '../../route-stops/domain/route-stop.repository.interface';
import { RouteStop } from '../../route-stops/domain/route-stop.entity';
import { Route, RouteStatus } from '../../routes/domain/route.entity';
import { ROUTE_REPOSITORY } from '../../routes/domain/route.repository.interface';
import type { IRouteRepository } from '../../routes/domain/route.repository.interface';

const DEVIATION_THRESHOLD_METERS = 200;
const DEVIATION_DEBOUNCE_MS = 5 * 60 * 1000;
const DELAY_DEBOUNCE_MS = 60 * 1000;

@Injectable()
export class RouteMonitorService {
  private readonly lastDeviationAlert = new Map<string, number>();
  private readonly lastDelayAlert = new Map<string, number>();

  constructor(
    @Inject(ROUTE_STOP_REPOSITORY)
    private readonly stopRepo: IRouteStopRepository,
    @Inject(ROUTE_REPOSITORY)
    private readonly routeRepo: IRouteRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async checkDeviation(
    routeId: string,
    latitude: number,
    longitude: number,
  ): Promise<void> {
    const stops = await this.stopRepo.findByRoute(routeId);
    if (stops.length < 2) return;

    const minDist = this._minDistanceToRoute(latitude, longitude, stops);

    if (minDist > DEVIATION_THRESHOLD_METERS) {
      const last = this.lastDeviationAlert.get(routeId) ?? 0;
      const now = Date.now();
      if (now - last >= DEVIATION_DEBOUNCE_MS) {
        this.lastDeviationAlert.set(routeId, now);
        this.eventEmitter.emit('alert.deviation', {
          routeId,
          latitude,
          longitude,
          deviationMeters: Math.round(minDist),
          timestamp: new Date(),
        });
      }
    }
  }

  async checkDelay(routeId: string): Promise<void> {
    const route = await this.routeRepo.findById(routeId);
    if (!route || route.status !== RouteStatus.IN_PROGRESS) return;

    const elapsedMs = Date.now() - route.updatedAt.getTime();
    const elapsedMinutes = elapsedMs / 60000;

    const [h, m] = route.scheduledTime.split(':').map(Number);
    const scheduledMinutes = h * 60 + m;

    if (elapsedMinutes > scheduledMinutes + 15) {
      const last = this.lastDelayAlert.get(routeId) ?? 0;
      const now = Date.now();
      if (now - last >= DELAY_DEBOUNCE_MS) {
        this.lastDelayAlert.set(routeId, now);
        this.eventEmitter.emit('alert.delay', {
          routeId,
          elapsedMinutes: Math.round(elapsedMinutes),
          timestamp: new Date(),
        });
      }
    }
  }

  private _minDistanceToRoute(
    lat: number,
    lng: number,
    stops: RouteStop[],
  ): number {
    let minDist = Infinity;
    const points = stops.map((s) => ({
      lat: s.latitude,
      lng: s.longitude,
    }));

    for (let i = 0; i < points.length - 1; i++) {
      const d = this._distToSegment(lat, lng, points[i], points[i + 1]);
      if (d < minDist) minDist = d;
    }

    for (const p of points) {
      const d = this._haversine(lat, lng, p.lat, p.lng);
      if (d < minDist) minDist = d;
    }

    return minDist;
  }

  private _distToSegment(
    px: number,
    py: number,
    a: { lat: number; lng: number },
    b: { lat: number; lng: number },
  ): number {
    const abx = b.lng - a.lng;
    const aby = b.lat - a.lat;
    const apx = py - a.lat;
    const apy = px - a.lng;
    let t = (apx * aby + apy * abx) / (abx * abx + aby * aby);
    t = Math.max(0, Math.min(1, t));
    const cx = a.lat + t * aby;
    const cy = a.lng + t * abx;
    return this._haversine(px, py, cx, cy);
  }

  private _haversine(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ): number {
    const R = 6371000;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
}
