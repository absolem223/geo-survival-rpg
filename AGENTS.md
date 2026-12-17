# AGENTS.md — reglas para agentes y personas que trabajan en este repo

1. Leé `README.md`, `docs/ARCHITECTURE.md`, `docs/MODULES.md` y el README del módulo antes de tocar código.
2. Trabajá dentro de **un** módulo por tarea. No modifiques otro módulo sin que la tarea lo diga.
3. Un módulo solo usa la API pública (`src/index.ts`) de otro. `pnpm lint:boundaries` lo verifica.
4. Cada módulo es dueño de su schema de PostgreSQL. No escribas en tablas ajenas; el rol `game_api` tampoco puede.
5. Los contratos viven en `packages/contracts`. Cambiarlos es una tarea propia: cambio compatible (campo opcional) o
   versión nueva (`v2`). Después corré `pnpm openapi`; el test de contratos falla si el OpenAPI quedó viejo.
6. El servidor es la autoridad. Ninguna regla de juego se decide en el cliente.
7. Las reglas de seguridad (`modules/world/src/domain/*`) no se relajan para simplificar una implementación.
8. Toda funcionalidad nueva trae pruebas. No se integra nada con pruebas en rojo.
9. No agregues dependencias ni infraestructura (Redis, colas, microservicios) sin una decisión en `docs/DECISIONS.md`.
10. Documentá decisiones en `docs/DECISIONS.md` y cambios visibles en `CHANGELOG.md`.
11. No modifiques el GDD ni amplíes el alcance sin aprobación.
12. Estado actual y traspaso de trabajo: `docs/HANDOFF-ANTIGRAVITY.md`.
