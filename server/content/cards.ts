import type { CardContent } from './types.ts';

// Main components from the Figma page universo ilustrativo, "verbo de cozinha". The card ID
// also names its isolated SVG. The fair release uses the Portuguese keys recorded with each illustration.
function fairCard(slug: string, lemmaEs: string, canonicalPt: string, alternatives: string[], semanticScope: string, difficulty: 1 | 2 | 3 = 2): CardContent {
  return {
    cardId: `card-${slug}`, lemmaEs, canonicalPt, acceptedPt: [canonicalPt, ...alternatives],
    illustrationRef: `/art/cards/${slug}.svg`, illustrationStatus: 'approved', semanticScope,
    status: 'approved', approvedBy: 'Product owner · fair release 2026-12-03', difficulty, cardPool: 'digital', contentRevision: 'cocina-2',
  };
}

export const CARDS_CATALOG: CardContent[] = [
  fairCard('aderezar', 'aderezar', 'temperar', ['temperar a salada'], 'Temperar uma salada.'),
  fairCard('anadir', 'añadir', 'acrescentar', ['adicionar', 'juntar'], 'Acrescentar um ingrediente à panela.'),
  fairCard('mezclar', 'mezclar', 'misturar', ['mesclar', 'misturar os ingredientes'], 'Misturar a massa com um fouet.', 1),
  fairCard('rebozar', 'rebozar', 'empanar', ['envolver em farinha'], 'Envolver o alimento em uma cobertura.'),
  fairCard('rellenar', 'rellenar', 'rechear', ['recheio', 'colocar recheio', 'por recheio', 'pôr recheio'], 'Rechear um pimentão.', 1),
  fairCard('trocear', 'trocear', 'cortar em pedaços', ['picar', 'cortar em pedacos menores'], 'Dividir o alimento em pedaços.'),
  fairCard('flambear', 'flambear', 'flambar', ['flambear'], 'Flambar na frigideira.'),
  fairCard('marinar', 'marinar', 'marinar', ['deixar marinando', 'deixar na marinada'], 'Deixar o peixe na marinada.'),
  fairCard('sofreir', 'sofreír', 'refogar', ['refogar os ingredientes'], 'Refogar ingredientes na panela.'),
  fairCard('espolvorear', 'espolvorear', 'polvilhar', ['salpicar'], 'Polvilhar açúcar sobre um bolo.'),
  fairCard('rallar', 'rallar', 'ralar', ['ralado'], 'Ralar queijo.'),
  fairCard('pelar', 'pelar', 'descascar', ['tirar a casca'], 'Descascar uma batata.'),
  fairCard('revolver', 'revolver', 'mexer', ['mexer o molho'], 'Mexer o molho na panela.'),
  fairCard('rebanar', 'rebanar', 'fatiar', ['cortar em fatias'], 'Fatiar o pão.'),
  fairCard('verter', 'verter', 'despejar', ['verter', 'derramar'], 'Despejar líquido em uma tigela.'),
  fairCard('cocer', 'cocer', 'cozinhar', ['cozer', 'cozinhar em água'], 'Cozinhar em água fervente.'),
  fairCard('hornear', 'hornear', 'assar no forno', ['assar', 'levar ao forno', 'por no forno', 'pôr no forno', 'forno'], 'Assar biscoitos no forno.', 1),
  fairCard('untar', 'untar', 'espalhar', ['untar', 'passar manteiga', 'engordurar', 'passar geleia'], 'Espalhar geleia sobre o pão.', 3),
  fairCard('cascar', 'cascar', 'quebrar um ovo', ['quebrar', 'quebrar o ovo'], 'Abrir a casca de um ovo.'),
  fairCard('guisar', 'guisar', 'ensopar', ['guisar', 'fazer um ensopado'], 'Preparar um guisado na panela.'),
  fairCard('escurrir', 'escurrir', 'escorrer', ['escorrer a massa'], 'Escorrer a massa no escorredor.'),
  fairCard('tamizar', 'tamizar', 'peneirar', ['peneirar a farinha'], 'Passar farinha por uma peneira.'),
  fairCard('machacar', 'machacar', 'socar', ['amassar', 'esmagar', 'pilar'], 'Socar batatas e alho.'),
  fairCard('licuar', 'licuar', 'liquidificar', ['bater no liquidificador'], 'Bater ingredientes no liquidificador.'),
  fairCard('exprimir', 'exprimir', 'espremer', ['espremer o suco'], 'Espremer frutas cítricas.'),
  fairCard('amasar', 'amasar', 'sovar a massa', ['sovar', 'sovar massa', 'amassar', 'amassar a massa', 'amassar massa'], 'Trabalhar a massa com as mãos.'),
  fairCard('saltear', 'saltear', 'saltear', ['saltear na frigideira'], 'Saltear massa na frigideira.'),
  fairCard('destapar', 'destapar', 'destampar', ['tirar a tampa', 'retirar a tampa'], 'Retirar a tampa da panela.'),
  fairCard('desmenuzar', 'desmenuzar', 'desfiar', ['desfazer em pedaços'], 'Desfiar o alimento com dois garfos.'),
  fairCard('sellar', 'sellar', 'selar', ['selar a carne'], 'Selar a carne na frigideira.'),
  fairCard('glasear', 'glasear', 'cobrir com glacê', ['glacear', 'aplicar glacê'], 'Aplicar glacê sobre um bolo.'),
  fairCard('desmoldar', 'desmoldar', 'desenformar', ['tirar da forma', 'desmoldar'], 'Retirar o bolo da forma.'),
];
