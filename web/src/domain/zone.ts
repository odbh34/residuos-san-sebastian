/** Turno de recolección: mañana, tarde o noche. */
export type Shift = 'morning' | 'afternoon' | 'night';

/** Representa una zona de recolección en el frontend. */
export interface Zone {
  id: string;
  number: number;
  name: string;
  collectionDays: string;
  collectionTime: string;
  shift: Shift;
  neighborhoods: string[];
  geometry: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}
