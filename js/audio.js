/* The sound of the mountain, synthesised live: nothing to download, and no two steps are the same. */
let A,out,verb,on=false,W={},mode='',next={},st={v:.15,ex:0,low:0,o2:false,alt:5400};
export const isOn=()=>on;
const R=(a,b)=>a+Math.random()*(b-a),now=()=>A.currentTime;
function buf(len,f){const b=A.createBuffer(1,Math.ceil(A.sampleRate*len),A.sampleRate);f(b.getChannelData(0),A.sampleRate);return b}
function build(){
  A=new(window.AudioContext||webkitAudioContext)();out=A.createGain();out.gain.value=0;const c=A.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;out.connect(c).connect(A.destination);
  /* valley echo: sparse early slaps from the walls, then a long dark tail */
  const ir=A.createBuffer(2,A.sampleRate*4.2,A.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);let l=0;for(let i=0;i<d.length;i++){const t=i/A.sampleRate,g=Math.exp(-t*1.25)*(t<.09?0:1);l=l*.82+(Math.random()*2-1)*.18;d[i]=l*g*1.5}for(const t of[.19,.34,.52,.81,1.2]){const p=Math.floor((t+k*.013)*A.sampleRate);for(let i=0;i<900;i++)d[p+i]+=(Math.random()*2-1)*Math.exp(-i/220)*.55/(1+t*2)}}
  verb=A.createConvolver();verb.buffer=ir;const vg=A.createGain();vg.gain.value=.55;verb.connect(vg).connect(out);
  const pink=buf(9,d=>{let a=0,b=0,c=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;a=.997*a+w*.03;b=.96*b+w*.09;c=.6*c+w*.2;d[i]=(a+b+c)*.55}const n=20000;for(let i=0;i<n;i++){const k=i/n;d[i]=d[i]*k+d[d.length-n+i]*(1-k)}});
  const layer=(type,f,q,g,rate=1,pan=0)=>{const s=A.createBufferSource();s.buffer=pink;s.loop=true;s.loopEnd=9-20000/A.sampleRate;s.playbackRate.value=rate;const F=A.createBiquadFilter();F.type=type;F.frequency.value=f;F.Q.value=q;const G=A.createGain();G.gain.value=0;const P=A.createStereoPanner();P.pan.value=pan;s.connect(F).connect(G).connect(P).connect(out);s.start(0,Math.random()*8);return{F,G,P,g}};
  W={rum:layer('lowpass',150,.4,1.5,.6),body:layer('bandpass',420,.5,.95,1,-.35),body2:layer('bandpass',610,.6,.7,1.13,.4),whis:layer('bandpass',1150,14,1.1,1,.15),hiss:layer('highpass',4200,.4,.16,1.3,-.1)};
}
export function toggle(){on=!on;if(on&&!A)build();if(A){A.resume();out.gain.cancelScheduledValues(now());out.gain.setTargetAtTime(on?.85:0,now(),.25)}return on}
/* call every frame with what is happening; the ambience follows */
export function ambience(m,o={}){Object.assign(st,o);if(!on||!A)return;const t=now();if(m!==mode){mode=m;next={gust:t+1,ev:t+R(3,7),br:t+.4,hb:t+1}}
  const base={atlas:.34,trek:.16,camp:.3,climb:st.v,museum:.05,kit:.2,route:.42}[m]??.2;
  if(t>next.gust){next.gust=t+R(1.4,4.2);const g=R(.55,1.5),v=base*g,a=R(.5,1.6);W.rum.G.gain.setTargetAtTime(v*W.rum.g,t,a);W.body.G.gain.setTargetAtTime(v*W.body.g,t,a*.7);W.body2.G.gain.setTargetAtTime(v*W.body2.g*R(.6,1.2),t,a);W.body.F.frequency.setTargetAtTime(300+v*750*R(.8,1.2),t,a);W.body2.F.frequency.setTargetAtTime(430+v*1000*R(.8,1.2),t,a);W.whis.G.gain.setTargetAtTime(Math.max(0,v-.32)*W.whis.g*R(.2,1.2),t,a);W.whis.F.frequency.setTargetAtTime(R(760,1700),t,a*1.4);W.hiss.G.gain.setTargetAtTime(v*W.hiss.g,t,a*.5)}
  if(t>next.ev){ /* things far away */
    if(m==='trek'){bell(R(-.8,.8));next.ev=t+R(1.6,4)}
    else if(m==='camp'){Math.random()<.45?bowl():Math.random()<.6?flap(5):avalanche(.3);next.ev=t+R(4,9)}
    else if(m==='climb'||m==='atlas'||m==='route'){const r=Math.random();if(st.ice&&r<.62)creak();else if(r<.8)avalanche(m==='climb'?.42:.28);else if(m==='climb')shards(5,.25);next.ev=t+(st.ice?R(3,7):R(8,17))}
    else next.ev=t+5}
  if(m==='climb'){const rate=2.7-1.5*st.ex-.3*st.low;if(t>next.br){breath(st.o2,st.ex);next.br=t+rate}
    if(st.low>.45&&t>next.hb){heart(st.low);next.hb=t+1.05-.42*st.low}}}
