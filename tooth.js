/* 3D tish: SDF -> surface nets -> three.js */
(function(){
const T=window.THREE, cv=document.getElementById('gl');
if(!T||!cv) return;
let R; try{R=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'high-performance'})}catch(e){return}
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)}, mix=(a,b,t)=>a+(b-a)*t;
const smin=(a,b,k)=>{const h=cl(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1-h)}, smax=(a,b,k)=>-smin(-a,-b,k);
const hyp=Math.hypot;
function box(x,y,z,a,b,c,r){const X=Math.abs(x)-a+r,Y=Math.abs(y)-b+r,Z=Math.abs(z)-c+r;return hyp(Math.max(X,0),Math.max(Y,0),Math.max(Z,0))+Math.min(Math.max(X,Y,Z),0)-r}
function cap(x,y,z,a,b,ra,rb){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2];const h=cl((px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz));return hyp(px-dx*h,py-dy*h,pz-dz*h)-mix(ra,rb,h)}
function crown(x,y,z){
  const s=1-.2*ss(.45,-.25,y), X=x/s, Z=z/s;
  let d=box(X,y-.46,Z,.76,.55,.68,.36);
  for(const c of [[.38,.3],[-.38,.3],[.36,-.3],[-.38,-.3]]) d=smin(d,hyp(X-c[0],y-.8,Z-c[1])-.31,.13);
  d=smax(d,-(hyp(y-1.13,Z*.9)-.13),.16);
  d=smax(d,-(hyp(y-1.15,X*.9)-.12),.16);
  return smax(d,-(hyp(X*.9,y-1.22,Z)-.24),.16);
}
const root=(x,y,w,x0,x1,x2,y1,zz)=>{const t=cl((.1-y)/(.1-y1)),u=1-t,cx=u*u*x0+2*u*t*x1+t*t*x2;return(hyp(x-cx,y-(.1+(y1-.1)*t),w-zz*t)-(.33*Math.pow(u,.8)+.06))*.85};
function tooth(x,y,z){
  const w=z*.88,r=root(x,y,w,.3,.66,.36,-1.55,.06),q=root(x,y,w,-.3,-.62,-.28,-1.42,-.05);
  return smin(crown(x,y,z),smin(r,q,.12),.16);
}
const shell=(x,y,z)=>smax(smax(crown(x,y,z)-.075,-(crown(x,y,z)-.004),.02),.1-y,.03);
function grad(f,x,y,z){const e=.006,a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=hyp(a,b,c)||1;return[a/l,b/l,c/l]}
function mesh(f,lo,hi,h){
  const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h)+1),[A,B,C]=n,id=(i,j,k)=>i+A*(j+B*k),v=new Float32Array(A*B*C);
  for(let k=0;k<C;k++)for(let j=0;j<B;j++)for(let i=0;i<A;i++)v[id(i,j,k)]=f(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);
  const cell=new Int32Array(A*B*C).fill(-1),P=[],N=[],I=[];
  const E=[];for(let a=0;a<8;a++)for(const b of[1,2,4])if(!(a&b))E.push([a,a|b]);
  for(let k=0;k<C-1;k++)for(let j=0;j<B-1;j++)for(let i=0;i<A-1;i++){
    const c=[];let m=0;for(let q=0;q<8;q++){c[q]=v[id(i+(q&1),j+(q>>1&1),k+(q>>2))];if(c[q]<0)m|=1<<q}
    if(!m||m===255)continue;let x=0,y=0,z=0,w=0;
    for(const[a,b]of E)if((c[a]<0)!==(c[b]<0)){const t=c[a]/(c[a]-c[b]);x+=(a&1)+t*((b&1)-(a&1));y+=(a>>1&1)+t*((b>>1&1)-(a>>1&1));z+=(a>>2)+t*((b>>2)-(a>>2));w++}
    let p=[lo[0]+(i+x/w)*h,lo[1]+(j+y/w)*h,lo[2]+(k+z/w)*h],g=grad(f,...p),d=cl(f(...p),-h/2,h/2);
    p=p.map((q,s)=>q-g[s]*d);g=grad(f,...p);cell[id(i,j,k)]=P.length/3;P.push(...p);N.push(...g)}
  const quad=(a,b,c,d)=>{if(a<0||b<0||c<0||d<0)return;const g=q=>[P[q*3],P[q*3+1],P[q*3+2]],p=g(a),q=g(b),r=g(c),u=q.map((e,i)=>e-p[i]),w=r.map((e,i)=>e-p[i]);
    const dt=(u[1]*w[2]-u[2]*w[1])*N[a*3]+(u[2]*w[0]-u[0]*w[2])*N[a*3+1]+(u[0]*w[1]-u[1]*w[0])*N[a*3+2];dt>0?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
  for(let k=1;k<C-1;k++)for(let j=1;j<B-1;j++)for(let i=1;i<A-1;i++){const s=v[id(i,j,k)]<0;
    if(s!==(v[id(i+1,j,k)]<0))quad(cell[id(i,j,k)],cell[id(i,j-1,k)],cell[id(i,j-1,k-1)],cell[id(i,j,k-1)]);
    if(s!==(v[id(i,j+1,k)]<0))quad(cell[id(i,j,k)],cell[id(i-1,j,k)],cell[id(i-1,j,k-1)],cell[id(i,j,k-1)]);
    if(s!==(v[id(i,j,k+1)]<0))quad(cell[id(i,j,k)],cell[id(i-1,j,k)],cell[id(i-1,j-1,k)],cell[id(i,j-1,k)])}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.Float32BufferAttribute(N,3));G.setIndex(I);return G}

