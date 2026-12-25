// "What Am I?" picture quiz, plus the Home menu that chooses between the games.
// The pictures are listed in photos.js. See README.md for how to add more.
{
const LEVELS=[['easy','Easy'],['medium','Medium'],['hard','Hard']];
const LOOKS=[['studio','Quiz show blue'],['dark','Dark'],['light','Light'],['system','System colour'],['christmas','Christmas red']];
const PER_GAME=20;
const CATS=window.QUIZ_PHOTOS,$=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)'),night=matchMedia('(prefers-color-scheme:dark)');
const dir='what-am-i/photos/';
const all=CATS.flatMap(c=>c.items.map(p=>({...p,src:dir+c.id+'/'+p.id})));
const pool=id=>id==='mix'?all:all.filter(p=>p.src.startsWith(dir+id+'/'));
const total=id=>Math.min(PER_GAME,pool(id).length);

const set={cat:'mix',level:'medium',look:'studio',sound:'on'};
try{const s=JSON.parse(localStorage.getItem('whatami')||'{}');
 if(s.cat==='mix'||CATS.some(c=>c.id===s.cat))set.cat=s.cat;
 if(LEVELS.some(l=>l[0]===s.level))set.level=s.level;
 if(LOOKS.some(l=>l[0]===s.look))set.look=s.look;
 if(s.sound==='off')set.sound='off'}catch{}

let view='hub',deck=[],at=0,shown=false,busy=false,playing=null,leavingFull=false,audio=null,raf=0;
const seen=new Set(),cache=new Map();

// ---------- sound ----------
function note(f,at,len,type='triangle',vol=.22){
 if(set.sound==='off'||!audio)return;
 try{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+at;
  o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len)}catch{}
}
function wakeSound(){try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume()}catch{}}
function fanfare(){
 for(let i=0;i<12;i++)note(95+i*4,i*.065,.09,'square',.07);
 [523,659,784,1047].forEach((f,i)=>note(f,.85+i*.09,i===3?1:.25));note(262,1.12,1);note(392,1.12,1);
}

// ---------- screens ----------
function go(v){
 view=v;
 $('lip').hidden=v!=='lip';$('hub').hidden=v!=='hub';$('ntc').hidden=v!=='ntc';
 for(const s of ['menu','play','end'])$('wai-'+s).hidden=v!==s;
 if(v!=='play'){cancelAnimationFrame(raf)}
}
window.openGame=go; // Lets the Name That Country! game open itself from the Home menu.
const looks=()=>{const l=set.look==='system'?(night.matches?'dark':'light'):set.look;document.querySelectorAll('.wai').forEach(e=>e.dataset.look=l)};
function paint(){
 for(const [id,key] of [['wai-cats','cat'],['wai-levels','level'],['wai-looks','look']])
  for(const b of $(id).children)b.setAttribute('aria-pressed',b.dataset.v===set[key]);
 $('wai-sound').textContent=set.sound==='on'?'Sound on':'Sound off';
 $('wai-resume').hidden=!playing;
 if(playing)$('wai-resume').textContent=`Resume image ${at+1} of ${deck.length}`;
 looks();
 try{localStorage.setItem('whatami',JSON.stringify(set))}catch{}
}
function menu(){go('menu');paint()}

// ---------- full screen ----------
async function full(){
 try{await document.documentElement.requestFullscreen();
  // Where the browser allows it, keep Escape for "main menu" so it doesn't also leave full screen.
  await navigator.keyboard?.lock?.(['Escape'])}catch{}
}
function toggleFull(){if(document.fullscreenElement){leavingFull=true;document.exitFullscreen().catch(()=>{})}else full()}
document.addEventListener('fullscreenchange',()=>{
 const on=!!document.fullscreenElement;
 document.querySelectorAll('[data-full]').forEach(b=>b.textContent=on?'Exit full screen':'Full screen');
 // Some browsers use up the Escape key to leave full screen, so treat that as Escape too.
 if(!on&&!leavingFull&&view==='play')menu();
 leavingFull=false;
});