/* --- building blocks --- */
function grain(at,len,f,q,vol,type='bandpass',pan=0,wet=0,f2){const s=A.createBufferSource();s.buffer=buf(len,(d)=>{for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2.2)});const F=A.createBiquadFilter();F.type=type;F.frequency.setValueAtTime(f,at);if(f2)F.frequency.exponentialRampToValueAtTime(f2,at+len);F.Q.value=q;const g=A.createGain();g.gain.value=vol;const p=A.createStereoPanner();p.pan.value=pan;s.connect(F).connect(g).connect(p).connect(out);if(wet){const w=A.createGain();w.gain.value=wet;p.connect(w).connect(verb)}s.start(at)}
function tone(at,f,len,vol,type='sine',f2,wet=0,pan=0){const o=A.createOscillator(),g=A.createGain(),p=A.createStereoPanner();p.pan.value=pan;o.type=type;o.frequency.setValueAtTime(f,at);if(f2)o.frequency.exponentialRampToValueAtTime(f2,at+len);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.006);g.gain.exponentialRampToValueAtTime(.0001,at+len);o.connect(g).connect(p).connect(out);if(wet){const w=A.createGain();w.gain.value=wet;p.connect(w).connect(verb)}o.start(at);o.stop(at+len+.05)}
let foot=1;
/* a boot in cold snow: the points bite, the crust breaks in dozens of small grains, the packed snow squeaks */
function snow(){const t=now();foot=-foot;const p=foot*.22;grain(t,.03,R(3800,5200),1.4,.22,'bandpass',p);for(let i=0;i<16;i++)grain(t+.012+Math.pow(Math.random(),1.3)*.2,R(.008,.03),R(900,3600),R(1,3),R(.06,.24),'bandpass',p);grain(t+.02,.16,260,.7,.42,'lowpass',p);if(Math.random()<.75){const f=R(880,1350);tone(t+.05,f,.09,.022,'sawtooth',f*R(1.08,1.3),0,p)}}
function iceKick(){const t=now();foot=-foot;const p=foot*.25;grain(t,.018,5200,2,.6,'highpass',p,.12);tone(t,R(2100,2700),.05,.12,'triangle',1500,.15,p);tone(t,105,.12,.45,'sine',52,0,p);for(let i=0;i<9;i++)tone(t+.05+Math.random()*.4,R(2600,6200),R(.02,.06),R(.008,.03),'sine',0,.2,p+R(-.2,.2));grain(t+.03,.16,1900,.8,.16,'bandpass',p)}
function scrape(){const t=now();foot=-foot;const p=foot*.22;for(let i=0;i<5;i++)grain(t+i*.022,.05,R(2600,6800),9,.26,'bandpass',p);tone(t,R(3100,3700),.13,.03,'sawtooth',R(2300,2800),.12,p);grain(t+.02,.14,420,.8,.3,'lowpass',p)}
function rung(){const t=now();foot=-foot;const p=foot*.18,b=R(.94,1.07);for(const[f,l,v]of[[412,.42,.12],[1043,.34,.10],[1877,.22,.07],[2960,.13,.05]])tone(t,f*b,l,v,'sine',f*b*.995,.28,p);grain(t,.03,4200,2,.3,'bandpass',p,.1);grain(t+.05,.09,190,.8,.3,'lowpass',p);if(Math.random()<.4)tone(t+.09,R(210,290),.3,.03,'sawtooth',R(160,200),.2)}
function clip(){const t=now();tone(t,3300,.05,.10,'square',2500,.12);grain(t,.02,6000,3,.3);tone(t+.075,4150,.12,.10,'triangle',3900,.15);tone(t+.078,2480,.16,.08,'sine',2440,.15)}
function zip(){const t=now();for(let i=0;i<11;i++)grain(t+i*.017,.011,R(2300,3300),5,.17)}
function breath(mask,ex){const t=now(),v=.10+ex*.22;if(mask){grain(t,.62-.2*ex,1500,1.1,v*.9,'bandpass',0,0,2300);tone(t+.58-.2*ex,190,.03,.05,'square');grain(t+.85-.4*ex,.9-.3*ex,620,1.2,v*1.5,'bandpass',0,0,330)}else{grain(t,.5,2100,.9,v*.55);grain(t+.7-.3*ex,.7,900,.9,v,'bandpass',0,0,520)}}
function heart(l){const t=now();for(const[d,v]of[[0,.5],[.2,.34]])tone(t+d,58,.16,v*l,'sine',38)}
/* ice under load: a groan that bends downward, then a report that runs along the valley */
function creak(){const t=now(),p=R(-.8,.8),f=R(70,150);for(let i=0;i<3;i++)tone(t+i*R(.12,.3),f*R(.9,1.3),R(.25,.7),.05,'sawtooth',f*R(.5,.8),.7,p);if(Math.random()<.5){tone(t+.6,R(1500,2600),.35,.05,'sine',R(140,260),.9,p);grain(t+.6,.03,2800,1,.12,'bandpass',p,.7)}}
function avalanche(v){const t=now(),p=R(-.9,.9);for(let i=0;i<5;i++)grain(t+i*R(.35,.6),R(1.8,3),R(140,320),.5,v*(i===1||i===2?1:.55),'lowpass',p*(1-i*.12),.5,60)}
function shards(n,v,at=0){const t=now()+at;for(let i=0;i<n;i++){const d=Math.pow(Math.random(),1.6)*1.8,f=R(1700,7200);tone(t+d,f,R(.03,.16),v*R(.05,.2),'sine',f*.98,.4,R(-.9,.9));if(i%3===0)grain(t+d,.02,f,4,v*.3,'bandpass',R(-.8,.8),.3)}}
function bell(p){const t=now(),b=R(.92,1.1);for(const[f,v]of[[640,.05],[1012,.035],[1630,.02],[2510,.008]])tone(t,f*b,.8,v,'sine',0,.35,p);if(Math.random()<.4)for(const[f,v]of[[640,.03],[1012,.02]])tone(t+.22,f*b,.5,v,'sine',0,.35,p)}
function bowl(){const t=now();for(const[f,v]of[[196,.10],[199,.07],[541,.05],[1058,.02]])tone(t,f,5,v,'sine',0,.4)}
function flap(n){const t=now();for(let i=0;i<n;i++)grain(t+i*R(.07,.13),.05,R(280,620),1.2,R(.08,.22),'bandpass',R(-.5,.5))}
const FX={step:snow,ice:iceKick,rock:scrape,rung,clip,zip,flap:()=>flap(7),kick(){iceKick();zip()},
  gasp(){const t=now();for(let i=0;i<3;i++)grain(t+i*.5,.42,1100,1.4,.6,'bandpass',0,0,520)},
  fall(){const t=now();grain(t,.5,1900,.7,.7,'bandpass',0,.2,240);tone(t+.38,120,.4,.6,'sine',45);tone(t+.4,340,.5,.10,'sawtooth',250,.2);for(let i=0;i<5;i++)tone(t+.45+i*.09,R(2100,3400),.08,.05,'triangle',0,.2);shards(12,.6,.5);breath(false,1)},
  crack(){const t=now();grain(t,.02,5200,1,1.3,'highpass',.2,1);grain(t,.09,1400,.8,1,'bandpass',.2,1);tone(t,2100,.3,.18,'sine',130,1);grain(t+.05,.7,260,.6,.9,'lowpass',.1,.8,60);shards(10,.6,.25)},
  boom(){const t=now();grain(t,.12,1700,.6,1.2,'bandpass',-.3,1);tone(t,72,2.4,.9,'sine',26,.6);for(let i=0;i<8;i++)grain(t+i*.17,R(1.2,2.4),R(220,560),.5,1.0-i*.09,'lowpass',R(-.6,.6),.6,55);shards(46,.9,.15);for(let i=0;i<14;i++)grain(t+R(.3,2.6),R(.05,.2),R(180,900),1,.4,'bandpass',R(-.8,.8),.4)},
  hit(){const t=now();grain(t,.06,2600,1,1,'bandpass',0,.2);tone(t,150,.25,.7,'sine',48);tone(t,1900,.18,.16,'triangle',1700,.2);shards(20,.8)},
  gust(){const t=now();grain(t,2.6,300,.6,1.1,'bandpass',R(-.5,.5),.1,1100);grain(t+.5,2,1900,3,.28,'bandpass',R(-.5,.5),0,900);flap(9)},
  ui(){tone(now(),720,.07,.03,'sine',860)},good(){const t=now();tone(t,523,.7,.08,'sine',0,.3);tone(t+.12,784,.9,.07,'sine',0,.3)},
  summit(){const t=now();[98,146.8,196,293.7,392,587.3].forEach((f,i)=>{tone(t+i*.34,f,7-i*.5,.11,'sine',0,.6);tone(t+i*.34,f*1.004,6,.05,'triangle',0,.5)});for(let i=0;i<4;i++)flapAt(i)}};
