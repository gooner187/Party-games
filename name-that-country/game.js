// "Name That Country!" capital city and flag quiz.
// The countries are listed in countries.js and the menu shapes in maps.js.
{
const ALL=window.NTC_COUNTRIES,MAPS=window.NTC_MAPS,$=i=>document.getElementById('ntc'+(i?'-'+i:''));
const CONTS=[['af','Africa'],['as','Asia'],['eu','Europe'],['na','North America'],['sa','South America'],['oc','Oceania'],['mix','All Continents – Random Mix']];
const COUNTS=['10','20','30','50','all'],ORDERS=[['random','Random'],['az','A to Z by capital']],REPEATS=[['no','No repeats'],['yes','Allow repeats']];
const contName=id=>CONTS.find(c=>c[0]===id)[1],byCode=new Map(ALL.map(c=>[c.cc,c]));
const pool=id=>id==='mix'?ALL:ALL.filter(c=>c.continent===id);
const KEEP=12*3600e3; // Used questions and an unfinished round are remembered for one evening.

const set={cont:'mix',count:'20',order:'random',repeat:'no',sound:'on'};
let used=new Set(),round=null,view='',shown=false,revealedAt=0,audio=null;
try{
 const s=JSON.parse(localStorage.getItem('namethatcountry')||'{}');
 for(const [k,l] of [['cont',CONTS.map(c=>c[0])],['count',COUNTS],['order',ORDERS.map(o=>o[0])],['repeat',['no','yes']],['sound',['on','off']]])if(l.includes(s.set?.[k]))set[k]=s.set[k];
 if(Date.now()-s.at<KEEP){
  used=new Set((s.used||[]).filter(c=>byCode.has(c)));
  const r=s.round;if(r&&r.list?.length&&r.list.every(c=>byCode.has(c))&&r.list[r.i]&&CONTS.some(c=>c[0]===r.cont))round=r;
 }
}catch{}
const save=()=>{try{localStorage.setItem('namethatcountry',JSON.stringify({set,used:[...used],round,at:Date.now()}))}catch{}};

// ---------- sound ----------
function note(f,at,len,type='triangle',vol=.2){
 if(set.sound==='off'||!audio)return;
 try{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+at;
  o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len)}catch{}
}
function wakeSound(){try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume()}catch{}}

// ---------- flags ----------
const flags=new Map();
function flag(cc){
 if(!flags.has(cc)){
  const c=byCode.get(cc),i=new Image();i.alt='National flag';i.style.setProperty('--r',c.w+'/'+c.h);if(cc==='np')i.className='cut';
  flags.set(cc,new Promise(done=>{
   const fail=()=>{flags.delete(cc);done(null)},t=setTimeout(fail,20000);
   i.onload=()=>{clearTimeout(t);done(i)};i.onerror=()=>{clearTimeout(t);fail()};
   i.src='name-that-country/flags/'+cc+'.webp';
  }));
 }
 return flags.get(cc);
}
// Loads flags six at a time. Returns the ones that failed.
async function loadAll(list,tick){
 const q=[...new Set(list)],bad=[];let n=0;const total=q.length;tick?.(0,total);
 await Promise.all(Array.from({length:6},async()=>{while(q.length){const cc=q.shift();if(!await flag(cc))bad.push(cc);tick?.(++n,total)}}));
 return bad;
}
let ready=0;
async function loadEverything(){ // Runs behind the menu, so that later rounds need no internet.
 if(ready)return;ready=1;const bad=await loadAll(ALL.map(c=>c.cc));ready=bad.length?0:2;paint();
}

