// Pantalla de partido: lienzo WebGL + HUD (marcador, reloj, radar, resistencia, potencia,
// mando, avisos) y menú de pausa.
import { useEffect, useRef, useState } from 'react';
import { GameEngine, HudRefs } from '../game/GameEngine';
import { SaveManager } from '../game/SaveManager';
import { Crest } from './Crest';
import { getTeam } from '../../../shared/TeamManager';
import { controller, net, setState, useApp } from './store';

declare global {
  interface Window {
    __fe27?: { engine: GameEngine | null };
  }
}

export function MatchScreen() {
  const match = useApp((s) => s.match);
  const key = useApp((s) => s.matchKey);
  const pause = useApp((s) => s.pause);
  const canvas = useRef<HTMLCanvasElement>(null);
  const refs = useRef<Partial<HudRefs>>({});
  const tagA = useRef<HTMLDivElement>(null);
  const tagB = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState<string | null>(null);
  const [cam, setCam] = useState(SaveManager.get().camera);
  const engineRef = useRef<GameEngine | null>(null);

  useEffect(() => {
    if (!match || !canvas.current) return;
    let engine: GameEngine | null = null;
    try {
      const r = refs.current;
      engine = new GameEngine(canvas.current, match, net, controller, { ...(r as HudRefs), tags: [tagA.current!, tagB.current!] }, {
        onPause: (p) => setState({ pause: p }),
      });
      engine.start();
      engineRef.current = engine;
      window.__fe27 = { engine };
    } catch (e) {
      console.error(e);
      setErr(e instanceof Error ? e.message : String(e));
    }
    return () => {
      engine?.stop();
      engineRef.current = null;
      if (window.__fe27) window.__fe27.engine = null;
    };
  }, [match, key]);

  if (!match) return null;
  const set = (k: keyof HudRefs) => (el: HTMLElement | null) => {
    if (el) (refs.current as Record<string, unknown>)[k] = el;
  };
  const t0 = match.teams[0];
  const t1 = match.teams[1];
  const resume = () => net.send({ t: 'resume' });
  const quit = () => {
    if (confirm('¿Seguro que quieres abandonar? El partido terminará como derrota.')) net.send({ t: 'leave' });
  };
  const changeCam = (m: 'tv' | 'dinamica' | 'lejana') => {
    setCam(m);
    SaveManager.update({ camera: m });
    engineRef.current?.setCameraMode(m);
  };
  return (
    <div className="match">
      <canvas ref={canvas} className="gl" data-testid="game-canvas" tabIndex={0} />
      {err && (
        <div className="fatal">
          <h2>No se pudo iniciar el motor 3D</h2>
          <p>{err}</p>
          <p>Necesitas un navegador moderno con WebGL2 (Chrome, Edge, Firefox o Safari recientes) y la aceleración por hardware activada.</p>
        </div>
      )}
      <div className="hud">
        <div className="scorebug">
          <div className="sb-team home" ref={set('homeName')}>
            <Crest crest={getTeam(t0.id).crest} size={26} />
            {t0.short}
          </div>
          <div className="sb-score" ref={set('score')} data-testid="hud-score">
            0 - 0
          </div>
          <div className="sb-team away" ref={set('awayName')}>
            {t1.short}
            <Crest crest={getTeam(t1.id).crest} size={26} />
          </div>
          <div className="sb-clock">
            <span ref={set('clock')} data-testid="hud-clock">
              00:00
            </span>
            <small ref={set('half')}>1ª PARTE</small>
          </div>
        </div>
        <div className="sb-humans">
          <span style={{ color: t0.kit.shirt }}>{t0.human}</span> vs <span style={{ color: t1.kit.shirt }}>{t1.human}</span>
        </div>
        <div className="hud-tr">
          <span ref={set('pad')} className="hud-pad" />
          <span ref={set('net')} className="hud-net" />
          <span ref={set('fps')} className="hud-fps" />
        </div>
        <div className="hud-ctrl">
          <div className="lbl">CONTROLAS A</div>
          <div className="name" ref={set('ctrlName')}>
            —
          </div>
          <div className="stam">
            <i ref={set('stamina')} />
          </div>
          <div className="power" ref={set('power')}>
            <i ref={set('powerFill')} />
          </div>
        </div>
        <canvas className="radar" ref={set('radar') as never} width={220} height={142} />
        <div className="setpill" ref={set('setPill')} />
        <div className="hud-banner" ref={set('banner')} />
        <div className="hud-toast" ref={set('toast')} />
        <div className={`ptag ${match.yourTeam === 0 ? 'mine' : 'rival'}`} ref={tagA} />
        <div className={`ptag ${match.yourTeam === 1 ? 'mine' : 'rival'}`} ref={tagB} />
        <div className="hint">
          ✕ pase · ◯ disparo · ▢ centro · △ al hueco · R1+◯ calidad · R1+✕ tenso · L1+◯ vaselina · stick dcho. filigranas · OPTIONS pausa
        </div>
      </div>
      {pause && (
        <div className="pause" data-testid="pause">
          <div className="pause-box">
            <h2>{pause.reason === 'disconnect' ? 'ESPERANDO RECONEXIÓN' : 'PAUSA'}</h2>
            <p>
              {pause.reason === 'disconnect'
                ? `${pause.by || 'El rival'} ha perdido la conexión. El partido sigue en pausa hasta 30 s.`
                : `${pause.by ? `${pause.by} ha pausado el partido.` : 'Partido en pausa.'} Cada jugador tiene 3 pausas.`}
            </p>
            {pause.reason !== 'disconnect' && (
              <button className="btn primary" onClick={resume} autoFocus>
                REANUDAR
              </button>
            )}
            <div className="cam-row">
              Cámara:
              {(['tv', 'dinamica', 'lejana'] as const).map((m) => (
                <button key={m} className={`btn small ${cam === m ? 'on' : ''}`} onClick={() => changeCam(m)}>
                  {m === 'tv' ? 'TV' : m === 'dinamica' ? 'Dinámica' : 'Lejana'}
                </button>
              ))}
            </div>
            <button className="btn ghost" onClick={quit}>
              Abandonar partido
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
