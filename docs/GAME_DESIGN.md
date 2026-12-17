# Diseño de Producto y Juego — "Érase una vez en La Plata"

**Proyecto:** Geo Survival RPG (título tentativo: **"Érase una vez en La Plata"**)

**Estado:** Documento vivo de visión y diseño (solo documentación; no implica implementación de mecánicas)

> **Convención de etiquetas:**
> `[Implementación existente]` · `[Dirección de diseño confirmada]` · `[Mecánica propuesta]` · `[Pregunta de diseño abierta]` · `[Requerimiento técnico futuro]`

---

## 1. Visión de producto y filosofía

- `[Dirección de diseño confirmada]` **Propósito:** no ser "otro juego más de supervivencia zombie", sino un **RPG de supervivencia geolocalizado, híbrido y persistente** que conecta la exploración de una ciudad post-colapso con la vida cotidiana real.
- `[Dirección de diseño confirmada]` **Filosofía central:** *"Sobrevivir también es aprender a vivir."* El juego no busca que el jugador escape de la realidad, sino que se involucre con su entorno real, construya hábitos positivos, explore su ciudad, socialice y sostenga constancia.
- `[Dirección de diseño confirmada]` **Identidad geográfica y cultural:** **La Plata, Argentina** es el escenario inicial. Sus diagonales, plazas, edificios emblemáticos y barrios deben seguir siendo reconocibles, no reemplazados por un mapa genérico.
- `[Implementación existente]` **Base geográfica ya construida:** mapa real de La Plata (OSM + PMTiles propias), capa ficticia separada en PostGIS (`world.locations`), panel admin web (`apps/admin-web`) y primer cliente Android de mapa y GPS en primer plano (`apps/mobile`).

---

## 2. Pilares de jugabilidad

1. `[Dirección de diseño confirmada]` **Mundo ficticio sobre geografía real:** cada plaza, comercio, esquina o edificio histórico real tiene una lectura narrativa y jugable en la ficción, respetando reglas estrictas de seguridad sobre lugares sensibles.
2. `[Dirección de diseño confirmada]` **Dos mundos conectados:** la supervivencia virtual (explorar, recolectar, combatir, construir refugio) avanza en paralelo con la progresión del mundo real (caminar, hábitos, tareas, estudio, comunidad).
3. `[Dirección de diseño confirmada]` **El Avatar como compañero y voz interior:** un personaje persistente que evoluciona junto al jugador y lo acompaña con empatía, sin culpa ni castigo.
4. `[Dirección de diseño confirmada]` **Supervivencia táctica y estacional (inspiración SCUM):** manejo de recursos, equipo, peso, estado de ítems y adaptación al clima del hemisferio sur (invierno y verano hostiles).
5. `[Dirección de diseño confirmada]` **Comunidad orgánica y mundo vivo:** grupos, comercio, refugios compartidos, eventos de Game Master y actividad geográfica agregada sin vigilancia invasiva.

---

## 3. Modelo de progresión en dos mundos

### A. Supervivencia virtual

- `[Mecánica propuesta]` Exploración geográfica por barrios y puntos de interés de La Plata.
- `[Mecánica propuesta]` Combate automático (en segundo plano/caminata) e interactivo (cuando el jugador está detenido).
- `[Mecánica propuesta]` Infectados/zombies con distintos niveles de amenaza concentrados en puntos relevantes.
- `[Mecánica propuesta]` Saqueo (*loot*) y recolección de recursos en ubicaciones públicas habilitadas.
- `[Mecánica propuesta]` Equipamiento, vestimenta, inventario con peso/capacidad y crafteo.
- `[Mecánica propuesta]` Construcción y mantenimiento de refugios/bases individuales y compartidas.
- `[Mecánica propuesta]` Comercio e interacciones cooperativas o competitivas controladas entre jugadores.
- `[Mecánica propuesta]` Eventos dinámicos y condiciones ambientales cambiantes.

### B. Progresión en el mundo real

