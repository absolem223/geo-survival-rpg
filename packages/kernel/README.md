# @game/kernel

- `createPool`, `createDb` — pool `pg` + Kysely (int8 como string).
- `bootstrap` — rol `game_api`, schema `osm` y tabla `osm.features` vacía, tabla de migraciones.
- `runMigrations` — aplica `*.sql` pendientes por módulo, cada archivo en su transacción.
