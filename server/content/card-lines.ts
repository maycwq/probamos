import type { StageLang } from '../../src/shared/protocol.ts';

// Spoken after the flip. Keep action-specific clues out of the client bundle.
export const CARD_LINES: Partial<Record<string, Record<StageLang, string>>> = {
  "amasar": {
    "pt": "*amasar*. braço na massa. minha academia tem farinha até no teto.",
    "es": "amasar. le he dado a la masa una charla muy seria con las dos manos.",
    "en": "kneading. that was a full workout in a very small gym made of dough.",
    "fr": "pétrir. mes deux mains au travail, ma toque à la direction."
  },
  "hornear": {
    "pt": "o forno abre a porta. sai um doce bronzeado exigindo cachê de estrela.",
    "es": "¡al horno! la masa entra de incógnito y sale con corteza de marquesa.",
    "en": "baking. the oven door doubles as my stage door. mind the hot reviews.",
    "fr": "au four ! un petit pâle entre en coulisses, une vedette dorée en sort."
  },
  "rellenar": {
    "pt": "sua excelência, o pimentão, acaba de receber o recheio em audiência.",
    "es": "el pimiento recibe al relleno en su salón privado. ¡qué señorío!",
    "en": "the pepper has a guest room. the filling just moved in.",
    "fr": "le poivron ouvre son salon privé. la farce prend ses aises."
  },
  "mezclar": {
    "pt": "misturar. uma reunião de ingredientes sem qualquer respeito pelo espaço pessoal.",
    "es": "mezclar. reunión de ingredientes sin el menor respeto por el espacio personal.",
    "en": "mixing. an ingredient meeting with absolutely no personal boundaries.",
    "fr": "mélanger. une réunion d’ingrédients sans le moindre respect de l’espace personnel."
  },
  "rallar": {
    "pt": "um ingrediente entrou no ralador. saiu a bateria inteira do bloco.",
    "es": "rallar. entró uno. han salido tantos que me falta vajilla.",
    "en": "grating. one guest went in. now I need a thousand tiny name tags.",
    "fr": "râper. cette pluie de copeaux ? les confettis de ma cuisine."
  },
  "untar": {
    "pt": "um pão, uma faca e um tapete vermelho de geleia. pode entrar, *señoría*.",
    "es": "¡paso a la mermelada! le he tendido una alfombra de pan.",
    "en": "jam sweeps onto the toast. I did promise it a red carpet.",
    "fr": "la tartine déroule son tapis rouge. la confiture fait son entrée."
  },
  "revolver": {
    "pt": "o molho deu três voltas. a colher já se acha coreógrafa.",
    "es": "tres vueltas de salsa y la cuchara ya firma la coreografía.",
    "en": "stir the sauce. my spoon insists on a choreography credit.",
    "fr": "trois tours de sauce. la cuillère exige son nom sur l’affiche."
  },
  "tamizar": {
    "pt": "a peneira faz a seleção do elenco. grumo nenhum passou no teste.",
    "es": "la harina pasa el casting. a los grumos les llamaremos.",
    "en": "flour sails through the sieve. the lumps may audition again next year.",
    "fr": "la farine passe le casting. pour les grumeaux, on vous rappellera."
  },
  "espolvorear": {
    "pt": "nevou açúcar no bolo. cancelem os voos de colherzinha.",
    "es": "¡nieve de azúcar! el bizcocho solicita una estación de esquí.",
    "en": "a dusting of sugar. the cake has applied to host the winter games.",
    "fr": "il neige du sucre. le gâteau réclame déjà ses remontées mécaniques."
  },
  "saltear": {
    "pt": "a massa saltou da frigideira. sem rede, *señoras y señores*.",
    "es": "¡la pasta en el aire! y sin red, que conste en el programa.",
    "en": "pasta, airborne. my frying pan has started a circus.",
    "fr": "des pâtes en plein vol. ma poêle débute au cirque."
  },
  "sofreír": {
    "pt": "silêncio. a cebola ensaia seu primeiro solo em fogo baixo.",
    "es": "la cebolla ensaya a fuego lento. no me la apuréis, que debuta.",
    "en": "hush. the onion is rehearsing its low-heat solo.",
    "fr": "à feu doux, je vous prie. l’oignon répète son entrée."
  },
  "cocer": {
    "pt": "já ferve a água. cada bolha pediu um camarim.",
    "es": "hierve el agua. cada burbuja ha pedido camerino propio.",
    "en": "water at a boil. every bubble wants its own dressing room.",
    "fr": "l’eau bout. chaque bulle exige sa loge individuelle."
  },
  "guisar": {
    "pt": "o ensopado marcou reunião na panela. a pauta dura até ficar macio.",
    "es": "el guiso delibera a fuego lento. nadie levanta la tapa de la sesión.",
    "en": "the stew is in session. the lid will hear no interruptions.",
    "fr": "le ragoût mijote à huis clos. le couvercle veille au secret."
  }
};