- `[Dirección de diseño confirmada]` **Principio de diseño:** las actividades reales generan misiones, experiencia y progreso sin castigar interrupciones ni exigir vigilancia invasiva ni exposición de datos privados.
- `[Mecánica propuesta]` **Caminata y actividad física** → XP de exploración y resistencia.
- `[Mecánica propuesta]` **Compras y mandados (ej. verdulería/almacén)** → misiones de abastecimiento.
- `[Mecánica propuesta]` **Ejercicio físico** → progresión de atributos del personaje.
- `[Mecánica propuesta]` **Lectura y estudio** → progresión de conocimiento / recetas / habilidades.
- `[Mecánica propuesta]` **Tareas domésticas** → mantenimiento y orden del refugio.
- `[Mecánica propuesta]` **Participación social y comunitaria** → reputación comunitaria.
- `[Mecánica propuesta]` **Sostenimiento de hábitos y reflexión personal** → bonificaciones de constancia y vínculo con el compañero.

---

## 4. Concepto del Avatar y personalidad del compañero

- `[Dirección de diseño confirmada]` **Naturaleza híbrida:** el avatar combina un personaje independiente con personalidad propia, un representante del jugador en el mundo y un reflejo de sus hábitos, preferencias y objetivos.
- `[Dirección de diseño confirmada]` **Principios de comportamiento:**
  - Fomentar constancia y disciplina reconociendo avances pequeños.
  - Sugerir acciones manejables cuando el jugador se siente trabado.
  - Incentivar la curiosidad y la exploración del entorno.
  - Recordar hitos y logros relevantes; responder con empatía ante pausas o días difíciles.
  - **Prohibido:** culpa, castigo, humillación o presión excesiva. No debe sentirse como un chatbot genérico ni como un sistema de notificaciones frías.
- `[Mecánica propuesta]` **Registro y tono inicial (ejemplos de diálogo):**
  - *Inactividad:* "Te estuve esperando. No pasa nada, podemos volver a empezar."
  - *Objetivo cumplido:* "¿Viste? No hacía falta tener ganas. Solo había que empezar."
  - *Día difícil:* "Hoy no hace falta conquistar el mundo. Con no rendirnos alcanza."
  - *Exploración:* "Buen momento para explorar. Nunca sabemos qué podemos encontrar a la vuelta."
- `[Mecánica propuesta]` **Evolución futura de personalidad y memoria:** al inicio el compañero conoce poco al jugador; con el tiempo adapta su tono, recuerdos de hitos compartidos y sugerencias contextuales según el recorrido real y virtual.
- `[Dirección de diseño confirmada]` **Autonomía del compañero y relación continua:** es un personaje persistente con iniciativa propia, no un ejecutor mecánico de tareas. El jugador puede definir prioridades, pero el compañero distribuye su tiempo y toma pequeñas iniciativas según su personalidad, habilidades, necesidades/estado, recursos disponibles, condiciones del refugio y prioridades definidas.
  - *Actividades posibles:* descansar, recuperarse, comer, beber, reparar, craftear, ordenar suministros, cultivar/huerta, cosechar, revisar equipo y preparar futuras expediciones.
  - *Reencuentro:* al regresar el jugador, el compañero puede explicar las actividades y descubrimientos relevantes ocurridos en su ausencia.
  - *Regla de cuidado:* el compañero **nunca** muere ni pierde de forma permanente su relación con el jugador por inactividad prolongada.
- `[Mecánica propuesta]` **Control por voz manos libres (teléfono en el bolsillo):** con auriculares, el jugador puede hablarle a su compañero para guiar la exploración, las intenciones de movimiento, las decisiones tácticas y las acciones disponibles.
  - *Ejemplos de comandos:* "Movete en silencio", "Evitá ese grupo", "Buscá suministros", "Volvé al refugio", "Prepará tu equipo", "Atacá al enemigo de la izquierda".
  - El compañero interpreta cada pedido según sus capacidades, equipo, especialización, estado actual y reglas del juego, y responde breve y naturalmente manteniendo su personalidad (nunca como un asistente genérico).
- `[Pregunta de diseño abierta]` **Modos de interacción por voz:** definir qué modos conviven (ej. botón en auricular, palabra de activación opcional, comando contextual tras alerta de audio) sin asumir acceso irrestricto al micrófono ni comprometer una tecnología puntual.
- `[Requerimiento técnico futuro]` **Motor contextual/adaptativo de compañero:** memoria de hitos, estado de vínculo, interpretación de intención y reglas de diálogo contextual (no implementar funcionalidad de IA ni reconocimiento/síntesis de voz en esta etapa).