// ---------- choosing the questions ----------
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const size=()=>{const n=pool(set.cont).length;return set.count==='all'?n:set.repeat==='yes'?+set.count:Math.min(+set.count,n)};
function pick(){
 const p=pool(set.cont),n=size();let list=[];
 if(set.repeat==='yes'){
  // Every question is drawn from the whole list, so a country can come up again, but never twice running.
  while(list.length<n){const c=p[Math.floor(Math.random()*p.length)];if(c!==list.at(-1))list.push(c)}
 }else list=[...shuffle(p.filter(c=>!used.has(c.cc))),...shuffle(p.filter(c=>used.has(c.cc)))].slice(0,n);
 if(set.order==='az')list.sort((a,b)=>a.capital.localeCompare(b.capital,'en'));else if(set.repeat==='no')shuffle(list);
 return list.map(c=>c.cc);
}

// ---------- screens ----------
function go(v){view=v;for(const s of ['menu','load','play','end'])$(s).hidden=v!==s}
function menu(){$().dataset.c='mix';go('menu');paint();loadEverything()}
function paint(){
 const n=pool(set.cont).length,real=size();
 for(const b of $('conts').children)b.setAttribute('aria-pressed',b.dataset.c===set.cont);
 for(const b of $('count').children){
  const v=b.dataset.v,off=v!=='all'&&set.repeat==='no'&&+v>n;
  b.disabled=off;b.setAttribute('aria-pressed',set.count==='all'||(set.repeat==='no'&&+set.count>n)?v==='all':v===set.count);
  if(v==='all')b.textContent='All '+n;
 }
 for(const k of ['order','repeat'])for(const b of $(k).children)b.setAttribute('aria-pressed',b.dataset.v===set[k]);
 $('sound').textContent=set.sound==='on'?'Sound on':'Sound off';
 const u=pool(set.cont).filter(c=>used.has(c.cc)).length,again=set.repeat==='no'?Math.max(0,real-(n-u)):0;
 $('sum').textContent=`This round: ${real} questions.`+(u?` ${u} of these ${n} countries already used`+(again?`, so ${again} will come up again.`:'.'):'');
 $('forget').hidden=!used.size;
 $('ready').textContent=ready===2?'All 195 flags are loaded, so you can play without internet.':'';
 $('resume').hidden=!round;if(round)$('resume').textContent=`Resume question ${round.i+1} of ${round.list.length}`;
 save();
}
async function begin(list,cont,at=0){
 wakeSound();$().dataset.c=cont;go('load');
 $('again').hidden=$('back').hidden=true;$('msg').textContent='';$('loading').textContent='Loading the flags';
 const bad=await loadAll(list,(n,t)=>{$('msg').textContent=`${n} of ${t}`;$('track').style.width=100*n/t+'%'});
 if(view!=='load')return;
 if(bad.length){
  $('loading').textContent='Some flags didn’t load';
  $('msg').textContent=`${bad.length} missing. Check the internet connection, or that the “flags” folder is still beside the game, then try again.`;
  $('again').hidden=$('back').hidden=false;$('again').onclick=()=>begin(list,cont,at);return;
 }
 round={list,cont,i:at};go('play');deal(1);
}
const here=()=>byCode.get(round.list[round.i]);
async function deal(way){
 const q=here(),r=round,i=r.i,n=r.list.length,left=n-i-1,P=$('play');shown=false;
 P.classList.remove('shown','deal');$('zone').style.removeProperty('--z');
 $('num').textContent='QUESTION '+String(i+1).padStart(2,'0');
 $('of').textContent=`Question ${i+1} of ${n}`;
 $('where').textContent=r.cont==='mix'?'All Continents':contName(r.cont);
 $('left').textContent=left===0?'Last question':left===1?'1 question left':left+' questions left';
 $('prog').style.width=100*(i+1)/n+'%';
 $('cap').textContent=q.capital;$('name').textContent=$('note').textContent='';
 $('act').textContent='REVEAL ANSWER';$('prev').disabled=!i;$('next').style.visibility=left?'':'hidden';
 $('flag').replaceChildren();fit();
 P.style.setProperty('--from',way*8+'vw');void P.offsetWidth;P.classList.add('deal');
 save();
 const im=await flag(q.cc);if(round===r&&r.i===i&&im)$('flag').replaceChildren(im);
 const nx=r.list[i+1];if(nx)flag(nx).then(m=>m?.decode?.().catch(()=>{}));
}
// Shrinks long names until they fit, and gives the answer strip the height it needs.
function fit(){
 if(view!=='play')return;
 const up=innerHeight>innerWidth;
 for(const el of [$('cap'),shown&&$('name')])if(el){
  el.style.fontSize='';const box=el.parentElement,cs=getComputedStyle(box),W=box.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
  el.style.width='max-content';if(up)el.style.width='min-content';
  let f=parseFloat(getComputedStyle(el).fontSize),k=Math.min(1,W/el.offsetWidth);f*=k;
  el.style.width='';el.style.fontSize=f+'px';
  if(up)while(el.offsetHeight>f*2.4&&f>16){f*=.94;el.style.fontSize=f+'px'}
 }
 if(shown)$('zone').style.setProperty('--z',$('ans').offsetHeight+'px');
}
function reveal(){
 if(shown||!$('flag').firstChild)return;
 const q=here();shown=true;revealedAt=performance.now();used.add(q.cc);
 $('name').textContent=q.name;
 $('note').textContent=[q.also&&`Also accept: ${q.also}.`,q.note].filter(Boolean).join(' ');$('note').hidden=!$('note').textContent;
 if(round.cont==='mix')$('where').textContent=contName(q.continent);
 $('act').textContent=round.i+1<round.list.length?'NEXT QUESTION':'FINISH ROUND';$('next').style.visibility='hidden';
 $('play').classList.add('shown');fit();save();
 [523,659,784,1047].forEach((f,i)=>note(f,.05+i*.08,i===3?.9:.22));
}
function next(){
 if(!shown&&round.i+1>=round.list.length){const b=$('act');b.classList.remove('nudge');void b.offsetWidth;b.classList.add('nudge');return}
 used.add(round.list[round.i]);
 if(round.i+1>=round.list.length){
  $('done').textContent=`That was all ${round.list.length} questions.`;$().dataset.c=round.cont;last=round;round=null;save();go('end');return;
 }
 round.i++;note(330,0,.12);deal(1);
}
function prev(){if(round.i){round.i--;deal(-1)}}
let last=null,onYes=null;
function ask(title,text,yes,fn){$('ask-title').textContent=title;$('ask-text').textContent=text;$('yes').textContent=yes;onYes=fn;if(!$('ask').open)$('ask').showModal()}
const askMenu=()=>ask('Go to the main menu?','Your place is kept, so you can resume this round from the menu.','Main menu',menu);
const askRestart=()=>ask('Restart this round?','You’ll go back to question 1 with the same questions.','Restart round',()=>{round.i=0;deal(-1)});