const small=innerWidth<760;
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;
const S=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,50);cam.position.z=7;
/* studiya yorug'ligi */
const es=new T.Scene();es.background=new T.Color(.19,.24,.33);
const lb=(x,y,z,w,h,c,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).convertSRGBToLinear().multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};
lb(-5,4,4,3,6,'#ffffff',7);lb(6,1,2,1.2,8,'#cfe0ff',8);lb(0,7,0,7,3,'#ffffff',5);lb(2,-5,3,6,2,'#8fb1ff',1.6);lb(-6,-1,-4,2,6,'#7aa2ff',5);
const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(es,.03).texture;
const key=new T.DirectionalLight(0xffffff,.55);key.position.set(-3,4,5);S.add(key);
const zoom=new T.PointLight(0x3d7bff,0,12);S.add(zoom);

const U={uStain:{value:0},uLine:{value:2},uOn:{value:0},uShade:{value:1},uZoom:{value:0},uSw:{value:0}};
const lin=h=>{const c=new T.Color(h).convertSRGBToLinear();return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`};
const mat=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.24,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:.9});
mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aS;varying float vS;varying vec3 vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvS=aS;vQ=position;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vS;varying vec3 vQ;uniform float uStain,uLine,uOn,uShade,uZoom,uSw;')
 .replace('#include <color_fragment>',`#include <color_fragment>
 float rt=smoothstep(.1,-.45,vQ.y);vec3 w=mix(${lin('#e6cf9c')},${lin('#fbfcff')},uShade);w=mix(w,${lin('#ead9bd')},rt*.8);
 float st=vS*uStain*(1.-smoothstep(uLine-.08,uLine+.08,vQ.y));diffuseColor.rgb=mix(w,${lin('#6b4a1e')},st*.94);`)
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.8,st);')
 .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 float ln=(vQ.y-uLine)/.05;totalEmissiveRadiance+=vec3(.35,.7,1.)*exp(-ln*ln)*uOn*1.6+vec3(.02,.12,.95)*uZoom*(1.-rt)*(.35+.5*exp(-pow((vQ.x-uSw)/.3,2.)));`)};
const step=small?.044:.034;
const g=mesh(tooth,[-1.1,-1.75,-1],[1.1,1.4,1],step),p=g.attributes.position,a=new Float32Array(p.count);
const nz=(x,y,z)=>Math.sin(x*7.1+Math.sin(z*5.3)*1.7)*Math.sin(y*8.7+x*3.1)*Math.sin(z*6.9+y*2.3);
for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=nz(x,y,z)*.5+nz(x*2.3,y*2.3,z*2.3)*.3;
 const neck=Math.exp(-(((y-.12-n*.25)/.24)**2)),fis=ss(.55,.85,g.attributes.normal.getY(i))*ss(.2,.02,Math.min(Math.abs(x),Math.abs(z)))*.8;a[i]=cl(neck*1.05+fis+Math.max(0,n)*.7)*ss(-.35,-.05,y)}
