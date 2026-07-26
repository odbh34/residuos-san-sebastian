import { VehicleLocation } from './vehicle-location.entity';

export interface IVehicleLocationRepository {
  create(data: Partial<VehicleLocation>): Promise<VehicleLocation>;
  findLatestByRoute(routeId: string): Promise<VehicleLocation | null>;
  findByRoute(routeId: string): Promise<VehicleLocation[]>;
}

export const VEHICLE_LOCATION_REPOSITORY = 'VEHICLE_LOCATION_REPOSITORY';