// ---------- full screen ----------
let meant=false;
async function full(){
 try{await document.documentElement.requestFullscreen();
  // Where the browser allows it, keep Escape for "main menu" so it doesn't also leave full screen.
  await navigator.keyboard?.lock?.(['Escape'])}catch{}
}
function toggleFull(){if(document.fullscreenElement){meant=true;document.exitFullscreen().catch(()=>{})}else full()}
document.addEventListener('fullscreenchange',()=>{
 const on=!!document.fullscreenElement;
 for(const i of ['full','full2'])$(i).textContent=on?'Exit full screen':'Full screen';
 // Some browsers use up the Escape key to leave full screen, so treat that as Escape too.
 if(!on&&!meant&&!$().hidden&&view==='play'&&!$('ask').open)askMenu();
 meant=false;
});

// ---------- build the menu ----------
const box=(m,inner,mode)=>`<svg viewBox="0 0 ${m.w} ${m.h}" preserveAspectRatio="${mode}" aria-hidden="true">${inner}</svg>`;
$('conts').innerHTML=CONTS.map(([id,name])=>{
 const m=MAPS[id],art=m.parts?box(m,Object.entries(m.parts).map(([c,d])=>`<path data-c="${c}" fill="var(--c)" d="${d}"/>`).join(''),'xMaxYMid slice'):box(m,`<path d="${m.d}"/>`,'xMaxYMid meet');
 return `<button type="button" id="ntc-c-${id}" data-c="${id}">${art}<b>${name}<small>${pool(id).length} questions</small></b></button>`}).join('');
