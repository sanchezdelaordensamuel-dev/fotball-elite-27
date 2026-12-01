// UIManager: enruta pantallas, conecta la red con el estado y gestiona la navegación con mando.
import { useEffect } from 'react';
import type { ServerMsg } from '../../../shared/protocol';
import { audio } from '../game/AudioManager';
import { SaveManager } from '../game/SaveManager';
import { Home, JoinScreen } from './Home';
import { Lobby } from './Lobby';
import { MatchScreen } from './Match';
import { Results } from './Results';
import { SettingsScreen } from './Settings';
import { controller, getState, net, setState, toast, useApp } from './store';
import { MenuNav } from './MenuNav';

const LEFT_REASONS: Record<string, string> = {
  leave: 'Has salido de la sala',
  timeout: 'Se perdió la conexión con la sala',
  connection_lost: 'No se pudo recuperar la conexión con el servidor',
  replaced: 'La sesión se abrió en otra pestaña',
  inactividad: 'La sala se cerró por inactividad',
};

let wired = false;
function wire() {
  if (wired) return;
  wired = true;
  (window as unknown as { __fe27net: typeof net }).__fe27net = net; // acceso para pruebas automáticas
  controller.start();
  controller.onPadChange((pad) => setState({ pad }));
  net.onState((s) => setState({ net: s }));
  net.on((m: ServerMsg) => {
    const st = getState();
    switch (m.t) {
      case 'joined': {
        const toLobby = m.room.phase === 'lobby' || st.screen === 'home' || st.screen === 'join';
        setState({ room: m.room, slot: m.slot, ...(toLobby && m.room.phase === 'lobby' ? { screen: 'lobby' } : {}) });
        const s = SaveManager.get();
        net.send({ t: 'prefs', pass: s.pass, shot: s.shot, autoSwitch: s.autoSwitch });
        net.send({ t: 'lobby', controller: controller.info.connected ? controller.info.label : 'Teclado' });
        break;
      }
      case 'room': {
        const patch: Partial<typeof st> = { room: m.room };
        if (m.room.phase === 'lobby' && (st.screen === 'results' || st.screen === 'match')) {
          patch.screen = 'lobby';
          patch.match = null;
          patch.pause = null;
          patch.rematchSent = false;
        }
        setState(patch);
        break;
      }
      case 'start':
        setState({ match: m.match, matchKey: st.matchKey + 1, screen: 'match', result: null, pause: null, rematchSent: false });
        break;
      case 'end':
        setState({ result: m.result, screen: 'results', pause: null });
        break;
      case 'left':
        setState({ room: null, slot: null, match: null, screen: 'home', pause: null });
        if (m.reason !== 'leave') toast(LEFT_REASONS[m.reason] ?? 'Has salido de la sala', 'error');
        break;
      case 'error':
        toast(m.msg, m.code === 'info' ? 'info' : 'error');
        break;
    }
  });
  net
    .connect()
    .then(() => {
      if (net.session) net.send({ t: 'rejoin', code: net.session.code, token: net.session.token });
    })
    .catch(() => toast('No se pudo conectar con el servidor. Reintentando…', 'error'));
  const code = new URLSearchParams(location.search).get('sala');
  if (code) setState({ joinCode: code.toUpperCase(), screen: net.session ? 'home' : 'join' });
  // desbloquear audio con el primer gesto
  const unlock = () => {
    audio.unlock();
    audio.setVolume(SaveManager.get().volume);
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
  window.addEventListener('gamepadconnected', unlock);
}

export function App() {
  useEffect(() => wire(), []);
  const screen = useApp((s) => s.screen);
  const netState = useApp((s) => s.net);
  const t = useApp((s) => s.toast);
  return (
    <div className={`app screen-${screen}`}>
      {screen !== 'match' && <div className="bg-pitch" aria-hidden />}
      {screen !== 'match' && <MenuNav />}
      {screen === 'home' && <Home />}
      {screen === 'join' && <JoinScreen />}
      {screen === 'lobby' && <Lobby />}
      {screen === 'match' && <MatchScreen />}
      {screen === 'results' && <Results />}
      {screen === 'settings' && <SettingsScreen />}
      {(netState === 'reconnecting' || netState === 'connecting') && screen !== 'home' && (
        <div className="net-overlay" role="status">
          <div className="spinner" />
          {netState === 'reconnecting' ? 'Conexión perdida. Reconectando…' : 'Conectando con el servidor…'}
        </div>
      )}
      {t && (
        <div key={t.id} className={`toast ${t.kind}`} role="alert">
          {t.text}
        </div>
      )}
    </div>
  );
}
