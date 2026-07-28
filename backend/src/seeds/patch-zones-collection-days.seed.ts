import 'reflect-metadata';
import 'dotenv/config';
import { AppDataSource } from '../data-source';
import { Zone } from '../modules/zones/domain/zone.entity';

async function patchCollectionDays() {
  console.log('Conectando a la base de datos...');
  await AppDataSource.initialize();

  const repo = AppDataSource.getRepository(Zone);
  let updated = 0;

  const zones = await repo.find();
  for (const zone of zones) {
    const original = zone.collectionDays;
    const fixed = original
      .replace('Miercoles', 'Miércoles')
      .replace('Sabado', 'Sábado');
    if (original !== fixed) {
      zone.collectionDays = fixed;
      await repo.save(zone);
      console.log(
        `  [corregida] Zona ${zone.number} — "${original}" → "${fixed}"`,
      );
      updated++;
    }
  }

  if (updated === 0) {
    console.log('  No se encontraron zonas con días incorrectos.');
  }

  console.log(`\nCorrección completada: ${updated} zona(s) actualizada(s).`);
  await AppDataSource.destroy();
}

patchCollectionDays().catch((err: unknown) => {
  console.error('Error:', err);
  process.exit(1);
});