---

## 5. Supervivencia y economía de recursos (dirección inspirada en SCUM)

- `[Dirección de diseño confirmada]` **Referencia:** tomar la profundidad de supervivencia, gestión de recursos e interacción ambiental de SCUM como inspiración, sin copiar su implementación.
- `[Mecánica propuesta]` **Economía mixta de recursos y botín:**
  - *Recursos renovables:* comida común, materiales básicos y suministros recurrentes.
  - *Recursos escasos:* medicina, herramientas especializadas, combustible y componentes.
  - *Botín especial:* equipamiento único, planos, documentos, objetos históricos y recompensas de ubicaciones peligrosas.
  - *Dinámica de zona:* la actividad intensa de jugadores puede agotar temporalmente ubicaciones y desplazar oportunidades hacia otras áreas.
  - *Atributos de ítem:* rareza, estado/durabilidad, peso y capacidad de inventario, vestimenta por capas y equipo.
- `[Mecánica propuesta]` **Necesidades de supervivencia del compañero:** sistema accesible pero significativo compuesto por **hambre**, **sed**, **energía y sueño**, **salud, heridas y enfermedad**, **temperatura corporal y exposición ambiental**, y **estado de ánimo / bienestar emocional**.
  - Interactúan con los recursos del refugio, el clima, el equipo y las rutinas autónomas.
  - **Sin obligación diaria:** el sistema no castiga ausencias reales; el compañero gestiona sus necesidades básicas de forma autónoma siempre que haya recursos y condiciones en el refugio.
- `[Mecánica propuesta]` **Crafteo y almacenamiento:** procesamiento de materiales, estaciones de trabajo y depósitos en refugios individuales o compartidos.
- `[Dirección de diseño confirmada]` **Distribución de amenazas:** el mapa **no** debe llenarse de zombies infinitos al azar; las amenazas se concentran en ubicaciones relevantes (comercios, fábricas, grandes estructuras y zonas de riesgo alto), donde mayor riesgo implica mejores recompensas.
  - *Ejemplo:* "Eliminaste un infectado. Encontraste una chaqueta de cuero en buen estado."
- `[Mecánica propuesta]` **Comercio y grupos:** trueque entre jugadores y escuadras cooperativas (el saqueo/asalto PvP entre refugios queda fuera del alcance inicial).
- `[Implementación existente]` **Restricciones geográficas inamovibles:** escuelas/jardines, hospitales/centros de salud, servicios de emergencia y viviendas son `protected_zone` (no saqueo, no combate); el saqueo exige acceso público.

### Sistema de refugios, ataques y defensa

- `[Dirección de diseño confirmada]` **Modelo híbrido de refugios:**
  - Cada jugador cuenta con un refugio principal individual.
  - Los jugadores pueden participar en bases comunitarias compartidas y establecer puestos de avanzada (*forward outposts*).
  - Se pueden ocupar y mejorar edificios existentes elegibles del mundo virtual o construir desde cero en áreas de construcción designadas.
  - **Límite territorial estricto:** la construcción y ocupación deben respetar lugares protegidos; hospitales, escuelas, residencias privadas, calles, instalaciones de emergencia y demás áreas restringidas nunca pueden ser sitios de construcción ni de saqueo.
- `[Dirección de diseño confirmada]` **Ataques solo por zombies (alcance inicial):** para el alcance inicial del juego, los refugios solo pueden ser atacados por zombies; no se introducen asaltos/raids PvP entre jugadores como funcionalidad inicial.
- `[Mecánica propuesta]` **Escenarios y consecuencias de ataque:** amenazas individuales ocasionales, grupos pequeños o grandes, asedios y eventos especiales. No todo ataque implica destrucción: pueden causar daño, consumir recursos y requerir reparaciones.
- `[Dirección de diseño confirmada]` **Defensa online y offline:**
  - *Offline:* defensas preconfiguradas, barricadas, rutinas autónomas del compañero, consumo de recursos y registro de actividad.
  - *Online:* notificaciones de audio, opción de volver al refugio, coordinar una escuadra y dirigir activamente la defensa.
  - Un jugador desconectado **nunca** pierde todo su progreso por estar offline.

