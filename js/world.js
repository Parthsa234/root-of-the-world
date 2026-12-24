/* The real Everest region: terrain from Copernicus elevation data, colour from Sentinel-2.
   World units are kilometres. x = east, z = south, y = altitude. Vertical scale is true. */
import * as THREE from 'three';
export const KX=98.34,KY=110.85,LON0=86.925,LAT0=27.9881;
const OUT=[86.62,27.66,87.16,28.16],IN=[86.80,27.925,86.99,28.045];
export const toX=lon=>(lon-LON0)*KX,toZ=lat=>-(lat-LAT0)*KY;
export const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<760;
const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp;

/* ---------- loading with real byte progress ---------- */
const SIZES={'outer.webp':2419272,'outer_n.webp':849010,'outer_h.png':1725360,'inner.webp':693172,'inner_n.webp':481972,'inner_h.png':1279942,'paths.json':32015};
export async function loadAll(onp){
  let got=0;const total=Object.values(SIZES).reduce((a,b)=>a+b);
  const one=async n=>{
    const r=await fetch('assets/'+n);if(!r.ok)throw Error(n+' '+r.status);
    const rd=r.body.getReader(),c=[];for(;;){const{done,value}=await rd.read();if(done)break;c.push(value);got+=value.length;onp(Math.min(1,got/total),got,total)}
    return new Blob(c,{type:n.endsWith('png')?'image/png':n.endsWith('webp')?'image/webp':'application/json'});
  };
  const b=Object.fromEntries(await Promise.all(Object.keys(SIZES).map(async n=>[n,await one(n)])));
  const img=async(n,opt)=>createImageBitmap(b[n],opt);
  const tex=async(n,srgb)=>{const t=new THREE.Texture(await img(n,{imageOrientation:'flipY',colorSpaceConversion:'none'}));t.flipY=false;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;return t};
  const hgt=async(n,box)=>{const im=await img(n,{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=document.createElement('canvas');c.width=im.width;c.height=im.height;
    const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const p=g.getImageData(0,0,c.width,c.height).data,a=new Float32Array(c.width*c.height);
    for(let i=0;i<a.length;i++)a[i]=((p[i*4]*256+p[i*4+1])/8+1500)/1000;
    return{a,w:c.width,h:c.height,x0:toX(box[0]),x1:toX(box[2]),z0:toZ(box[3]),z1:toZ(box[1])}};
  return{outT:await tex('outer.webp',1),outN:await tex('outer_n.webp'),inT:await tex('inner.webp',1),inN:await tex('inner_n.webp'),outH:await hgt('outer_h.png',OUT),inH:await hgt('inner_h.png',IN),paths:JSON.parse(await b['paths.json'].text())};
}

/* ---------- tileable noise, shared by terrain, snow, ice and cloud ---------- */
export function noiseTex(N=512){
  const oct=(cells,seed)=>{const g=new Float32Array(cells*cells);let s=seed*9301+49297;for(let i=0;i<g.length;i++){s=(s*16807)%2147483647;g[i]=s/2147483647}
    return(u,v)=>{const x=u*cells,y=v*cells,i=Math.floor(x),j=Math.floor(y),f=x-i,h=y-j,a=f*f*(3-2*f),b=h*h*(3-2*h),q=(m,n)=>g[((n%cells+cells)%cells)*cells+(m%cells+cells)%cells];
      return lerp(lerp(q(i,j),q(i+1,j),a),lerp(q(i,j+1),q(i+1,j+1),a),b)}};
  const A=[4,8,16,32,64,128].map((c,i)=>oct(c,i+3)),B=[6,12,24,48,96].map((c,i)=>oct(c,i+31)),d=new Uint8Array(N*N*4);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N;let f=0,r=0,a=.5;for(const o of A){f+=o(u,v)*a;a*=.5}a=.5;for(const o of B){r+=(1-Math.abs(o(u,v)*2-1))*a;a*=.5}
    const k=(y*N+x)*4;d[k]=f*259;d[k+1]=r*259;d[k+2]=A[5](u,v)*255;d[k+3]=255}
  const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}

/* ---------- light through the day ---------- */
export const SKY={
  morning:{az:152,el:21,sun:[1,.80,.58],si:5.6,top:[.020,.105,.36],hor:[.30,.50,.80],haze:[.30,.46,.76],hs:.26,amb:[.34,.50,.96],ai:.58,star:0,ex:1.04},
  dawn:{az:98,el:11,sun:[1,.66,.40],si:5.6,top:[.07,.17,.42],hor:[.88,.62,.50],haze:[.42,.45,.62],hs:.42,amb:[.38,.50,.86],ai:.72,star:.0,ex:1.0},
  day:{az:140,el:38,sun:[1,.95,.86],si:5.4,top:[.03,.13,.42],hor:[.46,.67,.90],haze:[.42,.60,.86],hs:.30,amb:[.40,.58,1],ai:.62,star:0,ex:.95},
  gold:{az:262,el:10,sun:[1,.55,.27],si:6,top:[.06,.12,.34],hor:[.86,.50,.33],haze:[.42,.36,.50],hs:.42,amb:[.36,.44,.84],ai:.66,star:0,ex:1.0},
  night:{az:215,el:42,sun:[.52,.66,1],si:.62,top:[.006,.012,.035],hor:[.03,.055,.11],haze:[.03,.05,.10],hs:.7,amb:[.16,.24,.5],ai:.55,star:1,ex:1.25},
  blue:{az:92,el:3.5,sun:[1,.45,.30],si:1.7,top:[.02,.055,.17],hor:[.62,.34,.32],haze:[.17,.20,.34],hs:.85,amb:[.22,.32,.66],ai:.8,star:.45,ex:1.12},
};
const mixSky=(a,b,t)=>{const o={};for(const k in a)o[k]=Array.isArray(a[k])?a[k].map((v,i)=>lerp(v,b[k][i],t)):lerp(a[k],b[k],t);return o};

export class World{
  constructor(d){
    this.d=d;this.paths=d.paths;this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(42,1,.02,260);
    this.noise=noiseTex();
    this.u={uNoise:{value:this.noise},uSunDir:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Color()},uHaze:{value:new THREE.Color()},uHazeAmt:{value:.03},uFocus:{value:new THREE.Vector3()},uFocusAmt:{value:0},uFocusR:{value:2.2},uT:{value:0},uDim:{value:1},uEdge:{value:.80}};
    this.peaks=Object.fromEntries(Object.entries(d.paths.peaks).map(([k,[lo,la,h]])=>[k,new THREE.Vector3(toX(lo),h/1000,toZ(la))]));
    this.terrain();this.sky();this.clouds();this.plume();
    this.sun=new THREE.DirectionalLight(0xffffff,3);this.sun.castShadow=true;const s=this.sun.shadow;s.mapSize.set(mobile?2048:4096,mobile?2048:4096);
    Object.assign(s.camera,{left:-24,right:24,top:22,bottom:-22,near:1,far:160});s.bias=-.0009;s.normalBias=.03;s.autoUpdate=false;s.needsUpdate=true;
    this.hemi=new THREE.HemisphereLight(0xffffff,0x443a36,1);this.scene.add(this.sun,this.sun.target,this.hemi);
    this.now={...SKY.dawn};this.goal=SKY.dawn;this.from=null;this.applySky(this.now,true);
    this.pathObjs={};this.shot={c:new THREE.Vector3(0,7,0),r:26,az:200,el:16,fov:40};this.cur={c:this.shot.c.clone(),r:34,az:170,el:22,fov:40};this.spin=0;this.drag={az:0,el:0,r:1};this.look=0;
  }
  h(x,z){ /* altitude in km at a point */
    const s=g=>{if(x<g.x0||x>g.x1||z<g.z0||z>g.z1)return null;const u=(x-g.x0)/(g.x1-g.x0)*(g.w-1),v=(z-g.z0)/(g.z1-g.z0)*(g.h-1),i=Math.min(g.w-2,u|0),j=Math.min(g.h-2,v|0),a=u-i,b=v-j,k=j*g.w+i;
      return lerp(lerp(g.a[k],g.a[k+1],a),lerp(g.a[k+g.w],g.a[k+g.w+1],a),b)};
    return s(this.d.inH)??s(this.d.outH)??4;
  }
  mat(map,n,off){
    const m=new THREE.MeshStandardMaterial({map,normalMap:n,normalMapType:THREE.ObjectSpaceNormalMap,roughness:.93,metalness:0});if(off){m.polygonOffset=true;m.polygonOffsetFactor=2;m.polygonOffsetUnits=4}
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,this.u);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;uniform sampler2D uNoise;uniform vec3 uSunDir,uSunC,uHaze,uFocus;uniform float uHazeAmt,uFocusAmt,uFocusR,uT,uDim,uEdge;
vec3 tri(vec3 p,vec3 w){return texture2D(uNoise,p.xz).rgb*w.y+texture2D(uNoise,p.zy).rgb*w.x+texture2D(uNoise,p.xy).rgb*w.z;}
float snowK;vec3 dA,dB;float nearK;`)
      .replace('#include <map_fragment>',`#include <map_fragment>
{ vec3 on=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;vec3 w=pow(abs(on),vec3(3.));w/=(w.x+w.y+w.z);
  float D=length(vW-cameraPosition);nearK=1.-smoothstep(2.,16.,D);
  dA=tri(vW*vec3(1.6,3.4,1.6),w);dB=tri(vW*vec3(7.,13.,7.),w);vec3 dC=tri(vW*31.,w);
  float lum=dot(diffuseColor.rgb,vec3(.33));snowK=smoothstep(.26,.50,lum);
  float d=(dA.g-.5)*.8+(dB.g-.5)*.9*nearK+(dC.g-.5)*.7*(1.-smoothstep(1.,6.,D));
  float strata=sin(vW.y*24.+dA.r*16.+dB.g*5.)*.5+.5;
  vec3 rock=diffuseColor.rgb*.62*(1.+d*1.7)*mix(1.,.86+.28*strata,(1.-w.y)*.5);
  vec3 snow=pow(diffuseColor.rgb,vec3(.72))*vec3(.97,.985,1.)*(1.+d*.2);
  diffuseColor.rgb=mix(rock,snow,snowK);
  /* steep faces shed their snow, so let rock show through where it is steepest */
  float bare=smoothstep(.62,.30,on.y+(dB.g-.5)*.45*nearK+(dA.g-.5)*.35)*.62;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.088,.085)*(1.+d*1.9)*(.8+.4*strata),bare*snowK);snowK*=1.-bare;
}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{ vec3 q=vec3(dA.r-.5,0.,dA.g-.55)*.8+vec3(dB.r-.5,0.,dB.g-.55)*1.3*nearK;normal=normalize(normal+(viewMatrix*vec4(q*mix(1.,.45,snowK),0.)).xyz); }`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=mix(.95,.62,snowK);`)
      .replace('#include <opaque_fragment>',`#include <opaque_fragment>
{ vec3 c=gl_FragColor.rgb;vec3 V=vW-cameraPosition;float D=length(V);V/=D;
  if(uFocusAmt>.001){float fd=length(vW.xz-uFocus.xz);float inn=1.-smoothstep(uFocusR*.75,uFocusR*1.55,fd);
    float g=dot(c,vec3(.3,.5,.2));vec3 off=mix(vec3(g),c,.35)*vec3(.30,.36,.50);
    c=mix(c,mix(off,c*1.32,inn),uFocusAmt);
    float ring=smoothstep(.035,0.,abs(fract(vW.y*5.-uT*.35)-.5)*.2)*inn*1.;
    c+=vec3(1.,.72,.38)*ring*.13*uFocusAmt;}
  float low=exp(-max(0.,vW.y-4.2)*.62);float f=1.-exp(-D*uHazeAmt*(.22+1.25*low));
  float e=max(abs(vW.x-(toCx))/26.5,abs(vW.z-(toCz))/27.7);f=max(f,smoothstep(uEdge,.985,e));
  vec3 hz=mix(uHaze,uSunC*.9,pow(max(dot(V,uSunDir),0.),7.)*.55);
  gl_FragColor.rgb=mix(c*uDim,hz*uDim,clamp(f,0.,1.)); }`)
      .replaceAll('toCx',((toX(OUT[0])+toX(OUT[2]))/2).toFixed(3)).replaceAll('toCz',((toZ(OUT[1])+toZ(OUT[3]))/2).toFixed(3));
    };return m;
  }
  grid(g,i0,i1,j0,j1,st,holes,skirt){
    const xs=[],zs=[];for(let i=i0;i<i1;i+=st)xs.push(i);xs.push(i1);for(let j=j0;j<j1;j+=st)zs.push(j);zs.push(j1);
    const W=xs.length,H=zs.length,P=new Float32Array(W*H*3),U=new Float32Array(W*H*2),N=new Float32Array(W*H*3);let k=0;
    const X=i=>g.x0+(g.x1-g.x0)*i/(g.w-1),Z=j=>g.z0+(g.z1-g.z0)*j/(g.h-1);
    for(let b=0;b<H;b++)for(let a=0;a<W;a++){const i=xs[a],j=zs[b];const edge=skirt&&(a==0||b==0||a==W-1||b==H-1);P[k*3]=X(i);P[k*3+1]=g.a[j*g.w+i]-(edge?.12:0);P[k*3+2]=Z(j);U[k*2]=i/(g.w-1);U[k*2+1]=1-j/(g.h-1);N[k*3+1]=1;k++}
    const I=[];const idx=new Uint32Array((W-1)*(H-1)*6);let n=0;
    for(let b=0;b<H-1;b++)for(let a=0;a<W-1;a++){const x=X(xs[a]),x2=X(xs[a+1]),z=Z(zs[b]),z2=Z(zs[b+1]);
      if(holes&&holes.some(q=>x>q[0]&&x2<q[1]&&z>q[2]&&z2<q[3]))continue;
      const p=b*W+a;idx[n++]=p;idx[n++]=p+W;idx[n++]=p+1;idx[n++]=p+1;idx[n++]=p+W;idx[n++]=p+W+1}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('uv',new THREE.BufferAttribute(U,2));G.setAttribute('normal',new THREE.BufferAttribute(N,3));G.setIndex(new THREE.BufferAttribute(idx.slice(0,n),1));G.computeVertexNormals();return G;
  }
  terrain(){
    const o=this.d.outH,n=this.d.inH,add=(g,m)=>{const e=new THREE.Mesh(g,m);e.castShadow=e.receiveShadow=true;this.scene.add(e);return e};
    const mo=this.mat(this.d.outT,this.d.outN,1),mp=this.mat(this.d.outT,this.d.outN,0),mi=this.mat(this.d.inT,this.d.inN,0);
    const iv=(x0,x1,z0,z1)=>[Math.round((x0-o.x0)/(o.x1-o.x0)*(o.w-1)),Math.round((x1-o.x0)/(o.x1-o.x0)*(o.w-1)),Math.round((z0-o.z0)/(o.z1-o.z0)*(o.h-1)),Math.round((z1-o.z0)/(o.z1-o.z0)*(o.h-1))];
    const A=this.peaks.AmaDablam,M=this.peaks.Makalu,bx=(p,r)=>[p.x-r,p.x+r,p.z-r,p.z+r],holes=[[n.x0+.25,n.x1-.25,n.z0+.25,n.z1-.25],...(mobile?[]:[bx(A,5.4),bx(M,6)])];
    add(this.grid(o,0,o.w-1,0,o.h-1,mobile?4:2,holes),mo);
    if(!mobile){add(this.grid(o,...iv(...bx(A,5.7)),1,null,1),mp);add(this.grid(o,...iv(...bx(M,6.3)),1,null,1),mp)}
    add(this.grid(n,0,n.w-1,0,n.h-1,mobile?3:1,null,1),mi);
  }
  sky(){
    this.su={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunC:{value:new THREE.Color()},dir:this.u.uSunDir,star:{value:0},t:this.u.uT,uNoise:{value:this.noise},dim:this.u.uDim,haze:this.u.uHaze};
    const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:this.su,vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader:`varying vec3 d;uniform vec3 top,hor,sunC,dir,haze;uniform float star,t,dim;uniform sampler2D uNoise;
float hs(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);float s=max(dot(v,dir),0.);
 vec3 c=mix(hor,top,1.-pow(1.-min(1.,y*1.35),4.6));c=mix(c,haze,smoothstep(.06,-.10,v.y));
 c+=sunC*(pow(s,6.)*.16+pow(s,60.)*.34+pow(s,3600.)*9.)*smoothstep(-.12,.03,v.y);
 vec2 q=v.xz/(v.y+.22);float ci=texture2D(uNoise,q*vec2(.16,.45)+t*.0006).r*texture2D(uNoise,q*vec2(.5,1.3)-t*.0009).g;
 c=mix(c,mix(hor,vec3(1.),.35)*(.55+.45*dot(sunC,vec3(.33)))*(1.-star),smoothstep(.27,.52,ci)*.42*smoothstep(.02,.25,v.y));
 if(star>0.&&v.y>0.){for(int i=0;i<2;i++){float k=i==0?150.:260.;vec3 g=floor(v*k);float r=hs(g);if(r>.9965){vec3 f=fract(v*k)-.5;float tw=.7+.3*sin(t*2.+r*900.);c+=vec3(.9,.95,1.)*smoothstep(.38,.0,length(f))*tw*star*(i==0?1.1:.5)*smoothstep(0.,.25,v.y);}}
  float mw=exp(-pow(dot(v,normalize(vec3(.55,.35,.75)))*3.4,2.));c+=vec3(.10,.11,.16)*mw*star*texture2D(uNoise,v.xz*1.2).g*1.1;}
 gl_FragColor=vec4(c*dim,1.);}`});
    const e=new THREE.Mesh(new THREE.SphereGeometry(100,48,32),m);e.frustumCulled=false;e.renderOrder=-10;this.scene.add(e);
  }
  puff(){ /* soft billboards; each instance: position, size, seed */
    return new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uNoise:{value:this.noise},t:this.u.uT,sunC:this.u.uSunC,amb:{value:new THREE.Color()},dir:this.u.uSunDir,dim:this.u.uDim,op:{value:1}},
      vertexShader:`attribute vec4 a;attribute vec3 b;varying vec2 q;varying float sd,al,lit;uniform vec3 dir;uniform float t;
void main(){q=uv;sd=a.w;al=b.z;vec3 c=a.xyz;c.x+=sin(t*.02+a.w*40.)*.35*b.y;vec4 m=viewMatrix*vec4(c,1.);m.xy+=position.xy*vec2(b.x,b.x*.52);vec3 vd=normalize(c-cameraPosition);lit=.55+.45*pow(max(dot(vd,dir),0.),3.);al*=smoothstep(b.x*.35,b.x*1.3,-m.z);gl_Position=projectionMatrix*m;}`,
      fragmentShader:`varying vec2 q;varying float sd,al,lit;uniform sampler2D uNoise;uniform float t,dim,op;uniform vec3 sunC,amb;
void main(){vec2 p=q-.5;float r=length(p*vec2(1.,1.15))*2.;float n=texture2D(uNoise,q*.42+sd*7.+vec2(t*.0011,0.)).r*.65+texture2D(uNoise,q*1.1+sd*3.-vec2(t*.002,0.)).r*.35;
 float a=smoothstep(1.,.15,r+(.5-n)*1.5)*al*op;float top=smoothstep(-.35,.45,p.y+(n-.5)*.9);
 vec3 c=amb*(.72+.25*top)+sunC*(.16+.52*top)*lit;gl_FragColor=vec4(c*dim,a);}`});
  }
  inst(list,mat){const g=new THREE.InstancedBufferGeometry(),p=new THREE.PlaneGeometry(1,1);g.index=p.index;g.setAttribute('position',p.attributes.position);g.setAttribute('uv',p.attributes.uv);
    g.setAttribute('a',new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(l=>l.slice(0,4))),4));g.setAttribute('b',new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(l=>l.slice(4))),3));g.instanceCount=list.length;
    const m=new THREE.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=5;this.scene.add(m);return m}
  clouds(){
    let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647,L=[];
    for(let i=0;i<(mobile?110:230);i++){ /* a sea of cloud around the rim, hiding the edge of the data */
      const a=R()*Math.PI*2,r=25+R()*16,x=Math.cos(a)*r-3.4,z=Math.sin(a)*r+8.6;L.push([x,4.5+R()*1.1+(r-25)*.03,z,R(),7+R()*9,1,.9])}
    for(let i=0;i<(mobile?40:90);i++){ /* cloud lying in the deep valleys */
      const x=-28+R()*50,z=-17+R()*52,h=this.h(x,z);if(h<4.5&&Math.hypot(x,z)>9)L.push([x,h+.42+R()*.4,z,R(),2.4+R()*3.4,1.2,.42])}
    this.cm=this.puff();const n=mobile?110:230;this.inst(L.slice(0,n),this.cm).renderOrder=2;this.inst(L.slice(n),this.cm)}
  plume(){const p=this.peaks.Everest,L=[];let s=3;const R=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<26;i++){const t=i/25;L.push([p.x+.05+t*2.3,p.y-.03+t*.16+(R()-.5)*.1*t,p.z-.05+t*.55+(R()-.5)*.16*t,R(),.25+t*1.15,.35,.44*(1-t)**1.1])}
    this.pm=this.puff();this.plumeMesh=this.inst(L,this.pm)}
  setSky(name,sec=2.5,az){let g=SKY[name];const id=name+(az??'');if(this.goalName===id)return;this.goalName=id;if(az!=null)g={...g,az};this.from={...this.now};this.goal=g;this.skyT=0;this.skyD=sec;if(!sec){this.now={...g};this.from=null;this.applySky(g,true)}}
  applySky(s,shadow){
    const a=s.az*Math.PI/180,e=s.el*Math.PI/180;this.u.uSunDir.value.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e));
    this.sun.color.setRGB(...s.sun);this.sun.intensity=s.si;this.u.uSunC.value.setRGB(...s.sun).multiplyScalar(Math.min(1.25,s.si/4));this.u.uHaze.value.setRGB(...s.haze);this.u.uHazeAmt.value=.036*s.hs;
    this.su.top.value.setRGB(...s.top);this.su.hor.value.setRGB(...s.hor);this.su.sunC.value.copy(this.u.uSunC.value);this.su.star.value=s.star;this.hemi.color.setRGB(...s.amb);this.hemi.intensity=s.ai*1.25;this.hemi.groundColor.setRGB(.34*s.ai,.29*s.ai,.28*s.ai);
    for(const m of[this.cm,this.pm])m.uniforms.amb.value.setRGB(...s.amb).lerp(new THREE.Color().setRGB(...s.haze),.6).multiplyScalar(Math.min(1,s.ai*1.05));
    this.exposure=s.ex;if(shadow){this.sun.position.copy(this.u.uSunDir.value).multiplyScalar(80).add(this.sun.target.position);this.sun.shadow.needsUpdate=true}
  }
  shadowAt(x,z,r=24){this.sun.target.position.set(x,5,z);this.sun.target.updateMatrixWorld();Object.assign(this.sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r});this.sun.shadow.camera.updateProjectionMatrix();this.applySky(this.now,true)}
  focus(p,r){this.fGoal=p?1:0;if(p){this.u.uFocus.value.copy(p);this.u.uFocusR.value=r||2.2}}
  /* a mountain's name as giant letters standing in the sky behind it, so the real ridge cuts them off */
  word(text,p,o={}){this.wp=p;this.wo={h:1.12,dip:.30,w:.84,nx:0,...o};if(!this.wm){this.wm=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xff3a1c}));this.wm.renderOrder=3;this.wm.frustumCulled=false;this.wm.material.opacity=0;this.scene.add(this.wm)}
    this.wg=text?1:0;if(!text||text===this.wt)return;this.wn=text}
  drawWord(){const t=this.wt=this.wn;this.wn=null;const c=document.createElement('canvas'),g=c.getContext('2d'),F='400 600px "League Gothic", Impact, "Arial Narrow", sans-serif';g.font=F;const m=g.measureText(t),w=Math.ceil(m.width)+20,a=Math.ceil(m.actualBoundingBoxAscent)+6;c.width=w;c.height=a+8;g.font=F;g.fillStyle='#fff';g.fillText(t,10,a);const x=new THREE.CanvasTexture(c);x.anisotropy=8;x.colorSpace=THREE.SRGBColorSpace;this.wm.material.map?.dispose();this.wm.material.map=x;this.wm.material.needsUpdate=true;this.wa=w/c.height}
  placeWord(dt){const m=this.wm;if(!m)return;const M=m.material,goal=this.wn?0:this.wg;M.opacity+=(goal-M.opacity)*Math.min(1,dt*(goal?3:7));if(this.wn&&M.opacity<.04)this.drawWord();m.visible=M.opacity>.01;if(!m.visible||!this.wp)return;
    const c=this.cam;c.updateMatrixWorld();c.updateProjectionMatrix();const o=this.wo,asp=c.aspect,q=this.wp.clone().project(c),D=this.wp.distanceTo(c.position)+(o.back??1.9),H=o.h*(asp<.8?.62:1),y=Math.min(q.y+H*(.5-o.dip),.90-H/2),r=new THREE.Vector3(o.nx,y,.5).unproject(c).sub(c.position).normalize(),f=new THREE.Vector3(0,0,-1).applyQuaternion(c.quaternion);
    m.position.copy(c.position).addScaledVector(r,D/r.dot(f));m.quaternion.copy(c.quaternion);const vh=2*D*Math.tan(c.fov*Math.PI/360),h=vh*H/2,w=clamp(vh*asp*o.w,h*this.wa*.62,h*this.wa*1.45);m.scale.set(w,h,1)}
  /* the clearest side to look at a point from, preferring `want` degrees */
  bestAz(p,r,el,want=236){let b=want,bs=-9;const e=el*Math.PI/180;for(let k=0;k<24;k++){const a=k*15*Math.PI/180;let m=9;for(let i=1;i<=22;i++){const t=i/22*r,x=p.x+Math.sin(a)*Math.cos(e)*t,z=p.z-Math.cos(a)*Math.cos(e)*t,c=p.y+.06+Math.sin(e)*t-this.h(x,z);m=Math.min(m,c/(.12+t*.25))}const d=Math.abs(((k*15-want+540)%360)-180)/180,s=Math.min(m,.9)-d*.55;if(s>bs){bs=s;b=k*15}}return b}
  /* a glowing line laid on the ground */
  line(id,pts,color=0xffd27a,w=.03){
    if(this.pathObjs[id])return this.pathObjs[id];
    const v=pts.map(([lo,la])=>{const x=toX(lo),z=toZ(la);return new THREE.Vector3(x,this.h(x,z)+.035,z)}),c=new THREE.CatmullRomCurve3(v,false,'centripetal'),n=Math.min(900,pts.length*4);
    c.arcLengthDivisions=600;const g=new THREE.TubeGeometry(c,n,w,5,false),m=new THREE.ShaderMaterial({transparent:true,uniforms:{p:{value:0},col:{value:new THREE.Color(color)},t:this.u.uT,o:{value:1}},vertexShader:'varying float s;void main(){s=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z-=.0006*gl_Position.w;}',fragmentShader:'varying float s;uniform float p,t,o;uniform vec3 col;void main(){float a=s<p?1.:.22;float h=smoothstep(.03,0.,abs(s-p));gl_FragColor=vec4(col*(s<p?1.35:.6)+h*1.0,a*o);}'});
    const e=new THREE.Mesh(g,m);e.visible=false;e.renderOrder=4;this.scene.add(e);
    /* parameter of each source vertex along the arc, so camps sit at the right place */
    const L=c.getLengths(600),tot=L[600],at=i=>{const f=i/(pts.length-1)*600,k=Math.floor(f);return lerp(L[k],L[Math.min(600,k+1)],f-k)/tot};
    return this.pathObjs[id]={mesh:e,curve:c,at,mat:m,km:tot};
  }
  showLine(id,p){for(const k in this.pathObjs)this.pathObjs[k].mesh.visible=k===id;if(id&&p!=null)this.pathObjs[id].mat.uniforms.p.value=p}
  /* cinematic camera: orbit around a centre, all parameters eased */
  go(s,sec=3.2){this.a0={...this.cur,c:this.cur.c.clone()};this.shot={...this.shot,...s,c:s.c?s.c.clone():this.shot.c.clone()};let d=this.shot.az-this.a0.az;d=((d+540)%360+360)%360-180;this.shot.az=this.a0.az+d;this.gt=0;this.gd=sec;this.drag={az:0,el:0,r:1};this.base=0}
  update(dt,t){
    this.u.uT.value=t;this.u.uFocusAmt.value+=((this.fGoal||0)-this.u.uFocusAmt.value)*Math.min(1,dt*4);
    if(this.from){this.skyT+=dt;const k=Math.min(1,this.skyT/this.skyD),e=k*k*(3-2*k);this.now=mixSky(this.from,this.goal,e);const sh=Math.floor(k*(mobile?6:24))!==this.lk;this.lk=Math.floor(k*(mobile?6:24));this.applySky(this.now,sh||k===1);if(k===1)this.from=null}
    const s=this.shot,c=this.cur;
    if(this.a0){this.gt+=dt;const k=Math.min(1,this.gt/this.gd),e=k<.5?4*k*k*k:1-(-2*k+2)**3/2,a=this.a0;c.c.lerpVectors(a.c,s.c,e);const hop=Math.sin(Math.PI*e)*Math.min(4,a.c.distanceTo(s.c)*.18);c.r=Math.exp(lerp(Math.log(a.r),Math.log(s.r),e))+hop;c.az=lerp(a.az,s.az,e);c.el=lerp(a.el,s.el,e);c.fov=lerp(a.fov,s.fov,e);if(k===1)this.a0=null}
    else{const f=Math.min(1,dt*3.2);this.base=(this.base||0)+this.spin*dt;c.c.lerp(s.c,f);c.r+=(s.r*this.drag.r-c.r)*f;c.az+=(s.az+this.base+this.drag.az-c.az)*f;c.el+=(clamp(s.el+this.drag.el,-4,75)-c.el)*f;c.fov+=(s.fov-c.fov)*f}
    const a=c.az*Math.PI/180,e=c.el*Math.PI/180,p=this.cam.position;
    p.set(c.c.x+Math.sin(a)*Math.cos(e)*c.r,c.c.y+Math.sin(e)*c.r,c.c.z-Math.cos(a)*Math.cos(e)*c.r);
    const g=this.h(p.x,p.z)+.12;if(p.y<g)p.y=g;
    const asp=this.cam.aspect;this.cam.fov=asp<.8?Math.min(70,c.fov*1.38):c.fov;this.cam.lookAt(c.c);
    /* shift the subject away from the text panel */
    const sx=(this.offX||0),sy=(this.offY||0);this.ox=(this.ox||0)+(sx-(this.ox||0))*Math.min(1,dt*3);this.oy=(this.oy||0)+(sy-(this.oy||0))*Math.min(1,dt*3);
    this.cam.setViewOffset(1000*asp,1000,this.ox*1000*asp,this.oy*1000,1000*asp,1000);this.placeWord(dt);
  }
}
