// Vestíbulo: código de sala, jugadores conectados, selección de equipo y equipación,
// ajustes del partido, estado preparado e inicio.
import { useEffect, useMemo, useState } from 'react';
import { DIFFICULTIES, DURATIONS, STADIUMS } from '../../../shared/constants';
import type { LobbyPlayer } from '../../../shared/protocol';
import { TEAMS } from '../../../shared/teams';
import { getRoster, getTeam } from '../../../shared/TeamManager';
import { audio } from '../game/AudioManager';
import { Crest, KitPreview } from './Crest';
import { PadBadge } from './Home';
import { net, toast, useApp } from './store';

function Bar({ label, v }: { label: string; v: number }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <div className="bar">
        <i style={{ width: `${Math.max(0, Math.min(100, (v - 40) * 1.7))}%` }} />
      </div>
      <b>{v}</b>
    </div>
  );
}

function PlayerCard({ p, me, host, side }: { p: LobbyPlayer | null; me: boolean; host: boolean; side: string }) {
  if (!p)
    return (
      <div className="pcard empty" data-testid="pcard-empty">
        <div className="side">{side}</div>
        <div className="wait">
          <div className="spinner small" />
          Esperando rival…
        </div>
      </div>
    );
  const t = getTeam(p.team);
  return (
    <div className={`pcard ${me ? 'me' : ''}`} data-testid={`pcard-${p.slot}`}>
      <div className="side">
        {side} {host && <span className="host">ANFITRIÓN</span>}
      </div>
      <div className="pcard-main">
        <Crest crest={t.crest} size={54} />
        <div>
          <div className="pname">
            {p.name} {me && <em>(tú)</em>}
          </div>
          <div className="pteam">{t.name}</div>
          <div className="pmeta">
            <span className={`dot ${p.connected ? 'on' : 'off'}`} /> {p.connected ? 'Conectado' : 'Reconectando…'}
            {p.controller && <span className="ctl">· {p.controller}</span>}
          </div>
        </div>
      </div>
      <div className={`ready ${p.ready ? 'yes' : ''}`} data-testid={`ready-${p.slot}`}>
        {p.ready ? '✔ PREPARADO' : 'NO PREPARADO'}
      </div>
    </div>
  );
}