### Niveles de dificultad propuestos y principio de equidad

- `[Dirección de diseño confirmada]` **Principio global de equidad (*fairness*):** **el juego debe respetar la vida real del jugador.** Ninguna dificultad exige conexión constante, castiga inactividad prolongada con pérdidas irreversibles ni destruye la relación con el compañero por ausentarse varios días. La dificultad cambia el desafío, la disponibilidad de recursos, la recuperación y la intensidad de amenazas, no la identidad ni las mecánicas centrales.
- `[Mecánica propuesta]` **Tres niveles de dificultad propuestos:**
  - **Sobreviviente — Fácil:** recursos más abundantes, progresión más lenta de necesidades básicas, asistencia autónoma más fuerte del compañero, ataques zombie menos frecuentes y menos peligrosos, recuperación más sencilla y consecuencias mínimas ante ausencias prolongadas.
  - **Sobreviviente Experimentado — Normal:** disponibilidad moderada de recursos; gestión significativa de hambre, sed, sueño y temperatura; heridas y enfermedades afectan el rendimiento; la autonomía del compañero requiere planificación razonable; mantenimiento del refugio y ataques grupales ocasionales.
  - **Último Sobreviviente — Difícil:** recursos escasos, condiciones ambientales más exigentes, mayor impacto de heridas, enfermedades, agotamiento y temperatura; mantenimiento más demandante; encuentros zombie más peligrosos y consecuencias más fuertes ante errores tácticos o de gestión.
- `[Pregunta de diseño abierta]` **Cambio de dificultad en partida:** definir si un jugador puede cambiar de nivel de dificultad durante una partida ya iniciada (no resuelto; no definir reglas de transición todavía).

### Combate táctico cooperativo y arquetipos

- `[Dirección de diseño confirmada]` **Combate por turnos (en solitario y en grupo):** los encuentros se resuelven por turnos, tanto en solitario (jefe o grupo de enemigos, con dificultad y opciones tácticas acordes a la cantidad de participantes) como en escuadra (*party*).
- `[Dirección de diseño confirmada]` **Autonomía en grupo:** en encuentros cooperativos, cada jugador controla exclusivamente su propio avatar (con sus atributos, equipo, habilidades y acciones); nadie puede controlar el avatar de otro jugador sin permiso explícito o una mecánica separada. Los jugadores coordinan estrategia conversando, comandan a su propio avatar y el servidor resuelve el combate en un sistema compartido por turnos.
- `[Mecánica propuesta]` **Posicionamiento táctico y mecánicas de jefes:** los jefes recompensan la observación, el posicionamiento y la cooperación por encima del daño bruto. Incluyen comportamientos distintivos, patrones de ataque, puntos débiles, daño condicional, flanqueo, distracción/atención del enemigo, interacciones ambientales y habilidades coordinadas (sin definir todavía fórmulas ni valores de balance).
  - *Ejemplo:* un jefe con un saco de gas explosivo en la espalda donde atacar de frente es peligroso; un avatar lo distrae mientras otro lo flanquea para exponer y castigar su punto débil.
- `[Mecánica propuesta]` **Arquetipos de combate y especialización flexible:** sistema sin clases rígidas donde cada personaje puede combinar una especialización **primaria** y una **secundaria** (habilidades desarrolladas por juego/experiencia, rol influido por el equipo y builds híbridas):
  1. **Tanque / Defensor:** absorbe daño, protege aliados, atrae atención enemiga y controla el frente.
  2. **Cuerpo a cuerpo (*Melee*):** combate cercano, daño físico, emboscadas y flanqueo.
  3. **Distancia (*Ranged*):** armas a distancia, ataques de precisión y control de separación.
  4. **Médico / Sanador:** trata heridas, restaura salud y sostiene la supervivencia del grupo.
  5. **Ingeniero:** trampas, explosivos, dispositivos, reparaciones y control del campo de batalla.
  6. **Soporte / Especialista táctico:** potencia aliados, debilita enemigos y crea oportunidades tácticas.
