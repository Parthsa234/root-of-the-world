/* The playable climb. A small metre-scale scene is drawn over the real terrain, which keeps its true place and scale behind it. */
import * as THREE from 'three';
import*as K from'./kit.js';
import{mobile}from'./world.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),cl=THREE.MathUtils.clamp,lp=THREE.MathUtils.lerp,sm=THREE.MathUtils.smoothstep;
export class Climb{
  constructor(world,env,hooks){this.w=world;this.k=hooks;this.scene=new THREE.Scene();this.scene.environment=env;this.cam=new THREE.PerspectiveCamera(52,1,.05,900);this.scene.fog=new THREE.FogExp2(0x8899bb,.006);
    this.sun=new THREE.DirectionalLight(0xffffff,3);this.sun.castShadow=true;this.sun.shadow.mapSize.set(mobile?1024:2048,mobile?1024:2048);Object.assign(this.sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:120});this.sun.shadow.bias=-.0006;this.sun.shadow.normalBias=.04;
    this.hemi=new THREE.HemisphereLight(0xffffff,0x8899aa,1);this.lamp=new THREE.SpotLight(0xffe9c4,0,34,.62,.7,1.1);this.scene.add(this.sun,this.sun.target,this.hemi,this.lamp,this.lamp.target);
    this.people();this.snow();this.prints();this.key={};this.on=false;this.shake=0}
  people(){this.me=K.climber();this.guide=K.climber({suit:0x1f5fae,accent:0x15181d,helmet:0xf0b429});this.scene.add(this.me.root,this.guide.root)}
  snow(){const n=mobile?700:1600,p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=Math.random();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
    this.sm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{o:{value:V()},c:{value:V()},col:{value:new THREE.Color(1,1,1)},a:{value:.5},px:{value:1}},vertexShader:`uniform vec3 o,c;uniform float px;varying float f;void main(){vec3 b=vec3(34.,16.,34.);vec3 p=mod(position*b+o,b)-b*.5+c;vec4 m=viewMatrix*vec4(p,1.);f=smoothstep(17.,6.,-m.z)*smoothstep(.4,1.6,-m.z);gl_PointSize=px*(9.+position.x*14.)/max(1.,-m.z);gl_Position=projectionMatrix*m;}`,fragmentShader:`uniform vec3 col;uniform float a;varying float f;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(col,smoothstep(.5,.1,r)*f*a);}`});
    const m=this.snowP=new THREE.Points(g,this.sm);m.frustumCulled=false;m.renderOrder=9;this.scene.add(m);this.wind=V(2,-.7,1)}
  prints(){ /* crampon tracks: a pressed boot shape with twelve point holes */
    const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');g.filter='blur(2px)';g.fillStyle='rgba(70,95,140,.55)';g.beginPath();g.ellipse(32,42,17,34,0,0,7);g.ellipse(32,98,14,20,0,0,7);g.fill();g.filter='none';g.fillStyle='rgba(20,34,64,.85)';for(const[x,y]of[[22,14],[42,14],[17,32],[47,32],[18,52],[46,52],[22,84],[42,84],[22,108],[42,108],[27,5],[37,5]]){g.beginPath();g.arc(x,y,2.6,0,7);g.fill()}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const p=new THREE.PlaneGeometry(.17,.36);p.rotateX(-Math.PI/2);this.pr=new THREE.InstancedMesh(p,new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),240);this.pr.frustumCulled=false;this.pn=0;this.pr.count=0;this.scene.add(this.pr);this.po=new THREE.Object3D()}
  print(x,s,side,slope=0){const o=this.po,h=s2=>this.gy(s2);o.position.set(x+side*.12,h(s)+.035,-s);o.rotation.set(Math.atan2(h(s+.2)-h(s-.2),.4),(Math.random()-.5)*.18-side*.08,0);o.updateMatrix();this.pr.setMatrixAt(this.pn%240,o.matrix);this.pn++;this.pr.count=Math.min(240,this.pn);this.pr.instanceMatrix.needsUpdate=true}
  /* build ---------------------------------------------------------------- */
  start(d){
    if(this.g){this.scene.remove(this.g);this.g.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
    this.g=new THREE.Group();this.scene.add(this.g);this.d=d;this.s=0;this.b=0;this.bv=0;this.ph=0;this.t=0;this.st='go';this.clip=false;this.breath=0;this.gust=0;this.shake=0;this.evt=null;this.done=false;this.slips=0;this.yOff=0;this.lastLeg=0;this.iceT=7;this.wind.set(2,-.7,1);
    this.pn=0;this.pr.count=0;this.gl=0;this.talkI=0;this.az=d.az;this.anchor=d.anchor;this.waves=[];this.guide.root.visible=true;this.me.root.rotation.set(0,0,0);this.guide.root.rotation.set(0,0,0);
    this[d.type]();this.on=true;this.snapCam=true;
    return new Promise(r=>this.res=r)}
  finish(ok){if(this.done)return;this.done=true;this.res({ok,slips:this.slips})}
  stop(){this.on=false}
  grid(xs,ss,fn,mat){const n=xs.length,m=ss.length,p=new Float32Array(n*m*3),c=new Float32Array(n*m*3),u=new Float32Array(n*m*2),I=[];let k=0;for(const s of ss)for(const x of xs){const q=fn(x,s);p.set(q.p,k*3);c.set(q.c,k*3);u[k*2]=q.p[0]*.22;u[k*2+1]=(q.v??s)*.22;k++}
    for(let j=0;j<m-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i;I.push(a,a+1,a+n,a+1,a+n+1,a+n)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('uv',new THREE.BufferAttribute(u,2));g.setIndex(I);g.computeVertexNormals();const e=new THREE.Mesh(g,mat);e.receiveShadow=true;e.castShadow=true;this.g.add(e);return e}
  icefall(){
    const M=K.mats(),d=this.d,cr=d.crevasses||[[16,5],[37,6.5],[62,8]],len=d.len||92;this.len=len;this.cr=cr.map(([a,w])=>({a,b:a+w}));
    const slabs=[],gr=d.grade??.05,W=d.wide||30;let s0=d.back??-14,y=0;this.cr.forEach((c,i)=>{slabs.push({a:s0,b:c.a,y0:y,y1:y+gr*(c.a-Math.max(0,s0))});y=slabs[i].y1+(d.flat?0:.9);s0=c.b});slabs.push({a:s0,b:len+34,y0:y,y1:y+gr*(len+34-Math.max(0,s0))});this.slabs=slabs;
    this.gy=s=>{for(let i=0;i<slabs.length;i++){const q=slabs[i];if(s<=q.b)return s>=q.a?lp(q.y0,q.y1,(Math.max(0,s)-Math.max(0,q.a))/(q.b-Math.max(0,q.a))):lp(slabs[i-1].y1,q.y0,(s-slabs[i-1].b)/(q.a-slabs[i-1].b))}return slabs.at(-1).y1};
    const jag=(x,k)=>{const m=sm(Math.abs(x),.5,3);return((K.fbm(x*.23+k*9,k,2,4)-.47)*8+(K.n3(x*.9,k,7)-.5)*1.1)*m*(d.jag??1)},bank=(x,s)=>d.flat?(K.fbm(x*.07,s*.07,6,3)-.45)*1.1*sm(Math.abs(x),3,14)+(K.n3(x*.9,s*.9,5)-.5)*.07+Math.pow(Math.max(0,Math.abs(x)-(d.flat>1?d.flat:20)),1.2)*.22:Math.pow(Math.max(0,Math.abs(x)-6),1.25)*.34+(K.fbm(x*.16,s*.16,3,4)-.45)*3*sm(Math.abs(x),1.4,8)+(K.n3(x*.8,s*.8,5)-.5)*.16;
    const xs=[];for(let i=0;i<=64;i++){const t=i/32-1;xs.push(Math.sign(t)*Math.pow(Math.abs(t),1.5)*W)}this.bank=bank;
    slabs.forEach((q,k)=>{const n=Math.max(10,Math.round((q.b-q.a)*1.3)),ss=[];for(let i=0;i<=n;i++)ss.push(i/n);
      const E0=x=>k?q.a+jag(x,k*2)*.8:q.a,E1=x=>k<slabs.length-1?q.b+jag(x,k*2+1)*.8:q.b,top=(x,t)=>{const s=lp(E0(x),E1(x),t),lip=Math.min(1,Math.min(k?t:1,k<slabs.length-1?1-t:1)*n*.6);return[x,this.gy(cl(s,q.a,q.b))+bank(x,s)-(1-lip)*.12*sm(Math.abs(x),.5,2),-s]};
      this.grid(xs,ss,(x,t)=>{const p=top(x,t),v=.9+.1*K.n3(x*.4,p[2]*.4,1);if(d.rk){const r=sm(K.fbm(x*.33+4,p[2]*.33,2,4)+(d.rk-.5)*.3,.46,.56)*.92,g=.17+.20*K.fbm(x*2.1,p[2]*2.1,3,3);return{p,c:[lp(v*.96,g*1.12,r),lp(v*.985,g,r),lp(v,g*.93,r)],v:p[2]}}return{p,c:[v*.96,v*.985,v],v:p[2]}},M.snow);
      const wall=(t,dir)=>{const ds=[0,.25,.7,1.5,2.6,4,6,9,13,18,25];const e=this.grid(xs,ds,(x,h)=>{const p=top(x,t),o=(K.fbm(x*.34,h*.42+k*3,t*9,4)-.42)*Math.min(3.2,h*1.1)*dir,f=Math.exp(-h*.24),b=.5+.5*Math.sin(h*3.1+K.n3(x*.3,h,k)*5);return{p:[p[0],p[1]-h,p[2]+o],c:h<.3?[.93,.97,1]:[(.24+.30*b*f)*f+.003,(.54+.24*b)*f+.010,(.80+.14*b)*f+.028],v:h}},M.ice);e.material=e.material};
      if(k)wall(0,1);if(k<slabs.length-1)wall(1,-1)});
    M.ice.side=THREE.DoubleSide;
    const geo=[1,2,3,4,5,6].map(i=>K.serac(3+i*.5,5.4+(i%3)*1.9,3+((i*7)%4)*.6,i*4.7,mobile?9:14));let sd=11;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
    for(let i=0;i<(mobile?20:38);i++){const g=geo[i%6].clone(),side=i%2?1:-1,s=-8+R()*(len+36);if(this.cr.some(c=>s>c.a-2.5&&s<c.b+2.5))continue;const x=side*((d.far||8.5)+R()*(d.far?22:15)),k=.6+R()*1.05;if(d.flat&&(d.rk>.6||d.bare))continue;g.position.set(x,this.gy(s)+bank(x,s)-.8,-s);g.rotation.set((R()-.5)*.24,R()*6,(R()-.5)*.3);g.scale.set(k,k*(.8+R()*.6),k);this.g.add(g)}
    for(let i=0;i<(d.flat?0:30);i++){const g=geo[i%6].clone(),s=R()*len,x=(R()<.5?-1:1)*(2.4+R()*5);if(this.cr.some(c=>s>c.a-1&&s<c.b+1))continue;g.position.set(x,this.gy(s)+bank(x,s)-.15,-s);g.rotation.set(R(),R()*6,R());g.scale.setScalar(.05+R()*.13);this.g.add(g)}
    this.hl=[];if(!d.bridge)this.cr.forEach((c,i)=>{const y0=this.gy(c.a-.6),y1=this.gy(c.b+.6),L=Math.hypot(c.b-c.a+1.4,y1-y0),l=K.ladder(L);l.position.set(0,y0+.06,-(c.a-.7));l.rotation.x=Math.atan2(y1-y0,c.b-c.a+1.4);this.g.add(l);c.len=L;
      for(const x of[-.62,.62]){const a=K.anchor(),b=K.anchor();a.position.set(x*1.3,y0,-(c.a-1.5));b.position.set(x*1.3,y1,-(c.b+1.5));const r=K.rope([x*1.3,y0+.6,-(c.a-1.5)],[x*1.3,y1+.6,-(c.b+1.5)],.28,x<0?M.ropeR:M.rope,.012);this.g.add(a,b,r);(this.hl[i]=this.hl[i]||[]).push(r,a,b)}});
    if(d.event){const c=this.cr.at(-1).a-9;this.evS=c;const e=K.serac(5,11,5,77,16);e.position.set(-6.6,this.gy(c)-.6,-c-1);e.rotation.z=-.10;this.g.add(e);this.tower=e}
    if(d.camp){const f=K.flags([-7,3.4,-2],[7,3.6,-3],1,22);this.g.add(f);this.waves.push(f);for(const[x,s,k,c]of[[-6,-6,1,0xf5b21c],[6.4,-5,1.1,0xf5b21c],[-9,2,1.1,0xd8542b],[9,4,1,0xf5b21c]]){const t=K.tent(c,k);t.position.set(x,this.gy(0)+bank(x,s)-.1,-s);t.rotation.y=x>0?-.7:.7;this.g.add(t)}const h=K.chorten();h.position.set(4.3,-.1,-7);h.scale.setScalar(.8);this.g.add(h)}
    this.me.root.visible=true}
  wall(){
    const M=K.mats(),L=this.len=this.d.len||64;this.ang=this.d.angle??.84;const sa=Math.sin(this.ang),ca=Math.cos(this.ang);this.pt=(s,x=0,h=0)=>V(x,s*sa+h*ca,-s*ca+h*sa);
    const rock=this.d.rock,xs=[],ss=[];for(let i=0;i<=70;i++){const t=i/35-1;xs.push(Math.sign(t)*Math.pow(Math.abs(t),1.4)*34)}for(let i=0;i<=170;i++)ss.push(-26+i*(L+70)/170);
    const hz=(x,s)=>(K.fbm(x*.13,s*.09,1,4)-.46)*3.4*sm(Math.abs(x),.8,5)+(K.fbm(x*.5+4,s*.22,2,3)-.45)*.55*sm(Math.abs(x),.3,2);
    this.grid(xs,ss,(x,s)=>{const h=hz(x,s),p=this.pt(s,x,h),i=sm(K.fbm(x*.22,s*.07,8,4),.44,.60),b=.5+.5*Math.sin(s*2.2+K.n3(x*.4,s*.4,2)*6);if(rock){const g=K.fbm(x*.55,s*.5,5,4),w=sm(K.fbm(x*.16+7,s*.14,3,4)-(Math.abs(x)<1.2?.05:0),.50,.58),q=.62+g*.75;return{p:[p.x,p.y,p.z],c:[lp(.52*q,.93,w),lp(.37*q,.96,w),lp(.21*q,1,w)],v:s}}return{p:[p.x,p.y,p.z],c:[lp(.95,.42+.1*b,i),lp(.98,.70+.06*b,i),lp(1,.90,i)],v:s}},M.snow);
    let sd=5;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
    for(let i=0;i<(rock?46:16);i++){const x=(R()<.5?-1:1)*(rock?1.7+R()*13:6+R()*20),s=-6+R()*(L+34),r=.5+R()*(rock?1.9:1.5),b=rock||i%3==0?K.boulder(r,i*3.1,rock?.12:.5):K.serac(r*2,r*2.6,r*2,i,8);b.position.copy(this.pt(s,x,hz(x,s)-.35*r));b.rotation.set(-this.ang*.6,R()*6,0);this.g.add(b)}
    this.anc=[];for(let s=0;s<=L+12;s+=12){const a=K.anchor();a.position.copy(this.pt(s,.34,0));a.rotation.x=-this.ang+.25;this.g.add(a);if(s>1&&s<L-2)this.anc.push({s,ok:false});const p=this.pt(s,.34,.52),q=this.pt(s+12,.34,.52);const rp=s<=L?K.rope([p.x,p.y,p.z],[q.x,q.y,q.z],.1,s/12%2?M.rope:M.ropeR,.012):null;if(rp)this.g.add(rp);(this.ro=s?this.ro:[]).push({s,a,rp})}
    if(this.d.camp!==false){for(const x of[-2.6,-5.6]){const t=K.tent(0xf5b21c,.95);const p=this.pt(L+4,x,-.3);t.position.copy(p);this.g.add(t);const sh=K.boulder(2.1,x,2);sh.position.copy(p).add(V(0,-1.75,0));sh.scale.set(1.2,.9,1.2);this.g.add(sh)}}
    this.chunks=[]}
  ridge(){
    const M=K.mats(),L=this.len=this.d.len||84,S0=L*.52,S1=S0+8;this.step=[S0,S1];const H5=this.d.nostep?1.2:5;
    this.cx=s=>Math.sin(s*.085)*1.5+Math.sin(s*.21+1)*.5;this.gy=s=>s*.17+H5*sm(s,S0,S1)+(K.fbm(s*.2,3,1,3)-.45)*.5+Math.max(0,s-L)*-.4;
    const xs=[],ss=[];for(let i=0;i<=90;i++){const t=i/45-1;xs.push(Math.sign(t)*(Math.abs(t)*1.5+Math.pow(Math.abs(t),3)*70))}for(let i=0;i<=190;i++)ss.push(-22+i*(L+60)/190);
    this.grid(xs,ss,(x,s)=>{const a=Math.abs(x),r=x>0,flat=sm(a,.35,1.15),n=K.fbm(x*.19+3,s*.19,1,4)-.46,y=this.gy(s)-flat*(a-.35)*(r?1.65:1.12)+n*Math.min(5,a*.75)+(K.n3(x*1.7,s*1.7,1)-.5)*.1+(r?sm(a,.2,.8)*(1-sm(a,.9,1.7))*.32:0);
      const rk=sm(K.fbm(x*.23,s*.16+9,4,4)+(a>2?.07:-.12)+(s>S0-2&&s<S1+2?.10:0),.52,.60),v=.92+.08*K.n3(x,s,1),q=.10+.13*K.fbm(x*1.3,y*2.4,s,3);return{p:[this.cx(s)+x,y,-s],c:[lp(v*.97,q*1.15,rk),lp(v*.985,q,rk),lp(v,q*.92,rk)],v:s}},M.snow);
    let sd=9;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;for(let i=0;i<34;i++){const near=i<16,s=near?S0-3+R()*14:R()*L,side=R()<.5?-1:1,a=near?1.3+R()*2.6:2.4+R()*7,r=.35+R()*(near?1.1:1.5),b=K.boulder(r,i*2.3,.45);b.position.set(this.cx(s)+side*a,this.gy(s)-(a-.35)*(side>0?1.65:1.12)+.1,-s);b.rotation.y=R()*6;this.g.add(b)}
    for(let s=-6;s<L+2;s+=10){const p=q=>[this.cx(q)-.75,this.gy(q)+.55,-q];this.g.add(K.rope(p(s),p(Math.min(L+1,s+10)),.16,s/10%2?M.rope:M.ropeR,.011));const a=K.anchor();a.position.set(this.cx(s)-.75,this.gy(s)-.05,-s);this.g.add(a)}
    if(this.d.notop){this.gT=3;this.gN=0;return}const T=[this.cx(L+2),this.gy(L),-(L+2)];for(const[a,b]of[[[-2.2,.1,1.4],[0,1.25,0]],[[0,1.25,0],[2.1,-.2,-1.5]],[[-1.6,-.1,-1.9],[0,1.25,0]]]){const f=K.flags(a.map((v,i)=>v+T[i]),b.map((v,i)=>v+T[i]),.18,8);this.g.add(f);this.waves.push(f)}const pole=K.anchor();pole.scale.set(1,2,1);pole.position.set(...T);this.g.add(pole);
    this.gT=3;this.gN=0}
  /* input ---------------------------------------------------------------- */
  tap(n){if(!this.on||this.done||this.k.paused())return;const t=this.d.type;
    if(n==='act'){
      if(t==='icefall'&&this.st==='anchor'){this.clip=true;this.st='go';this.k.sfx('clip');this.k.prompt(null)}
      else if(t==='wall'){if(this.evt?.k==='ice'&&!this.evt.hit)this.hug=1.5;else if(this.st==='anchor'){this.anc.find(a=>!a.ok).ok=true;this.st='go';this.k.sfx('clip');this.k.prompt(null)}}
      else if(t==='ridge')this.brace=1.1}
    if((n==='left'||n==='right')&&t==='wall'&&this.st==='go'&&!(this.hug>0)){
      if(this.gasp>0){this.k.say('Breathe. Let your heart come down first.',1.6);return}
      if(this.last===n){this.breath+=.09;return}this.last=n;this.tgt=(this.tgt??this.s)+.72;this.breath+=.155;this.k.sfx('kick');if(this.breath>1){this.gasp=2.4;this.k.sfx('gasp');this.slips++;this.k.hurt(6);this.k.say('Too fast! Rest on the rope and breathe.',2.4)}}}
  /* loop ----------------------------------------------------------------- */
  slip(msg){this.slips++;this.st='hang';this.hT=0;this.shake=1;this.k.sfx('fall');this.k.hurt(14);this.k.say(msg,3)}
  balance(dt,push,k=1){const L=(this.key.left?1:0)-(this.key.right?1:0);this.bv+=(push+this.b*1.9*k-L*2.6-this.bv*1.7)*dt;this.b+=this.bv*dt;return Math.abs(this.b)>1}
  update(dt,t){
    if(!this.on)return;dt=Math.min(dt,.05);const pause=this.k.paused();if(pause)dt*=.0001;this.t+=dt;const d=this.d,me=this.me,f=this.key.fwd?1:0;let fov=52,cp,ct,roll=0;
    const n=(x)=>K.n3(this.t*x,3.3,1.7)*2-1;
    if(d.type==='icefall'){
      const c=this.cr.find(c=>this.s>=c.a-.7&&this.s<=c.b+.7),nx=this.cr.find(c=>this.s<c.a-.7);
      if(this.st==='hang'){this.hT+=dt;me.pose('hang',this.t*3);me.root.position.set(.5,this.gy(this.fall)-Math.min(2.1,this.hT*9)+Math.sin(this.hT*4)*.05,-this.fall);if(this.hT>2.6){const q=this.cr.find(c=>this.fall<=c.b+.8);this.s=q.a-1.5;this.b=this.bv=0;this.clip=false;this.st='go'}}
      else{
        let v=0;if(c){v=f*1.05;const dr=n(.55)*1.15*(d.easy||1)*(.35+.9*f);if(this.balance(dt,dr,d.easy||1)){this.fall=cl(this.s,c.a+1,c.b-1);this.slip('The rope holds you. Climb back up and try again, slower.')}}
        else{this.b*=1-Math.min(1,dt*5);this.bv=0;v=f*2.5;if(nx&&this.s+v*dt>nx.a-.72&&!this.clip){v=0;if(this.st!=='anchor'){this.st='anchor';this.k.prompt('act','Clip in')}}else if(this.st==='anchor'&&!f)this.st='anchor';if(!nx||this.s<nx.a-3)this.clip=this.clip&&!!c}
        if(this.evt?.k!=='fall'&&this.evS&&this.s>this.evS-4&&!this.evD){this.evD=1;this.evt={k:'fall',t:0};this.k.sfx('crack');this.k.say('Serac! Keep moving! Don\'t stop!',3);this.shake=.6}
        if(this.st!=='anchor')this.s+=v*dt;this.s=Math.max(0,this.s);this.ph+=v*dt*(c?4.2:2.9);const y=this.gy(this.s);me.root.position.set(c?this.b*.1:0,y+.2+(c?.03:0),-this.s);me.pose(c?'balance':v?'walk':'stand',c?this.ph:v?this.ph:this.t*2,{b:this.b,a:v||c?1:0});
        const stp=Math.floor(this.ph/Math.PI);if(stp!==this.lastLeg&&v){this.lastLeg=stp;this.k.sfx(c?'rung':'step');if(!c)this.print(0,this.s+.15,stp%2?1:-1)}
      }
      if(this.evt?.k==='fall'){const e=this.evt;e.t+=dt;const a=Math.min(1,Math.pow(Math.max(0,e.t-1.1)/1.7,2));this.tower.rotation.z=-.10-a*1.35;this.tower.position.y-=dt*a*.6;this.shake=Math.max(this.shake,.35);if(a>=1&&!e.d){e.d=1;this.shake=1.4;this.k.sfx('boom');if(this.s<this.evS+2.4){this.k.hurt(22);this.slips++;this.k.say('That was close. The blast knocked you flat. Up, up!',3)}else this.k.say('Good. In the icefall, speed is safety.',3);this.puffT=1}if(e.t>5)this.evt=null}
      /* guide keeps one ladder ahead */
      const gs0=this.s+6.5,gc=this.cr.find(q=>gs0>q.a-1.4&&this.s<q.b+.5),want=gc?gc.b+2.6:gs0;this.gs=this.gs==null||this.s<1?Math.max(5,want):this.gs+cl(want-this.gs,-0,3.2*dt);const gm=want-this.gs>.05;this.gp=(this.gp||0)+(gm?dt*7:0);this.guide.root.position.set(.1+(gc?1.25:.0),this.gy(this.gs)+.2,-this.gs);this.guide.root.rotation.y=gm?0:Math.PI+.3;this.guide.pose(gm?'walk':'point',gm?this.gp:this.t*2);{const q=Math.floor(this.gp/Math.PI);if(gm&&q!==this.gl){this.gl=q;if(!this.cr.some(c=>this.gs>c.a-.5&&this.gs<c.b+.5))this.print(.1+(gc?1.25:0),this.gs+.15,q%2?1:-1)}}
      const y=this.gy(this.s),p=me.root.position;if(c||this.st==='hang'){cp=V(1.0,y+2.75,-this.s+3.5);ct=V(0,y-.1,-this.s-2.2);roll=this.b*.13;fov=58}else{cp=V(1.35,y+2.25,-this.s+5);ct=V(-.1,y+1.45,-this.s-5)}
      if(this.st==='hang'){cp=V(1.6,y+1.6,-this.fall+3);ct=V(.4,y-1.2,-this.fall)}
      this.k.hud({bal:c?this.b:null,alt:lp(d.from,d.to,this.s/this.len),prog:this.s/this.len});if(c&&!this.tl){this.tl=1}
      if(this.s>=this.len)this.finish(true)}
    else if(d.type==='wall'){
      this.breath=Math.max(0,this.breath-dt*(this.gasp>0?.42:.30));this.gasp=Math.max(0,(this.gasp||0)-dt);this.hug=Math.max(0,(this.hug||0)-dt);
      if(this.t<.1)this.tgt=this.s;const lim=this.anc.find(a=>!a.ok&&this.s<=a.s);if(this.tgt==null)this.tgt=this.s;if(lim&&this.tgt>lim.s-.5){this.tgt=lim.s-.5;if(this.st==='go'&&lim.s-.5-this.s<.05){this.st='anchor';this.k.prompt('act','Move your clip past the anchor')}}
      const o=this.s;this.s+=(this.tgt-this.s)*Math.min(1,dt*5);this.ph+=(this.s-o)*4.3;
      this.iceT-=dt;if(!d.easy&&this.iceT<0&&!this.evt&&this.s<this.len-6){this.evt={k:'ice',t:0};this.iceT=9+Math.random()*4;this.k.sfx('crack');this.k.say('Ice! Get flat to the wall!',2);this.k.prompt('act','Hug the wall');for(let i=0;i<9;i++){const q=K.serac(.35,.5,.35,i,4);q.userData.x=(Math.random()-.5)*3.2;q.userData.s=this.s+22+Math.random()*6;q.userData.v=12+Math.random()*4;this.g.add(q);this.chunks.push(q)}}
      if(this.evt){const e=this.evt;e.t+=dt;if(e.t>1.75&&!e.hit){e.hit=1;this.shake=.8;this.k.sfx('hit');if(this.hug>0||this.hugged)this.k.say('Well done. Keep your helmet to the ice.',2);else{this.slips++;this.k.hurt(16);this.k.say('Hit! When I shout, get flat.',2.5)}this.k.prompt(this.st==='anchor'?'act':null,'Move your clip past the anchor')}if(e.t>3)this.evt=null}
      this.hugged=this.hug>0;this.chunks=this.chunks.filter(q=>{q.userData.s-=q.userData.v*dt;q.position.copy(this.pt(q.userData.s,q.userData.x,.5+Math.abs(Math.sin(q.userData.s*1.3))*.5));q.rotation.x-=dt*9;q.rotation.z+=dt*5;if(q.userData.s<this.s-16){this.g.remove(q);return false}return true});
      const p=this.pt(this.s,0,.14);me.root.position.copy(p);me.root.rotation.x=-.42;me.pose(this.hug>0?'hug':'jumar',this.ph);const gs=this.s+7.5,gp=this.pt(gs,0,.14);this.guide.root.position.copy(gp);this.guide.root.rotation.set(-.42,0,0);this.guide.pose(this.evt?'hug':'jumar',this.ph+1.4);
      const br=Math.sin(this.t*(2+this.breath*5))*.02;cp=p.clone().add(V(3.5,.75+br,3.5));ct=p.clone().add(V(-.55,1.25,-.55));fov=54;if(this.s>this.len-6){cp.add(V(1.5,1,.5))}
      this.k.hud({breath:this.breath,alt:lp(d.from,d.to,this.s/this.len),prog:this.s/this.len,last:this.last});if(this.s>=this.len-.6)this.finish(true)}
    else{
      /* wind arrives in gusts: a warning first, then the push */
      this.gT-=dt;const L=this.len;if(this.gT<0&&this.s<L-6){if(this.gust===0){this.gd=Math.random()<.5?-1:1;this.gust=1;this.gT=1.1;this.k.sfx('gust');this.k.gust(this.gd)}else if(this.gust===1){this.gust=2;this.gT=1.7}else{this.gust=0;this.gT=(d.easy?4:2.3)+Math.random()*2;this.k.gust(0)}}
      this.brace=Math.max(0,(this.brace||0)-dt);const pw=this.gust===2?2.15*(this.brace?.45:1):this.gust===1?.25:0;this.wind.lerp(V((this.gd||1)*(this.gust===2?17:3.5),-1,2),Math.min(1,dt*3));
      const inS=this.s>this.step[0]&&this.s<this.step[1];
      if(this.st==='hang'){this.hT+=dt;const x=this.cx(this.s)+this.fd*(.6+Math.min(1.7,this.hT*7));me.root.position.set(x,this.gy(this.s)-Math.min(1.8,this.hT*8),-this.s);me.root.rotation.z=-this.fd*.5;me.pose('hang',this.t*3);if(this.hT>2.4){this.st='go';this.b=this.bv=0;me.root.rotation.z=0;this.s=Math.max(0,this.s-2);this.gust=0;this.gT=3;this.k.gust(0)}}
      else{const v=f*(this.brace?0:inS?.72:1.35)*(this.s>=L?0:1);if(this.s<L&&this.balance(dt,-pw*(this.gd||0)+n(.4)*.5,.75)){this.fd=this.b>0?-1:1;this.slip('Got you. The fixed line held. Lean into the wind next time.');this.k.gust(0)}
        this.s=Math.min(L,this.s+v*dt);this.ph+=v*dt*(inS?6:3.6);const x=this.cx(this.s)-this.b*.16;me.root.position.set(x,this.gy(this.s)+.18,-this.s);me.root.rotation.y=-Math.atan(Math.cos(this.s*.085)*.13);const top=this.s>=L;me.pose(top?'cheer':inS&&v?'jumar':v?'walk':'balance',top?this.t*3:v?this.ph:.6,{b:this.b,a:v?1:.12});me.root.rotation.z=this.b*.28*(top?0:1);const stp=Math.floor(this.ph/Math.PI);if(stp!==this.lastLeg&&v){this.lastLeg=stp;this.k.sfx(inS?'rock':'step');if(!inS)this.print(this.cx(this.s),this.s+.15,stp%2?1:-1)}}
      const gs=Math.min(L+.4,this.s+5.5);this.guide.root.position.set(this.cx(gs)+(gs>L-1?1.05:0),this.gy(gs)+.18-(gs>L-1?.45:0),-gs);this.guide.pose(this.s>=L?'cheer':f?'walk':'stand',this.s>=L?this.t*3+1:f?this.ph+1:this.t*2);if(this.s>=L)this.guide.root.rotation.y=2.6;else this.guide.root.rotation.y=0;
      const pr=this.s/L;if(d.dawn){if(pr>.12&&!this.sk){this.sk=1;this.w.setSky('blue',16)}if(pr>.55&&this.sk===1){this.sk=2;this.w.setSky('dawn',16)}}
      const y=this.gy(this.s),x=this.cx(this.s);if(this.s>=L){this.tT=(this.tT||0)+dt;const a=2.4+this.tT*.16;cp=V(x+Math.sin(a)*6.2,y+2.0+this.tT*.05,-this.s-Math.cos(a)*-6.2);ct=V(x,y+1.15,-this.s);fov=50;if(this.tT>1&&!this.sum){this.sum=1;this.k.sfx('summit');this.k.gust(0)}if(this.tT>7.5)this.finish(true)}
      else{cp=V(x+1.9,y+2.45,-this.s+5.2);ct=V(x-.35,y+1.05,-this.s-4);roll=this.b*.10;fov=56;if(this.gust===2)this.shake=Math.max(this.shake,.16)}
      this.k.hud({bal:this.s>=L?null:this.b,alt:lp(d.from,d.to,pr),prog:pr})}
    const tk=d.talk?.[this.talkI];if(tk&&this.s/this.len>tk[0]&&this.st==='go'&&!this.evt&&this.gust!==2){this.talkI++;this.k.say(tk[1],5)}
    /* camera, handheld */
    this.shake=Math.max(0,this.shake-dt*1.1);const h=.018+this.shake*.10,T=this.t;cp.x+=(K.n3(T*1.3,1,1)-.5)*h*2+(K.n3(T*15,1,1)-.5)*this.shake*.22;cp.y+=(K.n3(T*1.1,2,1)-.5)*h*2+(K.n3(T*17,2,1)-.5)*this.shake*.22;
    const q=this.snapCam?1:1-Math.exp(-dt*4.2);if(!this.cq){this.cq=cp.clone();this.tq=ct.clone();this.rq=0;this.fq=fov}this.cq.lerp(cp,q);this.tq.lerp(ct,this.snapCam?1:1-Math.exp(-dt*6));this.rq+=(roll-this.rq)*q;this.fq+=(fov-this.fq)*q;this.snapCam=false;
    const a=this.cam.aspect;this.cam.position.copy(this.cq);this.cam.lookAt(this.tq);this.cam.rotateZ(this.rq);this.cam.fov=a<.8?Math.min(82,this.fq*1.32):this.fq;this.cam.updateProjectionMatrix();
    this.light();this.waves.forEach(w=>w.userData.wave(t,this.gust===2?1.6:1));
    this.sm.uniforms.o.value.addScaledVector(this.wind,dt);this.sm.uniforms.c.value.copy(this.cam.position);this.sm.uniforms.px.value=innerHeight/420*Math.min(2,devicePixelRatio);this.sm.uniforms.a.value=.5+(this.gust===2?.4:0)}
  light(){ /* share the real sky, turned to face our route */
    const w=this.w,n=w.now,rot=new THREE.Euler(0,this.az*Math.PI/180,0),p=this.me.root.position;this.sun.position.copy(w.u.uSunDir.value).applyEuler(rot).multiplyScalar(60).add(p);this.sun.target.position.copy(p);this.sun.color.setRGB(...n.sun);this.sun.intensity=n.si*(this.d.type==='wall'?.50:.70);
    this.hemi.color.setRGB(...n.amb);this.hemi.groundColor.setRGB(...n.amb).multiplyScalar(.55);this.hemi.intensity=n.ai*(.42+.75*Math.min(1,n.si/5));this.scene.traverse(o=>{if(o.material&&o.material.envMapIntensity!==undefined&&o.material!==K.mats().lens)o.material.envMapIntensity=.05+.20*n.ai*(1-n.star)*Math.min(1,n.si/4.5)});
    this.scene.fog.color.setRGB(...n.haze).multiplyScalar(.95);this.scene.fog.density=.0042+.002*n.hs+(this.gust===2?.008:0);const L=n.star>.08?1:0;this.lamp.intensity=L*15*Math.min(1,n.star*2+.25);if(L){this.lamp.position.copy(p).add(V(0,1.85,-.25));this.lamp.target.position.copy(p).add(this.d.type==='wall'?V(0,3.4,-3):V(0,.1,-6))}
    this.sm.uniforms.col.value.setRGB(...n.sun).multiplyScalar(.35*Math.min(1,n.si/3)).add(new THREE.Color().setRGB(...n.amb).multiplyScalar(.75*n.ai))}
  /* place the world camera to match: metres here, kilometres there */
  bg(cam){const r=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),-this.az*Math.PI/180);cam.position.copy(this.cam.position).applyQuaternion(r).multiplyScalar(.001).add(this.anchor);cam.quaternion.copy(this.cam.quaternion).premultiply(r);cam.fov=this.cam.fov;cam.clearViewOffset();cam.updateProjectionMatrix();cam.updateMatrixWorld()}
}
