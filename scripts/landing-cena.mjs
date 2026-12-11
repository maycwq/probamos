// Builds public/art/scene/landing-cena.svg: the landing poster (landing.svg, Figma 797:11515, flattened
// with Ramiro baked into its shapes) without his paths, the wall rebuilt where he stood. The home sets the
// welcome pose, the same drawing, over it. Run: node scripts/landing-cena.mjs
import fs from 'node:fs';
const P = new URL('../public/art/', import.meta.url).pathname;
const src = fs.readFileSync(P + 'scene/landing.svg', 'utf8');
const head = src.match(/^[\s\S]*?<svg[^>]*>/)[0]; const body = src.slice(head.length).replace(/<\/svg>\s*$/, '');
const parts = body.match(/<path[\s\S]*?\/>|<[a-z]+[\s\S]*?<\/[a-z]+>/g);
// The poster's elements that are Ramiro (by drawing order), and two slivers of his sleeve outline.
const ram = new Set([66, 67, 68, 69, 70, 71, 72, 81, 86, 87, 88, 89, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 140, 141, 142, 143, 144, 145, 146, 149, 172, 195, 196, 197, 198, 199, 200, 201, 203, 205, 206, 207, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 204, 208]);
const baked = parts.filter((_, i) => ram.has(i)).map(p => p.replace(/\sfill="[^"]*"/, ''));
const COUNTER = 781;
// The arch edges measured on the drawing (left half, bottom to top); the arch is symmetric about x = 1552.5,
// except where the artist laid her own cream piece (138) over his hair, which stays on top of the rebuild.
const AXIS = 1552.5;
const edgeM = [[1251.1, 328], [1251.3, 312], [1251.7, 304], [1252.3, 296], [1253.3, 288], [1254.7, 280], [1256.5, 272], [1258.9, 264], [1261.9, 256], [1265.4, 248], [1269.7, 240], [1274.7, 232], [1280.7, 224], [1288, 216], [1295, 209.3], [1300, 205.3], [1305, 201.3], [1310, 198], [1315, 194.8], [1320, 192], [1325, 189.3], [1330, 186.8], [1335, 184.6], [1340, 182.7], [1345, 180.7], [1350, 179], [1355, 177.4], [1360, 175.8], [1365, 174.4], [1370, 173.2], [1375, 172], [1380, 171], [1385, 170.1], [1390, 169.3], [1395, 168.5], [1400, 167.7], [1405, 167.1], [1410, 166.7], [1415, 166.2], [1420, 165.7], [1430, 165.1], [1440, 164.9], [1450, 164.8]];
const edgeI = [[1289.2, 328], [1289.4, 320], [1289.8, 312], [1290.7, 304], [1292.4, 296], [1294.4, 288], [1297.3, 280], [1300.7, 272], [1305.2, 264], [1310.5, 256], [1317, 248], [1325.1, 240], [1330, 236.1], [1335, 232.5], [1340, 229.3], [1345, 226.3], [1350, 223.5], [1355, 221.2], [1360, 218.9], [1365, 217], [1370, 215.3], [1375, 213.5], [1380, 212.1], [1385, 210.5], [1390, 209.3], [1395, 208], [1405, 205.6], [1415, 204], [1425, 203], [1437, 202.5]];
const arch = (half, bot) => { const l = half.map(([x, y]) => [x, y]); const r = half.slice().reverse().map(([x, y]) => [2 * AXIS - x, y]);
  const pts = [[half[0][0], bot], ...l, ...r, [2 * AXIS - half[0][0], bot]]; return 'M' + pts.map(([x, y]) => `${+x.toFixed(1)} ${y}`).join('L') + 'Z'; };
const stripes = [[1100, 1164, '#FFF4E6'], [1164, 1185, '#FCD999'], [1185, 1200, '#F59EB0'], [1200, 1212, '#DDA47B'], [1212, 1236, '#FCD999'], [1236, 1242, '#DDA47B'], [1242, 1252, '#F59EB0']];
// What stood behind him, rebuilt only where his silhouette was baked in. Two passes keep the poster's
// drawing order: pieces the artist laid over his hair (arch band, cream, bottle cap) stay on top of the
// first pass; the counter-top shape (192) still carries his body as a lobe, so a second pass covers it.
const fill = [
  `<rect x="1000" y="100" width="920" height="${COUNTER - 100}" fill="#FFF4E6"/>`,
  ...stripes.map(([a, b, c]) => `<rect x="${a}" y="318" width="${b - a}" height="${COUNTER - 318}" fill="${c}"/>`),
  `<rect x="1242" y="100" width="574" height="${COUNTER - 100}" fill="#F59EB0"/>`,
  `<path d="${arch(edgeM, COUNTER)}" fill="#FCD999"/>`,
  `<path d="${arch(edgeI, COUNTER)}" fill="#FFF4E6"/>`,
].join('');
const counterTop = parts[192].replace(/\sfill="[^"]*"/, '');
const defs = `<defs><mask id="ramiro-vao" maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080"><g fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round">${baked.join('')}</g></mask>`
  + `<mask id="ramiro-vao-balcao" maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080"><g fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round">${counterTop}</g></mask><g id="ramiro-vao-fundo">${fill}</g></defs>`;
const pass1 = `<g mask="url(#ramiro-vao)"><use href="#ramiro-vao-fundo"/></g>`;
const pass2 = `<g mask="url(#ramiro-vao)"><g mask="url(#ramiro-vao-balcao)"><use href="#ramiro-vao-fundo"/></g></g>`;
const FIRST_OVER_HAIR = 138;
const keep = parts.map((p, i) => ram.has(i) ? null : p);
const cena = [defs].concat(keep.map((p, i) => !p ? null : i === FIRST_OVER_HAIR ? pass1 + '\n' + p : i === 192 ? p + '\n' + pass2 : p).filter(Boolean));
fs.writeFileSync(P + 'scene/landing-cena.svg', head + '\n' + cena.join('\n') + '\n</svg>\n');
console.log('landing-cena.svg:', cena.length, 'elements');