- `[Mecánica propuesta]` **Sinergia y voz táctica:** los comandos de voz consideran la especialización, habilidades, equipo y estado del campo de batalla (ej. Tanque distrayendo mientras Melee flanquea, Ranged apuntando a punto débil expuesto, Médico curando, Ingeniero colocando trampas o Soporte habilitando ventanas). No definir todavía estadísticas finales ni árboles de habilidades.

---

## 6. Exploración geográfica y mundo dinámico

- `[Dirección de diseño confirmada]` **Geografía compartida vs. privacidad:** nunca exponer coordenadas precisas de jugadores a otros jugadores ni guardar historiales invasivos.
- `[Implementación existente]` **Consulta actual de mapa:** `apps/mobile` pide ubicaciones por celdas fijas de la grilla z14 sin enviar la posición del jugador al servidor.
- `[Mecánica propuesta]` **Patrones agregados que preservan privacidad:** a futuro, la actividad agregada y anonimizada de los jugadores podrá influir en rutas de exploración, zonas descubribles, encuentros dinámicos, disponibilidad de recursos, distribución de amenazas y actividad comunitaria, haciendo que el mundo se sienta vivo sin requerir que todos estén conectados a la vez.
- `[Dirección de diseño confirmada]` **Capas de experiencia espacial:**
  - *Geografía persistente compartida:* la ciudad de La Plata y sus ubicaciones autoritativas.
  - *Exploración individual:* recorridos cotidianos y descubrimientos propios.
  - *Expediciones cooperativas:* salidas o metas coordinadas en escuadra.
  - *Eventos compartidos:* objetivos globales o zonales para toda la comunidad.
  - *Actividades privadas/protegidas:* diario personal, hábitos y zonas sensibles.
- `[Dirección de diseño confirmada]` **Construcción y territorio:** no toda ubicación geográfica permite construir refugios; las reglas territoriales son autoritativas del servidor (áreas habilitadas, áreas restringidas, fortificaciones, sistemas defensivos y refugios cooperativos).
- `[Mecánica propuesta]` **Exploración basada en nubes y perspectiva de cámara por capas:**
  - A zoom lejano, el jugador ve una vista aérea amplia parcialmente cubierta por nubes; la cámara puede desplazarse por encima de la capa de nubes dando sensación de altitud y escala.
  - Al acercar el zoom hacia el suelo, las nubes revelan gradualmente calles, edificios y detalles de La Plata.
  - Las nubes no son meramente decorativas: refuerzan el conocimiento incompleto del mundo junto con la niebla de guerra (*fog of war*) de las zonas no exploradas.
- `[Dirección de diseño confirmada]` **Descubrimiento por proximidad y pistas de audio (invariante frente al zoom):**
  - La proximidad física es el método principal para revelar lugares; las pistas de audio sugieren puntos de interés cercanos antes de descubrirlos y mejoran su claridad al acercarse.
  - **El zoom de cámara nunca debe revelar información no descubierta ni saltear las reglas de exploración.**
- `[Requerimiento técnico futuro]` Sistema de agregación anónima por celdas/zonas, capa visual de nubes/niebla de guerra autoritativa y reglas territoriales de construcción (no implementar tracking GPS ni generación dinámica en esta etapa).

---

## 7. Supervivencia estacional — Estaciones hostiles

- `[Dirección de diseño confirmada]` **Calendario del Hemisferio Sur:** al estar ambientado en La Plata, Argentina, las cuatro estaciones siguen el ciclo austral y afectan la jugabilidad, planificación de recursos, exploración y eventos (no solo lo visual).
- `[Mecánica propuesta]` **Invierno hostil:** exposición al frío, mayor demanda de calefacción, necesidad de ropa térmica, aislamiento del refugio, mayor consumo de recursos, tormentas/clima adverso y eventos estacionales de exploración.
- `[Mecánica propuesta]` **Verano hostil:** exposición al calor, deshidratación, escasez de agua, conservación de alimentos, estrés ambiental, sequías e incendios, y eventos de verano.
- `[Mecánica propuesta]` **Otoño y primavera:** características ambientales propias (transición, lluvias, rebrote vegetal, ventanas de recolección y preparación para las estaciones extremas).
- `[Requerimiento técnico futuro]` **Sincronización con calendario real:** posibilidad de alinear las estaciones del juego con el calendario real manteniendo balanceo, duración efectiva y agenda de eventos bajo control del servidor.

