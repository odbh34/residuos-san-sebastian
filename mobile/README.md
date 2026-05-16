# App Móvil — Operadores y Ciudadanos

Flutter + Dart. Aplicación para dos tipos de usuario: ciudadanos que consultan rutas públicas y operadores que gestionan su recolección diaria.

---

## Requisitos

- Flutter SDK 3.11+
- Dart SDK 3.11+
- Backend corriendo (ver instrucciones en `backend/`)

---

## Instalación y arranque

```bash
flutter pub get
flutter run
```

### Emulador Android vs dispositivo físico

La URL base está en `lib/infrastructure/http/api_client.dart`:

```dart
// Emulador Android
const _baseUrl = 'http://10.0.2.2:3000';

// Dispositivo físico (reemplaza con la IP de tu PC)
// const _baseUrl = 'http://192.168.x.x:3000';
```

---

## Pantallas

### Ciudadano (sin autenticación)

**Rutas de recolección** (`PublicRoutesScreen`)
- Tab **Lista**: tarjetas con nombre, estado, fecha y hora de cada ruta
- Tab **Mapa**: todas las rutas como polilíneas de colores sobre OpenStreetMap
  - Toca un marcador → resalta la ruta y muestra tarjeta con sus datos
  - Toca el mapa o la X → deselecciona
- Botón flotante "Soy operador" → navega al login

### Operador (con autenticación JWT)

**Login** (`LoginScreen`)
- Valida que el rol sea `operator` (los admin no pueden entrar aquí)

**Mi ruta del día** (`MyRouteScreen`)
- Muestra la ruta asignada para la fecha de hoy
- Tarjeta con nombre, descripción, fecha, hora y número de paradas
- Mapa con las paradas del recorrido conectadas por una polilínea
- Acciones según estado:
  - `pending` → botón **Iniciar recolección**
  - `in_progress` → botón **Finalizar recolección** (con confirmación)
  - `completed` → mensaje de ruta completada

---

## Arquitectura hexagonal

```
lib/
├── domain/
│   ├── entities/         RouteEntity, RouteStop, Zone, User, LoginResponse
│   ├── repositories/     Interfaces (puertos): IRouteRepository, IRouteStopRepository, IAuthRepository
│   └── use_cases/        GetRoutes, GetMyRoute, StartRoute, FinishRoute,
│                         GetRouteStops, Login, Logout, GetSavedUser
├── infrastructure/
│   ├── http/             ApiClient — wrapper sobre el paquete http
│   ├── auth/             TokenStorage — SharedPreferences
│   ├── repositories/     RouteRepository, RouteStopRepository, AuthRepository
│   └── service_locator.dart   Instancia y conecta todas las dependencias
└── ui/
    ├── widgets/          RouteStopsMap — flutter_map con polilínea y marcadores numerados
    └── screens/          PublicRoutesScreen, LoginScreen, MyRouteScreen
```

---

## Mapas

Usa **flutter_map** con tiles de **OpenStreetMap**.
Centro por defecto: San Sebastián, Cusco (`-13.5350, -71.9147`).

---

## Dependencias principales

| Paquete | Uso |
|---|---|
| `http` | Peticiones HTTP a la API |
| `shared_preferences` | Persistencia local del token JWT |
| `flutter_map` | Mapa interactivo |
| `latlong2` | Coordenadas geográficas para flutter_map |

---

## Flujo de autenticación

```
PublicRoutesScreen
    └── [Soy operador] → LoginScreen
            └── [Login exitoso] → MyRouteScreen
                    └── [Cerrar sesión] → PublicRoutesScreen
```

El token JWT se guarda en `SharedPreferences` y se adjunta automáticamente a las peticiones protegidas.