Object.assign(FX,{
  drill(){const t=now(),p=.1;for(let i=0;i<4;i++)grain(t+i*.035,.045,R(1500,2600),6,.34,'bandpass',p);tone(t,R(520,640),.14,.035,'sawtooth',R(430,520),.1,p);if(Math.random()<.4)tone(t+.05,R(2400,5200),.05,.02,'sine',0,.3,p)},
  toss(){const t=now();grain(t,.55,700,1.2,.55,'bandpass',-.1,.1,2600);for(let i=0;i<8;i++)grain(t+.1+i*.05,.02,R(1800,3000),4,.10)},
  valve(){const t=now();tone(t,2300,.05,.12,'square',1800,.1);grain(t+.06,.9,5200,.8,.30,'highpass',0,.05);grain(t+.1,.7,1500,1.1,.14)},
  bottle(){const t=now();for(const[f,v]of[[610,.14],[1530,.08],[2440,.05]])tone(t,f,.7,v,'sine',0,.25);for(let i=0;i<6;i++)grain(t+.25+i*.09,.05,R(1900,2600),7,.22);grain(t+.95,.8,5200,.8,.32,'highpass')},
  strain(){const t=now();for(let i=0;i<3;i++)tone(t+i*.09,R(120,190),.22,.05,'sawtooth',R(90,140),.1);grain(t,.3,500,2,.25)},
  shutter(){const t=now();grain(t,.02,4200,2,.5);grain(t+.07,.03,2600,2,.45);tone(t,1800,.03,.08,'square')},
  bowl(){bowl()},rumble(){avalanche(.7)},thud(){const t=now();grain(t,.35,240,.7,.8,'lowpass');tone(t,80,.3,.5,'sine',40)}});
