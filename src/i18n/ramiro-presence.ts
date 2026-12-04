import type { RamiroAct } from '../art/Ramiro.tsx';
import type { Lang } from './lang.tsx';

/**
 * Idle performances are deliberately separate from the referee's event cues.
 * They never read guesses, reveal answers, or speak during a timed challenge.
 * One introduction plus at most two unprompted asides per stable scene.
 * Spanish in a non-Spanish line is marked with *...* for SpeechText.
 * French copy is provisional until native editorial review.
 */
export type PresencePlace = 'home' | 'pairing' | 'stage-empty' | 'stage-one' | 'stage-pair' | 'phone-one' | 'phone-pair';
export type HomeTopic = 'create' | 'code' | 'stage';
export interface Aside { line: string; act: RamiroAct }

export const ASIDES: Record<PresencePlace, Record<Lang, readonly Aside[]>> = {
  home: {
    pt: [
      { act: 'welcome', line: 'sou ramiro migas. confeiteiro espanhol e, segundo minha tia, um homem que fala até com a cobertura dos bolos. *mucho gusto*.' },
      { act: 'doubt', line: 'já fui entrevistado por uma televisão espanhola. quer dizer, era meu primo filmando na vertical.' },
      { act: 'idea', line: 'me pediram para explicar o jogo em quinze segundos. comecei pela história do meu primeiro avental. fui interrompido.' },
    ],
    es: [
      { act: 'welcome', line: 'soy ramiro migas, pastelero y, según mi tía, un hombre que habla hasta con el merengue. encantado.' },
      { act: 'doubt', line: 'una vez me entrevistó la televisión. bueno, era mi primo grabando con el móvil en vertical.' },
      { act: 'idea', line: 'me pidieron explicar el juego en quince segundos. empecé por mi primer delantal. me cortaron.' },
    ],
    en: [
      { act: 'welcome', line: "i'm ramiro migas. spanish pastry chef, professional storyteller, unreliable witness to my own stories. *mucho gusto*." },
      { act: 'doubt', line: 'i was once interviewed on television. well, my cousin filmed me vertically. close enough.' },
      { act: 'idea', line: 'they asked for a fifteen-second explanation. i began with my first apron. they stopped me.' },
    ],
    fr: [
      { act: 'welcome', line: 'moi, c’est ramiro migas. pâtissier espagnol et, selon ma tante, incapable de me taire devant une meringue.' },
      { act: 'doubt', line: 'la télévision m’a déjà interviewé. enfin, mon cousin me filmait à la verticale.' },
      { act: 'idea', line: 'on m’a donné quinze secondes pour expliquer. j’ai commencé par mon premier tablier. on m’a arrêté.' },
    ],
  },
  pairing: {
    pt: [
      { act: 'welcome', line: 'esta é a entrada da minha confeitaria. o QR code foi promovido a porteiro sem me consultar.' },
      { act: 'doubt', line: 'tive uma sala de visitas em madri. cabiam três pessoas e uma história de quarenta minutos.' },
      { act: 'hint', line: 'o celular abre a sala. a tela grande só acompanha. eu supervisiono, com autoridade absolutamente decorativa.' },
    ],
    es: [
      { act: 'welcome', line: 'esta es la entrada de mi pastelería. han ascendido al código QR a portero sin consultarme.' },
      { act: 'doubt', line: 'tuve una salita en madrid. cabían tres personas y una historia de cuarenta minutos.' },
      { act: 'hint', line: 'el móvil abre la sala. esta pantalla acompaña. yo superviso, sin autoridad alguna.' },
    ],
    en: [
      { act: 'welcome', line: 'welcome to my pastry shop. the QR code was made doorman without consulting me.' },
      { act: 'doubt', line: 'my sitting room in madrid held three people and a forty-minute story. just.' },
      { act: 'hint', line: 'the phone opens a room. this screen watches. i supervise with entirely ornamental authority.' },
    ],
    fr: [
      { act: 'welcome', line: 'bienvenue dans ma pâtisserie. le QR code a été nommé portier sans me consulter.' },
      { act: 'doubt', line: 'mon salon à madrid accueillait trois personnes et une histoire de quarante minutes.' },
      { act: 'hint', line: 'le téléphone ouvre la salle, cet écran accompagne. moi, je surveille, à titre purement décoratif.' },
    ],
  },
  'stage-empty': {
    pt: [
      { act: 'suspense', line: 'a vitrine pediu uma plateia. respondi que tinha feito divulgação. foi um cartaz na geladeira.' },
      { act: 'doubt', line: 'se ninguém chegar, eu jogo contra o balcão. já perdi duas vezes, mas ele conhece as regras.' },
    ],
    es: [
      { act: 'suspense', line: 'la vitrina quiere público. le he dicho que hice publicidad. un cartel en mi nevera.' },
      { act: 'doubt', line: 'si no viene nadie, juego contra el mostrador. ya me ha ganado dos veces.' },
    ],
    en: [
      { act: 'suspense', line: 'the display case asked for an audience. i said i had advertised. one note on my fridge.' },
      { act: 'doubt', line: 'if no one comes, i play the counter. it has beaten me twice, but it knows the rules.' },
    ],
    fr: [
      { act: 'suspense', line: 'la vitrine réclame du public. je lui ai parlé de ma publicité : un mot sur le frigo.' },
      { act: 'doubt', line: 'sans visiteurs, je jouerai contre le comptoir. il m’a déjà battu deux fois.' },
    ],
  },
  'stage-one': {
    pt: [
      { act: 'idea', line: 'já temos uma pessoa. minha história precisa de mais uma testemunha. por razões jurídicas, claro.' },
      { act: 'wait', line: 'pode convidar alguém. prometo não contar a história do meu primeiro avental. de novo.' },
    ],
    es: [
      { act: 'idea', line: 'ya tenemos a alguien. para mi historia falta otro testigo. por motivos legales, claro.' },
      { act: 'wait', line: 'puedes invitar a alguien. prometo no contar lo de mi primer delantal. otra vez.' },
    ],
    en: [
      { act: 'idea', line: 'one guest already. my story needs another witness. for legal reasons, naturally.' },
      { act: 'wait', line: 'invite someone else. i promise not to tell the story of my first apron. again.' },
    ],
    fr: [
      { act: 'idea', line: 'une personne déjà. pour mon histoire, il manque un témoin. pour des raisons juridiques.' },
      { act: 'wait', line: 'invitez quelqu’un. promis, je ne raconterai pas mon premier tablier. encore une fois.' },
    ],
  },
  'stage-pair': {
    pt: [
      { act: 'approve', line: 'duas pessoas. já é mais público do que tive na estreia do meu número com um pão de ló.' },
      { act: 'doubt', line: 'tudo pronto para começar. minha assessora disse para falar menos. não tenho assessora.' },
    ],
    es: [
      { act: 'approve', line: 'dos personas. más público que en mi estreno con aquel bizcocho.' },
      { act: 'doubt', line: 'todo listo para empezar. mi asesora dice que hable menos. no tengo asesora.' },
    ],
    en: [
      { act: 'approve', line: 'two guests. a larger audience than my sponge-cake premiere ever had.' },
      { act: 'doubt', line: 'ready when you are. my publicist says to speak less. i do not have a publicist.' },
    ],
    fr: [
      { act: 'approve', line: 'deux personnes. plus de public que lors de ma première avec un gâteau.' },
      { act: 'doubt', line: 'tout est prêt. mon attachée de presse me conseille de me taire. elle n’existe pas.' },
    ],
  },
  'phone-one': {
    pt: [
      { act: 'suspense', line: 'o convite está aí. eu chamaria meus primos, mas eles sabem todos os meus truques.' },
      { act: 'wait', line: 'enquanto chega companhia, vou conferir o glacê. é assim que chamo minha ansiedade.' },
    ],
    es: [
      { act: 'suspense', line: 'ahí tienes la invitación. llamaría a mis primos, pero conocen todos mis trucos.' },
      { act: 'wait', line: 'mientras llega alguien, revisaré el glaseado. así llamo yo a mis nervios.' },
    ],
    en: [
      { act: 'suspense', line: 'the invitation is right there. i would call my cousins, but they know all my tricks.' },
      { act: 'wait', line: 'while we wait, i shall check the icing. that is what i call my nerves.' },
    ],
    fr: [
      { act: 'suspense', line: 'l’invitation est là. j’appellerais mes cousins, mais ils connaissent toutes mes astuces.' },
      { act: 'wait', line: 'en attendant, je vérifie le glaçage. c’est mon petit nom pour le trac.' },
    ],
  },
  'phone-pair': {
    pt: [
      { act: 'approve', line: 'a mesa já pode começar. eu daria um discurso, mas me tiraram o microfone preventivamente.' },
      { act: 'wait', line: 'se vier uma terceira pessoa, prometo não passar cola. *palabra de pastelero*.' },
    ],
    es: [
      { act: 'approve', line: 'ya podéis empezar. iba a dar un discurso, pero me han quitado el micrófono por precaución.' },
      { act: 'wait', line: 'si llega alguien más, prometo no soplar respuestas. palabra de pastelero.' },
    ],
    en: [
      { act: 'approve', line: 'you can start now. i had a speech prepared, but they confiscated my microphone.' },
      { act: 'wait', line: 'if a third guest arrives, i promise not to whisper answers. *palabra de pastelero*.' },
    ],
    fr: [
      { act: 'approve', line: 'vous pouvez commencer. j’avais prévu un discours, mais on a confisqué mon micro.' },
      { act: 'wait', line: 'si quelqu’un arrive encore, promis, je ne soufflerai aucune réponse.' },
    ],
  },
};

export const HOME_TOPICS: Record<HomeTopic, Aside> = {
  create: { act: 'idea', line: 'criar uma sala. eu propus «inaugurar o império», mas perdi a votação.' },
  code: { act: 'doubt', line: 'um código secreto. nem meu confeiteiro assistente sabe onde guardo a receita. não tenho assistente.' },
  stage: { act: 'approve', line: 'tela grande. finalmente uma escala adequada para a minha entrada triunfal.' },
};

export function idleCue(place: PresencePlace, lang: Lang, index: number): Aside | null {
  return ASIDES[place][lang][index] ?? null;
}
