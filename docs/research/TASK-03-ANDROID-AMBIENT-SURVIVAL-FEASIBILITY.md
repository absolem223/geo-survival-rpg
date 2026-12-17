# TASK 03 — Estudio de factibilidad: Modo de Supervivencia Ambiental en Android

| Campo | Valor |
| --- | --- |
| Tipo | Investigación y arquitectura. **No implementa nada.** |
| Fecha | 2026-12-17 |
| Base | Rama `task-01-la-plata-world` (TASK 01). TASK 02 (cliente Android: Expo SDK 58, React Native 0.88, MapLibre RN 11.5.2, `expo-location` solo en primer plano) se tuvo en cuenta pero no se tocó. |
| Alcance | Android 13 (API 33) a Android 17 (API 37), Google Play. |
| Fuentes | Documentación oficial de Android Developers y Play Console Help, consultada en diciembre de 2026. Fechas de actualización en la sección 11. |

Clasificación usada en todo el documento:

- **FACTIBLE**: se hace con capacidades normales de Android.
- **FACTIBLE CON RESTRICCIONES**: posible, pero sujeto a permisos, límites del sistema operativo o de Google Play, o límites prácticos.
- **NO RECOMENDADO**: técnicamente posible, pero no sirve para la experiencia buscada (o pone en riesgo la publicación).
- **SIN CONFIRMAR**: requiere pruebas en dispositivos físicos o más investigación.

---

## 1. Resumen ejecutivo

**Pregunta central:** ¿se puede hacer en Android un RPG de supervivencia confiable, cuidadoso con la batería y centrado en
el audio, donde el jugador camina por el mundo real con el teléfono en el bolsillo, escucha a su personaje y al mundo
ficticio, e interviene cuando hace falta?

**Respuesta: sí, con una condición de diseño que no es negociable: el modo ambiental tiene que ser una _sesión de
exploración iniciada por el jugador_, con principio y fin claros, y no un juego "siempre encendido".**

Concretamente:

1. **Lo que funciona bien con la pantalla apagada** (FACTIBLE / FACTIBLE CON RESTRICCIONES): ubicación continua, lógica de
   juego local, audio ambiental, voz del personaje (grabada o TTS), alertas, notificaciones con botones de acción y
   controles del auricular. Todo eso cabe dentro de **un único foreground service** (servicio en primer plano con
   notificación visible) que el jugador inicia tocando "Salir a explorar" con la app abierta. Así el servicio obtiene la
   capacidad *while-in-use* (WIU), que Android exige para la ubicación y, desde Android 17, para reproducir audio en
   segundo plano.
2. **No hace falta el permiso de ubicación en segundo plano (`ACCESS_BACKGROUND_LOCATION`) para la primera versión.** Un
   foreground service de tipo `location` iniciado con la app visible recibe la ubicación con el permiso normal. Esto evita
   el formulario de Play más difícil de aprobar para un juego (ver §7).
3. **El micrófono continuo y la palabra de activación ("wake word") NO SE RECOMIENDAN.** La opción segura es
   **pulsar para hablar** (botón grande en pantalla, acción de la notificación o, con matices, botón del auricular) con un
   vocabulario cerrado de comandos. Los botones y las respuestas por defecto del personaje tienen que alcanzar para jugar
   sin voz.
4. **El combate tiene que poder resolverse solo.** La combinación más robusta es combate automático con ventanas cortas de
   decisión (huir / esconderse / pelear), con una decisión por defecto si el jugador no responde. Nunca exigir mirar la
   pantalla ni correr.
5. **La distancia de escape (50 m / 100 m) se puede medir**, pero con error: el GPS de un teléfono tiene un margen típico
   de ~5 m a cielo abierto y de decenas de metros entre edificios o árboles. Hay que medir **distancia caminada acumulada**
   (GPS + podómetro), con tiempos generosos, nunca velocidad, y ofrecer alternativas sin movimiento.
6. **El mundo "vivo" sin sesión activa** (amenazas que te avisan mientras no estás jugando) choca con Google Play: necesita
   ubicación en segundo plano y Play pide que sea funcionalidad central con beneficio claro (seguridad, salud); además,
   desde abril de 2026 la geovalla ya no es un caso aprobado para foreground services. Para eso se recomiendan
   **notificaciones del servidor sin ubicación** (refugio atacado, mensaje del escuadrón) y los **pasos diarios vía
   Health Connect** (que ya es la idea del proyecto para subir de nivel).
7. **Batería:** una expedición de 30 a 90 minutos es realista. Las cifras exactas dependen del teléfono y hay que medirlas
   (§5); el diseño debe asumir sesiones acotadas, GPS adaptativo (más preciso solo cuando hay un evento cerca) y red por
   lotes.
8. **Arquitectura:** no hace falta ningún servicio nuevo. Se agrega un **runtime nativo del cliente (M15)** y comandos y
   eventos nuevos en módulos ya previstos del monolito (M04 Exploración, M08 Combate, M09 Ambiente, M10 Social, M11 Chat,
   M13 Progresión). El servidor sigue siendo la autoridad: entrega "paquetes de zona" y valida los resultados que el
   teléfono calcula localmente.

**Riesgo principal no técnico:** que la revisión de Google Play acepte un foreground service de ubicación para un juego.
Los casos aprobados citan "seguimiento activo de navegación o recorrido" y "compartir ubicación iniciado por el usuario";
una expedición iniciada por el jugador, con notificación y botón de detener, encaja razonablemente en "seguimiento de
recorrido", pero **no está confirmado** y conviene validarlo temprano con una build de prueba interna (§9).

---

## 2. Evaluación por funcionalidad

### Tabla resumen

