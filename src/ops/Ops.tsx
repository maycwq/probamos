import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Marker } from '../art/Marker.tsx';
import { UI } from '../i18n/ui.ts';
import { LANG_NAME, LANGS } from '../i18n/lang.tsx';
import { useServerClock, useStation } from '../net/useStation.ts';
import type { Command, OpsExtras, PendingAwardView, Reply, SessionPhase, SessionView } from '../shared/protocol.ts';
import { MIN_PLAYERS } from '../shared/rules.ts';
import type { SeatIndex } from '../shared/seats.ts';
import { pauseCopy } from '../stage/Pause.tsx';
import { KeyGate } from '../ui/KeyGate.tsx';
import { useKeepAcceptedKey, useStationKey } from '../ui/useStationKey.ts';
import styles from './Ops.module.css';

const PHASE: Record<SessionPhase, string> = {
  lobby: 'entrada aberta',
  voting: 'votação',
  ready: 'confirmando prontidão',
  preparing: 'preparando desafio',
  active: 'desafio em andamento',
  reveal: 'revelação',
  result: 'resultado',
  award: 'aguardando entrega',
  paused: 'pausada',
  closed: 'encerrada',
  cancelled: 'cancelada',
};

const DECLINE_REASONS = ['já recebeu um prêmio hoje', 'política do evento', 'outro motivo'];

type Send = (c: Command) => Promise<Reply>;

function useAction(send: Send) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  // Confirmations are for the moment of the action; they must not linger into the next phase.
  useEffect(() => {
    if (!message) return;
    const id = window.setTimeout(() => setMessage(''), 4000);
    return () => window.clearTimeout(id);
  }, [message]);
  const run = async (cmd: Command, done?: string) => {
    setBusy(true);
    const reply = await send(cmd);
    setBusy(false);
    setMessage(reply.ok ? (done ?? '') : (reply.message ?? 'Não deu certo.'));
    return reply;
  };
  return { run, busy, message };
}

export function Ops() {
  const [key, setKey] = useStationKey();
  const station = useStation('ops', () => ({ stationKey: key }));
  const view = station.view;
  useKeepAcceptedKey(key, view ? !!view.denied : undefined);
  const now = useServerClock(station.serverNow, 500);
  const action = useAction(station.send);

  useEffect(() => {
    document.title = '¿probamos? · equipe';
  }, []);

  if (!key || view?.denied) {
    return <KeyGate surface="equipe" denied={!!view?.denied && !!key} onKey={(k) => { setKey(k); window.setTimeout(station.rehello, 0); }} />;
  }
  if (!view?.ops) return <main className={styles.ops}><p>conectando…</p></main>;

  const session = view.session;
  const ops = view.ops;

  return (
    <main className={styles.ops}>
      <header className={styles.header}>
        <h1 className={styles.title}>equipe</h1>
        <p className={styles.flags}>
          <span data-bad={!ops.stageConnected ? '' : undefined}>{ops.stageConnected ? 'palco conectado' : 'palco desconectado'}</span>
          {station.status !== 'open' && <span data-bad="">sem conexão com o servidor</span>}
          {ops.storage === 'retrying' && <span data-bad="">banco de dados sem resposta: não entregue prêmios até esta faixa sumir</span>}
          {ops.developmentContent && <span>conteúdo de desenvolvimento</span>}
        </p>
      </header>

      {session ? <Round session={session} ops={ops} now={now} action={action} publicOrigin={view.publicOrigin} /> : <p>Nenhuma rodada aberta.</p>}

      <StageLanguage lang={view.lang ?? 'pt'} locked={!!session && !['lobby', 'closed', 'cancelled'].includes(session.phase)} action={action} />
      <Stock ops={ops} action={action} />
      <EarlierAwards awards={ops.awards} currentResultId={session?.award?.resultId} action={action} />

      {action.message && <p className={styles.message} role="status">{action.message}</p>}
    </main>
  );
}

