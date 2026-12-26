// تسجيل الدخول، وتوصيل السيستم بـ Supabase
{
const $=i=>document.getElementById(i),box=$('login'),say=t=>{$('lm').textContent=t}
const good=/^https:\/\/\S+/.test(ELMAAH.url)&&/^(sb_publishable_|eyJ)/.test(ELMAAH.key)
let started=false,mode=0,wait,me={},uid,card
// الوقت من السيرفر، عشان ساعة أي جهاز غلط متلخبطش الرسايل والمواعيد
async function clock(){try{
  const R=Date,t0=R.now(),r=await fetch('config.js?t='+Math.random(),{method:'HEAD',cache:'no-store',signal:AbortSignal.timeout?.(5000)}),t1=R.now(),d=R.parse(r.headers.get('date'));if(!d)return
  const off=d+500-(t0+t1)/2;if(Math.abs(off)>30000)window.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}}
  if(+localStorage.getItem('elmaah-seen')>Date.now()+60000)localStorage.setItem('elmaah-seen',0)}catch{}}
if(!good){say(/^sb_secret_/.test(ELMAAH.key)?'ده مفتاح سري. امسحه من config.js فورًا واعمل غيره، وحط اللي بيبدأ بـ sb_publishable_':'السيستم لسه مش متوصل. حط بيانات Supabase في ملف config.js');$('lf').hidden=true}
else init()
async function init(){
await clock()
const url=ELMAAH.url.trim().replace(/\/+(rest\/v1\/?)?$/,''),sb=supabase.createClient(url,ELMAAH.key.trim())
const subs=new Set(),bad=e=>({code:e?.code==='42501'?'invalid_argument':'unavailable',message:e?.message||''})
const snap=(col,rows)=>({docs:rows.map(r=>({id:r.path.slice(col.length+1),exists:true,data:()=>r.data,metadata:{fromCache:false}})),metadata:{fromCache:false}})
async function load(s){
  if(s.busy){s.again=true;return}s.busy=true
  try{let rows=[],max=s.lim||20000
    for(let i=0;i<max;i+=1000){const{data,error}=await sb.from('docs').select('path,data').eq('col',s.col).order('created_at',{ascending:false}).order('path').range(i,Math.min(i+999,max-1));if(error)throw error;rows=rows.concat(data);if(data.length<1000)break}
    const k=JSON.stringify(rows);if(!s.dead&&k!==s.last){s.last=k;s.next(snap(s.col,rows))}
  }catch(e){if(!s.last&&!s.dead)s.err?.(bad(e))}
  s.busy=false;if(s.again){s.again=false;load(s)}}
const all=c=>subs.forEach(s=>(!c||s.col===c)&&load(s))
const query=(col,lim)=>({orderBy:()=>query(col,lim),limit:n=>query(col,n),onSnapshot(next,err){const s={col,lim,next,err};subs.add(s);load(s);return()=>{s.dead=true;subs.delete(s)}}})
const doc=path=>{const col=path.slice(0,path.lastIndexOf('/')),ok=r=>{if(r.error)throw bad(r.error);all(col);return r.data}
  return{set:async data=>{ok(await sb.from('docs').upsert({path,col,data}));if(col==='log'&&data.to?.length)fn('log',{id:path.slice(4)})},update:async patch=>{if(ok(await sb.rpc('merge_doc',{p:path,patch}))===false)throw{code:'unavailable'}},delete:async()=>void ok(await sb.from('docs').delete().eq('path',path))}}
window.claude={use:async n=>n==='db'?{collection:c=>query(c),doc}:null}

function open(){
  if(started)return;started=true;box.hidden=true;$('app').hidden=false
  sb.channel('elmaah').on('postgres_changes',{event:'*',schema:'public',table:'docs'},p=>{const path=(p.new?.path||p.old?.path||'');all(path.slice(0,path.lastIndexOf('/'))||null)}).subscribe(s=>{if(s==='SUBSCRIBED')all()})
  setInterval(()=>document.hidden||all(),30000);document.addEventListener('visibilitychange',()=>document.hidden||all())
  const a=document.createElement('script');a.src='app.js?v=3';document.body.append(a)}
const fg=document.createElement('button');fg.type='button';fg.className='mute sm';fg.textContent='نسيت الباسورد؟';fg.onclick=()=>say('ابعت لمحمود على واتساب، وهيبعتلك باسورد جديد تدخل بيه.');$('lf').append(fg)
const tab=n=>{mode=n;document.querySelectorAll('#lt button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.l===n));$('lnl').hidden=!n;$('ln').required=!!n;$('lp').minLength=n?8:0;$('lp').autocomplete=n?'new-password':'current-password';$('lb').textContent=n?'اعمل حساب':'دخول';fg.hidden=!!n;say('')}
$('lt').onclick=e=>{const b=e.target.closest('button');if(b)tab(+b.dataset.l)}
const form=on=>{$('lf').hidden=$('lt').hidden=!on;$('lo').hidden=on}
// كل حساب جديد بيستنى موافقة المسؤول، والحماية نفسها في قاعدة البيانات
async function enter(){
  clearTimeout(wait);const{data,error}=await sb.rpc('request_access')
  if(error){form(false);say(error.code==='PGRST202'?'فاضل خطوة: شغّل setup.sql في Supabase، وبعدها حدّث الصفحة':'مش قادرين نوصل للسيستم. راجع النت، واتأكد إن مشروع Supabase مش متوقف');return}
  me=data;if(!data.ok){form(false);say('حسابك اتعمل، ومستني موافقة المسؤول. الصفحة هتفتح لوحدها أول ما يوافق.');wait=setTimeout(enter,10000);return}
  uid=(await sb.auth.getSession()).data.session?.user.id;if(!await link())return;open();$('me').disabled=true;if(me.admin){admin();backup();tidy()}push();temp()
  setInterval(async()=>{const r=await sb.rpc('request_access');if(r.data&&!r.data.ok)return location.reload();const m=(await cards())?.find(x=>x.data.uid===uid);if(m&&m.path!==card)location.reload()},60000)}
// كل حساب مربوط بكارت واحد من صفحة الفريق، ومفيش كروت بتتعمل لوحدها
const norm=t=>String(t||'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim(),OWNER='members/my56keequk9x8v'
const cards=async()=>(await sb.from('docs').select('path,data').eq('col','members')).data
const patch=(p,x)=>sb.rpc('merge_doc',{p,patch:x})
async function link(){
  const L=await cards();if(!L){form(false);say('مش قادرين نوصل للسيستم. راجع النت وحدّث الصفحة');return false}
  let m=L.find(x=>x.data.uid===uid);const n=norm(me.name),free=L.filter(x=>!x.data.uid)
  if(!m){const same=free.filter(x=>n&&norm(x.data.name)===n);m=me.admin?free.find(x=>x.path===OWNER):same.length===1?same[0]:null;if(m)await patch(m.path,{uid})}
  if(!m){pick(free);return false}
  card=m.path;try{localStorage.setItem('elmaah-me',card.slice(8))}catch{}return true}
function pick(free){
  form(false);say(free.length?'أهلًا بيك. اختار اسمك مرة واحدة بس':'لسه ملكش كارت في الفريق. كلّم المسؤول يضيف اسمك، وبعدها حدّث الصفحة');document.getElementById('pk')?.remove();if(!free.length)return
  const f=document.createElement('form'),s=document.createElement('select'),b=document.createElement('button'),p=document.createElement('p');f.id='pk';s.required=true;s.setAttribute('aria-label','اسمك');s.add(new Option('اختار اسمك',''))
  free.sort((x,y)=>String(x.data.name).localeCompare(y.data.name,'ar')).forEach(x=>s.add(new Option(x.data.name+(x.data.role?' - '+x.data.role:''),x.path)))
  b.className='pri';b.textContent='ده أنا';p.className='sm mute';p.textContent='مش لاقي اسمك؟ كلّم المسؤول يضيفه.';f.append(s,b,p);$('lm').after(f)
  f.onsubmit=async e=>{e.preventDefault();b.disabled=true;const c=(await cards())?.find(x=>x.path===s.value);if(c&&!c.data.uid)await patch(c.path,{uid});f.remove();say('');enter()}}
// ينقل كل اللي اتكتب باسم كارت لكارت تاني
async function moveRefs(from,to){for(const col of['chat','log','tasks']){const{data}=await sb.from('docs').select('path,data').eq('col',col);for(const r of data||[]){const x={};if(r.data.who===from)x.who=to;if(r.data.by===from)x.by=to;if(r.data.as===from)x.as=to;if(r.data.to?.includes?.(from))x.to=r.data.to.map(i=>i===from?to:i);if(Object.keys(x).length)await patch(r.path,x)}}}
async function relink(user,path){const L=await cards(),old=L.find(x=>x.data.uid===user),to=L.find(x=>x.path===path);if(!to||to.data.uid)return
  if(old){await patch(old.path,{uid:null});if(old.path==='members/'+user){await moveRefs(user,path.slice(8));await sb.from('docs').delete().eq('path',old.path)}}
  await patch(path,{uid:user});all(null)}
// تصليح مرة واحدة: رسايل محمود اللي طلعت باسم عباس، وأي وقت اتسجل من ساعة غلط
async function tidy(){try{if(localStorage.getItem('elmaah-fix1'))return
  const L=await cards(),ab=L?.find(x=>x.path==='members/my56otz586sz0d');if(ab&&!ab.data.uid&&card===OWNER){const{data}=await sb.from('docs').select('path,data').in('col',['chat','log']);for(const r of data||[])if(r.data.who===ab.path.slice(8))await patch(r.path,{who:OWNER.slice(8)})}
  const{data}=await sb.from('docs').select('path,data,created_at').in('col',['chat','log','tasks','members']);const now=Date.now()
  for(const r of data||[]){const c=Date.parse(r.created_at),x={};if(r.data.at>c+600000&&c<now+60000)x.at=c;if(r.data.doneAt>now+600000)x.doneAt=now;if(Object.keys(x).length)await patch(r.path,x)}
  localStorage.setItem('elmaah-fix1','1');all(null)}catch{}}
// إشعارات الموبايل
async function fn(a,x){try{const t=(await sb.auth.getSession()).data.session?.access_token,r=await fetch(url+'/functions/v1/notify',{method:'POST',keepalive:true,headers:{'content-type':'application/json',apikey:ELMAAH.key.trim(),authorization:'Bearer '+t},body:JSON.stringify({a,...x})});return r.ok?await r.json():null}catch{return null}}
const bytes=k=>Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
let sub=null
async function push(){
  const can='serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window,ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
  let key=null,off=false;try{off=!!localStorage.getItem('elmaah-push-off')}catch{}
  const show=(t,b)=>{$('pbT').textContent=t;$('pbB').hidden=!b;$('pbB').textContent=b||''}
  if(!can){const t=ios?'عشان المهام توصلك على الآيفون: افتح اللينك في Safari، ودوس مشاركة، ثم «إضافة إلى الشاشة الرئيسية». بعدها افتح السيستم من الأيقونة وفعّل الإشعارات.':'المتصفح ده مش بيدعم إشعارات الموبايل. افتح السيستم من Chrome.';show(t);if(ios&&!off){$('psT').textContent=t;$('psB').hidden=true;$('psX').textContent='تمام';$('ps').hidden=false;$('psX').onclick=hide}return}
  navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='bell')$('bell').click()})
  function hide(){$('ps').hidden=true;try{localStorage.setItem('elmaah-push-off','1')}catch{}}
  const save=async()=>{const j=sub.toJSON();return!(await sb.rpc('save_push',{p_endpoint:j.endpoint,p_keys:{p256dh:j.keys.p256dh,auth:j.keys.auth}})).error}
  const on=()=>{$('ps').hidden=true;show('الإشعارات شغالة على الجهاز ده.','جرّب إشعار');$('pbB').onclick=async()=>{$('pbB').disabled=true;const r=await fn('test');show(r?.sent?'بعتنا إشعار تجربة. لو مظهرش، راجع إشعارات المتصفح في إعدادات الجهاز.':'الإشعار متبعتش. حدّث الصفحة وجرّب تاني.','جرّب إشعار');$('pbB').disabled=false}}
  const denied=()=>{$('ps').hidden=true;show('الإشعارات مقفولة على الجهاز ده. افتحها من إعدادات الموقع في المتصفح، وبعدها حدّث الصفحة.')}
  const enable=async()=>{
    $('psB').disabled=$('pbB').disabled=true
    try{if(await Notification.requestPermission()!=='granted')return denied()
      await navigator.serviceWorker.register('sw.js');const r=await navigator.serviceWorker.ready;sub=await r.pushManager.getSubscription()
      if(sub&&b64(sub.options.applicationServerKey)!==key){await sub.unsubscribe();sub=null}
      sub??=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(key)})
      if(!await save())throw 0;on();fn('test')}
    catch{show('التفعيل منفعش. راجع النت وجرّب تاني.','فعّل الإشعارات');$('psT').textContent='التفعيل منفعش. راجع النت وجرّب تاني.'}
    finally{$('psB').disabled=$('pbB').disabled=false}}
  const b64=b=>b?btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''):''
  if(Notification.permission==='denied')return denied()
  key=(await fn('key'))?.key;if(!key){show('إشعارات الموبايل لسه مش متفعّلة في السيستم.');return}
  if(Notification.permission==='granted'){try{sub=await(await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()}catch{}if(sub&&b64(sub.options.applicationServerKey)===key&&await save())return on()}
  $('psB').onclick=$('pbB').onclick=enable;$('psX').onclick=hide;show('خلّي المهام الجديدة توصلك على الجهاز ده.','فعّل الإشعارات')
  if(!off){$('psT').textContent='خلّي المهام الجديدة توصلك على موبايلك، حتى والسيستم مقفول.';$('ps').hidden=false}}
