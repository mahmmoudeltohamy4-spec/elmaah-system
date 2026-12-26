// تسجيل الدخول، وتوصيل السيستم بـ Supabase
{
const $=i=>document.getElementById(i),box=$('login'),say=t=>{$('lm').textContent=t}
const good=/^https:\/\/\S+/.test(ELMAAH.url)&&/^(sb_publishable_|eyJ)/.test(ELMAAH.key)
let started=false,mode=0,wait,me={},uid
if(!good){say(/^sb_secret_/.test(ELMAAH.key)?'ده مفتاح سري. امسحه من config.js فورًا واعمل غيره، وحط اللي بيبدأ بـ sb_publishable_':'السيستم لسه مش متوصل. حط بيانات Supabase في ملف config.js');$('lf').hidden=true}
else{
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
  return{set:async data=>void ok(await sb.from('docs').upsert({path,col,data})),update:async patch=>{if(ok(await sb.rpc('merge_doc',{p:path,patch}))===false)throw{code:'unavailable'}},delete:async()=>void ok(await sb.from('docs').delete().eq('path',path))}}
window.claude={use:async n=>n==='db'?{collection:c=>query(c),doc}:null}

function open(){
  if(started)return;started=true;box.hidden=true;$('app').hidden=false
  sb.channel('elmaah').on('postgres_changes',{event:'*',schema:'public',table:'docs'},p=>{const path=(p.new?.path||p.old?.path||'');all(path.slice(0,path.lastIndexOf('/'))||null)}).subscribe(s=>{if(s==='SUBSCRIBED')all()})
  setInterval(()=>document.hidden||all(),30000);document.addEventListener('visibilitychange',()=>document.hidden||all())
  const a=document.createElement('script');a.src='app.js';document.body.append(a)}
const tab=n=>{mode=n;document.querySelectorAll('#lt button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.l===n));$('lnl').hidden=!n;$('ln').required=!!n;$('lp').minLength=n?8:0;$('lp').autocomplete=n?'new-password':'current-password';$('lb').textContent=n?'اعمل حساب':'دخول';say('')}
$('lt').onclick=e=>{const b=e.target.closest('button');if(b)tab(+b.dataset.l)}
const form=on=>{$('lf').hidden=$('lt').hidden=!on;$('lo').hidden=on}
// كل حساب جديد بيستنى موافقة المسؤول، والحماية نفسها في قاعدة البيانات
async function enter(){
  clearTimeout(wait);const{data,error}=await sb.rpc('request_access')
  if(error){form(false);say(error.code==='PGRST202'?'فاضل خطوة: شغّل setup.sql في Supabase، وبعدها حدّث الصفحة':'مش قادرين نوصل للسيستم. راجع النت، واتأكد إن مشروع Supabase مش متوقف');return}
  me=data;if(!data.ok){form(false);say('حسابك اتعمل، ومستني موافقة المسؤول. الصفحة هتفتح لوحدها أول ما يوافق.');wait=setTimeout(enter,10000);return}
  uid=(await sb.auth.getSession()).data.session?.user.id;await link();open();if(me.admin)admin()
  setInterval(async()=>{const r=await sb.rpc('request_access');if(r.data&&!r.data.ok)location.reload()},60000)}
// يربط الحساب باسمه في صفحة الفريق
const norm=t=>String(t||'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim()
async function link(){try{
  const{data}=await sb.from('docs').select('path,data').eq('col','members');if(!data)return
  let m=data.find(x=>x.data.uid===uid);const n=norm(me.name)
  if(!m&&n){const free=data.filter(x=>!x.data.uid),same=free.filter(x=>norm(x.data.name)===n),near=free.filter(x=>{const a=norm(x.data.name);return a.startsWith(n+' ')||n.startsWith(a+' ')});m=same.length===1?same[0]:!same.length&&near.length===1?near[0]:null
    if(m)await sb.rpc('merge_doc',{p:m.path,patch:{uid}});else{m={path:'members/'+uid};await sb.from('docs').upsert({path:m.path,col:'members',data:{name:me.name,role:'',at:Date.now(),uid}})}}
  if(m)localStorage.setItem('elmaah-me',m.path.slice(8))}catch{}}
// طلبات الدخول، للمسؤول بس
function admin(){
  const top=document.createElement('div'),ppl=document.createElement('div');top.className=ppl.className='panel';ppl.id='ppl';top.hidden=true
  $('note').after(top);$('v-team').append(ppl);let last=''
  const row=(x,bs)=>{const r=document.createElement('div'),t=document.createElement('div'),b=document.createElement('b'),e=document.createElement('div');r.className='rq';b.textContent=x.name||x.email;e.textContent=x.email;e.className='sm mute';t.append(b,e);r.append(t)
    for(const[l,c,ok,sure]of bs){const k=document.createElement('button');k.textContent=l;k.className=c;k.onclick=async()=>{if(sure&&!k.dataset.y){k.dataset.y=1;k.textContent='متأكد؟';setTimeout(()=>{k.textContent=l;delete k.dataset.y},4000);return}k.disabled=true;await sb.rpc('set_access',{p_user:x.user_id,p_ok:ok});last='';draw()};r.append(k)}return r}
  const head=t=>{const h=document.createElement('h2');h.textContent=t;return h}
  async function draw(){const{data}=await sb.from('access').select('user_id,email,name,ok,admin').order('created_at');if(!data)return;const k=JSON.stringify(data);if(k===last)return;last=k
    const p=data.filter(x=>!x.ok);top.hidden=!p.length;top.replaceChildren(head('طلبات دخول جديدة'),...p.map(x=>row(x,[['موافقة','pri',true],['رفض','sec',false]])))
    ppl.replaceChildren(head('مين يقدر يدخل السيستم'),...data.filter(x=>x.ok).map(x=>row(x,x.admin?[]:[['إلغاء الدخول','sec',false,true]])))}
  draw();setInterval(()=>document.hidden||draw(),15000)}
$('lf').onsubmit=async e=>{e.preventDefault();$('lb').disabled=true;say('')
  const email=$('le').value.trim(),password=$('lp').value,name=$('ln').value.trim()
  const{data,error}=mode?await sb.auth.signUp({email,password,options:{data:{name}}}):await sb.auth.signInWithPassword({email,password});$('lb').disabled=false
  if(error)say({invalid_credentials:'الإيميل أو الباسورد غلط. لو أول مرة، دوس «حساب جديد»',email_not_confirmed:'الحساب لسه مش متفعّل. كلّم المسؤول',user_already_exists:'الإيميل ده ليه حساب. دوس «دخول»',signup_disabled:'التسجيل مقفول دلوقتي. كلّم المسؤول',weak_password:'الباسورد ضعيف. خليه 8 حروف أو أكتر',email_address_invalid:'الإيميل مش صحيح',over_request_rate_limit:'محاولات كتير. استنى شوية وجرّب تاني'}[error.code]||'منفعش. راجع النت وجرّب تاني')
  else if(!data.session)say('الحساب محتاج تفعيل. كلّم المسؤول')
  else{$('lp').value='';enter()}}
$('lo').onclick=()=>$('out').click()
$('out').onclick=async()=>{await sb.auth.signOut({scope:'local'});location.reload()}
$('pwB').onclick=()=>{$('pwF').reset();$('pwM').textContent='';$('dP').showModal()}
$('pwX').onclick=()=>$('dP').close()
$('pwF').onsubmit=async e=>{e.preventDefault();const{error}=await sb.auth.updateUser({password:$('pw').value});if(error)$('pwM').textContent=error.code==='weak_password'?'الباسورد ضعيف. خليه أطول':error.code==='same_password'?'ده نفس الباسورد الحالي':'الباسورد متغيرش. اخرج وادخل تاني وجرّب';else $('dP').close()}
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&started)location.reload()})
sb.auth.getSession().then(({data})=>{if(data.session)enter()})
}
}
