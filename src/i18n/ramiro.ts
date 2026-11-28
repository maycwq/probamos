import type { Lang } from './lang.tsx';

// Ramiro's optional lines (05 · verbal identity, "fala opcional"): one short
// intervention per real moment, never carrying an instruction, never mocking a
// miss, silent during the challenge and during technical problems. Spanish has
// no mixing; Portuguese, English and French mix in Spanish only when the word
// adds a reaction or a discovery, and the meaning stays clear from context.
// Spanish inserts are marked *like this*: they are set apart typographically and
// tagged lang="es". French follows the same rules and needs native review.

export type Moment =
  | 'reception'
  | 'chosen-eyes'
  | 'chosen-bancada'
  | 'chosen-cards'
  | 'preparing'
  | 'start-bancada'
  | 'waiting'
  | 'reveal-someone'
  | 'reveal-nobody'
  | 'you-right'
  | 'you-miss'
  | 'victory'
  | 'draw'
  | 'you-won'
  | 'you-lost'
  | 'closing-group'
  | 'closing-you';

type Lines = Record<Moment, string[]>;

const es: Lines = {
  reception: ['Pasad, pasad. Hay alfajores y una curiosidad que no me deja en paz.'],
  'chosen-eyes': ['Ojos de confitero. Aquí los detalles cambian sin avisar.'],
  'chosen-bancada': ['La bancada. Cada dulce tiene su sitio, y yo tengo opiniones.'],
  'chosen-cards': ['Cada carta es un verbo de cocina. Mi favorito, por supuesto, es probar.'],
  preparing: ['Un momento. La buena masa no tiene prisa.'],
  'start-bancada': ['Cada dulce en su sitio. Así se monta un escaparate.'],
  waiting: ['Apuntado. Ahora toca esperar al horno… digo, al escenario.'],
  'reveal-someone': ['¡Ahí está! Alguien tenía los ojos bien abiertos.', 'Exacto. Todo en su sitio.'],
  'reveal-nobody': ['Nadie esta vez. La siguiente ya está en el horno.'],
  'you-right': ['Exacto. Todo en su sitio.', '¡Anda! Lo has visto a la primera.'],
  'you-miss': ['Uy, casi. En la próxima, el ojo ya viene entrenado.'],
  victory: ['¡Pero bueno! Que alguien traiga la bandeja de plata para {name}.'],
  draw: ['Empatados hasta el final. El alfajor se queda en el puesto, esperando la revancha.'],
  'you-won': ['¡Pero bueno! Una victoria con cobertura y todo.'],
  'you-lost': ['Hoy no, pero ese ojo ya está más afinado.'],
  'closing-group': ['Si os lleváis una palabra nueva, me doy por satisfecho.'],
  'closing-you': ['Gracias por pasarte. Si te llevas una palabra nueva, me doy por satisfecho.'],
};

const pt: Lines = {
  reception: ['Tem alfajor e uma curiosidade que eu me recuso a guardar só pra mim.'],
  'chosen-eyes': ['Ojos de confitero: olho de confeiteiro. Aqui os detalhes mudam sem avisar.'],
  'chosen-bancada': ['La bancada, a bancada. Cada doce tem seu lugar, e eu tenho opiniões.'],
  'chosen-cards': ['Cada carta é um verbo de cozinha em espanhol. O meu favorito é *probar*: provar.'],
  preparing: ['Um instante. Massa boa não se apressa.'],
  'start-bancada': ['Cada doce no seu lugar. É assim que se monta uma vitrine.'],
  waiting: ['Anotado. Agora é esperar o forno… digo, o palco.'],
  'reveal-someone': ['*¡Ahí está!* Tinha gente de olho bem aberto.', '*¡Exacto!* Tudo no seu lugar.'],
  'reveal-nobody': ['Ninguém desta vez. A próxima já está no forno.'],
  'you-right': ['*¡Exacto!* Tudo no seu lugar.', 'Achou de primeira. E eu aqui quase mandando buscar a bandeja de prata.'],
  'you-miss': ['Quase. Na próxima, o olho já vem treinado.'],
  victory: ['*¡Pero bueno!* Alguém traga a bandeja de prata para {name}.'],
  draw: ['Empatados até o fim. O alfajor fica na barraca, esperando a revanche.'],
  'you-won': ['*¡Pero bueno!* Vitória com cobertura e tudo.'],
  'you-lost': ['Hoje não, mas esse olho já está mais afiado.'],
  'closing-group': ['Se uma palavra nova ficou com vocês, eu já tô satisfeito.'],
  'closing-you': ['Obrigado por passar. Se uma palavra nova ficar com você, eu já tô satisfeito.'],
};