// اللي دخل بباسورد مؤقت بيتطلب منه يغيّره
async function temp(){const u=(await sb.auth.getUser()).data?.user;if(!u?.user_metadata?.temp)return;$('pwF').reset();$('pwM').textContent='ده باسورد مؤقت. اختار باسورد جديد تفتكره.';$('dP').showModal()}
const el=(t,x,c)=>{const e=document.createElement(t);if(x)e.textContent=x;if(c)e.className=c;return e}
async function newPass(x){
  const{data:p,error}=await sb.rpc('new_pass',{p_user:x.user_id}),d=el('dialog'),f=el('div','','end'),c=el('button','تمام','sec');d.setAttribute('aria-label','باسورد جديد');d.style.cssText='width:min(440px,calc(100vw - 24px))'
  c.onclick=()=>d.close();d.onclose=()=>d.remove()
  if(error)d.append(el('h2','الباسورد متغيرش'),el('p',error.code==='PGRST202'?'فاضل خطوة: شغّل كود الباسورد في Supabase، وجرّب تاني.':'راجع النت وجرّب تاني.','mute'))
  else{const m=`باسوردك الجديد على سيستم إلماح:\n${p}\n\nالإيميل: ${x.email}\n${location.href.split(/[?#]/)[0]}\n\nأول ما تدخل، اختار باسورد جديد تفتكره.`,b=el('button','انسخ الرسالة','pri'),t=el('p',p);t.dir='ltr';t.style.cssText='font-size:24px;font-weight:600;text-align:center;background:var(--bg);border-radius:12px;padding:12px;user-select:all;overflow-wrap:anywhere'
    b.onclick=async()=>{try{await navigator.clipboard.writeText(m);b.textContent='اتنسخت'}catch{b.textContent='انسخ الباسورد بإيدك'}};f.append(b)
    d.append(el('h2','باسورد جديد لـ '+(x.name||x.email)),t,el('p','ابعتهوله على الخاص. مش هيظهر تاني بعد ما تقفل.','mute sm'))}
  f.append(c);d.append(f);[...d.children].slice(1).forEach(e=>e.style.marginTop='14px');document.body.append(d);d.showModal()}
