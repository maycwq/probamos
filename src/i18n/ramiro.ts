import { verdictVisible } from '../shared/reveal.ts';
import { SWEETS } from '../shared/sweets.ts';
import type { Lang } from './lang.tsx';
import type { SessionView, YouView } from '../shared/protocol.ts';
import type { RamiroAct } from '../art/Ramiro.tsx';

// Authored performances, never generated live. The referee's public reveal is the
// boundary for culinary facts; private feedback may read only this phone's answer.
// Asterisks mark Ramiro switching to Spanish, underscores a Spanish name or studied word
// (see lineParts). French is a proposed adaptation pending native review.

export const VOICE = {
  "pt": {
    "lobby-one": [
      "o primeiro olhar na mesa. até a vitrine ajeitou a postura.",
      "uma testemunha! vou tirar a louça de visita."
    ],
    "lobby-pair": [
      "duas testemunhas. ótimo. ninguém ia acreditar nessa história do glacê.",
      "mesa pra dois. o bolo perguntou se pode sentar no meio."
    ],
    "vote-tie": [
      "até o sorteio teve de vestir avental."
    ],
    "vote-only": [
      "especialidade da casa. hoje o cardápio cabe num pires."
    ],
    "eyes-one": [
      "um olhar pegou o doce no flagra. eu já ia servir o álibi.",
      "um olhar contra o disfarce inteiro. peço a palavra para a migalha."
    ],
    "eyes-all": [
      "a mesa inteira viu. vou ter que demitir o disfarce.",
      "todo mundo viu. nem deu tempo de subornar a migalha."
    ],
    "bancada-all": [
      "todas as comandas no lugar. minha régua pediu autógrafo."
    ],
    "cards-all": [
      "todo mundo acertou o verbo. o dicionário veio só pela sobremesa.",
      "todo mundo acertou? *¡anda!* lá se vai a explicação que eu tinha ensaiado."
    ],
    "final-draw": [
      "minha balança pediu uma segunda opinião. a segunda balança também empatou!",
      "empate até nos extras. chamei o acaso, o único jurado aqui sem doce preferido."
    ],
    "win-extra": [
      "foi preciso desempate. tragam o prato de gala. o outro prato de gala!"
    ],
    "reception": [
      "chega mais. tenho um escândalo de confeitaria e testemunhas de menos.",
      "nesta vitrine, até a migalha acha que é protagonista. eu respeito.",
      "preparei doces e uma quantidade absolutamente desnecessária de suspense."
    ],
    "chosen-eyes": [
      "uma vitrine tão comportada. desconfio profundamente.",
      "os doces fazem cara de paisagem. eu conheço essa gente.",
      "_ojos de confitero_: olho treinado pra migalha fora do lugar. a vitrine vai depor."
    ],
    "chosen-bancada": [
      "cada doce tem lugar marcado. não fui eu. quer dizer: fui eu.",
      "uma bancada, quatro lugares e minha reputação de pessoa organizada.",
      "hoje a confeitaria tem planta baixa. e eu, opiniões estruturais."
    ],
    "chosen-cards": [
      "verbos de cozinha. essas palavras não param quietas nem no dicionário.",
      "uma palavra abre a cozinha inteira. eu já estou de avental.",
      "_probar_ é provar. meu verbo favorito. tenho ampla experiência de campo."
    ],
    "locked-eyes": [
      "meu parecer sobre a vitrine está sob sigilo. um drama confidencial.",
      "vou guardar minha cara de surpresa. está difícil."
    ],
    "locked-bancada": [
      "as opiniões do chef estão descansando. raridade histórica.",
      "vou resistir a alinhar tudo com o cotovelo."
    ],
    "locked-cards": [
      "minha língua está se segurando. pela primeira vez na carreira.",
      "vou mastigar o suspense. sem dar o significado."
    ],
    "eyes-found": [
      "flagraram o detalhe! e eu aqui de avental simples num momento histórico.",
      "o doce tentou passar batido. chamem a imprensa. pode ser a do biscoito.",
      "flagrante na vitrine. _{sweet}_, meu doce, quem cuidou do seu disfarce?"
    ],
    "eyes-missed": [
      "o detalhe fez uma fuga de cinema. que desaforo bem executado.",
      "a vitrine guardou segredo. vou conversar seriamente com esse mobiliário.",
      "até eu ensaiei minha cara de surpresa. a vitrine levou a melhor."
    ],
    "bancada-perfect": [
      "tem uma comanda inteira no lugar. essa vai pra moldura.",
      "vi uma montagem impecável. meu avental ganhou até vinco."
    ],
    "bancada-partial": [
      "tem doce no lugar certo. o projeto já tem alvará de confeitaria.",
      "alguns lugares coincidiram. meu arquiteto interior puxou uma cadeira.",
      "há encontros certos nessa bancada. eu trouxe solenidade para todos."
    ],
    "bancada-none": [
      "a bancada virou arte abstrata. meu lado confeiteiro pede a planta.",
      "esses doces fizeram excursão. vamos ver o endereço de cada um.",
      "cada doce resolveu morar em outro lugar. minha régua está perplexa."
    ],
    "cards-reveal": [
      "uma palavra, uma cozinha inteira fazendo barulho.",
      "o dicionário veio de avental. finalmente se vestiu para a ocasião.",
      "era verbo. já ganhou cargo na confeitaria."
    ],
    "eyes-right": [
      "achou. já posso contratar você para fiscalizar minhas migalhas?",
      "*¡lo has visto!* esse doce vai precisar de um bom advogado.",
      "olho clínico. vou esconder meu medo atrás deste avental."
    ],
    "eyes-miss": [
      "o detalhe se achou muito esperto. agora perdeu o disfarce.",
      "a vitrine tem seus truques. eu também estou de olho nela."
    ],
    "eyes-empty": [
      "o detalhe está revelado. e fazendo pose, o atrevido.",
      "a vitrine abriu o jogo. com um atraso dramático, naturalmente."
    ],
    "bancada-right": [
      "quatro lugares, nenhum intruso. vou canonizar essa bancada.",
      "*impecable*. minha régua está emocionada. eu também."
    ],
    "bancada-part": [
      "uns doces acertaram o endereço. minha régua reconhece seus méritos.",
      "uma parte se encontrou. a confeitaria registra em ata."
    ],
    "bancada-miss": [
      "o roteiro era outro. o mapa já está na mesa.",
      "essa bancada tem opiniões próprias. a referência também."
    ],
    "bancada-empty": [
      "a bancada ficou livre para o grande desfile da referência.",
      "os pratos aguardam. a composição já pode se apresentar."
    ],
    "cards-right": [
      "o palpite deu ponto. e olha que nem precisei sujar o fouet.",
      "*¡eso es!* o dicionário pediu a receita por escrito."
    ],
    "cards-miss": [
      "verbo revelado. vou fingir que não ensaiei essa entrada no espelho.",
      "a palavra abriu o jogo. o suspense pode tirar o avental."
    ],
    "cards-empty": [
      "a palavra se revelou. fez questão da entrada triunfal.",
      "sem palpite, mas com revelação. o verbo não perde a estreia."
    ],
    "win-eyes": [
      "vitória à vista. parem as batedeiras: temos fiscalização de migalhas!",
      "venceu o olhar. minha vitrine solicita proteção diplomática.",
      "atenção, confeitaria: esse olhar merece moldura, pedestal e iluminação própria."
    ],
    "win-bancada": [
      "segurem minha espátula que eu vou puxar o samba dessa bancada!",
      "*con permiso*, que lá vem o cortejo. essa vitória desfila em carro de sobremesa."
    ],
    "win-cards": [
      "o dicionário está de pé. as panelas exigem bis. vitória!",
      "temos vitória. essa cozinha acaba de ganhar um verbo: ovacionar!",
      "bravo! o avental exige discurso. eu exijo uma entrada ainda maior!"
    ],
    "draw": [
      "empate até o fim. nem minha régua resolve. inadmissivelmente magnífico.",
      "não temos vencedor. temos um impasse digno do conselho dos confeiteiros.",
      "empatados. vou precisar de um avental cerimonial para processar isso."
    ],
    "lost-eyes": [
      "obrigado pelo olhar emprestado. a vitrine nunca mais vai ficar tão à vontade."
    ],
    "lost-bancada": [
      "obrigado pela visita à bancada. meu perfeccionismo mandou cumprimentos."
    ],
    "lost-cards": [
      "obrigado por entrar nessa cozinha de palavras. o dicionário ficou cheio de si."
    ],
    "farewell-eyes": [
      "a vitrine volta à pose de inocente. eu não caio mais nessa.",
      "obrigado pelo olhar atento. hoje eu reparei mais em vocês do que na vitrine."
    ],
    "farewell-bancada": [
      "vou conferir os pratos. por afeto, claro. puro afeto geométrico.",
      "foi bom ter vocês na bancada. hoje a companhia valeu mais que o alinhamento."
    ],
    "farewell-cards": [
      "o dicionário pode descansar. meu drama ainda tem expediente.",
      "foi bom dividir essas palavras com vocês. voltem quando quiserem provar outras."
    ]
  },
  "es": {
    "lobby-one": [
      "ya tengo público. un momento, que el bizcocho se ponga de perfil.",
      "pasa, pasa. he puesto a los bollos en primera fila."
    ],
    "lobby-pair": [
      "dos en la mesa. el flan ya pregunta por los aplausos.",
      "dos testigos. por fin podré demostrar que el flan tiembla solo."
    ],
    "vote-tie": [
      "el azar ha tenido que elegir. con las manos limpias, espero."
    ],
    "vote-only": [
      "especialidad de la casa. hasta la carta tiene día libre."
    ],
    "eyes-one": [
      "un solo ojo clínico. retiro la coartada del pastel.",
      "un testigo. menos mal que no le he dado tiempo al bollo a recurrir."
    ],
    "eyes-all": [
      "lo habéis visto todos. este disfraz no pasa de hoy.",
      "pleno. voy a pedirle explicaciones al camuflaje."
    ],
    "bancada-all": [
      "todas las comandas clavadas. hoy enmarco el papelito."
    ],
    "cards-all": [
      "pleno de significados. el diccionario se queda a merendar.",
      "todos a una. mi diccionario de gala se queda sin discurso."
    ],
    "final-draw": [
      "que conste en acta: hasta el fiel de mi balanza se ha declarado neutral.",
      "empate hasta en los extras. ha decidido el azar, el único jurado sin dulce favorito."
    ],
    "win-extra": [
      "¡después del desempate! sacad la vajilla buena. la buena de verdad."
    ],
    "reception": [
      "pasad, pasad. he puesto la mesa y, por si acaso, los focos.",
      "tengo hojaldre de sobra y testigos de menos. acercaos.",
      "hoy estreno delantal. naturalmente, lo he anunciado en la vitrina."
    ],
    "chosen-eyes": [
      "demasiada tranquilidad en ese escaparate. no me fío un pelo.",
      "estos dulces ponen cara de no haber roto un plato. ya.",
      "ojos de confitero. aquí hasta una miga tiene antecedentes."
    ],
    "chosen-bancada": [
      "cada dulce en su sitio. mi manía tiene hoy plano de obra.",
      "cuatro sitios y mi reputación de hombre ordenado. casi nada.",
      "la bancada. he venido a poner orden. y a exagerar su importancia."
    ],
    "chosen-cards": [
      "verbos de cocina. ni en el diccionario se están quietos.",
      "una palabra y ya tengo que sacar el delantal de los grandes acontecimientos.",
      "mi verbo favorito es probar. llevo años investigándolo, por puro rigor."
    ],
    "locked-eyes": [
      "mi opinión del escaparate es secreto de obrador.",
      "estoy guardando mi cara de sorpresa. me cuesta una barbaridad."
    ],
    "locked-bancada": [
      "no voy a tocar nada. que conste el esfuerzo sobrehumano.",
      "mi escuadra y yo estamos meditando."
    ],
    "locked-cards": [
      "me estoy mordiendo la lengua. todo un hito profesional.",
      "el significado y yo hemos firmado un pacto de silencio."
    ],
    "eyes-found": [
      "¡lo habéis visto! hasta el azúcar glas va a pedir escolta.",
      "¡al descubierto! _{sweet}_, cariño, despide a tu sastre.",
      "menudo ojo. esta vitrina ya no puede guardar ni un secreto de nata."
    ],
    "eyes-missed": [
      "el detalle se ha fugado con una elegancia que me indigna.",
      "el escaparate ha guardado el secreto. tendré unas palabras con el mueble.",
      "yo con mi cara de sorpresa ensayada, y el escaparate tan campante."
    ],
    "bancada-perfect": [
      "una comanda clavada. hoy la cuelgo en vez de archivarla.",
      "hay una bandeja para enmarcar. ¿dónde he dejado el nivel?"
    ],
    "bancada-partial": [
      "hay dulces en su sitio. a los demás les ha dado por hacer turismo.",
      "parte del reparto ha dado con su marca. mi batuta puede respirar."
    ],
    "bancada-none": [
      "los dulces se han mudado sin dejar dirección. muy considerado.",
      "arte abstracto sobre la bancada. mi escuadra pide explicaciones.",
      "cada dulce por su lado. voy a sacar el plano con toda la solemnidad."
    ],
    "cards-reveal": [
      "una palabra y todo el obrador alborotado.",
      "el diccionario ha venido con delantal. por fin se viste como es debido.",
      "era un verbo. ya pide despacho en la pastelería."
    ],
    "eyes-right": [
      "lo has visto. mi escaparate va a necesitar abogado.",
      "ese ojo merece contrato de inspector de migas.",
      "¡anda! voy a esconder mi asombro detrás del delantal."
    ],
    "eyes-miss": [
      "el detalle iba de listo. ya se le ha acabado el disfraz.",
      "el escaparate tiene sus trucos. ahora ya conocemos este."
    ],
    "eyes-empty": [
      "el detalle ya está a la vista. y encima posa, el muy fresco.",
      "el escaparate lo cuenta todo. con su pausa teatral, claro."
    ],
    "bancada-right": [
      "cuatro sitios, ni un intruso. habrá que canonizar la bancada.",
      "impecable. mi escuadra se ha emocionado y no sabe disimular."
    ],
    "bancada-part": [
      "algunos dulces han acertado con la dirección. mi escuadra reconoce el mérito.",
      "una parte ha encajado. que conste en acta de pastelería."
    ],
    "bancada-miss": [
      "el guion decía otra cosa. la referencia ya está a la vista.",
      "esta bancada tiene criterio propio. la referencia, también."
    ],
    "bancada-empty": [
      "la bancada ha dejado sitio al gran desfile de la referencia.",
      "los platos esperan. la composición ya puede hacer su entrada."
    ],
    "cards-right": [
      "ese significado está clavado. el diccionario acaba de ganar un delantal.",
      "¡eso es! la palabra ya puede fichar en el obrador."
    ],
    "cards-miss": [
      "el verbo se ha descubierto. mi entrada llevaba ensayada desde ayer.",
      "la palabra lo ha contado todo. el suspense puede irse a casa."
    ],
    "cards-empty": [
      "la palabra se ha revelado. exigía una entrada triunfal.",
      "sin propuesta, pero con estreno. el verbo no se pierde su gran noche."
    ],
    "win-eyes": [
      "¡que repiquen las cucharillas! ese ojo merece palco propio.",
      "alzad la manga pastelera. hoy nombramos inspector de migas."
    ],
    "win-bancada": [
      "¡declaro esta bancada monumento nacional del orden!",
      "¡quieto el rodillo! tenemos una victoria con plano de arquitecto.",
      "¡qué categoría! hasta mi escuadra está haciendo reverencias."
    ],
    "win-cards": [
      "¡el diccionario, en pie! las cazuelas piden otra. victoria.",
      "tenemos victoria. y un verbo nuevo en el obrador: ovacionar.",
      "¡menudo final! el delantal pide discurso. yo, otro acto."
    ],
    "draw": [
      "empatados hasta el final. ni mi escuadra lo resuelve. qué escándalo tan bien hecho.",
      "sin ganador. este empate requiere pleno extraordinario de confiteros.",
      "empatados. voy a necesitar el delantal de las grandes deliberaciones."
    ],
    "lost-eyes": [
      "gracias por prestar esos ojos. el escaparate ya no estará tan tranquilo."
    ],
    "lost-bancada": [
      "gracias por pasar por la bancada. mi manía del orden manda recuerdos."
    ],
    "lost-cards": [
      "gracias por entrar en esta cocina de palabras. el diccionario está encantado consigo mismo."
    ],
    "farewell-eyes": [
      "el escaparate vuelve a hacerse el inocente. a otro con ese cuento.",
      "gracias por mirar con tanto cuidado. hoy me he fijado más en vosotros que en el escaparate."
    ],
    "farewell-bancada": [
      "voy a revisar los platos. por cariño. un cariño rigurosamente geométrico.",
      "me ha gustado teneros en la bancada. hoy la compañía ha valido más que el orden."
    ],
    "farewell-cards": [
      "el diccionario puede descansar. mi drama aún tiene horario de obrador.",
      "gracias por compartir estas palabras conmigo. volved cuando queráis probar otras."
    ]
  },
  "en": {
    "lobby-one": [
      "an audience of one. suddenly the tart wants its good side showing.",
      "one guest! out comes the china I save for opening night."
    ],
    "lobby-pair": [
      "table for two. the cake has asked for a speaking part.",
      "two witnesses. excellent. nobody ever believes my custard stories."
    ],
    "vote-tie": [
      "a tie in the kitchen. chance gets the casting vote."
    ],
    "vote-only": [
      "one house special. my menu has gone out for lunch."
    ],
    "eyes-one": [
      "one witness saw it. there goes my pastry’s alibi.",
      "one witness. the crumbs are leaving town."
    ],
    "eyes-all": [
      "every eye caught it. my pastry needs a new disguise.",
      "everyone saw. I kept the receipt for that disguise."
    ],
    "bancada-all": [
      "every order matches. someone frame the ticket before I spill on it."
    ],
    "cards-all": [
      "everyone got the verb. my dictionary is here purely for the cake.",
      "a clean sweep. my dictionary can take the afternoon off."
    ],
    "final-draw": [
      "I weighed the crumbs. even the crumbs demanded a second opinion.",
      "tied through every extra. chance had to decide: the only judge here with no favourite sweet."
    ],
    "win-extra": [
      "after a tiebreak! fetch the good china. no, the other good china."
    ],
    "reception": [
      "come closer. the icing has set and so has my opening night.",
      "I dusted the counter. then I dusted my entrance. one must prepare.",
      "my pastry case has an opening for witnesses. excellent timing."
    ],
    "chosen-eyes": [
      "that display looks innocent. I find this deeply suspicious.",
      "the sweets are acting casual. I know a rehearsed performance when I see one.",
      "a pastry chef’s eye. even a crumb has a publicist in this window."
    ],
    "chosen-bancada": [
      "four places. my reputation for order is taking this personally.",
      "the counter has a floor plan. my perfectionism has brought a clipboard.",
      "every sweet has a place. I have made this a constitutional matter."
    ],
    "chosen-cards": [
      "kitchen verbs. words that refuse to sit quietly in a dictionary.",
      "one word opens a kitchen. I have dressed for the occasion.",
      "_probar_: to taste. my favourite verb. years of delicious fieldwork."
    ],
    "locked-eyes": [
      "my display-window opinions are under pastry-chef privilege.",
      "saving my surprised face. this is an enormous professional sacrifice."
    ],
    "locked-bancada": [
      "I shall touch nothing. please record the scale of my restraint.",
      "I almost straightened that plate. *déjalo, Ramiro.* I’m only watching."
    ],
    "locked-cards": [
      "holding my tongue. a career first.",
      "the meaning and I have signed a silence agreement."
    ],
    "eyes-found": [
      "caught in the act. even my crumbs will be wanting an alibi.",
      "stop the whisk. the name on every crumb’s lips? _{sweet}_.",
      "sharp eyes! I shall have to frost my secrets a little thicker."
    ],
    "eyes-missed": [
      "the detail escaped. an outrageously well-executed pastry heist.",
      "the display kept its secret. I shall have words with the furniture.",
      "I rehearsed my surprised face. the display stole the scene anyway."
    ],
    "bancada-perfect": [
      "a whole order, spot on. that ticket goes in the frame.",
      "one tray deserves a portrait. plates, hold that pose."
    ],
    "bancada-partial": [
      "some sweets found their places. the project has planning permission.",
      "exact matches on the counter. my inner architect has pulled up a chair.",
      "there are matches here. I have brought ceremonial paperwork."
    ],
    "bancada-none": [
      "the sweets moved without leaving an address. my ruler is appalled.",
      "abstract art on the counter. my inner pastry chef requests the floor plan.",
      "every sweet chose a new neighbourhood. time to unveil the map."
    ],
    "cards-reveal": [
      "one word. an entire kitchen making an entrance.",
      "the dictionary wore an apron. at last, appropriate dress.",
      "it was a verb. now it wants an office in the bakery."
    ],
    "eyes-right": [
      "you spotted it. my display may need legal representation.",
      "that eye deserves a position in crumb inspection.",
      "you caught it. I shall hide my astonishment behind this apron."
    ],
    "eyes-miss": [
      "the detail thought it was clever. its disguise has now expired.",
      "the display has tricks. this one is officially out in the open."
    ],
    "eyes-empty": [
      "the detail is out. and posing for photographs, the little diva.",
      "the display has told all. after a theatrical pause, naturally."
    ],
    "bancada-right": [
      "four places, no intruders. I may have to canonise this counter.",
      "every plate exactly where I’d have put it. *qué rabia*, I was hoping to fix something."
    ],
    "bancada-part": [
      "a few sweets got the address right. my ruler acknowledges the achievement.",
      "part of the picture matched. the bakery is entering it in the minutes."
    ],
    "bancada-miss": [
      "the script had other ideas. the reference is now on show.",
      "this counter has opinions. so does the reference."
    ],
    "bancada-empty": [
      "an open counter for the reference’s grand parade.",
      "the plates are waiting. the composition may make its entrance."
    ],
    "cards-right": [
      "word served, chef. my dictionary would like the recipe.",
      "spot on. even the index is licking its fingers."
    ],
    "cards-miss": [
      "the verb is revealed. I have rehearsed this entrance in three mirrors.",
      "the word has told all. suspense may take off its apron."
    ],
    "cards-empty": [
      "the word is revealed. it insisted on a proper opening night.",
      "no guess, still a grand reveal. this verb never misses its premiere."
    ],
    "win-eyes": [
      "stop the mixers! a victory for the eye. crumbs everywhere, take notice.",
      "that eye wins. my display has requested diplomatic protection.",
      "bravo! this eye needs a frame, a pedestal, and entirely unnecessary lighting."
    ],
    "win-bancada": [
      "I declare this counter a national monument to alignment!",
      "hold the rolling pin. a victory with architectural credentials!",
      "*¡qué categoría!* even my ruler is taking a bow."
    ],
    "win-cards": [
      "clear the counter. that vocabulary deserves a standing ovation in oven gloves.",
      "a toast to our wordsmith! actual toast. I brought butter."
    ],
    "draw": [
      "tied to the end. even my ruler cannot settle this magnificent scandal.",
      "no winner. an emergency council of pastry chefs may be required.",
      "a tie. I need my ceremonial apron for this level of deliberation."
    ],
    "lost-eyes": [
      "thank you for lending us your eyes. the display will never feel quite so safe."
    ],
    "lost-bancada": [
      "thank you for visiting the counter. my perfectionism sends its regards."
    ],
    "lost-cards": [
      "thank you for entering this kitchen of words. the dictionary is terribly pleased with itself."
    ],
    "farewell-eyes": [
      "the display is looking innocent again. I am no longer convinced.",
      "thank you for looking so closely. today I noticed the people more than the pastry."
    ],
    "farewell-bancada": [
      "I shall check the plates. out of affection. strictly geometrical affection.",
      "lovely having you at the counter. today the company mattered more than the alignment."
    ],
    "farewell-cards": [
      "the dictionary may rest. my drama still has a kitchen shift to finish.",
      "thank you for sharing these words with me. come back whenever you fancy tasting a few more."
    ]
  },
  "fr": {
    "lobby-one": [
      "une personne entre et ma tarte réclame sa loge.",
      "bienvenue. je sors les assiettes du dimanche. même un mardi."
    ],
    "lobby-pair": [
      "deux à table. le flan tremble déjà pour son entrée.",
      "deux convives ! ma tarte vient de demander un rappel."
    ],
    "vote-tie": [
      "le hasard a tranché. je lui reprends mon couteau."
    ],
    "vote-only": [
      "plat unique. le menu a pris sa journée."
    ],
    "eyes-one": [
      "une personne a vu le détail. mon alibi en sucre s’effondre.",
      "un seul témoin. la miette fait ses valises."
    ],
    "eyes-all": [
      "tout le monde a vu. je renvoie le costume.",
      "aucun regard dupé. même la miette rougit."
    ],
    "bancada-all": [
      "tous les bons sont servis à la lettre. je fais encadrer la souche."
    ],
    "cards-all": [
      "tout le monde a trouvé. mon dictionnaire est venu pour le goûter.",
      "sans faute, partout. mon dictionnaire referme son éventail."
    ],
    "final-draw": [
      "ma balance refuse de trancher. mon couteau aussi. quelle solidarité !",
      "égalité jusque dans les prolongations. j’ai appelé le hasard, le seul juré sans dessert préféré."
    ],
    "win-extra": [
      "après le départage ! sortez le grand plat. celui qui a son propre placard."
    ],
    "reception": [
      "entrez donc. le sucre glace est tombé, le rideau peut se lever.",
      "ma vitrine reçoit. j’ai même repassé le tablier des grandes occasions.",
      "approchez. cette miette a un secret et moi, un public."
    ],
    "chosen-eyes": [
      "cette vitrine a l’air sage. beaucoup trop sage à mon goût.",
      "ces douceurs prennent un air innocent. je connais ce genre de comédie.",
      "l’œil du pâtissier. ici, même une miette soigne son entrée."
    ],
    "chosen-bancada": [
      "quatre places. ma réputation d’homme ordonné est en jeu.",
      "le comptoir a son plan. mon perfectionnisme a pris des notes.",
      "chaque douceur a sa place. j’en ai fait une affaire d’état."
    ],
    "chosen-cards": [
      "des verbes de cuisine. même dans le dictionnaire, ils ne tiennent pas en place.",
      "un mot ouvre toute une cuisine. j’ai sorti le tablier des grandes occasions.",
      "_probar_, goûter. mon verbe préféré. des années de recherche sur le terrain."
    ],
    "locked-eyes": [
      "mon avis sur la vitrine relève du secret de pâtissier.",
      "je réserve mon air surpris. quel sacrifice professionnel."
    ],
    "locked-bancada": [
      "je ne touche à rien. qu’on mesure cet effort surhumain.",
      "ma règle et moi prenons un instant de recul."
    ],
    "locked-cards": [
      "je retiens ma langue. une première dans ma carrière.",
      "le sens du mot et moi avons signé un pacte de silence."
    ],
    "eyes-found": [
      "démasqué ! un détail pareil, ça se fête à la petite cuillère d’argent.",
      "le secret de _{sweet}_ est éventé. mon éventail aussi, quelle émotion !"
    ],
    "eyes-missed": [
      "le détail s’est échappé. un cambriolage de pâtisserie remarquablement exécuté.",
      "la vitrine a gardé son secret. je vais m’expliquer avec ce meuble.",
      "mon air surpris était prêt. la vitrine m’a tout de même volé la scène."
    ],
    "bancada-perfect": [
      "une commande au complet. ce bon-là, je l’encadre.",
      "une composition impeccable. que personne ne bouge les assiettes."
    ],
    "bancada-partial": [
      "quelques douceurs à leur place. les autres réclament un plan de table.",
      "des retrouvailles sur certaines assiettes ! j’en ai la toque de travers."
    ],
    "bancada-none": [
      "les douceurs ont déménagé sans laisser d’adresse. ma règle est outrée.",
      "de l’art abstrait sur le comptoir. mon côté pâtissier réclame le plan.",
      "chacune a choisi son quartier. le plan peut faire son entrée."
    ],
    "cards-reveal": [
      "un mot, et toute la cuisine fait son numéro.",
      "le dictionnaire est venu en tablier. enfin une tenue convenable.",
      "c’était un verbe. il réclame déjà un bureau à la pâtisserie."
    ],
    "eyes-right": [
      "tu l’as vu. ma vitrine va devoir prendre un avocat.",
      "cet œil mérite un poste à l’inspection des miettes.",
      "*¡mira tú!* tu l’as repéré. je cache mon étonnement derrière le tablier."
    ],
    "eyes-miss": [
      "le détail se croyait malin. son déguisement vient d’expirer.",
      "la vitrine a ses astuces. celle-ci est désormais au grand jour."
    ],
    "eyes-empty": [
      "le détail est révélé. et il prend la pose, le petit insolent.",
      "la vitrine a tout avoué. après sa pause théâtrale, bien sûr."
    ],
    "bancada-right": [
      "quatre places, aucun intrus. il va falloir canoniser ce comptoir.",
      "tout est à sa place. *qué gusto*. ma règle peut enfin s’asseoir."
    ],
    "bancada-part": [
      "certaines douceurs ont trouvé la bonne adresse. ma règle en reconnaît le mérite.",
      "une partie a trouvé sa place. la pâtisserie le consigne au registre."
    ],
    "bancada-miss": [
      "le scénario en avait décidé autrement. la référence est à l’affiche.",
      "ce comptoir a ses idées. la référence aussi."
    ],
    "bancada-empty": [
      "un comptoir libre pour le grand défilé de la référence.",
      "les assiettes attendent. la composition entre en scène."
    ],
    "cards-right": [
      "touché ! voilà un verbe bon pour le service.",
      "c’est ça ! mon dictionnaire demande une deuxième portion."
    ],
    "cards-miss": [
      "le verbe est révélé. j’ai répété cette entrée devant trois miroirs.",
      "le mot a tout raconté. le suspense peut retirer son tablier."
    ],
    "cards-empty": [
      "le mot est révélé. il tenait absolument à sa première.",
      "pas de proposition, mais une grande révélation. le verbe ne rate pas son entrée."
    ],
    "win-eyes": [
      "arrêtez les batteurs ! victoire de l’œil. que les miettes se tiennent bien !",
      "cet œil a gagné. ma vitrine demande une protection diplomatique.",
      "bravo ! cet œil mérite un cadre, un piédestal et un éclairage démesuré."
    ],
    "win-bancada": [
      "roulement de fouets ! la brigade salue le grand prix du plan de table.",
      "quelle table ! ma toque fait une révérence. avec moi dedans."
    ],
    "win-cards": [
      "le dictionnaire est debout. les casseroles réclament un rappel. victoire !",
      "victoire ! il nous faut un nouveau verbe en cuisine : ovationner !",
      "bravo ! le tablier exige un discours. moi, une entrée encore plus grande !"
    ],
    "draw": [
      "à égalité jusqu’au bout. même ma règle ne tranche pas ce magnifique scandale.",
      "pas de vainqueur. il faut convoquer le conseil extraordinaire des pâtissiers.",
      "une égalité. il me faut le tablier des grandes délibérations."
    ],
    "lost-eyes": [
      "merci d’avoir prêté tes yeux. la vitrine ne sera plus jamais aussi tranquille."
    ],
    "lost-bancada": [
      "merci pour ta visite au comptoir. mon perfectionnisme te salue."
    ],
    "lost-cards": [
      "merci d’avoir poussé la porte de cette cuisine de mots. le dictionnaire est ravi de lui-même."
    ],
    "farewell-eyes": [
      "la vitrine reprend son air innocent. je ne suis plus dupe.",
      "merci d’avoir regardé de si près. aujourd’hui, j’ai observé les gens plus que la vitrine."
    ],
    "farewell-bancada": [
      "je vais vérifier les assiettes. par affection. une affection strictement géométrique.",
      "c’était un plaisir de vous avoir au comptoir. la compagnie comptait plus que l’alignement."
    ],
    "farewell-cards": [
      "le dictionnaire peut se reposer. mon théâtre a encore du service.",
      "merci d’avoir partagé ces mots avec moi. revenez quand vous voudrez en goûter d’autres."
    ]
  }
} as const;

