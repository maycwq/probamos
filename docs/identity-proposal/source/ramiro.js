// Ramiro Migas, redrawn. One drawing, every pose: ramiro(pose) -> SVG markup. Canvas 1500 x 1900, feet on y=1840.
(function(g){
const C={hair:'#662e51',beard:'#4d1c3f',ink:'#351e30',hl:'#87466d',skin:'#ffb9a6',sk2:'#f39488',nose:'#f77489',nh:'#ffa5b0',lip:'#e8485f',mouth:'#5a1230',white:'#fffaf2',gold:'#f6b22d',gold2:'#cf831f',
 cream:'#ffe8cb',cr2:'#efc59d',olive:'#5d6441',ol2:'#454c33',ol3:'#757d55',pink:'#f77489',sock:'#fcba5b',sock2:'#e0953a',plum:'#662e51',pl2:'#4d1c3f',shoe:'#351e30'};
const f=v=>Math.round(v*10)/10, P=(d,c,x='')=>`<path d="${K.d(d)}" fill="${c}"${x?' '+x:''}/>`, B=(d,w,c)=>`<path d="${K.brush(d,w)}" fill="${c}"/>`;
const at=(x,y)=>`${f(x)},${f(y)}`;
const REST={ lean:0, breath:0, hx:0,hy:0,hr:4, sway:0,
 lidN:.3,lidF:.3,lowN:0,lowF:0,eyeTilt:0,px:-.25,py:.05,ps:1, brN:0,brF:0,brNt:0,brFt:0,
 open:0,smile:.3,mw:1, stN:0,stF:0,
 // arms: elbow, wrist (body coords), hand kind and turn
 ne:[1230,1130], nw:[1010,1215], nh:'hip', nr:0, nz:1,
 fe:[330,1010], fw:[215,760], fh:'offer', fr:0, fz:1, sweet:0,
 hip:0,sh:0,str:0,swing:0,lf:[560,1840,0], rf:[930,1840,0], knee:0 };
let uid=0;
function face(q){ const id='r'+(uid++), o=q.open,s=q.smile,w=q.mw, jaw=92*o, cl=(v)=>Math.max(0,Math.min(1,v));
 const G=(d,k=0)=>K.parse(d).map(p=>{let x=p.x*1.5+40,y=p.y*1.5-70; // the official silhouette, rebuilt
   if(k===1){const a=Math.max(0,(x-600)/560),b=Math.max(0,(240-y)/300);x+=q.sway*34*b;y+=q.sway*(56*a*a-10*b)} // hair follows the head late
   if(k===2){const j=cl((y-690)/200)*cl((720-x)/220);x-=jaw*.16*j;y+=jaw*j} // the jaw drops from the ear
   return{...p,x,y}});
 const jx=(x,y)=>{const j=cl((y-690)/200)*cl((720-x)/220);return at(x-jaw*.16*j,y+jaw*j)};
 const eye=(cx,cy,rx,ry,L,W,tilt,pr,side)=>{ const u=cy-ry*(1-2*L), l=cy+ry*(1-2*W); const shut=l-u<9; const A=tilt*Math.PI/180;
  const T=(x,y)=>{const dx=x-cx,dy=y-cy;return at(cx+dx*Math.cos(A)-dy*Math.sin(A),cy+dx*Math.sin(A)+dy*Math.cos(A))};
  const m=(u+l)/2, lash= side==='N'?[8,17,16,3]:[4,14,11];
  const line=y=>side==='N'?`${T(cx-rx-4,cy+2)} ${T(cx,y)} ${T(cx+rx+4,cy)} ${T(cx+rx+14,cy-3)}`:`${T(cx-rx-6,cy)} ${T(cx,y)} ${T(cx+rx+3,cy+2)}`;
  const shape=`${T(cx-rx,cy)}c ${T(cx,u)} ${T(cx+rx,cy)}c ${T(cx,l)}`;
  const lid=P(`${T(cx-rx,cy)}c ${T(cx,cy-ry*1.14)} ${T(cx+rx,cy)}c ${T(cx,Math.max(cy+4,m))}`,C.sk2);
  if(shut) return lid+B(line(m),lash.map(v=>v*1.05),C.ink);
  return lid+`<clipPath id="${id+side}"><path d="${K.d(shape)}"/></clipPath>`+P(shape,C.white)+`<g clip-path="url(#${id+side})"><ellipse cx="${f(cx+q.px*rx*.8)}" cy="${f(cy+q.py*ry*.8)}" rx="${f(pr*q.ps)}" ry="${f(pr*1.32*q.ps)}" fill="${C.ink}"/><circle cx="${f(cx+q.px*rx*.8+pr*.3)}" cy="${f(cy+q.py*ry*.8-pr*.55)}" r="${f(pr*.24)}" fill="${C.white}"/></g>`+B(line(u),lash,C.ink);};
 const ml=344-76*w, mr=356+92*w, yl=738-6*s, yr=730-24*s;
 const mouth= o<.06 ? P(`${at(ml+14,yl)}c ${at(352,716)} ${at(mr,yr)}c ${at(366+22*s,778+14*s)} ${at(318,776+8*s)}`,C.lip)
  : `<clipPath id="${id}m"><path d="${K.d(`${at(ml,yl-14)}c ${at(352,704)} ${at(mr+10,yr-14)}c ${at(mr-20,yr+96*o)} ${at(336,752+190*o)} ${at(ml+6,yl+112*o)}`)}"/></clipPath>`
   +`<g clip-path="url(#${id}m)"><rect x="140" y="600" width="460" height="460" fill="${C.mouth}"/>`+P(`${at(ml-20,670)}c ${at(mr+30,660)}c ${at(mr+30,yr+24*o)}c ${at(352,742+30*o)} ${at(ml-20,yl+28*o)}c`,C.white)+P(`${at(ml-20,yl+136*o)} ${at(312,742+112*o)} ${at(mr+6,yr+150*o)} ${at(360,890+170*o)}`,C.lip)+`</g>`;
 const n=q.stN,z=q.stF;
 return {back:P(G('150,425c 80,420 -20,400 -30,330 -14,285 38,272c 2,255 -30,210 -10,160 28,124c 26,170 50,210 86,234c 44,170 54,86 124,30 200,-4 308,10c 250,20 232,60 244,96 282,118 330,94 396,50 470,36 542,60 572,120 564,180 542,224c 556,206 582,186 640,172 720,192 768,258 740,350c 732,308 694,292 662,302 676,360 654,438 604,498 548,542c 560,600 520,636 464,628c 440,660 408,664 384,640c 300,500',1),C.hair)
   +B(G('128,170 160,96 226,56',1),[2,15,2],C.hl)+B(G('282,150 360,120 440,92 512,124',1),[2,15,16,2],C.hl)+B(G('424,250 500,300 520,400 478,540',1),[2,15,16,2],C.hl)+B(G('590,232 650,214 704,262',1),[2,12,2],C.hl)+B(G('16,330 40,366 96,390',1),[2,12,2],C.hl),
  front:P(G('402,430 440,380 484,410 478,470 440,510 410,500'),C.skin)+P(G('424,470c 448,440 458,420 460,408c 440,406 430,424 432,444 424,456'),C.sk2)
   +`<g transform="rotate(${f(-q.sway*14-q.hr*.6)} 702 672)"><circle cx="702" cy="716" r="46" fill="${C.gold}"/><path d="${K.d('700,762^0 748,716^-90 728,678 736,718 700,748 672,744')}" fill="${C.gold2}"/><circle cx="698" cy="711" r="21" fill="${C.beard}"/></g>`
   +P(G('250,206c 218,244 200,290 192,360 172,392 148,440 118,500 66,592 78,650 160,690 280,680 360,600 392,480 388,350 414,268 388,206 336,184 286,190',2),C.skin)
   +P(G('392,386c 412,430 404,500 390,570 340,640 230,692 100,697 28,664 4,610 36,556 104,526c 74,580 78,628 118,640 180,654 258,640 316,592 362,520 376,450',2),C.beard)
   +mouth+P(`${jx(300-6*o,826)}c ${jx(326,816)} ${jx(352,826)}c ${jx(342,856)} ${jx(322,880)}c ${jx(306,856)}`,C.beard)
   +eye(376,466,34,50,q.lidF,q.lowF,q.eyeTilt*.8,15,'F')+eye(500,464,54,56,q.lidN,q.lowN,-q.eyeTilt,19,'N')
   +P('436,392 416,452 362,512 286,556 236,606 252,662 320,674 392,664 444,672 488,638 478,586 450,542 456,454',C.nose)+P('274,592 290,572 320,570 316,592 290,610',C.nh)+B('426,642 452,608 476,632',[2,13,3],C.beard)
   +B(`${at(462,388-q.brN*40+q.brNt*26)} ${at(500,344-q.brN*40+q.brNt*10)} ${at(566,330-q.brN*40-q.brNt*10)} ${at(634,384-q.brN*30-q.brNt*26)}`,[20,56,50,2],C.ink)
   +B(`${at(414,384-q.brF*40+q.brFt*24)} ${at(390,342-q.brF*44+q.brFt*8)} ${at(354,332-q.brF*44-q.brFt*8)} ${at(322,372-q.brF*30-q.brFt*20)}`,[18,44,36,2],C.ink)
   +B(`394,690 316,706 224,${f(716-z*10)} ${at(146,684-z*26)} ${at(110,616-z*34)} ${at(146,566-z*30)}`,[60,76,56,33,19,2],C.ink)
   +B(`368,690 458,702 544,${f(742-n*8)} ${at(636,722-n*26)} ${at(680,656-n*36)} ${at(646,608-n*30)}`,[60,80,62,36,21,2],C.ink)
   +B(G('404,150 352,166 302,192 272,226 280,258 308,264 326,242'),[110,84,56,40,31,22,2],C.hair)};
}
const HAND=g.HANDS;
const SWEET=(x,y,r=0,k=1)=>`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${k})">`+P('-100,34 -60,62 0,70 60,62 100,34 96,6 0,-4 -96,6','#e79b43')+P('-96,-6 -40,22 40,22 96,-6 98,26 50,46 0,50 -50,46 -98,26','#a94a20')+P('-104,-26 -80,-56 -40,-74 0,-80 40,-74 80,-56 104,-26 96,0 72,10 48,4 24,18 0,10 -24,18 -48,4 -72,10 -96,0','#fcd68c')+B('-10,-36 40,-40 76,-24',[2,12,2],'#fff0c4')+`</g>`;
function arm(sx,sy,e,w,hand,rot,z,far,over){ const dx=w[0]-e[0],dy=w[1]-e[1],L=Math.hypot(dx,dy)||1, ang=Math.atan2(dy,dx)*180/Math.PI+90+rot;
 const ux=dx/L,uy=dy/L, vx=-uy,vy=ux, ax0=e[0]-sx,ay0=e[1]-sy,l=Math.hypot(ax0,ay0)||1,ax=ax0/l,ay=ay0/l,nx=-ay,ny=ax;
 const sd=(nx*ux+ny*uy)>0?-1:1, bx=nx+vx,by=ny+vy,bl=Math.hypot(bx,by)||1, c=[e[0]+ux*58,e[1]+uy*58], m=[(sx+e[0])/2,(sy+e[1])/2];
 const o=(q,x,y,k)=>at(q[0]+x*k,q[1]+y*k), S=[sx,sy];
 const col=far?'#f3cfa8':C.cream, sh=far?'#dba87f':C.cr2;
 const sleeve=P([at(sx-ax*70,sy-ay*70),o(S,nx,ny,sd*108),o(m,nx,ny,sd*150),at(e[0]+bx/bl*sd*142+ax*16,e[1]+by/bl*sd*142+ay*16),o(c,vx,vy,sd*80)+'c',o(c,vx,vy,-sd*80)+'c',at(e[0]-bx/bl*sd*84,e[1]-by/bl*sd*84),o(m,nx,ny,-sd*108),o(S,nx,ny,-sd*92)].join(' '),col);
 const fold=B(`${at(e[0]+bx/bl*sd*84,e[1]+by/bl*sd*84)} ${at(e[0]+bx/bl*sd*20-ax*24,e[1]+by/bl*sd*20-ay*24)} ${at(e[0]-bx/bl*sd*50-ax*20,e[1]-by/bl*sd*50-ay*20)}`,[2,11,2],sh)+B(`${at(c[0]+vx*sd*52-ux*14,c[1]+vy*sd*52-uy*14)} ${at(e[0]+vx*sd*62-ux*8,e[1]+vy*sd*62-uy*8)} ${at(e[0]+vx*sd*58-ux*46-ax*10,e[1]+vy*sd*58-uy*46-ay*10)}`,[2,9,2],sh);
 const cuff=B(`${at(c[0]+vx*70+ux*12,c[1]+vy*70+uy*12)} ${at(c[0]+ux*24,c[1]+uy*24)} ${at(c[0]-vx*70+ux*12,c[1]-vy*70+uy*12)}`,[42,46,42],far?C.cream:'#fff4e2')+B(`${at(c[0]+vx*66+ux*38,c[1]+vy*66+uy*38)} ${at(c[0]+ux*52,c[1]+uy*52)} ${at(c[0]-vx*66+ux*38,c[1]-vy*66+uy*38)}`,[3,15,3],C.sk2);
 const k=Math.abs(z)*1.06, w0=72*k;
 const fore=P([o([c[0]+ux*8,c[1]+uy*8],vx,vy,62)+'c',at(e[0]+dx*.55+vx*56,e[1]+dy*.55+vy*56),o([w[0]+ux*20*k,w[1]+uy*20*k],vx,vy,w0/2)+'c',o([w[0]+ux*20*k,w[1]+uy*20*k],vx,vy,-w0/2)+'c',at(e[0]+dx*.55-vx*52,e[1]+dy*.55-vy*52),o([c[0]+ux*8,c[1]+uy*8],vx,vy,-62)+'c'].join(' '),C.skin);
 const H0=HAND[hand](), rim=q=>q?`<g fill="none" stroke="${C.sk2}" stroke-width="15" stroke-linejoin="round">${H0.replace(/fill="[^"]+"/g,'fill="none"')}</g>`:'';
 const h=`<g transform="translate(${f(w[0])} ${f(w[1])}) rotate(${f(ang)}) scale(${z<0?-f(k):f(k)} ${f(k)})">${H0}</g>`, hr=over?h.replace(H0,rim(1)):'';
 return sleeve+fold+hr+fore+cuff+h;}
function hem(x0,y0,x1,y1,sag,n){const pt=t=>[x0+(x1-x0)*t,y0+(y1-y0)*t+sag*4*t*(1-t)];const o=[];for(let i=0;i<n;i++){const a=pt(i/n),m=pt((i+.5)/n);o.push(at(...a)+'c',at(m[0],m[1]+15))}o.push(at(x1,y1)+'c');return o.join(' ')}
function leg(hx,hy,foot,near){const [x,y,r]=foot;const k=[(hx+x)/2-14,(hy+y-120)/2];const c=near?C.plum:C.pl2;
 return `<g>${B(`${at(x+4,y-158)} ${at(x+2,y-66)}`,[62,50],near?C.sock:C.sock2)}<g transform="translate(${f(x)} ${f(y)}) rotate(${r})">${P('-178,-6c -130,-34 -70,-58 -34,-92 6,-84 38,-88c 58,-60 62,-30 56,0c 20,0c 14,-18 -20,-14 -60,0c -120,4',C.shoe)}</g>${P(`${at(hx-112,hy)}c ${at(k[0]-92,k[1])} ${at(x-62,y-150)}c ${at(x+4,y-138)} ${at(x+68,y-152)}c ${at(k[0]+104,k[1])} ${at(hx+118,hy)}c`,c)}</g>`}
function ramiro(pose={},opt={}){ const q={...REST,...pose}; const b=q.breath*10, L=q.lean; // one line of action: hips shift, spine leans, shoulders tip, the belly keeps its volume
 const W=(x,y)=>{ let t=(1500-y)/650; const u=Math.max(0,Math.min(1.25,t)), k=1+q.str*.12; let X=x, Y=1500-(1500-y)*k; X=790+(X-790)*(1-q.str*.07);
  X+=q.hip*70*Math.sin(Math.min(1,Math.max(0,1-Math.abs(t-.25)/1.1))*Math.PI/2)+L*95*u*u; const a=q.sh*Math.PI/180*Math.min(1,u*u), cx=800,cy=960; const dx=X-cx,dy=Y-cy; X=cx+dx*Math.cos(a)-dy*Math.sin(a)*.6; Y=cy+dx*Math.sin(a)+dy*Math.cos(a);
  if(t<.35) X+=q.swing*46*(1-(t+.1)/.45); return [X,Y]; };
 const X=(x,y)=>W(x,y)[0];
 const T=(s)=>K.parse(s).map(p=>{const v=W(p.x,p.y);return{...p,x:v[0]-(p.x<620&&p.y<1450?b*.8:0),y:v[1]-(p.y<1100?b*.5:0)}});
 const nS=W(1004,906), fS=W(596,904); const N=arm(...nS,q.ne,q.nw,q.nh,q.nr,q.nz,false,q.no), A=arm(...fS,q.fe,q.fw,q.fh,q.fr,q.fz,true,q.fo);
 const H=face(q), hB=W(790,770), hx=hB[0]+q.hx, hy=hB[1]-18+q.hy-b*.6, hT=`transform="translate(${f(hx)} ${f(hy)}) rotate(${f(q.hr+L*4+q.sh*.3)}) scale(.67) translate(-600 -925)"`;
 const sweet=q.sweet?(()=>{const an=Math.atan2(q.fw[1]-q.fe[1],q.fw[0]-q.fe[0])+Math.PI/2+q.fr*Math.PI/180;const v=[-52*Math.sign(q.fz||1),-172];return SWEET(q.fw[0]+v[0]*Math.cos(an)-v[1]*Math.sin(an),q.fw[1]+v[0]*Math.sin(an)+v[1]*Math.cos(an)-24,-6,.98*q.sweet)})():'';
 
 const body=
  P(T('610,820c 510,880 424,1000 410,1130 440,1300c 980,1300c 1050,1120 1060,960 1000,850c 900,790 720,780'),C.cream)
  // bow behind the back
  +P(T('1010,1150c 1090,1070 1170,1060 1190,1110 1120,1160 1030,1176c'),C.ol2)+P(T('1016,1160c 1110,1180 1170,1240 1206,1318c 1160,1300c 1128,1350c 1090,1262 1010,1196c'),C.olive);
 const apron=
  P(T(`${at(412,1120)}c 358,1230 336,1380 330,1526c`).concat(T(hem(330,1526,1124,1484,66,13)).slice(1)).concat(T('1096,1350 1062,1230 1034,1130c 800,1190 600,1180')),C.olive)
  +P(T('540,900c 500,980 452,1060 412,1130c 600,1190 860,1190 1030,1140c 1010,1040 960,960 900,896c 780,940 640,940'),C.olive)
  +B(T('560,914 600,850 650,800').map(p=>at(p.x,p.y)).join(' '),[44,46,40],C.olive)+B(T('884,910 922,850 930,796').map(p=>at(p.x,p.y)).join(' '),[46,50,46],C.olive)
  +B(T('960,1190 1012,1290 1034,1390 1040,1486').map(p=>at(p.x,p.y)).join(' '),[2,16,18,2],C.ol2)+B(T('432,1260 404,1350 402,1450').map(p=>at(p.x,p.y)).join(' '),[2,12,2],C.ol3)
  // the waistcloth, tied; the striped towel hangs from it
  +B(T('398,1112 590,1184 850,1184 1042,1110').map(p=>at(p.x,p.y)).join(' '),[50,76,76,56],C.cream)+B(T('440,1150 620,1206 800,1208').map(p=>at(p.x,p.y)).join(' '),[2,9,2],C.cr2)
  +P(T('800,1164c 936,1152c 960,1260 950,1370 970,1450c 900,1470 850,1458 806,1472c 780,1360 806,1260'),C.cream)
  +P(T('800,1164c 846,1160c 852,1260 826,1370 850,1460c 806,1472c 780,1360 806,1260'),C.pink)+P(T('884,1156c 912,1154c 934,1260 916,1370 936,1458c 902,1464c 882,1370 902,1260'),C.pink)
  +`<circle cx="${f(W(596,930)[0])}" cy="${f(W(596,930)[1])}" r="22" fill="${C.gold}"/><circle cx="${f(W(896,934)[0])}" cy="${f(W(896,934)[1])}" r="22" fill="${C.gold}"/>`
  ;
 const collar=P(T('640,800c 720,850 840,850 930,786c 940,820c 850,890 720,900 626,832c'),C.cr2)+P(T('640,800c 676,770c 730,840 736,850c 690,880 640,850 622,826c'),C.white)+P(T('930,786c 892,756c 850,820 742,852c 800,890 900,860 952,812c'),C.white);
 const neck=P([...K.parse(at(hx-86,hy-90)+'c '+at(hx+96,hy-120)+'c'),...T('912,800c 800,860 680,840 662,800c')],C.sk2);
 const farFront=opt.farFront;
 return (opt.noShadow?'':`<ellipse cx="${f((q.lf[0]+q.rf[0])/2-20)}" cy="1846" rx="${f(330+Math.abs(q.rf[0]-q.lf[0])*.3)}" ry="20" fill="${opt.ground||'#e9c9ae'}"/>`)
  +leg(620+q.hip*50,1500,q.lf,false)+leg(890+q.hip*50,1490,q.rf,true)
  +`<g ${hT}>${H.back}</g>`+(q.behind?A+sweet:'')+body+apron+neck+collar
  +(q.nf?'':N)+`<g ${hT}>${H.front}</g>`+(q.behind?'':sweet+A)+(q.nf?N:'');
}
g.ramiro=ramiro;g.RAMIRO={C,REST,face,SWEET,HAND};
})(typeof window!=='undefined'?window:globalThis);