g.setAttribute('aS',new T.BufferAttribute(a,1));
const G=new T.Group(),H=new T.Group();G.add(H);S.add(G);H.add(new T.Mesh(g,mat));
const cm=new T.MeshPhysicalMaterial({color:new T.Color('#f4f8ff').convertSRGBToLinear(),roughness:.1,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.15,transparent:true,side:2});
const C=new T.Mesh(mesh(shell,[-1.1,-.05,-1],[1.1,1.45,1],.03),cm);H.add(C);
/* skays */
const gem=new T.Group(),gm=new T.MeshPhysicalMaterial({color:new T.Color('#7fb0ff').convertSRGBToLinear(),metalness:1,roughness:.03,flatShading:true,envMapIntensity:3});
const gt=new T.Mesh(new T.CylinderGeometry(.062,.11,.05,8,1),gm),gb=new T.Mesh(new T.ConeGeometry(.11,.07,8),gm);gt.position.y=.025;gb.position.y=-.035;gb.rotation.x=Math.PI;gem.add(gt,gb);gem.rotation.x=Math.PI/2;H.add(gem);
let gz=1;while(gz>0&&crown(.18,.5,gz)-.075>0)gz-=.005;
const sp=new T.Sprite(new T.SpriteMaterial({map:(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.translate(64,64);for(const[r,w]of[[62,3],[30,2]]){for(let i=0;i<4;i++){x.rotate(Math.PI/2);const q=x.createLinearGradient(0,0,r,0);q.addColorStop(0,'#fff');q.addColorStop(1,'rgba(160,200,255,0)');x.fillStyle=q;x.beginPath();x.moveTo(0,-w);x.lineTo(r,0);x.lineTo(0,w);x.fill()}x.rotate(Math.PI/4)}return new T.CanvasTexture(c)})(),transparent:true,depthTest:false,blending:T.AdditiveBlending}));H.add(sp);
/* tozalash zarralari */
const PN=small?120:240,pp=new Float32Array(PN*3),seed=[...Array(PN)].map(()=>[Math.random()*6.283,Math.random(),Math.random()-.5]);
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));
const pmt=new T.PointsMaterial({color:0xbfdcff,size:.026,transparent:true,opacity:0,depthWrite:false});H.add(new T.Points(pg,pmt));

let W=0,Hh=0,cur=null,mx=0,my=0,tx=0,ty=0,drag=0,dv=0,down=null,vis=true,mob=false,z0=[0,1],z1=[0,1];
const port=matchMedia('(max-width:759px) and (orientation:portrait)'),VH=2*7*Math.tan(Math.PI*16/180);
/* telefonda tish joyi: tepa va past chegara (px) ichiga sig'diriladi. Tish balandligi ~2.95, eni ~1.9 birlik */
function fit(a,b){const k=Math.min((b-a)/Hh*VH/3.05,W/Hh*VH/2.15);return[(.5-(a+b)/2/Hh)*VH+.13*k,k]}
function zones(){if(!mob)return;const bar=78,tx=Math.max(...[...document.querySelectorAll('.step>div')].map(e=>e.offsetHeight));
 z1=fit(96,Hh-tx-88-14);
 const ac=document.querySelector('.acts').getBoundingClientRect().bottom+scrollY-document.getElementById('stage').getBoundingClientRect().top-scrollY,top=ac+14,k=Math.min(.66,W/Hh*VH/2.3);z0=[(.5-top/Hh)*VH-1.32*k,k]}