const opts=(id,list)=>{$(id).innerHTML=list.map(([v,t])=>`<button type="button" id="ntc-${id}-${v}" data-v="${v}">${t}</button>`).join('');
 $(id).onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){set[id]=b.dataset.v;paint()}}};
opts('count',COUNTS.map(c=>[c,c]));opts('order',ORDERS);opts('repeat',REPEATS);
$('conts').onclick=e=>{const b=e.target.closest('button');if(b){set.cont=b.dataset.c;paint()}};
$('list-body').innerHTML=CONTS.slice(0,6).map(([id,n])=>`<h3>${n}: ${pool(id).length} countries</h3><table id="ntc-t-${id}"></table>`).join('');
for(const [id] of CONTS.slice(0,6))for(const c of pool(id)){
 const r=$('t-'+id).insertRow(),a=r.insertCell(),b=r.insertCell();a.textContent=c.name;b.textContent=c.capital;
 if(c.also||c.note){const s=document.createElement('small');s.textContent=[c.also&&`Also accept: ${c.also}.`,c.note].filter(Boolean).join(' ');b.append(s)}
}

document.getElementById('pick-ntc').onclick=()=>{window.openGame('ntc');menu()};
$('start').onclick=()=>{if(!document.fullscreenElement)full();begin(pick(),set.cont)};
$('resume').onclick=()=>{if(!document.fullscreenElement)full();begin(round.list,round.cont,round.i)};
$('forget').onclick=()=>{used.clear();paint()};
$('sound').onclick=()=>{set.sound=set.sound==='on'?'off':'on';paint()};
$('full').onclick=$('full2').onclick=toggleFull;
$('help').onclick=()=>$('how').showModal();$('showlist').onclick=()=>$('list').showModal();
$('how-shut').onclick=()=>$('how').close();$('list-shut').onclick=()=>$('list').close();
$('yes').onclick=()=>{$('ask').close();onYes?.()};$('no').onclick=()=>$('ask').close();
// A quick double click on Reveal must not also skip to the next question.
$('act').onclick=()=>{if(!shown)reveal();else if(performance.now()-revealedAt>450)next()};
$('next').onclick=next;$('prev').onclick=prev;$('restart').onclick=askRestart;
$('tomenu').onclick=askMenu;$('back').onclick=$('endmenu').onclick=menu;
$('newround').onclick=()=>begin(pick(),set.cont);
$('replay').onclick=()=>begin(last.list,last.cont);

addEventListener('keydown',e=>{
 if($().hidden||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
 if((e.key==='f'||e.key==='F')&&!e.repeat){toggleFull();return}
 if(e.key==='Escape'){if(view==='play'){e.preventDefault();askMenu()}else if(view!=='menu'){e.preventDefault();menu()}return}
 if(view!=='play'||![' ','ArrowRight','ArrowLeft'].includes(e.key))return;
 e.preventDefault();if(e.repeat)return;
 if(e.key===' ')reveal();else if(e.key==='ArrowRight')next();else prev();
});
// Stops the space bar also pressing whichever button was clicked last.
addEventListener('keyup',e=>{if(e.key===' '&&!$().hidden&&view==='play'&&!document.querySelector('dialog[open]'))e.preventDefault()});
new ResizeObserver(fit).observe($('play'));
document.fonts?.load('900 40px Archivo').then(fit).catch(()=>{});
go('menu');
}
