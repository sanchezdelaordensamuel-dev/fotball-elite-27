# Lista de comprobación — FOOTBALL ELITE 27

Leyenda: ✅ sí · ➖ no aplica · 🔶 pendiente de comprobar por una persona

- **Implementada**: el código existe y funciona en el juego.
- **Prueba automática**: cubierta por `npm test` (41 pruebas con Node y clientes WebSocket reales) o por `npm run test:e2e` (23 comprobaciones con dos navegadores Chrome independientes).
- **Comprobación manual**: lo que no se pudo verificar en el entorno de construcción.

| Función | Implementada | Prueba automática | Comprobación manual |
|---|---|---|---|
| Crear sala privada con código único | ✅ | ✅ rooms.test · e2e | — |
| Copiar código / enlace de invitación (`?sala=`) | ✅ | ➖ | 🔶 portapapeles del navegador |
| Unirse con código | ✅ | ✅ rooms.test · e2e | — |
| Rechazo de un tercer jugador (sala llena) | ✅ | ✅ rooms.test · e2e | — |
| Sala inexistente | ✅ | ✅ rooms.test · e2e | — |
| Partida rápida (JUGAR ONLINE) | ✅ | ✅ rooms.test | — |
| Jugadores conectados / preparados en el vestíbulo | ✅ | ✅ rooms.test · e2e | — |
| Selección de equipo y equipación, ajustes del anfitrión | ✅ | ✅ rooms.test · e2e | — |
| Plantillas reales 2026-27 (dorsales reales, apellidos cambiados, medias estimadas que afectan al juego) | ✅ | ✅ physics_rules.test (30 plantillas válidas) | — |
| Abandonar sala y cierre de salas vacías | ✅ | ✅ rooms.test · e2e | — |
| Conexión de dos clientes independientes | ✅ | ✅ match.test (WebSocket) · e2e (2 navegadores) | — |
| Mismo partido en ambos clientes (servidor autoritativo) | ✅ | ✅ match.test compara snapshots tick a tick: balón, 22 jugadores, marcador, reloj | — |
| Sincronización del balón | ✅ | ✅ match.test | — |
| Sincronización de jugadores | ✅ | ✅ match.test | — |
| Marcador compartido | ✅ | ✅ match.test · e2e (HUD de los dos navegadores) | — |
| Juego entre dos ordenadores por Internet | ✅ (servidor único HTTP+WS, `wss://` automático, guía de despliegue) | ➖ las pruebas usan red local de la máquina | 🔶 desplegar (Render/Railway/túnel) y jugar desde dos casas |
| Reconexión tras caída breve (pausa + vuelta) | ✅ | ✅ match.test · e2e (caída de red y recarga de página) | — |
| Abandono / desconexión definitiva (victoria por incomparecencia) | ✅ | ✅ match.test | — |
| Movimiento y sprint | ✅ | ✅ match.test · e2e (teclado y stick) | — |
| Pase corto | ✅ | ✅ match.test · e2e (✕ del mando) | — |
| Pase largo, centro, pase al hueco, despeje | ✅ | ✅ física de golpeo (physics_rules.test) | 🔶 sensación de juego |
| Disparo (◯) y disparo colocado (R1+◯) | ✅ | ✅ match.test · e2e (gol con K) | 🔶 sensación de juego |
| Goles | ✅ | ✅ match.test · physics_rules.test · e2e | — |
| Combinaciones FIFA (R1+◯ calidad, L1+◯ vaselina, L1+R1+◯ potente, R1+✕ tenso, R1+▢, L1+▢ centro temprano, L1+△ bombeado, amagos) | ✅ | ✅ skills.test | 🔶 sensación de juego |
| Filigranas (toque largo, regate lateral, arrastre, elástica, sombrero, bicicleta, ruleta, pisada), protección (L2), jockey | ✅ | ✅ skills.test (efectos) · controller.test (reconocimiento de gestos del stick) | 🔶 sensación con mando físico |
| Entradas (◯) y entradas deslizantes (▢) | ✅ | ✅ indirecta (partido IA completo) | 🔶 |
| Intercepciones, cambio de jugador (L1, automático, dirigido) | ✅ | ✅ match.test (cambio al receptor) | 🔶 |
| Control del portero (manos, saque, salida con △, penaltis) | ✅ | ✅ paradas (match.test · physics_rules.test) | 🔶 |
| Asistencia configurable (pase/disparo) | ✅ | ➖ | 🔶 |
| Mando DualShock 4 / DualSense: detección, todos los botones, potencia, zona muerta, calibración, gatillos, reasignación, perfil no estándar, vibración | ✅ | ✅ controller.test (Gamepad API simulada) · e2e (DualSense simulado en Chrome) | 🔶 **No se ha probado con un mando físico** (USB y Bluetooth) |
| Teclado y ratón | ✅ | ✅ e2e | — |
| IA (formación, apoyos, desmarques, marcajes, presión, coberturas, repliegues, intercepciones, contraataques) | ✅ | ✅ partido completo IA contra IA sin bloqueos, con pases y tiros | 🔶 calidad percibida |
| Porteros (colocación, estiradas, paradas, salidas, despejes) | ✅ | ✅ | 🔶 |
| Física del balón (gravedad, botes, rozamiento, efecto, postes, red) | ✅ | ✅ physics_rules.test | — |
| Saques de banda, córner, puerta, faltas, penaltis, fuera de juego | ✅ | ✅ physics_rules.test | — |
| Descanso (cambio de campo) y final | ✅ | ✅ match.test · e2e | — |
| Resultado, revancha y volver al menú | ✅ | ✅ match.test · e2e | — |
| Estadio 3D (césped, líneas, porterías, redes, gradas, público, focos, marcador, túnel, banquillos) | ✅ | ✅ render en Chrome (capturas en `docs/capturas`) | 🔶 aspecto en una GPU real |
| Futbolistas 3D con cuerpo continuo (skinning), cara, 5 peinados, botas y animaciones | ✅ | ✅ render en Chrome | 🔶 |
| Gráficos HDR: tone mapping ACES, bloom, MSAA 4x, sombreado GGX, sombras ajustadas a la cámara, césped procedural (calidad media/alta) | ✅ | ✅ render en Chrome (capturas) | 🔶 aspecto y FPS en una GPU real |
| Cámara TV / dinámica / lejana | ✅ | ✅ render en Chrome | 🔶 |
| HUD (marcador, reloj, radar, resistencia, potencia, jugador controlado, mando) | ✅ | ✅ e2e | — |
| Sonido (público, golpeos, silbato, gol, postes) | ✅ | ➖ | 🔶 |
| Configuración guardada localmente | ✅ | ➖ | 🔶 |
| 60 FPS | ✅ (sombras configurables, público instanciado, ~600 draw calls) | ➖ | 🔶 **No medido en una GPU real**: el entorno de pruebas renderiza por software (≈10 FPS). La simulación del servidor tarda ~0,1 ms por tick (presupuesto 16,7 ms). |
| Sin bloqueos con 22 jugadores | ✅ | ✅ partidos completos simulados | — |

## Qué conviene probar a mano (10 minutos)

1. Desplegar (Render o túnel) y abrir la URL desde **dos ordenadores en sitios distintos**.
2. Conectar un **DualShock 4 o DualSense** por USB y luego por Bluetooth; en Configuración → Calibración comprobar que se iluminan todos los botones y que vibra.
3. Jugar un partido de 4 minutos: pases, centros, disparos, entradas, cambio con L1, pausa con OPTIONS.
4. Desenchufar el cable de red de uno de los dos durante 5–10 s y comprobar que el partido se pausa y continúa.
5. Ajustar la calidad gráfica si no llega a 60 FPS (Configuración → Gráficos → Mostrar FPS).