---

## 8. Eventos y concepto de Game Master / World Director

- `[Mecánica propuesta]` **Estructura de eventos:** misiones diarias, objetivos semanales, eventos temporales de mundo, eventos estacionales, desafíos comunitarios, incursiones de alto riesgo, descubrimientos especiales y objetivos de construcción cooperativa.
- `[Mecánica propuesta]` **Ejemplos de eventos:**
  - *La Última Despensa:* reunir suministros y contribuir a un refugio compartido.
  - *El Búnker Abandonado:* una ubicación de alto riesgo se habilita temporalmente con botín valioso.
  - *Se Viene el Invierno:* preparar refugios, conseguir ropa térmica y asegurar provisiones antes del frío.
  - *Recuperación Comunitaria:* trabajo conjunto para restaurar y volver segura un área designada.
- `[Requerimiento técnico futuro]` **Game Master / World Director:** servicio autoritativo capaz de orquestar eventos fijos, recurrentes y temporales, ajustar condiciones del mundo e impulsar la progresión narrativa (no implementar en esta etapa).

---

## 9. Comunidad y multijugador

- `[Dirección de diseño confirmada]` **Propósito social:** crear interacciones significativas entre personas reales en la misma ciudad, no simplemente agregar un chat global genérico.
- `[Mecánica propuesta]` Perfiles de jugador, grupos y escuadras, exploración compartida, comercio/trueque, refugios compartidos, objetivos cooperativos, eventos comunitarios, reputación social y competencia controlada (PvP / incursiones reguladas).
- `[Dirección de diseño confirmada]` **Comunicación cooperativa vs. comandos al avatar:** en partidas grupales, los jugadores conversan entre sí para coordinar (ej. *"Rodeémoslo. Su punto débil está en la espalda"*) y luego cada uno da comandos a su propio avatar. El modelo de interacción debe distinguir entre:
  - Conversación jugador-a-jugador.
  - Comandos intencionales dirigidos al propio avatar.
  - Respuestas contextuales breves del compañero.
  Nunca asumir que toda frase hablada es un comando de juego.

---

## 10. Identidad visual y dirección de arte

- `[Dirección de diseño confirmada]` **Combinación visual:** geografía real reconocible de La Plata + personajes, enemigos y objetos en pixel art + arquitectura ambiental detallada + iluminación atmosférica + interfaz orientada a supervivencia + refugios con narrativa ambiental.
- `[Dirección de diseño confirmada]` **Flexibilidad estética:** no forzar todo al mismo tratamiento visual; el mapa, los personajes, los objetos, las estructuras y la UI pueden tener enfoques de renderizado distintos pero compatibles entre sí.
- `[Implementación existente]` **Base visual actual:** `@game/map-style` (paleta única, edificios 3D desde zoom 15, chapa oxidada, hormigón, asfalto, arbolado de vereda, sprites rasterizados desde `pixels.ts`) y HUD móvil pixel art (`TopHud`, `BottomNav`, `MapControls`).
- `[Mecánica propuesta]` **Presencia del compañero:** el avatar pixel art como acompañante reconocible en el mapa y en interfaces dedicadas del dispositivo móvil.

---

## 11. Experiencia móvil

- `[Dirección de diseño confirmada]` **Seguridad vial y uso responsable:** la experiencia **nunca** debe incentivar a mirar el teléfono mientras se camina o se maneja. La exploración normal debe exigir mínima interacción de pantalla; las decisiones importantes de combate nunca deben exigir mirar la pantalla caminando, y la interacción táctica detallada debe quedar disponible cuando el jugador está detenido de forma segura.
- `[Implementación existente]` **Base móvil actual (TASK 02):** GPS solo en primer plano (`expo-location`), sin permisos de segundo plano, con pantalla previa de privacidad y controles de mapa.
- `[Mecánica propuesta]` **Experiencia al caminar y manos libres:** progresión en segundo plano (cuando se diseñe e implemente de forma segura y eficiente en batería), alertas de audio ante encuentros significativos, pistas sonoras de puntos cercanos, comandos de voz breves por auriculares, mensajes cortos del compañero, resolución automática de encuentros menores y descubrimientos contextuales al paso.
- `[Requerimiento técnico futuro]` Servicios de ubicación eficientes en batería (sin asumir GPS continuo ni micrófono irrestricto), cola de eventos locales y canal de audio/voz del compañero (ver estudio previo en TASK 03).

