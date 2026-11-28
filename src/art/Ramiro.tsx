import type { CSSProperties } from 'react';

// Ramiro Migas' official performances (Figma 03 · brand assets, node 415:2425),
// named here by what he does in the experience. He is never the only carrier of
// an instruction, so the images are decorative for assistive technology.

export const RAMIRO = {
  welcome: { file: 'convite-recepcao-aberta', figma: '402:2425', w: 1107, h: 1341 },
  explain: { file: 'explicacao-um-detalhe', figma: '403:2429', w: 878, h: 1324 },
  focus: { file: 'explicacao-recheio-em-foco', figma: '403:2439', w: 1025, h: 1260 },
  wait: { file: 'ajuda-espere-um-instante', figma: '403:2431', w: 961, h: 1370 },
  hint: { file: 'pista-observe-a-textura', figma: '403:2442', w: 989, h: 1294 },
  suspense: { file: 'reacao-julgamento-cumplice', figma: '403:2428', w: 1198, h: 1296 },
  doubt: { file: 'reacao-desconfianca', figma: '403:2427', w: 731, h: 1390 },
  surprise: { file: 'reacao-surpresa-encantada', figma: '403:2435', w: 807, h: 1338 },
  idea: { file: 'descoberta-ideia-luminosa', figma: '403:2441', w: 1023, h: 1341 },
  reveal: { file: 'celebracao-grande-revelacao', figma: '403:2443', w: 1115, h: 1407 },
  victory: { file: 'celebracao-vitoria', figma: '403:2440', w: 918, h: 1381 },
  approve: { file: 'aprovacao-polegar', figma: '403:2434', w: 969, h: 1412 },
  encourage: { file: 'incentivo-mais-uma-tentativa', figma: '403:2444', w: 1011, h: 1387 },
} as const;

export type RamiroAct = keyof typeof RAMIRO;

export const ramiroUrl = (act: RamiroAct) => `/art/ramiro/${RAMIRO[act].file}.svg`;

export function Ramiro({ act, className, style }: { act: RamiroAct; className?: string; style?: CSSProperties }) {
  const pose = RAMIRO[act];
  return (
    <img
      src={ramiroUrl(act)}
      width={pose.w}
      height={pose.h}
      alt=""
      draggable={false}
      className={className}
      style={style}
    />
  );
}
