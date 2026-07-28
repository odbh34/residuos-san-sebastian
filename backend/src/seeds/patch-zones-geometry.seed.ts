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
      coordinates: [
        [
          [-71.92, -13.53],
          [-71.908, -13.53],
          [-71.908, -13.54],
          [-71.92, -13.54],
          [-71.92, -13.53],
        ],
      ],
    },
  },
  {
    number: 2,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.908, -13.53],
          [-71.896, -13.53],
          [-71.896, -13.54],
          [-71.908, -13.54],
          [-71.908, -13.53],
        ],
      ],
    },
  },
  {
    number: 3,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.932, -13.55],
          [-71.92, -13.55],
          [-71.92, -13.56],
          [-71.932, -13.56],
          [-71.932, -13.55],
        ],
      ],
    },
  },
  {
    number: 4,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.9, -13.55],
          [-71.888, -13.55],
          [-71.888, -13.56],
          [-71.9, -13.56],
          [-71.9, -13.55],
        ],
      ],
    },
  },
  {
    number: 5,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.904, -13.518],
          [-71.89, -13.518],
          [-71.89, -13.528],
          [-71.904, -13.528],
          [-71.904, -13.518],
        ],
      ],
    },
  },
  {
    number: 6,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.928, -13.54],
          [-71.916, -13.54],
          [-71.916, -13.55],
          [-71.928, -13.55],
          [-71.928, -13.54],
        ],
      ],
    },
  },
  {
    number: 7,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.898, -13.53],
          [-71.888, -13.53],
          [-71.888, -13.54],
          [-71.898, -13.54],
          [-71.898, -13.53],
        ],
      ],
    },
  },
  {
    number: 8,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.918, -13.555],
          [-71.904, -13.555],
          [-71.904, -13.565],
          [-71.918, -13.565],
          [-71.918, -13.555],
        ],
      ],
    },
  },
  {
    number: 9,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.92, -13.55],
          [-71.91, -13.55],
          [-71.91, -13.558],
          [-71.92, -13.558],
          [-71.92, -13.55],
        ],
      ],
    },
  },
  {
    number: 10,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.918, -13.54],
          [-71.906, -13.54],
          [-71.906, -13.548],
          [-71.918, -13.548],
          [-71.918, -13.54],
        ],
      ],
    },
  },
  {
    number: 11,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.898, -13.542],
          [-71.888, -13.542],
          [-71.888, -13.552],
          [-71.898, -13.552],
          [-71.898, -13.542],
        ],
      ],
    },
  },
  {
    number: 12,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.908, -13.54],
          [-71.898, -13.54],
          [-71.898, -13.55],
          [-71.908, -13.55],
          [-71.908, -13.54],
        ],
      ],
    },
  },
  {
    number: 13,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.916, -13.518],
          [-71.904, -13.518],
          [-71.904, -13.528],
          [-71.916, -13.528],
          [-71.916, -13.518],
        ],
      ],
    },
  },
  {
    number: 14,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.912, -13.55],
          [-71.9, -13.55],
          [-71.9, -13.56],
          [-71.912, -13.56],
          [-71.912, -13.55],
        ],
      ],
    },
  },
  {
    number: 15,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.932, -13.54],
          [-71.92, -13.54],
          [-71.92, -13.55],
          [-71.932, -13.55],
          [-71.932, -13.54],
        ],
      ],
    },
  },
  {
    number: 16,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.906, -13.555],
          [-71.89, -13.555],
          [-71.89, -13.565],
          [-71.906, -13.565],
          [-71.906, -13.555],
        ],
      ],
    },
  },
  {
    number: 17,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-71.928, -13.52],
          [-71.916, -13.52],
          [-71.916, -13.53],
          [-71.928, -13.53],
          [-71.928, -13.52],
        ],
      ],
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
    zone.geometry = patch.geometry;
    await repo.save(zone);
    console.log(`  [actualizada]  Zona ${patch.number} — geometría asignada`);
    updated++;
  }

  console.log(
    `\nParcheo de geometrías completado: ${updated} actualizadas, ${skipped} omitidas.`,
  );
  await AppDataSource.destroy();
}

patchZoneGeometries().catch((err: unknown) => {
  console.error('Error en patch de geometrías:', err);
  process.exit(1);
});