---

## 12. Módulos propuestos y dependencias arquitectónicas

El proyecto ya cuenta con una base modular en `modules/` y `apps/`:

| Módulo / App | Estado | Responsabilidad |
|---|---|---|
| `M01 Identity` (`modules/identity`) | `[Implementación existente]` | Solo tokens de desarrollo (`admin`/`viewer`). Evoluciona a Google OIDC + sesiones. |
| `M03 World & Geospatial` (`modules/world`) | `[Implementación existente]` | Capa ficticia de La Plata, reglas de seguridad de lugares sensibles y auditoría. |
| `M14 Admin Web` (`apps/admin-web`) | `[Implementación existente]` | Mapa de curación y edición de ficción. |
| `M16 Infraestructura` (`packages/kernel`, `infra/`) | `[Implementación existente]` | Compose, PostgreSQL/PostGIS, migraciones, Caddy y PMTiles. |
| `apps/mobile` | `[Implementación existente]` | Cliente Android (mapa, GPS en primer plano, detalle de ubicaciones). |

### Bounded contexts futuros propuestos (no implementar prematuramente)

- `[Requerimiento técnico futuro]` **Identidad y progresión de cuenta (`identity` + `progression`):** Google OIDC, nivel de cuenta, hitos. Depende de `kernel`.
- `[Requerimiento técnico futuro]` **Personaje y compañero (`character` / `companion`):** avatar, stats, vínculo, memoria de hitos y voz interior. Depende de `identity`.
- `[Requerimiento técnico futuro]` **Inventario e ítems (`inventory`):** catálogo de ítems, condición, peso, equipamiento y crafteo. Depende de `character`.
- `[Requerimiento técnico futuro]` **Combate y encuentros (`combat`):** resolución automática e interactiva, amenazas por ubicación. Depende de `world`, `character`, `inventory`.
- `[Requerimiento técnico futuro]` **Supervivencia y condiciones ambientales (`survival`):** hambre, sed, temperatura, salud, fatiga. Depende de `character`, `inventory`, `seasons`.
- `[Requerimiento técnico futuro]` **Sistema estacional (`seasons`):** calendario austral, clima y modificadores de mundo. Depende de `kernel` (eventualmente `world-director`).
- `[Requerimiento técnico futuro]` **Misiones y actividades reales (`missions`):** misiones diarias/semanales y puente con acciones del mundo real. Depende de `character`, `world`, `habits`.
- `[Requerimiento técnico futuro]` **Hábitos y diario personal (`habits`):** registro privado de hábitos, reflexión y metas (datos aislados y privados). Depende de `identity`.
- `[Requerimiento técnico futuro]` **Construcción y territorio (`territory` / `shelter`):** refugios, almacenamiento, fortificaciones, permisos espaciales sobre `world` respetando `protected_zone`. Depende de `world`, `inventory`, `community`.
- `[Requerimiento técnico futuro]` **Multijugador y comunidad (`community`):** escuadras, comercio, reputación, refugios compartidos, PvP regulado. Depende de `identity`, `character`, `inventory`.
- `[Requerimiento técnico futuro]` **Eventos y dirección de mundo (`world-director`):** Game Master, eventos temporales/estacionales/comunitarios. Orquesta sobre `world`, `seasons`, `missions`, `combat`.

> `[Requerimiento técnico futuro]` Cuando aparezca el primer consumidor real de eventos asíncronos entre módulos, se evaluará introducir un bus de eventos interno (ADR 009).

---

## 13. Preguntas de diseño abiertas