| # | Funcionalidad | Clasificación | Nota corta |
| --- | --- | --- | --- |
| A1 | Juego activo con pantalla apagada (durante una expedición) | FACTIBLE CON RESTRICCIONES | Requiere foreground service iniciado con la app visible y notificación permanente |
| A2 | Ubicación en segundo plano durante la expedición | FACTIBLE CON RESTRICCIONES | FGS tipo `location`; sin `ACCESS_BACKGROUND_LOCATION` |
| A3 | Ubicación con la app cerrada y sin sesión ("siempre encendido") | NO RECOMENDADO | Política de ubicación en segundo plano de Play; geovallas ya no son caso de FGS |
| A4 | Procesar eventos de juego sin mirar la pantalla | FACTIBLE | Lógica local en el proceso del servicio |
| A5 | Audio con la app no visible | FACTIBLE CON RESTRICCIONES | Android 17 exige FGS con WIU; Media3 recomendado |
| A6 | Notificaciones de eventos importantes | FACTIBLE CON RESTRICCIONES | `POST_NOTIFICATIONS` desde Android 13; el usuario puede negarlo |
| A7 | Recuperarse si el sistema mata la app | FACTIBLE CON RESTRICCIONES | Estado persistido; no se puede reiniciar la ubicación desde segundo plano sin permiso de fondo |
| A8 | Operación eficiente en batería | FACTIBLE CON RESTRICCIONES | Sesiones acotadas y GPS adaptativo; números requieren medición |
| B1 | Permisos de ubicación foreground/background | FACTIBLE CON RESTRICCIONES | Ver §3 y §7; aviso destacado obligatorio |
| B2 | Precisión y frecuencia de ubicación | FACTIBLE | ~5 m a cielo abierto; peor bajo árboles y entre edificios |
| B3 | Geovallas del sistema (Geofencing API) | NO RECOMENDADO para combate | Latencia típica de hasta 2–3 min, radio mínimo sugerido 100–150 m |
| B4 | Detección de proximidad propia (geovallas locales en el servicio) | FACTIBLE | Comparar la posición con un paquete de zona local |
| B5 | Detección de movimiento (caminando / quieto) | FACTIBLE CON RESTRICCIONES | Activity Recognition o sensor de pasos; permiso `ACTIVITY_RECOGNITION` |
| B6 | Cortes de GPS y pérdida de red | FACTIBLE | Diseño offline-first con cola de eventos |
| B7 | Anti-trampa básico de ubicación | FACTIBLE CON RESTRICCIONES | Detección de ubicación simulada + plausibilidad en servidor + Play Integrity; nunca 100 % |
| C1 | Audio ambiental de fondo | FACTIBLE CON RESTRICCIONES | Mezcla local; convivencia con música vía *audio focus* |
| C2 | Voz del personaje con TTS del sistema | FACTIBLE CON RESTRICCIONES | Calidad y voces en español varían por teléfono |
| C3 | Voz del personaje con líneas pregrabadas | FACTIBLE | Mejor calidad y control; costo de producción |
| C4 | Mezcla dinámica (capas, prioridades, ducking interno) | FACTIBLE | Motor de audio propio sobre Media3/ExoPlayer o SoundPool |
| C5 | Audio espacial (posicionar zombis alrededor) | SIN CONFIRMAR | El Spatializer del sistema no posiciona fuentes individuales; paneo estéreo sí es factible |
| C6 | Auriculares cableados y Bluetooth | FACTIBLE CON RESTRICCIONES | Latencia Bluetooth y degradación al usar el micrófono del auricular |
| C7 | Convivir con música y otras apps | FACTIBLE CON RESTRICCIONES | Ducking transitorio para alertas; pérdida de foco cuando otra app toma el audio |
| D1 | Pulsar para hablar (botón en pantalla) | FACTIBLE | Opción inicial recomendada |
| D2 | Reconocimiento activado por botón del auricular o acción de notificación | SIN CONFIRMAR | Conflicto con la app de música por los botones; arranque de micrófono desde segundo plano |
| D3 | Palabra de activación (wake word) | NO RECOMENDADO | Micrófono permanente, batería, política y privacidad |
| D4 | Escucha continua del micrófono | NO RECOMENDADO | Ídem; `SpeechRecognizer` no está pensado para uso continuo |
| D5 | Reconocimiento en la nube | FACTIBLE CON RESTRICCIONES | Requiere red; envía audio fuera del teléfono |
| D6 | Reconocimiento en el dispositivo | SIN CONFIRMAR | API 31+; disponibilidad del modelo en español varía por teléfono |
| E1 | Medir 50/100 m de escape | FACTIBLE CON RESTRICCIONES | Distancia acumulada con fusión GPS + pasos; margen ±10–30 m |
| E2 | Alternativas sin correr | FACTIBLE | Esconderse, objetos, resolución automática, modo accesible |
| F1 | Combate totalmente automático | FACTIBLE | El más robusto con pantalla apagada |
| F2 | Automático con decisiones ocasionales | FACTIBLE | Recomendado |
| F3 | Ventanas cortas de combate interactivo | FACTIBLE CON RESTRICCIONES | Debe tener respuesta por defecto |
| F4 | Comandos de voz para acciones críticas | SIN CONFIRMAR | Depende de D2/D6 |
| G1 | Mensajes de texto y alertas del escuadrón | FACTIBLE | Por el servidor; entrega diferida si no hay red |
| G2 | Mensajes de voz | FACTIBLE CON RESTRICCIONES | Micrófono a pedido + moderación |
| G3 | Compartir posición / transmisiones temporales | FACTIBLE CON RESTRICCIONES | Consentimiento explícito, temporal y difuminado |
| G4 | Señales de emergencia del juego | FACTIBLE CON RESTRICCIONES | Dejar claro que no es un servicio de emergencias real |
| G5 | Notificaciones push sin sesión activa | FACTIBLE CON RESTRICCIONES | Requiere FCM (decisión de infraestructura nueva) |
| H1 | Pasos diarios → nivel del avatar (Health Connect) | FACTIBLE CON RESTRICCIONES | Declaración de salud en Play; podómetro del teléfono desde Android 14 |

### A. Ejecución en segundo plano

**Las cinco piezas de Android, y cuál sirve:**

| Mecanismo | Qué es | Sirve para este juego |
| --- | --- | --- |
| **App en primer plano** | Hay una Activity visible. Todo está permitido (con los permisos normales). | Mapa, inventario, iniciar la expedición, configurar. No alcanza con la pantalla apagada. |
| **App en segundo plano** | No hay nada visible ni servicio en primer plano. Android 8+ limita la ubicación a "unas pocas veces por hora", no deja iniciar foreground services (Android 12+), y en Android 17 el audio falla en silencio. El proceso puede morir en cualquier momento. | No sirve para jugar. |
| **Foreground service (FGS)** | Servicio con notificación visible y un *tipo* declarado (`location`, `mediaPlayback`, `microphone`, `health`, etc.). Android 14+ exige declarar el tipo y su permiso; Play exige declararlo con un video. | **Es el núcleo del modo ambiental.** Un FGS iniciado con la app visible conserva WIU, así que puede usar ubicación, audio y (si el tipo lo incluye) micrófono con la pantalla apagada. |
| **WorkManager** | Trabajo diferible y garantizado (sincronizar, subir la cola, descargar paquetes de zona). Sujeto a cuotas por *standby bucket*; en Doze no corre; desde Android 16 los trabajos que corren junto a un FGS también consumen cuota. | Sí, pero solo para tareas **no urgentes**: sincronizar después de la expedición, leer Health Connect una vez al día, prefetch de zona por Wi-Fi. Nunca para eventos de juego en tiempo real. |
| **Servicios de ubicación en segundo plano** (`ACCESS_BACKGROUND_LOCATION`, geovallas, actualizaciones por PendingIntent) | Ubicación cuando la app no tiene nada visible. Permiso aparte, se concede desde Ajustes (Android 11+), formulario y video en Play. | **No para la v1.** Solo tendría sentido para un "modo pasivo" que se evalúa como no recomendado (A3). |

**Diseño recomendado del servicio:** un único FGS "Expedición" con tipo `location` (más `microphone` solo si el jugador
activó voz y otorgó el permiso, ver D), iniciado desde un botón en pantalla. La notificación permanente muestra estado
("Expedición activa · 1,2 km · Salud 80 %") y acciones ("Pausar", "Huir", "Terminar"). El servicio vive en el proceso de
la app, mantiene el estado del juego en memoria y lo persiste en disco cada pocos segundos.

- **A1/A4 Juego con pantalla apagada — FACTIBLE CON RESTRICCIONES.** El FGS mantiene el proceso vivo y exento de App
  Standby. Restricción: la notificación es obligatoria y visible; el jugador puede detener el servicio desde el
  administrador de tareas (Android 13+); algunos fabricantes matan procesos de forma agresiva (SIN CONFIRMAR por
  marca: Samsung, Xiaomi, Motorola son comunes en Argentina).
- **A2 Ubicación durante la expedición — FACTIBLE CON RESTRICCIONES.** El tipo `location` exige el permiso de ubicación
  aprobado y servicios de ubicación activos. No puede **iniciarse** desde segundo plano sin `ACCESS_BACKGROUND_LOCATION`,
  por eso el botón de inicio tiene que estar en pantalla.
- **A3 Siempre encendido — NO RECOMENDADO** (ver §7.2).
- **A5 Audio con la app no visible — FACTIBLE CON RESTRICCIONES.** Android 17 bloquea en silencio reproducción, *audio
  focus* y volumen para apps sin Activity visible ni FGS; si la app apunta a API 37, además el FGS debe tener WIU. Un FGS
  iniciado al tocar "Salir a explorar" cumple. Ojo: Play indica que para el tipo `mediaPlayback` "las bandas sonoras
  automáticas no califican", así que **no conviene justificar el servicio por el audio** sino por la expedición
  (ubicación); el audio usa el mismo servicio. Que el audio funcione en un FGS de tipo `location` sin `mediaPlayback` en
  Android 17 se desprende de la documentación (exige "un FGS que no sea `shortService`" con WIU), pero es **SIN
  CONFIRMAR** en dispositivo: es la primera prueba del prototipo (§10, fase 1).
- **A6 Notificaciones — FACTIBLE CON RESTRICCIONES.** `POST_NOTIFICATIONS` es permiso en tiempo de ejecución desde
  Android 13. Si se niega, la notificación del FGS no aparece en el cajón (sí en el administrador de tareas). El juego
  tiene que funcionar por audio aunque el jugador niegue notificaciones.
