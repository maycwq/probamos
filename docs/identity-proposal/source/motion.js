// Motion studies. Everything is a pure function of time, so a page and a film show the same thing.
(function(g){
const N=PZ.N,rect=PZ.rect,TAU=Math.PI*2,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),seg=(t,a,b)=>cl((t-a)/(b-a)),lerp=(a,b,t)=>a+(b-a)*t;
const io=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,out=t=>1-Math.pow(1-t,3),inn=t=>t*t*t;
const spr=(t,w=16,z=.42)=>t<=0?0:1-Math.exp(-z*w*t)*(Math.cos(w*Math.sqrt(1-z*z)*t)+z/Math.sqrt(1-z*z)*Math.sin(w*Math.sqrt(1-z*z)*t));

/* ---- acting: every channel follows its target on its own spring; the hair only follows the head ---- */
const CH={lean:[9,.8],hip:[8,.8],sh:[10,.75],str:[13,.7],hr:[13,.62],hx:[14,.75],hy:[13,.62],px:[34,1],py:[34,1],ps:[22,.8],lidN:[34,1],lidF:[34,1],lowN:[24,1],lowF:[24,1],brN:[21,.55],brF:[19,.55],brNt:[21,.7],brFt:[19,.7],open:[26,.8],smile:[18,.85],mw:[20,.7],stN:[15,.38],stF:[14,.38],swing:[6,.35],breath:[8,1],ne:[13,.8],nw:[14.5,.66],nr:[12,.6],fe:[12.5,.8],fw:[14,.66],fr:[11.5,.6],lf:[12,.9],rf:[12,.9]};
const base=()=>({...RAMIRO.REST});
function timeline(keys,dur,fps=60){ // keys: [time, pose, overlay]
 const full=k=>({...base(),...k});let cur=full(keys[0][1]),v={},hair=0,hv=0,ph=0;const F=[];let i=0,tgt=full(keys[0][1]),hold={...tgt},flip=0;
 const n=Math.round(dur*fps),dt=1/fps;
 for(let f=0;f<=n;f++){const t=f*dt;while(i<keys.length&&keys[i][0]<=t+1e-6){tgt=full({...keys[i][1],...(keys[i][2]||{})});i++}
  const live=keys[i-1]&&keys[i-1][3]?full({...tgt,...keys[i-1][3](t-keys[i-1][0],tgt)}):tgt;
  const step=(k,c,a,b)=>{const [w,z]=CH[k]||[14,.8];v[c]=(v[c]||0)+((b-a)*w*w-2*z*w*(v[c]||0))*dt;return a+v[c]*dt};
  for(const k in live){const b=live[k];if(typeof b==='number'&&CH[k])cur[k]=step(k,k,cur[k]??b,b);else if(Array.isArray(b)&&CH[k])cur[k]=b.map((q,j)=>step(k,k+j,(cur[k]||b)[j]??q,q))}
  // a hand changes shape halfway, at top speed, never at rest
  const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  if(live.nh!==hold.nh||live.nz!==hold.nz){if(near(cur.nw,live.nw)<130)hold.nh=live.nh,hold.nz=live.nz,hold.nf=live.nf,hold.no=live.no}else hold.nf=live.nf,hold.no=live.no;
  if(live.fh!==hold.fh||live.fz!==hold.fz){if(near(cur.fw,live.fw)<130)hold.fh=live.fh,hold.fz=live.fz,hold.fo=live.fo}else hold.fo=live.fo;
  const mv=(v.hx||0)/300+(v.hr||0)/42+(v.lean||0)/3.4;hv+=((-mv*.9-hair)*90-2*.26*9.5*hv)*dt;hair+=hv*dt;
  F.push({...cur,...Object.fromEntries(['nh','nz','nf','no','fh','fz','fo'].map(k=>[k,hold[k]])),sweet:live.sweet||0,sway:cl(hair,-1.6,1.6),breath:(cur.breath||0)+.5+.5*Math.sin(t*2.1)})}
 return t=>{const x=cl(t,0,dur)*fps;return F[Math.min(n,Math.round(x))]}}
const P=POSES,bl=(a,at,d=.13)=>(t,q)=>{};
const blink=(times,extra)=>(t,q)=>{const o=extra?extra(t,q):{};for(const b of times)if(t>=b&&t<b+.12){o.lidN=1;o.lidF=1}return o};
const twirl=(t,q)=>({fw:[q.fw[0]+Math.cos(t*7)*15,q.fw[1]+Math.sin(t*7)*13],fr:q.fr+Math.sin(t*7)*9,stF:.5+.5*Math.sin(t*7),hr:q.hr+Math.sin(t*1.7)*2});
const lorota=(t,q)=>({nw:[q.nw[0]+Math.sin(t*5.6)*26,q.nw[1]+Math.cos(t*11.2)*24],nr:q.nr+Math.sin(t*5.6)*12,hr:q.hr+Math.sin(t*5.6-.5)*3.5,open:.16+.34*Math.abs(Math.sin(t*9.3))+.12*Math.sin(t*23),mw:.8+.22*Math.sin(t*7.7),brN:.6+.3*Math.sin(t*5.6),fw:[q.fw[0],q.fw[1]+Math.sin(t*5.6)*8]});
const KEYS=[
 [0,P['nadie mira'],0,blink([.9],twirl)],
 [2.2,P['nadie mira'],{px:.75,py:.1,lidN:.3,lidF:.3},blink([])],            // the eyes find you first
 [2.62,P['nadie mira'],{hr:-14,hy:44,sh:9,lidN:1,lidF:1,brN:-.3,brF:-.3}],  // gathers
 [2.78,P['se me escapó'],{hy:40,hr:4,brN:1,brF:1,ps:.6}],                   // jumps
 [3.0,P['se me escapó'],0,blink([.75,1.0])],                                // holds still: only the lids
 [4.75,P['se me escapó'],{px:-.7,py:.1}],[5.1,P['se me escapó'],{px:.8}],   // looks for the way out
 [5.5,P['se me escapó'],{hy:96,hr:-14,str:-.8,lean:-.6,lidN:.9,lidF:.9}],   // sinks
 [5.72,P['la vitrina'],0,blink([1.05],(t,q)=>t>.3?{hr:q.hr+Math.sin(t*1.6)*1.5}:{})],                           // and rises, dignity intact
 [7.7,P['la vitrina'],{hr:-6,hx:-26,lidN:.2,lidF:.2,px:.75,lean:.9,sweet:1}], // checks who listens
 [8.1,P['la lorota'],0,blink([.8,2.1],lorota)],
 [11.2,P['la lorota'],{hr:-14,hy:40,lean:-1,sh:9,lidN:.9,lidF:.9,open:0,nw:[1120,1100],fw:[620,1130]}], // breath before the bow
 [11.5,P['para la galería'],0,(t,q)=>({hr:q.hr+Math.sin(t*2.6)*3,nr:q.nr+Math.sin(t*9)*5,fr:q.fr+Math.sin(t*9+1)*5,lidF:t>.7&&t<1.9?.05:.95})],
 [13.9,P['nadie mira'],0,blink([1.2],(t,q)=>t>.5?twirl(t,q):{})],[16,P['nadie mira'],0,twirl]];
let act;const acting=t=>{act=act||timeline(KEYS,16);return ramiro(act(t),{ground:'#8f2446'})};

/* ---- the sign opens, the word is inside ---- */
const G=WORD.glyphs(),CX=[92,250,410,482,640,745,930,1100,1215,1330],gl=(i,x,y,sx,sy,r,c,cx=CX[i],cy=290)=>`<path transform="translate(${(cx+x).toFixed(2)} ${(cy+y).toFixed(2)}) rotate(${r.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(${-cx} ${-cy})" d="${G[i][1]}" fill="${c}" fill-rule="evenodd"/>`;
// 0..3.2 in; box 1420 x 356
const firma=(t,c=N.ink,s=c)=>{let o='';const open=spr(t-.7,11.5,.5),ant=io(seg(t,.42,.7))*(1-seg(t,.7,.78)),drop=out(seg(t,0,.28)),l=cl(drop);
 const land=t>.26?Math.exp(-(t-.26)*11)*Math.sin((t-.26)*34)*.16:0;
 const big=2.1-1.1*open,lx=(560-92)*(1-open)+ant*30,rx=-(1330-860)*(1-open)-ant*30,dy=(1-l)*-760+(1-open)*70;
 for(let i=1;i<9;i++){const d=.78+Math.abs(i-4.5)*.055,k=spr(t-d,17,.42);if(t>d){const m=cl(k,0,2);if(i===6){const w=io(seg(t,d+.18,d+.85));const id='sw'+Math.round(t*1000);
    o+=`<clipPath id="${id}"><path d="M760 0H1100V${t>d+.18?356:262}H${t>d+.18?lerp(1000,460,w):760}V262H760Z"/></clipPath><g transform="translate(930 262) scale(${m.toFixed(3)}) translate(-930 -262)"><path clip-path="url(#${id})" d="${G[6][1]}" fill="${c}" fill-rule="evenodd"/></g>`}
   else o+=gl(i,0,0,m,m,(1-cl(k))*(i<5?-26:26),c)}}
 if(t>0)o+=gl(0,lx,dy,big*(1+land)-ant*.05,big*(1-land)+ant*.05,(1-l)*-14-ant*6+Math.sin(open*3)*0,s)+gl(9,rx,(1-l)*-900+(1-open)*70,big*(1+land)-ant*.05,big*(1-land)+ant*.05,(1-l)*14+ant*6,s);
 return o};

/* ---- the layers fall one on another: the way from one place to the next ---- */
const capas=(t,name,W,H,d=.075)=>{const b=BANDS[name];let o='';b.forEach((c,i)=>{const k=inn(seg(t,i*d,i*d+.42)),land=i*d+.42,j=t>land?Math.exp(-(t-land)*9)*Math.sin((t-land)*30)*10:0;const y=lerp(-90,H+60,Math.pow(seg(t,i*d,i*d+.44),.8))+j;if(t>i*d)o=o+`<g>${PZ.crimp(y,W,12,i%2?16:26,c,-80)}</g>`});return o};

/* ---- each sweet weighs what it weighs ---- */
const S={};['king kong','príncipe','churín','maicena','clásico negro'].forEach(k=>S[k]=SWEETS[k]());
const peso=t=>{const put=(n,x,k,y,sq,sk,r=0)=>`<g transform="translate(${x} ${(690+y).toFixed(1)}) rotate(${r.toFixed(2)}) skewX(${sk.toFixed(2)}) scale(${(k*(1+sq)).toFixed(3)} ${(k*(1-sq)).toFixed(3)}) translate(-400 -560)">${S[n]}</g>`;
 const fall=(t0,h,T)=>{const a=seg(t,t0,t0+T);return t<t0?-1200:-h*(1-a*a)},q=(t0,A,w,z)=>t>t0?A*Math.exp(-(t-t0)*z)*Math.cos((t-t0)*w):0;
 const K=1.35,hop=(d,h,T)=>{const u=(t-K-d)/T;return u>0&&u<1?-h*4*u*(1-u):0},after=(d,T)=>K+d+T;
 return rect(0,0,1600,900,N.moss)+rect(0,690,1600,210,'#b7ca8a')
 +put('churín',220,.6,fall(.1,900,.3)+hop(.02,150,.52)+hop(.54,40,.26),q(.4,.16,38,9)+q(after(.02,.52),.14,38,9),0,hop(.02,150,.52)*-.06)
 +put('maicena',520,.56,fall(.28,900,.34)+hop(.05,60,.36),q(.62,.11,24,8)+q(after(.05,.36),.08,24,8),0,0)
 +put('príncipe',1330,.62,fall(.45,900,.42)+hop(.03,34,.3),q(.87,.12,15,3.6)+q(K,.07,15,3),q(.87,9,13,2.6)*Math.tan(.7)+q(K,9,13,2.2))
 +put('king kong',930,.84,fall(K-.24,1000,.24),q(K,.045,40,14),0)};

/* ---- the reel, 1600 x 900 ---- */
const wd=(t,y,w,c,s)=>`<g transform="translate(${800-w/2} ${y}) scale(${w/1420})">${firma(t,c,s)}</g>`;
const D=26.2;
const reel=t=>{let o='';const A=3.3,B=A+.55,E=B+15.4,F=E+.55,Gg=F+3.3,H=Gg+.55;
 if(t<B)o=rect(0,0,1600,900,N.guava)+wd(t-.25,320,980,N.ink,N.rose);
 else if(t<F)o=rect(0,0,1600,900,N.butter)+rect(0,800,1600,100,N.rose)+`<g transform="translate(446 34) scale(.443)">${acting(t-B)}</g>`;
 else if(t<H)o=peso(t-F-.1);
 else o=rect(0,0,1600,900,N.plum)+wd(t-H-.2,320,980,N.cream,N.guava);
 const tr=(a,n)=>t>a&&t<a+1.15?{k:t-a,n}:0;const x=tr(A,'maicena')||tr(E,'king kong')||tr(Gg,'frutas del bosque');
 if(x){ // the last layer is the next place
  o=o;const cov=(BANDS[x.n].length-1)*.075+.45,under=x.k>cov?`<g transform="translate(0 ${lerp(0,980,Math.pow(seg(x.k,cov,cov+.42),1.7)*1.5).toFixed(1)})">${rect(0,0,1600,900,BANDS[x.n].at(-1))}${stack(x.n)}</g>`:capas(x.k,x.n,1600,900);o+=under}
 return o};
const stack=n=>[...BANDS[n]].reverse().slice(1).map((c,i)=>`<g transform="translate(0 ${-i*62})">${PZ.crimp(0,1600,12,i%2?14:22,c,-80)}</g>`).join('');
g.MO={acting,firma,capas,peso,reel,D,timeline};
})(typeof window!=='undefined'?window:globalThis);
