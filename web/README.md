# Panel Web — Administración Municipal

React + Vite + TypeScript + TailwindCSS. Panel de administración exclusivo para usuarios con rol `admin`.

---

## Requisitos

- Node.js 20+
- Backend corriendo en `http://localhost:3000`

---

## Instalación y arranque

```bash
npm install
npm run dev
```

Disponible en `http://localhost:5173`

---

## Funcionalidades

| Pantalla | Ruta | Descripción |
|---|---|---|
| Login | `/login` | Acceso con credenciales de admin |
| Dashboard | `/dashboard` | Tabla de rutas con acciones CRUD |
| Nueva ruta | `/routes/new` | Formulario en dos pasos: datos + paradas en mapa |
| Editar ruta | `/routes/:id/edit` | Edición de datos y gestión de paradas |
| Mapa general | `/map` | Todas las rutas activas sobre el mapa |

### Gestión de rutas
- Crear, editar y eliminar rutas de recolección
- Asignar zona y operador a cada ruta
- Establecer fecha y hora programada

### Gestión de paradas
- Agregar paradas haciendo clic directamente en el mapa
- Las paradas se numeran automáticamente en orden
- Eliminar paradas individuales desde la lista

### Mapa general
- Vista de todas las rutas con paradas en el mapa
- Panel lateral con lista de rutas y filtro por estado
- Clic en una ruta del panel → selección en mapa

---

## Arquitectura hexagonal

```
src/
├── domain/                  Tipos e interfaces puras
│   ├── route.ts
│   ├── route-stop.ts
│   ├── zone.ts
│   └── user.ts
├── application/
│   ├── ports/               Interfaces de repositorio (puertos)
│   └── use-cases/           Lógica de negocio (curried functions)
├── infrastructure/
│   ├── http/                axiosClient con interceptor JWT
│   └── repositories/        Implementaciones que llaman a la API
└── ui/
    ├── contexts/            AuthContext (token + usuario)
    ├── components/          ProtectedRoute, StopsMap, RoutesMap
    └── pages/               LoginPage, DashboardPage, RouteFormPage, MapPage
```

---

## Mapas

Usa **react-leaflet** con tiles de **OpenStreetMap**.
Centro por defecto: San Sebastián, Cusco (`-13.5350, -71.9147`).

- `StopsMap` — mapa editable para agregar/eliminar paradas de una ruta
- `RoutesMap` — mapa de solo lectura que muestra todas las rutas como polilíneas con colores distintos

---

## Acceso

Solo usuarios con rol `admin` pueden acceder. Cualquier ruta sin sesión válida redirige a `/login`.

Credenciales por defecto tras ejecutar el seed:
```
Email:      admin@sanSebastian.gob.pe
Contraseña: admin123
```