type Cue = keyof typeof VOICE.pt;
type Scene = 'lobby' | 'choice' | 'locked' | 'reveal' | 'result' | 'farewell';
export interface Performance { id: string; line: string; act: RamiroAct; intensity: 1 | 2 | 3 }

function hash(value: string): number {
  let h = 0;
  for (const char of value) h = (Math.imul(h, 31) + char.codePointAt(0)!) >>> 0;
  return h;
}

// One performance per surface. Technical and concentration phases have no cue.
export function ramiroScene(lang: Lang, session: SessionView, scene: Scene, you?: YouView, now = -Infinity): Performance | null {
  const game = session.game ?? session.result?.game;
  const c = session.challenge;
  let sweet: string | undefined;
  let specificLine: string | undefined;
  let cue: Cue;
  let act: RamiroAct = 'explain';
  if (session.phase === 'paused' || session.phase === 'cancelled') return null;
  if (you?.committed && 'pass' in you.committed && (scene === 'locked' || scene === 'reveal')) return null;
  if (scene === 'lobby') {
    if (session.phase !== 'lobby' || !session.eligibleGames.length || session.seats.length >= 3) return null;
    cue = session.seats.length === 2 ? 'lobby-pair' : session.seats.length === 1 ? 'lobby-one' : 'reception';
    act = cue === 'lobby-pair' ? 'approve' : 'welcome';
  } else if (!game) return null;
  else if (scene === 'choice') {
    const vote = session.vote;
    if (session.phase !== 'ready' || !vote?.closed || vote.selected !== game) return null;
    cue = vote.eligible.length === 1 ? 'vote-only' : vote.drawn && vote.tally?.[game] ? 'vote-tie' : `chosen-${game}`;
    act = cue === 'vote-tie' ? 'surprise' : game === 'cards' ? 'idea' : game === 'eyes' ? 'hint' : 'focus';
  } else if (scene === 'locked') {
    if (!you?.committed || session.phase !== 'active') return null;
    cue = `locked-${game}`;
    act = 'wait';
  } else if (scene === 'reveal') {
    if (session.phase !== 'reveal' || !c?.data.reveal) return null;
    const d = c.data;
    if (d.game !== game || !verdictVisible(session, now) || (you && !session.seats.some(s => s.seat === you.seat && s.inPlay))) return null;
    const players = session.seats.filter(s => s.inPlay);
    if (!players.length || now >= session.revealUntil!) return null;
    if (you) {
      if (you.lastPoints === undefined) return null;
      let empty = !you.committed;
      if (d.game === 'bancada') empty = !Object.keys(d.reveal?.placements[you.seat] ?? {}).length;
      const full = d.game === 'bancada' ? you.lastPoints === d.board.slots.length : you.lastPoints > 0;
      cue = empty ? `${game}-empty` : full ? `${game}-right` : game === 'bancada' && (you.lastPoints ?? 0) > 0 ? 'bancada-part' : `${game}-miss`;
      act = full || cue === 'bancada-part' ? 'approve' : empty ? 'explain' : 'encourage';
    } else if (d.game === 'eyes' && d.reveal) {
      if (!Object.values(d.reveal.answers).some(answer => answer != null)) return null;
      sweet = SWEETS[d.sweets[d.reveal.correct]].name;
      const hits = players.filter(s => d.reveal!.answers[s.seat] === d.reveal!.correct).length;
      cue = hits === players.length ? 'eyes-all' : hits === 1 ? 'eyes-one' : hits > 0 ? 'eyes-found' : 'eyes-missed';
      act = 'surprise';
    } else if (d.game === 'bancada' && d.reveal) {
      if (!Object.values(d.reveal.placements).some(plate => plate && Object.keys(plate).length)) return null;
      const counts = players.map(s => d.reveal!.correctSlots[s.seat]?.length ?? 0);
      cue = counts.every(n => n === d.board.slots.length) ? 'bancada-all' : counts.some(n => n === d.board.slots.length) ? 'bancada-perfect' : counts.some(n => n > 0) ? 'bancada-partial' : 'bancada-none';
      act = cue === 'bancada-perfect' || cue === 'bancada-all' ? 'reveal' : cue === 'bancada-partial' ? 'approve' : 'explain';
    } else {
      cue = 'cards-reveal'; act = 'idea';
      if (d.game === 'cards') {
        const line = d.reveal?.stageLine?.[lang];
        if (players.length && players.every(s => d.reveal!.accepted[s.seat]) && c.number % 2 === 0) cue = 'cards-all';
        else specificLine = line;
      }
    }
  } else if (scene === 'result') {
    if (!session.result || session.phase !== 'result') return null;
    if (now >= session.result.finalizedAt + 12_000) return null;
    const won = !you || session.result.winnerSeat === you.seat;
    cue = session.result.resolution?.method === 'final-draw' ? 'final-draw' : session.result.technicalDraw ? 'draw' : won && session.result.tiebreaksUsed ? 'win-extra' : won ? `win-${game}` : `lost-${game}`;
    act = cue === 'draw' || cue === 'final-draw' ? 'doubt' : won ? 'victory' : 'encourage';
  } else {
    if (session.phase !== 'closed' && session.phase !== 'result') return null;
    cue = `farewell-${game}`; act = 'approve';
  }
  const options = VOICE[lang][cue];
  const round = scene === 'reveal' || scene === 'locked' ? (c?.number ?? 1) - 1 + (c?.tiebreak ? 1 : 0) : 0;
  const index = (hash(session.sessionId + cue) + round) % options.length;
  const line = specificLine ?? options[index]!;
  const id = [session.sessionId, scene, (scene === 'locked' || scene === 'reveal') ? c?.challengeId : '', you?.seat ?? 'stage', cue, index].join('/');
  const intensity = scene === 'result' && (act === 'victory' || act === 'doubt') ? 3 : scene === 'reveal' || scene === 'choice' ? 2 : 1;
  return { id, intensity, line: sweet ? line.replace('{sweet}', sweet) : line, act };
}

// `*…*` is Ramiro himself slipping into Spanish: the voice's emphasis. `_…_` is a Spanish
// name or the word being studied, mentioned rather than spoken in character. Both read as Spanish.
export function lineParts(line: string): { text: string; es: boolean; term?: true }[] {
  return line.split(/(\*[^*]+\*|_[^_]+_)/).filter(Boolean).map(part =>
    /^\*[^*]+\*$/.test(part) ? { text: part.slice(1, -1), es: true }
    : /^_[^_]+_$/.test(part) ? { text: part.slice(1, -1), es: true, term: true }
    : { text: part, es: false });
}
