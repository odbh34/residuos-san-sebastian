import { RouteApiRepository } from './RouteApiRepository';
import { ZoneApiRepository } from './ZoneApiRepository';
import { RouteStopApiRepository } from './RouteStopApiRepository';

// Singletons — una instancia por repositorio para toda la app
export const routeRepository = new RouteApiRepository();
export const zoneRepository = new ZoneApiRepository();
export const routeStopRepository = new RouteStopApiRepository();