- `[Pregunta de diseño abierta]` **Escala de progresión en segundo plano:** ¿cómo se valida la actividad física/caminata de forma justa, privada y resistente a trampas sin exigir GPS continuo invasivo ni drenar la batería?
- `[Pregunta de diseño abierta]` **Validación de hábitos y mundo real:** ¿qué actividades reales son puramente declarativas (basadas en confianza y reflexión con el compañero) y cuáles se apoyan en señales opcionales del dispositivo?
- `[Pregunta de diseño abierta]` **Profundidad de supervivencia vs. fricción diaria:** ¿cuál es el punto justo de complejidad inspirada en SCUM (hambre, temperatura, peso, durabilidad) para que sea gratificante en sesiones móviles cortas sin volverse tedioso?
- `[Pregunta de diseño abierta]` **Reglas de PvP y saqueo de refugios a largo plazo:** en el alcance inicial no hay raids PvP entre refugios; a futuro, si se incorpora competencia territorial, ¿cómo equilibrarla con la protección de jugadores casuales o enfocados en hábitos personales?
- `[Pregunta de diseño abierta]` **Cambio de dificultad durante una partida:** ¿se permitirá cambiar entre *Sobreviviente*, *Sobreviviente Experimentado* y *Último Sobreviviente* en una partida ya iniciada?
- `[Pregunta de diseño abierta]` **Sincronización estacional:** ¿las estaciones duran 3 meses reales exactos o se aceleran/modulan para que los jugadores experimenten ciclos hostiles con mayor frecuencia?
- `[Pregunta de diseño abierta]` **Identidad y memoria del compañero:** ¿qué nivel de personalización inicial tiene el avatar y qué eventos exactos moldean su personalidad a lo largo del tiempo?
- `[Pregunta de diseño abierta]` **Zonas de construcción:** ¿qué tipos de parcelas o espacios urbanos reales habilitan refugios individuales o cooperativos sin chocar con lugares sensibles o privados?
- `[Pregunta de diseño abierta]` **Desambiguación voz-compañero vs. voz-escuadra:** ¿cómo activa o separa el jugador de forma cómoda y sin fricción (sin micrófono abierto constante) cuándo habla con su grupo y cuándo le da una orden a su avatar?
- `[Pregunta de diseño abierta]` **Cadencia de turnos en combate cooperativo manos libres:** ¿qué ventana de tiempo o confirmación por voz/detención segura usa el combate por turnos cuando hay varios jugadores en escuadra?
- `[Pregunta de diseño abierta]` **Relación entre nubes, niebla de guerra y áreas parcialmente conocidas:** ¿qué nivel de silueta urbana (calles principales, relieve o nubes más densas) se muestra en zonas nunca visitadas vs. zonas descubiertas hace tiempo?
- `[Pregunta de diseño abierta]` **Cambio y evolución de especializaciones:** ¿cómo y cuándo puede un personaje reajustar su especialización secundaria o qué peso relativo tiene el equipo frente a las habilidades aprendidas?

---

## 14. Roadmap de implementación

Alineado con [`docs/ROADMAP.md`](ROADMAP.md):

| Fase | Contenido | Estado |
|---|---|---|
| **0** | Fundación: monorepo, Compose, PostGIS, contratos, health, docs | `[Implementación existente]` (TASK 01) |
| **1** | Mundo geográfico: OSM de La Plata, PMTiles, capa ficticia, admin web, cliente mapa móvil | `[Implementación existente]` (TASK 01 + prototipo TASK 02) |
| **2** | Identidad y núcleo de personaje: Google OIDC, perfil, avatar/compañero base | `[Requerimiento técnico futuro]` |
| **3** | Supervivencia e ítems: necesidades, inventario, peso/condición, saqueo público, ciclo día/noche | `[Requerimiento técnico futuro]` |
| **4** | Mundo vivo y hábitos: enemigos por ubicación, combate automático/interactivo, XP, hábitos y misiones reales | `[Requerimiento técnico futuro]` |
| **5** | Comunidad: descubrimientos agregados, escuadrones, trueque, refugios compartidos, interacción social | `[Requerimiento técnico futuro]` |
| **6** | Territorio, estaciones hostiles y competencia: construcción, invierno/verano austral, Game Master, PvP regulado | `[Requerimiento técnico futuro]` |
| **7** | Producción y operación: monitoreo, balanceo, despliegue en VPS con HTTPS | `[Requerimiento técnico futuro]` |
