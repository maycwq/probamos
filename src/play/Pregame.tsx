import { useState } from 'react';
import { Marker } from '../art/Marker.tsx';
import { GAMES, listNames } from '../copy.ts';
import { checkNickname, NICKNAME_MESSAGES } from '../shared/nickname.ts';
import type { Command, Reply, SessionView, YouView } from '../shared/protocol.ts';
import { GAME_IDS } from '../shared/rules.ts';
import { MARKERS } from '../shared/seats.ts';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import styles from './phone.module.css';
import pre from './Pregame.module.css';

type Send = (c: Command) => Promise<Reply>;

export function Lobby({ session, you, send }: { session: SessionView; you: YouView; send: Send }) {
  const [editing, setEditing] = useState(!!you.nicknameNotice);
  const [value, setValue] = useState(you.nicknameNotice ? '' : you.nickname);
  const [error, setError] = useState('');
  const others = session.seats.filter((s) => s.participantId !== you.participantId);

  return (
    <main className={styles.screen}>
      <div className={pre.seat}>
        <Marker seat={you.seat} size={72} />
        <div>
          <h1 className={styles.title}>Você está na mesa.</h1>
          <p className={styles.text}>No palco, você é {MARKERS[you.seat].letter}: {you.nickname}.</p>
        </div>
      </div>
      {you.nicknameNotice && (
        <p className={pre.notice} role="status">
          {you.nicknameNotice === 'duplicate' ? 'Esse apelido já estava na mesa' : 'Esse apelido não pôde ser usado'}, então você entrou como “{you.nickname}”. Dá para trocar antes do grupo fechar.
        </p>
      )}
      {editing ? (
        <form
          className={styles.field}
          onSubmit={async (e) => {
            e.preventDefault();
            const check = checkNickname(value);
            if (!check.ok) return setError(NICKNAME_MESSAGES[check.problem!]);
            const reply = await send({ c: 'rename', nickname: check.display });
            if (!reply.ok) return setError(reply.message ?? 'Não deu para trocar.');
            setError('');
            setEditing(false);
          }}
        >
          <label className={styles.label} htmlFor="rename">novo apelido</label>
          <input id="rename" className={styles.input} value={value} onChange={(e) => setValue(e.target.value)} autoFocus aria-invalid={error ? true : undefined} />
          {error && <p className={styles.error} role="alert">{error}</p>}
          <div className={pre.row}>
            <button type="submit" className={styles.secondary}>salvar</button>
            <button type="button" className={styles.textButton} onClick={() => setEditing(false)}>cancelar</button>
          </div>
        </form>
      ) : (
        <button type="button" className={`${styles.textButton} ${pre.start}`} onClick={() => setEditing(true)}>
          trocar apelido
        </button>
      )}
      <section className={pre.table} aria-label="mesa">
        <p className={styles.label}>na mesa com você</p>
        {others.length === 0 ? (
          <p className={styles.quiet}>Ninguém ainda. São precisas pelo menos duas pessoas.</p>
        ) : (
          <ul className={pre.people}>
            {others.map((s) => (
              <li key={s.seat}>
                <Marker seat={s.seat} size={32} />
                <span>{s.nickname}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className={styles.quiet} role="status">
        Quando todos estiverem aqui, a equipe fecha o grupo e a votação começa.
      </p>
    </main>
  );
}

export function Voting({ session, you, now, send }: { session: SessionView; you: YouView; now: number; send: Send }) {
  const vote = session.vote!;
  const [pending, setPending] = useState<string | null>(null);
  const waiting = session.seats.filter((s) => !s.voted).map((s) => s.nickname);
  return (
    <main className={styles.screen}>
      <div className={pre.headline}>
        <h1 className={styles.titleSmall}>Qual jogo vocês querem?</h1>
        <TimeLeft now={now} endsAt={vote.deadlineAt} total={session.timings.voteWindow} label="votação" />
      </div>
      <div className={pre.options} role="radiogroup" aria-label="jogos">
        {GAME_IDS.map((game) => {
          const copy = GAMES[game];
          const eligible = vote.eligible.includes(game);
          const chosen = (pending ?? you.vote) === game;
          return (
            <button
              key={game}
              type="button"
              role="radio"
              aria-checked={chosen}
              disabled={!eligible}
              className={pre.option}
              data-surface={copy.surface}
              onClick={async () => {
                setPending(game);
                await send({ c: 'vote', gameId: game });
                setPending(null);
              }}
            >
              <span className={pre.optionVerb}>{copy.verb}</span>
              <span className={pre.optionName}>{copy.name}</span>
              <span className={pre.optionState}>{!eligible ? 'em preparação' : chosen ? (pending ? 'registrando…' : 'seu voto') : ''}</span>
            </button>
          );
        })}
      </div>
      <p className={styles.quiet} role="status">
        {you.vote ? 'Pode trocar até a votação fechar.' : 'Seu voto fica secreto até todos votarem.'}
        {waiting.length > 0 && you.vote ? ` Falta ${listNames(waiting)}.` : ''}
      </p>
    </main>
  );
}

export function ReadyCheck({ session, you, now, send }: { session: SessionView; you: YouView; now: number; send: Send }) {
  const game = session.game!;
  const copy = GAMES[game];
  const mine = session.seats.find((s) => s.participantId === you.participantId);
  const waiting = session.seats.filter((s) => !s.ready && s.participantId !== you.participantId).map((s) => s.nickname);
  const [busy, setBusy] = useState(false);
  return (
    <main className={styles.screen}>
      <p className={styles.kicker}>{session.vote?.drawn ? 'escolhido no sorteio entre os empatados' : 'o grupo escolheu'}</p>
      <h1 className={styles.title}>{copy.name}</h1>
      <p className={styles.text}>{copy.howTo}</p>
      <p className={styles.quiet}>
        {copy.rounds(session.rounds ?? 0)} · {copy.scoring}
      </p>
      {session.readyDeadlineAt && <TimeLeft now={now} endsAt={session.readyDeadlineAt} total={session.timings.readyTimeout} label="confirmação" />}
      <div className={styles.actions}>
        {mine?.ready ? (
          <p className={pre.done} role="status">
            Pronto. {waiting.length ? `Esperando ${listNames(waiting)}.` : 'Começando…'}
          </p>
        ) : (
          <button
            type="button"
            className={styles.primary}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await send({ c: 'ready' });
              setBusy(false);
            }}
          >
            estou pronto
          </button>
        )}
      </div>
    </main>
  );
}
