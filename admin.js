(async()=>{
const $=id=>document.getElementById(id), clone=o=>JSON.parse(JSON.stringify(o));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cfg=clone(window.QUIZ_DEFAULT_CONFIG);
const DB_NAME='birthdayQuizDB',DB_STORE='configs',DB_KEY='birthdayQuizConfig';
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(DB_STORE))req.result.createObjectStore(DB_STORE)};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function dbGet(){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(DB_STORE,'readonly'),req=tx.objectStore(DB_STORE).get(DB_KEY);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);tx.oncomplete=()=>db.close()})}
async function dbSet(value){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(DB_STORE,'readwrite');tx.objectStore(DB_STORE).put(value,DB_KEY);tx.oncomplete=()=>{db.close();resolve(true)};tx.onerror=()=>{db.close();reject(tx.error)};tx.onabort=()=>{db.close();reject(tx.error||new Error('IndexedDB-Transaktion abgebrochen'))}})}
try{const saved=await dbGet();if(saved)cfg=saved;else{const legacy=JSON.parse(localStorage.getItem('birthdayQuizConfig')||'null');if(legacy)cfg=legacy}}catch(e){console.warn('Lokale Konfiguration konnte nicht gelesen werden',e)}
function migrate(){
 if(!Array.isArray(cfg.prizeLevels)||!cfg.prizeLevels.length){
  cfg.prizeLevels=(cfg.prizes||[]).map((label,i)=>({id:`level-${i+1}`,label:String(label)}));
 }
 cfg.prizeLevels.forEach((p,i)=>{p.id=p.id||`level-${i+1}`;p.label=p.label||`Preisstufe ${i+1}`});
 cfg.questions=(cfg.questions||[]).map((q,i)=>({...q,prizeLevelId:q.prizeLevelId||cfg.prizeLevels[Math.min(i,cfg.prizeLevels.length-1)].id,audience:Array.isArray(q.audience)?q.audience:[25,25,25,25],phoneResponses:Array.isArray(q.phoneResponses)?q.phoneResponses:['','','']}));
 cfg.jokers=cfg.jokers||{};
 cfg.jokers.fiftyFifty=cfg.jokers.fiftyFifty||{enabled:true,removeCount:2};
 cfg.jokers.audience=cfg.jokers.audience||{enabled:true};
 cfg.jokers.phone=cfg.jokers.phone||{enabled:true,contacts:[]};
 cfg.jokers.phone.contacts=Array.from({length:3},(_,i)=>cfg.jokers.phone.contacts?.[i]||{name:`Telefonjoker ${i+1}`,image:''});
}
migrate();
function status(msg,bad=false){$('status').textContent=msg;$('status').style.color=bad?'#A80000':'#26734d'}
function sumFor(card){return [...card.querySelectorAll('[data-pct]')].reduce((s,x)=>s+Number(x.value||0),0)}
function render(){
 ['title','subtitle','welcomeTitle','startLabel','welcomeText'].forEach(k=>$(k).value=cfg[k]||'');
 let t=cfg.theme||{};[['primary','primary'],['secondary','secondary'],['accent','accent'],['textColor','text']].forEach(([id,k])=>$(id).value=t[k]||'#808080');
 $('logoPreview').src=t.logo||'';$('logoPreview').style.display=t.logo?'block':'none';
 $('questions').innerHTML='';
 cfg.questions.forEach((q,i)=>{
  const d=document.createElement('div');d.className='question-editor';d.dataset.q=i;
  d.innerHTML=`<div class="split"><h3>Frage ${i+1}</h3><button class="joker remove-q" data-i="${i}" type="button">Frage entfernen</button></div>
  <div class="field"><label>Fragetext</label><textarea data-field="question">${esc(q.question)}</textarea></div>
  <div class="field"><label>Preisstufe, zu der diese Frage gehört</label><select data-level>${cfg.prizeLevels.map(p=>`<option value="${esc(p.id)}" ${p.id===q.prizeLevelId?'selected':''}>${esc(p.label)}</option>`).join('')}</select></div>
  <div class="field-grid">${q.answers.map((a,j)=>`<div class="field"><label>Antwort ${String.fromCharCode(65+j)}</label><input data-answer="${j}" value="${esc(a)}"></div>`).join('')}</div>
  <div class="field-grid"><div class="field"><label>Richtige Antwort</label><select data-correct>${q.answers.map((a,j)=>`<option value="${j}" ${q.correct===j?'selected':''}>${String.fromCharCode(65+j)} – ${esc(a)}</option>`).join('')}</select></div>
  <div class="field"><label>Antwortmöglichkeiten</label><div class="toolbar"><button type="button" class="joker add-answer" data-i="${i}" ${q.answers.length>=4?'disabled':''}>+ Antwort hinzufügen</button><button type="button" class="joker del-answer" data-i="${i}" ${q.answers.length<=2?'disabled':''}>− Letzte Antwort</button></div></div></div>
  <h4>Publikumsjoker – Verteilung (Summe 100 %)</h4><div class="field-grid">${q.answers.map((a,j)=>`<div class="field"><label>${String.fromCharCode(65+j)} – ${esc(a)} (%)</label><input type="number" min="0" max="100" step="1" data-pct="${j}" value="${Number(q.audience[j]??0)}"></div>`).join('')}</div><div class="sum-line" data-sum>Summe: ${q.audience.slice(0,q.answers.length).reduce((a,b)=>a+Number(b||0),0)} %</div>
  <h4>Telefonjoker – individuelle Antworten</h4><div class="field-grid">${[0,1,2].map(j=>`<div class="field"><label>${esc(cfg.jokers.phone.contacts[j].name)} sagt</label><textarea data-phone="${j}">${esc(q.phoneResponses[j]||'')}</textarea></div>`).join('')}</div>`;
  $('questions').append(d);
 });
 $('questions').querySelectorAll('[data-pct]').forEach(x=>x.oninput=()=>{let card=x.closest('.question-editor'),sum=sumFor(card),el=card.querySelector('[data-sum]');el.textContent=`Summe: ${sum} %`;el.classList.toggle('invalid-sum',sum!==100)});
 $('prizes').innerHTML=cfg.prizeLevels.map((p,i)=>`<div class="field"><label>Preisstufe ${i+1} – Bezeichnung / Gewinn</label><input data-prize="${i}" value="${esc(p.label)}"><button type="button" class="joker remove-level" data-i="${i}" ${cfg.prizeLevels.length<=1?'disabled':''}>Preisstufe entfernen</button></div>`).join('');
 $('fiftyEnabled').checked=cfg.jokers.fiftyFifty.enabled!==false;$('removeCount').value=cfg.jokers.fiftyFifty.removeCount||2;$('audienceEnabled').checked=cfg.jokers.audience.enabled!==false;$('phoneEnabled').checked=cfg.jokers.phone.enabled!==false;
 $('contacts').innerHTML=cfg.jokers.phone.contacts.map((c,i)=>`<div class="contact-editor"><h4>Telefonjoker ${i+1}</h4><div class="field"><label>Name</label><input data-contact-name="${i}" value="${esc(c.name)}"></div><div class="field"><label>Bild hochladen</label><input type="file" accept="image/*" data-contact-image="${i}"></div>${c.image?`<img class="contact-preview" src="${esc(c.image)}" alt="Foto Telefonjoker ${i+1}">`:''}</div>`).join('');
 ['voucherTitle','voucherCode','voucherDescription','finalMessage'].forEach(k=>$(k).value=cfg.voucher?.[k]||'');
}
function collect(){
 const val=(el,fallback='')=>el?el.value:fallback;
 ['title','subtitle','welcomeTitle','startLabel','welcomeText'].forEach(k=>{const el=$(k);if(el)cfg[k]=el.value});
 cfg.theme={...(cfg.theme||{}),primary:val($('primary'),cfg.theme?.primary||'#C0C0C0'),secondary:val($('secondary'),cfg.theme?.secondary||'#A80000'),accent:val($('accent'),cfg.theme?.accent||'#FAA102'),text:val($('textColor'),cfg.theme?.text||'#808080'),logo:cfg.theme?.logo||''};
 const prizeInputs=[...$('prizes').querySelectorAll('[data-prize]')];
 cfg.prizeLevels=prizeInputs.map((x,i)=>({id:cfg.prizeLevels[i]?.id||`level-${i+1}`,label:x.value}));
 cfg.questions=[...$('questions').querySelectorAll('.question-editor')].map((d,i)=>{
  const prior=cfg.questions[i]||{};
  const get=(selector,fallback='')=>val(d.querySelector(selector),fallback);
  return {id:prior.id||`q${i+1}`,question:get('[data-field="question"]',prior.question||''),prizeLevelId:get('[data-level]',prior.prizeLevelId||cfg.prizeLevels[0]?.id||''),answers:[...d.querySelectorAll('[data-answer]')].map(x=>x.value),correct:Number(get('[data-correct]',prior.correct||0)),audience:[...d.querySelectorAll('[data-pct]')].map(x=>Number(x.value||0)),phoneResponses:[...d.querySelectorAll('[data-phone]')].map(x=>x.value)};
 });
 cfg.prizes=cfg.prizeLevels.map(p=>p.label);cfg.questionCount=cfg.questions.length;
 cfg.jokers=cfg.jokers||{};cfg.jokers.fiftyFifty=cfg.jokers.fiftyFifty||{enabled:true,removeCount:2};cfg.jokers.audience=cfg.jokers.audience||{enabled:true};cfg.jokers.phone=cfg.jokers.phone||{enabled:true,contacts:[]};
 cfg.jokers.fiftyFifty.enabled=$('fiftyEnabled')?.checked??cfg.jokers.fiftyFifty.enabled;cfg.jokers.fiftyFifty.removeCount=Math.max(1,Math.min(3,Number(val($('removeCount'),cfg.jokers.fiftyFifty.removeCount||2))||2));cfg.jokers.audience.enabled=$('audienceEnabled')?.checked??cfg.jokers.audience.enabled;cfg.jokers.phone.enabled=$('phoneEnabled')?.checked??cfg.jokers.phone.enabled;
 cfg.jokers.phone.contacts=Array.from({length:3},(_,i)=>{const prior=cfg.jokers.phone.contacts?.[i]||{name:`Telefonjoker ${i+1}`,image:''};const input=$(`[data-contact-name="${i}"]`);return {...prior,name:input?input.value:prior.name||`Telefonjoker ${i+1}`};});
 cfg.voucher={title:val($('voucherTitle'),cfg.voucher?.title||''),code:val($('voucherCode'),cfg.voucher?.code||''),description:val($('voucherDescription'),cfg.voucher?.description||''),finalMessage:val($('finalMessage'),cfg.voucher?.finalMessage||'')};
 return cfg;
}
function validate(c){
 if(!c.title||!c.prizeLevels.length)return'Titel und mindestens eine Preisstufe sind erforderlich.';
 for(let i=0;i<c.prizeLevels.length;i++){if(!c.prizeLevels[i].label.trim())return`Bitte Preisstufe ${i+1} benennen.`;if(!c.questions.some(q=>q.prizeLevelId===c.prizeLevels[i].id))return`Der Preisstufe „${c.prizeLevels[i].label}“ ist noch keine Frage zugeordnet.`}
 for(let i=0;i<c.questions.length;i++){let q=c.questions[i];if(!q.question.trim()||q.answers.length<2||q.answers.length>4||q.answers.some(a=>!a.trim())||q.correct<0||q.correct>=q.answers.length)return`Bitte Frage ${i+1} vollständig ausfüllen (2–4 Antworten).`;let sum=q.audience.reduce((a,b)=>a+Number(b||0),0);if(sum!==100)return`Bei Frage ${i+1} ergibt der Publikumsjoker ${sum} %. Bitte exakt 100 % eintragen.`}
 return'';
}
async function save(){let c=collect(),err=validate(c);if(err){status(err,true);return false}try{await dbSet(c);status('Lokal gespeichert (IndexedDB). Auch größere Telefonjoker-Bilder werden unterstützt.');return true}catch(e){status('Speichern fehlgeschlagen: '+e.message,true);return false}}
function fileData(file){return new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}
$('logoFile').onchange=async e=>{if(!e.target.files[0])return;collect();cfg.theme.logo=await fileData(e.target.files[0]);render();status('Logo übernommen. Bitte speichern.')};
$('contacts').addEventListener('change',async e=>{let el=e.target;if(!el.matches('[data-contact-image]')||!el.files[0])return;try{collect();const index=Number(el.dataset.contactImage),data=await fileData(el.files[0]);cfg.jokers.phone.contacts[index]={...(cfg.jokers.phone.contacts[index]||{}),image:data};render();status('Bild für '+(cfg.jokers.phone.contacts[index].name||`Telefonjoker ${index+1}`)+' übernommen. Bitte lokal speichern oder JSON exportieren.')}catch(err){status('Bild konnte nicht übernommen werden: '+err.message,true)}});
$('saveLocal').onclick=save;
$('export').onclick=()=>{
 try{
  const c=collect(),err=validate(c);
  if(err){status(err,true);return}
  const blob=new Blob([JSON.stringify(c,null,2)],{type:'application/json;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='geburtstags-quiz.json';a.style.display='none';
  document.body.appendChild(a);a.click();a.remove();
  // Some browsers need the object URL to remain alive until the download starts.
  window.setTimeout(()=>URL.revokeObjectURL(url),1500);
  status('JSON-Datei wird heruntergeladen. Bitte im Download-Ordner nachsehen.');
 }catch(e){status('JSON-Export fehlgeschlagen: '+e.message,true)}
};
$('importFile').onchange=async e=>{try{let c=JSON.parse(await e.target.files[0].text());cfg=c;migrate();let err=validate(cfg);if(err)throw Error(err);render();await save();status('JSON importiert.')}catch(err){status('Import fehlgeschlagen: '+err.message,true)}e.target.value=''};
$('addQuestion').onclick=()=>{collect();let n=cfg.questions.length+1;cfg.questions.push({id:`q${n}`,question:'Neue Frage',prizeLevelId:cfg.prizeLevels[0].id,answers:['Antwort A','Antwort B','Antwort C','Antwort D'],correct:0,audience:[25,25,25,25],phoneResponses:['','','']});render();status('Neue Frage hinzugefügt. Bitte ausfüllen und speichern.')};
$('questions').addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;let i=Number(b.dataset.i);if(b.matches('.remove-q')){collect();if(cfg.questions.length<=1)return status('Mindestens eine Frage erforderlich.',true);cfg.questions.splice(i,1);render()}else if(b.matches('.add-answer')){collect();let q=cfg.questions[i];if(q.answers.length<4){q.answers.push(`Antwort ${String.fromCharCode(65+q.answers.length)}`);q.audience.push(0);render()}}else if(b.matches('.del-answer')){collect();let q=cfg.questions[i];if(q.answers.length>2){q.answers.pop();q.audience.pop();if(q.correct>=q.answers.length)q.correct=0;render()}}else if(b.matches('.remove-level')){collect();if(cfg.prizeLevels.length<=1)return;let id=cfg.prizeLevels[i].id;if(cfg.questions.some(q=>q.prizeLevelId===id))return status('Bitte ordne die Fragen dieser Preisstufe zuerst einer anderen Stufe zu.',true);cfg.prizeLevels.splice(i,1);render()}});
$('addPrizeLevel').onclick=()=>{collect();let n=cfg.prizeLevels.length+1;cfg.prizeLevels.push({id:`level-${Date.now()}-${n}`,label:`Neue Preisstufe ${n}`});render();status('Preisstufe hinzugefügt. Weise ihr mindestens eine Frage zu.')};
$('contacts').addEventListener('input',e=>{if(e.target.matches('[data-contact-name]')){let i=+e.target.dataset.contactName;cfg.jokers.phone.contacts[i].name=e.target.value}});
function ready(){let s=window.QUIZ_STORAGE;return !!(s.supabaseUrl&&s.supabaseAnonKey)}
async function online(mode){if(!ready())return status('Online-Speicherung ist noch nicht eingerichtet. Nutze zunächst „Lokal speichern“ oder richte Supabase laut README ein.',true);let s=window.QUIZ_STORAGE,h={apikey:s.supabaseAnonKey,Authorization:`Bearer ${s.supabaseAnonKey}`,'Content-Type':'application/json'};try{if(mode==='save'){if(!await save())return;let r=await fetch(`${s.supabaseUrl}/rest/v1/${s.table}?on_conflict=id`,{method:'POST',headers:{...h,Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({id:s.rowId,config:cfg,updated_at:new Date().toISOString()})});if(!r.ok)throw Error(await r.text());status('Online gespeichert.')}else{let r=await fetch(`${s.supabaseUrl}/rest/v1/${s.table}?id=eq.${encodeURIComponent(s.rowId)}&select=config`,{headers:h});if(!r.ok)throw Error(await r.text());let rows=await r.json();if(!rows.length)throw Error('Keine Online-Konfiguration gefunden.');cfg=rows[0].config;migrate();await dbSet(cfg);render();status('Online geladen und lokal gespeichert.')}}catch(e){status('Online-Fehler: '+e.message,true)}}
$('saveOnline').onclick=()=>online('save');$('loadOnline').onclick=()=>online('load');
render();
})();