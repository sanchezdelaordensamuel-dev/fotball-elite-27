# ⚽ FOOTBALL ELITE 27

Videojuego de fútbol 3D **multijugador online para navegador**. Dos personas, cada una en su ordenador, crean y se unen a una sala privada y juegan un **partido amistoso 11 contra 11** en tiempo real con **mando de PlayStation** (DualShock 4 / DualSense, USB o Bluetooth) o teclado. Los otros 20 futbolistas los controla la IA.

- Servidor **autoritativo**: el partido se simula solo en el servidor (60 Hz) y los dos jugadores ven exactamente el mismo partido (30 actualizaciones por segundo, interpolación y predicción local del jugador controlado).
- Motor 3D WebGL2 propio con iluminación HDR (tone mapping cinematográfico, bloom de los focos, antialiasing 4x), sombras nítidas, césped procedural con corte y desgaste, estadio con público animado, focos, marcador, túnel y banquillos, y futbolistas con cuerpo continuo (skinning), cara, peinados y animaciones.
- 30 equipos (20 clubes y 10 selecciones) con escudos originales, dos equipaciones y las plantillas reales de la temporada 2026-27 (clubes) y de las últimas convocatorias (selecciones), con dorsales reales y los apellidos cambiados al estilo de los juegos sin licencia (Mbappé → Mbappo). Las medias son estimaciones y afectan al juego: velocidad, tiro, pase, regate, defensa, físico y portero. Se editan en `shared/realRosters.ts`.
- Reglas: saques de centro, banda, esquina y puerta, faltas, penaltis, fuera de juego, goles, descanso y final.

---

## 1. Inicio rápido (en tu ordenador)

Necesitas **Node.js 18 o superior** (recomendado 20 o 22): <https://nodejs.org>

El proyecto ya incluye la versión compilada en `dist/`, así que puedes arrancarlo sin instalar nada más:

```bash
node dist/server.js
```

o con doble clic en `start.bat` (Windows) / `./start.sh` (Mac/Linux).

Abre <http://localhost:3000>. Para probar tú solo, abre dos pestañas o dos navegadores: en uno **CREAR SALA** y en el otro **UNIRSE A SALA** con el código.

Para desarrollar (recompila al guardar):

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # compila cliente y servidor en dist/
npm start          # arranca dist/server.js
```

> ⚠️ **Abrir `localhost` NO permite jugar por Internet.** `localhost` solo existe en tu ordenador. Para jugar con alguien en otra casa necesitas una dirección pública (sección 2).

---

## 2. Jugar online con un amigo (dos ordenadores, dos casas)

El servidor de Node sirve **a la vez** la página del juego y el WebSocket (`/ws`), así que con publicar **un solo servicio** basta. Los dos abrís la misma URL pública.

### Opción A — Render.com (gratis, recomendado)

1. Sube esta carpeta a un repositorio de GitHub (puede ser privado).
2. En <https://render.com> → **New** → **Web Service** → conecta el repositorio. (El archivo `render.yaml` ya trae la configuración; también puedes usar **Blueprint**.)
3. Configuración, si la pones a mano:
   - Runtime: **Node**
   - Build command: `npm install && npm run build` (o déjalo vacío: `dist/` ya viene compilado y funciona sin dependencias)
   - Start command: `npm start`
   - Health check path: `/health`
4. Cuando termine, Render te da una URL tipo `https://football-elite-27.onrender.com`. Pásasela a tu amigo.
5. Uno pulsa **CREAR SALA**, copia el código o el enlace de invitación (`?sala=CÓDIGO`) y se lo envía al otro.

Notas: el plan gratuito "duerme" el servicio tras un rato sin uso; la primera visita puede tardar ~30–50 s en despertar. Render soporta WebSockets y HTTPS (el juego usa `wss://` automáticamente).

### Opción B — Railway, Fly.io o cualquier VPS (Docker)

Se incluye un `Dockerfile`:

```bash
docker build -t football-elite-27 .
docker run -p 3000:3000 football-elite-27
```

- **Railway**: New Project → Deploy from GitHub; detecta el Dockerfile. Expón el puerto 3000 (variable `PORT` respetada).
- **Fly.io**: `fly launch` (usa el Dockerfile) y `fly deploy`.
- **VPS** (Ubuntu): instala Node 20+, copia el proyecto y ejecuta `node dist/server.js` (mejor con `pm2` o `systemd`). Pon delante Nginx/Caddy con HTTPS y reenvío de WebSocket (`/ws`).