const flapAt=i=>setTimeout(()=>on&&flap(8),i*900);
export function sfx(n){if(A&&on&&FX[n])FX[n]()}

/* ---------- score and narration: recorded files, streamed when first needed ---------- */
let mg,vg,cue='',cur=null,want='',vkey='',vtok=0,vsrc=null,IDX=null,lang='en';const cache={};
function bus(){if(mg)return;mg=A.createGain();mg.gain.value=.62;mg.connect(A.destination);vg=A.createGain();vg.gain.value=1.15;const w=A.createGain();w.gain.value=.05;vg.connect(A.destination);vg.connect(w).connect(verb)}
const load=u=>cache[u]=cache[u]||fetch(u).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>A.decodeAudioData(b)).catch(()=>{delete cache[u];return null});
/* narration lives in one file per chapter and language; each line is a slice of it */
const pack=g=>cache['v'+g]=cache['v'+g]||fetch(`assets/v/${g}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>{delete cache['v'+g];return null});
const vline=([g,o,n])=>cache[g+o]=cache[g+o]||pack(g).then(b=>b?A.decodeAudioData(b.slice(o,o+n)):null).catch(()=>null);
export async function music(n){want=n;if(!on||!A||cue===n)return;cue=n;bus();const b=await load(`assets/score/${n}.mp3`);if(!b||cue!==n||!on){if(!b)cue='';return}
  const t=now()+.05,f=n==='summit'?.4:3;if(cur){const o=cur;o.g.gain.cancelScheduledValues(t);o.g.gain.setTargetAtTime(0,t,f/3);o.s.stop(t+f*2)}
  const s=A.createBufferSource(),g=A.createGain();s.buffer=b;if(n!=='summit'){s.loop=true;s.loopStart=.08;s.loopEnd=.08+({atlas:72,museum:72,night:64,walk:75.7895,climb:55.3846,peril:46.1538,lament:56}[n]||b.duration-.6)}g.gain.value=0;g.gain.setTargetAtTime(1,t,f/3);s.connect(g).connect(mg);s.start(t);cur={s,g}}
export const getLang=()=>lang;export function setLang(l){lang=l;try{localStorage.roofVoice=l}catch{}if(vkey){const k=vkey;vkey='';voice(k)}}
try{lang=localStorage.roofVoice||(navigator.language||'').startsWith('hi')&&'hi'||'en'}catch{}
export function hush(){vtok++;vkey='';try{vsrc?.stop()}catch{}vsrc=null;if(mg)mg.gain.setTargetAtTime(.62,now(),.8)}
export async function voice(k,delay=700){if(vkey===k)return;const t=++vtok;vkey=k;try{vsrc?.stop()}catch{}vsrc=null;if(!on||!A||lang==='off'){if(mg)mg.gain.setTargetAtTime(.62,now(),.8);return}bus();
  try{IDX=IDX||await fetch('assets/v/index.json').then(r=>r.json())}catch{return}const L=IDX[lang]?.[k]||[];const bufs=L.map(vline);await new Promise(r=>setTimeout(r,delay));
  for(const p of bufs){const b=await p;if(t!==vtok)return;if(!b)continue;mg.gain.setTargetAtTime(.24,now(),.35);await new Promise(r=>{const s=vsrc=A.createBufferSource();s.buffer=b;s.connect(vg);s.onended=r;s.start()});if(t!==vtok)return}
  mg.gain.setTargetAtTime(.62,now(),1)}
/* a spoken line inside the game: starts as soon as it can, and tells the caller how long it lasts */
export async function speak(k){const t=++vtok;vkey='';try{vsrc?.stop()}catch{}vsrc=null;if(!on||!A||lang==='off')return 0;bus();try{IDX=IDX||await fetch('assets/v/index.json').then(r=>r.json())}catch{return 0}const L=IDX[lang]?.[k];if(!L)return 0;const b=await vline(L[0]);if(t!==vtok||!b||!on)return 0;
  mg.gain.setTargetAtTime(.26,now(),.25);const s=vsrc=A.createBufferSource();s.buffer=b;s.connect(vg);s.onended=()=>{if(vsrc===s){vsrc=null;mg.gain.setTargetAtTime(.62,now(),.9)}};s.start();return b.duration}
export async function clipSound(u,v=.8){if(!on||!A)return;bus();const b=await load(u);if(!b||!on)return;const s=A.createBufferSource(),g=A.createGain(),w=A.createGain();s.buffer=b;g.gain.value=v;w.gain.value=.35;s.connect(g).connect(A.destination);g.connect(w).connect(verb);s.start()}
/* fetch a chapter's voices before they are needed */
export function warm(p){if(on&&lang!=='off')for(const g of p)pack(lang+'-'+g)}
/* when sound is switched on, pick up whatever should already be playing */
export function resume(){if(on){const c=want,k=vkey;cue='';vkey='';if(c)music(c);if(k)voice(k,300)}else{vtok++;try{vsrc?.stop()}catch{}if(cur){cur.g.gain.setTargetAtTime(0,now(),.2);cur.s.stop(now()+1);cur=null;cue=''}}}

export const dbg=()=>({on,cue,vkey,playing:!!vsrc,ctx:A?.state,music:mg?.gain.value,cached:Object.keys(cache).length});
