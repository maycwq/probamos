import { SWEETS } from '../shared/sweets.ts';
import type { Lang } from './lang.tsx';
import type { SessionView, YouView } from '../shared/protocol.ts';
import type { RamiroAct } from '../art/Ramiro.tsx';

// Authored performances, never generated live. The referee's public reveal is the
// boundary for culinary facts; private feedback may read only this phone's answer.
// Asterisks mark a Spanish segment. French is a proposed adaptation pending native review.

export const VOICE = {
  "pt": {
    "reception": [
      "Chega mais. Tenho um escândalo de confeitaria e testemunhas de menos.",
      "Nesta vitrine, até a migalha acha que é protagonista. Eu respeito.",
      "Preparei doces e uma quantidade absolutamente desnecessária de suspense."
    ],
    "chosen-eyes": [
      "Uma vitrine tão comportada. Desconfio profundamente.",
      "Os doces fazem cara de paisagem. Eu conheço essa gente.",
      "*Ojos de confitero*. Olhos de confeiteiro. A vitrine vai prestar depoimento."
    ],
    "chosen-bancada": [
      "Cada doce tem lugar marcado. Não fui eu. Quer dizer: fui eu.",
      "Uma bancada, quatro lugares e minha reputação de pessoa organizada.",
      "Hoje a confeitaria tem planta baixa. E eu, opiniões estruturais."
    ],
    "chosen-cards": [
      "Verbos de cozinha. Essas palavras não param quietas nem no dicionário.",
      "Uma palavra abre a cozinha inteira. Eu já estou de avental.",
      "*Probar* é provar. Meu verbo favorito. Tenho ampla experiência de campo."
    ],
    "locked-eyes": [
      "Meu parecer sobre a vitrine está sob sigilo. Um drama confidencial.",
      "Vou guardar minha cara de surpresa. Está difícil."
    ],
    "locked-bancada": [
      "As opiniões do chef estão descansando. Raridade histórica.",
      "Vou resistir a alinhar tudo com o cotovelo."
    ],
    "locked-cards": [
      "Minha língua está se segurando. Pela primeira vez na carreira.",
      "Vou mastigar o suspense. Sem dar o significado."
    ],
    "eyes-found": [
      "Flagraram o detalhe! *Ay*, e eu de avental simples num momento histórico.",
      "O doce tentou passar batido. Chamem a imprensa. Pode ser a do biscoito.",
      "Flagrante na vitrine. {sweet}, meu doce, quem cuidou do seu disfarce?"
    ],
    "eyes-missed": [
      "O detalhe fez uma fuga de cinema. Que desaforo bem executado.",
      "A vitrine guardou segredo. Vou conversar seriamente com esse mobiliário.",
      "Até eu ensaiei minha cara de surpresa. A vitrine levou a melhor."
    ],
    "bancada-perfect": [
      "Tudo no lugar. *Su señoría* pode guardar a régua. A régua sou eu.",
      "Até o último doce no prato certo. Minha bancada acaba de virar patrimônio.",
      "*De gala*, de avental de gala! Uma montagem dessas exige figurino."
    ],
    "bancada-partial": [
      "Tem doce no lugar certo. O projeto já tem alvará de confeitaria.",
      "Alguns lugares coincidiram. Meu arquiteto interior puxou uma cadeira.",
      "Há encontros certos nessa bancada. Eu trouxe solenidade para todos."
    ],
    "bancada-none": [
      "A bancada virou arte abstrata. Meu lado confeiteiro pede a planta.",
      "Esses doces fizeram excursão. Vamos ver o endereço de cada um.",
      "Cada doce resolveu morar em outro lugar. Minha régua está perplexa."
    ],
    "cards-reveal": [
      "Uma palavra, uma cozinha inteira fazendo barulho.",
      "O dicionário veio de avental. Finalmente se vestiu para a ocasião.",
      "Era verbo. Já ganhou cargo na confeitaria."
    ],
    "eyes-right": [
      "Achou. Já posso contratar você para fiscalizar minhas migalhas?",
      "*¡Lo has visto!* Você viu. O detalhe vai precisar de advogado.",
      "Olho clínico. Vou esconder meu medo atrás deste avental."
    ],
    "eyes-miss": [
      "O detalhe se achou muito esperto. Agora perdeu o disfarce.",
      "A vitrine tem seus truques. Eu também estou de olho nela."
    ],
    "eyes-empty": [
      "O detalhe está revelado. E fazendo pose, o atrevido.",
      "A vitrine abriu o jogo. Com um atraso dramático, naturalmente."
    ],
    "bancada-right": [
      "Quatro lugares, nenhum intruso. Vou canonizar essa bancada.",
      "*Impecable*. Impecável. Minha régua está emocionada."
    ],
    "bancada-part": [
      "Tem doce no lugar certo. Minha régua reconhece seus méritos.",
      "Uma parte se encontrou. A confeitaria registra em ata."
    ],
    "bancada-miss": [
      "Os doces mudaram de endereço. O mapa já está na mesa.",
      "Essa bancada tem opiniões próprias. A referência também."
    ],
    "bancada-empty": [
      "A bancada ficou livre para o grande desfile da referência.",
      "Os pratos aguardam. A composição já pode se apresentar."
    ],
    "cards-right": [
      "O palpite deu ponto. E olha que nem precisei sujar o fouet.",
      "*Eso*, é isso! O dicionário pediu a receita por escrito."
    ],
    "cards-miss": [
      "Verbo revelado. Vou fingir que não ensaiei essa entrada no espelho.",
      "A palavra abriu o jogo. O suspense pode tirar o avental."
    ],
    "cards-empty": [
      "A palavra se revelou. Fez questão da entrada triunfal.",
      "Sem palpite, mas com revelação. O verbo não perde a estreia."
    ],
    "win-eyes": [
      "Vitória à vista. Parem as batedeiras: temos fiscalização de migalhas!",
      "Venceu o olhar. Minha vitrine solicita proteção diplomática.",
      "Atenção, confeitaria: esse olhar merece moldura, pedestal e iluminação própria."
    ],
    "win-bancada": [
      "Segurem minha espátula que eu vou puxar o samba dessa bancada!",
      "*Permiso*, licença pro cortejo. Essa vitória sai em carro de sobremesa."
    ],
    "win-cards": [
      "O dicionário está de pé. As panelas exigem bis. Vitória!",
      "Temos vitória. Essa cozinha acaba de ganhar um verbo: ovacionar!",
      "*¡Bravo!* O avental exige discurso. Eu exijo uma entrada ainda maior!"
    ],
    "draw": [
      "Empate até o fim. Nem minha régua resolve. Inadmissivelmente magnífico.",
      "Não temos vencedor. Temos um impasse digno do conselho dos confeiteiros.",
      "Empatados. Vou precisar de um avental cerimonial para processar isso."
    ],
    "lost-eyes": [
      "Obrigado pelo olhar emprestado. A vitrine nunca mais vai ficar tão à vontade."
    ],
    "lost-bancada": [
      "Obrigado pela visita à bancada. Meu perfeccionismo mandou cumprimentos."
    ],
    "lost-cards": [
      "Obrigado por entrar nessa cozinha de palavras. O dicionário ficou cheio de si."
    ],
    "farewell-eyes": [
      "A vitrine volta à pose de inocente. Eu não caio mais nessa."
    ],
    "farewell-bancada": [
      "Vou conferir os pratos. Por afeto, claro. Puro afeto geométrico."
    ],
    "farewell-cards": [
      "O dicionário pode descansar. Meu drama ainda tem expediente."
    ]
  },
  "es": {
    "reception": [
      "Pasad, pasad. He puesto la mesa y, por si acaso, los focos.",
      "Tengo hojaldre de sobra y testigos de menos. Acercaos.",
      "Hoy estreno delantal. Naturalmente, lo he anunciado en la vitrina."
    ],
    "chosen-eyes": [
      "Demasiada tranquilidad en ese escaparate. No me fío un pelo.",
      "Estos dulces ponen cara de no haber roto un plato. Ya.",
      "Ojos de confitero. Aquí hasta una miga tiene antecedentes."
    ],
    "chosen-bancada": [
      "Cada dulce en su sitio. Mi manía tiene hoy plano de obra.",
      "Cuatro sitios y mi reputación de hombre ordenado. Casi nada.",
      "La bancada. He venido a poner orden. Y a exagerar su importancia."
    ],
    "chosen-cards": [
      "Verbos de cocina. Ni en el diccionario se están quietos.",
      "Una palabra y ya tengo que sacar el delantal de los grandes acontecimientos.",
      "Mi verbo favorito es probar. Llevo años investigándolo, por puro rigor."
    ],
    "locked-eyes": [
      "Mi opinión del escaparate es secreto de obrador.",
      "Estoy guardando mi cara de sorpresa. Me cuesta una barbaridad."
    ],
    "locked-bancada": [
      "No voy a tocar nada. Que conste el esfuerzo sobrehumano.",
      "Mi escuadra y yo estamos meditando."
    ],
    "locked-cards": [
      "Me estoy mordiendo la lengua. Todo un hito profesional.",
      "El significado y yo hemos firmado un pacto de silencio."
    ],
    "eyes-found": [
      "¡Lo habéis visto! Hasta el azúcar glas va a pedir escolta.",
      "¡Al descubierto! {sweet}, cariño, despide a tu sastre.",
      "Menudo ojo. Esta vitrina ya no puede guardar ni un secreto de nata."
    ],
    "eyes-missed": [
      "El detalle se ha fugado con una elegancia que me indigna.",
      "El escaparate ha guardado el secreto. Tendré unas palabras con el mueble.",
      "Yo con mi cara de sorpresa ensayada, y el escaparate tan campante."
    ],
    "bancada-perfect": [
      "Ni un dulce fuera de sitio. Mi escuadra acaba de presentar la dimisión.",
      "Esto no es una bancada. Es un monumento al ángulo correcto.",
      "Todo en su sitio. Mi manía del orden acaba de ponerse a aplaudir."
    ],
    "bancada-partial": [
      "Hay dulces en su sitio. A los demás les ha dado por hacer turismo.",
      "Parte del reparto ha dado con su marca. Mi batuta puede respirar."
    ],
    "bancada-none": [
      "Los dulces se han mudado sin dejar dirección. Muy considerado.",
      "Arte abstracto sobre la bancada. Mi escuadra pide explicaciones.",
      "Cada dulce por su lado. Voy a sacar el plano con toda la solemnidad."
    ],
    "cards-reveal": [
      "Una palabra y todo el obrador alborotado.",
      "El diccionario ha venido con delantal. Por fin se viste como es debido.",
      "Era un verbo. Ya pide despacho en la pastelería."
    ],
    "eyes-right": [
      "Lo has visto. Mi escaparate va a necesitar abogado.",
      "Ese ojo merece contrato de inspector de migas.",
      "¡Anda! Voy a esconder mi asombro detrás del delantal."
    ],
    "eyes-miss": [
      "El detalle iba de listo. Ya se le ha acabado el disfraz.",
      "El escaparate tiene sus trucos. Ahora ya conocemos este."
    ],
    "eyes-empty": [
      "El detalle ya está a la vista. Y encima posa, el muy fresco.",
      "El escaparate lo cuenta todo. Con su pausa teatral, claro."
    ],
    "bancada-right": [
      "Cuatro sitios, ni un intruso. Habrá que canonizar la bancada.",
      "Impecable. Mi escuadra se ha emocionado y no sabe disimular."
    ],
    "bancada-part": [
      "Hay dulces en su sitio. Mi escuadra reconoce el mérito.",
      "Una parte ha encajado. Que conste en acta de pastelería."
    ],
    "bancada-miss": [
      "Los dulces han cambiado de domicilio. El plano ya está servido.",
      "Esta bancada tiene criterio propio. La referencia, también."
    ],
    "bancada-empty": [
      "La bancada ha dejado sitio al gran desfile de la referencia.",
      "Los platos esperan. La composición ya puede hacer su entrada."
    ],
    "cards-right": [
      "Ese significado está clavado. El diccionario acaba de ganar un delantal.",
      "¡Eso es! La palabra ya puede fichar en el obrador."
    ],
    "cards-miss": [
      "El verbo se ha descubierto. Mi entrada llevaba ensayada desde ayer.",
      "La palabra lo ha contado todo. El suspense puede irse a casa."
    ],
    "cards-empty": [
      "La palabra se ha revelado. Exigía una entrada triunfal.",
      "Sin propuesta, pero con estreno. El verbo no se pierde su gran noche."
    ],
    "win-eyes": [
      "¡Que repiquen las cucharillas! Ese ojo merece palco propio.",
      "Alzad la manga pastelera. Hoy nombramos inspector de migas."
    ],
    "win-bancada": [
      "¡Declaro esta bancada monumento nacional del orden!",
      "¡Quieto el rodillo! Tenemos una victoria con plano de arquitecto.",
      "¡Qué categoría! Hasta mi escuadra está haciendo reverencias."
    ],
    "win-cards": [
      "¡El diccionario, en pie! Las cazuelas piden otra. Victoria.",
      "Tenemos victoria. Y un verbo nuevo en el obrador: ovacionar.",
      "¡Menudo final! El delantal pide discurso. Yo, otro acto."
    ],
    "draw": [
      "Empatados hasta el final. Ni mi escuadra lo resuelve. Qué escándalo tan bien hecho.",
      "Sin ganador. Este empate requiere pleno extraordinario de confiteros.",
      "Empatados. Voy a necesitar el delantal de las grandes deliberaciones."
    ],
    "lost-eyes": [
      "Gracias por prestar esos ojos. El escaparate ya no estará tan tranquilo."
    ],
    "lost-bancada": [
      "Gracias por pasar por la bancada. Mi manía del orden manda recuerdos."
    ],
    "lost-cards": [
      "Gracias por entrar en esta cocina de palabras. El diccionario está encantado consigo mismo."
    ],
    "farewell-eyes": [
      "El escaparate vuelve a hacerse el inocente. A otro con ese cuento."
    ],
    "farewell-bancada": [
      "Voy a revisar los platos. Por cariño. Un cariño rigurosamente geométrico."
    ],
    "farewell-cards": [
      "El diccionario puede descansar. Mi drama aún tiene horario de obrador."
    ]
  },
  "en": {
    "reception": [
      "Come closer. The icing has set and so has my opening night.",
      "I dusted the counter. Then I dusted my entrance. One must prepare.",
      "My pastry case has an opening for witnesses. Excellent timing."
    ],
    "chosen-eyes": [
      "That display looks innocent. I find this deeply suspicious.",
      "The sweets are acting casual. I know a rehearsed performance when I see one.",
      "A pastry chef’s eye. Even a crumb has a publicist in this window."
    ],
    "chosen-bancada": [
      "Four places. My reputation for order is taking this personally.",
      "The counter has a floor plan. My perfectionism has brought a clipboard.",
      "Every sweet has a place. I have made this a constitutional matter."
    ],
    "chosen-cards": [
      "Kitchen verbs. Words that refuse to sit quietly in a dictionary.",
      "One word opens a kitchen. I have dressed for the occasion.",
      "*Probar*: to taste. My favourite verb. Years of delicious fieldwork."
    ],
    "locked-eyes": [
      "My display-window opinions are under pastry-chef privilege.",
      "Saving my surprised face. This is an enormous professional sacrifice."
    ],
    "locked-bancada": [
      "I shall touch nothing. Please record the scale of my restraint.",
      "My ruler and I are taking a moment."
    ],
    "locked-cards": [
      "Holding my tongue. A career first.",
      "The meaning and I have signed a silence agreement."
    ],
    "eyes-found": [
      "Caught in the act. *Caramba*, even my crumbs need an alibi.",
      "Stop the whisk. The name on every crumb’s lips? {sweet}.",
      "Sharp eyes! I shall have to frost my secrets a little thicker."
    ],
    "eyes-missed": [
      "The detail escaped. An outrageously well-executed pastry heist.",
      "The display kept its secret. I shall have words with the furniture.",
      "I rehearsed my surprised face. The display stole the scene anyway."
    ],
    "bancada-perfect": [
      "Places, please… Oh. Everyone IS in place. Who upstaged my clipboard?",
      "*Bravo*, every sweet hit its mark. Someone get the plates an agent."
    ],
    "bancada-partial": [
      "Some sweets found their places. The project has planning permission.",
      "Exact matches on the counter. My inner architect has pulled up a chair.",
      "There are matches here. I have brought ceremonial paperwork."
    ],
    "bancada-none": [
      "The sweets moved without leaving an address. My ruler is appalled.",
      "Abstract art on the counter. My inner pastry chef requests the floor plan.",
      "Every sweet chose a new neighbourhood. Time to unveil the map."
    ],
    "cards-reveal": [
      "One word. An entire kitchen making an entrance.",
      "The dictionary wore an apron. At last, appropriate dress.",
      "It was a verb. Now it wants an office in the bakery."
    ],
    "eyes-right": [
      "You spotted it. My display may need legal representation.",
      "That eye deserves a position in crumb inspection.",
      "*¡Lo has visto!* You saw it. I shall hide my astonishment behind this apron."
    ],
    "eyes-miss": [
      "The detail thought it was clever. Its disguise has now expired.",
      "The display has tricks. This one is officially out in the open."
    ],
    "eyes-empty": [
      "The detail is out. And posing for photographs, the little diva.",
      "The display has told all. After a theatrical pause, naturally."
    ],
    "bancada-right": [
      "Four places, no intruders. I may have to canonise this counter.",
      "*Impecable*. Impeccable. My ruler is quietly overcome."
    ],
    "bancada-part": [
      "Some sweets found their places. My ruler acknowledges the achievement.",
      "Part of the picture matched. The bakery is entering it in the minutes."
    ],
    "bancada-miss": [
      "The sweets changed addresses. The map is now on the table.",
      "This counter has opinions. So does the reference."
    ],
    "bancada-empty": [
      "An open counter for the reference’s grand parade.",
      "The plates are waiting. The composition may make its entrance."
    ],
    "cards-right": [
      "Word served, chef. My dictionary would like the recipe.",
      "*Eso es!* Spot on. Even the index is licking its fingers."
    ],
    "cards-miss": [
      "The verb is revealed. I have rehearsed this entrance in three mirrors.",
      "The word has told all. Suspense may take off its apron."
    ],
    "cards-empty": [
      "The word is revealed. It insisted on a proper opening night.",
      "No guess, still a grand reveal. This verb never misses its premiere."
    ],
    "win-eyes": [
      "Stop the mixers! A victory for the eye. Crumbs everywhere, take notice.",
      "That eye wins. My display has requested diplomatic protection.",
      "*¡Bravo!* This eye needs a frame, a pedestal, and entirely unnecessary lighting."
    ],
    "win-bancada": [
      "I declare this counter a national monument to alignment!",
      "Hold the rolling pin. A victory with architectural credentials!",
      "*¡Qué categoría!* Such class. Even my ruler is taking a bow."
    ],
    "win-cards": [
      "Clear the counter. That vocabulary deserves a standing ovation in oven gloves.",
      "A toast to our wordsmith! Actual toast. I brought butter."
    ],
    "draw": [
      "Tied to the end. Even my ruler cannot settle this magnificent scandal.",
      "No winner. An emergency council of pastry chefs may be required.",
      "A tie. I need my ceremonial apron for this level of deliberation."
    ],
    "lost-eyes": [
      "Thank you for lending us your eyes. The display will never feel quite so safe."
    ],
    "lost-bancada": [
      "Thank you for visiting the counter. My perfectionism sends its regards."
    ],
    "lost-cards": [
      "Thank you for entering this kitchen of words. The dictionary is terribly pleased with itself."
    ],
    "farewell-eyes": [
      "The display is looking innocent again. I am no longer convinced."
    ],
    "farewell-bancada": [
      "I shall check the plates. Out of affection. Strictly geometrical affection."
    ],
    "farewell-cards": [
      "The dictionary may rest. My drama still has a kitchen shift to finish."
    ]
  },
  "fr": {
    "reception": [
      "Entrez donc. Le sucre glace est tombé, le rideau peut se lever.",
      "Ma vitrine reçoit. J’ai même repassé le tablier des grandes occasions.",
      "Approchez. Cette miette a un secret et moi, un public."
    ],
    "chosen-eyes": [
      "Cette vitrine a l’air sage. Beaucoup trop sage à mon goût.",
      "Ces douceurs prennent un air innocent. Je connais ce genre de comédie.",
      "L’œil du pâtissier. Ici, même une miette soigne son entrée."
    ],
    "chosen-bancada": [
      "Quatre places. Ma réputation d’homme ordonné est en jeu.",
      "Le comptoir a son plan. Mon perfectionnisme a pris des notes.",
      "Chaque douceur a sa place. J’en ai fait une affaire d’État."
    ],
    "chosen-cards": [
      "Des verbes de cuisine. Même dans le dictionnaire, ils ne tiennent pas en place.",
      "Un mot ouvre toute une cuisine. J’ai sorti le tablier des grandes occasions.",
      "*Probar*, goûter. Mon verbe préféré. Des années de recherche sur le terrain."
    ],
    "locked-eyes": [
      "Mon avis sur la vitrine relève du secret de pâtissier.",
      "Je réserve mon air surpris. Quel sacrifice professionnel."
    ],
    "locked-bancada": [
      "Je ne touche à rien. Qu’on mesure cet effort surhumain.",
      "Ma règle et moi prenons un instant de recul."
    ],
    "locked-cards": [
      "Je retiens ma langue. Une première dans ma carrière.",
      "Le sens du mot et moi avons signé un pacte de silence."
    ],
    "eyes-found": [
      "Démasqué ! Un détail pareil, ça se fête à la petite cuillère d’argent.",
      "Le secret de {sweet} est éventé. Mon éventail aussi, quelle émotion !"
    ],
    "eyes-missed": [
      "Le détail s’est échappé. Un cambriolage de pâtisserie remarquablement exécuté.",
      "La vitrine a gardé son secret. Je vais m’expliquer avec ce meuble.",
      "Mon air surpris était prêt. La vitrine m’a tout de même volé la scène."
    ],
    "bancada-perfect": [
      "*Olé*, tout est à sa place ! Même mon trac a trouvé son assiette.",
      "Les douceurs sont en place. Vite, un cadre ! Cette table entre au musée."
    ],
    "bancada-partial": [
      "Quelques douceurs à leur place. Les autres réclament un plan de table.",
      "Des retrouvailles sur certaines assiettes ! J’en ai la toque de travers."
    ],
    "bancada-none": [
      "Les douceurs ont déménagé sans laisser d’adresse. Ma règle est outrée.",
      "De l’art abstrait sur le comptoir. Mon côté pâtissier réclame le plan.",
      "Chacune a choisi son quartier. Le plan peut faire son entrée."
    ],
    "cards-reveal": [
      "Un mot, et toute la cuisine fait son numéro.",
      "Le dictionnaire est venu en tablier. Enfin une tenue convenable.",
      "C’était un verbe. Il réclame déjà un bureau à la pâtisserie."
    ],
    "eyes-right": [
      "Tu l’as vu. Ma vitrine va devoir prendre un avocat.",
      "Cet œil mérite un poste à l’inspection des miettes.",
      "*¡Lo has visto!* Tu l’as repéré. Je cache mon étonnement derrière le tablier."
    ],
    "eyes-miss": [
      "Le détail se croyait malin. Son déguisement vient d’expirer.",
      "La vitrine a ses astuces. Celle-ci est désormais au grand jour."
    ],
    "eyes-empty": [
      "Le détail est révélé. Et il prend la pose, le petit insolent.",
      "La vitrine a tout avoué. Après sa pause théâtrale, bien sûr."
    ],
    "bancada-right": [
      "Quatre places, aucun intrus. Il va falloir canoniser ce comptoir.",
      "*Impecable*. Impeccable. Ma règle est émue aux larmes."
    ],
    "bancada-part": [
      "Des douceurs à la bonne place. Ma règle en reconnaît le mérite.",
      "Une partie a trouvé sa place. La pâtisserie le consigne au registre."
    ],
    "bancada-miss": [
      "Les douceurs ont changé d’adresse. Le plan est maintenant sur la table.",
      "Ce comptoir a ses idées. La référence aussi."
    ],
    "bancada-empty": [
      "Un comptoir libre pour le grand défilé de la référence.",
      "Les assiettes attendent. La composition peut faire son entrée."
    ],
    "cards-right": [
      "Touché ! Voilà un verbe bon pour le service.",
      "*Sí*, c’est ça ! Mon dictionnaire demande une deuxième portion."
    ],
    "cards-miss": [
      "Le verbe est révélé. J’ai répété cette entrée devant trois miroirs.",
      "Le mot a tout raconté. Le suspense peut retirer son tablier."
    ],
    "cards-empty": [
      "Le mot est révélé. Il tenait absolument à sa première.",
      "Pas de proposition, mais une grande révélation. Le verbe ne rate pas son entrée."
    ],
    "win-eyes": [
      "Arrêtez les batteurs ! Victoire de l’œil. Que les miettes se tiennent bien !",
      "Cet œil a gagné. Ma vitrine demande une protection diplomatique.",
      "*¡Bravo!* Cet œil mérite un cadre, un piédestal et un éclairage démesuré."
    ],
    "win-bancada": [
      "Roulement de fouets ! La brigade salue le grand prix du plan de table.",
      "*Maestro*, quelle table ! Ma toque fait une révérence. Avec moi dedans."
    ],
    "win-cards": [
      "Le dictionnaire est debout. Les casseroles réclament un rappel. Victoire !",
      "Victoire ! Il nous faut un nouveau verbe en cuisine : ovationner !",
      "*¡Bravo!* Le tablier exige un discours. Moi, une entrée encore plus grande !"
    ],
    "draw": [
      "À égalité jusqu’au bout. Même ma règle ne tranche pas ce magnifique scandale.",
      "Pas de vainqueur. Il faut convoquer le conseil extraordinaire des pâtissiers.",
      "Une égalité. Il me faut le tablier des grandes délibérations."
    ],
    "lost-eyes": [
      "Merci d’avoir prêté tes yeux. La vitrine ne sera plus jamais aussi tranquille."
    ],
    "lost-bancada": [
      "Merci pour ta visite au comptoir. Mon perfectionnisme te salue."
    ],
    "lost-cards": [
      "Merci d’être entré dans cette cuisine de mots. Le dictionnaire est ravi de lui-même."
    ],
    "farewell-eyes": [
      "La vitrine reprend son air innocent. Je ne suis plus dupe."
    ],
    "farewell-bancada": [
      "Je vais vérifier les assiettes. Par affection. Une affection strictement géométrique."
    ],
    "farewell-cards": [
      "Le dictionnaire peut se reposer. Mon théâtre a encore du service."
    ]
  }
} as const;