// ---------- pictures ----------
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function load(src){
 if(!cache.has(src)){const i=new Image();i.src=src;i.alt='';cache.set(src,new Promise(r=>{i.onload=()=>i.decode().catch(()=>{}).then(()=>r(i));i.onerror=()=>{cache.delete(src);r(null)}}))}
 return cache.get(src);
}
const files=p=>window.QUIZ_SHEETS?[sheet(p)]:[p.src+'-'+playing.level+'.webp',p.src+'-full.webp'];
// The online copy keeps the four pictures of a photo stacked in one file, so there are fewer files to publish.
const sheet=p=>{const [cat,id]=p.src.slice(dir.length).split('/');return `s/${cat[0]+cat[1]}${id}.webp`};
async function pictures(p){
 const [a,b]=await Promise.all(files(p).map(load));
 if(b||!a||!window.QUIZ_SHEETS)return [a,b];
 const cut=(y,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(a,0,y,w,h,0,0,w,h);return c};
 return [cut(p.h+810*LEVELS.findIndex(l=>l[0]===playing.level),1440,810),cut(0,p.w,p.h)];
}
function start(cat=set.cat,level=set.level){
 wakeSound();
 const p=pool(cat),n=total(cat);
 // Pictures not yet seen today come first, then the order is mixed. No picture is ever in a game twice.
 deck=shuffle([...shuffle(p.filter(x=>!seen.has(x.src))),...shuffle(p.filter(x=>seen.has(x.src)))].slice(0,n));
 cache.clear();playing={cat,level};at=0;go('play');deal();
}
async function deal(){
 const p=deck[at];
 busy=true;shown=false;cancelAnimationFrame(raf);
 $('stage').classList.remove('shown');$('shot').className='';$('shot').replaceChildren();$('name').textContent='';$('by').textContent='';
 $('burst').getContext('2d').clearRect(0,0,$('burst').width,$('burst').height);
 $('count-wai').innerHTML=`Image ${at+1} of ${deck.length}<small></small>`;
 $('count-wai').lastChild.textContent=(playing.cat==='mix'?'Random Mix':CATS.find(c=>c.id===playing.cat).name)+', '+playing.level;
 $('act').textContent='REVEAL ANSWER';
 const [c,f]=await pictures(p);
 if(deck[at]!==p||shown)return;
 busy=false;
 if(!f||!c){$('count-wai').lastChild.textContent='This picture didn’t load. Press Next image.';shown=true;$('act').textContent='NEXT IMAGE';return}
 const [x,y,w]=p.zoom[playing.level],h=w*p.w/p.h*9/16;
 f.className='full';c.className='crop';c.style.cssText=`left:${x*100}%;top:${y*100}%;width:${w*100}%;height:${h*100}%`;
 $('shot').replaceChildren(f,c);place();$('shot').classList.add('ready');
 for(const q of deck.slice(at+1,at+3))files(q).forEach(load);
}
// Works out where the photo sits: filling the screen with the close-up, or whole above the answer.
function place(){
 const p=deck[at];if(!p||view!=='play')return;
 const W=$('stage').clientWidth,H=$('stage').clientHeight,m=Math.min(W,H)*.035,room=H*.76-2*m;
 const k=Math.min((W-2*m)/p.w,room/p.h),bw=p.w*k,bh=p.h*k,el=$('shot');
 el.style.width=bw+'px';el.style.height=bh+'px';
 if(shown)el.style.transform=`translate(${(W-bw)/2}px,${m+(room-bh)/2}px)`;
 else{
  const [x,y,w]=p.zoom[playing.level],cw=w*bw,ch=cw*9/16,fill=W/cw,
   // On an upright phone, show a little beyond the close-up instead of cutting its sides off.
   s=Math.max(fill,W<H?Math.min(H/ch,fill*1.5):H/ch)*1.002;
  el.style.transform=`translate(${W/2-(x*bw+cw/2)*s}px,${H/2-(y*bh+ch/2)*s}px) scale(${s})`;
 }
 const n=$('name');n.style.fontSize='';
 if(shown){const k2=(W*.94)/n.scrollWidth;if(k2<1)n.style.fontSize=parseFloat(getComputedStyle(n).fontSize)*k2+'px'}
}
function reveal(){
 if(busy||shown)return;
 const p=deck[at];shown=true;seen.add(p.src);
 $('name').textContent=p.name;
 $('by').innerHTML='Photo: <a target="_blank" rel="noopener"></a>, ';
 const a=$('by').firstElementChild;a.href=p.page;a.textContent=p.by;$('by').append(p.licence+', via Wikimedia Commons');
 $('shot').classList.add('open');$('stage').classList.add('shown');place();
 $('act').textContent=at+1<deck.length?'NEXT IMAGE':'FINISH';
 fanfare();if(!calm.matches)setTimeout(()=>{if(shown&&deck[at]===p&&view==='play')confetti()},900);
}
function next(){
 if(busy)return;
 if(!shown){const b=$('act');b.classList.remove('nudge');void b.offsetWidth;b.classList.add('nudge');return}
 if(++at>=deck.length){$('end-line').textContent=`You’ve seen all ${deck.length} pictures.`;playing.done=true;const {cat,level}=playing;again=[cat,level];playing=null;go('end');return}
 deal();
}
let again=[];
function confetti(){
 const c=$('burst'),W=c.width=c.clientWidth,H=c.height=c.clientHeight,g=c.getContext('2d'),u=Math.min(W,H)/100;
 const css=getComputedStyle($('wai-play')),cols=['--btn','--ink','--bg'].map(v=>css.getPropertyValue(v)).concat('#ff4f6d','#2fd3a5');
 const bits=Array.from({length:130},(_,i)=>({x:i%2?0:W,y:H*.72,a:(i%2?1:-1)*(.35+Math.random()*1.1),v:(1.4+Math.random()*2.1)*u,r:Math.random()*6,s:(1+Math.random()*1.4)*u,c:cols[i%5]}));
 let t0=performance.now(),last=t0;
 const step=t=>{const d=Math.min(3,(t-last)/16.7);last=t;g.clearRect(0,0,W,H);
  for(const b of bits){b.vx??=Math.cos(b.a*.7)*b.v*(b.x?-1:1);b.vy??=-(.6+Math.random())*b.v;b.vy+=.055*u*d;b.x+=b.vx*d;b.y+=b.vy*d;b.r+=.12*d;
   g.save();g.translate(b.x,b.y);g.rotate(b.r);g.fillStyle=b.c;g.fillRect(-b.s/2,-b.s*.3,b.s,b.s*.6*Math.abs(Math.cos(b.r*1.7))+1);g.restore()}
  if(t-t0<3200)raf=requestAnimationFrame(step);else g.clearRect(0,0,W,H)};
 cancelAnimationFrame(raf);raf=requestAnimationFrame(step);
}

