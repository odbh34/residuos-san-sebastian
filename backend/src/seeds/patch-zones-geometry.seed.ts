import 'reflect-metadata';
import 'dotenv/config';
import { AppDataSource } from '../data-source';
import { Zone, Shift } from '../modules/zones/domain/zone.entity';

interface ZonePatch {
  number: number;
  geometry: Record<string, unknown>;
}

const PATCHES: ZonePatch[] = [
  {
    number: 1,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.920, -13.530], [-71.908, -13.530],
        [-71.908, -13.540], [-71.920, -13.540],
        [-71.920, -13.530],
      ]],
    },
  },
  {
    number: 2,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.908, -13.530], [-71.896, -13.530],
        [-71.896, -13.540], [-71.908, -13.540],
        [-71.908, -13.530],
      ]],
    },
  },
  {
    number: 3,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.932, -13.550], [-71.920, -13.550],
        [-71.920, -13.560], [-71.932, -13.560],
        [-71.932, -13.550],
      ]],
    },
  },
  {
    number: 4,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.900, -13.550], [-71.888, -13.550],
        [-71.888, -13.560], [-71.900, -13.560],
        [-71.900, -13.550],
      ]],
    },
  },
  {
    number: 5,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.904, -13.518], [-71.890, -13.518],
        [-71.890, -13.528], [-71.904, -13.528],
        [-71.904, -13.518],
      ]],
    },
  },
  {
    number: 6,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.928, -13.540], [-71.916, -13.540],
        [-71.916, -13.550], [-71.928, -13.550],
        [-71.928, -13.540],
      ]],
    },
  },
  {
    number: 7,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.898, -13.530], [-71.888, -13.530],
        [-71.888, -13.540], [-71.898, -13.540],
        [-71.898, -13.530],
      ]],
    },
  },
  {
    number: 8,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.918, -13.555], [-71.904, -13.555],
        [-71.904, -13.565], [-71.918, -13.565],
        [-71.918, -13.555],
      ]],
    },
  },
  {
    number: 9,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.920, -13.550], [-71.910, -13.550],
        [-71.910, -13.558], [-71.920, -13.558],
        [-71.920, -13.550],
      ]],
    },
  },
  {
    number: 10,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.918, -13.540], [-71.906, -13.540],
        [-71.906, -13.548], [-71.918, -13.548],
        [-71.918, -13.540],
      ]],
    },
  },
  {
    number: 11,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.898, -13.542], [-71.888, -13.542],
        [-71.888, -13.552], [-71.898, -13.552],
        [-71.898, -13.542],
      ]],
    },
  },
  {
    number: 12,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.908, -13.540], [-71.898, -13.540],
        [-71.898, -13.550], [-71.908, -13.550],
        [-71.908, -13.540],
      ]],
    },
  },
  {
    number: 13,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.916, -13.518], [-71.904, -13.518],
        [-71.904, -13.528], [-71.916, -13.528],
        [-71.916, -13.518],
      ]],
    },
  },
  {
    number: 14,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.912, -13.550], [-71.900, -13.550],
        [-71.900, -13.560], [-71.912, -13.560],
        [-71.912, -13.550],
      ]],
    },
  },
  {
    number: 15,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.932, -13.540], [-71.920, -13.540],
        [-71.920, -13.550], [-71.932, -13.550],
        [-71.932, -13.540],
      ]],
    },
  },
  {
    number: 16,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.906, -13.555], [-71.890, -13.555],
        [-71.890, -13.565], [-71.906, -13.565],
        [-71.906, -13.555],
      ]],
    },
  },
  {
    number: 17,
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-71.928, -13.520], [-71.916, -13.520],
        [-71.916, -13.530], [-71.928, -13.530],
        [-71.928, -13.520],
      ]],
    },
  },
];

/** Asigna polígonos GeoJSON aproximados a cada zona existente. */
async function patchZoneGeometries() {
  console.log('Conectando a la base de datos...');
  await AppDataSource.initialize();

  const repo = AppDataSource.getRepository(Zone);
  let updated = 0;
  let skipped = 0;

  for (const patch of PATCHES) {
    const zone = await repo.findOne({ where: { number: patch.number } });
    if (!zone) {
      console.log(`  [no encontrada]  Zona ${patch.number} — no existe`);
      skipped++;
      continue;
    }
    zone.geometry = patch.geometry as any;
    await repo.save(zone);
    console.log(`  [actualizada]  Zona ${patch.number} — geometría asignada`);
    updated++;
  }

  console.log(`\nParcheo de geometrías completado: ${updated} actualizadas, ${skipped} omitidas.`);
  await AppDataSource.destroy();
}

patchZoneGeometries().catch((err: unknown) => {
  console.error('Error en patch de geometrías:', err);
  process.exit(1);
});
