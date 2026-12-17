# ODD — Overview Design Document

**Proyecto:** Geo Survival RPG — título tentativo **"Érase una vez en La Plata"**

**Idioma de trabajo:** Español rioplatense

**Estado:** Fundación geográfica y prototipo cliente móvil (TASK 01 + TASK 02)

> Este documento resume la visión general de producto, el estado real implementado y la arquitectura objetivo. El diseño completo de producto y mecánicas vive en [`docs/GAME_DESIGN.md`](docs/GAME_DESIGN.md).

---

## Etiquetas de estado usadas en la documentación

Todo ítem de diseño o técnico se clasifica explícitamente en una de cinco categorías:

- `[Implementación existente]` — Ya construido y verificable en el repositorio actual.
- `[Dirección de diseño confirmada]` — Pilar o decisión de producto aprobada para guiar las próximas fases.
- `[Mecánica propuesta]` — Idea de jugabilidad a validar y detallar antes de implementarla.
- `[Pregunta de diseño abierta]` — Definición pendiente que requiere decisión explícita antes de construir.
- `[Requerimiento técnico futuro]` — Capacidad de infraestructura, plataforma o arquitectura necesaria más adelante.

---

## 1. Visión y filosofía

- `[Dirección de diseño confirmada]` **Filosofía central:** *"Sobrevivir también es aprender a vivir."*
- `[Dirección de diseño confirmada]` **RPG de supervivencia geolocalizado híbrido y persistente** ambientado en **La Plata, Argentina** (identidad geográfica y cultural real, no reemplazada por un mapa genérico).
- `[Dirección de diseño confirmada]` **Conexión de dos mundos:** combina supervivencia virtual sobre geografía real con actividades, hábitos y desarrollo personal del mundo real, acompañados por un avatar/compañero persistente.
- `[Dirección de diseño confirmada]` **Principio ético:** estimular y acompañar sin castigar, humillar ni depender de vigilancia invasiva sobre el jugador.
- `[Dirección de diseño confirmada]` **Interacción manos libres y seguridad vial:** la exploración normal busca mínima interacción de pantalla mediante comandos de voz breves por auriculares con el compañero; el combate táctico detallado ocurre estando detenido de forma segura.
- `[Dirección de diseño confirmada]` **Combate táctico cooperativo por turnos:** soporte para encuentros en solitario y en escuadra (cada jugador controla su propio avatar, posicionamiento táctico, puntos débiles de jefes y arquetipos flexibles con especialización primaria/secundaria).
- `[Mecánica propuesta]` **Exploración con perspectiva por capas y nubes:** vista aérea con nubes en zoom lejano que revelan la ciudad al acercarse, reforzando la niebla de guerra sin permitir que el zoom revele ubicaciones no descubiertas por proximidad.
- `[Dirección de diseño confirmada]` **Refugios híbridos y defensa justa:** refugio principal individual, bases comunitarias y puestos de avanzada (ocupando edificios elegibles o construyendo en zonas habilitadas, respetando `protected_zone`); en el alcance inicial solo hay ataques zombie (sin raids PvP) con defensa online/offline y autonomía del compañero.
- `[Dirección de diseño confirmada]` **Equidad con la vida real (*fairness*):** el compañero gestiona sus necesidades básicas autónomamente si hay recursos en el refugio, nunca muere ni pierde su vínculo por inactividad, y ninguno de los tres niveles de dificultad propuestos (*Sobreviviente*, *Sobreviviente Experimentado*, *Último Sobreviviente*) castiga ausencias prolongadas con pérdidas irreversibles.

---

## 2. Qué está implementado hoy (no asumir mecánicas no construidas)

- `[Implementación existente]` **Monolito modular TypeScript (pnpm)** con PostgreSQL 16 + PostGIS 3.5, Fastify (`apps/server`), React + Vite + MapLibre (`apps/admin-web`) y gateway Caddy con PMTiles y fuentes propias (`la-plata.pmtiles`).
- `[Implementación existente]` **M03 World & Geospatial (`modules/world`):** separación entre datos reales (`osm.features`, solo lectura para la API) y capa ficticia editable y auditable (`world.locations`, `world.location_audit`).
- `[Implementación existente]` **Reglas de lugares sensibles (en dominio y CHECK de base):** escuelas/jardines, hospitales/centros de salud, emergencia y viviendas no pueden ser saqueo ni combate; el saqueo exige acceso público; lugares sensibles muestran `"Zona protegida"` en la ficción.
- `[Implementación existente]` **M01 Identity (`modules/identity`):** autenticación **solo de desarrollo** por tokens estáticos (`admin` / `viewer`).
- `[Implementación existente]` **Cliente Android (`apps/mobile`, TASK 02):** Expo SDK 58 / React Native 0.88 / MapLibre RN con estilo pixel art compartido (`@game/map-style`), GPS solo en primer plano (procesado en el teléfono, sin historial ni envío de coordenadas al servidor), consulta por celdas fijas z14 y ficha de ubicaciones.
- `[Implementación existente]` **Fuera del alcance actual (no implementado):** login con Google, personajes, acompañante/IA, inventario, crafteo, combate, zombies, necesidades de supervivencia, bases, clima/estaciones, Game Master, multijugador, chat, misiones, hábitos y GPS en segundo plano.

---

## 3. Arquitectura actual vs. evolución modular

- `[Implementación existente]` **Base actual:** servidor autoritativo Fastify + contratos TypeBox (`packages/contracts`) → OpenAPI + runner de migraciones (`packages/kernel`) + límites entre módulos validados con `dependency-cruiser`.
- `[Dirección de diseño confirmada]` **Servidor autoritativo:** ninguna regla de juego, botín, combate ni permiso territorial se decide en el cliente.
- `[Dirección de diseño confirmada]` **Privacidad por diseño:** nunca exponer coordenadas precisas de jugadores a otros jugadores ni almacenar historiales invasivos.
- `[Requerimiento técnico futuro]` **Bounded contexts futuros propuestos** (ver detalle de dependencias en [`docs/GAME_DESIGN.md`](docs/GAME_DESIGN.md#12-módulos-propuestos-y-dependencias-arquitectónicas)): Identidad y progresión, Personaje y compañero, Inventario e ítems, Combate y encuentros, Supervivencia y condiciones ambientales, Misiones y actividades reales, Hábitos y diario personal, Construcción y territorio, Multijugador y comunidad, Eventos y dirección de mundo (Game Master), Sistema estacional.

---

## 4. Índice de documentación del repositorio

- [`docs/GAME_DESIGN.md`](docs/GAME_DESIGN.md) — Visión de producto, pilares, sistemas de juego, identidad visual, experiencia móvil, módulos futuros, preguntas abiertas y roadmap.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Arquitectura técnica actual del monolito modular.
- [`docs/MODULES.md`](docs/MODULES.md) — Estado de los módulos existentes.
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — Registro de decisiones técnicas (ADR 001–017).
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — Fases de implementación (Fases 0 a 7).
- [`docs/API_CONTRACTS.md`](docs/API_CONTRACTS.md) y [`docs/DATABASE.md`](docs/DATABASE.md) — Contratos HTTP y esquema de base actuales.
