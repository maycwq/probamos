(function(g){
const N={ink:'#351e30',cream:'#fff5e7',guava:'#f59eb1',tomato:'#f05a41',butter:'#f8d88f',moss:'#d9e7b9',lilac:'#dec2f6',rose:'#b33258',biscuit:'#d59a72',plum:'#662e51'};
const P=(d,c)=>`<path d="${K.d(d)}" fill="${c}"/>`,B=(d,w,c)=>`<path d="${K.brush(d,w)}" fill="${c}"/>`,f=v=>Math.round(v*10)/10;
const rect=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
// the crimp: one edge for biscuit, awning, apron and paper
const crimp=(y,w,n,a,c,top=-20)=>{const s=w/n;let d=`M-2 ${top}H${w+2}V${y}`;for(let i=n;i>0;i--)d+=`C${f(i*s)} ${f(y+a*1.33)} ${f((i-1)*s)} ${f(y+a*1.33)} ${f((i-1)*s)} ${y}`;return `<path d="${d}H-2Z" fill="${c}"/>`};
const word=(x,y,w,c)=>`<g transform="translate(${x} ${y}) scale(${w/1420})">${WORD.svg(c)}</g>`;
const sign=(i,x,y,k,c,r=0)=>{const G=WORD.glyphs()[i];return `<path transform="translate(${x} ${y}) rotate(${r}) scale(${k})" d="${G[1]}" fill="${c}" fill-rule="evenodd"/>`};
const ram=(pose,x,y,k,o={})=>`<g transform="translate(${x} ${y}) scale(${k})">${ramiro(typeof pose==='string'?POSES[pose]:pose,o)}</g>`;
const A={N,crimp,word,sign,ram,rect,
 principal:()=>rect(0,0,700,1000,N.tomato)+txt('¿a que no?',44,168,117,N.cream)+ram({...POSES.lorota,lf:[560,2400,0],rf:[900,2400,0]},-152,236,.56)+`<g>${rect(0,852,700,148,N.plum)}${crimp(852,700,1,0,N.plum,846)}${rect(0,836,700,18,N.guava)}</g>`+word(44,880,330,N.cream)+txt('feria de idiomas',430,918,27,N.cream,'Bold')+txt('jueguen en el celular.',430,952,23,N.guava,'Bold'),
 relleno:()=>rect(0,0,700,1000,N.guava)+rect(0,300,700,400,N.plum)+crimp(330,700,8,26,N.guava,0)+sign(0,40,-20,1.06,N.ink)+sign(9,660-1420*1.06,700,1.06-.12,N.ink).replace(/translate\([^)]*\)/,`translate(${660-1420*.96} 712)`).replace(/scale\([^)]*\)/,'scale(.96)')+txt('el secreto',40,470,92,N.cream)+txt('es que no hay',40,560,92,N.cream)+txt('secreto.',40,650,92,N.cream)+word(40,900,220,N.ink),
 capas:(name,cap,labels)=>{const b=BANDS[name];const H=1000,h=[...b];let o='',y=0;const wts=h.map((_,i)=>i===0?1.5:i===h.length-1?1.35:1),S=wts.reduce((a,c)=>a+c),ys=[];h.forEach((c,i)=>{ys.push(y);y+=wts[i]/S*H});
   for(let i=h.length-1;i>=0;i--)o+=i===h.length-1?rect(0,0,700,1000,h[i]):crimp(ys[i+1],700,[9,1,9][i%2?1:0]||9,i%2?14:20,h[i],-20);return o},
 ojo:()=>rect(0,0,700,1000,N.butter)+(()=>{const o=WORD.glyphs()[3][1];const E=(x,y,k,px)=>`<g transform="translate(${x} ${y}) scale(${k}) translate(-482 -182)"><path d="${o}" fill="${N.ink}" fill-rule="evenodd"/><path d="${K.d('499,143^6 513,165^96 477,208^186 465,187^-84')}" fill="${N.cream}"/><ellipse cx="${489+px}" cy="180" rx="11" ry="18" fill="${N.ink}" transform="rotate(12 489 178)"/></g>`;
   return E(178,390,1.95,-6)+E(520,384,1.95,-6)
   +P('300,300r20 408,276r22 404,470 380,600 250,664 176,600 232,546 296,560 318,470','#f77489')+`<circle cx="356" cy="214" r="46" fill="#f77489"/>`
   +B('330,672 230,712 120,690 60,600 96,536',[70,92,58,30,2],N.ink)+B('320,672 440,716 580,692 648,600 610,530',[70,96,60,32,2],N.ink)
   +B('70,250 120,176 210,166 268,222',[2,44,58,30],N.ink)+B('440,214 510,150 596,166 648,240',[30,62,48,2],N.ink)})()+txt('ojo',48,900,150,N.ink)+txt('de',318,852,58,N.rose)+txt('confitero',318,902,58,N.rose)+word(500,40,160,N.ink),
 entrada:()=>rect(0,0,700,1000,N.moss)+crimp(96,700,8,40,N.rose,-20)+txt('entren por aquí',44,232,72,N.ink,'Bold')+`<g transform="translate(350 520)"><path d="${K.d(ring(0,0,268,268,22,.05))}" fill="#eda54c" transform="translate(0 16)"/><path d="${K.d(ring(0,0,268,268,22,.05))}" fill="#fcd68c"/><g transform="translate(-156 -156)"><rect x="-22" y="-22" width="356" height="356" rx="20" fill="${N.cream}"/><path d="${QR.d}" transform="scale(${312/QR.n})" fill="${N.ink}"/></g></g>`+txt('escaneen y pasen',44,888,46,N.ink,'Bold')+word(44,920,200,N.ink),
 vuelvo:()=>rect(0,0,700,1000,N.lilac)+txt('ya',44,184,163,N.ink)+txt('vuelvo.',44,328,163,N.ink)+ram({...POSES.nadieMira,lf:[560,2400,0],rf:[960,2400,0]},-92,340,.56)+rect(0,870,700,130,N.ink)+txt('(más o menos)',44,948,40,N.lilac,'Bold'),
 icono:(c=N.guava,k=N.ink)=>`<rect width="512" height="512" rx="112" fill="${c}"/>`+sign(0,120,-10,1.45,k).replace('translate(120 -10)','translate(136 -22)'),
 iconoRamiro:()=>`<clipPath id="ic"><rect width="512" height="512" rx="112"/></clipPath><g clip-path="url(#ic)"><rect width="512" height="512" fill="${N.butter}"/><g transform="translate(-301 -26) scale(.6)">${ramiro({...POSES.welcome,lean:0,hip:0,sh:0,hr:-2,nh:POSES.reveal.nh,nw:[1500,1800],fw:[100,1900]})}</g></g>`,
 lleva:()=>rect(0,0,700,1000,N.rose)+txt('¿qué lleva?',40,170,112,N.butter)+`<g transform="translate(-120 150) scale(1.17)">${SWEETS['maicena']()}</g>`+word(40,882,250,N.cream)+txt('jueguen en el celular.',392,932,26,N.cream,'Bold'),
 // the shop window, 1600 x 900
 vitrina:(t=1)=>{const sw=(n,x,y,k)=>`<g transform="translate(${x-400*k} ${y-540*k}) scale(${k})">${SWEETS[n]()}</g>`,wall='#f59eb1',dim='#ea8aa0',deep='#dd7690';
  const jar=(x,y,w,h)=>`<path d="${K.d(`${x-w*.36},${y-h}r6 ${x+w*.36},${y-h}r6 ${x+w*.36},${y-h*.86} ${x+w*.5},${y-h*.68} ${x+w*.5},${y}r14 ${x-w*.5},${y}r14 ${x-w*.5},${y-h*.68} ${x-w*.36},${y-h*.86}`)}" fill="${deep}"/><rect x="${x-w*.42}" y="${y-h-16}" width="${w*.84}" height="20" rx="8" fill="${deep}"/>`;
  const box=(x,y,n)=>Array.from({length:n},(_,i)=>`<path d="${K.d(slab(x+(i%2?5:-3),y-30-i*34,70,13,20,12,.05,0))}" fill="${deep}"/>`).join('');
  const stand=(x,y,w,h)=>`<path d="${K.d(`${x-w*.1},${y-h}c ${x+w*.1},${y-h}c ${x+w*.05},${y-h*.4} ${x+w*.3},${y}r6 ${x-w*.3},${y}r6 ${x-w*.05},${y-h*.4}`)}" fill="#ecd3c4"/><path d="${K.d(slab(x,y-h,w*.62,w*.1,12,16,.04,0))}" fill="#ecd3c4"/><path d="${K.d(ring(x,y-h,w*.62,w*.1,16,.04))}" fill="${N.cream}"/>`;
  let aw='';const n=12,w=1600/n;for(let i=0;i<n;i++){const c=i%2?N.cream:N.rose,x=i*w;aw+=`<path d="M${f(x)} -10H${f(x+w)}V112C${f(x+w)} 174 ${f(x)} 174 ${f(x)} 112Z" fill="${c}"/>`}
  return rect(0,0,1600,900,wall)+rect(0,430,1600,14,dim)+rect(0,444,1600,10,deep)+jar(96,430,100,150)+jar(214,430,84,112)+box(350,430,4)+jar(1290,430,96,128)+box(1420,430,5)+jar(1540,430,90,160)
   +aw+ram({...POSES.reveal,ne:[1236,1250],nw:[1080,1400],nh:"fist2",lf:[560,2400,0],rf:[960,2400,0]},440,176,.5)
   +rect(0,700,1600,200,N.plum)+rect(0,690,1600,26,'#fff5e7')+`<path d="M0 716H1600V738${Array.from({length:20},(_,i)=>`C${1600-i*80} ${768} ${1520-i*80} 768 ${1520-i*80} 738`).join('')}Z" fill="#ecd3c4"/>`
   +stand(1190,700,330,150)+sw('príncipe',1190,564,.4)+sw('frutas del bosque',1470,700,.4)+sw('clásico negro',1000,712,.3)
   +sw('king kong',160,866,.86)+(t?word(520,776,380,N.cream):'')+sw('churín',1080,852,.34)+sw('marmolado',1370,856,.42)},
 // icons, 96 grid: the flare and the soft corners of the lettering, one mass each
 icons:()=>{const lidA=(y,h=20)=>`10,${y+h}r5 13,${y+4} 46,${y-2} 82,${y+3} 87,${y+h}r5 74,${y+h+7} 61,${y+h}r2 48,${y+h+7} 36,${y+h}r2 23,${y+h+7}`,rell=(y,h=9)=>`15,${y}r3 82,${y}r3 80,${y+h}r4 17,${y+h}r4`,lidB=(y,h=17)=>`11,${y}r6 86,${y}r6 83,${y+h-3}r8 48,${y+h} 14,${y+h-3}r8`;const o={};const cr=(x,y,rx,ry,n=11,a=.06,ph=0)=>K.d(ring(x,y,rx,ry,n,a,ph)),I='currentColor',p=(d,x='')=>`<path d="${d}" fill="${I}"${x}/>`;
  o['pregunta']=`<g transform="translate(17 1.5) scale(.268)">${p(WORD.glyphs()[0][1])}</g>`.replace('translate(17 1.5)','translate(22 2)');
  o['ojo']=`<g transform="translate(48 48) scale(.47) translate(-482 -182)">${p(WORD.glyphs()[3][1].split('Z')[0]+'Z'+K.d('498,112^6 522,166^96 478,236^186 446,190^-84'),' fill-rule="evenodd"')}${p(K.d('486,146^6 503,176^96 480,212^186 464,184^-84'))}</g>`
  o['lorota']=p(K.brush('57,52 39,62 18,60 6,42 13,26 20,30',[15,25,18,10,5,1])+K.brush('39,52 57,62 78,60 90,42 83,26 76,30',[15,25,18,10,5,1]));
  o['secreto']=p(K.d(lidA(18,22)))+p(K.d(lidB(56,22)))
  o['revelar']=`<g transform="rotate(-15 14 44) translate(2 2)">${p(K.d(lidA(16,20)))}</g>`+p(K.d(ring(56,50,9,8,0,0)))+p(K.d(lidB(66,20)))
  o['probar']=p(K.d('10,50 16,26 44,13 58,16 56,26 66,32 63,43 74,48 71,58 85,60 74,78 48,87 20,78'));
  o['celular']=p(K.d('28,10r9 70,8r9 67,88r9 29,86r9')+K.d('36,20r4 61,19r4 59.5,70r4 36.5,69r4'),' fill-rule="evenodd"');
  o['idiomas']=p(K.d('10,20r12 88,14r12 84,64r12 44,66r3 24,86r3 26,66r3 13,64r12'))+'';
  o['juntos']=p(K.d(ring(31,28,14,15,0,0)))+p(K.d(ring(72,37,11.5,12,0,0)))+p(K.d('7,83r6 12,58 31,47 50,58 55,83r6'))+p(K.d('61,83r5 60,68 57,58r3 72,53 86,62 90,83r5'));
  o['tiempo']=p(K.d('24,8r4 74,8r4 72,24 56,46r5 72,70 74,88r4 22,88r4 25,70 41,46r5 26,24'));
  return o},
 capa12:(W,H)=>{const k=Object.keys(BANDS),h=H/12;const cw=W/6,ch=H/2;return k.map((n,i)=>`<clipPath id="cc${i}"><rect width="700" height="1000"/></clipPath><g transform="translate(${(i%6)*cw} ${(i/6|0)*ch}) scale(${cw/700} ${ch/1000})"><g clip-path="url(#cc${i})">${A.capas(n)}</g></g>`).join('')},
 sello:(c=N.rose,k=N.cream)=>`<path d="${K.d(ring(200,200,190,190,20,.055))}" fill="${c}"/>`+sign(0,92,42,.96,k),
 patron:(W,H,c=N.guava,k=N.rose)=>{let o=rect(0,0,W,H,c);const s=150;for(let y=-1;y<H/s+1;y++)for(let x=-1;x<W/s+1;x++){const f=(x+y)&1;o+=`<g transform="translate(${x*s+75} ${y*s+75}) rotate(${f?180:0}) scale(.38) translate(-92 -165)"><path d="${WORD.glyphs()[0][1]}" fill="${f?N.ink:k}"/></g>`}return o},
};
g.PZ=A;
})(typeof window!=='undefined'?window:globalThis);