- **A7 Recuperación — FACTIBLE CON RESTRICCIONES.** Si el sistema mata el proceso, Android no reinicia la app por un
  evento de ubicación (lo advierte la documentación de Expo para SDK 58). Un servicio `START_STICKY` puede volver, pero
  **no puede reiniciar el tipo `location` desde segundo plano** sin permiso de fondo. Estrategia: persistir el estado
  cada pocos segundos; al volver, la expedición queda "en pausa" y una notificación (si se puede) o el próximo arranque
  de la app ofrece continuarla. Los encuentros en curso se resuelven con la regla por defecto (el personaje actúa solo).
  Con Android 15+ no se puede arrancar `mediaPlayback`/`dataSync` desde `BOOT_COMPLETED`; tampoco hace falta.
- **A8 Batería — FACTIBLE CON RESTRICCIONES.** Ver §5.

### B. GPS y geolocalización

- **B1 Permisos — FACTIBLE CON RESTRICCIONES.** Primero ubicación aproximada o precisa "mientras se usa la app". Desde el
  27 de enero de 2027, Play exige justificar `ACCESS_FINE_LOCATION` en un formulario y, para apps que apunten a API 37,
  usar el "botón de ubicación" en pedidos puntuales. Este juego usa ubicación precisa de forma continua durante una
  sesión iniciada por el usuario (caso "seguimiento en vivo"/"navegación"), así que corresponde el formulario de
  ubicación precisa, no el botón. El permiso de fondo no se pide en la v1.
- **B2 Precisión y frecuencia — FACTIBLE.** Un teléfono suele tener ~5 m a cielo abierto (gps.gov); la documentación de
  geovallas habla de 20–50 m con Wi-Fi y peor en interiores. En La Plata, las arboledas de calles y diagonales y los
  edificios del centro empeoran la señal; hay que filtrar puntos con `accuracy` mala. Frecuencia recomendada:
  - Caminando sin amenazas: prioridad *balanced*, intervalo 10–20 s, distancia mínima 10–15 m, con entrega por lotes
    (`setMaxUpdateDelayMillis`).
  - Amenaza cerca o encuentro activo: alta precisión, 1–2 s, sin lotes, solo mientras dure.
  - Quieto (detectado por actividad o pasos): bajar al mínimo o pausar el GPS.
- **B3 Geovallas del sistema — NO RECOMENDADO para la jugabilidad.** Máximo 100 por app, radio sugerido 100–150 m,
  latencia normal de hasta 2–3 minutos (6 si el teléfono estuvo quieto), dependen de la red y exigen permiso de fondo.
  Sirven para "llegaste a tu barrio", no para "un zombi está a 30 m".
- **B4 Proximidad propia — FACTIBLE.** Durante la expedición el teléfono ya tiene la posición: el servicio la compara con un
  **paquete de zona** descargado del servidor (POI, zonas peligrosas, zonas sensibles excluidas, semillas de encuentros) en
  un radio de ~1–2 km. Es una geovalla local, sin latencia del sistema y sin enviar coordenadas.
- **B5 Movimiento — FACTIBLE CON RESTRICCIONES.** Activity Recognition (Google Play services) da transiciones
  `WALKING`/`RUNNING`/`STILL`/`IN_VEHICLE`/`ON_BICYCLE`; la latencia varía por dispositivo. El sensor de pasos
  (`TYPE_STEP_COUNTER`) tiene latencia de hasta 10 s y es de bajo consumo; `TYPE_STEP_DETECTOR` < 2 s y menos preciso.
  Ambos piden `ACTIVITY_RECOGNITION` desde Android 10. Uso: pausar el GPS si está quieto, detectar `IN_VEHICLE` para
  **suspender encuentros** (no se juega manejando ni en colectivo).
- **B6 Cortes de GPS y red — FACTIBLE.** Sin GPS: el personaje "pierde la orientación", el mundo se congela alrededor (sin
  encuentros nuevos) y se avisa por audio. Sin red: todo sigue con el paquete de zona local y los eventos se encolan.
- **B7 Anti-trampa — FACTIBLE CON RESTRICCIONES.** Capas: (1) el cliente marca ubicaciones simuladas (`Location.isMock()`;
  `mocked` en Expo); (2) el servidor revisa plausibilidad (velocidad máxima entre eventos, saltos, coherencia pasos vs.
  distancia, horarios); (3) Play Integrity (integridad de app y dispositivo; cuota por defecto de 10.000 pedidos diarios)
  en momentos clave como el cierre de una expedición. Ninguna capa detecta todo; la economía y el PvP deben tolerar algo
  de trampa y limitar el impacto (topes diarios).

**Sincronización: local vs. periódica vs. por eventos.** Se recomienda **procesamiento local + sincronización por
eventos con lotes**:

| Estrategia | Privacidad | Batería | Autoridad del servidor | Veredicto |
| --- | --- | --- | --- | --- |
| Enviar coordenadas continuamente | Mala | Mala (radio siempre activa) | Total | NO RECOMENDADO |
| Sincronización periódica (cada N min con posición) | Media | Media | Alta | Útil solo para el escuadrón |
| **Procesamiento local + eventos** | Buena: se envían celdas y resultados, no trazas | Buena: lotes | Alta si el servidor valida | **Recomendado** |

El servidor entrega paquetes de zona por celda (p. ej. celdas de ~500 m identificadas por un id; el sistema exacto de
celdas es una decisión pendiente). El teléfono resuelve encuentros con semillas firmadas por el servidor y envía
**eventos** ("entró a la celda X", "encuentro E resuelto: huida, 63 m en 48 s, 70 pasos") con marcas de tiempo. El
servidor reproduce la resolución con la misma semilla y reglas, y aplica la plausibilidad. Las coordenadas precisas solo
salen del teléfono cuando el jugador decide compartirlas (G3) o en muestras muy escasas para anti-trampa, retenidas poco
tiempo (como ya prevé la propuesta de arquitectura para M04).

### C. Entorno de audio

- **C1 Audio ambiental — FACTIBLE CON RESTRICCIONES.** Capas en loop (viento, ciudad abandonada, pájaros de día, grillos de
  noche) que cambian con M09 Ambiente (día/noche, clima ficticio). Volumen bajo y sin pedir foco exclusivo, para poder
  sonar junto a la música del jugador si él lo prefiere.
- **C2 TTS del sistema — FACTIBLE CON RESTRICCIONES.** `TextToSpeech` funciona sin red si el motor tiene la voz instalada;
  la calidad y las voces en español (es-AR / es-US / es-ES) **varían por teléfono y motor** (SIN CONFIRMAR qué voces hay
  en los equipos de prueba). Sirve para lo dinámico: "Hay algo a 40 metros, hacia la plaza." No sirve para dar
  personalidad a un personaje: todos los jugadores con el mismo teléfono oirían la misma voz genérica.
- **C3 Pregrabado — FACTIBLE.** Líneas grabadas (o generadas offline con una voz con licencia adecuada) para los
  "barks" del personaje: "Maldita sea... creo que me escucharon." Unas 150–300 líneas cortas cubren las situaciones
  base; se pueden armar frases combinando fragmentos. Ocupan pocos MB en Opus/OGG. Se recomienda **pregrabado para la
  personalidad + TTS para datos**.
- **C4 Mezcla dinámica — FACTIBLE.** Un motor propio con buses (ambiente, efectos, voz, música) y prioridades: la voz del
  personaje baja el ambiente; una alerta crítica interrumpe un pensamiento; un máximo de efectos simultáneos. Se puede
  hacer con Media3/ExoPlayer (varias instancias o concatenación) y `SoundPool` para efectos cortos. En React Native esto
  conviene como **módulo nativo en Kotlin** dentro del servicio, porque el código JS no debería ser quien sostiene el audio
  con la pantalla apagada (§8).
- **C5 Audio espacial — SIN CONFIRMAR.** El `Spatializer` de Android 13+ espacializa contenido **multicanal** (cuadrafónico
  o 5.1) con `USAGE_MEDIA`/`USAGE_GAME` cuando el teléfono, los auriculares y el usuario lo permiten; no ofrece una API
  para ubicar una fuente puntual. Lo que sí es FACTIBLE en cualquier teléfono: **paneo estéreo, volumen por distancia y
  filtro de "lejanía"** (zombi a la izquierda, acercándose). Como el teléfono va en el bolsillo, la orientación de la
  cabeza no se conoce: el "a tu izquierda" se calcula contra la dirección de marcha (rumbo del GPS), con error. HRTF
  propio sería una dependencia nueva (fuera de alcance).
