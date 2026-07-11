# Definition of Done — Residuos San Sebastián

Estos criterios aplican a **todas las Historias de Usuario** del proyecto. Una HU se considera **completada** solo cuando cumple cada uno de los siguientes puntos.

---

## Código y Arquitectura

- [ ] Sigue la arquitectura hexagonal del proyecto (domain → application → infrastructure → ui)
- [ ] Sigue los patrones y convenciones del módulo existente similar
- [ ] No introduce dependencias innecesarias
- [ ] No hay errores de compilación ni lint (`npm run lint`, `flutter analyze`)
- [ ] Las migraciones de base de datos son reversibles y no rompen datos existentes

## Funcionalidad

- [ ] Todos los criterios de aceptación de la HU se cumplen
- [ ] La funcionalidad es responsive (mobile + desktop)
- [ ] Los mensajes de error son claros y en español
- [ ] La funcionalidad es accesible desde la navegación existente

## Calidad

- [ ] Las pruebas existentes pasan (`npm test`, `flutter test`)
- [ ] Se agregaron pruebas unitarias o de integración para la nueva funcionalidad (si aplica)
- [ ] Se probó manualmente el flujo completo (no solo la pantalla nueva)

## Git y Entregas

- [ ] La rama está basada en `main` y actualizada con `origin/main`
- [ ] No hay archivos generados, secretos ni credenciales en el commit
- [ ] El mensaje del commit sigue el formato del proyecto (ej. `HU-XX: descripción`)
- [ ] Se abrió un Pull Request con descripción clara de los cambios
- [ ] Al menos un miembro del equipo revisó y aprobó el PR
- [ ] La rama se mergea a `main` (no se hace squash si hay commits con sentido)

## Ética y Accesibilidad

- [ ] La información mostrada al usuario es clara, veraz y actualizada
- [ ] El contenido usa lenguaje respetuoso e inclusivo
- [ ] La interfaz tiene contraste adecuado y jerarquía visual clara
- [ ] Los mensajes de error son constructivos, no técnicos

## Legal y Seguridad

- [ ] No se exponen credenciales, tokens ni datos sensibles en el código
- [ ] Los enlaces a fuentes externas (descargas, APIs) dirigen solo a fuentes oficiales autorizadas
- [ ] Si la HU maneja datos personales, se cumple con la Ley N.° 29733 (Protección de Datos Personales - Perú)
- [ ] Las contraseñas y tokens se almacenan de forma segura (hash/bcrypt, JWT, never plain text)