// نسخة احتياطية: تنزيل كل البيانات، ورجوع اللي اتمسح من غير ما يلمس الموجود
async function backup(){
  const box=el('div','','panel'),h=el('h2','نسخة احتياطية'),t=el('p','','mute'),a=el('div','','end'),dl=el('button','نزّل نسخة','pri'),up=el('button','رجّع اللي اتمسح','sec'),inp=el('input');inp.type='file';inp.accept='.json,application/json';inp.hidden=true;box.id='bk';box.style.marginTop='20px';a.style.marginTop='14px'
  a.append(dl,up,inp);box.append(h,t,a);$('v-team').append(box);t.setAttribute('role','status')
  const every=async sel=>{let L=[];for(let i=0;;i+=1000){const{data,error}=await sb.from('docs').select(sel).order('path').range(i,i+999);if(error)throw error;L=L.concat(data);if(data.length<1000)return L}}
  const last=()=>{let v=0;try{v=+localStorage.getItem('elmaah-bk')}catch{}const d=Math.floor((Date.now()-v)/864e5);t.textContent=!v?'لسه منزّلتش نسخة من الجهاز ده. نزّل واحدة كل أسبوع واحتفظ بيها في Drive.':(d<1?'آخر نسخة نزّلتها النهارده.':d===1?'آخر نسخة نزّلتها من يوم.':`آخر نسخة نزّلتها من ${d} يوم.`)+(d>=7?' نزّل واحدة جديدة.':'')};last()
  dl.onclick=async()=>{dl.disabled=true;try{const docs=await every('path,col,data,created_at'),u=URL.createObjectURL(new Blob([JSON.stringify({elmaah:1,at:new Date().toISOString(),docs})],{type:'application/json'})),k=el('a');k.href=u;k.download=`elmaah-backup-${new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})}.json`;document.body.append(k);k.click();k.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);try{localStorage.setItem('elmaah-bk',Date.now())}catch{}last()}catch{t.textContent='النسخة منزلتش. راجع النت وجرّب تاني.'}dl.disabled=false}
  let miss=null;const calm=()=>{miss=null;up.textContent='رجّع اللي اتمسح'}
  up.onclick=async()=>{if(!miss){inp.value='';return inp.click()}
    const L=miss;up.disabled=true;let n=0;try{for(let i=0;i<L.length;i+=200){const{error}=await sb.from('docs').upsert(L.slice(i,i+200),{onConflict:'path',ignoreDuplicates:true});if(error)throw error;n+=Math.min(200,L.length-i)}t.textContent='تمام، كله رجع.'}catch{t.textContent=`رجع ${n} من ${L.length}. اختار الملف تاني عشان نكمّل.`}calm();up.disabled=false;all(null)}
  inp.onchange=async()=>{const f=inp.files[0];if(!f)return;calm();let L;try{const j=JSON.parse(await f.text());if(j.elmaah!==1)throw 0;L=j.docs.filter(x=>typeof x.path==='string'&&x.path.slice(0,x.path.lastIndexOf('/'))===x.col&&x.data&&typeof x.data==='object')}catch{t.textContent='الملف ده مش نسخة من السيستم.';return}
    try{const now=await every('path,data'),have=new Set(now.map(x=>x.path)),used=new Set(now.map(x=>x.data.uid).filter(Boolean));L=L.filter(x=>!have.has(x.path)).map(({path,col,data,created_at})=>({path,col,data:data.uid&&used.has(data.uid)?{...data,uid:null}:data,created_at}))}catch{t.textContent='مش قادرين نراجع البيانات. راجع النت وجرّب تاني.';return}
    if(!L.length){t.textContent='مفيش حاجة ناقصة. كل اللي في النسخة موجود.';return}
    const c=k=>L.filter(x=>x.col===k).length,o=[['مهام',c('tasks')],['عملاء',c('clients')],['أعضاء',c('members')],['رسايل',c('chat')]].filter(x=>x[1]),r=L.length-o.reduce((q,x)=>q+x[1],0);if(r)o.push(['ملاحظات وسجل',r])
    miss=L;t.textContent='اللي في النسخة ومش موجود دلوقتي: '+o.map(x=>x[0]+' '+x[1]).join('، ')+'. ده ممكن يشمل حاجات مسحتوها بقصد. الموجود مش هيتغير.';up.textContent='أيوه، رجّعهم'}}