const ACTIONS: Partial<Record<string, Record<Lang, string>>> = {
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
    "pt": "*Relleno*: recheio. Duas tampas, um protagonista. Não me peçam neutralidade.",
    "es": "Rellenar. Dos tapas y un protagonista en medio. No me pidáis neutralidad.",
    "en": "*Relleno*, the filling. Two cookie layers, one leading role. I cannot be impartial.",
    "fr": "*Relleno*, la garniture. Deux biscuits, un premier rôle. Je refuse la neutralité."
  },
  "mezclar": {
    "pt": "Misturar. Uma reunião de ingredientes sem qualquer respeito pelo espaço pessoal.",
    "es": "Mezclar. Reunión de ingredientes sin el menor respeto por el espacio personal.",
    "en": "Mixing. An ingredient meeting with absolutely no personal boundaries.",
    "fr": "Mélanger. Une réunion d’ingrédients sans le moindre respect de l’espace personnel."
  },
  "estirar": {
    "pt": "Abrir a massa. O rolo transforma um montinho em imóvel de grande extensão.",
    "es": "Estirar. El rodillo convierte un montoncito en una finca de gran extensión.",
    "en": "Rolling dough out. A small lump acquires a frankly excessive floor plan.",
    "fr": "Étaler la pâte. Une petite boule acquiert une superficie franchement démesurée."
  },
  "rallar": {
    "pt": "Um ingrediente entrou no ralador. Saiu a bateria inteira do bloco.",
    "es": "Rallar. Entró uno. Han salido tantos que me falta vajilla.",
    "en": "Grating. One guest went in. Now I need a thousand tiny name tags.",
    "fr": "Râper. Cette pluie de copeaux ? Les confettis de ma cuisine."
  },
  "enfriar": {
    "pt": "Esfriar. Até o doce precisa baixar o tom. Eu, evidentemente, não.",
    "es": "Enfriar. Hasta el dulce necesita bajar los humos. Yo, naturalmente, no.",
    "en": "Cooling. Even pastry needs to calm down. I, obviously, am exempt.",
    "fr": "Refroidir. Même le gâteau doit se calmer. Moi, évidemment, je suis dispensé."
  },
  "cortar": {
    "pt": "Cortar. Uma massa, vários discos. Já temos elenco para a temporada inteira.",
    "es": "Cortar. Una masa, varios discos. Tenemos reparto para toda la temporada.",
    "en": "Cutting. One sheet, several discs. We have a cast for the entire season.",
    "fr": "Découper. Une pâte, plusieurs disques. La troupe est prête pour toute la saison."
  },
  "refrigerar": {
    "pt": "Refrigerar. A massa foi à geladeira pensar na vida. Com endereço fixo.",
    "es": "Refrigerar. La masa se retira a la nevera a meditar. Con domicilio fijo.",
    "en": "Refrigerating. Dough retires to the fridge to consider its next performance.",
    "fr": "Réfrigérer. La pâte se retire au réfrigérateur pour préparer son prochain rôle."
  },
  "untar": {
    "pt": "Untar. A manteiga deslizou na forma e já quer desfilar de novo.",
    "es": "Untar. Esa capa de mantequilla merece alfombra roja. Que no resbale.",
    "en": "Greasing the tin. Butter just negotiated a very smooth exit for the cake.",
    "fr": "Graisser le moule. Une noisette de beurre et le gâteau prend la sortie des artistes."
  }
};

