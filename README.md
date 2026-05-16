# Sistema Inteligente de Recolección de Residuos Sólidos Segregados
**Municipalidad Distrital de San Sebastián — Cusco, Perú**

Sistema completo de gestión de rutas de recolección de residuos compuesto por tres aplicaciones independientes que comparten la misma API REST.

---

## Estructura del proyecto

```
residuos-sanSebas/
├── backend/        NestJS — API REST + base de datos
├── web/            React — Panel administrativo municipal
├── mobile/         Flutter — App para operadores y ciudadanos
└── docker-compose.yml
```

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| API | NestJS 10, TypeScript, TypeORM 0.3, PostgreSQL 15 |
| Panel web | React 18, Vite, TypeScript, TailwindCSS, react-leaflet |
| App móvil | Flutter 3.11, Dart, flutter_map |
| Base de datos | PostgreSQL 15 (PostGIS) + Redis 7 |
| Auth | JWT (HS256), roles: admin / operator / citizen |
| Mapas | OpenStreetMap — centrado en San Sebastián (-13.5350, -71.9147) |

---

## Arquitectura general

Las tres aplicaciones siguen **arquitectura hexagonal (Ports & Adapters)**:

```
domain (entidades + puertos)
    ↑
application (casos de uso)
    ↑
infrastructure (repositorios, HTTP, storage)
    ↑
ui / presentation (pantallas, páginas)
```

---

## Levantar el entorno

### 1. Base de datos y Redis

```bash
docker-compose up -d
```

Levanta PostgreSQL en el puerto `5432` y Redis en `6379`.

### 2. Backend

```bash
cd backend
npm install
npm run migration:run
npm run seed          # usuario admin por defecto
npm run seed:zones    # 17 zonas del distrito
npm run start:dev
```

API disponible en `http://localhost:3000`
Swagger en `http://localhost:3000/api`

### 3. Panel web

```bash
cd web
npm install
npm run dev
```

Disponible en `http://localhost:5173`

### 4. App móvil

```bash
cd mobile
flutter pub get
flutter run
```

> Para dispositivo físico, cambia la `baseUrl` en `lib/infrastructure/http/api_client.dart` por la IP de tu PC.

---

## Roles y acceso

| Rol | Acceso |
|---|---|
| `admin` | Panel web completo — crear, editar, eliminar rutas y paradas |
| `operator` | App móvil — ver su ruta del día, iniciar y finalizar recolección |
| `citizen` | App móvil — consulta pública de rutas sin autenticación |

---

## Flujo principal

```
Admin crea ruta (pending)
    → asigna operador + paradas en mapa
Operador inicia ruta (in_progress)
    → recolecta residuos siguiendo las paradas
Operador finaliza ruta (completed)
```

---

## Documentación por módulo

- [Backend →](./backend/README.md)
- [Panel web →](./web/README.md)
- [App móvil →](./mobile/README.md)
