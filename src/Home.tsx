import { useEffect, useRef, useState } from 'react';
import { RamiroRig } from './art/ramiro/RamiroRig.tsx';
import { Wordmark } from './art/Wordmark.tsx';
import { TastingCloche } from './art/scene/TastingCloche.tsx';
import { browserLang, isLang, LANG_NAME, LANG_TAG, LangProvider, LANGS, useT, type Lang } from './i18n/lang.tsx';
import { plainLine, type Topic } from './i18n/ramiro-mind.ts';
import { TASTING } from './i18n/tasting.ts';
import { phoneStorage } from './net/storage.ts';
import type { SweetId } from './shared/sweets.ts';
import { RadioGroup, radioTab } from './ui/RadioGroup.tsx';
import { Bubble } from './ui/Speech.tsx';
import { useRamiroTalk } from './ui/useRamiroTalk.ts';
import styles from './Home.module.css';

/** How long he keeps the name of a sweet in the air before going back to his own thoughts. */
const TASTE_MS = 7_500;

export function Home() {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = phoneStorage.lang();
    return isLang(saved) ? saved : browserLang();
  });
  const setLang = (next: Lang) => {
    setLangState(next);
    phoneStorage.setLang(next);
  };
  useEffect(() => {
    document.documentElement.lang = LANG_TAG[lang];
  }, [lang]);
  return <LangProvider lang={lang}><Shop key={lang} lang={lang} onLang={setLang} /></LangProvider>;
}

function Shop({ lang, onLang }: { lang: Lang; onLang: (lang: Lang) => void }) {
  const h = useT().home;
  const language = useT().language.label;
  // What was under the cover: his remark takes the bubble for a while.
  const [taste, setTaste] = useState<{ sweet: SweetId; n: number } | null>(null);
  useEffect(() => {
    if (!taste) return;
    const timer = window.setTimeout(() => setTaste(null), TASTE_MS);
    return () => window.clearTimeout(timer);
  }, [taste]);
  // The Ramiro of the drawing talks: he is the welcome pose, set where the poster had him and alive,
  // his bubble anchored to the scene; there is no second figure.
  const talk = useRamiroTalk({ pace: 'home', pool: 'home', surface: 'home', lang, scene: `home:${lang}`, base: { id: `home:invite:${lang}`, line: h.invite, act: 'welcome', intensity: 1 }, enabled: !taste });
  const dwell = useRef(0);
  // A card someone lingers on (not one they pass over) can make him think of something.
  const linger = (topic: Topic) => ({
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      window.clearTimeout(dwell.current);
      dwell.current = window.setTimeout(() => talk.say(topic), 400);
    },
    onPointerLeave: () => window.clearTimeout(dwell.current),
    onFocus: () => talk.say(topic),
  });
  const line = taste ? { id: `taste:${taste.n}`, line: TASTING[lang][taste.sweet] } : talk.performance;
  const link = (href: string, art: string, topic: Topic, title: string, text: string) => (
    <a href={href} {...linger(topic)}>
      <img className={styles.device} src={`/art/access/${art}.svg`} alt="" width="240" height="200" />
      <span><strong>{title}</strong>{text}</span>
      <img className={styles.arrow} src="/art/access/arrow.svg" alt="" width="36" height="36" />
    </a>
  );
  return (
    <main className={styles.home}>
      <div className={styles.hero}>
        <Wordmark className={styles.mark} />
        <h1>{h.title}</h1>
        <p>{h.text}</p>
      </div>
      <div className={styles.art}>
        <div className={styles.set} aria-hidden="true" />
        <RamiroRig act="welcome" temper="calm" look={taste ? -1 : 1} cue={taste ? { beat: 'nod', key: taste.n, delay: 200 } : null} talk={line?.line ? { line: line.line, delay: 120 } : null} className={styles.ramiro} />
        <div className={styles.counter} aria-hidden="true" />
        <Bubble intensity={1} eventId={line?.id} line={line?.line ?? ''} leaving={!taste && talk.leaving} tail="down-right" className={styles.bubble} delay={80} />
        <TastingCloche label={h.lift} className={styles.cloche} onTaste={(sweet) => setTaste((t) => ({ sweet, n: (t?.n ?? 0) + 1 }))} />
        <p className="visually-hidden" role="status">{taste ? plainLine(TASTING[lang][taste.sweet]) : ''}</p>
      </div>
      <nav className={styles.links} aria-label={h.nav}>
        {link('/play?nova', 'criar-sala', 'create', h.create, h.createText)}
        {link('/play', 'codigo', 'join', h.join, h.joinText)}
        {link('/stage', 'tela-grande', 'stage', h.screen, h.screenText)}
      </nav>
      {/* A small sign by the door: the four languages, each named in itself. */}
      <RadioGroup className={styles.languages} aria-label={language}>
        {LANGS.map((l) => (
          <button key={l} type="button" role="radio" aria-checked={l === lang} tabIndex={radioTab(l === lang, true, false)} aria-label={LANG_NAME[l]} lang={LANG_TAG[l]} onClick={() => onLang(l)}>{l}</button>
        ))}
      </RadioGroup>
    </main>
  );
}
