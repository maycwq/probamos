import type { Lang } from './lang.tsx';
import type { SweetId } from '../shared/sweets.ts';

/**
 * The home's cover: lift it and one of the twelve sweets is there, with its name, its
 * country and one remark of Ramiro's. The name and the country are facts (shared/sweets.ts);
 * the remark is only his opinion, and never a claim about the recipe. Marks as in
 * ramiro-talk.ts. French is a proposed adaptation pending native review.
 */
export const TASTING: Record<Lang, Record<SweetId, string>> = {
  pt: {
    maicena: '_maicena_, argentina. | chegou antes de mim e já foi embora três vezes.',
    chocolate: '_chocolate_, argentina. | não disse nada e já me convenceu.',
    santafesino: '_santafesino_, argentina. | se arrumou todo. eu disse que era só uma visita.',
    cordobes: '_cordobés_, argentina. | tem opinião sobre tudo. gosto dele.',
    'frutas-del-bosque': '_frutas del bosque_, argentina. | o bosque sou eu quem varre.',
    'clasico-negro': '_clásico negro_, uruguai. | elegante. nunca sei o que dizer perto dele.',
    'clasico-blanco': '_clásico blanco_, uruguai. | não encoste. eu já encostei.',
    marmolado: '_marmolado_, uruguai. | não conseguiu escolher. eu entendo.',
    hojarasca: '_hojarasca_, chile. | faz um barulhinho. é o meu segundo barulhinho favorito.',
    principe: '_príncipe_, chile. | exige ser chamado pelo título.',
    churin: '_churín_, peru. | olhe esse penteado. aprendeu comigo.',
    'king-kong': '_king kong_, peru. | não fiz piada com o nome. | estou me segurando.',
  },
  es: {
    maicena: '_maicena_, argentina. | llegó antes que yo y ya se ha ido tres veces.',
    chocolate: '_chocolate_, argentina. | no ha dicho nada y ya me ha convencido.',
    santafesino: '_santafesino_, argentina. | se ha arreglado mucho. le dije que era solo una visita.',
    cordobes: '_cordobés_, argentina. | tiene opinión sobre todo. me cae bien.',
    'frutas-del-bosque': '_frutas del bosque_, argentina. | el bosque lo barro yo.',
    'clasico-negro': '_clásico negro_, uruguay. | elegante. nunca sé qué decir a su lado.',
    'clasico-blanco': '_clásico blanco_, uruguay. | no lo toques. yo ya lo he tocado.',
    marmolado: '_marmolado_, uruguay. | no supo elegir. lo entiendo.',
    hojarasca: '_hojarasca_, chile. | hace un ruidito. es mi segundo ruidito favorito.',
    principe: '_príncipe_, chile. | exige que se le llame por su título.',
    churin: '_churín_, perú. | mira ese peinado. lo aprendió de mí.',
    'king-kong': '_king kong_, perú. | no he hecho ningún chiste con el nombre. | me estoy conteniendo.',
  },
  en: {
    maicena: '_maicena_, argentina. | it got here before me and has already left three times.',
    chocolate: '_chocolate_, argentina. | it hasn’t said a word and I’m already convinced.',
    santafesino: '_santafesino_, argentina. | all dressed up. I said it was just a visit.',
    cordobes: '_cordobés_, argentina. | has an opinion about everything. I like it.',
    'frutas-del-bosque': '_frutas del bosque_, argentina. | I’m the one who sweeps the forest.',
    'clasico-negro': '_clásico negro_, uruguay. | elegant. I never know what to say around it.',
    'clasico-blanco': '_clásico blanco_, uruguay. | don’t touch it. I already did.',
    marmolado: '_marmolado_, uruguay. | it couldn’t choose. I understand.',
    hojarasca: '_hojarasca_, chile. | it makes a little noise. my second favourite little noise.',
    principe: '_príncipe_, chile. | insists on being addressed by its title.',
    churin: '_churín_, peru. | look at that hair. it learned from me.',
    'king-kong': '_king kong_, peru. | I haven’t joked about the name. | I’m holding back.',
  },
  fr: {
    maicena: '_maicena_, argentine. | elle est arrivée avant moi et elle est déjà repartie trois fois.',
    chocolate: '_chocolate_, argentine. | il n’a rien dit et je suis déjà convaincu.',
    santafesino: '_santafesino_, argentine. | il s’est mis sur son trente et un. c’était juste une visite.',
    cordobes: '_cordobés_, argentine. | il a un avis sur tout. je l’aime bien.',
    'frutas-del-bosque': '_frutas del bosque_, argentine. | la forêt, c’est moi qui la balaie.',
    'clasico-negro': '_clásico negro_, uruguay. | élégant. je ne sais jamais quoi dire à côté de lui.',
    'clasico-blanco': '_clásico blanco_, uruguay. | n’y touchez pas. moi, c’est déjà fait.',
    marmolado: '_marmolado_, uruguay. | il n’a pas su choisir. je le comprends.',
    hojarasca: '_hojarasca_, chili. | elle fait un petit bruit. mon deuxième petit bruit préféré.',
    principe: '_príncipe_, chili. | il exige qu’on l’appelle par son titre.',
    churin: '_churín_, pérou. | regardez cette coiffure. il a appris avec moi.',
    'king-kong': '_king kong_, pérou. | je n’ai fait aucune blague sur le nom. | je me retiens.',
  },
};
