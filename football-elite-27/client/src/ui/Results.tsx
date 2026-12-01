// Pantalla de resultado final con estadísticas, revancha y vuelta al menú.
import { getTeam } from '../../../shared/TeamManager';
import { Crest } from './Crest';
import { net, setState, useApp } from './store';

export function Results() {
  const result = useApp((s) => s.result);
  const match = useApp((s) => s.match);
  const slot = useApp((s) => s.slot);
  const sent = useApp((s) => s.rematchSent);
  if (!result || !match) return null;
  const [t0, t1] = match.teams;
  const st = result.stats;
  const pct = (ok: number, tot: number) => (tot ? Math.round((ok / tot) * 100) : 0);
  const rows: [string, number, number, boolean?][] = [
    ['Posesión %', st.possession[0], st.possession[1], true],
    ['Tiros', st.shots[0], st.shots[1]],
    ['Tiros a puerta', st.onTarget[0], st.onTarget[1]],
    ['Pases', st.passes[0], st.passes[1]],
    ['Precisión de pase %', pct(st.passesOk[0], st.passes[0]), pct(st.passesOk[1], st.passes[1]), true],
    ['Entradas ganadas', st.tackles[0], st.tackles[1]],
    ['Faltas', st.fouls[0], st.fouls[1]],
    ['Córners', st.corners[0], st.corners[1]],
    ['Fueras de juego', st.offsides[0], st.offsides[1]],
    ['Paradas', st.saves[0], st.saves[1]],
  ];
  const myScore = slot !== null ? result.score[slot] : 0;
  const theirScore = slot !== null ? result.score[slot === 0 ? 1 : 0] : 0;
  const verdict = myScore > theirScore ? '¡VICTORIA!' : myScore < theirScore ? 'DERROTA' : 'EMPATE';
  return (
    <main className="results">
      <div className="eyebrow">FINAL DEL PARTIDO {result.reason === 'forfeit' ? '· ABANDONO' : ''}</div>
      <h1 className={`verdict ${myScore > theirScore ? 'win' : myScore < theirScore ? 'lose' : ''}`}>{verdict}</h1>
      <div className="final">
        <div className="ft">
          <Crest crest={getTeam(t0.id).crest} size={92} />
          <div>{t0.name}</div>
          <small>{t0.human}</small>
        </div>
        <div className="fs" data-testid="final-score">
          {result.score[0]} - {result.score[1]}
        </div>
        <div className="ft">
          <Crest crest={getTeam(t1.id).crest} size={92} />
          <div>{t1.name}</div>
          <small>{t1.human}</small>
        </div>
      </div>
      <div className="scorers">
        <div>
          {result.scorers.filter((g) => g.team === 0).map((g, i) => (
            <div key={i}>
              ⚽ {g.name} {g.min}'{g.og ? ' (p.p.)' : ''}
            </div>
          ))}
        </div>
        <div>
          {result.scorers.filter((g) => g.team === 1).map((g, i) => (
            <div key={i}>
              ⚽ {g.name} {g.min}'{g.og ? ' (p.p.)' : ''}
            </div>
          ))}
        </div>
      </div>
      <div className="stats-table">
        {rows.map(([l, a, b]) => {
          const tot = a + b || 1;
          return (
            <div className="srow" key={l}>
              <b>{a}</b>
              <div className="sbar">
                <i className="l" style={{ width: `${(a / tot) * 100}%`, background: t0.kit.shirt }} />
                <i className="r" style={{ width: `${(b / tot) * 100}%`, background: t1.kit.shirt }} />
              </div>
              <span>{l}</span>
              <b>{b}</b>
            </div>
          );
        })}
      </div>
      <div className="row center">
        <button
          data-testid="rematch"
          className="btn primary"
          disabled={sent}
          onClick={() => {
            net.send({ t: 'rematch' });
            setState({ rematchSent: true });
          }}
        >
          {sent ? 'ESPERANDO AL RIVAL…' : 'REVANCHA'}
        </button>
        <button data-testid="to-lobby" className="btn" onClick={() => net.send({ t: 'tolobby' })}>
          CAMBIAR EQUIPOS
        </button>
        <button data-testid="to-menu" className="btn ghost" onClick={() => net.send({ t: 'leave' })}>
          MENÚ PRINCIPAL
        </button>
      </div>
    </main>
  );
}