### Opción C — Sin desplegar: túnel desde tu ordenador (rápido para probar)

Con el servidor en marcha en tu PC (`node dist/server.js`):

```bash
# Cloudflare (gratis, sin cuenta): https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
cloudflared tunnel --url http://localhost:3000
```

Te da una URL `https://xxxx.trycloudflare.com` que tu amigo puede abrir desde su casa. Tu ordenador debe seguir encendido mientras jugáis. (Alternativas: `ngrok http 3000`.)

### Misma red (misma casa)

Al arrancar, el servidor muestra `Red local: http://192.168.x.x:3000`. El otro ordenador de la misma wifi puede usar esa dirección.

### Frontend y servidor en sitios distintos (opcional)

Si publicas `dist/public` en un hosting estático (Netlify, Vercel…) y el servidor en otro sitio, indica la dirección del servidor de una de estas formas:
- en `index.html`: `window.FE27_SERVER = 'https://tu-servidor.onrender.com'`
- en la URL: `?server=https://tu-servidor.onrender.com`
- en el juego: **Configuración → Red → Servidor personalizado**

---

## 3. Controles

Distribución clásica de FIFA para mando PlayStation (◯ dispara, ▢ centra).

| Acción | DualShock 4 / DualSense | Teclado |
|---|---|---|
| Movimiento | Stick izquierdo | W A S D |
| Sprint | R2 | Shift izq. |
| Pase corto (ataque) / Contener (defensa, mantener) | ✕ | J (o clic izq.) |
| Disparo (ataque) · Entrada (defensa) | ◯ | K (o clic der.) |
| Centro / pase largo / despeje (ataque) · Entrada deslizante (defensa) | ▢ | L |
| Pase al hueco (ataque) · Salida del portero (defensa, mantener) | △ | I |
| Cambio de jugador (sin balón) · Modificador L1 (con balón) | L1 | Q |
| Modificador R1: tiro de calidad, pase tenso · Presión de compañero (defensa) | R1 | E |
| Proteger balón (con balón) · Jockey (defensa) | L2 | Espacio |
| Filigranas / cambio dirigido | Stick derecho | Flechas |
| Tácticas: ofensiva / defensiva / presión alta / equilibrada | Cruceta ▲ ▼ ◀ ▶ | 1 2 3 4 |
| Pausa | OPTIONS | Esc |

**Combinaciones (como en FIFA):** R1 + ◯ tiro de calidad · L1 + ◯ vaselina · L1 + R1 + ◯ tiro potente · R1 + ✕ pase raso tenso · R1 + ▢ pase largo/centro tenso · L1 + ▢ centro temprano · L1 + △ pase al hueco bombeado (con R1, tenso) · ◯ y luego ✕ amago de tiro · ▢ y luego ✕ amago de pase.

**Filigranas (stick derecho con balón):** toque adelante = toque largo · a un lado = regate lateral · atrás = arrastre · un lado y el contrario rápido = elástica · atrás y adelante rápido = sombrero · media vuelta = bicicleta · vuelta completa = ruleta · mantener a un lado = pisada. La bicicleta, la elástica y la ruleta desequilibran al defensor; durante la ruleta es muy difícil robarte el balón. Salen mejor cuanto más regate tenga el jugador.

- **Potencia**: mantén pulsado el botón de pase o disparo; suelta para golpear (barra de potencia abajo a la izquierda).
- **Primer toque, voleas y cabezazos**: pulsa el botón antes de que te llegue el balón.
- **Penaltis**: el portero se lanza hacia donde apuntes con el stick al chutar el rival.
- **Asistencia** de pases y disparos (asistido / semi / manual) y cambio automático: **Configuración → Juego**.
- **Mando**: se detecta al conectarlo y pulsar un botón. En **Configuración → Controles** puedes reasignar cualquier botón; en **Calibración** ajustar zona muerta, gatillos, centro de los sticks y probar la vibración. Los menús también se manejan con la cruceta y ✕/◯.
- Funciona en Chrome, Edge, Firefox y Safari recientes con WebGL2. La vibración depende del navegador (Chrome/Edge la soportan con DualShock 4 y DualSense).

---

## 4. Pruebas

