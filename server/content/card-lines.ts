import type { StageLang } from '../../src/shared/protocol.ts';

// Spoken after the flip. Keep action-specific clues out of the client bundle.
export const CARD_LINES: Partial<Record<string, Record<StageLang, string>>> = {
  "amasar": {
    "pt": "*Amasar*. Braço na massa. Minha academia tem farinha até no teto.",
    "es": "Amasar. Le he dado a la masa una charla muy seria con las dos manos.",
    "en": "Kneading. That was a full workout in a very small gym made of dough.",
    "fr": "Pétrir. Mes deux mains au travail, ma toque à la direction."
  },
  "hornear": {
    "pt": "O forno abre a porta. Sai um doce bronzeado exigindo cachê de estrela.",
    "es": "¡Al horno! La masa entra de incógnito y sale con corteza de marquesa.",
    "en": "Baking. The oven door doubles as my stage door. Mind the hot reviews.",
    "fr": "Au four ! Un petit pâle entre en coulisses, une vedette dorée en sort."
  },
  "rellenar": {
    "pt": "Sua Excelência, o Pimentão, acaba de receber o recheio em audiência.",
    "es": "El pimiento recibe al relleno en su salón privado. ¡Qué señorío!",
    "en": "The pepper has a guest room. The filling just moved in.",
    "fr": "Le poivron ouvre son salon privé. La farce prend ses aises."
  },
  "mezclar": {
    "pt": "Misturar. Uma reunião de ingredientes sem qualquer respeito pelo espaço pessoal.",
    "es": "Mezclar. Reunión de ingredientes sin el menor respeto por el espacio personal.",
    "en": "Mixing. An ingredient meeting with absolutely no personal boundaries.",
    "fr": "Mélanger. Une réunion d’ingrédients sans le moindre respect de l’espace personnel."
  },
  "rallar": {
    "pt": "Um ingrediente entrou no ralador. Saiu a bateria inteira do bloco.",
    "es": "Rallar. Entró uno. Han salido tantos que me falta vajilla.",
    "en": "Grating. One guest went in. Now I need a thousand tiny name tags.",
    "fr": "Râper. Cette pluie de copeaux ? Les confettis de ma cuisine."
  },
  "untar": {
    "pt": "Um pão, uma faca e um tapete vermelho de geleia. Pode entrar, *señoría*.",
    "es": "¡Paso a la mermelada! Le he tendido una alfombra de pan.",
    "en": "Jam sweeps onto the toast. I did promise it a red carpet.",
    "fr": "La tartine déroule son tapis rouge. La confiture fait son entrée."
  },
  "revolver": {
    "pt": "O molho deu três voltas. A colher já se acha coreógrafa.",
    "es": "Tres vueltas de salsa y la cuchara ya firma la coreografía.",
    "en": "Stir the sauce. My spoon insists on a choreography credit.",
    "fr": "Trois tours de sauce. La cuillère exige son nom sur l’affiche."
  },
  "tamizar": {
    "pt": "A peneira faz a seleção do elenco. Grumo nenhum passou no teste.",
    "es": "La harina pasa el casting. A los grumos les llamaremos.",
    "en": "Flour sails through the sieve. The lumps may audition again next year.",
    "fr": "La farine passe le casting. Pour les grumeaux, on vous rappellera."
  },
  "espolvorear": {
    "pt": "Nevou açúcar no bolo. Cancelem os voos de colherzinha.",
    "es": "¡Nieve de azúcar! El bizcocho solicita una estación de esquí.",
    "en": "A dusting of sugar. The cake has applied to host the Winter Games.",
    "fr": "Il neige du sucre. Le gâteau réclame déjà ses remontées mécaniques."
  },
  "saltear": {
    "pt": "A massa saltou da frigideira. Sem rede, *señoras y señores*.",
    "es": "¡La pasta en el aire! Y sin red, que conste en el programa.",
    "en": "Pasta, airborne. My frying pan has started a circus.",
    "fr": "Des pâtes en plein vol. Ma poêle débute au cirque."
  },
  "sofreír": {
    "pt": "Silêncio. A cebola ensaia seu primeiro solo em fogo baixo.",
    "es": "La cebolla ensaya a fuego lento. No me la apuréis, que debuta.",
    "en": "Hush. The onion is rehearsing its low-heat solo.",
    "fr": "À feu doux, je vous prie. L’oignon répète son entrée."
  },
  "cocer": {
    "pt": "Já ferve a água. Cada bolha pediu um camarim.",
    "es": "Hierve el agua. Cada burbuja ha pedido camerino propio.",
    "en": "Water at a boil. Every bubble wants its own dressing room.",
    "fr": "L’eau bout. Chaque bulle exige sa loge individuelle."
  },
  "guisar": {
    "pt": "O ensopado marcou reunião na panela. A pauta dura até ficar macio.",
    "es": "El guiso delibera a fuego lento. Nadie levanta la tapa de la sesión.",
    "en": "The stew is in session. The lid will hear no interruptions.",
    "fr": "Le ragoût mijote à huis clos. Le couvercle veille au secret."
  }
};
