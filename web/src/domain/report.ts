export type ReportStatus = 'pendiente' | 'en_proceso' | 'resuelto';

export interface Report {
  id: string;
  latitude: number;
  longitude: number;
  photoUrl: string;
  description: string | null;
  citizenId: string;
  status: ReportStatus;
  createdAt: string;
  updatedAt: string;
}