type Cue = keyof typeof VOICE.pt;
export type Moment = 'reception' | 'chosen-eyes' | 'chosen-bancada' | 'chosen-cards';
export interface Performance { line: string; act: RamiroAct }

function hash(value: string): number {
  let h = 0;
  for (const char of value) h = (Math.imul(h, 31) + char.codePointAt(0)!) >>> 0;
  return h;
}

export function ramiroLine(lang: Lang, moment: Moment, seed: string | number = 0): string {
  const options = VOICE[lang][moment];
  return options[typeof seed === 'number' ? Math.abs(seed) % options.length : hash(seed + moment) % options.length]!;
}

/** Stable within a session and cue; successive regular rounds rotate instead of re-rolling on redraw. */
export function ramiroScene(lang: Lang, session: SessionView, scene: 'locked' | 'reveal' | 'result' | 'farewell', you?: YouView, now = Infinity): Performance | null {
  const game = session.game ?? session.result?.game;
  if (!game || session.phase === 'paused' || session.phase === 'cancelled') return null;
  const c = session.challenge;
  let sweet: string | undefined;
  let cue: Cue;
  let act: RamiroAct = 'explain';
  if (scene === 'locked') {
    if (!you?.committed || session.phase !== 'active') return null;
    cue = `locked-${game}`;
    act = 'wait';
  } else if (scene === 'reveal') {
    if (session.phase !== 'reveal' || !c?.data.reveal) return null;
    const d = c.data;
    if (d.game === 'cards' && (!d.reveal || now < d.reveal.flipEndsAt)) return null;
    if (you) {
      let empty = !you.committed;
      if (d.game === 'bancada') empty = !Object.keys(d.reveal?.placements[you.seat] ?? {}).length;
      const full = d.game === 'bancada' ? (you.lastPoints ?? 0) === d.board.slots.length : (you.lastPoints ?? 0) > 0;
      cue = empty ? `${game}-empty` : full ? `${game}-right` : game === 'bancada' && (you.lastPoints ?? 0) > 0 ? 'bancada-part' : `${game}-miss`;
      act = full ? 'approve' : empty ? 'explain' : 'encourage';
    } else if (d.game === 'eyes' && d.reveal) {
      if (!Object.values(d.reveal.answers).some(answer => answer != null)) return null;
      sweet = SWEETS[d.sweets[d.reveal.correct]].name;
      cue = Object.values(d.reveal.answers).some(a => a === d.reveal!.correct) ? 'eyes-found' : 'eyes-missed';
      act = 'surprise';
    } else if (d.game === 'bancada' && d.reveal) {
      if (!Object.values(d.reveal.placements).some(plate => plate && Object.keys(plate).length)) return null;
      const counts = Object.values(d.reveal.correctSlots).map(v => v?.length ?? 0);
      cue = counts.some(n => n === d.board.slots.length) ? 'bancada-perfect' : counts.some(n => n > 0) ? 'bancada-partial' : 'bancada-none';
      act = cue === 'bancada-perfect' ? 'reveal' : cue === 'bancada-partial' ? 'approve' : 'explain';
    } else {
      cue = 'cards-reveal'; act = 'idea';
      if (d.game === 'cards') {
        const line = ACTIONS[d.card.lemmaEs]?.[lang];
        if (line) return { line, act };
      }
    }
  } else if (scene === 'result') {
    if (!session.result || session.phase !== 'result') return null;
    const won = !you || session.result.winnerSeat === you.seat;
    cue = session.result.technicalDraw ? 'draw' : won ? `win-${game}` : `lost-${game}`;
    act = cue === 'draw' ? 'doubt' : won ? 'victory' : 'encourage';
  } else {
    if (session.phase !== 'closed' && session.phase !== 'result') return null;
    cue = `farewell-${game}`; act = 'approve';
  }
  const options = VOICE[lang][cue];
  const round = scene === 'reveal' || scene === 'locked' ? (c?.number ?? 1) - 1 + (c?.tiebreak ? 1 : 0) : 0;
  const index = (hash(session.sessionId + cue) + round) % options.length;
  const line = options[index]!;
  return { line: sweet ? line.replace('{sweet}', sweet) : line, act };
}

export function lineParts(line: string): { text: string; es: boolean }[] {
  return line.split(/(\*[^*]+\*)/).filter(Boolean).map(part => part.startsWith('*') ? { text: part.slice(1, -1), es: true } : { text: part, es: false });
}