function Round({ session, ops, now, action, publicOrigin }: { session: SessionView; ops: OpsExtras; now: number; action: ReturnType<typeof useAction>; publicOrigin?: string }) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [handoverQr, setHandoverQr] = useState('');
  // Removing someone waits 5 s with an undo: the seat stays theirs until then.
  const [removing, setRemoving] = useState<{ seat: number; nickname: string } | null>(null);
  const removeTimer = useRef<number | undefined>(undefined);
  const startRemove = (seat: number, nickname: string) => {
    setRemoving({ seat, nickname });
    window.clearTimeout(removeTimer.current);
    removeTimer.current = window.setTimeout(() => {
      setRemoving(null);
      action.run({ c: 'remove', seat: seat as SeatIndex }, `${nickname} saiu da mesa.`);
    }, 5000);
  };
  const undoRemove = () => {
    window.clearTimeout(removeTimer.current);
    setRemoving(null);
  };
  useEffect(() => () => window.clearTimeout(removeTimer.current), []);
  const phase = session.phase;
  const terminal = phase === 'closed' || phase === 'cancelled';
  const canRemove = phase === 'lobby' || phase === 'voting' || phase === 'ready';
  const connected = session.seats.filter((s) => s.connected).length;
  const lockable = phase === 'lobby' && session.seats.length >= MIN_PLAYERS && connected === session.seats.length && !removing;

  // Same public address as the stage's QR code; never the staff page's own address.
  const handoverUrl = ops.handover && publicOrigin ? `${publicOrigin}/play?h=${ops.handover.code}` : '';
  useEffect(() => {
    if (!handoverUrl) return setHandoverQr('');
    QRCode.toString(handoverUrl, { type: 'svg', margin: 0, color: { dark: '#351E30', light: '#0000' } }).then(setHandoverQr);
  }, [handoverUrl]);

  return (
    <section className={styles.block} aria-labelledby="round-title">
      <div className={styles.blockHead}>
        <h2 id="round-title" className={styles.blockTitle}>rodada</h2>
        <span className={styles.phase}>{PHASE[phase]}</span>
      </div>
      <dl className={styles.facts}>
        <div><dt>código</dt><dd className={styles.code}>{ops.joinCode}</dd></div>
        <div><dt>prêmio</dt><dd>{session.prize.mode === 'prized' ? 'vale alfajor' : session.prize.reason === 'no-stock' ? 'sem estoque' : 'sem prêmio'}</dd></div>
        {session.game && <div><dt>jogo</dt><dd>{UI.pt.games[session.game].name}</dd></div>}
        {session.challenge && <div><dt>andamento</dt><dd>{session.challenge.tiebreak ? `desempate ${session.challenge.number}` : `${session.challenge.number} de ${session.challenge.of}`}</dd></div>}
      </dl>

      {session.seats.length > 0 && (
        <ul className={styles.seats}>
          {session.seats.map((s) => (
            <li key={s.seat}>
              <Marker seat={s.seat} size={28} />
              <span className={styles.seatName}>{s.nickname}</span>
              <span className={styles.seatState} data-bad={!s.connected ? '' : undefined}>
                {!s.connected ? 'desconectado' : s.loading ? 'carregando' : `${s.score} pts`}
              </span>
              {canRemove && removing?.seat === s.seat && (
                <span className={styles.undo} role="status">
                  sai em 5 s
                  <button type="button" className={styles.small} onClick={undoRemove}>desfazer</button>
                </span>
              )}
              {canRemove && removing?.seat !== s.seat && (
                <button type="button" className={styles.small} disabled={action.busy || !!removing} onClick={() => startRemove(s.seat, s.nickname)}>
                  remover
                </button>
              )}
              {phase === 'paused' && (
                <button type="button" className={styles.small} disabled={action.busy} onClick={() => action.run({ c: 'handover', seat: s.seat })}>
                  trocar aparelho
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {phase === 'paused' && session.pause && <p className={styles.note}>{pauseCopy(session, now, UI.pt).reason} {pauseCopy(session, now, UI.pt).next}</p>}

      {ops.handover && phase === 'paused' && (
        <div className={styles.handover}>
          <div className={styles.handoverQr} dangerouslySetInnerHTML={{ __html: handoverQr }} />
          <div>
            <p><strong>Novo celular para a vaga {['A', 'B', 'C'][ops.handover.seat]}</strong></p>
            <p>Leia o QR com o aparelho novo, ou abra {publicOrigin ? new URL(publicOrigin).host : ''}/play e digite o código <strong className={styles.code}>{ops.handover.code}</strong>. Vale uma vez, por 2 minutos. O aparelho antigo perde o acesso.</p>
          </div>
        </div>
      )}

      {session.award?.status === 'pending' && session.result && (
        <AwardCheck session={session} action={action} />
      )}

      <div className={styles.actions}>
        {phase === 'lobby' && (
          <button type="button" className={styles.primary} disabled={!lockable || action.busy} onClick={() => action.run({ c: 'lock' }, 'Grupo fechado. Votação aberta.')}>
            fechar grupo e abrir votação
          </button>
        )}
        {['voting', 'ready', 'preparing', 'active', 'reveal'].includes(phase) && (
          <button type="button" className={styles.secondary} disabled={action.busy} onClick={() => action.run({ c: 'pause' }, 'Partida pausada.')}>
            pausar
          </button>
        )}
        {phase === 'paused' && (
          <button type="button" className={styles.primary} disabled={action.busy} onClick={() => action.run({ c: 'resume' }, 'Retomando.')}>
            retomar
          </button>
        )}
        {(terminal || phase === 'result') && (
          <button type="button" className={styles.primary} disabled={action.busy} onClick={() => action.run({ c: 'open-session' }, 'Nova rodada aberta. O QR novo está no palco.')}>
            abrir próxima rodada
          </button>
        )}
        {!terminal && phase !== 'result' && phase !== 'award' && (
          confirmCancel ? (
            <span className={styles.confirm}>
              <span>Cancelar a rodada? Ninguém vence{session.prize.mode === 'prized' ? ' e o alfajor reservado volta ao estoque' : ''}.</span>
              <button type="button" className={styles.danger} onClick={() => { setConfirmCancel(false); action.run({ c: 'cancel' }, 'Rodada cancelada.'); }}>Cancelar rodada</button>
              <button type="button" className={styles.small} onClick={() => setConfirmCancel(false)}>Continuar rodada</button>
            </span>
          ) : (
            <button type="button" className={styles.textButton} onClick={() => setConfirmCancel(true)}>cancelar rodada</button>
          )
        )}
      </div>
    </section>
  );
}

function AwardCheck({ session, action }: { session: SessionView; action: ReturnType<typeof useAction> }) {
  const [declining, setDeclining] = useState(false);
  const [closing, setClosing] = useState(false);
  const award = session.award!;
  const winner = session.seats.find((s) => s.seat === session.result!.winnerSeat)!;
  return (
    <div className={styles.award}>
      <p className={styles.awardTitle}>Conferir e entregar</p>
      <p className={styles.awardWho}>
        <Marker seat={winner.seat} size={32} /> {winner.nickname}
      </p>
      <p>
        No celular de quem venceu deve aparecer o código <strong className={styles.code}>{award.checkCode}</strong>, com o relógio andando. Confira no aparelho, não numa foto.
      </p>
      {declining ? (
        <div className={styles.reasons}>
          <p>Motivo (a vitória continua registrada; o prêmio não passa para ninguém):</p>
          {DECLINE_REASONS.map((r) => (
            <button key={r} type="button" className={styles.small} onClick={() => action.run({ c: 'decline', resultId: award.resultId, reason: r }, 'Prêmio não entregue. Unidade devolvida ao estoque.')}>
              {r}
            </button>
          ))}
          <button type="button" className={styles.textButton} onClick={() => setDeclining(false)}>voltar</button>
        </div>
      ) : closing ? (
        <div className={styles.reasons}>
          <p>Encerrar sem entregar? A vitória continua registrada e a unidade volta ao estoque. Não dá para desfazer.</p>
          <button type="button" className={styles.danger} onClick={() => { setClosing(false); action.run({ c: 'not-collected', resultId: award.resultId }, 'Marcado como não retirado.'); }}>Encerrar sem entregar</button>
          <button type="button" className={styles.small} onClick={() => setClosing(false)}>Voltar</button>
        </div>
      ) : (
        <>
          <div className={styles.awardActions}>
            <button type="button" className={styles.primary} disabled={action.busy} onClick={() => action.run({ c: 'deliver', resultId: award.resultId }, 'Entrega registrada. Estoque atualizado.')}>
              alfajor entregue
            </button>
          </div>
          {/* The exits sit apart from the main action, so a hurried tap lands on delivery. */}
          <div className={styles.awardExits}>
            <button type="button" className={styles.small} onClick={() => setDeclining(true)}>não elegível</button>
            <button type="button" className={styles.small} onClick={() => setClosing(true)}>não retirado</button>
          </div>
        </>
      )}
    </div>
  );
}

/** The shared screen speaks one language per round; phones each choose their own. */
function StageLanguage({ lang, locked, action }: { lang: string; locked: boolean; action: ReturnType<typeof useAction> }) {
  return (
    <section className={styles.block} aria-labelledby="lang-title">
      <div className={styles.blockHead}>
        <h2 id="lang-title" className={styles.blockTitle}>idioma do palco</h2>
      </div>
      <div className={styles.actions} role="radiogroup" aria-label="idioma do palco">
        {LANGS.map((l) => (
          <button key={l} type="button" role="radio" aria-checked={l === lang} className={l === lang ? styles.primary : styles.secondary} disabled={locked} onClick={() => action.run({ c: 'set-lang', lang: l }, `Palco em ${LANG_NAME[l]}.`)}>
            {LANG_NAME[l]}
          </button>
        ))}
      </div>
      <p className={styles.note}>{locked ? 'Durante a partida o palco não troca de idioma. Mude entre rodadas.' : 'Cada celular escolhe o próprio idioma na entrada; isto muda só o notebook.'}</p>
    </section>
  );
}

function Stock({ ops, action }: { ops: OpsExtras; action: ReturnType<typeof useAction> }) {
  const [value, setValue] = useState(String(ops.stock.physical));
  useEffect(() => setValue(String(ops.stock.physical)), [ops.stock.physical]);
  return (
    <section className={styles.block} aria-labelledby="stock-title">
      <div className={styles.blockHead}>
        <h2 id="stock-title" className={styles.blockTitle}>alfajores</h2>
      </div>
      <dl className={styles.facts}>
        <div><dt>na barraca</dt><dd>{ops.stock.physical}</dd></div>
        <div><dt>reservados</dt><dd>{ops.stock.reserved}</dd></div>
        <div><dt>livres para prêmio</dt><dd>{ops.stock.available}</dd></div>
      </dl>
      <form className={styles.stockForm} onSubmit={(e) => { e.preventDefault(); action.run({ c: 'set-stock', physical: Number(value) }, 'Estoque atualizado.'); }}>
        <label htmlFor="stock">quantidade real na barraca</label>
        <input id="stock" type="number" min={0} inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} />
        <button type="submit" className={styles.secondary}>salvar</button>
      </form>
      <label className={styles.toggle}>
        <input type="checkbox" checked={ops.stock.prizeEnabled} onChange={(e) => action.run({ c: 'set-prize', enabled: e.target.checked }, e.target.checked ? 'Rodadas novas valem prêmio.' : 'Rodadas novas sem prêmio.')} />
        rodadas novas valem prêmio
      </label>
      <p className={styles.note}>A mudança vale para rodadas ainda na entrada; um grupo já fechado mantém o que foi anunciado.</p>
    </section>
  );
}

function EarlierAwards({ awards, currentResultId, action }: { awards: PendingAwardView[]; currentResultId?: string; action: ReturnType<typeof useAction> }) {
  const [closing, setClosing] = useState<string | null>(null);
  const pending = awards.filter((a) => a.status === 'pending' && a.resultId !== currentResultId);
  if (!pending.length) return null;
  return (
    <section className={styles.block} aria-labelledby="earlier-title">
      <h2 id="earlier-title" className={styles.blockTitle}>prêmios pendentes de rodadas anteriores</h2>
      <ul className={styles.list}>
        {pending.map((a) => (
          <li key={a.resultId}>
            <span>{a.winnerLabel} · código <strong>{a.checkCode}</strong>{a.fromEarlierRun ? ' · antes do reinício do servidor' : ''}</span>
            {closing === a.resultId ? (
              <span className={styles.awardActions}>
                <button type="button" className={styles.danger} onClick={() => { setClosing(null); action.run({ c: 'not-collected', resultId: a.resultId }, 'Marcado como não retirado.'); }}>Encerrar sem entregar</button>
                <button type="button" className={styles.small} onClick={() => setClosing(null)}>Voltar</button>
              </span>
            ) : (
              <span className={styles.awardActions}>
                <button type="button" className={styles.small} onClick={() => action.run({ c: 'deliver', resultId: a.resultId }, 'Entrega registrada.')}>entregue</button>
                <button type="button" className={styles.small} onClick={() => setClosing(a.resultId)}>não retirado</button>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