export function Lobby() {
  const room = useApp((s) => s.room);
  const slot = useApp((s) => s.slot);
  const pad = useApp((s) => s.pad);
  const [tab, setTab] = useState<'clubs' | 'nations'>('clubs');
  const me = room && slot !== null ? room.players[slot] : null;
  const other = room && slot !== null ? room.players[slot === 0 ? 1 : 0] : null;
  const isHost = !!room && room.host === slot;
  const team = getTeam(me?.team ?? 'rma');
  const roster = useMemo(() => getRoster(team.id), [team.id]);
  useEffect(() => {
    net.send({ t: 'lobby', controller: pad.connected ? pad.label : 'Teclado' });
  }, [pad.connected, pad.label]);
  useEffect(() => {
    const back = () => leave();
    window.addEventListener('fe27-back', back);
    return () => window.removeEventListener('fe27-back', back);
  }, []);
  if (!room || slot === null || !me) return null;
  const invite = `${location.origin}${location.pathname}?sala=${room.code}`;
  const copy = async (txt: string, what: string) => {
    try {
      await navigator.clipboard.writeText(txt);
      toast(`${what} copiado`);
    } catch {
      toast(`No se pudo copiar. ${what}: ${txt}`, 'error');
    }
  };
  const setTeam = (id: string) => {
    audio.click();
    net.send({ t: 'lobby', team: id });
  };
  const bothReady = !!room.players[0]?.ready && !!room.players[1]?.ready && !!room.players[0]?.connected && !!room.players[1]?.connected;
  const teams = TEAMS.filter((t) => (tab === 'clubs' ? !t.national : t.national));
  return (
    <main className="lobby">
      <header className="lobby-head">
        <div>
          <div className="eyebrow">{room.isPublic ? 'SALA PÚBLICA' : 'SALA PRIVADA'} · PARTIDO AMISTOSO ONLINE</div>
          <div className="code-row">
            <span className="code" data-testid="room-code">
              {room.code}
            </span>
            <button className="btn small" onClick={() => copy(room.code, 'Código')}>
              Copiar código
            </button>
            <button className="btn small" onClick={() => copy(invite, 'Enlace')}>
              Copiar enlace
            </button>
          </div>
        </div>
        <PadBadge />
      </header>

      <section className="players">
        <PlayerCard p={room.players[0]} me={slot === 0} host={room.host === 0} side="LOCAL" />
        <div className="vs">VS</div>
        <PlayerCard p={room.players[1]} me={slot === 1} host={room.host === 1} side="VISITANTE" />
      </section>

      <section className="lobby-grid">
        <div className="panel teams-panel">
          <div className="tabs">
            <button className={tab === 'clubs' ? 'on' : ''} onClick={() => setTab('clubs')}>
              Clubes (20)
            </button>
            <button data-testid="tab-nations" className={tab === 'nations' ? 'on' : ''} onClick={() => setTab('nations')}>
              Selecciones (10)
            </button>
          </div>
          <div className="team-grid">
            {teams.map((t) => (
              <button key={t.id} data-testid={`team-${t.id}`} className={`team-btn ${me.team === t.id ? 'sel' : ''} ${other?.team === t.id ? 'rival' : ''}`} onClick={() => setTeam(t.id)} title={t.name}>
                <Crest crest={t.crest} size={40} />
                <span>{t.name}</span>
                <b>{t.ovr}</b>
              </button>
            ))}
          </div>
        </div>

        <div className="panel team-detail">
          <div className="td-head">
            <Crest crest={team.crest} size={84} />
            <div>
              <h2>{team.name}</h2>
              <div className="ovr">
                <b>{team.ovr}</b> GENERAL · {team.formation}
              </div>
            </div>
          </div>
          <Bar label="ATAQUE" v={team.att} />
          <Bar label="MEDIO" v={team.mid} />
          <Bar label="DEFENSA" v={team.def} />
          <Bar label="PORTERO" v={team.gk} />
          <div className="kits">
            {(['home', 'away'] as const).map((k) => (
              <button key={k} className={`kit ${me.kit === k ? 'sel' : ''}`} onClick={() => net.send({ t: 'lobby', kit: k })}>
                <KitPreview kit={team[k]} size={62} />
                <span>{k === 'home' ? 'Local' : 'Visitante'}</span>
              </button>
            ))}
          </div>
          <div className="roster">
            {roster.starters.map((p) => (
              <div key={p.num} className="rp">
                <span className="pos">{p.pos}</span>
                <span className="num">{p.num}</span>
                <span className="nm">{p.name}</span>
                <b>{p.attrs.ovr}</b>
              </div>
            ))}
            <div className="rp subs">Suplentes: {roster.subs.map((s) => `${s.short} (${s.pos})`).join(', ')}</div>
          </div>
        </div>

        <div className="panel settings-panel">
          <h3>Partido</h3>
          <label className="field">
            <span>Duración</span>
            <select disabled={!isHost} value={room.settings.duration} onChange={(e) => net.send({ t: 'settings', duration: Number(e.target.value) })}>
              {DURATIONS.map((d) => (
                <option key={d} value={d}>
                  {d} minutos
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Dificultad de la IA</span>
            <select disabled={!isHost} value={room.settings.difficulty} onChange={(e) => net.send({ t: 'settings', difficulty: e.target.value as never })}>
              {DIFFICULTIES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Estadio</span>
            <select disabled={!isHost} value={room.settings.stadium} onChange={(e) => net.send({ t: 'settings', stadium: e.target.value as never })}>
              {STADIUMS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.time === 'night' ? 'noche' : s.time === 'day' ? 'día' : 'atardecer'})
                </option>
              ))}
            </select>
          </label>
          {!isHost && <p className="muted small">El anfitrión elige los ajustes del partido.</p>}
          <p className="muted small">La IA controla a tus 10 compañeros. Tú controlas al jugador marcado y puedes cambiar con L1.</p>
        </div>
      </section>

      <footer className="lobby-foot">
        <button className="btn ghost" data-testid="leave" onClick={leave}>
          Salir de la sala
        </button>
        <button data-testid="ready" className={`btn ${me.ready ? 'warn' : 'primary'}`} onClick={() => net.send({ t: 'lobby', ready: !me.ready })}>
          {me.ready ? 'CANCELAR PREPARADO' : 'ESTOY PREPARADO'}
        </button>
        {isHost && (
          <button data-testid="start" className="btn primary big-start" disabled={!bothReady} onClick={() => net.send({ t: 'start' })}>
            INICIAR PARTIDO
          </button>
        )}
        {!isHost && <span className="muted">{bothReady ? 'El anfitrión puede iniciar el partido' : 'Esperando a que los dos estéis preparados'}</span>}
      </footer>
    </main>
  );
}

function leave() {
  net.send({ t: 'leave' });
}
