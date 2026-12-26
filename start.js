// تسجيل الدخول، وتوصيل السيستم بـ Supabase
{
const $=i=>document.getElementById(i),box=$('login'),say=t=>{$('lm').textContent=t}
const good=/^https:\/\/\S+/.test(ELMAAH.url)&&/^(sb_publishable_|eyJ)/.test(ELMAAH.key)
let started=false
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
// السيستم مش هيفتح طول ما التسجيل مفتوح لأي حد
async function safe(){const r=await fetch(url+'/auth/v1/settings',{headers:{apikey:ELMAAH.key.trim()}});if(!r.ok)throw 0;return(await r.json()).disable_signup===true}
async function enter(){
  try{if(!await safe()){say('التسجيل مفتوح لأي حد. من Supabase اقفل Allow new users to sign up، وبعدها حدّث الصفحة');return}open()}
  catch{say('مش قادرين نوصل لـ Supabase. راجع النت وبيانات config.js، واتأكد إن المشروع مش متوقف')}}
$('lf').onsubmit=async e=>{e.preventDefault();$('lb').disabled=true;say('')
  const{error}=await sb.auth.signInWithPassword({email:$('le').value.trim(),password:$('lp').value});$('lb').disabled=false
  if(error)say(error.code==='invalid_credentials'?'الإيميل أو الباسورد غلط':error.code==='email_not_confirmed'?'الحساب لسه مش متفعّل. فعّله من Supabase':'الدخول منفعش. راجع النت وجرّب تاني');else{$('lp').value='';enter()}}
$('out').onclick=async()=>{await sb.auth.signOut({scope:'local'});location.reload()}
$('pwB').onclick=()=>{$('pwF').reset();$('pwM').textContent='';$('dP').showModal()}
$('pwX').onclick=()=>$('dP').close()
$('pwF').onsubmit=async e=>{e.preventDefault();const{error}=await sb.auth.updateUser({password:$('pw').value});if(error)$('pwM').textContent=error.code==='weak_password'?'الباسورد ضعيف. خليه أطول':error.code==='same_password'?'ده نفس الباسورد الحالي':'الباسورد متغيرش. اخرج وادخل تاني وجرّب';else $('dP').close()}
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&started)location.reload()})
sb.auth.getSession().then(({data})=>{if(data.session)enter()})
}
}