```bash
npm test             # 41 pruebas: salas, sincronización con 2 clientes WebSocket, pases, goles, final,
                     # revancha, reconexión, abandono, físicas, reglas, IA y mando simulado
npm run sim          # simula partidos IA contra IA y muestra estadísticas/rendimiento
# Prueba E2E con dos navegadores (requiere Playwright):
npm i -D playwright && npx playwright install chromium
npm run build && npm run test:e2e
```

La lista detallada de lo implementado, lo probado automáticamente y lo que hay que comprobar a mano está en **[CHECKLIST.md](CHECKLIST.md)**.

---

## 5. Arquitectura

```
shared/   Código común cliente/servidor
  constants.ts      Medidas del campo, ritmos de red, códigos de animación
  protocol.ts       Mensajes cliente↔servidor y formato de snapshots
  TeamManager.ts    Equipos, plantillas, atributos, choque de equipaciones (+ teams.ts, formations.ts)
  BallPhysics.ts    Física del balón (gravedad, aire, Magnus, botes, postes, red) y solucionadores de golpeo
  movement.ts       Modelo de movimiento de futbolistas (también usado para la predicción local)
server/
  index.ts          Servidor HTTP (sirve el juego) + WebSocket /ws + /health
  RoomManager.ts    Salas: códigos, partida rápida, entrada, reconexión, limpieza
  Room.ts           Vestíbulo, ajustes, inicio, envío de snapshots, revancha
  MatchManager.ts   Simulación autoritativa 11v11 a 60 Hz
  MatchRules.ts     Goles, fueras, córners, saques, faltas, penaltis, fuera de juego, descanso, final
  PlayerController.ts  Entrada de cada usuario, acciones contextuales, cambio de jugador
  AIController.ts   IA táctica (formación, apoyos, desmarques, marcajes, presión, coberturas) y porteros
  Kicks.ts          Pases, centros, disparos, cabezazos, despejes, entradas y regates
client/src/
  net/NetworkManager.ts   WebSocket, reconexión, búfer de snapshots, envío de entradas
  game/GameEngine.ts      Bucle de juego: entrada, interpolación, predicción, render y HUD
  game/ControllerManager.ts  Gamepad API (DS4/DualSense), teclado/ratón, reasignación, vibración
  game/CameraManager.ts   Cámara TV / dinámica / lejana
  game/StadiumManager.ts  Estadio completo
  game/PlayerModels.ts    Futbolistas articulados con animación procedural
  game/AudioManager.ts    Sonido procedural (público, golpeos, silbato…)
  game/SaveManager.ts     Configuración en localStorage
  render/                 Motor WebGL2 (sombras, niebla, instancias, texturas generadas)
  ui/                     Interfaz React (UIManager, inicio, vestíbulo, partido, resultados, ajustes)
```

### Tecnología y decisiones

El encargo pedía Three.js, Colyseus, Rapier y Vite. El entorno donde se construyó no tenía acceso a internet para instalar paquetes, así que se usó lo disponible manteniendo la misma arquitectura:

| Pedido | Usado | Motivo |
|---|---|---|
| Three.js | Motor WebGL2 propio (`client/src/render`) | No instalable; el motor cubre lo necesario (luces, sombras, instancias, texturas) |
| Colyseus | Salas propias sobre `ws` con servidor autoritativo | Misma arquitectura (salas + estado autoritativo + sincronización) |
| Rapier 3D | Física específica de fútbol (`BallPhysics.ts`) | Balón con Magnus, botes, red y postes; jugadores con colisiones circulares |
| Vite | esbuild (el compilador que usa Vite internamente) | Compilación en milisegundos |
| React, TypeScript, Node.js, WebSockets | ✔ | — |

Si en el futuro quieres migrar el render a Three.js o las salas a Colyseus, los módulos están separados para hacerlo por partes.

---

## 6. Problemas frecuentes

- **"Sin conexión con el servidor"**: el servidor no está en marcha o la URL no es la correcta. Comprueba `https://tu-url/health`.
- **El mando no aparece**: pulsa cualquier botón con la pestaña del juego activa (los navegadores lo exigen). Por Bluetooth, empareja primero el mando con el sistema operativo.
- **Algún botón no responde** (sobre todo en Firefox): Configuración → Controles → Cambiar.
- **Va lento**: Configuración → Gráficos → calidad Media/Baja y resolución 80 %. Activa la aceleración por hardware del navegador.