// طلبات الدخول، للمسؤول بس
function admin(){
  const top=document.createElement('div'),ppl=document.createElement('div');top.className=ppl.className='panel';ppl.id='ppl';top.hidden=true
  $('note').after(top);$('v-team').append(ppl);let last=''
  const row=(x,bs)=>{const r=document.createElement('div'),t=document.createElement('div'),b=document.createElement('b'),e=document.createElement('div');r.className='rq';b.textContent=x.name||x.email;e.textContent=x.email;e.className='sm mute';t.append(b,e);r.append(t)
    for(const[l,c,ok,sure]of bs){const k=document.createElement('button');k.textContent=l;k.className=c;k.onclick=async()=>{if(sure&&!k.dataset.y){k.dataset.y=1;k.textContent='متأكد؟';setTimeout(()=>{k.textContent=l;delete k.dataset.y},4000);return}k.disabled=true;if(!ok){const c=(await cards())?.find(m=>m.data.uid===x.user_id);if(c)await patch(c.path,{uid:null})}await sb.rpc('set_access',{p_user:x.user_id,p_ok:ok});last='';draw()};r.append(k)}return r}
  const head=t=>{const h=document.createElement('h2');h.textContent=t;return h}
  async function draw(){if(ppl.contains(document.activeElement)&&document.activeElement.tagName==='SELECT')return;const[{data},L]=await Promise.all([sb.from('access').select('user_id,email,name,ok,admin').order('created_at'),cards()]);if(!data||!L)return;const k=JSON.stringify([data,L.map(x=>[x.path,x.data.name,x.data.uid])]);if(k===last)return;last=k
    const p=data.filter(x=>!x.ok);top.hidden=!p.length;top.replaceChildren(head('طلبات دخول جديدة'),...p.map(x=>row(x,[['موافقة','pri',true],['رفض','sec',false]])))
    ppl.replaceChildren(head('مين يقدر يدخل السيستم'),...data.filter(x=>x.ok).map(x=>{const r=row(x,x.admin?[]:[['إلغاء الدخول','sec',false,true]]),c=L.find(m=>m.data.uid===x.user_id),s=document.createElement('select');s.setAttribute('aria-label','كارت '+(x.name||x.email));s.style.width='190px'
      if(c)s.add(new Option(c.data.name,c.path));else s.add(new Option('لسه مختارش اسمه',''));L.filter(m=>!m.data.uid).forEach(m=>s.add(new Option(m.data.name,m.path)))
      s.onchange=async()=>{const v=s.value;s.disabled=true;s.blur();await relink(x.user_id,v);if(x.admin)return location.reload();last='';draw()};r.children[0].after(s)
      if(!x.admin){const n=el('button','باسورد جديد','sec');n.onclick=async()=>{if(!n.dataset.y){n.dataset.y=1;n.textContent='متأكد؟';setTimeout(()=>{n.textContent='باسورد جديد';delete n.dataset.y},4000);return}n.disabled=true;await newPass(x);n.disabled=false};s.after(n)}
      return r}))}
  draw();setInterval(()=>document.hidden||draw(),15000)}
