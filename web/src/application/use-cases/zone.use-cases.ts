import type { IZoneRepository, CreateZoneDto, UpdateZoneDto } from '../ports/IZoneRepository';

/** Obtiene todas las zonas. */
export const getAllZones = (repo: IZoneRepository) => () =>
  repo.findAll();

/** Obtiene una zona por su ID. */
export const getZoneById = (repo: IZoneRepository) => (id: string) =>
  repo.findById(id);

/** Crea una zona nueva. */
export const createZone = (repo: IZoneRepository) => (dto: CreateZoneDto) =>
  repo.create(dto);

/** Actualiza una zona existente. */
export const updateZone = (repo: IZoneRepository) => (id: string, dto: UpdateZoneDto) =>
  repo.update(id, dto);

/** Elimina una zona por su ID. */
export const deleteZone = (repo: IZoneRepository) => (id: string) =>
  repo.delete(id);
