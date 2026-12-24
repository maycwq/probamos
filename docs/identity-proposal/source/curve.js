// Few points, continuous curves (Hobby's splines). The same points draw and animate.
// "x,y" smooth · "x,yc" corner · "x,y^a" smooth with direction a (deg, 0=right, 90=down) · "x,yc<a>b" corner with in/out directions
(function(g){
const R=Math.PI/180;
function parse(s){ if(typeof s!=="string")return s; return s.trim().split(/\s+/).map(t=>{const m=t.match(/^(-?[\d.]+),(-?[\d.]+)(c|r[\d.]+)?(?:\^(-?[\d.]+))?(?:<(-?[\d.]+))?(?:>(-?[\d.]+))?$/);if(!m)throw Error('pt '+t);
  const p={x:+m[1],y:+m[2],c:!!m[3]};if(m[3]&&m[3][0]==='r')p.r=+m[3].slice(1);if(m[4]!=null){p.i=p.o=+m[4]*R}if(m[5]!=null)p.i=+m[5]*R;if(m[6]!=null)p.o=+m[6]*R;return p;}); }
const rho=(a,b)=>{const sa=Math.sin(a),sb=Math.sin(b),ca=Math.cos(a),cb=Math.cos(b),s5=Math.sqrt(5);return Math.min(4,(2+Math.SQRT2*(sa-sb/16)*(sb-sa/16)*(ca-cb))/(3*(1+.5*(s5-1)*ca+.5*(3-s5)*cb)))};
const norm=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<=-Math.PI)a+=2*Math.PI;return a};
function solve(A,b){const n=b.length;for(let i=0;i<n;i++){let m=i;for(let k=i+1;k<n;k++)if(Math.abs(A[k][i])>Math.abs(A[m][i]))m=k;[A[i],A[m]]=[A[m],A[i]];[b[i],b[m]]=[b[m],b[i]];for(let k=i+1;k<n;k++){const f=A[k][i]/A[i][i];if(!f)continue;for(let j=i;j<n;j++)A[k][j]-=f*A[i][j];b[k]-=f*b[i]}}const x=Array(n);for(let i=n-1;i>=0;i--){let s=b[i];for(let j=i+1;j<n;j++)s-=A[i][j]*x[j];x[i]=s/A[i][i]}return x}
function run(P,cyc){ // P: points; returns bezier segs [c1,c2,p]
  const n=P.length,m=cyc?n:n-1,d=[],ch=[];for(let i=0;i<m;i++){const a=P[i],b=P[(i+1)%n];d[i]=Math.hypot(b.x-a.x,b.y-a.y)||1e-6;ch[i]=Math.atan2(b.y-a.y,b.x-a.x)}
  const psi=Array(n).fill(0);for(let i=cyc?0:1;i<(cyc?n:n-1);i++)psi[i]=norm(ch[i%m]-ch[(i-1+m)%m]);
  const A=[...Array(n)].map(()=>Array(n).fill(0)),b=Array(n).fill(0);
  for(let i=0;i<n;i++){
    if(!cyc&&i===0){if(P[0].o!=null){A[0][0]=1;b[0]=norm(P[0].o-ch[0])}else{A[0][0]=1;A[0][1]=1;b[0]=-psi[1]||0;if(n===2){A[0][1]=0;b[0]=0}}continue}
    if(!cyc&&i===n-1){if(P[i].i!=null){A[i][i]=1;b[i]=norm(P[i].i-ch[i-1])}else{A[i][i]=1;A[i][i-1]=1;b[i]=0;if(n===2){A[i][i-1]=0}}continue}
    const h=(i-1+n)%n,j=(i+1)%n,dh=d[(i-1+m)%m],di=d[i%m];
    A[i][h]+=1/dh;A[i][i]+=2/dh+2/di;A[i][j]+=1/di;b[i]=-(2*psi[i]/dh)-(psi[j]/di);
    if(!cyc&&j===n-1){/* phi at end = -theta_end form */ }
  }
  // unknown = theta (outgoing offset); at the open end the unknown is the incoming offset, sign handled below
  const th=solve(A,b),out=[];
  for(let i=0;i<m;i++){const j=(i+1)%n,a=P[i],e=P[j];const t=th[i];let ph=(!cyc&&j===n-1)?-th[j]:-(psi[j]+th[j]);
    const o=ch[i]+t,q=ch[i]-(-ph)*-1*-1; const inn=ch[i]-ph; const r=rho(t,ph)*d[i]/1,s=rho(ph,t)*d[i]/1;
    out.push([a.x+Math.cos(o)*r,a.y+Math.sin(o)*r,e.x-Math.cos(inn)*s,e.y-Math.sin(inn)*s,e.x,e.y])}
  return out}
function segs(P,closed){
  const n=P.length,brk=i=>P[i].c||P[i].i!=null||P[i].o!=null;let st=-1;for(let i=0;i<n;i++)if(brk(i)){st=i;break}
  if(closed&&st<0)return{p0:P[0],s:run(P,true)};
  const L=closed?[...P.slice(st),...P.slice(0,st+1)]:P;const s=[];let cur=[L[0]];
  for(let i=1;i<L.length;i++){cur.push(L[i]);const p=L[i];if(i===L.length-1||p.c||p.i!=null||p.o!=null){s.push(...run(cur,false));cur=[p]}}
  return{p0:L[0],s}}