$('lf').onsubmit=async e=>{e.preventDefault();$('lb').disabled=true;say('')
  const email=$('le').value.trim(),password=$('lp').value,name=$('ln').value.trim()
  const{data,error}=mode?await sb.auth.signUp({email,password,options:{data:{name}}}):await sb.auth.signInWithPassword({email,password});$('lb').disabled=false
  if(error)say({invalid_credentials:'الإيميل أو الباسورد غلط. لو أول مرة، دوس «حساب جديد»',email_not_confirmed:'الحساب لسه مش متفعّل. كلّم المسؤول',user_already_exists:'الإيميل ده ليه حساب. دوس «دخول»',signup_disabled:'التسجيل مقفول دلوقتي. كلّم المسؤول',weak_password:'الباسورد ضعيف. خليه 8 حروف أو أكتر',email_address_invalid:'الإيميل مش صحيح',over_request_rate_limit:'محاولات كتير. استنى شوية وجرّب تاني'}[error.code]||'منفعش. راجع النت وجرّب تاني')
  else if(!data.session)say('الحساب محتاج تفعيل. كلّم المسؤول')
  else{$('lp').value='';enter()}}
$('lo').onclick=()=>$('out').click()
$('out').onclick=async()=>{if(sub)try{await sb.rpc('drop_push',{p_endpoint:sub.endpoint});await sub.unsubscribe()}catch{}await sb.auth.signOut({scope:'local'});location.reload()}
$('pwB').onclick=()=>{$('pwF').reset();$('pwM').textContent='';$('dP').showModal()}
$('pwX').onclick=()=>$('dP').close()
$('pwF').onsubmit=async e=>{e.preventDefault();const{error}=await sb.auth.updateUser({password:$('pw').value,data:{temp:false}});if(error)$('pwM').textContent=error.code==='weak_password'?'الباسورد ضعيف. خليه أطول':error.code==='same_password'?'ده نفس الباسورد الحالي':'الباسورد متغيرش. اخرج وادخل تاني وجرّب';else $('dP').close()}
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&started)location.reload()})
sb.auth.getSession().then(({data})=>{if(data.session)enter()})
}
}