- **C6 Auriculares — FACTIBLE CON RESTRICCIONES.** Cableados: sin problemas. Bluetooth (A2DP): latencia típica de
  100–300 ms (aceptable para ambiente, no para ritmo); si se usa **el micrófono del auricular Bluetooth**, el teléfono pasa
  al perfil de llamada (HFP/SCO) y el audio baja a mono de baja calidad mientras dure: el pulsar para hablar debe ser corto
  y volver a A2DP. Detectar desconexión de auriculares (`ACTION_AUDIO_BECOMING_NOISY`) y **pausar las voces** para que no
  suenen por el parlante en la calle (SIN CONFIRMAR qué hacer: pausar la expedición o pasar a solo vibración).
- **C7 Música y otras apps — FACTIBLE CON RESTRICCIONES.** Desde Android 12 el foco de audio se hace cumplir, y desde
  Android 15 solo se puede pedir foco si la app está arriba o tiene un FGS. Recomendación:
  - Ambiente: sonar sin foco exclusivo (mezclado), o con `AUDIOFOCUS_GAIN` solo si el jugador elige "modo inmersivo".
  - Voz y alertas: `AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK` (la música baja y vuelve), como las indicaciones de un navegador.
  - Si otra app toma el foco permanente (una llamada, el jugador abre Spotify y pone play en modo inmersivo), el juego
    pasa a "solo alertas críticas" y no pelea por el foco.
  - Las llamadas telefónicas silencian todo; el combate en curso se resuelve automáticamente.

**Arquitectura de audio práctica (recomendada):**

```text
Eventos de juego ──► Director de audio (reglas: prioridad, cooldowns, "no repetir la misma línea")
                         │
         ┌───────────────┼──────────────────┬──────────────────┐
     Bus ambiente     Bus efectos        Bus voz             Bus alertas
   (loops, día/noche) (pasos, gruñidos,   (pregrabado + TTS)  (críticas, siempre
                       paneo por rumbo)                         audibles)
         └───────────────┴──────────┬───────┴──────────────────┘
                              Mezclador nativo (Kotlin, Media3/SoundPool)
                              + gestor de foco de audio + detector de auriculares
```

Los recursos de audio van empaquetados en la app (o descargados por paquete de contenido), nunca en streaming durante la
expedición.

### D. Interacción por voz

| Opción | Batería | Privacidad | Google Play / Android | Confiabilidad con pantalla apagada | Veredicto |
| --- | --- | --- | --- | --- | --- |
| 1. Pulsar para hablar (botón en pantalla) | Muy bajo | Buena: micrófono solo mientras se mantiene | Permiso `RECORD_AUDIO`; Play acepta "comandos de voz iniciados por el usuario" para el FGS `microphone` | Requiere encender la pantalla (o un widget grande en la pantalla de bloqueo) | **FACTIBLE. Inicial recomendado** |
| 2. Botón del auricular / acción de notificación | Muy bajo | Buena | Los botones del auricular van a la *media session* activa: si el jugador escucha música, los recibe la app de música. Arrancar el micrófono desde segundo plano exige WIU | Bueno si no hay música | **SIN CONFIRMAR** (prueba en fase 3) |
| 3. Palabra de activación | Medio a alto (DSP o CPU siempre activos) | Mala: escucha permanente en la calle, voces de terceros | Requiere FGS `microphone` todo el tiempo; indicador de micrófono encendido; alto riesgo de rechazo y de quejas | Variable con ruido urbano | **NO RECOMENDADO** |
| 4. Escucha continua | Alto | Muy mala | Ídem; la documentación de `SpeechRecognizer` lo desaconseja para uso continuo | Baja | **NO RECOMENDADO** |
| 5. Nube | Bajo en el teléfono, usa datos | Envía audio a un tercero; hay que declararlo en *Data safety* | Requiere red (falla justo cuando se pierde señal) | Depende de la red | FACTIBLE CON RESTRICCIONES, solo como alternativa |
| 6. En el dispositivo | Bajo para frases cortas | Buena | `createOnDeviceSpeechRecognizer` (API 31+) y descarga de modelo (API 33+); modelo en español no garantizado | Funciona sin red si el modelo está | **SIN CONFIRMAR** por dispositivo |

**Recomendación inicial:**

1. **Primero botones, después voz.** Toda acción crítica (huir, esconderse, pelear, pausar) está en la notificación y en
   una pantalla de "control grande" de alto contraste. Si no responde nadie, el personaje decide.
2. **Voz = pulsar para hablar** con vocabulario cerrado (7–15 comandos: "atacar", "huir", "esconderme", "inventario",
   "avisar al escuadrón", "transmitir posición", "volver al refugio"), reconocimiento **en el dispositivo cuando esté
   disponible** y caída a la nube solo si el jugador lo acepta. Coincidencia por palabras clave tolerante a variantes
   ("rajemos", "a correr" → huir) en un diccionario local.