const bz=(a,c,t)=>{const q=(i,k)=>{const p0=i?a.y:a.x,p1=c[0+i],p2=c[2+i],p3=c[4+i],l=(x,y)=>x+(y-x)*t;const A=l(p0,p1),B=l(p1,p2),C=l(p2,p3),D=l(A,B),E=l(B,C),F=l(D,E);return[A,B,C,D,E,F]};const X=q(0),Y=q(1);return{l:[X[0],Y[0],X[3],Y[3],X[5],Y[5]],p:{x:X[5],y:Y[5]},r:[X[4],Y[4],X[2],Y[2],c[4],c[5]]}};
const cut=(a,c,r,end)=>{const L=Math.hypot(c[4]-a.x,c[5]-a.y);r=Math.min(r,L*.45);let lo=0,hi=1;for(let i=0;i<24;i++){const t=(lo+hi)/2,p=bz(a,c,t).p,d=end?Math.hypot(p.x-c[4],p.y-c[5]):Math.hypot(p.x-a.x,p.y-a.y);if(end?d>r:d<r)lo=t;else hi=t}return(lo+hi)/2};
function round(r,P){ // soften the corners that ask for it
  const pts=[r.p0,...r.s.map(c=>({x:c[4],y:c[5]}))],n=r.s.length,find=q=>P.find(p=>p.r&&Math.abs(p.x-q.x)<.01&&Math.abs(p.y-q.y)<.01);if(!P.some(p=>p.r))return r;
  const S=r.s.map((c,i)=>({a:pts[i],c})),out=[];let p0=null;
  for(let i=0;i<n;i++){let{a,c}=S[i];const st=find(a),en=find({x:c[4],y:c[5]});const A0=a,E={x:c[4],y:c[5]};
    if(st){const k=bz(a,c,cut(a,c,st.r,false));a=k.p;c=k.r}if(en){const k=bz(a,c,cut(a,c,en.r,true));c=k.l}
    if(st&&out.length){const q=out[out.length-1],z={x:q[4],y:q[5]};out.push([z.x+(A0.x-z.x)*.62,z.y+(A0.y-z.y)*.62,a.x+(A0.x-a.x)*.62,a.y+(A0.y-a.y)*.62,a.x,a.y])}
    if(!p0)p0={x:a.x,y:a.y};out.push(c);
    if(i===n-1&&en){const z={x:c[4],y:c[5]};out.push([z.x+(E.x-z.x)*.62,z.y+(E.y-z.y)*.62,p0.x+(E.x-p0.x)*.62,p0.y+(E.y-p0.y)*.62,p0.x,p0.y])}}
  return{p0,s:out}}
const f=v=>(Math.round(v*10)/10).toString();
function d(s,open){const P=typeof s==='string'?parse(s):s;const r=open?segs(P,false):round(segs(P,true),P);return 'M'+f(r.p0.x)+' '+f(r.p0.y)+r.s.map(c=>'C'+c.map(f).join(' ')).join('')+(open?'':'Z')}
// a stroke whose width swells: points "x,y" along a spine and widths
function brush(spine,w,cap=.0){const P=parse(spine),r=segs(P,false),pts=[];const N=10;r.s.forEach((c,k)=>{const a=k?{x:r.s[k-1][4],y:r.s[k-1][5]}:r.p0;for(let i=k?1:0;i<=N;i++){const t=i/N,u=1-t;pts.push({x:u*u*u*a.x+3*u*u*t*c[0]+3*u*t*t*c[2]+t*t*t*c[4],y:u*u*u*a.y+3*u*u*t*c[1]+3*u*t*t*c[3]+t*t*t*c[5]})}});
  const M=pts.length,wa=t=>{const k=t*(w.length-1),i=Math.min(w.length-2,Math.floor(k)),q=k-i,e=q*q*(3-2*q);return w[i]+(w[i+1]-w[i])*e};const l=[],q=[];const step=Math.max(1,Math.round(M/((P.length-1)*3)));
  for(let i=0;i<M;i+=step){const a=pts[Math.max(0,i-1)],b=pts[Math.min(M-1,i+1)],h=Math.hypot(b.x-a.x,b.y-a.y)||1,nx=-(b.y-a.y)/h,ny=(b.x-a.x)/h,k=wa(i/(M-1))/2;l.push({x:pts[i].x+nx*k,y:pts[i].y+ny*k});q.push({x:pts[i].x-nx*k,y:pts[i].y-ny*k})}
  const a=l[0],z=l[l.length-1];if(w[0]<3){l[0]={...pts[0],c:true};q.shift()}if(w[w.length-1]<3){l[l.length-1]={...pts[M-1],c:true};q.pop()}
  // round caps: a real half-disc, never a bulb
  const cp=(i,j,k)=>{const h=Math.hypot(pts[i].x-pts[j].x,pts[i].y-pts[j].y)||1,ux=(pts[i].x-pts[j].x)/h,uy=(pts[i].y-pts[j].y)/h,an=Math.atan2(uy,ux);return{x:pts[i].x+ux*k*.46,y:pts[i].y+uy*k*.46,i:an-Math.PI/2*-1,o:an+Math.PI/2}};
  if(w[w.length-1]>=3){const e=cp(M-1,M-2,w[w.length-1]);const h=e.o;l.push({x:e.x,y:e.y,i:h-Math.PI,o:h-Math.PI})}
  if(w[0]>=3){const e=cp(0,1,w[0]);const h=e.o;q.unshift({x:e.x,y:e.y,i:h-Math.PI,o:h-Math.PI})}
  return d([...l,...q.reverse()])}
const mix=(a,b,t)=>{const A=parse(a),B=parse(b);if(A.length!==B.length)throw Error('mix '+A.length+' '+B.length);return A.map((p,i)=>{const q=B[i],r={x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t,c:p.c};for(const k of['i','o'])if(p[k]!=null&&q[k]!=null)r[k]=p[k]+norm(q[k]-p[k])*t;return r})};
g.K={d,brush,mix,parse};
})(typeof window!=='undefined'?window:globalThis);