// ---------- build the menus ----------
$('wai-cats').innerHTML=[...CATS.map(c=>[c.id,c.name,c.id+'/'+c.cover]),['mix','Random Mix','']].map(([id,name,pic])=>
 `<button type="button" id="wcat-${id}" data-v="${id}"${id==='mix'?' class="mix"':''}><b>${name.replace('&','&amp;')}<small>${pool(id).length} photos, ${total(id)} per game</small></b></button>`).join('');
for(const c of CATS)$('wcat-'+c.id).style.backgroundImage=`url(${dir}${c.id}/${c.cover}-hard.webp)`;
$('wcat-mix').style.cssText='background-size:'+100/CATS.length+'% 100%;background-repeat:no-repeat;background-image:'+CATS.map(c=>`url(${dir}${c.id}/${c.mixCover}-hard.webp)`).join()+';background-position:'+CATS.map((_,i)=>i*100/(CATS.length-1)+'% 0').join();
const opts=(id,list)=>$(id).innerHTML=list.map(([v,t])=>`<button type="button" id="${id}-${v}" data-v="${v}">${t}</button>`).join('');
opts('wai-levels',LEVELS);opts('wai-looks',LOOKS);
for(const [id,key] of [['wai-cats','cat'],['wai-levels','level'],['wai-looks','look']])
 $(id).onclick=e=>{const b=e.target.closest('button');if(b){set[key]=b.dataset.v;paint()}};
$('credit-list').innerHTML=CATS.map(c=>`<h3>${c.name.replace('&','&amp;')}</h3><ul id="cr-${c.id}"></ul>`).join('');
for(const c of CATS)for(const p of c.items){
 const li=document.createElement('li'),a=document.createElement('a'),l=document.createElement('a');
 a.href=p.page;a.textContent=p.name;a.target=l.target='_blank';a.rel=l.rel='noopener';
 li.append(a,' by '+p.by+', ');if(p.licenceUrl){l.href=p.licenceUrl;l.textContent=p.licence;li.append(l)}else li.append(p.licence);
 $('cr-'+c.id).append(li);
}

$('hub-lip').replaceWith($('home').querySelector('svg').cloneNode(true));
$('pick-lip').onclick=()=>go('lip');$('pick-wai').onclick=menu;
document.querySelectorAll('[data-hub]').forEach(b=>b.onclick=()=>go('hub'));
document.querySelectorAll('[data-menu]').forEach(b=>b.onclick=menu);
document.querySelectorAll('[data-full]').forEach(b=>b.onclick=toggleFull);
$('wai-start').onclick=()=>{if(!document.fullscreenElement)full();start()};
$('wai-resume').onclick=()=>{go('play');place()};
$('wai-restart').onclick=()=>start(playing.cat,playing.level);
$('wai-again').onclick=()=>start(...again);
$('act').onclick=()=>shown?next():reveal();
$('wai-sound').onclick=()=>{set.sound=set.sound==='on'?'off':'on';paint()};
$('wai-help').onclick=()=>$('wai-how').showModal();$('wai-credits').onclick=()=>$('wai-cred').showModal();
document.querySelectorAll('.wai dialog button').forEach(b=>b.onclick=()=>b.closest('dialog').close());
night.addEventListener('change',looks);

addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
 if((view==='menu'||view==='play')&&(e.key==='f'||e.key==='F')&&!e.repeat){toggleFull();return}
 if(e.key==='Escape'&&(view==='play'||view==='end')){e.preventDefault();menu();return}
 if(view!=='play')return;
 if(e.key===' '){e.preventDefault();if(!e.repeat)reveal()}
 if(e.key==='ArrowRight'){e.preventDefault();if(!e.repeat)next()}
});
// Stops the space bar also pressing whichever button was clicked last.
addEventListener('keyup',e=>{if(e.key===' '&&view==='play')e.preventDefault()});
const ro=new ResizeObserver(()=>{$('shot').classList.contains('open')&&($('shot').style.transition='none');place();requestAnimationFrame(()=>$('shot').style.transition='')});
ro.observe($('stage'));
document.fonts?.load('900 40px Archivo').then(place).catch(()=>{});
paint();go('hub');
}