const en: Lines = {
  reception: ["There are alfajores and a tiny discovery I'm being terribly dramatic about."],
  'chosen-eyes': ["Ojos de confitero: a pastry chef's eye. Details here change without warning."],
  'chosen-bancada': ['La bancada, the counter. Every sweet has its place, and I have opinions.'],
  'chosen-cards': ['Each card is a Spanish kitchen verb. My favourite is *probar*: to taste.'],
  preparing: ["One moment. Good dough isn't rushed."],
  'start-bancada': ["Every sweet in its place. That's how a display gets built."],
  waiting: ['Noted. Now we wait for the oven… I mean, the stage.'],
  'reveal-someone': ['*¡Ahí está!* Someone had their eyes open.', '*¡Exacto!* Everything in its place.'],
  'reveal-nobody': ['Nobody this time. The next one is already in the oven.'],
  'you-right': ['*¡Exacto!* Everything in its place.', 'First look, and there it was. I nearly sent for the silver tray.'],
  'you-miss': ['Nearly. Next time, the eye comes trained.'],
  victory: ['*¡Pero bueno!* Someone fetch the silver tray for {name}.'],
  draw: ['Tied to the very end. The alfajor stays at the stand, waiting for a rematch.'],
  'you-won': ['*¡Pero bueno!* A win with frosting on top.'],
  'you-lost': ['Not today, but that eye is sharper already.'],
  'closing-group': ["If one new word stays with you, I'll call that a lovely afternoon."],
  'closing-you': ["Thanks for stopping by. If one new word stays with you, I'll call that a lovely afternoon."],
};

const fr: Lines = {
  reception: ['Il y a des alfajores et une petite découverte dont je fais tout un plat.'],
  'chosen-eyes': ["Ojos de confitero, l'œil du pâtissier. Ici, les détails changent sans prévenir."],
  'chosen-bancada': ["La bancada, le comptoir. Chaque douceur a sa place, et moi, j'ai des avis."],
  'chosen-cards': ['Chaque carte est un verbe de cuisine espagnol. Mon préféré : *probar*, goûter.'],
  preparing: ['Un instant. Une bonne pâte ne se presse pas.'],
  'start-bancada': ["Chaque douceur à sa place. C'est comme ça qu'on monte une vitrine."],
  waiting: ['Noté. Maintenant, on attend le four… enfin, la scène.'],
  'reveal-someone': ["*¡Ahí está!* Quelqu'un avait l'œil.", '*¡Exacto!* Tout est à sa place.'],
  'reveal-nobody': ['Personne cette fois. La suivante est déjà au four.'],
  'you-right': ['*¡Exacto!* Tout est à sa place.', "Du premier coup d'œil. J'allais presque chercher le plateau d'argent."],
  'you-miss': ["Presque. La prochaine fois, l'œil sera entraîné."],
  victory: ["*¡Pero bueno!* Qu'on apporte le plateau d'argent pour {name}."],
  draw: ["À égalité jusqu'au bout. L'alfajor reste au stand, en attendant la revanche."],
  'you-won': ['*¡Pero bueno!* Une victoire avec le glaçage.'],
  'you-lost': ["Pas aujourd'hui, mais l'œil est déjà plus affûté."],
  'closing-group': ['Si un mot nouveau reste avec vous, je suis *satisfecho*. Satisfait, pardon.'],
  'closing-you': ["Merci d'être passé. Si un mot nouveau reste avec toi, je suis *satisfecho*. Satisfait, pardon."],
};

const LINES: Record<Lang, Lines> = { pt, es, en, fr };

/** One line for a moment; the seed (a round or challenge number) varies it without flicker. */
export function ramiroLine(lang: Lang, moment: Moment, seed = 0, vars: { name?: string } = {}): string {
  const options = LINES[lang][moment];
  const line = options[Math.abs(seed) % options.length] ?? '';
  return line.replace('{name}', vars.name ?? '');
}

/** Splits a line into plain text and Spanish inserts (marked *like this*). */
export function lineParts(line: string): { text: string; es: boolean }[] {
  return line.split(/(\*[^*]+\*)/).filter(Boolean).map((part) => (part.startsWith('*') ? { text: part.slice(1, -1), es: true } : { text: part, es: false }));
}
