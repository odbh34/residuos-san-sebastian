# Backend — API REST

NestJS + TypeORM + PostgreSQL. Expone la API que consumen el panel web y la app móvil.

---

## Requisitos

- Node.js 20+
- PostgreSQL 15 (o `docker-compose up -d` desde la raíz del proyecto)

---

## Instalación y arranque

```bash
npm install

# Ejecutar migraciones (crea las tablas)
npm run migration:run

# Poblar datos iniciales
npm run seed          # usuario admin: admin@sanSebastian.gob.pe / admin123
npm run seed:zones    # 17 zonas del distrito de San Sebastián

# Desarrollo con hot-reload
npm run start:dev

# Producción
npm run build
npm run start:prod
```

---

## Variables de entorno

Crea un archivo `.env` en la raíz de `backend/`:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=residuos
DB_PASS=residuos123
DB_NAME=residuos_db
JWT_SECRET=cambia_esto_en_produccion
PORT=3000
```

---

## Endpoints principales

### Auth
| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| POST | `/auth/register` | No | Registrar usuario |
| POST | `/auth/login` | No | Login → retorna JWT |

### Zonas
| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/zones` | No | Listar las 17 zonas |
| GET | `/zones/:id` | No | Detalle de zona |
| POST | `/zones` | Admin | Crear zona |
| PATCH | `/zones/:id` | Admin | Actualizar zona |
| DELETE | `/zones/:id` | Admin | Eliminar zona |

### Rutas
| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/routes` | No | Listar todas las rutas |
| GET | `/routes/:id` | No | Detalle de ruta |
| POST | `/routes` | Admin | Crear ruta |
| PATCH | `/routes/:id` | Admin | Editar ruta |
| DELETE | `/routes/:id` | Admin | Eliminar ruta |
| GET | `/routes/operator/my-route` | Operator | Ruta asignada hoy |
| PATCH | `/routes/:id/start` | Operator | Iniciar ruta |
| PATCH | `/routes/:id/finish` | Operator | Finalizar ruta |

### Paradas de ruta
| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/routes/:routeId/stops` | No | Listar paradas |
| POST | `/routes/:routeId/stops` | Admin | Agregar parada |
| PATCH | `/routes/:routeId/stops/reorder` | Admin | Reordenar paradas |
| DELETE | `/routes/:routeId/stops/:stopId` | Admin | Eliminar parada |

### Usuarios
| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/users` | Admin | Listar usuarios |
| PATCH | `/users/:id` | Admin | Actualizar usuario |
| DELETE | `/users/:id` | Admin | Eliminar usuario |

---

## Estados de una ruta

```
pending  →  in_progress  →  completed
```

- Solo el operador **asignado** a la ruta puede cambiar el estado.
- El admin gestiona los datos pero no puede iniciar ni finalizar rutas.
- No existe vuelta atrás entre estados.

---

## Estructura del código

```
src/
├── common/
│   ├── decorators/      @Roles, @CurrentUser
│   └── guards/          JwtAuthGuard, RolesGuard
├── modules/
│   ├── auth/            Login, registro, JWT strategy
│   ├── users/           CRUD de usuarios
│   ├── zones/           17 zonas del distrito
│   ├── routes/          Rutas de recolección
│   └── route-stops/     Paradas GPS de cada ruta
├── seeds/
│   ├── seed.ts          Usuario admin inicial
│   └── zones.seed.ts    17 zonas con barrios
├── migrations/          SQL generado por TypeORM
├── app.module.ts
├── data-source.ts       Configuración TypeORM CLI
└── main.ts              Bootstrap + Swagger + CORS
```

Cada módulo sigue arquitectura hexagonal:

```
domain/         entidad TypeORM + interfaz de repositorio (puerto)
application/    servicio con lógica de negocio
infrastructure/ controlador HTTP + repositorio TypeORM + DTOs
```

---

## Migraciones

```bash
# Generar nueva migración tras modificar una entidad
npm run migration:generate -- src/migrations/NombreMigracion

# Aplicar migraciones pendientes
npm run migration:run

# Revertir última migración
npm run migration:revert
```

---

## Documentación interactiva

Swagger UI disponible en `http://localhost:3000/api` mientras el servidor esté corriendo.

---

## Schema de base de datos

| Tabla | Descripción |
|---|---|
| `users` | Usuarios del sistema (admin, operator, citizen) |
| `zones` | 17 zonas del distrito con días y horarios de recolección |
| `routes` | Rutas programadas con fecha, hora, zona asignada y operador |
| `route_stops` | Paradas GPS ordenadas que conforman el recorrido de cada ruta |
