import type { CardContent } from './types.ts';

// Main components from 03 · brand assets / Illustration / Cocina. The card ID
// also names its isolated SVG. Portuguese keys remain under linguistic review.
function card(slug: string, lemmaEs: string, canonicalPt: string, alternatives: string[], semanticScope: string, difficulty: 1 | 2 | 3 = 2): CardContent {
  return {
    cardId: `card-${slug}`, lemmaEs, canonicalPt, acceptedPt: [canonicalPt, ...alternatives],
    illustrationRef: `/art/cards/${slug}.svg`, illustrationStatus: 'approved', semanticScope,
    status: 'development', approvedBy: null, difficulty, cardPool: 'digital', contentRevision: 'cocina-1',
  };
}

export const CARDS_CATALOG: CardContent[] = [
  card('aderezar', 'aderezar', 'temperar', ['temperar a salada'], 'Temperar uma salada.'),
  card('anadir', 'añadir', 'acrescentar', ['adicionar', 'juntar'], 'Acrescentar um ingrediente à panela.'),
  card('mezclar', 'mezclar', 'misturar', ['mesclar', 'misturar os ingredientes'], 'Misturar a massa com um fouet.', 1),
  card('rebozar', 'rebozar', 'empanar', ['envolver em farinha'], 'Envolver o alimento em uma cobertura.'),
  card('rellenar', 'rellenar', 'rechear', ['recheio', 'colocar recheio', 'por recheio', 'pôr recheio'], 'Rechear um pimentão.', 1),
  card('trocear', 'trocear', 'cortar em pedaços', ['picar', 'cortar em pedacos menores'], 'Dividir o alimento em pedaços.'),
  card('flambear', 'flambear', 'flambar', ['flambear'], 'Flambar na frigideira.'),
  card('marinar', 'marinar', 'marinar', ['deixar marinando', 'deixar na marinada'], 'Deixar o peixe na marinada.'),
  card('sofreir', 'sofreír', 'refogar', ['refogar os ingredientes'], 'Refogar ingredientes na panela.'),
  card('espolvorear', 'espolvorear', 'polvilhar', ['salpicar'], 'Polvilhar açúcar sobre um bolo.'),
  card('rallar', 'rallar', 'ralar', ['ralado'], 'Ralar queijo.'),
  card('pelar', 'pelar', 'descascar', ['tirar a casca'], 'Descascar uma batata.'),
  card('revolver', 'revolver', 'mexer', ['mexer o molho'], 'Mexer o molho na panela.'),
  card('rebanar', 'rebanar', 'fatiar', ['cortar em fatias'], 'Fatiar o pão.'),
  card('verter', 'verter', 'despejar', ['verter', 'derramar'], 'Despejar líquido em uma tigela.'),
  card('cocer', 'cocer', 'cozinhar', ['cozer', 'cozinhar em água'], 'Cozinhar em água fervente.'),
  card('hornear', 'hornear', 'assar no forno', ['assar', 'levar ao forno', 'por no forno', 'pôr no forno', 'forno'], 'Assar biscoitos no forno.', 1),
  card('untar', 'untar', 'espalhar', ['untar', 'passar manteiga', 'engordurar', 'passar geleia'], 'Espalhar geleia sobre o pão.', 3),
  card('cascar', 'cascar', 'quebrar um ovo', ['quebrar', 'quebrar o ovo'], 'Abrir a casca de um ovo.'),
  card('guisar', 'guisar', 'ensopar', ['guisar', 'fazer um ensopado'], 'Preparar um guisado na panela.'),
  card('escurrir', 'escurrir', 'escorrer', ['escorrer a massa'], 'Escorrer a massa no escorredor.'),
  card('tamizar', 'tamizar', 'peneirar', ['peneirar a farinha'], 'Passar farinha por uma peneira.'),
  card('machacar', 'machacar', 'socar', ['amassar', 'esmagar', 'pilar'], 'Socar batatas e alho.'),
  card('licuar', 'licuar', 'liquidificar', ['bater no liquidificador'], 'Bater ingredientes no liquidificador.'),
  card('exprimir', 'exprimir', 'espremer', ['espremer o suco'], 'Espremer frutas cítricas.'),
  card('amasar', 'amasar', 'sovar a massa', ['sovar', 'sovar massa', 'amassar', 'amassar a massa', 'amassar massa'], 'Trabalhar a massa com as mãos.'),
  card('saltear', 'saltear', 'saltear', ['saltear na frigideira'], 'Saltear massa na frigideira.'),
  card('destapar', 'destapar', 'destampar', ['tirar a tampa', 'retirar a tampa'], 'Retirar a tampa da panela.'),
  card('desmenuzar', 'desmenuzar', 'desfiar', ['desfazer em pedaços'], 'Desfiar o alimento com dois garfos.'),
  card('sellar', 'sellar', 'selar', ['selar a carne'], 'Selar a carne na frigideira.'),
  card('glasear', 'glasear', 'cobrir com glacê', ['glacear', 'aplicar glacê'], 'Aplicar glacê sobre um bolo.'),
  card('desmoldar', 'desmoldar', 'desenformar', ['tirar da forma', 'desmoldar'], 'Retirar o bolo da forma.'),
];
