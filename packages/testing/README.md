# @game/testing

`startTestDatabase(modules)` levanta `postgis/postgis:16-3.5` con Testcontainers, aplica bootstrap y migraciones, y
devuelve una URL de administrador y otra con el rol reducido `game_api`. Necesita Docker.
