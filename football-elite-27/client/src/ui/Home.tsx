// Pantalla principal y pantalla para unirse con código.
import { useEffect, useState } from 'react';
import { audio } from '../game/AudioManager';
import { SaveManager } from '../game/SaveManager';
import { net, setState, toast, useApp } from './store';

function ensureName(): string {
  let n = SaveManager.get().name.trim();
  if (!n) {
    n = `Jugador ${Math.floor(1000 + Math.random() * 9000)}`;
    SaveManager.update({ name: n });
  }
  return n;
}

function NetBadge() {
  const s = useApp((x) => x.net);
  const label = s === 'open' ? 'Servidor conectado' : s === 'reconnecting' ? 'Reconectando…' : s === 'connecting' ? 'Conectando…' : 'Sin conexión';
  return <span className={`badge net-${s}`}>● {label}</span>;
}

export function PadBadge() {
  const pad = useApp((x) => x.pad);
  return <span className={`badge ${pad.connected ? 'pad-on' : ''}`}>{pad.connected ? `🎮 ${pad.label}` : '⌨️ Teclado y ratón (conecta un mando y pulsa un botón)'}</span>;
}

export function Home() {
  const [name, setName] = useState(SaveManager.get().name);
  const online = useApp((s) => s.net === 'open');
  const go = (fn: () => void) => {
    audio.unlock();
    audio.click();
    if (!online) {
      toast('Sin conexión con el servidor. Comprueba que está en marcha.', 'error');
      net.connect().catch(() => undefined);
      return;
    }
    SaveManager.update({ name: name.trim() });
    fn();
  };
  return (
    <main className="home">
      <header className="logo">
        <div className="logo-mark">FE</div>
        <div>
          <h1>
            FOOTBALL <span>ELITE</span> 27
          </h1>
          <p className="tag">Fútbol 3D online · 11 contra 11 · Partido amistoso</p>
        </div>
      </header>
      <section className="home-panel">
        <label className="field">
          <span>Tu nombre</span>
          <input data-testid="name" maxLength={18} value={name} placeholder="Escribe tu nombre" onChange={(e) => setName(e.target.value)} onBlur={() => SaveManager.update({ name: name.trim() })} />
        </label>
        <div className="menu">
          <button data-testid="quick" className="btn primary big" onClick={() => go(() => net.send({ t: 'quick', name: ensureName() }))}>
            JUGAR ONLINE <small>Partida rápida con el primer rival disponible</small>
          </button>
          <button data-testid="create" className="btn big" onClick={() => go(() => net.send({ t: 'create', name: ensureName() }))}>
            CREAR SALA <small>Sala privada con código para un amigo</small>
          </button>
          <button data-testid="join" className="btn big" onClick={() => go(() => setState({ screen: 'join' }))}>
            UNIRSE A SALA <small>Introduce el código que te han pasado</small>
          </button>
          <button data-testid="settings" className="btn big ghost" onClick={() => setState({ screen: 'settings', back: 'home' })}>
            CONFIGURACIÓN <small>Mando, calibración, gráficos y sonido</small>
          </button>
        </div>
        <div className="badges">
          <NetBadge />
          <PadBadge />
        </div>
      </section>
      <footer className="foot">Mando PS4/PS5 por USB o Bluetooth · Plantillas ficticias · Escudos originales</footer>
    </main>
  );
}

export function JoinScreen() {
  const initial = useApp((s) => s.joinCode);
  const [code, setCode] = useState(initial);
  useEffect(() => {
    const back = () => setState({ screen: 'home' });
    window.addEventListener('fe27-back', back);
    return () => window.removeEventListener('fe27-back', back);
  }, []);
  const submit = () => {
    const c = code.trim().toUpperCase();
    if (c.length < 4) {
      toast('Introduce un código válido', 'error');
      return;
    }
    audio.click();
    net.send({ t: 'join', code: c, name: ensureName() });
  };
  return (
    <main className="home">
      <section className="home-panel narrow">
        <h2>Unirse a una sala</h2>
        <p className="muted">Pide a tu amigo el código de 5 caracteres o el enlace de invitación.</p>
        <input
          data-testid="code"
          className="code-input"
          maxLength={6}
          autoFocus
          value={code}
          placeholder="ABCDE"
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
        />
        <div className="row">
          <button className="btn ghost" onClick={() => setState({ screen: 'home' })}>
            Volver
          </button>
          <button data-testid="join-go" className="btn primary" onClick={submit}>
            ENTRAR
          </button>
        </div>
      </section>
    </main>
  );
}
