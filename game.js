(async()=>{
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cfg=JSON.parse(JSON.stringify(window.QUIZ_DEFAULT_CONFIG)),step=0,locked=false,usedThisQuestion=false,usedJokers={},hidden=[],started=false,runQuestions=[];
const letters=['A','B','C','D'];
const DB_NAME='birthdayQuizDB',DB_STORE='configs',DB_KEY='birthdayQuizConfig';
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(DB_STORE))req.result.createObjectStore(DB_STORE)};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function dbGet(){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(DB_STORE,'readonly'),req=tx.objectStore(DB_STORE).get(DB_KEY);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);tx.oncomplete=()=>db.close()})}
async function dbSet(value){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(DB_STORE,'readwrite');tx.objectStore(DB_STORE).put(value,DB_KEY);tx.oncomplete=()=>{db.close();resolve(true)};tx.onerror=()=>{db.close();reject(tx.error)}})}

function migrate(c){
 const defaults=window.QUIZ_DEFAULT_CONFIG||{};
 c.jokers=c.jokers||JSON.parse(JSON.stringify(defaults.jokers||{}));
 c.jokers.phone=c.jokers.phone||JSON.parse(JSON.stringify(defaults.jokers?.phone||{enabled:true,contacts:[]}));
 const defaultContacts=defaults.jokers?.phone?.contacts||[];
 const savedContacts=Array.isArray(c.jokers.phone.contacts)?c.jokers.phone.contacts:[];
 c.jokers.phone.contacts=Array.from({length:3},(_,i)=>({...{name:`Telefonjoker ${i+1}`,image:''},...(defaultContacts[i]||{}),...(savedContacts[i]||{})}));
 c.jokers.fiftyFifty=c.jokers.fiftyFifty||{enabled:true,removeCount:2};
 c.jokers.audience=c.jokers.audience||{enabled:true};
 if(!Array.isArray(c.prizeLevels)||!c.prizeLevels.length)c.prizeLevels=(c.prizes||[]).map((label,i)=>({id:`level-${i+1}`,label:String(label)}));
 c.prizeLevels.forEach((p,i)=>{p.id=p.id||`level-${i+1}`;p.label=p.label||`Preisstufe ${i+1}`});
 c.questions=(c.questions||[]).map((q,i)=>({...q,prizeLevelId:q.prizeLevelId||c.prizeLevels[Math.min(i,c.prizeLevels.length-1)].id,phoneResponses:Array.isArray(q.phoneResponses)?q.phoneResponses:['','',''],audience:Array.isArray(q.audience)?q.audience:[]}));
 return c
}
function valid(c){return c&&Array.isArray(c.questions)&&c.questions.length>0&&Array.isArray(c.prizeLevels)&&c.prizeLevels.length>0&&c.prizeLevels.every(p=>c.questions.some(q=>q.prizeLevelId===p.id))&&c.questions.every(q=>q.question&&Array.isArray(q.answers)&&q.answers.length>=2&&q.correct>=0&&q.correct<q.answers.length)}
function theme(){let t=cfg.theme||{},r=document.documentElement;r.style.setProperty('--navy',t.primary||'#C0C0C0');r.style.setProperty('--blue2',t.secondary||'#A80000');r.style.setProperty('--gold',t.accent||'#FAA102');r.style.setProperty('--white',t.text||'#808080');document.querySelector('meta[name="theme-color"]')?.setAttribute('content',t.primary||'#C0C0C0');$('#brand').innerHTML=(t.logo?`<img class="brand-logo" src="${esc(t.logo)}" alt="Logo">`:'')+`<span>${esc(cfg.title||'Quizshow')}</span>`}
function ladder(){let levels=cfg.prizeLevels||[];$('#prize-list').innerHTML='';[...levels].reverse().forEach((p,ri)=>{let i=levels.length-1-ri,d=document.createElement('div');d.className='prize'+(started&&i===step?' current':started&&i<step?' passed':'');d.innerHTML=`<span>${i+1}. Stufe</span><span>${esc(p.label)}</span>`;$('#prize-list').append(d)})}
function welcome(){started=false;theme();ladder();$('#stage').innerHTML=`<div class="eyebrow">${esc(cfg.subtitle||'')}</div><h1 class="hero-title">${esc(cfg.welcomeTitle||cfg.title)}</h1><p class="lead">${esc(cfg.welcomeText||'')}</p><button class="btn" id="start">${esc(cfg.startLabel||'Quiz starten')}</button><p class="notice">${cfg.prizeLevels.length} Preisstufen · Pro Stufe eine zufällige Frage · Jeder Joker einmal pro Durchgang</p>`;$('#start').onclick=start}
function start(){usedJokers={fiftyFifty:false,audience:false,phone:false};runQuestions=cfg.prizeLevels.map(level=>{let pool=cfg.questions.filter(q=>q.prizeLevelId===level.id);return pool[Math.floor(Math.random()*pool.length)]});step=0;started=true;renderQuestion()}
function renderQuestion(){locked=false;usedThisQuestion=false;hidden=[];let q=runQuestions[step];ladder();$('#stage').innerHTML=`<div class="question-number">Preisstufe ${step+1} von ${runQuestions.length}</div><div class="question">${esc(q.question)}</div><div class="answers" id="answers"></div><div class="controls" id="controls"></div><div class="feedback" id="feedback"></div>`;q.answers.forEach((a,i)=>{let b=document.createElement('button');b.className='answer';b.dataset.index=i;b.innerHTML=`<span class="letter">${letters[i]||i+1}</span><span>${esc(a)}</span>`;b.onclick=()=>choose(i);$('#answers').append(b)});[['fiftyFifty','50:50'],['audience','Publikum'],['phone','Telefon']].forEach(([k,label])=>{if(cfg.jokers?.[k]?.enabled!==false){let b=document.createElement('button');b.className='joker';b.textContent=label;if(usedJokers[k]){b.disabled=true;b.classList.add('used');b.title='Dieser Joker wurde in diesem Durchgang bereits verwendet'}b.onclick=()=>joker(k);$('#controls').append(b)}})}
function choose(i){if(locked||hidden.includes(i))return;locked=true;let q=runQuestions[step];document.querySelectorAll('.answer').forEach((b,j)=>{b.disabled=true;if(j===q.correct)b.classList.add('correct');else if(j===i)b.classList.add('wrong')});let f=$('#feedback');if(i===q.correct){f.textContent='Richtig! Sehr gut!';f.className='feedback good';setTimeout(()=>{if(step===runQuestions.length-1)win();else{step++;renderQuestion()}},1050)}else{f.textContent='Leider falsch. Die Quizshow ist beendet.';f.className='feedback bad';setTimeout(lose,1300)}}
function claim(k){
 if(usedThisQuestion||locked||usedJokers[k])return false;
 usedThisQuestion=true;
 usedJokers[k]=true;
 document.querySelectorAll('.joker').forEach(b=>b.disabled=true);
 return true;
}
function joker(k){if(!claim(k))return;let q=runQuestions[step],j=cfg.jokers[k]||{};if(k==='fiftyFifty'){let wrong=q.answers.map((_,i)=>i).filter(i=>i!==q.correct);wrong.sort(()=>Math.random()-.5).slice(0,Math.min(j.removeCount||2,wrong.length)).forEach(i=>{hidden.push(i);document.querySelector(`.answer[data-index="${i}"]`)?.classList.add('hidden-answer')});$('#feedback').textContent='Der 50:50-Joker wurde eingesetzt.'}
if(k==='audience'){let pct=q.audience||[];$('#feedback').className='feedback';$('#feedback').innerHTML=`<div class="audience-title">So hat das Publikum abgestimmt</div><div class="poll">${q.answers.map((a,i)=>`<div class="poll-row"><div class="poll-label"><span>${letters[i]||i+1}: ${esc(a)}</span><b>${Number(pct[i]||0)}%</b></div><div class="poll-track"><div class="poll-bar" style="width:${Math.max(0,Math.min(100,Number(pct[i]||0)))}%"></div></div></div>`).join('')}</div>`}
if(k==='phone'){
 let cs=(j.contacts||[]).slice(0,3);
 $('#feedback').className='feedback';
 $('#feedback').innerHTML=`<div class="phone-title">Wen möchtest du anrufen?</div><div class="phone-choices">${cs.map((c,i)=>`<button class="phone-choice" type="button" data-contact="${i}">${c.image?`<img class="phone-avatar" src="${esc(c.image)}" alt="Bild von ${esc(c.name||`Telefonjoker ${i+1}`)}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'avatar-placeholder',textContent:'☎'}))">`:'<span class="avatar-placeholder">☎</span>'}<strong>${esc(c.name||`Telefonjoker ${i+1}`)}</strong></button>`).join('')}</div>`;
 document.querySelectorAll('[data-contact]').forEach(b=>b.onclick=()=>{let i=+b.dataset.contact,c=cs[i],response=q.phoneResponses?.[i]||'Der Telefonjoker hat keine Antwort hinterlegt.';$('#feedback').innerHTML=`<div class="phone-result">${c.image?`<img src="${esc(c.image)}" alt="">`:''}<div><strong>${esc(c.name||`Telefonjoker ${i+1}`)}</strong><p>${esc(response)}</p></div></div>`})
 }}
