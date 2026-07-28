import 'reflect-metadata';
import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { AppDataSource } from '../data-source';
import { User, UserRole } from '../modules/users/domain/user.entity';

interface SeedUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

const DEFAULT_USERS: SeedUser[] = [
  {
    name: 'Administrador Municipal',
    email: 'admin@sansebastian.gob.pe',
    password: 'admin123',
    role: UserRole.ADMIN,
  },
  {
    name: 'Carlos Huanca Mamani',
    email: 'operador1@sansebastian.gob.pe',
    password: 'operador123',
    role: UserRole.OPERATOR,
  },
  {
    name: 'Rosa Quispe Ccoa',
    email: 'operador2@sansebastian.gob.pe',
    password: 'operador123',
    role: UserRole.OPERATOR,
  },
];

async function seed(reset: boolean) {
  console.log(
    `Modo: ${reset ? 'RESET (actualiza contraseñas)' : 'normal (omite existentes)'}`,
  );
  console.log('Conectando a la base de datos...\n');
  await AppDataSource.initialize();

  const userRepo = AppDataSource.getRepository(User);
  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const data of DEFAULT_USERS) {
    const hashed = await bcrypt.hash(data.password, 10);
    const existing = await userRepo.findOne({ where: { email: data.email } });

    if (existing) {
      if (reset) {
        existing.password = hashed;
        existing.name = data.name;
        existing.failedLoginAttempts = 0;
        existing.blockedUntil = null;
        await userRepo.save(existing);
        console.log(`  [actualizado] ${data.email} (${data.role})`);
        updated++;
      } else {
        console.log(
          `  [omitido]    ${data.email} — ya existe (usa --reset para actualizar)`,
        );
        skipped++;
      }
      continue;
    }

    const user = userRepo.create({
      name: data.name,
      email: data.email,
      password: hashed,
      role: data.role,
      isVerified: true,
    });
    await userRepo.save(user);
    console.log(`  [creado]     ${data.email} (${data.role})`);
    created++;
  }

  const resumen = [
    created > 0 && `${created} creados`,
    updated > 0 && `${updated} actualizados`,
    skipped > 0 && `${skipped} omitidos`,
  ]
    .filter(Boolean)
    .join(', ');

  console.log(`\nSeed completado: ${resumen}.`);
  console.log('\nCredenciales activas:');
  DEFAULT_USERS.forEach((u) =>
    console.log(`  ${u.role.padEnd(10)}  ${u.email}  /  ${u.password}`),
  );

  await AppDataSource.destroy();
}

const reset = process.argv.includes('--reset');
seed(reset).catch((err: unknown) => {
  console.error('Error en el seed:', err);
  process.exit(1);
});