3. **Confirmación por audio** antes de acciones irreversibles ("¿Transmito tu posición al escuadrón? Decí sí o tocá el
   botón").
4. El permiso de micrófono se pide **solo** cuando el jugador activa la voz en ajustes, nunca en el primer arranque.

### E. Combate y movimiento físico

**Medición de los 50 m / 100 m de escape — FACTIBLE CON RESTRICCIONES.**

| Señal | Qué mide | Error típico | Costo | Comentario |
| --- | --- | --- | --- | --- |
| Distancia GPS acumulada | Recorrido real | Cada punto ±5 m a cielo abierto, ±20–50 m en zonas malas; "deriva" estando quieto | Alto (requiere alta precisión durante el escape) | Filtrar por `accuracy`; ignorar saltos imposibles |
| Desplazamiento GPS en línea recta | Distancia al punto de inicio | Ídem, sin acumular deriva | Ídem | Premia alejarse, no dar vueltas a la manzana |
| Pasos (`TYPE_STEP_COUNTER`) × largo de paso | Esfuerzo | ±10–20 % por largo de paso; no cuenta silla de ruedas ni bici | Muy bajo | Latencia hasta 10 s; necesita `ACTIVITY_RECOGNITION` |
| Acelerómetro crudo | Movimiento | Requiere algoritmo propio | Medio | No recomendado: el sensor de pasos ya lo hace mejor |
| Activity Recognition | Tipo de actividad | Latencia variable | Bajo | Útil para validar "caminando" y excluir vehículos |

Propuesta: **distancia de escape = combinación** de desplazamiento GPS (cuando la precisión es buena) y pasos × largo
de paso calibrado (cuando el GPS es malo), con verificación cruzada contra la actividad. Los umbrales deben ser de
**distancia caminada en un tiempo generoso** (p. ej. 50 m en 2–3 minutos de día), nunca de velocidad, y con tolerancia de
±20 m. **SIN CONFIRMAR** el error real en La Plata hasta medirlo (fase 1).

**Reglas de seguridad física (no negociables):**

- Ninguna mecánica exige correr, cruzar calles, entrar a lugares, ni mirar la pantalla en movimiento.
- Durante un encuentro el juego **nunca** da instrucciones de dirección real ("doblá a la izquierda", "cruzá"): solo
  "alejate" en términos genéricos; la ruta la elige el jugador.
- Si Activity Recognition detecta `IN_VEHICLE` o `ON_BICYCLE`, o la velocidad supera la de una persona caminando rápido,
  el escape por distancia queda desactivado y el combate se resuelve automáticamente.
- Las zonas sensibles de M03 (escuelas, hospitales, etc.) y las zonas no públicas nunca generan encuentros ni objetivos.
- Encuentros y escapes no se generan cerca de avenidas o cruces marcados como peligrosos en el paquete de zona
  (requiere datos de OSM ya disponibles en `osm.features`; SIN CONFIRMAR la calidad del dato).
- Un aviso al iniciar cada expedición: "Mirá el camino, no el teléfono."

**Alternativas para quien no puede o no quiere moverse — FACTIBLE:** esconderse (quedarse quieto y en silencio; el
personaje usa su sigilo), usar un objeto (bengala, señuelo, comida para distraer), pedir ayuda al escuadrón, dejar que
el personaje pelee o huya solo (resultado por atributos), y un **modo accesible** que reemplaza distancia por tiempo o
por decisiones. Los usuarios de silla de ruedas no generan pasos: el modo accesible debe usar solo GPS/tiempo.

### F. Supervivencia y combate automático

| Enfoque | Factibilidad técnica | Usabilidad con pantalla apagada | Riesgo |
| --- | --- | --- | --- |
| Totalmente automático | FACTIBLE: resolución local determinística | Excelente | El jugador puede sentir que "no juega" |
| **Automático + decisiones ocasionales** | FACTIBLE: alerta de audio + 2–3 opciones en notificación + respuesta por defecto en 10–20 s | Muy buena | Diseñar buenas decisiones por defecto |
| Ventanas cortas interactivas | FACTIBLE CON RESTRICCIONES: necesitan pantalla o botones | Media | Tienta a mirar la pantalla caminando |
| Comandos de voz críticos | SIN CONFIRMAR (depende de D2/D6) | Buena si funciona | Fallos de reconocimiento en la calle |
| Resolución por atributos, equipo y enemigo | FACTIBLE: es la base de todos los anteriores | — | — |

Recomendación: **automático con decisiones ocasionales**, todo resuelto por un motor de reglas determinístico (semilla
del servidor + atributos + equipo + entorno), idéntico en el teléfono y en el servidor (el mismo paquete TypeScript de
reglas, ver §8). Sin respuesta del jugador, el personaje actúa según una "postura" configurada antes de salir (cauteloso,
equilibrado, agresivo).

### G. Multijugador y comunicación del escuadrón

El equipo ficticio (radio de corto alcance, handy, celular reparado, dispositivo avanzado) **no necesita corresponder a
tecnología física**: toda la comunicación pasa por el servidor, y el servidor aplica las reglas del equipo (alcance en
metros entre jugadores, cantidad de mensajes, tipos permitidos). Así no hacen falta Bluetooth, Wi-Fi Direct ni permisos
de red local (que Play empezará a restringir en 2027).

| Capacidad | Técnica | Clasificación |
| --- | --- | --- |
| Texto del escuadrón | Mensajes cortos vía API/WebSocket; frases predefinidas leídas por TTS al receptor | FACTIBLE |
| Mensajes de voz | Grabación por pulsar para hablar, subida como clip corto; moderación y reportes (M11) | FACTIBLE CON RESTRICCIONES |
| Compartir posición | Explícita, temporal (p. ej. 10 min), difuminada por defecto; precisa solo si el jugador lo elige | FACTIBLE CON RESTRICCIONES |
| Transmisión temporal | Igual que la anterior, con alcance definido por el equipo | FACTIBLE CON RESTRICCIONES |
| Señal de emergencia (del juego) | Alerta prioritaria al escuadrón; texto claro de que **no** contacta servicios de emergencia | FACTIBLE CON RESTRICCIONES |
| Alertas grupales | Eventos del servidor → notificación + audio | FACTIBLE |

**Conectividad intermitente:** el teléfono guarda los mensajes salientes en la cola local y el servidor guarda los
entrantes ("buzón"). Durante una expedición el FGS mantiene viva la conexión, pero Doze puede suspender la red con
pantalla apagada (la documentación no aclara si un FGS queda exento; **SIN CONFIRMAR**). Para avisar a jugadores **sin**
expedición activa haría falta Firebase Cloud Messaging: es infraestructura nueva y requiere una decisión en
`docs/DECISIONS.md` antes de usarla.

**Privacidad:** ninguna ubicación se comparte sin acción explícita; las posiciones de otros jugadores se muestran
difuminadas y solo con permiso (ya previsto en M10); historial con retención corta; logs sin coordenadas.

### H. Batería y conectividad

Ver §5.

### Pasos diarios → nivel (concepto del proyecto) — FACTIBLE CON RESTRICCIONES

Es la forma correcta de que el mundo real alimente al personaje **sin** ubicación de fondo:

- **Health Connect** expone `StepsRecord` (permiso `READ_STEPS`). Desde Android 14 (con la extensión de SDK 20+) Health
  Connect cuenta pasos con el propio teléfono, con bajo consumo, cuando alguna app tiene `READ_STEPS` concedido; en
  Android 13 o menos hay que usar la Recording API local o una app de fitness que escriba en Health Connect.
- Leer una vez al día (o al abrir la app) con WorkManager; para leer en segundo plano existe un permiso aparte (SIN
  CONFIRMAR si hace falta: leer al abrir la app evita pedirlo).
- Play exige el formulario de **apps de salud** con justificación por tipo de dato; un juego debe presentar la función
  como "actividad física" con beneficio para el usuario. **SIN CONFIRMAR** que Play lo apruebe para un juego (riesgo
  medio).
- El tope diario (premiar la constancia y no la cantidad) se aplica en el servidor (M13 Progresión), que recibe el total
  diario, nunca el detalle por minuto.

---

## 3. Restricciones técnicas de Android (13, 14, 15, 16, 17)

| Versión | Cambio | Impacto en el modo ambiental |
| --- | --- | --- |
| Android 8 (API 26) | Ubicación en segundo plano limitada a pocas veces por hora; geovallas cada pocos minutos | Obliga a usar FGS para la expedición |
| Android 10 (API 29) | `ACCESS_BACKGROUND_LOCATION` separado; FGS tipo `location`; `ACTIVITY_RECOGNITION` en tiempo de ejecución | Pedir permiso de pasos/actividad aparte |
| Android 11 (API 30) | Permiso de fondo solo desde Ajustes; tipos `microphone`/`camera` WIU | Explicar antes de pedir; voz como opción |
| Android 12 (API 31) | No se pueden iniciar FGS desde segundo plano (con excepciones); foco de audio se hace cumplir | El inicio de la expedición debe ser con la app visible |
| **Android 13 (API 33)** | `POST_NOTIFICATIONS` en tiempo de ejecución; administrador de tareas permite detener FGS | El juego debe funcionar sin notificaciones y aceptar que lo detengan |
| **Android 14 (API 34)** | Tipo de FGS obligatorio + permiso por tipo (`FOREGROUND_SERVICE_LOCATION`, `..._MICROPHONE`, etc.); declaración en Play con video | Declarar `location` (y `microphone` si hay voz) |
| **Android 15 (API 35)** | Límites de tiempo para `dataSync`/`mediaProcessing`; no iniciar ciertos FGS desde `BOOT_COMPLETED`; foco de audio solo si la app está arriba o con FGS | No usar `dataSync` para la expedición; nada de autoarranque al encender |
| **Android 16 (API 36)** | Cuotas de JobScheduler/WorkManager según bucket, y los trabajos que corren junto a un FGS también consumen cuota; permisos de salud granulares | No mover lógica de juego a WorkManager; sync en lotes chicos |
| **Android 17 (API 37)** | **Endurecimiento del audio en segundo plano**: reproducción, foco y volumen fallan en silencio sin Activity visible o FGS (todas las apps); con target 37, el FGS debe tener WIU. Límites de memoria por app según RAM del equipo. Botón de ubicación para pedidos puntuales (política Play desde 27/01/2027) | El FGS de la expedición sostiene el audio; cuidar memoria del proceso (mapa + audio + RN) |

Otras restricciones transversales:

- **Doze / App Standby:** con pantalla apagada y teléfono quieto, Doze suspende red, wakelocks, alarmas comunes y trabajos.
  Un FGS en uso saca a la app de App Standby; el efecto exacto de Doze sobre la red de un FGS hay que **probarlo**.
- **Excepción de optimización de batería:** Play prohíbe pedir `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` salvo casos
  aceptables (seguridad, automatización, acompañante de periférico). **Un juego no califica: no pedirla.**
- **Fabricantes:** capas como las de Samsung o Xiaomi agregan sus propios cierres de procesos. SIN CONFIRMAR por equipo.
- **Expo:** los FGS y la ubicación de fondo **no funcionan en Expo Go**, solo en una *development build* (TASK 02 ya usa
  build propia). `expo-location` permite `startLocationUpdatesAsync` con `foregroundService`, pero se combina con el plugin
  `isAndroidBackgroundLocationEnabled` (que agrega `ACCESS_BACKGROUND_LOCATION`); habría que verificar si se puede usar el
  FGS **sin** pedir el permiso de fondo, o escribir el servicio como módulo nativo propio (ver §8). SIN CONFIRMAR.

---

## 4. Enfoque de implementación recomendado

1. **Modelo de sesión "Expedición".** El jugador la inicia con la app abierta, elige postura del personaje y duración
   máxima (p. ej. 30/60/90 min). Termina por botón, por tiempo, por batería baja (< 15 %), por inactividad larga o si
   detecta vehículo de forma sostenida.
2. **Un solo FGS nativo (Kotlin)** con tipo `location` (+ `microphone` opcional), notificación con acciones, motor de
   reglas local, director de audio, gestor de ubicación adaptativa, cola de eventos persistente.
3. **React Native para la UI** (mapa, inventario, configuración, pantalla de control grande). La UI se conecta al
   servicio cuando está visible; con pantalla apagada, la lógica no depende del hilo de JavaScript.
4. **Paquetes de zona** descargados antes de salir (y por lotes durante la expedición): contenido de la celda actual y
   vecinas, semillas de encuentros firmadas, zonas excluidas.
5. **Eventos en lotes** al servidor: cada 2–5 minutos o al ocurrir algo importante, y siempre al terminar.
6. **Audio:** pregrabado + TTS, mezclador nativo, ducking transitorio para voces, sin pelear por el foco.
7. **Interacción:** notificación con acciones + pantalla de control grande; voz por pulsar para hablar como función
   opcional posterior.
8. **Progresión diaria por pasos** vía Health Connect, separada de la expedición.
9. **Nada de** ubicación de fondo, wake word, escucha continua, geovallas del sistema para combate, ni exención de batería.

---

## 5. Análisis de batería y conectividad

**Por qué no hay números exactos:** el consumo depende del chip GNSS, de la señal (bajo árboles o entre edificios el chip
trabaja más), del brillo (aquí la pantalla está apagada, que es lo que más ayuda), del volumen y del tipo de auricular,
de la red móvil (4G con mala señal consume mucho más), de la temperatura y de la capa del fabricante. La documentación
oficial no publica porcentajes por hora. Las cifras de abajo son **rangos de orden de magnitud para planificar**, no
mediciones; hay que medir en los teléfonos de prueba con `adb shell dumpsys batterystats` / Battery Historian o el
Power Profiler de Android Studio.

| Perfil (pantalla apagada) | Consumo relativo | Rango orientativo a medir | Qué lo domina |
| --- | --- | --- | --- |
| GPS solo (balanced, 10–20 s, lotes) | Bajo-medio | ~3–6 %/h | Chip GNSS en ciclos |
| GPS + audio (auricular cableado) | Medio | ~4–8 %/h | GNSS + decodificación y DAC |
| GPS + eventos en segundo plano (motor de reglas) | Medio | +0–1 %/h sobre el anterior | CPU despierta brevemente; casi nada si está bien hecho |
| GPS + audio + voz (pulsar para hablar) | Medio | +poco (solo mientras se habla) | Micrófono y reconocedor solo segundos |
| GPS + audio + Bluetooth | Medio-alto | +1–2 %/h | Radio Bluetooth |
| GPS alta precisión 1 s todo el tiempo | Alto | ~8–15 %/h | GNSS continuo — **evitar** salvo en encuentros |
| GPS + sincronización frecuente (cada pocos segundos) | Alto | +3–6 %/h | Radio celular que nunca duerme ("cola" de la radio) |
| Wake word / escucha continua | Alto | Muy variable | Micrófono + CPU/DSP siempre activos — **no recomendado** |

**Objetivo de diseño propuesto** (a validar): una expedición de 60 minutos con GPS + audio no debería gastar más del
**8–10 %** de batería en un teléfono de gama media.

**Estrategias de bajo consumo:**

- GPS adaptativo: *balanced* con lotes al caminar; alta precisión solo con amenaza cercana; mínimo o pausa estando
  quieto (detectado por pasos o actividad).
- Lotes de red: un envío cada 2–5 minutos agrupando eventos, en lugar de muchos envíos chicos (la radio celular queda
  encendida varios segundos después de cada envío).
- Procesamiento local con el paquete de zona; prefetch de paquetes por Wi-Fi antes de salir.
- Audio comprimido (Opus/OGG), loops cortos, sin streaming.
- Modo ahorro del juego: a < 20 % de batería baja la frecuencia de GPS y desactiva el ambiente (solo alertas); a < 15 %
  termina la expedición con una despedida del personaje.
- Respetar el modo ahorro de batería del sistema (`PowerManager.isPowerSaveMode`).

**Offline y resincronización:**

- La cola de eventos es persistente (SQLite en el teléfono), con id único por evento para que reenviar no duplique
  (idempotencia en el servidor).
- Al volver la red: WorkManager con restricción de red envía la cola en orden; el servidor valida y responde el estado
  autoritativo; si el servidor rechaza un resultado (p. ej. por plausibilidad), el teléfono lo corrige y el personaje lo
  "recuerda" de otra forma (un mensaje en el diario, no un castigo silencioso).
- Paquetes de zona con versión y vencimiento: sin red se puede seguir hasta un límite (p. ej. 2 h), después el mundo
  queda "en calma" (sin nuevos encuentros con recompensa).

---

## 6. Privacidad y seguridad

- **Ubicación:** procesada en el teléfono; al servidor van celdas y resultados. Coordenadas precisas solo al compartir
  posición por decisión del jugador, temporal. Retención corta de cualquier muestra de anti-trampa. Logs sin coordenadas
  (ya es un principio de la propuesta de arquitectura).
- **Micrófono:** apagado por defecto; solo mientras se mantiene el botón; indicador visible del sistema; audio procesado
  en el dispositivo cuando se pueda; si se usa la nube, consentimiento explícito y declaración en *Data safety*. Nunca
  grabar ni subir audio del ambiente.
- **Mensajes de voz** del escuadrón: son contenido de usuario; necesitan reporte, bloqueo y moderación (M11), y límites de
  duración.
- **Salud (pasos):** solo el total diario; nunca usarlo para publicidad ni compartirlo; política de privacidad igual a la
  que muestra Health Connect.
- **Seguridad física:** reglas de §2.E; exclusión de zonas sensibles; nada de objetivos en propiedad privada; aviso de
  "no es un servicio de emergencias" en las señales de emergencia del juego.
- **Menores:** si el público incluye menores, compartir posición y mensajes de voz deberían estar desactivados por
  defecto (decisión pendiente; ver §9).
- **Anti-trampa vs. privacidad:** Play Integrity no envía ubicación; usarlo en hitos (fin de expedición, canje de
  recompensas), no en cada evento.

---

## 7. Consideraciones de políticas de Google Play

### 7.1 Lo que se puede publicar con trabajo de documentación

| Elemento | Requisito de Play | Riesgo para este juego |
| --- | --- | --- |
| FGS tipo `location` | Declaración en App content con descripción, impacto si se interrumpe, **video** y caso de uso. Casos aprobados citados: compartir ubicación iniciado por el usuario, navegación activa o seguimiento de recorrido | **Medio**: una expedición iniciada por el jugador, con notificación y botón de detener, se parece a "seguimiento de recorrido"; no hay ejemplos de juegos |
| `ACCESS_FINE_LOCATION` | Desde el 27/01/2027, formulario de ubicación precisa (función, por qué no alcanza la aproximada ni el botón) | Bajo-medio: la jugabilidad depende de distancias cortas |
| FGS tipo `microphone` | Caso aprobado: "grabar audio o recibir comandos de voz iniciados por el usuario" | Medio: solo si la voz es opcional y por pulsar para hablar |
| FGS tipo `mediaPlayback` | Reproducción iniciada por el usuario; "las bandas sonoras automáticas no califican" | **Alto si se usa para el ambiente**: no declararlo con ese fin |
| FGS tipo `health` | Sincronizar datos de salud en apps de fitness (contar pasos, registrar entrenamiento) | Alternativa a evaluar si Play rechaza `location`; SIN CONFIRMAR |
| Health Connect (`READ_STEPS`) | Formulario de apps de salud, justificación por tipo de dato, política de privacidad | Medio |
| Datos de usuario | Aviso destacado + consentimiento antes de recolectar datos sensibles fuera de lo esperado; *Data safety* completo | Bajo si se hace bien |

### 7.2 Técnicamente posible pero restringido por Play (evitar)

- **Ubicación en segundo plano para un juego "siempre encendido".** Play solo la acepta si es funcionalidad central con
  beneficio significativo (seguridad física, salud/fitness), con aviso destacado, formulario de **una sola** función y
  video de 30 s; los revisores preguntan si la misma experiencia podría darse en primer plano. Un juego tiene alta
  probabilidad de rechazo, y la aprobación vale para toda la app.
- **Geovallas como justificación de un FGS:** eliminadas como caso aprobado en el anuncio de políticas del 15/04/2026
  (hay que usar la Geofencing API, que a su vez exige permiso de fondo).
- **Pedir excepción de optimización de batería:** no es un caso aceptable para un juego.
- **Micrófono permanente / wake word:** el FGS `microphone` exige uso iniciado por el usuario; recolectar audio en
  segundo plano requiere aviso destacado y es fuera de lo esperable.
- **`specialUse`** para esquivar los tipos anteriores: revisado caso por caso; no usarlo como atajo.
- **Red local / Bluetooth entre jugadores** para "radios": Play empezará a pedir declaración para red local (API 37+,
  agosto de 2027). Todo pasa por el servidor.

---

## 8. Recomendaciones de arquitectura

Se mantiene el monolito modular aprobado (Fastify + PostGIS + Caddy). **No se agregan servicios, colas ni Redis.** Los
cambios futuros son: un runtime nativo en el cliente (M15) y comandos/eventos nuevos en módulos ya previstos en la
propuesta de arquitectura.

### 8.1 Cliente Android (M15)

```text
┌──────────────────────────── App Android ────────────────────────────┐
│  React Native (UI): mapa MapLibre, inventario, ajustes, control grande│
│        ▲ puente (eventos/estado, solo con la UI visible)             │
│        ▼                                                             │
│  Módulo nativo "Expedition Runtime" (Kotlin, dentro de la app)       │
│   ├─ ExpeditionService (FGS: location [+ microphone])                │
│   │    ├─ LocationManager adaptativo (Fused Location Provider)       │
│   │    ├─ MotionMonitor (pasos + Activity Recognition)               │
│   │    ├─ Event Detector (proximidad vs. paquete de zona)            │
│   │    ├─ Rules Engine (encuentros, combate, supervivencia)          │
│   │    ├─ Audio Director + Mixer (Media3/SoundPool, TTS)             │
│   │    ├─ Voice Commands (pulsar para hablar; opcional, fase 3)      │
│   │    └─ Notifications (estado + acciones)                          │
│   ├─ Local Game State (SQLite: estado, paquetes de zona, cola)       │
│   └─ Sync Worker (WorkManager: cola → servidor, prefetch de zona)    │
│  Health Connect reader (diario)                                      │
└──────────────────────────────────────────────────────────────────────┘
```

**Decisión pendiente (D-03-1): dónde vive el motor de reglas en el teléfono.** El servidor es TypeScript y las reglas
deben coincidir en ambos lados.

| Opción | Pro | Contra |
| --- | --- | --- |
| A. Reglas en TS compartido, ejecutadas en un runtime JS headless dentro del servicio | Una sola implementación de reglas (paquete compartido con el servidor) | Mantener vivo un motor JS en segundo plano en RN es delicado (memoria, arranque); SIN CONFIRMAR con RN 0.88 |
| B. Reglas reimplementadas en Kotlin | Robusto con pantalla apagada, poco consumo | Dos implementaciones; hay que testear equivalencia con vectores de prueba compartidos |
| C. Reglas en Kotlin "tontas" (solo detectar y reproducir); resolución en el servidor | Servidor autoritativo puro | Sin red no hay combate; peor experiencia |

Recomendación preliminar: **B con vectores de prueba compartidos** (JSON de casos generados desde el paquete TS del
servidor, que el test de Kotlin debe reproducir). Requiere confirmación tras el prototipo.

**Tensión con AGENTS.md regla 6** ("Ninguna regla de juego se decide en el cliente"): con pantalla apagada y red
intermitente, el teléfono tiene que mostrar y hacer sonar un resultado antes de que el servidor responda. La propuesta
para no romper la regla es que el resultado local sea **provisional**: el teléfono solo *predice* con las reglas y la
semilla que definió el servidor; las recompensas, el daño persistente, el inventario y la XP se aplican recién cuando el
servidor valida el lote, y si el servidor discrepa, gana el servidor. Aun así es una interpretación nueva de la regla y
necesita un ADR propio en la fase 0.

### 8.2 Servidor (monolito)

| Necesidad | Módulo (propuesta de arquitectura) | Qué agregar (futuro, con contratos primero) |
| --- | --- | --- |
| Paquetes de zona | M03 Mundo + M04 Exploración | `GET /zones/{cellId}/pack` (POI, zonas sensibles/peligrosas, semillas firmadas, versión) |
| Ciclo de vida de la expedición | M04 Exploración | `startExpedition`, `submitExpeditionEvents` (lote idempotente), `endExpedition` |
| Validación de encuentros | M08 Combate | Reproducir la resolución con la semilla; `combat.ended` |
| Día/noche y clima ficticio | M09 Ambiente | Ya previsto `getConditionsAt(point, t)`; incluido en el paquete de zona |
| Escuadrón y posición compartida | M10 Social | Permisos de visibilidad temporal, alcance por equipo |
| Mensajes y voz | M11 Chat | Buzón de mensajes, clips de voz, reportes |
| Pasos diarios y rachas | M13 Progresión | `logActivity` con total diario y tope |
| Anti-trampa | M01 Identidad + M04 | Verificación de Play Integrity en hitos; reglas de plausibilidad |
| Notificaciones push sin sesión | — | Requiere decisión (FCM); no se agrega ahora |

Persistencia: tablas nuevas en los schemas de cada módulo (p. ej. `exploration.expeditions`,
`exploration.expedition_events` con retención corta), siguiendo AGENTS.md (cada módulo es dueño de su schema). El bus de
eventos interno (ADR 009, "sin bus de eventos todavía") podría hacer falta cuando M08 y M13 reaccionen a eventos de M04;
se decide en ese momento, sin infraestructura externa.

### 8.3 Lo que no cambia

TASK 01 (mundo, PMTiles, capa ficticia, admin) y TASK 02 (mapa y GPS en primer plano) quedan como están. El modo ambiental
se monta encima: TASK 02 ya da la ubicación en primer plano y el mapa; el runtime nativo se suma en una tarea futura.

---

## 9. Riesgos y preguntas abiertas

| # | Riesgo / pregunta | Impacto | Cómo resolverlo |
| --- | --- | --- | --- |
| R1 | Play rechaza el FGS `location` para un juego | Alto | Build de prueba interna temprana con el formulario y video; plan B: tipo `health` (expedición como caminata registrada) o expedición solo con pantalla encendida |
| R2 | Audio en un FGS `location` sin `mediaPlayback` bajo Android 17 | Alto | Prueba en fase 1 con `adb shell cmd audio set-enable-hardening throw` |
| R3 | Fabricantes que matan el servicio | Medio | Pruebas en Samsung, Motorola, Xiaomi de gama media; recuperación por estado persistido |
| R4 | Precisión real del GPS en La Plata (arboledas, centro) | Medio | Recorridos de medición en fase 1 |
| R5 | Reconocimiento de voz en español sin red y desde segundo plano | Medio | Fase 3; si falla, la voz queda como función solo con pantalla encendida |
| R6 | Botones del auricular en conflicto con la app de música | Medio | Prueba en fase 3; no depender de ellos |
| R7 | Doze y red con FGS activo | Medio | Prueba en fase 1; la cola offline lo cubre igual |
| R8 | Expo `expo-location` exige permiso de fondo para su FGS | Medio | Revisar en fase 1; alternativa: servicio nativo propio |
| R9 | Memoria (Android 17) con mapa + RN + audio | Medio | Medir; la UI se libera con la pantalla apagada |
| R10 | Health Connect aprobado para un juego | Medio | Formulario temprano; alternativa: Recording API o sin pasos |
| R11 | Seguridad física / responsabilidad legal | Alto | Reglas de §2.E, avisos, revisión legal antes del lanzamiento |
| R12 | Predicción local de encuentros vs. "el servidor es la autoridad" (AGENTS.md regla 6) | Medio | ADR en fase 0: resultados locales provisionales, el servidor confirma (§8.1) |

Preguntas para el diseño (ODD):

1. ¿Duración típica y máxima de una expedición?
2. ¿El jugador puede escuchar su música durante la expedición (ambiente mezclado) o el juego es "inmersivo"?
3. ¿Edad mínima del público? (afecta voz, chat y posición compartida)
4. ¿Qué pasa con el personaje si el jugador no responde nunca? (postura por defecto)
5. ¿Hay consecuencias del mundo cuando no hay expedición (refugio atacado), o el mundo "espera"?
6. Sistema de celdas para paquetes de zona (tamaño, identificador).
7. ¿Voz del personaje: una sola voz, varias a elegir, o personalizada?

---

## 10. Fases de implementación propuestas

Cada fase es una tarea aparte que necesita aprobación explícita. Ninguna está iniciada.

| Fase | Objetivo | Entregable | Criterio de salida |
| --- | --- | --- | --- |
| **0. Decisiones** | Responder §9 y la decisión D-03-1 | ADRs en `docs/DECISIONS.md` | Aprobado por el responsable |
| **1. Prototipo técnico de expedición** | Probar en 2–3 teléfonos reales: FGS `location`, pantalla apagada 60 min, audio con endurecimiento de Android 17, GPS adaptativo, medición de 50 m, batería | App de prueba interna (sin jugabilidad), informe con mediciones | Audio y ubicación estables 60 min; consumo dentro del objetivo; errores de distancia medidos |
| **2. Bucle ambiental mínimo** | Paquete de zona, detector de proximidad, director de audio con líneas pregrabadas + TTS, notificación con acciones, cola offline, endpoints de expedición | Primer juego jugable con pantalla apagada (encuentros automáticos con decisión por notificación) | Prueba de campo en La Plata; revisión de Play en pista interna |
| **3. Interacción** | Pulsar para hablar con vocabulario cerrado; pruebas de auricular | Comandos de voz opcionales | Tasa de reconocimiento aceptable en la calle; sin micrófono fuera del botón |
| **4. Progresión física** | Health Connect (pasos diarios con tope), postura del personaje | Nivel por constancia | Formulario de salud aprobado |
| **5. Escuadrón** | Mensajes, alertas, posición temporal, equipo de comunicación | Funciones sociales con permisos | Moderación y privacidad revisadas |
| **6. Pulido y publicación** | Accesibilidad, modo accesible, ahorro de batería, formularios de Play | Versión candidata | Formularios aprobados |

---

## 11. Referencias oficiales

Consultadas en diciembre de 2026. "Act." = fecha de última actualización que muestra la página; "s/f" = la página no
muestra fecha.

**Android Developers**

- Foreground service types — <https://developer.android.com/develop/background-work/services/fgs/service-types> (act. 2026-12-10)
- Changes to foreground services (Android 9–16) — <https://developer.android.com/develop/background-work/services/fgs/changes> (act. 2026-12-04)
- FGS types required (Android 14) — <https://developer.android.com/about/versions/14/changes/fgs-types-required>
- Behavior changes: all apps (Android 16) — <https://developer.android.com/about/versions/16/behavior-changes-all> (act. 2026-12-04)
- Behavior changes: all apps (Android 17) — <https://developer.android.com/about/versions/17/behavior-changes-all> (act. 2026-12-09)
- Behavior changes: apps targeting Android 17 — <https://developer.android.com/about/versions/17/behavior-changes-17> (act. 2026-12-09)
- Background audio hardening (Android 17) — <https://developer.android.com/about/versions/17/changes/bg-audio> (act. 2026-12-04)
- Manage audio focus — <https://developer.android.com/media/optimize/audio-focus> (act. 2026-12-04)
- Spatial audio — <https://developer.android.com/media/grow/spatial-audio> (act. 2026-12-16)
- Create and monitor geofences — <https://developer.android.com/develop/sensors-and-location/location/geofencing> (act. 2026-12-04)
- Background location and battery life — <https://developer.android.com/develop/sensors-and-location/location/battery> (act. 2026-11-02)
- Access location in the background — <https://developer.android.com/training/location/background>
- Activity Recognition transitions — <https://developer.android.com/develop/sensors-and-location/location/transitions> (act. 2026-12-01)
- Motion sensors (step counter/detector) — <https://developer.android.com/develop/sensors-and-location/sensors/sensors_motion> (act. 2026-12-10)
- Doze and App Standby — <https://developer.android.com/training/monitoring-device-state/doze-standby> (act. 2026-10-22)
- Notification runtime permission — <https://developer.android.com/develop/ui/views/notifications/notification-permission> (act. 2026-12-08)
- SpeechRecognizer (referencia) — <https://developer.android.com/reference/android/speech/SpeechRecognizer>
- Health Connect: track steps — <https://developer.android.com/health-and-fitness/health-connect/features/steps> (act. 2026-10-21)
- Health Connect: publish your health app — <https://developer.android.com/health-and-fitness/health-connect/publish> (act. 2026-03-10)
- Play Integrity API overview — <https://developer.android.com/google/play/integrity/overview> (act. 2026-04-20)

**Google Play (Play Console Help)**

- Understanding foreground service and full-screen intent requirements — <https://support.google.com/googleplay/android-developer/answer/13392821> (s/f)
- Background location access requirements — <https://support.google.com/googleplay/android-developer/answer/9799150> (s/f)
- Minimum scope: foreground location access and the location button — <https://support.google.com/googleplay/android-developer/answer/17033915> (s/f; anunciada 2026-04-15, cumplimiento obligatorio 2027-01-27)
- Policy announcement: April 15, 2026 — <https://support.google.com/googleplay/android-developer/answer/16926792> (2026-04-15; geovallas eliminadas como caso de FGS)
- Preview: permissions and APIs that access sensitive information — <https://support.google.com/googleplay/android-developer/answer/16909972> (s/f; fechas de vigencia 2027-01-27 a 2027-08-25)
- User Data policy — <https://support.google.com/googleplay/android-developer/answer/10144311> (s/f)
- Health Connect policy FAQ — <https://support.google.com/googleplay/android-developer/answer/12991134> (s/f)

**Otras**

- Expo SDK 58 — Location — <https://docs.expo.dev/versions/v58.0.0/sdk/location/>
- Expo SDK 58 — TaskManager — <https://docs.expo.dev/versions/v58.0.0/sdk/task-manager/>
- GPS.gov — GPS accuracy — <https://archive.gps.gov/systems/gps/performance/accuracy/>

---

## 12. Informe técnico final (resumen)

- **Realista en Android:** una expedición iniciada por el jugador, con pantalla apagada, ubicación, audio ambiental, voz
  del personaje, alertas, notificaciones con acciones y combate automático con decisiones, durante 30–90 minutos.
- **Restringido:** ubicación sin sesión (permiso de fondo), audio en segundo plano (Android 17 exige FGS con WIU),
  micrófono (solo iniciado por el usuario), notificaciones (el usuario puede negarlas), Health Connect (formulario).
- **Requiere permisos especiales:** `ACCESS_FINE_LOCATION`, `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_LOCATION`,
  `POST_NOTIFICATIONS`, `ACTIVITY_RECOGNITION`; opcionales `RECORD_AUDIO` + `FOREGROUND_SERVICE_MICROPHONE` y
  `health.READ_STEPS`. **No** se usa `ACCESS_BACKGROUND_LOCATION`.
- **Evitar:** wake word, escucha continua, geovallas del sistema para combate, `mediaPlayback` para el ambiente,
  exención de batería, sincronización continua de coordenadas, mecánicas de velocidad o de correr.
- **Coexisten con la pantalla apagada:** ubicación adaptativa, detección de eventos, motor de reglas, audio (ambiente,
  voz, alertas), notificaciones y sus acciones, cola offline y sincronización por lotes. Voz por botón del auricular:
  sin confirmar.
- **Necesita prueba en dispositivo:** audio en FGS `location` con Android 17, cierre de procesos por fabricante, precisión
  de GPS en La Plata, Doze y red, consumo real, reconocimiento de voz en español sin red, botones de auricular, memoria.
- **Arquitectura recomendada:** runtime nativo de expedición en M15 (Kotlin, un FGS) + UI React Native; servidor
  autoritativo con paquetes de zona y validación de lotes de eventos en M04/M08; sin servicios nuevos.
- **Orden recomendado:** decisiones → prototipo técnico en teléfonos reales → bucle ambiental mínimo → voz → pasos
  diarios → escuadrón → publicación.