function win(){started=false;ladder();let v=cfg.voucher||{};$('#stage').innerHTML=`<div class="eyebrow">${esc(v.title||'Geschafft!')}</div><h1 class="hero-title">${esc(v.title||'Du hast gewonnen!')}</h1><p class="lead">${esc(v.description||'Herzlichen Glückwunsch!')}</p><div class="voucher-code">${esc(v.code||'')}</div><p class="lead">${esc(v.finalMessage||'')}</p><button class="btn" id="again">Nochmal spielen</button>`;$('#again').onclick=welcome}
function lose(){started=false;ladder();$('#stage').innerHTML='<div class="eyebrow">Quizshow beendet</div><h1 class="hero-title">Schade!</h1><p class="lead">Diesmal hat es leider nicht gereicht. Du kannst es direkt noch einmal versuchen.</p><button class="btn" id="again">Erneut versuchen</button>';$('#again').onclick=welcome}
async function loadOnline(){let s=window.QUIZ_STORAGE;if(!s.supabaseUrl||!s.supabaseAnonKey)return;try{let r=await fetch(`${s.supabaseUrl}/rest/v1/${s.table}?id=eq.${encodeURIComponent(s.rowId)}&select=config`,{headers:{apikey:s.supabaseAnonKey,Authorization:`Bearer ${s.supabaseAnonKey}`}});if(!r.ok)return;let rows=await r.json();if(rows[0]?.config){let c=migrate(rows[0].config);if(valid(c)){cfg=c;localStorage.setItem('birthdayQuizConfig',JSON.stringify(cfg));welcome()}}}catch(e){console.warn(e)}}
try{let saved=await dbGet();if(!saved){saved=JSON.parse(localStorage.getItem('birthdayQuizConfig')||'null');if(saved)await dbSet(migrate(saved))}let c=migrate(saved||cfg);if(valid(c))cfg=c}catch(e){console.warn('Lokale Quizkonfiguration konnte nicht geladen werden',e);cfg=migrate(cfg)}if(valid(cfg))welcome();loadOnline();
})();