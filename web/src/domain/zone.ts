export type Shift = 'morning' | 'afternoon' | 'night';

export interface Zone {
  id: string;
  number: number;
  name: string;
  collectionDays: string;
  collectionTime: string;
  shift: Shift;
  neighborhoods: string[];
  createdAt: string;
  updatedAt: string;
}
