// node export.mjs <out>: writes every proposal drawing as plain, editable SVG
import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
const here=path.dirname(new URL(import.meta.url).pathname),out=path.resolve(process.argv[2]||`${here}/../svg`);
for(const f of ['curve','hands','ramiro','poses','word','sweets','type','qr','pieces'])vm.runInThisContext(fs.readFileSync(`${here}/${f}.js`,'utf8'));
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f¿?]/g,'').trim().replace(/\s+/g,'-');
const w=(n,vb,s)=>{const [,,W,H]=vb.split(' ');const p=`${out}/${n}.svg`;fs.mkdirSync(path.dirname(p),{recursive:true});s=s.replace(/ ([a-z]+)=([^"\s>\/]+)(?=[\s>\/])/g,' $1="$2"');s=s.replace(/(d="[^"]*")/g,m=>m.replace(/-?\d+\.\d{2,}/g,v=>String(+(+v).toFixed(1))));fs.writeFileSync(p,`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${vb}">${s}</svg>\n`)};
const G=WORD.glyphs(),N=PZ.N,at=(i,x,y,k,f)=>`<path transform="translate(${x} ${y}) scale(${k})" d="${G[i][1]}" fill="${f}" fill-rule="evenodd"/>`;
for(const [n,c] of [['tinta',N.ink],['creme',N.cream],['preto','#000000']])w(`assinatura/principal-${n}`,'0 0 1420 356',WORD.svg(c));
w('assinatura/abertura','0 0 1500 640',at(0,0,-10,1.75,N.rose)+at(9,1500-2485,30,1.75,N.rose)+[1,2,3,4,5,6,7,8].map(i=>at(i,205,170,.81,N.ink)).join(''));
w('assinatura/escada','0 0 1104 645',[0,1,2,3].map(i=>at(i,0,0,1,N.ink)).join('')+[4,5,6,7,8,9].map(i=>at(i,-318,290,1,N.ink)).join(''));
w('assinatura/simbolo','0 0 368 330',at(0,0,0,1,N.ink)+at(9,-1052,0,1,N.ink));
w('assinatura/icone-app','0 0 512 512',PZ.icono());w('assinatura/avatar-ramiro','0 0 512 512',PZ.iconoRamiro());w('assinatura/selo','0 0 400 400',PZ.sello());
for(const k in POSES)w('ramiro/'+slug(k),'-80 -20 1760 1920',ramiro(POSES[k]));
for(const k in SWEETS)w('doces/'+slug(k),'0 0 800 640',SWEETS[k]());
for(const k in BANDS)w('capas/'+slug(k),'0 0 700 1000',PZ.capas(k));
for(const [k,v] of Object.entries(PZ.icons()))w('icones/'+slug(k),'0 0 96 96',v.replaceAll('currentColor',N.ink));
const cap=(n,t,c,y,c2=c,ly=42)=>PZ.capas(n)+txt(n,40,y,n.length>9?86:128,c)+txt(t,44,944,30,c2,'Bold')+PZ.word(504,ly,156,c2);
w('pecas/cartaz-a-que-no','0 0 700 1000',PZ.principal());w('pecas/cartaz-secreto','0 0 700 1000',PZ.relleno());w('pecas/cartaz-ojo','0 0 700 1000',PZ.ojo());w('pecas/cartaz-que-lleva','0 0 700 1000',PZ.lleva());w('pecas/placa-entrada','0 0 700 1000',PZ.entrada());w('pecas/placa-ya-vuelvo','0 0 700 1000',PZ.vuelvo());
w('pecas/sabor-maicena','0 0 700 1000',cap('maicena','lleva coco. lo demás es cuento.',N.cream,470,N.ink));w('pecas/sabor-king-kong','0 0 700 1000',cap('king kong','tres alturas y una opinión sobre todo.',N.ink,150,N.ink,862));w('pecas/sabor-principe','0 0 700 1000',cap('príncipe','no es un postre: es un peinado.',N.plum,240));w('pecas/sabor-clasico-negro','0 0 700 1000',cap('clásico negro','elegante. dice que viene de noche.',N.cream,540));
w('pecas/vitrina','0 0 1600 900',PZ.vitrina());w('padroes/signos','0 0 900 900',PZ.patron(900,900));w('padroes/doze-capas','0 0 1200 1000',PZ.capa12(1200,1000));

if(fs.existsSync(`${here}/ramiro_b.js`)){vm.runInThisContext(fs.readFileSync(`${here}/alt.js`,'utf8'));const p={...POSES.indignado,lidN:.5,lidF:.5,brNt:.4,brFt:.4};w('exploracao/a-limpar','-60 -40 900 860',altA());w('exploracao/c-extremo','-80 -20 1760 1920',altC());w('exploracao/d-recomendada','-80 -20 1760 1920',ramiro(p));
 vm.runInThisContext(fs.readFileSync(`${here}/ramiro_b.js`,'utf8'));RAMIRO=RAMIROB;w('exploracao/b-refazer-a-cabeca','-80 -20 1760 1920',ramiroB(p))}