const t0=performance.now();
function size(){const w=cv.clientWidth,h=cv.clientHeight;if(w===W&&h===Hh)return;W=w;Hh=h;mob=port.matches;R.setPixelRatio(Math.min(devicePixelRatio||1,mob?1.6:1.75)*qual);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();zones()}
addEventListener('pointermove',e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5;if(down!==null){dv=(e.clientX-down)*.008;drag+=dv;down=e.clientX}},{passive:true});
const hero=document.getElementById('hero');hero.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!e.target.closest('a,button'))down=e.clientX});addEventListener('pointerup',()=>down=null);
new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis)requestAnimationFrame(loop)}).observe(cv);
/* sekin qurilmada tiniqlikni bosqichma-bosqich pasaytiradi */
let qual=1,slow=0,cnt=0;
function adapt(ms){if(ms>200)return;slow+=ms;if(++cnt<24)return;const avg=slow/cnt;slow=cnt=0;if(avg>21&&qual>.55){qual=Math.max(.55,qual*.82);W=0}}
let run=false,lt=0;
function loop(now){if(!vis){run=false;return}if(run&&now-t0>1500)adapt(now-lt);lt=now;run=true;frame(now);requestAnimationFrame(loop)}
function frame(now){size();
 const goal=window.storyT?window.storyT():0;const dt=Math.min(.1,(now-(frame.p||now))/1000);frame.p=now;cur=cur===null||calm?goal:cur+(goal-cur)*(1-Math.exp(-dt*(mob?11:7)));const t=cur,sec=(now-t0)/1000,intro=calm?1:1-Math.pow(1-cl(sec/1.7),4);
 mx+=(tx-mx)*.06;my+=(ty-my)*.06;if(down===null){drag+=dv;dv*=.94;if(t>.4)drag*=.94}
 U.uStain.value=ss(.3,.72,t);U.uLine.value=mix(1.45,-.5,ss(.9,1.38,t));U.uOn.value=ss(.86,.93,t)*(1-ss(1.33,1.42,t));
 U.uShade.value=t<1.6?1-.78*ss(.3,.72,t):.22+.78*ss(1.85,2.3,t);
 const z=ss(1.6,1.95,t)*(1-ss(2.25,2.5,t));U.uZoom.value=z;zoom.intensity=z*3;mat.envMapIntensity=mix(.95,.22,z);key.intensity=mix(.7,.08,z);U.uSw.value=calm?0:Math.sin(sec*1.4)*.75;zoom.position.set(Math.sin(sec*1.4)*1.8,.8,2.6);
 const c=ss(2.5,3.02,t);C.position.y=(1-c)*(mob?.5:1.7);C.rotation.y=(1-c)*1.2;cm.opacity=mob?ss(2.6,2.85,t):ss(2.45,2.65,t);C.visible=cm.opacity>.01;
 const q=ss(3.5,3.95,t);gem.visible=q>.01;gem.position.set(mix(1.3,.18,q),mix(1.7,.5,q),mix(2,gz+.012,q));gem.scale.setScalar(ss(3.45,3.7,t)*1.1);gem.rotation.z=(1-q)*9;
 sp.visible=q>.96;sp.position.set(.2,.54,gz+.14);const tw=calm?.6:.45+.35*Math.abs(Math.sin(sec*1.7));sp.scale.setScalar(tw);
 pmt.opacity=U.uOn.value*.9;if(U.uOn.value>.01){for(let i=0;i<PN;i++){const s=seed[i],k=(sec*.55+s[1])%1,r=.82+k*.95;pp[i*3]=Math.cos(s[0])*r;pp[i*3+1]=U.uLine.value+s[2]*.16-k*k*.5;pp[i*3+2]=Math.sin(s[0])*r}pg.attributes.position.needsUpdate=true}
 const h=mob?ss(.14,.52,t):ss(0,.6,t),bob=calm?0:Math.sin(sec*.9)*(mob?.02:.045);
 window.toothH=h;if(mob){if(window.pinText)pinText();G.position.set(0,mix(z0[0],z1[0],h)+bob,0);G.scale.setScalar(mix(z0[1],z1[1],h)*mix(.6,1,intro))}
 else{const f=cl(cam.aspect/1.6,.72,1.15);G.position.set(mix(1.32,1.18,h)*f,mix(.12,.12,h)+bob,0);G.scale.setScalar(mix(1.12,1,h)*mix(.6,1,intro)*cl(f,.8,1));if(cam.aspect<1.15){G.position.x=.62*cam.aspect/.745+.12;G.scale.setScalar(.72*mix(.6,1,intro))}}
 H.rotation.y=t*Math.PI/2+mx*.5+drag+(1-intro)*-3.2-.28*(1-h);G.rotation.set(.2+my*.22,0,mix(-.2,-.06,h));
 R.render(S,cam)}
document.documentElement.classList.add('gl');dispatchEvent(new Event('resize'));if(document.fonts)document.fonts.ready.then(zones);
addEventListener('resize',()=>{if(!run)frame(performance.now())});
})();
