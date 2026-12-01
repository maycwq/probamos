import { type ChangeEvent, useEffect, useRef, useState } from 'react';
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
import { teamLink, useSettleStaffAccess, useStaffAccess } from '../ui/useStaffAccess.ts';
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
  const access = useStaffAccess();
  const station = useStation('ops', access.hello, { onDevice: access.onDevice });
  const view = station.view;
  useSettleStaffAccess(access, view);
  const now = useServerClock(station.serverNow, 500);
  const action = useAction(station.send);

  useEffect(() => {
    document.title = '¿probamos? · equipe';
  }, []);

  if (!access.hasWayIn || view?.denied) {
    return (
      <KeyGate
        surface="equipe"
        denied={!!view?.denied && !!access.key}
        linkFailed={!!view?.linkFailed}
        onKey={(k) => { access.enterKey(k); window.setTimeout(station.rehello, 0); }}
      />
    );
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

      <TableStart enabled={session?.selfStart ?? true} action={action} />
      <Team ops={ops} publicOrigin={view.publicOrigin} action={action} />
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

/**
 * Staff phones are paired by QR, never by typing the station key: a phone already
 * in the team shows a single-use QR (2 minutes) that the new phone reads. Each phone
 * can be removed on its own if it is lost.
 */
/**
 * The team: one link brings a phone (to this screen) or the stage notebook in, with
 * nothing to type. It never expires, so nobody is locked out on the day; if it
 * leaks, "trocar link" stops it. Each device can be removed on its own.
 */
function Team({ ops, publicOrigin, action }: { ops: OpsExtras; publicOrigin?: string; action: ReturnType<typeof useAction> }) {
  const [qr, setQr] = useState('');
  const [showQr, setShowQr] = useState(false);
  const [note, setNote] = useState('');
  const [removing, setRemoving] = useState<string | null>(null);
  const [replacing, setReplacing] = useState(false);
  const link = publicOrigin ? teamLink(publicOrigin, ops.teamCode) : '';
  const canShare = typeof navigator.share === 'function';
  useEffect(() => {
    if (!showQr || !link) return setQr('');
    QRCode.toString(link, { type: 'svg', margin: 0, color: { dark: '#351E30', light: '#0000' } }).then(setQr);
  }, [showQr, link]);
  useEffect(() => {
    if (!note) return;
    const id = window.setTimeout(() => setNote(''), 4000);
    return () => window.clearTimeout(id);
  }, [note]);
  const share = async () => {
    if (canShare) {
      await navigator.share({ title: '¿probamos? · equipe', text: 'Link da equipe ¿probamos?: no celular abre a tela da equipe, no notebook abre o palco.', url: link }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      setNote('Link copiado.');
    } catch {
      setNote(link);
    }
  };
  return (
    <section className={styles.block} aria-labelledby="team-title">
      <h2 id="team-title" className={styles.blockTitle}>equipe</h2>
      <p className={styles.note}>Quem abre o link da equipe entra sem digitar nada: no celular, nesta tela; no notebook, no palco. Mande só para a equipe.</p>
      <div className={styles.actions}>
        <button type="button" className={styles.secondary} disabled={!link} onClick={share}>{canShare ? 'compartilhar link' : 'copiar link'}</button>
        <button type="button" className={styles.secondary} disabled={!link} aria-pressed={showQr} onClick={() => setShowQr((v) => !v)}>{showQr ? 'esconder QR' : 'mostrar QR'}</button>
      </div>
      {note && <p className={styles.note} role="status">{note}</p>}
      {showQr && qr && (
        <div className={styles.handover}>
          <div className={styles.handoverQr} role="img" aria-label="QR do link da equipe" dangerouslySetInnerHTML={{ __html: qr }} />
          <p>Quem é da equipe lê com a câmera do celular e já entra. Esconda depois, para nenhum visitante ler.</p>
        </div>
      )}
      {ops.devices.length > 0 && (
        <ul className={styles.list}>
          {ops.devices.map((d) => (
            <li key={d.deviceId}>
              <span>{d.label}{d.current ? ' · este aparelho' : ''}</span>
              {removing === d.deviceId ? (
                <span className={styles.awardActions}>
                  <button type="button" className={styles.danger} onClick={() => { setRemoving(null); action.run({ c: 'revoke-device', deviceId: d.deviceId }, `${d.label} saiu da equipe.`); }}>Remover acesso</button>
                  <button type="button" className={styles.small} onClick={() => setRemoving(null)}>Manter</button>
                </span>
              ) : (
                <button type="button" className={styles.small} onClick={() => setRemoving(d.deviceId)}>remover</button>
              )}
            </li>
          ))}
        </ul>
      )}
      {replacing ? (
        <span className={styles.confirm}>
          <span>Trocar o link? O atual para de funcionar; quem já entrou continua.</span>
          <button type="button" className={styles.danger} onClick={() => { setReplacing(false); action.run({ c: 'replace-team-link' }, 'Link trocado. Mande o novo a quem ainda vai entrar.'); }}>Trocar o link</button>
          <button type="button" className={styles.small} onClick={() => setReplacing(false)}>Manter</button>
        </span>
      ) : (
        <button type="button" className={styles.textButton} onClick={() => setReplacing(true)}>o link vazou? trocar link</button>
      )}
    </section>
  );
}

/** Whether the table starts a round itself; off, only "fechar grupo" starts it. */
/**
 * A switch whose truth lives on the server. It moves when tapped, not a round
 * trip later, and goes back if the server refuses.
 */
function useSwitch(saved: boolean, set: (on: boolean) => Promise<Reply>) {
  const [asked, setAsked] = useState<boolean | null>(null);
  useEffect(() => setAsked(null), [saved]);
  return {
    checked: asked ?? saved,
    onChange: async (e: ChangeEvent<HTMLInputElement>) => {
      const on = e.target.checked;
      setAsked(on);
      if (!(await set(on)).ok) setAsked(null);
    },
  };
}

function TableStart({ enabled: saved, action }: { enabled: boolean; action: ReturnType<typeof useAction> }) {
  const toggle = useSwitch(saved, (on) => action.run({ c: 'set-self-start', enabled: on }, on ? 'A mesa começa sozinha.' : 'Só a equipe começa as rodadas.'));
  const enabled = toggle.checked;
  return (
    <section className={styles.block} aria-labelledby="start-title">
      <h2 id="start-title" className={styles.blockTitle}>início da rodada</h2>
      <label className={styles.toggle}>
        <input type="checkbox" {...toggle} />
        a mesa começa sozinha
      </label>
      <p className={styles.note}>{enabled ? 'Com 3 lugares ocupados a rodada começa; com 2, qualquer celular pode tocar em “começar”.' : 'A rodada só começa quando a equipe tocar em “fechar grupo e abrir votação”.'}</p>
    </section>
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
  const prizeSwitch = useSwitch(ops.stock.prizeEnabled, (on) => action.run({ c: 'set-prize', enabled: on }, on ? 'Rodadas novas valem prêmio.' : 'Rodadas novas sem prêmio.'));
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
      {/* Counting one by one is the common case: −1 and +1 save at once, and undo each other. */}
      <div className={styles.stepper} role="group" aria-label="ajustar o estoque">
        <button type="button" className={styles.secondary} disabled={action.busy || ops.stock.physical === 0} onClick={() => action.run({ c: 'set-stock', physical: ops.stock.physical - 1 }, `Na barraca: ${ops.stock.physical - 1}.`)} aria-label="tirar um alfajor">−1</button>
        <button type="button" className={styles.secondary} disabled={action.busy} onClick={() => action.run({ c: 'set-stock', physical: ops.stock.physical + 1 }, `Na barraca: ${ops.stock.physical + 1}.`)} aria-label="pôr um alfajor">+1</button>
      </div>
      <form className={styles.stockForm} onSubmit={(e) => { e.preventDefault(); action.run({ c: 'set-stock', physical: Number(value) }, 'Estoque atualizado.'); }}>
        <label htmlFor="stock">contei na barraca</label>
        <input id="stock" type="number" min={0} inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} />
        <button type="submit" className={styles.secondary}>salvar</button>
      </form>
      {value !== String(ops.stock.physical) && <p className={styles.unsaved} role="status">{value || '—'} ainda não foi salvo; o estoque continua {ops.stock.physical}.</p>}
      <label className={styles.toggle}>
        <input type="checkbox" {...prizeSwitch} />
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
